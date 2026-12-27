import {footprints} from '../footprints.js'
import * as T from 'three'
import {pedestrian} from '../marketView.js'
import {planters} from '../trees.js'
import {Walls} from '../../core/geo.js'
import {M} from '../../core/materials.js'
import {U} from '../../core/fx.js'
import {local} from '../../core/city.js'
import * as gates from '../gates.js'
import {tukGeo} from '../tuk.js'
import {Crowd,look,bits,massGeo} from '../life.js'
import {route} from './route.js'
import {batch,colors,offset} from './batch.js'
import {buildings} from './facade.js'
import {market} from './market.js'
import {street} from './street.js'

export async function load(){
 const response=await fetch(new URL('../../../data/khaosan.json',import.meta.url))
 if(!response.ok)throw new Error('Khao San street data unavailable')
 const data=await response.json()
 const road=route(data)
 Object.assign(road.idx,{origin:{lat:13.758,lon:100.497},kx:108100,kz:110774,
   stats:{height_source_buildings:{osm_height:0,levels:0,guess:data.buildings.length}}})
 return {data,road,idx:road.idx}
}
export function create({scene,world,now=Date.now,q={},data,road=route(data)}){
 if(!world?.W)throw new Error('World.W required')
 const clock=typeof now==='function'?now:()=>now
 const phone=q.phone||q.lite
 const assembly=batch(scene,phone)
 const W=world.W
 street(scene,assembly,road,phone)
 buildings(assembly,data,road,W,phone)
 const stalls=market(assembly,road,data,phone)
 planters(scene,M,stalls.filter((o,i)=>i%39===0).map(o=>{
   const p=offset(o.p,1.5,0)
   return [p.x,p.z]
 }))
 gates.init({scene,world,idx:road.idx,lite:phone})
 const parked=new T.InstancedMesh(tukGeo(phone?2:1),M.vc,2)
 const joint=road.cross[1],south=road.cross[2]
 const a=Math.atan2(south[1]-joint[1],south[0]-joint[0])
 for(let i=0;i<2;i++){
   const p=offset({x:joint[0],z:joint[1],a},i?11:-11,-2.8)
   parked.setMatrixAt(i,new T.Matrix4().makeRotationY(-a).setPosition(p.x,.02,p.z))
   parked.setColorAt(i,new T.Color(colors[i+1]))
   for(const k of [-1,1]){
     const u=offset({...p,a},-1.55,k*.71),v=offset({...p,a},1.55,k*.71)
     W.add([u.x,u.z],[v.x,v.z],'park')
     const end=offset(p,k*1.55,-.71),other=offset(p,k*1.55,.71)
     W.add([end.x,end.z],[other.x,other.z],'park')
   }
 }
 scene.add(parked)
 const {meshes,glow,lit}=assembly.finish()
 parked.instanceMatrix.needsUpdate=true
 parked.instanceColor.needsUpdate=true
 const solids=footprints(meshes.values())
  const people=new Crowd(scene,massGeo(),phone?90:180,false)
 const crowd=Array.from({length:people.n},(_,i)=>({...look('tour',i),mask:bits('pack')}))
 const bags=new T.InstancedMesh(new T.BoxGeometry(),lit,people.n)
 const handles=new T.InstancedMesh(new T.BoxGeometry(),lit,people.n)
 const wheels=new T.InstancedMesh(new T.BoxGeometry(),lit,people.n*2)
 scene.add(handles,wheels)
 scene.add(bags)
 const drops=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshBasicMaterial({color:0xb1ccdb}),stalls.length)
 scene.add(drops)
 const pools=new T.InstancedMesh(new T.PlaneGeometry(),M.glow?.clone()??new T.MeshBasicMaterial(),48)
 pools.count=0
 for(let s=road.start+3;s<387;s+=12){
   for(const k of [-1,1]){
     const p=road.at(s,k*3.8)
     pools.setMatrixAt(pools.count++,new T.Matrix4().makeRotationX(-Math.PI/2)
       .scale(new T.Vector3(8,6,1)).setPosition(p.x,.03,p.z))
   }
 }
 for(let i=0;i<pools.count;i++)pools.setColorAt(i,new T.Color(colors[i%6]))
 pools.material.color.set(0xffffff)
 scene.add(pools)
 const broom=new T.Group()
 const shaft=new T.Mesh(new T.BoxGeometry(.035,1.4,.035),lit)
 const brush=new T.Mesh(new T.BoxGeometry(.26,.21,.07),lit)
 shaft.position.y=.81
 brush.scale.set(1.2,1,1)
 brush.position.y=.11
 broom.add(shaft,brush)
 scene.add(broom)
 const obstacles=new Walls()
 const basePush=W.push.bind(W),baseCross=W.cross.bind(W)
 W.push=(x,z,r)=>{
   const p=basePush(x,z,r),v=obstacles.push(p[0],p[1],r)
   return [v[0],v[1],v[0]-x,v[1]-z]
 }
 W.cross=(x,z,u,v,solid)=>Math.min(baseCross(x,z,u,v,solid),obstacles.cross(x,z,u,v,solid))
 let last=-1,open=[],count=0
 function update(dt,tick,n,rain,view){
   const d=local(clock()),hour=d.getUTCHours()+d.getUTCMinutes()/60
   const weekend=[0,5,6].includes(d.getUTCDay())
   const time=hour<6?hour+24:hour
   const t=U.uTime.value,night=n??U.uNight.value
   if(last!==time+weekend*48){
     last=time+weekend*48
     obstacles.m.clear()
     open=stalls.filter(o=>time>=o.open&&time<o.close+(weekend?1:0))
     for(const o of stalls){
       meshes.get(o.key).visible=open.includes(o)
       const pan=meshes.get(o.key+'pan')
       if(pan)pan.visible=open.includes(o)
     }
     for(const {p,table} of open){
       const w=table?1.13:1.05,h=table?.5:1.38
       const corners=[[-w,-h],[w,-h],[w,h],[-w,h]].map(([x,z])=>{
         const q=offset(p,x,z)
         return [q.x,q.z]
       })
       corners.forEach((a,i)=>obstacles.add(a,corners[(i+1)%4],'stall'))
     }
     const day=hour>=7||hour<1
     meshes.get('closed').visible=!day
     meshes.get('day').visible=day
     count=Math.round(people.n*(hour>=18||hour<1?1:hour>=10?.55:hour>=6?.33:.15)*(weekend?1:.82))
   }
   const light=night*Math.min(1,Math.max(0,time-17),Math.max(0,26.5-time))
   glow.color.setScalar(.55+light*.18)
   for(const [key,mesh] of meshes)if(key.startsWith('sign'))mesh.material.color.setScalar(.43+light*.04)
   pools.material.opacity=light*.23
   pools.visible=light>.01
   broom.visible=hour>=5&&hour<7
   const cleaner=road.at(328+Math.sin(t*.04)*9,2.1)
   broom.position.set(cleaner.x,.03,cleaner.z)
   broom.rotation.z=.2*Math.sin(t*3)
   people.begin()
   bags.count=handles.count=wheels.count=0
   for(let i=0;i<count;i++){
     const o=crowd[i],speed=.95+.12*(i%4)
     const length=road.end-road.start-6
     const u=(i*37+t*speed)%(length*2)
     const dir=u<length?1:-1
     const s=road.start+3+(dir===1?u:length*2-u)
     const p=road.at(s,(i%5-2)*.72)
     o.x=p.x
     o.z=p.z
     o.a=p.a+(dir===1?0:Math.PI)
     o.amp=1
     o.ph=t*6+i
     if(!pedestrian(o,view)||W.push(o.x,o.z,.45).slice(2).some(Boolean)||open.some(stall=>Math.hypot(stall.p.x-o.x,stall.p.z-o.z)<(stall.table?1.5:1.85)))continue
     people.add(o)
     if(!phone&&i%4===0&&o.fd===1){
       const a=offset({...p,a:o.a},-.57,.28)
       bags.setMatrixAt(bags.count,new T.Matrix4().makeRotationY(-o.a).scale(
         new T.Vector3(.26,.58,.44)).setPosition(a.x,.31,a.z))
       bags.setColorAt(bags.count++,new T.Color(colors[i%6]))
       const grip=offset(a,.09,0)
       handles.setMatrixAt(handles.count++,new T.Matrix4().makeRotationY(-o.a)
         .scale(new T.Vector3(.025,.4,.14)).setPosition(grip.x,.77,grip.z))
       for(const side of [-1,1]){
         const wheel=offset(a,0,side*.16)
         wheels.setMatrixAt(wheels.count++,new T.Matrix4().makeScale(.08,.08,.08)
           .setPosition(wheel.x,.047,wheel.z))
       }
     }
   }
   if(broom.visible){
     const o=crowd[0]
     const worker={...o,x:cleaner.x-.28,z:cleaner.z-.31,mask:0,pose:16,amp:0}
     if(pedestrian(worker,view)&&!W.push(worker.x,worker.z,.45).slice(2).some(Boolean))people.add(worker)
   }
   people.end()
   for(const mesh of [bags,handles,wheels])mesh.instanceMatrix.needsUpdate=true
   if(bags.instanceColor)bags.instanceColor.needsUpdate=true
   drops.count=0
   if(U.uWet.value>.05)for(const o of open){
     if(o.table)continue
     const p=offset(o.p,.85,.78)
     drops.setMatrixAt(drops.count++,new T.Matrix4().makeScale(.012,.12,.012)
       .setPosition(p.x,2.14-((t*3+o.s)%2),p.z))
   }
   drops.instanceMatrix.needsUpdate=true
 }
 update()
 const lamps=[]
 for(let s=road.start+3;s<387;s+=12)for(const side of [-1,1]){
   const p=road.at(s,side*4.52)
   lamps.push([p.x,5.2,p.z])
 }
 return {solids,lamps,update,road,stalls,isOpen:o=>open.includes(o),get open(){return open},get count(){return count}}
}
