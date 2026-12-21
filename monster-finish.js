// Runs in the game's existing canvas loop. Coordinates on the battlefield
// are in map units. After contact the head and its stain stay on the glass.
const monsterFinish=(()=>{
 const tau=Math.PI*2,clamp=n=>Math.min(1,Math.max(0,n));
 const dark='#41081c',blood='#a50d28',wet='#ec2636',shine='#ff9381';
 const reduced=typeof matchMedia==='function'?matchMedia('(prefers-reduced-motion: reduce)'):null;
 const bodies=[],handled=new WeakSet(),receipts=[];
 // One cosmetic number per hit. Zero is untagged (old clients, NPC kills).
 // Keep the host's choice independent of each viewer's graphics settings.
 const styles=['Blade','Arrow','Fire','Ice','Shade','Light'];
 const kills=new WeakMap(),dots=new WeakMap();
 function valid(code){return Number.isInteger(code)&&code>0&&code<=styles.length*16?code:0}
 function encode(m,ck){
  if(m.t<0||m.t>2)return 0;
  const i=me.cls==='melee'?0:me.cls==='archer'?1:me.cls==='mage'?(ck==='frost'?3:2):
   me.cls==='assn'?4:me.cls==='sup'?5:-1;
  if(i<0)return 0;
  const sector=Math.round(Math.atan2(m.y-me.y,m.x-me.x)*16/tau);
  return 1+i*16+(sector&15)
 }
 function hit(m,d,ck){
  const code=encode(m,ck);
  if(isHost())dmgMon(m.id,d,code,uid);
  else hitBuf.push(code?[m.id,Math.round(d),0,0,0,code]:[m.id,Math.round(d)])
 }
 function record(m,d,code,owner){
  if(m.hp>0&&d>=m.hp&&m.t<3)kills.set(m,{code:valid(code),owner})
 }
 function trackDot(m,v,code,owner){if(v>0&&v>=(m.dotD||0))dots.set(m,{code:valid(code),owner})}
 function recordDot(m){const hit=dots.get(m);record(m,m.dotD,hit?.code,hit?.owner)}
 function codeOf(m){return kills.get(m)?.code||0}
 function ownerOf(m){
  if(m.pv||m.wb||m.mir||m.dum||m.gone||m.wsp||m.hg||m.mr||m.ank)return '';
  return kills.get(m)?.owner||''
 }
 let shot=null,nextShot=0,tracking=null,zone=-1;
 function clear(){bodies.length=receipts.length=0;shot=null;nextShot=0;zone=curMap}
 // A remote one-hit kill can remove an enemy between two world snapshots.
 // Remember the nearby XP event only to confirm a disappearing, visible mob.
 function confirm(x,y,type,id,code){
  if(!CFGV.finish||!(type>=0&&type<3)||!Number.isFinite(x+y))return;
  if(curMap!==zone)clear();
  if(receipts.length===48)receipts.shift();
  receipts.push({x,y,type,id,code:valid(code),at:performance.now()})
 }
 function confirmed(m,now){
  let best=-1,dist=32*32;
  for(let i=receipts.length-1;i>=0;i--){
   const e=receipts[i];
   if(now-e.at>400)break;
   if(m.t!==e.type)continue;
   if(e.id!=null){
    if(m.id===e.id){best=i;break}
    continue
   }
   const d=((m.tx??m.x)-e.x)**2+((m.ty??m.y)-e.y)**2;
   if(d<dist){dist=d;best=i}
  }
  if(best<0)return false;
  const [receipt]=receipts.splice(best,1);
  kills.set(m,{code:receipt.code});return true
 }
 function oval(c,x,y,w,h,color,a=0){
  c.fillStyle=color;c.beginPath();c.ellipse(x,y,w,h,a,0,tau);c.fill()
 }
 function poly(c,p,col){
  c.beginPath();c.moveTo(p[0],p[1]);
  for(let i=2;i<p.length;i+=2)c.lineTo(p[i],p[i+1]);
  c.closePath();
  if(col){c.fillStyle=col;c.fill()}
 }
 // Capture eye positions only during the one offscreen pose, including
 // the original renderer's mirroring, hovering and per-species scale.
 function eye(x,y){
  const t=g.getTransform(),p=tracking;
  p.points.push([(x*t.a+y*t.c+t.e)/p.unit-2.5,(x*t.b+y*t.d+t.f)/p.unit-3.5])
 }
 function pose(m,r,now,unit,detach=true,style){
  const body=document.createElement('canvas');
  body.width=body.height=unit*5;
  const c=body.getContext('2d'),q=unit/r,points=[],old=MPC.base,blur=EYEBLUR;
  c.setTransform(q,0,0,q,2.5*unit,3.5*unit);
  tracking={unit,points};EYEBLUR=1;
  try{
   mpcRender(c,{...m},m._an?.ck??(now/1000+m.id*.37),m.fx||1,0,0,[unit*2.5,unit*3.5,q])
  }finally{tracking=null;MPC.base=old;EYEBLUR=blur}
  if(!detach){
   if(style==='Ice'||style==='Fire'||style==='Light'){
    c.setTransform(1,0,0,1,0,0);
    c.globalCompositeOperation='source-atop';
    c.fillStyle=style==='Ice'?'#72e1ffae':style==='Fire'?'#380e12ac':'#fff5b6ba';
    c.fillRect(0,0,body.width,body.height)
   }
   return {body}
  }
  // Some spirits have no eyes. Their magic core takes the place of a head.
  const p=points[0]||[0,m.t===1?-1:-.55],b=points[1]||p;
  const x=(p[0]+b[0])/2,y=(p[1]+b[1])/2;
  // The reef creature in theme 40 has a single small eye on a long stalk.
  const stalk=m.t===2&&bTheme()===40;
  const size=stalk?.24:Math.max(m.t===1?.51:.45,Math.min(.91,.38+Math.abs(p[0]-b[0])*.64));
  const hx=x-Math.sign(x)*size*.19,hy=y+size*.12;
  const head=document.createElement('canvas');
  head.width=head.height=Math.ceil(unit*size*3.2);
  const h=head.getContext('2d'),u=head.width/3.2;
  h.setTransform(u,0,0,u,u*1.6,u*1.6);
  // One mask cuts both images. The original face never remains on the torso.
  const mask=[-1.23,-1.72,-1.09,-.35,-1,.32,-.82,.64,-.58,.53,-.38,.83,-.16,.71,.07,.91,.31,.7,.63,.82,.9,.49,1.07,.16,1.25,-1.72];
  h.save();poly(h,mask);h.clip();
  h.drawImage(body,(-2.5-hx)/size,(-3.5-hy)/size,5/size,5/size);h.restore();
  c.setTransform(unit*size,0,0,unit*size,unit*(2.5+hx),unit*(3.5+hy));
  poly(c,mask);c.clip();c.clearRect(-1.6,-1.75,3.2,3.35);
  return {body,head,hx,hy,size}
 }
 // Generate the spray once per kill. No extra calls to combat or loot RNG.
 function spray(R,n){
  const drops=[];
  for(let i=0;i<n;i++){
   const a=(i+R())/n*tau;
   drops.push({x:Math.cos(a),y:Math.sin(a),dist:.56+R()*1.38,w:.018+R()**3*.084,
    fall:R(),h:.26+R()*.76,ink:[dark,blood,wet,blood][i%4]})
  }
  return drops
 }
 function stain(c,drops,amount,time,glass){
  c.save();c.scale(amount,amount);
  // Rounded edges and thin radial tails, with darker, thicker clots.
  const last=drops[drops.length-1];
  let px=last.x*(.51+last.fall*.5),py=last.y*(.51+last.fall*.5);
  c.beginPath();c.moveTo(px,py);
  for(const d of drops){
   const len=.51+d.fall*.5,nx=d.x*len,ny=d.y*len;
   const reach=d.h>.61?d.dist*1.26:.76+d.w;
   c.quadraticCurveTo((px+d.x)*reach*.55,(py+d.y)*reach*.55,nx,ny);
   px=nx;py=ny
  }
  c.closePath();
  const red=c.createRadialGradient(-.17,-.24,0,0,0,1.34);
  red.addColorStop(0,dark);red.addColorStop(.48,'#8a0b20');red.addColorStop(1,'#da1225');
  c.fillStyle=red;c.fill();
  for(const d of drops){
   if(d.h<.72)continue;
   const w=d.w*.49,l=d.dist*.95;
   poly(c,[d.x*.42-d.y*w,d.y*.42+d.x*w,d.x*l,d.y*l,d.x*.53+d.y*w,d.y*.53-d.x*w],blood);
   oval(c,d.x*l,d.y*l,w*1.8,w,blood,Math.atan2(d.y,d.x))
  }
  for(const d of drops){
   const x=d.x*d.dist,y=d.y*d.dist,w=d.w;
   oval(c,x,y,w*(1+d.h),w,d.ink,Math.atan2(y,x));
   if(d.h>.59)oval(c,x-w*.23,y-w*.45,w*.5,w*.22,shine);
   if(glass&&d.y>0&&d.h>.46){
    const len=clamp(time*1.3-d.fall*.45)**1.55*(d.h+.55),end=y+len;
    if(len>0){
     const z=w*.76;
     poly(c,[x-z,y,x+z,y,x+z*.47,end,x-z*.47,end],blood);
     oval(c,x,end,z*.8,z*1.32,dark);
     oval(c,x-z*.14,end-z*.4,z*.4,z*.7,wet)
    }
   }
  }
  c.restore()
 }
 function face(c,q,x,y,r,rot,squash){
  c.save();c.translate(x,y);c.rotate(rot);c.scale(r*(1+squash),r*(1-squash));
  poly(c,[-.54,.28,-.32,.88,-.2,.77,-.12,1.14,.02,.73,.23,.95,.37,.58,.57,.33],dark);
  oval(c,0,.57,.43,.21,blood);
  oval(c,.17,.63,.15,.085,wet);
  c.drawImage(q.head,-1.6,-1.6,3.2,3.2);
  oval(c,-.12,1.08,.048,.085,wet);
  c.restore()
 }
 // Arms, wings, torso and legs in local sprite units.
 const cuts=[
  [-.81,-.14,[-2.5,-3.5,-.62,-3.5,-.41,-.26,-.55,.32,-2.5,1.5]],
  [.81,-.14,[.62,-3.5,2.5,-3.5,2.5,1.5,.55,.32,.41,-.26]],
  [-.32,.61,[-2.5,1.5,-.55,.32,-.06,.16,.06,1.5]],
  [.32,.61,[.06,1.5,-.06,.16,.55,.32,2.5,1.5]],
  [0,-.27,[-.62,-3.5,.62,-3.5,.41,-.26,.55,.32,-.06,.16,-.55,.32,-.41,-.26]]
 ];
 function spawn(m){
  if(!CFGV.finish||!me.cls||m.t<0||m.t>2||m.pv||m.wb||m.mir||m.dum||m.gone)return false;
  // These are scene props with their own rendering outside drawMon.
  if(m.wsp||m.hg||m.mr||m.ank)return false;
  if(handled.has(m))return true;
  if(curMap!==zone)clear();
  const now=performance.now(),lite=LOWQ||LITEQ,calm=reduced?.matches;
  const heroDist=Math.hypot(m.x-me.x,m.y-me.y);
  const code=codeOf(m),style=styles[Math.floor((code-1)/16)];
  const angle=code?((code-1)%16)*tau/16:Math.atan2(m.y-me.y,m.x-me.x);
  const dir=code?(Math.cos(angle)<-1e-6?-1:1):(m.x>=me.x?1:-1);
  const physical=!style||style==='Blade'||style==='Arrow'||style==='Shade';
  const fly=physical&&CFGV.finish===2&&!calm&&now>=nextShot&&heroDist<265&&!(me.down>0)&&ov.hidden&&!document.hidden;
  const R=rng((m.id|0)*40503^(now|0));
  const r=MT[m.t].r,scale=(m.el?m.nm?1.5:1.3:1)*(shOf(m)?1.35:1)*szOf(m);
  const radius=r*scale;
  const force=calm?.28:m.el||m._hcr>1?1.3:1;
  const cap=lite?3:9;
  // Limit sprite work on a large area kill. Extra targets use the original fall.
  if(bodies.length>=cap&&now-bodies[0].born<180){handled.add(m);return false}
  const art=pose(m,r,now,fly?(lite?52:98):lite?18:32,!style||style==='Shade'||fly,style);
  const q={...art,r:radius,x:m.x,y:m.y+r*.85-radius*.85,born:now,dir,fly,force,style,angle,
   calm,lite,drops:spray(R,lite?12:28),splinters:[],life:calm?.76:lite?1.2:1.88};
  if(!style)for(let i=0;i<cuts.length+(fly?0:1);i++){
   const left=i%2?-1:1;
   const vx=(i===4?0:-left*(.7+R()*.65))+dir*(.4+R()*.25);
   q.splinters.push({vx,vy:(R()-.5)*1.35,h:(i===5?1.65:.55+R()*.8),spin:(2+R()*6)*left,land:.36+R()*.19})
  }
  if(fly){
   shot={q,hit:false,drops:spray(R,lite?23:49),side:dir,top:.31+.082*R()};
   nextShot=now+(lite?3500:2400)
  }
  while(bodies.length>=cap)bodies.shift();
  bodies.push(q);handled.add(m);
  if(heroDist<350)sfx(style?'fin'+style:'rend');
  return true
 }
 // Class effects share the existing pose, seeded particles and lifetime.
 // All distances below are in units of one scaled monster radius.
 const ease=f=>f*(2-f);
 const sprite=q=>g.drawImage(q.body,-2.5,-3.5,5,5);
 function glow(x,y,r,color){
  const fill=g.createRadialGradient(x,y,0,x,y,r);
  fill.addColorStop(0,color);fill.addColorStop(1,color.slice(0,7)+'00');
  oval(g,x,y,r,r,fill)
 }
 function glint(x,y,w,col){
  poly(g,[x,y-w,x+w*.16,y-w*.18,x+w*.72,y,x+w*.16,y+w*.18,
   x,y+w,x-w*.16,y+w*.18,x-w*.72,y,x-w*.16,y-w*.18],col)
 }
 function slash(q,t,angle,purple){
  const k=clamp(t/.3);
  if(t<0||k===1||q.calm)return;
  g.save();g.scale(q.dir,1);g.translate(0,-.32);g.rotate(angle);
  g.globalAlpha*=(1-k)**.65;
  const x=2.6+2.2*ease(k);
  for(const [w,c] of [[.82,purple?'#811aff57':'#f741105c'],[.4,purple?'#c075ff':'#ff9d20'],[.15,'#fffee6']]){
   g.fillStyle=c;g.beginPath();g.moveTo(-3.5,0);
   g.quadraticCurveTo(.25,-w*1.44,x,0);g.quadraticCurveTo(-.3,w*.57,-3.5,0);g.fill()
  }
  glint(x*.41,0,.77*(1-k),'#fffcd2');g.restore()
 }
 function split(q,t){
  // Matching half planes leave a single diagonal wound, even facing left.
  const slope=q.dir*.78;
  for(const side of [-1,1]){
   const p=clamp(t/(side<0?.56:.41)),u=clamp((t-.56)/.17);
   const x=(q.dir*.54+side*1.45)*ease(p)*q.force;
   const h=side<0?1.42:.48;
   const y=.57*p-q.force*(4*p*(1-p)*h+.98*u*(1-u));
   oval(g,x,.85,.71,.16,'#29091473');
   g.save();g.translate(x,y);g.rotate(side*(1.8*p+.18*u)*q.force);
   poly(g,[-2.5,-.32+2.5*slope,2.5,-.32-2.5*slope,2.5,side*4,-2.5,side*4]);g.clip();
   sprite(q);
   g.translate(0,-.32);g.rotate(-Math.atan(slope));
   oval(g,0,0,.87,.21,dark);oval(g,.1,0,.63,.12,wet);
   g.restore()
  }
  slash(q,t,-.662,false)
 }
 function pierce(q,t){
  const k=clamp(t/.39),z=ease(k),dx=Math.cos(q.angle),dy=Math.sin(q.angle);
  const len=z*2.38*q.force,x=len*dx,y=len*dy,b=clamp((t-.39)/.2);
  oval(g,x,y+.89,.93,.22,'#24051491');
  g.save();g.translate(x,y+.46*k-(k*(1-k)*3.2+b*(1-b)*.65)*q.force);
  g.rotate(q.dir*z*1.48*q.force);sprite(q);g.restore();
  const p=clamp(t/.47);
  if(p===1||q.calm)return;
  g.save();g.translate(0,-.32);g.rotate(q.angle);
  g.translate(.86+5.7*p,0);g.globalAlpha*=clamp((1-p)*2.2);
  for(const s of [-1,1]){
   poly(g,[-.38,0,-2.4,s*.27,-6.2,s*.31,-2.25,s*.11],'#4ef9dc85');
   poly(g,[-.8,0,-3,s*.09,-5,0],'#d7fffb')
  }
  glow(-.25,0,1.28,'#39ffd6e8');
  poly(g,[-2.9,-.063,0,-.063,0,.063,-2.9,.063],'#29413a');
  poly(g,[-2.9,-.027,0,-.027,0,.027,-2.9,.027],'#ffc76b');
  for(const s of [-1,1]){
   poly(g,[-2,0,-2.38,s*.23,-3.08,s*.26,-2.72,0],s<0?'#6effcd':'#00a19c');
   poly(g,[.45,0,-.37,s*.29,-.2,0],s<0?'#ffffff':'#53f5ec')
  }
  g.restore()
 }
 function behead(q,t){
  const p=clamp(t/.48),f=ease(p),x=q.dir*f*.96*q.force;
  for(let i=q.lite?0:2;i>=0;i--){
   g.save();g.translate(x-i*q.dir*q.force*(1-f),p*.56-p*(1-p)*1.7*q.force);
   g.rotate(p*q.dir*1.68*q.force);
   if(i)g.globalAlpha*=.28*(1-f);
   oval(g,q.hx,q.hy+.28,.37,.19,blood);sprite(q);g.restore()
  }
  if(!q.fly){
   const a=clamp(t/.59),u=clamp((t-.59)/.22);
   const hx=q.hx+q.dir*(ease(a)*2.35+u*.56)*q.force;
   const hy=q.hy*(1-a)+.65*a-(a*(1-a)*8.5+u*(1-u)*1.93)*q.force;
   oval(g,hx,.89,.54,.13,'#2c051a80');
   face(g,q,hx,hy,q.size,(a+u*.18)*6.7*q.dir*q.force,.35*u*(1-u))
  }
  slash(q,t,-.36,true);slash(q,t-.064,.38,true)
 }
 function physical(q,t){
  const arrow=q.style==='Arrow',len=arrow?ease(clamp(t/.4))*1.15*q.force:0;
  g.save();g.translate(len*Math.cos(q.angle),.84+len*Math.sin(q.angle));
  if(arrow)g.rotate(q.angle);
  g.scale(1.46+len,.57);stain(g,q.drops,.15+.85*ease(clamp(t*3.5)),t,false);g.restore();
  if(arrow)pierce(q,t);
  else if(q.style==='Shade')behead(q,t);
  else split(q,t);
  for(const d of q.drops){
   const f=clamp(t/(.24+d.h*.39)),z=ease(f)*q.force;
   const dx=arrow?2.5*Math.cos(q.angle):q.dir*.8,dy=arrow?2.5*Math.sin(q.angle):0;
   const x=z*(dx+d.x*d.dist*2.1),y=f*1.2-.35+z*(dy+d.y*d.dist)-q.force*10*d.h*f*(1-f);
   oval(g,x,y,(d.w+.02)*(2.7-f),d.w+.01,d.ink,Math.atan2(d.y+6*(f-.45),d.x+dx*.45))
  }
 }
 function burn(q,t){
  const k=clamp(t/.85),h=clamp((1.05-t)*1.8);
  oval(g,0,.87,1.36,.42,'#210e19a6');
  for(const d of q.drops){
   const x=d.x*d.dist*.79,y=.85+d.y*d.dist*.26;
   oval(g,x,y,d.w*2.3+.07,d.w+.04,d.fall>.53?'#2e1720':'#50312b')
  }
  if(k<1){
   g.save();g.beginPath();g.rect(-2.5,-3.5,5,5-5*k);g.clip();sprite(q);g.restore()
  }
  if(h>0){
   glow(0,-.25,2.55*h,'#ff5300d9');
   for(let i=0;i<(q.lite?5:9);i++){
    const d=q.drops[i],s=Math.sin(23*t+i*13),x=1.28*d.x*(i%2?1:.57);
    const y=.98-1.5*k*k,h0=(1.6+1.35*d.h+.42*s)*h;
    g.save();g.translate(x,y);g.scale(h*d.dist*.39,h0);
    for(const [w,c] of [[1,'#e52d10e0'],[.77,'#ff8816'],[.48,'#ffed61'],[.24,'#fffbd8']]){
     g.beginPath();g.moveTo(0,0);
     g.bezierCurveTo(-1.8*w,-.1*w,.27*w,-.5*w,s*.55,-w);
     g.bezierCurveTo(-.14*w,-.63*w,1.83*w,-.19*w,0,0);g.fillStyle=c;g.fill()
    }
    g.restore()
   }
  }
  for(const d of q.drops){
   const f=clamp((t-d.fall*.37)/(.57+d.h*.72));
   if(f<=0||f>=1)continue;
   const x=d.x*d.dist*(.64+f*q.force)+.19*Math.sin(f*11+d.h*29);
   const y=.66-f*(2+3.1*q.force*d.h);
   const w=(d.w+.045)*(1-f*.38);
   oval(g,x,y,w,w*1.97,f>.73?'#382639da':d.h>.62?'#fff184':'#ff7014',d.y*.58)
  }
 }
 function crystal(x,y,w,h,a){
  g.save();g.translate(x,y);g.rotate(a);g.scale(w,h);
  poly(g,[0,-1,1,-.17,.36,.81,-.04,1,-.91,.43,-1,-.22],'#337ad6');
  poly(g,[0,-1,1,-.17,.1,.15,-1,-.22],'#b2f9ff');
  poly(g,[0,-1,.09,.16,-.91,.43,-1,-.22],'#56ccff');
  poly(g,[1,-.17,.36,.81,-.04,1,.09,.16],'#81efff');
  poly(g,[0,-1,1,-.17,.7,-.27,.02,-.71,-1,-.22],'#f6ffff');
  g.restore()
 }
 function freeze(q,t){
  const age=t-.23;
  oval(g,0,.85,1.61,.49,'#508dc8a8');
  if(age<0){
   glow(0,-.33,2.15,'#90faffed');sprite(q);
   g.save();g.globalAlpha*=.53+clamp(t/.23)*.28;
   crystal(0,-.4,1.18,1.92,0);
   crystal(-.85,.06,.46,1.19,-.54);crystal(.85,.22,.38,1.02,.57);
   g.restore();glint(.3,-1.43,.39,'#ffffff');return
  }
  const k=clamp(age/.31);
  if(k<1){
   g.save();g.globalAlpha*=1-k;glow(0,-.3,2.4,'#c2fcffff');
   g.lineWidth=.18*(1-k);g.strokeStyle='#a1f7ff';g.beginPath();
   g.ellipse(0,.61,.77+3.3*k*q.force,.3+k*q.force,0,0,tau);g.stroke();g.restore()
  }
  for(const d of q.drops){
   const land=.31+d.fall*.37,p=clamp(age/land),u=clamp((age-land)/.23);
   const reach=(2.21*ease(p)+u*.24)*q.force;
   const x=d.x*d.dist*(.37+reach);
   const y=(d.y-.53)*(1-p)+.83*p+d.y*reach*.61-(p*(1-p)*8.3+u*(1-u)*1.58)*d.h*q.force;
   const size=(d.w*2.45+.085)*(1-u*.47);
   if(p===1)oval(g,x,.84+d.y*reach*.61,size*1.19,size*.55,'#14518269');
   crystal(x,y,size,size*(1.1+d.h*1.36),d.x*(1+6*p+u));
   if(!q.lite&&d.h>.66)glint(x,y,size*(1+Math.sin(18*age+d.x*5)),'#ffffff')
  }
 }
 function ascend(q,t){
  const p=clamp(t/1.34),k=ease(p),h=clamp((1.47-t)*2);
  if(!h)return;
  g.save();g.globalAlpha*=h;
  const w=1.38*(1-p*.59);
  const beam=g.createLinearGradient(0,-6.5,0,.9);
  beam.addColorStop(0,'#ffef9a00');beam.addColorStop(.8,'#ffc33077');beam.addColorStop(1,'#fffbd5e8');
  poly(g,[-w,.84,-w*.52,-6.5,w*.52,-6.5,w,.84],beam);
  g.save();g.translate(0,.83);g.scale(1,.32);g.rotate(t*1.74);
  for(const r of [1.27,1.62]){
   g.lineWidth=.072;g.strokeStyle='#ffe799';g.beginPath();g.arc(0,0,r,0,tau);g.stroke()
  }
  for(let i=0;i<8;i++){
   g.rotate(tau/8);glint(1.46,0,.35,'#ffffdc')
  }
  g.restore();
  if(t<.55){g.save();g.globalAlpha*=1-t/.55;sprite(q);g.restore()}
  const y=-.33-(.5*k+3.18*p*p)*(q.calm?.3:1);
  glow(0,y,1.89,'#ffcd38e3');
  g.save();g.translate(0,y);g.scale(.65+.35*k,.65+.35*k);
  for(const s of [-1,1]){
   g.save();g.scale(s,1);g.rotate(-.38*Math.sin(k*5));
   for(let i=0;i<4;i++){
    const x=1.76-i*.26,v=-.94+i*.39;
    g.beginPath();g.moveTo(.22,.07);
    g.quadraticCurveTo(.82,v+.43,x,v);
    g.quadraticCurveTo(x-.28,v+.72,.24,.37);
    g.fillStyle=i%2?'#fff4b5':'#ffffea';g.fill()
   }
   g.restore()
  }
  g.beginPath();g.moveTo(-.42,0);g.quadraticCurveTo(-.41,.77,.21,1.13);
  g.quadraticCurveTo(.04,.68,.42,0);g.fillStyle='#fff9ca';g.fill();
  oval(g,0,-.12,.46,.53,'#ffffff');
  oval(g,-.14,-.12,.04,.1,'#cc8c22');oval(g,.14,-.12,.04,.1,'#cc8c22');
  g.strokeStyle='#fff79d';g.lineWidth=.078;g.beginPath();g.ellipse(0,-.85,.5,.13,0,0,tau);g.stroke();
  g.restore();
  for(const d of q.drops){
   const f=clamp((t-d.fall*.36)/(d.h+.63));
   if(f>0&&f<1)glint(d.x*d.dist*(1.1-.43*f),.8-5*f*(q.calm?.37:1),
    (.05+d.w*1.61)*Math.sin(f*Math.PI),'#fffbd1')
  }
  g.restore()
 }
 function drawClass(q,t){
  g.scale(q.r,q.r);
  if(q.style==='Fire')burn(q,t);
  else if(q.style==='Ice')freeze(q,t);
  else if(q.style==='Light')ascend(q,t);
  else physical(q,t)
 }
 function drawBody(q,t){
  const r=q.r,amp=Math.min(22,r)*q.force;
  g.save();
  try{
   g.translate(q.x,q.y);
   g.globalAlpha*=clamp((q.life-t)/.49);
   if(q.style){drawClass(q,t);return}
   g.save();g.translate(0,r*.84);g.scale(r*1.65,r*.68);
   stain(g,q.drops,.21+.79*clamp(t*3.8)**.5,t,false);
   g.restore();
   if(t<.16&&!q.calm){
    const k=t/.16,d=q.dir;
    g.save();g.scale(d,1);g.rotate(-.55);
    g.globalAlpha*=1-k;
    poly(g,[-3*r,0,0,-r*.5,(2+3*k)*r,0,0,r*.35],wet);
    poly(g,[-2.7*r,0,0,-r*.2,(2+3*k)*r,0,0,r*.12],'#ffefbb');g.restore()
   }
   for(const d of q.drops){
    const f=clamp(t/(.25+d.h*.36)),z=1-(1-f)**2;
    const dx=amp*(d.x*d.dist*3+q.dir*1.25),dy=amp*(d.y*d.dist*1.6);
    const x=z*dx,y=r*(f*1.2-.35)+z*dy-amp*4.8*d.h*4*f*(1-f);
    const w=.65+r*d.w;
    if(f<1){
     const a=Math.atan2(dy+amp*12*(f-.46),dx);
     oval(g,x,y,w*(3.5-f*2),w,d.ink,a);
     if(!q.lite)oval(g,x-.4,y-.3,w*1.55,w*.32,wet,a)
    }else oval(g,x,y,w*1.6,w*.69,d.ink)
   }
   for(const [i,p] of q.splinters.entries()){
    const f=clamp(t/p.land),u=clamp((t-p.land)/.19),b=u*(1-u)*4;
    const travel=(f*(2-f)+.14*u)*amp*2.5;
    const [cx,cy,path]=cuts[i]||[q.hx,q.hy];
    const x=r*cx+p.vx*travel,floor=r*.84+p.vy*travel;
    const y=cy*r*(1-f)+floor*f-amp*p.h*(3.7*4*f*(1-f)+b*.77);
    const spin=(f+.28*u)*p.spin*(q.calm?.14:1);
    oval(g,x,floor,r*(.36+f*.22),r*.15,'#24061870');
    if(!path){face(g,q,x,y,r*q.size,spin,.14*b);continue}
    g.save();g.translate(x,y);g.rotate(spin);g.scale(r,r);
    oval(g,0,0,.24,.15,dark);oval(g,-.05,-.03,.16,.09,wet);
    g.translate(-cx,-cy);poly(g,path);g.clip();
    g.drawImage(q.body,-2.5,-3.5,5,5);g.restore()
   }
  }finally{g.restore()}
 }
 function world(now){
  if(zone!==curMap||!CFGV.finish||!me.cls){if(bodies.length||shot)clear();return}
  for(let i=bodies.length-1;i>=0;i--){
   const q=bodies[i],t=(now-q.born)/1000;
   if(t>=q.life)bodies.splice(i,1);
   else if(inView(q.x,q.y,150))drawBody(q,t)
  }
 }
 // combatSpace uses zoomed map coordinates before zmPost restores the HUD.
 // Reserve the landing area from launch so a critical number won't jump
 // between rows when the head makes contact.
 function reserveScreen(occupied){
  if(!shot||CFGV.finish!==2||reduced?.matches||!ov.hidden||document.hidden)return;
  const r=Math.min(66/(ZM.z||1),W*.118,H*.097);
  occupied.push({x:cam.x+W*(shot.side>0?.8:.2),y:cam.y+H*shot.top+2*r,half:r*1.34,height:r*3.52})
 }
 function screen(now){
  if(!shot)return;
  const {q,side,top,drops}=shot,t=(now-q.born)/1000,age=t-.36;
  if(age>=1.18||zone!==curMap||CFGV.finish!==2||reduced?.matches||!me.cls||me.down>0){shot=null;return}
  if(!ov.hidden||document.hidden)return;
  const zoom=ZM.z||1,R=Math.min(66,W*.118,H*.097);
  const x=side>0?W*.8:W*.2,y=H*top;
  g.save();
  try{
   if(age<0){
    const f=clamp(t/.36),speed=f*(2-f),z=f*f*f;
    const x0=(q.x+q.hx*q.r-cam.x)*zoom,y0=(q.y+q.hy*q.r-cam.y)*zoom;
    const px=x0+(x-x0)*speed,py=y0+(y-y0)*speed-Math.min(H*.13,72)*4*f*(1-f);
    const size=q.r*q.size*zoom*(1-z)+R*z;
    for(let j=0;j<4;j++)oval(g,px-side*j*size*.21,py+size*(.4+j*.15),size*(.56-j*.097),size*.19,'#99071eac',-side*.7);
    face(g,q,px,py,size,side*(tau*f+.15),0);
    return
   }
   if(!shot.hit){
    shot.hit=true;
    if(age<.18){sfx('splat');if(CFGV.shk)shk=Math.max(shk,.17)}
   }
   const k=clamp(age/.115),slide=clamp((age-.32)/.86)**2;
   const press=Math.exp(-age*15)*Math.cos(age*34);
   g.globalAlpha*=clamp((1.18-age)/.36);
   g.translate(x,y);g.scale(R,R);
   stain(g,drops,.7+.58*(1-(1-k)**3),age,true);
   if(slide>0)oval(g,0,slide*.65,.52,slide*.92,'#790620ac');
   face(g,q,0,slide*1.68,1.03+.18*press,side*(.15+.31*slide),.29*press)
  }finally{g.restore()}
 }
 function rend(){noise(.074,.17,2800);tone(153,.15,'triangle',.19,43);noise(.145,.13,860,.035)}
 function splat(){tone(99,.23,'sine',.28,29);noise(.1,.24,650);noise(.19,.09,1700,.068);tone(310,.074,'triangle',.065,94,.14)}
 const sounds={
  finBlade(){rend();tone(1350,.26,'triangle',.07,420);noise(.09,.1,5300)},
  finArrow(){tone(1650,.13,'sine',.09,300);noise(.14,.17,4300);tone(134,.19,'triangle',.23,37,.06)},
  finFire(){noise(.58,.31,1050);tone(128,.46,'triangle',.25,32);noise(.27,.1,3400,.2)},
  finIce(){tone(780,.24,'sine',.1,1680);noise(.18,.18,6400,.23);
   for(let i=0;i<5;i++)tone(1800+i*371,.24,'sine',.055,1200+i*260,.23+.025*i)},
  finShade(){noise(.08,.17,4800);tone(890,.15,'triangle',.09,120);noise(.16,.21,1500,.07)},
  finLight(){for(const [i,f] of [523,784,1046,1318].entries())tone(f,.75,'sine',.092,f*1.003,i*.11)}
 };
 return {spawn,confirm,confirmed,encode,hit,record,trackDot,recordDot,codeOf,ownerOf,sounds,
  handled:m=>handled.has(m),world,screen,reserveScreen,clear,rend,splat,eye,get tracking(){return !!tracking}}
})();
