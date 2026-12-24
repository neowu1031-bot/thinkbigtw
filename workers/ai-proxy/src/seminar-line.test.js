/**
 * seminar-line.test.js — LINE 研討會報名流程單元測試
 * 執行：node workers/ai-proxy/src/seminar-line.test.js
 * 客人姓名、文字不進日誌（C1）
 *
 * 固定時間點（台灣 UTC+8）：
 *   12/24 15:00  = 2026-12-24T07:00:00Z  (一般日，系列首場前)
 *   12/30 19:55  = 2026-12-30T11:55:00Z  (場次日，開播前 5 分)
 *   12/30 20:05  = 2026-12-30T12:05:00Z  (播出中)
 *   12/30 21:59  = 2026-12-30T13:59:00Z  (播出中)
 *   12/30 22:01  = 2026-12-30T14:01:00Z  (場次剛結束)
 *   1/6  19:55   = 2027-01-06T11:55:00Z  (第二場開播前)
 *   1/6  20:05   = 2027-01-06T12:05:00Z  (第二場播出中)
 *   2/24 20:05   = 2027-02-24T12:05:00Z  (最後一場播出中)
 *   2/24 22:01   = 2027-02-24T14:01:00Z  (最後一場剛結束)
 *   2/25 10:00   = 2027-02-25T02:00:00Z  (系列播完)
 */

import { test } from 'node:test';
import assert from 'node:assert/strict';

import {
  isSeminarIntent,
  isSeminarSignupConfirm,
  isSeminarLinkRequest,
  isSeminarCancelRequest,
  normForSeminar,
  getLiveSession,
  nextSeminarSession,
  prevSeminarSession,
  allSeminarSessions,
  seminarSessionLabel,
  seminarRegistrationUrl,
  seminarExpireAt,
  seminarRegKey,
  seminarYtKey,
  getSeminarRegCount,
  getSeminarLiveText,
  getSeminarIntroText,
  getSeminarSignupText,
  getSeminarLinkReply,
  SEMINAR_FIRST,
  SEMINAR_LAST,
  SEMINAR_TITLE,
  SEMINAR_LIVE_FALLBACK_URL,
  SEMINAR_CANCEL_TEXT,
  seminarQuickReplyItem,
  parseSeminarPostback,
  cleanSeminarLink,
  SEMINAR_NOTICE_TEXT,
  SEMINAR_WEEKDAY,
  SEMINAR_HOUR,
} from './line-webhook.js';

// ─── helpers ──────────────────────────────────
function ms(isoStr) { return new Date(isoStr).getTime(); }
function makeKv(map = new Map()) {
  return {
    get: async k => (map.has(k) ? map.get(k) : null),
    put: async (k, v) => { map.set(k, v); },
    delete: async k => { map.delete(k); },
    list: async ({ prefix, cursor } = {}) => {
      const all = [...map.keys()].filter(k => !prefix || k.startsWith(prefix)).map(k => ({ name: k }));
      const size = 3; const start = cursor ? +cursor : 0;
      const slice = all.slice(start, start + size);
      return { keys: slice, list_complete: start + slice.length >= all.length, cursor: start + slice.length < all.length ? String(start + size) : undefined };
    },
  };
}
const REPLAY_12_30 = 'https://youtube.com/live/replay1230';
const LIVE_1_6     = 'https://youtube.com/live/live0106';
const REPLAY_2_24  = 'https://youtube.com/live/replay0224';

// ── fixed time points ──────────────────────────
const T_1224_1500  = ms('2026-12-24T07:00:00Z');  // 12/24 15:00 TW
const T_1230_1955  = ms('2026-12-30T11:55:00Z');  // 12/30 19:55 TW
const T_1230_2005  = ms('2026-12-30T12:05:00Z');  // 12/30 20:05 TW
const T_1230_2159  = ms('2026-12-30T13:59:00Z');  // 12/30 21:59 TW
const T_1230_2201  = ms('2026-12-30T14:01:00Z');  // 12/30 22:01 TW
const T_0106_1955  = ms('2027-01-06T11:55:00Z');  // 1/6  19:55 TW
const T_0106_2005  = ms('2027-01-06T12:05:00Z');  // 1/6  20:05 TW
const T_0224_2005  = ms('2027-02-24T12:05:00Z');  // 2/24 20:05 TW
const T_0224_2201  = ms('2027-02-24T14:01:00Z');  // 2/24 22:01 TW
const T_0225_1000  = ms('2027-02-25T02:00:00Z');  // 2/25 10:00 TW

