 
 
 
const TL={cruise:8.6,down:3.2,low:3.2};             
const TXT={
 zh:{skip:'跳過',snd:'聲音',cruise:'正在雲上',wait:'城市還在準備，再飛一下',down:'準備降落',low:'快到了',land:'到了',load:'正在準備',fail:'城市沒有載入成功',retry:'再試一次',back:'回到上一站',note:'窗外為示意畫面',same:'兩地時間相同',slow:(a,b,d)=>`${b}比${a}慢 ${d}`,fast:(a,b,d)=>`${b}比${a}快 ${d}`,h:'小時',m:'分',days:{'-1':'前一天',1:'隔天'},aria:(a,b)=>`從${a}飛往${b}`},
 en:{skip:'Skip',snd:'Sound',cruise:'Above the clouds',wait:'Still getting the city ready',down:'Starting our descent',low:'Almost there',land:'Welcome',load:'Getting ready',fail:'The city did not load',retry:'Try again',back:'Go back',note:'The view is illustrative',same:'Same local time',slow:(a,b,d)=>`${b} is ${d} behind ${a}`,fast:(a,b,d)=>`${b} is ${d} ahead of ${a}`,h:'hr',m:'min',days:{'-1':'Day before',1:'Next day'},aria:(a,b)=>`Flying from ${a} to ${b}`}};

 
const D=Math.PI/180,mix=(a,b,t)=>a+(b-a)*t,cl=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),ss=(a,b,x)=>{x=cl((x-a)/(b-a));return x*x*(3-2*x)};
export function sunAt(ms,lat,lon){const d=ms/864e5-10957.5,g=(357.529+.98560028*d)*D,l=(280.459+.98564736*d+1.915*Math.sin(g)+.02*Math.sin(2*g))*D,e=23.439*D,ra=Math.atan2(Math.cos(e)*Math.sin(l),Math.cos(l)),dc=Math.asin(Math.sin(e)*Math.sin(l)),h=(280.46061837+360.98564737*d+lon)*D-ra,f=lat*D,al=Math.asin(Math.sin(f)*Math.sin(dc)+Math.cos(f)*Math.cos(dc)*Math.cos(h));return{alt:al/D,az:(Math.atan2(-Math.sin(h),Math.tan(dc)*Math.cos(f)-Math.sin(f)*Math.cos(h))/D+360)%360}}
const bearing=(a,b)=>{const p=a.lat*D,q=b.lat*D,l=(b.lon-a.lon)*D;return(Math.atan2(Math.sin(l)*Math.cos(q),Math.cos(p)*Math.sin(q)-Math.sin(p)*Math.cos(q)*Math.cos(l))/D+360)%360};
 
const SKY=[[-16,[.008,.014,.038],[.030,.050,.095],[0,0,0],[.05,.07,.13]],[-8,[.016,.032,.09],[.13,.115,.19],[.30,.12,.07],[.07,.075,.14]],[-3,[.045,.095,.235],[.40,.235,.25],[.85,.32,.11],[.36,.17,.15]],[1.5,[.095,.20,.42],[.70,.47,.36],[1.25,.56,.19],[1.05,.50,.26]],[9,[.115,.285,.60],[.66,.66,.66],[.85,.60,.32],[1.32,1.0,.70]],[28,[.075,.245,.60],[.50,.68,.85],[.42,.40,.34],[1.42,1.34,1.20]]];
const sky=a=>{let i=0;while(i<SKY.length-2&&a>SKY[i+1][0])i++;const p=SKY[i],q=SKY[i+1],t=cl((a-p[0])/(q[0]-p[0]));return[1,2,3,4].map(k=>p[k].map((v,j)=>mix(v,q[k][j],t)))};

 
const VS=`#version 300 es
in vec2 p;out vec2 v;void main(){v=p;gl_Position=vec4(p,0.,1.);}`;
const HEAD=`#version 300 es
precision highp float;in vec2 v;out vec4 o;
float h2(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}`;
 
