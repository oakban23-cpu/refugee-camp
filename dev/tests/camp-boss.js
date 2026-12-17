// Run from repository root: node dev/tests/camp-boss.js
const assert=require('node:assert/strict');
const vm=require('node:vm');
const zlib=require('node:zlib');
const C=require('../../commander');
const serve=require('../../page');
const now=123*C.week;
const grid=[0,1,2,5,6,7,3,4,8];
const state=C.clean({xp:grid.map(()=>0),guard:{grid}});
const command=(s,op,id)=>C.apply(s,{op,id,expected:0,seq:s.seq},0,now);
const fight=command(state,'defend',1);
assert.equal(fight.state.guard.pending,1);
assert.equal(command(fight.state,'defend',1).err,'raid');
const paid=command(fight.state,'spoils');
assert.equal(paid.bounty.gold,C.siege(fight.state.guard.logs[0]).gold);
assert.equal(command(paid.state,'spoils').err,'empty');
assert.equal(C.apply(paid.state,{seq:fight.state.seq,op:'spoils'},0,now).err,'stale');
const offline=structuredClone(paid.state);
C.settle(offline,now+C.round*6);
assert.equal(offline.guard.pending,4);
assert.equal(offline.guard.logs.length,4);
assert.equal(command(command(offline,'spoils').state,'spoils').err,'empty');

async function page(file,encoding){
 let payload,status;
 await serve(file,()=>{})({url:'/',headers:{'accept-encoding':encoding}},
  {writeHead(code){status=code},end(data){payload=data}});
 assert.equal(status,200);
 const html=(encoding==='gzip'?zlib.gunzipSync(payload):payload).toString();
 for(const token of ['function drawCampBoss(','function hqReplay(','/expedition-combat.js?v=2','function campBossDrills('])
  assert.equal(html.split(token).length,2,token);
 const source=html.split('<script>').find(s=>s.includes('function hqReplay(')).split('</script>')[0];
 new vm.Script(source);
 return source.slice(source.indexOf('function campBossDrills('),source.indexOf('function menuToggle('))
}

// Exercise the actual view, click handlers and replay clock without a browser.
// Sprite routines are supplied by the game and stubbed here, not combat math.
function check(src,reduced){
 let clock=0,tick,click,depth=0;
 const noop=()=>{},texts=[];
 const ctx=new Proxy({
  globalAlpha:1,save(){depth++},restore(){assert.ok(--depth>=0)},
  createLinearGradient:()=>({addColorStop:noop}),fillText:s=>texts.push(s)
 },{get:(obj,key)=>obj[key]??noop});
 const arena={isConnected:true,getContext:()=>ctx,parentElement:{parentElement:{addEventListener(k,fn){click=fn}}}};
 const hq={querySelector:()=>({}),querySelectorAll:()=>[]},ov={scrollTop:0};
 const elements={hq,gdName:{},gdCount:{},gdWall:{},gdGate:{},gdWallBar:{},gdGateBar:{},gdHit:{},gdFinish:{scrollIntoView:noop}};
 const $=id=>id==='gdArena'&&ov.innerHTML.includes('id="gdArena"')?arena:elements[id];
 const H={tab:5},me={hq:structuredClone(state),gold:0};
 const app={me,HeroCamp:H,Commander:C,ov,$,document:{createElement:()=>arena},
  hqNow:()=>now,hqTick:noop,hqStage:noop,hqActive:()=>true,hqPortrait:()=>'',hqLook:()=>({gear:{}}),
  rng:()=>()=>.5,groundWash:noop,cpOk:()=>false,cpE:noop,cpShadow:noop,drawChar:noop,drawMonT:noop,
  lkc:noop,campRegalia:noop,CHA:null,DC3:0,CHS:null,CHE:null,g:null,
  performance:{now:()=>clock},matchMedia:()=>({matches:reduced}),
  requestAnimationFrame(fn){tick=fn;return 1},cancelAnimationFrame(){tick=null}};
 vm.runInNewContext(src,app);
 const event=(action,id)=>({target:{closest:()=>({dataset:{action,id}})}});
 const frame=()=>{clock+=175;tick(clock);assert.equal(depth,0);assert.equal(app.g,null)};
 const saved=JSON.stringify(me.hq);
 app.hqView();
 assert.equal(ov.innerHTML.match(/data-action="gTrial"/g).length,3);
 for(const help of [1,2,0]){
  hq.onclick(event('gTrial',help));
  assert.equal(H.film.help,help);
  assert.equal(elements.gdCount.textContent,'ระลอก '+(help?5:1)+' / 10');
  assert.ok(!ov.innerHTML.includes('ทอง · ✦'));
  click(event('gPause'));assert.equal(tick,null);
  click(event('gPause'));click(event('gSpeed'));frame();
  click(event('gJump',9));
  assert.match(elements.gdName.textContent,/เจ้าแห่งลาวา/);
  click(event('gEnd'));
  assert.equal(elements.gdFinish.hidden,false);
  assert.equal(elements.gdWallBar.value,C.siege(H.film).steps.at(-1).wall);
  click(event('gPause'));
  assert.equal(elements.gdCount.textContent,'ระลอก 1 / 10');
  hq.onclick(event('gBack'));assert.equal(H.film,null);
  assert.equal(JSON.stringify(me.hq),saved)
 }
 for(const week of [0,C.week,C.week*2,C.week*3]){
  const b={...C.muster(state,now,2),week};
  const before=JSON.stringify(b);
  H.film=b;H.practice=false;texts.length=0;
  app.hqView();
  const r=C.siege(b),lane=week?C.giantAt(week)[1]:1;
  click(event('gJump',4));
  if(!reduced)assert.ok(elements.gdHit.textContent.includes('ช่อง'+['ซ้าย','กลาง','ขวา'][lane]));
  for(let i=0;i<300&&elements.gdFinish.hidden;i++)frame();
  assert.equal(elements.gdFinish.hidden,false);
  assert.equal(elements.gdGateBar.value,r.steps.at(-1).gate);
  assert.equal(JSON.stringify(b),before);
  assert.ok(texts.includes('ป้องกันได้')||texts.some(s=>s.startsWith('-')));
  assert.equal(JSON.stringify(me.hq),saved)
 }
}
(async()=>{
 const src=await page('public/index.html','gzip');
 check(src,false);check(src,true);
 check(await page('dev/src/index.html',''),false);
 console.log('OK: both pages, regular and weekly bosses, drills, controls, reduced motion, save isolation and single payout')
})().catch(err=>{console.error(err);process.exitCode=1});
