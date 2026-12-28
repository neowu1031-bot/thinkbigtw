import * as T from 'three'
import {groundFinish} from '../gates.js'
import * as river from './river.js'
import * as boats from './boats.js'
import * as pier from './pier.js'
import {batch,channel,halfWidth,lamp} from './shared.js'
import {skyline,promenadeEdge} from './skyline.js'
import {CFG,rel} from '../../countdown.js'
import * as trees from '../trees.js'
import {Rider} from '../../rider.js'

export function stopped(ms,config){
 const s=rel(ms).s
 return s>=config.off&&s<CFG.end
}
export function launchSites(idx,fire){
 return fire.points.map(p=>({x:(p.lon-idx.origin.lon)*idx.kx,z:(idx.origin.lat-p.lat)*idx.kz}))
}

function promenade(scene,world,lights){
 const {box,finish}=batch()
 const iron=0x435254
 // 對岸護岸沿水線，保留街區之間的天際空隙。
 for(let z=-1080;z<=1080;z+=10){
   const x=channel(z)-halfWidth(z)
   box(0x68645e,x-2,.26,z,4,.8,10.2)
   box(0x928574,x-3,.7,z,2,.18,10)
   if(Math.abs(z)>60)box(0x68645e,channel(z)+halfWidth(z)+2,.26,z,4,.8,10.2)
 }
 box(0x8b8072,2,.42,0,10,.96,116)
 for(let z=-57.5;z<58;z+=2){
   for(let x=-2.5;x<7;x+=2)box((x+z)%3?0xc2b8a5:0xb8ad9b,x,.95,z,1.988,.1,1.988)
   if(z%2===.5||z%2===-.5)box(iron,-2.75,1.55,z,.05,1.1,.05)
 }
 box(iron,-2.75,2.1,0,.05,.05,116)
 for(const z of [-45,-25,15,35,53]){
   box(iron,3.9,3.1,z,.12,4.2,.12)
   box(iron,3.9,5.25,z,.58,.12,.58)
   box(lamp,3.9,5.04,z,.38,.32,.38)
   const light=new T.PointLight(0xffc082,0,9)
   light.position.set(3.9,5,z)
   scene.add(light)
   lights.push(light)
 }
 for(const z of [-34,-10,24,44]){
   for(const t of [-.8,.8])box(iron,3.5,1.19,z+t,.4,.38,.08)
   for(let j=0;j<5;j++){
     box(0x9b5c33,3.3+j*.1,1.42,z,.09,.06,2.2)
     box(0x9b5c33,3.78,1.55+j*.1,z,.06,.09,2.2)
   }
 }
 const mesh=finish()
 scene.add(mesh)
 const c={i:0,j:0,roads:[],store:{},at:([x,z])=>[x,z],
   D:{t:[-48,-30,-15,9,29,48].map((z,i)=>[5.5,z,0,i%2?13:6,82,i%2?35:84]),b:[]}}
 trees.base(world.ctx,c)
 for(const tree of c.store.trees)tree.col=[.64,.42,.48]
 return mesh
}
export function create({scene,world,idx,city,now,q}){
 const water=river.create(scene)
 const fleet=boats.create(scene,{now,launches:launchSites(idx,city.fire),closed:ms=>stopped(ms,city.boats)})
 const piers=[48].map(z=>pier.create(scene,{x:-9.5,z}))
 for(const z of [248,334,401,465]){
   const x=promenadeEdge(z)
   piers.push(pier.create(scene,{x:x+6,z,far:true}))
 }
 const glow=skyline(scene)
 const lights=[]
 const pavement=promenade(scene,world,lights)
 groundFinish(scene,{line:[[0,-50],[0,50]],ends:[[0,-50,-Math.PI/2,1],[0,50,Math.PI/2,1]]},q.lite)
 const people=[-39,32,36].map((z,i)=>{
   const person=new Rider(true)
   person.g.position.set(-1.8+i%2*.6,1,z)
   person.g.rotation.y=Math.PI+.15*Math.sin(z)
   person.g.scale.setScalar(.91+.08*(i%3))
   scene.add(person.g)
   return person
 })
 return {
   onLight(c,k,bursts){water.setFireLight(bursts,k)},
   update(dt,t,night){
     water.setNight(night)
     water.update(dt,t)
     fleet.update(dt,t)
     for(const p of piers)p.update(dt,t)
     glow(night)
     pavement.material.color.setScalar(1.9-1.15*night)
     for(const light of lights)light.intensity=night*22
     for(const person of people)person.pose('walk',0,dt,0,0)
   }
 }
}
