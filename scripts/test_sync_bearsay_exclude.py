"""Verify that sync-site-chrome.py never modifies any file under bearsay/.

Run from the repository root:
    python3 scripts/test_sync_bearsay_exclude.py

Exit 0  = bearsay/ is correctly excluded (0 files would be changed).
Exit 1  = at least one bearsay/ file appears in the would-be change list.
"""
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SYNC_SCRIPT = ROOT / 'scripts' / 'sync-site-chrome.py'

def main():
    result = subprocess.run(
        [sys.executable, str(SYNC_SCRIPT), '--check'],
        capture_output=True,
        text=True,
        cwd=str(ROOT),
    )
    # --check exits 1 when there are pages that need sync; that is expected.
    # We only care whether any bearsay/ path appears in the output.
    output_lines = (result.stdout + result.stderr).splitlines()
    bearsay_hits = [l for l in output_lines if l.startswith('bearsay/')]
    if bearsay_hits:
        print(f'FAIL: sync-site-chrome would modify {len(bearsay_hits)} bearsay/ file(s):')
        for line in bearsay_hits:
            print(f'  {line}')
        sys.exit(1)
    else:
        print(f'PASS: 0 bearsay/ files in sync candidate list ({len(output_lines)} lines checked).')
        sys.exit(0)

if __name__ == '__main__':
    main()
