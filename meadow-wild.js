// Entirely cosmetic. Use the map's wind, game clock and drawing passes. Keep the
// placement seed, collision arrays, enemy spawns and simulation RNG untouched.
function createWoodland({wind,crown,visible,still,lite,flowerbeds}){
 const {abs,hypot,sin,cos,min,max,floor,PI}=Math,TAU=2*PI;
 const clamp=v=>min(1,max(0,v));
 const bell=v=>4*v*(1-v);
 let now=0,sun=1,water,river=[],masks=[],itemsFor,forest=[],fieldRef,roots,rootCount,mirror;
 const channel=()=>depBuild().L.find(f=>f.k==='stream');
 function begin(t,day){
  now=t;sun=day;
  if(!cpOk())return;
  const f=channel();if(!f)return;
  if(water!==f.pts)trace(f);
  // Below the village cache, so ripples pass under the arch and both guards.
  if(river.length&&cam.x<1260&&cam.y<2430&&cam.y+H>515)current()
 }
 // The old camp's circular turf could paint over the river in the NW. Feather
 // just its shoreline in the cached grass, keeping the original river coordinates.
 function banks(){
  if(!cpOk())return;
  const f=channel();if(!f)return;
  g.save();g.translate(-CX,-CY);g.globalCompositeOperation='destination-out';
  for(const [width,a] of [[31,.23],[18,.55],[7,1]])cpLine(g,f.pts,f.w+width,'#fff',a);
  g.restore()
 }
 function riverProps(f,it){
  if(itemsFor===f.pts)return;
  itemsFor=f.pts;
  masks=it.filter(([,k])=>!k.startsWith('REEDS_')&&k!=='BANK_ROCKS').map(([y,k,x,w])=>{
   const r=CPG.M[k],h=w*r[3]/r[2];
   return [x,y-h*.48,w*.49+2,h*.46+2]
  });
  const stones=depBuild().L.find(f=>f.k==='cpx')?.L.find(q=>q[0]==='STEPPING_STONES');
  if(stones)masks.push([stones[1],stones[2]-16,24,16])
  protectProps()
 }
 // Arc length, rather than point index, gives a steady downstream velocity.
 // Skip the duplicated control point at the bend, blending adjacent normals.
 function trace(f){
  water=f.pts;river=[];
  let length=0;
  for(let i=1;i<water.length;i++){
   const [x,y]=water[i-1],dx=water[i][0]-x,dy=water[i][1]-y,d=hypot(dx,dy);
   if(d<.01)continue;
   for(let u=river.length*3-length;u<d;u+=3)river.push({x:x+dx*u/d,y:y+dy*u/d});
   length+=d
  }
  for(let i=0;i<river.length;i++){
   const a=river[max(i-3,0)],b=river[min(i+3,river.length-1)],p=river[i];
   const l=hypot(b.x-a.x,b.y-a.y)||1;
   p.nx=(a.y-b.y)/l;p.ny=(b.x-a.x)/l;p.radius=f.w*.5-1.6;
   p.seed=i*2.39996;p.angle=Math.atan2(p.ny,p.nx)
  }
  protectProps()
 }
 function protectProps(){
  if(!water||itemsFor!==water)return;
  for(const p of river){
   p.strength=1;
   for(const [x,y,w,h] of masks){
    if(abs(p.x-x)>w+26||abs(p.y-y)>h+25)continue;
    const clear=hypot((p.x-x)/(w+4),(p.y-y)/(h+2));
    p.strength=min(p.strength,clamp((clear-1)*1.55))
   }
  }
 }
 // A narrow reflection map of the willows and reeds on the bank. Sample
 // different strips at each bend, with a small displacement from surface waves.
 function reflections(){
  const c=document.createElement('canvas');c.width=64;c.height=288;
  const a=c.getContext('2d');
  a.fillStyle='#07819c';a.fillRect(0,0,64,288);
  for(let i=0;i<9;i++){
   const side=i%2===1;
   a.save();a.translate(side?64:0,16+i*32);a.rotate(side?-PI*.5:PI*.5);
   const id=['WILLOW','BIRCH','OAK_BIG','REEDS_B'][i%4];
   a.drawImage(CPG.I.a,...CPG.M[id],-32,-38-8*sin(i*2.1),64,54);
   a.restore()
  }
  return c
 }
 function current(){
  const simple=lite(),speed=now*9.6,n=river.length;
  g.save();g.lineCap='round';g.lineJoin='round';
  const padding=28,left=cam.x-padding,right=cam.x+W+padding,top=cam.y-padding,bottom=cam.y+H+padding;
  // Short, broken reflections remain parallel to the horizon while streaks,
  // drifting leaves and foam follow the local tangent, including around bends.
  if(!simple&&!mirror)mirror=reflections();
  for(let i=3;i<n-4;i+=simple?4:1){
   const p=river[i],{x,y,nx,ny,radius:r,seed:s}=p;
   if(x<left||x>right||y<top||y>bottom)continue;
   if(p.strength===0)continue;
   const strength=p.strength??1;
   if(!simple){
    const ripple=sin(now*3.8-i*.63)+.66*cos(now*2.4+i*1.19);
    const row=(i*3.8+3.3*ripple+288)%281;
    g.save();g.translate(x,y);g.rotate(p.angle);
    g.globalAlpha=(.25+.065*ripple)*strength;
    g.drawImage(mirror,3+ripple*1.6,row,57,4,-r,-1.72,r*2,3.5);g.restore()
   }
   if(i%2===0)continue;
   const phase=i*.23+1.7*sin(i*.053),light=(.5+.5*cos(phase-now*1.17))**3;
   const cross=sin(s*11.1+now*1.6)*r*.54,u=x+nx*cross,v=y+ny*cross;
   const bright=.5+.5*sin(s*5.12+now*3.7);
   const width=.8+4.7*bright;
   g.globalAlpha=(.14+.67*light)*strength;
   g.fillStyle=sun>.46?(bright>.68?'#fff6ba':'#c4fff6'):'#b8ecff';
   g.beginPath();g.ellipse(u,v,width,.32+light*.5,-.05,0,TAU);g.fill();
   if(!simple&&bright>.66){
    g.globalAlpha=(.27+light*.66)*strength;g.fillRect(u-2.4,v+2,3.3,.8);
    if(light>.78&&i%3){
     g.fillStyle='#fffce6';g.globalAlpha=clamp((bright-.68)*3.25)*light*strength;
     g.beginPath();g.moveTo(u,v-4.5);g.lineTo(u+.7,v-.65);g.lineTo(u+3.7,v);
     g.lineTo(u+.7,v+.4);g.lineTo(u,v+4.5);g.lineTo(u-.6,v+.4);g.lineTo(u-3.7,v);
     g.lineTo(u-.7,v-.65);g.closePath();g.fill()
    }
   }
   if(simple)continue;
   const side=i%4===1?1:-1;
   const bx=x+nx*side*(r-1.9),by=y+ny*side*(r-1.9);
   g.fillStyle=side>0?'#092d36':'#a4ead0';g.globalAlpha=(.24+.12*sin(s+now))*strength;
   g.beginPath();g.ellipse(bx,by,3+sin(phase+now),1.4+sin(s),p.angle-PI/2,0,TAU);g.fill()
  }
  for(let lane=-1;lane<=1;lane++){
   const step=simple?16:9,distance=speed*(lane===0?1.24:.84)+3.7*lane+step,offset=distance%step;
   for(let j=offset;j<n-4;j+=step){
    const i=floor(j),p=river[i],q=river[i+1];
    if(p.x<left||p.x>right||p.y<top||p.y>bottom)continue;
    const a=j-i,dx=p.nx+(q.nx-p.nx)*a,dy=p.ny+(q.ny-p.ny)*a;
    const w=lane*p.radius*.52+sin(j*.13+lane*6-now*.86)*2;
    const x=p.x+(q.x-p.x)*a+w*dx,y=p.y+(q.y-p.y)*a+w*dy;
    if(p.strength===0)continue;
    const fade=(p.strength??1)*(1-a)+(q.strength??1)*a;
    const b=sin(j*.34+lane-now*1.8),l=4.7+2.6*b;
    g.lineWidth=lane===0?1.1:.8;g.globalAlpha=(.37+.24*b)*fade;g.strokeStyle='#c3fcff';
    g.beginPath();g.moveTo(x-dy*l,y+dx*l);g.quadraticCurveTo(x+b*dx*2,y+b*dy*2,x+dy*l*.6,y-dx*l*.6);g.stroke();
    g.fillStyle='#fff';g.beginPath();g.arc(x+dy*l*.52+dx*1.6,y-dx*l*.52+dy*1.6,.78,0,TAU);g.fill();
    if(!simple&&lane===1&&Math.round((j-distance)/step)%7===0){
     g.globalAlpha=.92*fade;g.fillStyle='#f0bf58';g.beginPath();g.ellipse(x,y,3,1.45,j*.31,0,TAU);g.fill()
    }
   }
  }
  g.restore()
 }
 // Small satellite groves, with an irregular margin along the stream. Tests
 // against the map geometry are paid only on a scenery rebuild.
 function seedForest(){
  forest=[];fieldRef=VM.P;roots=trees[0];rootCount=trees.length;
  const r=rng(52187),map=MAPS[1],P=CP9.pond;
  const keep=[...map.gates,...Object.values(map).filter(p=>p&&Number.isFinite(p.x)&&Number.isFinite(p.y))];
  const sites=[...CP9.fish,CP9.camp,[1320,2261],[TNE.x,TNE.y],[TG.x,TG.y]];
  const obstacles=VM.P.filter(o=>['rock','mrock','log','stump'].includes(o.k));
  const types=['OAK','BIRCH','PINE_SMALL','OAK_BIG','POPLAR','PINE','FRUIT_TREE','BIRCH','BLOSSOM','MAPLE'];
  function plant(x,y,w,k){
   const z=w*.43,h=CPG.M[k][3]*w/CPG.M[k][2],d=hypot(x-CX,y-CY);
   if(x<24||y<24||x>WW-24||y>WH-24||d<522+z*.65)return;
   if(d<740&&(abs(x-CX)<66+z||abs(y-CY)<62+z))return;
   if(hypot((x-P.x)/(P.rx+z+14),(y-P.y)/(P.ry+z+14))<1)return;
   if(keep.some(o=>hypot(o.x-x,o.y-y+h*.32)<85+z))return;
   if(sites.some(([u,v])=>hypot(x-u,y-v)<(u===1320||u===TNE.x?193:94)+z))return;
   if(trees.some(o=>abs(o.x-x)<o.r*1.36+z&&abs(o.y-y)<o.r*1.34+z*.74))return;
   if(forest.some(o=>abs(o.x-x)<(o.w+w)*.36&&abs(o.y-y)<(o.w+w)*.28))return;
   if(obstacles.some(o=>abs(o.x-x)<z*.6+12&&abs(o.y-y)<16))return;
   if(cpBad(x,y,z*.71,'t'))return;
   forest.push({x,y,k,w,h,f:r()>.5})
  }
  for(const o of trees){
   if(o.inv||o.pp||o.k||r()<.23)continue;
   const zone=r(),count=zone<.38?4:2,base=r()*TAU;
   for(let j=0;j<count;j++){
    const a=base+j*1.63,d=44+r()*49,x=o.x+cos(a)*d,y=o.y+sin(a)*d;
    const k=zone<.32?(j%2?'BIRCH':'PINE'):types[floor(r()*types.length)];
    plant(x,y,(k==='POPLAR'?23:40)+r()*(k==='POPLAR'?13:37),k)
   }
  }
  // Mix willows, pale birches and low saplings along both banks.
  for(let i=7;i<river.length;i+=16){
   const p=river[i],side=hypot(p.x-CX,p.y-CY)<620||r()<.58?1:-1;
   for(let j=0;j<3;j++){
    const d=side*(j===0?58:85+r()*88),k=j===0?(i%5<2?'WILLOW':'BIRCH'):types[floor(r()*types.length)];
    plant(p.x+p.nx*d+12*r()-6,p.y+p.ny*d+32*r()-16,k==='POPLAR'?33:48+r()*31,k)
   }
  }
  forest.sort((a,b)=>a.y-b.y)
 }
 function woods(){
  if(fieldRef!==VM.P||roots!==trees[0]||rootCount!==trees.length)seedForest();
  g.save();const simple=lite();
  for(let i=0;i<forest.length;i++){
   const {x,y,k,w,h,f}=forest[i];if(y>cam.y+H+155)break;
   if((simple&&i%2)||!visible(x,y,w*.6,h))continue;
   groundWash(g,x+7,y+2,w*.65,w*.185,'#0a2524c6');
   crown(CPG.I.a,...CPG.M[k],x,y,w,h,f,k,now);
   if(!simple&&i%3!==2)cpSpr(g,i%3?'FERN':'BUSH_BERRY',x+(f?1:-1)*w*.18,y+4,w*.36,f)
  }
  g.restore()
 }
 // Retain the original tent sprite, ropes, stakes and contact shadow. The
 // doorway and pennant are fabric surfaces pinned to the frame at one end.
 const homes=[];
 function resetHomes(){homes.length=0}
 function home(id,x,y,w,f){
  if(!['family_tent','command_tent','healer_tent'].includes(id))return false;
  const rect=CHD.f[id];
  homes.push({id,x:x+CX,y:y+CY,w,h:w*rect[3]/rect[2],f});return true
 }
 let puff;
 function smoke(x,y,size){
  if(!puff){
   puff=document.createElement('canvas');puff.width=puff.height=72;
   const c=puff.getContext('2d'),rand=rng(174);
   groundWash(c,36,36,34,31,'#dedad0a8');
   for(let i=0;i<15;i++){
    const a=rand()*TAU,d=rand()*16;
    groundWash(c,35+cos(a)*d,34+sin(a)*d,11+rand()*9,15,i%3?'#fff6df60':'#a9b7c347')
   }
  }
  const n=lite()?7:15,phase=abs(x*.037+y*.15);
  g.save();
  for(let j=0;j<n;j++){
   const u=(now*.302+j/n+phase)%1,age=u*3.31;
   const gust=wind(x,y,now-age*.63);
   const bend=u*(13+gust*27+6*sin(phase+now*1.31-u*4));
   const px=x+size*(bend+sin(u*11+phase-now*2.7)*u*7),py=y-size*u*(65+5*cos(phase+now-age));
   const radius=size*(3.2+u*(17+4*sin(phase+j)));
   g.globalAlpha=(.54-.1*sun)*(1-u)**1.42*clamp(u*15)*(lite()?1.65:1);
   g.drawImage(puff,px-radius,py-radius,radius*2,radius*2)
  }
  g.restore()
 }
 function stove(x,y,s){
  g.save();g.translate(x,y);g.scale(s,s);
  const iron=g.createLinearGradient(-2.1,0,2.1,0);
  iron.addColorStop(0,'#312326');iron.addColorStop(.37,'#b38961');iron.addColorStop(.78,'#57453c');iron.addColorStop(1,'#281e19');
  g.fillStyle=iron;g.fillRect(-2,-13,4,14);
  g.fillStyle='#3b251f';g.fillRect(-2.7,-11.8,5.4,1.3);g.fillRect(-2.5,-5,5,1.1);
  g.beginPath();g.moveTo(-4,-13);g.lineTo(0,-16);g.lineTo(4,-13);g.closePath();g.fill();
  g.strokeStyle='#dfac6c';g.lineWidth=.7;g.beginPath();g.moveTo(-3,-13.6);g.lineTo(0,-15.8);g.stroke();
  g.restore();smoke(x,y-15*s,s)
 }
 function drape(x,y,length,sign,amount,color,trim){
  g.save();g.translate(x,y);g.scale(sign,1);
  const edge=amount*sign-2,dy=length-abs(amount)*.55;
  const fold=g.createLinearGradient(-2,0,7,0);
  fold.addColorStop(0,'#392322');fold.addColorStop(.24,color);fold.addColorStop(.47,trim);fold.addColorStop(.95,color);
  g.beginPath();g.moveTo(-2,0);g.lineTo(4.5,-1);
  g.bezierCurveTo(6,length*.28,2.7+edge,dy*.66,6+edge,dy-1);
  g.quadraticCurveTo(edge+2,dy+2.1,edge-2,dy);
  g.bezierCurveTo(edge+.6,dy*.76,-4+edge*.24,length*.36,-2,0);
  g.fillStyle=fold;g.fill();g.lineWidth=.78;g.strokeStyle='#382118d8';g.stroke();
  g.strokeStyle=trim;g.lineWidth=.7;g.beginPath();g.moveTo(-.5,.4);
  g.bezierCurveTo(-3.4+edge*.28,length*.34,edge+1,dy*.66,edge-.6,dy-1.1);g.stroke();
  g.strokeStyle='#39242188';g.beginPath();g.moveTo(2,.6);g.quadraticCurveTo(1,dy*.6,edge+2,dy-.5);g.stroke();
  g.strokeStyle=trim;g.lineWidth=.45;g.beginPath();g.moveTo(edge-1.7,dy-1);
  g.quadraticCurveTo(edge+2,dy+.5,edge+5.8,dy-2);g.stroke();
  oval(.9,.24,4,1.48,'#47291e');oval(.9,-.1,3.8,.86,'#b88543',-.09);
  oval(-.55,-.28,1.1,.43,'#ffdf87');g.restore()
 }
 function pennant(x,y,s,t,bend){
  g.save();g.translate(x,y);g.scale(s,s);g.lineJoin='round';
  g.fillStyle='#503222';g.fillRect(-.9,-13,1.8,15);
  const tip=3.5+3*sin(t*4.1)+bend*3,span=21+5*bend,wave=2.3*sin(t*4.1-2.3);
  g.translate(0,-13);g.beginPath();g.moveTo(0,0);
  g.bezierCurveTo(10,wave,13,tip-3,span,tip);g.lineTo(span-6,tip+4);g.lineTo(span,tip+8);
  g.bezierCurveTo(14,tip+4,7,9+wave,0,9);g.closePath();g.fillStyle='#254580';g.fill();
  g.lineWidth=1;g.strokeStyle='#f1c477';g.stroke();
  g.fillStyle='#fce299';g.beginPath();g.moveTo(7,1.5);g.lineTo(9.3,4.7);g.lineTo(7,7.6);g.lineTo(4.7,4.7);g.closePath();g.fill();
  g.fillStyle='#ffdc8b';g.beginPath();g.arc(0,0,1.8,0,TAU);g.fill();g.restore()
 }
 function shelters(){
  for(const o of homes){
   const {id,x,y,w,h,f}=o;
   if(!visible(x,y,w,h+106))continue;
   const cmd=id==='command_tent',healer=id==='healer_tent',s=w/(cmd?90:70);
   const gust=wind(x,y,now-.09),a=sin(now*3.26+x*.23+y*.012);
   // The stove sits behind the ridge. The lantern stays on the unmirrored door jamb.
   if(!healer)stove(x+(f?1:-1)*w*.229,y-h*(cmd?.706:.801),s);
   if(cmd){
    // Leave off the old fixed flag. The new pole meets the same ridge cap.
    const [sx,sy,sw,sh]=CHD.f[id],cut=19;
    g.drawImage(CHI.img,sx,sy+cut,sw,sh-cut,x-w/2,y-h+h*cut/sh,w,h*(1-cut/sh))
   }else chSpr(id,x,y,w,f);
   const dir=f?-1:1,door=x+(cmd?-.053:healer?-.04:-.125)*w*dir;
   g.save();g.translate(door,y);g.scale(s,s);
   const base=cmd?-29:healer?-22:-25;
   const strength=still()?0:(2.9*gust+1.05*a+.9*sin(now*5.22+y*.33));
   const shade=cmd?'#293472':healer?'#a4442b':'#b2885b';
   const gold=cmd?'#dcb068':healer?'#ffe7b4':'#ffdda0';
   for(const side of [-1,1])drape(side*(cmd?13.1:healer?12:9.3),base,cmd?22:healer?16:18,side,
    strength*(side===1?1.26:.87),shade,gold);
   g.restore();
   if(cmd)pennant(x+w*.012,y-h*.884,s,now,gust);
   if(sun<1){
    g.save();g.globalCompositeOperation='lighter';g.globalAlpha=(1-sun)*.84;
    groundWash(g,door,y-h*.213,w*.27,h*.31,'#ff9321de');
    groundWash(g,door+dir*3,y-2,w*.46,h*.11,'#ffad3a8e');g.restore()
   }
  }
  if(visible(CX+262,CY-304,70,110))smoke(CX+261.5,CY-302,1.16)
 }
 // Each rabbit has two safe grazing spots. Extend the hind legs at takeoff,
 // fold them on the landing, then pause for a sniff and an occasional ear flick.
 const burrows=[
  [-359,-69,37,2],[-179,-194,39,6],[-132,166,28,8],[-360,208,43,0],
  [178,-166,35,5],[315,76,38,1],[78,232,22,4],[-589,-157,32,3],
  [-632,200,45,8],[-509,-302,40,1],[121,408,28,7]
 ];
 function oval(x,y,w,h,c,rot=0){
  g.fillStyle=c;g.beginPath();g.ellipse(x,y,w,h,rot,0,TAU);g.fill()
 }
 function rabbit(b,i){
  const [u,v,span,phase]=b,cx=CX+u,cy=CY+v;
  if(!visible(cx,cy,span+30,42))return;
  const t=now+phase,dir=t%10<5?1:-1,f=t%5,progress=clamp(f/1.36)*3;
  const beat=progress%1,hop=bell(beat),a=dir>0?progress/3:1-progress/3;
  const x=cx+(a-.5)*span,y=cy+sin(PI*a)*4;
  if(abs(x-me.x)<18&&abs(y-me.y)<30)return;
  const fur=i%3===1?'#bf8c62':'#d7ccb8',belly=i%3===1?'#ffdab0':'#fff7df';
  const flick=sin(t*8)*(.14+.22*max(0,sin(t*3))),sniff=max(0,sin(t*3.1))*2.1*(1-hop);
  g.save();g.globalAlpha=.24+.76*sun;
  oval(x+1,y+1,8-hop,2.9,'#13202188');g.translate(x,y-hop*(4.6+i%3));g.scale(dir,1);
  oval(-7,-5,2.55,2.35,belly);oval(-.5,-5.4,6.6+hop,4.8-.7*hop,'#65463d');
  const coat=g.createLinearGradient(-1,-10,-1,-1);
  coat.addColorStop(0,belly);coat.addColorStop(.48,fur);coat.addColorStop(1,'#8d735f');
  oval(-1,-5.8,6+hop,4.4-.77*hop,coat);oval(-3,-5,3.85,4.2,coat);
  oval(-3.4-hop*3.6,-1.5,3.1,1.28,belly,.08-hop*.38);
  oval(3.8+hop*1.9,-1.4,2.35,1.08,belly,-hop*.22);
  g.translate(4.9,-7.7+sniff);g.rotate(-.12+.12*sniff);
  for(let j=0;j<2;j++){
   const angle=-.68+j*.64+flick-.46*hop;
   oval(j*2-2+sin(angle)*3,-5,1.55,4.5,fur,angle);
   oval(j*2-2+sin(angle)*3,-5, .61,3.25,'#df9682',angle)
  }
  oval(0,0,4,3.8,fur);oval(2,1.4,2.7,1.95,belly);oval(1.5,-.7,1.05,1.18,'#28171d');
  oval(1.8,-1,.32,.36,'white');oval(4.25,.75,.71,.63,'#bc7766');g.restore()
 }
 function wildlife(){
  if(sun>.06)for(let i=0;i<burrows.length;i+=lite()?2:1)rabbit(burrows[i],i)
 }
 const hues=[['#198de2','#a6fbff'],['#eb701c','#ffe950'],['#bd52dc','#ffdeff'],['#ffbc39','#ffffe8']];
 function butterfly(x,y,i){
  const t=now,p=i*7.823,fly=.5+.5*sin(t*1.21+p);
  const dx=sin(p+t*1.67)*fly*25+sin(t*3.32+p)*4,dy=cos(p+t*2.31)*fly*9;
  x+=dx;y+=dy-8-fly*18+sin(t*5.3+p)*2;
  if(abs(x-me.x)<19&&abs(y-me.y+18)<36)return;
  const open=.23+.77*abs(sin(t*(9+i%4)+p)),[hue,light]=hues[i%4];
  g.save();g.globalAlpha=sun*.98;g.translate(x,y);
  const size=.82+.15*sin(p);g.scale(size,size);
  g.rotate(.72*sin(t*1.67+p+PI*.5)+.18*cos(t*2.31+p));
  oval(0,0,.8,3.54,'#382127');
  for(const sign of [-1,1]){
   g.save();g.scale(open*sign,1);
   g.beginPath();g.moveTo(0,.2);g.bezierCurveTo(2,-4.9,8.3,-7.3,7.3,-2.6);
   g.quadraticCurveTo(7,-.6,4.6,.45);g.bezierCurveTo(7.8,4,2.8,6.2,.3,1.8);
   g.closePath();g.fillStyle=hue;g.strokeStyle='#302646';g.lineWidth=.97;g.fill();g.stroke();
   oval(3.5,-1.9,2.45,.98,light,-.65);oval(3.3,2.1,1.3,.94,light,.6);
   oval(6.05,-3.6,.68,.59,'#ffffe5');g.restore()
  }
  g.restore()
 }
 // A looping flight path in world space. Never move the flock with the camera.
 function swallow(x,y,facing,s,seed){
  if(!visible(x,y,24,26)||abs(x-me.x)<26&&abs(y-me.y+17)<37)return;
  const t=now+seed,glide=clamp(sin(t*1.75)*2+.35);
  const wing=sin(t*18.3)*glide+(1-glide)*.49,span=11.7-abs(wing)*2.6;
  g.save();g.translate(x,y);g.scale(facing*s,s);g.rotate(.13*sin(t*1.76));
  for(const side of [1,-1]){
   g.save();g.scale(1,side);
   const tip=span+side*wing*4;
   g.beginPath();g.moveTo(2,0);g.quadraticCurveTo(2.9,tip*.64,-6.5,tip);
   g.lineTo(-4.6,tip*.54);g.quadraticCurveTo(-5.6,3.8,-2.5,-.1);g.closePath();
   g.fillStyle=side>0?'#172536':'#30436a';g.strokeStyle='#111b2d';g.lineWidth=.9;g.fill();g.stroke();
   g.beginPath();g.moveTo(1,1);g.lineTo(-.2,tip*.53);g.lineTo(-2.7,tip*.65);
   g.lineTo(-1.9,1);g.closePath();g.fillStyle='#93c0d4';g.fill();
   g.restore()
  }
  g.fillStyle='#14243b';g.beginPath();g.moveTo(4,-1.7);g.lineTo(-4,-1.4);g.lineTo(-11,-3.8);
  g.lineTo(-6,0);g.lineTo(-11,3.8);g.lineTo(-4,1.4);g.lineTo(4,1.7);g.closePath();g.fill();
  oval(1,0,4.8,2.17,'#192e4c');oval(1.3,1.1,3.7,1,'#fff7d9');oval(4.5,.5,1.64,1.59,'#eb7b3a');
  g.fillStyle='#131d2d';g.fillRect(5.7,0,2.9,.84);g.restore()
 }
 let garden,flowers=[];
 function flight(){
  if(sun<.06)return;
  if(garden!==flowerbeds()){
   garden=flowerbeds();
   flowers=garden.filter(o=>o.k?.startsWith('FLOWERS_')).filter((p,i)=>i%4===0);
   for(const [x,y] of [[-335,-65],[-167,-195],[-92,-121],[-385,-211],[-280,-172],[-189,165],[134,106],[285,-119],[-560,-142],[-583,-274],[-596,113],[67,163],[-132,64]])flowers.push({x:CX+x,y:CY+y})
  }
  g.save();
  for(let i=0;i<flowers.length;i+=lite()?2:1){
   const {x,y}=flowers[i];if(visible(x,y,43,58))butterfly(x,y,i)
  }
  if(!lite()&&fieldRef)for(let i=0;i<fieldRef.length;i+=5){
   const o=fieldRef[i];if(o.k==='flower'&&visible(o.x,o.y,45,55))butterfly(o.x,o.y,i)
  }
  if(!still()){
   g.globalAlpha=sun;
   for(let i=0;i<5;i++){
    const phase=(now*(.083+i*.0013)+i*.21+.04)%1,dir=i%2?1:-1;
    const x=CX+(phase-.5)*dir*2010,y=CY-416+183*i+sin(phase*TAU+i)*80;
    for(let n=0;n<(lite()?1:3);n++)swallow(x-dir*n*29,y+(n===1?22:n===2?-16:0)+sin(now*2.6+i+n)*5,dir,1.06-n*.14,i+n*.281)
   }
  }
  g.restore()
 }
 return {begin,banks,woods,home,resetHomes,shelters,flight,wildlife,riverProps}
}
