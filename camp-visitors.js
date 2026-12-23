'use strict';
const havenOutcomes=['รับไม้ 5 ชิ้นแล้ว','รับหิน 5 ก้อนแล้ว','ชาวบ้านใหม่เข้าค่ายแล้ว 1 คน','สร้างเพิงพักแล้ว ขวัญกำลังใจดีขึ้น','ขับไล่โจรและเก็บไม้คืน 4 ชิ้น','ขับไล่โจรและเก็บหินคืน 2 ก้อน'];
const havenGuests=['พ่อค้าเร่','ผู้ลี้ภัย','โจรลอบเข้าค่าย'];
function havenDialogue(c,talk,btn,msg){
 const v=Commander.villageInfo(c),p=c.people;
 const line=(name,text,actions='')=>'<div class="craftShade"><div class="craftCard" role="dialog"><div class="craftHead"><strong>'+name+'</strong><button data-hv="dismiss">ปิด</button></div><p>'+text+'</p><div role="status">'+(msg||'')+'</div>'+actions+'</div></div>';
 if(talk.person){
  const {site,j}=talk.person;
  const note=p.hungry?'อาหารไม่พอแล้ว ลองส่งคนไปช่วยทำฟาร์มเพิ่มได้ไหม':v.change<0?'อาหารลดลงชั่วโมงละ '+(-v.change)+' หน่วย เราต้องเตรียมเสบียงเพิ่ม':p.waiting?'มีคนรอเข้าค่าย '+p.waiting+' คน ช่วยดูที่พักให้พวกเขาหน่อยนะ':v.wood||v.stone?'เรามีไม้ '+v.wood+' กับหิน '+v.stone+' ให้ไปรับที่คลังเสบียงแล้ว':'ตอนนี้ขวัญกำลังใจอยู่ที่ '+p.mood+'%';
  return line(['มะลิ','กล้า','บัว','ไผ่','ดาว','เมฆ','แก้ว','ภู'][j],'ฉันเดินส่งของแถว'+Commander.buildings[site]+'<br>'+note,btn('tab','ดูแลชาวบ้าน',9))
 }
 const k=talk.kind;
 if(talk.period!==HeroCamp.period)return line(havenGuests[k],'หมดรอบแล้ว ลองดูว่าใครมาที่ประตูค่าย');
 if(c.visitRound>talk.period)return line(havenGuests[k],'จัดการเหตุการณ์รอบนี้แล้ว');
 const text=['ข้าขนของมาข้ามเขา ขายให้ราคาพิเศษได้หนึ่งมัด เลือกเลย!','บ้านของข้าถูกเผา คืนนี้ขอพักที่นี่ได้ไหม','ยามเห็นโจรลากเกวียนออกจากประตูใต้! เราสกัดของคืนได้หนึ่งหีบ จะตามหีบไหน?'][k];
 const choices=['ซื้อไม้ 5 · 60 ทอง','ซื้อหิน 5 · 90 ทอง','รับเข้าค่าย 1 คน','สร้างเพิงชั่วคราว · ใช้ไม้ 2 · ขวัญ +5','ตามหีบไม้ +4','ตามหีบหิน +2'];
 const blocked=[me.gold<60||c.wood>999994,me.gold<90||c.stone>999994,p.count>=v.space||p.count+p.waiting>=64,c.wood<2||p.mood>=100,c.wood>999995,c.stone>999997];
 const status=k===1?'ที่พัก '+p.count+'/'+v.space+' · ขวัญ '+p.mood+'% · ไม้ '+c.wood:'ไม้ '+c.wood+' · หิน '+c.stone+' · ทอง '+me.gold.toLocaleString('en-US');
 return line(havenGuests[k],text+'<small>'+status+'</small><small>เลือกได้ครั้งเดียวในรอบนี้</small>',[2*k,2*k+1].map(id=>'<div class="craftLine">'+btn('encounter',choices[id],id,blocked[id],'gold')+'</div>').join(''))
}
function havenGuestSprite(ctx,k,t){
 const old=g;g=ctx;ctx.save();
 try{
  campFolk(495,812,{s:1.6,k,f:1,c:['#b97720','#478678','#51365e'][k]},t);
  ctx.fillStyle='#372018';ctx.beginPath();ctx.arc(495,773,10,0,7);ctx.fill();
  ctx.fillStyle='#ffe183';ctx.textAlign='center';ctx.font='bold 16px system-ui';ctx.fillText('!',495,779)
 }finally{ctx.restore();g=old}
}
exports.source=()=> 'const havenGuests='+JSON.stringify(havenGuests)+',havenOutcomes='+JSON.stringify(havenOutcomes)+';\n'+[havenDialogue,havenGuestSprite].map(f=>f.toString()).join('\n')+'\n';
