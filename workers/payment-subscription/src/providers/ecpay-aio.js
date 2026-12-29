import { sha256Hex, safeEqual } from '../intake.js';

export function gateway(c) {
  if (!c.hosts || !c.merchantId || !c.hashKey || !c.hashIV) return null;
  if (c.hosts.mock) return c.hosts.ecpg;
  return c.env === 'prod' ? 'https://payment.ecpay.com.tw' : 'https://payment-stage.ecpay.com.tw';
}

export async function mac(fields, c) {
  const keys = Object.keys(fields).filter(k => k !== 'CheckMacValue');
  keys.sort((a, b) => a.toLowerCase().localeCompare(b.toLowerCase(), 'en'));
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

export async function cancel(c, number, time, fetchImpl) {
  const fields = {
    MerchantID: c.merchantId, MerchantTradeNo: number,
    Action: 'Cancel', TimeStamp: Math.floor(time / 1000),
  };
  fields.CheckMacValue = await mac(fields, c);
  const res = await fetchImpl(gateway(c) + '/Cashier/CreditCardPeriodAction', {
    method: 'POST', body: new URLSearchParams(fields), redirect: 'error', signal: AbortSignal.timeout(15000),
  });
  if (!res.ok) return false;
  const result = await verify(await res.text(), c);
  return result?.MerchantTradeNo === number && result.RtnCode === '1';
}
