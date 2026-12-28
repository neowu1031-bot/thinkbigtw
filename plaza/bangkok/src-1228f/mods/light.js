 
import {LINK,P} from '../core/env.js';import * as T from 'three';import {U,NOISE,fx} from '../core/fx.js';
import {CITY} from '../core/city.js';const PEAK=CITY.peaks;
export const id='light';
 
 
 
 
 
export const TOD={
 day:{az:205,el:52,sun:0xfff1dc,sunI:4.9,hemi:[0xdce5ec,0xa8a39a,1.9],top:0x4f86c0,mid:0x9dbdd6,hor:0xd9e2e5,glow:0xfff4e0,gl:.22,disc:12,cs:0xa3b1bd,cl:0xf7f9f8,cloud:.52,veil:.45,mt:0x5d7b8d,mtA:.8,fog:0xc6d2d8,sunFog:0xdfe2dd,fogD:.0009,night:0,exp:.7,env:.8,star:0,wet:[.25,.95,1.7]},
 dusk:{az:252,el:11,sun:0xffb87c,sunI:5.7,hemi:[0x9db6d8,0x86847f,1.24],top:0x35649c,mid:0x93aec4,hor:0xf4c58e,glow:0xffa050,gl:.15,disc:4,cs:0x67778e,cl:0xffcf98,cloud:.5,veil:.3,mt:0x43585c,mtA:.72,fog:0xaba9a8,sunFog:0xdfa872,fogD:.00115,night:.38,exp:.98,env:.62,star:0,wet:[.3,1.1,1.7]},
 night:{az:140,el:38,sun:0xa9b6d2,sunI:.7,hemi:[0x74798c,0x5f5650,1.3],top:0x12141d,mid:0x232326,hor:0x6b4a37,glow:0x4a4644,gl:.08,disc:0,cs:0x1e1d22,cl:0x55443b,cloud:.6,veil:.25,mt:0x121318,mtA:.8,fog:0x332c2b,sunFog:0x332c2b,fogD:.0014,night:1,exp:1.3,env:.55,star:.4,wet:[.5,1,1.5]}};
 
for(const k of['day','dusk','night'])Object.assign(TOD[k],CITY.sky?.[k]);
 
export const WX={soak:5,rain:45,taper:10,dry:240,dryTo:.3,off:14};
 
const FORCE=P.get('rain'),CALM=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches||false;

 
 
 
const LAY=[[0,4.6,3.6,3000,.92],[4.6,8,6,3500,.74],[8,14,11,4000,.52],[14,60,19,4500,.34]];  
function ridge(k,N){const[lo,hi,rk]=LAY[k],la=CITY.lat,ln=CITY.lon,e=new Float32Array(N+1),L=[];for(const[y,x,m]of PEAK){const n=(y-la)*110.8,o=(x-ln)*111.32*Math.cos(la*Math.PI/180),r=Math.hypot(n,o);if(r>=lo&&r<hi)L.push([Math.atan2(-n,o),m/1000/r,(k?.9+m/1400:.42+m/900)/r])}
  
 const H=(i,s)=>{const v=Math.sin(i*127.1+s*311.7+k*74.7)*43758.5453;return v-Math.floor(v)},vn=(a,f,s)=>{const x=a*f,i=Math.floor(x),t=x-i,u=t*t*(3-2*t);return H(i%f,s)*(1-u)+H((i+1)%f,s)*u},fb=a=>{let v=0,g=.5;for(const f of[14,31,67,139,283,571]){v+=g*(f<100?vn(a,f,f):1-Math.abs(2*vn(a,f,f)-1));g*=.56}return v};
 for(let i=0;i<=N;i++){const t=i/N*6.28318;let b=0,sm=0;for(const[a,m,w]of L){let d=Math.abs(t-a)%6.28318;d=Math.min(d,6.28318-d)/w;const v=m*Math.exp(-Math.pow(d,1.45)*.88);b=Math.max(b,v);sm+=v*v}b=b*.72+Math.sqrt(sm)*.28;e[i]=(b*(.5+.98*fb(i/N))+[.006,.008,.008,.006][k]*fb((i/N+.37)%1))*(k>2?1.05:1)}e[N]=e[0];return e}
 const hillU={uRS:{value:1},uLow:{value:1}};
