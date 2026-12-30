'use strict';
const fs=require('node:fs'),path=require('node:path');
module.exports=function withElios(html,apply){
 // Use the same bounded list in the save cleaner and the live counter.
 const key=/^(m([1-9]|[1-3][0-9]|4[0-5])|d([1-9]|[12][0-9]|3[0-4]))$/;
 const source=fs.readFileSync(path.join(__dirname,'elios-sound.js'),'utf8')+'\n'+fs.readFileSync(path.join(__dirname,'elios.js'),'utf8').replace('ELIOS_BOSS_KEY',key.toString())
  .replace('/* awakening */',()=>fs.readFileSync(path.join(__dirname,'elios-awakening.js'),'utf8'))
  .replace('/* elios combo */',()=>fs.readFileSync(path.join(__dirname,'elios-combo.js'),'utf8'))
  .replace('/* elios flight */',()=>fs.readFileSync(path.join(__dirname,'elios-flight.js'),'utf8'))
  .replace('/* elios divinity */',()=>fs.readFileSync(path.join(__dirname,'elios-divinity.js'),'utf8'))
  .replace('/* elios joints */',()=>fs.readFileSync(path.join(__dirname,'elios-joints.js'),'utf8'));
 const before=(key,code)=>[key,code+key];
 const after=(key,code)=>[key,key+code];
 return apply(html,[
  after('function useSkill(k){','if(elios.war.active())return elios.war.cast(k);'),
  after('AUTO.t=.25;', 'if(elios.war.active())return elios.war.auto();'),
  before('applyBr();{const u=me.lv>=ULV;', 'if(!elios.war.hud()){'),
  before('{const lt=lockId!=null&&mons.some', '}'),
  after("me.cd=C.cd/(1+M('as'));me.atkT=performance.now();me.atkN=((me.atkN|0)+1)%100;me.face=Math.atan2(t.y-me.y,t.x-me.x);", 'me.cd/=elios.war.factor();'),
  ["sfx(C.melee?'slash':(me.cls==='archer'?'bow':'magic'));if(C.melee){addHit(t,d,cr);try{u59Atk(t,cr)}",
   "const swing=elios.war.chain.start(t,C.melee);if(!swing||elios.war.quiet())sfx(C.melee?'slash':(me.cls==='archer'?'bow':'magic'));if(C.melee){elios.war.chain.apply(swing,t,d,cr);if(!swing)try{u59Atk(t,cr)}"],
  after('bolts.push({x:me.x,y:me.y-8,vx:Math.cos(me.face)*430,','elios:swing,'),
  ["addHit(m,b.d,b.cr,1,'archer');if(--b.pc", "elios.war.chain.apply(b.elios,m,b.d,b.cr,1,'archer');if(--b.pc"],
  ['addHit(m,b.d,b.cr);if(b.wb)','elios.war.chain.apply(b.elios,m,b.d,b.cr);if(b.wb)'],
  before('const a=Math.atan2(b.vy,b.vx),ca=Math.cos(a),sa=Math.sin(a);','if(b.elios&&elios.war.chain.projectile(b))return;'),
  ['t._oa=o0+((oc?.38:1)-o0)*.2;g.globalAlpha=t._oa','t._oa=o0+((oc?.38:1)-o0)*.2;g.globalAlpha=elios.war.treeAlpha(t,r,t._oa)'],
  ["const k=Math.min(1,m/40);me.x+=joy.dx/m*C.sp", "const k=Math.min(1,m/40)*elios.war.factor();me.x+=joy.dx/m*C.sp"],
  before('{const _o=gxLit(x,y-12,48,52,()=>drawChar','if(!(lk&&lk.u===uid&&!down&&elios.war.body(x,y)))'),
  after('else if(now<SLOWU)el*=.3;', 'else if(el<.15)el*=elios.war.tempo();'),
  ['const tz=camZoomT(),rate=tz>ZM.z?', 'const tz=camZoomT()*elios.war.zoom(),rate=elios.war.focusing()?9:tz>ZM.z?'],
  before('gxFoot();gxGroundFx();', 'elios.war.ground();'),
  after('draw();drawBlRow();drawTwClimb()', ';elios.war.cinema()'),
  ['if(/^(m([1-9]|1[0-9]|2[0-7])|d([1-9]|1[0-9]))$/.test(k))o.stt.b[k]', 'if('+key+'.test(k))o.stt.b[k]'],
  after('me.stt.b[K]=(me.stt.b[K]||0)+1;', 'elios.onBoss(K);'),
  ['ตรานั้นตื่นขึ้นอีกครั้ง บนมือของเจ้า','ตราเอลิออสตื่นขึ้นอีกครั้ง บนมือของเจ้า'],
  before('function addHit(m,d,cr,lv,ck){',source+'\n'),
  before('if(cr&&lv)lgCrit();if(m.t===3)m.mine=1;', 'd=elios.hit(m,d,lv,ck);'),
  after('function updateMe(dt){','elios.tick(dt);'),
  before('curMap=id;SX=M.sx;SY=M.sy;', 'elios.reset();'),
  after("function pick(c,slot,nm){if(saveMode==='wait')return;",'elios.reset(true);'),
  after('function reset(){killStreak.clear();','elios.reset();'),
  after('me.hp=0;me.down=8;killStreak.clear();','elios.reset();'),
  after('function gameOver(){killStreak.clear();','elios.reset();'),
  before('for(const k in BFX)if(!L.some','elios.info(add);'),
  ['const key=L.map(o=>o.k+', "const key=L.map(o=>o.k+(o.k==='elios'?o.ic:'')+"],
  before('g.globalAlpha=U54NA;{const A0=tt&&ACHM[tt];','if(lk&&lk.u===uid&&elios.war.active()){if(elios.war.hidden()){g.globalAlpha=1;return}y-=29;tt=0}'),
  before('if(me.cls)drawP(me.x,me.y-skyOY(),me.cls,','if(me.cls)elios.back(me.x,me.y-skyOY());'),
  before('if(me.cls&&me.inv3>0){const a=Math.min(1,me.inv3);','elios.strike();'),
  ['}else{h+=skTabH()}', '}else{h+=elios.card()+skTabH()}'],
  after('const SFXD={','...eliosAudio.cues,'),
  after('function setMute(m){muted=m;','if(m)eliosAudio.stop();')
 ])||html
}
