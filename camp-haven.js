'use strict';
// Coordinates are local to this visit. Only Commander owns the persistent buildings.
function inHaven(){
 return !!(HeroCamp.visit&&!ov.hidden&&ov.dataset.k==='commander'&&me.cls&&HeroCamp.visit.slot===(me.slot||me.cls))
}
function havenWalk(view,btn,msg){
 const H=HeroCamp,visit=H.visit,room=visit.room,p=room||visit,L=view.camp.levels,C=Commander,{plots,open,route}=room?{
  open:(x,y)=>x>=95&&x<=405&&y>=207&&y<=445,
  route:(_,__,x,y)=>[[clamp(x,95,405),clamp(y,207,445)]]
 }:C.havenLayout(L,view.camp.plan);
 H.craftTick=0;
 const root=document.createElement('div');root.id='town';root.className='haven';$('hq').appendChild(root);
 if(visit.raid)return gateBattle(view,root,btn,msg);
 if(p.edit)return gardenEdit(view,root,msg);
 if(!open(p.x,p.y)){p.x=494;p.y=524}
 const life=room?null:havenLife(view,plots,open,route);
 const items=view.camp.plan?.slice(10)||[],garden=new Image();
 if(items.length)garden.src='/camp-garden.webp';
 root.innerHTML='<canvas aria-label="แผนที่ค่ายส่วนตัว"></canvas><div class="hvHead"></div><div class="hvTools"></div><div class="hvStick"><i></i></div><div class="hvNear"></div><div class="hvLoading">กำลังเปิดประตูมิติ…</div>';
 const q=k=>root.querySelector(k),canvas=q('canvas'),ctx=canvas.getContext('2d'),stick=q('.hvStick'),near=q('.hvNear'),loading=q('.hvLoading');
 const nature=room?null:havenNature(items);
 if(life)for(const v of life.people)v.delay=visit.delays?.[v.j]||0;
 const visible=(x,y,r)=>Math.abs(x-cx)<w/(2*zoom)+r&&Math.abs(y-cy)<h/(2*zoom)+r;
 const guest=!room&&!(view.camp.visitRound>H.period)?C.visitor(visit.slot,H.period):-1;
 let person=null,personUntil=0,atGate=false,lifeTime=0;
 let menu=false;
 if(!room){
  q('.hvTools').remove();q('.hvHead').remove();
  const goods=C.availableGoods(view,hqNow()),c=view.camp;
  const take=goods.wood||goods.stone?btn('collectCamp','เก็บผลผลิต',0,H.busy):'';
  root.insertAdjacentHTML('beforeend','<div class="hmBar"><div><strong>ค่ายของฉัน · Lv. '+L[0]+'</strong><small>'+campEmblem(13)+'<span class="hcAlt">ไม้ </span>'+c.wood+'　'+campEmblem(14)+'<span class="hcAlt">หิน </span>'+c.stone+'</small></div>'+take+'<button data-hv="exit">กลับโลก</button></div>');
  near.insertAdjacentHTML('beforebegin','<button class="hmOpen" data-hv="menu">'+campEmblem(0)+'เมนูค่าย'+(guest>=0||view.guard.pending?'<em></em>':'')+'</button>');
  if(H.hunt){
   root.insertAdjacentHTML('beforeend',patrolPanel(view,btn,()=>'<button data-hv="unhunt">ปิด</button>',msg,hqNow()));
   watchPatrol(root,view)
  }else if(msg&&!visit.talk){
   const toast=document.createElement('div');toast.className='hmToast';toast.setAttribute('role','status');toast.textContent=msg;root.append(toast);setTimeout(()=>toast.remove(),2800)
  }
 }
 function closeMenu(){menu=false;q('.hmShade')?.remove();q('.hmOpen')?.focus({preventScroll:true})}
 function go(i){
  clear();const [x,y]=plots[i];path=route(p.x,p.y,x,y+27)
 }
 if(visit.talk)root.insertAdjacentHTML('beforeend',havenDialogue(view.camp,visit.talk,btn,msg));
 const keys=new Set(),abort=new AbortController(),signal=abort.signal;
 let dx=0,dy=0,path=[],pointer=null,ready=false,prev=0,start=0,zoom=1,cx=0,cy=0,w=0,h=0,nearId=-2;
 const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
 const active=()=>root.isConnected&&H.visit===visit&&inHaven();
 const artKey=room?'roomArt':'valleyArt',terrain=H[artKey]||new Image();
 // Capture the departure before the field renderer pauses. Keep the shared map untouched.
 const departure=document.createElement('canvas'),field=$('c');
 if(!p.arrived&&field&&run&&me.hp>0&&!campMotion.matches){
  departure.width=field.width;departure.height=field.height;
  departure.getContext('2d').drawImage(field,0,0)
 }else departure.width=0;
 function fail(){loading.innerHTML='ภาพค่ายโหลดไม่สำเร็จ <button data-hv="retry">ลองอีกครั้ง</button> <button data-hv="plan">เปิดแผนที่</button>'}
 function show(){ready=true;loading.hidden=true;start=performance.now()}
 function loaded(){
  H[artKey]=terrain;
  if(room)show();else city.load(show,fail)
 }
 if(H[artKey])loaded();
 else{
  terrain.onerror=fail;terrain.onload=()=>{terrain.onload=terrain.onerror=null;loaded()};
  terrain.src=room?'/camp-rooms.webp':'/camp-haven.webp'
 }
 if(room){
  q('.hvTools').innerHTML='<button data-hv="leave">ออกจากอาคาร</button>';
  q('.hvHead').innerHTML='<strong>'+C.buildings[p.id]+' · Lv. '+L[p.id]+'</strong><span>เดินไปที่เคาน์เตอร์</span>';
  if(p.panel)root.insertAdjacentHTML('beforeend',roomPanel(view,p.id,btn,msg))
 }
 function back(){
  if(menu){closeMenu();return}
  if(H.hunt){H.hunt=false;hqView();return}
  if(visit.talk){visit.talk=null;hqView();return}
  if(!room)return $('ovx').click();
  if(p.panel)p.panel=false;else visit.room=null;
  hqView()
 }
 function clear(){dx=dy=0;keys.clear();path=[];pointer=null;stick.firstChild.style.transform=''}
 function stickMove(e){
  if(e.pointerId!==pointer)return;
  const r=stick.getBoundingClientRect(),x=e.clientX-r.left-r.width/2,y=e.clientY-r.top-r.height/2;
  const m=Math.hypot(x,y),s=Math.max(m,32);dx=m>5?x/s:0;dy=m>5?y/s:0;
  stick.firstChild.style.transform='translate('+dx*32+'px,'+dy*32+'px)'
 }
 stick.onpointerdown=e=>{if(pointer!=null)return;pointer=e.pointerId;stick.setPointerCapture(pointer);path=[];stickMove(e)};
 stick.onpointermove=stickMove;
 stick.onpointerup=stick.onlostpointercapture=stick.onpointercancel=e=>{if(pointer===e.pointerId)clear()};
 canvas.onpointerdown=e=>{
  if(!ready||pointer!=null)return;
  const r=canvas.getBoundingClientRect(),x=cx+(e.clientX-r.left-w/2)/zoom,y=cy+(e.clientY-r.top-h/2)/zoom;
  if(room){
   path=Math.abs(x-250)<110&&y>=85&&y<202?[[250,221]]:route(p.x,p.y,x,y);
   return
  }
  if(guest>=0&&Math.hypot(x-495,y-803)<32){if(atGate)near.querySelector('[data-hv=find]')?.click();else path=route(p.x,p.y,495,795);return}
  const plot=plots.find(([a,b,s])=>Math.abs(a-x)<s*.4&&y>b-s&&y<b);
  path=route(p.x,p.y,plot?plot[0]:x,plot?plot[1]+27:y)
 };
 root.onclick=e=>{
  const op=e.target.closest('button')?.dataset.hv;
  if(op==='menu'){clear();menu=true;havenMenu(view,btn,guest,root);return}
  if(op==='cancelMenu'||e.target.classList.contains('hmShade')){closeMenu();return}
  if(op==='actions'||op==='places'){
   q('.hmPlaces').hidden=op!=='places';q('.hmActions').hidden=op==='places';
   for(const b of root.querySelectorAll('.hmTabs button'))b.setAttribute('aria-pressed',String(b.dataset.hv===op));
   return
  }
  const dest=e.target.closest('[data-go]');
  if(dest){closeMenu();go(+dest.dataset.go);return}
  if(op==='hunt'||op==='unhunt'){H.hunt=op==='hunt';hqView();return}
  if(op==='find'&&menu)closeMenu();
  if(op==='battle'&&!H.busy){visit.raid={};hqView();return}
  if(op==='dismiss'){back();return}
  if(op==='find'&&guest>=0&&!atGate){clear();path=route(p.x,p.y,495,795);return}
  if((op==='find'&&atGate)||(op==='talk'&&person)){
   clear();visit.talk={kind:guest,period:H.period,person:op==='talk'?person:null,time:lifeTime};hqView();return
  }
  if(op==='leave'||op==='close'||e.target.closest('[data-local=shopClose]')){back();return}
  if(op==='enter'&&nearId>=0&&!room){
   visit.room={id:nearId,x:250,y:385,phase:0,face:1,arrived:true};hqView();return
  }
  if(op==='desk'&&room){clear();p.panel=true;hqView();return}
  if(op==='edit'&&!H.busy){p.edit={plan:C.havenPlan(view.camp),pick:null,tool:'move',flip:0,history:[]};hqView();return}
  if(op==='plan'){visit.room=null;H.walk=false;hqView()}
  if(op==='retry')hqView();
  if(op==='exit')$('ovx').click()
 };
 const key=e=>{
  if(!active()||e.altKey||e.ctrlKey||e.metaKey)return;
  if(!/^(Arrow(Up|Down|Right|Left)|Key[WASDE]|Escape)$/.test(e.code))return;
  e.preventDefault();e.stopImmediatePropagation();
  if(e.type==='keyup'){keys.delete(e.code);return}
  if(e.code==='Escape'){if(!e.repeat)back();return}
  if(menu||H.hunt||room?.panel||visit.talk)return;
  else if(e.code==='KeyE'){if(!e.repeat)(near.querySelector('button:not([data-hv=talk])')||near.querySelector('button'))?.click()}
  else{keys.add(e.code);path=[]}
 };
 for(const type of ['keydown','keyup'])window.addEventListener(type,key,{capture:true,signal});
 window.addEventListener('blur',clear,{signal});
 function move(dt){
  const down=(a,b)=>Number(keys.has(a)||keys.has(b));
  let x=dx+down('KeyD','ArrowRight')-down('KeyA','ArrowLeft'),y=dy+down('KeyS','ArrowDown')-down('KeyW','ArrowUp');
  while(path.length&&Math.hypot(path[0][0]-p.x,path[0][1]-p.y)<.5)path.shift();
  if(path.length){x=path[0][0]-p.x;y=path[0][1]-p.y}
  const d=Math.hypot(x,y);if(!d)return;
  const speed=Math.min(154*dt,path.length?d:Infinity)/Math.max(1,d),a=p.x,b=p.y;
  if(open(a+x*speed,b))p.x+=x*speed;
  if(open(p.x,b+y*speed))p.y+=y*speed;
  const dist=Math.hypot(p.x-a,p.y-b);
  if(!dist){path=[];return}
  walkBearing(p,p.x-a,p.y-b);p.phase+=dist*.14;if(x)p.face=Math.sign(x)
 }
 function warp(x,y,t,power){
  ctx.save();ctx.translate(x,y);ctx.globalCompositeOperation='lighter';ctx.globalAlpha=power;
  ctx.strokeStyle='#75eaff';ctx.lineWidth=2;ctx.shadowBlur=12;ctx.shadowColor='#0dcaff';
  for(const r of [43,50]){ctx.beginPath();ctx.ellipse(0,0,r,r*.38,0,0,7);ctx.stroke()}
  for(let j=0;j<22;j++){const a=t*3+j*2.4;ctx.fillStyle='#ffec9d';ctx.fillRect(Math.cos(a)*41,Math.sin(a)*13-(t*90+j*19)%110,2,5)}
  for(const dir of [-1,1]){ctx.save();ctx.scale(dir,1);ctx.fillStyle='#fff7c4';for(let i=0;i<6;i++){
   ctx.beginPath();ctx.moveTo(7,-20);ctx.quadraticCurveTo(23,-50,55-i*4,-64+i*8+Math.sin(t*9)*7);ctx.quadraticCurveTo(39,-24+i*3,7,-18);ctx.fill()
  }ctx.restore()}ctx.restore()
 }
 function hero(t,lift,power){
  const old=g,pose=CHA;g=ctx;ctx.save();
  try{
   ctx.translate(p.x,p.y);ctx.fillStyle='#16231160';ctx.beginPath();ctx.ellipse(0,0,19,6,0,0,7);ctx.fill();
   ctx.translate(0,-lift);if(power)warp(0,0,t,power);
   ctx.scale(1.42,1.42);
   CHA=anState('haven',p.phase,p.face);CHA.view=walkHeadings.get(p)||walkViews[2];CHA.cast=null;
   drawChar(0,-15,me.cls,p.face,CHA.mv>.01?p.phase:0,myLk('h'),t,myLk('b'),myLk('w'),myLk('a'),c2v(),0,me.eq);
   if(me.pet&&PETS[me.pet])drawPetForm(me.pet,-23*p.face,0,p.face,t,CHA.mv>.1,1,false,petStage(vpLv(me.pet)))
  }finally{CHA=pose;ctx.restore();g=old}
 }
 const scenery=room?[]:plots.map(([x,y,s],i)=>({y,draw(){
  ctx.save();ctx.globalAlpha=L[i]?1:.43;
  if(i!==6||!(view.camp.ruins&64))city.draw(ctx,i,L[0],x,y,L[i]?s:s*.74);ctx.restore();
  if(view.camp.ruins&(1<<i))ruinFx(ctx,x,y-7,lifeTime+i,i===6,1.35);
  if(!campMotion.matches&&life.active(i)&&visible(x,y-s/2,s))nature.workshop(ctx,i,x,y,s,lifeTime)
 }}));
 if(!room)for(const item of items)if(item[2]!==4)scenery.push({y:item[1],draw:()=>gardenItem(ctx,garden,item)});
 function frame(ms){
  if(!active()){abort.abort();return}
  requestAnimationFrame(frame);if(!ready||document.hidden||ms-prev<15)return;
  const dt=Math.min(.05,(ms-prev)/1000);prev=ms;
  const t=ms/1000,u=p.arrived||campMotion.matches?1:clamp((ms-start)/1350,0,1);
  if(u===1){p.arrived=true;if(!menu&&!H.hunt&&!room?.panel&&!visit.talk)move(dt)}
  w=canvas.clientWidth;h=canvas.clientHeight;if(!w||!h)return;
  const dpr=Math.min(devicePixelRatio,1.75);
  if(canvas.width!==Math.round(w*dpr)||canvas.height!==Math.round(h*dpr)){canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr)}
  if(room){
   zoom=Math.min(w/390,h/390,Math.max(w/500,h/500));cx=250;cy=zoom*500>h?clamp(p.y,h/2/zoom,500-h/2/zoom):250;
   ctx.setTransform(dpr*zoom,0,0,dpr*zoom,(w/2-cx*zoom)*dpr,(h/2-cy*zoom)*dpr);
   drawRoom(ctx,terrain,p,t);hero(t,0,0);
   const desk=Math.abs(p.x-250)<105&&p.y<=264;
   if(desk!==nearId){nearId=desk;near.innerHTML=desk&&!p.panel?'<button data-hv="desk">คุยกับเจ้าหน้าที่</button>':''}
   return
  }
  zoom=Math.max(w/990,h/990,Math.min(w/430,h/390,1.66));
  cx=clamp(p.x,w/2/zoom,1000-w/2/zoom);cy=clamp(p.y,h/2/zoom,1000-h/2/zoom);
  ctx.setTransform(dpr*zoom,0,0,dpr*zoom,(w/2-cx*zoom)*dpr,(h/2-cy*zoom)*dpr);
  ctx.drawImage(terrain,0,0,1000,1000);
  for(const item of items)if(item[2]===4)gardenItem(ctx,garden,item);
  const still=campMotion.matches,clock=visit.talk?.time??(still?0:t);lifeTime=clock;
  const step=visit.talk?0:dt;
  nature.flock(p,step,still);
  if(!still)nature.water(ctx,clock,visible);
  const walkers=life.neighbours(clock,p,step,still);
  if(!visit.delays)visit.delays=[];
  for(const v of life.people)visit.delays[v.j]=v.delay||0;
  havenActors(ctx,life,clock,p,still,scenery,walkers);
  const dusk=havenAtmosphere(ctx,life,plots,clock,p,nature.lamps,visible);
  if(!still)nature.air(ctx,clock,dusk,visible);
  if(guest>=0)havenGuestSprite(ctx,guest,clock);
  atGate=guest>=0&&Math.hypot(p.x-495,p.y-828)<58;
  let closest=null,radius=72;
  for(const a of walkers){
   const d=Math.hypot(p.x-a.x,p.y-a.y);
   if(d<radius){radius=d;closest=a}
  }
  if(closest){person=closest;personUntil=ms+1800}
  else if(ms>personUntil||person&&Math.hypot(p.x-person.x,p.y-person.y)>88)person=null;
  let close=-1,min=92;
  for(const [i,[x,base]] of plots.entries()){
   const dist=Math.hypot(x-p.x,base-12-p.y);
   if(dist<min){min=dist;close=i}
   if(dist>165&&L[i]&&!(view.camp.ruins&(1<<i)))continue;
   const y=base-(L[i]&&i!==6?56:0);
   const label=C.buildings[i]+(L[i]?' '+L[i]:' ＋');
   ctx.font='bold 12px system-ui';ctx.textAlign='center';
   const width=ctx.measureText(label).width+15;
   if(Math.abs(x-cx)+width/2>w/zoom/2-5||y<cy-h/zoom/2+76/zoom||y>cy+h/zoom/2-25/zoom)continue;
   ctx.fillStyle='#101e24e8';ctx.strokeStyle='#e3bd72';ctx.beginPath();ctx.roundRect(x-width/2,y-8,width,20,6);ctx.fill();ctx.stroke();
   ctx.fillStyle='#fff2c8';ctx.fillText(label,x,y+6)
  }
  const state=close+':'+atGate;
  if(near.dataset.state!==state){
   near.dataset.state=state;nearId=close;
   const site=close<0?'':L[close]&&close!==6&&!(view.camp.ruins&(1<<close))?'<button data-hv="enter">เข้า'+C.buildings[close]+'</button>':btn('site',C.buildings[close]+' ›',close,false,'gold');
   near.innerHTML=(atGate?'<button data-hv="find">ดูเหตุการณ์</button>':'')+site
  }
  const talk=near.querySelector('[data-hv=talk]');
  if(person&&!talk&&!atGate)near.insertAdjacentHTML('afterbegin','<button data-hv="talk">คุยกับชาวบ้าน</button>');
  else if(!person&&talk)talk.remove();
  if(path.length){const [x,y]=path.at(-1);ctx.strokeStyle='#ffffbf';ctx.lineWidth=2;ctx.beginPath();ctx.ellipse(x,y,11,5,0,0,7);ctx.stroke()}
  const lift=u<.35?u*u*1100:Math.pow((1-u)/.65,2)*135;
  if(u<.35){
   if(departure.width){
    ctx.save();ctx.filter='blur(6px)';ctx.drawImage(departure,cx-w/zoom/2,cy-h/zoom/2,w/zoom,h/zoom);ctx.restore()
   }
   ctx.fillStyle='#071e42bb';ctx.fillRect(0,0,1000,1000)
  }else if(departure.width)departure.width=0;
  hero(t,lift,u<1?Math.min(1,(1-u)*4):0);
  if(u<1){ctx.fillStyle='rgba(207,251,255,'+Math.max(0,1-Math.abs(u-.35)*7)+')';ctx.fillRect(0,0,1000,1000)}
 }
 requestAnimationFrame(frame)
}

