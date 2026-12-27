 
import * as T from 'three';import {CITY} from '../core/city.js';import {fx} from '../core/fx.js';import {R,mk,shade,tiles,stains,win,ct} from '../core/tex.js';import {Geo,rnd,rgb,soft,dec,inRing,WHITE} from '../core/geo.js';
export const id='facades';
 
 
 
const FR=['#e4e6e3','#8b918f','#55595a','#b7a88f','#6d5b4a'],CU=['#e9e2d2','#c9d3cc','#d8bfa8','#b9c4d0','#efe9dd','#b99f86'];
 
function W(g,m,x,y,w,h,o={}){win(g,m,x,y,w,h,{cur:0,fr:FR[R()*3|0],...o});const k=R(),top=y+h*.03;if(k<.42){const cl=CU[R()*CU.length|0],a=R()<.5,ww=w*(.18+R()*.5);for(const l of a?[0,1]:[R()<.5?0:1]){const W2=a?ww*.5:ww,X=l?x+w-W2:x;for(let i=0;i<W2;i+=5){g.fillStyle=shade(cl,.62+R()*.3);g.globalAlpha=.82;g.fillRect(X+i,top,Math.min(5,W2-i),h*.95)}g.globalAlpha=1}}
 else if(k<.56){const e=h*(.25+R()*.7);for(let i=0;i<e;i+=5){g.fillStyle=i%10?'rgba(214,212,202,.72)':'rgba(120,120,114,.72)';g.fillRect(x+2,top+i,w-4,4)}}
 else if(k<.72){g.fillStyle='rgba(6,10,12,.6)';const p=w/(o.pan||2);g.fillRect(x+p*(R()*(o.pan||2)|0),y,p*.92,h)}
 const q=g.createLinearGradient(x,y,x+w,y+h);q.addColorStop(0,'rgba(190,214,226,.22)');q.addColorStop(.45,'rgba(190,214,226,0)');g.fillStyle=q;g.fillRect(x,y,w,h)}
const slab=(g,N,c,a='rgba(255,255,255,.35)',b='rgba(40,34,28,.3)')=>{for(let j=0;j<4;j++){g.fillStyle=a;g.fillRect(0,j*c,N,c*.022);g.fillStyle=b;g.fillRect(0,j*c+c*.022,N,c*.014)}};
const drip=(g,x,y,h,a=.4)=>{const q=g.createLinearGradient(0,y,0,y+h);q.addColorStop(0,`rgba(58,46,32,${a})`);q.addColorStop(1,'rgba(58,46,32,0)');g.fillStyle=q;for(let i=0;i<4;i++)g.fillRect(x+R()*9-4,y,2+R()*3,h*(.5+R()*.5))};
 
