// node dev/tests/team-combos.js — all data stays in process.
const assert=require('node:assert/strict'),vm=require('node:vm');
const C=require('../../commander'),{pageBytes}=require('../../page');
const now=C.week*9;
const reload=s=>C.clean(JSON.parse(JSON.stringify(s)));
function party(team,grid=team){
 return C.clean({xp:Object.fromEntries([...team,...grid].map(i=>[i,0])),team,guard:{grid}})
}
const order=(s,op,id,at=now,random=()=>0)=>C.apply(s,{op,id,seq:s.seq,expected:0,start:C.monday(at)},5000,at,random);
const recipes=[
 [[0,4],'chance',4,'shield',10],[[1,7],'rare',4,'focus',130],
 [[2,6],'chest',8,'all',50],[[3,5],'chance',5,'focus',150],
 [[8,1],'chest',7,'shield',8],[[3,2],'rare',3,'all',45]
];
const names=new Set();
for(const [ids,key,value,battle,amount] of recipes){
 const s=party(ids),active=C.tripCombos(s);
 assert.equal(active.length,1);
 names.add(active[0].name);
 assert.deepEqual(active[0].positions,[0,1]);
 assert.deepEqual(C.tripCombos({...s,team:[...ids].reverse()})[0].positions,[1,0]);
 assert.equal(C.tripCombos(party(ids.slice(1))).length,0);
 const depart=reload(order(s,'depart',5).state),old=reload({...depart,tripSkills:1});
 assert.equal(C.tripCombos(old).length,0);
 const rates=C.forecast(depart,5),base=C.forecast(old,5);
 assert.deepEqual(rates,{...base,[key]:base[key]+value});
 assert.deepEqual(C.forecast(s,5),rates);
 const trial=(state)=>{
  const rolls=[0,.99,.1,.99];
  rolls[{chance:0,rare:1,chest:3}[key]]=(base[key]+.5)/100;
  return order(state,'collect',0,depart.until,()=>rolls.shift())
 };
 const won=trial(depart),prev=trial(old);
 const eligible=r=>key==='chance'?r.win:key==='chest'?r.bonus:C.gear[r.drop].tier===2;
 assert.ok(eligible(won.loot)&&!eligible(prev.loot));
 assert.equal(order(won.state,'collect',0,depart.until).err,'locked');
 const before=C.muster(depart,depart.until-1),after=C.muster(depart,depart.until);
 assert.equal(C.bossCombos(before).length,0);
 assert.equal(C.bossCombos(after).length,1);
 for(const week of [0,C.week,2*C.week,3*C.week]){
  const b={...after,week},oldBattle={...b,bossSkills:1};
  const a=C.siege(b),prior=C.siege(oldBattle);
  const focus=week?C.giantAt(week)[1]:1;
  assert.ok(a.steps.some(w=>w.boss));
  assert.ok(a.score>=prior.score);
  for(const [i,w] of a.steps.entries()){
   if(!w.boss){assert.equal(w.combos,undefined);continue}
   assert.equal(w.combos.length,1);
   if(!prior.steps[i])continue;
   w.strikes.forEach((l,j)=>{
    const prev=prior.steps[i].strikes[j];
    const increase=battle==='all'||battle==='focus'&&j===focus?amount:0;
    assert.equal(l.attack,prev.attack+increase);
    const raw=Math.max(0,l.target-l.attack)*.39;
    assert.equal(l.damage,Math.ceil(battle==='shield'?raw*(100-amount)/100:raw))
   })
  }
 }
}
assert.equal(names.size,6);
assert.equal(C.tripCombos(party([0,12,21,4,10])).length,1);
const all=party([2,6,24,5,0],[21,1,2,3,4,5,6,7,8]);
assert.equal(C.tripCombos(all).length,3);
assert.equal(C.bossCombos(C.muster(all,now)).length,6);
const combined=C.forecast(all,5);
assert.equal(combined.chest,38);
assert.equal(combined.rare,28);
assert.equal(combined.xp,3410);
assert.equal(C.chance(all,0),100);
const weekly=order(all,'weekly',2);
const snapshot=reload(weekly.state);
const recorded=snapshot.contest.last;
assert.equal(C.siege(recorded).score,weekly.challenge.score);
assert.equal(C.bossCombos(recorded).length,6);
assert.equal(C.bossCombos({...recorded,bossSkills:1}).length,0);
const recordedJSON=JSON.stringify(snapshot);
C.siege(recorded);C.siege(recorded);
assert.equal(JSON.stringify(snapshot),recordedJSON);
const away=order(all,'depart',5).state;
away.guard.next=away.until-C.round;
C.settle(away,away.until);
assert.equal(away.guard.logs.length,2);
assert.ok(C.bossCombos(away.guard.logs[1]).length<6);
assert.equal(C.bossCombos(away.guard.logs[0]).length,6);
assert.equal(away.guard.pending,2);
const paid=order(away,'spoils',0,away.until);
assert.equal(order(paid.state,'spoils',0,away.until).err,'empty');
assert.ok(C.tripCombos(paid.state).length===3);

// Exercise real markup for the two exports with a minimal overlay.
for(const file of ['dev/src/index.html','public/index.html']){
 const html=pageBytes(file).toString();
 assert.equal(html.split('function hqComboFx(').length,2);
 const source=html.slice(html.indexOf('function campBossDrills('),html.indexOf('function menuToggle('));
 const ov={},HeroCamp={tab:2},me={hq:party([0],[0,4,2,6]),gold:5000};
 const app={Commander:C,ov,me,HeroCamp,ACC:null,hqNow:()=>now,hqPortrait:()=>'',hqTick(){},hqStage(){},
  $:id=>id==='hq'?{querySelectorAll:()=>[]}:null};
 vm.runInNewContext(source,app);
 app.hqView();
 assert.match(ov.innerHTML,/เข้าทีมแล้วเปิด โล่ศรัทธา/);
 me.hq=order(me.hq,'toggle',4).state;
 for(const tab of [2,3,5,7]){
  HeroCamp.tab=tab;app.hqView();
  assert.match(ov.innerHTML,/เรน \+ โนอา/);
  assert.ok(ov.innerHTML.includes(tab<5?'โอกาสสำเร็จ +4':'ลดความเสียหายทุกช่อง 10%'))
 }
 HeroCamp.tab=5;HeroCamp.draft=[0,4,null,null,null,null,null,null,null];
 app.hqView();assert.match(ov.innerHTML,/คอมโบระลอกบอส · 1\/6/);
 HeroCamp.tab=7;app.hqView();assert.match(ov.innerHTML,/คอมโบระลอกบอส · 2\/6/);
 HeroCamp.tab=3;me.hq={...order(me.hq,'depart',5).state,tripSkills:1};app.hqView();
 assert.ok(!ov.innerHTML.includes('โล่ศรัทธา'))
}
console.log('OK: 6 job pairs, stacked bonuses, SSR, saved odds and rewards, all boss lanes, return timing, team hints and drafts')
