// 模組：機車與街道小物。機車三款（含雨衣車套）、公車站牌與候車亭、路名牌、變電箱、雙色筒、三角錐、行人倒數號誌、號誌桿、路燈桿（位置多為示意）
import * as T from 'three';import {Geo,rnd,rgb} from '../core/geo.js';import {U} from '../core/fx.js';
import CFG from '../../config.js';
export const id='street';
const K0=[.05,.05,.055],WB=[1,1,1];
// 側面輪廓拉成有厚度的殼；bev＝邊緣收圓
function hull(g,pts,wd,col,l=9,bev=0,z0=0){const t=T.ShapeUtils.triangulateShape(pts.map(p=>new T.Vector2(...p)),[]);let ar=0,cx=0,cy=0;pts.forEach((p,i)=>{const q=pts[(i+1)%pts.length];ar+=p[0]*q[1]-q[0]*p[1];cx+=p[0]/pts.length;cy+=p[1]/pts.length});const sg=ar>0?1:-1,wi=bev?wd*.3:wd/2,I=bev?pts.map(p=>[cx+(p[0]-cx)*(1-bev),cy+(p[1]-cy)*(1-bev)]):pts;
 for(const s of[1,-1]){const i0=g.p.length/3;for(const p of I)g.v(p[0],p[1],z0+s*wd/2,0,.2,s,0,0,col,l);for(const f of t){const[A,B,C]=f.map(i=>I[i]),o=(B[0]-A[0])*(C[1]-A[1])-(B[1]-A[1])*(C[0]-A[0])>0;o===s>0?g.i.push(i0+f[0],i0+f[1],i0+f[2]):g.i.push(i0+f[0],i0+f[2],i0+f[1])}}
 pts.forEach((p,i)=>{const j=(i+1)%pts.length,q=pts[j],L=Math.hypot(q[0]-p[0],q[1]-p[1])||1,n=[(q[1]-p[1])/L*sg,-(q[0]-p[0])/L*sg,0],F=(a,b,c,d,n)=>sg>0?g.quad(a,b,c,d,n,[0,0,1,1],col,l):g.quad(d,c,b,a,n,[0,0,1,1],col,l);F([...p,z0+wi],[...p,z0-wi],[...q,z0-wi],[...q,z0+wi],n);if(bev)for(const s of[1,-1]){const a=[...p,z0+wi*s],b=[...q,z0+wi*s],c=[...I[j],z0+wd/2*s],d=[...I[i],z0+wd/2*s],m=[n[0]*.7,n[1]*.7,s*.7];s>0?F(a,b,c,d,m):F(d,c,b,a,m)}})}
// 斷面放樣：rings 每圈同樣點數，法線取兩方向差的外積，曲面才會平順
const spw=(v,p)=>Math.sign(v)*Math.abs(v)**(2/p);
function loft(g,R,col,l=9,open){const m=R[0].length,n=R.length,b=g.p.length/3,sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],C=R.map(r=>r.reduce((a,p)=>[a[0]+p[0]/m,a[1]+p[1]/m,a[2]+p[2]/m],[0,0,0]));let fl=0;const N=[];
 for(let i=0;i<n;i++)for(let j=0;j<m;j++){const u=sub(R[i][(j+1)%m],R[i][(j+m-1)%m]),v=sub(R[Math.min(n-1,i+1)][j],R[Math.max(0,i-1)][j]),q=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]],L=Math.hypot(...q)||1,d=sub(R[i][j],C[i]);fl+=q[0]/L*d[0]+q[1]/L*d[1]+q[2]/L*d[2];N.push(q.map(x=>x/L))}
 const s=fl<0?-1:1;R.flat().forEach((p,k)=>g.v(p[0],p[1],p[2],N[k][0]*s,N[k][1]*s,N[k][2]*s,0,0,col,l));for(let i=0;i<n-1;i++)for(let j=0;j<m;j++){const k=(j+1)%m,A=b+i*m+j,B=b+i*m+k,D=b+(i+1)*m+j,E=b+(i+1)*m+k;s>0?g.i.push(A,B,E,A,E,D):g.i.push(A,E,B,A,D,E)}
 if(!open)for(const i of[0,n-1]){const d=sub(C[i],C[i?n-2:1]),L=Math.hypot(...d)||1,nn=d.map(x=>x/L),c=g.v(...C[i],...nn,0,0,col,l),e=g.p.length/3;for(const p of R[i])g.v(...p,...nn,0,0,col,l);const a=sub(R[i][0],C[i]),h=sub(R[i][1],C[i]),o=(a[1]*h[2]-a[2]*h[1])*nn[0]+(a[2]*h[0]-a[0]*h[2])*nn[1]+(a[0]*h[1]-a[1]*h[0])*nn[2]>0;for(let j=0;j<m;j++)o?g.i.push(c,e+j,e+(j+1)%m):g.i.push(c,e+(j+1)%m,e+j)}}
