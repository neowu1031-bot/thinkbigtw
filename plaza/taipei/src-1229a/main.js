import {comedy} from "./mods/comedy.js";
import {load as loadWeather} from './mods/airport.js';
import * as T from 'three';import {U,Mirror} from './core/fx.js';import {materials,M} from './core/materials.js';import {World} from './core/world.js';import * as light from './mods/light.js';import * as facades from './mods/facades.js';import * as shops from './mods/shops.js';import * as trees from './mods/trees.js';import * as street from './mods/street.js';import * as parks from './mods/parks.js';import {connectWeather} from './mods/wear.js';import {postcards,setupStart} from './tour.js';import {turn,bikeRate,axis,follow,recenter,dragUnits} from './steer.js';import {Life,Signals,Crowd,pedGeo,look as adultLook} from './mods/life.js';import {Q,pick,steps,phoneSteps} from './mods/tiers.js';import {tower,sysHall} from './landmarks.js';import {inRing} from './core/geo.js';import * as edge from './mods/edge.js';import {PHOTO} from './card.js';import {count} from './count.js';
let eg=0,fm=1;const roadLog=new Map();
import {Rider,parkedBike,farBike,dockGeo,kioskGeo} from './rider.js';
import CFG from '../config.js';import {S,ABOUT} from './i18n.js';
import {EffectComposer} from '../vendor/pp/EffectComposer.js'; import {RenderPass} from '../vendor/pp/RenderPass.js'; import {UnrealBloomPass} from '../vendor/pp/UnrealBloomPass.js'; import {OutputPass} from '../vendor/pp/OutputPass.js';
const $=s=>document.querySelector(s),P=new URLSearchParams(location.search),touch=matchMedia('(pointer:coarse)').matches||P.has('touch');
const tier=pick(P,touch),q=Q[tier],{sky,sun,hemi,setTOD}=light;
document.body.classList.toggle('touch',touch);
let lang=P.get('lang')||'zh',tod=P.get('t')||'dusk',wet=P.get('wet')==='1';const t=k=>S[lang][k];
const canvas=$('#c'),R=new T.WebGLRenderer({canvas,antialias:!q.bloom,stencil:true,powerPreference:'high-performance'});R.toneMapping=T.ACESFilmicToneMapping;R.shadowMap.enabled=!!q.shadow;R.shadowMap.type=T.PCFShadowMap;R.info.autoReset=false;
const scene=new T.Scene(),cam=new T.PerspectiveCamera(58,1,.08,12000);scene.add(sky,sun,sun.target,hemi);sky.layers.enable(1);
if(q.shadow){sun.castShadow=true;sun.shadow.mapSize.set(q.shadow,q.shadow);sun.shadow.bias=-.0003;sun.shadow.normalBias=.2}
let shF=0,glowM,fogD0=.001,dpr=Math.min(devicePixelRatio,q.dpr),comp,bloom,mir;const headL=new T.SpotLight(0xffe6bf,0,26,.5,.7,1.4);scene.add(headL,headL.target);
function size(){const w=innerWidth,h=innerHeight;R.setPixelRatio(dpr);R.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix();if(q.bloom){if(!comp){comp=new EffectComposer(R,new T.WebGLRenderTarget(w*dpr,h*dpr,{type:T.HalfFloatType,samples:q.msaa,stencilBuffer:true}));comp.addPass(new RenderPass(scene,cam));bloom=new UnrealBloomPass(new T.Vector2(w/2,h/2),.3,.55,1);comp.addPass(bloom);comp.addPass(new OutputPass())}comp.setPixelRatio(dpr);comp.setSize(w,h);bloom.setSize(w*dpr/3,h*dpr/3);}if(q.refl){mir??=new Mirror(8,8);mir.rt.setSize(w*q.refl|0,h*q.refl|0)}}
size();addEventListener('resize',size);
/* 天空有兩種：手動（tod＋wet）與「現在的台北」（auto：照時間與即時天氣連續變化）。測試用 at=、wx= 固定 */
const WXP={clear:{cloud:.12},partly:{cloud:.5},cloudy:{cloud:1},rain:{cloud:1,rain:.55,fog:.12,wind:4},storm:{cloud:1,rain:1,fog:.3,wind:10},fog:{cloud:.85,fog:.9,wind:.5},wet:{cloud:.55,wet:.75}};
const AT=P.get('at')?Date.parse(P.get('at')+(/[zZ]|[+-]\d\d:\d\d$/.test(P.get('at'))?'':'+08:00')):NaN,skyNow=()=>Number.isFinite(AT)?AT:Date.now();
let auto=!P.has('t')&&!P.has('wet'),wx=WXP[P.get('wx')]||WXP.clear,skyN=0,skyT=0;
const env=(first=true)=>{const c=auto?light.setSky(skyNow(),wx,scene,R,first):setTOD(tod,scene,R,wet),n=c.night;skyN++;skyT=performance.now();fogD0=U.uFogD.value;glowM?.night(n);trees.night(n>.75);if(!auto)U.uWind.value.set(-.6,.8,1.5);else U.uWind.value.z=wx?.wind??1.5;if(bloom){bloom.strength=n<.38?.12+.47*n:.3+.32*(n-.38);bloom.threshold=1}U.uReflOn.value=q.refl?1:0;document.querySelectorAll('[data-tod]').forEach(b=>b.setAttribute('aria-pressed',!auto&&b.dataset.tod===tod));$('#now')?.setAttribute('aria-pressed',auto);$('#wet').setAttribute('aria-pressed',auto?(wx?.rain||0)>.02:wet);dispatchEvent(new Event('ride-sky'))};
const nearTod=()=>U.uNight.value>.7?'night':U.uNight.value>.25?'dusk':'day',manualSky=(a,w)=>{tod=a;wet=!!w;auto=false;env()},goNow=()=>{auto=true;env(false)};
// ---------- 載入 ----------
const seg=new Map(),segK=new Map(),orbitX=()=>-2880,orbitZ=()=>-260;
let world,life,sig,idx,rider,stations=[],byId={},live=null,liveAt='',bikesM,bikesL,docksM,kiosksM;const load0=performance.now();materials(q);
const area='full';idx=await(await fetch(`data/${area}/index.json?v=1229a`)).json();idx.plaza=await fetch(`data/${area}/plaza.json?v=1229a`).then(r=>r.ok?r.json():null).catch(()=>null);const cfg=await fetch(`data/${area}/facades.json?v=1229a`).then(r=>r.ok?r.json():{}).catch(()=>({}));
const mods=[parks,facades,shops,trees,street];
let beacon;const lm=idx.landmarks,mapR=()=>world.idx.chunks.length>150?Math.min(q.rM,1000):q.rM;world=new World(scene,idx,q,area,mods,cfg);world.onBase=segAdd;world.onUnbase=segDrop;await world.all(orbitX(),orbitZ(),mapR(),0,p=>$('#bar').style.width=p*85+'%');if(lm.tower)beacon=tower(scene,lm.tower,world.W).userData.beacon;if(lm.sys)sysHall(scene,lm.sys,world.W);
glowM=light.init({scene,world,lite:q.lite});life=new Life(scene,world,idx,q);sig=new Signals(scene,world.sigs);rider=new Rider();scene.add(rider.g);rider.g.visible=false;
await edge.init({scene,box:idx.box,world,lite:q.lite});life.box=idx.box;
stations=idx.stations;stations.forEach(s=>byId[s.id]=s);
const n=stations.reduce((a,s)=>a+s.sl.length,0),IM=(g,n)=>{const m=new T.InstancedMesh(g,M.vc,n);m.castShadow=m.receiveShadow=true;m.frustumCulled=false;m.count=0;scene.add(m);return m};docksM=IM(dockGeo(),n);kiosksM=IM(kioskGeo(),stations.length);bikesM=IM(parkedBike(),n);bikesL=IM(farBike(),n);bikesL.castShadow=false;
// 車柱上停的車＝官方此刻可借數；查不到就不畫車、也不顯示數字
let fx0=1e9,fz0=1e9;const mt_=new T.Matrix4(),qq_=new T.Quaternion(),e_=new T.Euler(),one_=new T.Vector3(1,1,1),v_=new T.Vector3();
// 站點模型只放附近的：45 公尺內精細，其餘簡化；車數＝當次公開資料
function fill(){fx0=pl.x;fz0=pl.z;const n=[0,0,0,0],L=[docksM,kiosksM,bikesM,bikesL],P=(k,x,z,a)=>L[k].setMatrixAt(n[k]++,mt_.compose(v_.set(x,0,z),qq_.setFromEuler(e_.set(0,-a,0)),one_));if(state!=='map'&&state!=='load')for(const s of stations){const d=Math.hypot(s.x-pl.x,s.z-pl.z);if(d>q.rD)continue;P(1,s.x,s.z,s.a-Math.PI);for(const p of s.sl)P(0,p[0],p[1],s.a+Math.PI/2);const c=live?.[s.id];if(c)s.sl.slice(0,c.b).forEach(p=>P((q.lite?Math.hypot(p[0]-pl.x,p[1]-pl.z)<9:d<45)?2:3,p[0]-Math.sin(s.a)*.95,p[1]+Math.cos(s.a)*.95,s.a-Math.PI/2))}L.forEach((m,k)=>{m.count=n[k];m.instanceMatrix.needsUpdate=true})}
const API='https://tcgbusfs.blob.core.windows.net/dotapp/youbike/v2/youbike_immediate.json';
async function refresh(){try{const r=await fetch(API,{signal:AbortSignal.timeout(12000),cache:'no-store'});if(!r.ok)throw 0;const d=await r.json(),o={};let at='';for(const s of d)if(byId[s.sno]&&Number.isFinite(+s.available_rent_bikes)){o[s.sno]={b:+s.available_rent_bikes,e:+s.available_return_bikes,at:s.mday,on:String(s.act)==='1'};if(s.mday>at)at=s.mday}if(!at||Date.now()-new Date(at.replace(' ','T')+'+08:00')>36e5)throw 0;live=o;liveAt=at}catch{live=null;liveAt=''}fill();draw()}
// ---------- 狀態 ----------
let odd,oddStart=null;let state='load',view=3,pl={x:0,z:0,a:0,v:0,st:0,lean:0,dist:0,time:0,bump:0},fly=null,/* 開場：從大安森林公園上空往東看，101 在遠處 */orbit={x:-2600,z:70,yaw:2.98,y0:2.98,pitch:.27,d:innerWidth<innerHeight?1200:1060},trip=null,near=null,clock=0;const key={},pad={st:0,go:0,br:0,y:0};
const name=s=>lang==='zh'?s.zh:s.en,hint=(m,ms=2200)=>{const h=$('#hint');h.textContent=m;h.classList.add('on');clearTimeout(hint.t);hint.t=setTimeout(()=>h.classList.remove('on'),ms)};
const active=(s=state)=>s==='walk'||s==='ride'||s==='push';
const set=s=>{if(s!==state)pl.turn=0;state=s;if(s!=='walk')cards?.closeCard?.();document.body.classList.remove('menu');document.body.dataset.s=s;document.body.classList.toggle('tour',active(s));rider.g.visible=s!=='map'&&s!=='load';if(s==='map')canvas.focus()};
function draw(){odd?.redraw();document.documentElement.lang=lang==='zh'?'zh-Hant-TW':'en';document.title=t('title');$('#bangkok').textContent=lang==='zh'?'飛曼谷':'Fly to Bangkok';document.querySelectorAll('[data-t]').forEach(e=>e.textContent=t(e.dataset.t));$('#q').placeholder=t('find');$('#live').textContent=live?`${t('at')} ${liveAt}`:t('nolive');$('#view').textContent=t(view===3?'view1':'view3');cards?.redraw();
 const f=$('#q').value.trim().toLowerCase();$('#list').replaceChildren(...stations.filter(s=>!f||(s.zh+s.en).toLowerCase().includes(f)).map(s=>{const li=document.createElement('li'),b=document.createElement('button'),n=document.createElement('b'),d=document.createElement('div'),sm=document.createElement('small'),c=live?.[s.id];n.textContent=c?c.b:'–';if(!c?.b)n.className='z';d.textContent=name(s);sm.textContent=c?`${c.b} ${t('bikes')}，${c.e} ${t('empty')}`.replace('，',lang==='zh'?'，':', '):t('nolive');d.append(sm);b.append(n,d);b.onclick=()=>land(s);li.append(b);return li}));
 const lm=idx.landmarks,V={y:new Date().getFullYear(),L:[lm.tower&&(lang==='zh'?'台北 101':'Taipei 101'),lm.sys&&(lang==='zh'?'國父紀念館':'Sun Yat-sen Memorial Hall'),idx.plaza?.places.some(p=>p.zh==='中正紀念堂')&&(lang==='zh'?'中正紀念堂':'Chiang Kai-shek Memorial Hall')].filter(Boolean).join(lang==='zh'?'、':', ')};
 // 文字裡的 [字](網址) 變成連結；全程用 textContent，不拼 HTML
 const rich=(e,x)=>{x=x.replace(/\{(\w+)\}/g,(_,k)=>V[k]);let i=0;for(const m of x.matchAll(/\[([^\]]+)\]\(([^)]+)\)/g)){e.append(x.slice(i,m.index));const a=document.createElement('a');a.href=m[2];a.textContent=m[1];a.target='_blank';a.rel='noopener';e.append(a);i=m.index+m[0].length}e.append(x.slice(i));return e};
 $('#note').replaceChildren();rich($('#note'),t('note'));const D=$('#dlgb');D.replaceChildren();let ul;for(const[k,x,c]of ABOUT[lang]){if(c&&Object.hasOwn(CFG.live,c)&&!CFG.live[c])continue;if(c==='lm'&&!V.L||c==='park'&&!idx.parks?.length)continue;if(k==='l'){ul??=D.appendChild(document.createElement('ul'));ul.append(rich(document.createElement('li'),x))}else{ul=null;D.append(rich(document.createElement(k==='h'?'h3':'p'),x))}}act(true)}
