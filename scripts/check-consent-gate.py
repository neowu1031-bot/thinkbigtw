#!/usr/bin/env python3
"""CI gate: every HTML page that loads gtag.js must have the tb-consent Consent Mode block.
Exit 1 if any violations are found, so the PR fails.
"""
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]

# Pages that deliberately skip the consent block (operational tools, meeting rooms, etc.)
SKIP_PREFIXES = ('meeting/', 'clawland/', 'tbos/', 'v2/', 'puig/')

violations = []

for p in ROOT.rglob('*.html'):
    rel = p.relative_to(ROOT).as_posix()
    if any(rel.startswith(s) for s in SKIP_PREFIXES):
        continue
    text = p.read_text(encoding='utf-8')
    if 'gtag.js' not in text:
        continue
    # Redirect stubs don't need consent
    if 'http-equiv="refresh"' in text:
        continue
    if 'tb-consent' not in text:
        violations.append(rel)

if violations:
    print(f'FAIL: {len(violations)} page(s) load gtag.js without Consent Mode default:')
    for v in sorted(violations):
        print(' ', v)
    print()
    print('Fix: add the /*tb-consent*/ block to each page, or run:')
    print('  python3 scripts/fix_consent.py')
    sys.exit(1)

print(f'OK: all {sum(1 for p in ROOT.rglob("*.html") if "gtag.js" in p.read_text(encoding="utf-8", errors="ignore"))}'
      f' gtag pages have Consent Mode default.')