// 一圈超橢圓：c＝中心，a＝側面平面上的半軸向量，w＝半寬，p 越大越方
const oval=(c,a,w,p,m,z=0)=>Array.from({length:m},(_,j)=>{const t=(j+.5)/m*6.28319,k=spw(Math.cos(t),p);return[c[0]+a[0]*k,c[1]+a[1]*k,z+w*spw(Math.sin(t),p)]});
const along=(g,S,p,m,col,l,z=0)=>loft(g,S.map(([x,y,h,w,lean=0])=>oval([x,y],[lean,h],w,p,m,z)),col,l),upward=(g,S,p,m,col,l,z=0)=>loft(g,S.map(([y,x,d,w,lean=0])=>oval([x,y],[d,lean],w,p,m,z)),col,l);
const bead=(g,c,r,m,col,l,n=4)=>loft(g,Array.from({length:n+1},(_,i)=>{const t=(i+.35)/(n+.7)*3.1416;return oval([c[0]-Math.cos(t)*r[0],c[1]],[0,Math.sin(t)*r[1]],Math.sin(t)*r[2],2,m,c[2])}),col,l);
function rod(g,a,b,r,m,col,l){const d=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],L=Math.hypot(...d),t=d.map(x=>x/L),h=Math.abs(t[1])<.9?[0,1,0]:[1,0,0],X=(p,q)=>[p[1]*q[2]-p[2]*q[1],p[2]*q[0]-p[0]*q[2],p[0]*q[1]-p[1]*q[0]];let u=X(t,h);const k=Math.hypot(...u);u=u.map(x=>x/k);const v=X(t,u);loft(g,[a,b].map(c=>Array.from({length:m},(_,j)=>{const w=j/m*6.28319;return c.map((x,i)=>x+(u[i]*Math.cos(w)+v[i]*Math.sin(w))*r)})),col,l,m<4)}
// 輪胎有弧度、五爪輪圈；q 0 最細
function tyre(g,x,q){const n=[18,12,10][q],P=q===0?[[.165,.046],[.205,.056],[.238,.040],[.25,0],[.238,-.040],[.205,-.056],[.165,-.046]]:q===1?[[.18,.05],[.246,.034],[.246,-.034],[.18,-.05]]:[[.25,.045],[.25,-.045]],SV=[.52,.53,.54],at=(t,r,z)=>[x+Math.cos(t)*r,.25+Math.sin(t)*r,z];
 const b=g.p.length/3,m=P.length;for(let i=0;i<=n;i++)for(let j=0;j<m;j++){const t=i/n*6.28319,p=P[j],a=P[Math.max(0,j-1)],c=P[Math.min(m-1,j+1)],nr=a[1]-c[1],nz=c[0]-a[0],L=Math.hypot(nr,nz)||1;g.v(...at(t,p[0],p[1]),Math.cos(t)*nr/L,Math.sin(t)*nr/L,nz/L,0,0,K0)}for(let i=0;i<n;i++)for(let j=0;j<m-1;j++){const A=b+i*m+j,D=A+m;g.i.push(A,A+1,D+1,A,D+1,D)}
 for(const s of[1,-1]){const ring=(r0,r1,z,col,k,skip)=>{for(let i=0;i<k;i++){if(skip&&i%2)continue;const a=i/k*6.28319,e=(i+1)/k*6.28319,Q=[at(a,r0,z*s),at(e,r0,z*s),at(e,r1,z*s),at(a,r1,z*s)];(s>0?Q.reverse():Q);g.quad(...Q,[0,0,s],[0,0,1,1],col,12)}};if(q===2){ring(.15,.25,.045,[.06,.06,.065],n);ring(0,.15,.046,SV,n)}else{ring(.0,.17,.018,[.05,.05,.055],q?6:12);ring(.145,.182,.043,SV,n);ring(.035,.15,.036,SV,10,1);ring(0,.055,.05,[.30,.31,.32],6)}}}
/* 速克達。k 0 圓潤款：燈在龍頭上、車身渾圓；k 1 俐落款：雙燈在前殼、短風鏡、尾巴上翹
   q 0 鏡頭旁 14 公尺內、1 中距離與騎動中的車、2 最省。輪心 ±.62、坐墊與把手高度不可改，騎士靠它坐 */
