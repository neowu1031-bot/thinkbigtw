// Legacy editions use native fragment navigation. Keep their original section IDs.
(() => {
  const main = document.querySelector('main');
  if (!main) return;
  const nav = main.querySelector('#tb-nav');
  if (nav) main.before(nav);
  // The footer spans the page, not the reading column.
  const footer = main.querySelector('#tb-footer');
  if (footer) main.after(footer);
  const menu = document.querySelector('#tb-nav');
  if (!menu) return;
  const label = menu.querySelector('.np-more>summary');
  if (label && !label.children.length) label.textContent = { '更多': '選單', More: 'Menu' }[label.textContent.trim()] || label.textContent;
  // Same letter scramble as the home menu. It always settles on the original label.
  if (matchMedia('(hover:hover) and (prefers-reduced-motion:no-preference)').matches) {
    menu.querySelectorAll('.np-more>a').forEach(link => {
      if (link.children.length) return;
      const label = link.textContent, set = 'THINKBIG01<>/+#';
      let timer;
      link.setAttribute('aria-label', label);
      link.addEventListener('pointerenter', () => {
        const start = performance.now(), length = Math.max(300, Math.min(600, label.length * 60));
        clearInterval(timer);
        timer = setInterval(() => {
          const done = (performance.now() - start) / length;
          link.textContent = done < 1 ? [...label].map((c, i) => i < done * label.length ? c : set[Math.random() * set.length | 0]).join('') : label;
          if (done >= 1) clearInterval(timer);
        }, 30);
      });
    });
  }
  const close = () => menu.querySelectorAll('details[open]').forEach(d => d.open = false);
  document.addEventListener('click', event => {
    if (!menu.contains(event.target) || event.target.closest('a')) close();
  });
  menu.addEventListener('keydown', event => {
    if (event.key !== 'Escape') return;
    const active = menu.querySelector('details[open]');
    if (active) {
      close();
      active.querySelector('summary').focus();
    }
  });
})();

(() => {
  const video = document.getElementById('fig1-video');
  if (!video) return;
  const sound = document.getElementById('fig1-sound');
  const pause = document.getElementById('fig1-pause');
  const update = () => {
    sound.textContent = video.muted ? sound.dataset.on : sound.dataset.off;
    pause.textContent = video.paused ? pause.dataset.play : pause.dataset.pause;
  };
  sound.addEventListener('click', () => { video.muted = !video.muted; });
  pause.addEventListener('click', () => {
    if (video.paused) video.play().catch(update);
    else video.pause();
  });
  for (const event of ['play', 'pause', 'volumechange']) video.addEventListener(event, update);
  update();
})();

// Keep the 3D scene out of the shared reading layout.
if (document.querySelector('#apple-home .day')) import('/assets/home-apple.js?v=7').catch(() => {});

// Open the sections containing a linked heading or illustration.
function revealPaperAnchor() {
  const target = document.getElementById(location.hash.slice(1));
  if (!target?.closest('main.paper')) return;
  let parent = target.parentElement;
  while (parent) {
    if (parent.tagName === 'DETAILS') parent.open = true;
    parent = parent.parentElement;
  }
  target.scrollIntoView();
}
if (location.hash) revealPaperAnchor();
window.addEventListener('hashchange', revealPaperAnchor);
// Scheduled issues can arrive with the headline marked as a section title.
const headline = document.querySelector('main .sheet h2.headline');
if (headline && !document.querySelector('h1')) {
 const title = document.createElement('h1');
 for (const attr of headline.attributes) title.setAttribute(attr.name, attr.value);
 title.append(...headline.childNodes);
 headline.replaceWith(title);
}
// Old scheduled news issues still carry the original paper markup.
if (document.querySelector('main .sheet,main .issue-list') && !document.querySelector('.night-nav')) {
 document.body.classList.add('night');
 const layout=document.createElement('link');
 layout.rel='stylesheet';
 layout.href='/assets/night.css?v=20270102d';
 if (!document.querySelector('link[href*="assets/night.css"]')) document.head.append(layout);
 const nav=document.getElementById('tb-nav');
 if(nav)nav.className='night-nav';
}

