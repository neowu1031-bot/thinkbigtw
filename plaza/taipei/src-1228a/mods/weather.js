// 模組：即時天氣與台北當下時間。只整理資料，不碰畫面
// 只讀自己網站的小檔 weather/now.json，不連氣象署、不送出玩家位置。
// 欄位意義依氣象署「開放資料平臺資料標準說明文件」V1.05（opendata.cwa.gov.tw/opendatadoc/Observation/O-A0003-001.pdf）：
//   有沒有下雨只看 Weather 文字（3 種雲量＋20 種現象）。雨量是當日累積，只用兩次觀測的差輔助雨勢。
//   X＝儀器故障、T＝雨跡、-99＝缺值或異常、-98＝連續 6 小時無降水、風向 990＝不定。
export const id='weather';
const MIN=6e4,HOUR=36e5,LIMIT=65536;
export const CFG={url:'weather/now.json',every:10*MIN,timeout:8000,stale:2*HOUR,retry:[30,60,120,300,600],far:12000,closer:400,hold:60};
export const TPE={lat:25.0375,lon:121.5637};

// ───────── 解析 ─────────
// 數值：缺值、故障、空白、超出合理範圍都回 null
export function num(v,lo,hi){if(typeof v!=='string'&&typeof v!=='number')return null;const s=String(v).trim();if(!/^[+-]?\d+(\.\d+)?$/.test(s))return null;const n=+s;return n>=lo&&n<=hi?n:null}
// 當日降水量（毫米，累積）：雨跡與「連續 6 小時無降水」都不是缺值，但也不是可相減的數
export function rainDay(v){const s=String(v??'').trim();if(s==='T')return{mm:0,trace:true};if(/^-98(\.0+)?$/.test(s))return{mm:null,none:true};return{mm:num(v,0,2500)}}
// 附表 2 的 20 種現象 → [有沒有降水, 雨勢, 雷, 霧, 英文]
const PH={'有霾':[0,0,0,.4,'haze'],'有靄':[0,0,0,.45,'mist'],'有閃電':[0,0,1,0,'lightning'],'有雷聲':[0,0,1,0,'thunder'],'有霧':[0,0,0,.9,'fog'],'有雨':[1,.4,0,0,'rain'],'有雨雪':[1,.4,0,0,'rain and snow'],'有大雪':[1,.8,0,.2,'heavy snow'],'有雪珠':[1,.3,0,0,'snow pellets'],'有冰珠':[1,.3,0,0,'ice pellets'],'有陣雨':[1,.5,0,0,'showers'],'陣雨雪':[1,.5,0,0,'snow showers'],'有雹':[1,.6,0,0,'hail'],'有雷雨':[1,.7,1,0,'thunderstorm'],'有雷雪':[1,.6,1,0,'thundersnow'],'有雷雹':[1,.8,1,0,'thunder and hail'],'大雷雨':[1,1,1,0,'severe thunderstorm'],'大雷雹':[1,1,1,0,'severe thunder and hail'],'有雷':[0,0,1,0,'thunder']};
const CL={'晴':[.12,'clear'],'多雲':[.5,'partly cloudy'],'陰':[.95,'overcast']};
// 天氣文字 → 狀態。先查表；表上沒有的組合用字拆；完全不認得當多雲。畫面用的字一律由這裡的表組出來，不用原字
export function parseWeather(raw){const s=String(raw??'').replace(/\s/g,'').slice(0,20);if(!s||/^(-99(\.0+)?|X|T)$/.test(s))return null;
 const ck=['多雲','晴','陰'].find(k=>s.startsWith(k)),rest=ck?s.slice(ck.length):s;let key=PH[rest]?rest:PH['有'+rest]?'有'+rest:'',known=!!ck&&(!rest||!!key),p=PH[key]||[0,0,0,0,''];
 if(rest&&!key){const T=/雷|閃電/.test(rest)?1:0,wet=/雨|雪|雹|冰珠/.test(rest)?1:0,big=/大|豪|暴/.test(rest),fog=/霧/.test(rest)?.9:/靄/.test(rest)?.45:/霾/.test(rest)?.4:0;key=wet?(T?(big?'大雷雨':'有雷雨'):/陣/.test(rest)?'有陣雨':'有雨'):fog?(fog>.8?'有霧':fog>.42?'有靄':'有霾'):T?'有雷':'';p=key?[...PH[key]]:p;p[3]=Math.max(p[3],fog);if(wet&&big)p[1]=Math.max(p[1],.8)}
 const c=ck||(p[0]?'陰':'多雲');return{cloudName:c,cloud:CL[c][0],phen:key,rainNow:!!p[0],power:p[1],thunder:!!p[2],fog:p[3],known}}
