import * as T from 'three'
import {Geo} from '../../core/geo.js'
import {fx} from '../../core/fx.js'
import {art} from './art.js'
const cube=new T.BoxGeometry()
const panel=new T.PlaneGeometry()
const round=new T.CylinderGeometry(.5,.5,1,12)
export const ink=0x353338,metal=0xb4afa5,cream=0xffe6b3
export const colors=[0xca5144,0xd89b39,0x346f96,0x398678,0xca6681,0x715f9b]
export function batch(scene,phone){
 const groups=new Map(),faces=new Geo()
 function box(p,x,y,z,w,h,d,color,key='fixed',tilt=0,shape=cube){
   if(key.startsWith('sign'))shape=panel
   if(phone&&shape===cube&&d<=.12&&w>.3&&h>.3&&key==='fixed'){
     shape=panel
     key='panels'
     z+=d/2
   }
   const c=Math.cos(p.a),s=Math.sin(p.a)
   const matrix=new T.Matrix4().makeRotationFromEuler(new T.Euler(tilt,-p.a,0,'YXZ'))
   matrix.scale(new T.Vector3(w,h,d)).setPosition(p.x+x*c-z*s,y,p.z+x*s+z*c)
   if(!groups.has(key))groups.set(key,[])
   groups.get(key).push([matrix,color,shape])
 }
 function finish(){
   const meshes=new Map()
   const lit=fx(new T.MeshStandardMaterial({roughness:.78}),{key:'streetProps'})
   lit.side=T.DoubleSide
   const glow=new T.MeshBasicMaterial()
   for(const [key,items] of groups){
     const bright=key.startsWith('light')
     const material=key.startsWith('sign')?new T.MeshBasicMaterial({map:key==='signBowl'?art(0,false):art(+key.slice(4)),side:T.DoubleSide}):bright?glow:lit
     const mesh=new T.InstancedMesh(items[0][2],material,items.length)
     items.forEach(([m,c],i)=>{
       mesh.setMatrixAt(i,m)
       mesh.setColorAt(i,new T.Color(c))
     })
     scene.add(mesh)
     meshes.set(key,mesh)
   }
   const plaster=fx(new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide}),{
     key:'plaster',
     fMap:`vec3 p=vFxW;
       float mottling=vn(p.xz*2.+p.y*.45);
       float damp=vn(p.xz*5.+p.y*.27);
       diffuseColor.rgb*=.91+.14*mottling-.25*damp*exp(-p.y*.8);`
   })
   const shell=new T.Mesh(faces.build(),plaster)
   scene.add(shell)
   return {meshes,glow,lit}
 }
 const disc=(p,x,y,z,w,h,d,color,key)=>box(p,x,y,z,w,h,d,color,key,0,round)
 return {box,disc,faces,finish}
}
export function offset(p,x,z){
 return {x:p.x+x*Math.cos(p.a)-z*Math.sin(p.a),z:p.z+x*Math.sin(p.a)+z*Math.cos(p.a),a:p.a}
}