// ──────────────────────────────────────────────
// normForSeminar
// ──────────────────────────────────────────────
test('normForSeminar: fullwidth→halfwidth', () => { assert.equal(normForSeminar('研討會！'), '研討會'); });
test('normForSeminar: strip whitespace', () => { assert.equal(normForSeminar('  研討會  '), '研討會'); });
test('normForSeminar: strip trailing punctuation', () => { assert.equal(normForSeminar('我要報名研討會。'), '我要報名研討會'); });
test('normForSeminar: lowercase', () => { assert.equal(normForSeminar('ABC'), 'abc'); });

// ──────────────────────────────────────────────
// isSeminarIntent
// ──────────────────────────────────────────────
test('isSeminarIntent: 研討會', () => { assert.ok(isSeminarIntent('研討會')); });
test('isSeminarIntent: 免費研討會', () => { assert.ok(isSeminarIntent('免費研討會')); });
test('isSeminarIntent: 我要報名研討會', () => { assert.ok(isSeminarIntent('我要報名研討會')); });
test('isSeminarIntent: 我想報名研討會', () => { assert.ok(isSeminarIntent('我想報名研討會')); });
test('isSeminarIntent: 報名研討會', () => { assert.ok(isSeminarIntent('報名研討會')); });
test('isSeminarIntent: fullwidth 研討會', () => { assert.ok(isSeminarIntent('研討會')); });
test('isSeminarIntent: 我要報名 alone NOT matched', () => { assert.ok(!isSeminarIntent('我要報名')); });
test('isSeminarIntent: long sentence not triggered', () => { assert.ok(!isSeminarIntent('請問你們的研討會跟其他課程有什麼不同？')); });
test('isSeminarIntent: empty string', () => { assert.ok(!isSeminarIntent('')); });

// ──────────────────────────────────────────────
// isSeminarSignupConfirm / isSeminarLinkRequest / isSeminarCancelRequest
// ──────────────────────────────────────────────
test('isSeminarSignupConfirm: 我要報名', () => { assert.ok(isSeminarSignupConfirm('我要報名')); });
test('isSeminarSignupConfirm: 我要報名研討會 NOT matched', () => { assert.ok(!isSeminarSignupConfirm('我要報名研討會')); });
test('isSeminarLinkRequest: 研討會連結', () => { assert.ok(isSeminarLinkRequest('研討會連結')); });
test('isSeminarLinkRequest: 研討會 alone NOT matched', () => { assert.ok(!isSeminarLinkRequest('研討會')); });
test('isSeminarCancelRequest: 取消報名', () => { assert.ok(isSeminarCancelRequest('取消報名')); });
test('isSeminarCancelRequest: 取消研討會報名', () => { assert.ok(isSeminarCancelRequest('取消研討會報名')); });
test('isSeminarCancelRequest: 不要報名了', () => { assert.ok(isSeminarCancelRequest('不要報名了')); });

// ──────────────────────────────────────────────
// getLiveSession — fixed time points
// ──────────────────────────────────────────────
test('getLiveSession: 12/24 15:00 → null (non-Wednesday)', () => { assert.equal(getLiveSession(T_1224_1500), null); });
test('getLiveSession: 12/30 19:55 → null (before 20:00)', () => { assert.equal(getLiveSession(T_1230_1955), null); });
test('getLiveSession: 12/30 20:05 → 20261230', () => { assert.equal(getLiveSession(T_1230_2005), '20261230'); });
test('getLiveSession: 12/30 21:59 → 20261230', () => { assert.equal(getLiveSession(T_1230_2159), '20261230'); });
test('getLiveSession: 12/30 22:01 → null (after 22:00)', () => { assert.equal(getLiveSession(T_1230_2201), null); });
test('getLiveSession: 1/6 19:55 → null (before 20:00)', () => { assert.equal(getLiveSession(T_0106_1955), null); });
test('getLiveSession: 1/6 20:05 → 20270106', () => { assert.equal(getLiveSession(T_0106_2005), '20270106'); });
test('getLiveSession: 2/24 20:05 → 20270224 (last session live)', () => { assert.equal(getLiveSession(T_0224_2005), '20270224'); });
test('getLiveSession: 2/24 22:01 → null (after cutoff)', () => { assert.equal(getLiveSession(T_0224_2201), null); });
test('getLiveSession: 2/25 10:00 → null (non-Wednesday)', () => { assert.equal(getLiveSession(T_0225_1000), null); });

