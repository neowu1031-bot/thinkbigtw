import B from './bangkok.js'
import chitlom from './chitlom.js'
const name={zh:'暹羅',en:'Siam'},about={}
for(const lang of ['zh','en']){
 const rows=chitlom.about[lang], en=lang==='en'
 about[lang]=[
   rows[0],['p',en?'A short stretch of the Siam shopping district in Bangkok. Explore it on foot. Not affiliated with any organisation, mall or shop.':'曼谷 Siam 商圈的一小段路，可以走路逛。沒有跟任何單位、商場或店家合作。'],
   ...rows.slice(2,5),
   ['l',en?'The streetscape is simplified. Out of respect, some places are not included in this map.':'街景經過簡化。出於尊重，有些地方沒有放進這張地圖。'],
   ['l',en?'Mall exteriors are simplified. Content on screens and billboards is our own artwork.':'商場外觀經過簡化，螢幕和看板的內容是我們自己畫的。'],
   rows[8],...rows.slice(-4)
 ]
}
export default { ...B,edge:null,market:true,footOnly:true,promo:false,shops:{file:'',off:[]},id:'siam',name,title:name,about,signs:{font:chitlom.signs.font,words:[[0,0,"",""]]},cab:null,bike:false,dests:[],thaiSigns:false,
 pageTitle:{zh:'Think BIG CITY TOUR 曼谷｜Siam 互動街景',en:'Think BIG CITY TOUR Bangkok | Siam Interactive Streetscape'},
 description:{zh:'跟著曼谷的時間和日照，走一段 Siam 商圈。3D 示意街景，非現場畫面。',en:"Walk a stretch of the Siam shopping district, in step with Bangkok's time and daylight. An illustrative 3D streetscape, not live footage."},
 lead:{zh:'曼谷互動街景。跟著當地的時間和日照，走在 Siam 的高架鐵路下。',en:"An interactive streetscape. Walk beneath the elevated tracks at Siam, in step with Bangkok's time and daylight."},
 area:{zh:'時間和日照跟著曼谷更新。人潮、車流和燈光依時段示意，不是即時狀況。店家、螢幕和招牌是示意，不是現場畫面，部分地方未呈現，請勿用來導航。',en:'Time and daylight follow Bangkok. Crowds, traffic and lights are simulated by time of day, not live conditions. Shops, screens and signs are illustrative, not live footage. Some places are not shown. Not for navigation.'},
 start:['east'],fixed:['east','mid','west'],orbit:{x:-150,z:-30,yaw:0,pitch:0,d:0,dPhone:0,look:0,lookPhone:0},
 places:[['east','東段','East',85],['mid','中段','Middle',152],['west','西段','West',222]].map(([id,zh,en,s])=>({id,zh,en,x:-.9794*s+1.715,z:-.2018*s-8.325,a:Math.atan2(-.2018,-.9794)})),
 walkEnds:[[-78.4,-16.1,10],[-220.4,-45.4,10]]
}
