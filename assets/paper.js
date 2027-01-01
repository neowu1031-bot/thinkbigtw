// Legacy editions use native fragment navigation. Keep their original section IDs.
(() => {
  const main = document.querySelector('main');
  if (!main) return;
  const nav = main.querySelector('#tb-nav');
  if (nav) main.before(nav);
  const menu = document.querySelector('#tb-nav');
  if (!menu) return;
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
 layout.href='/assets/night.css?v=20270101b';
 document.head.append(layout);
 const nav=document.getElementById('tb-nav');
 if(nav)nav.className='night-nav';
}

if(document.querySelector('main')){
 document.body.classList.add('night');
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
