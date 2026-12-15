const assert=require('node:assert/strict'),fs=require('node:fs');
const C=require('../../commander');
for(const html of ['dev/src/index.html','public/index.html'])
  assert(fs.readFileSync(html,'utf8').includes(fs.readFileSync('commander.js','utf8')));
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
