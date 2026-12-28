import {count} from './count.js';
import {drawCard,logo,PHOTO} from './card.js';
import * as T from 'three';import CFG from '../config.js';import {S} from './i18n.js';
export const UI={zh:{src:'地圖資料 © OpenStreetMap 貢獻者（ODbL）｜外觀為示意',rode:'這趟騎了',done:'還車完成',km:'公里',m:'公尺',min:'分',s:'秒',share:'存圖分享',again:'再騎一趟',site:'看 Think BIG 做了什麼'},en:{src:'Map data © OpenStreetMap contributors (ODbL) | Illustrative',rode:'I rode',done:'Bike returned',km:'km',m:'m',min:'min',s:'s',share:'Save and share',again:'Ride again',site:'See what Think BIG makes'}};
export function postcards(deps,core){const L=core.lang;let ended=false,blob=null,url='',trip=null;
 function take(cv){const r=deps.ride();if(!r?.R)return;const R=r.R,w=innerWidth,h=innerHeight,d=r.dpr,me=r.pl,[PW,PH]=PHOTO;
 const front=(()=>{let b=null;for(const o of [.42,-.42,.75,-.75,1.15,-1.15,1.7,-1.7,2.4,-2.4,3.1]){const a=me.a+o,x=me.x+Math.cos(a)*5.4,z=me.z+Math.sin(a)*5.4;let k=deps.world.W.cross(me.x,me.z,x,z,1);const blk=(q,R)=>{const u=((q.x-me.x)*(x-me.x)+(q.z-me.z)*(z-me.z))/29.2;return u>.1&&u<1.3&&Math.hypot(me.x+(x-me.x)*u-q.x,me.z+(z-me.z)*u-q.z)<R};for(const v of deps.life.cars||[])if(v.p&&blk(v,v.L*.5+.4))k*=.5;for(const t of r.dodge.trees)if(blk({x:t[0],z:t[1]},t[2]+.5))k*=.6;for(const q of deps.life.peds||[])if(blk(q,.6))k*=.8;const s=k-Math.abs(o)*.12;if(!b||s>b.s)b={s,k,a}}return b})();
 const hm=deps.scene.children.find(c=>c.isHemisphereLight);
  try{r.R.setPixelRatio(1);R.setSize(PW,PH,false);r.frame(1e-5);const c=r.cam.clone(),D=5.4*Math.max(.5,Math.min(1,front.k-.05));c.position.set(me.x+Math.cos(front.a)*D,1.75,me.z+Math.sin(front.a)*D);c.lookAt(me.x,1.12,me.z);c.fov=44;c.aspect=PW/PH;c.clearViewOffset();c.setViewOffset(PW,PH,0,PH*.1,PW,PH);c.updateProjectionMatrix();c.updateMatrixWorld();if(hm)hm.intensity*=1.7;R.render(deps.scene,c);cv.getContext('2d').drawImage(R.domElement,0,0,PW,PH);}catch(e){console.error('shot',e)}finally{hm.intensity/=1.7;R.setPixelRatio(d);R.setSize(w,h,false);r.frame(1e-5)}}
 const nm=s=>L()==='zh'?s.zh:s.en.replace(/，/g,', ').replace(/\s+/g,' '),base=()=>({lang:L(),name:CFG.name[L()],src:UI[L()].src,...core.map()});
 const out=c=>c.toBlob(b=>{if(!b||!ended)return;blob=b;if(url)URL.revokeObjectURL(url);url=URL.createObjectURL(b);$('#endi').src=url},'image/png');
 const hms=t=>{const U_=UI[L()],s=Math.round(t);return s<60?[[String(s),U_.s]]:[[String(Math.floor(s/60)),U_.min],...(s%60?[[String(s%60),U_.s]]:[])]};
 function paintTrip(){const t=trip,U_=UI[L()];drawCard($('#endc'),{...base(),photo:t.pic,notice:t.nyePhoto||t.nyeReturn?deps.notice():null,title:U_.rode,stat:[[(t.d/1000).toFixed(2),U_.km],...hms(t.t)],from:nm(t.from),to:nm(t.to),path:t.path});out($('#endc'))}
 const p_=x=>{const q=document.createElement('p');q.textContent=x;return q},ready=()=>Promise.all([document.fonts.ready,document.fonts.load('800 40px "Ride TC"'),logo.decode?.().catch(()=>{})]);
 function show(){const U_=UI[L()];if(!trip)return;ended=true;blob=null;$('#endsv').textContent=U_.share;$('#endw').textContent=U_.site;$('#endw').href=CFG.site[L()];
  if(trip){const t=trip,x=[`${nm(t.from)} ${L()==='zh'?'到':'to'} ${nm(t.to)}`,`${U_.rode} ${(t.d/1000).toFixed(2)} ${U_.km}`,hms(t.t).flat().join(' ')];$('#endt').textContent=U_.done;$('#endl').replaceChildren(...x.map(p_));$('#ends').textContent='';$('#endb').textContent=U_.again;$('#endn').textContent='';$('#endi').alt=x.join(L()==='zh'?'，':', ')}
  ready().then(()=>{if(ended)paintTrip()});if(!$('#end').classList.contains('on')){$('#end').classList.add('on');$('#endsv').focus({preventScroll:true})}}
 const closeCard=()=>{if(trip)hide()};
 function hide(){ended=false;trip=null;blob=null;$('#endi').removeAttribute('src');$('#end').classList.remove('on')}
 $('#endb').onclick=()=>{hide();core.rideAgain()};
 // 手機能直接分享就叫出分享選單（可選 IG 限動），不行就下載；IG 內建瀏覽器擋下載時，長按圖片也能存
 $('#endsv').onclick=async()=>{/* 圖還在畫就等它畫好，不要按了沒反應 */for(let i=0;i<60&&!blob&&ended;i++)await new Promise(f=>setTimeout(f,50));if(!blob)return;const f=new File([blob],'taipei-ride.png',{type:'image/png'});if(document.body.classList.contains('touch')&&navigator.canShare?.({files:[f]}))try{await navigator.share({files:[f]});return}catch(x){if(x.name==='AbortError')return}const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=f.name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),4000)};
 return {photo(t){t.pic=Object.assign(document.createElement('canvas'),{width:PHOTO[0],height:PHOTO[1]});take(t.pic);t.nyePhoto=!!deps.notice?.(true)},card(t){t.nyeReturn=!!deps.notice?.(true);trip=t;show()},closeCard,get lock(){return ended},redraw(){if(ended)show()}}
}
const $=s=>document.querySelector(s),B=document.body,zhOn=()=>document.documentElement.lang!=='en',tt=(k,v={})=>S[zhOn()?'zh':'en'][k].replace(/\{(\w+)\}/g,(_,q)=>v[q]);
export function setupStart(r){const st=r.stations,nm=s=>zhOn()?s.zh:s.en.replace(/，/g,', ').replace(/\s+/g,' '),live=s=>r.live?.[s.id],pins=$('#pins');let sel=null,picked=false,going=false,tw=null,stamp='',off=[0,0],lead=[],nextT=0,keyT=0,was='',box=null;
 const pick=(s,user)=>{sel=s;picked||=!!user;if(user)tw={x:s.x,z:s.z,d:Math.min(r.orbit.d,780)};nextT=0;card()};
 const available=s=>live(s)?.on&&live(s).b>0;
 const departure=()=>{
   if(available(sel))return sel;
   let best=sel,limit=400;
   for(const s of st){
     if(!available(s))continue;
     const d=Math.hypot(s.x-sel.x,s.z-sel.z);
     if(d<=limit){best=s;limit=d}
   }
   return best
 };
 const first=()=>{const c=(CFG.start||[]).map(id=>st.find(s=>s.id===id)).filter(Boolean);return c.find(s=>available(s)&&live(s).b>=3)||c[0]||st[0]};
 function card(){if(!picked&&!going)sel=first();const from=departure(),c=live(from),b=$('#start');starts.forEach((button,i)=>button.setAttribute('aria-pressed',String(sel.id===CFG.start[i])));$('#sn').textContent=nm(from);const num=(n,x)=>{const e=document.createElement('span'),k=document.createElement('b');k.textContent=n;e.append(k,x);return e};$('#sc').replaceChildren(...(c?[num(c.b,(zhOn()?'':' ')+tt('can')),num(c.e,(zhOn()?'':' ')+tt('dock'))]:[tt('nolive')]));$('#su').textContent=c?tt('upd',{t:String(c.at).slice(11,16)})+(innerWidth<761||innerHeight<521?(zhOn()?'｜':' | ')+tt('bsrc'):''):'';b.disabled=going;b.textContent=tt(going?'starting':c?.on&&c.b>0?'start':'walkStart');$('#chg').textContent=tt($('#pick').classList.contains('open')?'chgx':'chg')}
 const starts=CFG.start.map((id,i)=>{
   const s=st.find(v=>v.id===id)
   const b=document.createElement('button')
   b.className='sec'
   b.onclick=()=>{if(!going&&s){pick(s,true)}}
   b.disabled=!s
   return b
 })
 $('#starts').replaceChildren(...starts)

 const open=v=>{$('#pick').classList.toggle('open',v);$('#chg').setAttribute('aria-expanded',v);box=null;card();if(v&&!B.classList.contains('touch'))$('#q').focus()};
 $('#chg').onclick=()=>open(!$('#pick').classList.contains('open'));
 // 清單沿用 main.js 產生的那份，點了改成「選這站」，不直接出發
 $('#list').addEventListener('click',e=>{const li=e.target.closest('li');if(!li)return;e.stopPropagation();const f=$('#q').value.trim().toLowerCase(),s=st.filter(s=>!f||(s.zh+s.en).toLowerCase().includes(f))[[...li.parentNode.children].indexOf(li)];if(s){pick(s,true);open(false);$('#start').focus({preventScroll:true})}},true);
 $('#start').onclick=async()=>{if(going)return;going=true;count('start');card();const s=departure();try{await r.land(s,available(s)&&sel.id);await new Promise(f=>{const w=()=>r.state==='fly'?setTimeout(w,60):f();w()});if(r.state==='walk'&&available(s))r.borrow(s,true)}finally{going=false;open(false)}};
 // 選單
 const mn=v=>{B.classList.toggle('menu',v);$('#mn').setAttribute('aria-expanded',!!v)};$('#mn').onclick=()=>mn(!B.classList.contains('menu'));addEventListener('pointerdown',e=>{if(B.classList.contains('menu')&&!e.target.closest('#menu,#mn'))mn(false)},true);
 addEventListener('keydown',e=>{if(e.target.tagName==='INPUT')return;if(e.code==='Escape'&&B.classList.contains('menu')){mn(false);$('#mn').focus()}if(e.code==='KeyH'&&B.classList.contains('tour')){keyT=B.classList.contains('keys')?0:1e9;B.classList.toggle('keys',!!keyT)}});
 // 即時天氣：天空歸核心（ride.auto／ride.wx／ride.now），這裡只寫字。
 // 「現在」與觀測時間只在四件事都成立時出現：沒手動改、讀得到、兩小時內、有天氣文字。讀不到就只寫台北時間。
 const hm=ms=>new Date(ms+288e5).toISOString().slice(11,16),num=v=>Number.isFinite(v)&&v>-50&&v<60;let wxK='';
 const wxNow=()=>{const w=r.wx,o=w&&Date.now()-w.at;return w&&w.at&&o<72e5&&o>-9e5&&(typeof w.text==='string'?w.text&&!/^[-\d.]+$/.test(w.text):w.text?.zh)?w:null};
 const wxEn=w=>w.text?.en||w.textEn||(w.rain>.02?'Rain':w.fog>.3?'Fog':w.cloud<.3?'Clear':w.cloud<.75?'Partly cloudy':'Overcast');
 function weather(){const w=wxNow(),z=zhOn(),auto=!!r.auto,l=w&&auto?[z?(w.text.zh||w.text):wxEn(w),num(w.temp)?Math.round(w.temp)+'°C':'',(z?w.zh:w.en)||''].filter(Boolean).join(z?'　':', '):'',o=l?tt('obs',{h:hm(w.at)}):'',nm=tt(auto?(w?'now':'clk'):(w?'back':'sync')),sub=l?l+(z?'｜':' | ')+o:auto?hm(Date.now()):'',k=[l,o,nm,sub].join();const source=w&&auto?(z?'松山機場觀測 '+hm(w.at)+'（台北時間）':'Songshan Airport '+hm(w.at)+' Taipei time')+' · aviationweather.gov':
  auto?(z?'晴天示意':'Sample clear skies'):(z?'手動天氣示意':'Manual weather');
  $('#clk').textContent=hm(Date.now());
  $('#clw').textContent=l||source;
  $('#weatherSource').textContent=CFG.live.weather?source:'';
  $('#weatherSource').hidden=!CFG.live.weather;
  if(k===wxK)return;wxK=k;
  const b=$('#now');b.setAttribute('aria-pressed',auto);b.firstChild.textContent=nm;b.lastChild.textContent=sub;const x=$('#wx');x.hidden=!l;x.firstChild.textContent=l;x.lastChild.textContent=o}
 // 即時交通：核心給 ride.traffic={at}／null 與 ride.setTraffic(開關)；沒接上前開關不出現
 let tfK='';const tfOk=()=>{const o=Date.now()-(r.traffic?.at||0);return r.trafficOn!==false&&o<12e5&&o>-6e4?r.traffic:null};
 function traffic(){const d=(CFG.live.bus||CFG.live.road)&&tfOk(),on=r.trafficOn!==false,l=d?tt('tf',{h:hm(d.at)}):'',k=[l,on,zhOn(),!r.setTraffic].join();if(k===tfK)return;tfK=k;const b=$('#tfb');b.hidden=!r.setTraffic;b.textContent=tt('tfb');b.setAttribute('aria-pressed',on);const x=$('#tf');x.hidden=!l;x.textContent=l;const n=$('#noteS'),a=document.createElement('a');a.href='https://www.openstreetmap.org/copyright';a.target='_blank';a.rel='noopener';a.textContent='OpenStreetMap';n.replaceChildren(tt('osm'),a,' '+tt('noteS'))}
 $('#tfb').onclick=()=>{r.setTraffic?.(r.trafficOn===false);traffic()};setInterval(traffic,1000);traffic();addEventListener('ride-traffic',traffic);
 for(const p of r.idx.parks||[])p.en=p.en?.replace(/Da['’]an/,'Daan');
 new ResizeObserver(e=>document.documentElement.style.setProperty('--ft',e[0].target.offsetHeight+'px')).observe($('footer'));
 addEventListener('ride-sky',weather);setInterval(weather,1000);weather();
 // 站牌排法：畫面上 74×38 內的站合成一塊；離中心最近的 9 塊寫字，其餘縮成點。上一輪的代表站優先，鏡頭慢慢轉也不會跳
 const pool=[],v=new T.Vector3(),proj=s=>{v.set(s.x,8,s.z).project(r.cam);return v.z<1&&Math.abs(v.x)<1&&Math.abs(v.y)<1?[(v.x*.5+.5)*innerWidth,(-v.y*.5+.5)*innerHeight]:null};
 const mkPin=()=>{const b=document.createElement('button'),i=document.createElement('i');b.append(i);b.onclick=()=>{const p=b.pin;if(!p)return;if(p.m.length>1&&p.s!==sel){const n=p.m.length;tw={x:p.m.reduce((a,s)=>a+s.x,0)/n,z:p.m.reduce((a,s)=>a+s.z,0)/n,d:Math.max(260,r.orbit.d*.55)};picked=true}else pick(p.s,true)};pins.append(b);return b};
 function group(){const o=r.orbit,old=new Set(lead.map(p=>p.s)),V=[];box??=$('#pick').getBoundingClientRect();for(const s of st){const p=proj(s);if(!p||p[1]<98||p[1]>innerHeight-40||p[0]<44||p[0]>innerWidth-44||p[0]>box.left-24&&p[0]<box.right+24&&p[1]>box.top-8&&p[1]<box.bottom+30)continue;const d=Math.hypot(s.x-o.x,s.z-o.z);if(d>o.d*2.1)continue;V.push({s,p,m:[s],d:(s===sel?-1e6:0)+d*(old.has(s)?.8:1)})}V.sort((a,b)=>a.d-b.d);
  const N=[],w=innerWidth<761?64:78;for(const e of V){const h=N.find(q=>Math.abs(q.p[0]-e.p[0])<(q.s===sel?(pool.find(b=>b.pin?.s===sel)?.offsetWidth||190)/2+w*.5:w)&&Math.abs(q.p[1]-e.p[1])<42);h?h.m.push(e.s):N.push(e)}const cap=innerWidth<761?6:10;N.forEach((e,i)=>{e.dot=i>=cap});lead=N;
  const keep=new Map(pool.filter(b=>b.pin).map(b=>[b.pin.s,b])),free=pool.filter(b=>!N.some(e=>e.s===b.pin?.s));for(const b of free){b.pin=null;b.classList.remove('on');b.tabIndex=-1}for(const e of N){const b=keep.get(e.s)||free.pop()||(pool.push(mkPin()),pool.at(-1));b.pin=e;const c=live(e.s),me=e.s===sel,g=e.m.length>1&&!me,x=g?tt('pins',{n:e.m.length}):me?`${c?c.b+(zhOn()?'　':'  '):''}${nm(e.s).replace(/[（(].*$/,'').slice(0,zhOn()?12:26).trim()}`:c?String(c.b):'–',k=b.firstChild;if(k.textContent!==x){k.textContent=x;b.w=null}if(!me)k.style.removeProperty('--ax');b.className='on'+(me?' cur':g?' grp':!c?.b?' zero':'')+(e.dot&&!me?' dot':'');b.setAttribute('aria-label',g?x:nm(e.s));b.title=g?'':nm(e.s);b.tabIndex=0}}
 const stop=()=>tw=null;r.R.domElement.addEventListener('pointerdown',stop);r.R.domElement.addEventListener('wheel',stop,{passive:true});addEventListener('resize',()=>{box=null;nextT=0});
 let last=performance.now();const tick=now=>{requestAnimationFrame(tick);const dt=Math.min(.05,(now-last)/1000);last=now;const map=r.state==='map',tour=B.classList.contains('tour');
  // 起始頁把城市推到面板沒蓋住的地方；出發後慢慢回正
  const small=innerWidth<761,land=innerHeight<521&&innerWidth>innerHeight;if(map&&!box)box=$('#pick').getBoundingClientRect();const goal=map&&box?small&&!land?[0,Math.min(box.height*.5,innerHeight*.26)]:[-(box.right)*.5,0]:[0,0],e=was===''?1:Math.min(1,dt*3);off=off.map((a,i)=>a+(goal[i]-a)*e);const c=r.cam;if(Math.hypot(...off)>.6)c.setViewOffset(innerWidth,innerHeight,off[0],off[1],innerWidth,innerHeight);else if(c.view?.enabled)c.clearViewOffset();
  if(map&&tw){const o=r.orbit,k=1-Math.exp(-dt*4);o.x+=(tw.x-o.x)*k;o.z+=(tw.z-o.z)*k;o.d+=(tw.d-o.d)*k;if(Math.hypot(tw.x-o.x,tw.z-o.z)<2&&Math.abs(tw.d-o.d)<4)tw=null}
  const k=(r.live?Object.values(r.live)[0]?.at:'')+document.documentElement.lang+r.state;if(k!==stamp){stamp=k;box=null;nextT=0;starts.forEach((b,i)=>b.textContent=S[zhOn()?'zh':'en'].places[i]);card();weather();traffic()}
  if(map&&now>nextT){nextT=now+(tw?120:450);group()}if(map)for(const b of pool)if(b.pin){const p=proj(b.pin.s);if(p){let x=p[0];if(b.pin.s===sel){const h=(b.w??=b.offsetWidth/2)+8,c=Math.max(h,Math.min(innerWidth-h,x));b.firstChild.style.setProperty('--ax',`${Math.max(-h+18,Math.min(h-18,x-c))|0}px`);x=c}b.style.transform=`translate(${x.toFixed(1)}px,${p[1].toFixed(1)}px) translate(-50%,calc(-100% - 5px))`}}
  // 按鍵說明：剛開始騎亮 6 秒，H 再叫出來
  if(tour&&(was==='map'||was==='fly'||!was))keyT=now+6000+0,B.classList.add('keys');if(keyT&&keyT<1e9&&now>keyT){keyT=0;B.classList.remove('keys')}was=r.state;
  // 進公園時路牌寫公園名，不寫「巷弄與步道」
  if(tour&&$('#rn').textContent===tt('off')){const n=r.inNoRide(r.pl.x,r.pl.z);if(n){$('#rn').textContent=n[zhOn()?'zh':'en'];$('#re').textContent=''}}};
 sel=first();card();requestAnimationFrame(tick);return{pick,group,get sel(){return sel},get lead(){return lead}}}