const OUT=HEAD+`
uniform sampler2D N;uniform vec2 uT;uniform mat3 uV;uniform vec3 uZ,uH,uG,uL,uS;uniform float uX,uY,uLow,uFog,uNt,uPx,uStep;
vec3 sky(vec3 d){float y=max(d.y,0.),s=max(dot(normalize(d.xz+1e-5),normalize(uS.xz+1e-5)),0.);vec3 c=mix(uH,uZ,1.-exp(-y*4.6));c+=uG*pow(s,3.)*exp(-y*6.5)*.75;float m=max(dot(d,uS),0.);c+=uL*(pow(m,900.)*5.+pow(m,60.)*.35+pow(m,8.)*.10)*step(.12,uL.r);return c;}
float hgt(vec2 p,float l){vec4 a=textureLod(N,p*.021,l-2.),b=textureLod(N,p*.087+.37,l);return a.r*1.22+b.g*.42-.50;}
float den(vec3 p,float t){float h=hgt(p.xz+p.y*vec2(.5,.3),log2(max(t*.06,1.)));float e=t<26.?(textureLod(N,p.xz*.31+p.y*vec2(.23,.41),0.).g-.5)*.34:0.;return smoothstep(-.06,.42,h+e-p.y+.05);}
vec3 clouds(vec3 d){vec3 bg=sky(d);if(d.y>.02)return bg;float dy=min(d.y,-.0015),t=(uY-1.)/-dy,end=min(uY/-dy,95.),T=1.;vec3 C=vec3(0.);
 float j=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));float q=max(dot(d,uS),0.);vec3 sun=uL*(.92+1.5*pow(q,5.)),amb=mix(uH,uZ,.42)*.92+uL*.05;
 t+=j*(.06+.028*t);for(float i=0.;i<uStep;i++){if(t>end||T<.03)break;vec3 p=vec3(uX+d.x*t,uY+d.y*t,d.z*t);float a=den(p,t),dt=.06+.028*t;if(a>.01){vec3 l=p+uS*.42;float sh=exp(-3.1*max(hgt(l.xz,1.)+.12-l.y,0.));float k=1.-exp(-a*dt*7.);vec3 c=amb*(.36+.72*clamp(p.y,0.,1.))+sun*sh*(.34+.66*clamp(p.y*1.3,0.,1.));float f=1.-exp(-t*.020);c=mix(c,bg,f*f);C+=T*k*c;T*=1.-k;}t+=dt;}
 vec3 floor_=mix(amb*.42,bg,1.-exp(-min(uY/-dy,300.)*.018));return mix(C+T*floor_,bg,smoothstep(-.018,.0,d.y));}

vec2 rnd2(vec2 c){return vec2(h2(c+3.1),h2(c+17.7));}

float lamps(float x,float al,float w,float ds,float fw,float fp){float a=w+fw*.6,l=exp(-x*x/(a*a))*w/a;return l*mix(smoothstep(.42,.08,abs(fract(al/ds)-.5))*1.5,.55,smoothstep(.25,.9,fp/ds));}
vec3 dots(vec2 u,float s,float fp,float cut,vec3 tint){vec2 g=u/s,i=floor(g);float r=h2(i),far=smoothstep(.3,1.1,fp/s);vec2 c=.5+(rnd2(i+5.)-.5)*.6;float b=step(cut,r)*smoothstep(.30,.05,length(fract(g)-c))*(.3+1.7*pow(h2(i+9.),3.));return mix(b,(1.-cut)*.085,far)*mix(tint,h2(i+2.)<.3?vec3(.75,.88,1.):vec3(1.,.86,.62),.6*(1.-far));}
vec3 city(vec3 d){vec3 hz=mix(uH*.9,uH+uG*.25,.5);float dy=min(d.y,-.004),t=uY/-dy;vec2 p=vec2(uX+d.x*t,d.z*t);float fp=t*uPx/max(-dy,.05),fw=t*uPx;
 vec2 w=p+(texture(N,p*.021).rg-.5)*1.15,S=vec2(3.4),c=floor(w/S),f=w/S-c;float a=9.,b=9.;vec2 id=c,ra,rb;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 g=vec2(x,y),r=g+.1+.8*rnd2(c+g)-f;float q=dot(r,r);if(q<a){b=a;rb=ra;a=q;ra=r;id=c+g;}else if(q<b){b=q;rb=r;}}
 vec2 nn=normalize(rb-ra+1e-4);float edge=dot((ra+rb)*.5,nn)*3.4,ea=dot(w,vec2(-nn.y,nn.x)),an=h2(id+7.)*3.1416,cs=cos(an),sn=sin(an);vec2 u=mat2(cs,-sn,sn,cs)*w;
 float n1=texture(N,p*.013+.2).r,n2=texture(N,p*.071+.6).g,dn=smoothstep(.27,.68,n1*.75+n2*.35)*(.45+.55*h2(id+1.7));
 vec2 gb=vec2(.86,.62),gs=gb/vec2(5.,6.);vec2 lb=(abs(fract(u/gb)-.5)-.5)*gb,ls=(abs(fract(u/gs)-.5)-.5)*gs,ib=floor(u/gb+.5);
 vec3 warm=vec3(1.,.58,.24),cool=vec3(1.,.86,.66);
 vec3 L=warm*lamps(edge,ea,.0085,.050,fw,fp)*1.5*(.35+dn);
 L+=mix(warm,cool,step(.6,h2(ib.xx+id)))*lamps(lb.x,u.y,.0060,.043,fw,fp)*1.05*dn*step(.25,h2(ib.xx+id+3.));L+=mix(warm,cool,step(.6,h2(ib.yy+id+1.)))*lamps(lb.y,u.x,.0060,.043,fw,fp)*1.05*dn*step(.25,h2(ib.yy+id+5.));
 L+=warm*(lamps(ls.x,u.y,.0034,.029,fw,fp)+lamps(ls.y,u.x,.0034,.029,fw,fp))*.42*dn*dn;
 L+=dots(u,.019,fp,.74,warm)*1.4*dn+dots(u+3.,.041,fp,.90,cool)*1.8*dn*dn;L+=vec3(.026,.013,.007)*dn*dn;
 vec2 rs=vec2(.031,.023);float far=smoothstep(.25,1.,fp/.027),tone=mix(h2(floor(u/rs)+2.),.5,far),gr=smoothstep(.50,.66,texture(N,p*.13+.4).g);vec3 G=mix(vec3(.27,.27,.25),mix(vec3(.62,.60,.56),vec3(.55,.40,.33),step(.80,h2(floor(u/rs)+6.))*(1.-far)),tone*tone*(.35+.65*dn));G=mix(G,vec3(.13,.21,.10),max((1.-smoothstep(.08,.40,dn))*.85,gr*.75));
 float rw=fw*.7;G=mix(G,vec3(.50,.49,.47),.65*(exp(-edge*edge/((.016+rw)*(.016+rw)))*.016/(.016+rw)+.6*min(1.,exp(-lb.x*lb.x/((.007+rw)*(.007+rw)))+exp(-lb.y*lb.y/((.007+rw)*(.007+rw))))*.007/(.007+rw)));G*=(uZ+uH)*.42+uL*.75*max(uS.y,.08)+.003;
 vec3 g=G*(1.-.65*uNt)+L*uNt*1.7;float fg=1.-exp(-t*mix(.050,.026,uNt));vec3 hh=mix(hz,hz*.8+vec3(.075,.042,.020),uNt);g=mix(g,hh,fg);return mix(g,hh,smoothstep(-.02,.0,d.y));}
void main(){vec3 d=normalize(uV*vec3(v*uT,1.));vec3 c;if(uLow>.5){vec3 cc=uH*.8+uZ*.12;c=d.y<0.?city(d):mix(mix(mix(uH*.9,uH+uG*.25,.5),mix(uH*.9,uH+uG*.25,.5)*.8+vec3(.075,.042,.020),uNt),cc*(.62+.5*texture(N,d.xz/(d.y+.09)*.03+uX*.004).r),smoothstep(.0,.20,d.y));}
 else{c=clouds(d);if(uNt>.3&&d.y>.02){vec2 g=vec2(atan(d.x,d.z),d.y)*46.,i=floor(g);float r=h2(i);c+=step(.955,r)*smoothstep(.13,.02,length(fract(g)-.5-(rnd2(i)-.5)*.6))*(.25+.75*fract(r*91.))*uNt*vec3(.8,.88,1.)*smoothstep(.02,.22,d.y);}}
 vec3 fc=mix(uH,uZ,.25)*.85+uL*.22;c=mix(c,fc,uFog);c=c*(2.51*c+.03)/(c*(2.43*c+.59)+.14);o=vec4(pow(clamp(c,0.,1.),vec3(.4545)),smoothstep(.02,-.02,d.y));}`;
 
