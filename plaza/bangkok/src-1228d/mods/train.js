 
 
import * as T from 'three';import {Geo,rgb} from '../core/geo.js';import {KS,trafficPeriod} from '../core/city.js';import {skin,pipe} from './body.js';import {vehMat} from './life.js';
export const id='train';
const CL=21.6,W=1.52,GAP=.7,N=4,LEN=N*CL+(N-1)*GAP,CRM=rgb('#e6e2d6'),TEA=rgb('#2b8a86'),COR=rgb('#dd6a4a'),GL=[.03,.038,.045],DK=[.06,.065,.07],MT=[.55,.57,.58];
function carGeo(head,lo){const g=new Geo(),n=lo?12:20,X=CL/2,F=head?X-1.5:X,sec=(x,k,lift=0)=>({p:[x,2.10+lift,0],u:[0,1.62*k,0],v:[0,0,W*k]}),e=6;
 const paint=(k,a)=>{const c=Math.cos(a);return[1,c>.80?[.80,.80,.78]:c<-.86?[.09,.095,.10].map(v=>v/1):CRM]};
 skin(g,[sec(-X,.985),sec(-X+.12,1),sec(F-.05,1),...(head?[sec(F+.55,.985,-.02),{p:[F+1.05,1.98,0],u:[0,1.44,0],v:[0,0,W*.94]},{p:[F+1.42,1.72,0],u:[0,1.12,0],v:[0,0,W*.86]},{p:[F+1.50,1.62,0],u:[0,.95,0],v:[0,0,W*.78]}]:[sec(X,.985)])],n,{l:31,e,cap:3,fold:paint});
 const side=(x0,x1,y0,y1,o,c,l,r=0)=>{for(const s of[1,-1]){const z=(W+o)*s,q=[[x0,y0,z],[x1,y0,z],[x1,y1,z],[x0,y1,z]];g.quad(...(s>0?q:[q[1],q[0],q[3],q[2]]),[0,0,s],[0,0,1,1],c,l,r)}};
  
 side(-X+.1,F,.98,1.30,.006,TEA,31);side(-X+.1,F,1.30,1.38,.006,COR,31);side(-X+.35,F-.2,1.72,2.92,.008,GL,31);
 const D=[-8.1,-2.7,2.7,8.1].filter(x=>x<F-1.4),bays=[];let p=-X+.45;for(const d of D){bays.push([p,d-.80]);p=d+.80}bays.push([p,F-.3]);for(const[a,b]of bays){if(b-a<.6)continue;side(a+.08,b-.08,1.80,2.84,.012,[.10,.12,.125],31);side(a+.12,b-.12,2.56,2.80,.016,[.95,.86,.66],30,1.0);if(!lo)for(let x=a+.45;x<b-.35;x+=.62)side(x-.17,x+.17,1.81,2.28,.015,[.035,.045,.055],29)}
 for(const d of D){side(d-.72,d+.72,.78,2.98,.014,COR,31);for(const o of[-.34,.34]){side(d+o-.24,d+o+.24,1.62,2.80,.020,[.09,.11,.115],31);side(d+o-.20,d+o+.20,2.56,2.76,.024,[.95,.86,.66],30,1.0)}side(d-.012,d+.012,.80,2.96,.022,DK,29)}
 if(head){ 
  skin(g,[[F+.62,2.36,.92,W*.985],[F+1.09,2.24,.90,W*.90],[F+1.36,2.05,.72,W*.80]].map(([x,y,h,w])=>({p:[x,y,0],u:[0,h,0],v:[0,0,w]})),n,{col:GL,l:31,e:4,cap:2,fold:(k,a)=>[k?1.0:1.004,1]});for(const s of[1,-1]){g.box(F+1.46,1.12,.84*s,.06,.12,.34,0,[.95,.92,.82],30,3.2);g.box(F+1.45,1.30,.86*s,.05,.05,.30,0,[.9,.04,.02],30,.5)}g.box(F+1.50,.92,0,.03,.10,2.1,0,COR,31)}
  
 for(const x of[-5.2,5.2])skin(g,[[x-1.6,.0],[x-1.5,.10],[x+1.5,.10],[x+1.6,.0]].map(([a,h])=>({p:[a,3.70,0],u:[0,.06+h,0],v:[0,0,.95]})),8,{col:[.58,.59,.58],l:29,e:5,cap:3});g.box(0,.36,0,7.5,.26,2.3,0,DK,29);for(const x of[-7.1,7.1]){g.box(x,.18,0,3.0,.30,2.2,0,DK,29);if(!lo)for(const u of[-1.05,1.05])for(const s of[1,-1])skin(g,[[.60,.40],[.76,.40],[.77,.30]].map(([z,r])=>({p:[x+u,.40,z*s],u:[r,0,0],v:[0,r,0]})),12,{col:MT,l:32,cap:2})}
 return g.build()}
 
