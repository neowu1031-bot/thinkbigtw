 
 
import * as T from 'three';import {Geo,rnd,rgb,V,setBall,ball} from '../core/geo.js';import {KS} from '../core/city.js';
import {U} from '../core/fx.js';import {skin,pipe,hz} from './body.js';import {contact,vehMat,look,dress,POSE,bits,Crowd,pedGeo} from './life.js';
import {taxiScooter} from './street.js';
import {tube} from '../core/geo.js';
export const id='tuk';
 
const P=29,G=31,CH=32,LT=30,LED=34,RF=49,BK=[.025,.027,.03],DK=[.07,.075,.08],MT=[.74,.76,.77],CRM=rgb('#e9dfc4'),TEA=rgb('#2c8f8a'),COR=rgb('#d8573f'),WHT=[.86,.86,.84];
const ring=(x,y,h,w)=>({p:[x,y,0],u:[0,h,0],v:[0,0,w]}),mirZ=(f)=>{for(const s of[1,-1])f(s)};
function wheel(g,x,z,r,w,lv){const s=Math.sign(z)||1,N=[18,10,6][lv],R=(o,q)=>({p:[x,r,z+o*s],u:[q,0,0],v:[0,q,0]});skin(g,lv?[...(z?[]:[R(-w/2,r*.62)]),R(-w/2,r*.96),R(w/2,r),R(w/2,r*.62)]:[R(-w/2,r*.62),R(-w/2,r*.94),R(-w*.3,r),R(w*.3,r),R(w/2,r*.94),R(w/2,r*.62)],N,{col:BK,l:P,cap:0});for(const o of z?[1]:[1,-1]){ const d=o*s,Z_=t=>z+t*d,ring_=(q0,t0,q1,t1,c,ch,f)=>{const b=g.p.length/3;for(let i=0;i<N;i++){const a=i/N*6.283185,C=Math.cos(a),S=Math.sin(a),e=(t0-t1)*.9,L=Math.hypot(e,q0-q1)||1,nr=-(t0-t1)/L*-1;g.v(x+C*q0,r+S*q0,Z_(t0),-C*(t0-t1)/L,-S*(t0-t1)/L,d*(q0-q1)/L,0,0,c,ch);const k=f?f(i):1;g.v(x+C*q1,r+S*q1,Z_(t1),-C*(t0-t1)/L,-S*(t0-t1)/L,d*(q0-q1)/L,0,0,c.map(v=>v*k),ch)}for(let i=0;i<N;i++){const p=b+i*2,q=b+(i+1)%N*2;d>0?g.i.push(p,q,p+1,q,q+1,p+1):g.i.push(p,p+1,q,q,p+1,q+1)}},DK_=[.10,.105,.11];ring_(r*.66,w/2,r*.56,w*.34,MT,CH);ring_(r*.56,w*.34,r*.24,w*.40,lv>1?MT:[.42,.43,.44],lv>1?CH:P,lv?null:i=>i%3===0?.16:1);ring_(r*.24,w*.40,r*.20,w*.50,MT,CH);ring_(r*.20,w*.50,0,w*.52,DK_,P)}}
 
function leds(g,a,b,n0,n1,up,out,h=.022){const i=g.p.length/3,nx=out;for(const[p,k]of[[a,n0],[b,n1]])for(const s of[-1,1])g.v(p[0]+up[0]*h*s,p[1]+up[1]*h*s,p[2]+up[2]*h*s,...nx,k,s,[1,1,1],LED,k);const c=[(b[1]-a[1])*up[2]-(b[2]-a[2])*up[1],(b[2]-a[2])*up[0]-(b[0]-a[0])*up[2],(b[0]-a[0])*up[1]-(b[1]-a[1])*up[0]];c[0]*nx[0]+c[1]*nx[1]+c[2]*nx[2]>0?g.i.push(i,i+2,i+1,i+1,i+2,i+3):g.i.push(i,i+1,i+2,i+1,i+3,i+2)}
 
