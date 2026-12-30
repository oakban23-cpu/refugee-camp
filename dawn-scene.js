// Inside prologueStart. The game owns targeting, damage, dialogue and the clock.
const dawn=(()=>{
 const {cos,sin,PI,min,max,abs,hypot}=Math,cl=a=>max(0,min(1,a)),lerp=(a,b,u)=>a+(b-a)*u;
 const ease=(a,b,t)=>{const q=cl((t-a)/(b-a));return q*q*(3-2*q)};
 const motion=matchMedia('(prefers-reduced-motion: reduce)'),calm=()=>motion.matches;
 const art={},born=performance.now();
 let loaded=0,failed=false,enabled=false,pose,was='',started=0,castAt=-20,skill=0,atk=-20,prev=0;
 for(const key of ['sky','boss','hero','wings','skills']){
  const im=art[key]=new Image();
  im.onload=()=>loaded++;im.onerror=()=>failed=true;
  im.src='/dawn-'+key+'.webp'
 }
 /* dawn-sound */
 // If autoplay is denied or the score ends, the ordinary prologue track takes over.
 let score=null,damage=0,critUntil=0;
 function stopScore(){
  if(score){score.pause();score.onplaying=score.onended=score.onerror=null;score=null}
  window.dawnScoreActive=false
 }
 document.addEventListener?.('visibilitychange',mixSound);
 function stop(){
  document.removeEventListener?.('visibilitychange',mixSound);
  combat.stop();stopScore()
 }
 function play(){
  if(muted||!musOn||!CFGV.vm)return;
  try{
   score=new Audio('/dawn-score.mp3');score.volume=.64*CFGV.vm;
   score.onplaying=()=>{if(score)window.dawnScoreActive=true};
   score.onended=score.onerror=stopScore;
   score.play().catch(stopScore)
  }catch(e){stopScore()}
 }
 function mixSound(pausedDt){
  const music=combat.tick(pausedDt);
  if(score)score.volume=muted||!musOn||document.hidden?0:.64*CFGV.vm*music;
 }
 function loading(now){
  if(enabled||failed)return false;
  if(loaded===5){enabled=true;play();return false}
  if(now-born>5200){failed=true;return false}
  x.save();x.fillStyle='#0d0918';x.fillRect(0,0,W,H);
  text('ปีกรุ่งอรุณ',W/2,H*.48,22,'#ffdf94');
  x.fillStyle='#50333b';x.fillRect(W/2-90,H*.54,180,2);x.fillStyle='#ffeaba';x.fillRect(W/2-90,H*.54,36*loaded,2);
  skip();x.restore();return true
 }
 function light(a,b,r,color,p=1,ratio=1){
  if(p<=0||r<.1)return;
  x.save();x.translate(a,b);x.scale(1,ratio);x.globalCompositeOperation='lighter';x.globalAlpha*=cl(p);
  const g=x.createRadialGradient(0,0,0,0,0,r);g.addColorStop(0,'#fff9df');g.addColorStop(.16,color);g.addColorStop(1,color+'00');
  x.fillStyle=g;x.fillRect(-r,-r,r*2,r*2);x.restore()
 }
 function stroke(color,size,alpha=1){
  x.save();x.strokeStyle=color;x.lineWidth=size;x.globalAlpha*=cl(alpha);x.stroke();x.restore()
 }
 function circle(a,b,r,c,w,p=1,start=0,end=TAU){
  if(r<.1)return;x.beginPath();x.arc(a,b,r,start,end);stroke(c,w,p)
 }
 function star(a,b,r,c,p){
  light(a,b,r,c,p);light(a,b,r*2.7,c,p,.027);light(a,b,r*.52,'#fffdeb',p,.13)
 }
 function seal(a,b,r,ang,c,p,flat=1){
  if(p<=.01||r<1)return;
  x.save();x.globalAlpha*=cl(p);x.globalCompositeOperation='lighter';x.translate(a,b);x.scale(1,flat);x.rotate(ang);
  circle(0,0,r,c,1.5);circle(0,0,r*.93,c,1);circle(0,0,r*.72,c,1,.65);
  x.beginPath();
  for(let i=0;i<48;i++){
   const q=i*TAU/48,d=r*(i%4?.97:.9);
   x.moveTo(cos(q)*d,sin(q)*d);x.lineTo(cos(q)*r*1.04,sin(q)*r*1.04)
  }
  for(let j=0;j<2;j++){
   x.moveTo(r*.91,0);for(let i=1;i<9;i++){let q=i*TAU*3/8;x.lineTo(cos(q)*r*.91,sin(q)*r*.91)}
   x.rotate(PI/8)
  }
  stroke(c,1,.62);x.restore()
 }
 function ray(ax,ay,bx,by,w,col,p,t){
  if(p<.02)return;
  const d=hypot(bx-ax,by-ay);
  x.save();x.globalCompositeOperation='lighter';x.globalAlpha*=cl(p);x.translate(ax,ay);x.rotate(Math.atan2(by-ay,bx-ax));
  const g=x.createLinearGradient(0,-w*3,0,w*3);
  for(const [u,a] of [[0,'00'],[.45,'b0'],[.5,'ff'],[.55,'b0'],[1,'00']])g.addColorStop(u,col+a);
  x.fillStyle=g;x.fillRect(0,-w*3,d,w*6);
  x.beginPath();x.moveTo(0,-w*.2);x.lineTo(d,-w*.55);x.lineTo(d,w*.55);x.lineTo(0,w*.2);x.closePath();x.fillStyle='#fff6d2';x.fill();
  for(let j=0;j<4;j++){
   x.beginPath();x.moveTo(0,0);for(let i=1;i<=26;i++){
    const u=i/26;x.lineTo(d*u,w*sin(PI*u)*(1.35*sin(t*15-j*1.6-u*12)+.65*sin(i*11.7+j+t*26)))
   }stroke(j%2?col:'#ffe7b7',j%2?1.2:2,.9)
  }x.restore()
 }
 function sparks(a,b,r,q,color){
  if(q<0||q>=1)return;
  x.save();x.translate(a,b);x.globalCompositeOperation='lighter';
  const speed=1-(1-q)**3;
  for(let i=0;i<(calm()?9:54);i++){
   const ang=2.4*i,s=r*(.2+(i*37%53)/56),y=80*q*q*S;
   x.beginPath();x.moveTo(cos(ang)*s*speed,sin(ang)*s*speed+y);
   x.lineTo(cos(ang)*s*(speed-.17*(1-q)),sin(ang)*s*(speed-.17*(1-q))+y);
   stroke(i%3?color:'#fffef0',1+i%3,(1-q)**1.4)
  }
  x.scale(1,.53);circle(0,0,r*.84*speed,color,3*(1-q),1-q);x.restore();
  star(a,b,r*.44,color,cl(1-q*2))
 }
 /* dawn-vfx */
 /* dawn-world */
 /* dawn-actors */
 /* dawn-wrath */
 /* dawn-clash */
 /* dawn-finale */
 function sound(type){
  if(!combat.fallback()){combat.event(type);return}
  if(type==='slash')type='hit';
  try{if(type==='roar')sGrowl(75,1.1,.15,0);else if(type==='hit')proImpact(1.3);else if(type==='glide')sWhoosh(.55,.16,650,5100,0);else sRumble(.86,.18,0)}catch(e){}
 }
 // Choreography is relative to the current dialogue beat. Return control to the
 // original joystick coordinates on the first interactive frame.
 function stage(t){
  const intro=P.ph==='intro',ending=P.ph==='end',dialog=P.dlg;
  const beat=intro?dialog?.i??0:ending?(P.end?6:4+(dialog?.i||0)):7;
  const cut=beat!==was;
  if(cut){started=t;was=beat;prev=-1}
  const u=t-started,ct=calm()?0:t,unit=min(H,W*1.54),wide=cl((W/H-.52)/1.03);
  let bx=DX(),by=DY()+H*.045,bw=min(W*.88,H*.74),ax=HX(),ay=HY()-H*.04,ah=min(unit*.21,W*.29);
  let angle=P.mvx*.22,jump=0,flare=0,shield=P.shield||0,frame=0,face=1,power=0,strike=-1,close=0;
  const event=(s,n)=>{if(prev<s&&u>=s)sound(n)};
  if(intro||ending&&!P.end){
   bx=W*(.52+.105*wide)+unit*.015*sin(ct*.85);by=H*(.29+.065*wide)+unit*.011*cos(ct);
   bw=min(W*.94,H*.89);
   ax=W*(.44-.16*wide)+unit*.019*sin(ct*1.4);ay=H*(.625-.034*wide)+unit*.016*sin(2.4*ct);
   ah=unit*(.265+.065*wide);
   if(beat===0){
    if(!calm()){
     const arrival=1-ease(0,2.75,u);
     bx=lerp(bx,W*.5,arrival);by=lerp(by,H*.418,arrival);
     ax=lerp(ax,W*.465,arrival);ay=lerp(ay,H*.593,arrival);
     bw*=1-.72*arrival;ah*=1-.67*arrival;angle=-.18*arrival;
    }
    power=.42*ease(.2,1.5,u);event(.2,'glide')
   }
   if(beat===1||beat===2||beat===4){
    const zoom=beat===2||beat===4?1:.31;
    close=zoom*(.77+.23*ease(0,3,u));
    bx=lerp(bx,W*.5,close);by+=H*.14*close;bw*=1+.71*close;
    ax+=wide*W*.03;ay+=H*.04*close;ah*=1-.38*close;
    if(beat===1){
     power=ease(.05,.95,u)*(1-ease(2.5,2.85,u));
     shield=ease(.6,1.06,u)*(1-ease(2.6,3.16,u));
     const push=ease(1.16,1.49,u)*(1-ease(2.43,3.32,u));
     ay+=H*.05*push;ax-=unit*.05*push;angle=-.25*push;strike=u-1.14;
     event(.05,'charge');event(1.14,'hit')
    }else{power=.56+.22*sin(ct*4);event(.1,'charge');event(.14,'roar')}
   }
   if(beat===3||beat===5){
    const focus=1-ease(1.25,1.88,u);
    ah*=1+focus*(.85+.28*wide);
    ax=lerp(ax,W*(.49-.16*wide),focus);ay=lerp(ay,H*.45,focus);
    bx+=focus*W*.14*wide;by-=focus*H*.08;
    frame=focus>.35?2:0;shield=focus*.4;
    if(beat===3){
     jump=ease(1.72,2.06,u)*(1-ease(2.23,3.16,u));
     if(u>1.55&&u<2.75)frame=1;
     strike=u-2.06;flare=ease(1.05,1.62,u)*(1-ease(1.75,2.11,u));
     event(1.48,'glide');event(2.06,'slash')
    }
   }
  }else if(P.end){
   const k=ease(0,2.8,P.endT);ax=lerp(ax,bx,k);ay=lerp(ay,by,k);frame=2;ah*=1.18;flare=k
  }else{
   const a=t-castAt,v=vfx.age(7);
   if(skill===0){jump=ease(1,1.48,a)*(1-ease(1.51,2.03,a));if(jump>.12)frame=1;strike=a-1.48}
   else if(a<.62){frame=skill===7||skill===5?2:1;angle-=.11*P.cast}
   if(skill===7&&a<3.38){frame=2;flare=ease(0,.85,a)*(1-ease(2.85,3.4,a));ah*=1+.28*flare}
   if(v<3.54){
    const unfold=ease(.26,.86,v)*(1-ease(3.11,3.54,v));
    jump=0;frame=2;angle=0;ah=unit*(.212+.056*unfold);
    ay=lerp(ay,H*.60,unfold);ah=min(ah,W*.274);flare=0;
   }
   power=max(P.roar,ease(0,.5,t-atk)*(1-ease(.6,1.26,t-atk)));
   if(P.shield>0)ay+=unit*.02*P.shield;
   face=ax>bx?-1:1
  }
  prev=u;
  if(calm()){jump=0;angle=0}
  const startX=ax,startY=ay;
  ax=lerp(ax,bx-face*ah*.24,jump);ay=lerp(ay,by+ah*.18,jump)-sin(jump*PI)*ah*.21;
  const punch=strike>=0?max(0,1-strike*3.4):0;
  by-=unit*.025*max(P.dhurt,punch);
  const shake=calm()||CFGV.shk===0?0:min(.85,max(punch,P.shake)),sc=1+.05*shake;
  x.translate(W*.5+sin(t*157)*shake*7,H*.5+cos(t*183)*shake*6);x.scale(sc,sc);x.translate(-W*.5,-H*.5);
  if(!calm()&&beat===7)vfx.lens(bx,by);
  pose={beat,u,ct,unit,bx,by,bw,ax,ay,ah,angle,face,power,frame,flare,jump,startX,startY,strike,shield,close};
  actors.step(t);
  world.paint();
  vfx.back();
  seal(pose.bx,pose.by-bw*.08,bw*.395,ct*.084,wrath.phase()?'#35e6ff':'#ff5c34',.29+.24*power)
 }
 // Each wing is a separate joint, with the shoulder at the lower inside corner.
 function wings(gold,w,flap,spread,pitch=0){
  for(const side of [-1,1]){
   x.save();x.scale(-side,1);x.translate(-w*(gold?.085:.17),0);
   x.rotate(pitch+(gold?-.18:-.32)+flap*(gold?.31:.13));
   x.scale(spread*(1+.055*flap),1-.1*flap);
   x.scale(w/1024,w/1024);x.translate(-961,gold?-683:-647);
   x.beginPath();
   if(gold){x.moveTo(0,0);x.lineTo(260,0);x.lineTo(1024,75);x.lineTo(1024,826);x.lineTo(0,826)}
   else{x.moveTo(0,0);x.lineTo(1024,0);x.lineTo(1024,752);x.lineTo(455,708);x.lineTo(0,685)}
   x.closePath();x.clip();x.drawImage(art.wings,0,gold?-710:0);x.restore()
  }
 }
 function boss(t){
  if(actors.titan()){wrath.orbits();return}
  const {ct,bx,by,bw,power,close}=pose;
  x.save();x.translate(bx,by);
  const pulse=.5+.5*sin(ct*3.2);
  light(0,-bw*.11,bw*.66,'#ff2410',.29+.13*pulse);
  x.save();x.translate(0,-bw*.045);wings(false,bw*.87,sin(ct*1.62+.8),1);x.restore();
  const bh=bw*2/3;
  x.drawImage(art.boss,-bw*.5,-bh*.476,bw,bh);
  for(const side of [-1,1]){
   star(bw*.023*side,-bh*.282,bw*.042,'#ff380c',.25+.55*power+.26*pulse);
   if(power>.15)light(side*bw*.339,bh*.08,bw*.134,'#ff1841',power*.59)
  }
  seal(0,0,bw*(.11+.035*power),ct*.73,'#ff701f',.22+.68*power);
  star(0,0,bw*(.091+.04*power),'#ff4507',.29+.67*power+.2*pulse);
  if(P.dhurt>0)light(0,0,bw*.46,'#ffa150',P.dhurt*.43);
  if(P.stun>0)seal(0,0,bw*.39,-ct*.58,'#baa0ff',.8);
  x.restore()
 }
 const frames=[
  [0,0,720,724,.45,.47,.12],
  [721,0,765,724,.50,.48,.205],
  [1488,0,684,724,.56,.49,.156]
 ];
 function hero(t){
  const {ax,ay,ah,ct,angle,face,frame,jump,startX,startY,bx,by,bw,beat,u,unit,flare,power,shield,strike}=pose;
  vfx.front();
  const a=sin(ct*(P.cast>0?4.2:2.67));
  const h=ay+ah*pose.bob;
  if(beat===1&&u>.84&&u<2.98){
   const q=ease(.84,1.15,u),targetX=ax+ah*.18,targetY=h-ah*.24;
   ray(bx,by,lerp(bx,targetX,q),lerp(by,targetY,q),unit*.024,'#fd1545',power,ct);
   if(q>.91){star(targetX,targetY,unit*.105,'#ff6149',power);seal(targetX,targetY,ah*.55,ct*1.9,'#6be2ff',power,.78)}
  }
  if(jump>.02)ray(startX,startY,ax,h,unit*.022,'#ffe675',jump,ct);
  if(beat===7&&vfx.age(4)>1.56&&vfx.age(7)>3.55&&t-atk<1.17&&t-atk>.44){
   const q=cl((t-atk-.44)/.5);
   ray(bx,by,lerp(bx,ax,q),lerp(by,h,q),unit*.013,wrath.phase()?'#39ceff':'#c632ff',power*.83,ct);
   if(wrath.phase())wrath.strike(bx,by,lerp(bx,ax,q),lerp(by,h,q),power,ct)
  }
  x.save();x.globalAlpha*=P.end?cl(1.45-P.endT*.58):1;
  // Keep the face clear during close-ups and the six-wing stance.
  if(shield>0||flare>0)seal(ax,h-ah*.06,ah*.654,-ct*.83,flare>.3?'#ffd44a':'#74dfff',max(flare,shield)*.84);
  if(!actors.knight(h)){
  x.translate(ax,h);x.rotate(angle);x.scale(face,1);
  const [sx,sy,sw,sh,cx,cy,top]=frames[frame];
  const w=sw*ah/sh;
  light(0,0,ah*(1.17+flare*.33),'#ffbb40',.27+flare*.5);
  x.save();x.translate(frame===1?-.08*ah:0,-ah*(frame===1?.09:.21));
  const v=vfx.age(7);
  if(v<3.6){
   const k=ease(.31,.89,v)*(1-ease(3.17,3.6,v));
   x.save();x.globalAlpha*=k;
   wings(true,ah*1.32,.21*a,k,.56*k);
   x.translate(0,ah*.21);wings(true,ah*.97,a*.16,k,-1.11*k);
   x.restore()
  }
  const span=ah*(frame===1?.92:1.13)*(1+.065*P.cast)*(v<3.6?1.25:min(1.45,P.wingX));
  wings(true,span,v<3.6?.26*a:a,1-.32*jump,v<3.6?-.44:0);x.restore();
  x.drawImage(art.hero,sx,sy,sw,sh,-cx*w,-cy*ah,w,ah);
  const haloX=frame===1?.044*ah:0,haloY=ah*(top-cy-.09);
  x.save();x.translate(haloX,haloY);x.scale(1,.226);
  x.shadowColor='#ffb327';x.shadowBlur=8;circle(0,0,ah*.133,'#ffe171',ah*.018,.92);circle(0,0,ah*.141,'#fffdf0',ah*.007);x.restore();
  star(haloX+cos(ct*1.51)*ah*.13,haloY+sin(ct*1.51)*ah*.024,ah*.059,'#ffdf74',.87);
  if(frame===1||flare>.05)star(frame===1?ah*.48:.013*ah,-ah*.43,ah*.16,'#fff19e',.48+.38*flare);
  }
  x.restore();
  if(strike>=0&&strike<1){
   if(beat===1)sparks(ax+ah*.18,h-ah*.24,unit*.32,strike,'#ff9458');
   else{
    sparks(bx,by,bw*.56,strike,'#ffd054');
    if(strike<.46)for(let s of [-1,1]){
     const dl=(.17+.3*ease(0,.22,strike))*bw;
     ray(bx-s*dl,by-dl*.6,bx+s*dl,by+dl*.6,unit*.012,'#89dfff',1-strike/.46,ct)
    }
   }
  }
  vfx.impactLayer();
  world.foreground();
  // Ember trails at different depths and loose feathers in the foreground.
  x.save();x.globalCompositeOperation='lighter';
  for(let i=0;i<(calm()?24:102);i++){
   const d=1+(i%5)*.28,k=(i*.417+ct*.048*d)%1,px=(i*.618%1)*W+sin(i+ct*.8)*unit*.052,py=(1-k)*H;
   x.globalAlpha=.83*sin(PI*k);x.fillStyle=i%3?'#ff873f':'#fff1ae';
   x.beginPath();x.ellipse(px,py,d*.68,d*(1.38+jump*4),.33+.25*sin(ct+i),0,TAU);x.fill()
  }
  x.restore();
  for(let j=0;j<10;j++){
   const v=(j*.47+ct*(.048+.003*j))%1,fx=W*(j*.618%1)+unit*.097*cos(ct*.65+4*j),fy=H*v;
   x.save();x.translate(fx,fy);x.rotate(ct*.82+j);const sz=(.46+(j%4)*.3)*unit*.001;
   x.scale(sz,sz*(.6+.38*sin(ct*2+j)));x.globalAlpha=.76*sin(v*PI);x.fillStyle='#fff3cc';
   x.beginPath();x.moveTo(-18,5);x.quadraticCurveTo(0,-14,17,-2);x.quadraticCurveTo(2,-4,-18,5);x.fill();x.restore()
  }
 }
 function text(str,a,b,size,col,weight=700){
  x.save();x.textAlign='center';x.textBaseline='middle';x.font=weight+' '+size+'px system-ui,sans-serif';
  x.shadowBlur=5;x.shadowColor='#100718';x.shadowOffsetY=1;x.fillStyle=col;x.fillText(str,a,b);x.restore()
 }
 function skip(){
  const w=78,h=32,a=W-w-14,b=14;SKIP={x:a,y:b,w,h};
  x.beginPath();x.roundRect(a,b,w,h,16);x.fillStyle='#130e20c9';x.fill();stroke('#fddc94',1,.56);
  text('ข้าม  »',a+w/2,b+17,14,'#fff2cf')
 }
 function linesOf(str,limit){
  const parts=typeof Intl.Segmenter==='function'?Array.from(new Intl.Segmenter('th',{granularity:'word'}).segment(str),s=>s.segment):Array.from(str);
  const lines=[];let line='';
  for(const s of parts){if(line&&x.measureText(line+s).width>limit){lines.push(line.trim());line=''}line+=s}
  lines.push(line.trim());return lines
 }
 const lineCache=new Map();
 function captions(dt){
  const d=P.dlg;if(!d)return;
  const [id,s]=d.L[d.i],who=SPK[id],gold=id==='dem'?'#ff9978':'#ffdb80';
  const size=min(21,max(14,min(W/31,H/37))),lh=size*1.55;
  x.save();x.font='600 '+size+'px system-ui,sans-serif';
  const key=W+'_'+H+s;
  if(!lineCache.has(key))lineCache.set(key,linesOf(s,min(W-42,870)));
  const lines=lineCache.get(key),height=lines.length*lh+64;
  const shade=x.createLinearGradient(0,H-height-74,0,H);
  shade.addColorStop(0,'#08061100');shade.addColorStop(.52,'#090715e6');shade.addColorStop(1,'#05050afc');
  x.fillStyle=shade;x.fillRect(0,H-height-74,W,height+74);
  const y=H-height+10;
  if(who[0])text(who[0],W/2,y-4,max(13,size*.88),gold);
  else{
   const wid=min(150,W*.28);
   x.beginPath();x.moveTo(W/2-wid,y);x.lineTo(W/2-12,y);x.moveTo(W/2+12,y);x.lineTo(W/2+wid,y);stroke('#e5bf74',1,.62);
   text('✦',W/2,y+1,16,gold)
  }

  for(let i=0;i<lines.length;i++){
   x.globalAlpha=ease(0,.32,pose.u+.04);
   text(lines[i],W/2,y+lh*(i+1),size,'#fff9eb',600)
  }
  d.ch=s.length;
  x.globalAlpha=.83;
  text(P.ph==='intro'&&d.i===3?'แตะเพื่อเข้าสู่การต่อสู้  ›':'แตะเพื่อไปต่อ  ›',W/2,H-22,13,gold,600);x.restore()
 }
 function controls(t){
  const lo=lay();BTN=lo.L;
  const jx=JOY.id<0?lo.jx:JOY.ox,jy=JOY.id<0?lo.jy:JOY.oy,r=lo.jr;
  x.save();x.fillStyle='#10112591';x.beginPath();x.arc(jx,jy,r,0,TAU);x.fill();
  circle(jx,jy,r,'#cfa668',2,.79);circle(jx,jy,r*.8,'#ffedbe',1,.46);
  for(let i=0;i<4;i++)text('✦',jx+r*.9*cos(i*PI/2),jy+r*.9*sin(i*PI/2),12,'#ffe6a1');
  const a=jx+JOY.dx*r*.51,b=jy+JOY.dy*r*.51;
  const stick=x.createRadialGradient(a-r*.14,b-r*.15,2,a,b,r*.43);stick.addColorStop(0,'#ffe2a2');stick.addColorStop(1,'#804518');
  x.fillStyle=stick;x.beginPath();x.arc(a,b,r*.41,0,TAU);x.fill();circle(a,b,r*.41,'#ffdb93',1.6);
  for(let i=0;i<8;i++){
   const [px,py,br]=BTN[i],k=SK[i],u=cds[i]/k.cd;
   x.save();x.beginPath();x.arc(px,py,br,0,TAU);x.clip();
   x.drawImage(art.skills,i%4*192,Math.floor(i/4)*192,192,192,px-br,py-br,2*br,2*br);
   if(u>0){x.beginPath();x.moveTo(px,py);x.arc(px,py,br,-PI/2,TAU*u-PI/2);x.closePath();x.fillStyle='#040213cf';x.fill();
    text(Math.ceil(cds[i]),px,py+1,br*.76,'white')}
   x.restore();
   circle(px,py,br,'#100a19',5);circle(px,py,br,u>0?'#83727d':'#efcb87',2.2);
   if(i===7)circle(px,py,br+4,'#ffe093',2,.63+.28*sin(t*3));
   {x.fillStyle='#1d1023';x.beginPath();x.arc(px+br*.76,py-br*.76,10,0,TAU);x.fill();text(i+1,px+br*.76,py-br*.76,12,'#ffe6b9')}
  }
  x.restore();
  const w=min(570,W-124),cx=W/2-(W<710?36:0),cy=37,l=cx-w/2;
  x.fillStyle='#110919e0';x.beginPath();x.roundRect(l-4,cy-3,w+8,15,5);x.fill();
  const f=cl(P.dsp/HPM),g=x.createLinearGradient(l,0,l+w,0);
  g.addColorStop(0,wrath.phase()?'#472bbd':'#94123f');g.addColorStop(1,wrath.phase()?'#38e8fd':'#ff5643');x.fillStyle=g;x.fillRect(l,cy,w*f,9);
  x.strokeStyle='#edba80';x.lineWidth=1;x.strokeRect(l,cy,w,9);
  for(let i=1;i<6;i++){x.fillStyle='#23091bad';x.fillRect(l+w*i/6,cy,2,9)}
  text(wrath.phase()?'นิฮิลอธ  ·  ร่างคราสคลั่ง':'นิฮิลอธ  ·  ปฐมอสูรแห่งต้นกำเนิด',cx,21,W<520?13:16,'#ffe8c4');
  text(Math.round(P.dsp).toLocaleString()+'     ◆     '+max(0,Math.ceil(60-P.ft))+' วิ',cx,61,13,'#fff1d7');
  if(P.combo&&P.comboT>0){
   const crit=t<critUntil,cx=W-69;
   x.save();x.globalAlpha=cl(P.comboT*3);
   text(P.combo+' HIT',cx,86,16,'#ffdb81',900);
   text(damage.toLocaleString(),cx,108,crit?19:16,crit?'#ffba43':'#fffceb',900);
   if(crit)text('CRITICAL!',cx,129,13,'#ff9a71',900);
   x.restore()
  }
  if(P.tip){
   const label=W>720?'WASD  บิน     •     1 – 8  ใช้สกิล':'ลากซ้ายเพื่อบิน  ·  แตะสกิลด้านขวา';
   const y=H>550?min(H*.735,BTN[6][1]-BTN[6][2]-21):H*.65;
   const width=min(242,W*.76);
   x.fillStyle='#100d25ba';x.beginPath();x.roundRect((W-width)/2,y-16,width,32,16);x.fill();
   text(label,W/2,y,W>720?16:13,'#fff6d3')
  }
  if(P.ban?.t>0){
   const fs=min(21,W/21),a=W*.5,b=W>720?H*.765:min(H*.68,BTN[6][1]-BTN[6][2]-fs-6);
   x.save();x.font='900 '+fs+'px system-ui,sans-serif';
   const w=x.measureText(P.ban.n).width+52;
   x.globalAlpha=cl(P.ban.t*4);
   const tint=x.createLinearGradient(a-w*.68,0,a+w*.68,0);
   tint.addColorStop(0,'#100c2600');tint.addColorStop(.22,'#100c26d5');tint.addColorStop(.78,'#100c26d5');tint.addColorStop(1,'#100c2600');
   x.fillStyle=tint;x.fillRect(a-w*.68,b-fs,w*1.36,2*fs);
   text(P.ban.n,a,b,fs,'#ffe7ab',900);
   for(const side of [-1,1])text('✦',a+side*(w/2-11),b,13,P.ban.c);
   x.restore()
  }
 }
 function ui(t,dt){
  x.save();const g=x.createLinearGradient(0,0,0,H);
  g.addColorStop(0,'#080411bd');g.addColorStop(.15,'#07051100');g.addColorStop(.69,'#09021500');g.addColorStop(1,'#07051593');
  x.fillStyle=g;x.fillRect(0,0,W,H);
  if(P.ph==='fight'){vfx.portrait();controls(t)}
  if(!P.fin)skip();captions(dt);x.restore()
 }
 return {wrath,finale,clash,stage,boss,hero,ui,loading,mixSound,stop,on:()=>enabled,flash:()=>calm()?.04:vfx.age(4)<2?.045:.15,
   hit:(value,big)=>{actors.hit(big);damage=P.combo===1?value:damage+value;if(big)critUntil=P.t+.65},
   fallback:combat.fallback,event:combat.event,replace:vfx.replace,
   cast:i=>{skill=i;castAt=P.t;combat.cast(i);vfx.cast(i)},attack:k=>{atk=P.t;combat.attack(k)}}
})();
