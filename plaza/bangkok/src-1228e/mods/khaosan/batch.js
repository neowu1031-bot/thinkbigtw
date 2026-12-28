import * as T from 'three'
import {Geo} from '../../core/geo.js'
import {fx} from '../../core/fx.js'
import {atlas} from './art.js'
const cube=new T.BoxGeometry()
const panel=new T.PlaneGeometry()
const bell=new T.CylinderGeometry(.24,.5,1,10)
export const ink=0x353338,metal=0xb4afa5,cream=0xffe6b3
export const colors=[0xca5144,0xd89b39,0x346f96,0x398678,0xca6681,0x715f9b]
export function batch(scene,phone){
 const groups=new Map(),faces=new Geo()
 const round=new T.CylinderGeometry(.5,.5,1,phone?6:12,1,true)
 const cap=new T.CylinderGeometry(.5,.5,1,phone?6:12)
 const band=new T.CylinderGeometry(.5,.5,1,phone?5:12,1,true)
 const near=[]
 const signs=[],boards=[]
 function box(p,x,y,z,w,h,d,color,key='fixed',tilt=0,shape=cube){
   if(key.startsWith('sign')){
     shape=panel
     signs.push(+key.slice(4))
     key='sign'
   }
   if(phone&&key==='detail')key='near'
   if(phone&&shape===cube&&key==='fixed'&&d<.25&&w>.15&&h<.38)key='near'
   if(phone&&shape===cube&&((key==='fixed'&&d<=.12&&w>.3&&h>.3)||(key==='near'&&d<=.06&&w>.04&&h>.04))){
     shape=panel
     key=key==='near'?'nearPanels':'panels'
     z+=d/2
   }
   if(phone&&key.endsWith('detail')&&d<.13&&w>.04&&h>.04){
     shape=panel
     key+='Flat'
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
   const lit=fx(new T.MeshStandardMaterial({roughness:.78}),{
     key:'streetProps',
     fMap:`vec3 pos=vFxW;
       float worn=vn(pos.xz*4.+pos.y*.38);
       diffuseColor.rgb*=.88+.22*worn;
       float damp=vn(pos.xz*1.5+pos.y*.26);
       diffuseColor.rgb*=1.-.18*smoothstep(.55,.88,damp)*exp(-pos.y*.24);`
   })
   lit.side=T.DoubleSide
   const glow=fx(new T.MeshBasicMaterial(),{key:'shopLight'})
   const signMaterial=fx(new T.MeshBasicMaterial({map:atlas(boards,phone)}),{key:'boards'})
   const glass=fx(new T.MeshStandardMaterial({transparent:true,opacity:.42,depthWrite:false,roughness:.18,metalness:.17}),{key:'glass'})
   const steel=fx(new T.MeshStandardMaterial({metalness:.62,roughness:.33}),{key:'steel'})
   for(const [key,items] of groups){
     const bright=key.startsWith('light')
     const material=key==='sign'?signMaterial:bright?glow:key==='steel'?steel:key.endsWith('glass')?glass:lit
     let geometry=items[0][2]
     if(key==='sign'){
       const uv=geometry.clone()
       uv.setAttribute('tile',new T.InstancedBufferAttribute(new Float32Array(signs),1))
       const compile=signMaterial.onBeforeCompile
       signMaterial.onBeforeCompile=shader=>{
         compile(shader)
         shader.vertexShader=shader.vertexShader.replace('#include <common>','#include <common>\nin float tile;')
           .replace('#include <uv_vertex>',`#include <uv_vertex>
             vMapUv=(vec2(mod(tile,15.),16.-floor(tile/15.))+.012+.976*uv)/vec2(15.,17.);`)
       }
       geometry=uv
     }
     const mesh=new T.InstancedMesh(geometry,material,items.length)
     mesh.receiveShadow=!bright&&key!=='sign'
     mesh.castShadow=!phone&&(key==='fixed'||key==='pole'||key==='steel')
     mesh.name=key
     if(key.startsWith('near')){
       near.push({mesh,items})
       mesh.count=0
     }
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
       float streak=vn(p.xz*8.+p.y*.21);
       diffuseColor.rgb*=1.-.25*smoothstep(.6,.88,streak);
       diffuseColor.rgb*=.91+.14*mottling-.25*damp*exp(-p.y*.8);`
   })
   const shell=new T.Mesh(faces.build(),plaster)
   shell.castShadow=!phone
   shell.receiveShadow=true
   scene.add(shell)
   let lastX=Infinity,lastZ=Infinity
   function detail(eye){
     if(eye&&Math.hypot(eye.x-lastX,eye.z-lastZ)<.65)return
     lastX=eye?.x??Infinity
     lastZ=eye?.z??Infinity
     for(const {mesh,items} of near){
       mesh.count=0
       if(!eye)continue
       for(const [matrix,color] of items){
         const e=matrix.elements
         if((e[12]-eye.x)**2+(e[14]-eye.z)**2>15**2)continue
         mesh.setMatrixAt(mesh.count,matrix)
         mesh.setColorAt(mesh.count++,new T.Color(color))
       }
       mesh.instanceMatrix.needsUpdate=mesh.instanceColor.needsUpdate=true
       mesh.frustumCulled=false
     }
   }
   return {meshes,glow,lit,detail}
 }
 const disc=(p,x,y,z,w,h,d,color,key)=>box(p,x,y,z,w,h,d,color,key,0,key==='bell'?bell:key==='reflector'?band:key==='steel'||key==='lightLamp'?cap:round)
 return {box,disc,faces,finish,boards}
}
export function offset(p,x,z){
 return {x:p.x+x*Math.cos(p.a)-z*Math.sin(p.a),z:p.z+x*Math.sin(p.a)+z*Math.cos(p.a),a:p.a}
}
