import {comedy} from "./mods/comedy.js";
import {axis, turn, follow, recenter, dragUnits} from './steer.js'
import {stationLinks,arrival,firstStart,endTrigger,fillPlaces} from './places.js';
import {voices} from './mods/voices.js';
import * as T from 'three';import {U,Mirror,deckShade} from './core/fx.js';import {materials,M} from './core/materials.js';import {World} from './core/world.js';import * as light from './mods/light.js';import * as facades from './mods/facades.js';import * as shops from './mods/shops.js';import * as trees from './mods/trees.js';import * as street from './mods/street.js';import * as parks from './mods/parks.js';import {CITY,KS,OFF,rich as rich0} from './core/city.js';import * as PIN from './core/pin.js';import {Life,Signals,Crowd,pedGeo,look as adultLook} from './mods/life.js';import {Q,pick,steps,phoneSteps} from './mods/tiers.js';import {inRing} from './core/geo.js';import * as gates from './mods/gates.js';import * as viaduct from './mods/viaduct.js';
let eg=0,fm=1,lock=false;
import {dec} from './core/geo.js';
import {Rider} from './rider.js';
import {S} from './i18n.js';import {P as ENV_P,LINK} from './core/env.js';
import {EffectComposer} from '../vendor/pp/EffectComposer.js'; import {RenderPass} from '../vendor/pp/RenderPass.js'; import {UnrealBloomPass} from '../vendor/pp/UnrealBloomPass.js'; import {OutputPass} from '../vendor/pp/OutputPass.js';
const $=s=>document.querySelector(s),P=ENV_P,touch=matchMedia('(pointer:coarse)').matches||P.has('touch');
const tier=pick(P,touch),q=CITY.market?{...Q[tier],phone:touch||Q[tier].phone}:Q[tier],{sky,sun,hemi,setTOD}=light;
document.body.classList.toggle('touch',touch);
let lang=P.get('lang')||'zh',tod=P.get('t')||'dusk',wet=P.get('wet')==='1';const t=k=>S[lang][k];
let trip=arrival(CITY,lang,P);
if(trip)$('#load p').textContent=trip.message;
const canvas=$('#c'),R=new T.WebGLRenderer({canvas,antialias:!q.bloom,stencil:true,powerPreference:'high-performance'});R.toneMapping=T.ACESFilmicToneMapping;R.shadowMap.enabled=!!q.shadow;R.shadowMap.type=T.PCFShadowMap;R.info.autoReset=false;
const scene=new T.Scene(),cam=new T.PerspectiveCamera(58,1,.08,12000);scene.add(sky,sun,sun.target,hemi);sky.layers.enable(1);
if(q.shadow){sun.castShadow=true;sun.shadow.mapSize.set(q.shadow,q.shadow);sun.shadow.bias=-.0003;sun.shadow.normalBias=.2}
let shF=0,glowM,fogD0=.001,dpr=Math.min(devicePixelRatio,q.dpr),comp,bloom,mir;const headL=new T.SpotLight(0xffe6bf,0,26,.5,.7,1.4);scene.add(headL,headL.target);
function size(){const w=innerWidth,h=innerHeight;R.setPixelRatio(dpr);R.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix();if(q.bloom){if(!comp){comp=new EffectComposer(R,new T.WebGLRenderTarget(w*dpr,h*dpr,{type:T.HalfFloatType,samples:q.msaa,stencilBuffer:true}));comp.addPass(new RenderPass(scene,cam));bloom=new UnrealBloomPass(new T.Vector2(w/2,h/2),.3,.55,1);comp.addPass(bloom);comp.addPass(new OutputPass())}comp.setPixelRatio(dpr);comp.setSize(w,h);bloom.setSize(w*dpr/3,h*dpr/3);}if(q.refl){mir??=new Mirror(8,8);mir.rt.setSize(w*q.refl|0,h*q.refl|0)}}
size();
addEventListener('resize',()=>{
 size();
 if(CITY.view&&state!=='load')camera(0);
 if(innerWidth>=innerHeight)$('#turnHint')?.remove();
});
 
const WXP={clear:{cloud:.12},partly:{cloud:.5},cloudy:{cloud:1},overcast:{cloud:.95},drizzle:{cloud:.85,rain:.25,wind:2},heavy:{cloud:1,rain:.85,fog:.1,wind:6},rain:{cloud:1,rain:.55,fog:.12,wind:4},storm:{cloud:1,rain:1,fog:.3,wind:10},fog:{cloud:.85,fog:.9,wind:.5},wet:{cloud:.55,wet:.75}};
const AT=NaN,skyNow=()=>Number.isFinite(AT)?AT:Date.now();
let wxS=null,wxA=0;let auto=true,wx=WXP[P.get('wx')]||null,skyN=0,skyT=0;
 const CLEAR={cloud:.22,rain:0,wet:0,wind:1.5};
function streetFog(){
 const start=(auto?U.uNight.value>.05:tod!=='day')?90:110
 U.uFogF.value.set(start,start+95)
}
const env=(first=true)=>{const c=auto?light.setSky(skyNow(),wx||CLEAR,scene,R,first):setTOD(tod,scene,R,wet),n=c.night;skyN++;skyT=performance.now();fogD0=U.uFogD.value;if(CITY.id==='khaosan')streetFog();glowM?.night(n);trees.night(n>.75);if(!auto)U.uWind.value.set(-.6,.8,1.5);else if(!wxS||!wx)U.uWind.value.set(-.6,.8,wx?.wind??1.5);if(bloom){bloom.strength=n<.38?.12+.47*n:.3+.32*(n-.38);bloom.threshold=1;if(CITY.id==='khaosan'&&n>.75){bloom.strength=.08;bloom.threshold=1.3}if(CITY.view?.shift){bloom.strength=.045;bloom.threshold=1.15}}U.uReflOn.value=q.refl?1:0;document.querySelectorAll('[data-tod]').forEach(b=>b.setAttribute('aria-pressed',!auto&&b.dataset.tod===tod));$('#now')?.setAttribute('aria-pressed',auto);$('#wet').setAttribute('aria-pressed',auto?(wx?.rain||0)>.02:wet);dispatchEvent(new Event('ride-sky'))};
const nearTod=()=>U.uNight.value>.7?'night':U.uNight.value>.25?'dusk':'day',manualSky=(a,w)=>{tod=a;wet=!!w;auto=false;env()},goNow=()=>{auto=true;env(true)};
 
const seg=new Map(),segK=new Map(),orbitX=()=>CITY.orbit.x,orbitZ=()=>CITY.orbit.z;
let world,life,sig,idx,rider,market,places=[];const load0=performance.now();materials(q);
const area=CITY.view||CITY.market?CITY.id:/^[a-z]+$/.test(P.get('area')||'')?P.get('area'):CITY.id;try{
 if(CITY.market){
   const module=await import('./mods/'+CITY.id+'/station.js');
   market=await module.load();
   idx=market.idx;
   if(CITY.footOnly){
     const [[x,z],[u,v]]=idx.ends
     const axis=new T.Vector2(u-x,v-z)
     const length=axis.length()
     axis.normalize()
     U.uStreet.value.set(x,z,axis.x,axis.y)
     U.uStreetSize.value.set(length,idx.mist[0])
     const across=new T.Vector2(-axis.y,axis.x)
     for(const [i,{p}] of idx.gates.entries()){
       const a=new T.Vector2(p[0]-x,p[1]-z)
       const b=new T.Vector2(p[2]-x,p[3]-z)
       U.uStreetGates.value[i].set(a.dot(axis),b.dot(axis),a.dot(across),1)
     }
   }
   market.create=module.create;
 }else{
 const res=await fetch(`data/${area}/index.json`);
 if(!res.ok)throw Error(res.status);
 idx=await res.json();
 }
 if(!Array.isArray(idx.chunks)||!idx.origin||!idx.box)throw Error('index');
}catch(e){
 const panel=$('#load');
 panel.querySelector('p').textContent=lang==='en'?'Street data unavailable. Reload to retry.':'街景資料讀取失敗，請重新整理再試。';
 panel.querySelector('i').hidden=true;
 console.warn(e);
 await new Promise(()=>{});
}
const cfg={};let kit=null;if(CITY.kit&&!P.has('nokit')){const m=await import('./mods/kitwire.js');kit=await m.load({kit:CITY.kit,origin:idx.origin,q});cfg._kit=kit.covers}
 
