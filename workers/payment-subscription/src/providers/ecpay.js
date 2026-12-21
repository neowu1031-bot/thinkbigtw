/**
 * ecpay.js — 綠界 站內付 2.0（ECPG，一般特店）信用卡定期定額
 *
 * 依據（2026-12-16 逐頁核對的官方現行文件 developers.ecpay.com.tw，一般特店版，不是閘道商版）：
 *   - Getting Token by Trade  /22752/   POST {MerchantID, RqHeader:{Timestamp}, Data}
 *   - Creating Payment         /22762/   PayToken → 3DS 時回 ThreeDInfo.ThreeDURL（文件：不可用 iframe 開）
 *   - ReturnURL                /22767/   首期結果，伺服器 POST JSON，回 "1|OK"
 *   - OrderResultURL           /22772/   瀏覽器 POST，欄位 ResultData（JSON 字串）
 *   - PeriodReturnURL          /22777/   第 2 期起每期結果；只送一次、不重送
 *   - Capture/Refund DoAction  /22797/   Action N=放棄（未請款）/ R=退款
 *   - CreditCardPeriodAction   /32512/   Action Cancel=停止定期定額
 *   - AES Encryption           /22842/   JSON → URL encode → AES-128-CBC（PKCS7）→ Base64；解密反向
 *   - Test Information         /22696/   測試商店 3002607（模擬 3D）、2000132（不含 3D）
 *
 * 驗章說明：站內付 2.0 全系列 API 與通知都用 AES 加密的 Data，**沒有 CheckMacValue**
 * （CheckMacValue 是全方位金流 AIO 的機制）。完整性＝能用 HashKey/IV 解開＋PKCS7 正確＋JSON 正確，
 * 再由 app.js 做商店代號／訂單／金額三層核對。
 */

const te = new TextEncoder();
const td = new TextDecoder();

// 正式網址核對（2026-12-21）：https://developers.ecpay.com.tw/22752/、22762/、22797/、32512/；SDK：22708/。
export const ECPAY_HOSTS = {
  stage: { ecpg: 'https://ecpg-stage.ecpay.com.tw', ecpayment: 'https://ecpayment-stage.ecpay.com.tw', sdk: 'https://ecpg-stage.ecpay.com.tw/Scripts/sdk-1.0.0.js', serverType: 'Stage' },
  prod: { ecpg: 'https://ecpg.ecpay.com.tw', ecpayment: 'https://ecpayment.ecpay.com.tw', sdk: 'https://ecpg.ecpay.com.tw/Scripts/sdk-1.0.0.js', serverType: 'Prod' },
};

export class EcpayError extends Error {
  constructor(code, message) {
    super(message);
    this.code = code;
  }
}

/** Worker secrets 唯一來源；正式環境在初始化時拒絕缺值，不套用預設憑證。 */
export function loadCredentials(env) {
  const credentials = {
    merchantId: env.ECPAY_MERCHANT_ID,
    hashKey: env.ECPAY_HASH_KEY,
    hashIV: env.ECPAY_HASH_IV,
  };
  if (env.ECPAY_ENV === 'prod') {
    for (const name of ['ECPAY_MERCHANT_ID', 'ECPAY_HASH_KEY', 'ECPAY_HASH_IV']) {
      if (typeof env[name] !== 'string' || !env[name].trim()) {
        throw new EcpayError('MISSING_PROD_SECRET', `正式環境缺少 Worker secret：${name}`);
      }
    }
  }
  return credentials;
}

function b64encode(buf) {
  let s = '';
  for (const b of new Uint8Array(buf)) s += String.fromCharCode(b);
  return btoa(s);
}

