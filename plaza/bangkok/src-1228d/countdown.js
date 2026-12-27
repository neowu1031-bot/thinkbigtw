 
 
 
import * as T from 'three';import {U,NOISE} from './core/fx.js';import {hemi} from './mods/light.js';import CITY from '../city-1228d.js';
 
export const CFG={from:-21600,big:-60,show:180,end:900,off:86400,  
 poll:240,pollNear:60,  
 slots:12,stars:{phone:105,high:210},still:44,smoke:6,  
 look:.15,  
  
  
  
 fire:CITY.fire?{along:0,spread:[60,12],up:[75,125],low:[58,66],size:.65,...CITY.fire}:null,flash:{hemi:.18,fog:.032,env:.1,fire:.7},rise:.2,  
 minGap:.4};  
const TZ=252e5,TXT={zh:{pre:'離曼谷新年還有',hny:'新年快樂',time:'曼谷時間',wish:'願新的一年平安',note:'跨年畫面為示意，不是現場直播，也不是官方活動'},en:{pre:'Bangkok New Year in',hny:'Happy New Year',time:'Bangkok time',wish:'Wishing you a peaceful new year',note:'Illustrative New Year scene. Not a live stream or an official event.'}};
 
const PAL=[[[1,.62,.2],[1,.88,.6]],[[1,.84,.62],[1,.72,.36]],[[1,.42,.1],[1,.8,.46]],[[.9,.14,.6],[1,.6,.86]],[[1,.12,.72],[1,.6,.9]],[[1,.7,.88],[1,.88,.95]],[[.46,.53,.9],[.78,.83,.98]],[[.74,.16,1],[.9,.62,1]]],EASY=[4,3,6];
const rn=n=>{let h=Math.imul(n^n>>>16,0x45d9f3b);h=Math.imul(h^h>>>16,0x45d9f3b);return((h^h>>>16)>>>0)/4294967296};

 
 
let off=0;export const clock={src:'device',err:null,get off(){return off}};
async function calibrate(){let lo=-Infinity,hi=Infinity,n=0;for(let i=0;i<5;i++){try{const a=Date.now(),r=await fetch(new URL(`../index.html?clock=${a}`,import.meta.url),{method:'HEAD',cache:'no-store',signal:AbortSignal.timeout(4000)}),b=Date.now(),d=Date.parse(r.headers.get('date')||'');if(Number.isFinite(d)&&!(+r.headers.get('age')>0)&&b-a<3000){const l=Math.max(lo,d-b),h=Math.min(hi,d+1000-a);if(l<=h){lo=l;hi=h;n++}}}catch{if(!i)break}await new Promise(f=>setTimeout(f,230))}
 if(n){off=(lo+hi)/2;clock.src='header';clock.err=(hi-lo)/2}return n}
 
export function rel(ms){const y=new Date(ms+TZ+183*864e5).getUTCFullYear();return{s:(ms-(Date.UTC(y,0,1)-TZ))/1000,y}}

 
 
export const MODES=['full','quiet','off'];
async function readMode(last){try{const r=await fetch(new URL(`../nye.json?t=${Date.now()}`,import.meta.url),{cache:'no-store',signal:AbortSignal.timeout(6000)});if(!r.ok)return last;const x=await r.text();try{const m=JSON.parse(x)?.mode;return MODES.includes(m)?m:'quiet'}catch{return'quiet'}}catch{return last}}

 
 
 
export function landscapeBurst(cam,p,o,center,size){
 const m=cam.matrixWorldInverse.elements;
 const depth=-(m[2]*p[0]+m[6]*p[1]+m[10]*p[2]+m[14]);
 if(depth<=1)return;
 const scale=cam.projectionMatrix.elements[5];
 const x=.41+.045*Math.sin(o.i*2.4),y=o.lo?.48:.37-.09*o.h;
 center.set((2*x-1)*depth*cam.aspect/scale,
   (1-2*y+cam.projectionMatrix.elements[9])*depth/scale,-depth,1).applyMatrix4(cam.matrixWorld);
 size.x=depth*(o.lo?.12:.19)/scale;
 size.w=o.lo?.32:o.q<1?.58:.78;
}

export function portraitBurst(cam,p,o,center,size){
 const m=cam.matrixWorldInverse.elements;
 const depth=-(m[2]*p[0]+m[6]*p[1]+m[10]*p[2]+m[14]);
 if(depth<=1)return;
 const scale=cam.projectionMatrix.elements[5];
 const y=o.lo?.55:.55-.03*o.h;
 center.y=cam.position.y+depth*(1-2*y+cam.projectionMatrix.elements[9])/scale;
 size.x=depth*cam.aspect*(o.lo?.19:.333)/scale;
 size.w=o.lo?.32:o.q<1?.58:.78;
}

