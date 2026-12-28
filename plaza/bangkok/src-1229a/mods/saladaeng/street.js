import {B,cable} from '../kit.js'
import {station,viaduct,skywalk,makePath,tree} from '../parts.js'
const asphalt=[.13,.14,.15],stone=[.24,.23,.21],iron=[.12,.13,.14]
export function street(data,road,low,lights){
 const b=new B(),P=road.path,L=P.len,lamps=[]
 const f=P.frame(b,L,0,1)
 f.box(0,-.12,-11.4,L,.003,11.4,asphalt,12,0,'T')
 for(const d of [-5,-2.5,2.5,5])for(let x=2;x<L-2;x+=6)
   f.box(x,.004,d-.055,x+2,.006,d+.055,stone,3,0,'T')
 for(const k of [-1,1]){
   const p=P.frame(b,k>0?L:0,k*7.5,k)
   p.box(0,0,-3.6,L,.15,0,stone,14)
   p.box(0,0,-11,L,.149,-3.6,[.23,.22,.20],3,0,'T')
   p.box(0,.14,-.24,L,.17,0,[.34,.33,.31])
   for(let x=0;x<L-.7;x+=.7){
     p.box(x,.15,-3.5,x+.014,.154,-.25,iron,3,0,'T')
     if(!low&&x%3<.7)p.box(x,.154,-2.1,x+.62,.157,-1.7,[.37,.36,.32],3,0,'T')
   }
   for(let y=.6;y<3.5;y+=.6)p.box(0,.15,-y,L,.154,-y-.014,iron,3,0,'T')
   for(let x=4;x<L-2;x+=12){
     p.box(x,.15,-.5,x+1,.16,-.25,iron,3,0,'T')
     for(let j=0;j<9;j++)p.box(x+j*.1,.16,-.49,x+j*.1+.04,.165,-.26,stone,3,0,'T')
   }
   for(let x=6;x<L-6;x+=18){
     p.box(x,.15,-.19,x+.11,6,-.08,iron)
     p.box(x,5.88,-.15,x+.11,6,1.1,iron)
     p.box(x-.14,5.81,.65,x+.22,5.91,1.15,[1,.91,.78],10,1)
     lamps.push(p.P(x,5.78,.85))
     lights.push([...p.P(x,.17,-.7),[1,.82,.57],3])
     if(x+18<L)for(let i=0;i<3;i++)
       cable(b,p.P(x,4+i*.12,-.1),p.P(x+18,4+i*.12,-.1),.019,.65,7)
   }
 }
 const start=Math.min(...data.over.filter(v=>v.k==='platform').flatMap(v=>v.p.map(p=>road.locate(p).s)))-20
 viaduct(b,P,0,start,{low,span:23})
 station(b,P,start,L-start,{low,cw:16.6,plat:4.6,band:[.19,.32,.31]},lights)
 for(const v of data.over.filter(v=>v.k==='corridor')){
   const bridge=makePath(v.p)
   skywalk(b,bridge,0,bridge.len,{low,y:6.5,w:2.7,legs:false,roof:false},lights)
 }
 for(const [i,p] of data.trees.entries())tree(b,p,{low,h:6.4,seed:i+1,r:2.1})
 return {b,lamps}
}
