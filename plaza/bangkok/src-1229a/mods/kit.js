 
 
import * as T from 'three';import {fx,U} from '../core/fx.js';import {rnd,rgb} from '../core/geo.js';import {atlas,W as CW,H as CH} from './kitart.js';
export {T,U,rnd,rgb,CW,CH};
 
export const cell=(i,x0=0,y0=0,x1=CW,y1=CH)=>[((i%4)+x0/CW)/4,((i>>2)+y0/CH)/4,((i%4)+x1/CW)/4,((i>>2)+y1/CH)/4],item=k=>{const x=k%5,y=(k/5|0)*1.7;return cell(15,x+.02,y+.03,x+.98,y+1.67)};
 
export const ROOM={服飾:0,咖啡:1,藥妝:2,鞋包:3,餐廳:4,伴手禮:5,金飾:8,櫥窗:9,大廳:10,小吃:11,茶:12,水果:13};
 
export class B{constructor(){this.p=[];this.n=[];this.u=[];this.c=[];this.s=[];this.x=[];this.i=[]}
 v(p,n,u,v,c,k,e,x){this.p.push(p[0],p[1],p[2]);this.n.push(n[0],n[1],n[2]);this.u.push(u,v);this.c.push(c[0],c[1],c[2]);this.s.push(k,e);this.x.push(x[0],x[1],x[2],x[3])}
  
 q(a,b,c,d,n,uv,col,k=3,e=0,X){const i=this.p.length/3,x=X||[Z4,Z4,Z4,Z4];this.v(a,n,uv[0],uv[1],col,k,e,x[0]);this.v(b,n,uv[2],uv[1],col,k,e,x[1]);this.v(c,n,uv[2],uv[3],col,k,e,x[2]);this.v(d,n,uv[0],uv[3],col,k,e,x[3]);this.i.push(i,i+1,i+2,i,i+2,i+3)}
 get tris(){return this.i.length/3}
  
 wind(){const p=this.p,n=this.n,I=this.i;for(let t=0;t<I.length;t+=3){const a=I[t]*3,b=I[t+1]*3,c=I[t+2]*3,x=p[b]-p[a],y=p[b+1]-p[a+1],z=p[b+2]-p[a+2],u=p[c]-p[a],v=p[c+1]-p[a+1],w=p[c+2]-p[a+2];if((y*w-z*v)*(n[a]+n[b]+n[c])+(z*u-x*w)*(n[a+1]+n[b+1]+n[c+1])+(x*v-y*u)*(n[a+2]+n[b+2]+n[c+2])<0){const k=I[t+1];I[t+1]=I[t+2];I[t+2]=k}}return this}
 mesh(mat,o={}){this.wind();const g=new T.BufferGeometry(),f=(n,a,k)=>g.setAttribute(n,new T.Float32BufferAttribute(a,k));f('position',this.p,3);f('normal',this.n,3);f('uv',this.u,2);f('color',this.c,3);f('ast',this.s,2);f('aux',this.x,4);g.setIndex(this.i);g.computeBoundingSphere();const m=new T.Mesh(g,mat);m.castShadow=!!o.cast;m.receiveShadow=true;m.layers.enable(1);m.matrixAutoUpdate=false;return m}}
export const Z4=[0,0,0,0],U0=[0,0,1,1];
 
export class F{constructor(b,o,r,n){this.b=b;this.o=o;this.r=r;this.n=[n[0],0,n[1]];this.R=[r[0],0,r[1]];this.L=[-r[0],0,-r[1]]}
 P(h,y,d){return[this.o[0]+this.r[0]*h+this.n[0]*d,y,this.o[1]+this.r[1]*h+this.n[2]*d]}
 face(h0,y0,h1,y1,d,uv,c,k,e,x){this.b.q(this.P(h0,y0,d),this.P(h1,y0,d),this.P(h1,y1,d),this.P(h0,y1,d),this.n,uv,c,k,e,x)}
  