export const TK={L:3.1,W:1.42,H:1.98,seat:[-.74,.36],drv:[.24,.10],floor:.36};
export function tukGeo(lv=0,shadow=true){const g=new Geo(),n=[28,12,8][lv],hi=lv===0,far=lv===2,W=[1,1,1],q=(a,b,c,d,col,l,r=0)=>{const u=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],v=[d[0]-a[0],d[1]-a[1],d[2]-a[2]],N=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]],m=Math.hypot(...N)||1;g.quad(a,b,c,d,N.map(x=>x/m),[0,0,1,1],col,l,r)};
 const tb=(p,r,c=MT,l=CH)=>pipe(g,p,r,hi?8:lv===1?4:3,{col:c,l,cap:0});setBall(...(hi?[14,10]:[6,4]));
  
 skin(g,hz([[.40,1.12,0,.20,.36],[.46,1.15,0,.29,.47],[.62,1.17,0,.335,.565],[.80,1.14,0,.325,.605],[.94,1.08,0,.285,.612],[1.03,1.03,0,.235,.600],[1.055,1.02,0,.215,.585]].filter((_,i)=>hi||[0,2,3,5].includes(i))),n,{col:W,l:11,e:2.7,cap:3});
 if(!far){skin(g,hz([[1.045,1.02,0,.225,.592],[1.068,1.015,0,.215,.582]]),n,{col:DK,l:P,e:2.7,cap:2});mirZ(s=>tb([[1.35,.50,.30*s],[1.44,.66,.40*s],[1.40,.84,.44*s],[1.27,.97,.46*s]],.012))}
  
 wheel(g,1.24,0,.235,.12,lv);if(!far){skin(g,(hi?[-1.15,-.85,-.5,-.15,.2,.55,.9,1.2,1.32]:[-1.1,-.4,.4,1.2]).map(a=>({p:[1.24+Math.sin(a)*.285,.235+Math.cos(a)*.285,0],u:[Math.sin(a)*.018,Math.cos(a)*.018,0],v:[0,0,.10]})),hi?8:4,{col:W,l:11,e:3});mirZ(s=>tb([[1.24,.235,.085*s],[1.16,.50,.085*s]],.016))}
  
 g.box(-.24,.29,0,2.42,.065,1.22,0,DK,P);mirZ(s=>{const z=.625*s;tb([[1.02,.35,z*.86],[.80,.335,z],[-1.42,.335,z]],.042,W,11);if(!far){g.box(-.26,.374,.50*s,.62,.012,.22,0,[.30,.31,.32],P);tb([[.02,.24,z*1.06],[-.50,.24,z*1.06]],.013)}});
  
 mirZ(s=>{const z=.655*s,T0=[[-.40,.40],[-.52,.66],[-.70,.80],[-.95,.86],[-1.20,.885],[-1.40,.89],[-1.46,.80],[-1.46,.40]],b=g.p.length/3;for(const o of[0,-.05]){for(const[x,y]of T0)g.v(x,y,z+o*s,0,0,o?-s:s,x,y,W,o?9:11)}const m=T0.length;for(let i=1;i<m-1;i++){s>0?g.i.push(b,b+i+1,b+i,b+m,b+m+i,b+m+i+1):g.i.push(b,b+i,b+i+1,b+m,b+m+i+1,b+m+i)}
  tb([[-.40,.40,z],[-.52,.67,z],[-.70,.81,z],[-.95,.872,z],[-1.20,.897,z],[-1.42,.90,z]],.020);
  wheel(g,-.98,.60*s,.235,.13,lv);if(!far)skin(g,(hi?[-1.45,-1.1,-.75,-.4,0,.4,.75,1.1,1.45]:[-1.4,-.5,.5,1.4]).map(a=>({p:[-.98+Math.sin(a)*.305,.235+Math.cos(a)*.305,.690*s],u:[Math.sin(a)*.014,Math.cos(a)*.014,0],v:[0,0,.055]})),hi?8:4,{col:W,l:11,e:3})});
 skin(g,[ring(-1.40,.63,.245,.66),ring(-1.475,.63,.24,.645),ring(-1.515,.63,.20,.60)],n,{col:W,l:11,e:5,cap:2});
 if(!far){g.box(-1.522,.40,0,.012,.12,.34,0,WHT,P);for(const y of[.62,.74])tb([[-1.525,y,-.46],[-1.54,y,0],[-1.525,y,.46]],.010);g.box(-1.40,.20,0,.05,.12,.86,0,BK,P);tb([[-1.05,.25,.28],[-1.50,.23,.30]],.032,DK,CH)}
  
 const N=far?1:hi?9:5,w=1.14/N,SC=[TEA,CRM,COR];for(let i=0;i<N;i++){const z=-.57+w*(i+.5),c=far?TEA:SC[i%3];if(lv)g.box(-.80,.60,z,.60,.145,w*.96,0,c,G);else skin(g,[[-1.10,.665,.070],[-1.02,.675,.080],[-.80,.672,.078],[-.58,.678,.078],[-.505,.665,.060],[-.49,.655,.036]].map(([x,y,h])=>({p:[x,y,z],u:[0,h,0],v:[0,0,w*.50]})),8,{col:c,l:G,e:2.6,cap:3});
  if(lv)q([-1.05,.72,z+w*.48],[-1.05,.72,z-w*.48],[-1.17,1.27,z-w*.48],[-1.17,1.27,z+w*.48],c,G);else skin(g,[[.70,-1.10,.050],[.80,-1.105,.062],[1.05,-1.150,.060],[1.22,-1.180,.054],[1.275,-1.192,.034]].map(([y,x,d])=>({p:[x,y,z],u:[d,0,0],v:[0,0,w*.50]})),8,{col:c,l:G,e:2.6,cap:3})}
 g.box(-.78,.36,0,.52,.24,1.10,0,DK,P);if(!far)if(lv)q([-1.235,1.27,.58],[-1.235,1.27,-.58],[-1.20,.72,-.58],[-1.20,.72,.58],DK,P);
  
 if(!far){skin(g,hz([[.60,.22,0,.20,.25],[.66,.22,0,.225,.27],[.725,.22,0,.215,.26],[.745,.22,0,.16,.20]]),hi?18:8,{col:COR,l:G,e:3.4,cap:2});g.box(.22,.36,0,.30,.24,.40,0,DK,P);skin(g,[[.80,-.045],[.86,-.05],[1.02,-.072],[1.06,-.078]].map(([y,x],i)=>({p:[x,y,0],u:[i%3?.030:.018,0,0],v:[0,0,i%3?.23:.20]})),hi?14:6,{col:COR,l:G,e:3.2,cap:3});mirZ(s=>tb([[-.02,.62,.17*s],[-.045,.90,.17*s]],.012));
  tb([[-.16,.37,-.55],[-.16,.86,-.55],[-.16,.92,-.49],[-.16,.92,.49],[-.16,.86,.55],[-.16,.37,.55]],.017);tb([[-.16,.64,-.55],[-.16,.64,.55]],.011)}
  
 mirZ(s=>{tb([[1.02,1.04,.565*s],[.93,1.45,.575*s],[.82,1.84,.565*s]],.019);tb([[-1.42,.88,.610*s],[-1.40,1.84,.590*s]],.019);if(!far){tb([[-.16,.86,.555*s],[-.16,1.40,.600*s],[-.18,1.84,.600*s]],.015);tb([[-.60,1.06,.625*s],[-1.40,1.06,.622*s]],.013)}});
 if(!far){tb([[.83,1.81,-.56],[.83,1.81,.56]],.016);tb([[-1.41,1.30,-.60],[-1.41,1.30,.60]],.011);tb([[-1.41,1.50,-.60],[-1.41,1.50,.60]],.011);
   
  tb([[.985,1.20,-.565],[.99,1.20,.565]],.010);tb([[1.0,1.07,.04],[.93,1.40,.22]],.006,BK,P);g.box(.86,1.02,0,.10,.10,.24,0,DK,G);if(hi){for(const z of[-.06,.05])skin(g,[[.808,.036],[.800,.030]].map(([x,r])=>({p:[x,1.075,z],u:[0,r,0],v:[0,0,r]})),12,{col:[.80,.82,.78],l:LT,r:.8,cap:2,at:null})}
  tb([[.80,1.00,-.30],[.86,.99,-.16],[.90,.94,0],[.86,.99,.16],[.80,1.00,.30]],.014);mirZ(s=>{tb([[.80,1.00,.21*s],[.785,1.00,.33*s]],.020,BK,P);tb([[1.03,1.10,.57*s],[1.10,1.24,.70*s]],.009);const R=(x,r)=>({p:[x,1.29,.735*s],u:[0,r,0],v:[0,0,r]});skin(g,[R(1.125,.030),R(1.12,.066),R(1.10,.070),R(1.095,.062)],hi?16:7,{col:MT,l:CH,cap:3})})}
  
 skin(g,[[1.03,1.835,.012,.50],[1.0,1.848,.035,.60],[.90,1.868,.055,.655],[.45,1.900,.075,.675],[-.35,1.908,.080,.680],[-1.15,1.893,.072,.675],[-1.48,1.862,.050,.645],[-1.56,1.840,.012,.52]].filter((_,i)=>hi||[0,2,4,6,7].includes(i)).map(a=>ring(...a)),n,{col:W,l:RF,e:2.8,cap:3,fold:(k,a)=>[Math.cos(a)<-.2?.35:1,hi&&Math.abs(Math.sin(a))>.0?1+.05*Math.cos(a*14):1]});
 if(!far){ 
  const dn=(x0,x1,z0,z1,y,c,l,r)=>g.quad([x0,y,z0],[x1,y,z0],[x1,y,z1],[x0,y,z1],[0,-1,0],[0,0,1,1],c,l,r);for(let i=0;i<(hi?8:1);i++){const m=hi?8:1,a=-1.46+2.38*i/m,b=-1.46+2.38*(i+1)/m;dn(a+.01,b-.01,-.60,.60,1.822,i%2?CRM:CRM.map(v=>v*.86),P)}dn(-.80,-.45,-.10,.10,1.814,[1,.80,.52],LT,2.2);
   
  if(hi){mirZ(s=>{for(let i=0;i<3;i++)pipe(g,[[-.62+i*-.02,.44+i*.085,.672*s],[-.90,.55+i*.085,.674*s],[-1.36,.60+i*.085,.672*s]],.009,5,{col:[CRM,TEA,MT][i],l:i===2?CH:G,cap:0});
   for(let i=0;i<1;i++)skin(g,[[.50,.036],[.56,.030],[.60,.040]].map(([y,r])=>({p:[-.16,1.18-y*.0+(y-.5),.60*s],u:[r,0,0],v:[0,0,r]})),8,{col:i?TEA:COR,l:G,cap:3});
    
   for(const x of[-.52]){tb([[x,1.82,.38*s],[x,1.68,.38*s]],.006,BK,P);const R=[];for(let k=0;k<=20;k++){const a=k/20*6.2832;R.push([x+Math.sin(a)*.045,1.635+Math.cos(a)*.045,.38*s])}pipe(g,R,.009,8,{col:CRM,l:G,cap:0})}});
   for(let i=0;i<4;i++){const w=.17+.035*i,y=.60-.045*i;pipe(g,[[1.478-.012*i,y,-w],[1.505-.012*i,y,0],[1.478-.012*i,y,w]],.0075,5,{col:MT,l:CH,cap:0})}
   for(let i=0;i<7;i++){const z=-.36+i*.12;g.quad([-1.519,.565,z-.035],[-1.519,.525,z],[-1.519,.565,z+.035],[-1.519,.605,z],[-1,0,0],[0,0,1,1],i%2?TEA:CRM,G)}
    
   pipe(g,[[1.38,.40,-.36],[1.52,.41,-.20],[1.545,.41,0],[1.52,.41,.20],[1.38,.40,.36]],.016,8,{col:MT,l:CH,cap:0});g.box(1.548,.43,0,.010,.095,.27,0,WHT,P);tb([[.62,.37,.24],[.60,.62,.25]],.010);ball(g,V(.60,.64,.25),.026,CRM,[1,1,1],G);for(const s of[1,-1])g.box(-.34,.356,.27*s,.34,.010,.42,0,[.12,.24,.23],P);
    
   const fl=(x,y,z,c,r=.026)=>{for(let k=0;k<5;k++){const a=k*1.2566+y*9;ball(g,V(x-.012,y+Math.cos(a)*r*.8,z+Math.sin(a)*r*.8),r*.62,c,[.5,1,1],P)}ball(g,V(x-.024,y,z),r*.42,[.93,.70,.10],[1,1,1],P)},FC=[rgb('#e0559a'),rgb('#f2c33c'),rgb('#f3efe4'),rgb('#e4572e'),rgb('#a05fc0')],GR=[.10,.30,.10];
   setBall(6,4);for(let i=0;i<9;i++){const z=-.44+i*.11,y=1.235+.018*Math.sin(i*2.1);fl(1.055,y,z,FC[i%5]);for(const s of[-1,1])g.quad([1.05,y-.03,z+.03*s],[1.05,y-.012,z+.075*s],[1.05,y+.012,z+.075*s],[1.05,y+.012,z+.03*s],[-1,0,0],[0,0,1,1],GR,P)}for(const s of[1,-1])for(let i=0;i<4;i++)fl(-.20,1.36+i*.09,.60*s,FC[(i+(s>0?2:0))%5],.020);setBall(14,10);
    
   for(const s of[1,-1])for(let k=0;k<3;k++)pipe(g,[[1.10,1.215,(.70+.018*(k-1))*s],[1.098,1.13,(.70+.024*(k-1))*s],[1.094,1.06,(.70+.030*(k-1))*s]],[.005,.008,.004],5,{col:[COR,CRM,TEA][k],l:P})}
  const fr=(a,b,nx,m)=>{const i=g.p.length/3,k=hi?m*6:m*2;for(let j=0;j<=k;j++){const t=j/k,x=a[0]+(b[0]-a[0])*t,z=a[1]+(b[1]-a[1])*t,d=.058+.030*Math.abs(Math.sin(t*m*Math.PI));for(const o of[0,1]){g.v(x,1.842,z,o?-nx[0]:nx[0],0,o?-nx[1]:nx[1],0,0,CRM,P);g.v(x,1.842-d,z,o?-nx[0]:nx[0],0,o?-nx[1]:nx[1],0,1,CRM.map(v=>v*.92),P)}if(j){const e=i+j*4,f=e-4;g.i.push(f,f+1,e,e,f+1,e+1,f+2,e+2,f+3,e+2,e+3,f+3)}}};
  fr([.98,.655],[-1.50,.655],[0,1],14);fr([-1.50,-.655],[.98,-.655],[0,-1],14);fr([1.02,-.62],[1.02,.62],[1,0],7);fr([-1.54,.62],[-1.54,-.62],[-1,0],7);
   
  mirZ(s=>{leds(g,[.98,1.852,.688*s],[-1.50,1.852,.688*s],0,26,[0,1,0],[0,0,s]);leds(g,[.76,.392,.655*s],[-.36,.392,.655*s],0,12,[0,1,0],[0,0,s],.014);leds(g,[.70,1.812,.50*s],[-1.40,1.812,.50*s],0,22,[0,0,1],[0,-1,0],.014)});leds(g,[1.055,1.85,-.56],[1.055,1.85,.56],0,12,[0,1,0],[1,0,0]);leds(g,[-1.575,1.848,-.56],[-1.575,1.848,.56],0,12,[0,1,0],[-1,0,0]);leds(g,[-1.527,.845,-.52],[-1.527,.845,.52],0,11,[0,1,0],[-1,0,0],.014)}
  
 const lamp=(x,y,z,r,c,e,d=1)=>{const R=(o,k)=>({p:[x+o*d,y,z],u:[0,k,0],v:[0,0,k]}),m=hi?20:lv===1?8:6;if(!far)skin(g,[R(-.05,r*1.05),R(.022,r*1.16),R(.030,r*1.02)],m,{col:MT,l:CH,cap:0});skin(g,[R(.020,r*1.0),R(.036,r*.7),R(.042,r*.15)],m,{col:c,l:LT,r:e,cap:2})},HD=[.96,.90,.78];lamp(1.475,.745,0,.098,HD,3.4);if(!far)mirZ(s=>{lamp(1.405,.62,.32*s,.042,HD,1.5);lamp(1.335,.80,.475*s,.034,[.95,.42,.05],.9);lamp(-1.515,.74,.50*s,.050,[.92,.04,.02],1.9,-1);lamp(-1.515,.61,.50*s,.040,[.95,.42,.05],.8,-1)});else mirZ(s=>lamp(-1.52,.72,.48*s,.07,[.92,.04,.02],1.9,-1));
 if(shadow)contact(g,-.08,1.46,.66,!hi);setBall(14,10);return g.build().scale(1,1,.94)}
 