// Keep quantities together without changing the text or form controls.
function formatReadingText(main) {
  for (const link of main.querySelectorAll('a[href^="http"]')) {
    if (/^https?:\/\//i.test(link.textContent.trim())) link.classList.add('url');
  }
  const blocks = 'h1,h2,h3,h4,p,li,td,th,dd,dt,summary';
  const preserve = 'address,pre,code,blockquote,form,button,script,style,svg,[class*="poem"],[contenteditable]';
  for (const br of main.querySelectorAll('br')) {
    if (!br.closest(blocks) || br.closest(preserve) || br.closest('p')?.querySelector('a[href^="tel:"]')) continue;
    const before = br.previousSibling?.textContent || '';
    const after = br.nextSibling?.textContent || '';
    // Outside headings, a break without punctuation separates two facts (address and email, price and renewal).
    if (!br.closest('h1,h2,h3,h4') && !/[。，、；：！？,.!?;:）)]\s*$/.test(before)) continue;
    br.replaceWith(/[a-z0-9]$/i.test(before) || /^[a-z0-9]/i.test(after) ? ' ' : '');
  }
  const units = /NT\$\s*\d[\d,]*(?:\s*起)?|\d[\d,.]*\s*(?:分鐘|小時|個月|工作天|天|週|年|月|日|組|人|次|頁|元|萬|件|份|個|%|GB|MB|TB|hours?|minutes?|days?|weeks?|months?|years?)(?![a-z])/gi;
  const walker = document.createTreeWalker(main, NodeFilter.SHOW_TEXT);
  const nodes = [];
  while (walker.nextNode()) {
    const node = walker.currentNode;
    if (node.parentElement.closest(blocks) && !node.parentElement.closest(preserve + ',.unit,.price-amount,.v-price')) nodes.push(node);
  }
  for (const node of nodes) {
    const matches = [...node.data.matchAll(units)];
    if (!matches.length) continue;
    const fragment = document.createDocumentFragment();
    let start = 0;
    for (const match of matches) {
      fragment.append(node.data.slice(start, match.index));
      const span = document.createElement('span');
      span.className = 'unit';
      span.textContent = match[0];
      fragment.append(span);
      start = match.index + match[0].length;
    }
    fragment.append(node.data.slice(start));
    node.replaceWith(fragment);
  }
}

if(document.querySelector('main')){
 document.body.classList.add('night');
 if (document.querySelector('link[href*="assets/night.css"]')) formatReadingText(document.querySelector('main'));
 if(!document.querySelector('script[src*="ask-ai.js"]')){
  const ai=document.createElement('script');
  ai.src='/ask-ai.js';
  document.head.append(ai);
 }
}

/* ── GA4 QA filter + custom events ──────────────────────────────────────── */
(function () {
  'use strict';
  /* 有載 nav.js 的頁面由它回報；沒有的由這裡回報，並設同一個旗標讓 ask-ai.js 不重複記 */
  if (window.__tbNavLoaded || document.querySelector('script[src*="/nav.js"]')) return;
  window.__tbNavLoaded = true;
  /* Disable GA4 for headless/QA sessions (set before config fires when possible;
     this late-binding version still suppresses events after page load). */
  var QA_PARAM = 'tb_qa';
  try {
    if (new URLSearchParams(location.search).has(QA_PARAM) || navigator.webdriver) {
      window['ga-disable-G-7V41XYLLP5'] = true;
    }
    if (new URLSearchParams(location.search).has(QA_PARAM)) {
      try { localStorage.setItem('tb_qa', '1'); } catch (_) {}
    }
    if (localStorage.getItem('tb_qa')) {
      window['ga-disable-G-7V41XYLLP5'] = true;
    }
  } catch (_) {}

  /* Custom event helper — safe to call before gtag is defined */
  function tbEvent(name, params) {
    if (typeof gtag === 'function') gtag('event', name, params || {});
  }

  /* Track outbound link clicks. LINE links report `click_line` (+ legacy `line_click`), WhatsApp `click_whatsapp` (+ legacy `whatsapp_click`), Telegram `click_telegram`;
     `cta` comes from the nearest data-cta attribute so each entry point can be compared. */
  document.addEventListener('click', function (e) {
    var a = e.target.closest('a[href]');
    if (!a || /click_line|click_whatsapp|click_telegram/.test(a.getAttribute('onclick') || '')) return;
    var href = a.href || '';
    if (href.indexOf('lin.ee') !== -1 || href.indexOf('line.me') !== -1) {
      var holder = a.closest('[data-cta]');
      var lp = { page_location: location.href, page_path: location.pathname, link_url: href, cta: holder ? holder.getAttribute('data-cta') : 'inline' };
      tbEvent('click_line', lp);
      tbEvent('line_click', lp); /* legacy name, kept so existing reports keep working */
    } else if (href.indexOf('wa.me/') !== -1 || href.indexOf('api.whatsapp.com') !== -1) {
      var h2 = a.closest('[data-cta]');
      var wp = { page_location: location.href, page_path: location.pathname, link_url: href, cta: h2 ? h2.getAttribute('data-cta') : 'inline' };
      tbEvent('click_whatsapp', wp);
      tbEvent('whatsapp_click', wp); /* legacy name */
    } else if (href.indexOf('t.me/') !== -1 || href.indexOf('telegram.me/') !== -1) {
      var h3 = a.closest('[data-cta]');
      tbEvent('click_telegram', { page_location: location.href, page_path: location.pathname, link_url: href, cta: h3 ? h3.getAttribute('data-cta') : 'inline' });
    } else if (href.indexOf('shopee.tw') !== -1) {
      var h4 = a.closest('[data-cta]');
      tbEvent('shopee_click', { page_location: location.pathname, link_url: href, cta: h4 ? h4.getAttribute('data-cta') : 'inline' });
    }
  }, true);
})();
