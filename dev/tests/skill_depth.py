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
  const original=fxs,oldPF=GPV.pf,oldEq=me.eq,oldSel=gsel;
  try{
   CFGV.vfx=1;
   const fx={k:'frost',x:0,y:0,r:75,s:1,t:.65,d:1,by:uid};
   fxs=Array.from({length:80},(_,i)=>({...fx,by:i===0?uid:'remote'}));
   window.budgetCalls=window.accentCalls=0;
   renderFxLayer(false);renderFxLayer(true);
   if(window.budgetCalls!==1||window.accentCalls!==1||fxLayerActive)
    throw Error('crowd budget '+window.budgetCalls+' accents '+window.accentCalls);
   CFGV.vfx=0;renderFxLayer(false);
   if(window.accentCalls!==1)throw Error('disabled accents still drawn');
   GPV.pf=Object.keys(WDRM)[0];gsel=null;me.eq={h:{u:4},a:{u:7},b:{u:10}};
   const look=gpvLook();
   if(!GPV.pf||look.gear.h.u!==4||look.gear.a.u!==7||look.gear.b.u!==10)
    throw Error('wardrobe preview lost upgrade levels');
  }finally{fxs=original;GPV.pf=oldPF;me.eq=oldEq;gsel=oldSel}
  if(P9.er)throw Error(P9.er);
  return count
 }finally{g=prev;CFGV.vfx=quality}
};
"""
html = (Path(__file__).resolve().parents[2]/'public/index.html').read_text()
html = html.replace('function v33Bud(){', 'function v33Bud(){window.budgetCalls++;')
html = html.replace('const lite=quality<1||fxs.length>25', 'window.accentCalls++;const lite=quality<1||fxs.length>25')
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv('CHROME_BIN'))
    page = browser.new_page()
    page.route('http://localhost:17853/', lambda route: route.fulfill(
        body=html.replace('function drawFx(f){',probe+'function drawFx(f){'),
        content_type='text/html'))
    page.goto('http://localhost:17853/',wait_until='domcontentloaded')
    count = page.evaluate('testSkillFx()')
    assert count==240
    print(count,'skill render checks plus crowd and wardrobe checks passed')
    browser.close()