// ──────────────────────────────────────────────
// nextSeminarSession — fixed time points
// ──────────────────────────────────────────────
test('nextSeminarSession: 12/24 15:00 → 20261230', () => { assert.equal(nextSeminarSession(T_1224_1500), '20261230'); });
test('nextSeminarSession: 12/30 19:55 → 20261230 (before 20:00)', () => { assert.equal(nextSeminarSession(T_1230_1955), '20261230'); });
test('nextSeminarSession: 12/30 20:05 → 20270106 (after 20:00 advances to next)', () => { assert.equal(nextSeminarSession(T_1230_2005), '20270106'); });
test('nextSeminarSession: 12/30 22:01 → 20270106', () => { assert.equal(nextSeminarSession(T_1230_2201), '20270106'); });
test('nextSeminarSession: 1/6 19:55 → 20270106', () => { assert.equal(nextSeminarSession(T_0106_1955), '20270106'); });
test('nextSeminarSession: 1/6 20:05 → 20270113', () => { assert.equal(nextSeminarSession(T_0106_2005), '20270113'); });
test('nextSeminarSession: 2/24 20:05 → empty (series ends after last)', () => { assert.equal(nextSeminarSession(T_0224_2005), ''); });
test('nextSeminarSession: 2/24 22:01 → empty', () => { assert.equal(nextSeminarSession(T_0224_2201), ''); });
test('nextSeminarSession: 2/25 10:00 → empty', () => { assert.equal(nextSeminarSession(T_0225_1000), ''); });

// ──────────────────────────────────────────────
// prevSeminarSession
// ──────────────────────────────────────────────
test('prevSeminarSession: 20270106 → 20261230', () => { assert.equal(prevSeminarSession('20270106'), '20261230'); });
test('prevSeminarSession: 20261230 → empty (before FIRST)', () => { assert.equal(prevSeminarSession('20261230'), ''); });
test('prevSeminarSession: empty → SEMINAR_LAST', () => { assert.equal(prevSeminarSession(''), SEMINAR_LAST); });

// ──────────────────────────────────────────────
// seminarSessionLabel
// ──────────────────────────────────────────────
test('seminarSessionLabel: 20261230 → 12/30（週三）', () => { assert.equal(seminarSessionLabel('20261230'), '12/30（週三）'); });
test('seminarSessionLabel: 20270106 → 1/6（週三）', () => { assert.equal(seminarSessionLabel('20270106'), '1/6（週三）'); });
test('seminarSessionLabel: empty → empty', () => { assert.equal(seminarSessionLabel(''), ''); });

// ──────────────────────────────────────────────
// seminarExpireAt — TTL = session date + 90 days
// ──────────────────────────────────────────────
test('seminarExpireAt: 20261230 = session 12:00 UTC + 90 days', () => {
  const exp = seminarExpireAt('20261230');
  assert.equal(exp, Math.floor((Date.UTC(2026, 11, 30, 12, 0, 0) + 90 * 86400 * 1000) / 1000));
});

// ──────────────────────────────────────────────
// getSeminarLiveText
// ──────────────────────────────────────────────
test('getSeminarLiveText: with link', () => {
  const t = getSeminarLiveText('20261230', 'https://yt.com/live/abc');
  assert.ok(t.includes('正在播出'), `got: ${t}`);
  assert.ok(t.includes('https://yt.com/live/abc'), `got: ${t}`);
});
test('getSeminarLiveText: no link → fallback URL', () => {
  const t = getSeminarLiveText('20261230', null);
  assert.ok(t.includes('正在播出'), `got: ${t}`);
  assert.ok(t.includes(SEMINAR_LIVE_FALLBACK_URL), `got: ${t}`);
  assert.ok(!t.includes('youtube.com'), `got: ${t}`);
});
test('getSeminarLiveText: no emoji', () => {
  const EMOJI_RE = /[\u{1F300}-\u{1FFFF}]/u;
  assert.ok(!EMOJI_RE.test(getSeminarLiveText('20261230', null)));
});

