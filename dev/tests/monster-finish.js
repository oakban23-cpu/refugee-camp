// node dev/tests/monster-finish.js
// Exercise both HTML builds without browser dependencies or a player save.
const assert=require('node:assert/strict'),vm=require('node:vm');
const {pageBytes}=require('../../page');

for(const file of ['public/index.html','dev/src/index.html']){
 const src=pageBytes(file).toString().split('<script>').at(-1).split('</script>')[0];
 new vm.Script(src);
 for(const marker of ['const monsterFinish=','monsterFinish.screen(performance.now())',
  'monsterFinish.world(now)','monsterFinish.spawn(L.m)','monsterFinish.handled(m)',
  'monsterFinish.confirm(x,y,tt,mobId,finishCode)','monsterFinish.clear();MLMAP=-1','splat:monsterFinish.splat']){
  assert.equal(src.split(marker).length,2,marker)
 }
 assert.ok(src.indexOf('monsterFinish.screen(')>src.indexOf('drawGLQ();g.lineWidth=1;g.restore();zmPost();'));
 function block(from,until){
  const i=src.indexOf(from),j=src.indexOf(until,i+1);
  assert.ok(i>=0&&j>i,from);return src.slice(i,j)
 }
 let now=5000,prefs='{"fs":1.2}',renders=0,depth=0,images=0;
 const sounds=[],motion={matches:false},ov={dataset:{},hidden:true};
 function canvas(){
  const c={globalAlpha:1,save(){depth++},restore(){assert.ok(depth>0);depth--},
   createLinearGradient:()=>({addColorStop(){}}),createRadialGradient:()=>({addColorStop(){}}),getTransform:()=>({a:1,b:0,c:0,d:1,e:0,f:0}),
   drawImage(){images++}};
  for(const op of ['setTransform','beginPath','closePath','moveTo','lineTo','clip','ellipse',
   'fill','translate','rotate','scale','quadraticCurveTo','rect','arc','fillRect','clearRect','stroke','bezierCurveTo'])c[op]=(...xs)=>assert.ok(xs.every(Number.isFinite),op);
  return {getContext:()=>c}
 }
 const g=canvas().getContext();
 const app=vm.createContext({g,ov,performance:{now:()=>now},document:{createElement:canvas,hidden:false},
  localStorage:{getItem:()=>prefs,setItem:(_,v)=>{prefs=v}},matchMedia:()=>motion,curMap:1,
  uid:'viewer',over:false,me:{cls:'melee',x:120,y:230,down:-.016},cam:{x:0,y:0},ZM:{z:1},W:360,H:500,
  mons:[],MT:[{r:11},{r:9},{r:15}],MPC:{base:[0,0,1]},MON_CUR:null,EYEBLUR:0,shk:0,
  LOWQ:false,LITEQ:false,bTheme:()=>1,shOf:()=>0,szOf:()=>1,inView:()=>true,sfx:n=>sounds.push(n),
  drawMon(){renders++;app.fx.eye(1,2)},hdr:()=>'',CFGFS:[[1,'100%']],GQ:'high',muted:false,musOn:true});
 const run=s=>vm.runInContext(s,app);
 const code=[
  block('const CFGV=','const CFGA='),block('function cfgUI(msg)','{const st=document.createElement'),
  'function choose(b){'+block('if(b.dataset.setk)','if(b.dataset.sett)')+'}',
  block('function rng(a)','\n'),block('function mpcRender(','function mpcVar('),
  block('const monsterFinish=','function mCorpseDraw('),block('function mCorpseTick()','setTimeout('),
  'Object.assign(globalThis,{fx:monsterFinish,chain:killStreak,settings:CFGV,seen:MLAST,stock:MCORP})'
 ].join('\n');
 run(code);
 const {fx,settings,seen,stock}=app;
 const monster=(id,props={})=>({id,t:id%3,x:150,y:210,hp:0,mh:200,fx:1,...props});
 function tick(m,age=16){
  if(m)seen[m.id]={m,seen:now-age};
  app.mCorpseTick();assert.equal(depth,0)
 }
 function choose(n){
  app.choose({dataset:{setk:'finish',setv:String(n)}});ov.hidden=true;
  assert.equal(JSON.parse(prefs).finish,n);
  assert.equal(JSON.parse(prefs).fs,1.2)
 }
 const screen=dt=>{images=0;fx.screen(now+dt);assert.equal(depth,0);return images};
 assert.equal(settings.finish,2);assert.equal(settings.streak,2);tick();
 for(const mode of [0,1]){
  app.choose({dataset:{setk:'critFx',setv:String(mode)}});ov.hidden=true;
  assert.equal(JSON.parse(prefs).critFx,mode);
  assert.equal(settings.streak,2);assert.equal(settings.finish,2);
  assert.match(ov.innerHTML,/กระแทกหนัก/);sounds.length=0
 }
 for(const n of [0,1,2]){
  app.choose({dataset:{setk:'streak',setv:String(n)}});ov.hidden=true;
  assert.equal(JSON.parse(prefs).streak,n);assert.equal(settings.finish,2);
  assert.match(ov.innerHTML,/Kill Streak/);sounds.length=0
 }
 for(const flags of [{wb:1},{mir:1},{pv:1},{dum:1},{t:3},{t:4},{t:5},{gone:1},{wsp:1},{hg:1},{mr:1},{ank:1}]){
  assert.equal(fx.spawn(monster(1,flags)),false)
 }
 const m=monster(3),before=JSON.stringify(m);
 app.mons=[m];tick(m);assert.equal(renders,0);
 app.mons=[];tick();assert.equal(renders,1);
 assert.equal(fx.handled(m),true);assert.equal(stock.length,0);
 assert.equal(app.g,g);assert.equal(app.MON_CUR,null);assert.equal(app.EYEBLUR,0);
 assert.equal(JSON.stringify(m),before);
 const impactArea=[];fx.reserveScreen(impactArea);
 assert.equal(impactArea.length,1);assert.equal(impactArea[0].x,app.W*.8);
 assert.ok(impactArea[0].half>0&&impactArea[0].height>0);
 assert.ok(screen(230));assert.ok(screen(390));assert.ok(screen(560));
 assert.deepEqual(sounds,['rend','splat']);assert.ok(app.shk>0);
 tick(m);assert.equal(renders,1);
 assert.equal(screen(1600),0);
 fx.reserveScreen(impactArea);assert.equal(impactArea.length,1);
 now+=1900;images=0;tick();assert.equal(images,0);
 tick(monster(4));assert.equal(screen(240),0); // cooldown
 now+=1000;tick(monster(5));assert.ok(screen(250));
 app.curMap=2;tick();assert.equal(screen(380),0);
 choose(0);assert.match(ov.innerHTML,/คลั่ง 18\+/);
 app.curMap=1;tick();app.mSpawnCorpse({m:monster(9)});assert.equal(stock.length,1);
 stock.length=0;choose(1);images=0;tick(monster(6));assert.ok(images);assert.equal(screen(400),0);
 choose(2);motion.matches=true;tick(monster(7));assert.equal(screen(330),0);
 motion.matches=false;now+=2000;tick(monster(8,{x:480}));assert.equal(screen(330),0);
 // A remote one-shot has no low-HP frame. Ignore unmatched or stale receipts.
 choose(2);const n=renders;
 tick(monster(10,{hp:200}),140);assert.equal(renders,n);
 fx.confirm(152,213,1);tick(monster(13,{hp:200}),140);assert.equal(renders,n+1);
 tick(monster(16,{hp:200}),140);assert.equal(renders,n+1);
 fx.confirm(152,213,1);now+=500;tick(monster(19,{hp:200}),140);assert.equal(renders,n+1);
 choose(2);app.LOWQ=true;app.shk=0;settings.shk=0;
 const swarm=Array.from({length:24},(_,i)=>monster(30+i));
 assert.equal(swarm.filter(m=>fx.spawn(m)).length,3);
 assert.ok(screen(380));assert.equal(app.shk,0);
 fx.clear();assert.equal(screen(480),0);
 assert.equal(depth,0)
 // Drive the actual attack, status ticks, XP sender and both room listeners.
 // Use a different viewer class so a fallback to the viewer would fail.
 const listeners={},loot=[],audio=[];
 let host=true;
 const noop=()=>{};
 Object.assign(app,{isHost:()=>host,hitBuf:[],dn:[],dpsAdd:noop,room:{on:(event,fn)=>{listeners[event]=fn}},
  gainXP:(...a)=>loot.push(a),qKill:(...a)=>loot.push(a),dropLoot:(...a)=>loot.push(a),
  shinyLoot:noop,ekLoot:noop,curseMul:()=>1,lgOn:()=>false,hexR:()=>false,dancR:()=>false,blHit:noop,
  br1:()=>false,lsCapV:()=>0,M:()=>0,critShT:0,hitStop:noop,spark:noop,setProc:noop,
  RVUL:{},RXV:{},lgCrit:noop,tone:(...a)=>audio.push(a),noise:(...a)=>audio.push(a)});
 const message=(d,attacker)=>({data:{mp:app.curMap,d,attacker}});
 run([block('const U=m=>','\n'),block('function dmgMon(','function hurt('),block('function rxDmg(','function elBroadcast('),
  block("room.on('hit',",'\n'),block("room.on('xp',",'\n'),
  'function xp(m){const xpOut=[],v3=25,gd3=3,pz=4,gl2=5,SK=0;'+
  block('const killer=monsterFinish.ownerOf(m);','});')+';return xpOut}'
 ].join('\n'));
 app.LOWQ=false;app.me.mh=app.me.hp=120;settings.shk=1;
 const cases=[['melee',undefined,'Blade'],['archer','frost','Arrow'],['mage','mage','Fire'],
  ['mage','frost','Ice'],['assn','poison','Shade'],['sup','holy','Light']];
 for(const [cls,ck,style] of cases){
  const victim=monster(198,{hp:100,y:230});app.mons=[victim];app.me.cls=cls;
  const code=fx.encode(victim,ck);
  assert.ok(code>0&&code<=96);assert.equal((code-1)%16,0);
  host=false;app.addHit(victim,99.7,1,ck?1:0,ck);
  assert.equal(victim.hp,100);
  const packet=app.hitBuf.splice(0);
  assert.equal(packet[0][5],code);const damage=cls==='mage'?125:100;assert.equal(packet[0][1],damage);
  host=true;app.me.cls='sup';choose(0);
  listeners.hit(message(packet,'striker'));assert.equal(victim.hp,100-damage);
  app.dmgMon(victim.id,1,1);assert.equal(fx.codeOf(victim),code);
  const data=app.xp(victim);
  assert.deepEqual(Array.from(data[0]),[150,230,25,3,4,5,0,0,0,0,198,code,'striker']);
  choose(2);listeners.xp(message(data));
  assert.deepEqual(loot.splice(0),[[150,230,25],[150,230,0,0],[150,230,3,4,5]]);
  assert.equal(fx.confirmed(monster(201),now),false);
  const replica=monster(198,{hp:100,x:50});
  assert.equal(fx.confirmed(replica,now),true);
  assert.equal(fx.confirmed(replica,now),false);assert.equal(fx.codeOf(replica),code);
  for(const [mode,lite,calm] of [[2,false,false],[1,true,false],[2,false,true]]){
   choose(mode);app.LITEQ=lite;motion.matches=calm;
   const mob=monster(198,{hp:100});fx.record(mob,100,code);
   assert.ok(fx.spawn(mob));assert.equal(sounds.at(-1),'fin'+style);
   fx.sounds['fin'+style]();assert.ok(audio.splice(0).length>=2);
   for(const ms of [0,75,180,235,315,481,664,916,1140,1470]){
    fx.world(now+ms);assert.equal(depth,0)
   }
   assert.equal(screen(340)>0,mode===2&&!calm&&['Blade','Shade','Arrow'].includes(style));
   images=0;fx.world(now+2000);assert.equal(images,0)
  }
 }
 app.LITEQ=false;motion.matches=false;choose(2);
 const dot=monster(42,{hp:50,x:60,y:230}),shield=monster(43,{hp:50,inv:1}),legacy=monster(44,{hp:20});
 app.mons=[dot,shield,legacy];app.me.cls='archer';
 app.addHit(dot,5.25,0);assert.equal(dot.hp,44.75);assert.equal(fx.codeOf(dot),0);
 app.dmgMon(shield.id,90,1);assert.equal(shield.hp,50);assert.equal(fx.codeOf(shield),0);
 host=false;app.me.cls='assn';const poison=fx.encode(dot);assert.equal((poison-1)%16,8);
 app.rxCC(dot,'t',45,4);host=true;app.me.cls='mage';
 listeners.hit(message(app.hitBuf.splice(0),'rogue'));app.rxCC(dot,'n',15,5);
 app.rxHostTick(dot,1.01);assert.equal(dot.hp,-.25);assert.equal(fx.codeOf(dot),poison);assert.equal(fx.ownerOf(dot),'rogue');
 listeners.hit(message([[44,20]]));assert.equal(legacy.hp,0);assert.equal(fx.codeOf(legacy),0);
 const ice=monster(15,{hp:25});app.mons=[ice];app.rxDmg(ice,30,undefined,'frost');
 assert.equal(fx.codeOf(ice),fx.encode(ice,'frost'));
 // Shared rewards, older messages and duplicate notifications must not add kills.
 const chain=app.chain;
 assert.equal(chain.count,0);
 assert.equal(fx.ownerOf(ice),app.uid);
 app.xp(ice);assert.equal(chain.count,1);
 const near=[150,230,25,3,4,5,0,0,0,0,499,11,app.uid];
 listeners.xp(message([near,near]));assert.equal(chain.count,2);
 listeners.xp(message([[...near.slice(0,10),500,1,'other'],near.slice(0,10)]));
 listeners.xp({data:{mp:999,d:[[...near.slice(0,10),501,1,app.uid]]}});
 assert.equal(chain.count,2);
 for(const flags of ['dum','mir','pv','wb','gone','ank','wsp','hg','mr']){
  const prop=monster(501,{hp:3,[flags]:true});
  fx.record(prop,4,1,app.uid);assert.equal(fx.ownerOf(prop),'')
 }
 for(const bad of [-1,97,'4',2.5,{},null]){
  const mob=monster(21,{hp:10});fx.record(mob,10,bad);assert.equal(fx.codeOf(mob),0)
 }
}
console.log('OK: both builds, 6 finishers, host and remote kills, DOT, XP, original mode, crowds, cooldown, reduced motion and settings')
