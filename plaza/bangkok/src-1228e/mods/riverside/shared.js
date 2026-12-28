import * as T from 'three'
export const bank = [-3,0]
// Smooth near-bank bend. East edge meets the promenade.
export function channel(z){
  const d=z-bank[1]
  // 南段朝東轉，讓商場前緣和 1、2 號施放點落在水線兩側。
  const bend=96*Math.exp(-((d-405)**2)/42000)
  return bank[0]-91+.065*d-.00023*d*d/(1+Math.abs(d)/410)+bend
}
export const halfWidth=z=>91+24*Math.min(1,Math.abs(z)/420)
// Bake directional shading and luminous trim into a single opaque batch.
export function batch(){
  const positions=[], colors=[]
  function add(g,c,x,y,z,q){
    if(q) g.applyQuaternion(q)
    const {position:p,normal:n}=g.attributes, color=new T.Color(c)
    for(let i=0;i<(g.index?.count??p.count);i++){
      const j=g.index?g.index.getX(i):i
      positions.push(p.getX(j)+x,p.getY(j)+y,p.getZ(j)+z)
      const k=c===lamp?1.5:.17+.22*Math.max(0,.82*n.getY(j)+.5*n.getX(j)-.27*n.getZ(j))
      colors.push(color.r*k,color.g*k,color.b*k)
    }
    g.dispose()
  }
  function box(c,x,y,z,w,h,l){add(new T.BoxGeometry(w,h,l),c,x,y,z)}
  function rod(c,a,b,r){
    const v=new T.Vector3(...b).sub(new T.Vector3(...a))
    add(new T.CylinderGeometry(r,r,v.length(),7),c,...a.map((x,i)=>(x+b[i])/2),
      new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),v.normalize()))
  }
  function finish(){
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(positions,3))
    g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
    return new T.Mesh(g,new T.MeshBasicMaterial({vertexColors:true}))
  }
  return {add,box,rod,finish}
}
export const lamp=0xffc37a
export function lifecycle(scene,root,update){
  scene.add(root)
  let live=true
  return {root,update(dt,t){if(live)update(dt,t)},dispose(){
    if(!live)return
    live=false
    root.removeFromParent()
    const assets=new Set()
    root.traverse(o=>{if(o.isMesh){assets.add(o.geometry);assets.add(o.material)}})
    assets.forEach(a=>a.dispose())
    root.clear()
  }}
}
