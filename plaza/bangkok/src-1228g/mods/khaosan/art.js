import * as T from 'three'
export const palette=[0xff2537,0x1769ff,0x00df83,0xffce16,0xff509b,0x9c55ff]
export const words=['PAD THAI','NOODLES','SEAFOOD','BBQ','FRESH JUICE','FRUIT SHAKE','COCONUT',
 'MANGO STICKY RICE','ICE CREAM','COFFEE','BREAKFAST','RESTAURANT','FOOT MASSAGE','THAI MASSAGE',
 'HOSTEL','GUESTHOUSE','ROOMS','TRAVEL','BUS & BOAT','LAUNDRY','LUGGAGE','EXCHANGE','T-SHIRTS',
 'TAILOR','SOUVENIRS','BOOKS','SUNGLASSES','HAIR BRAIDS','OPEN']
const backgrounds=['#a83d38','#22576c','#fbdf97','#4c6550','#bf6b36','#f5ebd4','#394278','#7b424d']
export function lettering(context,label){
 const lines=label.length>9&&label.includes(' ')?label.split(' '):[label]
 context.font='bold 64px sans-serif'
 context.textAlign='left'
 context.textBaseline='alphabetic'
 const metrics=lines.map(line=>{
   const m=context.measureText(line)
   const left=m.actualBoundingBoxLeft||0
   const right=m.actualBoundingBoxRight||m.width
   return {left,right,up:m.actualBoundingBoxAscent||46,down:m.actualBoundingBoxDescent||2}
 })
 const span=Math.max(...metrics.map(m=>m.left+m.right))
 const step=Math.max(...metrics.map(m=>m.up+m.down))+9
 const size=94/span
 const inkHeight=(step*lines.length-9)*size/128
 return {lines,metrics,step,size,inkHeight,span:size*span/128}
}
export function atlas(signs,phone){
 const canvas=document.createElement('canvas')
 const scale=phone?1:2
 canvas.width=2040*scale
 canvas.height=1632*scale
 const c=canvas.getContext('2d')
 c.scale(scale*17/16,scale*.75)
 for(const [i,sign] of signs.entries()){
   if(i>=255)throw Error('Sign atlas capacity exceeded')
   const {tile,label,width,height}=sign
   c.save()
   c.translate(i%15*128,Math.floor(i/15)*128)
   const bg=backgrounds[(tile*3+Math.floor(tile/8))%8]
   c.fillStyle=bg
   c.fillRect(0,0,128,128)
   c.fillStyle=c.strokeStyle=bg[1]==='f'?'#2b3941':'#fff5da'
   c.lineWidth=2
   c.strokeRect(5,5,118,118)
   c.translate(64,64)
   c.scale(1,width/height)
   if(!label){
     c.beginPath()
     c.moveTo(-40,0)
     c.lineTo(40,0)
     c.lineTo(22,-12)
     c.moveTo(40,0)
     c.lineTo(22,12)
     c.lineWidth=6
     c.stroke()
   }else{
     const {lines,metrics,size,step}=sign.layout
     c.font='bold 64px sans-serif'
     c.textAlign='left'
     c.textBaseline='alphabetic'
     c.scale(size,size)
     lines.forEach((line,j)=>{
       const m=metrics[j]
       c.fillText(line,(m.left-m.right)/2,(m.up-m.down)/2+step*(j-(lines.length-1)/2))
     })
   }
   c.restore()
 }
 const map=new T.CanvasTexture(canvas)
 map.generateMipmaps=true
 map.minFilter=T.LinearMipmapLinearFilter
 map.anisotropy=phone?4:8
 map.colorSpace=T.SRGBColorSpace
 return map
}
