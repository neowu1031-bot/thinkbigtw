/**
 * seminar-line-handler.test.js — LINE 研討會報名：走真的 webhook 入口的攻擊與流程測試
 * （AEGIS D4 2026-12-24）。seminar-line.test.js 只測純函式，這一檔從驗簽一路跑到回覆與 KV。
 * 測試用假識別碼，不含任何真實客人資料。
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';

import {
  handleLineWebhook,
  handleLinePushAnswer,
  hashUserId,
  seminarUserHash,
  seminarRegKey,
  seminarExpireAt,
  seminarYtKey,
  allSeminarSessions,
  SEMINAR_NOTICE_TEXT,
  SEMINAR_CANCEL_TEXT,
  SEMINAR_CANCEL_FAILED_TEXT,
  SEMINAR_SIGNUP_FAILED_TEXT,
  SEMINAR_ENDED_TEXT,
  SEMINAR_LIVE_FALLBACK_URL,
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

// ── 1. 告知在按鈕之前；不按就沒有任何報名紀錄 ─────────────────
test('傳「研討會」：告知文字與按鈕在同一則，按鈕是綁場次的 postback；不留報名紀錄、不進 AI、不送報告', async () => {
  const r = await send([textEvent('研討會', T_BEFORE)], { now: T_BEFORE });
  assert.equal(r.res.status, 200);
  assert.equal(r.replies.length, 1);
  const m = r.replies[0];
  assert.equal(m.type, 'text');
  assert.ok(m.text.includes(SEMINAR_NOTICE_TEXT));
  assert.ok(m.text.includes('12/30（週三）'));
  assert.deepEqual(btn(m), { type: 'postback', label: '我要報名', data: 'seminar:signup:20261230', displayText: '我要報名' });
  assert.deepEqual(regKeys(r.kv), []);
  assert.equal(r.aiCalls, 0);
  assert.equal(r.reports, 0);
  assert.ok(![...r.kv._raw.keys()].some(k => k.startsWith('ctx:')), '不寫對話脈絡');
});

test('自己打「我要報名」（沒看過告知）：不會報名，只回說明＋告知＋按鈕', async () => {
  for (const text of ['我要報名', '我要報名！', ' 我要報名 ']) {
    const r = await send([textEvent(text, T_BEFORE)], { now: T_BEFORE });
    assert.deepEqual(regKeys(r.kv), [], text);
    assert.ok(r.replies[0].text.includes(SEMINAR_NOTICE_TEXT), text);
    assert.equal(btn(r.replies[0]).type, 'postback');
    assert.equal(r.aiCalls, 0);
  }
});

// ── 2. 按鈕報名：紀錄內容、編碼、到期日 ─────────────────────
test('按「我要報名」：只寫一筆，key 用報名專用編碼，值固定 1，到期日＝場次 +90 天；不寫 uidmap／對話／報告；日誌無識別碼', async () => {
  const r = await send([postbackEvent('seminar:signup:20261230', T_BEFORE)], { now: T_BEFORE });
  const regHash = await seminarUserHash(USER, PEPPER);
  const chatHash = await hashUserId(USER, PEPPER);
  assert.notEqual(regHash, chatHash, '報名編碼要和客服編碼不同');
  assert.deepEqual(regKeys(r.kv), [seminarRegKey('20261230', regHash)]);
  const e = r.kv._raw.get(seminarRegKey('20261230', regHash));
  assert.equal(e.value, '1');
  assert.deepEqual(e.opts, { expiration: seminarExpireAt('20261230') });
  assert.equal(e.opts.expiration, Math.floor(ms('2026-12-30T12:00:00Z') / 1000) + 90 * 86400);
  const keys = [...r.kv._raw.keys()];
  assert.ok(!keys.some(k => k.startsWith('uidmap:') || k.startsWith('ctx:')), keys.join(','));
  assert.ok(![...r.kv._raw.values()].some(v => String(v.value).includes(USER)), 'KV 內不得有原始識別碼');
  assert.equal(r.reports, 0);
  assert.equal(r.aiCalls, 0);
  assert.ok(r.all.includes('報名好了') && r.all.includes('12/30（週三）'));
  const logs = r.logs.join('\n');
  assert.ok(!logs.includes(USER) && !logs.includes(regHash) && !logs.includes(chatHash));
});

test('報名編碼查不到 uidmap：拿它呼叫 /line-push-answer 回 404，不會推播', async () => {
  const kv = makeKv();
  await send([textEvent('研討會', T_BEFORE)], { now: T_BEFORE, kv });          // 客服流程照舊寫 uidmap（7 天）
  await send([postbackEvent('seminar:signup:20261230', T_BEFORE)], { now: T_BEFORE, kv });
  const chatHash = await hashUserId(USER, PEPPER);
  assert.equal(kv._raw.get('uidmap:' + chatHash).opts.expirationTtl, 604800);
  const regHash = regKeys(kv)[0].split(':')[3];
  const bodyStr = JSON.stringify({ keyHash: regHash, text: '研討會快開始了' });
  const origFetch = globalThis.fetch;
  let pushed = 0;
  globalThis.fetch = async () => { pushed++; return { ok: true, status: 200, body: { cancel: async () => {} }, json: async () => ({}), text: async () => '' }; };
  try {
    const res = await handleLinePushAnswer(new Request('https://worker.example.com/line-push-answer', {
      method: 'POST', headers: { 'X-Push-Signature': await sign('gmkey', bodyStr) }, body: bodyStr,
    }), { GM_PUSH_KEY: 'gmkey', LINE_KV: kv, LINE_CHANNEL_ACCESS_TOKEN: 'token' });
    assert.equal(res.status, 404);
    assert.equal(pushed, 0);
  } finally { globalThis.fetch = origFetch; }
});

test('報名成功時直接給觀看連結，重複報名也會讀最新連結', async () => {
  const kv = makeKv();
  for (const id of ['abc123XYZ', 'xyz456ABC']) {
    const link = 'https://youtu.be/' + id;
    await kv.put(seminarYtKey('20261230'), link);
    const r = await send([postbackEvent('seminar:signup:20261230', T_BEFORE)], { now: T_BEFORE, kv });
    assert.equal(r.replies.length, 1);
    assert.equal(r.replies[0].type, 'text');
    assert.ok(r.replies[0].text.includes(link));
    assert.match(r.replies[0].text, /晚上 8 點開始，開播前點進去會先看到等候畫面/);
    assert.equal(r.pushes, 0);
  }
  assert.equal(kv.puts.filter(p => p.key.startsWith('seminar:reg:')).length, 1);
});

test('連結缺少、讀取失敗或網址不合格時沿用原本的報名確認', async () => {
  const replies = [];
  for (const value of [null, 'error', 'https://evil.example/']) {
    const kv = makeKv();
    const key = seminarYtKey('20261230');
    const get = kv.get;
    kv.get = async (k, type) => {
      if (k !== key) return get(k, type);
      if (value === 'error') throw new Error('KV');
      return value;
    };
    const r = await send([postbackEvent('seminar:signup:20261230', T_BEFORE)], { now: T_BEFORE, kv });
    assert.equal(regKeys(kv).length, 1);
    assert.match(r.all, /報名好了.*研討會連結/);
    replies.push(r.replies);
  }
  assert.deepEqual(replies[1], replies[0]);
  assert.deepEqual(replies[2], replies[0]);
});

test('重複按：第二次不再寫入（到期日不變），仍回確認', async () => {
  const kv = makeKv();
  await send([postbackEvent('seminar:signup:20261230', T_BEFORE)], { now: T_BEFORE, kv });
  const r = await send([postbackEvent('seminar:signup:20261230', T_BEFORE + 60000)], { now: T_BEFORE + 60000, kv });
  assert.equal(kv.puts.filter(p => p.key.startsWith('seminar:reg:')).length, 1);
  assert.equal(regKeys(kv).length, 1);
  assert.ok(r.all.includes('報名好了'));
});

test('寫入失敗：不回「報名好了」，明講沒報名到', async () => {
  const kv = makeKv({ failPut: k => k.startsWith('seminar:reg:') });
  const r = await send([postbackEvent('seminar:signup:20261230', T_BEFORE)], { now: T_BEFORE, kv });
  assert.deepEqual(regKeys(kv), []);
  assert.ok(r.all.includes(SEMINAR_SIGNUP_FAILED_TEXT.slice(0, 12)));
  assert.ok(!r.all.includes('報名好了'));
});

// ── 3. 驗簽、偽造、重放 ─────────────────────────────────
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

test('格式對但不是現在開放的場次（過去、未來、不存在的日期）：不寫入，重新給告知與正確場次的按鈕', async () => {
  for (const sid of ['20261223', '20270106', '20270224', '99999999', '20261231', '00000000']) {
    const r = await send([postbackEvent('seminar:signup:' + sid, T_BEFORE)], { now: T_BEFORE });
    assert.deepEqual(regKeys(r.kv), [], sid);
    assert.ok(r.replies[0].text.includes(SEMINAR_NOTICE_TEXT), sid);
    assert.equal(btn(r.replies[0]).data, 'seminar:signup:20261230', sid);
  }
});

test('同一個事件重送（webhookEventId 相同）：只處理一次', async () => {
  const kv = makeKv();
  const ev = postbackEvent('seminar:signup:20261230', T_BEFORE);
  const a = await send([ev], { now: T_BEFORE, kv });
  const b = await send([ev], { now: T_BEFORE + 1000, kv });
  assert.equal(a.replies.length, 1);
  assert.equal(b.replies.length, 0);
  assert.equal(kv.puts.filter(p => p.key.startsWith('seminar:reg:')).length, 1);
});

test('超過 5 分鐘的舊事件重放：不處理', async () => {
  const r = await send([postbackEvent('seminar:signup:20261230', T_BEFORE - 6 * 60000)], { now: T_BEFORE });
  assert.deepEqual(regKeys(r.kv), []);
  assert.equal(r.replies.length, 0);
});

test('群組來的 postback、沒有 userId 的 postback：不留報名紀錄', async () => {
  const g = await send([postbackEvent('seminar:signup:20261230', T_BEFORE, { source: { type: 'group', groupId: 'G1', userId: USER } })], { now: T_BEFORE });
  assert.deepEqual(regKeys(g.kv), []);
  const n = await send([postbackEvent('seminar:signup:20261230', T_BEFORE, { source: { type: 'user' } })], { now: T_BEFORE });
  assert.deepEqual(regKeys(n.kv), []);
  assert.equal(n.replies.length, 0);
});

test('禮品客戶按按鈕：不回覆、不留紀錄、不送報告', async () => {
  const r = await send([postbackEvent('seminar:signup:20261230', T_BEFORE)], { now: T_BEFORE, displayName: '王小明', humanOnly: '王小明' });
  assert.deepEqual(regKeys(r.kv), []);
  assert.equal(r.replies.length, 0);
  assert.equal(r.reports, 0);
});

// ── 4. 限流 ─────────────────────────────────────────
test('一分鐘內連按：第 6 次起被限流，不再讀寫報名紀錄', async () => {
  const kv = makeKv();
  let last;
  for (let i = 0; i < 7; i++) last = await send([postbackEvent('seminar:signup:20261230', T_BEFORE + i)], { now: T_BEFORE + i, kv });
  assert.equal(kv.puts.filter(p => p.key.startsWith('seminar:reg:')).length, 1);
  assert.ok(!last.all.includes('報名好了'));
  assert.equal(last.replies.length, 1, '限流時回固定提示');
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

test('已轉真人期間傳「研討會」：維持原本的真人轉接回覆，不插話', async () => {
  const kv = makeKv();
  const chatHash = await hashUserId(USER, PEPPER);
  await kv.put('ctx:' + chatHash, JSON.stringify({ sessionId: 's1', startedAt: T_BEFORE - 10000, lastAt: T_BEFORE - 5000, messages: [{ role: 'user', content: '人工客服' }], humanTransferred: true }));
  const r = await send([textEvent('研討會', T_BEFORE)], { now: T_BEFORE, kv });
  assert.ok(!r.all.includes('我要報名'));
  assert.equal(r.replies.length, 1);
  assert.equal(kv._raw.get('ctx:' + chatHash) && JSON.parse(kv._raw.get('ctx:' + chatHash).value).humanTransferred, true);
});

// ── 6. 場次切換與連結 ───────────────────────────────────
test('看到 12/30 的按鈕、20:00 開播後才按：不會被悄悄報到 1/6，改回 1/6 的說明＋告知＋新按鈕', async () => {
  const r = await send([postbackEvent('seminar:signup:20261230', T_LIVE1)], { now: T_LIVE1 });
  assert.deepEqual(regKeys(r.kv), []);
  const m = r.replies[0];
  assert.ok(m.text.includes('1/6（週三）') && m.text.includes(SEMINAR_NOTICE_TEXT));
  assert.equal(btn(m).data, 'seminar:signup:20270106');
});

test('研討會連結：客人實際收到的訊息裡有 YouTube 網址（純文字），沒有不相干的按鈕', async () => {
  const kv = makeKv();
  await kv.put(seminarYtKey('20261230'), 'https://www.youtube.com/watch?v=abc123XYZ\n');
  const r = await send([textEvent('研討會連結', T_BEFORE)], { now: T_BEFORE, kv });
  assert.equal(r.replies.length, 1);
  assert.equal(r.replies[0].type, 'text');
  assert.ok(r.replies[0].text.includes('https://www.youtube.com/watch?v=abc123XYZ'));
  assert.ok(!r.all.includes('企業導入'));
  assert.ok(!r.logs.join('\n').includes('unknown domain'));
});

test('KV 連結被放成別的網址：不會送給客人', async () => {
  const kv = makeKv();
  await kv.put(seminarYtKey('20261230'), 'https://evil.example/phish?x=youtube.com');
  const r = await send([textEvent('研討會連結', T_BEFORE)], { now: T_BEFORE, kv });
  assert.ok(!r.all.includes('evil.example'));
  assert.ok(r.all.includes('還沒開播'));
});

test('開播前沒設連結：說還沒開播，不給任何舊連結（第一場之前沒有上一場）', async () => {
  const r = await send([textEvent('研討會連結', T_BEFORE)], { now: T_BEFORE });
  assert.ok(r.all.includes('還沒開播') && r.all.includes('12/30（週三）'));
  assert.ok(!r.all.includes('youtu'));
});

test('播出中：有連結給當場連結；沒設就給官網頁；下一場還沒設連結時不拿它當現場', async () => {
  const kv = makeKv();
  await kv.put(seminarYtKey('20261230'), 'https://youtu.be/live1230');
  let r = await send([textEvent('研討會連結', T_LIVE1)], { now: T_LIVE1, kv });
  assert.ok(r.replies[0].text.includes('正在播出') && r.replies[0].text.includes('https://youtu.be/live1230'));
  r = await send([textEvent('研討會', T_LIVE1)], { now: T_LIVE1, kv });
  assert.ok(r.replies[0].text.includes('https://youtu.be/live1230'));
  assert.equal(btn(r.replies[0]).data, 'seminar:signup:20270106');
  assert.ok(r.replies[0].text.includes(SEMINAR_NOTICE_TEXT));
  r = await send([textEvent('研討會連結', T_LIVE1)], { now: T_LIVE1 });
  assert.ok(r.replies[0].text.includes(SEMINAR_LIVE_FALLBACK_URL));
});

test('場次結束後：上一場連結只以「重播」名義出現，下一場標示正確', async () => {
  const kv = makeKv();
  await kv.put(seminarYtKey('20261230'), 'https://youtu.be/live1230');
  const r = await send([textEvent('研討會連結', T_AFTER1)], { now: T_AFTER1, kv });
  const t = r.replies[0].text;
  assert.ok(t.includes('還沒開播') && t.includes('1/6（週三）'));
  assert.ok(t.indexOf('重播') < t.indexOf('https://youtu.be/live1230') && t.indexOf('重播') > 0);
  assert.ok(!/1\/6（週三） 晚上 8 點開播，觀看連結/.test(t));
});

test('最後一場播出中傳「研討會」：給現場連結，不附報名按鈕（已經沒有下一場）', async () => {
  const kv = makeKv();
  await kv.put(seminarYtKey('20270224'), 'https://youtu.be/last0224');
  const r = await send([textEvent('研討會', T_LIVE_LAST)], { now: T_LIVE_LAST, kv });
  assert.ok(r.replies[0].text.includes('https://youtu.be/last0224'));
  assert.equal(r.replies[0].quickReply, undefined);
});

test('整個系列結束：研討會／我要報名／舊按鈕都回已播完，不留紀錄；連結只給最後一場重播', async () => {
  const kv = makeKv();
  await kv.put(seminarYtKey('20270224'), 'https://youtu.be/last0224');
  for (const ev of [textEvent('研討會', T_ENDED), textEvent('我要報名', T_ENDED), postbackEvent('seminar:signup:20270224', T_ENDED)]) {
    const r = await send([ev], { now: T_ENDED, kv });
    assert.ok(r.all.includes(SEMINAR_ENDED_TEXT.slice(0, 20)), JSON.stringify(ev.message ?? ev.postback));
    assert.ok(!r.all.includes('"quickReply"'));
  }
  assert.deepEqual(regKeys(kv), []);
  const r = await send([textEvent('研討會連結', T_ENDED)], { now: T_ENDED, kv });
  assert.ok(r.replies[0].text.includes('已播完') && r.replies[0].text.includes('https://youtu.be/last0224'));
});

// ── 7. 不弄壞既有回覆 ───────────────────────────────────
test('長句提到研討會、預約、真人、私教等候：不被研討會流程攔走', async () => {
  let r = await send([textEvent('請問研討會跟私教課差在哪', T_BEFORE)], { now: T_BEFORE });
  assert.equal(r.aiCalls, 1);
  r = await send([textEvent('我要預約', T_BEFORE)], { now: T_BEFORE });
  assert.ok(r.all.includes('/book/'));
  r = await send([textEvent('我要找真人客服', T_BEFORE)], { now: T_BEFORE });
  assert.ok(!r.all.includes('我要報名'));
  assert.deepEqual(regKeys(r.kv), []);
  r = await send([textEvent('我在等 AI 私教課', T_BEFORE)], { now: T_BEFORE });
  assert.ok(r.all.includes('AI 私教課'));
  r = await send([textEvent('停止通知', T_BEFORE)], { now: T_BEFORE });
  assert.ok(!r.all.includes('研討會'));
});
