/**
 * intake.js — online-sign → 本 Worker 的「建立定期定額」介面
 *
 * online-sign（~/think-big/products/online-sign，Worker thinkbigtw-sign）在 stage=consent 簽署封存完成
 * （engine.finish 寫 KV 並讀回驗證成功）之後，以伺服器對伺服器呼叫：
 *
 *   POST /subscriptions/create
 *   Headers:
 *     content-type: application/json
 *     x-tb-timestamp: <Unix 秒>                       與本機時間差 ≤ 300 秒
 *     x-tb-signature: hex(HMAC-SHA256(SIGN_LINK_SECRET, `${timestamp}.${rawBody}`))
 *   Body（欄位名沿用 online-sign 的紀錄欄位）：
 *     {
 *       "record_id":       "c0ffee00-....",      online-sign 封存紀錄 id（冪等鍵）
 *       "receipt":         "<envelope.receipt>", 封存收據（存證用，原樣保存）
 *       "contract_sha256": "<64 hex>",
 *       "stage":           "consent",            只接受 consent（開工同意 startconsent 不建扣款）
 *       "order_no":        "TB-2026-0001",       online-sign 訂單編號（對帳用；藍新 MerOrderNo 另產）
 *       "plan":            "annual-basic",       方案代碼；若 PLANS_JSON 有這個方案，金額必須相符
 *       "amount":          1200,                 每期金額，新臺幣含稅整數 1–999999
 *       "period":          { "type": "M", "point": "05", "times": 12, "start_type": 2 },
 *       "prod_desc":       "Think BIG 年約月費", 選填，預設用 plan
 *       "signer_email":    "client@example.com"  藍新付款人 Email、扣款通知收件人
 *     }
 *   回應 200：{ "subscription_id": "<record_id>", "pay_url": "https://<本Worker>/pay/start?t=<一次性token>", "expires_at": "<ISO>" }
 *     同一 record_id 再呼叫：回同一 subscription，重發新的 pay_url（舊 token 失效）；已授權成功則回 409 already_authorized。
 *   錯誤：401 簽章/時間不符、422 欄位錯誤（回 errors[]）、409 狀態不允許。
 *
 * online-sign 拿到 pay_url 後放進簽署完成頁或副本信。本 Worker 不會反向呼叫 online-sign。
 */

const te = new TextEncoder();
const MAX_SKEW_S = 300;
const PAY_TOKEN_TTL_S = 7 * 86400;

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

function safeEqual(a, b) {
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

export function validateIntake(b, plans) {
  const errors = [];
  if (!b || typeof b !== 'object') return { ok: false, errors: ['body'] };
  if (!/^[0-9a-f-]{36}$/.test(String(b.record_id || ''))) errors.push('record_id');
  if (typeof b.receipt !== 'string' || !b.receipt || b.receipt.length > 200) errors.push('receipt');
  if (!/^[0-9a-f]{64}$/.test(String(b.contract_sha256 || ''))) errors.push('contract_sha256');
  if (b.stage !== 'consent') errors.push('stage');
  if (typeof b.order_no !== 'string' || !b.order_no || b.order_no.length > 64) errors.push('order_no');
  if (typeof b.plan !== 'string' || !b.plan || b.plan.length > 64) errors.push('plan');
  const amount = b.amount;
  if (!Number.isInteger(amount) || amount < 1 || amount > 999999) errors.push('amount');
  const plan = plans[b.plan];
  if (plan && plan.amount !== amount) errors.push('amount_plan_mismatch');
  const p = b.period && typeof b.period === 'object' ? b.period : {};
  const type = p.type;
  if (!['D', 'W', 'M', 'Y'].includes(type)) errors.push('period.type');
  const point = String(p.point ?? '');
  const pointOk =
    (type === 'D' && /^\d{1,3}$/.test(point) && +point >= 2 && +point <= 999) ||
    (type === 'W' && /^[1-7]$/.test(point)) ||
    (type === 'M' && /^(0[1-9]|[12]\d|3[01])$/.test(point)) ||
    (type === 'Y' && /^(0[1-9]|1[0-2])(0[1-9]|[12]\d|3[01])$/.test(point));
  if (!pointOk) errors.push('period.point');
  if (!Number.isInteger(p.times) || p.times < 1 || p.times > 99) errors.push('period.times');
  const startType = p.start_type ?? 2;
  if (![1, 2, 3].includes(startType)) errors.push('period.start_type');
  if (!EMAIL_RE.test(String(b.signer_email || ''))) errors.push('signer_email');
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
      period: { type, point, times: p.times, startType },
      prodDesc: b.prod_desc || plan?.name || b.plan,
      payerEmail: b.signer_email,
    },
  };
}

export function newPayToken() {
  const b = new Uint8Array(32);
  crypto.getRandomValues(b);
  return toHex(b);
}

export { PAY_TOKEN_TTL_S };
