// Equipment-set rules and presentation. Kept independent of saved character schema.
function createGearSets(env){
 const slots=['w','a','c','h','b'], levels=[0,12,12,14,15,21,22,23];
 const glyph=['','🌊','🛡️','🪽','⚡','🌑','🌳','🌘'];
 const sources=['','เรดห้วงลึก / แลกเกล็ดและหัวใจห้วงลึก','เรดห้วงลึก / แลกเกล็ดและหัวใจห้วงลึก','ทุ่งรอยแยก / ช่างตีเหล็กหลวง','หมู่เกาะลอยฟ้าตะวันตก / ช่างตีเหล็กหลวง','แผ่นดินเงา / ช่างตีบวกในแผ่นดินเงา','รากพิภพ / ช่างตีบวกในค่าย','ช่างตีบวกในค่าย · ยางรากทอง เศษคราส และหัวใจห้วงลึก'];
 function idOf(it){return it&&Number.isInteger(it.ss)&&it.ss>=1&&it.ss<=7?it.ss:0}
 function counts(eq){const n=Array(8).fill(0);for(const sl of slots){const id=idOf(eq?.[sl]);if(id)n[id]++}return n}
 function full(eq){return Math.max(...counts(eq))===5}
 function snapshot(eq){
  const n=counts(eq),total={},bonus={},raw={},up={},sets=env.sets(),keys=env.keys();let level=1;
  for(const sl of slots){const it=eq?.[sl];if(!it)continue;level=Math.max(level,it.L||1);for(const [k,v] of Object.entries(it.st||{})){raw[k]=(raw[k]||0)+v;up[k]=(up[k]||0)+env.eff(it,k)-v}}
  for(let id=1;id<=7;id++)for(const [need,st] of sets[id]?.b||[])if(n[id]>=need)for(const [k,v] of Object.entries(st))bonus[k]=(bonus[k]||0)+v;
  for(const k of Object.keys(keys)){
   // Retain explicit hard caps for cooldown, skill power and mana statistics.
   const cap=env.hard()[k]||keys[k]*2.6*env.scale(level)*(n.includes(5)?1.2:1);
   total[k]=Math.min(raw[k]||0,cap)+(up[k]||0)+(bonus[k]||0);
  }
  return {n,total,bonus,full:n.indexOf(5)};
 }
 function compare(eq,it){const before=snapshot(eq),after=snapshot({...eq,[it.sl]:it}),keys=env.keys(),delta={};let score=0;
  for(const k of Object.keys(keys)){delta[k]=(after.total[k]||0)-(before.total[k]||0);score+=delta[k]/keys[k]}
  const lose=before.full>0&&after.full!==before.full,gain=after.full>0&&after.full!==before.full;
  return {before,after,delta,lose,gain,dir:lose&&!gain?-1:gain&&!lose?1:score>.004?1:score<-.004?-1:0};
 }
 function protectedItem(it){return !!(it&&(it.lk||it.ss||it.lg))}
 function role(cls,dist=0,hp=1){
  if(cls==='melee')return dist<=110?1.08:1;
  if(cls==='archer')return dist>=110?1.08:1;
  if(cls==='mage')return 1+Math.min(.12,Math.max(0,env.spell())*.3);
  if(cls==='assn')return hp<=.3?1.12:1;
  return cls==='sup'?.9:1;
 }
 function roleText(cls){return ({melee:'นักรบ: ดาเมจสกิลเซ็ต +8% เมื่ออยู่ใกล้เป้า · เกราะผู้พิทักษ์ 30%',archer:'นักธนู: ดาเมจสกิลเซ็ต +8% เมื่ออยู่ห่างเป้า · รากทองเกิดที่เป้า (วงแคบลง, ดาเมจพื้นฐาน 85%)',mage:'นักเวท: พลังเวทเสริมดาเมจเซ็ตได้ถึง 12% · ฟื้น MP ผู้พิทักษ์ 40% · รากทองเกิดที่เป้า (วงแคบลง, ดาเมจพื้นฐาน 85%)',assn:'นักฆ่า: ดาเมจสกิลเซ็ต +12% เมื่อเป้าเหลือ HP ไม่เกิน 30%',sup:'ผู้สนับสนุน: สกิลโจมตีเซ็ตทำดาเมจ 90% และฟื้น HP ตนเอง 1% · ผู้พิทักษ์ฟื้น HP เพิ่ม 4% · รากทองเกิดที่เป้า (วงแคบลง, ดาเมจพื้นฐาน 85%)'})[cls]||''}
 function collection(eq,bag){const n=counts(eq);return levels.slice(1).map((lv,i)=>{const id=i+1,parts=slots.map(sl=>{
  const equipped=idOf(eq?.[sl])===id,owned=(bag||[]).filter(it=>it.sl===sl&&idOf(it)===id),best=[...(equipped?[eq[sl]]:[]),...owned].sort((a,b)=>b.r-a.r||b.u-a.u)[0];
  return {sl,equipped,inBag:owned.length,owned:!!best,cosmic:best?.r===6};
 });return {id,lv,equipped:n[id],owned:parts.filter(p=>p.owned).length,parts}})}
 return {idOf,counts,full,snapshot,compare,protectedItem,role,roleText,collection,levels,glyph,sources};
}