export function vanGeo(lv=0){const g=new Geo(),hi=!lv,n=hi?20:10,W=[1,1,1],Kk=[.02,.024,.03],LO=[.055,.06,.065];
 skin(g,[[2.22,.62,.20,.70],[2.16,.66,.30,.775],[1.98,.72,.40,.80],[.92,.74,.43,.805]].map(a=>ring(...a)),n,{col:W,l:11,e:4.4,cap:3});
 skin(g,hz([[1.05,1.50,0,.60,.785],[1.42,1.37,0,.475,.745],[1.70,1.29,0,.375,.700]]),n,{col:Kk,l:31,o:31,e:4.6,cap:0});skin(g,hz([[1.655,1.30,0,.41,.728],[1.74,1.27,0,.375,.70],[1.79,1.26,0,.28,.58]].filter((_,i)=>hi||i<2)),n,{col:W,l:11,e:4.6,cap:2});
 for(const s of[1,-1]){ for(const[j,w]of hi?[[2,.032],[8,.045]]:[[1,.032],[4,.045]]){const a=j/n*6.283185*s,c=Math.cos(a),q=Math.sin(a),m=Math.pow(Math.abs(c)**4.6+Math.abs(q)**4.6,-1/4.6)*.992;pipe(g,[[1.05,1.50,.60,.785],[1.42,1.37,.475,.745],[1.68,1.30,.385,.704]].map(([y,x,A,B])=>[x+A*c*m,y,B*q*m]),w,hi?5:3,{col:W,l:11,cap:0})}if(hi){g.box(1.36,.50,.805*s,.012,.52,.008,0,LO,29);g.box(1.12,.88,.812*s,.15,.024,.02,0,MT,32);pipe(g,[[1.92,1.10,.80*s],[1.96,1.20,.93*s]],.013,4,{col:LO,l:29})}g.box(1.96,1.14,.95*s,.05,.20,.11,0,LO,31);
  g.box(2.17,.60,.56*s,.09,.13,.20,0,[.94,.90,.80],30,2.8);g.box(-2.245,.62,.70*s,.02,.20,.09,0,[.92,.04,.02],30,1.7);
   
  g.box(-.68,.66,.80*s,3.08,.34,.045,0,W,11);if(hi)for(const x of[.6,-.3,-1.2,-2.0])g.box(x,.66,.828*s,.05,.34,.012,0,LO,29);for(const x of hi?[.80,-.68,-2.16]:[.80,-2.16])pipe(g,[[x,1.0,.78*s],[x,1.80,.76*s]],.020,4,{col:MT,l:32,cap:0});for(const x of[1.50,-1.42])wheel(g,x,.74*s,.29,.17,hi?0:1)}
 g.box(-.68,.50,0,3.10,.17,1.58,0,LO,29);g.box(-2.22,.66,0,.045,.34,1.56,0,W,11);g.box(2.225,.42,0,.05,.13,1.40,0,LO,29);g.box(2.25,.44,0,.008,.10,.32,0,WHT,29);g.box(-2.25,.50,0,.012,.11,.32,0,WHT,29);
 skin(g,[[.92,1.86,.03,.78],[.86,1.89,.075,.81],[-.68,1.93,.095,.82],[-2.22,1.89,.075,.81],[-2.28,1.86,.03,.78]].map(a=>ring(...a)),n,{col:W,l:49,e:3.2,cap:3,fold:(k,a)=>[Math.cos(a)<-.2?.4:1,1]});
  
 const crate=(x,y,z,w,h,d,a,kd,col)=>{const c=Math.cos(a),s=Math.sin(a),tp=kd===8?.90:1,P=(X,Y,Z,k=1)=>[x+(X*c-Z*s)*k,y+Y,z+(X*s+Z*c)*k],W2=w/2,D2=d/2,F=(p,q,n)=>g.quad(P(p[0],0,p[1],tp),P(q[0],0,q[1],tp),P(q[0],h,q[1]),P(p[0],h,p[1]),[n[0]*c-n[1]*s,0,n[0]*s+n[1]*c],[kd+.02,.02,kd+.98,.98],col,29);F([-W2,D2],[W2,D2],[0,1]);F([W2,D2],[W2,-D2],[1,0]);F([W2,-D2],[-W2,-D2],[0,-1]);F([-W2,-D2],[-W2,D2],[-1,0]);const v=kd===8?12:4,Y=kd===8?h-.03:h;g.quad(P(-W2,Y,D2),P(W2,Y,D2),P(W2,Y,-D2),P(-W2,Y,-D2),[0,1,0],[v+.02,.02,v+.98,.98],col,29);if(kd===8&&hi)for(let i=0;i<7;i++){const X=(i%3-1)*w*.27+(i>5?.04:0),Z=((i/3|0)-.8)*d*.30,p=P(X,h-.01,Z);setBall(5,3);ball(g,V(...p),1,VG[(i*3+Math.round(x*9)+20)%VG.length],[.075,.055,.070],29)}},VG=[rgb('#4f8a32'),rgb('#c23a24'),rgb('#d98a24'),rgb('#6fa63f'),rgb('#7a3f78'),rgb('#dcc35a')],CB=[rgb('#b98d5b'),rgb('#a97c4c'),rgb('#c49a66')],BK_=[rgb('#2f7f63'),rgb('#2f5f9c'),rgb('#c4552e')];
 for(let i=0;i<(hi?13:7);i++){const up=i>=(hi?9:5),kd=i%3===1||i===6?8:4,j=up?i*2+1:i,x=.50-(j%5)*.61+(rnd(i*7)-.5)*.05,z=((up?i:j)%3-1)*.49,y=.67+(up?.335:0);crate(x,y,z,.52-.05*rnd(i*3),kd===8?.27:.32-.05*rnd(i*5),.42,(rnd(i*11)-.5)*.20,kd,kd===8?BK_[i%3]:CB[i%3])}
 contact(g,0,2.2,.82,!hi);return g.build().scale(1.169,.89,.92)}
 
