import * as T from 'three'
import {carGeo} from '../life.js'
export function traffic(scene,road,material,low){
 const geometry=carGeo(0,low)
 const cars=Array.from({length:low?4:7},(_,i)=>{
   const mat=material.clone()
   mat.onBeforeCompile=material.onBeforeCompile
   mat.customProgramCacheKey=material.customProgramCacheKey
   mat.transparent=true
   mat.color.set([0x78848c,0xc5c1ba,0x455875,0x7b4939][i%4])
   const mesh=new T.Mesh(geometry,mat)
   scene.add(mesh)
   return mesh
 })
 return (seconds,hour)=>{
   for(const [i,mesh] of cars.entries()){
     const sign=i%2?1:-1
     const lane=sign*(i%3===0?3.85:6.2)
     const s=23+(seconds*(i%3+4.4)+i*19)%134
     const p=road.at(sign>0?s:180-s,lane)
     mesh.position.set(p.x,.01,p.z)
     mesh.rotation.y=-p.a+(sign<0?Math.PI:0)
     mesh.material.opacity=Math.min(1,(s-23)/8,(157-s)/8)
     mesh.visible=hour>=7&&hour<22||i<2
   }
 }
}
