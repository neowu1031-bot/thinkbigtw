// 模組：樹。七種台北行道樹外形，四段遠近（特寫 16 公尺內：小葉片、數量多；近；中：簡化；遠：一張面向鏡頭的圖），全部分塊共用同一批 InstancedMesh。
// 樹種：c.D.t 每列 [x, z, 種子, 樹種碼, 樹高 0.1m, 胸徑 cm]（市府逐株資料）；舊檔只有前三格時依路名與種子決定（示意）。
import * as T from 'three';import {fx,U,NOISE} from '../core/fx.js';import {R,seed,mk} from '../core/tex.js';import {Geo,rnd,rgb,dec,inRing} from '../core/geo.js';
export const id='trees';
// ---------- 外形：0 樟 1 榕 2 楓香 3 欒樹 4 大王椰子 5 白千層 6 層狀（小葉欖仁、黑板樹、木棉） ----------
const CAM=0,BAN=1,GUM=2,KOE=3,PALM=4,PAP=5,TIER=6,NS=7;
const H0=[10,9,11.5,9,13,10.5,12],BARK=['#655a4c','#6f6557','#5f5649','#655b4e','#a0988a','#b9ae9c','#6f665b'].map(rgb),R0=[.2,.27,.17,.15,.24,.16,.17];
const DEF=[[9,30],[8,42],[10.5,29],[8.2,25],[12.5,36],[9.7,34],[10.5,24]]; // 沒有值時的樹高（公尺）、胸徑（公分）
// 樹種碼 → [外形, 葉色, 冠幅倍率, 1＝入冬部分轉黃]
const SP=[[CAM,'#dbe7cb',.9],[TIER,'#cfe0b8',.95],[BAN,'#e2ecc9',1],[BAN,'#e6f0cc',.85],[KOE,'#e9f2cc',.95],[GUM,'#ffffff',1,1],[CAM,'#c6dab4',.95],[CAM,'#e4efc8',.95],[CAM,'#ffffff',1],[KOE,'#ffffff',1],[KOE,'#eef5cc',1.1],[PALM,'#ffffff',1],[GUM,'#a9c4a4',.6],[PALM,'#eef2cf',.8],[GUM,'#ffb27a',.7],[PAP,'#ffffff',1],[CAM,'#f3f2c4',.85],[KOE,'#e5e8c4',.8],[TIER,'#dbe2b4',.95],[TIER,'#fbffd9',1]];
// 沒有逐株資料時：路名對應兩種樹（仁愛路是椰子配榕樟，其餘用路名種子）
const MIX=[[CAM,GUM],[GUM,KOE],[BAN,CAM],[TIER,CAM],[PAP,GUM],[KOE,CAM]];

// ---------- 貼圖：4×4 格。0 樟葉 1 榕葉 2 楓葉 3 羽狀葉 4 椰葉 5 細長垂葉 6 小圓葉 7 落葉；8–14 遠景；15 白 ----------
let N=1024,CV,G2;const cell=(i,s=N/4)=>[i%4*s,(i>>2)*s,s],sh=(c,k)=>`rgb(${c.map(v=>Math.min(255,v*k)|0)})`;
function paintLeaves(){const S=N/4,g=G2,q=S/256;const at=(i,f)=>{const[x,y]=cell(i);g.save();g.beginPath();g.rect(x+1,y+1,S-2,S-2);g.clip();g.translate(x+S/2,y+S/2);g.scale(q,q);f();g.restore()};
 const cl=(n,col,w,h,o={})=>()=>{ // 一枝葉：幾條小枝往外長，葉子沿枝排列、越外越小，枝與枝之間留縫；先暗後亮
  const T7=o.tw||8,tw=[];g.lineCap='round';for(let i=0;i<T7;i++){const a=i*6.283/T7+(R()-.5)*.5,L=84+R()*34,b=a+(R()-.5)*.9;tw.push([a,L,b]);g.strokeStyle='rgb(84,76,50)';g.lineWidth=2.2;g.beginPath();g.moveTo(0,0);g.quadraticCurveTo(Math.cos(a)*L*.5,Math.sin(a)*L*.5,Math.cos(b)*L,Math.sin(b)*L);g.stroke()}
  for(let i=0;i<n;i++){const t=i/n,[a,L,b]=tw[R()*T7|0],u=.1+.9*Math.pow(R(),.62),e=R()<.5?-1:1,A=a+(b-a)*u,x0=2*u*(1-u)*Math.cos(a)*L*.5+u*u*Math.cos(b)*L,y0=2*u*(1-u)*Math.sin(a)*L*.5+u*u*Math.sin(b)*L,q=o.droop?1.57+(R()-.5)*.6:A+e*(.35+R()*.85),z=(.62+R()*.72)*(1.12-.34*u),W=w*z,H=h*z*(.7+R()*.45),k=.7+.4*t+(R()-.5)*.1,c=[col[0]*(1+(R()-.5)*.12),col[1],col[2]*(1+(R()-.5)*.14)];
   g.save();g.translate(x0+Math.cos(q)*W*.9,y0+Math.sin(q)*W*.9);g.rotate(q);
   if(o.star){for(let j=0;j<5;j++){const f=(j-2)*.62;g.fillStyle=sh(c,k*(j<2?.9:1.08));g.beginPath();g.moveTo(-3,0);g.quadraticCurveTo(Math.cos(f-.3)*W*.75,Math.sin(f-.3)*W*.75,Math.cos(f)*W*1.35,Math.sin(f)*W*1.35);g.quadraticCurveTo(Math.cos(f+.3)*W*.75,Math.sin(f+.3)*W*.75,-3,0);g.fill()}}
   else if(o.pin){for(let j=-3;j<=3;j++)for(const f of[-1,1]){g.fillStyle=sh(c,k*(f<0?.9:1.08));g.beginPath();g.ellipse(j*W*.75,f*H*1.45,H*.62,H*1.4,f*.35,0,6.3);g.fill()}}
   else for(const f of[-1,1]){g.fillStyle=sh(c,k*(f<0?.86:1.12));g.beginPath();g.moveTo(-W,0);g.quadraticCurveTo(-W*.1,f*H*1.75,W*1.1,0);g.closePath();g.fill()}
   g.restore()}};
 at(0,cl(235,[102,134,56],13,5.2));at(1,cl(330,[80,114,50],10.5,4.8,{tw:9}));at(2,cl(150,[118,136,58],12,0,{star:1}));at(3,cl(92,[102,130,56],7.5,3.8,{pin:1}));at(5,cl(270,[110,128,84],17,2.7,{droop:1}));at(6,cl(330,[112,142,60],8.5,4.4,{tw:9}));
 at(4,()=>{for(const lay of[0,1])for(let y=122+lay*2.6;y>-122;y-=5.2){const t=(124-y)/246,L=Math.min(120,122*Math.min(1,.4+t*2.6)*Math.pow(Math.max(0,1-t),.36)+7);for(const e of[-1,1]){const l=L*(.84+R()*.16),k=(lay?.92:.66)+R()*.2,w=(3.3+R())*(1-t*.4),up=22+R()*12;g.fillStyle=sh([96+R()*10,128,60],k);g.beginPath();g.moveTo(0,y+w*.5);g.quadraticCurveTo(e*l*.5,y-up*.72+w*.5,e*l,y-up+R()*7);g.quadraticCurveTo(e*l*.5,y-up*.72-w*.55,0,y-w*.5);g.fill()}}g.strokeStyle='rgb(136,150,84)';g.lineWidth=3;g.beginPath();g.moveTo(0,126);g.lineTo(0,-118);g.stroke()});
 at(7,()=>{for(let i=0;i<70;i++){/* 少而集中在樹下，顏色壓暗 */const a=R()*6.283,r=Math.pow(R(),.95)*122;g.save();g.translate(Math.cos(a)*r,Math.sin(a)*r);g.rotate(R()*6.3);g.fillStyle=sh([[112,84,46],[92,62,34],[118,98,50],[78,68,38]][R()*4|0],.62+R()*.4);g.beginPath();g.ellipse(0,0,2.6,1.4,0,0,6.3);g.fill();g.restore()}});
 const[x,y]=cell(15);g.fillStyle='#fff';g.fillRect(x,y,S,S)}
