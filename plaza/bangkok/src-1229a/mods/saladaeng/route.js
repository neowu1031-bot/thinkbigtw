import {makePath} from '../parts.js'
export function route(data){
 const {walk,walkS:[start,end]}=data
 const path=makePath(walk)
 const at=(s,d=0)=>{
   const [x,z,u,v]=path.at((s-start)*path.len/(end-start),d)
   return {x,z,a:Math.atan2(v,u)}
 }
 const locate=([x,z])=>{
   const {a}=at(start),dx=x-walk[0][0],dz=z-walk[0][1]
   return {s:start+(dx*Math.cos(a)+dz*Math.sin(a))*(end-start)/path.len,
     d:dz*Math.cos(a)-dx*Math.sin(a)}
 }
 const point=(s,d)=>{const {x,z}=at(s,d);return [x,z]}
 const idx={ends:[start,end].map(s=>[...point(s,0),at(s).a+(s===start?Math.PI:0),1]),
   gates:[{p:[...point(82.8,11.25),...point(89.2,11.25)]}],
   line:walk,walk:[-1,1].map(k=>[1.75,...point(start,k*9.25),...point(end,k*9.25)]),
   box:[-151,-2,-13,76],mist:[23,15],chunks:[],places:[],stops:[],route:[],rail:[],sky:[],
   origin:{lat:13.72905,lon:100.5356},kx:108100,kz:110774,
   stats:{height_source_buildings:{osm_height:0,levels:0,guess:data.buildings.length}}}
 const slide=(ox,oz,x,z)=>{
   const prev=locate([ox,oz]),{s,d}=locate([x,z])
   return point(Math.max(20.32,Math.min(159.68,s)),Math.sign(prev.d)*Math.max(7.82,Math.min(10.68,Math.abs(d))))
 }
 return {idx,path,at,point,locate,slide,start,end,onCross:()=>false}
}
export function boundaries(road,W){
 for(const side of [-1,1])for(const d of [7.5,11]){
   W.add(road.point(20,side*d),road.point(160,side*d),'walk')
 }
}
