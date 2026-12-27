 
 
import {T,U,rnd,rgb,cell,item,B,F,Z4,U0,UP,DN,STEEL,WHT,DK,CON,CW,CH,cable} from './kit.js';import {con,prism} from './parts.js';
const q2=(f,a,b,c,d,n,col,k=3,e=0)=>f.b.q(a,b,c,d,n,U0,col,k,e),INOX=[.62,.63,.62];
 
const BR=[['#e2a21a','#2f8a4a'],['#e46a1f','#f0e6cf'],['#d84a86','#f2c53a'],['#2f9a62','#f0e6cf'],['#f2c53a','#e46a1f']].map(p=>p.map(rgb));
export const brolly=(f,h,d,{y=2.25,r=1.25,k=0,low=false,tilt=.08}={})=>{const b=f.b,[c1,c2]=BR[k%BR.length],n=8,top=y+.42,T0=f.P(h+tilt,top,d);f.cyl(h,0,d,.028,top,[.55,.55,.54],6,0,low?4:6,.024,0);f.cyl(h,0,d,.24,.10,CON,8,0,low?5:8);
 for(let i=0;i<n;i++){const a=i/n*6.2832,z=(i+1)/n*6.2832,m=(a+z)/2,E=(t,R,Y)=>f.P(h+Math.cos(t)*R,Y-Math.cos(t)*tilt,d+Math.sin(t)*R),n0=[f.r[0]*Math.cos(m)+f.n[0]*Math.sin(m),f.r[1]*Math.cos(m)+f.n[2]*Math.sin(m)],N=[n0[0]*.35,.94,n0[1]*.35],c=i%2?c1:c2,j=b.p.length/3;for(const p of[T0,E(z,r,y),E(a,r,y)])b.v(p,N,0,0,c,3,.35,Z4);b.i.push(j,j+1,j+2);b.q(E(a,r,y-.16),E(z,r,y-.16),E(z,r,y),E(a,r,y),[n0[0],0,n0[1]],U0,c.map(v=>v*.92),3,.35)}};
 