function hills(lite){const g=new T.BufferGeometry(),P=[],A=[],I=[];for(let k=3;k>=0;k--){const N=lite?720:1440,e=ridge(k,N),b=P.length/3;for(let i=0;i<=N;i++)for(const r of[0,1]){P.push(i/N*6.28318,r,k);A.push(e[i],LAY[k][3],1/LAY[k][2]/1000,LAY[k][4])}for(let i=0;i<N;i++){const q=b+i*2;I.push(q,q+1,q+2,q+1,q+3,q+2)}}
 g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('aE',new T.Float32BufferAttribute(A,4));g.setIndex(I);
 const m=new T.Mesh(g,new T.ShaderMaterial({side:T.DoubleSide,depthWrite:false,uniforms:{...hillU,uSunDir:U.uSunDir,uFogC:U.uFogC,uSunFog:U.uSunFog,mt:skyU.mt,mtA:skyU.mtA,uRain:skyU.uRain},vertexShader:`attribute vec4 aE;uniform float uRS;varying vec3 vd;varying vec4 q;varying float el,eb,rl;void main(){float a=position.x,R=aE.y*uRS,c=cameraPosition.y,top=max(0.,c+R*(aE.x-c*aE.z));vec3 w=vec3(cameraPosition.x+cos(a)*R,position.y*top,cameraPosition.z+sin(a)*R);vd=w-cameraPosition;q=vec4(a,position.y,position.z,aE.w);el=top;rl=R;eb=c*aE.z;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`,
 fragmentShader:`varying vec3 vd;varying vec4 q;varying float el,eb,rl;uniform vec3 uSunDir,uFogC,uSunFog,mt;uniform float mtA,uRain,uLow;${NOISE}

float pn(vec2 p,float n){vec2 i=floor(p),f=fract(p);f=f*f*f*(f*(f*6.-15.)+10.);float a=mod(i.x,n),b=mod(i.x+1.,n);return mix(mix(h21(vec2(a,i.y)),h21(vec2(b,i.y)),f.x),mix(h21(vec2(a,i.y+1.)),h21(vec2(b,i.y+1.)),f.x),f.y);}
void main(){vec3 v=normalize(vd);float s6=pow(max(dot(v,uSunDir),0.),6.),k=floor(q.z+.5);vec3 fg=mix(uFogC,uSunFog,s6);
 
 float n=k<.5?50.:k<1.5?88.:k<2.5?150.:250.,F=n/6.2831853,he=vd.y/rl+eb;vec2 g=vec2(q.x,he)*F;g+=.5*vec2(pn(g+3.3,n)-.5,pn(g+vec2(9.,17.7),n)-.5);
 vec2 L=vec2(dot(vec2(-sin(q.x),cos(q.x)),uSunDir.xz),.45);L*=.42/max(length(L),.2);float re=(pn(g+L,n)-pn(g-L,n))*.7+(pn(g*2.+L,n*2.)-pn(g*2.-L,n*2.))*.3,bl=pn(g*.5+5.,n*.5)-.5,side=dot(normalize(v.xz),normalize(uSunDir.xz+1e-4)),far=1.-.24*k;
 vec3 c=mt*(1.+(.62*re+.34*bl)*far)*(1.+.16*side);c+=uSunFog*.05*max(re,0.)*far;
 float low=smoothstep(0.,1.,clamp(he/(mix(.029,.054,k/3.)*uLow),0.,1.)),vis=q.w*mtA*(1.-.75*uRain)*low;
 gl_FragColor=vec4(mix(fg,c,vis*smoothstep(15.,150.,el))*(1.+(h21(gl_FragCoord.xy)-.5)*.022),1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`}));m.frustumCulled=false;m.renderOrder=22;m.layers.enable(1);return m}
 
