import B from "./bangkok.js"
import C from "./chitlom.js"
const name = {"zh": "恰圖恰週末市集", "en": "Chatuchak Weekend Market"}
const title = {"zh": "Think BIG CITY TOUR 曼谷｜恰圖恰市集互動街景", "en": "Think BIG CITY TOUR Bangkok | Chatuchak Market Interactive Streetscape"}
const description = {"zh": "跟著曼谷的時間和星期，逛一段恰圖恰市集。3D 示意街景，非現場畫面。", "en": "Explore part of Chatuchak Market, in step with Bangkok's time and day of the week. An illustrative 3D streetscape, not live footage."}
const lead = {"zh": "曼谷互動街景。跟著當地的時間和星期，從入口走到鐘塔。", "en": "An interactive streetscape. Walk from the entrance to the clock tower, in step with Bangkok's time and day of the week."}
const area = {"zh": "時間和日照跟著曼谷更新。開攤和人潮依星期、時段示意，不是即時狀況。攤位和招牌是示意，不是現場畫面，部分地方未呈現，請勿用來導航。", "en": "Time and daylight follow Bangkok. Open stalls and crowds are simulated by day and time, not live conditions. Stalls and signs are illustrative, not live footage. Some places are not shown. Not for navigation."}
const what = {"zh": "恰圖恰市集東側的一小段，可以走路逛。與市場管理單位、攤商和政府機關沒有合作關係。", "en": "A small part of the east side of Chatuchak Market. Explore it on foot. Not affiliated with the market's management, its vendors or any government body."}
const hours = {"zh": "開攤的日子和時間是依公開資料做的示意；自己選「夜晚」時，顯示的是週五晚上。要去現場請先查最新公告。", "en": "Opening days and hours are simulated from public information. If you choose Night, you'll see a Friday evening. Check the latest notices before you visit."}
const goods = {"zh": "攤位、商品和分區是簡化的，寵物區和部分區域沒有放進這張地圖。", "en": "Stalls, goods and sections are simplified. The pet section and some other areas are not included in this map."}
const quiet = {"zh": "曼谷現在不是週末市集時段，攤位大多休息。", "en": "It's outside weekend market hours in Bangkok, so most stalls are closed."}
const about = {}
for (const lang of ['zh','en']) {
  const source = C.about[lang]
  const zh = lang === 'zh'
  about[lang] = [
    source[0], ['p',what[lang]], source[2],
    ['p',source[3][1].replace('20','14')], source[4],
    ['l',zh ? '街景經過簡化。出於尊重，有些地方沒有放進這張地圖。' :
      'The streetscape is simplified. Out of respect, some places are not included in this map.'],
    ['l',hours[lang]], ['l',goods[lang]],
    ['l',zh ? '街頭人聲是公開授權的舊錄音，不是現在的聲音。' :
      'Street voices are older, openly licensed recordings, not live sound.'],
    ...source.slice(-4)
  ]
}
const places = [
  ['entry','入口 2','Entrance 2',58.5,-241.1,Math.PI/2],
  ['east','東側主路','East Main Road',66.5,-144.8,1.47],
  ['clock','鐘塔','Clock Tower',-49.8,17.5,Math.atan2(-9.7,13)],
  ['ceramics','陶器巷','Ceramics Lane',-66.3,34.6,-2.62]
].map(([id,zh,en,x,z,a])=>({id,zh,en,x,z,a,local:''}))

export default {
  ...B,edge:null,market:true,dests:[],pageTitle:title,id:'chatuchak',name,title:name,description,lead,area,quiet,about,places,
  orbit:{x:3,z:-98,yaw:.3,pitch:.78,d:330,dPhone:410,look:10,lookPhone:20},
  sub:{zh:'恰圖恰市集',en:'Chatuchak Market'},
  fixed:places.map(p=>p.id),start:['entry'],lat:13.8,lon:100.55,thaiSigns:false,promo:false,
  cab:null,moto:null,bike:false,shops:{file:'',off:[]},signs:C.signs,fire:null,
  walkEnds:[[58.5,-241.1,6],[-97.8,16.5,3]]
}
