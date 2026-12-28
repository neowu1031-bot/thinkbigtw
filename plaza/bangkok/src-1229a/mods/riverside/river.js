import * as T from 'three'
import {bank,channel,halfWidth,lifecycle} from './shared.js'
export function create(scene){
  const g=new T.PlaneGeometry(182,2200,1,110).rotateX(-Math.PI/2)
  const p=g.attributes.position
  for(let i=0;i<p.count;i++){
    const z=bank[1]+p.getZ(i)
    p.setX(i,Math.sign(p.getX(i))*halfWidth(z)+channel(z)-bank[0])
  }
  const uniforms={time:{value:0},directions:{value:Array.from({length:4},()=>new T.Vector2())},
    fire:{value:Array.from({length:4},()=>new T.Vector3())},night:{value:1}}
  const m=new T.ShaderMaterial({uniforms,vertexShader:`
    varying vec2 water;
    void main(){
      water=position.xz;
      gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
    }`,fragmentShader:`
    varying vec2 water;
    uniform float time;
    uniform vec3 fire[4];
    uniform vec2 directions[4];
    uniform float night;
    void main(){
      vec2 v=water+vec2(${bank[0].toFixed(4)},${bank[1].toFixed(4)})-cameraPosition.xz;
      float d=max(length(v),.1);
      float a=dot(v/d,vec2(-.927,.375));
      float t=time;
      float u=dot(water,vec2(-.37,.93));
      float x=dot(water,vec2(.93,.37));
      float swell=sin(u*1.8+x*.7+t)+.6*sin(x*2.1-u*3.2+t*1.37);
      float fine=sin(u*14.+x*2.+swell*2.-t*2.6)* (1.-smoothstep(.06,.24,fwidth(u)));
      float r=.44*swell+.32*fine+.29*sin(u*6.-x*1.7+t*1.9);
      float b=a+.047*r;
      float streak=pow(max(0.,.5+.5*cos(73.*b+2.*sin(17.*b))),7.);
      float glint=smoothstep(.16,1.,r+.32);
      vec3 hue=mix(vec3(.25,.52,.98),vec3(1.,.52,.17),smoothstep(-.8,.25,sin(23.*b)));
      vec3 col=vec3(.003,.009,.019)*(.97+.44*r)+
        hue*(.014+.65*streak)*(.035+glint)*smoothstep(0.,85.,d);
      col=mix(vec3(.195,.184,.094)*(.9+.24*r)+vec3(.49,.44,.32)*glint*(.14+.25*streak),col,night);
      float heading=atan(-v.x,v.y)+.025*r;
      float mall=1.-smoothstep(.27,.37,abs(heading-.38));
      float towers=exp(-pow(abs(heading-.74)*14.,2.));
      float strips=pow(.5+.5*cos(heading*98.+r),4.);
      float spread=mall*(.26+.74*strips)+towers*(.16+.84*strips);
      float reflection=spread*(.18+.82*glint)*smoothstep(2.,45.,d);
      col+=reflection*mix(vec3(.085,.077,.054),vec3(1.25,.94,.54),min(1.,night*1.6));
      col+=towers*glint*mix(vec3(.07,.09,.13),vec3(.78,.47,.16),min(1.,night*1.6));
      for(int i=0;i<4;i++){
        if(dot(fire[i],fire[i])==0.) continue;
        vec2 ray=directions[i]-cameraPosition.xz;
        vec2 delta=v/d-ray/max(length(ray),.001);
        float band=exp(-95.*dot(delta,delta));
        col+=fire[i]*band*(.06+.88*glint)*smoothstep(0.,28.,d);
      }
      gl_FragColor=vec4(col,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`})
  const mesh=new T.Mesh(g,m)
  mesh.position.set(bank[0],0,bank[1])
  return {...lifecycle(scene,mesh,(_,t)=>uniforms.time.value=t),
    setNight(n){uniforms.night.value=n},
    setFireLight(bursts=[],intensity=0){
      const strongest=bursts.slice().sort((a,b)=>b[2]-a[2]).slice(0,4)
      const sum=strongest.reduce((total,b)=>total+b[2],0)
      for(let i=0;i<4;i++){
        const light=uniforms.fire.value[i]
        light.set(0,0,0)
        if(!strongest[i]||!sum)continue
        const [position,color,energy]=strongest[i]
        uniforms.directions.value[i].set(position[0],position[2])
        light.copy(color).multiplyScalar(intensity*energy/sum)
      }
    }}
}