export function program(still){const L=[],busy=Array(CFG.slots).fill(-9);let sm=-9;const add=(t,o)=>{const k=busy.findIndex(e=>e<=t-RISE);if(k<0)return;busy[k]=t+LIFE(o.w)+.05;const x={t,i:L.length,k,d:1,x:0,h:.5,q:1,...o};if(t-sm>=1.9){sm=t;x.s=(L.filter(v=>v.s>=0).length)%CFG.smoke}L.push(x)};
 let k=1;const R=()=>rn(++k*7919);
 if(still){for(let t=0;t<CFG.end-8;t+=t<CFG.show?6:30)add(t,{w:R()<.4?1:0,pal:EASY[R()*3|0],r:40+R()*14,x:(R()-.5)*1.4,h:.4+R()*.6});return L}
  
 const T=[];let last=-9;const fits=x=>{if(T.includes(x))return true;const a=[...T,x].sort((p,q)=>p-q),i=a.indexOf(x);if(i&&x-a[i-1]<CFG.minGap||a[i+1]-x<CFG.minGap)return false;for(let j=Math.max(0,i-3);j<=i;j++)if(a[j+3]-a[j]<1.12)return false;return true},put=x=>{if(!T.includes(x)){T.push(x);T.sort((p,q)=>p-q)}},at=t=>{t=Math.max(t,last+CFG.minGap);while(!fits(t))t+=.02;put(t);return last=t},free=t=>busy.filter(e=>e<=t-RISE).length;
 const X1=x=>Math.max(-1,Math.min(1,x)),hi=(t,x,w,pal,q=1)=>{if(w==null)w=R()<.2?2:0;if(pal==null){const c=R();pal=c<.4?4:c<.76?3:c<.86?7:c<.93?6:0;if(q<1&&pal===4)pal=3 }if(w===1){const c=R();pal=c<.62?3:c<.8?7:c<.9?6:0}if(w===2){if(fits(t+POP))put(t+POP);else w=0}add(t,{w,pal,r:54+R()*12,x:X1(x+(R()-.5)*.16),h:w===1?.5+R()*.5:.3+R()*.7,d:.9+R()*.5,q})},
 row=(t,X)=>{t=at(t);X.forEach((x,i)=>add(t,{w:0,pal:5,lo:1,r:34+R()*6,x:X1(x+(R()-.5)*.1),h:R(),d:1+R()*.2,q:1/Math.sqrt(X.length)}));return t},
 pair=(t,a,b,w,p)=>{t=at(t);hi(t,a,w,p,.71);hi(t,b,w,p,.71);return t};
  
 let t=row(0,[-1,-.5,0,.5,1]);hi(at(.55),0,0,4,.88 );t=pair(1.1,-.55,.55,0,3);t=pair(1.75,-1,1,0,7);t=pair(2.6,-.25,.3,1);
  
 const W=(n,t)=>{while(free(t)<n)t+=.1;return t},E=[[-1,.5,-.5,1,0],[1,-.5,.5,-1,0],[0,-1,1,-.5,.5],[-.5,1,0,-1,.5]];let g=0;t+=2.4;
 while(t<CFG.show-6){const A=t<62?0:t<118?1:t<146?2:3,e=E[g++%4],v=R();
  if(A===2){t=W(5,t);hi(at(t),e[0],1);hi(at(t+.9),e[1],1);t=at(t+1.9);hi(t,e[2],R()<.5?1:0)}
  else if(v<(A===3?.45:.4)){t=W(7,t);const a=row(t,[-1,-.5,0,.5,1]);t=pair(a+.6,e[0],e[1]);t=at(t+.7);hi(t,e[2])}
  else if(v<.72){t=W(5,t);for(const x of e){t=at(t);hi(t,x);t+=.42}}
  else{t=W(5,t);t=pair(t,-1,1);t=pair(t+.8,-.5,.5);t=at(t+.9);hi(t,0,1);if(free(t+.7)>2)row(t+.7,[-.7,.7])}
  t+=[.5,1,1.5,.2][A]*(.7+R()*.6)}
 const N=L.length;t=CFG.show+7;while(t<CFG.end-8){add(t,{w:R()<.5?1:0,pal:EASY[R()*3|0],r:40+R()*14,x:(R()-.5)*1.8,h:.4+R()*.5,d:1.05+R()*.4});t+=13+R()*24}return ease(L,N)}
 
export const GAP=.92,WIN=1.9;
function ease(L,N){const Z=[],ok=T=>{const a=[...Z.slice(-8),...T].sort((p,q)=>p-q);return a.every((v,i)=>!i||v-a[i-1]>=GAP-1e-6)&&a.every((v,i)=>i<2||v-a[i-2]>=WIN-1e-6)};let was=0,now=0;const kE=[],sE=[];for(let i=0;i<N;){let j=i;while(j<N&&L[j].t===L[i].t)j++;const G=L.slice(i,j),w2=G.some(o=>o.w===2); let t=Math.max(L[i].t,now,...G.map(o=>Math.max(kE[o.k]??0,sE[o.s]??0)));if(i)while(!ok(w2?[t,t+POP]:[t]))t+=.02;was=L[i].t;now=t;for(const o of G){o.t=t;kE[o.k]=t+LIFE(o.w)+.05+RISE;if(o.s>=0)sE[o.s]=t+SMOKE}Z.push(t);if(w2)Z.push(t+POP);Z.sort((p,q)=>p-q);i=j}
 const d=now-was;for(const o of L.slice(N))o.t+=d;return L}
export const LIFE=w=>w===1?6:w===2?3.2:3.4,RISE=1.9,SMOKE=11,POP=.93;  
 
export const glow=(o,a,life,still)=>{const S=(x,p,q)=>{x=Math.min(1,Math.max(0,(x-p)/(q-p)));return x*x*(3-2*x)};return(still?Math.sin(Math.min(1,a/life)*Math.PI)*.09:S(a,0,CFG.rise)*Math.exp(-a*1.35)+(o.w===1?.22*S(a,.2,1.2)*(1-S(a,2.5,6)):0))*o.r/52*o.q};

 
 
