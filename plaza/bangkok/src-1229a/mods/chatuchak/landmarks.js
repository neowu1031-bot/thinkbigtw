import * as T from 'three'
import {tukGeo} from '../../mods/tuk.js'
import {vehMat} from '../life.js'
import {tower} from './route.js'

const ivory=0xece3cb,trim=0xb99352,steel=0x486060,ink=0x252e34
export function landmarks(scene,world,batch,low){
  const {frame,add}=batch
  frame([57.55,-237,-.10])
  for(const side of [-1,1]){
    const x=57.55+side*3.98,z=-237-side*.4
    world.W.add([x-.2,z],[x+.2,z],'arch')
    add('box',steel,side*4,1.83,0,.19,3.66,.24)
    add('box',steel,side*4,.26,0,.42,.52,.48)
  }
  const point=(r,a)=>new T.Vector3(r*Math.cos(a),3.6+r*.43*Math.sin(a),0)
  const truss=new T.Group()
  truss.position.set(57.55,0,-237)
  truss.rotation.y=.1
  scene.add(truss)
  const pipe=new T.CylinderGeometry(.042,.042,1,6)
  const pipes=new T.InstancedMesh(pipe,batch.materials.plain,72)
  truss.add(pipes)
  let id=0
  for(let j=0;j<24;j++){
    const a=j*Math.PI/24,b=(j+1)*Math.PI/24
    for(const [u,v] of [[4,4],[3.76,3.76],j%2?[4,3.76]:[3.76,4]]){
      const start=point(u,a),end=point(v,b),delta=end.clone().sub(start)
      const q=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),delta.clone().normalize())
      pipes.setMatrixAt(id,new T.Matrix4().compose(start.lerp(end,.5),q,new T.Vector3(1,delta.length()+.04,1)))
      pipes.setColorAt(id++,new T.Color(steel))
    }
  }
  const geo=tukGeo(low?2:1)
  geo.setAttribute('iF',new T.InstancedBufferAttribute(new Float32Array([1]),1))
  const tuk=new T.InstancedMesh(geo,vehMat(),1)
  tuk.setMatrixAt(0,new T.Matrix4())
  tuk.setColorAt(0,new T.Color(0xc9402f))
  tuk.position.set(61.1,0,-239.2)
  tuk.rotation.y=-1.46
  scene.add(tuk)
  frame(tower)
  const corners=[[-2,-2],[2,-2],[2,2],[-2,2]].map(([x,z])=>[tower[0]+x,tower[1]+z])
  corners.forEach((a,i)=>world.W.add(a,corners[(i+1)%4],'tower'))
  for(const [y,w,h,c] of [[.2,4,.4,0x837967],[.5,3.7,.2,ivory],[1.7,3.3,2.2,ivory],
    [3,3.6,.35,trim],[6.2,2.65,6.1,ivory],[9.4,3.5,.34,trim],[10.95,3.3,2.8,ivory],
    [12.45,3.8,.22,trim],[12.8,3.4,.5,steel],[13.3,2.8,.5,steel],[13.8,1.9,.5,steel]]){
    add('box',c,0,y,0,w,h,w)
  }
  add('pot',trim,0,14.7,0,.1,1.4,1.2,Math.PI)
  for(const y of [3.32,9.68,12.22])add('box',0xfffdf5,0,y,0,3.65,.16,3.65)
  for(let i=0;i<4;i++)add('box',i%2?trim:ivory,0,14.12+i*.16,0,1.74-i*.4,.16,1.74-i*.4)
  add('box',trim,0,15.67,0,.055,.7,.055)
  const hands=[]
  const dial=new T.CircleGeometry(1,64)
  const marks=new T.BoxGeometry(1,1,1)
  const dark=new T.MeshBasicMaterial({color:ink})
  const paper=new T.MeshBasicMaterial({color:ivory})
  for(let i=0;i<4;i++){
    const a=i*Math.PI/2
    frame([...tower,a])
    for(const side of [-1,1])add('box',trim,side*1.31,6.2,1.34,.16,6.1,.18)
    const face=new T.Group()
    face.position.set(tower[0]-1.82*Math.sin(a),10.95,tower[1]+1.82*Math.cos(a))
    face.rotation.y=-a
    scene.add(face)
    for(const [radius,material] of [[1.28,dark],[1.185,paper]]){
      const plate=new T.Mesh(dial,material)
      plate.scale.setScalar(radius)
      plate.position.z=material===dark?-.08:-.06
      face.add(plate)
    }
    const ticks=new T.InstancedMesh(marks,dark,60)
    for(let j=0;j<60;j++){
      const angle=j*Math.PI/30
      const major=j%5===0
      const matrix=new T.Matrix4().makeRotationZ(-angle)
      matrix.scale(new T.Vector3(major?.065:.024,major?.19:.075,.012))
      matrix.setPosition(1.04*Math.sin(angle),1.04*Math.cos(angle),-.04)
      ticks.setMatrixAt(j,matrix)
    }
    face.add(ticks)
    hands.push([.64,.94].map((length,j)=>{
      const hand=new T.Mesh(new T.BoxGeometry(j?.055:.09,length,.04),batch.materials.plain.clone())
      hand.material.color.set(ink)
      hand.geometry.translate(0,length/2,j*.045)
      face.add(hand)
      return hand
    }))
  }
  return hands
}
