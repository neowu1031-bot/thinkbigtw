import {ink,cream,metal,colors} from './batch.js'
import {clear} from './route.js'
import {inRing} from '../../core/geo.js'
export function market({box,disc},road,data,phone){
 const stalls=[]
 for(const side of [-1,1]){
   for(let s=road.start+4;s<385;s+=5.5){
     const i=Math.floor(s/5.5)+(side===1?3:0)
     const kind=i%10
     const table=kind>=8
     const food=kind<5
     const p=road.at(s,side*(table?2.88:3.55))
     if(side===1)p.a+=Math.PI
     if(!clear(s,side,1.9)||data.buildings.some(b=>inRing(b.r,p.x,p.z)))continue
     if(road.idx.gates.some(({p:g})=>Math.hypot(p.x-(g[0]+g[2])/2,p.z-(g[1]+g[3])/2)<5))continue
     const open=table?17.4+i%4*.2:food?15.5+i%6*.45:9+i%3*.5
     const close=table?24+i%4*.32:food?24+i%6*.25:20+i%3
     const key='stall'+stalls.length
     stalls.push({s,side,p,open,close,key,kind,table})
     const b=(...args)=>box(p,...args,key)
     const tint=colors[i%6]
     if(!table&&food){
       b(0,.72,1.1,1.63,.07,.54,cream)
       for(const x of [-.7,.7])b(x,.36,1.1,.07,.72,.07,metal)
     }
     if(!food&&!table){
       b(0,1.62,1.14,1.9,.06,.06,metal)
       for(let j=0;j<(phone?3:5);j++)b((j-2)*.35,1.23,1.14,.33,.71,.1,colors[(j+i)%6])
     }
     if(table){
       b(0,.7,0,.85,.07,.9,cream)
       b(0,.33,0,.13,.66,.13,ink)
       for(const x of [-.76,.76]){
         disc(p,x*.26,.75,0,.29,.025,.29,0xfff9df,key)
         b(x*.28,.83,.28,.09,.19,.09,0x8cc9de)
         b(x,.39,0,.44,.07,.46,tint)
         b(x*1.3,.59,0,.07,.75,.46,tint)
         b(x,.18,0,.27,.36,.31,ink)
       }
       continue
     }
     b(0,2.37,0,2.16,.11,1.62,tint)
     b(0,2.28,.32,1.33,.05,.11,cream)
     if(!phone)for(let j=0;j<8;j++)b(-.97+j*.27,2.43,0,.03,.024,1.62,tint)
     b(0,2.24,.78,2.15,.19,.06,tint)
     for(const x of [-.91,.91])b(x,1.15,-.55,.05,2.3,.05,metal)
     if(food){
       b(0,.62,0,1.94,.66,1.06,metal)
       b(0,.62,.54,1.72,.43,.03,tint)
       b(0,.62,.56,1.33,.12,.018,cream)
       b(0,.97,0,2.04,.06,1.14,cream)
       for(const x of [-.71,.71]){
         b(x,.21,.51,.4,.42,.12,ink)
         b(x,.21,.58,.15,.15,.03,metal)
       }
       if(kind===0||kind===2){
         disc(p,-.35,1.06,0,.84,.12,.79,ink,key+'pan')
         disc(p,-.35,1.13,0,.66,.04,.61,0xe6b658,key+'pan')
       }
       foodCart(b,kind,phone,box,p)
     }else if(kind===7){
       b(0,.43,.14,.52,.11,.56,0x8c644b)
       b(0,1.86,-.37,1.86,.08,.06,metal)
       b(0,1.09,-.44,1.82,.052,.053,metal)
       b(0,.25,.14,.28,.41,.29,ink)
       b(0,.64,-.13,.5,.56,.1,0x8c644b)
       for(let j=0;j<(phone?5:9);j++)b(-.8+j*.2,1.46,-.4,.07,.77,.08,colors[j%6])
     }else{
       b(0,1.96,0,1.92,.06,.06,metal)
       for(let j=0;j<(phone?4:5);j++){
         const x=(j-2)*.37,c=colors[(i+j)%6]
         b(x,1.55,0,.33,.77,.12,c)
         if(kind===5){
           b(x,1.82,0,.42,.24,.16,c)
           b(x,1.59,.07,.16,.19,.02,cream)
         }
         else{
           for(const k of [-1,1])b(x+k*.09,1.03,0,.14,.52,.15,c)
           b(x,1.52,.08,.2,.14,.04,cream)
           b(x+.1,1.45,.08,.045,.15,.04,cream)
           b(x-.05,1.42,.08,.04,.12,.04,cream)
           b(x+.065,1.55,.105,.075,.086,.02,metal)
           b(x+.12,1.54,.12,.02,.02,.02,ink)
           b(x-.1,1.43,.08,.04,.1,.04,cream)
         }
       }
     }
   }
 }
 return stalls
}
function foodCart(b,kind,phone,box,p){
 const brown=0x71422c
 if(kind===0||kind===2){
   b(-.89,1.17,0,.39,.06,.09,brown)
   if(kind===0){
     b(0,1.59,-.44,1.13,.44,.04,0xfff8ed)
     box(p,0,1.59,-.418,.41,.41,1,0xffffff,'signBowl')
     for(let j=0;j<6;j++)b(-.35,1.17,-.21+j*.08,.4,.04,.04,cream)
   }
 }else if(kind===3){
   for(let j=0;j<4;j++)b(-.77+j*.31,1.18,0,.24,.36,.34,j%2?0x71a853:0xe7902e)
   b(.64,1.21,0,.33,.48,.3,metal)
   b(.64,1.48,0,.33,.05,.3,ink)
 }else{
   b(0,1.08,0,1.64,.15,.76,kind===1?ink:metal)
   for(let j=0;j<(phone?6:12);j++){
     const x=-.66+j*(phone?.25:.12)
     if(kind===1)b(x,1.18,.06,.04,.04,.85,cream)
     b(x,1.22,0,.1,.1,.36,kind===1?0xb56e31:brown)
     if(kind===4&&!phone)for(const z of [-.12,.12])b(x,1.27,z,.16,.04,.05,ink)
   }
 }
}
