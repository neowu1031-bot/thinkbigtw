import * as T from '/assets/home/vendor/three.module.js';
// 結尾晶片：載板、金腳、斜邊金屬框、會反彩光的矽晶核心、旁邊的記憶體與小元件
export function core(ins,U,CX,cz,metal,rbox){
 let q=7;const R=()=>(q=(q*16807)%2147483647)/2147483647,G=new T.Group();G.position.set(CX,-5.2,cz);ins.add(G);
 const add=(g,m,x=0,y=0,z=0)=>{const k=new T.Mesh(g,m);k.position.set(x,y,z);G.add(k);return k},o=new T.Object3D();
 const many=(g,m,L)=>{const k=new T.InstancedMesh(g,m,L.length);L.forEach((e,i)=>{o.position.set(e[0],e[1],e[2]);o.scale.set(e[3],e[4],e[5]);o.rotation.set(0,e[6]||0,0);o.updateMatrix();k.setMatrixAt(i,o.matrix)});k.frustumCulled=false;G.add(k);return k};
 const rr=(s,w,d,r,c)=>{const x=w/2,y=d/2;s.moveTo(-x+c,-y);s.lineTo(x-c,-y);s.lineTo(x,-y+c);s.lineTo(x,y-c);s.lineTo(x-c,y);s.lineTo(-x+c,y);s.lineTo(-x,y-c);s.lineTo(-x,-y+c);s.closePath();return s};
 const ring=(w,d,t,h,c,b)=>{const s=rr(new T.Shape(),w,d,0,c);s.holes.push(rr(new T.Path(),w-t*2,d-t*2,0,Math.max(.05,c-t*.6)));const g=new T.ExtrudeGeometry(s,{depth:h,bevelEnabled:true,bevelSize:b,bevelThickness:b,bevelSegments:4});g.rotateX(-Math.PI/2);return g};
 // 畫一張核心平面圖：紅＝線路、綠＝每塊的節奏、藍＝細紋
 const c=document.createElement('canvas');c.width=2048;c.height=1112;const g=c.getContext('2d');g.fillStyle='#000';g.fillRect(0,0,2048,1112);
 const cell=(x,y,w,h,n)=>{if(n>0&&(w>150||h>150)){const k=.34+R()*.32;if(w>h*1.15){cell(x,y,w*k,h,n-1);cell(x+w*k,y,w*(1-k),h,n-1)}else{cell(x,y,w,h*k,n-1);cell(x,y+h*k,w,h*(1-k),n-1)}return}const p=5,f=R()*255|0,m=R();x+=p;y+=p;w-=p*2;h-=p*2;g.fillStyle=`rgb(0,${f},${40+R()*60|0})`;g.fillRect(x,y,w,h);g.strokeStyle=`rgb(150,${f},120)`;g.lineWidth=2;g.strokeRect(x,y,w,h);g.fillStyle=`rgb(${m>.6?90:20},${f},${170+R()*80|0})`;const a=m<.4?9:m<.7?16:24;for(let i=x+8;i<x+w-6;i+=a)if(m<.45)g.fillRect(i,y+8,a*.45,h-16);else for(let j=y+8;j<y+h-6;j+=a)if(R()>.18)g.fillRect(i,j,a*.6,a*.6)};cell(24,24,2000,1064,7);
 g.lineWidth=5;for(let i=0;i<34;i++){const e=i/34*6.283+.05,x=1024+Math.cos(e)*250,y=556+Math.sin(e)*110;let X=x,Y=y;g.strokeStyle=`rgb(255,${R()*255|0},60)`;g.beginPath();g.moveTo(X,Y);for(let k=0;k<4;k++){k%2?Y+=Math.sign(Math.sin(e))*(60+R()*130):X+=Math.sign(Math.cos(e))*(90+R()*230);g.lineTo(X,Y)}g.stroke()}
 const tx=new T.CanvasTexture(c);tx.anisotropy=8;
 const vs='varying vec2 u;varying vec3 w;void main(){u=uv;vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}',pl=(w,d)=>new T.PlaneGeometry(w,d).rotateX(-Math.PI/2);
 add(rbox(19.6,.35,13,.35),metal(0x0b090b,.38,.75));
 // 載板上的細金環與焊點
 for(const[a,b]of[[19,12.4],[17.9,11.3]])add(ring(a,b,.05,.02,.5,.004),metal(0xe8b48c,.2,1),0,.36,0);
 const L=[];for(let i=-8.4;i<=8.41;i+=.42)for(const e of[-1,1])L.push([i,.40,e*5.12,.19,.10,.62]);for(let i=-4.4;i<=4.41;i+=.42)for(const e of[-1,1])L.push([e*8.42,.40,i,.62,.10,.19]);const gold=metal(0xf0c39a,.16,1);gold.emissive=new T.Color(0xff9a6a);gold.emissiveIntensity=.05;many(rbox(1,1,1,.12),gold,L);
 const D=[];for(let i=-9;i<=9.01;i+=.36)for(const e of[-1,1])D.push([i,.37,e*5.98,.07,.05,.07]);many(new T.SphereGeometry(1,10,8),gold,D);
 // 斜邊金屬框＋玫瑰金內圈
 add(ring(15.9,9.4,.62,.62,.95,.09),metal(0x4a4346,.20,1),0,.42,0);add(ring(14.72,8.22,.07,.05,.62,.02),gold,0,1.16,0);add(rbox(14.6,.6,8.1,.3),metal(0x050405,.5,.4),0,.42,0);
 const die=new T.ShaderMaterial({uniforms:{...U,m:{value:tx}},vertexShader:vs,fragmentShader:`varying vec2 u;varying vec3 w;uniform sampler2D m;uniform float t,fin;void main(){vec3 k=texture2D(m,u).rgb,V=normalize(cameraPosition-w);vec2 p=(u-.5)*vec2(1.80,1.);float r=length(p);vec3 ir=.5+.5*cos(6.283*(V.x*1.5+V.z*.9+k.g*.22+u.x*.5+vec3(0.,.30,.62)));ir=mix(vec3(1.,.72,.66),ir,.55);
 float W=fin*1.35,on=smoothstep(W,W-.30,r),fr=exp(-pow((r-W)*8.,2.))*step(.02,fin)*(1.-smoothstep(1.,1.3,W)),again=pow(max(0.,1.-abs(fract(t*.16)*1.6-r)*7.),2.)*on;
 float calm=1.-.80*smoothstep(.46,.36,abs(p.y))*smoothstep(.86,.74,abs(p.x));
 vec3 base=vec3(.006,.005,.007)+ir*k.b*(.035+.16*on)*calm;float bk=.55+.45*sin(k.g*40.+t*1.3);
 vec3 ln=mix(vec3(1.,.62,.42),vec3(1.,.14,.36),step(.6,k.g));vec3 c=base+ln*k.r*(.08+on*bk*.75+fr*3.+again*2.2)*mix(calm,1.,.25)+ir*k.b*fr*.8+ir*k.b*again*.35*calm;
 float sh=smoothstep(.10,0.,abs(u.x+u.y*.35-fract(t*.07)*2.+.3));c+=vec3(1.,.90,.86)*sh*.045;gl_FragColor=vec4(c,1.);}`});add(pl(14.5,8),die,0,1.095,0);
 // 旁邊的記憶體與小元件
 const mm=metal(0x171416,.26,.95),P=[],C1=[],C2=[];for(const e of[-1,1])for(let i=-1;i<2;i++){add(rbox(3.1,.5,3.3,.18),mm,e*12.6,.0,i*4.1);add(ring(2.7,2.9,.035,.01,.2,.003),gold,e*12.6,.52,i*4.1);for(let k=-1.3;k<1.31;k+=.29)P.push([e*(12.6-1.75),.05,i*4.1+k,.34,.07,.13],[e*(12.6+1.75),.05,i*4.1+k,.34,.07,.13])}
 for(let i=0;i<46;i++){const e=i%2?1:-1,x=-9+((i/2|0)/22)*18,z=e*(7.7+(i%3)*.75);C1.push([x,.02,z,.34,.26,.20]);C2.push([x-.2,.02,z,.10,.27,.21],[x+.2,.02,z,.10,.27,.21])}many(rbox(1,1,1,.1),gold,P);many(rbox(1,1,1,.1),metal(0x3a2b28,.5,.2),C1);many(rbox(1,1,1,.1),metal(0xd9d2cf,.25,1),C2);
 // 光環往外擴散
 const halo=new T.ShaderMaterial({uniforms:U,transparent:true,depthWrite:false,blending:2,vertexShader:vs,fragmentShader:'varying vec2 u;varying vec3 w;uniform float t,fin;void main(){vec2 p=(u-.5)*vec2(60.,44.);vec2 q=abs(p)-vec2(8.,4.7);float d=length(max(q,0.))+min(max(q.x,q.y),0.);float g=exp(-max(d,0.)*.42)*.16;float a=0.;for(int i=0;i<2;i++){float k=fract(t*.14+float(i)*.5);a+=exp(-pow((d-k*17.)*6.5,2.))*(1.-k)*(1.-k)*.42;}gl_FragColor=vec4(mix(vec3(1.,.20,.42),vec3(1.,.72,.50),.5+.5*sin(p.x*.18+t*.4))*(g+a)*fin*step(0.,d),1.);}'});add(pl(60,44),halo,0,.38,0);
 const a=new T.PointLight(0xff6d92,0,26,1.6),b=new T.PointLight(0xffdcc0,0,30,1.6);a.position.set(-9.5,4.4,-5);b.position.set(9,5.2,-6.5);G.add(a,b);
 return f=>{a.intensity=f*48;b.intensity=f*62;gold.emissiveIntensity=.05+f*.14};
}
