 
 
 
 
import {CITY,TZ,hm} from '../core/city.js';
export const id='weather';
const MIN=6e4,HOUR=36e5,LIMIT=65536;
export const CFG={url:'',every:20*MIN,timeout:8000,stale:90*MIN,fcst:1.5*HOUR,retry:[300,600,1200],far:25000,closer:400,hold:60};
export const HERE={lat:CITY.lat,lon:CITY.lon};
 
export const KIND={clear:[.1,0,0,0],partly:[.4,0,0,0],cloudy:[.7,0,0,0],overcast:[.95,0,0,0],haze:[.4,0,0,.4],mist:[.6,0,0,.45],fog:[.8,0,0,.9],drizzle:[.85,.25,0,0],rain:[.95,.45,0,0],showers:[.8,.5,0,0],heavy:[1,.85,0,.1],storm:[1,.9,1,.1]};
 
export function num(v,lo,hi){if(typeof v!=='string'&&typeof v!=='number')return null;const s=String(v).trim();if(!/^[+-]?\d+(\.\d+)?$/.test(s))return null;const n=+s;return n>=lo&&n<=hi?n:null}
 
export const clean=s=>String(s??'').replace(/[^\p{L}\p{M}\p{N} ]/gu,'').trim().slice(0,24);
export const when=s=>{const m=/^\d{4}-\d\d-\d\dT\d\d:\d\d(:\d\d)?(Z|[+-]\d\d:\d\d)$/.test(String(s))?Date.parse(s):NaN;return Number.isFinite(m)?m:null};
 
export function read(doc){if(doc?.v!==1||!Array.isArray(doc.stations))throw Error('format');const out=[];
 for(const s of doc.stations.slice(0,40)){const w=Object.hasOwn(KIND,s?.k)?KIND[s.k]:null,t=when(s?.t),lat=num(s?.lat,-90,90),lon=num(s?.lon,-180,180),temp=num(s?.temp,-50,55);if(!w||t===null||lat===null||lon===null||temp===null)continue;const v=num(s.wind,0,90);
  out.push({id:clean(s.id),name:{zh:clean(s.zh||s.en),en:clean(s.en||s.zh)},lat,lon,t,k:s.k,w,temp,hum:num(s.hum,0,100),wind:v,dir:v?num(s.dir,0,360):null,rate:num(s.rate,0,400),src:s.src==='fcst'?'fcst':'obs'})}
 if(!out.length)throw Error('empty');return out}
export async function load(url,ms,f=fetch){const r=await f(url,{signal:AbortSignal.timeout(ms),cache:'no-cache',credentials:'omit'});if(!r.ok)throw Error('http '+r.status);const s=await r.text();if(s.length>LIMIT)throw Error('size');return read(JSON.parse(s))}

 
const D=Math.PI/180;
export function sunAt(ms,{lat,lon}=HERE){const T=(ms/864e5+2440587.5-2451545)/36525,L=(280.46646+T*36000.76983)%360,M=(357.52911+35999.05029*T)*D,c=(1.914602-.004817*T)*Math.sin(M)+.019993*Math.sin(2*M)+.000289*Math.sin(3*M),O=(125.04-1934.136*T)*D,l=(L+c-.00569-.00478*Math.sin(O))*D,ob=(23.439291-.0130042*T+.00256*Math.cos(O))*D,dec=Math.asin(Math.sin(ob)*Math.sin(l)),y=Math.tan(ob/2)**2,e=.016708634-.000042037*T,L2=2*L*D;
 const eq=4/D*(y*Math.sin(L2)-2*e*Math.sin(M)+4*e*y*Math.sin(M)*Math.cos(L2)-.5*y*y*Math.sin(2*L2)-1.25*e*e*Math.sin(2*M)),min=((ms/6e4)%1440+eq+4*lon+2880)%1440,h=(min/4-180)*D,f=lat*D,al=Math.asin(Math.sin(f)*Math.sin(dec)+Math.cos(f)*Math.cos(dec)*Math.cos(h)),az=Math.atan2(-Math.sin(h),Math.tan(dec)*Math.cos(f)-Math.sin(f)*Math.cos(h));
 return{alt:al/D,az:(az/D+360)%360,up:h<0,noon:ms-(min-720)*6e4,dec,h}}
 
export function sunTimes(ms,at=HERE){const day=Math.floor((ms+TZ)/864e5)*864e5-TZ,noon=sunAt(day+12*HOUR,at).noon,f=k=>{let t=noon+k*6*HOUR;for(let i=0;i<3;i++){const s=sunAt(t,at),c=(Math.sin(-.833*D)-Math.sin(at.lat*D)*Math.sin(s.dec))/(Math.cos(at.lat*D)*Math.cos(s.dec));t=s.noon+k*Math.acos(Math.max(-1,Math.min(1,c)))/D*4*6e4}return t};return{rise:f(-1),set:f(1),noon}}
 
export const periodOf=s=>s.alt>9?'day':s.alt<-6?'night':s.up?'dawn':'dusk';
 
export const clock=hm;

 
const metre=(a,b)=>Math.hypot((a.lat-b.lat)*110774,(a.lon-b.lon)*111320*Math.cos(a.lat*D));
const REST={cloud:.5,rain:0,fog:0,wind:1.5,wx:-.6,wz:.8};    
export class Weather{
 constructor(o={}){this.o={...CFG,...o};this.at={lat:o.lat??HERE.lat,lon:o.lon??HERE.lon};this.now=o.now||Date.now;this.get=o.load||load;this.list=[];this.cur=null;this.held=1e9;this.chk=1e9;this.fail=0;this.busy=false;this.on=false;this.mode='live';this.man={period:null,rain:null};this.view={...REST};this.err='';this.build()}
  
