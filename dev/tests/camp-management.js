'use strict';
const assert=require('node:assert/strict'),path=require('node:path'),vm=require('node:vm');
const C=require('../../commander'),desk=require('../../camp-management').campManagement(C);
const now=1700000000000,H=C.hour;
function state(rate=2,reserve=0){
 return C.clean({camp:{levels:[5,1,0,0,1,0,0,0,rate,0],farmAt:now,reserve,wood:0,stone:0}});
}
for(let rate=1;rate<=5;rate++)for(let store=0;store<=5;store++){
 const s=state(rate);s.camp.levels[9]=store;
 const f=desk.farm(s.camp);
 const before=C.clean(s);C.settle(before,f.fullAt-1);
 assert.ok(before.camp.reserve<f.cap);C.settle(s,f.fullAt);
 assert.equal(s.camp.reserve,f.cap);
 const cmd={op:'harvest',id:0,seq:s.seq};
 const r=C.apply(s,cmd,0,f.fullAt);
 assert.deepEqual([r.state.camp.wood,r.state.camp.stone,r.state.camp.reserve],[2*f.cap,f.cap,0]);
 assert.equal(C.apply(r.state,cmd,0,f.fullAt).err,'stale');
 assert.equal(C.apply(r.state,{...cmd,seq:r.state.seq},0,f.fullAt).err,'emptyFarm');
}
const c=state(2,3).camp;
c.levels[6]=3;c.wood=5;c.stone=2;
const p=desk.plan(c,750,6);
assert.deepEqual([p.wood,p.stone,p.coins,p.need,p.ticks],[19,10,50,7,4]);
assert.match(desk.budget(c,p,String),/ก่อนคลังเต็ม/);
assert.equal(desk.plan(state(0).camp,0,0).level,5);
assert.equal(desk.target(C.clean().camp,null,50),8);
assert.ok(desk.plan(C.clean().camp,10000,1).blocked);
assert.ok(desk.farm({...c,wood:999999}).overflow);
assert.equal(desk.target({...c,levels:[20,...Array(9).fill(5)]},4,1000),undefined);
async function exercise(file){
 const html=require('../../page').pageBytes(path.resolve(__dirname,'../..',file)).toString();
 const part=(a,b)=>{let i=html.indexOf(a),j=html.indexOf(b,i+1);assert.ok(i!==-1&&j>i,a);return html.slice(i,j)};
 new vm.Script(html.split('<script>').at(-1).split('</script>')[0]);
 assert.ok(html.includes('campDesk.home(')&&html.includes('hqTemple(s,now,btn)'));
 let t=now,saved,alert;
 const store=new Map(),nodes={hqOpen:{classList:{toggle(k,v){alert=!!v}}}};
 const ov={hidden:false,dataset:{k:'commander'},scrollTop:0,set innerHTML(v){
  this.html=v;nodes.hq={querySelectorAll:()=>[],insertAdjacentHTML(){}};
  for(let i=0;i<3;i++)nodes['workHero'+i]=v.includes('id="workHero'+i+'"')?{focus(){}}:null;
  nodes.cmTarget=v.includes('id="cmTarget"')?{focus(){}}:null;
  nodes.district=v.includes('id="district"')?{parentElement:{nextElementSibling:{scrollIntoView(){}}}}:null;
 }};
 const me={slot:'c1',cls:'melee',gold:1000,hq:state()};
 const x=vm.createContext({Commander:C,ov,me,GMAX:999999999,localStorage:{getItem:k=>store.get(k),setItem:(k,v)=>store.set(k,v)},
  $:k=>nodes[k],ACC:null,ASES:{},saveMode:'local',run:true,inflight:false,Date:{now:()=>t},performance,
  campControls:()=>'',hqSites:Array(10).fill([1,2]),hqDistrict(){},campVillage(){},hqScene(){},sfx(){},bars(){},
  hqPortrait:()=>'',writeSave:async()=>{saved=structuredClone(me.hq)},setInterval(){},console});
 nodes.campHour={};nodes.campSky={};
 vm.runInContext([part('function cityView(','// Camp life is a visual layer'),part('function hqView(','function menuToggle('),'hqView();'].join('\n'),x);
 const select=id=>nodes.cmTarget.onchange({target:{value:String(id)}});
 const click=(action,id)=>nodes.hq.onclick({target:{closest:()=>({dataset:{action,id}})}});
 assert.match(ov.html,/id="cmTarget"/);assert.match(ov.html,/data-action="harvest" data-id="0" disabled/);
 select(6);assert.match(ov.html,/value="6" selected/);assert.equal(store.size,1);
 me.slot='c2';x.hqView();assert.doesNotMatch(ov.html,/value="6" selected/);
 me.slot='c1';t+=H;x.hqTick();assert.match(ov.html,/2 \/ 8 มัด/);assert.equal(alert,false);
 t+=48*H;x.hqTick();assert.equal(alert,true);assert.match(ov.html,/คลังเต็ม/);
 assert.equal(me.hq.camp.reserve,0,'view must not credit a preview');
 click('harvest',0);click('harvest',0);await new Promise(setImmediate);
 assert.deepEqual([saved.camp.wood,saved.camp.stone,saved.seq,me.gold],[16,8,1,1000]);
 assert.equal(alert,false);assert.match(ov.html,/พร้อมก่อสร้าง/);
 assert.match(ov.html,/เก็บไม้ \+16 · หิน \+8/);
 click('site',6);assert.match(ov.html,/id="district"/);assert.equal(me.hq.camp.levels[6],0);
 click('ask',6);assert.match(ov.html,/ยืนยันใช้ทรัพยากร/);click('build',6);await new Promise(setImmediate);
 assert.deepEqual([saved.camp.levels[6],me.gold,saved.camp.wood,saved.camp.stone],[1,950,10,5]);
 click('tab',0);assert.match(ov.html,/value="6" selected/);
 me.hq.xp[0]=0;Object.assign(me.hq.guard,{pending:2,gold:120,dust:3});x.hqView();
 assert.match(ov.html,/data-action="spoils"/);click('spoils',0);await new Promise(setImmediate);
 assert.deepEqual([saved.guard.pending,saved.dust,me.gold],[0,3,1070]);assert.doesNotMatch(ov.html,/data-action="spoils"/);
 me.hq=C.clean();x.hqView();assert.match(ov.html,/สร้างฟาร์ม/);
 me.hq.camp.levels.fill(5);me.hq.camp.levels[0]=20;me.hq.camp.farmAt=t;x.hqView();assert.match(ov.html,/อาคารทุกหลังถึงระดับสูงสุด/);
 me.hq.xp[3]=0;me.hq.stars[3]=1;me.hq.team=[3];x.hqView();
 click('workPanel',0);assert.match(ov.html,/ทำฟาร์ม/);assert.match(ov.html,/ขุดหิน/);assert.match(ov.html,/ตัดไม้/);
 nodes.workHero0.value='3';nodes.workHero0.onchange();
 assert.match(ov.html,/ออกจากทีมแล้วเริ่มงาน/);
 click('assign',0);await new Promise(setImmediate);
 assert.equal(saved.camp.work[0].hero,3);assert.equal(saved.team.length,0);
 assert.match(ov.html,/เรียกกลับ/);assert.doesNotMatch(ov.html,/data-action="collectWork"/);
 t+=H/3;x.hqTick();assert.match(ov.html,/data-action="collectWork"/);
 click('collectWork',0);await new Promise(setImmediate);
 assert.deepEqual([saved.camp.wood,saved.camp.stone],[26,13]);
 click('recall',0);await new Promise(setImmediate);
 assert.equal(saved.camp.work[0].hero,null);assert.ok(nodes.workHero0);
 assert.match(ov.html,/ดูแลชาวบ้าน/);
 me.hq.camp.people.waiting=3;click('tab',9);
 assert.match(ov.html,/รับ 3 คน/);
 click('admit',3);await new Promise(setImmediate);
 assert.equal(saved.camp.people.count,3);
 click('balance',0);assert.match(ov.html,/บันทึกการแบ่งงาน/);
 assert.deepEqual([...me.hq.camp.people.jobs],[0,0,0]);
 click('workerMinus',1);click('workerPlus',2);click('undoLabor',0);
 click('balance',0);click('labor',0);await new Promise(setImmediate);
 assert.deepEqual(saved.camp.people.jobs,[1,1,1]);
 t+=H;x.hqTick();assert.match(ov.html,/ไม้ 2\/\d+ · หิน 1\//);
 click('villageTake',0);await new Promise(setImmediate);
 assert.deepEqual([saved.camp.wood,saved.camp.stone],[28,14]);
 click('tab',0);assert.match(ov.html,/ประชากร 3 \/ 64 คน/);
 me.hq.camp.ruins=65;click('tab',0);assert.match(ov.html,/ไปซ่อมค่าย/);
 click('tab',6);assert.match(ov.html,/ไม้ 6 · หิน 3/);
 click('fixAsk',65);assert.match(ov.html,/ยืนยันซ่อม/);
 click('fixAsk',0);assert.doesNotMatch(ov.html,/ยืนยันซ่อม/);
 click('fixAsk',65);click('repair',65);await new Promise(setImmediate);
 assert.deepEqual([saved.camp.ruins,saved.camp.wood,saved.camp.stone],[0,22,11]);
 assert.doesNotMatch(ov.html,/ซ่อมทั้งหมด/);
 console.log('PASS camp management',file);
}
(async()=>{for(const file of ['public/index.html','dev/src/index.html'])await exercise(file)})().catch(e=>{console.error(e);process.exitCode=1});
