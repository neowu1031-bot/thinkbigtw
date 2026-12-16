/**
 * ThinkBIG 藍新信用卡定期定額 Worker（測試版）
 *
 * 簽約由 online-sign（thinkbigtw-sign）負責；本 Worker 只做扣款：
 *   POST /subscriptions/create   online-sign 封存完成後呼叫（HMAC 簽章，見 intake.js）→ 回一次性 pay_url
 *   GET  /pay/start?t=<token>    建立委託（NPA-B05），auto-submit 到藍新定期定額頁
 *   POST /newebpay/return        藍新首期授權後瀏覽器 Form POST（Period）→ 結果頁
 *   POST /newebpay/notify        藍新每期授權結果幕後 POST（Period）→ 記帳＋發票 stub
 *   GET  /health
 *
 * 機密一律從 env 讀（wrangler secret），不寫 log 印出任何機密、token、卡號、email。
 */

import {
  TEST_PERIOD_URL,
  PROD_PERIOD_URL,
  NewebPayError,
  buildPeriodParams,
  encryptPeriodRequest,
  decryptPeriodResult,
  newMerOrderNo,
} from './newebpay.js';
import { sha256Hex, verifyIntakeSignature, validateIntake, newPayToken, PAY_TOKEN_TTL_S } from './intake.js';
import { kvOutboxMailer } from './mailer.js';
import { amegoProvider } from './invoice.js';

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

const MAX_BODY = 32 * 1024;

function json(obj, status = 200) {
  return new Response(JSON.stringify(obj), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });
}

function html(body, nonce, status = 200) {
  return new Response(body, {
    status,
    headers: {
      'content-type': 'text/html; charset=utf-8',
      'cache-control': 'no-store',
      'content-security-policy': `default-src 'none'; script-src 'nonce-${nonce}'; style-src 'nonce-${nonce}'; connect-src 'self'; form-action 'self' ${new URL(TEST_PERIOD_URL).origin} ${new URL(PROD_PERIOD_URL).origin}; base-uri 'none'; frame-ancestors 'none'`,
      'x-content-type-options': 'nosniff',
      'referrer-policy': 'no-referrer',
    },
  });
}

function newNonce() {
  const b = new Uint8Array(16);
  crypto.getRandomValues(b);
  return btoa(String.fromCharCode(...b)).replace(/[^A-Za-z0-9]/g, '');
}

function logEvt(evt, fields = {}) {
  // 只記代碼與單號，不記 Period 原文、卡號、email、OTP
  console.log(JSON.stringify({ evt, ...fields }));
}

export function loadConfig(env) {
  const periodUrl = env.NEWEBPAY_PERIOD_URL || TEST_PERIOD_URL;
  let plans = {};
  try {
    plans = JSON.parse(env.PLANS_JSON || '{}');
  } catch {
    plans = {};
  }
  return {
    periodUrl,
    isProduction: periodUrl === PROD_PERIOD_URL,
    urlAllowed: periodUrl === TEST_PERIOD_URL || (periodUrl === PROD_PERIOD_URL && env.ALLOW_PRODUCTION === '1'),
    merchantId: env.NEWEBPAY_MERCHANT_ID || '',
    hashKey: env.NEWEBPAY_HASH_KEY || '',
    hashIV: env.NEWEBPAY_HASH_IV || '',
    baseUrl: (env.PUBLIC_BASE_URL || '').replace(/\/+$/, ''),
    plans,
    linkSecret: env.SIGN_LINK_SECRET || '',
  };
}

/** 藍新會用 x-www-form-urlencoded 或 multipart（手冊 FAQ），兩種都收。 */
async function readPeriodField(req) {
  const ct = (req.headers.get('content-type') || '').toLowerCase();
  if (ct.startsWith('application/x-www-form-urlencoded') || ct.startsWith('multipart/form-data')) {
    const fd = await req.formData();
    return String(fd.get('Period') || fd.get('period') || '');
  }
  return '';
}

const getJson = async (kv, key) => {
  const v = await kv.get(key);
  return v ? JSON.parse(v) : null;
};
const putJson = (kv, key, obj, opts) => kv.put(key, JSON.stringify(obj), opts);

