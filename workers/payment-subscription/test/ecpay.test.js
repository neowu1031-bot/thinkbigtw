// 綠界站內付 2.0：KAT、同頁付款完整流程、狀態機、三層核對、作廢後退款
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { encryptData, decryptData, buildTokenData, newMerchantTradeNo, normalizeResult } from '../src/providers/ecpay.js';
import { loadConfig } from '../src/app.js';
import { sha256Hex } from '../src/intake.js';
import { BASE, MOCK, EC, ADMIN, makeHarness, sessionBody, createSession, req, postJson, keys, toThreeD } from './harness.js';

const OFFICIAL = { key: '5294y06JbISpM5x9', iv: 'v77hoKGq4kWxNNIS', plain: '{"Name":"Test","ID":"A123456789"}', cipher: '0FKSa0j4InjlU0ewoWpzd9FmU9LVR/8z9Zmh8d+shjJ8fuvlmNxsxyOQfC2BB4VVPEA/MyAHNjzV6HcAGYXgCw==' };

function canonical(v) {
  if (Array.isArray(v)) return `[${v.map(canonical).join(',')}]`;
  if (v && typeof v === 'object') return `{${Object.keys(v).filter((k) => v[k] !== undefined).sort().map((k) => `${JSON.stringify(k)}:${canonical(v[k])}`).join(',')}}`;
  return JSON.stringify(v);
}

test('KAT：綠界官方 AES 範例（/22842）加密與解密逐字相同', async () => {
  assert.equal(await encryptData(OFFICIAL.plain, OFFICIAL.key, OFFICIAL.iv), OFFICIAL.cipher);
  assert.deepEqual(await decryptData(OFFICIAL.cipher, OFFICIAL.key, OFFICIAL.iv), { Name: 'Test', ID: 'A123456789' });
  const bad = OFFICIAL.cipher.slice(0, 40) + (OFFICIAL.cipher[40] === 'A' ? 'B' : 'A') + OFFICIAL.cipher.slice(41);
  await assert.rejects(decryptData(bad, OFFICIAL.key, OFFICIAL.iv));
  await assert.rejects(decryptData(OFFICIAL.cipher, 'x'.repeat(16), OFFICIAL.iv));
  await assert.rejects(decryptData('not base64!', OFFICIAL.key, OFFICIAL.iv), { code: 'BAD_B64' });
});

test('GetTokenbyTrade Data 欄位（一般特店版 /22752）與範圍檢查', () => {
  const no = newMerchantTradeNo();
  assert.match(no, /^TB\d{12}[0-9a-f]{6}$/);
  const d = buildTokenData({ merchantId: EC.MID, merchantTradeNo: no, amount: 1200, period: { type: 'M', frequency: 1, times: 12 }, itemName: '年約月費', tradeDesc: 'x', returnURL: 'r', orderResultURL: 'o', periodReturnURL: 'p', email: 'a@b.cc' });
  assert.equal(d.PaymentUIType, 0);
  assert.equal(d.RememberCard, 0);
  assert.equal(d.OrderInfo.TotalAmount, 1200);
  assert.deepEqual([d.CardInfo.PeriodAmount, d.CardInfo.PeriodType, d.CardInfo.Frequency, d.CardInfo.ExecTimes], [1200, 'M', 1, 12]);
  assert.match(d.OrderInfo.MerchantTradeDate, /^\d{4}\/\d{2}\/\d{2} \d{2}:\d{2}:\d{2}$/);
  assert.throws(() => buildTokenData({ ...{ merchantId: 'm', merchantTradeNo: no, amount: 1 }, period: { type: 'M', frequency: 13, times: 2 } }), { code: 'BAD_FREQ' });
  assert.throws(() => buildTokenData({ merchantId: 'm', merchantTradeNo: no, amount: 1, period: { type: 'M', frequency: 1, times: 100 } }), { code: 'BAD_TIMES' });
  assert.throws(() => buildTokenData({ merchantId: 'm', merchantTradeNo: no, amount: 1, period: { type: 'W', frequency: 1, times: 2 } }), { code: 'BAD_PERIOD' });
});

