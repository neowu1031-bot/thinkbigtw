 
import B from './bangkok.js';
export default {...B,
  id: 'chitlom',
  description:{zh:'跟著曼谷的時間和日照，走路、坐嘟嘟車或搭計程摩托車逛 Chit Lom。3D 示意街景，非現場畫面。',en:"Walk or take a tuk-tuk or a motorbike taxi around Chit Lom, in step with Bangkok's time and daylight. An illustrative 3D streetscape, not live footage."},
  menuName:{zh:'Chit Lom',en:'Chit Lom'},
  pageTitle:{zh:'Think BIG CITY TOUR 曼谷｜Chit Lom 互動街景',en:'Think BIG CITY TOUR Bangkok | Chit Lom Interactive Streetscape'},
  moto: 'MotoRide',
  cab: {...B.cab, text: {
    zh: {...B.cab.text.zh,on:'搭車',arrive:'到了。走走看，或按「搭車」',far:'再過去要搭車'},
    en: {...B.cab.text.en,on:'Ride',arrive:'You are here. Walk around or tap Ride.',far:'Take a ride to go further',none:'No ride here. Walk closer to the main road.'}
  }},
  lead: {zh: '曼谷互動街景。跟著當地的時間和日照，坐嘟嘟車或搭計程摩托車逛 Chit Lom。', en: "An interactive streetscape. Take a tuk-tuk or a motorbike taxi around Chit Lom, in step with Bangkok's time and daylight."},
  start: ['c1'],
  orbit: {x: 104, z: 38.8, yaw: .19, pitch: .72, d: 380, dPhone: 470, look: 20, lookPhone: 40},
  mapViews: {
    c1: {yaw: 0.19, pitch: 0.72, d: 380, dPhone: 470},
    c2: {yaw: 0.19, pitch: 0.72, d: 380, dPhone: 470},
    c3: {yaw: 0.19, pitch: 0.55, d: 320, dPhone: 400},
    c4: {yaw: 0.19, pitch: 0.55, d: 320, dPhone: 400},
    c5: {yaw: 0.19, pitch: 0.55, d: 320, dPhone: 400}
  },
   
  rail: {y: {2: 11.6, 3: 12}, deck: 9, hall: 6.6, sky: {1: 6.6, 2: 11}, span: 35},
   
   strolls: [[[150,48.4],[139.7,46.6],[83.1,36.5],[20,25.7]],[[134,49.1],[83.1,40.0],[20,29.2]],[[315,77.0],[272.4,69.4],[240,63.6]],[[-20,17.8],[-73.9,8.6],[-190,-11.8]],[[130,10.4],[98,4.7]],[[-5,-13.1],[-60,-22.5]], [[-400,-112],[-396,-170],[-388,-240],[-380,-310],[-372,-400]],[[-412,-130],[-404,-220],[-394,-320],[-386,-410]]], ranks: [{x: -374, z: -300, n: 3}, {x: 95, z: 14, n: 1}],
   
  kit: {mod: 'chitlom', blocks: 'data/blocks-chitlom.json', range: [-330, 330]},
   
  closures: [{off: false, from: '2026-12-31T16:00', to: '2027-01-01T02:00', note: {zh: '跨年夜，這張地圖的嘟嘟車和計程摩托車都休息，下車走走吧。', en: "Tuk-tuks and motorbike taxis on this map are taking New Year's Eve off. Have a walk instead."}}],
   
  party: {
    c4: {at: [-217, -6], areas: [{x: -160, z: -15.5, a: .174, l: 70, w: 7}, {x: -218, z: -6, a: 1.571, l: 20, w: 14}], face: [-395, -260], ahead: 25},
    c5: {at: [-364, -92], face: [-395, -260], clear: 4.5, far: 360,
       
      avoid: [[-405, -237.8, -1.402, 57, 15], [-418.8, -240.2, -1.402, 57, 14], [-410.2, -180.1, -1.402, 38, 5], [-399, -299, -1.402, 36, 5], [-358.2, -113, .5], [-353.6, -138, .5], [-360.6, -101.6, 1.2], [-357.4, -119.5, 1.2], [-352.9, -146, 1.2], [-357.8, -128, .6]],
      trees: [[-402.7, -188], [-399.1, -216], [-395.4, -244], [-391.2, -272]],
      areas: [
       {x: -385.3, z: -234.5, a: -1.402, l: 84, w: 22, st: 1.02, look: [-404, -238]}, {x: -366.6, z: -231.3, a: -1.402, l: 84, w: 15, st: 1.02, look: [-404, -238], road: true},
      {x: -403, z: -240, a: -1.435, l: 170, w: 26}, {x: -404, z: -122, a: -1.435, l: 66, w: 24}, {x: -385, z: -240, a: -1.435, l: 170, w: 10}, {x: -378, z: -383, a: -1.5, l: 116, w: 42}, {x: -319, z: -372, a: -1.416, l: 110, w: 5}, {x: -363, z: -128, a: -1.416, l: 72, w: 9},
      {x: -370, z: -175, a: -1.416, l: 100, w: 14, road: true}, {x: -380, z: -106, a: -1.416, l: 40, w: 24, road: true}, {x: -349, z: -300, a: -1.416, l: 150, w: 14, road: true}]},
  },
   
  plant: {trees: [[-388.8, -134], [-386.7, -148], [-384.6, -162], [-382.6, -176], [-380.8, -190], [-379, -204], [-377.2, -218], [-375.4, -232], [-373.5, -246], [-371.4, -260], [-369.3, -274], [-367.2, -288], [-364.9, -302], [-361.8, -316], [-360.6, -330], [-357.8, -344], [-355.2, -358], [-353.1, -372], [-351, -386], [-347.4, -400], [-346.2, -414], [-345.1, -428], [-406.5, -160], [-402.7, -188], [-399.1, -216], [-395.4, -244], [-391.2, -272], [-387, -300], [-380.7, -328], [-375.6, -356], [-371.4, -384], [-368, -412]], lamps: [[-384.9, -155, 0], [-380.9, -183, 0], [-378.3, -211, 0], [-377.7, -239, 0], [-369.6, -267, 0], [-365.4, -295, 0], [-360.4, -323, 0], [-356.5, -351, 0], [-352.3, -379, 0], [-346, -407, 0]]},
   
  fire: {lat: 13.74635, lon: 100.54015, along: 8, spread: [60, 12], up: [75, 125], size: .65},
   
  shutStart: 'c5',  
   
  fixed: ['c4', 'c5'],
   
  places: [{id: 'c5', zh: 'Ratchaprasong 街角', en: 'Ratchaprasong corner', local: '', x: -364, z: -92, a: -1.763, lock: true, pitch: 22, view: {min: 340, max: 20, left: 307, right: 63}, load: 360, must: [[-480, -160], [-480, -260], [-450, -360]]}],
   
  walkEnds: [[-212, -14, 45], [224, 43, 40], [-27, 289, 26]],
   
  roadOK: ['ถนนราชดำริ', 'ถนนเพลินจิต', 'ถนนหลังสวน', 'ถนนชิดลม', 'ถนนเพชรบุรี', 'ซอยต้นสน'],
  signs: {font: 'fonts/ride-tc-1229a.woff', words: [[0, 0, '', '']]},
  about: {
    zh: [['h', '這是什麼'], ['p', '曼谷 Chit Lom 一帶的一小段路，可以走路，也可以坐嘟嘟車或搭計程摩托車。沒有跟任何單位合作。空橋與樓梯的位置、走向和開放範圍是依開放地圖資料簡化的示意，不代表實際出入口、電梯或無障礙路線，請勿用來導航。'], ['h', '哪些跟著曼谷'], ['p', '時間和日照跟著曼谷更新' + (B.live.weather ? '，天氣來源寫在頁尾。機場離這裡約 20 公里，街上的天氣可能不同。讀不到天氣資料時，畫面以晴天示意。' : '。')], ['h', '哪些是示意'], ['l', '車上的角色和車都是示意。'], ['l', '人、車、店面、招牌和街道設施（如樹木、路燈、攤車）是示意，不是現場畫面，與現況可能不同，請勿用來導航。'], ['l', '車流和列車的多少、快慢依時段示意，沒有接上即時路況或列車時刻表。深夜看不到列車也是示意，請勿用來安排交通。'], ['l', '高架、車站、空橋的高度和部分樓高、立面是推估。'], ['l', '街景經過簡化。沿途請在車上欣賞，到站再下車逛。出於尊重，有些地方沒有放進這張地圖。'], ['l', '跨年的舞台、人群、大螢幕和煙火是示意，不是現場直播，也不是官方活動。街頭人聲是公開授權的舊錄音，不是現在的聲音；跨年人聲錄自泰國素可泰府，不是曼谷。'], ['h', '你的資料'], ['p', '不用註冊，這個頁面不放 Cookie。明信片在你的裝置上產生，不會上傳。為了顯示天氣，你的瀏覽器會連到我們放在 Cloudflare 的天氣服務，只讀取天氣資料，不會送出你的位置或你在頁面上做了什麼。看過的操作提示和研討會小卡出現過的日期只記在你的裝置上，不會傳給我們。網站代管商 Cloudflare 會在連線時處理你的 IP 位址，也會記錄頁面被看了幾次、載入快慢，這部分不放 Cookie，詳見[隱私權政策](https://thinkbigtw.com/privacy)。'], ['h', '授權'], ['p', '地圖資料 © [OpenStreetMap](https://www.openstreetmap.org/copyright) 貢獻者，依 [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/) 提供；本站整理後的街道資料檔同樣以 ODbL 1.0 提供。中文字型 Noto Sans TC，SIL OFL 1.1。']],
    en: [['h', 'What this is'], ['p', 'A short stretch around Chit Lom, Bangkok. Walk it, or take a tuk-tuk or a motorbike taxi. Not affiliated with any organisation. Skywalk and stair locations, routes and open sections are simplified from open map data and are illustrative. They do not show actual entrances, lifts or step-free routes. Not for navigation.'], ['h', 'What follows Bangkok'], ['p', 'Time and daylight follow Bangkok.' + (B.live.weather ? ' The weather source is shown at the bottom of the page. The airport is about 20 km away, so the weather on the street may differ. When weather data is unavailable, clear skies are shown as an example.' : '')], ['h', 'What is illustrative'], ['l', 'The vehicles and their riders are illustrations.'], ['l', 'People, traffic, storefronts, signs and street furniture (such as trees, lamps and food carts) are illustrative, not live footage, and may differ from what is there today. Not for navigation.'], ['l', 'The amount and speed of traffic and trains are simulated by time of day. They are not connected to live traffic data or a train timetable. Trains not showing late at night is also part of the simulation. Do not use this to plan travel.'], ['l', 'Heights of the viaduct, station, walkways and some buildings and facades are estimated.'], ['l', 'The streetscape is simplified. Enjoy the ride, and get off to explore at each stop. Out of respect, some places are not included in this map.'], ['l', 'The New Year stage, crowd, screens and fireworks are illustrative. This is not a live stream or an official event. Street voices are older, openly licensed recordings, not live sound. The New Year audio was recorded in Sukhothai Province, not Bangkok.'], ['h', 'Your data'], ['p', 'No sign-up, and this page sets no cookies. Postcards are made on your device and are never uploaded. To show the weather, your browser connects to our weather service hosted on Cloudflare. It only reads weather data and does not send your location or what you do on this page. Which tips you have seen and the date the seminar card last appeared are saved only on your device and are not sent to us. Our hosting provider, Cloudflare, processes your IP address when you connect and measures page views and loading speed without cookies. See our [privacy policy](https://thinkbigtw.com/privacy).'], ['h', 'Licences'], ['p', 'Map data © [OpenStreetMap](https://www.openstreetmap.org/copyright) contributors, under [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). Our processed street data files are offered under ODbL 1.0 too. Chinese typeface: Noto Sans TC, SIL OFL 1.1.']]
  }
};
