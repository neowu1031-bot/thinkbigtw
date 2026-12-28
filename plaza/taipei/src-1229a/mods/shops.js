// 模組：店面騎樓。騎樓（磁磚柱、地磚高低差、日光燈）、9 種店面室內、招牌（只有純色塊，不放字）、夜晚照到地面的光。全部示意
import * as T from 'three';import {R,mk,shade,tiles,stains} from '../core/tex.js';import {Geo,rnd,rgb,dec,inRing} from '../core/geo.js';import {U} from '../core/fx.js';import {leaves} from './street.js';import {interiors} from './shopart.js';
export const id='shops';
/* 店種：0 便利商店 1 小吃店 2 早餐店 3 藥局 4 五金行 5 洗衣店 6 辦公大廳 7 鐵捲門 8 機車行 9 公寓大門
   牆面貼圖第 7 層的 ast.y 是代碼：種類*1000＋旗標*100＋亂數(0–99)。旗標：1＝兩間打通
   20 磁磚柱與牆（uv＝公尺）21 騎樓地（u 公尺、v 離店面幾公尺）22 騎樓天花（u 燈格、v 深度）23 橫招 24 舊直招（已不用）30 背街牆，每間由著色器挑 */
// 招牌另用 100000 以上：((直式*100＋字表列)*200＋樣式)；ast.x＝6.6＋長寬比/15，仍落在第 7 層
const SGN=(ve,w,ly,ink,wear)=>100000+((ve?100:0)+w)*200+ly+ink*5+wear*40,ASP=a=>6.6+.8*Math.max(.3,Math.min(11.8,a))/12;
const CODE=(ty,fl,r)=>ty*1000+fl*100+Math.min(99,r*100|0);
// 8 個門面，4 欄 × 2 列：0 便利商店 1 整面敞開 2 早餐店檯面 3 藥局 ｜ 4 公寓大門 5 洗衣店 6 大廳 7 鐵捲門
export const layer=(g,m,N,c)=>{tiles(g,N,'#b9b4a8',N/88,N/64,.12,.82);const H=N/2;
 for(let i=0;i<8;i++){const ox=(i%4)*c,oy=i<4?N:H,X=a=>ox+a/3.3*c,Y=h=>oy-h/4*H,W=w=>w/3.3*c,V=h=>h/4*H;
  const gl=(x,y,w,h)=>{g.fillStyle='#23292b';g.fillRect(X(x),Y(y+h),W(w),V(h));m.fillStyle='#fff';m.fillRect(X(x),Y(y+h),W(w),V(h))},f=(x,y,w,h,cl)=>{g.fillStyle=cl;g.fillRect(X(x),Y(y+h),W(w),V(h));m.fillStyle='#000';m.fillRect(X(x),Y(y+h),W(w),V(h))},A='#b4b9b9',al=(x,y,w,h)=>{f(x,y,w,h,A);g.fillStyle='rgba(0,0,0,.35)';g.fillRect(X(x+w)-1,Y(y+h),1,V(h))};
  g.fillStyle='rgba(0,0,0,.4)';g.fillRect(X(0),Y(3.32),c,V(.1));
  if(i===0){gl(.06,.1,3.18,3.05);f(.06,0,3.18,.1,'#8d9191');al(.06,3.1,3.18,.09);al(.06,2.35,3.18,.06);for(const x of[.06,.98,1.62,2.27,3.19])al(x,.1,.05,x===1.62?2.3:3);f(.2,.35,.55,.75,'#e9e6dc');f(2.45,.35,.6,.42,'#d9b23c')}
  if(i===1){gl(.14,0,3.02,3.0);f(.1,3,3.1,.28,'#8a8f8e');for(let k=0;k<5;k++)f(.1,3.02+k*.055,3.1,.012,'#5f6463');f(.08,0,.07,3.1,'#7a7f7e');f(3.15,0,.07,3.1,'#7a7f7e')}
  if(i===2){gl(.12,0,3.06,3.0);f(.1,3,3.1,.26,'#9aa09e');f(.12,0,2.1,1.02,'#b9bfc0');for(let k=0;k<4;k++)f(.16+k*.52,.08,.47,.82,k%2?'#aab1b2':'#b2b9ba');f(.12,.98,2.1,.05,'#e2e6e6');f(2.2,0,.05,3,'#80868a');f(.12,1.9,2.1,.03,'#8f9596')}
  if(i===3){gl(.06,.32,3.18,2.85);f(.06,0,3.18,.32,'#e6e4dc');f(.06,3.1,3.18,.1,'#dfe2e0');for(const x of[.06,1.0,2.25,3.18])al(x,.0,.055,3.15);gl(1.06,.06,1.19,2.2);al(1.63,.06,.05,2.2);al(1.05,2.25,1.2,.07);f(1.5,.95,.035,.45,'#e8eaea');f(1.77,.95,.035,.45,'#e8eaea');f(.18,.5,.6,.85,'#cfe0d6');f(2.42,.5,.62,.5,'#e7ddc6')}
  if(i===4){const d='#9da3a4';f(.7,0,1.55,2.55,'#5a5d5c');f(.76,0,1.43,2.48,d);for(let k=0;k<9;k++)f(.86+k*.14,1.15,.045,1.15,k%2?'#6d7374':'#c9cecf');f(.84,.12,.6,.9,'#8d9394');f(1.52,.12,.58,.9,'#8d9394');f(1.46,0,.03,2.48,'#4b4f50');f(1.55,1.02,.12,.05,'#e3e5e5');gl(.76,2.6,1.43,.4);f(1.46,2.6,.03,.4,d);for(let a=0;a<3;a++)for(let b=0;b<4;b++){f(2.45+a*.24,1.05+b*.2,.22,.18,'#a7adad');f(2.48+a*.24,1.17+b*.2,.16,.025,'#3c3f3f')}f(.36,1.25,.2,.42,'#6c7172');for(let b=0;b<4;b++)f(.4,1.3+b*.09,.12,.04,'#d8d6cd')}
  if(i===5){gl(.06,.06,3.18,3.1);al(.06,3.08,3.18,.09);f(.06,0,3.18,.07,'#6f7475');for(const x of[.06,1.6,3.18])al(x,0,.05,3.15);al(.06,1.05,1.55,.035)}
  if(i===6){g.fillStyle='#a79f93';g.fillRect(X(0),Y(4),c,H);for(let y=0;y<4;y+=.8)for(let x=0;x<3.3;x+=1.1){g.fillStyle=shade('#b3aa9d',.93+R()*.14);g.fillRect(X(x)+1,Y(y+.8)+1,W(1.1)-1.5,V(.8)-1.5)}gl(.1,.05,3.1,3.35);const k='#5c5a55';f(.1,3.36,3.1,.08,k);for(const x of[.1,1.08,2.17,3.16])f(x,0,.045,3.4,k);f(.1,2.5,3.1,.05,k);f(1.6,0,.04,2.5,k);f(1.5,.9,.04,.6,'#d4d2c8');f(1.72,.9,.04,.6,'#d4d2c8')}
  if(i===7){for(let y=.1;y<2.95;y+=.092){const q=g.createLinearGradient(0,Y(y+.092),0,Y(y));q.addColorStop(0,'#cdd0ce');q.addColorStop(.5,'#a6aaa8');q.addColorStop(1,'#5d615f');g.fillStyle=q;g.fillRect(X(.12),Y(y+.092),W(3.06),V(.092)+1)}f(.08,2.93,3.14,.36,'#8b908e');f(.08,2.92,3.14,.03,'#3d403f');f(.06,0,.09,3.1,'#717675');f(3.15,0,.09,3.1,'#717675');f(.12,0,3.06,.11,'#6b706e');f(1.45,.12,.4,.05,'#4a4e4c');for(let j=0;j<22;j++){g.fillStyle=`rgba(96,60,34,${R()*.2})`;g.fillRect(X(.15+R()*2.9),Y(.2+R()*2.4),1+R()*2,V(R()*.5))}}}
 stains(g,N,40,.3)};
