import { invoiceData, invoiceFields } from './invoice-fields.js';
/**
 * app.js — 付款核心（在 Durable Object 內執行，單一實例、強一致）
 *
 * 狀態機（session.status）：
 *   signed_pending_payment ─取得付款 Token／開彈窗─▶ payment_in_progress
 *   payment_in_progress ─驗證過的成功結果─▶ completed（寄雙方 PDF 由 online-sign 收到回呼後做）
 *   payment_in_progress ─失敗─▶ payment_failed ─同頁重試─▶ payment_in_progress（5 次後鎖 30 分鐘）
 *   未完成 ─建立起滿 PAYMENT_WINDOW_HOURS（預設 24）─▶ expired
 *   expired 後才收到成功 ─▶ refund_required ─▶ refund_manual（通知 GM）
 *
 * 付款結果只「附加」：payment_bound 紀錄（bound:<sid>）一經寫入不再修改，並以 sign_receipt 指回 online-sign 封存紀錄。
 * 前端回跳（OrderResultURL／ReturnURL 瀏覽器端）只用來觸發畫面更新；狀態只由解密驗證過的結果改變。
 */

import * as aio from './providers/ecpay-aio.js';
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
      'content-security-policy': `default-src 'none'; script-src 'nonce-${nonce}' ${extraCsp}; style-src 'nonce-${nonce}'; connect-src 'self'; form-action 'self' https://payment.ecpay.com.tw https://payment-stage.ecpay.com.tw https://ccore.newebpay.com https://core.newebpay.com; base-uri 'none'; frame-ancestors 'self'`,
      'x-content-type-options': 'nosniff',
      'referrer-policy': 'no-referrer',
      'x-robots-tag': 'noindex, nofollow',
    },
  });
}

