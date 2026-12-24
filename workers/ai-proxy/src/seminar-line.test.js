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
  nextSeminarSession,
  prevSeminarSession,
  seminarSessionLabel,
  seminarRegistrationUrl,
  seminarExpireAt,
  seminarRegKey,
  seminarYtKey,
  getSeminarRegCount,
  getSeminarIntroText,
  getSeminarSignupText,
  getSeminarLinkReply,
  SEMINAR_FIRST,
  SEMINAR_LAST,
  SEMINAR_TITLE,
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
test('isSeminarIntent: 研討會', () => { assert.ok(isSeminarIntent('研討會')); });
test('isSeminarIntent: 免費研討會', () => { assert.ok(isSeminarIntent('免費研討會')); });
test('isSeminarIntent: 我要報名研討會', () => { assert.ok(isSeminarIntent('我要報名研討會')); });
test('isSeminarIntent: 我想報名研討會', () => { assert.ok(isSeminarIntent('我想報名研討會')); });
test('isSeminarIntent: 報名研討會', () => { assert.ok(isSeminarIntent('報名研討會')); });
test('isSeminarIntent: fullwidth 研討會', () => { assert.ok(isSeminarIntent('研討會')); });
test('isSeminarIntent: trailing punctuation', () => {
  assert.ok(isSeminarIntent('研討會！'));
  assert.ok(isSeminarIntent('免費研討會。'));
});

// isSeminarIntent — 不應誤攔（長句）
test('isSeminarIntent: 我要報名 alone NOT matched (signup confirm territory)', () => {
  assert.ok(!isSeminarIntent('我要報名'));
});
test('isSeminarIntent: long sentence not triggered', () => {
  assert.ok(!isSeminarIntent('請問你們的研討會跟其他課程有什麼不同？'));
});
test('isSeminarIntent: 研討會 embedded in longer message', () => {
  assert.ok(!isSeminarIntent('你們這次的免費研討會我想知道更多'));
});
test('isSeminarIntent: 研討會 with question', () => {
  assert.ok(!isSeminarIntent('研討會是線上還是線下？'));
});
test('isSeminarIntent: empty string', () => { assert.ok(!isSeminarIntent('')); });

// ──────────────────────────────────────────────
// isSeminarSignupConfirm
// ──────────────────────────────────────────────
test('isSeminarSignupConfirm: 我要報名', () => { assert.ok(isSeminarSignupConfirm('我要報名')); });
test('isSeminarSignupConfirm: fullwidth', () => { assert.ok(isSeminarSignupConfirm('我要報名')); });
test('isSeminarSignupConfirm: 我要報名！', () => { assert.ok(isSeminarSignupConfirm('我要報名！')); });
test('isSeminarSignupConfirm: 我要報名研討會 NOT matched', () => {
  assert.ok(!isSeminarSignupConfirm('我要報名研討會'));
});

// ──────────────────────────────────────────────
// isSeminarLinkRequest
// ──────────────────────────────────────────────
test('isSeminarLinkRequest: 研討會連結', () => { assert.ok(isSeminarLinkRequest('研討會連結')); });
test('isSeminarLinkRequest: fullwidth', () => { assert.ok(isSeminarLinkRequest('研討會連結')); });
test('isSeminarLinkRequest: with trailing punctuation', () => { assert.ok(isSeminarLinkRequest('研討會連結！')); });
test('isSeminarLinkRequest: 研討會 alone NOT matched', () => { assert.ok(!isSeminarLinkRequest('研討會')); });

// ──────────────────────────────────────────────
// isSeminarCancelRequest
// ──────────────────────────────────────────────
test('isSeminarCancelRequest: 取消報名', () => { assert.ok(isSeminarCancelRequest('取消報名')); });
test('isSeminarCancelRequest: 取消研討會報名', () => { assert.ok(isSeminarCancelRequest('取消研討會報名')); });
test('isSeminarCancelRequest: 不要報名了', () => { assert.ok(isSeminarCancelRequest('不要報名了')); });
test('isSeminarCancelRequest: 取消預約 NOT matched', () => { assert.ok(!isSeminarCancelRequest('取消預約')); });

