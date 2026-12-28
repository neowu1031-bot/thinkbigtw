import * as T from 'three'

const zone=28800000, minGap=.4
export function relative(ms){
  const year=new Date(ms+zone+183*86400000).getUTCFullYear()
  return {year,s:(ms+zone-Date.UTC(year,0,1))/1000}
}

export async function calibrate(){
  let lo=-Infinity,hi=Infinity
  for(let i=0;i<5;i++){
    try{
      const a=Date.now()
      const response=await fetch(new URL('../index.html?clock='+a,import.meta.url),
        {method:'HEAD',cache:'no-store',signal:AbortSignal.timeout(4000)})
      const b=Date.now(),d=Date.parse(response.headers.get('date'))
      if(response.ok && Number.isFinite(d) && !(+response.headers.get('age')>0) && b-a<3000){
        const l=Math.max(lo,d-b),h=Math.min(hi,d+1000-a)
        if(l<=h){lo=l;hi=h}
      }
    }catch{break}
    await new Promise(resolve=>setTimeout(resolve,230))
  }
  return Number.isFinite(lo)?(lo+hi)/2:0
}

export function fits(times,x){
  if(times.includes(x))return true
  const sorted=[...times,x].sort((a,b)=>a-b),i=sorted.indexOf(x)
  if(x-sorted[i-1]<minGap || sorted[i+1]-x<minGap)return false
  for(let j=Math.max(0,i-3);j<=i;j++)if(sorted[j+3]-sorted[j]<1.12)return false
  return true
}

