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
 page.setDefaultTimeout(12000);
 const visit=async lv=>{
  await page.evaluate(n=>openDemo(n),lv);
  await page.waitForFunction(()=>readCamp().p?.arrived);
 };
 const read=()=>page.evaluate(()=>readCamp());
 const click=op=>page.locator('[data-hv='+op+']').first().click();
 await visit(10);
 for(const [width,height] of [[320,620],[390,844],[740,360],[1200,760]]){
  await page.setViewportSize({width,height});
  const boxes=await page.locator('.hmBar>*').evaluateAll(xs=>xs.map(x=>x.getBoundingClientRect().toJSON()));
  assert.equal(boxes.length,3);assert.ok(boxes[0].right<=boxes[1].left&&boxes[1].right<=boxes[2].left&&boxes[2].right<=width);
  await click('menu');
  assert.equal(await page.locator('.hmGrid .campEmblem').count(),12);
  assert.ok(await page.locator('.hmShade .craftCard').evaluate(el=>el.scrollWidth<=el.clientWidth+1));
  assert.ok(await page.locator('.hmGrid button').evaluateAll(bs=>bs.every(b=>b.scrollWidth<=b.clientWidth+1)));
  await click('places');
  assert.equal(await page.locator('[data-go]').count(),10);
  await page.keyboard.press('Escape');
 }
 await page.locator('.hmBar [data-action=collectCamp]').click();
 await page.waitForSelector('.hmToast');
 await page.waitForFunction(()=>window.lastSave!==undefined);
 const c=await page.evaluate(()=>JSON.parse(lastSave).camp);
 assert.deepEqual([c.wood,c.stone,c.reserve],[166,103,0]);
 assert.equal(await page.locator('.hmBar [data-action=collectCamp]').count(),0);
 await click('menu');await click('hunt');await page.waitForSelector('.huntPanel');
 await click('unhunt');await click('menu');await click('battle');
 await page.waitForSelector('.gateCard');await page.locator('[data-fight=back]').click();
 await click('menu');await page.locator('.hmGrid [data-id="9"]').click();
 await page.evaluate(()=>Promise.all(['/camp-icons.webp','/camp-scenes.webp'].map(src=>{
  const img=new Image();img.src=src;return img.decode()
 })));
 for(const tab of [0,6,1,3,4,5,7,8,9,2]){
  await page.locator('.hmNav select').selectOption(String(tab));
  await page.waitForFunction(t=>document.querySelector('#hq.campPage')?.dataset.page===String(t),tab);
  assert.equal(await page.locator('header>.campEmblem').count(),1);
  if(tab===6)assert.equal(await page.locator('canvas.campModel').count(),1)
 }
 await page.waitForFunction(()=>document.querySelector('.hmNav select')?.value==='2');
 await page.locator('[data-action=walk]:visible').click();await page.waitForSelector('.hmBar');
 assert.deepEqual(errors,[]);
 console.log('PASS responsive HUD, menu, harvest, hunt, battle, switch tab and return');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
