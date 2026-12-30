// node dev/tests/elios.js — run the composed damage path, including peer hit rows.
const assert=require('node:assert/strict'),vm=require('node:vm');
const {pageBytes}=require('../../page');
for(const file of ['public/index.html','dev/src/index.html']){
 const js=pageBytes(file).toString().split('<script>').at(-1).split('</script>')[0];
 new vm.Script(js);
 for(const anchor of ['const elios=','d=elios.hit(m,d,lv,ck)','elios.tick(dt)','elios.war.tempo()','elios.war.zoom()','elios.war.ground()','elios.war.cinema()','elios.war.chain.start(t,C.melee)','elios.war.chain.apply(swing,t,d,cr)','elios.war.chain.projectile(b)','elios.war.treeAlpha(t,r,t._oa)','elios.back(me.x','elios.strike()','elios.info(add)','elios.card()+skTabH()','elios.reset();curMap=id','elios.reset(true)']){
  assert.equal(js.split(anchor).length,2,anchor)
 }
 assert(js.includes('me.down=8;killStreak.clear();elios.reset()'));
 const block=(a,b)=>js.slice(js.indexOf(a),js.indexOf(b,js.indexOf(a)+1));
 let host=true,arena=false,depth=0,images=0;
 const motion={matches:false},sounds=[],noop=()=>{},gradient=()=>({addColorStop:noop});
 const g={globalAlpha:1,save(){depth++},restore(){assert.ok(--depth>=0)},createLinearGradient:gradient,createRadialGradient:gradient,
  drawImage(im,...values){images++;assert(values.every(Number.isFinite))}};
 for(const op of ['setTransform','quadraticCurveTo','bezierCurveTo','fill','stroke','moveTo','lineTo','fillRect','arc','rotate','translate','scale','closePath','beginPath'])g[op]=(...args)=>assert(args.every(Number.isFinite));
 const rotations=[];
 g.rotate=a=>{assert(Number.isFinite(a));rotations.push(a)};
 g.strokeText=g.fillText=(text,x,y)=>assert(Number.isFinite(x+y));
 const ctx=vm.createContext({g,DPR:1,W:844,H:390,cam:{x:-422,y:-195},others:{},plCount:()=>1,run:true,HeroCamp:{},window:{},Image:class{naturalWidth=1250},matchMedia:()=>motion,
  me:{cls:'archer',x:0,y:0,hp:100,mh:100,lv:99},isArena:()=>arena,pd:()=>100,performance:{now:()=>10000},
  CFGV:{vfx:1,critFx:0},uid:'test',curMap:2,mons:[],hitBuf:[],dn:[],isHost:()=>host,
  sfx:n=>sounds.push(n),shk:0,critShT:0,ZM:{},br1:()=>false,lsCapV:()=>0,M:()=>0,crC:()=>0,crD:()=>2,
  hitStop:noop,spark:noop,setProc:noop,dpsAdd:noop,lgCrit:noop,curseMul:()=>1,lgOn:()=>false,hexR:()=>false,
  dancR:()=>false,blHit:noop,RVUL:{},RXV:{},criticalHit:{active:()=>false,note:noop}});
 vm.runInContext([block('const monsterFinish=','const MCORP='),block('function dmgMon(','function hurt('),'globalThis.power=elios'].join('\n'),ctx);
 const e=ctx.power,m={x:50,y:70,id:1,t:0,hp:10000,mh:10000};ctx.mons=[m];
 const hit=()=>ctx.addHit(m,100,0);
 const info=()=>{let item;e.info((...args)=>item=args);return item};
 for(const bad of [{pv:1},{inv:1},{dum:1},{ally:1},{tgb:1},{hp:0}])assert.equal(e.hit({...m,...bad},50),50);
 arena=true;hit();arena=false;ctx.HeroCamp.visit={raid:{}};hit();ctx.HeroCamp.visit=null;
 e.hit(m,5,3);e.hit(m,10,1,'rx');ctx.window.PRO_ON=1;hit();ctx.window.PRO_ON=0;
 assert.equal(info(),undefined);
 for(const cls of ['archer','assn','mage','melee','sup']){
  ctx.me.cls=cls;e.reset(true);host=true;m.hp=m.mh;
  for(let i=1;i<=5;i++){
   hit();hit();assert.equal(info()[1],i===5?'🪽':'✦'+i);
   e.tick(.56);e.back(110,155)
  }
  assert.equal(m.hp,9000);
  host=cls!=='mage';ctx.hitBuf.length=0;const before=ctx.dn.length;
  hit();assert.equal(ctx.dn.length,before+2);
  if(host)assert.equal(m.hp,8750);
  else {assert.equal(ctx.hitBuf.length,1);assert.equal(ctx.hitBuf[0][1],250)}
  assert.equal(info()[4],10);
  e.tick(.2);e.back(80,80);e.strike();motion.matches=true;e.strike();motion.matches=false;
  e.reset();assert(info()[4]>9);e.tick(9.81);assert.equal(info(),undefined);
  hit();assert.equal(info()[1],'✦1');e.reset();assert(!info());
 }
 assert.equal(depth,0);assert(images>0);assert.equal(sounds.filter(s=>s==='eliosLance').length,5);
 // Drive actual quest credit and the part of cleanChar responsible for historic kills.
 const notices=[];
 Object.assign(ctx,{sysMsg:s=>notices.push(s),isTw:()=>false,cqKill:noop,dqProg:noop,bk:()=>'m45'});
 const cleaner=block('if(st.b&&typeof st.b===','\n').trim();
 assert.ok(cleaner.endsWith('})}'));
 vm.runInContext(block('function qKill(x,y,t,bs){','function qTick(){')+
   'function restore(st){const o={stt:{b:{}}},n=(v,a,b,d)=>Number.isFinite(v)?Math.max(a,Math.min(b,Math.floor(v))):d;'+cleaner.slice(0,-1)+';return o.stt}',ctx);
 const save=()=>ctx.restore(JSON.parse(JSON.stringify(ctx.me.stt)));
 const boss=()=>ctx.qKill(10,10,3,1);
 Object.assign(ctx.me,{qs:[],down:0,stt:{k:0,b:{m27:5,d19:4,m46:700,d35:40,wb:80,pv:50}}});
 ctx.me.stt=save();
 assert.deepEqual(Object.keys(ctx.me.stt.b),['m27','d19']);
 assert.equal(e.total(),9);assert.equal(e.current().wings,2);
 ctx.qKill(900,900,3,1);ctx.qKill(10,10,1,0);ctx.me.down=2;boss();ctx.me.down=0;
 assert.equal(e.total(),9);
 boss();assert.equal(e.current().wings,4);assert.equal(notices.length,1);
 e.tick(.4);e.back(0,0);
 ctx.me.stt=save();assert.equal(e.total(),10);assert.equal(ctx.me.stt.b.m45,1);
 ctx.bk=()=>'d34';
 for(let i=0;i<39;i++)boss();
 assert.equal(e.total(),49);assert.equal(e.current().wings,4);assert.equal(notices.length,1);
 boss();assert.equal(e.current().wings,6);assert.equal(notices.length,2);
 ctx.me.stt=save();assert.equal(ctx.me.stt.b.d34,40);assert.equal(e.total(),50);
 boss();assert.equal(notices.length,2);assert(e.card().includes('ขั้นสูงสุด'));
 for(const [n,wings,bonus] of [[0,2,150],[9,2,150],[10,4,225],[49,4,225],[50,6,350],[100,6,350]]){
  ctx.me.stt={b:{m2:n}};host=true;m.hp=m.mh;
  e.reset(true);assert.equal(e.current().wings,wings);
  for(let i=0;i<5;i++){hit();e.tick(.56)}
  images=0;e.back(0,0);assert.equal(images,wings*2);
  const hp=m.hp;
  hit();assert.equal(hp-m.hp,100+bonus);
  e.tick(.1);e.strike();e.back(0,0);
  motion.matches=true;e.strike();e.back(0,0);motion.matches=false;
  assert.equal(info()[4],9.9);assert.equal(depth,0)
 }
 ctx.me.stt=undefined;e.reset(true);assert.equal(e.current().wings,2);
 // Charge using actual sixth hits, then exercise a full rotation without touching class stats.
 const w=e.war;
 ctx.SKB0=0;ctx.SKF=null;ctx.ov={hidden:true};ctx.lockId=m.id;ctx.AUTO={sel:[1,1,1,1,1,1]};
 ctx.me.mp=8;ctx.me.sk=[2,7,8,1,0,11];ctx.me.hp=50;ctx.me.down=0;
 for(const cls of ['archer','melee','assn','mage','sup']){
  ctx.me.cls=cls;ctx.me.stt={b:{d3:50}};e.reset(true);m.hp=100000;host=true;
  for(let n=0;n<3;n++){
   assert(!w.activate());for(let i=0;i<6;i++){hit();e.tick(.6)}
   e.tick(10)
  }
  ctx.me.stt.b.d3=49;assert(!w.activate());ctx.me.stt.b.d3=50;
  arena=true;assert(!w.activate());arena=false;
  ctx.HeroCamp.visit={raid:{}};assert(!w.activate());ctx.HeroCamp.visit=null;
  ctx.ov.hidden=false;assert(!w.activate());ctx.ov.hidden=true;
  assert(w.activate());assert(w.active());assert(!w.activate());assert.equal(w.factor(),1.25);
  const hp=m.hp;hit();assert.equal(hp-m.hp,130);
  ctx.me.hp=50;
  const friend={id:99,x:49,y:70,pv:1,hp:100};
  ctx.mons=[m,friend];
  for(const k of [0,1,2,3,4,5]){
   const before=m.hp;
   assert(w.cast(k));assert(!w.cast(k));assert(!w.cast((k+1)%6));
   assert.equal(ctx.me.mp,8);
   assert.deepEqual(ctx.me.sk,[2,7,8,1,0,11]);
   if(k===3){assert.equal(ctx.me.hp,70);assert.equal(m.hp,before)}
   else assert(m.hp<before);
   e.tick(.5);e.back(40,50);e.strike();assert(w.body(40,50));assert.equal(depth,0)
  }
  assert.equal(friend.hp,100);ctx.mons=[m];
  assert(!w.cast(2));e.tick(11.99);assert(w.active());e.tick(.01);
  assert(!w.active());assert.equal(w.factor(),1);assert(!w.cast(1));assert(!w.activate());
  assert.deepEqual(ctx.me.sk,[2,7,8,1,0,11])
 }
 const ready=()=>{for(let i=0;i<3;i++)w.gain();assert(w.activate())};
 ready();e.reset();assert(!w.active());assert(!w.activate());
 ready();ctx.me.down=8;e.tick(.1);ctx.me.down=0;assert(!w.active());
 ready();arena=true;e.tick(.1);arena=false;assert(!w.active());
 ready();ctx.me.hp=100;ctx.mons=[];assert(!w.cast(1));assert(!w.cast(3));
 ctx.mons=[m];assert(w.cast(1));e.tick(.8);
 motion.matches=true;e.strike();motion.matches=false;
 const health=m.hp;w.auto();assert(m.hp<health);
 e.reset(true);assert(!w.active());assert(!w.activate());
 // One confirmed basic attack spends one token. Check the real damage call,
 // including the non-host buffer, without a second damage or critical roll.
 const chain=w.chain;
 assert.equal(chain.start(m,true),null);
 for(const melee of [true,false]){
  for(const playerHost of [true,false]){
   ready();e.tick(2.5);ctx.me.face=0;host=playerHost;ctx.hitBuf.length=0;
   const hp=m.hp;ctx.me.cd=.4;
   const miss=chain.start(m,melee);assert(miss);e.tick(.3);assert.equal(chain.step(),0);
   const audio=sounds.length;
   for(let k=1;k<=6;k++){
    const token=chain.start(m,melee);
    if(!melee)assert(chain.projectile({elios:token,x:30,y:2,vx:430,vy:0}));
    chain.apply(token,m,100,0);
    assert.equal(chain.step(),k===6?1:k);
    assert.equal(playerHost?hp-m.hp:ctx.hitBuf.length*130,k*130);
    assert.equal(ctx.hitBuf.length,playerHost?0:k);
    if(!playerHost)assert.equal(ctx.hitBuf.at(-1)[1],130);
    for(let i=0;i<12;i++){
     e.tick(1/30);e.back(0,0);w.body(0,0);e.strike();assert.equal(depth,0)
    }
   }
   assert.deepEqual(sounds.slice(audio).filter(n=>n!=='hit'),['eliosEdge','eliosLift','eliosWheel','eliosPierce','eliosRend','eliosEdge']);
   assert.equal(ctx.me.x,0);assert.equal(ctx.me.y,0);
   e.tick(1.26);assert.equal(chain.step(),0);
   const arrow=chain.start(m,false);
   chain.apply(arrow,m,100,0,1,'archer');chain.apply(arrow,m,100,0,1,'archer');
   assert.equal(chain.step(),1);
   hit();assert.equal(chain.step(),1);
   assert(w.cast(0));assert.equal(chain.step(),1);
   assert.equal(chain.start({...m,pv:1},melee),null);
   assert.equal(chain.start({...m,inv:1},melee),null);
   assert.equal(chain.start({...m,hp:0},melee),null);
   const old=chain.start(m,false);e.reset(true);assert.equal(chain.step(),0);
   ready();e.tick(2.4);chain.apply(old,m,100,0);assert.equal(chain.step(),0);
   assert(w.treeAlpha({x:0,y:0},32,1)<.1);
   assert.equal(w.treeAlpha({x:300,y:0},32,1),1);
   e.reset(true);assert.equal(w.treeAlpha({x:0,y:0},32,.38),.38);
  }
 }
 host=true;motion.matches=true;ready();e.tick(3);
 const quietStart=sounds.length;
 for(let i=0;i<5;i++)chain.apply(chain.start(m,true),m,100,0);
 assert.equal(chain.step(),5);assert(!sounds.slice(quietStart).some(n=>n.startsWith('elios')));
 e.strike();assert.equal(depth,0);assert.equal(chain.pose().dx,0);e.reset(true);motion.matches=false;
 console.log(file,'Divine Combo passed');
 // The zoom is local. Only a solo host may slow the simulation.
 ready();assert.equal(chain.start(m,true),null);e.tick(.29);
 assert(w.tempo()<.5&&w.zoom()>1);
 ctx.others={a:{}};assert.equal(w.tempo(),1);ctx.others={};
 host=false;assert.equal(w.tempo(),1);host=true;
 ctx.plCount=()=>2;assert.equal(w.tempo(),1);ctx.plCount=()=>1;
 w.ground();w.cinema();assert.equal(depth,0);
 e.tick(.85);assert(w.hidden());assert.equal(w.tempo(),1);
 for(let i=0;i<12;i++){
  ctx.me.x+=4;ctx.me.y+=Math.sin(i);e.tick(1/30);
  w.ground();e.back(ctx.me.x,ctx.me.y);w.cinema();assert.equal(depth,0)
 }
 assert(!w.hidden());assert.equal(w.zoom(),1);
 ctx.me.x=800;ctx.me.y=0;e.tick(.04); // teleport should not drag old trails
 const path=[];
 const edge=g.lineTo;g.lineTo=(x,y)=>{edge(x,y);path.push(x)};
 e.back(ctx.me.x,ctx.me.y);assert(path.every(x=>Math.abs(x)<200));g.lineTo=edge;
 e.reset(true);ctx.me.x=0;
 assert.equal(w.tempo(),1);assert.equal(w.zoom(),1);assert(!w.hidden());
 images=0;w.ground();w.cinema();assert.equal(images,0);
 for(const reduced of [true,false]){
  ctx.CFGV.vfx=reduced?1:0;motion.matches=reduced;
  ready();e.tick(.27);assert.equal(w.tempo(),1);assert.equal(w.zoom(),1);
  e.tick(.77);assert(!w.hidden());w.ground();w.cinema();assert.equal(images,0);
  e.reset(true)
 }
 motion.matches=false;ctx.CFGV.vfx=1;
 // Drawing the portrait and field must not tick the pose twice. A dropped
 // frame changes sampling, not the phase of a hovering character.
 function sample(){
  rotations.length=0;images=0;e.back(50,50);assert(w.body(50,50));w.cinema();
  assert.equal(depth,0);assert(images>=18);return rotations.slice()
 }
 function hover(fps){
  ready();ctx.me.face=0;
  for(let i=0;i<fps;i++)e.tick(1/fps);
  const a=sample();assert.deepEqual(sample(),a);
  e.tick(.08);assert.notDeepEqual(sample(),a);
  ctx.me.x-=5;ctx.me.face=Math.PI;ctx.me.atkN=1;e.tick(.066);sample();
  e.tick(.25);sample();e.tick(13.4);sample();e.strike();
  e.tick(.3);assert(!w.active());e.strike();assert.equal(depth,0);
  e.tick(.55);rotations.length=0;e.strike();assert.equal(rotations.length,0);
  e.reset(true);ctx.me.x+=5;ctx.me.face=0;return a
 }
 ctx.me.face=0;
 const a=hover(30),b=hover(60);
 assert.equal(a.length,b.length);assert(a.every((r,i)=>Math.abs(r-b[i])<1e-6));
 motion.matches=true;ready();e.tick(.3);const quiet=sample();
 e.tick(.7);assert.deepEqual(sample(),quiet);motion.matches=false;e.reset(true);
 console.log(file,'Awakening passed');
 console.log(file,'Elios progression and combat passed')
}
