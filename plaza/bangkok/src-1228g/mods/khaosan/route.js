const distance=(p,q)=>Math.hypot(q[0]-p[0],q[1]-p[1])
export function route({walk,lanes}){
 const lengths=walk.slice(1).map((p,i)=>distance(walk[i],p))
 const end=400,start=end-lengths.reduce((a,b)=>a+b,0)
 const joint=walk.at(-2)
 const branch=lanes.find(l=>l.p.some(p=>distance(p,joint)===0))
 const cut=p=>p.map((v,i)=>joint[i]+(v-joint[i])*25/distance(joint,p))
 const cross=[cut(branch.p[0]),joint,cut(branch.p.at(-1))]
 const at=(s,offset=0)=>{
   let d=s-start,i=0
   while(i<lengths.length-1&&d>lengths[i])d-=lengths[i++]
   const [x,z]=walk[i],a=Math.atan2(walk[i+1][1]-z,walk[i+1][0]-x)
   return {x:x+d*Math.cos(a)-offset*Math.sin(a),z:z+d*Math.sin(a)+offset*Math.cos(a),a}
 }
 const locate=([x,z])=>{
   let best={dist:Infinity},s=start
   lengths.forEach((l,i)=>{
     const [u,v]=walk[i],dx=(walk[i+1][0]-u)/l,dz=(walk[i+1][1]-v)/l
     const t=Math.max(0,Math.min(l,(x-u)*dx+(z-v)*dz))
     const dist=Math.hypot(x-u-t*dx,z-v-t*dz)
     if(dist<best.dist)best={dist,s:s+t,side:Math.sign((z-v)*dx-(x-u)*dz)}
     s+=l
   })
   return best
 }
 const onCross=point=>{
   if(locate(point).dist<=5.5)return false
   return [cross[0],cross[2]].some(end=>{
     const dx=end[0]-joint[0],dz=end[1]-joint[1]
     const x=point[0]-joint[0],z=point[1]-joint[1]
     const t=(x*dx+z*dz)/(dx*dx+dz*dz)
     return t>=0&&t<=1&&Math.hypot(x-t*dx,z-t*dz)<=5.5
   })
 }
 const ends=[],gates=[]
 for(const path of [walk,cross]){
   for(const [p,q] of [[path[0],path[1]],[path.at(-1),path.at(-2)]])
     ends.push([...p,Math.atan2(p[1]-q[1],p[0]-q[0]),1])
 }
 for(const {p} of lanes){
   if(p===branch.p)continue
   for(let i=1;i<p.length;i++){
     for(const [a,b] of [[p[i-1],p[i]],[p[i],p[i-1]]]){
       if(locate(a).dist>1||locate(b).dist<2)continue
       const l=distance(a,b),dx=(b[0]-a[0])/l,dz=(b[1]-a[1])/l
       const mid=[a[0]+dx*9,a[1]+dz*9]
       if([-3,3].some(k=>locate([mid[0]+dz*k,mid[1]-dx*k]).dist<5.6))continue
       gates.push({p:[mid[0]-dz*3,mid[1]+dx*3,mid[0]+dz*3,mid[1]-dx*3]})
     }
   }
 }
 const idx={ends,gates,line:walk,mist:[23,15],walk:[walk,cross].map(p=>[5.5,...p.flat()]),
   box:[-115,-66,173,104],chunks:[],places:[],stops:[],route:[],rail:[],sky:[]}
 const nearEnd=({x,z},radius=12)=>ends.some(([u,v])=>Math.hypot(x-u,z-v)<radius)
 return {onCross,at,locate,start,end,cross,idx,walk,nearEnd}
}
export function clear(s,side,r=0){
 return [[100,112,0],[150,160,1],[225,235,-1],[345,368,1],[395,400,0]]
   .every(([a,b,k])=>k&&k!==side||s+r<a||s-r>b)
}

export const lane=3,drain=3.5,stallEdge=3.72
export function layout(road,data){
 const junctions=data.lanes.flatMap(l=>l.p.map(p=>road.locate(p)).filter(p=>p.dist<1).map(p=>p.s))
 const passages=[]
 for(let s=road.start+21;s<385;s+=22)passages.push(s)
 const gap=(s,side,r=0)=>!clear(s,side,r)||junctions.some(j=>Math.abs(j-s)<4.8+r)||
   passages.some(j=>Math.abs(j-s)<1+r-1e-5)
 const posts=[]
 for(const side of [-1,1])for(let s=road.start+1.5;s<389;s+=1.5){
   if(!gap(s,side,.05))posts.push({s,side,p:road.at(s,side*lane)})
 }
 // Project the actual wall segments across each bay, including oblique corners.
 const edges=data.buildings.flatMap(({r})=>r.slice(1).map((b,i)=>[r[i],b]))
 function frontage(s,side){
   const {x,z,a}=road.at(s),c=Math.cos(a),t=Math.sin(a)
   const project=([u,v])=>[(u-x)*c+(v-z)*t,side*((v-z)*c-(u-x)*t)]
   let nearest=8
   for(const [a,b] of edges){
     const [u,d]=project(a),[v,e]=project(b)
     if(Math.min(u,v)>1||Math.max(u,v)<-1||Math.max(d,e)<0)continue
     const at=x=>d+(e-d)*Math.max(0,Math.min(1,(x-u)/(v-u||1)))
     nearest=Math.min(nearest,at(-1),at(1),Math.max(d,e)<8?Math.max(0,Math.min(d,e)):8)
   }
   return nearest
 }
 return {posts,gap,passages,junctions,frontage}
}