// 站名是外來字：只留中英數，最長 12 字
export const clean=s=>String(s??'').replace(/[^\p{Script=Han}A-Za-z0-9]/gu,'').slice(0,12);
export const when=s=>{const m=/^\d{4}-\d\d-\d\dT\d\d:\d\d(:\d\d)?\+08:00$/.test(String(s))?Date.parse(s):NaN;return Number.isFinite(m)?m:null};
// 小檔 → 站表。自己的檔也逐欄檢查；天氣、氣溫、時間缺一就略過那一站
export function read(doc){if(doc?.v!==1||!Array.isArray(doc.stations))throw Error('format');const out=[];
 for(const s of doc.stations.slice(0,40)){const w=parseWeather(s?.w),t=when(s?.t),lat=num(s?.lat,21,27),lon=num(s?.lon,118,123),temp=num(s?.temp,-15,45);if(!w||t===null||lat===null||lon===null||temp===null)continue;const v=num(s.wind,0,90);
  out.push({id:clean(s.id),name:clean(s.name),lat,lon,t,w,temp,hum:num(s.hum,0,100),wind:v,dir:v?num(s.dir,0,360):null,rate:num(s.rate,0,400)})}
 if(!out.length)throw Error('empty');return out}
export async function load(url,ms,f=fetch){const r=await f(url,{signal:AbortSignal.timeout(ms),cache:'no-cache',credentials:'omit'});if(!r.ok)throw Error('http '+r.status);const s=await r.text();if(s.length>LIMIT)throw Error('size');return read(JSON.parse(s))}

// ───────── 時間與太陽（不連外；公式為美國 NOAA 太陽位置算法）─────────
const D=Math.PI/180;
export function sunAt(ms,{lat,lon}=TPE){const T=(ms/864e5+2440587.5-2451545)/36525,L=(280.46646+T*36000.76983)%360,M=(357.52911+35999.05029*T)*D,c=(1.914602-.004817*T)*Math.sin(M)+.019993*Math.sin(2*M)+.000289*Math.sin(3*M),O=(125.04-1934.136*T)*D,l=(L+c-.00569-.00478*Math.sin(O))*D,ob=(23.439291-.0130042*T+.00256*Math.cos(O))*D,dec=Math.asin(Math.sin(ob)*Math.sin(l)),y=Math.tan(ob/2)**2,e=.016708634-.000042037*T,L2=2*L*D;
 const eq=4/D*(y*Math.sin(L2)-2*e*Math.sin(M)+4*e*y*Math.sin(M)*Math.cos(L2)-.5*y*y*Math.sin(2*L2)-1.25*e*e*Math.sin(2*M)),min=((ms/6e4)%1440+eq+4*lon+2880)%1440,h=(min/4-180)*D,f=lat*D,al=Math.asin(Math.sin(f)*Math.sin(dec)+Math.cos(f)*Math.cos(dec)*Math.cos(h)),az=Math.atan2(-Math.sin(h),Math.tan(dec)*Math.cos(f)-Math.sin(f)*Math.cos(h));
 return{alt:al/D,az:(az/D+360)%360,up:h<0,noon:ms-(min-720)*6e4,dec,h}}