const SEAT=HEAD+`
uniform vec2 uR,uC,uW;uniform vec3 uSp;uniform float uCab,uDp,uSh;
float box(vec2 p,vec2 b,float r){vec2 q=abs(p)-b+r;return length(max(q,0.))+min(max(q.x,q.y),0.)-r;}
void main(){vec2 x=(v*.5+.5)*uR;x.y=uR.y-x.y;vec2 p=x-uC;float k=uW.x,r=k*.80,d=box(p,uW,r),aa=.75/uDp;
 float up=clamp(-p.y/uW.y*.5+.5,0.,1.);vec3 base=vec3(.80,.785,.755),lit=vec3(1.,.93,.84)*uCab;
 
 float fall=exp(-max(d,0.)/(k*.95))*(.34+.66*smoothstep(-1.1,1.2,p.y/uW.y));vec3 c=base*(lit*(.78+.22*smoothstep(uR.y,0.,x.y))+uSp*fall*.95);
 float seam=abs(abs(p.x)-k*1.62);c*=1.-.20*smoothstep(1.4,.0,seam)*uCab;c+=base*uSp*.05*smoothstep(2.6,1.4,abs(seam-1.8));
 
 float R1=k*.27,R2=k*.085;float ring=smoothstep(aa,-aa,d-R1);float t1=clamp((R1-d)/(R1-R2),0.,1.);vec2 n=normalize(p/uW+1e-4);
 vec3 rim=base*(lit*(.93+.10*n.y*-1.)+uSp*(.30+.62*t1*t1*(.55+.45*n.y)));rim*=1.-.16*smoothstep(.12,.0,t1)+.05*smoothstep(.0,.10,t1)*smoothstep(.22,.10,t1);c*=1.-.30*exp(-max(d-R1,0.)/(k*.05))*(.55-.45*n.y);c=mix(c,rim,ring);
 float in_=smoothstep(aa,-aa,d-R2);float t2=clamp((R2-d)/R2,0.,1.);vec3 lip=vec3(.20,.20,.205)*(lit*.7+uSp*(.35+1.1*max(n.y,0.)*t2))+uSp*.10*t2;c=mix(c,lip,in_);
 
 float hole=smoothstep(aa,-aa,d),sy=p.y+uW.y-uSh*uW.y*2.,sh=smoothstep(aa,-aa,sy);vec3 sc=base*(lit*.80+uSp*.30)*(1.-.18*smoothstep(-k*.16,0.,sy))*(1.-.35*exp((d)/(k*.09)));float tab=box(p-vec2(0.,uSh*uW.y*2.-uW.y-k*.055),vec2(k*.19,k*.016),k*.016);sc=mix(sc,sc*.72,smoothstep(aa,-aa,tab));sc+=base*uSp*.25*smoothstep(1.6,.2,abs(sy+1.2));
 float A=1.;vec3 gl=vec3(0.);float ga=0.;
 
 ga=.42*exp(d/(k*.085));float rf=smoothstep(.0,.9,sin((p.x*.8+p.y*.45)/k*2.1+.6))*.030*uCab;float hol=smoothstep(aa,-aa,length(p-vec2(0.,uW.y*.90))-k*.016);
 gl=vec3(rf)*vec3(1.,.95,.88);vec4 g4=vec4(gl,ga);g4=mix(g4,vec4(vec3(.10),.75),hol);g4.rgb+=vec3(.0);
 vec4 inn=mix(g4,vec4(sc,1.),sh);c=pow(clamp(c,0.,1.),vec3(.4545));inn.rgb=mix(inn.rgb,pow(clamp(sc,0.,1.),vec3(.4545)),sh);
 vec4 f=mix(vec4(c,1.),inn,hole);f.rgb+=(h2(gl_FragCoord.xy)-.5)/200.*f.a;o=f;}`;