 box(h0,y0,d0,h1,y1,d1,c,k=3,e=0,f='FLRT',uv=U0){const P=(h,y,d)=>this.P(h,y,d),b=this.b;for(const s of f){if(s==='F')b.q(P(h0,y0,d1),P(h1,y0,d1),P(h1,y1,d1),P(h0,y1,d1),this.n,uv,c,k,e);else if(s==='K')b.q(P(h1,y0,d0),P(h0,y0,d0),P(h0,y1,d0),P(h1,y1,d0),this.n.map(v=>-v),uv,c,k,e);else if(s==='L')b.q(P(h0,y0,d0),P(h0,y0,d1),P(h0,y1,d1),P(h0,y1,d0),this.L,uv,c,k,e);else if(s==='R')b.q(P(h1,y0,d1),P(h1,y0,d0),P(h1,y1,d0),P(h1,y1,d1),this.R,uv,c,k,e);else if(s==='T')b.q(P(h0,y1,d1),P(h1,y1,d1),P(h1,y1,d0),P(h0,y1,d0),UP,uv,c,k,e);else b.q(P(h0,y0,d0),P(h1,y0,d0),P(h1,y0,d1),P(h0,y0,d1),DN,uv,c,k,e)}}
  
 slope(h0,h1,yb,db,yf,df,uv,c,k,e){const l=Math.hypot(df-db,yb-yf),n=[this.n[0]*(yb-yf)/l,(df-db)/l,this.n[2]*(yb-yf)/l];this.b.q(this.P(h0,yf,df),this.P(h1,yf,df),this.P(h1,yb,db),this.P(h0,yb,db),n,uv,c,k,e)}
 cyl(h,y,d,r,H,c,k=3,e=0,n=8,r2=r,cap=1){for(let i=0;i<n;i++){const a=i/n*6.2832,b=(i+1)/n*6.2832,m=(a+b)/2,N=[this.r[0]*Math.cos(m)-this.n[0]*Math.sin(m),0,this.r[1]*Math.cos(m)-this.n[2]*Math.sin(m)],Q=(t,R,Y)=>this.P(h+Math.cos(t)*R,Y,d-Math.sin(t)*R);this.b.q(Q(b,r,y),Q(a,r,y),Q(a,r2,y+H),Q(b,r2,y+H),N,U0,c,k,e);if(cap&&i<n-2){const j=this.b.p.length/3;for(const t of[0,i+1,i+2])this.b.v(Q(t/n*6.2832,r2,y+H),UP,.5,.5,c,k,e,Z4);this.b.i.push(j,j+1,j+2)}}}}
