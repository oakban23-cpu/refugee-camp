// The controller uses Commander.temple for every amount, turn and choice.
// Only static game data, normalized IDs and numbers are interpolated here.
function hqTemple(s,now,btn){
 const C=Commander,v=C.temple(s,now),a=v.tally,show=a||v.last;
 const receipt=q=>q.gold+' ทอง · '+q.dust+' เศษดาว · '+q.xp+' EXP/คน'+
   (q.drop!==null?'<small>'+C.gear[q.drop].name+'</small>':'');
 const title=!a?'วิหารขุมดาว':a.done?(a.win?'พิชิตวิหารขุมดาว':!a.hp?'พลังหมด · เหลือสมบัติครึ่งหนึ่ง':'พลาดหีบใหญ่ · ยังเก็บของเดิมได้'):
  'ห้อง '+(a.depth+1)+' · '+v.rooms[a.depth];
 const team=s.team.map(i=>C.heroes[i].name).join(' · ');
 const heads='<div class="hqrow"><strong>'+title+'</strong><span>'+(a?'พลัง '+a.hp+'/2':'เหลือ '+v.remaining+'/'+v.limit+' รอบ')+'</span></div>';
 const trail=a?'<div style="display:flex;gap:5px;margin-bottom:6px">'+v.rooms.map((name,j)=>{
  const done=a.log[j],col=done?(done.miss?'#e88285':'#65e4ce'):a.depth===j&&!a.done?'#ffd275':'#495977';
  return '<div style="text-align:center;flex:1;border-top:3px solid '+col+';color:'+col+'">'+(done?done.miss?'×':'✓':j+1)+'</div>'
 }).join('')+'</div>':'';
 const scene='<canvas id="treasureScene" width="840" height="404" aria-label="'+title+'" style="position:static;z-index:auto;height:auto;border-radius:11px;aspect-ratio:420/202"></canvas>';
 const help='<details style="margin-top:8px;color:#adc9eb"><summary style="cursor:pointer">กติกาและโบนัสทีม</summary>'+
  '<small>ฟรีวันละ '+v.limit+' รอบ เริ่มนับใหม่เที่ยงคืนเวลาไทย ใช้สิทธิ์เมื่อเข้าวิหาร ปิดเกมแล้วกลับมาเล่นต่อได้ ทีมนี้ยังป้องกันค่ายได้</small>'+
  '<small>พลาดเสีย 1 พลัง พลังหมดเหลือทองและเศษดาวครึ่งหนึ่ง ปัดลง เก็บ EXP ฮีโร่ไว้ครบ กลับค่ายก่อนสู้บอสได้</small>'+
  '<small>พลังทีมและโบนัสสำเร็จช่วยให้ผ่านประตูเสี่ยง เมื่อชนะมีโอกาส '+v.odds.chest+'% พบหีบลับ +2 เศษดาว บอสให้อุปกรณ์ 1 ชิ้น มีโอกาส '+v.odds.rare+'% เป็นระดับดารา</small>'+
  hqSkillTeam(C.tripSkills(s),'trip')+hqComboPanel(s)+'</details>';
 if(!a){
  const start=!s.team.length?btn('tab',Object.keys(s.xp).length?'เลือกทีมฮีโร่':'จ้างฮีโร่คนแรก',Object.keys(s.xp).length?2:1,false,'gold'):
   s.until?btn('tab',s.trip===null?'ไปที่สนามฝึก':'ไปที่การผจญภัย',s.trip===null?0:3):
   btn('vaultEnter',v.remaining?'เข้าวิหาร · ใช้ 1 รอบ':'ครบแล้ว · เริ่มใหม่เที่ยงคืน',0,!v.remaining,'gold');
  return heads+scene+'<div class="hqrow"><div><strong>ทีม '+s.team.length+'/5</strong><small>'+team+'</small></div>'+btn('tab','จัดทีม',2)+'</div>'+
   '<div class="exNote">เลือกทางผ่าน 5 ห้อง มีพลัง 2 ดวง เก็บสมบัติกลับค่ายได้ระหว่างทาง หรือเสี่ยงล้มบอสเพื่อชิงอุปกรณ์</div>'+
   start+'<small>ใช้ทีมที่ว่างจากการฝึกและผจญภัย เปลี่ยนสมาชิกได้เมื่อกลับค่าย</small>'+
   (show?'<div class="exResult"><strong>รับแล้ว · '+show.depth+'/5 ห้อง</strong><div>'+receipt(show)+'</div></div>':'')+help
 }
 const pick=(d,i)=>{
  const prize=d.gold+' ทอง'+(d.dust?' · '+d.dust+' เศษดาว':'')+(d.heal&&a.hp<2?' · พลัง +1':'')+(a.depth===4?' · อุปกรณ์ 1 ชิ้น':'');
  const side=v.doors.length===1?'สู้บอส':i?'ขวา':'ซ้าย';
  return '<div style="min-width:0;flex:1;text-align:center;background:#0d182d;padding:6px;border-radius:10px">'+
   '<strong style="color:'+(d.base?'#ffc17e':'#71e7db')+'">'+(d.base?'สำเร็จ '+d.chance+'%':'ปลอดภัย')+'</strong>'+
   '<small style="margin:4px 0">'+prize+'</small>'+btn('vaultDoor',side+' · '+d.name,d.id)+'</div>'
 };
 const prev=a.log.at(-1);
 const note=prev?prev.name+' · '+(prev.miss?'พลาด เสีย 1 พลัง':'+'+prev.gold+' ทอง'+(prev.dust?' · +'+prev.dust+' เศษดาว':'')+(prev.heal?' · พลัง +1':'')+(s.vault.run.path.at(-1)===2?' · พบหีบลับ':'')):'เลือกประตูแรกเพื่อเริ่มเก็บสมบัติ';
 const partial=C.templeOverflow(s,a,me.gold);
 const claim=partial?btn('vaultPartial','รับเท่าที่เก็บได้',a.depth,false,'gold'):btn('vaultTake','รับสมบัติกลับค่าย',a.depth,false,'gold');
 const leave=!a.depth?'':a.done&&!partial?claim:HeroCamp.confirm===99?
  (partial?'<small>คลังใกล้เต็ม จัดที่ว่างก่อนรับได้ หากยืนยัน ส่วนที่เกินจะหายไป คุณจะได้รับ '+receipt({...a,...partial})+'</small>':'')+
  '<div class="gdTools">'+btn('cancel','ยกเลิก')+claim+'</div>':btn('ask',a.done?'ตรวจพื้นที่คลังและกลับค่าย':'หยุดสำรวจและกลับค่าย',99);
 return heads+trail+scene+'<div class="exNote" role="status">'+note+'</div>'+
  (a.done?'':'<div style="display:flex;gap:6px">'+v.doors.map(pick).join('')+'</div>'+
  '<small>พลาดเสีย 1 พลัง'+(a.hp===1?' · ถ้าพลาดจะเสียทองและเศษดาวครึ่งหนึ่ง':'')+'</small>')+
  '<div class="exResult"><strong>สมบัติในกระเป๋า</strong><div>'+receipt(a)+'</div></div>'+leave+help
}

