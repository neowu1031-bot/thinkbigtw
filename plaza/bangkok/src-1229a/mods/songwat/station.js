import * as T from 'three'
import {Geo} from '../../core/geo.js'
import {U} from '../../core/fx.js'
import {local} from '../../core/city.js'
import * as gates from '../gates.js'
import {sidewalk} from '../sidewalk.js'
import {route} from './route.js'
import {batch} from './batch.js'
import {buildings} from './facade.js'
import {street,goods} from './street.js'

export async function load(){
 const response=await fetch(new URL('../../../data/songwat.json',import.meta.url))
 if(!response.ok)throw new Error('Song Wat street data unavailable')
 const data=await response.json()
 const road=route(data)
 return {data,road,idx:road.idx}
}

export function create({scene,world,now=Date.now,q={},data,road=route(data)}){
 const phone=q.phone||q.lite
 const assembly=batch(scene,phone)
 const W=world.W
 street(road,assembly,W)
 const {facade,lamps,stalls}=buildings(scene,road,data,W,assembly)
 goods(road,stalls,scene,phone)
 const meshes=assembly.finish()
 gates.init({scene,world,idx:road.idx,lite:phone})
 // The shared market haze starts beyond the boundary. Close its centre at the walking limit.
 const closure=new Geo()
 for(const s of [road.start,road.end])
  closure.wall(road.point(s,-34),road.point(s,34),-.02,30,0,1,0,1,[1,0,1])
 for(const {p} of road.idx.gates)
  closure.wall(p.slice(0,2),p.slice(2),-.02,30,0,1,0,1,[1,0,1])
 const mist=scene.children.find(m=>m.renderOrder===40)
 const boundary=new T.Mesh(closure.build(),mist.material)
 boundary.renderOrder=40
 scene.add(boundary)
 const people=sidewalk(scene,road,{start:road.start,end:road.end,lanes:[-2.6,2.6],spacing:9,height:.2,shopLane:k=>k*3.03,limit:7})
 const drops=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshBasicMaterial({color:0xb6c9d3}),lamps.length)
 scene.add(drops)
 const matrix=new T.Matrix4()
 let open=[],count=0
 function update(dt,tick,n=U.uNight.value,rain=U.uWet.value,view){
  const date=local(typeof now==='function'?now():now)
  const hour=date.getUTCHours()+date.getUTCMinutes()/60
  const weekend=[0,6].includes(date.getUTCDay())
  open=stalls.filter(o=>hour>=o.open&&hour<o.close+(weekend?1:0))
  stalls.forEach(o=>o.group.visible=open.includes(o))
  assembly.light.value=n*Math.min(1,Math.max(.3,(hour-16)/2))
  const t=U.uTime.value
  count=people(t,view,open)
  drops.count=0
  if(rain>.05)lamps.forEach(([x,y,z],i)=>{
   const d=road.project([x,z])[1],p=road.at(road.project([x,z])[0],d-Math.sign(d)*.35)
   drops.setMatrixAt(drops.count++,matrix.makeScale(.012,.12,.012)
    .setPosition(p.x,2.53-(t*3+i*.62)%2.2,p.z))
  })
  drops.instanceMatrix.needsUpdate=true
 }
 update()
 return {road,facade,lamps,stalls,meshes,solids:road.solids,update,
  get count(){return count},get open(){return open},isOpen:o=>open.includes(o)}
}
