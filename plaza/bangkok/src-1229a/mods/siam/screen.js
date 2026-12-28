import * as T from 'three'
export function paint(ctx,time,rain){
 const block=(x,y,w,h,color)=>{
   ctx.fillStyle=color
   ctx.fillRect(x,y,w,h)
 }
 block(0,0,512,256,'#143a52')
 block(0,0,122,256,'#257f82')
 block(0,171,192,85,'#ea9960')
 block(84,0,48,90,'#eac858')
 ctx.fillStyle='#fedb86'
 ctx.beginPath()
 ctx.arc(104,114,57,0,Math.PI*2)
 ctx.fill()
 if(rain){
   block(40,90,130,48,'#c7d8dd')
   for(let i=0;i<4;i++)block(52+i*31,144,8,20,'#9cd1da')
 }
 ctx.font='bold 92px sans-serif'
 ctx.fillStyle='#f4f0da'
 ctx.fillText(time,204,158)
}
export function screen(scene,p){
 const canvas=document.createElement('canvas')
 canvas.width=512
 canvas.height=256
 const texture=new T.CanvasTexture(canvas)
 texture.colorSpace=T.SRGBColorSpace
 const mesh=new T.Mesh(new T.PlaneGeometry(8,4),new T.MeshBasicMaterial({map:texture}))
 mesh.position.set(p.x,7.1,p.z)
 mesh.rotation.y=-p.a+Math.PI
 scene.add(mesh)
 let last=''
 return (time,rain,night)=>{
   const key=time+rain
   if(last!==key){
     paint(canvas.getContext('2d'),time,rain)
     texture.needsUpdate=true
     last=key
   }
   mesh.material.color.setScalar(.72-.25*night)
 }
}
