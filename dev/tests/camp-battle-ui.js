'use strict';
const {chromium}=require('playwright'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.join(__dirname,'../..');
(async()=>{
 const html=require('../../page').pageBytes(path.join(root,'public/index.html')).toString().replace("function hqView(msg=''){",`
 window.openDemo=(lv=10)=>{
   Object.assign(me,{cls:'melee',gold:42700,hq:Commander.clean({xp:{0:500,1:650,2:500,3:500},guard:{grid:[0,1,2]},camp:{work:[{hero:3}],levels:lv===1?undefined:[lv,3,3,3,3,3,2,3,3,3],wood:154,stone:97,reserve:6,farmAt:Date.now(),people:{count:9,food:40,mood:85,at:Date.now()}}})});
   Object.assign(HeroCamp,{tab:0,town:true,site:0,film:null,townCam:null});
   document.querySelector('#ttl').style.display='none';document.querySelector('#tabblk')?.style.setProperty('display','none','important');document.querySelector('#ovx').hidden=false;me.x=123;me.y=321;me.slot='test'+lv;me.eq={};me.lv=35;recalc();me.sk=[0,0,0,0,0,0];me.down=0;
   const running=run;run=true;try{$('hqOpen').onclick()}finally{run=running}
   window.chooseClass=cls=>{me.cls=cls;applyBr();recalc()};window.world=()=>[me.x,me.y,me.mp,me.hp,mons.length,hitBuf.length];window.atSite=i=>{const [x,y]=Commander.havenLayout(me.hq.camp.levels).plots[i];Object.assign(HeroCamp.visit,{x,y:y+27,room:null});hqView()};window.balance=()=>[me.gold,me.hq.camp.wood,me.hq.camp.shops.items[6]];window.advance=()=>{HeroCamp.offset+=30000;hqTick()};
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
  if(/^\/(camp|siege)-[a-z-]+\.webp$/.test(p))return route.fulfill({path:path.join(root,'public',p)});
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
 await visit(10);
 const click=op=>page.locator('[data-fight="'+op+'"]').click();
 await page.locator('[data-hv=menu]').click();await page.locator('[data-hv=battle]').click();
 await click('practice');
 const ready=()=>page.waitForFunction(()=>readCamp().p.raid?.field?.spawned);
 await ready();
 const field=()=>page.evaluate(()=>readCamp().p.raid.field);
 const start=await field();
 assert.equal(start.team.filter(a=>a.worker&&a.i===3).length,1);
 assert.ok(start.evac.length>0);
 assert.equal(start.map.plots[6][1],768);
 assert.equal(start.alarm,0);
 assert.doesNotMatch(await page.locator('.frontHud').innerText(),/NaN/);
 await page.keyboard.down('d');await page.waitForTimeout(540);await page.keyboard.up('d');
 assert.ok((await field()).hero.x>start.hero.x);
 await page.locator('[data-cast="0"]').click();
 assert.ok((await field()).hero.mp<start.hero.mp);
 await page.screenshot({path:'/tmp/free-test.png'});
 await page.keyboard.press('Space');
 await click('abort');await click('back');
 assert.equal(await page.evaluate(()=>window.lastSave),undefined);
 assert.equal((await read()).x,123);
 for(const cls of ['mage','archer','assn','sup']){
  await page.evaluate(c=>chooseClass(c),cls);
  const original=await page.evaluate(()=>world());
  await page.locator('[data-hv=menu]').click();await page.locator('[data-hv=battle]').click();await click('practice');await ready();
  await page.waitForFunction(()=>readCamp().p.raid.field.enemies.some(m=>m.x<474));
  await page.keyboard.press('1');
  assert.ok((await field()).hero.mp<original[2],cls);
  await page.keyboard.press('2');await page.waitForTimeout(350);
  await click('abort');await click('back');
  assert.deepEqual(await page.evaluate(()=>world()),original)
 }
 await page.evaluate(()=>chooseClass('melee'));
 console.log('PASS 5 classes and private world state');
 await page.locator('[data-hv=menu]').click();await page.locator('[data-hv=battle]').click();await click('live');
 await ready();
 await page.keyboard.down('d');await page.waitForTimeout(900);await page.keyboard.up('d');
 for(let i=0;i<320;i++){
  if(!await page.locator('.frontHud').count())break;
  if(i%8===0)await page.keyboard.press(String([1,2,3,4][i/8%4]));
  await page.waitForTimeout(350)
 }
 await page.waitForSelector('.gateCard [data-fight=retry]');
 console.log(await page.locator('.gateCard').innerText());
 const {guard:saved,camp}=await page.evaluate(()=>JSON.parse(lastSave));
 assert.equal(camp.work[0].hero,3);
 assert.equal(saved.logs[0].hit||0,camp.ruins);
 if(camp.ruins)assert.match(await page.locator('.gateCard').innerText(),/ซ่อมค่าย/);
 assert.ok(saved.logs[0].front.some(Boolean));assert.equal(saved.pending,1);
 await click('retry');assert.ok(await page.locator('[data-fight=live]').isDisabled());
 await click('back');assert.equal((await read()).p.y,524);
 assert.deepEqual(errors,[]);await page.close();
 console.log('PASS free movement, native skills, practice, save, cooldown and return');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