const off=(P.get('off')||'').split(','),only=P.get('only');const mods=(CITY.market?[trees]:[parks,facades,shops,trees,street]).filter(x=>!off.includes(x.id)&&(!only||x.id===only||x.id==='facades'));
const mapR=()=>world.idx.chunks.length>150?Math.min(q.rM,1000):q.rM;world=new World(scene,idx,q,area,mods,cfg);world.onBase=segAdd;world.onUnbase=segDrop;await world.all(orbitX(),orbitZ(),mapR(),0,p=>$('#bar').style.width=p*85+'%');
glowM=light.init({scene,world,lite:q.lite});life=market?null:new Life(scene,world,idx,only&&only!=='life'?{...q,cars:0,peds:0}:q);sig=market?null:new Signals(scene,world.sigs);rider=new Rider();scene.add(rider.g);rider.g.visible=false;
const edge=!market&&CITY.edge?await import('./mods/edge.js'):null;if(edge)await edge.init({scene,box:idx.box,world,lite:q.lite});if(!CITY.view&&!market)gates.init({scene,world,idx,M,lite:q.lite});if(!market)deckShade(idx);const via=viaduct.init({scene,world,idx:kit?kit.outer(idx):idx,M,q}),area3=kit?await kit.build({scene,world}):null;if(area3?.spots?.length)life.setSpots(area3.spots);{ const L=[],near=(m,Q)=>Q.some((b,i)=>{if(!i)return false;const a=Q[i-1],l=(b[0]-a[0])**2+(b[1]-a[1])**2||1,u=Math.max(0,Math.min(1,((m[0]-a[0])*(b[0]-a[0])+(m[1]-a[1])*(b[1]-a[1]))/l));return Math.hypot(m[0]-a[0]-u*(b[0]-a[0]),m[1]-a[1]-u*(b[1]-a[1]))<9});for(const f of idx.rail||[]){const P=[];for(let i=1;i<f.length;i+=2)P.push([f[i],f[i+1]]);if(P.length>1&&!L.some(Q=>near(P[P.length>>1],Q)))L.push(P)}if(L.length)import('./mods/undershade.js').then(m=>m.init({scene,tracks:L})).catch(e=>console.warn('undershade',e))}let train=null;if(via)import('./mods/train.js').then(m=>{const K=viaduct.heights();train=m.fromIndex({scene,q,idx,y:K.y});life?.setSky?.((idx.sky||[]).map(f=>{const p=[];for(let i=3;i<f.length;i+=2)p.push([f[i],f[i+1]]);return{p,y:K.sky[f[0]]??K.sky[1],w:Math.max(1.2,(f[1]||K.skyW)-1.2)}}).filter(s=>s.p.length>1))}).catch(e=>console.warn('train',e));if(life)life.box=idx.box;{ const L=(idx.rail||[]).map(f=>{const P=[];for(let i=1;i<f.length;i+=2)P.push([f[i],f[i+1]]);return P});if(L.length&&CITY.street.median)world.median=(x,z)=>L.some(P=>{for(let i=1;i<P.length;i++){const a=P[i-1],b=P[i],l=(b[0]-a[0])**2+(b[1]-a[1])**2||1,u=Math.max(0,Math.min(1,((x-a[0])*(b[0]-a[0])+(z-a[1])*(b[1]-a[1]))/l));if(Math.hypot(x-a[0]-u*(b[0]-a[0]),z-a[1]-u*(b[1]-a[1]))<8)return true}return false})}
let nye=null
const shore=CITY.boats? (await import('./mods/riverside/station.js')).create({
 scene,world,idx,city:CITY,q,now:()=>{
   const n=Number.isFinite(AT)&&!P.has('cd')?null:nye?.now()
   return n?Date.UTC(n.y,0,1)-CITY.tz*6e4+n.s*1e3:skyNow()
 }
}):null
places=[...idx.places,...(CITY.places||[])];


 
let odd,oddStart=null;let state='load',view=3,pl={x:0,z:0,a:0,v:0,st:0,lean:0,dist:0,time:0,bump:0},fly=null, orbit={x:CITY.orbit.x,z:CITY.orbit.z,yaw:CITY.orbit.yaw,y0:CITY.orbit.yaw,pitch:CITY.orbit.pitch,d:innerWidth<innerHeight?CITY.orbit.dPhone:CITY.orbit.d},near=null,clock=0,cab=null,cabP=0,ff=1;const DS=CITY.dests||[],dsl=$('#dsl');const key={},pad={st:0,go:0,br:0,y:0};
function displayText(e,text){
 e.textContent=text;
 return wrapTuk(e);
}
function wrapTuk(e){
 for(const node of [...e.childNodes]){
  if(node.nodeType!==Node.TEXT_NODE||!/tuk-tuk/i.test(node.data))continue;
  const parts=node.data.split(/(tuk-tuk)/i);
  node.replaceWith(...parts.map((part,i)=>{
   if(i%2===0)return part;
   const span=document.createElement('span');
   span.style.whiteSpace='nowrap';
   span.textContent=part;
   return span;
  }));
 }
 return e;
}
const name=s=>lang==='zh'?s.zh:s.en,hint=(m,ms=2200)=>{const h=$('#hint');displayText(h,m);h.classList.add('on');clearTimeout(hint.t);hint.t=setTimeout(()=>h.classList.remove('on'),ms)};
import {marketTime,streetCamera} from './mods/marketView.js'
const weekendNotice=document.createElement('div')
if(weekendNotice){
 weekendNotice.id='weekendNotice'
 const message=document.createElement('span'),button=document.createElement('button')
 weekendNotice.hidden=true
 button.onclick=()=>auto?manualSky('day',false):goNow()
 weekendNotice.append(message,button)
 document.body.append(weekendNotice)
}
const bazaar=market?.create({...market,scene,world,city:CITY,q,now:()=>marketTime(CITY.id,auto,tod,skyNow()),lang:()=>lang,hint});
document.body.classList.toggle('nobike',!CITY.bike);
if(CITY.market)document.body.classList.add('market');
if(CITY.footOnly)document.body.classList.add('street-view');
if(CITY.view){
 for(const id of ['mm','trip'])$('#'+id).style.display='none'
}
const active=(s=state)=>s==='walk'||s==='ride'||s==='cab';
let turnShown=false;
function showTurnHint(){
 if(!touch||turnShown||innerWidth>=innerHeight)return;
 turnShown=true;
 const key='tb-city-tour-turn-hint';
 try{
   if(localStorage.getItem(key))return;
   localStorage.setItem(key,'1');
 }catch{ }
 const button=document.createElement('button');
 button.id='turnHint';
 button.textContent=lang==='zh'?'手機轉橫，看得更寬':'Turn your phone sideways for a wider view';
 button.onclick=()=>button.remove();
 document.body.append(button);
 setTimeout(()=>button.remove(),4000);
}
const set=s=>{if(state!==s)pl.turn=pl.st=0;state=s;if(s!=='walk')pl.pin=null;if(s==='ride'||s==='cab'){pl.bridge=null;pl.height=0}document.body.classList.toggle('pin',!!pl.pin);document.body.classList.remove('menu');document.body.dataset.s=s;document.body.classList.toggle('play',active(s));rider.g.visible=!CITY.view&&s!=='map'&&s!=='load'&&!pl.pin;if(s==='map'){if(CITY.footOnly)preview(firstStart(CITY,places));canvas.focus();boarding=false;cab?.hide()}if($('#dest').open)closeDest();if(s==='walk')showTurnHint()};
function draw(){odd?.redraw();document.documentElement.lang=lang==='zh'?'zh-Hant-TW':'en';{
 document.title=CITY.pageTitle[lang];
 const description=CITY.description[lang];
 for(const meta of document.querySelectorAll('meta[name="description"],meta[property="og:description"]'))meta.content=description;
 document.querySelector('meta[property="og:title"]').content=document.title;
}
 const brand=$('#brand span');
 const fullTitle=document.title.replace('Think BIG ',''),shortTitle=fullTitle.split(/｜| \| /)[0];
 const narrow=matchMedia('(max-width:760px)');
 const updateBrand=()=>brand.textContent=narrow.matches?shortTitle:fullTitle;
 if(draw.brandMedia)draw.brandMedia.removeEventListener('change',draw.updateBrand);
 draw.brandMedia=narrow;
 draw.updateBrand=updateBrand;
 narrow.addEventListener('change',updateBrand);
 updateBrand();
 brand.title=document.title;
 document.querySelectorAll('[data-t]').forEach(e=>displayText(e,t(e.dataset.t)));$('#q').placeholder=t('find');syncSound();runButton.textContent=lang==='zh'?'跑':'Run';$('#view').textContent=t('view');$('#pc').textContent=t('card');ffUI();$('#places').textContent=lang==='zh'?'換地點':'Places';if(trip)$('#load p').textContent=trip.message;$('#pc').disabled=state==='cab';$('#view').disabled=state==='cab'&&!cab.moto;const bk=$('#bk');bk.hidden=!CITY.bike&&!cab;if(!bk.hidden)displayText(bk,t(state==='walk'?'on':'off'));
 const f=$('#q').value.trim().toLowerCase();$('#list').replaceChildren(...places.filter(s=>!f||(s.zh+s.en+(s.local||'')).toLowerCase().includes(f)).map(s=>{const li=document.createElement('li'),b=document.createElement('button'),d=document.createElement('div'),sm=document.createElement('small');d.textContent=name(s);sm.textContent=CITY.footOnly&&lang==='en'?'':CITY.market?s.en:CITY.sub?name(CITY.sub):lang==='zh'?s.en:s.local||'';if(sm.textContent!==d.textContent&&sm.textContent)d.append(sm);b.append(d);b.onclick=()=>land(s);li.append(b);return li}));
 const st=document.createElement('small');
 const allStations=stationLinks({},lang),here=allStations.find(({id})=>id===CITY.id)?.label.split(/[｜|]/)[0].trim()||'';
 st.textContent=lang==='zh'?`目前開放 ${allStations.length} 站｜你在 ${here}`:`${allStations.length} stations open | You are at ${here}`;
 $('#stations').replaceChildren(st,...stationLinks(CITY,lang).map(({id,label,href})=>{
   const a=document.createElement('a');a.dataset.station=id;a.textContent=label;a.href=href;return a;
 }));
 const h=idx.stats.height_source_buildings,V={y:new Date().getFullYear(),n:h.osm_height+h.levels+h.guess,a:h.osm_height,b:h.levels,c:h.guess,...(CITY.shops||{})};
 const rich=(e,x)=>{rich0(e,x.replace(/\{(\w+)\}/g,(_,k)=>V[k]));return wrapTuk(e)};
 $('#note').replaceChildren();rich($('#note'),CITY.credit[lang]+(lang==='zh'?'｜':' | '));const D=$('#dlgb');D.replaceChildren();let ul;for(const[k,x]of[...CITY.about[lang],...(CITY.shops?.file?[['p',CITY.shops.note[lang]]]:[])]){if(k==='l'){ul??=D.appendChild(document.createElement('ul'));ul.append(rich(document.createElement('li'),x))}else{ul=null;D.append(rich(document.createElement(k==='h'?'h3':'p'),x)) }}
 if(!CITY.boats&&CITY.id!=='songwat'){
 const credits=document.createElement('a');
 credits.href=new URL('../audio/CREDITS.txt',import.meta.url);
 credits.textContent=CITY.market?(lang==='zh'?'街頭人聲來源（CC0）':'Street voices (CC0)'):lang==='zh'?'街頭與跨年人聲來源（CC0）':'Street and New Year voices (CC0)';
 D.append(credits);
 }
 act()}
  
const spot=s=>{
 if(CITY.id==='chitlom'&&s.id==='c2')return [150,19];
 if(s.sp)return s.sp; if(CITY.fixed?.includes(s.id))return s.sp=[s.x,s.z];let n=0,fb=null;const ok=(x,z,r,th)=>{if(world.inB(x,z)||Math.hypot(...world.W.push(x,z,r).slice(2))>.01||!th&&world.W.cross(s.x,s.z,x,z)<1)return false;fb??=[x,z];return n++>14||world.roomy(x,z)},go=p=>s.sp=p,sx=-Math.sin(s.a),cz=Math.cos(s.a);for(const d of[3.2,-3.2,2,-2])if(ok(s.x+sx*d,s.z+cz*d,.75))return go([s.x+sx*d,s.z+cz*d]);const th=world.inB(s.x,s.z);for(const t of[th,1])for(const r of[.75,.5])for(let d=1;d<=(t?12:7);d+=.75)for(let k=0;k<16;k++){const x=s.x+Math.cos(k*.3927)*d,z=s.z+Math.sin(k*.3927)*d;if(ok(x,z,r,t))return go([x,z])}return fb||[s.x,s.z]};
 
let pinB=false;const nap=ms=>new Promise(r=>setTimeout(r,ms)),bring=async s=>{const R=s.load||360,t0=performance.now(),ok=()=>world.ready(s.x,s.z,R)&&(s.must||[]).every(m=>world.inB(...m));for(let n=0;n<4&&performance.now()-t0<25e3;n++){if(n)await nap(500);await world.all(s.x,s.z,R,0,p=>$('#bar').style.width=p*90+'%');while(!world.ready(s.x,s.z,R)&&[...world.ch.values()].some(c=>c.s===.5&&world.dist(c,s.x,s.z)<R)&&performance.now()-t0<25e3)await nap(120);if(ok())return true}return false};
async function landPin(s){if(pinB)return false;pinB=true;warm=1;$('#bar').style.width=0;document.body.classList.add('hold');try{if(!await bring(s)){hint(t('pinFail'),6000);return false}boarding=false;Object.assign(pl,{x:s.x,z:s.z,a:s.a,v:0,st:0,pin:s,ph:PIN.bear(s.a),pp:s.pitch||0});free=freeP=0;set('walk');draw();warm=0;stream(1,true);camera(0);for(const t0=performance.now();!world.idle&&performance.now()-t0<5e3;)await nap(100);await nap(120);hint(t('pinIn'),3600);return true}catch(e){console.error('pin',e);set('map');hint(t('pinFail'),6000);return false}finally{warm=0;pinB=false;document.body.classList.remove('hold')}}
async function land(s,direct=false){oddStart=s;
 pl.bridge=null;pl.height=0;
 if(CITY.view){
   Object.assign(pl,{x:s.x,z:s.z,a:PIN.rad(PIN.stationLens(CITY.view,+(P.get('dir')??CITY.card.dir)).h),v:0})
   free=freeP=0
   set('walk')
   draw()
   camera(0)
   return true
 }
 if(market){
   preview(s)
   rider.g.visible=true
   set('walk')
   draw()
   camera(0)
   return true
 }
 if(s.lock)return landPin(s);if(!world.ready(s.x,s.z,60))await world.all(s.x,s.z,220,0);const p=spot(s);Object.assign(pl,{x:p[0],z:p[1],a:s.a,v:0,st:0});rider.g.visible=true;
 if(direct){
   camA=pl.a;
   set('walk');
   want();
   eye.copy(tE);
   look.copy(tL);
   camera(0);
   draw();
   return true;
 }
 const a=cam.position.clone(),l=new T.Vector3();cam.getWorldDirection(l);fly={t:0,a,q0:cam.quaternion.clone()};set('fly')}
 
