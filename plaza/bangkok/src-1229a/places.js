import {stations} from '../city-1229a.js';

export function stationLinks(city,lang,go=false){
 return stations.filter(other=>other.id!==city.id).map(other=>{
   const query=new URLSearchParams({station:other.id,lang});
   if(go)query.set('go','1');
   return {id:other.id,label:(other.menuName||other.name)[lang],href:'?'+query};
 });
}

export function arrival(city,lang,params){
 if(params.get('go')!=='1')return null;
 const label=(city.menuName||city.name)[lang];
 return {
   message:lang==='zh'?'前往'+label+'…':'Heading to '+label+'…',
   finish(){
     const url=new URL(location.href);
     url.searchParams.delete('go');
     history.replaceState(history.state,'',url);
     params.delete('go');
   }
 };
}

export function firstStart(city,places){
 return places.find(place=>place.id===city.start[0])||places[0];
}

export function endTrigger(open){
 let last;
 return (state,x,z,atEnd)=>{
   if(last&&Math.hypot(x-last.x,z-last.z)>=15)last=null;
   if(state!=='walk'||last||!atEnd)return;
   if(open())last={x,z};
 };
}

export function fillPlaces(list,city,lang,places,move){
 const heading=text=>{
   const li=document.createElement('li');
   li.textContent=text;
   list.append(li);
 };
 const item=(label,action)=>{
   const li=document.createElement('li'),button=document.createElement('button');
   button.textContent=label;
   button.onclick=action;
   li.append(button);
   list.append(li);
 };
 heading(lang==='zh'?'其他站':'Other stations');
 for(const {label,href} of stationLinks(city,lang,true)){
   item(label,()=>location.assign(href));
 }
 if(!places)return;
 heading(lang==='zh'?'這一站的其他起點':'Other starting points here');
 for(const place of places)item(place[lang],()=>move(place));
}