 start(){if(this.on)return;this.on=true;this.due=this.now();const d=globalThis.document;this.vis=()=>{if(!this.hidden())this.arm()};d?.addEventListener?.('visibilitychange',this.vis);globalThis.addEventListener?.('online',this.net=()=>{if(this.fail)this.arm()});this.arm()}
 stop(){this.on=false;clearTimeout(this.timer);globalThis.document?.removeEventListener?.('visibilitychange',this.vis);globalThis.removeEventListener?.('online',this.net)}
 hidden(){return globalThis.document?.visibilityState==='hidden'}
 arm(){clearTimeout(this.timer);if(this.on&&!this.busy&&!this.hidden())this.timer=setTimeout(()=>this.poll(),Math.max(0,this.due-this.now()))}
 async poll(){if(this.busy||this.hidden())return;this.busy=true;try{this.take(await this.get(this.o.url,this.o.timeout));this.fail=0;this.err='';this.due=this.now()+this.o.every}
  catch(e){this.list=[];this.cur=null;this.build();this.err=String(e?.message||e).slice(0,60);const R=this.o.retry,s=R[Math.min(this.fail++,R.length-1)];this.due=this.now()+Math.max(300,s)*1000*(1+.2*Math.random())}
  finally{this.busy=false;this.build();this.arm()}}
 take(list){this.list=list;this.pick();this.build()}
 fresh(s){const a=this.now()-s.t;return s.src==='fcst'?Math.abs(a)<=this.o.fcst:a<=this.o.stale&&a>-15*MIN}
  
 pick(){ const age=s=>Math.abs(this.now()-s.t);let L=this.list.filter(s=>this.fresh(s)&&metre(s,this.at)<=this.o.far&&!this.list.some(o=>o!==s&&o.id===s.id&&this.fresh(o)&&age(o)<age(s)));if(L.some(s=>s.src==='obs'))L=L.filter(s=>s.src==='obs');let b=null;for(const s of L)if(!b||metre(s,this.at)<metre(b,this.at))b=s;const c=this.cur&&L.find(s=>s.id===this.cur.id);
  if(!b){this.cur=null;Object.assign(this.view,REST)}else if(!c){this.cur=b;this.held=0}else if(b.id!==c.id&&this.held>=this.o.hold&&metre(c,this.at)-metre(b,this.at)>=this.o.closer){this.cur=b;this.held=0}else this.cur=c}
  
 update(dt,lat,lon){if(Number.isFinite(lat)&&Number.isFinite(lon)){this.at.lat=lat;this.at.lon=lon}dt=Math.max(0,Math.min(dt||0,1));this.held+=dt;this.chk+=dt;if(this.chk>=5||this.cur&&!this.fresh(this.cur)){this.chk=0;this.pick();this.build()}
  const g=this.goal,v=this.view;for(const k in REST){const T=k==='rain'?8:k==='wind'?10:20;v[k]+=(g[k]-v[k])*(1-Math.exp(-dt/T));if(Math.abs(g[k]-v[k])<.002)v[k]=g[k]}return this.state}
  
 manual(o={}){for(const k of['period','rain'])if(k in o)this.man[k]=o[k]??null;this.mode=this.man.period===null&&this.man.rain===null?'live':'manual';this.build();return this.state}
 live(){this.mode='live';this.man={period:null,rain:null};this.build();if(this.on&&this.now()>=this.due)this.arm();return this.state}
 build(){const t=this.now(),s=this.cur,sun=sunAt(t),day=sunTimes(t),w=s?.w||[REST.cloud,0,0,0],rate=s?.rate??null,wet=w[1]>0;
   
  const power=!wet?0:rate===null?w[1]:Math.max(rate>0?Math.min(1,.15+.85*Math.sqrt(rate/40)):.18,w[2]?w[1]*.7:0);
  const st=this.state={isNow:!!s&&this.mode==='live',live:!!s,stale:!s&&this.list.length>0,mode:this.mode,kind:s?.k||'',raining:wet,power,rate,thunder:!!w[2],cloud:w[0],fog:w[3],temp:s?.temp??null,humidity:s?.hum??null,windSpeed:s?.wind??null,windFrom:s?.dir??null,station:s?{id:s.id,...s.name}:null,src:s?.src||'',observedAt:s?.t??null,error:this.err,label:s?.k||'',
   time:{now:t,clock:clock(t),period:this.mode==='manual'&&this.man.period||periodOf(sun),realPeriod:periodOf(sun),alt:sun.alt,az:sun.az,rise:day.rise,set:day.set},view:this.view};
  const mr=this.mode==='manual'?this.man.rain:null,a=(s?.dir??0)*D,has=s&&s.dir!==null;this.goal={cloud:mr===true?Math.max(.9,st.cloud):st.cloud,rain:mr===true?.7:mr===false?0:power,fog:Math.max(st.fog,(mr??wet)?.12:0),wind:s?.wind??REST.wind,wx:has?-Math.sin(a):this.goal?.wx??REST.wx,wz:has?Math.cos(a):this.goal?.wz??REST.wz};return st}
}
