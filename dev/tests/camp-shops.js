'use strict';
const assert=require('node:assert/strict'),vm=require('node:vm'),C=require('../../commander'),shops=require('../../camp-shops');
const now=1800000000000;
const base=()=>C.clean({xp:{0:0},team:[0],camp:{wood:100,stone:100,levels:Array(10).fill(3)}});
const save=s=>C.clean(JSON.parse(JSON.stringify(s)));
const send=(s,op,id,t=now,gold=1000)=>C.apply(s,{op,id,seq:s.seq},gold,t);
const ctx={Commander:C,hqMsg:{},me:{gold:1000},HeroCamp:{}};
vm.runInNewContext(shops.source(),ctx);
const btn=(op,label,id,disabled)=>'<button data-action="'+op+'" data-id="'+id+'" '+(disabled?'disabled':'')+'>'+label+'</button>';
const ui=(s,j,t)=>ctx.shopPanel(s,j,btn,t,1000,'');
for(const r of C.recipes){
 const s=base(),result=send(s,'makeCraft',r.id);
 const a=save(result.state),end=now+r.sec*1000;
 assert.equal(result.cost,r.gold);
 assert.deepEqual([a.camp.wood,a.camp.stone],[100-r.wood,100-r.stone]);
 assert.equal(send(a,'makeCraft',r.id).err,'craftBusy');
 assert.equal(send(a,'takeCraft',r.id,end-1).err,'craftWait');
 assert.match(ui(a,r.shop,now),/working/);
 assert.match(ui(a,r.shop,end),/takeCraft/);
 const claim={op:'takeCraft',id:r.id,seq:a.seq};
 const done=save(C.apply(a,claim,1000,end).state);
 assert.equal(C.apply(done,claim,1000,end).err,'stale');
 assert.equal(send(done,'takeCraft',r.id,end).err,'craftWait');
 assert.equal(done.camp.shops.jobs[r.shop],null);
 if(r.gear!==undefined){
  assert.equal(done.stock[r.gear],1);
  assert.equal(send(done,'useCraft',r.id,end).err,'emptyCraft');
  a.stock[r.gear]=999999;
 }else{
  assert.equal(done.camp.shops.items[r.id],1);
  if(r.boost){
   assert.equal(send(done,'useCraft',r.id,end).err,'needTraining');
   const train=send(done,'train',0,end).state;
   const used=send(train,'useCraft',r.id,end).state;
   assert.equal(used.until,train.until-r.boost*1000);
   assert.equal(used.camp.shops.items[r.id],0);
   train.trip=0;assert.equal(send(train,'useCraft',r.id,end).err,'needTraining')
  }else{
   const used=send(done,'useCraft',r.id,end).state;
   assert.equal(C.villageInfo(used.camp).food,r.food);
   assert.equal(used.camp.shops.items[r.id],0);
   done.camp.people.food=C.villageInfo(done.camp).maxFood*4*C.hour;
   assert.equal(send(done,'useCraft',r.id,end).err,'foodFull')
  }
  a.camp.shops.items[r.id]=99;
 }
 assert.equal(send(a,'takeCraft',r.id,end).err,'craftFull');
 assert.equal(a.camp.shops.jobs[r.shop].id,r.id);
 assert.equal(send(s,'makeCraft',r.id,now,0).err,'gold');
 s.camp.ruins=1<<C.workshops[r.shop].site;
 assert.equal(send(s,'makeCraft',r.id).err,'craftFire');
 s.camp.ruins=0;s.camp.wood=0;assert.equal(send(s,'makeCraft',r.id).err,'material')
}
let s=base();
for(const id of [0,4,6,8])s=send(s,'makeCraft',id).state;
s=save(s);assert.equal(s.camp.shops.jobs.filter(Boolean).length,4);
for(const id of [8,4,6,0])s=send(s,'takeCraft',id,now+C.hour*24).state;
assert.deepEqual([s.stock[0],s.stock[4],s.camp.shops.items[4],s.camp.shops.items[6]],[1,1,1,1]);
for(const id of [-1,1.1,'0',null,10])assert.equal(send(s,'makeCraft',id).err,'invalid');
assert.equal(send(C.clean(),'makeCraft',0).err,'craftLevel');
assert.equal(send(C.clean(),'makeCraft',7).err,'craftLevel');
assert.equal(send(C.clean(),'makeCraft',6).cost,10);
assert.equal(C.clean({camp:{shops:{jobs:[{id:6,end:now}]}}}).camp.shops.jobs[0],null);
console.log('PASS 10 recipes, 4 concurrent shops, reload, claim, use, timing, caps, costs, fire, locks and panels');