/**
 * 扣款成功記帳一筆（以藍新 TradeNo 冪等）。回傳 { entry, created }。
 * 注意：KV 沒有 compare-and-set；同一 TradeNo 同時兩次 notify 會寫入相同內容，不會重複記兩筆不同 key。
 */
export async function recordCharge(kv, { order, r }) {
  const key = `ledger:${r.tradeNo}`;
  const existing = await getJson(kv, key);
  if (existing) return { entry: existing, created: false };
  const entry = {
    tradeNo: r.tradeNo,
    merOrderNo: order.merOrderNo,
    periodNo: r.periodNo || order.periodNo || null,
    subscriptionId: order.subscriptionId,
    signRecordId: order.subscriptionId,
    orderNo: order.orderNo,
    plan: order.plan,
    amount: r.amount,
    currency: 'TWD',
    periodIndex: r.alreadyTimes,
    totalTimes: r.totalTimes,
    authCode: r.authCode,
    authAt: r.authAt,
    nextAuthDate: r.nextAuthDate,
    recordedAt: new Date().toISOString(),
    env: order.env,
    invoice: { status: 'pending' },
  };
  await putJson(kv, key, entry);
  return { entry, created: true };
}

/**
 * 處理一份 Period（return 與 notify 共用）。回傳 { code, r?, order? }。
 * code: OK | DUPLICATE | DECRYPT_FAILED | MERCHANT_MISMATCH | ORDER_NOT_FOUND | AMOUNT_MISMATCH | AUTH_FAILED | CREATED_NO_CHARGE
 */
export async function handlePeriod(env, deps, periodHex, source) {
  const cfg = loadConfig(env);
  const kv = env.SUBS;
  let r;
  try {
    r = await decryptPeriodResult(periodHex, cfg.hashKey, cfg.hashIV);
  } catch (e) {
    logEvt('period_reject', { source, code: e instanceof NewebPayError ? e.code : 'ERR' });
    return { code: 'DECRYPT_FAILED' };
  }
  if (r.merchantId !== cfg.merchantId) {
    logEvt('period_reject', { source, code: 'MERCHANT_MISMATCH' });
    return { code: 'MERCHANT_MISMATCH' };
  }
  const evBase = {
    at: new Date().toISOString(),
    source,
    kind: r.kind,
    status: r.status,
    respondCode: r.respondCode,
    tradeNo: r.tradeNo,
    periodNo: r.periodNo,
    amount: r.amount,
    alreadyTimes: r.alreadyTimes,
  };
  const order = await getJson(kv, `order:${r.merOrderNo}`);
  if (!order) {
    // 找不到訂單：可能是 KV 跨點延遲或偽造。留存待對帳，不入帳。
    await putJson(kv, `orphan:${r.merOrderNo}:${Date.now()}`, { ...evBase, merOrderNo: r.merOrderNo }, { expirationTtl: 400 * 86400 });
    logEvt('period_orphan', { source, merOrderNo: r.merOrderNo });
    return { code: 'ORDER_NOT_FOUND', r };
  }
  await putJson(kv, `event:${order.merOrderNo}:${Date.now()}-${crypto.randomUUID().slice(0, 8)}`, evBase, { expirationTtl: 400 * 86400 });

  if (r.kind === 'created' && r.status === 'SUCCESS' && !order.periodNo) {
    order.periodNo = r.periodNo;
    order.status = 'authorized';
    order.authorizedAt = evBase.at;
    await putJson(kv, `order:${order.merOrderNo}`, order);
    const sub = await getJson(kv, `sub:${order.subscriptionId}`);
    if (sub && sub.status !== 'authorized') {
      sub.status = 'authorized';
      sub.authorizedAt = evBase.at;
      sub.merOrderNo = order.merOrderNo;
      sub.periodNo = r.periodNo;
      await putJson(kv, `sub:${sub.recordId}`, sub);
    }
  }

  if (!r.ok) {
    if (r.kind === 'created' && r.status === 'SUCCESS') return { code: 'CREATED_NO_CHARGE', r, order }; // PeriodStartType=3
    logEvt('charge_failed', { source, merOrderNo: order.merOrderNo, status: r.status, respondCode: r.respondCode });
    if (r.kind === 'period') {
      await deps.mailer.send({
        kind: 'charge_failed',
        to: order.payerEmail,
        subject: '【ThinkBIG】本期信用卡扣款未成功',
        text: `您的方案 ${order.planName} 第 ${r.alreadyTimes ?? '?'} 期扣款未成功（銀行回應碼 ${r.respondCode ?? '-'}）。藍新不會自動重扣本期，請依合約第 6 條之 1 更新卡片或改用匯款。`,
      });
    }
    return { code: 'AUTH_FAILED', r, order };
  }

  if (r.amount !== order.amount) {
    logEvt('charge_amount_mismatch', { source, merOrderNo: order.merOrderNo });
    return { code: 'AMOUNT_MISMATCH', r, order };
  }

  const { entry, created } = await recordCharge(kv, { order, r });
  if (!created) return { code: 'DUPLICATE', r, order, entry };
  logEvt('charge_recorded', { source, merOrderNo: order.merOrderNo, tradeNo: r.tradeNo, periodIndex: r.alreadyTimes });

  const inv = await deps.invoice.issue(entry, env);
  entry.invoice = { ...inv, at: new Date().toISOString() };
  await putJson(kv, `ledger:${entry.tradeNo}`, entry);

  await deps.mailer.send({
    kind: 'charge_ok',
    to: order.payerEmail,
    subject: '【ThinkBIG】信用卡扣款成功通知',
    text: `方案 ${order.planName}：第 ${entry.periodIndex ?? 1} 期扣款新臺幣 ${entry.amount} 元成功（${entry.authAt || ''}）。電子發票將另行寄送。`,
  });
  return { code: 'OK', r, order, entry };
}

