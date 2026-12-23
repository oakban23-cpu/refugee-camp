'use strict';
const assert=require('node:assert/strict'),C=require('../../commander');
const slot='test1',base=C.clean(),seen=new Set();
for(let period=100;period<150;period++){
 const k=C.visitor(slot,period),now=period*C.round+10;
 for(const id of [k*2,k*2+1]){
  seen.add(id);
  const order={slot,op:'encounter',period,seq:0,id};
  const result=C.apply(base,order,500,now);
  assert.ok(result.state,result.err);
  const saved=C.clean(JSON.parse(JSON.stringify(result.state)));
  assert.equal(saved.camp.visitRound,period+1);
  assert.equal(saved.camp.wood-base.camp.wood,[5,0,0,-2,4,0][id]);
  assert.equal(saved.camp.stone-base.camp.stone,[0,5,0,0,0,2][id]);
  assert.equal(result.cost,[60,90,0,0,0,0][id]);
  if(id===2)assert.equal(saved.camp.people.count,1);
  if(id===3)assert.equal(saved.camp.people.mood,75);
  assert.equal(C.apply(saved,{...order,seq:saved.seq,id:id^1},500,now).err,'stale');
  assert.equal(C.apply(base,{...order,id:(id+2)%6},500,now).err,'invalid');
  assert.equal(C.apply(base,order,500,now+C.round).err,'stale');
  if(!k)assert.equal(C.apply(base,order,0,now).err,'gold');
  assert.ok(C.apply(saved,{...order,seq:saved.seq,period:period+1,id:C.visitor(slot,period+1)*2},500,now+C.round).state)
 }
}
assert.equal(seen.size,6);
console.log('PASS 6 choices, 50 rounds, price, expiry and save replay');
