// Map 1 only. All positions below are visual. Never edit the navigation or collision trees.
const meadow=(()=>{
 const {sin,cos,abs,hypot,min,max}=Math,turn=Math.PI*2;
 const reduced=window.matchMedia('(prefers-reduced-motion: reduce)');
 const on=()=>curMap===1&&api.enabled;
 const living=()=>on()&&api.enhanced;
 const still=()=>reduced.matches||CFGV.vfx===0;
 const lite=()=>LOWQ||LITEQ;
 const visible=(x,y,w,h)=>x>=cam.x-w&&x<=cam.x+W+w&&y>=cam.y-28&&y<=cam.y+H+h;
 const wash=(x,y,w,h,c)=>groundWash(g,x,y,w,h,c);
 let floor=null,ready=false,ordered=[],revision,hd=false,plants=[],day=1,time=0;
 // Root locations relative to the campfire. Keep a gap at every entrance and under signs.
 const grove=[
  [-370,-184,111,'OAK_BIG'],[-144,-186,86,'BLOSSOM'],[-102,-377,79,'PINE'],
  [94,-374,74,'OAK_BIG'],[213,-319,64,'BIRCH'],[399,-187,72,'PINE'],
  [231,-112,81,'FRUIT_TREE'],[319,-66,69,'BLOSSOM'],[420,-58,63,'PINE_SMALL'],
  [420,132,62,'BIRCH'],[385,220,74,'OAK_BIG'],[253,315,59,'MAPLE'],
  [135,443,77,'BLOSSOM'],[61,314,45,'PINE_SMALL'],[-89,359,79,'FRUIT_TREE'],
  [-297,339,52,'BIRCH'],[-369,232,68,'PINE'],[-405,190,65,'OAK_BIG'],
  [-242,212,65,'BLOSSOM'],[-453,99,52,'PINE_SMALL'],[-209,-82,55,'OAK_BIG']
 ];
 // Clumps along the fence, with shorter trees on the plaza side. The paths
 // through the camp and the silhouettes of stalls and tents remain open.
 const extra=[
  [-421,-149,31,'POPLAR'],[-319,-173,54,'BIRCH'],[-324,-256,49,'PINE_SMALL'],
  [-235,-338,63,'OAK'],[-161,-392,54,'PINE_SMALL'],[-61,-334,26,'POPLAR'],
  [-99,-193,57,'OAK'],[-171,-156,28,'SAPLING'],[-337,-51,47,'FRUIT_TREE'],
  [58,-363,28,'POPLAR'],[170,-217,70,'MAPLE'],
  [375,-217,29,'POPLAR'],[346,-250,39,'PINE_SMALL'],[272,-98,45,'OAK'],
  [173,-94,42,'PINE_SMALL'],[360,-60,31,'SAPLING'],
  [314,158,76,'WILLOW'],[425,188,50,'PINE_SMALL'],[406,96,26,'POPLAR'],
  [125,128,44,'OAK'],[61,436,31,'POPLAR'],[260,375,47,'OAK'],
  [-49,360,29,'POPLAR'],[-214,389,44,'PINE_SMALL'],[-316,287,53,'MAPLE'],
  [-353,165,52,'FRUIT_TREE'],[-204,173,44,'OAK'],[-88,185,60,'WILLOW'],
  [-61,228,33,'PINE_SMALL'],[-160,137,29,'SAPLING'],
 ];
 const bare=[
  [-260,106,71,48],[-280,-108,68,56],[159,-130,52,42],[254,24,63,49],
  [58,-176,43,42],[90,-295,100,45],[-180,-320,71,45],[-145,228,65,62],
  [174,240,65,63],[335,283,58,49],[-234,329,48,24],[58,246,21,29],
  [-180,101,47,34],[224,-82,47,21],[-426,148,20,18],[-408,76,31,20],[291,-305,58,28],[230,98,68,23],[-391,105,48,51],[-124,387,43,20],[112,342,62,25],[-239,196,18,13],[122,169,24,30],[313,-220,63,48],[-389,111,38,31]
 ];
 function prepare(){
  if(!on())return;
  time=still()?0:performance.now()*.001;
  const hour=window.DNH??campDay().h;
  day=min(1,max(0,min(hour-5,19.5-hour)/1.85));
  if(living())wild.begin(time,day);
  if(!floor&&HDI.on&&!lqHD()){
   floor=new Image();floor.decoding='async';
   floor.onload=()=>{ready=floor.naturalWidth>0;if(on())CAMP.cache=null};
   floor.src='meadow-floor.webp'
  }
 }
 // Warm hand-set flagstones fade into the existing roads. Keep the original if art isn't loaded.
 function plaza(ry){
  if(!on()||!ready)return false;
  g.save();g.scale(1,ry);g.beginPath();g.arc(0,0,139.2,0,turn);g.clip();
  const w=932;
  g.drawImage(floor,-w*.5,-w*.453,w,w);
  const ring=g.createRadialGradient(0,0,20,0,0,140);
  ring.addColorStop(0,'#4f30196b');ring.addColorStop(.34,'#54231910');
  ring.addColorStop(.78,'#80563606');ring.addColorStop(1,'#341f1b52');
  g.fillStyle=ring;g.fillRect(-141,-141,282,282);
  g.restore();return true
 }
 function turf(){
  if(!ready||!cpOk())return;
  // Use only the grass corners of the existing painted tile. Soft edges hide joins.
  const n=288,c=document.createElement('canvas');c.width=c.height=n;
  const a=c.getContext('2d'),r=rng(257);
  a.drawImage(floor,0,0,183,174,0,0,n,n);
  a.globalCompositeOperation='destination-in';
  const m=a.createRadialGradient(n/2,n/2,30,n/2,n/2,144);
  m.addColorStop(0,'#fff');m.addColorStop(1,'#fff0');a.fillStyle=m;a.fillRect(0,0,n,n);
  g.save();
  for(let i=0;i<92;i++){
   const angle=turn*r(),d=145+269*r(),s=100+r()*112;
   g.globalAlpha=.23+r()*.26;
   g.drawImage(c,cos(angle)*d-s*.5,sin(angle)*d-s*.5,s,s)
  }
  g.restore()
 }
 function props(list){
  const move={DOG:[-95,41],CAT:[98,42],CHICKEN_COOP:[295,-331],
   GOAT:[-125,397],WATER_BARREL:[-116,-68],WHEELBARROW:[-394,61],
   TABLE_STOOLS:[116,312],CAULDRON:[62,394],LAUNDRY_LINE:[-292,-329]};
  return list.filter(([id])=>!['BANNER_CAMP','CHICKEN','CHICKEN_BROWN'].includes(id))
   .map(([k,x,y,w,f])=>[k,...(move[k]||[x,y]),w,f])
 }
 function lamp(a){
  const x=cos(a)*140,y=sin(a)*122;
  if(!visible(CX+x,CY+y,32,62))return;
  cpShd(g,x+2,y,12,4,.45);chSpr('lantern_post',x,y+2,20,x>0);
  if(day<1){g.save();g.globalCompositeOperation='lighter';
   wash(x,y-25,27,24,'#ffb6515c');wash(x,y-25,9,10,'#ffc35993');g.restore()}
 }
 function bridge(x){
  // The two sentries stand 30 units either side of the road. Continue the
  // stone paving to small landings under their feet, beyond the arch.
  g.save();
  const pat=cpPat(g,'cobble',.39);
  for(const side of [-1,1]){
   const bx=x-9,by=side*32;
   wash(bx+1,by+7,36,16,'#0c282bce');
   g.beginPath();g.roundRect(bx-24,by-12,48,29,8);
   g.lineWidth=3;g.strokeStyle='#61574b';g.stroke();g.fillStyle=pat;g.fill();
   g.beginPath();g.moveTo(bx-21,by+side*12);g.lineTo(bx+21,by+side*12);
   g.lineWidth=2;g.strokeStyle='#d2b27d';g.stroke()
  }
  cpSpr(g,'BRIDGE_STONE',x,26,107,0);
  g.restore()
 }
 function west(x,y){return on()&&abs(x-CX+518)<75&&abs(y-CY)<100}
 // VM.P contains scenery, not game objects. Keep the first item in a tight cluster
 // and leave the base of every collidable tree and fishing spot readable.
 function spaceProps(){
  if(VM.k!==1||!VM.P)return;
  const accepted=[],solids=trees.filter(t=>!t.inv);
  const radii={log:22,mrock:20,rock:14,bush:14,fbush:15,stump:14,mush:7};
  const keep=[];
  for(const o of VM.P){
   const r=(radii[o.k]||5)*(o.s||1.4)/1.5,x=o.x,y=o.y;
   if(west(x,y)&&abs(y-CY)<62)continue;
   if(hypot(x-CP9.camp[0],y-CP9.camp[1])<68+r)continue;
   if(CP9.fish.some(([u,v])=>hypot(x-u,y-v)<30+r))continue;
   if(solids.some(t=>abs(x-t.x)<r+t.r*.74&&abs(y-t.y-t.r*.48)<r*.72+t.r*.57))continue;
   let ok=true;
   for(let j=accepted.length-1;j>=0;j--){
    const q=accepted[j],dy=y-q.y;if(dy>50)break;
    if(abs(x-q.x)<r+q.r&&hypot(x-q.x,dy*1.45)<(r+q.r)*.91){ok=false;break}
   }
   if(ok){accepted.push({x,y,r});keep.push(o)}
  }
  VM.P=keep;MX.vmK=null
 }
 function order(){
  if(revision!==MX.sig||ordered.length!==trees.length||ordered.first!==trees[0]){
   ordered=trees.slice().sort((a,b)=>(a.y+a.r*.72)-(b.y+b.r*.72));
   ordered.first=trees[0];revision=MX.sig
  }
  return ordered
 }
 function plant(useArt){
  plants=[];hd=useArt;
  const r=rng(9406),reserved=bare.concat(CAMP.cols.map(([x,y,s])=>[x,y-7,s+8,s*.86+12]));
  for(const [x,y] of CAMP.LAMP)reserved.push([x,y-5,13,13]);
  const open=(x,y,p)=>min(abs(x),abs(y))>27+p&&hypot(x,y/.88)>137+p&&hypot(x,y)<481-p&&
    !reserved.some(([a,b,w,h])=>abs(a-x)<w+p&&abs(b-y)<h+p)&&!campG2Hit(x,y);
  // Natural groups with open space between them, instead of overlapping, uniformly scattered props.
  const taken=[];
  function put(k,x,y,w){
   const rad=w*.36;
   if(!open(x,y,rad*.53)||taken.some(q=>abs(x-q.x)<rad+q.rad&&abs(y-q.y)<(rad+q.rad)*.67))return;
   taken.push({x,y,rad});
   wash(x+2,y,w*.66,w*.21,'#142a22aa');
   plants.push({k,x:x+CX,y:y+CY,w,f:r()<.5})
  }
  function bank(x,y,s,k){
   const flower=['FLOWERS_YELLOW','FLOWERS_BLUE','FLOWERS_RED'][k%3];
   wash(x,y,s*1.4,s*.62,'#163e2697');
   for(let j=0;j<17;j++){
    const a=j*2.4+r(),d=s*Math.sqrt((j+1)/17);
    const id=j===0?(k%2?'BUSH_FLOWER':'BUSH_BERRY'):j<4?'FERN':j%3?flower:'TALL_GRASS';
    put(id,x+cos(a)*d,y+sin(a)*d*.52,(j===0?33:j<4?23:17)*(.79+r()*.49))
   }
  }
  // Anchor baked contact shadows under the trees. Branches and flowers render later.
  if(hd)(living()?grove.concat(extra):grove).forEach(([x,y,w,k],i)=>{
   const rect=CPG.M[k],h=w*rect[3]/rect[2];
   wash(x+w*.18,y+4,w*.79,w*.34,'#102927ca');wash(x,y,w*.33,w*.12,'#121925dc');
   wash(x+w*.35,y+h*.13,w*.55,w*.22,'#13212a85');
   plants.push({k,x:CX+x,y:CY+y,w,h,f:i%3===1,tree:true});
   taken.push({x,y,rad:w*.124});bank(x+(i%2?1:-1)*w*.19,y+3,w*.45,i)
  });
  [[-74,-167,34],[-158,-133,28],[-248,-189,26],[-187,-311,26],[-303,-60,33],
   [-326,53,35],[-61,159,37],[-63,251,29],[-284,263,34],[195,79,30],[72,141,26],
   [289,131,28],[262,290,29],[57,-125,25],[238,-193,28],[199,360,43],[139,-213,33],
   [258,-55,40],[-109,124,27],[-120,-80,21],[97,-137,28],[68,275,22]]
   .forEach(([x,y,s],i)=>bank(x,y,s,i));
  for(let i=0;i<112;i++){
   const a=turn*i/112,d=444+r()*32;
   put(['BUSH_ROUND','FERN','BUSH_FLOWER','TALL_GRASS'][i%4],d*cos(a),d*sin(a),20+r()*20)
  }
  for(let i=0;i<490;i++){
   const a=r()*turn,d=144+325*r(),x=cos(a)*d,y=sin(a)*d;
   if(open(x,y,1))plants.push({x:x+CX,y:y+CY,w:6+r()*8})
  }
  for(let i=0;i<205;i++){
   const a=r()*turn,x=cos(a)*145,y=sin(a)*128;
   if(min(abs(x),abs(y))<35)continue;
   if(i%7===0)put(i%2?'FLOWERS_BLUE':'FLOWERS_YELLOW',x*1.047,y*1.046,15+r()*7);
   if(i%3===0)wash(x,y,10,5,'#273a2166');
   if(i%2===0)plants.push({x:x+CX,y:y+CY,w:5+r()*5})
  }
  plants.sort((a,b)=>a.y-b.y)
 }
 // A travelling gust, with a slower envelope. Low grasses respond first, heavy crowns lag.
 function wind(x,y,t=time){
  if(still())return 0;
  const z=t-x*.0049-y*.0017,p=.5+.5*sin(z*1.43+sin(t*.49+y*.0026));
  return .045+.68*p*p+.23*sin(2.3*z)+.12*sin(3.64*z+y*.033)
 }
 const flowers=['BLOSSOM','MAPLE','OAK_BIG','FRUIT_TREE','WILLOW'];
 function crown(im,sx,sy,sw,sh,x,y,w,h,flip,k,t){
  const bend=wind(x,y,t-.33),reach=h*(k.startsWith('PINE')?.031:.054)*bend;
  const seed=x*.047+y*.031;
  g.save();g.translate(x,y);
  const face=flip?-1:1;g.scale(face,1);
  if(still()||lite()){
   if(!still())g.transform(1,0,-face*reach/h,1,0,0);
   g.drawImage(im,sx,sy,sw,sh,-w*.5,-h,w,h)
  }
  else{
   // Continuous bending at the root, trunk and two crown joints; identical edges at each joint.
   const draw=(a,b,u,v)=>{
    const dy=h*(b-a);
    g.save();g.translate(u*face,-h*a);g.transform(1,0,(u-v)*face/dy,1,0,0);
    g.drawImage(im,sx,sy+sh*(1-b),sw,sh*(b-a),-w*.5,-dy,w,dy+.36);g.restore()
   };
   const low=reach*.063,mid=reach*.46,tip=reach+h*.006*sin(t*4.1+seed);
   draw(0,.27,0,low);draw(.27,.64,low,mid);draw(.64,1,mid,tip);
   // Small clusters along the leading edge. Each leaf pivots about its stem.
   const blossom=k==='BLOSSOM'||k==='tree_blossom',red=k==='MAPLE';
   const conifer=k.startsWith('PINE')||k==='tree_pine';
   g.fillStyle=blossom?'#fff7df':red?'#ffc652':'#fff9a4';
   const alpha=g.globalAlpha;
   for(let i=0;i<11;i++){
    const a=i*2.4+seed,v=.714+sin(a)*.135;
    const ax=cos(a)*w*(conifer?.105:.246)+tip*face*(v-.23),ay=-h*v;
    const f=sin(t*3.6+a*2)+bend;
    g.globalAlpha=alpha*(.24+.17*sin(a*11+t*2.9))*day;
    g.beginPath();g.ellipse(ax+f,ay+sin(a*3+t*3),w*.023,w*.009,a+f*.7,0,turn);g.fill()
   }
  }
  g.restore()
 }
 function tree(t,r,q){
  if(!q[4]||!NAT.f[q[0]])return false;
  const s=natSpr(q[0],q[2]*Math.round(r)),y=t.y+r*q[3];
  t.ht=max(t.ht||0,s.h-25);t.hw=max(t.hw||0,s.w*.52-28);
  const cover=abs(t.x-me.x)<s.w*.41&&me.y>y-s.h-3&&me.y<y+12;
  g.save();if(cover)g.globalAlpha=min(g.globalAlpha,.43);
  crown(s.c,0,0,s.c.width,s.c.height,t.x,y,s.w,s.h,(t.x|0)%2===0,q[0],time);
  g.restore();return true
 }
 function blades(x,y,h,b){
  const d=abs(x-me.x)+abs(y-me.y-8);
  if(d<24&&!still())b+=(x<me.x?-1:1)*(1-d/24)*1.45;
  const offset=h*b*.51;
  const tilt=sin(x*2+y)*h*.24;
  for(let i=-2;i<=2;i++){
   const height=h*(.68+.3*sin(i*4+x+y)),u=x+i*1.19,m=u+i*h*.055+tilt*.32;
   const tip=m+offset+i*h*.108+tilt+sin(i*x)*1.9;
   const root=y+1.3*sin(i+x);g.moveTo(u-.8,root);g.quadraticCurveTo(m-.93,root-height*.61,tip,root-height);
   g.quadraticCurveTo(m+.68,root-height*.48,u+.64,root);g.closePath()
  }
 }
 function grass(list){
  // Batch the blades into three colours. No individual canvas allocations per plant.
  const colors=['#1d4326b3','#8db347c6','#dece6590'];
  for(let n=0;n<3;n++){
   g.beginPath();g.fillStyle=colors[n];
   for(let i=n;i<list.length;i+=3){
    const o=list[i];if(o.k||!visible(o.x,o.y,16,18))continue;
    blades(o.x,o.y,o.w,wind(o.x,o.y,time))
   }
   g.fill()
  }
 }
 function garden(t){
  if(!lite())grass(plants);
  if(living()&&CAMP.bHD)wild.shelters();
  if(!hd||!cpOk())return;
  for(const o of plants){
   const {k,x,y,w,f}=o;if(!k||!visible(x,y,w*.6,o.h||46))continue;
   const a=CPG.M[k];if(!a)continue;
   if(o.tree){
    g.save();
    if(abs(me.x-x)<w*.42&&me.y>y-o.h&&me.y<y+14)g.globalAlpha*=.47;
    crown(CPG.I.a,...a,x,y,w,o.h,f,k,time);g.restore()
   }else{
    const s=lite()?0:wind(x,y,time);
    g.save();g.translate(x,y);g.transform(f?-1:1,0,-s*(k.startsWith('BUSH')?.079:.21),1,0,0);
    const h=w*a[3]/a[2];g.drawImage(CPG.I.a,...a,-w*.5,-h,w,h);g.restore()
   }
  }
 }
 let fieldPlants=[],lastSet,stream=[];
 function field(){
  if(lastSet!==VM.P){
   lastSet=VM.P;fieldPlants=[];
   const r=rng(4632);
   if(VM.k===1)for(const p of VM.P){
    if(!['grassT','flower','fbush'].includes(p.k))continue;
    for(let j=0;j<3;j++)fieldPlants.push({x:p.x+32*r()-16,y:p.y+10*r()-4,w:5+r()*9})
   }
   const water=depBuild()?.L?.find(f=>f.k==='stream');stream=water?water.pts:[]
  }
  if(living()){if(cpOk())wild.woods();wild.wildlife()}
  if(lite())return;
  grass(fieldPlants);
  if(!cpOk())return;
  g.save();g.lineCap='round';
  for(let i=1;i<stream.length;i++){
   const p=stream[i],x=p[0],y=p[1];
   if(!visible(x,y,48,44)||west(x,y)&&abs(y-CY)<55)continue;
   if(i%4===0){
    const side=i%8===0?-1:1,dx=p[0]-stream[i-1][0],dy=p[1]-stream[i-1][1],len=hypot(dx,dy)||1;
    const bx=x+side*21*dy/len,by=y-side*21*dx/len;
    g.save();g.translate(bx,by+4);g.transform(side,0,-wind(x,y,time)*.24,1,0,0);
    cpSpr(g,i%12?'REEDS_A':'REEDS_B',0,0,21);g.restore()
   }
   if(living())continue;
   const pulse=sin(time*2.2+i*5.1),dx=x+7*sin(i*14+time*.6),dy=y+3*pulse;
   g.lineWidth=.9;g.strokeStyle='rgba(210,254,255,'+(.27+.21*pulse)+')';
   g.beginPath();g.moveTo(dx-4,dy);g.quadraticCurveTo(dx,dy+1.7,dx+6,dy);g.stroke()
  }
  g.restore()
 }
 // The canopy casts moving pools of light in world coordinates. Only stamp visible cells.
 let light;
 function sunPatch(){
  const c=document.createElement('canvas');c.width=384;c.height=236;
  const a=c.getContext('2d'),random=rng(41);
  groundWash(a,187,113,185,104,'#fff2a331');
  for(let i=0;i<104;i++){
   const p=random()*turn,d=random(),x=192+cos(p)*d*166,y=118+sin(p)*d*95;
   const s=3+random()*16;
   groundWash(a,x,y,s,s*.7,i%3===0?'#ffe6963d':'#ffffbf23')
  }
  return c
 }
 function air(){
  if(lite()){if(living())wild.flight();return}
  const t=time;
  g.save();
  if(day>.02){
   if(!light)light=sunPatch();
   g.globalCompositeOperation='screen';
   for(let i=Math.floor((cam.x-210)/265);i<=Math.ceil((cam.x+W+210)/265);i++)
    for(let j=Math.floor((cam.y-160)/214);j<=Math.ceil((cam.y+H+160)/214);j++){
     const n=i*152+j*241,x=i*265+sin(n)*89+sin(t*.55+n)*12,y=j*214+cos(n)*58;
     if(!visible(x,y+110,193,220))continue;
     g.globalAlpha=day*(.42+.25*sin(n+t*.95));
     g.drawImage(light,x-192,y-118)
    }
  }
  g.globalCompositeOperation='source-over';
  for(const o of plants){
   if(!o.tree||!flowers.includes(o.k)||!visible(o.x,o.y,130,o.h+16))continue;
   const pink=o.k==='BLOSSOM',N=pink?10:4;
   for(let i=0;i<N;i++){
    const seed=o.x*.24+i*31.4,p=(t*(.139+.029*sin(seed))+i*.618+abs(o.y))%1;
    const x=o.x+cos(seed*3.7)*o.w*.34+p*45+sin(p*9+seed)*10;
    const y=o.y-o.h*(.56+.27*sin(seed))*(1-p)+p*16+sin(p*15+seed)*4;
    g.globalAlpha=sin(p*Math.PI)*.92;
    g.fillStyle=day<.28?'#fff19b':pink?(i%2?'#ff9bb1':'#ffe4e3'):o.k==='MAPLE'?'#ff9241':'#ffef94';
    g.beginPath();g.ellipse(x,y,pink?3.1:2.5,.45+abs(cos(t*3+seed)),sin(seed+t*2)*1.3,0,turn);g.fill()
   }
  }
  g.restore();
  if(living())wild.flight()
 }
 const wild=createWoodland({wind,crown,visible,still,lite,flowerbeds:()=>plants});
 const api={on,enabled:true,living,enhanced:true,banks:wild.banks,home:wild.home,resetHomes:wild.resetHomes,riverProps:wild.riverProps,prepare,turf,plaza,plant,garden,lamp,bridge,west,props,spaceProps,order,wind,tree,field,air};
 return api
})();
