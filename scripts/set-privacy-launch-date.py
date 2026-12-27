#!/usr/bin/env python3
"""
Set the privacy page launch date in all 6 places simultaneously.

Usage:
    python3 scripts/set-privacy-launch-date.py 2026-12-25

The placeholder TBLAUNCHDATE must appear exactly 6 times across the two
privacy pages (3 each). The script exits with an error if the count is
wrong or the two files are out of sync. Run from the repo root.

Check (CI runs this on every PR; it fails while the placeholder is still there,
so the page cannot be merged with "TBLAUNCHDATE" showing to visitors):
    python3 scripts/set-privacy-launch-date.py --check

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

def check():
    """CI 用：兩頁都不能留佔位字，六處日期要是同一天。失敗回 1。"""
    zh = Path(FILES[0]).read_text(encoding="utf-8")
    en = Path(FILES[1]).read_text(encoding="utf-8")
    bad = []
    for f, text in ((FILES[0], zh), (FILES[1], en)):
        if PLACEHOLDER in text:
            bad.append(f"{f}: still contains {PLACEHOLDER}. Run: python3 scripts/set-privacy-launch-date.py YYYY-MM-DD")
    llms = Path("llms-full.txt")
    if llms.exists() and PLACEHOLDER in llms.read_text(encoding="utf-8"):
        bad.append(f"llms-full.txt: still contains {PLACEHOLDER}. Run: python3 scripts/build-llms-full.py")
    if not bad:
        found = {}
        def grab(name, text, pattern, long_form=False):
            m = re.findall(pattern, text)
            if len(m) != 1:
                bad.append(f"{name}: expected exactly 1 match, found {len(m)}")
                return
            try:
                found[name] = (datetime.strptime(m[0], "%B %d, %Y") if long_form else datetime.strptime(m[0], "%Y-%m-%d")).date()
            except ValueError:
                bad.append(f"{name}: not a valid date: {m[0]}")
        grab("privacy.html dateModified", zh, r'"dateModified": "([^"]+)"')
        grab("privacy.html 更新日期", zh, r"更新日期：(\d{4}-\d{2}-\d{2})")
        grab("privacy.html 自…起", zh, r"自(\d{4}-\d{2}-\d{2})起，本公司不保存整段對話")
        grab("en dateModified", en, r'"dateModified": "([^"]+)"')
        grab("en Last updated", en, r"Last updated: ([A-Z][a-z]+ \d{1,2}, \d{4})", long_form=True)
        grab("en From…", en, r"From (\d{4}-\d{2}-\d{2}), we do not keep the full conversation")
        if not bad:
            effective = {found['privacy.html 自…起'], found['en From…']}
            updated = {date for key, date in found.items() if key.endswith(('dateModified', '更新日期', 'Last updated'))}
            if len(effective) != 1 or len(updated) != 1 or max(effective) > min(updated):
                bad.append("inconsistent privacy dates: " + str(found))
    if bad:
        for b in bad:
            print("FAIL privacy launch date: " + b, file=sys.stderr)
        sys.exit(1)
    print(f"PASS privacy dates: effective {min(effective)}, updated {min(updated)}")


def main():
    if len(sys.argv) == 2 and sys.argv[1] == "--check":
        check()
        return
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
    print("  3. Run: python3 scripts/set-privacy-launch-date.py --check")
    print("  4. Commit privacy.html + en/privacy/index.html + llms-full.txt")

if __name__ == "__main__":
    main()
