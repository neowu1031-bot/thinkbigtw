 
 
import * as T from 'three';import {fx} from '../core/fx.js';import {mk,ct,R,seed} from '../core/tex.js';import {Geo,rgb,dec,rnd,inRing,inst} from '../core/geo.js';
export const id='parks';
 
export const glsl={grass:`float a1=vn(w*.043+4.)*.65+vn(w*.19+2.)*.35,a2=vn(w*.071+31.)*.6+vn(w*.33+8.)*.4,a3=vn(w*.11+57.)*.55+vn(w*.6+3.)*.45;
   vec2 bw=vec2(w.x*.8+w.y*.6,w.y*.8-w.x*.6);float bl=.5,cl=0.;
   if(near>.01){ bl=mix(.5,vn(vec2(bw.x*38.,bw.y*9.))*.55+vn(vec2(bw.x*11.+4.,bw.y*46.))*.45,near);cl=smoothstep(.50,.72,vn(bw*6.3+3.)*.6+vn(w*17.)*.4);}
   vec3 sh_=c*vec3(.86,.98,.8)*(.72+1.15*bl),dr=vec3(.205,.175,.082)*(.62+1.05*bl),wd=c*vec3(.62,.92,.52)*(.86+.9*mix(.45,cl,near)),so=vec3(.150,.112,.074)*(.62+.42*fine+.3*vn(w*9.));
   c=mix(sh_,dr,smoothstep(.46,.66,a1)*.72);c=mix(c,wd,smoothstep(.50,.62,a2));c=mix(c,so,smoothstep(.60,.70,a3+.10*(bl-.5)));c*=.80+.4*n;c=mix(c,vec3(.23,.13,.05),smoothstep(.84,.9,vn(bw*21.+5.))*near*.7);gR=.95;gPud=uWet*smoothstep(.72,.8,a3);`,
 water:'float rp1=vn(w*2.3+uTime*.35)+vn(w*3.7-uTime*.28);c*=.78+.24*rp1;c=mix(c,vec3(.10,.16,.09),smoothstep(.55,.85,vn(w*.35+2.))*.6);'};
const GR=['#64753f','#587236','#7d6a54','#7f8f86'].map(rgb),FT=['#aa9f90','#93695a','#6b6a66','#9a5a44','#9b8c74','#a59c90','#7d6248'].map(rgb),WAT=rgb('#3f5a50'),STONE=rgb('#a39c8d'),DKST=rgb('#6f6a60'),WOOD=rgb('#7a5b40'),ROOF=rgb('#5b4a3d'),STEEL=rgb('#8b938f'),SOIL=rgb('#6d5a43'),EDGE=rgb('#8c877c'),WHITE=[1,1,1];
function leafTex(){seed(11);const[c,g]=mk(128);for(let i=0;i<520;i++){const a=R()*6.28,r=Math.sqrt(R())*54,x=64+Math.cos(a)*r,y=64+Math.sin(a)*r,s=2.4+R()*3,v=.62+R()*.38;g.save();g.translate(x,y);g.rotate(R()*6.28);g.fillStyle=`rgb(${120*v|0},${150*v|0},${74*v|0})`;g.beginPath();g.ellipse(0,0,s,s*.42,0,0,7);g.fill();g.restore()}return ct(c)}
function bladeTex(){seed(12);const[c,g]=mk(128);for(let i=0;i<46;i++){const x=8+R()*112,h=30+R()*86,b=(R()-.5)*34,v=.6+R()*.4;g.strokeStyle=`rgb(${128*v|0},${150*v|0},${70*v|0})`;g.lineWidth=2+R()*2.4;g.beginPath();g.moveTo(x,128);g.quadraticCurveTo(x+b*.3,128-h*.6,x+b,128-h);g.stroke()}return ct(c)}
export function materials(M){const o=map=>({map,vertexColors:true,roughness:.85,alphaTest:.4,side:T.DoubleSide});M.shrub=fx(new T.MeshStandardMaterial(o(leafTex())),{key:'plain'});M.tuft=fx(new T.MeshStandardMaterial(o(bladeTex())),{key:'plain'})}
function shrubGeo(n){const g=new Geo();for(let i=0;i<n;i++){const a=rnd(i*31)*6.28,e=rnd(i*17)*1.35,r=.42,x=Math.cos(a)*Math.sin(e)*r,y=.18+Math.cos(e)*r*.75,z=Math.sin(a)*Math.sin(e)*r,s=.26+rnd(i*7)*.12,b=rnd(i*53)*6.28,t=(rnd(i*91)-.5)*1.6,ux=Math.cos(b)*s,uz=Math.sin(b)*s,vx=-Math.sin(b)*Math.sin(t)*s,vy=Math.cos(t)*s,vz=Math.cos(b)*Math.sin(t)*s,k=.8+.6*y;g.quad([x-ux-vx,y-vy,z-uz-vz],[x+ux-vx,y-vy,z+uz-vz],[x+ux+vx,y+vy,z+uz+vz],[x-ux+vx,y+vy,z-uz+vz],[x*1.4,.8,z*1.4],[0,0,1,1],[k,k,k])}return g.build()}
function tuftGeo(){const g=new Geo();for(const a of[.3,1.4,2.5]){const c=Math.cos(a)*.3,s=Math.sin(a)*.3;g.quad([-c,0,-s],[c,0,s],[c,.34,s],[-c,.34,-s],[0,1,0],[0,0,1,1],[.9,.95,.8])}return g.build()}
let G_,PK=[];
export function init(ctx){const{q,scene,M,idx,walls}=ctx;G_={shrub:shrubGeo(q.lite?7:16),tuft:tuftGeo()};
  
 const big=new Geo();for(const[k,r]of idx.big||[])big.poly(r,0,GR[k]||GR[0],1);if(big.i.length){const m=new T.Mesh(big.build(),M.ground);m.renderOrder=10.5;m.receiveShadow=true;m.matrixAutoUpdate=false;scene.add(m)}
 PK=idx.parks||[]}