const COPY=HEAD+`uniform sampler2D N;uniform vec2 uR,uC,uW;uniform float uM,uB;void main(){vec2 x=(v*.5+.5)*uR;x.y=uR.y-x.y;vec2 q=(x-uC)/uW;if(max(abs(q.x),abs(q.y))>1.02)discard;q.x*=uM;vec2 u=vec2(q.x,-q.y)*.5/1.03+.5,e=uB*texture(N,u).a/vec2(textureSize(N,0));o=uB>0.?.25*(texture(N,u+e*vec2(.9,.35))+texture(N,u+e*vec2(-.35,.9))+texture(N,u+e*vec2(-.9,-.35))+texture(N,u+e*vec2(.35,-.9))):texture(N,u);o.a=1.;}`;
const WV=`#version 300 es
in vec3 p,n;in vec3 k;uniform mat3 uV;uniform vec2 uT,uR,uC,uW;uniform float uM,uB;out vec3 N,K,P;
void main(){vec3 q=p;q.y+=uB*q.z*q.z*.0011;P=q;N=n;K=k;vec3 e=q*uV;vec2 s=e.xy/uT;s.x*=uM;gl_Position=vec4((uC/uR*2.-1.)*vec2(1.,-1.)*e.z+s*uW*2./uR,(e.z-.2)*.98,e.z);}`;
const WF=`#version 300 es
precision highp float;in vec3 N,K,P;out vec4 o;uniform vec3 uS,uL,uZ,uH;uniform float uFog,uNt,uLt;uniform vec3 uTip;
float ln(float x,float w){float f=fwidth(x);return smoothstep(w+f,w,abs(x))*min(1.,w*3./f);}
void main(){vec3 n=normalize(N);float c=K.x,s=K.y;vec3 b=vec3(.60,.615,.635);b=mix(b,vec3(.74,.75,.76),smoothstep(.115,.095,c)*step(K.z,.5));
 float g=ln(c-.105,.0022)+ln(c-.70,.0030)*step(s,.80)+ln(c-.62,.0018)+.6*ln(fract(s*9.)-.5,.006)*step(c,.70)*step(.105,c)+.9*(ln(s-.33,.0012)+ln(s-.60,.0012)+ln(s-.80,.0012))*step(.70,c);b*=1.-.42*clamp(g,0.,1.)*step(K.z,.5);b*=.94+.06*smoothstep(.0,.6,c);
 vec3 L=uL*max(dot(n,uS),0.)*.62+vec3(dot(mix(uH,uZ,.35),vec3(.3,.5,.2)))*.42+mix(uH,uZ,.25+.25*n.y)*.30;vec3 r=reflect(normalize(P),n);L+=uL*pow(max(dot(r,uS),0.),40.)*.5+uH*.35*pow(1.-abs(dot(normalize(P),n)),3.);
 vec3 col=b*L+vec3(.012,.013,.016)*uLt;float d=length(P-uTip);col+=vec3(.10,1.,.42)*0.;col+=(K.z>1.5?vec3(1.):b)*uLt*vec3(1.,.93,.80)*(.05/(.10+d*d)+(K.z>1.5?1.2:0.));
 vec3 fc=mix(uH,uZ,.25)*.85+uL*.22;col=mix(col,fc,uFog*(1.-exp(-length(P)*.085)));col=col*(2.51*col+.03)/(col*(2.43*col+.59)+.14);o=vec4(pow(clamp(col,0.,1.),vec3(.4545)),1.);}`;

 
function wing(){const V=[],I=[],Z=16,sec=s=>{const z=1+s*Z;return{z,le:10.6-z*.53,ch:mix(6.6,1.55,Math.pow(s,.82)),y:-2.55+z*.088,th:mix(.115,.085,s)}},push=(p,n,k)=>V.push(...p,...n,...k);
 const NS=12,C=[0,.012,.045,.105,.25,.45,.70,1],up=c=>1.9*(.2969*Math.sqrt(c)-.126*c-.3516*c*c+.2843*c*c*c-.1036*c**4)*2.2;
 for(let i=0;i<=NS;i++){const a=sec(i/NS);C.forEach((c,j)=>{const y=q=>a.y+up(q)*a.th*a.ch*.55-q*.05*a.ch,e=.004,dy=(y(Math.min(1,c+e))-y(Math.max(0,c-e)))/((Math.min(1,c+e)-Math.max(0,c-e))*a.ch),l=Math.hypot(dy,1,.088);push([a.le-c*a.ch,y(c),a.z],[dy/l,1/l,-.088/l],[c,i/NS,0]);if(i&&j){const b=i*C.length+j,p=b-C.length;I.push(b,b-1,p,p,b-1,p-1)}})}
  
 const t=sec(1),b0=V.length/9;for(const f of[0,1])for(let i=0;i<=4;i++)for(let j=0;j<=2;j++){const u=i/4,q=j/2,ch=mix(t.ch*.96,.62,u),a=Math.pow(u,1.5);push([t.le-u*1.35-q*ch,t.y-.03+u*1.75,t.z+.05+Math.sin(u*1.2)*.62+f*.03],[0,f?-.35:.35,f?.93:-.93],[q,a,1])}
 for(const f of[0,1])for(let i=0;i<4;i++)for(let j=0;j<2;j++){const a=b0+f*15+i*3+j;I.push(a,a+1,a+3,a+3,a+1,a+4)}
 return{v:new Float32Array(V),i:new Uint16Array(I),tip:[t.le-t.ch*.25,t.y+.25,t.z+.1]}}
 
function noise(n=256){const L=(f,s)=>{const g=new Float32Array(f*f);for(let i=0;i<f*f;i++){let h=Math.imul(i+s*7919+1,0x45d9f3b);h=Math.imul(h^h>>>16,0x45d9f3b);g[i]=((h^h>>>16)>>>0)/4294967296}return(x,y)=>{x*=f/n;y*=f/n;const a=x|0,b=y|0,u=x-a,v=y-b,p=u*u*(3-2*u),q=v*v*(3-2*v),A=a%f,B=(a+1)%f,E=b%f*f,F=(b+1)%f*f;return mix(mix(g[E+A],g[E+B],p),mix(g[F+A],g[F+B],p),q)}};
 const O=[4,8,16,32,64].map((f,i)=>L(f,i+1)),Q=[8,16,32,64].map((f,i)=>L(f,i+21)),d=new Uint8Array(n*n*4);for(let y=0,i=0;y<n;y++)for(let x=0;x<n;x++,i+=4){let a=0,w=.5,b=0,k=.5;for(const f of O){a+=w*f(x,y);w*=.5}for(const f of Q){b+=k*(1-Math.abs(2*f(x,y)-1));k*=.5}d[i]=cl((a/.97-.5)*1.5+.5)*255;d[i+1]=cl((b/.94-.55)*1.5+.5)*255;d[i+2]=0;d[i+3]=255}return d}

 
