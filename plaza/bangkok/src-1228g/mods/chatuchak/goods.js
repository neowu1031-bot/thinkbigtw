const cream=0xffefce,wood=0x97603d,ink=0x254b6a,straw=0xd4a15c
const glazes=[0x76b7a9,0xe5c578,0xf6e6cf,0x588eaa,0xb65d42]
const denim=[0x2c455d,0x496381,0x8199af,0x334863]
const digits=['abcdef','bc','abdeg','abcdg','bcfg','acdfg','acdefg','abc','abcdefg','abcdfg']
const strokes=[[0,1,0],[1,.5,1],[1,-.5,1],[0,-1,0],[-1,-.5,1],[-1,.5,1],[0,0,0]]
function price(add,n){
  add('box',n%4?cream:0xffca37,.64,1.13,.58,.34,.21,.015,0,0,.08)
  for(const [i,d] of [...String(n)].entries()){
    for(const seg of digits[d]){
      const [x,y,v]=strokes[seg.charCodeAt(0)-97]
      add('panel',0x362826,.56+i*.073+x*.025,1.123+y*.06,.589,
        v?.011:.051,v?.061:.012,1,0,0,v?-.13:.08)
    }
  }
}

export function goods(add,kind,id,low){
  const color=glazes[id%5]
  const row=low?2:4
  const shelves=kind==='ceramic'?5:low?2:3
  for(let j=0;j<shelves;j++){
    const y=.13+j*(kind==='ceramic'?.49:.68)
    const z=kind==='ceramic'?-.53:-.99
    if(!low||kind==='ceramic')add('box',wood,0,y,z,2.24,.045,.43)
    for(let i=0;i<(low?3:6);i++){
      const x=(i-(low?1:2.5))*(low?.69:.36)
      const tint=glazes[(id+i+j)%5]
      if(kind==='ceramic'){
        const pot=(i+j)%3===0
        add(low?'box':pot?'pot':'disc',tint,x,y+(pot?.19:.09),z,.34,pot?.35:.13,.34)
        if(!pot&&!low)for(let k=0;k<2;k++)
          add('disc',glazes[(i+j+k)%5],x,y+.17+k*.045,z,.35,.034,.35)
      }else if(!low||i===j%3){
        add('panel',tint,x,y+.17,z,.32,.29,.36)
        if(!low)add('panel',glazes[(i+j+2)%5],x,y+.36,z,.31,.09,.32)
      }
    }
  }
  if(kind==='plant'){
    for(let i=0;i<row;i++){
      const x=(i-(row-1)/2)*.45
      add('pot',0xb76042,x,.29,.5,.43,.58,.43)
      for(let k=0;k<(low?4:9);k++){
        const a=k*2.4
        add('leaf',k%2?0x477436:0x83a443,x+.17*Math.sin(a),.72+k*.047,
          .5+.16*Math.cos(a),.19,.65,.12,0,a,Math.sin(a)*.85)
      }
      if(!low)add('ball',0xc86c9e,x,1.24,.5,.15,.14,.15)
    }
    return
  }
  const clothing=kind==='denim'||kind==='bag'||kind==='hat'
  if(clothing){
    add(low?'panel':'box',wood,0,2.13,.05,2.3,.045,.05)
    for(let i=0;i<row;i++){
      const x=(i-(row-1)/2)*.43
      if(kind==='hat'){
        add('disc',straw,x,1.65,.18,.76,.045,.76,Math.PI/2)
        add('pot',0xb68040,x,1.65,.32,.44,.25,.44,Math.PI/2)
        if(!low)add('disc',wood,x,1.65,.23,.46,.06,.46,Math.PI/2)
      }else if(kind==='bag'){
        add(low?'panel':'box',straw,x,1.52,.12,.39,.45,.16)
        if(!low)add('rim',wood,x,1.84,.12,.31,.39,.07)
        if(!low)for(let j=0;j<6;j++)add('panel',wood,x,1.35+j*.065,.202,.39,.016,1)
      }else{
        const blue=denim[(id+i)%4]
        add(low?'panel':'cloth',blue,x,1.57,.13,.39,.91,1)
        for(const side of [-1,1]){
          add(low?'panel':'cloth',blue,x+side*.19,1.34,.16,.17,.77,1,0,0,side*.15)
          if(!low)add('panel',0x6e88a2,x+side*.105,1.69,.18,.12,.14,1)
        }
      }
    }
  }
  add(low?'panel':'box',kind==='ice'?cream:wood,0,.46,.26,2.18,.89,.65)
  add(low?'panel':'box',cream,0,.91,.26,2.22,.04,.71,low?Math.PI/2:0)
  if(kind==='ice'||kind==='juice'){
    for(const side of [-1,1]){
      add('disc',0x393939,side*.85,.17,.59,.31,.07,.31,Math.PI/2)
      add('disc',cream,side*.85,.17,.635,.17,.03,.17,Math.PI/2)
    }
  }
  if(!low || id%4===0)price(add,[40,60,80,120,250][id%5])
  for(let i=0;i<row;i++){
    const x=(i-(row-1)/2)*.4
    if(kind==='ceramic'){
      const glaze=glazes[(id+i)%5]
      add('pot',glaze,x,1.05,.34,.33,.21,.33)
      add('disc',ink,x,1.16,.34,.29,.01,.29)
      if(!low){
        add('rim',cream,x,1.16,.34,.34,.34,.22,Math.PI/2)
        add('disc',cream,x,1.53,-.12,.38,.05,.38,Math.PI/2)
        for(let k=0;k<6;k++){
          const a=k*Math.PI/3
          add('leaf',glaze,x+.09*Math.cos(a),1.53+.09*Math.sin(a),-.084,.11,.06,.02,0,0,a)
        }
      }
    }else if(kind==='juice'){
      add('pot',i%2?0xff841f:0xffcc46,x,1.06,.42,.15,.24,.15)
      add('disc',cream,x,1.185,.42,.16,.02,.16)
      add('box',0x80bdaa,x,1.24,.42,.012,.14,.012,0,0,.25)
      if(!low)add('ball',0xed8124,x,1.03,.09,.18,.18,.18)
    }else if(kind==='ice'){
      add('pot',0x673620,x,1.01,.3,.27,.15,.27)
      add('ball',cream,x,1.12,.3,.19,.16,.19)
      if(!low)add('ball',0xf4dbaf,x+.07,1.17,.32,.11,.12,.11)
    }else{
      for(let j=0;j<(low?2:4);j++)
        add('box',kind==='denim'?denim[(j+i)%4]:glazes[(id+j)%5],x,.97+j*.065,.26,.35,.06,.44,0,j*.04)
    }
  }
  if(kind==='ceramic'){
    add('box',wood,0,1.31,-.2,2.22,.045,.38)
    add('pot',color,-.8,1.59,-.21,.43,.52,.43)
    add('box',ink,.8,1.6,-.2,.05,.55,.05)
    add('pot',cream,.8,1.91,-.2,.24,.31,.44,Math.PI)
    add('disc',cream,.8,1.77,-.2,.38,.04,.38,0,0,0,'glow')
  }
}
