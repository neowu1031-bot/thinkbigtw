// 分享圖版型（1080×1920）：上半是遊戲畫面，下半是走過的街道與路線。還車明信片
// 全部用 textContent／fillText 畫字；地圖來源與「外觀為示意」固定在最下面一行
const W=1080,H=1920,M=84,SEAM=1010,PK='#e990b0',WH='#f5f4f2',MU='#c4c5c8',BK='#17181b';
export const PHOTO=[W,SEAM+90];
export const logo=new Image();logo.src='img/logo.png';
const inkW=[0,1.6,2.4,3.6,5.5,7.5];
/* 街道底圖：roads=[[等級,[[x,z]…]]…]，path=[[x,z]…]；北在上，路線置中 */
function streets(g,o,box){const[bx,by,bw,bh]=box,P=o.path?.length?o.path:[o.at||[0,0]];let a=1e9,b=1e9,c=-1e9,d=-1e9;for(const[x,z]of P){a=Math.min(a,x);b=Math.min(b,z);c=Math.max(c,x);d=Math.max(d,z)}
 const k=Math.min(bw/Math.max(c-a,320),bh/Math.max(d-b,180)),cx=(a+c)/2,cz=(b+d)/2,X=x=>bx+bw/2+(x-cx)*k,Y=z=>by+bh/2+(z-cz)*k,min=k<.12?4:k<.25?3:k<.5?2:1;
 const line=p=>{g.beginPath();p.forEach((q,i)=>i?g.lineTo(X(q[0]),Y(q[1])):g.moveTo(X(q[0]),Y(q[1])))};
 g.save();g.beginPath();g.rect(0,SEAM,W,H-SEAM);g.clip();g.lineJoin=g.lineCap='round';
 for(const[r,col]of o.areas||[]){line(r);g.closePath();g.fillStyle=col;g.fill()}
 for(const[cl,p]of o.roads||[]){if(cl<min)continue;let on=false;for(const q of p){const y=Y(q[1]),x=X(q[0]);if(x>-200&&x<W+200&&y>SEAM-200&&y<H+200){on=true;break}}if(!on)continue;line(p);g.strokeStyle=cl>=4?'#5a5f66':cl>=3?'#4b5056':'#383c41';g.lineWidth=Math.max(1.5,(inkW[cl]||3)*Math.min(1.7,.7+k));g.stroke()}
 g.restore();return{draw(){if(P.length<2)return;line(P);g.strokeStyle=BK;g.lineWidth=22;g.stroke();g.strokeStyle=PK;g.lineWidth=11;g.stroke();dot(g,X(P[0][0]),Y(P[0][1]),0);dot(g,X(P.at(-1)[0]),Y(P.at(-1)[1]),1)}}}
