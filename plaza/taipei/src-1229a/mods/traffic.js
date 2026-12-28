// 模組：即時交通。真公車照臺北市最近一次回報的位置開在道路上；路段車速與車流調整示意車的多寡快慢。
// 只讀自己網站的小檔（網址見 config.js 的 live）。過期或讀不到就退回示意車流。
// 畫車、跟車、停紅燈都由 life.js 做；這裡只決定「哪幾台、在哪條車道、要開到哪、開多快」。不存任何歷史、不顯示單車車速。
export const id='traffic';
export const CFG={bus:'',road:'',timeout:8000,busStale:180e3,roadStale:1200e3,snap:25,jump:800};
const MIN=6e4,wrap=a=>Math.atan2(Math.sin(a),Math.cos(a)),clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),fin=(v,a,b)=>typeof v==='number'&&v>=a&&v<=b?v:null;
const when=s=>{const t=/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\+08:00$/.test(String(s))?Date.parse(s):NaN;return Number.isFinite(t)?t:null};
// 路線號碼是外來字：只留中英數與連字號，最長 12 字；空的就留白
export const route=s=>typeof s==='string'?s.replace(/[^\p{Script=Han}A-Za-z0-9\-]/gu,'').slice(0,12):'';
export function readBus(d){const t=when(d?.t);if(d?.v!==1||t===null||!Array.isArray(d.buses))throw Error('format');const out=[];for(const b of d.buses.slice(0,400)){const i=fin(b?.i,0,1e6),lat=fin(b?.lat,24.9,25.2),lon=fin(b?.lon,121.4,121.7),ago=fin(b?.ago??0,0,600);if(i===null||lat===null||lon===null||ago===null)continue;out.push({i,lat,lon,dir:fin(b.dir,0,360),v:fin(b.v,0,110)??0,ago,r:route(b.r)})}return{t,list:out}}
export function readRoad(d){const t=when(d?.t);if(d?.v!==1||t===null||!Array.isArray(d.roads))throw Error('format');const P=p=>Array.isArray(p)&&fin(p[0],24.9,25.2)!==null&&fin(p[1],121.4,121.7)!==null,out=[];for(const r of d.roads.slice(0,900)){if(r?.up===1||!P(r?.a)||!P(r?.b))continue;const vol=fin(r.vol,0,3000);if(vol===null)continue;out.push({a:r.a,b:r.b,v:fin(r.v,1,130),vol})}if(!out.length)throw Error('empty');return{t,list:out}}
async function load(url,ms){const r=await fetch(url,{signal:AbortSignal.timeout(ms),cache:'no-cache',credentials:'omit'});if(!r.ok)throw Error('http '+r.status);const s=await r.text();if(s.length>4e5)throw Error('size');return JSON.parse(s)}
// 點到車道的投影：[距離, 沿線位置, 方向]
export function project(p,x,z){let d=1e9,s=0,a=0;for(let i=1;i<p.p.length;i++){const u=p.p[i-1],v=p.p[i],dx=v[0]-u[0],dz=v[1]-u[1],l=dx*dx+dz*dz;if(l<1e-4)continue;const t=clamp(((x-u[0])*dx+(z-u[1])*dz)/l,0,1),e=Math.hypot(x-u[0]-dx*t,z-u[1]-dz*t);if(e<d){d=e;s=p.cum[i-1]+Math.sqrt(l)*t;a=Math.atan2(dz,dx)}}return[d,s,a]}
// 路段的疏密：輛次與車速換成每公尺幾台，再換成「該有幾成車」。0.06 台／公尺當尖峰；這個刻度是我們定的，不是官方值
export const share=(vol,v)=>clamp(.18+.82*Math.sqrt(vol/300/Math.max(1.5,(v??30)/3.6)/.06),.18,1);
export class Traffic{
 constructor(o){this.o={...CFG,...o};this.life=o.life;this.idx=o.idx;this.now=o.now||Date.now;this.get=o.load||load;this.on=false;this.enable={bus:true,road:true};this.J={bus:{every:MIN,due:0,fail:0},road:{every:5*MIN,due:0,fail:0}};this.B=null;this.Rd=null;this.S=new Map();this.pv=null;this.mt=0;this.k=null;this.life.rt=this}
 xy(lat,lon){const g=this.idx;return[(lon-g.origin.lon)*g.kx,(g.origin.lat-lat)*g.kz]}
 start(){if(this.on)return;this.on=true;const d=globalThis.document;d?.addEventListener?.('visibilitychange',this.vis=()=>{if(d.visibilityState==='visible')this.arm()});this.arm()}
 stop(){this.on=false;clearTimeout(this.tm);globalThis.document?.removeEventListener?.('visibilitychange',this.vis);this.B=this.Rd=null;this.drop()}
 set(k,v){this.enable[k]=!!v;this.pv=null;if(v){this.J[k].due=0;this.arm()}else if(k==='bus')this.drop()}
 arm(){clearTimeout(this.tm);if(!this.on||globalThis.document?.visibilityState==='hidden')return;const T=Math.min(...Object.keys(this.J).filter(k=>this.enable[k]&&this.o[k]).map(k=>this.J[k].due));if(Number.isFinite(T))this.tm=setTimeout(()=>this.poll(),Math.max(50,T-this.now()))}
 async poll(){if(this.busy)return;this.busy=true;try{for(const k of['bus','road']){const j=this.J[k];if(!this.enable[k]||!this.o[k]||j.due>this.now()+40)continue;try{const d=await this.get(this.o[k],this.o.timeout);this.take(k,d);j.fail=0;j.due=this.now()+j.every}catch(e){j.err=String(e?.message||e).slice(0,40);j.due=this.now()+Math.min(600,30*2**j.fail++)*1000*(1+.2*Math.random())}}}finally{this.busy=false;this.arm()}}
 take(k,d){if(k==='road'){this.Rd=readRoad(d);for(const r of this.Rd.list){r.p=this.xy(...r.a);r.q=this.xy(...r.b);r.an=Math.atan2(r.q[1]-r.p[1],r.q[0]-r.p[0]);r.l=Math.hypot(r.q[0]-r.p[0],r.q[1]-r.p[1])||1;r.sh=share(r.vol,r.v)}this.pv=null;return}
  const b=readBus(d);if(this.B&&b.t<=this.B.t)return;this.B=b;const seen=new Set();for(const f of b.list){const[x,z]=this.xy(f.lat,f.lon);seen.add(f.i);const o=this.S.get(f.i)||{i:f.i},far=o.x!=null&&Math.hypot(o.x-x,o.z-z)>this.o.jump;Object.assign(o,{x,z,a:f.dir===null?null:wrap((f.dir-90)*Math.PI/180),v:f.v,r:f.r,n:(o.n||0)+1,till:this.now()+75e3,goal:null,far,ext:0});this.S.set(f.i,o)}for(const i of this.S.keys())if(!seen.has(i))this.S.delete(i)}
 // 給介面：有沒有新資料、那份資料的時間（毫秒）
 get state(){const n=this.now(),b=this.enable.bus&&this.B&&n-this.B.t<this.o.busStale&&n-this.B.t>-3*MIN,r=this.enable.road&&this.Rd&&n-this.Rd.t<this.o.roadStale&&n-this.Rd.t>-3*MIN;return{bus:!!b,road:!!r,at:b||r?Math.min(b?this.B.t:1/0,r?this.Rd.t:1/0):null,shown:this.shown||0}}
 // 吸附：25 公尺內、方向差 50 度內的車道，外側車道優先；沒有方位就不猜
 match(f){if(f.a===null)return[];const L=[];for(const p of this.life.paths){if(p.dead||p.w<2.7)continue;const m=p.p[0],e=p.p.at(-1);if(Math.min(m[0],e[0])-60>f.x&&p.len<200||Math.max(m[0],e[0])+60<f.x&&p.len<200)continue;const[d,s,a]=project(p,f.x,f.z),t=Math.abs(wrap(a-f.a));if(d<this.o.snap&&t<.87)L.push([d+t*9+(p.out?0:4),p,s])}return L.sort((a,b)=>a[0]-b[0]).slice(0,6)}
 // 從現在的車道往前找目標，回傳 [要接的車道們, 還有多遠]
 route(p,s,T,max=1300){for(const[,q,t]of T)if(q===p&&t>=s-2)return[[],t-s];let Q=[[p,p.len-s,[]]];const seen=new Set([p]);while(Q.length){const[c,d,w]=Q.shift();for(const n of c.next){if(seen.has(n)||d>max)continue;seen.add(n);const W=[...w,n],h=T.find(e=>e[1]===n);if(h)return[W,d+h[2]];Q.push([n,d+n.len,W])}Q.sort((a,b)=>a[1]-b[1])}return null}
 drop(){for(const o of this.life.cars)if(o.rb){if(o.p)o.out=1;o.id=null;o.r=''}}
 // 每格：車道網換了或資料換了才重算；其餘時間只更新剩下的距離與時間
 step(dt,x,z){const st=this.state,L=this.life,live=st.bus;this.live=live;if(!live){if(this.was)this.drop();this.was=false;this.shown=0}
  if(this.pv!==L.paths||this.rs!==st.road){this.pv=L.paths;this.rs=st.road;this.flow(st.road);for(const o of this.S.values())o.goal=null}
  if(this.mt-=dt,this.mt<=0){this.mt=2;this.k=st.road?this.local(x,z):null}
  if(!live)return;this.was=true;const pool=L.cars.filter(o=>o.rb),R=L.q.lite?230:300,c=[];for(const f of this.S.values()){const o=f.car,d=o?.p?Math.hypot(o.x-x,o.z-z):Math.hypot(f.x-x,f.z-z);if(d<R)c.push([o?d-40:d,f])}c.sort((a,b)=>a[0]-b[0]);const pick=new Set(c.slice(0,pool.length).map(e=>e[1]));
  for(const o of pool)if(o.id!=null&&(!pick.has(this.S.get(o.id)))){const f=this.S.get(o.id);if(f)f.car=null;if(o.p)o.out=1;o.id=null}
  let shown=0;for(const f of pick){if(!f.goal){f.goal=this.match(f);f.set=0}let o=f.car;if(o&&o.id!==f.i)o=f.car=null;
   if(!o){if(!f.goal.length)continue;o=pool.find(b=>b.id==null&&!b.p);if(!o)continue;f.car=o;o.id=f.i;f.set=0}
   if(!o.p){/* 放上路：淡入；附近有車或玩家就先等 */if(!f.goal.length)continue;const[,p,s0]=f.goal[0],s=clamp(s0,1,p.len-1),q=L.pos(p,s);if(Math.hypot(q[0]-x,q[1]-z)<13||L.cars.some(b=>b!==o&&b.p&&Math.hypot(b.x-q[0],b.z-q[1])<(b.L+o.L)/2+1&&Math.cos(b.a-q[2])>-.3)){f.wait=(f.wait||0)+dt;continue}Object.assign(o,{p,s,x:q[0],z:q[1],a:q[2],lt:0,av:0,pull:0,dw:0,wt:0,at:null,to:null,v:Math.min(9,f.v/3.6),fd:0,out:0,plan:[]});f.set=0}
   o.r=f.r;if(!f.set){f.set=1;const w=f.far?null:this.route(o.p,o.s,f.goal);f.far=false;if(w&&w[1]<320){o.plan=w[0];o.rem=w[1]}else{const back=Math.hypot(o.x-f.x,o.z-f.z);/* 跑過頭一點就慢慢等；差太多、或已經開到沒有車道的地方就淡出，換到對的地方再出現 */o.plan=[];if(back>90){o.out=1;f.set=0}o.rem=0}
    /* 第一次出現：還沒有下一個位置，先照回報的快慢往前估一小段 */if(o.rem<2&&f.n<2&&f.v>4&&!f.ext){f.ext=1;o.rem=Math.min(220,f.v/3.6*24)}}
   const left=Math.max(4,(f.till-this.now())/1000);o.rem=Math.max(-5,o.rem-o.v*dt);o.vx=o.rem>1?clamp(o.rem/left*1.35,2,13.5):f.v>4?1.6:0;shown+=o.p?1:0}
  this.shown=shown}
 // 每條車道找對應路段：方向一致的優先，沒有就用 400 公尺內的平均，再沒有就 null（用時段預設）
 flow(ok){for(const p of this.life.paths){p.fl=null;if(!ok||p.dead)continue;const m=this.life.pos(p,p.len/2);let b=null,bd=26,W=0,V=0,Sh=0;for(const r of this.Rd.list){const c=Math.cos(m[2]-r.an);const t=((m[0]-r.p[0])*(r.q[0]-r.p[0])+(m[1]-r.p[1])*(r.q[1]-r.p[1]))/r.l/r.l,k=clamp(t,0,1),d=Math.hypot(m[0]-r.p[0]-(r.q[0]-r.p[0])*k,m[1]-r.p[1]-(r.q[1]-r.p[1])*k);if(Math.abs(c)>.85&&t>-.05&&t<1.05&&d+(c<0?14:0)<bd){bd=d+(c<0?14:0);b=r}if(d<400){const w=1/(40+d);W+=w;V+=w*(r.v??30);Sh+=w*r.sh}}
   if(b)p.fl={v:(b.v??30)/3.6,sh:b.sh,own:true};else if(W)p.fl={v:V/W/3.6*(p.big?1:.8),sh:Sh/W}}}
 // 附近該有幾成車（0–1）
 local(x,z){let W=0,S=0;for(const p of this.life.paths){if(!p.fl||p.dead)continue;const m=this.life.pos(p,p.len/2),d=Math.hypot(m[0]-x,m[1]-z);if(d>320)continue;const w=p.len*(p.big?2:1);W+=w;S+=w*p.fl.sh}return W?S/W:null}}
export function start(o){const t=new Traffic(o);t.start();return t}
