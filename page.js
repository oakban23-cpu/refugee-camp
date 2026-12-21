// Compose the game once per cached page, keeping the large exported HTML intact.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),zlib=require('node:zlib');
const {promisify}=require('node:util');
const gzip=promisify(zlib.gzip),brotli=promisify(zlib.brotliCompress);
const COMBAT_TAG='<script src="/expedition-combat.js?v=3"></script>';
// Do not inject part of a feature if an HTML export has changed.
function applyHooks(section,hooks){
 const edits=[];
 for(const [anchor,replacement] of hooks){
  const from=section.indexOf(anchor);
  if(from<0||section.indexOf(anchor,from+1)!==-1){
   console.warn('Missing or ambiguous game markup:',anchor);
   return null
  }
  edits.push({from,to:from+anchor.length,replacement})
 }
 // Assemble once, avoiding a copy of the whole game per replacement.
 const parts=[];
 let pos=0;
 for(const {from,to,replacement} of edits.sort((a,b)=>a.from-b.from)){
  if(from<pos)return null;
  parts.push(section.slice(pos,from),replacement);
  pos=to
 }
 parts.push(section.slice(pos));
 return parts.join('')
}
// Both the source and exported pages have the same replay controller. Keep its
// clock, controls, state restoration and settlement. If the export format changes,
// fall back to the stock replay instead of shipping a partially patched game.
function withBossReplay(html){
 const from=html.indexOf('function hqReplay(cv,b){'),to=html.indexOf('function menuToggle(',from);
 if(from<0||to<0)return html;
 let section=html.slice(from,to);
 const hooks=[
  ['for(let lane=0;lane<3;lane++){',
   'if(w.boss)return drawCampBoss(b,w,team,kind,p,reduced);\n   for(let lane=0;lane<3;lane++){'],
  ['if(t-then>=65){','const boss=seq[frame].boss&&!reduced;\n  if(t-then>=(boss?32:65)){'],
  ['*speed/2200','*speed/(boss?4200:2200)'],
  ['start(0)\n}', 'start(HeroCamp.practice&&b.help&&seq.length>=5?4:0)\n}'],
  ["C.muster({...s,guard:{grid}},now):d.logs[id]", "C.muster({...s,guard:{grid}},now,id):d.logs[id]"],
  ["(open?'<small>เลือกคำสั่ง", "campBossDrills(btn,!deployed.length)+(open?'<small>เลือกคำสั่ง"]
 ];
 section=applyHooks(section,hooks);
 if(!section)return html;
 return html.slice(0,from)+fs.readFileSync(path.join(__dirname,'camp-boss.js'),'utf8')+'\n'+section+html.slice(to)
}
// The exported HTML includes a historical inline Commander. Replace that block
// once before caching, so the browser always runs the server's exact rules.
function withSignatures(html){
 const from=html.indexOf('const Commander = ('),
       end=html.indexOf('const HeroCamp=',from),
       view=html.indexOf('function hqView(',end),
       to=html.indexOf('function menuToggle(',view);
 if(from<0||end<0||view<0||to<0)throw Error('Unknown Commander export');
 const rules=fs.readFileSync(path.join(__dirname,'commander.js'),'utf8');
 const skills=['hero-skills.js','team-combos.js'].map(f=>fs.readFileSync(path.join(__dirname,f),'utf8')).join('\n');
 const ui=html.slice(view,to);
 const hooks=[
  [`'<div class="hqstats">`,`hqSkillCard(s,i)+(tab===2?hqComboHint(s,i):'')+'<div class="hqstats">`],
  [`'<div class="exHero">`,`hqSkillCard(s,i,true)+'<div class="exHero">`],
  ['armory():top+', "armory():top+(tab===1?hqSkillBook(s):hqComboPanel(s,null,true))+"],
  [`const strip='<div class="hqrow">`,`const strip=hqComboPanel(s)+hqSkillTeam(C.tripSkills(s),'trip')+'<div class="hqrow">`],
  ['const odds=C.chance(s,i),','const rates=C.forecast(s,i),odds=rates.chance,'],
  ["money(r.xp)+' EXP / คน", "money(rates.xp)+' EXP / คน"],
  ["+r.dust+' เศษดาว</div>'+","+r.dust+' เศษดาว<br>อุปกรณ์ดารา '+rates.rare+'%</div>'+"],
  [`(s.team.some(i=>C.heroes[i].job===6)?'30% (มีนักสำรวจ)':'10% หรือ 30% เมื่อมีนักสำรวจ')`,`(C.forecast(s,0).chest+'% เมื่อชนะ')`],
  [`'<div class="gdStrip">`,`hqComboPanel(s,film)+hqSkillTeam(C.bossSkills(film),'guard')+'<div class="gdStrip">`],
  ['const slot=(i,j)=>{','const preview=C.muster({...s,guard:{grid}},now);const slot=(i,j)=>{'],
  ['(HeroCamp.confirm===0?', 'hqComboPanel(s,C.muster(view,now))+(HeroCamp.confirm===0?'],
  [`(cards?'<div class="gdBench">`,`hqComboPanel(s,preview,true)+hqSkillTeam(C.bossSkills(preview),'guard')+(cards?'<div class="gdBench">`]
 ];
 const patched=applyHooks(ui,hooks);
 return html.slice(0,from)+rules+html.slice(end,view)+skills+'\n'+(patched||ui)+html.slice(to)
}
// Keep temple controls inside the existing HQ view and its serialized order
// handler. The server decides random outcomes for account saves.
function withTemple(html){
 const start=html.indexOf('const HeroCamp='),end=html.indexOf('function menuToggle(',start);
 if(start<0||end<0)return html;
 const hooks=[
  ['const hqMsg={', "const hqMsg={vaultBusy:'ตรวจสอบทีมและรอบสำรวจที่ยังไม่จบ',vaultLimit:'ครบสิทธิ์วันนี้แล้ว',"],
  ['if(HeroCamp.film)return;', 'if(HeroCamp.film)return;\n if(HeroCamp.tab===8&&HeroCamp.templeDay!==Commander.templeDay(now)){hqView();return}'],
  ["ACC&&srvAcc()&&op==='collect'?{}", "ACC&&srvAcc()&&(op==='collect'||op.startsWith('vault'))?{}"],
  ['msg=({build:',"msg=({vaultEnter:'เข้าวิหารขุมดาวแล้ว',vaultDoor:'สำรวจห้องแล้ว',vaultTake:'รับสมบัติแล้ว',vaultPartial:'รับสมบัติเท่าที่เก็บได้แล้ว',build:"],
  ['const train=s.trip!==null?', "const train=s.vault.run?btn('tab','กลับวิหาร',8):s.trip!==null?"],
  ['const deploy=active?', "const deploy=s.vault.run?btn('tab','สำรวจต่อ',8):active?"],
  ['function expedition(){', "function expedition(){if(s.vault.run)return btn('tab','สำรวจวิหารต่อ',8,false,'gold');"],
  ['busy=!!s.until&&s.team.includes(i)', 'busy=!!(s.until||s.vault.run)&&s.team.includes(i)'],
  ["btn('toggle',s.until?", "s.vault.run?btn('tab','กลับวิหาร',8):btn('toggle',s.until?"],
  ["nav(7,'บอสสัปดาห์')", "nav(7,'บอสสัปดาห์')+nav(8,s.vault.run?'สำรวจต่อ':'ล่าสมบัติ')"],
  ['tab===6?district()', 'tab===8?hqTemple(s,now,btn):tab===6?district()'],
  ["if($('exTrail'))hqTrail", "if(tab===8){HeroCamp.templeDay=C.templeDay(now);if($('treasureScene'))hqTempleScene($('treasureScene'),s,now)}\n if($('exTrail'))hqTrail"]
 ];
 const ui=applyHooks(html.slice(start,end),hooks);
 if(!ui)return html;
 const scene=fs.readFileSync(path.join(__dirname,'treasure.js'),'utf8');
 const css='<style>#hq nav button[data-id="8"]{grid-column:1/-1;border-color:#cb9b4b!important;color:#ffda8f!important}#hq nav button.gold[data-id="8"]{color:#352310!important}</style>';
 return (html.slice(0,start)+ui+scene+'\n'+html.slice(end)).replace('</head>',css+'</head>')
}
// Reuse the field's existing death detector, settings and render passes. Both
// HTML exports must have the same anchors or the stock animation stays intact.
function withMonsterFinish(html){
 const effect=['monster-finish.js','kill-streak.js'].map(name=>fs.readFileSync(path.join(__dirname,name),'utf8')).join('\n');
 const menu=`+'<hr><b>มอนสเตอร์ตาย</b>'+seg('finish',[[0,'แบบเดิม'],[1,'กระจาย'],[2,'คลั่ง 18+']],CFGV.finish)+'<div class="seth">กระจาย · ท่าปิดฉากตามอาชีพและธาตุของสกิล<br>คลั่ง 18+ · เพิ่มหัวกระแทกจอเมื่อฟันหรือยิงสังหารใกล้ตัว</div><hr><b>สังหารต่อเนื่อง · Kill Streak</b>'+seg('streak',[[0,'ปิด'],[1,'ภาพ'],[2,'ภาพ + เสียง']],CFGV.streak)+'<div class="seth">ปิดฉากมอนสเตอร์เองภายใน 6 วินาทีต่อครั้ง<br>ปลุกพลังเมื่อครบ 5, 10, 20 และ 50 ตัว</div>'`;
 const hooks=[
  ['fs:1,shk:1,vib:1,vfx:1}', 'fs:1,shk:1,vib:1,vfx:1,finish:2,streak:2}'],
  ["CFGV.vfx!==0)+'</div>';h+=", "CFGV.vfx!==0)"+menu+"+'</div>';h+="],
  ["else if(k==='fs'){CFGV.fs=", "else if(k==='streak'){CFGV.streak=+v;killStreak.clear();cfgSave()}else if(k==='finish'){CFGV.finish=+v;monsterFinish.clear();cfgSave()}else if(k==='fs'){CFGV.fs="],
  ['CFGV.vfx=1;cfgSave();','CFGV.vfx=1;CFGV.finish=2;CFGV.streak=2;killStreak.clear();monsterFinish.clear();cfgSave();'],
  ['const MCORP=[],MLAST={};',effect+'\nconst MCORP=[],MLAST={};'],
  ['function vEye(W,x,y,rx,ry,c,blur){','function vEye(W,x,y,rx,ry,c,blur){if(monsterFinish.tracking)monsterFinish.eye(x,y);'],
  ['const eye=(ex,ey,w,h,c)=>{','const eye=(ex,ey,w,h,c)=>{if(monsterFinish.tracking)monsterFinish.eye(ex,ey);'],
  // Retain existing hit / status / loot columns. The trailing cosmetic code
  // travels with the hit to the host, then with the kill to nearby clients.
  ['if(isHost())dmgMon(m.id,d);else hitBuf.push([m.id,Math.round(d)])','monsterFinish.hit(m,d,ck)'],
  ['function rxDmg(q,v,col){','function rxDmg(q,v,col,ck){'],
  ['if(isHost())dmgMon(q.id,v);else hitBuf.push([q.id,Math.round(v)])','monsterFinish.hit(q,v,ck)'],
  ['rxDmg(m,d*.5*mul)',"rxDmg(m,d*.5*mul,undefined,'frost')"],
  ['rxDmg(m,d*2*mul)',"rxDmg(m,d*2*mul,undefined,'frost')"],
  ["room.on('hit',m=>{m=U(m);","room.on('hit',m=>{const owner=m.data?.attacker;m=U(m);"],
  ['dmgMon(e[0],+e[1]||0)','dmgMon(e[0],+e[1]||0,e[5],owner)'],
  ['function dmgMon(i,d){const m=mons.find(q=>q.id===i);if(m&&!m.inv)m.hp-=d}',
   'function dmgMon(i,d,style,owner){const m=mons.find(q=>q.id===i);if(m&&!m.inv){monsterFinish.record(m,d,style,owner);m.hp-=d}}'],
  ['if(isHost())rxApply(q.id,c,v,dur);else hitBuf.push([q.id,0,c,Math.round(v||0),dur])',
   'const style=monsterFinish.encode(q);if(isHost())rxApply(q.id,c,v,dur,style,uid);else hitBuf.push([q.id,0,c,Math.round(v||0),dur,style])'],
  ['function rxApply(id,c,v,dur){','function rxApply(id,c,v,dur,style,owner){'],
  ['Math.min(6,+e[4]||0)))','Math.min(6,+e[4]||0)),e[5],owner)'],
  ['m.dotD=Math.max(m.dotD||0,v||0)','monsterFinish.trackDot(m,v,style,owner);m.dotD=Math.max(m.dotD||0,v||0)'],
  ['if(m.hp>0&&m.dotD>0&&!m.inv)m.hp-=m.dotD',
   'if(m.hp>0&&m.dotD>0&&!m.inv){monsterFinish.recordDot(m);m.hp-=m.dotD}'],
  ['xpOut.push([Math.round(m.x),Math.round(m.y),v3,',
   'const killer=monsterFinish.ownerOf(m);killStreak.credit(m.id,m.t,killer);xpOut.push([Math.round(m.x),Math.round(m.y),v3,'],
  ['m.el?(m.L|0)*10+m.el:0])','m.el?(m.L|0)*10+m.el:0,m.id,monsterFinish.codeOf(m),killer])'],
  ['[x,y,v,gd,pz,gl,bs,tt,sh,el]','[x,y,v,gd,pz,gl,bs,tt,sh,el,mobId,finishCode,killer]'],
  ['gainXP(x,y,v);qKill(x,y,tt|0,bs);','gainXP(x,y,v);qKill(x,y,tt|0,bs);if(!bs){monsterFinish.confirm(x,y,tt,mobId,finishCode);killStreak.credit(mobId,tt,killer)}'],
  ['if(now-L.seen<120)continue;', 'if(now-L.seen<120&&!(CFGV.finish&&L.m.hp<=0))continue;'],
  ['const alive=ids.has(L.m.id)&&L.m.hp>0;', 'const alive=ids.has(L.m.id)&&(CFGV.finish||L.m.hp>0);'],
  ['const m=L.m;if(now-L.seen<400&&(m.hp<=0||','const m=L.m;if(!m.gone&&now-L.seen<400&&(monsterFinish.confirmed(m,now)||m.hp<=0||'],
  ['function mSpawnCorpse(L){','function mSpawnCorpse(L){if(monsterFinish.spawn(L.m))return;'],
  ['const m=lastMons[id];','const m=lastMons[id];if(monsterFinish.handled(m))continue;'],
  ['if(!mCorpseDraw(MCORP[i],now))MCORP.splice(i,1)}','if(!mCorpseDraw(MCORP[i],now))MCORP.splice(i,1);monsterFinish.world(now);killStreak.world(now)}'],
  ['if(isDg()&&me.cls){const tx=dgStatusText();','monsterFinish.screen(performance.now());killStreak.screen(performance.now());\nif(isDg()&&me.cls){const tx=dgStatusText();'],
  ['mons=[];bolts=[];zones=[];teles=[];drops=[];fxs=[];dn=[];', 'killStreak.clear();monsterFinish.clear();MLMAP=-1;lastMons={};mons=[];bolts=[];zones=[];teles=[];drops=[];fxs=[];dn=[];'],
  ['function reset(){lockId=null;', 'function reset(){killStreak.clear();lockId=null;'],
  ['me.hp=0;me.down=8;', 'me.hp=0;me.down=8;killStreak.clear();'],
  ['function gameOver(){', 'function gameOver(){killStreak.clear();'],
  ['function setMute(m){muted=m;', 'function setMute(m){muted=m;if(m)killStreak.stop();'],
  ['const SFXD={','const SFXD={...monsterFinish.sounds,rend:monsterFinish.rend,splat:monsterFinish.splat,'],
  ['const SFXG={rdy:', 'const SFXG={finBlade:.16,finArrow:.16,finFire:.2,finIce:.2,finShade:.16,finLight:.24,rend:.14,splat:.6,rdy:']
 ];
 return applyHooks(html,hooks)||html
}
// Apply after the field effects. If the exported client changes, keep the
// stock hit response and the independent finish/streak features intact.
function withCriticalHit(html){
 const critical=fs.readFileSync(path.join(__dirname,'critical-hit.js'),'utf8');
 const hooks=[
  ['const MCORP=[],MLAST={};',critical+'\nconst MCORP=[],MLAST={};'],
  ['finish:2,streak:2}', 'finish:2,streak:2,critFx:1}'],
  ["+'<hr><b>มอนสเตอร์ตาย</b>'", `+'<hr><b>คริติคอล · Critical Hit</b>'+seg('critFx',[[0,'แบบเดิม'],[1,'กระแทกหนัก']],CFGV.critFx)+'<hr><b>มอนสเตอร์ตาย</b>'`],
  ["else if(k==='streak'){CFGV.streak=", "else if(k==='critFx'){CFGV.critFx=+v;cfgSave()}else if(k==='streak'){CFGV.streak="],
  ['CFGV.finish=2;CFGV.streak=2;', 'CFGV.critFx=1;CFGV.finish=2;CFGV.streak=2;'],
  // Record the final roll instead of the early wrapper's incoming flag.
  ['try{const _ah=addHit;addHit=function(m,d,cr){try{if(m)m._hcr=cr?1.6:1}catch(e){}return _ah.apply(this,arguments)}}catch(e){}',''],
  ["sfx(cr?'crit':'hit');m.hitT=performance.now();",
   "sfx(cr?(criticalHit.active()?'heavyCrit':'crit'):'hit');m.hitT=performance.now();criticalHit.note(m,cr,lv);"],
  ['const SFXD={...monsterFinish.sounds,','const SFXD={heavyCrit:criticalHit.slam,...monsterFinish.sounds,'],
  ['const SFXG={finBlade:', 'const SFXG={heavyCrit:.125,finBlade:'],
  ['if(nw-critShT>140){critShT=nw;shk=Math.max(shk,bs?.16:.11)}ZM.cr=nw+170;',
   'if(CFGV.shk&&(!criticalHit.active()||criticalHit.dynamic())){if(nw-critShT>140){critShT=nw;shk=Math.max(shk,bs?.16:.11)}ZM.cr=nw+170}'],
  ['function mHitSq(m,fd){','function mHitSq(m,fd){const kick=criticalHit.recoil(m);if(kick)return kick;'],
  ['ox+=MHS.ox}', 'ox+=MHS.ox;oy+=MHS.oy||0}'],
  ['gxLayerMark(m.x,m.y-_r*.35,_r*1.5+8,_r*1.5+10)',
   'const margin=criticalHit.pad(m);gxLayerMark(m.x,m.y-_r*.35,_r*1.5+8+margin,_r*1.5+10+margin)'],
  ['target:m.id,hx:m.x,hy:m.y-5,','target:m.id,hx:m.x,hy:m.y-5,angle:cr?Math.atan2(m.y-me.y,m.x-me.x):0,'],
  ['function combatBurst(d,age,lite){','function combatBurst(d,age,lite){if(criticalHit.burst(d,age,lite))return;'],
  ['const occupied=combatObstacles();','const occupied=combatObstacles();if(criticalHit.active())monsterFinish.reserveScreen(occupied);'],
  ['g.save();g.translate(x,y-4);g.scale(pop,pop);',
   'if(cr&&criticalHit.label(d,age,x,y,half,sz,str,badge,lite))continue;g.save();g.translate(x,y-4);g.scale(pop,pop);']
 ];
 return applyHooks(html,hooks)||html
}
function pageBytes(file){
 const html=withCriticalHit(withMonsterFinish(withTemple(withSignatures(withBossReplay(fs.readFileSync(file,'utf8'))))));
 return Buffer.from(html.includes('expedition-combat.js')?html:html.replace('</body>',COMBAT_TAG+'</body>'),'utf8')
}
function pageHandler(file,account){
 let cached;
 function load(){
  const st=fs.statSync(file);
  if(cached&&st.mtimeMs===cached.mt&&st.size===cached.fileSize)return cached;
  const html=pageBytes(file),hash=crypto.createHash('sha256').update(html).digest('hex');
  return cached={mt:st.mtimeMs,fileSize:st.size,html,etag:'W/"'+hash+'"'};
 }
 function encode(p,key){
  if(!p[key]){
   const compress=key==='br'?data=>brotli(data,{params:{[zlib.constants.BROTLI_PARAM_QUALITY]:6}}):gzip;
   p[key]=compress(p.html).catch(err=>{delete p[key];throw err})
  }
  return p[key]
 }
 return async(req,res)=>{
  try{
   const url=req.url.split('?')[0];
   if(url==='/expedition-combat.js'){
    const f=path.join(__dirname,'expedition-combat.js');
    return fs.readFile(f,(e,b)=>{if(e){res.writeHead(404);return res.end()}res.writeHead(200,{'Content-Type':'application/javascript; charset=utf-8','Cache-Control':'public, max-age=300','Content-Length':b.length});account(b.length);res.end(b)})
   }
   const p=load(),h={'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-cache','ETag':p.etag,'Vary':'Accept-Encoding','Document-Policy':'js-profiling'};
   if(req.headers['if-none-match']===p.etag){res.writeHead(304,h);return res.end()}
   const ae=(req.headers['accept-encoding']||'').toLowerCase().split(',').map(s=>s.trim()).filter(s=>!s.match(/;\s*q=0(?:\.0*)?$/)).map(s=>s.split(';')[0].trim());
   const key=ae.includes('br')?'br':ae.includes('gzip')?'gzip':null,buf=key?await encode(p,key):null;
   if(key)h['Content-Encoding']=key;
   h['Content-Length']=buf?buf.length:p.html.length;
   res.writeHead(200,h);if(req.method==='HEAD')return res.end();
   account(h['Content-Length']);if(buf)return res.end(buf);
   res.end(p.html)
  }catch(err){if(!res.headersSent)res.writeHead(500);res.end('page unavailable')}
 }
}
module.exports=pageHandler;
module.exports.pageBytes=pageBytes;