export function tableGeo(){const g=new Geo(),ST=[rgb('#c8463a'),rgb('#2d6fa3'),rgb('#c8463a'),rgb('#3c8d63')];g.box(0,.68,0,.74,.025,.74,0,[.80,.82,.82]);for(const x of[-.3,.3])for(const z of[-.3,.3])pipe(g,[[x,0,z],[x*.9,.68,z*.9]],.012,4,{col:MT,l:12,cap:0});for(let i=0;i<4;i++){const a=i*Math.PI/2,x=Math.cos(a)*.72,z=Math.sin(a)*.72;skin(g,hz([[0,x,z,.155,.155],[.38,x,z,.125,.125],[.42,x,z,.135,.135],[.435,x,z,.11,.11]]),8,{col:ST[i],e:4,cap:2});const X=Math.cos(a)*.24,Z=Math.sin(a)*.24;skin(g,hz([[.705,X,Z,.035,.035],[.735,X,Z,.062,.062],[.76,X,Z,.074,.074]]),9,{col:WHT,cap:0});skin(g,hz([[.750,X,Z,.066,.066],[.756,X,Z,.03,.03]]),9,{col:i%2?[.55,.30,.10]:[.62,.45,.20],cap:2})}for(const[x,z,c]of[[.05,.03,COR],[-.06,.05,CRM],[.0,-.07,TEA]])skin(g,hz([[.705,x,z,.022,.022],[.80,x,z,.022,.022],[.82,x,z,.010,.010]]),6,{col:c,cap:2});return g.build()}
 
