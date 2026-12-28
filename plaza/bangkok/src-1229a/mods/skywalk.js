// Deck and stair lines simplified from OpenStreetMap data (ODbL).
import {Ray,Vector3} from 'three'

// Each flight starts at the pavement. The shallow upper flight clears the traffic below.
export const stairs = [
  [[-153,-5.1,0],[-166,-7.4,5.5],[-178,-8,6.6]],
  [[42,33.6,0],[59,36.5,5.5],[61,13.94,6.6]]
]
export const decks = [
  [[-207,-32.77],[-180,-28],[-155,-23.37]],
  [[-180,-28],[-181,-16],[-178,-8]],
  [[2,3.3],[24,7],[40,11],[50,12],[67,15],[98,21]]
]

const clamp = (x,a,b)=>Math.max(a,Math.min(b,x))
function segment(a,b,width,flight,index){
  const length=Math.hypot(b[0]-a[0],b[1]-a[1])
  const dx=(b[0]-a[0])/length,dz=(b[1]-a[1])/length
  let start=0,end=length
  const point=(s,t=0)=>[a[0]+s*dx-t*dz,a[1]+s*dz+t*dx]
  const project=(x,z)=>{
    const s=(x-a[0])*dx+(z-a[1])*dz,t=(z-a[1])*dx-(x-a[0])*dz
    const u=clamp(s,0,length)
    return {s,t,u,d:Math.hypot(s-u,t),y:flight?a[2]+(b[2]-a[2])*clamp((u-start)/(end-start),0,1):6.6}
  }
  const landing=(a,b)=>{start=a;end=b}
  return {a,b,width,flight,index,length,point,project,dx,dz,landing,get start(){return start},get end(){return end}}
}
export function createWalk(piers=[]){
  const routes=decks.map((p,i)=>p.slice(1).map((b,j)=>segment(p[j],b,i===1?1.25:1.83,false,j)))
  const flights=stairs.map(p=>p.slice(1).map((b,j)=>segment(p[j],b,.83,true,j)))
  for(const [a,b] of flights){
    if(Math.abs(a.dx*b.dz-a.dz*b.dx)>.6){
      a.landing(0,a.length-1.15)
      b.landing(1.15,b.length)
    }
  }
  for(const route of routes)route.at(-1).last=true
  const all=[...flights.flat(),...routes.flat()]
  const columns=[]
  for(const {frame:f,w,t} of piers){
    const [x,z]=f.o, [dx,dz]=f.r
    const local=(a,b)=>[(a-x)*dx+(b-z)*dz,(b-z)*dx-(a-x)*dz]
    const point=(u,v)=>[x+u*dx-v*dz,z+u*dz+v*dx]
    for(const route of routes){
      const r=route.reduce((a,b)=>a.project(x,z).d<b.project(x,z).d?a:b)
      const p=r.project(x,z)
      const c=Math.abs(dx*r.dx+dz*r.dz),s=Math.abs(dx*r.dz-dz*r.dx)
      const half=(w*c+t*s)/2, depth=(t*c+w*s)/2
      if(p.d>half+r.width||p.s < -depth&&r.index===0||p.s>r.length+depth&&r.last)continue
      const side=p.t>0?-1:1
      columns.push({route,local,point,w,t,side,clear:r.width+Math.abs(p.t)-half})
    }
  }
  // Sweep in the pier frame. At a head-on contact use the wider passage.
  function slide(x,z,a,b){
    for(const col of columns){
      const [u,v]=col.local(x,z),[h,k]=col.local(a,b)
      const W=col.w/2+.3,T=col.t/2+.3
      if(Math.abs(u)>=W&&Math.abs(h)>=W&&u*h>0)continue
      if(Math.abs(v)>=T&&Math.abs(k)>=T&&v*k>0)continue
      const du=h-u,dv=k-v
      const enter=(q,d,r)=>d?(Math.sign(-d)*r-q)/d:-Infinity
      const exit=(q,d,r)=>d?(Math.sign(d)*r-q)/d:Infinity
      const front=enter(u,du,W),side=enter(v,dv,T)
      const hit=Math.max(0,front,side)
      if(hit>=Math.min(1,exit(u,du,W),exit(v,dv,T)))continue
      if(front>=side){
        const sign=Math.abs(v)>.4?Math.sign(v):col.side
        const offset=sign*Math.hypot(du,dv)*(1-hit)
        ;[a,b]=col.point(Math.sign(u)*W,v+dv*hit+offset)
      }else{
        ;[a,b]=col.point(h,Math.sign(v)*T)
      }
    }
    return [a,b]
  }
  function pedestrian(route,x,z){
    for(const col of columns){
      if(col.route!==route)continue
      const [u,v]=col.local(x,z)
      const blend=clamp((col.w/2+2.4-Math.abs(u))/2,0,1)
      if(blend)return col.point(u,v+blend*(col.side*(col.t/2+.38)-v))
    }
    return [x,z]
  }
  function surface(x,z){
    let hit=null
    for(const r of all){
      const p=r.project(x,z)
      if(p.d>r.width || !r.flight&&(p.s<0&&r.index===0||p.s>r.length&&r.last))continue
      if(!hit||p.d<hit.d)hit={...p,r}
    }
    return hit
  }
  function access(pl){
    if(pl.pin)return null
    for(const pair of flights){
      const r=pl.bridge?pair[1]:pair[0]
      const p=r.project(pl.x,pl.z)
      if(pl.bridge&&pl.bridge.r.flight&&pair.includes(pl.bridge.r))return pair
      if(Math.hypot(p.t,p.s-(pl.bridge?r.length:0))<2.1)return pair
    }
    return null
  }
  function place(pl,x,z,hit){
    pl.x=x
    pl.z=z
    pl.bridge=hit
    pl.height=hit?.y||0
  }
  function transfer(pl){
    const pair=access(pl)
    if(!pair)return false
    const r=pl.bridge?pair[0]:pair[1]
    const [x,z]=r.point(pl.bridge?-.55:r.length)
    place(pl,x,z,pl.bridge?null:surface(x,z))
    pl.v=0
    return true
  }
  function move(pl,x,z,walking){
    if(!walking)return false
    if(!pl.bridge){
      for(const [r] of flights){
        const p=r.project(x,z)
        if(p.s>=0&&p.s<.45&&Math.abs(p.t)<=r.width&&r.project(pl.x,pl.z).s<.01){
          place(pl,x,z,{...p,r})
          return true
        }
      }
      return false
    }
    if(columns.length)[x,z]=slide(pl.x,pl.z,x,z)
    const old=pl.bridge.r,p=old.project(x,z)
    if(old.flight&&!old.index&&p.s<0){
      place(pl,x,z,null)
      return true
    }
    const hit=surface(x,z)
    if(hit&&Math.abs(hit.y-pl.height)>.2)return true
    if(hit){place(pl,x,z,hit);return true}
    const [a,b]=old.point(p.u,clamp(p.t,-old.width,old.width))
    const next=surface(a,b)
    if(next&&Math.abs(next.y-pl.height)<.2)place(pl,a,b,next)
    return true
  }
  // A spur starts on another deck, so that point is a junction and not an end.
  const junction=(x,z)=>routes.some(route=>route.slice(1).some(r=>r.a[0]===x&&r.a[1]===z))
  const atEnd=pl=>routes.some(route=>[route[0].a,route.at(-1).b].some(([x,z])=>
    !junction(x,z)&&Math.hypot(x-pl.x,z-pl.z)<.65&&!access(pl)))
  function cameraDistance(pl,c,s){
    // Keep the eye inside the clear strip between the roof supports.
    const {r}=pl.bridge
    const {t}=r.project(pl.x,pl.z)
    const side=c*r.dz-s*r.dx
    const clearance=r.flight ? .96 : r.width
    const limit=side>0?(clearance-t)/side:side<0?(-clearance-t)/side:Infinity
    const forward=c*r.dx+s*r.dz
    const along=r.project(pl.x,pl.z).s
    const edge=forward>0?along/forward:forward<0?(along-r.length)/forward:Infinity
    return clamp(Math.min(limit,edge+.2),0,1.6)
  }
  return {columns,pedestrian,routes,flights,move,transfer,access,surface,atEnd,cameraDistance}
}

