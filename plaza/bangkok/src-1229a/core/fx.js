 
import * as T from 'three';
export const U={uTime:{value:0},uNight:{value:0}, uGen:{value:0}, uWind:{value:new T.Vector3(-.6,.8,1.5)},uWet:{value:0},uSunDir:{value:new T.Vector3(0,1,0)},uSunFog:{value:new T.Color()},uFogC:{value:new T.Color()}, uFire:{value:new T.Vector3()},uFireP:{value:new T.Vector3(0,80,0)},uFogD:{value:.0012},uFogH:{value:.0035}, uFogF:{value:new T.Vector2(1300,3000)},uRefl:{value:null},uReflOn:{value:0},uReflM:{value:new T.Matrix4()}};
U.uStreet={value:new T.Vector4()};
U.uStreetSize={value:new T.Vector2()};
U.uStreetGates={value:[new T.Vector4(),new T.Vector4()]};
U.uMapFade={value:1};
U.uDeck={value:null};U.uDeckBox={value:new T.Vector4()};
export function deckShade(idx){
 const [x,z,X,Z]=idx.box;
 const c=document.createElement('canvas'),d=c.getContext('2d');
 c.width=2048;c.height=2048;
 const sx=c.width/(X-x),sz=c.height/(Z-z);
 d.scale(sx,sz);d.translate(-x,-z);d.lineJoin=d.lineCap='round';
 for(const [list,start] of [[idx.rail||[],1],[idx.sky||[],3]]){
  for(const f of list){
   d.beginPath();
   for(let i=start;i<f.length;i+=2)d.lineTo(f[i],f[i+1]);
   const w=start===1?8.8:f[1]||3.4;
   for(let j=4;j>=0;j--){
    d.lineWidth=w+j*1.5;d.strokeStyle='rgba(255,255,255,.25)';d.stroke();
   }
  }
 }
 const map=new T.CanvasTexture(c);map.flipY=false;
 U.uDeck.value=map;U.uDeckBox.value.set(x,z,1/(X-x),1/(Z-z));
}
export const NOISE=`float h21(vec2 p){p=mod(p,1024.);vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){return vn(p)*.5+vn(p*2.03+7.1)*.27+vn(p*4.1+3.7)*.15+vn(p*8.3)*.08;}`;
 
