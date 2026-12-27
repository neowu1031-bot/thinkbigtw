import {footprints} from '../footprints.js'
import {M} from '../../core/materials.js'
import * as T from 'three'
import {pedestrian} from '../marketView.js'
import {planters} from '../trees.js'
import {local} from '../../core/city.js'
import {U} from '../../core/fx.js'
import {Crowd,look,massGeo,POSE} from '../../mods/life.js'
import {W} from '../../mods/wear.js'
import {route,openings,width,distance,tower} from './route.js'
import {batches} from './batch.js'
import {street} from './street.js'
import {market} from './market.js'
import {landmarks} from './landmarks.js'
import {schedule} from './schedule.js'

import * as seals from '../gates.js'
export async function load(){
  const response=await fetch(new URL('../../../data/chatuchak/index.json',import.meta.url))
  if(!response.ok)throw Error('market index')
  const idx=await response.json()
  idx.stops=[]
  idx.route=[]
  return {idx}
}
export function create({scene,world,idx,city,now=Date.now,q={},hint,lang=()=> 'zh'}){
  const data=idx.market,low=!!(q.lite||q.phone)
  const path=route(data.walk),gates=openings(data,path)
  seals.init({scene,world,idx,lite:low})
  const batch=batches(scene,low)
  street(scene,path,gates,data,batch)
  const {stalls,drips}=market(batch,path,gates,low,world)
  planters(scene,M,stalls.filter((o,i)=>o.kind==='plant'&&i%3===0).map(o=>o.p))
  const hands=landmarks(scene,world,batch,low)
  const {frame,add}=batch
  frame([-45,5,0],'perform')
  add('ball',0x9c5524,.21,.95,0,.14,.5,.4)
  add('box',0x5a3827,.22,1.12,.35,.065,.08,.67)
  add('disc',0x241e18,.29,.96,0,.13,.02,.13,Math.PI/2,Math.PI/2)
  const meshes=batch.build()
  const solids=footprints(meshes.map(o=>o.mesh))
  const capacity=low?96:148
  const crowd=new Crowd(scene,massGeo(),capacity+1,false)
  const people=Array.from({length:capacity},(_,i)=>look('casual',i))
  const musician=look('casual',21)
  const drops=new T.InstancedMesh(new T.BoxGeometry(.012,.13,.012),
    new T.MeshBasicMaterial({color:0xe4f3fe,transparent:true,opacity:.55}),drips.length)
  drops.frustumCulled=false
  scene.add(drops)
  const matrix=new T.Matrix4()
  let last=-1, state, count=0, lastLang
  function update(dt,t,night=U.uNight.value,rain=W.rain,view){
    const d=local(now())
    const hour=Math.floor(d.getTime()/3600000)
    if(hour!==last||lang()!==lastLang){
      lastLang=lang()
      last=hour
      state=schedule(d)
      const active=phase=>state.closing?+phase.split(':')[1]<2:state.open[phase.split(':')[0]]
      state.active=active
      count=stalls.filter((s,i)=>active(s.group+':'+i%5)).length
      for(const {mesh,phase} of meshes){
        mesh.visible=phase==='always'||phase==='closing'&&state.closing||(phase==='perform'?state.perform:
          phase.startsWith('closed:')?!active(phase.slice(7)):active(phase))
      }
      
    }
    batch.materials.glow.emissiveIntensity=.45+night*1.7
    const minute=d.getUTCMinutes()+d.getUTCSeconds()/60
    for(const [h,m] of hands){
      h.rotation.z=-(d.getUTCHours()+minute/60)*Math.PI/6
      m.rotation.z=-minute*Math.PI/30
    }
    crowd.begin()
    const performer={...musician,x:-45,z:5,a:0,pose:POSE.stand}
    if(state.perform&&pedestrian(performer,view))crowd.add(performer)
    const focus=view?path.nearest([view.pl.x,view.pl.z]).s:0
    const plaza=view&&Math.hypot(view.pl.x+49.8,view.pl.z-17.5)<5
    const placed=[]
    if(state.closing){
      for(const [i,stall] of stalls.entries()){
        if(i%5<2||i%3!==0)continue
        const [x,z]=path.at(stall.s,Math.sign(Math.cos(stall.angle-path.at(stall.s)[2]))*-1*(width(stall.s)-.6))
        if(view&&Math.hypot(x-view.pl.x,z-view.pl.z)>32)continue
        const worker={...people[i%capacity],x,z,a:stall.angle-Math.PI/2,pose:POSE.shop,amp:0,ph:t*3}
        if(!world.W.push(x,z,.45)[2]&&!world.W.push(x,z,.45)[3]&&pedestrian(worker,view)&&!placed.some(p=>distance(p,[x,z])<.8)){
          placed.push([x,z])
          crowd.add(worker)
        }
      }
    }
    for(let i=0;i<capacity*state.density;i++){
      const lanes=width(focus)>3?6:3
      const row=Math.floor(i/lanes),lane=i%lanes
      const pause=lane===0||lane===lanes-1
      const phase=t*.55+i
      const offset=pause?.16*Math.sin(t*.4+row):.65*Math.sin(phase)
      const s=focus+row*1.47-(low?1:6)+offset
      if(s<0||s>path.length)continue
      const side=(lane/(lanes-1)-.5)*(width(s)*2-.86)
      let [x,z,a]=path.at(s,side)
      if(plaza){
        const u=3+Math.floor(i/10)*1.28+offset
        const v=(i%10-4.5)*1.19
        x=-49.8+.801*u+.598*v
        z=17.5-.598*u+.801*v
        a=-.641
        if(Math.abs(v)<1.3&&u>10)continue
      }
      if(placed.some(p=>distance(p,[x,z])<.7))continue
      const hit=world.W.push(x,z,.43)
      if(hit[2]||hit[3])continue
      if(stalls.some(stall=>{
        const dx=x-stall.p[0],dz=z-stall.p[1]
        if(Math.abs(dx)>3||Math.abs(dz)>3)return false
        const cos=Math.cos(stall.angle),sin=Math.sin(stall.angle)
        return Math.abs(dx*cos+dz*sin)<stall.w/2+.42&&Math.abs(dz*cos-dx*sin)<1.27
      }))continue
      if(view&&Math.hypot(x-view.pl.x,z-view.pl.z)>36)continue
      if(distance([x,z],tower)<3.2)continue
      const walker={...people[i],pose:pause?POSE.shop:POSE.walk,x,z,a:a+(pause?Math.sign(side)*Math.PI/2:Math.cos(phase)<0?Math.PI:0),ph:t*5+i,amp:pause?0:.55*Math.abs(Math.cos(phase))}
      if(pedestrian(walker,view)){
        placed.push([x,z])
        crowd.add(walker)
      }
    }
    crowd.end()
    drops.visible=!!rain
    if(rain){
      drips.forEach(([x,z,h],i)=>drops.setMatrixAt(i,matrix.makeTranslation(x,h*(1-(t*1.8+i*.37)%1),z)))
      drops.instanceMatrix.needsUpdate=true
    }
    return {count,state}
  }
  update(0,0)
  const lamps=[]
  for(let s=6;s<path.length;s+=14){
    const [x,z]=path.at(s,Math.min(2.9,width(s)*.8))
    lamps.push([x,s<274?4.5:2.65,z])
  }
  return {solids,get quiet(){return state.quiet},lamps,update,stalls,path,hands,isOpen:o=>state.active(o.group+':'+stalls.indexOf(o)%5)}
}