const tag=(f,h,y,d,w,t,row,plate,rx)=>{if(row&&plate)plate(f.b,f.P(h,y,d),rx||f.r3||f.R,rx?f.nb:f.n,w,t,{...row,neon:0},null,0)};
 
 
export const cart=(f,t,{k=1,rows={},low=false}={},plate,glow,smoke)=>{const b=f.b,W=t==='tea'?1.9:1.75,D=.8,e=j=>rnd(k*41+j*13),back=f.n.map(v=>-v);f.nb=back;
  
 const body=t==='grill'?[.30,.29,.28]:t==='tea'?[[.80,.34,.07],[.10,.34,.20],[.78,.60,.30]][k%3]:INOX;f.box(0,.32,-D/2,W,.90,D/2,body,t==='tea'?3:6,.25,'FKLRB');f.box(-.04,.90,-D/2-.05,W+.04,.94,D/2+.05,INOX,6,0,'FKLRT');for(const h of[.32,W-.32])for(const s of[-1,1]){const g=new F(b,[f.P(h,0,s*(D/2-.06))[0],f.P(h,0,s*(D/2-.06))[2]],f.r,[f.n[0],f.n[2]]);prism(g,Array.from({length:low?6:12},(_,i)=>{const a=i/(low?6:12)*6.2832;return[Math.cos(a)*.27,.27+Math.sin(a)*.27]}),-.03,.03,[.05,.05,.05],3,.2)}
 f.box(-.42,.84,-.28,0,.88,-.24,STEEL,6,0,'FKTB');f.box(-.42,.84,.24,0,.88,.28,STEEL,6,0,'FKTB');f.box(-.46,.83,-.30,-.42,.89,.30,[.12,.12,.12],3,.2);
 if(t==='fruit'){ 
  const y0=.94,y1=1.46;for(const h of[.06,W-.10])for(const s of[-D/2+.02,D/2-.06])f.box(h,y0,s,h+.04,y1,s+.04,INOX,6,0,'FKLR');f.box(.04,y1,-D/2,W-.04,y1+.04,D/2,INOX,6,0,'FKLRTB');f.box(.10,y0,-D/2+.06,W-.10,y0+.13,D/2-.08,[.72,.82,.86],3,.75,'FKLRT');const ice=low?6:20;for(let i=0;i<ice;i++){const h=.14+e(i)*(W-.36),d=-D/2+.08+e(i+30)*(D-.24),s=.05+e(i+60)*.04;f.box(h,y0+.12,d,h+s,y0+.12+s,d+s,[.80,.90,.94],3,.9,'KTLR')}
   
  const FR=[[.95,.50,.05],[.95,.72,.12],[.80,.07,.08],[.92,.28,.05],[.62,.80,.38]],n=5,w=(W-.28)/n;for(let i=0;i<n;i++){const m=low?2:4;for(let j=0;j<m;j++){const h=.14+i*w+(j+.5)*w/m*.92,c=FR[i].map(v=>v*(.85+.25*e(i*7+j)));for(let r=0;r<(low?1:2);r++){const d=-D/2+.16+r*.26;if(i===2){prism(new F(b,[f.P(h,0,d)[0],f.P(h,0,d)[2]],[-f.r[0],-f.r[1]],[back[0],back[2]]),[[-.055,y0+.14],[.055,y0+.14],[.0,y0+.34]],-.03,.03,c,3,.7);f.box(h-.06,y0+.115,d-.035,h+.06,y0+.145,d+.035,[.08,.34,.10],3,.5,'FKLR')}else f.box(h-.028,y0+.13,d-.05,h+.028,y0+.30+.06*e(j+i),d+.05,c,3,.7,'FKLRT')}}f.box(.12+(i+1)*w-.006,y0,-D/2+.05,.12+(i+1)*w+.006,y0+.30,D/2-.08,INOX,6,0,'KLR')}
   
  f.box(W-.52,y1+.04,-.20,W-.10,y1+.07,.16,[.72,.62,.42],3,.4,'FKLRT');for(let i=0;i<(low?2:4);i++){const h=.28+i*.24,g=i%2;f.cyl(h,y1+.04,.10,g?.10:.085,g?.17:.21,g?[.09,.28,.09]:[.70,.42,.08],3,.4,low?5:8,g?.06:.05)}
  brolly(f,W*.5,D/2-.02,{k,low,r:1.3})}
 if(t==='grill'){ 
  f.box(.10,.94,-D/2+.04,1.15,1.10,.02,[.12,.11,.11],6,0,'FKLR');f.b.q(f.P(.13,1.02,-.01),f.P(1.12,1.02,-.01),f.P(1.12,1.02,-D/2+.07),f.P(.13,1.02,-D/2+.07),UP,U0,[1,.26,.05],2,.7);const n=low?6:13;for(let i=0;i<n;i++){const h=.17+i*.92/(n-1),c=[[.42,.17,.06],[.55,.25,.09],[.34,.13,.05]][i%3];f.box(h-.012,1.115,-D/2-.12,h+.012,1.128,-.02,[.75,.62,.40],3,.3,'KLRT');f.box(h-.030,1.105,-D/2+.09,h+.030,1.150,-.06,c,3,.55,'FKLRT')}
  for(let i=0;i<(low?3:7);i++)f.box(1.26+e(i)*.02,.945+i*.035,-D/2+.08,1.62,.978+i*.035,-.04+e(i+9)*.03,[[.46,.20,.08],[.60,.30,.12]][i%2],3,.5,'FKLRT');for(const[h,c]of[[1.32,[.70,.10,.05]],[1.52,[.82,.62,.12]]])f.cyl(h,.94,.22,.075,.24,c,3,.4,low?5:8);
  f.box(.06,1.98,-D/2-.05,W-.06,2.02,D/2,[.66,.12,.09],3,.3,'FKLRTB');for(const h of[.08,W-.12])f.box(h,.94,D/2-.08,h+.04,1.98,D/2-.04,STEEL,6,0,'FKLR');f.box(.45,1.94,-.05,1.25,1.97,.02,[1,.95,.86],2,2.0,'FKLRB');smoke?.push([...f.P(.62,1.2,-.18),k])}
 if(t==='tea'){ 
  for(let i=0;i<3;i++)f.cyl(.26+i*.30,.94,.16,.12,.34,INOX,6,0,low?6:10,.10);for(let i=0;i<(low?3:6);i++)f.cyl(1.08+i%3*.12,.94+(i/3|0)*.12,.20,.05,.115,[.86,.84,.78],3,.4,low?5:8);for(let i=0;i<2;i++)f.cyl(1.58+i*.16,.94,.14,.055,.42-.08*i,[.90,.90,.86],3,.5,low?5:8,.045);
  f.box(.04,1.96,-D/2-.03,W-.04,2.00,-D/2+.01,STEEL,6,0,'FKTB');for(const h of[.04,W-.08])f.box(h,.94,-D/2-.03,h+.04,1.96,-D/2+.01,STEEL,6,0,'FKLR');const n=low?5:9;for(let i=0;i<n;i++){const h=.20+i*(W-.40)/(n-1),y=1.52+e(i)*.05,c=[[.86,.33,.06],[.80,.27,.05],[.20,.44,.14],[.93,.55,.40]][i%4]; f.box(h-.055,y,-D/2-.06,h+.055,y+.19,-D/2+.04,c,3,.85,'FKLRTB');f.box(h-.035,y+.19,-D/2-.03,h+.035,y+.30,-D/2,[.80,.82,.80],3,.6,'FK');f.box(h+.005,y+.10,-D/2-.02,h+.018,y+.42,-D/2-.007,[.85,.12,.20],3,.6,'FKLR')}
  brolly(f,W*.5,D/2,{k:k+2,low,r:1.35,y:2.35})}
  
 const Rk=f.L;if(plate&&rows.name){plate(b,f.P(W/2,.62,-D/2-.03),Rk,back,W*.80,.44,{...rows.name,neon:0},null,0);if(!low)plate(b,f.P(W/2,.62,D/2+.03),f.R,f.n,W*.80,.44,{...rows.name,neon:0},null,0)}if(plate&&rows.price)plate(b,f.P(t==='grill'?1.42:.42,t==='tea'?2.14:t==='grill'?1.36:1.66,-D/2-.05),Rk,back,.62,.26,{...rows.price,neon:0},null,0);if(plate&&rows.name){ for(const[h,R,N]of[[-.30,f.n,f.L],[W+.30,[-f.n[0],0,-f.n[2]],f.R]])plate(b,f.P(h,1.72,.10),R,N,.86,.40,{...rows.name,neon:0},null,0)}
 glow?.push([...f.P(W/2,.03,-.4),[1,.86,.62],2.6])};
 