test('同頁付款完整流程：待付款 → 付款中 → 3D → ReturnURL 驗證 → 簽約完成 → 每期扣款', async () => {
  const logs = [];
  const orig = console.log;
  console.log = (...a) => logs.push(a.join(' '));
  try {
    const h = makeHarness();
    const r = await createSession(h);
    assert.equal(r.status, 200);
    const s = await r.json();
    assert.equal(s.status, 'signed_pending_payment');
    assert.equal(Date.parse(s.expires_at) - h.clock.t, 24 * 3600 * 1000);
    assert.deepEqual(s.embed, { script: '/pay/embed.js', mount: '#tb-pay' });
    // 只簽沒付：沒有成立通知、沒有回呼 completed
    assert.equal(h.mailer.sent.length, 0);
    assert.equal(h.callbacks.length, 0);

    const { token, tradeNo, threeDUrl, pay } = await toThreeD(h, s.session_id);
    assert.equal(token.server_type, 'Stage');
    assert.equal(token.sdk, `${MOCK}/sdk.js`);
    assert.equal(pay.result, 'redirect');
    assert.equal(threeDUrl, `${MOCK}/3d?t=${tradeNo}`);
    assert.equal((await (await req(h, `/pay/api/sessions/${s.session_id}`)).json()).status, 'payment_in_progress');

    // 銀行 3D 完成：綠界先送 ReturnURL（伺服器），再讓瀏覽器 POST OrderResultURL
    const bank = await (await h.gateway.handle(new Request(threeDUrl))).json();
    const st1 = await (await req(h, `/pay/api/sessions/${s.session_id}`)).json();
    assert.equal(st1.status, 'completed');
    assert.equal(st1.card_last4, '2222');
    const back = await req(h, '/pay/ecpay/result', { method: 'POST', body: new URLSearchParams({ ResultData: bank.ResultData }) });
    assert.equal(back.status, 303);
    assert.equal(back.headers.get('location'), `${BASE}/sign/abc123token?paid=1`);

    // 附加紀錄：指回封存收據，不改原紀錄；雜湊可重算
    const bound = await h.store.get(`bound:${s.session_id}`);
    assert.equal(bound.sign_receipt, 'rcpt-test-0001');
    assert.equal(bound.record_id, sessionBody().record_id);
    const { bound_sha256, ...rest } = bound;
    assert.equal(bound_sha256, await sha256Hex(canonical(rest)));
    assert.equal(bound.card_last4, '2222');
    assert.ok(!JSON.stringify(bound).includes('431195'), '不存卡號前六碼');

    // 記帳一筆（ReturnURL 與 OrderResultURL 同一授權只記一次）、發票 stub、扣款通知、回呼 online-sign
    assert.equal((await keys(h, 'ledger:ecpay:')).length, 1);
    assert.equal(h.invoiceCalls.length, 1);
    assert.ok(h.mailer.sent.some((m) => m.kind === 'charge_ok' && m.to === 'client@example.test'));
    assert.equal(h.callbacks.length, 1);
    assert.equal(h.callbacks[0].okSig, true);
    assert.equal(h.callbacks[0].body.status, 'completed');
    assert.equal(h.callbacks[0].body.payment_bound.bound_sha256, bound_sha256);

    // 同一 ReturnURL 重送 → 冪等
    const env = JSON.parse(bank.ResultData);
    const dup = await req(h, '/pay/ecpay/notify', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(env) });
    assert.equal(await dup.text(), '1|OK');
    assert.equal((await keys(h, 'ledger:ecpay:')).length, 1);

    // 第 2 期（PeriodReturnURL）
    const p2 = await h.gateway.handle(new Request(`${MOCK}/period?t=${tradeNo}&times=2`, { method: 'POST' }));
    assert.equal(await p2.text(), '1|OK');
    const led = [...(await h.store.list({ prefix: 'ledger:ecpay:' })).values()];
    assert.deepEqual(led.map((e) => e.periodIndex).sort(), [1, 2]);
    // 第 3 期失敗 → 不記帳、寄失敗通知
    await h.gateway.handle(new Request(`${MOCK}/period?t=${tradeNo}&times=3&result=fail`, { method: 'POST' }));
    assert.equal((await keys(h, 'ledger:ecpay:')).length, 2);
    assert.ok(h.mailer.sent.some((m) => m.kind === 'charge_failed'));

    // 已完成後 token 不能再要
    assert.equal((await postJson(h, `/pay/api/sessions/${s.session_id}/ecpay/token`, {})).status, 409);

    const all = logs.join('\n');
    for (const secret of [EC.KEY, EC.IV, 'client@example.test', '431195', 'test-link-secret-not-real', s.session_id]) assert.ok(!all.includes(secret), `log 洩漏 ${secret.slice(0, 6)}`);
  } finally {
    console.log = orig;
  }
});

