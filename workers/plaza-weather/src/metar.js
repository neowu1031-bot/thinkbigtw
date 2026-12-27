// 機場觀測 → 網站天氣小檔的一站。Worker 和本機抓取共用這一份；只用 fetch／AbortSignal，不需要金鑰、不送出任何身分或訪客資料
// 來源：aviationweather.gov 的公開觀測，廊曼機場 VTBD（和畫面標示一致），每 30 分鐘一筆
export const METAR='https://aviationweather.gov/api/data/metar?ids=VTBD&format=json',LIMIT=90*6e4;
const NAME={VTBD:['廊曼機場','Don Mueang Airport']},r1=x=>Math.round(x*10)/10;export const iso=ms=>new Date(ms).toISOString().replace(/\.\d+Z/,'Z');
export const fin=x=>typeof x==='number'&&Number.isFinite(x);export const within=(x,lo,hi)=>fin(x)&&x>=lo&&x<=hi;   // 超出合理範圍當作沒有，讓備援接手
// 天氣代碼 → 天氣種類。VC（機場附近、不在機場）不算
export function kindOf(wx,cover){const L=String(wx||'').toUpperCase().split(/\s+/).filter(x=>x&&!x.startsWith('VC')),has=r=>L.some(x=>r.test(x));
 if(has(/TS/))return'storm';if(has(/^\+.*(RA|SH)/))return'heavy';if(has(/SH/))return'showers';if(has(/^-RA|DZ/))return'drizzle';if(has(/RA/))return'rain';if(has(/FG/)&&!has(/^(MI|BC|PR)FG/))return'fog';if(has(/BR/))return'mist';if(has(/HZ|FU|DU/))return'haze';
 return{OVC:'overcast',OVX:'overcast',BKN:'cloudy',SCT:'partly',FEW:'clear',CLR:'clear',SKC:'clear',NSC:'clear',NCD:'clear',CAVOK:'clear'}[String(cover||'').toUpperCase()]||null}
export function metar(doc){if(!Array.isArray(doc))throw Error('format');const out=[];for(const m of doc){const n=NAME[m?.icaoId],k=kindOf(m?.wxString,m?.cover);if(!n||!k||!within(m.temp,-10,55)||!fin(m.obsTime)||!within(m.lat,13,15)||!within(m.lon,100,101))continue;
  const g=t=>Math.exp(17.625*t/(243.04+t)),w=within(m.wspd,0,150)?r1(m.wspd*.5144):null;
  out.push({id:m.icaoId,zh:n[0],en:n[1],lat:m.lat,lon:m.lon,t:iso(m.obsTime*1e3),k,temp:m.temp,hum:within(m.dewp,-60,55)?Math.min(100,Math.round(100*g(m.dewp)/g(m.temp))):null,wind:w,dir:w&&within(m.wdir,0,360)?m.wdir:null,src:'obs'})}return out}
export const get=async(u,f,ua)=>{const r=await f(u,{redirect:'manual',signal:AbortSignal.timeout(1e4),headers:{'user-agent':ua,accept:'application/json'}});if(!r.ok)throw Error('http '+r.status);return JSON.parse(await text(r))};
// 邊讀邊算大小，超過 1 MB 就停，不先整份放進記憶體
async function text(r,max=1e6){if(!r.body){const s=await r.text();if(s.length>max)throw Error('size');return s}const d=new TextDecoder(),R=r.body.getReader();let n=0,s='';for(;;){const{done,value}=await R.read();if(done)return s+d.decode();n+=value.byteLength;if(n>max){await R.cancel().catch(()=>{});throw Error('size')}s+=d.decode(value,{stream:true})}}
