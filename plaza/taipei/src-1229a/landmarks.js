// 地標。101：總高 508、屋頂 448、最高樓層 438（CTBUH／業主公布值）；塔身位置與 55 公尺見方底面、89 樓頂 386 公尺取自 OSM。
// 八節、每節八層、節節外張，底座為截角錐：公開可查的設計特徵；各節張角是目測示意。
import * as T from 'three';import {Geo,rnd} from './core/geo.js';import {M} from './core/materials.js';import {R,shade} from './core/tex.js';
const G=[.86,.98,.92],J=[.5,.62,.57];
const sect=(cx,cz,h,n,a)=>{const o=[],c=Math.cos(a),s=Math.sin(a);const q=[[h,-h+2*n],[h,h-2*n],[h-n,h-2*n],[h-n,h-n],[h-2*n,h-n],[h-2*n,h]];for(let k=0;k<4;k++){const A=k*Math.PI/2,C=Math.cos(A),S=Math.sin(A);for(const[x,z]of q){const X=x*C-z*S,Z=x*S+z*C;o.push([cx+X*c-Z*s,cz+X*s+Z*c])}}return o};
function loft(g,A,B,y0,y1,v0,v1,col,l,seed){A.forEach((p,i)=>{const j=(i+1)%A.length,q=A[j],P=B[i],Q=B[j],L=Math.hypot(q[0]-p[0],q[1]-p[1]);if(L<.05)return;const n=[(q[1]-p[1])/L,0,-(q[0]-p[0])/L],u=Math.max(1,Math.round(L/3.2)),out=Math.hypot(P[0]-Q[0],P[1]-Q[1]),d=(L-out)/2/(y1-y0);n[1]=d;const k=Math.hypot(...n);g.quad([q[0],y0,q[1]],[p[0],y0,p[1]],[P[0],y1,P[1]],[Q[0],y1,Q[1]],n.map(v=>v/k),[u,v0,0,v1],col,l,seed)})}
const WD=[[.45,.12,.75],[1,.08,.06],[1,.36,.05],[1,.8,.1],[.1,.95,.25],[.12,.35,1],[.25,.18,.95]]; // 日～六：紫 紅 橙 黃 綠 藍 靛（公開的每日燈色慣例）
export function tower(scene,{x,z},W){const g=new Geo(),a=.022,F=4.2,H0=113,top=390.6,n=1.9;
 const b0=sect(x,z,27.5,n,a),b1=sect(x,z,22.6,n,a);loft(g,b0,b1,0,H0-5,0,26,G,8,3);loft(g,b1,sect(x,z,23.4,n,a),H0-5,H0-3.6,0,.3,J,9,0);g.poly([sect(x,z,23.4,n,a)],H0-3.6,J,9,0);
 loft(g,sect(x,z,20.4,n,a),sect(x,z,20.4,n,a),H0-3.6,H0,0,1,G,8,5);
 const ph=(top-H0)/8;for(let i=0;i<8;i++){const y=H0+i*ph,lo=sect(x,z,21.2,n,a),hi=sect(x,z,24.6,n,a),y1=y+ph-3.6;g.poly([lo],y,J,9,0,.1,true);loft(g,lo,hi,y,y1,0,8,G,8,11+i);const lip=sect(x,z,25.5,n,a);loft(g,hi,lip,y1,y1+.7,0,.2,J,9,0);loft(g,lip,lip,y1+.7,y1+1.4,0,.2,[.72,.82,.77],9,0);g.poly([lip],y1+1.4,J,9,0);loft(g,sect(x,z,21,n,a),sect(x,z,21,n,a),y1+1.4,y+ph,0,1,G,8,30+i);
  for(let k=0;k<4;k++){const A=a+k*Math.PI/2,c=Math.cos(A),s=Math.sin(A);const at=(u,v)=>[x+u*c-v*s,z+u*s+v*c]; // 如意飾與角飾
   const p=at(24.9,0);g.box(p[0],y1-5.5,p[1],1.1,6.6,3.4,A,[.78,.84,.8]);const p2=at(25.3,0);g.box(p2[0],y1-2.6,p2[1],1.2,2.4,6.2,A,[.78,.84,.8]);const q=at(24.4,24.4-n*1.4);g.box(q[0],y1-1.2,q[1],1.5,2.8,1.5,A+.78,[.7,.78,.74]);
   const e=at(24.9,0);g.box(e[0]+c*.62,y1+.1,e[1]+s*.62,.1,.35,46,A,[1,.86,.62],10,1.5)}}
 for(let k=0;k<4;k++){const A=a+k*Math.PI/2,c=Math.cos(A),s=Math.sin(A);const r=23.6;for(let i=0;i<18;i++){const t=i/18*6.283,v=Math.cos(t)*4.4,h=Math.sin(t)*4.4;g.box(x+r*c-v*s,H0-9+h,z+r*s+v*c,.9,1.6,1.6,A,[.8,.84,.78])}}
 const wd=WD[+new Date(Date.now()+8*3600e3).getUTCDay()];
 let y=top;for(const[h,w]of[[15,17.5],[12,14.6],[11,12.2],[10.4,10.6]]){const A=sect(x,z,w,1,a),B=sect(x,z,w*.94,1,a);loft(g,A,B,y,y+h-1,0,h/F,G,8,60+y|0);loft(g,sect(x,z,w+.5,1,a),sect(x,z,w+.5,1,a),y+h-1,y+h,0,.2,J,9,0);g.poly([sect(x,z,w+.5,1,a)],y+h,J,9,0);for(let k=0;k<4;k++){const Q=a+k*Math.PI/2;g.box(x+Math.cos(Q)*(w+.55),y+h-2.2,z+Math.sin(Q)*(w+.55),.15,1,w*1.7,Q,wd,10,3)}y+=h}
 loft(g,sect(x,z,7,.6,a),sect(x,z,6.4,.6,a),439,448,0,2,G,8,71);g.poly([sect(x,z,6.4,.6,a)],448,J,9,0);
 for(let i=0;i<10;i++){const r=2.6-i*.2,yy=448+i*4.2;g.box(x,yy,z,r*2,3.6,r*2,a+(i%2)*.78,[.7,.78,.75]);g.box(x,yy+3.6,z,r*2.3,.5,r*2.3,a,wd,10,2.4)}g.box(x,490,z,.9,18,.9,a,[.8,.84,.82]);
 const m=new T.Mesh(g.build(),M.city);m.castShadow=m.receiveShadow=true;m.layers.enable(1);scene.add(m);b0.forEach((p,i)=>W.add(p,b0[(i+1)%b0.length]));
 const bl=new T.PointsMaterial({color:0xff3322,size:7,map:M.glow.map,transparent:true,blending:T.AdditiveBlending,depthWrite:false}),bg=new T.BufferGeometry();bg.setAttribute('position',new T.Float32BufferAttribute([x,508.5,z],3));scene.add(new T.Points(bg,bl));return m}