// 透明處補上該格平均色，縮小時葉緣才不會發黑
function atlas(){const a=G2.getImageData(0,0,N,N),d=a.data,S=N/4;for(let i=0;i<16;i++){const[x,y]=cell(i),m=[0,0,0];let n=0;for(let v=y;v<y+S;v+=2)for(let u=x;u<x+S;u+=2){const k=(v*N+u)*4;if(d[k+3]>200){m[0]+=d[k];m[1]+=d[k+1];m[2]+=d[k+2];n++}}if(n)for(let v=y;v<y+S;v++){/* 遠景格逐列補：樹幹那幾列補樹皮色，縮小後才不會混進葉色 */let M=m,K=n;if(i>7&&i<15){const r=[0,0,0];let c=0;for(let u=x;u<x+S;u++){const k=(v*N+u)*4;if(d[k+3]>200){r[0]+=d[k];r[1]+=d[k+1];r[2]+=d[k+2];c++}}if(c){M=r;K=c}}for(let u=x;u<x+S;u++){const k=(v*N+u)*4;if(d[k+3]<16){d[k]=M[0]/K;d[k+1]=M[1]/K;d[k+2]=M[2]/K;d[k+3]=0}}}}
 const t=new T.DataTexture(new Uint8Array(d.buffer),N,N);t.colorSpace=T.SRGBColorSpace;t.generateMipmaps=true;t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;t.anisotropy=4;t.needsUpdate=true;return t}