// 那一天的日出日落（毫秒；太陽上緣碰地平線＝-0.833 度），用當天的赤緯迭代一次
export function sunTimes(ms,at=TPE){const day=Math.floor((ms+8*HOUR)/864e5)*864e5-8*HOUR,noon=sunAt(day+12*HOUR,at).noon,f=k=>{let t=noon+k*6*HOUR;for(let i=0;i<3;i++){const s=sunAt(t,at),c=(Math.sin(-.833*D)-Math.sin(at.lat*D)*Math.sin(s.dec))/(Math.cos(at.lat*D)*Math.cos(s.dec));t=s.noon+k*Math.acos(Math.max(-1,Math.min(1,c)))/D*4*6e4}return t};return{rise:f(-1),set:f(1),noon}}
// 時段：太陽高 9 度以上＝日間；-6 到 9 度＝清晨或傍晚；更低＝夜晚
export const periodOf=s=>s.alt>9?'day':s.alt<-6?'night':s.up?'dawn':'dusk';
// 台北的時鐘字，跟使用者手機設在哪個時區無關
export const clock=ms=>new Date(ms+8*HOUR).toISOString().slice(11,16);

// ───────── 狀態 ─────────
const metre=(a,b)=>Math.hypot((a.lat-b.lat)*110774,(a.lon-b.lon)*100862);
const EN={CAAH60:'Daan Forest','466920':'Taipei',A0A010:'National Taiwan University',C0AH70:'Songshan',C0AC70:'Xinyi',C0A9F0:'Neihu',C0AC80:'Wenshan',C0A980:'Shezi',C0A770:'Science Education Center'};
const REST={cloud:.5,rain:0,fog:0,wind:1.5,wx:-.6,wz:.8};   // 讀不到時的預設天氣：多雲、微風
export class Weather{
 constructor(o={}){this.o={...CFG,...o};this.at={lat:o.lat??TPE.lat,lon:o.lon??TPE.lon};this.now=o.now||Date.now;this.get=o.load||load;this.list=[];this.cur=null;this.held=1e9;this.chk=1e9;this.fail=0;this.busy=false;this.on=false;this.mode='live';this.man={period:null,rain:null};this.view={...REST};this.err='';this.build()}
 // 進遊戲後才呼叫。背景分頁不讀，回到前景若已到時間就補讀
 start(){if(this.on)return;this.on=true;this.due=this.now();const d=globalThis.document;this.vis=()=>{if(!this.hidden())this.arm()};d?.addEventListener?.('visibilitychange',this.vis);globalThis.addEventListener?.('online',this.net=()=>{if(this.fail){this.due=this.now();this.arm()}});this.arm()}
 stop(){this.on=false;clearTimeout(this.timer);globalThis.document?.removeEventListener?.('visibilitychange',this.vis);globalThis.removeEventListener?.('online',this.net)}
 hidden(){return globalThis.document?.visibilityState==='hidden'}
 arm(){clearTimeout(this.timer);if(this.on&&!this.busy&&!this.hidden())this.timer=setTimeout(()=>this.poll(),Math.max(0,this.due-this.now()))}
 async poll(){if(this.busy||this.hidden())return;this.busy=true;try{this.take(await this.get(this.o.url,this.o.timeout));this.fail=0;this.err='';this.due=this.now()+this.o.every}
  catch(e){this.err=String(e?.message||e).slice(0,60);const R=this.o.retry,s=R[Math.min(this.fail++,R.length-1)];this.due=this.now()+s*1000*(1+.2*Math.random())}
  finally{this.busy=false;this.build();this.arm()}}
 take(list){this.list=list;this.pick()}
 fresh(s){const a=this.now()-s.t;return a<=this.o.stale&&a>-15*MIN}
 // 選站：最近的有效站；要近 400 公尺以上、而且上次換站滿 60 秒才換。目前的站失效就立刻換
 pick(){const L=this.list.filter(s=>this.fresh(s)&&metre(s,this.at)<=this.o.far);let b=null;for(const s of L)if(!b||metre(s,this.at)<metre(b,this.at))b=s;const c=this.cur&&L.find(s=>s.id===this.cur.id);
  if(!b)this.cur=null;else if(!c){this.cur=b;this.held=0}else if(b.id!==c.id&&this.held>=this.o.hold&&metre(c,this.at)-metre(b,this.at)>=this.o.closer){this.cur=b;this.held=0}else this.cur=c}
 // 每格呼叫一次（dt 秒、騎士緯經度）。便宜：五秒才重選站與重算太陽
 update(dt,lat,lon){if(Number.isFinite(lat)&&Number.isFinite(lon)){this.at.lat=lat;this.at.lon=lon}dt=Math.max(0,Math.min(dt||0,1));this.held+=dt;this.chk+=dt;if(this.chk>=5){this.chk=0;this.pick();this.build()}
  const g=this.goal,v=this.view;for(const k in REST){const T=k==='rain'?8:k==='wind'?10:20;v[k]+=(g[k]-v[k])*(1-Math.exp(-dt/T));if(Math.abs(g[k]-v[k])<.002)v[k]=g[k]}return this.state}
 // 手動：period＝'day'|'dawn'|'dusk'|'night'、rain＝true|false；沒給的維持即時。live() 回到現在
 manual(o={}){for(const k of['period','rain'])if(k in o)this.man[k]=o[k]??null;this.mode=this.man.period===null&&this.man.rain===null?'live':'manual';this.build();return this.state}
 live(){this.mode='live';this.man={period:null,rain:null};this.build();if(this.on&&this.now()>=this.due)this.arm();return this.state}
 build(){const t=this.now(),s=this.cur,sun=sunAt(t),day=sunTimes(t),w=s?.w,rate=s?.rate??null,wet=!!w?.rainNow,heavy=wet&&(rate>=40||w.power>=1);
  // 雨勢只在文字說有雨時才算：有雨量差就照雨量（每小時 40 毫米＝1），沒有就照文字給預設值
  const power=!wet?0:rate===null?w.power:Math.max(rate>0?Math.min(1,.15+.85*Math.sqrt(rate/40)):.18,w.thunder?w.power*.7:0);
  const kind=!s?'cloudy':wet?(w.thunder?'storm':heavy?'heavy':'rain'):w.fog>0?'mist':w.cloud>.8?'overcast':w.cloud<.3?'clear':'cloudy';
  const ph=w?.phen||'',isNow=!!s&&this.mode==='live',st=this.state={isNow,live:!!s,stale:!s&&this.list.length>0,mode:this.mode,kind,raining:wet,power,rate,thunder:!!w?.thunder,cloud:s?w.cloud:REST.cloud,fog:s?w.fog:0,temp:s?s.temp:null,humidity:s?s.hum:null,windSpeed:s?s.wind:null,windFrom:s?s.dir:null,station:s?{id:s.id,name:s.name,km:+(metre(s,this.at)/1000).toFixed(1)}:null,observedAt:s?s.t:null,error:this.err,
   label:s?{zh:w.cloudName+ph,en:CL[w.cloudName][1]+(ph?' with '+PH[ph][4]:'')}:null,
   time:{now:t,clock:clock(t),period:this.mode==='manual'&&this.man.period||periodOf(sun),realPeriod:periodOf(sun),alt:sun.alt,az:sun.az,rise:day.rise,set:day.set},view:this.view};
  const mr=this.mode==='manual'?this.man.rain:null,a=(s?.dir??0)*D,has=s&&s.dir!==null;this.goal={cloud:mr===true?Math.max(.9,st.cloud):st.cloud,rain:mr===true?.7:mr===false?0:power,fog:Math.max(st.fog,(mr??wet)?.12:0),wind:s?.wind??REST.wind,wx:has?-Math.sin(a):this.goal?.wx??REST.wx,wz:has?Math.cos(a):this.goal?.wz??REST.wz};return st}
 // 介面那一行與最小字。放進畫面一律用 textContent。手動改過、過期、缺值：不寫「現在」、不寫觀測時間
 line(lang='zh'){const s=this.state,en=lang==='en';if(!s.isNow)return s.mode==='manual'?(en?'Weather or time set by you':'天氣或時段是你自己選的'):en?'Live weather unavailable, showing default sky':'暫時讀不到即時天氣，畫面是預設天氣';const T=Math.round(s.temp)+'°',c=clock(s.observedAt);return en?`Taipei: ${s.label.en}, ${T} (${EN[s.station.id]||'station '+s.station.id}, ${c})`:`臺北 ${s.label.zh} ${T}，${s.station.name.replace(/站$/,'')}站 ${c}`}
 note(lang='zh'){const s=this.state;if(!s.isNow)return'';const c=clock(s.observedAt);return lang==='en'?`Observed at ${c}. Not a forecast.`:`測站 ${c} 觀測，非預報`}
}
