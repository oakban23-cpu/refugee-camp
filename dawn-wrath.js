// The eclipse is local to this run of the prologue. It never modifies the save.
const wrath=(()=>{
 let clock=0,requested=-1,playing=false,awakened=false,unfold=0,activeSky=0,resumeAt=-10;
 const phase=()=>awakened,active=()=>playing;
 const envelope=(t,a,b,c,d)=>ease(a,b,t)*(1-ease(c,d,t));
 function arc(x0,y0,x1,y1,bend,seed,opacity){
  const dx=x1-x0,dy=y1-y0,d=max(1,hypot(dx,dy));
  x.beginPath();x.moveTo(x0,y0);
  for(let i=1;i<=24;i++){
   const k=i/24,q=bend*sin(PI*k)*(.51*sin(31.07*i+seed)+.46*sin(i*3.55+seed*4)+.58*sin(i*.49+seed));
   const a=x0+dx*k+dy*q/d,b=y0+dy*k-dx*q/d;
   x.lineTo(a,b);
   if(i%8===5){
    x.lineTo(a+dx*.043-dy*.07,b+dy*.043+dx*.07);
    x.lineTo(a+dx*.087-dy*.1,b+dy*.087+dx*.1);x.moveTo(a,b)
   }
  }
  stroke('#3123ed',6,opacity*.52);stroke('#009efe',3.3,opacity*.89);stroke('#d5ffff',1.35,opacity)
 }
 function strike(bx,by,tx,ty,energy,t){
  if(calm())return;
  const d=min(pose.unit*.041,hypot(tx-bx,ty-by)*.12);
  for(const side of [-1,1])arc(bx,by,tx,ty,side*d,Math.floor(t*13)+side*3,.79*energy)
 }
 function sky(){
  if(!activeSky||P.end&&P.endT>=5.24)return;
  const {ct:t,bx,by,bw,unit:u}=pose;
  const alpha=activeSky*(1-ease(4.5,5.24,P.endT||0));
  const grad=x.createLinearGradient(0,0,0,H);
  grad.addColorStop(0,'#030218f5');grad.addColorStop(.5,'#181068a4');grad.addColorStop(1,'#09255291');
  x.save();x.globalAlpha=alpha;x.fillStyle=grad;x.fillRect(-10,-10,W+20,H+20);
  const r=bw*(.344+.009*sin(t*2));
  light(bx,by,r*1.88,'#2359ff',.77);
  const orb=x.createRadialGradient(bx,by,0,bx,by,r);
  orb.addColorStop(0,'#070423');orb.addColorStop(.76,'#0e0839');orb.addColorStop(.96,'#13084c');orb.addColorStop(1,'#3687ff');
  x.fillStyle=orb;x.beginPath();x.arc(bx,by,r,0,TAU);x.fill();
  circle(bx,by,r,'#b7f9ff',2.2,.92);seal(bx,by,r*1.21,t*.13,'#7fcdff',.62);
  for(let i=0;i<3;i++){
   const a=i*2.094+t*.28;
   star(bx+cos(a)*r,by+sin(a)*r,r*.19,'#62f6ff',.87)
  }
  if(!calm()){
   const burst=playing?envelope(clock,.81,1.12,2.23,3):pose.charge||0;
   for(let i=0;i<6;i++){
    const a=i*2.39+t*.078,q=.38+.38*sin(t*2.71+i);
    const d=u*(.7+q*.46);
    arc(bx+cos(a)*r,by+sin(a)*r,bx+cos(a+.35)*d,by+sin(a+.35)*d,u*.055,i+Math.floor(t*11),.07+.19*q+.63*burst)
   }
  }
  x.restore()
 }
 function orbits(){
  if(!awakened||P.end||pose.beat===8)return;
  const {bx,by,bw,ct:t}=pose;
  for(let i=0;i<6;i++){
   const a=i*TAU/6+t*.52,d=bw*(.327+.013*sin(t*2+i));
   const px=bx+d*cos(a),py=by+d*sin(a),len=bw*(.039+.013*sin(a));
   x.save();x.translate(px,py);x.rotate(a+PI*.5);
   light(0,0,len*2.2,'#0079ff',.78);
   x.beginPath();x.moveTo(0,-len);x.lineTo(len*.32,0);x.lineTo(0,len*.61);x.lineTo(-len*.32,0);
   x.closePath();x.fillStyle='#012663';x.fill();stroke('#ffe097',1.2,.98);
   star(0,0,len*.68,'#42ebff',.83);x.restore()
  }
 }
 function paint(){
  const t=clock,still=calm(),ct=still?0:P.t+t,u=min(W*1.54,H);
  const focus=envelope(t,0,.94,3.03,3.92);
  const burst=envelope(t,1.1,1.28,1.43,2.18);
  const pull=still?0:envelope(t,.24,1.04,1.16,1.65);
  const flash=still?0:envelope(t,.99,1.19,1.22,1.56);
  const roar=envelope(t,1.11,1.4,2.66,3.33);
  const wide=ease(.62,1.54,W/H),ax=lerp(HX(),.34*W,focus),ay=lerp(HY()-.04*H,.766*H,focus);
  const bx=lerp(DX(),W*.5,focus),by=lerp(DY()+H*.045,H*.447,focus);
  const bw=min(W*.88,H*.74)*(1+focus*(.19+.13*wide)+pull*.28);
  const ah=min(u*.21,W*.29)*(1-.27*focus);
  pose={beat:10,unit:u,ct,u:t,ax,ay,ah,bx,by,bw,angle:0,jump:0,shield:0,flare:0,frame:0,face:1,
   startX:ax,startY:ay,strike:-1,close:focus*.92,power:max(pull,roar),fold:pull};
  actors.step(P.t+t);pose.shout=roar;pose.bx=bx;pose.by=by;
  const shake=still||!CFGV.shk?0:burst*u*.008;
  x.save();x.translate(shake*sin(t*191),shake*sin(t*159));
  world.paint();
  if(pull>0){
   x.fillStyle='rgba(7,0,15,'+.67*pull+')';x.fillRect(-8,-8,W+16,H+16);
   clash.fracture(bx,by,u*.76*pull,t,.8*pull)
  }
  boss(ct);
  if(!still){
   for(let j=0;j<76;j++){
    const a=j*2.4,seed=(j*19%73)/73;
    const p=awakened?ease(1.19,2.14+seed,t):1-ease(0,1.17,t);
    const l=(.12+.9*seed)*p*u;
    const len=(.004+.027*seed)*u;
    x.save();x.translate(bx+cos(a)*l,by+sin(a)*l+u*.22*p*p*(awakened?1:0));x.rotate(a+t*5);
    x.globalAlpha=awakened?1-ease(1.96,3.01,t):pull;
    x.fillStyle='#280d32';x.beginPath();x.moveTo(-len,0);x.lineTo(len,-len*.3);x.lineTo(len*.26,len*.63);x.closePath();x.fill();
    stroke(awakened?'#42dbff':'#ff6b19',1.3,.91);x.restore()
   }
   if(awakened)sparks(bx,by,u*.73,t-1.19,'#72eeff')
  }
  x.save();x.globalAlpha=1-.85*focus;
  if(!actors.knight(ay+pose.bob*ah)){
   const [a,b,w,h,c,d]=frames[0];x.translate(ax,ay);wings(true,ah,.14*sin(ct*3),1);
   x.drawImage(art.hero,a,b,w,h,-c*w*ah/h,-d*ah,w*ah/h,ah)
  }
  x.restore();
  if(!still){
   light(bx,by,u*.73,'#ffe364',flash);
   x.fillStyle='rgba(211,244,255,'+.38*flash+')';x.fillRect(-8,-8,W+16,H+16)
  }
  x.restore();
  const opacity=envelope(t,1.58,1.94,3.11,3.67);
  if(opacity>0){
   const y=H*.813,w=min(W*.47,307),fs=min(W/12.6,H/13,41);
   x.save();x.globalAlpha=opacity;
   const g=x.createLinearGradient(0,y-fs*2,0,y+fs*2.2);
   g.addColorStop(0,'#09061400');g.addColorStop(.49,'#04041ee8');g.addColorStop(1,'#05061700');x.fillStyle=g;x.fillRect(0,y-fs*2,W,fs*4.2);
   text('✦   ระยะที่ ๒   ✦',W/2,y-fs,fs*.48,'#95eaff',800);
   text('นิฮิลอธ  ·  ร่างคราสคลั่ง',W/2,y+fs*.09,fs,'#ffebba',900);
   for(const dir of [-1,1]){
    const a=W/2+dir*w*.93*opacity;
    x.beginPath();x.moveTo(W/2,y+fs);x.lineTo(a,y+fs);stroke('#f0c479',1,.87);
    star(a,y+fs,fs*.43,'#ffda76',.9)
   }x.restore()
  }
  skip()
 }
 function frame(dt){
  if(!enabled||P.ph!=='fight'||P.dlg||P.hp<=HPM*.0001)return false;
  if(!playing){
   if(awakened||P.hp>HPM*.5)return false;
   if(requested<0)requested=P.t;
   // Let the ultimate, seal and clash play out before taking the camera.
   if(P.stun>0||vfx.age(7)<3.64||P.t-requested<1.65&&P.t-castAt<1.55)return false;
   JOY.id=-1;JOY.dx=JOY.dy=0;playing=true;P.mvx=P.mvy=0
  }
  if(document.hidden)return true;
  const before=clock;
  clock+=dt;mixSound(dt);
  const cue=(at,name,amount,speed)=>{if(before<=at&&clock>at)combat.clash(name,amount,speed)};
  cue(0,'void',.74,.83);cue(.69,'lance',.46,1.4);
  cue(1.19,'rift',1.05,1.02);cue(1.23,'glass',.46,1.31);cue(1.41,'roar',.91,.93);cue(2.31,'thunder',.38,.91);
  awakened=clock>=1.19;activeSky=ease(.82,1.61,clock);unfold=ease(1.18,1.92,clock);
  if(clock>=3.92){playing=false;resumeAt=P.t;P.aT=max(P.aT,1.15);return false}
  paint();return true
 }
 return {frame,active,phase,sky,orbits,strike,recent:()=>P.t-resumeAt<2.4,spread:()=>unfold}
})();
