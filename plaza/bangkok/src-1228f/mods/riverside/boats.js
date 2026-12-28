import * as T from 'three'
import {bank,channel,batch,lamp,lifecycle} from './shared.js'
export function schedule(ms){
  const hour=new Date(ms+7*3600000).getUTCHours()
  const open=hour>=6&&hour<23
  return {longtail:open,ferry:open,dinner:open,barge:open&&hour<22}
}
function vessel(kind,L,W){
  const {box,rod,add,finish}=batch()
  const cargo=kind==='barge'||kind==='launch', small=kind==='longtail'
  const h=small?.48:cargo?1:1.24
  const shape=new T.Shape()
  shape.moveTo(-W*.43,-L*.5)
  shape.lineTo(W*.43,-L*.5)
  shape.lineTo(W*.5,L*.26)
  shape.quadraticCurveTo(W*.46,L*.42,0,L*.5)
  shape.quadraticCurveTo(-W*.46,L*.42,-W*.5,L*.26)
  shape.closePath()
  const hull=new T.ExtrudeGeometry(shape,{depth:h+.28,bevelThickness:.08,bevelSize:.065,bevelSegments:1,curveSegments:5})
  add(hull,small?0xbf6139:cargo?0x444c51:0x254568,0,h,0,new T.Quaternion().setFromAxisAngle(new T.Vector3(1,0,0),Math.PI/2))
  for(const s of [-1,1]){
    box(cargo?0x222729:0xf1b869,s*W*.46,h, -L*.1,.12,.14,L*.73)
    box(lamp,s*W*.39,h+.16,L*.26,.13,.14,.2)
  }
  if(small){
    rod(0xd49850,[0,h,L*.36],[0,1.32,L*.52],.1)
    box(0x393e42,0,.91,-4,.78,.68,.94)
    rod(0x848583,[0,1,-4],[0,-.21,-7.9],.07)
    for(let i=-2;i<=2;i++)box(0xaa7546,0,.62,i*1.1,1.55,.16,.32)
    for(const s of [-1,1])for(const z of [-2,2])rod(0xa88766,[s*.8,h,z],[s*.8,1.82,z],.04)
    box(0x20898b,0,1.83,0,1.94,.12,4.6)
  }else if(kind==='barge'){
    for(let i=-2;i<=2;i++)box(0x795c4a,0,1.48,i*5,W*.78,.92,4.84)
    box(0xcdcdc5,0,2,-L*.39,5,2,4)
    box(0x283748,0,2.64,-L*.39,5.1,.53,4.1)
  }else if(!cargo){
    const dinner=kind==='dinner'
    for(let i=0;i<(dinner?2:1);i++){
      const y=h+i*2.32, len=L*(.72-i*.12)
      box(0xe8e8dc,0,y+1.2,-2,W*.8,2.22,len)
      box(0xeee5d4,0,y+2.3,-2,W*.95,.19,len+1)
      for(const s of [-1,1]){
        box(lamp,s*W*.475,y+2.26,-2,.07,.09,len+.9)
        for(let j=1;j<len-1;j+=1.55)
          box(dinner||j%3<1.6?lamp:0x39576a,s*W*.402,y+1.37,j-len/2-2,.09,1.18,1.32)
      }
    }
    box(0xffffff,0,h+1.22,L*.31,W*.54,2.24,2.5)
    box(0x344657,0,h+1.66,L*.31,W*.56,.81,2.6)
    rod(0xbbbbbb,[0,h,L*.31],[0,h+3.6,L*.31],.08)
    box(lamp,0,h+3.6,L*.31,.22,.2,.2)
  }
  return finish()
}
export function create(scene,{launches=[],now=Date.now,closed=()=>false}={}){
  // 15020 fixed triangles plus 148 per launch.
  if(launches.length>709)throw new RangeError('Triangle budget exceeded')
  const root=new T.Group()
  const traffic=[
    ['longtail',11,2,62,36,3.3],['ferry',26,5,22,114,-3],
    ['dinner',45,10,-27,232,1.7],['barge',41,9,-67,356,-1.2]
  ].map(([kind,l,w,lane,start,speed])=>{
    const mesh=vessel(kind,l,w)
    mesh.name=kind
    root.add(mesh)
    return {mesh,kind,lane,start,speed}
  })
  const pose=new T.Object3D()
  let fleet
  if(launches.length){
    const model=vessel('launch',25,8)
    fleet=new T.InstancedMesh(model.geometry,model.material,launches.length)
    fleet.frustumCulled=false
    root.add(fleet)
  }
  function update(_,t){
    const ms=now(),active=schedule(ms),off=closed(ms)
    if(fleet)fleet.visible=off
    const seconds=T.MathUtils.euclideanModulo(ms/1000+7*3600,86400)
    for(const {mesh,kind,lane,start,speed} of traffic){
      mesh.visible=active[kind]&&!off
      if(!mesh.visible)continue
      // Freeze loop phase at the start of the final ten minutes.
      const remaining=(kind==='barge'?22:23)*3600-seconds
      const elapsed=Math.max(0,600-remaining)
      const origin=T.MathUtils.euclideanModulo(start+speed*(seconds-elapsed)+800,1600)-800
      const offset=origin+(Math.sign(speed)*920-origin)*Math.min(1,elapsed/590)
      if(Math.abs(offset)>=915){mesh.visible=false;continue}
      const z=bank[1]+offset
      mesh.position.set(channel(z)+lane,.09*Math.sin(t*1.3+lane),z)
      mesh.rotation.set(.006*Math.sin(t+lane),Math.atan2(channel(z+1)-channel(z-1),2)+(speed<0?Math.PI:0),.018*Math.cos(t*1.1+lane),'YXZ')
    }
    launches.forEach(({x,z,yaw=0},i)=>{
      pose.position.set(x,.052*Math.sin(t+i),z)
      pose.rotation.set(0,yaw,.008*Math.cos(t+i))
      pose.updateMatrix()
      fleet.setMatrixAt(i,pose.matrix)
    })
    if(fleet)fleet.instanceMatrix.needsUpdate=true
  }
  update(0,0)
  const api=lifecycle(scene,root,update)
  return {...api,dispose(){api.dispose();fleet?.dispose();fleet=null}}
}