// ──────────────────────────────────────────────
// getSeminarIntroText
// ──────────────────────────────────────────────
test('getSeminarIntroText: 12/24 15:00 → contains 12/30（週三）', () => {
  const t = getSeminarIntroText(T_1224_1500);
  assert.ok(t && t.includes('12/30（週三）'), `got: ${t}`);
});
test('getSeminarIntroText: 12/30 20:05 (live) → null', () => {
  assert.equal(getSeminarIntroText(T_1230_2005), null);
});
test('getSeminarIntroText: 2/25 (series ended) → empty string', () => {
  assert.equal(getSeminarIntroText(T_0225_1000), '');
});
test('getSeminarIntroText: contains 我要報名', () => {
  const t = getSeminarIntroText(T_1224_1500);
  assert.ok(t && t.includes('我要報名'), `got: ${t}`);
});
// LEX disclosure: 告知句在按鈕前（§1）
test('getSeminarIntroText: contains LEX disclosure — 大想成業', () => {
  const t = getSeminarIntroText(T_1224_1500);
  assert.ok(t && t.includes('大想成業有限公司'), `got: ${t}`);
});
test('getSeminarIntroText: contains LEX disclosure — 90 天後刪除', () => {
  const t = getSeminarIntroText(T_1224_1500);
  assert.ok(t && t.includes('90 天後刪除'), `got: ${t}`);
});
test('getSeminarIntroText: contains privacy URL', () => {
  const t = getSeminarIntroText(T_1224_1500);
  assert.ok(t && t.includes('thinkbigtw.com/privacy'), `got: ${t}`);
});

// ──────────────────────────────────────────────
// getSeminarSignupText
// ──────────────────────────────────────────────
test('getSeminarSignupText: starts with 報名好了！', () => {
  assert.ok(getSeminarSignupText('20261230').startsWith('報名好了！'));
});
test('getSeminarSignupText: tells user to send 研討會連結 for link', () => {
  assert.ok(getSeminarSignupText('20261230').includes('研討會連結'));
});
test('getSeminarSignupText: 寫出報名到哪一場', () => {
  assert.ok(getSeminarSignupText('20270106').includes('1/6（週三）'));
});
test('getSeminarSignupText: mentions 取消報名', () => {
  assert.ok(getSeminarSignupText('20261230').includes('取消報名'));
});

// ──────────────────────────────────────────────
// getSeminarLinkReply — 11 fixed time points with exact text verification
// ──────────────────────────────────────────────

// 12/24 15:00 — 系列首場前，無重播
test('getSeminarLinkReply: 12/24 15:00, no link → 還沒開播 12/30', async () => {
  const t = await getSeminarLinkReply(makeKv(), T_1224_1500);
  assert.ok(t.includes('還沒開播'), `got: ${t}`);
  assert.ok(t.includes('12/30（週三）'), `got: ${t}`);
  assert.ok(!t.includes('重播'), `should not mention replay: ${t}`);
});

// 12/30 19:55 — 開播前 5 分，無連結設定
test('getSeminarLinkReply: 12/30 19:55, no KV link → 還沒開播 12/30', async () => {
  const t = await getSeminarLinkReply(makeKv(), T_1230_1955);
  assert.ok(t.includes('還沒開播'), `got: ${t}`);
  assert.ok(t.includes('12/30（週三）'), `got: ${t}`);
});

// 12/30 20:05 — 播出中，連結已設
test('getSeminarLinkReply: 12/30 20:05, link set → 正在播出 + link', async () => {
  const kv = makeKv(new Map([[seminarYtKey('20261230'), REPLAY_12_30]]));
  const t = await getSeminarLinkReply(kv, T_1230_2005);
  assert.ok(t.includes('正在播出'), `got: ${t}`);
  assert.ok(t.includes(REPLAY_12_30), `got: ${t}`);
});

// 12/30 20:05 — 播出中，連結未設
test('getSeminarLinkReply: 12/30 20:05, no KV link → 正在播出 + fallback URL', async () => {
  const t = await getSeminarLinkReply(makeKv(), T_1230_2005);
  assert.ok(t.includes('正在播出'), `got: ${t}`);
  assert.ok(t.includes(SEMINAR_LIVE_FALLBACK_URL), `got: ${t}`);
});