export const smokes=pts=>{const N=6,g=new T.PlaneGeometry(1,1),m=new T.InstancedMesh(g,new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{uTime:U.uTime,uNight:U.uNight},vertexShader:'attribute vec4 pt;varying vec2 u;varying float a;uniform float uTime;void main(){u=uv*2.-1.;float t=fract(uTime*.17+pt.w),s=.18+t*.95;vec3 p=pt.xyz+vec3(-.55*t*t+.10*sin(t*7.+pt.w*20.),t*2.3,.35*t*t);a=smoothstep(0.,.12,t)*(1.-t)*(1.-t);vec4 v=viewMatrix*vec4(p,1.);v.xy+=position.xy*s;gl_Position=projectionMatrix*v;}',fragmentShader:'varying vec2 u;varying float a;uniform float uNight;void main(){float d=max(0.,1.-dot(u,u));gl_FragColor=vec4(mix(vec3(.80,.79,.76),vec3(.30,.26,.23),uNight),d*d*a*.34);}'}),pts.length*N),A=new Float32Array(pts.length*N*4);pts.forEach((p,i)=>{for(let j=0;j<N;j++)A.set([p[0]+(rnd(i*9+j)-.5)*.5,p[1],p[2],(j+rnd(i*5+j)*.6)/N],(i*N+j)*4)});g.setAttribute('pt',new T.InstancedBufferAttribute(A,4));m.frustumCulled=false;m.renderOrder=17;return m};
 
export const pole=(f,{H=10,tr=false,low=false}={})=>{const g=[.47,.45,.41],b=f.b,A=[-.17,.17],top=.11;for(let i=0;i<4;i++){const s=[[-1,1],[1,1],[1,-1],[-1,-1]],p=s[i],q=s[(i+1)%4],n=[f.n,f.R,f.n.map(v=>-v),f.L][i];b.q(f.P(p[0]*.17,0,p[1]*.17),f.P(q[0]*.17,0,q[1]*.17),f.P(q[0]*top,H,q[1]*top),f.P(p[0]*top,H,p[1]*top),n,[0,0,.34,H],g,8,0)}
 for(const y of[H-.35,H-1.5]){f.box(-.06,y,-1.05,.06,y+.11,1.05,[.36,.34,.31],3,.2,'FKLRTB');if(!low)for(const d of[-.95,-.4,.4,.95])f.cyl(0,y+.11,d,.045,.18,[.50,.22,.12],3,.3,5,.03)}
 if(tr){f.cyl(-.0,H-3.6,.55,.34,1.05,[.50,.51,.49],3,.3,low?6:10);f.box(-.4,H-3.7,.15,.4,H-3.6,.9,[.3,.3,.3],3,.2,'FKLRTB')}if(!low)f.box(-.19,1.2,-.19,.19,1.75,.19,[.62,.50,.10],3,.4,'FKLR');return{hi:[-.95,-.4,.4,.95].map(d=>f.P(0,H-.05,d)),mid:[-.95,-.4,.4,.95].map(d=>f.P(0,H-1.2,d)),lo:f.P(0,H-3.9,.22),f}};
 
