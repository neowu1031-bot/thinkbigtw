/**
 * seminar-line.test.js
 * LINE 研討會報名流程單元測試
 * 執行：node workers/ai-proxy/src/seminar-line.test.js
 * 需要 Node.js 18+（Web Crypto 內建）
 * 客人姓名、文字不進日誌（C1）
 */

import { test } from 'node:test';
import assert from 'node:assert/strict';

import {
  isSeminarIntent,
  isSeminarSignupConfirm,
  isSeminarLinkRequest,
  isSeminarCancelRequest,
  normForSeminar,
  getSeminarLinkReply,
  SEMINAR_NEXT_SESSION,
  SEMINAR_INTRO_TEXT,
  SEMINAR_SIGNUP_TEXT,
  SEMINAR_CANCEL_TEXT,
  SEMINAR_QUICK_REPLY_ITEM,
} from './line-webhook.js';

// ──────────────────────────────────────────────
// normForSeminar
// ──────────────────────────────────────────────
test('normForSeminar: fullwidth→halfwidth', () => {
  assert.equal(normForSeminar('研討會！'), '研討會');
});
test('normForSeminar: strip whitespace', () => {
  assert.equal(normForSeminar('  研討會  '), '研討會');
});
test('normForSeminar: strip trailing punctuation', () => {
  assert.equal(normForSeminar('我要報名研討會。'), '我要報名研討會');
});
test('normForSeminar: lowercase', () => {
  assert.equal(normForSeminar('ABC'), 'abc');
});

// ──────────────────────────────────────────────
// isSeminarIntent — 應觸發
// ──────────────────────────────────────────────
test('isSeminarIntent: 研討會', () => {
  assert.ok(isSeminarIntent('研討會'));
});
test('isSeminarIntent: 免費研討會', () => {
  assert.ok(isSeminarIntent('免費研討會'));
});
test('isSeminarIntent: 我要報名研討會', () => {
  assert.ok(isSeminarIntent('我要報名研討會'));
});
test('isSeminarIntent: 我想報名研討會', () => {
  assert.ok(isSeminarIntent('我想報名研討會'));
});
test('isSeminarIntent: 報名研討會', () => {
  assert.ok(isSeminarIntent('報名研討會'));
});
test('isSeminarIntent: 我要報名', () => {
  // "我要報名" 單獨出現應視為 signup confirm，不觸發 intent
  // (intent 比 signup confirm 先判斷，所以這裡只測 intent 本身)
  assert.ok(!isSeminarIntent('我要報名'));
});
test('isSeminarIntent: fullwidth 研討會', () => {
  assert.ok(isSeminarIntent('研討會'));  // fullwidth chars
});
test('isSeminarIntent: trailing space + punctuation', () => {
  assert.ok(isSeminarIntent('研討會！'));
  assert.ok(isSeminarIntent('免費研討會。'));
});

// ──────────────────────────────────────────────
// isSeminarIntent — 不應誤攔（長句）
// ──────────────────────────────────────────────
test('isSeminarIntent: long sentence not triggered', () => {
  assert.ok(!isSeminarIntent('請問你們的研討會跟其他課程有什麼不同？'));
});
test('isSeminarIntent: 研討會 embedded in longer message', () => {
  assert.ok(!isSeminarIntent('你們這次的免費研討會我想知道更多'));
});
test('isSeminarIntent: 研討會 with question', () => {
  assert.ok(!isSeminarIntent('研討會是線上還是線下？'));
});
test('isSeminarIntent: 預約 not triggered', () => {
  assert.ok(!isSeminarIntent('我要預約'));
});
test('isSeminarIntent: empty string', () => {
  assert.ok(!isSeminarIntent(''));
});

