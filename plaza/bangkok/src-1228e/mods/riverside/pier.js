import * as T from 'three'
import {bank,batch,lamp,lifecycle} from './shared.js'
export function create(scene,{x=bank[0]-9,z=bank[1]+6,far=false}={}){
  const {box,rod,add,finish}=batch()
  const iron=0x596368, rubber=0x16181a
  box(iron,0,.24,0,5,.95,21)
  for(let i=0;i<(far?7:105);i++)
    box([0xa97c55,0x956543,0x885637,0xb0815b][(i*i+3*i+Math.floor(i/3))%4],0,.76,far?-9+i*3:-10.4+i*.2,5.12,.11,far?2.98:.191)
  for(const s of [-1,1]){
    if(far&&s===-1)continue
    for(let i=-10;i<=10;i+=2){
      const x=2.38*s
      rod(iron,[x,.8,i],[x,1.86,i],.044)
      if(i%6===0){
        box(iron,x,1.99,i,.21,.39,.21)
        box(lamp,x,2.03,i,.23,.21,.23)
        box(iron,x,2.19,i,.29,.08,.29)
      }
      if(i===10 || (s===1&&i===-2) || (s===1&&i===0))continue
      rod(0xbaa787,[x,1.83,i],[x,1.83,i+2],.049)
      if(far||s===-1)continue
      for(let j=0;j<8;j++){
        const at=k=>[x,1.42-.21*Math.sin(Math.PI*k/8),i+k*.25]
        rod(0xb9a079,at(j),at(j+1),.027)
      }
    }
    if(far)continue
    for(let i=-9;i<=9;i+=3){
      add(new T.TorusGeometry(.348,.122,8,20).rotateY(Math.PI/2),rubber,s*2.61,.36,i)
      rod(0x98795a,[s*2.61,.64,i],[s*2.26,.84,i],.035)
    }
  }
  const deck=finish()
  deck.position.set(x,0,z)
  const bridge=batch()
  for(let i=0;i<36;i++)bridge.box(0x966845,i*.2,.76,0,.192,.12,2.8)
  for(const s of [-1,1]){
    bridge.rod(iron,[0,1.83,s*1.32],[7,1.83,s*1.32],.05)
    for(let i=0;i<=7;i++)bridge.rod(iron,[i,.8,s*1.32],[i,1.83,s*1.32],.036)
  }
  const ramp=bridge.finish()
  ramp.position.copy(deck.position)
  ramp.position.x+=far?-2.65:2.65
  if(far)ramp.rotation.y=Math.PI
  const root=new T.Group()
  root.add(deck,ramp)
  return lifecycle(scene,root,(_,t)=>{
    deck.position.y=.042*Math.sin(t*.91)
    ramp.position.y=deck.position.y
    ramp.rotation.z=-deck.position.y/7
  })
}