test('授權失敗 → 同頁重試成功；連續 5 次失敗鎖 30 分鐘', async () => {
  const h = makeHarness();
  const s = await (await createSession(h)).json();
  const a = await toThreeD(h, s.session_id);
  await h.gateway.handle(new Request(`${a.threeDUrl}&result=fail`));
  const st = await (await req(h, `/pay/api/sessions/${s.session_id}`)).json();
  assert.equal(st.status, 'payment_failed');
  assert.ok(st.message);
  assert.equal(h.callbacks.length, 0);
  const b = await toThreeD(h, s.session_id);
  assert.notEqual(b.tradeNo, a.tradeNo, '重試換新交易編號');
  await h.gateway.handle(new Request(b.threeDUrl));
  assert.equal((await (await req(h, `/pay/api/sessions/${s.session_id}`)).json()).status, 'completed');

  const h2 = makeHarness();
  const s2 = await (await createSession(h2)).json();
  for (let i = 0; i < 5; i++) {
    const x = await toThreeD(h2, s2.session_id);
    await h2.gateway.handle(new Request(`${x.threeDUrl}&result=fail`));
  }
  const locked = await postJson(h2, `/pay/api/sessions/${s2.session_id}/ecpay/token`, {});
  assert.equal(locked.status, 429);
  h2.clock.t += 31 * 60 * 1000;
  assert.equal((await postJson(h2, `/pay/api/sessions/${s2.session_id}/ecpay/token`, {})).status, 200);
});

test('24 小時未完成 → 作廢（alarm sweep），回呼 expired，不可再付款', async () => {
  const h = makeHarness();
  const s = await (await createSession(h)).json();
  assert.ok(await h.store.getAlarm(), '建立 session 時排了 alarm');
  h.clock.t += 24 * 3600 * 1000 + 1;
  await h.app.sweep();
  const st = await (await req(h, `/pay/api/sessions/${s.session_id}`)).json();
  assert.equal(st.status, 'expired');
  assert.deepEqual(h.callbacks.map((c) => c.body.status), ['expired']);
  assert.equal((await postJson(h, `/pay/api/sessions/${s.session_id}/ecpay/token`, {})).status, 409);
  assert.equal((await keys(h, 'idx:pending:')).length, 0);
});

test('作廢後才收到成功授權 → 自動停止定期定額＋退首期（refund_done），不轉成簽約完成', async () => {
  const h = makeHarness();
  const s = await (await createSession(h)).json();
  const a = await toThreeD(h, s.session_id);
  h.clock.t += 24 * 3600 * 1000 + 5;
  await h.app.sweep();
  await h.gateway.handle(new Request(a.threeDUrl)); // 晚到的成功
  const st = await (await req(h, `/pay/api/sessions/${s.session_id}`)).json();
  assert.equal(st.status, 'refund_done');
  assert.ok(h.gateway.calls.includes('/1.0.0/Cashier/CreditCardPeriodAction'));
  assert.ok(h.gateway.calls.includes('/1.0.0/Credit/DoAction'));
  assert.equal(await h.store.get(`bound:${s.session_id}`), undefined, '不產生 payment_bound');
  assert.ok(h.mailer.sent.some((m) => m.kind === 'late_payment_refund'));
  assert.deepEqual(h.callbacks.map((c) => c.body.status), ['expired', 'refund_done']);
});

