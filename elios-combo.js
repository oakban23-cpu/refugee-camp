// Normal swings and projectiles travel through the original addHit pipeline.
// A token follows one attack, not one victim. Piercing arrows can hit several
// targets, but the first eligible hit spends the token for the entire shot.
const chain=(()=>{
 const {sin,cos,atan2,hypot,min,max,PI}=Math;
 const smooth=flight.smooth,timeout=1.65,impacts=[];
 const colors=['#76eaff','#ffd789','#8fffee','#87bcff','#ffd46a'];
 let epoch=0,pending=null,count=0,idle=0,motion=null;
 const neutral={dx:0,dy:0,lean:0,spin:0,fold:0,open:0,hand:0,angle:0,hx:0,hy:0};
 let pose=neutral;
 function reset(){
  epoch++;pending=motion=null;count=idle=impacts.length=0;pose=neutral
 }
 function start(m,melee){
  if(!active()||!target(m)||(divine.visible()&&(duration-time<1.62||divine.blend()>.2)))return null;
  const stage=count%5;
  const mark={epoch,stage,spent:false,melee:!!melee,angle:me.face||0};
  if(!calm()&&!melee)move(mark,stage);
  return mark
 }
 function apply(mark,m,d,cr,lv,ck){
  if(!mark||mark.spent||mark.epoch!==epoch)return addHit(m,d,cr,lv,ck);
  const previous=pending;
  pending={mark,m,lv,ck};
  try{return addHit(m,d,cr,lv,ck)}
  finally{pending=previous}
 }
 function confirm(m,d,lv,ck){
  const q=pending;
  if(!q||q.m!==m||q.lv!==lv||q.ck!==ck||!(d>0)||!target(m)||q.mark.spent||q.mark.epoch!==epoch)return;
  const mark=q.mark;
  mark.spent=true;
  const stage=count%5;
  count=stage+1;idle=0;
  if(calm())return;
  if(mark.melee)move(mark,stage);
  const a=mark.angle;
  impacts.push({stage,a,x:m.x,y:m.y-9,t:0,life:[.31,.35,.44,.39,.79][stage]});
  if(impacts.length>6)impacts.shift();
  sfx(['eliosEdge','eliosLift','eliosWheel','eliosPierce','eliosRend'][stage])
 }
 function move(mark,stage){
  motion={t:0,stage,a:mark.angle,life:max(.21,min(stage===4?.54:.44,(me.cd||.45)*.96))}
 }
 function interrupt(){motion=null;pose=neutral}
 function tick(dt){
  if(count&&(idle+=dt)>timeout){count=0;idle=0}
  if(calm()){impacts.length=0;interrupt();return}
  for(let i=impacts.length-1;i>=0;i--)if((impacts[i].t+=dt)>=impacts[i].life)impacts.splice(i,1);
  if(!motion)return;
  motion.t+=dt;
  const {stage,a,t,life}=motion,u=clamp(t/life);
  if(u>=1){interrupt();return}
  const hit=smooth(u/.23)*(1-smooth((u-.34)/.66)),pull=sin(PI*u);
  const sweep=smooth(u/.44),turn=smooth(u/.93);
  const p=pose={...neutral,hand:smooth(u/.098)*(1-smooth((u-.57)/.43))};
  let reach=0,raise=0;
  switch(stage){
   case 0: // diagonal cut
    p.hx=132;p.hy=-233+172*sweep;p.angle=.05+2.45*sweep;
    p.lean=.21*hit;reach=9*hit;p.open=.09*hit;break;
   case 1: // reverse upward cut
    p.hx=123;p.hy=-73-222*sweep;p.angle=2.52-2.67*sweep;
    p.lean=-.22*hit;reach=5*hit;raise=12*pull;p.open=.17*hit;break;
   case 2: // turn the shoulders, tuck the inner wing, then fan outward
    p.spin=2*PI*turn;p.open=.24*sin(p.spin);p.fold=.42*sin(p.spin)**2;
    p.hx=176;p.hy=-125+62*cos(p.spin);p.angle=1.42+.43*sin(p.spin);
    p.lean=.14*sin(p.spin);raise=8*pull;reach=7*sin(p.spin);break;
   case 3: // short root motion and a projection through the actual impact
    p.fold=.57*hit;p.hx=219;p.hy=-195;p.angle=1.08;
    p.lean=.51*hit;reach=24*hit-4*pull;raise=5*pull;break;
   case 4: // overhead cleave and recoil
    p.open=.32*pull;p.hx=64+116*sweep;p.hy=-446+385*sweep;
    p.angle=-.56+3.24*sweep;p.lean=(-.28+.62*sweep)*pull;
    reach=11*hit;raise=sin(min(1,u*2.3)*PI)*17-5*hit;break
  }
  p.dx=cos(a)*reach;p.dy=sin(a)*reach-raise
 }
 function blade(x,y,r,length,angle,color,alpha){
  g.save();g.translate(x,y);g.rotate(angle);g.globalAlpha*=clamp(alpha);
  const grad=g.createLinearGradient(-length,0,0,0);
  grad.addColorStop(0,color+'00');grad.addColorStop(.67,color);grad.addColorStop(1,'#fffef3');
  g.fillStyle=grad;g.beginPath();g.moveTo(-length,0);g.lineTo(-r*2,-r);
  g.lineTo(r*1.5,0);g.lineTo(-r*2,r);g.closePath();g.fill();
  divine.thread(-length*.66,0,r,0,.95,'#fffbea');g.restore()
 }
 // The projected knight rides the fourth projectile and carries its momentum
 // past the impact. Its light, like the short body lunge, has no hitbox.
 function echo(x,y,a,alpha){
  if(!hero?.naturalWidth)return;
  g.save();g.translate(x,y);
  const dir=cos(a)<0?-1:1;
  g.scale(dir,1);g.rotate(atan2(sin(a),Math.abs(cos(a)))+.65);
  g.globalAlpha*=clamp(alpha);g.globalCompositeOperation='lighter';
  actor(-17,0,1,49,1);g.restore()
 }
 function projectile(b){
  const k=b.elios;
  if(!k||k.epoch!==epoch||!active()||calm())return false;
  const s=k.stage,a=atan2(b.vy,b.vx);
  g.save();g.globalCompositeOperation='lighter';
  if(s===3)echo(b.x,b.y,a,.65);
  blade(b.x,b.y,s===4?5:3,36+s*4,a,colors[s],.95);
  if(s===2||s===4)for(const side of [-1,1]){
   const d=side*7;
   blade(b.x-6*cos(a)-d*sin(a),b.y-6*sin(a)+d*cos(a),1.6,22,a,colors[s],.75)
  }
  g.restore();return true
 }
 // A curved blade with two tapered ends. The outer edge leads the translucent wake.
 function crescent(r,w,arc,angle,color){
  g.save();g.rotate(angle);
  for(const [pad,tint] of [[w,color+'69'],[w*.42,color],[w*.13,'#fffde8']]){
   g.fillStyle=tint;g.beginPath();g.arc(0,0,r,-arc,arc);
   for(let i=20;i>=0;i--){
    const u=i/20,q=(2*u-1)*arc,d=r-pad*sin(u*PI);
    g.lineTo(cos(q)*d,sin(q)*d)
   }
   g.closePath();g.fill()
  }
  g.restore()
 }
 function fracture(u){
  g.save();g.translate(0,13);g.scale(1,.52);g.lineJoin='round';
  const reach=smooth(u*4);
  for(let i=0;i<11;i++){
   g.save();g.rotate(i*2.4+.07*sin(i));
   const len=(55+19*sin(i*12.17))*reach;
   g.beginPath();g.moveTo(0,0);
   for(let k=1;k<=6;k++){
    const x=len*k/6,y=sin(i*4.41+k*3.85)*reach*5;
    g.lineTo(x,y);
    if(k===4){g.lineTo(x+8,y+11);g.lineTo(x+18,y+14);g.moveTo(x,y)}
   }
   for(const [w,c] of [[4,'#291428'],[2.2,'#eb712a'],[.85,'#fff6ac']]){
    g.lineWidth=w;g.strokeStyle=c;g.stroke()
   }
   g.restore()
  }
  g.restore()
 }
 function burst(f){
  const u=f.t/f.life,s=f.stage,light=colors[s],fade=1-smooth((u-.16)/.84);
  g.save();g.translate(f.x,f.y);g.globalAlpha*=fade;
  if(s===4){
   fracture(u);
   // Start at the contact frame and sink the last length of the blade
   // into the split. The crossguard stays visible above the damage label.
   const sink=smooth(u/.14);
   g.save();g.globalAlpha*=1-smooth((u-.38)/.38);
   g.translate(0,4+12*sink);g.rotate(.09*(1-sink));
   divine.sword(114);g.restore()
  }
  g.globalCompositeOperation='lighter';
  if(s<2){
   const dir=s===0?1:-1;
   g.save();g.rotate(f.a-dir*(.63-.22*u));g.translate(-54,0);
   crescent(58+u*10,11,1.03,dir*(u-.25)*1.13,light);
   g.restore()
  }else if(s===2){
   g.save();g.rotate(.18);g.scale(1,.48);
   for(let j=0;j<3;j++)crescent(36+u*19,7,.98,6*u+j*2.094,light);
   g.restore()
  }else if(s===3){
   echo(f.x+cos(f.a)*u*78,f.y+sin(f.a)*u*78,f.a,.68*(1-u));
   g.save();g.rotate(f.a);
   for(let i=-2;i<=2;i++)blade(28+u*52-5*Math.abs(i),i*6,i?1.22:3.1,95-i*7,.045*i,light,.79-.18*Math.abs(i));
   g.restore()
  }else{
   g.save();g.translate(0,9);g.scale(1,.39);
   divine.seal(24+57*smooth(u*2.6),.54*u);g.restore();
   g.save();g.globalAlpha*=1-smooth(u*1.83);
   blade(0,4,6,149,PI*.5,light,.57);blade(0,2,1.8,159,PI*.5,'#fff9e0',.73);
   for(const sign of [-1,1]){
    g.save();g.scale(sign,1);g.translate(0,-35);
    crescent(47+16*u,7,.73,1.03+u*.57,'#ffae51');g.restore()
   }
   g.restore()
  }
  if(s===4){
   g.save();g.globalCompositeOperation='source-over';
   for(let i=0;i<13;i++){
    const q=clamp(u*(1.2+i%5*.14)),d=(i%2?1:-1)*(29+34*(i*.617%1));
    if(q>=1)continue;
    g.save();g.translate(d*q,13+sin(i*2.4)*9-4*q*(1-q)*(15+i%4*6));
    g.rotate(i+q*7);g.scale(1-q,1-q);g.fillStyle='#382544';
    g.beginPath();g.moveTo(-4,0);g.lineTo(0,-3);g.lineTo(3,1);g.lineTo(0,5);g.fill();
    divine.thread(-4,0,0,-3,1,'#ffe4a5');g.restore()
   }
   g.restore()
  }
  const n=s===4?23:9;
  for(let i=0;i<n;i++){
   const r=(11+(i*13%31))*(.19+1.08*(1-(1-u)**3))*(s===4?1.61:1);
   const a=i*2.4+f.a+.24*u;
   blade(cos(a)*r,sin(a)*r*.85,1.06,12*(1-u),a,light,1-u)
  }
  if(u<.63){
   g.globalAlpha*=1-smooth(u/.63);
   divine.flare(0,0,s===4?34:19)
  }
  g.restore()
 }
 function draw(){
  if(!active()||divine.hidden())return;
  if(!calm())for(const f of impacts)burst(f);
  if(!count)return;
  const end=count===5,lit=calm()?0:1-smooth(idle/.29);
  g.save();g.translate(me.x,me.y+44);
  g.globalAlpha*=1-smooth((idle-1.28)/.37);
  if(end&&idle<.94){
   g.save();g.globalAlpha*=1-smooth((idle-.58)/.36);
   g.font='bold 12px "Noto Sans Thai",system-ui';g.textAlign='center';
   g.strokeStyle='#21132d';g.lineWidth=3;g.fillStyle='#ffec94';
   g.strokeText('ดาบผ่าพิภพ',0,18);g.fillText('ดาบผ่าพิภพ',0,18);g.restore()
  }
  divine.thread(-26,0,26,0,2,'#1b122e');
  for(let i=0;i<5;i++){
   const a=i<count,x=(i-2)*11,r=3.9+(i===count-1?lit*1.6:0);
   g.save();g.translate(x,0);g.rotate(PI/4);
   g.fillStyle='#211730';g.fillRect(-r,-r,2*r,2*r);
   g.fillStyle=a?(end?'#fff1a1':colors[i]):'#756850';g.fillRect(1-r,1-r,2*r-2,2*r-2);
   g.restore()
  }
  g.restore()
 }
 return {reset,start,apply,confirm,tick,interrupt,draw,projectile,pose:()=>pose,step:()=>count}
})();
