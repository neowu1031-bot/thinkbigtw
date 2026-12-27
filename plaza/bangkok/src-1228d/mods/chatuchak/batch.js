import * as T from 'three'
import {fx} from '../../core/fx.js'

export function batches(scene,low) {
  const shapes={
    box:new T.BoxGeometry(), panel:new T.PlaneGeometry(),
    pot:new T.CylinderGeometry(.5,.34,1,low?4:8),
    disc:new T.CylinderGeometry(.5,.5,1,low?4:7),
    ball:new T.SphereGeometry(.5,low?4:7,low?2:5),
    leaf:new T.OctahedronGeometry(.5),
    rim:new T.TorusGeometry(.45,.05,3,low?6:8),
    cloth:new T.PlaneGeometry(1,1,low?3:6,2)
  }
  const cloth=shapes.cloth.attributes.position
  for(let i=0;i<cloth.count;i++){
    const x=cloth.getX(i),y=cloth.getY(i)
    cloth.setZ(i,.035*Math.cos(x*21)+.08*(x*x-.25)+.02*Math.sin(y*6+x*9))
  }
  shapes.cloth.computeVertexNormals()
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=256
  const ctx=canvas.getContext('2d')
  ctx.fillStyle='#a09989'
  ctx.fillRect(0,0,256,256)
  ctx.fillStyle='#554c42'
  for(let i=0;i<256;i+=6){
    ctx.fillRect(i,0,1,256)
    ctx.fillRect(0,i,256,1)
  }
  for(let j=0;j<4;j++)for(let i=0;i<5;i++){
    const x=6+i*50,y=5+j*63
    ctx.fillStyle='#342a27'
    ctx.fillRect(x+8,y+48,25,3)
    ctx.fillStyle=['#ffebbd','#ff9b7e','#8bc3fc','#f9bd41','#e4eade','#b3e2c6'][(i+3*j)%6]
    ctx.save()
    ctx.translate(x,y)
    ctx.beginPath()
    ctx.moveTo(14,4)
    ctx.quadraticCurveTo(20,16,26,4)
    for(const point of [[35,9],[42,21],[34,26],[31,20],[32,48],[8,48],[9,20],[6,26],[-2,21],[5,9]])ctx.lineTo(...point)
    ctx.closePath()
    ctx.fill()
    ctx.restore()
  }
  const map=new T.CanvasTexture(canvas)
  map.colorSpace=T.SRGBColorSpace
  const materials={
    rack:fx(new T.MeshStandardMaterial({map,side:T.DoubleSide}),{key:'rack'}),
    plain:fx(new T.MeshStandardMaterial({roughness:.83,side:T.DoubleSide}),{key:'market'}),
    glow:fx(new T.MeshStandardMaterial({emissive:0xffedc6,side:T.DoubleSide}),{key:'marketLight'}),
    shutter:fx(new T.MeshStandardMaterial({side:T.DoubleSide}),{
      key:'marketRoll',fMap:'diffuseColor.rgb*=.76+.24*cos(vFxW.y*99.);'
    })
  }
  const groups=new Map()
  let base=new T.Matrix4(), phase='always'
  function frame([x,z,a=0],state='always'){
    base.makeRotationY(-a).setPosition(x,0,z)
    phase=state
  }
  function add(type,color,x,y,z,w,h,d,rx=0,ry=0,rz=0,finish='plain'){
    const key=[phase,type,finish].join('/')
    if(!groups.has(key))groups.set(key,{type,phase,finish,items:[]})
    const m=new T.Matrix4().makeRotationFromEuler(new T.Euler(rx,ry,rz,'YXZ'))
    m.scale(new T.Vector3(w,h,d)).setPosition(x,y,z).premultiply(base)
    groups.get(key).items.push([m,new T.Color(color)])
  }
  function build(){
    return Array.from(groups.values(),({type,phase,finish,items})=>{
      const mesh=new T.InstancedMesh(shapes[type],materials[finish],items.length)
      items.forEach(([m,c],i)=>{mesh.setMatrixAt(i,m);mesh.setColorAt(i,c)})
      scene.add(mesh)
      return {mesh,phase}
    })
  }
  return {frame,add,build,materials}
}