const loggia=(g,m,x,y,c,wall,rail)=>{g.fillStyle=wall;g.fillRect(x+c*.03,y+c*.05,c*.94,c*.9);W(g,m,x+c*(R()<.5?.1:.32),y+c*.16,c*.56,c*.7,{pan:3,deep:1.4});const q=g.createLinearGradient(0,y,0,y+c*.6);q.addColorStop(0,'rgba(0,0,0,.6)');q.addColorStop(1,'rgba(0,0,0,.08)');g.fillStyle=q;g.fillRect(x+c*.03,y+c*.04,c*.94,c*.62);if(R()<.55)for(let i=0;i<6;i++){g.fillStyle=CU[R()*6|0];g.fillRect(x+c*(.12+i*.12),y+c*.36,c*.07,c*(.12+R()*.16))}g.fillStyle=rail;g.fillRect(x+c*.01,y+c*.65,c*.98,c*.33);m.fillStyle='#000';m.fillRect(x,y+c*.65,c,c*.35);g.fillStyle='rgba(255,255,255,.4)';g.fillRect(x+c*.01,y+c*.65,c*.98,c*.018)};
const each=(c,f)=>{for(let j=0;j<4;j++)for(let i=0;i<4;i++)f(i,j,i*c,j*c)};
export const layers=[
 (g,m,N,c)=>{tiles(g,N,'#e6e2da',N/72,N/170,.12,.84);slab(g,N,c);each(c,(i,j,x,y)=>{if(i===1)return loggia(g,m,x,y,c,'#d3cdc2','#e9e5dc');if(i===3)return W(g,m,x+c*.34,y+c*.26,c*.3,c*.34,{tr:.35});W(g,m,x+c*(i?.09:.2),y+c*.2,c*(i?.82:.6),c*.52,{pan:i?4:2,tr:j%2?.28:0});g.fillStyle='#f1ede4';g.fillRect(x+c*.1,y+c*.76,c*.8,c*.03);if(R()<.6)drip(g,x+c*.26,y+c*.9,c*.45)});stains(g,N,60,.26)},
 (g,m,N,c)=>{tiles(g,N,'#e3e2dc',N/128,N/128,.1,.88);slab(g,N,c,'rgba(255,255,255,.2)');each(c,(i,j,x,y)=>{if(i===1)return loggia(g,m,x,y,c,'#cfccc2','#dddbd2');if(i===3){W(g,m,x+c*.2,y+c*.24,c*.24,c*.3,{pan:1,fr:FR[1]});g.fillStyle='#a9aaa4';g.fillRect(x+c*.72,y,c*.035,c);g.fillStyle='rgba(0,0,0,.35)';g.fillRect(x+c*.755,y,c*.014,c);g.fillStyle='#8b8c86';g.fillRect(x+c*.7,y+c*.5,c*.075,c*.03);return drip(g,x+c*.3,y+c*.56,c*.4)}
   W(g,m,x+c*.11,y+c*.24,c*.78,c*.48,{pan:j%2?4:3,tr:.3,fr:FR[R()*2|0]});const a=['#7f9a8c','#a8aaa3','#6f8796','#a58f74'][(i+j)%4];g.fillStyle=a;g.fillRect(x+c*.06,y+c*.13,c*.88,c*.07);g.fillStyle='rgba(0,0,0,.4)';g.fillRect(x+c*.06,y+c*.2,c*.88,c*.045);drip(g,x+c*(R()<.5?.26:.74),y+c*.9,c*.5,.5);drip(g,x+c*.11,y+c*.74,c*.24)});stains(g,N,90,.36)},
 (g,m,N,c)=>{tiles(g,N,'#e4dfd8',N/170,N/60,.13,.84);each(c,(i,j,x,y)=>{if(i===1)return loggia(g,m,x,y,c,'#cbc4ba','#eeeae2');if(i===3)W(g,m,x+c*.3,y+c*.14,c*.4,c*.68,{pan:1,fr:FR[2]});else W(g,m,x+c*(i?.1:.24),y+c*.16,c*(i?.8:.52),c*.62,{pan:i?3:2,tr:.72,fr:FR[2]});g.fillStyle='rgba(60,50,42,.22)';g.fillRect(x+c*.12,y+c*.84,c*.76,c*.1)});for(let i=0;i<4;i++){g.fillStyle='rgba(255,255,255,.4)';g.fillRect(i*c,0,c*.05,N);g.fillStyle='rgba(0,0,0,.22)';g.fillRect(i*c+c*.05,0,c*.02,N)}stains(g,N,44,.22)},
 (g,m,N,c)=>{for(let j=0;j<8;j++)for(let i=0;i<8;i++){g.fillStyle=shade('#5d7e88',.72+R()*.5);g.fillRect(i*c/2,j*c/2,c/2,c/2);if(R()<.25){g.fillStyle='rgba(226,228,222,.42)';g.fillRect(i*c/2,j*c/2,c/2,c*(.1+R()*.3))}}m.fillStyle='#e8e8e8';m.fillRect(0,0,N,N);g.fillStyle='#aab4b6';m.fillStyle='#000';for(let i=0;i<8;i++){g.fillRect(i*c/2,0,N/220,N);m.fillRect(i*c/2,0,N/220,N)}for(let j=0;j<4;j++){g.fillStyle='#4b646c';g.fillRect(0,j*c+c*.76,N,c*.24);m.fillStyle='#777';m.fillRect(0,j*c+c*.76,N,c*.24);g.fillStyle='#c2cacb';g.fillRect(0,j*c+c*.75,N,N/170);g.fillRect(0,j*c,N,N/170)}},
 (g,m,N,c)=>{tiles(g,N,'#e6e4de',c/2,c/4,.05,.86);each(c,(i,j,x,y)=>W(g,m,x+1,y+c*.22,c-2,c*.5,{pan:4,fr:'#5f6668'}));for(let j=0;j<4;j++){g.fillStyle='rgba(0,0,0,.28)';g.fillRect(0,j*c+c*.2,N,c*.03)}stains(g,N,20,.14)},
 (g,m,N,c)=>{tiles(g,N,'#e5e0d7',c/3,c/4,.07,.8);each(c,(i,j,x,y)=>{if(i===1)return loggia(g,m,x,y,c,'#cfc8bd','#a9bcbd');if(i===3)W(g,m,x+c*.34,y+c*.12,c*.32,c*.74,{pan:1,fr:FR[2],deep:1.5});else W(g,m,x+c*(i?.08:.17),y+c*.12,c*(i?.84:.66),c*.74,{pan:i?3:2,tr:.74,fr:FR[2],deep:1.5});g.fillStyle='rgba(255,252,244,.4)';g.fillRect(x+c*.06,y+c*.9,c*.88,c*.03)});slab(g,N,c,'rgba(255,255,255,.3)','rgba(40,34,28,.2)');stains(g,N,18,.14)},
 (g,m,N,c)=>{g.fillStyle='#dedad1';g.fillRect(0,0,N,N);for(let i=0;i<N*30;i++){g.fillStyle=R()<.5?'rgba(90,84,76,.24)':'rgba(255,253,246,.3)';g.fillRect(R()*N,R()*N,1.6,1.6)}each(c,(i,j,x,y)=>{W(g,m,x+c*.07,y+c*.2,c*.86,c*.5,{pan:4,tr:.3,fr:'#c3c8c4'});g.fillStyle='#ece8de';g.fillRect(x-c*.03,y,c*.07,c);g.fillStyle='rgba(0,0,0,.25)';g.fillRect(x+c*.04,y,c*.025,c)});slab(g,N,c);stains(g,N,50,.26)}];
export function cage(){const[c,g]=mk(128);g.strokeStyle='#8d9290';g.lineWidth=4;for(let i=0;i<=8;i++){const p=2+i*15.5;g.beginPath();g.moveTo(p,0);g.lineTo(p,128);g.stroke()}g.lineWidth=5;for(const y of[3,44,84,125]){g.beginPath();g.moveTo(0,y);g.lineTo(128,y);g.stroke()}g.strokeStyle='rgba(120,70,40,.8)';g.lineWidth=2;for(let i=0;i<10;i++){const p=2+(i%9)*15.5,y=R()*100;g.beginPath();g.moveTo(p,y);g.lineTo(p,y+22);g.stroke()}g.fillStyle='#c9ccc8';g.fillRect(0,122,6,6);return ct(c)}
export function ac(){const[c,g]=mk(128);g.fillStyle='#d3d0c5';g.fillRect(0,0,128,128);g.fillStyle='#4b4d4b';g.beginPath();g.arc(50,64,40,0,7);g.fill();g.strokeStyle='#b7b5ab';g.lineWidth=2;for(let r=8;r<42;r+=7){g.beginPath();g.arc(50,64,r,0,7);g.stroke()}g.fillStyle='#a7a59b';for(let y=14;y<116;y+=8)g.fillRect(98,y,24,3);g.fillStyle='rgba(90,60,30,.25)';g.fillRect(0,110,128,18);return ct(c)}

