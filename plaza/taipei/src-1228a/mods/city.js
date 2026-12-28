// 城市設定：人與車的共用模組只從這裡讀「靠哪邊走、熱不熱」，不寫死城市。
// 順序：網址 city=bangkok（測試用）→ config.js 的 city → taipei。要加城市就在 CITIES 加一行。
import CFG from '../../config.js';
export const id='city';
export const CITIES={
 // side：1 靠右、-1 靠左；hot：全年夏裝；taxi／bus／moto：車色（單色，不照任何車隊）；mo：機車比例（1＝原本）
 taipei:{side:1,hot:0,taxi:['#e9a90c'],bus:['#3f7fa8','#4c8f6a','#c8cdca']},
 bangkok:{side:-1,hot:1,temp:30,taxi:['#d2568c','#e0a92a','#4f9a5e','#d97a3c'],bus:['#3f6fa8','#c9693f','#d8cfae']}};
const k=CITIES[CFG.city]?CFG.city:'taipei';
export const CITY={name:k,...CITIES[k]};
