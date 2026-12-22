'use strict';
const assert=require('node:assert/strict'),vm=require('node:vm'),path=require('node:path');
const {loadImage,createCanvas}=require('@napi-rs/canvas'),C=require('../../commander'),{cityView}=require('../../camp-evolution');
const root=path.resolve(__dirname,'../..'),view=cityView(C),now=1700000000000;
let s=C.clean({camp:{levels:Array(10).fill(5),reserve:38,wood:60000,stone:40000,farmAt:now}});
const build=(id,level,gold)=>C.apply(s,{op:'build',id,level,seq:s.seq},gold,now);
assert.equal(C.capacity(s.camp),38);
for(let lv=5;lv<20;lv++){
 const bill=C.price(s.camp,0);
 assert.equal(build(0,lv,bill.gold-1).err,'gold');
 assert.equal(build(0,lv-1,bill.gold).err,'hall');
 const before=s.camp.wood,r=build(0,lv,bill.gold);
 assert.equal(r.cost,bill.gold);
 s=C.clean(JSON.parse(JSON.stringify(r.state)));
 assert.equal(s.camp.wood,before-bill.wood);
 assert.equal(s.camp.levels[0],lv+1);
 assert.equal(s.camp.reserve,38);
 assert.equal(C.muster(s,now).tier,5);
 assert.equal(build(2,5,1e6).err,'hall')
}
assert.equal(build(0,20,1e6).err,'hall');
assert.equal(C.capacity(s.camp),56);
C.settle(s,now+C.hour*10);assert.equal(C.clean(s).camp.reserve,56);
assert.deepEqual([1,4,5,9,10,14,15,19,20].map(C.eraAt),[0,0,1,1,2,2,3,3,4]);
const p={x:0,y:0,z:1};view.transform(p,4,.3,.7);assert.equal(p.z,3);assert.ok(Math.abs(p.x+3*.3-.3)<1e-9);
view.transform(p,3,.5,.5,-5,8);assert.deepEqual(p,{x:-2,y:0,z:3});
view.transform(p,1);assert.deepEqual(p,{x:0,y:0,z:1});
const buttons=['-','reset','+'].map(zoom=>({dataset:{zoom}})),box={style:{},previousElementSibling:{querySelectorAll:()=>buttons},getBoundingClientRect:()=>({left:0,top:0,width:400,height:300}),addEventListener(){},setPointerCapture(){}};
const camera={};view.bind({parentElement:{parentElement:box,style:{}}},camera);
buttons[2].onclick();assert.equal(camera.camera.z,1.5);
const ptr=(pointerId,clientX)=>({pointerId,clientX,clientY:100,button:0});
box.onpointerdown(ptr(1,80));box.onpointerdown(ptr(2,180));box.onpointermove(ptr(2,280));
assert.equal(camera.camera.z,3);buttons[1].onclick();assert.equal(camera.camera.z,1);
async function run(){
 const images=await Promise.all(['a','b'].map(k=>loadImage(path.join(root,'public','camp-eras-'+k+'.webp'))));
 for(const file of ['public/index.html','dev/src/index.html']){
  const html=require('../../page').pageBytes(path.join(root,file)).toString();
  assert.ok(html.includes('city.bind(')&&html.includes('city.effects('));
  const section=(a,b)=>html.slice(html.indexOf(a),html.indexOf(b,html.indexOf(a)+a.length));
  const city={...view,ready:()=>true};
  const sprites=vm.runInNewContext('('+cityView.toString()+')(C)',{C,Image:class{set src(v){this.im=images[v.includes("-a.")?0:1]}get naturalWidth(){return this.im.width}get complete(){return true}decode(){return Promise.resolve()}}});
  await new Promise(resolve=>sprites.load(resolve));
  const gctx={city:{...city,draw:(g,...args)=>sprites.draw({drawImage:(img,...r)=>g.drawImage(img.im,...r)},...args)},g:null,cpOk:()=>false,campHD:()=>false,rng:()=>()=>.5,groundWash(){}};
  vm.runInNewContext(section('const hqSites=','async function hqRanks('),gctx);
  gctx.Commander=C;
  vm.runInNewContext(section('function ruinFx(','function hqReplay('),gctx);
  for(const lv of [1,5,10,15,20]){
   const cv=createCanvas(1040,744);
   gctx.hqDistrict(cv,[lv,...Array(9).fill(Math.min(5,lv))]);
   const g=cv.getContext('2d');g.setTransform(2,0,0,2,0,0);view.effects(g,lv,4,false);
   const intact=cv.toBuffer('image/png');
   gctx.raidScene(g,0,4,false);
   assert.ok(intact.equals(cv.toBuffer('image/png')));
   const damaged=createCanvas(1040,744);
   gctx.hqDistrict(damaged,[lv,...Array(9).fill(Math.min(5,lv))],83);
   const ctx=damaged.getContext('2d');
   ctx.setTransform(2,0,0,2,0,0);
   gctx.raidScene(ctx,83,4,false);
   assert.ok(!intact.equals(damaged.toBuffer('image/png')));
   if(process.env.CAMP_PREVIEW)require('node:fs').writeFileSync('/tmp/damaged'+lv+'.png',damaged.toBuffer('image/png'));
   if(process.env.CAMP_PREVIEW)require('node:fs').writeFileSync('/tmp/city'+lv+'.png',cv.toBuffer('image/png'));
  }
  console.log('PASS',file,'5 eras, 10 buildings, map render, 20 hall levels, save and camera')
 }
}
run().catch(e=>{console.error(e);process.exitCode=1});