const SEG=4;
function build(M,still){const K=CFG.slots,S=CFG.smoke,ext=[];for(let k=0;k<K;k++)ext.push([k,1],[k,3],[k,0,0],[k,0,1],[k,0,2]);for(let s=0;s<S;s++)ext.push([s,2]);
 const g=new T.InstancedBufferGeometry(),n=ext.length+K*M,A=new Float32Array(n*4),B=new Float32Array(n*4),D=new Float32Array(n*3),ball=(s,N,k)=>{const y=1-2*(s+.5)/N,r=Math.sqrt(Math.max(0,1-y*y)),a=s*2.39996+(rn(s*3+k*991+5)-.5)*.35;return[Math.cos(a)*r,y+(rn(s+k*77)-.5)*.1,Math.sin(a)*r]};
 ext.forEach(([k,kd,j=0],i)=>{A[i*4+3]=k;B[i*4]=kd;B[i*4+1]=rn(k*31+j*7+1);B[i*4+2]=rn(k*13+j*5+2);B[i*4+3]=j});
  
 for(let s=0;s<M;s++)for(let k=0;k<K;k++){const i=ext.length+s*K+k;A.set([...ball(s,M,k),k],i*4);B.set([4,rn(s*17+k*31+1),rn(s*29+k*13+2),s%4===0?1:0],i*4);const G=Math.ceil(M/6);D.set(ball(s%G,G,k+40),i*3)}
 const P=[],I=[];for(let i=0;i<=SEG;i++)P.push(-1,i/SEG,0,1,i/SEG,0);for(let i=0;i<SEG;i++)I.push(i*2,i*2+1,i*2+3,i*2,i*2+3,i*2+2);
 g.setAttribute('position',new T.BufferAttribute(new Float32Array(P),3));g.setIndex(I);g.setAttribute('iA',new T.InstancedBufferAttribute(A,4));g.setAttribute('iB',new T.InstancedBufferAttribute(B,4));g.setAttribute('iD',new T.InstancedBufferAttribute(D,3));g.instanceCount=n;
 const v4=(m,w)=>Array.from({length:m},()=>new T.Vector4(0,0,0,w)),v3=m=>Array.from({length:m},()=>new T.Vector3()),u={uO:{value:v4(K,-99)},uP:{value:v4(K,0)},uC:{value:v3(K)},uD:{value:v3(K)},uS:{value:v4(S,-1)},uL:{value:v3(S)},uE:{value:Array(K).fill(0)},uClear:{value:1},uPx:{value:.001},uStill:{value:still?1:0},uGain:{value:1},uWind:U.uWind,uWet:U.uWet};
 const base={transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide,uniforms:u},end=`gl_FragColor=vec4(max(vec3(0.),col*a),1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`;
 const mat=new T.ShaderMaterial({...base,vertexShader:`attribute vec4 iA,iB;attribute vec3 iD;varying vec3 q;varying vec3 col;varying vec4 kd;varying float clipY;uniform vec4 uO[${K}],uP[${K}],uS[${S}];uniform vec3 uC[${K}],uD[${K}],uL[${S}],uWind;uniform float uPx,uStill,uGain;

vec3 fly(vec3 d,float a,float R,float w){float k=mix(1.9,1.25,w),e=1.-exp(-k*a);return d*R*e-vec3(0.,mix(6.,11.,w)*(a-e/k),0.)+vec3(uWind.x,0.,uWind.y)*min(uWind.z,5.)*.3*a;}
vec3 star(float a,vec4 P,float R){a=max(a,0.);if(P.y<1.5)return fly(iA.xyz,a,R,P.y);float ts=.9+.06*iB.y,b=max(0.,a-ts);return fly(iD,a,R,0.)+iA.xyz*P.x*.36*(1.-exp(-2.6*b))-vec3(0.,2.2*b*b,0.);}
void main(){int s=int(iA.w+.5);float t=position.y;q=vec3(position.x,t,0.);kd=vec4(iB.x,iB.y,0.,0.);col=vec3(0.);gl_Position=vec4(2.,2.,2.,1.);
 if(iB.x>1.5&&iB.x<2.5){vec4 Z=uS[s];if(Z.w<=0.)return;vec4 V=viewMatrix*vec4(Z.xyz,1.);if(V.z>-1.)return;V.xy+=vec2(position.x*1.25,(t*2.-1.)*.85)*Z.w;col=uL[s];gl_Position=projectionMatrix*V;clipY=gl_Position.y;return;}
 vec4 O=uO[s],P=uP[s];float a=O.w,w=P.y;vec3 h,t2;float wd=1.;
 if(iB.x<.5){ 
  if(a>=.5||a<-${RISE.toFixed(1)}||uStill>.5)return;float p=1.+a/${RISE.toFixed(1)},pe=min(p,1.),len=mix(.42,.6,iB.w*.5),x0=pe-len*(1.-t),x1=x0-.02;float y0=1.-pow(1.-max(0.,x0),1.9),y1=1.-pow(1.-max(0.,x1),1.9);vec2 sw=vec2(sin(x0*9.+iB.y*6.),cos(x0*8.))*(.15+iB.w*.35)*(1.-t);h=vec3(O.x+sw.x,O.y*y0,O.z+sw.y);t2=vec3(O.x+sw.x,O.y*y1-.2,O.z+sw.y);
  col=mix(vec3(1.,.55,.2),vec3(1.,.86,.6),t)*mix(1.25,.5,min(1.,iB.w))*(1.-smoothstep(0.,.5,a))*(1.-.5*pe);wd=mix(.55,1.1,min(1.,iB.w));kd.z=min(1.,iB.w);}
 else if(a<0.||a>P.z)return;
 else if(iB.x<1.5){float e=smoothstep(0.,uStill>.5?1.2:${CFG.rise.toFixed(2)},a)*exp(-a*(uStill>.5?.5:1.3)),e2=(uStill>.5?.5:1.)*smoothstep(0.,.3,a)*exp(-a*.55)*(1.-smoothstep(P.z*.6,P.z,a));col=uC[s]*(e*(uStill>.5?.04:.08)+e2*.03);kd.y=uStill>.5?0.:exp(-a*4.)*smoothstep(0.,${CFG.rise.toFixed(2)},a);vec4 V=viewMatrix*vec4(O.xyz-vec3(0.,a*2.,0.),1.);if(V.z>-1.)return;V.xy+=vec2(position.x,t*2.-1.)*P.x*1.7;col*=P.w*uGain;gl_Position=projectionMatrix*V;clipY=gl_Position.y;return;}
 else if(iB.x<3.5){ 
  if(uStill>.5)return;float k=1.9,e=1.-exp(-k*a);vec4 V=viewMatrix*vec4(O.xyz-vec3(0.,6.*(a-e/k),0.),1.);if(V.z>-1.)return;V.xy+=vec2(position.x,t*2.-1.)*P.x*(w>1.5?.8:.98)*e;kd.z=a/P.z;kd.w=iB.y+a*0.;col=mix(mix(vec3(1.,.95,.82),vec3(.97,.94,1.),step(.5,uC[s].b)),mix(uC[s],uD[s],.35),smoothstep(0.,.3,a))*smoothstep(0.,${CFG.rise.toFixed(2)},a)*(1.-smoothstep(.25,w>.5&&w<1.5?.45:.8,a/P.z))*.3*P.w*uGain;gl_Position=projectionMatrix*V;clipY=gl_Position.y;return;}
 else{float a1=uStill>.5?1.2+a*.14:a*(.92+.16*iB.y),core=w>1.5?0.:iB.w,R=P.x*(core>.5?.52:1.)*(.9+.2*iB.z)*(w>.5&&w<1.5?.9:1.),L=a/P.z;float tau=uStill>.5?.5:(w>1.5?mix(.42,.3,L):w>.5?mix(.5,1.8,smoothstep(.0,.4,L)):mix(.34,.62,L));
  float at=a1-tau*(1.-t);h=star(at,P,R);t2=star(at-.04,P,R)-vec3(0.,.001,0.);h+=O.xyz;t2+=O.xyz;
  float li=.7+.3*iB.y,f=(uStill>.5?smoothstep(0.,.35,L):smoothstep(0.,${CFG.rise.toFixed(2)},a))*(1.-smoothstep(li*.55,li,L));vec3 c=mix(uC[s],uD[s],core);
  if(w>1.5){float b=a1-.9-.06*iB.y;c=mix(uC[s],uD[s],smoothstep(0.,${CFG.rise.toFixed(2)},b));f*=mix(.5,1.,smoothstep(0.,${CFG.rise.toFixed(2)},b));}
  c=mix(mix(vec3(1.,.95,.84),vec3(.97,.94,1.),step(.5,uC[s].b))*mix(1.2,.9,step(.5,uC[s].b)),c,smoothstep(.0,.14,L));c=mix(c,vec3(1.,.42,.12),smoothstep(.5,1.,L)*(w>.5&&w<1.5?.6:.4)*(1.-step(.5,uC[s].b))); col=c*f*(w>.5&&w<1.5?.52:.8)*mix(.4,1.,smoothstep(.12,.65,length(h-O.xyz)/P.x));wd=(w>.5&&w<1.5?.36:.52)*(1.-.25*L);kd.z=w>.5&&w<1.5?1.:.35;}
 vec4 H=viewMatrix*vec4(h,1.),E=viewMatrix*vec4(t2,1.);if(H.z>-1.||E.z>-1.)return;vec2 sa=H.xy/-H.z-E.xy/-E.z;float l=length(sa);vec2 d=l>1e-7?sa/l:vec2(0.,1.);float mn=-H.z*uPx,g=wd*2.6;if(g<mn*1.6){col*=max(.5,g/(mn*1.6));g=mn*1.6;}g*=${CITY.id==='riverside'?'(iB.x>3.5&&O.z<0.&&uC[s].g>.65?.7:1.)*':''}(.35+.65*t)*(1.-.45*smoothstep(.8,1.,t));H.xy+=vec2(-d.y,d.x)*position.x*g;q.z=h.y*.9+h.x*.7;col*=P.w*uGain;gl_Position=projectionMatrix*H;clipY=gl_Position.y;}`,
 fragmentShader:`varying vec3 q;varying vec3 col;varying vec4 kd;varying float clipY;uniform float uClear;${NOISE}
void main(){float a;vec2 p=vec2(q.x,q.y*2.-1.);
 if(kd.x>3.5||kd.x<.5){float x=q.x*q.x,h=max(0.,1.-abs(q.x));a=(exp(-x*18.)+h*h*.3)*pow(q.y,mix(2.1,1.7,kd.z))*(1.-smoothstep(.93,1.,q.y)*.75);
  
  a*=mix(1.,.35+1.5*h21(floor(vec2(q.z*1.3,q.z*.37))),kd.z*(1.-q.y*.7));}
 else if(kd.x<1.5){float r=length(p);if(r>1.)discard;float f=1.-r;a=f*f*f*(1.+2.*f)*.8+exp(-r*r*260.)*kd.y*2.;}
 else if(kd.x<2.5){float r=length(p);if(r>1.)discard;vec2 w=p*1.7+kd.y*37.;float n=vn(w+vn(w*1.7+3.)*1.3)*.62+vn(w*3.1+9.)*.38;a=smoothstep(.34,.86,n)*pow(1.-r,1.15)*1.5;}
 else{float r=length(p);if(r>1.||r<.02)discard;float g=atan(p.y,p.x)*.15915+.5;a=0.;for(int i=0;i<2;i++){float N=i==0?84.:53.,c=g*N+float(i)*.37,id=floor(c),z=h21(vec2(id,kd.w*91.+float(i)*7.)),z2=h21(vec2(id+3.,kd.w*47.)),e=.42+.56*z,x=(fract(c)-.5)*r*(i==0?2.6:2.);a+=exp(-x*x*70.)*smoothstep(e-.45,e,r)*(1.-smoothstep(e,e+.03,r))*(.35+.65*z2);}a*=(1.-.3*kd.z)*mix(.25,1.,smoothstep(.05,.55,r));}
 if(uClear<1.)a*=1.-smoothstep(uClear-.02,uClear,clipY*gl_FragCoord.w);
 if(a<.002)discard;`+end});
 const m=new T.Mesh(g,mat);m.frustumCulled=false;m.renderOrder=24;
  
 const rg=new T.InstancedBufferGeometry();rg.setAttribute('position',new T.BufferAttribute(new Float32Array([-1,0,0,1,0,0,1,1,0,-1,1,0]),3));rg.setIndex([0,1,2,0,2,3]);rg.setAttribute('iK',new T.InstancedBufferAttribute(new Float32Array(K).map((_,i)=>i),1));rg.instanceCount=K;
 const rm=new T.Mesh(rg,new T.ShaderMaterial({...base,vertexShader:`attribute float iK;varying vec2 q;varying vec3 col,vW;varying float sd;uniform vec4 uO[${K}],uP[${K}];uniform vec3 uC[${K}];uniform float uE[${K}],uGain;void main(){int s=int(iK+.5);vec4 O=uO[s],P=uP[s];q=position.xy;sd=iK;gl_Position=vec4(2.,2.,2.,1.);col=vec3(0.);vW=vec3(0.,-1.,0.);if(uE[s]<.004)return;col=mix(uC[s],vec3(1.,.8,.5),.3)*uE[s]*uGain;vec4 V=viewMatrix*vec4(O.x,-O.y*mix(.05,2.9,position.y),O.z,1.);if(V.z>-1.)return;V.x+=position.x*P.x*1.25;vW=V.xyz*mat3(viewMatrix);gl_Position=projectionMatrix*V;}`,
 fragmentShader:`varying vec2 q;varying vec3 col,vW;varying float sd;uniform float uWet;${NOISE}
void main(){if(vW.y>-.001)discard;vec2 g=cameraPosition.xz+vW.xz*cameraPosition.y/-vW.y;float pd=uWet*smoothstep(.42,.60,vn(g*.13+11.)*.7+vn(g*.5)*.3);if(pd<.01)discard;
 float x=q.x+(vn(g*2.3)-.5)*.34+(vn(g*7.)-.5)*.12,c=exp(-x*x*3.4)*(.55+.9*vn(vec2(x*5.+sd*9.,q.y*1.3))),a=c*smoothstep(0.,.3,q.y)*(1.-smoothstep(.45,1.,q.y))*pd*(1.-smoothstep(.75,1.,abs(q.x)))*.15;if(a<.002)discard;`+end}));rm.frustumCulled=false;rm.renderOrder=23;
 return{m,r:rm,u,g,n,keep:ext.length,K,tris:()=>g.instanceCount*SEG*2+K*2,free(){g.dispose();mat.dispose();rg.dispose();rm.material.dispose()}}}

 
