"""SA2 automated test: verify /book/ CTA link exists in footer of all public pages.
Run from repository root: python3 scripts/test-footer-book-link.py
Exits 1 if any page is missing the link.
"""
from pathlib import Path
import sys

ROOT = Path(__file__).resolve().parents[1]

SKIP_PREFIXES = ('meeting/', 'clawland/', 'tbos/', 'v2/', 'puig/', 'book/', 'lab/')
SKIP_FILES = {'og-image.html', 'google1d7d25342b26d0e8.html', '404.html'}
# Pages where /book/ link is intentionally absent (non-brand pages)
INTENTIONAL_SKIP = set()

REQUIRED_FOOTER_MARKER = 'id="tb-footer"'
REQUIRED_LINK = 'href="/book/"'

failures = []
checked = 0

for p in sorted(ROOT.rglob('*.html')):
    rel = p.relative_to(ROOT).as_posix()
    if any(part.startswith('.') for part in p.relative_to(ROOT).parts):
        continue
    if any(rel.startswith(prefix) for prefix in SKIP_PREFIXES):
        continue
    if p.name in SKIP_FILES or rel in SKIP_FILES:
        continue
    if rel in INTENTIONAL_SKIP:
        continue
    s = p.read_text()
    if REQUIRED_FOOTER_MARKER not in s:
        continue  # Page doesn't use standard footer; skip
    checked += 1
    if REQUIRED_LINK not in s:
        failures.append(rel)

if failures:
    print(f"FAIL: {len(failures)} page(s) missing /book/ link in footer:")
    for f in failures:
        print(f"  - {f}")
    sys.exit(1)
else:
    print(f"PASS: {checked} pages checked, all have /book/ footer link.")