// ---------- 模型。ast.x：0 樹幹 .3 環紋樹幹 1 葉 2 地上落葉 3 遠景；ast.y：樹幹半徑／葉的搖動量 ----------
const nz=v=>{const l=Math.hypot(...v)||1;return v.map(a=>a/l)},cr=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const uv=i=>{const e=2/1024;return[i%4/4+e,(i>>2)/4+.25-e,i%4/4+.25-e,(i>>2)/4+e]},WU=[.874,.874];
class B{constructor(k){this.g=new Geo();this.rec=[];this.s=k*7919}r(){return rnd(this.s++*7919)}
 limb(P,rs,n,col,kind=0){const g=this.g;let b=-1;P.forEach((p,i)=>{const q=P[Math.min(i+1,P.length-1)],o=P[Math.max(i-1,0)],d=nz([q[0]-o[0],q[1]-o[1],q[2]-o[2]]),u=nz(cr(d,Math.abs(d[1])>.8?[1,0,0]:[0,1,0])),w=cr(d,u),r=rs[i]??rs.at(-1),c0=g.p.length/3;for(let j=0;j<n;j++){const t=j/n*6.283,c=Math.cos(t),s=Math.sin(t),m=[0,1,2].map(k=>u[k]*c+w[k]*s);g.v(p[0]+m[0]*r,p[1]+m[1]*r,p[2]+m[2]*r,...m,...WU,col,kind,r)}if(i)for(let j=0;j<n;j++){const k=(j+1)%n;g.i.push(b+j,c0+j,b+k,b+k,c0+j,c0+k)}b=c0;if(i)this.rec.push({l:1,a:o===p?P[i-1]:P[i-1],b:p,r:(r+(rs[i-1]??r))/2,col,z:p[2]})})}
 // 一張葉片卡：c 中心、n 朝向、s 半徑、F(頂點)→[法線, 明暗]，連續變化所以看不出卡片邊
 card(c,n,s,cl,F,tint=[1,1,1],fl=1,asp=1,roll=this.r()*6.283,kind=1){n=nz(n);const u=nz(cr(n,Math.abs(n[1])>.9?[1,0,0]:[0,1,0])),w=cr(n,u),C=Math.cos(roll),S=Math.sin(roll),a=u.map((v,i)=>(v*C+w[i]*S)*s),b=u.map((v,i)=>(-v*S+w[i]*C)*s*asp),U4=uv(cl),g=this.g,i0=g.p.length/3;for(const[e,f,x,y]of[[-1,-1,0,1],[1,-1,2,1],[1,1,2,3],[-1,1,0,3]]){const p=c.map((v,i)=>v+a[i]*e+b[i]*f),[N,k]=F(p),m=nz(N);g.v(...p,...m,U4[x],U4[y],[tint[0]*k,tint[1]*k,tint[2]*k],kind,fl)}g.i.push(i0,i0+1,i0+2,i0,i0+2,i0+3);this.rec.push({c,s,cl,k:F(c)[1],z:c[2],roll})}
 // 一團葉：n 張卡散在橢球殼上，越靠樹冠內側與下側越暗
 clump(p,r,ry,n,sz,cl,ctr,ext,o={}){const h=this.hero,m=h?Math.round(n*h[0]):n,cv=.95+.1*this.r();sz*=h?h[1]:1;const F=v=>{const O=[(v[0]-ctr[0])/ext[0],(v[1]-ctr[1])/ext[1],(v[2]-ctr[2])/ext[0]],D=[(v[0]-p[0])/r,(v[1]-p[1])/ry,(v[2]-p[2])/r],e=Math.min(1.15,Math.hypot(...O)),q=Math.min(1.2,Math.hypot(...D));return[[O[0]*.75+D[0]*.75,O[1]*.6+D[1]*.7+.12,O[2]*.75+D[2]*.75],Math.max(.24,(.36+.34*e*e+.2*q+.17*O[1]+.13*D[1])*cv*1.08)]};
  for(let i=0;i<m;i++){const y=1-2*(i+.5)/m,t=i*2.4+this.r(),q=Math.sqrt(1-y*y),d=[q*Math.cos(t),y,q*Math.sin(t)],f=(h?.62:.7)+(h?.42:.3)*this.r(),c=[p[0]+d[0]*r*f,p[1]+d[1]*ry*f,p[2]+d[2]*r*f],j=()=>(this.r()-.5)*(o.rand??1.5);this.card(c,[d[0]+j(),d[1]+j()*.8,d[2]+j()],sz*(this.fine??1)*(.75+.5*this.r()),cl,F,o.tint,o.fl??1,o.asp??1,o.roll)}}
 frond(o,az,el,L,n,k,col=2,rl=0,w=.74,rec=1){const g=this.g,c=Math.cos(az),s=Math.sin(az),p=[...o],U4=uv(4),J=col>2?[-1,-.52,0,.52,1]:[-1,0,1];let b=-1,e=el;for(let i=0;i<=n;i++){const t=i/n,m=nz([-c*Math.sin(e),Math.cos(e),-s*Math.sin(e)]),R1=rl*(1-t*.3)+t*.25*Math.sin(az*3),cs=Math.cos(R1),sn=Math.sin(R1),l=[-s*cs+m[0]*sn,m[1]*sn,c*cs+m[2]*sn],v=U4[1]+(U4[3]-U4[1])*t,i0=g.p.length/3;for(const f of J){const F=Math.abs(f),d=F<.1?0:F<.6?.07:-(.2+.34*t),x=f*w*(F>.9?.84:1),k1=k*(.62+.3*t+.16*F);g.v(p[0]+l[0]*x,p[1]+l[1]*x+d,p[2]+l[2]*x,...nz([m[0]+l[0]*f*.75,Math.max(.05,m[1]),m[2]+l[2]*f*.75]),U4[0]+(U4[2]-U4[0])*(f*.5+.5),v,[k1*(1+.12*t),k1,k1*(1-.1*t)],1.4,.3+t*2.4)}
  if(i)for(let j=0;j<J.length-1;j++)g.i.push(b+j,b+j+1,i0+j,b+j+1,i0+j+1,i0+j);b=i0;if(i&&rec)this.rec.push({f:1,a:this.q,b:[...p],k,z:p[2]});this.q=[...p];const h=L/n;p[0]+=c*Math.cos(e)*h;p[1]+=Math.sin(e)*h;p[2]+=s*Math.cos(e)*h;e-=(.25+1.9*t)*2.05/n}}
 litter(r){for(let i=0;i<5;i++){const a=i*1.571+.5,q=i<4?r*.8:0,x=Math.cos(a)*q,z=Math.sin(a)*q,U4=uv(7),h=r*.72;this.g.quad([x-h,.02,z+h],[x+h,.02,z+h],[x+h,.02,z-h],[x-h,.02,z-h],[0,1,0],i&1?[U4[2],U4[1],U4[0],U4[3]]:U4,[1,1,1],2,0)}}
}
// d＝精細度（1 近、.3 左右為中距）；lo＝中距簡化枝幹
const N8=(n,d)=>Math.max(3,Math.round(n*d));
const BUILD=[
 (b,d,lo)=>{const c=BARK[0],n=lo?4:8;b.limb([[0,0,0],[.02,.3,0],[.06,1.8,.04],[-.04,3.3,.02]],[.33,.215,.18,.15],n,c);const Q=[[2.3,6.3,.3],[.9,6.7,2.2],[-1.5,6.2,1.7],[-2.4,6.7,-.5],[-.8,6.4,-2.2],[1.5,6.9,-1.7]];Q.forEach((p,i)=>{if(!lo||i%2)b.limb([[-.04,3.2,.02],[p[0]*.38,4.6,p[2]*.38],[p[0]*.85,p[1]-.2,p[2]*.85]],[.11,.075,.025],lo?3:5,c)});const C=[0,6.9,0],E=[4,3];Q.forEach((p,i)=>b.clump(p,1.75,1.25,N8(19,d),lo?1.35:.92,0,C,E));b.clump([.2,8.2,.1],1.9,1.3,N8(22,d),lo?1.4:.95,0,C,E);b.clump([.1,6.7,0],1.8,1.2,N8(9,d),lo?1.4:1,0,C,E)},
 (b,d,lo)=>{const c=BARK[1],n=lo?4:6;for(const[x,z,r]of lo?[[.05,0,.36]]:[[.13,.05,.25],[-.14,.1,.22],[.02,-.16,.21],[-.02,.2,.13]])b.limb([[x*2,0,z*2],[x*1.2,.35,z*1.2],[x,1.5,z],[x*1.6,2.7,z*1.6]],[r*1.5,r,r*.85,r*.75],n,c);const Q=[];for(let i=0;i<8;i++){const a=i*.785+b.r()*.3,r=3+b.r()*.5;Q.push([Math.cos(a)*r,5.1+b.r()*.7,Math.sin(a)*r])}Q.forEach((p,i)=>{if(!lo||i%3===0)b.limb([[p[0]*.05,2.5,p[2]*.05],[p[0]*.42,3.7,p[2]*.42],[p[0]*.86,p[1]-.2,p[2]*.86]],[.15,.095,.03],lo?3:5,c)});
  // 氣根：從主枝垂下，幾條長到地面
  if(!lo)for(let i=0;i<30;i++){const g=(i-5)/5|0,a=i<5?i*1.3:g*1.26+b.r()*.22,r=i<5?.42+b.r()*.2:.75+g*.28+b.r()*.3,y=i<5?2.5:2.95+r*.42,e=i<5?0:y-.5-b.r()*1.1,x=Math.cos(a)*r,z=Math.sin(a)*r;b.limb([[x,y,z],[x+(b.r()-.5)*.12,e,z+(b.r()-.5)*.12]],i<5?[.045,.07]:[.013,.005],3,[c[0]*.8,c[1]*.66,c[2]*.54])}
  const C=[0,5.9,0],E=[4.8,2.6];Q.forEach(p=>b.clump(p,1.75,1.05,N8(16,d),lo?1.35:.9,1,C,E));for(let i=0;i<4;i++)b.clump([Math.cos(i*1.57+.4)*1.5,6.9,Math.sin(i*1.57+.4)*1.5],1.7,1.1,N8(15,d),lo?1.4:.95,1,C,E)},
 (b,d,lo)=>{const c=BARK[2];b.limb([[0,0,0],[0,.3,0],[.04,4,.02],[-.03,8,0],[0,10.6,0]],[.27,.18,.14,.08,.02],lo?4:7,c);const C=[0,6.6,0],E=[2.7,4.8];[[3.9,1.7],[5,2],[6.2,1.85],[7.4,1.55],[8.6,1.15]].forEach(([y,r],j)=>{const m=j>3?3:4;for(let i=0;i<m;i++){const a=i*6.283/m+j*.9,p=[Math.cos(a)*r*.72,y+b.r()*.4,Math.sin(a)*r*.72];if(!lo)b.limb([[0,y-.7,0],[p[0]*.9,y-.05,p[2]*.9]],[.05,.015],3,c);b.clump(p,r*.56,.72,N8(9.5,d),lo?1.05:.7,2,C,E)}});b.clump([0,10.2,0],.7,1,N8(14,d),lo?.95:.62,2,C,E)},
 (b,d,lo)=>{const c=BARK[3],n=lo?4:7;b.limb([[0,0,0],[.02,.28,0],[-.06,1.6,.05],[.05,2.9,0]],[.25,.165,.14,.12],n,c);const Q=[[2,6.2,.6],[-.2,7,2],[-2.1,6.1,.4],[-.7,6.5,-1.9],[1.4,7.2,-1.3],[.1,7.7,.1]];Q.forEach((p,i)=>{if(!lo||i%2)b.limb([[.05,2.8,0],[p[0]*.5,4.6,p[2]*.5],[p[0]*.92,p[1]-.1,p[2]*.92]],[.085,.055,.018],lo?3:5,c)});const C=[0,6.4,0],E=[3.5,2.6];Q.forEach(p=>{b.clump(p,1.3,1,N8(17,d),lo?1.15:.82,3,C,E);
  // 樹頂的蒴果：入冬轉紅褐
  for(let i=0;i<N8(7,d);i++){const a=b.r()*6.283,r=b.r()*1.1;b.card([p[0]+Math.cos(a)*r,p[1]+.9+b.r()*.4,p[2]+Math.sin(a)*r],[b.r()-.5,.6,b.r()-.5],.3+b.r()*.2,3,()=>[[p[0]*.2,1,p[2]*.2],.9],[1.75,.8,.9],1,1,undefined,1.2);b.rec.pop()}})},
 (b,d,lo)=>{const c=BARK[4],k=lo?5:9;b.limb([[0,0,0],[0,.25,0],[0,2.2,0],[0,4.6,0],[0,7.2,0],[0,8.5,0]],[.36,.27,.235,.29,.25,.19],k,c,.3);b.limb([[0,8.48,0],[0,8.8,0],[0,10,0],[0,10.5,0]],[.19,.215,.15,.07],lo?4:8,rgb('#7f9a55'),.3);const m=lo?11:16;for(let i=0;i<m;i++){const t=i/m,a=i*2.4+(b.r()-.5)*.3,o=[Math.cos(a)*.08,10.15+t*.25,Math.sin(a)*.08],e=-.1+t*1.4+(b.r()-.5)*.15,L=3.9-t*.55,k=.84+.32*t,z=(b.r()-.5)*.7;b.frond(o,a,e,L,lo?3:b.hero?8:5,k,lo?2:4,z);if(b.hero)b.frond(o,a,e,L*.97,6,k*.9,2,z+(i&1?.85:-.85),.6,0)}},
 (b,d,lo)=>{const c=BARK[5];b.limb([[0,0,0],[.04,.3,0],[-.07,2.4,.05],[.09,5,-.04],[0,8.4,.03],[.03,9.8,0]],[.26,.185,.17,.12,.06,.02],lo?4:7,c);const C=[0,6.8,0],E=[1.7,4];for(let i=0;i<11;i++){const a=i*2.4,y=3.6+i*.6,r=(i<8?.95:.55)*(.7+.5*b.r()),p=[Math.cos(a)*r,y,Math.sin(a)*r];if(!lo)b.limb([[0,y-1,0],[p[0]*.85,y-.1,p[2]*.85]],[.05,.014],3,c);b.clump(p,.75,.72,N8(11.5,d),lo?.98:.66,5,C,E,{roll:(b.r()-.5)*.3,rand:1.1})}},
 (b,d,lo)=>{const c=BARK[6];b.limb([[0,0,0],[0,.28,0],[.03,5,.02],[0,11.2,0]],[.25,.165,.12,.02],lo?4:7,c);const C=[0,7.2,0],E=[3.6,5];[[4.1,3.3],[5.6,3.35],[7,2.9],[8.3,2.35],[9.5,1.7],[10.5,1.05],[11.3,.5]].forEach(([y,r],j)=>{const m=r>1.2?6:4;for(let i=0;i<m;i++){const a=i*6.283/m+j*.5+b.r()*.25,ca=Math.cos(a),sa=Math.sin(a),l=r*(.85+.25*b.r());if(!lo&&r>1)b.limb([[0,y-.25,0],[ca*l*.9,y+.12,sa*l*.9]],[.042,.012],3,c);const hh=b.hero||[1,1],q=Math.max(1,Math.round((r>1.2?6.5:4)*d*(r/2.6+.3)*hh[0]));for(let h=0;h<q;h++){const f=.3+.7*(h+.6)/q,w=(b.r()-.5)*.8;b.card([ca*l*f-sa*w,y+f*.14+(b.r()-.5)*.24,sa*l*f+ca*w],[(b.r()-.5)*.75,1,(b.r()-.5)*.75],(lo?1:.7)*hh[1]*(.75+.35*b.r()),6,v=>{const f=Math.min(1.1,Math.hypot(v[0],v[2])/r);return[[v[0]/r*.8,.62+(v[1]-y)*.5,v[2]/r*.8],.46+.4*f+.045*j+(v[1]-y)*.12]},[1,1,1],1)}}})}];