function moto(k,q){const g=new Geo(),m=[14,7,5][q],s=k===1,p=s?3.4:2.5,GR=[.115,.12,.125],BK=[.045,.045,.05],ST=[.60,.61,.62],MT=[.30,.31,.32];tyre(g,-.62,q);tyre(g,.62,q);const pick=(S)=>q===2?S.filter((_,i)=>i%2===0||i===S.length-1):S;
 // 後車身、坐墊、踏板、前殼、前土除
 along(g,pick(s?[[-1.04,.80,.022,.04],[-.98,.785,.06,.085],[-.82,.735,.105,.135],[-.58,.655,.14,.165],[-.34,.565,.18,.160],[-.15,.505,.20,.130],[-.06,.47,.17,.10]]:[[-1.0,.70,.03,.05],[-.95,.695,.085,.115],[-.80,.665,.13,.165],[-.56,.61,.165,.185],[-.32,.55,.195,.170],[-.14,.50,.21,.135],[-.05,.47,.18,.10]]),p,m,WB,11);
 along(g,pick(s?[[-.93,.865,.018,.05],[-.86,.885,.045,.10],[-.62,.875,.055,.13],[-.46,.835,.06,.135],[-.26,.795,.058,.125],[-.10,.765,.05,.09],[-.03,.745,.02,.05]]:[[-.90,.80,.018,.06],[-.83,.822,.052,.12],[-.62,.822,.062,.148],[-.42,.800,.060,.145],[-.22,.785,.058,.125],[-.08,.765,.048,.09],[-.02,.75,.018,.05]]),3,m,BK,9);
 along(g,q===2?[[-.16,.30,.05,.16],[.44,.31,.05,.15]]:[[-.18,.30,.045,.15],[-.06,.285,.045,.175],[.24,.285,.045,.175],[.42,.32,.055,.15]],5,q?6:10,GR,9);
 upward(g,pick(s?[[.27,.48,.05,.09],[.40,.515,.085,.155],[.56,.53,.115,.185],[.70,.50,.12,.19],[.84,.43,.09,.175],[.96,.365,.05,.12],[1.0,.35,.025,.07]]:[[.27,.47,.05,.10],[.40,.495,.075,.175],[.58,.475,.085,.205],[.76,.425,.08,.205],[.90,.375,.065,.175],[.98,.345,.05,.12],[1.01,.335,.03,.07]]),p,m,WB,11);
 {const S=q===0?[20,48,78,108,138,160]:q===1?[28,75,120,158]:[35,140];loft(g,S.map((d,i)=>{const t=d/57.2958,e=i===0||i===S.length-1?.55:1;return oval([.62+Math.cos(t)*.297,.25+Math.sin(t)*.297],[Math.cos(t)*.022,Math.sin(t)*.022],.078*e,3,q?4:8)}),s?GR:WB,s?9:11)}
 // 龍頭：燈殼、把手、後照鏡
 if(s)along(g,pick([[.22,1.035,.02,.06],[.28,1.045,.045,.15],[.36,1.045,.05,.16],[.43,1.03,.03,.10]]),3,m,GR,9);else along(g,pick([[.18,1.03,.025,.06],[.24,1.05,.065,.15],[.33,1.058,.085,.175],[.42,1.045,.08,.145],[.475,1.03,.055,.09]]),2.4,m,WB,11);
 if(q===2){g.box(.29,1.05,0,.035,.035,.64,0,BK);return g.build()}
 const t=q?4:7;for(const e of[1,-1]){rod(g,[.29,1.055,.13*e],[.255,1.055,.34*e],.019,t,BK);rod(g,[.29,1.09,.19*e],[.262,1.245,.285*e],.007,3,BK,12);bead(g,[.258,1.275,.305*e],[.022,.05,.075],q?6:10,BK,11,q?2:4);if(!q){rod(g,[.315,1.05,.17*e],[.315,1.045,.31*e],.007,4,MT,12);bead(g,[.236,1.275,.305*e],[.004,.04,.062],8,[.62,.68,.72],12,2)}}
 // 燈具
 if(s)for(const e of[1,-1])bead(g,[.585,.70,.075*e],[.05,.030,.062],q?6:10,[.86,.89,.90],12,q?2:4);else bead(g,[.462,1.04,0],[.035,.055,.085],q?7:12,[.90,.92,.92],12,q?2:4);
 for(const e of[1,-1])bead(g,s?[.52,.82,.13*e]:[.475,.80,.15*e],[.03,.022,.04],q?4:8,[.80,.32,.05],11,2);
 bead(g,s?[-1.02,.77,0]:[-.985,.685,0],[.035,.035,.10],q?5:10,[.55,.02,.015],11,q?2:4);
 // 車牌（空白）、後土除、扶手、傳動箱、排氣管
 rod(g,[-.93,.56,0],[-1.02,.30,0],.035,q?3:6,BK);g.box(-1.045,.36,0,.012,.15,.26,0,[.84,.84,.81]);
 for(const e of[1,-1])rod(g,s?[-.66,.86,.15*e]:[-.62,.79,.165*e],s?[-.99,.90,.10*e]:[-.97,.80,.11*e],.013,q?3:6,MT,12);rod(g,s?[-.99,.90,-.10]:[-.97,.80,-.11],s?[-.99,.90,.10]:[-.97,.80,.11],.013,q?3:6,MT,12);
 along(g,q?[[-.80,.26,.04,.04],[-.62,.26,.085,.05],[-.22,.30,.055,.04]]:[[-.82,.255,.03,.03],[-.74,.255,.075,.045],[-.58,.26,.09,.05],[-.36,.285,.075,.05],[-.18,.30,.045,.04]],2.6,q?6:10,MT,12,.145);
 along(g,q?[[-1.0,.385,.045,.035],[-.55,.30,.05,.04]]:[[-1.03,.39,.035,.03],[-1.0,.385,.052,.042],[-.72,.335,.058,.048],[-.52,.295,.045,.04],[-.44,.27,.02,.02]],2.4,q?6:10,s?[.16,.16,.17]:ST,12,-.165);
 if(!q){rod(g,[-.46,.27,-.16],[-.24,.24,-.08],.016,6,ST,12);rod(g,[-.72,.33,-.215],[-.98,.385,-.212],.014,5,ST,12);for(const e of[1,-1]){rod(g,[.45,.56,.075*e],[.62,.25,.075*e],.018,7,MT,12);rod(g,[-.62,.25,.10*e],[-.70,.60,.12*e],.022,7,BK)}rod(g,[-.30,.24,.10],[-.26,.02,.17],.012,5,MT,12);rod(g,[.33,.75,0],[.30,.72,0],.018,5,MT,12);
  // 踏板止滑條、坐墊縫線、前殼開口
  for(let i=0;i<4;i++)g.box(-.02+i*.09,.33,0,.025,.006,.26,0,BK);g.box(-.44,s?.862:.852,0,.012,.02,.27,0,[.13,.13,.14]);upward(g,[[.46,.385,.012,.13],[.86,.318,.012,.13]],4,8,BK,9);if(!s)g.box(.572,.47,0,.02,.05,.14,0,BK)}
 if(s)upward(g,q?[[1.05,.41,.01,.12],[1.24,.32,.006,.07]]:[[1.05,.415,.010,.12],[1.15,.375,.008,.115],[1.24,.325,.005,.07]],3,q?5:10,[.10,.12,.13],11);
 return g.build()}
