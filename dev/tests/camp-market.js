'use strict';
const assert=require('node:assert/strict'),C=require('../../commander');
const now=Date.now(),s=C.clean({camp:{wood:0,stone:0}});
const trade=(op,id,gold,state=s)=>C.apply(state,{seq:state.seq,op,id,qty:999,buy:1,sell:999999},gold,now);
for(const [i,r] of C.market.entries()){
 const buy=trade('buySupply',i,r.buy);
 assert.equal(buy.cost,r.buy);
 assert.equal(buy.state.camp[r.key],s.camp[r.key]+r.qty);
 assert.equal(trade('buySupply',i,r.buy-1).err,'gold');
 const saved=C.clean(JSON.parse(JSON.stringify(buy.state)));
 const sell=trade('sellSupply',i,0,saved);
 assert.equal(sell.bounty.gold,r.sell);assert.ok(r.sell<r.buy);
 assert.equal(sell.state.camp[r.key],s.camp[r.key]);
 assert.equal(trade('sellSupply',i,999999999,saved).err,'goldFull');
 assert.equal(C.apply(saved,{seq:s.seq,op:'buySupply',id:i},r.buy,now).err,'stale');
 saved.camp[r.key]=0;assert.equal(trade('sellSupply',i,0,saved).err,'material');
 saved.camp[r.key]=999999;assert.equal(trade('buySupply',i,r.buy,saved).err,'materialCap')
}
for(const id of [1.5,-1,2,'0',{},null])assert.equal(trade('buySupply',id,1000).err,'invalid');
console.log('PASS trade prices, limits, replay and save');
