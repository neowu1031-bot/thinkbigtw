/**
 * app.js — 同頁付款核心（在 Durable Object 內執行，單一實例、強一致）
 *
 * 狀態機（session.status）：
 *   signed_pending_payment ─取得付款 Token／開彈窗─▶ payment_in_progress
 *   payment_in_progress ─驗證過的成功結果─▶ completed（寄雙方 PDF 由 online-sign 收到回呼後做）
 *   payment_in_progress ─失敗─▶ payment_failed ─同頁重試─▶ payment_in_progress（5 次後鎖 30 分鐘）
 *   未完成 ─建立起滿 PAYMENT_WINDOW_HOURS（預設 24）─▶ expired
 *   expired 後才收到成功 ─▶ refund_required ─停扣＋退款成功─▶ refund_done ／ 失敗 ─▶ refund_manual（通知 GM）
 *
 * 付款結果只「附加」：payment_bound 紀錄（bound:<sid>）一經寫入不再修改，並以 sign_receipt 指回 online-sign 封存紀錄。
 * 前端回跳（OrderResultURL／ReturnURL 瀏覽器端）只用來觸發畫面更新；狀態只由解密驗證過的結果改變。
 */

import * as ecpay from './providers/ecpay.js';
import * as nwp from './providers/newebpay.js';
import { sha256Hex, verifyIntakeSignature, validateIntake, newSessionId, hmacHex } from './intake.js';
import { storeOutboxMailer } from './mailer.js';
import { amegoProvider } from './invoice.js';
import { EMBED_JS } from './embed-js.js';

export const S = {
  PENDING: 'signed_pending_payment',
  IN: 'payment_in_progress',
  FAILED: 'payment_failed',
  DONE: 'completed',
  EXPIRED: 'expired',
  REFUND: 'refund_required',
  REFUNDED: 'refund_done',
  REFUND_MANUAL: 'refund_manual',
};
const OPEN = [S.PENDING, S.IN, S.FAILED];
const MAX_ATTEMPTS = 5;
const LOCK_MS = 30 * 60 * 1000;
const MAX_BODY = 64 * 1024;
const CB_MAX_ATTEMPTS = 12;

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const logEvt = (evt, f = {}) => console.log(JSON.stringify({ evt, ...f })); // 只記代碼與單號

function json(obj, status = 200) {
  return new Response(JSON.stringify(obj), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });
}
function text(t, status = 200) {
  return new Response(t, { status, headers: { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'no-store' } });
}
function newNonce() {
  const b = new Uint8Array(16);
  crypto.getRandomValues(b);
  return btoa(String.fromCharCode(...b)).replace(/[^A-Za-z0-9]/g, '');
}
function html(body, nonce, status = 200, extraCsp = '') {
  return new Response(body, {
    status,
    headers: {
      'content-type': 'text/html; charset=utf-8',
      'cache-control': 'no-store',
      'content-security-policy': `default-src 'none'; script-src 'nonce-${nonce}' ${extraCsp}; style-src 'nonce-${nonce}'; connect-src 'self'; form-action https://ccore.newebpay.com https://core.newebpay.com; base-uri 'none'; frame-ancestors 'self'`,
      'x-content-type-options': 'nosniff',
      'referrer-policy': 'no-referrer',
    },
  });
}

