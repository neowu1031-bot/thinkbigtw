const { test } = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');
const source = fs.readFileSync(require.resolve('../autolang.js'), 'utf8');

function visit({ hostname = 'thinkbigtw.com', path = '/', lang = 'zh', region = 'US', languages = ['en-US'],
  userAgent = 'Browser', local = new Map(), session = new Map(), search = '', timeout = false, alternate } = {}) {
  const result = { notices: [], requests: 0 };
  const storage = map => ({
    getItem: key => map.get(key),
    setItem: (key, value) => map.set(key, value),
    removeItem: key => map.delete(key)
  });
  const document = {
    documentElement: { lang },
    getElementById: () => null,
    querySelectorAll: selector => {
      assert.equal(selector, 'head link[rel="alternate"][hreflang][href]');
      const href = alternate ?? (path === '/trust/' ? null :
        path === '/en/qa/what-is-token/' ? '/library/qa/what-is-token/' :
        lang === 'en' ? '/' : '/en/');
      return href ? [{ hreflang: lang === 'en' ? 'zh-Hant' : 'en', href }] : [];
    },
    addEventListener: (_, callback) => { result.click = callback; },
    createElement: () => ({ style: {}, append() {}, setAttribute() {} }),
    body: { prepend: box => result.notices.push(box.textContent) }
  };
  const location = { hostname, origin: "https://thinkbigtw.com", protocol: "https:", pathname: path, search, hash: '#top', href: 'https://thinkbigtw.com/', replace: url => { result.url = url; } };
  const fetch = async (url, options) => {
    assert.equal(url, '/cdn-cgi/trace');
    assert.equal(options.referrerPolicy, 'no-referrer');
    result.requests++;
    if (timeout) return new Promise((_, reject) => options.signal.addEventListener('abort', reject));
    return { ok: true, text: async () => 'loc=' + region };
  };
  const context = { location, document, navigator: { languages, userAgent }, fetch,
    URL, URLSearchParams, AbortController, setTimeout, clearTimeout,
    localStorage: local ? storage(local) : undefined, sessionStorage: storage(session) };
  vm.runInNewContext(source, context);
  return new Promise(resolve => setTimeout(() => resolve(result), timeout ? 850 : 5));
}

for (const region of ['TW', 'HK', 'MO', 'US', 'JP']) {
  test(region, async () => {
    const result = await visit({ region, search: '?ref=a' });
    assert.equal(result.url, ['US', 'JP'].includes(region) ? '/en/?ref=a#top' : undefined);
  });
}
test('overseas Chinese', async () => {
  assert.equal((await visit({ languages: ['zh-TW'] })).url, undefined);
});
test('timeout and browser fallback', async () => {
  assert.equal((await visit({ timeout: true })).url, '/en/#top');
  assert.equal((await visit({ region: 'XX', languages: [] })).url, undefined);
});
test('manual selection persists', async () => {
  const local = new Map();
  const result = await visit({ local, region: 'TW' });
  result.click({ target: { closest: () => ({ lang: 'en' }) } });
  assert.deepEqual([...local], [['tb_lang', 'en']]);
  assert.equal((await visit({ local })).requests, 0);
});
test('excluded pages and bots', async () => {
  for (const path of ['/seminar/live/', '/en/seminar/live/', '/checkout/', '/login/', '/library/academy/', '/dashboard/', '/client/', '/plaza/']) {
    assert.equal((await visit({ path })).requests, 0);
  }
  for (const userAgent of ['Googlebot', 'Bingbot', 'GPTBot', 'ClaudeBot', 'PerplexityBot']) {
    assert.equal((await visit({ userAgent })).requests, 0);
  }
});
test('explicit language', async () => {
  const result = await visit({ search: '?lang=en' });
  assert.equal(result.requests, 0);
  assert.equal(result.url, '/en/?lang=en#top');
  assert.equal((await visit({ search: '?lang=xx' })).requests, 0);
});
test('one notice, no bounce when region changes', async () => {
  const session = new Map();
  assert.equal((await visit({ session })).url, '/en/#top');
  const result = await visit({ session, region: 'TW', path: '/en/', lang: 'en' });
  assert.equal(result.url, undefined);
  assert.equal(result.notices.length, 1);
  assert.equal(result.notices[0], 'Showing English based on your region or browser language.');
  assert.equal(session.size, 0);
  assert.equal((await visit({ session, path: '/en/', lang: 'en' })).notices.length, 0);
});
test('unpaired page', async () => {
  const result = await visit({ path: '/trust/' });
  assert.equal(result.url, undefined);
  assert.equal(result.notices.length, 1);
});
test('reverse route and explicit choice win over preferences', async () => {
  const result = await visit({ path: '/en/qa/what-is-token/', lang: 'en', region: 'HK' });
  assert.equal(result.url, '/library/qa/what-is-token/#top');
  const local = new Map([['tb_lang', 'en']]);
  assert.equal((await visit({ path: '/en/', lang: 'en', search: '?lang=zh', local })).url, '/?lang=zh#top');
});
test('reject unsafe alternate links', async () => {
  for (const alternate of ['https://other.example/', 'http://thinkbigtw.com/', '//other.example/']) {
    assert.equal((await visit({ alternate })).url, undefined);
  }
});
test('English-only page', async () => {
  const result = await visit({ path: '/trust/', lang: 'en', region: 'TW' });
  assert.deepEqual(result.notices, ['這一頁目前只有英文版。']);
});
test('manual choice during pending request cancels automatic change', async () => {
  const local = new Map();
  const pending = visit({ local });
  local.set('tb_lang', 'zh');
  assert.equal((await pending).url, undefined);
});

