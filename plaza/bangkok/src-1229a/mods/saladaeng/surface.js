import * as T from 'three'
import {fx} from '../../core/fx.js'

// Local coordinates keep the shade aligned with the station as the sun moves.
export const shade=`
 vec2 delta=vFxW.xz-vec2(-18.3,8.1);
 float along=dot(delta,vec2(-.9136,.4066));
 float across=abs(dot(delta,vec2(-.4066,-.9136)));
 float width=mix(4.5,8.3,smoothstep(43.,53.,along));
 float cover=(1.-smoothstep(width-1.,width+2.,across))*(1.-smoothstep(4.,8.,vFxW.y));
 float edge=smoothstep(0.,9.,min(along,140.-along));
 float warmLight=smoothstep(9.,11.,across)*(1.-smoothstep(2.,4.,vFxW.y));
 if(vAst.x>13.5){
   vec2 tile=vec2(along/.7,across/.6);
   float pattern=h21(floor(tile));
   float grain=vn(vFxW.xz*3.);
   diffuseColor.rgb*=.68+.37*pattern+.22*grain;
   diffuseColor.rgb*=1.-.24*smoothstep(.6,.92,vn(vFxW.xz*.42));
 }
 diffuseColor.rgb*=1.-cover*.49;
 diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.35,.38,.41),.48*(1.-edge));
`
export const light=`
 totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.,.76,.47)*warmLight*(.12+.56*uNight);
 if(vAst.x>9.5&&vAst.x<10.5)totalEmissiveRadiance+=vColor.rgb*vAst.y*(.18+uNight);
 if(vAst.x>11.5&&vAst.x<13.5)metalnessFactor=.62;
`
export function surface(){
 return fx(new T.MeshStandardMaterial({vertexColors:true,roughness:.71,side:T.DoubleSide}),{
   key:'saladaeng',vPars:'attribute vec2 ast;varying vec2 vAst;',vMain:'vAst=ast;',
   fPars:'varying vec2 vAst;',fMap:shade,fEmis:light,
   fRough:'if(vAst.x>11.5&&vAst.x<13.5)roughnessFactor=mix(.61,.18,uWet);'
 })
}