// 雨衣車套：斷面順著後照鏡、坐墊起伏，下襬不齊
function cover(q){const g=new Geo(),m=q?9:18;tyre(g,-.62,q);tyre(g,.62,q);loft(g,[[-1.05,.62,.10,.10],[-.96,.92,.15,.21],[-.70,.95,.17,.26],[-.35,.89,.17,.28],[-.05,.90,.18,.29],[.14,1.14,.27,.31],[.27,1.31,.34,.31],[.38,1.20,.28,.29],[.60,.90,.17,.22],[.82,.66,.12,.15],[.92,.50,.07,.10]].filter((_,i)=>!q||i%2===0).map(([x,y,wt,wb],i)=>Array.from({length:m},(_,j)=>{const t=j/(m-1),a=(t-.5)*2,h=Math.abs(a),hem=.17+.08*rnd(i*7+j*3)*(h>.85?1:0),e=1-h**2.6,w=wt+(wb-wt)*(1-e),f=q?0:.012*Math.sin(j*2.4+i*1.7);return[x+f,hem+(y-hem)*e**.62,Math.sign(a)*w*Math.min(1,h**.55*1.05)+f]})),WB,9);return g.build()}
// 行人車流、共用：參數與尺寸不可改
export const scooterGeo=lo=>moto(0,lo?2:1);
// 遠處：圓輪（含胎面與輪圈）、車尾、坐墊、踏板、前殼、龍頭都分得出來
function far(lo){const g=new Geo(),TY=[.022,.022,.025],n=lo?7:9;for(const x of[-.62,.62]){const P=(i,r,z)=>[x+Math.cos(i/n*6.28319)*r,.25+Math.sin(i/n*6.28319)*r,z],fan=(r,z,m,k,col)=>{const b=g.p.length/3,s=Math.sign(z);for(let i=0;i<m;i++)g.v(...P(i*k,r,z),0,.1,s,0,0,col,11);for(let i=1;i<m-1;i++)s>0?g.i.push(b,b+i,b+i+1):g.i.push(b,b+i+1,b+i)};
  for(const z of[.045,-.045]){fan(.25,z,n,1,TY);fan(.15,z*1.12,5,n/5,[.42,.43,.44])}for(let i=0;i<n;i++){const t=(i+.5)/n*6.28319;g.quad(P(i,.25,.045),P(i,.25,-.045),P(i+1,.25,-.045),P(i+1,.25,.045),[Math.cos(t),Math.sin(t),0],[0,0,1,1],TY)}}
 hull(g,[[-1.0,.70],[-.86,.79],[-.12,.72],[-.06,.36],[-.34,.36],[-.62,.53]],.32,WB,11);hull(g,[[.30,.30],[.40,.95],[.55,.84],[.98,.40],[.92,.34],[.62,.52]],.34,WB,11);
 hull(g,[[-.90,.79],[-.80,.875],[-.12,.82],[-.05,.73]],.27,K0,9);if(!lo){g.box(.14,.27,0,.52,.06,.30,0,[.115,.12,.125]);g.box(-1.0,.66,0,.05,.07,.18,0,[.55,.02,.015])}g.box(.33,.95,0,.20,.17,.26,0,WB,11);g.box(.28,1.04,0,.04,.05,.66,0,K0);return g.build()}
