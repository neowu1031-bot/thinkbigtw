(()=>{
const book=document.querySelector('main')
// The fold runs along the tangent to a half cylinder. Each band is a
// linear approximation of its projected arc, in screen coordinates.
// spread：跨頁翻頁，紙張以書脊為軸整張翻到另一側並攤平。
function mesh(w,h,p,back,gloss,n,spread){
 const tilt=(1-p)**2*.64+(spread?.025*(1-p):.025)
 const a=(back?-1:1)/Math.hypot(1,tilt),b=Math.abs(a)*tilt
 const start=back?-w*Math.abs(a):0,L=w*Math.abs(a)+h*b
 const r=Math.min(w,h)*(gloss?.09:.15)*Math.min(1,p*6)*(spread?Math.min(1,(1-p)*3):1)+.01
 const d=start+(1-p)*L+r*(Math.sin(Math.PI*p)*.65-(spread?0:p**4*2))
 const bands=[]
 function add(id,lo,hi,s,t,shade,reverse){
  if(hi<=start||lo>=start+L)return
  let points=[[0,0],[w,0],[w,h],[0,h]]
  for(const [bound,dir] of [[lo-.6,1],[hi+.6,-1]]){
   const next=[]
   let prev=points.at(-1)
   for(const v of points){
    const u=prev[0]*a+prev[1]*b-bound,z=v[0]*a+v[1]*b-bound
    if((u>=0)!=(z>=0))next.push(prev.map((x,i)=>x+(v[i]-x)*u/(u-z)))
    if(z*dir>=0)next.push(v)
    prev=v
   }
   points=next
   if(!points.length)return
  }
  const m=s-1
  bands.push({id,points,matrix:[1+m*a*a,m*a*b,m*a*b,1+m*b*b,t*a,t*b],shade,reverse})
 }
 add(0,start-1,d-r,1,0,0,false)
 for(let i=0;i<n;i++){
  const x=i/n,y=(i+1)/n,lo=d-r+2*r*x,hi=d-r+2*r*y
  const project=v=>d-r+2*r/Math.PI*Math.sin(Math.PI*v)
  const s=(project(y)-project(x))/(hi-lo)
  const light=Math.sin((x+y)*Math.PI/2)
  add(i+1,lo,hi,s,project(x)-s*lo,light*(gloss?-.52:-.24)+.14*(1-light)*y,i>=n/2)
 }
 add(n+1,d+r,start+L+1,-1,2*d,spread?.09*(1-p):.09,true)
 return {bands,a,b,edge:d-r+2*r/Math.PI,r}
}

const pages=[...book.querySelectorAll(':scope > .sheet, :scope > .paper-leaf')]
const bar=document.querySelector('#folio')
const links=[...bar.querySelectorAll('a')]
const arrows=bar.querySelectorAll('button:not(.paper-all)')
const wide=matchMedia('(min-width:1000px)')
const quiet=matchMedia('(prefers-reduced-motion: reduce)')
const curl=document.createElement('div')
curl.id='curl'
curl.setAttribute('aria-hidden','true')
book.append(curl)
let index=0,turn,gesture,frame,printing=false
const exits=[book.querySelector('.paper-exit[rel=prev]'),book.querySelector('.paper-exit[rel=next]')]
const full=bar.querySelector('.paper-all')
function editFront(){
 const front=book.querySelector('#p1 .paper-copy')
 if(!front||front.querySelector('.tb-hero3d')||document.body.dataset.paper==='home')return
 const en=document.documentElement.lang.startsWith('en')
 const type=document.body.dataset.paper
 const story=front.querySelector('.headline')
 if(type==='news'&&story){
  const fields=front.querySelectorAll('.dateline span:not(.dot)')
  const author=front.querySelector('.byline')
  const category=front.querySelector('.kicker')
  if(fields.length>=3&&author&&category){
   const line=document.createElement('div')
   line.className='story-credit'
   const [name,date]=author.textContent.split('|')
   line.textContent=[fields[2].textContent,date||fields[0].textContent,category.textContent,name].map(s=>s.trim()).join('・')
   story.after(line)
   front.classList.add('credited')
  }
 }
 const title=story||front.querySelector('.issue-list')||front.querySelector('h1:not(.np-plate-h)')
 const teacher=front.querySelector('.coach-hero-img')
 const captionNode=front.querySelector('.coach-hero-caption')
 if(teacher&&captionNode&&title){
  title.after(teacher,captionNode)
  return
 }
 if(!title||front.querySelector('.personal-card-art,.pp-gallery'))return
 const topics=[
  [/上網|連網|go online|internet access|network access/i,'筆電網路線與鑰匙','Laptop network cable and key'],
  [/排程|監控|schedul|monitoring|用量上限/i,'鬧鐘與監控螢幕','Alarm clock and monitor'],
  [/資安|攻擊|權限|expose to the internet|security|attack|permission/i,'上鎖的伺服器機櫃','Locked server rack'],
  [/客服|窗口|must not answer|customer service|support desk/i,'客服耳麥','Headset'],
  [/知識庫|文件|knowledge base|documents/i,'文件櫃與放大鏡','Files and magnifying glass'],
  [/發票|合約|invoice|contract/i,'單據與計算機','Invoices and calculator'],
  [/主機|本地|本機|地端|自己的電腦|own machines|local|server/i,'主機散熱風扇','Computer cooling fans'],
  [/城市|漫遊|曼谷|city|bangkok|tour/i,'路口的自行車','Bicycle at a crossing'],
  [/詐騙|冒名|匯款|scam|impersonation/i,'手機語音波形與警示牌','Phone waveform and warning sign'],
  [/會議|部門|meeting|department/i,'會議桌與筆記本','Meeting table and notebooks'],
  [/學習|上課|教學|guide|learning|course/i,'教室黑板與課本','Blackboard and textbooks'],
  [/^(關於|About) Think BIG/i,'台北街景與辦公桌','Taipei street and office desk']
 ]
 const used=new Set()
 function illustrate(heading,slot,lead){
  const key=topics.findIndex(([pattern])=>pattern.test(heading.textContent.trim()))
  if(key<0||used.has(key)){
   lead?.classList.add('paper-quote')
   return
  }
  used.add(key)
  const figure=document.createElement('figure')
  figure.className='paper-picture'
  const img=document.createElement('img')
  img.alt=topics[key][en?2:1]
  img.width=1240
  img.height=826
  img.loading='lazy'
  img.src=new URL('newsprint/'+(key+1)+'.webp',document.currentScript.src)
  const caption=document.createElement('figcaption')
  caption.textContent=en?'Illustration':'示意圖'
  figure.append(img,caption)
  slot.after(figure)
 }
 if(title.matches('.issue-list')){
  for(const heading of book.querySelectorAll('.issue-title')){
   illustrate(heading,heading,heading.closest('.issue')?.querySelector('.issue-deck'))
  }
 }else if(type==='news'||type==='guides'){
  illustrate(title,front.querySelector('.story-credit')||title,front.querySelector('.paper-copy p, .dek, .lead'))
 }
}
editFront()
// 只寫「轉第 N 版」的拿掉；有寫去哪裡的（來源、價格、條款）留著
for(const notice of book.querySelectorAll('.paper-notice')){
 const text=notice.textContent.trim()
 if(text.startsWith('→'))notice.remove()
 else notice.textContent=text.replace(/\s*·?\s*→\s*(轉|Continue on )/,(_,to)=>to==='轉'?'：':': ')
}
const words=typeof Intl.Segmenter==='function'?new Intl.Segmenter('zh-Hant',{granularity:'word'}):null
for(const heading of book.querySelectorAll('h1,h2,h3,h4,h5,h6,.headline,.q,.issue-title,.art-title')){
 const walk=document.createTreeWalker(heading,NodeFilter.SHOW_TEXT)
 const nodes=[]
 while(walk.nextNode())nodes.push(walk.currentNode)
 for(const node of nodes){
  if(!/[\p{Script=Han}？]/u.test(node.data))continue
  const parts=words?Array.from(words.segment(node.data),x=>x.segment):node.data.split(/(部門|方案|導入|助理|公司|工作)/)
  const fragment=document.createDocumentFragment()
  for(const part of parts){
   if(part.length>1&&part.length<=6&&/\p{Script=Han}/u.test(part)){
    const span=document.createElement('span')
    span.className='paper-word'
    span.textContent=part
    fragment.append(span)
   }else fragment.append(part)
  }
  node.replaceWith(fragment)
 }
}
for(const p of book.querySelectorAll('.paper-copy p,.np-story-body')){
 const value=p.textContent.trim()
 if(/^[“「『"‘(]*[a-z]/i.test(value))p.classList.add('paper-latin')
 if(value.length<=32&&(p.nextElementSibling?.matches('ol,ul')||/[：:]\s*(?:\[\d+\])?$/.test(value)))p.classList.add('list-lead')
}

const stamp=new Intl.DateTimeFormat(document.documentElement.lang,{dateStyle:'long',timeZone:'Asia/Taipei'}).format(new Date())
book.querySelectorAll('.paper-leaf > header time,.folio-line header time').forEach(t=>t.textContent=stamp)
function reveal(){
 clear()
 document.body.classList.remove('live')
 links.forEach(link=>link.hidden=false)
 gaps.forEach(gap=>gap.hidden=true)
 pages.forEach(page=>page.hidden=false)
}
window.addEventListener('beforeprint',()=>{printing=true;reveal()})
window.addEventListener('afterprint',()=>{printing=false;route()})
if(full) full.onclick=()=>{reveal();pages[index].scrollIntoView()}
document.addEventListener('keydown',e=>{
 if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='f')reveal()
},true)
pages.forEach((page,i)=>page.addEventListener('beforematch',()=>{show(i)}))
pages.forEach((page,i)=>{page.tabIndex=-1;page.classList.add(i%2?'recto':'verso')})
const english=document.documentElement.lang.startsWith('en')
const count=()=>wide.matches?2:1
const gaps=links.map(link=>{
 const gap=document.createElement('span')
 gap.textContent='…'
 gap.setAttribute('aria-hidden','true')
 gap.hidden=true
 link.before(gap)
 return gap
})
const names=links.map(link=>link.textContent.trim())
// 電腦版一次攤開兩版：同一面只給一個按鈕，手機維持一版一個
function paginate(i){
 const size=count(),groups=Math.ceil(links.length/size),at=Math.floor(i/size)
 let previous=-1
 links.forEach((link,j)=>{
  const g=Math.floor(j/size)
  const visible=j%size===0&&(g===0||g===groups-1||Math.abs(at-g)<=2)
  link.hidden=!visible
  gaps[j].hidden=!visible||g-previous<=1
  if(!visible)return
  previous=g
  const end=Math.min(links.length,j+size)
  const range=end-j>1?(j+1)+'–'+end:String(j+1)
  const titles=names.slice(j,end).map(name=>name.replace(/^\d+\s*/,'')).filter(Boolean)
  link.textContent=[range,titles.join(english?' / ':'・')].filter(Boolean).join(' ')
  link.setAttribute('aria-label',english?(end-j>1?'Pages ':'Page ')+range:'第 '+range+' 版')
  if(groups>7&&(g===0||g===groups-1)){
   link.textContent=english?(g?'Last':'First'):(g?'末':'首')
  }
 })
}
function expandDock(){
 document.body.classList.remove('paper-reading')
}
let dockTimer
pages.forEach(page=>{
 let last=0
 page.addEventListener('scroll',()=>{
  const current=page.scrollTop
  document.body.classList.toggle('paper-reading',current>last)
  last=current
  clearTimeout(dockTimer)
  dockTimer=setTimeout(expandDock,650)
 },{passive:true})
})
const edited=new WeakSet()
for(const event of ['input','change']){
 book.addEventListener(event,e=>{
  if(e.target.matches('input,select,textarea,[contenteditable]'))edited.add(e.target)
 },true)
}
// 頁面自己帶入的示範數字不算訪客填的內容
const preset=new WeakMap()
function notePreset(){
 for(const field of book.querySelectorAll('input,select,textarea'))if(!edited.has(field))preset.set(field,field.value)
}
notePreset()
window.addEventListener('load',notePreset,{once:true})
function hasEntry(field){
 if(edited.has(field))return true
 if(field.matches('input:not([type=checkbox],[type=radio]),select,textarea')&&preset.get(field)===field.value)return false
 if(field.matches('input[type=checkbox],input[type=radio]'))return field.checked!==field.defaultChecked
 if(field.matches('select'))return Array.from(field.options).some(option=>option.selected&&!option.defaultSelected&&option.index>0)
 return field.value!==field.defaultValue
}
function warnBeforeLeaving(url){
 const fields=book.querySelectorAll('input:not([type=hidden],[type=submit],[type=button],[type=reset]),select,textarea,[contenteditable]')
 if(!Array.from(fields).some(hasEntry))return false
 if(document.querySelector('.paper-warning[open]'))return true
 const dialog=document.createElement('dialog')
 dialog.className='paper-warning'
 const message=document.createElement('p')
 message.textContent=english?'Leaving may discard your entries.':'翻到另一份可能會清除已填內容。'
 const stay=document.createElement('button')
 const leave=document.createElement('button')
 stay.textContent=english?'Keep editing':'留在本頁'
 leave.textContent=english?'Leave anyway':'仍要翻頁'
 stay.onclick=()=>dialog.close()
 leave.onclick=()=>location.assign(url)
 dialog.append(message,stay,leave)
 document.body.append(dialog)
 dialog.onclose=()=>dialog.remove()
 dialog.showModal()
 stay.focus()
 return true
}
book.addEventListener('click',e=>{
 const exit=e.target.closest('.paper-exit')
 if(!exit||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey||!document.body.classList.contains('live'))return
 e.preventDefault()
 jump(exit.rel==='prev'?-1:pages.length)
})

const start=i=>i-i%count()
function show(i){
 index=i
 expandDock()
 paginate(i)
 pages.forEach((page,j)=>{
  if(start(i)!==start(j))page.setAttribute('hidden','until-found')
  else page.hidden=false
  if(!page.hidden)page.scrollTop=0
  if(start(i)===j||count()===1&&i===j)links[j].setAttribute('aria-current','page')
  else links[j].removeAttribute('aria-current')
  links[j].classList.toggle('open',!page.hidden)
 })
 arrows[0].disabled=start(i)===0&&!exits[0]
 arrows[1].disabled=start(i)+count()>=pages.length&&!exits[1]
 book.classList.toggle('last',arrows[1].disabled)
}
function clear(){
 cancelAnimationFrame(frame)
 window.removeEventListener('click',preventDragClick,true)
 curl.replaceChildren()
 curl.style.background=''
 book.inert=false
 turn=gesture=null
}
function route(){
 clear()
 if(printing)return
 document.body.classList.add('live')
 if(location.hash==='#last'){show(pages.length-1);return}
 const target=pages.findIndex(x=>'#'+x.id===location.hash)
 if(target>=0)show(target)
 else if(!location.hash)show(0)
 else{
  // 舊連結指到某一版裡面的段落時，先翻到那一版再捲過去
  let id=location.hash.slice(1)
  try{id=decodeURIComponent(id)}catch{}
  const spot=document.getElementById(id)
  const home=pages.findIndex(x=>x.contains(spot))
  if(home>=0){
   show(home)
   spot.scrollIntoView()
  }else show(index)
 }
}
function commit(i){
 if(turn?.url){const url=turn.url;cancel();location.assign(url);return}
 const lost=document.activeElement?.closest?.('.sheet,.paper-leaf')
 clear()
 show(i)
 if(lost||bar.contains(document.activeElement))pages[i].focus({preventScroll:true})
 history.pushState(null,'','#'+pages[i].id)
}
// 翻到一半又有新動作：先讓紙張落定，不吃掉這次點擊
function finish(){
 if(turn?.settling)turn.ok?commit(turn.to):cancel()
}
function cancel(){
 const {from,scroll}=turn
 clear()
 show(from)
 pages.forEach((x,j)=>x.scrollTop=scroll[j])
}
function prepare(i){
 finish()
 if(turn)return false
 if(i<0||i>=pages.length){
  const exit=exits[Number(i>=pages.length)]
  if(!exit)return false
  const url=exit.href+(i<0?'#last':'')
  if(warnBeforeLeaving(url))return false
  if(quiet.matches){location.assign(url);return false}
  const leaf=pages[i<0?start(index):pages.length-1]
  const front=print(leaf,leaf.clientWidth,leaf.scrollTop)
  const strips=makeStrips(front,front)
  const spread=wide.matches&&pages.length>1
  curl.className=spread?'spread':''
  curl.style.left=i<0||!spread?'0':'50%'
  curl.style.right=i<0&&spread?'50%':'0'
  curl.replaceChildren(...strips)
  turn={from:index,to:i,back:i<0,strips,spread,p:0,scroll:pages.map(x=>x.scrollTop),url}
  return true
 }
 if(start(i)===start(index)&&i===index){pages[i].scrollTop=0;return false}
 if(quiet.matches||start(i)===start(index)){commit(i);return false}
 const from=index,back=i<index
 const source=pages[Math.min(pages.length-1,start(index)+(back?0:count()-1))]
 const spread=wide.matches
 const scroll=pages.map(x=>x.scrollTop)
 const front=print(source,source.clientWidth,source.scrollTop)
 show(i)
 let behind=front
 if(spread){
  // 真報紙的背面印著下一版：右頁翻過去就是新跨頁的左頁
  const facing=pages[start(i)+(back?1:0)]||pages[i]
  behind=print(facing,facing.clientWidth,0)
  // 紙張蓋到之前，另一側仍是原本那一頁
  const low=Math.min(start(i),start(from)),high=Math.max(start(i),start(from))
  pages.forEach((page,j)=>page.hidden=j!==low&&j!==Math.min(pages.length-1,high+1))
  if(!back)pages[low].scrollTop=scroll[low]
  else if(pages[high+1])pages[high+1].scrollTop=scroll[high+1]
 }
 const strips=makeStrips(front,behind)
 curl.className=spread?'spread':''
 turn={from,to:i,back,strips,spread,p:0,scroll}
 curl.style.left=back?'0':spread?'50%':'0'
 curl.style.right=back&&spread?'50%':'0'
 curl.replaceChildren(...strips)
 book.inert=true
 return true
}
function makeStrips(front,behind){
 const strips=[]
 for(let n=0;n<16;n++){
  const strip=document.createElement('div')
  strip.className='strip'
  const wrap=document.createElement('div')
  wrap.append((n>7?behind:front).cloneNode(true))
  strip.append(wrap)
  strips.push(strip)
 }
 return strips
}
function print(page,width,top){
 // Keep the animated copy inert and never start a second player or embed.
 const holder=document.createElement('template')
 holder.content.append(holder.content.ownerDocument.importNode(page,true))
 const copy=holder.content.firstElementChild
 copy.querySelectorAll('iframe,object,embed,audio').forEach(el=>el.remove())
 copy.querySelectorAll('video').forEach(el=>{
  el.removeAttribute('src')
  el.removeAttribute('poster')
  el.removeAttribute('autoplay')
  el.preload='none'
 })
 const originals=page.querySelectorAll('img')
 copy.querySelectorAll('img').forEach((el,i)=>{
  const image=originals[i]
  el.removeAttribute('srcset')
  el.removeAttribute('src')
  if(!image?.naturalWidth)return
  const canvas=document.createElement('canvas')
  const scale=Math.min(1,1200/image.naturalWidth)
  canvas.width=image.naturalWidth*scale
  canvas.height=image.naturalHeight*scale
  try{
   canvas.getContext('2d').drawImage(image,0,0,canvas.width,canvas.height)
   el.src=canvas.toDataURL()
  }catch{
   // Cross-origin images cannot be read into a local snapshot.
   el.style.aspectRatio=image.naturalWidth+'/'+image.naturalHeight
  }
 })
 copy.hidden=false
 copy.inert=true
 copy.querySelectorAll('script,canvas,source').forEach(x=>x.remove())
 copy.removeAttribute('id')
 if(page.id==='p1')copy.classList.add('paper-front')
 copy.querySelectorAll('input,button,select,textarea').forEach(el=>el.disabled=true)
 copy.querySelectorAll('[id]').forEach(el=>el.removeAttribute('id'))
 copy.querySelector('.ready')?.classList.remove('ready')
 copy.style.width=width+'px'
 copy.style.padding=getComputedStyle(page).padding
 copy.style.setProperty('--offset',-top+'px')
 return copy
}
function draw(p){
 turn.p=p
 const {bands,edge,r,a,b}=mesh(curl.clientWidth,curl.clientHeight,p,turn.back,false,14,turn.spread)
 turn.strips.forEach((el,i)=>{
  const band=bands.find(x=>x.id===i)
  el.hidden=!band
  if(!band)return
  el.style.clipPath='polygon('+band.points.map(([x,y])=>x+'px '+y+'px').join(',')+')'
  el.style.transform='matrix('+band.matrix.join(',')+')'
  el.classList.toggle('back',band.reverse)
  const v=band.shade
  el.style.setProperty('--shade',v<0?'rgba(255,255,255,'+(-v)+')':'rgba(30,20,10,'+v+')')
 })
 curl.style.background='linear-gradient('+Math.atan2(a,-b)+'rad,transparent '+(edge-r)+'px,#24190c66 '+edge+'px,transparent '+(edge+r*1.4)+'px)'
}
function settle(ok,click){
 const p=turn.p
 let t
 turn.settling=true
 turn.ok=ok
 book.inert=false
 // 按鈕翻頁：慢起、過書脊加速、輕輕落下；手放開：接著手的位置走完
 const time=click?(turn.spread?760:600):240+320*Math.abs(Number(ok)-p)
 const ease=click?f=>f<.5?4*f**3:1-(2-2*f)**3/2:f=>1-(1-f)**3
 function tick(now){
  t??=now
  const f=Math.min(1,(now-t)/time)
  draw(p+(Number(ok)-p)*ease(f))
  if(f<1)frame=requestAnimationFrame(tick)
  else if(ok)commit(turn.to)
  else cancel()
 }
 frame=requestAnimationFrame(tick)
}
function jump(i){if(prepare(i)){draw(0);settle(true,true)}}
function step(dir){return start(index)+dir*count()}
bar.onclick=e=>{
 const link=e.target.closest('a')
 if(link&&document.body.classList.contains('live')&&!e.metaKey&&!e.ctrlKey){e.preventDefault();jump(links.indexOf(link))}
}
arrows.forEach((button,i)=>button.onclick=()=>{finish();jump(step(i?1:-1))})
book.addEventListener('click',e=>{
 const link=e.target.closest('.next,.paper-notice')
 if(link&&document.body.classList.contains('live')&&!e.metaKey&&!e.ctrlKey){e.preventDefault();jump(Number(link.hash.slice(2))-1)}
})
document.addEventListener('keydown',e=>{
 if(document.querySelector('dialog[open]')||!document.body.classList.contains('live')||e.target.closest('input,textarea,select,dialog,video,[contenteditable],form')||e.altKey||e.ctrlKey||e.metaKey)return
 if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
  e.preventDefault()
  finish()
  jump(step(e.key==='ArrowLeft'?-1:1))
 }
})
book.addEventListener('pointerdown',e=>{
 finish()
 if(!document.body.classList.contains('live')||turn||!e.isPrimary||e.button!==0||e.target.closest('form,input,textarea,select,button,summary,video,[contenteditable]'))return
 const rect=book.getBoundingClientRect()
 const corner=e.clientY>rect.bottom-64&&Math.min(e.clientX-rect.left,rect.right-e.clientX)<64
 if(!corner&&e.pointerType==='mouse')return
 // 滑鼠按住頁角時不要選到文字；點一下頁角（沒拖）也會翻頁
 const link=e.target.closest('a')
 if(corner&&e.pointerType==='mouse')e.preventDefault()
 gesture={x:e.clientX,y:e.clientY,id:e.pointerId,tap:corner&&!link&&(e.clientX-rect.left<64?-1:1)}
})
book.addEventListener('dragstart',e=>{if(gesture)e.preventDefault()})
window.addEventListener('pointermove',e=>{
 if(!gesture||e.pointerId!==gesture.id)return
 const dx=gesture.x-e.clientX,dy=gesture.y-e.clientY
 if(!turn){
  if(Math.abs(dy)>Math.abs(dx)&&Math.abs(dy)>8){gesture=null;return}
  if(Math.abs(dx)<12)return
  if(!prepare(step(Math.sign(dx)))){
   gesture=null
   return
  }
  window.addEventListener('click',preventDragClick,true)
 }
 draw(Math.max(0,Math.min(1,dx*(turn.back?-1:1)/curl.clientWidth)))
})
function preventDragClick(e){
 e.preventDefault()
 e.stopImmediatePropagation()
}
function release(e){
 if(!gesture||e.pointerId!==gesture.id)return
 const tap=gesture.tap
 gesture=null
 if(!turn&&tap&&e.type==='pointerup')jump(step(tap))
 else if(turn&&!turn.settling){
  setTimeout(()=>window.removeEventListener('click',preventDragClick,true),0)
  settle(e.type==='pointerup'&&turn.p>.25)
 }
}
window.addEventListener('pointerup',release)
window.addEventListener('pointercancel',release)
window.addEventListener('hashchange',route)
window.addEventListener('popstate',route)
wide.addEventListener('change',route)
quiet.addEventListener('change',route)
route()
if(document.documentElement.hasAttribute('data-preview')&&location.hash==='#half'&&prepare(count()))draw(.5)

function loadHero(){
 if(quiet.matches||!book.querySelector('.tb-hero3d canvas'))return
 const script=document.createElement('script')
 script.src='/assets/home-flip-hero.js?v=20261230'
 document.head.append(script)
}
window.addEventListener('load',loadHero,{once:true})
const video=document.getElementById('fig1-video')
if(!video)return
const pause=document.getElementById('fig1-pause')
const sound=document.getElementById('fig1-sound')
let paused=false
function updateVideo(visible){
 if(visible&&!quiet.matches&&!paused)video.play().catch(()=>{})
 else video.pause()
}
video.controls=quiet.matches
if(matchMedia('(min-width:901px)').matches)video.poster='/assets/video/tb-ad-v3a-54-poster.webp'
if('IntersectionObserver' in window){
 new IntersectionObserver(([entry])=>updateVideo(entry.isIntersecting),{threshold:.3}).observe(video)
}
quiet.addEventListener('change',()=>{
 video.controls=quiet.matches
 if(quiet.matches)video.pause()
})
sound.onclick=()=>{
 video.muted=!video.muted
 sound.textContent=video.muted?sound.dataset.on:sound.dataset.off
}
pause.onclick=()=>{
 paused=!video.paused
 if(paused)video.pause()
 else video.play().catch(()=>{})
}
video.onplay=()=>pause.textContent=pause.dataset.pause
video.onpause=()=>pause.textContent=pause.dataset.play

})()
