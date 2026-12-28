import * as T from 'three'
const dark=0x333637,cedar=0x8b613f
export function street(road,batch,W){
 const {put,phone}=batch
 const mid=road.at(17.5)
 const block=(s,y,d,...args)=>put(mid,s-17.5,y,d,...args)
 block(17.5,.055,0,95,.028,3.92,0x50504e,'box','floor')
 // Recessed shop fronts have a continuous paved apron up to the footprint.
 for(const k of road.sides){
  const strips=k===1?[[-30,65]]:[[-30,-2.6],[2.6,30.4],[35.6,65]]
  for(const [start,end] of strips)
   block((start+end)/2,.11,k*18.72,end-start,.15,30.56,0x958b7c,'box','floor')
  if(k<0)for(const s of [0,33])
   block(s,.11,-3.46,5.2,.15,.04,0x958b7c,'box','floor')
  const path=d=>W.add(road.point(-30,k*d),road.point(65,k*d),'curb')
  path(1.96)
  path(3.32)
  block(17.5,.12,k*2.7,95,.16,1.48,0xa49784,'box','floor')
  block(17.5,.13,k*2.02,95,.16,.15,0xbeb3a1,'box','floor')
  for(let i=0;i<190;i++){
   const s=-29.75+i*.5
   block(s,.203,k*2.76,.014,.006,1.33,0x6b6058,'box','floor')
   if(i%2===0)block(s,.201,k*2.5,.49,.005,.48,0x938775,'box','floor')
   if(i%12===0){
    block(s,.072,k*1.77,.46,.011,.29,dark)
    for(let j=-4;j<=4;j++)block(s+j*.046,.08,k*1.77,.019,.009,.26,0x797874)
   }
  }
  for(const d of [2.48,2.97])block(17.5,.205,k*d,95,.004,.012,0x72665a)
  for(const s of [-25,-12,6,19,40,55,62]){
   const p=road.at(s,k*3.53)
   put(p,0,.42,0,.47,.45,.47,0x9e5a3c,'pot')
   put(p,0,.65,0,.51,.065,.51,0xb67953,'pot')
   for(let j=0;j<9;j++){
    const angle=j*2.4
    put(p,.14*Math.cos(angle),.91+j*.03,.14*Math.sin(angle),.13,.58,.1,
     [0x4d6936,0x719149,0x36573b][j%3],'leaf','street',.32*Math.sin(angle),-.63*Math.cos(angle))
   }
  }
 }
 const poles=[-29,-16,-3,11,26,42,55,64]
 for(const s of poles){
  block(s,3.68,3.66,.17,7.16,.17,0x77736a)
  block(s,6.57,3.66,.13,.12,1.13,dark)
  for(let i=0;i<4;i++)block(s,6.75,3.26+i*.24,.11,.26,.12,0xaca798,'pot')
 }
 for(let i=1;i<poles.length;i++){
  const s=poles[i-1],span=poles[i]-s
  for(let j=0;j<(phone?4:7);j++){
   const sag=.47+j*.075
   for(let u=0;u<12;u++){
    const f=(u+.5)/12,slope=4*sag*(2*f-1)/span
    block(s+span*f,6.83-4*sag*f*(1-f),3.26+j*.12,
     span/12*Math.hypot(1,slope)+.015,.027,.026,dark,'box','street',0,Math.atan(slope))
   }
  }
 }
 for(const s of [-16,11,42,55])block(s,6.1,0,.036,.036,7.3,dark)
}

export function goods(road,stalls,scene,phone){
 const cart=new T.BoxGeometry(),bag=new T.SphereGeometry(.5,9,7)
 const bowl=new T.CylinderGeometry(.5,.35,1,10)
 const wheel=new T.CylinderGeometry(.5,.5,1,12)
 for(const stall of stalls){
  const {s,side,cafe}=stall
  const group=stall.group=new T.Group()
  const p=road.at(s,side*(cafe?3.49:3.75))
  group.position.set(p.x,.2,p.z)
  group.rotation.y=-p.a+(side>0?Math.PI:0)
  scene.add(group)
  function item(shape,x,y,z,w,h,d,color,angle=0){
   const mesh=new T.Mesh(shape,new T.MeshStandardMaterial({color}))
   mesh.position.set(x,y,z)
   mesh.scale.set(w,h,d)
   mesh.rotation.x=angle
   group.add(mesh)
  }
  if(cafe){
   item(bowl,0,.65,0,.55,.06,.55,cedar)
   item(bowl,0,.32,0,.12,.64,.12,dark)
   item(bowl,0,.76,0,.15,.14,.15,0xf6e1bf)
   item(bowl,0,.835,0,.12,.01,.12,0x572c18)
   continue
  }
  for(const k of [-1,1]){
   item(wheel,k*.56,.22,0,.44,.08,.44,dark,Math.PI/2)
   item(wheel,k*.56,.22,.05,.23,.03,.23,0xaaa291,Math.PI/2)
   item(cart,k*.7,.56,0,.06,.44,.5,cedar)
  }
  item(cart,0,.43,0,1.54,.12,.51,cedar)
  item(cart,0,.72,0,1.53,.08,.52,0xb28a58)
  item(cart,.9,.74,0,.36,.04,.04,dark)
  for(let i=0;i<4;i++){
   const x=(i-1.5)*.35
   item(bowl,x,.84,0,.31,.16,.31,0xc0a17e)
   item(bag,x,.925,0,.29,.14,.29,[0xbd5825,0xe9a62b,0x66412f,0x9d763a][i])
  }
  for(let i=0;i<3;i++){
   const x=-1.14-i*.43
   item(bag,x,.32,0,.48,.64,.53,0xb99a6b)
   item(bowl,x,.64,0,.18,.09,.18,0x846541)
   item(bag,x,.71,0,.24,.12,.22,0xc7aa7b)
  }
 }
}
