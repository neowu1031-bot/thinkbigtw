/**
 * signing.js — 簽署驗證與加章的「可換介面」
 *
 * 已實作：emailOtp（產碼、雜湊保存、驗證、次數與時效）
 * 先留介面（呼叫會回 { implemented:false }，不擋主流程以外的步驟）：
 *   - smsOtp       B2C 簡訊 OTP（簡訊商未定）
 *   - moeacaCert   甲方以工商憑證自行簽章（B2B 選項 C）
 *   - partyBSigner 乙方以工商憑證幫成品 PDF 加章鎖檔（NEO 插卡執行，在 TB 本機做，不在 Worker）
 *   - pdfRenderer  合約全文＋稽核頁轉 PDF（在 TB 本機做；Worker 無中文字型）
 *
 * OTP 只存 SHA-256(pepper|signId|otp)，明文只進寄信佇列（短 TTL），不寫 log。
 */

const OTP_TTL_MS = 10 * 60 * 1000;
const OTP_MAX_TRIES = 5;

async function sha256Hex(s) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s));
  return Array.from(new Uint8Array(buf), (b) => b.toString(16).padStart(2, '0')).join('');
}

function timingSafeEqualHex(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string' || a.length !== b.length) return false;
  let d = 0;
  for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return d === 0;
}

export function newOtp() {
  const n = new Uint32Array(1);
  crypto.getRandomValues(n);
  return String(n[0] % 1000000).padStart(6, '0');
}

export const emailOtp = {
  name: 'email_otp',
  /** 產生 OTP 狀態（存進簽署紀錄 rec.otp）與要寄出的明文。 */
  async issue({ signId, pepper, now = Date.now() }) {
    if (!pepper) throw new Error('OTP_PEPPER 未設定');
    const otp = newOtp();
    return {
      otp,
      state: { channel: 'email', hash: await sha256Hex(`${pepper}|${signId}|${otp}`), expiresAt: now + OTP_TTL_MS, tries: 0, verifiedAt: null },
    };
  },
  /** 回傳 { ok, reason }，並就地更新 state.tries / verifiedAt。 */
  async verify({ signId, pepper, state, input, now = Date.now() }) {
    if (!state || state.verifiedAt) return { ok: false, reason: state?.verifiedAt ? 'already_verified' : 'no_otp' };
    if (now > state.expiresAt) return { ok: false, reason: 'expired' };
    if (state.tries >= OTP_MAX_TRIES) return { ok: false, reason: 'too_many_tries' };
    state.tries += 1;
    if (!/^\d{6}$/.test(String(input || ''))) return { ok: false, reason: 'format' };
    const ok = timingSafeEqualHex(await sha256Hex(`${pepper}|${signId}|${input}`), state.hash);
    if (ok) state.verifiedAt = new Date(now).toISOString();
    return { ok, reason: ok ? 'ok' : 'mismatch' };
  },
};

/** B2C 簡訊 OTP：介面先留。接上簡訊商後實作 issue/verify，簽名同 emailOtp。 */
export const smsOtp = {
  name: 'sms_otp',
  implemented: false,
  async issue() {
    return { implemented: false };
  },
  async verify() {
    return { ok: false, reason: 'not_implemented' };
  },
};

/** 選項 C：甲方用工商憑證簽。之後可能是 HiPKI 元件產出 PKCS#7，再上傳驗章。 */
export const moeacaCert = {
  name: 'moeaca_cert',
  implemented: false,
  async verifySignature(/* { pdfBytes, p7sBytes } */) {
    return { ok: false, reason: 'not_implemented' };
  },
};

/**
 * 乙方加章：由 TB 本機工具執行（NEO 插工商憑證卡輸 PIN），完成後呼叫 Worker
 * POST /admin/party-b-signed { signId, pdfSha256 } 回填。Worker 端只記結果。
 */
export const partyBSigner = { name: 'moeaca_cert_local', runsIn: 'tb-local', implemented: false };

/** PDF 產出：TB 本機把 /contract/audit/<id> 與合約全文印成 PDF（之後接 headless 瀏覽器），Worker 不做。 */
export const pdfRenderer = { name: 'tb-local-print', runsIn: 'tb-local', implemented: false };