export function materials(M){M.cage=fx(new T.MeshStandardMaterial({map:cage(),vertexColors:true,roughness:.55,metalness:.25,alphaTest:.45,side:T.DoubleSide}),{key:'plain'});M.ac=fx(new T.MeshStandardMaterial({map:ac(),roughness:.8}),{key:'plain'})}
export const glsl={pars:'float gCur=0.;vec3 gCurC=vec3(1.);',
  
 map:`float ao=mix(.46,1.,smoothstep(0.,3.6,vFxW.y));float big=.9+.2*vn(vFxW.xz*.11+vFxW.y*.07);diffuseColor.rgb*=ao*big;
  if(vAst.x<7.5&&abs(vAst.x-3.)>.4){float age=.25+.75*fract(vAst.y*.6180);float u=vFuv.x*6.+vAst.y;float st=smoothstep(.56,.9,vn(vec2(u,vFxW.y*.16+vAst.y)))*(.55+.45*vn(vec2(u*3.1,vFxW.y*.5)));float dirt=smoothstep(.42,.8,fbm(vec2(vFuv.x*.9+vAst.y,vFxW.y*.13)));diffuseColor.rgb*=1.-age*(.42*st+.26*dirt)*(1.-gGlass)*(vAst.x>2.5&&vAst.x<5.5?.4:1.);}
  if(vAst.x<6.5&&gGlass>.5){vec2 k=floor(vFuv);float a=h21(k+vAst.y*3.7),b=fract(a*37.),x=fract(vFuv.x);diffuseColor.rgb*=.6+.8*b;if(abs(vAst.x-3.)>.4&&a>.45){float e=.14+.72*fract(a*91.);float side=step(.5,b);gCur=mix(step(x,e),step(1.-e,x),side)*(1.-smoothstep(.35,1.2,fwidth(vFuv.x)));gCurC=mix(vec3(.86,.8,.68),mix(vec3(.62,.7,.72),vec3(.74,.55,.42),step(.6,fract(a*53.))),step(.45,fract(a*17.)));diffuseColor.rgb=mix(diffuseColor.rgb,gCurC*(.34+.1*sin(vFuv.x*120.)),gCur*.85);}}`,
  
 emis:`vec2 cell=floor(vFuv);float fw=max(fwidth(vFuv.x),fwidth(vFuv.y));
  if(vAst.x>7.5){float h=h21(cell+vAst.y*91.7);float on=(.22+.3*h)*smoothstep(.1,1.,uNight);float h2=h21(cell+vAst.y*13.1+4.);vec3 wc=mix(vec3(1.,.62,.28),vec3(.86,.93,1.),step(.78,h2));vec2 iv=fract(vFuv);float room=.35+.75*smoothstep(1.0,.1,length(iv-vec2(.5,.8)))+.25*vn(iv*7.+h*40.);totalEmissiveRadiance+=wc*on*gGlass*room*.9*(.35+.65*uNight);}
  else{float ofc=step(2.5,vAst.x)*step(vAst.x,4.5),pub=step(5.5,vAst.x);float h=h21(cell+vAst.y*91.7),z=h21(vec2(floor(cell.x/4.),cell.y)+vAst.y*7.3);
   float p=mix(mix(.40,.36,ofc),.16,pub)*(.8+.4*fract(vAst.y*.317));float r=mix(h,z*.82+h*.18,ofc);float on=mix(step(1.-p*uNight,r),p*uNight*.8,smoothstep(.5,2.,fw));
   float dim=1.;${CITY.facades==='metro'?`{ float md=floor(fract(vAst.y*.7391+floor(vAst.x)*.37)*5.),ff=smoothstep(.5,2.,fw);
    if(md<.5)on*=mix(step(.45,h21(cell*2.3+7.)),.55,ff);else if(md<1.5){float fl=step(.62,h21(vec2(cell.y,vAst.y*3.1)));on=mix(fl*step(.12,h),fl*.85,ff)*uNight;dim=.62;}else if(md<2.5){float cl=step(.80,h21(vec2(cell.x,vAst.y*5.3)));on=mix(max(cl,on*step(.7,h21(cell+31.))),.30,ff)*uNight;dim=.8;}else if(md<3.5){float bk=step(.55,h21(vec2(floor(cell.x/5.),floor(cell.y/3.))+vAst.y));on=bk*step(.1,h)*uNight*mix(1.,.8,ff);dim=.55;}else on*=mix(step(.78,h21(cell*3.1+9.)),.22,ff);}`:''}
   float h2=h21(cell+vAst.y*13.1+4.),h3=h21(cell*1.7+vAst.y*5.9+2.);vec3 wc=h2<.40?vec3(1.,.58,.26):h2<.66?vec3(1.,.78,.52):vec3(.80,.91,1.);wc=mix(wc,h2<.25?vec3(1.,.82,.58):vec3(.86,.94,1.),max(ofc,pub));
   float tv=step(.93,h2)*(1.-max(ofc,pub));wc=mix(wc,vec3(.22,.42,1.),tv);
   float lum=mix(.18+1.0*h3*h3,.4+.35*h3,ofc);lum*=mix(1.,.45+.5*vn(vec2(uTime*2.7+h*60.,h*31.)),tv);
   vec2 iv=fract(vFuv);float room=.22+.95*smoothstep(.85,.05,length((iv-vec2(.35+.3*h3,.86))*vec2(1.,.9)))+.3*vn(iv*6.+h*40.)*(1.-ofc);
   float cu=mix(room,.42,gCur);wc*=mix(vec3(1.),gCurC*1.1,gCur);
   totalEmissiveRadiance+=wc*on*gGlass*cu*lum*dim*1.25*(.35+.65*uNight);}`};
