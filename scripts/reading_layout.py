"""Normalize legacy editions without serializing article HTML or changing anchors."""
import re

VERSION = '20261231r3'

def reading_layout(html):
    def asset(match):
        return match[1] + '?v=' + VERSION
    html = re.sub(r'(/assets/(?:paper|newspaper(?:-chrome)?)\.(?:js|css))(?:\?[^"\']*)?', asset, html)
    html = re.sub(r'<div class="np-masthead"[^>]*>.*?(?=<nav id="tb-nav")', '', html, flags=re.S)
    html = re.sub(r'<div class="np-section-bar">.*?</div></div>', '', html, flags=re.S)
    html = re.sub(r'<header class="paper-meta">.*?</header>', '', html, flags=re.S)
    html = re.sub(r'(<(?:article|section) class="(?:sheet|paper-leaf)"[^>]*id="p\d+"[^>]*>)\s*<header>.*?</header>', r'\1', html, flags=re.S)
    html = re.sub(r'<nav id="folio"[^>]*>.*?</nav>', '', html, flags=re.S)
    html = re.sub(r'<a class="(?:next|paper-notice)" href="#p\d+"[^>]*>.*?</a>', '', html, flags=re.S)
    html = re.sub(r'<div class="np-label-bar">\s*<span class="np-label-tag">[^<]*</span>\s*<span class="np-label-sub">[^<]*</span>\s*</div>', '', html)
    nav = re.search(r'<!-- TB:NAV:START -->.*?<!-- TB:NAV:END -->', html, re.S)
    if nav and '<main' in html and (nav.start() > html.index('<main') or '<main' in nav[0]):
        block = re.search(r'<nav id="tb-nav"[^>]*>.*?</nav>', nav[0], re.S)
        if block:
            rest = html[:nav.start()] + nav[0].replace(block[0], '').replace('<!-- TB:NAV:START -->','').replace('<!-- TB:NAV:END -->','') + html[nav.end():]
            html = rest.replace('<main', '<!-- TB:NAV:START -->\n' + block[0] + '\n<!-- TB:NAV:END -->\n<main', 1)
    # Some editions open the navigation marker inside the first leaf.
    inner = re.search(r'<nav id="tb-nav"[^>]*>.*?</nav>', html, re.S)
    if inner and '<main' in html and inner.start() > html.index('<main'):
        html = html[:inner.start()] + html[inner.end():]
        html = html.replace('<main', inner[0] + '\n<main', 1)
    html = re.sub(r'<div class="edition">\s*</div>\s*<div class="folio-line">((?:(?!<div class="paper-copy">).)*?)</div>(?=\s*<div class="paper-copy">)', r'\1', html, flags=re.S)
    html = re.sub(r'<div class="edition">((?:(?!<div class="paper-copy">).)*?)</div>(?=\s*<div class="paper-copy">)', r'\1', html, flags=re.S)
    html = re.sub(r'<header><strong>Think BIG · Front Page</strong>.*?</header>', '', html, flags=re.S)
    html = re.sub(r'<header><strong>[^<]*</strong><time></time><b>Page \d+ / \d+</b></header>', '', html)
    html = re.sub(r'<div class="folio-line">\s*</div>', '', html)
    html = re.sub(r'<a class="paper-exit"([^>]+)>(?:← 上一欄|下一欄 →|← Previous section|Next section →)</a>', lambda m: '<a class="paper-exit"'+m[1]+'>'+('Related page' if 'lang="en' in html[:300] else '相關頁面')+'</a>', html)
    if 'data-paper=' in html:
        if '/assets/newspaper' not in html:
            html = html.replace('</head>', f'<link rel="stylesheet" href="/assets/newspaper.css?v={VERSION}">\n</head>')
        html = re.sub(r'<link\b[^>]*href="/assets/(?:tokens|fonts)\.css"[^>]*>\s*', '', html)
        if '/assets/paper.css?' not in html:
            html = html.replace('</head>', f'<link rel="stylesheet" href="/assets/paper.css?v={VERSION}">\n</head>')
    return related_links(html)

def related_links(html):
    if '<footer id="tb-footer"' not in html or 'class="related-links"' in html:
        return html
    pattern = r'<a class="paper-exit"([^>]+)>(?:相關頁面|Related page)</a>'
    links = []
    seen = set()
    for attrs in re.findall(pattern, html):
        path = re.search(r'href="([^"]+)"', attrs)
        if path and path[1] not in seen and len(links)<4:
            seen.add(path[1])
            links.append('<a class="paper-exit"'+attrs+'>'+path[1]+'</a>')
    if not links:
        return html
    html = re.sub(pattern, '', html)
    return html.replace('<footer id="tb-footer"', '<nav class="related-links" aria-label="Related">'+''.join(links)+'</nav><footer id="tb-footer"', 1)
