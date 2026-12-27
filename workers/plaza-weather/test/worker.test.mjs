// 不連外、不開伺服器：假的 KV、假的來源。node deliver/weather/test/worker.test.mjs
import fs from 'node:fs';import W,{refresh,body,_reset,ID} from '../src/index.js';
let bad=0;const ok=(n,v,x='')=>{if(!v)bad++;console.log(v?'ok  ':'FAIL',n,x)},now=Date.now(),MIN=6e4,D=import.meta.dirname,root=process.env.WEATHER_SOURCE_ROOT;
const kv=()=>{const m=new Map();return{m,w:0,r:0,async get(k){this.r++;return m.has(k)?JSON.parse(m.get(k)):null},async put(k,v){this.w++;m.set(k,v)}}};
const M=(ago,o={})=>[{icaoId:'VTBD',obsTime:(now-ago*MIN)/1e3,temp:30,dewp:19,wdir:120,wspd:6,lat:13.913,lon:100.607,cover:'CAVOK',...o}];let urls=[],hd=null;
const src=(o,s=200)=>async(u,i)=>{urls.push(u);hd=i.headers;return{ok:s===200,status:s,text:async()=>typeof o==='string'?o:JSON.stringify(o)}},A='https://thinkbigtw.com',env={WX:kv(),ALLOW:A+',https://www.thinkbigtw.com'},rq=(p='/now.json',o={})=>W.fetch(new Request('https://w.example'+p,o),env);
if(root) ok('共用程式和 pipeline 同一份',fs.readFileSync(D+'/../src/metar.js','utf8')===fs.readFileSync(root+'/pipeline/metar.mjs','utf8'));
_reset();ok('還沒有資料：回空的',(await(await rq()).json()).stations.length===0);
ok('存進去',await refresh(env,now,src(M(20)))==='saved'&&env.WX.w===1);ok('同一筆不重寫',await refresh(env,now,src(M(20)))==='same'&&env.WX.w===1);
if(root) ok('met.js 和 pipeline 同一份',fs.readFileSync(D+'/../src/met.js','utf8').replace("./metar.js'","./metar.mjs'")===fs.readFileSync(root+'/pipeline/met.mjs','utf8'));ok('觀測正常就不問 MET Norway',urls.every(u=>u.startsWith('https://aviationweather.gov/')));ok('問觀測時不帶網域或信箱',!/thinkbig|@|http/i.test(JSON.stringify(hd)),hd['user-agent']);
const {read,Weather}=root?await import(root+'/web/src/mods/weather.js'):{};
_reset();const n0=urls.length;let r=await rq('/now.json',{headers:{origin:A}});const j=await r.json();ok('網站讀得到',r.headers.get('access-control-allow-origin')===A&&(root?read(j):j.stations)[0].temp===30);
for(let i=0;i<50;i++)await rq();ok('訪客請求不觸發對外連線',urls.length===n0);ok('一分鐘內不重讀 KV',env.WX.r<=5,env.WX.r);
r=await rq('/now.json',{headers:{origin:'https://evil.example'}});ok('別的網站不給跨站讀',!r.headers.get('access-control-allow-origin'));
ok('其他路徑 404',(await rq('/')).status===404);ok('寫入方法 405',(await rq('/now.json',{method:'POST',body:'x'})).status===405);ok('不設 Cookie',!r.headers.get('set-cookie'));
_reset();ok('89 分鐘還給',JSON.parse(await body(env,now+69*MIN)).stations.length===1);_reset();ok('91 分鐘回空的',JSON.parse(await body(env,now+71*MIN)).stations.length===0);
for(const[n,f]of[['來源 500',src({},500)],['來源壞格式',src('<html>')],['來源給舊資料',src(M(200))],['缺氣溫',src(M(5,{temp:null}))]]){const w=env.WX.w;let e='';try{await refresh(env,now,f)}catch(x){e=x.message}ok(n+'：報錯且不覆蓋',e&&env.WX.w===w,e)}
// 備援：觀測掛掉才問、標預報、三小時內不重問、識別只給 MET Norway
{const E={WX:kv(),MET_ON:'1'},fc={geometry:{coordinates:[100.544,13.744]},properties:{timeseries:[0,1,2,3,4,5].map(h=>({time:new Date(Math.floor(now/36e5)*36e5+h*36e5).toISOString().replace(/\.\d+/,''),data:{instant:{details:{air_temperature:29,wind_speed:2,wind_from_direction:90,relative_humidity:60}},next_1_hours:{summary:{symbol_code:'rain'},details:{precipitation_amount:1}}}}))}};
 let nm=0,ids=[],code=200,air=500;const f=async(u,i)=>{const m=u.startsWith('https://api.met.no/');if(m){nm++;ids.push(i.headers['user-agent'])}else if(i.headers['user-agent']===ID)ids.push('LEAK');const st=m?code:air;return{ok:st===200,status:st,text:async()=>JSON.stringify(m?fc:M(5))}},go=async t=>{try{return await refresh(E,t,f)}catch(e){return'ERR '+e.message}},see=async t=>{_reset();return JSON.parse(await body(E,t)).stations};
 ok('觀測掛掉改用預報',await go(now)==='forecast'&&nm===1);let v=await see(now);ok('給出去的標 fcst',v.length>0&&v.every(s=>s.src==='fcst'),v.length);if(root) ok('畫面端認得預報',read({v:1,stations:v})[0].src==='fcst');
 await go(now+30*MIN);await go(now+60*MIN);ok('三小時內不重問',nm===1,nm);ok('兩小時後還有預報可用',(await see(now+120*MIN)).length>0);ok('識別只有公司網站與信箱、只給 MET Norway',ids.length===1&&ids[0]==='bangkok-weather-cache/1.0 https://thinkbigtw.com AI@thinkbigtw.com',ids[0]);
 air=200;ok('觀測回來就換回觀測',await go(now)==='saved'&&(await see(now)).every(s=>s.src==='obs'));
 air=500;await go(now+10*MIN);ok('手上觀測還新就不問',nm===1);code=429;await E.WX.put('now',JSON.stringify({v:1,asked:0,stations:[]}));await go(now);await go(now+30*MIN);ok('被拒絕也停三小時',nm===2,nm);ok('兩邊都掛回空的',(await see(now)).length===0)}
