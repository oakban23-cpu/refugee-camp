// The horizon is at infinity. Stone, cloud banks and ruins are placed at
// different distances from a single perspective camera. HUD stays in screen space.
const world=(()=>{
 const rects=[[30,0,563,590],[622,150,630,432],[61,591,530,663],[675,669,518,555]];
 const ready={};
 for(const key of ['horizon','islands','clouds']){
  const im=art[key]=new Image();
  im.onload=()=>{ready[key]=P.t};im.src='/dawn-'+key+'.webp'
 }
 const fade=k=>ready[k]==null?0:ready[k]===0?1:ease(0,.6,P.t-ready[k]);
 const intro=()=>calm()||pose.beat!==0?1:ease(0,2.75,pose.u);
 let cam,illum,wind=0,follow=0,prior=0;
 const colours=['#75bcff','#ffcd63','#44ffdc','#ff6617','#574afa','#c344ff','#ff3b11','#ffc444'];
 const hits=[1.5,.72,1.35,1.95,1.2,3.05,2.9,3.25];
 function camera(){
  const {ct:t,unit:u,close,beat,startX}=pose;
  const f=intro(),still=calm(),dt=min(.05,P.t-prior);prior=P.t;
  const track=cl(startX/W)-.5;
  follow+=((beat===7?track:0)-follow)*(1-Math.exp(-dt*3.35));
  const skyShift=still?0:.037*sin(t*.41)+.023*sin(t*.87)+follow*.33;
  let push=0,glow=0,tint='#ff533c';
  if(beat===7)for(let i=0;i<8;i++){
   const elapsed=vfx.age(i);
   if(elapsed>hits[i]+1.5)continue;
   const a=elapsed-hits[i],pulse=ease(-.13,.04,a)*(1-ease(.04,1.3,a));
   const amount=.37*ease(0,.3,elapsed)*(1-ease(0,.91,a))+.59*pulse;
   if(amount>glow){glow=amount;tint=colours[i]}
   push=max(push,ease(-.04,.36,a)*(1-ease(.36,1.55,a)))
  }
  if(beat===1||beat===3){
   glow=ease(-.23,0,pose.strike)*(1-ease(.17,1,pose.strike));
   if(beat===3)tint='#ffbe46';
   push=glow
  }
  if(still)push=0;
  wind+=still?0:dt*(1+.65*push);
  const a=still?0:sin(t*.64)*.016+.012*sin(t*1.08);
  cam={f,u,t,dx:W*skyShift,dy:H*a,cx:W*.5,cy:H*(.638-.064*close),
    advance:still?0:-1.9*(1-f)+.17*close+.048*sin(t*.53)-.091*push,
    push,scale:1+.077*close,wide:cl((W/H-.5)/1.1)};
  illum={tint,glow:glow*(still?.32:1)}
 }
 function at(x0,y0,z){
  const k=cam.scale/max(.05,z-cam.advance);
  return [cam.cx+(W*(x0-.5)*z-cam.dx)*k,cam.cy+(H*(y0-.638)*z-cam.dy)*k,k*z]
 }
 function sky(){
  const {t,dx,dy,cx,cy,u,f,wide}=cam;
  const mix=fade('horizon');
  function cover(img,alpha){
   const ratio=img.width/img.height;
   const h=max(H,W/ratio)*(1.095+.025*pose.close),w=ratio*h;
   const y=min(-2,max(H-h+2,cy-h*.673-dy*.15));
   x.globalAlpha=alpha;x.drawImage(img,cx-w/2-dx*.09,y,w,h)
  }
  x.save();if(mix<1)cover(art.sky,1);if(mix)cover(art.horizon,mix);x.restore();
  const night=ease(0,2.8,P.endT||0);
  const img=mix?art.horizon:art.sky,ratio=img.width/img.height;
  const h=max(H,W/ratio)*(1.095+.025*pose.close);
  const base=min(-2,max(H-h+2,cy-h*.673-dy*.15))+.673*h;
  // Converging shafts, drawn behind the archipelago and its haze.
  x.save();x.globalCompositeOperation='lighter';
  const sun=cx-dx*.09;
  for(let j=0;j<13;j++){
   const sl=(j-6)*.24+.106*sin(t*.44+j),start=sun+sl*W*.077;
   const end=sun+sl*W*.41,spread=u*(.017+.042*(j%4));
   const g=x.createLinearGradient(start,base,end,H);
   g.addColorStop(0,'#ffb56775');g.addColorStop(1,'#64fbff00');
   x.beginPath();x.moveTo(start,base);x.lineTo(end+spread,H);x.lineTo(end-spread,H);
   x.closePath();x.fillStyle=g;x.globalAlpha=.19+.14*sin(t*1.36+j)+.2*night;x.fill()
  }
  for(let i=0;i<86;i++){
   const px=W*((i*.61803+.05)%1)-dx*.11,py=H*((i*.409)% .57)-dy*.11;
   x.globalAlpha=.37+.3*cos(t*(i%3+1)+i*81);
   x.fillStyle=i%4?'#e2efff':'#ffce8d';x.fillRect(px,py,i%7?1.4:2.4,1.7)
  }
  // Small distant showers, with finite trails and a rest between groups.
  if(!calm())for(let j=0;j<4;j++){
   const phase=(t+.05-j*.24+11.8)%5.9;
   if(phase>=1.26)continue;
   const k=phase/1.26,sgn=(Math.floor((t+.05-j*.24+11.8)/5.9)%2)?-1:1;
   const a=cx+sgn*W*(.51-k*.36-.024*j),b=H*(-.05+k*.48+.035*j);
   const g=x.createLinearGradient(a,b,a+u*.21*sgn,b-u*.13);
   g.addColorStop(0,'#fff6bf');g.addColorStop(.25,'#9ed4ff');g.addColorStop(1,'#77bcff00');
   x.globalAlpha=sin(k*PI)*.9;x.strokeStyle=g;x.lineWidth=j===0?2:1;
   x.beginPath();x.moveTo(a,b);x.lineTo(a+u*.21*sgn,b-u*.13);x.stroke();
   if(j===0)light(a,b,u*.022,'#7cbeff',.8)
  }
  x.restore();
  // The occulting body uncovers the star when the seal is completed.
  const r=min(W*.13,u*(.077+.012*wide)),a=cx-W*(.35*wide+.055)-dx*.11,b=H*(.162+.014*wide)+dy*.17;
  x.save();x.globalAlpha=mix*(1-night*.87);
  light(a,b,r*3.6,'#ff4319',.52+.055*sin(t*2));
  if(art.elements?.naturalWidth){
   x.save();x.globalCompositeOperation='lighter';x.translate(a,b);x.rotate(t*.074);
   x.drawImage(art.elements,16,3,596,549,-r*1.52,-r*1.52,r*3.04,r*3.04);x.restore()
  }
  const eclipse=x.createRadialGradient(a-r*.27,b+r*.26,0,a,b,r);
  eclipse.addColorStop(0,'#241036');eclipse.addColorStop(.93,'#080b26');eclipse.addColorStop(1,'#a64b3c');
  x.fillStyle=eclipse;x.beginPath();x.arc(a-r*.034,b+r*.014,r*(1-.98*night),0,TAU);x.fill();
  circle(a,b,r,'#ffbc70',1.35,1-night);
  const ang=t*.26+.34;
  star(a+cos(ang)*r,b+sin(ang)*r,r*.52,'#ff7934',.87);
  x.restore();
  star(sun,base,u*.16,'#ffd875',.4+.19*sin(t*.89)+.31*night)
 }
 function cloud(type,x0,y0,z,size,alpha,flip=1){
  if(ready.clouds==null)return;
  const [px,py,p]=at(x0,y0,z),w=size*p,h=w*(type?.312:.29);
  if(px+w*.5<0||px-w*.5>W||py-h*.5>H||py+h*.5<0)return;
  x.save();x.translate(px,py);x.scale(flip,1);x.globalAlpha=fade('clouds')*alpha;
  x.drawImage(art.clouds,0,type?534:0,1536,type?490:469,-w*.5,-h*.5,w,h);x.restore()
 }
 function mist(near){
  const {t,u,wide,push}=cam;
  const width=max(W*.56,u*.75);
  for(const side of [-1,1]){
   const m=sin(wind*(near?.47:.23)+side*.84);
   if(!near){
    cloud(0,.5+side*(.36+m*.064),.623+.023*sin(t*.46+side),2.7,width*.85,.76,-side);
    cloud(1,.5+side*(.5+m*.082),.328+.04*m,2.24,width,.62,side)
   }else{
    cloud(0,.5+side*(.5+m*.11+push*.06),.818+.059*m,1.04,width,.67,-side);
    cloud(1,.5+side*(.44+.12*cos(wind*.36+side)+push*.06),.991+.058*m,.61,width*1.42,.95,side)
   }
  }
 }
 // Perspective and gravity change the spacing between drops as they fall.
 function waterfall(a,b,w,seed,opacity){
  const len=w*(.83+.13*seed),stream=w*.029;
  x.save();x.translate(a,b);x.globalCompositeOperation='lighter';x.globalAlpha=opacity;
  // Stagger the flow and break the falls into spray as the wind carries them.
  const sign=seed<.5?1:-1;
  const drift=q=>sign*stream*(1.15*q+2.7*q*q+.44*q*sin(wind*1.5+q*4+seed*32));
  const g=x.createLinearGradient(0,0,0,len);
  g.addColorStop(0,'#b0fff9');g.addColorStop(.23,'#72d8ff98');g.addColorStop(.86,'#79eaff00');
  for(let i=0;i<11;i++){
   const offset=stream*(i-5)*.18;
   x.globalAlpha=opacity*(.29+.13*sin(i*4+wind*1.93));
   x.beginPath();x.moveTo(offset,0);
   for(let j=1;j<=9;j++){
    const q=j/9;
    x.lineTo(drift(q)+offset*(1+q*q*2)+stream*.27*q*cos(7*q+i+wind*3),q*len)
   }
   stroke(g,max(.85,stream*.28))
  }
  for(let n=0;n<41;n++){
   const q=(wind*.62+seed+n*.47)%1,y=q*q*len;
   const d=stream*sin(n*79.51)*(.84+3*q*q*q),l=(.011+.053*q)*len;
   x.globalAlpha=opacity*(1-q)*.52;
   x.beginPath();x.moveTo(drift(q*q)+d,y);
   x.lineTo(drift(q*q+l/len)+d,y+l);stroke('#ddffff',.65+n%3*.31)
  }
  light(drift(.53),len*.53,w*.132,'#8cdfff',opacity*.36,.29)
  x.restore()
 }
 function island(id,x0,y0,z,size,alpha,flip=1,fall=false){
  const vis=fade('islands')*alpha;if(!vis)return;
  const [a,b,k]=at(x0,y0,z),box=rects[id],w=k*size,h=w*box[3]/box[2];
  if(a+w*.5<0||a-w*.5>W||b-h*.5>H||b+h*.5<0)return;
  if(fall){
   const sx=a+w*(id===0?-.31:.29)*flip,sy=b+h*(id===0?.16:.065);
   waterfall(sx,sy,w,x0,vis);
   waterfall(sx+w*.041,sy,w*.58,x0+.019,vis*.8)
  }
  x.save();x.globalAlpha=vis;x.translate(a,b);x.scale(flip,1);
  x.drawImage(art.islands,...box,-w/2,-h/2,w,h);
  if(id===0)light(0,h*.045,w*.116,'#54dfff',.62+.21*sin(cam.t*2.45));
  if(id===3)light(w*.23,-h*.21,w*.158,'#cc69ff',.48+.2*sin(cam.t*1.8));
  if(illum.glow>0)light(w*.3*flip*(a<W/2?1:-1),-h*.17,w*.74,illum.tint,illum.glow*.57);
  x.restore()
 }
 // Lit, rotating polyhedra in camera space. Project the vertices individually.
 const faces=[[0,2,3],[0,3,4],[0,4,5],[0,5,2],[1,3,2],[1,4,3],[1,5,4],[1,2,5]];
 const verts=[[0,-1.23,.12],[.14,.88,-.07],[.95,-.21,0],[0,.08,.68],[-.82,-.27,0],[.19,0,-.68]];
 function shards(near){
  const {u,t,cx,cy,dx,dy,advance,push}=cam;
  const count=calm()||CFGV.vfx===0?13:31;
  for(let i=0;i<count;i++){
   const f=(i*.618+wind*.057+9)%1,z=4.2-3.94*f-advance;
   if((z<.78)!==near||z<=.15)continue;
   const side=i%2?-1:1;
   const px=cx+((.32+.97*(i*.311%1))*W*side-dx)/z;
   const py=cy+((sin(i*3.8)*.79-.08)*H+u*.085*cos(i+t*.39)-dy)/z;
   const r=u*(.011+.019*(i%5)/4)/z;
   if(px< -r*2||px>W+r*2||py< -r*2||py>H+r*2)continue;
   const a=i+t*(.25+i%4*.21),b=i*2.7+t*.636+push*.36;
   const points=verts.map(([xx,yy,zz])=>{
    const x1=xx*cos(a)-zz*sin(a),z1=xx*sin(a)+zz*cos(a);
    const scale=r/(1+z1*r/u);
    return [px+(x1*cos(b)-yy*sin(b))*scale,py+(x1*sin(b)+yy*cos(b))*scale]
   });
   x.save();x.globalAlpha=ease(0,.09,f)*min(1,.44+f)*ease(.15,.39,z);
   for(const [i,j,k] of faces){
    const [a,b]=points[i],[c,d]=points[j],[e,g]=points[k];
    const area=(c-a)*(g-b)-(d-b)*(e-a);if(area<=0)continue;
    const dot=cl(((a+c+e)/3-px)*-side/r+.26-((b+d+g)/3-py)/r);
    x.fillStyle=dot>.78&&illum.glow>.41?illum.tint:dot>.65?'#a48280':dot>.35?'#564267':dot>.14?'#352852':'#19142f';
    x.beginPath();x.moveTo(a,b);x.lineTo(c,d);x.lineTo(e,g);x.closePath();x.fill();stroke('#241631',.56,.76)
   }
   x.restore()
  }
 }
 function paint(){
  camera();sky();wrath.sky();
  const {t,u,wide,cx,cy}=cam;
  const bob=sin(t*.87),sway=sin(t*.54);
  // Distant islands move more slowly than the wind in front of them.
  island(3,.31,.638+.013*bob,4.4,u*.074,.67);
  island(0,.689,.625-.008*bob,4.8,u*.113,.55,-1);
  island(1,.234,.595-.012*sway,3.55,u*.164,.59,-1);
  mist(false);
  island(0,.125+.019*wide,.467+.023*sway,1.93,min(W*.325,u*.33),.94,1,true);
  island(1,.868,.535-.023*bob,1.52,min(W*.36,u*.411),.98,-1,true);
  island(3,.733,.698+.02*bob,1.29,u*.121,.93,-1);
  island(3,.285,.737-.03*sway,1.04,u*.149,.94);
  mist(true);shards(false);
  // Haze and reflected skill light, before characters and controls.
  x.fillStyle='rgba(10,6,32,'+(.085+.11*pose.power+.22*pose.close)+')';x.fillRect(-12,-12,W+24,H+24);
  if(illum.glow>.01){
   for(const side of [-1,1])light(cx+side*.369*W,cy-.113*H,u*.575,illum.tint,illum.glow*.42,.79);
   light(cx,cy,u*.78,illum.tint,illum.glow*.51,.18)
  }
 }
 function foreground(){
  const {t,u,f,wide,cx}=cam;
  // Near columns drift past the camera. Keep a clear lane for the actors.
  const opacity=(.56+.44*wide)*(1-pose.close*.61);
  const guard=side=>ease(.09,.36,side===1?1-pose.ax/W:pose.ax/W);
  const margin=.018*(1-wide);
  island(2,-.098-margin,.685+.028*cos(t*.49),.73,u*.586,opacity*guard(-1));
  island(3,1.07+margin,.796+.047*sin(t*.45),.61,u*.524,opacity*guard(1),-1);
  shards(true);
  if(f<1&&fade('islands')>0){
   const w=max(W*.92,H*.925)/(1-.975*f),h=w*663/530;
   const a=cx-w*.518,b=.49*H-h*.446;
   if(f<.82){
    x.save();x.globalAlpha=fade('islands')*(1-ease(.42,.78,f));
    x.drawImage(art.islands,...rects[2],a,b,w,h);
    const inner=w*.128;
    light(cx-inner,H*.57,h*.19,'#ffc067',.33,1.9);
    light(cx+inner,H*.37,h*.15,'#ffa264',.28,1.9);x.restore()
   }
  }
 }
 return {paint,foreground}
})();
