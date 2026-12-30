// Pose simulation belongs to the fixed clock. Both the close-up and the field
// sample the same pose without advancing it or moving the combat hitbox.
const flight=(()=>{
 const {PI,sin,cos,hypot,abs,min,max}=Math;
 const limit=(v,l,h)=>min(h,max(l,v)),lerp=(a,b,u)=>a+(b-a)*u;
 const smooth=v=>{const u=clamp(v);return u*u*(3-2*u)};
 const pieces={},names=['armor','knight','faces'];
 const ready=()=>names.every(key=>pieces[key]?.naturalWidth);
 function load(){
  for(const key of names){
   const img=pieces[key]=new Image();img.src='/dawn-'+key+'.webp'
  }
 }
 let phase=0,speed=0,turn=1,dir=1,px=0,py=0,turnRate=0,elapsed=2,skill=-1;
 let lift=0,drawback=0,slash=0,force=0,after=0;
 let vx=0,vy=0,bank=0,brake=0;
 const span=()=>calm()?52:66+force*12+speed*4;
 function reset(){
  vx=vy=bank=brake=0;
  phase=speed=lift=drawback=slash=force=after=0;
  elapsed=2;skill=-1;turnRate=0;px=me.x;py=me.y;
  turn=dir=cos(me.face||0)<0?-1:1
 }
 function action(k){skill=k;elapsed=0}
 function tick(dt){
  if(dt<=0)return;
  const follow=(v,target,rate)=>lerp(v,target,1-Math.exp(-dt*rate));
  const dx=me.x-px,dy=me.y-py;px=me.x;py=me.y;
  if(calm()){phase=speed=lift=drawback=slash=force=vx=vy=bank=brake=turnRate=0;turn=dir=cos(me.face||0)<0?-1:1;return}
  const d=hypot(dx,dy),move=d>max(28,dt*470)?0:clamp(d/(dt*143));
  const ratio=move/max(.001,d);
  vx=follow(vx,dx*ratio,9);vy=follow(vy,dy*ratio,9);
  // Keep a little momentum through braking, then level off on the next upstroke.
  brake=follow(brake,max(0,speed-move),11);
  speed=follow(speed,move,move>speed?9:5.5);
  bank=follow(bank,.24*vx+.10*(dx*ratio-vx),10);
  const facing=move>.1?(abs(vx)>.10?vx:dir):cos(me.face||0);
  if(abs(facing)>.12)dir=Math.sign(facing);
  // Analytic critically damped turn. Preserve angular velocity on a reversal.
  const delta=turn-dir,rate=19,b=turnRate+rate*delta,decay=Math.exp(-rate*dt);
  turn=dir+(delta+b*dt)*decay;turnRate=(turnRate-rate*b*dt)*decay;
  elapsed+=dt;
  const q=elapsed/(skill===2?1.12:skill===3?.94:skill<0?.49:.71);
  const blade=skill===0||skill<0;
  const wind=smooth(q/.19)*(1-smooth((q-.2)/.23));
  const strike=smooth((q-.17)/.24)*(1-smooth((q-.43)/.53));
  lift=follow(lift,blade?0:smooth(q/.27)*(1-smooth((q-.46)/.54)),15);
  drawback=follow(drawback,blade?wind:0,24);
  slash=follow(slash,blade?strike:0,26);
  force=follow(force,Math.max(wind*.62,strike)*(skill<0?.58:1),15);
  phase+=dt*(4.55+speed*2.1+brake*2+force*1.64)
 }
 const bob=()=>calm()?0:(3.2-1.12*speed)*sin(phase-1.26)-6*speed-6*brake+3*vy+.55*sin(2*phase-1.8)-4.4*force+4*(1-smooth(time/.7));
 const fade=()=>smooth(time/.42);
 function figure(h,portrait){
  const x=g,t=calm()?0:duration-time,wingTime=phase,pose={jump:force};
  const follow=(_,v)=>v; // Spatial lag is already encoded by each cape row.
  function part(key,sx,sy,w,h,px,py,z){
   x.drawImage(pieces[key],sx,sy,w,h,(sx-px)*z,(sy-py)*z,w*z,h*z)
  }
  function stroke(color,width,alpha){
   x.save();x.globalAlpha*=alpha;x.lineWidth=width;x.strokeStyle=color;x.stroke();x.restore()
  }
  function light(a,b,r,c,p){glow(a,b,r,c==='#66dfff'?'76,235,255':'255,194,67',p)}
  function star(a,b,r,c,p){x.save();x.globalAlpha*=p;gem(a,b,r,true);x.restore()}
  /* elios joints */
  const p=chain.pose(),yaw=portrait?1:turn*cos(p.spin);
  const frontMix=portrait?1:smooth(1-abs(yaw)*1.52);
  const front=portrait||frontMix>.5;
  const roll=portrait?0:sin(p.spin)*.25+.012*turnRate;
  // Change the head and breastplate at the center of a turn. The sword stays
  // attached to the arm while the hips and trailing foot catch up.
  const alpha=x.globalAlpha;
  function view(weight,paint){
   if(weight<.001)return;
   x.globalAlpha=alpha*weight;paint();x.globalAlpha=alpha
  }
  const sway=sin(phase-.38),breath=sin(t*2.9),shoulder=-231+8*breath-9*force;
  const lean=portrait?.034*sway:.052*sway+.35*abs(vx)+.21*vy-.28*brake+.18*slash-.13*drawback-.123*lift+p.lean;
  x.save();x.rotate(roll);x.scale((yaw<0?-1:1)*h/1000,h/1000);x.rotate(lean*(1-frontMix*.72));
  glow(0,-107,398,'9,16,45',.93);
  glow(0,-304,257,'27,20,44',.88);
  x.save();x.rotate(-.24*frontMix+.15*sin(p.spin));
  mantle(portrait,t,speed*(1-frontMix),lean);x.restore();
  x.save();x.translate(46,6);x.rotate(-.12+.16*sin(phase-2.33)-.2*force+.23*speed-.18*vy);
  view(1-frontMix,()=>part('armor',432,29,441,525,598,90,.731));
  view(frontMix,()=>{x.scale(-1,1);part('armor',100,0,247,724,230,65,.68)});
  x.restore();
  x.save();x.translate(-46,12);x.rotate(.19+.14*sin(phase-1.6)+.46*speed+.31*force+.15*vy);
  part('armor',99,0,251,724,230,65,.739);x.restore();
  const reach=lift*(skill===3?.66:1);
  if(!portrait)arm(1,68,shoulder,158+18*sway+144*reach+42*p.hand,8+22*sway-355*reach-156*slash-76*p.hand,true,null,lift);
  const tilt=-.08-.05*breath-.34*lean-.14*lift,neck=shoulder-63;
  x.save();x.translate(-12*(1-frontMix),neck);x.rotate(tilt*(1-.5*frontMix));
  const key=(front?portrait&&t<.58:force>.72)?'knight':'faces',k=key==='faces'?760/1254:1;
  view(1-frontMix,()=>part(key,0,23*k,570*k,415*k,405*k,366*k,.449/k));
  view(frontMix,()=>part(key,664*k,25*k,563*k,411*k,969*k,376*k,.431/k));
  x.restore();
  x.save();x.translate(0,neck-182+8*sin(t*2.6));x.rotate(tilt*.62);x.scale(1,.21);
  x.beginPath();x.arc(0,0,136,0,2*PI);stroke('#ffc144',19,.95);stroke('#fffcec',8,1);x.restore();
  star(cos(t*2)*131,neck-182+sin(t*2)*27,36,'#fff',.89);
  x.save();x.translate(0,shoulder+83);x.rotate(.026*sway);
  view(1-frontMix,()=>part('knight',72,463,525,758,354,777,.529));
  view(frontMix,()=>part('knight',665,463,558,761,942,779,.525));
  x.restore();
  if(portrait){
   const grip=-71-76*smooth(t/.73)+11*breath;
   const open=smooth((t-.23)/.88),blade=-.48-.61*open+.042*sway;
   const hx=-77-96*open;
   arm(1,85,shoulder,hx-54*sin(blade),grip+54*cos(blade),false,null,0);
   arm(-1,-85,shoulder,hx,grip,false,blade,.28+.66*open)
  }else{
   const up=skill===5||skill===2?lift:.43*lift;
   const hx=-132+19*sway+294*slash+65*drawback+72*up;
   const hy=18+12*sway-372*drawback-147*slash-251*up;
   const angle=2.28+.09*sway-2.78*drawback-.46*slash-2.09*up;
   arm(-1,-77,shoulder,lerp(hx,p.hx,p.hand)*(1-.52*frontMix),lerp(hy,p.hy,p.hand),
    false,lerp(angle,p.angle,p.hand),max(.6*p.hand,force))
  }
  x.restore()
 }
 // A feather rides a spiral while its vane rotates about the shaft.
 function feathers(s,t,n,fall){
  for(let i=0;i<n;i++){
   const u=(t*.52+i*.618)%1,ang=i*2.4+u*1.76;
   const a=(i%2?1:-1)*s*(.42+u*.82+.15*sin(ang*2));
   xFeather(a-1.04*s*vx*u,s*((fall?u:1-u)*1.42-.82+.16*cos(ang)-vy*u),ang,s*(.063+.045*sin(i*5)),sin(PI*u))
  }
 }
 function xFeather(a,b,angle,r,alpha){
  g.save();g.translate(a,b);g.rotate(angle);g.scale(r*(.66+.32*cos(angle*3)),r);
  g.globalAlpha*=alpha;
  if(divine.feather()){g.restore();return}
  g.fillStyle='#fff7d4';
  g.beginPath();g.moveTo(0,1);g.bezierCurveTo(-.75,.45,-.37,-.58,.65,-1.4);
  g.quadraticCurveTo(.78,.11,0,1);g.fill();
  g.beginPath();g.moveTo(-.13,1.34);g.quadraticCurveTo(.04,.22,.55,-1.17);
  g.lineWidth=.077;g.strokeStyle='#ffbc47';g.stroke();g.restore()
 }
 // Both the feather tips and their light trails use these shoulder/wrist angles.
 function joint(i,s,z,angle,height,portrait){
  const t=duration-time,quiet=calm(),p=phase,lag=.54*i;
  const f=quiet?0:1-smooth((t-.29-.198*i)/.53)*smooth((time-.068*i)/.65);
  const move=portrait?0:speed,open=portrait?0:chain.pose().open;
  const beat=d=>quiet?0:(.152+move*.069+brake*.12)*sin(p-d)+.031*sin(2*(p-d)+.52);
  return [s*z*(1-.45*f),angle+beat(lag)-.78*f+.11*force-.15*move+.14*vy+open*(1-.19*i),
   -.14+beat(lag+.92)*.81+.39*f-.24*move,height*s]
 }
 function wingFrame(){
  const p=chain.pose();
  return {roll:bank+.26*sin(p.spin)+turnRate*.006,width:(1-.18*speed)*(1-p.fold)*(.87+.13*abs(turn))}
 }
 function tips(){
  const [size,tilt,curl]=joint(1,span(),1,-.23,0,false);
  const x=-403-539*cos(curl)+228*sin(curl),y=-262-539*sin(curl)-228*cos(curl);
  const {roll,width}=wingFrame(),p=chain.pose();
  const a=(x*cos(tilt)-y*sin(tilt)-68)*size/1000*width,b=(x*sin(tilt)+y*cos(tilt))*size/1000;
  const cy=me.y-12+bob()+p.dy;
  return [-1,1].map(d=>[me.x+p.dx+d*a*cos(roll)-b*sin(roll),cy+d*a*sin(roll)+b*cos(roll)])
 }
 function spread(s,portrait){
  const t=duration-time,quiet=calm();
  g.save();
  if(!portrait){const {roll,width}=wingFrame();g.rotate(roll);g.scale(width,1)}
  for(const [i,z,a,h] of [[2,.78,-1.01,.11],[0,.98,.52,-.045],[1,1,-.23,0]]){
   g.save();
   if(!quiet)g.globalAlpha*=smooth((t-.17-.198*i)/.24);
   pair(...joint(i,s,z,a,h,portrait));g.restore()
  }
  g.restore();
  if(!quiet)feathers(s,t,portrait?17:7,false)
 }
 function finish(){if(!calm())after=.52}
 function decay(dt){after=max(0,after-dt)}
 function veil(){
  const out=time>0?smooth(1-time/.52):smooth(after/.52);
  if(!out||calm()||me.down>0||isArena())return;
  g.save();g.translate(me.x,me.y-18);g.globalAlpha=out;
  glow(0,0,73,'255,192,75',.94);
  g.save();g.scale(.19,1);glow(0,0,122,'255,249,212',.99);g.restore();
  feathers(53,time>0?duration-time:duration+.52-after,13,true);g.restore()
 }
 return {load,ready,reset,action,tick,tips,span,motion:()=>speed,bob,fade,figure,spread,finish,decay,veil,boost:()=>force,smooth}
})();
