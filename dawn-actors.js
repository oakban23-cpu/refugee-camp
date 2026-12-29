// Local units are thousandths of actor height (hero) or span (titan).
// Each segment rotates about its parent socket; simulation time belongs to P.
const actors=(()=>{
 const loaded=new Set();
 for(const key of ['titan','flight','knight','armor','faces']){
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
    -.265+down+bank+.16*m.charge-.17*m.recoil;
   const curl=(gold?.33:.19)*sin(q-.98)-(gold?.18:.08)+
    (gold?-.42*m.jump+.21*m.guard:-.16*m.charge);
   x.save();x.scale(-side,1);
   x.translate(gold?-64:-135,0);x.rotate(pitch);
   const spread=openness*(gold?1-.34*m.jump:1-.062*m.charge);
   x.scale(span*spread/1000,span*openness/1000);
   x.save();x.translate(gold?-403:-366,gold?-262:-276);x.rotate(curl);
   if(gold)part('flight',5,632,616,612,556,868,1.06);
   else part('flight',5,40,615,570,547,217,1.07);
   x.restore();
   if(gold)part('flight',659,688,585,542,1150,1050,1);
   else part('flight',655,43,586,568,1145,449,1);
   x.restore()
  }
 }
 function titan(){
  const m=pose;
  if(!on('titan')||!on('flight'))return false;
  const {ct:t,gaze:g,charge:c,shout,recoil:r,flinch:j}=m;
  const breath=sin(t*2.12)+.23*sin(t*4.24-.8);
  const bound=follow('bound',P.stun>0?1:0,16);
  const yaw=follow('body',g*.095-.093*r*hitSide+.026*hitSide*j,13);
  x.save();x.translate(m.bx,m.by);x.scale(m.bw/1000,m.bw/1000);
  light(0,-94,605,'#ff2709',.31+.09*breath);
  x.save();x.rotate(yaw);x.translate(0,-66);wings(false,875);x.restore();
  x.rotate(yaw);
  x.save();x.scale(1+.012*breath+.034*c,1+.021*breath+.034*r);
  part('titan',24,0,582,647,318,213,.89);x.restore();
  // The neck counter-rotates relative to the chest, keeping the eyes on target.
  x.save();x.translate(36*g,-183-5*breath-19*shout+17*bound-10*r);
  x.rotate(.195*g-yaw*.75+.032*sin(t*1.71)+.075*j*hitSide);
  const size=.686+.041*shout;
  const mouth=cl((shout-.11)*1.3);
  if(mouth<.99)part('titan',0,670,626,542,314,902,size);
  if(mouth>.01){
   x.save();x.globalAlpha*=mouth;part('titan',628,670,626,542,941,902,size);x.restore();
   light(0,66,69,'#ff4110',mouth*.78)
  }
  for(const side of [-1,1])star(side*24+2*g,-2,23,'#ff4010',.46+.29*c+.16*sin(t*3.21));
  x.restore();
  for(const side of [-1,1]){
   const phase=t*1.87+side*.95;
   const reach=side*g;
   const claw=follow('claw'+side,c*(1+reach*.39)-.44*r-.42*bound,14);
   const size=.573+.093*claw+.021*sin(phase);
   x.save();x.translate(side*(186+breath*4),-59-6*breath+9*sin(phase)+17*bound);
   x.scale(-side,1);
   x.rotate(-.046+.082*cos(phase)-claw*.335+.184*r+.08*j*hitSide*side-.14*bound);
   part('titan',632,0,622,649,1116,201,size);
   const palmX=-234*size,palmY=205*size;
   light(palmX,palmY,145,'#f72503',.13+cl(c)*.43);
   if(c>.08){
    const radius=64*cl(c);
    star(palmX,palmY,radius,'#ff3511',c*.86);
    circle(palmX,palmY,radius*.91,'#ff9868',1.9,c*.81,t*4,t*4+4.3)
   }
   x.restore()
  }
  seal(0,0,93+31*c,t*.73,'#ff701f',.29+.57*c);
  star(0,0,76+39*c,'#ff460b',.32+.51*c+.13*breath);
  if(P.dhurt>0)light(0,0,430,'#ff8444',P.dhurt*.4);
  if(bound>.03)seal(0,0,366,-t*.58,'#baa0ff',.76*bound);
  x.restore();return true
 }
 // Chain of cloth panels. Each panel trails its parent and conserves its length.
 function mantle(front,t,speed,lean){
  const count=12,rows=[[0,-223,85]],drift=front?.21:1;
  let a=0,b=-223;
  for(let i=1;i<=count;i++){
   const k=i/count;
   const offset=drift*(.67+.38*speed+.36*pose.jump)+lean*.44;
   const angle=follow('cloth'+i,offset+.33*k*sin(5.1*t-5.8*k)+.28*k*cos(wingTime-.7-3*k),21-k*11,.73);
   a-=53*sin(angle);b+=53*cos(angle);
   rows.push([a,b,83+k*(front?205:124)+k*22*sin(t*3.9-4*k)])
  }
  function point(row,q){
   const [px,py,w]=rows[row],k=row/count;
   return [px+q*w,py+k*(32*sin(t*4+k*4+q*4)+q*drift*w*.37)-k*k*46*abs(q)]
  }
  function band(lo,hi,c){
   x.beginPath();
   for(let i=0;i<=count;i++)x.lineTo(...point(i,lo));
   for(let i=count;i>=0;i--)x.lineTo(...point(i,hi));
   x.closePath();x.fillStyle=c;x.fill()
  }
  band(-1,1,'#b57f3a');band(-.965,.965,'#142054');
  for(let i=0;i<5;i++){
   const q=i*.38-.95,g=x.createLinearGradient(...point(8,q),...point(8,q+.38));
   g.addColorStop(0,'#12183c');g.addColorStop(.29,'#263987');g.addColorStop(.56,'#4866c2');g.addColorStop(1,'#101438');
   band(q,q+.386,g)
  }
  for(const side of [-1,1]){
   band(.91*side,.926*side,'#ffdd8b');
   for(let i=4;i<count;i+=2){
    x.save();x.translate(...point(i,.955*side));
    x.fillStyle='#ffe39e';x.rotate(.62);x.fillRect(-6,-6,12,12);x.restore()
   }
  }
  x.beginPath();for(let j=0;j<=32;j++)x.lineTo(...point(count,j/16-1));stroke('#ffcf7d',6,.98)
 }
 // Two-link inverse kinematics. The grip is shared by the sword, sparks and fist.
 function arm(side,sx,sy,tx,ty,open,blade,shine){
  const theta=Math.atan2(ty-sy,tx-sx),d=limit(hypot(tx-sx,ty-sy),52,322);
  const upper=153,lower=172;
  const angle=theta-side*Math.acos(limit((upper*upper+d*d-lower*lower)/(2*upper*d),-1,1));
  const ex=sx+upper*cos(angle),ey=sy+upper*sin(angle);
  const hx=sx+cos(theta)*d,hy=sy+sin(theta)*d;
  const mirror=side===1?-1:1;
  x.save();x.translate(sx,sy);x.rotate(angle-PI/2-mirror*.365);x.scale(mirror,1);
  part('armor',922,0,321,388,1107,150,.712);x.restore();
  if(blade!==null){
   x.save();x.translate(hx,hy);x.rotate(blade);
   part('armor',1794,0,328,724,1956,586,.86);
   if(shine>.02){
    light(0,-96,97,'#ffe384',shine*.72);
    star(0,-495,56,'#fff3ad',shine)
   }
   x.restore()
  }
  x.save();x.translate(ex,ey);
  x.rotate(Math.atan2(hy-ey,hx-ex)-PI/2+mirror*(open?-.086:.203));
  x.scale(mirror,1);
  if(open)part('armor',1381,312,242,386,1513,351,.722);
  else part('armor',923,310,252,361,1029,354,.737);
  x.restore();
  if(open&&shine>.01)light(hx,hy,97,'#66dfff',shine)
 }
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
