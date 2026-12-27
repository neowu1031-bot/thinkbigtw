 
 
 
import {LINK,LOCAL,P} from '../core/env.js';
export const id='promo';
const AFTER=120,KEY='plaza-note-day',SRC='/assets/seminar-schedule.js',Q='?utm_source=plaza&utm_medium=card',
 X={zh:{t:s=>`下一場免費線上研討會：${s}`,b:'看看在講什麼',x:'關閉',u:'https://thinkbigtw.com/seminar/'+Q},en:{t:s=>`Next free online seminar: ${s}`,b:'See what it covers',x:'Close',u:'https://thinkbigtw.com/en/seminar/'+Q}};
 
export const quiet=ms=>{const d=new Date(ms+252e5),k=(d.getUTCMonth()+1)*100+d.getUTCDate(),m=d.getUTCHours()*60+d.getUTCMinutes();return k===1231&&m>=1410||k===101&&m<=30};
export const day=ms=>{const d=new Date(ms);return`${d.getFullYear()}-${d.getMonth()+1}-${d.getDate()}`};
let mem='';const seen=t=>{if(mem===t)return true;try{return localStorage.getItem(KEY)===t}catch{return false}},mark=t=>{mem=t;try{localStorage.setItem(KEY,t)}catch{}};
 
const sched=()=>new Promise(r=>{if(globalThis.TBSeminar)return r(TBSeminar);const s=document.createElement('script'),z=v=>{clearTimeout(t);r(v)},t=setTimeout(()=>z(null),6e3);s.async=true;s.src=SRC;s.onload=()=>z(globalThis.TBSeminar||null);s.onerror=()=>z(null);document.head.append(s)});
 
export const when=(T,ms,en)=>{try{const n=T?.next(new Date(ms));return n&&T.label(n,en)||''}catch{return''}};
export function start({now=Date.now,after=LOCAL&&P.has('note')?+P.get('note')||0:AFTER}={}){if(seen(day(now())))return null;let sec=0,rode=false,was='',el=null,busy=false,last=performance.now(),lang='',T=null,gone=false;
 const text=()=>{const L=LINK.ride.lang==='en'?'en':'zh';if(L===lang)return;lang=L;const x=X[L],s=when(T,now(),L==='en');if(!s)return close();el.firstChild.textContent=x.t(s);const a=el.children[1];a.textContent=x.b;a.href=x.u;el.children[2].setAttribute('aria-label',x.x)};
 const close=()=>{gone=true;clearInterval(iv);if(!el)return;el.classList.remove('on');document.body.classList.remove('noted');setTimeout(()=>el.remove(),400)};
 const show=async()=>{busy=true;T=await sched();busy=false;if(!when(T,now()))return close();if(!free())return;mark(day(now()));
  el=document.createElement('aside');el.id='promo';const p=document.createElement('p'),a=document.createElement('a'),b=document.createElement('button');a.className='sec';a.target='_blank';a.rel='noopener';b.type='button';b.className='x';b.textContent='×';b.onclick=close;el.append(p,a,b);text();document.body.append(el);document.body.classList.add('noted');requestAnimationFrame(()=>requestAnimationFrame(()=>el.classList.add('on')))};
  
 const free=()=>LINK.ride?.state==='walk'&&!LINK.ride.lock&&!quiet(now())&&!document.hidden&&!document.body.classList.contains('menu')&&document.querySelector('#dest')?.hidden!==false&&!document.querySelector('dialog[open],#end.on');
 const iv=setInterval(()=>{const t=performance.now(),dt=Math.min(1,(t-last)/1e3),s=LINK.ride?.state;last=t;if(gone||document.hidden)return;if(s==='walk'||s==='cab')sec+=dt;if(was==='cab'&&s==='walk')rode=true;was=s;
  if(el){text();if(s!=='walk'||quiet(now()))close();return}if(!busy&&(rode||sec>=after)&&free())show()},500);
 addEventListener("pagehide",e=>{if(!e.persisted)close()});
 return{close,get shown(){return!!el&&!gone},get sec(){return sec}}}