function cageGeo(){const g=new Geo(),s=[.86,.87,.85],b=(a,p,c,d,n,uv)=>g.quad(a,p,c,d,n,uv,s),x=.5,y=.5,z=.5;b([-x,-y,z],[x,-y,z],[x,y,z],[-x,y,z],[0,0,1],[0,0,1,1]);b([-x,-y,-z],[-x,-y,z],[-x,y,z],[-x,y,-z],[-1,0,0],[0,0,.34,1]);b([x,-y,z],[x,-y,-z],[x,y,-z],[x,y,z],[1,0,0],[0,0,.34,1]);const O=[.004,.004,.02,.02];g.quad([-x,-y,z],[-x,-y,-z],[x,-y,-z],[x,-y,z],[0,1,0],O,[.62,.6,.55]);g.quad([-x-.04,y,z+.25],[x+.04,y,z+.25],[x+.04,y+.16,-z],[-x-.04,y+.16,-z],[0,.95,.3],O,[.5,.56,.54]);return g.build()}
 
const c3=a=>a.map(rgb),RED=rgb('#a37c6e');
const METRO=CITY.facades==='metro';
export const TYPES={
 lumi:{ly:10,bay:5,fh:5,fin:.12,crown:1,pal:c3(['#f4f4f1'])},
 panel:{ly:9,bay:5,fh:5,fin:.12,crown:1,pal:c3(['#dcdbd6','#c9c8c3','#d6cfc3'])},
 apt:{ly:1,bay:3.1,fh:3.1,pat:['0112','2110','0121','3011'],dep:.95,enc:.42,cage:.29,ac:.36,pal:c3(['#f4f1e8','#e2e4de','#ece2d0','#d6dbd5','#e9d8c6','#c3c6c2','#d3b79d','#c9d3cf'])},
 shop:{ly:4,bay:3.8,fh:3.4,ac:.06,pal:c3(['#ece9e1','#dcdad3','#d3cbbd','#c9cdcb'])},
 town:{ly:1,bay:3.6,fh:3.3,pat:['0','2'],cage:.26,ac:.32,pal:c3(['#f3efe5','#dfe1dc','#ead9c4','#cfd6d6','#d9c0a6','#efe9dc','#c9c6bd'])},
 mansion:{ly:0,bay:3.3,fh:3.2,pat:['01103','0110','3012','0211'],dep:1.1,enc:.14,cage:.1,ac:.24,belt:1,pal:c3(['#f1e8d6','#e8e4da','#dfceb8','#d5d3cc','#ecdcc9','#c2ab92','#f4f1e9','#b3b1ab'])},
 condo:{ly:2,bay:3.2,fh:3.2,pat:['0310','2013','0130','2103'],dep:1.1,enc:.06,cage:.04,ac:.14,pier:.22,pal:c3(['#ecebe4','#d2d3d2','#dccab5','#c0bdb7','#f1ebde','#bda48c','#a6a39d'])},
 lux:{ly:5,bay:3.9,fh:3.4,pat:['0110','2112','0121'],dep:1.3,pier:.38,belt:1,crown:1,pal:c3(['#efe7d7','#dbd6cc','#c8c2b8','#f2ede3','#c4b5a2'])},
 hotel:{ly:5,bay:3.4,fh:3.2,pat:['0'],pier:.16,belt:1,fin:.18,crown:1,pal:c3(['#f1eadc','#dccfbd','#ccc9c3'])},
 glass:{ly:3,bay:3,fh:3.9,pier:.2,crown:1,pal:c3(['#dbe8ec','#c8d9df','#d2dfd7','#b9c8d4'])},
 office:{ly:4,bay:4.2,fh:3.9,fin:.45,crown:1,pal:c3(['#f1efe9','#d9dad9','#b9b4a9','#e6dfd2','#a9adae'])},
 gov:{ly:6,bay:3.7,fh:3.7,pier:.45,belt:1,ac:.12,pal:c3(['#ebe5d8','#dcdbd5','#dbc7b1'])},
 school:{ly:6,bay:3.7,fh:3.7,hall:2.2,ac:.1,pal:c3(['#f2eadb','#ead9c7','#e2e6df'])}};
 
if(METRO){TYPES.office.pal=c3(['#e2cfa9','#c08f6c','#d9d4c6','#8ea3b0','#cbb48c','#a8705a']);TYPES.lux.pal=c3(['#ecdcbc','#d1b087','#b98d70','#e8e2d2','#9fb0b4']);TYPES.glass.pal=c3(['#a9cbdb','#8fb4c9','#b9d2c6','#86a2bd']);TYPES.hotel.pal=c3(['#efdcb6','#d8b48c','#c99a7c'])}
const ROOF=['#8b8a84','#9a968c','#5d7f63','#6d8d70','#8f7a6c','#a19c92','#77807c'].map(rgb),TIN=['#5f8596','#7a9a86','#a9aeac','#93705d','#8f9aa0','#b9b6aa'].map(rgb),conc=rgb('#b2afa6'),dark=rgb('#4d4b48'),INFILL=rgb('#d9dcd8');
 
export function typeOf(st,h,L,area,r,kd){if(kd&&TYPES[kd]&&!(METRO&&kd==='school'))return kd; if(METRO)return h<16&&area<260?'shop':h<24?(r<.5?'office':'hotel'):r<.35?'glass':r<.55?'office':'lux';if(st===6)return h>30||L*L/area<2.2?'gov':'school';if(st===3)return h<13?'town':'glass';if(st===4)return h<13?'town':h<24&&r<.4?'mansion':'office';
 if(h<17.8)return h<8||area<130||r<.16?'town':'apt';if(h<25)return st===1||r<.35?'apt':st===5?'condo':'mansion';if(st===5)return r<.62?'lux':'condo';if(st===2)return'condo';if(st===1)return r<.5?'condo':'mansion';return r<.8?'mansion':'condo'}
 
