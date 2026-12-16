// 端到端（行程內）：online-sign 封存後呼叫 → 建委託 → 模擬藍新 return/notify → 記帳 → 發票 stub
// 不連任何網路；KV 用記憶體假物件；藍新回呼用手冊公開範例金鑰加密模擬。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createApp } from '../src/index.js';
import { memoryMailer } from '../src/mailer.js';
import { aesEncryptHex, aesDecryptHex } from '../src/newebpay.js';
import { signIntake } from '../src/intake.js';

const KEY = 'IaWudQJsuOT994cpHRWzv7Ge67yC1cE3';
const IV = 'C1dLm3nxZRVlmBSP';
const MID = 'TEK1682407426';
const BASE = 'http://127.0.0.1:8789';
const LINK_SECRET = 'test-link-secret-not-real';

function fakeKV() {
  const m = new Map();
  return {
    m,
    async get(k) { return m.has(k) ? m.get(k) : null; },
    async put(k, v) { m.set(k, v); },
    async delete(k) { m.delete(k); },
    keys(prefix) { return [...m.keys()].filter((k) => k.startsWith(prefix)); },
  };
}

function makeEnv(over = {}) {
  return {
    SUBS: fakeKV(),
    NEWEBPAY_PERIOD_URL: 'https://ccore.newebpay.com/MPG/period',
    NEWEBPAY_MERCHANT_ID: MID,
    NEWEBPAY_HASH_KEY: KEY,
    NEWEBPAY_HASH_IV: IV,
    PUBLIC_BASE_URL: BASE,
    PLANS_JSON: JSON.stringify({ 'annual-basic': { name: '年約月費', amount: 1200 } }),
    SIGN_LINK_SECRET: LINK_SECRET,
    ...over,
  };
}

const intakeBody = (over = {}) => ({
  record_id: '11111111-2222-4333-8444-555555555555',
  receipt: 'rcpt-test-0001',
  contract_sha256: 'ab'.repeat(32),
  stage: 'consent',
  order_no: 'TB-TEST-0001',
  plan: 'annual-basic',
  amount: 1200,
  period: { type: 'M', point: '05', times: 12, start_type: 2 },
  signer_email: 'client@example.test',
  ...over,
});

async function intake(app, env, body, { secret = LINK_SECRET, skew = 0, tamper = false } = {}) {
  const raw = JSON.stringify(body);
  const h = await signIntake(secret, raw, Math.floor(Date.now() / 1000) + skew);
  return app.fetch(new Request(BASE + '/subscriptions/create', { method: 'POST', headers: { 'content-type': 'application/json', ...h }, body: tamper ? raw.replace('1200', '12') : raw }), env);
}

