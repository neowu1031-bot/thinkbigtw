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
    var box = doc.createElement('div');
    box.innerHTML = en ? EN_HTML : ZH_HTML;
    if (old && old.closest('main .edition')) {
      // Keep the article's language switch and merge the shared menu in place.
      var menu = old.querySelector('.tb-menu .tb-links');
      if (menu) {
        var seen = new Set(Array.from(menu.querySelectorAll('a'), function (a) {
          return a.getAttribute('href');
        }));
        [old, box].forEach(function (source) {
          source.querySelectorAll('#tb-nav a[href], .tb-links a[href]').forEach(function (a) {
            var href = a.getAttribute('href');
            if (seen.has(href) || a.classList.contains('tb-logo')) return;
            menu.appendChild(a.cloneNode(true));
            seen.add(href);
          });
        });
      }
      return;
    }
    if (old) old.remove();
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

  /* Three or more columns do not fit a phone: label each cell so CSS can stack rows.
     Merged cells are followed column by column; a row that continues a merged first
     cell stays inside that group. */
  function stackTables() {
    doc.querySelectorAll('body table').forEach(function (t) {
      if (t.closest(OUT) || !t.rows.length) return;
      var head = t.rows[0], names = [].map.call(head.cells, function (c) { return c.textContent.trim(); });
      if (names.length < 3 || head.querySelector('td,[rowspan],[colspan]')) return;
      if (!t.tHead) head.classList.add('np-headrow');
      var held = []; /* rows still covered by a merged cell, per column */
      [].slice.call(t.rows, 1).forEach(function (r) {
        var col = 0, go = held[0] > 0;
        function skip() { while (held[col] > 0) { held[col] -= 1; col += 1; } }
        [].forEach.call(r.cells, function (c) {
          skip();
          if (col && names[col] && c.colSpan === 1) c.setAttribute('data-np-th', names[col]);
          for (var k = 0; k < c.colSpan; k += 1) { held[col] = c.rowSpan - 1; col += 1; }
        });
        skip();
        r.classList.toggle('np-cont', go);
      });
      t.classList.add('np-stack');
    });
  }

  /* Word boundaries for phrases that are wider than the column. Particles stay with
     the word before them, short modifiers with the word after them. */
  var words = window.Intl && Intl.Segmenter ? new Intl.Segmenter('zh-Hant', { granularity: 'word' }) : null;
  var PHRASE = /(?<=[\uff0c\u3002\u3001\uff1b\uff1a\uff1f\uff01\u2014\uff5c\s])/;
  function cuts(text) {
    var out = [], prev = '';
    Array.from(words.segment(text)).forEach(function (w) {
      var x = w.segment;
      if (prev && !/^[\s的了嗎呢吧啊們後前上中下裡內外時等者性化度率式法型類版用得著過到出起來去\u3001-\u3003\u3009\u300b\u300d\u300f\u3011\uff01\uff09\uff0c\uff1a\uff1b\uff1f\u2014\u2026]/.test(x) &&
          !/[\s\u3008\u300a\u300c\u300e\u3010\uff08\u2014]$/.test(prev) &&
          !/^[不未無非可再最更很要會能都也就先該還各每這那哪怎一二兩三四五六七八九十幾第別把被讓給跟和與或在從向對用有是做叫誰]$/.test(prev)) out.push(w.index);
      prev = x;
    });
    return out;
  }
  /* Kept on one line: product names, numbers with their counters, short quotes, set terms. */
  var TIE = /「[^」]{1,6}」|地端版|地端(?! )|雲端版|第二語言|數學啟蒙|差在哪|(?:雲端 |地端 )?(?:[用讓把被和跟在前的] ?){0,2}[A-Za-z][\w.+-]*(?: [A-Za-z][\w.+-]*| \d+)*(?: [嗎的])?|\d+ [\u4e00-\u9fff]{1,2}/g;
  function cutWords(h, wide, split) {
    var walk = doc.createTreeWalker(h, 4), list = [], n;
    while ((n = walk.nextNode())) list.push(n);
    list.forEach(function (node) {
      var text = node.data, base = 0, stops = [], ties = [], box = doc.createDocumentFragment(), at = 0;
      text.split(PHRASE).forEach(function (x) {
        if (split && (h.children.length || wide(x))) cuts(x).forEach(function (i) { stops.push(base + i); });
        base += x.length;
      });
      text.replace(TIE, function (m) { if (!wide(m)) ties.push([arguments[arguments.length - 2], m.length]); return m; });
      function add(end) {
        stops.forEach(function (i) {
          if (i <= at || i >= end) return;
          box.append(text.slice(at, i), mark('wbr'));
          at = i;
        });
        box.append(text.slice(at, end));
        at = end;
      }
      function mark(tag) { var e = doc.createElement(tag); e.className = 'np-w'; return e; }
      ties.forEach(function (t) {
        add(t[0]);
        if (stops.indexOf(t[0]) > -1) box.append(mark('wbr'));
        var e = mark('np-w'); /* own tag: page styles for heading spans must not apply */
        e.style.whiteSpace = 'nowrap';
        e.textContent = text.substr(t[0], t[1]);
        box.append(e);
        at = t[0] + t[1];
        if (stops.indexOf(at) > -1) box.append(mark('wbr'));
      });
      add(text.length);
      node.replaceWith(box);
    });
  }

  /* Break Chinese headings at punctuation, unless one phrase is wider than the column. */
  function phrases() {
    var pen = doc.createElement('canvas').getContext('2d');
    var heads = [].filter.call(doc.querySelectorAll('body :is(h1,h2,h3,.q,.issue-title)'), function (h) {
      return /[\u4e00-\u9fff]/.test(h.textContent) && !h.closest(OUT);
    });
    heads.forEach(function (h) {
      var old = h.querySelectorAll('.np-w');
      if (old.length) { old.forEach(function (w) { w.replaceWith.apply(w, w.childNodes); }); h.normalize(); }
    });
    var narrow = [];
    var plan = heads.map(function (h, i) {
      var s = getComputedStyle(h);
      pen.font = s.fontWeight + ' ' + s.fontSize + ' ' + s.fontFamily;
      var room = h.clientWidth - parseFloat(s.paddingLeft) - parseFloat(s.paddingRight);
      function wide(x) { return pen.measureText(x.trim()).width * 1.03 > room; }
      narrow[i] = wide;
      /* A lone "AI" on the first line reads worse than a break inside the phrase. */
      if (h.innerText.split(/(?<=[\uff0c\u3002\u3001\uff1b\uff1a\uff1f\uff01\u2014\uff5c])/).some(function (x) {
        return wide(x) && x.trim().split(/\s/)[0].length < 4;
      })) return false;
      return room > 0 && h.innerText.split(/(?<=[\uff0c\u3002\u3001\uff1b\uff1a\uff1f\uff01\u2014\uff5c\s])/).every(function (x) {
        return !wide(x);
      });
    });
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
    heads.forEach(function (h, i) {
      var on = words && h.clientWidth > 0;
      if (on) {
        var s = getComputedStyle(h);
        pen.font = s.fontWeight + ' ' + s.fontSize + ' ' + s.fontFamily;
        cutWords(h, narrow[i], !plan[i]);
      }
      h.classList.toggle('np-keep', plan[i] || !!on);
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