function parGeo(){const g=new Geo(),w=[1,1,1],s=[.72,.72,.72],x=.5,z=.12;g.quad([-x,-.2,z],[x,-.2,z],[x,1,z],[-x,1,z],[0,0,1],[0,0,1,1],w);g.quad([-x,1,z],[x,1,z],[x,1,-.06],[-x,1,-.06],[0,1,0],[0,0,1,1],w);g.quad([-x,-.2,-1],[x,-.2,-1],[x,-.2,z],[-x,-.2,z],[0,-1,0],[0,0,1,1],s);for(const e of[-x,x])g.quad([e,-.2,-.0],[e,-.2,z],[e,1,z],[e,1,0],[Math.sign(e),0,0],[0,0,1,1],s);return g.build()}
 
function acGeo(){const g=new T.BoxGeometry(.8,.55,.32),a=[...g.index.array];g.setIndex([...a.slice(0,12),...a.slice(18,30)]);return g}
let G_;export function init(){G_={cage:cageGeo(),ac:acGeo(),par:parGeo()}}
const mul=(c,k)=>c.map(v=>Math.min(1,v*k)),hex=c=>new T.Color(...c);
 
 
 
export function settle(b,cfg,D){const ho=new Set(cfg._roofs?.hang),hh=cfg._roofs?.height||{},dn=cfg._roofs?.down||{},out=new Map(),up=b.map((v,i)=>i).filter(i=>b[i][2]>=3.5&&!ho.has(b[i][9])&&dn[b[i][9]]==null).sort((i,j)=>b[i][2]-b[j][2]);if(!up.length&&!b.some(v=>hh[v[9]]||dn[v[9]]!=null))return out;
 const B=b.map((v,i)=>{const R=v[7].map(D),x=R[0].map(p=>p[0]),z=R[0].map(p=>p[1]);const e={i,R,H:hh[v[9]]??cfg[v[9]]?.height??v[1]/10,y0:dn[v[9]]??v[2]/10,roof:v[4],ok:v[2]<3.5||ho.has(v[9])||dn[v[9]]!=null,x0:Math.min(...x),x1:Math.max(...x),z0:Math.min(...z),z1:Math.max(...z)};if(hh[v[9]]||dn[v[9]]!=null)out.set(i,e);return e}),of=new Map(B.map(v=>[v.i,v]));
 const inn=(v,x,z)=>inRing(v.R[0],x,z)&&!v.R.slice(1).some(h=>inRing(h,x,z)),sd=(x,z,a,c)=>{const dx=c[0]-a[0],dz=c[1]-a[1],l=dx*dx+dz*dz||1,t=Math.max(0,Math.min(1,((x-a[0])*dx+(z-a[1])*dz)/l));return Math.hypot(x-a[0]-t*dx,z-a[1]-t*dz)};
  
 const side=(f,v)=>{let L=0;f.R[0].forEach((p,i)=>{const q=f.R[0][(i+1)%f.R[0].length],l=Math.hypot(q[0]-p[0],q[1]-p[1]),n=Math.ceil(l/.5)||1;for(let k=0;k<n;k++){const t=(k+.5)/n,x=p[0]+(q[0]-p[0])*t,z=p[1]+(q[1]-p[1])*t;if(x>v.x0-.3&&x<v.x1+.3&&z>v.z0-.3&&z<v.z1+.3&&(inn(v,x,z)||v.R.some(r=>r.some((a,j)=>sd(x,z,a,r[(j+1)%r.length])<.3))))L+=l/n}});return L};
 for(const i of up){const f=of.get(i),P=[],S=Math.max(.4,Math.sqrt((f.x1-f.x0)*(f.z1-f.z0))/9);for(let x=f.x0+S/2;x<f.x1;x+=S)for(let z=f.z0+S/2;z<f.z1;z+=S)if(inn(f,x,z))P.push([x,z]);if(!P.length)P.push(f.R[0][0]);
  const nb=B.filter(v=>v!==f&&v.ok&&!v.roof&&v.x0<f.x1+.3&&v.x1>f.x0-.3&&v.z0<f.z1+.3&&v.z1>f.z0-.3).map(v=>({v,c:P.filter(p=>inn(v,...p)).length/P.length}));
  if(!nb.some(({v,c})=>v.H>=f.y0-.35&&v.y0<f.y0&&c>.1||Math.min(v.H,f.H)-Math.max(v.y0,f.y0)>=1&&side(f,v)>1)){const u=nb.filter(n=>n.c>.5&&n.v.y0<f.y0).sort((a,c)=>c.v.H-a.v.H)[0];if(u&&!f.roof){const gap=f.y0-u.v.H;if(u.v.H!==12&&gap<f.y0*.3){f.y0-=gap;f.H-=gap;out.set(i,f)}else{u.v.H=f.y0;out.set(u.v.i,u.v)}}else{f.y0=Math.max(0,...nb.filter(n=>n.c>.5).map(n=>n.v.H));out.set(i,f)}}
  f.ok=true}
 return out}
 