export const glsl={pars:`
 uniform mediump sampler2D uSign,uIn;float gFw=0.;
 // 字圖：17 欄字格，最後 4 列是字表（每款 32 格：主字數、小字數、字號低位／高位…）
 float sGl(int id,vec2 f,vec2 fx,vec2 fy){if(id>500||min(f.x,f.y)<.01||max(f.x,f.y)>.99)return 0.;vec2 z=vec2(textureSize(uSign,0));float C=floor(z.x/17.);vec2 k=C/z;float r=textureGrad(uSign,(vec2(id%17,id/17)+f)*k,fx*k,fy*k).r,w=clamp(max(length(fx),length(fy))*C*.4,.12,.5);return smoothstep(.5-w,.5+w,r);}
 int sTx(int i){ivec2 z=textureSize(uSign,0);return int(texelFetch(uSign,ivec2(i%z.x,z.y-4+i/z.x),0).r*255.+.5);}
 // 一行字：q 以一個字為單位；ve 直排
 float sRow(vec2 q,float st,int b,int o,int n,bool ve,vec2 fx,vec2 fy){int i=int(floor((ve?q.y:q.x)/st));if(i<0||i>=n)return 0.;float s=float(i)*st+(st-1.)*.5;if(ve)q.y-=s;else q.x-=s;return sGl(sTx(b+2+(o+i)*2)+sTx(b+3+(o+i)*2)*256,q,fx,fy);}
 float gTy=0.,gFl=0.,gRn=0.,gRg=-1.;vec3 gAdd=vec3(0.);
 vec3 sTile(vec2 m,vec2 s,float off,vec3 c,vec3 gr,float vr){vec2 q=m/s;q.x+=off*mod(floor(q.y),2.);vec2 f=fract(q),fw=fwidth(m/s),d=min(f,1.-f)*s;float pw=length(fwidth(m)),w=.003+pw*.35,g=1.-smoothstep(w,w+.002+pw*.7,min(d.x,d.y)),fd=1.-smoothstep(.18,.6,max(fw.x,fw.y));return mix(c*(1.+vr*(h21(floor(q))-.5)*fd),gr,mix(.16,g*.8,fd));}
 float sBox(vec3 p,vec3 d,vec3 a,vec3 b,out vec3 n){vec3 i=1./d,s=(a-p)*i,e=(b-p)*i,lo=min(s,e),hi=max(s,e);float N=max(max(lo.x,lo.y),lo.z),F=min(min(hi.x,hi.y),hi.z);n=step(vec3(N-1e-4),lo);return N<F&&N>0.?N:1e5;}
 // 架上的貨：每格一個純色盒子
 // 便利商店、雜貨用：同一種商品排三個，有瓶子、罐子、盒子、袋子，貼白標，後面看得到亮的層板（不像書背）
 vec3 sMart(vec2 a,vec2 s,float sd,float far){vec2 q=a/s,f=fract(q);float k=h21(vec2(floor(q.x/3.),floor(q.y))+sd),b=fract(k*29.),kc=fract(k*17.3),x=abs(f.x-.5),t=b<.35?.80:b<.6?.46:b<.8?.62:.70,y=f.y/t;vec3 g=kc<.16?vec3(.78,.14,.09):kc<.32?vec3(.90,.66,.14):kc<.5?vec3(.88,.88,.84):kc<.64?vec3(.16,.42,.72):kc<.78?vec3(.24,.58,.28):kc<.9?vec3(.90,.42,.14):vec3(.62,.80,.84);
  float w=b<.35?mix(.32,.12,smoothstep(.62,.80,y)):b<.6?.36:b<.8?.44:.46-.10*y*y;vec3 c=mix(g,vec3(.90),step(.28,y)*step(y,.52)*step(x,w*.86)*.8);if(b<.35)c=mix(c,vec3(.93),step(.90,y));c*=1.12-1.1*x*x*(b<.6?2.6:1.);c=mix(vec3(.44,.46,.46)*(1.-.35*f.y),c,step(y,1.)*step(x,w));return mix(mix(c,vec3(.80),step(.94,f.y)),vec3(.56,.54,.50),far);}
 vec3 sGoods(vec2 a,vec2 s,float sd,float sat,float far){vec2 q=a/s,f=fract(q);float k=h21(floor(q)+sd);float kc=fract(k*17.3);vec3 g=kc<.2?vec3(.72,.10,.07):kc<.36?vec3(.85,.62,.12):kc<.56?vec3(.86,.85,.80):kc<.7?vec3(.10,.26,.55):kc<.82?vec3(.14,.42,.20):kc<.93?vec3(.46,.29,.16):vec3(.12,.13,.15);g=mix(vec3(dot(g,vec3(.33)))+.12,g,sat)*(.5+.55*fract(k*13.));vec3 c=mix(vec3(.07),g,step(f.y,.5+.36*fract(k*11.))*step(.06,f.x)*step(f.x,.94));c=mix(c,vec3(.62),step(.93,f.y));return mix(c,vec3(.34,.32,.30),far);}
 // 店內圖集 4×4 格，每格 3.3 公尺見方；c＝欄列（列由下往上），q＝公尺，z＝深入店裡幾公尺
 vec4 sIn(vec2 c,vec2 q,float z){vec2 f=vec2(clamp(fract(q.x/3.3),.004,.996),clamp(q.y/3.3,.002,.995));float l=log2(max(1.,gFw*(1.+z/max(1.,length(vFxView)))*float(textureSize(uIn,0).x)/13.2));return textureLod(uIn,(c+f)*.25,min(l,5.));}
 // 視線追進店裡：先算房間六面，再疊檯子、桌椅、貨架
 vec3 shopRoom(vec2 uv,vec3 n,vec3 rd,float ty,float fl,float rn){vec3 t=vec3(-n.z,0.,n.x),d=vec3(dot(rd,t),rd.y,max(.02,-dot(rd,n)));d.x+=abs(d.x)<1e-3?2e-3:0.;d.y+=abs(d.y)<1e-3?2e-3:0.;
  float W=fl>.5?6.6:3.3,D=ty==6.?8.:ty==0.?7.5:ty==1.?6.:ty==13.?2.9:ty==14.?3.6:ty>10.?4.2:4.8,H=ty==6.?3.5:3.1,far=smoothstep(16.,55.,length(vFxView));vec3 p=vec3((fl>.5?uv.x:fract(uv.x))*3.3,min(uv.y,H-.02),0.),sz=vec3(W,H,D),tt=(step(0.,d)*sz-p)/d;float m=min(min(tt.x,tt.y),tt.z);vec3 h=p+d*m,c,bn,N;
  if(m==tt.y){if(d.y>0.){c=vec3(.72);if(ty==6.){vec2 q=fract(h.xz/1.1)-.5;c=vec3(.5,.46,.4)+4.*(1.-smoothstep(.07,.1,length(q)));}else{float x=abs(fract(h.x/(ty==0.||ty==3.?1.1:1.65))-.5);c+=(ty==0.||ty==3.?2.6:3.4)*step(x,ty==0.||ty==3.?.13:.035)*step(.25,fract(h.z/1.5));}}
    else{float wh=ty==0.||ty==3.||ty==5.||ty==12.?1.:0.;vec2 q=h.xz/(wh>.5?.6:.3),f=fract(q);c=mix(ty==6.?vec3(.42,.38,.33):vec3(.33,.31,.28),vec3(.74,.75,.74),wh)*(.9+.2*h21(floor(q)));c*=1.-.35*(1.-far)*(1.-step(.03,min(f.x,f.y)));if(ty==6.||wh>.5)c+=.35*smoothstep(.8,0.,abs(fract(h.x/1.65)-.5)*3.)*(1.-h.z/D);if(ty==8.)c*=.6+.4*vn(h.xz*2.);}}
  else{bool bk=m==tt.z;float a=bk?h.x:h.z;
   if(ty>10.){float k=ty-11.;vec2 e=bk?(k<3.5?vec2(k,0.):vec2(0.,1.)):k<.5?vec2(1.,1.):k<1.5?vec2(2.,1.):k<2.5?vec2(3.,3.):k<3.5?vec2(3.,1.):vec2(0.,1.);c=sIn(e,vec2(a,h.y),h.z).rgb*1.12;}
   else if(ty==0.){c=bk?(h.y>.25&&h.y<2.15?mix(sMart(vec2(a,h.y),vec2(.1,.31),rn,far)*.95+vec3(.16,.2,.24),vec3(.75),step(.93,fract(a/.75))):vec3(.82)):(h.y>.15&&h.y<1.95?sMart(vec2(a,h.y),vec2(.15,.36),rn+3.,far):vec3(.84));}
   else if(ty==1.||ty==2.){c=h.y<1.3?sTile(vec2(a,h.y),vec2(.2),0.,vec3(.72,.74,.72),vec3(.4),.05):vec3(.76,.71,.6);if(bk){if(a>.5&&a<W-1.1&&h.y>1.&&h.y<2.05)c=mix(vec3(.55,.56,.56)*(.5+.7*fract(a*2.3)),vec3(1.1,.8,.5),step(1.75,h.y));if(h.y>2.2&&h.y<2.75){float q=fract(a/.62);c=q>.06?mix(vec3(.68,.12,.08),vec3(.82,.62,.18),step(.6,h21(vec2(floor(a/.62),rn)))):vec3(.5);}}else if(h.y>1.55&&h.y<2.15&&fract(a/1.4)<.5)c=vec3(.75,.2,.14);}
   else if(ty==3.)c=h.y>.7&&h.y<2.3?sGoods(vec2(a,h.y),vec2(.13,.27),rn,.5,far)*.75+.3:vec3(.88,.9,.88);
   else if(ty==4.)c=h.y>.05&&h.y<2.9?sGoods(vec2(a,h.y),h.y>1.6?vec2(.34,.44):vec2(.16,.27),rn,.62,far)*.85:vec3(.42,.38,.32);
   else if(ty==5.){c=vec3(.76,.83,.86);if(h.y<2.05){vec2 q=vec2(a/.78,h.y/1.02),f=fract(q)-.5;float r=length(f*vec2(.78,1.02));c=vec3(.78,.8,.82)*(1.-.4*step(.47,max(abs(f.x),abs(f.y))));c=mix(c,vec3(.5,.52,.54),step(r,.29));c=mix(c,vec3(.07,.1,.13)+.25*h21(floor(q)+rn)*step(f.y,-.02),step(r,.23));if(f.y>.34)c=mix(c,vec3(.15,.4,.6),step(abs(f.x),.3));}}
   else if(ty==6.){c=sTile(vec2(a,h.y),vec2(1.2,.7),0.,vec3(.56,.46,.35),vec3(.25,.2,.15),.12);if(bk&&h.y<2.3){float q=abs(fract(a/2.2)-.5)*2.2;if(q<.55)c=vec3(.62,.63,.62)*(.75+.35*fract(a*1.4))*(q<.015?.3:1.);}else if(!bk&&h.y>1.1&&h.y<2.4&&h.z>2.&&h.z<4.)c=vec3(.75,.72,.62);}
   else{c=vec3(.52,.5,.46);if(!bk&&h.y>1.5&&h.y<2.7){vec2 f=fract(vec2(a/.62,(h.y-1.5)/.6))-.5;float r=length(f)*.62;c=mix(c,vec3(.05),step(r,.29)*step(.15,r));}else if(bk&&h.y>.9&&h.y<2.3)c=mix(vec3(.22,.32,.42),vec3(.7),step(.72,h21(floor(vec2(a/.09,h.y/.2))+rn)));else if(h.y<.8)c=sGoods(vec2(a,h.y),vec2(.4),rn,.4,far)*.6;}
   c*=.62+.38*smoothstep(0.,2.4,h.y);}
  c*=mix(1.,.58,h.z/D);float b;
  #define PUT(A,B,CC) b=sBox(p,d,A,B,bn);if(b<m){m=b;h=p+d*b;N=bn;c=(CC)*(N.y>.5?1.:N.x>.5?.62:.78);}
  // 櫃台是有厚度的盒子，檯面上的東西與前排是去背立牌，走過去會有前後位移
  #define CARD(Z,CE,OX,Y0) {float t_=(Z)/d.z;if(t_<m){vec2 q_=p.xy+d.xy*t_;if(q_.y>(Y0)&&q_.x>0.&&q_.x<W){vec4 v_=sIn(CE,q_+vec2(OX,0.),Z);if(v_.a>.5){m=t_;h=vec3(q_,Z);c=v_.rgb/v_.a*(.72+.28*smoothstep(0.,1.2,q_.y));}}}}
  if(ty>10.){float k=ty-11.,ro=rn*.37;
   if(k<2.5){float z=k<.5?1.5:k<1.5?2.1:.32;PUT(vec3(k<1.5?.35:.05,0.,z),vec3(W-(k<1.5?.55:.05),1.,z+.55),N.y>.5?(k<.5?vec3(.34,.17,.075):vec3(.72)):N.x>.5?(k<.5?vec3(.2,.09,.04):vec3(.55)):sIn(vec2(k,2.),vec2(h.x,min(h.y,.985)),h.z).rgb)
    CARD(z+.26,vec2(k,2.),0.,1.005)if(k>.5&&k<1.5)CARD(.8,vec2(2.,3.),ro,0.)}
   else if(k<3.5){CARD(1.75,vec2(1.,3.),ro*2.,0.)CARD(.85,vec2(3.,2.),ro+1.1,0.)CARD(.3,vec2(3.,2.),ro,0.)}
   else CARD(1.,vec2(0.,3.),ro,0.)}
  else if(ty==0.){for(int i=0;i<3;i++){float z=1.7+float(i)*1.8;PUT(vec3(.5,0.,z),vec3(W-1.7,1.4,z+.6),(N.y>.5?vec3(.6):sMart(vec2(N.x>.5?h.z:h.x,h.y),vec2(.14,.34),rn+float(i)*5.,far)))}PUT(vec3(W-1.15,0.,.7),vec3(W-.45,1.,3.4),(h.y>.94?vec3(.85):vec3(.7,.7,.68)))}
  else if(ty==1.||ty==2.){for(int i=0;i<3;i++){float z=.9+float(i)*1.35,x=.35+1.35*mod(float(i),2.);PUT(vec3(x,.7,z),vec3(x+1.15,.75,z+.65),vec3(.86,.88,.88))PUT(vec3(x+.5,.0,z+.25),vec3(x+.6,.7,z+.35),vec3(.4))PUT(vec3(x+.08,0.,z-.36),vec3(x+.4,.46,z-.06),vec3(.8,.09,.06))PUT(vec3(x+.7,0.,z-.4),vec3(x+1.02,.46,z-.1),vec3(.8,.09,.06))}if(ty==2.)PUT(vec3(.2,.9,.25),vec3(2.1,1.12,.7),vec3(.25,.26,.27)*(.6+fract(h.x*3.)))}
  else if(ty==3.){PUT(vec3(.6,0.,2.5),vec3(W-.7,1.02,3.1),(h.y>.9||N.y>.5?vec3(.9):h.y>.2?sGoods(h.xy,vec2(.12,.24),rn+8.,.55,far)*.7+.35:vec3(.8)))PUT(vec3(.25,0.,.5),vec3(.8,1.25,1.5),sGoods(vec2(N.x>.5?h.z:h.x,h.y),vec2(.14,.3),rn+2.,.7,far))}
  else if(ty==4.){PUT(vec3(.15,0.,.35),vec3(1.05,.95,2.6),sGoods(vec2(N.x>.5?h.z:h.x,N.y>.5?h.z:h.y),vec2(.24,.24),rn+1.,.75,far))PUT(vec3(W-1.15,0.,.3),vec3(W-.3,1.35,3.),sGoods(vec2(N.x>.5?h.z:h.x,N.y>.5?h.z:h.y),vec2(.18,.3),rn+4.,.7,far))}
  else if(ty==5.){PUT(vec3(.9,0.,2.),vec3(W-.9,.78,2.7),vec3(.75,.68,.55))}
  else if(ty==6.){PUT(vec3(W*.5-1.1,0.,4.6),vec3(W*.5+1.1,1.12,5.3),(h.y>1.05?vec3(.85,.82,.75):vec3(.24,.16,.10)+.5*step(abs(h.y-.12),.03)))}
  else if(ty==8.){PUT(vec3(1.1,.45,.9),vec3(1.5,.85,2.3),vec3(.62,.08,.07))PUT(vec3(1.24,0.,.75),vec3(1.36,.55,1.3),vec3(.05))PUT(vec3(1.24,0.,2.1),vec3(1.36,.55,2.65),vec3(.05))PUT(vec3(2.3,0.,1.8),vec3(2.95,1.05,2.3),vec3(.66,.1,.08)*(.7+.5*step(.12,fract(h.y*5.))))}
  return c;}
`,map:`float code=floor(vAst.y+.5);gTy=floor(code/1000.);gFl=floor(mod(code,1000.)/100.);gRn=mod(code,100.);vec3 cc=vColor.rgb;float wob=.86+.28*vn(vFxW.xz*.7+vFxW.y*.6);
 if(gTy==30.){float k=h21(vec2(floor(vFuv.x+.001),gRn));gTy=k<.42?7.:k<.60?9.:k<.94?10.:4.;gFl=0.;gRn=floor(k*991.)-floor(k*9.91)*100.;}
 if(gTy<9.5||gTy>10.5&&gTy<15.5){gFw=max(length(dFdx(vFuv)*vec2(3.3,1.)),length(dFdy(vFuv)*vec2(3.3,1.)));float sl=gTy==12.?3.:gTy==13.?2.:gTy==4.||gTy==8.||gTy>10.?1.:gTy==9.?4.:gTy;vec2 sc=vec2(.25,.125),g=vec2((clamp(fract(vFuv.x),.006,.994)+mod(sl,4.))*.25,floor(sl/4.)*.5+clamp(vFuv.y,.015,3.985)*.125);vec4 t=textureGrad(uArr,vec3(g,7.),dFdx(vFuv)*sc,dFdy(vFuv)*sc);gGlass=t.a;
  vec3 tn=mix(cc,vec3(1.),.35);if(gTy==7.&&vFuv.y<3.3){float k=fract(gRn*.137+floor(vFuv.x+.001)*.37);tn=k<.35?vec3(1.,.99,.95):k<.55?vec3(.62,.72,.68):k<.7?vec3(.9,.8,.64):k<.85?vec3(.55,.64,.74):vec3(.72,.70,.68);}
  diffuseColor.rgb=t.rgb*tn*mix(.55,1.,smoothstep(0.,1.1,vFuv.y))*wob;
  if(gGlass>.4){vec3 n=normalize(transpose(mat3(viewMatrix))*vNormal);if(dot(n,vFxView)>0.)n=-n;gRoom=shopRoom(vFuv,n,normalize(vFxView),gTy,gFl,gRn);diffuseColor.rgb=vec3(.02);if(gTy==1.||gTy==2.||gTy==4.||gTy==8.||gTy>10.&&gTy!=12.)gRg=.95;}}
 else{gGlass=0.;
  if(gTy==10.){vec2 f=vec2(fract(vFuv.x)*3.3,vFuv.y);diffuseColor.rgb=sTile(f,vec2(.108,.045),.5,cc*.8,cc*.5,.16)*wob*mix(.6,1.,smoothstep(0.,1.2,f.y));if(f.x>1.1&&f.x<2.2&&f.y>1.7&&f.y<2.5)diffuseColor.rgb=mix(vec3(.42),vec3(.12,.15,.16),step(.05,min(min(f.x-1.1,2.2-f.x),min(f.y-1.7,2.5-f.y)))*step(.02,abs(f.x-1.65)));}
  else if(gTy==20.){float s=mod(gRn,5.);vec3 c=s<.5?sTile(vFuv,vec2(.05),0.,cc,cc*.5,.3):s<1.5?sTile(vFuv,vec2(.227,.06),.5,cc*.92,cc*.42,.26):s<2.5?sTile(vFuv,vec2(.6,.3),0.,mix(cc,vec3(.40,.38,.37),.65)*(.8+.4*h21(floor(vFxW.xy*90.+vFxW.z*70.))),vec3(.12),.1):s<3.5?sTile(vFuv,vec2(.1),0.,cc*.95,cc*.5,.16):sTile(vFuv,vec2(.2),0.,mix(cc,vec3(.45,.24,.18),.55),vec3(.5),.14);
   diffuseColor.rgb=c*wob*mix(.5,1.,smoothstep(0.,.9,vFxW.y))*(1.-.3*smoothstep(.55,.85,vn(vec2(vFuv.x*5.,vFxW.y*.6)+gRn)));gRg=s==1.?.7:.42;gAdd=c*vec3(1.,.93,.82)*uNight*.10*smoothstep(4.4,1.,vFxW.y);}
  else if(gTy==21.){float s=mod(gRn,4.);vec2 u=vec2(vFuv.x,vFuv.y);vec3 c=s<.5?sTile(u,vec2(.2),0.,vec3(.42,.20,.15),vec3(.2),.22):s<1.5?sTile(u,vec2(.9),0.,vec3(.40,.39,.37)*(.75+.5*h21(floor(u*70.))),vec3(.35,.27,.13),.05):s<2.5?mix(sTile(u,vec2(.3),0.,vec3(.55,.53,.48),vec3(.25),.08),vec3(.26,.27,.25),step(.5,mod(floor(u.x/.3)+floor(u.y/.3),2.))*(1.-smoothstep(.2,.6,fwidth(u.x/.3)+fwidth(u.y/.3)))):sTile(u,vec2(.3),0.,vec3(.47,.42,.35),vec3(.2),.16);
   c*=1.-.3*smoothstep(.5,.8,vn(u*1.7+gRn));diffuseColor.rgb=c*mix(.72,1.,smoothstep(1.2,3.4,u.y))*mix(.5,1.,smoothstep(0.,.3,u.y));gRg=.34+.3*vn(u*3.);float lt=.55+.45*vn(vec2(u.x*.45,gRn));gAdd=c*uNight*(vec3(1.,.95,.85)*lt*1.15*exp(-u.y*.55)+.22);}
  else if(gTy==22.){vec2 f=vec2(fract(vFuv.x)-.5,vFuv.y-1.7);vec3 c=sTile(vec2(vFuv.x*4.5,vFuv.y),vec2(.6),0.,vec3(.66,.65,.61),vec3(.3),.06)*(1.-.35*smoothstep(.5,.8,vn(vFuv*vec2(4.,1.3)+gRn)));diffuseColor.rgb=c*.8;float on=step(.12,h21(vec2(floor(vFuv.x),gRn)));gAdd=c*vec3(.95,.98,1.)*on*mix(.05,.95,uNight)*exp(-dot(f*vec2(3.6,1.),f*vec2(3.6,1.))*.9)+c*uNight*.12;}
  else if(gTy>99.){float m=code-100000.,st=mod(m,200.),wd=floor(m/200.);bool ve=wd>99.5;wd=mod(wd,100.);float asp=(vAst.x-6.6)*15.,ly=mod(st,5.),ik=mod(floor(st/5.),8.),wr=floor(st/40.),hs=h21(vec2(wd,st+3.));
   vec2 q=ve?vec2(vFuv.x,(1.-vFuv.y)*asp):vec2(vFuv.x*asp,1.-vFuv.y),sz=ve?vec2(1.,asp):vec2(asp,1.),e=min(q,sz-q),dx=dFdx(q),dy=dFdy(q);float ed=min(e.x,e.y),aa=.006+length(fwidth(q))*.6;
   vec3 ink=ik<.5?vec3(.42,.025,.02):ik<1.5?vec3(.02,.07,.26):ik<2.5?vec3(.01,.16,.09):ik<3.5?vec3(.025):ik<4.5?vec3(.82,.76,.62):ik<5.5?vec3(.90,.90,.86):ik<6.5?vec3(.92,.62,.08):vec3(.62,.05,.03),c=cc;
   int b=int(wd+.5)*32,n=sTx(b),ns=sTx(b+1);float N=float(n),NS=float(ns),len=asp-.32,s,t=0.;
   if(n>0){if(ly>.5&&ly<2.5&&ns>0){float s2,g;
     if(!ve&&ly<1.5){s=min(.56,len/(N*1.06));s2=min(.21,len/(NS*1.04));float p=clamp(len/(N*s),1.04,1.5);t=sRow((q-vec2((asp-N*s*p)*.5,.10+(.58-s)*.5))/s,p,b,0,n,false,dx/s,dy/s);t=max(t,sRow((q-vec2((asp-NS*s2)*.5,.72))/s2,1.,b,4,ns,false,dx/s2,dy/s2));}
     else{s=.68;s2=ve?.38:.32;g=.22;float k=min(1.,len/(N*s*1.05+g+NS*s2));s*=k;s2*=k;float o=(asp-(N*s*1.05+g*k+NS*s2))*.5;vec2 a=ve?vec2(.5-s*.5,o):vec2(o,.5-s*.5),d=ve?vec2(.5-s2*.5,o+N*s*1.05+g*k):vec2(o+N*s*1.05+g*k,.5-s2*.5);t=sRow((q-a)/s,1.05,b,0,n,ve,dx/s,dy/s);t=max(t,sRow((q-d)/s2,1.,b,4,ns,ve,dx/s2,dy/s2));}}
    else{s=min(ly==3.?.58:.74,len/(N*(ly==3.?1.34:1.05)));float p=clamp(len/(N*s),ly==3.?1.34:1.05,ly==3.?1.6:1.42),o=(asp-N*s*p)*.5;vec2 a=ve?vec2(.5-s*.5,o):vec2(o,.5-s*.5),z=(q-a)/s;t=sRow(z,p,b,0,n,ve,dx/s,dy/s);
     if(ly==3.){float v=(ve?z.y:z.x)/p,x=(fract(v)-.5)*p,y=(ve?z.x:z.y)-.5,rr=hs<.5?length(vec2(x,y))-.66:max(abs(x),abs(y))-.58,on=(v>0.&&v<N)?1.-smoothstep(-aa/s,aa/s,rr):0.;c=mix(c,ink,on);ink=mix(ink,cc,on);}
     else if(ly==4.){float fr=abs(ed-.085)-.012;c=mix(ink,c,smoothstep(-aa,aa,fr));}}
    c=mix(c,ink,t*(wr==2.?.72:1.));}
   // 舊：褪色、雨痕、角落積灰
   float dirt=wr==0.?.15:wr==3.?1.:.5,sk=vn(vec2((ve?q.x:q.x)*9.+hs*50.,q.y*.9));if(wr==2.)c=mix(c,vec3(dot(c,vec3(.33)))*vec3(1.08,1.04,.94)+.09,.5);
   c*=1.-dirt*(.42*smoothstep(.5,.85,sk)+.30*smoothstep(.22,.0,ed)*vn(q*5.+hs*9.));c=mix(c,c*vec3(.78,.62,.46),dirt*.55*smoothstep(.62,.9,vn(q*2.3+hs*31.)));
   float rim=smoothstep(.022+aa,.022,ed);c=mix(c,vec3(.30),rim);diffuseColor.rgb=c*.86/max(cc,vec3(.02));
   // 燈管：新舊色溫不同，少數不亮或只亮一半
   float ac=ve?q.y:q.x,tb=.70+.36*sin(3.1416*(ve?vFuv.x:vFuv.y)),on=wr==3.?.6:wr==4.?mix(.35,1.,step(fract(hs*7.),ac/asp)):hs>.96?.12:1.;vec3 tn=hs<.3?vec3(1.,.90,.70):hs<.65?vec3(1.):vec3(.86,.95,1.);if(wr==2.)on*=.75;
   gAdd=c*tn*on*tb*(1.-rim)*smoothstep(.1,.75,uNight)*mix(mix(2.4,1.1,smoothstep(.1,.5,dot(cc,vec3(.3,.59,.11)))),.84,smoothstep(.03,.5,dot(c,vec3(.3,.59,.11))));gRg=wr==0.?.28:.5;}
  else diffuseColor.rgb=cc;}`,
 emis:`metalnessFactor=0.;if(gRg>=0.)roughnessFactor=gRg;if(gGlass>.4){float s=gTy==0.?mix(1.,.72,uNight):gTy==3.?mix(.92,.42,uNight):gTy==5.?.92:gTy==4.||gTy==8.?.85:gTy==6.?.9:gTy==12.?mix(.8,.66,uNight):gTy==14.?mix(1.,.72,uNight):1.;vec3 tn=gTy==11.?vec3(1.,.88,.70):gTy==14.||gTy==13.?vec3(1.,.95,.86):gTy==1.||gTy==6.?vec3(1.,.86,.66):gTy==2.||gTy==4.?vec3(1.,.95,.84):gTy==3.?vec3(1.,.93,.80):vec3(.95,.99,1.);vec3 e=gRoom*tn*s*(gTy==9.?.25:1.);totalEmissiveRadiance+=e*mix(.42,1.5/(1.+.75*dot(e,vec3(.3,.59,.11))),uNight);}else totalEmissiveRadiance+=gAdd;`};
