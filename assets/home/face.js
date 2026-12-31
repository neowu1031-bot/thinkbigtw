import * as T from '/assets/home/vendor/three.module.js';
const f='logo',F=await(await fetch(`/assets/home/fonts/${f}.json`)).json();
const area=p=>T.ShapeUtils.area(p),inside=(q,P)=>{let r=false;for(let i=0,j=P.length-1;i<P.length;j=i++){const a=P[i],b=P[j];if((a.y>q.y)!==(b.y>q.y)&&q.x<(b.x-a.x)*(q.y-a.y)/(b.y-a.y)+a.x)r=!r}return r};
export const glyph=c=>{const L=F[c].c.map(k=>{const p=new T.Path();for(const e of k)e[0]==='M'?p.moveTo(e[1],e[2]):e[0]==='L'?p.lineTo(e[1],e[2]):e[0]==='Q'?p.quadraticCurveTo(...e.slice(1)):p.bezierCurveTo(...e.slice(1));let q=p.getPoints(10);q=q.filter((v,i)=>i===0||v.distanceTo(q[i-1])>1e-4);if(q[0].distanceTo(q.at(-1))<1e-4)q.pop();return{q,a:Math.abs(area(q))}}).sort((a,b)=>b.a-a.a),S=[];
 for(const k of L){const o=S.find(s=>inside(k.q[0],s.q));if(o)o.s.holes.push(new T.Path(k.q));else S.push({q:k.q,s:new T.Shape(k.q)})}
 const g=new T.ExtrudeGeometry(S.map(s=>s.s),{depth:.10,bevelEnabled:true,bevelThickness:.020,bevelSize:.014,bevelOffset:-.002,bevelSegments:4});g.translate(0,0,-.05);return g};
const TR=f==='logo'?.06:.085;let tot=0;export const spread=line=>{let x=0;const c=[...line].map(k=>{const w=F[k].w*(k===' '?1.1:1)+TR,m=x+w/2;x+=w;return m});tot=x;return c.map(v=>v*line.length/x)};export const fit=()=>22/tot;
