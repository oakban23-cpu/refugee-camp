'use strict';
const {createGearSets,gearSetsClient}=require('./gear-sets');
function withGearSets(html){
 const original=html;
 function replace(from,to){
  const i=html.indexOf(from);if(i<0||html.indexOf(from,i+from.length)>=0)throw Error('missing/ambiguous: '+from.slice(0,120));
  html=html.slice(0,i)+to+html.slice(i+from.length)
 }
 function between(a,b,replacement){
  const i=html.indexOf(a),j=html.indexOf(b,i+a.length);if(i<0||j<0||html.indexOf(a,i+a.length)>=0)throw Error('invalid section '+a);
  html=html.slice(0,i)+replacement+html.slice(j)
 }
 try{
  // Only this feature is applied; existing Commander, death and combat patches remain independent.
  replace('const setCount=id=>',createGearSets.toString()+'\n'+require('./eclipse').toString()+'\nconst gearSets=('+gearSetsClient.toString()+')();\nconst setCount=id=>');
  between('function setProc(m){','function setUI(msg){','function setProc(m){gearSets.proc(m)}\nfunction setTick(dt){gearSets.tick(dt)}\n');
  // The original functions must not provide alternate combat paths.
  between('function stormProc(m){','function drawChain(){','');
  between('function dawnProc(m){','function feGive(','');
  between('function shadowProc(m){','function drawShadowSlash(){','');
  between('function rootProc(m){','function drawRootBurst(){','');
  replace('function dawnHit(s){zHit(s.x,s.y,s.r,s.d)}','function dawnHit(s){gearSets.dawn(s)}');
  replace('const d=gScore(it)-gScore(cur),dir=d>.004?1:d<-.004?-1:0;', 'const dir=gearSets.compare(it).dir;');
  replace('const score=gScore(it),cur=me.eq[it.sl],d=cur?score-(scores[it.sl]??=gScore(cur)):1;', 'const score=gScore(it);');
  // This marker occurs once in gearUI after removing the previous gCmp copy.
  const i=html.indexOf('function gearUI(msg){'),j=html.indexOf('function equipIdx(',i);
  const old=html.slice(i,j),marker='const dir=d>.004?1:d<-.004?-1:0;';
  if(!old.includes(marker))throw Error('gear comparison');
  html=html.slice(0,i)+old.replace(marker,'const dir=gearSets.compare(it).dir;').replace('h+=sel?detH','h+=gearSets.collectionHtml();\n  h+=sel?detH')+html.slice(j);
  replace("+(it.ss&&SETS[it.ss]?setHtml(it.ss):'')+(it.lg?lgHtml(it):'')", "+(mode!=='eq'?gearSets.comparisonHtml(it):'')+(it.ss&&SETS[it.ss]?setHtml(it.ss):'')+(it.lg?lgHtml(it):'')");
  // Protect even deliberately unlocked set and legendary items from mass sales.
  replace('if(it.lk)return true;','if(gearSets.protectedItem(it))return true;');
  replace("if(gScore(it)<gScore(cur)-.004&&gScoreBase(it)<gScoreBase(cur)-.004){g+=sellPrice(it);","if(gearSets.compare(it).dir<0&&gScoreBase(it)<gScoreBase(cur)-.004){g+=sellPrice(it);");
  replace('B.indexOf(it)<0||it.lk','B.indexOf(it)<0||gearSets.protectedItem(it)');
  replace("if(!it||it.lk)return;SHV.s.has(it)", "if(!it||gearSets.protectedItem(it))return;SHV.s.has(it)");
  replace("else me.bag.forEach(it=>{if(it.lk)return;let ok=q==='all';", "else me.bag.forEach(it=>{if(gearSets.protectedItem(it))return;let ok=q==='all';");
  replace('SHV.s.has(it)&&!it.lk','SHV.s.has(it)&&!gearSets.protectedItem(it)');
  replace("'data-shs=\"'+i+'\"'+(it.lk?' disabled':'')","'data-shs=\"'+i+'\"'+(gearSets.protectedItem(it)?' disabled':'')");
  replace('· 🔒 ของล็อกขายไม่ได้','· 🔒 ของล็อก เซ็ต และตำนานไม่ขายแบบกลุ่ม');
  replace('ขายของด้อยกว่าตอนนี้','ขายของด้อยกว่า (เก็บเซ็ตไว้)');
  // Old rank-4 conversions remain supported. Current rank-5/6 set rolls should
  // never be interpreted as the old capped-stats migration.
  replace('Object.keys(o.st).forEach(k=>{if(Math.abs(o.st[k]-GK[k])>1e-9)return;', 'Object.keys(o.st).forEach(k=>{if(o.ss&&cv===1)return;if(Math.abs(o.st[k]-GK[k])>1e-9)return;');
  replace('วัตถุดิบตีชุดเซ็ตแห่งรากพิภพ (เร็ว ๆ นี้)','วัตถุดิบตีชุดเซ็ตแห่งรากพิภพ (Ancient Lv 22) ที่ช่างตีบวกในค่าย');
  replace('เพดานค่าสเตตัสรวมจากอุปกรณ์ +20%</div></div>',"เพดานค่าสเตตัสทั่วไปจากอุปกรณ์ +20%</div><small>'+gearSets.roleText(me.cls)+'</small></div>");
  replace('ทุก 3 วิ เมื่อโจมตี รากทองแทงขึ้นรอบตัว ดาเมจ 500% และฟื้นเลือด 3%', 'ทุก 3 วิ เมื่อโจมตี รากทองแทงเป็นวง ดาเมจพื้นฐาน 500% และฟื้นเลือด 3%');
  replace('function gearSigil(x,y,eq,t){','function gearSigil(x,y,eq,t){\n gearSets.aura(x,y,eq,t);');
  replace('RTB.forEach(z=>{z.t-=1/60;', 'RTB.forEach(z=>{g.save();g.translate(z.x,z.y);g.scale(z.scale||1,z.scale||1);g.translate(-z.x,-z.y);z.t-=1/60;');
  replace('g.stroke()}});RTB=RTB.filter', 'g.stroke()}g.restore()});RTB=RTB.filter');
  replace('if(+id===6){const c=SETCOST6(sl);','if(+id===7)return gearSets.eclipse.forge(sl);if(+id===6){const c=SETCOST6(sl);');
  replace('if(curMap===1)h+=rootSetH();','if(curMap===1)h+=rootSetH()+gearSets.eclipse.shop();');
  replace('function makeSetItem(id,sl){','function makeSetItem(id,sl){if(id===7)return makeCosmicSet(7,sl,23);');
  replace('function makeCosmicSet(id,sl,L){','function makeCosmicSet(id,sl,L){if(id===7)L=23;');
  replace('Math.min(ILMAX,(L|0)||1)','Math.min(L===23&&rmin===6&&rmax===6?23:ILMAX,(L|0)||1)');
  replace('L:n(it.L,1,ILMAX,1),u:n(it.u,0,UMAX,0)','L:n(it.L,1,it.ss===7?23:ILMAX,1),u:n(it.u,0,UMAX,0)');
  replace('let cv=1;if((it.ss===1','let cv=1;if(it.ss===7){if(o.r!==6||o.L!==23||!it.cz)return null;o.ss=7;o.cz=1}else if((it.ss===1');
  replace('it.ss===6?314:', 'it.ss===7?19:it.ss===6?314:');
  replace('if(view&&view.rear)held();', 'if(gear?.w?.ss===7&&gearSets.full(gear))gearSets.eclipse.wings(t);if(view&&view.rear)held();');
  replace('gearPlate(cls,al,br*.3);','gearPlate(cls,al,br*.3);if(gear?.a?.ss===7&&al===19)gearSets.eclipse.plate();');
  replace('gearCrown(hy,hd,t,gear&&gear.h);','if(gear?.h?.ss===7&&hd===19)gearSets.eclipse.crown(hy);else gearCrown(hy,hd,t,gear&&gear.h);');
  replace('drawShadowSlash();drawRootBurst();','drawShadowSlash();drawRootBurst();gearSets.eclipse.draw();');
  replace("ชุดเซ็ตเป็นเกรด Ancient (แดง) อัตโนมัติ","ชุดเซ็ตเป็น Ancient ยกเว้นจักรพรรดิคราสนิรันดร์เป็น Cosmic");
  // Use the same painted item in the bag, equipment slots, details, forge and collection.
  // Keep set 7 independent of the atlas timer and the procedural fallback.
  for(const [signature,guard] of [
   ['itEquipURL(sl,T,fam,setId,up,ghost)', 'if(setId===7&&!ghost)return gearSets.eclipse.iconURL(sl);'],
   ['itIcoURL(it,sl,cls)', 'if(it?.ss===7)return gearSets.eclipse.iconURL(sl||it.sl);'],
   ['itIcoH(it,slot)', 'if(it?.ss===7)return gearSets.eclipse.icon(slot||it.sl,38,it.u,true);'],
   ['itIcoImg(it,sl,px)', 'if(it?.ss===7)return gearSets.eclipse.icon(sl||it.sl,px||38,it.u);'],
   ['itSetIco(id,sl)', 'if(+id===7)return gearSets.eclipse.icon(sl,26);']
  ]){
   const start='function '+signature+'{';
   replace(start,start+guard);
  }
  replace('drawWeapon(cls,wl||1,ay,t,P.skin,Pg,E,ak)','drawWeapon(cls,wl||1,ay,t,P.skin,Pg,E,ak,gear?.w?.ss===7&&wl===19)');
  replace('function drawWeapon(cls,c,ay,t,skin,Pg,E,ak){const K=ak||0,b=lkB(c),P=TPAL', "function drawWeapon(cls,c,ay,t,skin,Pg,E,ak,eclipsed){const K=ak||0,b=lkB(c),P=eclipsed?{m:'#b52432',e:'#ffe39a',h:'#25132b',gd:'#ffad42',gem:'#ff4522',gl:'255,80,30'}:TPAL");
  replace('boots2(la,ra,lkX(bt)?','boots2(la,ra,gear?.b?.ss===7&&bt===19?12:lkX(bt)?');
  replace("'#3a6ab8','#4a2e14'][r],tp=", "'#3a6ab8','#4a2e14','#41152b'][r],tp=");
  replace("'#ffd24a','#ffc04a'][r];if(gw)", "'#ffd24a','#ffc04a','#ffb447'][r];if(gw)");
  // Append to the presence array so old clients can ignore the extra field.
  replace('sw:setCount(5)>=5?1:0,','e7:gearSets.eclipse.mask(me.eq),sw:setCount(5)>=5?1:0,');
  replace('pe:ex[18]|0,','pe:ex[18]|0,e7:ex[19]&31,');
  replace('rw:i.rw,rb:i.rb','rw:i.rw,e7:i.e7,rb:i.rb');
  replace('sw:r.sw?1:0,rw:r.rw?1:0,','sw:r.sw?1:0,rw:r.rw?1:0,e7:r.e7&31,');
  replace('sw:o.sw|0,rw:o.rw|0,','sw:o.sw|0,rw:o.rw|0,e7:o.e7&31,');
  replace('lk&&lk.u===uid?me.eq:null));if(_o&&WFX)', 'lk&&lk.u===uid?me.eq:gearSets.eclipse.peer(lk?.e7)));if(_o&&WFX)');
  replace('if(!down&&lk&&lk.u===uid)gearSigil(x,y,me.eq,performance.now()/1000);','if(!down&&lk&&lk.u===uid)gearSigil(x,y,me.eq,performance.now()/1000);else if(!down&&lk?.e7===31)gearSets.aura(x,y,gearSets.eclipse.peer(31),performance.now()/1000);');
  replace("it&&it.sl&&['w','a','h','b'].indexOf(it.sl)>=0?it:null","it&&it.sl&&['w','a','h','b','c'].indexOf(it.sl)>=0?it:null");
  replace('sc=Math.min(3.4,h/70)*(GPV.pose', 'sc=Math.min(3.4,h/70,gearSets.eclipse.mask(L.gear)===31?w/80:4)*(GPV.pose');
  require('./gear-transfer')(replace,between);
  return html;
 }catch(e){console.warn('Gear-set feature not applied:',e.message);return original}
}
module.exports=withGearSets;
