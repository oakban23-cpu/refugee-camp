// Composed inside dawn. Timeline events are visual only. SK and HITQ own combat.
const vfx=(()=>{
 const ready={},casts=new Map();
 for(const key of ['vfx','eyes','relics','elements']){
  const im=art[key]=new Image();
  im.onload=()=>ready[key]=true;
  im.src='/dawn-'+key+'.webp'
 }
 const age=i=>P.ph==='fight'&&casts.has(i)?P.t-casts.get(i):Infinity;
 function cast(i){
  if(!enabled||!ready.vfx)return;
  if([1,2,3,5,6].includes(i)&&(!ready.relics||!ready.elements))return;
  casts.set(i,P.t);
  if(!combat.fallback())return;
  try{
   if(i===0){sWhoosh(.45,.12,1700,300,.99);sShing(.13,1.49,0)}
   if(i===1){sShing(.11,.12,-.6);sWhoosh(.35,.23,3500,120,.38,-.35);sCrack(.21,.72,1900)}
   if(i===2)for(let j=0;j<5;j++)sWhoosh(.75,.085,3400,600,.48*j,j%2?.8:-.8);
   if(i===3){sRumble(1.84,.23,0);sWhoosh(.35,.15,2200,80,1.6);sCrack(.17,1.95,740)}
   if(i===5){for(let j=0;j<6;j++)sShing(.08,.175+j*.067,j%2?-.62:.62);sCrack(.19,3.05,2300)}
   if(i===6){sWhoosh(.91,.27,1700,70,2,.67);sRumble(1,.26,2.87)}
   if(i===4){for(let j=0;j<8;j++)sCrack(.057,.05+.13*j,2900-j*180);sRumble(1.45,.22,1.18)}
   if(i===7){sWhoosh(.7,.17,180,4600,.06);sRumble(1.85,.17,.86);sWhoosh(.52,.17,2800,110,2.66);sCrack(.24,3.25,980)}
  }catch(e){}
 }
 // Keep the original lifetime of the gen marker (used by wing recovery).
 const owner={blade:0,xs:0,spear:1,vort:2,fea:2,sun:3,bolt:4,seal:5,met:6,gen:7};
 function replace(f){
  if(!enabled)return false;
  if(f.k==='pil')return casts.has(f.w?5:f.c==='255,190,90'?3:1);
  return casts.has(owner[f.k])
 }
 const box=[[160,4,308,550],[635,0,610,553],[86,563,456,690],[628,561,626,636]];
 function sprite(n,a,b,w,h,r,p,mirror=1){
  if(w<1||h<1||p<.014)return;
  x.save();x.globalCompositeOperation='lighter';x.globalAlpha*=cl(p);
  x.translate(a,b);x.rotate(r);x.scale(mirror,1);
  x.drawImage(art.vfx,...box[n],-w/2,-h/2,w,h);x.restore()
 }
 const env=(t,r,a,b)=>ease(0,r,t)*(1-ease(a,b,t));
 function shade(col,p){
  if(p<.01)return;
  x.save();x.fillStyle=col;x.globalAlpha*=p;x.fillRect(-20,-20,W+40,H+40);x.restore()
 }
 function back(){
  const {bx,by,unit:u,ct}=pose,v=age(7),s=age(4),d=age(0);
  const a=age(1),f=age(2),sun=age(3),seal=age(5),met=age(6);
  if(P.ph!=='fight')return;
  x.save();x.globalAlpha*=1/Math.sqrt(max(1,effects.filter(([i,end])=>age(i)<end).length));
  if(a<1.6)shade('#221035',.62*env(a,.19,.76,1.6));
  if(f<3.42){shade('#011d35',.68*env(f,.25,2.3,3.42));tempest(f,true)}
  if(sun<2.89)shade('#420606',.73*env(sun,.41,1.98,2.89));
  if(seal<3.8){
   const k=env(seal,.43,3.05,3.78),w=min(W*1.26,u*.96)*k;
   shade('#120327',.87*k);stamp(5,bx,by,w,w,-ct*.42,k);
   light(bx,by,u*.54,'#671ffc',.45*k)
  }
  if(met<3.9)shade('#390a0a',.74*env(met,.28,2.89,3.9));
  if(d<2.2)shade('#000927',.41*env(d,.16,1.49,2.2));
  if(s<2.13){
   const k=env(s,.18,1.24,2.13);
   shade('#07052c',k*.81);
   light(bx,by,u*.76,'#4825ff',k*.6,.62);
   for(const side of [-1,1]){
    sprite(2,bx+side*u*.39,H*.14,u*.36,H*.74,side*.58,k*(.39+.1*sin(ct*14)),side);
   }
  }
  if(v<4.12){
   const k=env(v,.48,3.2,4.12);
   shade('#1d061f',k*.74);
   light(bx,by,u*.88,'#ff6209',.49*k);
   const w=min(W*1.32,u*1.15)*(.68+.32*ease(.21,.97,v));
   sprite(1,bx,by,w,w,ct*.37,k);
   sprite(1,bx,by,w*.78,w*.78,-ct*.55,k*.83)
  }
  x.restore()
 }
 // Opaque relics and light textures have separate blend modes. Their source
 // rectangles are in pixels in the 1254px sheets, not equal-sized grid cells.
 const regions=[
  [166,0,298,629],[792,0,312,624],[32,655,563,572],[857,634,160,615],
  [16,3,596,549],[658,3,565,546],[140,560,338,682],[634,582,609,610]
 ];
 function stamp(n,a,b,w,h,r,p=1,flip=1){
  if(w<1||h<1||p<.012)return;
  x.save();x.translate(a,b);x.rotate(r);x.scale(flip,1);
  x.globalAlpha*=cl(p);
  if(n>=4)x.globalCompositeOperation='lighter';
  x.drawImage(n<4?art.relics:art.elements,...regions[n],-w*.5,-h*.5,w,h);x.restore()
 }
 function disc(n,a,b,size,tilt,spin,p){
  x.save();x.translate(a,b);x.scale(1,tilt);
  stamp(n,0,0,size,size,spin,p);x.restore()
 }
 function judgment(t){
  const {bx,by,unit:u,ct}=pose;
  const wide=cl((W/H-.52)/1.08),angle=-.87-wide*.5;
  const k=ease(.42,.72,t),fade=env(t,.16,1.09,1.48);
  const len=min(W*.455,u*.6)*(.74+.26*ease(0,.31,t));
  const reach=len*(.735-.315*k-.135*ease(.72,.81,t));
  x.save();x.translate(bx,by);x.rotate(angle);
  const port=env(t,.22,.82,1.33);
  x.save();x.translate(0,-len*.74);x.scale(1,.35);
  sprite(1,0,0,len*.91,len*.91,ct*1.3,port);
  sprite(1,0,0,len*.63,len*.63,-ct*1.6,port*.72);x.restore();
  light(0,-reach,len*.79,'#ffa123',fade*.38,1.36);
  if(t>.42)ray(0,-u,0,len*(.5*k-.3),u*.019,'#ffc026',fade*.75,ct);
  stamp(0,0,-reach,len*.47,len,0,fade);
  star(0,len*.46-reach,len*.088,'#a4faff',fade*.77);
  x.restore();
  if(t<.72)return;
  const q=cl((t-.72)/.93),w=u*(.18+.89*(1-(1-q)**3));
  sprite(3,bx,by,w,w*.36,-.15,1-q);
  sprite(1,bx,by,w*.87,w*.87,-ct,(1-q)*.75);
  sparks(bx,by,u*.59,q,'#ffcc52')
 }
 function tempest(t,behind){
  const {bx,by,ax,ay,unit:u,ct}=pose;
  const k=env(t,.43,2.48,3.42),w=min(W*1.03,u*.86)*k;
  if(behind){
   light(bx,by,u*.64,'#14afef',k*.48);
   disc(7,bx,by,w*1.23,.88,-ct*2,k*.77)
  }else{
   for(let j=0;j<3;j++){
    const h=(t*.83+j/3)%1,s=w*(.95-.58*h);
    disc(7,bx,by+(.19-.39*h)*u,s,.33,-ct*3.8+j,k*sin(PI*h)*.87)
   }
   if(t>1.35&&t<2.05)sparks(bx,by,u*.46,(t-1.35)/.7,'#6dfdf2')
  }
  // Launch in sequence from both wings. Cross the depth plane twice per turn.
  for(let j=0;j<90;j+=calm()?3:1){
   const q=t-.025*j;if(q<0||q>1.1)continue;
   const side=j%2?1:-1,ang=j*2.4+q*6.9,depth=sin(ang);
   if((depth<0)!==!!behind)continue;
   const rad=(.24+.14*((j*23)%13)/13)*(1-ease(.54,1.04,q));
   const r=min(W*.46,u*rad),travel=ease(0,.57,q),lift=ease(.04,.97,q);
   const px=lerp(ax+side*u*.146,bx+cos(ang)*r,travel);
   const py=lerp(ay-u*.06,by,lift)+r*.36*depth*travel;
   const l=u*(.065+.046*depth+.016*(j%3))*env(q,.12,.89,1.09);
   stamp(1,px,py,l*.52,l,ang+.92,.98,side)
  }
 }
 function solar(t){
  const {ax,ay,bx,by,unit:u,ct}=pose;
  const side=ax>bx?1:-1,wind=ease(.57,.9,t);
  const tx=lerp(bx+side*min(W*.215,u*.36),bx,wind);
  const ty=lerp(ay-u*.057,by,wind)-u*.13*sin(PI*wind);
  const amp=env(t,.52,1.72,1.95),pulse=t<.9?0:sin((t-.9)*TAU/.12);
  const size=min(W*.439,u*.36)*(1+.05*pulse)*amp;
  if(size>1){
   light(tx,ty,size*.96,'#f93906',.5*amp);
   sprite(1,tx,ty,size*1.55,size*1.55,ct*.54,amp*.72);
   // Keep the sun's red surface visible against the hot core.
   x.save();x.fillStyle='#230211';x.globalAlpha*=amp;
   x.beginPath();x.arc(tx,ty,size*.337,0,TAU);x.fill();x.restore();
   stamp(4,tx,ty,size,size,ct*.46);
   for(let j=0;j<9;j++){
    const a=TAU*j/9+ct*.82,r=size*.52;
    stamp(6,tx+r*cos(a),ty+r*sin(a),size*.13,size*.41,a+1.14,.61)
   }
  }
  if(t<1.95)return;
  const q=cl((t-1.95)/.94),w=u*(.19+1.18*(1-(1-q)**3));
  sprite(3,bx,by,w,w,ct*.24,1-q);
  light(bx,by,w*.76,'#ff5210',.87*(1-q),.12);
  sparks(bx,by,u*.65,q,'#ff6824')
 }
 function prison(t){
  const {bx,by,unit:u,ct}=pose;
  const k=env(t,.38,3.05,3.67),w=min(W*1.16,u*.91);
  const radius=w*(.5-.12*ease(.12,.59,t)+.18*ease(3.05,3.7,t));
  const pulse=.5+.5*cos((t-.5)*TAU/.32);
  disc(5,bx,by+u*.147,w*k,.39,ct*.7,k);
  for(let j=0;j<6;j++){
   const a=j*TAU/6+.42,ex=bx+radius*cos(a),ey=by+radius*.72*sin(a);
   const lock=ease(.035*j,.31+.035*j,t)*(1-ease(3.05,3.48,t));
   const d=hypot(bx-ex,by-ey)*lock;
   const angle=Math.atan2(ex-bx,by-ey);
   stamp(5,ex,ey,u*.144,u*.144,-ct*1.5,k);
   if(d<1)continue;
   x.save();x.translate(ex,ey);x.rotate(angle);
   light(0,d*.5,u*.057,'#9a32ff',k*(.4+.23*pulse),d/u*13);
   for(let m=0;m<2;m++)stamp(3,0,d*(.25+m*.46),u*.037,d*.54,0,k);
   star(0,d,u*.032,'#b784ff',k*.58);
   x.restore()
  }
  stamp(5,bx,by,u*.245*k,u*.245*k,ct*.6,k*(.6+.25*pulse));
  if(t>3.05){
   const q=cl((t-3.05)/.74);
   sparks(bx,by,u*.58,q,'#bc89ff');
   for(let j=0;j<6;j++){
    const a=TAU*j/6+.42;
    ray(bx,by,bx+u*.52*cos(a),by+u*.44*sin(a),u*.01,'#ad45ff',(1-q)**2,ct)
   }
  }
 }
 function meteors(t){
  const {bx,by,unit:u,ct}=pose;
  for(let j=0;j<15;j++){
   const big=j===14,d=big?.9:.7,lt=t-(big?2:.12*j);
   if(lt<0||lt>d+(big?1:.42))continue;
   const off=((j*5)%14)/13-.5;
   const tx=bx+(big?0:off*min(W*.68,u*.55)),ty=by+(big?0:u*.084*sin(j*2.4));
   const q=lt/d;
   if(q<1){
    const dist=(1-q)*(.78+.22*q),dx=min(W*.56,u*(big?.88:.7)),dy=ty+u*.042;
    const px=tx+dx*dist,py=ty-dy*dist;
    const w=u*(big?.245:.056+.013*(j%4))*(.68+.32*q);
    const a=Math.atan2(dx,dy),trail=w*(3.86+.26*sin(ct*21));
    stamp(6,px+sin(a)*trail*.43,py-cos(a)*trail*.43,w*1.64,trail,a,1,j%2?1:-1);
    light(px,py,w*1.28,'#ff320a',.69);
    stamp(2,px,py,w,w,ct*(big?1.78:4.1)+j)
   }else{
    const v=(lt-d)/(big?1:.42),w=u*(big?1.12:.26)*(.16+.84*(1-(1-v)**3));
    sprite(3,tx,ty,w,w*.82,ct*.5,1-v);
    if(big){
     sparks(bx,by,u*.71,v,'#ff6409');
     for(let n=0;n<17;n++){
      const a=n*2.4,r=u*(.21+.17*(n%4))*(1-(1-v)**2),s=u*.042*(1-v);
      stamp(2,bx+r*cos(a),by+r*sin(a)*.63+u*.31*v*v,s,s,ct*6+n,1-v)
     }
    }else light(tx,ty,u*.13,'#ff5611',1-v,.51)
   }
  }
 }
 function blades(d){
  const {bx,by,unit:u,ct}=pose;
  const radius=min(W*.408,u*.61),mid=W*.5;
  for(let j=0;j<12;j++){
   const a=(j/11-.5)*PI*.93,ox=mid+sin(a)*radius,oy=H*.305+u*.385*cos(a);
   const p=env(d,.13,1.02,1.45),w=min(W*.147,u*.131)*p;
   sprite(1,ox,oy,w,w,ct*1.53+j,p*.86)
  }
  // 36 launches, alternating sides with their own curved paths to the core.
  for(let i=0;i<36;i++){
   const flight=d-i*.028;
   if(flight<-.14||flight>.6)continue;
   const side=i%2?-1:1,j=i%2?Math.floor(i%12/2):11-i%12/2;
   const a=(j/11-.5)*PI*.93,sx=mid+sin(a)*radius,sy=H*.305+u*.385*cos(a);
   const p=ease(-.14,.08,flight)*(1-ease(.44,.53,flight));
   const k=ease(.16,.5,flight),dist=1-k;
   const cx=sx+side*u*.09,cy=sy-u*.28;
   const px=sx*dist*dist+2*cx*k*dist+bx*k*k,py=sy*dist*dist+2*cy*k*dist+by*k*k;
   const angle=Math.atan2((cx-sx)*dist+(bx-cx)*k,-(cy-sy)*dist-(by-cy)*k);
   const len=u*(.195+.061*sin(PI*k))*(.6+.4*p);
   if(k>0){
    x.save();x.globalCompositeOperation='lighter';
    x.beginPath();x.moveTo(sx,sy);x.quadraticCurveTo(lerp(sx,cx,k),lerp(sy,cy,k),px,py);
    stroke('#168fff',u*.009,.34*p);stroke('#abfaff',u*.0022,.9*p);x.restore()
   }
   sprite(0,px,py,len*.56,len,angle,p);
  }
  if(d>1.39){
   for(const side of [-1,1]){
    const time=d-(side<0?1.39:1.5),k=env(time,.075,.19,.7),l=min(W*.52,u*.51)*ease(0,.14,time);
    if(k<=0)continue;
    x.save();x.translate(bx,by);x.rotate(side*.55);
    light(0,0,l*1.27,'#419bff',k,.071);
    x.globalCompositeOperation='lighter';const opacity=x.globalAlpha;
    for(let j=0;j<3;j++){
     const b=j*u*.019*(.23+time);
     x.beginPath();x.moveTo(-l,b);x.quadraticCurveTo(0,-u*.024+b,l,b);
     x.quadraticCurveTo(0,u*.014+b,-l,b);x.fillStyle=j?'#3980eb':'#dcffff';x.globalAlpha=opacity*k/(j+1);x.fill()
    }
    x.restore()
   }
  }
 }
 // The centreline goes from the cloud to the impact point, even on portrait screens.
 function bolt(sx,sy,ex,ey,width,strength,mirror){
  const h=hypot(ex-sx,ey-sy);
  sprite(2,(sx+ex)/2,(sy+ey)/2,width,h,Math.atan2(sx-ex,ey-sy),strength,mirror)
 }
 function thunder(s){
  const {bx,by,unit:u,ct}=pose;
  for(let i=0;i<8;i++){
   const q=s-i*.13;if(q<0||q>.39)continue;
   const side=i%2?1:-1,px=bx+side*u*(.274-.029*i),py=by+.08*u*cos(i*3.8);
   const p=env(q,.044,.085,.39);
   bolt(px+side*u*.23,-u*.05,px,py,u*.43,p,side);
   bolt(px+side*u*.23,-u*.05,px,py,u*.38,.74*p,side);
   light(px,py,u*.125,'#346eff',p,.49)
  }
  if(s<1.09)return;
  const k=env(s-1.09,.1,.28,.83);
  for(const side of [-1,1])bolt(bx+side*u*.6,-u*.065,bx,by,u*.41,k*.84,side);
  bolt(bx+u*.035*sin(ct*24),-u*.12,bx,by,u*.54,k,1);
  light(bx,by,u*.21,'#548aff',k*.67,.51);
  const q=cl((s-1.2)/.82);
  if(q>0){
   const r=u*.52*(1-(1-q)**3);
   for(let j=0;j<9;j++){
    const a=j*TAU/9+ct*.41,b=a+TAU/9;
    bolt(bx+r*cos(a),by+.38*r*sin(a),bx+r*cos(b),by+.38*r*sin(b),u*.13,(1-q)*.93,j%2?-1:1)
   }
   if(q>.13)sparks(bx,by,u*.34,q,'#59caff')
  }
 }
 function creation(v){
  const {bx,by,ax,ay,ah,unit:u,ct}=pose;
  const gate=env(v-.28,.51,2.73,3.23),beam=env(v-.78,.14,2.69,3.16);
  const ox=ax,oy=ay-ah*.21;
  const r=min(W*.94,u*.67)*gate;
  sprite(1,ox,oy,r,r,-ct*.66,gate*.92);
  if(beam>0){
   const tx=lerp(ox,bx,ease(.76,.91,v)),ty=lerp(oy,by,ease(.76,.91,v));
   ray(ox,oy,tx,ty,u*.034*beam,'#ff9a18',beam,ct);
   const dir=Math.atan2(ty-oy,tx-ox);
   x.save();x.translate(ox,oy);x.rotate(dir);
   for(let j=0;j<5;j++){
    const k=(v*1.74+j/5)%1,sz=(.11+.12*k)*u;
    x.save();x.translate(hypot(tx-ox,ty-oy)*k,0);x.scale(.34,1);
    sprite(1,0,0,sz,sz,ct*2,beam*sin(k*PI)*.82);x.restore()
   }
   x.restore();
   // Two oblique rays make the portal read even if hero and target overlap.
   for(const side of [-1,1]){
    const ex=bx+side*min(u*.47,W*.41),ey=by-u*.27;
    ray(ex,ey,bx,by,u*.01,'#ff9f15',beam*.78,ct);
    sprite(1,ex,ey,u*.175,u*.175,ct*side,beam)
   }
   sprite(3,bx,by,u*.39,u*.39,ct*1.6,beam*.72)
  }
  if(v>2.56&&v<3.25){
   const a=ease(2.56,3.2,v),r=u*(.52-.49*a);
   shade('#0d041d',a*.63);
   sprite(1,bx,by,r,r,ct*2.5,.9);
   star(bx,by,u*(.12-.083*a),'#fff3ad',1);
   for(let j=0;j<46;j++){
    const angle=j*2.4+a*.48,h=r*(j%11+2)/11;
    x.beginPath();x.moveTo(bx+h*cos(angle),by+h*sin(angle));x.lineTo(bx+h*cos(angle)*.73,by+h*sin(angle)*.73);
    stroke('#ffd561',1.7,a)
   }
  }
 }
 // Short focal punch and a hold at contact, leaving the simulation clock running.
 function lens(bx,by){
  const d=age(0)-1.50,s=age(4)-1.2,v=age(7)-3.25;
  const z=1+max(env(age(1)-.58,.14,.21,.59)*.117,env(age(3)-1.76,.19,.26,.65)*.09,
   env(age(5)-2.85,.2,.27,.62)*.083,env(age(6)-2.54,.36,.44,.84)*.13,env(d+.135,.135,.21,.58)*.085,env(s+.1,.1,.18,.57)*.11,env(v+.6,.56,.66,.96)*.145);
  if(z>1&&CFGV.shk!==0){x.translate(bx,by);x.scale(z,z);x.translate(-bx,-by)}
 }
 // Refract a narrow annulus of the actual scene as the blast expands.
 let echo;
 function shock(a,b,r,u){
  if(calm()||r<8||!x.canvas||CFGV.vfx===0)return;
  if(!echo)echo=document.createElement('canvas');
  const w=Math.ceil(W*.64),h=Math.ceil(H*.64);
  if(echo.width!==w||echo.height!==h){echo.width=w;echo.height=h}
  echo.getContext('2d').drawImage(cv,0,0,w,h);
  const z=x.getTransform(),ax=z.a*a+z.c*b+z.e,ay=z.d*b+z.b*a+z.f;
  x.save();x.resetTransform();
  x.beginPath();x.arc(ax,ay,r*z.a,0,TAU);
  x.arc(ax,ay,max(0,r-u*.045)*z.a,0,TAU,true);x.clip('evenodd');
  x.translate(ax,ay);x.scale(1.056,1.056);x.translate(-ax,-ay);
  x.globalAlpha=.67;x.drawImage(echo,0,0,cv.width,cv.height);x.restore()
 }
 function impactLayer(){
  const v=age(7),{bx,by,unit:u}=pose;
  if(v>=3.25&&v<4.41){
   const t=(v-3.25)/1.16,k=1-(1-t)**3,w=u*(.17+1.64*k);
   if(t<.6)shock(bx,by,w*.43,u);
   sprite(3,bx,by,w,w,t*.32,.82*(1-t*t));
   sprite(3,bx,by,w*1.5,w*.35,-.14,(1-t)**1.45);
   star(bx,by,u*.49,'#ff9612',1-ease(.02,.39,t));
   sparks(bx,by,u*.85,t,'#ffb735');
   if(!calm())for(let j=0;j<38;j++){
    const a=j*2.4,s=u*(.14+.64*(j%9)/9)*k,h=u*.008*(1+j%4)*sin(PI*t);
    x.save();x.translate(bx+s*cos(a),by+s*sin(a)+u*t*t*.28);x.rotate(j+6*t);x.scale(h,h);
    x.beginPath();x.moveTo(-1,0);x.lineTo(-.3,-.7);x.lineTo(1,-.42);x.lineTo(.36,.4);x.closePath();
    x.fillStyle='#260e1b';x.fill();stroke('#ffd267',.11,1-t);x.restore()
   }
  }
 }
 function portrait(){
  const v=age(7);if(!ready.eyes||v>.76||calm())return;
  const k=env(v,.112,.54,.76),w=W*(1.02+.12*v),h=w*art.eyes.height/art.eyes.width;
  const b=H*.414,r=min(H*.179,h*.287)*k;
  shade('#070513',k*.71);
  x.save();x.translate(W*.5,b);x.rotate(-.059);
  x.beginPath();x.rect(-W,-r,2*W,2*r);x.clip();
  x.drawImage(art.eyes,-w*.5,-h*.536,w,h);
  for(const dx of [-.228,.246])star(w*dx,0,w*.095,'#ffbd2b',ease(.14,.56,v)*.76);
  x.restore();
  for(const side of [-1,1])ray(-W*.03,b+side*r+W*.0313,W*1.03,b+side*r-W*.0313,2,'#ffbe42',k,v)
 }
 const effects=[[0,2.24,blades],[1,1.65,judgment],[2,3.42,tempest],[3,2.89,solar],
  [4,2.03,thunder],[5,3.79,prison],[6,3.9,meteors],[7,3.25,creation]];
 function front(){
  if(P.ph!=='fight')return;
  const active=effects.filter(([i,end])=>age(i)<end);
  const primary=active.reduce((latest,[i])=>age(i)<age(latest)?i:latest,7);
  for(const [i,,draw] of active){
   x.save();
   if(i!==primary)x.globalAlpha*=max(.22,1.1/active.length);
   draw(age(i));x.restore()
  }

 }
 return {age,cast,replace,lens,back,front,impactLayer,portrait}
})();
