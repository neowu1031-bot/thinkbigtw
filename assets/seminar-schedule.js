/* 研討會場次唯一資料來源（官網首頁、/seminar/、/en/seminar/、nav.js 彈窗共用）。
   改場次只改這一檔，再跑 python3 scripts/check-seminar.py。
   日期要和寄信程式的場次設定一致：只有下面 first～last 的週三會真的寄觀看連結。 */
(function (root) {
  'use strict';
  var FIRST = '20261230';   /* 第一場 */
  var LAST = '20270224';    /* 最後一場 */
  var WEEKDAY = 3;          /* 0=日 … 3=三 */
  var HOUR = 20;            /* 台灣時間 20:00 開播 */
  var ZH = ['日', '一', '二', '三', '四', '五', '六'];
  var EN = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  var EN_MONTH = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

  /* 停播場次（YYYYMMDD，農曆年間等特殊週）：自動跳到下一場，報名表不出現停播日期。 */
  var SKIP = ['20270210'];

  /* 下一場 YYYYMMDD：當週三 20:00 前算當天，之後算下週；還沒開始回第一場，全部播完回 ''（停止報名）。 */
  function next(now) {
    var tpe = new Date((now || new Date()).getTime() + 8 * 3600 * 1000);
    var days = (WEEKDAY - tpe.getUTCDay() + 7) % 7;
    if (days === 0 && tpe.getUTCHours() >= HOUR) days = 7;
    var s = new Date(tpe.getTime() + days * 86400000).toISOString().slice(0, 10).replace(/-/g, '');
    if (s < FIRST) return FIRST;
    /* 跳過停播場次（最多檢查 10 週避免無窮迴圈） */
    for (var i = 0; i < 10 && SKIP.indexOf(s) >= 0; i++) {
      var d = new Date(Date.UTC(+s.slice(0, 4), +s.slice(4, 6) - 1, +s.slice(6, 8)));
      d.setUTCDate(d.getUTCDate() + 7);
      s = d.toISOString().slice(0, 10).replace(/-/g, '');
    }
    return s > LAST ? '' : s;
  }

  /* 場次文字：zh「2027/1/6（三）20:00」、en「Wed, Jan 6, 2027, 20:00 Taiwan time」 */
  function label(s, en) {
    if (!s) return '';
    var y = +s.slice(0, 4), m = +s.slice(4, 6), d = +s.slice(6, 8);
    var w = new Date(Date.UTC(y, m - 1, d)).getUTCDay();
    return en
      ? EN[w] + ', ' + EN_MONTH[m - 1] + ' ' + d + ', ' + y + ', ' + HOUR + ':00 Taiwan time'
      : y + '/' + m + '/' + d + '（' + ZH[w] + '）' + HOUR + ':00';
  }

  root.TBSeminar = { first: FIRST, last: LAST, skip: SKIP, next: next, label: label };

  /* 頁面上標 data-seminar-next 的元素填入下一場；沒有 JavaScript 時維持原本的「每週三 20:00」文字。 */
  function fill() {
    var en = (document.documentElement.getAttribute('lang') || '').toLowerCase().indexOf('en') === 0;
    var s = next();
    document.querySelectorAll('[data-seminar-next]').forEach(function (el) {
      el.textContent = s ? label(s, en) : (en ? 'Registration for this series has closed' : '本系列研討會報名已截止');
    });
    /* 只對某一場有效的內容（例如單場的外部報名連結），過了開播時間就收起來 */
    document.querySelectorAll('[data-seminar-until]').forEach(function (el) {
      if (new Date() >= new Date(el.getAttribute('data-seminar-until'))) el.hidden = true;
    });
    /* 停播提示：期間自動顯示（data-seminar-pause-notice）。
       顯示條件：now ≥ 2027-02-03 20:00 TPE 且 now < 2027-02-17 20:00 TPE */
    var pauseStart = new Date('2027-02-03T20:00:00+08:00');
    var pauseEnd   = new Date('2027-02-17T20:00:00+08:00');
    var now = new Date();
    document.querySelectorAll('[data-seminar-pause-notice]').forEach(function (el) {
      el.hidden = !(now >= pauseStart && now < pauseEnd);
    });
  }
  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', fill);
    else fill();
  }
})(typeof window !== 'undefined' ? window : globalThis);
