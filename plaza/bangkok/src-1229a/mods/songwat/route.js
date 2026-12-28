export function route(data){
 const [start,end]=data.walkS
 const a=Math.atan2(data.dir[1],data.dir[0]),c=Math.cos(a),t=Math.sin(a)
 const at=(s,d=0)=>({x:c*s-t*d,z:t*s+c*d,a})
 const point=(s,d)=>{const {x,z}=at(s,d);return [x,z]}
 const project=([x,z])=>[x*c+z*t,z*c-x*t]
 const sides=[-1,1]
 const walk=sides.map(k=>[.67,...point(start+.67,k*2.64),...point(end-.67,k*2.64)])
 const ends=[[...point(start,0),a+Math.PI,1],[...point(end,0),a,1]]
 const gates=[0,33].map(s=>({p:[...point(s-2.6,-3.48),...point(s+2.6,-3.48)]}))
 const idx={ends,gates,walk,line:data.walk,mist:[16,12],box:[-50,-52,76,60],
  chunks:[],places:[],stops:[],route:[],rail:[],sky:[],
  origin:{lat:13.73823,lon:100.50728},kx:108100,kz:110774,
  stats:{height_source_buildings:{osm_height:0,levels:0,guess:data.buildings.length}}}
 const limit=(s,d)=>point(Math.max(start+.4,Math.min(end-.4,s)),
   (d<0?-1:1)*Math.max(2.24,Math.min(3.04,Math.abs(d))))
 const solids={slide(x,z,u,v){
  const [s,d]=project([u,v])
  return limit(s,Math.sign(project([x,z])[1])*Math.max(.01,Math.abs(d)))
 }}
 return {start,end,at,point,project,idx,solids,sides}
}

// Clip against the two street ends before triangulating the supplied footprints.
export function clipped(r,road){
 let ring=r.map(road.project)
 for(const [boundary,sign] of [[road.start,1],[road.end,-1]]){
  const next=[]
  ring.forEach((p,i)=>{
   const q=ring[(i+1)%ring.length]
   const inside=(p[0]-boundary)*sign>=0
   if(inside)next.push(p)
   if(inside!==((q[0]-boundary)*sign>=0)){
    const f=(boundary-p[0])/(q[0]-p[0])
    next.push([boundary,p[1]+f*(q[1]-p[1])])
   }
  })
  ring=next
 }
 return ring
}
