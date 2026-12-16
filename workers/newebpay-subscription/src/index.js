/**
 * ThinkBIG 線上簽約＋藍新信用卡定期定額 Worker（測試版）
 *
 * 端點
 *   GET  /contract?plan=<plan>        合約頁（捲到底＋先勾同意電子締約才開表單）
 *   POST /contract/sign               送出甲方資料 → 建簽署紀錄 → 寄 Email OTP（JSON）
 *   POST /contract/verify             驗 OTP → 甲方簽署完成（JSON，回 next=pay|wait_party_b）
 *   GET  /pay/start?sign=<signId>     建立委託單，auto-submit 到藍新定期定額頁
 *   POST /newebpay/return             藍新首期授權後瀏覽器 Form POST（Period）→ 結果頁
 *   POST /newebpay/notify             藍新每期授權結果幕後 POST（Period）→ 記帳＋發票 stub
 *   GET  /contract/audit/<signId>     簽署證明頁（Bearer ADMIN_TOKEN）
 *   POST /admin/party-b-signed        乙方工商憑證加章完成回填（Bearer ADMIN_TOKEN）
 *   GET  /health
 *
 * 機密一律從 env 讀（wrangler secret），本檔不寫 log 印出任何機密、OTP、卡號、個資。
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
import { CONTRACT_TEXT, sha256Hex, esc, validateSignForm, newSignRecord, addEvent, renderContractPage, renderAuditPage } from './contract.js';
import { emailOtp, smsOtp } from './signing.js';
import { kvOutboxMailer } from './mailer.js';
import { amegoProvider } from './invoice.js';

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
    pepper: env.OTP_PEPPER || '',
    adminToken: env.ADMIN_TOKEN || '',
    requirePartyB: env.REQUIRE_PARTY_B_BEFORE_PAYMENT !== '0',
    tbNotifyEmail: env.TB_NOTIFY_EMAIL || '',
  };
}

async function readJson(req) {
  const len = Number(req.headers.get('content-length') || '0');
  if (len > MAX_BODY) throw new Error('too_large');
  const t = await req.text();
  if (t.length > MAX_BODY) throw new Error('too_large');
  return JSON.parse(t);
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

function bearerOk(req, token) {
  if (!token) return false;
  const h = req.headers.get('authorization') || '';
  const got = h.startsWith('Bearer ') ? h.slice(7) : '';
  if (got.length !== token.length) return false;
  let d = 0;
  for (let i = 0; i < got.length; i++) d |= got.charCodeAt(i) ^ token.charCodeAt(i);
  return d === 0;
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
    signId: order.signId,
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
    const rec = await getJson(kv, `sign:${order.signId}`);
    if (rec && rec.status !== 'payment_authorized') {
      rec.status = 'payment_authorized';
      addEvent(rec, { type: 'payment_authorized', detail: `${order.merOrderNo} ${r.periodNo}` });
      await putJson(kv, `sign:${rec.id}`, rec);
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

async function startPayment(env, url) {
  const cfg = loadConfig(env);
  const kv = env.SUBS;
  const signId = url.searchParams.get('sign') || '';
  if (!/^[0-9a-f-]{36}$/.test(signId)) return new Response('bad request', { status: 400 });
  if (!cfg.urlAllowed) return new Response('payment endpoint not allowed', { status: 503 });
  if (!cfg.merchantId || !cfg.hashKey || !cfg.hashIV || !cfg.baseUrl) return new Response('payment not configured', { status: 503 });
  const rec = await getJson(kv, `sign:${signId}`);
  if (!rec) return new Response('not found', { status: 404 });
  const okStatus = cfg.requirePartyB ? ['party_b_signed'] : ['party_a_signed', 'party_b_signed'];
  if (!okStatus.includes(rec.status)) return new Response('contract not ready for payment', { status: 409 });
  const plan = cfg.plans[rec.plan];
  if (!plan) return new Response('plan not found', { status: 409 });

  const merOrderNo = newMerOrderNo();
  const order = {
    merOrderNo,
    signId,
    plan: rec.plan,
    planName: plan.name,
    amount: plan.amount,
    payerEmail: rec.partyA.email,
    env: cfg.isProduction ? 'production' : 'test',
    status: 'pending',
    createdAt: new Date().toISOString(),
    periodNo: null,
  };
  await putJson(kv, `order:${merOrderNo}`, order);
  addEvent(rec, { type: 'payment_redirect', detail: merOrderNo });
  await putJson(kv, `sign:${signId}`, rec);

  const params = buildPeriodParams({
    merOrderNo,
    prodDesc: plan.name,
    periodAmt: plan.amount,
    periodType: plan.periodType || 'M',
    periodPoint: plan.periodPoint || String(new Date().getUTCDate()).padStart(2, '0'),
    periodStartType: plan.periodStartType ?? 2,
    periodTimes: plan.periodTimes,
    payerEmail: rec.partyA.email,
    returnURL: `${cfg.baseUrl}/newebpay/return`,
    notifyURL: `${cfg.baseUrl}/newebpay/notify`,
    backURL: `${cfg.baseUrl}/contract?plan=${encodeURIComponent(rec.plan)}`,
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
      const contractSha256 = await sha256Hex(CONTRACT_TEXT);
      const ip = req.headers.get('cf-connecting-ip') || '';
      const ua = (req.headers.get('user-agent') || '').slice(0, 300);

      try {
        if (req.method === 'GET' && p === '/health') return json({ ok: true, env: cfg.isProduction ? 'production' : 'test' });

        if (req.method === 'GET' && p === '/contract') {
          const plan = url.searchParams.get('plan') || '';
          const planInfo = cfg.plans[plan];
          if (!planInfo) return new Response('plan not found', { status: 404 });
          const nonce = newNonce();
          return html(renderContractPage({ plan, planInfo, contractSha256, nonce }), nonce);
        }

        if (req.method === 'POST' && p === '/contract/sign') {
          if (!cfg.pepper) return json({ error: 'not_configured' }, 503);
          let body;
          try {
            body = await readJson(req);
          } catch {
            return json({ error: 'bad_json' }, 400);
          }
          const v = validateSignForm(body, { contractSha256, plans: cfg.plans });
          if (!v.ok) return json({ errors: v.errors }, 422);
          if (v.data.method !== 'email_otp') return json({ error: 'method_not_available' }, 422);
          const id = crypto.randomUUID();
          const rec = newSignRecord({ id, data: v.data, contractSha256, ip, ua, now: new Date() });
          const { otp, state } = await emailOtp.issue({ signId: id, pepper: cfg.pepper });
          rec.otp = state;
          addEvent(rec, { type: 'otp_sent', detail: 'email', ip, ua });
          if (v.data.partyType === 'B2C') {
            const sms = await smsOtp.issue({ signId: id });
            addEvent(rec, { type: 'sms_otp', detail: sms.implemented === false ? 'not_implemented' : 'sent' });
          }
          await putJson(env.SUBS, `sign:${id}`, rec, { expirationTtl: 7 * 86400 }); // 未完成的簽署 7 天後自動清
          await deps.mailer.send({
            kind: 'otp',
            to: v.data.email,
            subject: '【ThinkBIG】線上簽約驗證碼',
            text: `您的簽約驗證碼：${otp}（10 分鐘內有效）。ThinkBIG 不會以電話或訊息向您索取此驗證碼、完整卡號或安全碼。`,
            ttlSeconds: 600,
          });
          return json({ signId: id });
        }

        if (req.method === 'POST' && p === '/contract/verify') {
          let body;
          try {
            body = await readJson(req);
          } catch {
            return json({ error: 'bad_json' }, 400);
          }
          const signId = String(body.signId || '');
          if (!/^[0-9a-f-]{36}$/.test(signId)) return json({ error: 'bad_request' }, 400);
          const rec = await getJson(env.SUBS, `sign:${signId}`);
          if (!rec) return json({ error: 'not_found' }, 404);
          if (rec.status !== 'pending_otp') return json({ error: 'already_signed' }, 409);
          const res = await emailOtp.verify({ signId, pepper: cfg.pepper, state: rec.otp, input: body.otp });
          addEvent(rec, { type: res.ok ? 'otp_verified' : 'otp_failed', detail: `email ${res.reason} tries=${rec.otp?.tries ?? 0}`, ip, ua });
          if (!res.ok) {
            await putJson(env.SUBS, `sign:${signId}`, rec, { expirationTtl: 7 * 86400 });
            return json({ error: res.reason }, res.reason === 'mismatch' || res.reason === 'format' ? 401 : 410);
          }
          rec.status = 'party_a_signed';
          rec.partyASignedAt = new Date().toISOString();
          addEvent(rec, { type: 'party_a_signed', ip, ua });
          await putJson(env.SUBS, `sign:${signId}`, rec); // 簽成後永久保存（保存年限依合約，之後加清理排程）
          if (cfg.tbNotifyEmail) {
            await deps.mailer.send({ kind: 'tb_party_a_signed', to: cfg.tbNotifyEmail, subject: `【簽約】甲方已簽 ${signId}`, text: `請以工商憑證加章後回填 /admin/party-b-signed。signId=${signId}` });
          }
          if (cfg.requirePartyB) return json({ next: 'wait_party_b' });
          return json({ next: 'pay', payUrl: `/pay/start?sign=${signId}` });
        }

        if (req.method === 'GET' && p === '/pay/start') return startPayment(env, url);

        if (req.method === 'POST' && (p === '/newebpay/notify' || p === '/newebpay/return')) {
          const source = p.endsWith('notify') ? 'notify' : 'return';
          const period = await readPeriodField(req);
          const out = await handlePeriod(env, deps, period, source);
          if (source === 'notify') {
            const status = out.code === 'DECRYPT_FAILED' || out.code === 'MERCHANT_MISMATCH' ? 400 : 200;
            return new Response(out.code, { status, headers: { 'content-type': 'text/plain' } });
          }
          const nonce = newNonce();
          const good = out.code === 'OK' || out.code === 'DUPLICATE' || out.code === 'CREATED_NO_CHARGE';
          return html(
            `<!doctype html><html lang="zh-Hant"><head><meta charset="utf-8"><title>授權結果</title></head><body><h1>${good ? '信用卡授權完成' : '信用卡授權未完成'}</h1><p>${good ? '扣款通知與電子發票會寄到您的 Email。' : '請稍後再試，或聯絡我們改用匯款。'}</p></body></html>`,
            nonce,
            out.code === 'DECRYPT_FAILED' || out.code === 'MERCHANT_MISMATCH' ? 400 : 200,
          );
        }

        if (req.method === 'GET' && p.startsWith('/contract/audit/')) {
          if (!bearerOk(req, cfg.adminToken)) return new Response('unauthorized', { status: 401 });
          const rec = await getJson(env.SUBS, `sign:${p.slice('/contract/audit/'.length)}`);
          if (!rec) return new Response('not found', { status: 404 });
          const nonce = newNonce();
          return html(renderAuditPage(rec, nonce), nonce);
        }

        if (req.method === 'POST' && p === '/admin/party-b-signed') {
          if (!bearerOk(req, cfg.adminToken)) return json({ error: 'unauthorized' }, 401);
          const body = await readJson(req);
          const rec = await getJson(env.SUBS, `sign:${String(body.signId || '')}`);
          if (!rec) return json({ error: 'not_found' }, 404);
          if (rec.status !== 'party_a_signed') return json({ error: 'bad_state', status: rec.status }, 409);
          if (!/^[0-9a-f]{64}$/.test(String(body.pdfSha256 || ''))) return json({ error: 'pdfSha256' }, 422);
          rec.status = 'party_b_signed';
          rec.partyB = { signedAt: new Date().toISOString(), method: 'moeaca_cert', pdfSha256: body.pdfSha256 };
          addEvent(rec, { type: 'party_b_signed', detail: `pdf ${body.pdfSha256}` });
          await putJson(env.SUBS, `sign:${rec.id}`, rec);
          const payUrl = `${cfg.baseUrl}/pay/start?sign=${rec.id}`;
          await deps.mailer.send({
            kind: 'contract_complete',
            to: rec.partyA.email,
            subject: '【ThinkBIG】合約簽署完成，請完成信用卡授權',
            text: `合約已由雙方簽署完成，已簽署 PDF 與簽署證明另附。請於下列連結完成信用卡定期定額授權：${payUrl}`,
          });
          return json({ ok: true, payUrl });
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
