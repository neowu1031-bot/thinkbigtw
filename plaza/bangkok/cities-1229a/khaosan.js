import B from './bangkok.js'
import chitlom from './chitlom.js'
const name={zh:'考山路',en:'Khao San Road'}
const about={}
for(const lang of ['zh','en']){
 const rows=chitlom.about[lang]
 const en=lang==='en'
 about[lang]=[
   rows[0],['p',en?'A short stretch of Khao San Road, Bangkok, from the middle to the east end. Explore it on foot. Not affiliated with any organisation or shop.':'曼谷考山路中段到東段的一小段路，可以走路逛。沒有跟任何單位或店家合作。'],
   ...rows.slice(2,5),
   ['l',en?'The streetscape is simplified. Out of respect, some places are not included in this map.':'街景經過簡化。出於尊重，有些地方沒有放進這張地圖。'],
   ['l',en?'This map focuses on the street and its food. Alcohol, cannabis shops and nightclubs are not shown, and some storefronts have been replaced with generic ones.':'這張地圖以街道和小吃為主，沒有呈現酒類、大麻店和夜店，部分店面改成一般店面。'],
   ['l',en?'Stall types, positions and closing times are illustrative and may differ from what is there today.':'攤位的種類、位置和收攤時間是示意，與現況可能不同。'],
   ['l',en?'Street voices are older, openly licensed recordings, not live sound.':'街頭人聲是公開授權的舊錄音，不是現在的聲音。'],
   ...rows.slice(-4)
 ]
}
export default { ...B,edge:null,market:true,promo:false,shops:{file:'',off:[]},id:'khaosan',name,title:name,about,signs:{font:chitlom.signs.font,words:[[0,0,"",""]]},cab:null,bike:false,dests:[],thaiSigns:false,
 pageTitle:{zh:'Think BIG CITY TOUR 曼谷｜考山路互動街景',en:'Think BIG CITY TOUR Bangkok | Khao San Road Interactive Streetscape'},
 description:{zh:'跟著曼谷的時間和日照，走一段考山路。3D 示意街景，非現場畫面。',en:"Walk a stretch of Khao San Road, in step with Bangkok's time and daylight. An illustrative 3D streetscape, not live footage."},
 lead:{zh:'曼谷互動街景。跟著當地的時間和日照，走一段考山路。',en:"An interactive streetscape. Walk a stretch of Khao San Road, in step with Bangkok's time and daylight."},
 area:{zh:'時間和日照跟著曼谷更新。人潮、攤位和燈光依時段示意，不是即時狀況。店家和招牌是示意，不是現場畫面，部分地方未呈現，請勿用來導航。',en:'Time and daylight follow Bangkok. Crowds, stalls and lights are simulated by time of day, not live conditions. Shops and signs are illustrative, not live footage. Some places are not shown. Not for navigation.'},
 start:['east'],fixed:['east','mid','west'],orbit:{x:25,z:6,yaw:.45,pitch:.7,d:275,dPhone:370,look:4,lookPhone:4},
 places:[
   {id:'east',zh:'東段',en:'East',x:102.14,z:44.27,a:Math.PI+.456},
   {id:'mid',zh:'中段',en:'Middle',x:25.83,z:6.84,a:Math.PI+.454},
   {id:'west',zh:'西段',en:'West',x:-81.93,z:-45.97,a:.457}
 ],
 walkEnds:[[-108.8,-59.2,9],[165.4,74.1,9],[161.32,46.76,9],[153.99,96.22,9]]
}