// 招牌字表：店種 主字|小字。只用行業通稱
const WORDS=[
'0 便利商店|飲料 冰品 零食',
'0 雜貨|零食 飲料',
'0 生活用品|清潔 文具',
'0 飲料|紅茶 綠茶 奶茶',
'1 便當|外帶 自助餐',
'1 自助餐|便當 湯品',
'1 牛肉麵|水餃 小菜',
'1 滷肉飯|排骨飯 貢丸湯',
'1 水餃|鍋貼 酸辣湯',
'1 麵店|陽春麵 小菜',
'1 小吃|米粉湯 小菜',
'1 熱炒|海鮮 炒飯',
'1 火鍋|麻辣 海鮮',
'1 臭豆腐|外帶 內用',
'1 蚵仔煎|小吃 熱炒',
'1 鹽酥雞|炸物 飲料',
'1 素食|便當 麵食',
'1 冰品|刨冰 豆花',
'1 豆花|紅豆湯 刨冰',
'1 青草茶|苦茶 冬瓜茶',
'1 果汁|水果 現打',
'1 水果|禮盒 果汁',
'1 咖啡|鬆餅 簡餐',
'1 海鮮粥|小菜 外帶',
'1 燒臘|便當 外帶',
'1 炒飯|炒麵 湯品',
'2 早餐|蛋餅 豆漿',
'2 豆漿|油條 燒餅',
'2 蛋餅|漢堡 奶茶',
'2 飯糰|豆漿 外帶',
'2 包子|饅頭 豆漿',
'2 麵包|蛋糕 吐司',
'3 藥局|',
'3 眼鏡|驗光 配鏡',
'3 中藥|藥材 燉包',
'3 鐘錶|修錶 電池',
'3 照相|證件照 沖印',
'4 五金行|工具 油漆',
'4 水電行|抓漏 馬桶',
'4 文具|影印 紙張',
'4 影印|輸出 名片',
'4 鎖匙|開鎖 印章',
'4 刻印|印章 名片',
'4 花店|花束 盆栽',
'4 燈飾|燈泡 安裝',
'4 電器行|冷氣 洗衣機',
'4 寢具|棉被 床墊',
'4 窗簾|壁紙 地板',
'4 油漆|防水 工具',
'4 玩具|禮品 文具',
'4 服飾|童裝 男裝',
'4 鞋店|皮鞋 修鞋',
'4 雨傘|雨衣 修傘',
'4 香燭|金紙 佛具',
'4 米店|白米 雜糧',
'5 洗衣|自助 烘衣',
'5 乾洗|西裝 棉被',
'5 修改衣服|拉鍊 褲長',
'5 理髮|剪髮 刮鬍',
'5 美髮|剪髮 染髮',
'5 美甲|美容 護膚',
'8 機車行|換機油 補胎',
'8 輪胎|補胎 定位',
'8 腳踏車行|修車 補胎',
'9 補習班|國小 國中',
'9 牙醫|',
'9 診所|',
'9 中醫|',
'9 英文|國小 國中',
'9 數學|國中 高中',
'9 珠算|心算 書法',
'9 鋼琴|小提琴 教室',
'9 舞蹈|瑜伽 教室',
'9 書法|美術 教室',
'9 會計|記帳 報稅',
'9 裝潢|設計 木工',
'9 旅館|住宿 客房',
'9 搬家|貨運 紙箱',].map(w=>[+w[0],...w.slice(2).split('|')]);
const GLY=[...new Set(WORDS.flatMap(w=>[...(w[1]+w[2]).replace(/ /g,'')]))],BY=t=>WORDS.flatMap((w,i)=>w[0]===t?[i]:[]),WT={0:BY(0),1:BY(1),2:BY(2),3:BY(3),4:BY(4),5:BY(5),8:BY(8),9:BY(9)};WT[7]=[...WT[4],...WT[5]];
// 底色＋字色。前 5 組是中性色，賣吃的、便利商店、藥局只用這幾組，避開連鎖店配色
const PAIR=[['#efe9da',0],['#ebe6d8',1],['#e9e2cf',3],['#5f4330',4],['#3a3e42',5],['#6b1f20',4],['#efe9da',2],['#b22a1e',5],['#1d5a3f',5],['#1f5c42',6],['#d8a92e',0],['#dcb23c',3],['#1e4b84',5],['#e4ded0',7]].map(([c,i])=>[rgb(c),i]);
// 字圖一張：電腦每字 84 像素、手機 44；字型載好前招牌先留白
function signAtlas(lite){const C=lite?44:84,W=17*C,H=W+4,D=new Uint8Array(W*H),t=new T.DataTexture(D,W,H,T.RedFormat);t.unpackAlignment=1;t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;t.generateMipmaps=true;t.anisotropy=8;t.needsUpdate=true;if(typeof FontFace==='undefined')return t;
 new FontFace('Sign TC','url(fonts/sign-tc-1229a.woff)').load().then(f=>{document.fonts.add(f);const[cv,g]=mk(W);g.fillStyle='#000';g.fillRect(0,0,W,W);g.fillStyle='#fff';g.font=`${C*.94}px "Sign TC"`;g.textAlign='center';g.textBaseline='alphabetic';GLY.forEach((c,i)=>g.fillText(c,(i%17+.5)*C,((i/17|0)+.85)*C));const p=g.getImageData(0,0,W,W).data;for(let i=0;i<W*W;i++)D[i]=p[i*4];
  WORDS.forEach((w,i)=>{const o=W*W+i*32,m=[...w[1]],b=[...w[2]];D[o]=m.length;D[o+1]=b.length;const set=(k,c)=>{const v=c===' '?511:GLY.indexOf(c);D[o+2+k*2]=v&255;D[o+3+k*2]=v>>8};m.forEach((c,k)=>set(k,c));b.forEach((c,k)=>set(4+k,c))});cv.width=0;t.needsUpdate=true}).catch(()=>{});return t}
