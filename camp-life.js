'use strict';
// Routes use the same walkable grid as the player. Build each commute once per layout.
function havenLife(view,plots,open,route){
 const c=view.camp,active=i=>c.levels[i]&&!(c.ruins&(1<<i));
 const door=i=>[plots[i][0],plots[i][1]+27];
 const lanes=new Map(),people=[];
 const jobs=c.people.jobs.flatMap((n,j)=>Array(Math.min(8,n)).fill([8,2,5][j]));
 const stops=[1,8,5,3,4,9,2,7].filter(active);
 for(let j=0;j<Math.min(c.people.count,8);j++){
  const site=active(jobs[j])?jobs[j]:stops[j%stops.length];
  if(site==null)break;
  if(!lanes.has(site)){
   const start=door(active(0)?0:stops[0]),end=door(site);
   const points=[start,...route(...start,...end)];
   let length=0;
   const legs=[];
   for(let n=1;n<points.length;n++){
    const [x,y]=points[n-1],[a,b]=points[n],dx=a-x,dy=b-y,d=Math.hypot(dx,dy);
    if(!d)continue;
    if(!open(a,b)||!open(x+dx/2,y+dy/2))break;
    legs.push({x,y,dx,dy,d,at:length});length+=d
   }
   lanes.set(site,{legs,length})
  }
  const lane=lanes.get(site);
  if(lane.length)people.push({lane,site,j})
 }
 function position({lane:{legs,length},j,site},t){
  const span=length+98,u=(t*36+j*103+45)%(span*2),back=u>=span;
  const dist=Math.min(length,back?u-span:u),s=back?length-dist:dist;
  const leg=legs.find(l=>s<=l.at+l.d)||legs.at(-1),k=(s-leg.at)/leg.d;
  return {x:leg.x+k*leg.dx,y:leg.y+k*leg.dy,face:(back?-1:1)*Math.sign(leg.dx||1),moving:dist<length,carry:back&&dist<length,site,j}
 }
 const posts=[];
 function post(i,site,pose,offset){
  if(!active(site))return;
  const [x,y]=door(site);
  for(const dx of [offset,offset/2,0]){
   if(open(x+dx,y)&&!posts.some(a=>Math.hypot(a.x-x-dx,a.y-y)<25)){
    posts.push({i,x:x+dx,y,pose,face:dx>0?-1:1});return
   }
  }
 }
 for(const [j,w] of c.work.entries()){
  if(w.hero!=null){const job=Commander.workplaces[j];post(w.hero,job.site,job.pose,-36)}
 }
 const roster=Object.keys(view.xp).map(Number).filter(i=>!Commander.away(view,i,hqNow())&&!(view.vault.run&&view.team.includes(i)));
 roster.slice(0,2).forEach((i,n)=>post(i,4,4,n?36:-36));
 // Keep the visual position and the talk target in sync while a courier greets us.
 function neighbours(t,player,dt,still){
  return people.map(v=>{
   if(still)return position(v,0);
   const a=position(v,Math.max(0,t-(v.delay||0)));
   const d=Math.hypot(a.x-player.x,a.y-player.y);
   if(d>95)v.met=false;
   if(dt&&!v.met&&d<68&&d>31&&!a.carry){
    v.met=true;v.greeting=1.7
   }
   if(v.greeting>0&&d<88){
    v.delay=(v.delay||0)+dt;v.greeting-=dt;
    a.face=player.x<a.x?-1:1;a.moving=false;
    a.arm=-2.55+.46*Math.sin(v.greeting*12)
   }else v.greeting=0;
   return a
  })
 }
 return {people,position,posts,active,neighbours}
}
function havenAtmosphere(ctx,life,plots,t,player,lamps,visible){
 const hour=dnHour(),dark=Math.max(0,Math.min(1,(hour>=12?hour-18:6.5-hour)/1.5));
 const glow=(x,y,r,power)=>{
  const light=ctx.createRadialGradient(x,y,0,x,y,r);
  light.addColorStop(0,'rgba(255,219,119,'+power+')');
  light.addColorStop(.37,'rgba(255,151,46,'+power*.62+')');light.addColorStop(1,'rgba(255,139,35,0)');
  ctx.fillStyle=light;ctx.fillRect(x-r,y-r,r*2,r*2)
 };
 ctx.save();
 const amber=Math.max(0,1-Math.min(Math.abs(hour-6.5),Math.abs(hour-18))/1.6);
 if(amber){ctx.fillStyle='rgba(255,145,53,'+amber*.18+')';ctx.fillRect(0,0,1000,1000)}
 if(dark){ctx.fillStyle='rgba(10,17,60,'+dark*.58+')';ctx.fillRect(0,0,1000,1000)}
 for(const [i,[x,y,size]] of plots.entries()){
  if(!life.active(i)||!visible(x,y-size*.5,size+80))continue;
  if(i===5){
   for(let j=0;j<8;j++){
    const f=(t*.32+j/8)%1;
    ctx.fillStyle='rgba(214,208,199,'+(.39*(1-f))+')';
    ctx.beginPath();ctx.arc(x-5+f*24+Math.sin(t*2+f*6)*4,y-size*.85-f*72,4+f*12,0,7);ctx.fill()
   }
   glow(x,y-36,31,.62+.13*Math.sin(t*7))
  }
  if(!dark)continue;
  ctx.save();ctx.globalAlpha=dark;ctx.globalCompositeOperation='lighter';
  glow(x,y+8,62,.35);
  for(const side of [-1,1]){
   const a=x+side*size*.22,b=y-size*.24;
   glow(a,b,32,.72+.09*Math.sin(t*3+i));
   glow(a,b,10,.58)
  }
  ctx.restore()
 }
 if(dark){
  glow(player.x,player.y,68,dark*.27);
  for(const [x,y] of lamps)if(visible(x,y,65)){
   const f=dark*(.92+.07*Math.sin(t*5+x));
   glow(x,y,62,.72*f);glow(x,y,16,.95*f)
  }
 }
 ctx.restore();
 return dark
}
function havenActors(ctx,life,t,player,still,scenery,walkers){
 const old=g;g=ctx;
 try{
  const actors=walkers.concat(life.posts,scenery).sort((a,b)=>a.y-b.y);
  for(const a of actors){
   if(a.draw){a.draw();continue}
   const d=Math.hypot(player.x-a.x,player.y-a.y);
   ctx.save();
   try{
    ctx.globalAlpha=Math.min(1,.3+d/42);
    if(a.pose){campResident(a.i,a.x,a.y,a.face,false,a.pose,t+a.i*.29,1.25);continue}
    const {x,y,j,face}=a;
    campFolk(x,y-15,{s:1.35,k:j,f:face,arm:a.arm,hat:a.site===8?'#eaba64':null,
     sh:['#f2ba75','#afdcb1','#b5d6fd','#ffe689'][j%4],hair:['#4d2e24','#33232c','#82422c','#56453f'][j%4],run:!still&&a.moving,c:['#b54632','#337b74','#4962aa','#a47031'][j%4]},t);
    if(a.carry){
     const left=x+face*7-6,top=y-16+Math.sin(t*10);
     ctx.fillStyle='#502e22';ctx.fillRect(left-1,top-1,14,12);
     ctx.fillStyle=a.site===5?'#9499a7':'#ba7337';ctx.fillRect(left,top,12,10);
     ctx.fillStyle='#ffce74';ctx.fillRect(left+5,top,2,10);ctx.fillRect(left,top+3,12,2)
    }
   }finally{ctx.restore()}
  }
 }finally{g=old}
}
exports.source=()=>[havenLife,havenAtmosphere,havenActors].map(f=>f.toString()).join('\n')+'\n';
