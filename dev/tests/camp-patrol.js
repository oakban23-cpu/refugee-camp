'use strict';
const assert=require('node:assert/strict'),C=require('../../commander');
const now=1800000000000,end=now+C.patrolDuration;
const seed=()=>C.clean({xp:{0:0,1:20,2:0},team:[0,1],guard:{grid:[0,2]},camp:{wood:2,stone:3}});
const send=(s,op,id=0,t=now)=>C.apply(s,{op,id,seq:s.seq},2000,t);
const reload=s=>C.clean(JSON.parse(JSON.stringify(s)));
const s=seed();
assert.equal(send(C.clean(),'patrolStart').err,'locked');
for(const op of ['train','depart']){
 assert.equal(send(send(s,op).state,'patrolStart').err,'locked')
}
const run=reload(send(s,'patrolStart').state);
assert.equal(run.patrol,now);
for(const op of ['patrolStart','train','toggle','assign','depart','vaultEnter','wear','remove','star']){
 assert.equal(send(run,op).err,'patrolBusy',op)
}
assert.equal(C.apply(run,{seq:s.seq,op:'patrolStart'},0,now).err,'stale');
assert.ok(!C.away(run,0,now-1)&&C.away(run,0,now)&&!C.away(run,2,now)&&!C.away(run,0,end));
for(const [t,phase,wins] of [[0,'out',0],[6000,'fight',0],[58000,'drop',1],[62000,'fight',1],[114000,'drop',2],[118000,'fight',2],[170000,'drop',3],[174000,'back',3],[180000,'home',3]]){
 const p=C.patrolPhase(now,now+t);assert.equal(p.phase,phase);assert.equal(p.wins,wins)
}
const check=reload(run);C.settle(check,end-1);assert.equal(check.xp[0],0);
C.settle(check,end);
assert.equal(check.patrol,undefined);assert.deepEqual([check.camp.wood,check.camp.stone,check.dust,check.xp[0],check.xp[1],check.xp[2]],[8,6,1,18,38,0]);
const offline=reload(run);C.settle(offline,now+3*C.hour);
assert.deepEqual(offline.patrolLog,check.patrolLog);
C.settle(offline,now+4*C.hour);assert.equal(offline.xp[0],18);
const again=send(offline,'patrolStart',0,now+4*C.hour).state;
C.settle(again,now+5*C.hour);assert.equal(again.xp[0],36);
const overlap=reload(run);overlap.guard.next=now+30000;C.settle(overlap,end);
assert.equal(overlap.guard.logs[0].units[0],null);assert.equal(overlap.guard.logs[0].units[1].i,2);
const later=reload(run);later.guard.next=end;C.settle(later,end);assert.equal(later.guard.logs[0].units[0].i,0);
const full=reload(run);full.camp.wood=999998;full.dust=999999;full.xp[0]=9899;C.settle(full,end);
assert.deepEqual([full.camp.wood,full.patrolLog.wood,full.patrolLog.dust,full.xp[0]],[999999,1,0,9900]);
assert.equal(C.clean({patrol:now}).patrol,undefined);
console.log('PASS patrol phases, guard overlap, roster locks, offline return, replay safety, expiry and caps');
