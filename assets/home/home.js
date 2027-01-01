const reduce=matchMedia('(prefers-reduced-motion:reduce)').matches;
const en=document.documentElement.lang==='en';
let chosen=false;
try{chosen=sessionStorage.tbMotion==='on'}catch{}
window.tbMotion=chosen;
const showButton=reload=>{
 if(document.querySelector('#play-motion'))return;
 const b=document.createElement('button');
 b.id='play-motion';b.type='button';b.textContent=en?'Play the animated version':'看動畫版';
 b.onclick=()=>{
  window.tbMotion=true;
  try{sessionStorage.tbMotion='on'}catch{}
  if(reload)return location.reload();
  b.remove();scrollTo(0,0);play();
 };
 document.querySelector('#main-content h2+a').after(b);
};
window.tbStill=()=>showButton(true);
const play=()=>import('/assets/home/motion.js?v=20270101c').catch(()=>{
 document.body.classList.remove('live');document.querySelector('#motion').hidden=true;showButton(true);
});
if(document.createElement('canvas').getContext('webgl2')){
 if(!reduce||chosen)play();else showButton(false);
}
