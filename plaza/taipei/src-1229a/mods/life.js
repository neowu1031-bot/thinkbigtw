// 模組：行人車流（示意，不是即時路況）。車、計程車、公車、機車、行人與號誌燈面。
// 行人：一個模型帶全部配件，逐人開關（遮罩），走路動作在頂點著色器算；近處細、遠處粗，共兩次繪製。
import * as T from 'three';import {Geo,rnd,rgb,put,tube,ball,V,setBall,dec} from '../core/geo.js';import {M} from '../core/materials.js';import {fx,U} from '../core/fx.js';import {scooterGeo} from './street.js';import * as WR from './wear.js';import {CITY} from './city.js';import {person,skin,hz,pipe,strip,DET} from './body.js';
// 接地陰影：貼地一片，中間深、往外淡到沒有（ast.x＝13，ast.y＝濃度；由車的材質畫成半透明黑）
const contact=(g,cx,a,b,lt,k=.80)=>{const n=lt?10:18,R=[[.0,k],[.62,k],[.90,k*.52],[1.10,k*.17],[1.32,0]],i0=g.p.length/3;g.v(cx,.022,0,0,1,0,0,0,[0,0,0],13,k);for(let j=1;j<R.length;j++)for(let i=0;i<n;i++){const t=i/n*6.2832,c=Math.cos(t),q=Math.sin(t),m=Math.pow(Math.abs(c)**3.6+Math.abs(q)**3.6,-1/3.6),e=(R[j][0]-1)*b;g.v(cx+c*m*(a+e),.022,q*m*(b+e),0,1,0,0,0,[0,0,0],13,R[j][1])}for(let i=0;i<n;i++){const d=(i+1)%n;g.i.push(i0,i0+1+d,i0+1+i);for(let j=0;j<R.length-2;j++){const p=i0+1+j*n+i,q=i0+1+j*n+d;g.i.push(p,q,p+n,q,q+n,p+n)}}};
export const id='life';const c=new T.Color(),BK=[.03,.03,.035],PT=rgb('#39414c'),W1=[1,1,1];
const MT_=[.55,.57,.58];
function carGeo(kind,lt){const g=new Geo(),W=[1,1,1],K=[.02,.024,.03];
 // 車身：沿車長的一串圓角截面；下緣是深色護板。造型自己畫，不照任何車款
 const el=(x,y,z,a,h,w,col,l=9,q=0,n=[8,5])=>{setBall(...n);ball(g,V(x,y,z),1,col,[a,h,w],l,q)},LO=[.055,.06,.065],n=lt?10:18;
 skin(g,[[-2.20,.47,.86,.71],[-2.14,.35,.97,.83],[-1.95,.27,1.03,.885],[-1.5,.22,1.045,.905],[-.6,.20,1.005,.910],[.6,.20,.985,.910],[1.15,.20,.960,.905],[1.7,.23,.905,.890],[2.02,.29,.845,.855],[2.15,.37,.775,.79],[2.205,.46,.70,.68]].filter((_,i)=>!lt||i%2===0||i===9).map(([x,a,b,w])=>({p:[x,(a+b)/2,0],u:[0,(b-a)/2,0],v:[0,0,w]})),n,{col:W,l:11,e:3.9,fold:(k,a)=>[1,Math.cos(a)<-.62?LO:1]});
 // 車艙：玻璃一圈、車頂另一片，柱子貼著玻璃走
 const cab=[[.93,-.33,1.43,.805],[1.10,-.36,1.215,.768],[1.27,-.395,.985,.706],[1.385,-.42,.815,.648]],sq=(k,a,o=1)=>{const[y,x,A,B]=cab[k],c=Math.cos(a),q=Math.sin(a),m=Math.pow(Math.abs(c)**4.4+Math.abs(q)**4.4,-1/4.4)*o;return[x+A*c*m,y,B*q*m]};
 skin(g,hz((lt?[cab[0],cab[3]]:cab).map(([y,x,a,b])=>[y,x,0,a,b])),n,{col:K,l:11,e:4.4,cap:0});skin(g,hz([[1.362,-.417,0,.852,.672],[1.392,-.42,0,.822,.656],[1.432,-.425,0,.70,.575],[1.458,-.43,0,.43,.36],[1.466,-.43,0,.12,.10]].filter((_,i)=>!lt||i!==1&&i!==4)),n,{col:W,l:11,e:4.0});
 for(const s of[1,-1]){for(const[a,r,c]of[[.60,.032,W],[1.62,.026,LO],[2.52,.040,W]])pipe(g,(lt?[0,3]:[0,1,3]).map(k=>sq(k,a*s,1.004)),r,lt?3:4,{col:c,l:11,cap:0});if(!lt)pipe(g,[.62,.95,1.6,2.2,2.5].map(a=>{const p=sq(0,a*s,1.02);return[p[0],p[1]+.075,p[2]]}),.012,3,{col:MT_,l:12,cap:0});
  // 車門縫、把手、後照鏡、前後燈、霧燈
  if(!lt)for(const x of[-1.02,-.40,.82])g.box(x,.36,.906*s,.012,.60,.006,0,LO);if(!lt)for(const x of[-.86,-.18])g.box(x,.845,.912*s,.17,.026,.022,0,MT_,12);el(.86,1.05,.95*s,.085,.066,.10,W,11,0,lt?[5,3]:[7,4]);if(!lt)pipe(g,[[.90,.97,.84*s],[.88,1.0,.90*s]],.018,4,{col:LO});
  el(2.075,.715,.610*s,.115,.066,.190,LO,11,0,lt?[5,3]:[8,5]);el(2.108,.720,.615*s,.115,.056,.165,[.94,.90,.80],10,3.0,lt?[5,3]:[8,5]);g.box(2.170,.520,.60*s,.05,.022,.14,0,[.94,.90,.80],10,1.6);el(-2.105,.835,.655*s,.085,.062,.185,[.90,.03,.02],10,1.6,lt?[5,3]:[8,5])}
 skin(g,[[2.13,.085,.50],[2.222,.070,.46],[2.226,.055,.44]].map(([x,h,w])=>({p:[x,.42,0],u:[0,h,0],v:[0,0,w]})),lt?6:12,{col:LO,e:4,cap:2});skin(g,[[2.14,.045,.42],[2.224,.036,.40]].map(([x,h,w])=>({p:[x,.655,0],u:[0,h,0],v:[0,0,w]})),lt?6:12,{col:LO,e:4,l:11,cap:2});skin(g,[[-2.12,.10,.62],[-2.215,.08,.58]].map(([x,h,w])=>({p:[x,.42,0],u:[0,h,0],v:[0,0,w]})),lt?6:12,{col:LO,e:4,cap:2});if(!lt)g.box(2.226,.652,0,.012,.010,.74,0,MT_,12);for(const x of[2.235,-2.225])g.box(x,x>0?.375:.60,0,.012,.10,.30,0,[.80,.80,.78]);
 // 輪子：胎、圓輪圈、五根輻條、輪拱
 for(const x of[-1.36,1.36])for(const s of[1,-1]){const R=(z,r)=>({p:[x,.325,z*s],u:[r,0,0],v:[0,r,0]}),N=lt?7:12;if(!lt)skin(g,[R(.70,.395),R(.912,.395)],N,{col:LO,cap:0,/* 輪拱內襯只到車底，不垂到地上 */at:(k,a)=>[x+Math.cos(a)*.395,Math.max(.21,.325+Math.sin(a)*.395),(k?.912:.70)*s]});{const b=g.v(x,.325,.9125*s,0,0,s,0,0,[.02,.022,.025]);for(let i=0;i<=N;i++){const a=i/N*6.2832;g.v(x+Math.cos(a)*.395,Math.max(.21,.325+Math.sin(a)*.395),.9125*s,0,0,s,0,0,[.02,.022,.025]);if(i)s>0?g.i.push(b,b+i,b+i+1):g.i.push(b,b+i+1,b+i)}}
  skin(g,lt?[R(.72,.325),R(.924,.32),R(.924,.222)]:[R(.70,.325),R(.912,.325),R(.930,.305),R(.930,.222)],N,{col:BK,cap:0});skin(g,[R(.930,.222),R(.916,.205)],N,{col:MT_,l:12,cap:2});if(!lt)for(let i=0;i<5;i++){const a=i*1.2566+.3,c=Math.cos(a),q=Math.sin(a),P=(t,w,z)=>[x+c*t-q*w,.325+q*t+c*w,z*s],Q=[P(.085,-.026,.920),P(.194,-.066,.920),P(.194,.066,.920),P(.085,.026,.920)];s>0?g.quad(...Q,[0,0,1],[0,0,1,1],[.07,.075,.08]):g.quad(...Q.reverse(),[0,0,-1],[0,0,1,1],[.07,.075,.08])}}
 contact(g,0,2.2,.90,lt);if(kind==='taxi'){skin(g,hz([[1.455,-.42,0,.10,.27],[1.50,-.42,0,.10,.27],[1.575,-.42,0,.075,.23],[1.585,-.42,0,.05,.19]]),12,{col:[.94,.72,.28],l:10,r:1.5,e:3})}setBall(14,10);return g.build()}
// 市區低地板公車：車身是一圈圓角牆面，所有窗、門、燈都貼在同一個曲面上（s＝沿車身一圈的距離，車頭正中是 0，往右側為正）
// lv：0 近處 1 手機 2 遠處。造型自己畫、素色、路線牌留空白，不照任何車款或客運
const BS=(()=>{const H=1.25,X=5.42,r=.18,F=H-r,A=r*Math.PI/2,SD=2*(X-r),E=2*F+2*A+SD,RY=2.80,RR=.20;
 const pos=(s,y,o=0)=>{if(s>E)s-=2*E;if(s<-E)s+=2*E;const q=s<0?-1:1,u=Math.abs(s);let x,z,nx,nz;if(u<=F){x=X;z=u;nx=1;nz=0}else if(u<F+A){const t=(u-F)/r;nx=Math.cos(t);nz=Math.sin(t);x=X-r+r*nx;z=F+r*nz}else if(u<=F+A+SD){x=X-r-(u-F-A);z=H;nx=0;nz=1}else if(u<F+2*A+SD){const t=(u-F-A-SD)/r;nx=-Math.sin(t);nz=Math.cos(t);x=-X+r+r*nx;z=F+r*nz}else{x=-X;z=E-u;nx=-1;nz=0}
  let i=.022*Math.max(0,Math.min(1,(y-1.1)/1.7)),ny=0;if(y>RY){const t=Math.asin(Math.min(1,(y-RY)/RR));i+=RR*(1-Math.cos(t));ny=Math.sin(t)}const c=1-ny*.999,h=Math.sqrt(Math.max(0,1-ny*ny));x+=nx*(o*h-i);z+=nz*(o*h-i);if(nx>0){const f=Math.max(0,Math.min(1,(y-1.0)/1.8));x+=.09*(1-(z/H)**2)-.13*nx*f*f}return[x,y+ny*o,z*q,nx*h,ny,nz*h*q]};
 return{H,X,r,F,A,SD,E,RY,RR,pos}})();
