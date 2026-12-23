"""Generate consistent entities and article metadata from static visible content.
Run after content edits and again after the content commit, before deployment.
"""
import argparse,json,re,sys
from seo_common import ROOT,BASE,pages,git_date,BeautifulSoup
parser=argparse.ArgumentParser(description=__doc__)
parser.add_argument('--check',action='store_true',help='Compare generated graphs without writing any file; exit 1 on drift.')
parser.add_argument('--max-changes',type=int,default=50,help='Abort (without writing) if more than this many files would change. Default 50.')
args=parser.parse_args()
ORG=json.loads((ROOT/'data/seo-entity.json').read_text())
WEBSITE={'@type':'WebSite','@id':BASE+'#website','url':BASE,'name':'Think BIG','inLanguage':'zh-Hant','publisher':{'@id':ORG['@id']}}
EDITOR={'@type':'Organization','@id':BASE+'#editorial','name':'Think BIG 編輯部','parentOrganization':{'@id':ORG['@id']}}
LD=re.compile(r'<script\b[^>]*type=["\']application/ld\+json["\'][^>]*>(.*?)</script>',re.S|re.I)
article_urls=[u for p,u,s in pages() if '/guides/' in u and u!=BASE+'guides/' and '/glossary/' not in u]
def normalize(node):
 if isinstance(node,list):return [normalize(x) for x in node]
 if not isinstance(node,dict):return node
 if node.get('@type')=='Organization':return {'@id':ORG['@id']}
 if node.get('@type')=='WebSite':return {'@id':WEBSITE['@id']}
 if node.get('@type')=='PostalAddress':return {'@type':'PostalAddress','addressCountry':'TW'}
 result={k:normalize(v) for k,v in node.items()}
 if 'areaServed' in result or result.get('@type')=='Service':result['areaServed']='Worldwide'
 return result
# Collect (path, raw, result) pairs; write only after guard check passes
pending=[]
changed=[]
def save(p,raw,result):
 if result!=raw:
  changed.append(str(p.relative_to(ROOT)))
  pending.append((p,result))