function mount(){if(pl.bridge||pl.pin||state!=='walk'||!CITY.bike||lock)return;set('ride');pl.v=0;draw();bell();hint(t(KS<0?'keepL':'keepR'),3200)}
function dismount(){if(state!=='ride'||lock)return;pl.v=Math.min(pl.v,1);pl.lean=0;set('walk');draw()}
addEventListener('ride-draw',()=>draw());const bridgeAction=()=>!boarding&&world.skywalk?.access(pl);
const doMain=()=>{
 if(state==='walk'&&!lock&&!vehicle.open&&!dest.open&&bridgeAction()&&world.skywalk.transfer(pl)){
   free=freeP=0;
   want();eye.copy(tE);look.copy(tL);draw();return
 }
 if(pl.bridge)return;
 return state==='cab'?alight():state==='ride'?dismount():cab?chooseRide():mount();
};
const vehicle=$('#vehicle');
let rides,reach=14;
function chooseRide(){
 if(!rides)return board();
 if(lock||boarding||state!=='walk'||vehicle.open)return;
 if(closed()){hint(closed().note[lang],3200);return}
 $('#vehicleTitle').textContent=lang==='zh'?'搭車':'Choose a ride';
 $('#tukChoice').textContent=lang==='zh'?'1 坐嘟嘟車':'1 Take a tuk-tuk';
 $('#motoChoice').textContent=lang==='zh'?'2 搭計程摩托車':'2 Take a motorbike taxi';
 for(const k in key)key[k]=0;
 pad.go=pad.br=pad.st=pad.y=pl.v=0;
 document.body.classList.remove('menu');
 vehicle.showModal();
 $('#tukChoice').focus();
}
function selectRide(index){
 vehicle.close();
 if(cab!==rides[index]){
   cab.hide();
   cab.sound(null);
   cab=rides[index];
 }
 board();
 canvas.focus();
}
$('#tukChoice').onclick=()=>selectRide(0);
$('#motoChoice').onclick=()=>selectRide(1);
$('#cancelRide').onclick=()=>vehicle.close();
vehicle.addEventListener('keydown',e=>{
 e.stopPropagation();
 if(e.repeat)return;
 if(e.key==='1'||e.key==='2'){
   e.preventDefault();
   selectRide(Number(e.key)-1);
 }
});
vehicle.addEventListener('close',()=>{
 if(!vehicle.open&&document.activeElement===document.body)canvas.focus();
});
 
const RT=market?[]:idx.route||(idx.line?.length?[{id:'main',line:idx.line,v:6.5,lane:KS*2.6}]:[]);
const fade=async f=>{document.body.classList.add('fade');await new Promise(r=>setTimeout(r,260));f();setTimeout(()=>document.body.classList.remove('fade'),90)};
 
 
let roadOff=false;const inShut=()=>(CITY.closures||[]).some(c=>skyNow()>=Date.parse(c.from+OFF)-6e5&&skyNow()<Date.parse(c.to+OFF)),askShut=async()=>{if(!inShut())return;try{const r=await fetch(new URL('../nye.json?t='+Date.now(),import.meta.url),{cache:'no-store',signal:AbortSignal.timeout(6000)});if(r.ok)roadOff=(await r.json())?.mode==='full'}catch{}};const timers=[];
let gone=false;
addEventListener('pagehide',e=>{
 if(e.persisted)return;
 gone=true;timers.forEach(clearTimeout);wxS?.stop();
});
const repeat=(fn,delay,period)=>timers.push(setTimeout(fn,delay),setInterval(fn,period));
repeat(askShut,1e3,6e4);
const closed=()=>roadOff&&(CITY.closures||[]).find(c=>!c.off&&skyNow()>=Date.parse(c.from+OFF)&&skyNow()<Date.parse(c.to+OFF));
 
let boarding=false;function board(){if(pl.bridge||pl.pin&&!rides||state!=='walk'||lock||!cab||boarding)return false;const c=closed();if(c){hint(c.note[lang],3200);return false}reach=rides&&places.some(s=>Math.hypot(s.x-pl.x,s.z-pl.z)<12)?44:14;
if(!cab.call(pl.x,pl.z,38,reach)){hint(t('cabNone'),2600);return false}boarding=true;cabT=0;hint(cab.moto?(lang==='zh'?'摩托車來了，等它停好':'The motorbike taxi is coming. Wait for it to stop.'):t('cabCome'),2600);act();return true}
async function getIn(){boarding=false;await fade(()=>{if(state!=='walk'||!cab.board())return;pl.v=0;free=freeP=0;cabP=0;ff=1;set('cab');cab.sit(rider);draw();openDest()})}
const dest=$('#dest');
function closeDest(){dest.close()}
function stopInput(){
 for(const k in key)key[k]=0;
 pad.go=pad.br=pad.st=pad.y=drag.on=0;
 pad.stick=null;
 $('#stick').firstElementChild.style.transform='';
 pl.v=0;
 if(state==='cab')cab.sound(null);
 rider.pedal=false;
}
async function moveTo(place){
 closeDest();
 if(state==='ride')dismount();
 if(state==='cab')cab.leave();
 cab?.sound(null);
 cabP=0;
 ff=1;
 free=freeP=0;
 Object.assign(pl,{v:0,st:0,lean:0,bump:0});
 $('#hint').classList.remove('on');
 set('map');
 canvas.focus();
 document.body.classList.add('hold');
 try{await land(place,true)}
 finally{document.body.classList.remove('hold')}
}
function openPlaces(automatic=false,ride=false){
 if(!active()||lock||vehicle.open||dest.open)return false;
 if(boarding){boarding=false;cab.hide();cab.sound(null)}
 stopInput();
 document.body.classList.remove('menu');
 $('#mn').setAttribute('aria-expanded','false');
 $('#dst').textContent=ride?t('next'):lang==='zh'?'想去哪裡？':'Where to next?';
 $('#gateNote').hidden=!automatic;
 $('#gateNote').textContent=!automatic?'':pl.bridge?(lang==='zh'?'空橋先逛到這裡。':'The skywalk walk ends here for now.'):CITY.gateNote[lang];
 $('#dsfi').parentElement.hidden=!ride;
 $('#dsff').textContent=t('fast');
 $('#dsx').textContent=ride?t('off'):lang==='zh'?'繼續逛':'Keep exploring';
 $('#dsx').onclick=ride?()=>{closeDest();alight()}:closeDest;
 dsl.replaceChildren();
 // The vehicle only follows the local loop. Other stations use the walking links below.
 if(ride)for(const d of DS.filter(d=>d.id===CITY.id)){
   const li=document.createElement('li'),button=document.createElement('button');
   const label=document.createElement('b'),sub=document.createElement('small');
   label.textContent=d[lang];
   sub.textContent=d.ready?d.sub?.[lang]||'':t('soon');
   button.disabled=!d.ready;
   button.append(label,sub);
   button.onclick=goDest;
   li.append(button);
   dsl.append(li);
 }
 fillPlaces(dsl,CITY,lang,ride?null:places,moveTo);
 dest.scrollTop=0;
 if(automatic||ride)canvas.focus();
 else $('#places').focus();
 dest.showModal();
 dsl.querySelector('button:not(:disabled)').focus();
 return true;
}
$('#places').onclick=()=>openPlaces();
const checkEnd=endTrigger(()=>!warm&&openPlaces(true));
function openDest(){openPlaces(false,true)}
function goDest(){
 closeDest();
 ff=$('#dsfi').checked?5:1;
 ffUI();
 canvas.focus();
 hint(CITY.rideNote[lang],4600);
}
function ffUI(){const b=$('#ffb');b.hidden=state!=='cab';b.textContent=t(ff>1?'slow':'fast');$('#ffn').hidden=!(state==='cab'&&ff>1);$('#ffn').textContent=t('ffNote')}
$('#ffb').onclick=()=>{ff=ff>1?1:5;ffUI();canvas.focus()};
 
const HL=idx.halts||places.map(p=>[p.x,p.z,55]),atHalt=()=>HL.some(h=>Math.hypot(h[0]-pl.x,h[1]-pl.z)<h[2]);let hOK=null,cabT=0;
function alight(){if(state!=='cab'||lock||cabP)return;if(!atHalt())return hint(t('cabHalt'),2600);cabP=1;ff=1;ffUI();hint(t('cabStop'),2200)}
function cabStep(dt){if(cab.st==='idle')return;if(state!=='cab'){cab.step(dt,clock);if(boarding){cabT+=dt;const d=Math.hypot(cab.x-pl.x,cab.z-pl.z);if(cab.st==='wait'&&d<reach+1&&!lock)getIn();else if(cabT>(rides?90:25)||d>70||cab.st==='wait'&&cabT>16){boarding=false;cab.leave()}}return}
  
 for(let i=0;i<(cabP?1:ff);i++){const p=cab.step(dt,clock,!!cabP||lock);if(!p)break;pl.x=p.x;pl.z=p.z;pl.a=p.a;pl.v=p.v;if(p.st==='end')break}cab.calm=true;cab.sit(rider);camA=pl.a;
 if(cab.st==='end'||cabP&&cab.v<.06){const e=cab.st==='end',o=cab.leave();if(!o)return;pl.x=o.x;pl.z=o.z;pl.a=o.a;pl.v=0;const w=world.W.push(pl.x,pl.z,.35);pl.x=w[0];pl.z=w[1];set('walk');want();eye.copy(tE);look.copy(tL);cam.up.set(0,1,0);draw();hint(t(e?'cabEnd':'cabLeft'),3200)}}
if(CITY.cab&&RT.length){const m=await import(`./mods/${CITY.cab.mod}.js`);cab=new m[CITY.cab.ride]({scene,life,q,stops:idx.stops||[]});cab.route(RT[0]);
 if(CITY.moto){
   const moto=new m[CITY.moto]({scene,life,q,stops:idx.stops||[]});
   rides=[cab,moto.route(cab.R)];
   document.body.classList.add('pickup');
 }
}
function act(){let b=null,bd=1e9;for(const s of places){const d=Math.hypot(s.x-pl.x,s.z-pl.z);if(d<bd){bd=d;b=s}}near=b;const ab=$('#ab'),stairs=bridgeAction()
 let x=t(state==='walk'?'on':'off')
 if(stairs){
   if(state!=='walk')x=lang==='zh'?'先下車':'Get off first'
   else if(pl.bridge)x=lang==='zh'?'下天橋':'Go down'
   else x=lang==='zh'?'上天橋':'Go up'
 }
 const sh=state==='walk'?closed():null,sn=$('#shutn'),no=!!pl.pin&&!rides||!CITY.bike&&!cab||!!sh&&!CITY.bike;ab.hidden=!stairs&&(no||!!pl.bridge);$('#bk').hidden=no||!!pl.bridge; sn.hidden=!!pl.pin||!sh||document.body.classList.contains('nye');if(sh&&sn.textContent!==sh.note[lang])displayText(sn,sh.note[lang]);if(ab.textContent!==x)displayText(ab,x);$('#fwb').hidden=!fwAway();return b}
 
