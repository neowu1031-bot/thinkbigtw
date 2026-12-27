 
import CITY from '../../city-1228d.js';
export {CITY};
 
export const KS=CITY.drive==='left'?-1:1;
export const TZ=CITY.tz*6e4;
const p2=v=>String(v).padStart(2,'0');
export const OFF=(CITY.tz<0?'-':'+')+p2(Math.abs(CITY.tz)/60|0)+':'+p2(Math.abs(CITY.tz)%60);
 
export const local=ms=>new Date(ms+TZ);
export function trafficPeriod(now=Date.now()){
 const d=local(now),h=d.getUTCHours(),day=d.getUTCDay();
 const minute=h*60+d.getUTCMinutes();
 const closed=minute>=15&&minute<315;
 if(h<6||h>=23)return {density:.28,speed:1.1,wait:closed?null:40};
 if(day===0||day===6)return {density:.62,speed:.92,wait:48};
 if(h>=7&&h<10||h>=16&&h<19)return {density:1,speed:.65,wait:18};
 if(h>=11&&h<14)return {density:.8,speed:.82,wait:32};
 return {density:.68,speed:.95,wait:40};
}
export const hm=ms=>local(ms).toISOString().slice(11,16);
 
export const rich=(e,x)=>{let i=0;for(const m of x.matchAll(/\[([^\]]+)\]\(([^)]+)\)/g)){e.append(x.slice(i,m.index));const a=document.createElement('a');a.href=m[2];a.textContent=m[1];a.target='_blank';a.rel='noopener';e.append(a);i=m.index+m[0].length}e.append(x.slice(i));return e};