test('三層核對與偽造：錯金鑰、商店不符、查無訂單、金額不符、模擬付款', async () => {
  const h = makeHarness();
  const s = await (await createSession(h)).json();
  const a = await toThreeD(h, s.session_id);
  const bank = await (await h.gateway.handle(new Request(`${a.threeDUrl}&notify=0`))).json();
  const env = JSON.parse(bank.ResultData);
  const d = await decryptData(env.Data, EC.KEY, EC.IV);
  const send = async (data, key = EC.KEY) => {
    const body = JSON.stringify({ ...env, Data: await encryptData(data, key, EC.IV) });
    const r = await req(h, '/pay/ecpay/notify', { method: 'POST', headers: { 'content-type': 'application/json' }, body });
    return [r.status, await r.text()];
  };
  assert.deepEqual(await send(d, 'y'.repeat(16)), [400, '0|FAIL']);
  assert.deepEqual(await send({ ...d, MerchantID: '2000132' }), [400, '0|FAIL']);
  assert.deepEqual(await send({ ...d, OrderInfo: { ...d.OrderInfo, MerchantTradeNo: 'TBNOPE' } }), [200, '1|OK']);
  assert.equal((await keys(h, 'orphan:ecpay:TBNOPE')).length, 1);
  assert.deepEqual(await send({ ...d, OrderInfo: { ...d.OrderInfo, TradeAmt: 1 } }), [200, '1|OK']);
  assert.deepEqual(await send({ ...d, SimulatePaid: 1 }), [200, '1|OK']);
  assert.equal((await keys(h, 'ledger:')).length, 0);
  assert.equal((await (await req(h, `/pay/api/sessions/${s.session_id}`)).json()).status, 'payment_in_progress');
  assert.ok(h.mailer.sent.some((m) => m.kind === 'amount_mismatch'));
  // 正確的那份才會完成
  assert.deepEqual(await send(d), [200, '1|OK']);
  assert.equal((await (await req(h, `/pay/api/sessions/${s.session_id}`)).json()).status, 'completed');
  assert.equal(normalizeResult(d).merchantTradeNo, a.tradeNo);
});

test('intake：HMAC、時間差、竄改、同源 return_url、期數、冪等與衝突', async () => {
  const h = makeHarness();
  assert.equal((await createSession(h, sessionBody(), { secret: 'wrong' })).status, 401);
  assert.equal((await createSession(h, sessionBody(), { skew: -301 })).status, 401);
  assert.equal((await createSession(h, sessionBody(), { tamper: true })).status, 401);
  const bad = await createSession(h, sessionBody({ return_url: 'https://evil.example/sign/x', period: { type: 'M', frequency: 1, times: 1 }, amount: 999, stage: 'startconsent' }));
  assert.equal(bad.status, 422);
  const { errors } = await bad.json();
  for (const e of ['return_url', 'period.times', 'amount_plan_mismatch', 'stage']) assert.ok(errors.includes(e), e);
  const a = await (await createSession(h)).json();
  const b = await (await createSession(h)).json();
  assert.equal(a.session_id, b.session_id);
  const c = await createSession(h, sessionBody({ plan: 'custom', amount: 5 }));
  assert.equal(c.status, 409);
});

