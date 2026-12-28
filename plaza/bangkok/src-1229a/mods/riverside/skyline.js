import * as T from 'three'
import {mall,tower,panels} from './facade.js'
import {channel,halfWidth} from './shared.js'

// 方位、距離、樓高、估計面寬、估計深度、低樓數
export const buildings=[
 [195,801,132,36,38,1],[196,1010,265.64,47,38,1],
 [202,405,42,300,76,3],[222,328,272.2,42,32,1],
 [223,391,317.95,46,36,1],[234,263,106,48,34,2],
 [271,637,89,35,32,1],[278,502,60,43,32,1],
 [303,491,99,38,30,1],[309,420,149,36,30,1]
]
const mallYaw=1.9
export function promenadeEdge(z){
 const angle=buildings[2][0]*Math.PI/180
 const distance=buildings[2][1]
 return distance*Math.sin(angle)+61/Math.sin(mallYaw)+(-distance*Math.cos(angle)-z)/Math.tan(mallYaw)
}
export function skyline(scene){
 const groups=[],lights=[],batches=[[],[],[]]
 function box(x,y,z,w,h,d,color,lit=false){
   const pose=new T.Object3D()
   pose.position.set(x,y,z)
   pose.scale.set(w,h,d)
   batches[Number(lit)].push({pose,color,group})
   return pose
 }
 const towers={wall:panels(scene,lights),windows:panels(scene,lights,0xffcd90)}
 let group
 buildings.forEach(([angle,distance,h,w,d,n],i)=>{
   group=new T.Group()
   const a=angle*Math.PI/180
   group.position.set(distance*Math.sin(a),0,-distance*Math.cos(a))
   group.rotation.y=-a
   scene.add(group)
   groups.push(group)
   if(i===2){group.rotation.y=mallYaw;mall(group,box,lights)}
   else{
     group.updateMatrix()
     tower(group,box,lights,i,h,w,d,towers)
   }
   group.updateMatrix()
 })
 group=new T.Group()
 const coast=panels(scene,lights)
 function detail(x,z,w,d,h,j){
   const roof=2+j%4
   box(x-w*.16,h+roof/2,z,w*.38,roof,d*.42,0x717984)
   if(j%3===0)box(x+w*.21,h+5,z,.55,10,.55,0x555c66)
   for(const side of [false,true]){
     const cols=Math.ceil((side?d:w)/5),rows=Math.floor(h/4)
     const at=(u,y)=>side?[x+w/2+.08,y,z+d*(u-.5)]:[x+w*(u-.5),y,z+d/2+.08]
     for(let row=0;row<rows;row++)for(let col=0;col<cols;col++){
       const seed=row*17+col*31+j*13
       const lit=seed%23===0
       const color=lit?0xffda99:[0x354758,0x526474,0x293846,0x63707c][seed%4]
       const a=(col+.09)/cols,b=(col+.91)/cols,y=row*4+1
       const panel=lit?towers.windows:towers.wall
       panel.face(color,at(a,y),at(b,y),at(b,y+2.3),at(a,y+2.3))
     }
   }
 }
 function block(j,total,low){
   const offset=-770+1550*(j+.5)/total
   // 近岸樓群沿彎道排開，避開步道背後的盲區。
   const z=j%4===0&&offset<530?570+j*5+(low?14:0):offset
   const near=j%4===0||(z>530&&j%2===1)
   const setback=z>195&&z<540?155:0
   const x=channel(z)+(near?1:-1)*(halfWidth(z)+setback+(low?28:55+j*37%175))
   const h=low?9+j*7%16:12+j*23%55
   const width=low?30:24+j%5*5
   const c=[0x83817c,0x92999c,0x747e86,0xb0a08b][j%4]
   // 南端沿河轉彎後，將遠景分散在商場左側的開口。
   const south=z>530&&!near
   const bx=south?channel(z)-halfWidth(z)-25-j%5*18:
     near&&offset<530?channel(z)+halfWidth(z)+(low?40:86+j%5*32):x
   const height=z>530&&!low?h+35:h
   box(bx,height/2,z,width,height,low?43:31,c)
   if(!near&&z<270)detail(bx,z,width,low?43:31,height,j)
   if(low)box(bx,height+.4,z,width+1,.8,44,0xd1c8b7)
 }
 for(let j=0;j<13;j++)block(j,13,true)
 for(let j=0;j<63;j++)block(j,63,false)
 for(let j=0;j<7;j++){
   const z=185-j*31,x=channel(z)-halfWidth(z)-25,h=13+j*7%19
   box(x,h/2,z,32,h,26,0x85878a)
   detail(x,z,32,26,h,j)
 }
 towers.wall.finish()
 towers.windows.finish()
 for(let z=-900;z<=900;z+=8){
   for(const side of [-1,1]){
   const x=side===1?channel(z)+halfWidth(z)+8:z>205&&z<530?promenadeEdge(z)-9:channel(z)-halfWidth(z)-5
   if(side===1&&Math.abs(z)<64)continue
   const y=z>205&&z<530?5:7+2*Math.sin(z*1.37)
   const crown=[x,y,z]
   for(let k=0;k<6;k++){
     const at=j=>[x+4*Math.cos(j*1.047),y-2,z+7*Math.sin(j*1.047)]
     coast.face(k%2?0x485a43:0x627053,at(k),at(k+1),crown)
     coast.face(0x384b39,at(k),at(k+1),[x,0,z])
   }
   }
 }
 coast.finish()
 group=groups[2]
 const leaves=panels(group,lights)
 // 以商場平台接回原岸線，避免折角伸入水面時露出底部。
 box(0,.3,-4,298,2.6,112,0x766e61)
 for(const y of [2,5]){
   box(0,y-2,52,298,4,18,0x887d6b)
   box(0,y,61,298,.4,1,0xe1cdb0)
   box(0,y+1,61,298,.09,.09,0x485153)
 }
 for(let j=-45;j<=45;j++){
   const x=j*3.2
   box(x,5.5,61,.1,1,.1,0x485153)
   box(x,5.8,51,3.4,1.7,3,0x566448)
   if(j%3)continue
   box(x,9,53,.38,8,.38,0x786854)
   for(let k=0;k<9;k++){
     const a=k*2.4,dx=Math.cos(a),dz=Math.sin(a)
     const tip=[x+4*dx,11+Math.cos(k),53+4*dz]
     leaves.face(k%2?0x465c43:0x66754a,[x,13,53],[x+2*dx-dz,14,53+2*dz+dx],tip,[x+2*dx+dz,14,53+2*dz-dx])
   }
   box(x+3,6.6,59,.5,3.2,.5,0x434950)
   box(x+3,8.2,59,.7,.5,.7,0xffe5af,true)
   box(x+1,5.95,59,.5,1.7,.45,0x31353a)
   box(x+1,6.95,59,.32,.32,.32,0x9c785a)
 }
 for(const x of [-92,-81,-70,12,23,34]){
   for(const s of [-1,1]){
     box(x+s*4,7,56,.14,4,.14,0xded7cb)
     leaves.face(0xfff8ec,[x+s*5,9,51],[x+s*5,9,61],[x,11.5,56])
     leaves.face(0xf3efe2,[x-5,9,56+s*5],[x+5,9,56+s*5],[x,11.5,56])
   }
 }
 leaves.finish()
 // 同材質的量體與燈帶各一次繪製。
 batches.forEach((items,i)=>{
   const material=new T.MeshStandardMaterial({metalness:.12,roughness:.55,emissive:i===2?0xffce87:i?0xffb557:0})
   const batch=new T.InstancedMesh(new T.BoxGeometry(),material,items.length)
   items.forEach(({pose,color,group},j)=>{
     pose.updateMatrix()
     group.updateMatrix()
     batch.setMatrixAt(j,new T.Matrix4().multiplyMatrices(group.matrix,pose.matrix))
     batch.setColorAt(j,new T.Color(color))
   })
   if(i)lights.push(material)
   scene.add(batch)
 })
 return night=>{
   for(const m of lights){
     const color=m.emissive.getHex()
     const level=Math.min(1,night*1.6)
     m.emissiveIntensity=color===0xffc17e?level*.86:color===0xffce87?level*1.85:
       night*({0xffcd90:.52,0xffcb86:.6}[color]??.9)
     if(color===0xffc17e)m.opacity=.68+.12*level
   }
 }
}
