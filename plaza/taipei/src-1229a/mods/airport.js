const kinds={
 clear:[.1,0,0,'晴','Clear'],partly:[.4,0,0,'晴時多雲','Partly cloudy'],
 cloudy:[.7,0,0,'多雲','Cloudy'],overcast:[.95,0,0,'陰','Overcast'],
 haze:[.4,0,.4,'霾','Haze'],mist:[.6,0,.45,'薄霧','Mist'],fog:[.8,0,.9,'霧','Fog'],
 drizzle:[.85,.25,0,'毛毛雨','Drizzle'],rain:[.95,.45,0,'雨','Rain'],
 showers:[.8,.5,0,'陣雨','Showers'],heavy:[1,.85,.1,'大雨','Heavy rain'],
 storm:[1,.9,.1,'雷雨','Thunderstorm']
}
export function read(doc,now=Date.now()){
 if(doc?.v!==1||!Array.isArray(doc.stations))return null
 let best=null
 for(const s of doc.stations.slice(0,40)){
  if(s?.id!=='RCSS'||s.src==='fcst'||!Object.hasOwn(kinds,s.k))continue
  if(!/^\d{4}-\d\d-\d\dT\d\d:\d\d(:\d\d)?(Z|[+-]\d\d:\d\d)$/.test(s.t))continue
  const at=Date.parse(s.t),temp=Number(s.temp)
  if(!Number.isFinite(at)||now-at>5400000||at-now>=900000||at<=best?.at)continue
  if(!/^[+-]?\d+(\.\d+)?$/.test(String(s.temp).trim())||temp< -50||temp>55)continue
  const [cloud,rain,fog,zh,en]=kinds[s.k]
  const wind=Number(s.wind)
  best={at,temp,cloud,rain,fog,wind:wind>=0&&wind<=90?wind:1.5,
   text:{zh,en},id:s.id,zh:'松山機場',en:'Songshan Airport',thunder:s.k==='storm'}
 }
 return best
}
export async function load(url){
 const r=await fetch(url,{signal:AbortSignal.timeout(8000),cache:'no-cache',credentials:'omit'})
 if(!r.ok)return null
 const raw=await r.text()
 return raw.length<=65536?read(JSON.parse(raw)):null
}