const DK=[.13,.14,.14],CL=['#6f7672','#5b625f','#1d1f1e','#2d6f9e','#5d7a68','#4d6657','#6b8a76','#59645f','#5f7f6d','#8a6a55','#77756f','#d8b13a'].map(rgb),OR=[.86,.20,.03],PW=[.86,.86,.83],SS=[.62,.64,.65],BOX=['#66786c','#7d8580','#8b8878','#5f7f86'].map(rgb),MR=rgb('#a32a22'),MG=rgb('#2c6a48');
const cone=(g,x,z,a)=>{g.box(x,0,z,.38,.035,.38,a,K0);const R=[[.035,.15],[.27,.105],[.42,.075],[.70,.028]];for(let j=0;j<3;j++)for(let i=0;i<6;i++){const t=i*1.0472,e=t+1.0472,m=(t+e)/2,P=(t,k)=>[x+Math.cos(t)*R[k][1],R[k][0],z+Math.sin(t)*R[k][1]];g.quad(P(e,j),P(t,j),P(t,j+1),P(e,j+1),[Math.cos(m),.2,Math.sin(m)],[0,0,1,1],j===1?PW:OR)}};
// 一叢葉子：每片兩折、兩面都看得到
export function leaves(g,x,y,z,n,R,H,k,base=[.13,.25,.08]){base=base.map(v=>v*.55);for(let j=0;j<n;j++){const e=j*2.4+rnd(k+j*3)*.8,r=R*(.6+.6*rnd(k+j*7)),up=H*(.45+.65*rnd(k+j*5))*(1-.35*(j%3)/2),w=R*(.22+.16*rnd(k+j)),c=Math.cos(e),s=Math.sin(e),t=.65+.75*rnd(k+j*11),col=base.map(v=>v*t),P=(d,h,o)=>[x+c*d-s*o,y+h,z+s*d+c*o],A=P(.02,0,0),B=P(r*.5,up*.8,w),C=P(r,up*(.7+.3*rnd(k+j*9)),0),D=P(r*.5,up*.8,-w),N=[-c*.3,.9,-s*.3];g.quad(A,B,C,D,N,[0,0,1,1],col,9);g.quad(A,D,C,B,N,[0,0,1,1],col,9)}}
export function prop(g,t,x,z,a,h,lite){const P=(u,v)=>[x+Math.cos(a)*u-Math.sin(a)*v,z+Math.sin(a)*u+Math.cos(a)*v],B=(u,v,y,w,hh,d,col,l,r,da=0)=>{const p=P(u,v);g.box(p[0],y,p[1],w,hh,d,a+da,col,l,r)};
 if(t===0){B(0,0,0,.09,2.75,.09,SS,12);B(.24,0,1.5,.46,1.12,.07,PW);B(.24,0,2.36,.48,.32,.09,CL[3]);for(const s of[1,-1]){B(.24,.045*s,1.56,.36,.62,.01,[.60,.67,.70]);if(!lite)for(let i=0;i<3;i++)B(.24,.052*s,1.64+i*.17,.28,.05,.006,[.25,.32,.38])}}
 else if(t===1){const c=BOX[h*4|0],d=c.map(v=>v*.8);B(0,0,0,1.55,.16,.9,[.44,.43,.41]);B(0,0,.16,1.36,1.2,.7,c);B(0,0,1.36,1.46,.05,.8,d);B(0,0,1.41,1.3,.04,.64,c);for(const u of[-.70,.70])B(u,0,.17,.02,1.16,.66,c.map(v=>v*.62));for(const u of[-.712,.712])for(let i=0;i<3;i++)B(u,0,.95+i*.09,.008,.035,.42,c.map(v=>v*.3));if(lite)for(const s of[1,-1]){for(const u of[-.62,0,.62])B(u,.352*s,.26,.022,1.0,.008,c.map(v=>v*.45));B(.08,.356*s,.70,.035,.16,.016,DK)}else for(const s of[1,-1])for(const u of[-.33,.33]){B(u,.352*s,.24,.62,1.04,.012,c.map(v=>Math.min(1,v*1.12)));for(let i=0;i<4;i++)B(u,.361*s,1.0+i*.055,.40,.022,.012,d);B(u-.22*Math.sign(u),.364*s,.66,.035,.17,.02,DK);if(u*s>0)B(u,.361*s,.72,.18,.16,.004,[.80,.60,.10])}
  if(h>.86)for(const u of[-1.1,1.1])cone(g,...P(u,.1),a)}
 else if(t===2){for(const u of[-.24,.24]){B(u,0,.08,.42,.86,.4,u<0?CL[7]:CL[8]);B(u,0,.94,.46,.07,.44,DK);B(u,-.205,.72,.28,.12,.012,[.03,.03,.03])}
  if(h>.72)for(const[u,c]of[[1.15,MR],[1.75,MG]]){B(u,0,0,.40,.14,.34,DK);B(u,0,.14,.52,1.02,.44,c);B(u,0,1.16,.46,.08,.38,c.map(v=>v*1.08));B(u,0,1.24,.34,.05,.28,c);for(const s of[1,-1]){B(u,.222*s,.96,.32,.05,.012,K0);if(!lite){B(u,.222*s,.86,.36,.03,.03,c.map(v=>v*.7));B(u,.222*s,.42,.30,.24,.008,PW)}}}}
 else if(t===3){const n=2+(h*3|0);for(let k=0;k<n;k++){const p=P((k-(n-1)/2)*.62,(rnd(h*1e6+k|0)-.5)*.2),s=.8+rnd(h*9e5+k*7|0)*.5;g.box(p[0],0,p[1],.4*s,.36*s,.4*s,a+k*.3,k%2?CL[9]:CL[10]);g.box(p[0],.355*s,p[1],.34*s,.01,.34*s,a+k*.3,[.10,.07,.05]);leaves(g,p[0],.34*s,p[1],lite?6:16,.34*s,.62*s,(h*1e5|0)+k*17,k%2?[.15,.24,.09]:[.10,.22,.10])}}
 else{B(0,0,0,.12,3.05,.12,[.50,.53,.52],12);B(0,0,2.18,.22,.86,.44,K0);B(-.20,0,2.98,.26,.04,.44,K0);B(-.20,0,2.56,.18,.03,.40,K0);B(0,0,1.05,.2,.28,.16,CL[11]);B(-.105,0,1.14,.012,.08,.08,[.75,.06,.04])}}
// 候車亭：只在找得到路邊、不壓到房子時才放
function shelter(g,x,z,a,s,lite){const P=(u,v)=>[x+Math.cos(a)*u-Math.sin(a)*v*s,z+Math.sin(a)*u+Math.cos(a)*v*s],B=(u,v,y,w,h,d,col,l,r)=>{const p=P(u,v);g.box(p[0],y,p[1],w,h,d,a,col,l,r)},F=[.34,.37,.38];
 for(const u of[-1.9,1.9])B(u,.62,0,.09,2.45,.09,F,12);B(0,.1,2.45,4.3,.1,1.5,[.55,.58,.58],12);{const o=[[-2.1,-.6],[2.1,-.6],[2.1,.8],[-2.1,.8]].map(p=>P(...p));g.poly([o],2.44,[.80,.82,.80],9,0,.1,true)}B(0,.05,2.40,3.6,.035,.09,[.95,.97,1],10,1.2);
 B(-.35,.66,.45,2.9,.05,.05,F,12);B(-.35,.66,2.1,2.9,.05,.05,F,12);if(!lite)for(let i=0;i<4;i++)B(-1.65+i*.86,.66,.45,.035,1.65,.035,F,12);B(-.35,.68,.5,2.86,.5,.02,[.50,.60,.62]);
 B(-.45,.34,.44,2.3,.05,.36,[.58,.42,.26]);for(const u of[-1.35,.45])B(u,.34,0,.06,.44,.3,F,12);B(1.55,.1,.25,.14,1.95,1.15,F);for(const e of[-1,1])B(1.55+.078*e,.1,.34,.01,1.75,1.0,[.88,.90,.86],10,.75)}