function lowrise(idx,lite){const g=new T.BoxGeometry(1,1,1);g.translate(0,.5,0);const m=new T.InstancedMesh(g,fx(new T.MeshStandardMaterial({color:0xffffff,roughness:.9}),{key:'low',fMap:`vec3 ln=normalize(cross(dFdx(vFxW),dFdy(vFxW)));float lw=0.;vec2 lq=vec2(dot(vFxW.xz,vec2(ln.z,-ln.x))/3.1,vFxW.y/3.3);if(abs(ln.y)<.5){float fw=fwidth(lq.x)+fwidth(lq.y);lw=step(.32,fract(lq.x))*step(.38,fract(lq.y));lw=mix(lw,.42,smoothstep(.35,1.1,fw));diffuseColor.rgb*=mix(1.,.42,lw);}else diffuseColor.rgb*=.62+.3*vn(vFxW.xz*.22);diffuseColor.rgb*=mix(.42,1.,smoothstep(0.,4.,vFxW.y));`,fEmis:'totalEmissiveRadiance+=vec3(1.,.72,.42)*lw*step(.72,h21(floor(lq)+7.))*uNight*.9;'}),lite?5200:14500);m.frustumCulled=false;m.count=0;m.visible=false;
 const hl=PEAK.filter(p=>p[2]<520).map(([y,x,h])=>[(x-idx.origin.lon)*idx.kx,(idx.origin.lat-y)*idx.kz,h*3.1]).filter(p=>Math.abs(p[0])<9e3&&Math.abs(p[1])<9e3),b=idx.box,M4=new T.Matrix4(),Q=new T.Quaternion(),E=new T.Euler(),p=new T.Vector3(),s=new T.Vector3(),C=new T.Color(),PAL=[0xb3aca0,0x9f9a92,0xc2b8a6,0x8f8d8b,0xa9917f,0x7f8c86];let cx=1e9,cz=1e9,cv=-1,ct=-9;
 return{mesh:m,at(x,z,rM,world){if(Math.hypot(x-cx,z-cz)<160&&(cv===world.ver||U.uTime.value-ct<1.2))return;ct=U.uTime.value;cx=x;cz=z;cv=world.ver;let n=0;for(const[G,r0,R]of lite?[[74,0,1900],[130,1900,3600]]:[[46,0,1900],[78,1900,3900]]){const u0=Math.floor((x-R)/G),u1=Math.ceil((x+R)/G),v0=Math.floor((z-R)/G),v1=Math.ceil((z+R)/G);for(let u=u0;u<=u1&&n<m.instanceMatrix.count;u++)for(let v=v0;v<=v1&&n<m.instanceMatrix.count;v++){const h=h21(u,v);if(h<.1)continue;const X=(u+.2+.6*h21(u+7,v))*G,Z=(v+.2+.6*h21(u,v+5))*G,d=Math.hypot(X-x,Z-z);if(d>R||d<r0)continue;const inb=X>b[0]&&X<b[2]&&Z>b[1]&&Z<b[3];if(inb&&world.ch.get(Math.floor(X/200)+'_'+Math.floor(Z/200))?.s===2)continue;if(!inb&&X>b[0]-30&&X<b[2]+30&&Z>b[1]-30&&Z<b[3]+30)continue;if(hl.some(q=>Math.hypot(q[0]-X,q[1]-Z)<q[2]))continue;
   const k=h21(u*3,v*3),gr=h<.2,w=G*(.42+.4*k),l=G*(.42+.42*h21(u+3,v+9)),t=gr?4+5*k:h>.95?28+36*k:9+16*h21(u+1,v+2);m.setMatrixAt(n,M4.compose(p.set(X,0,Z),Q.setFromEuler(E.set(0,(h21(u>>2,v>>2)-.5)*.5,0)),s.set(w,t,l)));m.setColorAt(n++,C.set(gr?[0x4c5e3a,0x5a6b41,0x45573a][(k*3)|0]:PAL[(k*6)|0]))}}m.count=n;m.instanceMatrix.needsUpdate=true;if(m.instanceColor)m.instanceColor.needsUpdate=true}}}

 
function noiseTex(){const N=512,P=16,d=new Uint16Array(N*N*4),h=T.DataUtils.toHalfFloat,F=[[1,.5],[2,.27],[4,.15],[8,.08]],L=F.map(([f],k)=>{const n=P*f,a=new Float32Array(n*n);let s=k*977+31;for(let i=0;i<a.length;i++)a[i]=(s=(s*16807)%2147483647)/2147483647;return a});
 for(let y=0;y<N;y++)for(let x=0;x<N;x++){let v=0;for(let k=0;k<4;k++){const n=P*F[k][0],u=x/N*n,w=y/N*n,i=u|0,j=w|0,i1=(i+1)%n,j1=(j+1)%n,a=L[k];let fx=u-i,fy=w-j;fx*=fx*(3-2*fx);fy*=fy*(3-2*fy);const p=a[j*n+i],q=a[j1*n+i];v+=F[k][1]*(p+(a[j*n+i1]-p)*fx+(q+(a[j1*n+i1]-q)*fx-p-(a[j*n+i1]-p)*fx)*fy)}const o=(y*N+x)*4;d[o]=h(v);d[o+3]=15360}
 const t=new T.DataTexture(d,N,N,T.RGBAFormat,T.HalfFloatType);t.wrapS=t.wrapT=T.RepeatWrapping;t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.generateMipmaps=true;t.needsUpdate=true;return t}

 