// 出生點：站點 7 公尺內、房子外、周圍沒貼牆的最近位置；先找站前後兩側。站點座標落在房子裡時（少數站）就找離它最近的室外
const spot=s=>{if(s.sp)return s.sp;let n=0,fb=null;const ok=(x,z,r,th)=>{if(world.inB(x,z)||Math.hypot(...world.W.push(x,z,r).slice(2))>.01||!th&&world.W.cross(s.x,s.z,x,z)<1)return false;fb??=[x,z];return n++>14||world.roomy(x,z)},go=p=>s.sp=p,sx=-Math.sin(s.a),cz=Math.cos(s.a);for(const d of[3.2,-3.2,2,-2])if(ok(s.x+sx*d,s.z+cz*d,.75))return go([s.x+sx*d,s.z+cz*d]);const th=world.inB(s.x,s.z);for(const t of[th,1])for(const r of[.75,.5])for(let d=1;d<=(t?12:7);d+=.75)for(let k=0;k<16;k++){const x=s.x+Math.cos(k*.3927)*d,z=s.z+Math.sin(k*.3927)*d;if(ok(x,z,r,t))return go([x,z])}return fb||[s.x,s.z]};
// 首頁六個街景取景點。站點搜尋仍使用站旁位置。
const views=CFG.views;
async function land(s,home=false){oddStart=byId[home]||s;if(!world.ready(s.x,s.z,60))await world.all(s.x,s.z,220,0);const v=home&&views[CFG.start.indexOf(home)]; // home＝玩家選的地點；車從附近的站借，出發位置不變
 const p=v&&roadNear(v[0],v[1])?.on&&!world.inB(v[0],v[1])&&world.roomy(v[0],v[1])?v:spot(s);
 free=dg=dgT=up=0;
 freeP=p===views[5] ? .34 : 0;
 Object.assign(pl,{x:p[0],z:p[1],a:p[2]??s.a+Math.PI,v:0,st:0});rider.g.visible=true;const a=cam.position.clone(),l=new T.Vector3();cam.getWorldDirection(l);fly={t:0,a,q0:cam.quaternion.clone()};set('fly');fill()}
