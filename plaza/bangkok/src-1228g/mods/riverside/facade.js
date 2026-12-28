import * as T from 'three'

// 以共用頂點色批次繪製折面與薄板。
export function panels(group,lights,emissive=0,base=0xffffff){
 const positions=[],colors=[]
 function face(color,...points){
   const c=new T.Color(color)
   for(const i of points.length===3?[0,1,2]:[0,1,2,0,2,3]){
     positions.push(...points[i])
     colors.push(c.r,c.g,c.b)
   }
 }
 function finish(){
   if(!positions.length)return
   const g=new T.BufferGeometry()
   g.setAttribute('position',new T.Float32BufferAttribute(positions,3))
   g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
   g.computeVertexNormals()
   const m=new T.MeshStandardMaterial({color:base,vertexColors:true,side:T.DoubleSide,emissive})
   if(emissive)lights.push(m)
   if(base!==0xffffff){
     m.transparent=true
     m.opacity=.68
     m.onBeforeCompile=shader=>{
       shader.fragmentShader=shader.fragmentShader.replace(
         '#include <emissivemap_fragment>',
         'totalEmissiveRadiance *= mix(vec3(.12), vColor.rgb, .88);')
     }
     m.depthWrite=false
   }
   group.add(new T.Mesh(g,m))
 }
 return {face,finish}
}

export function mall(group,box,lights){
 const shell=panels(group,lights),glass=panels(group,lights,0xffc17e,0xaac7d4)
 const gold=0xd5b17a,white=0xfff8e8
 box(0,11,0,292,22,56,0x304451)
 for(let section=0;section<3;section++){
   const z=[34,40,36][section],left=-150+section*100
   const at=(i,y)=>[left+i*100/111,y,z+1.6*(i%2)+y*.11]
   for(let i=0;i<111;i++){
     const tint=new T.Color(i%2?0x96aab4:0xe2edf4)
     for(const y of [0,8,16]){
       const a=at(i,y),b=at(i+1,y),c=at(i+1,y+8),d=at(i,y+8)
       glass.face(tint.clone().multiplyScalar(y===8?.68:y===16?.84:1),a,b,c,d)
       // 留出直向窗框與樓板的深色輪廓。
       const edge=(p,q)=>p.map((v,k)=>v+.16*(q[k]-v))
       shell.face(0x273139,a,edge(a,b),edge(d,c),d)
       shell.face(0x28343c,a,b,at(i+1,y+.82),at(i,y+.82))
       if(i%5===0)box(a[0],y+4,z-1,.24,8,.34,0x263744)
       if(i%4===0)box(a[0],y+6,z-1.4,2.6,.42,.4,0xffd99d,true)
       if(i%6===0)box(a[0],y+2,z-1.6,3,3,.4,0xb89872)
     }
   }
   box(left+50,24,z,100,.65,15,white)
   box(left+50,23.7,z+5.4,100,.22,.35,gold,true)
   box(left+50,11,z-6,99,22,8,0x52646b)
 }
 for(let j=0;j<4;j++){
   const y=24+j*5,w=102+j*5,z=17+j*1.6
   const edge=(s,t)=>[s*(w+5*t-9),y+t*5,z+1.6*t]
   box(0,y+.3,z-23,2*w,1,52,0x869194)
   box(0,y+2.5,z-24,2*w-16,5,46,0x233645)
   for(const s of [-1,1]){
     shell.face(0x354858,edge(s,0),edge(s,1),[s*(w+5),y+5,z-7],[s*w,y,z-9])
     for(let k=0;k<10;k++)box(s*(k*9+4),y+1,z+2,7,1.4,2,k%2?0x58654b:0x465641)
   }
   for(let k=0;k<16;k++){
     const at=(i,t)=>[(i/8-1)*(w+5*t-9),y+t*5,z+1.6*t]
     shell.face(k%3?0x263b4c:0x405361,at(k,0),at(k+1,0),at(k+1,1),at(k,1))
     shell.face(0x949b9b,at(k,0),at(k+1,0),at(k+1,.13),at(k,.13))
     if(k%3)glass.face(0xadbcc5,at(k,.15),at(k+1,.15),at(k+1,.21),at(k,.21))
   }
 }
 for(let i=0;i<20;i++){
   const at=(k,t)=>[-149+4*(k%2)+t*19,24+t*19,-32+k*3]
   shell.face(i%2?white:gold,at(i,0),at(i+1,0),at(i+1,1),at(i,1))
 }
 // 蓮瓣外緣往右上收尖，內側留深色三角窗。
 const arc=(t,h=0)=>[-49+90*t,42+26*Math.sin(t*1.57)+h,7+7*t]
 for(let i=0;i<36;i++){
   const a=i/36,b=(i+1)/36
   shell.face(white,arc(a),arc(b),[0,42,3])
   glass.face(0xffdca9,arc(a,-1.6),arc(b,-1.6),arc(b),arc(a))
   shell.face(gold,arc(a),arc(b),arc(b,1.4),arc(a,1.4))
   glass.face(white,arc(a,1.45),arc(b,1.45),arc(b,2.1),arc(a,2.1))
 }
 shell.face(white,[-27,42,15],[41,42,15],[41,67,15])
 shell.face(0x263947,[-14,42,15.2],[34,42,15.2],[37,61,15.2])
 shell.face(white,[41,67,15],[41,42,15],[53,42,9])
 shell.finish()
 glass.finish()
}

