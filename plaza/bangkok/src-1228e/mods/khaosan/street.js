import * as T from 'three'
import {Geo,rgb} from '../../core/geo.js'
import {M} from '../../core/materials.js'
import {fx} from '../../core/fx.js'
import {colors,ink,cream,offset} from './batch.js'
import {lane,drain,clear} from './route.js'

function paving(){
 return fx(new T.MeshStandardMaterial({vertexColors:true,roughness:.84}),{
   key:'marketGranite',vPars:'in vec2 graniteUV;varying vec2 granite;',vMain:'granite=graniteUV;',
   fPars:'varying vec2 granite;',
   fMap:`vec2 tile=granite/.4, cell=floor(tile), f=abs(fract(tile)-.5);
     float edge=.5-max(f.x,f.y),size=fwidth(tile.x)+fwidth(tile.y);
     float nearTile=1.-smoothstep(.06,.45,size);
     float joint=1.-smoothstep(.006,.012+size*.5,edge);
     float fleck=vn(granite*73.);
     float stain=vn(granite*1.7+vn(granite*5.)*.38);
     float gum=step(.972,h21(cell))*smoothstep(.09,.04,length(fract(tile)-.32));
     float tracks=1.-smoothstep(.08,.3,abs(abs(granite.x)-1.42));
     float wetness=smoothstep(.55,.76,stain)*.24;
     diffuseColor.rgb*=1.+.14*(h21(cell)-.5)+.32*(fleck-.5)*nearTile
       -.46*joint*nearTile-.42*gum*nearTile-wetness-.16*tracks*vn(granite*vec2(6.,.28))-.32*uWet;
     if(abs(abs(granite.x)-3.5)<.15){
       float slot=step(.45,fract(granite.y*14.))*step(.025,.15-abs(abs(granite.x)-3.5));
       diffuseColor.rgb=vec3(.36,.39,.4)*(1.-.85*slot*nearTile);
     }`,
   fRough:'roughnessFactor=mix(.83,.18,uWet);',
   fEnd:`if(uReflOn>.5&&uWet>.3){
     vec4 rp=uReflM*vec4(vFxW.x,0.,vFxW.z,1.);
     vec3 rc=textureLod(uRefl,rp.xy/rp.w,1.7).rgb;
     outgoingLight=mix(outgoingLight,rc,.46*uWet);
   }`
 })
}
export function street(scene,{box,disc,faces},road,plan,W,phone){
 const floor=new Geo()
 const alleys=new Geo()
 for(const {p} of road.idx.gates){
   const x=(p[0]+p[2])/2,z=(p[1]+p[3])/2
   const angle=Math.atan2(p[2]-p[0],p[1]-p[3])
   const a=[x-4*Math.cos(angle),z-4*Math.sin(angle)]
   alleys.ribbon([a,[x,z]],2.6,2.6,rgb('#919395'),2)
 }
 for(const path of [road.walk,road.cross]){
   const ends=path.map(p=>p.slice())
   for(const [i,j] of [[0,1],[ends.length-1,ends.length-2]]){
     const a=ends[i],b=ends[j],l=Math.hypot(a[0]-b[0],a[1]-b[1])
     ends[i]=a.map((x,k)=>x+(x-b[k])*3/l)
   }
   if(path===road.cross){
     floor.ribbon(ends,5.4,5.4,rgb('#74797b'),2)
     continue
   }
   for(const [left,right,tint] of [[-8,-lane,'#a4a6a7'],[-lane,lane,'#484c50'],[lane,8,'#989b9e']]){
     const start=floor.u.length
     floor.ribbon(ends,-left,right,rgb(tint),2)
     for(let i=start;i<floor.u.length;i+=2)floor.u[i]=floor.u[i]?right:left
   }
 }
 const base=scene.children.find(m=>m.renderOrder===10&&m.material===M.ground)
 const under=new Geo()
 // Cut the engine's continuous ground around the finished paving as well.
 const [x0,z0,x1,z1]=road.idx.box
 const X=[x0-5000,x0],Z=[z0-5000,z0]
 for(let x=x0+24;x<x1;x+=24)X.push(x)
 for(let z=z0+24;z<z1;z+=24)Z.push(z)
 X.push(x1,x1+5000)
 Z.push(z1,z1+5000)
 for(let i=1;i<X.length;i++)for(let j=1;j<Z.length;j++){
   const a=X[i-1],b=X[i],c=Z[j-1],d=Z[j]
   under.quad([a,0,d],[b,0,d],[b,0,c],[a,0,c],[0,1,0],
     [(a-X[0])/(X.at(-1)-X[0]),(Z.at(-1)-d)/(Z.at(-1)-Z[0]),
      (b-X[0])/(X.at(-1)-X[0]),(Z.at(-1)-c)/(Z.at(-1)-Z[0])],rgb('#9b9489'),0)
 }
 const [paved,background]=cutGround(floor,alleys,under)
 if(base){
   base.geometry.dispose()
   base.geometry=background.build()
 }
 const mesh=new T.Mesh(paved.build(),paving())
 mesh.geometry.setAttribute('graniteUV',mesh.geometry.attributes.uv)
 mesh.position.y=.012
 mesh.receiveShadow=true
 scene.add(mesh)
 for(const {p} of plan.posts){
   disc(p,0,.36,0,.1,.7,.1,0xadb6b8,'steel')
   disc(p,0,.62,0,.104,.07,.104,0xffffff,'reflector')
   const a=offset(p,-.05,0),b=offset(p,.05,0)
   W.add([a.x,a.z],[b.x,b.z],'post')
 }
 const lamps=[]
 for(let s=road.start+9,i=0;s<386;s+=25,i++){
   const side=i%2?1:-1
   if(!clear(s,side,1))continue
   const p=road.at(s,side*3.24),green=0x174835
   disc(p,0,2.97,0,.13,5.9,.13,green,'pole')
   disc(p,0,.46,0,.32,.9,.32,green,'pole')
   for(const y of [.9,1.05,5.45,5.83])disc(p,0,y,0,.24,.09,.24,green,'pole')
   for(let j=0;j<7;j++){
     const t=(j+.5)*Math.PI/7
     box(p,0,5.83+.47*Math.sin(t),-side*.53*(1-Math.cos(t)),.08,.08,.27,green,'fixed',side*Math.atan2(.47*Math.cos(t),.53*Math.sin(t)))
   }
   box(p,0,5.76,-side*1.06,.08,.32,.08,green)
   disc(p,0,5.53,-side*1.06,.44,.29,.44,green,'bell')
   disc(p,0,5.34,-side*1.06,.32,.13,.32,cream,'lightLamp')
   const q=offset(p,0,-side*1.06)
   lamps.push([q.x,5.34,q.z])
 }
 for(const side of [-1,1]){
   let prev
   for(let s=road.start+5;s<391;s+=24){
     if(!clear(s,side,.6)||plan.junctions.some(j=>Math.abs(j-s)<5))continue
     const p=road.at(s,side*5.55)
     disc(p,0,3.83,0,.21,7.6,.21,0xb5b7b6,'pole')
     box(p,0,2.45,-side*.16,.39,.55,.25,0x747a7c)
     box(p,0,2.53,-side*.3,.22,.2,.04,0xb9c5cb)
     if(prev)for(let j=0;j<(phone?2:5);j++){
       let last
       for(let k=0;k<=12;k++){
         const t=k/12,q=road.at(prev+(s-prev)*t,side*(5.55+j*.085))
         const y=7.4-j*.14-4*t*(1-t)*(.93+j*.09)
         const a=faces.p.length/3
         for(const h of [-.027,.027])faces.v(q.x,y+h,q.z,0,1,0,0,0,rgb('#201e20'))
         if(last!==undefined)faces.i.push(last,last+1,a,a,last+1,a+1)
         last=a
       }
     }
     prev=s
   }
 }
 for(const s of [127,209,302]){
   const p=road.at(s)
   for(let j=-6;j<6;j++){
     const a=offset(p,0,j*.85),b=offset(p,0,(j+1)*.85)
     const y=5.5+.025*j*j,v=5.5+.025*(j+1)**2
     const q=offset(p,0,(j+.5)*.85)
     const c=rgb('#'+colors[(j+6)%6].toString(16))
     const h=faces.p.length/3
     for(const [o,t] of [[a,y],[b,v],[q,(y+v)/2-.62]])faces.v(o.x,t,o.z,1,0,0,0,0,c)
     faces.i.push(h,h+1,h+2)
     box(p,0,(y+v)/2,(j+.5)*.85,.025,.025,.9,ink,'fixed',Math.atan((y-v)/.85))
   }
 }
 return lamps
}


