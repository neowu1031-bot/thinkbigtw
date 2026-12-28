// 模組：穿著。照氣溫與下雨決定四套加雨衣；只決定「現在該穿什麼」，怎麼長出來由 rider.js（主角）與 life.js（路人、騎士）做
// 換裝時機：進遊戲、借車、手動改天氣。騎到一半氣溫變了不換，等下次借車。網址 temp=10 可指定氣溫（測試用）
import {U} from '../core/fx.js';import {CITY} from './city.js';
export const id='wear';
let ride;
export function connectWeather(source){ride=source}
// 沒有即時氣溫時用當月常見氣溫（中央氣象署 臺北站 1991–2020 月平均氣溫，2026-12-26 查 Taiwan_tx.html）
export const NORM=[16.4,16.9,18.8,22.3,25.6,28.2,29.9,29.5,27.7,24.6,21.9,18.2];
const q=typeof location==='undefined'?null:new URLSearchParams(location.search).get('temp'),FIX=q!==null&&q!==''&&Number.isFinite(+q)?Math.max(-5,Math.min(42,+q)):null;
export const W={temp:20,rain:false,ver:0};
// 4 熱帶（city.js 的 hot）；0 短袖短褲、1 短袖長褲、2 薄外套、3 羽絨加圍巾毛帽
export const level=t=>CITY.hot?4:t>=28?0:t>=20?1:t>=14?2:3;
// 即時氣溫由核心放在 ride.wx（null＝沒資料或過期）；手動改天氣時雨看路面是不是濕的
export function now(){const r=ride,w=r?.auto?r.wx:null,t=r?.wx?.temp;return{temp:FIX??(Number.isFinite(t)&&t>-15&&t<45?t:CITY.temp??NORM[new Date(Date.now()+288e5).getUTCMonth()]),rain:typeof w?.raining==='boolean'?w.raining:U.uWet.value>.5}}
// 真的要換的時候才加版本號
export function decide(){const n=now();if(W.ver&&level(n.temp)===level(W.temp)&&n.rain===W.rain)return false;W.temp=n.temp;W.rain=n.rain;W.ver++;return true}
let man=null;globalThis.addEventListener?.('ride-sky',()=>{const r=ride;if(!r)return;const k=r.auto?'auto':'m'+(U.uWet.value>.5);if(man!==null&&k!==man)W.manual=W.all=true;man=k});
