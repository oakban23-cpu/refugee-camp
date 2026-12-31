// Run with node dev/tests/woodland.js. No network, character, DOM or storage required.
'use strict';
const assert=require('node:assert/strict'),vm=require('node:vm'),path=require('node:path'),fs=require('node:fs');
const root=path.resolve(__dirname,'../..');
const files=['meadow-wild.js','meadow.js'];
const code=files.map(f=>fs.readFileSync(path.join(root,f),'utf8')).join('\n');
let now=1250,quiet=false,saves=0,calls=[];
const draw=new Proxy({save(){saves++},restore(){assert.ok(--saves>=0)},createLinearGradient(){return {addColorStop(){}}}},{
 get(obj,k){return k in obj?obj[k]:(...args)=>{assert.ok(args.every(v=>typeof v!=='number'||Number.isFinite(v)),String(k));calls.push([k,...args])}}
});
const water={k:'stream',w:34,pts:[[1000,900],[1040,1400],[1040,1400],[1080,1610],[1000,1950]]};
const points=JSON.stringify(water),homes=[];
const c=vm.createContext({
 window:{DNH:16.7,matchMedia:()=>({get matches(){return quiet}})},document:{createElement:()=>({getContext:()=>draw})},
 curMap:1,me:{x:1180,y:1450},cam:{x:960,y:1030},W:480,H:900,CX:1600,CY:1600,WH:3200,WW:3200,
 campDay:()=>({h:13}),CPG:{M:new Proxy({},{get:()=>[10,10,220,270]}),I:{a:1}},CHD:{f:{family_tent:[0,0,140,121]}},
 VM:{P:[],k:1},trees:[],CAMP:{bHD:true,cols:[],LAMP:[]},MAPS:{1:{gates:[]}},MX:{sig:'a'},HDI:{on:false},
 cpOk:()=>true,lqHD:()=>false,depBuild:()=>({L:[water]}),CP9:{pond:{x:800,y:2100,rx:70,ry:95},fish:[],camp:[200,320]},
 TNE:{x:430,y:620},TG:{x:2170,y:1800},cpBad:()=>false,CFGV:{vfx:1},LOWQ:false,LITEQ:0,
 cpLine(){calls.push(['bank'])},cpSpr(){},groundWash(){},campG2Hit:()=>false,chSpr(...args){homes.push(args)},
 g:draw,performance:{now:()=>now},rng:v=>()=>((v=Math.imul(v,1664525)+1013904223>>>0)/4294967296)
});
const m=vm.runInContext(code+'\nmeadow',c);
m.plant(true);
assert.equal(m.home('family_tent',-384,-90,60,1),true);
assert.equal(m.home('well',0,0,60,0),false);
m.banks();assert.equal(calls.filter(x=>x[0]==='bank').length,3);
function frame(){
 calls=[];homes.length=0;m.prepare();m.garden();m.field();m.air();assert.equal(saves,0);
 assert.equal(homes.length,1);assert.equal(homes[0][1],1216);return JSON.stringify(calls)
}
const before=frame();now+=500;assert.notEqual(frame(),before);
assert.equal(JSON.stringify(water),points);
assert.equal(c.trees.length,0);
quiet=true;const calm=frame();now+=1000;assert.equal(frame(),calm);
quiet=false;c.CFGV.vfx=0;assert.equal(frame(),calm);
c.CFGV.vfx=1;c.LOWQ=true;assert.notEqual(frame(),calm);
c.window.DNH=20;assert.ok(frame().length>500);
m.enhanced=false;assert.equal(m.on(),true);assert.equal(m.living(),false);
m.enhanced=true;c.curMap=2;assert.equal(m.living(),false);assert.equal(m.on(),false);
c.curMap=1;assert.equal(m.living(),true);
for(const file of ['public/index.html','dev/src/index.html']){
 const src=fs.readFileSync(path.join(root,file),'utf8');
 const hooks=require('../../meadow-hooks');
 hooks(src,(html,edits)=>{
  for(const [token] of edits)assert.equal(html.split(token).length,2,'missing or duplicate '+token+' in '+file);
  return html
 })
}
console.log('Woodland OK: phase, wind, motion settings, night, no world mutations, hooks in both game exports');
