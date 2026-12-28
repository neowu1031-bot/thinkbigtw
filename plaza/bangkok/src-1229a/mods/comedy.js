import * as T from "three"
const stories = [
 [
  "珍珠從杯底跳出",
  "珍珠下班",
  "我點微糖，你怎麼微逃？",
  "Pearl on break",
  "I ordered less sugar, not less boba."
 ],
 [
  "雨傘翻成碗",
  "雨天加大",
  "老闆，這碗不用加湯。",
  "Rain refill",
  "Hold the soup, please."
 ],
 [
  "飯糰打卡跳起",
  "糯米上班族",
  "今天又黏到最後一班。",
  "Sticky shift",
  "Stuck on the late shift again."
 ],
 [
  "小籠包掀蓋",
  "蒸籠電梯",
  "樓上也是一籠。",
  "Dumpling lift",
  "Next floor, more dumplings."
 ],
 [
  "拖鞋倒退滑行",
  "反向通勤",
  "我有走啊，腳在休息。",
  "Reverse commute",
  "I’m walking. My feet are on break."
 ],
 [
  "橘子排隊轉身",
  "排隊買橘子",
  "前面那顆，你也是來買自己的嗎？",
  "Orange queue",
  "You here to buy yourself too?"
 ],
 [
  "鴿子舉牌",
  "鴿子里長",
  "全票通過，午餐吃麵包。",
  "Pigeon council",
  "Motion passed. Bread for lunch."
 ],
 [
  "吐司變公事包",
  "早餐打卡",
  "今天的會議夾蛋。",
  "Toast office",
  "Today’s meeting comes with egg."
 ],
 [
  "豆漿冒泡",
  "豆漿早班",
  "都幾點了，還在搖我。",
  "Soy shift",
  "Still shaking me at this hour?"
 ],
 [
  "地瓜翻面",
  "烤地瓜翻身",
  "這面已經熟了啦。",
  "Sweet potato flip",
  "This side’s done!"
 ],
 [
  "氣球繞回原位",
  "氣球帶路",
  "捷徑就是再走一次。",
  "Balloon shortcut",
  "The shortcut is doing it twice."
 ],
 [
  "紙袋長腳跳舞",
  "外帶自己",
  "內用的我先走了。",
  "Takeaway bag",
  "I was eating in. Now I’m leaving."
 ],
 [
  "椰子戴墨鏡",
  "椰子放假",
  "吸管都插好了，還要我上班？",
  "Coconut holiday",
  "Straw’s in. You still expect me to work?"
 ],
 [
  "拖鞋合成一雙左腳",
  "左腳特賣",
  "右腳去隔壁問。",
  "Left shoe sale",
  "Try next door for the right one."
 ],
 [
  "芒果跳上糯米",
  "芒果報時",
  "現在是糯米飯時間。",
  "Mango o’clock",
  "It’s sticky rice time."
 ],
 [
  "碗套碗",
  "碗裡有碗",
  "老闆，這個算幾人份？",
  "Bowl within a bowl",
  "How many does this serve?"
 ],
 [
  "冰塊滑行",
  "冰塊逃班",
  "再慢一點就變水了。",
  "Ice on the run",
  "Any slower and I’m water."
 ],
 [
  "辣椒跳舞",
  "微辣",
  "我只有微微冒熱氣。",
  "Just a little spicy",
  "I’m only steaming a little."
 ],
 [
  "香蕉剝皮",
  "香蕉換季",
  "這件外套穿太熟了。",
  "Banana season",
  "This jacket is getting a bit ripe."
 ],
 [
  "水果擠上小車",
  "水果共乘",
  "司機，水果說它也要靠窗。",
  "Fruit pool",
  "Driver, the fruit wants a window seat too."
 ],
 [
  "飲料袋滑行",
  "泰奶散步",
  "我有袋子，自己走。",
  "Thai tea to go",
  "I’ve got a bag. I’ll walk."
 ],
 [
  "橘子旋轉",
  "橘子塞車",
  "前面那顆怎麼又停了？",
  "Orange traffic",
  "Why’s the one up front stopping again?"
 ],
 [
  "雨傘翻面",
  "雙人傘",
  "一人一半，怎麼都在我這邊？",
  "Shared umbrella",
  "Half each. Why’s it all on my side?"
 ],
 [
  "魚躍出水面",
  "魚搭船",
  "游過去太累了。",
  "Fish ferry",
  "Swimming is too much work."
 ]
]
const types = 'tea umbrella rice bun shoes orange pigeon toast soy potato balloon bag coconut shoes mango bowl ice chili banana tuk tea orange umbrella fish'.split(' ')
const triggers = 'look side time tap follow push look side time tap follow push look side time tap follow push tap look follow push side look'.split(' ')
const spots = {
 chatuchak:{entry:12,east:13,clock:14,ceramics:15},
 khaosan:{east:16,mid:17,west:18},
 chitlom:{c1:19,c2:20,c3:21,c4:22,c5:19},
 riverside:{river:23}
}
const tau = Math.PI*2
const distance = (a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
const step = (p,a,d)=>({x:p.x+Math.cos(a)*d,z:p.z+Math.sin(a)*d})
const ink='#322b43', cream='#fff8d6', gold='#ffbd32', red='#fe5146', green='#52ba89', blue='#60c9ef'

function models(scene,cam){
 const star=new T.Shape()
 for(let i=0;i<10;i++){
  const a=i*Math.PI/5,r=i%2?.23:.45
  star[i?'lineTo':'moveTo'](r*Math.sin(a),r*Math.cos(a))
 }
 star.closePath()
 const shapes={
  ball:new T.SphereGeometry(.5,10,7),
  box:new T.BoxGeometry(1,1,1,3,3,3),
  cup:new T.CylinderGeometry(.5,.39,1,12),
  cone:new T.CylinderGeometry(.06,.5,1,12),
  star:new T.ExtrudeGeometry(star,{depth:.09,bevelSegments:1,bevelSize:.035,bevelThickness:.025})
 }
 const pos=shapes.box.attributes.position
 const point=new T.Vector3(),inner=new T.Vector3()
 for(let i=0;i<pos.count;i++){
  point.fromBufferAttribute(pos,i)
  inner.copy(point).clampScalar(-.36,.36)
  point.sub(inner).normalize().multiplyScalar(.14).add(inner)
  pos.setXYZ(i,point.x,point.y,point.z)
 }
 shapes.box.computeVertexNormals()
 const material=new T.MeshStandardMaterial({roughness:.8})
 const batches={}
 const dummy=new T.Object3D(),color=new T.Color()
 const shade=new T.MeshBasicMaterial({transparent:true,opacity:.19,depthWrite:false})
 for(const [id,geometry] of Object.entries({...shapes,shadow:shapes.ball})){
  const mesh=new T.InstancedMesh(geometry,id==='shadow'?shade:material,384)
  mesh.count=0
  mesh.frustumCulled=false
  mesh.castShadow=mesh.receiveShadow=id!=='shadow'
  batches[id]=mesh
  scene.add(mesh)
 }
 function part(id,tint,x,y,z,w,h,d,angle=0){
  const mesh=batches[id]
  if(mesh.count>=mesh.instanceMatrix.count)return
  dummy.position.set(x,y,z).multiplyScalar(size).applyQuaternion(root.quaternion).add(root.position)
  dummy.quaternion.copy(root.quaternion)
  dummy.rotateZ(angle)
  dummy.scale.set(w,h,d).multiplyScalar(size)
  dummy.updateMatrix()
  mesh.setMatrixAt(mesh.count,dummy.matrix)
  mesh.setColorAt(mesh.count++,color.set(tint))
 }
 const root=new T.Object3D()
 let size=1
 function prop(type,p,height,scale,angle=0,after=false){
  size=scale
  root.position.set(p.x,.018,p.z)
  root.rotation.set(0,0,0)
  part('shadow',ink,0,0,0,.95,.012,.65)
  root.position.y=height
  root.rotation.set(0,Math.atan2(cam.position.x-p.x,cam.position.z-p.z),angle,'YXZ')
  const ball=(c,x,y,z,w,h=w,d=w,a=0)=>part('ball',c,x,y,z,w,h,d,a)
  const box=(c,x,y,z,w,h,d,a=0)=>part('box',c,x,y,z,w,h,d,a)
  const cup=(c,y,w,h)=>part('cup',c,0,y,0,w,h,w)
  let face=.4
  switch(type){
   case 'crate': case 'tent': case 'quilt':
    box(type==='crate'?'#b96d35':type==='tent'?green:blue,0,-.04,0,1,.19,1)
    for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){
     if(type==='crate')ball('#ff8424',i*.29,.06,j*.29,.28,.16,.28)
     else box((i+j)%2?cream:type==='tent'?green:blue,i*.32,.07,j*.32,.34,.13,.34)
    }
    return
   case 'star':part('star',gold,0,0,0,1,1,1);return
   case 'thumb':box(gold,0,0,0,.61,.51,.42);box(gold,-.21,.34,0,.21,.52,.29,-.2)
    for(let i=0;i<4;i++)ball(cream,.21,.2-i*.13,.16,.33,.16,.2)
    return
   case 'tea':case 'soy':
    cup(type==='tea'?'#d38a52':cream,0,.72,.82)
    cup(blue,.42,.76,.09)
    box(red,.1,.58,0,.08,.39,.08,-.2)
    for(let i=-1;i<=1;i++)ball(ink,i*.16,-.27+(after?.24:0),.29,.13)
    face=.36;break
   case 'umbrella':
    box(ink,0,-.15,0,.055,.72,.055)
    part('cone',red,0,.16,0,1,after?-.41:.41,1)
    face=.39;break
   case 'rice':part('cone',cream,0,0,0,.89,.91,.69);box(green,0,-.28,.26,.42,.34,.16);face=.24;break
   case 'bun':case 'bowl':case 'ice':
    cup(type==='bun'?'#bd7944':blue,-.17,.89,.4)
    ball(cream,0,.12,0,.77,.54,.77)
    if(type==='bun')cup(gold,after?.63:.36,.9,.09)
    if(type==='ice')ball(red,0,.43,0,.24)
    break
   case 'shoes':box(red,0,-.09,0,.95,.24,.48);box(cream,0,-.22,0,.95,.09,.49);ball(blue,.15,.07,0,.44,.39,.53);return
   case 'toast':case 'bag':
    box(type==='toast'?'#b87237':red,0,0,0,.87,.77,.46)
    box(cream,0,0,.06,.73,.64,.39)
    if(after||type==='bag')box(ink,0,.42,0,.44,.21,.09)
    face=.26;break
   case 'pigeon':case 'fish':
    ball(blue,0,0,0,.79,.72,.71)
    for(const sign of [-1,1])ball(type==='fish'?gold:'#8396af',sign*.4,0,0,.31,.46,.28)
    ball(gold,0,-.04,.35,.19,.13,.19);break
   case 'tuk':
    box(green,0,-.1,0,.9,.51,.69)
    box(red,0,.34,0,.94,.13,.73)
    for(const sign of [-1,1])ball(ink,.31*sign,-.35,.21,.25)
    face=.36;break
   case 'banana':case 'chili':
    for(let i=-2;i<=2;i++)ball(type==='banana'?gold:red,i*.15,i*i*.055,0,.29,.34,.34,i*.38)
    face=.18;break
   case 'sign':box(cream,0,0,0,.96,.59,.16);face=.09;break
   case 'hanger':box(gold,0,0,0,.83,.08,.08);return
   default:
    ball(({orange:'#ff8522',potato:'#bb804c',coconut:'#98633a',mango:gold,balloon:red})[type]||gold,0,0,0,.84,.89,.84)
    ball(green,.09,.43,0,.31,.12,.17,.54)
    if(type==='balloon')box(ink,0,-.62,0,.02,.46,.02)
  }
  for(const x of [-.13,.13])ball(ink,x,.08,face,.068,.092,.045)
  ball(ink,0,-.05,face,.12,after?.1:.045,.04)
 }
 return {prop,begin(){for(const mesh of Object.values(batches))mesh.count=0},
  flush(){for(const mesh of Object.values(batches)){
   mesh.visible=mesh.count>0
   if(mesh.visible){
    mesh.instanceMatrix.needsUpdate=true
    mesh.instanceColor.needsUpdate=true
   }
  }}}
}

