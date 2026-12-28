// 城市之間的飛行轉場。沒有 JavaScript 或載入失敗時，連結照常直接換頁
const P={
  taipei:{zh:'台北',en:'Taipei',tz:'Asia/Taipei',lat:25.04,lon:121.55},
  bangkok:{zh:'曼谷',en:'Bangkok',tz:'Asia/Bangkok',lat:13.74,lon:100.51}
};
const city=u=>new URL(u,location.href).pathname.match(/\/plaza\/([a-z]+)\//)?.[1];
let busy=false;
async function ready(url,prog){
  const get=async u=>{const r=await fetch(u);if(!r.ok)throw Error(r.status);return r.text()};
  const doc=new DOMParser().parseFromString(await get(url),'text/html');prog(.3);
  const list=[...doc.querySelectorAll('link[rel=stylesheet],link[rel=modulepreload],script[src]')]
    .map(e=>new URL(e.getAttribute('href')||e.getAttribute('src'),url)).filter(u=>u.origin===location.origin);
  let n=0;
  await Promise.race([Promise.allSettled(list.map(u=>get(u).then(()=>prog(.3+.7*++n/list.length)))),new Promise(r=>setTimeout(r,12000))]);
}
addEventListener('click',async e=>{
  const a=e.target.closest?.('a[href]');
  if(!a||e.defaultPrevented||e.button||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;
  const from=P[city(location.href)],to=P[city(a.href)];
  if(!from||!to||from===to)return;
  e.preventDefault();if(busy)return;busy=true;
  const url=a.href;
  try{
    const {flight}=await import('./flight-1228.js');
    const f=flight({from,to,lang:document.documentElement.lang.startsWith('en')?'en':'zh',
      ready:p=>ready(url,p),onBack:()=>location.reload(),
      onEnd:how=>{if(how==='back')return;
        const c=document.createElement('div');c.style.cssText='position:fixed;inset:0;z-index:99;background:#111214';document.body.append(c);
        location.assign(url)}});
    // 飛行畫面在另一條執行緒跑起來後，停掉底下的街景，省手機電力
    const iv=setInterval(()=>{if(f.stat.ok){clearInterval(iv);window.requestAnimationFrame=()=>0}},300);
    setTimeout(()=>clearInterval(iv),6000);
  }catch{location.assign(url)}
});
addEventListener('pageshow',e=>{if(e.persisted&&busy)location.reload()});
