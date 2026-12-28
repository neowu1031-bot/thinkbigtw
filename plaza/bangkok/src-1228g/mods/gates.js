 
 
import * as T from 'three';import {Geo} from '../core/geo.js';import {CITY_SURFACE} from '../core/materials.js';import {U,NOISE,CITY_FOG} from '../core/fx.js';import {CITY} from '../core/city.js';
 
const modeOf=z=>CITY.zones?.[z]||CITY.zones?.all||'mist';
let G=[];
const dist=(L,x,z)=>{let o=1e9;for(let k=1;k<L.length;k++){const a=L[k-1],b=L[k],l=(b[0]-a[0])**2+(b[1]-a[1])**2,u=l?Math.max(0,Math.min(1,((x-a[0])*(b[0]-a[0])+(z-a[1])*(b[1]-a[1]))/l)):0;o=Math.min(o,Math.hypot(x-a[0]-u*(b[0]-a[0]),z-a[1]-u*(b[1]-a[1])))}return o};
export function init({scene,world,idx,lite}){G=[];const W=world.W,g=new Geo(),N=CITY.market?3:lite?4:7,H=CITY.id==='chitlom'?42:30;
  
 const E=idx.ends.map(([x,z,a,k])=>{const c=Math.sin(a)*k,s=-Math.cos(a)*k;return[-34,-20,-8,8,20,34].map(d=>[x+c*d,z+s*d])});
 for(const P of[...idx.gates.map(e=>{const p=e.p||e,P=[];for(let i=0;i<p.length;i+=2)P.push([p[i],p[i+1]]);P.mode=modeOf(e.z);return P}),...E]){G.push(P);for(let i=1;i<P.length;i++)W.add(P[i-1],P[i],'gate');
   
  if(P.mode==='view'||CITY.id==='chatuchak'&&!E.includes(P))continue;const nr=(a,b)=>{const l=Math.hypot(b[0]-a[0],b[1]-a[1])||1;return[-(b[1]-a[1])/l,(b[0]-a[0])/l]};
  // Keep the translucent layers and fill their centre at the actual boundary.
  if(CITY.id==='chitlom')for(let i=1;i<P.length;i++){
    const a=P[i-1],b=P[i]
    g.wall(a,b,-.02,H,0,1,0,1,[1,0,1])
  }
  for(let k=N-1;k>=0;k--)for(let i=1;i<P.length;i++){const n0=nr(P[Math.max(0,i-2)],P[i]),n1=nr(P[i-1],P[Math.min(P.length-1,i+1)]),d=CITY.market?(E.includes(P)?8.5:.08)+k*.36:.5+k*.85,a=[P[i-1][0]+n0[0]*d,P[i-1][1]+n0[1]*d],b=[P[i][0]+n1[0]*d,P[i][1]+n1[1]*d],f=CITY.market?.18+.41*k:k/(N-1);g.quad([a[0],-.02,a[1]],[b[0],-.02,b[1]],[b[0],H,b[1]],[a[0],H,a[1]],[0,1,0],[(i-1)/(P.length-1),0,i/(P.length-1),1],[f,0,0])}}
  
 groundFinish(scene,idx,lite,g)
}
export function groundFinish(scene,idx,lite,walls){
 const cross=CITY.id==='khaosan'?idx.walk[1].slice(1):[]
 const branch=[]
 for(let i=0;i<cross.length;i+=2)branch.push([cross[i],cross[i+1]])
 // Continue the ground haze beyond the ends, including the cross street.
 const endFade=(x,z)=>{
   let fade=0
   for(const [u,v,a,k] of idx.ends){
     const dx=x-u,dz=z-v
     const forward=k*(dx*Math.cos(a)+dz*Math.sin(a))
     const lateral=Math.abs(dx*Math.sin(a)-dz*Math.cos(a))
     const limit=CITY.view?18:48
     const side=Math.min(1,Math.max(0,(limit-lateral)/8))
     fade=Math.max(fade,side*Math.min(1,Math.max(0,(forward-2)/14)))
   }
   return fade
 }
 const MI=idx.mist||[24,14],S=lite?16:10,L=idx.line,[x0,z0]=[Math.min(...L.map(p=>p[0]))-MI[0]-280,Math.min(...L.map(p=>p[1]))-MI[0]-280],[x1,z1]=[Math.max(...L.map(p=>p[0]))+MI[0]+280,Math.max(...L.map(p=>p[1]))+MI[0]+280];
 {const v=[],ix=[],c=[],nx=Math.ceil((x1-x0)/S),nz=Math.ceil((z1-z0)/S);for(let j=0;j<=nz;j++)for(let i=0;i<=nx;i++){const x=x0+i*S,z=z0+j*S,d=Math.min(dist(L,x,z),dist(branch,x,z));v.push(x,CITY.view?.08:CITY.market?.04:3.2,z);c.push(CITY.view?0:Math.max(0,Math.min(1,(d-MI[0])/MI[1])),1,endFade(x,z))}for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){const a=j*(nx+1)+i;ix.push(a,a+nx+1,a+1,a+1,a+nx+1,a+nx+2)}var floor=new T.BufferGeometry();floor.setAttribute('position',new T.Float32BufferAttribute(v,3));floor.setAttribute('uv',new T.Float32BufferAttribute(new Float32Array(v.length/3*2),2));floor.setAttribute('color',new T.Float32BufferAttribute(c,3));floor.setIndex(ix)}
 const mat=new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,vertexColors:true,uniforms:U,vertexShader:'varying vec3 w;varying vec3 f;varying vec2 e;void main(){w=position;f=color.rgb;vec4 v=viewMatrix*vec4(position,1.);e=vec2(uv.x,length(v.xyz));gl_Position=projectionMatrix*v;}',
  fragmentShader:`uniform float uTime,uNight;uniform float uFogD,uFogH;
uniform vec2 uFogF;
uniform vec3 uFogC,uSunFog,uSunDir;varying vec3 w;varying vec3 f;varying vec2 e;${NOISE}
${CITY_SURFACE}
${CITY_FOG}
void main(){ float far=smoothstep(45.,150.,e.y),t=uTime,k=f.x,a,m;vec3 c;
if(f.y>.5){m=fbm(w.xz*.035+vec2(t*.012,-t*.008));a=smoothstep(0.,.55,k+(m-.5)*.35*step(.001,k)*(1.-k));}
else{vec2 p=vec2(w.x*.6+w.z*.8+k*5.,w.y);float n=fbm(p*vec2(.13,.2)+vec2(t*.03,-t*.01)+k*9.);m=fbm(p*vec2(.35,.5)-vec2(t*.04,t*.015)+k*4.);
 float top=1.-smoothstep(mix(1.5+k*1.5,0.,far),mix(9.+k*4.,8.,far),w.y+(n-.5)*8.);a=mix(smoothstep(.34,.74,n*.75+m*.25)*.42,1.,smoothstep(.3,.85,k))*top*(1.-.7*far)*mix(1.,smoothstep(0.,.3,e.x)*smoothstep(1.,.7,e.x),far);}
if(f.y<.5 && f.z>.5) a=1.;
c=mix(uFogC,vec3(.060,.050,.062)+uFogC*.6+vec3(.11,.055,.045)*exp(-w.y*.12)*(1.-f.y),uNight);c*=.95+.10*m;vec3 ray=w-cameraPosition;
float scale=1.+w.y/max(.01,-ray.y);
vec2 ground=w.xz+ray.xz*(scale-1.);
float pixel=max(length(dFdx(ground)),length(dFdy(ground)));
if(f.y>.5){
 // The distant city surface must not replace the end haze.
 a=max(a,smoothstep(0.,.8,f.z));
 float blend=cityView(e.y)*(1.-max(f.z,smoothstep(0.,.55,k)));
 if(${CITY.market||CITY.view?'true':'false'})blend=0.;
 if(blend>0.){
  vec3 lit=citySurface(ground,pixel);
  c=mix(c,cityFog(lit,ray*scale,0.,1.),blend);
 }
}
gl_FragColor=vec4(c,a);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`});
 for(const[q,o]of walls?[[floor,38],[walls.build(),40]]:[[floor,38]]){const m=new T.Mesh(q,mat);m.renderOrder=o;m.matrixAutoUpdate=false;m.frustumCulled=false;scene.add(m)}}
 
export function nearGate(x,z){
 return G.some(line=>dist(line,x,z)<1.1);
}