function audio(){let ac,nb;const btn=document.querySelector('#snd'),on=()=>!document.hidden&&btn?.getAttribute('aria-pressed')==='true';
 const wake=()=>{if(!on()){ac?.close();ac=null;return}if(!ac){const Context=globalThis.AudioContext||globalThis.webkitAudioContext;if(!Context)return;ac=new Context();nb=ac.createBuffer(1,ac.sampleRate*2,ac.sampleRate);const d=nb.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1}ac.resume()},click=()=>setTimeout(wake,0);
 const visibility=()=>{if(document.hidden)ac?.suspend();else if(ac&&on())ac.resume()};
 document.addEventListener('visibilitychange',visibility);
 addEventListener('click',click);
 const stopAudio=()=>{ac?.close();ac=null};
 document.addEventListener('soundoff',stopAudio);
 addEventListener('pagehide',stopAudio);
 const noise=(t,f0,f1,dur,v,type='lowpass',at=0)=>{const s=ac.createBufferSource(),f=ac.createBiquadFilter(),g=ac.createGain();s.buffer=nb;s.loop=true;f.type=type;f.frequency.setValueAtTime(f0,t);f.frequency.exponentialRampToValueAtTime(f1,t+dur);g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(v,t+.012+at);g.gain.exponentialRampToValueAtTime(.0001,t+dur);s.connect(f).connect(g).connect(ac.destination);s.start(t,Math.random());s.stop(t+dur+.05)};
 const live=()=>ac?.state==='running'&&on();
 return{boom(w,delay,v){if(!live())return;const t=ac.currentTime+delay;noise(t,620,70,1.5,.34*v);const o=ac.createOscillator(),g=ac.createGain();o.frequency.setValueAtTime(74,t);o.frequency.exponentialRampToValueAtTime(34,t+.5);g.gain.setValueAtTime(.42*v,t);g.gain.exponentialRampToValueAtTime(.0001,t+.7);o.connect(g).connect(ac.destination);o.start(t);o.stop(t+.8);if(w)noise(t+.9,5200,3600,2,.018*v,'highpass',.5)},
  tick(last){if(!live())return;const t=ac.currentTime,o=ac.createOscillator(),g=ac.createGain();o.frequency.value=last?880:587;g.gain.setValueAtTime(.05,t);g.gain.exponentialRampToValueAtTime(.0001,t+.22);o.connect(g).connect(ac.destination);o.start(t);o.stop(t+.25)},
  free(){removeEventListener('click',click);
   document.removeEventListener('visibilitychange',visibility);
   document.removeEventListener('soundoff',stopAudio);
   removeEventListener('pagehide',stopAudio);
   stopAudio()}}}

 
