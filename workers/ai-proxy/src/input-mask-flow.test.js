/**
 * input-mask-flow.test.js — 遮蔽的攻擊與流程測試（AEGIS D4 2026-12-24）
 * 走真的 webhook／HTTP 入口，檢查「送進 AI 的內容」「存下來的內容」「給真人的報告」「日誌」。
 * 全部是假資料。
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { handleLineWebhook } from './line-webhook.js';
import { handleThinkBig } from './thinkbig.js';
import { detectSecret, redactSecrets, maskPII, maskForAI, SECRET_WARNING, SECRET_WARNING_EN } from './input-mask.js';

const SECRET = 'mysecret';
const PEPPER = 'test-pepper-for-unit-tests-only-32chars!';
const NOW = new Date('2026-12-24T07:00:00Z').getTime();
const KEY = 'sk-' + 'proj-' + 'Ab3'.repeat(12);
const ID = 'A123456789'; const CARD = '4111 1111 1111 1111';
const PHONE = '0912-345-678'; const MAIL = 'ming@example.com';

function makeKv() {
  const store = new Map();
  return {
    store,
    async get(k, type) { const v = store.get(k); return v === undefined ? null : type === 'json' ? JSON.parse(v) : v; },
    async put(k, v) { store.set(k, typeof v === 'string' ? v : JSON.stringify(v)); },
    async delete(k) { store.delete(k); },
    async list({ prefix = '' } = {}) { return { keys: [...store.keys()].filter(k => k.startsWith(prefix)).map(name => ({ name })), list_complete: true }; },
  };
}
async function withFakes(out, fn, displayName = '一般用戶') {
  const saved = { fetch: globalThis.fetch, now: Date.now, log: console.log, error: console.error, warn: console.warn };
  for (const k of ['log', 'error', 'warn']) console[k] = (...a) => { out.logs.push(a.map(String).join(' ')); };
  Date.now = () => NOW;
  globalThis.fetch = async (url, opts) => {
    url = String(url);
    if (url.includes('/v2/bot/message/reply')) out.replies.push(...JSON.parse(opts.body).messages);
    if (url.includes('supabase.example.com')) out.reports.push(opts.body);
    if (url.includes('/profile/') && out.profileFails) return { ok: false, status: 500, json: async () => ({}), text: async () => '' };
    return { ok: true, status: 200, body: { cancel: async () => {} }, json: async () => ({ displayName }), text: async () => '' };
  };
  try { return await fn(); } finally {
    globalThis.fetch = saved.fetch; Date.now = saved.now; console.log = saved.log; console.error = saved.error; console.warn = saved.warn;
  }
}
const newOut = (over = {}) => ({ replies: [], reports: [], ai: [], logs: [], ...over });
const makeEnv = (out, over = {}) => ({
  LINE_CHANNEL_SECRET: SECRET, LINE_CHANNEL_ACCESS_TOKEN: 'token', LINE_HASH_PEPPER: PEPPER,
  INQUIRY_SUPABASE_URL: 'https://supabase.example.com', INQUIRY_SUPABASE_SERVICE_ROLE_KEY: 'service_key',
  AI: { run: async (_m, body) => { out.ai.push(JSON.stringify(body.messages.filter(m => m.role !== 'system'))); return { response: '好的，了解。' }; } },
  ...over,
});
let seq = 0;
async function line(texts, { kv = makeKv(), env = {}, displayName, out = newOut() } = {}) {
  for (const text of [].concat(texts)) {
    const body = JSON.stringify({ events: [{ type: 'message', message: { type: 'text', text }, source: { type: 'user', userId: 'U_mask_test' }, replyToken: 'r' + (++seq), webhookEventId: 'mask' + seq, timestamp: NOW }] });
    const k = await crypto.subtle.importKey('raw', new TextEncoder().encode(SECRET), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
    const sig = btoa(String.fromCharCode(...new Uint8Array(await crypto.subtle.sign('HMAC', k, new TextEncoder().encode(body)))));
    const tasks = [];
    await withFakes(out, async () => {
      await handleLineWebhook(new Request('https://w.example.com/line-webhook', { method: 'POST', headers: { 'X-Line-Signature': sig }, body }),
        makeEnv(out, { LINE_KV: kv, ...env }), { waitUntil(p) { tasks.push(Promise.resolve(p).catch(() => {})); } });
      for (let i = 0; i < tasks.length; i++) await tasks[i];
    }, displayName);
  }
  return { ...out, kv, kvDump: JSON.stringify([...kv.store]) , replyText: JSON.stringify(out.replies) };
}
const none = (hay, needles, where) => { for (const n of needles) assert.ok(!String(hay).includes(n), `${where} 出現 ${n}`); };

test('LINE：電話、Email、姓名、身分證、卡號都不進 AI', async () => {
  const r = await line(`我叫王小明，手機${PHONE}，信箱 ${MAIL}，身分證${ID}，卡號 ${CARD}，請問方案有哪些？`);
  assert.equal(r.ai.length >= 1, true);
  none(r.ai.join(), [PHONE, MAIL, '王小明', ID, CARD, '1111'], 'AI');
  assert.match(r.ai.join(), /請問方案有哪些/);
  none(r.kvDump, [ID, CARD], '對話脈絡');
  assert.ok(r.kvDump.includes(PHONE), '對話脈絡要留電話給真人');
  none(r.logs.join(), [PHONE, MAIL, '王小明', ID, CARD], '日誌');
});

test('LINE：前面留過的電話，下一輪也不進 AI', async () => {
  const r = await line([`我的電話 ${PHONE}`, '請問企業方案有什麼？']);
  assert.equal(r.ai.length, 2);
  none(r.ai.join(), [PHONE], 'AI');
});

test('LINE：轉真人的報告看得到電話與 Email，看不到身分證與卡號；摘要那次 AI 也看不到電話', async () => {
  const r = await line(['人工客服', `我姓王，電話 ${PHONE}，${MAIL}，身分證 ${ID}，卡 ${CARD}`]);
  assert.ok(r.reports.length >= 2);
  const last = r.reports.at(-1);
  assert.ok(last.includes(PHONE) && last.includes(MAIL));
  assert.equal(JSON.parse(last).p_has_contact, true);
  none(last, [ID, CARD], '報告');
  assert.ok(r.ai.length >= 1);
  none(r.ai.join(), [PHONE, MAIL, ID, CARD], 'AI');
});

test('LINE：貼金鑰回警告，不送 AI、不存、不進日誌', async () => {
  const r = await line(`幫我看這把 ${KEY} 能不能用`);
  assert.ok(r.replyText.includes(SECRET_WARNING.slice(0, 12)));
  assert.equal(r.ai.length, 0);
  none(r.kvDump + r.logs.join() + r.reports.join(), [KEY], '保存或日誌');
});

test('LINE：已轉真人時貼金鑰，回警告，真人仍收到通知；報告不帶逐字稿也沒有金鑰', async () => {
  const r = await line(['人工客服', `設定好了 ${KEY} 請幫我看`]);
  assert.ok(r.replyText.includes(SECRET_WARNING.slice(0, 12)));
  assert.ok(r.reports.length >= 2, '轉真人後的每一則仍要送通知');
  assert.deepEqual(JSON.parse(r.reports.at(-1)).p_full_messages, []);
  none(r.reports.join() + r.kvDump + r.ai.join(), [KEY], '報告');
});

test('LINE：禮品客戶貼金鑰，不自動回覆，報告不含金鑰', async () => {
  const r = await line(`${KEY}`, { displayName: '贈品王小姐', env: { LINE_HUMAN_ONLY_NAMES: '贈品王小姐' } });
  assert.equal(r.replies.length, 0);
  assert.equal(r.ai.length, 0);
  none(r.reports.join() + r.kvDump, [KEY], '報告');
});

test('LINE：貼金鑰也受次數上限', async () => {
  const r = await line(KEY, { env: { RATE_LIMITER: { limit: async () => ({ success: false }) } } });
  assert.ok(!r.replyText.includes(SECRET_WARNING.slice(0, 12)));
});

test('LINE：研討會、預約、取消報名、私教照舊，不受遮蔽影響', async () => {
  for (const [text, want] of [['研討會', /研討會/], ['預約', /預約|行事曆/], ['取消報名', /取消/]]) {
    const r = await line(text);
    assert.match(r.replyText, want);
    assert.equal(r.ai.length, 0, text);
    assert.ok(!r.replyText.includes(SECRET_WARNING.slice(0, 12)));
  }
});

const post = (path, body, out) => withFakes(out, async () => {
  const res = await handleThinkBig(new Request('https://w.example.com' + path, { method: 'POST', headers: { 'Content-Type': 'application/json', Origin: 'https://thinkbigtw.com' }, body: JSON.stringify(body) }), makeEnv(out, { RATE_LIMITER: { limit: async () => ({ success: true }) } }));
  return { status: res.status, body: await res.json() };
});

test('官網客服：歷史裡的金鑰與個資也不進 AI', async () => {
  const out = newOut();
  const r = await post('/thinkbig-chat', { messages: [
    { role: 'user', content: `金鑰 ${KEY} 身分證 ${ID} 電話 ${PHONE}` }, { role: 'assistant', content: SECRET_WARNING },
    { role: 'user', content: '那方案有哪些？' }] }, out);
  assert.equal(r.status, 200);
  assert.ok(out.ai.length >= 1);
  none(out.ai.join(), [KEY, ID, PHONE], 'AI');
});

test('官網客服：英文訪客貼金鑰拿到英文警告', async () => {
  const out = newOut();
  const r = await post('/thinkbig-chat', { messages: [{ role: 'user', content: `Is this key ok? ${KEY}` }] }, out);
  assert.equal(r.body.reply, SECRET_WARNING_EN);
  assert.equal(out.ai.length, 0);
});

test('官網結束報告：不存金鑰、身分證、卡號，保留電話', async () => {
  const out = newOut();
  await post('/thinkbig-end-chat', { session_id: '11111111-1111-4111-8111-111111111111', messages: [
    { role: 'user', content: `${KEY} ${ID} ${CARD}` }, { role: 'assistant', content: '好' }, { role: 'user', content: `電話 ${PHONE}` }] }, out);
  assert.ok(out.reports.length >= 1);
  none(out.reports.join(), [KEY, ID, CARD], '報告');
  assert.ok(out.reports.join().includes(PHONE));
  none(out.ai.join(), [KEY, ID, CARD, PHONE], 'AI');
});

test('正常句子不會被當成金鑰', () => {
  for (const s of [
    'https://shop.example.com/sk-ii-facial-treatment-essence-230ml', '請問 SK-II 可以嗎', 'Bearer Token authentication-is-what-kind',
    'API 金鑰要去哪裡申請？', '訂單 TB-20261224-001234', 'https://thinkbigtw.com/enterprise/?utm_source=line&fbclid=IwAR0abcdefghijklmnopqrstuvwxyz0123456789',
    '會議 12/30 20:00，預算 NT$52,600', '統編 62136066', 'task-management-system-2026-version-one',
  ]) assert.equal(detectSecret(s).found, false, s);
});

test('常見金鑰種類都抓得到', () => {
  for (const s of [KEY, 'sk-' + 'aB3'.repeat(14), 'ghp_' + 'a1'.repeat(18), 'github_pat_' + 'a1_'.repeat(15), 'AKIA' + 'A1B2'.repeat(4), 'AIza' + 'a1b2c'.repeat(7),
    'xoxb-' + '12345-'.repeat(5), '123456789:' + 'Ab3_-'.repeat(7), 'sk_live_' + 'a1'.repeat(12), 'Authorization: bearer ' + 'a1'.repeat(15),
    'sb_secret_' + 'a1_-'.repeat(7), 'eyJ' + 'a1'.repeat(8) + '.eyJ' + 'b2'.repeat(8) + '.' + 'c3'.repeat(10), 'aB3+'.repeat(40) + '=',
    '-----BEGIN PRIVATE KEY-----\nabc\n-----END PRIVATE KEY-----']) {
    assert.equal(detectSecret(s).found, true, s.slice(0, 12));
    assert.ok(!redactSecrets('前' + s + '後').includes(s.slice(4, 24)));
  }
});

test('遮蔽位置不會因「…」「㈱」跑掉', () => {
  for (const pre of ['我想問……', '㈱大想', '㎏㎏㎏…']) {
    assert.equal(maskPII(`${pre}${ID}`), `${pre}[已遮蔽：身分證]`);
    none(maskPII(`${pre}${CARD}好`), ['1111'], '卡號');
  }
});

test('卡號後面接有效期限與安全碼也遮得到；居留證也遮', () => {
  for (const s of [`${CARD} 12/28 123`, `${CARD} 1228 123`, '12 4111-1111-1111-1111', '4111111111111111 123', '３７８２ ８２２４６３ １０００５'])
    assert.match(maskPII(s), /已遮蔽：付款資訊/, s);
  for (const s of ['A800000014', 'AB12345678', 'A-123456789']) assert.match(maskPII(s), /已遮蔽：身分證/, s);
});

test('送 AI 前：各種寫法的電話、Email、姓名、LINE ID', () => {
  for (const [s, bad] of [
    ['0912345678', '345678'], ['09 1234 5678', '5678'], ['０９１２－３４５－６７８', '６７８'], ['+886 912 345 678', '345'], ['+886-(0)912-345-678', '345'],
    ['(02) 2345-6789', '6789'], ['04-23456789', '3456'], ['+1 415 555 2671', '2671'], ['a.b+c@mail.example.com.tw', 'example'],
    ['我是陳大文，想問價格', '大文'], ['我姓歐陽', '歐陽'], ['請找林美華小姐', '美華'], ['My name is John Smith', 'Smith'],
    ['LINE ID：ming_1234', 'ming_1234'], ['line: ming.wang', 'ming.wang'],
  ]) none(maskForAI(s), [bad], s);
});

test('送 AI 前：正常問題不被改掉，公司自己的聯絡方式留著', () => {
  for (const s of ['請問方案費用 NT$52,600 含稅嗎', '我是高中老師，想學 AI', '我是黃金會員', 'LINE Login 可以串嗎', '我叫外送的系統能接嗎', '統編 62136066',
    '2026-12-30 20:00 的研討會', '我是周邊廠商', '公司有 1200 人', '你們電話是 0908-898-903 嗎', '寫信到 AI@thinkbigtw.com 可以嗎', '訂單 20261224001234']) assert.equal(maskForAI(s), s);
  assert.equal(maskForAI(maskForAI(`我叫王小明 ${PHONE}`)), maskForAI(`我叫王小明 ${PHONE}`));
});