export const cues=[
 [0,'burst',0xff263c],[8,'crown',0xffefd1],[16,'arrow',0xfff4dd],
 [25,'willow',0xffbb43],[34,'flower',0xff4251],[42,'stars',0x95caff],
 [48,'arch',0xa68aff],[60,'silver',0xedfaff],[68,'left',0xffca80],
 [75,'right',0xffca80],[82,'burst',0xff448e],[90,'middle',0x7fffe8],
 [98,'roll',0xffedbb],[106,'crown',0xfff5db],[114,'stars',0x89caff],
 [124,'willow',0xffbd55],[133,'flower',0xff4655],[142,'arrow',0xfff4de],
 [151,'burst',0x45ff93],[159,'arch',0x9372ff],[167,'left',0xffdc88],
 [175,'right',0xffdc88],[183,'silver',0xf3f9ff],[191,'stars',0x88caff],
 [200,'middle',0xffa758],[207,'roll',0xffecab],[215,'burst',0xff283d],
 [219,'flower',0x51ff93],[223,'willow',0xffbd46],[227,'arch',0x967aff],
 [231,'silver',0xfff6de],[235,'final',0xffe3a0],[248,'ash',0x798391]
].map(([t,type,color],i)=>({t,type,color,i}))
const clamp=x=>Math.min(1,Math.max(0,x))
const smooth=x=>clamp(x)**2*(3-2*clamp(x))
const weight=(s,c)=>smooth((s-c.t+.35)/.7)*smooth(((cues[c.i+1]?.t??Infinity)-s+.35)/.7)
const strength=c=>({ash:0,stars:.09,crown:.16,left:.24,right:.24,roll:.14,middle:.32,willow:.52,flower:.56,arrow:.44,arch:.45,final:.65}[c.type]??1)
export function intensity(s){
  let power=0
  for(const c of cues)power+=weight(s,c)*strength(c)
  return power*smooth(s/.7)
}
function palette(s){
  let color=0
  for(let shift=0;shift<=16;shift+=8){
    let value=0
    for(const c of cues)value+=weight(s,c)*(c.color>>shift&255)
    color|=Math.round(value)<<shift
  }
  return color
}
export function frameTower(cam,x,z){
  cam.position.set(x-1100,310,z)
  const span=390+20*smooth((cam.aspect-.48)/.32)
  cam.lookAt(x,307,z)
  cam.fov=2*Math.atan(span/1100)*180/Math.PI
  cam.updateProjectionMatrix()
}
function random(seed){
  let v=Math.imul(seed+23,0x9e3779b1)
  v^=v>>>16
  v=Math.imul(v,0x85ebca6b)
  return (v>>>0)/4294967296
}
function enabled(type,l,b){
  if(type==='crown'||type==='final')return l===8
  if(l===8||type==='ash')return false
  if(type==='middle')return l>=3&&l<=5
  if(type==='left'||type==='roll')return b===1
  return type!=='right'||b===-1
}
export function particles(s,quiet,limit,emit,wind){
  if(s<0||s>=258)return
  if(quiet&&s<248)s=235.5
  const power=intensity(s),color=palette(s)
  let count=0
  // Six cohorts per side and floor. Sample the earlier cue even after a seek.
  for(let l=0;l<8;l++)for(let b=-1;b<=1;b+=2)for(let j=0;j<6;j++){
    const seed=32*l+8*b+j
    const age=(s+(j+random(seed)) * 3)%18
    const birth=s-age
    if(birth<0||birth>=248)continue
    let c=cues[0]
    while(cues[c.i+1].t<=birth)c=cues[c.i+1]
    if(!enabled(c.type,l,b)&&!(l===7&&enabled(c.type,8,b)))continue
    const gain=strength(c)*smooth(age/2)*smooth((18-age)/6)*smooth((258-s)/10)
    const drift=age*(wind?.y??.8)*5
    const z=b*(29+age*1.5+random(seed+22)*30)+drift
    const y=147.7+l*34.7+age*5+random(seed+9)*43
    if(count++>=limit)return
    emit(-12,y,z,(32+age*2.5)*(.6+random(seed+14)),color,gain*(quiet?.04:.17),random(seed),power,0,-1)
  }
  const density=limit<4000?.6:1
  for(const c of cues){
    const type=c.type,t=s-c.t
    const fade=weight(s,c)*smooth(s/.7)*(quiet?.42:1)
    if(!fade||type==='ash')continue
    const crown=type==='final'||type==='crown'
    const finale=type==='final'
    const sides=type==='left'||type==='right'||type==='roll'
    const lines=Math.round(density*(finale?128:crown?72:type==='middle'?22:sides?16:18))
    for(let l=0;l<=8;l++)for(let b=-1;b<=1;b+=2){
      if(!enabled(type,l,b)&&!(type==='middle'&&l===2))continue
      const h=crown?508:147.7+l*34.7
      const phase=(t+4-l*.43)%4
      const gain=fade*(type==='arrow'||type==='roll'?.74+.26*Math.cos(phase*1.57):1)
      if(type==='arch'){
        // Overlapping tangent segments, sampled by arc length.
        const n=Math.round(96*density)
        for(let k=0;k<n;k++){
          const u=(l+k/n)/8
          const angle=Math.max(0,u-.65)*Math.PI/2/.35
          const y=122+Math.min(u,.65)*516+115*Math.sin(angle)
          const z=b*115*Math.cos(angle)
          const tail=.5+.5*Math.cos(u*6.28-t*.8)
          if(count++>=limit)return
          emit(-30,y,z,2.1,c.color,gain*(1-tail*.55),0,Math.cos(angle),-b*Math.sin(angle),tail*.34)
          if(k%17===0){
            const drift=random(k+19*l)*16
            if(count++>=limit)return
            emit(-30,y-drift,z+b*drift*.6,2,c.color,gain*.6,0,-1,b*.6,.64)
          }
        }
        continue
      }
      for(let r=0;r<lines;r++){
        const seed=c.i*4096+l*320+(b+1)*72+r
        const a=random(seed)
        const delay=random(seed+1)*.25
        const life=.85+random(seed+2)*.7
        const u=((t-delay)%life+life)%life
        const speed=.8+.38*random(seed+3)
        const length=(.74+.26*Math.sin(u*Math.PI))*speed*(type==='stars'?.3:type==='flower'?.6:1)
        const shine=gain*smooth((t-delay)/.12)*(.66+.34*Math.sin(u*Math.PI))
        const angle=crown?a*1.48+.09:type==='arrow'?.15+.25*a:
          type==='willow'?.55+.68*a:.11+random(seed+5)*.95
        const vz=b*(crown?(finale?176:136)*Math.sin(angle):type==='silver'?56:104*Math.cos(angle))
        const vy=crown?105+random(seed+6)*115:type==='silver'?166:32+90*Math.sin(angle)
        const gravity=crown?105:type==='willow'?126:type==='arrow'?30:74
        const origin=crown?0:b*25
        const scatter=type==='stars'||type==='flower'
        const baseY=scatter?h+random(seed+8)*24-12:h
        const offset=scatter?b*(35+random(seed+9)*45):origin
        const x=crown?0:random(seed+7)*44-22
        const tint=type==='flower'&&r%2?0x5aff94:c.color
        const steps=crown?6:type==='willow'||type==='silver'?5:4
        for(let k=0;k<steps;k++){
          const f=(k+.5)/steps
          const d=f*length
          const v=vy-2*gravity*d
          if(count++>=limit)return
          emit(x,baseY+vy*d-gravity*d*d,offset+vz*d,
            Math.hypot(v,vz)*length*.61/steps,tint,shine,0,v,vz,f)
        }
      }
    }
  }
}

