import {clear} from './route.js'
import {words,lettering} from './art.js'
import {rgb,inRing} from '../../core/geo.js'
import {ink,cream,metal,offset} from './batch.js'

function floors(b,data,road,width){
 if(b.lv||b.h)return Math.min(6,Number(b.lv)||Math.round(b.h/3.35))
 const side=road.locate(b.r[0]).side
 const neighbors=data.buildings.filter(o=>o.lv&&road.locate(o.r[0]).side===side)
   .sort((a,c)=>Math.abs(a.s-b.s)-Math.abs(c.s-b.s)).slice(0,3)
 const mean=neighbors.reduce((sum,o)=>sum+Number(o.lv),0)/neighbors.length
 return Math.max(3,Math.min(6,Math.round(mean+Math.min(1.5,(width-5)/7))))
}
export function buildings({box,faces,boards:atlasBoards},data,road,walls,phone){
 const boards=[],wood=[]
 const paints=['#e6dfcf','#b6babc','#e3cf97','#d2ccc0','#aac6d0','#ba8170','#d7d8d4']
 const order=data.buildings.slice().sort((a,b)=>a.s-b.s)
 order.forEach((b,i)=>{
   const r=b.r,side=road.locate(r[0]).side
   const plain=side===1&&b.s>=345&&b.s<=368
   const timber=side===1&&b.s>=178&&b.s<=263&&Number(b.lv)===2
   const width=Math.max(...r.map(p=>road.locate(p).s))-Math.min(...r.map(p=>road.locate(p).s))
   const levels=floors(b,data,road,width)
   const h=timber?6.7:plain?Number(b.h)||3.35*Math.max(2,Math.min(5,Number(b.lv)||2+data.buildings.indexOf(b)%4)):Number(b.h)||levels*3.35
   const paint=rgb(timber?'#ede3c7':plain?['#dbbc96','#c4b8aa','#c8d2c2','#e0d9c5','#b9917b','#acaeac'][data.buildings.indexOf(b)%6]:paints[i%7])
   faces.poly([r],h,paint)
   for(let j=1;j<r.length;j++){
     const u=r[j-1],v=r[j],len=Math.hypot(v[0]-u[0],v[1]-u[1])
     walls.add(u,v,'wall')
     const openings=[]
     const wall=(a,b,y=0)=>{
       const point=t=>u.map((v0,i)=>v0+(v[i]-v0)*t/len)
       if(b>a)faces.wall(point(a),point(b),y,h,a,b,y,h,paint)
     }
     const p={x:(u[0]+v[0])/2,z:(u[1]+v[1])/2,a:Math.atan2(v[1]-u[1],v[0]-u[0])}
     const loc=road.locate([p.x,p.z])
     if(len<1.6||loc.dist>13){wall(0,len);continue}
     const front=offset(p,0,.25)
     if(inRing(r,front.x,front.z))p.a+=Math.PI
     const out=offset(p,0,1)
     if(road.locate([out.x,out.z]).dist>=loc.dist){wall(0,len);continue}
     const count=timber&&b.s===238?2:Math.ceil(len/5.4)
     const w=len/count
     for(let k=0;k<count;k++){
       const q=offset(p,(k+.5)*w-len/2,0),l=road.locate([q.x,q.z])
       const n=i+k
       if(plain||l.side===1&&l.s>=345&&l.s<=368){
         for(let y=4.85;y<h-.9;y+=3.35){
           box(q,0,y,.03,w*.72,1.65,.08,0x374951)
           box(q,0,y-.87,.11,w*.8,.1,.23,metal)
           if(!phone)box(q,0,y,.09,.08,1.66,.07,metal)
         }
         continue
       }
       if(timber){
         if(l.dist>9)continue
         if(wood.length%3===0)openings.push([k*w+.1,(k+1)*w-.1])
         wood.push({q,w,s:l.s,...wooden(box,q,w,n,wood.length)})
       }else concrete(box,q,w,i,h,l.dist,clear(l.s,l.side,w/2+1))
       if(l.dist<11&&Math.abs(Math.sin(q.a-road.at(l.s).a))<.55)
         boards.push({q,w,n,h,s:l.s,wood:timber})
     }
     let cursor=0
     for(const [a,b] of openings){
       wall(cursor,a)
       wall(a,b,2.7)
       cursor=b
     }
     wall(cursor,len)
   }
 })
 return {wood,boards,signs:signs(box,boards,road,atlasBoards)}
}