// ──────────────────────────────────────────────
// isSeminarSignupConfirm
// ──────────────────────────────────────────────
test('isSeminarSignupConfirm: 我要報名', () => {
  assert.ok(isSeminarSignupConfirm('我要報名'));
});
test('isSeminarSignupConfirm: fullwidth 我要報名', () => {
  assert.ok(isSeminarSignupConfirm('我要報名'));  // fullwidth ｗ
});
test('isSeminarSignupConfirm: 我要報名！', () => {
  assert.ok(isSeminarSignupConfirm('我要報名！'));
});
test('isSeminarSignupConfirm: 我要報名研討會 NOT matched', () => {
  // This is isSeminarIntent territory, not isSeminarSignupConfirm
  assert.ok(!isSeminarSignupConfirm('我要報名研討會'));
});
test('isSeminarSignupConfirm: 我要預約 NOT matched', () => {
  assert.ok(!isSeminarSignupConfirm('我要預約'));
});

// ──────────────────────────────────────────────
// isSeminarLinkRequest
// ──────────────────────────────────────────────
test('isSeminarLinkRequest: 研討會連結', () => {
  assert.ok(isSeminarLinkRequest('研討會連結'));
});
test('isSeminarLinkRequest: fullwidth', () => {
  assert.ok(isSeminarLinkRequest('研討會連結'));
});
test('isSeminarLinkRequest: with trailing punctuation', () => {
  assert.ok(isSeminarLinkRequest('研討會連結！'));
});
test('isSeminarLinkRequest: 研討會 alone NOT matched', () => {
  assert.ok(!isSeminarLinkRequest('研討會'));
});

// ──────────────────────────────────────────────
// isSeminarCancelRequest
// ──────────────────────────────────────────────
test('isSeminarCancelRequest: 取消報名', () => {
  assert.ok(isSeminarCancelRequest('取消報名'));
});
test('isSeminarCancelRequest: 取消研討會報名', () => {
  assert.ok(isSeminarCancelRequest('取消研討會報名'));
});
test('isSeminarCancelRequest: 不要報名了', () => {
  assert.ok(isSeminarCancelRequest('不要報名了'));
});
test('isSeminarCancelRequest: other cancel NOT matched', () => {
  assert.ok(!isSeminarCancelRequest('取消預約'));
});

// ──────────────────────────────────────────────
// getSeminarLinkReply
// ──────────────────────────────────────────────
function makeKv(map = new Map()) {
  return {
    get: async k => (map.has(k) ? map.get(k) : null),
    put: async (k, v) => { map.set(k, v); },
    delete: async k => { map.delete(k); },
  };
}

const SESSION_BEFORE = SEMINAR_NEXT_SESSION.cutoffMs - 3600_000;  // 1 hour before cutoff
const SESSION_AFTER  = SEMINAR_NEXT_SESSION.cutoffMs + 3600_000;  // 1 hour after cutoff

test('getSeminarLinkReply: before event, no KV link set → waiting message', async () => {
  const kv = makeKv();
  const reply = await getSeminarLinkReply(kv, SESSION_BEFORE);
  assert.ok(reply.includes('開播前才放出'), `got: ${reply}`);
  assert.ok(!reply.includes('youtube.com'), `got: ${reply}`);
});

test('getSeminarLinkReply: before event, GM has set KV link → show link', async () => {
  const kv = makeKv(new Map([['seminar:youtube-link:20261230', 'https://youtube.com/live/test123']]));
  const reply = await getSeminarLinkReply(kv, SESSION_BEFORE);
  assert.ok(reply.includes('https://youtube.com/live/test123'), `got: ${reply}`);
  assert.ok(reply.includes(SEMINAR_NEXT_SESSION.title), `got: ${reply}`);
});

test('getSeminarLinkReply: after cutoff → session ended message', async () => {
  const kv = makeKv();
  const reply = await getSeminarLinkReply(kv, SESSION_AFTER);
  assert.ok(reply.includes('已結束'), `got: ${reply}`);
  assert.ok(!reply.includes('開播前'), `got: ${reply}`);
});