let G_,ped;const act=new Set();
export function init(ctx){const{q,scene}=CTX=ctx;NR=q.phone?34:36;G_=q.phone?[moto(0,1),moto(1,1),cover(1),moto(0,2),moto(1,2),far(1)]:q.lite?[0,0,0,0,0,0,far(1)]:[moto(0,1),moto(1,1),cover(1),moto(0,0),moto(1,0),cover(0),far(1)];
 // 行人號誌面板：一次繪製。上半紅人或倒數秒數，下半綠人走路；秒數跟車輛號誌同一個時鐘
 const g=new T.PlaneGeometry(.40,.80);g.rotateY(-Math.PI/2);g.translate(-.116,2.61,0);const ph=new T.InstancedBufferAttribute(new Float32Array(240),1);g.setAttribute('ph',ph);
 ped=new T.InstancedMesh(g,new T.ShaderMaterial({uniforms:{uTime:U.uTime,uNight:U.uNight},vertexShader:'attribute float ph;varying vec2 v;varying float p,d;void main(){v=uv;p=ph;vec4 q=viewMatrix*instanceMatrix*vec4(position,1.);d=-q.z;gl_Position=projectionMatrix*q;}',fragmentShader:`varying vec2 v;varying float p,d;uniform float uTime,uNight;
float cap(vec2 q,vec2 a,vec2 b,float r){vec2 e=b-a;return length(q-a-e*clamp(dot(q-a,e)/dot(e,e),0.,1.))-r;}
float man(vec2 q,float w){float s=sin(w)*.16,m=length(q-vec2(0.,.31))-.075;m=min(m,cap(q,vec2(0.,.17),vec2(0.,-.04),.07));m=min(m,cap(q,vec2(0.,-.06),vec2(s,-.36),.04));m=min(m,cap(q,vec2(0.,-.06),vec2(-s,-.36),.04));m=min(m,cap(q,vec2(0.,.18),vec2(-s*.9-.03,-.03),.03));return min(m,cap(q,vec2(0.,.18),vec2(s*.9+.03,-.03),.03));}
float seg(vec2 q,int n){float m=9.;bool z=n!=1&&n!=4,r=n!=5&&n!=6;if(z)m=min(m,cap(q,vec2(-.09,.26),vec2(.09,.26),.03));if(n!=0&&n!=1&&n!=7)m=min(m,cap(q,vec2(-.09,0.),vec2(.09,0.),.03));if(z&&n!=7)m=min(m,cap(q,vec2(-.09,-.26),vec2(.09,-.26),.03));if(r)m=min(m,cap(q,vec2(.12,.23),vec2(.12,.03),.03));if(n!=2)m=min(m,cap(q,vec2(.12,-.03),vec2(.12,-.23),.03));if(n==0||n>3&&n!=7)m=min(m,cap(q,vec2(-.12,.23),vec2(-.12,.03),.03));if(n==0||n==2||n==6||n==8)m=min(m,cap(q,vec2(-.12,-.03),vec2(-.12,-.23),.03));return m;}
void main(){float c=mod(uTime+floor(p*.5)*7.+mod(p,2.)*30.,60.),go=step(c,26.);vec2 q=vec2(v.x-.5,fract(v.y*2.)-.5);float up=step(.5,v.y),m=9.;vec3 k=vec3(0.);
 if(up>.5){k=go>.5?vec3(1.,.42,.05):vec3(1.,.07,.03);if(go>.5){int n=int(ceil(26.-c));m=min(seg(q+vec2(.2,0.),n/10),seg(q-vec2(.2,0.),n-n/10*10));}else m=man(q,.35);}else if(go>.5){k=vec3(.05,1.,.45);m=man(q,uTime*(c>19.?9.:5.));}
 float aa=.012+fwidth(q.x),l=1.-smoothstep(-aa,aa,m);vec2 e=abs(fract(v*vec2(20.,40.))-.5);l*=mix(.55+.45*step(max(e.x,e.y),.36),.85,smoothstep(4.,12.,d));gl_FragColor=vec4(mix(vec3(.012),k*mix(1.5,2.6,uNight),l),1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`}),240);ped.count=0;ped.frustumCulled=false;scene.add(ped);
 // 精細機車全域共用網格：14 公尺內最細（最多 16 台）、36 公尺內中等，其餘用簡化車；沒有車的網格不會多一次繪製
 FAR_=G_.at(-1);if(!q.lite||q.phone){// 車身才吃每台自己的顏色；車牌、燈、坐墊、輪胎維持原色
  const vc=CTX.M.vc,mt=vc.clone();mt.onBeforeCompile=(s,r)=>{vc.onBeforeCompile(s,r);s.vertexShader=s.vertexShader.replace('#include <color_vertex>','#include <color_vertex>\n#ifdef USE_INSTANCING_COLOR\nif(color.r<.95)vColor.rgb=color.rgb;\n#endif')};mt.customProgramCacheKey=()=>vc.customProgramCacheKey()+'-bike';CTX.M.bike=mt;
  near=G_.slice(0,-1).map((g,i)=>{const m=new T.InstancedMesh(g,mt,q.phone?30:i<3?260:16);m.instanceColor=new T.InstancedBufferAttribute(new Float32Array(780),3);m.count=0;m.castShadow=!q.phone||i<3;m.receiveShadow=true;m.frustumCulled=false;scene.add(m);return m});
  ped.onBeforeRender=(_,__,cam)=>{const p=cam.position;if(p.y<0||busy||!dirty&&Math.hypot(p.x-cx,p.z-cz)<6)return;busy=1;dirty=0;cx=p.x;cz=p.z;const low=p.y<40;setTimeout(()=>{busy=0;sort(low)})}}}