export function make({scene,q,tracks}){const TK=tracks.map(({line,stops=[]})=>{const cum=[0];for(let i=1;i<line.length;i++)cum.push(cum[i-1]+Math.hypot(line[i][0]-line[i-1][0],line[i][1]-line[i-1][1]));const L=cum.at(-1);return{L,stops:stops.map(x=>x+LEN/2).sort((a,b)=>a-b),pos:s=>{s=Math.max(0,Math.min(L,s));let i=1;while(i<cum.length-1&&cum[i]<s)i++;const a=line[i-1],b=line[i],t=(s-cum[i-1])/(cum[i]-cum[i-1]||1);return[0,1,2].map(k=>a[k]+(b[k]-a[k])*t)}}}),
 im=(g,n)=>{const f=new T.InstancedBufferAttribute(new Float32Array(n).fill(1),1);g.setAttribute('iF',f);const m=new T.InstancedMesh(g,vehMat(),n);m.iF=f;for(let i=0;i<n;i++)m.setColorAt(i,new T.Color(1,1,1));m.frustumCulled=false;m.castShadow=m.receiveShadow=!q.lite;m.layers.enable(1);m.renderOrder=28;m.count=0;m.visible=false;scene.add(m);return m},H=im(carGeo(true,q.lite),2*TK.length),M=im(carGeo(false,q.lite),2*TK.length);
  
 const TR=TK.map((k,j)=>({k,s:j?LEN*.3:Math.max(LEN,(k.stops[0]??k.L*.5)-150),v:11,w:0,i:0,dw:0,j})),VM=13.5,mt=new T.Matrix4(),qt=new T.Quaternion(),e_=new T.Euler(0,0,0,'YZX'),P=new T.Vector3(),S1=new T.Vector3(1,1,1);
 return{tris:0,trains:TR,update(dt){let h=0,k=0;
  const {wait}=trafficPeriod();
  if(wait===null){
   H.visible=M.visible=false;
   H.count=M.count=this.tris=0;
   return;
  }
  for(const t of TR){if(t.w>0){t.w-=dt;continue}const{L,pos,stops}=t.k;
    
   const st=stops[t.i];let lim=VM;if(t.dw>0){t.dw-=dt;lim=0;if(t.dw<=0)t.i++}else if(st!=null){const g=st-t.s;if(g<130)lim=Math.min(VM,Math.sqrt(Math.max(0,1.7*g)));if(g<.25){t.dw=14;lim=0}}t.v+=Math.max(-1.2*dt,Math.min(.9*dt,lim-t.v));if(t.dw>0)t.v=0;else if(st!=null&&t.v<.15)t.v=.15;t.s+=t.v*dt;if(t.s-LEN>L){t.s=0;t.i=0;t.v=11;t.w=wait+10*Math.abs(Math.sin(t.j*7+(t.n=(t.n||0)+1)*2.3));continue}
   for(let c=0;c<N;c++){const m=t.s-CL/2-c*(CL+GAP);if(m<-CL/2||m>L+CL/2)continue;const a=pos(m+7.1),b=pos(m-7.1),d=Math.hypot(a[0]-b[0],a[1]-b[1])||1,back=c===N-1,hd=c===0||back,I=hd?H:M,n=hd?h++:k++,an=Math.atan2(a[1]-b[1],a[0]-b[0]),sl=Math.atan2(a[2]-b[2],d);e_.set(0,-(an+(back?Math.PI:0)),back?-sl:sl);qt.setFromEuler(e_);I.setMatrixAt(n,mt.compose(P.set((a[0]+b[0])/2,(a[2]+b[2])/2,(a[1]+b[1])/2),qt,S1));I.iF.setX(n,Math.max(0,Math.min(1,Math.min(m,L-m)/26)))}}
  for(const[I,n]of[[H,h],[M,k]]){I.count=n;I.visible=n>0;if(n){I.instanceMatrix.needsUpdate=true;I.iF.needsUpdate=true}}this.tris=(H.geometry.index.count*h+M.geometry.index.count*k)/3},
  report(){return{tris:this.tris,draws:+H.visible+M.visible}}}}
 
 
export function fromIndex({scene,q,idx,y={2:11.6,3:13}}){const pl=(idx.plat||[]).flatMap(f=>{const o=[];for(let i=0;i<f.length;i+=2)o.push([f[i],f[i+1]]);return o});if(!pl.length||!idx.rail?.length)return null;const mid=[0,1].map(k=>pl.reduce((a,p)=>a+p[k],0)/pl.length),R=idx.rail.map(f=>{const P=[];for(let i=1;i<f.length;i+=2)P.push([f[i],f[i+1],(y[f[0]]??13)+.24]);return P}),near=L=>{let b=[1e9,0],c=0;for(let i=1;i<L.length;i++){const a=L[i-1],e=L[i],l=Math.hypot(e[0]-a[0],e[1]-a[1])||1,t=Math.max(0,Math.min(1,((mid[0]-a[0])*(e[0]-a[0])+(mid[1]-a[1])*(e[1]-a[1]))/l/l)),d=Math.hypot(a[0]+(e[0]-a[0])*t-mid[0],a[1]+(e[1]-a[1])*t-mid[1]);if(d<b[0])b=[d,c+l*t];c+=l}return b},len=L=>L.reduce((a,p,i)=>i?a+Math.hypot(p[0]-L[i-1][0],p[1]-L[i-1][1]):0,0);
 const tracks=R.map(L=>({L,l:len(L)})).filter(o=>near(o.L)[0]<14&&o.l>200).sort((a,b)=>b.l-a.l).slice(0,2).map(({L})=>{let P=L.slice();for(let g=0;g<4;g++){const e=P.at(-1),n=R.find(o=>o!==L&&!o.used&&Math.hypot(o[0][0]-e[0],o[0][1]-e[1])<1);if(!n)break;n.used=1;P=P.concat(n.slice(1))}
   
  const D=[];for(let i=1;i<P.length;i++){const a=P[i-1],b=P[i],l=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.max(1,Math.round(l/10));for(let k=0;k<n;k++)D.push([0,1].map(j=>a[j]+(b[j]-a[j])*k/n).concat(k?b[2]:a[2]))}D.push(P.at(-1));const Y=D.map((_,i)=>{const w=D.slice(Math.max(0,i-4),i+5);return w.reduce((a,p)=>a+p[2],0)/w.length});return{line:D.map((p,i)=>[p[0],p[1],Y[i]]),stops:[near(D)[1]]}});return tracks.length?make({scene,q,tracks}):null}