// 招牌字 → 店內：11 中藥 12 藥局 13 飲料吧台 14 花店 15 五金工具牆；NOIN＝還沒有對應內裝，拉下鐵門（一面牆鐵門最多三成，多的換成有內裝的店）
const ROOM=Object.fromEntries([['中藥',11],['藥局',12],...['飲料','果汁','青草茶','咖啡'].map(k=>[k,13]),['花店',14],...['五金行','水電行','油漆','鎖匙'].map(k=>[k,15])]),NOIN=new Set('水果 眼鏡 鐘錶 照相 刻印 燈飾 電器行 寢具 窗簾 服飾 鞋店 雨傘 香燭 米店 修改衣服 理髮 美髮 美甲'.split(' '));
function furnish(s,F){const{sd,i,nb}=s,used=new Set,put=(f,ty,w)=>{f.ty=ty;f.wd=w;f.rm=ROOM[WORDS[w][1]]??ty},ok=w=>!NOIN.has(WORDS[w][1]);for(const f of F){f.t0=f.ty;if(f.ty===6||f.ty===9)continue;const e=rnd(sd*17+f.k*53+i*7),a=WT[f.ty]||WT[4];let k=e*a.length|0;for(let j=0;j<a.length&&used.has(a[k]);j++)k=(k+1)%a.length;used.add(a[k]);f.wd=a[k];f.g=e;if(f.ty!==7)put(f,f.ty,a[k])}
 let cap=Math.floor(nb*.3),n=0;for(const f of F){if(f.wd===undefined)continue;if(ok(f.wd)){if(f.ty===7){f.t0=WORDS[f.wd][0];put(f,f.t0,f.wd)}continue}if(n+f.w<=cap){n+=f.w;f.shut=f.ty!==7;f.ty=7;f.rm=7;continue}
  const t=f.ty===7?[4,1,0,4][f.g*97%4|0]:f.ty;let a=WT[t].filter(ok);const u=a.filter(w=>!used.has(w));if(u.length)a=u;const w=a[f.g*991%a.length|0];used.add(w);f.t0=t;put(f,t,w)}return F}
