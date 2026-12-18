// 模擬綠界站內付 2.0（只供測試）：照官方文件的外層 {MerchantID,RqHeader/RpHeader,TransCode,Data} 與 AES Data 格式回應。
// 用綠界公開測試商店 3002607 的金鑰（developers.ecpay.com.tw/22696）。不連任何外部網路。
import { encryptData, decryptData, taipeiDateTime } from '../src/providers/ecpay.js';

export function createMockGateway({ merchantId, hashKey, hashIV, base, deliver }) {
  const orders = new Map();
  const calls = [];
  let gwsr = 10735000;
  const envelope = async (data, transCode = 1) => ({ MerchantID: merchantId, RpHeader: { Timestamp: Math.floor(Date.now() / 1000) }, TransCode: transCode, TransMsg: 'Success', Data: await encryptData(data, hashKey, hashIV) });
  const reply = async (data) => new Response(JSON.stringify(await envelope(data)), { headers: { 'content-type': 'application/json' } });

  function resultData(o, { ok = true, times = 1 } = {}) {
    gwsr += 1;
    return {
      RtnCode: ok ? 1 : 10100248,
      RtnMsg: ok ? 'Success' : '授權失敗',
      MerchantID: merchantId,
      OrderInfo: { MerchantTradeNo: o.no, TradeNo: o.tradeNo, TradeAmt: o.amount, TradeDate: o.tradeDate, PaymentType: 'Credit_CreditCard', PaymentDate: taipeiDateTime(), TradeStatus: ok ? '1' : '0' },
      CardInfo: { AuthCode: ok ? '777777' : '', Gwsr: gwsr, ProcessDate: taipeiDateTime(), Amount: o.amount, Eci: 5, Card6No: '431195', Card4No: '2222', PeriodType: o.period.PeriodType, Frequency: o.period.Frequency, ExecTimes: o.period.ExecTimes, PeriodAmount: o.period.PeriodAmount, TotalSuccessTimes: ok ? times : times - 1, TotalSuccessAmount: o.amount * (ok ? times : times - 1) },
    };
  }

  async function handle(req) {
    const url = new URL(req.url);
    const p = url.pathname;
    calls.push(p);
    if (p === '/sdk.js') return new Response('window.ECPay={};', { headers: { 'content-type': 'text/javascript' } });
    if (req.method === 'POST' && ['/Merchant/GetTokenbyTrade', '/Merchant/CreatePayment', '/1.0.0/Cashier/CreditCardPeriodAction', '/1.0.0/Credit/DoAction'].includes(p)) {
      const outer = await req.json();
      if (outer.MerchantID !== merchantId || !outer.RqHeader || Math.abs(outer.RqHeader.Timestamp - Date.now() / 1000) > 600) return reply({ RtnCode: 0, RtnMsg: 'header' });
      const d = await decryptData(outer.Data, hashKey, hashIV);
      if (p === '/Merchant/GetTokenbyTrade') {
        const oi = d.OrderInfo || {};
        const ci = d.CardInfo || {};
        const need = [d.MerchantID === merchantId, d.PaymentUIType === 0, d.RememberCard === 0, /^[A-Za-z0-9]{1,20}$/.test(oi.MerchantTradeNo || ''), /^\d{4}\/\d{2}\/\d{2} \d{2}:\d{2}:\d{2}$/.test(oi.MerchantTradeDate || ''), Number.isInteger(oi.TotalAmount), !!oi.ReturnURL, !!oi.TradeDesc, !!oi.ItemName, ci.PeriodAmount === oi.TotalAmount, ['D', 'M', 'Y'].includes(ci.PeriodType), Number.isInteger(ci.Frequency), Number.isInteger(ci.ExecTimes), !!ci.OrderResultURL, !!ci.PeriodReturnURL];
        if (need.includes(false) || orders.has(oi.MerchantTradeNo)) return reply({ RtnCode: 5100011, RtnMsg: 'param' });
        const token = `mocktoken${orders.size + 1}`;
        orders.set(oi.MerchantTradeNo, { no: oi.MerchantTradeNo, token, amount: oi.TotalAmount, tradeDate: oi.MerchantTradeDate, tradeNo: `2612${String(Date.now()).slice(-12)}`, returnURL: oi.ReturnURL, orderResultURL: ci.OrderResultURL, periodReturnURL: ci.PeriodReturnURL, period: ci });
        return reply({ RtnCode: 1, RtnMsg: 'Success', MerchantID: merchantId, Token: token, TokenExpireDate: taipeiDateTime(new Date(Date.now() + 1800000)) });
      }
      if (p === '/Merchant/CreatePayment') {
        const o = orders.get(d.MerchantTradeNo);
        if (!o || d.PayToken !== `pay-${o.token}`) return reply({ RtnCode: 0, RtnMsg: 'paytoken' });
        return reply({ RtnCode: 1, RtnMsg: 'Success', MerchantID: merchantId, OrderInfo: { MerchantTradeNo: o.no }, ThreeDInfo: { ThreeDURL: `${base}/3d?t=${o.no}` } });
      }
      return reply({ RtnCode: 1, RtnMsg: 'Success', MerchantID: merchantId, MerchantTradeNo: d.MerchantTradeNo });
    }
    // 模擬銀行 3D 頁：先由「綠界伺服器」送 ReturnURL，再回傳瀏覽器要 POST 到 OrderResultURL 的 ResultData
    if (p === '/3d') {
      const o = orders.get(url.searchParams.get('t'));
      if (!o) return new Response('no order', { status: 404 });
      const data = resultData(o, { ok: url.searchParams.get('result') !== 'fail' });
      const env = await envelope(data);
      if (url.searchParams.get('notify') !== '0') await deliver(o.returnURL, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(env) });
      return new Response(JSON.stringify({ orderResultURL: o.orderResultURL, ResultData: JSON.stringify(env) }), { headers: { 'content-type': 'application/json' } });
    }
    // 模擬第 n 期排程授權 → PeriodReturnURL
    if (p === '/period') {
      const o = orders.get(url.searchParams.get('t'));
      const data = resultData(o, { ok: url.searchParams.get('result') !== 'fail', times: Number(url.searchParams.get('times') || 2) });
      const res = await deliver(o.periodReturnURL, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(await envelope(data)) });
      return new Response(await res.text());
    }
    return new Response('not found', { status: 404 });
  }
  return { handle, orders, calls };
}
