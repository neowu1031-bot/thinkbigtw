 
export const id='tiers';
 
 
export const Q={
 lite:{lite:1,texN:512,cards:26,cardsFar:10,shadow:0,refl:0,bloom:0,msaa:0,dpr:1.25,cars:17,peds:14,rB:390,rD:70,rM:900,curb:0},
 phone:{lite:1,phone:1,texN:1024,cards:40,cardsFar:12,shadow:1024,shE:40,refl:0,bloom:0,msaa:0,dpr:1.75,cars:21,peds:21,rB:425,rD:98,rM:850,curb:0},
 mid:{lite:0,texN:1024,cards:60,cardsFar:14,shadow:1536,refl:.33,bloom:1,msaa:2,dpr:1.25,cars:50,peds:75,rB:700,rD:170,rM:1e5,curb:1},
 high:{lite:0,texN:1024,cards:92,cardsFar:18,shadow:2048,refl:.33,bloom:1,msaa:2,dpr:1.5,cars:80,peds:120,rB:900,rD:240,rM:1e5,curb:1}};
export const pick=(p,touch)=>({low:'lite',lite:'lite',phone:'phone',mid:'mid',high:'high'})[p.get('q')]||(touch?'phone':'high');
 
export const phoneSteps=[a=>a.dpr(.8,1.4),a=>a.trees(0),a=>a.shadow(false),a=>a.radius(.62),a=>a.dpr(.85,1.2),a=>a.crowd(.5),a=>a.dpr(.8,1)];
export const steps=[a=>a.dpr(.82,.95),a=>a.reflect(.3),a=>a.radius(.75),a=>a.dpr(.82,.8),a=>a.crowd(.5),a=>a.reflect(0),a=>a.shadow(false),a=>a.radius(.7)];
