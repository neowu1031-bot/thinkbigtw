// 上線設定：改這裡就好，不用動程式
export default {
  name:{zh:'Think BIG CITY TOUR 台北',en:'Think BIG CITY TOUR Taipei'},
  start:['500113049','500106142','500101179','500101144','500101167','500112036'],
  // 與 start 同序，依序為 x、z、朝向弧度
  views:[
    [-5801,-976.8,-2.879],[-4700,-83,-.12],[-3517,3,.147],
    [-3040,28.09,.16],[-699.08,-833.02,0],[-111.01,48.45,-.3]
  ],
  // 即時小檔的位置（排程產生）。之後放在別的網域就改成完整網址，那邊要回 Access-Control-Allow-Origin，網站的內容安全設定 connect-src 也要加那個網域（見 README）。空字串＝不讀，用預設天氣
  live: {weather: '', bus: '', road: ''},
  // 匿名計數的網址（見 src/count.js）。空字串＝不送。放在別的網域時，內容安全設定 connect-src 要加那個網域
  count: '',
  // 按鈕「看 Think BIG 做了什麼」連到哪裡
  site: {zh: 'https://thinkbigtw.com/', en: 'https://thinkbigtw.com/en/'},
};
