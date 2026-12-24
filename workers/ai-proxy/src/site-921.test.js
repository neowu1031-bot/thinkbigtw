/**
 * site-921.test.js — 12/24 上線後小修的回歸測試（全部假資料、假 AI）
 *   1. 報告不存對話逐字稿，只留聯絡方式
 *   2. AI 照念遮蔽記號、表情符號：輸出端拿掉
 *   3. Gemini 部門助理：知識庫不再讓 AI 說成「我們只支援英文」
 *   4. 舊路徑 /chat、/industry-design 也先遮再送 AI
 *   5. 遮蔽補強（美式電話、有分隔的身分證與卡號）與誤遮（訂單、發票號碼）
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { handleLineWebhook } from './line-webhook.js';
import { handleThinkBig, selectKnowledge, selectKnowledgePrimary, SCOPE_RULE } from './thinkbig.js';
import { maskPII, maskForAI, contactCard, extractContacts } from './input-mask.js';
import { stripMaskLabels, stripEmoji, tidyReply } from './reply-tidy.js';
import worker from './index.js';
import { readFileSync } from 'node:fs';

const SECRET = 'mysecret';
const PEPPER = 'test-pepper-for-unit-tests-only-32chars!';
const NOW = new Date('2026-12-24T07:00:00Z').getTime();
const ID = 'A123456789'; const CARD = '4111 1111 1111 1111';
const PHONE = '0912-345-678'; const MAIL = 'ming@example.com';

const KEY = 'sk-' + 'proj-' + 'Ab3'.repeat(12);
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
  AI: { run: async (_m, body) => { out.ai.push(JSON.stringify(body.messages.filter(m => m.role !== 'system'))); return { response: out.aiReply || '好的，了解。' }; } },
  ...over,
});
let seq = 0;
async function line(texts, { kv = makeKv(), env = {}, displayName, out = newOut() } = {}) {
  for (const text of [].concat(texts)) {
    const body = JSON.stringify({ events: [{ type: 'message', message: { type: 'text', text }, source: { type: 'user', userId: 'U_921_test' }, replyToken: 'q' + (++seq), webhookEventId: 's921-' + seq, timestamp: NOW }] });
    const k = await crypto.subtle.importKey('raw', new TextEncoder().encode(SECRET), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
    const sig = btoa(String.fromCharCode(...new Uint8Array(await crypto.subtle.sign('HMAC', k, new TextEncoder().encode(body)))));
    const tasks = [];
    await withFakes(out, async () => {
      await handleLineWebhook(new Request('https://w.example.com/line-webhook', { method: 'POST', headers: { 'X-Line-Signature': sig }, body }),
        makeEnv(out, { LINE_KV: kv, ...env }), { waitUntil(p) { tasks.push(Promise.resolve(p).catch(() => {})); } });
      for (let i = 0; i < tasks.length; i++) await tasks[i];
    }, displayName);
  }
  return { ...out, kv, kvDump: JSON.stringify([...kv.store]), replyText: JSON.stringify(out.replies) };
}
const post = (path, body, out) => withFakes(out, async () => {
  const res = await handleThinkBig(new Request('https://w.example.com' + path, { method: 'POST', headers: { 'Content-Type': 'application/json', Origin: 'https://thinkbigtw.com' }, body: JSON.stringify(body) }), makeEnv(out, { RATE_LIMITER: { limit: async () => ({ success: true }) }, LINE_KV: makeKv() }));
  return { status: res.status, body: await res.json() };
});
const none = (hay, needles, where) => { for (const n of needles) assert.ok(!String(hay).includes(n), `${where} 出現 ${n}`); };
const EMOJI_RE = /[\p{Extended_Pictographic}\uFE0F\u200D]/u;

// ── 1. 逐字稿 ──────────────────────────────────
const TALK = ['我們公司想導入客服機器人大概三十個人', '預算還在抓想先了解流程'];

test('官網結束報告：不送逐字稿，只送摘要與聯絡方式', async () => {
  const out = newOut();
  await post('/thinkbig-end-chat', { session_id: '22222222-2222-4222-8222-222222222222', messages: [
    { role: 'user', content: TALK[0] }, { role: 'assistant', content: '好的，請問貴公司有幾個部門？' },
    { role: 'user', content: `${TALK[1]}，我叫王小明，電話 ${PHONE}，信箱 ${MAIL}，LINE ID: ming_1234` }] }, out);
  assert.equal(out.reports.length, 1);
  const body = JSON.parse(out.reports[0]);
  assert.equal(body.p_has_contact, true);
  assert.equal(body.p_full_messages.length, 1, '只有一張聯絡方式');
  const card = body.p_full_messages[0].content;
  for (const want of [PHONE, MAIL, 'ming_1234', '王小明']) assert.ok(card.includes(want), `聯絡方式要有 ${want}`);
  none(out.reports[0], [...TALK, '好的，請問貴公司有幾個部門', '客服機器人', '預算'], '報告');
  assert.ok(out.ai.length >= 1, '摘要仍然要做');
});

test('官網結束報告：沒留聯絡方式就完全不帶訊息', async () => {
  const out = newOut();
  await post('/thinkbig-end-chat', { session_id: '33333333-3333-4333-8333-333333333333', messages: [
    { role: 'user', content: TALK[0] }, { role: 'assistant', content: '好' }, { role: 'user', content: TALK[1] }] }, out);
  assert.deepEqual(JSON.parse(out.reports[0]).p_full_messages, []);
  none(out.reports[0], TALK, '報告');
});

test('官網結束報告：AI 說的話、公司自己的電話不會被當成客人的聯絡方式', async () => {
  const out = newOut();
  await post('/thinkbig-end-chat', { session_id: '44444444-4444-4444-8444-444444444444', messages: [
    { role: 'user', content: '你們電話是 0908-898-903 嗎' }, { role: 'assistant', content: '可以寫信到 someone@example.org 或打 02-2700-1234' },
    { role: 'user', content: '好，我寄信到 AI@thinkbigtw.com' }] }, out);
  assert.deepEqual(JSON.parse(out.reports[0]).p_full_messages, []);
});

test('LINE 轉真人報告：不送逐字稿，只送聯絡方式；暫存的對話脈絡不受影響', async () => {
  const r = await line([TALK[0], '人工客服', `${TALK[1]} 電話 ${PHONE} ${MAIL}`]);
  assert.ok(r.reports.length >= 2);
  const last = JSON.parse(r.reports.at(-1));
  assert.equal(last.p_has_contact, true);
  assert.equal(last.p_full_messages.length, 1);
  assert.ok(last.p_full_messages[0].content.includes(PHONE) && last.p_full_messages[0].content.includes(MAIL));
  none(r.reports.join(), TALK, '報告');
  assert.ok(r.kvDump.includes('想先了解流程'), 'LINE 暫存脈絡照舊（多輪對話要用）');
  none(r.reports.join() + r.kvDump, [ID, CARD], '報告與暫存');
});

test('contactCard：身分證、卡號、金鑰不會進聯絡方式；最多各 5 筆', () => {
  const card = contactCard([{ role: 'user', content: `身分證 ${ID} 卡 ${CARD} 金鑰 ${KEY} 電話 ${PHONE}` }]);
  assert.equal(card.length, 1);
  none(card[0].content, [ID, '1111 1111', KEY], '聯絡方式');
  assert.ok(card[0].content.includes(PHONE));
  const many = extractContacts([{ role: 'user', content: Array.from({ length: 9 }, (_, i) => `a${i}@example.com`).join(' ') }]);
  assert.equal(many.emails.length, 5);
  assert.deepEqual(contactCard([{ role: 'user', content: '請問方案' }]), []);
  assert.deepEqual(contactCard(null), []);
});

// ── 2. 記號與表情符號 ──────────────────────────
test('stripMaskLabels：每一種記號都不留，句子通順', () => {
  for (const [input, want] of [
    ['您好 [姓名]，謝謝您的詢問', '您好，謝謝您的詢問'],
    ['您好[姓名]！', '您好！'],
    ['[姓名]先生您好，方案如下', '您好，方案如下'],
    ['[姓名] 您好，', '您好，'],
    ['嗨 [姓名]～', '嗨～'],
    ['感謝 [姓名] 的詢問', '感謝您的詢問'],
    ['好的，[姓名]小姐，我們有三種方案', '好的，您，我們有三種方案'],
    ['我們會撥打 [客人已留電話] 與您聯繫', '我們會撥打您留的電話與您聯繫'],
    ['資料會寄到 [客人已留 Email]。', '資料會寄到您留的 Email。'],
    ['會用 [客人已留 LINE ID] 加您好友', '會用您留的 LINE ID 加您好友'],
    ['請不要再貼 [已遮蔽：金鑰] 喔', '請不要再貼您提供的資料喔'],
    ['[已遮蔽：身分證] 我們不需要', '您提供的資料我們不需要'],
    ['[已遮蔽：付款資訊] 請不要在這裡輸入', '您提供的資料請不要在這裡輸入'],
    ['您好【姓名】，', '您好，'],
    ['您好［姓名］，', '您好，'],
    ['您好（姓名），', '您好，'], ['請提供公司 (name) 與部門', '請提供公司 (name) 與部門'], ['請看 [Email](mailto:AI@thinkbigtw.com)', '請看 [Email](mailto:AI@thinkbigtw.com)'],
    ['Hi [姓名], thanks for reaching out.', 'Hi, thanks for reaching out.'],
    ['Hello [Name], thanks!', 'Hello, thanks!'],
    ['Dear [Customer Name],\nHere are the plans.', 'Dear,\nHere are the plans.'],
    ['Thanks, [姓名]. We will call [客人已留電話].', 'Thanks. We will call the phone number you provided.'],
    ['We will email [客人已留 Email] and message [客人已留 LINE ID].', 'We will email the email address you provided and message the LINE ID you provided.'],
    ['Please revoke [已遮蔽：金鑰] now.', 'Please revoke the information you provided now.'],
    ['We do not need [已遮蔽：身分證] or [已遮蔽：付款資訊].', 'We do not need the information you provided or the information you provided.'],
    ['We will call [phone number] or write to [email address].', 'We will call the phone number you provided or write to the email address you provided.'],
  ]) {
    const got = stripMaskLabels(input);
    assert.equal(got, want, input);
    assert.ok(!/[\[［【](?:姓名|客人已留|已遮蔽)/.test(got), input);
  }
});

test('stripMaskLabels：一般方括號、連結、清單不動', () => {
  for (const s of ['方案 [A] 與 [B] 的差別', '請看 [官網](https://thinkbigtw.com/)', '・第一步\n・第二步', '【主打】企業方案', 'array[0] 與 list[1]', '（含稅）NT$7,840',
    '您好，請問需要什麼協助？', '[1] 先預約 [2] 再評估', 'Email 請寄 AI@thinkbigtw.com']) assert.equal(stripMaskLabels(s), s);
});

test('stripEmoji：只拿表情符號，標點、中文、數字、符號不動', () => {
  for (const [input, want] of [
    ['好的喔 😊', '好的喔'], ['謝謝您🙏', '謝謝您'], ['完成 ✅ 下一步 👉 預約', '完成 下一步 預約'], ['太棒了！🎉🎉', '太棒了！'],
    ['👋 您好，歡迎', '您好，歡迎'], ['方案如下：\n1️⃣ 企業\n2️⃣ 個人', '方案如下：\n1 企業\n2 個人'], ['台灣 🇹🇼 服務全球 🌏', '台灣 服務全球'],
    ['讚 👍🏻 沒問題', '讚 沒問題'], ['家庭 👨‍👩‍👧 方案', '家庭 方案'], ['Great! 😄 See you.', 'Great! See you.'], ['注意 ⚠️ 請先備份', '注意 請先備份'], ['好的 ❤️', '好的'],
  ]) assert.equal(stripEmoji(input), want, input);
  for (const s of ['價格 NT$7,840（含稅）、$52,600；12/30（三）20:00～', '「教學影片」＋一份說明：①評估 ②建置！？', 'Think BIG™ © 2026 ®', '・條列｜欄位 → 下一步 ※ 備註 ★', '第 1 步 #2 *3',
    '繁體中文、English、日本語 ひらがな、한국어', 'https://thinkbigtw.com/seminar/?a=1&b=2#top', 'a\n\nb\n  c']) assert.equal(stripEmoji(s), s, s);
});

test('官網客服：AI 回「您好 [姓名]…😊」，客人看到的沒有記號也沒有表情符號', async () => {
  for (const [aiReply, want] of [
    ['您好 [姓名]，企業方案依需求報價喔 😊', '您好，企業方案依需求報價喔'],
    ['[姓名]先生您好！我們會用 [客人已留電話] 聯絡您 🙏', '您好！我們會用您留的電話聯絡您'],
  ]) {
    const out = newOut({ aiReply });
    const r = await post('/thinkbig-chat', { messages: [{ role: 'user', content: `我叫王小明 ${PHONE}，想了解企業方案內容` }] }, out);
    assert.equal(r.status, 200);
    assert.equal(r.body.reply, want);
  }
});

test('官網客服英文：記號與表情符號一樣拿掉', async () => {
  const out = newOut({ aiReply: 'Hi [姓名], we will reach you at [客人已留 Email]. 😊' });
  const r = await post('/thinkbig-chat', { messages: [{ role: 'user', content: 'My name is John Smith, john@example.com. What plans do you offer for a small team?' }] }, out);
  assert.equal(r.body.reply, 'Hi, we will reach you at the email address you provided.');
});

test('LINE：AI 回覆裡的記號與表情符號不會送給客人', async () => {
  const r = await line(`我叫王小明 ${PHONE}，請問企業方案內容`, { out: newOut({ aiReply: '您好 [姓名]，企業方案依需求報價喔 ✨ 會撥 [客人已留電話]' }) });
  assert.equal(r.replies.length, 1);
  none(r.replyText, ['[姓名]', '客人已留', '已遮蔽'], 'LINE 回覆');
  assert.ok(!EMOJI_RE.test(r.replyText), 'LINE 回覆有表情符號');
  assert.ok(r.replyText.includes('您好，企業方案依需求報價喔'));
  none(r.kvDump, ['[姓名]，企業'], 'LINE 暫存的 AI 回覆');
});

test('LINE 固定回覆、提示詞、知識庫都沒有表情符號', async () => {
  for (const t of ['人工客服', '預約', '研討會', '取消報名', '研討會連結', '我在等 AI 私教課']) {
    const r = await line(t);
    assert.ok(!EMOJI_RE.test(r.replyText), `${t} 的回覆有表情符號`);
  }
  const lineSrc = readFileSync(new URL('./line-webhook.js', import.meta.url), 'utf8');
  const flexSrc = readFileSync(new URL('./line-flex.js', import.meta.url), 'utf8');
  for (const [name, src] of [['line-webhook.js', lineSrc], ['line-flex.js', flexSrc], ['SCOPE_RULE', SCOPE_RULE], ['知識庫', selectKnowledgePrimary([{ role: 'user', content: '方案' }]).text]]) {
    const hit = src.match(/\p{Extended_Pictographic}\uFE0F?/gu)?.filter(c => !'©®™'.includes(c)) || [];
    assert.deepEqual(hit, [], name);
  }
  assert.match(SCOPE_RULE, /方括號包起來的字.{0,40}系統記號/);
  assert.match(SCOPE_RULE, /不使用表情符號/);
});

// ── 3. Gemini ─────────────────────────────────
test('知識庫：Gemini 的英文限制寫明是 Google 的功能，不會被讀成我們只支援英文', () => {
  const q = [{ role: 'user', content: '可以用 Gemini 建部門助理嗎' }];
  for (const [name, kb] of [['官網主力', selectKnowledgePrimary(q)], ['LINE／備援', selectKnowledge(q)]]) {
    assert.ok(kb.selected.includes('11'), `${name} 沒帶到企業方案那一章`);
    assert.match(kb.text, /Gemini 時要先個別評估/, name);
    assert.match(kb.text, /這三個平台的部門助理都可以用中文/, name);
    assert.match(kb.text, /不是 Think BIG 的限制/, name);
    assert.ok(!/部門助理功能目前只支援英文/.test(kb.text), name);
    assert.ok(!/(?<!Google 目前)只(?:支援|接受)英文(?!指示)/.test(kb.text), `${name} 還有沒寫主詞的「只支援英文」`);
  }
});

// ── 4. 舊路徑 ─────────────────────────────────
const budget = { idFromName: () => 'g', get: () => ({ fetch: async () => Response.json({ ok: true, date: '2026-12-24', used: 0, other: 0, cap: 1, otherCap: 1 }) }) };
async function legacy(path, body) {
  const seen = [];
  const env = { AI: { run: async (_m, inputs) => { seen.push(JSON.stringify(inputs.messages.filter(m => m.role !== 'system'))); return { response: '{"key":null,"confidence":0}' }; } }, AI_BUDGET: budget, RATE_LIMITER: { limit: async () => ({ success: true }) } };
  const saved = { log: console.log, error: console.error };
  console.log = console.error = () => {};
  try {
    const res = await worker.fetch(new Request('https://w.example.com' + path, { method: 'POST', headers: { 'Content-Type': 'application/json', 'CF-Connecting-IP': '203.0.113.9' }, body: JSON.stringify(body) }), env, { waitUntil() {} });
    return { status: res.status, seen };
  } finally { console.log = saved.log; console.error = saved.error; }
}

test('舊路徑 /chat：電話、Email、身分證、卡號、金鑰遮掉才送 AI（含歷史）', async () => {
  const r = await legacy('/chat', { messages: [{ role: 'user', content: `我叫王小明 ${PHONE} ${MAIL} ${ID} ${CARD} ${KEY}` }, { role: 'assistant', content: '好' }, { role: 'user', content: `再打 ${PHONE}` }] });
  assert.ok(r.seen.length >= 1, 'AI 沒被呼叫（status ' + r.status + '）');
  none(r.seen.join(), [PHONE, MAIL, ID, '1111 1111', KEY, '王小明'], '/chat 送 AI');
});

test('舊路徑 /industry-design：產業欄位裡的個資遮掉才送 AI', async () => {
  const r = await legacy('/industry-design', { industry: `極地氣象觀測站 窗口 ${PHONE} ${MAIL} ${ID}` });
  assert.ok(r.seen.length >= 1, 'AI 沒被呼叫（status ' + r.status + '）');
  none(r.seen.join(), [PHONE, MAIL, ID], '/industry-design 送 AI');
});

// ── 5. 遮蔽補強與誤遮 ──────────────────────────
test('送 AI 前：美式電話、其他分隔寫法的手機、有「電話」字樣的 8 碼市話', () => {
  for (const [s, bad] of [
    ['(415) 555-2671', '555'], ['415-555-2671', '555'], ['415.555.2671', '555'], ['1-415-555-2671', '2671'], ['+1 (415) 555-2671', '2671'], ['call 415 555 2671 please', '2671'],
    ['(0912)345-678', '345'], ['(0912)345678', '345678'], ['0912/345/678', '345'], ['0912 - 345 - 678', '345'], ['0912_345_678', '345'], ['0912,345,678', '345'], ['0912\n345\n678', '345'],
    ['00886-912-345-678', '345'], ['00886912345678', '912345678'], ['公司電話 2700-1234', '2700'], ['電話：27001234', '27001234'], ['Tel 2700 1234', '2700'],
  ]) none(maskForAI(s), [bad], s);
});

test('第一層：身分證中間有分隔或前面緊接 ID；卡號用點、斜線、底線隔開或前面緊接 visa／card', () => {
  for (const s of ['A1 2345 6789', 'A-123-456-789', 'A123 456 789', 'A 1 2 3 4 5 6 7 8 9', 'IDA123456789', 'idA123456789', 'ID:A123456789', '身分證Ａ１２３－４５６－７８９'])
    assert.match(maskPII(s), /已遮蔽：身分證/, s);
  for (const s of ['4111.1111.1111.1111', '4111/1111/1111/1111', '4111_1111_1111_1111', 'VISA4111111111111111', 'card4111111111111111', 'Card 4111111111111111', '卡號4111.1111.1111.1111 12/28'])
    { assert.match(maskPII(s), /已遮蔽：付款資訊/, s); none(maskPII(s), ['4111'], s); }
});

test('誤遮：訂單、發票、交易編號不當成卡號或證號；寫明是卡就照遮', () => {
  // 4111111111111111 通過 Luhn；2612241234567895、5105105105105100 也通過
  for (const s of ['訂單編號 2612241234567895', '交易序號：5105105105105100', '物流單號 4111111111111111', 'Order No. 4111111111111111', '發票號碼 AB12345678', '發票 AB12345678 開錯了', 'invoice AC12345678',
    '訂單 TB261224153012a1b2c3', '訂單 TB261224153012123456', '我的訂單 TB2612241530124111ab', '日期 09/12/2026 12:00', '2026/12/30 20:00', '09/12/2026 12:30 的場次', 'NT$52,600', '統編 62136066', '共 300 人到 500 人',
    '我要報名研討會', '取消報名', '研討會連結', '座位 12 排 34 號', '型號 SM-A5460', 'IDEA 方案', 'video 12345678'])
    assert.equal(maskForAI(s), s, s);
  for (const s of ['訂單付款的卡號 4111111111111111', '信用卡 4111111111111111', '刷卡訂單 card 4111 1111 1111 1111', '居留證 AB12345678', 'AB12345678'])
    assert.notEqual(maskPII(s), s, s);
});

test('舊的遮蔽行為不變（抽樣）', () => {
  for (const [s, bad] of [['0912-345-678', '345'], ['02-2700-1234', '2700'], ['+886 912 345 678', '345'], ['a.b@example.com', 'example'], ['A123456789', '123456789'], ['4111 1111 1111 1111 12/28 123', '1111 1111']])
    none(maskForAI(s), [bad], s);
  for (const s of ['你們電話是 0908-898-903 嗎', '寫信到 AI@thinkbigtw.com 可以嗎', '訂單 20261224001234', '2026-12-30 20:00 的研討會']) assert.equal(maskForAI(s), s);
});
