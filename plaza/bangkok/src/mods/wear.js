 
 
import {LINK,P} from '../core/env.js';import {CITY,local} from '../core/city.js';import {U} from '../core/fx.js';
export const id='wear';
 
export const NORM=CITY.climate||Array(12).fill(28);
 
export const HOT=NORM.every(t=>t>=24);
const q=P.get('temp'),FIX=q!==null&&q!==''&&Number.isFinite(+q)?Math.max(-5,Math.min(42,+q)):null;
export const W={temp:20,rain:false,ver:0};
 
export const level=t=>HOT?4:t>=28?0:t>=20?1:t>=14?2:3;
 
export function now(){const r=LINK.ride,w=r?.auto?r.wx:null,t=r?.wx?.temp;return{temp:FIX??(Number.isFinite(t)&&t>-15&&t<45?t:NORM[local(Date.now()).getUTCMonth()]),rain:typeof w?.raining==='boolean'?w.raining:r?.auto&&!w?false:U.uWet.value>.5}}
 
export function decide(){const n=now();if(W.ver&&level(n.temp)===level(W.temp)&&n.rain===W.rain)return false;W.temp=n.temp;W.rain=n.rain;W.ver++;return true}
let man=null;globalThis.addEventListener?.('ride-sky',()=>{const r=LINK.ride;if(!r)return;const k=r.auto?'auto':'m'+(U.uWet.value>.5);if(man!==null&&k!==man)W.manual=W.all=true;man=k});