export const wires=(b,A,Z,{k=1,low=false,n=13,r=low?.040:.018,c=0}={})=>{const e=j=>rnd(k*37+j*11),BK=[.018,.018,.020];if(!low)for(let i=0;i<4;i++)cable(b,A.hi[i],Z.hi[i],.012,.35,6,BK);else cable(b,A.hi[1],Z.hi[1],.016,.35,3,BK);const m=c||(low?5:n);for(let i=0;i<m;i++){const o=.55*e(i)-.1,s=.35+.85*e(i+20),j=(e(i+40)-.5)*.3,p=[A.lo[0]+j*.2,A.lo[1]+o,A.lo[2]+j*.3],z=[Z.lo[0]+j*.2,Z.lo[1]+o*.8,Z.lo[2]-j*.3];cable(b,p,z,r+(c?.006:.016)*e(i+60),s,low?4:7,BK)}
  
 for(let r=0;r<(low?1:3);r++){const R=.24+.07*r,y=A.lo[1]-.35-.12*r,N=low?7:12;let pv=null;for(let i=0;i<=N;i++){const a=i/N*6.2832,p=A.f.P(.20+.03*r,y+Math.sin(a)*R*1.15,Math.cos(a)*R);if(pv)cable(b,pv,p,low?.035:.022,0,1,BK);pv=p}}};
 
export const drop=(b,A,p,k=0)=>cable(b,[A.lo[0],A.lo[1]+.2,A.lo[2]],p,.014,.30+.3*rnd(k),4,[.02,.02,.022]);
 
export const cabinet=(f,h=0,d=0,{w=1.1,H=1.35,D=.5}={})=>{con(f,h-w/2-.08,0,d-D/2-.08,h+w/2+.08,.16,d+D/2+.08,'FKLRT');f.box(h-w/2,.16,d-D/2,h+w/2,H,d+D/2,[.34,.38,.33],3,.25,'FKLR');f.box(h-w/2-.05,H,d-D/2-.05,h+w/2+.05,H+.06,d+D/2+.05,[.30,.34,.29],3,.25,'FKLRT');for(const s of[-1,1])for(let i=0;i<4;i++){const y=.95+i*.08,z=d+s*(D/2+.006);f.b.q(...(s>0?[f.P(h-w*.36,y,z),f.P(h+w*.36,y,z),f.P(h+w*.36,y+.035,z),f.P(h-w*.36,y+.035,z)]:[f.P(h+w*.36,y,z),f.P(h-w*.36,y,z),f.P(h-w*.36,y+.035,z),f.P(h+w*.36,y+.035,z)]),f.n.map(v=>v*s),U0,[.10,.12,.10],3)}f.box(h-.10,.60,d-D/2-.008,h+.10,.77,d+D/2+.008,[.72,.52,.04],3,.4,'FK')};
 
export const patches=(f,l,w,k=1,n=5)=>{const e=j=>rnd(k*29+j*7),C=[[.40,.37,.33],[.30,.29,.28],[.46,.36,.29],[.36,.33,.27],[.50,.47,.41]];for(let i=0;i<n;i++){const h=e(i)*l,d=-.5-e(i+9)*(w-1.2),a=.35+e(i+18)*.9,z=.3+e(i+27)*.6,t=()=>.018+e(i+36)*.012,s=(e(i+45)-.5)*.12,c=C[i%5];q2(f,f.P(h-a,t(),d+z+s),f.P(h+a,t(),d+z-s),f.P(h+a,t()+.012,d-z-s),f.P(h-a,t()+.006,d-z+s),UP,c.map(v=>v*(.85+.25*e(i+54))),8,0)}
  
 for(let i=0;i<3;i++){const h=(i+.5)*l/3;q2(f,f.P(h-.35,.022,-.10),f.P(h+.35,.022,-.10),f.P(h+.35,.022,-.42),f.P(h-.35,.022,-.42),UP,[.10,.10,.10],3)}};
 