const GLOW=[[.95,1,1],[1,.8,.52],[1,.92,.75],[.88,1,.95],[1,.88,.66],[.85,.96,1],[1,.82,.58],[.4,.35,.3],[.95,.95,.9],[.6,.5,.35]];
// 一面牆排哪些店
function plan(s){const{nb,sd,i,st,arcade}=s,F=[];let k=0,last=-1;while(k<nb){const e=rnd(sd*13+i*311+k*71+5);let ty;if(st===3||st===4)ty=e<.6?6:e<.76?0:e<.88?3:1;else if(st===5)ty=e<.3?6:e<.45?0:e<.58?3:e<.7?1:e<.8?5:7;else ty=e<.19?1:e<.29?2:e<.39?0:e<.48?3:e<.60?4:e<.67?5:e<.76?8:e<.85?9:e<.93?(e*997|0)%2?1:0:7;if(ty===last&&ty!==7&&ty!==6)ty=(e*50|0)%2?7:[1,4,9,2][(e*90|0)%4];
  const w=(ty===0||ty===3||ty===6||ty===1&&e*37%1>.5)&&k+1<nb?2:1;F.push({k,w,ty,e:rnd(sd*7+i*131+k*17),f:rnd(sd*3+i*57+k*193)});last=ty;k+=w}return F}
// 臨路才逐間排店；背街整面一張
function facing(c,s){if(s.arcade)return true;if(!s.outer||!s.nb||s.L<3||s.st===6)return false;const mx=(s.p[0]+s.q[0])/2,mz=(s.p[1]+s.q[1])/2;for(const r of c.roads){if(r.cl<1)continue;for(let i=1;i<r.p.length;i++){const a=r.p[i-1],b=r.p[i];if(Math.min(a[0],b[0])-mx>40||mx-Math.max(a[0],b[0])>40||Math.min(a[1],b[1])-mz>40||mz-Math.max(a[1],b[1])>40)continue;const dx=b[0]-a[0],dz=b[1]-a[1],l=dx*dx+dz*dz||1,t=Math.max(0,Math.min(1,((mx-a[0])*dx+(mz-a[1])*dz)/l)),ex=a[0]+dx*t-mx,ez=a[1]+dz*t-mz,d=Math.hypot(ex,ez);if(d<(r.L[i]||3)+(r.cl>2?26:18)&&(ex*s.nx+ez*s.nz)/d>.75)return true}}// 牆貼著本塊邊界往外看：大路可能畫在隔壁那塊（200 公尺一塊），一樣當臨路
 const G=CTX.idx.tile,far=(m,k,n)=>n>.9?(k+1)*G-m:n<-.9?m-k*G:99;if(s.L>5&&Math.min(far(mx,c.i,s.nx),far(mz,c.j,s.nz))<26)return true;return rnd(s.sd+s.i*5)<.12}
const act=new Set();let pool,G=1;
export function init(ctx){const{scene,q}=CTX=ctx;{const ui={value:interiors(q.lite&&!q.phone?512:q.phone?1024:2048)},u={value:signAtlas((q.lite&&!q.phone))},m=ctx.M.city,o=m.onBeforeCompile;if(o)m.onBeforeCompile=(s,r)=>{o(s,r);s.uniforms.uSign=u;s.uniforms.uIn=ui}}
const g=new T.PlaneGeometry(1,1);g.rotateX(-Math.PI/2);g.translate(0,0,-.5);
 const m=new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:{uNight:U.uNight,uWet:U.uWet},vertexShader:'varying vec2 v;varying vec3 k;varying float d;void main(){v=vec2(position.x*2.,-position.z);k=instanceColor;vec4 p=viewMatrix*modelMatrix*instanceMatrix*vec4(position,1.);d=-p.z;gl_Position=projectionMatrix*p;}',fragmentShader:'varying vec2 v;varying vec3 k;varying float d;uniform float uNight,uWet;void main(){float a=exp(-v.y*3.2)*(1.-smoothstep(.35,1.,abs(v.x)))*(1.-smoothstep(.6,1.,v.y));gl_FragColor=vec4(k*a*smoothstep(.1,.9,uNight)*(1.-.45*uWet)*exp(-d*.004),1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}'});
 pool=new T.InstancedMesh(g,m,G=(q.lite&&!q.phone)?300:1400);pool.instanceColor=new T.InstancedBufferAttribute(new Float32Array(G*3),3);pool.count=0;pool.frustumCulled=false;pool.renderOrder=21;scene.add(pool);
 // 借光圈那次繪製得知鏡頭位置；真正增減網格排到這一格畫完之後
 pool.onBeforeRender=(_,__,cam)=>{const p=cam.position;if(p.y<0||busy)return;pool.count=U.uNight.value>.05?poolN:0;if(more||Math.hypot(p.x-cx,p.z-cz)>6){busy=1;cx=p.x;cz=p.z;setTimeout(()=>{busy=0;around(p.y<40)})}}}
let busy=0,more=0,cx=1e9,cz=1e9,poolN=0,CTX;const cells=new Map();
// 攤檯、桌椅、貨堆：70 公尺一格，只留鏡頭旁邊幾格，每次最多做一格
let job=null;
function around(low){more=0;if(job){const t0=performance.now();let d=false;while(!d&&performance.now()-t0<3)d=job.it.next().done;more=1;if(!d)return;const{e,g}=job;job=null;if(!g.i.length){e.none=1;return}const o=e.m=new T.Mesh(g.build(),CTX.M.vc);o.castShadow=o.receiveShadow=true;o.matrixAutoUpdate=false;CTX.scene.add(o);return}
 for(const e of cells.values()){const d=low?Math.hypot(Math.max(Math.abs(e.x-cx)-35,0),Math.max(Math.abs(e.z-cz)-35,0)):1e9;if(e.m&&d>48)clear(e);else if(!e.m&&d<32&&!e.none&&!job){const g=new Geo();job={e,g,it:putG(CTX,e.f,g,true)};more=1}}}