function borrow(s,home=false){const c=live?.[s.id];if(!c?.on||c.b<1)return hint(t('nobike'));fill();set('ride');pl.v=0;trip={from:s,d:0,t:0,path:[[pl.x,pl.z]],pic:null,t0:clock};const n=home?null:roadNear(pl.x,pl.z,40);if(n){const f=n.o||n.side>0?1:-1;pl.a=n.an+(f>0?0:Math.PI);const W=Math.min(n.w-1.3,Math.max(0,n.w-1.3)),k=(n.side>0?1:-1)*Math.max(.2,W),x=n.px-Math.sin(n.an)*k,z=n.pz+Math.cos(n.an)*k;if(world.W.cross(pl.x,pl.z,x,z)===1&&!world.inB(x,z)&&Math.hypot(...world.W.push(x,z,.65).slice(2))<.01&&world.roomy(x,z)){pl.x=x;pl.z=z}camA=pl.a}if(world.W.cross(pl.x,pl.z,pl.x+Math.cos(pl.a)*5,pl.z+Math.sin(pl.a)*5)<1){let b=0,ba=pl.a;for(let k=0;k<16;k++){const a=pl.a+k*.3927,v=world.W.cross(pl.x,pl.z,pl.x+Math.cos(a)*14,pl.z+Math.sin(a)*14)+.15*Math.cos(a-pl.a);if(v>b+.02){b=v;ba=a}}pl.a=camA=ba}if(inNoRide(pl.x,pl.z)){dismount();return}hint(t('borrowed'));bell();canvas.focus();act(true)}
function giveBack(s){oddStart=s;const m=trip||{from:s,d:0,t:0};const show=cards?.card&&m.path&&m.d>=40;if(show&&!m.pic)cards.photo(m);set('walk');const p=spot(s);pl.x=p[0];pl.z=p[1];pl.v=0;hint(`${t('returned')}。${t('trip')} ${(m.d/1000).toFixed(2)} ${t('km')}`.replace('。',lang==='zh'?'。':'. '),5000);last={to:s.id,from:m.from.id,d:m.d,t:m.t};trip=null;act(true);if(show){m.path.push([s.x,s.z]);cards.card({...m,to:s})}}let last=null;
const doAct=()=>{if(!near||cards?.lock)return;state==='walk'?borrow(near):pl.v<3?giveBack(near):0};
// 園區內牽車，離開後可再次上車。
let nrArm=true;const noRide=(x,z)=>parks.noRideDist(idx,x,z),inNoRide=(x,z)=>{const n=noRide(x,z);return n&&n.d<0?{zh:n.p.zh,en:n.p.en}:null};
function dismount(){if(state!=='ride'||cards?.lock)return;pl.v=Math.min(pl.v,1);set('push');draw();hint(t('pushing'))}
function mount(){if(state!=='push'||cards?.lock)return;if(inNoRide(pl.x,pl.z)){hint(t('norideMount'),4000);return}set('ride');pl.v=0;draw();hint(t('riding'))}
// 手機只有一顆動作鍵：依情況換字
const actLabel=()=>near&&(state!=='ride'||pl.v<3)?null:state==='ride'?t('push'):state==='push'?t('mount'):null;
const doMain=()=>state==='ride'?dismount():state==='push'?mount():null;
const vibrate=ms=>{try{navigator.vibrate?.(ms)}catch{}};
let cards=null;
let actK='';function act(force){let b=null,bd=1e9;for(const s of stations){const d=Math.hypot(s.x-pl.x,s.z-pl.z);if(d<bd){bd=d;b=s}}for(const s of stations)if(Math.abs(s.x-pl.x)<40)for(const p of s.sl){const d=Math.hypot(p[0]-pl.x,p[1]-pl.z);if(d<4&&d<bd){bd=d;b=s}}near=bd<8?b:null;const ab=$('#ab'),al=actLabel();ab.hidden=!al;if(al&&ab.textContent!==al)ab.textContent=al;const k=state+(near?.id||'')+(live?liveAt:0)+lang;if(!force&&k===actK)return b;actK=k;$('#act').classList.toggle('on',!!near);$('#dash').classList.toggle('covered',!!near);if(near){const c=live?.[near.id],e=$('#stn'),n=document.createElement('b');n.textContent=name(near);e.replaceChildren(n,c?`${c.b} ${t('bikes')}　${c.e} ${t('empty')}　${t('at')} ${c.at.slice(11)}`:t('nolive'));$('#go').textContent=t(state==='walk'?'borrow':'ret');$('#go').hidden=state==='walk'&&(!c?.on||c.b<1);$('#go').disabled=$('#go').hidden}return b}
// ---------- 路 ----------
// 路段索引：跟著分塊加減，不重建全部
function segAdd(c){if(!roadLog.has(c.tag))roadLog.set(c.tag,c.roads.filter(r=>r.cl>=1).map(r=>[r.cl,r.p]));const K=new Set();segK.set(c.tag,K);for(const r of c.roads){if(r.cl<1)continue;for(let i=1;i<r.p.length;i++){const a=r.p[i-1],b=r.p[i],o={a,b,r,i,t:c.tag,an:Math.atan2(b[1]-a[1],b[0]-a[0])};for(let x=Math.floor((Math.min(a[0],b[0])-22)/40);x<=Math.floor((Math.max(a[0],b[0])+22)/40);x++)for(let z=Math.floor((Math.min(a[1],b[1])-22)/40);z<=Math.floor((Math.max(a[1],b[1])+22)/40);z++){const k=x*9973+z;(seg.get(k)||seg.set(k,[]).get(k)).push(o);K.add(k)}}}}
// 走過的街道留一份給明信片畫底圖（分塊卸載後還在）
const areas=()=>[...idx.big.filter(b=>b[0]<2).map(b=>[b[1][0],'#22352a']),...idx.parks.map(p=>[p.ring,'#22352a']),...[...world.loaded()].flatMap(c=>(c.store?.wr||[]).map(r=>[r,'#2b4a58']))];
/* 途中風景：每 1.2 秒看一次，路大、直行、鏡頭前沒東西擋、前方有地標就留下來，直接抄目前這格，不另外算圖 */
let scT=0;function scenic(){if(clock-scT<1.2||clock-trip.t0<2.5||view!==3||pl.v<2.6||up>.05||Math.abs(free)>.15||Math.abs(dg)>.04||Math.abs(pl.st)>.12)return;scT=clock;const n=roadNear(pl.x,pl.z,24,pl.a);let s=(n?.r.cl||0)+Math.min(1.5,trip.d/400);const lm=idx.landmarks,ah=(x,z,r,b)=>{const d=Math.hypot(x-pl.x,z-pl.z);if(d<r&&d>40&&Math.cos(Math.atan2(z-pl.z,x-pl.x)-pl.a)>.9)s+=b};ah(0,0,2200,3.5);ah(-4304,-104,420,3);ah(-492,-636,320,2);for(const c of life.cars)if(c.p&&Math.hypot(c.x-pl.x-Math.cos(pl.a)*5,c.z-pl.z-Math.sin(pl.a)*5)<7)s-=2;for(const[x,z]of dgL)if(Math.hypot(x-pl.x,z-pl.z)<4.5)s-=2;if(trip.pic&&s<=trip.photoRank+.4)return;trip.photoRank=s;const e=R.domElement,[W,H]=PHOTO,k=Math.max(W/e.width,H/e.height),w=W/k,h=H/k,c=trip.pic??=Object.assign(document.createElement('canvas'),{width:W,height:H});trip.nyePhoto=!!nye?.event;c.getContext('2d').drawImage(e,(e.width-w)/2,(e.height-h)*.55,w,h,0,0,W,H)}
function segDrop(c){for(const k of segK.get(c.tag)||[]){const a=seg.get(k)?.filter(o=>o.t!==c.tag);a?.length?seg.set(k,a):seg.delete(k)}segK.delete(c.tag)}
let warm=0,svK='',sv=-1,syn=null,sigL=[],sF=0;const nR=q.lite?200:380;let sT=9,sW=0,sz=1e9;function stream(dt,force){sT+=dt;
 if(nye?.focused){
   if(sT>.25||force){
     world.want(lm.tower.x,lm.tower.z,q.lite?610:900,0)
     sT=0
   }
   world.tick(q.lite?3:4)
   return
 }
 const map=state==='map'||state==='load',x=map?orbit.x:pl.x,z=map?orbit.z:pl.z;if(!warm&&(sT>.25||force)){world.want(x,z,map?mapR():undefined,map?0:undefined);sT=0}
 // 車道與步道網只算人附近的分塊，那幾塊有變才重算；自成一格，不跟建模擠在一起
 if(sv!==world.ver&&!syn){const N=[...world.loaded()].filter(c=>c.roads&&c.foot&&world.dist(c,x,z)<nR),k=N.map(c=>c.tag).sort().join();if(k===svK){sv=world.ver;sW=0}else{sW+=dt;if(force||sW>1.2||sW>=0&&!world.jobs.length){sv=world.ver;svK=k;sW=0;const all=n=>N.flatMap(c=>c[n]||[]);sigL=all('sig');syn=life.syncG({walls:world.walls,W:world.walls,roads:all('roads'),foot:all('foot'),loaded:()=>N.filter(c=>c.D&&c.store&&c.roads)})}}}
 // 一格算 3 毫秒左右，算完才換上；傳送時一口氣算完
 if(syn){const a=performance.now();let d=false;try{do d=syn.next().done;while(!d&&force)}catch(e){console.error('sync',e);svK='';sv=-1;sW=-2;syn=null;return}world.stat.sync=Math.max(world.stat.sync||0,performance.now()-a);if(d){syn=null;sig.setSigs(sigL);sz=1e9}if(!force&&(sF^=1))return}
 world.tick(state==='fly'?9:q.lite?3:4);if(Math.hypot(x-(stream.x??1e9),z-(stream.z??1e9))>50||sz===1e9){stream.x=x;stream.z=z;sz=0;glowM.sync(world.lamps,x,z,q.rD+60)}}