export const pit=(f,h,d,s=.65)=>{const c=[.33,.31,.28];for(const[a,b,x,y]of[[-s,-s,s,-s+.10],[-s,s-.10,s,s],[-s,-s,-s+.10,s],[s-.10,-s,s,s]])con(f,h+a,0,d+b,h+x,.13,d+y,'FKLRT',c);q2(f,f.P(h-s,.05,d+s),f.P(h+s,.05,d+s),f.P(h+s,.05,d-s),f.P(h-s,.05,d-s),UP,[.12,.085,.05])};
 
export const fence=(f,l,{H=.95,c=[.018,.085,.055],low=false}={})=>{const n=Math.max(1,Math.round(l/2));for(let i=0;i<=n;i++)f.box(i*l/n-.035,0,-.035,i*l/n+.035,H+.04,.035,c,3,.3,low?'FK':'FKLRT');for(const y of[H-.05,.22])f.box(0,y,-.02,l,y+.05,.02,c,3,.3,'FKTB');if(!low)for(let h=.25;h<l;h+=.25)f.box(h-.009,.27,-.009,h+.009,H-.05,.009,c,3,.3,'FK')};
 
export const nameSign=(f,row,plate)=>{for(const s of[-1,1])f.cyl(s*.62,0,0,.035,2.04,[.55,.56,.55],6,0,6,.035,0);f.box(-.78,2.04,-.02,.78,2.66,.02,[.03,.07,.20],3,.3,'LRTB');if(plate&&row){plate(f.b,f.P(0,2.35,.03),f.R,f.n,1.56,.62,{...row,neon:0},null,0);plate(f.b,f.P(0,2.35,-.03),f.L,f.n.map(v=>-v),1.56,.62,{...row,neon:0},null,0)}};
 
export const busStop=(f,row,plate,{low=false}={},glow)=>{f.cyl(2.3,0,.2,.04,2.9,[.55,.56,.55],6,0,6,.04,0);if(plate&&row)for(const s of[1,-1])plate(f.b,f.P(2.3,2.55,.2+s*.05),s>0?f.R:f.L,f.n.map(v=>v*s),1.15,.62,{...row,neon:0},null,0);const c=[.30,.33,.33];for(const h of[-1.7,1.5])f.box(h-.05,0,-1.25,h+.05,2.5,-1.15,c,3,.3,'FKLR');f.slope(-2,1.8,2.75,-1.45,2.5,.25,U0,[.42,.45,.45],3,.4);f.box(-2,2.44,.22,1.8,2.52,.28,c,3,.4,'FKTB');f.box(-1.5,.42,-1.05,1.3,.48,-.65,[.45,.46,.45],6,0,'FKLRT');for(const h of[-1.3,1.1])f.box(h-.04,0,-1,h+.04,.42,-.7,c,3,.2,'FLR');if(!low)f.box(-1.2,2.52,-.75,1,2.56,-.68,[.96,.97,1],2,1.8,'FKLRB');glow?.push([...f.P(0,.03,-.4),[.9,.95,1],2.6])};
 
export const raintree=(b,[x,z],{h=11,r=6.5,seed=1,low=false,c=[.86,1.02,.72]}={})=>{const e=j=>rnd(seed*31+j*7),bk=[.20,.165,.13],fy=h*(.26+.06*e(1)),T0=[x+(e(2)-.5)*.5,fy,z+(e(3)-.5)*.5];cable(b,[x,0,z],T0,.30,0,1,bk);if(!low)cable(b,[x,-.05,z],[x+(T0[0]-x)*.3,fy*.3,z+(T0[2]-z)*.3],.40,0,1,bk);
 const n=low?4:7,tip=[];for(let i=0;i<n;i++){const a=i/n*6.2832+e(4)*3+e(i+5)*.5,R=r*(.42+.16*e(i+14)),p=[T0[0]+Math.cos(a)*R,h*(.66+.08*e(i+23)),T0[2]+Math.sin(a)*R];cable(b,T0,p,.15,-.25,low?1:3,bk);tip.push(p);if(!low)for(const s of[-1,1]){const a2=a+s*.45,R2=r*(.78+.12*e(i+s+40));cable(b,p,[x+Math.cos(a2)*R2,h*(.80+.05*e(i+50)),z+Math.sin(a2)*R2],.065,-.15,2,bk)}}
  
 const N=low?34:140,uv=cell(14,.1,.1,CW-.1,CH-.1);for(let i=0;i<N;i++){const t=(i+.5)/N,a=i*2.4+e(i+60)*.7,q=Math.sqrt(t),R=r*q*.92,cx=x+Math.cos(a)*R,cz=z+Math.sin(a)*R,cy=h*(.985-.20*q*q)+(e(i+99)-.5)*h*.07,s=(low?1.85:1.12)*(.8+.45*e(i+130)),w=e(i+160)*6.2832,tl=1.15+.35*(e(i+190)-.5),A=[Math.cos(w)*s,0,Math.sin(w)*s],V=[-Math.sin(w)*Math.sin(tl)*s*.72,Math.cos(tl)*s*.72,Math.cos(w)*Math.sin(tl)*s*.72],P=(u,v)=>[cx+A[0]*u+V[0]*v,cy+V[1]*v,cz+A[2]*u+V[2]*v],nx=(cx-x)/r*.5,nz=(cz-z)/r*.5,l=Math.hypot(nx,1,nz),sh=.66+.5*(cy/h-.78)/.22;b.q(P(-1,-1),P(1,-1),P(1,1),P(-1,1),[nx/l,1/l,nz/l],uv,c.map(v=>v*sh),0,0)}};
 