export const UP=[0,1,0],DN=[0,-1,0];
const GLSL={vPars:'attribute vec2 ast;attribute vec4 aux;varying vec2 vA,vFuv;varying vec4 vX;',vMain:'vA=ast;vFuv=uv;vX=aux;',
 fPars:`varying vec2 vA,vFuv;varying vec4 vX;uniform sampler2D uYA,uYS;vec3 gE=vec3(0.);float gM=0.;
 
 float tube(float b,float w){float a=fwidth(b)+.004;return smoothstep(w+a,w-a*.3,abs(b));}
 vec3 bgOf(float s){return s<.5?vec3(.42,.012,.010):s<1.5?vec3(.80,.42,.035):s<2.5?vec3(.012,.13,.06):s<3.5?vec3(.014,.012,.014):s<4.5?vec3(.80,.72,.56):s<5.5?vec3(.030,.034,.040):s<6.5?vec3(.21,.105,.045):s<7.5?vec3(.62,.555,.43):s<8.5?vec3(.012,.055,.20):vec3(.36,.085,.035);}
 vec3 fgOf(float s,float p){return s<.5?vec3(1.,.60,.10):s<1.5?vec3(.46,.010,.008):s<2.5?vec3(1.,.66,.16):s<3.5?(p<.34?vec3(1.,.16,.07):p<.62?vec3(1.,.55,.10):p<.82?vec3(1.,.20,.42):vec3(.30,.95,.62)):s<4.5?vec3(.52,.012,.010):s>6.5&&s<7.5?vec3(.010,.022,.095):s<6.5&&s>5.5||s>8.5?vec3(1.,.86,.62):vec3(.95,.97,1.);}
 vec3 tbOf(float s,float p){return s<.5?(p<.4?vec3(1.,.34,.05):p<.75?vec3(1.,.10,.20):vec3(.25,1.,.45)):s<1.5?vec3(1.,.05,.03):s<2.5?vec3(1.,.42,.06):s<3.5?(p<.5?vec3(.10,.75,1.):vec3(1.,.10,.34)):s<4.5?vec3(1.,.07,.04):vec3(1.,.80,.52);}
 
 vec3 facade(vec2 q,vec4 a,vec3 pan,float n,out float gl){float ty=floor(a.z),sd=fract(a.z);vec2 f=fract(q),id=floor(q),w=fwidth(q)+1e-4;vec2 lo=vec2(.5-a.x*.5,(1.-a.y)*.42),hi=vec2(.5+a.x*.5,(1.-a.y)*.42+a.y);
  vec2 s=smoothstep(lo-w*.5,lo+w*.5,f)*(1.-smoothstep(hi-w*.5,hi+w*.5,f));float far=smoothstep(.35,.9,max(w.x,w.y));if(ty==1.||ty==2.)s.x=mix(s.x,1.,ty-1.);gl=mix(s.x*s.y,a.x*a.y,far);if(ty==4.)gl=0.;
  float h=h21(id+floor(sd*97.)),h2=h21(id*1.7+floor(sd*61.)+5.);vec3 c=pan*(.90+.14*h21(id+3.)*(1.-far));
  
  vec2 jt=smoothstep(vec2(.012)+w,vec2(0.),abs(fract(q*vec2(2.,2.))-.5)*-1.+.5);c*=1.-.22*max(jt.x,jt.y)*(1.-far)*(1.-step(.5,abs(ty-1.)<.5?1.:0.));c*=1.-.45*smoothstep(.10,.0,f.y-hi.y)*step(hi.y,f.y)*(1.-far);
  if(ty==3.){float v=fract(q.x*3.),e=smoothstep(.30,.36,v)*(1.-smoothstep(.64,.70,v));gl*=mix(1.,.45,e);c=mix(c,pan*1.25,e);}
  if(ty==5.){gl=0.;vec2 j2=smoothstep(vec2(.012)+w,vec2(0.),.5-abs(f-.5))*(1.-far);float jm=max(j2.x,j2.y),t=uTime*.05,u=vFxW.x*.9+vFxW.z*.35,a1=.5+.5*sin(u*.030+t*2.2+vFxW.y*.045),b1=.5+.5*sin(u*.013-t*2.1+vFxW.y*.10+1.7);c=pan*(.93+.07*h)*(1.-.14*jm);
    vec3 e=mix(vec3(.90,.85,.96),vec3(.96,.92,.93),a1*.6)*(.93+.07*b1);vec2 px=fract(q*vec2(5.,16.))-.5;float dt=mix(.45+.95*smoothstep(.40,.10,length(px)),.88,smoothstep(.12,.45,max(w.x*5.,w.y*16.))); gE+=e*dt*n*.40*(1.-.62*jm)*(.86+.20*h);return c;}
  if(ty==6.){gl=0.;vec2 p=q*vec2(3.,5.);p.x+=.5*mod(floor(p.y),2.);float fr=1.-smoothstep(.25,.8,max(w.x*3.,w.y*5.)),wv=.5+.5*sin(q.x*.55+sin(q.y*.35)*2.2);c=pan*(.60+.45*wv+(.40*h21(floor(p))-.20)*fr)*(1.-.28*fr*smoothstep(.14,.0,fract(p.y)));gE+=vec3(.85,.92,1.)*n*.045*wv;return c;}
  if(ty==7.){float v=fract(q.x*1.5+q.y*.42+.37*floor(q.y/4.)),e=smoothstep(.36,.42,v)*(1.-smoothstep(.58,.64,v))*(1.-.6*far);gl*=1.-.6*e;c=mix(c,pan*1.25,e);}
  if(ty==4.){vec2 p=fract(q*vec2(6.,8.))-.5;c*=1.-.35*smoothstep(.34,.26,length(p))*(1.-smoothstep(.05,.16,max(w.x,w.y)*7.));}
  vec2 r=(f-lo)/max(hi-lo,vec2(.01));vec3 g0=mix(vec3(.045,.058,.058),vec3(.11,.135,.13),r.y);g0=mix(g0,vec3(.40,.37,.31),step(.62,h2)*step(r.x,.25+.5*h)*.55);
  
  float on=step(h,a.w);vec3 lt=mix(vec3(1.,.70,.38),vec3(.86,.95,1.),step(.62,h2))*(.35+.65*h2)*(.35+.75*smoothstep(.0,1.,r.y));lt*=mix(1.,.45,step(.5,h2)*step(r.x,.45));gE+=gl*mix(on*lt,vec3(.62,.50,.36)*a.w*.8,far)*n*.95;
  return mix(c,g0,gl);}
 
 vec3 led(vec2 m,vec2 hs){vec2 q=floor(m/.10)*.10,p=q/hs.y;float t=uTime*.22,a=0.;vec2 r=p;for(int i=0;i<4;i++){float k=float(i);r+=.55*vec2(sin(r.y*1.7+t*1.9+k*1.3),cos(r.x*1.5-t*1.4+k*2.1));a+=.5+.5*sin(r.x*1.6+r.y*1.1+k);}a*=.25;
  vec3 c=mix(vec3(.02,.015,.10),vec3(.55,.03,.32),smoothstep(.2,.55,a));c=mix(c,vec3(1.,.42,.05),smoothstep(.55,.78,a));c=mix(c,vec3(.04,.42,.55),smoothstep(.45,.9,.5+.5*sin(r.y*1.3-t))*.55);
  for(int i=0;i<4;i++){float k=float(i),T=uTime*.16+k*.27,e=fract(T),j=floor(T)+k*7.;vec2 o=vec2((h21(vec2(j,1.))-.5)*1.5*hs.x/hs.y,(h21(vec2(j,2.))-.2)*.9),d=p-o;float R=length(d),an=atan(d.y,d.x);float ry=pow(.5+.5*cos(an*18.+j),6.);c+=(.5+.5*cos(vec3(0.,2.,4.)+j))*vec3(1.2,.8,1.)*ry*smoothstep(.10,.0,abs(R-e*.8))*(1.-e)*.9;}
  vec2 d=fract(m/.10)-.5;float fw=fwidth(m.x)/.10;return c*mix(1.25*smoothstep(.52,.28,max(abs(d.x),abs(d.y))),1.,smoothstep(.25,.7,fw));}`,
 fRough:`{float k=floor(vA.x+.5);vec3 C=vColor.rgb,c=C;float n=uNight,R=.82;
 if(k<1.5){vec4 t=texture2D(uYA,vFuv);if(t.a<.25)discard;float lit=1.-smoothstep(.56,.74,t.a);c=t.rgb*mix(vec3(1.),C,smoothstep(.84,.97,t.a)); if(k<.5&&vFuv.x>.5&&vFuv.x<.75&&vFuv.y>.75)c*=mix(vec3(1.),vec3(.40,.36,.42),n);
  if(k<.5){float st=vn(vec2(dot(vFxW.xz,vec2(1.7,1.3)),vFxW.y*.35))*vn(vFxW.xz*.6+vFxW.y*.2);c*=1.-.55*smoothstep(.28,.62,st)*(1.-lit);R=mix(.9,.14,lit);
   if(vA.y>0.){vec2 w=floor(vFuv*vec2(12.,4.)+vX.x*17.);float h=h21(w+floor(vX.x*91.));gE+=lit*step(h,vA.y)*t.rgb*(h<.25?vec3(.9,1.05,1.15):vec3(1.5,1.0,.52))*n*1.5;}}
  else{gE+=c*vA.y*mix(.22,.92,n);c*=.55;}}
 else if(k<2.5){gE+=C*vA.y*(.22+.78*n);c=C*.35;}
 else if(k<3.5){R=vA.y>0.?vA.y:.8;}
 else if(k<6.5){gM=.75;R=.34;}
 else if(k<7.5){float gl;c=facade(vFuv,vX,C,n,gl);R=mix(.75,.10,gl);gM=gl*.35;float tp=floor(vX.z);if(tp==5.){R=.32;}if(tp==6.){R=.26;gM=.55;}}
 else if(k<8.5){ vec2 w=vFuv,fw=fwidth(w)+1e-4,f=abs(fract(w/vec2(2.4,1.2))-.5)*vec2(2.4,1.2);float nr=1.-smoothstep(.02,.12,max(fw.x,fw.y)),jl=max(smoothstep(.016+fw.x,.0,1.2-f.x),smoothstep(.014+fw.y,.0,.6-f.y));float st=vn(vec2((vFxW.x+vFxW.z)*2.1,vFxW.y*.22))*.6+vn(vFxW.xz*.5+vFxW.y*.4)*.4;vec3 gn=abs(normalize(cross(dFdx(vFxW),dFdy(vFxW)))); float dn=step(.7,gn.y);st=mix(st,vn(vFxW.xz*vec2(.9,1.1))*.45+vn(vFxW.xz*3.7)*.35+vn(vFxW.xz*11.)*.2,dn);jl*=mix(1.,smoothstep(.45,.95,h21(floor(w/vec2(2.4,1.2)+.5)))*.75,dn);c*=mix(.80+.30*vn(w*1.7),.90+.12*vn(w*4.3),dn)+.10*vn(w*13.)*nr;c*=1.-.30*jl*nr;c*=1.-mix(.42,.20,dn)*smoothstep(mix(.50,.58,dn),.78,st);R=.9;}
 else if(k>29.5){vec2 m=vX.xy,hs=vX.zw;R=.25;if(k<30.5){vec3 e=led(m,hs);c=vec3(.02);gE+=e*mix(.75,1.05,n);}else{float d=texture2D(uYS,vFuv).r,a=fwidth(d)*.75+.012,f=smoothstep(.5-a,.5+a,d),ol=smoothstep(.22-a,.30+a,d);if(ol<.3)discard;float T=fract(uTime/12.),sh=vA.y<.5?1.:vA.y<1.5?step(T,.5):step(.5,T);if(sh<.5)discard;c=vec3(.01);gE+=mix(vec3(.02,.01,.05),vec3(1.,.93,.80),f)*mix(.9,1.25,n);}}
 else{float s=mod(k,10.),bgq=step(k,19.5),neon=vA.y;vec2 m=vX.xy,hs=vX.zw;float ph=vColor.g,b=min(hs.x-abs(m.x),hs.y-abs(m.y))/(neon>.5?1.:min(1.,hs.y*1.7)),old=vColor.r,
   fl=vColor.b>.93?step(.12,fract(sin(floor(uTime*9.)+ph*50.)*437.5))*.7+.3:1.;R=.42;
  if(bgq>.5){c=bgOf(s)*old;float gr=.72+.28*vn(m*3.+ph*40.);c*=gr;
   
   float fr=smoothstep(.035,.045,b)*smoothstep(.115,.105,b);vec3 au=s>.5&&s<1.5||s>3.5?vec3(.40,.02,.015):vec3(.86,.50,.10);if(s>7.5&&s<8.5)au=vec3(.86,.88,.90);if(s>6.5&&s<7.5)au=c;c=mix(c,au,fr);
   float back=s>2.5&&s<3.5?.05:s>3.5?.42:s>.5&&s<1.5?.40:.62;gE+=c*back*n*(.72+.28*cos(m.y/max(hs.y,.1)*1.5))*fl;
   if(neon>.5){vec3 tb=tbOf(s,ph);float t1=tube(b-.165,.013),t2=tube(b-.225,.011);c=mix(c,vec3(.75),max(t1,t2)*(1.-n)*.6);gE+=(tb*1.9+.25)*t1*n*fl+(fgOf(s,fract(ph*7.))*1.5+.12)*t2*n*fl+tb*.34*exp(-abs(b-.19)*13.)*n*fl;
    float per=abs(m.x)/hs.x>abs(m.y)/hs.y?m.y:m.x,id=floor(per/.2),bl=length(vec2(fract(per/.2)-.5,(b-.075)/.2));float on=.35+.65*step(.5,fract(id*.25-uTime*1.3+ph));gE+=vec3(1.,.62,.24)*smoothstep(.22,.12,bl)*(1.9*n*on+.15);}}
  else{vec2 g=vFuv;float d=texture2D(uYS,g).r,a=fwidth(d)*.75+.012,f=smoothstep(.5-a,.5+a,d),ol=smoothstep(.34-a,.34+a,d);
   if(ol<.35)discard;vec3 fg=fgOf(s,ph);c=mix(bgOf(s)*.35,fg*old,f);float lum=s>.5&&s<1.5||s>3.5?0.:s>2.5?1.05:.86;
   
   gE+=fg*f*lum*n*fl;if(neon>.5&&lum>0.){float e=smoothstep(.13,.05,abs(d-.60));gE+=(fg*.55+.10)*e*f*n*fl;}else gE+=fg*f*.10*(1.-n);}}
  if(k==8.){ vec3 dq=normalize(cross(dFdx(vFxW),dFdy(vFxW)));c*=1.-.46*(1.-n)*smoothstep(.55,.95,abs(dq.y))*step(3.5,vFxW.y);}if(n>.01&&(k==3.||k==8.)){vec3 dn=normalize(cross(dFdx(vFxW),dFdy(vFxW)));c*=mix(vec3(1.),vec3(.34,.42,.58),n*smoothstep(.55,.95,abs(dn.y))*step(3.5,vFxW.y));}
 
 if(k<8.5&&(k<6.5||k>7.5)){float a=vn(vFxW.xz*.09),b=vn(vFxW.xz*.13+31.);vec3 gl=mix(vec3(1.,.56,.32),vec3(1.,.74,.48),a);gl=mix(gl,vec3(.55,.70,1.),smoothstep(.5,.8,b)*.6);gE+=c*gl*n*.30*exp(-abs(vFxW.y-5.)*.10);}
 diffuseColor.rgb=c;diffuseColor.a=1.;roughnessFactor=mix(R,R*.6,uWet*.6);}`,fEmis:'metalnessFactor=gM;totalEmissiveRadiance+=gE;'};
