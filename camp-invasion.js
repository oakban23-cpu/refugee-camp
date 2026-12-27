'use strict';
// Cache walkability for this encounter only. Paths follow the same 12.5-unit grid
// as havenLayout, with no diagonal shortcuts across the corners of buildings.
function invasionMap(view){
 const C=Commander,c=view.camp,{plots,open}=C.havenLayout(c.levels,c.plan);
 const sites=C.siegeSites(c),items=c.plan?.slice(10)||[],cell=12.5;
 const free=new Uint8Array(6400),next=new Map();
 const index=(x,y)=>Math.round(x/cell)+80*Math.round(y/cell);
 const point=i=>({x:i%80*cell,y:Math.floor(i/80)*cell});
 for(let i=0;i<6400;i++)free[i]=+open(i%80*cell,Math.floor(i/80)*cell);
 function node(x,y){
  const k=index(x,y);
  if(free[k])return k;
  let best=-1,d=Infinity;
  for(let i=0;i<6400;i++)if(free[i]){
   const a=i%80*cell-x,b=Math.floor(i/80)*cell-y,v=a*a+b*b;
   if(v<d){d=v;best=i}
  }
  return best
 }
 function route(a,b){
  const start=node(a.x,a.y),end=node(b.x,b.y);
  if(start===end)return [];
  if(!next.has(end)){
   const prev=new Int16Array(6400).fill(-1),q=[end];prev[end]=end;
   for(let j=0;j<q.length;j++){
    const i=q[j];
    for(const d of [-1,1,-80,80,79,-79,81,-81]){
     const k=i+d;
     if(!free[k]||prev[k]>=0)continue;
     if(Math.abs(d)===79||Math.abs(d)===81){
      const dy=d<0?-80:80;if(!free[i+dy]||!free[k-dy])continue
     }
     prev[k]=i;q.push(k)
    }
   }
   if(next.size>=18)next.delete(next.keys().next().value);
   next.set(end,prev)
  }
  const prev=next.get(end),out=[];
  if(prev[start]<0)return out;
  for(let i=start;i!==end;){i=prev[i];out.push(point(i))}
  return out
 }
 function clear(a,b){
  const n=Math.ceil(Math.hypot(a.x-b.x,a.y-b.y)/6);
  for(let i=1;i<=n;i++)if(!open(a.x+(b.x-a.x)*i/n,a.y+(b.y-a.y)*i/n))return false;
  return true
 }
 function walk(a,b,step,manual=false){
  const oldX=a.x,oldY=a.y;
  let target=b;
  if(!manual&&!clear(a,b)){
   const k=node(b.x,b.y);
   if(k!==a.destination||!a.path?.length){
    a.path=route(a,b);a.destination=k
   }
   while(a.path.length&&Math.hypot(a.path[0].x-a.x,a.path[0].y-a.y)<1)a.path.shift();
   target=a.path[0]||b
  }else a.path=null;
  const x=target.x-a.x,y=target.y-a.y,s=Math.min(1,step/(Math.hypot(x,y)||1));
  const n=Math.max(1,Math.ceil(step/5));
  for(let j=0;j<n;j++){
   if(open(a.x+x*s/n,a.y))a.x+=x*s/n;
   if(open(a.x,a.y+y*s/n))a.y+=y*s/n
  }
  return Math.hypot(a.x-oldX,a.y-oldY)
 }
 const snap=(x,y)=>point(node(x,y));
 const door=i=>i<0?snap(494,524):snap(plots[i][0],plots[i][1]+25);
 return {plots,items,sites,open,clear,route,walk,snap,door}
}
function invasionSetup(view,R){
 const map=invasionMap(view),c=view.camp,team=[],evac=[],C=Commander;
 const join=(i,from,j,worker=false)=>{
  const ranged=[2,3,4,6,8].includes(C.heroes[i].job);
  const home=map.snap(425+j%3*70,710-Math.floor(j/3)*35);
  team.push({i,...from,home,worker,ally:true,face:1,range:ranged?165:42,
   power:(worker?.64:1)*(.38+Math.min(.68,C.stats(view,i).power/2500)),cd:0,swing:0})
 };
 R.b.units.forEach((u,j)=>{
  if(u)join(u.i,map.snap(405+j%3*90,531+Math.floor(j/3)*45),j)
 });
 for(const [j,w] of c.work.entries()){
  if(w.hero!==null&&!team.some(a=>a.i===w.hero))join(w.hero,map.door(C.workplaces[j].site),j+9,true)
 }
 const tower=c.levels[7]&&!(c.ruins&128);
 for(const side of [-1,1])team.push({guard:true,x:495+side*44,y:757,range:205,power:.24,cd:0,swing:0});
 if(tower){
  const [x,y]=map.plots[7];
  team.push({guard:true,tower:true,x,y:y-72,range:268,power:.31+c.levels[7]*.08,cd:0,swing:0})
 }
 const shelter=[2,0,1,3,4,9].find(i=>c.levels[i]&&!(c.ruins&(1<<i)));
 if(shelter!==undefined){
  const life=havenLife(view,map.plots,map.open,(x,y,X,Y)=>map.route({x,y},{x:X,y:Y}).map(p=>[p.x,p.y]));
  for(const v of life.people){
   const a=life.position(v,performance.now()/1000);
   evac.push({...a,to:map.door(shelter)})
  }
 }
 const garden=new Image();
 if(map.items.length)garden.src='/camp-garden.webp';
 return {map,team,evac,garden,levels:c.levels,ruins:c.ruins,impact:0,hits:[0,0,0],time:0,alarm:3.2,
  broken:!!(c.ruins&64),notice:'',noticeTime:0,flames:0}
}
function invasionBell(){
 if(muted)return;
 for(const f of [396,808,1115,1707])tone(f,1.45,'sine',f===396?.17:.052,f*.993)
}
function invasionTick(F,dt){
 if(F.broken)F.collapse=Math.min(1,(F.collapse??1)+dt*1.6);
 F.noticeTime=Math.max(0,F.noticeTime-dt);
 if(F.alarm>0){
  const left=Math.max(0,F.alarm-dt);
  if(Math.ceil(F.alarm)!==Math.ceil(left)&&left>0)invasionBell();
  F.alarm=left
 }
 for(const a of F.evac){
  if(a.safe)continue;
  if(Math.abs(a.to.x-a.x)>2)a.face=a.to.x>a.x?1:-1;
  F.map.walk(a,a.to,dt*(114+a.j*4));a.safe=Math.hypot(a.to.x-a.x,a.to.y-a.y)<7
 }
}
function invasionStrike(F,m){
 const lane=m.side,i=F.map.sites[lane];
 if(i<0||F.flames&(1<<i)||Commander.damageInfo(F.ruins|F.flames).fires.length>=3)return;
 const [x,y]=F.map.plots[i];
 F.hits[lane]++;
 const burn=F.hits[lane]>=3;
 if(burn){
  F.impact|=1<<lane;F.flames|=1<<i
 }
 F.notice=Commander.buildings[i]+(burn?' ติดไฟ!':' ถูกโจมตี '+F.hits[lane]+'/3');
 F.noticeTime=1.8;
 dn.push({x,y:y-38,v:burn?'🔥':'−1',t:.75,col:'#ffb361'});
 if(!muted)tone(128,.2,'triangle',.14,39)
}
function invasionTerrain(F,t){
 g.drawImage(HeroCamp.valleyArt,0,0,1000,1000);
 for(const item of F.map.items)if(item[2]===4)gardenItem(g,F.garden,item);
 const now=campMotion.matches?0:t;
 for(const [i,[x,y,size]] of F.map.plots.entries()){
  if(!F.levels[i]&&i!==6)continue;
  if(i!==6||!F.broken)city.draw(g,i,F.levels[0],x,y,size);
  if(((F.flames|F.ruins)&(1<<i))||(i===6&&F.broken))ruinFx(g,x,y-7,now+i,i===6,1.35,i===6&&!campMotion.matches?F.collapse:1)
 }
 for(const item of F.map.items)if(item[2]!==4)gardenItem(g,F.garden,item);
 for(const a of F.evac)if(!a.safe)campFolk(a.x,a.y-16,{s:1.28,k:a.j,f:a.face,run:!campMotion.matches,c:['#ab4442','#348071','#416ec0'][a.j%3]},now);
 const pulse=campMotion.matches?.5:.5+Math.sin(t*5)*.5;
 g.fillStyle='rgba(74,19,32,.14)';g.fillRect(0,0,1000,1000);
 if(F.alarm>0){
  g.save();g.translate(494,814);g.scale(1,.45);
  g.strokeStyle='#ffb356';g.lineWidth=3;g.globalAlpha=.9-pulse*.5;
  g.beginPath();g.arc(0,0,33+pulse*16,0,7);g.stroke();g.restore()
 }
}
exports.source=()=>[invasionMap,invasionSetup,invasionBell,invasionTick,invasionStrike,invasionTerrain].map(f=>f.toString()).join('\n')+'\n';
