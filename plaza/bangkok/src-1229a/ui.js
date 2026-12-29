 
import * as T from 'three';import CFG from '../config-1229a.js';import {LINK} from './core/env.js';import {CITY,hm,local,rich} from './core/city.js';import {hold,rad} from './core/pin.js';import {S,WX} from './i18n.js';import {drawCard,logo,PHOTO} from './card.js';
const $=s=>document.querySelector(s),B=document.body,zhOn=()=>document.documentElement.lang!=='en',L=()=>zhOn()?'zh':'en',tt=(k,v={})=>S[L()][k].replace(/\{(\w+)\}/g,(_,q)=>v[q]),nm=s=>zhOn()?s.zh:s.en;
 
const wxNow=r=>{const w=r.wx,o=w&&Date.now()-w.at;return r.auto&&w&&w.at&&(w.src==='fcst'?Math.abs(o)<54e5:o<=54e5&&o>-9e5)&&w.text?w:null},srcOf=r=>{const w=wxNow(r);return w?[w.src==='fcst'?'fcst':'obs',hm(w.at)]:[r.auto?'none':'manual','']};
 
 
const wxLine=r=>{const w=wxNow(r);if(!w)return['',srcLine(r,'tag')]; const T=Number.isFinite(w.temp)?Math.round(w.temp)+'°C':'',k=(WX[w.text]||WX.cloudy)[zhOn()?0:1],s=[T,zhOn()?k:k.toLowerCase()].filter(Boolean).join(zhOn()?' ':', ');return w.src==='fcst'?[wxText(r),srcLine(r,'tag')]:[tt('wxn',{c:CITY.name[zhOn()?'zh':'en'],s}),srcLine(r,'tag')]};
const srcLine=(r,k)=>{const[s,h]=srcOf(r);return(k==='tag'?CITY.weather.tag:CITY.weather)[s][L()].replace('{h}',h)};
export const wxText=r=>{const w=wxNow(r);if(!w)return'';const T=Number.isFinite(w.temp)?Math.round(w.temp)+'°C':'';return[(WX[w.text]||WX.cloudy)[zhOn()?0:1],T].filter(Boolean).join(' ')};

 
export function setupCard(r){const shot=document.createElement('canvas');[shot.width,shot.height]=PHOTO;let on=false,blob=null,url='';
  
 function take(){if(CITY.footOnly)return takeStreet();if(r.pin||CITY.card?.dir!=null)return takePin();const R=r.R,me=r.pl,[PW,PH]=PHOTO,W=r.world.W,a0=me.a,v0=r.view,hm_=r.scene.children.find(c=>c.isHemisphereLight),i0=hm_?.intensity;let b=null;
  for(const o of[0,.25,-.25,.5,-.5,.8,-.8,1.2,-1.2,1.7,-1.7,2.4,-2.4,3.1]){const a=r.viewA+o,c=Math.cos(a),s=Math.sin(a),D=4.3;
   let k=Math.min(W.cross(me.x,me.z,me.x-c*D,me.z-s*D,1),r.life.camHit(me.x,me.z,me.x-c*D,me.z-s*D));for(const[x,z,q]of r.dodge.trees){const u=-((x-me.x)*c+(z-me.z)*s);if(u>.4&&u<D+.4&&Math.abs(-(x-me.x)*s+(z-me.z)*c)<q+.5)k*=.5}
   for(const p of r.life.peds)if(p.f){const u=-((p.x-me.x)*c+(p.z-me.z)*s);if(u>.3&&u<D+1&&Math.abs(-(p.x-me.x)*s+(p.z-me.z)*c)<.9)k*=.6}
   const far=Math.min(1,W.cross(me.x,me.z,me.x+c*60,me.z+s*60)*1.15),q=k*1.4+far-Math.abs(o)*.22;if(!b||q>b.q)b={q,a,k}}
  const c=Math.cos(b.a),s=Math.sin(b.a),D=4.3*Math.max(.55,Math.min(1,b.k-.04)),sd=.62;
  try{r.generic(1);me.a=b.a+Math.PI-.42;if(v0===1)r.setView(3);R.setPixelRatio(1);R.setSize(PW,PH,false);r.frame(1e-5);const m=r.cam.clone();m.clearViewOffset();
   m.position.set(me.x-c*D-s*sd*-1,1.62,me.z-s*D+c*sd*-1);m.lookAt(m.position.x+c*20,3.1,m.position.z+s*20);m.fov=52;m.aspect=PW/PH;m.near=.08;m.updateProjectionMatrix();m.updateMatrixWorld();if(hm_)hm_.intensity*=1.35;R.render(r.scene,m);shot.getContext('2d').drawImage(R.domElement,0,0,PW,PH)}
  catch(e){console.error('shot',e)}finally{r.generic(0);if(hm_)hm_.intensity=i0;me.a=a0;if(v0===1)r.setView(1);R.setPixelRatio(r.dpr);R.setSize(innerWidth,innerHeight,false);r.frame(1e-5)}}
  
 function takeStreet(){
  const R=r.R,[PW,PH]=PHOTO;
  try{
   R.setPixelRatio(1);R.setSize(PW,PH,false);
   const m=r.cam.clone();
   m.clearViewOffset();m.aspect=PW/PH;m.updateProjectionMatrix();
   R.render(r.scene,m);
   shot.getContext('2d').drawImage(R.domElement,0,0,PW,PH);
  }finally{R.setPixelRatio(r.dpr);R.setSize(innerWidth,innerHeight,false)}
 }
 function takePin(){const R=r.R,[PW,PH]=PHOTO,hm_=r.scene.children.find(c=>c.isHemisphereLight),i0=hm_?.intensity;try{r.generic(1);R.setPixelRatio(1);R.setSize(PW,PH,false);r.frame(1e-5);const o=CITY.card?.dir!=null?{h:CITY.card.dir,p:17,fov:64}:hold(r.pin,349,22,58,PW/PH),a=rad(o.h),e=o.p*Math.PI/180,m=r.cam.clone();m.clearViewOffset();if(CITY.card?.dir!=null)m.position.set(0,2.62,0);m.lookAt(m.position.x+Math.cos(a)*Math.cos(e),m.position.y+Math.sin(e),m.position.z+Math.sin(a)*Math.cos(e));m.fov=o.fov;m.aspect=PW/PH;m.near=.08;m.updateProjectionMatrix();m.updateMatrixWorld();if(hm_)hm_.intensity*=1.35;R.render(r.scene,m);shot.getContext('2d').drawImage(R.domElement,0,0,PW,PH)}
  catch(e){console.error('shot',e)}finally{r.generic(0);if(hm_)hm_.intensity=i0;R.setPixelRatio(r.dpr);R.setSize(innerWidth,innerHeight,false);r.frame(1e-5)}}
 function data(){const zh=zhOn(),w=r.where(),n=r.near,d=n?Math.hypot(n.x-r.pl.x,n.z-r.pl.z):1e9,near=d<70,D=local(r.skyNow()),mo=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'][D.getUTCMonth()],day=D.getUTCDate(),y=D.getUTCFullYear(),p2=v=>String(v).padStart(2,'0');
  const place=near?nm(n):w[0]||(n?nm(n):CITY.name[L()]),sub=CITY.card?.dir!=null?'':near?(zh?n.en:n.local||'')||w[0]:w[1];
  return{lang:L(),photo:shot,place,sub:sub===place?'':sub,city:srcLine(r,'tag'),date:zh?`${y} 年 ${D.getUTCMonth()+1} 月 ${day} 日`:`${day} ${mo} ${y}`,time:r.auto?hm(r.skyNow()):tt(r.tod),wx:wxText(r)||(!r.auto&&r.wet?tt('wet'):WX.clear[zh?0:1]),mark:[CITY.name.en,[`${p2(day)} ${mo.toUpperCase()}`,String(y)]],credit:CITY.creditCard[L()]}}
 async function open(){if(on||!B.classList.contains('play')||r.state==='fly'||r.state==='cab')return;on=true;blob=null;B.classList.remove('menu');take();r.lock=true;const o=data();$('#endt').textContent=tt('cardT');$('#endi').alt=tt('alt',{place:o.place,time:`${o.date} ${o.time}`,wx:o.wx||''}).replace(/[，,]\s*$/,'');$('#endsv').textContent=tt('share');$('#endb').textContent=tt('again');$('#endw').textContent=tt('site');$('#endw').href=CFG.site[L()];$('#end').classList.add('on');$('#endsv').focus({preventScroll:true});
  await Promise.all([document.fonts.ready,document.fonts.load('800 40px "Ride TC"'),logo.decode?.().catch(()=>{})]);if(!on)return;drawCard($('#endc'),o);$('#endc').toBlob(b=>{if(!b||!on)return;blob=b;if(url)URL.revokeObjectURL(url);url=URL.createObjectURL(b);$('#endi').src=url},'image/png')}
 function close(){if(!on)return;on=false;blob=null;r.lock=false;$('#endi').removeAttribute('src');$('#end').classList.remove('on');r.R.domElement.focus({preventScroll:true})}
 $('#pc').onclick=()=>open().catch(e=>{close();console.warn(e)});
 const card=document.createElement('button');card.id='menuCard';card.onclick=()=>$('#pc').click();
 $('#menu').prepend(card);$('#endb').onclick=close;$('#end').addEventListener('click',e=>{if(e.target===$('#end'))close()});addEventListener('keydown',e=>{if(e.code==='Escape'&&on){e.preventDefault();close()}});
  
 $('#endsv').onclick=async()=>{for(let i=0;i<60&&!blob&&on;i++)await new Promise(f=>setTimeout(f,50));if(!blob)return;const f=new File([blob],`${CITY.id}-postcard.png`,{type:'image/png'});if(B.classList.contains('touch')&&navigator.canShare?.({files:[f]}))try{await navigator.share({files:[f],title:'Think BIG CITY TOUR',text:'Think BIG CITY TOUR'});return}catch(x){if(x.name==='AbortError')return}const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=f.name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),4000)};
 return{open,close,take,shot,get on(){return on}}}

 