test('正式／模擬閘道守門：prod 未開 ALLOW_PRODUCTION、mock 未開或非 127.0.0.1 → 503', async () => {
  for (const over of [{ ECPAY_ENV: 'prod' }, { ALLOW_MOCK_GATEWAY: '0' }, { ECPAY_MOCK_BASE: 'http://10.0.0.5:8790' }, { ECPAY_ENV: 'whatever' }]) {
    const h = makeHarness(over);
    const s = await (await createSession(h)).json();
    assert.equal((await postJson(h, `/pay/api/sessions/${s.session_id}/ecpay/token`, {})).status, 503, JSON.stringify(over));
  }
  const h = makeHarness({ ECPAY_ENV: 'stage' });
  assert.equal(h.app.cfg.ecpay.hosts.ecpg, 'https://ecpg-stage.ecpay.com.tw');
});

test('回呼 online-sign 失敗會重送（指數退避）', async () => {
  const h = makeHarness({}, { callbackFails: true });
  const s = await (await createSession(h)).json();
  const a = await toThreeD(h, s.session_id);
  await h.gateway.handle(new Request(a.threeDUrl));
  assert.equal(h.callbacks.length, 1);
  assert.equal((await keys(h, 'cb:')).length, 1);
  h.state.callbackFails = false;
  h.clock.t += 3 * 60 * 1000;
  await h.app.sweep();
  assert.equal(h.callbacks.length, 2);
  assert.equal((await keys(h, 'cb:')).length, 0);
});

test('embed.js 可解析、不含機密；寄信佇列 drain 需要 ADMIN_TOKEN', async () => {
  const h = makeHarness();
  const js = await (await req(h, '/pay/embed.js')).text();
  assert.doesNotThrow(() => new Function(js));
  for (const s of [EC.KEY, EC.IV, 'test-link-secret-not-real']) assert.ok(!js.includes(s));
  assert.equal((await req(h, '/pay/api/admin/outbox/drain', { method: 'POST' })).status, 401);
  assert.equal((await req(h, '/pay/api/admin/outbox/drain', { method: 'POST', headers: { authorization: `Bearer ${ADMIN}` } })).status, 200);
  assert.equal((await req(h, `/pay/demo/contract?s=${'a'.repeat(64)}`)).status, 404, '未開 ALLOW_DEMO 不提供示範頁');
});


test('prod：三個 Worker secrets 任一缺值立即報錯，且不洩漏值', () => {
  const env = { ECPAY_ENV: 'prod', ALLOW_PRODUCTION: '1', ECPAY_MERCHANT_ID: 'fake-prod-merchant', ECPAY_HASH_KEY: 'p'.repeat(16), ECPAY_HASH_IV: 'i'.repeat(16) };
  for (const name of ['ECPAY_MERCHANT_ID', 'ECPAY_HASH_KEY', 'ECPAY_HASH_IV']) {
    for (const value of [undefined, '', '   ']) {
      assert.throws(() => loadConfig({ ...env, [name]: value }), {
        code: 'MISSING_PROD_SECRET', message: `正式環境缺少 Worker secret：${name}`,
      });
    }
  }
  const { ecpay } = loadConfig(env);
  assert.equal(ecpay.merchantId, env.ECPAY_MERCHANT_ID);
  assert.equal(ecpay.hashKey, env.ECPAY_HASH_KEY);
  assert.equal(ecpay.hashIV, env.ECPAY_HASH_IV);
  assert.equal(ecpay.hosts.ecpg, 'https://ecpg.ecpay.com.tw');
  assert.equal(ecpay.hosts.ecpayment, 'https://ecpayment.ecpay.com.tw');
  assert.equal(ecpay.hosts.sdk, 'https://ecpg.ecpay.com.tw/Scripts/sdk-1.0.0.js');
  assert.equal(ecpay.hosts.serverType, 'Prod');
  assert.equal(loadConfig({ ...env, ALLOW_PRODUCTION: '0' }).ecpay.hosts, null);
  assert.equal(loadConfig({ ECPAY_ENV: 'stage' }).ecpay.hashKey, undefined);
});
