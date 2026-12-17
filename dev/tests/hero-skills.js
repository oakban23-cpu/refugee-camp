// node dev/tests/hero-skills.js — no network or player saves.
const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const C=require('../../commander'),{pageBytes}=require('../../page');
const ids=[21,22,23,24],now=C.week*8;
const team=(rank=1)=>C.clean({
 xp:{6:0,21:0,22:0,23:0,24:0},team:ids,stars:Object.fromEntries(ids.map(i=>[i,rank])),
 guard:{grid:[null,21,null,22,null,23,null,24,null]}
});
const order=(s,op,id,at=now,random=()=>0)=>C.apply(s,{op,id,seq:s.seq,expected:0,start:C.monday(at)},5000,at,random);
const reload=s=>C.clean(JSON.parse(JSON.stringify(s)));
assert.deepEqual(C.heroes.flatMap((h,i)=>C.signature(i,1)?[i]:[]),ids);
for(const i of ids){
 assert.equal(C.ranks[C.heroes[i].r],'SSR');
 for(let j=1;j<=5;j++){
  const a=C.signature(i,j),b=C.signature(i,j+1);
  assert.ok(a.trip<b.trip&&a.battle<b.battle)
 }
}
const s=team(),old=order(s,'depart',5).state;
delete old.tripSkills;
assert.equal(C.forecast(old,5).xp,3100);
assert.equal(C.tripSkills(reload(old)).length,0);
const trip=order(s,'depart',5).state;
assert.deepEqual(C.forecast(trip,5),{chance:C.chance(old,5)+3,chest:20,rare:28,xp:3410,xpBonus:10});
assert.deepEqual(reload(trip),trip);
assert.equal(order(trip,'star',24).err,'locked');
assert.equal(order(trip,'toggle',22).err,'locked');
assert.equal(C.chance(team(6),0),100);
assert.equal(C.forecast({...team(6),team:[...ids,6]},5).chest,50);
const collect=(state,rolls)=>order(state,'collect',0,state.until,()=>rolls.shift());
const won=collect(reload(trip),[.60,.27,.1,.19]);
assert.ok(won.loot.win&&won.loot.bonus&&C.gear[won.loot.drop].tier===2);
assert.equal(won.loot.player,682);
for(const id of ids)assert.equal(won.state.xp[id],3410);
assert.equal(won.state.xp[6],0);
assert.deepEqual(reload(won.state),won.state);
assert.equal(order(won.state,'collect',0,trip.until).err,'locked');
const fail=collect(old,[.60,.27,.1,.19]).loot;
assert.ok(!fail.win&&!fail.bonus&&fail.drop===null);
assert.equal(fail.xp,775);
const normal=collect(old,[.1,.27,.1,.19]).loot;
assert.equal(C.gear[normal.drop].tier,1);
assert.ok(!normal.bonus&&normal.xp===3100);
const failedNew=collect(trip,[.99,0,0,0]).loot;
assert.deepEqual(failedNew,fail);
for(let id=0;id<C.routes.length;id++){
 const start=team(6),out=order(start,'depart',id).state;
 assert.deepEqual(C.forecast(start,id),C.forecast(reload(out),id));
 const rates=C.forecast(out,id);
 const lo=collect(out,[0,(rates.rare-.01)/100,0,.29]);
 assert.equal(lo.loot.xp,rates.xp);
 assert.ok(C.gear[lo.loot.drop].tier===2&&lo.loot.bonus);
 assert.equal(reload(lo.state).last.xp,lo.loot.xp)
}
const b=C.muster(s,now),legacy=structuredClone(b);
delete legacy.bossSkills;
const a=C.siege(b),base=C.siege(legacy);
assert.equal(a.steps.length,10);
for(const [index,w] of a.steps.entries()){
 const previous=base.steps[index];
 if(!w.boss){assert.deepEqual(w.strikes,previous.strikes);continue}
 assert.deepEqual(w.strikes.map((l,i)=>l.attack-previous.strikes[i].attack),[50,50,170]);
 const mid=w.strikes[1];
 assert.equal(mid.damage,Math.ceil(Math.max(0,mid.target-mid.attack)*.39*.8));
 assert.equal(w.skills.length,4);
 assert.ok(w.wall<=a.wallMax)
}
assert.equal(a.steps.at(-1).extra,40);
const withdrawn={...s,team:[22,24],until:now+1};
assert.deepEqual(C.bossSkills(C.muster(withdrawn,now)).map(v=>v.i),[21,23]);
assert.equal(C.bossSkills(C.muster(withdrawn,now+1)).length,4);
const archive=reload({...s,guard:{...s.guard,logs:[legacy,b]}});
archive.stars[21]=6;
assert.deepEqual(C.siege(archive.guard.logs[0]),base);
assert.deepEqual(C.siege(archive.guard.logs[1]),a);
const weekly=order(s,'weekly',2);
const report=C.siege(reload(weekly.state).contest.last);
assert.equal(report.score,weekly.challenge.score);
assert.ok(report.steps.every(w=>w.skills.length===4));
assert.ok(report.steps.every(w=>w.gate||w.extra===0));
const away=order(s,'defend',2).state;
C.settle(away,now+5*C.round);
assert.ok(away.guard.logs.every(f=>C.bossSkills(f).length===4));
assert.equal(away.guard.pending,4);

// Compare old SSR replays and ongoing expeditions with the pre-upgrade export.
const original=fs.readFileSync('public/index.html','utf8');
const begin=original.indexOf('const Commander = ('),end=original.indexOf('const HeroCamp=',begin);
const oldRules=vm.runInNewContext(original.slice(begin,end)+'\nCommander');
const plain=v=>JSON.parse(JSON.stringify(v));
assert.deepEqual(plain(oldRules.siege(legacy)),base);
assert.deepEqual(plain(oldRules.apply(old,{op:'collect',seq:old.seq},5000,old.until,()=>0).loot),collect(old,[0,0,0,0]).loot);
for(const path of ['dev/src/index.html','public/index.html']){
 const html=pageBytes(path).toString();
 assert.equal(html.split('const Commander = (').length,2);
 const source=html.slice(html.indexOf('function campBossDrills('),html.indexOf('function menuToggle('));
 const ov={},HeroCamp={tab:1},me={hq:s,gold:5000};
 const app={Commander:C,ov,me,HeroCamp,hqNow:()=>now,hqPortrait:()=>'',hqTick(){},hqStage(){},
  $:id=>id==='hq'?{querySelectorAll:()=>[]}:null};
 vm.runInNewContext(source,app);
 for(const tab of [1,2,3,4,5]){
  HeroCamp.tab=tab;HeroCamp.hero=24;
  app.hqView();
  assert.ok(ov.innerHTML.includes('ฝนดาวตก'),path+' tab '+tab);
  if(tab!==4)assert.ok(ov.innerHTML.includes('ปีกพิทักษ์'));
  if(tab===3)assert.match(ov.innerHTML,/3,410 EXP.*อุปกรณ์ดารา 28%/s);
  if(tab===4)assert.match(ov.innerHTML,/ดาวถัดไป ★2.*12%/s)
 }
 HeroCamp.tab=3;me.hq=old;app.hqView();
 assert.ok(!ov.innerHTML.includes('ฝนดาวตก'));
}
console.log('OK: four SSR skills, six stars/routes, odds, saves, older replays, payouts, weekly and offline defense, five HQ tabs')