function fwAway(){if(pl.pin||state!=='walk'||nye?.mode!=='full'||!CITY.fire)return null;const p=places.find(p=>p.id===CITY.shutStart),s=nye.now().s;return p&&s>=-600&&s<nye.CFG.end&&Math.hypot(pl.x-p.x,pl.z-p.z)>6?p:null}
 
 
function segAdd(c){const K=new Set();segK.set(c.tag,K);for(const r of c.roads){if(r.cl<1)continue;for(let i=1;i<r.p.length;i++){const a=r.p[i-1],b=r.p[i],o={a,b,r,i,t:c.tag,an:Math.atan2(b[1]-a[1],b[0]-a[0])};for(let x=Math.floor((Math.min(a[0],b[0])-22)/40);x<=Math.floor((Math.max(a[0],b[0])+22)/40);x++)for(let z=Math.floor((Math.min(a[1],b[1])-22)/40);z<=Math.floor((Math.max(a[1],b[1])+22)/40);z++){const k=x*9973+z;(seg.get(k)||seg.set(k,[]).get(k)).push(o);K.add(k)}}}}
function segDrop(c){for(const k of segK.get(c.tag)||[]){const a=seg.get(k)?.filter(o=>o.t!==c.tag);a?.length?seg.set(k,a):seg.delete(k)}segK.delete(c.tag)}
let warm=0,svK='',sv=-1,syn=null,sigL=[],sF=0;const nR=q.lite?200:380;let sT=9,sW=0,sz=1e9;function stream(dt,force){sT+=dt;const map=state==='map'||state==='load',x=map?orbit.x:pl.x,z=map?orbit.z:pl.z;if(!warm&&(sT>.25||force)){world.want(x,z,map?mapR():undefined,map?0:undefined);sT=0}
  
 if(life&&sv!==world.ver&&!syn){const N=[...world.loaded()].filter(c=>c.roads&&c.foot&&world.dist(c,x,z)<nR),k=N.map(c=>c.tag).sort().join();if(k===svK){sv=world.ver;sW=0}else{sW+=dt;if(force||sW>1.2||sW>=0&&!world.jobs.length){sv=world.ver;svK=k;sW=0;const all=n=>N.flatMap(c=>c[n]||[]);sigL=all('sig');syn=life.syncG({walls:world.walls,W:world.walls,roads:all('roads'),foot:all('foot'),loaded:()=>N.filter(c=>c.D&&c.store&&c.roads)})}}}
  
 if(syn){const a=performance.now();let d=false;try{do d=syn.next().done;while(!d&&force)}catch(e){console.error('sync',e);svK='';sv=-1;sW=-2;syn=null;return}world.stat.sync=Math.max(world.stat.sync||0,performance.now()-a);if(d){syn=null;sig.setSigs(sigL);sz=1e9}if(!force&&(sF^=1))return}
 world.tick(state==='fly'?9:q.lite?3:4);if(Math.hypot(x-(stream.x??1e9),z-(stream.z??1e9))>50||sz===1e9){stream.x=x;stream.z=z;sz=0;glowM.sync(bazaar?.lamps||world.lamps,x,z,q.rD+60)}}
function roadNear(x,z,max=22,h=null){let best=null,bd=max;for(const s of seg.get(Math.floor(x/40)*9973+Math.floor(z/40))||[]){if(!s.r.n)continue;const dx=s.b[0]-s.a[0],dz=s.b[1]-s.a[1],l=Math.hypot(dx,dz),tt=Math.max(0,Math.min(1,((x-s.a[0])*dx+(z-s.a[1])*dz)/l/l)),ex=x-s.a[0]-dx*tt,ez=z-s.a[1]-dz*tt,d=Math.hypot(ex,ez),pen=h==null?0:Math.abs(Math.sin(s.an-h))*8;if(d+pen<bd){const side=ex*-dz/l+ez*dx/l;best={d,side,w:side>0?s.r.R[s.i]:s.r.L[s.i],px:x-ex,pz:z-ez,an:s.an,o:s.r.ow,r:s.r,on:d<(side>0?s.r.R[s.i]:s.r.L[s.i])};bd=d+pen}}return best}
const en=s=>(s||'').replace(/’/g,"'");let hudT=0,wrongT=0;
 
const where=n=>{
 if(market){
   if(CITY.footOnly&&CITY.sub)return [name(CITY.sub),lang==='zh'?CITY.sub.en:''];
   const road=bazaar.road
   if(road?.onCross?.([pl.x,pl.z]))return [lang==='zh'?'東口橫路':'East Cross Street',lang==='zh'?'East Cross Street':'']
   return [name(CITY.name),lang==='zh'?(CITY.sub?.en||CITY.name.en):'']
 }
 if(CITY.sub)return [name(CITY.name),name(CITY.sub)];const p=!n?.on&&idx.parks?.find(p=>inRing(p.ring,pl.x,pl.z));if(p)return CITY.roadMain==='local'&&p.local&&CITY.roadOK?.includes(p.local)?[p.local,p.en]:lang==='zh'?[p.zh,p.en===p.zh?'':p.en]:[p.en,p.local===p.en?'':p.local];if(!n)return['',''];const e=en(n.r.en)||n.r.n,l=n.r.n&&(!CITY.roadOK||CITY.roadOK.includes(n.r.n))?n.r.n:e, a=CITY.roadMain==='local'?[l,e]:[e,l];return a[0]===a[1]?[a[0],'']:a};
function hud(dt){hudT+=dt;if(hudT<.2)return;const n=roadNear(pl.x,pl.z,24,pl.a),w=where(n);$('#rn').textContent=w[0]||t('lane');$('#rn').lang=/[\u0e00-\u0e7f]/.test(w[0])?'th':'';$('#re').textContent=w[1];if(CITY.bike)$('#spd b').textContent=Math.round(pl.v*3.6);
 if(state==='ride'&&n?.on&&n.r.cl>1&&pl.v>2){const c=Math.cos(pl.a-n.an),bad=n.o?c<-.6?'wrong':0:Math.abs(c)>.7&&n.side*c*KS<-.6&&n.r.cl>2?KS<0?'keepL':'keepR':0;wrongT=bad?wrongT+hudT:0;if(wrongT>1.6){hint(t(bad));wrongT=-7}}hudT=0;const b=act();const e=$('#trip');if(b)e.textContent=CITY.bike?`${name(b)} ${Math.round(Math.hypot(b.x-pl.x,b.z-pl.z))} ${t('m')}`:name(b);mini()}
const mc=$('#mini').getContext('2d');function mini(){const g=mc,W=336,k=.95;g.setTransform(1,0,0,1,0,0);g.fillStyle='#1d1f22';g.fillRect(0,0,W,W);g.translate(W/2,W*.6);g.rotate(-pl.a-Math.PI/2);g.scale(k,k);g.translate(-pl.x,-pl.z);g.lineCap='round';
 { 
  const poly=(L,col)=>{g.fillStyle=col;g.beginPath();for(const r of L){r.forEach((p,i)=>i?g.lineTo(p[0],p[1]):g.moveTo(p[0],p[1]));g.closePath()}g.fill('evenodd')},C=[...world.loaded()].filter(c=>world.dist(c,pl.x,pl.z)<270);
  for(const p of idx.parks||[])poly([p.ring],'#24382a');for(const c of C)for(const[k,r]of c.store?.gr||[])if(k<2)poly(r,'#24382a');for(const c of C)for(const r of c.store?.wr||[])poly(r,'#2f5163');
  g.strokeStyle='#6d7a6c';g.lineWidth=1.8;g.beginPath();for(const c of C)for(const p of c.foot||[])p.forEach((a,i)=>i?g.lineTo(a[0],a[1]):g.moveTo(a[0],a[1]));g.stroke()}
 if(market)for(const {p,r} of WK){
   g.strokeStyle='#a8a399';g.lineWidth=r*2;g.beginPath()
   p.forEach((a,i)=>i?g.lineTo(...a):g.moveTo(...a));g.stroke()
 }
 for(const r of world.roads){const m=r.p[r.p.length>>1];if(Math.abs(m[0]-pl.x)+Math.abs(m[1]-pl.z)>520)continue;g.strokeStyle=r.cl>2?'#d9d9d9':'#85878b';g.lineWidth=r.cl>3?10:r.cl>1?6:3;g.beginPath();r.p.forEach((p,i)=>i?g.lineTo(...p):g.moveTo(...p));g.stroke()} if(pl.bridge){
   g.strokeStyle='#55eac4';g.lineWidth=3;g.beginPath()
   for(const route of world.skywalk.routes){
     g.moveTo(...route[0].a)
     for(const r of route)g.lineTo(...r.b)
   }
   g.stroke()
 }
 for(const s of places){if(Math.hypot(s.x-pl.x,s.z-pl.z)>260)continue;g.fillStyle='#f5f4f2';g.beginPath();g.arc(s.x,s.z,9,0,7);g.fill()}}
 
const B=idx.box,ang=a=>Math.atan2(Math.sin(a),Math.cos(a));
 
