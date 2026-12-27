 
 
const WX = 'https://plaza-weather.thinkbigtw.workers.dev/now.json';
const wx = (yes, no) => WX ? yes : no;
export default {
  title: {zh: '曼谷，現在幾點？', en: 'What time is it in Bangkok?'},
   
  name: {zh: '曼谷', en: 'Bangkok', local: ''},
  area: {zh: '時間和日照跟著曼谷更新。車流與列車依時段示意，不是即時路況或時刻表。人、店家和招牌是示意，不是現場畫面，部分地方未呈現，請勿用來導航。', en: 'Time and daylight follow Bangkok. Traffic and trains are simulated by time of day, not live conditions or a timetable. People, shops and signs are illustrative, not live footage. Some places are not shown. Not for navigation.'},
  tz: 420, lat: 13.7408, lon: 100.5092,
   
  drive: 'left',
   
  bike: false,
   
  cab: {mod: 'tuk', ride: 'TukRide', text: {
    zh: {on: '坐嘟嘟車', off: '下車逛逛', arrive: '到了。走走看，或按「坐嘟嘟車」', stop: '請司機停一下', come: '嘟嘟車來了，等它停好', end: '到了，下車走走', far: '再過去要搭嘟嘟車', halt: '到站再下車', none: '這裡叫不到車，往大路走一點', loop: '回到東端，再逛一次', left: '下車了，慢慢走', keys: 'E 坐車或下車，'},
    en: {on: 'Take a tuk-tuk', off: 'Hop off', arrive: 'You are here. Walk around, or take a tuk-tuk.', stop: 'The driver is stopping', come: 'A tuk-tuk is on its way', end: 'Here we are. Hop off and walk.', far: 'Take a tuk-tuk to go further', halt: 'You can hop off at the next stop', none: 'No tuk-tuk here. Walk closer to the main road.', loop: 'Back to the east end for another ride', left: 'You hopped off. Take your time.', keys: 'E to hop on or off, '}}},
   
  climate: null,
  traffic: {taxi: ['#e0408f', '#e0408f', '#e0408f', '#e0408f', '#0f8f45', '#0f8f45', '#0f8f45', '#0f8f45', '#e8641e', '#2a5fb8'],  max: 128, near: [165, 130], taxiShare: .42, moto: .46, tuk: .08, van: .11, bus: ['#d9701f', '#d9701f', '#c4302a', '#2a5cab']},
   
   
  sky: {damp: .47, led: [.80, .88, 1], sodium: .45,
    day: {sun: 0xffeaca, sunI: 6.2, hemi: [0xdde4e8, 0x5e5142, 1.3], top: 0x4a8ac6, mid: 0xa2c2d2, hor: 0xf0e4c8, glow: 0xffedc4, gl: .32, cs: 0xb3ada4, cl: 0xfffaec, veil: .5, fog: 0xdad3c3, sunFog: 0xf0e0be, fogD: .0014, exp: .72, env: .6},
    dusk: {sun: 0xffc08a, sunI: 5.0, hemi: [0xb4b0c8, 0x564840, 1.12], top: 0x566096, mid: 0xbd98b0, hor: 0xffb584, glow: 0xff9252, gl: .24, cs: 0x766a88, cl: 0xffbc9a, veil: .45, fog: 0xc0a098, sunFog: 0xf0a06c, fogD: .0015},
    sunset: {sun: 0xff8a54, sunI: 2.8, hemi: [0xa49cc0, 0x4e4040, 1.2], top: 0x3c447e, mid: 0xa87ca4, hor: 0xff9468, glow: 0xff764c, cs: 0x5a4f74, cl: 0xffa090, fog: 0xa88490, sunFog: 0xe88860, fogD: .0015},
    blue: {hemi: [0x7480b4, 0x463a3a, 1.2], top: 0x1d2c62, mid: 0x4a5088, hor: 0xcf8270, glow: 0xd87054, cl: 0x9a7c94, fog: 0x645c74, sunFog: 0x9c7068},
    night: {top: 0x10162a, mid: 0x1e2338, hemi: [0x6c7694, 0x382c26, 1.0], hor: 0x6e4836, fog: 0x382e2c, sunFog: 0x382e2c}},
   
  facades: 'metro',
  street: {median: true, redLine: false, arcade: false, motoBox: false, props: [3]},
   
  zones: {all: 'mist'},
   
   
  gateNote: {zh: '這條街先逛到這裡。基於對當地文化的尊重，有些地方沒有放進這張地圖。', en: 'This is as far as the street goes for now. Out of respect for local culture, some places are not included in this map.', th: 'ตอนนี้เดินชมถนนได้ถึงตรงนี้ ด้วยความเคารพต่อวัฒนธรรมท้องถิ่น บางสถานที่จึงไม่ได้รวมอยู่ในแผนที่นี้'},
   
  rideNote: {zh: '沿途請在車上欣賞，到站再下車逛。', en: 'Enjoy the ride. You can get off and explore at each stop.'},
   
  dests: [{id: 'chitlom', zh: 'Chit Lom', en: 'Chit Lom', ready: true, sub: {zh: '繞一圈回來', en: 'Loop back here'}}, {id: 'siam', zh: 'Siam', en: 'Siam', ready: false}, {id: 'saladaeng', zh: 'Sala Daeng', en: 'Sala Daeng', ready: false}, {id: 'songwat', zh: '嵩越路', en: 'Song Wat', ready: false}],
   
  promo: true,
   
  edge: null,
  roadMain: 'local',  
  thaiSigns: false,  
   
  shops: {file: '', off: [], date: '', mail: 'AI@thinkbigtw.com',
    area: {zh: '時間和日照跟著曼谷更新' + wx('，天氣來源如下。', '。') + '店名可能有誤，店面、人和車是示意，不是現場畫面，請勿用來導航。', en: 'Time and daylight follow Bangkok.' + wx(' Weather source is shown below.', '') + ' Shop names may be out of date. Storefronts, people and traffic are illustrative, not live footage. Not for navigation.'},
    note: {zh: '店名依開放地圖和店家公開資料標示，資料日期 {date}，可能有誤、已搬遷或歇業。店面、招牌樣式、人和車是示意。店家與 Think BIG 沒有合作關係，店名和商標屬於各自的權利人。要更正或移除店名，請寄信到 [{mail}](mailto:{mail})，我們會在 2 個工作天內處理。店名資料檔（ODbL 1.0，© OpenStreetMap 貢獻者）：[下載]({file})', en: "Shop names come from open map data and the shops' public information as of {date}. They may be wrong, moved or closed. Storefronts, sign designs, people and vehicles are illustrative. The shops are not affiliated with Think BIG. Names and trademarks belong to their owners. To correct or remove a name, email [{mail}](mailto:{mail}). We will act within 2 business days. Shop name data (ODbL 1.0, © OpenStreetMap contributors): [download]({file})"}},
  peaks: [],
  landmarks: [],
   
  live: {weather: WX},
   
  weather: {
    obs: {zh: '天氣：曼谷廊曼機場觀測，{h}（曼谷時間）。資料取自 [aviationweather.gov](https://aviationweather.gov/)，經整理', en: 'Weather: observed at Don Mueang Airport, Bangkok, {h} (Bangkok time). Data from [aviationweather.gov](https://aviationweather.gov/), adapted'},
    fcst: {zh: '天氣預報：[MET Norway](https://api.met.no/)（[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)），經整理。適用時間 {h}（曼谷時間）', en: 'Forecast: based on data from [MET Norway](https://api.met.no/) ([CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)), adapted. Valid for {h} (Bangkok time)'},
    none: {zh: '目前沒有天氣資料，畫面以晴天示意。', en: 'No weather data right now. Clear skies are shown as an example.'},
    manual: {zh: '你自己調的時間和天氣，畫面是示意。', en: 'You set the time and weather yourself. The view is illustrative.'},
     
    tag: {obs: {zh: '廊曼機場觀測 {h}', en: 'Observed at Don Mueang Airport, {h}'}, fcst: {zh: '預報 {h}', en: 'Forecast for {h}'}, none: {zh: '示意天氣', en: 'Sample weather'}, manual: {zh: '示意天氣', en: 'Sample weather'}}
  },
  credit: {zh: '地圖資料 © [OpenStreetMap](https://www.openstreetmap.org/copyright) 貢獻者（ODbL）', en: 'Map data © [OpenStreetMap](https://www.openstreetmap.org/copyright) contributors (ODbL)'},
  creditCard: {zh: '3D 示意畫面，不是現場照片｜地圖資料 © OpenStreetMap 貢獻者（ODbL）', en: '3D illustration, not a live photo | Map data © OpenStreetMap contributors (ODbL)'}
};
