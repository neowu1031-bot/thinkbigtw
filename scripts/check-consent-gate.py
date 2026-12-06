#!/usr/bin/env python3
"""CI gate: every HTML page that loads gtag must have the tb-consent Consent Mode block,
that block must appear BEFORE the gtag('config') call, and the block must be byte-identical
to the canonical copy in index.html.
Exit 1 if any violations are found, so the PR fails.

Changes vs previous version:
- I1: also detect pages loading via full googletagmanager.com/gtag/js URL
- I1: order check upgraded to regex-based position matching (avoids false positives)
- I1: canonical hash hardcoded as sentinel; mismatch means index.html changed unexpectedly
- I2: meeting/ image src URLs must be https:// or blob: (no mixed-content / bare relative paths)
- I3: /v2/ and meeting/ must not load Google Fonts from fonts.googleapis.com without consent wrapper
"""
import hashlib
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]

# Pages that deliberately skip the consent block (operational tools, meeting rooms, etc.)
SKIP_PREFIXES = ('meeting/', 'clawland/', 'tbos/', 'v2/', 'puig/', 'bearsay/', 'start/')

# ── Canonical block ────────────────────────────────────────────────────────────
# Hardcoded expected sha256 (I1 sentinel). If index.html changes the block,
# CI will fail here — update this constant and the canonical in index.html together.
# Last confirmed: 2026-12-06 (SITE agent, OL-79 consent PR)
_I1_EXPECTED_HASH = '10994916d36ae78b54f728574790b0b0b755c81e8cced080046f8533a8a89945'

_canonical_text = (ROOT / 'index.html').read_text(encoding='utf-8')
_canonical_match = re.search(r'/\*tb-consent\*/.+?\)\(\);', _canonical_text, re.DOTALL)
if not _canonical_match:
    print('FATAL: /*tb-consent*/ block not found in index.html — cannot run gate.')
    sys.exit(1)
CANONICAL_BLOCK = _canonical_match.group()
CANONICAL_HASH = hashlib.sha256(CANONICAL_BLOCK.encode()).hexdigest()

if CANONICAL_HASH != _I1_EXPECTED_HASH:
    print(
        f'FATAL (I1): index.html canonical block hash changed.\n'
        f'  Expected: {_I1_EXPECTED_HASH}\n'
        f'  Actual:   {CANONICAL_HASH}\n'
        f'  If this is intentional, update _I1_EXPECTED_HASH in scripts/check-consent-gate.py '
        f'and re-sync all pages.'
    )
    sys.exit(1)

# ── Detection pattern ────────────────────────────────────────────────────────
# Match either the short filename OR the full GTM URL pattern so we catch all load styles.
_GTAG_RE = re.compile(
    r'gtag\.js'                                      # short: gtag.js
    r'|googletagmanager\.com/gtag/js'                # full GTM URL
)

# ── Order check regex ────────────────────────────────────────────────────────
_CONSENT_RE  = re.compile(r'/\*tb-consent\*/')
_CONFIG_RE   = re.compile(r"gtag\('config'")

violations = []
order_violations = []
stale_violations = []

for p in ROOT.rglob('*.html'):
    rel = p.relative_to(ROOT).as_posix()
    if any(rel.startswith(s) for s in SKIP_PREFIXES):
        continue
    text = p.read_text(encoding='utf-8')
    if not _GTAG_RE.search(text):
        continue
    # Redirect stubs don't need consent
    if 'http-equiv="refresh"' in text:
        continue
    if 'tb-consent' not in text:
        violations.append(rel)
        continue
    # L1: verify tb-consent block appears BEFORE gtag('config') — use regex positions
    cm = _CONSENT_RE.search(text)
    gm = _CONFIG_RE.search(text)
    if gm and cm and cm.start() > gm.start():
        order_violations.append(rel)
        continue
    # L2: verify the block is byte-identical to the canonical copy
    m = re.search(r'/\*tb-consent\*/.+?\)\(\);', text, re.DOTALL)
    if not m:
        stale_violations.append(rel)
        continue
    page_hash = hashlib.sha256(m.group().encode()).hexdigest()
    if page_hash != CANONICAL_HASH:
        stale_violations.append(rel)

failed = False

if violations:
    print(f'FAIL: {len(violations)} page(s) load gtag/GTM without Consent Mode default:')
    for v in sorted(violations):
        print(' ', v)
    print()
    print('Fix: add the /*tb-consent*/ Consent Mode default block to each page.')
    print("The block must appear after `function gtag(){}` and before `gtag('config', ...)`.")
    print('See index.html for the canonical block content.')
    failed = True

if order_violations:
    print(f"FAIL: {len(order_violations)} page(s) have tb-consent block AFTER gtag('config'):")
    for v in sorted(order_violations):
        print(' ', v)
    print()
    print("Fix: move the /*tb-consent*/ block so it appears before gtag('config', ...).")
    failed = True

if stale_violations:
    print(f'FAIL: {len(stale_violations)} page(s) have a stale /*tb-consent*/ block')
    print(f'      (sha256 mismatch vs index.html canonical: {CANONICAL_HASH[:16]}...):')
    for v in sorted(stale_violations):
        print(' ', v)
    print()
    print('Fix: copy the /*tb-consent*/ block verbatim from index.html to each page.')
    failed = True

# ── I2: meeting/ image src must be https:// or blob: ────────────────────────
_IMG_SRC_RE = re.compile(r'''<img\b[^>]*\bsrc=['"]([^'"]+)['"]''', re.IGNORECASE)
img_violations = []
for p in ROOT.glob('meeting/**/*.html'):
    rel = p.relative_to(ROOT).as_posix()
    text = p.read_text(encoding='utf-8', errors='ignore')
    for m in _IMG_SRC_RE.finditer(text):
        src = m.group(1)
        if not (src.startswith('https://') or src.startswith('blob:') or src.startswith('data:')):
            img_violations.append(f'{rel}: {src[:80]}')

if img_violations:
    print(f'FAIL (I2): {len(img_violations)} meeting/ img src not https/blob/data:')
    for v in img_violations:
        print(' ', v)
    failed = True

# ── I3: /v2/ and meeting/ must not load bare Google Fonts without consent ────
_FONTS_RE = re.compile(r'fonts\.googleapis\.com')
fonts_violations = []
for prefix_dir in ('v2', 'meeting'):
    for p in ROOT.glob(f'{prefix_dir}/**/*.html'):
        rel = p.relative_to(ROOT).as_posix()
        text = p.read_text(encoding='utf-8', errors='ignore')
        if _FONTS_RE.search(text) and 'tb-consent' not in text:
            fonts_violations.append(rel)

if fonts_violations:
    print(f'FAIL (I3): {len(fonts_violations)} v2//meeting/ page(s) load Google Fonts without consent wrapper:')
    for v in sorted(fonts_violations):
        print(' ', v)
    print()
    print('Fix: wrap Google Fonts <link> inside the tb-consent gate or use a self-hosted subset.')
    failed = True

if failed:
    sys.exit(1)

gtag_count = sum(
    1 for p in ROOT.rglob('*.html')
    if _GTAG_RE.search(p.read_text(encoding='utf-8', errors='ignore'))
    and 'http-equiv="refresh"' not in p.read_text(encoding='utf-8', errors='ignore')
    and not any(p.relative_to(ROOT).as_posix().startswith(s) for s in SKIP_PREFIXES)
)
print(f'OK: all {gtag_count} gtag/GTM pages have Consent Mode default (order verified, block sha256 verified).')
