/* tb-intake-outbox.js — 官網表單「送出即存、失敗重試」共用小工具（FORGE 2026-12-22，給 SITE 接 /book/、/seminar/、全站彈窗）。
 *
 * 做什麼：
 *   1. 送出前先把這筆（含 crypto.randomUUID() 產生的 id）存進訪客自己瀏覽器的 localStorage（本機備份）。
 *   2. 送 /thinkbig-inquiry；網路錯、逾時、5xx 自動重試（1.2s、3s、8s 共 4 次）。
 *   3. 收到 {accepted:true} 才從備份刪掉。後端以 id 去重（RPC 回 duplicate 也算 accepted），重送不會變兩筆。
 *   4. 還沒送成功的（關分頁、斷網）下次開任何一頁時自動補送；超過 7 天或已試 12 次的丟掉。
 *   400／409（資料有誤、id 衝突）不重試、直接刪備份並回報給頁面顯示錯誤；429 保留備份、30 分鐘後再補送。
 * 用法：
 *   <script src="/assets/tb-intake-outbox.js" defer></script>
 *   TBIntake.submit(payload).then(function (r) { if (r.accepted) 顯示成功; else 顯示 r.message＋LINE 備援 });
 *   payload 格式同現在 /book/：{id, consent:true, contactMethod:'email', name, organization, need, scale, contact}
 * 隱私：備份只在訪客自己的瀏覽器，送成功就刪；不送到第三方。LEX 審隱私頁時請一併寫一句。
 */
(function () {
  'use strict';
  var ENDPOINT = 'https://moneyradar-ai-proxy.thinkbigtw.workers.dev/thinkbig-inquiry';
  var KEY = 'tb_intake_outbox_v1';
  var MAX_AGE = 7 * 24 * 3600 * 1000;
  var MAX_TRIES = 12;
  var DELAYS = [0, 1200, 3000, 8000];

  function load() {
    try { var v = JSON.parse(localStorage.getItem(KEY) || '[]'); return Array.isArray(v) ? v : []; } catch (e) { return []; }
  }
  function save(list) {
    try { localStorage.setItem(KEY, JSON.stringify(list.slice(-10))); } catch (e) { /* 無痕模式存不了就只靠即時重試 */ }
  }
  function upsert(item) {
    var list = load().filter(function (x) { return x.payload && x.payload.id !== item.payload.id; });
    list.push(item); save(list);
  }
  function drop(id) { save(load().filter(function (x) { return x.payload && x.payload.id !== id; })); }
  function sleep(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }

  async function postOnce(payload) {
    var ctl = new AbortController();
    var t = setTimeout(function () { ctl.abort(); }, 15000);
    try {
      var res = await fetch(ENDPOINT, { method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload), signal: ctl.signal, keepalive: true });
      clearTimeout(t);
      if (res.ok) {
        var j = await res.json().catch(function () { return {}; });
        return j && j.accepted ? { accepted: true } : { retry: true, code: 'not_accepted' };
      }
      if (res.status === 400 || res.status === 409 || res.status === 410) return { fatal: true, code: 'invalid_' + res.status };
      if (res.status === 429) return { later: true, code: 'rate_limited' };
      return { retry: true, code: 'server_' + res.status };
    } catch (e) {
      clearTimeout(t);
      return { retry: true, code: 'network' };
    }
  }

  async function deliver(item, delays) {
    var r = { retry: true, code: 'none' };
    for (var i = 0; i < delays.length; i++) {
      if (delays[i]) await sleep(delays[i]);
      item.tries = (item.tries || 0) + 1; item.last = Date.now(); upsert(item);
      r = await postOnce(item.payload);
      if (r.accepted) { drop(item.payload.id); return r; }
      if (r.fatal) { drop(item.payload.id); return r; }
      if (r.later) { item.notBefore = Date.now() + 30 * 60 * 1000; upsert(item); return r; }
    }
    return r;
  }

  function submit(payload) {
    if (!payload || !payload.id) return Promise.resolve({ accepted: false, message: '送出資料有誤' });
    var item = { payload: payload, savedAt: Date.now(), tries: 0 };
    upsert(item);
    return deliver(item, DELAYS).then(function (r) {
      if (r.accepted) return { accepted: true };
      if (r.code === 'invalid_410') return { accepted: false, message: '研討會改成隨時看，不用報名' };
      if (r.fatal) return { accepted: false, message: '送出資料有誤，請確認後重試' };
      if (r.later) return { accepted: false, queued: true, message: '送出次數較多，已先存在這台裝置，稍後會自動補送' };
      return { accepted: false, queued: true, message: '網路不穩，已先存在這台裝置，下次開啟本站會自動補送' };
    });
  }

  async function flush() {
    var now = Date.now();
    var list = load().filter(function (x) { return x.payload && now - (x.savedAt || 0) < MAX_AGE && (x.tries || 0) < MAX_TRIES; });
    save(list);
    for (var i = 0; i < list.length; i++) {
      if (list[i].notBefore && list[i].notBefore > now) continue;
      await deliver(list[i], [0]);
    }
  }

  window.TBIntake = { submit: submit, flush: flush, pending: function () { return load().length; } };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { setTimeout(flush, 1500); });
  else setTimeout(flush, 1500);
})();