export const plumeria=(b,[x,z],{h=3.6,seed=1,low=false}={})=>{const e=j=>rnd(seed*23+j*7),bk=[.36,.33,.28],uv=cell(14,.6,.5,4.4,2.9),ends=[],go=(p,a,l,d,rd)=>{const q=[p[0]+Math.cos(a)*l*.62,p[1]+l*.78,p[2]+Math.sin(a)*l*.62],w=(e(d*9+ends.length)-.5)*l*.34,m=[(p[0]+q[0])/2-Math.sin(a)*w,p[1]+l*.33,(p[2]+q[2])/2+Math.cos(a)*w];cable(b,p,m,rd,0,1,bk);cable(b,m,q,rd*.86,0,1,bk);if(!d){ends.push(q);return}for(const s of low?[-.8,.9]:[-1.1,.15,1.15])go(q,a+s+(e(ends.length+d*5)-.5)*.5,l*.74,d-1,rd*.68)};go([x,0,z],e(1)*6.28,h*.40,2,.17);
 ends.forEach((q,i)=>{const s=.46;for(let j=0;j<(low?1:2);j++){const w=e(i+j*20)*3.14,A=[Math.cos(w)*s,Math.sin(w)*s];b.q([q[0]-A[0],q[1]-.12,q[2]-A[1]],[q[0]+A[0],q[1]-.12,q[2]+A[1]],[q[0]+A[0],q[1]+.42,q[2]+A[1]],[q[0]-A[0],q[1]+.42,q[2]-A[1]],[0,1,0],uv,[.95,1.05,.75],0,0)}if(!low||i%2)for(let j=0;j<(low?1:3);j++){const p=[q[0]+(e(i*3+j)-.5)*.42,q[1]+.30+e(i+j)*.14,q[2]+(e(i*5+j)-.5)*.42],t=.075;b.q([p[0]-t,p[1],p[2]+t],[p[0]+t,p[1],p[2]+t],[p[0]+t,p[1]+.03,p[2]-t],[p[0]-t,p[1]+.03,p[2]-t],UP,U0,[.95,.90,.66],3,.6)}})};
 
export const bougain=(f,h,y,d,l=2,{k=1,low=false,c=[2.5,.30,1.5]}={})=>{const n=Math.max(2,Math.round(l*(low?1.4:4))),uv=cell(14,.4,.4,4.6,3),e=j=>rnd(k*19+j*7),b=f.b;for(let i=0;i<n;i++){const u=h+(i+.5)*l/n,s=.42+.22*e(i),t=y-.18+.45*e(i+9),g=e(i+33)<.24,D=d+(e(i+20)-.4)*.5,sw=(e(i+27)-.5)*.5;b.q(f.P(u-s,t-s*.6,D+.18+sw),f.P(u+s,t-s*.6,D+.18-sw),f.P(u+s,t+s*.6,D-.10-sw),f.P(u-s,t+s*.6,D-.10+sw),[f.n[0]*.6,.8,f.n[2]*.6],uv,g?[.9,1,.75]:c.map(v=>v*(.8+.35*e(i+50))),0,0)}};
 