function dot(g,x,y,end,r=17){g.beginPath();g.arc(x,y,r,0,7);g.fillStyle=end?PK:BK;g.fill();g.lineWidth=7;g.strokeStyle=WH;g.stroke()}
export function drawCard(cv,o){const g=cv.getContext('2d'),zh=o.lang==='zh',F=getComputedStyle(document.body).fontFamily,ft=(w,s)=>g.font=`${w} ${s}px ${F}`;
 const wrap=(s,wd)=>{const r=[];let l='';for(const u of zh?[...s]:s.split(/(?<= )/)){if(l&&g.measureText(l+u.trimEnd()).width>wd&&!(zh&&/[，。、！]/.test(u))){r.push(l.trimEnd());l=u}else l+=u}r.push(l);return r},fit=(s,w,z,min,wd)=>{ft(w,z);while(z>min&&g.measureText(s).width>wd)ft(w,z-=2);if(g.measureText(s).width>wd){while(s.length>4&&g.measureText(s+'…').width>wd)s=s.slice(0,-1);s+='…'}return s};
 g.setTransform(1,0,0,1,0,0);g.shadowColor='transparent';g.fillStyle=BK;g.fillRect(0,0,W,H);
 const rt=streets(g,o,[130,1350,820,290]);let k=g.createLinearGradient(0,SEAM,0,H);const dk='23,24,27';k.addColorStop(0,`rgba(${dk},1)`);k.addColorStop(.12,`rgba(${dk},${.9})`);k.addColorStop(.31,`rgba(${dk},${.35})`);k.addColorStop(.36,`rgba(${dk},.12)`);k.addColorStop(.66,`rgba(${dk},.12)`);k.addColorStop(.74,`rgba(${dk},.92)`);k.addColorStop(1,`rgba(${dk},1)`);g.fillStyle=k;g.fillRect(0,SEAM,W,H-SEAM);rt.draw();
 if(o.photo){g.save();g.beginPath();g.rect(0,0,W,SEAM+2);g.clip();g.drawImage(o.photo,0,0);g.restore()}
 k=g.createLinearGradient(0,0,0,260);k.addColorStop(0,`rgba(${dk},.62)`);k.addColorStop(1,`rgba(${dk},0)`);g.fillStyle=k;g.fillRect(0,0,W,260);k=g.createLinearGradient(0,610,0,SEAM+2);k.addColorStop(0,`rgba(${dk},0)`);k.addColorStop(.62,`rgba(${dk},.74)`);k.addColorStop(1,`rgba(${dk},1)`);g.fillStyle=k;g.fillRect(0,610,W,SEAM-608);
 if(logo.complete&&logo.naturalWidth)g.drawImage(logo,M,84,264,264*logo.naturalHeight/logo.naturalWidth);
 g.textBaseline='alphabetic';g.textAlign='left';g.fillStyle=WH;let y=!o.stat.length?930:o.tail?842:870;const T=fit(o.title,800,o.big?(zh?84:78):46,34,W-M*2);g.fillText(T,M-2,y);
 // 數字放大
 let q=[];for(const[n,u]of o.stat)q.push([n,1],[u,0]);const wd=s=>q.reduce((a,[t,n])=>{ft(n?800:600,(n?136:42)*s);return a+g.measureText(t).width+(n?12:26)*s},0),s=Math.min(1,(W-M*2)/wd(1));let x=M-4;if(q.length)y+=o.tail?126:132;for(const[t,n]of q){ft(n?800:600,(n?136:42)*s);g.fillStyle=n?PK:WH;g.fillText(t,x,y);x+=g.measureText(t).width+(n?12:26)*s}
 if(o.tail){ft(500,38);g.fillStyle=WH;y+=62;for(const l of wrap(o.tail,W-M*2)){g.fillText(l,M,y);y+=50}}
 if(o.from){const Y=1104,D=84;g.strokeStyle='rgba(245,244,242,.4)';g.lineWidth=5;g.setLineDash([2,13]);g.lineCap='round';g.beginPath();g.moveTo(M+17,Y+30);g.lineTo(M+17,Y+D-24);g.stroke();g.setLineDash([]);dot(g,M+17,Y,0,13);dot(g,M+17,Y+D,1,13);g.fillStyle=WH;g.fillText(fit(o.from,700,44,30,W-M*2-64),M+62,Y+15);g.fillText(fit(o.to,700,44,30,W-M*2-64),M+62,Y+D+15)}
 y=1736;if(o.foot){ft(500,zh?32:28);g.fillStyle=WH;const L=wrap(o.foot,W-M*2);y=1690-(L.length-1)*20;for(const l of L){g.fillText(l,M,y);y+=40}}
 ft(700,34);g.fillStyle=WH;g.fillText(o.name,M,1786);ft(600,32);g.textAlign='right';g.fillText('thinkbigtw.com',W-M,1786);g.textAlign='left';ft(400,20);g.fillStyle=MU;g.fillText([o.note,o.src].filter(Boolean).join(zh?'　':'  '),M,1832)
 if(o.notice){
  ft(500,zh?20:18)
  const lines=wrap(o.notice,W-48)
  g.textAlign='center'
  g.fillStyle=WH
  lines.forEach((line,i)=>g.fillText(line,W/2,H-18-24*(lines.length-1-i),W-48))
 }
}