export const CITY_FOG=`vec3 cityFog(vec3 color,vec3 ray,float height,float blend)
{float fd=length(ray);vec3 fv=ray/fd;float fc=max(cameraPosition.y,0.),fw=max(height,0.),hy=abs(fw-fc)<1.?exp(-fc*uFogH):clamp((exp(-fc*uFogH)-exp(-fw*uFogH))/((fw-fc)*uFogH),0.,1.);float ff=1.-exp(-pow(fd*uFogD*hy,1.35));ff=max(ff,smoothstep(uFogF.x,uFogF.y,fd));ff=mix(ff,min(ff,.16)+.84*smoothstep(uFogF.x,uFogF.y,fd),blend);float sg=pow(max(dot(fv,uSunDir),0.),6.);return mix(color,mix(uFogC,uSunFog,sg),ff);}`;
const FIRE=`#if defined(STANDARD)||defined(LAMBERT)
if(uFire.r+uFire.g+uFire.b>.002){vec3 fL=normalize(uFireP-vFxW),fN=normalize((vec4(normal,0.)*viewMatrix).xyz),fE=normalize(vFxView);
 outgoingLight+=diffuseColor.rgb*uFire*(max(dot(fN,fL),0.)*mix(.8,.3,smoothstep(.95,.995,fN.y))+.03+max(-fN.y,0.)*.2+pow(1.-max(dot(-fE,fN),0.),3.)*max(dot(fE,fL),0.)*.8*(1.-smoothstep(.9,.99,fN.y)));
#ifdef STANDARD
 float fG=(1.-smoothstep(.12,.4,roughnessFactor))*(1.-smoothstep(.5,.8,fN.y));if(fG>.01){vec3 fR=reflect(fE,normalize(fN+(vec3(vn(vFxW.xz*.7+vFxW.y),vn(vFxW.yz*.7+5.),vn(vFxW.xy*.7+9.))-.5)*.16));outgoingLight+=uFire*fG*(pow(max(dot(fR,fL),0.),10.)*.55+.02);}
#endif
}
#endif`;
// Limit the clear corridor to the street interior. The gate shader uses CITY_FOG unchanged.
const streetFog=CITY_FOG.replace('ff=max(ff,smoothstep(uFogF.x,uFogF.y,fd));',`
 vec2 axis=uStreet.zw;
 vec2 delta=cameraPosition.xz+ray.xz-uStreet.xy;
 float along=dot(delta,axis);
 float across=abs(dot(delta,vec2(-axis.y,axis.x)));
 float edge=min(along,uStreetSize.x-along);
 float inside=smoothstep(0.,2.,edge)*(1.-smoothstep(uStreetSize.y-1.,uStreetSize.y,across));
 // A sightline crossing a side gate retains the original fog even behind its upper edge.
 vec2 sideAxis=vec2(-axis.y,axis.x);
 float sideTravel=dot(ray.xz,sideAxis);
 float originSide=dot(cameraPosition.xz-uStreet.xy,sideAxis);
 for(int i=0;i<2;i++){
   vec4 gate=uStreetGates[i];
   if(gate.w>0. && abs(sideTravel)>.0001){
     float t=(gate.z-originSide)/sideTravel;
     float crossing=along-(1.-t)*dot(ray.xz,axis);
     if(t>=0. && t<=1. && crossing>=gate.x-1. && crossing<=gate.y+1.)inside=0.;
   }
 }
 float streetDistance=abs(dot(ray.xz,axis));
 float haze=mix(smoothstep(uFogF.x,uFogF.y,fd),smoothstep(50.,105.,streetDistance),inside);
 ff=max(ff,haze);
`).replace('+.84*smoothstep(uFogF.x,uFogF.y,fd)','+.84*haze');
const FOGV='#include <fog_vertex>\nvFxView=transpose(mat3(viewMatrix))*mvPosition.xyz;vFxW=vFxView+cameraPosition;';
export function fx(m,{vPars='',vMain='',fPars='',fMap='',fRough='',fEmis='',fEnd='',key=''}={}){
 m.fog=false;m.onBeforeCompile=s=>{Object.assign(s.uniforms,U);
  s.vertexShader=s.vertexShader.replace('#include <common>',`#include <common>\nvarying vec3 vFxView,vFxW;uniform float uTime;${vPars}`).replace('#include <begin_vertex>',`#include <begin_vertex>\n${vMain}`).replace('#include <fog_vertex>',FOGV);
  s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>\nvarying vec3 vFxView,vFxW;uniform float uTime,uNight,uWet,uFogD,uFogH,uReflOn;uniform vec2 uFogF,uStreetSize;uniform vec4 uStreet,uStreetGates[2];uniform vec3 uSunDir,uSunFog,uFogC,uFire,uFireP;uniform sampler2D uRefl,uDeck;uniform vec4 uDeckBox;uniform mat4 uReflM;${NOISE}\n${U.uStreetSize.value.x?streetFog:CITY_FOG}\n${fPars}`)
   .replace('#include <map_fragment>',`#include <map_fragment>\n${fMap}`).replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>\n${fRough}`).replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>\n${fEmis}`)
   .replace('#include <opaque_fragment>',` outgoingLight+=diffuseColor.rgb/(1.+3.*dot(diffuseColor.rgb,vec3(.333)))*1.15*vec3(1.,.63,.36)*uNight*uNight*.42*exp(-max(vFxW.y,0.)*.11);outgoingLight=min(outgoingLight,vec3(5.)); \n${fEnd}\n
#if defined(STANDARD) || defined(LAMBERT)
if(uDeckBox.z>0. && vFxW.y>4. && vFxW.y<14. && uNight<.95){
 vec2 uvDeck=(vFxW.xz-uDeckBox.xy)*uDeckBox.zw;
 float down=max(0.,-(vec4(normal,0.)*viewMatrix).y);
 outgoingLight*=1.-.38*down*texture2D(uDeck,uvDeck).a*(1.-smoothstep(.2,.95,uNight));
}
#endif
if(uDeckBox.z>0. && vFxW.y<.65 && uNight<.95){
 vec2 deckUV=(vFxW.xz-uDeckBox.xy)*uDeckBox.zw;
 float shade=texture2D(uDeck,deckUV).a;
 outgoingLight*=1.-.46*shade*(1.-smoothstep(.1,.65,vFxW.y))*(1.-smoothstep(.2,.95,uNight));
}
${FIRE}\n#include <opaque_fragment>\ngl_FragColor.rgb=cityFog(gl_FragColor.rgb,vFxView,vFxW.y,${key==='ground'?'cityBlend':'0.'});
`)};
 m.customProgramCacheKey=()=>'fx'+key;return m}
 
export class Mirror{constructor(w,h){this.rt=new T.WebGLRenderTarget(w,h,{type:T.HalfFloatType,generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter});this.cam=new T.PerspectiveCamera();this.cam.layers.set(1);U.uRefl.value=this.rt.texture}
 render(r,scene,cam){const c=this.cam,p=new T.Vector3().setFromMatrixPosition(cam.matrixWorld),d=cam.getWorldDirection(new T.Vector3()),u=new T.Vector3(0,1,0).applyQuaternion(cam.getWorldQuaternion(new T.Quaternion()));c.position.set(p.x,-p.y,p.z);c.up.set(u.x,-u.y,u.z);c.lookAt(p.x+d.x,-p.y-d.y,p.z+d.z);c.projectionMatrix.copy(cam.projectionMatrix);c.projectionMatrixInverse.copy(cam.projectionMatrixInverse);c.updateMatrixWorld();c.matrixWorldInverse.copy(c.matrixWorld).invert();
  U.uReflM.value.set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1).multiply(c.projectionMatrix).multiply(c.matrixWorldInverse);
  const su=r.shadowMap.autoUpdate,on=U.uReflOn.value;r.shadowMap.autoUpdate=false;U.uReflOn.value=0;const t=r.getRenderTarget();r.setRenderTarget(this.rt);r.clear();r.render(scene,c);r.setRenderTarget(t);r.shadowMap.autoUpdate=su;U.uReflOn.value=on}}