async function periodPost(app, env, path, payload, key = KEY) {
  const body = new URLSearchParams({ Period: await aesEncryptHex(JSON.stringify(payload), key, IV) });
  return app.fetch(new Request(BASE + path, { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' }, body }), env);
}

test('完整流程：intake → 授權 → 首期 return → 每期 notify → 冪等 → 失敗 → 異常', async () => {
  const logs = [];
  const origLog = console.log;
  console.log = (...a) => logs.push(a.join(' '));
  try {
    const mailer = memoryMailer();
    const invoiceCalls = [];
    const app = createApp({ mailer, invoice: { async issue(e) { invoiceCalls.push(e.tradeNo); return { status: 'stub' }; } } });
    const env = makeEnv();

    const r = await intake(app, env, intakeBody());
    assert.equal(r.status, 200);
    const j = await r.json();
    assert.equal(j.subscription_id, intakeBody().record_id);
    assert.match(j.pay_url, /^http:\/\/127\.0\.0\.1:8789\/pay\/start\?t=[0-9a-f]{64}$/);
    const token = j.pay_url.split('t=')[1];
    assert.equal(env.SUBS.keys('paytok:').length, 1);
    assert.ok(!env.SUBS.keys('paytok:')[0].includes(token), 'token 只存雜湊');

    const pay = await app.fetch(new Request(j.pay_url), env);
    assert.equal(pay.status, 200);
    const payHtml = await pay.text();
    assert.match(payHtml, /action="https:\/\/ccore\.newebpay\.com\/MPG\/period"/);
    const params = Object.fromEntries(new URLSearchParams(await aesDecryptHex(payHtml.match(/name="PostData_" value="([0-9a-f]+)"/)[1], KEY, IV)));
    assert.equal(params.Version, '1.5');
    assert.equal(params.PeriodAmt, '1200');
    assert.equal(params.PeriodType, 'M');
    assert.equal(params.PeriodPoint, '05');
    assert.equal(params.PeriodTimes, '12');
    assert.equal(params.PayerEmail, 'client@example.test');
    assert.equal(params.ProdDesc, '年約月費');
    const mo = params.MerOrderNo;

    const created = { Status: 'SUCCESS', Message: '委託單成立，且首次授權成功', Result: { MerchantID: MID, MerchantOrderNo: mo, PeriodType: 'M', PeriodAmt: '1200', AuthTimes: 12, TradeNo: 'T0001', AuthCode: '123456', RespondCode: '00', AuthTime: '20261216120000', CardNo: '400022******1111', PeriodNo: 'P0001', PaymentMethod: 'CREDIT' } };
    const ret = await periodPost(app, env, '/newebpay/return', created);
    assert.equal(ret.status, 200);
    assert.match(await ret.text(), /信用卡授權完成/);
    const led1 = JSON.parse(await env.SUBS.get('ledger:T0001'));
    assert.equal(led1.amount, 1200);
    assert.equal(led1.periodIndex, 1);
    assert.equal(led1.orderNo, 'TB-TEST-0001');
    assert.equal(led1.signRecordId, intakeBody().record_id);
    assert.equal(led1.invoice.status, 'stub');
    assert.ok(!JSON.stringify(led1).includes('400022'), '不存卡號');
    const sub = JSON.parse(await env.SUBS.get(`sub:${intakeBody().record_id}`));
    assert.equal(sub.status, 'authorized');
    assert.equal(sub.periodNo, 'P0001');

    // 授權後：pay 連結與重送 intake 都擋
    assert.equal((await app.fetch(new Request(j.pay_url), env)).status, 409);
    assert.equal((await intake(app, env, intakeBody())).status, 409);

    assert.equal(await (await periodPost(app, env, '/newebpay/notify', created)).text(), 'DUPLICATE');
    assert.deepEqual(invoiceCalls, ['T0001']);

    const p2 = { Status: 'SUCCESS', Message: '授權成功', Result: { RespondCode: '00', MerchantID: MID, MerchantOrderNo: mo, OrderNo: `${mo}_2`, TradeNo: 'T0002', AuthDate: '2027-01-05 07:00:00', TotalTimes: '12', AlreadyTimes: '2', AuthAmt: 1200, AuthCode: '654321', NextAuthDate: '2027-02-05', PeriodNo: 'P0001' } };
    assert.equal(await (await periodPost(app, env, '/newebpay/notify', p2)).text(), 'OK');
    assert.equal(JSON.parse(await env.SUBS.get('ledger:T0002')).periodIndex, 2);
    assert.ok(mailer.sent.some((m) => m.kind === 'charge_ok' && m.to === 'client@example.test'));

    const p3 = { Status: 'TRA10035', Message: '授權失敗', Result: { RespondCode: '05', MerchantID: MID, MerchantOrderNo: mo, OrderNo: `${mo}_3`, TradeNo: 'T0003', TotalTimes: '12', AlreadyTimes: '3', AuthAmt: 1200, PeriodNo: 'P0001' } };
    assert.equal(await (await periodPost(app, env, '/newebpay/notify', p3)).text(), 'AUTH_FAILED');
    assert.equal(await env.SUBS.get('ledger:T0003'), null);
    assert.ok(mailer.sent.some((m) => m.kind === 'charge_failed'));

    const p4 = structuredClone(p2);
    Object.assign(p4.Result, { TradeNo: 'T0004', AlreadyTimes: '4', AuthAmt: 1 });
    assert.equal(await (await periodPost(app, env, '/newebpay/notify', p4)).text(), 'AMOUNT_MISMATCH');
    assert.equal(await env.SUBS.get('ledger:T0004'), null);

    const p5 = structuredClone(p2);
    p5.Result.MerchantID = 'OTHER';
    assert.equal((await periodPost(app, env, '/newebpay/notify', p5)).status, 400);

    const forged = await periodPost(app, env, '/newebpay/notify', p2, 'y'.repeat(32));
    assert.equal(forged.status, 400);
    assert.equal(await forged.text(), 'DECRYPT_FAILED');

    const p6 = structuredClone(p2);
    Object.assign(p6.Result, { MerchantOrderNo: 'TBNOPE', TradeNo: 'T0006' });
    assert.equal(await (await periodPost(app, env, '/newebpay/notify', p6)).text(), 'ORDER_NOT_FOUND');
    assert.equal(env.SUBS.keys('orphan:TBNOPE').length, 1);

    assert.equal(env.SUBS.keys('ledger:').length, 2);

    const allLogs = logs.join('\n');
    for (const s of [KEY, IV, 'client@example.test', '400022', LINK_SECRET, token]) assert.ok(!allLogs.includes(s), `log 洩漏 ${s.slice(0, 6)}`);
  } finally {
    console.log = origLog;
  }
});

test('intake 簽章：錯金鑰、逾時、竄改內容、未設定 → 拒絕', async () => {
  const app = createApp({ mailer: memoryMailer() });
  const env = makeEnv();
  assert.equal((await intake(app, env, intakeBody(), { secret: 'wrong' })).status, 401);
  assert.equal((await intake(app, env, intakeBody(), { skew: -301 })).status, 401);
  assert.equal((await intake(app, env, intakeBody(), { tamper: true })).status, 401);
  assert.equal((await intake(app, makeEnv({ SIGN_LINK_SECRET: '' }), intakeBody())).status, 503);
  assert.equal(env.SUBS.keys('sub:').length, 0);
});

test('intake 欄位驗證', async () => {
  const app = createApp({ mailer: memoryMailer() });
  const env = makeEnv();
  const bad = await intake(app, env, intakeBody({ stage: 'startconsent', amount: 999, period: { type: 'M', point: '32', times: 0 }, signer_email: 'x' }));
  assert.equal(bad.status, 422);
  const { errors } = await bad.json();
  for (const e of ['stage', 'amount_plan_mismatch', 'period.point', 'period.times', 'signer_email']) assert.ok(errors.includes(e), e);
  // 不在 PLANS_JSON 的方案：只檢查範圍
  assert.equal((await intake(app, env, intakeBody({ plan: 'custom-x', amount: 3456 }))).status, 200);
});

test('同一 record_id 重送：換新 pay_url、舊的失效；核心欄位不同就 409', async () => {
  const app = createApp({ mailer: memoryMailer() });
  const env = makeEnv();
  const a = await (await intake(app, env, intakeBody())).json();
  const b = await (await intake(app, env, intakeBody())).json();
  assert.notEqual(a.pay_url, b.pay_url);
  assert.equal((await app.fetch(new Request(a.pay_url), env)).status, 410);
  assert.equal((await app.fetch(new Request(b.pay_url), env)).status, 200);
  const c = await intake(app, env, intakeBody({ plan: 'custom-x', amount: 1 }));
  assert.equal(c.status, 409);
  assert.equal((await c.json()).field, 'amount');
});

test('正式網址沒開 ALLOW_PRODUCTION 一律拒絕', async () => {
  const app = createApp({ mailer: memoryMailer() });
  const env = makeEnv({ NEWEBPAY_PERIOD_URL: 'https://core.newebpay.com/MPG/period' });
  const j = await (await intake(app, env, intakeBody())).json();
  assert.equal((await app.fetch(new Request(j.pay_url), env)).status, 503);
  const env2 = makeEnv({ NEWEBPAY_PERIOD_URL: 'https://evil.example/MPG/period' });
  env2.SUBS = env.SUBS;
  assert.equal((await app.fetch(new Request(j.pay_url), env2)).status, 503);
});