const COL=['top','mid','hor','glow','cs','cl','mt'],NUM=['gl','disc','cloud','veil','mtA','star'];
const skyU={screenHeight:{value:1},uSunDir:U.uSunDir,uTime:U.uTime,uFogC:U.uFogC,uSunFog:U.uSunFog,uRain:{value:0},uNs:{value:noiseTex()}};for(const k of COL)skyU[k]={value:new T.Color()};for(const k of NUM)skyU[k]={value:0};
export const sky=new T.Mesh(new T.BoxGeometry(4000,4000,4000),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,depthTest:false,uniforms:skyU,vertexShader:`varying vec3 d;varying vec2 delta;uniform vec3 uSunDir;
void main(){d=position;gl_Position=projectionMatrix*mat4(mat3(modelViewMatrix))*vec4(position,1.);
vec4 target=projectionMatrix*viewMatrix*vec4(uSunDir,0.);
delta=gl_Position.xy-gl_Position.w*target.xy/max(target.w,.0001);}`,fragmentShader:`varying vec3 d;varying vec2 delta;uniform float screenHeight;uniform vec3 top,mid,hor,glow,cs,cl,mt,uSunDir,uFogC,uSunFog;uniform float gl,disc,cloud,veil,mtA,star,uTime,uRain;uniform sampler2D uNs;float h21(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}\nfloat ns(vec2 p){return textureLod(uNs,p*.0625,0.).r;}
void main(){vec3 v=normalize(d);float y=max(v.y,0.),s=max(dot(v,uSunDir),0.);
vec3 c=mix(hor,mid,smoothstep(0.,.26,y));c=mix(c,top,smoothstep(.14,.8,y));float s6=pow(s,6.),dry=1.-uRain;c+=glow*(s6*gl+pow(s,60.)*gl*1.6)*dry;
if(star>0.&&v.y>.35){vec2 q=v.xz/(v.y+.3)*170.,f=fract(q)-.5;float k=h21(floor(q));c+=star*step(.9988,k)*smoothstep(.16,.03,length(f))*fract(k*7919.)*dry;}
if(v.y>.012){vec2 q=v.xz/(v.y+.14);q+=uTime*vec2(.0016,.0009);
 float vl=ns(q*vec2(.9,3.1)+4.);c=mix(c,mix(c,cl,.55),veil*smoothstep(.3,.8,vl)*smoothstep(.02,.3,v.y));
 vec2 w=q*1.9+.55*vec2(ns(q*1.1),ns(q*1.1+7.3));float n=ns(w)+(ns(w*4.3)-.5)*.1,e=ns(w+uSunDir.xz*.22);
 float cv=mix(cloud,1.15,uRain*.85),th=.78-cv*.42,a=smoothstep(th,th+.13,n)*smoothstep(.012,.13,v.y),core=smoothstep(th+.03,th+.3,n);
 float lit=clamp(.5+(n-e)*3.6-core*.35+s6*.35*dry,0.,1.);vec3 cc=mix(cs,cl,lit*mix(1.,.35,uRain));cc+=glow*(1.-core)*pow(s,14.)*gl*2.2*dry;c=mix(c,cc,a*.93);}

float r=length(delta/gl_FragCoord.w)*.5*screenHeight;
float disk=1.-smoothstep(11.,15.,r);
float halo=.25*(1.-smoothstep(13.,39.,r));
c+=glow*(disk*disc+halo*min(1.,disc*.25))*dry;
vec3 fg=mix(uFogC,uSunFog,s6);c=mix(fg,c,smoothstep(.0,.15,v.y));
c*=1.+(h21(gl_FragCoord.xy)-.5)*.022;gl_FragColor=vec4(c,1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`}));sky.renderOrder=-100;sky.frustumCulled=false;
export const sun=new T.DirectionalLight(0xffffff,3), hemi=new T.HemisphereLight(0xffffff,0x888888,1);sun.layers.enableAll();hemi.layers.enableAll();

 
const W={on:null,t:0,rain:0,last:null,tod:TOD.dusk};let rainM;
function weather(){const now=U.uTime.value,dt=W.last===null?0:Math.min(.1,Math.max(0,now-W.last));W.last=now;const S=WX;let w=U.uWet.value;
 if(W.on==='auto'){const g=W.wx.rain||0,q=g>.02?1:W.wx.wet||0;W.rain+=(g-W.rain)*Math.min(1,dt/2);w=w<q?Math.min(q,w+dt/S.soak):Math.max(q,w-dt/S.dry)}
 else if(W.on){W.t+=dt;W.rain=FORCE==='0'?0:FORCE==='1'?1:Math.min(1,W.t/3+.3)*(1-T.MathUtils.smoothstep(W.t,S.rain,S.rain+S.taper));if(W.rain>.02||W.t<S.soak||FORCE==='0')w=Math.min(1,w+dt/S.soak);else w=Math.max(S.dryTo,w-dt*(1-S.dryTo)/S.dry)}
 else{W.rain=Math.max(0,W.rain-dt/2);w=Math.max(0,Math.min(w,.49)-dt/S.off)}
  w=Math.max(w,(CITY.sky?.damp||0)*T.MathUtils.smoothstep(U.uNight.value,.5,.95));U.uWet.value=w;skyU.uRain.value=W.rain;const t=W.tod,k=W.rain;sun.intensity=t.sunI*(1+(t.wet[0]-1)*k);hemi.intensity=t.hemi[2]*(1+(t.wet[1]-1)*k);
  if(W.on==='auto'&&W.wx.thunder&&k>.3&&!CALM){if(!(W.fl>now-1.2)&&now>(W.nx??=now+4)){W.fl=now;W.nx=now+9+Math.random()*11}const a=now-(W.fl??-9);if(a<.9)hemi.intensity*=1+1.5*Math.sin(Math.min(1,a/.18)*1.5708)*Math.exp(-a*4.2)}if(rainM){rainM.visible=k>.02;const v=U.uWind.value,m=Math.min(5,v.z*.55),l=Math.hypot(v.x,v.y)||1,x=v.x/l*m,z=v.y/l*m;if(k<.03||Math.hypot(x-rw.value.x,z-rw.value.y)>.7)rw.value.set(x,z)}}
const viewport=new T.Vector4();
sky.onBeforeRender=renderer=>{
 weather();
 skyU.screenHeight.value=renderer.getCurrentViewport(viewport).w/renderer.getPixelRatio();
};
 
