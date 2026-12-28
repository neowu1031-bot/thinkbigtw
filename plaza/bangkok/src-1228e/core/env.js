 
const L=globalThis.location;
export const LOCAL=!L||/^(localhost|127\.0\.0\.1)$/.test(L.hostname);
const raw=new URLSearchParams(L?.search||'');
export const P=LOCAL?raw:new URLSearchParams([...raw].filter(([k])=>k==='lang'||k==='go'));
 
if(!['zh','en'].includes(P.get('lang')))P.delete('lang');
export const LINK={ride:null};