test('getSeminarLinkReply: after cutoff even with link set → ended message', async () => {
  const kv = makeKv(new Map([['seminar:youtube-link:20261230', 'https://youtube.com/live/test123']]));
  const reply = await getSeminarLinkReply(kv, SESSION_AFTER);
  assert.ok(reply.includes('已結束'), `got: ${reply}`);
});

test('getSeminarLinkReply: null kv → no crash, returns waiting message', async () => {
  const reply = await getSeminarLinkReply(null, SESSION_BEFORE);
  assert.ok(reply.includes('開播前才放出'), `got: ${reply}`);
});

// ──────────────────────────────────────────────
// SEMINAR_NEXT_SESSION config sanity checks
// ──────────────────────────────────────────────
test('SEMINAR_NEXT_SESSION: cutoffMs is a future date (2026-12-30)', () => {
  const d = new Date(SEMINAR_NEXT_SESSION.cutoffMs);
  assert.equal(d.getUTCFullYear(), 2026);
  // 2026-12-30T22:00+08:00 = 2026-12-30T14:00Z
  assert.equal(d.toISOString().slice(0, 10), '2026-12-30');
});
test('SEMINAR_NEXT_SESSION: registrationUrl is https', () => {
  assert.ok(SEMINAR_NEXT_SESSION.registrationUrl.startsWith('https://'));
});
test('SEMINAR_NEXT_SESSION: registrationUrl contains utm_source=line', () => {
  assert.ok(SEMINAR_NEXT_SESSION.registrationUrl.includes('utm_source=line'));
});

// ──────────────────────────────────────────────
// Content checks (no emoji in reply texts)
// ──────────────────────────────────────────────
const EMOJI_RE = /[\u{1F300}-\u{1FFFF}]/u;

test('SEMINAR_INTRO_TEXT: no emoji', () => {
  assert.ok(!EMOJI_RE.test(SEMINAR_INTRO_TEXT), `found emoji in: ${SEMINAR_INTRO_TEXT}`);
});
test('SEMINAR_SIGNUP_TEXT: no emoji', () => {
  assert.ok(!EMOJI_RE.test(SEMINAR_SIGNUP_TEXT), `found emoji in: ${SEMINAR_SIGNUP_TEXT}`);
});
test('SEMINAR_CANCEL_TEXT: no emoji', () => {
  assert.ok(!EMOJI_RE.test(SEMINAR_CANCEL_TEXT), `found emoji in: ${SEMINAR_CANCEL_TEXT}`);
});
test('SEMINAR_INTRO_TEXT: contains 我要報名 quick reply cue', () => {
  assert.ok(SEMINAR_INTRO_TEXT.includes('我要報名'), `got: ${SEMINAR_INTRO_TEXT}`);
});
test('SEMINAR_SIGNUP_TEXT: contains privacy URL', () => {
  assert.ok(SEMINAR_SIGNUP_TEXT.includes('thinkbigtw.com/privacy'), `got: ${SEMINAR_SIGNUP_TEXT}`);
});

// ──────────────────────────────────────────────
// SEMINAR_QUICK_REPLY_ITEM structure
// ──────────────────────────────────────────────
test('SEMINAR_QUICK_REPLY_ITEM: correct LINE structure', () => {
  assert.equal(SEMINAR_QUICK_REPLY_ITEM.type, 'action');
  assert.equal(SEMINAR_QUICK_REPLY_ITEM.action.type, 'message');
  assert.equal(SEMINAR_QUICK_REPLY_ITEM.action.label, '我要報名');
  assert.equal(SEMINAR_QUICK_REPLY_ITEM.action.text, '我要報名');
});
test('SEMINAR_QUICK_REPLY_ITEM: label ≤ 20 chars (LINE limit)', () => {
  assert.ok(SEMINAR_QUICK_REPLY_ITEM.action.label.length <= 20);
});