exports.source=()=>require('./camp-nature').source()+require('./camp-garden').source()+require('./camp-menu').source()+require('./camp-rooms').source()+require('./camp-life').source()+require('./camp-visitors').source()+require('./camp-battle').source()+[inHaven,havenWalk].map(f=>f.toString()).join('\n')+'\n';
exports.css=require('./camp-menu').css+require('./camp-garden').css+require('./camp-battle').css+`<style>
#ov #hq #town.haven{display:block;touch-action:pan-y;user-select:none;background:#162b2b}
#ov #hq #town.haven canvas{position:absolute;inset:0;width:100%!important;height:100%!important;border:0;background:transparent;touch-action:none}
#town.haven .hvHead,#town.haven .hvTools,#town.haven .hvStick,#town.haven .hvNear{position:absolute}
#town.haven .hvHead{left:10px;top:max(10px,env(safe-area-inset-top));display:grid;gap:2px;padding:7px 14px;border:1px solid #dab666;border-radius:12px;background:#11212cef;color:#ffdc8d;pointer-events:none}
#town.haven .hvHead span{font-size:11px;color:#fff1cf}
#town.haven .hvTools{right:10px;top:max(10px,env(safe-area-inset-top));display:flex;gap:5px}
#ov #hq #town.haven button{width:auto!important;padding:9px 13px!important;border-color:#d8af6a!important}
#town.haven .hvStick{left:max(18px,env(safe-area-inset-left));bottom:max(18px,env(safe-area-inset-bottom));width:108px;height:108px;display:grid;place-items:center;border-radius:50%;background:radial-gradient(#1124326b,#101c32a8);border:2px solid #ffe8b2b8;box-shadow:inset 0 0 0 7px #171d2790;touch-action:none}
.hvStick i{width:43px;height:43px;background:radial-gradient(circle at 40% 30%,#fff7ba,#c68d39 70%);border:2px solid #ffe5a9;box-shadow:0 3px 8px #19141988;border-radius:50%}
#town.haven .hvNear{display:grid;gap:5px;right:16px;bottom:max(40px,env(safe-area-inset-bottom))}
#town.haven .hvLoading:not([hidden]){position:absolute;inset:0;display:grid;place-content:center;text-align:center;background:#142634;gap:10px}
body #app #stage #ov:not([hidden]):has(#town.haven)~#ovx{display:none!important}
</style>`;
