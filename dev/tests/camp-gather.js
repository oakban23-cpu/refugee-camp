'use strict';
const C=require('../../commander'),assert=require('node:assert/strict');
const now=Date.now(),unit=C.hour*4;
const s=C.clean({camp:{levels:[8,2,2,2,2,2,1,2,3,3],reserve:6,farmAt:now,wood:10,stone:20,
 people:{wood:2*unit+23,stone:3*unit+27},work:[{qty:2,part:31},{qty:1},{qty:2}]}});
const pay=C.availableGoods(s,now);
assert.deepEqual(pay,{wood:20,stone:12});
const cmd={op:'collectCamp',seq:s.seq},r=C.apply(s,cmd,0,now);
const saved=C.clean(JSON.parse(JSON.stringify(r.state)));
assert.deepEqual([saved.camp.wood,saved.camp.stone],[30,32]);
assert.deepEqual([saved.camp.people.wood,saved.camp.people.stone,saved.camp.work[0].part],[23,27,31]);
assert.equal(C.apply(saved,cmd,0,now).err,'stale');
assert.equal(C.apply(saved,{...cmd,seq:saved.seq},0,now).err,'emptyFarm');
s.camp.wood=999999;
assert.equal(C.apply(s,cmd,0,now).err,'materialCap');
assert.deepEqual(C.availableGoods(s,now),pay);
console.log('PASS combined collection, fractions, save, repeated tap and overflow');
