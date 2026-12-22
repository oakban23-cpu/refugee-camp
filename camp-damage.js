'use strict';
// Render from the settled preview. Only Commander.apply can spend supplies.
function raidPanel(){
 const mask=camp.ruins;
 if(!mask)return tab===5?'<small>หากแพ้ศึกจริง ประตูจะพังและอาคารอาจติดไฟ · ซ้อมได้โดยไม่เสียหาย</small>':'';
 const d=C.damageInfo(mask),sites=d.fires.slice();
 if(d.gate)sites.unshift(6);
 const names=sites.map(i=>i===6?'ประตูพัง':C.buildings[i]).join(' · ');
 const loss=[d.gate?'ประตู −200':'',d.wallLoss?'กำแพง −'+d.wallLoss:''].filter(Boolean).join(' · ');
 function quote(bits,label){
  const q=C.damageInfo(bits),enough=camp.wood>=q.wood&&camp.stone>=q.stone;
  const ask=HeroCamp.fix===bits;
  return '<div class="hqrow"><div>'+label+'<small>ไม้ '+q.wood+' · หิน '+q.stone+(enough?'':' · วัสดุไม่พอ')+'</small></div>'+
   (ask?btn('fixAsk','ยกเลิก',0)+btn('repair','ยืนยันซ่อม',bits,!enough,'gold'):btn('fixAsk','ซ่อม',bits,!enough))+'</div>'
 }
 let body='<strong>🔥 '+names+'</strong><small>พลังเริ่มศึกป้องกันครั้งถัดไป · '+loss+'</small>';
 if(tab!==6)body+=btn('tab','ไปซ่อมค่าย',6,false,'gold');
 else{
  body+='<small>มีไม้ '+camp.wood+' · หิน '+camp.stone+'</small>';
  for(const i of sites)body+=quote(1<<i,i===6?'ประตูค่าย':C.buildings[i]);
  if(sites.length>1)body+=quote(mask,'ซ่อมทั้งหมด');
 }
 return '<section class="raidDamage">'+body+'</section>'
}
function ruinFx(g,x,y,t,gate,scale,impact=1){
 g.save();g.translate(x,y);g.scale(scale,scale);
 g.fillStyle='#211410aa';g.beginPath();g.ellipse(0,0,34,8,0,0,7);g.fill();
 if(gate){
  for(const side of [-1,1]){
   g.save();g.scale(side,1);
   for(let j=0;j<4;j++){
    g.fillStyle='#302827';g.fillRect(23,-8*j-7,14,8);
    g.fillStyle=['#827167','#65534c'][j%2];g.fillRect(24,-8*j-7,12,6);
   }
   g.rotate(.33*side);
   for(let j=0;j<4;j++){
    const h=[7,14,11,23][j];
    g.fillStyle='#331b13';g.fillRect(j*6,-h,6,h);
    g.fillStyle='#985330';g.fillRect(j*6+1,2-h,4,h-3);
   }
   g.restore()
  }
  // A short ballistic arc, frozen as debris on the final replay frame.
  for(let j=0;j<14;j++){
   const u=Math.min(1,impact*(1+j%4*.14)),side=j%2?1:-1;
   g.save();
   g.translate(side*(6+u*(12+j*2.2)),(1-u)*(-19-(112+j%5*32)*u)+j%4*2);
   g.rotate(side*(.3+j*1.9)*u);
   g.fillStyle=j%3?'#4d291b':'#372b29';g.fillRect(-5,-2,10,5);
   g.fillStyle=j%3?'#bd8046':'#99887b';g.fillRect(-5,-2,9,2);
   g.restore()
  }
  g.scale(.56,.64)
 }
 for(let j=0;j<11;j++){
  const u=(t*.42+j/11)%1;
  g.globalAlpha=.55*(1-u);g.fillStyle=j%2?'#251d21':'#484246';
  g.beginPath();g.arc(u*21+6*Math.sin(j*5+u*3),-16-70*u,7+13*u,0,7);g.fill()
 }
 g.globalAlpha=1;
 for(let j=-3;j<=3;j++){
  const a=j*6,h=32-5*Math.abs(j)+5*Math.sin(t*8+j*4),wind=6*Math.sin(t*5+j);
  for(const [size,color] of [[1,'#de3712db'],[.72,'#ff9516'],[.4,'#ffef95']]){
   const z=h*size;
   g.fillStyle=color;g.beginPath();g.moveTo(a-7*size,0);
   g.bezierCurveTo(a-10*size,-z*.4,a+wind,-z*.5,a+wind,-z);
   g.bezierCurveTo(a+wind,-z*.65,a+14*size,-z*.3,a+5*size,0);g.fill()
  }
  const u=(t*.84+(j+3)*.31)%1;
  g.fillStyle='#ffca55';g.fillRect(a+wind+u*9,-12-u*39,1.6,2)
 }
 g.restore()
}
function raidScene(g,mask,t,small){
 if(!mask)return;
 const d=Commander.damageInfo(mask);
 if(d.gate)ruinFx(g,small?240:260,small?131:343,t,true,small?.55:1);
 for(const i of d.fires){
  const point=small?({0:[240,86],1:[80,87],4:[400,87]})[i]:hqSites[i];
  if(point)ruinFx(g,point[0],point[1]-(small?0:19),t+i,false,small?.64:1)
 }
}
exports.css='<style>#hq .raidDamage{padding:10px 12px;margin:8px 0;border:1px solid #ac5632;border-radius:10px;background:linear-gradient(110deg,#48251e,#211c25);color:#ffdbac}#hq .raidDamage small{display:block;color:#ffbf92}#hq .raidDamage .hqrow{margin-top:5px;flex-wrap:wrap;border-top:1px solid #bc785044}</style>';
exports.hooks=[
 ['const camp=view.camp,levels=camp.levels,weekInfo=view.contest;', 'const camp=view.camp,levels=camp.levels,weekInfo=view.contest;HeroCamp.ruins=camp.ruins;\n'+raidPanel.toString()+'\n'],
 ["'<div role=\"status\">'+msg+'</div>'+","'<div role=\"status\">'+msg+'</div>'+([0,5,6].includes(tab)&&!HeroCamp.film?raidPanel():'')+"],
 ["const op=b.dataset.action,id=+b.dataset.id;",`const op=b.dataset.action,id=+b.dataset.id;
  if(op==='fixAsk'){HeroCamp.fix=id;hqView();return}
  if(op==='repair'&&HeroCamp.fix!==id)return;
  HeroCamp.fix=0;`],
 ["build:'พัฒนาอาคารแล้ว'","repair:'ซ่อมค่ายเรียบร้อยแล้ว',build:'พัฒนาอาคารแล้ว'"],
 ["source+'</strong>'+btn('gBack',film.week?'ดูอันดับ':'กลับแนวรบ')", "source+'</strong>'+(film.hit&&!HeroCamp.practice?'<small>เสียหายเพิ่ม · '+C.buildings.map((name,i)=>film.hit&(1<<i)?(i===6?'ประตูพัง':name+' ติดไฟ'):'').filter(Boolean).join(' · ')+'</small>':'')+btn('gBack',film.week?'ดูอันดับ':'กลับแนวรบ')"],
 ["<span>'+C.buildings[j]+' '","<span>'+((camp.ruins&(1<<j))?'🔥 ':'')+C.buildings[j]+' '"],
 ["const result=Commander.siege(b),seq=result.steps;",`const result=Commander.siege(b),seq=result.steps;
 const siegeArt=b.week?null:siegeAssets();
 const repaint=()=>{if(cv.isConnected&&hqActive()&&HeroCamp.film===b)draw()};
 if(siegeArt&&!siegeArt.ready)siegeArt.loaded.then(ok=>{if(ok)repaint()});
 if(siegeArt&&b.hit&&typeof city!=='undefined')city.load(repaint);`],
 ['if(w.boss)return drawCampBoss(b,w,team,kind,p,reduced);',`if(siegeArt?.ready)return drawSiege(siegeArt.images,b,w,team,kind,p,reduced);
   if(w.boss)return drawCampBoss(b,w,team,kind,p,reduced);`],
 ['function hqReplay(cv,b){',require('./camp-siege').source()+ruinFx.toString()+'\n'+raidScene.toString()+'\nfunction hqReplay(cv,b){'],
 ['campFlurry(w,h,t,D.w);','campFlurry(w,h,t,D.w);raidScene(g,HeroCamp.ruins,t,small);'],
 ['function hqDistrict(cv,levels){','function hqDistrict(cv,levels,ruins=0){'],
 ['groundWash(g,x,y-8,65,26,','if(i===6&&(ruins&64))continue;groundWash(g,x,y-8,65,26,'],
 ['Object.assign(HeroCamp,{','Object.assign(HeroCamp,{fix:0,'],
 ['}finally{g=save;CHA=an;DC3=rb;CHS=sh;CHE=fx}', ` }finally{
   try{
    if(!gate&&!b.week&&!siegeArt?.ready)ruinFx(g,210,316,reduced?6:frame*2+p*2,true,.64,reduced?1:(p-.63)/.37)
   }finally{g=save;CHA=an;DC3=rb;CHS=sh;CHE=fx}
  }`]
];
