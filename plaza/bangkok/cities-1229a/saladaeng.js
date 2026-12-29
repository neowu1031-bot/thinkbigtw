import B from './bangkok.js'
import chitlom from './chitlom.js'
const name={zh:'Sala Daeng',en:'Sala Daeng'}
const aboutText=["曼谷是隆路靠近 Sala Daeng 車站的一小段，可以走路逛。沒有跟任何單位或店家合作。", "A short stretch of Silom Road near Sala Daeng station, Bangkok. Explore it on foot. Not affiliated with any organisation or shop."]
const generic=["部分店面改成一般店面，與現況可能不同。", "Some storefronts have been replaced with generic ones and may differ from what is there today."]
const about={}
for(const lang of ['zh','en']){
 const rows=chitlom.about[lang]
 const en=lang==='en'
 const pick=pair=>pair[en?1:0]
 about[lang]=[
   rows[0],['p',pick(aboutText)],rows[2],
   ['p',pick(['時間和日照跟著曼谷更新，天氣來源寫在頁尾。機場離這裡約 22 公里，街上的天氣可能不同。讀不到天氣資料時，畫面以晴天示意。','Time and daylight follow Bangkok. Weather sources are listed in the footer. The airport is about 22 km away. Weather on the street may differ. If weather data is unavailable, clear skies are shown as an example.'])],
   rows[4],rows[6],rows[7],rows[8],['l',pick(generic)],
   ['l',en?'The streetscape is simplified. Out of respect, some places are not included in this map.':'街景經過簡化。出於尊重，有些地方沒有放進這張地圖。'],
   ...rows.slice(-4)
 ]
}
export default { ...B,edge:null,market:true,footOnly:true,promo:false,shops:{file:'',off:[]},id:'saladaeng',name,title:name,sub:{zh:"是隆路",en:"Silom Road"},about,signs:{font:chitlom.signs.font,words:[[0,0,"",""]]},cab:null,bike:false,dests:[],thaiSigns:false,
 pageTitle:{"zh": "Think BIG CITY TOUR 曼谷｜Sala Daeng 互動街景", "en": "Think BIG CITY TOUR Bangkok | Sala Daeng Interactive Streetscape"},
 description:{"zh": "跟著曼谷的時間和日照，走一段是隆路。3D 示意街景，非現場畫面。", "en": "Walk a stretch of Silom Road, in step with Bangkok's time and daylight. An illustrative 3D streetscape, not live footage."},
 lead:{"zh": "曼谷互動街景。跟著當地的時間和日照，從街屋旁走到車站下。", "en": "An interactive streetscape. Walk past the shophouses and under the station, in step with Bangkok's time and daylight."},
 area:{"zh": "時間和日照跟著曼谷更新。人潮、車流和燈光依時段示意，不是即時狀況。店家、螢幕和招牌是示意，不是現場畫面，部分地方未呈現，請勿用來導航。", "en": "Time and daylight follow Bangkok. Crowds, traffic and lights are simulated by time of day, not live conditions. Shops, screens and signs are illustrative, not live footage. Some places are not shown. Not for navigation."},
 start:['east'],fixed:['east'],orbit:{x:-22,z:2,yaw:2.72,pitch:0,d:0,dPhone:0,look:1.6,lookPhone:1.6},
 places:[{id:'east',zh:'是隆路',en:'Silom Road',x:-21.96,z:19.85,a:Math.atan2(57,-127.9)}],
 walkEnds:[[-18.3,8.1,12],[-146.2,65.1,12]]
}
