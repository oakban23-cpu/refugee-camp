'use strict';
const fs=require('node:fs'),path=require('node:path');
module.exports=function withMeadow(html,apply){
 const renderer=['meadow-wild.js','meadow.js'].map(name=>fs.readFileSync(path.join(__dirname,name),'utf8')).join('\n');
 const after=(s,more)=>[s,s+more];
 return apply(html,[
  ['function campBuild(){',renderer+'\nfunction campBuild(){'],
  // The first frame can reach the terrain cache before the fallback renderer has initialised it.
  after('function mxGround(MP){','if(curMap===1&&!GX.ch)GX.ch=new Map();'),
  after('function cpPlaza(ry){','if(meadow.plaza(ry))return;'),
  after('function campVerge(R){','if(meadow.on())meadow.turf();'),
  after('function drawCamp(){','meadow.prepare();'),
  // In the grass cache leave room for the river, below roads and both bridge landings.
  ['campVerge(R);const PW=26,','campVerge(R);if(meadow.living())meadow.banks();const PW=26,'],
  after('function campHDStatic(){','if(meadow.on())meadow.resetHomes();'),
  ["if(!(id==='noticeboard'&&ck3On()&&ck3Board(x,by)))chSpr(id,x,by,w,fl)",
   "if(!(id==='noticeboard'&&ck3On()&&ck3Board(x,by))&&!(meadow.living()&&meadow.home(id,x,by,w,fl)))chSpr(id,x,by,w,fl)"],
  ["for(let i=0;i<3;i++){const ph=(t*.2+i/3)%1;g.fillStyle='rgba(90,85,85,'",
   "if(!meadow.living()||!CAMP.bHD)for(let i=0;i<3;i++){const ph=(t*.2+i/3)%1;g.fillStyle='rgba(90,85,85,'"],
  ["else if(D.w===4&&dk<.2){","else if(D.w===4&&dk<.2&&!meadow.living()){ "],
  ["else if(a==='birds'||a==='crow'||a==='vult'){","else if((a==='birds'&&!meadow.living())||a==='crow'||a==='vult'){"],
  ["if(a==='butter'&&!nt){","if(a==='butter'&&!nt&&!meadow.living()){"],
  ["else if(f.k==='stream'){const n=f.pts.length;","else if(f.k==='stream'&&!meadow.living()){const n=f.pts.length;"],
  // Record over-water props from the same deterministic list that paints each chunk.
  ["it.sort((a,b)=>a[0]-b[0]);for(const[by,k,x,ww,fl,br]of it){",
   "if(curMap===1&&meadow.on())meadow.riverProps(f,it);it.sort((a,b)=>a[0]-b[0]);for(const[by,k,x,ww,fl,br]of it){"],
  after('campGardens(R,CPC);','if(meadow.on())meadow.plant(CPC);'),
  ['  if(!hd)return;\n  for(const [x,y,k,w]','  if(!hd||meadow.on())return;\n  for(const [x,y,k,w]'],
  [';atlasPlaza(t);drawStable();',';if(meadow.on())meadow.garden(t);atlasPlaza(t);drawStable();'],
  // Move decorative items only. Collision anchors, gates, services and quest triggers stay put.
  ["['crates',-345.1,156.6,24]","['crates',meadow.on()?-428:-345.1,meadow.on()?143:156.6,24]"],
  ["A('vegetable_bed',-165.3,348,80,null)","A('vegetable_bed',meadow.on()?-234:-165.3,meadow.on()?342:348,80,null)"],
  ["const L=CPCX.slice().sort","const L=(meadow.on()?meadow.props(CPCX):CPCX.slice()).sort"],
  ["if(!N3||N3.stall){","if((!N3||N3.stall)&&!(meadow.on()&&CAMP.bHD)){"],
  ['for(const r of [139,326]){','for(const r of [139,326]){if(meadow.on()&&campHD()){if(r===139)meadow.lamp(a,t);continue}'],
  // The stream and the village can both place a bridge over the same crossing.
  ["it.push([y+30,'BRIDGE_WOOD',x,w+74,0,1])","if(!meadow.west(x,y))it.push([y+30,'BRIDGE_WOOD',x,w+74,0,1])"],
  ["cpSpr(g,'BRIDGE_STONE',x,26,98,0)","if(meadow.on())meadow.bridge(x);else cpSpr(g,'BRIDGE_STONE',x,26,98,0)"],
  // Only these ambient walkers use vz3Graph. Keep the interactive NPCs in their original places.
  ['const E=N.map((_,i)=>i<8?', 'if(meadow.on()){N[0].y-=13;N[8].y-=13}const E=N.map((_,i)=>i<8?'],
  ['101.5+q*(319),17.4+q*(0)','101.5+q*(319),meadow.on()?-8:17.4'],
  ['x:CX+246.5+i*24,y:CY+-232+i*14','x:CX+(meadow.on()?258+i*22:246.5+i*24),y:CY+(meadow.on()?-318+i*4:-232+i*14)'],
  ["if(dc>320||dc<90){v.tx=CX+", "if(meadow.on()&&v.k==='hen'){v.tx=CX+281+32*Math.cos(a);v.ty=CY-315+10*Math.sin(a)}else if(dc>320||dc<90){v.tx=CX+"],
  ["A('chopping_stump',182.7,205.9,24,[183.7,203.9,11,4])","if(!meadow.on())A('chopping_stump',182.7,205.9,24,[183.7,203.9,11,4])"],
  ["A('firewood',145,200.1,38,[147,198.1,20,5])","A('firewood',meadow.on()?134:145,200.1,38,[meadow.on()?136:147,198.1,20,5])"],
  ['try{cp10VM()}catch(e){}return r})(vmBuild);','try{cp10VM();if(meadow.on())meadow.spaceProps()}catch(e){console.warn("map decorations",e)}return r})(vmBuild);'],
  ['try{vmGround()}catch(e){}try{rbAura()}', 'if(meadow.on())meadow.field();try{vmGround()}catch(e){}try{rbAura()}'],
  ['function natDraw(t,r,sw){const q=natPick(t),','function natDraw(t,r,sw){const q=natPick(t);if(meadow.on()&&meadow.tree(t,r,q))return true;const '],
  ['{const now=performance.now();trees.forEach(t=>{{const hw=40+(t.hw||0);','{const now=performance.now();(meadow.on()?meadow.order():trees).forEach(t=>{{const hw=40+(t.hw||0);'],
  ['const ww=w*(o.s||1.4)/1.4,h=ww*r[3]/r[2],sw=Math.sin((t||0)*1.6+o.x*.05)*.06;', 'const ww=w*(o.s||1.4)/1.4,h=ww*r[3]/r[2],sw=meadow.on()?-meadow.wind(o.x,o.y,t)*.23:Math.sin((t||0)*1.6+o.x*.05)*.06;'],
  ['if(curMap===1)campLight();else worldLight();','if(curMap===1){campLight();if(meadow.on())meadow.air()}else worldLight();'],
  after('const c=vigBuild(col),s=VIG.s,w=c.width,h=c.height,cx=w>>1,cy=h>>1;g.save();','if(meadow.on())g.globalAlpha*=.4;')
 ])||html
}