// 12/30 21:59 — 仍播出中
test('getSeminarLinkReply: 12/30 21:59 (still live) → 正在播出', async () => {
  const kv = makeKv(new Map([[seminarYtKey('20261230'), REPLAY_12_30]]));
  const t = await getSeminarLinkReply(kv, T_1230_2159);
  assert.ok(t.includes('正在播出'), `got: ${t}`);
});

// 12/30 22:01 — 場次剛結束，有重播
test('getSeminarLinkReply: 12/30 22:01, replay set → 重播 + 下一場 1/6', async () => {
  const kv = makeKv(new Map([[seminarYtKey('20261230'), REPLAY_12_30]]));
  const t = await getSeminarLinkReply(kv, T_1230_2201);
  assert.ok(t.includes('重播'), `got: ${t}`);
  assert.ok(t.includes(REPLAY_12_30), `got: ${t}`);
  assert.ok(t.includes('1/6（週三）'), `got: ${t}`);
  assert.ok(!t.includes('正在播出'), `should not say live: ${t}`);
});

// 12/30 22:01 — 場次剛結束，無重播
test('getSeminarLinkReply: 12/30 22:01, no replay → 還沒開播 1/6', async () => {
  const t = await getSeminarLinkReply(makeKv(), T_1230_2201);
  assert.ok(t.includes('還沒開播'), `got: ${t}`);
  assert.ok(t.includes('1/6（週三）'), `got: ${t}`);
});

// 1/6 19:55 — 第二場開播前，連結未設，有重播
test('getSeminarLinkReply: 1/6 19:55, no link, prev replay → 還沒開播 1/6 + 重播', async () => {
  const kv = makeKv(new Map([[seminarYtKey('20261230'), REPLAY_12_30]]));
  const t = await getSeminarLinkReply(kv, T_0106_1955);
  assert.ok(t.includes('還沒開播'), `got: ${t}`);
  assert.ok(t.includes('1/6（週三）'), `got: ${t}`);
  assert.ok(t.includes(REPLAY_12_30), `got: ${t}`);
});

// 1/6 19:55 — 第二場開播前，連結已設
test('getSeminarLinkReply: 1/6 19:55, 1/6 link set → 開播連結 1/6', async () => {
  const kv = makeKv(new Map([[seminarYtKey('20270106'), LIVE_1_6]]));
  const t = await getSeminarLinkReply(kv, T_0106_1955);
  assert.ok(t.includes(LIVE_1_6), `got: ${t}`);
  assert.ok(t.includes('1/6（週三）'), `got: ${t}`);
  assert.ok(!t.includes('還沒開播'), `should not say not opened: ${t}`);
  assert.ok(!t.includes('正在播出'), `should not say live: ${t}`);
});

// 1/6 20:05 — 第二場播出中，連結已設
test('getSeminarLinkReply: 1/6 20:05, link set → 正在播出 1/6', async () => {
  const kv = makeKv(new Map([[seminarYtKey('20270106'), LIVE_1_6]]));
  const t = await getSeminarLinkReply(kv, T_0106_2005);
  assert.ok(t.includes('正在播出'), `got: ${t}`);
  assert.ok(t.includes(LIVE_1_6), `got: ${t}`);
});

// 2/24 20:05 — 最後一場播出中
test('getSeminarLinkReply: 2/24 20:05 (last session live), link set', async () => {
  const kv = makeKv(new Map([[seminarYtKey('20270224'), REPLAY_2_24]]));
  const t = await getSeminarLinkReply(kv, T_0224_2005);
  assert.ok(t.includes('正在播出'), `got: ${t}`);
  assert.ok(t.includes(REPLAY_2_24), `got: ${t}`);
});

// 2/24 22:01 — 最後一場剛結束，有重播
test('getSeminarLinkReply: 2/24 22:01, series ended, replay → 重播 + 官網', async () => {
  const kv = makeKv(new Map([[seminarYtKey('20270224'), REPLAY_2_24]]));
  const t = await getSeminarLinkReply(kv, T_0224_2201);
  assert.ok(t.includes('系列研討會已播完'), `got: ${t}`);
  assert.ok(t.includes(REPLAY_2_24), `got: ${t}`);
  assert.ok(t.includes('thinkbigtw.com/seminar/'), `got: ${t}`);
});

