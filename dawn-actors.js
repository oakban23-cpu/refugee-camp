// Local units are thousandths of actor height (hero) or span (titan).
// Each segment rotates about its parent socket; simulation time belongs to P.
const actors=(()=>{
 const loaded=new Set();
 for(const key of ['titan','flight','knight','armor','faces','wrath','wrath-wings']){
  const im=art[key]=new Image();
  im.onload=()=>loaded.add(key);
  im.src='/dawn-'+key+'.webp'
 }
 const on=key=>loaded.has(key);
 const limit=(v,l,h)=>min(h,max(l,v)),pulse=(s,a,b,c,d)=>ease(a,b,s)*(1-ease(c,d,s));
 const springs=new Map();
 let time=0,dt=0,wingTime=0,demonTime=0,heading=1,hitAt=-5,heavyAt=-5,hitSide=1,lastBeat=-1;
 // Analytic damped spring step. No frame-count based smoothing on slower devices.
 function follow(id,to,freq=14,damping=.82){
  if(calm())return to;
  if(!springs.has(id))springs.set(id,{v:0,y:to});
  const m=springs.get(id),y=m.y-to,c=freq*damping,w=freq*Math.sqrt(1-damping*damping);
  const sn=sin(w*dt)/w,cs=cos(w*dt),decay=Math.exp(-c*dt);
  m.y=to+decay*(y*cs+(m.v+c*y)*sn);
  m.v=decay*(m.v*cs-(freq*freq*y+c*m.v)*sn);
  return m.y
 }
 function hit(big){
  if(P.t-hitAt>.16||big&&P.t-hitAt>.095){hitAt=P.t;hitSide*=-1}
  if(big&&P.t-heavyAt>.23)heavyAt=P.t
 }
 function step(t){
  const m=pose,still=calm(),s=t-castAt;
  dt=limit(t-time,0,.05);time=t;
  const fight=m.beat===7,stun=P.stun>0;
  if(m.beat!==lastBeat){lastBeat=m.beat;heading=1}
  if(fight&&abs(m.startX-m.bx)>m.ah*.41&&m.jump<.04)heading=m.startX>m.bx?-1:1;
  m.dir=heading;
  const speed=fight?hypot(P.mvx,P.mvy):0;
  if(!still){
   wingTime+=dt*(3.28+1.47*speed+2.2*P.cast+1.8*m.jump);
   demonTime+=dt*(stun?.42:1.72+m.power*.58);
  }
  const swing=m.beat===3?m.u-2.06:fight&&skill===0?s-1.48:20;
  const impact=still?0:max(pulse(swing,-.03,.08,.12,.45),pulse(t-heavyAt,0,.065,.095,.42));
  m.recoil=impact;
  m.flinch=still?0:pulse(t-hitAt,0,.039,.062,.22);
  const active=fight?pulse(t-atk,0,.46,.56,1.2):m.power;
  m.charge=follow('charge',stun?0:active,16);
  m.shout=follow('roar',stun?0:max(fight?P.roar:0,m.beat===1?pulse(m.u,.75,1.08,2.44,2.9):0,
   m.beat===2||m.beat===4?pulse(m.u,.04,.25,1.57,2.3):0,fight?pulse(t-atk,.32,.53,.82,1.28):0,impact),23);
  const hover=still?0:sin(demonTime-.73)*10;
  m.bx+=m.bw*.012*hitSide*m.flinch;
  m.by+=m.bw*(hover+9*m.charge-16*impact+15*(stun?1:0))*.001;
  m.gaze=follow('gaze',limit((m.ax-m.bx)/m.bw,-.81,.81),8);
  m.turn=follow('turn',m.dir,17);
  m.glide=follow('glide',speed,11);
  m.bank=follow('bank',fight?P.mvx:0,10);
  m.guard=follow('guard',cl(m.shield),17);
  m.cut=swing;
  m.bob=still?0:sin(wingTime-1.46)*.033+sin(t*1.69)*.009;
  if(!still&&on('knight')&&on('armor')&&on('faces')){
   const windup=pulse(swing,-.68,-.45,-.34,-.12);
   m.ax-=heading*m.ah*.18*windup;
   m.ay+=m.ah*(.063*windup+.052*m.guard);
  }
 }
 function part(key,sx,sy,w,h,px,py,scale){
  x.drawImage(art[key],sx,sy,w,h,(sx-px)*scale,(sy-py)*scale,w*scale,h*scale)
 }
 // A complete wing has a shoulder and a wrist. The primaries follow the wrist
 // after the power stroke and tuck on the recovery. The extra pairs lag the first.
 function wings(gold,span,offset=0,fan=0,openness=1){
  const m=pose,t=gold?wingTime:demonTime;
  if(openness<.001)return;
  for(const side of [-1,1]){
   const q=t+offset+.064*side;
   const drive=sin(q)+.14*sin(2*q-.7);
   const bank=gold?side*m.bank*.124:side*m.gaze*.092;
   const down=gold?.335*drive:.159*drive;
   const pitch=gold?-.11+fan+bank+down-.28*m.jump+.13*m.guard:
    -.265+fan+down+bank+.16*m.charge-.17*m.recoil-.79*(m.fold||0);
   const curl=(gold?.33:.19)*sin(q-.98)-(gold?.18:.08)+
    (gold?-.42*m.jump+.21*m.guard:-.16*m.charge);
   x.save();x.scale(-side,1);
   x.translate(gold?-64:-135,0);x.rotate(pitch);
   const spread=openness*(gold?1-.34*m.jump:1-.062*m.charge);
   x.scale(span*spread/1000,span*openness/1000);
   x.save();x.translate(gold?-403:-366,gold?-262:-276);x.rotate(curl);
   if(gold)part('flight',5,632,616,612,556,868,1.06);
   else if(wrath.phase()&&on('wrath-wings'))part('wrath-wings',0,0,625,623,556,196,1.07);
   else part('flight',5,40,615,570,547,217,1.07);
   x.restore();
   if(gold)part('flight',659,688,585,542,1150,1050,1);
   else if(wrath.phase()&&on('wrath-wings'))part('wrath-wings',630,0,624,623,1145,449,1);
   else part('flight',655,43,586,568,1145,449,1);
   x.restore()
  }
 }
 function titan(){
  const m=pose;
  const blue=wrath.phase(),changed=blue&&on('wrath'),body=changed?'wrath':'titan';
  if(!on(body)||!on('flight'))return false;
  const glow=blue?'#12bfff':'#ff2709',core=blue?'#89faff':'#ff701f';
  const {ct:t,gaze:g,charge:c,shout,recoil:r,flinch:j}=m;
  const breath=sin(t*2.12)+.23*sin(t*4.24-.8);
  const bound=follow('bound',P.stun>0?1:0,16);
  const yaw=follow('body',g*.095-.093*r*hitSide+.026*hitSide*j,13);
  x.save();x.translate(m.bx,m.by);x.scale(m.bw/1000,m.bw/1000);
  light(0,-94,blue?717:605,glow,.31+.09*breath);
  x.save();x.rotate(yaw);x.translate(0,-66);
  if(blue){
   const fan=wrath.spread();
   x.save();x.translate(0,81);wings(false,780,-1.21,-.68,fan);x.restore();
   wings(false,879+175*fan+.1*fan*breath,0,.236,cl(.16+fan))
  }else wings(false,875,0,0,1-.48*(m.fold||0));
  x.restore();
  x.rotate(yaw);
  x.save();x.scale(1+.012*breath+.034*c,1+.021*breath+.034*r);
  part(body,23,0,583,647,315,changed?205:213,blue?.99:.89);x.restore();
  // The neck counter-rotates relative to the chest, keeping the eyes on target.
  x.save();x.translate(36*g,-183-5*breath-19*shout+17*bound-10*r);
  x.rotate(.195*g-yaw*.75+.032*sin(t*1.71)+.075*j*hitSide);
  const size=(blue?.772:.686)+.041*shout;
  const mouth=cl((shout-.11)*1.3);
  if(mouth<.99)part(body,0,651,626,588,314,changed?889:902,size);
  if(mouth>.01){
   x.save();x.globalAlpha*=mouth;part(body,628,651,626,588,941,changed?889:902,size);x.restore();
   light(0,66,69,glow,mouth*.78)
  }
  for(const side of [-1,1])star(side*(changed?35:24)+2*g,-2,23,glow,.46+.29*c+.16*sin(t*3.21));
  x.restore();
  for(const side of [-1,1]){
   const phase=t*1.87+side*.95;
   const reach=side*g;
   const claw=follow('claw'+side,c*(1+reach*.39)-.44*r-.42*bound,14);
   const size=.573+.093*claw+.021*sin(phase);
   x.save();x.translate(side*(186+breath*4),-59-6*breath+9*sin(phase)+17*bound);
   x.scale(-side,1);
   x.rotate(-.046+.082*cos(phase)-claw*.335+.184*r+.08*j*hitSide*side-.14*bound);
   part(body,632,0,622,649,1116,201,size);
   const palmX=-234*size,palmY=205*size;
   light(palmX,palmY,145,glow,.13+cl(c)*.43);
   if(c>.08){
    const radius=64*cl(c);
    star(palmX,palmY,radius,glow,c*.86);
    circle(palmX,palmY,radius*.91,core,1.9,c*.81,t*4,t*4+4.3)
   }
   x.restore()
  }
  seal(0,0,93+31*c,t*.73,core,.29+.57*c);
  star(0,0,76+39*c,glow,.32+.51*c+.13*breath);
  if(P.dhurt>0)light(0,0,430,'#ff8444',P.dhurt*.4);
  if(bound>.03)seal(0,0,366,-t*.58,'#baa0ff',.76*bound);
  x.restore();return true
 }
 // Chain of cloth panels. Each panel trails its parent and conserves its length.
 /* elios joints */
 function knight(h){
  const m=pose;
  if(!on('knight')||!on('armor')||!on('flight')||!on('faces'))return false;
  const {ct:t,ax,ah,jump,flare,guard,glide,cut,beat,u}=m;
  const age=beat===7?P.t-castAt:99,v=vfx.age(7);
  const pray=beat===8?0:beat===3||beat===5?1-ease(1.25,1.84,u):beat===6?1:v<3.68?pulse(v,0,.31,3.22,3.68):0;
  const turn=1-ease(0,.54,abs(m.turn));
  const front=max(pray,turn)>.46;
  const dir=m.turn<0?-1:1;
  const cast=age<2.1?pulse(age,0,.21,.57,1.08):0;
  const release=pulse(cut,-.22,-.06,.05,.49);
  const preparation=pulse(cut,-.76,-.41,-.245,-.025);
  const lift=follow('raise',max(cast,guard),21);
  const wing=sin(wingTime),sway=sin(wingTime-1.26),inhale=sin(t*2.4);
  const lean=follow('lean',.052*wing+.25*m.bank*dir-.18*guard+.53*jump-.148*preparation+.11*release,16);
  const thrust=m.thrust||0;
  const torso=lerp((lean+.4*m.angle)*(1-pray),(m.heading||0)+PI/2,thrust);
  x.save();x.translate(ax,h);x.scale(dir*ah/1000,ah/1000);x.rotate(torso);
  const shoulder=-231+8*sway-6*inhale-13*lift;
  light(0,-94,740,'#ffc861',.23+.22*flare);
  x.save();x.translate(-9,shoulder+28);x.rotate(-torso*.42);
  const six=m.clash??pulse(v,.31,.86,3.17,3.6);
  if(six>.001){
   x.save();x.globalAlpha*=six;
   wings(true,1210,-.61,.65,six);
   x.translate(0,102);wings(true,930,.52,-1.025,six);x.restore()
  }
  wings(true,(1100+76*lift)*(1+.16*six)*min(1.21,P.wingX),0,-.43*six);
  x.restore();
  mantle(front,t,glide,lean);
  // Recover the knees out of phase with the shoulders on lift and braking.
  const trailing=follow('backLeg',.19+.145*sin(wingTime-1.6)+.41*glide+.45*jump-.18*pray,9);
  x.save();x.translate(46,6);
  x.rotate(-.12+.18*sin(wingTime-2.33)-.34*jump+.2*guard);
  if(front){x.scale(-1,1);part('armor',100,0,247,724,230,65,.68)}
  else part('armor',432,29,441,525,598,90,.731);
  x.restore();
  x.save();x.translate(-46,12);x.rotate(trailing);part('armor',99,0,251,724,230,65,.739);x.restore();
  const grip=-118-13*inhale-20*flare;
  const join=cl(pray);
  const reach=cl(lift+jump);
  const palmX=follow('palmX',lerp(lerp(158+16*wing,302,reach),20,join),26);
  const palmY=follow('palmY',lerp(lerp(9+22*sway,-349,reach),grip+56,join),26);
  if(!front)arm(1,68,shoulder,palmX,palmY,true,null,lift);
  const tilt=follow('head',-.074-.052*inhale-.31*torso+.15*guard+.09*glide-.15*release,12);
  const neck=shoulder-63;
  x.save();x.translate(front?0:-12,neck);x.rotate(tilt*(front?.5:1));
  const shout=release>.2||cast>.77||thrust>.48;
  const eyesClosed=front&&(beat===6||beat===3&&u<.89||v<.81);
  const key=front?eyesClosed?'knight':'faces':shout?'knight':'faces';
  const k=key==='faces'?760/1254:1;
  if(front)part(key,664*k,25*k,563*k,411*k,969*k,376*k,.431/k);
  else part(key,0,23*k,570*k,415*k,405*k,366*k,.449/k);
  x.restore();
  x.save();x.translate(0,neck-182+6*sin(t*2.6));x.rotate(tilt*.62);x.scale(1,.21);
  circle(0,0,133,'#ffcc43',18,.9);circle(0,0,141,'#fffef8',7);
  x.restore();
  star(cos(t*1.51)*131,neck-182+sin(t*1.51)*27,39,'#ffdf74',.87);
  x.save();x.translate(0,shoulder+83);x.rotate(.025*sway);
  if(front)part('knight',665,463,558,761,942,779,.525);
  else part('knight',72,463,525,758,354,777,.529);
  x.restore();
  if(front)arm(1,85,shoulder,palmX,palmY,join<.4,null,0);
  // Blend targets before solving the joints so the blade stays in the fist
  // through the turn from gathering light to the overhead strike.
  const sweep=ease(-.13,.155,cut)*(1-ease(.155,.67,cut));
  const ready=pulse(cut,-.5,-.22,-.14,.035);
  const reachX=-132+22*sway+183*lift+85*guard;
  const reachY=18+12*wing-173*lift-73*guard;
  const swing=cl(ready+release+sweep);
  const aim=lerp(2.32-.07*wing-1.42*lift,.38,cl(guard));
  const blade=lerp(lerp(-.55,.85,release),2.42,sweep);
  const dx=follow('gripX',lerp(lerp(reachX,-82+243*release+149*sweep,swing),38,join),24);
  const dy=follow('gripY',lerp(lerp(reachY,-358+279*sweep,swing),grip,join),25);
  const arc=follow('arc',lerp(lerp(aim,blade,swing),.32+.025*sin(t*3.8),join),26);
  // Rotate the torso into the flight path. Extend the sword arm first.
  arm(-1,-77-8*join,shoulder,lerp(dx,-72,thrust),lerp(dy,-533,thrust),
   false,lerp(arc,0,thrust),cl(lift+release+flare+.09+.13*join))
  x.restore();return true
 }
 return {step,hit,titan,knight}
})();
