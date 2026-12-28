// 畫布貼圖工具（零下載）。牆面貼圖每層 4 開間×4 樓：RGB＝顏色（窗框陰影烘進去），A＝玻璃
import * as T from 'three';
let s=1;export const R=()=>{s=Math.imul(s^s>>>15,0x2c1b3c6d)+0x9e3779b9|0;let t=s^s>>>12;t=Math.imul(t,0x297a2d39);return((t^t>>>15)>>>0)/4294967296};
export const seed=v=>{s=v};
export const mk=(w,h=w)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return[c,c.getContext('2d',{willReadFrequently:true})]};
export const shade=(h,k)=>{const n=parseInt(h.slice(1),16);return'rgb('+[n>>16,n>>8&255,n&255].map(v=>Math.max(0,Math.min(255,v*k|0)))+')'};
export function tiles(g,N,base,tw,th,v=.1,gr=.8){g.fillStyle=shade(base,gr);g.fillRect(0,0,N,N);for(let y=0,j=0;y<N;y+=th,j++)for(let x=0;x<N;x+=tw){g.fillStyle=shade(base,1-v/2+R()*v);g.fillRect(x+.5,y+.5,tw-1,th-1)}}
export function stains(g,N,n,a){for(let i=0;i<n;i++){const x=R()*N,y=R()*N,h=N*(.05+R()*.3),w=N*(.004+R()*.02),q=g.createLinearGradient(0,y,0,y+h);q.addColorStop(0,`rgba(40,34,28,${a*R()})`);q.addColorStop(1,'rgba(40,34,28,0)');g.fillStyle=q;g.fillRect(x,y,w,h)}}
export function win(g,m,x,y,w,h,{fr='#8a8d8c',pan=2,tr=0,deep=1,cur=.5}={}){const u=w/60;g.fillStyle='rgba(0,0,0,.42)';g.fillRect(x-3*u,y-3*u,w+6*u,h+6*u);g.fillStyle=fr;g.fillRect(x-1.5*u,y-1.5*u,w+3*u,h+3*u);
 const q=g.createLinearGradient(0,y,0,y+h);q.addColorStop(0,'#18242b');q.addColorStop(.5,'#33454e');q.addColorStop(1,'#1f2c33');g.fillStyle=q;g.fillRect(x,y,w,h);if(R()<cur){g.fillStyle=['rgba(222,214,196,.55)','rgba(180,196,190,.5)','rgba(206,180,160,.5)'][R()*3|0];const k=.2+R()*.5;g.fillRect(x,y,w*k,h)}
 m.fillStyle='#fff';m.fillRect(x,y,w,h);g.fillStyle=fr;m.fillStyle='#000';for(let i=1;i<pan;i++){const a=x+w*i/pan-1.3*u;g.fillRect(a,y,2.6*u,h);m.fillRect(a,y,2.6*u,h)}if(tr){g.fillRect(x,y+h*tr,w,2.4*u);m.fillRect(x,y+h*tr,w,2.4*u)}
 const d=g.createLinearGradient(0,y,0,y+h*.35*deep);d.addColorStop(0,'rgba(0,0,0,.62)');d.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=d;g.fillRect(x,y,w,h*.35*deep);g.fillStyle='rgba(255,255,255,.28)';g.fillRect(x-4*u,y+h+1.5*u,w+8*u,2.2*u);g.fillStyle='rgba(0,0,0,.3)';g.fillRect(x-4*u,y+h+3.7*u,w+8*u,4*u)}
export function wallArray(N,L){const D=new Uint8Array(N*N*4*L.length);L.forEach((f,l)=>{s=99+l*7;const[,g]=mk(N),[,m]=mk(N);m.fillStyle='#000';m.fillRect(0,0,N,N);f(g,m,N,N/4);const a=g.getImageData(0,0,N,N).data,b=m.getImageData(0,0,N,N).data,o=l*N*N*4;for(let y=0;y<N;y++)for(let x=0;x<N;x++){const i=(y*N+x)*4,q=o+((N-1-y)*N+x)*4;D[q]=a[i];D[q+1]=a[i+1];D[q+2]=a[i+2];D[q+3]=b[i]}});
 const t=new T.DataArrayTexture(D,N,N,L.length);t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;t.generateMipmaps=true;t.anisotropy=8;t.needsUpdate=true;return t}
export const ct=(c)=>{const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t};
export function glow(){const[c,g]=mk(64);const q=g.createRadialGradient(32,32,0,32,32,32);q.addColorStop(0,'rgba(255,255,255,1)');q.addColorStop(.35,'rgba(255,255,255,.42)');q.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=q;g.fillRect(0,0,64,64);return ct(c)}
