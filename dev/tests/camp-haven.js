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
   window.readCamp=()=>({p:HeroCamp.visit,x:me.x,y:me.y,active:inHaven()})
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
 await visit(10);
 await page.screenshot({path:'/tmp/haven-m.png'});
 const spawn=await read();assert.equal(spawn.p.y,524);
 await page.keyboard.down('w');await page.waitForTimeout(500);await page.keyboard.up('w');
 const stop=await read();assert.ok(stop.p.y<524&&stop.p.y>=497);
 const stick=await page.locator('.hvStick').boundingBox();
 await page.mouse.move(stick.x+54,stick.y+54);await page.mouse.down();await page.mouse.move(stick.x+95,stick.y+54);await page.waitForTimeout(850);await page.mouse.up();
 assert.ok((await read()).p.x>530);
 await page.locator('[data-hv=menu]').click();
 await page.locator('.hmGrid [data-id="0"]').click();
 assert.equal(await page.locator('.hmNav select option').count(),10);
 assert.equal(await page.locator('.hqscene').count(),0);
 await page.locator('[data-action=walk]:visible').click();
 await page.locator('.hvLoading').waitFor({state:'hidden'});
 assert.ok((await read()).p.x>530);
 await page.locator('[data-hv=exit]').click();
 const left=await read();assert.ok(!left.active);assert.equal(left.x,123);assert.equal(left.y,321);
 await page.setViewportSize({width:1200,height:760});
 await visit(20);
 assert.equal((await read()).p.x,494);
 await page.screenshot({path:'/tmp/haven-d.png'});
 await page.mouse.click(612,65);
 await page.waitForSelector('.hvNear [data-hv=enter]');
 await page.locator('.hvNear [data-hv=enter]').click();
 await page.keyboard.down('w');await page.waitForSelector('[data-hv=desk]');await page.keyboard.up('w');
 await page.keyboard.press('e');await page.locator('.craftCard [data-action=site]').click();
 assert.equal(await page.locator('.hmSite option').count(),10);
 assert.equal(await page.locator('#district').count(),0);
 await page.locator('.hmSite').selectOption('8');
 assert.equal(await page.locator('.hmSite').inputValue(),'8');
 await page.locator('[data-action=walk]:visible').click();
 await page.keyboard.press('Escape');
 assert.ok(!(await read()).active);assert.deepEqual(errors,[]);
 console.log('PASS private camp, collision, joystick, keyboard, navigation, account change, return');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
