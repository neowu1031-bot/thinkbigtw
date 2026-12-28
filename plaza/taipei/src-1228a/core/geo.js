// 共用幾何工具
import * as T from 'three';
export const rnd=n=>{let h=Math.imul(n^n>>>16,0x45d9f3b);h=Math.imul(h^h>>>16,0x45d9f3b);return((h^h>>>16)>>>0)/4294967296};
export const C=new T.Color(),rgb=h=>{C.set(h);return[C.r,C.g,C.b]};
export class Geo{constructor(){this.p=[];this.n=[];this.u=[];this.c=[];this.s=[];this.i=[]}
 v(x,y,z,nx,ny,nz,u,v,c,l=9,r=0){this.p.push(x,y,z);this.n.push(nx,ny,nz);this.u.push(u,v);this.c.push(c[0],c[1],c[2]);this.s.push(l,r);return this.p.length/3-1}
 quad(a,b,c,d,n,uv,col,l,r){const i=this.v(...a,...n,uv[0],uv[1],col,l,r);this.v(...b,...n,uv[2],uv[1],col,l,r);this.v(...c,...n,uv[2],uv[3],col,l,r);this.v(...d,...n,uv[0],uv[3],col,l,r);this.i.push(i,i+1,i+2,i,i+2,i+3)}
 // 牆：從 p 到 q，外法線 (uz,-ux)
 wall(p,q,y0,y1,u0,u1,v0,v1,col,l,r){const L=Math.hypot(q[0]-p[0],q[1]-p[1])||1,n=[(q[1]-p[1])/L,0,-(q[0]-p[0])/L];this.quad([q[0],y0,q[1]],[p[0],y0,p[1]],[p[0],y1,p[1]],[q[0],y1,q[1]],n,[u0,v0,u1,v1],col,l,r)}
 poly(rings,y,col,l,r,sc=.12,down){const f=rings.map(k=>k.map(p=>new T.Vector2(p[0],p[1])));let t;try{t=T.ShapeUtils.triangulateShape(f[0],f.slice(1))}catch{return}const b=this.p.length/3,a=f.flat();for(const p of a)this.v(p.x,y,p.y,0,down?-1:1,0,p.x*sc,p.y*sc,col,l,r);for(const[i,j,k]of t){const A=a[i],B=a[j],D=a[k],up=(B.x-A.x)*(D.y-A.y)-(B.y-A.y)*(D.x-A.x)<0;up!==!!down?this.i.push(b+i,b+j,b+k):this.i.push(b+i,b+k,b+j)}}
 box(cx,cy,cz,w,h,d,a,col,l=9,r=0){const c=Math.cos(a),s=Math.sin(a),P=(x,z)=>[cx+x*c-z*s,cz+x*s+z*c],o=[P(-w/2,-d/2),P(w/2,-d/2),P(w/2,d/2),P(-w/2,d/2)];for(let i=0;i<4;i++){const p=o[i],q=o[(i+1)%4];this.wall(p,q,cy,cy+h,0,(i%2?d:w)*.15,0,h*.15,col,l,r)}this.poly([o],cy+h,col,l,r)}
 rect(x,z,a,l,w,col,k=4){const c=Math.cos(a),s=Math.sin(a),i=this.p.length/3;for(const[u,v]of[[-.5,-.5],[.5,-.5],[.5,.5],[-.5,.5]]){const X=u*l,Y=v*w;this.v(x+X*c-Y*s,0,z+X*s+Y*c,0,1,0,u+.5,v+.5,col,k)}this.i.push(i,i+2,i+1,i,i+3,i+2)}
 ribbon(p,L,R,col,kd=2){let b=-1,ac=0;for(let i=0;i<p.length;i++){const a=p[Math.max(0,i-1)],q=p[Math.min(p.length-1,i+1)],l=Math.hypot(q[0]-a[0],q[1]-a[1])||1,nx=-(q[1]-a[1])/l,nz=(q[0]-a[0])/l,l1=L[i]??L,r1=R[i]??R;if(i)ac+=Math.hypot(p[i][0]-p[i-1][0],p[i][1]-p[i-1][1]);const k=this.v(p[i][0]-nx*l1,0,p[i][1]-nz*l1,0,1,0,0,ac,col,kd);this.v(p[i][0]+nx*r1,0,p[i][1]+nz*r1,0,1,0,1,ac,col,kd);if(i)this.i.push(b,b+1,k,b+1,k+1,k);b=k}
  }
 // 索引順序：一樓遠版｜外牆遠版｜共用｜一樓近版｜外牆近版。每一段距離畫的都是連續的一段
 build(){const g=new T.BufferGeometry();if(this.fr||this.nr||this.ns){const L=[this.fs,this.fr,this.i,this.ns,this.nr].map(a=>a||[]);g.userData.lod=L.map(a=>a.length);this.i=[].concat(...L);this.fs=this.fr=this.ns=this.nr=null}g.setAttribute('position',new T.Float32BufferAttribute(this.p,3));g.setAttribute('normal',new T.Float32BufferAttribute(this.n,3));g.setAttribute('uv',new T.Float32BufferAttribute(this.u,2));g.setAttribute('color',new T.Float32BufferAttribute(this.c,3));g.setAttribute('ast',new T.Float32BufferAttribute(this.s,2));g.setIndex(this.p.length/3>65535?new T.Uint32BufferAttribute(this.i,1):new T.Uint16BufferAttribute(this.i,1));g.computeBoundingSphere();return g}}
