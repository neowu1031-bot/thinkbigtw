"""Find language pairs in the static site."""
from pathlib import Path
import re

root = Path(__file__).resolve().parents[1]
pages = {}
for file in sorted(root.rglob('*.html')):
    rel = file.relative_to(root).as_posix()
    if rel.startswith(('meeting/', 'v2/', 'print/', 'tbos/', 'erp/', 'bearsay/', 'assets/',
                       'book/', 'gift/', 'start/', 'library/academy/', 'seminar/live/',
                       'en/seminar/live/', 'portfolio/erp-demo/', 'plaza/')):
        continue
    if not rel.endswith('index.html') and rel not in ('privacy.html', 'terms.html', 'refund.html'):
        continue
    html = file.read_text()
    lang = re.search(r'<html\b[^>]*\blang=["\'](zh|en)', html, re.I)
    if not lang or re.search(r'http-equiv=["\']refresh|noindex', html, re.I):
        continue
    path = '/' + rel.removesuffix('index.html')
    pages[path] = (file, html, lang[1].lower())

routes = {}
for path, (_, _, lang) in pages.items():
    if lang != 'en':
        continue
    zh = path.removeprefix('/en/') if path.startswith('/en/') else path.removesuffix('en/')
    zh = '/' + zh.lstrip('/')
    if zh.startswith(('/news/', '/qa/')):
        zh = '/library' + zh
    zh = {'/services/seo-geo/': '/services/ai-visibility/', '/terms/': '/terms.html',
          '/privacy/': '/privacy.html', '/refund/': '/refund.html'}.get(zh, zh)
    if zh in pages and pages[zh][2] == 'zh':
        assert zh not in routes, zh
        routes[zh] = routes[path] = {'zh': zh, 'en': path}

