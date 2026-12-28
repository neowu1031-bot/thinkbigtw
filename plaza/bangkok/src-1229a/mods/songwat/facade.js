import * as T from 'three'
import {fx} from '../../core/fx.js'
import {plaster} from './batch.js'
import {clipped} from './route.js'

const lime=[0xe0c8a6,0xb8c5b5,0xcc9775,0xd8c9af,0xb9b2a0,0xd5bc89]
const paint=[0x42635a,0x86533a,0x425960,0x815544,0x735f3e]
const wood=0x553928,iron=0x333837,trim=0xe3d6bb
export function buildings(scene,road,data,W,batch){
 const material=fx(new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide}),
  {key:'songwatLime',fMap:plaster})
 const lamps=[],stalls=[],facade=[]
 data.buildings.forEach((b,id)=>{
  const ring=clipped(b.r,road)
  if(ring.length<3)return
  const h=b.h??(b.lv??(2+Number([2,6,10,14,20].includes(id))))*3.45+.5
  const color=lime[id%lime.length]
  const positions=[],colors=[]
  function face(rgb,...points){
   const col=new T.Color(rgb)
   for(const [s,d,y] of points){
    const p=road.at(s,d)
    positions.push(p.x,y,p.z)
    colors.push(col.r,col.g,col.b)
   }
  }
  const roof=ring.map(p=>new T.Vector2(...p))
  for(const tri of T.ShapeUtils.triangulateShape(roof,[]))
   face(0x885f4c,...tri.map(i=>[...ring[i],h]))
  ring.forEach((u,i)=>{
   const v=ring[(i+1)%ring.length]
   const len=Math.hypot(u[0]-v[0],u[1]-v[1])
   if(len<.05)return
   const cut=u[0]===v[0]&&[road.start,road.end].includes(u[0])
   W.add(road.point(...u),road.point(...v),'wall')
   if(cut)return
   const a=[...u,0],b=[...v,0],c=[...v,h],d=[...u,h]
   face(color,a,b,c,a,c,d)
   if(Math.abs(u[1]+v[1])>19||Math.abs(u[0]-v[0])<len*.85)return
   const side=Math.sign(u[1])
   const [l,r]=side*(v[0]-u[0])<0?[u,v]:[v,u]
   const p=road.at((l[0]+r[0])/2,(l[1]+r[1])/2)
   p.a+=Math.atan2(r[1]-l[1],r[0]-l[0])
   const n=Math.max(1,Math.round(len/3.45)),width=len/n
   for(let j=0;j<n;j++){
    const x=(j+.5)*width-len/2
    const s=(l[0]+r[0])/2+x*side*-1
    if(side<0&&[0,33].some(k=>Math.abs(k-s)<2.8))continue
    const cafe=id===1&&j===1
    shop(batch,p,x,width,h,id,j,cafe)
    const q={x:p.x+Math.cos(p.a)*x-Math.sin(p.a)*.48,z:p.z+Math.sin(p.a)*x+Math.cos(p.a)*.48}
    lamps.push([q.x,2.84,q.z])
    if(cafe||id===2&&j===1||id===10&&j===0||id===20&&j===3)
     stalls.push({p:q,s,side,open:cafe?7:6,close:cafe?20:16,cafe})
   }
  })
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  g.computeVertexNormals()
  const mesh=new T.Mesh(g,material)
  mesh.receiveShadow=mesh.castShadow=true
  mesh.layers.enable(1)
  scene.add(mesh)
  facade.push({id,h,ring})
 })
 return {facade,lamps,stalls}
}

function shop({put,phone},p,x,w,h,id,j,cafe){
 const style=(id+j)%3,door=paint[(id+j)%5]
 const part=(u,y,z,...args)=>put(p,x+u,y,z,...args)
 const slab=(u,y,z,width,height,color)=>part(u,y,z,width,height,1,color,'slat')
 for(const k of [-1,1]){
  part(k*(w/2-.11),h/2,.09,.22,h,.23,trim)
  part(k*(w/2-.11),.55,.16,.24,1.1,.18,0x867766)
 }
 for(let y=3.4;y<h;y+=3.45){
  part(0,y,.15,w,.14,.4,trim)
  part(0,y+.12,.13,w,.08,.32,0x978770)
  for(const k of [-1,1]){
   const u=k*w*.23
   part(u,y+1.54,.04,1.14,2.04,.12,trim)
   part(u,y+1.53,.13,1.02,1.89,.09,iron)
   part(u,y+.54,.22,1.27,.12,.39,trim)
   for(const t of [-1,1]){
    const v=u+t*.25
    part(v,y+1.52,.19,.47,1.76,.06,door)
    for(let i=0;i<14;i++)
     part(v,y+.77+i*.108,.23,.36,.081,1,i%2?door:0x303e39,'slat','street',-.52)
    part(v,y+2.31,.24,.47,.08,.04,wood)
   }
  }
  if((j+id)%2===0){
   part(0,y+.63,.35,.71,.49,.48,0xb8b8ab)
   part(0,y+.63,.61,.39,.08,.39,iron,'wheel','street',Math.PI/2)
   for(let i=0;i<6;i++)slab(0,y+.46+i*.07,.66,.42,.018,trim)
   part(.32,y+.19,.3,.025,.6,.03,iron)
  }
 }
 part(0,h-.1,.18,w,.22,.45,0x936246)
 part(0,1.42,.06,w-.48,2.82,.12,iron)
 if(cafe){
  part(0,1.4,.14,w-.68,2.55,.05,0x86674a,'box','lamp')
  for(const k of [-1,0,1])part(k*(w-.67)/2,1.42,.19,.085,2.79,.13,wood)
  part(0,2.15,.2,w-.6,.09,.09,wood)
  part(-.68,.65,.26,1.3,1.1,.17,wood)
  for(let i=0;i<5;i++)part(-1+i*.16,1.28,.35,.1,.14,.1,trim,'pot')
 }else if(style===0){
  part(0,1.42,.14,w-.61,2.75,.09,0x828881)
  for(let i=0;i<33;i++)slab(0,.13+i*.08,.195,w-.65,.023,iron)
  part(0,.18,.21,w-.61,.14,.08,iron)
 }else{
  for(const k of [-1,1]){
   part(k*(w-.62)/4,1.39,.15,(w-.64)/2,2.67,.12,wood)
   for(let i=1;i<7;i++)slab(k*(w-.62)*i/14,1.37,.22,.035,2.58,0x926849)
   for(const y of [.45,1.4,2.3])part(k*(w-.62)/4,y,.24,(w-.69)/2,.09,.08,wood)
   part(k*.1,1.28,.29,.04,.17,.08,0xba9956)
  }
 }
 part(0,2.92,.24,w-.3,.35,.22,door)
 part(0,2.85,.48,.48,.15,.48,iron,'pot')
 part(0,2.72,.48,.19,.22,.19,0xffd078,'bulb','lamp')
 if(cafe||style===1){
  const count=phone?8:16
  for(let i=0;i<count;i++)
   part(w*((i+.5)/count-.5),2.75,.45,w/count,.05,.79,door,'box','street',.24)
  part(0,2.55,.83,w,.21,.04,door)
 }
}