// ---------- 遠景圖：直接用中距模型的葉片位置畫在貼圖上，遠近長相一致 ----------
const BOX=[],TINT={},uCB={value:new Float32Array(NS)}; // uCB＝樹冠最低處佔全高的比例，以下只有樹幹
function tints(){const S=N/4,z=S/2;for(const cl of[0,1,2,3,5,6]){const[u,v]=cell(cl);TINT[cl]=[.3,.46,.62,.78,.94,1.1].map(k=>{const[c,g]=mk(z);g.drawImage(CV,u,v,S,S,0,0,z,z);g.globalCompositeOperation='source-atop';g.fillStyle=k<1?`rgba(14,22,10,${1-k})`:'rgba(255,250,190,.05)';g.fillRect(0,0,z,z);return c})}}
function paintFar(s,b){const S=N/4,g=G2,[X,Y]=cell(8+s),p=b.g.p;let w=0,h=0;for(let i=0;i<p.length;i+=3){w=Math.max(w,Math.abs(p[i]));h=Math.max(h,p[i+1])}w*=1.03;h*=1.02;BOX[s]=[w*2,h];let lo=h;for(const e of b.rec)if(!e.l)lo=Math.min(lo,e.f?e.b[1]-.35:e.c[1]-e.s);uCB.value[s]=Math.max(.04,Math.min(.8,lo/h-.08));const K=(S-4)/(2*w),L=(S-4)/h,px=q=>[X+S/2+q[0]*K,Y+S-2-q[1]*L];g.save();g.beginPath();g.rect(X+1,Y+1,S-2,S-2);g.clip();
 for(const e of[...b.rec].sort((a,c)=>a.z-c.z)){if(e.l){const a=px(e.a),q=px(e.b);/* 近樹樹皮平均亮度的 .87 */g.strokeStyle=sh(e.col.map(v=>Math.pow(v*(s===PALM?.95:.9)*.87,.4545)*255),1);g.lineWidth=Math.max(1.2,e.r*2*K);g.beginPath();g.moveTo(...a);g.lineTo(...q);g.stroke()}
  else if(e.f){const a=px(e.a),q=px(e.b);g.strokeStyle=sh([92,122,54],e.k);g.lineWidth=1.3*S/256;for(let t=0;t<1;t+=.09){const x=a[0]+(q[0]-a[0])*t,y=a[1]+(q[1]-a[1])*t;g.beginPath();g.moveTo(x-.32*K,y+.34*L);g.lineTo(x,y);g.lineTo(x+.32*K,y+.34*L);g.stroke()}}
  else{const[cx,cy]=px(e.c),z=e.s*1.08,m=TINT[e.cl][Math.max(0,Math.min(5,Math.round((e.k-.3)/.16)))];g.save();g.translate(cx,cy);if(e.cl!==5)g.rotate(e.roll);g.drawImage(m,-z*K,-z*L,z*2*K,z*2*L);g.restore()}}g.restore()}

