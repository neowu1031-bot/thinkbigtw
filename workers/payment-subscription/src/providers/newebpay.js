/**
 * newebpay.js — 藍新 NewebPay 信用卡定期定額（NPA-B05 建立委託）加解密與欄位處理
 *
 * 依據：藍新《信用卡定期定額技術串接手冊》第 4 章
 *   - 請求：PostData_ = hex( AES-256-CBC( http_build_query(params), HashKey, HashIV ) )，PKCS7 填充
 *   - 回應：Period    = 同一把金鑰 AES-256-CBC 加密的 JSON（ReturnURL Form POST 與 NotifyURL 幕後 POST 都是這個欄位）
 *   - 定期定額 API 沒有 MPG 的 TradeSha（SHA256）欄位；完整性靠「能用我方金鑰解開＋PKCS7 正確＋JSON 正確」，
 *     再由 index.js 做業務層核對（MerchantID、訂單存在、金額相符）。見 README「驗簽說明」。
 *
 * 只用 Web Crypto，無第三方套件。金鑰一律由呼叫端從 env 傳入，本檔不讀 env、不寫 log。
 */

const te = new TextEncoder();
const td = new TextDecoder();

export const PERIOD_VERSION = '1.5';
export const TEST_PERIOD_URL = 'https://ccore.newebpay.com/MPG/period';
export const PROD_PERIOD_URL = 'https://core.newebpay.com/MPG/period';

function toHex(buf) {
  return Array.from(new Uint8Array(buf), (b) => b.toString(16).padStart(2, '0')).join('');
}

function fromHex(hex) {
  if (typeof hex !== 'string' || hex.length === 0 || hex.length % 2 !== 0 || !/^[0-9a-fA-F]+$/.test(hex)) {
    throw new NewebPayError('BAD_HEX', 'Period 不是合法的十六進位字串');
  }
  const out = new Uint8Array(hex.length / 2);
  for (let i = 0; i < out.length; i++) out[i] = parseInt(hex.substr(i * 2, 2), 16);
  return out;
}

export class NewebPayError extends Error {
  constructor(code, message) {
    super(message);
    this.code = code;
  }
}

async function importKey(hashKey, hashIV) {
  if (typeof hashKey !== 'string' || te.encode(hashKey).length !== 32) {
    throw new NewebPayError('BAD_KEY', 'HashKey 必須是 32 bytes');
  }
  if (typeof hashIV !== 'string' || te.encode(hashIV).length !== 16) {
    throw new NewebPayError('BAD_IV', 'HashIV 必須是 16 bytes');
  }
  const key = await crypto.subtle.importKey('raw', te.encode(hashKey), { name: 'AES-CBC' }, false, ['encrypt', 'decrypt']);
  return { key, iv: te.encode(hashIV) };
}

/** 與 PHP http_build_query 相同結果（已用手冊範例逐 byte 比對，見 test/newebpay.test.js）。 */
export function buildQuery(params) {
  const usp = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    if (v === undefined || v === null) continue;
    usp.append(k, String(v));
  }
  return usp.toString();
}

export async function aesEncryptHex(plain, hashKey, hashIV) {
  const { key, iv } = await importKey(hashKey, hashIV);
  const ct = await crypto.subtle.encrypt({ name: 'AES-CBC', iv }, key, te.encode(plain));
  return toHex(ct);
}

export async function aesDecryptHex(hex, hashKey, hashIV) {
  const { key, iv } = await importKey(hashKey, hashIV);
  const bytes = fromHex(hex);
  if (bytes.length % 16 !== 0) throw new NewebPayError('BAD_BLOCK', '密文長度不是 16 的倍數');
  let pt;
  try {
    pt = await crypto.subtle.decrypt({ name: 'AES-CBC', iv }, key, bytes);
  } catch {
    // Web Crypto 在 PKCS7 填充不正確時丟錯 → 代表不是用我方金鑰加密的
    throw new NewebPayError('DECRYPT_FAILED', '解密失敗（金鑰不符或資料被竄改）');
  }
  return td.decode(pt);
}

/** ProdDesc 只允許中英數、空格、底線（手冊 4.3.1）；其他字元轉全形或移除。 */
export function sanitizeProdDesc(s) {
  return String(s)
    .replace(/[!-~]/g, (ch) => (/[A-Za-z0-9_]/.test(ch) ? ch : String.fromCharCode(ch.charCodeAt(0) + 0xfee0)))
    .replace(/[^\p{L}\p{N} _！-～]/gu, '')
    .slice(0, 100);
}

/** MerOrderNo：限英數與底線、30 字內、同商店不可重複。 */
export function newMerOrderNo(now = new Date()) {
  const ts = now.toISOString().replace(/[-:TZ.]/g, '').slice(0, 14); // yyyyMMddHHmmss (UTC)
  const rnd = new Uint8Array(5);
  crypto.getRandomValues(rnd);
  return `TB${ts}${toHex(rnd)}`; // 2+14+10 = 26 字
}

/**
 * 組出送往藍新的 PostData_ 明文參數（NPA-B05，Version 1.5）。
 * @param {object} o
 * @param {string} o.merOrderNo
 * @param {string} o.prodDesc
 * @param {number} o.periodAmt      每期金額（新台幣整數）
 * @param {'D'|'W'|'M'|'Y'} o.periodType
 * @param {string} o.periodPoint    M 時為 01–31
 * @param {1|2|3} o.periodStartType 2=立即授權第一期委託金額
 * @param {number} o.periodTimes    授權期數（最多 99）
 * @param {string} o.payerEmail
 * @param {string} o.returnURL
 * @param {string} o.notifyURL
 * @param {string} o.backURL
 * @param {number} [o.timestamp]    Unix 秒；預設現在（藍新容許誤差 120 秒）
 */
