"""Verify that sync-site-chrome.py never modifies any file under bearsay/.

The test injects a deliberately stale non-bearsay page and a stale bearsay page
into a temporary copy of the repository, then runs sync-site-chrome.py --check.

Pass criteria:
  - Script exit code is 0 or 1 (not a crash).
  - Exit code is NOT 0 (would mean 0 pages to sync; cannot validate exclusion).
  - No path starting with bearsay/ appears in the candidate list.
  - The 'bearsay/' literal is present in the skip list inside sync-site-chrome.py.

Run from the repository root:
    python3 scripts/test_sync_bearsay_exclude.py

Exit 0 = PASS.  Exit 1 = FAIL.
"""
import shutil
import subprocess
import sys
import tempfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SYNC_SCRIPT = ROOT / 'scripts' / 'sync-site-chrome.py'

# Minimal HTML that has a <body> tag and no existing nav/footer — the script
# will want to inject chrome into it, making it a "stale" candidate.
_STALE_HTML = (
    '<!DOCTYPE html><html lang="zh-Hant">'
    '<head><meta charset="utf-8"><title>Test</title></head>'
    '<body><p>Content</p></body></html>'
)


def main():
    # --- Source assertion: skip list must contain 'bearsay/' ----------------
    script_src = SYNC_SCRIPT.read_text()
    if "'bearsay/'" not in script_src:
        print("FAIL: 'bearsay/' not found in sync-site-chrome.py skip list.")
        sys.exit(1)

    with tempfile.TemporaryDirectory() as tmpdir:
        tmp = Path(tmpdir)

        # Copy the data files the script needs.
        for rel in ('data/whatsapp.json', 'data/css-bundles.json'):
            src = ROOT / rel
            dst = tmp / rel
            dst.parent.mkdir(parents=True, exist_ok=True)
            shutil.copy2(src, dst)

        # Copy the sync script itself into scripts/ so ROOT resolves correctly.
        (tmp / 'scripts').mkdir()
        shutil.copy2(SYNC_SCRIPT, tmp / 'scripts' / 'sync-site-chrome.py')
        shutil.copy2(ROOT / 'scripts/language_pages.py', tmp / 'scripts/language_pages.py')

        # Create a stale non-bearsay page so --check always has work to report.
        (tmp / 'about').mkdir()
        (tmp / 'about' / 'index.html').write_text(_STALE_HTML)

        # Create a stale bearsay page — this MUST NOT appear in candidates.
        (tmp / 'bearsay' / 'privacy').mkdir(parents=True)
        (tmp / 'bearsay' / 'privacy' / 'index.html').write_text(_STALE_HTML)

        result = subprocess.run(
            [sys.executable, str(tmp / 'scripts' / 'sync-site-chrome.py'), '--check'],
            capture_output=True,
            text=True,
            cwd=str(tmp),
        )

        rc = result.returncode

        # rc >= 2 means the script crashed.
        if rc >= 2:
            print(f'FAIL: sync-site-chrome crashed (rc={rc}).')
            if result.stderr:
                print(result.stderr[:500])
            sys.exit(1)

        # rc == 0 means 0 pages to sync — the stale page was not picked up,
        # so either the script skipped everything or ran on the wrong tree.
        if rc == 0:
            print('FAIL: 0 pages to sync (rc=0); cannot validate exclusion.')
            sys.exit(1)

        # rc == 1: some pages need sync.  Check no bearsay/ path is listed.
        output_lines = (result.stdout + result.stderr).splitlines()
        bearsay_hits = [l for l in output_lines if l.startswith('bearsay/')]

        if bearsay_hits:
            print(f'FAIL: sync-site-chrome would modify {len(bearsay_hits)} bearsay/ file(s):')
            for line in bearsay_hits:
                print(f'  {line}')
            sys.exit(1)

        # Confirm the stale non-bearsay page does appear (sanity check).
        stale_hit = [l for l in output_lines if 'about/index.html' in l]
        if not stale_hit:
            print('FAIL: stale about/index.html did not appear in candidate list (sanity check).')
            sys.exit(1)

        print(
            f'PASS: 0 bearsay/ files in candidate list; '
            f'skip-list assertion OK; stale page detected correctly.'
        )
        sys.exit(0)


if __name__ == '__main__':
    main()
