'use strict';
const assert=require('node:assert/strict');
const C=require('../../commander');
const build=Function(require('../../camp-nature').source()+'return havenNature')();
const scene=build([[300,350,2,0],[725,550,2,1],[350,650,0,0]]);
assert.deepEqual(scene.lamps,[[309,313],[716,513]]);
// Count visible birds in an isolated scene with no other effects in the viewport.
function count(){
 let n=0;
 const ctx=new Proxy({translate(x,y){assert.ok(Number.isFinite(x+y));if(y>200&&y<500)n++}},
  {get:(o,k)=>o[k]??(()=>{})});
 scene.air(ctx,0,0,(x,y,r)=>r===400);
 return n
}
const near={x:540,y:500},far={x:220,y:700};
assert.equal(count(),3);
for(let i=0;i<90;i++)scene.flock(near,.04,false);
assert.equal(count(),2);
for(let i=0;i<150;i++)scene.flock(far,.04,false);
assert.equal(count(),3);
for(let i=0;i<90;i++)scene.flock(near,.04,true);
assert.equal(count(),3);
const makeLife=Function('Commander','hqNow',require('../../camp-life').source()+'return havenLife')(C,Date.now);
const save=C.clean({camp:{people:{count:1}}}),before=JSON.stringify(save);
const map=C.havenLayout(save.camp.levels);
const life=makeLife(save,map.plots,map.open,map.route);
const start=life.position(life.people[0],0),player={x:start.x+50,y:start.y};
for(let i=0;i<24;i++){
 const a=life.neighbours(i/25,player,.04,false)[0];
 assert.equal(a.moving,false);assert.equal(a.face,1);assert.ok(Number.isFinite(a.arm));
 assert.ok(Math.hypot(a.x-start.x,a.y-start.y)<.01)
}
for(let i=24;i<68;i++)life.neighbours(i/25,player,.04,false);
assert.equal(life.neighbours(2.72,player,.04,false)[0].moving,true);
assert.equal(JSON.stringify(save),before);
console.log('PASS flight, return, reduced motion, moved lanterns, greeting and save isolation')
