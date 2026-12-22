'use strict';
const {chromium}=require('playwright'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.join(__dirname,'../..');
(async()=>{
 const html=require('../../page').pageBytes(path.join(root,'public/index.html')).toString().replace("function hqView(msg=''){",`
 window.openDemo=(lv=10)=>{
   Object.assign(me,{cls:'melee',gold:42700,hq:Commander.clean({xp:{0:0,1:10},camp:{levels:lv===1?undefined:[lv,3,3,3,3,3,2,3,3,3],wood:154,stone:97,reserve:6,farmAt:Date.now(),people:{count:9,food:40,mood:85,at:Date.now()}}})});
   Object.assign(HeroCamp,{tab:0,town:true,site:0,film:null,townCam:null});
   ov.hidden=false;ov.dataset.k='commander';hqView()
 };
 function hqView(msg=''){`);
 const browser=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/chromium',args:['--no-sandbox']});
 try{
 const page=await browser.newPage({viewport:{width:390,height:844}});
 const errors=[];
 page.on('pageerror',e=>{errors.push(e.message);console.error(e.stack.slice(0,420))});
 await page.route('**/*',route=>{
  const p=new URL(route.request().url()).pathname;
  if(p==='/')return route.fulfill({body:html,contentType:'text/html'});
  if(/^\/camp-[a-z-]+\.webp$/.test(p))return route.fulfill({path:path.join(root,'public',p)});
  return route.abort()
 });
 await page.goto('http://localhost/',{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>window.openDemo!==undefined,null,{timeout:5000});
 await page.evaluate(()=>openDemo());
 await page.addStyleTag({content:'#stage{position:fixed!important;inset:0!important;width:100%!important;height:100%!important;transform:none!important}#stage>:not(#ov):not(#ovx),#ttl,#tabblk{display:none!important}#ov{z-index:99999!important}'});
 await page.waitForTimeout(800);
 console.log(await page.locator('#town').boundingBox());
 await page.screenshot({path:'/tmp/town-mobile.png'});
 assert.equal(await page.locator('.plot').count(),10);
 await page.setViewportSize({width:960,height:800});
 await page.waitForTimeout(350);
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
 assert.deepEqual(errors,[]);
 console.log('PASS camp town');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
