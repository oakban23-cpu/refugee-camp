"""Run with Python Playwright, optionally setting CHROME_BIN."""
from pathlib import Path
import os
from playwright.sync_api import sync_playwright

probe = """
window.testSkillFx=()=>{
 const prev=g, quality=CFGV.vfx, canvas=document.createElement('canvas');
 canvas.width=600;canvas.height=600;
 g=canvas.getContext('2d');
 let count=0;
 try {
  for(const mode of [0,1]){
   CFGV.vfx=mode;
   for(const k of Object.keys(skillTint)){
    for(const p of [0,.05,.3,.6,.92,1]){
     g.reset();g.translate(100,250);g.globalAlpha=.7;
     const f={k,x:0,y:0,r:85,s:2,t:1-p,d:1,a:.2,len:120,by:uid,
       sx:-32,sy:16,pts:[[0,0],[60,-30],[120,5]]};
     drawFx(f);
     const m=g.getTransform();
     if(m.e!==100||m.f!==250||m.a!==1||Math.abs(g.globalAlpha-.7)>.0001||
        g.globalCompositeOperation!=='source-over'||f.t!==1-p)
       throw Error(k+' leaked canvas state at '+p);
     count++;
    }
   }
  }
  if(P9.er)throw Error(P9.er);
  return count
 }finally{g=prev;CFGV.vfx=quality}
};
"""
html = (Path(__file__).resolve().parents[2]/'public/index.html').read_text()
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv('CHROME_BIN'))
    page = browser.new_page()
    page.route('http://localhost:17853/', lambda route: route.fulfill(
        body=html.replace('function drawFx(f){',probe+'function drawFx(f){'),
        content_type='text/html'))
    page.goto('http://localhost:17853/',wait_until='domcontentloaded')
    count = page.evaluate('testSkillFx()')
    assert count==240
    print(count,'skill render checks passed')
    browser.close()
