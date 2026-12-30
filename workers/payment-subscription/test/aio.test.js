import { invoiceData } from '../src/invoice-fields.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { createApp } from '../src/app.js';
import { mac, verify } from '../src/providers/ecpay-aio.js';
import { assertWorkerd, ADMIN, BASE, EC, MOCK, createSession, keys, makeHarness, req, sessionBody } from './harness.js';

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
const personal = { kind: 'email', email: 'test@example.test', revision: '' };
async function start(h, path, method = 'Credit', data = personal) {
  const session = await h.store.get('sess:' + path.split('/').pop());
  const retry = session.current ? { revision: session.current, retry: 'on' } : {};
  const res = await post(h, '/pay/aio/start/' + path.split('/').pop(), { ...data, ...retry, method, amount: 1, item_name: 'bad' });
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
  assert.equal((await post(h, '/pay/aio/start/' + path.split('/').pop(), { ...personal, method: 'Credit' })).status, 409);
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

// ---- D4 資安審查補測（2026-12-29） ----
const PUBLIC_IV = 'EkRm7iFT261dpevs'; // 綠界文件 2902 公開範例，非正式金鑰
const periodNotice = (f, extra = {}) => ({ MerchantID: EC.MID, MerchantTradeNo: f.MerchantTradeNo,
  Amount: f.TotalAmount, FirstAuthAmount: f.TotalAmount, Frequency: '1', ExecTimes: '12', PeriodType: 'M',
  TotalSuccessTimes: '2', gwsr: '22', RtnCode: '1', ProcessDate: '2027/01/29 10:00:00', ...extra });
function withCancel(h, respond) {
  h.app = createApp({ store: h.store, env: h.env, deps: { now: () => h.clock.t, mailer: h.mailer, fetch: async (url, init) => {
    assertWorkerd(init);
    if (!String(url).endsWith('/Cashier/CreditCardPeriodAction')) return new Response('ok');
    const result = respond(Object.fromEntries(init.body));
    return new Response(new URLSearchParams({ ...result, CheckMacValue: await mac(result, h.app.cfg.ecpay) }));
  } } });
}

test('官方 2902 範例摘要相符；單引號與波浪號照 .NET 編碼', async () => {
  const c = { hashKey: 'pwFHCqoQZGmho4w6', hashIV: PUBLIC_IV };
  const raw = 'TradeDesc=促銷方案&PaymentType=aio&MerchantTradeDate=2023/03/12 15:30:23&MerchantTradeNo=ecpay20230312153023&MerchantID=3002607&ReturnURL=https://www.ecpay.com.tw/receive.php&ItemName=Apple iphone 15&TotalAmount=30000&ChoosePayment=ALL&EncryptType=1';
  assert.equal(await mac(Object.fromEntries(new URLSearchParams(raw)), c), '6C51C9E6888DE861FD62FB1DD17029FC742634498FD813DC43D4243B5685B840');
  const want = createHash('sha256').update('hashkey%3da%26itemname%3dneo%27s+%7e%26hashiv%3db').digest('hex').toUpperCase();
  assert.equal(await mac({ ItemName: "Neo's ~" }, { hashKey: 'a', hashIV: 'b' }), want);
});

test('入帳途中出錯：全部退回並回 500，綠界重送後正常完成', async () => {
  const h = setup();
  const f = await signed(h, false);
  const put = h.store.put;
  h.store.put = async (k, v) => { if (k.startsWith('bound:')) throw new Error('disk'); return put(k, v); };
  assert.equal((await notify(h, notice(f))).status, 500);
  assert.equal((await keys(h, 'ledger:')).length, 0);
  h.store.put = put;
  assert.equal(await (await notify(h, notice(f))).text(), '1|OK');
  assert.equal(h.callbacks.length, 1);
  assert.equal(h.callbacks[0].body.status, 'completed');
});

test('慢速或過大的請求不會卡住其他人的付款', async () => {
  const h = setup();
  const f = await start(h, await quote(h));
  let ctl;
  const slow = req(h, '/pay/aio/notify', { method: 'POST', duplex: 'half', body: new ReadableStream({ start(c) { ctl = c; } }) });
  assert.equal(await (await notify(h, notice(f))).text(), '1|OK');
  ctl.close();
  assert.equal((await slow).status, 400);
  assert.equal((await req(h, '/pay/aio/notify', { method: 'POST', body: 'a'.repeat(70000) })).status, 413);
});

test('回呼期間簽約端可回查狀態，不互相卡住', async () => {
  const h = setup();
  const f = await signed(h, false);
  let seen;
  h.app = createApp({ store: h.store, env: h.env, deps: { now: () => h.clock.t, mailer: h.mailer, fetch: async (url, init) => {
    const { session_id } = JSON.parse(init.body);
    seen = (await (await req(h, '/pay/api/sessions/' + session_id)).json()).status;
    return new Response('ok');
  } } });
  assert.equal(await (await notify(h, notice(f))).text(), '1|OK');
  assert.equal(seen, 'completed');
});

test('作廢後才成功的定期扣款，可用交易編號停扣；已停用視為完成', async () => {
  const h = setup();
  const f = await signed(h);
  h.clock.t += 25 * 3600000;
  await notify(h, notice(f));
  const mail = h.mailer.sent.find(m => m.kind === 'refund_manual');
  assert.match(mail.text, /後續各期仍會扣/);
  assert.ok(mail.text.includes(f.MerchantTradeNo));
  const sid = (await h.store.get('trade:' + f.MerchantTradeNo)).sid;
  let sent;
  withCancel(h, x => { sent = x; return { MerchantID: EC.MID, MerchantTradeNo: x.MerchantTradeNo, RtnCode: '0' }; });
  assert.equal((await admin(h, 'stop/' + sid, {})).status, 409);
  assert.equal((await admin(h, 'stop/' + f.MerchantTradeNo, {})).status, 502);
  withCancel(h, x => { sent = x; return { MerchantID: EC.MID, MerchantTradeNo: x.MerchantTradeNo, RtnCode: '90100149' }; });
  assert.equal((await req(h, '/pay/api/admin/stop/' + f.MerchantTradeNo, { method: 'POST' })).status, 401);
  assert.equal((await admin(h, 'stop/' + f.MerchantTradeNo, {})).status, 200);
  assert.equal(sent.MerchantTradeNo, f.MerchantTradeNo);
});

test('重複成立的定期扣款只停那一筆，原合約續扣照常', async () => {
  const h = setup();
  const a = await signed(h);
  const sid = (await h.store.get('trade:' + a.MerchantTradeNo)).sid;
  const b = await start(h, '/pay/aio/start/' + sid);
  await notify(h, notice(a));
  await notify(h, notice(b, { TradeNo: 'T2' }));
  withCancel(h, x => ({ MerchantID: EC.MID, MerchantTradeNo: x.MerchantTradeNo, RtnCode: '1' }));
  assert.equal((await admin(h, 'stop/' + b.MerchantTradeNo, {})).status, 200);
  assert.equal((await h.store.get('sess:' + sid)).stoppedAt, undefined);
  const before = h.mailer.sent.filter(m => m.kind === 'refund_manual').length;
  await notify(h, periodNotice(a), 'period');
  assert.equal(h.mailer.sent.filter(m => m.kind === 'refund_manual').length, before);
});

test('已付款但對不上訂單：不入帳並通知 GM 一次；偽造與模擬不通知', async () => {
  const h = setup();
  const f = await signed(h);
  await notify(h, notice(f, { TradeAmt: '1' }));
  await notify(h, notice(f, { TradeAmt: '1' }));
  await notify(h, notice(f, { SimulatePaid: '1' }));
  await post(h, '/pay/aio/notify', { ...notice(f), CheckMacValue: 'A'.repeat(64) });
  assert.equal(h.mailer.sent.filter(m => m.kind === 'aio_reject').length, 1);
  assert.equal((await keys(h, 'ledger:')).length, 0);
});

test('各期失敗的授權單號都是 0 時，仍分期計算', async () => {
  const h = setup();
  const f = await signed(h);
  await notify(h, notice(f));
  for (let i = 1; i <= 6; i++) {
    const r = periodNotice(f, { gwsr: '0', RtnCode: '10100058', TotalSuccessTimes: '1', ProcessDate: `2027/0${i}/28 10:00:00` });
    await notify(h, r, 'period');
    await notify(h, r, 'period');
  }
  assert.equal(h.mailer.sent.filter(m => m.kind === 'charge_failed').length, 6);
  assert.equal(h.mailer.sent.filter(m => m.kind === 'period_cancelled').length, 1);
});

test('正式環境開關：缺任一條件都不收款', async () => {
  const strong = 's'.repeat(40);
  const good = { ENABLE_ECPAY_EMBED: '0', ECPAY_ENV: 'prod', ALLOW_PRODUCTION: '1', PUBLIC_BASE_URL: 'https://pay.example.test',
    RETURN_ORIGIN: BASE, SIGN_LINK_SECRET: strong, ADMIN_TOKEN: strong };
  const attempt = async (over) => {
    const h = makeHarness({ ...good, ...over });
    const secret = h.env.SIGN_LINK_SECRET;
    const res = await createSession(h, sessionBody({ provider: undefined }), { secret });
    if (res.status !== 200) return res.status;
    const page = await req(h, (await res.json()).checkout_url);
    if (page.status === 200) assert.match(await page.text(), /action="https:\/\/payment\.ecpay\.com\.tw\/Cashier/);
    return page.status;
  };
  assert.equal(await attempt({}), 200);
  assert.equal(await attempt({ ALLOW_PRODUCTION: '0' }), 503);
  assert.equal(await attempt({ ECPAY_MERCHANT_ID: '3002607' }), 503);
  assert.equal(await attempt({ TB_NOTIFY_EMAIL: '' }), 503);
  assert.equal(await attempt({ PUBLIC_BASE_URL: 'http://pay.example.test' }), 503);
  assert.equal(await attempt({ SIGN_LINK_SECRET: 'short' }), 503);
  assert.throws(() => makeHarness({ ...good, ECPAY_HASH_KEY: '' }));
  const weak = makeHarness({ ...good, ADMIN_TOKEN: 'short' });
  assert.equal((await req(weak, '/pay/api/admin/collections', { headers: { authorization: 'Bearer short' } })).status, 401);
});

test('品名含 HTML 不會執行；測試環境有標示', async () => {
  const h = setup();
  const res = await admin(h, 'links', { item_name: '"><script>alert(1)</script>', amount: 100, expires_at: '2099-01-01T00:00:00Z' });
  const path = new URL((await res.json()).url).pathname;
  const page = await req(h, path);
  assert.equal(page.headers.get('x-robots-tag'), 'noindex, nofollow');
  const text = await page.text();
  assert.doesNotMatch(text, /<script>alert/);
  assert.match(text, /測試環境/);
  const go = await post(h, '/pay/aio/start/' + path.split('/').pop(), { ...personal, method: 'Credit' });
  assert.doesNotMatch(await go.text(), /<script>alert/);
});

test('查單三次，最後一次入帳，通知重送去重', async () => {
  const h = setup();
  const f = await signed(h, false);
  const startAt = h.clock.t;
  let calls = 0;
  h.state.query = async (url, init) => {
    assert.ok(url.endsWith('/QueryTradeInfo/V5'));
    assert.equal((await verify(init.body, h.app.cfg.ecpay)).MerchantTradeNo, f.MerchantTradeNo);
    const fields = notice(f, { TradeStatus: ++calls === 3 ? '1' : '0' });
    delete fields.RtnCode;
    return new Response(new URLSearchParams({ ...fields, CheckMacValue: await mac(fields, h.app.cfg.ecpay) }));
  };
  for (const minute of [14, 15, 120, 1439]) {
    h.clock.t = startAt + minute * 60000;
    await h.app.sweep();
    assert.equal(calls, [14, 15, 120, 1439].indexOf(minute));
  }
  await notify(h, notice(f));
  assert.equal(h.invoiceCalls.length, 1);
});

test('定期隔天查詢，未簽 JSON 交 GM', async () => {
  const h = setup();
  const f = await signed(h);
  await notify(h, notice(f, { PaymentDate: '2026/01/31 12:00:00' }));
  h.state.query = async () => Response.json({ RtnCode: 1, TotalSuccessTimes: 2 });
  h.clock.t = Date.parse('2026-03-01T00:00:00+08:00');
  await h.app.sweep();
  assert.equal(h.invoiceCalls.length, 1);
  assert.ok(h.mailer.sent.some(m => m.kind === 'query_review'));
});

test('取件須確認才移除', async () => {
  const h = setup();
  const id = '123-' + crypto.randomUUID();
  await h.store.put('outbox:' + id, { kind: 'charge_ok' });
  for (let i = 0; i < 2; i++) {
    const res = await admin(h, 'outbox/drain', {});
    assert.equal((await res.json()).items[0].id, id);
  }
  assert.ok((await admin(h, 'outbox/ack', { ids: [id] })).ok);
  assert.equal((await admin(h, 'outbox/drain', {}).then(r => r.json())).items.length, 0);
});

test('查單金額不符或檢查碼錯誤只通知 GM', async () => {
  const h = setup();
  const f = await signed(h, false);
  const fields = notice(f, { TradeStatus: '1', TradeAmt: '1' });
  h.state.query = async () => new Response(new URLSearchParams({
    ...fields, CheckMacValue: await mac(fields, h.app.cfg.ecpay),
  }));
  h.clock.t += 900000;
  await h.app.sweep();
  fields.TradeAmt = f.TotalAmount;
  h.state.query = async () => new Response(new URLSearchParams({ ...fields, CheckMacValue: 'invalid' }));
  h.clock.t += 7200000;
  await h.app.sweep();
  assert.equal(h.invoiceCalls.length, 0);
  assert.equal(h.mailer.sent.filter(m => m.kind === 'query_review').length, 2);
});

test('帶檢查碼的定期表單走續扣流程，重送只入帳一次', async () => {
  const h = setup();
  const f = await signed(h);
  await notify(h, notice(f, { PaymentDate: '2026/12/29 12:00:00' }));
  const fields = periodNotice(f);
  h.state.query = async () => new Response(new URLSearchParams({
    ...fields, CheckMacValue: await mac(fields, h.app.cfg.ecpay),
  }));
  h.clock.t = Date.parse('2027-01-30T00:00:00+08:00');
  await h.app.sweep();
  await notify(h, fields, 'period');
  assert.equal(h.invoiceCalls.length, 2);
});

test('已由通知入帳的期數不再查單、不打擾 GM，並排下一期', async () => {
  const h = setup();
  const f = await signed(h);
  await notify(h, notice(f, { PaymentDate: '2026/01/31 12:00:00' }));
  await h.store.put('period:' + f.MerchantTradeNo + ':2', '999');
  let calls = 0;
  h.state.query = async () => { calls++; return Response.json({ RtnCode: 1 }); };
  h.clock.t = Date.parse('2026-03-01T00:00:00+08:00');
  await h.app.sweep();
  assert.equal(calls, 0);
  assert.equal(h.mailer.sent.filter(m => m.kind === 'query_review').length, 0);
  assert.equal((await h.store.get('check:' + f.MerchantTradeNo + ':period')).index, 3);
});

test('客人沒付完或沒進到綠界，不通知也不入帳', async () => {
  const h = setup();
  const f = await signed(h, false);
  for (const [status, wait] of [['10200095', 900000], ['10200047', 7200000]]) {
    const fields = notice(f, { TradeStatus: status, TradeAmt: '0' });
    h.state.query = async () => new Response(new URLSearchParams({
      ...fields, CheckMacValue: await mac(fields, h.app.cfg.ecpay),
    }));
    h.clock.t += wait;
    await h.app.sweep();
  }
  assert.equal(h.invoiceCalls.length, 0);
  assert.equal(h.mailer.sent.filter(m => m.kind === 'query_review').length, 0);
});

// ---- D4 增量複核補測 ----
const paidQuery = (h, f, extra = {}) => async () => {
  const fields = notice(f, { TradeStatus: '1', ...extra });
  delete fields.RtnCode;
  return new Response(new URLSearchParams({ ...fields, CheckMacValue: await mac(fields, h.app.cfg.ecpay) }));
};

test('查詢途中通知先入帳，只記一次；查單先入帳後通知也只記一次', async () => {
  const h = setup();
  const f = await signed(h, false);
  h.state.query = async () => { await notify(h, notice(f)); return paidQuery(h, f)(); };
  h.clock.t += 900000;
  await h.app.sweep();
  assert.equal((await keys(h, 'ledger:')).length, 1);
  assert.equal(h.callbacks.length, 1);
  assert.equal(h.mailer.sent.filter(m => /refund|query/.test(m.kind)).length, 0);
});

test('被限流或斷線會延後重查，不漏掉已付款；連續五次才通知 GM', async () => {
  const h = setup();
  const f = await signed(h, false);
  for (const bad of [async () => new Response('', { status: 403 }), async () => { throw new Error('net'); }]) {
    h.state.query = bad;
    h.clock.t += 1800000;
    await h.app.sweep();
    assert.equal(h.mailer.sent.length, 0);
  }
  h.state.query = paidQuery(h, f);
  h.clock.t += 1800000;
  await h.app.sweep();
  assert.equal((await keys(h, 'ledger:')).length, 1);
  const g = setup();
  await signed(g, false);
  g.state.query = async () => new Response('', { status: 500 });
  for (let i = 0; i < 5; i++) { g.clock.t += 900000; await g.app.sweep(); }
  assert.equal(g.mailer.sent.filter(m => m.kind === 'query_review').length, 1);
});

test('重複付款與期限前才開始的付款，通知遺失也查得到', async () => {
  const h = setup();
  const path = await quote(h); // 60 秒後到期
  const a = await start(h, path);
  const b = await start(h, path);
  await notify(h, notice(a));
  h.state.query = async (u, init) => paidQuery(h, init.body.get('MerchantTradeNo') === b.MerchantTradeNo ? b : a, { TradeNo: 'T2' })();
  h.clock.t += 900000;
  await h.app.sweep();
  assert.equal(h.mailer.sent.filter(m => m.kind === 'refund_manual').length, 1);
  assert.equal((await keys(h, 'ledger:')).length, 2);
});

test('一筆查單出錯，不影響其他筆、到期作廢與下次排程', async () => {
  const h = setup();
  const f = await signed(h, false);
  const q = await start(h, await quote(h));
  const put = h.store.put;
  h.store.put = async (k, v) => { if (k.startsWith('ledger:ecpay-aio:' + q.MerchantTradeNo)) throw new Error('disk'); return put(k, v); };
  h.state.query = async (u, init) => paidQuery(h, init.body.get('MerchantTradeNo') === f.MerchantTradeNo ? f : q)();
  h.clock.t += 900000;
  await h.app.sweep();
  assert.equal(h.callbacks.at(-1).body.status, 'completed');
  assert.equal((await keys(h, 'ledger:')).length, 1);
  assert.ok(await h.store.getAlarm() > h.clock.t);
  h.store.put = put;
  h.clock.t += 900000;
  await h.app.sweep();
  assert.equal((await keys(h, 'ledger:')).length, 2);
});

test('曾有一期失敗後，之後各期正常入帳不再誤報 GM', async () => {
  const h = setup();
  const f = await signed(h);
  await notify(h, notice(f, { PaymentDate: '2027/01/05 12:00:00' }));
  h.state.query = async () => Response.json({ RtnCode: 1 });
  h.clock.t = Date.parse('2027-02-06T00:00:00+08:00');
  await h.app.sweep(); // 第 2 期沒扣成
  assert.equal(h.mailer.sent.filter(m => m.kind === 'query_review').length, 1);
  await notify(h, periodNotice(f), 'period'); // 第 3 個月成功，成功期數為 2
  h.clock.t = Date.parse('2027-03-06T00:00:00+08:00');
  await h.app.sweep();
  assert.equal(h.mailer.sent.filter(m => m.kind === 'query_review').length, 1);
});

test('ATM 效期超過付款期限，效期後仍會再查；確認取件格式錯誤回 400', async () => {
  const h = setup();
  const f = await start(h, await quote(h), 'ATM');
  const last = Math.max(...[...(await h.store.list({ prefix: 'check:' })).values()].map(j => j.at));
  assert.equal(last, h.clock.t + (Number(f.ExpireDate) + 1) * 86400000);
  assert.equal((await req(h, '/pay/api/admin/outbox/ack', { method: 'POST', body: '{}' })).status, 401);
  const res = await req(h, '/pay/api/admin/outbox/ack', { method: 'POST', body: 'x', headers: { authorization: 'Bearer ' + ADMIN } });
  assert.equal(res.status, 400);
});

test('預設關閉：簽約入口回 404，ATM 不顯示且伺服器拒絕，刷卡照常', async () => {
  for (const off of [undefined, '0', 'true']) {
    const h = makeHarness({ ENABLE_ECPAY_EMBED: '0', ENABLE_SIGNING: off, ENABLE_ATM: off, SIGN_LINK_SECRET: undefined });
    assert.equal((await createSession(h, sessionBody({ provider: undefined }))).status, 404);
    const path = await quote(h);
    const page = await (await req(h, path)).text();
    assert.ok(page.includes('value="Credit"') && !page.includes('ATM'));
    const id = path.split('/').pop();
    for (const method of ['ATM', 'atm', '', 'ALL']) assert.equal((await post(h, '/pay/aio/start/' + id, { method })).status, 400);
    const f = await start(h, path);
    assert.equal(f.ChoosePayment, 'Credit');
    assert.equal(await (await notify(h, notice(f))).text(), '1|OK');
    assert.ok((await (await req(h, path)).text()).includes('付款完成'));
  }
});

test('正式環境只有四把金鑰（沒有簽約密鑰）仍可建連結並刷卡', async () => {
  const token = 'a'.repeat(64);
  const h = makeHarness({ ENABLE_ECPAY_EMBED: '0', ENABLE_SIGNING: '0', ENABLE_ATM: '0', SIGN_LINK_SECRET: undefined,
    ECPAY_ENV: 'prod', ALLOW_PRODUCTION: '1', ADMIN_TOKEN: token, PUBLIC_BASE_URL: 'https://pay.example', TB_NOTIFY_EMAIL: 'ai@thinkbigtw.com' });
  const res = await h.app.handle(new Request('https://pay.example/pay/api/admin/links', { method: 'POST', headers: { authorization: 'Bearer ' + token },
    body: JSON.stringify({ item_name: '測試', amount: 30, expires_at: new Date(h.clock.t + 3600000).toISOString().replace(/\.\d+Z/, 'Z') }) }));
  assert.equal(res.status, 201);
  const path = new URL((await res.json()).url).pathname;
  const page = await h.app.handle(new Request('https://pay.example/pay/aio/start/' + path.split('/').pop(), { method: 'POST', body: new URLSearchParams({ ...personal, method: 'Credit' }) }));
  assert.equal(page.status, 200);
  assert.ok((await page.text()).includes('https://payment.ecpay.com.tw/Cashier/AioCheckOut/V5'));
});

test('發票三種方式、付款資料隔離、通知與鎖定', async () => {
  for (const data of [
    personal,
    { ...personal, kind: 'barcode', barcode: '/abc+-.1' },
    { ...personal, kind: 'company', taxId: '04595252', title: '測試"><script>' },
  ]) {
    const h = setup();
    const path = await quote(h);
    const f = await start(h, path, 'Credit', data);
    assert.equal(f.ChoosePayment, 'Credit');
    assert.doesNotMatch(JSON.stringify(f), /example\.test|04595252|ABC\+|script/);
    const page = await (await req(h, path)).text();
    assert.doesNotMatch(page, /test@example.test/);
    assert.doesNotMatch(page, /<script>/);
    const result = await (await req(h, new URL(f.OrderResultURL).pathname)).text();
    assert.doesNotMatch(result, /test@example.test|04595252|ABC\+/);
    await notify(h, notice(f));
    await notify(h, notice(f));
    const messages = h.mailer.sent.filter(m => m.kind === 'invoice_ready');
    assert.equal(messages.length, 1);
    assert.match(result, /回付款頁/);
    assert.doesNotMatch(messages[0].text, /example.test|04595252|ABC\+|script/);
    const order = (await h.store.get('sess:' + path.split('/').pop())).orderNo;
    assert.ok(messages[0].text.includes('paylink.py invoice ' + order));
    const api = await admin(h, 'invoice/' + order);
    assert.equal(api.headers.get('cache-control'), 'no-store');
    const paid = await api.json();
    assert.equal(paid.invoice.email, data.email);
    if (data.barcode) assert.equal(paid.invoice.barcode, '/ABC+-.1');
    if (data.title) assert.deepEqual([paid.net, paid.tax], [1143, 57]);
    assert.equal((await post(h, path.replace('/l/', '/aio/start/'), {
      ...personal, method: 'Credit', revision: f.MerchantTradeNo, retry: 'on',
    })).status, 409);
    assert.doesNotMatch(await (await req(h, path)).text(), /test@example.test/);
  }
});

test('舊連結必填、格式錯誤、並行重送與付款前修改', async () => {
  const h = setup();
  const path = await quote(h);
  const url = path.replace('/l/', '/aio/start/');
  const send = data => post(h, url, { method: 'Credit', ...data });
  for (const data of [{}, { email: 'bad' }, { kind: 'barcode', barcode: '/123456!' },
    { kind: 'company', title: '測試', taxId: '04595253' },
    { kind: 'company', title: ' ', taxId: '10458570' }]) {
    assert.equal((await send({ ...personal, kind: '', ...data })).status, 400);
  }
  assert.equal((await keys(h, 'trade:')).length, 0);
  const responses = await Promise.all([send(personal), send(personal)]);
  assert.deepEqual(responses.map(r => r.status).sort(), [200, 409]);
  assert.equal((await keys(h, 'trade:')).length, 1);
  await start(h, path, 'Credit', { ...personal, kind: 'company', taxId: '10458570', title: '測試' });
  assert.doesNotMatch(await (await req(h, path)).text(), /10458570/);
});

test('Apple Pay 僅接受單筆信用卡的指定回覆', async () => {
  for (const type of ['ApplePay', 'ApplePay_Test', 'ApplePayX', 'GooglePay_Test']) {
    const h = setup();
    const f = await start(h, await quote(h));
    await notify(h, notice(f, { PaymentType: type }));
    assert.equal(h.invoiceCalls.length, type === 'ApplePay' || type === 'ApplePay_Test' ? 1 : 0);
  }
  for (const recurring of [true, false]) {
    const h = setup();
    const f = recurring ? await signed(h) : await start(h, await quote(h), 'ATM');
    await notify(h, notice(f, { PaymentType: 'ApplePay_Test' }));
    assert.equal(h.invoiceCalls.length, 0);
  }
});

test('發票表單來源檢查：同源 null 可送出，跨站拒絕', async () => {
  const h = setup();
  const send = async headers => {
    const id = (await quote(h)).split('/').pop();
    return (await req(h, '/pay/aio/start/' + id, { method: 'POST', headers, body: new URLSearchParams({ ...personal, method: 'Credit' }) })).status;
  };
  assert.equal(await send({ origin: 'null', 'sec-fetch-site': 'same-origin' }), 200);
  assert.equal(await send({ origin: 'null' }), 200);
  assert.equal(await send({ origin: 'null', 'sec-fetch-site': 'cross-site' }), 403);
  assert.equal(await send({ origin: 'https://evil.example' }), 403);
});

test('抬頭共用驗證與內嵌', () => {
  const validate = Function('return ' + invoiceData.toString())();
  for (const check of [invoiceData, validate]) {
    const form = new URLSearchParams({ ...personal, kind: 'company', taxId: '10458570', title: '　甲 　 乙　' });
    assert.equal(check(form).title, '甲 乙');
    for (const title of ['\ufeff甲', '甲\u202e乙', '甲```乙']) {
      form.set('title', title);
      assert.match(check(form), /抬頭/);
    }
  }
});

test('交易快照、兩種 409、查詢權限與清除期限', async () => {
  for (const paid of [true, false]) {
    const h = setup();
    const path = await quote(h);
    const key = 'sess:' + path.split('/').pop();
    const first = await start(h, path);
    for (const revision of ['', first.MerchantTradeNo]) {
      const res = await post(h, path.replace('/l/', '/aio/start/'), { ...personal, method: 'Credit', revision });
      assert.equal(res.status, 409);
      assert.match(await res.text(), /role="alert"/);
    }
    await start(h, path, 'Credit', { ...personal, email: 'later@example.test' });
    if (paid) await notify(h, notice(first));
    const sess = await h.store.get(key);
    const api = 'invoice/' + sess.orderNo;
    assert.equal((await req(h, '/pay/api/admin/' + api)).status, 401);
    const day = 86400000;
    const deadline = paid ? Date.parse(sess.completedAt) + 90 * day : sess.expiresAtMs + 7 * day;
    // 先跑完查單與重試，確認最後剩下的 alarm 是清除期限。
    for (let i = 0; i < 6; i++) {
      h.clock.t += 7200000;
      await h.app.sweep();
    }
    h.clock.t = deadline - day;
    await h.app.sweep();
    assert.equal(await h.store.getAlarm(), deadline);
    assert.match(JSON.stringify([...await h.store.list({})]), /later@example.test/);
    if (paid) assert.equal((await (await admin(h, api)).json()).invoice.email, personal.email);
    h.clock.t = deadline;
    await h.app.sweep();
    await h.app.sweep();
    assert.equal((await admin(h, api)).status, 404);
    assert.doesNotMatch(JSON.stringify([...await h.store.list({})]), /example\.test/);
    assert.equal((await h.store.get(key)).amount, 1200);
    assert.equal((await keys(h, 'ledger:')).length, paid ? 1 : 0);
  }
});

test('舊交易缺發票資料仍通知', async () => {
  const h = setup();
  const f = await start(h, await quote(h));
  const key = 'trade:' + f.MerchantTradeNo;
  const trade = await h.store.get(key);
  delete trade.invoice;
  await h.store.put(key, trade);
  await notify(h, notice(f));
  assert.match(h.mailer.sent.find(m => m.kind === 'invoice_ready').text, /客人未填發票資料，請聯絡客人/);
});

test('舊佇列與 session 副本清理', async () => {
  const h = setup();
  const id = 'a'.repeat(64);
  const order = 'Q' + 'a'.repeat(18);
  const expiresAtMs = h.clock.t - 7 * 86400000;
  await h.store.put('sess:' + id, { id, quote: true, expiresAtMs, orderNo: order, invoice: personal, trades: [] });
  await h.store.put('outbox:old', { kind: 'invoice_ready', text: '訂單 ' + order + ' 含稅 1200 元\nEmail：' + personal.email });
  const result = await admin(h, 'outbox/drain', {});
  assert.doesNotMatch(await result.text(), /example\.test/);
  assert.doesNotMatch(JSON.stringify([...await h.store.list({})]), /example\.test/);
});
