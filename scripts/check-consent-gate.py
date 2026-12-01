#!/usr/bin/env python3
"""CI gate: every HTML page that loads gtag.js must have the tb-consent Consent Mode block,
and that block must appear BEFORE the gtag('config') call.
Exit 1 if any violations are found, so the PR fails.
"""
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]

# Pages that deliberately skip the consent block (operational tools, meeting rooms, etc.)
SKIP_PREFIXES = ('meeting/', 'clawland/', 'tbos/', 'v2/', 'puig/', 'bearsay/', 'start/')

violations = []
order_violations = []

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
        continue
    # L1: verify tb-consent block appears BEFORE gtag('config')
    consent_pos = text.find('tb-consent')
    config_pos = text.find("gtag('config'")
    if config_pos != -1 and consent_pos > config_pos:
        order_violations.append(rel)

failed = False

if violations:
    print(f'FAIL: {len(violations)} page(s) load gtag.js without Consent Mode default:')
    for v in sorted(violations):
        print(' ', v)
    print()
    print('Fix: add the /*tb-consent*/ Consent Mode default block to each page.')
    print('The block must appear after `function gtag(){}` and before `gtag(\'config\', ...)`.')
    print('See index.html for the canonical block content.')
    failed = True

if order_violations:
    print(f'FAIL: {len(order_violations)} page(s) have tb-consent block AFTER gtag(\'config\'):')
    for v in sorted(order_violations):
        print(' ', v)
    print()
    print('Fix: move the /*tb-consent*/ block so it appears before gtag(\'config\', ...).')
    failed = True

if failed:
    sys.exit(1)

gtag_count = sum(
    1 for p in ROOT.rglob('*.html')
    if 'gtag.js' in p.read_text(encoding='utf-8', errors='ignore')
    and 'http-equiv="refresh"' not in p.read_text(encoding='utf-8', errors='ignore')
    and not any(p.relative_to(ROOT).as_posix().startswith(s) for s in SKIP_PREFIXES)
)
print(f'OK: all {gtag_count} gtag pages have Consent Mode default (order verified).')
