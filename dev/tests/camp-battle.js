'use strict';
const assert=require('node:assert/strict'),C=require('../../commander');
const now=Date.now(),s=C.clean({xp:{0:9900,1:9900,2:9900,3:9900,4:9900,5:9900},guard:{grid:[0,1,2,3,4,5]}});
const cmd={op:'sortie',id:0,seq:0,expected:0},b=C.muster(s,now),plain=C.siege(b);
for(const id of [NaN,undefined,-1,1.1,1048576,'0',{}])assert.equal(C.apply(s,{...cmd,id},0,now).err,'raid');
assert.equal(C.apply(C.clean(),cmd,0,now).err,'raid');
const mask=Array.from({length:10},(_,i)=>(1+i%3)<<(i*2)).reduce((a,b)=>a|b);
const r=C.apply(s,{...cmd,id:mask},0,now),saved=C.clean(JSON.parse(JSON.stringify(r.state)));
const fight=C.siege(saved.guard.logs[0]);
assert.equal(saved.guard.pending,1);assert.equal(saved.guard.gold,fight.gold);
assert.deepEqual(fight,C.siege({...b,sortie:mask}));
assert.equal(fight.steps.length,10);
for(const [i,w] of fight.steps.entries()){
 assert.equal(w.lane,i%3);
 for(let j=0;j<3;j++)assert.equal(w.strikes[j].attack-plain.steps[i].strikes[j].attack,65+(j===i%3?650:0))
}
assert.equal(C.apply(saved,cmd,0,now).err,'stale');
assert.equal(C.apply(saved,{...cmd,seq:1,expected:saved.guard.next},0,now).err,'raid');
assert.equal(C.apply(saved,{...cmd,seq:1,expected:saved.guard.next},0,saved.guard.next).err,'raid');
const claim=C.apply(saved,{op:'spoils',seq:1},0,now);
assert.equal(claim.bounty.gold,fight.gold);
assert.equal(C.apply(claim.state,{op:'spoils',seq:2},0,now).err,'empty');
assert.deepEqual(C.siege(b),plain);
console.log('PASS 10 waves, inputs, cooldown, replay and single reward');
const front=Array(10).fill(63);
const order={op:'frontline',expected:0,id:front,seq:0};
const win=C.apply(s,order,0,now);
assert.deepEqual(win.state.guard.logs[0].front,front);
const reload=C.clean(JSON.parse(JSON.stringify(win.state)));
assert.equal(C.siege(reload.guard.logs[0]).steps.length,10);
assert.equal(reload.guard.pending,1);
assert.equal(C.apply(reload,order,0,now).err,'stale');
assert.equal(C.apply(reload,{...order,seq:1},0,now).err,'raid');
for(const id of [1,null,[],Array(10),Array(10).fill(64),Array(10).fill(-1),Array(10).fill(0.3)])assert.equal(C.apply(s,{...order,id},0,now).err,'raid');
const poor=C.clean({xp:{0:0},guard:{grid:[0]}});
const loss=C.apply(poor,{...order,id:Array(10).fill(0)},0,now);
assert.ok(loss.state.camp.ruins);
assert.equal(C.siege(loss.state.guard.logs[0]).win,false);
console.log('PASS free battle, breach, reward, malformed orders and replay');
