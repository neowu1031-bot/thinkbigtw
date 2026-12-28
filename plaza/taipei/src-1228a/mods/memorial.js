// 外牆模組的附屬檔：中正紀念堂主體（只有建築外觀；不放文字、旗幟、人像、徽章）。由 facades.js 呼叫，自己不是模組。
// 有來源：平面、方位、屋簷八角尖點、階梯起訖＝OpenStreetMap（1052759754–1052759769、1053396954–960）；總高 70、基座 14.5、大廳頂 38.5、上層屋頂高 15＝OSM；
//   坐東面西、白牆、藍色八角攢尖頂、正面花崗石 84 階＋大廳前 5 階、正門高 16＝維基百科中文版「中正紀念堂」
// 推測：下層基座高、平台位置與寬度、兩層屋簷之間的高度、屋面曲線、門洞寬、另外三面的淺拱、欄杆與瓦壟尺寸
import {rgb} from '../core/geo.js';
export const IDS=new Set([1052759756,...Array.from({length:11},(_,i)=>1052759759+i)]),KEY=1052759759;
const CX=-4304.7,CZ=-103.9,A=(28.2-180)*Math.PI/180,CA=Math.cos(A),SA=Math.sin(A); // u＝正面（西北西），v＝正面的左右
const W=(u,v)=>[CX+u*CA-v*SA,CZ+u*SA+v*CA],W3=(u,y,v)=>{const p=W(u,v);return[p[0],y,p[1]]},N3=(u,y,v)=>{const l=Math.hypot(u,y,v)||1;return[(u*CA-v*SA)/l,y/l,(u*SA+v*CA)/l]};
// 基座與階梯外框（外擴 m 公尺）：這裡面不種灌木
export const inside=(x,z,m=0)=>{const a=x-CX,b=z-CZ,u=a*CA+b*SA,v=-a*SA+b*CA;return Math.abs(u)<62+m&&Math.abs(v)<62+m||u>0&&u<85.4+m&&Math.abs(v)<20+m||Math.abs(u)<4.25+m&&Math.abs(v)<84+m};
const WALL=rgb('#f3f1ec'),STONE=rgb('#e4e1d9'),SHADE=rgb('#c9c6be'),FLOOR=rgb('#cfcac0'),TILE=rgb('#28529a'),RIB=rgb('#3a70bf'),RIDGE=rgb('#1c4488'),SOF=rgb('#dfe3e6'),DOOR=rgb('#4a3a2a'),DOOR2=rgb('#7a6040'),GOLD=rgb('#d9ac45'),HEDGE=rgb('#4d7a3f'),WIN=rgb('#8d9aa3');
const Y1=4.8,Y2=14.5,Y3=15.4,BT=38,R1=62,R2=50,HW=20,SW=4.25,ST=40,END=85.4,SEND=84;
const T8=Math.tan(Math.PI/8);
// 四邊形：角點以 (u,y,v) 給；法線自動算，並讓繞行方向與 out（概略朝外方向）一致
const face=(g,a,b,c,d,out,col,l=9)=>{const e=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],f=[d[0]-a[0],d[1]-a[1],d[2]-a[2]],f2=Math.hypot(...f)<1e-6?[c[0]-a[0],c[1]-a[1],c[2]-a[2]]:f;let n=[e[1]*f2[2]-e[2]*f2[1],e[2]*f2[0]-e[0]*f2[2],e[0]*f2[1]-e[1]*f2[0]];if(n[0]*out[0]+n[1]*out[1]+n[2]*out[2]<0){n=n.map(v=>-v);[b,d]=[d,b]}g.quad(W3(...a),W3(...b),W3(...c),W3(...d),N3(...n),[0,0,1,1],col,l)};
const ccw=r=>r.reduce((s,p,i)=>{const q=r[(i+1)%r.length];return s+p[0]*q[1]-q[0]*p[1]},0)>0?r:[...r].reverse();
const prism=(g,r,y0,y1,col,top=col)=>{r=ccw(r);r.forEach((p,i)=>g.wall(W(...p),W(...r[(i+1)%r.length]),y0,y1,0,1,0,1,col,9,0));if(top)g.poly([r.map(p=>W(...p))],y1,top,9,0)};
const box=(g,u,v,y,du,h,dv,col,a=0)=>{const p=W(u,v);g.box(p[0],y,p[1],du,h,dv,A+a,col,9,0)};
// 階梯剖面：d＝離起點（地面端）的水平距離。4 段各 21 階，中間 3 個平台（平台位置為推測）
const prof=(len)=>{const L=4.4,t=(len-3*L)/84,o=[[0,0]];let d=0,y=0;for(let k=0;k<4;k++){d+=21*t;y+=Y2/4;o.push([d,y]);if(k<3){d+=L;o.push([d,y])}}return{o,t,L}};
// 一座階梯。dir＝0 正面(+u)、1 左(+v)、3 右(-v)；從 far 往內到 ST
const at=(dir,d,s,far)=>{const r=far-d;return dir===0?[r,s]:dir===1?[s,r]:[s,-r]};
const flights=[[0,END,8.4,18.8],[0,END,-18.8,-8.4],[1,SEND,-3.6,3.6],[3,SEND,-3.6,3.6]];
const slope=(g,dir,far,s0,s1,dy,col)=>{const{o}=prof(far-ST);for(let i=1;i<o.length;i++){const[a,b]=[o[i-1],o[i]],P=(e,s)=>{const q=at(dir,e[0],s,far);return[q[0],e[1]+dy,q[1]]};face(g,P(a,s0),P(b,s0),P(b,s1),P(a,s1),[0,1,0],col)}};
// 階梯兩側的實心欄牆（跟著坡走）
const string=(g,dir,far,s,w,hh,col)=>{const{o}=prof(far-ST);for(let i=1;i<o.length;i++){const a=o[i-1],b=o[i],P=(e,s,y)=>{const q=at(dir,e[0],s,far);return[q[0],y,q[1]]};for(const e of[-1,1]){const k=s+e*w/2,out=dir===0?[0,0,e]:[e,0,0];face(g,P(a,k,0),P(b,k,0),P(b,k,b[1]+hh),P(a,k,a[1]+hh),out,col)}face(g,P(a,s-w/2,a[1]+hh),P(b,s-w/2,b[1]+hh),P(b,s+w/2,b[1]+hh),P(a,s+w/2,a[1]+hh),[0,1,0],col)}
 const q=at(dir,0,s,far),n=dir===0?[1,0,0]:[0,0,dir===1?1:-1],c=dir===0?[[q[0],0,s-w/2],[q[0],0,s+w/2]]:[[s-w/2,0,q[1]],[s+w/2,0,q[1]]];face(g,c[0],c[1],[c[1][0],hh,c[1][2]],[c[0][0],hh,c[0][2]],n,col)};
