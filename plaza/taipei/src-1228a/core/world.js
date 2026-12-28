// 分塊世界（核心維護）：200 公尺一塊；基礎層＝遠近都有，細節層＝近處才有，離開就卸載。模組透過固定介面加東西，不碰載入流程。
import * as T from 'three';import {M} from './materials.js';import {Geo,Walls,rgb,dec,inst,inRing,rnd} from './geo.js';
const asp=rgb('#55544f'),yel=rgb('#dcaa34'),red=rgb('#8f453a'),wht=rgb('#e2e0d8'),conc=rgb('#b2afa6'),dark=rgb('#4d4b48'),gut=rgb('#8f8c84'),WH=[1,1,1];
const FR=new T.Frustum(),PV=new T.Matrix4(),geo_box=m=>m.geometry.computeBoundingBox();
export class World{
 constructor(scene,idx,q,area,mods,cfg={}){Object.assign(this,{scene,idx,q,area,mods,walls:new Walls(),ch:new Map(),ver:0,bytes:0,jobs:[],stat:{built:0,dropped:0,maxMs:0}});this.W=this.walls;for(const[i,j,n]of idx.chunks){const tag=i+'_'+j,ox=i*200,oz=j*200;this.ch.set(tag,{i,j,n,tag,s:0,d:0,at:m=>[ox+m[0]/100,oz+m[1]/100]})}
  this.rB=q.rB;this.rD=q.rD;this.ctx={scene,q,cfg,M,idx,walls:this.walls,shops:mods.some(m=>m.id==='shops'),free:m=>{scene.remove(m);m.isInstancedMesh?m.dispose():m.geometry.dispose()}};for(const m of mods)m.init?.(this.ctx);
  const b=idx.box,B=5000,g=new Geo();g.quad([b[0]-B,0,b[3]+B],[b[2]+B,0,b[3]+B],[b[2]+B,0,b[1]-B],[b[0]-B,0,b[1]-B],[0,1,0],[0,0,1,1],rgb('#9b9489'),0);const m=new T.Mesh(g.build(),M.ground);m.renderOrder=10;m.receiveShadow=true;m.frustumCulled=false;scene.add(m)}
 *loaded(){for(const c of this.ch.values())if(c.s===2)yield c}
 _l(k){if(this._v!==this.ver){this._v=this.ver;this._c={}}return this._c[k]??=[...this.loaded()].flatMap(c=>c[k]||[])}
 get roads(){return this._l('roads')}get foot(){return this._l('foot')}get sigs(){return this._l('sig')}get lamps(){return this._l('lamps')}get exits(){return this._l('ex')}
 dist(c,x,z){return Math.hypot(Math.max(c.i*200-x,0,x-c.i*200-200),Math.max(c.j*200-z,0,z-c.j*200-200))}
 want(x,z,rB=this.rB,rD=this.rD){this.f=[x,z,rB,rD];const J=[];for(const c of this.ch.values()){const d=c.dist=this.dist(c,x,z);if(c.task){J.push([d-500,c]);continue}if(d<rB){if(c.s===0)J.push([d,c]);else if(c.s===1)J.push([d+1,c]);else if(c.s===2&&d<rD&&!c.d)J.push([d+60,c])}if(c.d){const n=d<70;if(n!==c.near){c.near=n;for(const m of this.mods)m.lod?.(this.ctx,c,n)}}if(c.d&&d>rD+60)this.undetail(c);if(c.s===2&&d>rB+150)this.unbase(c);
   // 陰影只算近處：牆面 180 公尺、小物 70 公尺內才投影（鳥瞰時電腦 620 公尺、手機不投影）
   if(c.s===2)this.lod(c,d);
   if(c.s===2){const far=rD===0;for(const[L,r]of this.q.phone?[[c.m,45],[c.det,30]]:[[c.m,180],[c.det,70]])for(const m of L){m.userData.cast??=m.castShadow;m.castShadow=m.userData.cast&&(far?!this.q.phone&&d<620:d<r)}}}
  this.jobs=J.sort((a,b)=>a[0]-b[0])}
// 從這裡騎車（留 .8 公尺）出得去 D 公尺嗎；出生點用
 roomy(x,z,D=30){const g=.8,K=(i,j)=>i*1000+j,S=new Set([0]),Q=[[0,0]];for(let h=0;h<Q.length&&h<6500;h++){const[i,j]=Q[h],a=x+i*g,b=z+j*g;if(i*i+j*j>D*D/g/g)return true;for(const[u,v]of[[1,0],[-1,0],[0,1],[0,-1]]){const k=K(i+u,j+v);if(S.has(k))continue;S.add(k);const X=a+u*g,Z=b+v*g,p=this.walls.push(X,Z,.8);if(Math.hypot(p[2],p[3])>.05||this.walls.cross(a,b,X,Z)<1)continue;Q.push([i+u,j+v])}}return false}
 // 這一點是不是在房子裡（含騎樓底下）；只查已載入的分塊
 inB(x,z){for(const c of this.ch.values()){if(!c.D||c.s<1||this.dist(c,x,z)>80)continue;c.bb??=c.D.b.filter(b=>!b[4]&&b[2]<=25).map(b=>{const R=b[7].map(q=>dec(c,q)),X=R[0].map(p=>p[0]),Z=R[0].map(p=>p[1]);return{R,b:[Math.min(...X),Math.min(...Z),Math.max(...X),Math.max(...Z)]}});for(const{R,b}of c.bb)if(x>=b[0]&&x<=b[2]&&z>=b[1]&&z<=b[3]&&inRing(R[0],x,z)&&!R.slice(1).some(h=>inRing(h,x,z)))return true}return false}
 ready(x,z,r){for(const c of this.ch.values())if(c.s<2&&this.dist(c,x,z)<r)return false;return true}
 // 一格只做 ms 毫秒：建模切成小段，每格最多上傳一個模型（產生器 yield 1＝這格到此為止）
 tick(ms=4){this.idle=!this.jobs.length;if(this.idle)return;const t0=performance.now();let n=0;while(this.jobs.length&&(!n||performance.now()-t0<ms)){n++;const c=this.jobs[0][1];if(c.s===0){this.jobs.shift();this.fetch(c);continue}if(!c.task){if(c.s===1)c.task=this.baseG(c);else if(c.s===2&&!c.d)c.task=this.detailG(c);else{this.jobs.shift();continue}}const a=performance.now(),r=c.task.next(),e=performance.now()-a;if(e>this.stat.maxMs){this.stat.maxMs=e;this.stat.maxAt=this.step}if(r.done){c.task=null;this.jobs.shift()}else if(r.value)break}}
 finish(c){if(c.task){while(!c.task.next().done);c.task=null}}
 async fetch(c){if(c.s)return;c.s=.5;try{const r=await fetch(`data/${this.area}/c_${c.tag}.bin?v=1228a`,{signal:AbortSignal.timeout(20000)});if(!r.ok)throw 0;const b=await r.arrayBuffer();this.bytes+=b.byteLength;c.D=JSON.parse(await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).text());c.s=1;if(this.f&&this.dist(c,this.f[0],this.f[1])<this.f[2])this.jobs.unshift([0,c])}catch{c.s=0}}
 async all(x,z,rB=1e5,rD=0,on){this.want(x,z,rB,rD);const L=[...this.ch.values()].filter(c=>c.dist<rB);await Promise.all(L.filter(c=>c.s===0).map(c=>this.fetch(c)));let t=performance.now(),n=0;for(const c of L){this.finish(c);this.base(c);if(c.dist<rD)this.detail(c);n++;if(performance.now()-t>40){on?.(n/L.length);await new Promise(r=>setTimeout(r));t=performance.now()}}}
 mesh(c,list,geo,mat,order,o={}){if(!geo.i.length)return;const m=new T.Mesh(geo.build(),mat);m.renderOrder=order;m.receiveShadow=o.recv!==false;m.castShadow=!!o.cast;if(o.refl)m.layers.enable(1);m.matrixAutoUpdate=false;list.push(m);if(this.q.lite&&mat===M.ground&&(order===11||order===14)){m.userData.flat=order;return}this.scene.add(m);if(this.q.lite){geo_box(m);this.boxed??=new Set();this.boxed.add(m)}}
 /* 手機：各分塊的底面與柏油併成兩張網格（合計才幾千面），少畫二十幾次；分塊有增減才重併 */
 flat(){if(this.fv===this.ver)return;this.fv=this.ver;for(const k of[11,14]){const L=[];for(const c of this.loaded())for(const m of c.m)if(m.userData.flat===k)L.push(m.geometry);const o=(this.fm??={})[k];if(o){this.scene.remove(o);o.geometry.dispose();delete this.fm[k]}if(!L.length)continue;
  const g=new T.BufferGeometry();let n=0,ni=0;for(const a of L){n+=a.attributes.position.count;ni+=a.index.count}for(const key in L[0].attributes){const A=L[0].attributes[key],arr=new A.array.constructor(n*A.itemSize);let f=0;for(const a of L){arr.set(a.attributes[key].array,f);f+=a.attributes[key].array.length}g.setAttribute(key,new T.BufferAttribute(arr,A.itemSize,A.normalized))}
  const I=new Uint32Array(ni);let b=0,j=0;for(const a of L){const x=a.index.array;for(let i=0;i<x.length;i++)I[j++]=x[i]+b;b+=a.attributes.position.count}g.setIndex(new T.BufferAttribute(I,1));const m=new T.Mesh(g,M.ground);m.renderOrder=k;m.receiveShadow=true;m.matrixAutoUpdate=false;m.frustumCulled=false;this.scene.add(m);this.fm[k]=m}}
 /* 手機：用方盒剔除畫面外的分塊（預設用外接球太鬆，直式畫面會多畫一倍） */
 cull(cam){this.flat();if(!this.boxed)return;FR.setFromProjectionMatrix(PV.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse));for(const m of this.boxed){if(!m.parent){this.boxed.delete(m);continue}m.visible=FR.intersectsBox(m.geometry.boundingBox)}}
 // 跑一個階段，順便記每個模組加了多少三角形、多少個繪製物件
 *run(hook,c,out,geos){const sum=()=>geos.reduce((s,g)=>s+g.i.length+(g.nr?.length||0)+(g.ns&&g.ns!==g.i?g.ns.length:0),0);for(const m of this.mods){if(!m[hook])continue;const a=sum(),n=out.list.length;out.own=0;this.step=m.id+'.'+hook;const K=hook==='base'&&m.far?out.city:null,I0=K?.i;if(K)K.i=K.ns??=[];const r=m[hook](this.ctx,c,out);if(r?.next)yield*r;if(K){K.i=K.fs??=[];m.far(this.ctx,c,K);K.i=I0}const C=hook==='detail'?c.count2??={}:c.count,e=(C[m.id]??={tris:0,draws:0});e.tris+=(sum()-a)/3+out.own;e.draws+=out.list.length-n;yield}}
 // 遠近版：220 公尺內畫內凹陽台，260 外換平面貼圖；420 內畫騎樓招牌，470 外換一片店面（中間不動，免得來回跳）
 lod(c,d){if(this.q.lite)d*=2;/* 手機的遠近分界減半 */const o=c.far??9,n=d<220||o===0&&d<260?0:d<420||o<2&&d<470?1:2;if(o===n)return;c.far=n;for(const m of c.m){const l=m.geometry.userData.lod;if(!l)continue;const[a,b,k,s,f]=l;m.geometry.setDrawRange(n===0?a+b:n===1?a:0,n===0?k+s+f:n===1?b+k+s:a+b+k)}}
 base(c){if(c.s!==1)return;c.task=this.baseG(c);this.finish(c)}
 detail(c){if(c.s!==2||c.d)return;c.task=this.detailG(c);this.finish(c)}
 *baseG(c){this.step='roads';c.s=1.5;c.m=[];c.det=[];c.store={};c.count={};const city=new Geo(),under=new Geo(),over=new Geo(),AS=c.D.a.map(r=>r.map(a=>dec(c,a)));for(const r of AS)over.poly(r,0,asp,3);
  c.roads=c.D.r.map(([cl,ow,ln,n,en,p,L,R])=>({cl,ow,ln,n,en,p:dec(c,p),L:L.map(v=>v/10),R:R.map(v=>v/10)}));for(const b of this.idx.blocked||[])if(b[0]===c.i&&b[1]===c.j)c.roads[b[2]].bad=new Set(b.slice(3));c.ex=c.D.e.map(m=>{const[x,z]=c.at(m);city.box(x,0,z,.16,3.1,.16,0,dark);city.box(x,2.5,z,.9,.9,.2,rnd(m[0])*6,rgb('#2c6fb3'),10,.6);return{x,z,ref:m[2]}});yield;this.step='deck';for(const[car,w,y,p]of c.D.d)this.deck(c,dec(c,p),w/20,y/10,car,city,AS);
  yield;yield*this.run('base',c,{city,under,over,list:c.m,own:0},[city,under,over]);this.step='mesh';this.mesh(c,c.m,under,M.ground,11);yield 1;this.mesh(c,c.m,over,M.ground,14);yield 1;this.mesh(c,c.m,city,M.city,0,{cast:true,refl:true});yield 1;c.s=2;c.far=null;this.lod(c,c.dist??0);this.ver++;this.stat.built++;this.onBase?.(c)}
 *detailG(c){c.d=1;this.step='marks';c.near=c.dist<70;const vc=new Geo(),G=new Geo(),q=this.q;this.marks(c,G,vc);yield;
  const out={vc,ground:G,list:c.det,own:0,mesh:(g,mat,o,k)=>{out.own+=g.i.length/3;this.mesh(c,c.det,g,M[mat],o,k)},inst:(g,mat,l,o)=>{if(!l.length)return null;const m=inst(g,M[mat],l,o);if(!o?.alt)out.own+=l.length*g.index.count/3;this.scene.add(m);c.det.push(m);return m}};yield*this.run('detail',c,out,[vc,G]);this.step='mesh2';this.mesh(c,c.det,G,M.ground,15);yield 1;this.mesh(c,c.det,vc,M.vc,0,{cast:!!q.shadow&&!q.lite})}
 undetail(c){for(const m of c.det)this.ctx.free(m);c.det.length=0;c.d=0;c.count2=null;for(const m of this.mods)m.undetail?.(this.ctx,c)}
 unbase(c){this.onUnbase?.(c);if(c.d)this.undetail(c);c.count2=null;for(const m of this.mods)m.unbase?.(this.ctx,c);for(const m of c.m)this.ctx.free(m);this.walls.drop(c.tag);for(const k of['bb','D','m','det','store','count','roads','foot','sig','lamps','ex'])c[k]=null;c.s=0;this.ver++;this.stat.dropped++}
 // 標線與路緣（資料算好的真位置；線型依台灣常見尺寸）
 marks(c,G,V){const D=c.D,q=this.q,at=c.at;this.repairs(c,G);for(const[cl,p]of D.k){const P=dec(c,p);if(P.length<2)continue;G.ribbon(P,0,.32,conc,6);if(cl===1)G.ribbon(P,.46,-.01,gut,10);if(cl>1)G.ribbon(P,.42,-.32,cl>=3?red:wht,4);if(q.curb&&cl>1)for(let i=1;i<P.length;i++)V.wall(P[i],P[i-1],0,.13,0,1,0,.1,conc,9,0)}
  for(const[x,z,a,l,w,k]of D.m)G.rect(...at([x,z]),a/1000,l/100,w/100,k===1?yel:wht);
  for(const[x,z,a,l,w]of D.z){const p=at([x,z]),A=a/1000,L=l/100;for(let d=.4;d<L-.2;d+=.8)G.rect(p[0]+Math.cos(A)*(d-L/2),p[1]+Math.sin(A)*(d-L/2),A,.4,w/100,wht)}
  for(const[x,z,a,l,w]of D.mt){const p=at([x,z]),A=a/1000,L=l/100,H=w/100,cs=Math.cos(A),sn=Math.sin(A),b=(u,v,ll,ww)=>G.rect(p[0]+u*cs-v*sn,p[1]+u*sn+v*cs,A,ll,ww,wht);b(-L/2,0,.15,H);b(0,H/2,L,.12);b(0,-H/2,L,.12);for(let v=-H/2+1.6;v<H/2-1;v+=3.2){b(-.9,v,.55,.16);b(.9,v,.55,.16);b(0,v,1.5,.13);b(.55,v,.12,.7);b(-.35,v,.5,.4)}}
  if(!q.lite)for(const[x,z,a]of D.ps){const p=at([x,z]),A=a/1000;G.rect(p[0]+Math.cos(A)*.47,p[1]+Math.sin(A)*.47,A,.07,2,wht);G.rect(p[0]-Math.sin(A),p[1]+Math.cos(A),A,.95,.07,wht)}}
