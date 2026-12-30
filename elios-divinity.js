// Shared art, world-space effects and a short screen-space camera move.
// Everything follows the combat tick. No timers or transient entities in the save.
const divine=(()=>{
 const {sin,cos,PI,min,max,hypot}=Math;
 const age=()=>duration-time, ease=flight.smooth;
 const ramp=(a,b,t)=>t<=a?0:t>=b?1:ease((t-a)/(b-a));
 const envelope=(a,b,c,d,t)=>ramp(a,b,t)*(1-ramp(c,d,t));
 const lite=()=>typeof LOWQ!=='undefined'&&LOWQ;
 const art={},trail=[];
 let x0=0,y0=0,cut=Infinity,canopy=null;
 function load(){
  for(const name of ['horizon','vfx','relics']){
   const img=art[name]=new Image();
   img.src='/dawn-'+name+'.webp'
  }
 }
 function reset(){
  x0=me.x;y0=me.y;cut=Infinity;trail.length=0
 }
 const enabled=()=>active()&&!calm();
 const visible=()=>enabled()&&age()<2.24&&age()<cut+.22;
 const blend=()=>visible()?envelope(.27,.58,1.61,2.19,age())*(1-ramp(cut,cut+.22,age())):0;
 const hidden=()=>blend()>.94;
 const focusing=()=>enabled()&&age()<2.65;
 const zoom=()=>visible()?1+.34*envelope(0,.55,1.32,2.22,age())*(1-ramp(cut,cut+.22,age())):1;
 function tempo(){
  // Never slow a shared simulation, including other players beyond the viewport.
  if(!visible()||age()>.72||Number.isFinite(cut)||!isHost()||plCount()>1||Object.keys(others).length)return 1;
  return 1-.59*envelope(.08,.24,.42,.72,age())
 }
 function dismiss(){cut=min(age(),cut)}
 function tick(dt){
  if(!enabled()){trail.length=0;return}
  const t=age(),v=flight.motion();
  if(v>.28&&visible())dismiss();
  if(t<1.36&&t<cut&&dt<.21){
   if(t-dt<.26&&t>=.26)sfx('eliosBreak');
   if(t-dt<.51&&t>=.51)sfx('eliosOpen');
   if(t-dt<.94&&t>=.94)sfx('eliosCrown')
  }
  const last=trail[trail.length-1];
  if(last&&hypot(me.x-last.x,me.y-last.y)>max(28,dt*470))trail.length=0;
  while(trail.length&&(t-trail[0].t>.68||trail.length>=37))trail.shift();
  if(v>.045&&(!last||!trail.length||t-last.t>.016)){
   trail.push({t,x:me.x,y:me.y,v:min(1,v*1.55),tips:flight.tips()})
  }
 }
 function seal(r,angle){
  if(!art.vfx?.naturalWidth){halo(r*.78,angle,'#ffe599');return}
  g.save();g.rotate(angle);g.globalCompositeOperation='lighter';
  g.drawImage(art.vfx,635,0,610,553,-r,-r*.91,2*r,1.82*r);g.restore()
 }
 function sword(h){
  if(!art.relics?.naturalWidth)return;
  g.drawImage(art.relics,166,0,298,629,-h*.237,-h,h*.474,h)
 }
 function feather(){
  if(!art.relics?.naturalWidth)return false;
  g.drawImage(art.relics,792,0,312,624,-.54,-1.27,1.13,2.43);
  return true
 }
 function flare(x,y,r){
  g.save();g.translate(x,y);glow(0,0,r*.81,'255,167,45',.68);
  g.fillStyle='#fff9d2';g.beginPath();g.moveTo(0,-r);
  for(let i=0;i<4;i++){g.lineTo(.1*r,-.1*r);g.rotate(PI/2);g.lineTo(0,-r)}
  g.fill();g.restore()
 }
 function thread(a,b,c,d,w,col){
  g.beginPath();g.moveTo(a,b);g.lineTo(c,d);g.lineWidth=w;g.strokeStyle=col;g.stroke()
 }
 // The trail is a tapered strip, not a row of additive stamps. Its head stays
 // pinned to the moving wrist even if only a few frames were drawn in a turn.
 function wake(t){
  if(trail.length<3)return;
  g.save();g.globalCompositeOperation='lighter';g.lineJoin='round';
  for(let j=0;j<2;j++){
   const strip=[];
   for(let i=0;i<trail.length;i++){
    const row=trail[i],[x,y]=row.tips[j];
    const [a,b]=trail[max(0,i-1)].tips[j],[c,d]=trail[min(i+1,trail.length-1)].tips[j];
    const u=clamp(1-(t-row.t)/.68);
    const k=row.v*u*min(1,i*.49)/max(.01,hypot(c-a,d-b));
    strip.push([x,y,(b-d)*k,(c-a)*k])
   }
   const [ax,ay]=strip[0],[bx,by]=strip[strip.length-1];
   if(hypot(bx-ax,by-ay)<3)continue;
   const grad=g.createLinearGradient(ax,ay,bx,by);
   grad.addColorStop(0,'#2c88ff00');grad.addColorStop(.42,'#34c4ffeb');
   grad.addColorStop(.81,'#ffd46c');grad.addColorStop(1,'#fffddd');
   for(const w of [6.4,2.33,.73]){
    g.beginPath();g.moveTo(ax,ay);
    for(const [x,y,n,m] of strip)g.lineTo(x+n*w,y+m*w);
    for(let i=strip.length-1;i>=0;i--){
     const [x,y,n,m]=strip[i];g.lineTo(x-n*w,y-m*w)
    }
    g.closePath();g.globalAlpha=(w>4?.2:w>1?.64:.99)*clamp(1-(t-trail[trail.length-1].t)/.42);
    g.fillStyle=grad;g.fill()
   }
   g.globalAlpha=flight.motion();flare(bx,by,8);
   if(!lite())for(let i=1;i<strip.length;i+=4){
    const [x,y]=strip[i],q=t-trail[i].t;
    flare(x+q*sin(trail[i].t*33)*18,y-25*q,2.4*clamp(1-q/.5))
   }
  }
  g.restore()
 }
 // Fixed point of impact. The break spreads outwards and fades where it landed.
 function fracture(t){
  g.save();g.translate(x0,y0+6);g.scale(1,.54);
  const p=ramp(.21,.53,t),a=envelope(.12,.29,2.44,4.38,t);
  g.globalAlpha*=a;g.lineJoin='round';
  for(let i=0;i<13;i++){
   g.save();g.rotate(i*2.4+.13*sin(i*7));
   const len=p*(86+42*sin(i*4.2)+23*cos(i*.81));
   g.beginPath();g.moveTo(0,0);
   for(let j=1;j<=7;j++){
    const x=len*j/7,y=sin(i*13+j*4.75)*p*(3+j*.8);
    g.lineTo(x,y);
    if(j===4||j===6){
     const s=j===4?1:-1;
     g.lineTo(x+7*p,y+10*s*p);g.lineTo(x+22*p,y+12*s*p);g.moveTo(x,y)
    }
   }
   g.lineWidth=4;g.strokeStyle='#1a101b';g.stroke();
   g.lineWidth=2.1;g.strokeStyle='#cd662d';g.stroke();
   g.lineWidth=.85;g.strokeStyle='#ffed8e';g.stroke();g.restore()
  }
  if(!lite())for(let i=0;i<28;i++){
   const a=i*2.4,r=(27+74*(i*.618%1))*p;
   glow(cos(a)*r,sin(a)*r,12,'255,132,21',.39)
  }
  g.restore()
 }
 function floorRing(t){
  g.save();g.translate(me.x,me.y+7);g.scale(1,.35);
  const burst=envelope(0,.29,1.77,2.8,t);
  glow(0,0,74+32*burst,'255,185,69',.37);
  g.globalAlpha*=.31+.31*burst;seal(44+37*burst+3*sin(t*3),-.42*t);
  g.restore()
 }
 function ground(){
  if(!enabled())return;
  const t=age(),a=ramp(0,.32,t)*ramp(0,.83,time);
  g.save();
  // Put the cool shadows below enemy telegraphs, pickups, characters and labels.
  const cx=cam.x,cy=cam.y;
  const grad=g.createRadialGradient(me.x,me.y,12,me.x,me.y,max(W,H)*.62);
  grad.addColorStop(0,'#07143222');grad.addColorStop(.48,'#0718428a');grad.addColorStop(1,'#13082cf0');
  g.globalAlpha=a;g.fillStyle=grad;g.fillRect(cx-20,cy-20,W+40,H+40);
  if(t<4.38)fracture(t);
  floorRing(t);g.restore()
 }
 // Feather the sky into the field once, without blending a full opaque sky over
 // the playable portion of the screen. The horizon drifts at a different depth.
 function sky(t,a){
  const img=art.horizon;
  if(!img?.naturalWidth||!a)return;
  if(!canopy&&typeof document!=='undefined'){
   canopy=document.createElement('canvas');canopy.width=960;canopy.height=360;
   const c=canopy.getContext('2d');
   c.drawImage(img,0,-188,960,540);
   const fade=c.createLinearGradient(0,0,0,360);
   fade.addColorStop(0,'#fff');fade.addColorStop(.38,'#ffffffad');fade.addColorStop(.7,'#ffffff41');fade.addColorStop(1,'#ffffff00');
   c.globalCompositeOperation='destination-in';c.fillStyle=fade;c.fillRect(0,0,960,360)
  }
  if(!canopy)return;
  const width=max(W*1.15,H*1.91),height=min(H*.46,W*.48);
  g.save();g.globalAlpha*=a;
  g.drawImage(canopy,(W-width)*.5+W*.041*sin(t*.28+me.x*.00075),-height*.064,width,height);g.restore()
 }
 function rays(cx,cy,t,strength){
  g.save();g.globalCompositeOperation='lighter';
  const scale=min(W,H);
  const tint=g.createLinearGradient(0,0,0,H*.83);
  tint.addColorStop(0,'#fff0a5');tint.addColorStop(.58,'#ffc45f8a');tint.addColorStop(1,'#ffd67700');
  g.fillStyle=tint;
  for(let i=-5;i<=5;i++){
   const sl=.044*sin(i*5.2+t*.47)+i*.076;
   const start=cx+scale*sl*.46+scale*.075*sin(t*.26);
   const end=cx+scale*sl*2.18-scale*.075*sin(t*.26);
   const w=(.006+.023*(i*5.1%2+2)*.28)*scale;
   g.globalAlpha=strength*(.039+.067*(.5+.5*sin(i*3.5+t*.84)));
   g.beginPath();g.moveTo(start-w*.32,-2);g.lineTo(start+w*.32,-2);
   g.lineTo(end+w,H);g.lineTo(end-w,H);g.closePath();g.fill()
  }
  g.globalAlpha=strength*.29;
  g.translate(cx,cy);g.scale(.42,1.86);glow(0,0,scale*.45,'255,195,83',.36);g.restore()
 }
 function column(cx,cy,t,r,a){
  if(a<.003)return;
  const q=envelope(.12,.3,.44,1,t);
  g.save();g.translate(cx,cy);g.globalCompositeOperation='lighter';g.globalAlpha=a;
  const w=(.045+q*.64)*r;
  const grad=g.createLinearGradient(-w,0,w,0);
  for(const [u,c] of [[0,'#ff870000'],[.26,'#ffa72142'],[.46,'#fff287da'],[.5,'#fffde9'],[.54,'#fff287da'],[.74,'#ffa72142'],[1,'#ff870000']])grad.addColorStop(u,c);
  g.fillStyle=grad;g.fillRect(-w,-H,2*w,H);
  g.save();g.scale(1,.23);glow(0,0,r*1.5,'255,189,64',.95);g.restore();
  const n=lite()?8:24;
  for(let i=0;i<n;i++){
   const u=(i*.618+t*(.51+i%5*.14))%1;
   const x=(r*.59+w*.25)*cos(i*2.4)*(.9+.14*sin(u*PI));
   g.globalAlpha=a*sin(u*PI)*.82;
   thread(x,-H*u,x,-H*u-H*(.03+.1*(i%4)/4),.65+i%3*.42,i%3?'#ffde80':'#99f6ff')
  }
  g.restore()
 }
 function dust(cx,cy,t,a){
  g.save();g.globalCompositeOperation='lighter';
  const n=lite()?16:54;
  const f=min(W,H);
  for(let i=0;i<n;i++){
   const u=(i*.347+t*(.085+.021*(i%7)))%1;
   const x=cx+W*(.51*sin(i*8.328)+.03*sin(i+u*5)),y=cy+H*(.64-1.34*u);
   const brightness=sin(u*PI)*(.65+.35*sin(i+t*4.7));
   g.globalAlpha=a*brightness;
   if(i%7===2)flare(x,y,f*.009);
   else{
    const r=.54+f*.0017*(i%4);g.fillStyle=i%3?'#ffd777':'#8deeff';
    g.beginPath();g.arc(x,y,r,0,2*PI);g.fill()
   }
  }
  g.restore()
 }
 function burst(cx,cy,t,r,a){
  const n=lite()?14:41;
  g.save();g.translate(cx,cy);g.globalCompositeOperation='lighter';
  for(let i=0;i<n;i++){
   const u=ramp(.26+(i%5)*.046,1.67+i%3*.21,t);
   const angle=i*2.4+u*.13;
   const d=r*(.38+u*(1.19+sin(i*18.412)*.63));
   const x=d*cos(angle),y=d*sin(angle)*.79;
   g.globalAlpha=a*sin(u*PI);
   thread(x*.88,y*.88,x,y,.4+i%3*.36,i%2?'#ffbb4a':'#b4fcff');
   if(i%4===1)flare(x,y,r*.043)
  }
  g.restore()
 }
 function title(cx,y,r,a){
  if(a<=.01)return;
  const size=min(38,max(18,r*.205),W*.071),span=min(W*.47,size*7.36);
  g.save();g.translate(cx,y);g.globalAlpha=a;g.textAlign='center';g.textBaseline='middle';
  const shade=g.createLinearGradient(-span,0,span,0);
  shade.addColorStop(0,'#06092000');shade.addColorStop(.26,'#060920df');
  shade.addColorStop(.74,'#060920df');shade.addColorStop(1,'#06092000');
  g.fillStyle=shade;g.fillRect(-span,-size*.98,span*2,size*1.91);
  const gold=g.createLinearGradient(0,-size*.56,0,size*.58);
  gold.addColorStop(0,'#ffcf61');gold.addColorStop(.39,'#fffae5');gold.addColorStop(1,'#ffbe49');
  g.font='900 '+size+'px "Noto Sans Thai",system-ui';
  g.fillStyle='#451f19';g.fillText('จุติเทพสงคราม',0,2);
  g.fillStyle=gold;g.fillText('จุติเทพสงคราม',0,0);
  for(const d of [-1,1]){
   g.save();g.scale(d,1);
   const w=span*.52;
   for(const sign of [-1,1]){
    const y=sign*size*.82;
    const line=g.createLinearGradient(0,0,span,0);
    line.addColorStop(0,'#ffeda0');line.addColorStop(1,'#ffbd4600');
    thread(0,y,span,y,1,line)
   }
   flare(w+size*.61,0,size*.22);thread(w+size,0,span*.94,0,.86,'#d4ad64');
   g.restore()
  }
  g.restore()
 }
 function portrait(cx,cy,t,b,r){
  const enter=ramp(.25,.8,t),exit=ramp(1.55,2.19,t);
  const img=art.horizon;
  const x=cx+(W*.5-cx)*b,y=cy+(H*.426-cy)*b;
  g.save();g.globalAlpha=b;g.fillStyle='#08122b';g.fillRect(0,0,W,H);
  if(img?.naturalWidth){
   const h=max(H,W*.5625)*(1.21-.16*enter+.05*exit),w=h*1.77778;
   g.globalAlpha=b*.87;g.drawImage(img,(W-w)*.5,(H-h)*.6,w,h)
  }
  g.globalAlpha=b;
  const shade=g.createRadialGradient(x,y,r*.27,x,y,max(W*.56,H*.67));
  shade.addColorStop(0,'#0b153430');shade.addColorStop(.49,'#0c123933');shade.addColorStop(1,'#03031ae6');
  g.fillStyle=shade;g.fillRect(0,0,W,H);
  burst(x,y,t,r,b);
  g.save();g.translate(x,y);
  glow(0,0,r*1.72,'255,143,28',.63);
  seal(r*(1.06+.34*enter+.047*sin(t*4)),.73*t-.52);
  g.save();g.globalAlpha*=.52;seal(r*(1.26+.36*enter),-.3*t);g.restore();
  glow(0,0,r*.89,'9,18,60',.96);
  const h=55*(ZM.z||1)*(1-b)+r*(1.57-.25*enter-.08*exit)*b;
  g.translate(0,flight.bob()*h/69-r*.04*sin(PI*enter));
  flight.spread(h*(.94+.1*enter),true);
  if(flight.ready())flight.figure(h,true);
  else if(hero?.naturalWidth)actor(0,0,2,h,1);
  g.restore();g.restore();
  title(x,min(H*.85,y+r*1.27+14*(1-ramp(.69,1.11,t))),r,b*envelope(.63,1.04,1.62,1.94,t))
 }
 function cinema(){
  if(!enabled())return;
  const t=age(),b=blend(),z=ZM.z||1,a=envelope(0,.61,duration-.92,duration,t);
  const cx=(me.x-cam.x)*z,cy=(me.y-cam.y)*z;
  const r=min(H*.292,W*.292);
  g.save();
  g.setTransform(DPR,0,0,DPR,0,0);g.globalCompositeOperation='source-over';g.globalAlpha=1;
  if(!lite()){
   sky(t,.56*a*(1-b));
   rays(cx,cy,t,a*(1-b*.7));
  }
  if(t<1.16)column(cx,cy+8*z,t,r,envelope(0,.19,.4,1.16,t));
  if(b>.001){
   portrait(cx,cy-9*z,t,b,r);
   if(b>.95&&!lite()){
    g.save();g.globalAlpha=ramp(.95,1,b);
    const f=ramp(.5,1.45,t),j=r*.36;
    // A pair of close feathers crosses the lens as the lower wings open.
    for(const d of [-1,1]){
     g.save();g.translate(W*.5+d*r*(2-.58*f+.08*sin(f*8)),H*(.81-.64*f)+d*r*.24);
     g.rotate(-d*(1.4+2.4*f));g.scale(j*.56,j*.63);
     g.globalAlpha*=sin(PI*f)*.79;feather();g.restore()
    }
    g.restore()
   }
  }
  dust(cx,cy,t,a);
  g.restore()
 }
 return {thread,flare,sword,visible,load,reset,tick,dismiss,ground,cinema,tempo,zoom,focusing,hidden,seal,feather,wake,blend}
})();