export const pot=(f,h,d,{k=1,s=1,low=false}={})=>{const b=f.b,e=j=>rnd(k*17+j*5),c=[[.46,.20,.10],[.40,.38,.35],[.14,.14,.14]][k%3];f.cyl(h,0,d,.20*s,.42*s,c,3,.2,low?5:9,.27*s,0); const G3=[[.055,.17,.05],[.10,.25,.07],[.16,.31,.09]],n=low?9:18;for(let i=0;i<n;i++){const a=i*2.4+e(i)*.5,t=(i+.5)/n,R=s*(.10+.24*t+.10*e(i+9)),y=s*(1.32-.62*t+.16*e(i+18)),C=Math.cos(a),S=Math.sin(a),P=(r,u,Y)=>f.P(h+C*r-S*u,Y,d+S*r+C*u),g=G3[(i+k)%3].map(v=>v*(.8+.4*e(i+27))),l=s*(.34+.16*e(i+45)),w=s*(.050+.022*e(i+36)),N=[f.r[0]*C+f.n[0]*S,f.r[1]*C+f.n[2]*S];if(!low&&i%2)cable(b,f.P(h,.40*s,d),P(R,0,y),.008*s,-.06,2,[.16,.28,.09]);
 const up=l*.10,dn=l*(.22+.30*t),L=[[R,0,y],[R+l*.45,w,y+up],[R+l*.45,-w,y+up],[R+l,0,y+up-dn]],j=b.p.length/3;for(const[q,V]of[[L.slice(0,3),.35],[L.slice(1),.80]])for(const v of q)b.v(P(...v),[N[0]*V,Math.sqrt(1-V*V),N[1]*V],0,0,g,3,.12,Z4);b.i.push(j,j+1,j+2,j+3,j+5,j+4)}};
 
