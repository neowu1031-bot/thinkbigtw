import * as T from 'three'
import {fx} from '../../core/fx.js'

export const wear=`
 vec2 grain=vec2(vFxW.x+vFxW.z*.74,vFxW.y+vFxW.z*.43);
 float dust=vn(grain*3.)*.55+vn(grain*13.)*.3+vn(grain*57.)*.15;
 float leak=vn(grain*vec2(8.,.54))*exp(-vFxW.y*.22);
 diffuseColor.rgb*=.8+.34*dust-.24*leak;
`
export const plaster=wear+`
 float flakes=vn(grain*1.6)+.32*vn(grain*8.)+.14*vn(grain*35.);
 float old=smoothstep(.86,.92,flakes+.22*exp(-vFxW.y));
 diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.23,.15,.09)*(.7+dust*.5),old);
`
export const wet=`
 float puddle=smoothstep(.29,.55,vn(vFxW.xz*1.3));
 diffuseColor.rgb*=1.-uWet*(.28+.2*puddle);
`
export function batch(scene,phone){
 const shapes={
  box:new T.BoxGeometry(),slat:new T.PlaneGeometry(),
  pot:new T.CylinderGeometry(.5,.36,1,8),
  bulb:new T.SphereGeometry(.5,8,5),
  bag:new T.SphereGeometry(.5,phone?7:10,6),
  wheel:new T.CylinderGeometry(.5,.5,1,12),
  leaf:new T.SphereGeometry(.5,5,3)
 }
 const groups=new Map()
 const light={value:0}
 function put(p,x,y,z,w,h,d,color,shape='box',kind='street',rx=0,rz=0){
  const c=Math.cos(p.a),s=Math.sin(p.a)
  const m=new T.Matrix4().makeRotationFromEuler(new T.Euler(rx,-p.a,rz,'YXZ'))
  m.scale(new T.Vector3(w,h,d)).setPosition(p.x+c*x-s*z,y,p.z+s*x+c*z)
  const key=kind+':'+shape
  if(!groups.has(key))groups.set(key,{kind,shape,items:[]})
  groups.get(key).items.push([m,new T.Color(color)])
 }
 function finish(){
  const meshes={}
  for(const [key,{kind,shape,items}] of groups){
   const luminous=kind==='lamp'
   const floor=kind==='floor'
   const material=fx(new T.MeshStandardMaterial({side:T.DoubleSide,roughness:.76}),{
    key:'songwat'+kind,
    fMap:wear+(floor?wet:''),
    fRough:floor?'roughnessFactor=mix(.86,.19,uWet);':'',
    fEnd:floor?`
     if(uWet>.05 && uReflOn>.5){
      vec4 reflection=uReflM*vec4(vFxW.x,0.,vFxW.z,1.);
      vec2 uvWet=reflection.xy/reflection.w;
      vec2 ripple=vec2(vn(vFxW.xz*8.),vn(vFxW.xz*9.+3.))-.5;
      vec3 gloss=texture2D(uRefl,uvWet+ripple*.012).rgb;
      float fresnel=pow(1.-max(0.,normalize(-vFxView).y),4.);
      outgoingLight=mix(outgoingLight,gloss,uWet*(.08+.58*fresnel));
     }
    `:'',
    fPars:luminous?'uniform float shopLight;':'',
    fEmis:luminous?'totalEmissiveRadiance+=diffuseColor.rgb*shopLight*2.4;':''
   })
   if(luminous){
    const setup=material.onBeforeCompile
    material.onBeforeCompile=shader=>{setup(shader);shader.uniforms.shopLight=light}
   }
   const mesh=new T.InstancedMesh(shapes[shape],material,items.length)
   items.forEach(([m,color],i)=>{mesh.setMatrixAt(i,m);mesh.setColorAt(i,color)})
   mesh.receiveShadow=true
   mesh.castShadow=!phone&&!floor&&shape==='box'
   if(!floor)mesh.layers.enable(1)
   scene.add(mesh)
   meshes[key]=mesh
  }
  return meshes
 }
 return {put,finish,light,phone}
}