export function tower(group,box,lights,i,h,w,d,batch){
 const hotel=i===5, blade=i===3||i===4
 const roof=h-(hotel?10:blade?19:0)
 const place=panel=>({
   face(color,...points){
     panel.face(color,...points.map(point=>new T.Vector3(...point).applyMatrix4(group.matrix).toArray()))
   }
 })
 const wall=place(batch.wall),windows=place(batch.windows)
 const trim=hotel?0xfff8ec:0x9baeb6
 const glass=hotel?0xfff8ec:0x425d72
 const count=hotel?18:8
 function at(k,y,offset=0){
   const a=k/count*Math.PI*2
   return [(w/2+offset)*Math.sin(a),y,(d/2+offset)*Math.cos(a)]
 }
 for(let k=0;k<count;k++){
   const side=blade&&k===1
   wall.face(side?0x162734:glass,at(k,0),at(k+1,0),at(k+1,roof),at(k,roof))
   wall.face(trim,[0,roof,0],at(k,roof),at(k+1,roof))
   if(i===0||i===6||i===7)continue
   const floors=Math.round(roof/3.45)
   for(let j=0;j<floors;j++){
     const y=j*roof/floors
     const band=hotel?0x263541:trim
     const height=hotel?2.05:.58
     wall.face(band,at(k,y,.6),at(k+1,y,.6),at(k+1,y+height,.6),at(k,y+height,.6))
     if(side){
       wall.face(0x8d795d,at(k,y,.4),at(k+1,y,.4),at(k+1,y+1.1,.4),at(k,y+1.1,.4))
     }else for(let l=0;l<5;l++){
       const density=.26+.19*Math.sin(j*.32+k*2)
       if(Math.sin(j*54.61+k*73.31+i*8.74+l*31.7)<1-density)continue
       const x=k+.04+l*.19+.035*Math.sin(j*23+k)
       windows.face(0x574c44,at(x,y+1,.7),at(x+.055,y+1,.7),at(x+.055,y+1.72,.7),at(x,y+1.72,.7))
     }
   }
 }
 if(blade){
   for(const s of [-1,1]){
     const tip=h-(s===1?8:0)
     const edge=(y,t)=>[s*(w*.34+4*t),y,d*.39-5*t]
     wall.face(0xc9a56d,edge(0,0),edge(0,1),edge(roof,1),edge(roof,0))
     wall.face(0xf5d69b,edge(roof,0),edge(roof,1),edge(tip,1))
     wall.face(0xb08f5a,edge(roof,1),edge(tip,1),[s*w*.23,roof,-d*.4])
     box(s*w*.34,roof/2,d*.39,1.1,roof,1.2,0xd7b97f,2)
   }
   for(let k=-4;k<=4;k++)box(k*3.8,roof/2,d*.51,.4,roof,.8,0x8998a4)
 }else if(hotel){
   box(0,roof+3,0,14,6,12,0xf7f2e5)
   for(const [y,r,height,c,lit] of [[h-5,18,2,0xb89c70,true],[h-3,17,3,0x475464,false],[h-1,19,2,0xe7d5ad,true]]){
     const crown=new T.Mesh(new T.CylinderGeometry(r,r,height,32),new T.MeshStandardMaterial({color:c,emissive:lit?0xffcb86:0}))
     crown.position.y=y
     group.add(crown)
     if(lit)lights.push(crown.material)
   }
 }

}