export function comedy(ctx){
 const {pl,world,life,scene,cam,rider,city,starts,homes,canvas}=ctx
 const taipei=city==='taipei', river=city==='riverside'
 const first=taipei?0:12
 const motion=matchMedia('(prefers-reduced-motion: reduce)')
 const label=(zh,en)=>ctx.zh()?zh:en
 const element=(tag,parent,cls)=>{
  const node=document.createElement(tag)
  node.className=cls
  parent.append(node)
  return node
 }
 const menu=element('div',document.querySelector('#menu'),'odd-menu')
 const toggle=element('button',menu,'odd-switch')
 const action=element('button',document.body,'odd-action')
 const messages=element('div',document.body,'odd-messages')
 const speech=element('div',messages,'odd-talk')
 const toast=element('div',messages,'odd-toast')
 const warning=element('div',document.body,'odd-warning')
 const art=models(scene,cam),prop=art.prop
 let enabled=true,now=0,warningShown=false,flight=null,cool=0,anchor=null,egg=null
 let target=null,near=[],stumbles=new Map(),pushes=new Map(),lastPush=null
 let taps=0,tapStart=0,dwell=0,follow=0,prev=null,reveal=0,parade=0
 let talk=null,spill=null,stallCool=0,testAt=0,landing=0,home=null
 const vector=new T.Vector3()
 const visible=()=>enabled&&ctx.active()&&!document.body.classList.contains('menu')&&!document.querySelector('dialog[open]')
 function redraw(){
  toggle.textContent=label('搞笑互動','Comedy')
  toggle.setAttribute('aria-pressed',enabled)
 }
 function finish(){
  if(!flight)return
  restoreView()
  const {end,ride,origin}=flight
  if(ctx.active()&&ctx.riding()===ride&&distance(pl,origin)<.5&&safe(origin,end))Object.assign(pl,end)
  rider.pose?.(ride?'ride':'walk',0,0,pl.st||0,pl.lean||0)
  rider.g.rotation.y=-pl.a
  rider.body.rotation.z=0
  rider.body.position.set(0,0,0)
  rider.bike.rotation.z=0
  rider.bike.rotation.y=0
  rider.g.position.set(pl.x,pl.height||0,pl.z)
  flight=null
  cool=3
  action.hidden=true
 }
 toggle.onclick=()=>{
  enabled=!enabled
  finish()
  reset()
  stumbles.clear()
  spill=talk=null
  parade=0
  redraw()
 }
 redraw()
 function warn(){
  if(warningShown)return
  warningShown=true
  show(warning,label('卡通效果，請勿模仿。現實請走斑馬線，也別推人。','Cartoon effect. Don’t try this in real life. Use crosswalks and don’t push people.'),4600)
 }
 function show(node,message,ms){
  node.textContent=message
  node.hidden=false
  clearTimeout(node.timer)
  node.timer=setTimeout(()=>node.hidden=true,ms)
 }
 function tone(freq,length=.13){
  const ac=ctx.sound()
  if(!ac||ac.state!=='running')return
  const osc=ac.createOscillator(),gain=ac.createGain(),start=ac.currentTime
  osc.type='triangle'
  osc.frequency.value=freq
  osc.frequency.exponentialRampToValueAtTime(freq*.73,start+length)
  gain.gain.value=.045
  gain.gain.exponentialRampToValueAtTime(.001,start+length)
  osc.connect(gain).connect(ac.destination)
  osc.start()
  osc.stop(start+length)
 }
 const protectedSites=starts.filter(s=>/寺|廟|宮|神社|temple|shrine|วัด|ศาล/i.test([s.zh,s.en,s.th,s.name].join(' ')))
 const restricted=p=>protectedSites.some(s=>distance(s,p)<100)
 let locals=[],crowd=null
 function obscures(q){
  if(!egg)return false
  const {at}=egg
  const dx=at.x-pl.x,dz=at.z-pl.z
  const length=Math.hypot(dx,dz)
  const along=(q.x-pl.x)*dx+(q.z-pl.z)*dz
  return distance(q,at)<=.8||(
   along>=0&&along<=length*length&&
   Math.abs((q.x-pl.x)*dz-(q.z-pl.z)*dx)<=1.2*length
  )
 }
 function populate(){
  locals=[]
  if(ctx.footOnly||!ctx.crowd||river||restricted(pl))return
  // Prefer nearby sidewalks. Sample farther along clear sightlines in sparse areas.
  for(let i=0;i<160&&locals.length<4;i++){
   const a=pl.a+i*2.4
   const radius=2.5+Math.floor(i/8)*3
   const q=step(pl,a,radius)
   if(obscures(q)||restricted(q)||life?.inRoad(q.x,q.z)||locals.some(o=>distance(o,q)<1.25))continue
   if(!safe(pl,q,.48))continue
   const path=reach(pl,a,radius,.48)
   if(distance(path,q)>.11)continue
   locals.push({...ctx.adult(i),...q,a:a+Math.PI,fd:1,i,amp:0,ph:0})
  }
  if(locals.length&&!crowd)crowd=ctx.crowd()
 }
 function renderLocals(active){
  if(!crowd)return
  crowd.begin()
  if(active&&!ctx.riding())for(const o of locals){
   if(distance(pl,o)<60&&!restricted(o))crowd.add(person(o))
  }
  crowd.end()
 }
 function projected(p,h){
  vector.set(p.x,h,p.z).project(cam)
  return Math.abs(vector.x)<.94&&Math.abs(vector.y)<.94&&vector.z>0&&vector.z<1
 }
 function reset(){
  egg=anchor=prev=home=null
  taps=dwell=follow=reveal=0
 }
 function safe(from,to,r=.36){
  if(river)return to.x===0&&Math.abs(to.z)<=50
  const {x,z}=to
  const [l,b,h,t]=ctx.bounds, margin=ctx.margin
  if(x<l+margin||x>h-margin||z<b+margin||z>t-margin)return false
  if(restricted(to)||ctx.solid?.(x,z)||!ctx.walk(x,z)||world.W.cross(from.x,from.z,x,z)<1)return false
  const hit=world.W.push(x,z,r)
  return Math.hypot(hit[2],hit[3])<.005&&!world.inB(x,z)&&!ctx.blocked(x,z)
 }
 function reach(from,a,max,r=.36){
  let end=from
  for(let d=.2;d<=max+.01;d+=.2){
   const candidate=step(from,a,d)
   if(!safe(from,candidate,r))break
   end=candidate
  }
  return {x:end.x,z:end.z}
 }
 // Search concentric rings in distance order, with samples at most 25 cm apart.
 function sidewalk(p,angle){
  if(!life?.RS)return
  for(let i=1;i<=32;i++){
   const radius=i/4, samples=Math.ceil(tau*i)
   for(let j=0;j<samples;j++){
    const q=step(p,angle+tau*j/samples,radius)
    if(life.inRoad(q.x,q.z)||!safe(p,q,.48))continue
    return q
   }
  }
 }
 function selectStart(s){
  reset()
  home=ctx.start()
  anchor=s
  locals=[]
  if(!s||restricted(pl))return
  const index=homes.indexOf(s.id)
  const n=taipei?(index<0?starts.indexOf(s)%12:index):spots[city]?.[s.id]
  if(n==null)return populate()
  const p={x:pl.x,z:pl.z}
  let angle=ctx.angle()
  let at
  if(city==='chitlom'&&s.id==='c2'){
   at=sidewalk(p,angle)
   if(at)angle=Math.atan2(at.z-p.z,at.x-p.x)
  }
  else if(river)at={x:0,z:p.z+(p.z>46?-4:4)}
  else{
   const offsets=[0,.32,-.32,.7,-.7,1.2,-1.2,Math.PI]
   for(let i=1;i<24;i++)offsets.push(i*tau/48,-i*tau/48)
   let fallback
   for(const offset of offsets){
    const a=angle+offset
    const q=reach(p,a,3.2,.48)
    const d=distance(p,q)
    if(d>=3.19&&!restricted(q)){
     at=q
     break
    }
    if(d<=1.5||restricted(q))continue
    if(!fallback||d>distance(p,fallback))fallback=q
   }
   if(!at)for(const radius of [4.2,5.2]){
    for(const offset of offsets){
     const q=step(p,angle+offset,radius)
     if(!restricted(q)&&safe(p,q,.48)){
      at=q
      break
     }
    }
    if(at)break
   }
   at??=fallback
  }
  if(at&&!restricted(at))egg={n,at,base:at,range:distance(p,at),angle,type:types[n],trigger:triggers[n],done:false}
  populate()
 }
 function discover(){
  egg.done=true
  reveal=now+5
  const [,zh,line,en,english]=stories[egg.n]
  show(toast,label(zh+' · '+line,en+' · '+english),4600)
  tone(620,.24)
 }
 function explore(dt){
  if(now>=testAt){
   testAt=now+.5
   const chosen=ctx.start()
   if(chosen!==home){
    home=chosen
    selectStart(chosen)
   }else if(!egg||distance(pl,egg.base)>18){
    const s=starts.find(s=>distance(s,pl)<8)
    if(s&&(s!==anchor||!egg&&spots[city]?.[s.id]!=null))selectStart(s)
   }
  }
  if(!egg||restricted(pl)||restricted(egg.at))return
  const {n,base,angle,trigger,type,done}=egg
  if(trigger==='time'&&!done&&new Date(Date.now()+ctx.zone*60000).getUTCMinutes()>=10)return
  const d=distance(pl,egg.at)
  if(d>9)return
  const height=river?2.35:1.12
  const looking=projected(egg.at,height)&&d<Math.max(4.4,egg.range+.2)
  const move=prev?distance(prev,pl):0
  prev={x:pl.x,z:pl.z}
  if(!done&&trigger==='follow'&&looking){
   if(move<.45&&move>.001){
    follow+=move
    const ahead=step(pl,angle,2.3)
    if(safe(pl,ahead)&&(city!=='chitlom'||anchor?.id!=='c2'||!life.inRoad(ahead.x,ahead.z)))egg.at=ahead
   }
   if(follow>=2.5)discover()
  }
  if(!done&&looking){
   if(trigger==='look'&&(dwell+=dt)>=3)discover()
   if(trigger==='side'&&Math.abs(Math.sin(Math.atan2(pl.z-base.z,pl.x-base.x)-angle))>.6)discover()
   if(trigger==='time')discover()
  }else dwell=0
  const extra=done&&now<reveal&&!motion.matches
  const phase=motion.matches?0:now*5
  const bob=extra?.22*Math.sin(phase):0
  const tilt=motion.matches&&done?.045*Math.sin(Math.min(1,(now-reveal+5)*2)*tau):extra&&['umbrella','potato','orange'].includes(type)?phase:0
  const size=river?1.3:.86
  if(type==='balloon'&&extra&&safe(pl,base))egg.at=base
  if(type==='shoes'&&done&&!motion.matches)prop('shoes',step(egg.at,angle+1.57,.44),height,.58)
  if(type==='pigeon'&&extra)prop('sign',egg.at,height+.72,.48)
  if(type==='rice'&&extra)prop('sign',egg.at,height+.72,.48)
  prop(type,egg.at,height+bob,size,tilt,done&&!motion.matches)
  if(!extra)return
  const other={tea:'pearl',rice:'star',bun:'bowl',shoes:'shoes',pigeon:'star',soy:'smoke',bag:'shoes',mango:'rice',bowl:'bowl',chili:'smoke',tuk:'chicken',fish:'tuk'}[type]
  if(other){
   const below=['mango','bag','fish'].includes(type)
   for(let i=0;i<(type==='tuk'||type==='tea'?3:1);i++){
    const p=step(egg.at,angle+Math.PI/2,(i-1)*.28)
    prop(other,p,height+(below?-.48:.48)+.16*Math.sin(phase+i),type==='tea'?.19:.46)
   }
  }
 }
 function tap(){
  if(!egg||egg.done||egg.trigger!=='tap'||!visible()||distance(pl,egg.at)>4.4)return
  if(!projected(egg.at,1.12))return
  if(now-tapStart>2){
   taps=0
   tapStart=now
  }
  if(++taps===3)discover()
 }
 let down=null
 canvas.addEventListener('pointerdown',e=>{down=e})
 canvas.addEventListener('pointerup',e=>{
  if(flight)finish()
  else if(down&&Math.hypot(e.clientX-down.clientX,e.clientY-down.clientY)<10)tap()
  down=null
 })
 function react(person,chain=false,brush=false){
  const a=Math.atan2(person.z-pl.z,person.x-pl.x)
  const count=chain||brush?0:(pushes.get(person)||0)+1
  if(count)pushes.set(person,count)
  if(!brush)warn()
  const end=reach(person,a,brush?.2:.8)
  const duration=count===5?3:1.25
  stumbles.set(person,{start:now,end,duration,count,brush,a})
  if(chain)return
  if(count===3&&!motion.matches){
   const back=reach(pl,a+Math.PI,.7)
   Object.assign(pl,back)
   pl.v=0
  }
  if(count===5)pushes.delete(person)
  const lines=count===3?['借過，換我了！','My turn. Excuse me!']:count===5?['第五次了，來跳舞！','Five times? Let’s dance!']:brush?['借過一下喔。','Coming through!']:['我連零錢都讓路了。','Even my change made way!']
  talk={person,until:now+2.2,text:label(...lines)}
  tone(390)
  if(!brush&&!motion.matches){
   let last=person
   for(let i=0;i<4;i++){
    const next=near.find(o=>!stumbles.has(o)&&distance(last,o)<1.4)
    if(!next)break
    react(next,true)
    stumbles.get(next).start+=.14*(i+1)
    last=next
   }
  }
 }
 function press(){
  if(flight){
   finish()
   return true
  }
  if(!target||!visible()||restricted(pl)||restricted(target)||distance(pl,target)>3)return false
  if(ctx.footOnly&&!safe(pl,target))return false
  if(lastPush!==target)pushes.clear()
  lastPush=target
  react(target)
  if(egg?.trigger==='push'&&!egg.done&&distance(pl,egg.at)<6)discover()
  return true
 }
 action.onclick=press
 function person(o){
  if(!enabled||!ctx.active()||ctx.riding()||flight||restricted(pl)||restricted(o)||o.sit||o.stay||!['casual','tour','office'].includes(o.tp)||o.crew||o.rdr||o.st||!ctx.footOnly&&o.y>0||o.fd<.3)return o
  const d=distance(pl,o)
  if(d>4)return o
  if(ctx.footOnly&&!safe(o,o))return o
  const actor=o.actor||o
  near.push(actor)
  const effect=stumbles.get(actor)
  if(!effect||now<effect.start)return o
  const {start,end,duration,count,brush}=effect
  const u=(now-start)/duration
  if(u>=1){
   stumbles.delete(actor)
   return o
  }
  const w=Math.sin(Math.PI*u)
  if(motion.matches)return {...o,tilt:.045*Math.sin(Math.min(1,u*duration*2)*tau)}
  const spin=brush?0:count===5?3:1
  const p={...o,a:o.a+spin*tau*u,tilt:w*.24*Math.cos(u*9),y:count===5?.16*Math.abs(Math.sin(u*20)):0}
  if(effect.launch){
   const landing=reach(o,effect.a,.8)
   return {...o,x:o.x+(landing.x-o.x)*w,z:o.z+(landing.z-o.z)*w,
     y:o.y+1.1*w,tilt:w*.7,a:o.a+tau*u}
  }
  if(ctx.footOnly)p.y+=o.y
  if(safe(o,end)){
   p.x+=(end.x-o.x)*w
   p.z+=(end.z-o.z)*w
  }
  if(!brush){
   const face=Math.atan2(pl.z-p.z,pl.x-p.x)
   const look=T.MathUtils.smoothstep(u,.32,.6)*(1-T.MathUtils.smoothstep(u,.76,1))
   p.a+=Math.atan2(Math.sin(face-p.a),Math.cos(face-p.a))*look
   const item=step(p,o.a+.6,.34+u*.9)
   prop('tea',safe(p,item)?item:p,.16+.78*(1-u)+1.1*4*u*(1-u),.32,u*tau)
  }
  if(!brush)for(let j=0;j<3;j++){
   const q=step(p,effect.a+j*2.1,.55*w)
   prop('orange',safe(p,q)?q:p,.14+.64*(1-w),.24)
  }
  return p
 }
 const warned=new WeakMap()
 const previews=new Map()
 function landingPoint(origin,a,ride){
  let end=origin
  for(const offset of [0,.65,-.65,1.3,-1.3,Math.PI]){
   const q=reach(origin,a+offset,ride?1.1:3.2,ride?.65:.8)
   if(!restricted(q)&&distance(q,origin)>distance(end,origin))end=q
   if(distance(end,origin)>2.3)break
  }
  return end
 }
 function traffic(car,limit){
  if(flight?.car===car&&ctx.active()&&now-flight.start<2.3){
   car.v=0
   return 0
  }
  if(!enabled||restricted(pl)||!ctx.active()||car.mine||car.ext||car.gone||car.k==='bus'||car.v<.2)return limit
  const dx=pl.x-car.x,dz=pl.z-car.z
  if(Math.abs(dx)>12||Math.abs(dz)>12)return limit
  const c=Math.cos(car.a),s=Math.sin(car.a)
  const front=dx*c+dz*s-car.L/2
  const side=Math.abs(dz*c-dx*s)-car.W/2
  if(front<-.6||front>Math.min(8,car.v*1.2+2)||side>.65)return limit
  if((warned.get(car)??-5)<now-2){
   warned.set(car,now)
   if(!motion.matches&&!ctx.riding()&&life.inRoad(pl.x,pl.z)){
    const end=landingPoint(pl,Math.atan2(dz,dx),false)
    if(!restricted(end)&&safe(pl,end,.8))previews.set(car,{end,until:now+2,pad:car.k==='tuk'?1:landing++%3})
   }
   tone(car.k==='moto'?510:305,.21)
  }
  return Math.min(limit,Math.max(0,front*1.7))
 }
 function contact(car,x,z){
  if(!enabled||restricted(pl)||flight||cool>0||!ctx.active()||!life.inRoad(pl.x,pl.z)||car.mine||car.ext||car.k==='bus'||car.v<.25)return
  const start=warned.get(car)
  if(start==null||now-start<.09||now-start>2)return
  const ride=ctx.riding()
  const origin={x:pl.x,z:pl.z}
  const a=Math.atan2(z-car.z,x-car.x)
  const preview=previews.get(car)
  const pad=preview?.pad??0
  const ready=preview?.shown&&!restricted(preview.end)&&safe(origin,preview.end,.8)&&distance(origin,preview.end)<3.8
  const still=motion.matches||(!ride&&!ready)
  const end=still?origin:ride?landingPoint(origin,a,true):preview.end
  previews.clear()
  flight={origin,end,car,ride,pad,still,start:now,heading:pl.a}
  flight.axis=cam.position.clone().sub(new T.Vector3(origin.x,.95,origin.z))
  flight.axis.y=Math.max(.24,flight.axis.y)
  flight.axis.normalize()
  car.v=0
  pl.v=0
  warn()
  const lines=ride?['你的車先到了！','Your bike got here first!']:['我按的是喇叭，不是彈射鈕！','That was the horn, not eject!']
  talk={person:car,until:now+2.2,text:label(...lines)}
  tone(220,.25)
 }
 function fly(){
  const {origin,end,car,ride,pad,start,heading}=flight
  const reduced=motion.matches||flight.still
  const time=now-start
  if(time>=(reduced?.55:3.65)||!ctx.active()||ctx.riding()!==ride){
   finish()
   return
  }
  if(reduced){
   rider.body.rotation.z=.045*Math.sin(Math.min(1,time/.5)*tau)
   return
  }
  const t=T.MathUtils.clamp((time-.12)/1.28,0,1)
  const x=(end.x-pl.x)*t+(origin.x-pl.x)*(1-t),z=(end.z-pl.z)*t+(origin.z-pl.z)*(1-t)
  const p={x:pl.x+x,z:pl.z+z}
  const c=Math.cos(heading),s=Math.sin(heading)
  const body=rider.body
  rider.fp(false)
  const arc=4*t*(1-t)
  const land=time-1.4
  const bounce=land<0?0:land<.4?.38*Math.sin(land*Math.PI/.4):land<.7?.17*Math.sin((land-.4)*Math.PI/.3):0
  const sit=T.MathUtils.smoothstep(land,.7,1.04)
  const stand=T.MathUtils.smoothstep(land,1.42,1.92)
  const curl=T.MathUtils.smoothstep(t,0,.2)*(1-sit)
  const seat=sit*(1-stand)
  const soft=ride?0:.424
  if(!ride)prop(['crate','tent','quilt'][pad],end,.21,1.55)
  if(rider.B){
   const B=rider.B
   const pivot=new T.Vector3().setFromMatrixPosition(B.pelvis.matrix)
   const turn=(name,angle)=>B[name].matrix.multiply(new T.Matrix4().makeRotationZ(angle))
   for(const side of ['L','R']){
    const sign=side==='L'?1:-1
    const knee=pivot.clone().add(new T.Vector3(.4,.05+sign*.06,.1*sign))
    const foot=pivot.clone().add(new T.Vector3(.26,-.31,.12*sign))
    const blend=curl+seat
    knee.y+=curl*.09*Math.sin(time*19+sign)
    foot.x+=curl*.13*Math.sin(time*21+sign)
    if(blend){
     const hip=new T.Vector3().setFromMatrixPosition(B['th'+side].matrix)
     const k=new T.Vector3().setFromMatrixPosition(B['sh'+side].matrix).lerp(knee,blend)
     const f=new T.Vector3().setFromMatrixPosition(B['ft'+side].matrix).lerp(foot,blend)
     rider.set('th'+side,hip,k.clone().sub(hip),new T.Vector3(0,1,0))
     rider.set('sh'+side,k,f.clone().sub(k),new T.Vector3(1,0,0))
     B['ft'+side].matrix.setPosition(f)
    }
    const shoulder=new T.Vector3().setFromMatrixPosition(B['ua'+side].matrix)
    const pat=seat*Math.sin(land*35)
    const wave=curl*Math.sin(time*18+sign*2)
    const hand=shoulder.clone().add(new T.Vector3(.26+.12*wave,-.35+.16*wave+.06*pat,.14*sign))
    const elbow=shoulder.clone().add(new T.Vector3(.08,-.22,.19*sign))
    if(land>1.13&&side==='R'){
     hand.y+=.43*seat
     elbow.y-=.04
    }
    if(curl+seat>0){
     rider.set('ua'+side,shoulder,elbow.clone().sub(shoulder),new T.Vector3(1,0,0))
     rider.set('fa'+side,elbow,hand.clone().sub(elbow),new T.Vector3(1,0,0))
     B['ha'+side].matrix.setPosition(hand)
     B['rl'+side].matrix.copy(B['ha'+side].matrix)
    }
   }
   turn('spine',-.55*curl)
   turn('head',-.38*curl)
   if(t>.12&&stand<1)B.ftL.matrix.makeScale(0,0,0).setPosition(pivot)
  }
  if(t>.12&&stand<1){
   const v=Math.min(1,(t-.12)*1.4)
   prop('shoes',step(p,heading+1.57,.75*v),.14+2.3*4*v*(1-v),.34,v*tau)
  }
  if(land>.2&&stand<1)for(let i=0;i<3;i++){
   const a=i*tau/3+time*6
   prop('star',step(p,a,.35),1.88+soft-.48*seat+bounce,.19,a)
  }
  let y=.96+arc*2.15+soft*Math.min(1,t*4)*(1-stand)+bounce-.51*seat
  body.rotation.z=-Math.PI*(3*t+sit)
  body.position.set(x*c+z*s+.94*Math.sin(body.rotation.z),y-.94*Math.cos(body.rotation.z),z*c-x*s)
  if(body.isSkinnedMesh&&y<2.15){
   for(const bone of body.skeleton.bones)bone.matrixWorldNeedsUpdate=true
   rider.g.updateMatrixWorld(true)
   const vertex=new T.Vector3()
   const pos=body.geometry.attributes.position
   let bottom=Infinity
   for(let i=0;i<pos.count;i++){
    vertex.fromBufferAttribute(pos,i)
    body.applyBoneTransform(i,vertex).applyMatrix4(body.matrixWorld)
    bottom=Math.min(bottom,vertex.y)
   }
   const surface=land>=0?soft*(1-stand):0
   const lift=Math.max(0,surface+.005-bottom)
   body.position.y+=lift
   y+=lift
  }
  if(ride)rider.bike.rotation.z=-.25*arc
  if(land>1.13&&seat>.1&&rider.B){
   rider.g.updateMatrixWorld(true)
   const hand=new T.Vector3().setFromMatrixPosition(rider.B.haR.matrixWorld)
   prop('thumb',hand,hand.y,.27)
  }
  track(p,y,time)
 }
 let normalView=null
 function restoreView(){
  if(!normalView)return
  cam.position.copy(normalView.position)
  cam.quaternion.copy(normalView.rotation)
  cam.updateMatrixWorld()
  normalView=null
 }
 function track(p,y,time){
  normalView={position:cam.position.clone(),rotation:cam.quaternion.clone()}
  const focus=new T.Vector3(p.x,y,p.z)
  const axis=flight.axis
  const pull=Math.min(1,Math.max(0,(time-.12)/.35))
  const range=Math.max(3,1.45/(Math.tan(cam.fov*Math.PI/360)*Math.min(1,cam.aspect)))
  const eye=focus.clone().addScaledVector(axis,range*(1+.28*pull)+.14*Math.min(1,time/.12))
  cam.position.copy(eye)
  cam.lookAt(focus)
  const back=T.MathUtils.smoothstep(time,2.95,3.65)
  cam.position.lerp(normalView.position,back)
  cam.quaternion.slerp(normalView.rotation,back)
  cam.updateMatrixWorld()
 }
 function begin(dt){
  restoreView()
  if(flight&&motion.matches&&!flight.still)finish()
  if(flight&&now-flight.start>2.85&&ctx.active()&&safe(flight.origin,flight.end))Object.assign(pl,flight.end)
  art.begin()
  now+=dt
  cool=Math.max(0,cool-dt)
  near.length=0
  if(flight&&(!ctx.active()||ctx.riding()!==flight.ride))finish()
  if(!enabled)return
  if(!ctx.active()){
   stumbles.clear()
   previews.clear()
   spill=talk=null
   parade=0
   toast.hidden=warning.hidden=true
  }
  for(const [o,e] of stumbles)if(now>e.start+e.duration)stumbles.delete(o)
 }
 function update(dt){
  if(flight)fly()
  else for(const [car,preview] of previews){
   if(!enabled||!ctx.active()||motion.matches||ctx.riding()||now>=preview.until||restricted(pl)){
    previews.delete(car)
    continue
   }
   preview.shown=true
   prop(['crate','tent','quilt'][preview.pad],preview.end,.21,1.55)
  }
  const active=visible()
  target=null
  if(active&&!flight&&!ctx.riding()){
   explore(dt)
   renderLocals(active)
   let best=3
   for(const o of near){
    const d=distance(pl,o)
    if(d<=best){
     target=o
     best=d
    }
   }
   if(ctx.footOnly&&target&&best<1.2&&pl.v>3&&safe(pl,target)&&!stumbles.has(target)&&
      (target.x-pl.x)*Math.cos(pl.a)+(target.z-pl.z)*Math.sin(pl.a)>0){
    react(target)
    stumbles.get(target).launch=true
    warn()
   }
   if(target&&best<1.2&&Math.abs(pl.v)>.7&&!stumbles.has(target))react(target,false,true)
   if(now>stallCool&&pl.v>2.5&&ctx.stalls){
    const stall=ctx.stalls().find(o=>distance(pl,o.p)<2.3)
    if(stall)spill={p:stall.p,start:now}
    stallCool=now+(stall?2:.15)
   }
   if(spill&&motion.matches){
    show(toast,label('橘子，慢一點！','Slow down, oranges!'),1800)
    spill=null
   }
   if(spill&&now-spill.start<1.4){
    const u=(now-spill.start)/1.4
    prop('hanger',spill.p,1.4,.7,Math.sin(u*17)*(1-u)*.65)
    const end=reach(pl,pl.a+Math.PI/2,Math.sin(Math.PI*u))
    prop('orange',end,.15,.3,u*tau)
   }
  }
  if(!active||flight||ctx.riding())renderLocals(false)
  if(!ctx.footOnly&&active&&!motion.matches&&now<parade&&!restricted(pl)){
   for(let i=0;i<12;i++){
    const a=i*tau/12+now
    const q=step(pl,a,2.5)
    if(river||safe(pl,q))prop(types[i+first],q,river?2.35:1.2,.62)
   }
  }
  action.hidden=!active||!(flight||target)
  if(!action.hidden){
   const text=flight?label('跳過','Skip'):label('借過 E','Excuse me · E')
   if(action.textContent!==text)action.textContent=text
  }
  speech.hidden=true
  if(active&&talk&&talk.until>now&&!restricted(pl)){
   speech.textContent=talk.text
   speech.hidden=false
  }
  art.flush()
 }
 if(life){
  life.comedyRider=(car,w)=>{
   if(flight?.car===car&&ctx.active()&&!motion.matches){
    w.tilt=.16*Math.sin(Math.min(1,(now-flight.start)/2.3)*Math.PI)
    w.glance=true
   }
  }
  const draw=life.draw
  life.draw=o=>draw(person(o))
  life.comedyLimit=traffic
 }
 return {begin,update,contact,person,press,redraw,finish,get available(){return enabled&&ctx.active()},get flying(){return !!flight}}
}
