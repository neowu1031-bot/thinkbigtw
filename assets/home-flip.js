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

const pages=[...book.querySelectorAll('.sheet')]
const bar=document.querySelector('#folio')
const links=[...bar.querySelectorAll('a')]
const arrows=bar.querySelectorAll('button')
const wide=matchMedia('(min-width:1000px)')
const quiet=matchMedia('(prefers-reduced-motion: reduce)')
const curl=document.createElement('div')
curl.id='curl'
curl.setAttribute('aria-hidden','true')
book.append(curl)
let index=0,turn,gesture,frame
pages.forEach((page,i)=>{page.tabIndex=-1;page.classList.add(i%2?'recto':'verso')})
const count=()=>wide.matches?2:1
const start=i=>i-i%count()
function show(i){
 index=i
 pages.forEach((page,j)=>{
  page.hidden=start(i)!==start(j)
  if(!page.hidden)page.scrollTop=0
  if(i===j)links[j].setAttribute('aria-current','page')
  else links[j].removeAttribute('aria-current')
  links[j].classList.toggle('open',!page.hidden)
 })
 arrows[0].disabled=start(i)===0
 arrows[1].disabled=start(i)+count()>=pages.length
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
 if (quiet.matches) {
  document.body.classList.remove('live')
  pages.forEach(page=>page.hidden=false)
  links.forEach(link=>link.removeAttribute('aria-current'))
  if(location.hash)document.getElementById(location.hash.slice(1))?.scrollIntoView()
  else if(index!==0)window.scrollTo(0,0)
  return
 }
 document.body.classList.add('live')
 const target=pages.findIndex(x=>'#'+x.id===location.hash)
 if(target>=0)show(target)
 else if(!location.hash)show(0)
 else{
  // 舊連結指到某一版裡面的段落時，先翻到那一版再捲過去
  const spot=document.getElementById(location.hash.slice(1))
  const home=pages.findIndex(x=>x.contains(spot))
  if(home>=0){
   if(pages[home].hidden)show(home)
   spot.scrollIntoView()
  }else if(pages[index].hidden)show(index)
 }
}
function commit(i){
 const lost=document.activeElement?.closest?.('.sheet')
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
 if(i<0||i>=pages.length||turn)return false
 if(start(i)===start(index)&&i===index){pages[i].scrollTop=0;return false}
 if(quiet.matches||start(i)===start(index)){commit(i);return false}
 const from=index,back=i<index
 const source=pages[start(index)+(back?0:count()-1)]
 const spread=wide.matches
 const scroll=pages.map(x=>x.scrollTop)
 const front=print(source,source.clientWidth,source.scrollTop)
 show(i)
 let behind=front
 if(spread){
  // 真報紙的背面印著下一版：右頁翻過去就是新跨頁的左頁
  const facing=pages[start(i)+(back?1:0)]
  behind=print(facing,facing.clientWidth,0)
  // 紙張蓋到之前，另一側仍是原本那一頁
  const low=Math.min(start(i),start(from)),high=Math.max(start(i),start(from))
  pages.forEach((page,j)=>page.hidden=j!==low&&j!==high+1)
  if(!back)pages[low].scrollTop=scroll[low]
  else pages[high+1].scrollTop=scroll[high+1]
 }
 const strips=[]
 for(let n=0;n<16;n++){
  const strip=document.createElement('div')
  strip.className='strip'
  const wrap=document.createElement('div')
  wrap.append((n>7?behind:front).cloneNode(true))
  strip.append(wrap)
  strips.push(strip)
 }
 curl.className=spread?'spread':''
 turn={from,to:i,back,strips,spread,p:0,scroll}
 curl.style.left=back?'0':spread?'50%':'0'
 curl.style.right=back&&spread?'50%':'0'
 curl.replaceChildren(...strips)
 book.inert=true
 return true
}
function print(page,width,top){
 const copy=page.cloneNode(true)
 copy.hidden=false
 copy.inert=true
 copy.querySelectorAll('script,canvas,source').forEach(x=>x.remove())
 copy.removeAttribute('id')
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
 if(link&&!quiet.matches){e.preventDefault();jump(links.indexOf(link))}
}
arrows.forEach((button,i)=>button.onclick=()=>{finish();jump(step(i?1:-1))})
book.addEventListener('click',e=>{
 const link=e.target.closest('.next')
 if(link&&!quiet.matches){e.preventDefault();jump(Number(link.hash.slice(2))-1)}
})
document.addEventListener('keydown',e=>{
 if(quiet.matches||e.target.closest('input,textarea,select,dialog,video')||e.altKey||e.ctrlKey||e.metaKey)return
 if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
  e.preventDefault()
  finish()
  jump(step(e.key==='ArrowLeft'?-1:1))
 }
})
book.addEventListener('pointerdown',e=>{
 finish()
 if(quiet.matches||turn||!e.isPrimary||e.button!==0||e.target.closest('input,button,summary,video'))return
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
  if(!prepare(step(Math.sign(dx)))){gesture=null;return}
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
wide.addEventListener('change',route)
quiet.addEventListener('change',route)
route()

const video=document.getElementById('fig1-video')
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
 sound.textContent=video.muted?'開聲音 Sound':'靜音 Mute'
}
pause.onclick=()=>{
 paused=!video.paused
 if(paused)video.pause()
 else video.play().catch(()=>{})
}
video.onplay=()=>pause.textContent='暫停 Pause'
video.onpause=()=>pause.textContent='播放 Play'

function loadHero(){
 if(quiet.matches)return
 const script=document.createElement('script')
 script.src='/assets/home-flip-hero.js?v=20261230'
 document.head.append(script)
}
window.addEventListener('load',loadHero,{once:true})
})()
