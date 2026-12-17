// node dev/tests/monster-finish.js
// Exercise both HTML builds without browser dependencies or a player save.
const assert=require('node:assert/strict'),vm=require('node:vm');
const {pageBytes}=require('../../page');

for(const file of ['public/index.html','dev/src/index.html']){
 const src=pageBytes(file).toString().split('<script>').at(-1).split('</script>')[0];
 new vm.Script(src);
 for(const marker of ['const monsterFinish=','monsterFinish.screen(performance.now())',
  'monsterFinish.world(now)','monsterFinish.spawn(L.m)','monsterFinish.handled(m)',
  'monsterFinish.confirm(x,y,tt)','monsterFinish.clear();MLMAP=-1','splat:monsterFinish.splat']){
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
   createRadialGradient:()=>({addColorStop(){}}),getTransform:()=>({a:1,b:0,c:0,d:1,e:0,f:0}),
   drawImage(){images++}};
  for(const op of ['setTransform','beginPath','closePath','moveTo','lineTo','clip','ellipse',
   'fill','translate','rotate','scale','quadraticCurveTo'])c[op]=(...xs)=>assert.ok(xs.every(Number.isFinite),op);
  return {getContext:()=>c}
 }
 const g=canvas().getContext();
 const app=vm.createContext({g,ov,performance:{now:()=>now},document:{createElement:canvas,hidden:false},
  localStorage:{getItem:()=>prefs,setItem:(_,v)=>{prefs=v}},matchMedia:()=>motion,curMap:1,
  me:{cls:'melee',x:120,y:230,down:-.016},cam:{x:0,y:0},ZM:{z:1},W:360,H:500,
  mons:[],MT:[{r:11},{r:9},{r:15}],MPC:{base:[0,0,1]},MON_CUR:null,EYEBLUR:0,shk:0,
  LOWQ:false,LITEQ:false,bTheme:()=>1,shOf:()=>0,szOf:()=>1,inView:()=>true,sfx:n=>sounds.push(n),
  drawMon(){renders++;app.fx.eye(1,2)},hdr:()=>'',CFGFS:[[1,'100%']],GQ:'high',muted:false,musOn:true});
 const run=s=>vm.runInContext(s,app);
 const code=[
  block('const CFGV=','const CFGA='),block('function cfgUI(msg)','{const st=document.createElement'),
  'function choose(b){'+block('if(b.dataset.setk)','if(b.dataset.sett)')+'}',
  block('function rng(a)','\n'),block('function mpcRender(','function mpcVar('),
  block('const monsterFinish=','function mCorpseDraw('),block('function mCorpseTick()','setTimeout('),
  'Object.assign(globalThis,{fx:monsterFinish,settings:CFGV,seen:MLAST,stock:MCORP})'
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
 assert.equal(settings.finish,2);tick();
 for(const flags of [{wb:1},{mir:1},{pv:1},{dum:1},{t:3},{t:4},{t:5},{gone:1},{wsp:1},{hg:1},{mr:1},{ank:1}]){
  assert.equal(fx.spawn(monster(1,flags)),false)
 }
 const m=monster(3),before=JSON.stringify(m);
 app.mons=[m];tick(m);assert.equal(renders,0);
 app.mons=[];tick();assert.equal(renders,1);
 assert.equal(fx.handled(m),true);assert.equal(stock.length,0);
 assert.equal(app.g,g);assert.equal(app.MON_CUR,null);assert.equal(app.EYEBLUR,0);
 assert.equal(JSON.stringify(m),before);
 assert.ok(screen(230));assert.ok(screen(390));assert.ok(screen(560));
 assert.deepEqual(sounds,['rend','splat']);assert.ok(app.shk>0);
 tick(m);assert.equal(renders,1);
 assert.equal(screen(1600),0);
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
}
console.log('OK: both game builds, original mode, sprite separation, screen hits, cooldown, camera changes, remote and large kills, reduced motion and settings')
