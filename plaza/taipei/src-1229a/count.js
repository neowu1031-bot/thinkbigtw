// 匿名計數：只有五個數字各自加一（start、east、west、south、north）。
// 不放 Cookie、不送任何識別碼、不帶來源網址；沒設定網址就完全不連線；失敗就算了，不重試、不影響遊戲。
// 網址在 config.js 的 count；伺服器只要做「收到哪個字就把那個數字加一」，不要記 IP
import CFG from '../config.js';
const OK=['start','east','west','south','north'];
export const count=k=>{if(!OK.includes(k)||!CFG.count)return;try{fetch(CFG.count,{method:'POST',mode:'no-cors',credentials:'omit',referrerPolicy:'no-referrer',cache:'no-store',keepalive:true,body:k}).catch(()=>{})}catch{}};
