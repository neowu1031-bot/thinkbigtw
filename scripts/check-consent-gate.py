#!/usr/bin/env python3
"""CI gate: every HTML page that loads gtag.js must have the tb-consent Consent Mode block,
that block must appear BEFORE the gtag('config') call, and the block must be byte-identical
to the canonical copy in index.html.
Exit 1 if any violations are found, so the PR fails.
"""
import hashlib
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]

# Pages that deliberately skip the consent block (operational tools, meeting rooms, etc.)
SKIP_PREFIXES = ('meeting/', 'clawland/', 'tbos/', 'v2/', 'puig/', 'bearsay/', 'start/')

# ── Canonical block ────────────────────────────────────────────────────────────
# Extract the /*tb-consent*/ IIFE from index.html and compute its sha256.
# Every gtag page must carry an identical copy.
_canonical_text = (ROOT / 'index.html').read_text(encoding='utf-8')
_canonical_match = re.search(r'/\*tb-consent\*/.+?\)\(\);', _canonical_text)
if not _canonical_match:
    print('FATAL: /*tb-consent*/ block not found in index.html — cannot run gate.')
    sys.exit(1)
CANONICAL_BLOCK = _canonical_match.group()
CANONICAL_HASH = hashlib.sha256(CANONICAL_BLOCK.encode()).hexdigest()

violations = []
order_violations = []
stale_violations = []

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
        continue
    # L2: verify the block is byte-identical to the canonical copy
    m = re.search(r'/\*tb-consent\*/.+?\)\(\);', text)
    if not m:
        stale_violations.append(rel)
        continue
    page_hash = hashlib.sha256(m.group().encode()).hexdigest()
    if page_hash != CANONICAL_HASH:
        stale_violations.append(rel)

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

if stale_violations:
    print(f'FAIL: {len(stale_violations)} page(s) have a stale /*tb-consent*/ block')
    print(f'      (sha256 mismatch vs index.html canonical: {CANONICAL_HASH[:16]}…):')
    for v in sorted(stale_violations):
        print(' ', v)
    print()
    print('Fix: copy the /*tb-consent*/ block verbatim from index.html to each page.')
    failed = True

if failed:
    sys.exit(1)

gtag_count = sum(
    1 for p in ROOT.rglob('*.html')
    if 'gtag.js' in p.read_text(encoding='utf-8', errors='ignore')
    and 'http-equiv="refresh"' not in p.read_text(encoding='utf-8', errors='ignore')
    and not any(p.relative_to(ROOT).as_posix().startswith(s) for s in SKIP_PREFIXES)
)
print(f'OK: all {gtag_count} gtag pages have Consent Mode default (order verified, block sha256 verified).')
