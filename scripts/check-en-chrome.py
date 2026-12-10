#!/usr/bin/env python3
"""English news/QA pages must not carry the Chinese-site chrome (LINE links, zh footer label).
Guards against new English pages copied from an old Chinese-site template."""
import re, sys, pathlib

ROOT = pathlib.Path(__file__).resolve().parent.parent
BAD = [
    (re.compile(r'(line\.me|lin\.ee|page\.line)', re.I), 'LINE link'),
    (re.compile(r'繁體中文(?!\s*</a>)'), 'zh footer label'),
]
bad = []
for d in ('en/news', 'en/qa'):
    for p in sorted((ROOT / d).glob('*/index.html')):
        t = p.read_text(encoding='utf-8')
        for rx, why in BAD:
            if rx.search(t):
                bad.append(f'{p.relative_to(ROOT)}: {why}')
if bad:
    print('English chrome check FAILED:')
    print('\n'.join(bad))
    sys.exit(1)
print('English chrome check OK')
