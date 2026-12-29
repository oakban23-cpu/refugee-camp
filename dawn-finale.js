// Starts on the last OUTRO confirmation. Keep the original EPI and tutorial callback.
const finale=(()=>{
 const key='finale',atlas=art[key]=new Image();
 let hasAtlas=false;
 atlas.onload=()=>{hasAtlas=true};
 atlas.src='/dawn-'+key+'.webp';
 const CUT=1.98,HIT=3.94,BREAK=5.24,REVEAL=8.56;
 const cues=[
  [0,'void',.62,1.18],[.54,'steel',.56,1.56],[.92,'roar',.7,1.64],
  [1.89,'wing',.94,.97],[2.24,'ascend',.63,1.77],[3.17,'lance',.8,1.16],
  [3.6,'wing',.68,1.57],[HIT,'steel',1,.94],[HIT+.03,'blast',.87,1.65],
  [4.31,'glass',.57,1.91],[BREAK,'rift',1.08,.86],[BREAK+.12,'thunder',.6,1.24],
  [6.95,'glass',.36,.81],[7.87,'steel',.23,.69]
 ];
 const ready=im=>im?.complete&&im.naturalWidth>0;
 const span=(t,a,b,c,d)=>ease(a,b,t)*(1-ease(c,d,t));
 let next=0,film,epTime=0,line=-1;
 function fill(c,p=1){
  if(p<=0)return;
  x.save();x.globalAlpha*=cl(p);x.fillStyle=c;x.fillRect(-10,-10,W+20,H+20);x.restore()
 }
 function sprite(right,a,b,w,p){
  if(w<1||p<=0)return;
  if(!hasAtlas){seal(a,b,w*.41,P.t*.15,'#ffdb80',p);star(a,b,w*.4,'#ffffc2',p);return}
  x.save();x.globalCompositeOperation='screen';x.globalAlpha*=cl(p);
  x.drawImage(atlas,right?887:0,0,887,887,a-w*.5,b-w*(right?.48:.514),w,w);x.restore()
 }
 // A blade of light divides the two close-ups vertically on wide screens
 // and horizontally on narrow screens. Anchor the crop on each pair of eyes.
 function faces(t,u){
  const wide=W>H*1.18,k=calm()?1:ease(.84,1.17,t);
  const drift=calm()?0:ease(0,1.93,t);
  const lens=1+.16*drift;
  const cy=H*(.5+(wide?0:.22*k)),cx=W*(.5-(wide?.215*k:0));
  const w=(wide?W*(1.03-.36*k):W*1.48)*lens;
  const h=w*.563;
  fill('#120819');
  if(!wide){
   light(cx,cy,W*1.16,'#874114',.69);
   seal(W*.5,H*.5,W*.83,t*.2,'#ffad41',.42);
   streaks(cx,cy,u,t,.49)
  }
  if(ready(art.eyes)){
   x.drawImage(art.eyes,cx-w*.5,cy-h*.538,w,h);
   if(!wide){
    for(const y of [cy-h*.538,cy+h*.462])ray(0,y,W,y,2.3,'#ffce56',.63,t)
   }
   for(const i of [-.226,.247])star(cx+i*w,cy+.01*h,w*.089,'#ffba23',.46+.46*ease(.22,.77,t))
  }else{
   const size=min(W,H)*1.31;
   x.drawImage(art.hero,1488,0,684,724,cx-size*.56,cy-size*.18,size,size);
   star(cx,cy,u*.15,'#ffdb70',.7)
  }
  if(k>0){
   const mid=wide?W*(1.22-.72*k):H*(-.21+.66*k);
   const a=wide?[mid-H*.15,H]:[0,mid+W*.11],b=wide?[mid+H*.15,0]:[W,mid-W*.11];
   x.save();x.beginPath();x.moveTo(...a);x.lineTo(...b);x.lineTo(W,0);
   if(wide)x.lineTo(W,H);else x.lineTo(0,0);
   x.closePath();x.clip();fill('#240621');
   const dx=W*(wide?.744:.5),dy=H*(wide?.443:.248),size=(wide?W*.88:W*1.3)*lens;
   light(dx,dy,size*.63,'#ad064a',.91);
   if(ready(art.titan)){
    const s=size/626;
    x.drawImage(art.titan,628,670,626,542,dx-313*s,dy-232*s,size,542*s);
    for(const i of [-1,1])star(dx+i*34*s,dy-3*s,size*.069,'#ff3211',.86)
   }else x.drawImage(art.boss,dx-size*.5,dy-size*.23,size,size*.67);
   x.restore();ray(...a,...b,u*.009,'#ffcc64',.96,t)
  }
  const mask=wide?H*.087:H*.055;
  fill('#050313',.15);
  x.fillStyle='#05030b';x.fillRect(0,0,W,mask);x.fillRect(0,H-mask,W,mask);
  fill('#06020e',1-ease(0,.23,t));
  fill('#fff3c8',ease(CUT-.14,CUT,t)*(calm()?.1:.8))
 }
 function streaks(cx,cy,u,t,amount){
  if(calm()||amount<.005)return;
  x.save();x.translate(cx,cy);x.globalCompositeOperation='lighter';
  for(let i=0;i<94;i++){
   const a=i*2.4,p=(i*.369+t*(1+i%4*.32))%1;
   const r=u*(.105+p*p*1.02),l=u*(.015+.21*p*amount);
   x.beginPath();x.moveTo(cos(a)*r,sin(a)*r);x.lineTo(cos(a)*(r+l),sin(a)*(r+l));
   stroke(i%4?'#ffd67e':'#79dfff',.54+i%4*.51,amount*.8*sin(p*PI))
  }x.restore()
 }
 // Each shard carries the part of the frame it came from, rotating independently
 // around its centroid. Sample once at impact, with a bounded texture size.
 function split(cx,cy,u,t){
  if(calm()||t<0||t>1.4)return;
  if(!film){
   film=document.createElement('canvas');
   const scale=min(1,1360/max(W,H));
   film.width=Math.round(W*scale);film.height=Math.round(H*scale);
   film.getContext('2d').drawImage(cv,0,0,film.width,film.height)
  }
  fill('#0a0619',ease(0,.17,t));
  const spoke=(j,k)=>{
   const a=j*TAU/19+.05*sin(j*TAU/19*7);
   const r=k===0?0:k===1?u*(.19+.091*cos(j*TAU/19*5)):hypot(W,H)*1.12;
   return [cx+cos(a)*r,cy+sin(a)*r]
  };
  function piece(a,b,c,id){
   const gx=(a[0]+b[0]+c[0])/3,gy=(a[1]+b[1]+c[1])/3;
   const depth=1+(1+sin(id*321))*.37*t;
   const dist=t*(.43+.41*t+.14*sin(id*89));
   const angle=id%2?-1:1;
   x.save();x.globalAlpha=1-ease(.42,1.18,t);
   x.translate(gx+(gx-cx)*dist,gy+(gy-cy)*dist+u*.19*t*t);
   x.rotate(angle*t*(.28+.54*cos(id*43)));x.scale(depth*cos(t*(.89+id%4*.45)),depth);
   x.translate(-gx,-gy);x.beginPath();x.moveTo(...a);x.lineTo(...b);x.lineTo(...c);x.closePath();x.clip();
   x.drawImage(film,0,0,W,H);
   stroke(id%2?'#ffc54a':'#9dbaff',2+3*t,.8);x.restore()
  }
  for(let i=0;i<19;i++){
   const a=spoke(i,1),b=spoke(i+1,1),c=spoke(i,2),d=spoke(i+1,2);
   piece([cx,cy],a,b,i);piece(a,b,d,i+19);piece(a,d,c,i+38)
  }
 }
 function duel(t,u){
  const wide=ease(.64,1.61,W/H),still=calm(),v=t-HIT;
  const flight=ease(3.17,3.7,t),hold=span(t,3.8,3.94,4.14,4.56);
  const push=still?0:1-ease(CUT,3.28,t);
  const bx=W*lerp(.55,.702,wide),by=H*lerp(.316,.398,wide);
  const ax=W*lerp(.374,.226,wide),ay=H*lerp(.71,.65,wide);
  const d=hypot(bx-ax,by-ay),ang=Math.atan2(by-ay,bx-ax);
  // Pull back, accelerate, hold the point of contact, then carry through.
  const contact=1-u*lerp(.236,.319,wide)*1.08/d;
  const run=-.09*span(t,2.68,3.37,3.47,3.93)+contact*ease(3.44,HIT,t)+(1.62-contact)*ease(4.075,4.67,t);
  const hx=lerp(ax,bx,run),hy=lerp(ay,by,run);
  const h=u*lerp(.236,.319,wide)*(1+.48*push+.17*hold);
  const pan=still?0:ease(3.34,4.44,t);
  const power=span(t,2,2.63,3.9,4.6);
  pose={beat:9,u:t,unit:u,ct:still?0:P.t,bx,by,bw:min(W*1.09,H*.92),ax:hx,ay:hy,ah:h,
   angle:0,jump:flight,flare:flight,power,shield:0,frame:1,face:1,close:.36+push*.45,startX:hx,startY:hy,
   clash:span(t,2,2.68,3.31,3.78),thrust:flight,heading:ang,strike:-1};
  actors.step(P.t);pose.shout=power;pose.recoil=hold;pose.bx=bx;pose.by=by;
  const recoil=still||!CFGV.shk?0:span(v,0,.034,.08,.44);
  x.save();
  const z=1+(still?0:.46*push+.14*hold+.52*pan);
  x.translate(W*.5+sin(t*151)*recoil*8,H*.5+cos(t*179)*recoil*7);x.scale(z,z);
  x.translate(-lerp(lerp(W*.5,hx,push*.56),bx,pan*.78),-lerp(lerp(H*.5,hy,push*.56),by,pan*.77));
  world.paint();fill('#100322',.16+.45*flight);
  seal(bx,by,u*.406,t*.29,'#ff3963',.59);
  boss(t);
  streaks(bx,by,u,t,span(t,3,3.69,3.83,4.21));
  const windup=span(t,2.03,2.49,3.5,3.94);
  seal(hx,hy,h*.79,-t*.46,'#ffc94a',windup*.77);
  light(hx,hy,u*.48,'#ffb314',windup*.32);
  if(flight>0&&t<4.78){
   const length=1.2*hypot(W,H);
   for(let i=-1;i<=1;i++){
    const dy=i*.09*u,dx=-dy*sin(ang);
    ray(hx-length*cos(ang)+dx,hy-length*sin(ang)+dy*cos(ang),hx,hy,
     u*(i?.008:.024),'#ffaf21',flight*(i?.34:.63)*(1-ease(.37,.84,v)),t+i)
   }
  }
  x.save();x.globalAlpha=1-ease(.27,.72,v);
  if(!actors.knight(hy+pose.bob*h*(1-flight))){
   const [a,b,w,r,c,j]=frames[1];x.translate(hx,hy);x.rotate(ang+.65);
   wings(true,h*1.1,.25*sin(t*3.9),1,0);x.drawImage(art.hero,a,b,w,r,-c*w*h/r,-j*h,w*h/r,h)
  }x.restore();
  if(v>=0){
   const l=hypot(W,H)*1.18,k=cl(v*22);
   const px=cos(ang)*l,py=sin(ang)*l;
   ray(bx-px,by-py,bx+px,by+py,u*(.016+.01*hold),'#ffb328',k*(1-ease(.43,1.12,v))*.85,t);
   const fissure=ease(.12,.96,v);
   clash.fracture(bx,by,u*1.33*fissure,t,.94*fissure);
   sparks(bx,by,u*.47,v*1.28,'#ffd65b');
   seal(bx,by,u*(.34-.29*ease(.54,1.32,v)),t*1.83,'#fff591',fissure);
   star(bx,by,u*(.081+.048*fissure),'#ff8831',k);
   light(bx,by,u*.33,'#fff1ae',.24*hold)
  }
  x.restore();
  fill('#fff6dc',still?0:.68*(1-ease(CUT,CUT+.24,t)));
  fill('#0d0421',.38*ease(4.93,BREAK,t))
 }
 function aftermath(t,u){
  const a=t-BREAK,still=calm(),wide=ease(.64,1.61,W/H),settle=ease(.68,2.76,a);
  const scale=still?1:.335;
  const bx=W*(.5+lerp(.05,.202,wide)*scale),by=H*(.5-lerp(.184,.102,wide)*scale);
  const ox=lerp(bx,W*.5,settle),oy=lerp(by,H*.392,settle);
  const spin=still?0:P.t;
  pose={beat:9,u:t,unit:u,ct:spin,ax:ox,ay:oy,bx,by,bw:u,ah:u*.2,startX:ox,power:0,close:0};
  if(!film&&a<.12&&!still)duel(BREAK-.01,u);
  else world.paint();
  split(bx,by,u,a);
  if(a>=1.39)film=null;
  fill('#09051b',.49*ease(.38,1.1,a));
  const size=still?u*.91:u*(.063+.91*(1-Math.exp(-a*2.7))+.82*a*a);
  if(a<2.38){
   const alpha=1-ease(.76,2.18,a);
   sprite(true,ox,oy,size,alpha);
   x.save();x.translate(ox,oy);x.scale(1,.32);x.rotate(-.18);
   circle(0,0,size*.43,'#ffb85a',u*.009,alpha*.78);
   circle(0,0,size*.451,'#fff5bf',u*.002,alpha*.62);x.restore();
   streaks(ox,oy,u,spin,alpha);
   star(ox,oy,u*(.14+.18*ease(.5,1.16,a)),'#ffd270',alpha*.53);
   if(!still)sparks(ox,oy,u*.51,a*1.48,'#ffd685')
  }
  const show=still?ease(1.8,2.65,a):ease(1.85,2.86,a);
  const drop=P.fin||P.dlg?.i===2?1:P.dlg?.i===1?ease(0,1.62,epTime):0;
  const cy=oy+u*.009*sin(spin*2)+drop*H*.087;
  if(show>0){
   const w=u*(.078+.386*show)*(1-.49*drop);
   light(ox,cy,w*.86,'#539bff',.43);
   seal(ox,cy,w*.62,spin*.131,'#ffe092',show*.41);
   seal(ox,cy,w*.75,-spin*.086,'#82caff',show*.32);
   sprite(false,ox,cy,w,show);
   star(ox,cy,w*(.097+.038*sin(spin*3.8)),'#6feaff',show)
  }
  const time=still?1:a;
  for(let i=0;i<(still?18:78);i++){
   const seed=i*.31997%1,rot=i*2.4+spin*.17;
   const r=u*(.07+seed*.79)*(1-ease(.82,2.62,time)*.98+ease(2.63,3.77,time)*.81);
   const px=ox+cos(rot)*r*1.28,py=cy+sin(rot)*r;
   const h=u*(.024+.071*(i*.713%1));
   if(i%6===0&&ready(art.relics)){
    x.save();x.translate(px,py);x.rotate(rot+spin*.91);
    x.globalAlpha=.77*cl(a*1.2)*(1-.84*span(a,1.88,2.67,2.9,3.5));
    x.drawImage(art.relics,792,0,312,624,-h*.25,-h*.5,h*.5,h);x.restore()
   }else light(px,py,u*(.004+.011*seed),'#ffd470',.68+.29*sin(spin*2+i))
  }
 }
 function frame(dt){
  if(!enabled||!P.end)return false;
  if(document.hidden)return true;
  P.endT+=dt;
  const t=P.endT,u=min(H,W*1.54);
  while(next<cues.length&&cues[next][0]<=t){
   const [,name,vol,rate]=cues[next++];combat.clash(name,vol,rate)
  }
  if(t>=REVEAL&&!P.epi){P.epi=1;say(EPI,()=>{P.fin=1;P.finT=0})}
  if(line!==P.dlg?.i){line=P.dlg?.i;epTime=0}
  epTime+=dt;
  x.save();
  if(t<CUT)faces(t,u);
  else if(t<BREAK)duel(t,u);
  else aftermath(t,u);
  const band=H*.072*(1-ease(6.1,8.2,t));
  x.fillStyle='#05030b';x.fillRect(0,0,W,band);x.fillRect(0,H-band,W,band);
  x.restore();
  if(P.epi){pose.u=epTime;captions(dt)}
  if(P.fin){
   P.finT+=dt;fill('#030210',ease(0,1.05,P.finT));
   if(P.finT>1.2)finish()
  }else skip();
  return true
 }
 return {frame}
})();
