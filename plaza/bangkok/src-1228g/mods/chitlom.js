 
 
import {T,U,U0,rnd,DK,B,F,material,signs} from './kit.js';import {M} from '../core/materials.js';import * as P from './parts.js';import * as Z from './flavor.js';import * as Q5 from './corner.js';import LOOK from '../../cities-1228g/blocks-chitlom.js';import {CITY} from '../core/city.js';import {LOCAL,P as QS} from '../core/env.js';
import {createWalk, drawStairs} from './skywalk.js';
export const id='chitlom';
 
export const ORIGIN={lat:13.744,lon:100.5438};
 
export const RAIL={line:[[-560,-86],[-396,-60],[-330,-48],[-213,-33],[-154,-23.5],[-7,2.5],[120,24.5],[234,47],[300,60],[560,107]],y:12,w:9,span:35};
 
 
export const ROAD={line:[[379.1,79.5],[272.4,60.4],[139.7,36.6],[83.1,26.5],[-73.9,-.4],[-211.6,-24.6],[-345.8,-47]]};
 
export const LANG=[[4.3,12.7],[-9.8,98.3],[-18.3,146.8],[-31.3,224.5],[-41,284]];
export const STAIRS=[[-206,-21.1,-180.7,-16.1],[-162.2,-38.4,-177,-40.8],[-278.5,-59.5,-268.4,-57.6,1],[-259.3,-56,-268.4,-57.6],[-282.8,-34.4,-272.5,-32.5],[-263.1,-31,-272.5,-32.5],[-386,-164,-387,-156],[-356,-160,-357,-152]];
 
export const PLAZA=[[-437.6,-130],[-423.1,-224.1],[-413.1,-298.8],[-402,-381.9],[-399.1,-433.9],[-344,-428],[-351,-388],[-360,-332],[-374,-237],[-386,-164],[-391.6,-130]];
export const SCREEN={line:[[-442.1,-100.9],[-423.1,-224.1],[-413.1,-298.8],[-402,-381.9]],from:-141,to:-319,y0:16.5,y1:33.5};
 
export const SHOW={at:[-406,-238],n:[.986,.168]};
export const CORNER={masts:[[-358.2,-113],[-353.6,-138],[-359.6,-78.2],[-346.4,-74.6]],beds:[[-360.6,-101.6],[-357.4,-119.5],[-352.9,-146],[-354.2,-77.2],[-342,-74.6]],trees:[[-357.8,-128,8.4],[-337.5,-73.2,9],[-328.5,-71.8,8.4]],signal:[-367,-74,.9],names:[[-364.8,-100.6,.05,1],[-383,-116,.55,.835]]};
export const STATION={u0:null,at:[-153,-23.3],len:147.7,cw:24.5,plat:7.5,track:8.7,cy:6.6};
 
export const WALK=[{line:[[-832,-141],[-639,-106],[-552,-89],[-451,-71],[-402,-62],[-371,-62],[-319,-53],[-305,-50],[-271,-44],[-214,-34],[-180,-28],[-153,-23]],w:4.6,cut:[-330,0]},{line:[[2,3.3],[24,7],[40,11],[50,12],[67,15],[98,21]],w:4.6},{line:[[-178,-40],[-180,-28],[-181,-16],[-178,-8]],w:3.4},{line:[[-275,-19],[-273,-32],[-271,-44],[-269,-57]],w:3.4},{line:[[182.1,-56.7],[218.5,-28.7]],w:3,y:11}];
 
const area=R=>Math.abs(R.reduce((s,p,i)=>{const q=R[(i+1)%R.length];return s+p[0]*q[1]-q[0]*p[1]},0)/2);
 export const ringOf=(R,L)=>{if(L.drop)R=R.filter((p,i)=>!L.drop.includes(i));return L.round?P.arc(R,...L.round):R};
