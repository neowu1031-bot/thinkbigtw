import { test } from 'node:test';
import assert from 'node:assert/strict';

import {
  handleLineWebhook,
  handleLinePushAnswer,
  hashUserId,
  seminarUserHash,
  seminarRegKey,
  allSeminarSessions,
  SEMINAR_CANCEL_TEXT,
  SEMINAR_CANCEL_FAILED_TEXT,
} from './line-webhook.js';
const SECRET = 'mysecret';
const PEPPER = 'test-pepper-for-unit-tests-only-32chars!';
const USER = 'U_seminar_attack_test_0001';
const OTHER = 'U_seminar_attack_test_0002';
const ms = s => new Date(s).getTime();
const T_BEFORE = ms('2026-12-24T07:00:00Z');   // 12/24 15:00，第一場之前
const T_LIVE1 = ms('2026-12-30T12:05:00Z');    // 12/30 20:05，第一場播出中
const T_AFTER1 = ms('2026-12-30T14:01:00Z');   // 12/30 22:01
const T_LIVE_LAST = ms('2027-02-24T12:05:00Z'); // 最後一場播出中
const T_ENDED = ms('2027-02-25T02:00:00Z');    // 系列結束

function makeKv({ failPut = null, failDelete = null } = {}) {
  const store = new Map();
  const kv = {
    puts: [], deletes: [], lists: 0,
    async get(key, type) {
      const e = store.get(key);
      if (!e) return null;
      if (type === 'json') { try { return JSON.parse(e.value); } catch { return null; } }
      return e.value;
    },
    async put(key, value, opts) {
      if (failPut && failPut(key)) throw new Error('kv put failed');
      kv.puts.push({ key, opts });
      store.set(key, { value: typeof value === 'string' ? value : JSON.stringify(value), opts });
    },
    async delete(key) {
      if (failDelete && failDelete(key)) throw new Error('kv delete failed');
      kv.deletes.push(key);
      store.delete(key);
    },
    async list(opts) {
      kv.lists++;
      const prefix = opts?.prefix ?? '';
      return { keys: [...store.keys()].filter(k => k.startsWith(prefix)).map(name => ({ name })), list_complete: true };
    },
    _raw: store,
  };
  return kv;
}
const regKeys = kv => [...kv._raw.keys()].filter(k => k.startsWith('seminar:reg:'));

async function sign(secret, bodyStr) {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const sig = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(bodyStr));
  return btoa(String.fromCharCode(...new Uint8Array(sig)));
}

let evtSeq = 0;
const textEvent = (text, now, over = {}) => ({
  type: 'message', message: { type: 'text', text }, source: { type: 'user', userId: USER },
  replyToken: 'r' + (++evtSeq), webhookEventId: 'evt' + evtSeq, timestamp: now, ...over,
});
const postbackEvent = (data, now, over = {}) => ({
  type: 'postback', postback: { data }, source: { type: 'user', userId: USER },
  replyToken: 'r' + (++evtSeq), webhookEventId: 'evt' + evtSeq, timestamp: now, ...over,
});

/** 送一批事件進真的 handleLineWebhook；時間固定在 now。 */
async function send(events, { now, kv = makeKv(), secret = SECRET, displayName = '一般用戶', humanOnly, rateLimiter } = {}) {
  const out = { kv, replies: [], aiCalls: 0, reports: 0, pushes: 0, logs: [] };
  const tasks = [];
  const ctx = { waitUntil(p) { tasks.push(Promise.resolve(p)); } };
  const env = {
    LINE_CHANNEL_SECRET: SECRET, LINE_CHANNEL_ACCESS_TOKEN: 'token', LINE_KV: kv, LINE_HASH_PEPPER: PEPPER,
    LINE_HUMAN_ONLY_NAMES: humanOnly,
    INQUIRY_SUPABASE_URL: 'https://supabase.example.com', INQUIRY_SUPABASE_SERVICE_ROLE_KEY: 'service_key',
    AI: { run: async () => { out.aiCalls++; return { response: '好的' }; } },
    ...(rateLimiter ? { RATE_LIMITER: rateLimiter } : {}),
  };
  const bodyStr = JSON.stringify({ events });
  const req = new Request('https://worker.example.com/line-webhook', {
    method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Line-Signature': await sign(secret, bodyStr) }, body: bodyStr,
  });
  const origFetch = globalThis.fetch;
  const origNow = Date.now;
  const origConsole = { log: console.log, error: console.error, warn: console.warn };
  for (const k of Object.keys(origConsole)) console[k] = (...a) => { out.logs.push(a.map(String).join(' ')); };
  Date.now = () => now;
  globalThis.fetch = async (url, opts) => {
    url = String(url);
    if (url.includes('/v2/bot/message/reply')) out.replies.push(...JSON.parse(opts.body).messages);
    if (url.includes('/v2/bot/message/push')) out.pushes++;
    if (url.includes('supabase.example.com')) out.reports++;
    return { ok: true, status: 200, body: { cancel: async () => {} }, json: async () => ({ displayName }), text: async () => '' };
  };
  try {
    out.res = await handleLineWebhook(req, env, ctx);
    let n = -1;
    while (n !== tasks.length) { n = tasks.length; await Promise.all(tasks.slice()); }
  } finally {
    globalThis.fetch = origFetch;
    Date.now = origNow;
    Object.assign(console, origConsole);
  }
  out.all = JSON.stringify(out.replies);
  return out;
}