const UM=[[[.03,.10,.42],[.05,.16,.55]],[[.62,.16,.30],[.75,.32,.45]],[[.70,.70,.68],[.05,.05,.055]]];
export const foodstall=(f,{w=2.05,k=1,row=null,low=false}={},plate,glow)=>{const b=f.b,e=j=>rnd(k*47+j*13),sh=.82+.36*e(1),RD=[.50*sh,.030,.038],BL=[.035,.115+.03*e(2),.30+.06*e(3)],D=.95,up=(e(4)-.5)*.22,open=k%5===3;
 if(!open){for(const h of[.05,w-.05])for(const d of[-.55,D+.55])f.cyl(h,0,d,.022,d<0?2.62+up:2.26+up,[.42,.42,.41],6,0,4,.022,0);
  
 f.slope(0,w,2.68+up,-.65,2.26+up,D+.70,U0,RD,3,.45);b.q(f.P(0,2.66+up,-.65),f.P(w,2.66+up,-.65),f.P(w,2.24+up,D+.70),f.P(0,2.24+up,D+.70),DN,U0,RD.map(v=>v*.55),3,.9);const m=low?4:7;for(let i=0;i<m;i++){const a=i*w/m,z=(i+1)*w/m,d=D+.71,c=i%2?RD:RD.map(v=>v*1.3+.01),y=2.06+up;b.q(f.P(a,y,d),f.P(z,y,d),f.P(z,y+.21,d),f.P(a,y+.21,d),f.n,U0,c,3,.7);if(!low){const j=b.p.length/3;for(const p of[f.P(a,y,d),f.P((a+z)/2,y-.08,d),f.P(z,y,d)])b.v(p,f.n,0,0,c,3,.7,Z4);b.i.push(j,j+1,j+2)}}
 f.box(w/2-.35,2.30+up,.35,w/2+.35,2.33+up,.41,[1,.95,.86],2,1.9,'FKLRB')}
  
 for(let i=0,n=low?4:8;i<n;i++){const a=.06+i*(w-.12)/n,z=.06+(i+1)*(w-.12)/n,c=BL.map(v=>v*(.75+.5*e(i+5))),y=.20+.10*e(i+13);b.q(f.P(a,y,D+(i%2)*.03),f.P(z,y,D+((i+1)%2)*.03),f.P(z,.80,D),f.P(a,.80,D),f.n,U0,c,3,.3)}f.box(.06,.25,0,w-.06,.80,D-.02,BL.map(v=>v*.8),3,.3,'LR');for(let i=0;i<3;i++)f.box(.15+i*.62,0,.35,.62+i*.62,.30+.08*e(i+80),.80,[[.62,.10,.05],[.10,.25,.45],[.60,.58,.52]][(k+i)%3],3,.25,'FLRT');
 f.box(.03,.80,-.04,w-.03,.825,D+.04,BL.map(v=>v*1.5),3,.4,'FKLRT');
 const FD=[[.62,.26,.05],[.40,.10,.03],[.16,.30,.07],[.70,.50,.16],[.52,.05,.03],[.72,.68,.58]],nx=low?5:7,nz=low?2:3;for(let i=0;i<nx;i++)for(let j=0;j<nz;j++){const h=.17+i*(w-.36)/(nx-1)+(e(i*3+j)-.5)*.04,d=.16+j*(low?.44:.30),t=e(i*7+j*3+k),n=1+(t*(j===0?6:4)|0),y=.825+n*.058;if(t<.06)continue;const c=[[.78,.77,.72],[.80,.80,.78],[.10,.10,.10],[.72,.62,.40]][(e(i+j*5+30)*4)|0];f.box(h-.115,.825,d-.095,h+.115,y,d+.095,c,3,.65,'FKLR');b.q(f.P(h-.105,y+.004,d+.085),f.P(h+.105,y+.004,d+.085),f.P(h+.105,y+.004,d-.085),f.P(h-.105,y+.004,d-.085),UP,U0,FD[(i*2+j+k)%6].map(v=>v*(.8+.4*e(i+j*9))),3,.9)}
  
 if(k%3===0)for(let i=0;i<2;i++)f.cyl(w-.35-i*.46,.825,.22,.19,.30+.05*i,INOX,6,0,low?7:12,.19);
  
 if(!open){f.box(.06,1.84,D+.02,w-.06,1.87,D+.05,[.6,.6,.6],6,0,'FKTB');const g=low?6:11;for(let i=0;i<g;i++)if(e(i+70)>.22){const h=.14+i*(w-.28)/(g-1),y=1.48+e(i+20)*.12,c=FD[(e(i+30)*6)|0];f.box(h-.055,y,D-.01,h+.055,y+.16,D+.07,c,3,.8,'FKLRB');f.box(h-.016,y+.16,D+.02,h+.016,1.85,D+.05,[.78,.80,.78],3,.6,'FK')}}
  
 if(row&&plate){plate(b,f.P(w/2,.52,D+.05),f.R,f.n,w*.80,.44,{...row,neon:0},null,0);if(!open&&k%2===0)plate(b,f.P(w/2,2.60+up,D+.60),f.R,f.n,w*.90,.56,{...row,neon:0},null,0); if(k===0||k%4===2)plate(b,f.P(-.02,1.98+up,D+.05),f.n,f.L,1.05,.40,{...row,neon:0},null,0)}
 if(open||k%4===1){const u=UM[(k%5===3?0:(k>>2)%3)],n=8,[c1,c2]=u,X=open?w/2:w*.62,d=open?.55:D+1.0,R=open?1.45:1.2,y=2.30;f.cyl(X,0,d,.024,y+.45,[.42,.42,.41],6,0,4,.02,0);for(let i=0;i<n;i++){const a=i/n*6.2832,z=(i+1)/n*6.2832,mm=(a+z)/2,E=(t,r,Y)=>f.P(X+Math.cos(t)*r,Y,d+Math.sin(t)*r),N0=[f.r[0]*Math.cos(mm)+f.n[0]*Math.sin(mm),f.r[1]*Math.cos(mm)+f.n[2]*Math.sin(mm)],c=i%2?c1:c2,j=b.p.length/3;for(const p of[f.P(X,y+.45,d),E(z,R,y),E(a,R,y)])b.v(p,[N0[0]*.35,.94,N0[1]*.35],0,0,c,3,.35,Z4);b.i.push(j,j+1,j+2);b.q(E(a,R,y-.15),E(z,R,y-.15),E(z,R,y),E(a,R,y),[N0[0],0,N0[1]],U0,c.map(v=>v*.9),3,.35)}}
 glow?.push([...f.P(w/2,.03,1.6),[1,.90,.72],2.4])};
 
export const bands=(f,l,w,dark)=>{const c=dark?[.115,.125,.135]:[.42,.44,.45];q2(f,f.P(0,.022,-.12),f.P(l,.022,-.12),f.P(l,.022,-w),f.P(0,.022,-w),UP,c,3,.05);if(w>2){const d=w*.64;q2(f,f.P(0,.030,-d+.16),f.P(l,.030,-d+.16),f.P(l,.030,-d-.16),f.P(0,.030,-d-.16),UP,[.70,.42,.075],3,.1)}};
 
export const kerb=(f,l,n)=>{for(let i=0;i<n;i++){const a=i*l/n,z=(i+1)*l/n,c=i%2?[.46,.035,.03]:[.66,.65,.62];q2(f,f.P(a,.024,.0),f.P(z,.024,.0),f.P(z,.024,-.16),f.P(a,.024,-.16),UP,c,3,.2);f.b.q(f.P(a,-.12,.012),f.P(z,-.12,.012),f.P(z,.024,.012),f.P(a,.024,.012),f.n,U0,c,3,.2)}};
