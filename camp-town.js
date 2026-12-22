'use strict';
// Read-only animation timeline, independent of the simulation clock and rewards.
function townVisit(t,j,shops){
 if(!shops.length)return null;
 const clock=t+j*7,cycle=Math.floor(clock/22),phase=clock%22;
 const shop=shops[(cycle+j)%shops.length];
 const [id,x,y]=shop;
 const progress=Math.min(1,phase/9,(22-phase)/9);
 const step=Math.max(0,(progress-.78)/.22);
 // Connect both approaches to the same crossing so a change of destination is continuous.
 const startX=428+20*(j%3),startY=533+16*(j%2);
 const a=Math.min(1,progress/.78);
 return {id,x:startX+(x-startX)*a,y:startY+(y+44-startY)*a-62*step,
  face:phase<11?-1:1,alpha:Math.min(1,(1-progress)*9)}
}
function townMeeting(c,t){
 if(c.people.count<2)return null;
 const round=Math.floor(t/24),s=t%24;
 const conversations=[
  ['วันนี้ไปไหนกันดี','แวะโรงเตี๊ยมกัน!'],
  ['มีคนมาใหม่แล้ว','ไปต้อนรับกันเถอะ'],
  ['ดูควันนั่นสิ!','รีบไปช่วยซ่อมกัน'],
  ['อาหารใกล้หมดแล้ว','ไปช่วยกันทำไร่'],
  ['เก็บเกี่ยวได้แล้ว','ไปขนของกันเถอะ'],
  ['พักสักหน่อยไหม','เจอกันที่สะพานนะ']
 ];
 const n=c.ruins?2:c.people.hungry?3:c.people.waiting?1:c.reserve&&round%2===0?4:round%2?5:0;
 const approach=Math.min(1,s/5,(24-s)/6);
 const speaker=s>=5&&s<9?0:s>=10&&s<14?1:-1;
 return {walk:approach<1,turn:s>=18?-1:1,spread:25+152*(1-approach),y:452+111*(1-approach),
  line:speaker<0?'':conversations[n][speaker],speaker}
}
function townSpeech(ctx,x,y,text){
 ctx.save();ctx.font='bold 18px "Noto Sans Thai",sans-serif';
 ctx.textBaseline='middle';ctx.textAlign='center';
 const w=Math.ceil(ctx.measureText(text).width)+28;
 ctx.fillStyle='#fff7db';ctx.strokeStyle='#402c24';ctx.lineWidth=2;
 ctx.beginPath();ctx.roundRect(x-w/2,y-39,w,38,11);ctx.stroke();ctx.fill();
 ctx.beginPath();ctx.moveTo(x-7,y-2);ctx.lineTo(x,y+7);ctx.lineTo(x+8,y-2);ctx.stroke();ctx.fill();
 ctx.fillStyle='#342621';ctx.fillText(text,x,y-19);ctx.restore()
}
// The city is a view of the settled HQ, never another source of save data.
function campTown(view,btn,msg){
 const C=Commander,c=view.camp,L=c.levels,v=C.villageInfo(c),H=HeroCamp;
 const sites=[[500,339,218],[285,448,161],[275,213,151],[725,213,148],[715,449,153],[278,753,154],[500,854,128],[500,595,168],[723,750,167],[500,727,111]];
 const host=$('hq'),root=document.createElement('div');
 root.id='town';host.appendChild(root);
 const action=(tag,label)=>'<button data-local="'+tag+'">'+label+'</button>';
 const format=n=>n.toLocaleString('en-US');
 const damage=C.damageInfo(c.ruins);
 const clock=hqNow(),tasks=c.shops.jobs.filter(Boolean),pending=tasks.filter(task=>task.end>clock);
 H.craftTick=pending.length?Math.min(...pending.map(task=>task.end)):0;
 const readyCount=tasks.length-pending.length;
 const shopIndex=C.workshops.findIndex((_,j)=>c.shops.jobs[j]?.end<=clock);
 const shopLink=action('shop'+Math.max(0,shopIndex),'ผลิตของ'+(readyCount?' ✓ '+readyCount:''));
 const shopWindow=H.hunt?patrolPanel(view,btn,action,msg,clock):Number.isInteger(H.shop)?shopPanel(view,H.shop,btn,clock,me.gold,msg):'';
 const work=C.workStatus(view,hqNow());
 const goods=new Map();
 function add(i,op,label,wood,stone,symbol,count){
  if(!wood&&!stone)return;
  const rows=goods.get(i)||[];
  rows.push({op,label,wood,stone,symbol,count});goods.set(i,rows)
 }
 add(8,'harvest','ฟาร์ม',2*c.reserve,c.reserve,'🌾',c.reserve);
 add(0,'villageTake','ชาวบ้าน',v.wood,v.stone,'📦',v.wood+v.stone);
 work.rows.forEach(({qty},j)=>{
  if(qty)add(C.workplaces[j].site,'collectWork','ฮีโร่ทุกจุด',work.wood,work.stone,['🧑‍🌾','⛏','🪵'][j],qty)
 });
 function markers(){
  return [...goods].map(([i,rows])=>{
   const [x,y,h]=sites[i],title=rows.map(r=>r.label+' '+r.count).join(' · ');
   return '<button class="townYield" data-yield="'+i+'" aria-label="ผลผลิต '+C.buildings[i]+' '+title+
    '" style="left:'+x/10+'%;top:'+Math.max(6,(y-h+16)/10)+'%">'+rows.map(r=>r.symbol+' '+r.count).join(' · ')+'</button>'
  }).join('')
 }
 function take(i){
  const rows=goods.get(i);if(!rows)return;
  info.innerHTML='<strong>'+C.buildings[i]+' · ผลผลิตพร้อมรับ</strong>'+rows.map(r=>{
   const full=c.wood+r.wood>999999||c.stone+r.stone>999999;
   return '<div>'+btn(r.op,'รับจาก'+r.label,0,full,'gold')+' ไม้ +'+r.wood+' · หิน +'+r.stone+
    (full?'<small>ใช้วัสดุในคลังก่อนรับเพิ่ม</small>':'')+'</div>'
  }).join('')+action('hide','ปิด');
  info.hidden=false;hint.hidden=true
 }
 const notice=c.ruins?btn('tab','🔥 ซ่อมค่าย · ไม้ '+damage.wood+' หิน '+damage.stone,6,false,'gold'):
  c.reserve?btn('harvest','เก็บผลผลิต '+c.reserve+' มัด',0,H.busy,'gold'):
  c.people.waiting?btn('tab','รับผู้รอดชีวิต '+c.people.waiting+' คน',9,false,'gold'):
  !Object.keys(view.xp).length?btn('tab','จ้างฮีโร่คนแรกฟรี',1,false,'gold'):'';
 root.innerHTML='<div class="townTop"><strong>'+C.eras[C.eraAt(L[0])]+' <b>Lv. '+L[0]+'</b></strong>'+
  '<div>ทอง '+format(me.gold)+'　ไม้ '+format(c.wood)+'　หิน '+format(c.stone)+'</div>'+
  '<div>ประชากร '+c.people.count+'/'+v.space+'　อาหาร '+v.food+'　ขวัญกำลังใจ '+c.people.mood+'%</div>'+shopLink+'</div>'+
  '<div class="townWindow"><div class="townLand"><canvas width="1254" height="1254"></canvas><canvas width="1000" height="1000"></canvas>'+
  sites.map(([x,y,h],i)=>'<button class="plot" data-plot="'+i+'" style="left:'+x/10+'%;top:'+y/10+'%;height:'+h/10+'%;width:'+Math.max(h,167)/10+'%"><span>'+
    (c.ruins&(1<<i)?'🔥 ':'')+C.buildings[i]+(L[i]?' '+L[i]:' ＋')+'</span></button>').join('')+markers()+'</div></div>'+
  '<div class="townZoom">'+action('hunt',view.patrol?'⚔ ล่าอยู่':'⚔ ล่า')+action('in','＋')+action('reset','กลาง')+action('out','−')+'</div>'+
  '<div class="townHint" role="status"></div><div class="townInfo" hidden></div>'+
  '<div class="townBar">'+action('ledger','บริหาร')+btn('tab','ชาวบ้าน',9)+btn('tab','จัดทีม',2)+btn('tab','ผจญภัย',3)+btn('tab','ป้องกัน',5)+'</div>'+shopWindow;
 if(H.hunt)watchPatrol(root,view);
 const q=k=>root.querySelector(k),box=q('.townWindow'),land=q('.townLand'),info=q('.townInfo'),hint=q('.townHint');
 hint.innerHTML=notice||'<span>ลากดูเมือง · แตะอาคารเพื่อจัดการ</span>';
 if(msg)hint.textContent=msg;
 const [base,fx]=land.querySelectorAll('canvas'),ctx=base.getContext('2d'),ink=fx.getContext('2d');
 function render(){
  if(!root.isConnected||!city.ready())return;
  ctx.setTransform(1.254,0,0,1.254,0,0);ctx.clearRect(0,0,1000,1000);
  for(const [i,[x,y,h]] of sites.entries()){
   if(i===6&&damage.gate)continue;
   ctx.save();ctx.fillStyle='#2b1b155c';ctx.beginPath();ctx.ellipse(x,y-10,h*.42,h*.1,0,0,7);ctx.fill();
   if(!L[i]){ctx.globalAlpha=.6;ctx.filter='grayscale(80%)'}
   city.draw(ctx,i,L[0],x,y,L[i]?h:h*.76);ctx.restore()
  }
 }
 city.load(render);render();
 const p=H.townCam??={x:.5,y:.46,z:1},touches=new Map();
 let size=0,moved=false;
 const clamp=(a,b,d)=>Math.min(d,Math.max(b,a));
 function move(z,dx=0,dy=0,f=0,t=0){
  const w=box.clientWidth,h=box.clientHeight;if(!w||!h)return;
  p.z=clamp(z,1,2.8);
  const next=Math.max(w,h,525)*p.z;
  const offset=size?1/size-1/next:0;
  p.x=clamp(p.x+f*offset-dx/next,w/(2*next),1-w/(2*next));
  p.y=clamp(p.y+t*offset-dy/next,h/(2*next),1-h/(2*next));
  size=next;land.style.width=land.style.height=size+'px';
  land.style.transform='translate('+(w/2-p.x*size)+'px,'+(h/2-p.y*size)+'px)';
 }
 move(p.z);
 const observer=new ResizeObserver(()=>move(p.z));observer.observe(box);
 box.onwheel=e=>{
  if(e.ctrlKey)return;
  e.preventDefault();const r=box.getBoundingClientRect();
  move(p.z*Math.exp(-e.deltaY*.0015),0,0,e.clientX-r.left-r.width/2,e.clientY-r.top-r.height/2)
 };
 box.onpointerdown=e=>{
  if(e.button!==0||touches.size>=2)return;
  moved=touches.size>0;touches.set(e.pointerId,{x:e.clientX,y:e.clientY})
 };
 box.onpointermove=e=>{
  const a=touches.get(e.pointerId);if(!a)return;
  const dx=e.clientX-a.x,dy=e.clientY-a.y;
  if(!moved&&Math.hypot(dx,dy)<5)return;
  moved=true;box.setPointerCapture(e.pointerId);
  const b=[...touches.values()].find(o=>o!==a);
  if(b){
   const r=box.getBoundingClientRect(),ratio=Math.hypot(e.clientX-b.x,e.clientY-b.y)/Math.max(1,Math.hypot(a.x-b.x,a.y-b.y));
   move(p.z*ratio,dx/2,dy/2,(a.x+b.x-r.width)/2-r.left,(a.y+b.y-r.height)/2-r.top)
  }else move(p.z,dx,dy);
  a.x=e.clientX;a.y=e.clientY
 };
 box.onpointerup=box.onpointercancel=e=>touches.delete(e.pointerId);
 function select(i){
  const workshop=C.workshops.findIndex(w=>w.site===i);
  const n=L[i],bill=n<C.buildingCap(i)?C.price(c,i):null;
  const useful=[action('ledger','บริหารค่าย'),btn('tab','จ้างฮีโร่',1),btn('tab','จัดสรรคน',9),btn('tab','แนวรบ',5),action('train','ฝึกฮีโร่'),btn('site','หลอมของ',5),btn('tab','จัดแนวรับ',5),btn('tab','ป้องกัน',5),btn('harvest','เก็บ '+c.reserve+' มัด',0,!c.reserve),action('ledger','ดูผลผลิต')];
  const details=['เพิ่มขีดจำกัดอาคาร','เพิ่มตัวเลือกฮีโร่','ขยายที่พัก','ซ่อมกำแพงระหว่างศึก','เพิ่ม EXP ฝึกทีม','หลอมอุปกรณ์ซ้ำ','เสริมความทนทานกำแพง','เสริมพลังโจมตี','ผลิตไม้และหิน','เพิ่มความจุฟาร์ม'];
  info.innerHTML='<div><strong>'+C.buildings[i]+' · '+(n?'Lv. '+n:'ยังไม่ได้สร้าง')+'</strong>　'+details[i]+'</div>'+
   '<small>'+(bill?'ขั้นถัดไป · ไม้ '+bill.wood+' หิน '+bill.stone+' ทอง '+format(bill.gold):'ระดับสูงสุด')+'</small>'+
   '<div>'+action('hide','ปิด')+(i===6?action('hunt','ล่านอกกำแพง')+(view.guard.logs.length?btn('gWatch','ดูศึกล่าสุด',0):''):'')+(n?useful[i]:'')+(workshop<0?'':action('shop'+workshop,C.workshops[workshop].name))+btn('site',bill?(n?'อัปเกรด':'สร้าง'):'รายละเอียด',i,false,'gold')+'</div>';
  info.hidden=false;hint.hidden=true
 }
 root.onclick=e=>{
  const b=e.target.closest('button');
  if(box.contains(e.target)&&moved&&e.detail){e.stopPropagation?.();return}
  if(!b||H.busy)return;
  if(b.dataset.yield!==undefined){take(+b.dataset.yield);return}
  if(b.dataset.plot!==undefined){select(+b.dataset.plot);return}
  const op=b.dataset.local;
  if(!op)return;
  if(op==='hunt'||op==='huntClose'){H.shop=null;H.hunt=op==='hunt';hqView();return}
  if(op==='shopClose'||/^shop[0-3]$/.test(op)){
   H.shop=op==='shopClose'?null:+op.slice(4);hqView();return
  }
  if(op==='hide'){info.hidden=true;hint.hidden=false}
  else if(op==='ledger'||op==='train'){
   H.town=false;hqView();
   if(op==='train')($('hqTrain')||$('hq').querySelector('.hqteam'))?.scrollIntoView({block:'center'})
  }else if(op==='reset'){p.x=.5;p.y=.46;move(1)}
  else move(p.z*(op==='in'?1.25:.8))
 };
 const routes=[[75,396,500,103],[500,103,930,397],[74,401,500,741],[500,741,927,400],[75,104,909,718],[86,716,925,104]];
 const shops=[1,5].filter(i=>L[i]&&!damage.fires.includes(i)).map(i=>[i,sites[i][0],sites[i][1]]);
 const heroes=Object.keys(view.xp).map(Number).filter(i=>!C.away(view,i,hqNow())&&!(view.vault.run&&view.team.includes(i))).slice(0,6);
 let last=-Infinity;
 function paint(ms){
  if(!root.isConnected||!hqActive()){observer.disconnect();return}
  requestAnimationFrame(paint);
  const still=campMotion.matches;
  if(document.hidden||ms-last<(still?1000:LOWQ?125:55))return;
  last=ms;const t=still?6:ms/1000,old=g;g=ink;
  try{
   ink.clearRect(0,0,1000,1000);
   const meeting=townMeeting(c,t);
   for(let j=0;j<heroes.length;j++){
    const visit=still?null:townVisit(t,j,shops);
    if(visit){
     if(visit.alpha>0){
      ink.save();
      try{
       ink.globalAlpha=visit.alpha;
       campResident(heroes[j],visit.x,visit.y,visit.face,!still,0,t,1.64)
      }finally{ink.restore()}
     }
    }else{
     const [x,y,X,Y]=routes[j],[u,dir]=campWalk(t+j*6.7,Math.hypot(X-x,Y-y));
     campResident(heroes[j],x+(X-x)*u,y+(Y-y)*u,dir||1,!!dir,0,t,1.64)
    }
   }
   for(let j=0;j<Math.min(12-heroes.length,c.people.count);j++){
    const [x,y,X,Y]=routes[(j+2)%6],[u,dir]=campWalk(t+j*6.7,Math.hypot(X-x,Y-y));
    const pair=meeting&&j<2,sign=j===0?-1:1;
    const a=pair?500+sign*meeting.spread:x+(X-x)*u,b=pair?meeting.y:y+(Y-y)*u;
    campFolk(a,b-12,{s:1.28,k:j,f:pair?-sign*meeting.turn:dir||1,run:pair?meeting.walk:!!dir,c:['#ab4442','#348071','#416ec0'][j%3]},t)
   }
   if(meeting?.line&&!still)townSpeech(ink,500+(meeting.speaker?26:-26),meeting.y-43,meeting.line);
   for(const i of damage.fires.concat(damage.gate?[6]:[])){
    const [x,y]=sites[i];ruinFx(ink,x,y-19,t+i,i===6,1.65)
   }
  }finally{g=old}
 }
 requestAnimationFrame(paint)
}
exports.source=()=>require('./camp-patrol').source()+require('./camp-shops').source()+[townVisit,townMeeting,townSpeech,campTown].map(fn=>fn.toString()+'\n').join('');
exports.css=`<style>
#ov:has(#town){padding:0!important;overflow:hidden;background:#171d22}
#hq:has(#town){width:100%;height:100%;margin:0}
#hq:has(#town)>:not(#town){display:none!important}
#town{position:absolute;inset:0;background:#15212b;display:flex;flex-direction:column;color:#fce9be;font-size:14px}
#town .townTop{background:linear-gradient(115deg,#162739,#26374a);padding:10px 60px 9px 16px;border-bottom:2px solid #bd904c;line-height:1.5;font-size:12px}
#town .townTop{position:relative}#town .townTop button{position:absolute;right:58px;top:6px;font-size:12px!important;padding:4px 8px!important;color:#ffe490!important;border-color:#c99351!important}
#town .townTop strong{font-size:17px;color:#fff1cf}
#town .townTop b{font-size:13px;color:#edbe69}
.townWindow{flex:1;min-height:0;overflow:hidden;position:relative;touch-action:none;user-select:none;cursor:grab}
.townLand{position:absolute;top:0;left:0;background:#779543 url(/camp-valley.webp) center/cover;isolation:isolate}
.townLand canvas{position:absolute;inset:0;width:100%;height:100%;pointer-events:none}
#town button.plot{position:absolute;transform:translate(-50%,-94%);display:flex;align-items:flex-end;justify-content:center;border:none!important;background:none!important;padding:0!important}
#town button.plot span{padding:2px 6px;white-space:nowrap;border-radius:6px;background:#171724e6;border:1px solid #d8b574;color:#fff1ce;font-size:12px;line-height:1.45;box-shadow:0 2px 3px #21160b66}
#town .plot:hover span,#town .plot:focus span{background:#ffe2a3;color:#301e17}
#town button.townYield{position:absolute;z-index:2;transform:translate(-50%,-50%);font-size:13px!important;white-space:nowrap;min-height:34px;padding:4px 9px!important;border-radius:14px!important;color:#fff2bc!important;background:linear-gradient(#395b47,#122c29)!important;border:2px solid #ffdc86!important;box-shadow:0 3px 6px #28170f88!important}
#town .townYield:after{content:"";position:absolute;top:100%;left:calc(50% - 5px);border:5px solid transparent;border-top-color:#ffdc86}
@media(prefers-reduced-motion:no-preference){#town .townYield{animation:townFloat 2s ease-in-out infinite alternate}@keyframes townFloat{to{translate:0 -5px}}}
#town .townZoom{position:absolute;right:7px;top:33%;display:grid;gap:4px}
#town .townZoom button{padding:5px!important;font-size:12px!important;min-height:36px}
.townBar,.townInfo,.townHint span{background:linear-gradient(#29384b,#111c29);border-top:2px solid #d6b06c;box-shadow:0 -4px 14px #14101d55}
.townBar{display:grid;grid-template-columns:repeat(5,1fr);gap:4px;padding:7px 6px max(7px,env(safe-area-inset-bottom))}
#town .townBar button{padding:10px 1px!important;font-size:13px!important;border-color:#ac8c53!important}
.townInfo,.townHint{position:absolute;bottom:calc(66px + env(safe-area-inset-bottom));left:50%;transform:translateX(-50%);width:min(96%,440px);text-align:center}
.townInfo{border:1px solid #e4be78;padding:10px;border-radius:12px}
.townInfo small{display:block;margin:5px;color:#f3dcac}
.townInfo button{margin:2px}
.townHint{pointer-events:none}.townHint button{pointer-events:auto}
.townHint span,.townHint:not(:has(*)):not(:empty){padding:5px 12px;border-radius:18px;font-size:12px;background:#111928eb}
#town [hidden]{display:none!important}
@media(max-height:480px){#town .townTop button{position:static}#town .townTop{display:flex;gap:10px;align-items:center;flex-wrap:wrap;padding:4px 60px 4px 8px}#town .townTop{position:relative}#town .townTop button{position:absolute;right:58px;top:6px;font-size:12px!important;padding:4px 8px!important;color:#ffe490!important;border-color:#c99351!important}
#town .townTop strong{font-size:14px}.townHint span{display:none}.townInfo{font-size:12px;padding:4px}}
</style>`;