// ──────────────────────────────────────────────
// nextSeminarSession — dynamic session logic (Fix #1)
// ──────────────────────────────────────────────
// 2026-12-28 (Mon) 12:00 Taiwan → next Wed is 12/30
function tpe(isoStr) {
  return new Date(isoStr).getTime();
}
test('nextSeminarSession: before FIRST (Mon before first Wed) → returns FIRST', () => {
  // 2026-12-28 12:00 Taiwan (Mon)
  assert.equal(nextSeminarSession(tpe('2026-12-28T04:00:00Z')), SEMINAR_FIRST);
});
test('nextSeminarSession: Wed 12/30 before 20:00 → returns 20261230', () => {
  // 2026-12-30 19:00 Taiwan = 11:00 UTC
  assert.equal(nextSeminarSession(tpe('2026-12-30T11:00:00Z')), '20261230');
});
test('nextSeminarSession: Wed 12/30 exactly 20:00 → next week (20270106)', () => {
  // 2026-12-30 20:00 Taiwan = 12:00 UTC
  assert.equal(nextSeminarSession(tpe('2026-12-30T12:00:00Z')), '20270106');
});
test('nextSeminarSession: Wed 2027-01-06 before 20:00 → returns 20270106', () => {
  assert.equal(nextSeminarSession(tpe('2027-01-06T11:00:00Z')), '20270106');
});
test('nextSeminarSession: after LAST Wed → returns empty string', () => {
  // 2027-02-24 is LAST. After 20:00 → series ended
  assert.equal(nextSeminarSession(tpe('2027-02-24T12:01:00Z')), '');
});
test('nextSeminarSession: returns value within [FIRST, LAST] or empty', () => {
  const sid = nextSeminarSession(tpe('2027-01-15T05:00:00Z'));
  assert.ok(sid === '' || (sid >= SEMINAR_FIRST && sid <= SEMINAR_LAST));
});

// ──────────────────────────────────────────────
// prevSeminarSession
// ──────────────────────────────────────────────
test('prevSeminarSession: 20270106 → 20261230', () => {
  assert.equal(prevSeminarSession('20270106'), '20261230');
});
test('prevSeminarSession: 20261230 → empty (before FIRST)', () => {
  assert.equal(prevSeminarSession('20261230'), '');
});
test('prevSeminarSession: empty → SEMINAR_LAST', () => {
  assert.equal(prevSeminarSession(''), SEMINAR_LAST);
});

// ──────────────────────────────────────────────
// seminarSessionLabel
// ──────────────────────────────────────────────
test('seminarSessionLabel: 20261230 → 12/30（週三）', () => {
  assert.equal(seminarSessionLabel('20261230'), '12/30（週三）');
});
test('seminarSessionLabel: empty string → empty string', () => {
  assert.equal(seminarSessionLabel(''), '');
});

// ──────────────────────────────────────────────
// seminarExpireAt — TTL = session date + 90 days (Fix #2)
// ──────────────────────────────────────────────
test('seminarExpireAt: 20261230 → Unix seconds ~90 days after session', () => {
  const exp = seminarExpireAt('20261230');
  // Session 2026-12-30 20:00 Taiwan (12:00 UTC) + 90 days
  const sessionUtcMs = Date.UTC(2026, 11, 30, 12, 0, 0);
  const expectedExp = Math.floor((sessionUtcMs + 90 * 86400 * 1000) / 1000);
  assert.equal(exp, expectedExp);
});
test('seminarExpireAt: is an integer seconds (no decimals)', () => {
  assert.equal(seminarExpireAt('20261230') % 1, 0);
});
test('seminarExpireAt: is in future (> now/1000)', () => {
  assert.ok(seminarExpireAt('20261230') > Date.now() / 1000);
});

// ──────────────────────────────────────────────
// seminarRegKey / seminarYtKey
// ──────────────────────────────────────────────
test('seminarRegKey: correct format', () => {
  assert.equal(seminarRegKey('20261230', 'abc123'), 'seminar:reg:20261230:abc123');
});
test('seminarYtKey: correct format', () => {
  assert.equal(seminarYtKey('20261230'), 'seminar:youtube-link:20261230');
});

