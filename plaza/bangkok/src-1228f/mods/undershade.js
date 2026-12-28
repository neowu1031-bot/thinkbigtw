 
import * as T from 'three';import {U} from '../core/fx.js';
export const id='undershade';
 
export function init({scene,tracks,w=15,k=.5}){const v=[],uv=[],ix=[];for(const P of tracks){let s=0;for(let i=0;i<P.length;i++){const a=P[Math.max(0,i-1)],b=P[Math.min(P.length-1,i+1)],l=Math.hypot(b[0]-a[0],b[1]-a[1])||1,nx=-(b[1]-a[1])/l,nz=(b[0]-a[0])/l,n=v.length/3;if(i)s+=Math.hypot(P[i][0]-P[i-1][0],P[i][1]-P[i-1][1]);for(const e of[-1,1]){v.push(P[i][0]+nx*e*w/2,.045,P[i][1]+nz*e*w/2);uv.push(e,s)}if(i)ix.push(n-2,n-1,n,n,n-1,n+1)}}
 if(!ix.length)return null;const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(v,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(ix);
 const m=new T.Mesh(g,new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2,uniforms:{uNight:U.uNight,k:{value:k}},vertexShader:'varying vec2 u;varying float d;void main(){u=uv;vec4 p=viewMatrix*vec4(position,1.);d=-p.z;gl_Position=projectionMatrix*p;}',fragmentShader:'varying vec2 u;varying float d;uniform float uNight,k;void main(){float e=1.-smoothstep(.45,1.,abs(u.x));gl_FragColor=vec4(.02,.014,.011,e*k*(1.-.6*uNight)*(1.-smoothstep(120.,260.,d)));}'}));
 m.frustumCulled=false;m.renderOrder=12;scene.add(m);return m}
