import * as T from 'three'
import {ink,cream,metal,colors} from './batch.js'
import {stallEdge} from './route.js'

export function market({box,disc},road,plan,phone){
 const stalls=[]
 const head=new T.IcosahedronGeometry(.5)
 for(const side of [-1,1]){
   for(let s=road.start+1;s<384;s+=2){
     if(plan.gap(s,side,1))continue
     const wall=plan.frontage(s,side)
     const depth=Math.min(1.5,wall-stallEdge-1.2)
     if(depth<.85)continue
     const i=Math.floor(s/2)+(side===1?3:0)
     const kind=(i*7+Math.floor(i/11))%12
     const p=road.at(s,side*(stallEdge+depth/2))
     if(road.nearEnd(p,14))continue
     if(side===1)p.a+=Math.PI
     const open=i%5===0?9+i%3:15+i%7*.42
     const close=23+i%5*.56
     const key='stall'+stalls.length
     stalls.push({s,side,p,open,close,key,kind,depth,wall})
     const tint=[0xb63f36,0x2b568d,0x25745d,0xa63b39,0x346684][i%5]
     const b=(x,y,z,w,h,d,c,tilt=0)=>box(p,x,y,z*depth/1.5,w,h,d*depth/1.5,c,key,tilt)
     const small=(x,y,z,w,h,d,c,tilt=0)=>box(p,x,y,z*depth/1.5,w,h,d*depth/1.5,c,phone?key+'detail':key,tilt)
     const pan=(x,y,z,w,h,d,c)=>disc(p,x,y,z*depth/1.5,w,h,d*depth/1.5,c,key+'pan')
     if(i%4===0){
       pan(0,2.29,0,1.98,.09,1.5,tint)
       pan(0,2.39,0,1.38,.13,1.05,tint)
       pan(0,2.5,0,.61,.1,.48,tint)
       b(-.83,1.19,0,.055,2.38,.055,ink)
     }else{
       b(0,2.36,0,1.99,.09,1.48,tint,.08)
       b(0,2.25,.7,1.99,.17,.05,tint)
       for(let j=0;j<7;j++)small((j-3)*.28,2.16-.024*(j%2),.71,.27,.07,.04,j%3?tint:0x727c7b)
       for(const x of [-.9,.9])b(x,1.2,-.63,.04,2.4,.04,metal)
       for(let j=0;j<8;j++)small(-.87+j*.245,2.4,0,.042,.021,1.49,j%2?tint:0x848581,.08)
     }
     b(.25,2.21,.28,.048,.15,.048,ink)
     if(kind===11){
       b(0,.72,0,1.21,.06,.8,0xe4dfd3)
       for(const x of [-.48,.48]){
         b(x,.36,0,.06,.72,.49,metal)
         b(x*1.55,.42,.26,.4,.06,.41,tint)
         small(x*1.55,.2,.26,.31,.39,.31,tint)
       }
       b(0,.83,.19,.22,.17,.22,0x99bdb9)
     }else if(kind<5){
       b(0,.53,.33,1.83,.72,.73,metal)
       b(0,.94,.34,1.91,.07,.8,0xdcdcd3)
       for(const x of [-.69,.69]){
         small(x,.18,.6,.35,.35,.08,ink)
         small(x,.18,.65,.16,.15,.03,metal)
       }
       if(kind===0)box(p,.54,1.3,.39*depth/1.5,.75,.61,.49*depth/1.5,0x9cb6b5,key+'glass')
       food(kind,b,small,pan)
     }else{
       goods(kind,b,small,pan,i)
     }
     const face=(x,y,z,w,h,d,c)=>box(p,x,y,z*depth/1.5,w,h,d*depth/1.5,c,key+'face',0,head)
     const torso=(x,y,z,w,h,d,c)=>box(p,x,y,z*depth/1.5,w,h,d*depth/1.5,c,key+'torso')
     worker(torso,small,face,i,phone)
     if(i%7===0){
       small(-.79,.6,-.41,.05,1.2,.05,metal)
       small(-.79,1.29,-.41,.4,.4,.09,0x9fada9)
       small(-.79,1.29,-.35,.33,.06,.04,ink)
       small(-.79,1.29,-.35,.06,.33,.04,ink)
       small(-.79,.06,-.41,.39,.06,.27,ink)
     }
     if(i%4===1){
       small(.74,.41,.54,.37,.77,.06,ink)
       small(.74,.45,.58,.31,.54,.03,0xded3b6)
     }
     small(0,.04,-.5,1.66,.025,.032,ink)
     if(kind<5)small(.11,1.06,-.19,.22,.28,.13,0x774532)
     if(i%3===0){
       small(-.74,.25,-.32,.45,.49,.54,0xf0efdd)
       small(-.74,.53,-.32,.47,.07,.56,0xfdf9e5)
     }else if(i%4===1)small(.67,.22,-.4,.49,.44,.43,0xb38b59)
     else if(i%5===1)small(-.6,.22,-.46,.39,.42,.37,0x363938)
   }
 }
 return stalls
}
function food(kind,b,small,pan){
 if(kind===0||kind===4){
   pan(-.37,1.04,.31,.86,.12,.76,ink)
   pan(-.37,1.12,.31,.68,.045,.59,0xd7af68)
   if(kind===0){
     for(const x of [.19,.89])small(x,1.3,.64,.035,.62,.044,metal)
     small(.54,1.39,.64,.7,.038,.04,metal)
     for(let j=0;j<4;j++)small(.29+j*.15,1.48,.55,.13,.09,.14,j%2?0xe8dec9:0x8b9a47)
     small(.54,1.6,.4,.76,.04,.51,metal)
     for(let j=0;j<5;j++)small(.21+j*.15,1.11,.63,.11,.21,.13,colors[j])
     pan(.68,.45,-.29,.35,.81,.35,0x47907a)
     small(.68,.88,-.29,.15,.09,.14,ink)
     small(.33,1.44,.65,.22,.28,.09,cream)
     small(.33,1.6,.65,.07,.065,.06,0xd7dcd5)
     for(let j=0;j<6;j++)small(-.42,1.16,.12+j*.068,.38,.026,.026,0xffe2ab)
   }else small(-.6,1.19,.33,.47,.04,.08,0x77482b)
 }
 else if(kind===1){
   b(0,1.06,.3,1.62,.15,.66,ink)
   for(let j=0;j<11;j++){
     small(-.73+j*.14,1.17,.32,.035,.04,.81,cream)
     small(-.73+j*.14,1.21,.3,.1,.1,.43,0xb56e31)
   }
 }else if(kind===2){
   b(.57,1.22,.34,.29,.52,.31,0x9bc4bc)
   b(.57,1.49,.34,.32,.07,.32,ink)
   for(let j=0;j<5;j++)pan(-.71+j*.24,1.12,.42,.2,.31,.22,j%2?0x7d9f3c:0xf49a23)
 }else{
   b(0,1.05,.35,1.65,.14,.64,cream)
   for(let j=0;j<6;j++){
     small(-.62+j*.25,1.15,.47,.21,.1,.28,0xffc538)
     small(-.62+j*.25,1.15,.17,.22,.11,.22,0xf8f7e1)
   }
 }
}
function goods(kind,b,small,pan,i){
 if(kind===5||kind===6){
   b(0,1.94,.38,1.86,.05,.05,metal)
   for(let j=0;j<5;j++){
     const x=(j-2)*.36,c=colors[(i+j)%6]
     if(kind===5){
       b(x,1.49,.38,.29,.73,.09,c)
       small(x,1.71,.38,.36,.19,.1,c)
       small(x,1.57,.44,.13,.12,.02,cream)
       small(x,1.83,.44,.11,.06,.03,0x4b5154)
     }else{
       b(x,1.72,.38,.33,.39,.1,c)
       for(const k of [-1,1])small(x+k*.09,1.22,.38,.14,.64,.11,c)
       small(x,1.78,.45,.18,.12,.02,cream)
       small(x+.08,1.68,.45,.05,.12,.02,cream)
       small(x-.07,1.68,.45,.042,.1,.02,cream)
       small(x+.07,1.8,.46,.04,.04,.02,ink)
     }
   }
 }else{
   b(0,.74,.27,1.75,.09,.79,0xa89776)
   for(const x of [-.77,.77])b(x,.38,.25,.06,.75,.06,ink)
   if(kind===7){
     b(0,1.32,.28,1.12,1.06,.09,0xe4dccb)
     for(let j=0;j<5;j++)for(let k=-1;k<=1;k++){
       const x=k*.36,y=.96+j*.18
       small(x,y,.36,.3,.03,.025,ink)
       for(const t of [-1,1])small(x+t*.08,y-.04,.37,.12,.08,.025,0x313844)
     }
   }else if(kind===8){
     for(let j=0;j<3;j++){
       b(0,1+j*.23,.37,1.45,.07,.08,ink)
       for(let k=-6;k<=6;k++)small(k*.11,1+j*.23,.38,.067,.1,.12,colors[(k+6+j)%6])
     }
   }else if(kind===9){
     for(let j=-1;j<=1;j++){
       pan(j*.52,.8,.32,.49,.05,.48,colors[j+2])
       pan(j*.52,.91,.32,.33,.18,.32,colors[j+2])
     }
   }else for(let j=0;j<9;j++)small(-.69+j*.17,1,.33,.14,.39+.05*(j%3),.32,j%2?0xb49376:0xdccab3)
 }
}
function worker(b,small,face,i,phone){
 const skin=[0xc48c67,0x956348,0xd7a379][i%3]
 b(.03,1.16,-.38,.42,.56,.28,colors[(i+2)%6])
 face(.04,1.6,-.35,.205,.246,.21,skin)
 small(.04,1.45,-.37,.097,.11,.1,skin)
 small(.04,1.515,-.32,.136,.072,.143,skin)
 small(.04,1.586,-.241,.03,.05,.035,skin)
 small(.04,1.545,-.237,.061,.009,.01,0x784632)
 face(.04,1.69,-.38,.227,.111,.244,ink)
 small(.04,1.61,-.427,.17,.124,.09,ink)
 for(const x of [-.01,.09])small(x,1.6,-.239,.024,.021,.02,ink)
 for(const x of [-.15,.15]){
   small(x,.47,-.38,.14,.91,.16,0x3e454b)
   small(.04+x*.63,1.6,-.35,.03,.065,.046,skin)
   small(x,1.38,-.38,.127,.12,.24,colors[(i+2)%6],.23)
   small(x,1.21,-.15,.1,.12,.47,skin,.56)
   small(x,1.09,.1,.085,.071,.13,skin)
   small(x*.73,1.103,.112,.037,.045,.072,skin)
   if(!phone)for(let j=0;j<4;j++)small(x+(j-1.5)*.018,1.078,.176,.017,.04,.069,skin)
 }
}
