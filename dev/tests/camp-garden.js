'use strict';
const C=require('../../commander'),assert=require('node:assert/strict');
const now=Date.now(),s=C.clean({camp:{levels:[10,3,2,1,3,2,1,3,3,3]}}),other=C.clean(),base=C.havenPlan(s.camp);
const apply=(id,seq=0,state=s)=>C.apply(state,{op:'landscape',seq,id},500,now);
const p=C.havenPlan(s.camp);p[1]=[225,425];
p.push([375,500,0,0],[600,500,0,1],[425,550,1,0],[575,550,1,0],[375,425,2,0],[625,425,2,1],[600,375,3,0],[475,575,4,0],[475,600,4,0],[475,625,4,0]);
assert.equal(C.planError(p),'');
const res=apply(p);assert.equal(res.cost,0);
assert.deepEqual(res.state.camp.levels,s.camp.levels);
assert.deepEqual(C.clean(JSON.parse(JSON.stringify(res.state))).camp.plan,p);
assert.deepEqual(C.havenPlan(other.camp),base);
assert.equal(apply(p,0,res.state).err,'stale');
for(const [item,err] of [[[500,450,2,0],'terrain'],[[375,500,3,1],'overlap'],[[500,525,4,1],'terrain'],[[425,825,3,0],'siteInvalid'],[[425,625,92,0],'siteInvalid']])assert.equal(apply([...p,item]).err,err);
assert.equal(apply(p.map((a,i)=>i===6?[400,650]:a)).err,'gateFixed');
assert.equal(apply(Array(171).fill([1,1])).err,'space');
const map=C.havenLayout(s.camp.levels,p);
assert(!map.open(375,495));assert(map.open(475,600));assert(!map.open(225,410));
for(const [x,y] of [...map.plots.map(([x,y])=>[x,y+25]),[494,935]]){
 const [a,b]=map.route(494,524,x,y).at(-1);
 assert.ok(Math.hypot(x-a,y-b)<20)
}
assert.equal(C.planError([...base,[450,750,0,0],[500,750,0,0],[550,750,0,0]]),'overlap');
console.log('PASS garden persistence, independent saves, collisions, reachable buildings, bridge, input validation, stale orders');