async function createSubscription(req, env) {
  const cfg = loadConfig(env);
  const len = Number(req.headers.get('content-length') || '0');
  if (len > MAX_BODY) return json({ error: 'too_large' }, 413);
  const raw = await req.text();
  if (raw.length > MAX_BODY) return json({ error: 'too_large' }, 413);
  const sig = await verifyIntakeSignature(cfg.linkSecret, req.headers, raw);
  if (sig !== 'ok') {
    logEvt('intake_reject', { code: sig });
    return json({ error: sig }, sig === 'not_configured' ? 503 : 401);
  }
  let body;
  try {
    body = JSON.parse(raw);
  } catch {
    return json({ error: 'bad_json' }, 400);
  }
  const v = validateIntake(body, cfg.plans);
  if (!v.ok) return json({ errors: v.errors }, 422);
  const d = v.data;
  const kv = env.SUBS;
  let sub = await getJson(kv, `sub:${d.recordId}`);
  if (sub) {
    if (sub.status === 'authorized') return json({ error: 'already_authorized' }, 409);
    // 同一份封存紀錄重送：核心欄位必須一致，避免被拿來改金額
    for (const k of ['receipt', 'contractSha256', 'orderNo', 'amount', 'payerEmail']) {
      if (sub[k] !== d[k]) return json({ error: 'conflict', field: k }, 409);
    }
    if (sub.payTokenHash) await kv.delete(`paytok:${sub.payTokenHash}`);
  } else {
    sub = { ...d, status: 'pending', createdAt: new Date().toISOString(), env: cfg.isProduction ? 'production' : 'test' };
  }
  const token = newPayToken();
  sub.payTokenHash = await sha256Hex(token);
  const expiresAt = new Date(Date.now() + PAY_TOKEN_TTL_S * 1000).toISOString();
  await putJson(kv, `paytok:${sub.payTokenHash}`, { recordId: d.recordId }, { expirationTtl: PAY_TOKEN_TTL_S });
  await putJson(kv, `sub:${d.recordId}`, sub);
  logEvt('subscription_created', { orderNo: d.orderNo });
  return json({ subscription_id: d.recordId, pay_url: `${cfg.baseUrl}/pay/start?t=${token}`, expires_at: expiresAt });
}

