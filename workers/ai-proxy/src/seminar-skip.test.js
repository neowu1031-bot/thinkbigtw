/**
 * seminar-skip.test.js — 停播場次（2027/2/10）：LINE 和官網要算出同一場。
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

test('2/3 開播後到 2/17 開播前：下一場是 2/17，不開放報名 2/10', () => {
  for (const t of ['2027-02-03T20:00:00', '2027-02-07T10:00:00', '2027-02-10T19:00:00', '2027-02-10T20:30:00', '2027-02-17T19:59:00']) {
    assert.equal(nextSeminarSession(at(t)), '20270217', t);
  }
  assert.equal(nextSeminarSession(at('2027-02-17T20:00:00')), '20270224');
});

test('2/10 晚上不說「正在播出」；2/17 的上一場重播是 2/3', async () => {
  assert.equal(getLiveSession(at('2027-02-10T20:30:00')), null);
  assert.equal(getLiveSession(at('2027-02-03T20:30:00')), '20270203');
  assert.equal(getLiveSession(at('2027-02-17T20:30:00')), '20270217');
  assert.equal(prevSeminarSession('20270217'), '20270203');
  const kv = { get: async k => (k.endsWith('20270203') ? 'https://www.youtube.com/watch?v=replay0203' : null) };
  const reply = await getSeminarLinkReply(kv, at('2027-02-10T20:30:00'));
  assert.match(reply, /2\/17/);
  assert.doesNotMatch(reply, /2\/10|正在播出/);
});
