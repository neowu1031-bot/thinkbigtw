import {sides,block} from '../parts.js'
import {cable} from '../kit.js'
const shades=[[.57,.52,.43],[.43,.48,.46],[.61,.55,.49],[.44,.42,.39],[.58,.57,.54]]
const glass=[.08,.13,.16],trim=[.22,.22,.21],steel=[.55,.56,.54]
function clip(r,distance){
 const result=[]
 for(let i=0;i<r.length;i++){
   const a=r[i],b=r[(i+1)%r.length],u=distance(a),v=distance(b)
   if(u>=0)result.push(a)
   if((u>=0)!==(v>=0))result.push(a.map((x,j)=>x+(b[j]-x)*u/(u-v)))
 }
 return result
}
export function facades(b,data,road,low,lights){
 for(const [i,building] of data.buildings.entries()){
   const {side,h,lv}=building
   const k=side==='R'?1:-1
   // Keep only the supplied footprint on its assigned side of the street.
   let r=clip(building.r,p=>k*road.locate(p).d-11.55)
   r=clip(clip(r,p=>road.locate(p).s-20),p=>160-road.locate(p).s)
   if(r.length<3)continue
   const floors=Number(lv)||Math.round(h/3.6)||4+i%3
   const height=Number(h)||floors*3.6,c=shades[i%5]
   block(b,[{ring:r,y0:0,y1:height,par:0,rc:{mod:3,floor:3.6,c}}],i)
   for(const {f,len} of sides(b,r,1.8)){
     const [x,,z]=f.P(len/2,0,0),{s,d}=road.locate([x,z])
     if(k*d<10||k*d>23||k*(f.n[0]*.4066+f.n[2]*.9136)<.6)continue
     const bays=Math.max(1,Math.round(len/3.5)),w=len/bays
     for(let j=0;j<bays;j++){
       const a=j*w,m=a+w/2,t=a+w,n=i+j
       const box=(l,y,p,r,h,q,color,k=3)=>f.box(l,y,p,r,h,q,color,k,k===10?1:0,'FLRTB')
       for(let level=1;level<floors;level++){
         const y=level*height/floors
         box(a+.3,y+.52,0,t-.3,y+2.85,.06,glass)
         box(a+.22,y+.41,.04,t-.22,y+.56,.23,steel)
         for(const u of [a+.31,m,t-.31])box(u-.045,y+.55,.06,u+.045,y+2.85,.12,trim)
         if(level===1&&n%2){
           box(a+.35,y+.62,.13,a+1.16,y+1.27,.48,steel)
           box(a+.45,y+.71,.48,a+1.01,y+1.16,.5,trim)
           if(!low)for(let l=0;l<6;l++)box(a+.45,y+.73+l*.07,.5,a+1.01,y+.75+l*.07,.52,steel)
         }
       }
       const closed=n%4===0
       box(a+.1,.15,0,t-.1,2.78,.09,closed?steel:glass)
       if(closed){
         for(let y=.22;y<2.75;y+=low?.22:.105)box(a+.12,y,.09,t-.12,y+.024,.11,trim)
       }else{
         box(m-.05,.15,.1,m+.05,2.78,.16,trim)
         box(a+.28,.2,.1,t-.25,.68,.27,shades[n%5])
         if(n%3===1){
           box(m-.21,.7,.15,m+.21,1.54,.34,shades[(n+2)%5])
           box(m-.12,1.54,.16,m+.12,1.83,.33,steel)
         }
       }
       const sign=[[.62,.095,.065],[.055,.31,.32],[.68,.31,.045],[.11,.19,.42]][n%4]
       if(!closed){
         box(a+.12,2.81,.02,t-.12,3.34,.24,sign)
         box(a+.25,2.92,.24,t-.25,3.22,.27,sign,10)
         box(a+.39,3.03,.27,m+.3,3.1,.28,[.86,.73,.52],10)
         box(t-.69,2.96,.27,t-.42,3.17,.28,[.84,.85,.8],10)
         for(let row=0;row<3;row++){
           const y=.72+row*.4
           box(a+.2,y,.14,m-.14,y+.05,.41,trim)
           for(let j=0;j<4;j++){
             const u=a+.24+j*(w*.5-.44)/4
             box(u,y+.05,.24,u+.14,y+.22+.08*(j%2),.36,shades[(j+n+row)%5])
           }
         }
         box(m+.17,.16,.12,t-.16,2.66,.19,[.055,.09,.11])
         box(m+.26,1.05,.2,m+.31,1.54,.25,steel)
       }
       if(!closed&&n%3===0){
         f.cyl(t-.34,.15,.76,.23,.43,[.39,.16,.08],3,0,7,.28)
         for(let j=0;j<5;j++){
           const u=t-.55+j*.1
           box(u,.58,.71,u+.09,1.03+.12*(j%3),.84,[.06,.22+.03*j,.055])
         }
       }
       box(a,2.68,.14,t,2.76,1.05,trim)
       box(a+.22,2.61,.66,t-.22,2.68,.78,[1,.88,.61],10)
       lights.push([...f.P(m,.18,1.4),[1,.79,.55],2.45])
     }
     if(!low)cable(b,f.P(0,3.7,.3),f.P(len,3.7,.3),.024,.41,10)
   }
 }
}