// ---------- 材質 ----------
// 共用頂點：樹幹粗細照胸徑、每棵樹冠不同、樹幹微彎、風
const VTX=`
#ifdef USE_INSTANCING
{vec2 ip=instanceMatrix[3].xz;float a=fract(sin(dot(ip,vec2(12.98,78.23)))*43758.5),b=fract(a*71.3),c=fract(a*193.7);vLf=ast.x;
 if(ast.x<.5)transformed+=normal*vec3(1.,0.,1.)*ast.y*(abs(iv)-1.);else if(ast.x>1.1&&ast.x<1.3&&iv<0.)transformed=vec3(0.,5.,0.);
 else if(ast.x<1.5){float an=atan(transformed.z,transformed.x),k=ast.y*.045;transformed.xz*=1.+.13*sin(an*2.+a*6.3)+.08*sin(an*3.+c*6.3+transformed.y);vec3 p=transformed;transformed.x+=k*(sin(uTime*1.15+ip.x*.31+p.y*.5)+.45*sin(uTime*3.7+p.x*2.3+p.z*1.7+ip.y));transformed.z+=k*(cos(uTime*.93+ip.y*.27+p.x*.6)+.4*sin(uTime*4.3+p.y*2.9+ip.x));transformed.y+=k*.35*sin(uTime*3.1+p.x*3.+p.z*2.);}
 if(ast.x<1.5){float y=transformed.y;transformed.x+=(b-.5)*.028*y+(c-.5)*.004*y*y;transformed.z+=(c-.5)*.028*y;}`;
