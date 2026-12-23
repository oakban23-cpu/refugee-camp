'use strict';

// The view receives an already settled copy. Only hqOrder changes the player's camp.
function campManagement(C){
 function farm(c){
  const rate=c.levels[8],cap=C.capacity(c),qty=c.reserve;
  const overflow=c.wood+qty*2>999999||c.stone+qty>999999;
  return {rate,cap,qty,overflow,full:qty>=cap,
   next:rate?c.farmAt+C.hour:0,
   fullAt:rate?c.farmAt+Math.ceil((cap-qty)/rate)*C.hour:0};
 }
 function plan(c,gold,id){
  const level=c.levels[id];
  if(level>=C.buildingCap(id))return null;
  const blocked=id!==0&&level>=c.levels[0],bill=C.price(c,id);
  const wood=Math.max(0,bill.wood-c.wood),stone=Math.max(0,bill.stone-c.stone);
  const coins=Math.max(0,bill.gold-gold);
  const bundles=Math.max(Math.ceil(wood/2),stone),f=farm(c);
  const need=Math.max(0,bundles-f.qty),ticks=f.rate?Math.ceil(need/f.rate):0;
  return {level,bill,blocked,wood,stone,coins,bundles,need,ticks,ready:!blocked&&!coins&&!bundles};
 }
 function target(c,choice,gold){
  const options=C.buildings.map((_,i)=>i).filter(i=>c.levels[i]<C.buildingCap(i));
  if(options.includes(choice))return choice;
  if(!c.levels[8])return 8;
  return options.find(i=>plan(c,gold,i).ready)??options[0];
 }
 function key(){return 'hqPlan.v1.'+JSON.stringify([ACC?.a||'',me.slot||me.cls])}
 function pick(id){
  const k=key();HeroCamp.planKey=k;HeroCamp.planId=id;
  try{localStorage.setItem(k,String(id))}catch{}
 }
 function preference(){
  const k=key();if(HeroCamp.planKey===k)return HeroCamp.planId;
  try{return parseInt(localStorage.getItem(k),10)}catch{return NaN}
 }
 function budget(c,p,time){
  const parts=[];
  if(p.blocked)parts.push('ต้องอัปศาลากลางเป็นระดับ '+(p.level+1)+' ก่อน');
  const missing=[p.wood&&'ไม้ '+p.wood,p.stone&&'หิน '+p.stone,p.coins&&'ทอง '+p.coins.toLocaleString('en-US')].filter(Boolean);
  if(!missing.length)parts.push(p.blocked?'ทรัพยากรครบสำหรับอาคารนี้':'พร้อมก่อสร้าง');
  else parts.push('ขาด '+missing.join(' · '));
  if(p.bundles){
   const f=farm(c);
   if(!f.rate)parts.push('หาไม้และหินเพิ่มจากการผจญภัย');
   else if(f.overflow)parts.push('ใช้ไม้หรือหินก่อนเก็บผลผลิต');
   else if(!p.need)parts.push('เก็บผลผลิตตอนนี้แล้วไม้และหินจะครบ');
   else parts.push('ต้องผลิตเพิ่ม '+p.need+' มัด · อีก '+p.ticks+' รอบ'+
    (p.bundles>f.cap?' หากเก็บก่อนคลังเต็ม':' · '+time(c.farmAt+p.ticks*C.hour)));
  }
  return '<small class="cmHint">'+parts.join('<br>')+'</small>';
 }
 function harvest(c,btn,time){
  const f=farm(c);
  if(!f.rate)return '<div class="cmLine"><div><strong>ยังไม่มีฟาร์ม</strong><small>ผลิตไม้ 2 และหิน 1 ต่อมัด แม้ออฟไลน์</small></div>'+btn('site','สร้างฟาร์ม',8,false,'gold')+'</div>';
  const hint=f.overflow?'ใช้ทรัพยากรในค่ายก่อนเก็บเพิ่ม':f.full?'คลังเต็ม · การผลิตหยุดชั่วคราว':
   'รอบถัดไป '+time(f.next)+(f.fullAt!==f.next?' · เต็มใน '+time(f.fullAt):' · เต็มรอบหน้า');
  return '<div class="cmLine"><strong>🌾 '+f.qty+' / '+f.cap+' มัด</strong><span>'+f.rate+' มัด/ชม.</span></div>'+
   '<progress aria-label="ผลผลิตในคลัง" value="'+f.qty+'" max="'+f.cap+'"></progress>'+
   '<small>'+hint+'</small><div class="cmLine"><div>'+(f.qty?'รับไม้ <b>+'+f.qty*2+'</b> · หิน <b>+'+f.qty+'</b>':'กำลังผลิต')+'</div>'+
   btn('harvest','เก็บผลผลิต',0,!f.qty||f.overflow,'gold')+'</div>';
 }
 function home(c,gold,btn,time,money){
  const id=target(c,preference(),gold),p=id===undefined?null:plan(c,gold,id);
  let panel='<strong>อาคารทุกหลังถึงระดับสูงสุดแล้ว</strong>';
  if(p){
   const options=C.buildings.map((name,i)=>'<option value="'+i+'" '+(i===id?'selected ':'')+(c.levels[i]===C.buildingCap(i)?'disabled':'')+'>'+name+' · '+(c.levels[i]===C.buildingCap(i)?'สูงสุด':'ระดับ '+(c.levels[i]+1))+'</option>').join('');
   panel='<label for="cmTarget">เป้าหมายอัปเกรด</label><select id="cmTarget" '+(HeroCamp.busy?'disabled':'')+'>'+options+'</select>'+
    '<small>ใช้ไม้ '+p.bill.wood+' · หิน '+p.bill.stone+' · ทอง '+money(p.bill.gold)+'</small>'+budget(c,p,time)+
    btn('site',p.blocked?'ดูศาลากลาง':p.ready?'ไปก่อสร้าง':'ดูรายละเอียด',p.blocked?0:id,false,p.ready?'gold':'');
  }
  return '<div class="cmGrid"><div class="cmBox"><div class="cmLine"><strong>เสบียงค่าย</strong><span>ศาลากลาง Lv. '+c.levels[0]+'</span></div>'+
   '<div class="cmStock">ไม้ '+money(c.wood)+'　หิน '+money(c.stone)+'</div>'+harvest(c,btn,time)+'</div><div class="cmBox">'+panel+'</div></div>';
 }
 return {farm,plan,target,pick,budget,harvest,home};
}

