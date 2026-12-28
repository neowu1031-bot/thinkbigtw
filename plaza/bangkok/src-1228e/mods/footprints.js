import {Matrix4} from 'three'

// Project each low prop onto the ground and index it in two-metre cells.
export function footprints(meshes){
  const cells=new Map(),matrix=new Matrix4()
  const cell=x=>Math.floor(x/2)
  const key=(x,z)=>x+65536*z
  for(const mesh of meshes){
    if(!mesh.isInstancedMesh)continue
    for(let i=0;i<mesh.count;i++){
      mesh.getMatrixAt(i,matrix)
      const e=matrix.elements
      const depth=mesh.geometry.type==='PlaneGeometry'?0:1
      const extent=j=>(Math.abs(e[j])+Math.abs(e[j+4])+depth*Math.abs(e[j+8]))/2
      if(e[13]+extent(1)<.08||e[13]-extent(1)>1.85)continue
      const x=e[12],z=e[14],w=extent(0),d=extent(2)
      const length=Math.hypot(e[0],e[2])
      const c=length?e[0]/length:1,s=length?e[2]/length:0
      const project=(a,b)=>Math.abs(a*e[4]+b*e[6])+depth*Math.abs(a*e[8]+b*e[10])
      const prop={mesh,x,z,c,s,w:(length+project(c,s))/2,d:project(-s,c)/2}
      for(let u=cell(x-w-.31);u<=cell(x+w+.31);u++){
        for(let v=cell(z-d-.31);v<=cell(z+d+.31);v++){
          const id=key(u,v)
          if(!cells.has(id))cells.set(id,[])
          cells.get(id).push(prop)
        }
      }
    }
  }
  function blocked(x,z){
    return cells.get(key(cell(x),cell(z)))?.find(p=>{
      if(!p.mesh.visible)return false
      const dx=x-p.x,dz=z-p.z
      const u=Math.abs(dx*p.c+dz*p.s)-p.w
      const v=Math.abs(dz*p.c-dx*p.s)-p.d
      return Math.hypot(Math.max(0,u),Math.max(0,v))<.31
    })
  }
  function slide(x,z,u,v){
    const p=blocked(u,v)
    if(!p)return [u,v]
    const dx=u-p.x,dz=v-p.z
    const a=dx*p.c+dz*p.s,b=dz*p.c-dx*p.s
    const nearA=Math.max(-p.w,Math.min(p.w,a))
    const nearB=Math.max(-p.d,Math.min(p.d,b))
    const distance=Math.hypot(a-nearA,b-nearB)
    if(distance>0){
      const scale=.311/distance-1
      const tx=u+scale*((a-nearA)*p.c-(b-nearB)*p.s)
      const tz=v+scale*((a-nearA)*p.s+(b-nearB)*p.c)
      if(!blocked(tx,tz))return [tx,tz]
    }
    if(!blocked(u,z))return [u,z]
    if(!blocked(x,v))return [x,v]
    return [x,z]
  }
  return {blocked,slide}
}
