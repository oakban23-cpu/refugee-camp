// Permanent progress comes from the character's quest credit. Never persist the proc or the preview.
const elios=(()=>{
 const max=5, cooldown=10, gap=.55, title='ตราเอลิออส';
 const tiers=[
  {need:0,wings:2,skill:'หอกรุ่งอรุณ',pct:150,color:'#ffda7a'},
  {need:10,wings:4,skill:'หอกคู่สุริยัน',pct:225,color:'#ffb465'},
  {need:50,wings:6,skill:'พิพากษาสวรรค์',pct:350,color:'#9ef6ff'}
 ];
 const key=ELIOS_BOSS_KEY;
 function total(){
  const book=me.stt?.b;
  let n=0;
  if(book)for(const k of Object.keys(book)){
   if(key.test(k)&&Number.isSafeInteger(book[k])&&book[k]>0)n+=Math.min(book[k],1000000)
  }
  return n
 }
 const rank=n=>n>=tiers[2].need?2:n>=tiers[1].need?1:0;
 const current=()=>tiers[rank(total())];
 const desc=t=>'สะสมแสง 5 ดวงจากการโจมตีมอนสเตอร์ นับทุก 0.55 วิ เมื่อปีกกาง โจมตีอีกครั้งเพื่อใช้'+t.skill+' เพิ่มความเสียหาย '+t.pct+'% ของพลังโจมตี · พัก 10 วิ · งดใช้ใน PvP';
 let reveal=0;
 function loadWings(){
  if(!art&&typeof Image!=='undefined'){art=new Image();art.src='/dawn-flight.webp'}
 }
 function onBoss(k){
  if(!key.test(k)||isArena())return;
  const n=total(),t=tiers[rank(n)];
  if(!n||t.need!==n)return;
  loadWings();reveal=2.35;
  const line='ปลดล็อก '+t.wings+' ปีก · '+t.skill;
  dn.push({x:me.x,y:me.y-91,v:line,t:2.35,d0:2.35,col:t.color});
  sysMsg('✦ '+title+' · '+line);sfx('lvl')
 }
 let charge=0,wait=0,rest=0,age=0,pulse=null,art=null;
 const reduced=typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)');
 const calm=()=>reduced?.matches||CFGV.vfx===0;
 /* awakening */
 function reset(fresh=false){
  war.reset(fresh);
  charge=0;wait=0;age=0;pulse=null;
  reveal=0;if(fresh)rest=0
 }
 function tick(dt){
  war.tick(dt);
  reveal=Math.max(0,reveal-dt);wait=Math.max(0,wait-dt);rest=Math.max(0,rest-dt);age+=dt;
  if(pulse&&(pulse.t+=dt)>=1.15)pulse=null
 }
 function hit(m,d,level,type){
  if(war.active()){
   war.chain.confirm(m,d,level,type);
   return m.inv||m.pv||m.dum||m.ally||m.tgb?d:d*1.3
  }
  if(rest||wait||!(d>0)||typeof run==='undefined'||!run||!me.cls||me.down>0||me.hp<=0||window.PRO_ON||
     m.hp<=0||m.inv||m.pv||m.dum||m.ally||m.tgb||level===3||type==='rx'||type==='mark'||
     isArena()||HeroCamp.visit?.raid)return d;
  age=0;
  if(charge<max){
   charge++;wait=gap;
   loadWings();
   if(charge===max)sfx('rdy');
   return d
  }
  // Merge into the original damage row. No recursive hit, second crit or extra kill.
  const tier=current(),bonus=Math.round(pd()*tier.pct/100);
  if(tier.wings===6)war.gain();
  charge=0;rest=cooldown;pulse={x:m.x,y:m.y,t:0,tier};
  dn.push({x:m.x,y:m.y-(m.t===3?92:65),v:tier.skill,t:1.1,d0:1.1,col:tier.color});
  sfx(tier.wings===6?'eliosCrown':'eliosLance');
  return d+bonus
 }
 function status(){
  return war.active()?'เทพสงคราม':isArena()?'งดใช้ใน PvP':rest?'พัก '+Math.ceil(rest)+' วิ':charge===max?'ปีกกาง · โจมตีอีกครั้ง':('แสง '+charge+' / '+max)
 }
 function info(add){
  if(isArena()||HeroCamp.visit?.raid||!charge&&!rest)return;
  const tier=current();
  add('elios',rest?'☀':charge===max?'🪽':'✦'+charge,title+' '+tier.wings+' ปีก · '+status(),desc(tier),rest,rest?'#b2b7da':tier.color)
 }
 function card(){
  const n=total(),i=rank(n),t=tiers[i],next=tiers[i+1];
  const progress=next?Math.floor(100*(n-t.need)/(next.need-t.need)):100;
  const rows=tiers.map((v,j)=>'<div style="display:flex;justify-content:space-between;gap:6px;color:'+(j>i?'#b6b2c0':v.color)+'"><span>'+(j===i?'✦ ':j<i?'✓ ':'◇ ')+v.wings+' ปีก · '+v.skill+'</span><span>+'+v.pct+'% · '+v.need+' ตัว</span></div>').join('');
  return '<details class="card" style="border-color:#987241;background:linear-gradient(118deg,#302238,#121a34);text-align:left"><summary style="color:'+t.color+';cursor:pointer;font-weight:700">✦ '+title+' · '+t.wings+' ปีก · '+status()+
   '<div style="margin-top:3px;color:#f1debb;font-size:12px;font-weight:500">ปราบบอส '+n+' ตัว · '+(next?'อีก '+(next.need-n)+' ตัว ปลดล็อก '+next.wings+' ปีก':'ขั้นสูงสุด · '+t.skill)+'</div>'+
   '<div style="height:4px;border-radius:4px;background:#080919;margin:5px 0 0"><div style="height:100%;border-radius:4px;background:linear-gradient(90deg,#e99748,'+t.color+');width:'+progress+'%"></div></div></summary>'+
   '<div style="font-size:13px;line-height:1.65;padding-top:7px;color:#f2e4c7">'+rows+'<div style="margin-top:6px;border-top:1px solid #baa96850;padding-top:5px">'+desc(t)+'</div><small>นับบอสตามสถิติของตัวละคร · แสงรีเซ็ตเมื่อล้ม ย้ายแผนที่ หรือออกเกม</small>'+(t.wings===6?war.description():'<div>ปลดล็อกจุติเทพสงครามเมื่อครบ 6 ปีก</div>')+'</div></details>'
 }
 const clamp=v=>Math.min(1,Math.max(0,v));
 function glow(x,y,r,c,a){
  const grad=g.createRadialGradient(x,y,0,x,y,r);
  grad.addColorStop(0,'rgba('+c+','+a+')');grad.addColorStop(1,'rgba('+c+',0)');
  g.fillStyle=grad;g.fillRect(x-r,y-r,r*2,r*2)
 }
 function gem(x,y,r,lit){
  g.beginPath();g.moveTo(x,y-r);g.lineTo(x+r*.59,y);g.lineTo(x,y+r);g.lineTo(x-r*.59,y);g.closePath();
  g.fillStyle=lit?'#ffeda1':'#271a2d';g.fill();g.lineWidth=1.1;g.strokeStyle=lit?'#9c4916':'#c8a269';g.stroke();
  if(lit)glow(x,y,r*1.9,'255,198,57',.55)
 }
 function pair(size,tilt,curl,height){
  if(!art?.naturalWidth)return;
  for(const side of [-1,1]){
   g.save();g.translate(0,height);g.scale(side*size/1000,size/1000);g.translate(-68,0);g.rotate(tilt);
   g.save();g.translate(-403,-262);g.rotate(curl);
   g.drawImage(art,5,632,616,612,-584,-250,653,649);g.restore();
   g.drawImage(art,659,688,585,542,-491,-362,585,542);
   g.restore()
  }
 }
 function halo(r,a,color){
  g.save();g.rotate(a);
  g.strokeStyle=color;g.lineWidth=1;
  for(const d of [r,r*.88]){
   g.beginPath();g.arc(0,0,d,0,Math.PI*2);g.stroke()
  }
  for(let i=0;i<12;i++){
   g.rotate(Math.PI/6);g.beginPath();g.moveTo(0,-r*.69);g.lineTo(-r*.04,-r*.92);
   g.lineTo(0,-r*(i%3?1.08:1.26));g.lineTo(r*.04,-r*.92);g.closePath();g.stroke()
  }
  g.restore()
 }
 function back(x,y){
  if(war.active())return war.wings(x,y);
  if((!charge&&!pulse&&!reveal)||me.down>0||me.stealth>0||isArena())return;
  const still=calm(),t=reveal?2.35-reveal:pulse?pulse.t:age;
  g.save();g.translate(x,y-14);
  const open=reveal?Math.min(clamp(t/.3),clamp(reveal/.46)):pulse?clamp((1.15-t)/.48):charge===max?clamp(t/.26):0;
  if(open>0){
   const tier=reveal?current():pulse?.tier||current(),six=tier.wings===6;
   const flap=delay=>still?0:.14*Math.sin(t*4.7-delay)+(pulse?-.36*Math.sin(clamp(t/.45)*Math.PI):.48*(1-open));
   g.save();g.globalAlpha=open*(still?.68:.98);
   glow(0,-8,six?73:52,six?'40,170,255':'255,168,38',.82);
   const span=(still?47:pulse||reveal?78:65)*(.55+.45*open);
   if(six){
    halo(span*.69,still?0:t*.52,'#acffff');
    pair(span*.76,-1.02+flap(1)*.75,-.14+flap(1.84)*.57,6)
   }
   if(tier.wings>=4)pair(span*.98,.54+flap(0)*.92,-.06+flap(.83)*.61,-3);
   pair(span,flap(.48)-(tier.wings>=4?.23:0),-.16+flap(1.35)*.73,0);
   if(!art?.naturalWidth)halo(32,0,tier.color);
   if(six)for(const side of [-1,1])glow(side*span*.49,-4,30,'65,202,255',.42);
   g.restore()
  }
  if(charge){
   for(let i=-2;i<=2;i++)gem(i*9,25-i*i*.78,4.3+(still||charge!==i+3?0:2*clamp(1-t/.22)),i+2<charge)
  }
  g.restore()
 }
 function lance(angle,w,length,power,color,blade){
  g.save();g.rotate(angle);g.globalAlpha*=power;
  const beam=g.createLinearGradient(0,-length,0,0);
  beam.addColorStop(0,'#fff2c000');beam.addColorStop(.6,color);beam.addColorStop(1,'#fff');
  g.fillStyle=beam;
  g.beginPath();g.moveTo(-w,-length);g.lineTo(w,-length);g.lineTo(w*.85,-53);g.lineTo(w*1.8,-59);g.lineTo(0,1);g.lineTo(-w*1.8,-59);g.lineTo(-w*.85,-53);g.closePath();g.fill();
  if(blade){
   g.globalCompositeOperation='source-over';
   g.strokeStyle='#ffda68';g.lineWidth=2;g.fillStyle='#083c68';
   g.beginPath();g.moveTo(0,0);g.lineTo(-11,-49);g.lineTo(-5,-109);g.lineTo(5,-109);g.lineTo(11,-49);g.closePath();g.fill();g.stroke();
   g.fillStyle='#d9ffff';g.beginPath();g.moveTo(0,-9);g.lineTo(-5,-54);g.lineTo(0,-97);g.lineTo(5,-54);g.closePath();g.fill();
   g.fillStyle='#ffdb79';g.fillRect(-3,-146,6,40);
   for(const side of [-1,1]){
    g.save();g.scale(side,1);g.beginPath();g.moveTo(0,-113);g.lineTo(53,-126);g.lineTo(33,-107);g.lineTo(8,-101);g.closePath();g.fill();g.restore()
   }
   gem(0,-108,12,true);gem(0,-146,6,true)
  }
  g.restore()
 }
 function strike(){
  war.draw();
  if(!pulse)return;
  const {t,x,y,tier}=pulse,still=calm(),six=tier.wings===6;
  g.save();g.translate(x,y);g.globalAlpha=clamp((1.15-t)/.57);
  g.save();g.scale(1,.4);const r=still?38:20+(six?70:45)*(1-(1-clamp(t/.65))**3);
  if(six)halo(r*.73,still?0:-t*1.2,tier.color);
  for(const k of [1,.84]){
   g.beginPath();g.arc(0,0,r*k,0,Math.PI*2);g.strokeStyle=k===1?'#ffc559':'#fff9dc';g.lineWidth=k===1?3:1.4;g.stroke()
  }
  g.rotate(still?0:t*1.8);
  for(let i=0;i<8;i++){g.rotate(Math.PI/4);gem(r,0,7,true)}
  g.restore();
  if(!still){
   g.globalCompositeOperation='lighter';
   const power=clamp((.63-t)/.42);
   glow(0,-12,78,'255,145,31',.78*power);
   if(six){
    for(const side of [-1,1])lance(side*.37,7,198,power*.65,tier.color,false);
    lance(0,22,274,clamp((.85-t)/.35),'#61dfff',true)
   }else if(tier.wings===4){
    for(const side of [-1,1])lance(side*.34,13,235,power,'#ffab36',false)
   }else{
    for(const i of [-1,0,1])lance(.22*i,(i?5:15)*power,232,power*(i?.56:.9),'#ffe687',false)
   }
   for(let i=0;i<24;i++){
    const a=i*2.4,s=(36+i%7*11)*(1-Math.exp(-t*4));
    g.save();g.translate(Math.cos(a)*s,Math.sin(a)*s*.55-120*t+122*t*t);g.rotate(a+t*2);
    g.fillStyle=i%3?'#ffbd49':'#fffada';g.fillRect(-1,-4,2,3+i%8);g.restore()
   }
  }
  g.restore()
 }
 return {war,tick,hit,info,card,back,strike,reset,onBoss,total,current}
})();
