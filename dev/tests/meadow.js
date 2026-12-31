// CHROME=/path/to/chromium node dev/tests/meadow.js
// Exercise the composed game with no network or saves, including switching maps.
'use strict';
const {chromium}=require('playwright');
const assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs');
const {pageBytes}=require('../../page');
(async()=>{
 const root=path.resolve(__dirname,'../..'),html=pageBytes(path.join(root,'public/index.html')).toString();
 assert.equal(html.split('meadow.prepare();').length,2);
 const browser=await chromium.launch({executablePath:process.env.CHROME,args:['--no-sandbox','--disable-gpu']});
 try{
  const p=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,serviceWorkers:'block'});
  const errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  p.on('console',m=>{if(m.type()==='warning'&&/map decorations|cp9 bridge|cp dep|drawErr/.test(m.text()))errors.push(m.text())});
  await p.route('**/*',r=>{
   if(r.request().resourceType()==='document')return r.fulfill({body:html,contentType:'text/html'});
   const file=path.basename(new URL(r.request().url()).pathname);
   if(file.endsWith('.webp'))for(const folder of ['public','dev/town-hd/preview-art']){
    const s=path.join(root,folder,file);
    if(fs.existsSync(s))return r.fulfill({path:s,contentType:'image/webp'})
   }
   return r.abort()
  });
  await p.addInitScript(()=>{
   localStorage.setItem('refugee_tut','1');localStorage.setItem('refugee_mute','1');
   localStorage.setItem('refugee_wn','v672');localStorage.setItem('refugee_gq','high');
   const raf=window.requestAnimationFrame;
   window.requestAnimationFrame=fn=>fn.name==='loop'?0:raf(fn)
  });
  p.setDefaultTimeout(18000);
  await p.goto('http://localhost/',{waitUntil:'domcontentloaded'});
  await p.waitForFunction(()=>typeof meadow==='object');
  await p.evaluate(()=>{
   $('ttl')?.remove();saveMode='off';pick('melee','','Astra');window.PRO_ON=0;stClose();ov.hidden=true;
   me.lv=35;me.sty={s:145,n:0,a:1,e:1};recalc();me.hp=me.mh;bars();
   enterMap(1,{x:CX-94,y:CY-32});ov.hidden=true;fitStage();
   cpLoad();chdLoad();c2Load();meadow.prepare();
  });
  await p.waitForFunction(()=>cpOk()&&campHD()&&meadow.plaza(.88));
  const result=await p.evaluate(()=>{
   const pos=()=>JSON.stringify([CAMP.cols,MAPS[1].gates,MAPS[1].npc,trees.map(t=>[t.x,t.y,t.r])]);
   vmBuild();const initial=pos(),orig=trees.slice();
   const order=meadow.order(),sorted=order.every((o,i)=>!i||o.y+o.r*.72>=order[i-1].y+order[i-1].r*.72);
   const gust=meadow.wind(1200,1340,1)!==meadow.wind(1200,1340,3);
   window.DNH=14;draw();
   me.x=CX-520;me.y=CY;window.DNH=20;draw();
   const near=meadow.west(me.x,me.y),cleared=!VM.P.some(o=>meadow.west(o.x,o.y)&&Math.abs(o.y-CY)<62);
   const after=VM.P.length;
   meadow.enabled=false;CAMP.cache=null;vmBuild();draw();
   const before=VM.P.length;
   meadow.enabled=true;CAMP.cache=null;vmBuild();draw();
   return {sorted,gust,near,cleared,before,after,unchanged:initial===pos()&&trees.every((t,i)=>t===orig[i]),restored:after===VM.P.length}
  });
  for(const k of ['sorted','gust','near','cleared','unchanged','restored'])assert.ok(result[k],k+' '+JSON.stringify(result));
  assert.ok(result.after>0&&result.after<result.before);
  await p.emulateMedia({reducedMotion:'reduce'});
  await p.setViewportSize({width:844,height:390});
  const checks=await p.evaluate(()=>{
   fitStage();draw();
   const quiet=meadow.wind(1450,1700,2)===0;
   enterMap(2,{x:MAPS[2].sx,y:MAPS[2].sy});draw();
   const off=!meadow.on()&&!meadow.west(CX-518,CY)&&!meadow.plaza(.88);
   enterMap(1,{x:CX,y:CY});draw();
   const active=meadow.on();HDI.on=false;CAMP.cache=null;draw();
   return {quiet,off,active,fallback:!!CAMP.cache&&!campHD()}
  });
  assert.deepEqual(checks,{quiet:true,off:true,active:true,fallback:true});
  assert.deepEqual(errors,[]);console.log('Map 1 OK',result,checks)
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