export function copy(s,year,zh){
  const n=Math.max(0,Math.ceil(-s))
  const timer=[Math.floor(n/3600),Math.floor(n/60)%60,n%60].map(v=>String(v).padStart(2,'0')).join(':')
  return [
    s<0?(zh?'離 '+year+' 還有 ':'Time until '+year+' ')+timer:
      s<249?(zh?'新年快樂':'Happy New Year'):(zh?'願新的一年平安':'Wishing you peace in the new year'),
    zh?'跨年示意動畫，非現場直播或官方活動。Think BIG 製作，與台北 101、臺北市政府無合作或授權關係。':'Illustrative New Year animation, not live or an official event. Made by Think BIG; not affiliated with or authorised by Taipei 101 or the Taipei City Government.'
  ]
}

export function placeBoard(board,cam,tower){
  const angle=Math.atan2(cam.position.z-tower.z,cam.position.x-tower.x)
  const face=.022+Math.round((angle-.022)/(Math.PI/2))*Math.PI/2
  board.position.set(tower.x+24.5*Math.cos(face),board.position.y,tower.z+24.5*Math.sin(face))
  board.quaternion.copy(cam.quaternion)
}

function makeBoards(){
  return ['2027','新','年','快','樂'].map((text,i)=>{
    const canvas=document.createElement('canvas')
    canvas.width=256
    canvas.height=192
    const ctx=canvas.getContext('2d')
    ctx.fillStyle='#101626'
    ctx.fillRect(0,0,256,192)
    ctx.fillStyle='#fff4d6'
    ctx.font='900 '+(i?174:112)+'px "PingFang TC", "Noto Sans TC", sans-serif'
    ctx.textAlign='center'
    ctx.textBaseline='middle'
    ctx.fillText(text,128,99,242)
    const map=new T.CanvasTexture(canvas)
    map.colorSpace=T.SRGBColorSpace
    const board=new T.Mesh(new T.PlaneGeometry(40,30),new T.MeshBasicMaterial({
      map,transparent:true,depthTest:false,depthWrite:false,toneMapped:false,fog:false
    }))
    board.position.y=128.55+(7-i)*34.7
    board.visible=false
    board.renderOrder=1000
    return board
  })
}

