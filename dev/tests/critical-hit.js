// node dev/tests/critical-hit.js
const assert=require('node:assert/strict'),vm=require('node:vm');
const {pageBytes}=require('../../page');
for(const file of ['public/index.html','dev/src/index.html']){
 const src=pageBytes(file).toString().split('<script>').at(-1).split('</script>')[0];
 new vm.Script(src);
 for(const marker of ['const criticalHit=','criticalHit.note(m,cr,lv)','criticalHit.burst(d,age,lite)',
  'criticalHit.label(d,age','oy+=MHS.oy','criticalHit.recoil(m)','heavyCrit:criticalHit.slam',
  'CFGV.critFx=+v','criticalHit.pad(m)'])assert.equal(src.split(marker).length,2,marker);
 function block(s,end){
  const i=src.indexOf(s),j=src.indexOf(end,i+1);
  assert.ok(i>=0&&j>i,s);return src.slice(i,j)
 }
 let now=4000,depth=0;
 const audio=[],text=[],motion={matches:false},noop=()=>{};
 const grad=()=>({addColorStop:noop});
 const g={globalAlpha:1,save(){depth++},restore(){assert.ok(depth>0);depth--},
  fillText(s,...args){text.push(s);assert.ok(args.every(Number.isFinite))},
  strokeText(s,...args){assert.ok(args.every(Number.isFinite))},measureText:s=>({width:s.length*13}),
  createLinearGradient:grad,createRadialGradient:grad};
 for(const op of ['beginPath','closePath','moveTo','lineTo','quadraticCurveTo','translate',
  'rotate','scale','fillRect','ellipse','stroke','fill'])g[op]=(...args)=>assert.ok(args.every(Number.isFinite),op);
 const app=vm.createContext({g,performance:{now:()=>now},matchMedia:()=>motion,uid:'tester',
  me:{cls:'melee',x:110,y:140,hp:100,mh:100,lv:100},CFGV:{vfx:1,shk:1,critFx:1},curMap:1,
  cam:{x:0,y:0},W:390,H:540,AQ:false,LFD:[],combatObstacles:()=>[],LOWQ:false,LITEQ:false,fxs:[],
  ZM:{},shk:0,critShT:0,muted:false,sfxT:{},tone:(...a)=>audio.push(a),noise:(...a)=>audio.push(a),
  isHost:()=>true,mons:[],dn:[],curseMul:()=>1,lgOn:()=>false,hexR:()=>false,dancR:()=>false,blHit:noop,
  br1:()=>false,lsCapV:()=>0,M:()=>0,crC:()=>1,crD:()=>2,hitStop:noop,spark:noop,setProc:noop,dpsAdd:noop,
  RVUL:{},RXV:{},lgCrit:noop});
 const code=[block('const monsterFinish=','const MCORP='),block('function dmgMon(','function hurt('),
  block('function mHitSq(','function mTele('),block('function landFacet(','function landDetail('),
  block('function atlasLine(','function atlasCrown('),block('function combatBurst(','const combatOverlay='),
  block('function combatSpace(','function dnStack('),block('const SFXD=','setTimeout(()=>{Object.assign(SFXD,'),
  block('const SFXG=','function setMute('),'Object.assign(globalThis,{crit:criticalHit})'].join('\n');
 vm.runInContext(code,app);
 const m={id:1,t:0,x:154,y:140,hp:8000,mh:8000};
 app.mons=[m];
 app.addHit(m,1250,0,1,'melee'); // skill rolls a critical inside addHit
 assert.equal(m.hp,5500);assert.equal(m._hcr,1.6);assert.equal(app.dn.length,1);assert.equal(app.dn[0].v,2500);
 assert.equal(app.sfxT.heavyCrit,4);assert.ok(audio.length>1);const n=audio.length;
 app.sfx('heavyCrit');assert.equal(audio.length,n);
 now+=104;const pose=app.mHitSq(m,1);assert.ok(pose.ox>15&&pose.oy<0);
 assert.deepEqual([m.x,m.y],[154,140]);assert.ok(app.crit.pad(m)>=pose.ox);
 const row=app.dn[0];
 for(const age of [0,.05,.16,.32,.49]){
  text.length=0;
  assert.equal(app.combatLabels([{...row,t:row.d0-age}]).length,1);
  assert.equal(text[0],'CRITICAL');assert.equal(text.slice(1).join(''),'2,500');assert.equal(depth,0)
 }
 now+=400;assert.equal(app.mHitSq(m,1),null);assert.equal(app.crit.pad(m),0);
 for(const [x,y] of [[80,140],[110,95],[110,170]]){
  Object.assign(m,{x,y,hitT:now});app.crit.note(m,1,2);now+=104;
  const q=app.crit.recoil(m);assert.ok((x-110)*q.ox+(y-140)*q.oy>0);
  assert.deepEqual([m.x,m.y],[x,y])
 }
 for(const flags of [{t:3},{wb:1},{inv:1},{dum:1},{pv:1},{mir:1}]){
  const o={...m,...flags,hitT:now};app.crit.note(o,1,1);assert.equal(app.crit.recoil(o),null)
 }
 app.muted=true;app.sfx('heavyCrit');assert.equal(audio.length,n);
 motion.matches=true;app.ZM.cr=0;app.addHit(m,100,1);
 assert.equal(app.crit.recoil(m),null);assert.equal(app.ZM.cr,0);
 motion.matches=false;app.CFGV.critFx=0;app.addHit(m,100,1);
 assert.equal(app.crit.recoil(m),null);assert.equal(m.hp,5300);
 app.CFGV.critFx=1;app.addHit(m,100,0);assert.equal(m.hp,5200);assert.equal(m._hcr,1);
 app.LOWQ=true;text.length=0;app.combatLabels([{...row,s:2}]);
 assert.deepEqual(text,['ULT • CRITICAL','2,500']);assert.equal(depth,0)
}
console.log('OK: both builds, rolled skill crit, recoil, fixed hitboxes, single labels, low quality, mute and sound throttling')
