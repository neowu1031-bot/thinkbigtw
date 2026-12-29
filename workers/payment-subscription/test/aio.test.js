import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { createApp } from '../src/app.js';
import { mac, verify } from '../src/providers/ecpay-aio.js';
import { ADMIN, BASE, EC, MOCK, createSession, keys, makeHarness, req, sessionBody } from './harness.js';

const setup = () => makeHarness({ ENABLE_ECPAY_EMBED: '0' });
const admin = (h, path, data) => req(h, '/pay/api/admin/' + path, {
  method: data ? 'POST' : 'GET', body: JSON.stringify(data),
  headers: { authorization: 'Bearer ' + ADMIN },
});
const post = (h, path, body) => req(h, path, { method: 'POST', body: new URLSearchParams(body) });
async function quote(h, amount = 1200) {
  const res = await admin(h, 'links', { item_name: '設計 & 製作', amount, expires_at: new Date(h.clock.t + 60000).toISOString().replace(/\.\d+Z/, 'Z') });
  assert.equal(res.status, 201);
  return new URL((await res.json()).url).pathname;
}
async function start(h, path, method = 'Credit') {
  const res = await post(h, '/pay/aio/start/' + path.split('/').pop(), { method, amount: 1, item_name: 'bad' });
  assert.equal(res.status, 200);
  const html = await res.text();
  assert.ok(html.includes(MOCK + '/Cashier/AioCheckOut/V5'));
  const fields = Object.fromEntries([...html.matchAll(/name="(\w+)" value="([^"]*)"/g)].map(m => [m[1], m[2].replaceAll('&amp;', '&')]));
  assert.ok(await verify(new URLSearchParams(fields), h.app.cfg.ecpay));
  return fields;
}
async function signed(h, recurring = true) {
  const body = sessionBody({ provider: undefined, period: recurring ? sessionBody().period : null });
  const res = await createSession(h, body);
  assert.equal(res.status, 200);
  const { session_id, checkout_url } = await res.json();
  assert.equal(checkout_url, '/pay/aio/start/' + session_id);
  return start(h, checkout_url);
}
function notice(f, extra = {}) {
  return { MerchantID: EC.MID, MerchantTradeNo: f.MerchantTradeNo, TradeAmt: f.TotalAmount,
    TradeNo: 'T1', RtnCode: '1', PaymentType: f.ChoosePayment + '_Test', ...extra };
}
async function notify(h, fields, route = 'notify') {
  const CheckMacValue = await mac(fields, h.app.cfg.ecpay);
  return post(h, '/pay/aio/' + route, { ...fields, CheckMacValue });
}

test('2902 範例參數，虛構憑證獨立核對 SHA256', async () => {
  const raw = 'ChoosePayment=ALL&EncryptType=1&ItemName=Apple iphone 15&MerchantID=3002607&MerchantTradeDate=2023/03/12 15:30:23&MerchantTradeNo=ecpay20230312153023&PaymentType=aio&ReturnURL=https://www.ecpay.com.tw/receive.php&TotalAmount=30000&TradeDesc=促銷方案';
  const fields = Object.fromEntries(new URLSearchParams(raw));
  const c = { hashKey: 'fake', hashIV: 'mock' };
  const encoded = 'hashkey%3dfake%26choosepayment%3dall%26encrypttype%3d1%26itemname%3dapple+iphone+15%26merchantid%3d3002607%26merchanttradedate%3d2023%2f03%2f12+15%3a30%3a23%26merchanttradeno%3decpay20230312153023%26paymenttype%3daio%26returnurl%3dhttps%3a%2f%2fwww.ecpay.com.tw%2freceive.php%26totalamount%3d30000%26tradedesc%3d%e4%bf%83%e9%8a%b7%e6%96%b9%e6%a1%88%26hashiv%3dmock';
  assert.equal(await mac(fields, c), createHash('sha256').update(encoded).digest('hex').toUpperCase());
});

test('報價頁、伺服器定價、信用卡付款與並行重送', async () => {
  const h = setup();
  assert.equal((await req(h, '/pay/api/admin/collections')).status, 401);
  const path = await quote(h);
  const page = await (await req(h, path)).text();
  assert.match(page, /設計 &amp; 製作/);
  assert.match(page, /前往付款/);
  assert.doesNotMatch(page, /分期|國外卡/);
  const f = await start(h, path);
  assert.equal(f.TotalAmount, '1200');
  assert.equal(f.ItemName, '設計 & 製作');
  assert.equal(f.PeriodAmount, undefined);
  const results = await Promise.all([notify(h, notice(f)), notify(h, notice(f))]);
  for (const res of results) assert.equal(await res.text(), '1|OK');
  assert.equal(h.invoiceCalls.length, 1);
  assert.equal(h.callbacks.length, 0);
  assert.match(await (await req(h, path)).text(), /付款完成/);
});

test('合約單次付款，瀏覽器回跳不成立，伺服器通知才成立', async () => {
  const h = setup();
  assert.equal((await createSession(h)).status, 409);
  const f = await signed(h, false);
  assert.equal(f.PeriodReturnURL, undefined);
  const res = await post(h, new URL(f.OrderResultURL).pathname, notice(f));
  assert.equal(res.status, 303);
  assert.equal(res.headers.get('location'), BASE + '/sign/abc123token?paid=1');
  assert.equal(h.callbacks.length, 0);
  assert.equal(await (await notify(h, notice(f))).text(), '1|OK');
  assert.equal(h.callbacks[0].body.status, 'completed');
  assert.ok(h.callbacks[0].okSig);
});

test('偽造、重複欄位、錯誤商店、訂單、金額及模擬付款均拒絕', async () => {
  const h = setup();
  const f = await signed(h);
  const raw = notice(f);
  assert.equal((await post(h, '/pay/aio/notify', { ...raw, CheckMacValue: 'A'.repeat(64) })).status, 400);
  for (const extra of [{ MerchantID: 'wrong' }, { MerchantTradeNo: '0'.repeat(20) },
    { TradeAmt: '1' }, { SimulatePaid: '1' }, { tradeamt: '1200' }]) {
    assert.equal((await notify(h, { ...raw, ...extra })).status, 400);
  }
  assert.equal(h.invoiceCalls.length, 0);
});

test('ATM 取號與付款分開', async () => {
  const h = setup();
  const path = await quote(h);
  const f = await start(h, path, 'ATM');
  assert.equal(f.OrderResultURL, undefined);
  assert.equal(await (await notify(h, notice(f, { RtnCode: '2' }), 'atm')).text(), '1|OK');
  assert.equal(h.invoiceCalls.length, 0);
  assert.match(await (await req(h, path)).text(), /待付款/);
  await notify(h, notice(f));
  assert.equal(h.invoiceCalls.length, 1);
});

test('過期連結、晚到款項、重複付款轉人工', async () => {
  const h = setup();
  const path = await quote(h);
  const f = await start(h, path);
  h.clock.t += 61000;
  assert.match(await (await req(h, path)).text(), /已過期/);
  assert.equal((await post(h, '/pay/aio/start/' + path.split('/').pop(), { method: 'Credit' })).status, 409);
  await notify(h, notice(f));
  const another = await quote(h);
  const a = await start(h, another);
  const b = await start(h, another);
  await notify(h, notice(a));
  await notify(h, notice(b));
  assert.equal((await keys(h, 'refund:')).length, 2);
  assert.equal(h.mailer.sent.filter(m => m.kind === 'refund_manual').length, 2);
  assert.equal(h.invoiceCalls.length, 1);
  assert.deepEqual(h.external, []);
});

test('定期定額首期、第 2 期失敗與成功、重送、停扣', async () => {
  const h = setup();
  const f = await signed(h);
  assert.equal(f.PeriodAmount, f.TotalAmount);
  assert.equal(f.PeriodType, 'M');
  await notify(h, notice(f));
  const r = { MerchantID: EC.MID, MerchantTradeNo: f.MerchantTradeNo, Amount: f.TotalAmount,
    FirstAuthAmount: f.TotalAmount, Frequency: '1', ExecTimes: '12', PeriodType: 'M',
    TotalSuccessTimes: '1', gwsr: '21', RtnCode: '0' };
  await notify(h, r, 'period');
  await notify(h, r, 'period');
  assert.equal(h.mailer.sent.filter(m => m.kind === 'charge_failed').length, 1);
  const success = { ...r, gwsr: '22', TotalSuccessTimes: '2', RtnCode: '1' };
  assert.equal((await notify(h, { ...success, Amount: '1' }, 'period')).status, 400);
  await notify(h, success, 'period');
  await notify(h, success, 'period');
  assert.equal(h.invoiceCalls.length, 2);
  const sid = h.callbacks[0].body.session_id;
  let count = 0;
  h.app = createApp({ store: h.store, env: h.env, deps: { now: () => h.clock.t, fetch: async (url, init) => {
    count++;
    assert.equal(url, MOCK + '/Cashier/CreditCardPeriodAction');
    const fields = await verify(init.body, h.app.cfg.ecpay);
    assert.equal(fields.Action, 'Cancel');
    const result = { MerchantID: EC.MID, MerchantTradeNo: fields.MerchantTradeNo, RtnCode: '1' };
    return new Response(new URLSearchParams({ ...result, CheckMacValue: await mac(result, h.app.cfg.ecpay) }));
  } } });
  assert.equal((await admin(h, 'stop/' + sid, {})).status, 200);
  assert.equal((await admin(h, 'stop/' + sid, {})).status, 200);
  assert.equal(count, 1);
});

test('30 天門檻各通知一次，逾期移出統計', async () => {
  const h = setup();
  for (const amount of [349999, 1, 99999, 1, 1]) {
    const f = await start(h, await quote(h, amount));
    await notify(h, notice(f));
  }
  assert.equal(h.mailer.sent.filter(m => m.kind === 'threshold').length, 2);
  assert.equal((await (await admin(h, 'collections')).json()).amount, 450001);
  h.clock.t += 30 * 86400000;
  assert.equal((await (await admin(h, 'collections')).json()).amount, 0);
});

test('五次失敗鎖定 30 分鐘，回呼重送不重複入帳', async () => {
  const h = setup();
  const f = await signed(h);
  const path = new URL(f.OrderResultURL).pathname.replace('/result/', '/start/');
  let current = f;
  for (let i = 0; i < 5; i++) {
    if (i) current = await start(h, path);
    await notify(h, notice(current, { RtnCode: '0' }));
  }
  assert.equal((await req(h, path)).status, 429);
  h.clock.t += 1800001;
  h.state.callbackFails = true;
  const next = await start(h, path);
  await notify(h, notice(next));
  h.clock.t += 121000;
  h.state.callbackFails = false;
  await h.app.sweep();
  assert.equal(h.callbacks.length, 2);
  assert.equal(h.invoiceCalls.length, 1);
  assert.equal((await keys(h, 'cb:')).length, 0);
});

test('連續六次失敗通知 GM 一次，重送不增加次數', async () => {
  const h = setup();
  const f = await signed(h);
  await notify(h, notice(f));
  for (let i = 1; i <= 6; i++) {
    const fields = { MerchantID: EC.MID, MerchantTradeNo: f.MerchantTradeNo,
      Amount: f.TotalAmount, FirstAuthAmount: f.TotalAmount, Frequency: '1',
      ExecTimes: '12', PeriodType: 'M', TotalSuccessTimes: '1', gwsr: String(i), RtnCode: '0' };
    await notify(h, fields, 'period');
    await notify(h, fields, 'period');
  }
  assert.equal(h.mailer.sent.filter(m => m.kind === 'period_cancelled').length, 1);
  assert.equal(h.invoiceCalls.length, 1);
});