let MAT=null;
export async function material(area,low){if(MAT)return MAT;const m=fx(new T.MeshStandardMaterial({vertexColors:true,roughness:.8,metalness:0,side:T.DoubleSide}),{key:'kit',...GLSL}),t=await new T.TextureLoader().loadAsync(`img/signs-${area}.png`);t.flipY=false;t.format=T.RedFormat;t.generateMipmaps=true;t.minFilter=T.LinearMipmapLinearFilter;t.anisotropy=8;const a=atlas(low?1024:2048),o=m.onBeforeCompile;m.onBeforeCompile=s=>{o(s);s.uniforms.uYA={value:a};s.uniforms.uYS={value:t}};return MAT=m}
export const STEEL=[.42,.44,.44],WHT=[1,1,1],DK=[.05,.05,.055],CON=[.445,.425,.385];
export const cable=(b,a,c,r,sag,n=8,col=DK)=>{let pv=null;const dx=c[0]-a[0],dz=c[2]-a[2],l=Math.hypot(dx,dz)||1,sx=-dz/l,sz=dx/l;for(let i=0;i<=n;i++){const t=i/n,y=a[1]+(c[1]-a[1])*t-sag*4*t*(1-t),p=[a[0]+dx*t,y,a[2]+dz*t],R=[[0,1],[-.87,-.5],[.87,-.5]].map(([s,v])=>[p[0]+sx*s*r,p[1]+v*r,p[2]+sz*s*r]);if(pv)for(let j=0;j<3;j++){const k=(j+1)%3,m=[[-.5,.5],[0,-1],[.5,.5]][j];b.q(pv[j],pv[k],R[k],R[j],[sx*m[0],m[1],sz*m[0]],U0,col,3,.6)}pv=R}}
export const signs=J=>{const run=(f,t)=>J.runs[f+'|'+t];return(b,c,R,N,W,H,row,tx,vert)=>{const st=row.st,h2=W/2,v2=H/2,col=[.78+.22*rnd(row.k*7),rnd(row.k*13+5),rnd(row.k*3+1)],P=(x,y,z)=>[c[0]+R[0]*x+N[0]*z,c[1]+y,c[2]+R[2]*x+N[2]*z],X=(x,y)=>[x,y,h2,v2];
  b.q(P(-h2,-v2,0),P(h2,-v2,0),P(h2,v2,0),P(-h2,v2,0),N,U0,col,10+st,row.neon,[X(-h2,-v2),X(h2,-v2),X(h2,v2),X(-h2,v2)]);
  const put=(key,x,y,h,max)=>{if(!key)return 0;let w=h*key[2]/key[3];if(max&&w>max){h*=max/w;w=max}const uv=[(key[0]+.5)/J.w,(key[1]+key[3]-.5)/J.h,(key[0]+key[2]-.5)/J.w,(key[1]+.5)/J.h];b.q(P(x-w/2,y-h/2,.035),P(x+w/2,y-h/2,.035),P(x+w/2,y+h/2,.035),P(x-w/2,y+h/2,.035),N,uv,col,20+st,row.neon,[X(0,0),X(0,0),X(0,0),X(0,0)]);return w};
  const pad=row.neon?.27:Math.min(.15,H*.12),iw=W-pad*2,ih=H-pad*2,zh=[...(tx.zh||'')],ft=st>4?'n':st===4||row.k%5===2?'k':'s';let y1=ih/2,y0=-ih/2;
  if(vert){ 
   const lineTh=tx.th&&run('t',tx.th),lineEn=tx.en&&run('e',tx.en);let mainW=iw;
   if(!zh.length){const L=tx.thv?.length?tx.thv:null;if(L){const s=Math.min(ih/L.length*1.35,iw*1.5);L.forEach((g,i)=>put(run('t',g),0,y1-(i+.5)*ih/L.length,s,iw))}else if(lineEn){ const h=Math.min(iw*.9,ih*lineEn[3]/lineEn[2]),w=h*lineEn[2]/lineEn[3],k=lineEn,uv=[(k[0]+.5)/J.w,(k[1]+k[3]-.5)/J.h,(k[0]+k[2]-.5)/J.w,(k[1]+.5)/J.h],i=b.p.length/3;[[-h/2,w/2,uv[0],uv[1]],[-h/2,-w/2,uv[2],uv[1]],[h/2,-w/2,uv[2],uv[3]],[h/2,w/2,uv[0],uv[3]]].forEach(q=>b.v(P(q[0],q[1],.035),N,q[2],q[3],col,20+st,row.neon,Z4));b.i.push(i,i+1,i+2,i,i+2,i+3)}return}
   if(lineEn){const h=Math.min(.42,iw*lineEn[3]/lineEn[2]);if(h>.12){put(lineEn,0,y0+h/2,h,iw);y0+=h*.95}}
   if(lineTh){const h=Math.min(.75,iw*lineTh[3]/lineTh[2]);if(h>.26){put(lineTh,0,y0+h/2,h,iw);y0+=h*.9}else{const L=tx.thv,cw=iw*.26;mainW=iw*.72;L.forEach((g,i)=>put(run('t',g),iw/2-cw/2,y1-(i+.5)*(y1-y0)/L.length,Math.min((y1-y0)/L.length*1.35,cw*1.6),cw))}}
   const s=Math.min(mainW,(y1-y0)/zh.length),ox=mainW<iw?-(iw-mainW)/2:0,gp=(y1-y0)/zh.length;zh.forEach((g,i)=>put(run(ft,g),ox,y1-(i+.5)*gp,s*1.04));return}
   
  const sub=[tx.th&&run('t',tx.th),tx.en&&run('e',tx.en)].filter(Boolean);if(!zh.length){if(sub.length>1){ put(sub[0],0,ih*.16,ih*.98,iw);put(sub[1],0,-ih*.37,ih*.32,iw*.8)}else if(sub.length)put(sub[0],0,0,ih*(tx.th?1.25:.95),iw);return}
  let zy=0,zhH=ih;if(sub.length){zhH=ih*.60;zy=ih*.20;sub.forEach((k,i)=>put(k,(i-(sub.length-1)/2)*iw/sub.length,-ih*.30,ih*.42,iw/sub.length*.94))}
  const s=Math.min(zhH*1.02,iw/zh.length),gp=Math.min(iw/zh.length,s*1.35);zh.forEach((g,i)=>put(run(ft,g),(i-(zh.length-1)/2)*gp,zy,s))}};
