/* Newspaper layer behaviour: masthead date/issue, menus, "moving photos".
   A page that loads only this file still gets the full masthead and styles. */
(function () {
  'use strict';
  if (window.__npLoaded) return;
  window.__npLoaded = true;
  var doc = document, root = doc.documentElement;
  var en = (root.lang || '').toLowerCase().indexOf('en') === 0;

  /* Parts with their own layout: site frame, dialogs, application demos. */
  var OUT = '.np-masthead,#tb-nav,#tb-footer,dialog,#tb-ai-dialog,.erp-wrap,.phone';

  function mount() {
    if (!doc.querySelector('link[href*="/assets/newspaper"]')) {
      var l = doc.createElement('link');
      l.rel = 'stylesheet'; l.href = '/assets/newspaper.css';
      doc.head.appendChild(l);
    }
    if (doc.querySelector('.np-masthead')) return;
    /*NP_FALLBACK*/
    var old = doc.getElementById('tb-nav');
    if (old) old.remove();
    var box = doc.createElement('div');
    box.innerHTML = en ? EN_HTML : ZH_HTML;
    while (box.lastChild) doc.body.insertBefore(box.lastChild, doc.body.firstChild);
  }

  /* Volume = years since 2025, issue = day of the year, both in Taipei time. */
  function dateline() {
    var p = {}, now = new Date();
    new Intl.DateTimeFormat('en-US', { timeZone: 'Asia/Taipei', year: 'numeric', month: 'numeric', day: 'numeric' })
      .formatToParts(now).forEach(function (x) { p[x.type] = Number(x.value); });
    var long = new Intl.DateTimeFormat('en-US', { timeZone: 'Asia/Taipei', year: 'numeric', month: 'long', day: 'numeric' }).format(now);
    var day = Math.round((Date.UTC(p.year, p.month - 1, p.day) - Date.UTC(p.year, 0, 0)) / 864e5);
    var roman = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'][p.year - 2026] || String(p.year - 2025);
    doc.querySelectorAll('.np-date').forEach(function (e) {
      e.textContent = long;
      var i = doc.createElement('i'); /* second calendar, dropped on narrow screens */
      i.textContent = en ? ' \u00b7 Taipei' : ' \u00b7 民國 ' + (p.year - 1911) + ' 年 ' + p.month + ' 月 ' + p.day + ' 日';
      e.appendChild(i);
    });
    doc.querySelectorAll('.np-issue').forEach(function (e) {
      e.textContent = 'Vol. ' + roman + ' \u00b7 No. ' + ('00' + day).slice(-3);
    });
  }

  function menus() {
    var nav = doc.getElementById('tb-nav');
    if (!nav) return;
    var all = nav.querySelectorAll('details');
    function close(except) { all.forEach(function (d) { if (d !== except) d.open = false; }); }
    doc.addEventListener('click', function (e) {
      var inside = e.target.closest && e.target.closest('#tb-nav details');
      close(e.target.closest && e.target.closest('a') ? null : inside);
    });
    doc.addEventListener('keydown', function (e) {
      if (e.key !== 'Escape') return;
      all.forEach(function (d) { if (d.open) { d.open = false; d.querySelector('summary').focus(); } });
    });
    var plate = doc.querySelector('.np-masthead-title');
    if (plate && 'IntersectionObserver' in window) new IntersectionObserver(function (e) {
      root.classList.toggle('np-plate', e[0].isIntersecting);
    }).observe(plate);
  }

  /* Muted looping clips behave like photographs that move: they play only while
     on screen, can be paused, and stay still when reduced motion is requested. */
  function movingPhotos() {
    var still = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
    doc.querySelectorAll(':is(main, article) video[loop][muted]:not([controls]):not(#fig1-video):not(.home-video)').forEach(function (v) {
      var stopped = still;
      v.muted = true;
      if (still) { v.removeAttribute('autoplay'); v.pause(); }
      var b = doc.createElement('button');
      b.type = 'button'; b.className = 'np-photo-toggle';
      function label() { b.textContent = stopped ? (en ? 'Play' : '播放') : (en ? 'Pause' : '暫停'); }
      function play() { var r = v.play(); if (r && r.catch) r.catch(function () {}); }
      label();
      b.addEventListener('click', function () { stopped = !stopped; if (stopped) v.pause(); else play(); label(); });
      if (!v.parentNode.querySelector('button') && !v.closest('figure,section,div').querySelector('[data-video-toggle]')) {
        v.parentNode.classList.add('np-photo'); v.parentNode.appendChild(b);
      }
      if ('IntersectionObserver' in window) new IntersectionObserver(function (e) {
        if (e[0].isIntersecting && !stopped) play(); else v.pause();
      }, { threshold: .25 }).observe(v);
    });
  }

  /* Three or more columns do not fit a phone: label each cell so CSS can stack rows. */
  function stackTables() {
    doc.querySelectorAll('body table').forEach(function (t) {
      if (t.closest(OUT) || t.querySelector('[rowspan],[colspan]') || !t.rows.length) return;
      var head = t.rows[0], names = [].map.call(head.cells, function (c) { return c.textContent.trim(); });
      if (names.length < 3 || head.querySelector('td')) return;
      if (!t.tHead) head.classList.add('np-headrow');
      [].slice.call(t.rows, 1).forEach(function (r) {
        [].forEach.call(r.cells, function (c, i) { if (i && names[i]) c.setAttribute('data-np-th', names[i]); });
      });
      t.classList.add('np-stack');
    });
  }

  /* Break Chinese headings at punctuation, unless one phrase is wider than the column. */
  function phrases() {
    var pen = doc.createElement('canvas').getContext('2d');
    var heads = [].filter.call(doc.querySelectorAll('body :is(h1,h2,h3,.q,.issue-title)'), function (h) {
      return /[\u4e00-\u9fff]/.test(h.textContent) && !h.closest(OUT);
    });
    var plan = heads.map(function (h) {
      var s = getComputedStyle(h);
      pen.font = s.fontWeight + ' ' + s.fontSize + ' ' + s.fontFamily;
      var room = h.clientWidth - parseFloat(s.paddingLeft) - parseFloat(s.paddingRight);
      function wide(x) { return pen.measureText(x.trim()).width * 1.03 > room; }
      /* A lone "AI" on the first line reads worse than a break inside the phrase. */
      if (h.innerText.split(/(?<=[\uff0c\u3002\u3001\uff1b\uff1a\uff1f\uff01\u2014\uff5c])/).some(function (x) {
        return wide(x) && x.trim().split(/\s/)[0].length < 4;
      })) return false;
      return room > 0 && h.innerText.split(/(?<=[\uff0c\u3002\u3001\uff1b\uff1a\uff1f\uff01\u2014\uff5c\s])/).every(function (x) {
        return !wide(x);
      });
    });
    heads.forEach(function (h, i) { h.classList.toggle('np-keep', plan[i]); });
    /* Keep a short Latin word such as "AI" with the phrase it opens. */
    heads.forEach(function (h, i) {
      var tie = h.querySelector(':scope > .np-tie');
      if (!tie && plan[i] && h.childNodes.length === 1 && h.firstChild.nodeType === 3) {
        var m = /[\uff0c\u3002\uff1b\uff1a\uff1f\uff01]([A-Za-z]{1,3} [^\s\uff0c\u3002\uff1b\uff1a\uff1f\uff01]+)/.exec(h.firstChild.data);
        if (m) {
          var rest = h.firstChild.splitText(m.index + 1);
          rest.splitText(m[1].length);
          tie = doc.createElement('span');
          tie.className = 'np-tie';
          h.insertBefore(tie, rest);
          tie.appendChild(rest);
        }
      }
      if (tie) {
        var s = getComputedStyle(h);
        pen.font = s.fontWeight + ' ' + s.fontSize + ' ' + s.fontFamily;
        tie.style.whiteSpace = plan[i] && pen.measureText(tie.textContent).width * 1.03 <= h.clientWidth ? 'nowrap' : '';
      }
    });
  }

  function init() {
    mount(); dateline(); menus(); movingPhotos(); stackTables();
    if (doc.querySelector('link[href*="/assets/newspaper-chrome.css"]')) return;
    phrases();
    var width = innerWidth, timer;
    if (doc.fonts && doc.fonts.ready) doc.fonts.ready.then(phrases);
    addEventListener('resize', function () {
      if (innerWidth === width) return;
      width = innerWidth; clearTimeout(timer); timer = setTimeout(phrases, 60);
    });
  }
  if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', init); else init();
})();
