// 藍新備案（彈窗）：建立委託 → 首期 return（彈窗通知原頁）→ notify 冪等 → 每期 → 作廢後成功走人工刷退
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { aesEncryptHex, aesDecryptHex } from '../src/providers/newebpay.js';
import { NW, BASE, makeHarness, sessionBody, createSession, req, keys } from './harness.js';

const post = async (h, path, payload, key = NW.KEY) =>
  req(h, path, { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ Period: await aesEncryptHex(JSON.stringify(payload), key, NW.IV) }) });

const created = (mo, extra = {}) => ({ Status: 'SUCCESS', Message: '委託單成立，且首次授權成功', Result: { MerchantID: NW.MID, MerchantOrderNo: mo, PeriodType: 'M', PeriodAmt: '1200', AuthTimes: 12, TradeNo: 'T0001', AuthCode: '123456', RespondCode: '00', AuthTime: '20261216120000', CardNo: '400022******1111', PeriodNo: 'P0001', ...extra } });

async function start(h) {
  const s = await (await createSession(h, sessionBody({ provider: 'newebpay' }))).json();
  const page = await req(h, `/pay/newebpay/start?s=${s.session_id}`);
  assert.equal(page.status, 200);
  const t = await page.text();
  assert.match(t, /action="https:\/\/ccore\.newebpay\.com\/MPG\/period"/);
  const params = Object.fromEntries(new URLSearchParams(await aesDecryptHex(t.match(/name="PostData_" value="([0-9a-f]+)"/)[1], NW.KEY, NW.IV)));
  return { s, params };
}

test('藍新彈窗：首期成功 → 簽約完成；彈窗頁通知原頁；notify 冪等；第 2 期記帳', async () => {
  const h = makeHarness();
  const { s, params } = await start(h);
  assert.equal(params.PeriodAmt, '1200');
  assert.equal(params.PeriodPoint, '05');
  assert.equal(params.ReturnURL, `${BASE}/pay/newebpay/return`);
  assert.equal(params.BackURL, `${BASE}/pay/newebpay/back?s=${s.session_id}`);
  const mo = params.MerOrderNo;

  const ret = await post(h, '/pay/newebpay/return', created(mo));
  const page = await ret.text();
  assert.match(page, /tb-pay-done/);
  assert.match(page, /\/sign\/abc123token\?paid=1/);
  const st = await (await req(h, `/pay/api/sessions/${s.session_id}`)).json();
  assert.equal(st.status, 'completed');
  assert.equal(await (await post(h, '/pay/newebpay/notify', created(mo))).text(), 'DUPLICATE');
  const p2 = { Status: 'SUCCESS', Message: '授權成功', Result: { RespondCode: '00', MerchantID: NW.MID, MerchantOrderNo: mo, OrderNo: `${mo}_2`, TradeNo: 'T0002', TotalTimes: '12', AlreadyTimes: '2', AuthAmt: 1200, PeriodNo: 'P0001' } };
  assert.equal(await (await post(h, '/pay/newebpay/notify', p2)).text(), 'OK');
  assert.equal((await keys(h, 'ledger:newebpay:')).length, 2);
  assert.equal((await post(h, '/pay/newebpay/notify', p2, 'y'.repeat(32))).status, 400);
  assert.equal(h.callbacks.at(-1).body.status, 'completed');
  const bound = await h.store.get(`bound:${s.session_id}`);
  assert.equal(bound.period_no, 'P0001');
});

test('藍新：作廢後成功 → 終止委託（B051）＋首期轉人工刷退', async () => {
  const h = makeHarness();
  const { s, params } = await start(h);
  h.clock.t += 24 * 3600 * 1000 + 1;
  await h.app.sweep();
  await post(h, '/pay/newebpay/notify', created(params.MerOrderNo));
  const st = await (await req(h, `/pay/api/sessions/${s.session_id}`)).json();
  assert.equal(st.status, 'refund_manual');
  assert.deepEqual(h.external, ['https://ccore.newebpay.com/MPG/period/AlterStatus']);
  assert.ok(h.mailer.sent.some((m) => m.kind === 'refund_manual' && m.to === 'tb-test@example.test'));
});

test('藍新：正式網址未開 ALLOW_PRODUCTION → 503', async () => {
  const h = makeHarness({ NEWEBPAY_PERIOD_URL: 'https://core.newebpay.com/MPG/period' });
  const s = await (await createSession(h, sessionBody({ provider: 'newebpay' }))).json();
  assert.equal((await req(h, `/pay/newebpay/start?s=${s.session_id}`)).status, 503);
});