function roadNear(x,z,max=22,h=null){let best=null,bd=max;for(const s of seg.get(Math.floor(x/40)*9973+Math.floor(z/40))||[]){if(!s.r.n)continue;const dx=s.b[0]-s.a[0],dz=s.b[1]-s.a[1],l=Math.hypot(dx,dz),tt=Math.max(0,Math.min(1,((x-s.a[0])*dx+(z-s.a[1])*dz)/l/l)),ex=x-s.a[0]-dx*tt,ez=z-s.a[1]-dz*tt,d=Math.hypot(ex,ez),pen=h==null?0:Math.abs(Math.sin(s.an-h))*8;if(d+pen<bd){const side=ex*-dz/l+ez*dx/l;best={d,side,w:side>0?s.r.R[s.i]:s.r.L[s.i],px:x-ex,pz:z-ez,an:s.an,o:s.r.ow,r:s.r,on:d<(side>0?s.r.R[s.i]:s.r.L[s.i])};bd=d+pen}}return best}
const en=s=>(s||'').replace(/’/g,"'");let hudT=0,wrongT=0;function hud(dt){hudT+=dt;if(hudT<.2)return;const n=roadNear(pl.x,pl.z,24,pl.a),pk=(noRide(pl.x,pl.z)?.d??1)<0?noRide(pl.x,pl.z).p:n?.on?null:idx.plaza?.places.find(p=>inRing(p.ring,pl.x,pl.z));$('#rn').textContent=pk?lang==='zh'?pk.zh:pk.en:n?lang==='zh'?n.r.n:en(n.r.en)||t('off'):t('off');$('#re').textContent='';$('#spd b').textContent=Math.round(pl.v*3.6);
 if(state==='ride'&&n?.on&&n.r.cl>1&&pl.v>2){const c=Math.cos(pl.a-n.an),bad=n.o?c<-.6?'wrong':0:Math.abs(c)>.7&&n.side*c<-.6&&n.r.cl>2?'right':0;wrongT=bad?wrongT+hudT:0;if(wrongT>1.6){hint(t(bad));wrongT=-7}}if(state==='ride'){const n2=noRide(pl.x,pl.z);if(n2&&n2.d<16&&n2.d>-2&&nrArm&&pl.v>.5){const a=noRide(pl.x+Math.cos(pl.a)*2,pl.z+Math.sin(pl.a)*2);if(a&&a.d<n2.d-.6){nrArm=false;hint(t(touch?'norideT':'noride'),4200);vibrate(160)}}else if(!n2||n2.d>26)nrArm=true}hudT=0;if(Math.hypot(pl.x-fx0,pl.z-fz0)>(q.lite?6:25))fill();const b=act();const e=$('#trip');if(b){const d=Math.hypot(b.x-pl.x,b.z-pl.z);e.textContent=trip?`${(trip.d/1000).toFixed(2)} ${t('km')}　${Math.floor(trip.t/60)} ${t('min')} ${Math.floor(trip.t%60)} ${t('sec')}`:`${t('near')} ${name(b)} ${Math.round(d)} ${t('m')}`}mini()}
const mc=$('#mini').getContext('2d');function mini(){const g=mc,W=336,k=.95;g.setTransform(1,0,0,1,0,0);g.fillStyle='#1d1f22';g.fillRect(0,0,W,W);g.translate(W/2,W*.6);g.rotate(-pl.a-Math.PI/2);g.scale(k,k);g.translate(-pl.x,-pl.z);g.lineCap='round';
 {// 公園、水面、步道：讓地圖在公園裡也看得懂
  const poly=(L,col)=>{g.fillStyle=col;g.beginPath();for(const r of L){r.forEach((p,i)=>i?g.lineTo(p[0],p[1]):g.moveTo(p[0],p[1]));g.closePath()}g.fill('evenodd')},C=[...world.loaded()].filter(c=>world.dist(c,pl.x,pl.z)<270);
  for(const p of idx.parks)poly([p.ring],'#24382a');for(const c of C)for(const[k,r]of c.store?.gr||[])if(k<2)poly(r,'#24382a');for(const c of C)for(const r of c.store?.wr||[])poly(r,'#2f5163');
  g.strokeStyle='#6d7a6c';g.lineWidth=1.8;g.beginPath();for(const c of C)for(const p of c.foot||[])p.forEach((a,i)=>i?g.lineTo(a[0],a[1]):g.moveTo(a[0],a[1]));g.stroke()}
 for(const r of world.roads){const m=r.p[r.p.length>>1];if(Math.abs(m[0]-pl.x)+Math.abs(m[1]-pl.z)>520)continue;g.strokeStyle=r.cl>2?'#d9d9d9':'#85878b';g.lineWidth=r.cl>3?10:r.cl>1?6:3;g.beginPath();r.p.forEach((p,i)=>i?g.lineTo(...p):g.moveTo(...p));g.stroke()}for(const s of stations){if(Math.hypot(s.x-pl.x,s.z-pl.z)>260)continue;g.fillStyle=live&&!live[s.id]?.b?'#77797d':'#f5f4f2';g.beginPath();g.arc(s.x,s.z,9,0,7);g.fill()}}