// 2/25 10:00 — 系列播完，無重播
test('getSeminarLinkReply: 2/25, series ended, no replay', async () => {
  const t = await getSeminarLinkReply(makeKv(), T_0225_1000);
  assert.ok(t.includes('系列研討會已播完'), `got: ${t}`);
  assert.ok(t.includes('thinkbigtw.com/seminar/'), `got: ${t}`);
});

// null kv — no crash
test('getSeminarLinkReply: null kv → no crash', async () => {
  const t = await getSeminarLinkReply(null, T_1230_1955);
  assert.ok(typeof t === 'string' && t.length > 0, `got: ${t}`);
});

// ──────────────────────────────────────────────
// getSeminarRegCount — pagination
// ──────────────────────────────────────────────
test('getSeminarRegCount: counts 5 keys for session', async () => {
  const kv = makeKv(new Map([
    ['seminar:reg:20261230:a', '1'], ['seminar:reg:20261230:b', '1'],
    ['seminar:reg:20261230:c', '1'], ['seminar:reg:20261230:d', '1'],
    ['seminar:reg:20261230:e', '1'],
    ['seminar:reg:OTHER:z', '1'],  // different session, not counted
  ]));
  assert.equal(await getSeminarRegCount(kv, '20261230'), 5);
});
test('getSeminarRegCount: empty → 0', async () => {
  assert.equal(await getSeminarRegCount(makeKv(), '20261230'), 0);
});

// ──────────────────────────────────────────────
// SEMINAR_CANCEL_TEXT / SEMINAR_QUICK_REPLY_ITEM
// ──────────────────────────────────────────────
test('SEMINAR_CANCEL_TEXT: mentions re-registration', () => {
  assert.ok(SEMINAR_CANCEL_TEXT.includes('我要報名研討會'));
});
test('SEMINAR_CANCEL_TEXT: no emoji', () => {
  assert.ok(!/[\u{1F300}-\u{1FFFF}]/u.test(SEMINAR_CANCEL_TEXT));
});
test('seminarQuickReplyItem: postback 按鈕，資料綁場次', () => {
  const item = seminarQuickReplyItem('20261230');
  assert.equal(item.type, 'action');
  assert.equal(item.action.type, 'postback');
  assert.equal(item.action.label, '我要報名');
  assert.equal(item.action.displayText, '我要報名');
  assert.equal(item.action.data, 'seminar:signup:20261230');
  assert.equal(parseSeminarPostback(item.action.data), '20261230');
  assert.ok(item.action.data.length <= 300);
});
test('parseSeminarPostback: 格式不對一律 null', () => {
  for (const bad of [undefined, null, 1, '', 'seminar:signup:', 'seminar:signup:2026123', 'seminar:signup:202612300',
    'seminar:signup:20261230\n', ' seminar:signup:20261230', 'seminar:signup:2026123a', 'other:20261230', 'seminar:signup:20261230:x']) {
    assert.equal(parseSeminarPostback(bad), null, JSON.stringify(bad));
  }
});
test('cleanSeminarLink: 只收 https 的 YouTube 網址', () => {
  assert.equal(cleanSeminarLink('https://youtu.be/abc123\n'), 'https://youtu.be/abc123');
  assert.equal(cleanSeminarLink(' https://www.youtube.com/watch?v=abc123 '), 'https://www.youtube.com/watch?v=abc123');
  for (const bad of [null, '', 'youtu.be/abc', 'http://youtu.be/abc', 'https://youtube.com.evil.example/watch?v=1',
    'https://evil.example/?u=https://youtu.be/abc', 'https://user@youtu.be/abc', 'https://youtu.be:8443/abc',
    'javascript:alert(1)', 'https://youtu.be/abc 另一段字', 'https://youtu.be/' + 'a'.repeat(200)]) {
    assert.equal(cleanSeminarLink(bad), null, JSON.stringify(bad));
  }
});
test('SEMINAR_NOTICE_TEXT: 與 LEX 定稿一致（公司名、場次、編碼、用途只有統計報名人數、90 天、不報名也能看、權利連結）', () => {
  assert.ok(SEMINAR_NOTICE_TEXT.startsWith('按「我要報名」後，Think BIG（大想成業有限公司）會記下您的場次和編碼過的 LINE 識別碼，用來統計報名人數，場次結束 90 天後刪除。不報名也能看，開播時傳「研討會連結」就好。\n您的權利與完整說明：https://thinkbigtw.com/privacy'));
});

