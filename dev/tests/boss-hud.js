// CHROME=/path/to/chromium node dev/tests/boss-hud.js
// Render the real composed client with local, unsaved dungeon encounters.
'use strict';
const {chromium}=require('playwright');
const assert=require('node:assert/strict'),path=require('node:path');
const {pageBytes}=require('../../page');
const sizes=[[390,844],[360,780],[320,568],[568,320],[844,390],[768,1024],[1280,720],[412,915]];
(async()=>{
 const html=pageBytes(path.join(__dirname,'../../public/index.html')).toString();
 assert.equal(html.split('bossHud.update();').length,2);
 const browser=await chromium.launch({executablePath:process.env.CHROME,args:['--no-sandbox','--disable-gpu']});
 try{
  const p=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,serviceWorkers:'block'});
  const errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  await p.route('**/*',r=>r.request().resourceType()==='document'?r.fulfill({body:html,contentType:'text/html'}):r.abort());
  await p.addInitScript(()=>{
   localStorage.setItem('refugee_tut','1');localStorage.setItem('refugee_mute','1');
   localStorage.setItem('refugee_wn','v672');
   const raf=window.requestAnimationFrame;
   window.requestAnimationFrame=fn=>fn.name==='loop'?0:raf(fn)
  });
  await p.goto('http://localhost/',{waitUntil:'domcontentloaded'});
  await p.waitForFunction(()=>typeof bossHud==='object',null,{timeout:8000});
  await p.evaluate(()=>{
   $('ttl')?.remove();saveMode='off';pick('archer','','Astra');window.PRO_ON=0;
   stClose();ov.hidden=true;me.lv=99;me.sty={s:145,n:0,a:1,e:1};recalc();bars();
   window.fixture=id=>{
    if(id>=10000)dgMap(id);
    const b=MAPS[id].boss;
    enterMap(id,{x:b.x,y:b.y+110});ov.hidden=true;me.down=0;me.hp=me.mh;me.rsp=0;
    if(isDg()){dg={ph:'boss',w:0,tl:3930,nx:0};MDF.st=HF.st='boss'}
    mons.length=0;spawnBoss();me.x=b.x;me.y=b.y+110;
    me.shield=2;me.shv=100;me.atk=2;
    banner=null;stHud();vz3CSS();vz3HudTick();bfbRender();bars();
    Object.assign(ultSum,{v:2981595,sv:2981595,t:2.59,n:59,col:'#ffc17d',pk:1})
   }
  });
  let count=0;
  for(const compact of [true,false]){
   await p.evaluate(v=>hudcSet(v),compact);
   for(const [width,height] of sizes){
    await p.setViewportSize({width,height});
    await p.waitForTimeout(140);
    const id=count%3===0?83001:count%3===1?85001:2;
    const result=await p.evaluate(id=>{
     window.fixture(id);fitStage();
     const rect=e=>{
      const c=cv.getBoundingClientRect(),r=e.getBoundingClientRect();
      return [(r.left-c.left)*W/c.width,(r.top-c.top)*H/c.height,r.width*W/c.width,r.height*H/c.height]
     };
     const before=rect($('mn'));
     draw();
     const m=mons.find(o=>o.t===3);m.brkU=performance.now()+6000;m.__u60d=6000;m.__u60s=performance.now();
     draw();
     const [x,w,y]=vwBossBar(),bad=[];
     for(const key of ['mn','evt','cht','emb','aud','bfb','hud','stq']){
      const el=$(key);if(!el?.offsetWidth)continue;
      const [l,t,b,h]=rect(el);
      if(l<x+w+3&&l+b>x-3&&t<y+46&&t+h>y-3)bad.push(key)
     }
     if(w<125||x<3||x+w>W-3||y<3||y+46>H)bad.push('outside canvas');
     if(isDg()&&8+hudTY()+dgPillOff()<y+46)bad.push('dungeon timer');
     if(Math.abs(rect($('mn'))[1]-before[1])>1)bad.push('menu jumped');
     me.x=m.x+651;bossHud.update();
     if(bossHud.slot||$('topb').classList.contains('boss-space'))bad.push('space left after exit');
     return {bad,x,w,y,W,H,id,name:BS().n}
    },id);
    if(id===83001)assert.equal(result.name,'ราชาหมาป่าดาว');
    if(id===85001)assert.equal(result.name,'ความหิวของดาว');
    assert.deepEqual(result.bad,[],JSON.stringify({width,height,compact,...result}));count++
   }
  }
  assert.deepEqual(errors,[]);console.log('Boss HP and break gauge passed',count,'viewport and HUD combinations')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