// ---------- 騎行 ----------
const B=idx.box,ang=a=>Math.atan2(Math.sin(a),Math.cos(a));
/* 車身是長方形：碰到就往外推，貼著邊滑開。按著前進卻 2.5 秒還在原地半公尺內（四面都是車），就先放行 3 秒，不會卡死 */
let carT=0,carG=0,carX=0,carZ=0,carS=0;function carHit(x,z,r,dt){if(carG>0)return null;let X=0,Z=0,hit=false;for(const o of life.cars){if(!o.p||o.gone)continue;const dx=x-o.x,dz=z-o.z;if(dx*dx+dz*dz>49)continue;const c=Math.cos(o.a),s=Math.sin(o.a),f=dx*c+dz*s,l=-dx*s+dz*c,ex=Math.abs(f)-o.L/2,ez=Math.abs(l)-o.W/2;if(ex>=r||ez>=r)continue;let F=0,D=0;if(ex>0&&ez>0){const d=Math.hypot(ex,ez);if(d>=r)continue;F=ex/d*(r-d);D=ez/d*(r-d)}else if(ex>ez)F=r-ex;else D=r-ez;F*=Math.sign(f)||1;D*=Math.sign(l)||1;const m=Math.hypot(F,D),k=Math.min(1,(8*dt+.02)/m);X+=(F*c-D*s)*k;Z+=(F*s+D*c)*k;hit=true;odd.contact(o,x,z)}if(hit)carS=1;return hit?[X,Z]:null}
function step(dt){if(odd.flying)return;const F=!cards?.lock,L=F&&(key.ArrowLeft||key.KeyA),Rr=F&&(key.ArrowRight||key.KeyD),go=F&&(key.ArrowUp||key.KeyW||pad.go),bk=F&&(key.ArrowDown||key.KeyS),br=key.Space||pad.br||state==='ride'&&pad.y>.45,ax=Math.max(-1,Math.min(1,(Rr?1:0)-(L?1:0)+(F?pad.st:0)));
 if(state!=='ride'){const M=state==='push'?1.45:key.ShiftLeft?3.6:1.9;pl.v+=((go||pad.y<-.35?M:bk||pad.y>.5?-1:0)-pl.v)*Math.min(1,dt*9);turn(pl,'walk',ax,dt)}
 else{if(go)pl.v+=(key.ShiftLeft?7.6-pl.v:5.9-pl.v)*.42*dt*(pl.v<2?1.7:1);else pl.v-=Math.min(Math.abs(pl.v),.42*dt)*Math.sign(pl.v);if(br||bk&&pl.v>.1)pl.v=Math.max(0,pl.v-5.2*dt);else if(bk)pl.v=Math.max(-.8,pl.v-1.5*dt);turn(pl,'ride',ax,dt);if(trip){trip.d+=Math.abs(pl.v)*dt;trip.t+=dt}rider.pedal=go}
 const heading=pl.a;
 const ox=pl.x,oz=pl.z;let x=pl.x+Math.cos(pl.a)*pl.v*dt,z=pl.z+Math.sin(pl.a)*pl.v*dt;const r=state==='walk'?.3:.5;let hx=0,hz=0;const one=(px,pz)=>{const c=carHit(px,pz,state==='walk'?.3:.36,dt);if(c){px+=c[0];pz+=c[1];hx+=c[0];hz+=c[1]}const p=world.W.push(px,pz,r);hx+=p[2];hz+=p[3];return c?[p[0],p[1],p[2]+c[0],p[3]+c[1]]:p};let p=one(x,z);x=p[0];z=p[1];if(state==='ride'){const f=[x+Math.cos(pl.a)*.62,z+Math.sin(pl.a)*.62],k=one(...f);x+=k[0]-f[0];z+=k[1]-f[1]}
 if(world.W.cross(ox,oz,x,z)<1){x=ox;z=oz;pl.v=0}
 carG=Math.max(0,carG-dt);if(!go||!carS&&!carT||Math.hypot(x-carX,z-carZ)>.5){carT=0;carX=x;carZ=z}else if((carT+=dt)>2.5){carT=0;carG=3}const car=carS;carS=0;
 const hl=Math.hypot(hx,hz);if(hl>1e-4){const into=-(hx*Math.cos(pl.a)+hz*Math.sin(pl.a))/hl;if(into>.55&&Math.abs(pl.v)>.3){if(pl.v>2.2){pl.bump=.35;thud()}if(car&&go){/* 貼著車身慢慢轉向滑開：有打龍頭就照龍頭，沒有就往比較順的那邊 */pl.v=Math.min(pl.v,1);const g=Math.cos(pl.a)*-hz+Math.sin(pl.a)*hx;pl.a+=(Math.abs(ax)>.2?Math.sign(ax):Math.sign(g)||1)*1.5*dt}else pl.v=0}else if(into>0){pl.v*=1-into*dt*5;const c=Math.cos(pl.a)*-hz+Math.sin(pl.a)*hx;pl.a+=Math.sign(c)*into*dt*1.6}}
 /* 地圖邊界：離圍籬 12 公尺起慢慢減速，貼近時按著前進會自己掉頭 */{const E=edge.nearest(x,z),out=-(Math.cos(pl.a)*E.nx+Math.sin(pl.a)*E.nz)*Math.sign(pl.v||1);if(E.d>25)eg=0;else if(out>.15&&E.d<12){if(eg<1&&E.d<9){eg=1;hint(t('edge'),4200)}if(eg<2&&E.d<2){eg=2;count(E.side)}if(state==='ride'&&pl.v>0){const m=.9+Math.max(0,E.d-.6)*.5;if(pl.v>m)pl.v=Math.max(m,pl.v-6*dt);if(go&&E.d<2.4){const g=Math.cos(pl.a)*E.nz-Math.sin(pl.a)*E.nx;pl.a+=(Math.abs(ax)>.2?Math.sign(ax):Math.sign(g)||1)*1.5*dt}}}
 const m=edge.LIMIT;x=Math.max(B[0]+m,Math.min(B[2]-m,x));z=Math.max(B[1]+m,Math.min(B[3]-m,z))}
 // 碰撞時的自動轉向也遵守同一上限。
 const limit=(state==='ride'?bikeRate(Math.abs(pl.v)):85)*Math.PI/180*dt
 pl.a=heading+Math.max(-limit,Math.min(limit,pl.a-heading))
  pl.x=x;pl.z=z;
 if(state==='ride'&&inNoRide(x,z)){
   dismount()
   hint(t('norideMount'),4200)
 }
 if(trip?.path){const l=trip.path.at(-1);if(Math.hypot(l[0]-pl.x,l[1]-pl.z)>5)trip.path.push([pl.x,pl.z])}if(state==='ride')for(const s of idx.stops){const f=q=>(q[0]-s[0])*Math.cos(s[2])+(q[1]-s[1])*Math.sin(s[2]);if(Math.abs(x-s[0])>9||Math.abs(z-s[1])>9)continue;if(f([ox,oz])<0&&f([x,z])>=0&&Math.cos(pl.a-s[2])>.7&&Math.abs(-(x-s[0])*Math.sin(s[2])+(z-s[1])*Math.cos(s[2]))<7&&life.light(s[3],clock)==='r')hint(t('red'))}}
// ---------- 鏡頭 ----------
const eye=new T.Vector3(),look=new T.Vector3(),tE=new T.Vector3(),tL=new T.Vector3();let camA=0,fovX=58,free=0,freeP=0,up=0;
// 樹幹擋住主角：左右試幾個角度，挑沒被樹幹與牆擋住的慢慢轉過去。擋住要持續一下才動（走路 .15 秒、騎車 .45 秒，路樹一根根掠過不會晃），原方向空了 1.2 秒才轉回來
const DG=[0,.3,-.3,.6,-.6,.9,-.9,1.25,-1.25],TR=[.24,.55,.2,.18,.28,.2,.2];let dg=0,dgT=0,dgB=0,dgF=0,dgL=[],dgX=1e9,dgZ=0,dgR=0;
function trunks(){if(Math.hypot(pl.x-dgX,pl.z-dgZ)<3&&clock-dgR<2)return;dgX=pl.x;dgZ=pl.z;dgR=clock;dgL=[];for(const c of world.loaded()){if(!c.store?.trees||c.i*200>pl.x+14||c.i*200+200<pl.x-14||c.j*200>pl.z+14||c.j*200+200<pl.z-14)continue;for(const t of c.store.trees)if(Math.abs(t.x-pl.x)<14&&Math.abs(t.z-pl.z)<14)dgL.push([t.x,t.z,Math.min(1.1,TRUNK(t))])}}
const TRUNK=t=>.12+(TR[t.s]??.2)*t.w*Math.abs(t.iv||1);
// 這個角度看過去有沒有樹幹：鏡頭到主角的線段離樹幹中心多近
function treeAt(a,D){const c=Math.cos(a),s=Math.sin(a),ox=-c*D+s*-.55,oz=-s*D+c*.55,l=ox*ox+oz*oz;for(const[x,z,r]of dgL){const dx=x-pl.x,dz=z-pl.z,t=(dx*ox+dz*oz)/l;if(t<.06||t>1.08)continue;const k=Math.min(1,t);if(Math.hypot(dx-ox*k,dz-oz*k)<r+.12+.16*(1-k))return true}return false}
function dodge(dt){if(view===1&&state==='ride'){dgT=dg=0;return}trunks();const a=camA+free,D=(state==='ride'?3.5+Math.abs(pl.v)*.16:3.4)*(1-up)+6.5*up,slow=state==='ride'&&Math.abs(pl.v)>1.5&&up<.5;
 if(treeAt(a+dgT,D)){dgB+=dt;if(dgB>(slow?.45:.15)){let b=null;for(const g of DG){if(slow&&Math.abs(g)>.6||treeAt(a+g,D))continue;const c=Math.cos(a+g),s=Math.sin(a+g);if(world.W.cross(pl.x,pl.z,pl.x-c*D-s*.55,pl.z-s*D+c*.55,1)<.8)continue;const v=Math.abs(g)+Math.abs(g-dgT)*.4;if(!b||v<b[0])b=[v,g]}if(b)dgT=b[1];dgB=0}dgF=0}
 else{dgB=0;if(dgT&&!treeAt(a,D)){dgF+=dt;if(dgF>1.2){dgT=0;dgF=0}}else dgF=0}
 dg+=Math.max(-1,Math.min(1,(dgT-dg)*3))*dt*(slow?.8:1.6)}
