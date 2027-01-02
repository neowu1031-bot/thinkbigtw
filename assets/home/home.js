const reduce=matchMedia('(prefers-reduced-motion:reduce)').matches;
const en=document.documentElement.lang==='en';
let chosen=false;
try{chosen=sessionStorage.tbMotion==='on'}catch{}
window.tbMotion=chosen;
// 不播動畫時：首屏放同一台筆電的靜態圖，能播的話附播放鈕
const still=button=>{
 document.documentElement.classList.remove('boot');
 const main=document.querySelector('#main-content');
 if(document.querySelector('#still'))return;
 document.body.classList.add('still');
 const im=new Image(1170,900);im.id='still';im.src='/assets/home/still.webp';im.alt='Think BIG. Make it real.';main.prepend(im);
 const h=main.querySelector('h2'),line=main.querySelector('p');if(line&&!h.dataset.still){h.dataset.still='1';h.textContent=line.textContent;line.remove()}
 if(!button)return;
 const b=document.createElement('button');
 b.id='play-motion';b.type='button';b.textContent=en?'Play the animated version':'看動畫版';
 b.onclick=()=>{
  window.tbMotion=true;
  try{sessionStorage.tbMotion='on'}catch{}
  if(button==='reload')return location.reload();
  document.body.classList.remove('still');im.remove();b.remove();scrollTo(0,0);
  play().then(()=>{const c=document.querySelector('canvas');c.tabIndex=-1;c.focus({preventScroll:true})});
 };
 main.querySelector('small').after(b);
};
window.tbStill=()=>still('reload');
clearTimeout(window.tbBoot);
const play=()=>{setTimeout(()=>document.documentElement.classList.remove('boot'),30000);return load()};
const load=()=>import('/assets/home/motion.js?v=20270102c').catch(()=>{
 document.body.classList.remove('live');document.querySelector('#motion').hidden=true;still('reload');
});
if(!document.createElement('canvas').getContext('webgl2'))still();
else if(!reduce||chosen)play();
else still('play');