function busGeo(lv){const g=new Geo(),W=[1,1,1],hi=lv===0,far=lv===2,{H,X,r,F,A,SD,E,RY,RR,pos}=BS,LO=[.05,.055,.06],BD=[.022,.026,.031],PI=Math.PI,mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
 const sx=x=>F+A+(X-r-x); // 側面某個 x 的 s
 // 一片：ss×ys 的格子；c 顏色（可逐點）
 const sheet=(ss,ys,o,c,l=9,q=0)=>{const n=ss.length,b=g.p.length/3;for(const y of ys)for(const s of ss){const Y=typeof y==='function'?y(s):y,p=pos(s,Y,o);g.v(...p,0,0,typeof c==='function'?c(s,Y):c,l,q)}for(let j=0;j<ys.length-1;j++)for(let i=0;i<n-1;i++){const a=b+j*n+i,d=a+1,e=a+n,f=e+1;g.i.push(d,a,e,d,e,f)}};
 // 切角的面：[s,y] 逆時針
 const fan=(P,o,c,l=9,q=0)=>{const b=g.p.length/3;for(const[s,y]of P){const p=pos(s,y,o);g.v(...p,0,0,typeof c==='function'?c(s,y):c,l,q)}for(let i=1;i<P.length-1;i++)g.i.push(b,b+i+1,b+i)};
 const pane=(s0,s1,y0,y1,o,c,l,q,k=.05)=>far?sheet([s0,s1],[y0,y1],o,c,l,q):fan([[s0+k,y0],[s1-k,y0],[s1,y0+k],[s1,y1-k],[s1-k,y1],[s0+k,y1],[s0,y1-k],[s0,y0+k]],o,c,l,q);
 const oval=(s0,y0,a,h,o,c,l,q,n=hi?12:lv===1?7:5)=>fan(Array.from({length:n},(_,i)=>[s0+Math.cos(i/n*2*PI)*a,y0+Math.sin(i/n*2*PI)*h]),o,c,l,q);
 const glass=(s,y)=>mix([.050,.062,.070],[.17,.205,.225],Math.max(0,Math.min(1,(y-1.15)/1.35)));
 // 輪拱：側面下緣沿著拱線走
 const AX=[2.72,-3.05],AR=.62,AH=.80,na=hi?9:lv===1?5:0,arch=x=>{let y=.30;for(const c of AX){const d=(x-c)/AR;if(!far&&Math.abs(d)<1)y=Math.max(y,.30+AH*Math.sqrt(1-d*d))}return y};
 const half=[0,...(far?[]:[F*.55]),F];const ca=far?1:hi?4:2;for(let i=1;i<=ca;i++)half.push(F+A*i/ca);if(!far)for(const c of AX)for(let i=0;i<=na;i++)half.push(sx(c+AR*Math.cos(PI*i/na)));half.push(F+A+SD);for(let i=1;i<=ca;i++)half.push(F+A+SD+A*i/ca);half.push(E);
 const ring=[...half.slice(1).reverse().map(v=>-v),...half],xs=s=>{const u=Math.abs(s);return u<F+A||u>F+A+SD?99:X-r-(u-F-A)},bot=s=>arch(xs(s));
 if(!far)sheet(ring,[bot,s=>Math.max(bot(s),.46)],0,LO);sheet(ring,[far?.30:s=>Math.max(bot(s),.46),1.14],0,W,11);
 const ys=far?[1.14,RY,RY+RR]:hi?[1.14,2.0,RY,RY+RR*.5,RY+RR*.87,RY+RR]:[1.14,RY,RY+RR*.7,RY+RR];sheet(ring,ys,0,W,11);
 {const T0=[.72,.73,.72],b=g.v(0,RY+RR+.03,0,0,1,0,0,0,T0),n=ring.length;for(const s of ring){const p=pos(s,RY+RR);g.v(p[0],p[1]-.002,p[2],0,1,0,0,0,T0)}for(let i=0;i<n-1;i++)g.i.push(b,b+1+i,b+2+i)}
 // 底盤、輪拱內側、輪子
 g.quad([-5.3,.30,1.2],[5.3,.30,1.2],[5.3,.30,-1.2],[-5.3,.30,-1.2],[0,-1,0],[0,0,1,1],BD);if(!far){const i=g.i.splice(-6);g.i.push(i[0],i[2],i[1],i[3],i[5],i[4])}contact(g,0,5.45,1.25,!hi);
 for(const c of AX)for(const s of[1,-1]){if(far){const b=g.p.length/3;for(let i=0;i<8;i++)g.v(c+Math.cos(i*.785)*.5,.5+Math.sin(i*.785)*.5,1.262*s,0,.1,s,0,0,BK);for(let i=1;i<7;i++)s>0?g.i.push(b,b+i,b+i+1):g.i.push(b,b+i+1,b+i);continue}
  {const b=g.p.length/3;for(let i=0;i<=na;i++){const a=PI*i/na,x=c+AR*Math.cos(a),y=.30+AH*Math.sin(a);g.v(x,y,1.25*s,-Math.cos(a),-Math.sin(a),0,0,0,BD);g.v(x,y,.70*s,-Math.cos(a),-Math.sin(a),0,0,0,[.008,.009,.010])}for(let i=0;i<na;i++){const k=b+i*2;s>0?g.i.push(k,k+1,k+2,k+2,k+1,k+3):g.i.push(k,k+2,k+1,k+2,k+3,k+1)}const q=[[c-AR,.05,.70*s],[c+AR,.05,.70*s],[c+AR,1.1,.70*s],[c-AR,1.1,.70*s]];g.quad(...(s>0?q:q.reverse()),[0,0,s],[0,0,1,1],[.008,.009,.010])}
  if(hi)pipe(g,Array.from({length:na+1},(_,i)=>{const a=PI*i/na;return[c+AR*Math.cos(a),.30+AH*Math.sin(a),1.252*s]}),.022,4,{col:LO,cap:0});
  const N=hi?20:9,R=(z,q)=>({p:[c,.48,z*s],u:[q,0,0],v:[0,q,0]}),rear=c<0;skin(g,hi?[R(.90,.48),R(1.17,.48),R(1.205,.455),R(1.205,.30)]:[R(.92,.48),R(1.20,.48),R(1.20,.30)],N,{col:BK,cap:0});skin(g,rear?[R(1.20,.30),R(1.10,.26),R(1.07,.13),R(1.17,.11)]:[R(1.20,.30),R(1.13,.27),R(1.175,.15),R(1.205,.10)],N,{col:MT_,l:12,cap:2,fold:hi?(k,a)=>[1,k===1&&Math.cos(a*5)>0?.28:1]:null})}
 // 側窗：黑色窗帶、分格玻璃、椅背剪影、車頂暖燈
 const Y0=1.24,Y1=2.46,band=(x0,x1,s)=>s>0?sheet([sx(x0),sx(x1)],[Y0-.07,Y1+.07],.005,BD,11):sheet([-sx(x1),-sx(x0)],[Y0-.07,Y1+.07],.005,BD,11);band(5.05,-5.12,1);band(5.05,-5.12,-1);
 const S2=(x0,x1,s)=>s>0?[sx(x0),sx(x1)]:[-sx(x1),-sx(x0)],win=(x0,x1,s,y0=Y0)=>{const[a,b]=S2(x0,x1,s);pane(a,b,y0,Y1,.011,glass,11,0);if(far)return;sheet([a+.05,b-.05],[Y1-.20,Y1-.05],.015,(q,y)=>y>Y1-.1?[.62,.46,.27]:[.10,.085,.06],10,1.25);const n=x0>3.5?0:Math.max(1,Math.round((x0-x1)/.72));for(let i=0;i<n;i++){const x=a+(b-a)*(i+.5)/n,w=.19,t=Y0+.36;hi?fan([[x-w,Y0+.01],[x+w,Y0+.01],[x+w,t-.07],[x+w-.07,t],[x-w+.07,t],[x-w,t-.07]],.015,[.030,.040,.050]):sheet([x-w,x+w],[Y0+.01,t],.015,[.030,.040,.050])}if(hi)sheet([a+.05,b-.05],[2.12,2.135],.015,[.30,.31,.31])};
 for(const[x0,x1,y]of[[4.98,3.62,1.10],[3.54,2.14],[2.06,.72],[.64,-.70],[-.78,-2.12],[-2.20,-3.54],[-3.62,-5.02]])win(x0,x1,-1,y);for(const[x0,x1]of[[3.62,2.22],[2.14,.86],[-.90,-2.12],[-2.20,-3.54],[-3.62,-5.02]])win(x0,x1,1);
 // 前後門（右側）：兩扇玻璃、門框、扶手、踏板
 for(const[x0,x1]of[[4.96,3.74],[.74,-.78]]){const[a,b]=S2(x0,x1,1),m=(a+b)/2;sheet([a,b],[.34,2.56],.009,BD,11);for(const[p,q]of[[a+.05,m-.025],[m+.025,b-.05]]){pane(p,q,.46,2.46,.015,(s,y)=>mix([.060,.072,.078],[.18,.21,.225],(y-.46)/2),11,0,.07);if(!far){sheet([p+.05,q-.05],[2.24,2.40],.019,(s,y)=>y>2.3?[.62,.46,.27]:[.10,.085,.06],10,1.25);const h=pos(q===b-.05?p+.10:q-.10,1.0,.045);if(hi)pipe(g,[[h[0],.92,h[2]],[h[0],1.62,h[2]]],.013,5,{col:[.62,.46,.10]})}}if(!far)sheet([a,b],[.345,.385],.022,[.60,.47,.10])}
 // 車頭：大擋風玻璃包到兩側、上方路線牌（空白）、雨刷、頭燈、保險桿
 const V0=F+A*(hi?.75:lv===1?.5:1),fs=ring.filter(s=>Math.abs(s)<=V0+1e-6),gs=fs.map(s=>Math.abs(s)>V0-1e-6?Math.sign(s)*(V0-(hi?.045:.07)):s);sheet(fs,far?[1.02,2.36]:[1.02,1.14,hi?2.0:1.7,2.36],.020,BD,11);sheet(gs,far?[1.08,2.30]:[1.08,1.14,hi?2.0:1.7,2.30],.034,(s,y)=>mix([.045,.055,.062],[.20,.24,.26],Math.max(0,(y-1.08)/1.22)),11);
 sheet(far?[-1.0,0,1.0]:[-1.02,-F*.55,0,F*.55,1.02],[2.42,2.76],.020,BD,11);sheet(far?[-.8,0,.8]:[-.86,-F*.55,0,F*.55,.86],[2.47,2.71],.028,[.90,.55,.20],10,.85);
 if(!far){sheet([-.95,-F*.55,0,.2],[1.08,1.20],.037,[.02,.024,.028]);for(const s of[-.62,.42]){const P=(u,y)=>pos(u,y,.052).slice(0,3);pipe(g,[P(s,1.0),P(s+.30,1.22),P(s+.62,1.42)],.010,3,{col:BK,cap:0})}
  const[a,b]=S2(4.72,3.95,1);sheet([a+.05,b-.05],[2.585,2.73],.012,[.90,.55,.20],10,.7)}
 for(const s of[1,-1]){if(far){sheet([s*.86-.17,s*.86+.17],[.62,.80],.01,[.94,.90,.80],10,3);continue}oval(s*.86,.72,.225,.135,.008,LO,11);oval(s*.93,.725,.105,.100,.014,[.94,.90,.80],10,3);oval(s*.745,.72,.070,.070,.014,[.90,.89,.84],10,1.7);oval(s*(F+A*.75),.72,.075,.055,.014,[.90,.40,.05],10,.9);if(hi)sheet([s*.86-.20,s*.86+.20],[.885,.905],.012,[.92,.92,.88],10,1.8);
  // 後照鏡：兩支往前彎的長臂
  const p=[X-.10,2.62,1.12*s];pipe(g,[p,[X+.17,2.60,1.25*s],[X+.24,2.44,1.33*s]],.020,hi?6:4,{col:LO,cap:0});skin(g,[[2.46,.035,.07],[2.40,.055,.115],[2.10,.055,.115],[2.04,.035,.07]].map(([y,a,b])=>({p:[X+.24,y,1.33*s],u:[a,0,0],v:[0,0,b]})),hi?12:6,{col:LO,l:11,e:3.4})}
 if(!far){sheet([-.52,0,.52],[.60,.76],.008,LO,11);sheet([-.17,.17],[.375,.50],.012,[.78,.78,.76])}
 // 車尾：後窗、引擎百葉、直排尾燈
 if(far){sheet([E-.85,E+.85],[1.60,2.40],.01,[.10,.12,.13],11);for(const s of[1,-1])sheet([E+s*.98-.07,E+s*.98+.07],[.62,1.12],.01,[.92,.04,.02],10,1.8)}else{pane(E-.96,E+.96,1.52,2.46,.006,BD,11,0,.09);pane(E-.89,E+.89,1.59,2.39,.012,glass,11,0,.08);sheet([E-.70,E+.70],[2.49,2.79],.008,BD,11);sheet([E-.62,E+.62],[2.525,2.755],.014,[.90,.55,.20],10,.7);for(let i=0;i<(hi?6:3);i++)sheet([E-.62,E+.62],[.66+i*(hi?.075:.15),.70+i*(hi?.075:.15)],.008,LO);for(const s of[1,-1]){oval(E+s*.98,1.06,.075,.085,.012,[.90,.38,.05],10,.7);oval(E+s*.98,.86,.075,.085,.012,[.92,.04,.02],10,1.8);oval(E+s*.98,.66,.075,.085,.012,[.92,.04,.02],10,1.2)}sheet([E-.21,E+.21],[.405,.555],.008,LO);sheet([E-.17,E+.17],[.42,.54],.013,[.78,.78,.76])}
 // 車頂：冷氣箱、逃生窗
 const box=(x,L,w,h,n)=>skin(g,[[RY+RR,0],[RY+RR+h*.7,.0],[RY+RR+h,.10]].map(([y,i])=>({p:[x,y,0],u:[L/2-i,0,0],v:[0,0,w/2-i]})),n,{col:[.80,.81,.80],e:5,cap:2,wa:a=>a-.35*Math.sin(2*a)*0});box(-1.4,3.0,1.7,.24,far?6:hi?20:10);if(!far){box(3.1,1.1,1.2,.13,hi?16:8);if(hi)for(let i=0;i<5;i++)g.box(-2.5+i*.55,RY+RR+.236,0,.30,.008,1.1,0,LO)}
 // 側邊：腰線接縫、維修蓋、側邊小燈
 if(hi)for(const s of[1,-1]){const L=(x,y0,y1)=>{const[a,b]=S2(x+.007,x-.007,s);sheet([a,b],[y0,y1],.003,LO)};for(const x of[1.9,-1.2,-2.2,-4.0])L(x,.48,1.12);for(const x of[1.2,-1.6,-4.6]){const[a,b]=S2(x+.05,x-.05,s);sheet([a,b],[.52,.56],.010,[.90,.45,.06],10,.8)}}
 return g.build()}
