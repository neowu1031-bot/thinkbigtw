/**
 * intake.js — online-sign → 付款 Worker 的介面（AIO 付款版）
 *
 * online-sign（Worker thinkbigtw-sign，路由 /sign/*）在 stage=consent 簽署封存完成的同一個請求裡，
 * 以伺服器對伺服器呼叫：
 *
 *   POST /pay/api/sessions
 *   Headers: content-type: application/json
 *            x-tb-timestamp: <Unix 秒>（誤差 ≤ 300 秒）
 *            x-tb-signature: hex(HMAC-SHA256(SIGN_LINK_SECRET, `${timestamp}.${rawBody}`))
 *   Body（欄位名沿用 online-sign 紀錄）：
 *     {
 *       "record_id": "<uuid>",            封存紀錄 id（冪等鍵）
 *       "receipt": "<envelope.receipt>",  封存收據（payment_bound 會指回它）
 *       "contract_sha256": "<64 hex>",
 *       "stage": "consent",
 *       "order_no": "TB-2026-0001",
 *       "plan": "annual-basic",
 *       "amount": 1200,                   含稅金額（定期定額為每期同額）
 *       "period": { "type": "M", "frequency": 1, "times": 12, "point": "05" },
 *                                         單次付款省略 period，綠界用 type/frequency/times；藍新另需 point（M 時 01–31）
 *       "signer_email": "client@example.com",
 *       "provider": "ecpay-aio",              ecpay-aio（預設，整頁跳轉）| ecpay（須啟用）| newebpay（彈窗備案）
 *       "return_url": "https://thinkbigtw.com/sign/<token>"   付款／3D 驗證後回到的同一頁（必須與 RETURN_ORIGIN 同源）
 *     }
 *   回應 200：{ "session_id": "<64 hex>", "status": "signed_pending_payment", "expires_at": "<ISO，建立起 24 小時>",
 *              "embed": { "script": "/pay/embed.js", "mount": "#tb-pay" } }
 *     online-sign 在同一頁放：<div id="tb-pay"></div><script src="/pay/embed.js" data-session="<session_id>"></script>
 *   同一 record_id 重送：回同一個 session（核心欄位不同回 409）。
 *   錯誤：401 簽章／時間、422 欄位（errors[]）、409 衝突。
 *
 * 付款結果回呼 online-sign：見 callback.js（同一把 SIGN_LINK_SECRET，簽章字串前綴 "cb."）。
 */

const te = new TextEncoder();
const MAX_SKEW_S = 300;

function toHex(buf) {
  return Array.from(new Uint8Array(buf), (b) => b.toString(16).padStart(2, '0')).join('');
}

export async function sha256Hex(s) {
  return toHex(await crypto.subtle.digest('SHA-256', te.encode(s)));
}