const FAR=`if(ast.x>2.5){vec3 w=vec3(ip.x,0.,ip.y),t=normalize(cameraPosition-w-vec3(0.,4.,0.)),r=normalize(cross(vec3(0.,1.,0.),t)),u=normalize(mix(vec3(0.,1.,0.),cross(t,r),.75*abs(t.y)));float s=floor(iv)-8.,yy=position.y;vec2 q=transformed.xy;vTk=vec3(fract(iv)*2.5,uCB[int(s)],yy);float W=length(instanceMatrix[0].xyz),H=length(instanceMatrix[1].xyz);if(a>.5)q.x=-q.x;float hid=step(distance(uTC.xyz,w),uTC.w);vec3 o=(r*q.x*W+u*q.y*H)*(1.-hid);transformed=vec3(o.x/W,o.y/H,o.z/W);vMapUv=(vec2(mod(s,4.),floor(s/4.+.01)+2.)+vec2(uv.x,1.-yy))*.25;vNormal=normalize((viewMatrix*vec4(r*(position.x*(a>.5?-1.6:1.6))+t*.5+vec3(0.,yy-.45,0.),0.)).xyz);}`;
const uTC={value:new T.Vector4(0,0,0,0)};
export function materials(M,q={}){N=q.lite?1024:2048;[CV,G2]=mk(N);seed(5);paintLeaves();tints();const G=mods3(q);const map=atlas();const ts=N+'.';
 const lod=`vec2 dx=dFdx(vMapUv)*${ts},dy=dFdy(vMapUv)*${ts};float mip=max(0.,.5*log2(max(dot(dx,dx),dot(dy,dy))+1e-6));`;
 M.tree=fx(new T.MeshLambertMaterial({map,vertexColors:true,alphaTest:.45,alphaToCoverage:true,side:T.DoubleSide}),{key:'tree6',vPars:'attribute vec2 ast;attribute float iv;varying float vLf;uniform vec4 uTC;uniform float uCB[7];varying vec3 vTk;',vMain:VTX+'if(ast.x<.5||ast.x>1.5&&ast.x<2.5)vColor.rgb=color.rgb;'+FAR+'}\n#endif\n',fPars:'varying float vLf;varying vec3 vTk;float bk=0.;',
  fMap:`if(vLf<.5){diffuseColor.a=1.;float far=1.-smoothstep(12.,40.,length(vFxView));if(vLf>.15){float r=vn(vec2(vFxW.y*6.5,3.))*.5+.5*vn(vFxW.xz*5.+vFxW.y*2.);diffuseColor.rgb=vec3(.74+.42*r)*(1.-.16*far*smoothstep(.75,.95,fract(vFxW.y*3.1)));}
   else{float r=vn(vec2((vFxW.x-vFxW.z)*21.,vFxW.y*4.5))*.6+vn(vec2((vFxW.x+vFxW.z)*37.,vFxW.y*9.))*.4,l=smoothstep(.56,.8,vn(vFxW.xz*5.+vFxW.y*1.9));r=mix(r,vn(vec2((vFxW.x-vFxW.z)*90.,vFxW.y*21.)),.3*(1.-smoothstep(3.,9.,length(vFxView))));diffuseColor.rgb=mix(vec3(.42+.95*r),vec3(1.02,1.12,.92),l*.55)*(.82+.18*smoothstep(0.,1.2,vFxW.y));}}
  else{${lod}/* 遠景圖裡偏褐灰的是樹皮：不吃葉色、不透光 */if(vLf>2.5){vec3 q=diffuseColor.rgb;bk=smoothstep(-.14,.0,(q.r-q.g)/max(q.r,.004));diffuseColor.rgb=mix(q,q/max(vColor.rgb,vec3(.2)),bk);}diffuseColor.a*=1.+mip*(vLf>2.5?.12:.3);if(vLf<1.5){diffuseColor.rgb*=1.+.1*sin(vFxW.x*2.1+vFxW.y*1.7)*sin(vFxW.z*1.9-vFxW.y*1.3);if(vLf>1.35&&!gl_FrontFacing)diffuseColor.rgb*=vec3(.74,.78,.66);}}`,
  fEnd:`vec3 oB=outgoingLight;if(vLf>.5&&(vLf<1.5||vLf>2.5)){vec3 v=normalize(vFxView);float tr=pow(max(dot(v,uSunDir),0.),2.);vec3 wn=inverseTransformDirection(normal,viewMatrix);float nl=dot(wn,uSunDir);if(!receiveShadow)outgoingLight*=.8+.2*smoothstep(-.1,.7,nl);outgoingLight+=diffuseColor.rgb*vec3(1.05,1.18,.5)*uSunFog*(tr*1.3+.16+.3*(1.-smoothstep(-.8,.1,nl))*(.4+tr))*(1.-uNight);outgoingLight=min(outgoingLight,vec3(3.));outgoingLight=mix(outgoingLight,oB,bk);}/* 樹幹多半在樹冠陰影裡：直射陽光只留約三分之一、去掉大半橘色，三種遠近一致 */float bark=vLf<.5?1.:bk;if(bark>0.){vec3 sd=reflectedLight.directDiffuse;outgoingLight=max(outgoingLight+(mix(vec3(dot(sd,vec3(.3,.59,.11))),sd,.35)*.36-sd)*bark,vec3(0.));/* 樹幹 40 公尺外慢慢混進霧色，中距與遠景同一條曲線 */outgoingLight=mix(outgoingLight,uFogC,bark*.3*smoothstep(40.,220.,length(vFxView)));}`});
 const oc=M.tree.onBeforeCompile;M.tree.onBeforeCompile=s=>{oc(s);s.uniforms.uTC=uTC;s.uniforms.uCB=uCB;
   // 遠景：樹冠以下只有樹幹，取圖時照胸徑橫向縮放（vTk＝粗細倍率、樹冠最低處、高度比例），不必多加三角形
   s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>',`vec4 tc=texture2D(map,vMapUv);if(vLf>2.5&&vTk.z<vTk.y+.07){float k=mix(vTk.x,1.,smoothstep(vTk.y,vTk.y+.07,vTk.z)),c=floor(vMapUv.x*4.);tc=textureGrad(map,vec2((c+clamp(.5+(vMapUv.x*4.-c-.5)/k,.012,.988))*.25,vMapUv.y),dFdx(vMapUv)/vec2(k,1.),dFdy(vMapUv)/vec2(k,1.));}if(vLf>.5&&tc.a<.02)discard;diffuseColor*=tc;`).replace('#include <normal_fragment_begin>','#include <normal_fragment_begin>\nif(vLf>.5)normal=normalize(vNormal+vec3(0.,.0004,.0003));/* 樹幹管面繞向朝內，要用原本的外向法線，否則受光面會跑到背光側 */if(vLf<.5)normal=normalize(vNormal);if(bk>0.)normal=normalize(mix(normal,normalize((viewMatrix*vec4(normalize(vec3(-vFxView.x,0.,-vFxView.z))*.8+normalize(vec3(uSunDir.x,.0001,uSunDir.z))*.25,0.)).xyz),bk));')};
 // 影子：葉片照風動，再沿陽光方向挖洞，地上才有碎光
 M.treeShadow=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,map,alphaTest:.5,side:T.DoubleSide});M.treeShadow.onBeforeCompile=s=>{s.uniforms.uTime=U.uTime;s.uniforms.uSunDir=U.uSunDir;
  s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute vec2 ast;attribute float iv;uniform float uTime;uniform vec3 uSunDir;varying float vLf;varying vec2 vSp;').replace('#include <begin_vertex>',`#include <begin_vertex>\n${VTX}if(ast.x>1.5)transformed*=0.;}{vec3 w=(instanceMatrix*vec4(transformed,1.)).xyz,r=normalize(cross(vec3(0.,1.,0.),uSunDir)),u=cross(uSunDir,r);vSp=vec2(dot(w,r),dot(w,u));}
#endif
`);
  s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>\nvarying float vLf;varying vec2 vSp;${NOISE}`).replace('#include <map_fragment>','#include <map_fragment>\nif(vLf<.5)diffuseColor.a=1.;else{vec2 q=vSp+vec2(vn(vSp*.8+3.),vn(vSp*.8+17.))*2.4;if(vn(q*1.9)*.55+vn(mat2(.8,.6,-.6,.8)*q*4.3+9.)*.45>.53)discard;}')};M.treeShadow.customProgramCacheKey=()=>'treeS5b';GEO=G}
let GEO;
function mods3(q){const hero=[],near=[],mid=[],shad=[],mk1=(s,d,lo,o={})=>{const b=new B(s+1);Object.assign(b,o);BUILD[s](b,d,lo);return b};for(let s=0;s<NS;s++){
  // 手機沒有「近」這一段：最近幾棵用特寫的精簡版，其餘用中距
  const h=mk1(s,q.lite?.62:1,!!q.lite,{hero:q.lite?[1.7,.62]:[q.mid?2:2.7,.56]});if(!q.lite&&s!==PALM)h.litter(2.3);hero.push(h.g.build());
  if(!q.lite){const a=mk1(s,1,false,{fine:.86});if(s!==PALM)a.litter(2.3);near.push(a.g.build());shad.push(mk1(s,.17,true,{fine:1.05}).g.build())}
  const m=mk1(s,q.lite?.17:.26,true);mid.push(m.g.build());paintFar(s,mk1(s,.55,true,{hero:[1,.72]}))}
 const f=new Geo();f.quad([-.5,0,0],[.5,0,0],[.5,1,0],[-.5,1,0],[0,0,1],[0,1,1,0],[1,1,1],3,0);
 // 分隔島矮灌木（三公尺一段）
 const h=new B(31),hn=q.lite?14:46;for(let i=0;i<hn;i++){const x=-1.5+3*(i+.5)/hn,z=(h.r()-.5)*.8,y=(.12+h.r()*.34)*(1-Math.abs(z)*.6);h.card([x,y,z],[(h.r()-.5)*1.2,.3+h.r()*.5,z*2+(h.r()-.5)*1.6],(q.lite?.4:.25)*(.8+h.r()*.4),1,v=>[[v[0]*.1,.7,v[2]*1.8],.3+Math.max(0,v[1])*1.15],[.86,.9,.85],.12)}
 // 樹穴護欄：低矮圓角鐵框
 const g=new Geo(),c=rgb('#4e5a52');for(const e of[-1,1]){g.box(0,.36,e*.62,1.5,.05,.05,0,c,12);g.box(e*.75,.36,0,.05,.05,1.24,0,c,12);for(const u of[-.75,.75])g.box(u,0,e*.62,.05,.38,.05,0,c,12)}
 return{hero,near,mid,shad,far:f.build(),hedge:h.g.build(),guard:g.build()}}