export function*base(ctx,c,out){let tk=performance.now();const K=out.city,S=c.store,q=ctx.q,lite=(q.lite&&!q.phone);S.shops=[];S.cage=[];S.ac=[];S.par=[];S.tank=[];S.pipe=[];S.near=[];S.ao=new Geo();
 const fix=settle(c.D.b,ctx.cfg,r=>dec(c,r));let bn=-1;for(const[st0,H0,mh0,src,roof,col0,arc0,rings,sd,id,kd]of c.D.b){bn++;if(performance.now()-tk>3){yield;tk=performance.now()}const pf=ctx.cfg[id]||{},fx_=fix.get(bn),st=pf.style??(st0===10?6:st0),H=fx_?fx_.H*10:pf.height?pf.height*10:H0,mh=fx_?fx_.y0*10:mh0,arc=pf.arcade||arc0,RR=rings.map(r=>dec(c,r)),o=RR[0],h=H/10,y0=mh/10,r=rnd(sd+3),r2=rnd(sd+41),seed=sd%997;
   
  if(ctx.cfg._kit?.(o)){if(y0<2.5&&!roof)RR.forEach(ring=>ring.forEach((e0,i)=>ctx.walls.add(e0,ring[(i+1)%ring.length],c.tag)));continue}
  if(roof){K.poly(RR,h,conc,9,0);K.poly(RR,h-.25,conc,9,0,.12,true);o.forEach((p,i)=>{const q2=o[(i+1)%o.length];K.wall(p,q2,h-.25,h,0,1,0,.1,conc,9,0);if(Math.hypot(q2[0]-p[0],q2[1]-p[1])>3)K.box(p[0],y0,p[1],.2,h-y0,.2,0,dark)});continue}
   
  if(st0===9){const cl=mul([.62,.6,.56],.86+.2*rnd(sd+9));RR.forEach(ring=>ring.forEach((e0,i)=>{const e1=ring[(i+1)%ring.length],l=Math.hypot(e1[0]-e0[0],e1[1]-e0[1]);if(l<.02)return;K.wall(e0,e1,y0,h,0,l*.2,0,h*.2,cl,9,0);if(y0<2.5)ctx.walls.add(e0,e1,c.tag)}));K.poly(RR,h,ROOF[sd%ROOF.length],9,0,.08);continue}
  let best=0,bi=0,ar=0;o.forEach((p,i)=>{const q2=o[(i+1)%o.length],l=Math.hypot(q2[0]-p[0],q2[1]-p[1]);ar+=p[0]*q2[1]-q2[0]*p[1];if(l>best){best=l;bi=i}});ar=Math.abs(ar/2)||1;
  const tn=pf.type&&TYPES[pf.type]?pf.type:typeOf(st,h,best,ar,r2,kd),ty=TYPES[tn],pal=ty.pal,resid=ty.dep>0||tn==='town';let cc=pf.color?rgb(pf.color):resid&&rnd(sd+77)<.055?RED:col0>=0?(METRO?rgb(col0):soft(rgb(col0))):pal[(sd>>2)%pal.length];cc=mul(cc,pf.color||METRO&&col0>=0?.94:.74+.24*rnd(sd+9));
  const ground=y0<2.5,gh=ground&&st0!==10&&h>7&&!(fx_&&mh0>25)?(pf.groundH||(st===3||st===4?5:4)):0,fh=pf.levels?(h-gh)/(pf.levels-(gh?1:0)):ty.fh*(METRO&&h>24?[1,1.1,.92,1.24][(sd>>6)%4]:1),nf=Math.max(1,Math.round((h-y0-gh)/fh)),bay=pf.bay||ty.bay*(METRO?[.72,1,1.35,1.9,1.15][(sd>>4)%5]:1) ,par=h>7&&y0<h-3?(ty.crown?1.6:1.05):.15,v0=(sd>>3)%4,round=o.length>24,F=(h-y0-gh)/nf,yb=y0+gh,pat=pf.pattern||(ty.pat?ty.pat[(sd>>5)%ty.pat.length]:null),ly=pf.style??(tn==='town'?[1,0,1,2][sd%4]:ty.ly),trim=mul(cc,ty.ly===4?.74:.92),fine=!round&&ground&&st0!==10&&h>7&&(!lite||pf.type);
  RR.forEach((ring,ri)=>ring.forEach((e0,i)=>{const e1=ring[(i+1)%ring.length],L0=Math.hypot(e1[0]-e0[0],e1[1]-e0[1]);if(L0<.02)return;
    
   const jt=round||L0<.6?0:(id%8)*.01,L=L0+2*jt,wx=(e1[0]-e0[0])/L0,wz=(e1[1]-e0[1])/L0,p=[e0[0]+(wz-wx)*jt,e0[1]-(wx+wz)*jt],q2=[e1[0]+(wz+wx)*jt,e1[1]+(wz-wx)*jt],nb=Math.max(L<1.6?0:1,Math.round(L/bay)),u0=(i*3+sd)%4,un=nb||L/bay*.12,ux=(q2[0]-p[0])/L,uz=(q2[1]-p[1])/L,nx=uz,nz=-ux,A=Math.atan2(uz,ux),bw=L/(nb||1),U=4*((sd+i*7)%61);
   const at=(k,d=0)=>[p[0]+ux*bw*k+nx*d,p[1]+uz*bw*k+nz*d],front=fine&&ri===0&&L>=(lite?12:6)&&nb>1;
    
   const ledge=(y,t,d,cl)=>S.near.push(K=>{const a=at(0,d),b=at(nb||1,d),a0=at(0),b0=at(nb||1);K.wall(a,b,y,y+t,0,L*.15,0,.1,cl,9,0);K.quad([a0[0],y,a0[1]],[b0[0],y,b0[1]],[b[0],y,b[1]],[a[0],y,a[1]],[0,-1,0],[0,0,1,.1],mul(cl,.6),9,0);K.quad([a[0],y+t,a[1]],[b[0],y+t,b[1]],[b0[0],y+t,b0[1]],[a0[0],y+t,a0[1]],[0,1,0],[0,0,1,.1],cl,9,0)});
    
   if(ground&&!(gh&&ctx.shops))ctx.walls.add(e0,e1,c.tag);
   if(!nb)K.wall(p,q2,yb,h,un,0,v0,v0+nf,mul(cc,ty.ly===3?.6:.9),9,seed);
   else if(tn==='school'&&!lite&&i===bi&&L>12&&ri===0&&ground){  
    const D=ty.hall,a=at(0,-D),b=at(nb,-D);K.wall(a,b,yb,h,U+nb,U,v0,v0+nf,mul(cc,.8),ly,seed);K.wall(p,a,yb,h,0,.3,0,1,cc,9,0);K.wall(b,q2,yb,h,0,.3,0,1,cc,9,0);
    for(let f=0;f<=nf;f++){const y=yb+f*F,t=f<nf?1.25:.3;K.wall(p,q2,y-.25,y-.25+t,0,L*.15,0,.2,f%2?mul(cc,1.05):cc,9,0);K.quad([p[0],y-.25,p[1]],[q2[0],y-.25,q2[1]],[b[0],y-.25,b[1]],[a[0],y-.25,a[1]],[0,-1,0],[0,0,L*.2,.4],mul(cc,.7),9,0)}for(let k=0;k<=nb;k++){const m=at(Math.min(nb-.06,Math.max(.06,k)),.08);K.box(m[0],yb,m[1],.42,h-yb,.42,A,trim)}}
   else if(tn==='town'&&nb>1&&ri===0){const w=2-(sd&1);for(let k=0;k<nb;k+=w){const e=Math.min(nb,k+w),z=sd+i*13+k*7,cl=nb>2?mul(pal[(rnd(z)*pal.length)|0],.88+.14*rnd(z+1)):cc;K.wall(at(k),at(e),yb,h,U+k+e-k+(rnd(z+2)*3|0),U+k+(rnd(z+2)*3|0),v0+(z%4),v0+(z%4)+nf,cl,nb>2?[1,0,2,1][(rnd(z+3)*4)|0]:ly,seed+k)}}
   else if(front&&ty.dep){  
     
    const I0=K.i;K.i=K.fr??=[];K.wall(p,q2,yb,h,U+nb+(sd&3),U+(sd&3),v0,v0+nf,mul(cc,.97),ly,seed);K.i=K.nr??=[];
    for(let k=0;k<nb;k++){const m=Math.min(k,nb-1-k),e=rnd(sd+i*31+k*7);let cl=+pat[m%pat.length];const slot=cl===1&&k>0&&k<nb-1;if(cl===1&&!slot)cl=0;const u=U+4*(k+1)+cl,v=v0+(e*4|0),a=at(k),b=at(k+1);
     if(!slot){K.wall(a,b,yb,h,u+1,u,v,v+nf,cc,ly,seed);continue}
     const ai=at(k,-ty.dep),bi_=at(k+1,-ty.dep);K.wall(ai,bi_,yb,h,u+1,u,v,v+nf,mul(cc,.86),ly,seed);K.wall(a,ai,yb,h,0,.15,0,1,mul(cc,.78),9,0);K.wall(bi_,b,yb,h,0,.15,0,1,mul(cc,.78),9,0);
     const mid=at(k+.5),rail=tn==='lux'?[.62,.72,.72]:rnd(sd+5)<.45?trim:mul(cc,.9);for(let f=0;f<nf;f++){const g=rnd(sd+i*977+f*131+k*17),y=yb+f*F;if(g<ty.enc){const w=U+4*(k+9)+(g*50|0)%2*2;K.wall(at(k+.02,.04),at(k+.98,.04),y,y+F,w+1,w,v+f,v+f+1,mul(INFILL,.8+g*.5),1,seed)}else{S.par.push([mid[0],y+.02,mid[1],A+Math.PI,[bw*.985,F/3.1,ty.dep],hex(rail)]);if(g>1-ty.cage*.6)S.cage.push([mid[0]+nx*.1,y+F*.62,mid[1]+nz*.1,A+Math.PI,[bw*.95,F*.6,.2]])}}}K.i=I0}
   else K.wall(p,q2,yb,h,U+nb+(sd&3),U+(sd&3),v0,v0+nf,cc,ly, tn==='lumi'?.22:seed);
   K.wall(p,q2,h,h+par,0,L*.2,0,.2,mul(cc,.92),9,0);
   if(front&&!lite){const lt=ty.crown?.35:.2;ledge(h+par-lt,lt,ty.crown?.35:.14,trim);if(ty.belt&&h>16){ledge(yb+F*(h>30?2:1)-.15,.3,.2,trim)}
    if(ty.fin&&L>7)for(let f=1;f<nf;f++)ledge(yb+f*F-.1,.14,ty.fin,trim);
    if(ty.pier&&L>9)S.near.push(K=>{const d=ty.pier,w=tn==='glass'?.07:tn==='hotel'?.22:.3,step=ty.dep?2:1;for(let k=0;k<=nb;k+=step){const j=Math.min(nb-w/bw,Math.max(w/bw,k)),a=at(j-w/bw),b=at(j+w/bw),a1=at(j-w/bw,d),b1=at(j+w/bw,d);K.wall(a1,b1,yb,h+par*.7,0,.1,0,1,trim,9,0);K.wall(a,a1,yb,h+par*.7,0,.1,0,1,mul(trim,.86),9,0);K.wall(b1,b,yb,h+par*.7,0,.1,0,1,mul(trim,.86),9,0)}})}
   if(gh)S.shops.push({h,p,q:q2,L,ux,uz,nx,nz,gh,nb,u0,un,st,cc,seed,sd,i,outer:ri===0,arcade:ri===0&&arc.includes(i),signs:pf.signs?.filter(s=>s.edge===i&&ri===0),type:tn});
   if(ground&&L>2&&!round&&!lite){const Q=S.ao,a=[p[0]+nx*1.5,p[1]+nz*1.5],b=[q2[0]+nx*1.5,q2[1]+nz*1.5],k=Q.v(p[0],.01,p[1],0,1,0,0,0,WHITE);Q.v(q2[0],.01,q2[1],0,1,0,0,0,WHITE);Q.v(b[0],.01,b[1],0,1,0,1,0,WHITE);Q.v(a[0],.01,a[1],0,1,0,1,0,WHITE);Q.i.push(k,k+1,k+2,k,k+2,k+3)}
   if(ri===0&&(ty.cage||ty.ac)&&nb&&L>2.6&&ground&&h<60)for(let k=0;k<nb;k++){const m=Math.min(k,nb-1-k);if(front&&ty.dep&&+pat[m%pat.length]===1&&k>0&&k<nb-1)continue;for(let f=0;f<Math.min(nf,7);f++){const e=rnd(sd+i*977+f*131+k*17+5),s=e>.8?1:-1,y=yb+(f+.5)*F,t=at(k+.5);if(e<(ty.cage||0)&&h>7)S.cage.push([t[0]+nx*.24,y+F*.02,t[1]+nz*.24,A+Math.PI,[bw*.86,F*.58,.5]]);else if(e>1-(ty.ac||0)&&h>7)S.ac.push([t[0]+ux*bw*.24*s+nx*.17,y-F*.4,t[1]+uz*bw*.24*s+nz*.17,A+Math.PI])}}
   if(front&&!lite&&(tn==='apt'||tn==='town')&&L>7)for(const k of[.06,nb-.06])if(rnd(sd+i+k*9)<.7)S.pipe.push([at(k,.1),yb-.6,h+par*.4,A]);
  }));
  K.poly(RR,h,tn==='glass'||tn==='office'?ROOF[0]:ROOF[sd%ROOF.length],9,0,.08);if(y0>2.5)K.poly(RR,y0,conc,9,0,.1,true);
  if(h>7&&best>7&&y0<h-3){const p=o[bi],q2=o[(bi+1)%o.length],ux=(q2[0]-p[0])/best,uz=(q2[1]-p[1])/best,A=Math.atan2(uz,ux),P=(t,d)=>[p[0]+ux*best*t-uz*d,p[1]+uz*best*t+ux*d],fit=(s,e,w)=>[[-e,-w],[e,-w],[e,w],[-e,w]].every(([a,b])=>inRing(o,s[0]+ux*a-uz*b,s[1]+uz*a+ux*b)),t0=.35+r*.3,s=P(t0,4.2);
   if(fit(s,2.6,2.2)){const th=h>25?4.6:2.9;K.box(s[0],h,s[1],4.4,th,3.6,A,mul(cc,.95),9,0);K.box(s[0],h+th,s[1],4.8,.18,4,A,trim);if(h<46&&!METRO)for(const e of[-1.1,1.1])S.tank.push([s[0]+ux*e,h+th+.18,s[1]+uz*e])}
    
   if(!METRO&&(tn==='apt'||tn==='town')&&r2+r<1.35){const T_=TIN[(sd>>4)%TIN.length],side=t0>.5?.26:.74;for(const w of[best*.2,best*.12,2.4]){const s2=P(side,4.6);if(w<2||!fit(s2,w+.3,3.6))continue;const hh=2.5,cs=ux,sn=uz,pt=(a,b,y)=>[s2[0]+cs*a-sn*b,y,s2[1]+sn*a+cs*b];K.box(s2[0],h,s2[1],w*2,hh,6.4,A,mul(T_,.95),9,0);const a=pt(-w-.3,-3.7,h+hh),b=pt(w+.3,-3.7,h+hh),d=pt(w+.3,3.7,h+hh+1.1),e=pt(-w-.3,3.7,h+hh+1.1);K.quad(a,e,d,b,[0,1,0],[0,0,2,1],mul(T_,1.15),9,0);K.box(...pt(0,-3.24,h+1.1),w*1.7,.9,.05,A,[.12,.15,.17]);break}}
   if(ty.crown&&h>25&&!lite){const s3=P(.5,Math.min(9,ar/best/2));if(fit(s3,best*.22,3))K.box(s3[0],h,s3[1],best*.4,3.4,5.4,A,mul(cc,.9),9,0)}}}}