export const stool=(f,h,d,c)=>{const s=.15,t=.105,y=.42;for(const[a,b2,n]of[[[-1,1],[1,1],f.n],[[1,1],[1,-1],f.R],[[1,-1],[-1,-1],f.n.map(v=>-v)],[[-1,-1],[-1,1],f.L]])f.b.q(f.P(h+a[0]*s,0,d+a[1]*s),f.P(h+b2[0]*s,0,d+b2[1]*s),f.P(h+b2[0]*t,y,d+b2[1]*t),f.P(h+a[0]*t,y,d+a[1]*t),n,item(4),c.map(v=>v*1.05),0,0);f.b.q(f.P(h-t,y,d+t),f.P(h+t,y,d+t),f.P(h+t,y,d-t),f.P(h-t,y,d-t),UP,U0,c,3,.45)};
export const table=(f,h,d,low)=>{f.box(h-.42,.70,d-.32,h+.42,.735,d+.32,[.70,.72,.72],6,0,'FLRTKB');for(const e of[-1,1]){const a=f.P(h+e*.36,.70,d-.28),b2=f.P(h+e*.30,0,d+.28),c=f.P(h+e*.36,.70,d+.28),g=f.P(h+e*.30,0,d-.28);cable(f.b,a,b2,.014,0,1,[.5,.5,.5]);cable(f.b,c,g,.014,0,1,[.5,.5,.5])}f.cyl(h+.1,.735,d,.09,.05,[.9,.88,.82],3,.3,6,.12);f.cyl(h-.2,.735,d+.1,.035,.14,[.75,.16,.08],3,.3,5);if(!low)f.cyl(h+.28,.735,d-.12,.08,.04,[.2,.45,.7],3,.3,6,.11)};
