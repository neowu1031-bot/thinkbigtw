import {palette} from './art.js'
import {rgb,inRing} from '../../core/geo.js'
import {ink,cream,metal,colors,offset} from './batch.js'
import {clear} from './route.js'

export function buildings({box,faces},data,road,walls,phone){
 const boards=[]
 data.buildings.forEach((b,i)=>{
   const h=Number(b.h)||3.35*Math.max(2,Math.min(5,Number(b.lv)||2+i%4))
   const paint=rgb(['#dbbc96','#c4b8aa','#c8d2c2','#e0d9c5','#b9917b','#acaeac'][i%6])
   const r=b.r
   const side=road.locate(r[0]).side
   const plain=side===1&&b.s>=345&&b.s<=368
   faces.poly([r],h,paint)
   for(let j=1;j<r.length;j++){
     const u=r[j-1],v=r[j],len=Math.hypot(v[0]-u[0],v[1]-u[1])
     walls.add(u,v,'wall')
     faces.wall(u,v,0,h,0,len,0,h,paint)
     const p={x:(u[0]+v[0])/2,z:(u[1]+v[1])/2,a:Math.atan2(v[1]-u[1],v[0]-u[0])}
     const loc=road.locate([p.x,p.z])
     if(len<1.6||loc.dist>13)continue
     const front=offset(p,0,.25)
     if(inRing(r,front.x,front.z))p.a+=Math.PI
     const out=offset(p,0,1)
     if(road.locate([out.x,out.z]).dist>=loc.dist)continue
     const w=len/Math.ceil(len/4.7)
     for(let x=-len/2+w/2;x<len/2;x+=w){
       const q=offset(p,x,0),l=road.locate([q.x,q.z])
       const bare=plain||l.side===1&&l.s>=345&&l.s<=368
       const n=Math.floor(l.s*3)+i
       const tint=colors[n%6],glass=n%2?0x374951:0x424d54
       for(let y=4.85;y<h-.9;y+=3.35){
         box(q,0,y,.03,w*.72,1.65,.08,glass)
         box(q,0,y-.87,.11,w*.8,.1,.23,metal)
         if(!phone)box(q,0,y,.09,.08,1.66,.07,metal)
       }
       if(bare)continue
       box(q,0,1.5,.05,w*.92,2.9,.12,0x99664a,'lightShop')
       for(let i=0;i<3;i++){
         box(q,0,.5+i*.68,.12,w*.88,.07,.04,ink)
         for(let j=-2;j<=2;j++)box(q,j*w*.16,.72+i*.68,.115,w*.11,.32,.03,colors[(n+i+j+2)%6])
       }
       box(q,-w*.22,.78,.14,.48,1.42,.03,ink)
       box(q,-w*.22,1.65,.14,.29,.31,.03,ink)
       box(q,0,1.5,.15,w*.92,2.9,.07,0x908b83,'closed')
       if(!phone)for(let y=.18;y<2.9;y+=.16)box(q,0,y,.19,w*.91,.028,.02,metal,'closed')
       box(q,0,1.3,.14,.07,2.5,.1,metal)
       box(q,0,.66,.16,w*.78,.06,.1,metal)
       box(q,0,2.65,.14,w*.88,.13,.12,cream,'lightShop')
       if(n%4===0){
         box(q,0,3.33,.67,w, .18,1.35,0xc5bcae)
         box(q,0,3.85,1.31,w,.07,.08,ink)
         for(let a=-w*.4;a<w*.5;a+=.55)box(q,a,3.6,1.31,.05,.5,.05,ink)
       }
       if(n%3===0){
         box(q,w*.33,4.15,.27,.78,.59,.49,metal)
         box(q,w*.33,4.15,.53,.49,.45,.04,ink)
         if(!phone)for(let j=-2;j<=2;j++)box(q,w*.33,4.15+j*.08,.56,.48,.02,.02,metal)
       }
       if(loc.dist<10)awning(box,q,w,tint,phone)
       boards.push({q,w,n,h})
       if(clear(l.s,l.side,w/2+1)&&l.dist>6.6)shop(box,q,w,n)
     }
   }
 })
 const all=[]
 const collect=(p,x,y,z,w,h)=>{
   const pos=offset(p,x,z)
   const {s,side}=road.locate([Math.fround(pos.x),Math.fround(pos.z)])
   const end=road.at(s)
   const along=s+(pos.x-end.x)*Math.cos(end.a)+(pos.z-end.z)*Math.sin(end.a)
   all.push({s:along,side,p,x,y,z,w,h})
 }
 for(const {q,w,n,h} of boards)
   signs(box,collect,q,w,n,h)
 for(const side of [-1,1]){
   let index=0
   const signsOnSide=all.filter(b=>b.side===side)
   for(const {p,x,y,z,w,h} of signsOnSide.sort((a,b)=>a.s-b.s)){
     const j=index++%12
     box(p,x,y,z,w,h,1,palette[j%3===0?j/3:j%6],'sign'+j)
   }
 }
}
function awning(box,q,w,tint,phone){
 box(q,0,2.86,.9,w,.09,1.87,tint,'fixed',.25)
 box(q,0,2.52,1.8,w,.22,.05,tint)
 if(!phone)for(let x=-w/2+.16;x<w/2;x+=.32)
   box(q,x,2.91,.9,.032,.025,1.87,tint,'fixed',.25)
}
function signs(box,sign,q,w,n,h){
 const y=3.6+n%5*.27
 const span=w*(.55+n%5*.1),band=.58+n%4*.19
 box(q,0,y,.32,span+.06,band+.06,.36,ink)
 sign(q,0,y,.52,span,band)
 const x=(n%2?1:-1)*w*.38,reach=1+n%6*.3,z=reach/2
 const other=-x*.8
 box(q,other,4.3+n%4*.63,.65,.17,1.36+n%3*.52,1.3,ink)
 const side=offset(q,other,0)
 side.a+=Math.PI/2
 sign(side,.65,4.3+n%4*.63,.095,1.28,1.36+n%3*.52)
 const height=Math.min(h-3.1,2.6+n%5*.52)
 const center=3.05+height/2
 box(q,x,center,z,.21,height,reach,ink)
 const blade=offset(q,x,0)
 blade.a+=Math.PI/2
 for(const k of [-1,1])sign(blade,z,center,k*.12,reach-.09,height-.11)
 if(n%3===1)sign(q,0,5.9,.91,w*.69,.89)
}
function shop(box,q,w,n){
 if(n%5===0){
   for(let x=-w*.3;x<w*.4;x+=.92){
     box(q,x,.37,.81,.62,.2,1.21,0x684332,'day')
     box(q,x,.78,.38,.62,1,.19,0x684332,'day',-.4)
     box(q,x,.15,.8,.53,.3,.84,ink,'day')
   }
 }else if(n%4===0||n%4===1){
   const travel=n%4===0
   box(q,0,.54,.43,w*.75,1,.55,travel?0x386d99:0x2e8276,'day')
   box(q,0,1.55,.21,w*.65,.81,.08,ink,'day')
   for(let j=0;j<4;j++)box(q,0,1.28+j*.17,.27,w*.51,.06,.05,cream,'day')
   if(!travel){
     for(const x of [-.46,.46]){
       box(q,x,2.14,.24,.61,.07,.08,cream,'day')
       box(q,x+Math.sign(x)*.3,2.14,.24,.12,.21,.08,cream,'day')
     }
   }
   if(travel){
     box(q,0,2.15,.24,.66,.09,.08,cream,'day')
     box(q,0,2.15,.25,.13,.09,.48,cream,'day')
   }
 }
}
