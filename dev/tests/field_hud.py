"""Exercise the game HUD in Chromium with an isolated local server and save directory."""
import os
import socket
import subprocess
import tempfile
import time
import urllib.request
from pathlib import Path

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[2]
PREVIEW = os.getenv("HUD_PREVIEW")
TOUCH = not os.getenv("HUD_MOUSE")
SIZES = [(390, 844), (320, 568), (360, 740), (568, 320), (844, 390), (1280, 800)]

SETUP = """()=>{
 $('ttl')?.remove();
 localStorage.setItem('refugee_tut','1');
 localStorage.setItem('refugee_wn','v672');
 pick('mage','','Astra');
 window.PRO_ON=0;
 $('procv')?.remove();
 ov.hidden=true;
 let n=0;
 while(SD.on && n++<80)stNext();
 stClose();
 me.sty={s:145,n:0,a:1,e:1};
 me.cls2=1;me.rb=1;gmSetLv(85);
 me.mts=[1];me.mt=1;me.inv.hp=8;me.inv.mp=6;
 enterMap(1,{x:1600,y:1700});
 ov.hidden=true;banner=null;
 stHud();bars();
 return !!(run && s6Open())
}"""

LAYOUT = """()=>{
 const issues=[];
 const rect=e=>e.getBoundingClientRect();
 const buttons=[...document.querySelectorAll('#sk>button')];
 const targets=buttons.concat(['#mn','#evt','#cht','#emb','#stq .sqx','#stq .sqb','#rnq']
     .map(s=>document.querySelector(s)));
 for(const e of targets){
  if(!e){issues.push('missing control');continue}
  const r=rect(e),name=e.id||e.className;
  if(!r.width || r.left<-.5 || r.right>innerWidth+.5 || r.top<-.5 || r.bottom>innerHeight+.5)
   issues.push([name,'outside',r.toJSON()]);
  const hit=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);
  if(!e.contains(hit))issues.push([name,'covered by',hit?.id||hit?.tagName])
 }
 for(let i=0;i<buttons.length;i++)for(let j=0;j<i;j++){
  const a=rect(buttons[i]),b=rect(buttons[j]);
  if(Math.hypot(a.x+a.width/2-b.x-b.width/2,a.y+a.height/2-b.y-b.height/2)<(a.width+b.width)/2-.1)
   issues.push(['overlap',buttons[i].id,buttons[j].id])
 }
 return issues
}"""

STATES = """()=>{
 const check=(v,key)=>{if(!v)throw Error(key)};
 me.hp=me.mh/4;me.mp=0;me.sk[1]=4;bars();
 check($('hud').classList.contains('danger'),'25% HP');
 check($('s5').title===skName(5) && $('s4').title===skName(4),'late skill names');
 const k=SGK.find(k=>sgOk('blood',k));
 check(k!=null,'usable blood rune');
 const link=sgSt().l;
 link[k]=['blood'];
 check(!fieldCost(k).dry && fieldCost(k).label.includes('%'),'health cost');
 me.hp=1;check(fieldCost(k).dry,'insufficient health');
 delete link[k];check(fieldCost(k).dry,'insufficient MP');
 me.hp=me.mh;bars();
 check(!$('hud').classList.contains('danger'),'recovery');
 check($('rnq').classList.contains('min'),'rune guide starts collapsed');
 $('topb').classList.add('vzmin');
 $('rnq').click();
 check(!$('rnq').classList.contains('min'),'open rune guide');
 $('rnq').querySelector('[data-rqx]').click();
 check($('rnq').classList.contains('min'),'close rune guide');
 $('stq').querySelector('[data-sqx]').dispatchEvent(new MouseEvent('click',{bubbles:true}));
 check($('stq').classList.contains('min'),'collapse story');
 $('stq').click();
 check($('stq').querySelector('.chapter')?.textContent.includes('ภาค 6'),'expand story');
 $('stq').click();
 check(AQ?.src==='st','auto start');
 aqStep(.04,CL[me.cls]);
 check(AQ?.route?.map===curMap && AQ.remaining>0,'auto route');
 const draw=()=>{const ctx=document.createElement('canvas').getContext('2d');
  ctx.canvas.width=ctx.canvas.height=96;
  fieldCompass(16,16,64/WW,ctx);
  return ctx.getImageData(0,0,96,96).data.filter((v,i)=>i%4===3&&v>0).length};
 const active=draw(),leg=AQ.route;
 AQ.route={x:me.x,y:me.y,map:curMap};
 const close=draw();
 AQ.route=leg;
 hpinSet(0);$('topb').classList.add('vzmin');
 $('stq').click();
 check(!AQ && draw()<Math.min(active,close),'stop auto and clear destination');
}"""

