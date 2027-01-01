import{mountDeck}from'/assets/home/deck.js?v=20270101';import*as SD from'/assets/home/sound.js?v=20270101';import{mountChip}from'/assets/home/chipC.js?v=20270101c';
const en=document.documentElement.lang==='en',touch=matchMedia('(hover:none)').matches;const cards=[{e:'Enterprise',de:'AI inside your company',t:'企業方案',d:'把 AI 助理裝進你的公司',img:'cardimg/ent.jpg',ai:1,p:['先談一件最常做的事，列清楚費用，再安裝。','你和同事逐項核對，驗收通過才算完成。']},{e:'Teams',de:'Start with one department',t:'部門',d:'行政、財務、業務、客服，先從一個開始',img:'cardimg/dep.jpg',p:['行政：把會議紀錄裡的待辦事項列出來。','財務：把這個月的單據整理成一張表。','業務：查上次報給客戶的價格。']},{e:'Personal',de:'An assistant on your own computer',t:'個人方案',d:'在自己的電腦上裝一位助理',img:'cardimg/per.jpg',ai:1,p:['幫你查文件，裝在自己的 Mac 或 Windows。']},{e:'Work',de:'Things we have built',t:'作品集',d:'我們做過的東西',img:'cardimg/pf.jpg',ai:1,p:['對話、文件、檢索、流程，一次串好。']},{e:'City Ride',de:'Ride through Taipei',t:'城市漫遊',d:'用滑鼠走進台北街頭',img:'cardimg/city.jpg',p:['騎上車，在台北街上逛一圈。']},{e:'Try It',de:'Hands on with AI',t:'AI 實戰體驗',d:'自己動手試一次',img:'cardimg/exp.jpg',p:['不用先懂 AI，照著做就會。']},{e:'Guides',de:'AI in plain words',t:'指南',d:'看得懂的 AI 說明，免費讀',img:'cardimg/gd.jpg',ai:1,p:['用白話講清楚，想到再來查。']},{e:'Data Safety',de:'Who sees what, made clear',t:'資料安全',d:'誰能看什麼，先講清楚',img:'cardimg/sec.jpg',p:['哪些工作要先經人確認，先講清楚。']}];
const sections=[...document.querySelectorAll('main section')];
cards.forEach(c=>{c.img='/assets/home/'+c.img;if(en){c.t=c.e;c.d=c.de}});
await document.fonts.load('400 17px Outfit');
document.querySelector('#motion').hidden=false;const cv=document.querySelector('canvas'),C=mountChip(cv,cards),nav=document.querySelector('#explore'),n=cards.length,max=()=>document.documentElement.scrollHeight-innerHeight,bt=[];
const song='/assets/home/music/night-code.m4a';
// 開場：wait＝游標閃著等人點；dir＝-1 倒帶回筆電
let dir=1,wait=0,rested=0,up=0,lastN=0,ent=0,lit=0;const go_=()=>{wait=0;nud=0;document.body.classList.remove('nud');rested=1;dir=1},back_=()=>{if(still)return;dir=-1;up=0;ty=cy=0;own=false};
let ty=0,cy=0,own=false,s=0,it=0,t=0,hold=false,last=performance.now(),slow=0;const still=matchMedia('(prefers-reduced-motion:reduce)').matches&&!window.tbMotion;if(still)it=9;
cards.forEach((c,i)=>{const b=document.createElement('button');b.textContent=touch?c.t:c.e;b.setAttribute('aria-label',c.t);b.onclick=()=>open_(i);nav.append(b);bt.push(b)});
for(const e of['pointerdown','pointerup','touchend','click'])addEventListener(e,()=>SD.arm(),{capture:true,passive:true});let nud=0;const slide=async()=>{SD.arm();await new Promise(r=>setTimeout(r,60));if(!wait)return;if(SD.state()==='running'||SD.off()||nud&&performance.now()-nud>900)return go_();if(!nud){nud=performance.now();document.body.classList.add('nud')}};addEventListener('keydown',e=>{SD.arm();if(tgt||e.target.closest("#tb-ai-dialog,#tb-ai-launcher"))return;if(wait&&(e.key==='Enter'||e.key===' '||e.key==='ArrowDown'))go_();else if(it>=5&&scrollY<2&&(e.key==='ArrowUp'||e.key==='PageUp'))back_()});addEventListener('click',e=>{if(wait&&!e.target.closest('.night-nav,#snd,#tb-ai-dialog,#tb-ai-launcher'))go_()});{let y0=0;addEventListener('touchstart',e=>y0=e.touches[0].clientY,{passive:true});addEventListener('touchmove',e=>{if(!tgt&&it>=5&&scrollY<2&&e.touches[0].clientY-y0>70)back_()},{passive:true})}
{const b=document.querySelector('#snd');let m=false;try{m=localStorage.tbMusic==='off'}catch{}SD.mute(m);b.classList.toggle('m',m);b.setAttribute('aria-pressed',!m);b.onclick=e=>{e.stopPropagation();m=!m;SD.hush(m);SD.mute(m);if(!m){SD.arm();setTimeout(()=>SD.hush(false),80)}b.classList.toggle('m',m);b.setAttribute('aria-pressed',!m);try{localStorage.tbMusic=m?'off':'on'}catch{}}}const status=()=>({it,dir,wait:!!wait,snd:SD.state(),mu:SD.playing()});
const h=document.querySelector('#h'),end=document.querySelector('#end');document.querySelector('#skip').onclick=e=>{e.stopPropagation();go_();it=Math.max(it,4.45)};
addEventListener('wheel',e=>{if(!document.body.classList.contains('live')||e.ctrlKey||e.target.closest('footer,#tb-ai-dialog,#tb-ai-launcher,.night-nav,.ic.x .tx'))return;e.preventDefault();if(tgt){deck.wheel(e);return}if(it<5){if(dir<0&&e.deltaY>0)dir=1;else if(e.deltaY>0&&wait)slide();else if(e.deltaY<0&&it>.95)back_();return}if(e.deltaY<0&&scrollY<2&&s<.06){up+=-e.deltaY;if(up>90)back_();return}up=0;if(!own){cy=ty=scrollY;own=true}ty=Math.max(0,Math.min(max(),ty+e.deltaY*(e.deltaMode?32:1)*1.1))},{passive:false});
// 進分頁：卡片鼓起來、撲到面前、變成整個畫面
const pg=document.querySelector('#pg');const bi=(e,z)=>en?e:`<span class="bi"><i lang="en" aria-hidden="true">${e}</i><span>${z}</span></span>`;let tgt=0;const jump=i=>{s=i+1;ty=cy=(i+1)/(n+1)*max();own=false;scrollTo(0,cy);C.snap(s)};function open_(i,restore=false){if(!restore)history.pushState({deck:true},'','#'+sections[i].id);it=Math.max(6,it);jump(i);C.op.i=i;tgt=1;document.body.classList.add('pgon');clearTimeout(timer);timer=setTimeout(()=>tgt&&deck.show(i),restore?0:650)}
let timer;function close_(){if(restoring)return;if(history.state?.deck)history.back();else history.replaceState(null,'',location.pathname+location.search);bt[C.op.i].focus({preventScroll:true});document.body.classList.remove('pgon');tgt=0}const deck=mountDeck(pg,cards,i=>{C.op.k=0;open_(i)},close_,bi);addEventListener('keydown',e=>{if(!tgt||e.target.closest('.night-nav,footer,#tb-ai-dialog,#tb-ai-launcher'))return;if(e.key==='Escape'){if(deck.on)deck.back();else{clearTimeout(timer);close_()}}if(e.key==='ArrowDown'||e.key==='PageDown'){e.preventDefault();deck.move(1)}if(e.key==='ArrowUp'||e.key==='PageUp'){e.preventDefault();deck.move(-1)}});cv.onclick=()=>{const i=C.hit();if(i>=0&&!tgt&&it>5)open_(i)};
// 選單字滑過會跳碼再排回來
const scr=(b,a)=>{const K='THINKBIG01<>/+#';let f=0;clearInterval(b.x);b.x=setInterval(()=>{b.textContent=[...a].map((c,k)=>k<f/2?c:K[Math.random()*K.length|0]).join('');if(f++>a.length*2){clearInterval(b.x);b.textContent=a}},30)};if(!touch&&!en)bt.forEach((b,i)=>{b.onpointerenter=()=>scr(b,cards[i].t);b.onpointerleave=()=>scr(b,cards[i].e)});
// 滑鼠帶著亮片
const fx=document.querySelector('#fx'),fg=fx.getContext('2d');let ps=[],lx=0,ly=0;const fs=()=>{fx.width=innerWidth;fx.height=innerHeight};fs();addEventListener('resize',fs);addEventListener('pointermove',e=>{if(e.pointerType==='touch'||still||innerWidth<760)return;const D=Math.min(4,Math.hypot(e.clientX-lx,e.clientY-ly)/13|0);for(let i=0;i<D&&ps.length<120;i++)ps.push({x:lx+(e.clientX-lx)*i/D+Math.random()*10-5,y:ly+(e.clientY-ly)*i/D+Math.random()*10-5,a:(e.clientX-lx)*.03+Math.random()-.5,b:(e.clientY-ly)*.03+Math.random()-.5,l:1,s:1+Math.random()*2.6,h:Math.random()*26+332,r:Math.random()*9});lx=e.clientX;ly=e.clientY});
function sparks(d){if(!ps.length)return;fg.clearRect(0,0,fx.width,fx.height);fg.globalCompositeOperation='lighter';ps=ps.filter(p=>(p.l-=d*1.5)>0);ps.forEach(p=>{p.x+=p.a;p.y+=p.b;p.b+=.03;p.r+=d*9;const k=Math.abs(Math.cos(p.r));fg.fillStyle=`hsla(${p.h+60*k},100%,${62+30*k}%,${p.l*(.25+.75*k)})`;fg.save();fg.translate(p.x,p.y);fg.rotate(p.r*.4);fg.fillRect(-p.s,-p.s*k,p.s*2,p.s*2*k+.6);fg.restore()})}
function step(d){sparks(d);if(!hold)C.op.k+=((tgt?1.002:-.002)-C.op.k)*(1-Math.exp(-d*4.2));C.op.k=Math.max(0,Math.min(1,C.op.k));if(dir<0){it-=d*(it>5?9:it>4.4?1:it>3?1.1:1.25);if(it<=.86){it=.86;dir=1;wait=1e9;rested=0}}else if(!rested&&it>=.86&&it<1){it=.86;if(!wait)wait=1e9}else it+=d*(it<.9?.40:it<3?.72:it<4.45?.42:it<5.6?.55:1);
document.body.classList.toggle('wt',it===.86&&!!wait);{const N='THINK BIG MAKE IT REAL',q=Math.round(Math.max(0,Math.min(1,(it-.9)/1.9))*22);if(dir>0&&q>lastN&&q-lastN<4&&N[q-1]!==' ')SD.key();lastN=q;const e=it>3.02,l=it>3.42;if(dir>0&&e&&!ent&&it<3.4)SD.key(1);ent=e;if(dir>0&&l&&!lit&&it<4){SD.deng();SD.music(song)}lit=l}t+=still?0:d;if(own){cy+=(ty-cy)*(1-Math.exp(-d*(5)));if(Math.abs(ty-cy)<.4){cy=ty;own=false}scrollTo(0,cy)}const g=scrollY/max()*(n+1);s+=(g-s)*(1-Math.exp(-d*(still?99:6)));deck.draw(d);if(!(deck.on&&C.op.k>.995))C.render(it,s,t+4,d);document.body.classList.toggle('in',it>5);h.style.opacity=it>5&&s<.06?1:0;const e=s>n+.93;end.style.opacity=e?1:0;end.style.visibility=e?'visible':'hidden';const k=Math.round(s)-1;bt.forEach((b,i)=>b.classList.toggle('on',i===k));nav.style.opacity=e||it<5?0:1;nav.inert=e||it<5||!!tgt;cv.style.cursor=C.hit()>=0?'pointer':'';}
if(new URLSearchParams(location.search).has('tb_qa'))window.tbQA={status,open:open_,set:(i,q,tt,o)=>{hold=true;it=i;s=q;t=tt;scrollTo(0,q/(n+1)*max());if(o){C.op.i=o[0];C.op.k=o[1]}else C.op.k=0;C.snap(q);for(let k=0;k<7;k++){C.render(i,q,tt+4,.016)}step(.0001)},run:(i,q,d)=>{hold=true;it=i;scrollTo(0,q/(n+1)*max());step(d)},perf:()=>new Promise(r=>{hold=false;it=9;const f=[],a=performance.now();let l=a;(function g(){const x=performance.now();f.push(x-l);l=x;ty=Math.min(max(),(x-a)/5000*max());own=true;x-a>5000?(f.sort((p,q)=>p-q),r({fps:Math.round(f.length/5),p95:Math.round(f[f.length*.95|0]),max:Math.round(f.at(-1))})):requestAnimationFrame(g)})()})};
document.querySelector('#motion').hidden=false;
document.body.classList.add('live');
document.querySelector('main').inert=true;
document.querySelector('#motion').addEventListener('focusin',e=>{
 if(e.target.closest('#explore')&&it<5)it=6;
});
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'&&document.querySelector('.np-more[open]')){
  document.querySelector('.np-more').open=false;
  document.querySelector('.np-more summary').focus();
  e.stopImmediatePropagation();
 }
},true);
document.addEventListener('click',e=>{
 if(!e.target.closest('.np-more'))document.querySelector('.np-more').open=false;
 if(e.target.closest('.np-more a'))document.querySelector('.np-more').open=false;
});
cv.addEventListener('webglcontextlost',()=>{
 document.body.classList.remove('live');
 document.querySelector('#motion').hidden=true;
 document.querySelector('main').inert=false;
 hold=true;window.tbStill?.();
});
let restoring=false;const restore=()=>{const i=sections.findIndex(a=>'#'+a.id===location.hash);
if(i>=0)open_(i,true);else if(tgt){clearTimeout(timer);tgt=0;document.body.classList.remove('pgon');pg.classList.remove('o');restoring=true;while(deck.on)deck.back();restoring=false}}
addEventListener('popstate',restore);restore();
(function f(x){if(document.hidden){requestAnimationFrame(f);return}const d=Math.min(.05,(x-last)/1000||.016);last=x;if(!hold){step(d);slow=d>.026?slow+1:Math.max(0,slow-1);if(slow>40){C.slower();slow=0}}requestAnimationFrame(f)})(last)