test('legal pages skip redirects and retain manual switching', async () => {
  for (const prefix of ['/', '/en/']) {
    for (const name of ['terms', 'privacy', 'refund']) {
      for (const suffix of ['/', '.html']) {
        const lang = prefix === '/' ? 'zh' : 'en';
        const local = new Map();
        const result = await visit({ path: prefix + name + suffix, lang, local,
          region: lang === 'zh' ? 'US' : 'TW' });
        assert.equal(result.requests, 0);
        assert.equal(result.url, undefined);
        assert.deepEqual(result.notices, []);
        const target = lang === 'zh' ? 'en' : 'zh';
        result.click({ target: { closest: () => ({ lang: target }) } });
        assert.equal(local.get('tb_lang'), target);
      }
    }
  }
});

test('other hosts do nothing even on unpaired pages', async () => {
  for (const hostname of ['www.thinkbigtw.com', 'localhost', 'preview.example']) {
    const result = await visit({ hostname, path: '/trust/' });
    assert.deepEqual(result, { requests: 0, notices: [] });
    assert.equal((await visit({ hostname, search: '?lang=en' })).url, undefined);
  }
});

for (const blocked of [false, true]) {
  test(blocked ? 'manual return with blocked storage' : 'manual return after ?lang=en', async () => {
    const local = blocked ? null : new Map();
    const session = new Map();
    const first = await visit({ local, session, search: blocked ? '?ref=a' : '?ref=a&lang=en' });
    const url = new URL(first.url, 'https://thinkbigtw.com');
    const english = await visit({ local, session, path: url.pathname, lang: 'en', search: url.search });
    const link = { lang: 'zh-Hant', matches: selector => selector.includes(blocked ? '.tb-lang-notice a' : '.np-lang') };
    english.click({ target: { closest: () => link } });
    assert.equal(link.href, blocked ? '/?ref=a&lang=zh#top' : '/?ref=a#top');
    const result = await visit({ local, session, search: new URL(link.href, url).search });
    assert.equal(result.url, undefined);
    assert.equal(result.requests, 0);
  });
}

test('Chinese notice', async () => {
  const session = new Map([['tb_auto', 'en']]);
  assert.deepEqual((await visit({ session })).notices, ['已依你的地區或瀏覽器語言顯示中文。']);
});
