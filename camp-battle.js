'use strict';
function gateBattle(view,root,btn,msg){
 const H=HeroCamp,R=H.visit.raid,C=Commander,d=view.guard,now=hqNow();
 const back='<button data-fight="back">กลับค่าย</button>',nav=btn('tab','จัดทัพ / รับรางวัล',5);
 const panel=html=>{root.innerHTML='<div class="craftShade"><div class="craftCard gateCard">'+html+'</div></div>'};
 const present=C.muster(view,now),has=present.units.some(Boolean);
 const reason=!has?'จัดฮีโร่ที่พร้อมรบอย่างน้อย 1 คน':d.pending>=4?'รับรางวัลที่ค้างก่อนเปิดศึก':d.next&&now<d.next-C.notifyLead?'เปิดศึกได้ช่วง 15 นาทีก่อนบุก':d.next&&d.next-now<100000?'เหลือเวลาไม่พอ ระบบจะป้องกันอัตโนมัติ':'';
 const act=op=>{
  if(H.busy)return;
  if(op==='back'){H.visit.raid=null;hqView();return}
  if(op==='retry'){H.visit.raid={};hqView();return}
  if(op==='abort'){R.paused=!R.paused;hqView();return}
  if(op==='practice'||op==='live'){
   if(op==='live'&&reason)return;
   if(!has&&op==='practice'){
    const ids=Object.keys(view.xp).map(Number).filter(i=>!C.away(view,i,now)&&!(view.vault.run&&view.team.includes(i)));
    for(let i=0;i<Math.min(3,ids.length);i++)view.guard.grid[i]=ids[i]
   }
   const b=C.muster(view,now);b.front=Array(10).fill(0);
   H.visit.raid={b,real:op==='live',expected:d.next,index:0,elapsed:0};
   hqView()
  }
 };
 root.onclick=e=>{
  const el=e.target.closest('button');if(!el)return;
  if(el.dataset.action==='tab')H.visit.raid=null;
  else if(el.dataset.fight)act(el.dataset.fight)
 };
 if(!R.b){
  const count=present.units.filter(Boolean).length;
  panel('<div class="craftHead"><strong>ป้องกันค่ายของฉัน</strong>'+back+'</div>'+
   '<div class="gateRoster">'+campEmblem(8)+'<div><strong>รักษาประตูและอาคาร</strong><small>10 ระลอก · บอสระลอก 5 และ 10</small></div></div>'+
   '<div class="craftLine"><strong>พร้อมรบ '+count+' / 9 คน</strong>'+nav+'</div>'+
   (count?'<div class="hcSquad">'+present.units.filter(Boolean).map(u=>hqPortrait(u.i)).join('')+'</div>':'')+
   '<small>บุกจากสะพานใต้ · แตะลูกศรแดงเพื่อไล่สกัดศัตรูที่ตีขนาบ</small>'+
   '<small>อาคารโดนโจมตี 3 ครั้งจะติดไฟ · ชนะศึกจริงมีโอกาส '+Math.round(C.relicChance*100)+'% ได้อุปกรณ์ฮีโร่ระดับตำนาน</small>'+
   '<div class="gateChoices"><button data-fight="practice">ซ้อมรบ</button><button class="gold" data-fight="live" '+(reason?'disabled':'')+'>ร่วมศึกจริง</button></div>'+
   '<small class="'+(reason?'craftWarn':'')+'">'+(reason||'ศึกจริงมีผลต่ออาคารและรางวัลของรอบนี้')+'</small><small>ซ้อมได้ตลอด ไม่มีรางวัลหรือความเสียหาย</small>'+
   '<details><summary>วิธีต่อสู้</summary>เดินด้วยจอย แตะพื้น หรือใช้ WASD · แตะศัตรูเพื่อล็อกเป้า โจมตีปกติอัตโนมัติเมื่อถึงระยะ<br>ใช้ปุ่มสกิลหรือเลข 1–6 · Space หลบ</details>');
  return
 }
 if(R.done){
  const b=R.saved?d.logs.find(a=>a.front&&a.at>=R.b.at)||R.b:R.b,result=C.siege(b);
  const report=R.saved&&b.hit?'<p class="craftWarn">เสียหาย · '+C.buildings.filter((_,i)=>b.hit&(1<<i)).join(' · ')+'</p>'+btn('tab','ซ่อมค่าย',6,false,'gold'):'';
  const loot=R.saved&&b.relic!=null?'<p style="color:#ffdf8b">★ ได้รับ '+C.gear[b.relic].name+'</p>'+btn('tab','ดูอุปกรณ์',4,false,'gold'):'';
  panel('<div class="craftHead"><strong>'+(R.real?'ศึกจริง':'ซ้อมรบ')+' · '+(result.win?'รักษาประตูได้':'ประตูแตก')+'</strong></div><p>ผ่าน '+result.cleared+' / 10 ระลอก · ประตู '+result.steps.at(-1).gate+' / 1000</p><p>'+(R.real?(R.saved?'รางวัลรอรับ · '+result.gold+' ทอง · '+result.dust+' เศษดาว':H.busy?'กำลังบันทึก…':'ไม่ได้บันทึกผล · '+(msg||'หมดเวลาร่วมรบ')):'ไม่มีผลต่อเซฟและรางวัล')+'</p>'+(H.busy?'':report+loot+back+'<button data-fight="retry">เลือกศึก</button>'+nav));return
 }
 if(R.paused){
  panel('<strong>ออกจากการซ้อม?</strong><p>การซ้อมครั้งนี้จะจบลง</p>'+back+'<button data-fight="abort">ซ้อมต่อ</button>');return
 }
 freeBattle(root,R,view)
}
// Bind native skills to the private encounter only for a synchronous tick.
// Restore the world before saving, handling network events or yielding to the browser.
function withFront(F,ctx,fn){
 const old=[me,mons,others,room,run,fxs,dn,pend,fields,zones,bolts,parts,hitBuf,lockId,joy,cam,g,CHA,DC3,CHS,CHE,addHit,pickTarget,dqProg,SKK,shk,ultWin,ultSum,CMB,S6,S6RG];
 try{
  CMB=F.combo;S6=F.six;S6RG=F.rings;ultSum=F.ult;ultWin=F.ultimate||0;
  me=F.hero;mons=F.enemies;others={};room=null;run=true;
  fxs=F.effects;dn=F.numbers;pend=F.delayed;fields=F.fields;zones=F.zones;bolts=F.shots;parts=[];hitBuf=[];
  lockId=F.lock;joy=F.joy;cam=F.camera;g=ctx;
  dqProg=()=>{};
  pickTarget=range=>mons.find(m=>m.id===F.lock&&m.hp>0&&dist(m,me)<=range)||frontNearest(me,mons,range);
  addHit=(m,d,cr,level)=>{
   if(!m||m.hp<=0||!Number.isFinite(d)||d<=0)return;
   m.hp=Math.max(0,m.hp-d);m.flash=.14;
   dn.push({x:m.x,y:m.y-32,v:Math.round(d),t:.65,col:cr?'#ff9966':level?'#ffe682':'#fff'});
   me.hp=Math.min(me.mh,me.hp+d*M('ls'));
   if(m.id===F.lock&&!m.hp)F.lock=null
  };
  return fn()
 }finally{
  F.six=S6;F.rings=S6RG;F.ultimate=ultWin;
  F.effects=fxs;F.numbers=dn;F.delayed=pend;F.fields=fields;F.zones=zones;
  [me,mons,others,room,run,fxs,dn,pend,fields,zones,bolts,parts,hitBuf,lockId,joy,cam,g,CHA,DC3,CHS,CHE,addHit,pickTarget,dqProg,SKK,shk,ultWin,ultSum,CMB,S6,S6RG]=old
 }
}
function frontNearest(a,targets,r){
 let best=null;
 for(const b of targets)if(b.hp>0&&dist(a,b)<r){r=dist(a,b);best=b}
 return best
}
function frontStep(F,R,dt){
 const C=CL[me.cls],n=R.index,base=pd(),tier=R.b.tier;
 invasionTick(F,dt);F.ramSound=Math.max(0,(F.ramSound||0)-dt);
 if(!F.spawned&&!F.alarm){
  F.spawned=true;F.time=0;F.lock=null;F.pool=[];
  for(let i=0;i<3;i++){
   const boss=(n===4||n===9)&&i===1;
   for(let j=0;j<(boss?1:n<3?2:3);j++){
    const mh=base*(1.55+.24*n+.14*tier)*(boss?4:1);
    const flank=(n===4||n===9)&&i!==1;
    const spawn=flank?F.map.snap(i===0?108+j*27:867-j*27,745-j*16):{x:471+i*23,y:807+j*43+i*10};
    const m={id:10000+n*20+i*4+j,...spawn,flank,t:boss?3:(i+j+n)%3,hp:mh,mh,fx:-1,cd:.5,side:i,boss};
    F.pool.push(m);mons.push(m)
   }
  }
 }
 if(F.spawned)F.time+=dt;
 const px=me.x,py=me.y;
 if(s6Open())s6Tick(dt);
 for(let i=0;i<5;i++)me.sk[i]=Math.max(0,(me.sk[i]||0)-dt);
 for(const k of ['inv3','stealth','shield','atk','rage','cd','down'])me[k]=Math.max(0,(me[k]||0)-dt);
 dodgeTick(dt);fieldTick(dt);zoneTick(dt);
 for(const q of pend)q.t-=dt;
 const due=pend.filter(q=>q.t<=0);pend=pend.filter(q=>q.t>0);for(const q of due)q.f();
 for(const a of [...fxs,...dn,...F.shots])a.t-=dt;
 fxs=fxs.filter(a=>a.t>0);dn=dn.filter(a=>a.t>0);F.shots=F.shots.filter(a=>a.t>0);
 for(const a of dn)a.y-=dt*32;
 // Native dodges and skill dashes must also respect the private map.
 if(me.x!==px||me.y!==py){
  const to={x:me.x,y:me.y};me.x=px;me.y=py;
  F.map.walk(me,to,dist(me,to),true)
 }
 const strike=(a,m,d,color)=>{
  if(dist(a,m)>56)F.shots.push({x:a.x,y:a.y-15,X:m.x,Y:m.y-14,t:.2,color});
  a.swing=.28;addHit(m,d,false,0)
 };
 if(!me.down){
  if(me.hp<=0){Object.assign(me,F.map.snap(495,610));me.hp=me.mh*.7;me.inv3=1.2}
  const axis=(a,b)=>Number(F.keys.has(a)||F.keys.has(b));
  const dx=F.dx+axis('KeyD','ArrowRight')-axis('KeyA','ArrowLeft'),dy=F.dy+axis('KeyS','ArrowDown')-axis('KeyW','ArrowUp');
  if(dx||dy)F.goal=null;
  const aim=dx||dy?{x:me.x+dx*100,y:me.y+dy*100}:F.goal;
  const target=mons.find(m=>m.id===F.lock&&m.hp>0);
  const dest=aim||(target&&dist(me,target)>C.rg+M('rg')-5?target:null);
  F.moving=!!dest;
  if(dest){
   me.face=Math.atan2(dest.y-me.y,dest.x-me.x);
   F.moving=F.map.walk(me,dest,dt*C.sp*(1+M('sp')),!!(dx||dy))>.01;
   if(dist(me,dest)<2)F.goal=null
  }
  F.joy=dest?{dx:Math.cos(me.face)*40,dy:Math.sin(me.face)*40}:null;
  me.mp=Math.min(me.mm,me.mp+(C.mr+mprV())*dt);
  me.hp=Math.min(me.mh,me.hp+M('reg')*dt);
  const m=pickTarget(C.rg+M('rg'));
  if(m&&!me.cd&&!(F.moving&&['mage','archer'].includes(me.cls))){
   me.cd=C.cd/(1+M('as'));me.face=Math.atan2(m.y-me.y,m.x-me.x);
   const crit=Math.random()<crC()||me.stealth>0;
   sfx(me.cls==='archer'?'bow':me.cls==='mage'||me.cls==='sup'?'magic':'slash');
   strike(me,m,base*asOvM()*(crit?crD():1)*(1+me.atk/20),'#9eeaff');me.stealth=0
  }
 }

 for(const a of F.team){
  if(a.guard&&!a.tower&&F.broken)continue;
  a.cd-=dt;a.swing=Math.max(0,a.swing-dt);
  const m=frontNearest(a,mons,1000);
  a.walk=false;
  if(!m){
   if(!a.guard&&dist(a,a.home)>4){
    a.face=a.home.x<a.x?-1:1;a.walk=F.map.walk(a,a.home,dt*158)>.01
   }
   continue
  }
  a.face=m.x<a.x?-1:1;
  if(dist(a,m)>a.range){
   if(!a.guard)a.walk=F.map.walk(a,m,dt*132)>.01
  }
  else if(a.cd<=0){
   a.cd=a.guard?1.2:.8;
   strike(a,m,base*a.power,a.guard?'#ffdc8d':'#95ffda')
  }
 }
 // Keep the party spread out even if two fighters chase the same target.
 for(const a of F.team)if(!a.guard){
  for(const b of [me,...F.team]){
   const d=dist(a,b);if(a===b||d>=32)continue;
   const sideways=Math.abs(a.x-b.x)>Math.abs(a.y-b.y);
   const delta=(32-d)*dt*5,x=sideways?a.x+(a.x<b.x?-delta:delta):a.x,y=sideways?a.y:a.y+(a.y<b.y?-delta:delta);
   if(F.map.open(x,y)){a.x=x;a.y=y}
  }
 }
 for(const m of mons){
  if(m.hp<=0)continue;
  for(const k of ['flash','root','sl','cd'])m[k]=Math.max(0,(m[k]||0)-dt);
  const inside=m.flank||F.broken;
  const site=F.map.sites[m.side];
  const spent=inside&&(site<0||F.flames&(1<<site));
  const chasing=!me.down&&!me.stealth&&(spent||dist(m,me)<(m.boss?128:85));
  if(!m.aim)m.aim=F.map.door(site);
  const goal=chasing?me:inside?m.aim:{x:495,y:767};
  m.fx=goal.x<m.x?-1:1;
  const stop=chasing?30:inside?16:24;
  if(!m.root&&dist(m,goal)>stop)F.map.walk(m,goal,dt*(inside?110:68)*(m.sl?.42:1));
  if(!chasing&&!m.cd&&dist(m,goal)<=stop+1){
   m.cd=m.boss?.65:1.05;
   if(inside)invasionStrike(F,m);
   else{
    if(!F.ramSound){sfx('hit');F.ramSound=.24}
    F.ram=(F.ram||0)+(m.boss?3:1);
    if(F.ram>=F.ramLimit){
     F.broken=true;F.collapse=0;F.notice='แนวกั้นพัง! ถอยมาป้องกันอาคาร';F.noticeTime=2.5;
     if(!muted)tone(102,.5,'sawtooth',.075,27)
    }
   }
  }
  if(chasing&&dist(m,me)<43&&!m.cd&&!me.dgI&&!me.inv3){
   m.cd=1.1;
   let dmg=me.mh*(m.boss?.18:.055);
   const absorb=me.shield?Math.min(dmg,me.shv||0):0;
   me.shv-=absorb;dmg-=absorb;me.hp=Math.max(0,me.hp-dmg);
   dn.push({x:me.x,y:me.y-36,v:'−'+Math.ceil(dmg),t:.65,col:'#ff897c'});
   if(!me.hp){me.down=2;F.goal=null;F.lock=null}
  }

 }
 if(!F.spawned)return;
 F.enemies=mons.filter(m=>m.hp>0);
 if(!F.enemies.length||F.time>=8){
  let mask=0;
  for(let i=0;i<3;i++){
   const group=F.pool.filter(m=>m.side===i),left=group.reduce((a,m)=>a+m.hp,0),max=group.reduce((a,m)=>a+m.mh,0);
   mask|=(left===0?3:Math.floor(3*(1-left/max)))<<(i*2)
  }
  R.b.front[n]=mask;
  const w=Commander.siege(R.b).steps[n];
  if(!F.broken&&w.wall<=w.heal&&w.damage){F.broken=true;F.collapse=0}
  F.wall=w.wall;F.gate=w.gate;F.spawned=false;F.enemies=[];R.index++;
  if(!w.gate||R.index===10)R.done=true
 }
}
function frontPaint(F,art,cv,t){
 const w=cv.clientWidth,h=cv.clientHeight,zoom=Math.max(w/990,h/990,Math.min(w/420,h/410,1.7));
 const dpr=Math.min(devicePixelRatio,1.6);
 if(cv.width!==Math.round(w*dpr)||cv.height!==Math.round(h*dpr)){cv.width=Math.round(w*dpr);cv.height=Math.round(h*dpr)}
 cam.x=cl(me.x-w/zoom*.5,0,1000-w/zoom);cam.y=cl(me.y-h/zoom*.45,0,1000-h/zoom);F.zoom=zoom;
 g.setTransform(dpr*zoom,0,0,dpr*zoom,-cam.x*dpr*zoom,-cam.y*dpr*zoom);
 invasionTerrain(F,t);
 function textAt(x,y,v,color){
  g.font='bold 11px system-ui';g.textAlign='center';g.lineWidth=3;g.strokeStyle='#151625';g.strokeText(v,x,y);g.fillStyle=color;g.fillText(v,x,y)
 }
 const hp=(a,y,color)=>{g.fillStyle='#281925';g.fillRect(a.x-18,y,36,4);g.fillStyle=color;g.fillRect(a.x-17,y+1,34*a.hp/a.mh,2)};
 for(const f of fxs){g.save();try{drawFx(f)}finally{g.restore()}}
 for(const a of [...F.team,...F.enemies,me].sort((a,b)=>a.y-b.y)){
  if(a===me){
   if(me.down){textAt(me.x,me.y-20,'ฟื้นใน '+Math.ceil(me.down),'#fff');continue}
   const face=Math.cos(me.face)<0?-1:1;
   g.save();g.translate(me.x,me.y-14);g.scale(1.32,1.32);
   cpShadow(0,12,15);CHA=anState('front',F.phase,face);CHA.view=walkHeadings.get(me)||walkViews[2];CHA.cast=castCur();
   DC3=0;drawChar(0,0,me.cls,face,F.moving?F.phase:0,myLk('h'),t,myLk('b'),myLk('w'),myLk('a'),c2v(),Math.max(0,(me.swing||0)),me.eq);
   g.restore();hp(me,me.y-49,'#70ff96');textAt(me.x,me.y-54,'คุณ','#afffff')
  }else if(a.guard){
   if(!a.tower&&!F.broken&&art.naturalWidth)g.drawImage(art,27,640,554,560,a.x-16,a.y-32,32,32)
  }else if(a.ally){
   campResident(a.i,a.x,a.y,a.face,a.walk,a.swing>0?4:0,t,1.15)
  }else{
   const s=a.boss?2.6:1.34;
   g.save();g.translate(a.x,a.y-12*s);g.scale(s,s);drawMonT(0,0,a.boss?2:a.t,t+a.id,a.fx,a.sl,a.flash?1:0,a.boss?(F.wave===4?1:3):[1,1,4,3,1,2,2,5,4,3][F.wave]);g.restore();
   hp(a,a.y-(a.boss?77:36),'#ff7057');
   if(a.id===F.lock){g.strokeStyle='#ffdb66';g.lineWidth=2;g.beginPath();g.ellipse(a.x,a.y,21,8,0,0,7);g.stroke()}
  }
 }
 drawClone();
 for(const a of F.shots){const k=1-a.t/.2;g.beginPath();g.moveTo(a.x+(a.X-a.x)*Math.max(0,k-.16),a.y+(a.Y-a.y)*Math.max(0,k-.16));g.lineTo(a.x+(a.X-a.x)*k,a.y+(a.Y-a.y)*k);g.strokeStyle=a.color;g.lineWidth=3;g.stroke()}
 for(const a of dn.slice(-28))textAt(a.x,a.y,a.v,a.col||'#fff')
}
function freeBattle(root,R,view){
 const active=()=>root.isConnected&&cv.isConnected&&HeroCamp.visit?.raid===R&&inHaven();
 if(!R.field){
  const hero=JSON.parse(JSON.stringify(me));
  Object.assign(hero,{frontUnit:true,face:0,down:0,cd:0,cast:null,dg:null,riding:false,stt:hero.stt||newStt()});
  const start=Commander.siege(R.b).steps[0].before;
  const field=invasionSetup(view,R);
  Object.assign(hero,field.map.snap(475,725));
  R.field={...field,ramLimit:8+R.b.fort[0]*4,hero,combo:{next:null,until:0,streak:0,ult:0},six:{},rings:[],ult:{t:0,v:0},wall:start[0],gate:start[1],enemies:[],effects:[],numbers:[],delayed:[],zones:[],fields:[],shots:[],phase:0,camera:{x:0,y:0}}
 }
 const art=R.field.turrets||new Image();
 if(!art.src)art.src='/siege-units.webp';
 R.field.turrets=art;
 const F=R.field;F.keys=new Set();F.dx=F.dy=0;
 root.innerHTML='<canvas aria-label="ป้องกันค่ายของฉัน"></canvas><div class="raidCall" role="status"></div><div class="frontHud"><strong></strong><small></small><small></small><div class="frontMeters" aria-hidden="true"><i></i><i></i></div></div><button class="frontExit" data-fight="'+(R.real?'back':'abort')+'">'+(R.real?'ถอนตัว':'พัก')+'</button><div class="hvStick"><i></i></div><div class="frontSkills"></div>';
 const q=s=>root.querySelector(s),cv=q('canvas'),ctx=cv.getContext('2d'),stick=q('.hvStick'),hud=q('strong'),skills=q('.frontSkills'),meters=q('.frontMeters'),call=q('.raidCall');
 const flank=[0,1].map(j=>{
  const b=document.createElement('button');b.className='raidAlert';b.hidden=true;b.style.top=(j?49:39)+'%';
  b.onclick=()=>{F.lock=Number(b.dataset.enemy);F.goal=null};root.append(b);return b
 });
 const slots=[0,1,2,3,4,5].filter(i=>i<2||i===2&&me.lv>=ULV||i===3&&me.lv>=SK3LV||i===4&&me.cls2||i===5&&s6Open());
 const abort=new AbortController(),signal=abort.signal;
 const cast=i=>{
  if(!active()||!F.spawned||F.hero.down||R.done)return;
  withFront(F,ctx,()=>{
   const x=me.x,y=me.y;me.manT=performance.now();if(i<0)dodge();else useSkill(i);
   const to={x:me.x,y:me.y};me.x=x;me.y=y;F.map.walk(me,to,dist(me,to),true)
  })
 };
 for(const i of [...slots,-1]){
  const b=document.createElement('button');b.dataset.cast=i;b.title=i<0?'หลบ':skName(i);b.setAttribute('aria-label',b.title);
  b.innerHTML=(i<0?'หลบ':skImg(me.cls,i,31))+'<small></small>';b.onclick=()=>cast(i);skills.append(b)
 }
 function clear(){F.dx=F.dy=0;F.keys.clear();stick.firstChild.style.transform='';F.goal=null}
 function key(e){
  if(!active()||e.altKey||e.ctrlKey||e.metaKey)return;
  if(!/^(Key[WASD]|Arrow(Up|Down|Left|Right)|Digit[1-6]|Space)$/.test(e.code))return;
  e.stopImmediatePropagation();e.preventDefault();
  if(e.type==='keyup'){F.keys.delete(e.code);return}
  if(e.repeat)return;
  if(e.code==='Space')cast(-1);
  else if(e.code.startsWith('Digit')){const i=+e.code.slice(-1)-1;if(slots.includes(i))cast(i)}
  else F.keys.add(e.code)
 }
 for(const type of ['keydown','keyup'])window.addEventListener(type,key,{capture:true,signal});
 window.addEventListener('blur',clear,{signal});
 stick.onpointerdown=e=>{stick.setPointerCapture(e.pointerId);stick.onpointermove(e)};
 stick.onpointermove=e=>{
  if(!stick.hasPointerCapture(e.pointerId))return;
  const r=stick.getBoundingClientRect(),x=e.clientX-r.left-r.width/2,y=e.clientY-r.top-r.height/2,s=Math.max(30,Math.hypot(x,y));
  F.dx=x/s;F.dy=y/s;stick.firstChild.style.transform='translate('+F.dx*30+'px,'+F.dy*30+'px)'
 };
 stick.onlostpointercapture=stick.onpointercancel=clear;
 cv.onpointerdown=e=>{
  const r=cv.getBoundingClientRect();if(!F.zoom)return;
  const a={x:F.camera.x+(e.clientX-r.left)/F.zoom,y:F.camera.y+(e.clientY-r.top)/F.zoom};
  const m=frontNearest({...a,y:a.y+16},F.enemies,41);
  F.lock=m?.id;F.goal=m?null:F.map.snap(a.x,a.y)
 };
 let last=0;
 function frame(ms){
  if(!active()){abort.abort();return}
  if(document.hidden){last=0;requestAnimationFrame(frame);return}
  const dt=last?Math.min(.25,(ms-last)/1000):.016;last=ms;
  withFront(F,ctx,()=>{
   F.wave=R.index;
   const steps=Math.ceil(dt/.05);
   for(let j=0;j<steps&&R.index===F.wave;j++){
    const x=me.x,y=me.y;me.swing=Math.max(0,(me.swing||0)-dt/steps);
    frontStep(F,R,dt/steps);
    if(x!==me.x||y!==me.y){walkBearing(me,me.x-x,me.y-y);F.phase+=Math.hypot(me.x-x,me.y-y)*.14}
   }
   frontPaint(F,art,cv,ms/1000);
   for(const [j,b] of flank.entries()){
    const m=frontNearest(me,F.enemies.filter(a=>a.flank&&a.side===j*2),1500);
    b.hidden=!m||m.x>=cam.x+22/F.zoom&&m.x<=cam.x+(cv.clientWidth-22)/F.zoom;
    if(!b.hidden){
     b.dataset.enemy=m.id;
     const left=m.x<cam.x;
     b.classList.toggle('onLeft',left);
     const name=Commander.buildings[F.map.sites[j*2]]||'ข้าศึก';
     const hint=left?'‹ '+name:name+' ›';
     if(b.textContent!==hint)b.textContent=hint
    }
   }
   const label=F.alarm?'⚠ ข้าศึกบุกสะพานใต้ · '+Math.ceil(F.alarm):F.noticeTime>0?F.notice:
    (F.wave===4||F.wave===9)&&F.time<2?'บอสมาแล้ว · ระวังสองข้างค่าย!':'';
   if(call.textContent!==label)call.textContent=label;
   hud.textContent=(R.real?'ศึกจริง':'ซ้อม')+' '+(F.wave+1)+'/10 · '+Commander.waves[F.wave];
   hud.nextSibling.textContent=(F.broken?'แนวกั้นแตก':'แนวกั้น '+(F.ramLimit-(F.ram||0))+'/'+F.ramLimit)+' · ประตู '+F.gate+' · '+Math.max(0,Math.ceil(8-F.time))+' วิ';
   hud.nextSibling.nextSibling.textContent='HP '+Math.ceil(me.hp)+' / '+me.mh+'   MP '+Math.floor(me.mp)+' / '+me.mm+' · กำแพง '+F.wall;
   meters.firstChild.style.setProperty('--fill',Math.max(0,Math.min(100,100*me.hp/(me.mh||1)))+'%');
   meters.lastChild.style.setProperty('--fill',Math.max(0,Math.min(100,100*me.mp/(me.mm||1)))+'%');
   for(const b of skills.children){
    const i=+b.dataset.cast,cd=i<0?me.dgCd:me.sk[i],cost=i<0?null:fieldCost(i);
    b.disabled=cd>0||!!me.down||!!F.alarm;
    const label=cd>0?Math.ceil(cd)+' วิ':i<0?'Space':cost.label;
    b.classList.toggle('primed',CMB.next===i&&performance.now()<CMB.until);
    if(b.lastChild.textContent!==label)b.lastChild.textContent=label
   }
  });
  if(R.done){
   abort.abort();
   if(R.real&&(!R.expected||hqNow()<R.expected))hqOrder('frontline',R.b.front);else hqView();
   return
  }
  requestAnimationFrame(frame)
 }
 hud.textContent='กำลังเปิดประตู…';
 const terrain=HeroCamp.valleyArt||new Image();
 if(!terrain.src)terrain.src='/camp-haven.webp';
 const fail=()=>{
  if(!active())return;
  abort.abort();root.innerHTML='<div class="craftShade"><div class="craftCard">โหลดภาพค่ายไม่สำเร็จ <button data-fight="retry">ลองใหม่</button><button data-fight="back">กลับค่าย</button></div></div>'
 };
 terrain.decode().then(()=>city.load(()=>{
  if(!active())return;
  HeroCamp.valleyArt=terrain;requestAnimationFrame(frame)
 },fail),fail)
}
exports.source=()=>require('./camp-invasion').source()+[gateBattle,withFront,frontNearest,frontStep,frontPaint,freeBattle].map(f=>f.toString()).join('\n')+'\n';
exports.css=`<style>
#town.haven .raidCall{position:absolute;top:24%;left:50%;transform:translateX(-50%);padding:7px 14px;background:linear-gradient(90deg,#350e1ad9,#781f21ed,#350e1ad9);color:#ffe8a2;box-shadow:0 3px 10px #0004;border:1px solid #ffc66a;font-weight:bold;font-size:15px;border-radius:9px;width:max-content;max-width:94%;pointer-events:none;z-index:2}
#ov #hq #town.haven .raidAlert{position:absolute;z-index:2;right:6px;border:1px solid #e9895c;color:#fff6d8;background:#6f2020ed!important;border-radius:18px;font-size:13px;min-height:36px;padding:5px 10px!important}
#ov #hq #town.haven .raidAlert.onLeft{right:auto;left:6px}
#ov #hq #town.haven .raidAlert[hidden]{display:none!important}
#town.haven .raidCall:empty{display:none}
@media(max-height:490px){#town.haven .raidCall{top:10px;left:auto;right:90px;transform:none;font-size:12px;max-width:40%}}
.frontHud,.frontExit,.frontSkills{position:absolute;z-index:2}
.frontHud{left:9px;top:9px;border:1px solid #ad884b;background:#101827e8;border-radius:12px;padding:7px 12px;color:#ffde98;pointer-events:none}
.frontExit{right:10px;top:9px}
.frontSkills{bottom:max(14px,env(safe-area-inset-bottom));right:12px;display:flex;flex-wrap:wrap-reverse;justify-content:flex-end;gap:5px;width:min(250px,58%);touch-action:none}
#ov #hq #town.haven .frontSkills button{position:relative;width:56px!important;height:56px;padding:1px!important;border-radius:50%;background:radial-gradient(#286b87,#101425)!important;display:grid;place-content:center;justify-items:center;gap:1px}
#hq .frontSkills .primed{box-shadow:0 0 12px #ffe476!important;outline:2px solid #ffe476}
#hq .frontSkills small{font-size:10px;color:white}
#hq .frontSkills img,#hq .frontSkills svg{max-width:31px;max-height:31px}
</style>`;