export const driver=n=>{const w=look('casual',n);w.f=false;w.mask=bits(n%3===0&&'mask');Object.assign(w,{rdr:1,roof:1,i:n,pose:POSE.ride,amp:0,ph:n,lean:.02});dress(w);return w};
export const guest=n=>{const w=look('tour',n);Object.assign(w,{sit:1,roof:1,i:n,pose:POSE.sit,amp:0,ph:n,lean:-.02});dress(w);return w};

 
 
 
 
export function rainSheet(src=null){const g=new T.BufferGeometry(),p=[],t=[],ix=[],n=6;for(const s of[-1,1]){const o=p.length/3;for(let i=0;i<=n;i++){const u=i/n,x=-1.44+1.27*u;for(const k of[0,1]){p.push(x,k?1.84:.70,(.655+(k?0:.02)+.012*Math.sin(u*19))*s);t.push(u+(s>0?3:0),k)}}for(let i=0;i<n;i++){const a=o+i*2;ix.push(a,a+2,a+1,a+1,a+2,a+3)}}g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(t,2));g.setIndex(ix);
 const mt=new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,uniforms:{uTime:U.uTime,uNight:U.uNight,uFogC:U.uFogC},vertexShader:'varying vec2 vU;varying float vD;void main(){vU=uv;vec4 p=modelViewMatrix*instanceMatrix*vec4(position,1.);vD=-p.z;gl_Position=projectionMatrix*p;}',
  fragmentShader:'uniform float uTime,uNight;uniform vec3 uFogC;varying vec2 vU;varying float vD;float h(float n){return fract(sin(n*91.7)*4375.5);}void main(){float c=floor(vU.x*46.),r=h(c),y=fract(vU.y*1.3+uTime*(.10+.22*r)+r*7.),w=smoothstep(.5,.1,abs(fract(vU.x*46.)-.5)),d=step(.45,r)*w*smoothstep(0.,.12,y)*smoothstep(.5,.12,y);float e=smoothstep(.93,1.,vU.y)+smoothstep(.05,0.,vU.y);vec3 k=mix(uFogC*1.05,vec3(.34,.30,.27),uNight*.7);gl_FragColor=vec4(k+d*.22,(.17+.26*d+.18*min(e,1.))*exp(-vD*.012));\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}'});
 const m=new T.InstancedMesh(g,mt,1);if(src)m.instanceMatrix=src.instanceMatrix;else m.setMatrixAt(0,new T.Matrix4());m.frustumCulled=false;m.renderOrder=40;m.onBeforeRender=()=>{m.count=U.uWet.value>.5?src?src.count:1:0};return m}
export function make(q){const g=new T.Group(),b=new T.Group(),geo=tukGeo(q.lite&&!q.phone?1:0,false);g.add(b);geo.setAttribute('iF',new T.InstancedBufferAttribute(new Float32Array([1]),1));const m=new T.InstancedMesh(geo,vehMat(),1);m.setMatrixAt(0,new T.Matrix4());m.setColorAt(0,new T.Color('#c9402f'));m.frustumCulled=false;m.castShadow=!!q.shadow;m.receiveShadow=!!q.shadow;m.layers.enable(1);m.renderOrder=28;b.add(m,rainSheet());
 const sg=new Geo();contact(sg,-.08,1.46,.66,!!q.lite);const sq=sg.build();sq.setAttribute('iF',new T.InstancedBufferAttribute(new Float32Array([1]),1));const sh=new T.InstancedMesh(sq,vehMat(),1);sh.setMatrixAt(0,new T.Matrix4());sh.setColorAt(0,new T.Color(1,1,1));sh.frustumCulled=false;sh.renderOrder=27;g.add(sh);
  
 const d=driver(9001),c=new Crowd(b,pedGeo(!q.lite||!!q.phone),1,!!q.shadow);d.top=rgb('#e8dcc0');d.pt=rgb('#4b4f57');Object.assign(d,{x:TK.drv[0],z:0,y:TK.drv[1],a:0,fd:1,tilt:0});c.m.layers.enable(1);
 let t=0,w=0,pv=0,rl=0,pt=0;const S=(a,b_,k)=>a+(b_-a)*Math.min(1,k),draw=()=>{c.begin();c.add(d);c.end()};draw();
 return{g,seat:[TK.seat[0],.81,KS*.25],tris:(geo.index.count+c.m.geometry.index.count)/3,update(dt,{v=0,steer=0}={}){t+=dt;const ac=dt?(v-pv)/dt:0;pv=v;w=S(w,Math.max(-1,Math.min(1,steer)),dt*3);rl=S(rl,Math.max(-.03,Math.min(.03,w*v*.02)),dt*3);pt=S(pt,Math.max(-.016,Math.min(.016,ac*.007)),dt*3);b.position.y=.0010*Math.sin(t*88);b.rotation.set(rl,0,pt);d.ph=(d.ph+dt)%6.28319;draw()}}}

 
