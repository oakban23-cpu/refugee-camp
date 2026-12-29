// One playable beam struggle. The normal fight clock, queued hits and cooldowns
// stay frozen until the result clears. No independent timers or DOM listeners.
const clash=(()=>{
 const READY=1.52,WINDOW=5,GOAL=14,IMPACT=.45,RETURN=2.03;
 let state='waiting',elapsed=0,resolved=0,taps=0,lastTap=-1,pressure=.45,shown=.45;
 const active=()=>state!=='waiting'&&state!=='done';
 const sound=(key,v=1,rate=1)=>combat.clash(key,v,rate);
 function decide(win){
  state=win?'won':'lost';resolved=elapsed;
  sound(win?'lance':'snarl',.73,1.58)
 }
 function press(){
  if(state!=='push'||elapsed-lastTap<.078)return;
  lastTap=elapsed;taps++;
  pressure=cl(pressure+.046);
  if(taps===GOAL)decide(true);
  else sound('steel',.11,2.35+taps*.052)
 }
 function key(e){
  if(!active())return false;
  if(e.key===' '||e.key==='Enter'){
   e.preventDefault();if(!e.repeat)press()
  }
  return true
 }
 function frame(dt){
  if(!enabled||state==='done')return false;
  if(state==='waiting'){
   if(P.ph!=='fight'||P.dlg||P.ft<12||P.ft>=50||P.stun>0)return false;
   if(P.ft<17&&(P.t-castAt<3.6||P.t-atk<1.38))return false;
   JOY.id=-1;JOY.dx=JOY.dy=0;P.mvx=P.mvy=0;
   state='charge';sound('void',.75);sound('roar',.44,1.34)
  }
  if(document.hidden)return true;
  mixSound(dt);
  const prev=elapsed;
  elapsed+=dt;
  const crossing=t=>prev<t&&elapsed>=t;
  if(crossing(.65))sound('wing',.8);
  if(crossing(1.11))sound('thunder',.55,1.23);
  if(crossing(READY))state='push';
  if(state==='push'){
   if(crossing(READY)||crossing(READY+2.5))sound('ascend',.50,1.25);
   if(crossing(READY+1.15)||crossing(READY+3.55))sound('snarl',.29,.88);
   pressure=max(.12,pressure-dt*.073);
   if(elapsed>=READY+WINDOW)decide(false)
  }
  shown+=(pressure-shown)*(1-Math.exp(-dt*16));
  if(resolved){
   const win=state==='won';
   if(crossing(resolved+IMPACT)){
    sound(win?'rift':'blast',1);if(win)sound('glass',.63,1.18)
   }
   if(elapsed-resolved>=RETURN){
    state='done';P.aT=max(P.aT,1.6);
    if(win){hit(12000000,1);P.stun=3}
    else {P.shield=1;P.shake=.42;P.hy=min(H*.68,P.hy+S*60)}
    return false
   }
  }
  paint();return true
 }
 // Beam coordinates run from the caster to the moving collision point.
 function stream(ax,ay,bx,by,r,t,gold){
  const d=hypot(bx-ax,by-ay);if(d<1||r<.1)return;
  const edge=gold?'#fa600a':'#9800ff',mid=gold?'#ffbb24':'#f11865',hot=gold?'#ffffc8':'#ff9cd7';
  x.save();x.translate(ax,ay);x.rotate(Math.atan2(by-ay,bx-ax));
  const band=x.createLinearGradient(0,-3*r,0,3*r);
  for(const [q,c] of [[0,edge+'00'],[.22,edge+'6f'],[.37,mid],[.45,hot],[.5,'#ffffff'],[.55,hot],[.63,mid],[.78,edge+'6f'],[1,edge+'00']])band.addColorStop(q,c);
  x.fillStyle=band;x.fillRect(0,-3*r,d,6*r);
  x.globalCompositeOperation='lighter';
  for(let side of [-1,1]){
   for(let j=0;j<3;j++){
    x.beginPath();x.moveTo(0,0);
    for(let i=1;i<=40;i++){
     const k=i/40;
     const wave=.65*sin(k*17-t*12+j*3)+.27*sin(k*45-t*20);
     const jag=j===2?.56*sin(i*357+Math.floor(t*18)*9+side):0;
     x.lineTo(k*d,sin(PI*k)**.6*r*side*(1.08+.42*j+wave+jag))
    }
    stroke(j===1?hot:mid,r*(j===2?.065:.093),j===1?.98:.8)
   }
   for(let i=0;i<11;i++){
    const p=(i*.618+t*(.92+i%3*.44))%1,a=p*d,y=side*r*(1.28+(i%4)*.66)*sin(PI*p);
    x.beginPath();x.moveTo(a,y);x.lineTo(a+min(d-a,r*(1+i%3)),y*.91);stroke(i%2?mid:hot,max(.8,r*.054),sin(p*PI))
   }
  }
  for(let i=0;i<4;i++){
   const f=(i*.25+t*.83)%1;
   x.save();x.translate(d*f,0);x.scale(.26,1);circle(0,0,r*(1.28+f*.92),hot,2.7,sin(f*PI)*.68);x.restore()
  }
  x.restore()
 }
 function fracture(px,py,size,t,glow){
  x.save();x.translate(px,py);
  for(let j=0;j<11;j++){
   x.rotate(TAU/11);
   let y=0;
   const d=size*(.46+.47*sin(12.8*j)**2);
   x.beginPath();x.moveTo(0,0);
   for(let i=1;i<=11;i++){
    const sx=i*d/11;y+=sin(i*35.67+j*91)*size*.066;
    x.lineTo(sx,y);
    if(i===4||i===7){x.lineTo(sx+d*.09,y+d*.051);x.lineTo(sx+d*.16,y+d*.15);x.moveTo(sx,y)}
   }
   stroke('#24072c',4,glow*.63);
   stroke(j%2?'#fff2bd':'#f2bfff',1.3,glow*(.65+.28*sin(t*8+j)))
  }
  x.restore()
 }
 function debris(px,py,u,t,win){
  if(t<=0||t>1.35)return;
  if(calm())return;
  sparks(px,py,u*.55,t*.91,win?'#ffab34':'#ee4aff');
  x.save();x.globalAlpha=1-ease(.38,1.32,t);
  for(let i=0;i<34;i++){
   const a=i*2.4,v=u*(.1+.47*(i*19%37)/37),q=v*(1-Math.exp(-t*4));
   x.save();x.translate(px+cos(a)*q,py+sin(a)*q+u*.32*t*t);
   x.rotate(a+t*(i%2?5:-7));const r=u*(.004+.021*(i%7)/7);
   x.beginPath();x.moveTo(-r,0);x.lineTo(-.5*r,-.64*r);x.lineTo(1.44*r,-.5*r);x.lineTo(.6*r,1.4*r);x.closePath();
   x.fillStyle=win?'#290e30':'#e4d3ad';x.fill();stroke(win?'#ff6420':'#ffed9e',1.5,.95);
   x.beginPath();x.moveTo(-r,0);x.lineTo(.3*r,.52*r);x.lineTo(1.44*r,-.5*r);stroke(win?'#bd4377':'#fffbd6',1,.93);
   x.restore()
  }x.restore()
 }
 function paint(){
  const u=min(H,W*1.54),wide=ease(.68,1.55,W/H),still=calm(),win=state==='won';
  const q=resolved?elapsed-resolved:-1,burst=q-IMPACT;
  const t=still?0:P.t+elapsed,charge=ease(.02,1.1,elapsed),end=ease(1.4,RETURN,q);
  const kick=still?0:ease(0,.125,burst)*(1-ease(.125,1.22,burst));
  const tap=still?0:1-ease(0,.23,elapsed-lastTap);
  const open=still?1:ease(0,.65,elapsed)*(1-end);
  const ah=lerp(min(u*.21,W*.29),u*lerp(.202,.348,wide),open);
  const bw=lerp(min(W*.88,H*.74),min(W*1.04,H*.88),open);
  const ax=lerp(HX(),W*lerp(.34,.176,wide),open)-(!win?kick*u*.077:0);
  const ay=lerp(HY(),H*lerp(.686,.552,wide),open)+(!win?kick*u*.086:0);
  const bx=lerp(DX(),W*lerp(.64,.793,wide),open)+(win?kick*u*.079:0);
  const by=lerp(DY(),H*lerp(.253,.36,wide),open)-(win?kick*u*.042:0);
  pose={beat:8,u:elapsed,ct:t,unit:u,ax,ay,ah,bx,by,bw,angle:0,jump:0,flare:0,power:charge*(1-end),
   frame:1,face:1,startX:ax,startY:ay,shield:.83*charge*(1-end),close:.54*open,clash:charge*(1-end),strike:-1};
  actors.step(P.t+elapsed);pose.shout=pose.clash;pose.recoil=win?kick:0;
  const x1=pose.ax+ah*lerp(.39,.41,wide),y1=pose.ay+pose.bob*ah-ah*lerp(.42,.31,wide);
  const x2=pose.bx,y2=pose.by;
  const p=lerp(shown,win?1:0,ease(.055,IMPACT,q));
  const px=lerp(x1,x2,p),py=lerp(y1,y2,p),sx=win?x2:x1,sy=win?y2:y1;
  const shake=still||!CFGV.shk?0:(tap*1.6+kick*6)*u/720;
  x.save();x.translate(sin(t*166)*shake,cos(t*112)*shake);
  world.paint();
  const wash=x.createLinearGradient(0,H,W,0);wash.addColorStop(0,'#28113177');wash.addColorStop(.51,'#10072199');wash.addColorStop(1,'#41002166');
  x.fillStyle=wash;x.fillRect(-10,-10,W+20,H+20);
  seal(x2,y2,bw*.39,-t*.1,'#ff4584',.66);
  boss(t);
  if(!actors.knight(ay+ah*pose.bob)){
   const [a,b,w,h,c,d]=frames[1];x.save();x.translate(ax,ay);
   wings(true,ah*1.22,.16*sin(t*4),1,0);x.drawImage(art.hero,a,b,w,h,-c*w*ah/h,-d*ah,w*ah/h,ah);x.restore()
  }
  const lock=ease(.71,1.14,elapsed),fade=1-ease(.03,.41,burst),r=u*(.019+.005*tap+.002*sin(t*31)+.012*ease(0,.45,q))*fade;
  const power=charge*fade;
  for(const [a,b,c] of [[x1,y1,'#ffab24'],[x2,y2,'#fc1176']]){
   seal(a,b,u*.078,t*(a===x1?1:-1),c,power*.67);
   star(a,b,u*.067,c,power*.75)
  }
  if(lock>0&&fade>.001){
   const meet=ease(.94,1.14,elapsed);
   fracture(px,py,u*(.33+.35*taps/GOAL+.48*kick),t,meet*fade*(.45+tap*.43));
   stream(x1,y1,lerp(x1,px,lock),lerp(y1,py,lock),r*(.76+p*.65),t,true);
   stream(x2,y2,lerp(x2,px,lock),lerp(y2,py,lock),r*(1.37-p*.65),t,false);
   const radius=u*(.079+.021*tap+.012*sin(t*14)+.043*ease(.03,.4,q))*meet;
   x.save();x.translate(px,py);x.rotate(t*1.44);x.globalCompositeOperation='lighter';x.globalAlpha=.9*fade;
   if(art.vfx?.naturalWidth&&radius>0)x.drawImage(art.vfx,628,561,626,636,-radius*1.38,-radius*1.38,radius*2.76,radius*2.76);
   x.restore();star(px,py,radius*1.34,'#ffac4c',meet*fade);light(px,py,radius*.63,'#fff0bd',meet*fade);
   if(!still&&meet>0)for(let i=0;i<2;i++)sparks(px,py,u*.252,(t*1.16+i/2)%1,i%2?'#ff4678':'#ffd261');
   // A dark centre keeps the leading edge visible under additive lightning.
   if(radius>1&&burst<0){
    x.save();x.translate(px,py);x.rotate(Math.atan2(y2-y1,x2-x1));
    x.globalAlpha=meet*(1-ease(.12,IMPACT,q));
    const rr=radius*.65;
    const g=x.createRadialGradient(0,0,0,0,0,rr);
    g.addColorStop(0,'#0d031c');g.addColorStop(.71,'#280829');g.addColorStop(1,'#a22c46');
    x.fillStyle=g;x.beginPath();x.arc(0,0,rr,0,TAU);x.fill();
    for(const sign of [-1,1]){
     const ang=sign===1?0:PI,color=sign===1?'#ff4a9d':'#ffbe2f';
     circle(0,0,rr,color,rr*.23,1,ang-PI/2,ang+PI/2);
     circle(0,0,rr*.9,'#fffbbd',1.4,.95,ang-1.52,ang+1.52);
     x.rotate(t*.87);
     circle(0,0,rr*1.29,color,rr*.079,.8,ang-.97,ang+.97);x.rotate(-t*.87)
    }
    star(0,0,rr*(.37+tap*.49),'#ffd679',.93);
    x.restore()
   }
  }
  if(burst>0){
   fracture(sx,sy,u*.84,t,1-ease(.19,.97,burst));
   light(sx,sy,u*.77,win?'#ff9c19':'#f226b7',(still?.29:1)*(1-ease(0,.76,burst)));
   debris(sx,sy,u,burst,win)
  }
  x.restore();
  hud(tap,win);skip()
 }
 function hud(tap,win){
  const cx=W/2,k=min(1.15,W/405,H/560),y=H-82*k,half=165*k;
  const tint=x.createLinearGradient(0,H-205*k,0,H);
  tint.addColorStop(0,'#06051400');tint.addColorStop(.65,'#070519ee');tint.addColorStop(1,'#050411');
  x.fillStyle=tint;x.fillRect(0,H-205*k,W,205*k);
  if(resolved){
   const c=win?'#ffe89e':'#f3baff';
   text(win?'ทำลายเกราะนิฮิลอธ':'พลังถูกผลักกลับ',cx,y,28*k,c,900);
   text(win?'นิฮิลอธชะงัก 3 วินาที':'ตั้งหลักแล้วสู้ต่อ',cx,y+39*k,17*k,'#fff6e6');return
  }
  const push=state==='push',remain=cl(1-(elapsed-READY)/WINDOW);
  const bar=(x1,x2,h,color)=>{
   x.beginPath();x.moveTo(x1,y);x.lineTo(x1+h,y-h);x.lineTo(x2-h,y-h);x.lineTo(x2,y);
   x.lineTo(x2-h,y+h);x.lineTo(x1+h,y+h);x.closePath();x.fillStyle=color;x.fill()
  };
  const left=cx-half,right=cx+half;
  bar(left-3,right+3,10*k,'#160e23');stroke('#ffdc8d',1.5,.86);
  const g=x.createLinearGradient(left,0,right,0);g.addColorStop(0,'#ff7716');g.addColorStop(1,'#fff6a0');
  for(let i=0;i<GOAL;i++){
   const a=left+half*2*i/GOAL;
   bar(a+1,a+half*2/GOAL-1,6*k,i<taps?g:'#794168')
  }
  const v=left+2*half*(taps/GOAL);star(v,y,24*k,'#ffbd4a',.74+tap*.26);
  text(push?'แตะรัว ๆ เพื่อดันพลัง':'เตรียมปะทะ',cx,y-40*k,(26+tap)*k,'#ffe5a0',900);
  text(push?taps+' / '+GOAL+'   ✦   '+(remain*WINDOW).toFixed(1)+' วินาที':'แตะหน้าจอหรือกด Space',cx,y+36*k,17*k,'#fff1d6');
  if(push){
   x.fillStyle='#593357';x.fillRect(left,y+16*k,half*2,2*k);
   x.fillStyle=remain<.3?'#ff695f':'#ffe5ae';x.fillRect(left,y+16*k,half*2*remain,2*k)
  }
 }
 return {frame,press,key,active,fracture}
})();