const inPk=(x,z)=>PK.some(p=>inRing(p.ring,x,z));
const cen=r=>r.reduce((a,p)=>[a[0]+p[0]/r.length,a[1]+p[1]/r.length],[0,0]);
const wallIn=(g,ring,y0,y1,col,l=9)=>ring.forEach((a,i)=>{const b=ring[(i+1)%ring.length];g.wall(a,b,y0,y1,0,1,0,1,col,l);g.wall(b,a,y0,y1,0,1,0,1,col,l)});
const inC=(c,p)=>Math.floor(p[0]/200)===c.i&&Math.floor(p[1]/200)===c.j;
export function*base(ctx,c,out){const U=out.under,s=c.store,K=out.city;s.gr=c.D.g.map(([k,r])=>[k,r.map(a=>dec(c,a))]);s.wr=c.D.w.map(r=>r.map(a=>dec(c,a)));for(const[k,r]of s.gr)U.poly(r,0,GR[k]||GR[0],1);yield;
  
 for(const r of s.wr){U.poly(r,0,WAT,5);r.forEach((ring,ri)=>ring.forEach((a,i)=>{const b=ring[(i+1)%ring.length],L=Math.hypot(b[0]-a[0],b[1]-a[1]);if(L<.1)return;if(ri===0||L>.5)ctx.walls.add(a,b,c.tag);if(!ctx.q.lite||L>1.5)K.box((a[0]+b[0])/2,0,(a[1]+b[1])/2,L+.25,.2+.12*rnd(i*7+ri),.42,Math.atan2(b[1]-a[1],b[0]-a[0]),rnd(i)<.5?STONE:DKST)}))}yield;
 c.foot=[];for(const[k,w,p]of c.D.f){const l=dec(c,p),in_=inPk(...l[l.length>>1]),W=Math.max(w/20,in_?1.5:0);if(in_&&k!==5&&k!==6&&l.length>1){U.ribbon(l,W+.75,W+.75,SOIL,12);if(k!==1)U.ribbon(l,W+.12,W+.12,EDGE,6)}U.ribbon(l,W,W,FT[k]||FT[0],k===2?2:2);if(k!==1)c.foot.push(l)}yield;
 }