function uiTimer(fn){
 const id=setInterval(fn,1000);
 addEventListener('pagehide',e=>{if(!e.persisted)clearInterval(id)});
}
const cut=(t,n)=>{let w=0,o='';for(const c of t){w+=c.charCodeAt(0)>255?2:1;if(w>n)return o.trimEnd()+'…';o+=c}return o};
export function setupStart(r){const st=r.places,pins=$('#pins');let sel=null,going=false,tw=null,stamp='',off=[0,0],lead=[],nextT=0,keyT=0,was='',box=null;
 const pick=(s,user)=>{if(CITY.market&&user)r.preview(s);sel=s;if(user)touched=true;if(user){
  const o=r.orbit,v=CITY.mapViews?.[s.id];
  tw={x:s.x,z:s.z,d:Math.min(o.d,620)};
  if(v){
   const a=v.yaw-o.yaw;
   o.y0=o.yaw-Math.sin(r.clock*.07)*.1;
   Object.assign(tw,{yaw:o.yaw+Math.atan2(Math.sin(a),Math.cos(a)),pitch:v.pitch,d:innerWidth<innerHeight?v.dPhone:v.d});
   r.resumeOrbit();
  }
 }nextT=0;card()};
 const shut=()=>CITY.shutStart&&r.closed?.()?st.find(s=>s.id===CITY.shutStart):null;let touched=false,shutOn=false;const first=()=>shut()||CITY.start.map(id=>st.find(s=>s.id===id)).find(Boolean)||st[0];
 function card(){const b=$('#start');$('#sn').textContent=nm(sel);$('#sc').textContent=CITY.footOnly&&!zhOn()?'':CITY.market?sel.en:CITY.sub?nm(CITY.sub):zhOn()?sel.en:sel.local||'';$('#sc').hidden=!$('#sc').textContent||$('#sc').textContent===$('#sn').textContent;b.disabled=going;b.textContent=tt(going?'starting':'start');$('#chg').textContent=tt($('#pick').classList.contains('open')?'chgx':'chg')}
 const open=v=>{$('#pick').classList.toggle('open',v);$('#chg').setAttribute('aria-expanded',v);box=null;card();if(v&&!B.classList.contains('touch'))$('#q').focus()};
 $('#chg').onclick=()=>open(!$('#pick').classList.contains('open'));
  
 $('#list').addEventListener('click',e=>{const li=e.target.closest('li');if(!li||li.dataset.station)return;e.stopPropagation();const f=$('#q').value.trim().toLowerCase(),s=st.filter(s=>!f||(s.zh+s.en+(s.local||'')).toLowerCase().includes(f))[[...li.parentNode.children].indexOf(li)];if(s){pick(s,true);open(false);$('#start').focus({preventScroll:true})}},true);
 $('#start').onclick=async()=>{if(going)return;r.startSound();going=true;card();let ok;try{ok=await r.land(sel);await new Promise(f=>{const w=()=>r.state==='fly'?setTimeout(w,60):f();w()})}finally{going=false; ok===false?card():open(false)}};
 $('#lv').addEventListener('click',()=>open(true));
 const mn=v=>{if(v)$('#menuCard').textContent=$('#pc').textContent;B.classList.toggle('menu',v);$('#mn').setAttribute('aria-expanded',!!v)};$('#mn').onclick=()=>mn(!B.classList.contains('menu'));addEventListener('pointerdown',e=>{if(B.classList.contains('menu')&&!e.target.closest('#menu,#side'))mn(false)},true); addEventListener('click',e=>{if(e.target.closest('#pc,#view'))mn(false)});
 addEventListener('keydown',e=>{if(e.target.tagName==='INPUT'||document.querySelector('dialog[open]'))return;if(e.code==='Escape'&&B.classList.contains('menu')){mn(false);$('#mn').focus()}if(e.code==='KeyH'&&B.classList.contains('play')){keyT=B.classList.contains('keys')?0:1e9;B.classList.toggle('keys',!!keyT)}});
  
 let wxK='';function weather(){const w=wxNow(r),auto=!!r.auto,l=wxText(r),o=l?tt('obs',{h:hm(w.at)}):'',n=tt(auto?(l?'now':'clk'):(r.wx?.at?'back':'sync')),sub=auto?hm(r.skyNow())+(l?'　'+l:''):'',ln=wxLine(r),k=[l,o,n,sub,L(),srcOf(r),ln].join();if(k===wxK)return;wxK=k;const b=$('#now');b.setAttribute('aria-pressed',auto);b.firstChild.textContent=n;b.lastChild.textContent=sub;const x=$('#wx');x.hidden=!ln[1];x.firstChild.textContent=ln[0]&&zhOn()?ln[0]+'・':ln[0];x.lastChild.textContent=ln[1];for(const e of document.querySelectorAll('.wxl')){e.replaceChildren();rich(e,srcLine(r))}}
 const clock=()=>{const x=hm(r.skyNow());if($('#clk').textContent!==x)$('#clk').textContent=x;$('#clw').textContent=[wxText(r),srcLine(r,'tag')].filter(Boolean).join(' · ')};uiTimer(clock);clock()
 new ResizeObserver(e=>document.documentElement.style.setProperty('--ft',e[0].target.offsetHeight+'px')).observe($('footer'));
 addEventListener('ride-sky',weather);uiTimer(weather);weather();
  
 const pool=st.map(s=>{const b=document.createElement('button'),i=document.createElement('i');b.append(i);b.s=s;b.onclick=()=>pick(s,true);pins.append(b);return b}),v=new T.Vector3(),proj=s=>{v.set(s.x,14,s.z).project(r.cam);return v.z<1&&Math.abs(v.x)<1&&Math.abs(v.y)<1?[(v.x*.5+.5)*innerWidth,(-v.y*.5+.5)*innerHeight]:null};
 function group(){const o=r.orbit;box??=$('#pick').getBoundingClientRect();const V=[];
  const footer=$('footer').getBoundingClientRect();
  const left=footer.left+parseFloat(getComputedStyle($('footer')).paddingLeft);
  const right=footer.right-parseFloat(getComputedStyle($('footer')).paddingRight);
  const landscape=innerHeight<=520&&innerWidth>innerHeight;
  for(const b of pool){const p=proj(b.s),out=!p||p[1]<98||p[1]>innerHeight-40||p[0]<44||p[0]>innerWidth-44||landscape&&(p[0]<left+44||p[0]>right-44||p[1]>footer.top-24)||p[0]>box.left-24&&p[0]<box.right+24&&p[1]>box.top-8&&p[1]<box.bottom+30;b.classList.toggle('on',!out);b.tabIndex=out?-1:0;if(out)continue;const x=cut(nm(b.s),26);if(b.firstChild.textContent!==x){b.firstChild.textContent=x;b.w=null}b.setAttribute('aria-label',nm(b.s));V.push({b,p,w:(b.w??=b.firstChild.scrollWidth||90),d:(b.s===sel?-1e6:0)+Math.hypot(b.s.x-o.x,b.s.z-o.z)*(b.classList.contains('dot')?1.15:1)})}
  V.sort((a,b)=>a.d-b.d);const N=[];for(const e of V){const dot=e.b.s!==sel&&N.some(q=>Math.abs(q.p[0]-e.p[0])<(q.w+e.w)/2+10&&Math.abs(q.p[1]-e.p[1])<38);if(!dot)N.push(e);e.b.classList.toggle('dot',dot);e.b.classList.toggle('cur',e.b.s===sel)}lead=N}
 const stop=()=>tw=null;r.R.domElement.addEventListener('pointerdown',stop);r.R.domElement.addEventListener('wheel',stop,{passive:true});addEventListener('resize',()=>{box=null;nextT=0});
 let last=performance.now();const tick=now=>{requestAnimationFrame(tick);const dt=Math.min(.05,(now-last)/1000);last=now;const map=r.state==='map',play=B.classList.contains('play');
   
  if(map&&!shutOn&&!touched&&shut()){shutOn=true;pick(shut())}const small=innerWidth<761,land=innerHeight<521&&innerWidth>innerHeight;if(map&&!box)box=$('#pick').getBoundingClientRect();const goal=map&&box?small&&!land?[0,Math.min(box.height*.5,innerHeight*.26)]:[-(box.right)*.5,0]:[0,0],e=was===''?1:Math.min(1,dt*3);off=r.pin||CITY.view?[0,0]:off.map((a,i)=>a+(goal[i]-a)*e);const c=r.cam;if(Math.hypot(...off)>.6)c.setViewOffset(innerWidth,innerHeight,off[0],off[1],innerWidth,innerHeight);else if(c.view?.enabled)c.clearViewOffset();
  if(map&&tw){const o=r.orbit,k=1-Math.exp(-dt*4);o.x+=(tw.x-o.x)*k;o.z+=(tw.z-o.z)*k;o.d+=(tw.d-o.d)*k;
   if(tw.yaw!=null){
    o.y0+=(tw.yaw-o.y0)*k;
    o.pitch+=(tw.pitch-o.pitch)*k;
   }
   if(Math.hypot(tw.x-o.x,tw.z-o.z)<.05&&Math.abs(tw.d-o.d)<.05&&(tw.yaw==null||Math.abs(tw.yaw-o.y0)<.0001)){
    Object.assign(o,{x:tw.x,z:tw.z,d:tw.d});
    if(tw.yaw!=null)Object.assign(o,{y0:tw.yaw,pitch:tw.pitch});
    tw=null;
   }}
  const k=document.documentElement.lang+r.state;if(k!==stamp){stamp=k;box=null;nextT=0;wxK='';card();weather();clock()}
  if(map&&!CITY.footOnly&&now>nextT){nextT=now+(tw?120:450);group()}if(map)for(const b of pool)if(b.classList.contains('on')){const p=proj(b.s);if(p)b.style.transform=`translate(${p[0].toFixed(1)}px,${p[1].toFixed(1)}px) translate(-50%,calc(-100% - 5px))`}
   
  if(play&&(was==='map'||was==='fly'||!was)){keyT=now+6000;B.classList.add('keys')}if(keyT&&keyT<1e9&&now>keyT){keyT=0;B.classList.remove('keys')}was=r.state};
 sel=first();card();requestAnimationFrame(tick);return{pick,group,get sel(){return sel},get lead(){return lead}}}
{const w=()=>{const r=LINK.ride;if(r?.places?.length&&r.state!=='load'){setupStart(r);setupCard(r)}else requestAnimationFrame(w)};requestAnimationFrame(w)}