const strings=[[0,END,7.9],[0,END,-7.9],[0,END,19.4],[0,END,-19.4],[1,SEND,3.9],[1,SEND,-3.9],[3,SEND,3.9],[3,SEND,-3.9]];
// 八角屋面：t 0 簷口→1 頂端；s −1..1 為一面的左右；尖角外伸並上翹
const roof=(a,flare,lift,y0,h,rin)=>(k,t,s)=>{const r=a*(1-t*(1-rin)),q=Math.pow(Math.abs(s),4)*(1-t)**3,m=1+flare*q,x=r*m,z=r*T8*s*m,c=Math.cos(k*Math.PI/4),n=Math.sin(k*Math.PI/4);return[x*c-z*n,y0+h*(.42*t+.58*t**2.3)+lift*q,x*n+z*c]};
const UP=roof(22.2,.105,1.7,52,15,.045),LO=roof(24.6,.094,1.6,38.6,8.6,.7),NS=4,SN=[-1,-.68,0,.68,1];
// 瓦壟要貼著面走：照遠版屋面的折點內插
const flat=(F,nt)=>(k,t0,s)=>{const j=Math.min(nt-1,Math.floor(t0*nt+1e-6)),w=t0*nt-j,p=flatS(F,k,j/nt,s),q=flatS(F,k,(j+1)/nt,s);return p.map((v,i)=>v+(q[i]-v)*w)},flatS=(F,k,t,s)=>{let i=0;while(i<NS-1&&s>SN[i+1])i++;const f=(s-SN[i])/(SN[i+1]-SN[i]),a=F(k,t,SN[i]),b=F(k,t,SN[i+1]);return a.map((v,j)=>v+(b[j]-v)*f)};
const skin=(g,F,nt,col,edge,ri)=>{for(let k=0;k<8;k++){const b=g.p.length/3,c=Math.cos(k*Math.PI/4),n=Math.sin(k*Math.PI/4);for(let j=0;j<=nt;j++)for(let i=0;i<=NS;i++){const t=j/nt,s=SN[i],e=.02,p=F(k,t,s),p1=F(k,Math.min(1,t+e),s),p0=F(k,Math.max(0,t-e),s),q1=F(k,t,Math.min(1,s+e)),q0=F(k,t,Math.max(-1,s-e)),U=p1.map((v,i)=>v-p0[i]),V=q1.map((v,i)=>v-q0[i]);let m=[U[1]*V[2]-U[2]*V[1],U[2]*V[0]-U[0]*V[2],U[0]*V[1]-U[1]*V[0]];if(m[1]<0)m=m.map(v=>-v);g.v(...W3(...p),...N3(...m),s*8,t*8,col,9,0)}
  const w=NS+1;for(let j=0;j<nt;j++)for(let i=0;i<NS;i++){const q=b+j*w+i;g.i.push(q,q+w,q+1,q+1,q+w,q+w+1)}
  // 簷口立面與簷底
  for(let i=0;i<NS;i++){const p=F(k,0,SN[i]),q=F(k,0,SN[i+1]),d=v=>[v[0],v[1]-edge,v[2]],inn=(s)=>{const z=ri*T8*s;return[ri*c-z*n,p[1]*0+F(k,0,0)[1]-edge-.5,ri*n+z*c]};face(g,p,q,d(q),d(p),[c,0,n],RIDGE);face(g,d(p),d(q),inn(SN[i+1]),inn(SN[i]),[0,-1,0],SOF)}}};
