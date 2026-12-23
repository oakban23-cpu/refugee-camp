'use strict';
const assert=require('node:assert/strict'),C=require('../../commander');
const now=Date.now();
const build=Function('Commander','hqNow',require('../../camp-life').source()+'return havenLife')(C,()=>now);
const s=C.clean({xp:{0:10,1:10,2:10},team:[1],camp:{levels:[10,3,3,3,3,3,2,3,3,3],work:[{hero:2}],people:{count:9,jobs:[2,1,1]}}});
s.until=now+10000;
const plan=C.havenPlan(s.camp);
plan[1]=[225,425];plan.push([375,500,0,0],[600,500,0,1],[425,550,1,0],[575,550,1,0]);
assert.ok(!C.planError(plan));
for(const layout of [null,plan]){
 const {plots,open,route}=C.havenLayout(s.camp.levels,layout);
 const before=JSON.stringify(s),life=build(s,plots,open,route);
 assert.equal(life.people.length,8);
 assert.deepEqual(life.posts.map(a=>a.i),[2,0]);
 assert.equal(life.posts[0].pose,8);assert.equal(life.posts[1].pose,4);
 for(const p of life.people){
  let delivered=false;
  for(let k=0;k<900;k++){
   const a=life.position(p,k/10);
   assert.ok(open(a.x,a.y));
   const [x,y]=plots[a.site];
   if(a.carry&&Math.hypot(a.x-x,a.y-y-27)<14)delivered=true
  }
  assert.ok(delivered,'route to '+p.site)
 }
 assert.equal(before,JSON.stringify(s))
}
s.camp.ruins=(1<<4)|(1<<5)|(1<<8);
const m=C.havenLayout(s.camp.levels),life=build(s,m.plots,m.open,m.route);
assert.equal(life.posts.length,0);
assert.ok(life.people.every(p=>life.active(p.site)));
assert.ok(!life.active(5));
console.log('PASS routes, relocation, assignments, absent heroes, damaged sites and unchanged save')
