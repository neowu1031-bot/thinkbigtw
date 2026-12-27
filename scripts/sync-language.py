"""Generate canonical and alternate links from real pages."""
import re, sys
from language_pages import pages, routes

def save(file, before, after):
    if before != after:
        if '--check' in sys.argv:
            raise SystemExit(str(file))
        file.write_text(after)

for path, (file, html, lang) in pages.items():
    pair = routes.get(path, {lang: path})
    tags = {'canonical': path, 'zh-Hant' if lang == 'zh' else 'en': path}
    if len(pair) == 2:
        tags.update({'zh-Hant': pair['zh'], 'en': pair['en']})
    tags['x-default'] = pair.get('zh', path)
    links = []
    for key, url in tags.items():
        rel = 'canonical' if key == 'canonical' else f'alternate" hreflang="{key}'
        links.append(f'<link rel="{rel}" href="https://thinkbigtw.com{url}">')
    links.append('<link rel="stylesheet" href="/autolang.css">')
    links.append('<script defer src="/autolang.js"></script>')
    head, end, body = html.partition('</head>')
    assert end, path
    pattern = r'<link\b[^>]*(?:href="/autolang.css"|hreflang=|rel=["\']canonical)[^>]*>|<script defer src="/autolang.js"></script>'
    if not all(link in head for link in links) or len(re.findall(pattern,head)) != len(links):
        head = re.sub(pattern, '', head).rstrip()+'\n'+'\n'.join(links)+'\n'
    save(file, html, head+end+body)
print(len(routes)//2, 'pairs', len(pages), 'pages')
