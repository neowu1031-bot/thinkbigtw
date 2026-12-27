 
const W=1080,H=1920,B=48,PH=1296,INK='#23211d',SUB='#6f695d',PAPER='#f6f1e6',MARK='#9c3d2c';
export const PHOTO=[W-B*2,PH];
export const logo=new Image();logo.src='img/logo.png';
 
export function drawCard(cv,o){const g=cv.getContext('2d'),F=getComputedStyle(document.body).fontFamily,ft=(w,s)=>g.font=`${w} ${s}px ${F}`,fit=(s,w,z,min,wd)=>{ft(w,z);while(z>min&&g.measureText(s).width>wd)ft(w,z-=2);if(g.measureText(s).width>wd){while(s.length>3&&g.measureText(s+'…').width>wd)s=s.slice(0,-1);s+='…'}return s};
 g.setTransform(1,0,0,1,0,0);g.globalAlpha=1;g.fillStyle=PAPER;g.fillRect(0,0,W,H);
  
 {let s=9;const r=()=>(s=s*16807%2147483647)/2147483647;for(let i=0;i<5200;i++){g.fillStyle=r()<.5?'rgba(120,100,70,.045)':'rgba(255,255,255,.35)';g.fillRect(r()*W,r()*H,1+r()*2,1+r()*2)}}
 g.fillStyle='#1d1f22';g.fillRect(B,B,W-B*2,PH);if(o.photo)g.drawImage(o.photo,B,B,W-B*2,PH);
 {const k=g.createLinearGradient(0,B,0,B+230);k.addColorStop(0,'rgba(17,18,20,.46)');k.addColorStop(1,'rgba(17,18,20,0)');g.fillStyle=k;g.fillRect(B,B,W-B*2,230)}
 if(logo.complete&&logo.naturalWidth)g.drawImage(logo,B+36,B+40,236,236*logo.naturalHeight/logo.naturalWidth);g.fillStyle='#fff';ft(700,26);g.fillText('TB CITY TOUR',B+36,B+128);
 g.textBaseline='alphabetic';g.textAlign='left';const X=B+8,WD=W-B*2-16;let y=B+PH+128;
 g.fillStyle=INK;g.fillText(fit(o.place,800,o.lang==='zh'?92:84,48,WD-270),X-3,y);
 if(o.sub){y+=58;g.fillStyle=SUB;g.fillText(fit(o.sub,500,36,24,WD-270),X,y)}
  
 y=B+PH+296;const col=(x,a,b,wd)=>{g.fillStyle=SUB;g.fillText(fit(a,500,32,22,wd),x,y);g.fillStyle=INK;g.fillText(fit(b,700,54,34,wd),x,y+66)};col(X,o.date,o.time,330);if(o.wx)col(X+372,o.city,o.wx,560);
 postmark(g,W-B-150,B+PH+36,o.mark,F);
 g.strokeStyle='rgba(35,33,29,.22)';g.lineWidth=2;g.beginPath();g.moveTo(X,H-126);g.lineTo(W-X,H-126);g.stroke();
 ft(700,30);g.fillStyle=INK;g.fillText('thinkbigtw.com',X,H-76);ft(400,19);g.fillStyle=SUB;g.textAlign='right';g.fillText(fit(o.credit,400,19,13,WD-270),W-X,H-78);g.textAlign='left'}
 
function postmark(g,x,y,[top,date],F){const c=document.createElement('canvas');c.width=c.height=460;const q=c.getContext('2d');q.translate(230,230);q.rotate(-.2);q.beginPath();q.arc(0,0,128,0,7);q.fillStyle=PAPER;q.globalAlpha=.94;q.fill();q.globalAlpha=1;q.strokeStyle=q.fillStyle=MARK;q.lineWidth=6;q.stroke();q.lineWidth=2.5;q.beginPath();q.arc(0,0,82,0,7);q.stroke();
 q.textAlign='center';q.textBaseline='middle';const L=[...top.toUpperCase()],z=L.length>16?20:26;q.font=`800 ${z}px ${F}`;const w=L.map(s=>q.measureText(s).width+4),sum=w.reduce((a,b)=>a+b,0),R=105;let a=-sum/R/2;L.forEach((s,i)=>{a+=w[i]/R/2;q.save();q.rotate(a);q.fillText(s,0,-R);q.restore();a+=w[i]/R/2});
 q.font=`700 22px ${F}`;q.save();q.fillText('THINK BIG',0,R-2);q.restore();
 q.font=`800 34px ${F}`;q.fillText(date[0],0,-16);q.font=`700 25px ${F}`;q.fillText(date[1],0,20);
  
 q.globalCompositeOperation='destination-out';let s=77;const r=()=>(s=s*16807%2147483647)/2147483647;for(let i=0;i<420;i++){const t=r()*6.28,d=(r()<.5?128:104)+(r()-.5)*30;q.globalAlpha=.55;q.beginPath();q.arc(Math.cos(t)*d,Math.sin(t)*d,r()*2.1,0,7);q.fill()}
 g.drawImage(c,x-230,y-230)}