// ──────────────────────────────────────────────
// seminarRegistrationUrl
// ──────────────────────────────────────────────
test('seminarRegistrationUrl: contains session ID in utm_campaign', () => {
  assert.ok(seminarRegistrationUrl('20261230').includes('utm_campaign=seminar-20261230'));
});
test('seminarRegistrationUrl: starts with https', () => {
  assert.ok(seminarRegistrationUrl('20261230').startsWith('https://'));
});

// ──────────────────────────────────────────────
// getSeminarRegCount — pagination (Fix #5)
// ──────────────────────────────────────────────
function makeKv(map = new Map()) {
  return {
    get: async k => (map.has(k) ? map.get(k) : null),
    put: async (k, v) => { map.set(k, v); },
    delete: async k => { map.delete(k); },
    list: async ({ prefix, cursor } = {}) => {
      const allKeys = [...map.keys()]
        .filter(k => !prefix || k.startsWith(prefix))
        .map(k => ({ name: k }));
      // Simulate pagination: return 2 at a time for testing
      const pageSize = cursor ? 2 : 3;
      const start = cursor ? parseInt(cursor) : 0;
      const slice = allKeys.slice(start, start + pageSize);
      const nextStart = start + slice.length;
      return {
        keys: slice,
        list_complete: nextStart >= allKeys.length,
        cursor: nextStart >= allKeys.length ? undefined : String(nextStart),
      };
    },
  };
}

test('getSeminarRegCount: counts correct number of keys', async () => {
  const kv = makeKv(new Map([
    ['seminar:reg:20261230:a', '1'],
    ['seminar:reg:20261230:b', '1'],
    ['seminar:reg:20261230:c', '1'],
    ['seminar:reg:20261230:d', '1'],
    ['seminar:reg:20261230:e', '1'],
    ['seminar:reg:OTHER:z', '1'],  // different session, should not count
  ]));
  const count = await getSeminarRegCount(kv, '20261230');
  assert.equal(count, 5);
});
test('getSeminarRegCount: handles pagination', async () => {
  // The mock kv returns 3 then 2 for 5 items — confirm pagination loop
  const kv = makeKv(new Map([
    ['seminar:reg:20261230:a', '1'],
    ['seminar:reg:20261230:b', '1'],
    ['seminar:reg:20261230:c', '1'],
    ['seminar:reg:20261230:d', '1'],
  ]));
  assert.equal(await getSeminarRegCount(kv, '20261230'), 4);
});
test('getSeminarRegCount: empty → 0', async () => {
  assert.equal(await getSeminarRegCount(makeKv(), '20261230'), 0);
});

// ──────────────────────────────────────────────
// getSeminarIntroText — dynamic date (Fix #1 + #6)
// ──────────────────────────────────────────────
test('getSeminarIntroText: contains session date label', () => {
  const nowMs = tpe('2026-12-28T04:00:00Z'); // Mon before first Wed
  const text = getSeminarIntroText(nowMs);
  assert.ok(text.includes('12/30（週三）'), `got: ${text}`);
});
test('getSeminarIntroText: contains SEMINAR_TITLE', () => {
  const text = getSeminarIntroText(tpe('2026-12-28T04:00:00Z'));
  assert.ok(text.includes(SEMINAR_TITLE), `got: ${text}`);
});
test('getSeminarIntroText: contains 我要報名', () => {
  const text = getSeminarIntroText(tpe('2026-12-28T04:00:00Z'));
  assert.ok(text.includes('我要報名'), `got: ${text}`);
});
test('getSeminarIntroText: series ended → empty string', () => {
  const text = getSeminarIntroText(tpe('2027-03-01T12:00:00Z'));
  assert.equal(text, '');
});
test('getSeminarIntroText: no emoji', () => {
  const EMOJI_RE = /[\u{1F300}-\u{1FFFF}]/u;
  assert.ok(!EMOJI_RE.test(getSeminarIntroText(tpe('2026-12-28T04:00:00Z'))));
});

