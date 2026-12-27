import * as T from 'three'
import {Geo,rgb} from '../../core/geo.js'
import {M} from '../../core/materials.js'
import {colors,ink,cream,offset} from './batch.js'
export function street(scene,{box,faces},road,phone){
 const floor=new Geo()
 const paths=[road.walk,road.cross]
 for(const {p} of road.idx.gates){
   const x=(p[0]+p[2])/2,z=(p[1]+p[3])/2
   const angle=Math.atan2(p[2]-p[0],p[1]-p[3])
   const a=[x-4*Math.cos(angle),z-4*Math.sin(angle)]
   floor.ribbon([a,[x,z]],2.6,2.6,rgb('#ada49a'),2)
 }
 for(const path of paths){
   const ends=path.map(p=>p.slice())
   for(const [i,j] of [[0,1],[ends.length-1,ends.length-2]]){
     const a=ends[i],b=ends[j],l=Math.hypot(a[0]-b[0],a[1]-b[1])
     ends[i]=a.map((x,k)=>x+(x-b[k])*3/l)
   }
   floor.ribbon(ends,5.4,5.4,rgb('#77726c'),2)
   for(const k of [-1,1]){
     const strip=path.map(([x,z],i)=>{
       const a=path[Math.max(0,i-1)],b=path[Math.min(i+1,path.length-1)]
       const t=Math.atan2(b[1]-a[1],b[0]-a[0])
       return [x-4.48*k*Math.sin(t),z+4.48*k*Math.cos(t)]
     })
     floor.ribbon(strip,.94,.94,rgb('#b2a89a'),4)
   }
 }
 const mesh=new T.Mesh(floor.build(),M.ground)
 mesh.position.y=.012
 scene.add(mesh)
 for(let s=road.start+3;s<387;s+=12){
   const p=road.at(s)
   const i=Math.floor(s/12)
   for(const k of [-1,1]){
     box(p,0,3.7,k*5.25,.15,7.4,.15,0x77716a)
     box(p,0,6.8,k*5.25,.11,.11,1.3,ink)
     box(p,0,5.2,k*4.52,.36,.16,.55,cream,'lightShop')
     for(let j=0;j<6;j++){
       const x=(j-2.5)*2
       for(let a=0;a<(phone?1:4);a++){
         const z=k*(5.1+a*.14)
         const y=6.4+a*.22+.017*x*x
         const wire=offset(p,x,z)
         const roll=Math.atan(.034*x)
         const ends=[-1.06,1.06].map(d=>offset(wire,d,0))
         const base=faces.p.length/3
         for(const [j0,v] of ends.entries()){
           const height=y+(j0?1:-1)*Math.sin(roll)
           for(const k0 of [-1,1])faces.v(v.x,height+k0*.024,v.z,0,1,0,0,0,rgb('#2a2727'))
         }
         faces.i.push(base,base+1,base+2,base+1,base+3,base+2)
       }
     }
   }
   for(let j=-6;j<6;j++){
     const a=offset(p,0,j*.85),b=offset(p,0,(j+1)*.85)
     const y=5.5+.025*j*j,v=5.5+.025*(j+1)**2
     const q=offset(p,0,(j+.5)*.85)
     const c=rgb('#'+colors[(j+6+i)%6].toString(16))
     const h=faces.p.length/3
     for(const [o,t] of [[a,y],[b,v],[q,(y+v)/2-.62]])faces.v(o.x,t,o.z,1,0,0,0,0,c)
     faces.i.push(h,h+1,h+2,h,h+2,h+1)
     box(p,0,(y+v)/2,(j+.5)*.85,.025,.025,.9,ink,'fixed',Math.atan((y-v)/.85))
     if(j%2===0)box(p,0,y-.06,j*.85,.08,.1,.08,cream,'lightShop')
   }
 }
}
