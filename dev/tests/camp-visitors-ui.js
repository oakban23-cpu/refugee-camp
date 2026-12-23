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
   window.DNH=15;window.selectEvent=k=>{let n=Math.floor(Date.now()/Commander.round);while(Commander.visitor(me.slot,n)!==k||me.hq.camp.visitRound>n)n++;HeroCamp.offset=n*Commander.round+10000-Date.now();hqView()};window.meet=()=>{Object.assign(HeroCamp.visit,{x:500,y:355});hqView()};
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
 page.setDefaultTimeout(12000);
 const visit=async lv=>{
  await page.evaluate(n=>openDemo(n),lv);
  await page.waitForFunction(()=>readCamp().p?.arrived);
 };
 const read=()=>page.evaluate(()=>readCamp());
 const pause=()=>page.waitForTimeout(process.env.FILM?1400:130);
 await visit(10);
 await page.evaluate(()=>meet());
 await page.waitForSelector('[data-hv=talk]',{timeout:35000});
 await page.locator('[data-hv=talk]').click();
 await page.waitForSelector('.craftCard [data-action=tab]');
 await pause();
 await page.keyboard.press('Escape');
 for(const k of [0,1,2]){
  await page.evaluate(k=>selectEvent(k),k);
  if(!k){await page.locator('[data-hv=menu]').click();await page.locator('.hmEvent').click()}
  await page.waitForSelector('.hvNear [data-hv=find]',{timeout:35000});
  await pause();
  await page.locator('.hvNear [data-hv=find]').click();
  await page.waitForSelector('.craftCard');
  assert.equal(await page.locator('[data-action=encounter]').count(),2);
  await pause();
  await page.locator('[data-action=encounter]').first().click();
  await page.waitForSelector('.craftCard [role=status]:not(:empty)');
  await page.waitForFunction(()=>!document.querySelector('[data-action=encounter]'));
  await pause();
  assert.ok(await page.evaluate(()=>JSON.parse(lastSave).camp.visitRound));
  await page.locator('[data-hv=dismiss]').click()
 }
 assert.deepEqual(errors,[]);await page.close();
 console.log('PASS villager, auto walk, 3 encounters, save and dismiss');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