const clear=e=>{if(job?.e===e){job=null;more=1}if(e.m){CTX.free(e.m);e.m=null}},cellOf=s=>{const x=Math.floor((s.p[0]+s.q[0])/140),z=Math.floor((s.p[1]+s.q[1])/140);return[x+'_'+z,x*70+35,z*70+35]};
function cellSet(c,on){for(const s of c.store?.front||[]){if(!s.fronts||s.signs)continue;const[k,x,z]=cellOf(s);let e=cells.get(k);if(on){if(!e)cells.set(k,e={x,z,f:[]});e.f.push(s)}else if(e)e.f=e.f.filter(o=>o!==s);if(e){clear(e);e.none=0;if(!e.f.length)cells.delete(k)}}more=1}
const mt=new T.Matrix4(),qa=new T.Quaternion(),eu=new T.Euler(),v1=new T.Vector3(),v2=new T.Vector3(),co=new T.Color();
function refill(){let n=0;for(const c of[...act].sort((a,b)=>a.dist-b.dist))for(const a of c.store.pool){if(n>=G)break;pool.setMatrixAt(n,mt.compose(v1.set(a[0],.025,a[1]),qa.setFromEuler(eu.set(0,-a[2],0)),v2.set(a[3],1,a[4])));pool.setColorAt(n++,co.setRGB(...a[5]))}pool.count=poolN=n;pool.instanceMatrix.needsUpdate=true;if(pool.instanceColor)pool.instanceColor.needsUpdate=true}
// 騎樓柱：只畫看得到的三面
function pillar(K,x,z,w,y,h,A,col,code,n){const c=Math.cos(A)*w/2,s=Math.sin(A)*w/2,o=[[x-c+s,z-s-c],[x+c+s,z+s-c],[x+c-s,z+s+c],[x-c-s,z-s+c]];for(let i=0;i<n;i++)K.wall(o[[0,1,3,2][i]],o[[1,2,0,3][i]],y,y+h,0,w,0,h,col,7,code)}
// 騎樓轉角要通：隔壁那面牆讓出 3.4 公尺；兩面都是騎樓就各退一段
function corners(c){const F=c.store.front=c.store.shops.map(s=>({...s,i0:0,i1:0}));
 // 門前 .8 公尺就貼著另一棟房子的，不做騎樓（走不進去）
 {const B=c.D.b.filter(b=>!b[4]&&b[2]<=25).map(b=>[b[8],dec(c,b[7][0])]);for(const s of F)if(s.arcade&&[.2,.35,.5,.65,.8].filter(f=>{const x=s.p[0]+(s.q[0]-s.p[0])*f+s.nx*.8,z=s.p[1]+(s.q[1]-s.p[1])*f+s.nz*.8;return B.some(([d,r])=>d!==s.sd&&Math.abs(r[0][0]-x)<150&&Math.abs(r[0][1]-z)<150&&inRing(r,x,z))}).length>2)s.arcade=0}
 for(const s of F){if(!s.arcade)continue;for(const n of F){if(n.sd!==s.sd||n===s||!n.outer||Math.abs(n.ux*s.ux+n.uz*s.uz)>.35)continue;const aft=Math.hypot(n.p[0]-s.q[0],n.p[1]-s.q[1])<.3,bef=Math.hypot(n.q[0]-s.p[0],n.q[1]-s.p[1])<.3;if(!aft&&!bef)continue;const o=aft?1:-1;if(o*(n.ux*s.nx+n.uz*s.nz)>-.6)continue;
  if(n.arcade){if(aft){s.i1=3.4;n.i0=3.4;s.o1=n.o0=1;n.f0=3.4}}else if(n.L>5.5){aft?s.o1=1:s.o0=1;n.gap=[aft?0:n.L-3.4,3.4,[...n.p]];n.nb=Math.max(1,Math.round(n.nb*(n.L-3.4)/n.L));n.L-=3.4;if(aft)n.p=[n.p[0]+n.ux*3.4,n.p[1]+n.uz*3.4];else n.q=[n.q[0]-n.ux*3.4,n.q[1]-n.uz*3.4]}}}return F}
// 便利商店、藥局的招牌一律單色留白（.07＝第 7 號版型），避免像連鎖店
export function*base(ctx,c,out){let tk=performance.now();const sv=[];const K=out.city,lite=(ctx.q.lite&&!ctx.q.phone),H=new Map(c.D.b.map(b=>[b[8],b[1]/10]));c.store.pool=[];
 for(const s of corners(c)){if(performance.now()-tk>3){yield;tk=performance.now()}const{p,q,L,ux,uz,nx,nz,gh,nb,u0,un,st,cc,seed,sd,i}=s,A=Math.atan2(uz,ux),at=(u,v)=>[p[0]+ux*u+nx*v,p[1]+uz*u+nz*v],r=rnd(sd+77);
  if(s.gap&&!s.arcade){const[g,w,o]=s.gap,e=u=>[o[0]+ux*u,o[1]+uz*u];K.wall(e(g),e(g+w),gh-.6,gh,w,0,0,.6,cc.map(v=>v*(.8+.2*r)),7,CODE(20,0,rnd(sd+5)))}
  if(!s.arcade)ctx.walls.add(p,q,c.tag);
  if(!facing(c,s)){if(!nb||st===6){K.wall(p,q,0,gh,u0+un,u0,0,4,st===6?cc:cc.map(v=>v*.9),st===6&&nb?6:9,seed);continue}K.wall(p,q,0,gh,nb,0,0,4,cc,7,CODE(st===3||st===4?6:30,0,rnd(sd+i*7)));continue}
  const F=s.fronts=furnish(s,plan(s)),I0=s.i0,bw=s.bw=(L-I0-s.i1)/nb,D=s.arcade?3.4:0,fy=s.fy=s.arcade?.05+.2*r:0,tl=CODE(20,0,rnd(sd+5)),tc=cc.map(v=>v*(.8+.2*r));
  for(let k=0;k<F.length;k++){const f=F[k];if(f.ty===7){let n=1;while(F[k+n]?.ty===7)n++;K.wall(at(I0+f.k*bw,-D),at(I0+(f.k+n)*bw,-D),fy,gh,n,0,0,4,cc,7,CODE(7,0,f.f));k+=n-1}else K.wall(at(I0+f.k*bw,-D),at(I0+(f.k+f.w)*bw,-D),fy,gh,f.w-.0005,.0005,0,4,cc,7,CODE(f.rm??f.ty,f.w-1,f.f))}
  if(s.arcade){const f0=s.f0||0,p=at(f0,0),a=at(f0,-D),b=at(L,-D),np=s.np=Math.max(1,Math.round(L/4.6)),up=[0,1,0],hh=gh-fy;if(!s.o0)K.wall(p,a,fy,gh,0,D,0,hh,tc,7,tl);if(!s.o1)K.wall(b,q,fy,gh,0,D,0,hh,tc,7,tl);
   K.quad([p[0],fy,p[1]],[a[0],fy,a[1]],[b[0],fy,b[1]],[q[0],fy,q[1]],up,[0,0,1,1],cc,7,CODE(21,0,rnd(sd+11)));{const u=K.u,e=u.length-8;u.splice(e,8,f0,D,f0,0,L,0,L,D)}K.wall(p,q,0,fy,0,L,0,fy,[.62,.6,.56],9,0);
   K.quad([a[0],gh-.05,a[1]],[p[0],gh-.05,p[1]],[q[0],gh-.05,q[1]],[b[0],gh-.05,b[1]],[0,-1,0],[0,0,1,1],cc,7,CODE(22,0,rnd(sd+13)));{const u=K.u,e=u.length-8;u.splice(e,8,0,0,0,D,np,D,np,0)}
   K.wall(p,q,gh-.6,gh,L,0,0,.6,tc,7,tl);
   // 碰撞：店面線、沒打通的兩端、每根柱子
   ctx.walls.add(at(I0,-D),at(L-s.i1,-D),c.tag);if(!s.o0)ctx.walls.add(at(0,0),at(0,-D),c.tag);if(!s.o1)ctx.walls.add(at(L,-D),at(L,0),c.tag);for(let k=0;k<=np;k++){const u=Math.min(L-.29,Math.max(.29,k*L/np));ctx.walls.add(at(u-.2,-.29),at(u+.2,-.29),c.tag,1)}
   for(let k=0;k<=np;k++){const u=Math.min(L-.29,Math.max(.29,k*L/np)),o=at(u,-.29);pillar(K,...o,.58,0,gh-.6,A,tc,tl,3)}
   for(let k=0;k<np;k++)if(rnd(sd*3+k*7+i)>.12)for(const v of[-1.7]){const u=(k+.5)*L/np;K.wall(at(u-.6,v),at(u+.6,v),gh-.5,gh-.42,0,1,0,.1,[.95,.98,1],10,1.7)}}
  // 招牌（基礎層：遠處也看得到，雨夜會倒映）
  // 每棟的招牌密度、新舊不一樣；同一面牆不重複同一款字
  s.board=[];if(!s.signs){const dn=rnd(sd+501),old=rnd(sd+503),used=new Set(),top=(H.get(sd)||12)-.6,
   /* 垂直路面的招牌：左右 2.6 公尺內高度重疊就不掛，免得兩塊疊出怪字 */clear2=(U,v,y,h,d)=>{const q=at(U,v);if(sv.some(k=>Math.hypot(k[0]-q[0],k[1]-q[1])<d&&y<k[3]+.05&&y+h>k[2]-.05))return false;sv.push([...q,y,y+h]);return true},
   word=(t,e)=>{const a=WT[t]||WT[4];let k=e*a.length|0;for(let j=0;j<a.length&&used.has(a[k]);j++)k=(k+1)%a.length;used.add(a[k]);return a[k]},
   look=(t,e,wd)=>{const NT=/^(電器行|機車行)$/.test(WORDS[wd]?.[1]||''),x=rnd(e*1e6|0),y=rnd((e*1e6|0)+7),z=rnd((e*1e6|0)+13),P=PAIR[(t<=3||NT?x*5:x*14)|0],w=y<.3-old*.2?0:y<.5?1:y<.72+old*.1?2:y<.9?3:4;return[P[0],(v,wd,ly)=>SGN(v,wd,ly??[0,1,2,3,4,0,1,1][z*8|0],P[1],w)]},
   face=(a,b,y,h,wd,ve,w2,t,e,ly)=>{const[cl,cd]=look(t,e,wd);K.wall(a,b,y,y+h,0,1,0,1,cl,ASP(ve?h/w2:w2/h),cd(ve,wd,ly))},
   side=(U,y,h,w2,ve,wd,t,e,ly)=>{const o=.28,T_=.11;if(!clear2(U,o+w2/2,y,h,2.6))return;for(const d of[-1,1]){const a=at(U+T_*d,o),b=at(U+T_*d,o+w2);d<0?face(a,b,y,h,wd,ve,w2,t,e,ly):face(b,a,y,h,wd,ve,w2,t,e,ly)}s.board.push([U,o,w2,h,y,1])};
   for(const f of F){const{e,ty}=f,w=f.w*bw,u=I0+(f.k+f.w/2)*bw,g=rnd(sd*11+f.k*37+i*3),g2=rnd(sd*17+f.k*53+i*7),wt=ty===7?f.t0:ty,wd=ty===6?0:f.wd??word(9,g2);
    if(ty!==7&&ty!==9){const[x,z]=at(u,.02),gl=GLOW[ty],k=(ty===6?.35:.8)*(s.arcade?.75:1);c.store.pool.push([x,z,A,w*1.7,5.5+e*2,gl.map(v=>v*k*.34)])}
    // 橫招：高低、寬窄、前後不齊
    if(ty!==9&&ty!==6&&(ty!==7||f.shut||e>.45)){const h=.62+e*.66,y=(s.arcade?gh-.56:gh*.8+.03)+(g2-.5)*.1,off=.18+.2*g,W=w*(.74+.23*g2),o=[u-W/2+(g-.5)*(w-W)*.8,off,W,h,y];face(at(o[0],off),at(o[0]+W,off),y,h,wd,false,W,wt,g);s.board.push(o);if(ty===7&&g>.3){const[x,z]=at(u,.02);c.store.pool.push([x,z,A,w*1.5,4.5,[.2,.18,.14]])}}
    if(st<3||st===5){
     // 樓梯口：一疊小燈箱
     if(ty===9||g>.94-dn*.05){let y=gh+.25;const n=1+(dn*3+e*2|0);for(let j=0;j<n&&y+.8<top;j++){const q=rnd(sd+j*5+f.k),h=.5+.3*q;side(I0+(f.k+.12)*bw,y,h,.95+.25*q,false,word(9,rnd(sd*5+j*19+f.k)),9,rnd(j*7+sd*3+f.k),j%3===1?4:0);y+=h+.07}}
     else if(ty!==6&&g>(lite?.86:dn<.25?.86:.70-.36*dn)){const w2=.62+.55*e,h=Math.min(top-gh-.8,1.6+e*2.6+dn*1.6);if(h>1.2)side(I0+(f.k+.06)*bw,gh+.7+f.f*.7,h,w2,true,g2>.55?word(9,g2):wd,g2>.55?9:wt,g2)}
     // 二樓窗下整片橫招
     if(!lite&&dn>.45&&g2<.26&&gh+2.4<top){const h=.75+.35*e,W=w*.9,y=gh+(s.arcade?.95:.55),o=[u-W/2,.13,W,h,y];face(at(o[0],.13),at(o[0]+W,.13),y,h,word(9,g),false,W,9,e);s.board.push(o)}}
    // 騎樓裡垂直路面的小燈箱
    if(s.arcade&&!lite&&ty!==7&&ty!==9&&ty!==6&&f.f>.3&&clear2(I0+(f.k+.5)*bw,-1.25,gh-1.15,.49,11))for(const d of[-1,1]){const U=I0+(f.k+.5)*bw+.07*d,a=at(U,-1.75),b=at(U,-.75);d<0?face(a,b,gh-1.15,.49,wd,false,1,wt,f.f,0):face(b,a,gh-1.15,.49,wd,false,1,wt,f.f,0)}}}}}
