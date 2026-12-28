import * as T from 'three'
import {Geo,rgb} from '../../core/geo.js'
import {M} from '../../core/materials.js'
import {width,tower,distance} from './route.js'

export function street(scene,path,gates,data,batch){
  const road=new Geo()
  const asphalt=rgb('#8b8379')
  const tile=rgb('#b3a18b')
  for(const e of path.edges){
    const w=width(e.s+.01)
    const [x,z]=path.at(e.s+e.l/2)
    road.rect(x,z,e.angle,e.l+w*1.6,w*2+1,asphalt,7)
    for(const side of [-1,1]){
      const [x,z]=path.at(e.s+e.l/2,side*w)
      road.rect(x,z,e.angle,e.l,1.04,tile,10)
    }
  }
  road.rect(...tower,0,20,19,tile,10)
  const {frame,add}=batch
  for(const {center,angle} of gates){
    road.rect(...center,angle,8,3.5,asphalt,7)
    frame([...center,angle])
    const mouth=path.nearest(center)
    if(distance(center,tower)>17&&mouth.s<path.length-1&&mouth.s>1&&mouth.d>width(mouth.s)+.2)
      add('cloth',0x927657,.55,1.32,0,3.3,2.64,1,0,Math.PI/2)
    for(const side of [-1,1]){
      const x=center[0]+Math.cos(angle)-side*2.4*Math.sin(angle)
      const z=center[1]+Math.sin(angle)+side*2.4*Math.cos(angle)
      if(distance([x,z],tower)<17||path.nearest([x,z]).d<4 || distance([x,z],tower)<9)continue
      add('panel',0xe6cfaf,1,1.39,side*2.4,6,2.78,1,0,0,0,'rack')
      add('cloth',0x8d8274,1,2.76,side*2.1,6,2,1,-Math.PI/2)
    }
  }
  const surface=new T.Mesh(road.build(),M.ground)
  surface.position.y=.012
  surface.renderOrder=9
  scene.add(surface)
  for(const {p} of data.lanes){
    for(let j=1;j<p.length;j++){
      const [x,z]=p[j-1], [u,v]=p[j]
      const a=Math.atan2(v-z,u-x),l=Math.hypot(u-x,v-z)
      const n=Math.ceil(l/3)
      for(let i=0;i<n;i++){
        const t=(i+.5)/n
        const pos=[x+(u-x)*t,z+(v-z)*t]
        const near=path.nearest(pos)
        if(near.d<width(near.s)+5 || near.d>18 || distance(pos,tower)<12)continue
        frame([...pos,a])
        add('box',0x777d79,0,2.91,0,l/n,.08,4.9)
        add('cloth',i%2?0x88795c:0x5e7872,0,2.72,2.95,l/n,1.21,1,-1.32)
        add('panel',0xc7b89a,0,1.38,2.3,l/n,2.76,1,0,0,0,'rack')
      }
    }
  }
  for(const [i,b] of data.buildings.entries()){
    const shape=new T.Shape(b.r.map(([x,z])=>new T.Vector2(x,-z)))
    const geo=new T.ShapeGeometry(shape)
    geo.rotateX(-Math.PI/2)
    const mesh=new T.Mesh(geo,batch.materials.plain.clone())
    mesh.material.color.set([0xa49c8e,0x928b7c,0xb6b1a4][i%3])
    mesh.position.y=4.2+i%4*.45
    mesh.material.side=T.DoubleSide
    scene.add(mesh)
    for(let j=1;j<b.r.length;j++){
      const [x,z]=b.r[j-1],[u,v]=b.r[j]
      const len=Math.hypot(u-x,v-z)
      frame([(x+u)/2,(z+v)/2,Math.atan2(v-z,u-x)])
      add('panel',0x7c8486,0,mesh.position.y-.25,0,len,.5,1)
      add('panel',0x9b9d96,0,mesh.position.y-.04,.32,len,.65,1,-Math.PI/2)
      for(let t=0;t<len;t+=5)add('box',0x79796d,t-len/2,mesh.position.y/2,0,.09,mesh.position.y,.09)
    }
  }
}