class View{
 constructor(cv,o,post){this.cv=cv;this.o=o;this.post=post;const g=this.g=cv.getContext('webgl2',{alpha:false,antialias:true,depth:true,powerPreference:'high-performance'});if(!g)throw Error('webgl');this.t=0;this.last=0;this.ready=false;this.ph='';this.S=o.lite?.8:1.1;this.ms=[];this.run=true;this.build()}
 prog(vs,fs){const g=this.g,p=g.createProgram();for(const[t,s]of[[g.VERTEX_SHADER,vs],[g['FRAG' + 'MENT_SHADER'],fs]]){const h=g.createShader(t);g.shaderSource(h,s);g.compileShader(h);if(!g.getShaderParameter(h,g.COMPILE_STATUS)&&!g.isContextLost())throw Error('shader '+String(g.getShaderInfoLog(h)).slice(0,300));g.attachShader(p,h)}g.bindAttribLocation(p,0,'p');g.bindAttribLocation(p,1,'n');g.bindAttribLocation(p,2,'k');g.linkProgram(p);const u={},n=g.getProgramParameter(p,g.ACTIVE_UNIFORMS)||0;for(let i=0;i<n;i++){const a=g.getActiveUniform(p,i);u[a.name]=[g.getUniformLocation(p,a.name),a.type]}return{p,u}}
 use(P,v){const g=this.g;g.useProgram(P.p);for(const k in v){const u=P.u[k];if(!u)continue;const x=v[k];u[1]===g.FLOAT?g.uniform1f(u[0],x):u[1]===g.FLOAT_VEC2?g.uniform2fv(u[0],x):u[1]===g.FLOAT_VEC3?g.uniform3fv(u[0],x):u[1]===g.FLOAT_MAT3?g.uniformMatrix3fv(u[0],false,x):g.uniform1i(u[0],x)}}
 build(){const g=this.g;this.P={out:this.prog(VS,OUT),seat:this.prog(VS,SEAT),copy:this.prog(VS,COPY),wing:this.prog(WV,WF)};this.q=g.createVertexArray();g.bindVertexArray(this.q);g.bindBuffer(g.ARRAY_BUFFER,g.createBuffer());g.bufferData(g.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),g.STATIC_DRAW);g.enableVertexAttribArray(0);g.vertexAttribPointer(0,2,g.FLOAT,false,0,0);
  const w=this.W=wing();this.w=g.createVertexArray();g.bindVertexArray(this.w);g.bindBuffer(g.ARRAY_BUFFER,g.createBuffer());g.bufferData(g.ARRAY_BUFFER,w.v,g.STATIC_DRAW);for(let i=0;i<3;i++){g.enableVertexAttribArray(i);g.vertexAttribPointer(i,3,g.FLOAT,false,36,i*12)}g.bindBuffer(g.ELEMENT_ARRAY_BUFFER,g.createBuffer());g.bufferData(g.ELEMENT_ARRAY_BUFFER,w.i,g.STATIC_DRAW);g.bindVertexArray(null);
  this.nt=g.createTexture();g.bindTexture(g.TEXTURE_2D,this.nt);g.texImage2D(g.TEXTURE_2D,0,g.RGBA8,256,256,0,g.RGBA,g.UNSIGNED_BYTE,noise());g.generateMipmap(g.TEXTURE_2D);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MIN_FILTER,g.LINEAR_MIPMAP_LINEAR);this.ft=g.createTexture();this.fb=g.createFramebuffer();this.tris=w.i.length/3+3}
 size(l){Object.assign(this.o,l);this.cv.width=Math.round(l.w*l.dpr);this.cv.height=Math.round(l.h*l.dpr);this.fw=0}
 target(s){const g=this.g,w=Math.max(8,Math.round(this.o.W[0]*2*s)),h=Math.max(8,Math.round(this.o.W[1]*2*s));if(w===this.fw&&h===this.fh)return;this.fw=w;this.fh=h;g.bindTexture(g.TEXTURE_2D,this.ft);g.texImage2D(g.TEXTURE_2D,0,g.RGBA8,w,h,0,g.RGBA,g.UNSIGNED_BYTE,null);for(const[k,v]of[[g.TEXTURE_MIN_FILTER,g.LINEAR],[g.TEXTURE_MAG_FILTER,g.LINEAR],[g.TEXTURE_WRAP_S,g.CLAMP_TO_EDGE],[g.TEXTURE_WRAP_T,g.CLAMP_TO_EDGE]])g.texParameteri(g.TEXTURE_2D,k,v);g.bindFramebuffer(g.FRAMEBUFFER,this.fb);g.framebufferTexture2D(g.FRAMEBUFFER,g.COLOR_ATTACHMENT0,g.TEXTURE_2D,this.ft,0)}
  
 draw(t,u,low){const g=this.g,o=this.o,below=low>=0,s=o.sun(below?1:.12+.6*u),[Z,H,G,L]=sky(s.alt),nt=1-ss(-7,1,s.alt),R=((s.az-o.va)%360+540)%360-180,sa=Math.max(s.alt,-1.5)*D,m=o.m,yaw=8*D;
   
  const S=[-Math.sin(R*D)*m*Math.cos(sa),Math.sin(sa),Math.cos(R*D)*Math.cos(sa)],sway=o.still?0:Math.sin(t*.42)*.004+Math.sin(t*.93)*.0015,pt=(below?mix(-13.5,-11.5,ss(0,1,low)):mix(-8.2,-11.5,ss(0,1,u)))*D+sway,cy=Math.cos(yaw),sy=Math.sin(yaw),cp=Math.cos(pt),sp=Math.sin(pt),F=[sy*cp,sp,cy*cp],Q=[-cy,0,sy],U=[Q[1]*F[2]-Q[2]*F[1],Q[2]*F[0]-Q[0]*F[2],Q[0]*F[1]-Q[1]*F[0]],V=[...Q,...U,...F];
  const ty=Math.tan(23.5*D),T=[ty*o.W[0]/o.W[1],ty],T3=T.map(x=>x*1.03),fog=below?1-ss(0,.34,low):ss(.30,.92,u),Y=below?mix(1.75,1.12,low):mix(2.35,1.05,ss(0,1,u)),X=t*(below?.30:.42)+(below?40:0),sc=below?Math.min(o.dpr,this.S*1.5):this.S,A={uS:S,uZ:Z,uH:H,uG:G,uL:L,uFog:fog,uNt:nt,uV:V};
  this.target(sc);g.bindFramebuffer(g.FRAMEBUFFER,this.fb);g.viewport(0,0,this.fw,this.fh);g.disable(g.DEPTH_TEST);g.disable(g.BLEND);g.bindVertexArray(this.q);g.bindTexture(g.TEXTURE_2D,this.nt);this.use(this.P.out,{...A,N:0,uT:T3,uX:X,uY:Y,uLow:below?1:0,uPx:2*T3[1]/this.fh,uStep:o.lite?36:52});g.drawArrays(g.TRIANGLES,0,3);
  g.bindFramebuffer(g.FRAMEBUFFER,null);g.viewport(0,0,this.cv.width,this.cv.height);g.clear(g.DEPTH_BUFFER_BIT);g.bindTexture(g.TEXTURE_2D,this.ft);const B={uR:[o.w,o.h],uC:o.C,uW:o.W,uM:m};this.use(this.P.copy,{...B,N:0,uB:below?0:1.25});g.drawArrays(g.TRIANGLES,0,3);
  g.enable(g.DEPTH_TEST);g.enable(g.SCISSOR_TEST);const k=o.dpr;g.scissor((o.C[0]-o.W[0])*k,(o.h-o.C[1]-o.W[1])*k,o.W[0]*2*k,o.W[1]*2*k);g.bindVertexArray(this.w);this.use(this.P.wing,{...A,...B,uT:T,uB:o.still?1:1+.35*Math.sin(t*1.1)+.18*Math.sin(t*2.3),uLt:nt,uTip:this.W.tip});g.drawElements(g.TRIANGLES,this.W.i.length,g.UNSIGNED_SHORT,0);g.disable(g.SCISSOR_TEST);
  g.disable(g.DEPTH_TEST);g.enable(g.BLEND);g.blendFunc(g.ONE,g.ONE_MINUS_SRC_ALPHA);g.bindVertexArray(this.q);const lum=H.map((x,i)=>Math.min(.85,(x*.75+L[i]*.28+Z[i]*.2)*(1-.3*fog*nt)));this.use(this.P.seat,{...B,uSp:lum,uCab:mix(.36,.085,nt),uDp:k,uSh:.115});g.drawArrays(g.TRIANGLES,0,3)}
 say(p){if(p!==this.ph){this.ph=p;this.post({ph:p})}}
  
 step(now){if(!this.run)return;const dt=this.last?Math.min(.1,(now-this.last)/1000):0;if(this.last)this.ms.push(now-this.last);this.last=now;this.t+=dt;if(this.dn===undefined&&this.ready&&this.t>=TL.cruise)this.dn=this.t;const e=this.dn===undefined?-1:this.t-this.dn,u=e<0?0:cl(e/TL.down),low=e<TL.down?-1:cl((e-TL.down)/TL.low);this.say(e<0?this.t>TL.cruise+2?'wait':'cruise':low<0?'down':low<1?'low':'land');this.draw(this.t,u,low);
   
  if(this.ms.length>=40){const a=this.ms.splice(0).sort((x,y)=>x-y)[20];this.post({med:a,S:this.S});if(a>22&&this.S>.5)this.S=Math.max(.5,this.S*.8)}
  if(low>=1){this.run=false;return}this.next()}
 next(){if(!this.run)return;const f=globalThis.requestAnimationFrame;f?f(n=>this.step(n)):setTimeout(()=>this.step(performance.now()),16)}
 still(low){this.draw(low?20:4,0,low?.8:-1)}
 msg(d){if(d.size){this.size(d.size);if(this.o.still)this.still(this.lowed)}if(d.ready)this.ready=true;if('show'in d&&!this.o.still){if(d.show&&!this.run&&this.ph!=='land'){this.run=true;this.last=0;this.next()}else if(!d.show)this.run=false}if('still'in d){this.lowed=d.still;this.still(d.still)}if(d.at){this.o.still=d.at.still;this.run=false;this.draw(...d.at.a);if(d.at.ph)this.say(d.at.ph)}
  if(d.bench){this.run=false;const g=this.g,r={},px=new Uint8Array(4);for(const[n,a]of[['雲上',[5,0,-1]],['雲下',[14,1,.7]]]){const T=[];for(let i=0;i<40;i++){const t0=performance.now();this.draw(a[0]+i*.016,a[1],a[2]);g.readPixels(0,0,1,1,g.RGBA,g.UNSIGNED_BYTE,px);T.push(performance.now()-t0)}T.sort((x,y)=>x-y);r[n]=+T[20].toFixed(1)}this.post({bench:{...r,面數:this.tris,繪製:4,窗外像素:[this.fw,this.fh],S:this.S}})}
  if(d.stop){this.run=false;this.g.getExtension('WEBGL_lose_context')?.loseContext()}}
}
const sunFn=o=>f=>sunAt(o.now,mix(o.a.lat,o.b.lat,f),mix(o.a.lon,o.b.lon,f));
const boot=(cv,o,post)=>{o.sun=sunFn(o);const v=new View(cv,o,post);v.size(o);if(o.still)v.still(false);else v.next();return v};
if(typeof WorkerGlobalScope!=='undefined'&&globalThis instanceof WorkerGlobalScope){let v;onmessage=e=>{try{if(e.data.cv){v=boot(e.data.cv,e.data.o,m=>postMessage(m));postMessage({ok:1})}else v?.msg(e.data)}catch(x){postMessage({err:String(x?.message||x).slice(0,400)})}}}

 
const CSS=`.fl{position:fixed;inset:0;z-index:20;background:#1b1a19;opacity:0;transition:opacity .45s cubic-bezier(.2,.8,.2,1);overflow:hidden;color:#f5f4f2;font:16px/1.4 "Ride TC","PingFang TC","Microsoft JhengHei",system-ui,sans-serif;touch-action:none;user-select:none;-webkit-user-select:none}.fl.on{opacity:1}.fl canvas{position:absolute;inset:0;width:100%;height:100%;transition:opacity .4s}.fl canvas.dim{opacity:0}
.fl nav{position:absolute;top:max(14px,env(safe-area-inset-top));right:16px;display:flex;gap:8px;z-index:2}.fl button{font:500 14px/1 "Ride TC","PingFang TC",system-ui,sans-serif;color:#f5f4f2;background:rgba(17,18,20,.92);border:0;border-radius:4px;min-height:44px;padding:0 16px;cursor:pointer;transition:background .16s,transform .16s}.fl button:hover{background:#26282c}.fl button:active{transform:scale(.97)}.fl button:focus-visible{outline:2px solid #e990b0;outline-offset:2px}.fl [data-k=snd][aria-pressed=true]{background:#f5f4f2;color:#111214}
.fl section{position:absolute;box-sizing:border-box;background:#0c0d0f;border-radius:14px;padding:18px 20px 16px;box-shadow:0 0 0 7px #2a2a2b,0 0 0 8px rgba(255,255,255,.07),0 18px 34px rgba(0,0,0,.38);font-variant-numeric:tabular-nums}.fl dl{display:grid;grid-template-columns:1fr 1fr;margin:0}.fl dl div+div{padding-left:20px;border-left:1px solid rgba(245,244,242,.16)}.fl dt{font-size:14px;color:#b9bbbf}.fl dd{margin:2px 0 0;font-size:38px;line-height:1.1;font-weight:700;letter-spacing:-.01em}.fl dd small{display:block;font-size:12px;font-weight:400;letter-spacing:0;color:#b9bbbf;min-height:0}
.fl .df{margin:12px 0 0;font-size:14px}.fl i{display:block;height:2px;background:#2f3136;margin:14px 0 10px;overflow:hidden}.fl b{display:block;height:100%;background:#e990b0;transform:scaleX(0);transform-origin:0 50%;transition:transform .5s cubic-bezier(.2,.8,.2,1)}.fl .st{display:flex;justify-content:space-between;align-items:baseline;gap:12px;margin:0;font-size:14px}.fl .st small{font-size:11px;color:#94969b;white-space:nowrap}.fl .er{display:flex;gap:8px;margin-top:12px}.fl .er button{background:#26282c}.fl .er button:first-child{background:#e990b0;color:#111214;font-weight:700}.fl [hidden]{display:none}
@media (max-height:480px){.fl section{padding:12px 16px}.fl dd{font-size:28px}.fl i{margin:9px 0 7px}.fl .df{margin-top:7px}}@media (prefers-reduced-motion:reduce){.fl button,.fl b{transition:none}}`;
const el=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!==undefined)e.textContent=x;return e};
const parts=(ms,tz)=>{const p=Object.fromEntries(new Intl.DateTimeFormat('en-GB',{timeZone:tz,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'}).formatToParts(ms).map(x=>[x.type,x.value]));return{hm:p.hour+':'+p.minute,utc:Date.UTC(p.year,p.month-1,p.day,p.hour,p.minute,p.second),day:Date.UTC(p.year,p.month-1,p.day)/864e5}};
 
export const gap=(ms,a,b)=>Math.round((parts(ms,b).utc-parts(ms,a).utc)/6e4);
export function gapText(ms,a,b,lang='zh'){const t=TXT[lang],d=gap(ms,a.tz,b.tz),n=Math.abs(d),h=n/60|0,m=n%60,x=[h&&h+' '+t.h,m&&m+' '+t.m].filter(Boolean).join(' ');return d?t[d<0?'slow':'fast'](a[lang],b[lang],x):t.same}
 
export function layout(w,h,dpr){if(h>=w*1.05){const s=Math.min(w-48,372),sh=196,top=Math.max(66,h*.085),room=h-top-sh-h*.05-34,W=Math.min(w*.345,room/3.05,210);return{w,h,dpr,C:[w/2,top+W*.27+W*1.40+(room-W*3.05)*.35],W:[W,W*1.40],scr:{left:(w-s)/2,width:s,bottom:Math.max(24,h*.05)}}}
 const W=Math.min(h*.265,w*.17,300),s=Math.min(w*.36,380);return{w,h,dpr,C:[w*.34,h*.5],W:[W,W*1.40],scr:{left:Math.min(w*.34+W*2.05,w-s-28),width:s,bottom:Math.max(20,h*.5-105)}}}

 
 
export function flight(o){const lang=o.lang==='en'?'en':'zh',t=TXT[lang],{from:a,to:b}=o,clock=o.now||Date.now,mount=o.mount||document.body,still=o.still??matchMedia('(prefers-reduced-motion:reduce)').matches,touch=matchMedia('(pointer:coarse)').matches;
 const root=el('div','fl'),st=el('style','',CSS),cv=el('canvas'),nav=el('nav'),snd=el('button','',t.snd),skip=el('button','',t.skip),box=el('section'),dl=el('dl'),df=el('p','df'),bar=el('b'),i=el('i'),line=el('p','st'),msg=el('span'),note=el('small','',t.note),er=el('div','er'),re=el('button','',t.retry),bk=el('button','',t.back);
 root.setAttribute('role','region');root.setAttribute('aria-label',t.aria(a[lang],b[lang]));cv.setAttribute('aria-hidden','true');snd.dataset.k='snd';skip.dataset.k='skip';for(const x of[snd,skip,re,bk])x.type='button';snd.setAttribute('aria-pressed','false');msg.setAttribute('role','status');const T=[a,b].map(p=>{const d=el('div'),x=el('dd'),n=document.createTextNode(''),s=el('small');x.append(n,s);d.append(el('dt','',p[lang]),x);dl.append(d);return[p,n,s]});i.append(bar);line.append(msg,note);er.append(re,bk);er.hidden=true;box.append(dl,df,i,line,er);nav.append(snd,skip);root.append(st,cv,nav,box);mount.append(root);
 const tick=()=>{const ms=clock(),d0=parts(ms,a.tz).day;for(const[p,n,s]of T){const q=parts(ms,p.tz);n.data=q.hm;s.textContent=t.days[q.day-d0]||''}df.textContent=gapText(ms,a,b,lang)};tick();const iv=setInterval(tick,1000);
  
 const now=clock(),hd=bearing(a,b),s0=sunAt(now,(a.lat+b.lat)/2,(a.lon+b.lon)/2),df2=x=>Math.abs(((s0.az-x)%360+540)%360-180),m=s0.alt>-8&&df2(hd-82)<df2(hd+82)?-1:1,L=()=>layout(innerWidth,innerHeight,Math.min(devicePixelRatio||1,touch?2:1.5)),place=l=>{for(const k of['left','width','bottom'])box.style[k]=l.scr[k]+'px';return l};
 let send=()=>{},wk=null,view=null,fin=false,dead=false,loaded=false,skipped=false,ph='',res,stat={},t0=performance.now();const done=new Promise(r=>res=r),l0=place(L()),opt={w:l0.w,h:l0.h,dpr:l0.dpr,C:l0.C,W:l0.W,lite:touch||!!o.lite,still,now,a:{lat:a.lat,lon:a.lon},b:{lat:b.lat,lon:b.lon},va:(hd+90*m+360)%360,m};
 const status=p=>{ph=p;msg.textContent=t[p]||''},end=how=>{if(fin)return;fin=true;clearInterval(iv);hum(false);o.onEnd?.(how);root.classList.remove('on');setTimeout(()=>{send({stop:1});wk?.terminate();root.remove();removeEventListener('resize',rs);document.removeEventListener('visibilitychange',vis)},480);res(how)};
 const got=d=>{if(d.ph){status(d.ph);if(d.ph==='land')setTimeout(()=>end('landed'),350)}if(d.med)stat.med=d.med,stat.S=d.S;if(d.bench)stat.bench=d.bench;if(d.err)flat(d.err)};
  
 const flat=e=>{if(dead)return;dead=true;stat.err=e;cv.style.display='none';status(loaded?'land':'load');if(loaded)setTimeout(()=>end('landed'),900)};
 const local=()=>{try{const c2=el('canvas');c2.setAttribute('aria-hidden','true');cv.replaceWith(c2);root.insertBefore(c2,nav);view=boot(c2,opt,got);send=d=>{try{view.msg(d)}catch(e){flat(String(e))}};if(loaded)send({ready:1})}catch(e){flat(String(e?.message||e))}};
 try{if(o.worker===false||!cv.transferControlToOffscreen)throw 0;const off=cv.transferControlToOffscreen();wk=new Worker(new URL(import.meta.url),{type:'module'});wk.onerror=e=>{e.preventDefault?.();wk.terminate();wk=null;local()};wk.onmessage=e=>{if(e.data.err&&!stat.ok){wk.terminate();wk=null;local()}else{if(e.data.ok)stat.ok=1;got(e.data)}};send=d=>wk?.postMessage(d);wk.postMessage({cv:off,o:opt},[off])}catch{if(!wk)local()}
 const rs=()=>{const l=place(L());send({size:{w:l.w,h:l.h,dpr:l.dpr,C:l.C,W:l.W}})},vis=()=>send({show:!document.hidden});addEventListener('resize',rs);document.addEventListener('visibilitychange',vis);
 status(still?'load':'cruise');requestAnimationFrame(()=>requestAnimationFrame(()=>root.classList.add('on')));
  
 const prog=x=>bar.style.transform=`scaleX(${cl(+x||0)})`,ok=()=>{if(fin)return;loaded=true;prog(1);if(skipped||dead){status('land');setTimeout(()=>end(skipped?'skipped':'landed'),dead&&!skipped?900:0);return}if(still){setTimeout(()=>{if(fin)return;cv.classList.add('dim');setTimeout(()=>{send({still:true});cv.classList.remove('dim');status('low');setTimeout(()=>end('landed'),1900)},420)},Math.max(0,2600-(performance.now()-t0)))}else send({ready:1})};
 const go=()=>{er.hidden=true;let p;try{p=typeof o.ready==='function'?o.ready(prog):o.ready}catch(e){p=Promise.reject(e)}Promise.resolve(p).then(ok,()=>{if(fin)return;status('fail');er.hidden=false;re.hidden=typeof o.ready!=='function';bk.hidden=!o.onBack;skip.hidden=true})};
 re.onclick=()=>{skip.hidden=false;prog(0);status(ph==='fail'?'load':ph);go()};bk.onclick=()=>{end('back');o.onBack?.()};
 skip.onclick=()=>{if(loaded)return end('skipped');skipped=true;skip.hidden=true;status('load')};
  
 let ac=null,gn=null;function hum(on){if(!on){if(gn){gn.gain.setTargetAtTime(0,ac.currentTime,.12);const c=ac;setTimeout(()=>c.close?.().catch(()=>{}),600);ac=gn=null}return}if(ac)return;const K=globalThis.AudioContext||globalThis.webkitAudioContext;if(!K)return;ac=new K();const n=ac.sampleRate*4,bf=ac.createBuffer(1,n,ac.sampleRate),d=bf.getChannelData(0);let y=0;for(let k=0;k<n;k++){y=(y+(Math.random()*2-1)*.02)/1.02;d[k]=y*3.2}const f=n/8|0;for(let k=0;k<f;k++){d[n-f+k]*=1-k/f;d[k]*=k/f}
  const mk=(off,fr,q)=>{const s=ac.createBufferSource(),l=ac.createBiquadFilter(),g=ac.createGain();s.buffer=bf;s.loop=true;l.type='lowpass';l.frequency.value=fr;g.gain.value=q;s.connect(l).connect(g).connect(gn);s.start(0,off)};gn=ac.createGain();gn.gain.value=0;gn.connect(ac.destination);mk(0,520,.55);mk(2,170,.8);gn.gain.setTargetAtTime(.22,ac.currentTime,.5);ac.resume?.()}
 snd.onclick=()=>{const on=snd.getAttribute('aria-pressed')!=='true';snd.setAttribute('aria-pressed',on);hum(on);o.onSound?.(on)};
 if(o.sound){snd.setAttribute('aria-pressed','true');hum(true)}
 go();return{done,progress:prog,skip:()=>skip.onclick(),root,send:d=>send(d),get phase(){return ph},get stat(){return stat}}}
 
export async function fly(id,o={}){const F=(await import('../cities-1228f/flights.js')).default,r=F.routes.find(r=>r.id===id)||F.routes[0];return flight({...o,from:F.places[r.from],to:F.places[r.to]})}