// Capture the view once per launch. Positions stay fixed through turns.
function skyBursts(s,emit,quiet,cam,points,launches){
  const cycle=Math.floor(s/3)
  if(launches.cycle!==cycle){
    launches.clear()
    launches.cycle=cycle
  }
  const projection=cam.projectionMatrix.elements
  for(let slot=0;slot<2;slot++){
    const age=s-cycle*3-slot*.55
    if(age<0||age>=2.45)continue
    const id=cycle*2+slot,style=id%4
    if(!launches.has(slot)){
      const heading=cam.getWorldDirection(new T.Vector3())
      const yaw=Math.atan2(heading.x,-heading.z)+(slot?1:-1)*Math.atan(.48/projection[0])
      const pitch=(slot?18:14)*Math.PI/180
      const distance=180+80*random(id+23)
      const direction=new T.Vector3(Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),-Math.cos(yaw)*Math.cos(pitch))
      const center=cam.position.clone().addScaledVector(direction,distance).sub(points.position)
      const depth=distance*direction.dot(heading)
      const radius=depth*(slot ? .42 : .44)/projection[0]
      const right=new T.Vector3(1,0,0).applyQuaternion(cam.quaternion)
      const up=new T.Vector3(0,1,0).applyQuaternion(cam.quaternion)
      launches.set(slot,{center,radius,right,up})
    }
    const {center,radius,right,up}=launches.get(slot)
    const color=[0xffbf48,0xff394a,0x9edaff,0xffdc87][style]
    const fade=smooth(age/.45)*smooth((2.45-age)/1.3)*smooth((248-s)/.9)
    const willow=style===3
    const velocity=new T.Vector3()
    for(let i=0;i<450;i++){
      const ray=Math.floor(i/5),trail=i%5
      const angle=ray*Math.PI/45+random(ray+id)*.05
      const speed=.78+.22*random(ray+id*97)
      const t=Math.max(0,age-trail*(willow ? .12 : .06))
      const r=radius*speed*(1-Math.exp(-2.6*t))
      velocity.copy(right).multiplyScalar(Math.cos(angle)).addScaledVector(up,Math.sin(angle))
      const drop=(willow?4:1.4)*t*t
      const alpha=fade*(1-trail*.15)*(quiet ? .45 : style===1 ? .78 : 1)
      emit(center.x+velocity.x*r,center.y+velocity.y*r-drop,center.z+velocity.z*r,
        radius*.055,color,alpha,velocity.x,velocity.y-(willow ? .45 : .12)*t,velocity.z,age/3)
    }
  }
}