const ang=a=>Math.atan2(Math.sin(a),Math.cos(a)),cl=(v,a,b)=>Math.max(a,Math.min(b,v));
 
 
export function plan(route,{lat=1.5,up=1.15,dn=1.35}={}){const A=route.line,o=route.lane||0,P=[],V=[];let c=0;for(let i=1;i<A.length;i++){const a=A[i-1],b=A[i],l=Math.hypot(b[0]-a[0],b[1]-a[1]);if(l<.01)continue;const ux=(b[0]-a[0])/l,uz=(b[1]-a[1])/l,v0=Array.isArray(route.v)?route.v[i-1]:route.v||7,v1=Array.isArray(route.v)?route.v[i]:v0;for(;c<l;c+=1){P.push([a[0]+ux*c-uz*o,a[1]+uz*c+ux*o]);V.push(v0+(v1-v0)*c/l)}c-=l}
 {const a=A.at(-1),b=A.at(-2),l=Math.hypot(a[0]-b[0],a[1]-b[1])||1;P.push([a[0]-(a[1]-b[1])/l*o,a[1]+(a[0]-b[0])/l*o]);V.push(V.at(-1))}
  
 let Q=P;const n=P.length;const tight=()=>{let m=0;for(let i=3;i<n-3;i++){const a=Q[i-3],b=Q[i],c=Q[i+3];m=Math.max(m,Math.abs(ang(Math.atan2(c[1]-b[1],c[0]-b[0])-Math.atan2(b[1]-a[1],b[0]-a[0])))/Math.max(.5,Math.hypot(c[0]-a[0],c[1]-a[1])/2))}return m};for(let k=0;k<14&&(k<3||tight()>.2);k++){const R=Q;Q=R.map((p,i)=>{const w=Math.min(6,i,n-1-i);let x=0,z=0;for(let j=-w;j<=w;j++){x+=R[i+j][0];z+=R[i+j][1]}return[x/(2*w+1),z/(2*w+1)]})}
 const cum=[0];for(let i=1;i<n;i++)cum.push(cum[i-1]+Math.hypot(Q[i][0]-Q[i-1][0],Q[i][1]-Q[i-1][1]));const H=Q.map((p,i)=>{const a=Q[Math.max(0,i-3)],b=Q[Math.min(n-1,i+3)];return Math.atan2(b[1]-a[1],b[0]-a[0])}),K=H.map((h,i)=>{const a=Math.max(0,i-2),b=Math.min(n-1,i+2);return ang(H[b]-H[a])/Math.max(.5,cum[b]-cum[a])});
 const M=V.map((v,i)=>Math.min(v,Math.sqrt(lat/Math.max(1e-4,Math.abs(K[i])))));for(let i=n-2;i>=0;i--)M[i]=Math.min(M[i],Math.sqrt(M[i+1]**2+2*dn*.8*(cum[i+1]-cum[i])));for(let i=1;i<n;i++)M[i]=Math.min(M[i],Math.sqrt(M[i-1]**2+2*up*(cum[i]-cum[i-1])+.2));
 const len=cum[n-1],at=s=>{s=cl(s,0,len);let a=1,b=n-1;while(a<b){const m=a+b>>1;cum[m]<s?a=m+1:b=m}const i=a,t=(s-cum[i-1])/((cum[i]-cum[i-1])||1),f=(X,r)=>X[i-1]+(r?ang(X[i]-X[i-1]):X[i]-X[i-1])*t; const j=t<.5?i-1:i,e=t<.5?t:t-1,w0=.5*(.5-e)**2,w2=.5*(.5+e)**2,g=(X,o)=>{const p=X[j],a=X[j-1]??p,b=X[j+1]??p;if(i>n-4)return o==null?f(X,1):X[i-1][o]+(X[i][o]-X[i-1][o])*t;return o==null?p+ang(a-p)*w0+ang(b-p)*w2:p[o]+(a[o]-p[o])*w0+(b[o]-p[o])*w2};return{x:g(Q,0),z:g(Q,1),a:g(H),k:f(K),v:f(M)}};
  
 const near=(x,z)=>{let b=0,d=1e9;for(let i=0;i<n;i++){const e=Math.hypot(Q[i][0]-x,Q[i][1]-z);if(e<d){d=e;b=cum[i]}}return{s:b,d}};return{len,at,near,pts:Q}}
 
export class TukRide{constructor({scene,life,q,stops=[]},build=make){this.life=life;this.car=build(q);this.g=this.car.g;this.g.visible=false;scene.add(this.g);this.seat=this.car.seat;this.st='idle';this.stops=stops;this.v=this.ac=0;this.o={k:'tuk',ext:1,mine:1,i:9001,n:-1,L:TK.L,W:TK.W,v:0,lt:0,pull:0,av:0,p:null};this.o.tris=this.car.tris;this.e=new T.Vector3();this.f=new T.Vector3();this.sw=[0,0,0,0];this.jam=this.off=this.offT=this.offS=this.hd=this.ov=this.yw=0;this.calm=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches||false}
  
 route(r){this.R=r.at?r:plan(r);this.lights=[];for(const[x,z,a,k]of this.stops){if(k<0)continue;const n=this.R.near(x,z);if(n.d>8)continue;const p=this.R.at(n.s);if(Math.cos(p.a-a)>.8)this.lights.push([n.s,k])}this.lights.sort((a,b)=>a[0]-b[0]);return this}
 enter(st){this.st=st;this.t=0}
  
 call(x,z,back=38,reach=14){if(!this.R)return false;const n=this.R.near(x,z);if(n.d>reach||this.R.len-n.s<25)return false;this.goal=Math.max(3,n.s+.8); {const C=this.life.cars.filter(c=>c.p&&!c.ext),busy=s=>{const p=this.R.at(s);return C.find(c=>Math.hypot(c.x-p.x,c.z-p.z)<(c.L+c.W)/4+1.1)};let b=2;while(b<back&&!(b>12&&busy(this.goal-b)))b+=1;for(let u=0;u<b+4;u+=1){const c=busy(this.goal-u);if(c&&u<13)c.out=1}this.s=Math.max(0,this.goal-Math.max(12,b-5))}this.v=this.goal-this.s>12?4.5:0;this.ac=0;this.off=this.offT=this.offS=this.ov=this.hd=this.lt=0;this.place(0);const L=this.life;for(const c of L.cars)if(c.p&&!c.ext&&Math.hypot(c.x-this.x,c.z-this.z)<8)c.p=null;this.o.p={V:[],E:[0],next:[]};if(!L.cars.includes(this.o))L.cars.push(this.o);this.g.visible=true;this.enter('coming');return true}
 board(){if(this.st!=='wait')return false;this.goal=this.R.len-.5;this.cs=0;this.enter('go');return true}
  
 leave(){if(this.st!=='end'&&this.st!=='go'&&this.st!=='wait')return null;const C=Math.cos(this.a),S=Math.sin(this.a),d=1.7*KS;this.goal=this.R.len;this.enter('away');return{x:this.x-S*d+C*this.seat[0],z:this.z+C*d+S*this.seat[0],a:this.a}}
 hide(){this.st='idle';this.g.visible=false;this.au?.set(0,0);this.o.p=null;this.life.cars=this.life.cars.filter(c=>c!==this.o)}
  
 lane(){const p=this.R.at(this.s+Math.max(5,this.v)),C=Math.cos(p.a),S=Math.sin(p.a);let b=null,bd=1e9;for(const l of this.life.paths||[])if(!l.dead)for(let i=1;i<l.p.length;i++){const a=l.p[i-1],e=l.p[i];if(Math.min(a[0],e[0])>p.x+3||Math.max(a[0],e[0])<p.x-3||Math.min(a[1],e[1])>p.z+3||Math.max(a[1],e[1])<p.z-3)continue;const dx=e[0]-a[0],dz=e[1]-a[1],L=Math.hypot(dx,dz);if(L<.5||(dx*C+dz*S)/L<.93)continue;const t=((p.x-a[0])*dx+(p.z-a[1])*dz)/L/L;if(t<-.02||t>1.02)continue;const o=-(a[0]+dx*t-p.x)*S+(a[1]+dz*t-p.z)*C,d=Math.abs(o)+.5*Math.abs(o-this.off);if(Math.abs(o)<2.6&&d<bd){bd=d;b=o}}this.offT=b??this.offT*.8}
 pt(s){const p=this.R.at(s);p.x-=Math.sin(p.a)*this.off;p.z+=Math.cos(p.a)*this.off;return p}
 place(dt){if((this.lt=(this.lt||0)-dt)<=0){this.lt=.3;this.lane()}{ const u=dt*Math.min(1,this.v/4);this.offS+=Math.max(-1.0*u,Math.min(1.0*u,(this.offT-this.offS)*Math.min(1,u*1.2)));this.ov+=((this.offS-this.off)*1.7-this.ov*2.6)*u;this.off+=this.ov*u;const h=Math.atan2(this.ov*Math.min(1,this.v/4),Math.max(3,this.v));this.hd+=(h-this.hd)*Math.min(1,dt*2.5)}const p=this.pt(this.s);p.a+=this.hd;this.x=p.x;this.z=p.z;this.a=p.a;this.kv=p.k;Object.assign(this.o,{x:p.x,z:p.z,a:p.a,v:this.v,kv:p.k,dd:null});this.g.position.set(p.x,0,p.z);this.g.rotation.y=-p.a;return p}
  
