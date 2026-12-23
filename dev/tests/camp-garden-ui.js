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
 await visit(10);
 await page.locator('[data-hv=menu]').click();await page.locator('[data-hv=edit]').click();
 await page.waitForFunction(()=>document.querySelector('.gdStatus')?.textContent.includes('แตะอาคาร'));
 const tool=k=>page.locator('[data-garden="'+k+'"]').click();
 const put=async(x,y)=>{
  const b=await page.locator('.gdMap canvas').boundingBox();
  await page.mouse.click(b.x+b.width*x/1000,b.y+b.height*y/1000)
 };
 await put(295,330);await put(225,425);
 await tool(0);await put(375,500);await tool('flip');await put(600,500);
 await tool(1);await put(425,550);await put(575,550);
 await tool(2);await put(375,425);await put(625,425);
 await tool(3);await put(600,375);
 await tool(4);await put(475,575);await put(475,600);await put(475,625);
 await page.screenshot({path:'/tmp/design-m.png'});
 await tool('erase');await put(375,485);await tool('undo');
 assert.equal((await read()).p.edit.plan.length,20);
 await tool('save');await page.locator('.hvStick').waitFor();
 await page.locator('.hvLoading').waitFor({state:'hidden'});
 const plan=await page.evaluate(()=>window.savedPlan());
 assert.equal(plan.length,20);assert.deepEqual(plan[1],[225,425]);
 await page.waitForTimeout(300);
 await page.screenshot({path:'/tmp/garden-m.png'});
 await page.setViewportSize({width:1120,height:760});
 await page.waitForTimeout(400);
 await page.screenshot({path:'/tmp/garden-d.png'});
 await page.locator('[data-hv=menu]').click();await page.locator('[data-hv=edit]').click();
 await page.waitForFunction(()=>document.querySelector('.gdStatus')?.textContent.includes('แตะอาคาร'));
 await page.screenshot({path:'/tmp/design-d.png'});
 await put(225,380);
 await page.locator('.gdStatus [data-action=site]').click();
 assert.equal(await page.locator('.hmSite option').count(),10);
 assert.equal(await page.locator('#district').count(),0);
 await page.locator('.hmSite').selectOption('8');
 assert.equal(await page.locator('.hmSite').inputValue(),'8');
 await page.locator('[data-action=walk]:visible').click();
 await page.locator('[data-hv=menu]').click();await page.locator('[data-hv=places]').click();
 await page.locator('[data-go="1"]').click();
 await page.waitForFunction(()=>Math.hypot(readCamp().p.x-225,readCamp().p.y-452)<15,null,{timeout:20000});
 await page.locator('[data-hv=exit]').click();
 await visit(5);await page.locator('[data-hv=menu]').click();await page.locator('[data-hv=edit]').click();
 assert.equal((await read()).p.edit.plan.length,10);
 assert.deepEqual(errors,[]);
 console.log('PASS browser placement, undo, save, return to walking, independent character');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