let NR=36,FAR_=null,near=[],busy=0,dirty=0,cx=1e9,cz=1e9,CTX;const Z0=new T.Matrix4().makeScale(0,0,0),mx=new T.Matrix4(),eu=new T.Euler(),qa=new T.Quaternion(),pv=new T.Vector3(),sv=new T.Vector3(),co=new T.Color();
// 手機：最近 6 台（28 公尺內）用中等模型，46 公尺內其餘用省面但有曲面的那款
function top6(){const o=[];for(const c of act)for(const a of c.store?.L||[]){const d=Math.hypot(a[0]-cx,a[2]-cz);if(d<28&&a[6]<2)o.push(d)}o.sort((a,b)=>a-b);return o[5]??28}
function sort(low){const n=[0,0,0,0,0,0],ph=CTX.q.phone,cut=ph?top6():0;for(const c of act){const s=c.store;if(!s?.L||!s.scL)continue;let ch=0;s.L.forEach((a,i)=>{const d=Math.hypot(a[0]-cx,a[2]-cz),hi=a[6]+3,k=ph?(a[6]<2&&d>cut?hi:a[6]):near.length>3&&d<14&&n[hi]<16?hi:a[6],on=low&&n[k]<near[0].instanceMatrix.count&&d<NR;if(!on&&!s.on[i])return;mx.compose(pv.set(a[0],a[1],a[2]),qa.setFromEuler(eu.set(0,-a[3],0)),sv.setScalar(a[4]));if(on){near[k].setMatrixAt(n[k],mx);near[k].setColorAt(n[k]++,co.set(a[5]))}if(on!==!!s.on[i]){s.on[i]=on?1:0;s.scL.setMatrixAt(i,on?Z0:mx);ch=1}});if(ch)s.scL.instanceMatrix.needsUpdate=true}near.forEach((m,k)=>{m.count=n[k];m.instanceMatrix.needsUpdate=m.instanceColor.needsUpdate=true})}
const m4=new T.Matrix4(),v3=new T.Vector3();function refill(){let n=0;const a=ped.geometry.attributes.ph;for(const c of act)for(const s of c.store.ped||[]){if(n>=240)break;ped.setMatrixAt(n,m4.makeRotationY(-s[2]).setPosition(v3.set(s[0],0,s[1])));a.setX(n++,s[3])}ped.count=n;ped.instanceMatrix.needsUpdate=true;a.needsUpdate=true}
export function base(ctx,c){c.sig=c.D.s.map(m=>{const[x,z]=c.at(m),a=m[2]/1000,arm=m[3]/100,nx=-Math.sin(a),nz=Math.cos(a);return{x:x-nx*(arm-.7),z:z-nz*(arm-.7),a,k:m[4],nx,nz,px:x,pz:z,arm}});c.lamps=c.D.l.map(m=>{const p=c.at(m),a=m[2]/1000;return[p[0]+Math.cos(a)*2.2,m[3]/10,p[1]+Math.sin(a)*2.2]})}
// 台灣路上最多的幾種車色；最後一組給雨衣車套
const SC=['#e2e4e2','#1d1f22','#7f8688','#26282b','#8c1f1f','#f0efe9','#24406b','#c9c1ae','#4f5f58','#a9afb0','#d3d5d3','#6d7f8c'],CV=['#aab0b2','#8f979b','#3f5f86','#7f8a72','#b7b2a4'];
// 停車格整排重排：同一排一起斜、間距約 0.7 公尺、每台角度略不同
function rows(c,lite){const A=c.D.ps.map(m=>[...c.at(m),m[2]/1000]),o=[];const flush=r=>{if(r.length<2){if(r[0]&&rnd(r[0][0]*7|0)<.8)o.push([r[0][0],0,r[0][1],r[0][2]+Math.PI/2+.1]);return}const a=r[0],b=r.at(-1),L=Math.hypot(b[0]-a[0],b[1]-a[1]),sd=Math.abs(a[0]*31+a[1]*17|0),t=(rnd(sd)-.5)*.8,n=Math.max(2,Math.round(L/(lite?1.25:.66)/(1+Math.abs(t)*.25)));for(let i=0;i<=n;i++){const e=rnd(sd+i*13);if(e<.1)continue;const f=Math.max(0,Math.min(1,(i+(rnd(sd+i*3)-.5)*.22)/n)),v=(rnd(sd+i*7)-.5)*.22,h=r[0][2];o.push([a[0]+(b[0]-a[0])*f-Math.sin(h)*v,0,a[1]+(b[1]-a[1])*f+Math.cos(h)*v,h+Math.PI/2+t+(rnd(sd+i*5)-.5)*.2+(e>.93?Math.PI:0)])}};
 let r=[];for(const p of A){const l=r.at(-1);if(l&&(Math.hypot(p[0]-l[0],p[1]-l[1])>1.35||Math.abs(Math.sin(p[2]-l[2]))>.3||r.length>13)){flush(r);r=[]}r.push(p)}if(r.length)flush(r);return o}
