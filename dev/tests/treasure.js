// node dev/tests/treasure.js
const assert=require('node:assert/strict'),vm=require('node:vm');
const C=require('../../commander'),{pageBytes}=require('../../page');
const midnight=9*C.week+17*C.hour,now=midnight-1;
const reload=s=>C.clean(JSON.parse(JSON.stringify(s)));
const base=C.clean({xp:{0:100,2:10,4:60,24:0},team:[0,4,24],guard:{grid:[0,4,24]}});
const view=s=>C.temple(s,now);
function order(s,op,id=0,rolls=[],when=now,gold=1000){
 return C.apply(s,{op,id,seq:s.seq},gold,when,()=>rolls.shift()??.99)
}
function takeTurn(s,op,id,rolls,when){
 const r=order(s,op,id,rolls,when);
 assert.ok(!r.err,op+' '+r.err);
 assert.equal(r.state.seq,s.seq+1);
 assert.deepEqual(reload(r.state),r.state);
 return reload(r.state)
}
const start=(s=base,seed=0)=>takeTurn(s,'vaultEnter',0,[seed]);
function door(s,risk,...rolls){
 const d=view(s).doors.find(d=>!!d.base===risk);
 return takeTurn(s,'vaultDoor',d.id,rolls)
}
assert.equal(view(base).remaining,3);
assert.equal(order(C.clean(), 'vaultEnter').err,'vaultBusy');
for(const op of ['train','depart'])assert.equal(order(takeTurn(base,op,0),'vaultEnter').err,'vaultBusy');
const entered=start();
for(const op of ['train','depart','toggle','star','wear','remove','vaultEnter']){
 assert.equal(order(entered,op).err,'vaultBusy')
}
assert.equal(order(entered,'vaultTake').err,'stale');
assert.equal(order(entered,'vaultDoor',2).err,'stale');
assert.equal(C.away(entered,0,now),false);
assert.deepEqual(view(entered).odds,C.forecast(base,5));
assert.equal(view(entered).doors[1].chance,Math.min(95,69+Math.floor(view(entered).odds.chance*.4)));
assert.equal(view(start(base,1/65536)).doors[0].name,view(entered).doors[1].name);
const first=door(entered,true,0,0);
assert.equal(view(first).tally.dust,3);
assert.equal(first.dust,0);assert.deepEqual(first.xp,base.xp);
assert.equal(order(first,'vaultDoor',1).err,'stale');
assert.equal(order(first,'vaultTake',2).err,'stale');
const paid=order(first,'vaultTake',1);
assert.deepEqual(paid.bounty,{gold:45,dust:3});
assert.equal(paid.state.dust,3);
assert.equal(paid.state.xp[0],133);
assert.equal(paid.state.xp[2],10);
assert.equal(paid.state.vault.run,null);
assert.equal(C.apply(paid.state,{seq:first.seq,op:'vaultTake',id:1},1000,now).err,'stale');
assert.equal(order(reload(paid.state),'vaultTake',1).err,'stale');
assert.deepEqual(view(reload(paid.state)).last,view(first).tally);
assert.ok(order(paid.state,'train').state);
const miss=door(first,true);
const lost=door(miss,true);
assert.equal(view(lost).tally.hp,0);
assert.equal(view(lost).doors.length,0);
assert.deepEqual(order(lost,'vaultTake',3).bounty,{gold:22,dust:1});
assert.equal(view(lost).tally.xp,99);
const healed=door(miss,false);
assert.equal(view(healed).tally.hp,2);
assert.equal(view(healed).tally.log[2].heal,1);
const boss=door(healed,false);
assert.deepEqual(view(boss).doors.map(d=>d.id),[8]);
const failure=door(boss,true);
assert.equal(view(failure).tally.gold,view(boss).tally.gold);
assert.equal(view(failure).tally.drop,null);
assert.equal(view(failure).tally.done,true);
assert.equal(order(failure,'vaultDoor',8).err,'stale');
assert.equal(view(door(boss,true,0,.99,.99,0)).tally.drop,6);
const win=door(boss,true,0,.99,0,.99);
const tally=view(win).tally;
assert.equal(tally.drop,17);
assert.equal(win.stock[17],0);
assert.equal(tally.xp,363);
const prize=takeTurn(win,'vaultTake',5);
assert.equal(prize.stock[17],1);assert.equal(prize.dust,tally.dust);
assert.equal(prize.xp[24],363);assert.equal(view(prize).last.win,true);
const full=reload({...win,dust:999998,stock:{17:999999}});
assert.equal(order(full,'vaultTake',5).err,'cap');
const part=order(full,'vaultPartial',5,[],now,999999996);
assert.deepEqual(part.bounty,{gold:3,dust:1});
assert.equal(part.state.dust,999999);
assert.equal(part.state.stock[17],999999);
assert.equal(view(reload(part.state)).last.drop,null);
assert.equal(view(reload(part.state)).last.gold,3);
assert.equal(part.state.vault.run,null);
assert.equal(order(part.state,'vaultPartial',5).err,'stale');
const third=start(takeTurn(door(start(paid.state),false),'vaultTake',1));
assert.equal(view(third).remaining,0);
const ongoing=door(third,false);
assert.equal(C.temple(ongoing,midnight).remaining,3);
assert.deepEqual(C.temple(ongoing,midnight).tally,view(ongoing).tally);
assert.equal(order(ongoing,'vaultEnter',0,[],midnight).err,'vaultBusy');
assert.equal(order(takeTurn(ongoing,'vaultTake',1),'vaultEnter').err,'vaultLimit');
const next=takeTurn(takeTurn(ongoing,'vaultTake',1,[],midnight),'vaultEnter',0,[],midnight);
assert.equal(C.temple(next,midnight).remaining,2);
assert.equal(view(next).remaining,2);
for(const run of [{path:[3,3,1]},{path:[0,0,0,0,0]},{path:[5]},{path:[1,1,1,1,1],drop:0},{seed:-1},{drop:6}]){
 const vault={...entered.vault,run:{...entered.vault.run,...run}};
 assert.equal(reload({...entered,vault}).vault.run,null)
}
const fake=reload({...first,vault:{...first.vault,run:{...first.vault.run,gold:1e9,paid:{gold:1e6}}}});
assert.deepEqual(fake,first);
const idle=reload(first);idle.guard.next=now-C.round;
const returned=takeTurn(idle,'vaultTake',1);
assert.equal(returned.guard.pending,2);
assert.equal(returned.guard.logs.length,2);
assert.equal(returned.dust,3);