export function loadConfig(env) {
  const base = (env.PUBLIC_BASE_URL || '').replace(/\/+$/, '');
  let plans = {};
  try {
    plans = JSON.parse(env.PLANS_JSON || '{}');
  } catch {
    plans = {};
  }
  // 綠界環境：stage（預設）；prod 需 ALLOW_PRODUCTION=1；mock 只限本機 127.0.0.1 且 ALLOW_MOCK_GATEWAY=1
  const ecEnv = env.ECPAY_ENV || 'stage';
  let ecHosts = null;
  if (ecEnv === 'stage') ecHosts = ecpay.ECPAY_HOSTS.stage;
  else if (ecEnv === 'prod' && env.ALLOW_PRODUCTION === '1') ecHosts = ecpay.ECPAY_HOSTS.prod;
  else if (ecEnv === 'mock' && env.ALLOW_MOCK_GATEWAY === '1' && /^http:\/\/127\.0\.0\.1:\d{2,5}$/.test(env.ECPAY_MOCK_BASE || '')) {
    const m = env.ECPAY_MOCK_BASE;
    ecHosts = { ecpg: m, ecpayment: m, sdk: `${m}/sdk.js`, serverType: 'Stage', mock: true };
  }
  const nwpUrl = env.NEWEBPAY_PERIOD_URL || nwp.TEST_PERIOD_URL;
  const nwpProd = nwpUrl === nwp.PROD_PERIOD_URL;
  return {
    base,
    returnOrigin: env.RETURN_ORIGIN || (base ? new URL(base).origin : ''),
    plans,
    linkSecret: env.SIGN_LINK_SECRET || '',
    callbackUrl: env.ONLINE_SIGN_CALLBACK_URL || '',
    adminToken: env.ADMIN_TOKEN || '',
    tbNotifyEmail: env.TB_NOTIFY_EMAIL || '',
    windowMs: Math.max(1, Number(env.PAYMENT_WINDOW_HOURS || 24)) * 3600 * 1000,
    allowDemo: env.ALLOW_DEMO === '1',
    ecpay: { hosts: ecHosts, env: ecEnv, merchantId: env.ECPAY_MERCHANT_ID || '', hashKey: env.ECPAY_HASH_KEY || '', hashIV: env.ECPAY_HASH_IV || '' },
    newebpay: {
      periodUrl: nwpUrl,
      alterUrl: nwpProd ? nwp.PROD_ALTER_STATUS_URL : nwp.TEST_ALTER_STATUS_URL,
      allowed: nwpUrl === nwp.TEST_PERIOD_URL || (nwpProd && env.ALLOW_PRODUCTION === '1'),
      isProduction: nwpProd,
      merchantId: env.NEWEBPAY_MERCHANT_ID || '',
      hashKey: env.NEWEBPAY_HASH_KEY || '',
      hashIV: env.NEWEBPAY_HASH_IV || '',
    },
  };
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

function canonical(v) {
  if (Array.isArray(v)) return `[${v.map(canonical).join(',')}]`;
  if (v && typeof v === 'object') return `{${Object.keys(v).filter((k) => v[k] !== undefined).sort().map((k) => `${JSON.stringify(k)}:${canonical(v[k])}`).join(',')}}`;
  return JSON.stringify(v);
}

async function readText(req) {
  const len = Number(req.headers.get('content-length') || '0');
  if (len > MAX_BODY) throw new Error('too_large');
  const t = await req.text();
  if (t.length > MAX_BODY) throw new Error('too_large');
  return t;
}

export function createApp({ store, env, deps = {} }) {
  const cfg = loadConfig(env);
  const now = () => (deps.now ? deps.now() : Date.now());
  const fetchImpl = deps.fetch || ((...a) => fetch(...a));
  const mailer = deps.mailer || storeOutboxMailer(store);
  const invoice = deps.invoice || amegoProvider;
  const get = async (k) => (await store.get(k)) ?? null;

  async function addEvent(sess, type, detail = '') {
    sess.events.push({ at: new Date(now()).toISOString(), type, detail: String(detail).slice(0, 300) });
  }
  async function save(sess) {
    await store.put(`sess:${sess.id}`, sess);
    if (OPEN.includes(sess.status)) await store.put(`idx:pending:${sess.id}`, sess.expiresAtMs);
    else await store.delete(`idx:pending:${sess.id}`);
  }
  async function loadSession(id) {
    if (!/^[0-9a-f]{64}$/.test(id || '')) return null;
    const sess = await get(`sess:${id}`);
    if (sess) await expireIfDue(sess);
    return sess;
  }
  async function expireIfDue(sess) {
    if (OPEN.includes(sess.status) && now() >= sess.expiresAtMs) {
      sess.status = S.EXPIRED;
      await addEvent(sess, 'expired');
      await save(sess);
      await queueCallback(sess, 'expired');
      logEvt('session_expired', { orderNo: sess.orderNo });
    }
  }

  // ---------- 回呼 online-sign（HMAC、可重送） ----------
  async function queueCallback(sess, status) {
    if (!cfg.callbackUrl) return;
    const body = {
      type: 'payment_result',
      record_id: sess.recordId,
      session_id: sess.id,
      status,
      payment_bound: status === S.DONE ? await get(`bound:${sess.id}`) : null,
      at: new Date(now()).toISOString(),
    };
    const key = `cb:${sess.id}:${String(now()).padStart(15, '0')}-${crypto.randomUUID().slice(0, 6)}`;
    await store.put(key, { body, attempts: 0, nextAt: now() });
    await deliverCallback(key);
  }
  async function deliverCallback(key) {
    const item = await get(key);
    if (!item) return;
    const raw = JSON.stringify(item.body);
    const ts = String(Math.floor(now() / 1000));
    let ok = false;
    try {
      const res = await fetchImpl(cfg.callbackUrl, {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'x-tb-timestamp': ts, 'x-tb-signature': await hmacHex(cfg.linkSecret, `cb.${ts}.${raw}`) },
        body: raw,
        signal: AbortSignal.timeout(15000),
      });
      ok = res.ok;
    } catch {
      ok = false;
    }
    if (ok) {
      await store.delete(key);
      return;
    }
    item.attempts += 1;
    if (item.attempts >= CB_MAX_ATTEMPTS) {
      await store.delete(key);
      await store.put(`cbdead:${key.slice(3)}`, item);
      if (cfg.tbNotifyEmail) await mailer.send({ kind: 'callback_dead', to: cfg.tbNotifyEmail, subject: '【付款】online-sign 回呼失敗', text: `record ${item.body.record_id} 狀態 ${item.body.status} 回呼 ${CB_MAX_ATTEMPTS} 次失敗，請人工處理。` });
      return;
    }
    item.nextAt = now() + Math.min(2 ** item.attempts * 60000, 6 * 3600 * 1000);
    await store.put(key, item);
  }

  // ---------- 成功／失敗／退款 ----------
  async function writeLedger(key, sess, trade, info, kind) {
    if (await get(key)) return null;
    const entry = {
      key,
      kind,
      provider: info.provider,
      merchantTradeNo: info.merchantTradeNo,
      tradeNo: info.tradeNo,
      authId: info.authId,
      periodNo: info.periodNo || null,
      sessionId: sess.id,
      signRecordId: sess.recordId,
      orderNo: sess.orderNo,
      plan: sess.plan,
      amount: info.amount,
      currency: 'TWD',
      periodIndex: info.periodIndex ?? null,
      authCode: info.authCode || null,
      authorizedAt: info.authorizedAt || null,
      recordedAt: new Date(now()).toISOString(),
      env: trade.env,
      invoice: { status: 'pending' },
    };
    await store.put(key, entry);
    return entry;
  }

  async function issueInvoice(entry) {
    const inv = await invoice.issue(entry, env);
    entry.invoice = { ...inv, at: new Date(now()).toISOString() };
    await store.put(entry.key, entry);
  }

  async function onSuccess(sess, trade, info, source) {
    const lkey = `ledger:${info.provider}:${info.authId || info.tradeNo}`;
    const entry = await writeLedger(lkey, sess, trade, info, 'first');
    if (!entry) return 'DUPLICATE';
    await expireIfDue(sess);
    if (sess.status === S.DONE) {
      const bound = await get(`bound:${sess.id}`);
      if (bound && bound.merchant_trade_no === info.merchantTradeNo) return 'DUPLICATE';
      // 已完成又來一筆不同交易的成功（重複付款）→ 停扣並退這一筆
      await addEvent(sess, 'extra_payment', `${info.provider} ${info.merchantTradeNo}`);
      await refundTrade(sess, trade, info, { keepStatus: true });
      await save(sess);
      return 'EXTRA_REFUND';
    }
    if (!OPEN.includes(sess.status)) {
      // 作廢後才成功 → 自動停止定期定額並退首期
      sess.status = S.REFUND;
      await addEvent(sess, 'late_success', `${source} ${info.merchantTradeNo}`);
      await refundTrade(sess, trade, info, {});
      await save(sess);
      return 'LATE_REFUND';
    }
    const bound = {
      type: 'payment_bound',
      record_id: sess.recordId,
      sign_receipt: sess.receipt,
      contract_sha256: sess.contractSha256,
      session_id: sess.id,
      order_no: sess.orderNo,
      provider: info.provider,
      env: trade.env,
      merchant_trade_no: info.merchantTradeNo,
      trade_no: info.tradeNo,
      period_no: info.periodNo || null,
      amount: info.amount,
      period: sess.period,
      card_last4: info.card4 || null,
      auth_code: info.authCode || null,
      authorized_at: info.authorizedAt || null,
      source,
      created_at: new Date(now()).toISOString(),
    };
    bound.bound_sha256 = await sha256Hex(canonical(bound));
    await store.put(`bound:${sess.id}`, bound);
    sess.status = S.DONE;
    sess.completedAt = bound.created_at;
    sess.card4 = info.card4 || null;
    await addEvent(sess, 'completed', `${source} ${info.merchantTradeNo}`);
    await save(sess);
    await issueInvoice(entry);
    await mailer.send({ kind: 'charge_ok', to: sess.payerEmail, subject: '【ThinkBIG】首期信用卡授權成功', text: `訂單 ${sess.orderNo}：首期新臺幣 ${info.amount} 元授權成功。合約副本由簽約系統另寄。` });
    await queueCallback(sess, S.DONE);
    logEvt('payment_completed', { orderNo: sess.orderNo, provider: info.provider, source });
    return 'OK';
  }

  async function onFailure(sess, info, source) {
    await addEvent(sess, 'payment_failed', `${source} ${info.merchantTradeNo} ${info.code ?? ''}`);
    if (sess.current === info.merchantTradeNo && [S.IN, S.PENDING].includes(sess.status)) {
      sess.status = S.FAILED;
      sess.lastError = String(info.message || '授權未成功').slice(0, 100);
      if (sess.attempts >= MAX_ATTEMPTS) {
        sess.lockedUntil = now() + LOCK_MS;
        sess.attempts = 0;
      }
    }
    await save(sess);
    logEvt('payment_failed', { orderNo: sess.orderNo, source });
    return 'AUTH_FAILED';
  }

  async function refundTrade(sess, trade, info, { keepStatus }) {
    const results = [];
    let allOk = false;
    if (info.provider === 'ecpay') {
      const c = cfg.ecpay;
      const call = async (path, data) => {
        try {
          const d = await ecpay.callApi(fetchImpl, `${c.hosts.ecpayment}${path}`, c.merchantId, data, c.hashKey, c.hashIV);
          return { ok: Number(d.RtnCode) === 1, code: d.RtnCode };
        } catch (e) {
          return { ok: false, code: e.code || 'ERR' };
        }
      };
      const cancel = await call('/1.0.0/Cashier/CreditCardPeriodAction', { MerchantID: c.merchantId, MerchantTradeNo: info.merchantTradeNo, Action: 'Cancel' });
      results.push(['period_cancel', cancel]);
      let refund = await call('/1.0.0/Credit/DoAction', { MerchantID: c.merchantId, MerchantTradeNo: info.merchantTradeNo, TradeNo: info.tradeNo, Action: 'N', TotalAmount: info.amount });
      results.push(['abandon', refund]);
      if (!refund.ok) {
        refund = await call('/1.0.0/Credit/DoAction', { MerchantID: c.merchantId, MerchantTradeNo: info.merchantTradeNo, TradeNo: info.tradeNo, Action: 'R', TotalAmount: info.amount });
        results.push(['refund', refund]);
      }
      allOk = cancel.ok && refund.ok;
    } else {
      const c = cfg.newebpay;
      let term = { ok: false, code: 'NO_PERIODNO' };
      if (info.periodNo) {
        try {
          const form = await nwp.buildTerminateRequest({ merchantId: c.merchantId, merOrderNo: info.merchantTradeNo, periodNo: info.periodNo, hashKey: c.hashKey, hashIV: c.hashIV });
          const res = await fetchImpl(c.alterUrl, { method: 'POST', body: new URLSearchParams(form), signal: AbortSignal.timeout(30000) });
          const j = await res.json();
          const r = await nwp.decryptPeriodResult(j.period || j.Period, c.hashKey, c.hashIV);
          term = { ok: r.status === 'SUCCESS', code: r.status };
        } catch (e) {
          term = { ok: false, code: e.code || 'ERR' };
        }
      }
      results.push(['terminate', term]);
      results.push(['refund', { ok: false, code: 'MANUAL' }]); // 藍新首期刷退 API 不在定期定額手冊，先人工
      allOk = false;
    }
    await store.put(`refund:${info.provider}:${info.authId || info.tradeNo}`, { sessionId: sess.id, merchantTradeNo: info.merchantTradeNo, amount: info.amount, results, at: new Date(now()).toISOString() });
    await addEvent(sess, allOk ? 'refund_done' : 'refund_manual', results.map(([k, v]) => `${k}:${v.ok ? 'ok' : v.code}`).join(' '));
    if (!keepStatus) sess.status = allOk ? S.REFUNDED : S.REFUND_MANUAL;
    await mailer.send({ kind: 'late_payment_refund', to: sess.payerEmail, subject: '【ThinkBIG】付款已逾簽約期限，系統取消並退款', text: `訂單 ${sess.orderNo}：您的信用卡授權在付款期限之後才完成，本次簽署已失效。系統已停止自動扣款，首期新臺幣 ${info.amount} 元將原卡退回${allOk ? '' : '（由專人處理）'}。` });
    if (!allOk && cfg.tbNotifyEmail) {
      await mailer.send({ kind: 'refund_manual', to: cfg.tbNotifyEmail, subject: '【付款】需人工刷退', text: `訂單 ${sess.orderNo}（${info.provider} ${info.merchantTradeNo}）需人工停扣／刷退：${results.map(([k, v]) => `${k}:${v.ok ? 'ok' : v.code}`).join(' ')}` });
    }
    if (!keepStatus) await queueCallback(sess, sess.status);
    logEvt('refund', { orderNo: sess.orderNo, ok: allOk });
  }

  // ---------- 綠界 ----------
  async function processEcpay(r, source) {
    const c = cfg.ecpay;
    if (r.simulated) {
      logEvt('ecpay_simulated', { source });
      return 'SIMULATED';
    }
    if (r.merchantId !== c.merchantId) {
      logEvt('ecpay_reject', { source, code: 'MERCHANT_MISMATCH' });
      return 'MERCHANT_MISMATCH';
    }
    const trade = await get(`trade:${r.merchantTradeNo}`);
    if (!trade || trade.provider !== 'ecpay') {
      await store.put(`orphan:ecpay:${r.merchantTradeNo}:${now()}`, { source, rtnCode: r.rtnCode, tradeNo: r.tradeNo, amount: r.tradeAmt });
      logEvt('ecpay_orphan', { source, merchantTradeNo: r.merchantTradeNo });
      return 'ORDER_NOT_FOUND';
    }
    const sess = await get(`sess:${trade.sid}`);
    if (!sess) return 'ORDER_NOT_FOUND';
    const info = { provider: 'ecpay', merchantTradeNo: r.merchantTradeNo, tradeNo: r.tradeNo, authId: r.authId, authCode: r.authCode, amount: r.tradeAmt, card4: r.card4, authorizedAt: r.paymentDate, periodIndex: r.successTimes ?? 1, code: r.rtnCode, message: r.rtnMsg };
    if (!r.ok) return onFailure(sess, info, source);
    if (r.tradeAmt !== trade.amount || (r.periodAmount != null && r.periodAmount !== trade.amount)) {
      await addEvent(sess, 'amount_mismatch', `${source} ${r.merchantTradeNo}`);
      await save(sess);
      if (cfg.tbNotifyEmail) await mailer.send({ kind: 'amount_mismatch', to: cfg.tbNotifyEmail, subject: '【付款】金額不符', text: `訂單 ${sess.orderNo} ${r.merchantTradeNo} 回傳金額與訂單不符，未入帳。` });
      return 'AMOUNT_MISMATCH';
    }
    return onSuccess(sess, trade, info, source);
  }

  async function processEcpayPeriod(r) {
    const c = cfg.ecpay;
    if (r.simulated) return 'SIMULATED';
    if (r.merchantId !== c.merchantId) return 'MERCHANT_MISMATCH';
    const trade = await get(`trade:${r.merchantTradeNo}`);
    if (!trade || trade.provider !== 'ecpay') {
      await store.put(`orphan:ecpay:${r.merchantTradeNo}:${now()}`, { source: 'period', rtnCode: r.rtnCode, tradeNo: r.tradeNo });
      return 'ORDER_NOT_FOUND';
    }
    const sess = await get(`sess:${trade.sid}`);
    const amt = r.amount;
    if (!r.ok) {
      await store.put(`periodfail:${r.merchantTradeNo}:${now()}`, { rtnCode: r.rtnCode, msg: r.rtnMsg });
      await mailer.send({ kind: 'charge_failed', to: sess.payerEmail, subject: '【ThinkBIG】本期信用卡扣款未成功', text: `訂單 ${sess.orderNo} 本期扣款未成功。請依合約第 6 條之 1 更新卡片或改用匯款。` });
      return 'AUTH_FAILED';
    }
    if (amt !== trade.amount || (r.periodAmount != null && r.periodAmount !== trade.amount)) return 'AMOUNT_MISMATCH';
    if (sess.status !== S.DONE) {
      await addEvent(sess, 'period_on_non_completed', r.merchantTradeNo);
      await save(sess);
      return 'NOT_COMPLETED';
    }
    const info = { provider: 'ecpay', merchantTradeNo: r.merchantTradeNo, tradeNo: r.tradeNo, authId: r.authId, authCode: r.authCode, amount: amt, authorizedAt: r.paymentDate, periodIndex: r.successTimes };
    const entry = await writeLedger(`ledger:ecpay:${r.authId || `${r.tradeNo}-${r.successTimes}`}`, sess, trade, info, 'period');
    if (!entry) return 'DUPLICATE';
    await issueInvoice(entry);
    await mailer.send({ kind: 'charge_ok', to: sess.payerEmail, subject: '【ThinkBIG】信用卡扣款成功通知', text: `訂單 ${sess.orderNo}：第 ${r.successTimes ?? '?'} 期扣款新臺幣 ${amt} 元成功。電子發票將另行寄送。` });
    return 'OK';
  }

  async function ecpayStartToken(sess) {
    const c = cfg.ecpay;
    if (!c.hosts) return json({ error: 'gateway_not_allowed' }, 503);
    if (!c.merchantId || !c.hashKey || !c.hashIV || !cfg.base) return json({ error: 'not_configured' }, 503);
    const merchantTradeNo = ecpay.newMerchantTradeNo(new Date(now()));
    await store.put(`trade:${merchantTradeNo}`, { sid: sess.id, provider: 'ecpay', amount: sess.amount, env: c.hosts.mock ? 'mock' : c.env, createdAt: new Date(now()).toISOString() });
    sess.current = merchantTradeNo;
    sess.trades.push(merchantTradeNo);
    sess.attempts += 1;
    sess.status = S.IN;
    sess.lastError = null;
    await addEvent(sess, 'token_request', merchantTradeNo);
    await save(sess);
    const data = ecpay.buildTokenData({
      merchantId: c.merchantId,
      merchantTradeNo,
      amount: sess.amount,
      period: { type: sess.period.type, frequency: sess.period.frequency, times: sess.period.times },
      itemName: sess.prodDesc,
      tradeDesc: `ThinkBIG ${sess.orderNo}`,
      returnURL: `${cfg.base}/pay/ecpay/notify`,
      orderResultURL: `${cfg.base}/pay/ecpay/result`,
      periodReturnURL: `${cfg.base}/pay/ecpay/period-notify`,
      email: sess.payerEmail,
      customField: sess.orderNo,
      now: new Date(now()),
    });
    try {
      const d = await ecpay.callApi(fetchImpl, `${c.hosts.ecpg}/Merchant/GetTokenbyTrade`, c.merchantId, data, c.hashKey, c.hashIV);
      if (Number(d.RtnCode) !== 1 || typeof d.Token !== 'string') throw Object.assign(new Error('rtn'), { code: `RTN_${d.RtnCode}` });
      return json({ token: d.Token, server_type: c.hosts.serverType, sdk: c.hosts.sdk });
    } catch (e) {
      await onFailure(sess, { merchantTradeNo, code: e.code || 'ERR', message: '付款服務暫時無法使用，請稍後再試' }, 'token');
      logEvt('ecpay_token_failed', { code: e.code || 'ERR' });
      return json({ error: 'gateway', status: sess.status }, 502);
    }
  }

  async function ecpayPay(sess, payToken) {
    const c = cfg.ecpay;
    if (sess.status !== S.IN || !sess.current) return json({ error: 'bad_state', status: sess.status }, 409);
    if (typeof payToken !== 'string' || !/^[A-Za-z0-9_-]{1,64}$/.test(payToken)) return json({ error: 'pay_token' }, 422);
    let d;
    try {
      d = await ecpay.callApi(fetchImpl, `${c.hosts.ecpg}/Merchant/CreatePayment`, c.merchantId, { MerchantID: c.merchantId, PayToken: payToken, MerchantTradeNo: sess.current }, c.hashKey, c.hashIV);
    } catch (e) {
      await onFailure(sess, { merchantTradeNo: sess.current, code: e.code || 'ERR', message: '付款服務暫時無法使用，請稍後再試' }, 'create_payment');
      return json({ result: 'failed', status: S.FAILED }, 502);
    }
    const r = ecpay.normalizeResult(d);
    if (r.ok && r.threeDURL) {
      const u = new URL(r.threeDURL);
      if (u.protocol !== 'https:' && !(c.hosts.mock && u.origin === new URL(c.hosts.ecpg).origin)) return json({ error: 'bad_3d_url' }, 502);
      const s2 = await get(`sess:${sess.id}`);
      await addEvent(s2, '3ds_redirect', sess.current);
      await save(s2);
      return json({ result: 'redirect', url: r.threeDURL });
    }
    // 不含 3D：CreatePayment 直接回結果（這是我們主動對綠界的 TLS 呼叫，可信）；仍走同一套三層核對
    if (!r.merchantTradeNo) r.merchantTradeNo = sess.current;
    if (!r.merchantId) r.merchantId = c.merchantId;
    const code = await processEcpay(r, 'create_payment');
    const s2 = await get(`sess:${sess.id}`);
    return json({ result: s2.status === S.DONE ? 'completed' : 'failed', status: s2.status, code });
  }

  // ---------- 藍新（彈窗備案） ----------
  async function newebpayStart(sess) {
    const c = cfg.newebpay;
    if (!c.allowed) return text('payment endpoint not allowed', 503);
    if (!c.merchantId || !c.hashKey || !c.hashIV || !cfg.base) return text('payment not configured', 503);
    const merOrderNo = nwp.newMerOrderNo(new Date(now()));
    await store.put(`trade:${merOrderNo}`, { sid: sess.id, provider: 'newebpay', amount: sess.amount, env: c.isProduction ? 'production' : 'test', createdAt: new Date(now()).toISOString() });
    sess.current = merOrderNo;
    sess.trades.push(merOrderNo);
    sess.attempts += 1;
    sess.status = S.IN;
    sess.lastError = null;
    await addEvent(sess, 'newebpay_redirect', merOrderNo);
    await save(sess);
    const params = nwp.buildPeriodParams({
      merOrderNo,
      prodDesc: sess.prodDesc,
      periodAmt: sess.amount,
      periodType: sess.period.type,
      periodPoint: sess.period.point,
      periodStartType: 2,
      periodTimes: sess.period.times,
      payerEmail: sess.payerEmail,
      returnURL: `${cfg.base}/pay/newebpay/return`,
      notifyURL: `${cfg.base}/pay/newebpay/notify`,
      backURL: `${cfg.base}/pay/newebpay/back?s=${sess.id}`,
      timestamp: Math.floor(now() / 1000),
    });
    const postData = await nwp.encryptPeriodRequest(params, c.hashKey, c.hashIV);
    const nonce = newNonce();
    return html(
      `<!doctype html><html lang="zh-Hant"><head><meta charset="utf-8"><title>前往藍新信用卡授權</title></head><body><p>正在前往藍新金流信用卡授權頁…</p>
<form id="nwp" method="post" action="${esc(c.periodUrl)}"><input type="hidden" name="MerchantID_" value="${esc(c.merchantId)}"><input type="hidden" name="PostData_" value="${esc(postData)}"><noscript><button>前往付款</button></noscript></form>
<script nonce="${nonce}">document.getElementById('nwp').submit();</script></body></html>`,
      nonce,
    );
  }

  async function processNewebpay(periodHex, source) {
    const c = cfg.newebpay;
    let r;
    try {
      r = await nwp.decryptPeriodResult(periodHex, c.hashKey, c.hashIV);
    } catch (e) {
      logEvt('newebpay_reject', { source, code: e.code || 'ERR' });
      return { code: 'DECRYPT_FAILED' };
    }
    if (r.merchantId !== c.merchantId) return { code: 'MERCHANT_MISMATCH' };
    const trade = await get(`trade:${r.merOrderNo}`);
    if (!trade || trade.provider !== 'newebpay') {
      await store.put(`orphan:newebpay:${r.merOrderNo}:${now()}`, { source, status: r.status, tradeNo: r.tradeNo });
      return { code: 'ORDER_NOT_FOUND' };
    }
    const sess = await get(`sess:${trade.sid}`);
    const info = { provider: 'newebpay', merchantTradeNo: r.merOrderNo, tradeNo: r.tradeNo, authId: r.tradeNo, periodNo: r.periodNo, authCode: r.authCode, amount: r.amount, authorizedAt: r.authAt, periodIndex: r.alreadyTimes, code: r.status, message: r.message };
    if (r.kind === 'created') {
      if (!r.ok) return { code: await onFailure(sess, info, source), sid: sess.id };
      if (r.amount !== trade.amount) return { code: 'AMOUNT_MISMATCH', sid: sess.id };
      return { code: await onSuccess(sess, trade, info, source), sid: sess.id };
    }
    // 每期通知
    if (!r.ok) {
      await mailer.send({ kind: 'charge_failed', to: sess.payerEmail, subject: '【ThinkBIG】本期信用卡扣款未成功', text: `訂單 ${sess.orderNo} 第 ${r.alreadyTimes ?? '?'} 期扣款未成功。藍新不會自動重扣本期，請依合約第 6 條之 1 更新卡片或改用匯款。` });
      return { code: 'AUTH_FAILED', sid: sess.id };
    }
    if (r.amount !== trade.amount) return { code: 'AMOUNT_MISMATCH', sid: sess.id };
    if (sess.status !== S.DONE) return { code: 'NOT_COMPLETED', sid: sess.id };
    const entry = await writeLedger(`ledger:newebpay:${r.tradeNo}`, sess, trade, info, 'period');
    if (!entry) return { code: 'DUPLICATE', sid: sess.id };
    await issueInvoice(entry);
    await mailer.send({ kind: 'charge_ok', to: sess.payerEmail, subject: '【ThinkBIG】信用卡扣款成功通知', text: `訂單 ${sess.orderNo}：第 ${r.alreadyTimes ?? '?'} 期扣款新臺幣 ${r.amount} 元成功。` });
    return { code: 'OK', sid: sess.id };
  }

  /** 彈窗內顯示：通知原頁（同源）後關閉；沒有 opener 時整頁回到合約頁。 */
  function popupDone(sess, ok) {
    const nonce = newNonce();
    const back = sess ? `${sess.returnUrl}${sess.returnUrl.includes('?') ? '&' : '?'}paid=1` : '/';
    return html(
      `<!doctype html><html lang="zh-Hant"><head><meta charset="utf-8"><title>授權結果</title></head><body><p>${ok ? '授權已送出，請回到合約頁查看結果。' : '授權未完成，請回到合約頁重試。'}</p>
<script nonce="${nonce}">(function(){var o=${JSON.stringify(cfg.returnOrigin)},b=${JSON.stringify(back)};try{if(window.opener&&!window.opener.closed){window.opener.postMessage({type:'tb-pay-done'},o);window.close();return;}}catch(e){}location.replace(b);})();</script></body></html>`,
      nonce,
    );
  }

  function statusView(sess) {
    return {
      status: sess.status,
      provider: sess.provider,
      amount: sess.amount,
      expires_at: new Date(sess.expiresAtMs).toISOString(),
      attempts: sess.attempts,
      max_attempts: MAX_ATTEMPTS,
      locked_until: sess.lockedUntil && sess.lockedUntil > now() ? new Date(sess.lockedUntil).toISOString() : null,
      message: sess.status === S.FAILED ? sess.lastError : null,
      card_last4: sess.status === S.DONE ? sess.card4 : null,
      completed_at: sess.completedAt || null,
    };
  }

  async function createSession(req) {
    let raw;
    try {
      raw = await readText(req);
    } catch {
      return json({ error: 'too_large' }, 413);
    }
    const sig = await verifyIntakeSignature(cfg.linkSecret, req.headers, raw, Math.floor(now() / 1000));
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
    const v = validateIntake(body, { plans: cfg.plans, returnOrigin: cfg.returnOrigin });
    if (!v.ok) return json({ errors: v.errors }, 422);
    const d = v.data;
    const existingId = await get(`rec:${d.recordId}`);
    if (existingId) {
      const sess = await loadSession(existingId);
      for (const k of ['receipt', 'contractSha256', 'orderNo', 'amount', 'payerEmail', 'provider']) {
        if (sess[k] !== d[k]) return json({ error: 'conflict', field: k }, 409);
      }
      return json({ session_id: sess.id, status: sess.status, expires_at: new Date(sess.expiresAtMs).toISOString(), embed: { script: '/pay/embed.js', mount: '#tb-pay' } });
    }
    const id = newSessionId();
    const sess = {
      id,
      ...d,
      status: S.PENDING,
      createdAt: new Date(now()).toISOString(),
      expiresAtMs: now() + cfg.windowMs,
      attempts: 0,
      lockedUntil: null,
      trades: [],
      current: null,
      lastError: null,
      events: [],
    };
    await addEvent(sess, 'signed_pending_payment', d.orderNo);
    await store.put(`rec:${d.recordId}`, id);
    await save(sess);
    await scheduleAlarm();
    logEvt('session_created', { orderNo: d.orderNo, provider: d.provider });
    return json({ session_id: id, status: sess.status, expires_at: new Date(sess.expiresAtMs).toISOString(), embed: { script: '/pay/embed.js', mount: '#tb-pay' } });
  }

  async function scheduleAlarm() {
    if (!store.setAlarm) return;
    let next = Infinity;
    for (const [, v] of await store.list({ prefix: 'idx:pending:' })) next = Math.min(next, v);
    for (const [, v] of await store.list({ prefix: 'cb:' })) next = Math.min(next, v.nextAt);
    if (next !== Infinity) await store.setAlarm(Math.max(next, now() + 1000));
  }

  /** 到期作廢＋回呼重送。DO alarm 觸發；測試直接呼叫。 */
  async function sweep() {
    for (const [k] of await store.list({ prefix: 'idx:pending:' })) {
      const sess = await get(`sess:${k.slice('idx:pending:'.length)}`);
      if (sess) await expireIfDue(sess);
      else await store.delete(k);
    }
    for (const [k, v] of await store.list({ prefix: 'cb:' })) if (v.nextAt <= now()) await deliverCallback(k);
    await scheduleAlarm();
  }

  async function handle(req) {
    const url = new URL(req.url);
    const p = url.pathname;
    try {
      if (req.method === 'GET' && p === '/pay/health') return json({ ok: true, ecpay: cfg.ecpay.hosts ? (cfg.ecpay.hosts.mock ? 'mock' : cfg.ecpay.env) : 'disabled' });
      if (req.method === 'GET' && p === '/pay/embed.js') {
        return new Response(EMBED_JS, { headers: { 'content-type': 'text/javascript; charset=utf-8', 'cache-control': 'no-cache', 'x-content-type-options': 'nosniff' } });
      }
      if (req.method === 'POST' && p === '/pay/api/sessions') return await createSession(req);

      let m = p.match(/^\/pay\/api\/sessions\/([0-9a-f]{64})(\/ecpay\/token|\/ecpay\/pay)?$/);
      if (m) {
        const sess = await loadSession(m[1]);
        if (!sess) return json({ error: 'not_found' }, 404);
        if (req.method === 'GET' && !m[2]) return json(statusView(sess));
        if (req.method !== 'POST') return json({ error: 'method' }, 405);
        if (sess.provider !== 'ecpay') return json({ error: 'provider' }, 409);
        if (m[2] === '/ecpay/token') {
          if (![S.PENDING, S.FAILED, S.IN].includes(sess.status)) return json({ error: 'bad_state', status: sess.status }, 409);
          if (sess.lockedUntil && sess.lockedUntil > now()) return json({ error: 'locked', locked_until: new Date(sess.lockedUntil).toISOString() }, 429);
          return await ecpayStartToken(sess);
        }
        let b = {};
        try {
          b = JSON.parse(await readText(req));
        } catch {
          return json({ error: 'bad_json' }, 400);
        }
        return await ecpayPay(sess, b.pay_token);
      }

      if (req.method === 'POST' && (p === '/pay/ecpay/notify' || p === '/pay/ecpay/period-notify')) {
        let r;
        try {
          const outer = JSON.parse(await readText(req));
          r = ecpay.normalizeResult(await ecpay.openEnvelope(outer, cfg.ecpay.hashKey, cfg.ecpay.hashIV));
        } catch (e) {
          logEvt('ecpay_reject', { source: p, code: e.code || 'ERR' });
          return text('0|FAIL', 400);
        }
        const code = p.endsWith('period-notify') ? await processEcpayPeriod(r) : await processEcpay(r, 'return_url');
        if (code === 'MERCHANT_MISMATCH') return text('0|FAIL', 400);
        logEvt('ecpay_notify', { source: p, code });
        return text('1|OK');
      }

      if (req.method === 'POST' && p === '/pay/ecpay/result') {
        // OrderResultURL：瀏覽器 POST ResultData。解得開就照樣處理（同一套核對、冪等），再整頁回到合約頁。
        let sid = null;
        try {
          const ct = (req.headers.get('content-type') || '').toLowerCase();
          let rd;
          if (ct.startsWith('application/json')) rd = JSON.parse(await readText(req)).ResultData;
          else rd = (await req.formData()).get('ResultData');
          const outer = typeof rd === 'string' ? JSON.parse(rd) : rd;
          const r = ecpay.normalizeResult(await ecpay.openEnvelope(outer, cfg.ecpay.hashKey, cfg.ecpay.hashIV));
          const code = await processEcpay(r, 'order_result');
          const trade = await get(`trade:${r.merchantTradeNo}`);
          sid = trade?.sid || null;
          logEvt('ecpay_result', { code });
        } catch (e) {
          logEvt('ecpay_result_reject', { code: e.code || 'ERR' });
        }
        const sess = sid ? await get(`sess:${sid}`) : null;
        if (!sess) return text('付款結果無法辨識，請回到合約頁重新整理。', 400);
        return new Response(null, { status: 303, headers: { location: `${sess.returnUrl}${sess.returnUrl.includes('?') ? '&' : '?'}paid=1` } });
      }

      if (req.method === 'GET' && p === '/pay/newebpay/start') {
        const sess = await loadSession(url.searchParams.get('s'));
        if (!sess || sess.provider !== 'newebpay') return text('not found', 404);
        if (![S.PENDING, S.FAILED, S.IN].includes(sess.status)) return text('not payable', 409);
        if (sess.lockedUntil && sess.lockedUntil > now()) return text('locked', 429);
        return await newebpayStart(sess);
      }
      if (req.method === 'GET' && p === '/pay/newebpay/back') {
        const sess = await loadSession(url.searchParams.get('s'));
        return popupDone(sess, false);
      }
      if (req.method === 'POST' && (p === '/pay/newebpay/notify' || p === '/pay/newebpay/return')) {
        const source = p.endsWith('notify') ? 'notify' : 'return';
        const ct = (req.headers.get('content-type') || '').toLowerCase();
        let period = '';
        if (ct.startsWith('application/x-www-form-urlencoded') || ct.startsWith('multipart/form-data')) {
          const fd = await req.formData();
          period = String(fd.get('Period') || fd.get('period') || '');
        }
        const out = await processNewebpay(period, source);
        const reject = out.code === 'DECRYPT_FAILED' || out.code === 'MERCHANT_MISMATCH';
        if (source === 'notify') return text(out.code, reject ? 400 : 200);
        const sess = out.sid ? await get(`sess:${out.sid}`) : null;
        return popupDone(sess, sess?.status === S.DONE);
      }

      if (req.method === 'POST' && p === '/pay/api/admin/outbox/drain') {
        if (!bearerOk(req, cfg.adminToken)) return json({ error: 'unauthorized' }, 401);
        const items = [];
        for (const [k, v] of await store.list({ prefix: 'outbox:' })) {
          items.push(v);
          await store.delete(k);
          if (items.length >= 50) break;
        }
        return json({ items });
      }

      if (req.method === 'GET' && p === '/pay/demo/contract' && cfg.allowDemo) {
        const sid = url.searchParams.get('s') || '';
        if (!/^[0-9a-f]{64}$/.test(sid)) return text('bad request', 400);
        const nonce = newNonce();
        const sdkOrigin = cfg.ecpay.hosts ? new URL(cfg.ecpay.hosts.sdk).origin : '';
        return html(
          `<!doctype html><html lang="zh-Hant"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>合約簽署（本機示範）</title></head><body>
<h1>合約簽署（本機示範頁，模擬 online-sign）</h1><p>甲方已完成簽署並封存。完成下方首期信用卡授權後，簽約才算完成。</p>
<div id="tb-pay"></div><script nonce="${nonce}" src="/pay/embed.js" data-session="${esc(sid)}"></script></body></html>`,
          nonce,
          200,
          `'self' ${sdkOrigin} https://code.jquery.com`,
        );
      }
      return text('not found', 404);
    } catch (e) {
      logEvt('unhandled', { path: p, name: e?.name || 'Error' });
      return text('internal error', 500);
    }
  }

  return { handle, sweep, cfg };
}
