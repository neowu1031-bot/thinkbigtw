import B from './bangkok.js'
import chitlom from './chitlom.js'

const name={zh:'嵩越路',en:'Song Wat'}
const about={}
for(const lang of ['zh','en']){
 const rows=chitlom.about[lang]
 const en=lang==='en'
 about[lang]=[
  rows[0],['p',en?'A short stretch of Song Wat Road, Bangkok. Explore it on foot. Not affiliated with any organisation or shop.':'曼谷嵩越路的一小段，可以走路逛。沒有跟任何單位或店家合作。'],
  rows[2],['p',en?'Time and daylight follow Bangkok. Weather sources are listed in the footer. The airport is about 22 km away. Weather on the street may differ. If weather data is unavailable, clear skies are shown as an example.':'時間和日照跟著曼谷更新，天氣來源寫在頁尾。機場離這裡約 22 公里，街上的天氣可能不同。讀不到天氣資料時，畫面以晴天示意。'],rows[4],rows[6],
  ['l',en?'Some building heights and facades are estimated.':'部分樓高、立面是推估。'],
  ['l',en?'The streetscape is simplified. Out of respect, some places are not included in this map.':'街景經過簡化。出於尊重，有些地方沒有放進這張地圖。'],
  ['l',en?'Street murals are not included, and the walls are illustrative.':'街上的壁畫沒有放進來，牆面是示意。'],
  ...rows.slice(-4)
 ]
}
export default {...B,id:'songwat',name,title:name,about,edge:null,market:true,footOnly:true,promo:false,
 shops:{file:'',off:[]},signs:{font:chitlom.signs.font,words:[[0,0,'','']]},
 cab:null,bike:false,dests:[],thaiSigns:false,
 pageTitle:{zh:'Think BIG CITY TOUR 曼谷｜嵩越路互動街景',en:'Think BIG CITY TOUR Bangkok | Song Wat Road Interactive Streetscape'},
 description:{zh:'跟著曼谷的時間和日照，走一小段嵩越路。3D 示意街景，非現場畫面。',en:"Walk a short stretch of Song Wat Road, in step with Bangkok's time and daylight. An illustrative 3D streetscape, not live footage."},
 lead:{zh:'曼谷互動街景。跟著當地的時間和日照，看看嵩越路的老店屋。',en:"An interactive streetscape. See the old shophouses of Song Wat Road, in step with Bangkok's time and daylight."},
 area:{zh:'時間和日照跟著曼谷更新。人潮、車流和燈光依時段示意，不是即時狀況。店家和招牌是示意，不是現場畫面，部分地方未呈現，請勿用來導航。',en:'Time and daylight follow Bangkok. Crowds, traffic and lights are simulated by time of day, not live conditions. Shops and signs are illustrative, not live footage. Some places are not shown. Not for navigation.'},
 start:['west'],fixed:['west','mid','east'],
 orbit:{x:-23.2648,z:-9.5246,yaw:Math.PI/4,pitch:0,d:0,dPhone:0,look:1.57,lookPhone:1.57},
 places:[
  {id:'west',zh:'西段',en:'West',x:-23.2648,z:-9.5246,a:Math.atan2(.474,.8806)},
  {id:'mid',zh:'中段',en:'Middle',x:14.16,z:10.62,a:Math.atan2(.474,.8806)},
  {id:'east',zh:'東段',en:'East',x:55.59,z:32.92,a:Math.atan2(.474,.8806)}
 ],
 walkEnds:[[-26.4,-14.2,5],[57.2,30.8,5]]
}
