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
 return {at,locate,start,end,cross,idx,walk}
}
export function clear(s,side,r=0){
 return [[100,112,0],[150,160,1],[225,235,-1],[345,368,1],[395,400,0]]
   .every(([a,b,k])=>k&&k!==side||s+r<a||s-r>b)
}
