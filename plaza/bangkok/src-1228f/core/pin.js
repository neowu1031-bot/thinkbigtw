 
const R=Math.PI/180,un=d=>((d+180)%360+360)%360-180,TOP=32;
 
export function half(fov,asp,pitch=0){const v=Math.tan(fov*R/2),x=v*asp,c=Math.cos(pitch*R),s=Math.sin(pitch*R);let m=Math.atan(x);for(let i=0;i<=48;i++){const y=v*(i/24-1),f=c-y*s,a=Math.atan2(x,f);if(Math.atan2(y*c+s,Math.hypot(x,f))<=TOP*R&&a>m)m=a}return m/R}
 
export function lens(view,fov,asp,pitch=0){const L=un(view.left),Q=un(view.right),a=un(view.min),b=un(view.max);let h=half(fov,asp,pitch),n=0;while(n++<80&&Math.min(b,Q-h)-Math.max(a,L+h)<10&&fov>12){fov*=.97;h=half(fov,asp,pitch)}return{fov,half:h,lo:Math.max(a,L+h),hi:Math.min(b,Q-h)}}
export const PITCH=[-5,45],clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),bear=a=>un(a/R+90),rad=b=>(b-90)*R;
 
export function hold(s,h,p,fov,asp){p=clamp(p,...PITCH);const o=lens(s.view,fov,asp,p);return{h:clamp(un(h),o.lo,o.hi),p,fov:o.fov,half:o.half,lo:o.lo,hi:o.hi}}

 
export function stationLens(view,dir,pitch=0,zoom=1){
 const h=clamp(Number.isFinite(dir)?dir:view.min,view.min,view.max)
 const p=view.rise===false?0:clamp(Number.isFinite(pitch)?pitch:0,...PITCH)
 return {h,p,fov:view.zoom===false?58:58/clamp(Number.isFinite(zoom)?zoom:1,.7,2)}
}
