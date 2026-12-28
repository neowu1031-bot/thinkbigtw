// 霧、反射、共用 uniform：所有材質都經過 fx() 共用同一組 uniform
import * as T from 'three';
export const U={uTime:{value:0},uNight:{value:0},/* 風：x、y＝往哪吹（東、南），z＝每秒幾公尺 */uWind:{value:new T.Vector3(-.6,.8,1.5)},uWet:{value:0},uSunDir:{value:new T.Vector3(0,1,0)},uSunFog:{value:new T.Color()},uFogC:{value:new T.Color()},uFogD:{value:.0012},uFogH:{value:.0035},/* 多遠開始完全融進天色（起、迄，公尺）；鳥瞰時放遠，才看得到 101 */uFogF:{value:new T.Vector2(1300,3000)},uRefl:{value:null},uReflOn:{value:0},uReflM:{value:new T.Matrix4()}};
export const NOISE=`float h21(vec2 p){p=mod(p,1024.);vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){return vn(p)*.5+vn(p*2.03+7.1)*.27+vn(p*4.1+3.7)*.15+vn(p*8.3)*.08;}`;
const FOGV='#include <fog_vertex>\nvFxView=transpose(mat3(viewMatrix))*mvPosition.xyz;vFxW=vFxView+cameraPosition;';
export function fx(m,{vPars='',vMain='',fPars='',fMap='',fRough='',fEmis='',fEnd='',key=''}={}){
 m.fog=false;m.onBeforeCompile=s=>{Object.assign(s.uniforms,U);
  s.vertexShader=s.vertexShader.replace('#include <common>',`#include <common>\nvarying vec3 vFxView,vFxW;uniform float uTime;${vPars}`).replace('#include <begin_vertex>',`#include <begin_vertex>\n${vMain}`).replace('#include <fog_vertex>',FOGV);
  s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>\nvarying vec3 vFxView,vFxW;uniform float uTime,uNight,uWet,uFogD,uFogH,uReflOn;uniform vec2 uFogF;uniform vec3 uSunDir,uSunFog,uFogC;uniform sampler2D uRefl;uniform mat4 uReflM;${NOISE}\n${fPars}`)
   .replace('#include <map_fragment>',`#include <map_fragment>\n${fMap}`).replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>\n${fRough}`).replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>\n${fEmis}`)
   .replace('#include <opaque_fragment>',`/* 夜裡街燈的底光；淺色鋪面打折，免得整片發白 */outgoingLight+=diffuseColor.rgb/(1.+3.*dot(diffuseColor.rgb,vec3(.333)))*1.15*vec3(1.,.63,.36)*uNight*uNight*.42*exp(-max(vFxW.y,0.)*.11);outgoingLight=min(outgoingLight,vec3(5.));/* 玻璃反光不可無限亮，否則後製會糊成一大團白光 */\n${fEnd}\n#include <opaque_fragment>\n{float fd=length(vFxView);vec3 fv=vFxView/fd;float fc=max(cameraPosition.y,0.),fw=max(vFxW.y,0.),hy=abs(fw-fc)<1.?exp(-fc*uFogH):clamp((exp(-fc*uFogH)-exp(-fw*uFogH))/((fw-fc)*uFogH),0.,1.);float ff=1.-exp(-pow(fd*uFogD*hy,1.35));ff=max(ff,smoothstep(uFogF.x,uFogF.y,fd));float sg=pow(max(dot(fv,uSunDir),0.),6.);gl_FragColor.rgb=mix(gl_FragColor.rgb,mix(uFogC,uSunFog,sg),ff);}`)};
 m.customProgramCacheKey=()=>'fx'+key;return m}
// 平面反射（地面是 y=0，直接用鏡像相機）
export class Mirror{constructor(w,h){this.rt=new T.WebGLRenderTarget(w,h,{type:T.HalfFloatType,generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter});this.cam=new T.PerspectiveCamera();this.cam.layers.set(1);U.uRefl.value=this.rt.texture}
 render(r,scene,cam){const c=this.cam,p=new T.Vector3().setFromMatrixPosition(cam.matrixWorld),d=cam.getWorldDirection(new T.Vector3()),u=new T.Vector3(0,1,0).applyQuaternion(cam.getWorldQuaternion(new T.Quaternion()));c.position.set(p.x,-p.y,p.z);c.up.set(u.x,-u.y,u.z);c.lookAt(p.x+d.x,-p.y-d.y,p.z+d.z);c.projectionMatrix.copy(cam.projectionMatrix);c.projectionMatrixInverse.copy(cam.projectionMatrixInverse);c.updateMatrixWorld();c.matrixWorldInverse.copy(c.matrixWorld).invert();
  U.uReflM.value.set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1).multiply(c.projectionMatrix).multiply(c.matrixWorldInverse);
  const su=r.shadowMap.autoUpdate,on=U.uReflOn.value;r.shadowMap.autoUpdate=false;U.uReflOn.value=0;const t=r.getRenderTarget();r.setRenderTarget(this.rt);r.clear();r.render(scene,c);r.setRenderTarget(t);r.shadowMap.autoUpdate=su;U.uReflOn.value=on}}