const oct=r=>Array.from({length:8},(_,i)=>{const a=Math.PI/8+i*Math.PI/4;return[r/Math.cos(Math.PI/8)*Math.cos(a),r/Math.cos(Math.PI/8)*Math.sin(a)]});
// 拱門牆：在 k 面（0 正面）u＝f 的牆上開寬 2w、起拱 ys、深 dep 的拱
const rot=(k,u,v)=>k===0?[u,v]:k===1?[-v,u]:k===2?[-u,-v]:[v,-u];
const arch=(g,k,f,hw,w,y0,y1,dep,ys,fill)=>{const P=(u,y,v)=>{const q=rot(k,u,v);return[q[0],y,q[1]]},o=rot(k,1,0),out=[o[0],0,o[1]],M=k?6:8,pt=[];for(let i=0;i<=M;i++){const a=Math.PI*(1-i/M);pt.push([Math.cos(a)*w,ys+Math.sin(a)*w])}
 for(const e of[-1,1]){face(g,P(f,y0,e*w),P(f,y0,e*hw),P(f,y1,e*hw),P(f,y1,e*w),out,WALL);face(g,P(f,y0,e*w),P(f-dep,y0,e*w),P(f-dep,ys,e*w),P(f,ys,e*w),[rot(k,0,-e)[0],0,rot(k,0,-e)[1]],SHADE)}
 for(let i=0;i<M;i++){const[a,b]=[pt[i],pt[i+1]],m=(a[0]+b[0])/2;face(g,P(f,a[1],a[0]),P(f,b[1],b[0]),P(f,y1,b[0]),P(f,y1,a[0]),out,WALL);const io=rot(k,0,-m);face(g,P(f,a[1],a[0]),P(f,b[1],b[0]),P(f-dep,b[1],b[0]),P(f-dep,a[1],a[0]),[io[0],ys-(a[1]+b[1])/2,io[1]],SHADE);face(g,P(f-dep,y0,a[0]),P(f-dep,y0,b[0]),P(f-dep,b[1],b[0]),P(f-dep,a[1],a[0]),out,fill)}};
