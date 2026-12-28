/**
 * seminar-skip.test.js — 場次一致：LINE 和官網要算出同一場；2026-12-28 起 9 場都播，含 2027/2/10。
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { nextSeminarSession, prevSeminarSession, getLiveSession, getSeminarLinkReply, SEMINAR_SKIP } from './line-webhook.js';

const at = s => new Date(s + '+08:00').getTime();
// 官網用的同一份場次檔，直接載進來對照
const site = {};
new Function('window', 'globalThis', readFileSync(new URL('../../../assets/seminar-schedule.js', import.meta.url), 'utf8'))(site, site);

test('停播清單和官網場次檔相同', () => {
  assert.deepEqual([...SEMINAR_SKIP].sort(), [...site.TBSeminar.skip].sort());
});

test('每個小時的下一場，LINE 和官網算的一樣（2026/12/20 到 2027/3/5）', () => {
  for (let t = at('2026-12-20T00:30:00'); t < at('2027-03-05T00:00:00'); t += 3600 * 1000) {
    assert.equal(nextSeminarSession(t), site.TBSeminar.next(new Date(t)), new Date(t).toISOString());
  }
});

test('12/30、1/6 等正常場次不受影響', () => {
  assert.equal(nextSeminarSession(at('2026-12-24T12:00:00')), '20261230');
  assert.equal(nextSeminarSession(at('2026-12-30T19:59:00')), '20261230');
  assert.equal(getLiveSession(at('2026-12-30T20:30:00')), '20261230');
  assert.equal(nextSeminarSession(at('2026-12-30T20:00:00')), '20270106');
  assert.equal(getLiveSession(at('2027-01-06T21:59:00')), '20270106');
  assert.equal(prevSeminarSession('20270106'), '20261230');
  assert.equal(nextSeminarSession(at('2027-01-27T21:00:00')), '20270203');
});

test('2/10 照常：可報名、播出中、往前往後都接得上', async () => {
  assert.equal(nextSeminarSession(at('2027-02-03T20:00:00')), '20270210');
  assert.equal(nextSeminarSession(at('2027-02-10T19:59:00')), '20270210');
  assert.equal(nextSeminarSession(at('2027-02-10T20:00:00')), '20270217');
  assert.equal(getLiveSession(at('2027-02-10T20:30:00')), '20270210');
  assert.equal(prevSeminarSession('20270217'), '20270210');
  assert.equal(prevSeminarSession('20270210'), '20270203');
  const kv = { get: async k => (k.endsWith('20270210') ? 'https://www.youtube.com/watch?v=live0210' : null) };
  assert.match(await getSeminarLinkReply(kv, at('2027-02-10T20:30:00')), /live0210/);
});

test('從第一場到最後一場共 9 場', () => {
  const seen = new Set();
  for (let t = at('2026-12-28T12:00:00'); t < at('2027-03-05T00:00:00'); t += 86400000) seen.add(nextSeminarSession(t));
  assert.equal([...seen].filter(Boolean).length, 9);
});