export function*detail(ctx,c,out){const V=out.vc,lite=ctx.q.lite,s=c.store,x0=c.i*200,z0=c.j*200;
 if(PK.length){
   
  const seat=(x,z,a)=>{for(const v of[-.16,0,.16])V.box(x-Math.sin(a)*v,.42,z+Math.cos(a)*v,1.7,.05,.13,a,WOOD);for(const y of[.62,.8])V.box(x-Math.sin(a)*.27,y,z+Math.cos(a)*.27,1.7,.12,.04,a,WOOD);for(const u of[-.68,.68]){V.box(x+Math.cos(a)*u,0,z+Math.sin(a)*u,.07,.42,.42,a,DKST);V.box(x+Math.cos(a)*u-Math.sin(a)*.27,.42,z+Math.sin(a)*u+Math.cos(a)*.27,.06,.52,.05,a,DKST)}};
  for(const[k,w,p]of c.D.f){if(k===1||k===5||k===6)continue;const l=dec(c,p);if(!inPk(...l[l.length>>1]))continue;const W=Math.max(w/20,1.5);let ac=rnd(l[0][0]*3|0)*20;for(let i=1;i<l.length;i++){const a=l[i-1],b=l[i],L=Math.hypot(b[0]-a[0],b[1]-a[1]),A=Math.atan2(b[1]-a[1],b[0]-a[0]);ac+=L;if(ac<26||L<1.8)continue;const sd=rnd(i*7+(a[0]|0))<.5?1:-1,x=(a[0]+b[0])/2-Math.sin(A)*sd*(W+.75),z=(a[1]+b[1])/2+Math.cos(A)*sd*(W+.75);if(!inC(c,[x,z])||(s.wr||[]).some(r=>inRing(r[0],x,z))||c.D.f.some(([,w2,p2])=>p2!==p&&dec(c,p2).some(q=>Math.hypot(q[0]-x,q[1]-z)<w2/20+1.2)))continue;ac=0;seat(x,z,sd>0?A:A+Math.PI)}}
  yield}
  
 const big=ctx.idx.big||[],small=(s.gr||[]).filter(g=>g[0]<2),ft=c.foot||[],inG=(x,z)=>(big.some(([k,r])=>k<2&&inRing(r[0],x,z))||small.some(([k,r])=>inRing(r[0],x,z))),nf=(x,z,d)=>ft.some(p=>{for(let i=1;i<p.length;i++){const a=p[i-1],b=p[i],l=(b[0]-a[0])**2+(b[1]-a[1])**2,t=l?Math.max(0,Math.min(1,((x-a[0])*(b[0]-a[0])+(z-a[1])*(b[1]-a[1]))/l)):0;if(Math.hypot(x-a[0]-t*(b[0]-a[0]),z-a[1]-t*(b[1]-a[1]))<d)return true}return false}),wet=(x,z)=>(s.wr||[]).some(r=>inRing(r[0],x,z)&&!r.slice(1).some(h=>inRing(h,x,z)));
 const inP=[[0,0],[200,0],[0,200],[200,200],[100,100]].some(o=>inPk(x0+o[0],z0+o[1])),sh=[],tf=[],N=lite?90:inP?900:420;for(let i=0;i<N;i++){const e=c.i*7919+c.j*104729+i*13,x=x0+rnd(e)*200,z=z0+rnd(e+5)*200;if(i%60===59)yield;if(!inG(x,z)||wet(x,z))continue;const cl=vn2(x*.045,z*.045);if(cl>(inP?.56:.52)&&!nf(x,z,2.4)&&(!inP||rnd(e+77)<.62))for(let k=0;k<3;k++){const a=rnd(e+k*3)*6.28,r=k*.75;sh.push([x+Math.cos(a)*r,0,z+Math.sin(a)*r,a,[1+rnd(e+k)*.8,.8+rnd(e+k+9)*.8,1+rnd(e+k)*.8],[0x9fb46a,0x7f9a55,0xb3b06a,0x88a86e][(e+k)%4]])}else if(!nf(x,z,1.9))for(let k=0;k<4;k++)tf.push([x+(rnd(e+k*7)-.5)*2.4,0,z+(rnd(e+k*11)-.5)*2.4,rnd(e+k)*6.28,.7+rnd(e+k*5)*.9,k%2?0xb9c47e:0x98ad62])}
 yield;out.inst(G_.shrub,'shrub',sh,{cast:!!ctx.q.shadow,recv:!lite});if(!lite)out.inst(G_.tuft,'tuft',tf,{recv:true});}
const vn2=(x,z)=>{const i=Math.floor(x),j=Math.floor(z),f=x-i,g=z-j,h=(a,b)=>rnd(a*73856+b*19349),s=t=>t*t*(3-2*t);return(h(i,j)*(1-s(f))+h(i+1,j)*s(f))*(1-s(g))+(h(i,j+1)*(1-s(f))+h(i+1,j+1)*s(f))*s(g)};