let carT=0,carG=0,carX=0,carZ=0,carS=0;function carHit(x,z,r,dt){if(!life||carG>0)return null;let X=0,Z=0,hit=false;for(const o of life.cars){if(!o.p||o.gone)continue;const dx=x-o.x,dz=z-o.z;if(dx*dx+dz*dz>49)continue;const c=Math.cos(o.a),s=Math.sin(o.a),f=dx*c+dz*s,l=-dx*s+dz*c,ex=Math.abs(f)-o.L/2,ez=Math.abs(l)-o.W/2;if(ex>=r||ez>=r)continue;let F=0,D=0;if(ex>0&&ez>0){const d=Math.hypot(ex,ez);if(d>=r)continue;F=ex/d*(r-d);D=ez/d*(r-d)}else if(ex>ez)F=r-ex;else D=r-ez;F*=Math.sign(f)||1;D*=Math.sign(l)||1;const m=Math.hypot(F,D),k=Math.min(1,(8*dt+.02)/m);X+=(F*c-D*s)*k;Z+=(F*s+D*c)*k;hit=true;odd.contact(o,x,z)}if(hit)carS=1;return hit?[X,Z]:null}
const WK=idx.walk?.map(([r,...p])=>({r,p:Array.from({length:p.length/2},(_,i)=>[p[i*2],p[i*2+1]])})),inWalk=(x,z)=>!WK||WK.some(w=>{for(let i=1;i<w.p.length;i++){const a=w.p[i-1],b=w.p[i],l=(b[0]-a[0])**2+(b[1]-a[1])**2,u=Math.max(0,Math.min(1,((x-a[0])*(b[0]-a[0])+(z-a[1])*(b[1]-a[1]))/l));if(Math.hypot(x-a[0]-u*(b[0]-a[0]),z-a[1]-u*(b[1]-a[1]))<w.r)return true}return false});let wkB=0,wkT=-99;
const inEndZone=(x,z)=>CITY.walkEnds?.some(([a,b,r])=>Math.hypot(x-a,z-b)<r);
const atEnd=(x,z)=>WK.some(w=>[[w.p[0],w.p[1]],[w.p.at(-1),w.p.at(-2)]].some(([e,q])=>{const l=Math.hypot(e[0]-q[0],e[1]-q[1]),ux=(e[0]-q[0])/l,uz=(e[1]-q[1])/l,d=(x-e[0])*ux+(z-e[1])*uz;return d>=-Math.min(l,w.r)&&Math.abs((x-e[0])*uz-(z-e[1])*ux)<w.r&&Math.cos(pl.a)*ux+Math.sin(pl.a)*uz>.5}));function step(dt){if(odd.flying)return;
 if(vehicle.open||dest.open)return;
 const run=key.ShiftLeft||key.ShiftRight||$('#run').getAttribute('aria-pressed')==='true';
 if(CITY.view){
   const ax=(key.KeyD||key.ArrowRight?1:0)-(key.KeyA||key.ArrowLeft?1:0)+pad.st
   const move=(key.KeyW||key.ArrowUp||pad.go||pad.y<-.35?1:0)-(key.KeyS||key.ArrowDown||pad.y>.35?1:0)
   turn(pl,'market',lock?0:ax,dt)
   pl.v=lock||key.Space?0:move*(run?4.5:1.9)
   pl.z=PIN.clamp(pl.z+dt*pl.v,-50,50)
   checkEnd(state,pl.x,pl.z,Math.abs(pl.z)===50&&pl.v*pl.z>0)
   return
 }
 if(state==='cab')return;if(pl.pin){ pl.v=0;if(!lock){pl.ph+=((key.ArrowRight||key.KeyD?1:0)-(key.ArrowLeft||key.KeyA?1:0))*38*dt;pl.pp+=((key.ArrowUp||key.KeyW?1:0)-(key.ArrowDown||key.KeyS?1:0))*26*dt}return}const F=!lock,L=F&&(key.ArrowLeft||key.KeyA),Rr=F&&(key.ArrowRight||key.KeyD),go=F&&(key.ArrowUp||key.KeyW||pad.go),bk=F&&(key.ArrowDown||key.KeyS),br=key.Space||pad.br||state==='ride'&&pad.y>.45,ax=Math.max(-1,Math.min(1,(Rr?1:0)-(L?1:0)+(F?pad.st:0)));
 if(state!=='ride'){const M=run?4.5:1.9;pl.v+=((go||pad.y<-.35?M:bk||pad.y>.5?-1:0)-pl.v)*Math.min(1,dt*9);turn(pl,market?'market':'walk',ax,dt)}
 else{if(go)pl.v+=((key.ShiftLeft||key.ShiftRight)?7.6-pl.v:5.9-pl.v)*.42*dt*(pl.v<2?1.7:1);else pl.v-=Math.min(Math.abs(pl.v),.42*dt)*Math.sign(pl.v);if(br||bk&&pl.v>.1)pl.v=Math.max(0,pl.v-5.2*dt);else if(bk)pl.v=Math.max(-.8,pl.v-1.5*dt);turn(pl,'ride',ax,dt);rider.pedal=go}
 const ox=pl.x,oz=pl.z;let x=pl.x+Math.cos(pl.a)*pl.v*dt,z=pl.z+Math.sin(pl.a)*pl.v*dt;if(world.skywalk&&!boarding&&world.skywalk.move(pl,x,z,state==='walk')){
   checkEnd(state,pl.x,pl.z,!!pl.bridge&&world.skywalk.atEnd(pl))
   return
 }
 const r=state==='walk'?.3:.5;let hx=0,hz=0;const one=(px,pz)=>{const c=carHit(px,pz,state==='walk'?.3:.36,dt);if(c){px+=c[0];pz+=c[1];hx+=c[0];hz+=c[1]}const p=world.W.push(px,pz,r);hx+=p[2];hz+=p[3];return c?[p[0],p[1],p[2]+c[0],p[3]+c[1]]:p};let p=one(x,z);x=p[0];z=p[1];if(state==='ride'){const f=[x+Math.cos(pl.a)*.62,z+Math.sin(pl.a)*.62],k=one(...f);x+=k[0]-f[0];z+=k[1]-f[1]}
 const crossed=world.W.cross(ox,oz,x,z)<1;if(crossed){x=ox;z=oz;pl.v=0}
  let stoppedAtWall=false;
  if(market&&!crossed){
    const target=bazaar.solids.slide(ox,oz,x,z)
    stoppedAtWall=Math.hypot(target[0]-x,target[1]-z)>.001;
    x=target[0]
    z=target[1]
  }
  const blocked=WK&&!inWalk(x,z)&&inWalk(ox,oz);
  if(blocked){x=ox;z=oz;pl.v=0}
 carG=Math.max(0,carG-dt);if(!go||!carS&&!carT||Math.hypot(x-carX,z-carZ)>.5){carT=0;carX=x;carZ=z}else if((carT+=dt)>2.5){carT=0;carG=3}const car=carS;carS=0;
 const hl=Math.hypot(hx,hz);
 const stuck=WK&&(crossed||hl>1e-4*dt&&!car)&&(go||pad.y<-.35)&&Math.hypot(x-ox,z-oz)<dt*.7&&atEnd(x,z);
 wkB=stuck?wkB+dt:0;
 if(hl>1e-4){const into=-(hx*Math.cos(pl.a)+hz*Math.sin(pl.a))/hl;if(into>.55&&Math.abs(pl.v)>.3){if(pl.v>2.2){pl.bump=.35;thud()}if(car&&go){ pl.v=Math.min(pl.v,1);const g=Math.cos(pl.a)*-hz+Math.sin(pl.a)*hx;pl.a+=(Math.abs(ax)>.2?Math.sign(ax):Math.sign(g)||1)*1.5*dt}else pl.v=0}else if(into>0){pl.v*=1-into*dt*5;const c=Math.cos(pl.a)*-hz+Math.sin(pl.a)*hx;pl.a+=Math.sign(c)*into*dt*1.6}}
  if(edge){const E=edge.nearest(x,z),out=-(Math.cos(pl.a)*E.nx+Math.sin(pl.a)*E.nz)*Math.sign(pl.v||1);if(E.d>25)eg=0;else if(out>.15&&E.d<12){if(eg<1&&E.d<9){eg=1;hint(t('edge'),4200)}if(state==='ride'&&pl.v>0){const m=.9+Math.max(0,E.d-.6)*.5;if(pl.v>m)pl.v=Math.max(m,pl.v-6*dt);if(go&&E.d<2.4){const g=Math.cos(pl.a)*E.nz-Math.sin(pl.a)*E.nx;pl.a+=(Math.abs(ax)>.2?Math.sign(ax):Math.sign(g)||1)*1.5*dt}}}
 const m=5.2;x=Math.max(B[0]+m,Math.min(B[2]-m,x));z=Math.max(B[1]+m,Math.min(B[3]-m,z))}
 pl.x=x;pl.z=z;
 const end=blocked||wkB>.7;
 const atGate=state==='walk'&&gates.nearGate(x,z)&&
   (!CITY.footOnly||((go||bk||Math.abs(pad.y)>.35)&&(crossed||blocked||stoppedAtWall||hl>.001)));
 const reachedEnd=end&&(market||inEndZone(x,z));
 if(state==='walk'&&end&&!atGate&&!reachedEnd&&clock-wkT>12){wkT=clock;hint(t('cabFar'),2600)}
 checkEnd(state,x,z,atGate||reachedEnd);
 if(state==='ride')for(const s of idx.stops){const f=q=>(q[0]-s[0])*Math.cos(s[2])+(q[1]-s[1])*Math.sin(s[2]);if(Math.abs(x-s[0])>9||Math.abs(z-s[1])>9)continue;if(f([ox,oz])<0&&f([x,z])>=0&&Math.cos(pl.a-s[2])>.7&&Math.abs(-(x-s[0])*Math.sin(s[2])+(z-s[1])*Math.cos(s[2]))<7&&life.light(s[3],clock)==='r')hint(t('red'))}}
 
const eye=new T.Vector3(),look=new T.Vector3(),tE=new T.Vector3(),tL=new T.Vector3();let camA=0,fovX=58,free=0,freeP=0;
 
const DG=[0,.3,-.3,.6,-.6,.9,-.9,1.25,-1.25],TR=[.24,.55,.2,.18,.28,.2,.2];let dg=0,dgT=0,dgB=0,dgF=0,dgL=[],dgX=1e9,dgZ=0,dgR=0;
function trunks(){if(Math.hypot(pl.x-dgX,pl.z-dgZ)<3&&clock-dgR<2)return;dgX=pl.x;dgZ=pl.z;dgR=clock;dgL=[];for(const c of world.loaded()){if(!c.store?.trees||c.i*200>pl.x+14||c.i*200+200<pl.x-14||c.j*200>pl.z+14||c.j*200+200<pl.z-14)continue;for(const t of c.store.trees)if(Math.abs(t.x-pl.x)<14&&Math.abs(t.z-pl.z)<14)dgL.push([t.x,t.z,Math.min(1.1,TRUNK(t))])}}
const TRUNK=t=>.12+(TR[t.s]??.2)*t.w*Math.abs(t.iv||1);
 
function treeAt(a,D){const c=Math.cos(a),s=Math.sin(a),ox=-c*D+s*-.55,oz=-s*D+c*.55,l=ox*ox+oz*oz;for(const[x,z,r]of dgL){const dx=x-pl.x,dz=z-pl.z,t=(dx*ox+dz*oz)/l;if(t<.06||t>1.08)continue;const k=Math.min(1,t);if(Math.hypot(dx-ox*k,dz-oz*k)<r+.12+.16*(1-k))return true}return false}
function dodge(dt){if(state==='cab'||view===1&&state==='ride'){dgT=dg=0;return}trunks();const a=camA+free,D=(state==='ride'?3.5+Math.abs(pl.v)*.16:3.4),slow=state==='ride'&&Math.abs(pl.v)>1.5;
 if(treeAt(a+dgT,D)){dgB+=dt;if(dgB>(slow?.45:.15)){let b=null;for(const g of DG){if(slow&&Math.abs(g)>.6||treeAt(a+g,D))continue;const c=Math.cos(a+g),s=Math.sin(a+g);if(world.W.cross(pl.x,pl.z,pl.x-c*D-s*.55,pl.z-s*D+c*.55,1)<.8)continue;const v=Math.abs(g)+Math.abs(g-dgT)*.4;if(!b||v<b[0])b=[v,g]}if(b)dgT=b[1];dgB=0}dgF=0}
 else{dgB=0;if(dgT&&!treeAt(a,D)){dgF+=dt;if(dgF>1.2){dgT=0;dgF=0}}else dgF=0}
 dg+=Math.max(-1,Math.min(1,(dgT-dg)*3))*dt*(slow?.8:1.6)}
