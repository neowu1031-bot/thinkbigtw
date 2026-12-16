// 端到端（行程內）：簽約 → OTP → 建委託 → 模擬藍新 return/notify → 記帳 → 發票 stub
// 不連任何網路；KV 用記憶體假物件；藍新回呼用同一把公開範例金鑰加密模擬。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createApp } from '../src/index.js';
import { memoryMailer } from '../src/mailer.js';
import { aesEncryptHex, aesDecryptHex } from '../src/newebpay.js';
import { CHECKS, CONTRACT_TEXT, sha256Hex } from '../src/contract.js';

const KEY = 'IaWudQJsuOT994cpHRWzv7Ge67yC1cE3';
const IV = 'C1dLm3nxZRVlmBSP';
const MID = 'TEK1682407426';
const BASE = 'http://127.0.0.1:8789';

function fakeKV() {
  const m = new Map();
  return {
    m,
    async get(k) { return m.has(k) ? m.get(k) : null; },
    async put(k, v) { m.set(k, v); },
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
    PLANS_JSON: JSON.stringify({ 'test-monthly': { name: '測試月費方案', amount: 100, periodType: 'M', periodPoint: '05', periodTimes: 12 } }),
    OTP_PEPPER: 'test-pepper-not-secret',
    ADMIN_TOKEN: 'test-admin-token-0123456789',
    REQUIRE_PARTY_B_BEFORE_PAYMENT: '0',
    TB_NOTIFY_EMAIL: 'tb-test@example.test',
    ...over,
  };
}

const req = (path, init = {}) =>
  new Request(BASE + path, { ...init, headers: { 'cf-connecting-ip': '203.0.113.7', 'user-agent': 'node-test', ...(init.headers || {}) } });
const postJson = (path, body, headers = {}) => req(path, { method: 'POST', headers: { 'content-type': 'application/json', ...headers }, body: JSON.stringify(body) });

async function signBody(over = {}) {
  const t0 = Date.now();
  const checks = Object.fromEntries(CHECKS.map((c, i) => [c.key, new Date(t0 + (c.first ? 0 : 1000 + i)).toISOString()]));
  return {
    plan: 'test-monthly', partyType: 'B2B', company: '測試股份有限公司', taxId: '12345678', signerName: '王測試', signerTitle: '總經理',
    authority: true, email: 'signer@example.test', phone: '', method: 'email_otp', scrolledToEnd: true,
    contractSha256: await sha256Hex(CONTRACT_TEXT), checks, ...over,
  };
}

