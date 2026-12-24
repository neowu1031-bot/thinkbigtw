#!/usr/bin/env python3
"""
Set the privacy page launch date in all 6 places simultaneously.

Usage:
    python3 scripts/set-privacy-launch-date.py 2026-12-25

The placeholder TBLAUNCHDATE must appear exactly 6 times across the two
privacy pages (3 each). The script exits with an error if the count is
wrong or the two files are out of sync. Run from the repo root.

The 6 places are:
  privacy.html:        dateModified (JSON-LD), 更新日期, 自TBLAUNCHDATE起
  en/privacy/index.html: dateModified (JSON-LD), Last updated, From TBLAUNCHDATE

Formats applied:
  dateModified, 更新日期, 自...起, From...  → YYYY-MM-DD (ISO 8601)
  Last updated                               → Month D, YYYY (English long)
"""
import sys
import re
from pathlib import Path
from datetime import datetime

PLACEHOLDER = "TBLAUNCHDATE"
FILES = ["privacy.html", "en/privacy/index.html"]
EXPECTED_TOTAL = 6

def main():
    if len(sys.argv) != 2:
        print("Usage: set-privacy-launch-date.py YYYY-MM-DD", file=sys.stderr)
        sys.exit(1)

    date_iso = sys.argv[1]
    try:
        dt = datetime.strptime(date_iso, "%Y-%m-%d")
    except ValueError:
        print(f"ERROR: date must be YYYY-MM-DD, got: {date_iso}", file=sys.stderr)
        sys.exit(1)

    # English long format: e.g. "December 25, 2026"
    date_en_long = dt.strftime("%B %-d, %Y")

    # Read both files and count occurrences
    contents = {}
    total = 0
    for f in FILES:
        p = Path(f)
        if not p.exists():
            print(f"ERROR: file not found: {f}", file=sys.stderr)
            sys.exit(1)
        text = p.read_text(encoding="utf-8")
        count = text.count(PLACEHOLDER)
        contents[f] = (text, count)
        total += count

    if total != EXPECTED_TOTAL:
        print(
            f"ERROR: found {total} '{PLACEHOLDER}' placeholders (expected {EXPECTED_TOTAL}).",
            file=sys.stderr,
        )
        for f, (_, c) in contents.items():
            print(f"  {f}: {c}", file=sys.stderr)
        print(
            "Check that no placeholder was manually replaced and that "
            "both files are on the correct branch.",
            file=sys.stderr,
        )
        sys.exit(1)

    # Verify each file has exactly 3
    for f, (_, c) in contents.items():
        if c != 3:
            print(
                f"ERROR: {f} has {c} placeholders (expected 3). "
                "Files are out of sync.",
                file=sys.stderr,
            )
            sys.exit(1)

    # Apply replacements
    for f, (text, _) in contents.items():
        if f == "en/privacy/index.html":
            # "Last updated: TBLAUNCHDATE" → English long format
            text = text.replace(f"Last updated: {PLACEHOLDER}", f"Last updated: {date_en_long}", 1)
        # All remaining occurrences → ISO format
        text = text.replace(PLACEHOLDER, date_iso)
        Path(f).write_text(text, encoding="utf-8")
        print(f"Updated {f}")

    print(f"Privacy launch date set to {date_iso} ({date_en_long}) in {EXPECTED_TOTAL} places.")
    print("Next steps:")
    print("  1. Run: python3 scripts/build-llms-full.py")
    print("  2. Run: python3 scripts/build-llms-full.py --check")
    print("  3. Commit privacy.html + en/privacy/index.html + llms-full.txt")

if __name__ == "__main__":
    main()
