// The map host owns spawns, life and drops. FX packets never grant loot.
const treasureRun=(()=>{
 const sprite=new Image();sprite.src='GOBLIN_SHEET';
 const cooldown=new Map(),events=[],tau=2*Math.PI;
 const reduced=window.matchMedia('(prefers-reduced-motion: reduce)');
 function clear(){events.length=0}
 function roll(m,players){
  if(!m.p||m.t>=3||m.gone||m.tgb||m.pv||m.mn||m.dum||m.mir||m.wb||m.fv||m.bt||m.esc||m.nest||!(m.L>=1))return;
  if(curMap===1||curMap===7||curMap===19||!FIELDM[curMap]||isDg())return;
  const map=MAPS[curMap],now=performance.now();
  if(!map||map.hub||map.tent||map.pvp||map.mvpOnly||now<(cooldown.get(curMap)||0))return;
  if(Math.random()>=.04||mons.some(q=>q.tgb)||!players.some(p=>Math.hypot(p.x-m.x,p.y-m.y)<270))return;
  if(!safe(m.x,m.y)||terGet()&&terLv(m.x,m.y)<0)return;
  spawnTgb(m.x,m.y,m.L,true)
 }
 function safe(x,y){
  return x>64&&x<WW-64&&y>64&&y<WH-64&&
    (typeof WESTM!=="function"||!WESTM(curMap)||!westBlocked(x,y))&&
    (curMap!==30||brgIn(x,y,12))&&(curMap!==32||arIn(x,y,12))&&(curMap!==33||hpIn(x,y,12))&&Math.hypot(x-SX,y-SY)>SR+32&&
    !(MAPS[curMap].gates||[]).some(p=>Math.hypot(x-p.x,y-p.y)<66)
 }
 function start(m){
  if(m.tgb===2){
   cooldown.set(curMap,performance.now()+90000);
   m.hp=m.mh=Math.round(m.mh*tierH());m.tzb=1
  }
  fx({k:'goldRun',stage:'start',x:m.x,y:m.y,life:m.life})
 }
 function finish(m,won){
  fx({k:'goldRun',stage:won?'win':'out',x:m.x,y:m.y})
 }
 function tick(m,dt){
  if(m.hp<=0)return true;
  m.life=Math.max(0,m.life-dt);m.sl=(m.sl||0)-dt;
  if(m.root>0)m.root=Math.max(0,m.root-dt);
  if(!m.life){m.gone=1;m.hp=0;finish(m,false);return true}
  return m.life<=2.5||m.root>0||m.frz>0
 }
 function steer(m,x,y){
  if(m.tgb!==2)return;
  const valid=(a,b)=>safe(a,b)&&(!terGet()||terOk(terLv(x,y),a,b));
  if(valid(m.x,m.y))return;
  const dx=m.x-x,dy=m.y-y;
  m.x=x;m.y=y;m.w=null;
  for(const side of [1,-1])if(valid(x-dy*side,y+dx*side)){m.x-=dy*side;m.y+=dx*side;break}
 }
 function pack(m){return [0,0,m.tgb,Math.max(1,Math.ceil(m.life*100)),Math.round(m.mh),m.fx||1]}
 function receive(m,row){
  if(m.t!==1||!(row[11]===1||row[11]===2)||!(row[12]>0&&row[12]<=5000)||!(row[13]>0)){
   if(m.tgb){delete m.tgb;delete m.life}return
  }
  m.tgb=row[11];m.life=row[12]/100;m.mh=row[13];m.fx=row[14]===-1?-1:1;
  if(m.tgb===2)cooldown.set(curMap,performance.now()+72000+m.life*1000)
 }
 function add(stage,x,y){
  if(events.length>=24)events.shift();
  events.push({stage,x,y,at:performance.now()})
 }
 function notice(o){
  if(!Number.isFinite(o.x)||!Number.isFinite(o.y)||!['start','win','out'].includes(o.stage)||
     Math.hypot(me.x-o.x,me.y-o.y)>460)return;
  add(o.stage,o.x,o.y);
  const msg=o.stage==='start'?'ก๊อบลินขนสมบัติ!':
   o.stage==='win'?'ถุงทองแตก! เก็บสมบัติเลย':'ก๊อบลินหนีเข้าประตูแล้ว';
  dn.push({x:o.x,y:o.y-77,v:msg,t:1.55,col:o.stage==='out'?'#e0baff':'#ffdb5c'});
  sfx(o.stage==='win'?'lvl':o.stage==='start'?'item':'dash')
 }
 function oval(x,y,w,h,fill,line,size=1){
  g.beginPath();g.ellipse(x,y,w,h,0,0,tau);
  if(fill){g.fillStyle=fill;g.fill()}
  if(line){g.strokeStyle=line;g.lineWidth=size;g.stroke()}
 }
 function portal(x,y,t,f){
  g.save();g.translate(x,y);g.scale(f,f);
  oval(0,10,33,9,'#783ce260','#fee6ff');
  oval(0,-12,23,31,'#231033ed','#793bdf',5);
  oval(0,-12,23,31,null,'#f7e5ff',1.6);
  for(let i=0;i<3;i++){
   const a=t*3+tau*i/3;
   g.strokeStyle=['#ffdb8a','#d895ff','#9fd7ff'][i];g.lineWidth=2;
   g.beginPath();g.ellipse(0,-12,27,35,0,a,a+1.35);g.stroke();
   oval(27*Math.cos(a),-12+35*Math.sin(a),2,2,'#fff4d2')
  }
  g.restore()
 }
 function draw(m,t,hf){
  if(!sprite.naturalWidth)return false;
  const x=m.x,y=m.y,still=reduced.matches,now=performance.now();
  if(m.hp<(m.bagHp??m.mh)&&now-(m.bagHit??-1e6)>90){
   add('hit',x,y);m.bagHit=now
  }
  m.bagHp=m.hp;
  const flee=m.life<=2.5,run=!still&&!flee&&!(m.root>0||m.frz>0);
  const phase=run?t*(m.sl>0?6:13):0,frame=[0,1,3,2][Math.floor(phase)%4];
  const scale=still?1:Math.max(.05,Math.min(1,m.life*2.8));
  g.save();
  oval(x,y+11,22,6,'#1d12138a','#ffcb53',1.1);
  if(flee)portal(x,y,still?0:t,Math.min(1,(2.51-m.life)*3));
  g.translate(x+(hf>0&&!still?Math.sin(t*90)*2:0),y+16-(run?Math.abs(Math.sin(phase*1.57))*3:0));
  g.scale((m.fx<0?-1:1)*scale,scale);
  const s=sprite.naturalWidth/2;
  g.drawImage(sprite,(frame%2)*s,(frame>>1)*s,s,s,-32,-63,64,64);
  g.restore();return true
 }
 function label(m){
  const n=Math.ceil(m.life),urgent=n<=5;
  // Near the top edge, move the timer below the feet instead of over the face.
  const tagY=m.y-cam.y<80?m.y+37:m.y-63;
  g.save();g.translate(cl(m.x,cam.x+62,cam.x+W-62),tagY);
  g.fillStyle='#1e1427ee';g.strokeStyle=urgent?'#ff7644':'#dca94a';g.lineWidth=1;
  g.beginPath();g.roundRect(-56,-14,112,23,6);g.fill();g.stroke();
  g.font='bold 11px system-ui';g.textAlign='center';g.fillStyle=urgent?'#ffae82':'#ffebaa';
  g.fillText((m.life<=2.5?'กำลังหนี':'ก๊อบลินทอง')+' · '+n+' วิ',0,0,102);
  g.fillStyle='#503743';g.fillRect(-49,3,98,3);
  g.fillStyle=urgent?'#ff673c':'#ffce4d';g.fillRect(-49,3,98*cl(m.hp/m.mh,0,1),3);
  g.restore()
 }
 function effects(){
  if(!events.length)return;
  const now=performance.now();
  for(let i=events.length-1;i>=0;i--){
   const e=events[i],a=(now-e.at)/1000,win=e.stage==='win',hit=e.stage==='hit';
   const u=a/(win?1.22:hit?.52:.48);
   if(u>=1){events.splice(i,1);continue}
   if(reduced.matches||!inView(e.x,e.y,115))continue;
   g.save();g.translate(e.x,e.y);g.globalAlpha=Math.min(1,(1-u)*3);
   if(e.stage==='out')portal(0,0,a,1-u);
   else{
    if(!hit)oval(0,6,10+u*75,5+u*34,null,'#ffdf7ccc',2);
    const count=LOWQ?(win?12:3):(win?40:hit?6:10);
    for(let j=0;j<count;j++){
     const angle=j*2.4+i,dist=(win?95:42)*(.35+(j*17%29)/44),v=Math.min(1,u*1.38);
     const x=Math.cos(angle)*dist*v,h=(win?63:30)*(1+j%4*.19);
     const y=-20+v*28+Math.sin(angle)*dist*v*.47-4*v*(1-v)*h-(u>.725?Math.sin((u-.725)*11)*8:0);
     const w=.9+Math.abs(Math.cos(j+a*14))*3;
     oval(x,y,w,4.4,'#ee9617','#7a3915',1.3);
     oval(x,y-1,w*.88,3.8,'#ffcf33','#fff6a1',1);
     g.fillStyle='#fffbd9';g.fillRect(x-.75,y-3,1.5,4)
    }
   }
   g.restore()
  }
 }
 return {start,roll,tick,steer,finish,pack,receive,notice,draw,label,effects,clear}
})();