export function*detail(ctx,c,out){const s=c.store,lite=(ctx.q.lite&&!ctx.q.phone);if(!lite){const V=out.vc,tin=[.72,.75,.76];out.mesh(s.ao,'ao',20,{recv:false});out.inst(G_.cage,'cage',s.cage);out.inst(G_.ac,'ac',s.ac);out.inst(G_.par,'vc',s.par,{recv:true});
  for(const f of s.near)f(V);
  for(const[x,y,z]of s.tank){const n=7,R_=.72;for(let i=0;i<n;i++){const a=i/n*6.2832,b=(i+1)/n*6.2832;V.wall([x+Math.cos(a)*R_,z+Math.sin(a)*R_],[x+Math.cos(b)*R_,z+Math.sin(b)*R_],y,y+1.7,0,1,0,1,tin,12);const k=V.v(x,y+2,z,0,1,0,0,0,tin,12);V.v(x+Math.cos(b)*R_,y+1.7,z+Math.sin(b)*R_,0,1,0,0,0,tin,12);V.v(x+Math.cos(a)*R_,y+1.7,z+Math.sin(a)*R_,0,1,0,0,0,tin,12);V.i.push(k,k+1,k+2)}}
  for(const[m,y,y1,A]of s.pipe){const a=[m[0]-Math.cos(A)*.06,m[1]-Math.sin(A)*.06],b=[m[0]+Math.cos(A)*.06,m[1]+Math.sin(A)*.06];V.wall(a,b,y,y1,0,1,0,1,[.52,.53,.5],9)}}
 else if(c.dist<1){out.inst(G_.cage,'cage',s.cage.filter((_,i)=>i%2));out.inst(G_.ac,'ac',s.ac.filter((_,i)=>i%3===0))}}
