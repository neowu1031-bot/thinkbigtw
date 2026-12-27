// 曼谷天氣中繼。排程每 30 分鐘讀一次機場觀測存進 KV，觀測讀不到才用 MET Norway 預報；訪客只讀存好的小檔，訪客的請求永遠不會觸發對外連線
// 不記錄訪客：不讀 IP、不寫 log、不設 Cookie。沒有金鑰、沒有寫入用的網址
import {metar,get,METAR,LIMIT,iso} from './metar.js';import {met,MET} from './met.js';
const KEY='now',HOLD=6e4,EMPTY='{"v":1,"stations":[]}';let mem=null;
// 識別只在問 MET Norway 時送出（它的使用條款要求）；機場觀測和網頁都不帶
export const ID='bangkok-weather-cache/1.0 https://thinkbigtw.com AI@thinkbigtw.com',GAP=3*36e5;
const age=(s,now)=>now-Date.parse(s.t),rows=d=>Array.isArray(d?.stations)?d.stations.filter(s=>s&&typeof s.t==='string'):[];
// 先讀觀測；只有比現有的新才寫。觀測讀不到、而且手上那筆撐不到下一次排程，才問 MET Norway：成功後三小時內不再問，被拒絕（403、429）也停三小時
export async function refresh(env,now=Date.now(),f=fetch){const err=[],old=await env.WX.get(KEY,'json'),L=rows(old),asked=old?.asked||0,put=(stations,asked)=>env.WX.put(KEY,JSON.stringify({v:1,made:iso(now),asked,stations}),{expirationTtl:25200});
 for(let i=0;i<2;i++)try{const s=metar(await get(METAR,f,'city-weather-cache/1.0')).filter(s=>age(s,now)<=LIMIT&&age(s,now)>-9e5).sort((a,b)=>b.t.localeCompare(a.t))[0];if(!s)throw Error('no fresh observation');if(age(s,now)>36e5){err.push('observation about to expire');break}
  if(L.some(o=>o.src==='obs'&&o.t>=s.t))return'same';await put([s],asked);return'saved'}catch(e){err.push('metar '+String(e?.message||e).slice(0,60))}
 const obs=L.filter(s=>s.src==='obs'&&age(s,now)<=LIMIT);if(obs.some(s=>age(s,now)<=36e5))throw Error(err.join('; '));// 預設關：MET Norway 條款要求由有權限的真人讀過並接受，完成後才把 MET_ON 改成 1
 if(env.MET_ON!=='1')throw Error([...err,'met off'].join('; '));if(now-asked<GAP)throw Error([...err,'met waiting'].join('; '));
 try{const fc=met(await get(MET,f,ID),now);if(!fc.length)throw Error('empty');await put([...obs,...fc],now);return'forecast'}catch(e){const m=String(e?.message||e).slice(0,60);if(/http 4(03|29)/.test(m))await put(L,now);throw Error([...err,'met '+m].join('; '))}}
// 給訪客的內容：90 分鐘內的觀測優先；沒有就給前後 90 分鐘內的預報（標 fcst）；都沒有回空的，不拿舊資料當即時
export async function body(env,now=Date.now()){if(!mem||now-mem.at>=HOLD||now<mem.at)mem={at:now,doc:await env.WX.get(KEY,'json').catch(()=>null)};const L=rows(mem.doc),o=L.filter(s=>s.src==='obs'&&age(s,now)<=LIMIT),s=o.length?o:L.filter(s=>s.src==='fcst'&&Math.abs(age(s,now))<=LIMIT);return s.length?JSON.stringify({v:1,made:mem.doc.made,stations:s}):EMPTY}
export default{
 async scheduled(ev,env,ctx){await refresh(env)},
 async fetch(req,env){const u=new URL(req.url),o=req.headers.get('origin'),ok=String(env.ALLOW||'').split(',').map(x=>x.trim()).filter(Boolean).includes(o),h={'content-type':'application/json; charset=utf-8','x-content-type-options':'nosniff',vary:'Origin',...(ok?{'access-control-allow-origin':o}:{})};
  if(u.pathname!=='/now.json')return new Response('{"error":"not found"}',{status:404,headers:{...h,'cache-control':'public, max-age=3600'}});
  if(req.method!=='GET'&&req.method!=='HEAD')return new Response('{"error":"method"}',{status:405,headers:{...h,allow:'GET, HEAD'}});
  const b=await body(env);return new Response(req.method==='HEAD'?null:b,{headers:{...h,'cache-control':b===EMPTY?'public, max-age=60':'public, max-age=300'}})}};
export const _reset=()=>{mem=null};