function cfgRefund(base) {
  return base ? new URL('/refund/', base).href : '/refund/';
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
  // 正式環境的共用密鑰太短就視為未設定（管理端點與簽約介面一律拒絕）。
  const strong = (v) => (v && (ecEnv !== 'prod' || v.length >= 32) ? v : '');
  const nwpUrl = env.NEWEBPAY_PERIOD_URL || nwp.TEST_PERIOD_URL;
  const nwpProd = nwpUrl === nwp.PROD_PERIOD_URL;
  return {
    base,
    embedded: env.ENABLE_ECPAY_EMBED === '1',
    // 還沒實測的路徑預設關閉：線上簽約入口（含定期扣款）、ATM。
    signing: env.ENABLE_SIGNING === '1',
    atm: env.ENABLE_ATM === '1',
    refundUrl: env.REFUND_URL || cfgRefund(base),
    returnOrigin: env.RETURN_ORIGIN || (base ? new URL(base).origin : ''),
    plans,
    linkSecret: strong(env.SIGN_LINK_SECRET),
    callbackUrl: env.ONLINE_SIGN_CALLBACK_URL || '',
    adminToken: strong(env.ADMIN_TOKEN),
    tbNotifyEmail: env.TB_NOTIFY_EMAIL || '',
    windowMs: Math.max(1, Number(env.PAYMENT_WINDOW_HOURS || 24)) * 3600 * 1000,
    allowDemo: env.ALLOW_DEMO === '1',
    ecpay: { hosts: ecHosts, env: ecEnv, ...ecpay.loadCredentials(env) },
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

/** 進入序列佇列前先收完內容，慢速連線才不會卡住其他人的付款。超過上限回 null。 */
async function bufferBody(req) {
  if (!req.body) return req;
  if (Number(req.headers.get('content-length') || '0') > MAX_BODY) return null;
  const reader = req.body.getReader();
  const chunks = [];
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > MAX_BODY) {
      await reader.cancel().catch(() => {});
      return null;
    }
    chunks.push(value);
  }
  const body = new Uint8Array(size);
  let at = 0;
  for (const c of chunks) {
    body.set(c, at);
    at += c.byteLength;
  }
  return new Request(req.url, { method: req.method, headers: req.headers, body });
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
    if (sess.quote || !cfg.callbackUrl) return;
    const body = {
      type: 'payment_result',
      record_id: sess.recordId,
      session_id: sess.id,
      status,
      payment_bound: status === S.DONE ? await get(`bound:${sess.id}`) : null,
      at: new Date(now()).toISOString(),
    };
    const key = `cb:${sess.id}:${String(now()).padStart(15, '0')}-${crypto.randomUUID().slice(0, 6)}`;
    // 只排入佇列；狀態寫入完成後才由 flushCallbacks 送出。30 秒大於單次逾時，alarm 不會同時重送。
    await store.put(key, { body, attempts: 0, nextAt: now() + 30000 });
    outgoing.add(key);
    await scheduleAlarm();
  }
  const outgoing = new Set();
  async function flushCallbacks() {
    for (const key of [...outgoing]) if (outgoing.delete(key)) await deliverCallback(key);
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
    if (['ecpay', 'ecpay-aio'].includes(entry.provider)) await checkThresholds(entry.amount);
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
      // 已完成又來一筆不同交易的成功（重複付款）→ 交由 GM 核對
      await addEvent(sess, 'extra_payment', `${info.provider} ${info.merchantTradeNo}`);
      await refundTrade(sess, trade, info, { keepStatus: true });
      await save(sess);
      return 'EXTRA_REFUND';
    }
    if (!OPEN.includes(sess.status)) {
      // 作廢後才成功 → 交由 GM 核對
      await addEvent(sess, 'late_success', `${source} ${info.merchantTradeNo}`);
      await refundTrade(sess, trade, info, {});
      await save(sess);
      return 'LATE_REFUND';
    }
    if (sess.quote) {
      sess.status = S.DONE;
      sess.completedAt = entry.recordedAt;
      await addEvent(sess, 'completed', info.merchantTradeNo);
      sess.paidTrade = info.merchantTradeNo;
      await save(sess);
      await retain(sess);
      await scheduleAlarm();
      await issueInvoice(entry);
      if (cfg.tbNotifyEmail) await mailer.send({
        kind: 'invoice_ready', to: cfg.tbNotifyEmail, subject: '【Think BIG】付款成功，請開立發票',
        text: `訂單 ${sess.orderNo} 含稅 ${info.amount} 元\n${trade.invoice ? '請執行 paylink.py invoice ' + sess.orderNo + ' 查開票資料' : '客人未填發票資料，請聯絡客人'}`,
      });
      return 'OK';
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
    await mailer.send({ kind: 'charge_ok', to: sess.payerEmail, subject: '【Think BIG】付款成功', text: `訂單 ${sess.orderNo}：新臺幣 ${info.amount} 元付款成功。合約副本由簽約系統另寄。` });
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
    const key = 'refund:' + info.provider + ':' + (info.authId || info.tradeNo);
    await store.put(key, { status: S.REFUND_MANUAL, sessionId: sess.id,
      merchantTradeNo: info.merchantTradeNo, amount: info.amount, at: new Date(now()).toISOString() });
    if (!keepStatus) sess.status = S.REFUND_MANUAL;
    await mailer.send({ kind: S.REFUND_MANUAL, to: cfg.tbNotifyEmail,
      subject: '【付款】請人工核對退款', text: `訂單 ${sess.orderNo}，交易 ${info.merchantTradeNo}，新臺幣 ${info.amount} 元。請核對退款。${sess.period ? '這筆是定期扣款，後續各期仍會扣，請用交易編號呼叫停扣端點。' : ''}` });
    if (!keepStatus) await queueCallback(sess, S.REFUND_MANUAL);
  }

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
      await mailer.send({ kind: 'charge_failed', to: sess.payerEmail, subject: '【Think BIG】本期信用卡扣款未成功', text: `訂單 ${sess.orderNo} 本期扣款未成功。請依合約第 6 條之 1 更新卡片或改用匯款。` });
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
    await mailer.send({ kind: 'charge_ok', to: sess.payerEmail, subject: '【Think BIG】信用卡扣款成功通知', text: `訂單 ${sess.orderNo}：第 ${r.successTimes ?? '?'} 期扣款新臺幣 ${amt} 元成功。電子發票將另行寄送。` });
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
      tradeDesc: `Think BIG ${sess.orderNo}`,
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
      await mailer.send({ kind: 'charge_failed', to: sess.payerEmail, subject: '【Think BIG】本期信用卡扣款未成功', text: `訂單 ${sess.orderNo} 第 ${r.alreadyTimes ?? '?'} 期扣款未成功。藍新不會自動重扣本期，請依合約第 6 條之 1 更新卡片或改用匯款。` });
      return { code: 'AUTH_FAILED', sid: sess.id };
    }
    if (r.amount !== trade.amount) return { code: 'AMOUNT_MISMATCH', sid: sess.id };
    if (sess.status !== S.DONE) return { code: 'NOT_COMPLETED', sid: sess.id };
    const entry = await writeLedger(`ledger:newebpay:${r.tradeNo}`, sess, trade, info, 'period');
    if (!entry) return { code: 'DUPLICATE', sid: sess.id };
    await issueInvoice(entry);
    await mailer.send({ kind: 'charge_ok', to: sess.payerEmail, subject: '【Think BIG】信用卡扣款成功通知', text: `訂單 ${sess.orderNo}：第 ${r.alreadyTimes ?? '?'} 期扣款新臺幣 ${r.amount} 元成功。` });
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
      recurring: !!sess.period,
      stopped_at: sess.stoppedAt || null,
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
    if (d.provider === 'ecpay' && !cfg.embedded) return json({ error: 'disabled' }, 409);
    const existingId = await get(`rec:${d.recordId}`);
    if (existingId) {
      const sess = await loadSession(existingId);
      if (JSON.stringify(sess.period) !== JSON.stringify(d.period) || sess.prodDesc !== d.prodDesc) return json({ error: 'conflict' }, 409);
      for (const k of ['receipt', 'contractSha256', 'orderNo', 'amount', 'payerEmail', 'provider']) {
        if (sess[k] !== d[k]) return json({ error: 'conflict', field: k }, 409);
      }
      return sessionResponse(sess);
    }
    const sess = await openSession(d, now() + cfg.windowMs);
    return sessionResponse(sess);
  }

  function sessionResponse(sess) {
    return json({ session_id: sess.id, status: sess.status, expires_at: new Date(sess.expiresAtMs).toISOString(),
      checkout_url: sess.provider === 'ecpay-aio' ? '/pay/aio/start/' + sess.id : null,
      embed: { script: '/pay/embed.js', mount: '#tb-pay' } });
  }

  async function openSession(d, expiresAtMs) {
    const id = newSessionId();
    const sess = {
      id,
      ...d,
      status: S.PENDING,
      createdAt: new Date(now()).toISOString(),
      expiresAtMs,
      attempts: 0,
      lockedUntil: null,
      trades: [],
      current: null,
      lastError: null,
      events: [],
    };
    await addEvent(sess, sess.quote ? 'quote_created' : 'signed_pending_payment', d.orderNo);
    if (!sess.quote) await store.put(`rec:${d.recordId}`, id);
    await save(sess);
    await scheduleAlarm();
    logEvt('session_created', { orderNo: d.orderNo, provider: d.provider });
    return sess;
  }

  async function scheduleAlarm() {
    if (!store.setAlarm) return;
    let next = Infinity;
    for (const [, v] of await store.list({ prefix: 'idx:pending:' })) next = Math.min(next, v);
    for (const [, job] of await store.list({ prefix: 'check:' })) next = Math.min(next, job.at);
    for (const [, v] of await store.list({ prefix: 'cb:' })) next = Math.min(next, v.nextAt);
    for (const deadline of (await store.list({ prefix: 'retain:' })).values()) next = Math.min(next, deadline);
    if (next !== Infinity) await store.setAlarm(Math.max(next, now() + 1000));
  }

  function deadline(sess) {
    return sess.completedAt ? Date.parse(sess.completedAt) + 90 * 86400000 : sess.expiresAtMs + 7 * 86400000;
  }

  async function retain(sess) {
    await store.put('retain:' + sess.id, deadline(sess));
  }

  async function purgeInvoices() {
    for (const [key, at] of await store.list({ prefix: 'retain:' })) {
      if (at > now()) continue;
      const sess = await get('sess:' + key.slice(7));
      if (sess && deadline(sess) > now()) {
        await retain(sess);
        continue;
      }
      for (const number of sess?.trades || []) {
        const trade = await get('trade:' + number);
        if (trade?.invoice) {
          delete trade.invoice;
          await store.put('trade:' + number, trade);
        }
      }
      if (sess?.invoice) {
        delete sess.invoice;
        await save(sess);
      }
      await store.delete(key);
    }
  }

  async function migrateInvoices() {
    if (await get('invoiceMigration')) return;
    for (const sess of (await store.list({ prefix: 'sess:' })).values()) {
      if (sess.quote && sess.invoice) await retain(sess);
    }
    for (const [key, mail] of await store.list({ prefix: 'outbox:' })) {
      if (mail.kind !== 'invoice_ready') continue;
      const header = mail.text.match(/^訂單 Q[a-f0-9]{18} 含稅 \d+ 元/)?.[0];
      mail.text = (header || '') + '\n舊訂單請聯絡客人確認發票資料。';
      await store.put(key, mail);
    }
    await purgeInvoices();
    await scheduleAlarm();
    await store.put('invoiceMigration', true);
  }

  async function lookupInvoice(order) {
    const missing = () => json({ error: 'not_found' }, 404);
    for (const sess of (await store.list({ prefix: 'sess:' })).values()) {
      if (!sess.quote || sess.orderNo !== order || !sess.paidTrade || deadline(sess) <= now()) continue;
      const trade = await get('trade:' + sess.paidTrade);
      if (!trade?.invoice) return missing();
      const amount = sess.amount;
      const result = { order_no: order, item_name: sess.prodDesc, amount,
        paid_at: sess.completedAt, method: trade.method, invoice: trade.invoice };
      if (trade.invoice.kind === 'company') {
        result.net = Math.round(amount / 1.05);
        result.tax = amount - result.net;
      }
      return json(result);
    }
    return missing();
  }

  async function sweep() {
    await migrateInvoices();
    await purgeInvoices();
    for (const [k] of await store.list({ prefix: 'idx:pending:' })) {
      const sess = await get(`sess:${k.slice('idx:pending:'.length)}`);
      if (sess) await expireIfDue(sess);
      else await store.delete(k);
    }
    for (const [k, v] of await store.list({ prefix: 'cb:' })) if (v.nextAt <= now()) outgoing.add(k);
  }

  async function totals() {
    const cutoff = now() - 30 * 86400000;
    let amount = 0;
    for (const entry of (await store.list({ prefix: 'ledger:' })).values()) {
      const time = Date.parse(entry.recordedAt);
      if (time > cutoff && time <= now() && entry.env === cfg.ecpay.env &&
          ['ecpay', 'ecpay-aio'].includes(entry.provider)) amount += entry.amount;
    }
    return { amount, currency: 'TWD', days: 30, limit: 500000 };
  }

  async function checkThresholds(delta) {
    const { amount } = await totals();
    for (const limit of [350000, 450000]) {
      if (amount >= limit && amount - delta < limit) {
        await mailer.send({ kind: 'threshold', to: cfg.tbNotifyEmail,
          subject: '【付款】近 30 天收款達 ' + limit + ' 元',
          text: `綠界近 30 天收款 ${amount} 元，帳戶上限 500,000 元。` });
      }
    }
  }

  async function createQuote(req) {
    const body = await readText(req);
    let data;
    try { data = JSON.parse(body); } catch { return json({ error: 'bad_json' }, 400); }
    const { item_name, amount, expires_at } = data || {};
    const expiry = Date.parse(expires_at);
    if (!cfg.base) return json({ error: 'not_configured' }, 503);
    if (typeof item_name !== 'string' || !item_name.trim() || item_name.length > 400 ||
        /[\r\n]/.test(item_name) || !Number.isSafeInteger(amount) || amount <= 0 ||
        !/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:Z|[+-]\d\d:\d\d)$/.test(expires_at) ||
        !Number.isFinite(expiry) || expiry <= now()) return json({ error: 'invalid_quote' }, 422);
    const sess = await openSession({
      provider: 'ecpay-aio', quote: true, orderNo: 'Q' + newSessionId().slice(0, 18),
      amount, prodDesc: item_name.trim(), period: null,
    }, expiry);
    return json({ url: cfg.base + '/pay/l/' + sess.id, order_no: sess.orderNo, expires_at }, 201);
  }

  function quotePage(sess, error = '', data = {}, result = false, code = error ? 400 : 200) {
    const nonce = newNonce();
    const deadline = new Date(sess.expiresAtMs + 28800000).toISOString().slice(0, 16).replace('T', ' ');
    const status = {
      [S.DONE]: '付款完成', [S.EXPIRED]: '付款連結已過期',
      [S.REFUND_MANUAL]: '款項待人工核對', [S.IN]: '待付款，請確認付款結果後再試。',
      [S.FAILED]: '付款未成功，請重新選擇付款方式。',
    }[sess.status] || '';
    const form = !result && OPEN.includes(sess.status) ? `<form method="post" action="/pay/aio/start/${sess.id}">
      <input type="hidden" name="revision" value="${sess.current || ''}">
      ${error ? `<p role="alert">${esc(error)}</p>` : ''}
      ${invoiceFields(data, esc, nonce)}
      <fieldset><legend>付款方式</legend>
      <label><input type="radio" name="method" value="Credit" checked>信用卡／Apple Pay <small>Apple Pay 只在支援的裝置顯示</small></label>
      ${cfg.atm ? '<label><input type="radio" name="method" value="ATM">ATM 虛擬帳號</label>' : ''}</fieldset>
      ${sess.status === S.IN ? '<label><input type="checkbox" name="retry" required>我已確認上一筆未付款，要重新付款</label>' : ''}
      <button>前往付款</button></form>` : '';
    return html(`<!doctype html><html lang="zh-Hant-TW"><meta charset="utf-8">
      <meta name="viewport" content="width=device-width,initial-scale=1"><title>付款｜Think BIG</title>
      <style nonce="${nonce}">
      body{margin:0;background:#fff;color:#1a1a1a;font:16px/1.9 "Noto Sans TC",system-ui,sans-serif}
      main{box-sizing:border-box;width:100%;max-width:488px;margin:auto;padding:32px 24px}
      header{font-weight:900;letter-spacing:-.04em;font-size:24px;margin-bottom:40px;border-bottom:2px solid;padding-bottom:16px}header small{display:block;font-size:14px;font-weight:400;letter-spacing:0}
      h1{font-size:22px;overflow-wrap:anywhere;margin:0}
      strong{font-size:34px;letter-spacing:-.03em}small{color:#565656}fieldset>small{font-size:12px}
      fieldset{min-width:0;border:0;padding:0;margin:24px 0}legend{font-weight:700;margin-bottom:8px}
      label{display:flex;gap:10px;padding:14px 0;border-bottom:1px solid #ddd;cursor:pointer}
      label{flex-wrap:wrap;align-items:center}label small{font-size:13px;width:100%;padding-left:32px}
      label input:not([type=radio],[type=checkbox]){box-sizing:border-box;width:100%;font:inherit;padding:8px;border:1px solid #888;border-radius:6px}
      [role=alert]{color:#a00}input{accent-color:#151515;width:18px}button{font:inherit;background:#151515;color:white;
      width:100%;border:0;border-radius:8px;padding:14px;cursor:pointer}
      a{color:inherit}footer{margin:24px 0;text-align:center}
      </style><main><header>Think BIG<small>大想成業有限公司</small></header><h1>${esc(sess.prodDesc)}</h1>
      <strong>NT$ ${sess.amount.toLocaleString('en-US')}</strong> <small>含稅</small>
      <p>付款期限 ${deadline}（台灣時間）</p><p role="status">${status}</p>${cfg.ecpay.env === 'prod' ? '' : '<p>測試環境，不會實際扣款。</p>'}${form}
      ${result && OPEN.includes(sess.status) ? `<a href="/pay/l/${sess.id}">回付款頁</a>` : ''}
      <footer><a href="${esc(cfg.refundUrl)}">退款說明</a> · <a href="mailto:AI@thinkbigtw.com">AI@thinkbigtw.com</a></footer></main></html>`, nonce, code);
  }

  async function startAio(req, sess) {
    const host = aio.gateway(cfg.ecpay);
    if (!host || !cfg.base || (!cfg.ecpay.hosts.mock && !cfg.base.startsWith('https://'))) {
      return text('付款服務暫時無法使用', 503);
    }
    // 款項異常只靠通知 GM 處理，正式環境沒有收件人就不收款。
    if (cfg.ecpay.env === 'prod' && !cfg.tbNotifyEmail) return text('付款服務暫時無法使用', 503);
    if (!OPEN.includes(sess.status)) return text('此訂單已結束', 409);
    if (sess.lockedUntil > now()) return text('請稍後再試', 429);
    const form = sess.quote ? new URLSearchParams(await readText(req)) : null;
    const method = form ? form.get('method') : 'Credit';
    if (method !== 'Credit' && !(method === 'ATM' && cfg.atm)) return text('付款方式錯誤', 400);
    let details;
    if (form) {
      // 本頁是 referrer-policy: no-referrer，瀏覽器同源送出時 Origin 會是 "null"，不能當成跨站。
      const origin = req.headers.get('origin');
      if (['cross-site', 'same-site'].includes(req.headers.get('sec-fetch-site')) ||
          (origin && origin !== 'null' && origin !== new URL(req.url).origin))
        return text('請從付款頁重新送出', 403);
      const invoice = invoiceData(form);
      if (typeof invoice === 'string') return quotePage(sess, invoice, Object.fromEntries(form));
      if (form.get('revision') !== (sess.current || '')) return quotePage(sess, '付款資料已更新，請重新確認。', {}, false, 409);
      if (sess.status === S.IN && !form.has('retry')) return quotePage(sess, '請先確認上一筆付款結果。', {}, false, 409);
      details = invoice;
    }
    if (sess.attempts >= MAX_ATTEMPTS) {
      sess.lockedUntil = now() + LOCK_MS;
      sess.attempts = 0;
      await save(sess);
      return text('請稍後再試', 429);
    }
    let number;
    do {
      number = newSessionId().slice(0, 20);
    } while (await get('trade:' + number));
    const fields = await aio.checkout(cfg, sess, number, method, now());

    sess.current = number;
    sess.trades.push(number);
    sess.status = S.IN;
    sess.attempts++;
    await atomic(async () => {
      if (details) await retain(sess);
      await store.put('trade:' + number, { sid: sess.id, provider: sess.provider,
        env: cfg.ecpay.env, method, amount: sess.amount, ...(details && { invoice: details }) });
      await save(sess);
    });
    const start = now();
    // 接近期限才開始付款也要查得到；ATM 帳號可能活得比付款期限久，效期過後再查一次。
    const checks = [start + 900000, start + 7200000];
    if (sess.expiresAtMs - 60000 > start + 900000) checks.push(sess.expiresAtMs - 60000);
    if (method === 'ATM') checks.push(start + (fields.ExpireDate + 1) * 86400000);
    for (const at of checks) await store.put('check:' + number + ':' + at, { number, at });
    await scheduleAlarm();
    const nonce = newNonce();
    const inputs = Object.entries(fields).map(([k, v]) =>
      `<input type="hidden" name="${k}" value="${esc(v)}">`).join('');
    const page = html(`<!doctype html><html lang="zh-Hant-TW"><meta charset="utf-8">
      <meta name="viewport" content="width=device-width,initial-scale=1"><title>Think BIG</title>
      <form method="post" action="${host}/Cashier/AioCheckOut/V5">${inputs}
      <button>前往綠界付款</button></form>
      <script nonce="${nonce}">document.forms[0].submit()</script></html>`, nonce);
    page.headers.set('content-security-policy', `default-src 'none'; script-src 'nonce-${nonce}'; form-action ${host}; base-uri 'none'; frame-ancestors 'none'`);
    return page;
  }

  async function notifyAio(req, route) {
    const c = cfg.ecpay;
    const r = aio.gateway(c) && await aio.verify(await readText(req), c);
    return applyAio(r, route);
  }

  async function applyAio(r, route, fromQuery = false) {
    const c = cfg.ecpay;
    // 檢查碼正確、顯示已付款卻對不上訂單：綠界每期只通知一次，要讓 GM 知道（同一筆同原因只寄一次）。
    const reject = async (code) => {
      logEvt('aio_reject', { route, code });
      if (!fromQuery && r?.RtnCode === '1' && code !== 'SIMULATED') {
        const no = /^[A-Za-z0-9]{1,20}$/.test(r.MerchantTradeNo || '') ? r.MerchantTradeNo : 'unknown';
        const key = `aioalert:${no}:${code}`;
        if (!await get(key)) {
          await store.put(key, { at: now() });
          await mailer.send({ kind: 'aio_reject', to: cfg.tbNotifyEmail, subject: '【付款】收款通知對不上訂單',
            text: `交易 ${no}（${route}）未入帳，原因 ${code}。請到綠界後台核對。` });
        }
      }
      return text('invalid', 400);
    };
    if (!aio.gateway(c)) return reject('NOT_CONFIGURED');
    if (!r) return reject('BAD_MAC');
    if (r.SimulatePaid !== undefined && r.SimulatePaid !== '0') return reject('SIMULATED');
    if (!/^[a-f0-9]{20}$/.test(r.MerchantTradeNo || '')) return reject('ORDER_NOT_FOUND');
    const number = r.MerchantTradeNo;
    const trade = await get('trade:' + number);
    if (trade?.provider !== 'ecpay-aio' || trade.env !== c.env) return reject('ORDER_NOT_FOUND');
    const sess = await get('sess:' + trade.sid);
    const period = route === 'period';
    if (!sess || trade.amount !== sess.amount || String(sess.amount) !== (period ? r.Amount : r.TradeAmt)) return reject('AMOUNT_MISMATCH');
    if (!/^\d+$/.test(r.RtnCode || '')) return reject('BAD_FIELD');
    const ok = () => text('1|OK');
    if (route === 'atm') {
      if (trade.method !== 'ATM' || !r.PaymentType?.startsWith('ATM_')) return reject('METHOD_MISMATCH');
      if (r.RtnCode !== '2') {
        if (sess.status === S.IN && sess.current === number) await onFailure(sess, {
          merchantTradeNo: number, code: r.RtnCode, message: 'ATM 取號未成功',
        }, 'aio');
        return ok();
      }
      if (!trade.issued) {
        trade.issued = true;
        await store.put('trade:' + number, trade);
      }
      return ok();
    }
    if (period) {
      if (!sess.period || r.FirstAuthAmount !== String(sess.amount) ||
          r.PeriodType !== sess.period.type || r.Frequency !== String(sess.period.frequency) ||
          r.ExecTimes !== String(sess.period.times)) return reject('PERIOD_MISMATCH');
    } else if (r.PaymentType && !r.PaymentType.startsWith(trade.method + '_') &&
        !(trade.method === 'Credit' && !sess.period && /^ApplePay(?:_|$)/.test(r.PaymentType))) return reject('METHOD_MISMATCH');
    if (!period && r.RtnCode === '1' && !r.PaymentType) return reject('METHOD_MISMATCH');
    // 授權失敗可能沒有授權單號，成功則必須有。
    const id = (period ? r.gwsr : r.TradeNo) || (r.RtnCode === '1' ? '' : '0');
    if (!/^[a-zA-Z0-9]{1,40}$/.test(id)) return reject('BAD_FIELD');
    const index = period ? Number(r.TotalSuccessTimes) : 1;
    const info = { provider: sess.provider, merchantTradeNo: number, tradeNo: id,
      authId: number + ':' + (period ? 'period:' : 'first:') + id,
      amount: sess.amount, periodIndex: index, authorizedAt: r.ProcessDate || r.PaymentDate,
      code: r.RtnCode, message: '付款未成功' };
    const key = 'ledger:ecpay-aio:' + info.authId;
    if (await get(key)) return ok();
    await expireIfDue(sess);
    if (!period && trade.method === 'ATM' && r.RtnCode === '2') return ok();
    if (r.RtnCode !== '1') {
      const failKey = 'failed:' + info.authId + ':' + (r.ProcessDate || ''); // 失敗單號可能都是 0，加上處理時間分辨各期
      if (await get(failKey)) return ok();
      if (period) {
        trade.failures = (trade.failures || 0) + 1;
        if (trade.failures === 6) {
          trade.cancelledByGateway = true;
          await mailer.send({ kind: 'period_cancelled', to: cfg.tbNotifyEmail,
            subject: '【付款】連續六次扣款失敗', text: `訂單 ${sess.orderNo} 請核對綠界自動取消狀態。` });
        }
        await store.put('trade:' + number, trade);
        await mailer.send({ kind: 'charge_failed', to: sess.payerEmail,
          subject: '【Think BIG】本期扣款未成功', text: `訂單 ${sess.orderNo} 本期扣款未成功。` });
      } else await onFailure(sess, info, 'aio');
      await store.put(failKey, { code: r.RtnCode, at: now() });
      return ok();
    }
    if (!period) {
      await onSuccess(sess, trade, info, 'aio');
      if (sess.period && sess.status === S.DONE && (await get('bound:' + sess.id))?.merchant_trade_no === number) {
        const stamp = info.authorizedAt?.replaceAll('/', '-').replace(' ', 'T');
        const anchor = Date.parse(stamp + '+08:00');
        await schedulePeriod(number, sess, Number.isFinite(anchor) ? anchor : now(), 2);
      }
      return ok();
    }
    if (!Number.isInteger(index) || index < 2 || index > sess.period.times) return reject('BAD_PERIOD_INDEX');
    const bound = await get('bound:' + sess.id);
    const slot = 'period:' + number + ':' + index;
    const manual = sess.status !== S.DONE || bound?.merchant_trade_no !== number ||
      sess.stoppedAt || await get(slot);
    const entry = await writeLedger(key, sess, trade, info, 'period');
    trade.failures = 0;
    await store.put('trade:' + number, trade);
    if (manual) await refundTrade(sess, trade, info, { keepStatus: true });
    else {
      await store.put(slot, id);
      await issueInvoice(entry);
      await mailer.send({ kind: 'charge_ok', to: sess.payerEmail,
        subject: '【Think BIG】扣款成功', text: `訂單 ${sess.orderNo} 第 ${index} 期扣款新臺幣 ${sess.amount} 元成功。` });
    }
    return ok();
  }

  async function schedulePeriod(number, sess, anchor, index) {
    if (index > sess.period.times) return;
    const at = aio.periodCheckAt(anchor, sess.period, index);
    // seen：排程當下已入帳的續扣筆數。之後筆數有增加就代表這一期通知到了（成功期數會因失敗落後，不能直接對期數）。
    const seen = (await store.list({ prefix: 'period:' + number + ':' })).size;
    await store.put('check:' + number + ':period', { number, at, anchor, index, seen });
    await scheduleAlarm();
  }

  /** 只有對綠界的查詢在佇列外；讀寫一律在佇列與交易內，查完重新確認一次狀態。 */
  async function checkDue() {
    const jobs = await serial(() => store.list({ prefix: 'check:' }));
    let handled = 0;
    for (const [key, { at }] of jobs) {
      if (at > now()) continue;
      if (++handled > 20) break; // 其餘留給下一次 alarm，避免單次執行過久
      try {
        await runCheck(key);
      } catch (e) {
        // 一筆出錯不可擋住其他筆、到期作廢或回呼；延後再查。
        logEvt('query_error', { name: e?.name || 'Error' });
        await serial(async () => {
          const job = await get(key);
          if (job) await store.put(key, { ...job, at: now() + 900000 });
        });
      }
    }
  }

  /** 還需要查嗎？不需要就順手結案；回傳 null 或 { job, sess }。 */
  async function pendingCheck(key) {
    const job = await get(key);
    if (!job) return null;
    const { number, index } = job;
    const trade = await get('trade:' + number);
    const sess = trade && await get('sess:' + trade.sid);
    let settled = !sess || trade.stoppedAt || trade.cancelledByGateway || (index && sess.status !== S.DONE);
    // 看的是「這一筆交易」入帳沒，不看訂單狀態：重複付款、作廢後付款也要查得到。
    if (!settled && !index) settled = (await store.list({ prefix: 'ledger:ecpay-aio:' + number + ':first:' })).size > 0;
    if (settled) {
      await store.delete(key);
      return null;
    }
    if (index && (await store.list({ prefix: 'period:' + number + ':' })).size > (job.seen || 0)) {
      await store.delete(key);
      await schedulePeriod(number, sess, job.anchor, index + 1);
      return null;
    }
    return { job, sess };
  }

  async function runCheck(key) {
    const ready = await serial(() => atomic(async () => {
      const found = await pendingCheck(key);
      const pause = await get('checkPause');
      if (found && pause > now()) {
        await store.put(key, { ...found.job, at: pause });
        return null;
      }
      return found;
    }));
    if (!ready) return;
    const { number, index } = ready.job;
    let result;
    try {
      result = await aio.query(cfg.ecpay, number, !!index, now(), fetchImpl);
    } catch {
      result = { retry: true };
    }
    await serial(() => atomic(async () => {
      const found = await pendingCheck(key); // 查詢期間通知可能已入帳
      if (!found) return;
      const { job, sess } = found;
      if (result?.throttled) await store.put('checkPause', now() + 1800000);
      const tries = (job.tries || 0) + 1;
      if ((result?.throttled || result?.retry) && tries < 5) {
        // 被限流或連線失敗不算查過，延後重查；連續 5 次才交給 GM。
        await store.put(key, { ...job, tries, at: now() + (result.throttled ? 1800000 : 900000) });
        return;
      }
      let valid = result?.MerchantTradeNo === number;
      if (valid && index) {
        valid = result.RtnCode === '1' && result.TotalSuccessTimes === String(index);
      } else if (valid) {
        // 尚未付款、付款失敗或客人沒進到綠界都屬正常，不通知；已付款才核對金額。
        valid = /^\d+$/.test(result.TradeStatus || '') &&
          (result.TradeStatus !== '1' || result.TradeAmt === String(sess.amount));
      }
      if (valid && (index || result.TradeStatus === '1')) {
        const fields = index ? result : { ...result, RtnCode: '1' };
        const response = await applyAio(fields, index ? 'period' : 'notify', true);
        valid = response.ok;
      }
      if (!valid) await mailer.send({ kind: 'query_review', to: cfg.tbNotifyEmail,
        subject: '【付款】查單需人工核對',
        text: '交易 ' + number + (index ? ' 第 ' + index + ' 期' : '') + ' 查無有效結果，請核對綠界後台。' });
      else logEvt('aio_query_ok', { trade: number, index: index || 0, status: index ? 'period' : result.TradeStatus });
      await store.delete(key);
      if (index) await schedulePeriod(number, sess, job.anchor, index + 1);
    }));
  }

  async function stopAio(id) {
    // 64 碼＝已成立的合約；20 碼＝單一交易（作廢後才成功、重複成立的定期扣款也要停得掉）。
    const number = id.length === 64 ? (await get('bound:' + id))?.merchant_trade_no : id;
    const trade = number ? await get('trade:' + number) : null;
    const sess = trade ? await get('sess:' + trade.sid) : null;
    if (sess?.provider !== 'ecpay-aio' || !sess.period) return json({ error: 'not_active' }, 409);
    if (!trade.stoppedAt) {
      let stopped = false;
      try {
        stopped = !!aio.gateway(cfg.ecpay) && trade.env === cfg.ecpay.env &&
          await aio.cancel(cfg.ecpay, number, now(), fetchImpl);
      } catch (e) {
        logEvt('aio_cancel_error', { name: e?.name || 'Error' });
      }
      if (!stopped) return json({ error: 'cancel_failed' }, 502);
      trade.stoppedAt = new Date(now()).toISOString();
      await store.put('trade:' + number, trade);
      if ((await get('bound:' + sess.id))?.merchant_trade_no === number) {
        sess.stoppedAt = trade.stoppedAt;
        await save(sess);
      }
    }
    return json({ merchant_trade_no: number, stopped_at: trade.stoppedAt });
  }

  async function aioRoutes(req, p) {
    const post = req.method === 'POST';
    const read = req.method === 'GET';
    if (p.startsWith('/pay/api/admin/')) {
      if (!bearerOk(req, cfg.adminToken)) return json({ error: 'unauthorized' }, 401);
      const lookup = p.match(/^\/pay\/api\/admin\/invoice\/(Q[a-f0-9]{18})$/);
      if (read && lookup) return lookupInvoice(lookup[1]);
      if (post && p === '/pay/api/admin/links') return createQuote(req);
      if (read && p === '/pay/api/admin/collections') return json(await totals());
      const stop = p.match(/^\/pay\/api\/admin\/stop\/([0-9a-f]{64}|[0-9a-f]{20})$/);
      if (post && stop) return stopAio(stop[1]);
    }
    const hook = p.match(/^\/pay\/aio\/(notify|period|atm)$/);
    if (post && hook) return atomic(() => notifyAio(req, hook[1]));
    const page = p.match(/^\/pay\/(l|aio\/start|aio\/result)\/([0-9a-f]{64})$/);
    if (!page) return null;
    const sess = await loadSession(page[2]);
    if (sess?.provider !== 'ecpay-aio') return text('not found', 404);
    if (read && page[1] === 'l' && sess.quote) return quotePage(sess);
    if (page[1] === 'aio/start' && (post || (read && !sess.quote))) return startAio(req, sess);
    if (read && page[1] === 'aio/result' && sess.quote) return quotePage(sess, '', {}, true);
    if (post && page[1] === 'aio/result') {
      const back = new URL(sess.quote ? cfg.base + '/pay/aio/result/' + sess.id : sess.returnUrl);
      if (!sess.quote) back.searchParams.set('paid', '1');
      return new Response(null, { status: 303, headers: { location: back.href, 'cache-control': 'no-store' } });
    }
    return text('not found', 404);
  }

  async function handle(req) {
    const url = new URL(req.url);
    const p = url.pathname;
    try {
      const response = await aioRoutes(req, p);
      if (response) return response;
      if (req.method === 'GET' && p === '/pay/health') return json({ ok: true, ecpay: cfg.ecpay.hosts ? (cfg.ecpay.hosts.mock ? 'mock' : cfg.ecpay.env) : 'disabled' });
      if (req.method === 'GET' && p === '/pay/embed.js') {
        return new Response(EMBED_JS, { headers: { 'content-type': 'text/javascript; charset=utf-8', 'cache-control': 'no-cache', 'x-content-type-options': 'nosniff' } });
      }
      if (cfg.signing && req.method === 'POST' && p === '/pay/api/sessions') return await createSession(req);

      let m = p.match(/^\/pay\/api\/sessions\/([0-9a-f]{64})(\/ecpay\/token|\/ecpay\/pay)?$/);
      if (m) {
        const sess = await loadSession(m[1]);
        if (!sess) return json({ error: 'not_found' }, 404);
        if (req.method === 'GET' && !m[2]) return json(statusView(sess));
        if (req.method !== 'POST') return json({ error: 'method' }, 405);
        if (!cfg.embedded || sess.provider !== 'ecpay') return json({ error: 'provider' }, 409);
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

      if (!cfg.embedded && p.startsWith('/pay/ecpay/')) return text('disabled', 404);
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
        // OrderResultURL：瀏覽器 POST ResultData。只查找原頁。
        let sid = null;
        try {
          const ct = (req.headers.get('content-type') || '').toLowerCase();
          let rd;
          if (ct.startsWith('application/json')) rd = JSON.parse(await readText(req)).ResultData;
          else rd = (await req.formData()).get('ResultData');
          const outer = typeof rd === 'string' ? JSON.parse(rd) : rd;
          const r = ecpay.normalizeResult(await ecpay.openEnvelope(outer, cfg.ecpay.hashKey, cfg.ecpay.hashIV));
          const code = 'browser_return';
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

      if (req.method === 'POST' && p === '/pay/api/admin/outbox/ack') {
        if (!bearerOk(req, cfg.adminToken)) return json({ error: 'unauthorized' }, 401);
        let ids;
        try {
          ({ ids } = await req.json());
        } catch {
          return json({ error: 'bad_json' }, 400);
        }
        if (!Array.isArray(ids) || ids.length > 50 || !ids.every(id =>
          typeof id === 'string' && /^\d+-[a-f0-9-]{36}$/.test(id))) return json({ error: 'bad_ids' }, 400);
        await atomic(async () => {
          for (const id of ids) await store.delete('outbox:' + id);
        });
        return json({ ok: true });
      }

      if (req.method === 'POST' && p === '/pay/api/admin/outbox/drain') {
        if (!bearerOk(req, cfg.adminToken)) return json({ error: 'unauthorized' }, 401);
        const items = [];
        for (const [k, v] of await store.list({ prefix: 'outbox:' })) {
          items.push({ ...v, id: k.slice(7), internal: !!cfg.tbNotifyEmail && v.to === cfg.tbNotifyEmail });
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
      logEvt('unhandled', { path: p.replace(/[0-9a-f]{64}/g, '[id]'), name: e?.name || 'Error' });
      return text('internal error', 500);
    }
  }

  // 入帳、訂單狀態、通知信與回呼佇列要嘛全寫、要嘛全不寫；中途出錯回 500，綠界重送時才能重做。
  const atomic = (fn) => (store.transaction ? store.transaction(fn) : fn());

  // 同一個 DO 的請求與 alarm 依序處理，避免跨 await 重複入帳。
  let tail = Promise.resolve();
  function serial(task) {
    const result = tail.then(task);
    tail = result.catch(() => {});
    return result;
  }
  // 收內容與回呼 online-sign 都在佇列外進行，外部變慢不會擋住付款通知。
  async function receive(req) {
    let ready;
    try {
      ready = await bufferBody(req);
    } catch {
      return json({ error: 'bad_body' }, 400);
    }
    if (!ready) return json({ error: 'too_large' }, 413);
    const response = await serial(async () => {
      await migrateInvoices();
      return handle(ready);
    });
    await flushCallbacks();
    return response;
  }
  async function tick() {
    // 先做到期作廢與回呼，再查單；不論哪一步出錯都要排好下一次，否則之後的查單會全部停擺。
    try {
      await serial(sweep);
      await flushCallbacks();
      await checkDue();
      await flushCallbacks();
    } finally {
      await serial(scheduleAlarm);
    }
  }
  return { handle: receive, sweep: tick, cfg };
}
