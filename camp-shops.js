'use strict';
const errors={
 moodFull:'ขวัญกำลังใจเต็มแล้ว',goldFull:'ทองเต็มแล้ว',craftBusy:'ร้านนี้มีงานอยู่แล้ว',craftLevel:'ระดับอาคารไม่พอ',craftFire:'ซ่อมอาคารก่อนผลิต',
 craftWait:'ยังรับงานนี้ไม่ได้',craftFull:'คลังเต็ม',emptyCraft:'ของหมด',
 needTraining:'เริ่มฝึกทีมก่อนใช้ยา',foodFull:'ที่เก็บอาหารไม่พอ'
};
function shopPanel(s,index,btn,now,gold,message,indoor=false){
 const C=Commander,c=s.camp,w=C.workshops[index],level=c.levels[w.site],job=c.shops.jobs[index];
 const local=(key,label)=>'<button data-local="'+key+'">'+label+'</button>';
 const ready=job&&now>=job.end;
 const tabs=C.workshops.map((a,j)=>{
  const task=c.shops.jobs[j];
  return local('shop'+j,a.icon+' '+a.name+(task?(task.end<=now?' ✓':' …'):''))
 }).join('');
 const banner='<div class="craftBanner"><div class="craftImg art'+index+(job&&!ready?' working':'')+'"><i></i><i></i><i></i></div>'+
  '<div><strong>'+w.name+'</strong><small>'+C.buildings[w.site]+' · '+(level?'Lv. '+level:'ยังไม่ได้สร้าง')+'</small>'+
  '<small>ไม้ '+c.wood+' · หิน '+c.stone+' · ทอง '+gold.toLocaleString('en-US')+'</small>'+
  (level?btn('site','ดูอาคาร',w.site):btn('site','ไปสร้าง',w.site,false,'gold'))+'</div></div>';
 const line=(text,button)=>'<div class="craftLine"><div>'+text+'</div>'+button+'</div>';
 const task=job?line('<strong>'+C.recipes[job.id].name+'</strong>'+
  (ready?'<small>ผลิตเสร็จแล้ว</small>':'<small>กำลังผลิต · <b data-time="'+job.end+'"></b></small><progress class="craftClock" data-end="'+job.end+'" max="'+C.recipes[job.id].sec*1000+'" value="'+Math.max(0,C.recipes[job.id].sec*1000-job.end+now)+'"></progress>'),
  ready?btn('takeCraft','รับของ',job.id,false,'gold'):''):'<small>ผลิตได้ครั้งละ 1 ชิ้นต่อร้าน · เวลายังเดินเมื่อออกจากเกม</small>';
 const list=C.recipes.filter(r=>r.shop===index).map(r=>{
  const item=C.gear[r.gear],qty=item?s.stock[r.gear]:c.shops.items[r.id];
  const effect=item?['atk','def','hp'].filter(k=>item[k]).map(k=>k.toUpperCase()+' +'+item[k]).join(' · '):r.food?'อาหารชาวบ้าน +'+r.food:'ลดเวลาฝึกทีม '+r.boost+' วินาที';
  const reason=C.craftCheck(s,r,'makeCraft',now,gold);
  const warning=reason==='craftLevel'?'ต้องการอาคาร Lv. '+r.level:hqMsg[reason];
  const use=qty&&!item?C.craftCheck(s,r,'useCraft',now,gold):null;
  return line('<strong>'+r.name+' × '+qty+'</strong><small>'+effect+'</small><small>ไม้ '+r.wood+' · หิน '+r.stone+' · ทอง '+r.gold+' · '+r.sec+' วิ</small>'+
   (warning&&!job?'<small class="craftWarn">'+warning+'</small>':'')+(use?'<small class="craftWarn">'+hqMsg[use]+'</small>':''),
   '<div>'+(!job?btn('makeCraft','ผลิต',r.id,!!reason,'gold'):'')+
    (qty&&!item?btn('useCraft','ใช้',r.id,!!use):'')+'</div>')
 }).join('');
 return '<div class="craftShade"><div class="craftCard" role="dialog" aria-label="'+w.name+'">'+
  '<div class="craftHead"><strong>ย่านการค้า</strong>'+local('shopClose',indoor?'ปิด':'กลับเมือง')+'</div>'+
  (indoor?'':'<div class="craftTabs active'+index+'">'+tabs+'</div>')+banner+
  '<div role="status">'+(message||'')+'</div>'+task+list+
  (index===0||index===3?btn('tab','คลังอุปกรณ์ฮีโร่',4):'<small>ของที่รับแล้วเก็บได้สูตรละ 99 ชิ้น</small>')+'</div></div>'
}
exports.source=()=>shopPanel.toString()+'\n';
exports.hooks=[
 ["function hqActive(){", "Object.assign(hqMsg,"+JSON.stringify(errors)+");\nfunction hqActive(){"],
 ["if(HeroCamp.film)return;",`if(HeroCamp.film)return;
 if(HeroCamp.town&&HeroCamp.tab===0){
  if(HeroCamp.craftTick&&now>=HeroCamp.craftTick){hqView();return}
  for(const e of $('hq').querySelectorAll('.craftClock'))e.value=e.max-Math.max(0,+e.dataset.end-now)
 }`],
 ["if(op==='build')HeroCamp.construction=",`if(op==='frontline'&&HeroCamp.visit?.raid){HeroCamp.visit.raid.saved=true;msg='บันทึกผลศึกแล้ว'}
  if(op==='encounter')msg=havenOutcomes[id];
  if(op==='buySupply'||op==='sellSupply'){
   const r=Commander.market[id];msg=(op==='buySupply'?'ซื้อ':'ขาย')+r.name+' × '+r.qty+' แล้ว'
  }
  if(['makeCraft','takeCraft','useCraft'].includes(op)){
   msg=({makeCraft:'เริ่มผลิต ',takeCraft:'รับแล้ว · ',useCraft:'ใช้แล้ว · '})[op]+Commander.recipes[id].name
  }
  if(op==='build')HeroCamp.construction=`]
];
exports.css=`<style>
#town .craftShade{position:absolute;inset:0;z-index:5;display:flex;align-items:center;justify-content:center;background:#090b17bb;padding:10px}
#town .craftCard{width:min(100%,465px);max-height:100%;overflow:auto;overscroll-behavior:contain;box-sizing:border-box;border:2px solid #c19b60;border-radius:14px;background:linear-gradient(145deg,#32233a,#171a28 50%);box-shadow:0 10px 35px #08081499;padding:12px;color:#ffefce}
.craftHead,.craftLine,.craftBanner{display:flex;align-items:center;justify-content:space-between;gap:10px}
.craftHead{position:sticky;top:-12px;z-index:2;background:#281f32;padding:6px 0}
.craftBanner{justify-content:flex-start;margin:10px 0}
.craftBanner strong,.craftHead strong{font-size:18px;color:#ffcf7e}
#town .craftCard small{display:block;font-size:12px;color:#d6d8e8;margin:4px 0}
#town .craftCard .craftWarn{color:#ffad8d}
#town .craftCard [role=status]{color:#9aebbc}
.craftTabs{display:grid;grid-template-columns:1fr 1fr;gap:4px}
#town .craftTabs.active0 [data-local=shop0],#town .craftTabs.active1 [data-local=shop1],#town .craftTabs.active2 [data-local=shop2],#town .craftTabs.active3 [data-local=shop3]{border-color:#ffc26f!important;background:#74422c!important}
#town .craftCard button{font-size:13px!important;padding:6px 8px!important}
.craftLine{border-top:1px solid #bd9a6755;padding:10px 0}
.craftLine>div:last-child{display:grid;gap:4px;flex-shrink:0}
#town .craftClock{width:155px;max-width:50vw;accent-color:#ffc673}
.craftImg{position:relative;flex:0 0 min(33%,126px);aspect-ratio:1;background:url(/camp-shops.webp) 0 0/200% 200%;border-radius:9px;overflow:hidden;box-shadow:0 0 0 1px #be9862}
.craftImg.art1{background-position:100% 0}
.craftImg.art2{background-position:0 100%}
.craftImg.art3{background-position:100% 100%}
@media(prefers-reduced-motion:no-preference){
.craftImg.working i{position:absolute;left:47%;top:69%;width:4px;height:4px;background:#ffe063;box-shadow:0 0 6px #ff7c1b;animation:smithSpark .87s ease-out infinite;--spread:-26px}
.craftImg.art1 i{top:61%;left:36%;border-radius:50%;background:#a7ff62;animation:bubble 1.3s ease-out infinite}
.craftImg.art2 i{left:70%;top:53%;width:9px;height:15px;border-radius:50%;background:#fff8da99;filter:blur(2px);animation:steam 2s linear infinite}
.craftImg.art3 i{left:71%;top:50%;background:#c2ffff;box-shadow:0 0 8px #6afaff;animation:glint 1.5s ease-in-out infinite}
.craftImg.working i:nth-child(2){--spread:20px;animation-delay:-.38s;margin-left:7px}
.craftImg.working i:nth-child(3){--spread:4px;animation-delay:-.71s;margin-left:-6px}
@keyframes smithSpark{0%{opacity:0}12%{opacity:1}100%{transform:translate(var(--spread),-29px);opacity:0}}
@keyframes bubble{0%{transform:scale(.5)}100%{transform:translate(calc(var(--spread)*.4),-36px) scale(2);opacity:0}}
@keyframes steam{to{transform:translate(calc(var(--spread)*.5),-38px) scale(1.6);opacity:0}}
@keyframes glint{0%,100%{transform:scale(0)}50%{transform:rotate(135deg) scale(1.9)}}
}
</style>`;
