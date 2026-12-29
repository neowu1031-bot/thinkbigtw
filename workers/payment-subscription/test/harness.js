// 測試用組裝：記憶體 store、可控時鐘、模擬綠界、記錄 online-sign 回呼。完全不連網。
import { createApp } from '../src/app.js';
import { memoryStore } from '../src/store.js';
import { memoryMailer } from '../src/mailer.js';
import { signIntake, hmacHex } from '../src/intake.js';
import { createMockGateway } from './mock-ecpay-gateway.js';
import { aesEncryptHex } from '../src/providers/newebpay.js';

export const BASE = 'http://127.0.0.1:8789';
export const MOCK = 'http://127.0.0.1:8790';
export const CB_URL = 'http://127.0.0.1:8791/sign/api/payment-result';
// 本機 mock 專用虛構憑證，不使用綠界公開測試商店。
export const EC = { MID: 'mock-merchant', KEY: 'mock-key-0000000', IV: 'mock-iv-00000000' };
// 藍新手冊 NDNP-1.0.4 範例值
export const NW = { MID: 'TEK1682407426', KEY: 'IaWudQJsuOT994cpHRWzv7Ge67yC1cE3', IV: 'C1dLm3nxZRVlmBSP' };
export const LINK_SECRET = 'test-link-secret-not-real-0123456789';
export const ADMIN = 'test-admin-token-not-real-0123456789';

export function makeEnv(over = {}) {
  return {
    PUBLIC_BASE_URL: BASE,
    ENABLE_ECPAY_EMBED: '1',
    ENABLE_SIGNING: '1',
    ENABLE_ATM: '1',
    ECPAY_ENV: 'mock',
    ALLOW_MOCK_GATEWAY: '1',
    ECPAY_MOCK_BASE: MOCK,
    ECPAY_MERCHANT_ID: EC.MID,
    ECPAY_HASH_KEY: EC.KEY,
    ECPAY_HASH_IV: EC.IV,
    NEWEBPAY_MERCHANT_ID: NW.MID,
    NEWEBPAY_HASH_KEY: NW.KEY,
    NEWEBPAY_HASH_IV: NW.IV,
    SIGN_LINK_SECRET: LINK_SECRET,
    ONLINE_SIGN_CALLBACK_URL: CB_URL,
    ADMIN_TOKEN: ADMIN,
    TB_NOTIFY_EMAIL: 'tb-test@example.test',
    PLANS_JSON: JSON.stringify({ 'annual-basic': { name: '年約月費', amount: 1200 } }),
    ...over,
  };
}

/** Node 接受、正式環境 workerd 會丟錯的 fetch 選項，測試也要擋。 */
export function assertWorkerd(init = {}) {
  if (init.redirect === 'error') throw new TypeError('Invalid redirect value');
}

export function makeHarness(envOver = {}, { callbackFails = false } = {}) {
  const clock = { t: Date.now() };
  const store = memoryStore();
  const mailer = memoryMailer();
  const callbacks = [];
  const external = [];
  const env = makeEnv(envOver);
  let app;
  const deliver = (url, init) => app.handle(new Request(url, init));
  const gateway = createMockGateway({ merchantId: EC.MID, hashKey: EC.KEY, hashIV: EC.IV, base: MOCK, deliver });
  const state = { callbackFails };
  const fetchImpl = async (url, init = {}) => {
    const u = String(url);
    assertWorkerd(init);
    if (state.query && u.includes("/Cashier/Query")) return state.query(u, init);
    if (u.startsWith(MOCK)) return gateway.handle(new Request(u, init));
    if (u === CB_URL) {
      const raw = init.body;
      const ts = init.headers['x-tb-timestamp'];
      const okSig = init.headers['x-tb-signature'] === (await hmacHex(LINK_SECRET, `cb.${ts}.${raw}`));
      callbacks.push({ body: JSON.parse(raw), okSig });
      return new Response('ok', { status: state.callbackFails ? 500 : 200 });
    }
    if (u.startsWith('https://ccore.newebpay.com/MPG/period/AlterStatus')) {
      external.push(u);
      const enc = await aesEncryptHex(JSON.stringify({ Status: 'SUCCESS', Message: 'ok', Result: { MerchantID: NW.MID } }), NW.KEY, NW.IV);
      return new Response(JSON.stringify({ period: enc }), { headers: { 'content-type': 'application/json' } });
    }
    external.push(u);
    throw new Error(`unexpected outbound ${u}`);
  };
  const invoiceCalls = [];
  app = createApp({ store, env, deps: { now: () => clock.t, fetch: fetchImpl, mailer, invoice: { async issue(e) { invoiceCalls.push(e.key); return { status: 'stub' }; } } } });
  return { app, store, mailer, callbacks, external, gateway, clock, env, invoiceCalls, state };
}

export const sessionBody = (over = {}) => ({
  record_id: '11111111-2222-4333-8444-555555555555',
  receipt: 'rcpt-test-0001',
  contract_sha256: 'ab'.repeat(32),
  stage: 'consent',
  order_no: 'TB-TEST-0001',
  plan: 'annual-basic',
  amount: 1200,
  period: { type: 'M', frequency: 1, times: 12, point: '05' },
  signer_email: 'client@example.test',
  provider: 'ecpay',
  return_url: `${BASE}/sign/abc123token`,
  ...over,
});

export async function createSession(h, body = sessionBody(), { secret = LINK_SECRET, skew = 0, tamper = false } = {}) {
  const raw = JSON.stringify(body);
  const hdr = await signIntake(secret, raw, Math.floor(h.clock.t / 1000) + skew);
  return h.app.handle(new Request(`${BASE}/pay/api/sessions`, { method: 'POST', headers: { 'content-type': 'application/json', ...hdr }, body: tamper ? raw.replace('1200', '12') : raw }));
}

export const req = (h, path, init) => h.app.handle(new Request(BASE + path, init));
export const postJson = (h, path, body) => req(h, path, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
export const keys = async (h, prefix) => [...(await h.store.list({ prefix })).keys()];

/** 走到 3D 轉址：回傳 { sid, tradeNo, threeDUrl } */
export async function toThreeD(h, sid) {
  const t = await postJson(h, `/pay/api/sessions/${sid}/ecpay/token`, {});
  if (t.status !== 200) throw new Error(`token ${t.status}`);
  const tj = await t.json();
  const sess = await h.store.get(`sess:${sid}`);
  const p = await postJson(h, `/pay/api/sessions/${sid}/ecpay/pay`, { pay_token: `pay-${tj.token}` });
  const pj = await p.json();
  return { token: tj, tradeNo: sess.current, threeDUrl: pj.url, pay: pj };
}