 step(dt,clock,hold=false){if(this.st==='idle')return null;this.t+=dt;const p=this.R.at(this.s),ca=Math.cos(this.a),sa=Math.sin(this.a);let lim=this.st==='wait'||this.st==='end'||hold?0:p.v,g=this.goal-this.s;const stopIn=d=>{lim=Math.min(lim,d<=.05?0:Math.sqrt(2*1.15*d)*.94)};
  if(this.st==='coming'||this.st==='go')stopIn(g);this.why='';
  if(this.st!=='wait'&&this.st!=='end'){for(const[s,k]of this.lights){const d=s-this.s-this.o.L/2-.6;if(d<-1||d>45)continue;const l=this.life.light(k,clock);if(l==='r'||l==='y'&&d>this.v*this.v/2.6){stopIn(d);this.why='red'}}
    
   let bl=null,nb=null,nd=9;for(const c of this.life.cars){if(!c.p||c===this.o||(c.out||c.gone)&&(c.fd??1)<.3)continue;const dx=c.x-this.x,dz=c.z-this.z,f=dx*ca+dz*sa;if(f<0||f>24||Math.abs(-dx*sa+dz*ca)>12)continue;const u=this.pt(this.s+f),e=Math.abs(-(c.x-u.x)*Math.sin(u.a)+(c.z-u.z)*Math.cos(u.a)),cr=Math.abs(Math.cos(c.a-u.a));if(e>(c.W*cr+c.L*(1-cr)+this.o.W)/2+.12)continue;const d=f-(c.L*cr+c.W*(1-cr)+this.o.L)/2-1.1,w=Math.max(0,c.v*Math.cos(c.a-u.a));if(d<20){lim=Math.min(lim,d<=0?0:Math.sqrt(w*w+2*1.3*d)*.94);if(d<8)this.why||='car';if(d<nd&&!(c.dw>0)){nd=d;nb=c}if(d<(Math.cos(c.a-u.a)<-.3?7:2.5)&&this.v<.05&&c.v<.05&&!c.red&&!(c.dw>0))bl=c}}
    
   for(const c of this.life.cars){if(!c.p||c===this.o||(c.out||c.gone)&&(c.fd??1)<.3||c.v<.4||Math.hypot(c.x-this.x,c.z-this.z)>32||Math.abs(Math.cos(c.a-this.a))>.93||this.yw>12)continue;const v=Math.max(this.v,2.2),C=Math.cos(c.a),S=Math.sin(c.a);for(let t=.3;t<2.8;t+=.3){const u=this.pt(this.s+v*t),dx=u.x-c.x-C*c.v*t,dz=u.z-c.z-S*c.v*t;if(Math.abs(dx*C+dz*S)<c.L/2+1.5&&Math.abs(-dx*S+dz*C)<c.W/2+1.7){const d=v*t-1.2;if(d>this.v*this.v/5.2){stopIn(Math.max(0,d-.6));this.why||='car'}break}}}
    this.yw=this.yw>15?0:this.v<.05&&this.why==='car'&&!bl||this.yw>12?this.yw+dt:0;
    
   this.jam=bl?this.jam+dt:0; this.wt=this.v<1.5?(this.wt||0)+dt:Math.max(0,(this.wt||0)-dt*(this.v>3?2:.5));if(this.st==='go'&&nb&&this.wt>6&&this.why!=='red'&&!nb.out){nb.out=1;this.wt=4.5}if(this.jam>(this.st==='coming'||Math.cos(bl?.a-this.a)<-.3?1.5:8)){bl.out=1;this.jam=0}}
   
  const want=cl((lim-this.v)*2.2,lim<this.v-2.5?-3.4:-1.9,1.25),jk=want<this.ac?5.5:2.2;this.ac+=cl(want-this.ac,-jk*dt,jk*dt);if(lim<.12&&this.v<.035){this.v=0;this.ac=Math.max(0,this.ac)*.5}else this.v=Math.max(0,this.v+this.ac*dt);if(this.v===0&&this.ac<0)this.ac=0;
  this.s=Math.min(this.R.len,this.s+this.v*dt);this.place(dt);this.car.update(dt,{v:this.v,steer:this.kv*6});
  if(this.st==='coming'&&this.v<.05&&g<.9)this.enter('wait');else if(this.st==='go'&&this.v<.05&&g<.9)this.enter('end');else if(this.st==='away'&&(this.R.len-this.s<.3||this.t>14)){if(this.R.len-this.s<.3){ this.hide()}else if(this.t>40)this.hide()}
  this.au?.set(this.v,this.ac);return{x:this.x,z:this.z,a:this.a,v:this.v,st:this.st,left:Math.max(0,this.R.len-this.s),why:this.why}}
  
 sit(rider){const C=Math.cos(this.a),S=Math.sin(this.a),[X,Y,Z]=this.seat;rider.g.position.set(this.x+C*X-S*Z,Y-.45,this.z+S*X+C*Z);rider.g.rotation.y=-this.a}
  
  
 camera(cam,dt,view,free=0,freeP=0,cut){const a=this.a,C=Math.cos(a),S=Math.sin(a),port=cam.aspect<1,w=this.sw,k=this.calm?0:1,sp=(i,to,f)=>{const x=w[i],v=w[i+1],h=Math.min(dt,.05);w[i+1]=v+((to-x)*f*f-2*f*v)*h;w[i]=x+w[i+1]*h};sp(0,k*cl(this.kv*this.v*this.v*.016,-.024,.024),2.6);sp(2,k*cl(this.ac*.013,-.020,.020),2.8);cam.up.set(0,1,0);
  if(view===1){const[X,,Z]=this.seat,ly=free,sh=Math.sin(ly),x=X+.13+.10*(1-Math.cos(ly)),z=Z+.10*sh,bob=k*.004*Math.sin(this.s*1.9)*Math.min(1,this.v/4),yw=a+free+KS*.12,pt=-.05-freeP*.9;this.e.set(this.x+C*x-S*z-C*w[2]*1.2,1.50+bob,this.z+S*x+C*z-S*w[2]*1.2);cam.position.copy(this.e);cam.lookAt(this.e.x+Math.cos(yw)*Math.cos(pt),this.e.y+Math.sin(pt)+w[2]*Math.cos(ly),this.e.z+Math.sin(yw)*Math.cos(pt));cam.rotateZ(-w[0]*Math.cos(ly));cam.fov=port?82:70;this.cs=0}
  else{const b=a+free-KS*.26,D=port?6.8:5.7,y=2.25+cl(-freeP*2.4,-1.5,2.6);if(!this.cs){this.ca=b;this.kk=1}this.ca+=ang(b-this.ca)*(1-Math.exp(-dt*2.6));const q=cut?cl(cut(this.x,this.z,this.x-Math.cos(this.ca)*D,this.z-Math.sin(this.ca)*D)-.05,.34,1):1;this.kk+=(q-this.kk)*(1-Math.exp(-dt*(q<this.kk?7:1.4)));const R=D*this.kk;this.f.set(this.x-Math.cos(this.ca)*R,y,this.z-Math.sin(this.ca)*R);this.cs=1;cam.position.copy(this.f);cam.lookAt(this.x+Math.cos(this.ca)*1.6,1.25,this.z+Math.sin(this.ca)*1.6);cam.fov=port?62:54}
  cam.updateProjectionMatrix()}
  
