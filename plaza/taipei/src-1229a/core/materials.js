// 共用材質（核心維護，模組不可直接改）。著色片段由各模組匯出，這裡只負責組裝。
import * as T from 'three';import {fx} from './fx.js';import {wallArray,glow} from './tex.js';
import * as facades from '../mods/facades.js';import * as shops from '../mods/shops.js';import * as trees from '../mods/trees.js';import * as parks from '../mods/parks.js';import {wallLayer as lmLayer} from '../landmarks.js';
export const M={};
// 牆面貼圖層：0–6 外牆、7 店面、8 地標玻璃、9 素面；ast.x≥10 自發光（ast.y＝強度）
const plain=(g,m,N)=>{g.fillStyle='#e9e6df';g.fillRect(0,0,N,N);for(let i=0;i<N*24;i++){g.fillStyle=Math.random()<.5?'rgba(60,56,50,.10)':'rgba(255,255,255,.14)';const z=1+Math.random()*3;g.fillRect(Math.random()*N,Math.random()*N,z,z)}};
export function materials(q){const arr=wallArray(q.texN,[...facades.layers,shops.layer,lmLayer,plain]);
 M.city=fx(new T.MeshStandardMaterial({vertexColors:true,roughness:.88,metalness:0,side:T.DoubleSide}),{key:'city',vPars:'attribute vec2 ast;varying vec2 vAst,vFuv;',vMain:'vAst=ast;vFuv=uv;',fPars:`uniform mediump sampler2DArray uArr;varying vec2 vAst,vFuv;float gGlass=0.;vec3 gRoom=vec3(0.);${shops.glsl.pars}${facades.glsl.pars}`,
  fMap:`{vec4 t=texture(uArr,vec3(vFuv*.25,floor(vAst.x+.5)));gGlass=t.a;vec3 tc=t.rgb;if(vAst.x<8.5&&gGlass>.3)diffuseColor.rgb=mix(diffuseColor.rgb,vec3(1.),.75);diffuseColor.rgb*=tc;
   ${facades.glsl.map}
   if(vAst.x>6.5&&vAst.x<7.5){${shops.glsl.map}}
   diffuseColor.rgb*=mix(1.,.82,smoothstep(.3,.7,uWet));}`,
  fRough:'roughnessFactor=mix(roughnessFactor,.09,gGlass);',
  fEmis:`metalnessFactor=gGlass*(vAst.x>2.5&&vAst.x<6.5||vAst.x>7.5&&vAst.x<8.5?.72:.3);if(vAst.x>6.5&&vAst.x<7.5){${shops.glsl.emis}}else if(vAst.x<8.5&&uNight>.01){${facades.glsl.emis}}if(vAst.x>9.5)totalEmissiveRadiance+=vColor.rgb*vAst.y*smoothstep(.1,.6,uNight);`});
 const oc=M.city.onBeforeCompile;M.city.onBeforeCompile=s=>{oc(s);s.uniforms.uArr={value:arr}};
 // 地面：一個材質畫全部種類（ast.x：0 鋪面 1 草 2 步道 3 柏油 4 標線 5 水 6 路緣），不寫深度、依序畫，路口不破洞也不閃
 M.ground=fx(new T.MeshStandardMaterial({vertexColors:true,roughness:.9,depthWrite:false,stencilWrite:true,stencilRef:1,stencilFunc:T.NotEqualStencilFunc}),{key:'ground',vPars:'attribute vec2 ast;varying float vK;varying vec2 vGu;',vMain:'vK=ast.x;vGu=uv;',fPars:'varying float vK;varying vec2 vGu;float gPud=0.,gR=.9;vec2 gB=vec2(0.);',
  fMap:`{vec2 w=vFxW.xz;float fw=fwidth(w.x)+fwidth(w.y),n=vn(w*.21)*.62+vn(w*.83)*.38,near=1.-smoothstep(.012,.07,fw),fine=mix(.5,clamp((vn(w*57.)-.5)*1.7+.5,0.,1.),near);vec3 c=diffuseColor.rgb;float k=floor(vK+.5);
  // 1 公里外的地面只剩街區底色：深淺不一的屋影、路與樹，不露素面
  if(k==0.||k==3.){float fd=length(w-cameraPosition.xz),fb=smoothstep(650.,1250.,fd)*step(60.,cameraPosition.y);if(fb>0.){float t1=vn(w*.021),t2=vn(w*.0043+9.);c=mix(c,mix(vec3(.115,.112,.108),vec3(.052,.075,.043),smoothstep(.45,.7,t2*.65+t1*.35))*(.7+.6*t1),fb);}}
  if(k==3.||k==4.){float n2=vn(w*2.7);
   if(k==3.){c*=.80+.32*n+.34*(fine-.5)+.08*(n2-.5);
    float ck=smoothstep(.016+fw*.3,.0,abs(vn(w*.6+vn(w*1.9)*.7)-.5))*smoothstep(.56,.72,vn(w*.07+3.));c*=1.-.3*ck*near;c*=1.-.22*smoothstep(.62,.9,vn(w*.33+20.));
    c*=1.-.16*smoothstep(.58,.8,vn(w*vec2(.9,.9)+40.))*near;
    gR=.60+.24*n2;gB=(vec2(vn(w*43.),vn(w*43.+7.3))-.5)*.5*near;}
   else{float wv=vn(w*3.1)*.55+vn(w*11.)*.25+.2*fine,wr=smoothstep(.30,.42,wv+.16*vn(w*.17+6.)),ck=smoothstep(.03+fw*.4,.0,abs(vn(w*1.7+vn(w*4.)*.6)-.5));c=mix(vec3(.085,.084,.078),c*(.80+.2*n),mix(1.,wr*(1.-.75*ck),near*.8));gR=.55;}
   gPud=uWet*smoothstep(.42,.60,vn(w*.13+11.)*.7+vn(w*.5)*.3);}
  // 7 補丁與挖管回填、8 人孔蓋、9 排水格柵、10 水溝蓋、11 封縫柏油膠、12 步道邊的土
  else if(k==7.){c*=.84+.22*n+.42*(fine-.5)*near;gR=.5+.2*fine;gPud=uWet*smoothstep(.42,.60,vn(w*.13+11.)*.7+vn(w*.5)*.3);}
  else if(k==8.){float r=length(vGu);if(r>1.)discard;float rg=smoothstep(.86,.89,r)-smoothstep(.95,.98,r),gd=step(.55,fract(vGu.x*5.))*step(.55,fract(vGu.y*5.+.5*floor(vGu.x*5.)))*(1.-step(.8,r));c*=(.62+.85*gd*near+.5*rg)*(.8+.4*vn(w*7.));c=mix(c,c*vec3(1.35,.92,.66),.5*smoothstep(.45,.75,vn(w*4.)));gR=.34;gPud=uWet*.75*(1.-gd);}
  else if(k==9.){float sl=step(.42,fract(vGu.x*9.))*step(.1,vGu.y)*step(vGu.y,.9)*step(.03,vGu.x)*step(vGu.x,.97);c*=mix(.95,.10,sl*mix(.6,1.,near));gR=.4;gPud=uWet*.5*(1.-sl);}
  else if(k==10.){float jt=smoothstep(.03+fw,.0,abs(fract(vGu.y/.6)-.5)*.6),sl=step(abs(fract(vGu.y/.6+.5)-.5),.05)*step(.3,vGu.x)*step(vGu.x,.7)*step(.5,h21(vec2(floor(vGu.y/.6+.5),3.)));c*=(.70+.34*n+.2*(fine-.5))*(1.-.5*jt*near)*(1.-.8*sl*near)*(.86+.22*h21(vec2(floor(vGu.y/.6),7.)));gR=.86;gPud=uWet*smoothstep(.5,.7,vn(w*.9)*.6+vn(w*.3)*.4);}
  else if(k==11.){c=vec3(.016)*(.8+.4*fine);gR=.3;gPud=uWet*.7;}
  else if(k==12.){float e=min(vGu.x,1.-vGu.x),q=vn(w*2.7)*.6+vn(w*8.)*.4;if(e<q*.26)discard;c*=.72+.42*n+.5*(fine-.5)*near;c*=1.-.35*step(.8,vn(w*21.))*near;gR=.95;gPud=uWet*smoothstep(.55,.7,vn(w*.6));}
  else if(k==0.||k==2.||k==6.){vec2 q=w/(k==2.?vec2(.3,.3):vec2(.4,.2));q.x+=k==2.?0.:.5*mod(floor(q.y),2.);vec2 f=fract(q);float gr=1.-smoothstep(.0,.1,min(min(f.x,1.-f.x)*2.,min(f.y,1.-f.y))),fade=1.-smoothstep(.05,.2,fw);if(k==6.)fade=0.;c*=.80+.34*n+.26*(h21(floor(q))-.5)*fade+.1*(fine-.5);c*=1.-.42*gr*fade;c*=1.-.25*smoothstep(.55,.85,vn(w*.45+5.));vec2 gm=w*1.3;float gum=step(.93,h21(floor(gm)))*smoothstep(.09,.06,length(fract(gm)-.5));c*=1.-.35*gum*near;gR=.86;gPud=uWet*smoothstep(.54,.72,vn(w*.13+11.)*.7+vn(w*.5)*.3);}
  else if(k==1.){${parks.glsl.grass}}
  else{gPud=1.;gR=.05;${parks.glsl.water}}
  c*=mix(1.,.56,uWet*(k==4.?.4:k==5.?0.:1.));diffuseColor.rgb=c;}`,
  fRough:'roughnessFactor=mix(gR,mix(.42,.06,gPud),max(uWet,step(4.5,vK)*step(vK,5.5)));',
  fEnd:`if(uReflOn>.5&&(uWet>.35||vK>4.5&&vK<5.5)){vec4 rp=uReflM*vec4(vFxW.x,0.,vFxW.z,1.);vec2 ru=rp.xy/rp.w;float rr=mix(1.,.12,gPud);vec2 j=(vec2(vn(vFxW.xz*9.),vn(vFxW.xz*9.+31.))-.5)*vec2(.018,.05)*rr;vec3 rc=.5*(textureLod(uRefl,ru+j-vec2(0.,.014*rr),rr*3.8).rgb+textureLod(uRefl,ru+j+vec2(0.,.016*rr),rr*3.8).rgb);vec3 vd=normalize(-vFxView);float fr=.045+.955*pow(1.-max(vd.y,0.),4.);outgoingLight=mix(outgoingLight,rc,fr*mix(.62,1.,gPud)*(vK>4.5&&vK<5.5?1.:smoothstep(.35,.6,uWet)));}`});
 const og=M.ground.onBeforeCompile;M.ground.onBeforeCompile=s=>{og(s);s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\n{float dw=1.-smoothstep(.3,.6,uWet);if(dw>0.&&(gB.x!=0.||gB.y!=0.))normal=normalize(normal+mat3(viewMatrix)*vec3(gB.x,0.,gB.y)*dw);}')};
 // 地面挖洞：遮罩先寫模板值，所有地面層就不畫那一塊（下沉庭園用）
 M.hole=new T.MeshBasicMaterial({colorWrite:false,depthWrite:false,stencilWrite:true,stencilRef:1,stencilFunc:T.AlwaysStencilFunc,stencilZPass:T.ReplaceStencilOp});
 M.ao=new T.ShaderMaterial({transparent:true,depthWrite:false,vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec2 u;void main(){float a=pow(max(0.,1.-u.x),2.);gl_FragColor=vec4(0.,0.,0.,a*.55);}'});
 // 頂點色小物：ast.x 9 一般、10 自發光（ast.y 強度）、11 亮漆、12 金屬
 const light=M.city.nyeLight={value:new T.Vector4()};
 const wash=M.city.nyeWash={value:new T.Vector4()};
 for(const mat of [M.city,M.ground]){
  const compile=mat.onBeforeCompile;
  mat.onBeforeCompile=shader=>{
   compile(shader);
   shader.uniforms.nyeWash=wash;shader.uniforms.nyeLight=light;
   shader.fragmentShader=shader.fragmentShader.replace('#include <common>','#include <common>\nuniform vec4 nyeWash;uniform vec4 nyeLight;')
    .replace('#include <opaque_fragment>',`if(nyeLight.z>0.){
      float dist=length(vFxW.xz-nyeWash.xy);
      float h=vFxW.y;
      float floorY=110.8+34.7*clamp(floor((h-110.8)/34.7+.5),1.,8.);
      float dy=min(abs(h-floorY),abs(h-508.));
      float band=1.-smoothstep(0.,23.,dy);
      float edge=1.-smoothstep(0.,36.,abs(dist-28.));
      float glow=band*edge*(.18+.82*max(0.,normal.y+.35));
      glow+=.035*(1.-smoothstep(20.,300.,dist));
      vec3 tint=mod(floor(nyeWash.z/vec3(65536.,256.,1.)),256.)/255.;
      float towerMask=(1.-smoothstep(34.,43.,dist))*smoothstep(90.,113.,h);
      outgoingLight*=1.-towerMask*min(.55,nyeLight.y*.89+nyeLight.x*.91);
      outgoingLight+=nyeWash.w*glow*tint*tint*(.12+diffuseColor.rgb)*.66;
      outgoingLight+=towerMask*tint*tint*nyeLight.x*.12;
    }
    #include <opaque_fragment>`);
  };
 }
 M.vc=fx(new T.MeshStandardMaterial({vertexColors:true,roughness:.74,metalness:.02}),{key:'vc',vPars:'attribute vec2 ast;varying vec2 vAst;',vMain:'vAst=ast;',fPars:'varying vec2 vAst;',fRough:'if(vAst.x>10.5&&vAst.x<11.5)roughnessFactor=.16;if(vAst.x>11.5)roughnessFactor=.3;',fEmis:'if(vAst.x>11.5)metalnessFactor=.75;if(vAst.x>9.5&&vAst.x<10.5)totalEmissiveRadiance+=vColor.rgb*vAst.y*(.25+uNight);'});
 M.steel=fx(new T.MeshStandardMaterial({color:0xc6ccce,roughness:.5,metalness:.6}),{key:'plain'});
 M.glow=new T.MeshBasicMaterial({map:glow(),transparent:true,blending:T.AdditiveBlending,depthWrite:false,fog:false});
 for(const m of[facades,trees,parks])m.materials?.(M,q);return M}