// ---------- 全域實例：依鏡頭距離分三段，走 5 公尺重排一次 ----------
let L=null;const Mx=new T.Matrix4(),C3=new T.Color();
class Pool{constructor(scene,geo,mat,cap,o={}){Object.assign(this,{scene,geo,mat,o});this.make(cap)}
 make(cap){this.m&&(this.scene.remove(this.m),this.m.dispose());this.cap=cap;const g=this.geo.clone(),m=this.m=new T.InstancedMesh(g,this.mat,cap);g.setAttribute('iv',new T.InstancedBufferAttribute(new Float32Array(cap),1));m.instanceColor=new T.InstancedBufferAttribute(new Float32Array(cap*3).fill(1),3);m.count=0;m.visible=!!this.o.keep;m.frustumCulled=false;m.renderOrder=this.o.ord||0;m.castShadow=!!this.o.cast;m.receiveShadow=this.o.recv!==false;if(this.o.cast)m.customDepthMaterial=this.o.depth;if(this.o.refl!==false)m.layers.enable(1);if(this.o.sh)this.shadowOnly();if(this.o.keep)m.onBeforeRender=(r,s,c)=>watch(c);this.scene.add(m)}
 ord(k){this.o.ord=k;this.m.renderOrder=k}
 begin(n){if(n>this.cap)this.make(Math.ceil(n*1.3));this.n=0}
 put(t,x,z,a,sx,sy,sz,col,iv){const m=this.m,i=this.n++,e=m.instanceMatrix.array,o=i*16,c=Math.cos(a),s=Math.sin(a);e[o]=c*sx;e[o+1]=0;e[o+2]=s*sx;e[o+3]=0;e[o+4]=0;e[o+5]=sy;e[o+6]=0;e[o+7]=0;e[o+8]=-s*sz;e[o+9]=0;e[o+10]=c*sz;e[o+11]=0;e[o+12]=x;e[o+13]=0;e[o+14]=z;e[o+15]=1;if(col)m.instanceColor.array.set(col,i*3);m.geometry.attributes.iv.array[i]=iv}
 end(){const m=this.m;m.count=this.o.sh?0:this.n;m.visible=this.n>0||!!this.o.keep;for(const a of[m.instanceMatrix,m.instanceColor,m.geometry.attributes.iv]){a.clearUpdateRanges();a.addUpdateRange(0,this.n*a.itemSize);a.needsUpdate=true}}
 /* 只畫影子：主畫面數量歸零，影子那一趟才放回來 */shadowOnly(){const m=this.m;m.castShadow=true;m.customDepthMaterial=this.o.depth;m.count=0;m.onBeforeShadow=()=>{m.count=this.n};m.onAfterShadow=()=>{m.count=0}}
 get tris(){return this.n*this.geo.index.count/3||0}}
// 遠近分段：rh/ch 特寫、rn/cn 近、rm/cm 中（公尺／最多幾棵）、rs 影子
const DAY={rh:17,ch:8,rn:38,cn:42,rm:105,cm:165},NIGHT={rh:12,ch:5,rn:28,cn:30,rm:95,cm:150},LITE={rh:15,ch:6,rn:0,cn:0,rm:80,cm:110};
export function init({scene,q,M}){const cap=q.lite?60:120,mk1=(l,o)=>l.map((g,i)=>{const p=new Pool(scene,g,M.tree,o.cap||cap,{...o});return p});L={q,on:new Set(),dirty:true,x:1e9,y:0,z:1e9,busy:false,...(q.lite?LITE:DAY)};
 L.hero=mk1(GEO.hero,{cap:12});L.near=mk1(GEO.near,{});L.mid=mk1(GEO.mid,{recv:false});L.shad=mk1(GEO.shad,{sh:1,depth:M.treeShadow,refl:false});L.hedge=new Pool(scene,GEO.hedge,M.tree,cap*2);L.guard=new Pool(scene,GEO.guard,M.vc,cap,{refl:false});L.far=new Pool(scene,GEO.far,M.tree,4000,{keep:1,recv:false});
 // 由近畫到遠、排在房子之後：前面擋住的就不用再算
 L.all=[...L.hero,...L.near,...L.mid,...L.shad,L.hedge,L.guard];L.hero.forEach(p=>p.ord(1));L.near.forEach(p=>p.ord(2));L.mid.forEach(p=>p.ord(3));L.far.ord(4)}
// 草帶任一點落在車道上（路口開口）就不鋪、不種矮灌木。第一次要用時才查，連隔壁分塊的路一起看
export function medOk(t){if(!t.med)return false;if(t.mk===undefined){const cx=Math.cos(t.ra),cz=Math.sin(t.ra),R=[];for(const c of L.on)if(c.roads&&Math.abs(c.i*200+100-t.px)<240&&Math.abs(c.j*200+100-t.pz)<240)R.push(...(c.store.sg??=segs(c.roads)));t.mk=![-3.2,-2.2,-1.5,-.8,0,.8,1.5,2.2,3.2].some(k=>{const q=curb(R,t.px+cx*k,t.pz+cz*k)[0];return q&&q.e<-.25})}return t.mk}
function watch(c){if(L.busy||!L.dirty&&Math.hypot(c.position.x-L.x,(Math.abs(c.position.y)-L.y)*.5,c.position.z-L.z)<5)return;L.busy=true;const x=c.position.x,y=Math.abs(c.position.y),z=c.position.z;queueMicrotask(()=>{sort(x,y,z);L.busy=false})}
function sort(x,y,z){L.x=x;L.y=y;L.z=z;if(L.dirty){L.dirty=false;let n=0;for(const c of L.on)n+=c.store.trees.length;const f=L.far;f.begin(n);for(const c of L.on)for(const t of c.store.trees){const b=BOX[t.s];f.put(t,t.x,t.z,0,b[0]*t.w,b[1]*t.h,b[0]*t.w,t.col,8+t.s+Math.min(.98,Math.abs(t.iv)/2.5))}f.end()}
 const A=[];for(const c of L.on){if(Math.hypot(Math.max(c.i*200-x,0,x-c.i*200-200),y,Math.max(c.j*200-z,0,z-c.j*200-200))>L.rm)continue;for(const t of c.store.trees){const d=Math.hypot(t.x-x,y,t.z-z);if(d<L.rm)A.push([d,t])}}A.sort((a,b)=>a[0]-b[0]);const nm=Math.min(A.length,L.cm);uTC.value.set(x,y,z,A.length>nm?A[nm][0]-.001:L.rm);
 for(const p of L.all)p.begin(0);const put=(p,t)=>{if(p.n>=p.cap)return p.over=1;p.put(t,t.x,t.z,t.a,t.w,t.h,t.w,t.col,t.iv)};for(let i=0;i<nm;i++){const[d,t]=A[i];put((d<L.rh&&i<L.ch?L.hero:d<L.rn&&i<L.cn?L.near:L.mid)[t.s],t);if(d<74&&L.shad.length&&i<105)put(L.shad[t.s],t);if(d<(L.q.lite?40:85)){if(L.hedge.n<L.hedge.cap&&medOk(t))L.hedge.put(t,t.px,t.pz,t.ra,1,.9+t.r*.4,Math.min(1.3,t.med),null,1);else if(!t.med&&t.gd&&d<60&&L.guard.n<L.guard.cap)L.guard.put(t,t.px,t.pz,t.ra,1,1,1,null,1)}}
 for(const p of L.all){p.end();if(p.over){p.over=0;p.make(p.cap*2);L.dirty=true}}
 // report() 用：把使用中的繪製物件分記在前幾個分塊
 const P=pools().filter(p=>p.n);let i=0;for(const c of L.on)c.tm=P[i++]||null}
