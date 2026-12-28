import * as T from 'three'
import {route,boundaries} from './route.js'
import {street} from './street.js'
import {facades} from './facade.js'
import {market} from './market.js'
import {pools} from '../parts.js'
import {look} from '../life.js'
import {sidewalk} from '../sidewalk.js'
import {traffic} from './traffic.js'
import {surface} from './surface.js'
import {U} from '../../core/fx.js'
import {local} from '../../core/city.js'
import * as gates from '../gates.js'

export async function load(){
 const response=await fetch(new URL('../../../data/saladaeng.json',import.meta.url))
 if(!response.ok)throw Error('Sala Daeng')
 const data=await response.json(),road=route(data)
 return {data,road,idx:road.idx}
}
export function create({scene,world,data,road=route(data),q={},now=Date.now}){
 const low=q.phone||q.lite,lights=[]
 const {b,lamps}=street(data,road,low,lights)
 facades(b,data,road,low,lights)
 const mat=surface()
 scene.add(b.mesh(mat,{cast:!low}),pools(lights))
 boundaries(road,world.W)
 gates.init({scene,world,idx:road.idx,lite:low})
 const drive=traffic(scene,road,mat,low)
 const stalls=market(scene,road,mat,low)
 const vendors=new Map(stalls.map((stall,i)=>{
   const vendor=look('tour',i+100)
   const p=road.at(stall.s,stall.side*11.99)
   Object.assign(vendor,p,{a:p.a-stall.side*Math.PI/2,y:.15,amp:0,mask:0,stay:true})
   return [stall,vendor]
 }))
 const parked=Array.from({length:3},(_,i)=>{
   const driver=look('office',i+200)
   return Object.assign(driver,road.at(54+i*2.2,7.65),{y:.15,amp:0,mask:0,top:[.95,.28,.045],stay:true})
 })
 const people=sidewalk(scene,road,{start:20,end:160,lanes:[-8.32,-9.88,8.32,9.88],spacing:8,height:.15,shopLane:k=>k*10.25,limit:12,parked,staff:stall=>vendors.get(stall)})
 const drops=new T.InstancedMesh(new T.BoxGeometry(.012,.14,.012),new T.MeshBasicMaterial({color:0xbad8eb}),stalls.length)
 scene.add(drops)
 let time=0,count=0,open=[]
 function update(dt=0,clock=0,night=0,unused,view){
   time+=dt
   const date=local(now()),hour=date.getUTCHours(),weekend=date.getUTCDay()%6===0
   drive(time,hour)
   const rush=hour>=17&&hour<20
   const limit=hour<6||hour>=23?0:rush?20:hour>=11?14:8
   open=stalls.filter((o,i)=>(i*7)%20<limit-(weekend?3:0))
   drops.count=0
   for(const o of stalls){
     o.mesh.visible=open.includes(o)
     if(o.mesh.visible&&U.uWet.value>.05){
       const p=road.at(o.s+.82,o.side*10.67)
       drops.setMatrixAt(drops.count++,new T.Matrix4().makeTranslation(p.x,2.14-(time*4+o.s)%1.9,p.z))
     }
   }
   drops.instanceMatrix.needsUpdate=true
   count=people(time,view,open)

 }
 update()
 return {road,solids:road,lamps,stalls,update,isOpen:o=>open.includes(o),get count(){return count},get open(){return open}}
}
