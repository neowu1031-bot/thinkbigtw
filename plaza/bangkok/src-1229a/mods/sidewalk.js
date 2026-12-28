import * as T from 'three'
import {Crowd,look,streetPerson,POSE} from './life.js'
import {pedestrian} from './marketView.js'

const shirts=[0xe9ae34,0x327c88,0x9d3844,0xb5c7bb,0x445783,0xce7043,0x28674a,0xe6d5bb,0x713457]

// Each walker stays on a short stretch of pavement, turning at the ends.
export function sidewalk(scene,road,{start,end,lanes,spacing,height,shopLane,limit,staff,parked=[]}){
 const crowd=new Crowd(scene,streetPerson(null),limit,false)
 const walkers=[]
 for(const [i,d] of lanes.entries()){
   for(let s=start+2+i*spacing/lanes.length;s<end-2;s+=spacing){
     const j=walkers.length,o=look(j%4?'tour':'office',j+17)
     o.top=new T.Color(shirts[(j*5+i)%shirts.length]).toArray()
     walkers.push({o,s,d,j})
   }
 }
 const shoppers=new Map()
 const point=new T.Vector3()
 function update(time,view,open){
   crowd.begin()
   const candidates=[]
   const add=o=>{
     if(!pedestrian(o,view))return
     if(view&&Math.hypot(o.x-view.pl.x,o.z-view.pl.z)>50)return
     const cam=view?.cam
     if(cam){
       point.set(o.x,o.y+.96,o.z).project(cam)
       if(Math.abs(point.x)>1||Math.abs(point.y)>1||point.z>1||point.z<0)return
     }
     candidates.push(o)
   }
   view?.cam?.updateMatrixWorld()
   for(const o of parked)add(o)
   for(const stall of open){
     if(!shoppers.has(stall)){
       const o=look('tour',shoppers.size+300)
       const p=road.at(stall.s,shopLane(stall.side))
       Object.assign(o,p,{a:p.a+stall.side*Math.PI/2,y:height,amp:0,pose:POSE.shop,mask:0,stay:true})
       shoppers.set(stall,o)
     }
     add(shoppers.get(stall))
     if(staff)add(staff(stall))
   }
   for(const {o,s,d,j} of walkers){
     const u=(time*o.sp+j*1.37)%6
     const p=road.at(s+Math.min(u,6-u)-1.5,d+.13*Math.sin(j*3.4))
     Object.assign(o,p,{a:p.a+(u>=3?Math.PI:0),y:height,amp:.27,ph:time*o.sp*4.3/o.h+j})
     add(o)
   }
   if(view)candidates.sort((a,b)=>Number(!!b.stay)-Number(!!a.stay)||
     Math.hypot(a.x-view.pl.x,a.z-view.pl.z)-Math.hypot(b.x-view.pl.x,b.z-view.pl.z))
   const drawn=[]
   for(const o of candidates){
     if(crowd.k>=limit)break
     if(drawn.some(p=>Math.hypot(p.x-o.x,p.z-o.z)<.78))continue
     drawn.push(o)
     crowd.add(view?.person?.(o)||o)
   }
   crowd.end()
   return crowd.k
 }
 return update
}
