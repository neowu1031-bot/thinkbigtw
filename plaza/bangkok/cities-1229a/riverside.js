import B from './bangkok.js'
const station={
// 五點是推估（主辦單位沒有公布）。multi:false＝回到 lat、lon 那一點
fire:{lat:13.72740,lon:100.51257,along:342,spread:[6,4],up:[49,82],low:[32,44],size:.5,multi:true,points:[
 {lat:13.72114,lon:100.51238,size:.65},{lat:13.72428,lon:100.51268,size:.55,up:[58,95]},{lat:13.72740,lon:100.51257,size:.46,up:[44,66]},
 {lat:13.72963,lon:100.51188,size:.29,up:[29,41]},{lat:13.73344,lon:100.51081,size:.52,up:[52,72]}]},
name:{zh:'昭披耶河畔',en:'Chao Phraya Riverside'},sub:{zh:'ICONSIAM 對岸',en:'Across the river from ICONSIAM'},
sky:{night:{top:0x060b19,mid:0x0b1730,hor:0x203352,glow:0x203453,cs:0x111c32,cl:0x2e405b,fog:0x182538,sunFog:0x182538},dusk:{top:0x58698a,mid:0xe49786,hor:0xffbd83,cl:0xffb88c}},
view:{horizontal:92,shift:.58,min:180,max:300,zoom:false,rise:false}, // 鏡頭中心方位角（度）。網址參數、自由鏡頭、換視角都要受它管
card:{dir:210}, // 明信片固定構圖：河面、商場、兩座高塔、整排天際線；不放商場名
boats:{off:-4500}, // 12/31 22:45 起河上沒有交通船和遊船，到煙火結束；施放船只畫素面平台。用 countdown.js 的 rel() 算秒數，不寫日期
}
const river= {...B,...station,id:'riverside',
  description:{zh:'跟著曼谷的時間和日照，沿昭披耶河畔走走，從對岸看 ICONSIAM 一帶的河景。3D 示意畫面，非現場畫面。',en:"Walk along the Chao Phraya across from ICONSIAM, in step with Bangkok’s time and daylight. An illustrative 3D view, not live footage."},
  menuName:{zh:'昭披耶河畔｜ICONSIAM 對岸',en:'Chao Phraya Riverside | Across from ICONSIAM'},
  pageTitle:{zh:'Think BIG CITY TOUR 曼谷｜昭披耶河畔｜ICONSIAM 對岸',en:'Think BIG CITY TOUR Bangkok | Chao Phraya Riverside across from ICONSIAM'},cab:null,signs:{font:'fonts/ride-tc-1229a.woff',words:[[0,0,'','']]},lat:13.73009,lon:100.51298,
 title:station.name,lead:{zh:'沿河走走，拖曳畫面左右轉頭。',en:'Walk along the river and drag to look around.'},
 area:{zh:'時間和日照跟著曼谷更新。船、燈光和天際線是示意，不是現場畫面，部分地方未呈現，請勿用來導航。',en:'Time and daylight follow Bangkok. Boats, lights and the skyline are illustrative, not live footage. Some places are not shown. Not for navigation.'},
 about:{
  "zh": [
    [
      "p",
      "煙火的位置、數量和時間是我們推估的，不是主辦單位公布的安排。"
    ],
    [
      "p",
      "從對岸的河邊步道，看 ICONSIAM 一帶的河岸夜景。"
    ],
    [
      "p",
      "Think BIG 與 ICONSIAM、泰國觀光局及跨年活動主辦單位沒有合作關係。"
    ],
    [
      "p",
      "ICONSIAM 建築設計：Urban Architects。"
    ]
  ],
  "en": [
    [
      "p",
      "The position, number and timing of the fireworks are our own estimates, not the organisers' published plan."
    ],
    [
      "p",
      "A riverside view across to the ICONSIAM area."
    ],
    [
      "p",
      "Think BIG is not affiliated with ICONSIAM, the Tourism Authority of Thailand or the organisers of any New Year event."
    ],
    [
      "p",
      "ICONSIAM building design: Urban Architects."
    ]
  ]
},
 orbit:{x:0,z:0,yaw:0,pitch:0,d:1,dPhone:1},start:['river'],fixed:['river'],shutStart:'river',
 places:[{id:'river',...station.name,x:0,z:0,a:120*Math.PI/180}]}

import chitlom from './chitlom.js'
for(const lang of ['zh','en']){
 const zh=lang==='zh', common=chitlom.about[lang]
 river.about[lang]=[
  common[0],['p',zh?'曼谷昭披耶河畔的互動 3D 景觀。沿河走走，看看對岸的夜景。':'An interactive 3D view of Bangkok’s Chao Phraya riverside. Walk along the river and look across at the skyline.'],
  ...common.slice(2,5),
  ['l',river.area[lang]],
  ['l',zh?'船隻動態和跨年煙火是模擬，樓高和外觀是推估。':'Boat movements and New Year fireworks are simulated. Building heights and facades are estimates.'],
  ...river.about[lang],
  ...common.slice(-4),
  ['p',zh?'three.js 採 MIT 授權。河水聲、遠處城市聲、腳步聲及煙火音效由程式合成。':'three.js is licensed under MIT. River, distant city, footstep and firework sounds are synthesized.']
 ]
}
export default river