const rw={value:new T.Vector2(.9,.5)};
let pm,envRT;
export function setTOD(name,scene,renderer,wet){return apply(TOD[name],scene,renderer,wet)}

 
const SUNSET={...TOD.dusk,sun:0xff9a5c,sunI:2.6,hemi:[0x8ea4d2,0x86787a,1.28],top:0x2c4a86,mid:0x8d9dbd,hor:0xf2a06c,glow:0xff8a48,cs:0x59627e,cl:0xffb488,fog:0xa3989c,sunFog:0xdc9468,night:.56,exp:1.03,...CITY.sky?.sunset},
 BLUE={...TOD.dusk,sun:0x9fb0d8,sunI:0,hemi:[0x7c90c2,0x6e6672,1.42],top:0x1c2f5e,mid:0x52648f,hor:0xc98868,glow:0xd87850,gl:.12,disc:0,cs:0x353d55,cl:0xa5838c,mt:0x2a3446,mtA:.8,fog:0x64667a,sunFog:0x9c7468,fogD:.00125,night:.84,exp:1.18,env:.6,star:.1,wet:[.4,1,1.6],...CITY.sky?.blue},
 STOPS=[[-10,TOD.night],[-4,BLUE],[.5,SUNSET],[11,TOD.dusk],[33,TOD.day]],HEX=['sun','top','mid','hor','glow','cs','cl','mt','fog','sunFog'],cA=new T.Color(),cB=new T.Color();
const hx=(a,b,k)=>cA.setHex(a).lerp(cB.setHex(b),k).getHex(),mixT=(a,b,k)=>{const o={};for(const n in a)o[n]=HEX.includes(n)?hx(a[n],b[n],k):n==='hemi'?[hx(a[n][0],b[n][0],k),hx(a[n][1],b[n][1],k),a[n][2]+(b[n][2]-a[n][2])*k]:n==='wet'?a[n].map((v,i)=>v+(b[n][i]-v)*k):a[n]+(b[n]-a[n])*k;return o};
 
export function solar(ms,lat=CITY.lat,lon=CITY.lon){const R=Math.PI/180,n=ms/864e5+2440587.5-2451545,L=(280.46+.9856474*n)%360,g=(357.528+.9856003*n)*R,la=(L+1.915*Math.sin(g)+.02*Math.sin(2*g))*R,ep=(23.439-4e-7*n)*R,dec=Math.asin(Math.sin(ep)*Math.sin(la)),ra=Math.atan2(Math.cos(ep)*Math.sin(la),Math.cos(la)),H=((18.697374558+24.06570982441908*n)%24*15+lon)*R-ra,p=lat*R;return{el:Math.asin(Math.sin(p)*Math.sin(dec)+Math.cos(p)*Math.cos(dec)*Math.cos(H))/R,az:(Math.atan2(-Math.sin(H),Math.tan(dec)*Math.cos(p)-Math.sin(p)*Math.cos(H))/R+360)%360}}
export function skyAt(ms,w={}){const s=solar(ms),S=STOPS;let i=0;while(i<S.length-2&&s.el>S[i+1][0])i++;const k=Math.max(0,Math.min(1,(s.el-S[i][0])/(S[i+1][0]-S[i][0]))),t=mixT(S[i][1],S[i+1][1],k),cl=w.cloud??.45,ov=T.MathUtils.smoothstep(cl,.6,1),fg=w.fog??0,d=1-t.night;
  
 if(s.az<180&&s.el>-6&&s.el<20){const q=(1-Math.abs(s.el-5)/15)*.6,m2=(n,h)=>{t[n]=hx(t[n],h,Math.max(0,q))};m2('hor',0xf2c3b4);m2('glow',0xffb890);m2('mid',0xa9b8d6);m2('cl',0xffd2c0);m2('sun',0xffd0a8);m2('fog',0xb3b4bf);m2('sunFog',0xe2bda8)}
 if(s.el>-4){t.az=s.az;t.el=Math.max(3,s.el)}else{t.az=140;t.el=38}
 t.cloud=.12+cl*1.0;t.veil=.15+.45*cl;
  
 t.sunI*=1-.8*ov;t.disc*=1-ov;t.gl*=1-.45*ov;t.hemi[2]*=1+.22*ov;t.exp*=1+.12*ov;t.night=Math.max(t.night,.2*ov);t.star*=1-ov;
 const m=(n,h,q)=>{t[n]=hx(t[n],h,q*ov*d)};m('top',0x5f7890,.75);m('mid',0x93a7b6,.6);m('hor',0xe9e2d2,.55);m('cs',0x6f8094,.8);m('cl',0xe6e9ea,.7);m('fog',0xb4c1ca,.55);m('sunFog',0xc9cbc6,.7);
 if(fg){t.fogD*=1+2.6*fg;t.sunI*=1-.5*fg;t.mtA*=1-.6*fg} if(w.text==='haze'){const h=(n,c,q)=>{t[n]=hx(t[n],c,q*(.35+.65*d))};h('hor',0xcfc0a0,.7);h('mid',0xb4b2a4,.6);h('top',0x8c98a0,.45);h('fog',0xbdb094,.75);h('sunFog',0xd0b992,.7);h('sun',0xffdca8,.5);t.fogD*=1.35}t.fogD*=1+.25*ov;t.sunEl=s.el;return t}
 