// 夜裡葉片細節看不出來：精細樹少一半、距離縮短，近樹不進路面倒影（遠樹照畫）。電腦版才需要
export function night(n){if(!L||L.q.lite||L.nt===n)return;L.nt=n;Object.assign(L,n?NIGHT:DAY);for(const p of[...L.hero,...L.near]){p.o.refl=!n;n?p.m.layers.disable(1):p.m.layers.enable(1)}L.x=1e9;L.dirty=true}
const pools=()=>[...L.hero,...L.near,...L.mid,L.far,L.hedge,L.guard];
export const count=c=>c.tm.tris;

// ---------- 每塊：決定每棵樹 ----------
const lerp=(a,b,t)=>a+(b-a)*t;
// 道路線段攤平一次，找最近路緣與對側路緣（分隔島才有）
const segs=rs=>{const S=[];for(const r of rs)for(let i=1;i<r.p.length;i++){const[a,b]=r.p[i-1],dx=r.p[i][0]-a,dz=r.p[i][1]-b,l=dx*dx+dz*dz;if(l>1e-4)S.push([a,b,dx,dz,l,r.L[i-1]??3,r.L[i]??3,r.R[i-1]??3,r.R[i]??3,r])}return S};
function curb(S,x,z){const hit=[];let b=null,o=null;for(const g of S){const ux=x-g[0],uz=z-g[1],t=Math.max(0,Math.min(1,(ux*g[2]+uz*g[3])/g[4])),ex=ux-t*g[2],ez=uz-t*g[3],d2=ex*ex+ez*ez;if(d2>576)continue;const d=Math.sqrt(d2),s=-g[3]*ex+g[2]*ez>0?7:5,e=d-lerp(g[s],g[s+1],t),h={e,ex,ez,d,g};hit.push(h);if(!b||e<b.e)b=h}
 if(!b)return[null,null];const k=Math.sqrt(b.g[4]);b.nx=b.d>.01?b.ex/b.d:-b.g[3]/k;b.nz=b.d>.01?b.ez/b.d:b.g[2]/k;b.a=Math.atan2(b.g[3],b.g[2]);b.r=b.g[9];for(const h of hit)if(h.g[9].cl>1&&h.d>.01&&(h.ex*b.nx+h.ez*b.nz)/h.d<-.6&&(!o||h.e<o.e))o=h;return[b,o]}
export function base(ctx,c){const out=[],raw=c.D.t,S=segs(raw.length?c.roads:[]);
 const bl=raw.length?c.D.b.filter(b=>!b[4]).map(b=>{const r=dec(c,Array.isArray(b[7][0])?b[7][0]:b[7]);let q=[1e9,1e9,-1e9,-1e9];for(const p of r)q=[Math.min(q[0],p[0]),Math.min(q[1],p[1]),Math.max(q[2],p[0]),Math.max(q[3],p[1])];return[q,r]}):[];
 for(const m of raw){let[x,z]=c.at(m);/* 地圖邊界的圍籬前 13 公尺不種樹，告示才看得到 */{const B=ctx.idx.box;if(B&&(x<B[0]+13||z<B[1]+13||x>B[2]-13||z>B[3]-13))continue}const sp=m.length>3?SP[m[3]]||SP[0]:null,k=m[0]*31+m[1];let H=(m[4]||0)/10,D=m[5]||0;const r=rnd(k),r2=rnd(k*7+3),r3=rnd(k*13+5),[e,o]=curb(S,x,z);let s;
  if(e){if(e.e<-3)continue;if(e.e<.55&&!(o&&o.e<.55)){const d=.55-e.e;x+=e.nx*d;z+=e.nz*d;e.e=.55}}
  if(bl.some(([q,g])=>x>q[0]&&x<q[2]&&z>q[1]&&z<q[3]&&inRing(g,x,z)))continue;
  if(sp)s=sp[0];else{const n=e?.r.n||'';if(/仁愛/.test(n))s=o&&o.e<9?(r<.62?PALM:BAN):r<.6?CAM:GUM;else if(/敦化/.test(n))s=CAM;else{const h=[...n].reduce((a,ch)=>Math.imul(a,31)+ch.charCodeAt(0)|0,7),m=MIX[(rnd(n?h:Math.floor(x/70)*97+Math.floor(z/70))*MIX.length)|0];s=m[r<.75?0:1]}}
  const[h1,d1]=DEF[s];H=H||h1*(.82+.36*r2);D=D||d1*(.8+.4*r3);const h=Math.max(.32,Math.min(1.75,H/H0[s])),w=Math.max(.34,(s===PALM?lerp(1,h,.45):lerp(h,Math.sqrt(D/d1),.45))*(sp?.[2]??1)*(.9+.2*r));
  const v=.92+.16*r2;let col=rgb(sp?sp[1]:'#ffffff').map(q=>q*v);if((sp?sp[3]:s===GUM)&&r3>.62)col=[col[0]*(1.12+r*.3),col[1]*(.98-r*.08),col[2]*.82];else col[0]*=.96+.08*r3;
  const t={x,z,s,a:r*6.283,h,w,r,col,iv:Math.max(.55,Math.min(2.4,D/200/(R0[s]*w)))*(s===KOE&&m[3]!==9?-1:1),px:x,pz:z,ra:e?.a||0};
  if(e&&e.e<10&&e.r.cl>1){if(o&&o.e<7&&o.e+e.e<9){t.med=Math.max(.5,(o.e+e.e)/2-.2);const m=(o.e-e.e)/2;t.px+=e.nx*m;t.pz+=e.nz*m;}else{t.pit=1;t.gd=r3<.55}}
  out.push(t)}
 c.store.trees=out;L.on.add(c);L.dirty=true}
const SOIL=rgb('#5b4a38'),EDGE=rgb('#b5afa3'),GRS=rgb('#5f7440');
// 樹穴與分隔島草帶
export function detail(ctx,c,out){const G=out.ground;for(const t of c.store.trees)if(t.med){if(medOk(t))G.rect(t.px,t.pz,t.ra,6.4,t.med*2,GRS,1)}else if(t.pit){G.rect(t.px,t.pz,t.ra,1.62,1.36,EDGE,6);G.rect(t.px,t.pz,t.ra,1.38,1.12,SOIL,1)}}
export function unbase(ctx,c){L.on.delete(c);c.tm=null;L.dirty=true}
