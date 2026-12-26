/* Static HTML owns the navigation and footer. JavaScript adds current-page and
   keyboard behavior. Legacy microsites keep their original application layout. */
(function () {
  'use strict';
  if (window.__tbNavLoaded) return;
  window.__tbNavLoaded = true;

  /* New pages that load nav.js but were built without the shared masthead
     (older drafts, scheduled articles) receive it here. Application pages keep
     their own layout. */
  if (!/^\/(bearsay|print|tbos|v2|meeting)\//.test(location.pathname) &&
      !document.querySelector('script[src*="/assets/newspaper.js"]')) {
    var np = document.createElement('script');
    np.src = '/assets/newspaper.js';
    document.head.appendChild(np);
  }

  /* ── Language toggle ─────────────────────────────────────────────────── */
  var LANG_KEY = 'tb_lang';

  /* Pages with a real English equivalent; all others fall back to /en/ */
  var EN_MAP = {
    '/': '/en/',
    '/contact/': '/en/contact/',
    '/pricing/': '/en/pricing/',
    '/portfolio/': '/portfolio/en/',
    '/portfolio/ai-agent/': '/portfolio/ai-agent/en/',
    '/portfolio/ai-agent/deck/': '/portfolio/ai-agent/deck/en/',
    '/portfolio/erp-demo/': '/portfolio/erp-demo/en/',
    '/library/': '/en/news/',
    '/library/news/': '/en/news/',
    '/library/news/lobster-hermes-abandonment-20261003/': '/en/news/lobster-hermes-abandonment-20261003/',
    '/library/news/local-llm-gpu-check-20261005/': '/en/news/local-llm-gpu-check-20261005/',
    '/services/ai-visibility/': '/en/services/seo-geo/',
    '/services/ai-agent-setup/': '/en/services/ai-agent-setup/',
    '/briefing/': '/en/briefing/',
    '/seminar/': '/en/seminar/'
  };

  function getEnDest(path) {
    return EN_MAP[path] || '/en/';
  }

  function rememberLang(lang) {
    try { localStorage.setItem(LANG_KEY, lang); } catch (e) {}
  }

  function buildEnToggle(dest) {
    var a = document.createElement('a');
    a.href = dest;
    a.textContent = 'EN';
    a.className = 'tb-lang-toggle';
    a.setAttribute('hreflang', 'en');
    a.setAttribute('aria-label', 'Switch to English');
    a.addEventListener('click', function () { rememberLang('en'); });
    return a;
  }

  function injectLangToggle(nav) {
    /* Skip EN toggle injection on English-language pages (they already have a 中文 link) */
    if (nav.getAttribute('aria-label') === 'Main navigation') return;
    /* Inject once per page — guard via the flag that already exists */
    if (!document.getElementById('tb-lang-css')) {
      var s = document.createElement('style');
      s.id = 'tb-lang-css';
      /* Small bordered pill; works on the dark nav background */
      s.textContent = [
        '#tb-nav a.tb-lang-toggle{',
        'border:1px solid rgba(255,255,255,.38);',
        'border-radius:3px;',
        'padding:2px 8px;',
        'font-size:.8125em;',
        'letter-spacing:.05em;',
        'opacity:.72;',
        'transition:opacity .15s;',
        'white-space:nowrap;',
        '}',
        '#tb-nav a.tb-lang-toggle:hover{opacity:1;}'
      ].join('');
      document.head.appendChild(s);
    }

    var path = location.pathname.replace(/index\.html?$/, '');
    var dest = getEnDest(path);

    /* Desktop .tb-links (first direct child div) */
    var desktopLinks = nav.querySelector(':scope > div.tb-links');
    /* Skip injection if page already has a static EN link in the HTML */
    if (desktopLinks && !desktopLinks.querySelector('a[lang="en"]')) desktopLinks.appendChild(buildEnToggle(dest));

    /* Mobile menu .tb-links inside <details> */
    var mobileMenu = nav.querySelector('details.tb-menu');
    if (mobileMenu) {
      var mobileLinks = mobileMenu.querySelector('.tb-links');
      if (mobileLinks && !mobileLinks.querySelector('a[lang="en"]')) mobileLinks.appendChild(buildEnToggle(dest));
    }
  }
  /* ─────────────────────────────────────────────────────────────────────── */

  function init() {
    // Experience remains reachable from page content, but not global navigation.
    document.querySelectorAll('#tb-nav a[href="/experience/"], footer a[href="/experience/"]').forEach(function (link) { link.remove(); });
    var nav = document.getElementById('tb-nav');
    if (!nav) return;
    var path = location.pathname.replace(/index\.html?$/, '');
    nav.querySelectorAll('a').forEach(function (link) {
      var href = link.getAttribute('href');
      if (href === path) link.setAttribute('aria-current', 'page');
      else if ((href === '/portfolio/' || href === '/portfolio/en/') && path.startsWith('/portfolio/')) link.setAttribute('aria-current', 'location');
      else if (href === '/pricing/personal/' && document.querySelector('.tb-personal-context')) link.setAttribute('aria-current', 'location');
      else if (href === '/guides/' && path.startsWith('/guides/')) link.setAttribute('aria-current', 'location');
      else if (href === '/enterprise/process/' && path.startsWith('/enterprise/process/')) link.setAttribute('aria-current', 'location');
    });

    injectLangToggle(nav);

    var menu = nav.querySelector('details.tb-menu');
    if (!menu) return;
    menu.addEventListener('click', function (event) {
      if (event.target.closest('a')) menu.open = false;
    });
    document.addEventListener('keydown', function (event) {
      if (event.key === 'Escape' && menu.open) {
        menu.open = false;
        menu.querySelector('summary').focus();
      }
    });
    document.addEventListener('click', function (event) {
      if (!nav.contains(event.target)) menu.open = false;
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();

/* ── GA4 QA filter + custom events ──────────────────────────────────────── */
(function () {
  'use strict';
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
    if (!a) return;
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

/* ── Mobile LINE dock + 11/22 briefing entry ────────────────────────────── */
(function () {
  'use strict';
  if (window.__tbFunnelLoaded) return;
  window.__tbFunnelLoaded = true;

  var LINE_URL = 'https://lin.ee/n5KW430';
  /* Overseas (English pages) channel. Number is stamped by scripts/sync-whatsapp.py from data/whatsapp.json. */
  var WA_URL = 'https://wa.me/886908898903?text=Hi%20Think%20BIG%2C%20I%27d%20like%20to%20ask%20about%20your%20AI%20Agent%20services.';
  var WA_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path fill="#25D366" d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z"/></svg>';
  /* Briefing entry at the end of Think BIG Q&A / NEWS articles.
     Empty string = not shown. Hidden automatically after BRIEFING_END. */
  var BRIEFING_URL = '/briefing/';
  var BRIEFING_URL_EN = '/en/briefing/';
  var BRIEFING_END = Date.parse('2026-11-22T20:40:00+08:00');
  var BRIEFING_UTM = 'utm_source=thinkbigtw&utm_medium=article_end&utm_campaign=briefing_202611';

  /* Pages that are not Think BIG AI services (other brands, tools, demos). */
  var SKIP_PREFIX = ['/gift/', '/print/', '/book/', '/meeting/', '/tbos/', '/v2/', '/erp/', '/portfolio/erp-demo/'];
  var OTHER_BRAND = /熊好學|BearSay/i;

  function isOtherBrandPage(path) {
    for (var i = 0; i < SKIP_PREFIX.length; i++) if (path.indexOf(SKIP_PREFIX[i]) === 0) return true;
    var off = document.querySelector('meta[name="tb-line-dock"]');
    if (off && off.getAttribute('content') === 'off') return true;
    if (OTHER_BRAND.test(document.title || '')) return true;
    /* Q&A pages carry a brand box; only Think BIG boxes say so in their label. */
    var brand = document.querySelector('section.brand[aria-label]');
    if (brand && brand.getAttribute('aria-label').indexOf('Think BIG') === -1) return true;
    return false;
  }

  function isEnglish() {
    var lang = (document.documentElement.getAttribute('lang') || '').toLowerCase();
    return lang.indexOf('en') === 0;
  }

  function addStyle() {
    if (document.getElementById('tb-funnel-css')) return;
    var s = document.createElement('style');
    s.id = 'tb-funnel-css';
    s.textContent = [
      '.tb-line-dock{display:none}',
      '@media(max-width:600px){',
      '.tb-line-dock{position:fixed;left:16px;right:16px;bottom:max(12px,env(safe-area-inset-bottom));z-index:39;display:flex;align-items:center;justify-content:center;gap:8px;height:44px;border-radius:12px;',
      'background:rgba(18,20,22,.94);color:#fff;border:1px solid rgba(255,255,255,.14);box-shadow:0 8px 28px rgba(0,0,0,.18);',
      '-webkit-backdrop-filter:blur(10px);backdrop-filter:blur(10px);font:600 15px/1 -apple-system,BlinkMacSystemFont,"PingFang TC","Noto Sans TC",sans-serif;letter-spacing:.04em;text-decoration:none;transition:opacity .2s,transform .2s}',
      '.tb-line-dock svg{width:18px;height:18px;flex:none}',
      /* Site-wide hover enhancement adds position:relative + an underline layer to links; keep the dock fixed. */
      'a.tb-line-dock{position:fixed!important;text-decoration:none!important}',
      '.tb-line-dock .tb-hover-underline,.tb-line-dock .tb-hover-halo{display:none!important}',
      '.tb-line-dock.is-hidden,.tb-line-dock.is-waiting,.tb-form-near .tb-line-dock,.tb-form-near #tb-ai-launcher{visibility:hidden;opacity:0;transform:translateY(12px);pointer-events:none}',
      'body:has(#tb-ai-launcher) .tb-line-dock{right:64px}',
      'body.tb-dock-on{padding-bottom:68px}',
      /* The room under the last line belongs to the footer, so its colour runs to the edge. */
      'body.tb-dock-on:has(>#tb-footer){padding-bottom:0}',
      'body.tb-dock-on>#tb-footer{padding-bottom:calc(84px + env(safe-area-inset-bottom))}',
      '}',
      '.tb-briefing-cta{display:block;margin:32px 0 0;padding:18px 20px;border:1px solid rgba(127,127,127,.38);border-radius:14px;text-align:left}',
      '.tb-briefing-cta .tb-bc-k{display:block;font:500 11px/1.4 ui-monospace,"SF Mono",Menlo,monospace;letter-spacing:.18em;text-transform:uppercase;opacity:.72;margin-bottom:6px}',
      '.tb-briefing-cta strong{display:block;font-size:17px;line-height:1.45;margin-bottom:4px}',
      '.tb-briefing-cta .tb-bc-d{display:block;font-size:14px;opacity:.8;margin-bottom:10px}',
      '.tb-briefing-cta a{font-weight:700;color:inherit;text-decoration:underline;text-underline-offset:3px}'
    ].join('');
    document.head.appendChild(s);
  }

  var LINE_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path fill="#06C755" d="M24 10.314C24 4.943 18.615.572 12 .572S0 4.943 0 10.314c0 4.811 4.27 8.842 10.035 9.608.391.082.923.258 1.058.59.12.301.079.766.038 1.08l-.164 1.02c-.045.301-.24 1.186 1.049.645 1.291-.539 6.916-4.078 9.436-6.975C23.176 14.393 24 12.458 24 10.314"/><path fill="#fff" d="M19.365 9.863c.349 0 .63.285.63.631 0 .345-.281.63-.63.63H17.61v1.125h1.755c.349 0 .63.283.63.63 0 .344-.281.629-.63.629h-2.386c-.345 0-.627-.285-.627-.629V8.108c0-.345.282-.63.63-.63h2.386c.346 0 .627.285.627.63 0 .349-.281.63-.63.63H17.61v1.125h1.755zm-3.855 3.016c0 .27-.174.51-.432.596-.064.021-.133.031-.199.031-.211 0-.391-.09-.51-.25l-2.443-3.317v2.94c0 .344-.279.629-.631.629-.346 0-.626-.285-.626-.629V8.108c0-.27.173-.51.43-.595.06-.023.136-.033.194-.033.195 0 .375.104.495.254l2.462 3.33V8.108c0-.345.282-.63.63-.63.345 0 .63.285.63.63v4.771zm-5.741 0c0 .344-.282.629-.631.629-.345 0-.627-.285-.627-.629V8.108c0-.345.282-.63.63-.63.346 0 .628.285.628.63v4.771zm-2.466.629H4.917c-.345 0-.63-.285-.63-.629V8.108c0-.345.285-.63.63-.63.348 0 .63.285.63.63v4.141h1.756c.348 0 .629.283.629.63 0 .344-.282.629-.629.629"/></svg>';

  function addLineDock() {
    if (document.querySelector('.tb-line-dock')) return;
    var a = document.createElement('a');
    a.className = 'tb-line-dock';
    a.href = isEnglish() ? WA_URL : LINE_URL;
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
    a.setAttribute('data-cta', 'mobile_dock');
    var label = isEnglish() ? 'Think BIG on WhatsApp' : 'LINE 問需求';
    a.setAttribute('aria-label', isEnglish() ? 'Ask Think BIG on WhatsApp' : '用 LINE 詢問 Think BIG');
    a.innerHTML = (isEnglish() ? WA_SVG : LINE_SVG) + '<span>' + label + '</span>';
    document.body.appendChild(a);
    document.body.classList.add('tb-dock-on');
    /* Step aside while typing so the on-screen keyboard never hides a field. */
    document.addEventListener('focusin', function (e) {
      if (e.target.matches && e.target.matches('input,textarea,select')) a.classList.add('is-hidden');
    });
    document.addEventListener('focusout', function () { a.classList.remove('is-hidden'); });
    /* Forms: while one reaches into the lowest third of the screen, where the dock sits, the dock
       and the helper button step aside, so they cannot cover a field or the submit button. */
    var forms = [];
    document.querySelectorAll('form,input:not([type=hidden]),select,textarea').forEach(function (e) {
      if (e.closest('#tb-nav,#tb-ai-dialog,#tbsm-modal')) return;
      var box = e.closest('form');
      /* Fields outside a form: watch the block that also holds their button. */
      if (!box) {
        box = e.parentElement;
        while (!box.matches('section,fieldset') && !box.querySelector('button') && !box.parentElement.matches('main,body') &&
               !box.parentElement.querySelector('form,section')) box = box.parentElement;
      }
      if (forms.indexOf(box) < 0) forms.push(box);
    });
    if (forms.length && 'IntersectionObserver' in window) {
      var near = [];
      var watch = new IntersectionObserver(function (list) {
        list.forEach(function (e) {
          near = near.filter(function (f) { return f !== e.target; });
          if (e.isIntersecting) near.push(e.target);
        });
        document.body.classList.toggle('tb-form-near', near.length > 0);
      }, { rootMargin: '-66% 0px 0px 0px' });
      forms.forEach(function (f) { watch.observe(f); });
    }
    /* Seminar page: the first screen keeps its own button clear; the dock follows once it has scrolled away. */
    var first = document.querySelector('.seminar-cta-band .cta-primary');
    if (first && 'IntersectionObserver' in window) {
      a.classList.add('is-waiting');
      new IntersectionObserver(function (e) {
        a.classList.toggle('is-waiting', e[0].isIntersecting || e[0].boundingClientRect.top > 0);
      }).observe(first);
    }
  }

  function addBriefingEntry(path) {
    var en = path.indexOf('/en/') === 0;
    var url = en ? BRIEFING_URL_EN : BRIEFING_URL;
    if (!url || !(Date.now() < BRIEFING_END)) return;
    if (!/^\/(library\/(qa|news)|en\/(qa|news))\/[^/]+\/$/.test(path)) return;
    if (document.querySelector('.tb-briefing-cta')) return;
    var box = document.createElement('aside');
    box.className = 'tb-briefing-cta';
    box.setAttribute('data-cta', 'article_briefing');
    box.setAttribute('aria-label', en ? 'Live briefing' : '說明會');
    var k = document.createElement('span'); k.className = 'tb-bc-k';
    var t = document.createElement('strong');
    var d = document.createElement('span'); d.className = 'tb-bc-d';
    var link = document.createElement('a');
    link.href = url + '?' + BRIEFING_UTM;
    if (en) {
      k.textContent = 'Live · Sun Nov 22 · 8 PM Taiwan time';
      t.textContent = 'AI for your business: 4 things every owner should know';
      d.textContent = 'Free YouTube live briefing, open to everyone. Presented in Mandarin.';
      link.textContent = 'Register for the briefing →';
    } else {
      k.textContent = 'Live · 11/22（日）20:00';
      t.textContent = '企業導入 AI 說明會：老闆不能不知道的 4 件事';
      d.textContent = 'YouTube 直播，免費參加、不限人數，回放留在 YouTube。';
      link.textContent = '報名說明會 →';
    }
    link.addEventListener('click', function () {
      if (typeof gtag === 'function') gtag('event', 'briefing_click', { page_path: path });
    });
    box.appendChild(k); box.appendChild(t); box.appendChild(d); box.appendChild(link);
    var colophon = document.querySelector('article .colophon, main .colophon');
    if (colophon && colophon.parentNode) colophon.parentNode.insertBefore(box, colophon);
    else {
      var host = document.querySelector('article') || document.querySelector('main');
      if (host) host.appendChild(box);
    }
  }

  function init() {
    var path = location.pathname.replace(/index\.html?$/, '');
    if (isOtherBrandPage(path)) return;
    addStyle();
    addLineDock();
    addBriefingEntry(path);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();

/* ── Seminar announcement bar (2026-12-23 → 2027-02-24) ─────────────────── */
(function () {
  'use strict';
  var EXPIRY = new Date('2027-02-24T20:00:00+08:00') /* 最後一場開播 */;
  var DISMISSED_KEY = 'tbbar_dismissed';

  if (new Date() >= EXPIRY) return;

  /* 場次日期唯一來源，彈窗要用 */
  if (typeof TBSeminar === 'undefined' && !document.querySelector('script[src^="/assets/seminar-schedule.js"]')) {
    var sch = document.createElement('script');
    sch.src = '/assets/seminar-schedule.js';
    document.head.appendChild(sch);
  }

  /* Inject tb-intake-outbox.js once per page (also needed by popup) */
  if (!document.getElementById('tb-intake-outbox-js')) {
    var s = document.createElement('script');
    s.id = 'tb-intake-outbox-js';
    s.src = '/assets/tb-intake-outbox.js';
    s.defer = true;
    document.head.appendChild(s);
  }

  function isEnglish() {
    return (document.documentElement.getAttribute('lang') || '').toLowerCase().indexOf('en') === 0;
  }

  /* 親子與熊好學問答頁：非研討會目標受眾，不顯示研討會橫幅（企業與上班族問答頁照常顯示） */
  var QA_PARENTING = ['addressing-people-in-taiwan','afraid-of-doctor-shots','afraid-of-the-dark','ai-speaking-practice-safe-for-kids','ai-voice-vs-live-conversation','app-guarantee-claims-parents-check','app-time-and-screen-time-for-kids','bearsay','bedtime-reading-routine','bilingual-children-language-delay','bilingual-picture-books','body-safety-for-kids','career-awareness-kids','check-pronunciation-with-moe-dictionary','child-own-account-or-parent-account','child-voice-recording-personal-data','daily-practice-spaced-review','dialogic-reading-at-home','dinosaur-loving-kids','early-math-picture-books','ebooks-vs-print-books-kids','feelings-picture-books','gift-from-grandparents','guoyu-huayu-zhongwen-putonghua','home-bookshelf-for-kids','instagram-age-13-kids-daily-word','kids-asking-why','kids-in-app-purchase-refund-taiwan','kids-learning-app-privacy-checklist','kids-lying-honesty','kids-who-cant-sit-still-reading','kids-who-dont-like-reading','kuai-vs-yuan-money','learn-language-from-video','library-card-for-kids','mandarin-measure-words-basics','mandarin-tones-zhuyin-marks','minguo-year-conversion','mixing-languages-at-home','new-immigrant-family-reading','new-sibling-preparation','non-native-parent-teach-mandarin','overseas-family-data-across-borders','overseas-kids-learn-mandarin-resources','picture-books-by-age','polite-phrases-sorry-excuse-me','potty-training-picture-books','practice-speaking-at-home','read-aloud-voice-tips','reading-same-book-again','screen-time-under-5','self-care-skills-picture-books','separation-anxiety-preschool','sharing-kids-photos-online','sibling-conflicts','taiwan-baby-milestone-customs','taiwan-festivals-for-kids','taiwan-native-animals-for-kids','taiwan-place-name-romanization','taiwan-themed-picture-book','taiwanese-taigi-or-mandarin','talking-about-death-with-kids','vehicles-loving-kids','when-to-start-second-language','world-map-for-kids','yi-bu-tone-change','zhuyin-or-pinyin-for-kids','zhuyin-picture-book'];
  function isQaParenting(path) { var m = path.match(/^\/library\/qa\/([^/]+)\//); return m ? QA_PARENTING.indexOf(m[1]) >= 0 : false; }

  function init() {
    /* Skip on /seminar/ itself to avoid redundancy */
    var path = location.pathname.replace(/index\.html?$/, '');
    if (path === '/seminar/' || path === '/en/seminar/' || path.indexOf('/seminar/gift/') === 0 || path.indexOf('/bearsay/') === 0 || isQaParenting(path)) return;

    /* Dismissed? */
    try {
      var val = localStorage.getItem(DISMISSED_KEY);
      if (val && Date.now() < parseInt(val, 10)) return;
    } catch (e) {}

    var en = isEnglish();
    var bar = document.createElement('div');
    bar.id = 'tb-seminar-bar';
    bar.setAttribute('role', 'banner');
    bar.setAttribute('aria-label', en ? 'Seminar announcement' : '研討會公告');

    var msg = document.createElement('p');
    msg.innerHTML = en
      ? '<strong>Free Online Seminar</strong>: The Real Divide in the AI Era &mdash; Wednesdays 20:00 Taiwan time'
      : '<strong>免費線上研討會</strong>：AI 時代的真正分水嶺 &mdash; 每週三 20:00';

    var cta = document.createElement('a');
    cta.href = en ? '/en/seminar/' : '/seminar/';
    cta.textContent = en ? 'Register Free' : '免費報名';
    cta.className = 'tb-bar-cta';

    var close = document.createElement('button');
    close.type = 'button';
    close.className = 'tb-bar-close';
    close.setAttribute('aria-label', en ? 'Dismiss announcement' : '關閉公告');
    close.textContent = '\u00d7';

    bar.appendChild(msg);
    bar.appendChild(cta);
    bar.appendChild(close);

    /* Inject style once */
    if (!document.getElementById('tb-seminar-bar-css')) {
      var s = document.createElement('style');
      s.id = 'tb-seminar-bar-css';
      s.textContent = [
        '#tb-seminar-bar{display:flex;align-items:center;justify-content:center;gap:14px;flex-wrap:wrap;',
        'padding:9px 16px;background:#191a1d;color:#f7f6f2;font-size:13.5px;line-height:1.5;',
        'position:sticky;top:0;z-index:49;}',
        '#tb-seminar-bar p{margin:0;flex:1 1 auto;max-width:none;text-align:center;}',
        'a.tb-bar-cta{display:inline-flex;align-items:center;white-space:nowrap;padding:5px 14px;',
        'background:#eea4bb;color:#191a1d;border-radius:4px;text-decoration:none;font-weight:700;font-size:13px;',
        'flex:0 0 auto;}',
        'a.tb-bar-cta:hover{background:#f3bfd0;}',
        'button.tb-bar-close{all:unset;flex:0 0 auto;cursor:pointer;padding:4px 8px;',
        'color:#a09ba0;font-size:18px;line-height:1;opacity:.8;}',
        'button.tb-bar-close:hover{opacity:1;}',
        'button.tb-bar-close:focus-visible{outline:2px solid #eea4bb;outline-offset:2px;}',
        '@media(max-width:480px){#tb-seminar-bar{gap:8px;}#tb-seminar-bar p{text-align:left;}}'
      ].join('');
      document.head.appendChild(s);
    }

    /* Insert before nav (or as first body child) */
    var body = document.body;
    var nav = document.querySelector('body > .np-masthead') || document.getElementById('tb-nav');
    if (nav && nav.parentNode === body) body.insertBefore(bar, nav);
    else body.insertBefore(bar, body.firstChild);

    close.addEventListener('click', function () {
      bar.remove();
      try { localStorage.setItem(DISMISSED_KEY, Date.now() + 7 * 24 * 60 * 60 * 1000); } catch (e) {}
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();

/* ── Seminar popup modal (2026-12-23 → 2027-02-24) ──────────────────────── */
(function () {
  'use strict';
  var EXPIRY = new Date('2027-02-24T20:00:00+08:00') /* 最後一場開播 */;
  var DISMISSED_KEY = 'tbsm_dismissed';
  var YT_ID = 'B9MdCIg39c4';

  if (new Date() >= EXPIRY) return;

  function uuid4() {
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') return crypto.randomUUID();
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function (c) {
      var r = Math.random() * 16 | 0, v = c === 'x' ? r : (r & 0x3 | 0x8);
      return v.toString(16);
    });
  }

  var QA_PARENTING2 = ['addressing-people-in-taiwan','afraid-of-doctor-shots','afraid-of-the-dark','ai-speaking-practice-safe-for-kids','ai-voice-vs-live-conversation','app-guarantee-claims-parents-check','app-time-and-screen-time-for-kids','bearsay','bedtime-reading-routine','bilingual-children-language-delay','bilingual-picture-books','body-safety-for-kids','career-awareness-kids','check-pronunciation-with-moe-dictionary','child-own-account-or-parent-account','child-voice-recording-personal-data','daily-practice-spaced-review','dialogic-reading-at-home','dinosaur-loving-kids','early-math-picture-books','ebooks-vs-print-books-kids','feelings-picture-books','gift-from-grandparents','guoyu-huayu-zhongwen-putonghua','home-bookshelf-for-kids','instagram-age-13-kids-daily-word','kids-asking-why','kids-in-app-purchase-refund-taiwan','kids-learning-app-privacy-checklist','kids-lying-honesty','kids-who-cant-sit-still-reading','kids-who-dont-like-reading','kuai-vs-yuan-money','learn-language-from-video','library-card-for-kids','mandarin-measure-words-basics','mandarin-tones-zhuyin-marks','minguo-year-conversion','mixing-languages-at-home','new-immigrant-family-reading','new-sibling-preparation','non-native-parent-teach-mandarin','overseas-family-data-across-borders','overseas-kids-learn-mandarin-resources','picture-books-by-age','polite-phrases-sorry-excuse-me','potty-training-picture-books','practice-speaking-at-home','read-aloud-voice-tips','reading-same-book-again','screen-time-under-5','self-care-skills-picture-books','separation-anxiety-preschool','sharing-kids-photos-online','sibling-conflicts','taiwan-baby-milestone-customs','taiwan-festivals-for-kids','taiwan-native-animals-for-kids','taiwan-place-name-romanization','taiwan-themed-picture-book','taiwanese-taigi-or-mandarin','talking-about-death-with-kids','vehicles-loving-kids','when-to-start-second-language','world-map-for-kids','yi-bu-tone-change','zhuyin-or-pinyin-for-kids','zhuyin-picture-book'];
  function isQaParentingPath(path) { var m = path.match(/^\/library\/qa\/([^/]+)\//); return m ? QA_PARENTING2.indexOf(m[1]) >= 0 : false; }

  function isEnglish() {
    return (document.documentElement.getAttribute('lang') || '').toLowerCase().indexOf('en') === 0;
  }

  function shouldShow() {
    var path = location.pathname.replace(/index\.html?$/, '');
    if (path === '/seminar/' || path === '/en/seminar/' || path === '/book/' || path === '/book/en/' || path.indexOf('/seminar/gift/') === 0 || path === '/webinar-kit/' || path === '/coach/' || path === '/coach' || path.indexOf('/bearsay/') === 0 || isQaParentingPath(path)) return false; /* skip on parenting/children content (non-target audience) */
    try {
      var val = localStorage.getItem(DISMISSED_KEY);
      if (val && Date.now() < parseInt(val, 10)) return false;
    } catch (e) {}
    return true;
  }

  function dismiss(modal) {
    modal.setAttribute('aria-hidden', 'true');
    modal.style.display = 'none';
    document.body.style.overflow = '';
    try { localStorage.setItem(DISMISSED_KEY, Date.now() + 7 * 24 * 60 * 60 * 1000); } catch (e) {}
    if (window.__tbsmPrevFocus) { window.__tbsmPrevFocus.focus(); window.__tbsmPrevFocus = null; }
  }

  function isMobileSearchRef() {
    if (window.innerWidth >= 768) return false;
    var ref = document.referrer || '';
    return /google\.|bing\.|yahoo\.|duckduckgo\./.test(ref);
  }

  function injectStyles() {
    if (document.getElementById('tb-seminar-modal-css')) return;
    var s = document.createElement('style');
    s.id = 'tb-seminar-modal-css';
    s.textContent = [
      '#tbsm-backdrop{position:fixed;inset:0;background:rgba(0,0,0,.55);z-index:299;',
      '-webkit-backdrop-filter:blur(2px);backdrop-filter:blur(2px);}',
      '#tbsm-modal{position:fixed;z-index:300;background:#f7f6f2;overflow-y:auto;',
      'display:flex;flex-direction:column;border-radius:10px;}',
      /* Desktop */
      '@media(min-width:768px){#tbsm-modal{top:50%;left:50%;transform:translate(-50%,-50%);',
      'width:min(760px,calc(100vw - 48px));max-height:calc(100vh - 60px);}}',
      /* Mobile */
      '@media(max-width:767px){#tbsm-modal{bottom:0;left:0;right:0;border-radius:14px 14px 0 0;',
      'max-height:92svh;}}',
      '#tbsm-inner{display:flex;flex-direction:column;}',
      '.tbsm-close-row{display:flex;justify-content:flex-end;padding:10px 12px 0;}',
      '#tbsm-close{all:unset;cursor:pointer;width:40px;height:40px;display:flex;align-items:center;',
      'justify-content:center;border-radius:50%;background:#eae7e4;color:#191a1d;font-size:22px;',
      'line-height:1;flex:none;}',
      '#tbsm-close:hover{background:#d7d3d3;}',
      '#tbsm-close:focus-visible{outline:3px solid #91344f;outline-offset:2px;}',
      '.tbsm-video-wrap{padding:0 16px;background:#191a1d;}',
      '.tbsm-video{aspect-ratio:16/9;position:relative;overflow:hidden;}',
      '.tbsm-video iframe{position:absolute;inset:0;width:100%;height:100%;border:0;}',
      '.tbsm-play-cover{position:absolute;inset:0;display:flex;flex-direction:column;',
      'align-items:center;justify-content:center;gap:12px;cursor:pointer;border:0;',
      'background:#0d0e10;width:100%;padding:20px;text-align:center;}',
      '.tbsm-play-btn{width:56px;height:56px;border-radius:50%;background:#eea4bb;',
      'display:flex;align-items:center;justify-content:center;flex:none;transition:background .15s;}',
      '.tbsm-play-cover:hover .tbsm-play-btn{background:#f3bfd0;}',
      '.tbsm-play-btn svg{fill:#191a1d;width:22px;height:22px;margin-left:3px;}',
      '.tbsm-play-title{color:#f7f6f2;font-size:15px;font-weight:600;margin:0;',
      'font-family:-apple-system,BlinkMacSystemFont,"PingFang TC","Noto Sans TC",sans-serif;}',
      '.tbsm-play-sub{color:#a09ba0;font-size:12px;margin:0;',
      'font-family:-apple-system,BlinkMacSystemFont,"PingFang TC","Noto Sans TC",sans-serif;}',
      '.tbsm-form-wrap{padding:20px 20px 24px;',
      'font-family:-apple-system,BlinkMacSystemFont,"PingFang TC","Noto Sans TC",sans-serif;}',
      '.tbsm-form-wrap h2{font-size:20px;font-weight:700;margin:0 0 4px;color:#191a1d;',
      'letter-spacing:-.02em;}',
      '.tbsm-form-wrap .tbsm-time{font-size:13px;color:#777;margin:0 0 16px;}',
      '.tbsm-form{display:grid;gap:16px;}',
      '.tbsm-field{display:flex;flex-direction:column;gap:5px;}',
      '.tbsm-field label{font-size:13.5px;font-weight:650;color:#191a1d;}',
      '.tbsm-field input[type="text"],.tbsm-field input[type="email"]{width:100%;',
      'min-height:44px;background:#f9f8f5;border:1px solid #aaa8a3;border-radius:5px;',
      'padding:8px 11px;font:inherit;color:#191a1d;font-size:14px;box-sizing:border-box;}',
      '.tbsm-field input:focus-visible{outline:3px solid #91344f;outline-offset:2px;border-color:#91344f;}',
      '.tbsm-field input[aria-invalid="true"]{border-color:#c0392b;}',
      '.tbsm-radio{display:grid;gap:7px;}',
      '.tbsm-radio label{display:flex;align-items:center;gap:9px;min-height:40px;',
      'border:1px solid #d7d3d3;border-radius:5px;padding:8px 12px;cursor:pointer;',
      'font-size:13.5px;background:#fff;transition:border-color .15s,background .15s;}',
      '.tbsm-radio label:has(input:checked){border-color:#91344f;background:#f9eef3;}',
      '.tbsm-radio input{flex:0 0 auto;width:16px;height:16px;accent-color:#91344f;}',
      '.tbsm-checks{display:grid;gap:8px;}',
      '.tbsm-check-lbl{display:flex;align-items:flex-start;gap:9px;min-height:38px;',
      'cursor:pointer;font-size:13px;line-height:1.6;color:#191a1d;}',
      '.tbsm-check-lbl input[type="checkbox"]{flex:0 0 auto;width:16px;height:16px;',
      'margin-top:2px;accent-color:#91344f;}',
      '.tbsm-privacy{font-size:11.5px;color:#888;line-height:1.75;margin-top:2px;}',
      '.tbsm-privacy a{color:#888;}',
      '.tbsm-submit-row{display:flex;flex-direction:column;gap:8px;}',
      '.tbsm-submit{all:unset;display:inline-flex;align-items:center;justify-content:center;',
      'width:100%;box-sizing:border-box;min-height:48px;padding:12px 20px;border-radius:5px;',
      'background:#191a1d;color:#fff;font-size:15px;font-weight:700;cursor:pointer;',
      'transition:background .15s;font-family:inherit;}',
      '.tbsm-submit:hover{background:#35363a;}',
      '.tbsm-submit:disabled{opacity:.55;cursor:not-allowed;}',
      '.tbsm-status{font-size:12px;color:#c0392b;min-height:16px;}',
      '.tbsm-success{text-align:center;padding:24px 16px;display:none;}',
      '.tbsm-success.visible{display:block;}',
      '.tbsm-success h3{font-size:18px;font-weight:700;margin:0 0 8px;color:#191a1d;}',
      '.tbsm-success p{font-size:14px;color:#555157;margin:0;}'
    ].join('');
    document.head.appendChild(s);
  }

  function buildModal(en) {
    var modal = document.createElement('div');
    modal.id = 'tbsm-modal';
    modal.setAttribute('role', 'dialog');
    modal.setAttribute('aria-modal', 'true');
    modal.setAttribute('aria-labelledby', 'tbsm-title');
    modal.tabIndex = -1;

    var backdrop = document.createElement('div');
    backdrop.id = 'tbsm-backdrop';

    var inner = document.createElement('div');
    inner.id = 'tbsm-inner';

    /* Close button row */
    var closeRow = document.createElement('div');
    closeRow.className = 'tbsm-close-row';
    var closeBtn = document.createElement('button');
    closeBtn.id = 'tbsm-close';
    closeBtn.type = 'button';
    closeBtn.setAttribute('aria-label', en ? 'Close' : '關閉');
    closeBtn.textContent = '\u00d7';
    closeRow.appendChild(closeBtn);
    inner.appendChild(closeRow);

    /* Video section */
    var videoWrap = document.createElement('div');
    videoWrap.className = 'tbsm-video-wrap';
    var videoCont = document.createElement('div');
    videoCont.className = 'tbsm-video';
    var playCover = document.createElement('button');
    playCover.type = 'button';
    playCover.className = 'tbsm-play-cover';
    playCover.setAttribute('aria-label', en ? 'Play trailer' : '播放宣傳片');
    playCover.innerHTML = [
      '<div class="tbsm-play-btn" aria-hidden="true">',
      '<svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path d="M8 5v14l11-7z"/></svg>',
      '</div>',
      '<p class="tbsm-play-title">' + (en ? 'The Real Divide in the AI Era' : 'AI 時代的真正分水嶺') + '</p>',
      '<p class="tbsm-play-sub">' + (en ? 'Click to play (YouTube)' : '點擊播放宣傳片（YouTube）') + '</p>'
    ].join('');
    playCover.addEventListener('click', function () {
      var frame = document.createElement('iframe');
      frame.src = 'https://www.youtube-nocookie.com/embed/' + YT_ID + '?autoplay=1&rel=0';
      frame.title = en ? 'The Real Divide in the AI Era — Seminar Trailer' : 'AI 時代的真正分水嶺｜研討會宣傳片';
      frame.allowFullscreen = true;
      frame.allow = 'autoplay; encrypted-media; picture-in-picture';
      frame.referrerPolicy = 'strict-origin-when-cross-origin';
      videoCont.replaceChildren(frame);
      frame.focus();
    }, { once: true });
    videoCont.appendChild(playCover);
    videoWrap.appendChild(videoCont);
    inner.appendChild(videoWrap);

    /* Form section */
    var formWrap = document.createElement('div');
    formWrap.className = 'tbsm-form-wrap';
    var h2 = document.createElement('h2');
    h2.id = 'tbsm-title';
    h2.textContent = en ? 'Free Online Seminar' : '免費線上研討會';
    var timeP = document.createElement('p');
    timeP.className = 'tbsm-time';
    timeP.textContent = en ? 'Every Wednesday 20:00 Taiwan time · YouTube premiere · In Mandarin' : '每週三 20:00 ｜ YouTube 首播';
    formWrap.appendChild(h2);
    formWrap.appendChild(timeP);

    /* Success state */
    var successDiv = document.createElement('div');
    successDiv.className = 'tbsm-success';
    successDiv.setAttribute('role', 'status');
    successDiv.setAttribute('aria-live', 'polite');
    successDiv.innerHTML = '<h3>' + (en ? 'You are registered' : '報名成功') + '</h3><p>' +
      (en ? 'Your confirmation email will arrive within a few minutes. We will send the viewing link on the afternoon of your session and the attendee gift on the evening of the premiere. If you do not see them in your inbox, please check the Promotions tab or your spam folder.'
           : '報名確認信幾分鐘內會寄到你的 Email；開播當天下午寄觀看連結，首播當晚寄參加禮。若收件匣沒看到，請查看「促銷內容」分頁或垃圾郵件匣。') + '</p>';

    /* Form */
    var form = document.createElement('form');
    form.id = 'tbsm-form';
    form.setAttribute('novalidate', '');
    form.setAttribute('autocomplete', 'on');

    function field(id, labelText, inputType, inputAttrs) {
      var d = document.createElement('div'); d.className = 'tbsm-field';
      var lbl = document.createElement('label'); lbl.htmlFor = id; lbl.innerHTML = labelText;
      var inp = document.createElement('input'); inp.type = inputType; inp.id = id;
      Object.keys(inputAttrs).forEach(function (k) { inp[k] = inputAttrs[k]; });
      d.appendChild(lbl); d.appendChild(inp); return d;
    }

    form.appendChild(field('tbsm-name', en ? 'Your name <span aria-hidden="true">*</span>' : '怎麼稱呼你 <span aria-hidden="true">*</span>', 'text', { name: 'sr_name', required: true, maxLength: 80, autocomplete: 'name', placeholder: en ? 'Your name' : '您的稱呼' }));
    form.appendChild(field('tbsm-email', 'Email <span aria-hidden="true">*</span>', 'email', { name: 'sr_email', required: true, maxLength: 254, autocomplete: 'email', placeholder: 'example@company.com' }));

    /* Session radio */
    var sessionField = document.createElement('div'); sessionField.className = 'tbsm-field';
    var sessionLbl = document.createElement('label'); sessionLbl.id = 'tbsm-session-lbl';
    sessionLbl.innerHTML = (en ? 'Which session? ' : '場次選擇 ') + '<span aria-hidden="true">*</span>';
    var radioGroup = document.createElement('div'); radioGroup.className = 'tbsm-radio';
    radioGroup.setAttribute('role', 'radiogroup'); radioGroup.setAttribute('aria-labelledby', 'tbsm-session-lbl');
    function radioOpt(val, labelTxt) {
      var l = document.createElement('label');
      var r = document.createElement('input'); r.type = 'radio'; r.name = 'sr_session'; r.value = val; r.required = true;
      l.appendChild(r); l.appendChild(document.createTextNode(' ' + labelTxt)); return l;
    }
    radioGroup.appendChild(radioOpt(TBSeminar.next(), TBSeminar.label(TBSeminar.next(), en)));
    sessionField.appendChild(sessionLbl); sessionField.appendChild(radioGroup);
    form.appendChild(sessionField);

    /* Checkboxes */
    var checksDiv = document.createElement('div'); checksDiv.className = 'tbsm-checks';
    function checkOpt(id, labelTxt, req) {
      var l = document.createElement('label'); l.className = 'tbsm-check-lbl';
      var c = document.createElement('input'); c.type = 'checkbox'; c.id = id; c.name = id; if (req) c.required = true;
      l.appendChild(c); l.appendChild(document.createTextNode(' ' + labelTxt)); return l;
    }
    /* AEGIS D4 12/22: same LEX wording as /seminar/ (consent_version seminar-v1-20261223) */
    checksDiv.appendChild(checkOpt('tbsm-notify', (en ? 'I have read the personal data notice below and agree that Think BIG may send me the sign-up confirmation, viewing link and attendee-gift email for this seminar' : '我已閱讀下方個資告知，同意 Think BIG 寄送本場研討會的報名確認、觀看連結與參加禮信') + ' *', true));
    checksDiv.appendChild(checkOpt('tbsm-tbinfo', en ? 'I am happy to receive future AI updates from Think BIG (AI adoption news, events and services; unsubscribe any time; optional)' : '願意收到 Think BIG 後續 AI 資訊（AI 導入資訊、活動與服務介紹，可隨時退訂；不勾選不影響報名）', false));
    form.appendChild(checksDiv);

    /* Privacy micro-notice */
    var privDiv = document.createElement('p'); privDiv.className = 'tbsm-privacy';
    privDiv.innerHTML = en
      ? 'Personal data notice: Think BIG Make it Real CO., LTD. collects your name and email to send the emails for the session you sign up for (confirmation, viewing link, and an attendee-gift email whose video includes our AI build-out plans and attendee-only pricing, sent once per session); marketing only if you tick the second box. Data is deleted within 90 days after your session unless you opt in. Unsubscribe any time by replying &ldquo;unsubscribe&rdquo;. <a href="/en/privacy/#seminar">Full notice</a>.'
      : '個資告知：大想成業有限公司（Think BIG）蒐集你的稱呼與 Email，用來寄送你報名那一場的報名確認、觀看連結與參加禮信（參加禮影片包含方案說明與研討會參加者限定價格，每場只寄一次）；只有勾選第二個框才會寄後續 AI 資訊。沒勾選者在該場結束後 90 天內刪除。回信寫「取消報名」即可停止。<a href="/privacy.html#seminar">完整個資告知</a>。';
    form.appendChild(privDiv);

    /* Submit + status */
    var submitRow = document.createElement('div'); submitRow.className = 'tbsm-submit-row';
    var submitBtn = document.createElement('button'); submitBtn.type = 'submit'; submitBtn.className = 'tbsm-submit';
    submitBtn.textContent = en ? 'Register Free' : '免費報名';
    var statusP = document.createElement('p'); statusP.className = 'tbsm-status'; statusP.setAttribute('role', 'status'); statusP.setAttribute('aria-live', 'polite');
    submitRow.appendChild(submitBtn); submitRow.appendChild(statusP);
    form.appendChild(submitRow);

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var nameEl = form.querySelector('#tbsm-name');
      var emailEl = form.querySelector('#tbsm-email');
      var sessionEl = form.querySelector('input[name="sr_session"]:checked');
      var notifyEl = form.querySelector('#tbsm-notify');
      var tbinfoEl = form.querySelector('#tbsm-tbinfo');

      var name = nameEl.value.trim();
      var email = emailEl.value.trim();

      if (!name) { nameEl.setAttribute('aria-invalid', 'true'); nameEl.focus(); statusP.textContent = en ? 'Please enter your name' : '請填寫稱呼'; return; }
      if (!email || !/^[^\s@,;]+@[^\s@,;]+\.[^\s@,;]+$/.test(email)) { emailEl.setAttribute('aria-invalid', 'true'); emailEl.focus(); statusP.textContent = en ? 'Please enter a valid email' : '請填寫正確的 Email'; return; }
      if (!sessionEl) { statusP.textContent = en ? 'Please select a session' : '請選擇場次'; return; }
      if (!notifyEl.checked) { notifyEl.focus(); statusP.textContent = en ? 'Please accept the reminder emails' : '請勾選同意接收通知信'; return; }

      var sessDate = TBSeminar.next();
      if (!sessDate) { statusP.textContent = en ? 'Registration for this series has closed' : '本系列研討會報名已截止'; return; }
      if (sessionEl.value !== sessDate) {
        /* 視窗開著跨過開播時間：先換成新場次，請使用者確認再送 */
        sessionEl.value = sessDate;
        sessionEl.parentNode.lastChild.textContent = ' ' + TBSeminar.label(sessDate, en);
        statusP.textContent = en ? 'The session has changed to ' + TBSeminar.label(sessDate, true) + '. Please submit again to confirm.' : '場次已更新為 ' + TBSeminar.label(sessDate) + '，請確認後再送出一次';
        return;
      }
      submitBtn.disabled = true;
      statusP.textContent = en ? 'Submitting…' : '送出中…';

      var needLines = [
        'consent_version: seminar-v1-20261223',
        'entry: popup'
      ];
      if (tbinfoEl && tbinfoEl.checked) needLines.push('\u540c\u610f\u884c\u92b7\u901a\u77e5\uff1a\u662f');
      needLines.push('[' + (en ? 'Seminar ' : '\u7814\u8a0e\u6703 ') + TBSeminar.label(sessDate, en) + ']');

      var payload = {
        id: uuid4(),
        consent: true,
        contactMethod: 'email',
        name: name,
        organization: '',
        need: needLines.join('\n'),
        scale: 'source=seminar-' + sessDate,
        contact: email.toLowerCase()
      };

      if (typeof TBIntake === 'undefined') {
        statusP.textContent = en ? 'Script not ready, please refresh' : '元件載入中，請重新整理再試';
        submitBtn.disabled = false;
        return;
      }

      TBIntake.submit(payload).then(function (r) {
        if (r.accepted || r.queued) {
          form.style.display = 'none';
          successDiv.classList.add('visible');
          successDiv.style.display = 'block';
          if (typeof gtag === 'function') gtag('event', 'seminar_signup', { session: sessDate, source: 'popup' });
          try { localStorage.setItem(DISMISSED_KEY, Date.now() + 60 * 24 * 60 * 60 * 1000); } catch (err) {}
        } else {
          statusP.textContent = r.message || (en ? 'Submission failed, please try again' : '送出失敗，請稍後重試');
          submitBtn.disabled = false;
        }
      });
    });

    formWrap.appendChild(form);
    formWrap.appendChild(successDiv);
    inner.appendChild(formWrap);
    modal.appendChild(inner);

    return { modal: modal, backdrop: backdrop, closeBtn: closeBtn };
  }

  function showModal() {
    if (!shouldShow()) return;
    if (typeof TBSeminar === 'undefined' || !TBSeminar.next()) return; /* 場次檔沒載到或全部播完就不跳窗 */
    var en = isEnglish();
    injectStyles();
    var parts = buildModal(en);
    var modal = parts.modal, backdrop = parts.backdrop, closeBtn = parts.closeBtn;

    document.body.appendChild(backdrop);
    document.body.appendChild(modal);
    document.body.style.overflow = 'hidden';

    /* Focus management */
    window.__tbsmPrevFocus = document.activeElement;
    requestAnimationFrame(function () { modal.focus(); });

    /* Focus trap */
    modal.addEventListener('keydown', function (e) {
      if (e.key !== 'Tab') return;
      var focusable = Array.from(modal.querySelectorAll('button,input,select,textarea,iframe,a[href],[tabindex]:not([tabindex="-1"])')).filter(function (el) { return !el.disabled && el.getClientRects().length > 0; });
      var first = focusable[0], last = focusable[focusable.length - 1];
      if (!first) return;
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    });

    /* ESC */
    document.addEventListener('keydown', function onKeydown(e) {
      if (e.key === 'Escape') { dismiss(modal); backdrop.remove(); document.removeEventListener('keydown', onKeydown); }
    });

    /* Close button */
    closeBtn.addEventListener('click', function () { dismiss(modal); backdrop.remove(); });

    /* Backdrop click */
    backdrop.addEventListener('click', function () { dismiss(modal); backdrop.remove(); });
  }

  function setupTrigger() {
    if (!shouldShow()) return;
    if (isMobileSearchRef()) {
      /* Mobile + search engine referrer: scroll 50% OR 5s (NEO 12/23) */
      var fired = false;
      function fire() { if (!fired) { fired = true; showModal(); } }
      var timer = setTimeout(fire, 5000);
      window.addEventListener('scroll', function onScroll() {
        var pct = (window.scrollY + window.innerHeight) / document.documentElement.scrollHeight;
        if (pct >= 0.5) { clearTimeout(timer); window.removeEventListener('scroll', onScroll); fire(); }
      }, { passive: true });
    } else {
      /* Regular: 5s delay (NEO 12/23) */
      setTimeout(showModal, 5000);
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', setupTrigger);
  else setupTrigger();
})();