for p,url,soup in pages():
 raw=p.read_text();nodes=[]
 for m in LD.finditer(raw):
  parsed=json.loads(m[1]);nodes.extend(parsed.get('@graph',[parsed]) if isinstance(parsed,dict) else parsed)
 nodes=[normalize(n) for n in nodes if n.get('@type') not in ('Organization','WebSite','WebPage','BreadcrumbList')]
 title=soup.title.get_text(strip=True)
 heading=BeautifulSoup(str(soup.h1),'html.parser') if soup.h1 else None
 if heading:
  for br in heading.select('br'):br.replace_with(' ')
 h1=re.sub(r'\s+',' ',heading.get_text()).strip() if heading else title
 desc=soup.find('meta',attrs={'name':'description'});desc=desc.get('content','') if desc else h1
 # Detect language from URL
 lang='en' if url.startswith(BASE+'en/') else 'zh-Hant'
 home_name='Home' if lang=='en' else '首頁'
 guides_name='Guides' if lang=='en' else '指南'
 enterprise_name='Enterprise AI' if lang=='en' else '企業導入'
 web={'@type':'WebPage','@id':url+'#webpage','url':url,'name':title,'description':desc,'inLanguage':lang,'isPartOf':{'@id':WEBSITE['@id']},'publisher':{'@id':ORG['@id']},'dateModified':git_date(p)}
 crumbs=[{'@type':'ListItem','position':1,'name':home_name,'item':BASE if lang=='zh-Hant' else BASE+'en/'}]
 if url!=BASE:
  if '/guides/' in url and url!=BASE+'guides/' and url!=BASE+'en/guides/':crumbs.append({'@type':'ListItem','position':2,'name':guides_name,'item':BASE+('en/guides/' if lang=='en' else 'guides/')})
  if '/enterprise/' in url and url!=BASE+'enterprise/' and url!=BASE+'en/enterprise/':crumbs.append({'@type':'ListItem','position':2,'name':enterprise_name,'item':BASE+('en/enterprise/' if lang=='en' else 'enterprise/')})
  crumbs.append({'@type':'ListItem','position':len(crumbs)+1,'name':h1,'item':url})
 web['breadcrumb']={'@id':url+'#breadcrumb'}
 breadcrumb={'@type':'BreadcrumbList','@id':url+'#breadcrumb','itemListElement':crumbs}
 for n in nodes:
  n.pop('@context',None)
  if n.get('@type')=='Article':
   # Preserve existing datePublished and headline; only use computed values as fallback
   orig_pub=n.get('datePublished') or git_date(p,True)
   orig_headline=n.get('headline') or h1
   n.update({'@id':url+'#article','headline':orig_headline,'description':desc,'author':{'@id':EDITOR['@id']},'publisher':{'@id':ORG['@id']},'image':[BASE+'assets/brand/thinkbig-og.jpg'],'datePublished':orig_pub,'dateModified':git_date(p),'inLanguage':lang,'mainEntityOfPage':{'@id':web['@id']},'isPartOf':{'@id':BASE+('guides/#collection' if '/guides/' in url else 'enterprise/#webpage')}})
  if n.get('@type')=='FAQPage' and '/harness/' in url:
   n['mainEntity']=[{'@type':'Question','name':d.summary.get_text(' ',strip=True),'acceptedAnswer':{'@type':'Answer','text':d.p.get_text(' ',strip=True)}} for d in soup.select('#faq details')]
  if n.get('@type')=='FAQPage' and soup.select('.faq details'):
   n['mainEntity']=[{'@type':'Question','name':d.summary.get_text(' ',strip=True),'acceptedAnswer':{'@type':'Answer','text':d.p.get_text(' ',strip=True)}} for d in soup.select('.faq details')]
  if n.get('@type')=='FAQPage' and soup.select('.faq-item'):
   # Visible copy is the source of truth; avoid a second, drifting answer text.
   # Support both .faq-q/.faq-a and <details>/<summary> patterns.
   items=[]
   for d in soup.select('.faq-item'):
    fq=d.select_one('.faq-q');fa=d.select_one('.faq-a')
    if fq and fa:
     items.append({'@type':'Question','name':re.sub(r'^Q[：:]\s*','',fq.get_text(' ',strip=True)),'acceptedAnswer':{'@type':'Answer','text':fa.get_text(' ',strip=True)}})
    elif d.name=='details' and d.find('summary'):
     q=d.find('summary').get_text(' ',strip=True)
     first_p=d.find('p')
     if first_p:items.append({'@type':'Question','name':q,'acceptedAnswer':{'@type':'Answer','text':first_p.get_text(' ',strip=True)}})
   if items:n['mainEntity']=items  # preserve original mainEntity if no items parsed
  if n.get('@type')=='CollectionPage':n['isPartOf']={'@id':WEBSITE['@id']}
 if url==BASE+'guides/':
  nodes=[n for n in nodes if n.get('@type')!='CollectionPage']
  nodes.append({'@type':'CollectionPage','@id':BASE+'guides/#collection','url':url,'name':title,'hasPart':[{'@id':u+'#article'} for u in article_urls]+[{'@id':BASE+'guides/glossary/#terms'}]})
 if '/glossary/' in url:
  nodes=[n for n in nodes if n.get('@type')!='DefinedTermSet']
  nodes.append({'@type':'DefinedTermSet','@id':url+'#terms','name':h1,'hasDefinedTerm':[{'@type':'DefinedTerm','name':d.find(['h2','h3']).get_text(),'description':d.select_one('.term-definition').get_text(),'inDefinedTermSet':{'@id':url+'#terms'}} for d in soup.select('section[id^="term-"]')]})
 org=ORG if url in (BASE,BASE+'about/') else {k:ORG[k] for k in ('@type','@id','name','url','logo','address','areaServed')}
 graph=[org,WEBSITE,web,breadcrumb]+([EDITOR] if any(n.get('@type')=='Article' for n in nodes) else [])+nodes
 data=json.dumps({'@context':'https://schema.org','@graph':graph},ensure_ascii=False,indent=2)
 script='<script type="application/ld+json">'+data+'</script>'
 # Replace the first block in place and remove any extra blocks. Do not consume
 # surrounding whitespace: metadata and script boundary newlines stay stable.
 matches=list(LD.finditer(raw))
 result=LD.sub(lambda m:script if m.start()==matches[0].start() else '',raw) if matches else raw.replace('</head>',script+'\n</head>')
 # Ensure guide byline matches author entity without changing article body.
 # Only add Chinese byline for Chinese-language Article pages.
 if any(n.get('@type')=='Article' for n in nodes) and lang=='zh-Hant':
  result=result.replace('Think BIG 編輯 ·','Think BIG 編輯部 ·')
  if 'Think BIG 編輯部' not in BeautifulSoup(LD.sub('',result),'html.parser').get_text():result=result.replace('</h1>','</h1><p class="note">Think BIG 編輯部</p>',1)
 if not soup.find('link',rel='canonical'):result=result.replace('</head>',f'<link rel="canonical" href="{url}">\n</head>')
 save(p,raw,result)
# Normalize pre-existing entities on retained historical pages too, without indexing them.
known={p for p,_,_ in pages()}
for p in ROOT.rglob('*.html'):
 if p in known:continue
 raw=p.read_text()
 def replace(m):
  data=json.loads(m[1])
  def fix(n):
   if isinstance(n,list):return [fix(x) for x in n]
   if not isinstance(n,dict):return n
   if n.get('@type')=='Organization' and ('Think BIG' in n.get('name','') or n.get('@id')==ORG['@id']):return {k:ORG[k] for k in ('@type','@id','name','url','logo','address','areaServed')}
   if n.get('@type')=='PostalAddress':return {'@type':'PostalAddress','addressCountry':'TW'}
   result={k:fix(v) for k,v in n.items()}
   if 'areaServed' in result or result.get('@type')=='Service':result['areaServed']='Worldwide'
   return result
  return '<script type="application/ld+json">'+json.dumps(fix(data),ensure_ascii=False,indent=2)+'</script>'
 result=LD.sub(replace,raw)
 save(p,raw,result)
# Guard: abort if too many files would change (indicates script error or unexpected drift)
if not args.check and len(changed)>args.max_changes:
 print(f'ERROR: {len(changed)} files would be changed (limit {args.max_changes}). Aborting without writing any file.',file=sys.stderr)
 print('Run with --check to review drift, or --max-changes N to raise the limit.',file=sys.stderr)
 sys.exit(1)
# Write all pending changes
if not args.check:
 for fp,content in pending:fp.write_text(content)
if args.check:
 if changed:
  print('FAIL SEO graph drift:\n'+'\n'.join(changed));sys.exit(1)
 print('PASS SEO graphs: no changes required; no files written')
else:print('SEO graphs synchronized:',len(list(pages())),'indexable pages;',len(changed),'files updated')
