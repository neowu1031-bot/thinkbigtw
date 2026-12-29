import { sha256Hex, safeEqual } from '../intake.js';

// 綠界公開的測試商店，金鑰人人可查；正式環境用到就等於任何人都能偽造付款通知。
const PUBLIC_TEST_MERCHANTS = ['2000132', '2000214', '3002599', '3002607', '3003008'];

export function gateway(c) {
  if (!c.hosts || !c.merchantId || !c.hashKey || !c.hashIV) return null;
  if (c.env === 'prod' && PUBLIC_TEST_MERCHANTS.includes(String(c.merchantId).trim())) return null;
  if (c.hosts.mock) return c.hosts.ecpg;
  return c.env === 'prod' ? 'https://payment.ecpay.com.tw' : 'https://payment-stage.ecpay.com.tw';
}

export async function mac(fields, c) {
  const keys = Object.keys(fields).filter(k => k !== 'CheckMacValue');
  const order = (a, b) => (a < b ? -1 : a > b ? 1 : 0);
  keys.sort((a, b) => order(a.toLowerCase(), b.toLowerCase()));
  const pairs = keys.map(k => k + '=' + fields[k]);
  const raw = ['HashKey=' + c.hashKey, ...pairs, 'HashIV=' + c.hashIV].join('&');
  const encoded = encodeURIComponent(raw).replaceAll('%20', '+').replaceAll("'", '%27').replaceAll('~', '%7e').toLowerCase();
  return (await sha256Hex(encoded)).toUpperCase();
}

export async function verify(raw, c) {
  const fields = Object.create(null);
  const seen = new Set();
  for (const [k, v] of new URLSearchParams(raw)) {
    if (!/^[a-zA-Z][a-zA-Z0-9_]*$/.test(k) || seen.has(k.toLowerCase())) return null;
    seen.add(k.toLowerCase());
    fields[k] = v;
  }
  if (!safeEqual(await mac(fields, c), fields.CheckMacValue)) return null;
  return fields.MerchantID === c.merchantId ? fields : null;
}

export async function checkout(cfg, sess, number, method, time) {
  const date = new Date(time + 8 * 3600000).toISOString().slice(0, 19);
  const fields = {
    MerchantID: cfg.ecpay.merchantId,
    MerchantTradeNo: number,
    MerchantTradeDate: date.replaceAll('-', '/').replace('T', ' '),
    PaymentType: 'aio',
    TotalAmount: sess.amount,
    TradeDesc: 'Think BIG',
    ItemName: sess.prodDesc,
    ReturnURL: cfg.base + '/pay/aio/notify',
    ChoosePayment: method,
    EncryptType: 1,
  };
  if (method === 'ATM') {
    // 虛擬帳號效期不超過付款期限太多，減少作廢後才轉帳（最短 1 天，預設 3 天）。
    fields.ExpireDate = Math.max(1, Math.min(3, Math.floor((sess.expiresAtMs - time) / 86400000)));
    fields.PaymentInfoURL = cfg.base + '/pay/aio/atm';
    fields.ClientBackURL = cfg.base + '/pay/l/' + sess.id;
  } else {
    fields.OrderResultURL = cfg.base + '/pay/aio/result/' + sess.id;
  }
  if (sess.period) Object.assign(fields, {
    PeriodAmount: sess.amount,
    PeriodType: sess.period.type,
    Frequency: sess.period.frequency,
    ExecTimes: sess.period.times,
    PeriodReturnURL: cfg.base + '/pay/aio/period',
  });
  fields.CheckMacValue = await mac(fields, cfg.ecpay);
  return fields;
}

// workerd 不支援 redirect: 'error'（會直接丟錯）；用 manual，3xx 不是 ok，一樣不跟隨轉址。
export async function cancel(c, number, time, fetchImpl) {
  const fields = {
    MerchantID: c.merchantId, MerchantTradeNo: number,
    Action: 'Cancel', TimeStamp: Math.floor(time / 1000),
  };
  fields.CheckMacValue = await mac(fields, c);
  const res = await fetchImpl(gateway(c) + '/Cashier/CreditCardPeriodAction', {
    method: 'POST', body: new URLSearchParams(fields), redirect: 'manual', signal: AbortSignal.timeout(15000),
  });
  if (!res.ok) return false;
  const result = await verify(await res.text(), c);
  // 90100149：該訂單已停用（先前已停扣，或連續失敗被綠界自動取消）。
  return result?.MerchantTradeNo === number && ['1', '90100149'].includes(result.RtnCode);
}

export async function query(c, number, period, time, fetchImpl) {
  const host = gateway(c);
  if (!host) return null;
  const fields = { MerchantID: c.merchantId, MerchantTradeNo: number, TimeStamp: Math.floor(time / 1000) };
  fields.CheckMacValue = await mac(fields, c);
  const path = period ? 'QueryCreditCardPeriodInfo' : 'QueryTradeInfo/V5';
  const res = await fetchImpl(host + '/Cashier/' + path, {
    method: 'POST', body: new URLSearchParams(fields), redirect: 'manual', signal: AbortSignal.timeout(15000),
  });
  if (res.status === 403) return { throttled: true };
  if (!res.ok) return { retry: true };
  const raw = await res.text();
  if (!period) return verify(raw, c);
  // 2892 的 JSON 沒有檢查碼。僅接受完整、帶簽章的表單，避免把未簽的 ExecLog 當成通知。
  if (raw.trimStart().startsWith('{')) return null;
  return verify(raw, c);
}

export function periodCheckAt(anchor, period, index) {
  const day = 86400000;
  const date = new Date(anchor + 28800000);
  const step = (index - 1) * period.frequency;
  if (period.type === 'D') date.setUTCDate(date.getUTCDate() + step);
  else {
    const original = date.getUTCDate();
    date.setUTCDate(1);
    date.setUTCMonth(date.getUTCMonth() + step * (period.type === 'Y' ? 12 : 1));
    const last = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + 1, 0)).getUTCDate();
    date.setUTCDate(Math.min(original, last));
  }
  return Math.floor(date.getTime() / day) * day + day - 28800000;
}
