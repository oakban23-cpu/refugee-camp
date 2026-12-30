// Nested in elios. Only the temporary form owns these timers, never me.sk or the save.
const war=(()=>{
 const duration=15,limit=3,reach=330;
 const skills=[
  {name:'ดาบแสง',icon:0,cd:1.6,power:4.2,r:0,color:'#99ecff',desc:'ฟันเป้าหมายเดี่ยว'},
  {name:'หอกเทพ',icon:1,cd:3,power:5.1,r:72,color:'#ffdd80',desc:'หอกทะลวงรอบเป้าหมาย'},
  {name:'สร้างสรรค์',icon:7,cd:15,power:11,r:160,color:'#fff0aa',desc:'มหาผนึกระเบิดรอบศัตรู'},
  {name:'ปีกเยียวยา',icon:2,cd:8,power:0,r:0,color:'#95ffe6',desc:'ฟื้น HP 20% ของพลังชีวิตสูงสุด'},
  {name:'สุริยะ',icon:3,cd:5,power:6,r:145,color:'#ffad43',desc:'ระเบิดแสงรอบตัว'},
  {name:'อัสนี',icon:4,cd:4,power:4.5,r:190,color:'#b8baff',desc:'สายฟ้าฟาดสูงสุด 5 เป้าหมาย'}
 ];
 let seals=0,time=0,lock=0,hero=null,icons=null,button=null,painted=false,poseT=0,pose=0;
 const timers=skills.map(()=>0),effects=[];
 const active=()=>time>0&&!isArena()&&!HeroCamp.visit?.raid&&me.down<=0&&me.hp>0;
 const factor=()=>active()?1.25:1;
 function eligible(){
  return !!(run&&me.cls&&!window.PRO_ON&&me.down<=0&&me.hp>0&&!isArena()&&!HeroCamp.visit?.raid&&current().wings===6)
 }
 /* elios flight */
 /* elios divinity */
 /* elios combo */
 function prepare(){
  if(hero||typeof Image==='undefined')return;
  loadWings();flight.load();divine.load();
  eliosAudio.prepare();
  hero=new Image();hero.src='/dawn-hero.webp';
  icons=new Image();icons.src='/dawn-skills.webp'
 }
 function gain(){
  if(time||seals>=limit)return;
  prepare();seals++;
  if(seals===limit)dn.push({x:me.x,y:me.y-82,v:'พร้อมจุติ',col:'#ffdc81',t:1.6,d0:1.6})
 }
 // Fade the normal HUD only for the close-up. A tap or movement returns
 // immediately to the same live field and every exit clears the class.
 let focused=false;
 function focus(value){
  if(focused===value)return;
  focused=value;$('app').classList.toggle('elios-focus',focused)
 }
 function reset(fresh){
  focus(false);eliosAudio.stop();
  flight.reset();divine.reset();chain.reset();time=lock=poseT=0;timers.fill(0);effects.length=0;
  if(fresh)seals=0;
  if(button)button.hidden=true
 }
 function activate(){
  if(time||seals<limit||!eligible()||!ov.hidden||me.rsp>0||SKB0||SKF)return false;
  if(me.riding)dismount();
  prepare();seals=charge=rest=wait=reveal=0;pulse=null;
  flight.reset();divine.reset();chain.reset();time=duration;lock=0;pose=2;poseT=.95;timers.fill(0);effects.length=0;
  sfx(calm()?'eliosCrown':'eliosRise');return true
 }
 function tick(dt){
  if(!time){flight.decay(dt);return}
  if(!active()||window.PRO_ON||!me.cls){reset(false);return}
  time=Math.max(0,time-dt);
  if(time<1e-6){
   reset(false);flight.finish();
   dn.push({x:me.x,y:me.y-58,v:'คืนร่าง',col:'#ffe7ad',t:1,d0:1});
   return
  }
  chain.tick(dt);flight.tick(dt);divine.tick(dt);lock=Math.max(0,lock-dt);poseT=Math.max(0,poseT-dt);
  for(let i=0;i<6;i++)timers[i]=Math.max(0,timers[i]-dt);
  for(let i=effects.length-1;i>=0;i--)if((effects[i].t+=dt)>=effects[i].life)effects.splice(i,1)
 }
 const target=m=>m&&m.hp>0&&!m.pv&&!m.inv&&!m.ally&&!m.dum&&!m.gone&&!m.tgb;
 const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
 function cast(k,auto=false){
  const s=skills[k];
  if(!active()||!s||!run||lock||timers[k]||!ov.hidden||me.rsp>0||SKB0||SKF||window.PRO_ON)return false;
  let origin=me,list=[];
  if(k===3){
   if(me.hp>=me.mh){
    if(!auto)dn.push({x:me.x,y:me.y-52,v:'HP เต็มแล้ว',t:.65});
    return false
   }
  }else{
   if(k!==4){
    let nearest=reach;
    for(const m of mons){
     if(!target(m))continue;
     const d=distance(me,m);
     if(m.id===lockId&&d<=reach){origin=m;break}
     if(d<=nearest){origin=m;nearest=d}
    }
   }
   if(k===4||origin!==me){
    if(origin!==me)list.push(origin);
    if(s.r)for(const m of mons){
     if(list.length>=(k===5?5:12))break;
     if(m!==origin&&target(m)&&distance(origin,m)<=s.r)list.push(m)
    }
   }
   if(!list.length){
    if(!auto)dn.push({x:me.x,y:me.y-52,v:'ไม่มีเป้าหมายในระยะ',t:.65});
    return false
   }
  }
  timers[k]=s.cd;lock=.32;pose=k===2||k===3?2:1;poseT=k===2?.87:.46;
  if(origin!==me)me.face=Math.atan2(origin.y-me.y,origin.x-me.x);
  const effect={k,t:0,life:k===2?1.3:.82,x:origin.x,y:origin.y,marks:list.map(m=>[m.x,m.y])};
  effects.push(effect);chain.interrupt();flight.action(k);if(!auto)divine.dismiss();
  if(k===3){
   const h=Math.min(me.mh-me.hp,Math.round(me.mh*.2));
   me.hp+=h;
   dn.push({x:me.x,y:me.y-59,v:'+'+Math.round(h),t:1,d0:1,col:s.color})
  }else{
   const dmg=pd()*s.power;
   for(const m of list)if(target(m))addHit(m,dmg,0,k===2?2:1,'elios')
  }
  dn.push({x:effect.x,y:effect.y-69,v:s.name,t:.93,d0:.93,col:s.color});
  sfx(eliosAudio.skills[k]);return true
 }
 function auto(){
  if(lock||!active())return;
  for(const k of [3,2,5,4,1,0]){
   if((k===5?AUTO.sel[k]===0:!AUTO.sel[k])||k===3&&me.hp>me.mh*.72)continue;
   if(cast(k,true))break
  }
 }
 function description(){
  return '<div style="margin-top:8px;border-top:1px solid #987545;padding-top:6px"><b style="color:#ffdf8e">จุติเทพสงคราม · '+seals+'/'+limit+'</b><br>ใช้พิพากษาสวรรค์ 3 ครั้ง แล้วแตะ จุติ หรือกด R เพื่อแปลงร่าง 15 วิ โจมตีแรงขึ้น 30% เดินและโจมตีเร็วขึ้น 25% สกิลเทพไม่ใช้ MP<br>โจมตีปกติโดนต่อเนื่อง 5 ครั้งเพื่อออกท่าดาบผ่าพิภพ เว้นเกิน 1.65 วิจะเริ่มนับใหม่<br>ร่างเทพสิ้นสุดเมื่อล้ม หรือย้ายแผนที่</div>'+
   skills.map(s=>'<div><b style="color:'+s.color+'">'+s.name+'</b> · '+s.desc+(s.power?' '+Math.round(s.power*100)+'%':'')+' · '+s.cd+' วิ</div>').join('')
 }
 function mount(){
  const pad=$('sk');if(!pad)return;
  button=document.createElement('button');button.id='eliosRise';button.type='button';button.hidden=true;
  button.onclick=activate;pad.appendChild(button);
  $('c').addEventListener('pointerdown',()=>{if(focused)divine.dismiss()});
  const style=document.createElement('style');
  style.textContent=`
  @keyframes eliosOut{from{opacity:1}to{opacity:0}}
  #app.elios-focus #stage>:not(#c):not(#ov):not(#ovx):not(#rv),#app.elios-focus #hud,#app.elios-focus #review{animation:eliosOut .14s ease-out forwards!important;pointer-events:none!important}
  #app.elios-focus #sk button{pointer-events:none!important}

  #app #stage #sk #eliosRise{position:absolute;right:163px!important;bottom:194px!important;width:68px!important;height:36px!important;border-radius:14px!important;font:700 13px system-ui!important;color:#ffe5a3!important;line-height:1!important;background:linear-gradient(#3b3043,#101123)!important;border:1px solid #eac782!important;white-space:nowrap;display:grid;place-items:center;padding:0!important;opacity:1}
  #app #stage #sk #eliosRise[hidden]{display:none!important}
  #app #stage #sk #eliosRise[data-on="ready"]{background:linear-gradient(#fff9c2,#f7b649)!important;box-shadow:0 0 16px #ffab30!important;color:#342033!important;cursor:pointer}
  #app #stage #sk #eliosRise[data-on="live"]{color:#a6f7ff!important;border-color:#90ffff!important;background:linear-gradient(to right,#245068 var(--left),#10152a var(--left))!important}
  #app #stage #sk button.divine{border-color:#ffe18d!important;box-shadow:0 0 8px #efb13188!important;overflow:hidden;background:#15132e!important;padding:0!important}
  #app #stage #sk button.divine .heaven{position:absolute;inset:1px;background-size:400% 200%;border-radius:50%;display:grid;place-items:center;color:#ffda81;font:bold 12px system-ui}
  #app #stage #sk button.divine small{display:block!important;position:absolute!important;left:0!important;right:0!important;bottom:4px!important;width:100%;background:#090a1cbd;font-size:10px!important;line-height:14px!important;text-align:center;color:#fff4d2!important;z-index:4}
  #app #stage #sk button.divine.cooling small{transform:translateY(-50%)!important;top:50%!important;bottom:auto!important;padding:0!important;font-size:13px!important;line-height:20px!important;color:#fff!important}
  `;document.head.appendChild(style);
  addEventListener('keydown',e=>{
   if(e.repeat||e.ctrlKey||e.altKey||e.metaKey||e.target?.isContentEditable||/INPUT|TEXTAREA|SELECT/.test(e.target?.tagName)||!ov.hidden||!run)return;
   if(e.code==='KeyR'&&activate())e.preventDefault();
   else if(active()&&/^Digit[1-6]$/.test(e.code)){e.preventDefault();useSkill(+e.code.slice(-1)-1)}
  })
 }
 function hud(){
  const live=active();
  focus(live&&ov.hidden&&divine.blend()>.44);
  if(!button&&seals)mount();
  if(button){
   button.hidden=(!live&&!seals)||!eligible()||!ov.hidden;
   if(live)button.style.setProperty('--left',Math.ceil(time/duration*100)+'%');
   const label=live?'จุติ '+Math.ceil(time):seals===limit?'✦ จุติ':'✦ '+seals+'/3';
   if(button.textContent!==label){
    button.textContent=label;button.disabled=live||seals<limit;
    button.dataset.on=live?'live':seals===limit?'ready':'charge';
    button.title=live?'เทพสงคราม · เหลือ '+Math.ceil(time)+' วิ':seals===limit?'จุติเทพสงคราม (R)':'พิพากษาสวรรค์ '+seals+'/3'
   }
  }
  if(live){
   for(const [i,s] of skills.entries()){
    const b=$('s'+i),sec=Math.ceil(timers[i]);
    const token='rise'+sec+'-'+!!icons?.naturalWidth;
    if(b.dataset.h===token)continue;
    b.hidden=false;b.dataset.h=token;b.style.opacity=1;
    b.classList.remove('dry','cmb','lkd','rdy');b.classList.add('divine');
    b.classList.toggle('cooling',sec>0);b.style.setProperty('--cd',String(sec/s.cd));
    const img=icons?.naturalWidth?'background-image:url("'+icons.src+'");background-position:'+s.icon%4*100/3+'% '+Math.floor(s.icon/4)*100+'%':'';
    const face=document.createElement('span');face.className='heaven';face.style.cssText=img;
    if(!img)face.textContent=i+1;
    const label=document.createElement('small');label.textContent=sec?sec+' วิ':s.name;
    b.replaceChildren(face,label);b.title=(i+1)+' · '+s.name+' · '+s.desc;b.setAttribute('aria-label',b.title)
   }
   painted=true
  }else if(painted){
   for(let i=0;i<6;i++){
    const b=$('s'+i);b.classList.remove('divine','cooling');b.dataset.h='';b.style.removeProperty('--cd');b.replaceChildren()
   }
   painted=false
  }
  return live
 }
 function actor(x,y,frame,h,dir){
  const [sx,w,ox,oy]=[[0,720,.45,.47],[721,765,.50,.48],[1488,684,.56,.49]][frame];
  g.save();g.translate(x,y);g.scale(dir*h/724,h/724);
  g.drawImage(hero,sx,0,w,724,-w*ox,-724*oy,w,724);g.restore()
 }
 function body(x,y){
  if(!active()||(!flight.ready()&&!hero?.naturalWidth))return false;
  if(divine.hidden())return true;
  g.save();g.translate(x,y-11+flight.bob());
  const p=chain.pose();g.translate(p.dx,p.dy);
  if(!calm())g.globalAlpha*=.36+.64*flight.fade();
  if(flight.ready())flight.figure(55,false);
  else actor(0,0,poseT?pose:0,53,Math.cos(me.face)<0?-1:1);
  g.restore();return true
 }
 function wings(x,y){
  const t=duration-time,still=calm(),power=flight.boost();
  if(divine.hidden())return;
  const s=flight.span();
  if(!still)divine.wake(t);
  const p=chain.pose();
  g.save();g.translate(x+p.dx,y-12+flight.bob()+p.dy);
  if(!still)g.globalAlpha*=flight.fade()*flight.smooth(t/.24);
  glow(0,0,s*1.17,'255,177,56',.28+power*.07);
  g.save();g.globalAlpha*=.32;
  if(still)halo(s*.67,0,'#ffe598');else divine.seal(s*.89,t*.24);
  g.restore();
  flight.spread(s,false);
  if(!still)for(let i=0;i<9;i++){
   const p=(i/9+t*.51)%1;
   gem(Math.cos(i*2.4+t*.41)*s*.84+5*Math.sin(7*p),34-p*90,3.3*Math.sin(p*Math.PI),true)
  }
  g.restore()
 }
 // Fade only the foreground crowns intersecting the flying silhouette.
 // A spatial falloff avoids a one-frame jump when a wing crosses a branch.
 function treeAlpha(t,r,base){
  if(!active())return base;
  const p=chain.pose(),dx=Math.abs(t.x-me.x-p.dx),dy=me.y-14+flight.bob()+p.dy-t.y;
  const gap=Math.max(dx-(t.fw||r*1.24)-flight.span()*.78,dy-r*.81-36,-dy-Math.max(t.ht||0,2.28*r)-39);
  return Math.min(base,.065+.935*flight.smooth((gap+4)/29))
 }
 function draw(){
  flight.veil();
  chain.draw();
  for(const f of effects){
   const {x,y,k}=f,p=clamp(f.t/f.life),still=calm(),a=flight.smooth((1-p)*1.78),color=skills[k].color;
   g.save();g.translate(x,y-8);g.globalAlpha=a;
   if(still){halo(31,0,color);g.restore();continue}
   g.globalCompositeOperation='lighter';
   if(k===0){
    for(const i of [-1,1]){
     g.save();g.rotate(i*(.46+.51*flight.smooth(p*1.83)));g.scale(1,.48+.66*flight.smooth(p*3));glow(0,0,47,'110,183,255',.82);
     g.beginPath();g.moveTo(0,-94);g.quadraticCurveTo(-24,4,0,78);g.quadraticCurveTo(-8,4,0,-94);g.fillStyle=color;g.fill();g.restore()
    }
   }else if(k===1){
    const drop=1-flight.smooth(p*5);g.save();g.translate(79*drop,-115*drop);lance(.6,13,290,a,color,false);g.restore();glow(0,0,75,'255,185,39',.84);halo(18+55*p,p,color)
   }else if(k===2){
    const radius=48+96*flight.smooth(p*1.93);
    halo(radius,p*1.5,color);halo(radius*.71,-p*1.86,'#88eaff');
    for(let i=0;i<6;i++){g.save();g.rotate(i*Math.PI/3+p);g.translate(0,-radius*.66);lance(0,8,103,a,'#ffd471',false);g.restore()}
    glow(0,0,142,'255,193,68',.69);lance(0,16,245,a,'#fff',true)
   }else if(k===3){
    glow(0,0,72,'40,249,194',.39);
    for(let i=0;i<9;i++){const q=(p+i/9)%1,xx=Math.sin(i*2.4+q*1.39)*48,yy=28-q*107;g.globalAlpha=a*Math.sin(q*Math.PI);g.fillStyle=color;g.fillRect(xx-1.6,yy-6,3.2,12);g.fillRect(xx-6,yy-1.6,12,3.2)}
   }else if(k===4){
    glow(0,0,140,'255,95,14',.84);
    for(let i=0;i<16;i++){g.rotate(Math.PI/8);g.beginPath();g.arc(0,0,48+95*(1-(1-p)**2),p*1.36,p*1.36+.31);g.strokeStyle=i%2?'#ff793a':'#ffd477';g.lineWidth=10*(1-p);g.stroke()}
    halo(35+88*p,p,color)
   }else{
    for(const [px,py] of f.marks){
     const dx=px-x,dy=py-y;
     glow(dx,dy,54,'111,115,255',.84);
     g.beginPath();g.moveTo(dx,dy);
     for(let i=1;i<=14;i++)g.lineTo(dx+Math.sin(i*1.5+p*9)*17+Math.sin(i*3.77-p*18)*6,dy-i*16);
     g.strokeStyle='#586dff';g.lineWidth=7;g.stroke();g.strokeStyle='#f7f6ff';g.lineWidth=2;g.stroke()
    }
   }
   g.restore()
  }
 }
 return {active,chain,quiet:calm,treeAlpha,activate,factor,gain,tick,reset,hud,cast,auto,body,wings,draw,description,ground:divine.ground,cinema:divine.cinema,tempo:divine.tempo,zoom:divine.zoom,focusing:divine.focusing,hidden:divine.hidden}
})();