const notch=(R,edge)=>[[R,-R],[R,-HW],[edge,-HW],[edge,HW],[R,HW],[R,R],[SW,R],[SW,edge],[-SW,edge],[-SW,R],[-R,R],[-R,-R],[-SW,-R],[-SW,-edge],[SW,-edge],[SW,-R]];
const HALL=[[24.4,12.2],[24.4,24.4],[12.2,24.4],[12.2,21],[-12.2,21],[-12.2,24.4],[-24.4,24.4],[-24.4,12.2],[-21,12.2],[-21,-12.2],[-24.4,-12.2],[-24.4,-24.4],[-12.2,-24.4],[-12.2,-21],[12.2,-21],[12.2,-24.4],[24.4,-24.4],[24.4,-12.2],[21,-12.2],[21,12.2]];
// 欄杆走線（兩層平台邊緣）：[高, 折線]
const rails=[Y1,R1,Y2,R2].reduce((L,_,i,a)=>{if(i%2)return L;const y=a[i],r=a[i+1]-.4,h=HW+.4,s=SW+.4;for(const l of[[[r,h],[r,r],[s,r]],[[-s,r],[-r,r],[-r,-r],[-s,-r]],[[s,-r],[r,-r],[r,-h]]])L.push([y,l]);return L},[]).concat([[Y2,[[ST+.4,HW+.4],[R2-.4,HW+.4]]],[Y2,[[ST+.4,-HW-.4],[R2-.4,-HW-.4]]],...[[1,1],[1,-1],[-1,1],[-1,-1]].map(([a,b])=>[Y2,[[a*(SW+.4),b*(ST+.4)],[a*(SW+.4),b*(R2-.4)]]])]);
const seg=(l,f)=>{for(let i=1;i<l.length;i++){const[a,b]=[l[i-1],l[i]],L=Math.hypot(b[0]-a[0],b[1]-a[1]);f(a,b,L,Math.atan2(b[1]-a[1],b[0]-a[0]))}};
// 遠版：全部大面（2 千面以內）
export function*far(g,walls,tag){
 prism(g,notch(R1,R2-.5),0,Y1,STONE,FLOOR);prism(g,notch(R2,ST),0,Y2,STONE,FLOOR);prism(g,[[29,-29],[29,29],[-29,29],[-29,-29]],Y2,Y3,STONE,FLOOR);
 for(const[d,f,a,b]of flights)slope(g,d,f,a,b,-.2,STONE);for(const[d,f,s]of strings)string(g,d,f,s,.9,1,WALL);
 // 兩道階梯之間：中央素面石坡、兩側綠籬（原本的浮雕圖案不做）
 slope(g,0,END,-3.4,3.4,.25,STONE);slope(g,0,END,3.4,7.5,.1,HEDGE);slope(g,0,END,-7.5,-3.4,.1,HEDGE);
 for(const[y,l]of rails)seg(l,(a,b,L,t)=>box(g,(a[0]+b[0])/2,(a[1]+b[1])/2,y,L,.95,.35,WALL,t));
 yield;
 // 大廳：四個角墩＋四面內凹；正面是大門，另外三面淺拱
 const H=ccw(HALL);H.forEach((p,i)=>{const q=H[(i+1)%H.length];if(Math.abs(Math.abs(p[0])-21)<.1&&Math.abs(p[0]-q[0])<.1||Math.abs(Math.abs(p[1])-21)<.1&&Math.abs(p[1]-q[1])<.1)return;g.wall(W(...p),W(...q),Y3,BT,0,1,0,1,WALL,9,0)});g.poly([H.map(p=>W(...p))],BT,FLOOR,9,0);
 for(let k=0;k<4;k++){k?arch(g,k,21,12.2,3.6,Y3,BT,1,Y3+12.6,WIN):arch(g,0,21,12.2,5,Y3,BT,3,Y3+12.5,DOOR);const a=k*Math.PI/2,p=rot(k,22.9,0);box(g,p[0],p[1],BT-3.6,3,3.6,24.4,WALL,a)}
 for(const a of[-1,1])for(const b of[-1,1])box(g,a*18.4,b*18.4,BT-1.1,12.9,1.3,12.9,WALL);
 yield;prism(g,oct(17.6),BT,52.2,WALL,null);skin(g,LO,2,TILE,.7,20.5);skin(g,UP,6,TILE,.7,17.6);
 for(const[y,h,r]of[[66.7,.8,1.5],[67.5,1.5,1],[69,1,.4]])prism(g,oct(r),y,y+h,GOLD);
 // 碰撞：基座與階梯外緣（地面騎車、走路到此為止）
 const r=ccw([[R1,-R1],[R1,-HW],[END,-HW],[END,HW],[R1,HW],[R1,R1],[SW,R1],[SW,SEND],[-SW,SEND],[-SW,R1],[-R1,R1],[-R1,-R1],[-SW,-R1],[-SW,-SEND],[SW,-SEND],[SW,-R1]]);r.forEach((p,i)=>walls.add(W(...p),W(...r[(i+1)%r.length]),tag))}