// The same endpoints drive the mesh, collision, and map.
export function drawStairs(walk,bin,F,low){
  for(const pair of walk.flights){
    for(const r of pair){
      const f=new F(bin(r.a[0]),r.a,[r.dx,r.dz],[-r.dz,r.dx])
      const rise=r.b[2]-r.a[2],n=Math.ceil(rise/.17),step=(r.end-r.start)/n
      const h=1.15,y=r.a[2]
      if(!r.index)for(const x of [r.length*.5,r.length-.5]){
        f.box(x-.16,0,-.18,x+.16,r.project(...r.point(x)).y,.18,[.43,.45,.43],3,.4,'FKLR')
      }
      const other=pair[1-r.index]
      const bend=r.dx*other.dz-r.dz*other.dx
      const joined=Math.abs(bend)>.6
      for(let i=0;i<n;i++){
        const x=r.start+i*step,top=y+rise*(i+1)/n
        f.box(x,top-rise/n-.18,-h,x+step,top,h,[.5,.49,.46],3,.7,'TLFRKB')
        f.box(x,top,-h,x+.055,top+.009,h,[.16,.17,.16],3,.4,'T')
      }
      if(r.index&&joined)f.box(-h,y-.2,-h,r.start,y,h,[.5,.49,.46],3,.7,'TLFRKB')
      if(!r.index&&joined)f.box(r.end,y+rise-.2,-h,r.length,y+rise,h,[.5,.49,.46],3,.7,'TLFRKB')
      for(const side of [-1,1]){
        const z=side*h
        const base=r.a[2]-.2,top=r.b[2]-.2
        const beam=(x,y)=>f.P(x,y,z)
        f.b.q(beam(0,base),beam(r.length,top),beam(r.length,top-.22),beam(0,base-.22),
          f.n,[0,0,1,1],[.39,.42,.41],3,.4)
        const inner=joined&&side===(r.index?-1:1)*Math.sign(bend)
        const start=inner&&r.index?h:0,end=inner&&!r.index?r.length-h:r.length
        for(let i=0;i<=n;i+=low?5:3){
          const x=r.start+i*step,base=y+rise*i/n
          if(x<start||x>end)continue
          f.box(x-.035,base,z-.035,x+.035,base+1,z+.035,[.4,.45,.45],6,0,'FLRK')
        }
        const a=f.P(start,r.project(...r.point(start)).y+1,z),b=f.P(end,r.project(...r.point(end)).y+1,z)
        const rail=new F(f.b,[a[0],a[2]],f.r,[-r.dz,r.dx])
        for(const t of [0,.08]){
          const p=rail.P(0,a[1]-t,-.04),q=rail.P(end-start,b[1]-t,-.04)
          const u=rail.P(end-start,b[1]-t,.04),v=rail.P(0,a[1]-t,.04)
          f.b.q(p,q,u,v,[0,1,0],[0,0,1,1],[.36,.42,.42],6,0)
          f.b.q(p,q,rail.P(end-start,b[1]-t-.08,-.04),rail.P(0,a[1]-t-.08,-.04),f.n,[0,0,1,1],[.36,.42,.42],6,0)
        }
      }
    }
  }
}


