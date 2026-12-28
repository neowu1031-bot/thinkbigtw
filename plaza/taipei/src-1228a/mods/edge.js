// 地圖邊界：施工圍籬與「台北先逛到這裡」告示。圖樣自己畫，沒有任何機關或廠商標誌；只在人靠近邊界時建，一個繪製
import * as T from 'three';import {fx,U} from '../core/fx.js';import {mk,ct} from '../core/tex.js';
const IN=3,H=2.4,W=2.4,NEAR=130;export const LIMIT=5.2;
let m=null,B,world,key='',mat;
function tex(){const[c,g]=mk(1024,512),[e,q]=mk(1024,512);
 // 左上：浪板圍籬兩片；左下：黑黃護欄；右：告示
 for(let x=0;x<512;x+=16){const l=g.createLinearGradient(x,0,x+16,0);l.addColorStop(0,'#8fa39a');l.addColorStop(.35,'#c3d0c9');l.addColorStop(.7,'#a9b9b1');l.addColorStop(1,'#7f9189');g.fillStyle=l;g.fillRect(x,0,16,384)}
 g.fillStyle='rgba(60,66,60,.18)';for(let i=0;i<60;i++){const x=(i*97)%512,h=20+(i*53)%90;g.fillRect(x,384-h,3+(i%4)*3,h)}
 g.fillStyle='#e9ebe6';g.fillRect(0,40,512,46);g.save();g.beginPath();g.rect(0,40,512,46);g.clip();g.fillStyle='#d9642b';for(let x=-64;x<560;x+=64){g.beginPath();g.moveTo(x,86);g.lineTo(x+32,86);g.lineTo(x+64,40);g.lineTo(x+32,40);g.fill()}g.restore();
 g.fillStyle='#5f6b66';for(const x of[0,250,502])g.fillRect(x,0,10,384);g.fillRect(0,0,512,9);g.fillStyle='#8b8a84';g.fillRect(0,362,512,22);
 g.fillStyle='#e8b71c';g.fillRect(0,384,512,128);g.save();g.beginPath();g.rect(0,384,512,128);g.clip();g.fillStyle='#1b1b1b';for(let x=-128;x<640;x+=96){g.beginPath();g.moveTo(x,512);g.lineTo(x+48,512);g.lineTo(x+138,384);g.lineTo(x+90,384);g.fill()}g.restore();
 g.fillStyle='#1c1c1c';g.fillRect(512,0,512,256);g.fillStyle='#f0b81f';g.fillRect(520,8,496,240);g.fillStyle='#1c1c1c';g.textAlign='center';g.textBaseline='middle';g.font='800 88px "Ride TC",sans-serif';g.fillText('台北先逛到這裡',768,98,468);g.font='700 30px "Ride TC",sans-serif';g.fillText('This is as far as Taipei goes for now',768,190,460);
 q.fillStyle='#000';q.fillRect(0,0,1024,512);q.drawImage(c,512,0,512,256,512,0,512,256);
 const a=ct(c),b=ct(e);return[a,b]}
export async function init(o){({world}=o);B=o.box;await Promise.race([Promise.all([document.fonts.load('800 88px "Ride TC"','台北先逛到這裡'),document.fonts.load('700 30px "Ride TC"','Map')]),new Promise(f=>setTimeout(f,3000))]).catch(()=>{});const[a,b]=tex();
 mat=fx(new T.MeshStandardMaterial({map:a,emissiveMap:b,emissive:0xffffff,emissiveIntensity:0,roughness:.8,metalness:.05}),{key:'plain'});m=new T.Mesh(new T.BufferGeometry(),mat);m.frustumCulled=false;m.visible=false;m.receiveShadow=!o.lite;o.scene.add(m);key=''}
// 四邊：[名稱, 邊上一點到人的座標軸, 朝內法線]
const S=[['west',0,1,0],['north',1,0,1],['east',2,-1,0],['south',3,0,-1]];
export const nearest=(x,z)=>{const d=[x-B[0],z-B[1],B[2]-x,B[3]-z];let i=0;for(let k=1;k<4;k++)if(d[k]<d[i])i=k;return{d:d[i]-LIMIT,side:S[i][0],nx:S[i][2],nz:S[i][3]}};
export function update(x,z){if(!m)return;mat.emissiveIntensity=U.uNight.value*.32;const k=S.map(([,i])=>{const d=i===0?x-B[0]:i===1?z-B[1]:i===2?B[2]-x:B[3]-z;return d<NEAR?Math.round((i%2?x:z)/24):'-'}).join()+world.ver;if(k===key)return;key=k;if(/^-,-,-,-/.test(k)){m.visible=false;return}
 const P=[],N=[],V=[],I=[];const quad=(c,ax,up,n,u0,v0,u1,v1)=>{const b=P.length/3;for(const[s,t]of[[-1,0],[1,0],[1,1],[-1,1]]){P.push(c[0]+ax[0]*s+up[0]*t,c[1]+ax[1]*s+up[1]*t,c[2]+ax[2]*s+up[2]*t);N.push(...n);V.push(s<0?u0:u1,t?v1:v0)}I.push(b,b+1,b+2,b,b+2,b+3)};
 for(const[,i,nx,nz]of S){const d=i===0?x-B[0]:i===1?z-B[1]:i===2?B[2]-x:B[3]-z;if(d>=NEAR)continue;const L=i%2?x:z,a=Math.floor((L-NEAR)/W),e=Math.ceil((L+NEAR)/W),lo=(i%2?B[0]:B[1])+IN,hi=(i%2?B[2]:B[3])-IN,at=(l,o)=>i===0?[B[0]+IN+o,l]:i===1?[l,B[1]+IN+o]:i===2?[B[2]-IN-o,l]:[l,B[3]-IN-o],tx=nz,tz=-nx;
  for(let j=a;j<e;j++){const l=(j+.5)*W;if(l<lo||l>hi)continue;const p=at(l,0);if(world.inB(p[0],p[1]))continue;const h=W/2;quad([p[0],0,p[1]],[tx*h,0,tz*h],[0,H,0],[nx,0,nz],0,.25,.5,1);
   if(j%5===0){const s=at(l,.08);quad([s[0],.62,s[1]],[tx*1.9,0,tz*1.9],[0,1.9,0],[nx,0,nz],.5,.5,1,1)}
   // 前方黑黃護欄，告示前面留空
   else if(j%5===2||j%5===-3){const s=at(l,.75),t=at(l,.55);quad([s[0],.35,s[1]],[tx*1.05,0,tz*1.05],[0,.5,0],[nx,0,nz],0,0,.5,.25);quad([s[0],.85,s[1]],[tx*1.05,0,tz*1.05],[t[0]-s[0],0,t[1]-s[1]],[0,1,0],.01,.01,.04,.02);for(const w of[-.8,.8])quad([s[0]+tx*w,0,s[1]+tz*w],[tx*.05,0,tz*.05],[0,.35,0],[nx,0,nz],.3,.01,.31,.02)}}}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('normal',new T.Float32BufferAttribute(N,3));g.setAttribute('uv',new T.Float32BufferAttribute(V,2));g.setAttribute('color',new T.Float32BufferAttribute(new Float32Array(P.length).fill(1),3));g.setIndex(I);m.geometry.dispose();m.geometry=g;m.visible=I.length>0}
