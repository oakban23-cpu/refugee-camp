'use strict';
// All rendered balances use the settled preview. Buttons go through hqOrder.
function villagePanel(c,now,btn,time,compact){
 const C=Commander,p=c.people,v=C.villageInfo(c),seats=Math.min(v.space-p.count,p.waiting);
 const delta=n=>n>0?'+'+n:String(n);
 HeroCamp.peopleTick=p.count?Math.min(v.next,now+60000):0;
 const headline='<strong>ประชากร '+p.count+' / '+v.space+' คน</strong>';
 const alert=p.waiting?'รอเข้าค่าย '+p.waiting+' คน':'';
 const food='อาหาร '+v.food+'/'+v.maxFood+' ('+delta(v.change)+'/ชม.)';
 if(compact)return '<div class="cmBox"><div class="cmLine"><div>'+headline+
  '<small>'+(alert?alert+' · ':'')+(p.count?food+' · ความสุข '+p.mood+'%':'ช่วยผู้รอดชีวิตจากการผจญภัย')+'</small></div>'+
  btn('tab','ดูแลชาวบ้าน',9,false,p.waiting?'gold':'')+'</div></div>';
 const slots=seats?btn('admit','รับ 1 คน',1)+(seats>1?btn('admit','รับ '+seats+' คน',seats,false,'gold'):''):
  p.waiting?btn('site','เพิ่มที่พัก',c.levels[2]<5?2:0):btn('tab','ออกผจญภัย',3);
 const welcome='<div class="cmBox"><div class="cmLine">'+headline+'<span>'+(alert||'ไม่มีคนรอ')+'</span></div>'+
  '<progress aria-label="ที่พัก" max="'+v.space+'" value="'+p.count+'"></progress>'+
  '<small>ช่วยผู้รอดชีวิต 1–4 คนเมื่อผจญภัยสำเร็จ · รวมคนรอได้สูงสุด 64 คน<br>ผู้มาใหม่พกอาหาร 6 หน่วยต่อคน · เพิ่มที่พักด้วยบ้านพักฮีโร่และศาลากลาง</small>'+
  (p.waiting&&p.count+p.waiting===64?'<b>พบผู้รอดชีวิตครบแล้ว ขยายที่พักเพื่อรับคนที่เหลือ</b>':'')+
  '<div class="cmLine">'+(v.space===64&&p.count===64?'<b>ที่พักถึงขีดจำกัดแล้ว</b>':slots)+'</div></div>';
 if(!p.count)return welcome;
 const jobs=HeroCamp.laborDraft||p.jobs,free=p.count-jobs.reduce((sum,n)=>sum+n,0),diff=jobs.some((x,i)=>x!==p.jobs[i]);
 const yieldRate=[3,v.rate/2,v.rate/4];
 const rows=['🌾 ปลูกอาหาร','🪓 ตัดไม้','⛏ ขุดหิน'].map((name,i)=>
  '<div class="cmLine villageJob"><div>'+name+'<small>'+jobs[i]*yieldRate[i]+' หน่วย/ชม.</small></div><div>'+
  btn('workerMinus','−',i,!jobs[i])+'<b>'+jobs[i]+'</b>'+btn('workerPlus','＋',i,!free)+'</div></div>').join('');
 const auto=Math.ceil(p.count/3);
 const tasks='<div class="cmBox"><div class="cmLine"><strong>แบ่งงาน · ว่าง '+free+' คน</strong>'+
  btn('balance','จัดให้พอกิน')+'</div>'+rows+
  '<small>อาหารหลังแบ่งงาน '+delta(jobs[0]*3-p.count)+' ต่อชั่วโมง · ชาวบ้านทำงานแยกจากฮีโร่</small>'+
  (diff?'<div class="cmLine">'+btn('undoLabor','ยกเลิก')+btn('labor','บันทึกการแบ่งงาน',0,false,'gold')+'</div>':'')+'</div>';
 const supply='<div class="cmBox"><div class="cmLine"><strong>'+food+'</strong><b>ความสุข '+p.mood+'%</b></div>'+
  '<progress aria-label="อาหาร" max="'+v.maxFood+'" value="'+v.food+'"></progress>'+
  (v.change<0?'<strong style="color:#ffbc84">อาหารลดลง · เพิ่มคนปลูกอาหารอีก '+(auto-p.jobs[0])+' คน</strong>':'')+
  '<small>กินคนละ 1 หน่วย/ชม. · ปลูกได้คนละ 3 หน่วย/ชม.<br>รอบความสุขใน '+time(v.next)+
  (p.hungry?' · รอบนี้เคยขาดอาหาร':'')+'<br>อาหารพอ +5 · ขาดอาหาร −10 · ไม่มีคนเสียชีวิต</small></div>';
 const full=v.wood===v.maxStock*2||v.stone===v.maxStock;
 const overflow=c.wood+v.wood>999999||c.stone+v.stone>999999;
 return welcome+supply+tasks+'<div class="cmBox"><div class="cmLine"><strong>ผลผลิตชาวบ้าน · '+v.percent+'%</strong>'+
  btn('villageTake','เก็บผลผลิต',0,overflow||!(v.wood||v.stone),'gold')+'</div>'+
  '<div>ไม้ '+v.wood+'/'+v.maxStock*2+' · หิน '+v.stone+'/'+v.maxStock+'</div>'+
  (overflow?'<b>ใช้ไม้หรือหินในค่ายก่อนรับเพิ่ม</b>':full?'<b>มีคลังเต็ม เก็บผลผลิตเพื่อทำงานต่อ</b>':'')+
  '<small>ความสุขต่ำกว่า 40 ลดผลผลิตครึ่งหนึ่ง · ตั้งแต่ 90 เพิ่ม 25%<br>ทำงานต่อเมื่อออฟไลน์ · อัปคลังเสบียงเพื่อเก็บได้มากขึ้น</small></div>'
}
function villageFolk(c,t,small){
 const p=c.people;
 if(!p?.count)return;
 const routes=small?[[256,121,408,121],[220,125,40,125],[139,117,305,117],[165,128,365,128]]:
  [[275,301,401,301],[88,195,54,129],[253,306,117,306],[130,98,228,98]];
 const colors=['#569b59','#b35b37','#5377a3','#aa8160'];
 const groups=[...p.jobs,p.count-p.jobs[0]-p.jobs[1]-p.jobs[2]];
 for(let j=0;j<groups.length;j++){
  const [x,y,X,Y]=routes[j];
  for(let n=0;n<Math.min(groups[j],small?1:3);n++){
   const [u,dir,at]=campWalk(t+3.2*j+5*n,Math.hypot(X-x,Y-y));
   const working=at&&j<3;
   campFolk(x+(X-x)*u+n*10,y+(Y-y)*u+n*3,{
    f:(X<x?-1:1)*(dir||1),s:small?.65:.74,k:j+n,run:!!dir,c:colors[j],hat:j===0?'#efbd5c':null,
    arm:working?-1.5+Math.sin(t*4+n)*.85:undefined,
    tool:working?()=>{g.fillStyle='#71452c';g.fillRect(-1,3,2,13);g.fillStyle=j===0?'#dbbb69':'#b8d5dd';g.fillRect(-4,14,j===1?6:9,j===2?2:4)}:null
   },t)
  }
 }
}
module.exports={
 source:()=>villagePanel.toString()+'\n'+villageFolk.toString()+'\n',
 css:'<style>#hq nav button[data-id="8"],#hq nav button[data-id="9"]{grid-column:span 2;color:#ffda8f!important;border-color:#cb9b4b!important}#hq nav button.gold[data-id="9"]{color:#352310!important}#hq .villageJob{border-top:1px solid #405460;padding:7px 0}#hq .villageJob b{display:inline-block;text-align:center;min-width:36px}#hq .villageJob button{min-width:40px;min-height:40px}</style>',
 hooks:[
  ["nav(8,s.vault.run?'สำรวจต่อ':'ล่าสมบัติ')","nav(8,s.vault.run?'สำรวจต่อ':'ล่าสมบัติ')+nav(9,'ประชากร'+(camp.people.waiting?' · '+camp.people.waiting:''))"],
  ['tab===8?hqTemple(s,now,btn)', 'tab===9?villagePanel(camp,now,btn,time,false):tab===8?hqTemple(s,now,btn)'],
  ["'<small>ยอดก่อนจำกัดตามเพดานเลเวลและคลัง</small>'",`(view.camp.people.rescued?'<small>ช่วยผู้รอดชีวิต '+view.camp.people.rescued+' คน</small>':'')+
    (view.camp.people.waiting?btn('tab','ดูผู้รอดชีวิตที่รอเข้าค่าย',9):'')+'<small>ยอดก่อนจำกัดตามเพดานเลเวลและคลัง</small>'`],
  ["'<div class=\"exLoot\">◆ '",`'<small>'+(C.rescueCount(view.camp,i)?'ช่วยได้ '+C.rescueCount(view.camp,i)+' คนเมื่อสำเร็จ':'พบผู้รอดชีวิตครบแล้ว')+'</small><div class="exLoot">◆ '`],
  ["if(op==='tab'){HeroCamp.film=null;",`if(op==='workerPlus'||op==='workerMinus'||op==='balance'||op==='undoLabor'||op==='labor'){
   const p=camp.people,a=(HeroCamp.laborDraft||p.jobs).slice();
   if(op==='labor')return hqOrder(op,a);
   if(op==='balance'){
    const farm=Math.ceil(p.count/3),wood=Math.ceil((p.count-farm)/2);HeroCamp.laborDraft=[farm,wood,p.count-farm-wood]
   }else if(op==='undoLabor')HeroCamp.laborDraft=null;
   else{
    if(op==='workerPlus'&&a[0]+a[1]+a[2]<p.count)a[id]++;
    if(op==='workerMinus'&&a[id]>0)a[id]--;
    HeroCamp.laborDraft=a
   }
   return hqView()
  }
  if(op==='tab'){HeroCamp.laborDraft=null;HeroCamp.film=null;`],
  ["if(op==='depart'){HeroCamp.tab=3;",`if(op==='admit'||op==='labor')HeroCamp.laborDraft=null;
  if(op==='depart'){HeroCamp.tab=3;`],
  ["spoils:'รับรางวัลป้องกันค่ายแล้ว'",`admit:'ต้อนรับชาวบ้านใหม่แล้ว',labor:'บันทึกการแบ่งงานแล้ว',villageTake:'เก็บผลผลิตชาวบ้านแล้ว',spoils:'รับรางวัลป้องกันค่ายแล้ว'`],
  ["if(next&&HeroCamp.guardStage",`if((HeroCamp.tab===0||HeroCamp.tab===9)&&HeroCamp.peopleTick&&now>=HeroCamp.peopleTick){hqView();return}
 if(next&&HeroCamp.guardStage`],
  ["if(!small||!ids.length)campTalk(t,D.w,small);","villageFolk(s.camp,t,small);if(!small||!ids.length)campTalk(t,D.w,small);"]
 ]
};
