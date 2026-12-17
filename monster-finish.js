// Runs in the game's existing canvas loop. Coordinates on the battlefield
// are in map units. After contact the head and its stain stay on the glass.
const monsterFinish=(()=>{
 const tau=Math.PI*2,clamp=n=>Math.min(1,Math.max(0,n));
 const dark='#41081c',blood='#a50d28',wet='#ec2636',shine='#ff9381';
 const reduced=typeof matchMedia==='function'?matchMedia('(prefers-reduced-motion: reduce)'):null;
 const bodies=[],handled=new WeakSet(),receipts=[];
 let shot=null,nextShot=0,tracking=null,zone=-1;
 function clear(){bodies.length=receipts.length=0;shot=null;nextShot=0;zone=curMap}
 // A remote one-hit kill can remove an enemy between two world snapshots.
 // Remember the nearby XP event only to confirm a disappearing, visible mob.
 function confirm(x,y,type){
  if(!CFGV.finish||!(type>=0&&type<3)||!Number.isFinite(x+y))return;
  if(curMap!==zone)clear();
  if(receipts.length===48)receipts.shift();
  receipts.push({x,y,type,at:performance.now()})
 }
 function confirmed(m,now){
  let best=-1,dist=32*32;
  for(let i=receipts.length-1;i>=0;i--){
   const e=receipts[i];
   if(now-e.at>400)break;
   if(m.t!==e.type)continue;
   const d=((m.tx??m.x)-e.x)**2+((m.ty??m.y)-e.y)**2;
   if(d<dist){dist=d;best=i}
  }
  if(best<0)return false;
  receipts.splice(best,1);return true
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
 function pose(m,r,now,unit){
  const body=document.createElement('canvas');
  body.width=body.height=unit*5;
  const c=body.getContext('2d'),q=unit/r,points=[],old=MPC.base,blur=EYEBLUR;
  c.setTransform(q,0,0,q,2.5*unit,3.5*unit);
  tracking={unit,points};EYEBLUR=1;
  try{
   mpcRender(c,{...m},m._an?.ck??(now/1000+m.id*.37),m.fx||1,0,0,[unit*2.5,unit*3.5,q])
  }finally{tracking=null;MPC.base=old;EYEBLUR=blur}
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
  const mask=[-1.23,-1.55,-1.09,-.35,-1,.32,-.82,.64,-.58,.53,-.38,.83,-.16,.71,.07,.91,.31,.7,.63,.82,.9,.49,1.07,.16,1.25,-1.55];
  h.save();poly(h,mask);h.clip();
  h.drawImage(body,(-2.5-hx)/size,(-3.5-hy)/size,5/size,5/size);h.restore();
  c.setTransform(unit*size,0,0,unit*size,unit*(2.5+hx),unit*(3.5+hy));
  c.globalCompositeOperation='destination-out';poly(c,mask,'#000');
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
  const fly=CFGV.finish===2&&!calm&&now>=nextShot&&heroDist<265&&!(me.down>0)&&ov.hidden&&!document.hidden;
  const dir=m.x>=me.x?1:-1,R=rng((m.id|0)*40503^(now|0));
  const r=MT[m.t].r,scale=(m.el?m.nm?1.5:1.3:1)*(shOf(m)?1.35:1)*szOf(m);
  const radius=r*scale;
  const force=calm?.28:m.el||m._hcr>1?1.3:1;
  const cap=lite?3:9;
  // Limit sprite work on a large area kill. Extra targets use the original fall.
  if(bodies.length>=cap&&now-bodies[0].born<180){handled.add(m);return false}
  const art=pose(m,r,now,fly?(lite?52:98):lite?18:32);
  const q={...art,r:radius,x:m.x,y:m.y+r*.85-radius*.85,born:now,dir,fly,force,
   calm,lite,drops:spray(R,lite?12:28),splinters:[],life:calm?.76:lite?1.2:1.88};
  for(let i=0;i<cuts.length+(fly?0:1);i++){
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
  if(heroDist<350)sfx('rend');
  return true
 }
 function drawBody(q,t){
  const r=q.r,amp=Math.min(22,r)*q.force;
  g.save();
  try{
   g.translate(q.x,q.y);
   g.globalAlpha*=clamp((q.life-t)/.49);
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
 return {spawn,confirm,confirmed,handled:m=>handled.has(m),world,screen,clear,rend,splat,eye,get tracking(){return !!tracking}}
})();