if(root){

 ok('網頁程式不含識別',!fs.readdirSync(root+'/web',{recursive:true}).filter(x=>/\.(js|html|json)$/.test(x)&&!x.startsWith('vendor')).some(x=>/bangkok-weather-cache|api\.met\.no\/weatherapi/.test(fs.readFileSync(root+'/web/'+x,'utf8'))));
 // 畫面端：90 分鐘與當地跨日
 const doc=t=>read({v:1,stations:[{id:'VTBD',zh:'廊曼機場',en:'Don Mueang Airport',lat:13.913,lon:100.607,t:new Date(t).toISOString().replace(/\.\d+/,''),k:'clear',temp:27,src:'obs'}]});
 const t0=Date.parse('2026-12-31T16:30:00Z');let c=t0+20*MIN;const w=new Weather({now:()=>c});w.take(doc(t0));w.build();ok('曼谷 23:50 是即時',w.state.isNow&&w.state.time.clock==='23:50',w.state.time.clock);c=t0+45*MIN;w.chk=9;w.update(.1);ok('跨日 00:15 仍是同一筆觀測',w.state.isNow&&w.state.time.clock==='00:15',w.state.time.clock);c=t0+91*MIN;w.chk=9;w.update(.1);ok('91 分鐘改回示意',!w.state.live&&w.state.stale&&w.state.temp===null);
}
// 備援預設關、離譜數值不存、讀到一半就擋大檔、KV 壞形狀或讀不到都不會丟例外給訪客
{const E={WX:kv()};let nm=0;const f=t=>async u=>{if(u.includes('met.no')){nm++;return new Response('{}',{status:500})}return t()},go=async t=>{try{return await refresh(E,now,f(t))}catch(e){return e.message}};
 ok('沒開 MET_ON 就不問 MET Norway',(await go(()=>new Response('',{status:500}))).endsWith('met off')&&nm===0);
 for(const[n,o]of[['氣溫 999',{temp:999}],['座標跑掉',{lat:0,lon:0}]])ok(n+'：不存',/no fresh/.test(await go(()=>new Response(JSON.stringify(M(5,o)))))&&E.WX.w===0);
 let sent=0;const big=()=>new Response(new ReadableStream({pull(c){sent+=65536;c.enqueue(new Uint8Array(65536).fill(32))}}));ok('沒完沒了的回應在 1 MB 就停',/size/.test(await go(big))&&sent<4e6,sent);
 ok('正常的串流回應照收',await go(()=>new Response(JSON.stringify(M(5))))==='saved');
 for(const d of[{stations:'zz'},{stations:[null,{}]},[],7]){_reset();ok('KV 壞形狀回空的',(await body({WX:{get:async()=>d}},now))==='{"v":1,"stations":[]}')}
 const bk={WX:{w:0,get:async()=>{throw Error('kv down')},put:async()=>{bk.WX.w++}},MET_ON:'1'};nm=0;let e='';try{await refresh(bk,now,f(()=>new Response('',{status:500})))}catch(x){e=x.message}ok('KV 讀不到就整輪不做，不會繞過三小時間隔',e==='kv down'&&nm===0&&bk.WX.w===0);_reset();ok('KV 讀不到：訪客拿到空的，不露錯誤',await body(bk,now)==='{"v":1,"stations":[]}')}
console.log(bad?bad+' 項沒過':'全部通過');process.exit(bad?1:0);