// Keep the main street first, then the cross street and the alley approaches.
// Interpolate the original paving coordinates along every newly cut edge.
export function cutGround(...sources){
 const paved=new Geo(),background=new Geo(),covered=[]
 const area=([a,b,c])=>(b.x-a.x)*(c.z-a.z)-(c.x-a.x)*(b.z-a.z)
 const edge=(a,b,p)=>(b.x-a.x)*(p.z-a.z)-(b.z-a.z)*(p.x-a.x)
 const bounds=poly=>['x','z'].map(k=>[Math.min(...poly.map(p=>p[k])),Math.max(...poly.map(p=>p[k]))])
 function subtract(poly,triangle){
   const outside=[]
   for(let i=0;i<3&&poly.length>=3;i++){
     const a=triangle[i],b=triangle[(i+1)%3],inside=[],rest=[]
     for(let j=0;j<poly.length;j++){
       const p=poly[j],q=poly[(j+1)%poly.length]
       const d=edge(a,b,p),e=edge(a,b,q)
       if(d>=-1e-9)inside.push(p)
       if(d<=1e-9)rest.push(p)
       if(d*e<0&&Math.min(Math.abs(d),Math.abs(e))>1e-9){
         const t=d/(d-e),point={}
         for(const key of ['x','z','u','v'])point[key]=p[key]+t*(q[key]-p[key])
         inside.push(point)
         rest.push(point)
       }
     }
     if(rest.length>=3)outside.push(rest)
     poly=inside
   }
   return outside
 }
 for(const source of sources){
   const result=source===sources[2]?background:paved
   for(let i=0;i<source.i.length;i+=3){
     const ids=source.i.slice(i,i+3)
     const tri=ids.map(n=>({x:source.p[3*n],z:source.p[3*n+2],u:source.u[2*n],v:source.u[2*n+1]}))
     if(Math.abs(area(tri))<1e-8)continue
     if(area(tri)<0)tri.reverse()
     const box=bounds(tri)
     let pieces=[tri]
     for(const prev of covered){
       if(box.some(([lo,hi],d)=>lo>=prev.box[d][1]||hi<=prev.box[d][0]))continue
       pieces=pieces.flatMap(poly=>subtract(poly,prev.tri))
     }
     if(result===paved)covered.push({box,tri})
     const color=source.c.slice(ids[0]*3,ids[0]*3+3)
     for(const poly of pieces){
       const base=result.p.length/3
       for(const p of poly)result.v(p.x,0,p.z,0,1,0,p.u,p.v,color,result===paved?2:0)
       for(let j=2;j<poly.length;j++){
         if(area([poly[0],poly[j-1],poly[j]])>1e-8)result.i.push(base,base+j,base+j-1)
       }
     }
   }
 }
 return [paved,background]
}