export function start(app,mode){
  const {scene,cam,tower}=app
  const launches=new Map()
  const limit=app.phone?3600:4200
  const geometry=new T.InstancedBufferGeometry()
  geometry.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3))
  geometry.setIndex([0,1,2,0,2,3])
  const buffer=new T.InstancedInterleavedBuffer(new Float32Array(limit*12),12)
  buffer.setUsage(T.DynamicDrawUsage)
  for(const [name,size,offset] of [['center',3,0],['radius',1,3],['tint',4,4],['motion',4,8]])
    geometry.setAttribute(name,new T.InterleavedBufferAttribute(buffer,size,offset))
  const boards=makeBoards()
  scene.add(...boards)
  const material=new T.ShaderMaterial({
    transparent:true,depthWrite:false,uniforms:{pixelScale:{value:1},skyOnly:{value:false}},
    vertexShader:`
      uniform float pixelScale;
      attribute float radius;
      uniform bool skyOnly;
      attribute vec3 center;
      attribute vec4 tint,motion;
      varying vec4 light;
      varying vec2 uvLocal;
      varying float age;
      varying vec2 variation;
      void main(){
        vec4 p=modelViewMatrix*vec4(center,1.);
        vec2 v=(mat3(modelViewMatrix)*motion.xyz).xy;
        vec2 axis=normalize(v+vec2(.001,0.));
        vec2 crossAxis=vec2(-axis.y,axis.x);
        float pixel=max(1.,-p.z)/pixelScale;
        age=motion.w; variation=motion.xy;
        uvLocal=position.xy;
        if(age<0.)p.xy+=uvLocal*radius;
        else p.xy+=axis*uvLocal.x*radius+crossAxis*uvLocal.y*(skyOnly?pixel*1.65:max(pixel*.65,1.2));
        gl_Position=projectionMatrix*p;
        light=tint;
      }`,
    fragmentShader:`

      varying vec4 light;
      varying vec2 uvLocal;
      varying float age;
      varying vec2 variation;
      void main(){
        float r=dot(uvLocal,uvLocal);
        if(age<0.){
          vec2 uv=uvLocal+variation.x*7.;
          float cloud=0.;
          for(int i=0;i<5;i++){
            vec2 cell=floor(uv);
            vec2 f=smoothstep(0.,1.,fract(uv));
            vec4 v=fract(sin(dot(cell,vec2(41.,73.))+vec4(0.,41.,73.,114.))*4375.);
            cloud+=mix(mix(v.x,v.y,f.x),mix(v.z,v.w,f.x),f.y)*exp2(-float(i));
            uv=mat2(1.6,1.2,-1.2,1.6)*uv;
          }
          float fade=1.-smoothstep(.02,.98,r);
          gl_FragColor=vec4(mix(vec3(.48),light.rgb,.32),light.a*fade*cloud);
        }else{
          float tail=clamp(age+.16*uvLocal.x,0.,1.);
          float width=1.-tail*.76;
          float line=1.-smoothstep(0.,width,abs(uvLocal.y));
          gl_FragColor=vec4(mix(light.rgb,vec3(1.,.93,.78),.23*(1.-tail)),
            light.a*line*(1.-tail*.8)*(1.-smoothstep(.72,1.,abs(uvLocal.x))));
        }
      }`
  })
  const points=new T.Mesh(geometry,material)
  points.position.set(tower.x,0,tower.z)
  points.frustumCulled=false
  points.renderOrder=100
  scene.add(points)
  const panel=document.createElement('aside')
  const title=document.createElement('div'),note=document.createElement('small')
  const watch=document.createElement('button')
  watch.style.pointerEvents='auto'
  const flight=document.createElement('a')
  flight.href='../bangkok/'
  flight.textContent='飛曼谷，再跨一次 Fly to Bangkok and do it again'
  flight.className='nye-panel'
  flight.style.cssText='position:fixed;bottom:calc(72px + env(safe-area-inset-bottom));left:50%;transform:translateX(-50%);width:max-content;max-width:92vw;box-sizing:border-box;padding:12px;min-height:44px;text-align:center;color:white;background:#20324c;border:1px solid #bacde5;border-radius:10px;font-size:14px;z-index:101;pointer-events:auto'
  flight.hidden=true
  panel.append(title,watch,note)
  note.style.display='block'
  document.body.append(panel,flight)
  const reduced=matchMedia('(prefers-reduced-motion: reduce)')
  let offset=0,focus=false,used=0,last=''
  calibrate().then(v=>offset=v)
  const emit=(x,y,z,size,color,alpha,vx,vy,vz,u)=>{
    const a=buffer.array,j=used++*12
    a[j]=x;a[j+1]=y;a[j+2]=z;a[j+3]=size
    a[j+4]=(color>>16)/255;a[j+5]=(color>>8&255)/255;a[j+6]=(color&255)/255;a[j+7]=alpha
    a[j+8]=vx;a[j+9]=vy;a[j+10]=vz;a[j+11]=u
  }
  const style=document.createElement('style')
  style.textContent='body.nye-view>:not(canvas):not(.nye-panel){display:none!important}'
  document.head?.append(style)
  panel.className='nye-panel'
  const wash=app.wash,skyTint=new T.Color()
  let saved=null,event=false,year,s
  function clear(){
    focus=false
    document.body.classList?.remove('nye-view')
    if(saved){cam.copy(saved);saved=null;app.view?.(false)}
  }

  watch.onclick=()=>{
    if(focus){clear();return}
    if(mode==='sky')return
    app.stop()
    saved=cam.clone()
    focus=true
    app.view?.(true)
    document.body.classList.add('nye-view')
  }
  function tick(){
    if(mode==='off'){event=false;if(focus)clear();return}
    const time=relative(Date.now()+offset)
    year=time.year
    s=time.s
    event=mode!=='off'&&s>=-60&&s<(mode==='sky'?248:258)
    if(focus&&(mode==='off'||mode==='sky'))clear()
  }
  return {
    get event(){return event},get notice(){return copy(s,year,app.zh())[1]},
    get focused(){return focus},setMode(value){mode=value;tick()},tick,
    frame(){
      if(s===undefined)tick()
      const sky=mode==='sky'
      const active=mode!=='off'&&s>=-21600&&s<86400
      panel.hidden=!active
      flight.hidden=mode!=='full'||s<60||s>=3600
      points.visible=active&&s>=0&&(!sky||s<248)
      material.uniforms.skyOnly.value=sky
      material.depthTest=!sky
      if(app.beacon)app.beacon.visible=!active||sky
      if(!active)for(const board of boards)board.visible=false
      if(!active){app.light?.value.set(0,0,0,0);if(focus)clear();if(wash)wash.value.w=0;return}
      const zh=app.zh(),still=app.still()
      if(!still)clear()
      const [line,notice]=copy(s,year,zh)
      if(last!==notice){last=notice;note.textContent=notice}
      note.style.cssText='display:block;flex:1 0 100%;min-width:0;text-align:center;white-space:normal;font-size:clamp(9px,2.55vw,12px);line-height:1.25;overflow-wrap:anywhere'
      watch.style.cssText='pointer-events:auto;white-space:nowrap;font-size:12px;min-height:44px;padding:5px 9px;border:1px solid #bacde5;border-radius:9px;color:white;background:#20324c'
      watch.hidden=!still||sky
      watch.textContent=focus?(zh?'返回街景':'Street view'):(zh?'看煙火':'Watch fireworks')
      const big=s>=-10&&s<0
      const lastFive=big&&s>=-5
      const scale=lastFive&&!reduced.matches?1+.055*smooth((Math.ceil(-s)+s)/.3):1
      title.hidden=focus&&!big&&!(s>=0&&s<1)
      const size=lastFive?'min(42vw,52vh)':'min(22vw,35vh)'
      title.style.cssText=big?'position:fixed;left:50%;top:50%;transform:translate(-50%,-50%) scale('+scale+');font:bold '+size+' sans-serif;text-shadow:0 2px 16px #000':''
      const message=big?String(Math.ceil(-s)):line
      if(title.textContent!==message)title.textContent=message
      panel.style.cssText=focus?'position:fixed;bottom:8px;background:#09162af2;border-radius:10px;padding:4px 6px;left:8px;right:8px;color:white;display:flex;flex-wrap:wrap;align-items:center;justify-content:center;gap:4px 8px;text-shadow:0 1px 4px black;z-index:100;pointer-events:none':'position:fixed;top:15%;left:8px;max-width:calc(100vw - 30px);color:white;background:#142033db;padding:7px;z-index:8;pointer-events:none'
      if(sky){
        const sign=document.getElementById?.('sign')
        const bottom=sign?.getBoundingClientRect().bottom||0
        panel.style.top=Math.max(112,bottom+8)+'px'
        panel.style.right='118px'
        panel.style.maxWidth='none'
        note.style.fontSize='clamp(11px,3vw,14px)'
        if(!big)title.style.cssText='position:fixed;top:48%;left:50%;transform:translate(-50%,-50%);width:94vw;text-align:center;font:bold clamp(24px,8vw,54px) sans-serif;text-shadow:0 2px 8px black,0 0 16px black'
        const barBottom=panel.getBoundingClientRect?.().bottom||0
        title.style.top='max(50%, '+(barBottom+8)+'px + '+(big?'min(26vh,23vw)':'6vw')+')'
      }else launches.clear()
      if(focus)frameTower(cam,tower.x,tower.z)
      const quiet=mode==='quiet'||reduced.matches
      const power=quiet?.28*smooth(s/.7)*smooth((248-s)/.7):intensity(s)
      const tint=palette(quiet&&s<248?235:s)
      const level=smooth((s-1)/3)
      for(const board of boards){
        board.visible=!sky&&points.visible&&level>0
        if(board.visible){
          placeBoard(board,cam,tower)
          board.material.opacity=level*(1-.3*smooth((power-.3)/.35))
        }
      }
      app.light?.value.set(sky?0:power,sky?0:level,sky?0:1,0)
      if(focus)app.sky?.value.set(0x050b19).lerp(skyTint.set(tint),power*.038)
      if(wash){
        wash.value.w=sky?0:power
        wash.value.z=tint
      }
      material.uniforms.pixelScale.value=(app.canvas.height||844)*cam.projectionMatrix.elements[5]*.5
      if(points.visible){
        used=0
        if(sky)skyBursts(s,emit,quiet,cam,points,launches)
        else if(s<258)particles(s,quiet&&s<248,limit-16,emit,app.wind)
        geometry.instanceCount=used
        buffer.needsUpdate=true
      }
    }
  }
}