export function setSky(ms,w,scene,renderer,first){const t=skyAt(ms,w||{});W.wx=w||{};if(W.on!=='auto'||first){W.rain=W.wx.rain||0;U.uWet.value=W.rain>.02?1:W.wx.wet||0;W.on='auto'}return apply(t,scene,renderer,null)}
function apply(t,scene,renderer,wet){const a=t.az*Math.PI/180,e=t.el*Math.PI/180;W.tod=t;U.uSunDir.value.set(Math.sin(a)*Math.cos(e),Math.sin(e),-Math.cos(a)*Math.cos(e));
 if(wet!==null&&W.on===null)U.uWet.value=wet?1:0;if(wet!==null&&!!wet!==W.on){W.on=!!wet;W.t=0;if(!wet){W.rain=0;U.uWet.value=0}}
 for(const k of COL)skyU[k].value.set(t[k]);if(CITY.id==='riverside'&&innerWidth<=760&&innerHeight>innerWidth&&t.night>.84)
   skyU.top.value.lerp(cA.set(0x0b1838),T.MathUtils.smoothstep(t.night,.84,1));
 for(const k of NUM)skyU[k].value=t[k];U.uFogC.value.set(t.fog);U.uSunFog.value.set(t.sunFog);U.uFogD.value=t.fogD*(wet===null?1+(t.wet[2]-1)*(W.wx.rain||0):wet?t.wet[2]:1);U.uNight.value=t.night;
 if(CITY.id==='khaosan'&&t.night>.75){
   const f=T.MathUtils.smoothstep(t.night,.75,1)
   for(const [key,value] of Object.entries({top:0x091838,mid:0x12264c,hor:0x243858,glow:0x223253,cl:0x253459,cs:0x172443}))
     skyU[key].value.lerp(cA.set(value),f)
   for(const fog of [U.uFogC,U.uSunFog])fog.value.lerp(cA.set(0x23334a),f)
   U.uFogD.value*=1-.65*f
 }
 sun.color.set(t.sun);hemi.color.set(t.hemi[0]);hemi.groundColor.set(t.hemi[1]);renderer.toneMappingExposure=t.exp;scene.environmentIntensity=t.env;weather();
 pm??=new T.PMREMGenerator(renderer);const s=new T.Scene();s.add(sky.clone());const old=envRT;envRT=pm.fromScene(s,0,1,9000);scene.environment=envRT.texture;old?.dispose();return t}

 
 
