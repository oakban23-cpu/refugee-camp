'use strict';
const {chromium}=require('playwright'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.join(__dirname,'../..');
(async()=>{
 const html=require('../../page').pageBytes(path.join(root,'public/index.html')).toString().replace("function hqView(msg=''){",`
 window.openDemo=(lv=10)=>{
   Object.assign(me,{cls:'melee',gold:42700,hq:Commander.clean({xp:{0:0,1:10},camp:{levels:lv===1?undefined:[lv,3,3,3,3,3,2,3,3,3],wood:154,stone:97,reserve:6,farmAt:Date.now(),people:{count:9,food:40,mood:85,at:Date.now()}}})});
   Object.assign(HeroCamp,{tab:0,town:true,site:0,film:null,townCam:null});
   document.querySelector('#ttl').style.display='none';document.querySelector('#tabblk')?.style.setProperty('display','none','important');document.querySelector('#ovx').hidden=false;ov.hidden=false;ov.dataset.k='commander';hqView()
 };
 function hqView(msg=''){`);
 const browser=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/chromium',args:['--no-sandbox']});
 try{
 const page=await browser.newPage({serviceWorkers:'block',viewport:{width:390,height:844}});
 // No game backend in this fixture. Keep the connection timeout outside the test.
 await page.addInitScript(()=>{window.__rfgWait=120000});
 let failMap=true;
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
 await page.evaluate(()=>openDemo());
 await page.locator('[data-local=retry]').waitFor({timeout:6000});
 failMap=false;
 await page.locator('[data-local=retry]').click();
 await page.locator('.townLoad').waitFor({state:'hidden',timeout:6000});await page.waitForTimeout(350);
 async function checkTown(){
  await page.waitForFunction(()=>document.querySelector('.townLoad')?.hidden);
  const {width,height}=page.viewportSize();
  const rect=await page.locator('#town').boundingBox();
  assert.deepEqual(rect,{x:0,y:0,width,height});
  assert.ok(await page.evaluate(()=>{
   const [base,fx]=document.querySelectorAll('.townLand canvas');
   const loaded=base.getContext('2d').getImageData(15,15,1,1).data[3]===255;
   const bounds=e=>e.getBoundingClientRect(),shop=bounds(document.querySelector('.townTop button'));
   return loaded&&[base,fx].every(e=>getComputedStyle(e).backgroundColor==='rgba(0, 0, 0, 0)')&&
    ![...document.querySelectorAll('.townTop div')].some(e=>bounds(e).top<shop.bottom&&bounds(e).right>shop.left&&bounds(e).left<shop.right&&bounds(e).bottom>shop.top)&&
    [...document.querySelectorAll('.townYield')].every(e=>bounds(e).width<160)
  }), 'visible city layers and unobstructed controls at '+width);
 }
 await checkTown();
 await page.screenshot({path:'/tmp/town-mobile.png'});
 assert.equal(await page.locator('.plot').count(),10);
 await page.setViewportSize({width:960,height:800});
 await page.waitForTimeout(350);
 await checkTown();
 await page.screenshot({path:'/tmp/town-desktop.png'});
 page.setDefaultTimeout(2500);
 await page.locator('[data-plot="8"]').click();
 assert.match(await page.locator('.townInfo').innerText(),/ฟาร์ม/);
 await page.locator('[data-local=hide]').click();
 await page.locator('[data-local=in]').click();
 await page.locator('[data-local=reset]').click();
 await page.locator('[data-plot="1"]').click();
 await page.locator('.townInfo [data-action=tab]').click();
 assert.equal(await page.locator('#town').count(),0);
 await page.locator('[data-action=town]').click();
 await page.locator('[data-local=ledger]').click();
 assert.equal(await page.locator('#cmTarget').count(),1);
 await page.evaluate(()=>openDemo(1));
 await page.waitForTimeout(300);
 await page.screenshot({path:'/tmp/town-start.png'});
 for(const [width,height,level] of [[844,390,4],[1366,768,20],[320,568,5],[390,844,10]]){
  await page.setViewportSize({width,height});
  await page.evaluate(lv=>openDemo(lv),level);
  await page.waitForTimeout(300);await checkTown();
  await page.screenshot({path:'/tmp/town-'+width+'.png'});
 }
 await page.setViewportSize({width:320,height:568});await page.waitForTimeout(300);
 for(let i=0;i<10;i++){
  await page.locator('[data-plot="'+i+'"]').click();
  assert.ok(await page.locator('.townInfo').isVisible());
  await page.locator('[data-local=hide]').click();
 }
 await page.locator('#ovx').click();
 assert.equal(await page.locator('#town').isVisible(),false);
 assert.deepEqual(errors,[]);
 console.log('PASS camp town');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