// The chamber is painted once. Moving lights, doors, loot and the actual
// deployed characters share a single disposable animation loop.
function hqTempleScene(cv,s,now){
 const view=Commander.temple(s,now),a=view.tally,done=a?.done,boss=a?.depth===4&&!done;
 const looks=s.team.map(i=>hqLook(i,s.kit[i]));
 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
 const bg=document.createElement('canvas');bg.width=cv.width;bg.height=cv.height;
 const c=bg.getContext('2d'),pi=Math.PI,tau=2*pi,rand=rng(353);
 c.scale(2,2);
 function poly(ctx,points,fill,stroke,width=1){
  ctx.beginPath();
  for(let j=0;j<points.length;j+=2)j?ctx.lineTo(points[j],points[j+1]):ctx.moveTo(points[j],points[j+1]);
  ctx.closePath();ctx.fillStyle=fill;ctx.fill();
  if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=width;ctx.stroke()}
 }
 function box(ctx,x,y,w,h,col){ctx.fillStyle=col;ctx.fillRect(x,y,w,h)}
 function jewel(ctx,x,y,r,col){
  poly(ctx,[x,y-r,x+r*.66,y,x,y+r,x-r*.66,y],col,'#101022',1);
  poly(ctx,[x,y-r+1,x+1,y,x-r*.5,y], '#fff9')
 }
 function arch(ctx,x,y,r,base,fill,stroke,width){
  ctx.beginPath();ctx.moveTo(x-r,base);ctx.lineTo(x-r,y);ctx.arc(x,y,r,pi,tau);
  ctx.lineTo(x+r,base);ctx.closePath();ctx.fillStyle=fill;ctx.fill();
  ctx.strokeStyle=stroke;ctx.lineWidth=width;ctx.stroke()
 }
 const night=c.createLinearGradient(0,0,0,202);
 night.addColorStop(0,'#080f21');night.addColorStop(.58,'#33375c');night.addColorStop(1,'#111a2d');
 box(c,0,0,420,202,night);
 for(let j=0;j<10;j++)for(let k=-1;k<14;k++){
  const x=k*34+(j%2)*17,y=j*13;
  box(c,x,y,33,12,['#202940','#26344e','#172841','#162335'][Math.floor(rand()*4)]);
  box(c,x,y,33,1,'#94c9f21b')
 }
 arch(c,210,82,108,128,'#0e172e','#45567a',8);
 arch(c,210,82,98,123,'#182240','#b58a574d',2);
 groundWash(c,210,72,138,104,'#496da096');
 for(let j=0;j<100;j++){
  const x=rand()*420,y=rand()*118;
  box(c,x,y,1,1,rand()>.6?'#daedff9c':'#f8d38466')
 }
 for(const x of [15,50,370,405]){
  const w=x===50||x===370?15:27;
  box(c,x-w/2,0,w,146,'#121b33');box(c,x-w/2+2,0,w*.48,140,'#34425b');
  for(const y of [4,18,100,115,128]){
   box(c,x-w*.73,y,w*1.46,8,'#11162b');box(c,x-w*.73,y,w*1.46,2,'#a88554');
   box(c,x-w*.61,y+3,w*.92,2,'#445677')
  }
 }
 // Perspective floor tiles and shallow steps.
 for(let j=0;j<7;j++){
  const y=119+j*7+j*j*.93,z=119+(j+1)*7+(j+1)**2*.93;
  for(let i=-10;i<10;i++){
   const dx=i+(j%2)*.5,L=(y-73)*.48,R=(z-73)*.48;
   poly(c,[210+dx*L,y,210+(dx+1)*L,y,210+(dx+1)*R,z,210+dx*R,z],
    ['#273451','#273d55','#31435f','#1c2e49'][Math.floor(rand()*4)],'#101b34',1)
  }
 }
 for(let j=0;j<3;j++){
  const y=116+j*6,x=73-j*9;
  box(c,x,y,420-2*x,6,'#151b34');box(c,x,y,420-2*x,2,'#586588')
 }
 for(const x of [15,405])for(let j=0;j<9;j++){
  const X=x+(rand()-.5)*55,Y=160+rand()*51,R=5+rand()*14;
  poly(c,[X-R,Y,X-R*.6,Y-R,X,Y-1.8*R,X+R*.6,Y-R,X+R,Y],'#183455','#162038');
  poly(c,[X-R*.6,Y-R,X,Y-1.8*R,X-1,Y],j%2?'#397a91':'#5d668b')
 }
 const vignette=c.createLinearGradient(0,0,420,0);
 for(const [p,color] of [[0,'#081123b5'],[.23,'#08112300'],[.77,'#08112300'],[1,'#081123b5']])vignette.addColorStop(p,color);
 box(c,0,0,420,202,vignette);
 function doorway(x,d,t){
  const color=d.base?'#ffb051':'#56ead8';
  g.save();g.translate(x,0);
  arch(g,0,68,47,115,'#1b2540','#0b1021',5);
  for(let j=0;j<11;j++){
   const a=pi+j*pi/11,b=a+pi/11-.022;
   poly(g,[49*Math.cos(a),68+49*Math.sin(a),49*Math.cos(b),68+49*Math.sin(b),
    36*Math.cos(b),68+36*Math.sin(b),36*Math.cos(a),68+36*Math.sin(a)],
    j%2?'#53617c':'#3b4b69','#131931')
  }
  const grad=g.createLinearGradient(0,31,0,116);
  grad.addColorStop(0,'#091326');grad.addColorStop(.6,d.base?'#7d3332':'#15506a');grad.addColorStop(1,color);
  arch(g,0,68,34,115,grad,color,2.5);
  groundWash(g,0,77,58,68,color+'59');
  for(let j=0;j<12;j++){
   const Y=111-(j*5.2+t*11)%58;
   cpE(Math.sin(j*74+t)*29,Y,1,1.8,'#fff9d6')
  }
  for(const sign of [-1,1]){
   box(g,sign*41-5,67,10,49,'#35425e');
   for(const y of [68,90,108])box(g,sign*41-7,y,14,4,'#a48a62')
  }
  jewel(g,0,24,10,color);
  g.translate(0,74+Math.sin(t*2)*2);
  cpE(0,0,19,19,'#081631cf');g.strokeStyle=color;g.lineWidth=1.2;g.stroke();
  if(d.base){
   box(g,-10,-6,20,13,'#ac5426');box(g,-11,-8,22,6,'#fbd770');box(g,-3,-3,6,7,'#ffefa2');
   box(g,-1,-2,2,4,'#6a2e31')
  }else if(d.heal){
   box(g,-3,-11,6,22,color);box(g,-11,-3,22,6,color)
  }else{
   poly(g,[0,-12,10,-8,9,3,0,12,-9,3,-10,-8],color);
   poly(g,[0,-8,6,-5,5,1,0,8],'#177c86')
  }
  g.restore();
  groundWash(g,x,121,64,14,color+'ab')
 }
 function chest(t,open){
  g.save();g.translate(210,98+2*Math.sin(t*2));
  groundWash(g,0,-7,91,61,'#ffb43480');
  cpE(0,21,50,8,'#091027ad');
  g.save();g.translate(0,-8-open*18);g.scale(1,1-open*.35);
  g.beginPath();g.roundRect(-39,-20,78,24,[14,14,3,3]);g.fillStyle='#953e2c';g.fill();
  g.strokeStyle='#ffd477';g.lineWidth=3;g.stroke();
  for(const X of [-28,25])box(g,X,-19,5,22,'#ffca62');
  g.restore();
  if(open){
   for(let j=0;j<9;j++){
    const a=t*.37+j*tau/9;
    g.save();g.rotate(a);poly(g,[0,0,-8,-58*open,8,-58*open],'#ffdc6f38');g.restore()
   }
   groundWash(g,0,-17,67,42,'#ffda62ed');
   for(let j=0;j<18;j++)cpE((j*31%64)-32,-9-((j*21+32*t)%45)*open,2,3,'#fff7b3')
  }
  box(g,-39,-8,78,29,'#542231');box(g,-36,-5,72,22,'#ae5132');
  for(const y of [-8,15])box(g,-40,y,80,5,'#e8a13f');
  for(const x of [-31,24])box(g,x,-8,7,27,'#ffd371');
  box(g,-9,-10,18,19,'#ffcc57');jewel(g,0,0,7,'#49eee6');
  g.restore()
 }
 function guardian(t){
  g.save();g.translate(210,71+3*Math.sin(t*2));
  for(const side of [-1,1]){
   g.save();g.scale(side,1);
   g.rotate(Math.sin(t*2)*.07);
   for(let j=0;j<4;j++){
    const x=77-j*8,y=-39+j*20;
    poly(g,[14,-5,x-9,y+2,x,y-5,x-6,y+10,27,25,11,16],'#294278','#ce9b50',1.5);
    poly(g,[22,1,x-6,y+3,x-12,y+10,24,15],j%2?'#76c6fa':'#6a97df')
   }
   g.restore()
  }
  g.save();g.scale(2.9,2.9);drawMonT(0,0,2,t,-1,0,0,4);g.restore();
  const gold='#ffcf68';
  for(const side of [-1,1]){
   g.save();g.scale(side,1);
   poly(g,[0,-17,19,-29,39,-14,34,-7,21,-11,0,1],'#294380',gold,1.5);
   poly(g,[0,7,25,-3,21,14,0,22],'#203968',gold,1.2);
   jewel(g,27,-17,6,'#a0fbff');
   g.restore()
  }
  poly(g,[-16,-36,16,-36,12,-18,0,-12,-12,-18],'#0d1431',gold,1.6);
  poly(g,[-15,-33,-21,-51,-9,-43,0,-58,9,-43,21,-51,15,-33],gold,'#723f3c',2);
  jewel(g,0,-42,7,'#56e1fa');
  for(const x of [-6,6])cpE(x,-25,3.5,1.8,'#aaffff');
  jewel(g,0,5,12,'#54ecf6');groundWash(g,0,3,20,20,'#5af9ff8c');
  g.restore()
 }
 const start=performance.now(),still=reduced||HeroCamp.busy;
 let last=-Infinity;
 function frame(stamp){
  if(!cv.isConnected||!hqActive()||HeroCamp.tab!==8||s!==me.hq)return;
  if(!still&&(document.hidden||stamp-last<(LOWQ?120:50))){requestAnimationFrame(frame);return}
  last=stamp;
  const t=still?1.2:(stamp-start)/1000,intro=Math.min(1,t*1.7);
  const old=[g,CHA,CHS,CHE,DC3];
  try{
   g=cv.getContext('2d');g.setTransform(2,0,0,2,0,0);g.drawImage(bg,0,0,420,202);
   for(const x of [48,372]){
    groundWash(g,x,76,48,50,'#ff8c227a');
    box(g,x-2,82,4,20,'#764833');box(g,x-7,81,14,5,'#ffcc77');
    cpE(x,74,5,10+Math.sin(10*t+x)*2,'#ff8b2d');cpE(x,76,3,6,'#fff3ac')
   }
   if(a&&!done&&!boss){
    doorway(113,view.doors[0],t);doorway(307,view.doors[1],t)
   }else{
    const color=boss?'#9ddcff':'#ffe397';
    groundWash(g,210,66,130,83,boss?'#577fff91':'#794da588');
    for(let j=0;j<20;j++){
     const ang=j*tau/20+t*.21;
     jewel(g,210+Math.cos(ang)*89,69+Math.sin(ang)*54,j%5?2.7:6,color)
    }
    if(boss)guardian(t);
    else chest(t,done?intro:0)
   }
   for(let j=0;j<24;j++){
    const x=20+j*179%382,y=146-(j*73+t*16)%143;
    cpE(x,y,.7,.9,j%2?'#fff2ae':'#81d7f8')
   }
   looks.forEach(({gear,cls,branch,reborn},j)=>{
    const id=s.team[j],face=j<(looks.length/2)?1:-1;
    const x=210+58*(j-(looks.length-1)/2),y=170+Math.abs(j-(looks.length-1)/2)*3+15*(1-intro);
    g.save();g.translate(x,y);g.scale(1.04,1.04);
    CHA={mv:intro<1?1:0,fx:face,cast:null,it:0};CHS={h:0,c:0};CHE=null;DC3=reborn;
    campRegalia(s.stars[id],t);
    drawChar(0,0,cls,face,intro<1?t*12:0,lkc(gear.h),t,lkc(gear.b),lkc(gear.w),lkc(gear.a),branch,0,gear);
    g.restore()
   })
  }finally{[g,CHA,CHS,CHE,DC3]=old}
  if(!still)requestAnimationFrame(frame)
 }
 frame(start)
}