let tooNear=false;
function want(){
 if(pl.bridge){
   const a=(view===1?pl.a:camA)+free,c=Math.cos(a),s=Math.sin(a)
   const h=pl.height+1.6
   const distance=view===1?0:world.skywalk.cameraDistance(pl,c,s)
   tE.set(pl.x-c*distance,h+(view===1?0:.48),pl.z-s*distance)
   if(view!==1)world.skywalk.clearCamera(pl,tE)
   tL.set(pl.x+c*7,h+freeP*8,pl.z+s*7)
   rider.g.visible=!pl.pin&&view!==1&&Math.hypot(eye.x-pl.x,eye.z-pl.z)>.8 // m, a closer camera would sit inside the head
   tooNear=!rider.g.visible
   return
 }
 if(tooNear){tooNear=false;rider.g.visible=!CITY.view&&active(state)&&!pl.pin}
 const c=Math.cos(pl.a),s=Math.sin(pl.a);if(view===1&&(state==='ride'||market)){const h=1.57;tE.set(pl.x-c*.2-s*pl.lean*h*.0+(-s)*Math.sin(pl.lean)*h,h,pl.z-s*.2+c*Math.sin(pl.lean)*h);const la=pl.a+free;tL.set(tE.x+Math.cos(la)*10,h-2.25+freeP*8,tE.z+Math.sin(la)*10);return}
 const a=camA+free+dg,ca=Math.cos(a),sa=Math.sin(a),D0=(state==='ride'?3.5+Math.abs(pl.v)*.16:3.4)*(innerWidth<innerHeight?1.25:1),D=D0,H=1.75-freeP*1.6;let ox=pl.x-ca*D+sa*-.55,oz=pl.z-sa*D+ca*.55;const k=Math.min(world.W.cross(pl.x,pl.z,ox,oz,1),life?.camHit?.(pl.x,pl.z,ox,oz)??1);if(k<1){const f=Math.max(.12,k-.12);ox=pl.x+(ox-pl.x)*f;oz=pl.z+(oz-pl.z)*f}tE.set(ox,Math.max(.4,H),oz);tL.set(pl.x+ca*7,1.55+Math.max(0,freeP)*13,pl.z+sa*7)}
function changeStationView(){
 pl.a=PIN.rad(view===1?270:CITY.card.dir)
 free=freeP=0
 camera(0)
}
function preview(s){oddStart=s;
 Object.assign(pl,{x:s.x,z:s.z,a:s.a,v:0,st:0})
 camA=s.a
 free=freeP=0
 orbit.x=s.x
 orbit.z=s.z
}
function camera(dt){
 if(!drag.on&&pl.v>1.2&&state!=='cab'){
   free*=recenter(dt)
   freeP*=recenter(dt)
 }
 if(market){
   const intro=state==='map'
   if(CITY.footOnly)rider.g.visible=!intro&&view===3
   const sway=intro&&!matchMedia('(prefers-reduced-motion: reduce)').matches ? .035*Math.sin(clock*.45) : 0
   const angle=pl.a+(intro?sway:free)
   if(CITY.footOnly&&!intro&&view===3){
     camA=pl.a
     want()
     cam.position.copy(tE)
     cam.lookAt(tL)
     cam.fov=innerWidth<innerHeight?56*1.12:56
     cam.near=.08
     cam.updateProjectionMatrix()
     rider.g.visible=Math.hypot(tE.x-pl.x,tE.z-pl.z)>.8
     return
   }
   streetCamera(cam,pl,angle,bazaar.path,world.W,intro||view===1,freeP)
   camA=angle
   return
 }
 if(CITY.view){
   const map=state==='map'
   const dir=map?+(P.get('dir')??CITY.card.dir):90+(pl.a+free)*180/Math.PI
   const o=PIN.stationLens(CITY.view,dir,freeP*180/Math.PI,58/fovX)
   free=freeP=0
   camA=pl.a=PIN.rad(o.h)
   cam.position.set(0,2.62,map?0:pl.z)
   cam.rotation.set((o.p+(CITY.view.shift?0:16))*Math.PI/180,-o.h*Math.PI/180,0,'YXZ')
   cam.near=.08
   cam.fov=CITY.view.horizontal?360/Math.PI*Math.atan(Math.tan(CITY.view.horizontal*Math.PI/360)/Math.min(cam.aspect,16/9)):o.fov
   cam.updateProjectionMatrix()
   if(CITY.view.shift)cam.projectionMatrix.elements[9]=CITY.view.shift
   cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert()
   return
 }
 if(state==='map'){if(!drag.on&&!drag.used)orbit.yaw=orbit.y0+Math.sin(clock*.07)*.1;const c=Math.cos(orbit.pitch)*orbit.d;cam.position.set(orbit.x+Math.cos(orbit.yaw)*c,Math.sin(orbit.pitch)*orbit.d,orbit.z+Math.sin(orbit.yaw)*c);if(CITY.mapViews)clearRoof(cam.position);cam.lookAt(orbit.x,innerWidth<innerHeight?CITY.orbit.lookPhone:CITY.orbit.look,orbit.z);cam.fov=mapFov(); cam.updateProjectionMatrix();return}
 if(pl.pin){ const o=PIN.hold(pl.pin,pl.ph,pl.pp,56,innerWidth/innerHeight),a=PIN.rad(o.h),e=o.p*Math.PI/180;pl.ph=o.h;pl.pp=o.p;pl.a=camA=a;free=freeP=0;cam.position.set(pl.x,1.62,pl.z);cam.up.set(0,1,0);cam.lookAt(pl.x+Math.cos(a)*Math.cos(e),1.62+Math.sin(e),pl.z+Math.sin(a)*Math.cos(e));eye.copy(cam.position);cam.fov=o.fov;cam.updateProjectionMatrix();return}
 if(state==='fly'){fly.t=Math.min(world.ready(pl.x,pl.z,150)?1:.9,fly.t+dt/2.4);camA=pl.a;want();const e=1-Math.pow(1-fly.t,3),p=fly.a.clone().lerp(tE,e);p.y=fly.a.y+(tE.y-fly.a.y)*(1-Math.pow(1-fly.t,4));cam.position.copy(p);const m=new T.Object3D();m.position.copy(p);m.up.set(0,1,0);cam.quaternion.copy(fly.q0).slerp(lookQ(p,tL),Math.min(1,e*1.15));cam.fov=mapFov()+(58-mapFov())*e;cam.updateProjectionMatrix();if(fly.t>=1){eye.copy(tE);look.copy(tL);set('walk');draw();hint(t(CITY.bike||cab?'arrive':'arriveW'),3600)}return}
 if(state==='cab'){ cab.camera(cam,dt,cab.moto?view:1,free,Math.max(-.6,Math.min(.35,freeP)),(a,b,c,d)=>world.W.cross(a,b,c,d,1));if(!drag.on&&pl.v>1.2){free*=1-Math.min(1,dt*.9);freeP*=1-Math.min(1,dt*.9)}return}
 camA+=ang(pl.a-camA)*(view===1?1:follow(dt));if(!pl.bridge)dodge(dt);want();const k=view===1?1:follow(dt);eye.lerp(tE,pl.bridge?1:k);look.lerp(tL,pl.bridge?1:k);cam.position.copy(eye);const sp=Math.abs(pl.v)/6;if(state==='ride'){const w=clock*7;cam.position.y+=Math.sin(w*1.3)*.006*sp+(pl.bump>0?Math.sin(clock*60)*.03*pl.bump:0)}pl.bump=Math.max(0,pl.bump-dt);cam.lookAt(look);if(state==='ride')cam.rotateZ(-pl.lean*(view===1?.55:.18));fovX+=((view===1?72:56)+sp*sp*9-fovX)*Math.min(1,dt*4);cam.fov=innerWidth<innerHeight?fovX*1.12:fovX;cam.updateProjectionMatrix();}