function want(){const c=Math.cos(pl.a),s=Math.sin(pl.a);if(view===1&&state==='ride'){const h=1.57;tE.set(pl.x-c*.2-s*pl.lean*h*.0+(-s)*Math.sin(pl.lean)*h,h,pl.z-s*.2+c*Math.sin(pl.lean)*h);const la=pl.a+pl.st*.35+free;tL.set(tE.x+Math.cos(la)*10,h-2.25+freeP*8,tE.z+Math.sin(la)*10);return}
 const a=camA+free+dg,ca=Math.cos(a),sa=Math.sin(a),D0=(state==='ride'?3.5+Math.abs(pl.v)*.16:3.4)*(innerWidth<innerHeight?1.25:1),D=D0+(6.5-D0)*up,H=1.75-freeP*1.6+up*1.45;let ox=pl.x-ca*D+sa*-.55,oz=pl.z-sa*D+ca*.55;const k=Math.min(world.W.cross(pl.x,pl.z,ox,oz,1),life.camHit?.(pl.x,pl.z,ox,oz)??1);if(k<1){const f=Math.max(.12,k-.12);ox=pl.x+(ox-pl.x)*f;oz=pl.z+(oz-pl.z)*f}tE.set(ox,Math.max(.4,H),oz);tL.set(pl.x+ca*(7-up*7),1.55+Math.max(0,freeP)*13-up*.5,pl.z+sa*(7-up*7))}
function camera(dt){if(state==='map'){if(!drag.on&&!drag.used)orbit.yaw=orbit.y0+Math.sin(clock*.07)*.1;const c=Math.cos(orbit.pitch)*orbit.d;cam.position.set(orbit.x+Math.cos(orbit.yaw)*c,Math.sin(orbit.pitch)*orbit.d,orbit.z+Math.sin(orbit.yaw)*c);cam.lookAt(orbit.x,innerWidth<innerHeight?127:82,orbit.z);cam.fov=mapFov();/* 直式視野放大，遠山露在上緣、站牌留在面板上方 */cam.updateProjectionMatrix();return}
 if(state==='fly'){fly.t=Math.min(world.ready(pl.x,pl.z,150)?1:.9,fly.t+dt/2.4);camA=pl.a;want();const e=1-Math.pow(1-fly.t,3),p=fly.a.clone().lerp(tE,e);p.y=fly.a.y+(tE.y-fly.a.y)*(1-Math.pow(1-fly.t,4));cam.position.copy(p);const m=new T.Object3D();m.position.copy(p);m.up.set(0,1,0);cam.quaternion.copy(fly.q0).slerp(lookQ(p,tL),Math.min(1,e*1.15));cam.fov=mapFov()+(58-mapFov())*e;cam.updateProjectionMatrix();if(fly.t>=1){eye.copy(tE);look.copy(tL);fill();set('walk');act(true);hint(t('walk'),3200)}return}
 camA+=ang(pl.a-camA)*follow(dt);dodge(dt);want();const k=view===1?1:Math.min(1,dt*9);eye.lerp(tE,k);look.lerp(tL,view===1?1:Math.min(1,dt*8));cam.position.copy(eye);const sp=Math.abs(pl.v)/6;if(state==='ride'){const w=clock*7;cam.position.y+=Math.sin(w*1.3)*.006*sp+(pl.bump>0?Math.sin(clock*60)*.03*pl.bump:0)}pl.bump=Math.max(0,pl.bump-dt);cam.lookAt(look);if(state==='ride')cam.rotateZ(-pl.lean*(view===1?.55:.18));fovX+=((view===1?72:56)+sp*sp*9-fovX)*Math.min(1,dt*4);cam.fov=innerWidth<innerHeight?fovX*1.12:fovX;cam.updateProjectionMatrix();if(!drag.on&&pl.v>1.2){free*=recenter(dt);freeP*=recenter(dt)}}