// All four outcomes per room, including both door positions and early exits.
let checks=0;
function explore(s){
 const a=view(s).tally;
 if(a.depth){
  const r=order(s,'vaultTake',a.depth);
  assert.equal(r.bounty.gold,a.gold);assert.equal(r.state.dust,a.dust);
  assert.deepEqual(view(reload(r.state)).last,a);
  checks++
 }
 if(a.done)return;
 for(const d of view(s).doors){
  for(const rolls of d.base?[[.99],[0,.99,.99,0],[0,0,0,0]]:[[]]){
   const step=takeTurn(s,'vaultDoor',d.id,rolls);
   assert.equal(view(step).tally.log.at(-1).side,d.id%2);
   explore(step)
  }
 }
}
explore(entered);explore(start(base,.99999));

for(const file of ['dev/src/index.html','public/index.html']){
 const html=pageBytes(file).toString();
 assert.equal(html.split('function hqTempleScene(').length,2);
 assert.ok(html.includes("op==='collect'||op.startsWith('vault')"));
 new vm.Script(html.split('<script>').at(-1).split('</script>')[0]);
 const src=html.slice(html.indexOf('function campBossDrills('),html.indexOf('function menuToggle('));
 const ov={},HeroCamp={tab:8},me={hq:base,gold:1000},panel={querySelectorAll:()=>[]};
 let command;
 const app={Commander:C,ov,me,HeroCamp,ACC:null,hqNow:()=>now,hqPortrait:()=>'',hqTick(){},hqStage(){},
  hqOrder:(...args)=>{command=args},$:id=>id==='hq'?panel:null};
 vm.runInNewContext(src,app);
 const click=(action,id)=>panel.onclick({target:{closest:()=>({dataset:{action,id}})}});
 const show=(hq,tab=8)=>{me.hq=hq;HeroCamp.tab=tab;app.hqView();return ov.innerHTML};
 assert.match(show(C.clean()),/จ้างฮีโร่คนแรก/);
 assert.match(show(base),/เข้าวิหาร · ใช้ 1 รอบ/);
 click('vaultEnter',0);assert.deepEqual(command,['vaultEnter',0]);
 assert.equal(show(entered).split('data-action="vaultDoor"').length,3);
 assert.ok(!ov.innerHTML.includes('data-action="vaultTake"'));
 assert.match(show(first,3),/สำรวจวิหารต่อ/);
 assert.match(show(first),/หยุดสำรวจและกลับค่าย/);
 click('ask',99);assert.match(ov.innerHTML,/data-action="vaultTake"/);
 click('cancel','');assert.ok(!ov.innerHTML.includes('data-action="vaultTake"'));
 assert.match(show(boss),/สู้บอส · ราชันขุมดาว/);
 assert.match(show(win),/พิชิตวิหารขุมดาว/);
 assert.match(show(full),/ตรวจพื้นที่คลัง/);
 click('ask',99);assert.match(ov.innerHTML,/รับเท่าที่เก็บได้/);
 click('vaultPartial','5');assert.deepEqual(command,['vaultPartial',5]);
 assert.match(show(prize),/รับแล้ว · 5\/5 ห้อง/);
 assert.match(show(third),/สำรวจต่อ/)
}
console.log('OK: '+checks+' treasure paths and exits, Bangkok midnight, saves, partial payout, guard and both HQ exports')