// 真公車的路線號碼：車頭、車門上方、車尾三塊共用一格字；一格一台，最多 NL 台，多一次繪製
const NL=10;class Labels{constructor(scene){const g=new T.BufferGeometry(),P=[],Uv=[],I=[],{pos,F,A,X,r,E}=BS,sx=x=>F+A+(X-r-x),q=(s0,s1,y0,y1,o,u0,u1,n)=>{const b=P.length/3;for(let i=0;i<=n;i++){const s=s0+(s1-s0)*i/n,u=u1+(u0-u1)*i/n;for(const[y,v]of[[y0,0],[y1,1]]){P.push(...pos(s,y,o).slice(0,3));Uv.push(u,v)}}for(let i=0;i<n;i++){const k=b+i*2;I.push(k+2,k,k+1,k+2,k+1,k+3)}};q(-.86,.86,2.47,2.71,.036,0,1,8);{const a=sx(4.72)+.05,b=sx(3.95)-.05;CITY.side>0?q(a,b,2.585,2.73,.020,.17,.83,1):q(-b,-a,2.585,2.73,.020,.17,.83,1)}q(E-.62,E+.62,2.525,2.755,.022,.10,.90,2);
  g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('uv',new T.Float32BufferAttribute(Uv,2));g.setIndex(I);this.ic=new T.InstancedBufferAttribute(new Float32Array(NL),1);g.setAttribute('iC',this.ic);const c=this.cv=document.createElement('canvas');c.width=448;c.height=64*NL;this.tx=new T.CanvasTexture(c);this.tx.colorSpace=T.SRGBColorSpace;this.tx.anisotropy=4;this.txt=Array(NL).fill(null);const m=new T.MeshBasicMaterial({map:this.tx,fog:false});m.onBeforeCompile=s=>{s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute float iC;').replace('#include <uv_vertex>',`#include <uv_vertex>\nvMapUv=vec2(uv.x,(${NL}.-1.-iC+uv.y)/${NL}.);`)};this.m=new T.InstancedMesh(g,m,NL);this.m.frustumCulled=false;this.m.count=0;this.m.visible=false;this.m.layers.enable(1);scene.add(this.m)}
 // 同一個號碼沿用同一格；字太長就縮小
 cell(t,used){let k=this.txt.findIndex((v,i)=>v===t);if(k<0){k=this.txt.findIndex((v,i)=>!used.has(i));if(k<0)return-1;this.txt[k]=t;const x=this.cv.getContext('2d'),y=k*64;x.fillStyle='#14100a';x.fillRect(0,y,448,64);x.fillStyle='#ffb545';x.textAlign='center';x.textBaseline='middle';let f=54;do x.font=`700 ${f}px "Noto Sans TC","PingFang TC","Microsoft JhengHei",sans-serif`;while(x.measureText(t).width>(t.length>4?400:290)&&(f-=2)>16);x.fillText(t,224,y+34);this.tx.needsUpdate=true}used.add(k);return k}
 draw(L){const u=new Set(),seen=L.map(e=>[this.txt.indexOf(e[0].r),e]);for(const[k]of seen)if(k>=0)u.add(k);let n=0;for(const[o,mx]of L){if(n>=NL)break;const k=this.cell(o.r,u);if(k<0)continue;this.m.setMatrixAt(n,mx);this.ic.setX(n++,k)}this.m.count=n;this.m.visible=n>0;if(n)this.m.instanceMatrix.needsUpdate=this.ic.needsUpdate=true}}
// 近處機車：車身＋手把，騎的人由人群模型畫（衣服不重複）
function motoGeo(){const g=new Geo();put(g,scooterGeo(1),new T.Matrix4(),[1,1,1]);const b=g.c;/* 頂點色由原模型 */const src=scooterGeo(1).attributes;for(let i=0;i<src.color.count;i++){b[i*3]=src.color.getX(i);b[i*3+1]=src.color.getY(i);b[i*3+2]=src.color.getZ(i);g.s[i*2]=src.ast.getX(i);g.s[i*2+1]=src.ast.getY(i)}
 tube(g,V(.36,1.05,-.32),V(.36,1.05,.32),.018,BK,.018,5);for(const s of[1,-1]){tube(g,V(.37,1.06,.23*s),V(.36,1.22,.29*s),.006,BK,.006,3);g.box(.355,1.21,.30*s,.02,.08,.12,0,BK)}g.box(.62,.66,0,.05,.11,.17,0,[.94,.90,.80],10,3.0);g.box(-.95,.60,0,.03,.07,.18,0,[.92,.03,.02],10,1.3);contact(g,0,.90,.24,1,.62);return g.build()}
// 遠處：只留輪廓、車窗、車燈
function farVeh(kind){const g=new Geo(),W=[1,1,1],K=[.03,.034,.04],fr=(x,y,z,w,h,s,c,e)=>{const a=[x,y,z-w/2],b=[x,y,z+w/2],d=[x,y+h,z+w/2],f=[x,y+h,z-w/2];s>0?g.quad(b,a,f,d,[1,0,0],[0,0,1,1],c,10,e):g.quad(a,b,d,f,[-1,0,0],[0,0,1,1],c,10,e)};
 const hull=(P,w0,w1,c,l)=>{const n=P.length;for(const s of[1,-1]){const b=g.p.length/3;P.forEach((p,i)=>g.v(p[0],p[1],s*(p[1]>1.2?w1:w0)/2,0,.2,s,0,0,c,l));for(let i=1;i<n-1;i++)s>0?g.i.push(b,b+i+1,b+i):g.i.push(b,b+i,b+i+1)}for(let i=0;i<n-1;i++){const a=P[i],q=P[i+1],L=Math.hypot(q[0]-a[0],q[1]-a[1]),A=(a[1]>1.2?w1:w0)/2,B=(q[1]>1.2?w1:w0)/2;g.quad([a[0],a[1],A],[q[0],q[1],B],[q[0],q[1],-B],[a[0],a[1],-A],[-(q[1]-a[1])/L,(q[0]-a[0])/L,0],[0,0,1,1],c,l)}};
 const wh=(x,z,r)=>{const s=Math.sign(z),b=g.p.length/3,n=7;for(let i=0;i<n;i++)g.v(x+Math.cos(i*.8976+.22)*r,r+Math.sin(i*.8976+.22)*r,z,0,.1,s,0,0,BK);for(let i=1;i<n-1;i++)s>0?g.i.push(b,b+i,b+i+1):g.i.push(b,b+i+1,b+i)};
 if(kind==='moto'){for(const x of[-.62,.62])for(const z of[.05,-.05])wh(x,z,.24);hull([[-.95,.35],[-.92,.76],[-.05,.74],[-.02,.36],[.34,.34],[.32,1.04],[.44,1.02],[.62,.5]],.3,.3,[.42,.43,.45],11);
  skin(g,[{p:[-.22,.78,0],u:[.15,0,0],v:[0,0,.17]},{p:[-.20,1.05,0],u:[.11,0,0],v:[0,0,.16]},{p:[-.13,1.30,0],u:[.10,0,0],v:[0,0,.20]},{p:[-.12,1.40,0],u:[.05,0,0],v:[0,0,.07]}],5,{cap:2});skin(g,[{p:[-.09,1.42,0],u:[.07,0,0],v:[0,0,.065]},{p:[-.09,1.56,0],u:[.135,0,0],v:[0,0,.125]},{p:[-.10,1.70,0],u:[.06,0,0],v:[0,0,.06]}],5,{cap:2,col:[.62,.62,.60]});
  for(const z of[1,-1]){pipe(g,[[-.12,1.32,.19*z],[.02,1.12,.27*z],[.32,1.05,.27*z]],[.05,.045,.03],3,{});pipe(g,[[-.18,.84,.10*z],[.20,.78,.14*z],[.12,.36,.14*z]],[.08,.065,.05],3,{col:PT,cap:0})}fr(.66,.62,0,.17,.13,1,[.94,.90,.80],3);fr(-.97,.60,0,.18,.08,-1,[.92,.03,.02],1.5);return g.build()}
 hull([[-2.2,.30],[-2.16,.95],[-1.5,1.03],[1.15,.96],[2.08,.82],[2.21,.62],[2.18,.30]],1.78,1.78,W,11);hull([[-1.7,1.0],[-1.12,1.46],[.14,1.47],[1.0,.98]],1.6,1.3,K,11);g.quad([-1.05,1.475,.6],[.08,1.485,.6],[.08,1.485,-.6],[-1.05,1.475,-.6],[0,1,0],[0,0,1,1],W,11);for(const x of[-1.36,1.36])for(const z of[.90,-.90])wh(x,z,.31);for(const s of[1,-1]){fr(2.225,.60,.62*s,.38,.15,1,[.94,.90,.80],3.4);fr(-2.23,.70,.62*s,.40,.15,-1,[.92,.03,.02],1.8)}if(kind==='taxi'){}return g.build()}

// ---------- 行人模型 ----------
// 骨頭：0 身體 1/2 大腿左右 3/4 小腿 5/6 上臂 7/8 前臂 9 傘 10 頭。色槽：0 固定色 1 上衣 2 褲裙 3 頭髮 4 膚色 5 前臂 6 小腿
export const OPT={skirt:1,long:2,pack:3,bag:4,hat:5,umb:6,suit:7,cane:8,sleeve:9,bare:10,mask:11,phone:12,kid:14,helm:15,coat:16,down:17,scarf:18,knit:19,rain:20};
export const POSE={walk:0,phone:1,umb:2,ride:4,cane:7,shop:13,stand:16};
export const bits=(...k)=>k.reduce((s,n)=>s+(n?2**OPT[n]:0),0);
const loft=(g,R,n,col,sl,b,o=0,cap=0)=>{const i=g.p.length/3;skin(g,R.map(([x,y,z,a,c,q])=>({p:[x,y,z],u:[a,0,0],v:[0,0,c],c:q})),n,{col,o,cap:cap?2:0});for(let k=i;k<g.p.length/3;k++){g.s[k*2]=sl;g.s[k*2+1]=b}};
// 把 put/tube/ball/box 產生的頂點標上配件、色槽、骨頭
const tag=(g,sl,b,o,f)=>{const i=g.p.length/3;f();for(let k=i;k<g.p.length/3;k++){g.s[k*2]=sl;g.s[k*2+1]=b;g.u[k*2]=o;g.u[k*2+1]=0}};
const BONE={torso:0,pelvis:0,head:10,legR:1,legL:2,footR:3,footL:4,armR:5,armL:6,handR:7,handL:8};
// hi：true 近處、false 一般、'far' 七十公尺外（沒有配件）
export function pedGeo(hi){const g=new Geo(),far=hi==='far';hi=hi===true;const n=hi?10:5,m=hi?8:4,D=[.84,.84,.84];setBall(...(hi?[10,8]:[6,4]));
 if(far){loft(g,[[0,.80,0,.10,.14]],0,W1,2,0);loft(g,[[0,.84,0,.12,.162],[0,1.07,0,.11,.15],[0,1.33,0,.115,.20],[-.01,1.44,0,.05,.06]],5,W1,1,0);loft(g,[[0,1.44,0,.05,.05],[.01,1.52,0,.075,.06],[-.005,1.64,0,.11,.092],[-.01,1.75,0,.05,.045]],5,W1,3,10,0,1);for(const s of[1,-1]){loft(g,[[0,.92,.080*s,.082,.076],[0,.49,.083*s,.058,.056],[.02,.02,.083*s,.05,.045]],3,W1,2,s>0?1:2);loft(g,[[0,1.38,.17*s,.05,.045],[0,1.09,.205*s,.038,.036],[0,.80,.208*s,.026,.022]],3,W1,5,s>0?5:6)}return g.build()}
 person(g,hi?1:2,(rg,sl,o,f)=>tag(g,rg.startsWith('foot')?9:sl,BONE[rg],o,f),{pel:-OPT.skirt});for(const[i,f]of g.fade||[])g.u[i*2+1]=f;
 // 配件
 loft(g,[...(hi?[[0,.528,0,.186,.206,[.5,.5,.5]]]:[]),[0,.52,0,.205,.225,D],[0,.72,0,.165,.196],[0,.862,0,.121,.158],[0,.93,0,.10,.135]],n,W1,2,0,OPT.skirt);
 loft(g,hi?[[-.085,1.285,0,.016,.062],[-.082,1.32,0,.034,.082],[-.075,1.42,0,.046,.094],[-.058,1.52,0,.066,.098],[-.040,1.62,0,.086,.096],[-.026,1.70,0,.090,.086],[-.020,1.755,0,.062,.055]]:[[-.080,1.30,0,.034,.078],[-.064,1.46,0,.054,.096],[-.040,1.62,0,.082,.096]],hi?12:m,[.94,.94,.94],3,10,OPT.long);
 loft(g,[[-.165,.98,0,.055,.105,[.15,.18,.20]],...(hi?[[-.185,1.03,0,.080,.128,[.20,.24,.27]]]:[]),[-.19,1.22,0,.082,.132,[.22,.26,.29]],[-.165,1.36,0,.062,.112,[.2,.24,.27]],...(hi?[[-.15,1.395,0,.03,.07,[.2,.24,.27]]]:[])],hi?10:5,W1,0,0,OPT.pack,1);if(hi)tag(g,0,0,OPT.pack,()=>{for(const s of[1,-1])pipe(g,[[-.12,1.385,.09*s],[-.05,1.447,.093*s],[.085,1.36,.106*s],[.122,1.24,.112*s],[.06,1.08,.142*s],[-.12,1.03,.13*s]],[.022,.023,.021,.018,.010,.010],4,{col:[.13,.15,.17],flat:.35,up:[0,0,1]})});
 tag(g,0,7,OPT.bag,()=>{g.box(0,.55,.215,.30,.2,.075,0,[.075,.05,.04]);g.box(0,.75,.215,.1,.07,.018,0,[.1,.07,.05])});
 loft(g,[[.02,1.655,0,.165,.155],[.0,1.675,0,.118,.112],[-.005,1.765,0,.092,.088]],hi?12:6,W1,10,10,OPT.hat,1);
 // 太陽眼鏡
 if(hi)tag(g,0,10,22,()=>{const F=[.022,.020,.022];for(const s of[1,-1]){const c=.355*s;strip(g,c-.215,c+.215,5,a=>1.6155-.0145*Math.sqrt(Math.max(.12,1-((a-c)/.23)**2)),a=>1.6175+.0125*Math.sqrt(Math.max(.25,1-((a-c)/.25)**2)),.0135,[.030,.034,.040],F);strip(g,s>0?.56:-1.45,s>0?1.45:-.56,3,()=>1.6225,()=>1.6285,.0085,F)}strip(g,-.15,.15,2,()=>1.6215,()=>1.6265,.0145,F)});
 loft(g,[[.10,1.86,-.09,.56,.56,[.8,.8,.8]],[.10,1.99,-.09,.38,.38],[.10,2.06,-.09,.05,.05]],8,W1,1,9,OPT.umb,1);tag(g,0,9,OPT.umb,()=>tube(g,V(.29,1.30,-.21),V(.10,2.03,-.09),.009,BK,.009,3));
 // 安全帽（騎機車的人）
 loft(g,[[-.012,1.585,0,.132,.118],...(hi?[[-.012,1.66,0,.142,.128]]:[]),[-.018,1.735,0,.118,.106],[-.022,1.785,0,.055,.05]],hi?12:6,W1,7,10,OPT.helm,1);tag(g,0,10,OPT.helm,()=>g.box(.118,1.60,0,.018,.075,.16,0,[.05,.06,.07],11));
 tag(g,0,0,OPT.suit,()=>{g.box(.108,1.13,0,.036,.25,.07,0,[.8,.82,.84]);g.box(.122,1.12,0,.022,.24,.026,0,[.22,.05,.07])});
 tag(g,0,8,OPT.cane,()=>tube(g,V(.04,.84,-.215),V(.20,.10,-.215),.012,[.23,.13,.07],.012,4));
 tag(g,0,10,OPT.mask,()=>{if(!hi)return ball(g,V(.056,1.560,0),.066,[.42,.62,.74],[1,.66,1.0]);const m=1.05,o=a=>.004+.018*Math.exp(-((a/.30)**2)),b=a=>1-(a/m)**2*.45,C=[.44,.64,.75],D=[.36,.56,.68];strip(g,-m,m,10,a=>1.548-.048*b(a),a=>1.548-.010*b(a),o,D,C);strip(g,-m,m,10,a=>1.548-.010*b(a),a=>1.548+.012*b(a),o,C,D);strip(g,-m,m,10,a=>1.548+.012*b(a),a=>1.548+.046*b(a),o,C,C);for(const s of[1,-1])strip(g,s>0?m:-1.62,s>0?1.62:-m,2,()=>1.570,()=>1.575,.003,[.7,.72,.74])});
 tag(g,0,8,OPT.phone,()=>g.box(.035,.775,-.213,.012,.14,.07,0,[.03,.04,.06]));
 setBall(14,10);return g.build()}
const PV='attribute vec2 ast;attribute vec4 iP,iQ,iH;attribute vec4 iT;\n',PF=`bool pb(float k){return ((int(iP.w+.5)>>int(k+.5))&1)==1;}
void rz(inout vec3 p,inout vec3 n,vec2 c,float a){float C=cos(a),S=sin(a);vec2 q=p.xy-c;p.xy=c+vec2(q.x*C-q.y*S,q.x*S+q.y*C);n.xy=vec2(n.x*C-n.y*S,n.x*S+n.y*C);}
void ry(inout vec3 p,inout vec3 n,float z,float a){float C=cos(a),S=sin(a);vec2 q=vec2(p.x,p.z-z);p.xz=vec2(q.x*C+q.y*S,z+q.y*C-q.x*S);n.xz=vec2(n.x*C+n.z*S,n.z*C-n.x*S);}
bool px(float k){return ((int(iH.w)>>int(k+.5))&1)==1;}
void pedT(inout vec3 p,inout vec3 n){float b=floor(ast.y+.5),o=uv.x,s_=fract(iH.w),h1=fract(s_*31.7+.13),h2=fract(s_*57.3+.71),h3=fract(s_*83.9+.37);if(o>21.5){if(!px(o-22.)){p=vec3(0.,.9,0.);return;}o=0.;}bool rc=pb(20.)&&o==1.&&floor(iP.z+.001)!=4.;if(o>.5&&!pb(o)&&!rc||o<-.5&&pb(-o)){p=vec3(0.,.9,0.);return;}if(rc){float t=smoothstep(.93,.52,p.y);p.xz*=1.12+.05*sin(atan(p.z,p.x)*5.+iP.x*.3)*t;p.x+=sin(uTime*2.2+p.z*8.+iP.x)*.018*t;p.z+=cos(uTime*1.8+p.x*9.)*.012*t;}
 /* 每個人長得不一樣：臉寬、下巴、鼻子、髮量髮長、肚子；裙長與帽簷 */if(b==10.){float f=smoothstep(1.44,1.52,p.y);p.z*=1.+f*(.10*h1-.06);p.z*=1.-f*.11*h2*smoothstep(1.565,1.500,p.y);if(p.y<1.6)p.y-=f*(h3-.5)*.010;if(o==0.&&abs(p.z)<.022&&p.x>.094&&p.y<1.63&&p.y>1.56)p.x+=(h2-.55)*.007;float hk=floor(ast.x+.5);if(hk==3.&&o==0.&&p.y>1.66)p+=n*(h3*.016-.002);if(o==3.&&p.y<1.60){float q=mix(.30,1.20,h2);p.y=1.60-(1.60-p.y)*q;}if(o==5.&&px(3.)){float r=length(p.xz);if(r>.14){p.xz*=1.30;p.y-=.012;}}}
 else if(b==0.&&o==0.)p.xz*=1.+.13*(h1-.45)*exp(-pow((p.y-1.05)/.14,2.));if(o==1.&&px(4.)&&p.y<.86)p.y=.86-(.86-p.y)*1.72;/* 穿厚：同一個身形往外長，不加三角形 */if(abs(o)<.5&&iP.w>=65536.){float k=floor(ast.x+.5);bool up=k==1.||k==5.;if(pb(20.)){if(up)p+=n*.032;if(k==2.)p+=n*.024;}else if(pb(17.)&&up)p+=n*(.020+.008*sqrt(abs(sin(p.y*40.28))));else if(pb(16.)&&up)p+=n*.009;
  if(pb(18.)&&p.y>1.425&&p.y<1.508&&(k==1.||k==4.)){vec2 q=p.xz+vec2(.012,0.);p.xz+=q/(length(q)+1e-4)*.034;}if(pb(19.)&&k==3.&&p.y>1.65)p+=n*.011;}
 float A=iP.y,ps=floor(iP.z+.001),fr=clamp((iP.z-ps)/.9,0.,1.),y0=p.y;
 if(b>.5&&b<8.5){float sd=mod(b,2.)>.5?1.:-1.,h=iP.x+(sd<0.?3.14159:0.);
  if(b<4.5){float hip=A*sin(h),kn=-(.05+1.65*A*pow(max(0.,cos(h)),1.5));if(ps==4.){hip=1.42;kn=-1.42;}
   if(b>2.5)rz(p,n,vec2(0.,.09),ps==4.?.0:.35*A*sin(h-.6));rz(p,n,vec2(0.,.49),kn*smoothstep(.555,.425,y0));rz(p,n,vec2(0.,.92),hip*smoothstep(.99,.80,y0));}
  else{float sh=-.8*A*sin(h),el=.16+.75*A;
   if(ps==4.){sh=.80;el=.42;}
   if(ps==8.&&sd>0.){sh=2.38;el=.43+.18*sin(uTime*3.+h1*18.);}
   if(ps==12.){sh=.94;el=1.45;}
   if(ps==13.&&sd<0.){sh=.58+.27*sin(uTime*.8+h2*22.);el=.63;}
   if(ps==16.){sh=.09*sin(uTime*.76+h1*15.);el=.3+.22*h3;}
   if(sd<0.){if(ps==1.){sh=.55;el=1.75;}if(ps==2.){sh=.5;el=1.9;}if(ps==7.){sh=.22-.25*A*sin(h);el=.12;}}
   rz(p,n,vec2(0.,1.095),el*smoothstep(1.15,1.03,y0));rz(p,n,vec2(0.,1.37),sh*smoothstep(1.43,1.32,y0));}}
 if(b==10.){if(px(10.))ry(p,n,0.,.52*sin(uTime*1.4+h3*20.)*smoothstep(1.42,1.51,y0));if(pb(14.)){p=mix(vec3(0.,1.44,0.),p,1.28);}if(ps==1.)rz(p,n,vec2(0.,1.46),-.32);}
 if(b>4.5||b<.5)rz(p,n,vec2(0.,.92),-iQ.w*smoothstep(.86,1.12,b<.5?y0:1.2));
 if(ps!=4.){float I=1.-smoothstep(.04,.2,A),g=smoothstep(.05,.92,y0),tw=-.34*A*sin(iP.x)*(b>4.5||b<.5?smoothstep(.95,1.32,b<.5?y0:1.4):-.45*smoothstep(.5,.92,y0));if(b==10.||b==9.)tw=0.;float C=cos(tw),S=sin(tw);p.xz=vec2(p.x*C+p.z*S,-p.x*S+p.z*C);n.xz=vec2(n.x*C+n.z*S,-n.x*S+n.z*C);
  p.z+=g*(-.035*A*cos(iP.x)+.02*I*sin(iP.x));p.x+=I*.004*sin(iP.x*1.7)*smoothstep(1.,1.4,y0);p.z+=(y0-.92)*step(.92,y0)*I*-.018*sin(iP.x);}
 p.y-=.045*A*abs(sin(iP.x));if(ps==4.)p.y-=.18;}
`,CC=`{float k=floor(ast.x+.5),s_=fract(iH.w);vec3 sk_=mix(vec3(.62,.36,.235),vec3(.40,.215,.135),s_);vSk=sk_*.86;vec3 t=k<.5?vec3(1.):k<1.5?iT.rgb:k<2.5?iQ.rgb:k<3.5?iH.rgb:sk_;if(k==5.&&pb(9.))t=iT.rgb;if(k==6.&&!pb(10.))t=iQ.rgb;if(k==3.)t=mix(t,sk_*.8,uv.x<.5?uv.y:0.);if(k==8.)t=vec3(1.);if(k==9.){float h=fract(s_*47.9);t=h<.30?vec3(8.2,8.2,8.):h<.5?vec3(1.):h<.72?vec3(4.6,3.1,2.):h<.86?vec3(2.2,3.2,4.6):vec3(5.4,1.8,1.6);}if(k==10.)t=px(3.)?vec3(.70,.54,.33):iQ.rgb;if(k==7.)t=mix(vec3(.62,.62,.60),mix(vec3(.05,.055,.07),iT.rgb,step(.75,fract(s_*13.7))),step(.4,fract(s_*7.3)));vColor.rgb=k==9.?min(color.rgb*t,vec3(.66)):color.rgb*t;vFd=iT.w;vBp=position;if(iP.w>=65536.){vec3 kn=mix(vec3(.10,.13,.17),mix(vec3(.42,.36,.28),vec3(.30,.07,.06),step(.6,fract(s_*17.1))),step(.35,fract(s_*9.7)));if(pb(18.)&&position.y>1.425&&position.y<1.508&&(k==1.||k==4.))vColor.rgb=kn;if(pb(19.)&&k==3.&&position.y>1.65)vColor.rgb=kn;if(pb(20.)&&k==2.)vColor.rgb=color.rgb*iT.rgb;}float up_=pb(20.)?7.:pb(17.)?6.:pb(16.)?9.:1.;vBk=k<.5?0.:k<1.5?up_:k<2.5?(pb(20.)?7.:2.):k<3.5?(pb(19.)&&position.y>1.65?8.:3.):k<4.5?4.:k<5.5?(pb(9.)?(up_==9.?1.:up_):4.):k<6.5?(pb(10.)?4.:2.):k<7.5?0.:k<8.5?0.:k<9.5?(px(1.)?11.:0.):5.;if(px(2.)&&!pb(20.)&&(k==1.&&up_==1.||k==5.&&pb(9.)||k==2.&&uv.x>.5&&uv.x<1.5))vBk=12.;}`;
// 擋住鏡頭的車和人：用點狀鏤空淡掉（w＝1 不淡），影子照留
// 淡出用真的半透明，不用網點：仍排在不透明那一批、但最後畫，所以混色對象是已經畫好的街景與主角；看不見的整個不畫（影子也不留）
const DITH='if(vFd<.02)discard;diffuseColor.a*=vFd;',soft=m=>{m.blending=T.CustomBlending;m.blendSrc=T.SrcAlphaFactor;m.blendDst=T.OneMinusSrcAlphaFactor;m.blendSrcAlpha=T.OneFactor;m.blendDstAlpha=T.OneMinusSrcAlphaFactor;return m};
let pedDepth;export function pedMat(){if(M.ped)return M.ped;const m=fx(new T.MeshStandardMaterial({vertexColors:true,roughness:.82}),{key:'ped8',vPars:PV+PF+'varying float vFd;varying vec3 vBp,vSk;varying float vBk;',vMain:'transformed=pedP;'+CC,fPars:'varying float vFd;'+DET.pars,fMap:DITH}),o=m.onBeforeCompile;m.onBeforeCompile=s=>{o(s);s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\n'+DET.main);s.vertexShader=s.vertexShader.replace('#include <beginnormal_vertex>','#include <beginnormal_vertex>\nvec3 pedP=position;pedT(pedP,objectNormal);')};
 pedDepth=new T.MeshDepthMaterial();pedDepth.onBeforeCompile=s=>{s.uniforms.uTime=U.uTime;s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nuniform float uTime;\n'+PV+PF).replace('#include <begin_vertex>','#include <begin_vertex>\n{vec3 q=vec3(0.,1.,0.);pedT(transformed,q);}')};pedDepth.customProgramCacheKey=()=>'pedD5';return M.ped=soft(m)}
// 一群人：每格 begin → add(人) → end。人＝{x,y,z,a,h,w,ph,amp,pose,mask,lean,tilt,top,pt,hr,sk}
const mt=new T.Matrix4(),qt=new T.Quaternion(),eu=new T.Euler(),ps=new T.Vector3(),sc=new T.Vector3();
export class Crowd{constructor(scene,geo,n,cast=true){this.scene=scene;this.n=n;this.k=0;const g=geo.clone();for(const[a,w]of[['iP',4],['iQ',4],['iH',4],['iT',4]]){const b=new T.InstancedBufferAttribute(new Float32Array(n*w),w);b.setUsage(T.DynamicDrawUsage);g.setAttribute(a,b);this[a]=b}const m=this.m=new T.InstancedMesh(g,pedMat(),n);m.instanceMatrix.setUsage(T.DynamicDrawUsage);m.frustumCulled=false;m.castShadow=cast;m.customDepthMaterial=pedDepth;m.renderOrder=30;m.count=0;m.visible=false;scene.add(m)}
 begin(){this.k=0}
 add(o){const k=this.k;if((o.fd??1)<.02)return true;if(k>=this.n)return false;this.k++;const w=o.w??o.h;this.m.setMatrixAt(k,mt.compose(ps.set(o.x,o.y||0,o.z),qt.setFromEuler(eu.set(0,-o.a,o.tilt||0,'YXZ')),sc.set(w,o.h,w)));this.iP.setXYZW(k,o.ph||0,o.amp||0,o.pose||0,o.mask||0);this.iQ.setXYZW(k,...o.pt,o.lean||0);this.iH.setXYZW(k,...o.hr,(o.sk||0)+(o.xf||0)+(o.glance?1024:0));this.iT.setXYZW(k,...o.top,o.fd??1);return true}
 end(){this.m.count=this.k;this.m.visible=this.k>0;if(!this.k)return;for(const b of[this.m.instanceMatrix,this.iP,this.iQ,this.iH,this.iT]){b.clearUpdateRanges();b.addUpdateRange(0,this.k*b.itemSize);b.needsUpdate=true}}
 dispose(){this.scene.remove(this.m);this.m.geometry.dispose();this.m.dispose()}}
// ---------- 穿著 ----------
const C_=a=>a.map(rgb),HAIR=C_(['#17120e','#1f1712','#2a1d15','#120f0d']),GREY=C_(['#8f8d88','#b9b6b0','#5f5c58']),SHIRT=C_(['#c9cdd0','#a9bccd','#cdcac0','#8fa3b5','#b4b9bd']),SUIT=C_(['#232a35','#2c2e33','#3a3f49']),DARKP=C_(['#20252e','#2d2f34','#3d3a36','#1b1f29']),CAS=C_(['#c8c3b6','#2a3340','#9c4a3c','#6d8d84','#8fa27a','#53688a','#b9bcbf','#3d4a3c','#b87f8b','#5d5566','#d0a24a']),CASP=C_(['#3b4c66','#4a463f','#6b6257','#2a2c30','#6d7579','#55677f']),STUP=C_(['#1e2636','#7c6f57','#2b2f38']),ELD=C_(['#8c7b8f','#7d6a86','#6f8377','#9a5f5a','#c2bbae','#5f6f86']),BLOUSE=C_(['#cbc3bb','#c4a29e','#a5b3ba','#dfe3e6','#7f8f9f']);
const pick=(a,r)=>a[r*a.length|0];
export function look(tp,n){const R=k=>rnd(n*131+k*17+7),f=R(0)<.5,o={tp,f,sk:R(1)*.75,hr:pick(HAIR,R(2)),h:(f?.92:.985)+R(3)*.07,lean:0,sp:1.15+R(4)*.35,pose:0};let m=[R(5)<.13&&'mask'];o.w=o.h*(.9+R(6)*.2);
 if(tp==='office'){if(f){const s=R(7)<.55;o.top=pick(R(8)<.35?SUIT:BLOUSE,R(9));o.pt=pick(DARKP,R(10));m.push('sleeve','bag',R(11)<.7&&'long');if(s)m.push('skirt','bare')}else{const j=R(7)<.35;o.top=pick(j?SUIT:SHIRT,R(9));o.pt=j?o.top:pick(DARKP,R(10));m.push('sleeve',j&&'suit',R(11)<.6?'bag':'pack')}o.sp+=.15}
 else if(tp==='student'){o.top=rgb(['#cdd1d3','#a8bfd4','#cdc9aa'][R(9)*3|0]);o.pt=pick(STUP,R(10));m.push('pack');if(f){m.push(R(7)<.6&&'skirt','bare',R(11)<.6&&'long');if(!m.includes('skirt'))m=m.filter(x=>x!=='bare')}else if(R(7)<.4)m.push('bare');o.h*=.96;o.w*=.92}
 else if(tp==='elder'){o.top=pick(ELD,R(9));o.pt=pick(CASP,R(10));o.hr=pick(GREY,R(2));o.h*=.95;o.lean=.10+R(7)*.16;o.sp=.7+R(4)*.2;m.push(R(8)<.4&&'hat',f&&R(12)<.4&&'bag',R(11)<.6&&'sleeve');if(R(12)>.6){m.push('cane');o.pose=POSE.cane}}
 else if(tp==='kid'){o.top=pick(CAS,R(9));o.pt=pick(CASP,R(10));o.h=.60+R(3)*.13;o.w=o.h*1.08;m.push('kid',R(7)<.6&&'pack','bare',f&&R(8)<.5&&'skirt')}
 else{o.top=pick(CAS,R(9));o.pt=pick(CASP,R(10));if(f&&R(7)<.4)m.push('skirt','bare');else if(R(7)>.75)m.push('bare');m.push(f&&R(11)<.65&&'long',R(8)<.3&&'sleeve',R(12)<.22&&'hat',R(13)<.3&&'pack')}
 o.mask=bits(...m);o.canUmb=!m.includes('cane')&&tp!=='kid';o.um=R(14);o.ph1=R(15);return o}
// 換季：保留原本那個人（髮型、身高、包包），只換款式與顏色；每個人怕冷怕熱差正負 2.5 度
const JKT=C_(['#3c4a5c','#5b6650','#7a6a58','#8a3f3a','#2b2e34','#6f7f8d','#a89a86','#4a5d5a']),DWN=C_(['#1f242c','#6b2f2c','#3e4a3b','#55606e','#8b8478','#27384f','#a0622f']),PE=C_(['#d9c25a','#6fa3c4','#c9ced2','#cf8fa0','#5f9f8c']);
// 熱帶夏裝：短袖短褲、洋裝、涼鞋、帽子、太陽眼鏡、印花；xf＝1 眼鏡 2 涼鞋 4 印花 8 草帽寬簷 16 長裙
const HT=C_(['#e9e4d6','#efbe52','#e07a5c','#4c9c9f','#7ba567','#d2708b','#5f80b3','#eba793','#33495a','#b9c8d6','#f4ead4','#9c674c','#c7d59a','#8d79a8']),HB=C_(['#c9b48c','#6b7d8f','#2f3b4c','#e2dbcc','#87967a','#a2583f','#4b4f57','#d8c7a8']),HH=C_(['#17120e','#241a14','#1a1512','#3a261a','#5b3b22','#8a6236','#120f0d','#2c1f18']);
function hot(o,R,rain){const b=o.b0,S=new Set(Object.keys(OPT).filter(k=>Math.floor(b.mask/2**OPT[k])%2)),off=(...k)=>k.forEach(x=>S.delete(x)),on=(...k)=>k.forEach(x=>S.add(x));let xf=0,top=pick(HT,R(20)),pt=pick(HB,R(21));const work=o.tp==='office'&&!o.rdr;off('suit','coat','down','scarf','knit','skirt','bare','hat','sleeve','long');o.hr=o.tp==='elder'?b.hr:pick(HH,R(22));
 if(work){pt=pick(DARKP,R(21));if(R(23)<.5)top=pick(SHIRT,R(20));if(R(24)<.2)on('sleeve');if(o.f&&R(25)<.45)on('skirt','bare')}
 else if(o.f&&!o.rdr&&R(23)<.46){on('skirt','bare');pt=top;if(R(24)<.62)xf+=4;if(R(25)<.5)xf+=16}
 else if(o.f&&!o.rdr&&R(23)<.60){on('skirt','bare');if(R(25)<.35)xf+=16}
 else{if(R(24)<(o.tp==='elder'?.4:.72))on('bare');if(R(25)<(o.f?.18:.34))xf+=4}
 if(o.f&&!o.rdr&&R(26)<.62)on('long');if(S.has('bare')&&!work&&R(27)<.62)xf+=2;
 if(!o.rdr&&!work&&R(28)<(o.tp==='kid'?.45:.34)){on('hat');if(R(29)<.62)xf+=8;if(R(28)<.05)on('long')}if(!S.has('mask')&&o.tp!=='kid'&&R(30)<(work?.10:.30))xf+=1;if(o.rdr&&R(31)<.4)on('sleeve');
 if(rain&&(o.rdr||(o.canUmb?o.um>=.8:R(8)<.7))){on('rain','sleeve');off('hat','pack','skirt');xf&=~28;top=pick(PE,R(9))}
 o.top=top;o.pt=pt;o.xf=xf;o.mask=bits(...S);o.wv=WR.W.ver}
export function dress(o,t=WR.W.temp,rain=WR.W.rain){o.b0??={mask:o.mask,top:o.top,pt:o.pt,hr:o.hr};const b=o.b0,n=o.i??0,sa=o.salt||0,R=k=>rnd(n*173+k*29+(o.rdr?9001:11)+sa*1013);if(CITY.hot)return hot(o,R,rain);const T=t+(R(0)-.5)*5-(o.tp==='elder'?1.5:0),L=WR.level(T),S=new Set(Object.keys(OPT).filter(k=>Math.floor(b.mask/2**OPT[k])%2)),off=(...k)=>k.forEach(x=>S.delete(x)),on=(...k)=>k.forEach(x=>S.add(x)),skirt=S.has('skirt');let top=b.top,pt=b.pt;/* 附近有人撞衫：同一個人換一組顏色 */if(sa){const w=o.tp==='office';top=S.has('suit')?pick(SUIT,R(20)):pick(w?(o.f?BLOUSE:SHIRT):o.tp==='elder'?ELD:CAS,R(20));pt=S.has('suit')?top:pick(w?DARKP:CASP,R(21));if(o.tp!=='elder')o.hr=pick(HAIR,R(22))}
 if(L===0){if(R(1)<.85)off('sleeve');off('suit');if(!skirt&&!o.rdr&&(o.tp==='casual'||o.tp==='student'||o.tp==='kid')&&R(2)<.75)on('bare');if(o.tp==='elder'&&R(3)<.35)on('hat')}
 else if(L===1){if(R(1)<.45)off('sleeve');if(!skirt&&R(2)<.6)off('bare')}
 else{on('sleeve');if(!skirt||R(2)<(L===3?.92:.55))off('bare','skirt');const c=R(4);if(L===2){if(!S.has('suit')&&c<.8){on('coat');top=pick(JKT,R(5))}}else{off('suit');if(c<.68){on('down');top=pick(DWN,R(5))}else{on('coat');top=pick(JKT,R(5))}if(R(6)<.42)on('scarf');if(!S.has('hat')&&!S.has('helm')&&R(7)<.28)on('knit')}}
 if(rain&&(o.rdr||(o.canUmb?o.um>=.8:R(8)<.7))){on('rain','sleeve');off('coat','down','suit','pack','knit','bare');top=pick(PE,R(9))}
 o.top=top;o.pt=pt;o.mask=bits(...S);o.wv=WR.W.ver}
const has=(o,k)=>Math.floor(o.mask/2**OPT[k])%2===1,HI=20,FA=48;

// 夜間車燈：車前一片光、兩個燈頭光暈、尾燈
function beamGeo(){const g=new Geo(),q=(a,b,c_,d,col)=>g.quad(a,b,c_,d,[0,1,0],[0,0,1,1],col);q([1.4,.035,2.6],[12.5,.035,2.6],[12.5,.035,-2.6],[1.4,.035,-2.6],[.15,.125,.085]);for(const s of[1,-1]){q([2.3,.25,.62*s+.42],[2.3,.25,.62*s-.42],[2.3,1.1,.62*s-.42],[2.3,1.1,.62*s+.42],[1,.92,.76]);q([-2.32,.5,.62*s-.24],[-2.32,.5,.62*s+.24],[-2.32,.95,.62*s+.24],[-2.32,.95,.62*s-.24],[.9,.05,.03])}return g.build()}
function vehMat(){if(M.veh)return M.veh;const b=M.bike||M.vc,m=b.clone();m.onBeforeCompile=(s,r)=>{b.onBeforeCompile(s,r);s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute float iF;varying float vFd;').replace('#include <begin_vertex>','#include <begin_vertex>\nvFd=iF;');s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying float vFd;').replace('#include <map_fragment>','#include <map_fragment>\n'+DITH+'float sh_=step(12.5,vAst.x);if(sh_>.5)diffuseColor=vec4(0.,0.,0.,vAst.y*vFd);').replace('#include <opaque_fragment>','if(sh_>.5)outgoingLight=vec3(0.);\n/* 車窗映出天色與街屋的影子：只算方向，不讀貼圖 */else if(vAst.x>10.5&&vAst.x<11.5&&max(vColor.r,max(vColor.g,vColor.b))<.27){vec3 nw=normalize((vec4(normal,0.)*viewMatrix).xyz),rw=reflect(normalize(vFxView),nw);float fr=pow(1.-min(1.,abs(dot(nw,normalize(vFxView)))),3.),az=atan(rw.z,rw.x),ln=.10+.30*h21(vec2(floor(az*7.),3.));outgoingLight+=mix(vec3(.02,.021,.022),uFogC*.62,smoothstep(ln-.03,ln+.03,rw.y))*(.13+.36*fr);}\n#include <opaque_fragment>')};m.customProgramCacheKey=()=>b.customProgramCacheKey()+'-veh7';m.userData={instOnly:1};return M.veh=soft(m)}
// 靠哪邊走：1 右、-1 左。車道、路邊停靠、公車門、等車上車都跟著換邊
const SD=CITY.side,mirror=g=>{if(SD>0)return g;const p=g.attributes.position,n=g.attributes.normal,i=g.index.array;for(let k=0;k<p.count;k++){p.setZ(k,-p.getZ(k));n.setZ(k,-n.getZ(k))}for(let k=0;k<i.length;k+=3){const a=i[k];i[k]=i[k+1];i[k+1]=a}return g};
const LK=p=>Math.round(p[0])+'_'+Math.round(p[1]);
export class Life{constructor(scene,world,idx,q){this.q=q;this.scene=scene;this.world=world;this.cars=[];this.peds=[];this.paths=[];this.foot=[];this.net=[];this.stopsB=[];this.sg=new Map();for(const s of idx.stops){const k=Math.floor(s[0]/50)+'_'+Math.floor(s[1]/50);(this.sg.get(k)||this.sg.set(k,[]).get(k)).push(s)}
  // 車隊：近處細、遠處省；手機的汽車不分遠近。車數上限由 CARS 決定，實際出場看時段
  const N0=this.maxCars=q.cars?(q.lite?32:q.cars>60?190:130):0,cap={car:q.lite?26:18,taxi:q.lite?12:9,moto:q.lite?5:30,bus:q.lite?2:4},geo={car:()=>carGeo('car',q.lite),taxi:()=>carGeo('taxi',q.lite),moto:motoGeo,bus:()=>mirror(busGeo(q.lite?1:0))};this.m={};this.cap={};const see=(_,__,c)=>{const p=c.position;if(p.y>.05&&p.y<30&&c.isPerspectiveCamera){this.eye=[p.x,p.y,p.z];this.eyeT=0}},im=(k,g,n,cast)=>{const fa=new T.InstancedBufferAttribute(new Float32Array(n).fill(1),1);fa.setUsage(T.DynamicDrawUsage);g.setAttribute('iF',fa);const m=new T.InstancedMesh(g,vehMat(),n);m.iF=fa;m.onBeforeRender=see;m.frustumCulled=false;m.castShadow=cast;m.receiveShadow=cast;m.layers.enable(1);m.instanceMatrix.setUsage(T.DynamicDrawUsage);m.count=0;m.setColorAt(0,c.set('#fff'));m.instanceColor.setUsage(T.DynamicDrawUsage);scene.add(m);this.m[k]=m;this.cap[k]=n};
  for(const k in cap)im(k,geo[k](),q.cars?cap[k]:1,!q.lite);if(!q.lite){im('carF',farVeh('car'),N0||1,false);}im('busF',mirror(busGeo(2)),q.lite?6:16,false);for(const k in this.m)this.m[k].renderOrder=30;im('motoF',farVeh('moto'),N0||1,false);
  const cc=['#e8e9e6','#1b1d20','#7d8387','#b9bdbf','#3a4a5e','#7a2321','#d6d2c6','#e8e9e6','#2c3034','#8f9698'],mc=['#cfd2d3','#26292d','#5c6f86','#8a3a34','#c9b98a','#4d6a5e','#e3e1da','#3a3f58'],bc=CITY.bus,tc=CITY.taxi;
  for(let i=0;i<N0;i++){const u=i%25===7?'bus':'mcmtmmcmcmmtmcmmcmtmmcmmc'[i%25]==='m'?'moto':'mcmtmmcmcmmtmcmmcmtmmcmmc'[i%25]==='t'?'taxi':'car',v=rnd(i*31+3);const o={k:u,i,n:i,L:u==='bus'?11:u==='moto'?1.9:4.5,W:u==='bus'?2.5:u==='moto'?.72:1.8,v:0,p:null,pull:0,dw:0,lt:0,av:0,e:i%2,tt:15+v*60,vm:(u==='bus'?8.2:u==='moto'?10.2:9.6)+rnd(i*77)*2.6,acc:u==='bus'?1.3:u==='moto'?2.9:2.1,col:rgb(u==='taxi'?tc[(v*997|0)%tc.length]:u==='bus'?bc[i%3]:u==='moto'?mc[v*8|0]:cc[v*10|0]),sx:u==='car'?.94+rnd(i*5)*.1:1,sy:u==='car'?.98+rnd(i*9)**2*.16:1};if(u==='moto'){const w=look(rnd(i*3)<.6?'casual':'office',i*7+500);w.mask=bits('helm',rnd(i*11)<.5&&'sleeve',rnd(i*13)<.35&&'pack',rnd(i*17)<.3&&'mask');Object.assign(w,{rdr:1,i:i,pose:POSE.ride,amp:0,ph:0,y:.05,lean:.05+rnd(i*19)*.08});o.rd=w;dress(w);o.col2=w.top}this.cars.push(o)}
  if(q.cars)for(let i=0;i<(q.lite?6:NL);i++)this.cars.push({k:'bus',rb:1,i:900+i,n:1e6+i,L:11,W:2.5,v:0,p:null,pull:0,dw:0,lt:0,av:0,e:0,tt:1e9,vm:13.5,acc:1.3,col:rgb(bc[i%3]),sx:1,sy:1,id:null,r:'',plan:[],rem:0,vx:0,fd:0});
  this.beam=new T.InstancedMesh(beamGeo(),new T.MeshBasicMaterial({map:M.glow.map,vertexColors:true,transparent:true,blending:T.AdditiveBlending,depthWrite:false,fog:false,side:T.DoubleSide}),Math.max(1,N0));this.beam.frustumCulled=false;this.beam.count=0;this.beam.visible=false;scene.add(this.beam);
  // 分組：一人、兩人、三人；小孩一定跟著大人
  const N=q.peds;let i=0;const mk=tp=>{const o={...look(tp,i),i:i++,f:null,ph:0,amp:0,cv:0,lk:0};this.peds.push(o);return o};while(i<N){const r=rnd(i*37+5),n=Math.min(N-i,r<.52?1:r<.87?2:3),t=rnd(i*53+11),tp=t<.33?'office':t<.68?'casual':t<.85?'student':'elder',L=mk(tp);L.grp=[L];L.lat=(rnd(i*71)-.5);for(let k=1;k<n;k++){const kid=(tp==='casual'||tp==='elder')&&rnd(i*91)<.35,o=mk(kid?'kid':tp);o.lead=L;o.off=(k%2?1:-1)*(kid?.46:.6);o.bk=k>1?.35:.05*rnd(i);o.pose=o.tp==='elder'?o.pose:0;L.grp.push(o);L.sp=Math.min(L.sp,o.sp)*(kid?.85:.96)}if(n===1&&!L.pose){const u=rnd(i*113);if(u<.16){L.pose=POSE.phone;L.mask+=2**OPT.phone;L.sp*=.86}else if(u>.88&&tp!=='elder')L.bus=true}}
  this.nearR=q.phone?12:HI;this.hiN=q.phone?4:12;this.hi=q.lite&&!q.phone?null:new Crowd(scene,pedGeo(true),q.peds?q.phone?6:26:1,q.shadow>0);this.lo=new Crowd(scene,pedGeo(false),Math.max(1,q.peds+cap.moto+(q.lite?16:0)),!q.lite);this.fr=0;for(const c_ of[this.hi,this.lo])if(c_)c_.m.onBeforeRender=see;this.hiT=this.hi?this.hi.m.geometry.index.count/3:1;this.fa=new Crowd(scene,pedGeo('far'),Math.max(1,q.peds),false);this.draw=o=>{const d=Math.hypot(o.x-this.px,o.z-this.pz);o.glance=d<4&&o.i%7===1&&!o.rdr;if(this.hi&&o.hq===this.fr&&this.hi.add(o))return;if(this.fa&&d>(this.q.lite?14:this.scale?15:FA)&&!(o.mask>>OPT.umb&1)&&this.fa.add(o))return;this.lo.add(o)};
  this.t=0;this.fl=1.5;this.SP=[];this.spT=0;this.uid=0;this.outs=[];this.zeb=[]}
 // 分塊載入變動時重建車道與步道；車子用鍵值接回原車道
 // 分段算（yield），全部算完才一次換上；sync＝一口氣跑到底
 sync(world){for(const _ of this.syncG(world));}
 // 機車走的位置：車道線上（夾在兩排車中間）；最外側要離路邊半公尺，太窄就跟在車後
 *syncG(world){const edges=(w,l,o)=>{const E=[];const R=o?w/2-.45:w/2,L=l?w/2-.35:0;if(R>1.32)E.push(R);if(L>1.32)E.push(-L);return(E.length?E:[o?.35:0]).map(v=>v*SD)};let tk=performance.now();const over=()=>performance.now()-tk>3,go=()=>{tk=performance.now()};this.skip=0;const P=[],by=new Map();for(const r0 of world.roads){if(over()){yield;go()}if(r0.cl<3||r0.p.length<2)continue;
   // 穿過房子的小段（核心給的 r.bad）整段切開，只留好的那幾截；cut 記住哪一頭是斷的
   const runs=[];{r0.cv??=r0.p.map(p=>this.world.inB?.(...p)?1:0);let a=0;const cut=i=>r0.bad?.has(i)||r0.cv[i]||r0.cv[i-1];for(let i=1;i<=r0.p.length;i++)if(i===r0.p.length||cut(i)){if(i-a>1)runs.push([a,i]);if(i<r0.p.length&&a!==i)this.skip++;a=i}}
   for(const[a_,b_]of runs){const whole=a_===0&&b_===r0.p.length,r=whole?r0:{...r0,p:r0.p.slice(a_,b_),L:r0.L.slice(a_,b_),R:r0.R.slice(a_,b_)},c0=a_>0,c1=b_<r0.p.length;const add=(pts,off,k,out,pull,wl,lf,cut)=>{const p=pts.map((a,i)=>{const b=pts[Math.max(0,i-1)],d=pts[Math.min(pts.length-1,i+1)],l=Math.hypot(d[0]-b[0],d[1]-b[1])||1;return[a[0]-(d[1]-b[1])/l*off,a[1]+(d[0]-b[0])/l*off]}),cum=[0];for(let i=1;i<p.length;i++)cum.push(cum[i-1]+Math.hypot(p[i][0]-p[i-1][0],p[i][1]-p[i-1][1]));if(cum.at(-1)<8)return;const o={key:pts[0]+'|'+pts.at(-1)+'|'+k,p,cum,len:cum.at(-1),a:pts[0],b:pts.at(-1),off,next:[],st:[],bs:[],V:[],dead:!!cut,out,w:wl,big:r.cl>3||r.ln>2,E:edges(wl,lf,out),pull:SD*Math.max(0,Math.min(1.5,pull))};const pl=o.pull;if(!o.dead&&this.world.inB)for(let i=0;i<p.length&&!o.dead;i++){const a=p[Math.max(0,i-1)],b=p[Math.min(p.length-1,i+1)],l=Math.hypot(b[0]-a[0],b[1]-a[1])||1,e=wl/2-.4;for(const f of[0,SD*Math.max(Math.abs(pl),e),-SD*e]){const X=p[i][0]-(b[1]-a[1])/l*f,Z=p[i][1]+(b[0]-a[0])/l*f;if(world.walls.cross(pts[i][0],pts[i][1],X,Z)<1&&this.world.inB(X,Z)){o.dead=true;break}}}P.push(o);by.set(o.key,o)};const m=r.p.length>>1,w=r.L[m]+r.R[m],n=Math.max(1,Math.min(r.ln,Math.floor(w/2.7)));if(r.ow)for(let k=0;k<n;k++)add(r.p,-r.L[m]+(k+.5)*w/n,k,k===(SD>0?n-1:0),w/n/2-1.15,w/n,k===(SD>0?0:n-1),c1);else{const rv=[...r.p].reverse();[[r.p,SD>0?r.R[m]:r.L[m],0],[rv,SD>0?r.L[m]:r.R[m],1]].forEach(([p,W_,d])=>{const n=Math.max(1,Math.min(Math.ceil((r.ln||1)/2),Math.floor((W_-.2)/2.8))),w=(W_-.2)/n;for(let k=0;k<n;k++)add(p,SD*(.2+(k+.5)*w),d+k*2,k===n-1,w/2-1.15,w,k===0,d?c0:c1)})}}}
  const at=new Map(),K=p=>Math.round(p[0])+'_'+Math.round(p[1]);for(const p of P)(at.get(K(p.a))||at.set(K(p.a),[]).get(K(p.a))).push(p);
  const dir=(p,e)=>{const n=p.p.length,a=e?p.p[n-2]:p.p[0],b=e?p.p[n-1]:p.p[1],l=Math.hypot(b[0]-a[0],b[1]-a[1]);return[(b[0]-a[0])/l,(b[1]-a[1])/l]};
  const bx=world.loaded().filter(ch=>ch.D&&ch.store).flatMap(ch=>ch.D.mt.map(m=>ch.at(m)));for(const p of P){if(over()){yield;go()}const d=dir(p,1);p.sm=[];for(let s=4;s<p.len-3;s+=9){const q=this.pos(p,s);p.sm.push([s,q[0],q[1]])}p.next=(at.get(K(p.b))||[]).map(q=>({q,c:dir(q)[0]*d[0]+dir(q)[1]*d[1],o:Math.abs(q.off-p.off)})).filter(o=>o.c>-.3).sort((x,y)=>(y.c>.8)-(x.c>.8)||x.o-y.o).slice(0,2).map(o=>o.q);const seen=new Set();for(let i=1;i<p.p.length;i++){const a=p.p[i-1],b=p.p[i],l=p.cum[i]-p.cum[i-1],ux=(b[0]-a[0])/l,uz=(b[1]-a[1])/l;for(let u=-1;u<2;u++)for(let v=-1;v<2;v++)for(const s of this.sg.get((Math.floor(a[0]/50)+u)+'_'+(Math.floor(a[1]/50)+v))||[]){if(seen.has(s))continue;const t=(s[0]-a[0])*ux+(s[1]-a[1])*uz,o=Math.abs(-(s[0]-a[0])*uz+(s[1]-a[1])*ux);if(t>=0&&t<=l&&o<8&&ux*Math.cos(s[2])+uz*Math.sin(s[2])>.85){seen.add(s);p.st.push([p.cum[i-1]+t,s[3],bx.some(b=>Math.abs((b[0]-s[0])*ux+(b[1]-s[1])*uz+3.1)<1.6&&Math.abs(-(b[0]-s[0])*uz+(b[1]-s[1])*ux)<3)?1:0])}}}}
  // 斷頭路往回推：只能通到斷頭的車道也不給車走，車在前一個路口就會改道
  for(let k=0,ch=1;k<40&&ch;k++){ch=0;for(const p of P)if(!p.dead&&p.next.length&&p.next.every(q=>q.dead)){p.dead=true;ch=1}}for(const p of P)p.next=p.next.filter(q=>!q.dead);
  const outs=P.filter(p=>p.out&&!p.dead),stopsB=[];
  // 公車站：靠右最近的外側車道
  const zs=[];for(const ch of world.loaded()){if(!ch.D||!ch.store)continue;for(const m of ch.D.pr)if(m[3]===0){const[x,z]=ch.at(m);stopsB.push({x,z,id:Math.round(x)+'_'+Math.round(z)})}for(const m of ch.D.z){const[x,z]=ch.at(m);zs.push([x,z,m[2]/1000,m[3]/100,m[4]/100])}}
  for(const b of stopsB){if(over()){yield;go()}let best=null,bd=11;for(const p of outs)for(let i=1;i<p.p.length;i++){const a=p.p[i-1],e=p.p[i],l=p.cum[i]-p.cum[i-1];if(l<.01||Math.abs(a[0]-b.x)>l+12&&Math.abs(e[0]-b.x)>l+12)continue;const ux=(e[0]-a[0])/l,uz=(e[1]-a[1])/l,t=(b.x-a[0])*ux+(b.z-a[1])*uz,o=-(b.x-a[0])*uz+(b.z-a[1])*ux;if(t>=0&&t<=l&&o*SD>0&&Math.abs(o)<bd){bd=Math.abs(o);best=[p,p.cum[i-1]+t]}}if(best&&best[1]>14&&best[1]<best[0].len-4)best[0].bs.push([best[1],b])}
  const N=yield*this.nets(world,zs,over,go);
  this.paths=P;this.outs=outs;this.spT=0;if(this.jp)this.fl=1.2;this.jp=0;this.stopsB=stopsB;for(const o of this.cars)if(o.p){const p=by.get(o.p.key);o.p=p&&!p.dead?p:null;o.at=null}N()}
 // 路面點陣（半公尺一格）：1＝車道、2＝巷子中間。行人不進車道靠它判斷；照核心畫柏油的同一份多邊形，每塊只算一次
 ras(ch){const N=400,A=new Uint8Array(N*N),ox=ch.i*200,oz=ch.j*200,xs=[],fill=(rings,v,only)=>{let a=1e9,b=-1e9;for(const p of rings[0]){a=Math.min(a,p[1]);b=Math.max(b,p[1])}for(let j=Math.max(0,Math.floor((a-oz)*2));j<=Math.min(N-1,Math.ceil((b-oz)*2));j++){const z=oz+(j+.5)/2;xs.length=0;for(const r of rings)for(let i=0,k=r.length-1;i<r.length;k=i++)if((r[i][1]>z)!==(r[k][1]>z))xs.push((r[k][0]-r[i][0])*(z-r[i][1])/(r[k][1]-r[i][1])+r[i][0]);xs.sort((p,q)=>p-q);for(let i=0;i+1<xs.length;i+=2)for(let k=Math.max(0,Math.ceil((xs[i]-ox)*2-.5));k<=Math.min(N-1,Math.floor((xs[i+1]-ox)*2-.5));k++)if(only==null||A[j*N+k]===only)A[j*N+k]=v}};
  for(const r of ch.D.a)fill(r.map(a=>dec(ch,a)),1);
  const strip=(r,cut,v,only)=>{for(let i=1;i<r.p.length;i++){const a=r.p[i-1],b=r.p[i],l=Math.hypot(b[0]-a[0],b[1]-a[1]);if(l<.01)continue;const ux=(b[0]-a[0])/l,uz=(b[1]-a[1])/l,L=(r.L[i]??1.5)-cut,R=(r.R[i]??1.5)-cut,e=cut?0:.3;if(L+R<.4)continue;fill([[[a[0]-ux*e+uz*L,a[1]-uz*e-ux*L],[b[0]+ux*e+uz*L,b[1]+uz*e-ux*L],[b[0]+ux*e-uz*R,b[1]+uz*e+ux*R],[a[0]-ux*e-uz*R,a[1]-uz*e+ux*R]]],v,only)}};
  // 巷子沒有人行道：只留兩側各 1 公尺給人走
  const al=ch.roads.filter(r=>r.cl===1);for(const r of al)strip(r,0,3,1);for(const r of al)strip(r,1,2,3);for(const r of ch.roads)if(r.cl>1)strip(r,.1,1);for(let i=0;i<A.length;i++)if(A[i]===3)A[i]=0;return A}
 inRoad(x,z){const u=Math.floor(x/200),v=Math.floor(z/200),A=this.RS?.get(u*9973+v);return A?A[Math.min(399,(z-v*200)*2|0)*400+Math.min(399,(x-u*200)*2|0)]>0:false}
 // 步道網：步道端點接步道，斑馬線（帶號誌）接兩側步道或下一條斑馬線
 *nets(world,zs,over,go){const extra=[],RS=new Map();for(const ch of world.loaded()){const {store,D}=ch;
   if(!store||!D)continue;
   const valid=()=>ch.store===store&&ch.D===D;
   const ras=store.ras??=this.ras(ch);
   if(over()){yield;go();if(!valid())continue}
   const side=store.side??(yield*this.sides(ch,world,over,go));
   if(!valid())continue;
   if(over()){yield;go();if(!valid())continue}
   store.side=side;
   RS.set(ch.i*9973+ch.j,ras);
   extra.push(...side)
  }
  const mk=p=>{const cum=[0];for(let i=1;i<p.length;i++)cum.push(cum[i-1]+Math.hypot(p[i][0]-p[i-1][0],p[i][1]-p[i-1][1]));return{p,cum,len:cum.at(-1),e:[[],[]],div:[],id:this.uid++}},F=[],nd=new Map(),G=new Map(),bad=(x,z)=>{const u=Math.floor(x/200),v=Math.floor(z/200),A=RS.get(u*9973+v);return A?A[Math.min(399,(z-v*200)*2|0)*400+Math.min(399,(x-u*200)*2|0)]>0:true},put_=(M_,k,v)=>(M_.get(k)||M_.set(k,[]).get(k)).push(v);
  // 步道畫在車道上的那幾段切掉：過馬路只走斑馬線
  for(const p of[...world.foot,...extra]){if(over()){yield;go()}let run=[];const end=()=>{if(run.length>1){const f=mk(run);if(f.len>2)F.push(f)}run=[]};for(let i=0;i<p.length;i++){if(i){const a=p[i-1],b=p[i],l=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.ceil(l/.8);let was=run.length>0,lx=a;for(let k=1;k<n;k++){const q=[a[0]+(b[0]-a[0])*k/n,a[1]+(b[1]-a[1])*k/n],no=bad(q[0],q[1]);if(no&&was){run.push(lx);end()}else if(!no&&!was)run.push(q);was=!no;lx=q}if(bad(...b)){if(was&&run.length)run.push(lx);end();continue}}else if(bad(...p[0]))continue;run.push(p[i])}end()}
  // 從 a 到 b 有幾公尺在車道上
  const wet_=(a,b)=>{const l=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.max(1,Math.ceil(l/.5));let k=0;for(let i=0;i<=n;i++)if(bad(a[0]+(b[0]-a[0])*i/n,a[1]+(b[1]-a[1])*i/n))k++;return k/(n+1)*l};
  for(const f of F){if(over()){yield;go()}f.p.forEach((p,i)=>{put_(nd,LK(p),[f,f.cum[i]]);if(i){const a=f.p[i-1],n=Math.ceil((f.cum[i]-f.cum[i-1])/8);let last='';for(let k=0;k<=n;k++){const g=Math.floor((a[0]+(p[0]-a[0])*k/n)/12)+'_'+Math.floor((a[1]+(p[1]-a[1])*k/n)/12);if(g!==last)put_(G,last=g,[f,i])}}})}
  for(const f of F)[f.p[0],f.p.at(-1)].forEach((p,k)=>f.e[k]=(nd.get(LK(p))||[]).filter(o=>o[0]!==f));
  const foot=(x,z)=>{let b=null,bd=15;const u=Math.floor(x/12),v=Math.floor(z/12);for(let i=-1;i<2;i++)for(let j=-1;j<2;j++)for(const[f,k]of G.get((u+i)+'_'+(v+j))||[]){const a=f.p[k-1],e=f.p[k],l=(e[0]-a[0])**2+(e[1]-a[1])**2,t=l?Math.max(0,Math.min(1,((x-a[0])*(e[0]-a[0])+(z-a[1])*(e[1]-a[1]))/l)):0,px=a[0]+(e[0]-a[0])*t,pz=a[1]+(e[1]-a[1])*t,d=Math.hypot(px-x,pz-z);if(d<bd&&world.walls.cross(x,z,px,pz)===1){bd=d;b=[f,f.cum[k-1]+Math.sqrt(l)*t,px,pz]}}return b},Z=[];
  for(const[x,z,a,L,w]of zs){if(over()){yield;go()}if(L<4)continue;const ca=Math.cos(a),sa=Math.sin(a),E=s=>[x+ca*(L/2+.7)*s,z+sa*(L/2+.7)*s];let k=-1,bd=24;const near_=e=>{const A=foot(...e);if(!A)return null;return wet_([A[2],A[3]],e)>3.5?null:A};for(let i=-1;i<2;i++)for(let j=-1;j<2;j++)for(const s of this.sg.get((Math.floor(x/50)+i)+'_'+(Math.floor(z/50)+j))||[]){const d=Math.hypot(s[0]-x,s[1]-z);if(s[3]>=0&&d<bd&&Math.abs(Math.cos(s[2]-a))<.5){bd=d;k=s[3]}}
   const e0=E(-1),e1=E(1),A=near_(e0),B=near_(e1),P=[];if(A)P.push([A[2],A[3]]);P.push(e0,e1);if(B)P.push([B[2],B[3]]);const o=mk(P);o.z={k,x,z,len:L,w,s0:o.cum[A?1:0]-(A?wet_([A[2],A[3]],e0):0),s1:o.cum[A?2:1]+(B?wet_([B[2],B[3]],e1):0)};o.z.len=o.z.s1-o.z.s0;o.la=A;o.lb=B;o.q0=e0;o.q1=e1;Z.push(o)}
  for(const o of Z){[[o.la,0,o.q0],[o.lb,1,o.q1]].forEach(([l,k,p])=>{if(l){o.e[k].push([l[0],l[1]]);l[0].div.push([l[1],o,k])}else for(const q of Z)if(q!==o)for(const[r,ln,s]of[[q.q0,q.la,0],[q.q1,q.lb,q.len]])if(Math.hypot(r[0]-p[0],r[1]-p[1])<13&&(wet_(r,p)<1.5||Math.abs(Math.cos(Math.atan2(r[1]-p[1],r[0]-p[0])-Math.atan2(o.q1[1]-o.q0[1],o.q1[0]-o.q0[0])))>.94))o.e[k].push([q,s])})}
  return()=>{this.footGrid=G;this.RS=RS;this.net=F;this.foot=F.filter(f=>f.len>14);this.zeb=Z.filter(o=>o.e[0].length||o.e[1].length);
   // 換網後把走在舊步道上的人接回新步道；附近接不到又不在畫面裡的重新出場
   for(const o of this.peds){if(o.lead||!o.f||!o.f.p||o.f.z)continue;const a=foot(o.x,o.z);if(a){o.f=a[0];o.s=a[1]}else if(Math.hypot(o.x-this.px,o.z-this.pz)>45||this.fl>0)o.f=null}}}
 // OSM 沒畫人行道的路，沿路邊補一條給行人走（大路走路緣外，巷子走邊線內）；每塊只算一次
 *sides(ch,world,over,go){const S=[],near=(x,z,L,d,skip)=>L.some(r=>{if(r===skip)return false;const p=r.p||r,R=r.p?r:null;for(let i=1;i<p.length;i++){const a=p[i-1],b=p[i],dx=b[0]-a[0],dz=b[1]-a[1],l=dx*dx+dz*dz;if(!l)continue;const t=Math.max(0,Math.min(1,((x-a[0])*dx+(z-a[1])*dz)/l)),ex=x-a[0]-dx*t,ez=z-a[1]-dz*t,w=R?Math.max(R.L[i],R.R[i])+.4:d;if(ex*ex+ez*ez<w*w)return true}return false}),cars=ch.roads.filter(r=>r.cl>0);
  for(const r of cars){if(r.p.length<2)continue;for(const sd of[1,-1]){let run=[],ac=0;const end=()=>{if(run.length>4)S.push(run);run=[]};for(let i=1;i<r.p.length;i++){const a=r.p[i-1],b=r.p[i],l=Math.hypot(b[0]-a[0],b[1]-a[1]);if(l<.01)continue;if(r.bad?.has(i)){end();ac+=l;continue}const ux=(b[0]-a[0])/l,uz=(b[1]-a[1])/l,w=(sd>0?r.R:r.L)[i],o=(r.cl===1?w-.55:w+1.3)*sd;for(let d=(4-ac%4)%4;d<l;d+=4){if(over()){yield;go();if(!ch.store||!ch.D)return []}const cx=a[0]+ux*d,cz=a[1]+uz*d,x=cx-uz*o,z=cz+ux*o;if(near(x,z,cars,0,r)||near(x,z,ch.foot||[],3.2)||world.walls.cross(cx,cz,x-uz*.5*sd,z+ux*.5*sd)<1)end();else run.push([x,z])}ac+=l}end()}}return S}
 pos(f,s){const C=f.cum;let i=1,h=C.length-1;while(i<h){const m=i+h>>1;C[m]<s?i=m+1:h=m}const a=f.p[i-1],b=f.p[i],t=(s-C[i-1])/((C[i]-C[i-1])||1);return[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,Math.atan2(b[1]-a[1],b[0]-a[0])]}
 spawn(o,arr,x,z,R,min){for(let k=0;k<14;k++){const f=arr[Math.random()*arr.length|0];if(!f)return;if(f.len<60&&Math.random()>f.len/60)continue;const s=Math.random()*f.len,p=this.pos(f,s),d=Math.hypot(p[0]-x,p[1]-z);if(d<R&&d>min){o.s=s;o.x=p[0];o.z=p[1];o.a=p[2];return f}}return null}
 light(k,t){if(k<0)return'g';const c=(t+(k>>1)*7+(k&1)*30)%60;return c<26?'g':c<29?'y':'r'}
 // 行人能不能過：對向車流紅燈，而且剩下的秒數走得完；沒有號誌就看有沒有車
 walkOk(z,t,sp){if(z.k<0)return!this.cars.some(o=>o.p&&o.v>1&&Math.hypot(o.x-z.x,o.z-z.z)<16);const c=(t+(z.k>>1)*7+(z.k&1)*30)%60;return c>=30&&c+z.len/(sp*1.12)<59}
 // 這一刻該有幾台：傍晚最多、白天次之、深夜剩三成多
 want(){const n=U.uNight.value,f=this.rt?.k??(n<.08?.86:n<.62?1:.36);return Math.round(this.maxCars*f*(this.scale?.5:1))}
 // 找一個出場點：大路優先；剛到一個地方時，一半以上直接排進紅燈前的車陣
 place(o,x,z,R,fill){if(this.spT<=0){this.spT=.6;this.SP.length=0;this.SQ=[];for(const p of this.paths)if(!p.dead)for(const q of p.sm){const d=Math.hypot(q[1]-x,q[2]-z);if(d>R)continue;const e=[p,q[0],d];for(let k=Math.max(1,Math.round((p.big?d<110?8:d<190?4:3:1)*(p.fl?.35+1.3*p.fl.sh:1)));k>0;k--)this.SP.push(e);if(d<170&&p.st.some(([s])=>s-q[0]>0&&s-q[0]<34))for(let k=p.big?3:1;k>0;k--)this.SQ.push(e)}}
  for(let k=0;k<9;k++){const A=fill&&k<6&&rnd(o.n*7+k)<.6&&this.SQ.length?this.SQ:this.SP,e=A[Math.random()*A.length|0];if(!e)return null;const[p,s0,d]=e;if(d<(fill?11:135)||o.k==='bus'&&(!p.out||p.w<2.9))continue;const s=Math.min(p.len-2,s0+Math.random()*8),q=this.pos(p,s),lt=o.k==='moto'?p.E[o.e%p.E.length]:0,X=q[0]-Math.sin(q[2])*lt,Z=q[1]+Math.cos(q[2])*lt;let ok=true;for(const b of this.cars)if(b!==o&&b.p&&Math.abs(b.x-X)<14&&Math.abs(b.z-Z)<14){const f=(b.x-X)*Math.cos(q[2])+(b.z-Z)*Math.sin(q[2]),l=-(b.x-X)*Math.sin(q[2])+(b.z-Z)*Math.cos(q[2]);if(Math.abs(f)<(b.L+o.L)/2+1.4&&Math.abs(l)<(b.W+o.W)/2+.15){ok=false;break}}if(!ok)continue;Object.assign(o,{p,s,x:X,z:Z,a:q[2],lt,av:0,pull:0,dw:0,wt:0,at:null,to:null,v:fill?3:7});return p}return null}
 update(dt,t,x,z,pl){if(this.px!=null&&Math.hypot(x-this.px,z-this.pz)>120){this.fl=1.2;this.jp=1;this.spT=0}this.px=x;this.pz=z;this.fl-=dt;this.spT-=dt;const R=310,q=new T.Matrix4(),r=new T.Quaternion(),e=new T.Euler(),s=V(1,1,1),night=U.uNight.value,cross=this.peds.filter(o=>o.f&&o.zx),want=this.want(),G=this.G??=new Map(),fill=this.fl>0;let nb=0;for(const k in this.m)this.m[k].count=0;this.riders=[];
  if(this.wv!==WR.W.ver)this.dressAll(this.fl>0||this.wv==null||!pl||WR.W.all);WR.W.all=false;
  this.rt?.step(dt,x,z);const live=!!this.rt?.live;this.fade(dt,x,z);
  // 每格先分組：同一條車道的、同一格附近的
  G.clear();for(const p of this.paths)p.V.length=0;const gk=(a,b)=>a*9973+b,put_=o=>{const k=gk(Math.floor(o.x/28),Math.floor(o.z/28));(G.get(k)||G.set(k,[]).get(k)).push(o)};
  for(const o of this.cars){const d=o.p?Math.hypot(o.x-x,o.z-z):0;if(o.rb){if(o.p){if(d>R+60)o.p=null;else{put_(o);o.p.V.push(o)}}continue}const no=live&&o.k==='bus';/* 有真公車就不放示意公車 */if(no&&o.p){if(d>70)o.p=null;else o.out=1}if(o.p&&(d>R+40||o.n>=want&&d>95))o.p=null;if(!no&&!o.p&&o.n<want&&this.paths.length)this.place(o,x,z,R,fill);if(o.p){put_(o);o.p.V.push(o)}}
  for(const o of this.cars){if(!o.p)continue;const moto=o.k==='moto',ca=Math.cos(o.a),sa=Math.sin(o.a),gap=moto?.55:1.5,fl=o.p.fl;let lim=o.rb?o.vx:fl?Math.min(o.vm+3,Math.max(2.4,fl.v*(moto?1.12:.92)*(.9+(o.n*37%21)/100))):o.vm,red=false;const near=[];{const u=Math.floor(o.x/28),v=Math.floor(o.z/28);for(let i=-1;i<2;i++)for(let j=-1;j<2;j++){const a=G.get(gk(u+i,v+j));if(a)for(const b of a)if(b!==o&&b.p)near.push(b)}}
   const chk=(bx,bz,bl,bw,bv,cr)=>{const dx=bx-o.x,dz=bz-o.z,f=dx*ca+dz*sa;if(f<=0||f>26||cr&&o.ig>0)return;const l=Math.abs(-dx*sa+dz*ca);if(l<(bw+o.W)/2+.12){const g=f-(bl+o.L)/2-gap;lim=Math.min(lim,g<=0?0:bv+g*.55)}else if(moto&&l<(bw+o.W)/2+.75&&f<9)lim=Math.min(lim,Math.max(4.2,bv+3))};
   let sep=0;if(moto)for(const b of near)if(b.k==='moto'){const dx=b.x-o.x,dz=b.z-o.z,f=dx*ca+dz*sa,l=-dx*sa+dz*ca;if(Math.abs(f)<1.7&&Math.abs(l)<.72&&Math.cos(b.a-o.a)>.8)sep-=(Math.abs(l)>.05?Math.sign(l):b.n>o.n?1:-1)*(.74-Math.abs(l))}
   for(const b of near){if(b.p===o.p){const f=b.s-o.s;if(!(f>0||f===0&&b.n>o.n)||f>26)continue;const l=Math.abs((b.lt+b.pull+b.av)-(o.lt+o.pull+o.av)),w=(b.W+o.W)/2;if(l<w+.1){const g=f-(b.L+o.L)/2-gap;lim=Math.min(lim,g<=0?0:b.v+g*.55)}else if(moto&&l<w+.7&&f<9)lim=Math.min(lim,Math.max(4.2,b.v+3))}else{const cr=Math.cos(b.a-o.a)<=.5;chk(b.x,b.z,cr?b.L*.8:b.L,cr?2:b.W,cr?0:b.v,cr)}}
   const nx=o.rb&&o.plan.length&&o.p.next.includes(o.plan[0])?o.plan[0]:o.p.next.length?(o.k==='bus'||o.k==='taxi')&&o.p.next.find(p=>p.out)||o.p.next[0]:null,rem=o.p.len-o.s;let full=false;if(nx&&nx!==o.p&&rem<26)for(const b of nx.V){if(b===o||Math.abs(b.lt-o.lt)>(b.W+o.W)/2+.1)continue;const g=rem+b.s-(b.L+o.L)/2-gap*.8;if(g<26)lim=Math.min(lim,g<=0?0:b.v+g*.55);if(b.s<(b.L+o.L)/2+.5)full=true}
   for(const b of cross)chk(b.x,b.z,.8,.9,0);
   // 紅燈：汽車停在機車停等區後面，機車鑽到前面排成一排一排
   const E=o.p.E;let tl=moto?E[o.e%E.length]:0;for(const[ss,k,box]of o.p.st){const g=ss-o.s-o.L/2-(moto||!box?.5:6);if(g<-1||g>36)continue;const lg=this.light(k,t);if(lg==='g'||lg==='y'&&g<o.v*o.v/7)continue;red=true;if(!moto){lim=Math.min(lim,Math.max(0,g*.5));continue}
    let rk=0;for(const b of o.p.V)if(b.k==='moto'&&b!==o&&(b.s>o.s||b.s===o.s&&b.n>o.n)&&b.s<ss)rk++;const nc=Math.max(1,Math.floor((o.p.w-.15)/.93)),row=rk/nc|0;if(box&&row<2){const sd=tl>=0?1:-1;if(ss-o.s<8.6)tl=nc>1?-sd*(o.p.w/2-.48)+sd*(rk%nc)*(o.p.w-.96)/(nc-1):0;lim=Math.min(lim,Math.max(0,(g-row*2.15)*.75))}else lim=Math.min(lim,Math.max(0,g*.6))}
   // 玩家在前面或旁邊：有空間就讓出側邊超過去，沒空間就跟在後面，不擠人
   let at=0;if(pl){const dx=x-o.x,dz=z-o.z,f=dx*ca+dz*sa,l0=-dx*sa+dz*ca+o.av,h=o.W/2+.62;if(f>-o.L/2-1.2&&f<o.L/2+13&&Math.abs(l0)<h){at=l0>=0?l0-h:l0+h;const mx=moto?1.5:o.k==='bus'?.7:1.25;at=Math.max(-mx,Math.min(mx,at));if(f>0){const l=Math.abs(l0-o.av);const g=f-(o.L+1.8)/2-1;if(l<h-.12)lim=Math.min(lim,g<=0?0:pl+g*.5);else lim=Math.min(lim,pl+3.2)}}}
   if(pl&&this.eye&&this.eyeT<.5&&this.eye[1]<4){const dx=this.eye[0]-o.x,dz=this.eye[2]-o.z,f=dx*ca+dz*sa,l0=-dx*sa+dz*ca+o.av,h=o.W/2+1.45;if(f>-o.L/2-1&&f<o.L/2+16&&Math.abs(l0)<h){const mx=moto?1.7:o.k==='bus'?.7:1.25,w=Math.max(-mx,Math.min(mx,l0>=0?l0-h:l0+h));if(Math.abs(w)>Math.abs(at)||!at)at=w;if(f>o.L/2&&Math.abs(l0-o.av)<h-.35){const g=f-o.L/2-1.7;lim=Math.min(lim,g<=0?Math.max(0,pl-1.2):pl+g*.5)}}}
   if(sep)at=Math.max(-1.1,Math.min(1.1,o.av+sep));{const w=at-o.av,sp=(o.v>.6?1.1:moto?.35:0)*dt;o.av+=Math.max(-sp,Math.min(sp,w))}
   // 公車進站、計程車靠邊：先往路邊切，停好等幾秒再開
   let wp=0;if(o.k==='bus')for(const[ss,b]of o.p.bs){const g=ss-o.s;if(o.at?.id!==b.id&&g>-1.5&&g<32&&(!o.rb||o.rem<20)){lim=Math.min(lim,Math.max(.0,g*.45));wp=o.p.pull;if(g<.8&&o.v<.5){o.at=b;o.dw=o.rb?6+rnd(o.i)*3:9+rnd(o.i)*4}}}
   if(o.k==='taxi'){o.tt-=dt;if(o.tt<0&&o.to==null&&o.p.out&&Math.abs(o.p.pull)>.3&&o.s>12&&o.p.len-o.s>34&&!o.p.st.some(([ss])=>ss-o.s>0&&ss-o.s<44))o.to=o.s+17;if(o.to!=null){const g=o.to-o.s;lim=Math.min(lim,Math.max(0,g*.5));wp=o.p.pull;if(g<.8&&o.v<.4){o.dw=5+rnd(o.i*9)*5;o.to=null;o.tt=35+Math.random()*60}}}
   if(o.dw>0){o.dw-=dt;lim=0;wp=o.p.pull}o.pull+=(wp-o.pull)*Math.min(1,dt*(.3+o.v*.25));{const w=tl-o.lt,sp=Math.min(1.5,.25+o.v*.5)*(o.v>.12?dt:0);o.lt+=Math.max(-sp,Math.min(sp,w));o.rl=(o.rl||0)+((o.v>1?Math.max(-1,Math.min(1,w))*.12:0)-(o.rl||0))*Math.min(1,dt*5)}
   if(pl&&this.comedyLimit)lim=this.comedyLimit(o,lim);o.v+=Math.max(-6.5*dt,Math.min(o.acc*dt,lim-o.v));o.v=Math.max(0,o.v);o.ig=Math.max(0,(o.ig||0)-dt);o.wt=o.v<.15&&o.dw<=0&&!red?(o.wt||0)+dt:0;if(moto&&o.wt>3&&E.length>1){o.e++;o.wt=0}if(o.wt>12){o.wt=0;if(!o.rb&&Math.hypot(o.x-x,o.z-z)>70){o.p=null;continue}o.ig=2.5}
   o.s+=o.v*dt;if(o.s>o.p.len){if(full){o.s=o.p.len;o.v=0}else if(nx){o.s-=o.p.len;o.to=null;o.p=nx;if(o.rb&&o.plan[0]===nx)o.plan.shift();o.s=Math.min(o.s,o.p.len)}else{o.p=null;continue}}
   const p=this.pos(o.p,o.s),k=Math.min(1,dt*7),of=o.pull+o.lt+o.av,px=p[0]-Math.sin(p[2])*of,pz=p[1]+Math.cos(p[2])*of;let mk=Math.min(1,dt*9);if(o.rb){/* 換車道接不齊時慢慢併過去，不橫跳 */const j=Math.hypot(px-o.x,pz-o.z)*mk,c=(o.v*1.5+.8)*dt;if(j>c)mk*=c/j}o.x+=(px-o.x)*mk;o.z+=(pz-o.z)*mk;o.a+=Math.atan2(Math.sin(p[2]-o.a),Math.cos(p[2]-o.a))*k;
   o.dd=Math.hypot(o.x-x,o.z-z)}
  this.clash(dt);
  // 畫：由近到遠，額滿的改用省的版本
  const LB=[],seen=this.cars.filter(o=>o.p&&o.dd!=null).sort((a,b)=>a.dd-b.dd);for(const o of seen){if((o.fd??1)<.02)continue;const moto=o.k==='moto',ca=Math.cos(o.a),sa=Math.sin(o.a),d=o.dd;let mk=o.k,f=d<(moto?34:this.q.lite?1e3:42);if((!f||mk==='bus'&&this.q.lite&&d>45||this.m[mk].count>=this.cap[mk])&&(moto||mk==='bus'||!this.q.lite))mk=moto?'motoF':mk==='bus'?'busF':'carF';const m=this.m[mk],n=m.count;if(n>=this.cap[mk])continue;m.count++;q.compose(V(o.x,0,o.z),r.setFromEuler(e.set(moto?o.rl:0,-o.a,0,'YXZ')),s.set(1,o.sy,o.sx));m.setMatrixAt(n,q);if(o.rb&&o.r&&live&&d<110&&(o.fd??1)>.9)LB.push([o,q.clone()]);const cl=mk==='motoF'?o.col2:o.col;m.instanceColor.setXYZ(n,...cl);m.iF.setX(n,o.fd??1);
   if(mk==='moto'){const w=o.rd,cs=Math.cos(o.a),sn=Math.sin(o.a);w.x=o.x-cs*.22;w.z=o.z-sn*.22;w.a=o.a;w.tilt=0;w.glance=false;this.comedyRider?.(o,w);w.fd=o.fd??1;this.riders.push(w)}
   if(night>.05&&!moto&&(o.fd??1)>.5&&d<230&&nb<this.maxCars){s.set(1,1,1);if(o.k==='bus')q.compose(V(o.x+ca*3.3,0,o.z+sa*3.3),r,s);this.beam.setMatrixAt(nb++,q)}}
  if(LB.length||this.lab){this.lab??=new Labels(this.scene);this.lab.draw(LB)}
  this.beam.count=nb;this.beam.visible=nb>0;if(nb){this.beam.material.color.setScalar(night*.55);this.beam.instanceMatrix.needsUpdate=true}
  for(const k in this.m){const m=this.m[k];m.visible=m.count>0;if(m.count)for(const b of[m.instanceMatrix,m.instanceColor,m.iF]){b.clearUpdateRanges();b.addUpdateRange(0,m.count*b.itemSize);b.needsUpdate=true}}this.walk(dt,t,x,z,pl);this.t+=dt}
 // all＝全部立刻換（剛到一個地方、手動改天氣）；平常等那個人重新出場才換，看不到變裝
 dressAll(all){if(this.wv===WR.W.ver)return;const near=o=>Math.hypot(o.x-this.px,o.z-this.pz)<90;for(const o of this.peds)if((all||!o.f||!near(o)))this.redo(o);for(const c_ of this.cars)if(c_.rd&&(all||!c_.p||!near(c_))){dress(c_.rd);c_.col2=c_.rd.top}if(all)this.wv=WR.W.ver}
 // 70 公尺內不要有撞衫的：上衣、下身、帽子頭髮都像就換一組，最多試 16 次；只在出場那一刻做
 uniq(o,L){const df=(a,b)=>Math.abs(a[0]-b[0])+Math.abs(a[1]-b[1])+Math.abs(a[2]-b[2]),x=L.x,z=L.z;for(let k=0;k<16;k++){const hit=this.peds.some(b=>b!==o&&b.f&&Math.hypot(b.x-x,b.z-z)<70&&df(b.top,o.top)<.17&&(df(b.pt,o.pt)<.22||has(b,'skirt')&&has(o,'skirt')));if(!hit)return;o.salt=(o.salt||0)+1;dress(o)}}
 redo(o){if(o.wv===WR.W.ver)return;const u=has(o,'umb');dress(o);if(u)o.mask+=2**OPT.umb}
 // 只從附近的步道段抽樣。保留正在走的人，轉頭時優先利用畫面外的組別。
 populate(dt,x,z){
  const cam=this.camera,grid=this.footGrid;
  if(!cam||!grid||!this.peds.length)return;
  const h=this.hour??15,late=h<6,half=h<8||h>=21;
  const xim=Math.hypot(x+5750,z+1010)<285;
  const target=late?2:half?(xim?6:5):(xim?11:10);
  this.populateIn=(this.populateIn||0)-dt;
  if(this.populateIn>0&&this.target===target&&this.lastGrid===grid&&this.peds.some(o=>o.f))return;
  const fill=this.lastGrid!==grid||this.target!==target||this.fl>0||!this.peds.some(o=>o.f);
  this.lastGrid=grid;this.target=target;this.populateIn=.55;
  const view=new T.Matrix4().multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse);
  const point=V(0,0,0),visible=(a,b,margin=1)=>{
   point.set(a,.95,b).applyMatrix4(view);
   return point.z>0&&point.z<1&&Math.abs(point.x)<margin&&Math.abs(point.y)<1;
  };
  const groups=this.peds.filter(o=>!o.lead);
  const clear=o=>{for(const b of o.grp){b.f=null;b.zx=0;b.st=null}};
  let count=0;
  const spare=[];
  for(const o of groups){
   const d=o.f?Math.hypot(o.x-x,o.z-z):Infinity;
   if(d>85)clear(o);
   const n=o.grp.filter(b=>b.f&&Math.hypot(b.x-x,b.z-z)<60&&visible(b.x,b.z)).length;
   if(n&&count+n<=target+1)count+=n;
   else if(n&&(fill||late||half))clear(o);
   else if(!n&&(!o.f||d>12&&!visible(o.x,o.z,1.12)&&!o.zx))spare.push(o);
  }
  if(late||half){
   let total=this.peds.filter(o=>o.f).length;
   for(const o of spare)if(o.f&&total>target*2){total-=o.grp.length;clear(o)}
  }
  if(count>=target)return;
  const segments=new Set();
  for(let i=Math.floor((x-60)/12);i<=Math.floor((x+60)/12);i++)
   for(let j=Math.floor((z-60)/12);j<=Math.floor((z+60)/12);j++)
    for(const pair of grid.get(i+'_'+j)||[])segments.add(pair);
  const choices=[];
  for(const [f,k] of segments){
   const start=f.cum[k-1],len=f.cum[k]-start;
   for(let u=Math.random()*2;u<len;u+=2){
    const s=start+u,[a,b,angle]=this.pos(f,s),d=Math.hypot(a-x,b-z);
    if(d>6&&d<58&&visible(a,b,.94))choices.push({f,s,a,b,angle});
   }
  }
  spare.sort((a,b)=>Number(!!a.f)-Number(!!b.f));
  let budget=fill?target:3;
  while(choices.length&&count<target&&budget>0){
   const i=Math.floor(Math.random()*choices.length),{f,s,a,b,angle}=choices[i];
   choices[i]=choices.at(-1);choices.pop();
   const o=spare.find(o=>o.grp.length<=target-count);
   if(!o)break;
   if(this.inRoad(a,b)||this.world.walls.cross(cam.position.x,cam.position.z,a,b)<1||
    this.peds.some(p=>p.f&&Math.hypot(p.x-a,p.z-b)<3.2))continue;
   spare.splice(spare.indexOf(o),1);
   clear(o);
   o.d=Math.random()<.5?1:-1;
   o.s=s;o.a=angle+(o.d<0?Math.PI:0);o.lz=null;
   for(const p of o.grp){
    p.f=f;p.x=a-Math.sin(o.a)*(p.off||0);p.z=b+Math.cos(o.a)*(p.off||0);
    p.a=o.a;p.fd=fill?1:0;p.nr=0;p.cv=o.sp;p.ph=Math.random()*6.28;
    p.brd=0;this.redo(p);this.uniq(p,o);
   }
   count+=o.grp.length;budget-=o.grp.length;
  }
 }
 walk(dt,t,x,z,pl){this.populate(dt,x,z);this.rank(x,z);const wet=U.uWet.value>.5,sunny=U.uNight.value<.05,D=Math.min(1,dt*6);this.hi?.begin();this.lo.begin();this.fa?.begin();for(const w of this.riders||[])this.lo.add(w);for(const w of this.extra||[])this.lo.add(w);
  for(const o of this.peds){
   let tx,tz,ta,want=o.sp,L=o.lead;
   if(L){if(!L.f){o.f=null;continue}if(!o.f||Math.hypot(o.x-L.x,o.z-L.z)>25){o.x=L.x-Math.sin(L.a)*o.off;o.z=L.z+Math.cos(L.a)*o.off;o.a=L.a;if(this.inRoad(o.x,o.z)){o.x=L.x;o.z=L.z}}o.f=L.f;o.zx=L.zx||(o.zx&&this.inRoad(o.x,o.z)?1:0);tx=L.x-Math.sin(L.a)*o.off-Math.cos(L.a)*o.bk;tz=L.z+Math.cos(L.a)*o.off-Math.sin(L.a)*o.bk;ta=L.a;if(!L.zx&&this.inRoad(tx,tz)){/* 旁邊是車道就排到後面走 */tx=L.x-Math.cos(L.a)*.75*(1+o.bk);tz=L.z-Math.sin(L.a)*.75*(1+o.bk)}}
   else{if(!o.f&&this.camera)continue;if(!o.f||Math.hypot(o.x-x,o.z-z)>150){o.zx=0;o.brd=0;o.st=null;o.f=null;const B=o.bus&&this.stopsB.filter(b=>{const d=Math.hypot(b.x-x,b.z-z);return d<130&&d>(this.fl>0?8:45)});if(B?.length){const b=B[(o.i+this.t|0)%B.length];o.st=b;o.f=b;let u=rnd(o.i*7)*6.28;for(let k=0;k<9;k++,u+=.7){o.x=b.x+Math.cos(u)*(1.1+o.i%3*.6);o.z=b.z+Math.sin(u)*(1.1+o.i%3*.6);if(!this.inRoad(o.x,o.z))break}const p=this.world.walls.push(o.x,o.z,.35);o.x=p[0];o.z=p[1];o.a=u}else{o.f=this.spawn(o,this.foot,x,z,140,this.fl>0?5:55);if(o.f)for(const b of this.peds)if(b!==o&&b.f&&(b.lead||b)!==o&&Math.hypot(b.x-o.x,b.z-o.z)<3){o.f=null;break}}o.d=Math.random()<.5?1:-1;if(!o.f)continue;for(const b of o.grp){this.redo(b);this.uniq(b,o)}}
    else if(o.st){// 等公車：車來了就走過去上車
     const b=this.cars.find(c_=>c_.k==='bus'&&c_.p&&c_.dw>1&&c_.at?.id===o.st.id);tx=o.x;tz=o.z;ta=b?Math.atan2(b.z-o.z,b.x-o.x):Math.atan2(o.st.z-o.z,o.st.x-o.x)+1.2;if(b){const dx=b.x+Math.cos(b.a)*3.9-Math.sin(b.a)*1.35*SD,dz=b.z+Math.sin(b.a)*3.9+Math.cos(b.a)*1.35*SD;tx=dx;tz=dz;ta=Math.atan2(dz-o.z,dx-o.x);if(Math.hypot(dx-o.x,dz-o.z)<.35){o.f=null;o.st=null;continue}}}
    else{const f=o.f,Z=f.z;let v=o.sp;o.zx=o.zx&&this.inRoad(o.x,o.z)?1:0;if(Z){const g=o.d>0?Z.s0-o.s:o.s-Z.s1;if(g>=0&&g<.9&&!this.walkOk(Z,t,o.sp))v=0;else if(o.s>=Z.s0-.2&&o.s<=Z.s1+.2){o.zx=1;v*=1.12;if(Z.k>=0&&this.light(Z.k,t)==='g')v=2.6}}
     // 前面有人就跟著慢
     const s0=o.s;o.s+=o.d*v*dt;if(!Z)for(const[ds,zp,k]of f.div)if((ds-s0)*(ds-o.s)<=0&&zp!==o.lz&&Math.random()<.4){o.f=o.lz=zp;o.s=k?zp.len:0;o.d=k?-1:1;break}
     if(o.f===f&&(o.s<0||o.s>f.len)){const E=f.e[o.s<0?0:1],n=E.length&&(Z||Math.random()<.92)?E[Math.random()*E.length|0]:null;if(n){if(Z)o.lz=f;o.f=n[0];o.s=n[1];o.d=o.s<=.01?1:o.s>=o.f.len-.01?-1:Math.random()<.5?1:-1}else{o.d*=-1;o.s=Math.max(0,Math.min(f.len,o.s))}}
     const p=this.pos(o.f,o.s),a=p[2]+(o.d<0?Math.PI:0),lt=o.f.z?o.lat*Math.min(2.4,o.f.z.w-1):.35+Math.abs(o.lat)*1.9;tx=p[0]-Math.sin(a)*lt;tz=p[1]+Math.cos(a)*lt;ta=a;if(!o.f.z&&this.inRoad(tx,tz)){tx=p[0];tz=p[1]}if(o.zx&&v>2)want=2.6}}
   // 走向目標點，速度有上限，轉彎會自然切過去
   const dx=tx-o.x,dz=tz-o.z,d=Math.hypot(dx,dz),far=Math.hypot(o.x-x,o.z-z),mv=Math.min(d,(d>1.2?Math.max(2.3,want*1.5):want*1.35)*dt);let nx=o.x,nz=o.z;if(d>.02){nx+=dx/d*mv;nz+=dz/d*mv}if(far<1.2&&pl){const u=far||.01;nx+=(o.x-x)/u*dt*1.6;nz+=(o.z-z)/u*dt*1.6}
   if(far<45&&(o.i+(this.t*60|0))%4===0){const p=this.world.walls.push(nx,nz,.26);nx=p[0];nz=p[1]}
   // 最後一關：不在斑馬線上就不踏進車道（上公車那幾步例外）
   if(!o.zx&&!(o.st&&d>.05)&&this.inRoad(nx,nz)&&!this.inRoad(o.x,o.z)){if(!this.inRoad(nx,o.z))nz=o.z;else if(!this.inRoad(o.x,nz))nx=o.x;else{nx=o.x;nz=o.z}o.sk=(o.sk||0)+dt;if(o.sk>2){o.sk=0;if(!L){o.d*=-1;if(d>4&&far>45)o.f=null}else if(far>45){o.x=nx=L.x;o.z=nz=L.z}}}
   const sp=Math.hypot(nx-o.x,nz-o.z)/Math.max(dt,1e-4);o.x=nx;o.z=nz;o.cv+=(sp-o.cv)*D;if(sp>.35&&d>.12)ta=Math.atan2(dz,dx);o.a+=Math.atan2(Math.sin(ta-o.a),Math.cos(ta-o.a))*D;o.ph=(o.ph+(sp*4.3/o.h+(o.cv<.15?1.57:0))*dt)%6.28319;o.amp=Math.min(.62,o.cv*.32);
   const u=o.canUmb&&(wet&&o.um<.8),m=2**OPT.umb;if(u!==has(o,'umb'))o.mask+=u?m:-m;const ps0=o.pose;if(u)o.pose=POSE.umb;else if(o.cv<.12&&o.pose===POSE.walk)o.pose=o.i%7===0?POSE.shop:POSE.stand;this.draw(o);o.pose=ps0}
  this.hi?.end();this.lo.end();this.fa?.end()}
 // 目前用量（三角形、繪製）
 // 近處細的模型給誰：離玩家近、又在鏡頭前面的先拿
 rank(x,z){this.fr++;if(!this.hi)return;const e=this.eye,/* 細的模型名額照上一格用量調，人車加起來壓在上限內 */N=Math.min(this.hi.n,this.hiN,this.q.lite?99:Math.max(6,Math.floor((188e3-this.report().tris+(this.hi.k||0)*this.hiT)/this.hiT))),L=[];for(const o of this.peds){if(!o.f)continue;const d=Math.hypot(o.x-x,o.z-z);if(d>this.nearR)continue;L.push([e?Math.min(d,Math.hypot(o.x-e[0],o.z-e[2])*1.1):d,o])}L.sort((a,b)=>a[0]-b[0]);for(let i=0;i<N&&i<L.length;i++)L[i][1].hq=this.fr}
 // 真公車優先：快碰到的示意車先淡出退場（看現在與 0.5、1 秒後）；兩台真公車疊住就讓離玩家遠的那台先退
 clash(dt){const B=this.cars.filter(o=>o.rb&&o.p&&!o.out);if(!B.length)return;const box=(a,b,m)=>{const c=Math.cos(a[2]),s=Math.sin(a[2]),dx=b[0]-a[0],dz=b[1]-a[1],C=Math.abs(Math.cos(b[2]-a[2])),S=Math.abs(Math.sin(b[2]-a[2]));return(a[3]+b[3]*C+b[4]*S)/2+m>Math.abs(dx*c+dz*s)&&(a[4]+b[3]*S+b[4]*C)/2+m>Math.abs(-dx*s+dz*c)},cur=o=>[o.x,o.z,o.a,o.L,o.W],fut=(o,t)=>{let p=o.p,s=o.s+o.v*t;if(s>p.len){const n=o.rb&&o.plan.length&&p.next.includes(o.plan[0])?o.plan[0]:(o.k==='bus'||o.k==='taxi')&&p.next.find(q=>q.out)||p.next[0];if(n){s-=p.len;p=n}}const q=this.pos(p,Math.min(s,p.len)),f=o.pull+o.lt+o.av;return[q[0]-Math.sin(q[2])*f,q[1]+Math.cos(q[2])*f,q[2],o.L,o.W]};
  for(const b of B){const b0=cur(b),b1=fut(b,.5),b2=fut(b,1);let hit=0;for(const o of this.cars){if(o===b||!o.p||o.out||Math.abs(o.x-b.x)>26||Math.abs(o.z-b.z)>26)continue;if(o.rb){if(o.i<b.i&&box(b0,cur(o),-.1)){hit=1;if((b.cl||0)>.3){const q=(o.dd??0)>(b.dd??0)?o:b;q.out=1;b.cl=0}}continue}const o0=cur(o);if(box(b0,o0,0)||o.p!==b.p&&b.v+o.v>.3&&(box(b1,fut(o,.5),0)||box(b2,fut(o,1),0)))o.out=1}b.cl=hit?(b.cl||0)+dt:0}}
 // 鏡頭看玩家的視線被擋多少：1＝完全看得到。給核心拉近鏡頭用（跟 Walls.cross 一樣回傳 0–1）；只算車，不算人
 camHit(px,pz,ox,oz,h=1.2){let best=1;const dx=ox-px,dz=oz-pz;for(const o of this.cars){if(!o.p||(o.fd??1)<.6||Math.abs(o.x-px)>14||Math.abs(o.z-pz)>14||o.k==='moto')continue;const c=Math.cos(o.a),s=Math.sin(o.a),f=q=>[q[0]*c+q[1]*s,-q[0]*s+q[1]*c],p=f([px-o.x,pz-o.z]),d=f([dx,dz]);let a=0,b=1;for(const[i,H]of[[0,o.L/2+.25],[1,o.W/2+.25]]){if(Math.abs(d[i])<1e-6){if(Math.abs(p[i])>H)b=-1;continue}const u=(-H-p[i])/d[i],v=(H-p[i])/d[i];a=Math.max(a,Math.min(u,v));b=Math.min(b,Math.max(u,v))}if(a<=b&&a>0&&a<best)best=a}return best}
 // 擋在鏡頭和玩家中間的車與人直接淡到看不見
 fade(dt,x,z){const e=this.eye,k=1-Math.exp(-dt*10);this.eyeT=(this.eyeT??9)+dt;const on=e&&this.eyeT<.5&&Math.hypot(e[0]-x,e[2]-z)<14&&e[1]<8,ex=on?e[0]:0,ez=on?e[2]:0,dx=x-ex,dz=z-ez,D=Math.hypot(dx,dz)||1;
  // 視線到物件的最近距離（水平），以及那一點的高度
  const hit=(ox,oz,a,L,W,H)=>{if(!on)return false;const c=Math.cos(a),s=Math.sin(a);if(Math.abs((ex-ox)*c+(ez-oz)*s)<L/2+.5&&Math.abs(-(ex-ox)*s+(ez-oz)*c)<W/2+.5&&e[1]<H+.4)return true;for(let i=1;i<=12;i++){const t=i/12*.9;for(const w of[-.45,0,.45]){const px=ex+dx*t-dz/D*w,pz=ez+dz*t+dx/D*w,y=e[1]+(.75-e[1])*t;if(y<H&&Math.abs((px-ox)*c+(pz-oz)*s)<L/2+.08&&Math.abs(-(px-ox)*s+(pz-oz)*c)<W/2+.08)return true}}return false};
  for(const o of this.cars){if(!o.p){o.fd=o.rb?0:1;o.out=0;o.nr=0;continue}const d=Math.hypot(o.x-x,o.z-z);let w=1,hd=d<15&&hit(o.x,o.z,o.a,o.L,o.W,o.k==='bus'?3.3:o.k==='moto'?1.75:1.5);/* 地圖邊界的圍籬前淡掉，不穿過去 */if(this.box){const b=this.box,m=o.L/2+5;o.gone=o.x<b[0]+m||o.z<b[1]+m||o.x>b[2]-m||o.z>b[3]-m;if(o.gone)w=0}if(on&&d<22){const c=Math.cos(o.a),s=Math.sin(o.a),u=Math.max(0,Math.abs((ex-o.x)*c+(ez-o.z)*s)-o.L/2),v=Math.max(0,Math.abs(-(ex-o.x)*s+(ez-o.z)*c)-o.W/2);if(Math.hypot(u,v)<(o.nr>0?1.9:1.3)&&e[1]<5)hd=true}/* 近鏡頭的不做半透明：擋到就整台不畫，讓開 0.35 秒後才回來 */o.nr=hd?.35:Math.max(0,(o.nr||0)-dt);if(o.out){w=0;if((o.fd??1)<.03){o.out=0;o.p=null;o.fd=1;continue}}if(o.nr>0)o.fd=0;else if(w&&on&&d<22&&!o.rb)o.fd=1;else o.fd=(o.fd??1)+(w-(o.fd??1))*k;if(o.fd>.985)o.fd=1}
  for(const o of this.peds){if(!o.f)continue;let w=1;const d=Math.hypot(o.x-x,o.z-z),hd=on&&(d<12&&hit(o.x,o.z,o.a||0,.42,.52,o.h*1.78)||o.h&&Math.hypot(o.x-ex,o.z-ez)<(o.nr>0?2.1:1.5));o.nr=hd?.35:Math.max(0,(o.nr||0)-dt);if(this.box){const b=this.box;if(o.x<b[0]+4||o.z<b[1]+4||o.x>b[2]-4||o.z>b[3]-4)w=0}if(o.nr>0)o.fd=0;else if(w&&on&&d<14)o.fd=1;else o.fd=(o.fd??1)+(w-(o.fd??1))*k;if(o.fd>.985)o.fd=1}}
 report(){const n=(m,k)=>(m.geometry.index.count/3)*k;let tr=0,dr=0;for(const k in this.m)if(this.m[k].count){tr+=n(this.m[k],this.m[k].count);dr++}for(const c_ of[this.hi,this.lo,this.fa])if(c_?.k){tr+=n(c_.m,c_.k);dr++}if(this.beam.visible){tr+=n(this.beam,this.beam.count);dr++}if(this.lab?.m.visible){tr+=n(this.lab.m,this.lab.m.count);dr++}return{tris:Math.round(tr),draws:dr+1}}}
// 號誌燈面
export class Signals{constructor(scene,sigs){const N=1200;this.s=[];const p=new Array(N*9).fill(0),col=new Array(N*9).fill(0);this.setSigs=s=>{this.s=s.slice(0,N);const a=this.pt.geometry.attributes.position;this.s.forEach((g,k)=>{for(let i=0;i<3;i++){const o=(1-i)*.45;a.setXYZ(k*3+i,g.x+g.nx*o-Math.cos(g.a)*.2,5.8,g.z+g.nz*o-Math.sin(g.a)*.2)}});a.needsUpdate=true;this.pt.geometry.setDrawRange(0,this.s.length*3);this.last=-1};const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('color',new T.Float32BufferAttribute(col,3));this.pt=new T.Points(g,new T.PointsMaterial({size:.62,vertexColors:true,map:M.glow.map,transparent:true,depthWrite:false,blending:T.AdditiveBlending}));this.pt.layers.enable(1);this.pt.frustumCulled=false;scene.add(this.pt);this.last=-1;this.setSigs(sigs)}
 update(t,life){const k=t*2|0;if(k===this.last)return;this.last=k;const a=this.pt.geometry.attributes.color;this.s.forEach((g,i)=>{const s=life.light(g.k,t);a.setXYZ(i*3,s==='r'?6:.05,s==='r'?.35:0,s==='r'?.2:0);a.setXYZ(i*3+1,s==='y'?6:.05,s==='y'?3:.03,0);a.setXYZ(i*3+2,0,s==='g'?5:.05,s==='g'?2.6:.03)});a.needsUpdate=true}}
