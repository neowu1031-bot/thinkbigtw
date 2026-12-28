import {B} from '../kit.js'
import {scooterGeo} from '../street.js'
import * as T from 'three'
const metal=[.51,.53,.53],dark=[.08,.09,.1],warm=[1,.81,.44]
export function market(scene,road,mat,low){
 const stalls=[]
 for(const side of [-1,1])for(const [i,s] of [31,39,48,61,72,99,114,127,143,151].entries()){
   const b=new B(),kind=(i+(side>0?1:0))%3
   const f=road.path.frame(b,(s-20)*road.path.len/140,side*11.55,side)
   const box=(x,y,d,w,h,t,c)=>f.box(x-w/2,y,d-t/2,x+w/2,y+h,d+t/2,c,y===2.07?10:3,y===2.07?1:0,'FLRTB')
   const cloth=[[.67,.25,.11],[.12,.38,.34],[.28,.33,.48]][kind]
   box(0,.19,.18,1.85,.76,.75,cloth)
   box(0,.95,.18,1.98,.06,.84,metal)
   for(const x of [-.88,.88]){
     box(x,.15,.18,.08,.1,.55,dark)
     box(x,1,-.14,.05,1.33,.05,metal)
   }
   for(let j=0;j<10;j++){
     box(j*.2-.9,2.28-j%2*.028,.22,.2,.07,1.45,cloth)
     box(j*.2-.9,2.13-j%2*.028,.91,.2,.17,.06,cloth)
   }
   box(0,2.07,.58,1.3,.06,.06,warm)
   if(kind===0){
     box(0,1.01,.24,1.55,.13,.6,dark)
     for(let j=0;j<10;j++){
       const x=j*.14-.63
       box(x,1.14,.28,.018,.02,.75,warm)
       for(let k=0;k<4;k++)box(x,1.16,k*.105,.09,.08,.09,k%2?[.49,.18,.06]:[.31,.09,.04])
     }
   }else if(kind===1){
     for(let j=0;j<3;j++){
       const x=j*.56-.56
       box(x,1.01,.2,.5,.08,.54,metal)
       for(let k=0;k<8;k++)box(x+k%4*.105-.16,1.09,.1+Math.floor(k/4)*.2,.09,.09,.16,
         [[.88,.16,.08],[.95,.66,.12],[.86,.79,.5]][j])
     }
   }else{
     f.cyl(-.5,1.01,.22,.29,.31,metal,3,0,10)
     for(let j=0;j<4;j++){
       f.cyl(.15+j*.18,1.01,.27,.11,.1,metal,3,0,8)
       box(.15+j*.18,1.11,.27,.13,.02,.1,warm)
     }
     box(.48,1.01,-.05,.09,.42,.09,metal)
   }
   const mesh=b.mesh(mat)
   scene.add(mesh)
   stalls.push({mesh,kind,s,side,p:road.at(s,side*11.35)})
 }
 const bikes=new T.InstancedMesh(scooterGeo(low),mat,9)
 for(let i=0;i<9;i++){
   const p=i<3?road.at(54+i*2.2,6.95):road.at(34+(i-3)*21,i%2?6.95:-6.95)
   bikes.setMatrixAt(i,new T.Matrix4().makeRotationY(-p.a).setPosition(p.x,0,p.z))
   bikes.setColorAt(i,new T.Color([0x607686,0x55585b,0x925343][i%3]))
 }
 scene.add(bikes)
 return stalls
}