// 路面修補（示意）：挖管回填、補丁、人孔蓋、排水格柵。只在近處的細節層，先畫所以會被標線蓋過
 repairs(c,G){const T_=[[.05,.05,.052],[.072,.07,.066],[.12,.117,.108]],IR=[.085,.08,.075],lite=this.q.lite,q=(x,z,A,l,w,col,k,m)=>G.rect(x,z,A,l,w,col,k),seam=(x,z,A,l,w)=>{if(lite)return;const C=Math.cos(A),S=Math.sin(A);for(const s of[-1,1]){q(x-S*s*w/2,z+C*s*w/2,A,l+.05,.05,WH,11);if(l<9)q(x+C*s*l/2,z+S*s*l/2,A,.05,w,WH,11)}};
  c.roads.forEach((r,ri)=>{if(r.cl<1||r.p.length<2)return;const h0=Math.round(r.p[0][0]*7+r.p[0][1]*13)+ri*97;let ac=0,n=0;const R0=k=>rnd(h0+n*31+k*7),tr=rnd(h0+5)<(r.cl===1?.6:.4)?(rnd(h0+6)-.5)*1.1:null,tw=.55+rnd(h0+8)*.5,tc=T_[rnd(h0+9)*3|0],t0=rnd(h0+10)*60,t1=t0+25+rnd(h0+11)*90;
   for(let i=1;i<r.p.length;i++){const a=r.p[i-1],b=r.p[i],L=Math.hypot(b[0]-a[0],b[1]-a[1]);if(L<.2)continue;const A=Math.atan2(b[1]-a[1],b[0]-a[0]),C=Math.cos(A),S=Math.sin(A),lw=r.L[i]??3,rw=r.R[i]??3,at=(d,o)=>[a[0]+C*d-S*o,a[1]+S*d+C*o];
    // 沿路挖管回填：一條長帶，轉折處略重疊
    if(tr!==null&&ac+L>t0&&ac<t1){const o=tr*Math.min(lw,rw),p=at(L/2,o);q(...p,A,L+.12,tw,tc,7);seam(...p,A,L+9.1,tw)}
    for(let d=(5-ac%5)%5;d<L;d+=5){n++;const u=R0(1),o=-lw+.9+(lw+rw-1.8)*R0(2);if(lw+rw<2.4)continue;
     if(u<.17){const l=1.2+R0(3)*3.4,w=Math.min(lw+rw-1,.9+R0(4)*1.8),p=at(d,o);q(...p,A,l,w,T_[R0(5)*3|0],7);seam(...p,A,l,w)}
     else if(u<.21&&r.cl<4){const p=at(d,(rw-lw)/2),w=lw+rw-.9;q(...p,A+Math.PI/2,w,.7,T_[R0(5)*2|0],7);seam(...p,A+Math.PI/2,w,.7)}
     else if(u<.36){const p=at(d,o),k=.33+.08*(R0(6)>.6);q(...p,A,k*2,k*2,IR,8);const e=G.u.length-8;G.u.splice(e,8,-1,-1,1,-1,1,1,-1,1)}
     else if(u<.42)q(...at(d,o),A,.42,.3,IR,9)
     // 路緣邊的排水格柵
     if(r.cl>1&&n%3===0)q(...at(d,rw-.62),A,.75,.36,IR,9)}
    ac+=L}})}
 deck(c,P,w2,Y,car,K,AS){const inA=(x,z)=>AS.some(R=>inRing(R[0],x,z)&&!R.slice(1).some(h=>inRing(h,x,z)));let ac=9;for(let i=1;i<P.length;i++){const a=P[i-1],b=P[i],L=Math.hypot(b[0]-a[0],b[1]-a[1]);if(L<.3)continue;const A=Math.atan2(b[1]-a[1],b[0]-a[0]),x=(a[0]+b[0])/2,z=(a[1]+b[1])/2,s=Math.sin(A)*w2,k=Math.cos(A)*w2;K.box(x,Y-.5,z,L+.4,.5,w2*2,A,conc);K.poly([[[a[0]-s,a[1]+k],[b[0]-s,b[1]+k],[b[0]+s,b[1]-k],[a[0]+s,a[1]-k]]],Y-.51,conc,9,0,.1,true);for(const e of[1,-1])K.box(x-s*e,Y,z+k*e,L,1.1,.12,A,car?conc:rgb('#8fa3a2'));if(!car){K.box(x,Y+3,z,L+.3,.15,w2*2+.6,A,rgb('#cfd4d2'));K.box(x,Y+2.85,z,L*.8,.05,.2,A,[1,.9,.72],10,1.3)}
   for(let d=0;d<L;d+=2){ac+=2;if(ac<=18)continue;ac=0;const x=a[0]+(b[0]-a[0])*d/L,z=a[1]+(b[1]-a[1])*d/L;if(Math.floor(x/200)!==c.i||Math.floor(z/200)!==c.j||[[0,0],[1,0],[-1,0],[0,1],[0,-1]].some(([u,v])=>inA(x+u,z+v)))continue;K.box(x,0,z,.8,Y-.5,.8,0,conc);const e=[[x-.4,z-.4],[x+.4,z-.4],[x+.4,z+.4],[x-.4,z+.4]];e.forEach((p,i)=>this.walls.add(p,e[(i+1)%4],c.tag))}}}
 // 各模組目前載入量（world.report()）
 report(){const o={};for(const c of this.loaded())for(const C of[c.count,c.count2||{}])for(const k in C){const e=(o[k]??={tris:0,draws:0});e.tris+=C[k].tris;e.draws+=C[k].draws}for(const m of this.mods)if(m.count){let n=0,d=0;for(const c of this.loaded())if(c.tm){n+=m.count(c);d++}o[m.id]={tris:n,draws:d}}for(const k in o)o[k].tris=Math.round(o[k].tris);return o}}