export function buildPeriodParams(o) {
  const amt = Number(o.periodAmt);
  if (!Number.isInteger(amt) || amt <= 0 || amt > 999999) throw new NewebPayError('BAD_AMT', 'PeriodAmt 需為 1–999999 整數');
  if (!/^[A-Za-z0-9_]{1,30}$/.test(o.merOrderNo)) throw new NewebPayError('BAD_ORDER', 'MerOrderNo 格式錯誤');
  if (!['D', 'W', 'M', 'Y'].includes(o.periodType)) throw new NewebPayError('BAD_TYPE', 'PeriodType 錯誤');
  const times = Number(o.periodTimes);
  if (!Number.isInteger(times) || times < 1 || times > 99) throw new NewebPayError('BAD_TIMES', 'PeriodTimes 需為 1–99');
  return {
    RespondType: 'JSON',
    TimeStamp: String(o.timestamp ?? Math.floor(Date.now() / 1000)),
    Version: PERIOD_VERSION,
    LangType: o.langType || 'zh-Tw',
    MerOrderNo: o.merOrderNo,
    ProdDesc: sanitizeProdDesc(o.prodDesc),
    PeriodAmt: String(amt),
    PeriodType: o.periodType,
    PeriodPoint: String(o.periodPoint),
    PeriodStartType: String(o.periodStartType ?? 2),
    PeriodTimes: String(times),
    ReturnURL: o.returnURL,
    PayerEmail: o.payerEmail,
    EmailModify: '0',
    PaymentInfo: 'N',
    OrderInfo: 'N',
    NotifyURL: o.notifyURL,
    BackURL: o.backURL,
  };
}

export async function encryptPeriodRequest(params, hashKey, hashIV) {
  return aesEncryptHex(buildQuery(params), hashKey, hashIV);
}

/**
 * 解開藍新回傳的 Period，並把兩種形態（建立完成 4.3.2 / 每期授權 4.3.3）正規化。
 * @returns {{status:string, message:string, kind:'created'|'period', ok:boolean, merchantId:string,
 *   merOrderNo:string, periodNo:string, tradeNo:string|null, amount:number|null, respondCode:string|null,
 *   authCode:string|null, authAt:string|null, alreadyTimes:number|null, totalTimes:number|null,
 *   nextAuthDate:string|null, raw:object}}
 */
export async function decryptPeriodResult(periodHex, hashKey, hashIV) {
  const plain = await aesDecryptHex(String(periodHex || '').trim(), hashKey, hashIV);
  let obj;
  try {
    obj = JSON.parse(plain);
  } catch {
    throw new NewebPayError('BAD_JSON', '解密內容不是 JSON');
  }
  if (!obj || typeof obj !== 'object' || typeof obj.Status !== 'string') {
    throw new NewebPayError('BAD_SHAPE', '回傳缺 Status');
  }
  const r = obj.Result && typeof obj.Result === 'object' ? obj.Result : {};
  const isPeriodNotify = 'AlreadyTimes' in r || 'AuthAmt' in r || 'OrderNo' in r;
  const amountRaw = isPeriodNotify ? r.AuthAmt : r.PeriodAmt;
  const respondCode = r.RespondCode != null ? String(r.RespondCode) : null;
  const tradeNo = r.TradeNo ? String(r.TradeNo) : null;
  return {
    status: obj.Status,
    message: typeof obj.Message === 'string' ? obj.Message : '',
    kind: isPeriodNotify ? 'period' : 'created',
    // 成功扣款＝Status SUCCESS＋銀行回應 00＋有交易序號（PeriodStartType=3 建立委託時不授權，沒有 TradeNo）
    ok: obj.Status === 'SUCCESS' && respondCode === '00' && !!tradeNo,
    merchantId: r.MerchantID != null ? String(r.MerchantID) : '',
    merOrderNo: r.MerchantOrderNo != null ? String(r.MerchantOrderNo) : '',
    periodNo: r.PeriodNo != null ? String(r.PeriodNo) : '',
    tradeNo,
    amount: amountRaw != null && amountRaw !== '' ? Number(amountRaw) : null,
    respondCode,
    authCode: r.AuthCode != null ? String(r.AuthCode) : null,
    authAt: r.AuthDate || r.AuthTime || null,
    alreadyTimes: r.AlreadyTimes != null ? Number(r.AlreadyTimes) : isPeriodNotify ? null : 1,
    totalTimes: r.TotalTimes != null ? Number(r.TotalTimes) : r.AuthTimes != null ? Number(r.AuthTimes) : null,
    nextAuthDate: r.NextAuthDate || null,
    raw: obj,
  };
}

export const TEST_ALTER_STATUS_URL = 'https://ccore.newebpay.com/MPG/period/AlterStatus';
export const PROD_ALTER_STATUS_URL = 'https://core.newebpay.com/MPG/period/AlterStatus';

/**
 * 修改委託狀態（NPA-B051，Version 1.0）：終止委託。作廢後才收到成功授權時用。
 * 回傳要 POST 的表單欄位；呼叫端送出後回應的 period 欄位用 decryptPeriodResult 解。
 */
export async function buildTerminateRequest({ merchantId, merOrderNo, periodNo, hashKey, hashIV, timestamp }) {
  const params = {
    RespondType: 'JSON',
    Version: '1.0',
    MerOrderNo: merOrderNo,
    PeriodNo: periodNo,
    AlterType: 'terminate',
    TimeStamp: String(timestamp ?? Math.floor(Date.now() / 1000)),
  };
  return { MerchantID_: merchantId, PostData_: await aesEncryptHex(buildQuery(params), hashKey, hashIV) };
}