 sound(ac){if(!ac){this.au?.off();this.au=null;return}if(this.au)return;const out=ac.createGain(),lp=ac.createBiquadFilter();out.gain.value=0;lp.type='lowpass';lp.frequency.value=520;lp.Q.value=.8;lp.connect(out).connect(ac.destination);
   
  const mk=(t,m,g)=>{const o=ac.createOscillator(),v=ac.createGain();o.type=t;v.gain.value=g;o.connect(v).connect(lp);o.start();return[o,m]},O=[mk('sawtooth',1,.34),mk('square',.5,.26),mk('triangle',2.01,.12)],n=ac.createBuffer(1,ac.sampleRate,ac.sampleRate),d=n.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;const ns=ac.createBufferSource(),bp=ac.createBiquadFilter(),ng=ac.createGain(),am=ac.createOscillator(),ag=ac.createGain();ns.buffer=n;ns.loop=true;bp.type='bandpass';bp.frequency.value=900;bp.Q.value=.7;ng.gain.value=.05;am.type='square';ag.gain.value=.045;am.connect(ag).connect(ng.gain);ns.connect(bp).connect(ng).connect(out);ns.start();am.start();
  const all=[...O.map(o=>o[0]),ns,am];this.au={set:(v,a)=>{const t=ac.currentTime,f=(this.moto?39:27)+v*(this.moto?8:6.2)+Math.max(0,a)*7,u=(x,y)=>x.setTargetAtTime(y,t,.12);for(const[o,m]of O)u(o.frequency,f*m*2);u(am.frequency,f);u(lp.frequency,380+v*70+Math.max(0,a)*160);u(out.gain,this.g.visible?.045+.028*Math.min(1,v/8)+.018*Math.max(0,a):0)},off:()=>{const t=ac.currentTime;out.gain.cancelScheduledValues(t);out.gain.setValueAtTime(0,t);for(const o of all)o.stop(t)}}}}


import {Rider,motoHelmet} from '../rider.js';
function makeMoto(q){
 const g=new T.Group(),body=new T.Group();
 g.add(body);
 const mesh=geo=>{
   geo.setAttribute('iF',new T.InstancedBufferAttribute(new Float32Array([1]),1));
   const m=new T.InstancedMesh(geo,vehMat(),1);
   m.setMatrixAt(0,new T.Matrix4());
   m.setColorAt(0,new T.Color('#336c72'));
   m.frustumCulled=false;
   m.castShadow=!!q.shadow;
   m.layers.enable(1);
   body.add(m);
   return m;
 };
 mesh(taxiScooter());
 const parts=new Geo(),skinTone=rgb('#c18c68'),pants=rgb('#263245');
 const oval=(g,p,size,c)=>ball(g,V(...p),1,c,size,P);
 const limb=(a,b,r,c,end=r)=>tube(parts,V(...a),V(...b),r,c,end,12,P);
 for(const s of [-1,1]){
   limb([-.84,.80,.16*s],[-.55,.80,.19*s],.018,MT);
   limb([-.55,.80,.19*s],[-.55,.73,.14*s],.018,MT);
   limb([-.84,.80,.16*s],[-.86,.73,.12*s],.018,MT);
   for(const x of [-.40,.06])parts.box(x,.34,.23*s,.19,.035,.17,0,BK,P);
 }
 const at=(dx,h,z=0)=>[-.21+dx,h,z];
 const torso=rgb('#ff7618');
 oval(parts,at(0,.88),[.132,.112,.17],pants);
 limb(at(.01,.93),at(.06,1.31),.14,torso,.154);
 oval(parts,at(.06,1.29),[.13,.1,.21],torso);
 limb(at(.06,1.34),at(.07,1.46),.067,skinTone);
 oval(parts,at(.08,1.52),[.108,.14,.105],skinTone);
 motoHelmet(parts,-.144,1.59,DK);
 for(const s of [-1,1]){
   const knee=at(.34,.75,.226*s),shoe=at(.21,.42,.235*s);
   limb(at(.01,.89,.105*s),knee,.09,pants,.067);
   oval(parts,knee,[.07,.074,.068],pants);
   limb(knee,shoe,.066,pants,.045);
   oval(parts,at(.27,.398,.235*s),[.119,.045,.062],BK);
   const elbow=at(.17,1.095,.266*s),hand=[.26,1.055,.305*s];
   limb(at(.055,1.29,.184*s),elbow,.066,DK,.047);
   limb(elbow,hand,.047,skinTone,.035);
   oval(parts,hand,[.053,.044,.044],skinTone);
 }
 mesh(parts.build());
 const passenger=new Rider(q.lite).motoPassenger();
 passenger.visible=false;
 body.add(passenger);
 return {g,body,passenger,seat:[-.64,.86,0],tris:body.children.reduce((n,m)=>n+m.geometry.index.count/3,0),
   update(dt,{v,steer}){
     body.rotation.x=v<.1?0:cl(steer*v*v/60,-.14,.14);
   }};
}

export class MotoRide extends TukRide{
 constructor(options){
   super(options,makeMoto);
   this.moto=true;
   Object.assign(this.o,{L:2.1,W:.72});
 }
 leave(){
   const exit=super.leave();
   if(exit)this.car.passenger.visible=false;
   return exit;
 }
 sit(rider){
   super.sit(rider);
   rider.g.visible=false;
 }
 camera(cam,dt,view,free=0,pitch=0,cut){
   this.car.passenger.visible=view!==1;
   cam.near=.08;
   if(view!==1){
     super.camera(cam,dt,view,free+.32,pitch,cut);
     cam.position.y=Math.max(2.95,cam.position.y);
     cam.lookAt(this.x,1.1,this.z);
     return;
   }
   const lean=this.car.body.rotation.x*.5;
   const a=this.a+free-.12+lean*.75;
   cam.up.set(0,1,0);
   const side=.35+1.95*Math.sin(lean);
   cam.position.set(this.x-.30*Math.cos(this.a)-side*Math.sin(this.a),
     1.8,this.z-.30*Math.sin(this.a)+side*Math.cos(this.a));
   cam.lookAt(cam.position.x+Math.cos(a),cam.position.y-.06-pitch,cam.position.z+Math.sin(a));
   cam.near=.50;
   cam.rotateZ(-lean);
   cam.fov=cam.aspect<1?86:60;
   cam.updateProjectionMatrix();
 }
}
