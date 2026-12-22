"""Footer /book/ CTA check (style audit SA2, 2026-12-22).
Run from the repository root: python3 scripts/test-footer-book-link.py
Exit 0 = pass, 1 = fail. Read-only: never writes files.
Checks:
 1. sync-site-chrome.py Chinese footer template carries the /book/ link exactly once.
 2. Every Chinese page with a generated TB:FOOTER block has the /book/ link exactly once inside it.
 3. The hand-coded homepage footer has the /book/ link.
 4. English footers do not carry the Chinese CTA text.
"""
from pathlib import Path
import re, sys

ROOT = Path(__file__).resolve().parents[1]
LINK = '<a href="/book/">我想了解，請與我聯絡</a>'
SKIP = ('meeting/', 'clawland/', 'tbos/', 'v2/', 'puig/', 'bearsay/', 'start/')
EN = ('en/', 'portfolio/en/', 'portfolio/erp-demo/en/', 'portfolio/ai-agent/en/', 'portfolio/ai-agent/deck/en/')
BLOCK = re.compile(r'<!-- TB:FOOTER:START -->.*?<!-- TB:FOOTER:END -->', re.S)
fail = []

tpl = (ROOT / 'scripts/sync-site-chrome.py').read_text()
if tpl.count(LINK) != 1:
    fail.append(f'template: expected 1 /book/ link, found {tpl.count(LINK)}')

checked = 0
for p in sorted(ROOT.rglob('*.html')):
    parts = p.relative_to(ROOT).parts
    rel = p.relative_to(ROOT).as_posix()
    if any(x.startswith('.') for x in parts) or 'node_modules' in parts or rel.startswith(SKIP):
        continue
    blocks = BLOCK.findall(p.read_text())
    if len(blocks) != 1:
        continue
    is_en = rel.startswith(EN) or '/en/' in rel
    n = blocks[0].count(LINK)
    if is_en:
        if n:
            fail.append(f'{rel}: English footer carries Chinese CTA')
        continue
    checked += 1
    if n != 1:
        fail.append(f'{rel}: expected 1 /book/ link in footer, found {n}')

home = (ROOT / 'index.html').read_text()
if 'href="/book/"' not in home[home.rfind('<footer'):]:
    fail.append('index.html: homepage footer missing /book/ link')

if checked < 100:
    fail.append(f'only {checked} Chinese footers found; scan scope looks wrong')

if fail:
    print(f'FAIL ({len(fail)}):')
    for f in fail:
        print('  -', f)
    sys.exit(1)
print(f'PASS: template + {checked} Chinese footers + homepage footer carry /book/.')