const fr=v=>v-Math.floor(v),h21=(x,y)=>{x=((x%1024)+1024)%1024;y=((y%1024)+1024)%1024;let a=fr(x*.1031),b=fr(y*.1031),c=a;const d=a*(b+33.33)+b*(c+33.33)+c*(a+33.33);return fr((a+d+b+d)*(c+d))};
export function init({scene,world,lite}){
 lite??=globalThis.matchMedia?.('(pointer:coarse)').matches||/[?&]q=(low|lite)/.test(('?'+P));
 const cap=lite?{halo:260,pool:160,shop:160,sign:36}:{halo:1200,pool:600,shop:700,sign:110},N=cap.halo+cap.pool+cap.shop+cap.sign;
 const quad=()=>{const g=new T.InstancedBufferGeometry();g.setAttribute('position',new T.BufferAttribute(new Float32Array([-.5,-.5,0,.5,-.5,0,.5,.5,0,-.5,.5,0]),3));g.setIndex([0,1,2,0,2,3]);return g};
 const g=quad(),mk=n=>{const a=new T.InstancedBufferAttribute(new Float32Array(N*n),n);a.setUsage(T.DynamicDrawUsage);return a},iP=mk(3),iA=mk(4),iC=mk(3);g.setAttribute('iP',iP);g.setAttribute('iA',iA);g.setAttribute('iC',iC);g.instanceCount=0;
 const lm=new T.Mesh(g,new T.ShaderMaterial({transparent:true,blending:T.AdditiveBlending,depthWrite:false,uniforms:{uN:{value:0},uPass:{value:0},uWet:U.uWet,uRain:skyU.uRain},vertexShader:`uniform float uPass;attribute vec3 iP,iC;attribute vec4 iA;varying vec2 q;varying vec3 col;varying float kd;varying vec2 wp;uniform float uN,uWet,uRain;
void main(){q=position.xy*2.;wp=iP.xz;kd=iA.x;col=iC*uN;vec4 p;if(kd<.5){p=viewMatrix*vec4(iP,1.);float ds=-p.z;p.xy+=position.xy*iA.y*(1.+.35*uRain+.1*uWet)*(1.+ds*.004);p.z+=.4;col*=exp(-ds*.0016);}
else if(kd>2.5){vec2 t=cameraPosition.xz-iP.xz;float D=length(t);t/=max(D,.01);vec2 o=t*(position.y+.5)*min(iA.z,D*.6)+vec2(-t.y,t.x)*position.x*iA.y;p=viewMatrix*vec4(iP+vec3(o.x,0.,o.y),1.);col*=smoothstep(.25,.6,uWet)*smoothstep(3.,9.,D)*exp(p.z*.006);}
else{float c=cos(iA.w),s=sin(iA.w);vec2 o=vec2(position.x*iA.y,-position.y*iA.z);p=viewMatrix*vec4(iP+vec3(c*o.x-s*o.y,0.,s*o.x+c*o.y),1.);col*=(1.-.35*uWet)*exp(p.z*.004);}gl_Position=projectionMatrix*p;if((kd>.5&&kd<2.5)!=(uPass>.5))gl_Position=vec4(2.,2.,2.,1.);}`,
 fragmentShader:`uniform float uPass;varying vec2 q,wp;varying vec3 col;varying float kd;void main(){float a,r=length(q);if(kd<.5){float f=max(0.,1.-r);a=exp(-r*r*60.)*.55+f*f*f*.2;}else if(kd<1.5){float f=max(0.,1.-r*r);a=f*f*.5;}
else if(kd>2.5){float d=q.y*.5+.5,x=1.-smoothstep(.2,1.,abs(q.x)+.16*sin(d*41.+wp.x*3.)*d);a=x*smoothstep(0.,.08,d)*pow(max(0.,1.-d),1.3)*(.72+.28*sin(d*63.+wp.y*5.));}
else{float d=q.y*.5+.5,x=1.-smoothstep(.45,1.,abs(q.x));a=x*x*smoothstep(0.,.06,d)*pow(max(0.,1.-d),1.7)*.62;}gl_FragColor=vec4(col*a*(1.+uPass*2.2),1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`}));lm.frustumCulled=false;lm.renderOrder=21;lm.layers.enable(1);lm.visible=false;scene.add(lm);
  
 const nS=lite?260:1500,nR=lite?120:700,rg=quad(),sd=new Float32Array((nS+nR)*4);let k=7;const rn=()=>(k=(k*16807)%2147483647)/2147483647;for(let i=0;i<sd.length;i++)sd[i]=rn();for(let i=0;i<nS+nR;i++)if(i>=nS)sd[i*4+3]+=2;rg.setAttribute('iS',new T.InstancedBufferAttribute(sd,4));rg.instanceCount=nS+nR;
 rainM=new T.Mesh(rg,new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,uniforms:{uTime:U.uTime,uRain:skyU.uRain,uWet:U.uWet,uNight:U.uNight,uFogC:U.uFogC,uRw:rw},vertexShader:`attribute vec4 iS;uniform vec2 uRw;varying vec2 q;varying float al,kd,ph;uniform float uTime,uRain,uWet;${NOISE}
void main(){q=position.xy*2.;vec3 e=cameraPosition,w;if(iS.w<1.5){kd=0.;ph=0.;vec3 B=${lite?'vec3(13.,11.,13.)':'vec3(26.,15.,26.)'},vel=vec3(uRw.x,-9.5-2.*iS.w,uRw.y);w=mod(iS.xyz*B+vel*uTime-e,B)-B*.5;float ds=length(w);w+=e;vec3 ax=normalize(vel),sd=normalize(cross(ax,w-e+1e-4));w+=ax*position.y*(.45+.4*iS.w)+sd*position.x*max(.005,ds*${lite?'.0026':'.0016'});al=smoothstep(.6,2.2,ds)*(1.-smoothstep(${lite?'4.5,6.5':'8.,13.'},ds))*step(iS.w,uRain+.05);}
else{kd=1.;float t=uTime*(1.3+iS.z*.5)+iS.z*9.,id=floor(t);ph=t-id;vec2 B=vec2(26.),o=vec2(h21(vec2(iS.x*911.,id)),h21(vec2(iS.y*877.,id+3.)))*B;o=mod(o-e.xz,B)-B*.5;al=1.-smoothstep(7.,13.,length(o));o+=e.xz;float pd=smoothstep(.40,.58,vn(o*.13+11.)*.7+vn(o*.5)*.3);al*=(.12+.88*pd)*step(fract(iS.w),uRain);w=vec3(o.x,.03,o.y)+vec3(position.x,0.,-position.y)*(.04+.2*ph);}
gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);if(al<.01)gl_Position=vec4(2.,2.,2.,1.);}`,
 fragmentShader:`varying vec2 q;varying float al,kd,ph;uniform float uNight;uniform vec3 uFogC;void main(){float a;if(kd<.5)a=(1.-q.x*q.x)*smoothstep(-1.,.3,q.y)*(1.-smoothstep(.7,1.,q.y))*.3;else{float r=length(q);a=(1.-smoothstep(.0,.2,abs(r-.78)))*(1.-ph)*.4;}
a*=al;if(a<.004)discard;gl_FragColor=vec4(mix(uFogC*1.25+.12,vec3(.42,.38,.34),uNight),a);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`}));rainM.frustumCulled=false;rainM.renderOrder=60;rainM.visible=false;scene.add(rainM);
  
 const lp=new T.Mesh(g,lm.material.clone());Object.assign(lp.material,{blending:T.CustomBlending,blendSrc:T.DstColorFactor,blendDst:T.OneFactor,blendEquation:T.AddEquation});Object.assign(lp.material.uniforms,{uN:lm.material.uniforms.uN,uPass:{value:1},uWet:U.uWet,uRain:skyU.uRain});lp.frustumCulled=false;lp.renderOrder=lm.renderOrder;lm.add(lp);
 const hm=hills(lite),low=world?.idx?lowrise(world.idx,lite):null;scene.add(hm);if(low)scene.add(low.mesh);
 const LED=CITY.sky?.led||[1,.85,.66],SOD=[1,.52,.2],mixS=CITY.sky?.sodium??.22;
 return{hills:hm,low:low?.mesh,back(k){hillU.uRS.value=1+.9*k;hillU.uLow.value=1-.55*k},far(map,x,z,rM){if(!low)return;low.mesh.visible=map;if(map)low.at(x,z,rM,world)},
  night(n){lm.visible=n>.2;lm.material.uniforms.uN.value=CITY.id==='khaosan'&&n>.75?.34:n<1?n*.8:1},
  sync(lamps,x,z,R){let n=0;const t0=performance.now();const put=(p,y,q,w,d,an,c,s)=>{if(n>=N)return;iP.setXYZ(n,p[0],y,p[1]);iA.setXYZW(n,q,w,d,an);iC.setXYZ(n++,c[0]*s,c[1]*s,c[2]*s)};
   const L=lamps.map(l=>[(l[0]-x)**2+(l[2]-z)**2,l]).sort((a,b)=>a[0]-b[0]);for(let i=0;i<L.length&&i<cap.halo;i++){const l=L[i][1],c=h21(Math.round(l[0]),Math.round(l[2]))<mixS?SOD:LED; put([l[0],l[2]],l[1],0,2.3,0,0,[c[0],c[1]*.86,c[2]*.62],1);if(i<cap.pool&&L[i][0]<Math.min(R*R,3e4)){ let k=1;for(let j=0;j<L.length&&j<cap.pool;j++)if(j!==i)k+=Math.max(0,1-Math.hypot(L[j][1][0]-l[0],L[j][1][2]-l[2])/15);put([l[0],l[2]],.02,1,17,17,0,c,.5/k)}}
    
   const W0=world??LINK.ride?.world,sp=[];if(W0?.ch)for(const c of W0.ch.values())for(const s of c.store?.shops||[]){if(!(s.arcade||s.nb&&s.st!==6)||!(s.un>0))continue;const mx=(s.p[0]+s.q[0])/2,mz=(s.p[1]+s.q[1])/2;if(Math.hypot(mx-x,mz-z)>(lite?80:110))continue;
     const a=Math.min(s.u0,s.u0+s.un),b=Math.max(s.u0,s.u0+s.un);for(let u=Math.floor(a);u<b;u++){if(((u%2)+2)%2||h21(u,s.seed)<.2)continue;const m=(Math.max(a,u)+Math.min(b,u+1))/2,f=1-(m-s.u0)/s.un,D=s.arcade?3.3:0,px=s.p[0]+(s.q[0]-s.p[0])*f-s.nx*D,pz=s.p[1]+(s.q[1]-s.p[1])*f-s.nz*D;sp.push([(px-x)**2+(pz-z)**2,px,pz,s,fr(h21(u,s.seed)*7)])}}
   sp.sort((a,b)=>a[0]-b[0]);for(const[,px,pz,s,h]of sp.slice(0,cap.shop)){const dp=s.arcade?7.5:5.5,wd=s.L/Math.abs(s.un)*1.9;put([px+s.nx*dp/2,pz+s.nz*dp/2],.025,2,wd,dp,Math.atan2(s.nx,-s.nz),h<.6?[1,.76,.48]:[.86,.95,1],.42)}
    
   {let m=0;for(const[,px,pz,s,h]of sp){if(m>=cap.sign)break;if(h21(Math.round(px*3),Math.round(pz*3))<.6)continue;m++;const D=s.arcade?5.2:2.2;put([px+s.nx*D,pz+s.nz*D],.028,3,.45+h*.5,9,0,[[1,.16,.1],[1,.7,.28],[.25,.9,.5],[1,.95,.85],[.3,.55,1]][(h*37|0)%5],.5)}}
   for(const a of[iP,iA,iC])a.needsUpdate=true;g.instanceCount=n;this.ms=performance.now()-t0},
  mesh:lm,rain:rainM,count:()=>({tris:12+(lm.visible?g.instanceCount*2:0)+(rainM.visible?rg.instanceCount*2:0),draws:1+lm.visible+rainM.visible,sky:12,lights:g.instanceCount*2,rain:rg.instanceCount*2})}}