// Index only nearby roof and column faces once, when the station is built.
export function bindCamera(walk,group){
  const cells=new Map(),key=(x,z)=>Math.floor(x/4)+','+Math.floor(z/4)
  const paths=[...walk.routes.flat(),...walk.flights.flat()]
  group.traverse(mesh=>{
    const g=mesh.geometry
    if(!g?.index||mesh.isInstancedMesh)return
    const pos=g.attributes.position,idx=g.index
    for(let i=0;i<idx.count;i+=3){
      const a=idx.getX(i),b=idx.getX(i+1),c=idx.getX(i+2)
      const lo=Math.min(pos.getY(a),pos.getY(b),pos.getY(c))
      const hi=Math.max(pos.getY(a),pos.getY(b),pos.getY(c))
      if(hi<1.5||lo>9.1)continue
      const x0=Math.min(pos.getX(a),pos.getX(b),pos.getX(c))
      const x1=Math.max(pos.getX(a),pos.getX(b),pos.getX(c))
      const z0=Math.min(pos.getZ(a),pos.getZ(b),pos.getZ(c))
      const z1=Math.max(pos.getZ(a),pos.getZ(b),pos.getZ(c))
      if(!paths.some(r=>r.project((x0+x1)/2,(z0+z1)/2).d<4+Math.hypot(x1-x0,z1-z0)/2))continue
      const tri=[a,b,c].map(j=>new Vector3().fromBufferAttribute(pos,j))
      for(let x=Math.floor(x0/4);x<=Math.floor(x1/4);x++){
        for(let z=Math.floor(z0/4);z<=Math.floor(z1/4);z++){
          const k=key(x*4,z*4)
          if(!cells.has(k))cells.set(k,[])
          cells.get(k).push(tri)
        }
      }
    }
  })
  const ray=new Ray(),hit=new Vector3()
  walk.clearCamera=(pl,eye)=>{
    ray.origin.set(pl.x,pl.height+1.6,pl.z)
    ray.direction.subVectors(eye,ray.origin)
    let distance=ray.direction.length()
    ray.direction.normalize()
    for(const x of [pl.x-2,pl.x+2])for(const z of [pl.z-2,pl.z+2]){
      for(const [a,b,c] of cells.get(key(x,z))||[]){
        if(ray.intersectTriangle(a,b,c,false,hit)){
          distance=Math.min(distance,Math.max(0,hit.distanceTo(ray.origin)-.18))
        }
      }
    }
    eye.copy(ray.origin).addScaledVector(ray.direction,distance)
  }
}