def run(url, exercise=None):
    source = (ROOT / os.getenv('HUD_HTML', 'public/index.html')).read_text()
    errors = []
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=os.getenv('CHROME_BIN'),args=['--disable-gpu'])
        page = browser.new_page(viewport={'width':390,'height':844},has_touch=TOUCH,is_mobile=TOUCH)
        def handle(route):
            if route.request.resource_type == 'document':
                route.fulfill(body=source,content_type='text/html')
            elif route.request.url.startswith(url) and route.request.resource_type != 'media':
                route.continue_()
            else:
                route.abort()
        page.route('**/*',handle)
        page.on('pageerror',lambda e:errors.append(str(e)[:160]))
        page.add_init_script('const raf=requestAnimationFrame;window.requestAnimationFrame=cb=>setTimeout(()=>raf(cb),100)')
        page.goto(url)
        page.wait_for_timeout(2200)
        assert page.evaluate(SETUP)
        if PREVIEW:
            Path(PREVIEW).mkdir(parents=True,exist_ok=True)
        page.add_style_tag(content='#tipc{display:none!important}')
        page.wait_for_timeout(1800)
        if exercise:
            exercise(page)
            browser.close()
            assert not errors,errors
            return
        for compact in (True,False):
            page.evaluate('(value)=>hudcSet(value)',compact)
            for w,h in SIZES:
                page.set_viewport_size({'width':w,'height':h})
                page.evaluate('()=>{fitStage();banner=null}')
                page.wait_for_timeout(350)
                issues=page.evaluate(LAYOUT)
                print('compact' if compact else 'full',w,h,issues or 'OK',flush=True)
                if issues:errors.append((w,h,issues))
                if PREVIEW and compact and w in (390,1280):
                    page.wait_for_timeout(3100 if w==390 else 1100)
                    page.evaluate("""()=>{hpinSet(1);me.xp=94500;me.hp=me.mh*.74;me.mp=me.mm*.65;
                        me.sk[1]=4;me.sk[2]=9;banner=null;fxs.length=0;dn.length=0;bars()}""")
                    page.wait_for_timeout(300)
                    page.screenshot(path=str(Path(PREVIEW)/f'hud-{w}.jpg'),quality=95)
                    page.evaluate('()=>hpinSet(0)')
        page.set_viewport_size({'width':390,'height':844})
        page.evaluate('()=>hudcSet(true)')
        page.wait_for_timeout(350)
        page.evaluate(STATES)
        page.wait_for_function("()=> $('s1').classList.contains('cooling') && $('s0').classList.contains('dry')",timeout=3000)
        page.evaluate("()=>{me.sk[1]=0;me.mp=me.mm}")
        page.wait_for_function("()=> !$('s1').classList.contains('cooling') && !$('s0').classList.contains('dry')",timeout=3000)
        if PREVIEW:
            page.evaluate('''()=>{me.hp=me.mh*.66;me.mp=me.mm*.47;me.sk[2]=9;me.sk[1]=4;
                me.x=1590;me.y=650;hpinSet(1);aqStart('st');banner=null;bars()}''')
            page.wait_for_function('()=>AQ?.route && AQ.remaining>0',timeout=3000)
            page.wait_for_timeout(275)
            page.screenshot(path=str(Path(PREVIEW)/'hud-auto.jpg'),quality=95)
            # Render a repeatable cluster of hits and loot with the game's own combat effects.
            page.evaluate("""()=>{aqStop();enterMap(1,{x:1660,y:1940});ov.hidden=true;hpinSet(0);
              me.hp=me.mh*.6;me.mp=me.mm*.45;bars()}""")
            page.wait_for_timeout(800)
            page.evaluate("""()=>{
              const {x,y}=me;
              dn.length=0;LFD.length=0;fxs.length=0;banner=null;FV.mk=[];
              const mob={x:x+49,y:y+6,id:214,t:0,hp:999999,mh:999999};
              addHit(mob,1284,1,1,'frost');
              addHit({...mob,x:x-48,id:215},549,0,1,'frost');
              addHit({...mob,x:x+57,id:216},348,0,0,'fire');
              const notice=(v,n,s=0,col)=>dn.push({x,y:y-n,v,t:1.4,d0:1.4,s,col});
              fvCall('สังหารหมู่ ×9!',true);
              notice('คอมโบ ×2',65,2,'#ffd84a');notice('+125 HP',41);
              notice('+ยา HP',40);notice('+125 ทอง',40);notice('+90 XP',40);notice('+52 XP',40);
              me.sk[0]=1.5;me.sk[2]=8;me.sk[4]=4
            }""")
            page.wait_for_timeout(420)
            page.screenshot(path=str(Path(PREVIEW)/'hud-fight.jpg'),quality=95)
        menu=page.locator('#mn')
        if TOUCH:
            menu.tap(timeout=3000)
        else:
            menu.click(timeout=3000)
        assert page.locator('#mnp').is_visible()
        browser.close()
    assert not errors,errors
    print('HUD interactions, resource states and minimap OK')

def local_test(exercise=None):
    with tempfile.TemporaryDirectory() as tmp, socket.socket() as sock:
        sock.bind(('127.0.0.1',0))
        port=str(sock.getsockname()[1])
        sock.close()
        url=f'http://localhost:{port}/'
        proc=subprocess.Popen(['node','server.js'],cwd=ROOT,env=dict(os.environ,PORT=port,DATA_DIR=tmp),
                              stdout=subprocess.DEVNULL)
        try:
            for attempt in range(60):
                try:
                    with urllib.request.urlopen(url+'health',timeout=1):
                        break
                except OSError:
                    time.sleep(.1)
            else:
                raise RuntimeError('local server failed to start')
            run(url,exercise)
        finally:
            proc.terminate()
            proc.wait(timeout=5)


if __name__=='__main__':
    local_test()