export const WHITE=[1,1,1];
export const soft=c=>{const l=c[0]*.3+c[1]*.59+c[2]*.11,r=c[0]>c[1]*1.5?.3:.55;return c.map(v=>Math.min(1,.16+(v*r+l*(1-r))*1.02))};
export const dec=(c,r)=>{let x=c.i*200,z=c.j*200;const o=[];for(let i=0;i<r.length;i+=2){x+=r[i]/100;z+=r[i+1]/100;o.push([x,z])}return o};
export const inRing=(r,x,z)=>{let k=false;for(let i=0,j=r.length-1;i<r.length;j=i++)if((r[i][1]>z)!==(r[j][1]>z)&&x<(r[j][0]-r[i][0])*(z-r[i][1])/(r[j][1]-r[i][1])+r[i][0])k=!k;return k};
// 一批共用模型：list＝[x,y,z,角度,縮放(數字或[x,y,z]),顏色]
export const inst=(geo,mat,list,o={})=>{const m=new T.InstancedMesh(geo,mat,list.length),q=new T.Matrix4(),e=new T.Euler(),Q=new T.Quaternion(),s=new T.Vector3(),p=new T.Vector3();list.forEach((a,i)=>{q.compose(p.set(a[0],a[1],a[2]),Q.setFromEuler(e.set(0,-a[3],0)),Array.isArray(a[4])?s.set(...a[4]):s.setScalar(a[4]??1));m.setMatrixAt(i,q);if(a[5])m.setColorAt(i,C.set(a[5]))});m.castShadow=!!o.cast;m.receiveShadow=!!o.recv;m.computeBoundingSphere();if(o.refl)m.layers.enable(1);return m};
// 把 three 內建幾何併進 Geo；tube＝兩點間圓管
let LOW=false;export const setLow=v=>{LOW=v},isLow=()=>LOW;
export function put(g,geo,m,col,l=9,r=0){geo.applyMatrix4(m);const p=geo.attributes.position,n=geo.attributes.normal,b=g.p.length/3;for(let i=0;i<p.count;i++)g.v(p.getX(i),p.getY(i),p.getZ(i),n.getX(i),n.getY(i),n.getZ(i),0,0,col,l,r);const ix=geo.index;for(let i=0;i<(ix?ix.count:p.count);i++)g.i.push(b+(ix?ix.getX(i):i));geo.dispose()}
export function tube(g,a,b,r,col,r2=r,seg=8,l,q){const d=b.clone().sub(a),m=new T.Matrix4().compose(a.clone().add(b).multiplyScalar(.5),new T.Quaternion().setFromUnitVectors(Y,d.clone().normalize()),V(1,1,1));put(g,new T.CylinderGeometry(r2,r,d.length(),LOW?3:seg,1,LOW),m,col,l,q)}
let BS=[14,10];export const setBall=(a,b)=>{BS=[a,b]};
export const ball=(g,p,r,col,s=[1,1,1],l,q)=>put(g,new T.SphereGeometry(r,...BS),new T.Matrix4().compose(p,new T.Quaternion(),V(...s)),col,l,q);
export const V=(x,y,z)=>new T.Vector3(x,y,z);const Y=V(0,1,0);
// 碰撞
export class Walls{constructor(){this.m=new Map();this.n=0}
 // 每塊記住自己寫過哪些格，卸載時只清那幾格
 drop(tag){for(const k of this.t?.get(tag)||[]){const a=this.m.get(k);if(!a)continue;const b=a.filter(e=>e[4]!==tag);b.length?this.m.set(k,b):this.m.delete(k)}this.t?.delete(tag)}
 add(p,q,tag=0,thin=0){const s=16,x0=Math.min(p[0],q[0]),x1=Math.max(p[0],q[0]),z0=Math.min(p[1],q[1]),z1=Math.max(p[1],q[1]),e=[p[0],p[1],q[0],q[1],tag,thin];this.n++;for(let i=Math.floor((x0-1)/s);i<=Math.floor((x1+1)/s);i++)for(let j=Math.floor((z0-1)/s);j<=Math.floor((z1+1)/s);j++){const k=i*99991+j;(this.m.get(k)||this.m.set(k,[]).get(k)).push(e);if(tag){this.t??=new Map();(this.t.get(tag)||this.t.set(tag,new Set()).get(tag)).add(k)}}}
 // 把圓推出牆外；回傳推出向量
 push(x,z,r){let hx=0,hz=0;for(let it=0;it<3;it++){let hit=false;for(const e of this.m.get(Math.floor(x/16)*99991+Math.floor(z/16))||[]){const dx=e[2]-e[0],dz=e[3]-e[1],l=dx*dx+dz*dz,t=l?Math.max(0,Math.min(1,((x-e[0])*dx+(z-e[1])*dz)/l)):0,ex=x-e[0]-t*dx,ez=z-e[1]-t*dz,d=Math.hypot(ex,ez);if(d<r&&d>1e-5){const k=(r-d)/d;x+=ex*k;z+=ez*k;hx+=ex*k;hz+=ez*k;hit=true}}if(!hit)break}return[x,z,hx,hz]}
 // solid：不算細柱（鏡頭用，騎樓柱子不會把鏡頭推近）
 cross(ax,az,bx,bz,solid){const n=Math.ceil(Math.hypot(bx-ax,bz-az)/8)+1,S=new Set();for(let i=0;i<=n;i++)for(const e of this.m.get(Math.floor((ax+(bx-ax)*i/n)/16)*99991+Math.floor((az+(bz-az)*i/n)/16))||[])if(!solid||!e[5])S.add(e);let best=1;for(const[a,b,c,d]of S){const rx=bx-ax,rz=bz-az,sx=c-a,sz=d-b,q=rx*sz-rz*sx;if(Math.abs(q)<1e-9)continue;const t=((a-ax)*sz-(b-az)*sx)/q,u=((a-ax)*rz-(b-az)*rx)/q;if(t>=0&&t<best&&u>=0&&u<=1)best=t}return best}}
