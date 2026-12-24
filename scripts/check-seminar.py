"""研討會場次一致性檢查：場次只准寫在 assets/seminar-schedule.js。
什麼時候用：改場次、改 /seminar/ 頁、改 nav.js 公告或彈窗之後；CI 每個 PR 也會跑。"""
import json,re,subprocess,sys
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
bad=[]
src=(ROOT/'assets/seminar-schedule.js').read_text()
first,last=(re.search(rf"var {k} = '(\d{{8}})'",src)[1] for k in ('FIRST','LAST'))
iso=lambda s:f'{s[:4]}-{s[4:6]}-{s[6:]}'
# 停播場次：官網和 LINE 客服要一樣，不然 LINE 會開放報名停播的那一場
skip=sorted(re.findall(r"'(\d{8})'",re.search(r"var SKIP = \[(.*?)\]",src)[1]))
wsrc=(ROOT/'workers/ai-proxy/src/line-webhook.js').read_text()
wm=re.search(r"export const SEMINAR_SKIP\s*=\s*\[(.*?)\]",wsrc)
if not wm or sorted(re.findall(r"'(\d{8})'",wm[1]))!=skip:bad.append('workers/ai-proxy/src/line-webhook.js: SEMINAR_SKIP 和 seminar-schedule.js 的 SKIP 不同')
for k,v in (('SEMINAR_FIRST',first),('SEMINAR_LAST',last)):
    if not re.search(rf"export const {k}\s*=\s*'{v}'",wsrc):bad.append(f'workers/ai-proxy/src/line-webhook.js: {k} 和 seminar-schedule.js 不同')
def check_form(f,s,needs):
    # 送出元件：要有真的 <script src>、檔案存在、場次檔排在表單程式前面（12/24 首頁漏載，報名表送不出去）
    got=[x.split('?')[0] for x in re.findall(r'<script\b[^>]*\bsrc="([^"]+)"',re.sub(r'(?s)<!--.*?-->','',s))]
    for need in needs:
        if need not in got:bad.append(f'{f}: 沒載入 {need}（報名表會送不出去）')
        elif not (ROOT/need.lstrip('/')).is_file():bad.append(f'{f}: {need} 檔案不存在')
    if all(n in got for n in needs) and [got.index(n) for n in needs]!=sorted(got.index(n) for n in needs):bad.append(f'{f}: 送出元件載入順序錯誤')
for f in ('seminar/index.html','en/seminar/index.html'):
    s=(ROOT/f).read_text()
    g=json.loads(re.search(r'(?s)<script type="application/ld\+json">(.*?)</script>',s)[1])['@graph']
    ev=next(n for n in g if n['@type']=='EventSeries')
    if ev['eventSchedule']['startDate']!=iso(first) or ev['eventSchedule']['endDate']!=iso(last) or not ev['startDate'].startswith(iso(first)) or not ev['endDate'].startswith(iso(last)):
        bad.append(f'{f}: EventSeries 日期和 seminar-schedule.js 不同')
    faq=next(n for n in g if n['@type']=='FAQPage')
    shown=[(q,a) for q,a in re.findall(r'<summary>([^<]*)</summary>\s*<p>([^<]*)</p>',s)]
    if shown!=[(q['name'],q['acceptedAnswer']['text']) for q in faq['mainEntity']]:bad.append(f'{f}: FAQPage 和畫面上的問答不同')
    check_form(f,s,('/nav.js','/assets/tb-intake-outbox.js','/assets/seminar-schedule.js','/seminar/seminar.js'))
home=(ROOT/'index.html').read_text()
check_form('index.html',home,('/assets/tb-intake-outbox.js','/assets/seminar-schedule.js'))
last_start=iso(last)+'T20:00:00+08:00'
if home.count(f'data-seminar-expiry="{last_start}"')!=1:bad.append('index.html: 報名區塊的截止時間不是最後一場')
if (ROOT/'nav.js').read_text().count(f"new Date('{last_start}')")!=2:bad.append('nav.js: 公告或彈窗的截止時間不是最後一場')
if "s.src = '/assets/tb-intake-outbox.js'" not in (ROOT/'nav.js').read_text():bad.append('nav.js: 沒載入 tb-intake-outbox.js（彈窗報名會送不出去）')
# 任何頁面都不准寫死「首場 日期」或第一場日期（結構化資料、隱私權政策除外）
stale=re.compile(r'首場[ ：:]*(?:20\d\d/)?\d{1,2}/\d{1,2}|first session,? (?:on )?[A-Z][a-z]{2} \d|[A-Z][a-z]{2} \d{1,2} first session')
for p in [*ROOT.rglob('*.html'),ROOT/'nav.js',ROOT/'seminar/seminar.js',ROOT/'llms.txt']:
    if any(x in p.parts for x in ('node_modules','.git','_site')) or p.name=='privacy.html':continue
    s=re.sub(r'(?s)<p class="seminar-accupass" data-seminar-until=.*?</p>','',p.read_text())
    if m:=stale.search(s):bad.append(f'{p.relative_to(ROOT)}: 寫死的場次日期「{m[0]}」')
# 客服知識與 llms.txt 寫的最後一場要和場次檔一致
ymd=f'{last[:4]}/{int(last[4:6])}/{int(last[6:])}'
for f in ('data/agent-kb/23-seminar.md','llms.txt'):
    if f'{ymd}' not in (ROOT/f).read_text():bad.append(f'{f}: 沒寫本系列最後一場 {ymd}（過期後客服仍會說每週三有場次）')
# 場次推算
js="""require(process.argv[1]);const n=t=>TBSeminar.next(new Date(t));const out=[
['2026-12-24T15:00:00+08:00','F'],['2026-12-30T19:59:59+08:00','F'],['2026-12-30T20:00:00+08:00','20270106'],
['2027-01-05T23:59:00+08:00','20270106'],['2027-01-07T00:00:00+08:00','20270113'],['2027-01-06T03:00:00+08:00','20270106'],
['2027-02-24T19:59:00+08:00','L'],['2027-02-24T20:00:00+08:00','']].filter(([t,w])=>n(t)!==(w==='F'?TBSeminar.first:w==='L'?TBSeminar.last:w));
if(TBSeminar.label('20270106')!=='2027/1/6（三）20:00'||TBSeminar.label('20270106',true)!=='Wed, Jan 6, 2027, 20:00 Taiwan time')out.push('label');
if(out.length){console.error(JSON.stringify(out));process.exit(1)}"""
r=subprocess.run(['node','-e',js,str(ROOT/'assets/seminar-schedule.js')],capture_output=True,text=True)
if r.returncode:bad.append('場次推算錯誤 '+r.stderr.strip()[:300])
if bad:sys.exit('FAIL seminar\n- '+'\n- '.join(bad))
print(f'PASS seminar: {iso(first)}～{iso(last)}')