const roofCache=new WeakMap();
function clearRoof(pos){
 const {x,z}=pos;
 const lift=([ring,h])=>{
  if(pos.y>=h+30)return;
  let near=inRing(ring,x,z);
  for(let i=0;!near&&i<ring.length;i++){
   const [a,b]=ring[i],[u,v]=ring[(i+1)%ring.length],dx=u-a,dz=v-b;
   const t=Math.max(0,Math.min(1,((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz||1)));
   near=Math.hypot(x-a-t*dx,z-b-t*dz)<30;
  }
  if(near)pos.y=h+30;
 };
 kit?.roofs.forEach(lift);
 for(const c of world.ch.values()){
  if(!c.D)continue;
  if(!roofCache.has(c.D)){
   const fix=facades.settle(c.D.b,cfg,r=>dec(c,r));
   roofCache.set(c.D,c.D.b.map((b,i)=>[dec(c,b[7][0]),fix.get(i)?.H??b[1]/10]));
  }
  roofCache.get(c.D).forEach(lift);
 }
}
const mapFov=()=>innerWidth<innerHeight?62:46;
const lookQ=(p,l)=>new T.Quaternion().setFromRotationMatrix(new T.Matrix4().lookAt(p,l,new T.Vector3(0,1,0)));
 
const runButton=$('#run');
runButton.onclick=()=>{
  runButton.setAttribute('aria-pressed',runButton.getAttribute('aria-pressed')!=='true');
  canvas.focus();
};
let footNoise,footPhase,ac,wind,tyre,voice,stallSound,muted=false,enabled=false,away=false;
function syncSound(){
  const b=$('#quickSound');
  b.setAttribute('aria-pressed',enabled);
  b.textContent=lang==='zh'?'聲音'+(enabled?'開':'關'):'Sound '+(enabled?'on':'off');
}
function startSound(){if(!muted) sound(true)}
function toggleSound(){muted=enabled;sound(!enabled)}
function pauseSound(){
  ac?.suspend();
}
function resumeSound(){if(enabled&&!away&&!document.hidden) ac?.resume()?.catch(()=>sound(false))}
document.addEventListener('visibilitychange',()=>document.hidden?pauseSound():resumeSound());
addEventListener('pagehide',()=>{away=true;pauseSound()});
addEventListener('pageshow',()=>{away=false;resumeSound()});
function createSound(){
  const Context=globalThis.AudioContext||globalThis.webkitAudioContext;
  if(!Context)return false;
  try{if(navigator.audioSession)navigator.audioSession.type='playback'}catch{}
  try{ac=new Context()}catch{return false}
  footNoise=ac.createBuffer(1,Math.ceil(ac.sampleRate*.09),ac.sampleRate);
  const samples=footNoise.getChannelData(0);
  for(let i=0;i<samples.length;i++)samples[i]=Math.random()*2-1;
  const buffer=ac.createBuffer(1,ac.sampleRate*3,ac.sampleRate);
  const data=buffer.getChannelData(0);
  let low=0;
  for(let i=0;i<data.length;i++){
    low=low*.97+(Math.random()*2-1)*.03;
    data[i]=low*6;
  }
  function ambience(frequency,gain){
    const source=ac.createBufferSource(),filter=ac.createBiquadFilter(),volume=ac.createGain();
    source.buffer=buffer;
    source.loop=true;
    filter.type='bandpass';
    filter.frequency.value=frequency;
    filter.Q.value=.5;
    volume.gain.value=gain;
    source.connect(filter).connect(volume).connect(ac.destination);
    source.start();
    return volume;
  }
  if(CITY.boats){
    ambience(125,.045);
    const water=ambience(690,.055);
    const swell=ac.createOscillator(),depth=ac.createGain();
    swell.frequency.value=.19;
    depth.gain.value=.022;
    swell.connect(depth).connect(water.gain);
    swell.start();
  }else if(CITY.id==='songwat'){
    const motor=ac.createOscillator(),volume=ac.createGain();
    motor.type='triangle';
    motor.frequency.value=74;
    volume.gain.value=.016;
    motor.connect(volume).connect(ac.destination);
    const drift=ac.createOscillator(),range=ac.createGain();
    drift.frequency.value=.12;
    range.gain.value=13;
    drift.connect(range).connect(motor.frequency);
    drift.start();
    motor.start();
    ambience(460,.025);
  }else if(market){
    stallSound=ambience(720,0);
    const bustle=ac.createOscillator(),depth=ac.createGain();
    bustle.frequency.value=.26;
    depth.gain.value=.003;
    bustle.connect(depth).connect(stallSound.gain);
    bustle.start();
  }else{
    ambience(180,.32);
    ambience(820,.095);
  }
  wind=ambience(700,0);
  tyre=ambience(2100,0);
  return true;
}
function sound(on){
  if(on&&!ac&&!createSound())return;
  enabled=on;
  if(on){
    resumeSound();
    if(!CITY.boats&&CITY.id!=='songwat')voice??=voices(ac,life||bazaar,!market);
  }else{
    cab?.sound(null);
    voice?.stop();
    voice=null;
    pauseSound();
    document.dispatchEvent(new Event('soundoff'));
  }
  $('#snd').setAttribute('aria-pressed',on);
  syncSound();
}

const ding=(f,d,g)=>{if(!ac||ac.state!=='running')return;const o=ac.createOscillator(),v=ac.createGain();o.frequency.value=f;v.gain.setValueAtTime(g,ac.currentTime);v.gain.exponentialRampToValueAtTime(.0001,ac.currentTime+d);o.connect(v).connect(ac.destination);o.start();o.stop(ac.currentTime+d)},bell=()=>{ding(2350,.9,.12);ding(3140,.7,.07);setTimeout(()=>ding(2350,.9,.1),130)},thud=()=>ding(75,.25,.4);
 
addEventListener('keydown',e=>{if((e.repeat&&!key[e.code])||vehicle.open||e.target.tagName==='INPUT'||document.querySelector('dialog[open]'))return;key[e.code]=1;if(active()){if(e.target.tagName==='BUTTON'&&e.code==='Space')return;if(/Arrow|Space/.test(e.code))e.preventDefault();if(e.repeat)return;if(e.code==='KeyE'&&!document.body.classList.contains('menu')&&!odd.press())doMain();if(e.code==='KeyC')$('#pc').click();if(e.code==='KeyV')$('#view').click();if(e.code==='KeyB'&&state!=='cab')bell()}});addEventListener('keyup',e=>key[e.code]=0);addEventListener('blur',()=>{for(const k in key)key[k]=0;pad.go=pad.br=pad.st=pad.y=0});
const drag={on:0,mv:0};canvas.addEventListener('pointerdown',e=>{if(drag.on)return;drag.on=1;drag.id=e.pointerId;drag.mv=0;drag.x=e.clientX;drag.y=e.clientY;canvas.setPointerCapture(e.pointerId)});canvas.addEventListener('pointermove',e=>{if(!drag.on||drag.id!==e.pointerId)return;if(state==='map')drag.used=1;const dx=e.clientX-drag.x,dy=e.clientY-drag.y;drag.x=e.clientX;drag.y=e.clientY;drag.mv+=Math.abs(dx)+Math.abs(dy);const units=dragUnits(innerWidth<innerHeight);if(state==='map'){if(e.shiftKey||e.buttons===2){orbit.yaw+=dx*units.map;orbit.pitch=Math.max(.25,Math.min(1.35,orbit.pitch+dy*units.pitch))}else{const k=orbit.d*.0011,c=Math.cos(orbit.yaw),s=Math.sin(orbit.yaw);orbit.x+=(s*dx-c*dy)*k;orbit.z+=(-c*dx-s*dy)*k;orbit.x=Math.max(B[0],Math.min(B[2],orbit.x));orbit.z=Math.max(B[1],Math.min(B[3],orbit.z))}}else if(pl.pin){pl.ph+=dx*units.pinYaw;pl.pp+=dy*units.pinPitch}else{free=Math.max(-2.6,Math.min(2.6,free+dx*units.yaw));freeP=Math.max(-.6,Math.min(.95,freeP+dy*units.pitch))}});canvas.addEventListener('pointerup',e=>{if(drag.id===e.pointerId)drag.on=0});canvas.addEventListener('pointercancel',e=>{if(drag.id===e.pointerId)drag.on=0});canvas.addEventListener('contextmenu',e=>e.preventDefault());canvas.addEventListener('wheel',e=>{e.preventDefault();orbit.d=Math.max(260,Math.min(1900,orbit.d*(1+e.deltaY*.001)))},{passive:false});
const hold=(el,k)=>{
 const ids=new Set()
 el.addEventListener('pointerdown',e=>{
   ids.add(e.pointerId)
   pad[k]=1
   el.setPointerCapture(e.pointerId)
 })
 for(const type of ['pointerup','pointercancel','lostpointercapture'])el.addEventListener(type,e=>{
   ids.delete(e.pointerId)
   pad[k]=Number(ids.size>0)
 })
 addEventListener('blur',()=>ids.clear())
}
hold($('#pb'),'go')
{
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
$('#ab').onclick=doMain;$('#fwb').onclick=()=>{const p=fwAway();if(!p)return;$('#fwb').hidden=true;free=freeP=0;land(p);canvas.focus()};$('#bk').onclick=()=>{doMain();if(!vehicle.open)canvas.focus()};$('#mn').onclick=()=>document.body.classList.toggle('menu');$('#lv').onclick=()=>set('map');$('#view').onclick=()=>{if(pl.pin)return;view=view===3?1:3;if(CITY.view)changeStationView();rider.fp(view===1);draw();canvas.focus()};$('#map').onclick=()=>{set('map')};$('#lang').onclick=()=>{lang=lang==='zh'?'en':'zh';draw()};$('#wet').onclick=()=>auto?manualSky(nearTod(),!((wx?.rain||0)>.02)):manualSky(tod,!wet);if($('#now'))$('#now').onclick=goNow;$('#snd').onclick=$('#quickSound').onclick=toggleSound;document.querySelectorAll('[data-tod]').forEach(b=>b.onclick=()=>manualSky(b.dataset.tod,auto?(wx?.rain||0)>.02:wet));$('#q').oninput=draw;$('#src').onclick=()=>$('#dlg').showModal();
 
const perf={ms:[],calls:0,tris:0,loadMs:0,slow:0};let prev=performance.now(),manual=false;const v3=new T.Vector3();
function frame(dt){odd.begin(dt);clock+=dt;skyTick(dt);if(auto&&!Number.isFinite(AT)&&performance.now()-skyT>60000)env(false);U.uTime.value=clock;if(active()&&!dest.open){let r=dt;while(r>1e-5){const s=Math.min(r,1/60);step(s);r-=s}hud(dt)}
 rider.g.position.set(pl.x,CITY.footOnly?(CITY.id==='songwat'?.2:.15):pl.height||0,pl.z);rider.g.rotation.y=-pl.a;rider.pose(state==='ride'?'ride':state==='cab'?'sit':'walk',state==='cab'?0:pl.v,dt,pl.st,pl.lean);rider.fp(state==='cab'||view===1&&(state==='ride'||market||pl.bridge));
 const m=state==='map'&&!CITY.view; fm+=((m?1:0)-fm)*Math.min(1,dt*2);if(Math.abs(fm-(m?1:0))<.004)fm=m?1:0;U.uMapFade.value=fm;U.uFogD.value=fogD0*(1-.91*fm);U.uFogH.value=.0035-.0029*fm;U.uFogF.value.set(1300+3000*fm,3000+3200*fm);if(CITY.id==='khaosan')streetFog();else if(market)U.uFogF.value.set(19,40);glowM.back(fm);cam.near=m?2:.08;glowM.far(!market&&!CITY.view&&(m||state==='fly'),orbit.x,orbit.z,Math.min(mapR(),1e4));stream(dt);life?.update(dt,clock,m?orbit.x:pl.x,m?orbit.z:pl.z,m?0:Math.max(.01,pl.v));if(cab&&!vehicle.open&&!dest.open)cabStep(dt);{const h=state!=='cab'||atHalt();if(h!==hOK){hOK=h;for(const b of['#ab','#bk'])$(b).setAttribute('aria-disabled',!h)}}sig?.update(clock,life);via?.update();area3?.update(); if(nyeO)area3?.bigscreen?.tick(nyeO);train?.update(dt);if(!m&&edge)edge.update(pl.x,pl.z);camera(dt);bazaar?.update(dt,clock,U.uNight.value,undefined,{pl,eye:cam.position,cam,places,footOnly:CITY.footOnly,person:odd.available?odd.person:undefined});shore?.update(dt,clock,U.uNight.value);if(weekendNotice){
 const show=auto?!!(CITY.quiet&&bazaar?.quiet&&state==='walk'):state!=='load'&&state!=='pick'
 weekendNotice.hidden=!show
 const mode=auto?'live':CITY.id==='chatuchak'&&tod==='day'?'weekend':tod
 if(show&&weekendNotice.mode!==lang+mode){
   weekendNotice.mode=lang+mode
   weekendNotice.classList.toggle('preview',!auto)
   const labels=lang==='zh'
     ?{weekend:'示意：週末白天',day:'示意：白天',dusk:'示意：傍晚',night:'示意：夜晚'}
     :{weekend:'Preview: weekend daytime',day:'Preview: daytime',dusk:'Preview: dusk',night:'Preview: night'}
   weekendNotice.firstChild.textContent=auto?CITY.quiet[lang]:labels[mode]
   weekendNotice.lastChild.textContent=auto
     ?(lang==='zh'?'看週末市集':'See the weekend market')
     :(lang==='zh'?'回到曼谷現在':'Back to Bangkok now')
 }
}cam.updateMatrixWorld();odd.update(dt);if(q.lite)world.cull(cam);
 const c=Math.cos(pl.a),s=Math.sin(pl.a);headL.intensity=state==='ride'?U.uNight.value*26:0;headL.position.set(pl.x+c*.65,.75,pl.z+s*.65);headL.target.position.set(pl.x+c*9,0,pl.z+s*9);
 if(q.shadow){const sf=(q.shE||78)*.38,fx=m?orbit.x:pl.x+Math.cos(camA)*sf,fz=m?orbit.z:pl.z+Math.sin(camA)*sf,e=m?760:q.shE||78,o=sun.shadow.camera;if(o.right!==e){o.left=o.bottom=-e;o.right=o.top=e;o.near=m?1:500;o.far=m?2600:1500;o.updateProjectionMatrix()}const st=e*2/q.shadow*4;const tx=Math.round(fx/st)*st,tz=Math.round(fz/st)*st;sun.target.position.set(tx,0,tz);sun.position.copy(U.uSunDir.value).multiplyScalar(1300).add(sun.target.position)}else{sun.position.copy(U.uSunDir.value).multiplyScalar(100);sun.target.position.set(0,0,0)}
R.info.reset();shF=(shF+1)%2;R.shadowMap.autoUpdate=false; if(U.uNight.value>.75&&!m){const p=sun.target.position;if(Math.hypot(p.x-shX,p.z-shZ)>22||shV!==world.ver&&clock-shC>1||shT!==skyN){shC=clock;shX=p.x;shZ=p.z;shV=world.ver;R.shadowMap.needsUpdate=true}}else if(!shF||m)R.shadowMap.needsUpdate=true;shT=skyN; if(mir&&U.uWet.value>.04&&!m&&(shF&1||!mir.ok)){mir.render(R,scene,cam);mir.ok=1}comp?comp.render(dt):R.render(scene,cam);perf.calls=R.info.render.calls;perf.tris=R.info.render.triangles;
 if(ac?.state==='running'){
  const phase=Math.floor((rider.ph-Math.PI/2)/Math.PI);
  if(state==='walk'&&!pl.pin&&Math.abs(pl.v)>.3&&footPhase!==undefined&&phase!==footPhase){
    ding(115,.09,.034);
    const s=ac.createBufferSource(),f=ac.createBiquadFilter(),g=ac.createGain();
    s.buffer=footNoise;
    f.frequency.value=840;
    g.gain.setValueAtTime(.13,ac.currentTime);
    g.gain.exponentialRampToValueAtTime(.001,ac.currentTime+.085);
    s.connect(f).connect(g).connect(ac.destination);
    s.start();
  }
  footPhase=state==='walk'&&!pl.pin?phase:undefined;
  if(cab&&cab.st!=='idle'&&!dest.open)cab.sound(ac);
  if(stallSound){
    const near=bazaar.stalls.some(o=>{
      const p=o.p;
      return Math.hypot(pl.x-(p.x??p[0]),pl.z-(p.z??p[1]))<12&&bazaar.isOpen(o);
    });
    stallSound.gain.setTargetAtTime(near?.024:.004,ac.currentTime,.4);
  }
  voice?.update(pl.x,pl.z,nyeO?.festive ? nye?.now().s : undefined);
  wind.gain.value=shore||CITY.id==='songwat'?0:Math.max(0,Math.min(.35,pl.v*.03));tyre.gain.value=state==='ride'?Math.max(0,Math.min(.12,pl.v*.014)):0}}
let shX=1e9,shZ=1e9,shV=-1,shT='',shC=0,slowN=0;addEventListener("visibilitychange",()=>{prev=performance.now()});
function loop(now){if(gone)return;requestAnimationFrame(loop);if(manual)return;const ms=now-prev;prev=now;frame(Math.min(.05,ms/1000));perf.ms.push(ms);if(perf.ms.length>600)perf.ms.shift();
  
 if(!P.has('fix')&&document.visibilityState==='visible'){if(q.phone)probe(ms);else if(state!=='map'&&clock>4){slowN=ms>27?slowN+1:Math.max(0,slowN-.5);if(slowN>60){slowN=0;degrade()}}}}
 
let pbT=-1.2,pbL=[],slowT=0;function probe(ms){if(ms>400)return;pbT+=ms/1000;if(pbT<0)return;if(pbL){pbL.push(ms);if(pbT<2.5)return;pbL.sort((a,b)=>a-b);const m=pbL[pbL.length>>1];pbL=null;if(m>42)while(degrade());else if(m>30){degrade();degrade()}return}
 slowT=ms>34?slowT+ms:Math.max(0,slowT-ms*.6);if(slowT>2000){slowT=0;degrade()}}
let stepI=0;const act_={dpr(k,min){if(dpr<=min)return false;dpr=Math.max(min,dpr*k);size();return true},reflect(k){if(!mir)return false;if(!k){U.uReflOn.value=0;q.refl=0;mir.rt.dispose();mir=null}else{if(q.refl<=k)return false;q.refl=k;size()}return true},radius(k){world.rB=Math.max(280,world.rB*k);world.rD=Math.max(45,world.rD*k);return true},crowd(k){if(!life)return false;life.scale=k;return true},trees(k){if(!trees.tier)return false;trees.tier(k);return true},shadow(){if(!sun.castShadow)return false;sun.castShadow=false;return true}};
const ST=q.phone?phoneSteps:steps;function degrade(){while(stepI<ST.length)if(ST[stepI++](act_))return stepI;return 0}
odd=comedy({
 crowd:()=>new Crowd(scene,pedGeo(false),4,!!q.shadow),adult:i=>adultLook('casual',i+350),
 city:CITY.id,zone:420,starts:places,homes:[],scene,cam,pl,rider,life,world,canvas,
 footOnly:CITY.footOnly,
 active:()=>!(nyeO?.festive&&nyeO.phase!=='greet')&&!warm&&!lock&&!pl.bridge&&!dest.open&&!vehicle.open&&(state==='walk'||state==='ride'),
 riding:()=>state==='ride',zh:()=>lang==='zh',sound:()=>enabled&&!muted?ac:null,
 bounds:B,margin:edge?5.2:0,walk:inWalk,solid:(x,z)=>{
  if(!CITY.footOnly)return bazaar?.solids?.blocked?.(x,z)
  const [u,v]=bazaar.solids.slide(x,z,x,z)
  return Math.hypot(u-x,v-z)>.005
 },blocked:(x,z)=>gates.nearGate(x,z)||world.median?.(x,z,.4),
 angle:()=>pl.a,start:()=>oddStart,stalls:()=>bazaar?.stalls.filter(o=>bazaar.isOpen(o))||[]
})
env();draw();
{ warm=1;const s0=places.reduce((a,b)=>Math.hypot(b.x-orbit.x,b.z-orbit.z)<Math.hypot(a.x-orbit.x,a.z-orbit.z)?b:a);pl.x=s0.x;pl.z=s0.z;state='walk';const c0=world.ch.get(Math.floor(s0.x/200)+'_'+Math.floor(s0.z/200));if(c0)world.detail(c0);stream(1,true);want();eye.copy(tE);look.copy(tL);cam.position.copy(eye);cam.lookAt(look);cam.updateMatrixWorld();
  
 const W=new T.Group(),g=new T.BufferGeometry(),f=(n,k)=>g.setAttribute(n,new T.BufferAttribute(new Float32Array(3*k),k));f('position',3);f('normal',3);f('uv',2);f('color',3);f('ast',2);g.setIndex([0,1,2]);g.boundingSphere=new T.Sphere(new T.Vector3(),1e6);for(const m of Object.values(M)){if(!m?.isMaterial)continue;const a=m===M.tree||m.userData.instOnly?[]:[new T.Mesh(g,m)];for(const k of m.userData.instOnly?[1]:[0,1]){const i=new T.InstancedMesh(g,m,1);if(k)i.setColorAt(0,new T.Color(1,1,1));a.push(i)}for(const x of a){x.frustumCulled=false;x.castShadow=x.receiveShadow=!!q.shadow;W.add(x)}}scene.add(W);await R.compileAsync(scene,cam);frame(.016);frame(.016);R.getContext().finish();scene.remove(W)}
warm=0;
if(market&&!trip)preview(firstStart(CITY,places));
if(trip){
 const arrived=await land(firstStart(CITY,places),true);
 if(arrived){
   trip.finish();
   trip=null;
   $('#load p').textContent=t('loading');
   canvas.focus();
 }else set('map');
}else set('map');
perf.loadMs=performance.now()-load0;requestAnimationFrame(loop);
 
const liveOK=!['t','wet','at','wx'].some(k=>P.has(k));if(CITY.live.weather&&liveOK)timers.push(setTimeout(()=>import('./mods/weather.js').then(m=>{const u=new URL(CITY.live.weather,document.baseURI).href;wxS=new m.Weather({url:u});if(!gone)wxS.start()}).catch(()=>{}),2500));
 
function skyTick(dt){if(!wxS)return;const o=idx.origin,m=state==='map',v=(wxS.update(dt,o.lat-(m?orbit.z:pl.z)/idx.kz,o.lon+(m?orbit.x:pl.x)/idx.kx),wxS.view),s=wxS.state;if(!s.live){if(wx){wx=null;if(auto)env(true)}return}
 const at=wx?.at,L=s.station.en;const w=wx??={ok:true,wet:0,cloud:9,fog:9};Object.assign(w,{at:s.observedAt,id:s.station.id,zh:s.station.zh,en:L,temp:s.temp,text:s.label,src:s.src,rain:v.rain,wind:v.wind,dir:s.windFrom,raining:s.raining,thunder:s.thunder});if(!auto){w.cloud=v.cloud;w.fog=v.fog}if(auto){U.uWind.value.set(v.wx,v.wz,v.wind);if(clock-wxA>1.5&&(Math.abs(w.cloud-v.cloud)>.05||Math.abs(w.fog-v.fog)>.05||at!==w.at)){wxA=clock;w.cloud=v.cloud;w.fog=v.fog;env(false)}}}
 
const cdN=P.has('cd')?+P.get('cd'):NaN;let nyeB=false,party='';var nyeO=null; 
const nyeNear=()=>{const d=new Date(Date.now()+CITY.tz*6e4),k=(d.getUTCMonth()+1)*100+d.getUTCDate();return k===101||k===1231&&d.getUTCHours()>=12},nyeTick=o=>{nyeO=o;if(!o)area3?.bigscreen?.tick(); document.body.classList.toggle('nye',/last|go|show|greet/.test(o?.phase||''));const on=!!(o&&o.festive&&CITY.party),c=on?(/go|show/.test(o.phase)?.9:.2):0,k=on+'|'+c;if(k===party)return;party=k;life?.setParty?.( on?{on:true,cheer:c,cars:false}:{on:false})},nyeAsk=async()=>{ if(nye&&nyeO&&nye.now().s>=nye.CFG.off)nyeTick(null);if((!CITY.party&&!CITY.boats&&!CITY.footOnly)||nye||nyeB||!(Number.isFinite(cdN)||nyeNear()))return;nyeB=true;try{nye=await(await import('./countdown.js')).start(LINK.ride,{cd:cdN,onTick:nyeTick,onLight:shore?.onLight,look:CITY.view?.rise})}catch(e){console.warn('countdown',e)}nyeB=false};
 if(CITY.promo)timers.push(setTimeout(()=>import('./mods/promo.js').then(m=>m.start({now: ()=>{const n=nye?.now();return n?Date.UTC(n.y,0,1)-CITY.tz*6e4+n.s*1e3:Date.now()}})).catch(()=>{}),4e3));
repeat(nyeAsk,1500,6e5);
LINK.ride={preview,startSound,get dodge(){return{dg,to:dgT,trees:dgL}},set noDodge(v){DG.length=v?1:DG.length},pl,mount,dismount,doMain,board,alight,rider,get cab(){return cab},get nye(){return nye},get party(){return party},nyeTick,goDest,get ff(){return ff},set ff(v){ff=v},closed,inWalk,get via(){return via},get train(){return train},get kit(){return area3},get tuk(){return cab},generic:v=>{U.uGen.value=v;shops.generic?.(!!v);area3?.generic(!!v)},where:()=>where(roadNear(pl.x,pl.z,24,pl.a)),get lang(){return lang},get lock(){return lock},set lock(v){lock=v;for(const k in key)key[k]=0;pad.go=pad.br=pad.st=pad.y=0},get viewA(){return(view===1?pl.a:camA)+free},hint,get bloom(){return bloom},act_,degrade,M,U,q,stream,perf,idx,world,life,R,cam,orbit,get clock(){return clock},resumeOrbit(){drag.used=0},key,pad,places,T,scene,get state(){return state},get near(){return near},get dpr(){return dpr},get hudName(){return $('#rn').textContent},land,setView:v=>{if(pl.pin)return;view=v;if(CITY.view)changeStationView();rider.fp(v===1);draw()},get view(){return view},setTod:manualSky,now:goNow,skyNow,get auto(){return auto},get tod(){return tod},get wet(){return wet},get wx(){return wx},get wxS(){return wxS},get sky(){return{el:light.solar(skyNow()).el,night:U.uNight.value}},setWx:w=>{wx=typeof w==='string'?WXP[w]:w;env(false)},set,get pin(){return pl.pin||null}, peek(a,b){if(pl.pin)return;free=a;freeP=b},skipFly(){if(fly)fly.t=.999},manual(v){manual=v;prev=performance.now()},frame,step,roadNear,lookAt(x,y,z,a,b,c){if(CITY.view)return;manual=true;cam.position.set(x,y,z);cam.lookAt(a,b,c)},get bytes(){return world.bytes}};