// Function is serialized into the existing game script by the page composer.
function gearSetsClient(){
 const eclipse=eclipseRegalia();SETS[7]=eclipse.info;
 const core=createGearSets({sets:()=>SETS,keys:()=>GK,hard:()=>GKT,scale:L=>glF(L),eff:(it,k)=>eff(it,k),spell:()=>Math.min(.4,Math.max(0,M('spw')))});
 const names={w:'อาวุธ',a:'เกราะ',c:'เครื่องประดับ',h:'หมวก',b:'รองเท้า'};
 const valid=m=>m&&m.hp>0&&!m.inv&&!m.pv;
 let depth=0;
 const hit=(m,d,ck,level=1,crit=0)=>{if(!valid(m))return;depth++;try{addHit(m,d,crit,level,ck)}finally{depth--}};
 const now=()=>performance.now();
 const roleDamage=m=>core.role(me.cls,Math.hypot(me.x-m.x,me.y-m.y),m.hp/(m.mh||m.hp||1));
 const heal=p=>{if(me.hp>0&&me.down<=0)me.hp=Math.min(me.mh,me.hp+me.mh*p)};
 const castHeal=()=>{if(me.cls==='sup')heal(.01)};
 const ready=(key,ms)=>{const t=now();if(t<(me[key]||0))return false;me[key]=t+ms;return true};
 function proc(m){
  if(depth||!valid(m)||me.down>0||!me.cls)return;
  const id=core.counts(me.eq).indexOf(5);
  if(id===1&&Math.random()<.12&&ready('spT',750)){
   const d=pd()*roleDamage(m);fx({k:'vortex',x:Math.round(m.x),y:Math.round(m.y),r:75});for(const q of mons)if(valid(q)&&dist(q,m)<75)hit(q,d,'bolt');castHeal();
  }else if(id===3&&Math.random()<.10&&ready('dpT',600)){
   ZST.push({k:'star',x:m.x,y:m.y,t:.15,h:.42,e:.95,r:70,d:pd()*1.5*roleDamage(m),dw:1});heal(.02);castHeal();
  }else if(id===4&&Math.random()<.12&&ready('stT',450)){
   const chain=[m],pts=[[m.x,m.y-10]];let cur=m;
   while(chain.length<5){let b=null,bd=170;for(const q of mons){if(!valid(q)||chain.includes(q))continue;const d=dist(q,cur);if(d<bd){bd=d;b=q}}if(!b)break;chain.push(b);pts.push([b.x,b.y-10]);cur=b}
   const d=pd()*1.6*roleDamage(m);chain.forEach(q=>hit(q,d,'bolt'));CHN.push({pts,t:.35});castHeal();
  }else if(id===5&&Math.random()<.2&&ready('swT',400)){
   hit(m,pd()*3.2*roleDamage(m),'shadow');SWP.push({x0:me.x,y0:me.y-14,x1:m.x,y1:m.y-12,t:.34,a:Math.random()*6.28});castHeal();
  }else if(id===7&&ready('eclipseT',3000)){
   const d=pd()*6.5*roleDamage(m);
   eclipse.burst(m);
   for(const q of mons)if(valid(q)&&Math.hypot(q.x-m.x,q.y-m.y)<165+mR(q))hit(q,d,'eclipse');
   heal(.04);castHeal();dn.push({x:m.x,y:m.y-76,v:'พิพากษาสุริยคราส',t:1,c:'#ffd184'});
  }else if(id===6&&ready('rtP',3000)){
   const ranged=['archer','mage','sup'].includes(me.cls),x=ranged?m.x:me.x,y=ranged?m.y:me.y,r=ranged?115:170,d=pd()*5*(ranged?.85:1)*roleDamage(m);
   for(const q of mons)if(valid(q)&&Math.hypot(q.x-x,q.y-y)<r+mR(q))hit(q,d,'root');heal(.03);castHeal();RTB.push({x,y,t:.7,scale:r/170});dn.push({x,y:y-60,v:'🌿 รากทอง!',t:.9,c:'#ffd070'});
  }
 }
 function dawn(s){
  // This delayed attack remains a set attack and cannot start another proc.
  for(const m of mons)if(valid(m)&&!m.wb&&Math.hypot(m.x-s.x,m.y-s.y)<s.r+bigR(m)){const crit=Math.random()<crC();hit(m,s.d*(crit?crD():1),null,0,crit)}
 }
 function tick(dt){
  me.s2cd=Math.max(0,(me.s2cd||0)-dt);
  if(core.counts(me.eq)[2]!==5||me.s2cd>0||me.down>0||me.hp<=0||me.hp>=me.mh*.5)return;
  me.s2cd=15;me.shv=Math.max(me.shv||0,Math.round(me.mh*(me.cls==='melee'?.3:.25)));me.shield=Math.max(6,me.shield||0);me.mp=Math.min(me.mm,me.mp+me.mm*(me.cls==='mage'?.4:.3));if(me.cls==='sup')heal(.04);fx({k:'shield',r:40,v:0});dn.push({x:me.x,y:me.y-50,v:'🔱 เกราะผู้พิทักษ์',t:1.2})
 }
 function compare(it){return core.compare(me.eq,it)}
 function comparisonHtml(it){
  const c=compare(it),lines=[];
  for(let id=1;id<=7;id++){
   const a=c.before.n[id],b=c.after.n[id];if(a===b)continue;
   lines.push('<div><b style="color:'+SETS[id].c+'">'+SETS[id].n+'</b> '+a+'/5 → '+b+'/5</div>');
   for(const [need,,desc] of SETS[id].b){if((a>=need)===(b>=need))continue;lines.push('<div style="color:'+(b>=need?'#86db9c':'#ff9a89')+'">'+(b>=need?'＋ เปิด':'− เสีย')+'โบนัส '+need+' ชิ้น · '+desc+'</div>')}
  }
  if(c.lose||c.gain)lines.push('<div style="color:'+(c.gain?'#86db9c':'#ff9a89')+'">'+(c.gain?'เปิด':'เสีย')+'สกิลครบเซ็ต และเพดานสเตตัสทั่วไป +20%</div>');
  let stats=Object.entries(c.delta).filter(([k,v])=>Math.abs(v)>.0005).map(([k,v])=>'<div style="color:'+(v>0?'#86db9c':'#ff9a89')+'">'+(v>0?'▲ เพิ่ม ':'▼ ลด ')+stLabel(k,Math.abs(v))+' <small>('+stLabel(k,c.before.total[k]||0)+' → '+stLabel(k,c.after.total[k]||0)+')</small></div>').join('');
  return '<details open style="margin:8px 0;padding:8px;border:1px solid #8d7658;border-radius:9px;background:#211829;color:#efdfc3;font-size:12px"><summary><b>ผลรวมก่อน → หลังสวมใส่</b></summary>'+lines.join('')+(stats||'<div>ค่าสเตตัสรวมจากอุปกรณ์และเซ็ตไม่เปลี่ยน</div>')+'<small>คำนวณโบนัสเซ็ต เพดานอุปกรณ์ และค่าตีบวกแล้ว · ผลจริงอาจติดเพดานรวมของตัวละคร</small></details>'
 }
 function collectionHtml(){
  const list=core.collection(me.eq,me.bag),total=list.reduce((a,s)=>a+s.owned,0);
  return '<div class="card" style="background:linear-gradient(135deg,#2e233b,#1c1725);color:#f7e6c1;border:1px solid #a28760"><details><summary style="cursor:pointer;font-weight:700">📖 สมุดสะสมชุดเซ็ต <span style="color:#ffdb8c">'+total+'/35</span></summary><small>นับตำแหน่งไม่ซ้ำจากที่สวมและกระเป๋า · ไม่รวมของฝากตลาด</small>'+list.map(s=>{const S=SETS[s.id];return '<details style="margin:7px 0;padding:8px;border:1px solid '+S.c+';border-radius:10px"><summary><b style="color:'+S.c+'">'+core.glyph[s.id]+' '+S.n+'</b> <small>Lv '+s.lv+' · '+s.owned+'/5 มี · '+s.equipped+'/5 ใส่</small></summary><div style="display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:3px;margin:8px 0">'+s.parts.map(p=>'<div style="text-align:center;font-size:10px;padding:5px 1px;border:1px solid '+(p.equipped?'#8de2a7':p.owned?'#cbb07b':'#4b4156')+';border-radius:5px;opacity:'+(p.owned?1:.55)+'" title="'+S.pn[p.sl]+'">'+(p.owned?itSetIco(s.id,p.sl):'＋')+'<div>'+names[p.sl]+'</div><div>'+(p.equipped?'ใส่อยู่':p.owned?'ในกระเป๋า':'ยังขาด')+(p.cosmic?' 🌸':'')+'</div></div>').join('')+'</div><small>'+core.sources[s.id]+'</small>'+setHtml(s.id)+'</details>'}).join('')+'<small>ชุด Ancient และ Cosmic นับร่วมกันได้</small></details></div>'
 }
 function aura(x,y,eq,t){
  if(!eq||!CFGV.vfx)return;
  const n=core.counts(eq),id=n.indexOf(5);if(id<1)return;
  const color=SETS[id].c,low=LOWQ||LITEQ;g.save();g.translate(x,y+15);g.globalCompositeOperation='lighter';
  g.strokeStyle=color;g.fillStyle=color;g.globalAlpha=.8;g.lineWidth=1.4;
  g.beginPath();g.ellipse(0,0,24,8,0,0,Math.PI*2);g.stroke();
  if(!low){g.globalAlpha=.17;g.beginPath();g.ellipse(0,0,29,10,0,0,Math.PI*2);g.fill()}
  const size=low?4:8;
  for(let i=0;i<size;i++){
   const a=t*(id===4?2.5:.95)+i*Math.PI*2/size,px=Math.cos(a)*23,py=Math.sin(a)*8;
   const lift=(t*.55+i/size)%1*28;
   g.save();g.translate(px,py);g.globalAlpha=.45+.45*Math.sin(i+t*3)**2;
   if(id===7){g.rotate(a);g.fillStyle=i%2?'#fff3be':'#ff642b';g.beginPath();g.moveTo(0,-7);g.lineTo(2,0);g.lineTo(0,4);g.lineTo(-2,0);g.fill()}
   else if(id===1){g.beginPath();g.ellipse(0,-lift*.4,3.6,1.8,0,0,7);g.stroke()}
   else if(id===2){g.beginPath();g.moveTo(-3,-4);g.lineTo(3,-4);g.lineTo(4,1);g.lineTo(0,6);g.lineTo(-4,1);g.closePath();g.stroke()}
   else if(id===3){g.beginPath();g.ellipse(0,-lift,1.6,4,a,0,7);g.fill()}
   else if(id===4){g.beginPath();g.moveTo(-2,-lift-4);g.lineTo(2,-lift);g.lineTo(-1,-lift+1);g.lineTo(2,-lift+5);g.stroke()}
   else if(id===5){g.rotate(a);g.globalAlpha*=.7;g.beginPath();g.ellipse(0,-4,3,7,0,0,7);g.stroke()}
   else{g.beginPath();g.moveTo(0,3);g.quadraticCurveTo(5,-4,1,-10);g.stroke();g.beginPath();g.ellipse(3,-7,3,1.5,-.8,0,7);g.fill()}
   g.restore()
  }
  g.restore()
 }
 return {...core,eclipse,proc,tick,dawn,compare,comparisonHtml,collectionHtml,aura};
}

module.exports={createGearSets,gearSetsClient};
