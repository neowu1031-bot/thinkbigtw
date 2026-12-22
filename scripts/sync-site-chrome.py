"""Synchronize static navigation/footer without rewriting page bodies or prices.
Run from the repository root: python3 scripts/sync-site-chrome.py
Use --nav-only to update marked navigation without touching footers or page bodies.
"""
from pathlib import Path
import re,json,sys
ROOT=Path(__file__).resolve().parents[1]
LINKS=[('企業導入','/enterprise/'),('AI 部門','/enterprise/departments/'),('導入流程','/enterprise/process/'),('資安承諾','/trust/'),('指南','/guides/'),('免費研討會','/seminar/'),('個人方案','/pricing/personal/')]
PERSONAL=('pricing/personal/','annual/','annual-pro/','annual-flagship/','solo-pro/','openclaw-starter/','hermes-starter/','dual-agent/','full-agent/','skill-pack/','gift/','lobster/','harness/','guides/openclaw-daizhuang/','guides/openclaw-safe/','guides/hermes-vs-openclaw/','guides/yuanduan-daizhuang/')
LOGO='<img src="/assets/brand/thinkbig-dark.png" width="1509" height="297" alt="Think BIG">'
def chrome():
 links=''.join(f'<a href="{url}"'+(' class="tb-personal-link"' if name=='個人方案' else '')+f'>{name}</a>' for name,url in LINKS)
 nav=f'''<!-- TB:NAV:START -->
<nav id="tb-nav" aria-label="主要導覽"><a class="tb-logo" href="/" aria-label="Think BIG 首頁">{LOGO}</a><div class="tb-links">{links}</div><details class="tb-menu"><summary>選單</summary><div class="tb-links">{links}</div></details></nav>
<!-- TB:NAV:END -->'''
 footer=f'''<!-- TB:FOOTER:START -->
<footer id="tb-footer"><div><a class="tb-f-logo" href="/" aria-label="Think BIG 首頁">{LOGO}</a><p>企業 AI Agent 導入與治理。<br>地端部署・流程整合・年度維運</p></div><div class="tb-f-links">{links}<a href="/book/">我想了解，請與我聯絡</a><a href="https://lin.ee/n5KW430" target="_blank" rel="noopener noreferrer">LINE 洽詢 ↗</a></div><div class="tb-copy"><span>© 2026 Think BIG・台灣</span><div class="tb-legal"><a href="/about/">關於 Think BIG</a><a href="/guides/glossary/">術語表</a><a href="/privacy.html">隱私權政策</a><a href="/terms.html">服務條款</a><a href="/contact/">聯絡我們</a><a href="/faq/">常見問題</a><a href="/tbos/en/" lang="en">English</a></div></div></footer>
<!-- TB:FOOTER:END -->'''
 return nav,footer
nav,footer=chrome()
bundles=json.loads((ROOT/'data/css-bundles.json').read_text())
def has_style(raw, source):
 if source in raw:return True
 return any(source in bundles.get(href,[]) for href in re.findall(r'href=["\']([^"\']+)["\']',raw))
# Operational tools, meeting/admin pages and historical English sales microsite
# keep their application layout. Brand image metadata is updated separately.
for p in ROOT.rglob('*.html'):
 rel=p.relative_to(ROOT).as_posix()
 if any(part.startswith('.') for part in p.relative_to(ROOT).parts):continue
 if rel.startswith(('meeting/','clawland/','tbos/','v2/','puig/')) or rel in ['og-image.html','google1d7d25342b26d0e8.html']:continue
 s=p.read_text()
 if '--nav-only' in sys.argv:
  updated=re.sub(r'<!-- TB:NAV:START -->.*?<!-- TB:NAV:END -->',lambda _:nav,s,flags=re.S)
  if updated!=s:p.write_text(updated)
  continue
 if '<body' not in s:continue
 s=re.sub(r'\n?<!-- TB:NAV:START -->.*?<!-- TB:NAV:END -->\s*','',s,flags=re.S)
 s=re.sub(r'\n?<!-- TB:FOOTER:START -->.*?<!-- TB:FOOTER:END -->\s*','',s,flags=re.S)
 s=re.sub(r'<footer\b[^>]*\bid="tb-footer".*?</footer>','',s,flags=re.S)
 # Consolidate generated website header only, leaving article headings/breadcrumbs intact.
 s=re.sub(r'(<body\b[^>]*>)',lambda m:m[1]+'\n'+nav,s,count=1)
 page_footer=footer
 if rel=='seminar/index.html':
  page_footer=footer.replace('href="/"','href="https://thinkbigtw.com/?utm_source=seminar&amp;utm_medium=website&amp;utm_campaign=seminar_20261230"').replace('https://lin.ee/n5KW430"','https://lin.ee/n5KW430?utm_source=seminar&amp;utm_medium=website&amp;utm_campaign=seminar_20261230"')
 s=s.replace('</body>',page_footer+'\n</body>')
 s=re.sub(r'<!-- TB:PERSONAL:START -->.*?<!-- TB:PERSONAL:END -->','',s,flags=re.S)
 if rel.startswith(PERSONAL):
  personal='<div class="tb-personal-context"><a href="/pricing/personal/">個人方案專區</a><span>個人 AI 助理與工作流程服務。</span></div>'
  s=s.replace('<!-- TB:NAV:END -->','<!-- TB:NAV:END --><!-- TB:PERSONAL:START -->'+personal+'<!-- TB:PERSONAL:END -->')
  if not has_style(s,'/assets/brand/personal.css'):s=s.replace('</head>','<link rel="stylesheet" href="/assets/brand/personal.css"></head>')
 if not has_style(s,'/assets/brand/chrome.css'):s=s.replace('</head>','<link rel="stylesheet" href="/assets/brand/chrome.css">\n</head>')
 if not has_style(s,'/assets/homesplit/apple.css'):s=s.replace('</head>','<link rel="stylesheet" href="/assets/homesplit/apple.css">\n</head>')
 if '/nav.js' not in s:s=s.replace('</body>','<script src="/nav.js" defer></script>\n</body>')
 p.write_text(s)
print('Static website navigation and footers synchronized.')
