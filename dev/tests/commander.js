const assert=require('node:assert/strict'),fs=require('node:fs');
const C=require('../../commander');
for(const html of ['dev/src/index.html','public/index.html'])
  assert(require('../../page').pageBytes(html).toString().includes(fs.readFileSync('commander.js','utf8')));
assert.equal(C.heroes.length,30);
const seen=new Set();
let s=C.clean(),now=0;
const act=(op,id,gold=50000,period=Math.floor(now/C.round))=>C.apply(s,{op,id,seq:s.seq,period},gold,now);
for(let period=1;period<=2000;period++){
  now=period*C.round;
  const ids=C.offers(period);
  assert.deepEqual(ids,C.offers(period));
  assert.equal(new Set(ids).size,5);
  for(const i of ids){
    seen.add(i);
    if(i in s.xp)continue;
    assert.equal(act('hire',i,50000,period-1).err,'expired');
    if(s.seq)assert.equal(act('hire',i,0).err,'gold');
    const r=act('hire',i);
    assert.equal(r.cost,s.seq?C.heroes[i].price:0);
    s=r.state;
    assert.equal(act('hire',i).err,'duplicate')
  }
}
assert.equal(seen.size,30);
assert.equal(s.team.length,5);
const sub=[...seen].find(i=>!s.team.includes(i));
assert.equal(act('toggle',sub).err,'full');
s=act('toggle',s.team[1]).state;
s=act('toggle',sub).state;
const old=C.stats(s,sub).power;
for(let n=0;n<2;n++){
  s=act('train').state;
  assert.equal(act('claim').err,'locked');
  assert.equal(act('toggle',sub).err,'locked');
  now+=C.duration;
  s=act('claim').state;
  assert.equal(act('claim').err,'locked');
  assert.equal(C.apply(s,{seq:s.seq-1,op:'claim'},0,now).err,'stale')
}
assert.equal(C.level(s,sub),2);
assert(C.stats(s,sub).power>old);
assert.equal(Object.values(s.xp).filter(x=>x===100).length,5);
console.log('30 heroes, 2000 rotations, price, limits, training, levels and replay checks passed')
const legacy={xp:{0:50,2:150},team:[0],seq:12,until:0};
s=C.clean(legacy);
assert.equal(s.trip,null);
assert.equal(s.stars[0],1);
assert.equal(C.apply(s,{op:'collect',seq:12},0,now).err,'locked');
const order=(op,id,gear,roll=()=>0)=>C.apply(s,{op,id,gear,seq:s.seq},5000,now,roll);
for(let i=0;i<6;i++){
  s=order('depart',i).state;
  assert.equal(s.until-now,C.routes[i].min*60000);
  s=C.clean(JSON.parse(JSON.stringify(s)));
  for(const op of ['collect','toggle','claim','train','depart','star','wear','remove'])
    assert.equal(order(op,0,0).err,'locked');
  now=s.until;
  assert.equal(order('claim').err,'locked');
  const res=order('collect');
  s=res.state;
  assert(res.loot.win);
  assert.equal(res.loot.player,Math.floor(res.loot.xp*.2));
  assert.equal(order('collect').err,'locked');
  assert.equal(s.xp[2],150);
  assert.deepEqual(C.clean(s),s);
}
const power=C.stats(s,0).power;
s=order('star',0).state;
assert(C.stats(s,0).power>power);
const inventory=()=>s.stock.reduce((n,x)=>n+x,0)+Object.values(s.kit).flat().filter(k=>k!==null).length;
for(let i=0;i<18;i++){
  s.stock[i]=1;
  const total=inventory();
  s=order('wear',0,i).state;
  assert.equal(order('wear',0,i).err,'gear');
  assert.equal(inventory(),total);
  assert.equal(s.kit[0][i%6],i);
}
for(let i=12;i<18;i++)s=order('remove',0,i).state;
assert(s.kit[0].every(x=>x===null));
s.dust=500;
while(s.stars[0]<6)s=order('star',0).state;
assert.equal(order('star',0).err,'dust');
s=C.clean(legacy);
s=order('depart',5).state;
now=s.until;
const fail=order('collect',null,null,()=>.999);
assert(!fail.loot.win&&fail.loot.dust===1&&!fail.loot.count&&fail.loot.drop===null);
const c={lv:1,xp:80,gold:15,inv:{hp:998}};
C.credit(c,{item:'hp',count:2,player:20,gold:80});
assert.deepEqual(c,{lv:2,xp:10,gold:95,inv:{hp:999}});
console.log('Expeditions, offline return, lockout, failure, stars, all equipment and player level-up OK');