const btn = m => m?.quickReply?.items?.[0]?.action;

test('舊表單在寫入前回 410', async () => {
  const { inquiry } = await import('./thinkbig.js');
  const result = await inquiry({ scale: 'source=seminar-20270106' }, {});
  assert.equal(result.status, 410);
  assert.match((await result.json()).error, /研討會改成隨時看，不用報名/);
});

test('文字及舊按鈕只回觀看入口', async () => {
  for (const event of [textEvent('研討會', T_BEFORE), textEvent('我要報名', T_BEFORE),
    textEvent('研討會連結', T_BEFORE), postbackEvent('seminar:signup:20270106', T_BEFORE)]) {
    const out = await send([event], { now: T_BEFORE });
    assert.equal(out.replies[0].text, '研討會改成隨時看，不用報名\nhttps://thinkbigtw.com/seminar/');
    assert.equal(btn(out.replies[0]), undefined);
    assert.deepEqual(regKeys(out.kv), []);
  }
});
test('簽章不對的 postback：401，KV 完全沒動', async () => {
  const r = await send([postbackEvent('seminar:signup:20261230', T_BEFORE)], { now: T_BEFORE, secret: 'wrong_secret' });
  assert.equal(r.res.status, 401);
  assert.equal(r.kv._raw.size, 0);
  assert.equal(r.replies.length, 0);
});

test('亂填的 postback 資料：不回覆、不留報名紀錄', async () => {
  for (const data of ['', 'x', 'seminar:signup:', 'seminar:signup:2026123', "seminar:signup:20261230' OR 1=1", 'seminar:signup:20261230\n',
    'seminar:signup:../../uidmap', 'gift:1', '{"a":1}', 'seminar:signup:20261230:' + 'a'.repeat(64)]) {
    const r = await send([postbackEvent(data, T_BEFORE)], { now: T_BEFORE });
    assert.deepEqual(regKeys(r.kv), [], JSON.stringify(data));
    assert.equal(r.replies.length, 0, JSON.stringify(data));
  }
  const r = await send([{ ...postbackEvent('seminar:signup:20261230', T_BEFORE), postback: null }], { now: T_BEFORE });
  assert.deepEqual(regKeys(r.kv), []);
});

test('全域限流器擋下：不寫報名紀錄', async () => {
  const r = await send([postbackEvent('seminar:signup:20261230', T_BEFORE)], { now: T_BEFORE, rateLimiter: { limit: async () => ({ success: false }) } });
  assert.deepEqual(regKeys(r.kv), []);
});

test('連續傳「取消報名」：每則的刪除次數固定（等於場次數），不做 list', async () => {
  const kv = makeKv();
  await send([textEvent('取消報名', T_BEFORE)], { now: T_BEFORE, kv });
  assert.equal(kv.deletes.length, allSeminarSessions().length);
  assert.equal(kv.lists, 0);
});

// ── 5. 取消 ─────────────────────────────────────────
test('取消報名：刪掉這個帳號所有場次，別人的紀錄不動；刪完才回已取消', async () => {
  const kv = makeKv();
  const mine = await seminarUserHash(USER, PEPPER);
  const theirs = await seminarUserHash(OTHER, PEPPER);
  for (const s of allSeminarSessions()) {
    await kv.put(seminarRegKey(s, mine), '1');
    await kv.put(seminarRegKey(s, theirs), '1');
  }
  const r = await send([textEvent('取消報名', T_LIVE1)], { now: T_LIVE1, kv });
  assert.ok(r.all.includes(SEMINAR_CANCEL_TEXT));
  assert.ok(!regKeys(kv).some(k => k.endsWith(mine)));
  assert.equal(regKeys(kv).filter(k => k.endsWith(theirs)).length, allSeminarSessions().length);
  assert.equal(r.aiCalls, 0);
  assert.equal(r.reports, 0);
});

test('取消時有一筆刪除失敗：不回「已取消」，請客人再傳一次', async () => {
  const mine = await seminarUserHash(USER, PEPPER);
  const kv = makeKv({ failDelete: k => k === seminarRegKey('20270106', mine) });
  await kv.put(seminarRegKey('20270106', mine), '1');
  const r = await send([textEvent('取消報名', T_BEFORE)], { now: T_BEFORE, kv });
  assert.ok(r.all.includes(SEMINAR_CANCEL_FAILED_TEXT));
  assert.ok(!r.all.includes(SEMINAR_CANCEL_TEXT));
});

test('已轉真人期間傳「取消報名」：照樣刪除，轉真人狀態與對話內容不變', async () => {
  const kv = makeKv();
  const chatHash = await hashUserId(USER, PEPPER);
  const mine = await seminarUserHash(USER, PEPPER);
  const ctxVal = JSON.stringify({ sessionId: 's1', startedAt: T_BEFORE - 10000, lastAt: T_BEFORE - 5000, messages: [{ role: 'user', content: '人工客服' }], humanTransferred: true });
  await kv.put('ctx:' + chatHash, ctxVal);
  await kv.put(seminarRegKey('20261230', mine), '1');
  const r = await send([textEvent('取消報名', T_BEFORE)], { now: T_BEFORE, kv });
  assert.deepEqual(regKeys(kv), []);
  assert.ok(r.all.includes(SEMINAR_CANCEL_TEXT));
  assert.equal(kv._raw.get('ctx:' + chatHash).value, ctxVal);
  assert.equal(r.reports, 0);
});