// 近版加上去的細節；few＝手機只加階梯
export function*near(g,few){
 for(const[dir,f,a,b]of flights){const{t,L}=prof(f-ST);let d=0;for(let i=0;i<84;i++){if(i&&i%21===0){if(!few)yield;const y=i*Y2/84,q=(e,s)=>{const p=at(dir,e,s,f);return[p[0],y,p[1]]};face(g,q(d,a),q(d+L,a),q(d+L,b),q(d,b),[0,1,0],STONE);d+=L}const y=i*Y2/84,y1=(i+1)*Y2/84,P=(e,s,y)=>{const p=at(dir,e,s,f);return[p[0],y,p[1]]},o=dir===0?[1,0,0]:[0,0,dir===1?1:-1];face(g,P(d,a,y),P(d,b,y),P(d,b,y1),P(d,a,y1),o,i%2?SHADE:STONE);face(g,P(d,a,y1),P(d,b,y1),P(d+t,b,y1),P(d+t,a,y1),[0,1,0],WALL);d+=t}}
 for(let i=0;i<5;i++)box(g,29+(5-i)*.19,0,Y2+i*.18,(5-i)*.38,.18,20,WALL);if(few)return;yield;
 // 欄杆柱
 const post=(u,v,y)=>{box(g,u,v,y,.55,1.35,.55,WALL)};for(const[y,l]of rails)seg(l,(a,b,L)=>{const n=Math.max(1,Math.round(L/3.1));for(let i=0;i<=n;i++)post(a[0]+(b[0]-a[0])*i/n,a[1]+(b[1]-a[1])*i/n,y)});
 for(const[dir,f,s]of strings){const{o}=prof(f-ST);for(let i=0;i<o.length;i++){const p=at(dir,Math.min(f-ST-.4,Math.max(.4,o[i][0])),s,f);box(g,p[0],p[1],o[i][1]+.6,1.1,1.1,1.1,WALL)}}yield;
 // 瓦壟、戧脊
 const strip=(F,k,pts,w,h,col)=>{const c=Math.cos(k*Math.PI/4),n=Math.sin(k*Math.PI/4);for(let i=1;i<pts.length;i++){const a=pts[i-1],b=pts[i];for(const e of[-1,1]){const o=(p,m)=>[p[0]-n*w*m,p[1],p[2]+c*w*m],t=p=>[p[0],p[1]+h,p[2]];face(g,o(a,e),o(b,e),t(b),t(a),[-n*e,.6,c*e],col)}}};
 for(const[F,a,rin,num,nt]of[[flat(UP,6),22.2,.045,11,6],[flat(LO,2),24.6,.7,11,2]]){for(let k=0;k<8;k++){for(let j=-num;j<=num;j++){const x=j/(num+.6),tm=Math.min(.97,(1-Math.abs(x))/(1-rin)),m=Math.max(1,Math.ceil(nt*tm-1e-3)),P=[];for(let i=0;i<=m;i++){const t=Math.min(tm,i/nt),r=1-t*(1-rin);P.push(F(k,t,Math.max(-1,Math.min(1,x/r))))}strip(F,k,P,.26,.34,RIB)}
   const R=[];for(let i=0;i<=6;i++)R.push(F(k,i/6,1));strip(F,k+.5,R,.55,1,RIDGE);yield}}
 // 簷下出挑的小木塊狀石構件（示意）
 for(const[r,y,n]of[[20.6,36.9,9],[18.2,50.2,8]])for(let k=0;k<8;k++)for(let i=0;i<n;i++){const s=((i+.5)/n*2-1)*r*T8,a=k*Math.PI/4;box(g,r*Math.cos(a)-s*Math.sin(a),r*Math.sin(a)+s*Math.cos(a),y,1.5,1.1,.6,SOF,a)}
 yield;
 // 大門門扇格線、三面窗格
 for(let i=-2;i<=2;i++)box(g,18.1,i*2.2,Y3,.25,i?14.6:16,i?.22:.5,DOOR2);for(let j=1;j<=6;j++)box(g,18.1,0,Y3+j*2.5,.2,.22,j>5?8.6:10,DOOR2);
 for(let k=1;k<4;k++){for(let i=-1;i<=1;i++){const p=rot(k,20.1,i*1.8);box(g,p[0],p[1],Y3,.2,i?15.6:16.2,.24,WALL,k*Math.PI/2)}for(let j=1;j<=5;j++){const p=rot(k,20.1,0);box(g,p[0],p[1],Y3+j*2.5,.2,.22,7,WALL,k*Math.PI/2)}}}