export const recipe=(b,L={})=>{if(!b.cut)b={...b,ring:ringOf(b.ring,L)};const lv=L.lv||b.lv||(b.h?Math.round(b.h/3.6):2),hotel=!!b.hotel,fl=L.floor||(L.h?L.h/lv:hotel?3.3:lv>8?3.7:3.6),known=!!(L.lv||b.lv||b.h),c=L.c||[[.50,.48,.44],[.40,.37,.32],[.34,.35,.36],[.46,.40,.33],[.30,.27,.24],[.44,.45,.45]][b.id%6];
 const rc={type:L.type??(known&&lv>8?2:0),mod:L.mod||3.6,floor:fl,gw:L.gw??(L.type===1?.96:.62),gh:L.gh??(L.type===1?.80:.52),lit:L.lit??(hotel?.42:.34),c},g=L.g??(known&&lv>3?4.5:0),O=[],BP=L.base,bl=BP?BP.lv:b.p?.length?b.lv||L.lv||6:lv,bf=BP?BP.floor:fl,top=bl*bf,brc=BP?{...rc,type:1,mod:4.2,gw:.95,gh:.72,lit:.8,...BP,floor:bf}:rc,two=!!(BP||b.p?.length);
 if(g)O.push({ring:b.ring,y0:0,y1:g,rc:{...brc,type:1,mod:3,floor:g,gw:.95,gh:.82,lit:.85},roof:false,par:0});O.push({ring:b.ring,y0:g,y1:Math.max(top,g+3),rc:brc,line:two?null:L.top});
 if(b.p?.length)for(const q of b.p){const h=q.h||(BP?top+((L.plv?.[b.p.indexOf(q)]||lv)-bl)*fl:(L.plv?.[b.p.indexOf(q)]||L.lv||q.lv)*fl),y=Math.max(q.mh,q.mh?0:top);if(L.split){ const[a,z,s]=L.split,t={...rc,...L.tower};O.push({ring:q.ring,y0:y,y1:a,rc:t},{ring:P.inset(q.ring,s),y0:a,y1:z,rc:{type:1,mod:4,floor:z-a,gw:.95,gh:.84,lit:1,c:[.16,.12,.09]},par:0},{ring:q.ring,y0:z,y1:L.h,rc:t})}else if(h>y+2)O.push({ring:q.ring,y0:y,y1:h,rc:{...rc,...(L.tower||{}),floor:L.tower?4.2:fl},line:L.top})}
 else if(BP&&lv>bl){let r=L.back?P.inset(b.ring,L.back):b.ring;const a=area(b.ring),ok=()=>area(r)>a*.12&&area(r)<a;if(L.back&&!ok())r=P.inset(b.ring,L.back/2);if(L.back&&!ok())r=b.ring;O.push({ring:r,y0:top,y1:L.h||top+(lv-bl)*fl,rc,line:L.top})}return O};
export async function make({origin=ORIGIN,phone=false,lite=false,blocks=true,furn=true,rail=true,small=false,from=-330,to=330,crowd=true}={}){const low=phone||lite,[J,D,mat,FN,{scooterGeo}]=await Promise.all([fetch('data/signs-chitlom.json').then(r=>r.json()),blocks?fetch('data/blocks-chitlom.json').then(r=>r.json()):{b:[]},material('chitlom',low),fetch('data/furn-chitlom.json').then(r=>r.json()),import('./street.js')]);const o=build({J,D,mat,FN,moto:scooterGeo?.(low),motoMat:M.vc,origin,low,furn,rail,small,from,to}); if(o.crew.length&&crowd){const L=await import('./life.js'),c=new L.Crowd(o.g,L.pedGeo(!low),o.crew.length,!low);c.begin();for(const p of o.crew){const d=L.look(p.tp,p.n);d.i=p.n;d.stay=true;L.dress(d);Object.assign(d,{x:p.x,z:p.z,y:0,a:p.a,fd:1,tilt:0,pose:L.POSE[p.pose]??0,amp:0,ph:rnd(p.n)*6});c.add(d)}c.end()}return o}
 
