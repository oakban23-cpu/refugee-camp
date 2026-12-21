// Node component tests on both game exports, without starting a server or using live saves.
'use strict';
const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'../..'),patch=require('../../gear-set-hooks'),validate=require('../../save-validation');
const {createCanvas}=require('@napi-rs/canvas');
const classes=['melee','mage','sup','archer','assn'];
let gearCases=0,items=0,combatCases=0;
for(const rel of ['public/index.html','dev/src/index.html']){
 const html=patch(fs.readFileSync(path.join(root,rel),'utf8'));
 assert.equal(html.split('const gearSets=(').length,2);
 const fullScript=html.split('<script>').at(-1).split('</script>')[0];new vm.Script(fullScript);
 function block(a,b){const i=html.indexOf(a),j=html.indexOf(b,i+a.length);assert.ok(i>=0&&j>i,a);return html.slice(i,j)}
 const ctx=vm.createContext({me:{cls:'melee'},MATN:{},ZST:[],dn:[],mons:[],curMap:1,smithUI:()=>{},writeSave:()=>{},time:10000,performance:{now:()=>ctx.time},setTimeout:f=>f(),pd:()=>100,dist:(a,b)=>Math.hypot(a.x-b.x,a.y-b.y),mR:()=>0,bigR:()=>0,hitCalls:[],addHit:(m,d,cr,lv,ck)=>{ctx.hitCalls.push([m,d,cr,lv,ck]);ctx.proc(m)},fx:()=>{},gearUI:()=>{},MAXBAG:50,LGN:8,LGD:[],sfx:()=>{},M:k=>k==='spw'?.4:0,CFGV:{vfx:1},LOWQ:false,LITEQ:false,g:createCanvas(180,180).getContext('2d'),itSetIco:()=>'<i>◈</i>',crC:()=>0,crD:()=>2});
 const run=src=>vm.runInContext(src,ctx);
 run([
  block("const RN=['Basic",'const cdrV='),
  block('const r2=v=>','const itemName='),
  block('function setCraft(v)','const TWLB='),
  block('function msmRollLk','const msmUpCost'),
  block('const SETS=','function setUI('),
  block('setTimeout(()=>{SETS[3]','let CHN='),
  'let CHN=[],SWP=[],RTB=[];const IL60=12,UMAX=30;',
  block('setTimeout(()=>{SETS[5]','const SETCOST5'),
  block('setTimeout(()=>{SETS[6]','const SETCOST6'),
  block('const fullSet=','const ASLN='),
  block('function gCmp(','function upBtn'),
  block('const gScore=','function gearUI'),
  'const UP=1,DN=0,gNum=(k,x)=>x,gUnit=()=>"%",sellPrice=()=>100;let gsel=null;',
  block('function autoSell','function buyGear'),
  'Object.assign(globalThis,{proc:setProc,core:gearSets});'
 ].join('\n'));
 const t=run(`(()=>{
 const eq=(id,n=5,r=5)=>Object.fromEntries(SLOTS.slice(0,n).map((sl,i)=>[sl,i%2?makeCosmicSet(id,sl):makeSetItem(id,sl)]));
 let checked=0,generated=[];
 for(const cls of ${JSON.stringify(classes)})for(let id=1;id<=7;id++){
  me.cls=cls;
  for(let n=0;n<=5;n++){
   me.eq=eq(id,n);const snap=gearSets.snapshot(me.eq);
   if(fullSet()!==(n===5)||snap.n[id]!==n)throw Error('set count');
   for(const k of Object.keys(GK))if(Math.abs(G(k)+setB(k)-snap.total[k])>1e-9)throw Error('snapshot '+k);
   checked++
  }
  for(let sl of SLOTS)for(let r of [5,6])for(let j=0;j<25;j++){
   const it=r===5?makeSetItem(id,sl):makeCosmicSet(id,sl),clean=cleanItem(it,sl);
   if(clean.ss!==id||clean.r!==(id===7?6:r)||clean.L!==it.L||!clean.lk||Object.keys(it.st).some(k=>clean.st[k]!==it.st[k]))throw Error('item roundtrip');
   generated.push(it)
  }
 }
 // Exact legitimate historical-cap value should be retained by the save cleaner.
 const capped={sl:'c',r:5,L:12,u:0,ss:1,lk:1,st:{mp:.7,fd:.016}};
 if(cleanItem(capped,'c').st.mp!==.7)throw Error('legacy migration changed a modern item');
 // A slightly better individual weapon knocks off the full-set proc.
 me.eq=Object.fromEntries(SLOTS.map(sl=>[sl,{sl,ss:6,r:5,u:0,L:22,st:{dm:.1}}]));
 let swap={sl:'w',r:6,u:0,L:22,st:{dm:.11}},c=gearSets.compare(swap);
 if(!c.lose||c.dir!==-1||gCmp(swap).dir!==-1||Math.abs(c.delta.fd+.03)>1e-9)throw Error('compare');
 if(!gearSets.comparisonHtml(swap).includes('เสียสกิลครบเซ็ต'))throw Error('comparison display');
 let full=me.eq;me.eq={...full,w:null};let restore=gearSets.compare(full.w);if(!restore.gain||restore.dir!==1)throw Error('full set gain');
 me.eq=full;me.bag=[{...full.w,lk:0},{...full.w,lk:0},{sl:'w',r:4,u:0,L:12,st:{dm:.01}},{sl:'w',r:4,u:0,L:12,st:{dm:.01},lg:1}];me.gold=0;
 autoSell();if(me.bag.length!==3||me.gold!==100)throw Error('protected group sell');
 let list=gearSets.collection(me.eq,me.bag);if(list[5].owned!==5||list[5].parts[0].inBag!==2)throw Error('collection duplicates');
 if(!gearSets.collectionHtml().includes('5/35'))throw Error('collection display');
 me={eq:{},bag:[],mat:{rs:136,ec:280,hr:11},gold:6600000,stt:{}};
 if(!gearSets.eclipse.shop().includes('data-setc="7:w"'))throw Error('forge UI');
 for(const scenario of ['map','full','hr','rs','ec','gold']){
   const backup=JSON.stringify(me);
   if(scenario==='map')curMap=2;
   else if(scenario==='full')me.bag=Array(MAXBAG).fill(null);
   else if(scenario==='gold')me.gold=0;
   else me.mat[scenario]=0;
   const before=JSON.stringify(me);setCraft('7:w');
   if(JSON.stringify(me)!==before)throw Error('craft blocked '+scenario);
   curMap=1;me=JSON.parse(backup)
 }
 for(const sl of SLOTS)setCraft('7:'+sl);
 gearSets.eclipse.forge('a');
 if(me.bag.length!==5||me.gold!==0||Object.values(me.mat).some(Boolean)||me.bag.some(it=>it.L!==23||it.ss!==7||it.r!==6||!it.cz))throw Error('craft');
 const restored=JSON.parse(JSON.stringify(me.bag)).map(it=>cleanItem(it,it.sl));
 me.eq=Object.fromEntries(restored.map(it=>[it.sl,it]));
 if(setCount(7)!==5||Math.abs(setB('fd')-.12)>1e-8||setB('ls')!==.03)throw Error('full bonus on reload');
 for(const it of restored){const roll=msmRollLk(it,6,[]);if(roll.ss!==7||roll.L!==23||!roll.cz||!roll.lk)throw Error('reroll')}
 let combat=0;
 for(const cls of ${JSON.stringify(classes)})for(let id=1;id<=7;id++){
   me={cls,eq:eq(id),x:0,y:0,hp:40,mh:100,mp:10,mm:100,down:0};g.clearRect(0,0,180,180);gearSets.aura(80,90,me.eq,10);
   const valid={id:1,x:80,y:0,hp:1000,mh:1000},dead={id:2,x:80,y:0,hp:0},pvp={id:3,x:80,y:0,hp:100,pv:1},inv={id:4,x:80,y:0,hp:100,inv:1};
   mons=[valid,dead,pvp,inv,...Array.from({length:7},(_,i)=>({id:5+i,x:80+i*10,y:0,hp:1000,mh:1000}))];
   hitCalls.length=0;ZST.length=0;CHN.length=0;SWP.length=0;RTB.length=0;
   const orig=Math.random;Math.random=()=>.01;
   setProc(inv);setProc(dead);setProc(pvp);if(hitCalls.length||ZST.length||RTB.length)throw Error('invalid target');
   setProc(valid);setTick(.1);
   const first={hits:hitCalls.length,q:ZST.length,root:RTB.length,hp:me.hp,mp:me.mp};
   setProc(valid);setTick(.1);
   if(hitCalls.length!==first.hits||ZST.length!==first.q||RTB.length!==first.root||me.hp!==first.hp||me.mp!==first.mp)throw Error('cooldown '+id);
   if(hitCalls.some(h=>h[0]===dead||h[0]===pvp||h[0]===inv))throw Error('invalid AOE');
   if(id===2&&(!me.shv||me.mp!==(cls==='mage'?50:40)))throw Error('guardian');
   if(id===3){if(ZST.length!==1)throw Error('dawn');gearSets.dawn(ZST[0]);if(ZST.length!==1||!hitCalls.length)throw Error('delayed attack recursion')}
   if(id===4&&first.hits!==5)throw Error('chain limit');
   if(id===7){
    const expected={melee:702,archer:650,mage:728,assn:650,sup:585};
    if(first.hits!==8||hitCalls.some(h=>Math.abs(h[1]-expected[cls])>.0001))throw Error('damage '+cls);
    time+=2999;setProc(valid);if(hitCalls.length!==8)throw Error('cooldown too short');
    time++;setProc(valid);if(hitCalls.length!==16)throw Error('cooldown too long');
    if(!first.hits||first.hp!==(cls==='sup'?45:44))throw Error('eclipse');gearSets.eclipse.draw();gearSets.eclipse.wings(1);gearSets.eclipse.crown(-18);gearSets.eclipse.plate()}
   if(id===6&&RTB[0].x!==(['archer','mage','sup'].includes(cls)?valid.x:me.x))throw Error('root origin');
   if(![2,3].includes(id)&&!first.hits)throw Error('proc missing');
   Math.random=orig;combat++
 }
 return {checked,generated,combat}
 })()`);
 for(const it of t.generated)assert.equal(validate({a:{cls:'melee',bag:[it]}},null,{},Date.now()),undefined);
 gearCases+=t.checked;items+=t.generated.length;combatCases+=t.combat;
 console.log(rel,'OK',t.checked,'thresholds',t.generated.length,'roundtrips',t.combat,'class/set effects');
}
console.log('PASS',gearCases,'thresholds,',items,'item/save roundtrips,',combatCases,'class/set effects');