// 國父紀念館：輪廓、30 公尺高取自 OSM；黃色大屋頂、南面掀起的簷口、四周列柱是公開可見特徵，曲線目測示意
export function sysHall(scene,o,W){const g=new Geo();let cx=0,cz=0;const xs=o.map(p=>p[0]),zs=o.map(p=>p[1]);cx=(Math.min(...xs)+Math.max(...xs))/2;cz=(Math.min(...zs)+Math.max(...zs))/2;const R=(Math.max(...xs)-Math.min(...xs))/2-1,a=.018,c=Math.cos(a),s=Math.sin(a),P=(x,z)=>[cx+x*c-z*s,cz+x*s+z*c];o.forEach((p,i)=>W.add(p,o[(i+1)%o.length]));
 g.poly([o],1.2,[.78,.75,.7],9,0);o.forEach((p,i)=>g.wall(p,o[(i+1)%o.length],0,1.2,0,3,0,.3,[.74,.7,.65],9,0));const I=R*.74,sq=[P(-I,-I),P(I,-I),P(I,I),P(-I,I)];sq.forEach((p,i)=>g.wall(p,sq[(i+1)%4],1.2,15,14,0,0,3,[.93,.88,.8],6,3));
 for(let k=0;k<4;k++)for(let i=0;i<14;i++){const t=-R*.86+i*(R*1.72/13),q=[[t,-R*.86],[R*.86,t],[t,R*.86],[-R*.86,t]][k],p=P(...q);g.box(p[0],1.2,p[1],1.5,14.5,1.5,a,[.72,.68,.63])}
 const N=36,ey=(u,v)=>{const m=Math.max(Math.abs(u),Math.abs(v)),e=Math.min(Math.abs(u),Math.abs(v));let y=14.2+(30.4-14.2)*Math.pow(1-m,1.55)*1.0+1.9*Math.pow(e*m,5);if(v>0&&v>=Math.abs(u)){const w=Math.max(0,1-Math.abs(u)/.34);y+=6.2*Math.pow(Math.sin(w*Math.PI/2),2)*Math.pow(v,3)}return y},b=g.p.length/3,yel=[.86,.56,.12];
 for(let j=0;j<=N;j++)for(let i=0;i<=N;i++){const u=i/N*2-1,v=j/N*2-1,e=.02,p=P(u*R,v*R),dx=(ey(Math.min(1,u+e),v)-ey(Math.max(-1,u-e),v))/(2*e*R),dz=(ey(u,Math.min(1,v+e))-ey(u,Math.max(-1,v-e)))/(2*e*R),l=Math.hypot(dx,1,dz),k=.86+.28*((i+j)%2);g.v(p[0],ey(u,v),p[1],-dx/l,1/l,-dz/l,i,j,yel.map(q=>q*k),9,0)}
 for(let j=0;j<N;j++)for(let i=0;i<N;i++){const q=b+j*(N+1)+i;g.i.push(q,q+N+1,q+1,q+1,q+N+1,q+N+2)}
 for(let k=0;k<4;k++)for(let i=0;i<N;i++){const f=t=>[[t,-1],[1,t],[-t,1],[-1,-t]][k],u=f(i/N*2-1),v=f((i+1)/N*2-1),p=P(u[0]*R,u[1]*R),q=P(v[0]*R,v[1]*R),y=ey(...u),y2=ey(...v);g.quad([q[0],y2-1.3,q[1]],[p[0],y-1.3,p[1]],[p[0],y,p[1]],[q[0],y2,q[1]],[(q[1]-p[1]),0,-(q[0]-p[0])],[0,0,1,.2],[.62,.36,.1],9,0)}
 const m=new T.Mesh(g.build(),M.city);m.castShadow=m.receiveShadow=true;m.layers.enable(1);scene.add(m);return{x:cx,z:cz}}

// 牆面貼圖第 8 層：101 玻璃
export const wallLayer=(g,m,N,c)=>{for(let j=0;j<4;j++)for(let i=0;i<8;i++){g.fillStyle=shade('#4f8077',.9+R()*.18);g.fillRect(i*c/2,j*c,c/2,c)}m.fillStyle='#ddd';m.fillRect(0,0,N,N);for(let i=0;i<8;i++){g.fillStyle='#93b0a6';g.fillRect(i*c/2,0,N/170,N)}for(let j=0;j<4;j++){g.fillStyle='#2f524c';g.fillRect(0,j*c+c*.72,N,c*.28);m.fillStyle='#666';m.fillRect(0,j*c+c*.72,N,c*.28);g.fillStyle='#b5cabf';m.fillStyle='#000';g.fillRect(0,j*c+c*.7,N,N/110);m.fillRect(0,j*c+c*.7,N,N/110)}};
