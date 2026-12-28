 
import {CITY,KS} from './core/city.js';
const C=CITY.cab?.text||{zh:{},en:{}};
export const S={
zh:{title:CITY.title.zh,lead:CITY.lead.zh,area:CITY.area.zh,lang:'English',loading:'正在鋪路',start:'出發',next:'下一站',soon:'尚未開放',fast:'快轉到站',slow:'慢慢坐',ffNote:'快轉中：路線不變，乘車時間縮短',starting:'出發中',chg:'換地點',chgx:'收起',pick:'從哪裡開始',find:'找地點',
 on:C.zh.on||'騎車',off:C.zh.off||'走路',cabLeft:C.zh.left,cabStop:C.zh.stop,cabCome:C.zh.come,cabEnd:C.zh.end,cabFar:C.zh.far,cabHalt:C.zh.halt,cabNone:C.zh.none,view:'換視角',card:'明信片',menu:'選單',fwBack:'回到看煙火的位置',tomap:CITY.footOnly?'回到起點':'回到地圖',leave:'離開',pinIn:'這一站只能轉頭看，拖曳畫面或按方向鍵',pinFail:'附近的街景沒載完，請再按一次出發',pedal:'踩踏',snd:'聲音',close:'關閉',src:'資料說明',
 arrive:C.zh.arrive||'到了。走走看，想騎車按「騎車」',arriveW:'到了，隨意走走',keepL:'靠左騎',keepR:'靠右騎',wrong:'這條是單行道，方向反了',red:'剛剛是紅燈',edge:'地圖到這裡，請掉頭',lane:'巷弄與步道',m:'公尺',
 keys:CITY.view?'W／S 前後走，A／D 轉頭，Shift 跑步，C 明信片，V 換視角，H 收起說明':(C.zh.keys||(CITY.bike?'E 騎車或走路，':''))+'方向鍵或 WASD 移動，Shift 跑步，'+(CITY.market?'':'空白鍵煞車，')+(CITY.footOnly?'C 明信片，H 收起說明':'C 明信片，V 換視角，H 收起說明'),
 time:'自己調',day:'日間',dusk:'傍晚',night:'夜晚',wet:'下雨',cloudy:'多雲',now:'當地現在',back:'回到現在',clk:'當地時間',sync:'跟著當地時間',obs:'{h} 觀測，非預報',wxn:'{c}天氣 {s}',wxo:'觀測時間 {h}（當地）',
 cardT:'旅行明信片',share:'存圖分享',again:'再逛一下',site:'看 Think BIG 做了什麼',hello:'在{city}散步',alt:'{place}，{time}，{wx}'},
en:{title:CITY.title.en,lead:CITY.lead.en,area:CITY.area.en,lang:'中文',loading:'Laying the streets',start:'Explore',next:'Next stop',soon:'Not open yet',fast:'Skip ahead to the stop',slow:'Take it slow',ffNote:'Fast-forwarding the same route, with a shorter ride time',starting:'On the way',chg:'Change place',chgx:'Close list',pick:'Where do you start?',find:'Find a place',
 on:C.en.on||'Ride',off:C.en.off||'Walk',cabLeft:C.en.left,cabStop:C.en.stop,cabCome:C.en.come,cabEnd:C.en.end,cabFar:C.en.far,cabHalt:C.en.halt,cabNone:C.en.none,view:'Change view',card:'Postcard',menu:'Menu',fwBack:'Back to the fireworks view',tomap:CITY.footOnly?'Back to start':'Back to map',leave:'Leave',pinIn:'Look around from this spot. Drag, or use the arrow keys',pinFail:'This view did not finish loading. Please try again',pedal:'Pedal',snd:'Sound',close:'Close',src:'About the data',
 arrive:C.en.arrive||'You are here. Walk around, or tap Ride for the bike.',arriveW:'You are here. Have a wander.',keepL:'Keep left',keepR:'Keep right',wrong:'One-way street, wrong direction',red:'That light was red',edge:'The map ends here. Please turn around.',lane:'Lanes and paths',m:'m',
 keys:CITY.view?'W/S to walk, A/D to turn, Shift to run, C for postcard, V for view, H to hide this':(C.en.keys||(CITY.bike?'E to ride or walk, ':''))+'arrows or WASD to move, Shift to run, '+(CITY.market?'':'Space to brake, ')+(CITY.footOnly?'C for postcard, H to hide this':'C for postcard, V for view, H to hide this'),
 time:'Set it yourself',day:'Day',dusk:'Dusk',night:'Night',wet:'Rain',cloudy:'Cloudy',now:'Local time now',back:'Back to now',clk:'Local time',sync:'Use local time',obs:'Observed at {h}. Not a forecast.',wxn:'{c} weather: {s}',wxo:'Observed at {h} local time',
 cardT:'Travel postcard',share:'Save and share',again:'Keep exploring',site:'See what Think BIG makes',hello:'A walk in {city}',alt:'{place}, {time}, {wx}'}};
 
export const WX={clear:['晴','Clear'],partly:['晴時多雲','Partly cloudy'],cloudy:['多雲','Cloudy'],overcast:['陰','Overcast'],haze:['霾','Haze'],mist:['薄霧','Mist'],fog:['霧','Fog'],drizzle:['毛毛雨','Drizzle'],rain:['雨','Rain'],showers:['陣雨','Showers'],heavy:['大雨','Heavy rain'],storm:['雷雨','Thunderstorm']};