// ──────────────────────────────────────────────
// getSeminarSignupText — dynamic date + privacy (Fix #3 + #6)
// ──────────────────────────────────────────────
test('getSeminarSignupText: contains session date label', () => {
  const text = getSeminarSignupText('20261230');
  assert.ok(text.includes('12/30（週三）'), `got: ${text}`);
});
test('getSeminarSignupText: contains privacy URL', () => {
  assert.ok(getSeminarSignupText('20261230').includes('thinkbigtw.com/privacy'));
});
test('getSeminarSignupText: contains correct privacy purpose (Fix #3)', () => {
  const text = getSeminarSignupText('20261230');
  assert.ok(text.includes('統計人數') || text.includes('統計報名'), `got: ${text}`);
  assert.ok(!text.includes('場次通知'), `still says 場次通知: ${text}`);
});
test('getSeminarSignupText: contains 90 天後刪除 (Fix #2 phrasing)', () => {
  assert.ok(getSeminarSignupText('20261230').includes('90 天後刪除'));
});
test('getSeminarSignupText: contains seminar URL', () => {
  const text = getSeminarSignupText('20261230');
  assert.ok(text.includes('thinkbigtw.com/seminar/'), `got: ${text}`);
});
test('getSeminarSignupText: no emoji', () => {
  const EMOJI_RE = /[\u{1F300}-\u{1FFFF}]/u;
  assert.ok(!EMOJI_RE.test(getSeminarSignupText('20261230')));
});

// ──────────────────────────────────────────────
// getSeminarLinkReply — link/wait/ended (Fix #4)
// ──────────────────────────────────────────────
const BEFORE_SESSION = tpe('2026-12-30T10:00:00Z');  // 12/30 18:00 Taiwan, before 20:00
const AFTER_SESSION  = tpe('2026-12-30T14:01:00Z');  // 12/30 22:01 Taiwan, after cutoff

test('getSeminarLinkReply: before event, no KV link → waiting message', async () => {
  const kv = makeKv();
  const reply = await getSeminarLinkReply(kv, BEFORE_SESSION);
  assert.ok(reply.includes('還沒開播'), `got: ${reply}`);
  assert.ok(!reply.includes('youtube.com'), `got: ${reply}`);
});
test('getSeminarLinkReply: before event, GM has set KV link → show link', async () => {
  const kv = makeKv(new Map([['seminar:youtube-link:20261230', 'https://youtube.com/live/test123']]));
  const reply = await getSeminarLinkReply(kv, BEFORE_SESSION);
  assert.ok(reply.includes('https://youtube.com/live/test123'), `got: ${reply}`);
});
test('getSeminarLinkReply: after cutoff, replay link in KV → show replay + next session (Fix #4)', async () => {
  const kv = makeKv(new Map([['seminar:youtube-link:20261230', 'https://youtube.com/live/test123']]));
  const reply = await getSeminarLinkReply(kv, AFTER_SESSION);
  assert.ok(reply.includes('重播'), `got: ${reply}`);
  assert.ok(reply.includes('https://youtube.com/live/test123'), `got: ${reply}`);
  // Should mention next session
  assert.ok(reply.includes('1/6（週三）') || reply.includes('20270106') || reply.includes('下一場'), `got: ${reply}`);
});
test('getSeminarLinkReply: after cutoff, no replay link → mentions next session (Fix #4)', async () => {
  const kv = makeKv();
  const reply = await getSeminarLinkReply(kv, AFTER_SESSION);
  // Should NOT say "已結束" alone — should mention next session or replay
  assert.ok(reply.includes('1/6（週三）') || reply.includes('下一場') || reply.includes('thinkbigtw.com/seminar'), `got: ${reply}`);
});
test('getSeminarLinkReply: null kv → no crash, waiting message', async () => {
  const reply = await getSeminarLinkReply(null, BEFORE_SESSION);
  assert.ok(reply.includes('還沒開播'), `got: ${reply}`);
});

// ──────────────────────────────────────────────
// SEMINAR_CANCEL_TEXT (Fix #6)
// ──────────────────────────────────────────────
test('SEMINAR_CANCEL_TEXT: mentions re-registration instruction', () => {
  assert.ok(SEMINAR_CANCEL_TEXT.includes('我要報名研討會'));
});
test('SEMINAR_CANCEL_TEXT: no emoji', () => {
  const EMOJI_RE = /[\u{1F300}-\u{1FFFF}]/u;
  assert.ok(!EMOJI_RE.test(SEMINAR_CANCEL_TEXT));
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