// ──────────────────────────────────────────────
// seminarRegKey / seminarYtKey / seminarRegistrationUrl
// ──────────────────────────────────────────────
test('seminarRegKey format', () => { assert.equal(seminarRegKey('20261230', 'abc'), 'seminar:reg:20261230:abc'); });
test('seminarYtKey format', () => { assert.equal(seminarYtKey('20261230'), 'seminar:youtube-link:20261230'); });
test('seminarRegistrationUrl: utm_campaign contains session ID', () => {
  assert.ok(seminarRegistrationUrl('20261230').includes('utm_campaign=seminar-20261230'));
});

// ──────────────────────────────────────────────
// allSeminarSessions — 枚舉全部場次
// ──────────────────────────────────────────────
test('allSeminarSessions: starts with SEMINAR_FIRST', () => {
  const all = allSeminarSessions();
  assert.equal(all[0], SEMINAR_FIRST);
});
test('allSeminarSessions: ends with SEMINAR_LAST', () => {
  const all = allSeminarSessions();
  assert.equal(all[all.length - 1], SEMINAR_LAST);
});
test('allSeminarSessions: all 7-day intervals', () => {
  const all = allSeminarSessions();
  for (let i = 1; i < all.length; i++) {
    const prev = new Date(all[i - 1].slice(0, 4) + '-' + all[i - 1].slice(4, 6) + '-' + all[i - 1].slice(6, 8));
    const cur  = new Date(all[i].slice(0, 4) + '-' + all[i].slice(4, 6) + '-' + all[i].slice(6, 8));
    assert.equal(cur - prev, 7 * 24 * 60 * 60 * 1000, `gap at index ${i}: ${all[i - 1]}→${all[i]}`);
  }
});

// ──────────────────────────────────────────────
// cancel handler: deletes ALL sessions (LEX §4 item 4)
// ──────────────────────────────────────────────
// ──────────────────────────────────────────────
// SSOT cross-check: line-webhook.js constants must match assets/seminar-schedule.js
// ──────────────────────────────────────────────
import { readFileSync } from 'node:fs';
const SCHED_SRC = readFileSync(new URL('../../../assets/seminar-schedule.js', import.meta.url), 'utf8');
function schedVar(name) {
  const m = new RegExp(`\\bvar ${name} = ('?)([0-9]+)\\1;`).exec(SCHED_SRC);
  assert.ok(m, `assets/seminar-schedule.js 找不到 var ${name}`);
  return m[1] ? m[2] : Number(m[2]);
}
const SCHED_FIRST = schedVar('FIRST');
const SCHED_LAST = schedVar('LAST');
const SCHED_WEEKDAY = schedVar('WEEKDAY');
const SCHED_HOUR = schedVar('HOUR');
test('SSOT: assets/seminar-schedule.js 仍是瀏覽器可直接載入的一般 script（沒有 export）', () => {
  assert.ok(!/^\s*export\s/m.test(SCHED_SRC));
  assert.ok(SCHED_SRC.includes('root.TBSeminar'));
});

test('SSOT: SEMINAR_FIRST matches assets/seminar-schedule.js', () => {
  assert.equal(SEMINAR_FIRST, SCHED_FIRST, 'SEMINAR_FIRST mismatch — update line-webhook.js or assets/seminar-schedule.js');
});
test('SSOT: SEMINAR_LAST matches assets/seminar-schedule.js', () => {
  assert.equal(SEMINAR_LAST, SCHED_LAST, 'SEMINAR_LAST mismatch — update line-webhook.js or assets/seminar-schedule.js');
});
test('SSOT: SEMINAR_WEEKDAY matches assets/seminar-schedule.js', () => {
  assert.equal(SEMINAR_WEEKDAY, SCHED_WEEKDAY,
    'SEMINAR_WEEKDAY mismatch — update line-webhook.js or assets/seminar-schedule.js');
});
test('SSOT: SEMINAR_HOUR matches assets/seminar-schedule.js', () => {
  assert.equal(SEMINAR_HOUR, SCHED_HOUR,
    'SEMINAR_HOUR mismatch — update line-webhook.js or assets/seminar-schedule.js');
});
