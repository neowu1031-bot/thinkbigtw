import * as T from 'three'
import {Geo,rgb} from '../../core/geo.js'
import {M} from '../../core/materials.js'
import {U} from '../../core/fx.js'
import {local,hm} from '../../core/city.js'
import * as gates from '../gates.js'
import {sidewalk} from '../sidewalk.js'
import {carGeo} from '../life.js'
import {screen} from './screen.js'

export function route(data){
 const [c,d]=data.dir.map(n=>n/Math.hypot(...data.dir)),a=Math.atan2(d,c)
 const at=(s,v=0)=>({x:s*c-v*d,z:s*d+v*c,a})
 const point=(s,v)=>{const {x,z}=at(s,v);return [x,z]}
 const project=([x,z])=>[x*c+z*d,z*c-x*d]
 const line=v=>[...point(80,v),...point(225,v)]
 const ends=[[...point(80,0),a+Math.PI,1],[...point(225,0),a,1]]
 const portals=[110,196].map(s=>({p:[...point(s-7,-15),...point(s+7,-15)]}))
 const track=data.over.filter(o=>o.k==='subway').map(({p})=>{
   const q=p.map(project).sort((l,r)=>l[0]-r[0])
   const sample=s=>{
     const k=Math.max(1,q.findIndex(p=>p[0]>=s)),[u,v]=q[k-1],[w,z]=q[k]
     return point(s,v+(z-v)*(s-u)/(w-u))
   }
   return [q[0][1]<0?2:3,sample(Math.max(80,q[0][0])),...q.filter(p=>p[0]>80&&p[0]<225).map(p=>point(...p)),sample(225)].flat()
 })
 const idx={ends,gates:portals,line:data.walk,mist:[23,15],walk:[[1.4,...line(-10.2)],[2.5,...line(8.5)]],
   box:[-235,-65,-65,5],chunks:[],places:[],stops:[],route:[],rail:track,
   plat:[[-6.8,-4.8],[4.4,6.4]].map(([u,v])=>[...point(84,u),...point(221,u),...point(221,v),...point(84,v)]),
   sky:[[1,3.4,1,...point(220,-11),...point(219,8)]],
   origin:{lat:13.745655,lon:100.533985},kx:108100,kz:110774,
   stats:{height_source_buildings:{osm_height:0,levels:2,guess:data.buildings.length-2}}}
 return {at,point,project,idx,onCross:()=>false}
}
export async function load(){
 const response=await fetch(new URL('../../../data/siam.json',import.meta.url))
 if(!response.ok)throw Error('Siam data unavailable')
 const data=await response.json(),road=route(data)
 return {data,road,idx:road.idx}
}
export function create({scene,world,now=Date.now,q={},data,road=route(data)}){
 const {idx,at,point,project}=road,phone=q.lite||q.phone,W=world.W
 gates.init({scene,world,idx,lite:phone})
 const geo=new Geo(),floor=new Geo(),lights=new Geo()
 function box(s,y,v,w,h,l,color,g=geo){
   const p=at(s,v)
   g.box(p.x,y-h/2,p.z,w,h,l,p.a,rgb(color),g===floor?4:9)
 }
 const wall=(s,v,t,u)=>W.add(point(s,v),point(t,u),'walk')
 for(const [lo,hi] of [[-12,-7.8],[6,11]]){
   for(const v of [lo,hi])wall(80,v,225,v)
   for(const s of [80,225])wall(s,lo,s,hi)
 }
 const solids={slide(x,z,u,v){
   const [,h]=project([x,z]);let [t,k]=project([u,v])
   const [lo,hi]=h<0?[-11.7,-8.1]:[6.3,10.7]
   if(stalls.some(o=>o.mesh.visible&&o.side===Math.sign(h)&&Math.abs(o.s-t)<1.3))k=h<0?Math.max(k,-10.35):Math.min(k,9.2)
   return point(Math.max(80.3,Math.min(224.7,t)),Math.max(lo,Math.min(hi,k)))
 }}
 box(152.5,-.05,0,145,.1,15.6,0x494b50,floor)
 for(const v of [-4,0,4])for(let s=83;s<224;s+=6)box(s,.003,v,3,.006,.11,0xd8d2bc,floor)
 const steel=0x424c56,cream=0xded6c2,amber=0xffdf9d
 // Two traffic lanes, separated from the shaded pavement by a planted curb.
 box(152.5,.1,-7.37,145,.2,.75,0x777b76)
 box(152.5,.32,-7.37,145,.22,.59,0x2b5139)
 for(let s=81;s<225;s+=1.4){
   box(s,.49+.13*Math.sin(s),-7.37,1.36,.34,.55,s%3<1.5?0x43844b:0x597d3c)
   if(s%7<1.4)box(s,.64,-7.4,.45,.46,.45,0x235f37)
 }
 for(let s=82;s<223;s+=5)box(s,.011,-3.25,2.6,.013,.1,0xf3dfa2,floor)
 const car=carGeo(0,phone)
 const cars=Array.from({length:8},(_,i)=>{
   const paint=M.vc.clone()
   paint.onBeforeCompile=M.vc.onBeforeCompile
   paint.customProgramCacheKey=M.vc.customProgramCacheKey
   paint.transparent=true
   paint.color.set([0x4b8291,0xd68f3f,0xe3e3df,0x813940][i%4])
   const mesh=new T.Mesh(car,paint)
   scene.add(mesh)
   return mesh
 })
 for(const side of [-1,1]){
   const width=side>0?5:4.2,v=side>0?8.5:-9.9
   box(152.5,.075,v,145,.15,width,0xb4aea2,floor)
   for(let s=80.3;s<225;s+=.6){
     box(s,.153,v,.009,.005,width,0x89857c,floor)
     if(s<224.8)box(s,.155,v-side*(width/2-.76),.59,.008,.33,0xc9a350,floor)
   }
   for(let k=.6;k<width;k+=.6)box(152.5,.154,v-width/2+k,145,.005,.011,0x8e8a83,floor)
   for(let s=83;s<224;s+=9){
     const drain=v-side*(width/2-.23)
     box(s,.16,drain,.75,.02,.4,steel)
     for(let j=-4;j<=4;j++)box(s+j*.075,.173,drain,.026,.01,.35,0x999997)
     box(s,.166,v,.8,.003,.25,0xa49c92)
   }
   for(let s=87;s<221;s+=14){
     box(s,3,side*6, .12,5.7,.12,steel)
     box(s,5.78,side*6,.55,.2,1.2,steel)
     box(s,5.66,side*6,.47,.05,1,amber,lights)
   }
 }
 for(let s=84;s<222;s+=5){
   box(s,.009,0,3.7,.012,13.8,0x343941,floor)
   box(s,6.29,0,.16,.18,13.8,steel)
   box(s,6.18,0,.08,.06,12,amber,lights)
 }
 for(const s of [80,225]){
   box(s,25,0,.08,50,120,0xb6c6cf)
 }
 const clip=(r,b,side)=>r.flatMap((p,i)=>{
   const q=r[(i+1)%r.length],inside=(p[0]-b)*side>=0
   const result=inside?[p]:[]
   if(inside!==((q[0]-b)*side>=0))result.push([b,p[1]+(q[1]-p[1])*(b-p[0])/(q[0]-p[0])])
   return result
 })
 for(const [i,b] of data.buildings.entries()){
   const r=clip(clip(b.r.map(project),80,1),225,-1)
   if(r.length<3)continue
   const mall=b.side==='R',side=mall?1:-1
   const levels=Number(b.lv)||2+i%3,h=levels*(mall?4.6:3.6)
   const paint=mall?0xb9c2c3:[0xc9bca8,0xe1d4c1,0xb5b9af,0xbca796][i%4]
   const ring=r.map(p=>point(...p))
   geo.poly([ring],h,rgb(paint))
   for(const [j,p] of r.entries()){
     const q=r[(j+1)%r.length],u=ring[j],v=ring[(j+1)%r.length]
     for(const [l,m] of [[u,v],[v,u]])geo.wall(l,m,0,h,0,1,0,1,rgb(paint))
     if(mall&&Math.max(p[1],q[1])<16){
       floor.poly([[u,v,point(q[0],10.99),point(p[0],10.99)]],.15,rgb(0xb4aea2),4)
     }
     const width=Math.abs(q[0]-p[0])
     if(width<2||side*(q[1]+p[1])>52)continue
     const n=Math.ceil(width/(mall?2.5:3.8))
     const angle=Math.atan2(v[1]-u[1],v[0]-u[0])
     for(let k=0;k<n;k++){
       const t=(k+.5)/n,s=p[0]+(q[0]-p[0])*t,z=p[1]+(q[1]-p[1])*t
       const w=Math.hypot(v[0]-u[0],v[1]-u[1])/n
       const panel=(x,y,d,l,H,D,color,g=geo)=>{
         const f=at(s,z)
         const dx=Math.cos(angle),dz=Math.sin(angle)
         g.box(f.x+x*dx+side*d*Math.sin(road.at(0).a),y-H/2,f.z+x*dz-side*d*Math.cos(road.at(0).a),l,H,D,angle,rgb(color))
       }
       for(let l=0;l<levels;l++){
         const step=h/levels,y=(l+.5)*step
         const tint=mall?[0x54808c,0x668895,0x72959d,0x4b7280][(k+l)%4]:0x465661
         panel(0,y,.06,w-.11,step-.42,.12,tint)
         panel(-w/2,y,.15,.095,step,.22,steel)
         panel(0,y-step/2+.19,.14,w,.35,.24,paint)
         panel(0,y+.64,.15,w,.045,.14,cream)
         if(l===0){
           panel(0,y+.96,.19,w-.22,.09,.12,amber,lights)
           if(k%3===0){
             panel(.15,1.29,.23,.49,.73,.25,k%2?0xedb675:0x91b4ac)
             panel(.15,1.83,.23,.25,.3,.21,cream)
             for(const x of [0,.29])panel(x,.56,.23,.11,.83,.15,steel)
             panel(-.55,.4,.3,.45,.51,.32,0xc28359)
           }
         }else if(!mall&&k%2){
           panel(.71,y-.84,.28,.81,.57,.43,cream)
           for(let m=0;m<5;m++)panel(.71,y-.99+m*.075,.51,.57,.025,.02,steel)
         }
       }
       if(!mall){
         panel(0,3.45,.33,w-.16,.62,.27,[0xcd7854,0x587781,0xc1954e][k%3])
         panel(0,4.05,.38,w,.035,.035,steel)
         panel(0,2.87,.64,w,.12,1.22,cream)
       }else{
         const entrance=k%5===1
         const led=[0xe7694b,0x2eaaa7,0x365598,0xe5a63e][k%4]
         panel(0,2.94,.17,w-.18,.66,.14,led,lights)
         panel(0,2.72,.26,w-.32,.065,.04,cream,lights)
         panel(0,1.32,.18,w-.22,2.42,.14,entrance?0x17333e:0x284755)
         if(entrance){
           for(const x of [-.63,0,.63])panel(x,1.37,.27,.055,2.42,.1,steel)
           for(const x of [-.12,.12])panel(x,1.32,.36,.045,.54,.12,cream)
         }else{
           panel(0,.5,.32,w-.34,.36,.25,cream)
           panel(-.54,1.13,.34,.48,.79,.22,led)
           panel(-.54,1.64,.34,.2,.23,.18,cream)
           panel(-.54,1.91,.34,.22,.25,.2,cream)
           for(const x of [-.83,-.25])panel(x,1.38,.34,.14,.38,.21,led)
           panel(.54,1.07,.34,.58,.45,.24,0xd8ba87)
           panel(.54,1.18,.47,.54,.06,.035,steel)
           for(const x of [.38,.7])panel(x,1.35,.36,.045,.29,.06,steel)
           panel(.54,1.4,.36,.35,.04,.06,steel)
         }
         panel(0,4.3,.94,w,.22,1.74,cream)
         panel(0,4.16,.96,w-.1,.04,1.57,steel)
         panel(0,4.11,1.25,w-.3,.055,.21,amber,lights)
       }
     }
   }
 }
 const display=screen(scene,at(151,12.69))
 const stalls=[]
 for(const side of [-1,1])for(let s=89;s<221;s+=11){
   if(Math.min(Math.abs(s-110),Math.abs(s-196))<9)continue
   const v=side>0?10.24:-11.37,p=at(s,v),drink=stalls.length%2===0
   const cart=new Geo(),part=(x,y,z,w,h,d,c)=>box(s+x,y,v+side*z,w,h,d,c,cart)
   part(0,.73,0,1.76,.87,.84,drink?0x52878c:0xad633c)
   part(0,1.2,0,1.86,.08,.9,cream)
   for(const x of [-.78,.78]){
     part(x,.34,0,.29,.34,.8,steel)
     part(x,1.75,.32,.04,1.18,.04,steel)
   }
   for(let k=0;k<10;k++){
     part(k*.2-.9,2.35+.015*(k%2),0,.2,.06,1.19,drink?0x36878b:0xd79945)
     part(k*.2-.9,2.26,-.56,.195,.17,.04,k%2?cream:0xd99c68)
   }
   for(let k=0;k<6;k++){
     const x=k*.23-.58
     part(x,1.34,-.25,.14,.2,.14,drink?[0xc58955,0x95b872,0xeeb455][k%3]:0xc67d38)
     part(x,1.46,-.25,.15,.025,.15,cream)
     if(drink)part(x,1.56,-.25,.018,.19,.018,steel)
   }
   part(.2,1.34,.18,.74,.21,.3,steel)
   const mesh=new T.Mesh(cart.build(),M.vc)
   scene.add(mesh)
   stalls.push({p,mesh,s,side,drink})
 }
 const ground=new T.Mesh(floor.build(),M.ground)
 ground.receiveShadow=true
 const facade=new T.Mesh(geo.build(),M.vc)
 const glow=new T.Mesh(lights.build(),new T.MeshBasicMaterial({vertexColors:true}))
 const drops=new T.InstancedMesh(new T.BoxGeometry(.014,.12,.014),new T.MeshBasicMaterial({color:0xb8d6dc}),stalls.length)
 scene.add(ground,facade,glow,drops)
 const people=sidewalk(scene,road,{start:80,end:225,lanes:[-9.1,-10.35,7.1,8.55],spacing:8,height:.15,shopLane:k=>k>0?9.05:-10.2,limit:13})
 let open=[],count=0
 function update(dt,tick,night=U.uNight.value,unused,view){
   const ms=typeof now==='function'?now():now,d=local(ms)
   const hour=d.getUTCHours(),weekend=[0,6].includes(d.getUTCDay())
   const wet=U.uWet.value,t=U.uTime.value
   glow.material.color.setScalar(.48+night*.52)
   display(hm(ms),wet>.05,night)
   for(const [i,mesh] of cars.entries()){
     const forward=i%2===0
     const u=(i*17+t*5.4)%139
     const p=at(forward?83+u:222-u,forward?-4.95:-1.6)
     mesh.position.set(p.x,.012,p.z)
     mesh.rotation.y=-p.a+(forward?0:Math.PI)
     mesh.material.opacity=Math.min(1,u/8,(139-u)/8)
     mesh.visible=hour>=7&&hour<22||i<4
   }
   open=stalls.filter((o,i)=>hour>=7+i%5&&hour<19+i%4+Number(weekend))
   drops.count=0
   for(const o of stalls){
     o.mesh.visible=open.includes(o)
     if(o.mesh.visible&&wet>.05){
       const p=at(o.s+.82,o.side*(o.side>0?9.65:10.78))
       drops.setMatrixAt(drops.count++,new T.Matrix4().makeTranslation(p.x,2.23-(t*3+o.s)%2,p.z))
     }
   }
   drops.instanceMatrix.needsUpdate=true
   count=people(t,view,open)

 }
 update()
 return {road,solids,stalls,update,isOpen:o=>open.includes(o),get open(){return open},get count(){return count}}
}
