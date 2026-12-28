 
 
import {inRing} from '../core/geo.js';import LOOK from '../../cities-1229a/blocks-chitlom.js';
const cen=r=>r.reduce((a,p)=>[a[0]+p[0]/r.length,a[1]+p[1]/r.length],[0,0]),area=r=>Math.abs(r.reduce((a,p,i)=>{const q=r[(i+1)%r.length];return a+p[0]*q[1]-q[0]*p[1]},0)/2);
const dist=(P,x,z)=>{let o=1e9;for(let i=1;i<P.length;i++){const a=P[i-1],b=P[i],l=(b[0]-a[0])**2+(b[1]-a[1])**2||1,u=Math.max(0,Math.min(1,((x-a[0])*(b[0]-a[0])+(z-a[1])*(b[1]-a[1]))/l));o=Math.min(o,Math.hypot(x-a[0]-u*(b[0]-a[0]),z-a[1]-u*(b[1]-a[1])))}return o};
export async function load({kit,origin,q}){const[m,D]=await Promise.all([import(`./${kit.mod}.js`),fetch(kit.blocks).then(r=>r.json())]),low=!!(q.phone||q.lite),[x0,x1]=kit.range,k=Math.PI/180*6378137,O=m.ORIGIN,dx=(O.lon-origin.lon)*k*Math.cos(origin.lat*Math.PI/180),dz=-(O.lat-origin.lat)*k,mv=L=>L.map(([x,z])=>[x+dx,z+dz]);
  
 const R=D.b.filter(b=>!(low&&b.a<120&&!LOOK[b.id]?.mini)).map(b=>{const r=mv(b.ring),x=r.map(p=>p[0]),z=r.map(p=>p[1]);return{r,x0:Math.min(...x),x1:Math.max(...x),z0:Math.min(...z),z1:Math.max(...z)}});
 const covers=o=>{const c=cen(o);return R.some(b=>c[0]>=b.x0-1&&c[0]<=b.x1+1&&c[1]>=b.z0-1&&c[1]<=b.z1+1&&(inRing(b.r,...c)||area(o)<area(b.r)*1.2&&o.filter(p=>inRing(b.r,...p)).length>o.length*.6))};
 const line=mv(m.RAIL.line),inside=(x,z)=>x>x0&&x<x1&&dist(line,x,z)<20;
  
 const outer=idx=>{const rail=[];for(const f of idx.rail||[]){let run=[];const end=()=>{if(run.length>3)rail.push([f[0],...run]);run=[]};let px,pz;for(let i=1;i<f.length;i+=2){const x=f[i],z=f[i+1],n=px===undefined?1:Math.max(1,Math.ceil(Math.hypot(x-px,z-pz)/6));for(let k=1;k<=n;k++){const X=px===undefined?x:px+(x-px)*k/n,Z=pz===undefined?z:pz+(z-pz)*k/n;if(inside(X,Z))end();else if(k===n||!run.length)run.push(X,Z)}px=x;pz=z}end()}
  return{...idx,rail,plat:[],sky:(idx.sky||[]).filter(f=>{const n=(f.length-3)/2,i=3+2*(n>>1);return!(f[i]>x0&&f[i]<x1&&Math.abs(f[i+1])<160)})}};
  
 const build=async({scene,world})=>{const o=await m.make({origin,phone:q.phone,lite:q.lite,furn:true,crowd:false,from:x0,to:x1,small:true});scene.add(o.g);const P=o.rail,sp=m.RAIL.span,[su,se]=o.station,hit=[],add=(u,r)=>{const p=P.at(u);hit.push([p[0],p[1],r])};let a=su,z=su;while(a>0&&P.at(a)[0]>x0+dx)a-=2;while(z<P.len&&P.at(z)[0]<x1+dx)z+=2;
  for(let u=a;u<z-1;u+=sp)for(let v=u+sp/2;v<Math.min(z,u+sp);v+=sp)if(!(v>su-4&&v<se+4))add(v,1.15);for(let u=su+17.5;u<se;u+=35)add(u,1.4);
   
  for(const[x,y,r]of hit)for(let i=0;i<6;i++){const t=i/6*6.28319,u=(i+1)/6*6.28319;world.W.add([x+Math.cos(t)*r,y+Math.sin(t)*r],[x+Math.cos(u)*r,y+Math.sin(u)*r],0,1)}
  o.piers=hit;
   
  const FN=await fetch(kit.furn||`data/furn-${kit.mod}.json`).then(r=>r.json()).catch(()=>null),L=[];if(FN){const S=(k,hl,hw,sh=0,al=0)=>{for(const[x,z,a=0]of FN[k]||[]){const n=[Math.cos(a),Math.sin(a)],r=[n[1],-n[0]];L.push([x+dx+n[0]*sh+r[0]*al,z+dz+n[1]*sh+r[1]*al,Math.atan2(r[1],r[0]),hl,hw,k])}};
   S('trees',.22,.22);S('street',.22,.22);S('lamps',.2,.2);S('boxes',1.35,.5);S('cabs',.62,.33);S('poles',.22,.22);S('wire',.22,.22);S('carts',1.05,.5,0,.9);S('row',1.05,.55,.35,1);S('fences',2,.06,0,2);S('bus',.1,.1,.2,2.3);for(const[x,z,a=0]of FN.hedge||[])L.push([x+dx,z+dz,a,3,.75,'hedge']);
    if(m.CORNER){const K=m.CORNER,c=(p,r,k)=>L.push([p[0]+dx,p[1]+dz,0,r,r,k]);K.masts.forEach(p=>c(p,.3,'mast'));K.beds.forEach(p=>c(p,.95,'bed'));K.trees.forEach(p=>c(p,.25,'trees'));if(K.signal)c(K.signal,.2,'mast')}
   for(const[x,z,X,Z]of m.STAIRS||[])L.push([(x+X)/2+dx,(z+Z)/2+dz,Math.atan2(Z-z,X-x),Math.hypot(X-x,Z-z)/2,1.15,'stairs']);
   for(const[x,z,a,l,w]of L){const C=Math.cos(a),D=Math.sin(a),q=[[-l,-w],[l,-w],[l,w],[-l,w]].map(([u,v])=>[x+u*C-v*D,z+u*D+v*C]);for(let i=0;i<4;i++)world.W.add(q[i],q[(i+1)%4],0,1)}}
  if(m.id==='chitlom'&&!dx&&!dz){
    const {createWalk,bindCamera}=await import('./skywalk.js')
    world.skywalk=createWalk(o.supports)
    bindCamera(world.skywalk,o.g)
    for(const [r] of world.skywalk.flights){
      for(const side of [-1,1])world.W.add(r.point(0,side*1.15),r.point(r.length,side*1.15),0,1)
      world.W.add(r.point(r.length,-1.15),r.point(r.length,1.15),0,1)
    }
  }
  world.decks=m.WALK?.map(w=>mv(w.line)); o.solids=world.solids=L;world.crew=o.crew; return o};
 const roofs=D.b.flatMap(b=>{
  const L=LOOK[b.id]||{};
  if(L.skip)return [];
  return m.recipe(b,L).map(({ring,y1})=>[mv(ring),y1]);
 });
 return{roofs,covers,outer,build,y:m.RAIL.y,hall:m.STATION.cy}}
