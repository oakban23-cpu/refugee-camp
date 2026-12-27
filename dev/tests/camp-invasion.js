'use strict';
const assert=require('node:assert/strict'),C=require('../../commander');
const now=1800000000000;
const src=require('../../camp-invasion').source();
const {invasionSetup,invasionTick,invasionStrike}=Function('Commander','Image','muted','dn','hqNow',
 require('node:fs').readFileSync(require.resolve('../../camp-life'),'utf8').split('function havenAtmosphere')[0]+
 src+'return {invasionSetup,invasionTick,invasionStrike}')(C,class{},true,[],()=>now);
const plan=C.havenPlan({});plan[1]=[175,700];plan.push([375,500,0,0],[475,600,4,0]);
assert.equal(C.planError(plan),'');
const s=C.clean({xp:{0:9900,1:9900,2:9900,3:500},guard:{grid:[0,1,2]},
 camp:{levels:[10,3,3,3,3,3,2,3,3,3],plan,work:[{hero:3}],people:{count:8,food:40,mood:85,at:now}}});
const snapshot=JSON.stringify(s);
const field=invasionSetup(s,{b:C.muster(s,now)}),m=field.map;
assert.deepEqual(m.sites,[1,9,8]);
assert.deepEqual(C.siegeSites({...s.camp,plan:null}),[9,8,7]);
assert.ok(!m.open(375,495)&&m.open(475,600));
assert.deepEqual(field.team.filter(a=>a.worker).map(a=>a.i),[3]);
assert.equal(field.team.filter(a=>a.ally).length,4);
assert.ok(field.evac.length);
for(let n=0;n<350;n++)invasionTick(field,.04);
assert.equal(field.alarm,0);
assert.ok(field.evac.every(a=>a.safe));
for(let side=0;side<3;side++){
 const mob={x:471+side*23,y:807+side*10,side},goal=m.door(m.sites[side]);
 for(let n=0;n<260&&Math.hypot(mob.x-goal.x,mob.y-goal.y)>10;n++){
  m.walk(mob,goal,4.4);assert.ok(m.open(mob.x,mob.y))
 }
 assert.ok(Math.hypot(mob.x-goal.x,mob.y-goal.y)<=10,'bridge → site '+m.sites[side]);
 invasionStrike(field,mob);invasionStrike(field,mob);
 assert.equal(field.impact&(1<<side),0);
 invasionStrike(field,mob);invasionStrike(field,mob);
 assert.ok(field.impact&(1<<side));assert.equal(field.hits[side],3)
}
assert.equal(field.flames,2+512+256);
assert.equal(JSON.stringify(s),snapshot);
const order={op:'frontline',id:Array(10).fill(63),seq:0,expected:0,impact:field.impact};
const apply=(args={},random=()=>0)=>C.apply(s,{...order,...args},0,now,random);
for(const impact of [-1,8,2.3,null,'1'])assert.equal(apply({impact}).err,'raid');
const reload=v=>C.clean(JSON.parse(JSON.stringify(v)));
const saved=reload(apply().state),log=saved.guard.logs[0];
assert.ok(C.siege(log).win);
assert.equal(saved.camp.ruins,field.flames);assert.equal(log.hit,field.flames);
assert.equal(saved.camp.work[0].hero,3);
assert.equal(log.relic,18);assert.equal(saved.stock[18],1);
assert.equal(C.apply(saved,order,0,now).err,'stale');
assert.equal(apply({impact:0,relic:23},()=>C.relicChance).state.guard.logs[0].relic,undefined);
const rolls=[.099999,.99999];
assert.equal(apply({impact:0},()=>rolls.shift()).state.stock[23],1);
const repaired=C.apply(saved,{op:'repair',id:log.hit,seq:saved.seq},0,now).state;
assert.equal(repaired.camp.ruins,0);
const worn=reload(C.apply(repaired,{op:'wear',id:0,gear:18,seq:repaired.seq},0,now).state);
assert.equal(worn.kit[0][0],18);assert.equal(worn.stock[18],0);
const loss=C.apply(C.clean({xp:{0:0},guard:{grid:[0]}}),{...order,id:Array(10).fill(0)},0,now,()=>0).state;
assert.ok(loss.camp.ruins&64);assert.equal(loss.guard.logs[0].relic,undefined);
assert.equal(JSON.stringify(s),snapshot);
console.log('PASS custom layout, evacuation, relief crew, breach, repair, relic drops and save integrity');