// 騎樓邊的機車：柱與柱之間停一小排，小吃店、五金行門口留空
function arcade(c,lite){const o=[];for(const s of c.store.front||[]){if(!s.arcade||!s.fronts||s.L<5)continue;const np=s.np,w=s.L/np,A=Math.atan2(s.uz,s.ux);for(let k=0;k<np;k++){const sd=s.sd*3+s.i*41+k*7,f=s.fronts.find(f=>(k+.5)*w<s.i0+(f.k+f.w)*s.bw),busy=!f||f.ty===1||f.ty===2||f.ty===4;if(rnd(sd)>(busy?.12:.62)||lite&&k%2)continue;const n=Math.floor((w-1.1)/.68),t=(rnd(sd+1)-.5)*.9,out=rnd(sd+2)<.5?0:Math.PI;for(let i=0;i<n;i++){if(rnd(sd+i*11+3)<.22)continue;const u=k*w+.62+(i+.5)*(w-1.24)/n,v=-.95+(rnd(sd+i*5)-.5)*.16;o.push([s.p[0]+s.ux*u+s.nx*v,s.fy,s.p[1]+s.uz*u+s.nz*v,A+Math.PI/2+out+t+(rnd(sd+i)-.5)*.16])}}}return o}
export function*detail(ctx,c,out){let tk=performance.now();const late=()=>performance.now()-tk>3;const V=out.vc,lite=ctx.q.lite,st=c.store;st.ped=[];for(const m of c.D.pr){if(late()){yield;tk=performance.now()}const[x,z]=c.at(m),a=m[2]/1000,h=Math.min(rnd(m[0]*3+m[1]),(m[3]===1||m[3]===2)&&[...c.D.ps,...c.D.t].some(b=>Math.hypot(b[0]-m[0],b[1]-m[1])<320)?.7:1);prop(V,m[3],x,z,a,h,lite);
  if(m[3]===4){let b=40,k=0;for(const s of ctx.idx.stops||[]){if(s[3]<0||Math.abs(Math.cos(s[2]-a))<.7)continue;const d=Math.hypot(s[0]-x,s[1]-z);if(d<b){b=d;k=s[3]}}st.ped.push([x,z,a,k])}
  if(m[3]===0&&h>.35){let b=16,q=null;for(const r of c.roads)if(r.cl>1)for(let i=1;i<r.p.length;i++){const A=r.p[i-1],B=r.p[i],dx=B[0]-A[0],dz=B[1]-A[1],l=dx*dx+dz*dz||1,t=Math.max(0,Math.min(1,((x-A[0])*dx+(z-A[1])*dz)/l)),ex=x-A[0]-dx*t,ez=z-A[1]-dz*t,d=Math.hypot(ex,ez);if(d<b){b=d;q=[Math.atan2(dz,dx),ex,ez,ex*-dz+ez*dx>0?r.R[i]:r.L[i]]}}
   if(q&&b>q[3]+.3){const[A,ex,ez,w]=q,s=-Math.sin(A)*ex+Math.cos(A)*ez>0?1:-1,k=Math.max(0,w+1.15-b),cx=x-Math.sin(A)*s*k+Math.cos(A)*2.7,cz=z+Math.cos(A)*s*k+Math.sin(A)*2.7,p=ctx.walls.push(cx,cz,2.2);if(Math.hypot(p[0]-cx,p[1]-cz)<.01)shelter(V,cx,cz,A,s,lite)}}}
 for(const m of c.D.l){if(late()){yield;tk=performance.now()}const[x,z]=c.at(m),a=m[2]/1000,h=m[3]/10,p=u=>[x+Math.cos(a)*u,z+Math.sin(a)*u],q=p(1.1),e=p(2.2);V.box(x,0,z,.15,h,.15,a,CL[0]);if(!lite)V.box(x,0,z,.26,.55,.26,a,CL[1]);V.box(q[0],h-.1,q[1],2.4,.08,.08,a,CL[0]);V.box(e[0],h-.2,e[1],.75,.1,.26,a,[1,.78,.45],10,3.2)}
 for(const s of c.sig){const A=Math.atan2(s.nz,s.nx);V.box(s.px,0,s.pz,.2,6.2,.2,0,CL[1]);V.box(s.px-s.nx*s.arm/2,5.9,s.pz-s.nz*s.arm/2,s.arm,.13,.13,A,CL[1]);V.box(s.x,5.55,s.z,1.5,.5,.3,A,CL[2]);
  // 路名牌：綠底白框，不寫字
  for(const[y,d]of[[3.15,0],[3.62,Math.PI/2]]){const X=s.px+Math.cos(A+d)*.72,Z=s.pz+Math.sin(A+d)*.72;V.box(X,y,Z,1.32,.40,.035,A+d,PW);V.box(X,y+.03,Z,1.26,.34,.045,A+d,[.01,.20,.10])}}
 // 巷口、店門口佔位的三角錐
 for(const s of st.front||[])if(s.fronts&&!s.arcade&&rnd(s.sd+s.i*19)<(lite?.03:.10)){const f=s.fronts[0],u=(f.k+f.w/2)*s.bw;for(const e of[-.6,.6])cone(V,s.p[0]+s.ux*(u+e)+s.nx*1.1,s.p[1]+s.uz*(u+e)+s.nz*1.1,e)}
 yield;const R1=rows(c,lite);yield;const R2=arcade(c,lite);yield;const all=[];for(const p of[...R1,...R2]){// 預留 101 起點及手機、電腦鏡頭後方的空間
 const [x,z]=CFG.views[5];
 if(Math.hypot(p[0]-x,p[2]-z)<12)continue;
 const kk=Math.abs(p[0]*97+p[2]*531|0),e=rnd(kk),k=e<.09?2:e<.34?1:0,a=[...p,.95+e*.09,(k===2?CV:SC)[rnd(kk*7+3)*(k===2?5:12)|0],k];all.push(a)}
 st.L=all;st.on=new Uint8Array(all.length);st.scL=out.inst(FAR_,ctx.M.bike?'bike':'vc',all,{recv:true});act.add(c);dirty=1;refill()}
export function undetail(ctx,c){if(c.store)c.store.L=c.store.scL=null;if(act.delete(c)){dirty=1;refill()}}