async function startPayment(env, url) {
  const cfg = loadConfig(env);
  const kv = env.SUBS;
  const token = url.searchParams.get('t') || '';
  if (!/^[0-9a-f]{64}$/.test(token)) return new Response('bad request', { status: 400 });
  if (!cfg.urlAllowed) return new Response('payment endpoint not allowed', { status: 503 });
  if (!cfg.merchantId || !cfg.hashKey || !cfg.hashIV || !cfg.baseUrl) return new Response('payment not configured', { status: 503 });
  const tok = await getJson(kv, `paytok:${await sha256Hex(token)}`);
  if (!tok) return new Response('link expired', { status: 410 });
  const sub = await getJson(kv, `sub:${tok.recordId}`);
  if (!sub) return new Response('not found', { status: 404 });
  if (sub.status === 'authorized') return new Response('already authorized', { status: 409 });

  const merOrderNo = newMerOrderNo();
  const order = {
    merOrderNo,
    subscriptionId: sub.recordId,
    orderNo: sub.orderNo,
    plan: sub.plan,
    planName: sub.prodDesc,
    amount: sub.amount,
    payerEmail: sub.payerEmail,
    env: cfg.isProduction ? 'production' : 'test',
    status: 'pending',
    createdAt: new Date().toISOString(),
    periodNo: null,
  };
  await putJson(kv, `order:${merOrderNo}`, order);

  const params = buildPeriodParams({
    merOrderNo,
    prodDesc: sub.prodDesc,
    periodAmt: sub.amount,
    periodType: sub.period.type,
    periodPoint: sub.period.point,
    periodStartType: sub.period.startType,
    periodTimes: sub.period.times,
    payerEmail: sub.payerEmail,
    returnURL: `${cfg.baseUrl}/newebpay/return`,
    notifyURL: `${cfg.baseUrl}/newebpay/notify`,
    backURL: `${cfg.baseUrl}/pay/start?t=${token}`,
  });
  const postData = await encryptPeriodRequest(params, cfg.hashKey, cfg.hashIV);
  const nonce = newNonce();
  return html(
    `<!doctype html><html lang="zh-Hant"><head><meta charset="utf-8"><title>前往藍新信用卡授權</title></head><body>
<p>正在前往藍新金流信用卡授權頁…（${cfg.isProduction ? '' : '測試環境'}）</p>
<form id="nwp" method="post" action="${esc(cfg.periodUrl)}"><input type="hidden" name="MerchantID_" value="${esc(cfg.merchantId)}"><input type="hidden" name="PostData_" value="${esc(postData)}"><noscript><button>前往付款</button></noscript></form>
<script nonce="${nonce}">document.getElementById('nwp').submit();</script></body></html>`,
    nonce,
  );
}

export function createApp(depsOverride = {}) {
  return {
    async fetch(req, env) {
      const deps = { mailer: depsOverride.mailer || kvOutboxMailer(env.SUBS), invoice: depsOverride.invoice || amegoProvider };
      const url = new URL(req.url);
      const p = url.pathname;
      const cfg = loadConfig(env);
      try {
        if (req.method === 'GET' && p === '/health') return json({ ok: true, env: cfg.isProduction ? 'production' : 'test' });
        if (req.method === 'POST' && p === '/subscriptions/create') return createSubscription(req, env);
        if (req.method === 'GET' && p === '/pay/start') return startPayment(env, url);
        if (req.method === 'POST' && (p === '/newebpay/notify' || p === '/newebpay/return')) {
          const source = p.endsWith('notify') ? 'notify' : 'return';
          const period = await readPeriodField(req);
          const out = await handlePeriod(env, deps, period, source);
          const reject = out.code === 'DECRYPT_FAILED' || out.code === 'MERCHANT_MISMATCH';
          if (source === 'notify') return new Response(out.code, { status: reject ? 400 : 200, headers: { 'content-type': 'text/plain' } });
          const nonce = newNonce();
          const good = out.code === 'OK' || out.code === 'DUPLICATE' || out.code === 'CREATED_NO_CHARGE';
          return html(
            `<!doctype html><html lang="zh-Hant"><head><meta charset="utf-8"><title>授權結果</title></head><body><h1>${good ? '信用卡授權完成' : '信用卡授權未完成'}</h1><p>${good ? '扣款通知與電子發票會寄到您的 Email。' : '請稍後再試，或聯絡我們改用匯款。'}</p></body></html>`,
            nonce,
            reject ? 400 : 200,
          );
        }
        return new Response('not found', { status: 404 });
      } catch (e) {
        logEvt('unhandled', { path: p, name: e?.name || 'Error' });
        return new Response('internal error', { status: 500 });
      }
    },
  };
}

export default createApp();
