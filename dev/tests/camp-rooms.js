'use strict';
const {chromium}=require('playwright'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.join(__dirname,'../..');
(async()=>{
 const html=require('../../page').pageBytes(path.join(root,'public/index.html')).toString().replace("function hqView(msg=''){",`
 window.openDemo=(lv=10)=>{
   Object.assign(me,{cls:'melee',gold:42700,hq:Commander.clean({xp:{0:0,1:10},camp:{levels:lv===1?undefined:[lv,3,3,3,3,3,2,3,3,3],wood:154,stone:97,reserve:6,farmAt:Date.now(),people:{count:9,food:40,mood:85,at:Date.now()}}})});
   Object.assign(HeroCamp,{tab:0,town:true,site:0,film:null,townCam:null});
   document.querySelector('#ttl').style.display='none';document.querySelector('#tabblk')?.style.setProperty('display','none','important');document.querySelector('#ovx').hidden=false;me.x=123;me.y=321;me.slot='test'+lv;me.eq={};me.lv=7;me.down=0;
   const running=run;run=true;try{$('hqOpen').onclick()}finally{run=running}
   window.atSite=i=>{const [x,y]=Commander.havenLayout(me.hq.camp.levels).plots[i];Object.assign(HeroCamp.visit,{x,y:y+27,room:null});hqView()};window.balance=()=>[me.gold,me.hq.camp.wood,me.hq.camp.shops.items[6]];window.advance=()=>{HeroCamp.offset+=30000;hqTick()};
   saveMode='local';writeSave=async()=>{window.lastSave=JSON.stringify(me.hq)};window.savedPlan=()=>Commander.clean(JSON.parse(lastSave)).camp.plan;window.readCamp=()=>({p:HeroCamp.visit,x:me.x,y:me.y,active:inHaven()})
 };
 function hqView(msg=''){`);
 const browser=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/chromium',args:['--no-sandbox']});
 try{
 const page=await browser.newPage({serviceWorkers:'block',viewport:{width:390,height:844}});
 // No game backend in this fixture. Keep the connection timeout outside the test.
 await page.addInitScript(()=>{window.__rfgWait=120000});
 let failMap=false;
 const errors=[];
 page.on('pageerror',e=>{errors.push(e.message);console.error(e.stack.slice(0,420))});
 await page.route('**/*',route=>{
  const p=new URL(route.request().url()).pathname;
  if(p==='/camp-valley.webp'&&failMap)return route.abort();
  if(p==='/')return route.fulfill({body:html,contentType:'text/html'});
  if(/^\/camp-[a-z-]+\.webp$/.test(p))return route.fulfill({path:path.join(root,'public',p)});
  return route.abort()
 });
 await page.goto('http://localhost/',{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>window.openDemo!==undefined,null,{timeout:5000});
 page.setDefaultTimeout(5000);
 const visit=async lv=>{
  await page.evaluate(n=>openDemo(n),lv);
  await page.waitForFunction(()=>readCamp().p?.arrived);
 };
 const read=()=>page.evaluate(()=>readCamp());
 const film=process.env.FILM;
 const pause=()=>page.waitForTimeout(film?1050:80);
 const click=async sel=>{await page.locator(sel).first().click();await pause()};
 await visit(10);
 const enter=async id=>{
  await page.evaluate(i=>atSite(i),id);
  await page.waitForSelector('[data-hv=enter]');await pause();
  await click('[data-hv=enter]');
  await page.waitForSelector('.hvLoading',{state:'hidden'});
  const b=await page.locator('#town canvas').boundingBox();
  await page.mouse.click(b.x+b.width/2,b.y+b.height/2-85*Math.min(b.width/390,b.height/390,Math.max(b.width/500,b.height/500)));
  await page.waitForSelector('[data-hv=desk]');await pause();
  await click('[data-hv=desk]');
 };
 await enter(0);
 const before=(await read()).p;
 await click('[data-action=buySupply]');
 assert.deepEqual((await page.evaluate(()=>balance())).slice(0,2),[42600,159]);
 await click('[data-action=sellSupply]');
 assert.deepEqual((await page.evaluate(()=>balance())).slice(0,2),[42640,154]);
 await page.keyboard.press('Escape');await pause();
 await click('[data-hv=leave]');
 const after=(await read()).p;
 assert.equal(after.x,before.x);assert.equal(after.y,before.y);
 await enter(1);
 assert.equal(await page.locator('.craftTabs').count(),0);
 await click('[data-action=makeCraft]');
 await page.evaluate(()=>advance());
 await click('[data-action=takeCraft]');
 assert.deepEqual(await page.evaluate(()=>balance()),[42630,152,1]);
 assert.equal(await page.evaluate(()=>JSON.parse(lastSave).camp.shops.items[6]),1);
 await click('[data-local=shopClose]');
 await page.keyboard.press('Escape');await pause();
 assert.equal((await read()).p.room,null);
 if(!film){
  await page.setViewportSize({width:880,height:780});
  for(const id of [2,3,4,5,7,8,9]){
   await enter(id);await page.waitForSelector('.craftCard');
   if(id===8)await click('.craftCard [data-action=harvest]');
   await page.keyboard.press('Escape');await page.keyboard.press('Escape')
  }
  assert.equal((await page.evaluate(()=>balance()))[1],164)
 }
 assert.deepEqual(errors,[]);await page.close();
 console.log('PASS interior movement, trade, production, farm, exit');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