const css=`<style>
#hq .cmGrid{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin:10px 0}
#hq .cmBox{min-width:0;display:flex;flex-direction:column;gap:5px;background:linear-gradient(130deg,#203844,#122233);border:1px solid #50777b;border-radius:13px;padding:12px;margin:6px 0}
#hq .cmGrid .cmBox{margin:0}
#hq .cmBox label,#hq .cmStock{font-weight:bold;color:#ffdc99}
#hq .cmLine{display:flex;gap:6px;align-items:center;justify-content:space-between;flex-wrap:wrap}
#hq .cmBox small{line-height:1.55;color:#cfdee6;font-variant-numeric:tabular-nums}
#hq .cmBox b,#hq small.cmHint{color:#9ce9c5}
#hq .cmBox progress{width:100%;height:10px;accent-color:#65daac}
#hq .cmBox button{width:auto;margin-top:auto;padding:7px 12px!important}
#hq .cmBox select{width:100%;font:inherit;color:#fff2cd;background:#132134;border:1px solid #728194;padding:6px;border-radius:8px}
#hq .cmJobs{display:grid;gap:8px;grid-template-columns:repeat(3,minmax(0,1fr))}
#hq .cmJob{display:flex;flex-direction:column;gap:6px;padding:10px;border:1px solid #53756c;border-radius:10px;background:#112434;min-width:0}
#hq .cmJob strong{color:#ffdc99}
#hq .cmPerson{display:flex;align-items:center;gap:6px;flex-wrap:wrap}
#hq .cmPerson img{max-width:52px}
@media(max-width:710px){#hq .cmJobs{grid-template-columns:1fr}}
@media(max-width:575px){#hq .cmGrid{grid-template-columns:1fr}#hq .cmBox{padding:10px}}
</style>`;
module.exports=function withManagement(html,applyHooks){
 const world=applyHooks(html,[
  ['const CMB={next:null','let CMB={next:null'],
  ['setTimeout(lgStorm,120)',"(me.frontUnit?pend.push({t:.12,f:lgStorm}):setTimeout(lgStorm,120))"],
  ['const me={x:CX,y:CY+60,hp:1','let me={x:CX,y:CY+60,hp:1'],
  ['function advance(now){','function advance(now){if(inHaven()){last=now;return}'],
  ['if(!perfSkip()){draw();','if(!inHaven()&&!perfSkip()){draw();'],
  ['if(!me.cls)return;PRS.k++;', "if(!me.cls)return;if(inHaven()){room.presence(window.lastPres={haven:true});return}PRS.k++;"],
  ["if(hitBuf.length)emitM('hit',","if(inHaven())return;if(hitBuf.length)emitM('hit',"]
 ]);
 if(!world)throw Error('Private camp world hooks missing');
 html=world;
 const start=html.indexOf('const HeroCamp='),end=html.indexOf('function menuToggle(',start);
 if(start<0||end<0)return html;
 const part=html.slice(start,end);
 const farmRow=part.split('\n').find(line=>line.includes("(levels[8]?'<div")&&line.includes("btn('harvest'"));
 if(!farmRow){console.warn('Camp management: missing harvest controls');return html}
 const ui=applyHooks(part,[
  ["ov.dataset.k='commander';hqView()", "ov.dataset.k='commander';HeroCamp.visit=me.down>0||isDg()?null:{slot:me.slot||me.cls,x:494,y:524,phase:0,face:1};HeroCamp.walk=!!HeroCamp.visit;if(HeroCamp.walk){joy=null;sfx('gate')}HeroCamp.town=true;HeroCamp.hunt=false;HeroCamp.shop=null;HeroCamp.townCam=null;hqView()"],
  ["const b=e.target.closest('[data-action]');if(!b||HeroCamp.busy||b.disabled)return;",`const b=e.target.closest('[data-action]');if(!b||HeroCamp.busy||b.disabled)return;
  if(!['collectCamp','encounter','buySupply','sellSupply','harvest','villageTake','collectWork','makeCraft','takeCraft','useCraft','patrolStart'].includes(b.dataset.action)){if(HeroCamp.visit){HeroCamp.visit.room=null;HeroCamp.visit.talk=null}HeroCamp.town=false;HeroCamp.hunt=false;HeroCamp.shop=null}`],
  ["$('district')?.parentElement.nextElementSibling?.scrollIntoView", "$('district')?.closest?.('.vMap')?.nextElementSibling?.scrollIntoView"],
  ["HeroCamp.practice=op==='gTrial';","HeroCamp.tab=5;HeroCamp.practice=op==='gTrial';"],
  ["ov.scrollTop=pos;","havenNav();ov.scrollTop=pos;"],
  ["nav(0,'ค่าย')","(HeroCamp.visit?btn('walk','เดินในค่าย'):btn('town','แผนที่เมือง'))+nav(0,'บริหาร')"],
  ["if(op==='site'){HeroCamp.site=id;",`if(op==='town'||op==='walk'){HeroCamp.walk=op==='walk';HeroCamp.town=true;HeroCamp.tab=0;HeroCamp.film=null;HeroCamp.confirm=null;ov.scrollTop=0;hqView();return}
  if(op==='site'){HeroCamp.tab=6;HeroCamp.site=id;`],
  ["if(op==='defend'){HeroCamp.film=me.hq.guard.logs[0];", "if(op==='landscape'&&HeroCamp.visit){HeroCamp.visit.edit=null;HeroCamp.visit.x=494;HeroCamp.visit.y=524}\n  if(op==='defend'){HeroCamp.film=me.hq.guard.logs[0];"],
  ["(b.help?'ร่วมรบ':'อัตโนมัติ')","(b.front||b.sortie!==undefined?'ร่วมรบสด':b.help?'ร่วมรบ':'อัตโนมัติ')"],
  ...require('./camp-shops').hooks,
  ...require('./camp-patrol').hooks,
  ...require('./camp-workers')(),
  ...require('./camp-population').hooks,
  ...require('./camp-damage').hooks,
  ...require('./camp-evolution').hooks(),
  ['const HeroCamp=', 'const campDesk=('+campManagement.toString()+')(Commander);\n'+require('./camp-workers').workPanel.toString()+'\nconst HeroCamp='],
  ['HeroCamp.tab===6&&HeroCamp.farmTick', '(HeroCamp.tab===6||HeroCamp.tab===0)&&HeroCamp.farmTick'],
  ['!!(ready||imminent||guard?.pending)', '!!(ready||imminent||guard?.pending||campFull||workFull)'],
  ["$('hqOpen').classList.toggle",`const c=me.cls&&me.hq?.camp;
 const campFull=c&&c.levels[8]&&c.farmAt&&hqNow()>=campDesk.farm(c).fullAt;
 const workFull=c?.work&&Commander.workStatus(me.hq,hqNow()).full;
 $('hqOpen').classList.toggle`],
  ["'<div class=\"hqrow\"><strong>ทีมประจำค่าย", "(tab===0?campDesk.home(camp,me.gold,btn,time,money):'')+\n '<div class=\"hqrow\"><strong>ทีมประจำค่าย"],
  ["'<small>แตะป้ายเพื่อเลือกอาคาร · อาคารที่ยังไม่สร้างจะแสดงเป็นเงา</small>'", "(HeroCamp.visit?'':'<small>แตะป้ายเพื่อเลือกอาคาร · อาคารที่ยังไม่สร้างจะแสดงเป็นเงา</small>')"],
  [farmRow,`   (!HeroCamp.visit||i===8?'<div class="cmBox">'+campDesk.harvest(camp,btn,time)+'</div>':'')+ `],
  ["harvest:'เก็บไม้และหินแล้ว'", "collectCamp:op==='collectCamp'?'รับไม้ +'+(me.hq.camp.wood-old.camp.wood)+' · หิน +'+(me.hq.camp.stone-old.camp.stone):'',harvest:op==='harvest'?'เก็บไม้ +'+(me.hq.camp.wood-old.camp.wood)+' · หิน +'+(me.hq.camp.stone-old.camp.stone):''"],
  ["btn('tab',d.pending?'ดูผลศึก':'ไปแนวรบ',5,false,'gold')",`btn('tab',d.pending?'ดูผลศึก':'ไปแนวรบ',5,false,d.pending?'':'gold')+
  (d.pending?'</div><div class="hqrow exEntry"><div>รางวัลป้องกันค่าย<small>'+money(d.gold)+' ทอง · '+d.dust+' เศษดาว</small></div>'+btn('spoils','รับรางวัล',0,false,'gold'):'')`],
  ["'<small>ทรัพยากรไม่พอ · หาเพิ่มได้จากฟาร์มและผจญภัย</small>'","campDesk.budget(camp,campDesk.plan(camp,me.gold,i),time)"],

  ["hqScene();campVillage($('hqScene'),true);", "if(HeroCamp.town&&HeroCamp.walk&&inHaven())havenWalk(view,btn,msg);else if(HeroCamp.town)campTown(view,btn,msg);else{if($('cmTarget'))$('cmTarget').onchange=e=>{campDesk.pick(+e.target.value);hqView();$('cmTarget')?.focus({preventScroll:true})};\n  if($('hqScene')){hqScene();campVillage($('hqScene'),true);}}"]
 ]);
 return ui?(html.slice(0,start)+require('./camp-evolution').source()+require('./camp-population').source()+require('./camp-town').source()+require('./camp-haven').source()+ui+html.slice(end)).replace('</head>',css+require('./camp-evolution').css+require('./camp-population').css+require('./camp-damage').css+require('./camp-town').css+require('./camp-haven').css+require('./camp-shops').css+require('./camp-patrol').css+'</head>'):html;
};
module.exports.campManagement=campManagement;
