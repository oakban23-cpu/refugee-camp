// Expedition combat presentation only. The authoritative rewards and success roll remain in Commander.
hqTrail = function hqTrail(cv,s){
 const k=s.trip,R=rng(714+k),hd=cpOk(),bg=document.createElement('canvas');
 bg.width=cv.width;bg.height=cv.height;
 const c=bg.getContext('2d');c.scale(2,2);
 c.fillStyle=hd?cpPat(c,['meadow','mud','grass','cobble','dirt','mud'][k],.45):'#3c5446';c.fillRect(0,0,400,176);
 const tint=['#12443877','#50290788','#14345c99','#42364caa','#91581d55','#411d61aa'][k];
 groundWash(c,203,115,244,64,'#c3975da8');
 if(hd){
  for(let n=0;n<12;n++){const tree=['OAK','ROCK_BIG','PINE','DEAD_TREE','STANDING_STONE','DEAD_TREE'][k];cpSpr(c,n%4===1?'ROCK_BIG':tree,n*38,42+R()*19,44+R()*21)}
  cpSpr(c,['NEST_MUSHROOM','NEST_SPIDER','NEST_WOLF','NEST_BONES','NEST_RUIN','NEST_SPIDER'][k],286,61,72);
  for(let n=0;n<48;n++)cpSpr(c,n%3?'FERN':'ROCKS_SMALL',R()*400,n%2?61+R()*10:168+R()*15,10+R()*25)
 }
 c.fillStyle=tint;c.fillRect(0,0,400,176);
 const shade=c.createLinearGradient(0,0,0,176);shade.addColorStop(0,'#080e22b3');shade.addColorStop(.48,'#0000');shade.addColorStop(1,'#090e255c');c.fillStyle=shade;c.fillRect(0,0,400,176);
 const signatures=new Map((Commander.tripSkills?.(s)||[]).map(v=>[v.i,v]));
 const pairs=Commander.tripCombos?.(s)||[];
 const members=s.team.map((id,index)=>({id,index,signature:signatures.get(id),job:Commander.heroes[id].job,look:hqLook(id),power:Commander.stats(s,id).power}));
 const frontJobs=[0,1,5,7],front=members.filter(m=>frontJobs.includes(m.job)),back=members.filter(m=>!frontJobs.includes(m.job)),spots=new Map();
 // Preserve turn order, but paint the more distant rank first.
 const paintOrder=back.concat(front);
 const place=(row,x,y)=>row.forEach((m,j)=>spots.set(m.id,{x:x-j*Math.min(60,(x-33)/Math.max(1,row.length-1)),y}));
 place(front,196,128);place(back,back.length>=4?190:147,74);
 const still=matchMedia('(prefers-reduced-motion: reduce)').matches,actionStart=.38,actionGap=.88,actionLength=.72;
 const counter=pairs.length?actionStart+members.length*actionGap+.3:5.08;
 const cycleLength=pairs.length?counter+2.28:6.35;
 const skillNames=['โล่สุริยัน','ผ่าปฐพี','ศรสามสาย','อสนีบาต','พรคุ้มครอง','เงาสังหาร','บ่วงพฤกษา','ค้อนอุกกาบาต','จิ้งจอกเพลิง'];
 const skillColors=['#ffd36a','#ff9a48','#9de5ff','#c9a2ff','#8ff0c1','#ff6b83','#8ee28b','#ffbd72','#ff9850'];
 function line(x1,y1,x2,y2,color,width,alpha=1){g.save();g.globalAlpha=alpha;g.strokeStyle=color;g.lineWidth=width;g.lineCap='round';g.beginPath();g.moveTo(x1,y1);g.lineTo(x2,y2);g.stroke();g.restore()}
 function slash(x,y,r,a,color,width){g.save();g.translate(x,y);g.rotate(a);g.strokeStyle=color;g.lineWidth=width;g.lineCap='round';g.shadowColor=color;g.shadowBlur=9;g.beginPath();g.moveTo(-r,-r*.52);g.quadraticCurveTo(-r*.1,-r*1.18,r,r*.42);g.stroke();g.restore()}
 function burst(x,y,color,seed){g.save();g.globalCompositeOperation='lighter';g.shadowColor=color;g.shadowBlur=8;for(let n=0;n<9;n++){const a=n*Math.PI*2/9+seed*.31,r=5+(n%3)*3;line(x+Math.cos(a)*3,y+Math.sin(a)*3,x+Math.cos(a)*r,y+Math.sin(a)*r,color,n%3?1.5:2.4,.9)}cpE(x,y,3.2,3.2,'#fff4cf');g.restore()}
 function label(txt,x,y,color,size=9){g.save();g.font='bold '+size+'px "Noto Sans Thai", system-ui, sans-serif';g.textAlign='center';g.lineWidth=3;g.strokeStyle='#101827';g.strokeText(txt,x,y);g.fillStyle=color;g.fillText(txt,x,y);g.restore()}
 function fox(x,y,u){const bob=Math.sin(u*Math.PI)*5;g.save();g.translate(x,y-bob);g.globalCompositeOperation='lighter';g.shadowColor='#ff9b42';g.shadowBlur=12;cpE(-5,1,8,4,'#ff9b42');cpE(4,-4,5,5,'#ffc66e');cpP([-1,-7,1,-15,5,-7],'#ffb34f',0);cpP([5,-8,10,-14,10,-5],'#ffb34f',0);cpE(5,-4,1.1,1.3,'#fff7d4');line(-11,-1,-18,-8,'#ffb04d',3,.9);line(-18,-8,-23,-13,'#fff0ae',2,.8);g.restore()}
 function skill(m,px,py,u,mx,my,impact){
  const job=m.job,color=m.signature?.color||skillColors[job],tx=mx-23,ty=my-10;g.save();g.globalCompositeOperation='lighter';
  if(job===0){g.strokeStyle=color;g.lineWidth=3;g.shadowColor=color;g.shadowBlur=10;g.beginPath();g.arc(tx,ty+5,12+u*5,-1.25,1.15);g.stroke();if(impact){groundWash(g,tx,ty+8,35,22,'#ffd36a99');burst(tx,ty,color,m.index)}}
  else if(job===1){slash(tx,ty,22,-.55+u*.18,'#ffb04f',4);slash(tx+5,ty+1,18,.65-u*.15,'#fff0b0',2.4);if(impact)burst(tx,ty,'#ffb04f',m.index+1)}
  else if(job===2){for(let n=0;n<3;n++){const p=Math.max(0,Math.min(1,u*1.42-n*.14)),sx=px+12+(tx-px-12)*p,sy=py-15+(ty-py+15)*p+(n-1)*5;line(sx-8,sy+2,sx+7,sy-2,'#a8eaff',2.1,.95);line(sx+7,sy-2,sx+3,sy-5,'#fff',1.2,.9)}if(impact)burst(tx,ty,'#a8eaff',m.index+2)}
  else if(job===3){groundWash(g,tx,ty+9,28,22,'#a77cff55');g.strokeStyle='#c9a2ff';g.lineWidth=1.6;g.beginPath();g.arc(tx,ty+7,10+u*5,0,Math.PI*2);g.stroke();if(u>.3){line(tx-12,ty-31,tx-7,ty-20,'#e4d0ff',2);line(tx-7,ty-20,tx-13,ty-13,'#c9a2ff',2);line(tx-13,ty-13,tx-5,ty-5,'#fff',2);if(u>.7)burst(tx-5,ty-4,'#d6baff',m.index+3)}}
  else if(job===4){const cx=front.length?front.reduce((n,b)=>n+spots.get(b.id).x,0)/front.length:145,cy=front.length?121:103;g.strokeStyle='#8ff0c1';g.lineWidth=2;g.shadowColor='#8ff0c1';g.shadowBlur=10;g.beginPath();g.ellipse(cx,cy,28+u*7,22+u*4,0,0,Math.PI*2);g.stroke();line(cx-5,cy,cx+5,cy,'#e4fff0',2.6,.95);line(cx,cy-5,cx,cy+5,'#e4fff0',2.6,.95);if(impact)label('คุ้มครอง',cx,cy-25,'#aaffd4')}
  else if(job===5){slash(tx,ty,24,-.78,'#ff668c',4);slash(tx+2,ty,22,.78,'#d6a0ff',3);if(impact){burst(tx,ty,'#ff668c',m.index+4);burst(tx+3,ty,'#d6a0ff',m.index+5)}}
  else if(job===6){g.strokeStyle='#8ee28b';g.lineWidth=3;g.shadowColor='#8ee28b';g.shadowBlur=8;for(let n=0;n<3;n++){g.beginPath();g.moveTo(px+8,py+8+n*2);g.quadraticCurveTo(px+38,py+26-n*8,tx-9,ty+5+n*5);g.quadraticCurveTo(tx+12,ty-23+n*8,tx+5,ty-5+n*4);g.stroke()}if(impact)burst(tx,ty,'#9cff9a',m.index+6)}
  else if(job===7){const swing=Math.sin(u*Math.PI);line(px+4,py-18,px+12+swing*10,py-31,'#e2bd85',4,.95);g.save();g.translate(px+13+swing*10,py-31);g.rotate(-.7+u*1.4);g.fillStyle='#9db0c6';g.strokeStyle='#e5d4ad';g.lineWidth=1.5;g.fillRect(-5,-4,11,8);g.strokeRect(-5,-4,11,8);g.restore();if(impact){g.strokeStyle='#ffc47a';g.lineWidth=2;g.beginPath();g.ellipse(tx,ty+12,22,6,0,0,Math.PI*2);g.stroke();burst(tx,ty,'#ffc47a',m.index+7)}}
  else if(job===8){const fx=px+22+(tx-px-22)*Math.min(1,u*1.3),fy=py-10+(ty-py+10)*Math.min(1,u*1.3);fox(fx,fy,u);if(impact)burst(tx,ty,'#ff9850',m.index+8)}
  g.restore();
  if(m.signature)hqSignatureFx(m.signature,Math.min(247,px+35),py-3,u);
 }
 let last=-1000;
 function paint(t){
  if(!cv.isConnected||!hqActive()||s!==me.hq)return;
  if(document.hidden||t-last<(LOWQ?125:66)){requestAnimationFrame(paint);return}
  last=t;const g0=g,an=CHA,rb=DC3,sh=CHS,fx=CHE;
  try{
   g=cv.getContext('2d');g.setTransform(2,0,0,2,0,0);g.drawImage(bg,0,0,400,176);
   const T=t/1000,phase=T%cycleLength,cycle=Math.floor(T/cycleLength);let activeIndex=-1,actorU=0;
   for(let j=0;j<members.length;j++){const u=(phase-(actionStart+j*actionGap))/actionLength;if(u>=0&&u<=1){activeIndex=j;actorU=u;break}}
   const pair=pairs.length?pairs[cycle%pairs.length]:null;
   const pairU=pair&&!still?(phase-counter-.69)/1.5:-1;
   const finisher=pairU>.54&&pairU<.67;
   const impact=activeIndex>=0&&actorU>.68&&actorU<.9,enemyAttack=phase>counter&&phase<counter+.64,enemyU=enemyAttack?(phase-counter)/.64:0;
   const mx=311+Math.cos(T*1.6)*11-(enemyAttack?Math.sin(enemyU*Math.PI)*24:0),my=108+Math.sin(T*2)*3;
   const target=front[0]||members[0],targetSpot=target?spots.get(target.id):{x:150,y:110};
   g.save();g.translate(mx,my);g.scale(1.75,1.75);cpShadow(0,14,17);drawMonT(0,0,k%3,T,-1,0,(impact||finisher)?.48:0,[1,2,1,2,3,4][k]);g.restore();
   const hitCount=members.filter((m,j)=>phase>actionStart+j*actionGap+actionLength*.68).length;
   g.save();g.fillStyle='#101827c9';g.fillRect(mx-25,my-31,50,4);g.fillStyle='#f0785e';g.fillRect(mx-24,my-30,48*Math.max(0,1-hitCount*.68/Math.max(1,members.length)-.32*Math.max(0,Math.min(1,(pairU-.54)*5))),2);g.restore();
   paintOrder.forEach(m=>{
    const j=m.index,spot=spots.get(m.id)||{x:160,y:105},u=activeIndex===j?actorU:-1,dash=frontJobs.includes(m.job)?35:m.job===6?15:0;
    const px=spot.x+(u>=0?Math.sin(u*Math.PI)*dash:0)+(enemyAttack&&m.id===target?.id?Math.sin(enemyU*34)*2:0);
    const py=spot.y+Math.sin(T*4+j)*1.3-(u>=0&&[0,1,5,7].includes(m.job)?Math.sin(u*Math.PI)*7:0);
    const {cls,gear,branch,reborn}=m.look;
    g.save();g.translate(px,py);g.scale(1.18,1.18);cpShadow(0,15,13);campRegalia(s.stars[m.id]||1,T);DC3=reborn;
    CHA={mv:u>=0&&u<1?0:1,fx:1,cast:null,it:0};CHS={h:0,c:0};CHE=null;
    drawChar(0,0,cls,1,T*7+j,lkc(gear.h),T,lkc(gear.b),lkc(gear.w),lkc(gear.a),branch,u>=0&&u<1?.18:0,gear);g.restore();
    if(u>=0&&u<=1)skill(m,px,py,u,mx,my,impact);
    if(enemyAttack&&m.id===target?.id){line(mx-18,my+8,px+12,py-7,'#ff7769',3,.82);if(enemyU>.55){groundWash(g,px,py,23,19,'#ff665455');label(m.job===0||members.some(x=>x.job===4)?'BLOCK':'หลบ!',px,py-28,'#b8ffe0')}}
   });
   if(activeIndex>=0){
    const m=members[activeIndex],v=m.signature;
    const title=v?v.name+'  '+v.rank+' ดาว':skillNames[m.job];
    label(Commander.heroes[m.id].name+'  /  '+title,200,18,v?.color||'#ffe5a5',v?13:11);
    if(impact)burst(mx-20,my-8,v?.color||skillColors[m.job],cycle+activeIndex)
   }
   else if(enemyAttack)label('ศัตรูสวนกลับ!',200,18,'#ffb0a0',10);
   if(pairU>0&&pairU<1){
    const sources=pair.positions.map(j=>spots.get(members[j].id));
    const origins=sources.map(o=>[o.x,o.y]);
    hqComboFx(pair,origins,[mx-8,my-5],pairU);
    label('คอมโบ  /  '+pair.name,200,18,pair.color,14);
    label(pair.positions.map(j=>Commander.heroes[members[j].id].name).join(' + '),200,33,'#fff8e3',10)
   }
   if(enemyAttack&&members.some(m=>m.job===0||m.job===4)){g.strokeStyle='#9debd0';g.lineWidth=2;g.globalAlpha=.72;g.beginPath();g.arc(targetSpot.x,targetSpot.y,22+enemyU*5,0,Math.PI*2);g.stroke();g.globalAlpha=1}
   g.fillStyle='#f5e8c9';g.font='bold 9px "Noto Sans Thai", system-ui, sans-serif';g.textAlign='left';g.fillText('แนวหน้า '+front.length+' · แนวหลัง '+back.length,9,166);
   g.textAlign='right';g.fillStyle='#ffdf9a';g.fillText('ทีมพลัง '+members.reduce((n,m)=>n+m.power,0).toLocaleString('en-US'),391,166)
  }finally{g=g0;CHA=an;DC3=rb;CHS=sh;CHE=fx}
  if(!still)requestAnimationFrame(paint)
 }
 paint(performance.now())
};