const mapFov=()=>innerWidth<innerHeight?62:46;
const lookQ=(p,l)=>new T.Quaternion().setFromRotationMatrix(new T.Matrix4().lookAt(p,l,new T.Vector3(0,1,0)));
// ---------- 聲音：全部即時合成 ----------
let ac,wind,tyre;function sound(on){if(on&&!ac){ac=new AudioContext();const b=ac.createBuffer(1,ac.sampleRate*3,ac.sampleRate),d=b.getChannelData(0);let l=0;for(let i=0;i<d.length;i++){l=l*.97+(Math.random()*2-1)*.03;d[i]=l*6}const mk=(f,g)=>{const s=ac.createBufferSource(),q=ac.createBiquadFilter(),v=ac.createGain();s.buffer=b;s.loop=true;q.type='bandpass';q.frequency.value=f;q.Q.value=.5;v.gain.value=g;s.connect(q).connect(v).connect(ac.destination);s.start();return v};mk(180,.12);wind=mk(700,0);tyre=mk(2100,0)}on?ac?.resume():ac?.suspend();$('#snd').setAttribute('aria-pressed',!!on)}
const ding=(f,d,g)=>{if(!ac||ac.state!=='running')return;const o=ac.createOscillator(),v=ac.createGain();o.frequency.value=f;v.gain.setValueAtTime(g,ac.currentTime);v.gain.exponentialRampToValueAtTime(.0001,ac.currentTime+d);o.connect(v).connect(ac.destination);o.start();o.stop(ac.currentTime+d)},bell=()=>{ding(2350,.9,.12);ding(3140,.7,.07);setTimeout(()=>ding(2350,.9,.1),130)},thud=()=>ding(75,.25,.4);
// ---------- 輸入 ----------
addEventListener('keydown',e=>{if(e.target.tagName==='INPUT')return;key[e.code]=1;if(active()&&!nye?.focused){if(/Arrow|Space/.test(e.code))e.preventDefault();if(e.repeat)return;if(e.code==='KeyE'&&!odd.press())doAct();if(e.code==='KeyQ')state==='ride'?dismount():mount();if(e.code==='KeyV')$('#view').click();if(e.code==='KeyB')bell()}});addEventListener('keyup',e=>key[e.code]=0);addEventListener('blur',()=>{for(const k in key)key[k]=0;pad.go=pad.br=pad.st=pad.y=0});
const drag={on:0,mv:0};canvas.addEventListener('pointerdown',e=>{drag.on=1;drag.mv=0;drag.x=e.clientX;drag.y=e.clientY;canvas.setPointerCapture(e.pointerId)});canvas.addEventListener('pointermove',e=>{if(!drag.on)return;if(state==='map')drag.used=1;const dx=e.clientX-drag.x,dy=e.clientY-drag.y;drag.x=e.clientX;drag.y=e.clientY;drag.mv+=Math.abs(dx)+Math.abs(dy);if(state==='map'){if(e.shiftKey||e.buttons===2){orbit.yaw+=dx*dragUnits(innerWidth<innerHeight).map;orbit.pitch=Math.max(.25,Math.min(1.35,orbit.pitch+dy*dragUnits(innerWidth<innerHeight).pitch))}else{const k=orbit.d*.0011,c=Math.cos(orbit.yaw),s=Math.sin(orbit.yaw);orbit.x+=(s*dx-c*dy)*k;orbit.z+=(-c*dx-s*dy)*k;orbit.x=Math.max(B[0],Math.min(B[2],orbit.x));orbit.z=Math.max(B[1],Math.min(B[3],orbit.z))}}else{free=Math.max(-2.6,Math.min(2.6,free+dx*dragUnits(innerWidth<innerHeight).yaw));freeP=Math.max(-.6,Math.min(.95,freeP+dy*dragUnits(innerWidth<innerHeight).pitch))}});canvas.addEventListener('pointerup',()=>{drag.on=0});canvas.addEventListener('pointercancel',()=>drag.on=0);canvas.addEventListener('contextmenu',e=>e.preventDefault());canvas.addEventListener('wheel',e=>{e.preventDefault();orbit.d=Math.max(260,Math.min(1900,orbit.d*(1+e.deltaY*.001)))},{passive:false});
const hold=(el,k)=>{el.addEventListener('pointerdown',e=>{pad[k]=1;el.setPointerCapture(e.pointerId)});for(const x of['pointerup','pointercancel'])el.addEventListener(x,()=>pad[k]=0)};hold($('#pb'),'go');{
 const s=$('#stick'),n=s.firstElementChild
 const move=e=>{
   if(pad.stick!==e.pointerId)return
   const r=s.getBoundingClientRect()
   const x=e.clientX-r.left-r.width/2,y=e.clientY-r.top-r.height/2
   pad.st=axis(x)
   pad.y=Math.max(-1,Math.min(1,y/38)) // walking on/off keeps the short push
   const f=Math.min(1,34/(Math.hypot(x,y)||1)) // px, knob stays inside the ring
   n.style.transform=`translate(${x*f}px,${y*f}px)`
 }
 const reset=()=>{
   pad.stick=null
   pad.st=pad.y=0
   n.style.transform=''
 }
 s.addEventListener('pointerdown',e=>{
   if(pad.stick!=null)return
   pad.stick=e.pointerId
   s.setPointerCapture(e.pointerId)
   move(e)
 })
 s.addEventListener('pointermove',move)
 for(const type of ['pointerup','pointercancel','lostpointercapture'])s.addEventListener(type,e=>{
   if(pad.stick===e.pointerId)reset()
 })
 addEventListener('blur',reset)
}
$('#go').onclick=doAct;$('#ab').onclick=()=>{doMain();act(true)};$('#mn').onclick=()=>document.body.classList.toggle('menu');$('#view').onclick=()=>{view=view===3?1:3;rider.fp(view===1);draw();canvas.focus()};$('#map').onclick=()=>{cards.closeCard();trip=null;set('map')};$('#lang').onclick=()=>{lang=lang==='zh'?'en':'zh';draw()};$('#wet').onclick=()=>auto?manualSky(nearTod(),!((wx?.rain||0)>.02)):manualSky(tod,!wet);if($('#now'))$('#now').onclick=goNow;$('#snd').onclick=()=>sound(!(ac?.state==='running'));document.querySelectorAll('[data-tod]').forEach(b=>b.onclick=()=>manualSky(b.dataset.tod,auto?(wx?.rain||0)>.02:wet));$('#q').oninput=draw;$('#src').onclick=()=>$('#dlg').showModal();
// ---------- 迴圈 ----------
const perf={ms:[],calls:0,tris:0,loadMs:0,slow:0};let prev=performance.now(),manual=false;const v3=new T.Vector3();
let nye;function frame(dt){nye?.tick();odd.begin(dt);clock+=dt;if(!nye?.focused)skyTick(dt);if(!nye?.focused&&auto&&!Number.isFinite(AT)&&performance.now()-skyT>60000)env(false);U.uTime.value=clock;if(active()&&!nye?.focused){let r=dt;while(r>1e-5){const s=Math.min(r,1/60);step(s);r-=s}hud(dt)}
 rider.g.position.set(pl.x,0,pl.z);rider.g.rotation.y=-pl.a;rider.pose(state==='ride'||state==='push'?state:'walk',pl.v,dt,pl.st,pl.lean);if(view===1&&state!=='ride')rider.fp(false);else rider.fp(view===1);
 const m=state==='map';/* 鳥瞰霧薄、山退遠；出發時慢慢換回街上的樣子 */fm+=((m?1:0)-fm)*Math.min(1,dt*2);if(Math.abs(fm-(m?1:0))<.004)fm=m?1:0;U.uFogD.value=fogD0*(1-.91*fm);U.uFogH.value=.0035-.0029*fm;U.uFogF.value.set(1300+3000*fm,3000+3200*fm);glowM.back(fm);cam.near=m?2:.08;glowM.far(m||state==='fly',orbit.x,orbit.z,Math.min(mapR(),1e4));stream(dt);// 自動天空與活動共用台北時間，手動天空用各時段代表值
life.hour=auto||Number.isFinite(AT)?(skyNow()/3600000+8)%24:({day:15,dusk:18,night:20}[tod]??15);
life.camera=m?null:cam;
life.update(dt,clock,m?orbit.x:pl.x,m?orbit.z:pl.z,m?0:Math.max(.01,pl.v));sig.update(clock,life);if(!m)edge.update(pl.x,pl.z);camera(dt);nye?.frame();
 if(nye?.focused){
   cam.near=2
   cam.updateProjectionMatrix()
   U.uFogD.value=.00019
   U.uFogH.value=.0006
   U.uFogF.value.set(1450,2300)
   glowM.back(1)
   U.uReflOn.value=0
 }cam.updateMatrixWorld();odd.update(dt);if(q.lite)world.cull(cam);
 const c=Math.cos(pl.a),s=Math.sin(pl.a);headL.intensity=state==='ride'?U.uNight.value*26:0;headL.position.set(pl.x+c*.65,.75,pl.z+s*.65);headL.target.position.set(pl.x+c*9,0,pl.z+s*9);
 if(q.shadow){const sf=(q.shE||78)*.38,fx=m?orbit.x:pl.x+Math.cos(camA)*sf,fz=m?orbit.z:pl.z+Math.sin(camA)*sf,e=m?760:q.shE||78,o=sun.shadow.camera;if(o.right!==e){o.left=o.bottom=-e;o.right=o.top=e;o.near=m?1:500;o.far=m?2600:1500;o.updateProjectionMatrix()}const st=e*2/q.shadow*4;const tx=Math.round(fx/st)*st,tz=Math.round(fz/st)*st;sun.target.position.set(tx,0,tz);sun.position.copy(U.uSunDir.value).multiplyScalar(1300).add(sun.target.position)}else{sun.position.copy(U.uSunDir.value).multiplyScalar(100);sun.target.position.set(0,0,0)}
R.info.reset();shF=(shF+1)%2;R.shadowMap.autoUpdate=false;/* 夜裡月光影子很淡：走了 22 公尺、或新的分塊蓋好才重畫，省下固定一格的尖峰 */if(U.uNight.value>.75&&!m){const p=sun.target.position;if(Math.hypot(p.x-shX,p.z-shZ)>22||shV!==world.ver&&clock-shC>1||shT!==skyN){shC=clock;shX=p.x;shZ=p.z;shV=world.ver;R.shadowMap.needsUpdate=true}}else if(!shF||m)R.shadowMap.needsUpdate=true;shT=skyN;/* 倒影隔格更新，跟陰影錯開；取樣用當格的矩陣，看不出差別 */if(!nye?.focused&&mir&&U.uWet.value>.04&&!m&&(shF&1||!mir.ok)){mir.render(R,scene,cam);mir.ok=1}comp?comp.render(dt):R.render(scene,cam);perf.calls=R.info.render.calls;perf.tris=R.info.render.triangles;if(trip&&state==='ride')scenic();
 if(ac?.state==='running'){wind.gain.value=Math.min(.35,pl.v*.03);tyre.gain.value=state==='ride'?Math.min(.12,pl.v*.014):0}}
let shX=1e9,shZ=1e9,shV=-1,shT='',shC=0,slowN=0;function loop(now){requestAnimationFrame(loop);if(manual)return;const ms=now-prev;prev=now;frame(Math.min(.05,ms/1000));perf.ms.push(ms);if(perf.ms.length>600)perf.ms.shift();
 // 自動調整畫質：連續偏慢就先降解析度，再關反射
 if(!P.has('fix')&&document.visibilityState==='visible'){if(q.phone)probe(ms);else if(state!=='map'&&clock>4){slowN=ms>27?slowN+1:Math.max(0,slowN-.5);if(slowN>60){slowN=0;degrade()}}}}
// 手機：開場在地圖上先量 2.5 秒，明顯跑不動就直接退到最低級；之後連續約 2 秒低於 30fps 才再退一步
let pbT=-1.2,pbL=[],slowT=0;function probe(ms){if(ms>400)return;pbT+=ms/1000;if(pbT<0)return;if(pbL){pbL.push(ms);if(pbT<2.5)return;pbL.sort((a,b)=>a-b);const m=pbL[pbL.length>>1];pbL=null;if(m>42)while(degrade());else if(m>30){degrade();degrade()}return}
 slowT=ms>34?slowT+ms:Math.max(0,slowT-ms*.6);if(slowT>2000){slowT=0;degrade()}}