export async function hmacHex(secret, msg) {
  const key = await crypto.subtle.importKey('raw', te.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return toHex(await crypto.subtle.sign('HMAC', key, te.encode(msg)));
}

export function safeEqual(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string' || a.length !== b.length) return false;
  let d = 0;
  for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return d === 0;
}

/** 給 online-sign 端照抄的簽章產生方式（測試也用它）。 */
export async function signIntake(secret, rawBody, nowS = Math.floor(Date.now() / 1000)) {
  const ts = String(nowS);
  return { 'x-tb-timestamp': ts, 'x-tb-signature': await hmacHex(secret, `${ts}.${rawBody}`) };
}

export async function verifyIntakeSignature(secret, headers, rawBody, nowS = Math.floor(Date.now() / 1000)) {
  if (!secret) return 'not_configured';
  const ts = headers.get('x-tb-timestamp') || '';
  const sig = (headers.get('x-tb-signature') || '').toLowerCase();
  if (!/^\d{9,11}$/.test(ts) || Math.abs(nowS - Number(ts)) > MAX_SKEW_S) return 'bad_timestamp';
  if (!safeEqual(await hmacHex(secret, `${ts}.${rawBody}`), sig)) return 'bad_signature';
  return 'ok';
}

const EMAIL_RE = /^[^\s@<>"']{1,64}@[A-Za-z0-9.-]{1,190}\.[A-Za-z]{2,24}$/;

export function validateIntake(b, { plans, returnOrigin }) {
  const errors = [];
  if (!b || typeof b !== 'object') return { ok: false, errors: ['body'] };
  if (!/^[0-9a-f-]{36}$/.test(String(b.record_id || ''))) errors.push('record_id');
  if (typeof b.receipt !== 'string' || !b.receipt || b.receipt.length > 200) errors.push('receipt');
  if (!/^[0-9a-f]{64}$/.test(String(b.contract_sha256 || ''))) errors.push('contract_sha256');
  if (b.stage !== 'consent') errors.push('stage');
  if (typeof b.order_no !== 'string' || !b.order_no || b.order_no.length > 64) errors.push('order_no');
  if (typeof b.plan !== 'string' || !b.plan || b.plan.length > 64) errors.push('plan');
  const amount = b.amount;
  if (!Number.isInteger(amount) || amount < 1 || !Number.isSafeInteger(amount)) errors.push('amount');
  const plan = plans[b.plan];
  if (plan && plan.amount !== amount) errors.push('amount_plan_mismatch');
  const provider = b.provider == null ? 'ecpay-aio' : b.provider;
  if (!['ecpay-aio', 'ecpay', 'newebpay'].includes(provider)) errors.push('provider');
  const p = b.period && typeof b.period === 'object' ? b.period : {};
  const type = p.type;
  const frequency = p.frequency ?? 1;
  const times = p.times;
  const once = provider === 'ecpay-aio' && b.period == null;
  if (!once && provider !== 'newebpay') {
    const lim = { D: [365, 999], M: [12, provider === 'ecpay-aio' ? 999 : 99], Y: [1, provider === 'ecpay-aio' ? 99 : 9] }[type];
    if (!lim) errors.push('period.type');
    else {
      if (!Number.isInteger(frequency) || frequency < 1 || frequency > lim[0]) errors.push('period.frequency');
      if (!Number.isInteger(times) || times < 2 || times > lim[1]) errors.push('period.times');
    }
  } else if (!once) {
    if (!['D', 'W', 'M', 'Y'].includes(type)) errors.push('period.type');
    const point = String(p.point ?? '');
    const pointOk =
      (type === 'D' && /^\d{1,3}$/.test(point) && +point >= 2 && +point <= 999) ||
      (type === 'W' && /^[1-7]$/.test(point)) ||
      (type === 'M' && /^(0[1-9]|[12]\d|3[01])$/.test(point)) ||
      (type === 'Y' && /^(0[1-9]|1[0-2])(0[1-9]|[12]\d|3[01])$/.test(point));
    if (!pointOk) errors.push('period.point');
    if (!Number.isInteger(times) || times < 1 || times > 99) errors.push('period.times');
  }
  if (!EMAIL_RE.test(String(b.signer_email || ''))) errors.push('signer_email');
  const name = b.prod_desc || plan?.name || b.plan;
  if (typeof name !== 'string' || !name.trim() || name.length > 400 || /[\r\n]/.test(name)) errors.push('prod_desc');
  let returnUrl = '';
  try {
    const u = new URL(String(b.return_url || ''));
    if (u.origin !== returnOrigin || u.username || u.password) throw new Error('origin');
    returnUrl = u.toString();
  } catch {
    errors.push('return_url');
  }
  if (b.prod_desc != null && (typeof b.prod_desc !== 'string' || b.prod_desc.length > 100)) errors.push('prod_desc');
  return {
    ok: errors.length === 0,
    errors,
    data: {
      recordId: b.record_id,
      receipt: b.receipt,
      contractSha256: b.contract_sha256,
      orderNo: b.order_no,
      plan: b.plan,
      amount,
      provider,
      period: once ? null : { type, frequency, times, point: p.point != null ? String(p.point) : null },
      prodDesc: name,
      payerEmail: b.signer_email,
      returnUrl,
    },
  };
}

/** 64 hex 隨機 id（session id 兼存取憑證）。 */
export function newSessionId() {
  const b = new Uint8Array(32);
  crypto.getRandomValues(b);
  return toHex(b);
}