// 遠版：450 公尺外一面牆只畫一片店面貼圖，省掉騎樓、柱子和招牌（world.js 依距離換）
export function far(ctx,c,K){for(const s of c.store.front){const f=s.fronts?.find(f=>f.ty!==7)||s.fronts?.[0];K.wall(s.p,s.q,0,s.gh,s.nb||1,0,0,4,s.arcade?s.cc.map(v=>v*.82):s.cc,s.nb?7:9,s.nb?CODE(f?f.ty:30,0,f?f.f:.5):s.seed)}}
// ---- 近處才有的東西 ----
const FR=[.34,.35,.35],ST=[.72,.74,.75],DK=[.10,.10,.11],RED=[.74,.07,.05],BLU=[.10,.24,.52],AW=['#3f6b57','#8c3b30','#5a6f86','#8d8672','#3c5f8f','#a8a294'].map(rgb),BK=['#c03028','#2b62a8','#3b8a55','#d9b13a','#d8d6cd','#d77f2c'].map(rgb);
export function*detail(ctx,c,out){act.add(c);refill();yield*putG(ctx,c.store.front,out.vc,false);if(!(ctx.q.lite&&!ctx.q.phone))cellSet(c,true)}
function*putG(ctx,list,S,props){const lite=(ctx.q.lite&&!ctx.q.phone);let tk=performance.now();
 for(const s of list){if(performance.now()-tk>3){yield;tk=performance.now()}const{p,L,ux,uz,nx,nz,gh,nb,sd,i,st}=s,A=Math.atan2(uz,ux),at=(u,v)=>[p[0]+ux*u+nx*v,p[1]+uz*u+nz*v];
  if(s.signs){if(!props)for(const g of s.signs)S.box(p[0]+ux*g.u+nx*.5,g.y,p[1]+uz*g.u+nz*.5,g.vertical?.25:g.w,g.h,g.vertical?g.w:.25,A,rgb(g.color),10,.7);continue}
  if(!s.fronts)continue;const bw=s.bw,I0=s.i0,fy=s.fy;
  const B=(u,v,y,w,h,d,col,l,r,a=0)=>{const o=at(u,v);S.box(o[0],y,o[1],w,h,d,A+a,col,l,r)},Q=(P,n,col)=>{const f=([u,y,v])=>{const o=at(u,v);return[o[0],y,o[1]]};const a=P.map(f),e=a[1].map((x,k)=>x-a[0][k]),g=a[2].map((x,k)=>x-a[1][k]);if((e[1]*g[2]-e[2]*g[1])*n[0]+(e[2]*g[0]-e[0]*g[2])*n[1]+(e[0]*g[1]-e[1]*g[0])*n[2]<0)a.reverse();S.quad(...a,n,[0,0,1,1],col)},under=(u0,u1,v0,v1,y,col)=>Q([[u0,y,v0],[u1,y,v0],[u1,y,v1],[u0,y,v1]],[0,-1,0],col);
  if(!props&&!lite&&!s.arcade&&st<3)for(const f of s.fronts)if(f.k&&(f.k*7+sd)%3===0)B(f.k*bw,.08,0,.26,gh-.45,.16,s.cc.map(v=>v*.72));
  // 招牌燈箱的框、鐵架
  if(!props)for(const b of s.board){const[u,off,w,h,y,ve]=b;const T0=nx,T2=nz;if(ve){Q([[u-.105,y-.025,off+w+.02],[u+.105,y-.025,off+w+.02],[u+.105,y+h+.025,off+w+.02],[u-.105,y+h+.025,off+w+.02]],[T0,0,T2],FR);Q([[u-.105,y+h+.02,off],[u+.105,y+h+.02,off],[u+.105,y+h+.02,off+w],[u-.105,y+h+.02,off+w]],[0,1,0],FR);under(u-.105,u+.105,off,off+w,y-.025,DK);if(lite)continue;B(u,off/2,y+h*.7,.05,.05,off,FR,12)}
   else if(lite){B(u+w/2,off/2,y-.03,w+.06,h+.06,off-.03,FR)}else{const a=u-.04,b=u+w+.04,V=off-.02,Y=y-.04,Z=y+h+.04;for(const[x,m]of[[a,-1],[b,1]])Q([[x,Y,0],[x,Y,V],[x,Z,V],[x,Z,0]],[ux*m,0,uz*m],FR);Q([[a,Z,0],[b,Z,0],[b,Z,V],[a,Z,V]],[0,1,0],FR);Q([[a,Y,V],[b,Y,V],[b,Z,V],[a,Z,V]],[T0,0,T2],FR);under(u-.04,u+w+.04,0,off-.02,y-.04,DK)}}
  if(!props){if(!lite)for(const f of s.fronts){const{ty,e}=f,arc=s.arcade,u0=I0+f.k*bw,w=f.w*bw;
   // 帆布遮雨棚
   if((ty===1||ty===2||ty===4||ty===8||ty===7)&&e<(arc?.3:.55)&&e>.05){const y=arc?gh-.66:gh*.8-.02,d=.9+e,h=.34,cl=AW[(e*91|0)%6],a=u0+.1,b=u0+w-.1,n=[nx*.35,.94,nz*.35];Q([[a,y-h,d],[b,y-h,d],[b,y,.04],[a,y,.04]],n,cl);Q([[a,y-h,d],[a,y,.04],[b,y,.04],[b,y-h,d]],n.map(v=>-v),cl.map(v=>v*.55));Q([[a,y-h-.2,d],[b,y-h-.2,d],[b,y-h,d],[a,y-h,d]],[nx,0,nz],cl.map(v=>v*.85));Q([[a,y-h-.2,d],[a,y-h,d],[b,y-h,d],[b,y-h-.2,d]],[-nx,0,-nz],cl.map(v=>v*.5))}
  }continue}
  const cyl=(u,v,y,r,h,col,l,n=8,r2=r)=>{const o=at(u,v);for(let k=0;k<n;k++){const a=k/n*6.2832,b=(k+1)/n*6.2832,m=(a+b)/2,P=(t,R,Y)=>[o[0]+Math.cos(t)*R,Y,o[1]+Math.sin(t)*R];S.quad(P(b,r,y),P(a,r,y),P(a,r2,y+h),P(b,r2,y+h),[Math.cos(m),0,Math.sin(m)],[0,0,1,1],col,l);const j=S.v(o[0],y+h,o[1],0,1,0,0,0,col,l);S.v(...P(a,r2,y+h),0,1,0,0,0,col,l);S.v(...P(b,r2,y+h),0,1,0,0,0,col,l);S.i.push(j,j+2,j+1)}};
  const stool=(u,v,col=RED)=>{const o=at(u,v);S.box(o[0],fy+.42,o[1],.29,.04,.29,A+u,col,11);S.box(o[0],fy,o[1],.22,.42,.22,A+u,col.map(v=>v*.6))},table=(u,v)=>{B(u,v,fy+.71,.95,.04,.62,ST,12);B(u,v,fy,.06,.71,.45,FR,12)},plant=(u,v,k)=>{cyl(u,v,fy,.13,.26,BK[k%2?0:4].map(v=>v*.6),9,6,.18);{const o=at(u,v);S.box(o[0],fy+.235,o[1],.2,.012,.2,A,[.10,.07,.05]);leaves(S,o[0],fy+.22,o[1],k%3?10:7,k%3?.24:.15,k%3?.5:.85,k*13,k%2?[.12,.27,.08]:[.17,.27,.10])}};
  for(const f of s.fronts){const{ty,e}=f,w=f.w*bw,u0=I0+f.k*bw,u=u0+w/2,arc=s.arcade,z=arc?-1.0:.55,j=f.f;
   // 冷氣主機＋滴水盆、立牌、菜單板、盆栽、紙箱：每間挑一兩樣，亂但不擋門
   const r1=rnd(sd*19+f.k*61+i),r2=rnd(sd*23+f.k*67+i),bk=arc?-3.4:0,LN=[.30,.29,.27];
   if(r1<.34&&ty!==6){const x=u0+w-.42;B(x,bk+.2,fy+2.42,.78,.52,.3,[.78,.77,.72]);B(x-.12,bk+.355,fy+2.46,.44,.44,.012,[.20,.21,.21]);for(let t=0;t<3;t++)B(x-.12,bk+.365,fy+2.53+t*.13,.44,.018,.01,[.62,.61,.57]);B(x,bk+.16,fy+2.38,.7,.04,.24,FR,12);B(x+.3,bk+.06,fy+.3,.025,2.1,.025,[.70,.69,.64]);cyl(x+.28,bk+.2,fy,.13,.2,r2<.5?BLU:[.62,.60,.55],11,7,.16)}
   if((ty===1||ty===2||ty===3||ty===5)&&f.rm!==11&&r2<.55){const x=u0+.42,v=arc?-.42:.75,cw=r1<.5?[.84,.82,.75]:[.10,.16,.13],ink=r1<.5?LN:[.72,.71,.62];for(const e of[-1,1]){const o=at(x,v+e*.13),y=fy+.05,P=(U,Y,z)=>[x+U,y+Y,v+e*(.16-z)];Q([P(-.27,0,0),P(.27,0,0),P(.27,.95,.13),P(-.27,.95,.13)],[nx*e*.98,.14,nz*e*.98],cw);Q([P(-.27,0,.012),P(.27,0,.012),P(.27,.95,.142),P(-.27,.95,.142)],[-nx*e,-.1,-nz*e],FR);for(let t=0;t<6;t++){const y0=.16+t*.115,W=t===5?.2:.13+.08*rnd(sd+t*3+f.k),z=q=>q*.137-.006;Q([P(-.2,y0,z(y0)),P(-.2+W*1.6,y0,z(y0)),P(-.2+W*1.6,y0+(t===5?.07:.028),z(y0+.03)),P(-.2,y0+(t===5?.07:.028),z(y0+.03))],[nx*e,.1,nz*e],t===5?RED:ink)}}}
   if(ty===1||ty===2){const x=u0+w-.36,v=bk+.05;B(x,v,fy+1.1,.56,.86,.03,[.80,.78,.70]);for(let t=0;t<7;t++){B(x-.08-.03*(t%3),v+.02,fy+1.2+t*.092,.27-.06*(t%3),.022,.006,LN);B(x+.2,v+.02,fy+1.2+t*.092,.07,.022,.006,RED)}B(x,v+.02,fy+1.86,.3,.055,.006,RED)}
   if(r1>.6&&ty!==6)for(let a=0;a<2+(r2*2|0);a++)plant(u0+w-.3-a*.36,arc?-.2-.05*(a%2):.26,(r1*900|0)+a);
   if(r2>.62&&ty!==6&&ty!==4)for(let t=0;t<3;t++)B(u0+.34+(t%2)*.44,bk+.28,fy+(t>>1)*.31,.42,.3,.34,[.47,.35,.22].map(v=>v*(.82+.09*t)),9,0,(rnd(t+sd)-.5)*.3);
   if(!arc&&(j>.5||ty===6||ty===0))continue;
   if(f.rm===14){for(let t=0;t<4;t++){const x=u0+.4+t*.42;if(x>u0+w-.3)break;const o=at(x,z-.1),q=[[.62,.04,.09],[.80,.50,.06],[.78,.74,.68],[.70,.22,.42],[.40,.18,.55]][(t+(j*50|0))%5];cyl(x,z-.1,fy,.12,.32,BK[t%2?4:2].map(v=>v*.7),9,6,.15);leaves(S,o[0],fy+.28,o[1],6,.20,.42,t*17+(j*90|0));for(let a=0;a<5;a++){const g=a*2.4;S.box(o[0]+Math.cos(g)*.10,fy+.62+.05*(a%3),o[1]+Math.sin(g)*.10,.085,.075,.085,g,q,9)}}}
   else if(f.rm===13||f.rm===11||f.rm===12){}
   else if(ty===1||ty===2){ // 攤檯：不鏽鋼檯、玻璃罩、鍋子、桌椅
    const k=u0+.95;B(k,z,fy,1.5,.82,.62,ST,12);B(k,z,fy+.82,1.56,.04,.7,[.82,.84,.85],12);B(k,z,fy+1.72,1.6,.05,.72,ST,12);for(const a of[-.75,.75])B(k+a,z-.28,fy+.86,.04,.86,.04,ST,12);B(k,z+.1,fy+1.62,1.1,.05,.08,[1,.86,.6],10,1.5);cyl(k-.4,z,fy+.86,.19,.24,[.6,.61,.62],12);cyl(k+.1,z,fy+.86,.2,.12,DK,9);B(k+.5,z,fy+.86,.32,.2,.4,BK[(j*60|0)%6]);
    if(arc){for(let t=0;t<(f.w>1?3:1);t++){const x=u0+2.45+t*1.35;if(x>u0+w-.4)break;const v=-2.1+(t%2)*.7;table(x,v);stool(x-.25,v+.52);stool(x+.28,v+.5);stool(x-.2,v-.52);if(rnd(sd+t+f.k)>.4)stool(x+.3,v-.5,BLU)}}else{stool(u0+2.2,.5);stool(u0+2.6,.42)}}
   else if(ty===4){ // 五金：水桶、紙箱、鋁梯
    for(let t=0;t<4;t++){const x=u0+.4+t*.42;if(x>u0+w*.6)break;for(let y=0;y<2+((j*7+t)|0)%3;y++)cyl(x,z-.2,fy+y*.17,.13,.24,BK[(t+(j*40|0))%6],11,7,.17)}for(let t=0;t<3;t++)B(u0+w-.55,z-.25,fy+t*.34,.5,.33,.42,[.46,.34,.21].map(v=>v*(.85+.1*t)),9,0,t*.12);for(const a of[-.17,.17])B(u0+w*.62+a,arc?-3.2:.12,fy,.04,2.2,.06,ST,12);for(let t=0;t<6;t++)B(u0+w*.62,arc?-3.2:.12,fy+.25+t*.32,.34,.03,.05,ST,12)}
   else if(ty===8){for(let t=0;t<2;t++)for(let y=0;y<4+t;y++)cyl(u0+.45+t*.6,z-.3,fy+y*.115,.27,.11,[.035+.02*(y%2),.035,.04],9,9);B(u0+w-.6,arc?-2.8:.35,fy,.62,.95,.42,[.62,.06,.05],11);for(let t=0;t<4;t++)B(u0+w-.6,(arc?-2.8:.35)+.215,fy+.12+t*.2,.54,.02,.01,ST,12);cyl(u0+w*.5,z,fy,.14,.4,BLU,9)}
   else if(ty===3){for(let a=0;a<2;a++)for(let y=0;y<3+a;y++)B(u0+.55+a*.62,arc?-2.75:.4,fy+y*.2,.56,.19,.36,[[.85,.88,.9],[.72,.83,.9],[.9,.82,.84]][(y+a)%3]);B(u0+w-.6,arc?-2.7:.4,fy,.8,.8,.5,[.8,.82,.8]);B(u0+w-.6,arc?-2.7:.4,fy+.8,.74,.14,.44,BK[(j*50|0)%6])}
   else if(ty===0){for(let a=0;a<2;a++){B(u0+.5+a*.48,-3.1,fy,.42,.95,.4,[[.42,.47,.44],[.30,.42,.52]][a]);B(u0+.5+a*.48,-2.89,fy+.7,.26,.13,.02,DK)}B(u0+w-.7,-3.05,fy+.02,.7,.5,.3,FR)}
   else if(ty===5){for(let a=0;a<3;a++){B(u0+.6+a*.55,arc?-2.9:.35,fy+.42,.46,.05,.44,BK[1],11);B(u0+.6+a*.55,arc?-3.1:.14,fy+.45,.46,.42,.05,BK[1],11)}B(u0+1.15,arc?-2.9:.35,fy+.2,1.6,.05,.05,FR,12)}
   else if(ty===7||ty===9){if(j<.35)for(let a=0;a<3;a++)plant(u0+.35+a*.42,arc?-3.05:.3,(j*900|0)+a);else if(j<.5&&arc)for(let t=0;t<4;t++)B(u0+w-.6-(t%2)*.5,-2.95,fy+(t>>1)*.36,.46,.35,.4,[.45,.34,.22].map(v=>v*(.85+.06*t)),9,0,t*.1)}}}}
export function undetail(ctx,c){if(!(ctx.q.lite&&!ctx.q.phone))cellSet(c,false);if(act.delete(c))refill()}
