"""Guard the on-demand seminar pages and legacy registration routes."""
import json
import re
from pathlib import Path

bad = []
for path in Path('.').rglob('*'):
    if path.suffix not in ('.html', '.js', '.txt') or 'node_modules' in path.parts:
        continue
    if any(part in str(path) for part in ('privacy.html', 'en/privacy/', 'seminar/gift/', 'workers/', 'scripts/')):
        continue
    text = path.read_text()
    if path.name == "llms-full.txt":
        text = re.sub(r"(?ms)^URL: https://thinkbigtw.com/(?:privacy.html|en/privacy/).*?(?=^---$|\Z)", "", text)
    if re.search(r'每週三|報名研討會|研討會報名|免費報名|報名說明會|seminar-schedule|'
                 r'np-seminar-bar|tb-seminar-(?:bar|modal)|seminar-block|seminar_signup|'
                 r'EventSeries|seminar and register|every Wednesday|weekly seminar|'
                 r'(?:register|sign up).{0,22}seminar|seminar.{0,22}(?:register|sign up)', text, re.I):
        bad.append(str(path))
for path in (Path('seminar/index.html'), Path('en/seminar/index.html')):
    page = path.read_text()
    videos = json.loads(Path('seminar/playlist.json').read_text())
    if (page.count('class="paper-leaf"') != 1 or '<iframe' in page or
            re.search(r'報名|參加禮|限定價格|register|registration|<form', page, re.I) or
            any(f'data-id="{v["id"]}"' not in page for v in videos) or
            page.count('"VideoObject"') != len(videos)):
        bad.append(str(path))
worker = Path('workers/ai-proxy/src/line-webhook.js').read_text()
if ('replyToLine(token, replyToken, SEMINAR_MESSAGE)' not in worker or
        re.search(r'handleSeminarSignup|seminarQuickReplyItem|kv.put\(seminarRegKey|nextSeminarSession', worker)):
    bad.append('LINE')
if bad:
    raise SystemExit('\n'.join(bad))
print('Seminar checks passed')
