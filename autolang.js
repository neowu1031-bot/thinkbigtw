(function () {
  'use strict';
  if (location.hostname !== 'thinkbigtw.com') return;
  const languages = [
    { code: 'zh', label: '中文', countries: ['TW', 'HK', 'MO'], home: '/' },
    { code: 'en', label: 'English', countries: [], home: '/en/' }
  ];
  const excluded = [
    'seminar/live', 'payment', 'pay', 'checkout', 'login', 'signin', 'auth',
    'academy', 'library/academy', 'dashboard', 'admin', 'client', 'customer',
    'customers', 'portal', 'plaza', 'meeting', 'tbos', 'erp', 'v2', 'print',
    'bearsay', 'gift', 'book', 'start', 'portfolio/erp-demo'
  ];
  const rawPath = location.pathname.replace(/index\.html?$/, '');
  const path = /(?:\.html|\/)$/.test(rawPath) ? rawPath : rawPath + '/';
  const page = document.documentElement.lang.toLowerCase().split('-')[0];
  const pair = Object.create(null);
  for (const link of document.querySelectorAll('head link[rel="alternate"][hreflang][href]')) {
    const code = link.hreflang.toLowerCase().split('-')[0];
    if (!languages.some(item => item.code === code)) continue;
    const target = new URL(link.href, location.href);
    if (target.origin === location.origin && target.protocol === location.protocol &&
        !target.pathname.startsWith('//')) pair[code] = target.pathname;
  }
  const legal = /^\/(?:en\/)?(?:terms|privacy|refund)(?:\/|\.html)$/;
  const query = new URLSearchParams(location.search);
  const bot = /bot|crawler|spider|slurp|googleother|google-inspectiontool|chatgpt-user|perplexity|claude|anthropic|facebookexternalhit|bingpreview|bytespider|cohere|oai-search/i;
  if (bot.test(navigator.userAgent) || excluded.some(prefix =>
    (path.replace(/^\/en\//, '/')).startsWith('/' + prefix + '/'))) return;

  const destination = code => pair[code] + location.search + location.hash;
  // Remove stale overrides. Carry the choice in the URL if storage failed.
  function manualDestination(code) {
    const params = new URLSearchParams(location.search);
    params.delete('lang');
    if (preference() !== code) params.set('lang', code);
    const search = params.toString();
    return pair[code] + (search ? '?' + search : '') + location.hash;
  }
  function remember(code) {
    try { localStorage.setItem('tb_lang', code); } catch (_) {}
  }
  function preference() {
    try { return localStorage.getItem('tb_lang'); } catch (_) { return null; }
  }
  document.addEventListener('click', event => {
    const link = event.target.closest('a');
    if (!link) return;
    const code = (link.lang || link.hreflang || '').split('-')[0];
    if (code !== page && languages.some(item => item.code === code)) {
      remember(code);
      if (pair[code] && link.matches?.('.np-lang, .tb-lang-toggle, #tb-nav a[lang], .tb-lang-notice a, #tb-footer a[lang]')) link.href = manualDestination(code);
    }
  }, true);

  function notice(message, back) {
    const box = document.createElement('aside');
    box.className = 'tb-lang-notice';
    box.setAttribute('role', 'status');
    box.textContent = message;
    if (back) {
      const link = document.createElement('a');
      link.href = destination(back);
      link.lang = back;
      link.textContent = back === 'zh' ? '切換成中文' : 'Switch to English';
      box.append(link);
    }
    const close = document.createElement('button');
    close.type = 'button';
    close.textContent = '×';
    close.setAttribute('aria-label', page === 'en' ? 'Close' : '關閉');
    close.onclick = () => box.remove();
    box.append(close);
    const nav = document.getElementById('tb-nav');
    if (nav) nav.after(box);
    else document.body.prepend(box);
  }

  async function detect() {
    const browser = (navigator.languages || [])[0]?.toLowerCase();
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 800);
    let region;
    try {
      const response = await fetch('/cdn-cgi/trace', {
        signal: controller.signal, cache: 'no-store', credentials: 'omit', referrerPolicy: 'no-referrer'
      });
      if (response.ok) region = (await response.text()).match(/^loc=([A-Z]{2})\r?$/m)?.[1];
    } catch (_) {} finally { clearTimeout(timer); }
    if (region === 'XX' || region === 'T1') region = undefined;
    if (browser?.startsWith('zh')) return 'zh';
    if (!region && !browser) return;
    return languages.find(item => item.countries.includes(region))?.code ||
      languages.find(item => item.code === browser?.split('-')[0])?.code || 'en';
  }

  async function run() {
    if (legal.test(path)) return;
    if (query.has('lang')) {
      const code = query.get('lang');
      if (pair[code] && code !== page && languages.some(item => item.code === code))
        location.replace(destination(code));
      return;
    }
    if (preference()) return;
    try {
      const previous = sessionStorage.getItem('tb_auto');
      if (previous) {
        sessionStorage.removeItem('tb_auto');
        if (previous !== page && pair[previous]) {
          notice(page === 'en' ? 'Showing English based on your region or browser language.' : '已依你的地區或瀏覽器語言顯示中文。', previous);
          return;
        }
      }
    } catch (_) { return; }
    const code = await detect();
    if (!code || code === page || preference()) return;
    if (!pair[code]) {
      notice(code === 'en' ? 'This page is only available in Chinese.' : '這一頁目前只有英文版。');
      return;
    }
    try { sessionStorage.setItem('tb_auto', page); } catch (_) { return; }
    location.replace(destination(code));
  }
  run();
})();