let stepI=0;const act_={dpr(k,min){if(dpr<=min)return false;dpr=Math.max(min,dpr*k);size();return true},reflect(k){if(!mir)return false;if(!k){U.uReflOn.value=0;q.refl=0;mir.rt.dispose();mir=null}else{if(q.refl<=k)return false;q.refl=k;size()}return true},radius(k){world.rB=Math.max(280,world.rB*k);world.rD=Math.max(45,world.rD*k);return true},crowd(k){life.scale=k;return true},trees(k){if(!trees.tier)return false;trees.tier(k);return true},shadow(){if(!sun.castShadow)return false;sun.castShadow=false;return true}};
const ST=q.phone?phoneSteps:steps;function degrade(){while(stepI<ST.length)if(ST[stepI++](act_))return stepI;return 0}
cards=postcards({notice:current=>current&&!nye?.event?null:nye?.notice,scene,life,world,ride:()=>ride},{lang:()=>lang,rideAgain(){if(near)borrow(near)},map:()=>({roads:[...roadLog.values()].flat(),areas:areas()})});
odd=comedy({
 crowd:()=>new Crowd(scene,pedGeo(false),4,!!q.shadow),adult:i=>adultLook('casual',i+350),
 city:'taipei',zone:480,starts:stations,homes:CFG.start,scene,cam,pl,rider,life,world,canvas,
 paused:()=>nye?.event,active:()=>!nye?.event&&!nye?.focused&&U.uNight.value<=.7&&!warm&&!cards?.lock&&(state==='walk'||state==='ride'),
 riding:()=>state==='ride',zh:()=>lang==='zh',sound:()=>$('#snd').getAttribute('aria-pressed')==='true'?ac:null,
 bounds:B,margin:edge.LIMIT,walk:()=>true,blocked:(x,z)=>state==='ride'&&inNoRide(x,z),
 angle:()=>pl.a,start:()=>oddStart
})
env();draw();
{/* 熱機用起始畫面正中間那一站；這段不可以叫分塊重新挑，否則剛載好的地圖會被卸載 */warm=1;const s0=idx.stations.reduce((a,b)=>Math.hypot(b.x-orbit.x,b.z-orbit.z)<Math.hypot(a.x-orbit.x,a.z-orbit.z)?b:a);pl.x=s0.x;pl.z=s0.z;state='walk';const c0=world.ch.get(Math.floor(s0.x/200)+'_'+Math.floor(s0.z/200));if(c0)world.detail(c0);stream(1,true);want();eye.copy(tE);look.copy(tL);cam.position.copy(eye);cam.lookAt(look);cam.updateMatrixWorld();
 // 熱機：每個材質的一般／批次／帶色三種都先編譯並畫一次，路上第一次遇到才不會卡
 const W=new T.Group(),g=new T.BufferGeometry(),f=(n,k)=>g.setAttribute(n,new T.BufferAttribute(new Float32Array(3*k),k));f('position',3);f('normal',3);f('uv',2);f('color',3);f('ast',2);g.setIndex([0,1,2]);g.boundingSphere=new T.Sphere(new T.Vector3(),1e6);for(const m of Object.values(M)){if(!m?.isMaterial)continue;const a=m===M.tree||m.userData.instOnly?[]:[new T.Mesh(g,m)];for(const k of[0,1]){const i=new T.InstancedMesh(g,m,1);if(k)i.setColorAt(0,new T.Color(1,1,1));a.push(i)}for(const x of a){x.frustumCulled=false;x.castShadow=x.receiveShadow=!!q.shadow;W.add(x)}}scene.add(W);await R.compileAsync(scene,cam);frame(.016);frame(.016);R.getContext().finish();scene.remove(W)}
warm=0;set('map');perf.loadMs=performance.now()-load0;requestAnimationFrame(loop);refresh();setInterval(refresh,60000);
// 即時天氣：開場畫面出來之後才在背景讀；網址指定了時間或天氣就不連外
const liveOK=!['t','wet','at','wx'].some(k=>P.has(k));if(CFG.live?.weather&&liveOK){
 async function refreshSky(){
  const next=await loadWeather(CFG.live.weather).catch(()=>null);
  wx=next||WXP.clear;
  if(auto)env();
 }
 refreshSky();
 setInterval(refreshSky,1200000);
}

// 即時交通：真公車與路段車多車少；讀不到或過期就是示意車流
if((CFG.live?.bus||CFG.live?.road)&&liveOK)setTimeout(()=>import('./mods/traffic.js').then(m=>{const u=s=>s?new URL(s,document.baseURI).href:'',Tr=m.start({life,idx,bus:u(CFG.live.bus),road:u(CFG.live.road)});let k='';
 const tell=()=>{const at=ride.trafficOn===false?null:Tr.state.at,n=String(at);if(n!==k){k=n;ride.traffic=at?{at}:null;dispatchEvent(new Event('ride-traffic'))}};ride.trafficOn=true;ride.setTraffic=v=>{ride.trafficOn=v;Tr.set('bus',v);Tr.set('road',v);tell()};ride.trafficState=()=>Tr.state;dispatchEvent(new Event('ride-traffic'));setInterval(tell,1000)}).catch(()=>{}),4000);
/* 每格讀一次過渡中的天氣。雨和風直接跟著走；雲或霧變了一截才重算天色（要重做環境反射），所以是慢慢變、不會卡 */
function skyTick(){
 if(wx?.at&&Date.now()-wx.at>5400000){
  wx=WXP.clear;
  if(auto)env();
 }
}
const ride={get dodge(){return{dg,to:dgT,trees:dgL}},set noDodge(v){DG.length=v?1:DG.length},pl,dismount,mount,doMain,noRide,inNoRide,get bloom(){return bloom},act_,degrade,M,U,q,stream,perf,idx,world,life,R,cam,orbit,key,pad,stations,T,scene,get state(){return state},get near(){return near},get live(){return live},get last(){return last},get dpr(){return dpr},get hudName(){return $('#rn').textContent},land,borrow,giveBack,doAct,setView:v=>{view=v;rider.fp(v===1);draw()},setTod:manualSky,now:goNow,get auto(){return auto},get wx(){return wx},get sky(){return{el:light.solar(skyNow()).el,night:U.uNight.value}},setWx:w=>{wx=typeof w==='string'?WXP[w]:w;env(false)},set,peek(a,b){free=a;freeP=b},skipFly(){if(fly)fly.t=.999},manual(v){manual=v;prev=performance.now()},frame,step,roadNear,lookAt(x,y,z,a,b,c){manual=true;cam.position.set(x,y,z);cam.lookAt(a,b,c)},get bytes(){return world.bytes}};

connectWeather(ride);
function initStart(){
 if(stations.length&&state!=='load')setupStart(ride);
 else requestAnimationFrame(initStart);
}
requestAnimationFrame(initStart);

async function checkNewYear(){
 let mode='off',lost=false
 try{
  const r=await fetch(new URL('../nye.json',import.meta.url),{cache:'no-store',signal:AbortSignal.timeout(6000)})
  if(r.ok)mode=(await r.json()).mode
 }catch(e){lost=!(e instanceof SyntaxError)}
 if(!['full','quiet','sky'].includes(mode))mode='off'
 if(nye){if(!lost)nye.setMode(mode)}
 else if(mode!=='off'&&lm.tower){
  const {start}=await import('./nye.js')
  M.city.nyeWash.value.set(lm.tower.x,lm.tower.z,0,0)
  nye=start({scene,cam,canvas,pl,tower:lm.tower,phone:q.lite||q.phone,wind:U.uWind.value,
    view:on=>{
      sT=9
      if(!on){env(false);return}
      setTOD('night',scene,R,false)
      glowM.night(1)
      trees.night(true)
      const u=sky.material.uniforms
      u.top.value.set(0x050b19)
      u.mid.value.set(0x0a162b)
      u.hor.value.set(0x172944)
      u.cs.value.set(0x0c162a)
      u.cl.value.set(0x1c3048)
      u.gl.value=0
      U.uFogC.value.set(0x14243c)
      U.uSunFog.value.copy(U.uFogC.value)
    },
    zh:()=>lang==='zh',still:()=>active(),wash:M.city.nyeWash,beacon,light:M.city.nyeLight,sky:sky.material.uniforms.top,
    stop:()=>{pl.v=pl.st=pl.turn=0;pad.go=pad.br=pad.st=pad.y=0;for(const k in key)key[k]=0;cards?.closeCard?.();rider.pedal=false}},mode)
 }
}
const loopNewYear=()=>checkNewYear().catch(()=>{}).finally(()=>setTimeout(loopNewYear,30000))
loopNewYear()
