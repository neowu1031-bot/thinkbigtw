export function marketTime(id,auto,tod,now){
 if(auto)return now
 const trade=id==='chatuchak'&&tod==='night'
 const [hour,minute]=trade?[21,0]:tod==='night'?[20,30]:tod==='dusk'?[18,0]:[11,0]
 return Date.UTC(2026,11,trade?25:26,hour-7,minute)
}

export function streetCamera(cam,pl,a,path,walls,first,pitch=0){
 const narrow=path&&path.nearest([pl.x,pl.z]).s>=265
 const c=Math.cos(a),s=Math.sin(a)
 const distance=first?0:narrow?2.85:3.4
 const shoulder=narrow&&!first?.45:0
 const dx=-c*distance-s*shoulder,dz=-s*distance+c*shoulder
 const hit=walls.cross(pl.x,pl.z,pl.x+dx,pl.z+dz)
 const back=first?0:Math.max(0,Math.min(1,hit-.22/distance))
 const height=first?1.57:narrow?1.62:1.75
 cam.position.set(pl.x+dx*back,height,pl.z+dz*back)
 const clock=path&&Math.hypot(pl.x+49.8,pl.z-17.5)<2&&c>.6&&s<-.3
 cam.lookAt(pl.x+c*7,height+pitch*6+(clock?2.4:0),pl.z+s*7)
 cam.fov=clock?68:first?68:56
 cam.near=.08
 cam.updateProjectionMatrix()
}

export function pedestrian(o,view){
 if(!view)return true
 const {pl,eye,places}=view
 if(Math.hypot(o.x-pl.x,o.z-pl.z)<(view.person&&["tour","casual"].includes(o.tp)?.7:1.05))return false
 if(places.some(p=>Math.hypot(o.x-p.x,o.z-p.z)<(view.footOnly?6.25:4)))return false
 const dx=pl.x-eye.x,dz=pl.z-eye.z,len=Math.hypot(dx,dz)
 const x=o.x-eye.x,z=o.z-eye.z
 const along=(x*dx+z*dz)/(len||1)
 if(along>0&&along<len+.45&&Math.abs(x*dz-z*dx)<.72*len)return false
 const close=view.person&&view.footOnly
 o.fd=Math.min(1,Math.max(0,(Math.hypot(x,z)-(close?.62:1.4))/(close?.35:1.1)))
 return o.fd>.02
}