function b64decode(str) {
  if (typeof str !== 'string' || !/^[A-Za-z0-9+/]+={0,2}$/.test(str) || str.length % 4 !== 0) throw new EcpayError('BAD_B64', 'Data 不是合法 Base64');
  const bin = atob(str);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

async function importKey(hashKey, hashIV) {
  if (typeof hashKey !== 'string' || te.encode(hashKey).length !== 16) throw new EcpayError('BAD_KEY', 'HashKey 必須 16 bytes（AES-128）');
  if (typeof hashIV !== 'string' || te.encode(hashIV).length !== 16) throw new EcpayError('BAD_IV', 'HashIV 必須 16 bytes');
  return { key: await crypto.subtle.importKey('raw', te.encode(hashKey), { name: 'AES-CBC' }, false, ['encrypt', 'decrypt']), iv: te.encode(hashIV) };
}

/** 綠界 URL encode：與文件範例一致（encodeURIComponent；空白另轉 +，與 .NET UrlEncode 相同）。 */
export function ecpayUrlEncode(s) {
  return encodeURIComponent(s).replace(/%20/g, '+');
}

export async function encryptData(obj, hashKey, hashIV) {
  const { key, iv } = await importKey(hashKey, hashIV);
  const plain = typeof obj === 'string' ? obj : JSON.stringify(obj);
  return b64encode(await crypto.subtle.encrypt({ name: 'AES-CBC', iv }, key, te.encode(ecpayUrlEncode(plain))));
}

export async function decryptData(b64, hashKey, hashIV) {
  const { key, iv } = await importKey(hashKey, hashIV);
  const bytes = b64decode(b64);
  if (bytes.length === 0 || bytes.length % 16 !== 0) throw new EcpayError('BAD_BLOCK', '密文長度錯誤');
  let pt;
  try {
    pt = td.decode(await crypto.subtle.decrypt({ name: 'AES-CBC', iv }, key, bytes));
  } catch {
    throw new EcpayError('DECRYPT_FAILED', '解密失敗（金鑰不符或資料被竄改）');
  }
  let text;
  try {
    text = decodeURIComponent(pt.replace(/\+/g, ' '));
  } catch {
    throw new EcpayError('BAD_URLENC', 'URL decode 失敗');
  }
  try {
    return JSON.parse(text);
  } catch {
    throw new EcpayError('BAD_JSON', '解密內容不是 JSON');
  }
}

/** MerchantTradeNo：英數、最長 20 字、不可重複。 */
export function newMerchantTradeNo(now = new Date()) {
  const ts = now.toISOString().replace(/[-:TZ.]/g, '').slice(2, 14); // yyMMddHHmmss
  const r = new Uint8Array(3);
  crypto.getRandomValues(r);
  return `TB${ts}${Array.from(r, (b) => b.toString(16).padStart(2, '0')).join('')}`; // 2+12+6=20
}

/** yyyy/MM/dd HH:mm:ss（台灣時間） */
export function taipeiDateTime(d = new Date()) {
  const t = new Date(d.getTime() + 8 * 3600 * 1000).toISOString();
  return `${t.slice(0, 4)}/${t.slice(5, 7)}/${t.slice(8, 10)} ${t.slice(11, 19)}`;
}

function sanitizeText(s, max) {
  return String(s ?? '')
    .replace(/[<>]/g, '')
    .slice(0, max);
}

/**
 * GetTokenbyTrade 的 Data（PaymentUIType=0 信用卡定期定額）。
 * period: { type:'D'|'M'|'Y', frequency, times }
 */
export function buildTokenData({ merchantId, merchantTradeNo, amount, period, itemName, tradeDesc, returnURL, orderResultURL, periodReturnURL, email, customField, now = new Date() }) {
  if (!Number.isInteger(amount) || amount < 1) throw new EcpayError('BAD_AMT', '金額需為正整數');
  if (!/^[A-Za-z0-9]{1,20}$/.test(merchantTradeNo)) throw new EcpayError('BAD_TRADENO', 'MerchantTradeNo 需英數 20 字內');
  const { type, frequency, times } = period;
  const limits = { D: [365, 999], M: [12, 99], Y: [1, 9] }[type];
  if (!limits) throw new EcpayError('BAD_PERIOD', 'PeriodType 只能 D/M/Y');
  if (!Number.isInteger(frequency) || frequency < 1 || frequency > limits[0]) throw new EcpayError('BAD_FREQ', 'Frequency 超出範圍');
  if (!Number.isInteger(times) || times < 2 || times > limits[1]) throw new EcpayError('BAD_TIMES', 'ExecTimes 超出範圍（至少 2 次）');
  return {
    MerchantID: merchantId,
    RememberCard: 0,
    PaymentUIType: 0,
    OrderInfo: {
      MerchantTradeDate: taipeiDateTime(now),
      MerchantTradeNo: merchantTradeNo,
      TotalAmount: amount,
      ReturnURL: returnURL,
      TradeDesc: sanitizeText(tradeDesc, 200),
      ItemName: sanitizeText(itemName, 400),
    },
    CardInfo: {
      PeriodAmount: amount,
      PeriodType: type,
      Frequency: frequency,
      ExecTimes: times,
      OrderResultURL: orderResultURL,
      PeriodReturnURL: periodReturnURL,
    },
    ConsumerInfo: email ? { Email: email } : undefined,
    CustomField: customField ? sanitizeText(customField, 200) : undefined,
  };
}

export async function buildEnvelope(merchantId, data, hashKey, hashIV, nowS = Math.floor(Date.now() / 1000)) {
  return { MerchantID: merchantId, RqHeader: { Timestamp: nowS }, Data: await encryptData(data, hashKey, hashIV) };
}

/** 解開綠界回應或通知的外層 {MerchantID, TransCode, Data}。TransCode≠1 時丟錯。 */
export async function openEnvelope(env, hashKey, hashIV) {
  if (!env || typeof env !== 'object') throw new EcpayError('BAD_SHAPE', '回應不是 JSON 物件');
  if (env.TransCode !== undefined && Number(env.TransCode) !== 1) throw new EcpayError('TRANS_FAILED', `TransCode=${env.TransCode}`);
  return decryptData(env.Data, hashKey, hashIV);
}

/** 呼叫 ECPG／ecpayment API。fetchImpl 由呼叫端注入（測試用假伺服器）。 */
export async function callApi(fetchImpl, url, merchantId, data, hashKey, hashIV) {
  const body = JSON.stringify(await buildEnvelope(merchantId, data, hashKey, hashIV));
  const res = await fetchImpl(url, { method: 'POST', headers: { 'content-type': 'application/json' }, body, signal: AbortSignal.timeout(30000) });
  if (!res.ok) throw new EcpayError('HTTP', `HTTP ${res.status}`);
  let outer;
  try {
    outer = await res.json();
  } catch {
    throw new EcpayError('BAD_JSON', '回應不是 JSON');
  }
  return openEnvelope(outer, hashKey, hashIV);
}

/**
 * 正規化付款結果（CreatePayment 直接回傳、ReturnURL、OrderResultURL、PeriodReturnURL 共用）。
 */
export function normalizeResult(d) {
  const oi = d?.OrderInfo || {};
  const ci = d?.CardInfo || {};
  return {
    ok: Number(d?.RtnCode) === 1,
    rtnCode: d?.RtnCode ?? null,
    rtnMsg: typeof d?.RtnMsg === 'string' ? d.RtnMsg.slice(0, 200) : '',
    merchantId: d?.MerchantID != null ? String(d.MerchantID) : '',
    simulated: Number(d?.SimulatePaid) === 1,
    merchantTradeNo: oi.MerchantTradeNo != null ? String(oi.MerchantTradeNo) : '',
    tradeNo: oi.TradeNo != null ? String(oi.TradeNo) : null,
    tradeAmt: oi.TradeAmt != null ? Number(oi.TradeAmt) : null,
    paymentDate: oi.PaymentDate || oi.TradeDate || null,
    authId: ci.Gwsr != null ? String(ci.Gwsr) : null, // 每次授權唯一，當冪等鍵
    authCode: ci.AuthCode != null ? String(ci.AuthCode) : null,
    amount: ci.Amount != null ? Number(ci.Amount) : oi.TradeAmt != null ? Number(oi.TradeAmt) : null,
    periodAmount: ci.PeriodAmount != null ? Number(ci.PeriodAmount) : null,
    successTimes: ci.TotalSuccessTimes != null ? Number(ci.TotalSuccessTimes) : null,
    execTimes: ci.ExecTimes != null ? Number(ci.ExecTimes) : null,
    card4: ci.Card4No != null ? String(ci.Card4No).slice(-4) : null,
    threeDURL: d?.ThreeDInfo?.ThreeDURL || null,
  };
}