const CSS=`${CITY.id==='riverside'?`
#cd .greeting{left:20px;transform:none;text-align:left}
#cd .greeting.on{top:max(19vh,134px)}
#cd .greeting b:lang(th){letter-spacing:0;margin-bottom:4px}
#cd .greeting b:lang(en){margin-top:8px}
@media(max-height:520px) and (orientation:landscape){
 #cd .greeting b:lang(en){margin-top:2px;font-size:12px}
 #cd .greeting span{font-size:11px}
}
@media(max-width:760px){#cd .greeting{left:18px}#cd .n{font-size:11px}body.play #cd .greeting.on{top:max(19vh,152px)}}
`:''}#cd{position:fixed;inset:0;pointer-events:none;z-index:2;color:#f5f4f2;text-align:center;font-variant-numeric:tabular-nums}#cd>*{position:absolute;left:50%;transform:translateX(-50%);white-space:nowrap;text-shadow:0 1px 14px rgba(17,18,20,.85)}
#cd .s{top:74px;font-size:14px;line-height:1.4;padding:7px 14px;border-radius:4px;background:rgba(17,18,20,.72);text-shadow:none}#cd .s b{font-weight:600;margin-left:8px}#cd .s b:empty{display:none}
#cd .b{top:78px;font-weight:700;line-height:1;opacity:0;transition:opacity .5s}#cd .b.on{opacity:1}#cd .b span{display:block;font-size:16px;font-weight:500;margin-bottom:6px}#cd .b b{display:block;font-size:48px;font-weight:700}#cd .b.t b{font-size:76px}#cd canvas{left:0;top:0;transform:none}
#cd .n{left:auto;right:18px;transform:none;bottom:calc(var(--ft,29px) + 6px);font-size:11px;line-height:1.3;color:#e6e6e6;background:rgba(17,18,20,.72);padding:2px 7px;border-radius:3px;text-shadow:none}
@media(max-width:760px){body.play #cd .b{top:136px}#cd .b span{font-size:13px}body.play #cd .s{top:130px;left:18px;transform:none;font-size:12px;padding:6px 10px}body:not(.play) #cd .s{top:62px}body.menu #cd .s{display:none}#cd .n{bottom:calc(var(--ft,40px) + 4px)}}
@media(max-height:520px) and (orientation:landscape){#cd .b,body.play #cd .b{top:62px}#cd .b b{font-size:40px}#cd .b.t b{font-size:60px}#cd .s{top:62px!important;left:50%!important;right:auto!important;transform:translateX(-50%)!important}}
#cd .greeting{--size:min(8.75vw,6.875vh);top:78px;font-weight:700;line-height:1.3;opacity:0;transition:opacity .5s}
#cd .greeting.on{opacity:1}
#cd .greeting b:lang(th) span{display:inline;font:inherit;margin-left:-.1em}
#cd .greeting span{display:block;font-size:min(14px,3.3vw);font-weight:500}
#cd .greeting b{display:block;font-size:calc(var(--size)*.8)}
#cd .greeting b:lang(th){font:700 var(--size)/1.6 "Thonburi","Leelawadee UI","Noto Sans Thai",system-ui,sans-serif}
#cd .greeting b:lang(en){font-size:calc(var(--size)*.52)}
@media(max-width:760px){body.play #cd .greeting{top:140px}}
@media(max-height:520px) and (orientation:landscape){
 #cd .n{right:var(--safe-right)}
 #cd .greeting b:lang(th){line-height:1.45;margin-bottom:2px}
 body.play #cd .greeting.on{top:calc(var(--safe-top) + 110px);left:var(--safe-left);--size:18px}
 body:not(.play) #cd .greeting.on{left:var(--safe-left);--size:18px}
 #cd .s,body.play #cd .b,#cd .b{top:calc(var(--safe-top) + 62px)!important}
 body.menu #cd .s,body.menu #cd .b,body.menu #cd .greeting{visibility:hidden}
}
@media(prefers-reduced-motion:reduce){#cd .b,#cd .greeting{transition:none}}`;
const hhmm=s=>{const m=Math.floor((((s%86400)+86400)%86400)/60);return String(m/60|0).padStart(2,'0')+':'+String(m%60).padStart(2,'0')};
function ui(){const e=document.createElement('div');e.id='cd';let sh=null;try{sh=new CSSStyleSheet();sh.replaceSync(CSS);document.adoptedStyleSheets=[...document.adoptedStyleSheets,sh]}catch{const s=document.createElement('style');s.textContent=CSS;e.append(s)}
 const mk=(c,...k)=>{const d=document.createElement('div');d.className=c;d.append(...k);e.append(d);return d},el=t=>document.createElement(t),st=el('span'),sb=el('b'),bs=el('span'),bb=el('b'),s=mk('s',st,sb),b=mk('b',bs,bb),n=mk('n');b.setAttribute('role','status');s.setAttribute('role','timer');document.body.append(e);
  
 const approvedThai='สวัสดีปีใหม่',year=el('span'),greeting=mk('greeting',year);
 greeting.setAttribute('role','status');
 greeting.setAttribute('aria-hidden','true');
 greeting.hidden=true;
 for(const [lang,text] of [['th',approvedThai],['zh-Hant',TXT.zh.hny],['en',TXT.en.hny]]){
   const line=el('b');
   line.lang=lang;
   if(lang==='th'){
     const suffix=el('span');
     suffix.textContent=text.slice(-4);
     line.append(text.slice(0,-4),suffix);
   }else line.textContent=text;
   greeting.append(line);
 }
 let ready=false,show=false;
 const reveal=()=>{
   greeting.hidden=!ready;
   greeting.classList.toggle('on',ready&&show);
   if(greeting.getAttribute('aria-hidden')!==String(!show))greeting.setAttribute('aria-hidden',String(!show));
 };
  
 if(document.fonts?.load){
   const family=getComputedStyle(greeting.children[1]).fontFamily;
   const font=`700 32px ${family}`;
   document.fonts.load(font,approvedThai).then(()=>{
     const ctx=el('canvas').getContext('2d');
     ctx.font=font;
     const glyph=c=>{
       ctx.clearRect(0,0,64,64);
       ctx.fillText(c,8,44);
       return ctx.getImageData(0,0,64,64).data;
     };
     const missing=glyph('\u0378');
     ready=[...new Set(approvedThai)].every(c=>glyph(c).some((v,i)=>v!==missing[i]));
     reveal();
   }).catch(()=>{});
 }
 const set=(o,x)=>{if(o.textContent!==x)o.textContent=x},p2=v=>String(v).padStart(2,'0');
  
 let cv=null,pt=null;function burst(t){if(t>1.7){cv?.remove();cv=null;return}const d=Math.min(2,devicePixelRatio||1),W=Math.min(innerWidth,520),H=Math.min(innerHeight*.5,420);if(!pt){cv=el('canvas');cv.width=W*d;cv.height=H*d;cv.style.cssText=`width:${W}px;height:${H}px;left:${(innerWidth-W)/2}px`;e.append(cv);const r=bb.getBoundingClientRect(),z=parseFloat(getComputedStyle(bb).fontSize)||76,x=el('canvas'),Q=Math.ceil(z*1.2);x.width=x.height=Q;const g=x.getContext('2d');g.font=`700 ${z}px ${getComputedStyle(bb).fontFamily}`;g.textAlign='center';g.textBaseline='middle';g.fillText('0',Q/2,Q/2);const D=g.getImageData(0,0,Q,Q).data,cy=(r.height?r.top+r.height/2:170);pt=[];for(let i=0,k=0;pt.length<420&&k<9000;k++){const X=rn(k*3+1)*Q|0,Y=rn(k*7+2)*Q|0;if(D[(Y*Q+X)*4+3]>120)pt.push([W/2+X-Q/2,cy+Y-Q/2,rn(++i*11),rn(i*13),rn(i*17)])}}
  if(!cv)return;const g=cv.getContext('2d');g.setTransform(d,0,0,d,0,0);g.clearRect(0,0,W,H);g.globalCompositeOperation='lighter';for(const[x,y,a,b,c]of pt){const u=Math.max(0,t-a*.28),v=u*u*(60+b*150)+u*14,al=Math.min(1,.95-(u/(.8+c*.55)))*.9;if(al<=0)continue;const X=x+(b-.5)*u*u*90+Math.sin(u*5+c*6)*u*7,Y=y-v,r=1.5+c*1.3;g.fillStyle=`rgba(255,${205+c*40|0},${130+c*90|0},${al})`;g.beginPath();g.ellipse(X,Y,r*.75,r*(1+u*3.2),0,0,7);g.fill()}}
 return{draw(s0,y,L,mode){
   const X=TXT[L]||TXT.zh,left=Math.ceil(-s0);
   e.hidden=mode==='off';
   show=mode==='full'&&s0>=0&&s0<CFG.off;
   if(show)set(year,`${y} · ${y+543}`);
   reveal();
   if(e.hidden)return;
   const quiet=mode==='quiet',big=!quiet&&s0>=CFG.big&&s0<0;
   n.hidden=mode!=='full'||s0<CFG.from||s0>=CFG.off;
   set(n,X.note);
   if(!n.hidden){
    n.style.fontSize='';
    const width=innerWidth-2*parseFloat(getComputedStyle(n).right);
    if(n.offsetWidth>width)n.style.fontSize=11*(width-16)/(n.offsetWidth-14)+'px';
   }
   b.classList.toggle('on',big);
   b.classList.toggle('t',big&&left<=10);
   b.setAttribute('aria-live',big&&(left===60||left===10)?'polite':'off');
   s.hidden=show||big||s0<CFG.from;
   if(big){set(bs,X.pre);set(bb,String(left))}
   else if(quiet){set(st,s0>=0?X.wish:X.time);set(sb,s0>=CFG.end?'':hhmm(s0))}
   else if(s0<0){set(st,X.pre);set(sb,`${p2(left/3600|0)}:${p2((left/60|0)%60)}:${p2(left%60)}`)}
 },burst,free(){e.remove();if(sh)document.adoptedStyleSheets=document.adoptedStyleSheets.filter(x=>x!==sh)}}}

 
 
 
export function screenState(s,y,lang='zh',mode='full'){if(mode!=='full')return{mode,festive:false,phase:mode,left:0,year:y,main:'',sub:''};const X=TXT[lang]||TXT.zh,left=Math.max(0,Math.ceil(-s)),p2=v=>String(v).padStart(2,'0'),phase=s<CFG.big?'pre':s<0?'last':s<9?'go':s<CFG.end?'show':'greet';return{mode,festive:true,phase,left,year:y,main:s<CFG.big?`${p2(left/3600|0)}:${p2((left/60|0)%60)}:${p2(left%60)}`:s<0?String(left):X.hny,sub:s<0?X.pre:String(y)}}
 
export function paintScreen(g,w,h,o,{bg='#0d0e10',ink='#f5f4f2',font='"Ride TC","PingFang TC",system-ui,sans-serif'}={}){g.save();g.setTransform(1,0,0,1,0,0);g.fillStyle=bg;g.fillRect(0,0,w,h);g.fillStyle=ink;g.textAlign='center';g.textBaseline='middle';const fit=(t,y,z,wt)=>{g.font=`${wt} ${z}px ${font}`;const m=g.measureText(t).width;if(m>w*.88)g.font=`${wt} ${z*w*.88/m}px ${font}`;g.fillText(t,w/2,y)};fit(o.sub,h*.2,h*.13,500);fit(o.main,h*.58,h*(o.phase==='last'?.66:.42),700);g.restore()}

 
 
const over=(get,set,eq)=>{let base=null,put=null;return{to(f){const c=get();if(put===null||!eq(c,put))base=c;put=f(base);set(put)},undo(){if(put!==null&&eq(get(),put))set(base);put=base=null}}};
const colOver=c=>over(()=>c.toArray(),v=>c.fromArray(v),(a,b)=>a.every((x,i)=>Math.abs(x-b[i])<1e-5));
export async function start(ride,{cd,onTick,onLight,look}={}){if(!/^(localhost|127\.0\.0\.1)$/.test(location.hostname))cd=NaN; const hear=new Set(onTick?[onTick]:[]);const q=ride.q,lite=!!q.lite,mm=matchMedia('(prefers-reduced-motion: reduce)'),still=mm.matches,t0=performance.now(),sim=Number.isFinite(cd);
 const now=()=>{if(!sim)return rel(Date.now()+off);const y=rel(Date.now()+off).y;return{s:cd+(performance.now()-t0)/1000,y}};
 if(!sim)await calibrate();let s0=now();if(s0.s<CFG.from-3600||s0.s>=CFG.off)return null;
 const M=still?CFG.still:lite?CFG.stars.phone:CFG.stars.high,PG=program(still),SM=PG.filter(o=>o.s>=0),D=ui();let snd=null,fw=null,raf=0,tm=0,dead=false,li=-1,lastS=1e9,tick=-1,sync=0,said='',cut=1,mode='quiet',mT=0,mB=false;
 const poll=async()=>{if(mB)return;mB=true;mT=performance.now();const m=await readMode(mode);mB=false;if(dead||m===mode)return;mode=m;lastS=1e9;if(raf||tm){cancelAnimationFrame(raf);clearTimeout(tm);loop()}};mode=await readMode(mode);mT=performance.now();
 const slots=Array(CFG.slots).fill(null),smk=Array(CFG.smoke).fill(null),V=new T.Vector3(),fogO=colOver(U.uFogC.value),hemO=colOver(hemi.color),num=(o,k)=>over(()=>o[k],v=>{o[k]=v},(a,b)=>Math.abs(a-b)<1e-6),intO=num(hemi,'intensity'),envO=num(ride.scene,'environmentIntensity'),stat={frames:0,ms:0,live:0,flash:0};
  
 const F=CFG.fire,SITE=F&&(()=>{const I=ride.idx,k=I.origin,P=F.multi!==false&&F.points?.length?F.points:[F];return P.map(p=>({at:p.x!=null?[p.x,p.z]:[(p.lon-k.lon)*(I.kx||Math.PI/180*6378137*Math.cos(k.lat*Math.PI/180)),-(p.lat-k.lat)*(I.kz||110774)],up:p.up||F.up,size:p.size??F.size}))})(),AX=F&&[Math.sin(F.along*Math.PI/180),-Math.cos(F.along*Math.PI/180)];
  
 const site=o=>SITE[siteIndex(o.i,SITE.length)];
 const aim=o=>{const P=site(o),u=o.x*F.spread[0],v=T.MathUtils.clamp((o.d-1.1)/.4,-1,1)*F.spread[1];const H=o.lo?F.low:P.up;return[P.at[0]+AX[0]*u-AX[1]*v,H[0]+(H[1]-H[0])*o.h,P.at[1]+AX[1]*u+AX[0]*v]},far=p=>Math.hypot(p[0]-ride.cam.position.x,p[1]-ride.cam.position.y,p[2]-ride.cam.position.z);
 function arm(){if(fw)return;fw=build(M,still);ride.scene.add(fw.m);ride.scene.add(fw.r)}
 function disarm(){if(!fw)return;ride.scene.remove(fw.m);ride.scene.remove(fw.r);fw.free();fw=null;fogO.undo();hemO.undo();intO.undo();envO.undo();U.uFire?.value.set(0,0,0);onLight?.(HOT,0);slots.fill(null);smk.fill(null)}
 const C=new T.Vector3(),FP=new T.Vector3(),HOT=new T.Vector3(),W3=new T.Vector3();
 function shoot(s){const u=fw.u,R=ride.R,h=R.domElement.height||1;u.uPx.value=2*Math.tan(ride.cam.fov*Math.PI/360)/h*(ride.dpr>1.3?1.5:1);const nt=U.uNight.value;u.uGain.value=.3+.7*nt;C.set(0,0,0);FP.set(0,0,0);let fl=0,n=0;const on=[];
  const portrait=CITY.id==='riverside'&&ride.cam.aspect<1&&innerWidth<=760;
  const landscape=CITY.id==='riverside'&&ride.cam.aspect>1&&innerHeight<=520;
  if(portrait||landscape)ride.cam.updateMatrixWorld();
   
  const line=portrait&&document.querySelector('#cd .greeting.on b:lang(en)');
  u.uClear.value=line?1-2*(line.getBoundingClientRect().bottom+20)/innerHeight:1;
  for(let i=0;i<PG.length;i++){const o=PG[i],a=s-o.t,k=o.k,life=LIFE(o.w),sl=slots[k];if(a<-RISE)break;if(a>life){if(sl?.i===i){slots[k]=null;u.uO.value[k].w=-99;u.uE.value[k]=0}continue}
   if(sl?.i!==i){const p=aim(o),c=PAL[o.pal];slots[k]={i,p};u.uO.value[k].set(p[0],p[1],p[2],a);u.uP.value[k].set(o.r*site(o).size,o.w,life,(i?1:1.2)*(o.lo?.42:o.q<1?.8:1) );u.uC.value[k].set(...c[0]);u.uD.value[k].set(...c[1]);if(a<.3)slots[k].snd=1}
    
   const center=u.uO.value[k],size=u.uP.value[k],p=slots[k].p;
   center.set(...p);size.x=o.r*site(o).size;
   if(portrait)portraitBurst(ride.cam,p,o,center,size);
   else if(landscape)landscapeBurst(ride.cam,p,o,center,size);
   else size.w=(i?1:1.2)*(o.lo?.42:o.q<1?.8:1);
   u.uO.value[k].w=a;n++;const S=slots[k];if(a>=0){const near=Math.min(1.3,300/far(S.p)); if(S.snd){S.snd=0;snd?.boom(o.w,far(S.p)/343,(.55+.45*o.r/60)*(s>CFG.show?.6:1)*near*o.q)}
    const e=glow(o,a,life,still)*near,c=u.uC.value[k];u.uE.value[k]=still?e:Math.max(e,.55*o.q*T.MathUtils.smoothstep(a,0,.4)*(1-T.MathUtils.smoothstep(a,life*.3,life*.85))*o.r/60);
    fl+=e;C.addScaledVector(c,e);FP.addScaledVector(W3.set(...S.p),e);on.push([S.p,c,e])}else u.uE.value[k]=0}
  const m=fl/(1+fl*.55)*1.15; if(fl>1e-4){FP.multiplyScalar(1/fl);C.multiplyScalar(1/fl)}HOT.copy(C);C.multiplyScalar(.6).addScalar(.4);stat.live=n;stat.flash=m*nt;
   
  const z=U.uWind.value;for(const o of SM){const a=s-o.t-.25;if(a<0)break;const p=smk[o.s];if(a>SMOKE){if(p?.i===o.i){smk[o.s]=null;u.uS.value[o.s].w=0}continue}if(p?.i!==o.i)smk[o.s]={i:o.i,p:slots[o.k]?.i===o.i?slots[o.k].p:aim(o)};const q=smk[o.s].p,v=Math.min(z.z,5)*.5*a,X=q[0]+z.x*v,Z=q[2]+z.y*v,Y=q[1]-6+a*.6;u.uS.value[o.s].set(X,Y,Z,o.r*site(o).size*(.62+.75*(1-Math.exp(-a*.35))));
   const f=T.MathUtils.smoothstep(a,0,1.2)*(1-T.MathUtils.smoothstep(a,SMOKE*.45,SMOKE)),L=u.uL.value[o.s].set(.074,.03,.062);for(const[b,c,e]of on)L.addScaledVector(c,e*.2*Math.exp(-((b[0]-X)**2+(b[1]-Y)**2+(b[2]-Z)**2)/11000));L.multiplyScalar(f*nt)}
  const g=m*nt;onLight?.(HOT,g,on); if(U.uFire){U.uFire.value.copy(HOT).multiplyScalar(g*CFG.flash.fire);U.uFireP.value.copy(FP)}
  fogO.to(b=>b.map((v,i)=>v+C.getComponent(i)*g*CFG.flash.fog));intO.to(b=>b+g*CFG.flash.hemi);envO.to(b=>b+g*CFG.flash.env);hemO.to(b=>{const w=Math.min(1,g)*.45;return b.map((v,i)=>v*(1-w)+C.getComponent(i)*.72*w)})}
  
 let lk=null;const nolook=()=>{lk=0},touch=['pointerdown','keydown','wheel'];
 function lookUp(s){if(still||!CFG.look||look===false||lk===0)return;if(s>3.6){if(lk)ride.peek(lk[0],lk[1]);lk=0;return}if(s<.1)return;if(!lk){if(s>1||!/walk|ride/.test(ride.state)||Math.abs(ride.pl.v)>.3||!ride.peek){lk=0;return}const a=ride.viewA-ride.pl.a;ride.cam.getWorldDirection(V);const f=(V.y/Math.hypot(V.x,V.z)*11.2+.2)/14.6;if(f>.1){lk=0;return}lk=[Math.atan2(Math.sin(a),Math.cos(a)),Math.max(0,f)];touch.forEach(k=>addEventListener(k,nolook,true))}
  const e=T.MathUtils.smootherstep(s,.1,.8)*(1-T.MathUtils.smootherstep(s,2.3,3.6));ride.peek(lk[0],lk[1]+(CFG.look-lk[1])*e)}
 function loop(){if(dead)return;const{s,y}=now(),x=performance.now();if(s>=CFG.off||s<CFG.from-3600){stop();return}
   
  if(!sim&&x-sync>6e5&&(s<-90||s>200)){sync=x;calibrate()}
  if(x-mT>1e3*(s>-600&&s<CFG.end?CFG.pollNear:CFG.poll))poll();const run=SITE&&mode==='full'&&s>=-100&&s<CFG.end;if(run){arm();if(s>=0&&s<4)lookUp(s);if(s>=0&&s<1.8&&!still)D.burst(s);shoot(s); const P=ride.perf?.ms;if(P?.length>40&&++stat.frames%60===0&&s>2){let z=0;for(let i=P.length-40;i<P.length;i++)z+=P[i];if(z/40>36&&cut>.3){cut=Math.max(.3,cut*.7);fw.g.instanceCount=fw.keep+Math.round(M*cut)*fw.K}}}else disarm();
  const sec=Math.floor(s),L=ride.lang+(run&&s>=0);if(sec!==lastS||L!==li){const A=mode==='full'&&s>=-600&&s<CFG.end;if(A&&!snd)snd=audio();if(snd&&!A){snd.free();snd=null}if(sec!==tick&&s<0&&s>=-10){snd?.tick(sec===-1)}tick=sec;lastS=sec;li=L;D.draw(sec+1e-4,y,ride.lang,mode);if(s>=CFG.from){const o=screenState(sec+1e-4,y,ride.lang,mode),k=o.mode+o.main+o.sub;if(k!==said){said=k;for(const f of hear)try{f(o)}catch(e){console.error('countdown',e)}}}}
  stat.ms+=(performance.now()-x-stat.ms)*.05;
   
  if(run)raf=requestAnimationFrame(loop);else tm=setTimeout(loop,1000-((now().s%1+1)%1)*1000+5)}
 const vis=()=>{if(document.visibilityState==='visible'&&!sim&&!dead){const s=now().s;if(s<-90||s>200){sync=performance.now();calibrate()}}if(document.visibilityState==='visible'&&!dead)poll()};
 function stop(){dead=true;if(lk)ride.peek(lk[0],lk[1]);touch.forEach(k=>removeEventListener(k,nolook,true));cancelAnimationFrame(raf);clearTimeout(tm);removeEventListener('visibilitychange',vis,true);disarm();snd?.free();D.free()}
 addEventListener('visibilitychange',vis,true);sync=performance.now();loop();
 return{stop,on(f){hear.add(f);const n=now();if(n.s>=CFG.from)f(screenState(Math.floor(n.s)+1e-4,n.y,ride.lang,mode));return()=>hear.delete(f)},stat,clock,CFG,now,get cut(){return cut},get mode(){return mode},recheck:poll,get tris(){return fw?fw.tris():0},program:PG}}

export function siteIndex(i,n){return n<2?0:((n>>1)+i*(n%2?2:1))%n}