export function build({J,D,mat,FN=null,moto=null,motoMat=null,origin=ORIGIN,low=false,furn=true,rail:drawRail=true,small=false,from=-330,to=330}){const k=Math.PI/180*6378137,dx=(ORIGIN.lon-origin.lon)*k*Math.cos(origin.lat*Math.PI/180),dz=-(ORIGIN.lat-origin.lat)*k,mv=L=>L.map(([x,z])=>[x+dx,z+dz]),SEG=low?165:110,parts=new Map(),glow=[],G=new T.Group(),bin=x=>{const i=Math.floor(x/SEG);return parts.get(i)||parts.set(i,new B()).get(i)};
  
 const supports=[]
 const rail=P.makePath(mv(RAIL.line)),near=(Q,p)=>{let b=0,m=1e9;for(let u=0;u<Q.len;u+=1){const a=Q.at(u),d=Math.hypot(a[0]-p[0],a[1]-p[1]);if(d<m){m=d;b=u}}return b},ua=near(rail,[from+dx,rail.at(0)[1]]),su=near(rail,mv([STATION.at])[0]),se=su+STATION.len,uz=(()=>{let u=su;while(u<rail.len&&rail.at(u)[0]<to+dx)u+=2;return u})(),u0=(()=>{let u=su;while(u>0&&rail.at(u)[0]>from+dx)u-=2;return u})();
  
 if(drawRail){for(let u=u0;u<uz-1;u+=RAIL.span)P.viaduct(bin(rail.at(u+15)[0]),rail,u,Math.min(uz,u+RAIL.span),{y:RAIL.y,w:RAIL.w,span:RAIL.span,pier:{capH:2.35,onPier:(frame,w,t)=>supports.push({frame,w,t}),w:2,t:2,box:Math.round((u-u0)/RAIL.span)%2===1},skip:[[su-4,se+4]],low});
 P.station(bin(rail.at(su+70)[0]),rail,su,STATION.len,{y:RAIL.y,cw:STATION.cw,plat:STATION.plat,trackW:STATION.track,pierGap:35,cy:STATION.cy,low},glow);
 if(!dx&&!dz) drawStairs(createWalk(),bin,F,low)
 for(const w of WALK){const Q=P.makePath(mv(w.line)),a=w.cut?near(Q,mv([[w.cut[0],-50]])[0]):0;for(let u=a;u<Q.len-.5;u+=36)P.skywalk(bin(Q.at(Math.min(Q.len,u+18))[0]),Q,u,Math.min(Q.len,u+36),{y:w.y||STATION.cy,w:w.w,legs:!w.y,cols:low?18:12,low,opening:dx||dz?null:w===WALK[1]?near(Q,[61,13.94]):w===WALK[0]||w===WALK[2]?near(Q,[-180,-28]):null,
   gap:w===WALK[0]?2:w===WALK[2]?2.7:1.4,branch:w===WALK[2]&&!dx&&!dz},glow)}
 if(!dx&&!dz) for(const [i,u] of [[0,-207],[0,-155],[1,2],[1,98]]){
   const Q=P.makePath(WALK[i].line)
   const t=i===1?(u===2?0:Q.len):Q.len-Math.hypot(u+153,(u+153)*5/27)
   const f=Q.frame(bin(u),t,0,1)
   f.box(-.05,6.6,-2.3,.05,7.7,2.3,[.32,.4,.38],3,.3,'FKLRT')
 }
 for(const[x,z,X,Y,e]of STAIRS){const Q=P.makePath(mv([[x,z],[X,Y]]));P.stairs(bin(x+dx),Q,0,{y:STATION.cy,w:2,run:Q.len,dir:1,esc:!!e,low})}}
  
 const road=P.makePath(mv(ROAD.line)),rows=J.rows.map((r,i)=>({...r,k:i})),raw=signs(J),names=new Map(),side=(b,on)=>{const k=b;let o=names.get(k);if(!o)names.set(k,o=[new B(),new B()]);return o[on]};
  
 const THAI=CITY.thaiSigns===true||LOCAL&&QS.has('thai'),OK=r=>THAI||/^R0[1-467]$/.test(r.id),plate=()=>(b,c,R,N,W,H,row,tx,vert)=>{const g=OK(row)&&row.gt||{},r=row.real&&OK(row)?row.real:g;raw(side(b,0),c,R,N,W,H,row,{th:r.th,thv:r.thv,en:r.en},vert);raw(side(b,1),c,R,N,W,H,row,{th:g.th,thv:g.thv,en:g.en},vert)},shopRows=rows.filter(r=>r.at==='街店'),lang=P.makePath(mv(LANG)),toRoad=m=>{const a=road.at(near(road,m)),b=lang.at(near(lang,m));return Math.hypot(a[0]-m[0],a[1]-m[1])<=Math.hypot(b[0]-m[0],b[1]-m[1])+8?a:b};
  
 if(drawRail){ const AD=['D11','D13','D01','S01'];for(let k=1,u=u0+RAIL.span*1.5;u<uz-1;k+=2,u+=RAIL.span*2){if(u>su-4&&u<se+4)continue;const pb=bin(rail.at(u)[0]),f=rail.frame(pb,u,0,1),K=(k>>1)%4,r=rows.find(x=>x.id===AD[K]);if(!r)continue;for(const s of[-1,1]){const g=new F(pb,f.o,s>0?[f.n[0],f.n[2]]:[-f.n[0],-f.n[2]],s>0?[-f.r[0],-f.r[1]]:[f.r[0],f.r[1]]);P.poster(g,K,1.145,{low});plate(pb)(pb,g.P(0,4.33,1.20),g.R,g.n,1.5,.86,{...r,neon:0},null,0)}}}
 if(drawRail){const row=rows.find(r=>r.id==='R06'),CR=[.58,.47,.31],L=13,cy=STATION.cy,h=STATION.cw/2,pb=bin(rail.at(se)[0]),q=rail.at(se-1),m=rail.frame(pb,se-1,0,1),sg=m.R[0]*q[2]+m.R[2]*q[3]>0?1:-1;P.con(m,sg>0?0:-L,cy-1,-h,sg>0?L:0,cy,h,'FKTB');for(const s of[-1,1])P.con(m,sg*L-.2,cy-1.5,s>0?h*.38:-h,sg*L+.2,cy+1.5,s>0?h:-h*.38,'FKLRTB',CR); if(row)for(const s of[-1,1]){const n=m.R.map(v=>v*sg);plate(pb)(pb,m.P(sg*(L+.23),cy+.02,s*h*.69),[n[2],0,-n[0]],n,6.2,1.9,row,null,0)}
  for(const s of[-1,1]){const f=rail.frame(pb,se-1,s*h,s),fw=f.R[0]*q[2]+f.R[2]*q[3]>0,o=f.P(fw?0:-L,0,0),g=new F(pb,[o[0],o[2]],f.r,[f.n[0],f.n[2]]);P.con(g,0,cy-1.5,-.4,L,cy+1.5,0,'FKLRTB',CR);if(row)plate(pb)(pb,g.P(L/2,cy+.05,.03),g.R,g.n,6.4,1.9,row,null,0);for(let i=0;i<4;i++){const x=L*(i+.5)/4;g.box(x-.03,cy+1.5,-.06,x+.03,cy+2,0,DK,3,.2,'FKLR');g.box(x-.03,cy+1.95,0,x+.03,cy+2,.7,DK,3,.2,'FLRTB');g.box(x-.12,cy+1.86,.6,x+.12,cy+1.95,.8,[1,.86,.6],2,2.2,'FKLRB')}}}
 let n=0;for(const b of D.b){const L=LOOK[b.id]||{},r=mv(ringOf(b.ring,L));if(L.skip||low&&b.a<120&&(!L.lv||L.mini&&!small))continue;const B0=bin(r.reduce((s,p)=>s+p[0],0)/r.length),O=recipe({...b,cut:1,ring:r,p:b.p?.map(q=>({...q,ring:mv(q.ring)}))},L);
  let done=-1;
   
  if(L.names){const cx=r.reduce((s,p)=>s+p[0],0)/r.length,cz=r.reduce((s,p)=>s+p[1],0)/r.length,q=near(road,[cx,cz]),t=road.at(q),d=Math.hypot(t[0]-cx,t[1]-cz)||1,w=P.wall(B0,r,L.face||[(t[0]-cx)/d,(t[1]-cz)/d]),R=rows.filter(x=>x.at===L.names),big=R.find(x=>!x.w),sh=R.filter(x=>x.w);if(w){if(sh.length){done=w.i;(O[0].edges??={})[w.i]={y0:4.5};const W0=sh.reduce((s,x)=>s+x.w,0),z=Math.min(1,(w.len-.6)/W0);let u=(w.len-W0*z)/2;P.canopy(w.f,.2,w.len-.2,4.55,1.6,L.can?{c:L.can}:{});for(const x of sh){P.shop(w.f,u,x.w*z,{row:x,low,sign:.9,H:3.55},plate(B0),glow);u+=x.w*z}}if(big){const H=big.H||2.2,W=Math.min(big.W||12,w.len*.8);plate(B0,1)(B0,w.f.P(w.len/2,big.u,L.patch?1:.32),w.f.R,w.f.n,W,H,big,null,0)}}}
   
  const own=new Set(),skin=(i,e,q=O[0])=>{(q.edges??={})[i]={...(q.edges[i]||{}),...e}};
  if(L.pleat){const near=r.filter(p=>Math.hypot(p[0]-dx-L.pleat[0],p[1]-dz-L.pleat[1])<L.pleat[2]-1.6),X=near.map(p=>p[0]),Y=near.map(p=>p[1]),C=[(Math.min(...X)+Math.max(...X))/2,(Math.min(...Y)+Math.max(...Y))/2],R0=Math.max(Math.max(...X)-Math.min(...X),Math.max(...Y)-Math.min(...Y))/2+.25,yt=O[1].y1,g=O[0].y1;
   Q5.drum(B0,C,R0,{y1:yt+1.4,ys:g+.2,from:.15*Math.PI,to:1.42*Math.PI,low},glow);
   for(const w of P.sides(B0,r,20)){if(!(w.f.n[0]<-.8||w.f.n[2]>.8))continue;own.add(w.i);skin(w.i,{y0:g});const gap=h=>{const p=w.f.P(h,0,0);return Math.hypot(p[0]-C[0],p[2]-C[1])-R0},rev=gap(0)>gap(w.len),nr=Math.min(gap(0),gap(w.len))<4,sub=h=>{const p=w.f.P(h,0,0);return new F(B0,[p[0],p[2]],w.f.r,[w.f.n[0],w.f.n[2]])};
    Q5.louvre(w.f,w.len,{y1:yt,yb:g+1,gap,low,pitch:low?1:.5});Q5.whiteband(w.f,0,w.len,{y:g});
     const st=nr?(w.f.n[0]<-.8?5.2:15.5):0;if(st){const a=rev?w.len-st:0;Q5.stonewall(w.f,a,a+st,{y1:g,low,win:[a+(st>9?13.6:rev?st-2.6:2.6)],hole:st>9?[a+5.6,a+11]:null},glow)}Q5.showcase(sub(rev||!nr?0:st),w.len-st,{H:g+.2,top:6.2,low,seed:w.i},glow)}}
  if(L.long)for(const w of P.sides(B0,r,10)){const a=w.f.P(0,0,0),z=w.f.P(w.len,0,0);if(w.f.n[0]<.9||a[0]-dx<L.long)continue;own.add(w.i);skin(w.i,{y0:O[0].y1});skin(w.i,{type:1,mod:3.75,gw:.97,gh:.88,lit:.55,c:[.34,.36,.35]},O[1]);const at=v=>(v+dz-a[2])/(z[2]-a[2])*w.len,cut=Math.max(0,Math.min(w.len,at(SCREEN.to-3))),H=O[1].y1;
    if(cut>3)Q5.longface(w.f,cut,{H,ys:SCREEN.y0,low,seed:w.i,skip:[at(SCREEN.from)-.5,at(SCREEN.to)+.5]},glow);if(w.len-cut>3)Q5.archwall(w.f,cut,w.len,{H,low,seed:w.i})}
   
  if((L.g??1)&&O[0].roof===false){const g=O[0].y1,FR=P.fronts(B0,r,toRoad,{reach:36});FR.sort((a,b)=>b.len-a.len).forEach((w,i)=>{if(w.i===done||own.has(w.i))return;(O[0].edges??={})[w.i]={y0:g};P.frontage(w.f,w.len,{H:g,seed:b.id%7+i,low,lobby:!i&&done<0,out:w.len>9?L.out||2.2:0,vit:L.vit,room:L.room,blade:!!L.st,rows:L.st?shopRows.filter(r=>L.st.includes(r.id)):!L.plain&&!L.type&&b.a<2600&&L.g===undefined?shopRows:null},glow,plate(B0))})}
   
  if(L.blank&&b.p?.length){const R0=mv(b.p[0].ring),m=[0,1].map(k=>R0.reduce((s,p)=>s+p[k],0)/R0.length),t=road.at(near(road,m)),d=Math.hypot(t[0]-m[0],t[1]-m[1])||1;for(const q of O.filter((q,i)=>i&&(q.y0<9||q.ring.every((p,j)=>p[0]===R0[j]?.[0])))){const w=P.wall(B0,q.ring,[(t[0]-m[0])/d,(t[1]-m[1])/d]);if(w)(q.edges??={})[w.i]={type:0,gw:0,gh:0,c:q.rc.c}}}
  if(L.court){const[x,z,a]=L.court;P.court(B0,[x+dx,z+dz,a],{low})}
   
  if(L.fins){const tp=O.at(-1).y1;P.sides(B0,r,3).forEach(w=>{if(w.len>24)P.fins(w.f,w.len,{n:Math.max(5,Math.round(w.len/L.fins.every)),y0:L.g||4.8,y1:tp,c:L.fins.c,low});else P.ribwall(w.f,w.len,{y0:0,y1:tp+1.8,c:L.fins.c,low})})}
  if(L.patch)P.sides(B0,r,3).forEach(w=>P.patchwall(w.f,w.len,{y0:L.g||5,y1:L.patch,seed:b.id%97+w.i,low}));
  if(L.bal){const q=O.at(-1);P.sides(B0,q.ring,9).forEach(w=>P.balconies(w.f,w.len,{y0:Math.max(q.y0,4.6),y1:q.y1,fl:q.rc.floor,mod:q.rc.mod,seed:b.id%97+w.i,low,c:q.rc.c}))}
  P.block(B0,O,b.id%1009);n++}
  
 let big=null;if(D.b.length){Q5.plaza(bin(PLAZA[0][0]+dx),mv(PLAZA));
  const N=SHOW.n,fr5=(b,[x,z],n=N)=>new F(b,[x+dx,z+dz],[n[1],-n[0]],n),fb=new B(),PN=Q5.stage(fr5(fb,SHOW.at),{low}); Q5.booths(fr5(fb,[-409.5,-184]),-22,14,{low});Q5.booths(fr5(fb,[-399.5,-296]),-14,20,{low});const fm=fb.mesh(mat);fm.visible=false;G.add(fm);
  big=Q5.bigscreen({line:Q5.clip(mv(SCREEN.line),1,SCREEN.from+dz,SCREEN.to+dz),y0:SCREEN.y0,y1:SCREEN.y1,extra:PN,low,onFestive:v=>fm.visible=v});G.add(big.mesh);big.show=fm;
   fr5(bin(-444+dx),[-444,-126]).box(-1.1,34,-1.1,1.1,62,1.1,[.16,.62,1],2,1.1,'FKLR');
  const W5=[-.985,-.175];CORNER.masts.forEach(p=>Q5.mast(fr5(bin(p[0]+dx),p,p[1]<-90?W5:[-.175,.985]),{low}));CORNER.beds.forEach((p,i)=>Q5.roundbed(bin(p[0]+dx),mv([p])[0],{low,seed:i}));CORNER.trees.forEach(([x,z,h],i)=>P.tree(bin(x+dx),[x+dx,z+dz],{h,r:3.1,seed:i+300,low}));{const[x,z,a]=CORNER.signal;Q5.armsignal(fr5(bin(x+dx),[x,z],[Math.cos(a),Math.sin(a)]))} const RD=rows.find(r=>r.id==='R07');if(RD)CORNER.names.forEach(([x,z,nx,nz])=>{const b=bin(x+dx);Z.nameSign(fr5(b,[x,z],[nx,nz]),RD,plate(b))})}
  
 const spots=[],mt=[];if(furn&&FN){const V=(x,z)=>[x+dx,z+dz],inR=x=>x>from&&x<to,fr=(b,x,z,a,sh=0)=>{const n=[Math.cos(a),Math.sin(a)],r=[n[1],-n[0]];return new F(b,[x+dx-r[0]*sh,z+dz-r[1]*sh],r,n)};
  FN.gardens.forEach(R=>P.lawn(bin(R[0][0]+dx),mv(R)));FN.trees.forEach(([x,z],i)=>inR(x)&&P.tree(bin(x+dx),V(x,z),{h:5.6+rnd(i*3)*2.2,r:x<-150&&x>-167&&z>-11&&z<0?1.1:2+rnd(i*5)*.8,seed:i,low}));FN.lamps.forEach(([x,z,a])=>inR(x)&&P.lamp(fr(bin(x+dx),x,z,a),0,0,{H:8.5,low, ...(x<-170&&x>-240?{s:true,c:[.018,.085,.055]}:{})},glow));
  FN.boxes.forEach(([x,z,a],i)=>{if(!inR(x))return;const b=bin(x+dx),f=fr(b,x,z,a);P.planter(f,0,0,2.6,.9,.45);P.hedge(b,[x+dx,z+dz,a-Math.PI/2],{l:2.4,w:.75,h:.95,low:true})});FN.hedge.forEach(([x,z,a],i)=>inR(x)&&(!low||i%2)&&P.hedge(bin(x+dx),[x+dx,z+dz,a],{l:low?6.8:6,low}));
  FN.pave.forEach(([x,z,a,w,d])=>Z.bands(fr(bin(x+dx),x,z,a),1.5,w,d));
  FN.street.forEach(([x,z,a],i)=>{const b=bin(x+dx);P.tree(b,V(x,z),{h:5+rnd(i*3)*2.4,r:1.9+rnd(i*5)*1,seed:i+50,low});if(!low)Z.pit(fr(b,x,z,a),0,0)});FN.plum.forEach(([x,z],i)=>(!low||i%2)&&Z.plumeria(bin(x+dx),V(x,z),{h:3.1+rnd(i)*.9,seed:i,low}));
  const by=i=>rows.find(q=>q.id===i), KD={},FS=['D04','D05','D06','D07'],smk=[];FN.row.forEach(([x,z,a,i])=>{const b=bin(x+dx),f=fr(b,x,z,a);if(KD[i]){const[k,n]=KD[i],o=f.P(2,0,.42),g=new F(b,[o[0],o[2]],[-f.r[0],-f.r[1]],[-f.n[0],-f.n[2]]);Z.cart(g,k,{k:i,low,rows:{name:by('D0'+n),price:by('D1'+n)}},plate(b),glow,smk)}else Z.foodstall(f,{k:i,row:by(FS[i%4]),low},plate(b),glow)});(FN.carts||[]).forEach(([x,z,a,t],i)=>{const b=bin(x+dx);Z.cart(fr(b,x,z,a),['fruit','grill','tea'][t],{k:i+5,low,rows:{name:by('D0'+(t+1)),price:by('D1'+(t+1))}},plate(b),glow,smk)});if(smk.length)G.add(Z.smokes(smk));
   
  const PW=(FN.wire||[]).map(([x,z,a])=>[Z.pole(fr(bin(x+dx),x,z,a),{H:8.5,tr:true,low}),bin(x+dx)]);for(let i=1;i<PW.length;i++)Z.wires(PW[i][1],PW[i-1][0],PW[i][0],{k:i+80,low,c:10,r:low?.018:.013}); [[2,60.5,4.9,45.9],[2,57,5.2,44.1],[3,48.3,5,43.2],[3,42,5.2,47]].forEach(([i,x,y,z],k)=>PW[i]&&Z.drop(PW[i][1],PW[i][0],[x+dx,y,z+dz],k));
  const PL=FN.poles.map(([x,z,a,t])=>[Z.pole(fr(bin(x+dx),x,z,a),{H:8.5,tr:!!t,low}),bin(x+dx)]);for(let i=1;i<PL.length;i++)Z.wires(PL[i][1],PL[i-1][0],PL[i][0],{k:i,low,n:4});
   
  const P2=[[7.1,-46.4],[10.8,-66.4],[14.6,-86.4],[18.3,-106.3],[25.8,-146.5],[29.5,-166.3],[36.5,-206.4],[39.9,-226.3],[43.4,-246.3],[46.9,-266.3],[53.8,-306.3]].map(([x,z],i)=>[Z.pole(fr(bin(x+dx),x,z,2.96),{H:8.5,tr:i%4===2,low}),bin(x+dx)]);for(let i=1;i<P2.length;i++)Z.wires(P2[i][1],P2[i-1][0],P2[i][0],{k:i+40,low,n:3});
  FN.cabs.forEach(([x,z,a])=>Z.cabinet(fr(bin(x+dx),x,z,a)));FN.patch.forEach(([x,z,a],i)=>!low&&Z.patches(fr(bin(x+dx),x,z,a,4),8,3.4,i,4));FN.fences.forEach(([x,z,a])=>{const f=fr(bin(x+dx),x,z,a),o=f.P(0,0,.34);Z.fence(f,4,{low});Z.kerb(new F(f.b,[o[0],o[2]],f.r,[f.n[0],f.n[2]]),4,4)});
  FN.signs.forEach(([x,z,a,i])=>{const b=bin(x+dx);Z.nameSign(new F(b,V(x,z),a?[0,1]:[1,.17],a?[-1,0]:[-.17,1]),by(i),plate(b))});FN.bus.forEach(([x,z,a])=>{const b=bin(x+dx);Z.busStop(fr(b,x,z,a),by('R05'),plate(b),{low},glow)});
  FN.motos.forEach(([x,z,a],i)=>{const f=fr(bin(x+dx),x,z,a,2);P.bays(f,4);for(let j=0;j<4;j++)if(rnd(i*7+j)>.2)mt.push([f.P(j+.5,0,0),a+(rnd(i+j*5)-.5)*.16])});spots.push(...FN.spots.map(([x,z,a,t])=>({x:x+dx,z:z+dz,a,t})))}
 for(const b of parts.values())G.add(b.mesh(mat,{cast:!low}));const sg=[];for(const o of names.values())o.forEach((b,i)=>{if(b.p.length){const m=b.mesh(mat);m.visible=!i;G.add(m);sg.push([m,i])}});let gen=0;const generic=on=>{gen=+!!on;for(const[m,i]of sg)m.visible=i===gen};if(glow.length)G.add(P.pools(glow));
 if(moto&&mt.length){const m=new T.InstancedMesh(moto,motoMat||mat,mt.length),M4=new T.Matrix4(),C=new T.Color();mt.forEach(([p,a],i)=>{m.setMatrixAt(i,M4.makeRotationY(-a).setPosition(...p));m.setColorAt(i,C.setHex([0xb8312a,0x2f4f86,0xd9d6cc,0x2b2d30,0x7a1f2b,0x3f7f78][i%6]))});m.castShadow=!low;m.frustumCulled=false;G.add(m)}
  
 const crew=[]; const CG=[
  [[.95,1.02,.05,'shop','casual'],[1.62,1.42,.75,'walk','casual'],[-.55,1.95,2.2,'phone','office']],
  [[1.45,1.05,-.12,'shop','tour'],[-.25,1.75,-1.35,'walk','tour'],[.45,1.98,1.70,'walk','tour']],
  [[.70,1.08,.10,'shop','office'],[2.55,1.85,2.7,'phone','casual']],
  [[1.25,1.00,0,'shop','elder'],[.62,1.30,-.85,'walk','casual'],[2.35,1.62,1.15,'snap','tour']],
  [[.50,1.85,.35,'phone','casual'],[1.30,1.04,-.08,'shop','office'],[1.92,1.36,-1.05,'walk','office']],
  [[1.05,1.06,.15,'shop','casual']]],cust=(at,a,g,k,D,sg)=>CG[g%CG.length].forEach(([h,d,t,pose,tp],j)=>crew.push({...at(h+(rnd(k+j*3)-.5)*.22,sg*(d*D+(rnd(k*3+j)-.5)*.16)),a:a+(sg>0?Math.PI:0)+t+(rnd(k*5+j)-.5)*.3,tp,n:k+j,pose}));if(furn&&FN)(FN.carts||[]).forEach(([x,z,a,t],i)=>{const n=[Math.cos(a),Math.sin(a)],r=[n[1],-n[0]],at=(h,d)=>({x:x+dx+r[0]*h+n[0]*d,z:z+dz+r[1]*h+n[1]*d});crew.push({...at(1.1,.72),a:a+Math.PI,tp:'casual',n:960+i,pose:'shop'});cust(at,a,i*5+(i/3|0),980+i*4,1,-1)});if(furn&&FN)FN.row.forEach(([x,z,a,i])=>{const n=[Math.cos(a),Math.sin(a)],r=[n[1],-n[0]],at=(h,d)=>({x:x+dx+r[0]*h+n[0]*d,z:z+dz+r[1]*h+n[1]*d});crew.push({...at(.7+.6*rnd(i),-.38),a,tp:'casual',n:900+i,pose:'shop'});if(rnd(i*3+1)>.25)cust(at,a,i*3+2,700+i*4,1.25,1)});
 return{g:G,supports,crew,spots,rail,bigscreen:big,station:[su,se],update(){if(+(U.uGen.value>.5)!==gen)generic(U.uGen.value>.5)},generic,tris:()=>[...parts.values()].reduce((s,b)=>s+b.tris,0),report:()=>({面:[...parts.values()].reduce((s,b)=>s+b.tris,0),繪製:G.children.length,大樓:n,高架:Math.round(uz-u0)})}}