async function periodPost(app, env, path, payload, key = KEY) {
  const hex = await aesEncryptHex(JSON.stringify(payload), key, IV);
  const body = new URLSearchParams({ Period: hex });
  return app.fetch(req(path, { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' }, body }), env);
}

async function signAndVerify(app, env, mailer, over) {
  const r1 = await app.fetch(postJson('/contract/sign', await signBody(over)), env);
  assert.equal(r1.status, 200);
  const { signId } = await r1.json();
  const otp = mailer.sent.findLast((m) => m.kind === 'otp').text.match(/(\d{6})/)[1];
  const r2 = await app.fetch(postJson('/contract/verify', { signId, otp }), env);
  assert.equal(r2.status, 200);
  return { signId, verify: await r2.json() };
}

test('完整流程：簽約 → 授權 → 首期 return → 每期 notify → 冪等 → 失敗 → 異常', async () => {
  const logs = [];
  const origLog = console.log;
  console.log = (...a) => logs.push(a.join(' '));
  try {
    const mailer = memoryMailer();
    const invoiceCalls = [];
    const app = createApp({ mailer, invoice: { async issue(e) { invoiceCalls.push(e.tradeNo); return { status: 'stub' }; } } });
    const env = makeEnv();

    const page = await app.fetch(req('/contract?plan=test-monthly'), env);
    assert.equal(page.status, 200);
    assert.match(page.headers.get('content-security-policy'), /script-src 'nonce-/);
    assert.match(await page.text(), /測試用佔位合約/);

    // 錯的 OTP 被擋，且留下稽核事件
    const r1 = await app.fetch(postJson('/contract/sign', await signBody()), env);
    const { signId: badId } = await r1.json();
    const bad = await app.fetch(postJson('/contract/verify', { signId: badId, otp: '000000' === mailer.sent.at(-1).text.match(/(\d{6})/)[1] ? '111111' : '000000' }), env);
    assert.equal(bad.status, 401);

    const { signId, verify } = await signAndVerify(app, env, mailer);
    assert.deepEqual(verify, { next: 'pay', payUrl: `/pay/start?sign=${signId}` });
    const rec = JSON.parse(await env.SUBS.get(`sign:${signId}`));
    assert.equal(rec.status, 'party_a_signed');
    assert.equal(rec.contractSha256, await sha256Hex(CONTRACT_TEXT));
    assert.equal(rec.events[0].ip, '203.0.113.7');
    assert.equal(rec.events[0].ua, 'node-test');
    assert.ok(rec.events.some((e) => e.type === 'otp_verified'));
    assert.equal(rec.otp.hash.length, 64);
    assert.ok(!JSON.stringify(rec).includes(mailer.sent.findLast((m) => m.kind === 'otp').text.match(/(\d{6})/)[1]), 'OTP 明文不得存進紀錄');

    // 建委託：導向測試環境，PostData_ 可用同一把金鑰解開
    const pay = await app.fetch(req(`/pay/start?sign=${signId}`), env);
    assert.equal(pay.status, 200);
    const payHtml = await pay.text();
    assert.match(payHtml, /action="https:\/\/ccore\.newebpay\.com\/MPG\/period"/);
    assert.match(payHtml, new RegExp(`name="MerchantID_" value="${MID}"`));
    const postData = payHtml.match(/name="PostData_" value="([0-9a-f]+)"/)[1];
    const params = Object.fromEntries(new URLSearchParams(await aesDecryptHex(postData, KEY, IV)));
    assert.equal(params.Version, '1.5');
    assert.equal(params.PeriodAmt, '100');
    assert.equal(params.PeriodType, 'M');
    assert.equal(params.PeriodPoint, '05');
    assert.equal(params.PeriodStartType, '2');
    assert.equal(params.NotifyURL, `${BASE}/newebpay/notify`);
    assert.equal(params.ReturnURL, `${BASE}/newebpay/return`);
    const mo = params.MerOrderNo;

    // 首期：return（瀏覽器）
    const created = { Status: 'SUCCESS', Message: '委託單成立，且首次授權成功', Result: { MerchantID: MID, MerchantOrderNo: mo, PeriodType: 'M', PeriodAmt: '100', AuthTimes: 12, TradeNo: 'T0001', AuthCode: '123456', RespondCode: '00', AuthTime: '20261216120000', CardNo: '400022******1111', PeriodNo: 'P0001', PaymentMethod: 'CREDIT' } };
    const ret = await periodPost(app, env, '/newebpay/return', created);
    assert.equal(ret.status, 200);
    assert.match(await ret.text(), /信用卡授權完成/);
    const led1 = JSON.parse(await env.SUBS.get('ledger:T0001'));
    assert.equal(led1.amount, 100);
    assert.equal(led1.periodIndex, 1);
    assert.equal(led1.invoice.status, 'stub');
    assert.ok(!JSON.stringify(led1).includes('400022'), '不存卡號');
    assert.equal(JSON.parse(await env.SUBS.get(`order:${mo}`)).periodNo, 'P0001');
    assert.equal(JSON.parse(await env.SUBS.get(`sign:${signId}`)).status, 'payment_authorized');

    // 同一筆再從 notify 來 → 不重複記帳
    const dup = await periodPost(app, env, '/newebpay/notify', created);
    assert.equal(await dup.text(), 'DUPLICATE');
    assert.deepEqual(invoiceCalls, ['T0001']);

    // 第 2 期 notify
    const p2 = { Status: 'SUCCESS', Message: '授權成功', Result: { RespondCode: '00', MerchantID: MID, MerchantOrderNo: mo, OrderNo: `${mo}_2`, TradeNo: 'T0002', AuthDate: '2027-01-05 07:00:00', TotalTimes: '12', AlreadyTimes: '2', AuthAmt: 100, AuthCode: '654321', NextAuthDate: '2027-02-05', PeriodNo: 'P0001' } };
    assert.equal(await (await periodPost(app, env, '/newebpay/notify', p2)).text(), 'OK');
    assert.equal(JSON.parse(await env.SUBS.get('ledger:T0002')).periodIndex, 2);
    assert.ok(mailer.sent.some((m) => m.kind === 'charge_ok'));

    // 第 3 期扣款失敗 → 不記帳、寄失敗通知
    const p3 = { Status: 'TRA10035', Message: '授權失敗', Result: { RespondCode: '05', MerchantID: MID, MerchantOrderNo: mo, OrderNo: `${mo}_3`, TradeNo: 'T0003', TotalTimes: '12', AlreadyTimes: '3', AuthAmt: 100, PeriodNo: 'P0001' } };
    assert.equal(await (await periodPost(app, env, '/newebpay/notify', p3)).text(), 'AUTH_FAILED');
    assert.equal(await env.SUBS.get('ledger:T0003'), null);
    assert.ok(mailer.sent.some((m) => m.kind === 'charge_failed'));

    // 金額不符 → 不記帳
    const p4 = structuredClone(p2);
    Object.assign(p4.Result, { TradeNo: 'T0004', AlreadyTimes: '4', AuthAmt: 1 });
    assert.equal(await (await periodPost(app, env, '/newebpay/notify', p4)).text(), 'AMOUNT_MISMATCH');
    assert.equal(await env.SUBS.get('ledger:T0004'), null);

    // 商店代號不符 → 400
    const p5 = structuredClone(p2);
    p5.Result.MerchantID = 'OTHER';
    assert.equal((await periodPost(app, env, '/newebpay/notify', p5)).status, 400);

    // 別把金鑰加密的（偽造）→ 400
    const forged = await periodPost(app, env, '/newebpay/notify', p2, 'y'.repeat(32));
    assert.equal(forged.status, 400);
    assert.equal(await forged.text(), 'DECRYPT_FAILED');

    // 不存在的訂單 → 留 orphan、不記帳
    const p6 = structuredClone(p2);
    Object.assign(p6.Result, { MerchantOrderNo: 'TBNOPE', TradeNo: 'T0006' });
    assert.equal(await (await periodPost(app, env, '/newebpay/notify', p6)).text(), 'ORDER_NOT_FOUND');
    assert.equal(env.SUBS.keys('orphan:TBNOPE').length, 1);
    assert.equal(await env.SUBS.get('ledger:T0006'), null);

    assert.equal(env.SUBS.keys('ledger:').length, 2);

    // log 不得含金鑰、OTP、email、卡號
    const allLogs = logs.join('\n');
    for (const s of [KEY, IV, 'signer@example.test', '400022', 'test-pepper-not-secret']) assert.ok(!allLogs.includes(s), `log 洩漏 ${s.slice(0, 6)}`);
    for (const m of mailer.sent.filter((x) => x.kind === 'otp')) assert.ok(!allLogs.includes(m.text.match(/(\d{6})/)[1]));
  } finally {
    console.log = origLog;
  }
});

test('乙方先加章才可付款（REQUIRE_PARTY_B_BEFORE_PAYMENT=1）', async () => {
  const mailer = memoryMailer();
  const app = createApp({ mailer });
  const env = makeEnv({ REQUIRE_PARTY_B_BEFORE_PAYMENT: '1' });
  const { signId, verify } = await signAndVerify(app, env, mailer);
  assert.deepEqual(verify, { next: 'wait_party_b' });
  assert.ok(mailer.sent.some((m) => m.kind === 'tb_party_a_signed'));
  assert.equal((await app.fetch(req(`/pay/start?sign=${signId}`), env)).status, 409);
  const sha = 'a'.repeat(64);
  assert.equal((await app.fetch(postJson('/admin/party-b-signed', { signId, pdfSha256: sha }), env)).status, 401);
  const ok = await app.fetch(postJson('/admin/party-b-signed', { signId, pdfSha256: sha }, { authorization: `Bearer ${env.ADMIN_TOKEN}` }), env);
  assert.equal(ok.status, 200);
  assert.ok(mailer.sent.some((m) => m.kind === 'contract_complete' && m.to === 'signer@example.test'));
  assert.equal((await app.fetch(req(`/pay/start?sign=${signId}`), env)).status, 200);

  // 稽核頁：要 token、內容有 SHA-256 與事件
  assert.equal((await app.fetch(req(`/contract/audit/${signId}`), env)).status, 401);
  const audit = await app.fetch(req(`/contract/audit/${signId}`, { headers: { authorization: `Bearer ${env.ADMIN_TOKEN}` } }), env);
  const t = await audit.text();
  assert.match(t, new RegExp(await sha256Hex(CONTRACT_TEXT)));
  assert.match(t, /party_b_signed/);
  assert.match(t, /總經理/);
});

test('表單驗證：B2B 缺職稱／授權聲明、沒捲到底、CBK7 不是第一個勾、合約版本不符', async () => {
  const app = createApp({ mailer: memoryMailer() });
  const env = makeEnv();
  const r = await app.fetch(postJson('/contract/sign', await signBody({ signerTitle: '', authority: false, scrolledToEnd: false, contractSha256: 'x' })), env);
  assert.equal(r.status, 422);
  const { errors } = await r.json();
  for (const e of ['signerTitle', 'authority', 'scrolledToEnd', 'contractSha256']) assert.ok(errors.includes(e), e);

  const b = await signBody();
  b.checks.CBK7 = new Date(Date.now() + 60000).toISOString();
  const r2 = await app.fetch(postJson('/contract/sign', b), env);
  assert.deepEqual((await r2.json()).errors, ['check:CBK7-order']);

  const r3 = await app.fetch(postJson('/contract/sign', await signBody({ partyType: 'B2C', company: '', taxId: '', signerTitle: '', authority: false, phone: '' })), env);
  assert.ok((await r3.json()).errors.includes('phone'));

  const r4 = await app.fetch(postJson('/contract/sign', await signBody({ method: 'moeaca_cert' })), env);
  assert.equal(r4.status, 422);
});

test('OTP 錯 5 次鎖住', async () => {
  const mailer = memoryMailer();
  const app = createApp({ mailer });
  const env = makeEnv();
  const { signId } = await (await app.fetch(postJson('/contract/sign', await signBody()), env)).json();
  const real = mailer.sent.at(-1).text.match(/(\d{6})/)[1];
  const wrong = real === '999999' ? '999998' : '999999';
  for (let i = 0; i < 5; i++) assert.equal((await app.fetch(postJson('/contract/verify', { signId, otp: wrong }), env)).status, 401);
  const last = await app.fetch(postJson('/contract/verify', { signId, otp: real }), env);
  assert.equal(last.status, 410);
  assert.equal((await last.json()).error, 'too_many_tries');
});

test('正式網址沒開 ALLOW_PRODUCTION 一律拒絕', async () => {
  const mailer = memoryMailer();
  const app = createApp({ mailer });
  const env = makeEnv({ NEWEBPAY_PERIOD_URL: 'https://core.newebpay.com/MPG/period' });
  const { signId } = await signAndVerify(app, env, mailer);
  assert.equal((await app.fetch(req(`/pay/start?sign=${signId}`), env)).status, 503);
  const env2 = makeEnv({ NEWEBPAY_PERIOD_URL: 'https://evil.example/MPG/period' });
  env2.SUBS = env.SUBS;
  assert.equal((await app.fetch(req(`/pay/start?sign=${signId}`), env2)).status, 503);
});
