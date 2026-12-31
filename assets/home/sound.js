// 開場音效：全部即時合成，只用在打字、Enter、光出來三個時刻
let A=null,out,noise,on=true;
export const arm=()=>{if(!on)return;if(!A){const C=window.AudioContext||window.webkitAudioContext;if(!C)return;A=new C();out=A.createDynamicsCompressor();const g=A.createGain();g.gain.value=.55;out.connect(g).connect(A.destination);noise=A.createBuffer(1,A.sampleRate*.2,A.sampleRate);const d=noise.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1}if(A.state==='suspended')A.resume()};
export const mute=v=>{on=!v;if(A)v?A.suspend():A.resume()};export const off=()=>!on;export const state=()=>A?A.state:'none';
const env=(v,t,a,d)=>{const g=A.createGain();g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(v,t+a);g.gain.exponentialRampToValueAtTime(.0001,t+a+d);g.connect(out);return g};
const osc=(f,t,v,a,d,type='sine',f2)=>{const o=A.createOscillator();o.type=type;o.frequency.setValueAtTime(f,t);if(f2)o.frequency.exponentialRampToValueAtTime(f2,t+a+d);o.connect(env(v,t,a,d));o.start(t);o.stop(t+a+d+.05)};
const hiss=(f,q,t,v,d)=>{const n=A.createBufferSource(),b=A.createBiquadFilter();n.buffer=noise;b.type='bandpass';b.frequency.value=f;b.Q.value=q;n.connect(b).connect(env(v,t,.001,d));n.start(t,Math.random()*.1);n.stop(t+d+.05)};
const ok=()=>on&&A&&A.state==='running';
export const key=big=>{if(!ok())return;const t=A.currentTime,r=.92+Math.random()*.16,v=(big?.20:.11)*(.8+Math.random()*.4);hiss((big?1500:2600)*r,1.1,t,v,.022);osc((big?120:190)*r,t,v*.8,.001,big?.09:.045,'sine',(big?70:120)*r);hiss(3600*r,1.6,t+(big?.085:.05),v*.35,.014)};
export const deng=()=>{if(!ok())return;const t=A.currentTime;[[220,.20,2.6],[440,.13,2.1],[659.3,.085,1.8],[880,.05,1.4],[1318.5,.022,1]].forEach(([f,v,d])=>{osc(f,t,v,.006,d);osc(f*1.003,t,v*.45,.006,d*.9)});osc(110,t,.22,.01,.9,'sine',52);hiss(5200,.6,t,.025,.5)};
// 背景音樂：光出來時淡入；整段解碼後無縫循環；切走分頁暫停、關聲音就停。小聲。
let mg=null,buf=null,src=null,at=0,t0=0,vol=.42,want=null,busy=null;
const stop=()=>{if(!src)return;at=(at+A.currentTime-t0)%buf.duration;const s=src,g=mg,t=A.currentTime;src=null;g.gain.cancelScheduledValues(t);g.gain.setValueAtTime(g.gain.value,t);g.gain.linearRampToValueAtTime(0,t+.4);s.stop(t+.45)};
export const music=async(url,fade=4.5)=>{want=url;if(!on||!A||src||document.hidden)return;if(!buf){busy=busy||fetch(url).then(r=>r.arrayBuffer()).then(b=>A.decodeAudioData(b)).catch(()=>null);buf=await busy;if(!buf){busy=null;return}}if(!on||src||document.hidden||A.state!=='running')return;src=A.createBufferSource();src.buffer=buf;src.loop=true;mg=A.createGain();const t=A.currentTime;t0=t;mg.gain.setValueAtTime(0,t);mg.gain.linearRampToValueAtTime(vol,t+fade);src.connect(mg).connect(A.destination);src.start(t,at)};
export const playing=()=>({p:!!src,at:+at.toFixed(2),g:mg?+mg.gain.value.toFixed(3):0});
document.addEventListener('visibilitychange',()=>{document.hidden?stop():want&&on&&music(want,1.2)});
export const hush=v=>{v?stop():want&&music(want,1.2)};