function wooden(box,q,w,n,index){
 const green=0x194c39,light=0x99b899
 const b=(...a)=>box(q,...a)
 const trim=(...a)=>b(...a,'detail')
 const leaves=4+index%3,panels=3+index%2,open=index%3===0
 const span=(w-.22)/leaves
 b(0,1.38,open?-1.94:-.87,w-.12,2.74,.12,0x202d28)
 for(const side of [-1,1])b(side*(w-.1)/2,1.38,.02,.11,2.76,.29,green)
 b(0,2.74,.02,w,.13,.29,green)
 if(open){
   b(0,.045,-.95,w-.12,.09,1.9,0x342b26)
   for(const side of [-1,1])b(side*(w/2-.09),1.38,-.95,.1,2.7,1.9,0x483729)
   b(0,2.62,-.84,.44,.11,.4,0xffcf83,'lightShop')
   b(0,2.71,-.95,w-.12,.08,1.9,0x46392c)
   for(let j=0;j<3;j++){
     const y=.52+j*.72
     b(0,y,-1.61,w*.74,.08,.53,0x805e43)
     for(let i=0;i<5;i++)b((i-2)*w*.15,y+.225,-1.58,w*.114,.34,.29,[0xdaa468,0x719389,0xd6c8ae,0xb27054][(i+j)%4],'lightShop')
   }
 }
 for(let i=0;i<leaves;i++){
   const x=(i-(leaves-1)/2)*span
   if(open&&i>0&&i<leaves-1){
     const side=i<leaves/2?-1:1
     const fold=side<0?i:leaves-1-i
     b(side*(w/2-.13-fold*.1),1.38,-.18, .083,2.6,span*.77,green)
     continue
   }
   const width=open?span*.58:span
   const cx=open?Math.sign(x)*(w/2-.11-width/2):x
   b(cx,1.38,.09,width-.018,2.6,.14,green)
   trim(cx,.18,.18,width-.04,.22,.05,0x273934)
   const step=2.32/panels
   for(let j=0;j<panels;j++){
     const y=.31+step*(j+.5)
     trim(cx,y,.17,width-.105,step-.075,.03,light)
     trim(cx,y,.19,width-.17,step-.14,.025,0x376b53)
   }
   if(i===0||i===leaves-1||Math.abs(x)<span){
     const handle=cx-Math.sign(x)*width*.33
     trim(handle,1.13,.235,.043,.25,.075,metal)
     for(const y of [1.035,1.225])trim(handle,y,.205,.046,.04,.075,metal)
   }
 }
 b(0,3.19,.08,w-.09,.47,.12,green)
 for(let j=0;j<19;j++)trim((j-9)*w/20,3.19,.15,.073,.32,.032,0x102a23)
 for(let j=0;j<16;j++)trim(0,3.52+j*.19,.018,w,.02,.025,0xb8ae94)
 for(const x of [-.235,.235]){
   b(x*w,4.97,.08,w*.39,1.91,.12,green)
   b(x*w,4.03,.18,w*.43,.1,.32,green)
   trim(x*w,4.95,.15,.06,1.79,.04,0x102b23)
   for(let j=0;j<14;j++)trim(x*w,4.22+j*.11,.17,w*.35,.046,.04,0x49735a)
 }
 b(0,6.45,-1.13,w+.05,.16,3.37,0x544f48,'fixed',-.36)
 b(0,5.91,.37,w+.04,.17,.27,0x554e44)
 b(0,5.8,.47,w+.04,.11,.12,0x232528)
 if(n%3===0)b(-w*.47,3,.11,.09,5.82,.09,ink)
 canopy(box,q,w,n%3?0x26678e:0x237977)
 return {leaves,panels,open}
}
function canopy(box,q,w,tint){
 box(q,0,2.93,.81,w,.08,1.71,tint,'fixed',.27)
 box(q,0,2.59,1.62,w,.24,.05,tint)
 for(const x of [-w*.44,w*.44]){
   box(q,x,2.43,.79,.055,.055,1.77,metal,'detail',-.49)
   box(q,x,2.26,.06,.08,.43,.09,metal,'detail')
 }
 for(let x=-w/2+.15;x<w/2;x+=.32)
   box(q,x,2.98,.81,.033,.023,1.7,0x71929a,'detail',.27)
}
function concrete(box,q,w,n,h,dist,room){
 const b=(...a)=>box(q,...a)
 const frame=n%2?0xe1e1d9:0x4d5554
 const glass=[0x29414b,0x4a6165,0x303e46][n%3]
 const balcony=n%3!==0
 const tiles=n%2===0
 if(tiles)for(let y=3.55;y<h;y+=.34)b(0,y,.022,w,.018,.02,0x938f88,'detail')
 b(0,1.52,.04,w*.91,3,.08,glass)
 if(tiles)for(let x=-w*.46;x<w*.5;x+=.36)b(x,(h+3.4)/2,.024,.014,h-3.4,.015,0x958d83,'detail')
 for(let j=0;j<5;j++)b(0,2.02+j*.19,.23,w*.9,.018,.025,0x777d7e,'detail')
 b(0,2.9,.18,w,.17,.37,frame)
 for(const x of [-.46,.46])b(x*w,1.53,.22,.16,3.04,.45,frame)
 b(0,2.33,.18,w*.9,1.16,.07,0x959993,'day')
 b(0,1.5,.18,w*.9,2.9,.07,0x939592,'closed')
 for(let j=0;j<4;j++)b((j-1.5)*w*.23,1.49,.11,.055,2.86,.07,metal,'detail')
 b(0,1.4,.095,w*.73,.09,.03,0xeac49b,'lightShop')
 if(n%3===2){
   b(-w*.25,1.11,.13,w*.31,2.18,.06,0x1e343a)
   b(-w*.15,1.11,.18,.04,.39,.06,metal)
 }
 if(n%4===0&&dist>7&&room){
   b(w*.29,.42,.43,.59,.19,.68,0x916d52,'day')
   b(w*.29,.74,.16,.59,.74,.15,0x916d52,'day',-.28)
 }
 if(dist>7.3&&n%3===0)for(const x of [-.46,.46])b(x*w,1.53,.58,.18,3.04,1.1,frame)
 if(n%4===1)canopy(box,q,w,0x986250)
 for(let y=4.85;y<h-.9;y+=3.35){
   const span=w*(.54+.1*(n%3))
   b(0,y,.05,span,1.46+.21*(n%2),.09,glass)
   b(0,y-.89,.15,span+.16,.13,.32,frame)
   for(let j=1;j<=2+n%3;j++)b((j/(3+n%3)-.5)*span,y,.11,.05,1.52,.05,frame,'detail')
   if(balcony&&(n%2||y<6)){
     b(0,y-1.23,.51,w,.18,1.04,frame)
     b(0,y-.37,1.01,w,.055,.06,ink)
     for(let x=-w*.46;x<w*.5;x+=.29)b(x,y-.79,1.01,.034,.82,.04,ink,'detail')
   }else{
     for(let j=-2;j<=2;j++)b(j*span/5,y,.17,.027,1.5,.02,metal,'detail')
   }
   if(n%3===1||y<6){
     b(w*.37,y-.77,.32,.73,.54,.58,0xdcded6)
     b(w*.37,y-.77,.63,.46,.41,.04,ink,'detail')
     for(let j=-2;j<=2;j++)b(w*.37,y-.77+j*.08,.66,.43,.024,.025,metal,'detail')
   }
 }
 b(-w*.47,h/2,.16,.09,h,.1,0x777b77)
 if(n%4===0)b(0,h+.68,-.87,w*.78,1.36,1.65,0x818f91)
 if(n%5===0){
   b(w*.31,h+.66,-.64,.86,1.32,.86,0x647a80)
   b(w*.31,h+1.35,-.64,.95,.12,.94,0x859ba0)
   for(let j=0;j<5;j++)b(w*.31,h+.18+j*.24,-.64,.89,.038,.89,metal,'detail')
 }
}
function signs(box,boards,road,atlasBoards){
 const signs=[],used=words.map(()=>[])
 const context=document.createElement('canvas').getContext('2d')
 const layouts=words.map(word=>lettering(context,word))
 const candidates=[]
 for(const {q,w,n,h,s,wood} of boards){
   const count=wood||h<4?2:2+Math.min(3,Math.floor(w/1.8))
   for(let j=0;j<count;j++){
     const x=j===0?(wood?-w*.24:0):(j%2?1:-1)*w*(.31+.04*(n%3))
     const z=j===0?.36:.6+(n*7+j*3)%20*.1
     const y=h<4?2.99+j*.35:wood?3.78+j*.12:3.43+j*1.14+n%4*.27
     const height=h<4?.61:j===0?.55+n%4*.14:Math.min(h-y,1.06+(n+j)%4*.43)
     if(height<.52)continue
     const p=offset(q,x,j===0?z:z/2)
     const location=road.locate([p.x,p.z])
     candidates.push({q,x,z,y,w,height,n,j,wood,s:location.s,p})
   }
 }
 // Give each frontage a first panel before filling the higher tiers.
 candidates.sort((a,b)=>Number(a.j>1)-Number(b.j>1)||a.s-b.s)
 for(const {q,x,z,y,w,height:originalHeight,n,j,s,p,wood} of candidates){
   let index=(n*7+j*13)%words.length
   let position=p,along=s,dx=x
   const conflict=slot=>used[slot].some(o=>Math.abs(along-o.s)<25||Math.hypot(position.x-o.p.x,position.z-o.p.z)<25)
   for(let k=0;k<words.length&&conflict(index);k++)index=(index+1)%words.length
   if(conflict(index)&&j===1){
     for(const shift of [-.31,-.46,.46,0]){
       dx=w*shift
       position=offset(q,dx,z/2)
       along=road.locate([position.x,position.z]).s
       for(let k=0;k<words.length&&conflict(index);k++)index=(index+1)%words.length
       if(!conflict(index))break
     }
   }
   const arrow=conflict(index)
   if(arrow&&j>1)continue
   if(!arrow)used[index].push({s:along,p:position})
   const tile=arrow?63:index+((n+j)%2?29:0)
   const label=arrow?null:words[index]
   const size=wood?1.52:2.32
   const layout=arrow?null:layouts[index]
   const ratio=layout?Math.min(3.9,.77/layout.inkHeight):2.4
   const heightLimit=Math.min(originalHeight,wood?.63:1.38)
   const width=Math.min(size,j===0?w*.65:z,heightLimit*ratio)
   const height=width/ratio
   const slot=atlasBoards.length
   const depth=(n+j)%4===0?.055:.15
   const sign={x:dx,y,z,depth,s:along,label,tile,p:position,width,height,q,j,wood,layout}
   signs.push(sign)
   atlasBoards.push(sign)
   if(j===0){
     for(const k of [-1,1])box(q,x+k*width*.39,y,.17,.07,.07,.34,metal,'detail')
     box(q,x,y,z,width+.06,height+.06,depth,ink)
     box(q,x,y,z+depth/2+.01,width,height,1,0xffffff,'sign'+slot)
     if(n%13===0)box(q,0,y+height*.49,z+depth/2+.024,width*.63,.026,.027,0xffc586,'lightShop')
   }else{
     box(q,dx,y,width/2+(wood?.36:0),depth,height+.05,width,ink)
     for(const k of [-1,1]){
       box(q,dx,y+k*height*.45,width/2+(wood?.36:0),.045,.046,width,metal,'detail')
       const blade=offset(q,dx+k*(depth/2+.01),wood?.36:0)
       blade.a-=k*Math.PI/2
       box(blade,-k*width/2,y,0,width,height,1,0xffffff,'sign'+slot)
     }
   }
 }
 return signs.sort((a,b)=>a.s-b.s)
}
