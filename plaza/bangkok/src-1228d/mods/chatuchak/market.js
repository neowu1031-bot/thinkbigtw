import {goods} from './goods.js'
import {distance,width,tower} from './route.js'

const canvas=[0xad4b36,0x29726e,0xc6974b,0x597797,0xe0d9bf,0x717b55]
const products=['denim','hat','ice','bag','juice','plant','denim','bag','plant','juice']
const iron=0x525a60
export function market(batch,path,gates,low,world){
  const {frame,add}=batch
  const stalls=[],drips=[]
  for(const e of path.edges){
    const count=Math.floor(e.l/2.55)
    for(let j=0;j<count;j++){
      const s=e.s+(j+.5)*e.l/count
      const narrow=width(s)<2
      const w=e.l/count
      for(const side of [-1,1]){
        const p=path.at(s,side*(width(s)+.86))
        if(distance(p,[-49.8,17.5])<4 || s<7 || s>273&&s<280 || distance(p,tower)<8.6 || gates.some(g=>distance(g.center,p)<1.35))continue
        if(stalls.some(t=>distance(t.p,p)<2.25))continue
        const angle=e.angle+(side>0?Math.PI:0)
        const id=stalls.length,kind=s>426?'ceramic':products[id%products.length]
        const group=kind==='plant'?(id%2?'orchid':'plant'):s<275&&id%3===0?'trade':id%4?'day':'late'
        const pos=[p[0],p[1],angle]

        const front=side*(width(s)+.12)
        const ends=[s-w/2+.001,s+w/2-.001].map(u=>path.at(u,front).slice(0,2))
        if(ends.some(a=>path.nearest(a).d<.94) || path.nearest(p).d<width(s) || path.nearest(path.at(s,front)).d<.94)continue
        stalls.push({p,s,kind,group,angle,w})
        const phase=group+':'+id%5
        world.W.add(...ends,'stall')
        frame(pos)
        const h=2.76+.12*(id%4)
        if(!low){
          add('panel',0x554f47,0,.026,.26,w,.98,1,-Math.PI/2)
          add('box',0x5c6161,0,h-.09,-1.5,w,.04,.06)
          if(path.nearest(path.at(s,side*(width(s)+5.2))).d>4){
            add('cloth',0x62645a,0,h+.09,-2.7,w,2.3,1,-Math.PI/2)
            add('cloth',canvas[(id+3)%6],0,h+.18,-4.42,w,1.15,1,-1.38)
          }
          for(let k=0;k<4;k++)add('box',0x656b6b,0,h+.05,-.8+k*.39,w,.028,.03)
        }
        const shade=canvas[(id*7+Math.floor(id/3))%6]
        add('panel',shade,0,1.3,-1.58,w,2.6,1,0,0,0,'rack')
        for(const side of [-1,1]){
          add('panel',shade,side*(w/2-.02),1.27,-.48,2.2,2.54,1,0,Math.PI/2,0,'rack')
          add('panel',shade,side*(w/2-.02),2.52,-.48,2.2,.16,1,0,Math.PI/2)
        }
        add('panel',shade,0,2.55,-1.55,w,.14,1)
        add(low?'panel':'box',0x87928f,0,h,-.37,w+.03,low?2.67:.09,2.67,low?Math.PI/2:0)
        add(low?'panel':'cloth',shade,0,h-.23,1.24,w+.05,1.49,1,-1.32)
        add(low?'panel':'cloth',shade,0,h-.5,1.95,w,.23,1)
        add(low?'panel':'box',iron,0,2.44,.7,w,.17,.19)
        add(low?'panel':'box',iron,-w/2,1.27,.72,.065,2.54,.065)
        if(!low)add('box',iron,0,h+.08,-1.35,w,.04,.05)
        if(!low){
          add('box',0x353835,0,2.56,.81,w,.025,.022)
          add('box',0x806744,-.87,.26,-.74,.54,.52,.56)
          add('box',0xceb892,-.8,.71,-.8,.36,.37,.39)
          if(id%9===0){
            add('box',0xc0bfb2,.74,2.02,-1.27,.85,.54,.42)
            add('disc',iron,.74,2.02,-1.05,.42,.05,.42,Math.PI/2)
          }
        }
        frame(pos,'closed:'+phase)
        add('panel',id%2?0x93978e:0x737e80,0,1.18,.69,w,2.36,1,0,0,0,'shutter')
        frame(pos,phase)
        goods(add,kind,id,low)
        add('panel',0xfff2da,0,2.35,.83,1.4,.052,1,0,0,0,'glow')
        frame(pos,'closing')
        for(let j=-2;j<=2;j++){
          add('panel',0xffefcb,j*.46,2.63+j*j*.02,1.3,.09,.12,1,0,0,0,'glow')
          if(j<2)add('panel',iron,j*.46+.23,2.7+(j*j+j)*.02,1.3,.47,.025,1,0,0,(j+.5)*.09)
        }
        if(id%5>=2){
          add('box',0xae8053,0,.32,1.04,.72,.64,.54)
          add('panel',0xf0d7bd,0,.47,1.32,.45,.09,1)
        }
        drips.push(path.at(s,side*(width(s)-1.08)).slice(0,2).concat(h-.6))
      }
      if(narrow && distance(path.at(s),tower)>8){
        frame(path.at(s))
        const gap=j%3===0?.22:.07
        add('box',0x8a9697,0,3.32,0,w-gap,.07,3.9)
        add('panel',0xf9e9c2,0,3.27,0,w-gap,3.7,1,Math.PI/2)
        if(j%3===0){
          add('panel',0xe7c583,0,.025,0,.15,2.1,1,-Math.PI/2)
          add('box',iron,0,3.35,-1.88,w,.065,.07)
        }
        add('box',iron,0,3.16,0,.07,.1,4)
        if(j%3===0){
          add('box',iron,0,2.98,0,.06,.38,.06)
          add('disc',iron,0,2.77,0,.25,.16,.25)
          for(let k=0;k<3;k++){
            const a=k*2.094
            add('box',0xc2c4b8,.32*Math.cos(a),2.74,.32*Math.sin(a),.49,.028,.14,0,-a,.1)
          }
        }
      }
    }
  }
  for(const side of [-1,1]){
    const line=stalls.filter(o=>o.s<274&&Math.cos(o.angle-path.at(o.s)[2])*side<0)
    for(let i=1;i<line.length;i++){
      const a=line[i-1],b=line[i],gap=b.s-a.s-(a.w+b.w)/2
      if(gap<.45)continue
      const u=a.s+a.w/2+gap/2
      const p=path.at(u,side*4.25)
      frame([p[0],p[1],p[2]])
      const w=Math.min(gap,5)
      for(let j=0;j<Math.ceil(w/1.8);j++){
        const size=w/Math.ceil(w/1.8)
        add('panel',canvas[i%6],(j+.5)*size-w/2,1.16,0,size,2.32,1,0,0,0,'rack')
      }
      add('box',iron,0,2.38,0,w,.12,.22)
      add('panel',canvas[i%6],0,2.49,0,w,.72,1,Math.PI/2)
      world.W.add(path.at(u-w/2,side*4.25),path.at(u+w/2,side*4.25),'stall')
    }
  }
  for(let i=0;i<24;i++){
    const a=i*Math.PI/12
    const pos=[tower[0]+10*Math.cos(a),tower[1]+10*Math.sin(a)]
    if(path.nearest(pos).d<4||stalls.some(t=>distance(pos,t.p)<2.7)||pos[0]<tower[0]-4&&pos[1]>tower[1]+1)continue
    frame([...pos,a+Math.PI/2])
    add('box',iron,0,1.36,0,.07,2.72,.07)
    add('pot',canvas[i%6],0,2.49,0,2.65,.48,2.65,Math.PI)
    add('panel',canvas[i%6],0,.69,0,2,.96,1,0,0,0,'rack')
    add('box',0xcab98f,0,1.16,0,2,.08,.9)
    for(let j=-2;j<=2;j++)add('pot',canvas[(i+j+6)%6],j*.38,1.35,0,.33,.34,.33)
    const edge=t=>[pos[0]-t*Math.sin(a),pos[1]+t*Math.cos(a)]
    world.W.add(edge(-1),edge(1),'stall')
  }
  return {stalls,drips}
}
