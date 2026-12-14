"""Exercise the real pickup path and capture a gallery of notifications."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import os
root=Path(__file__).resolve().parents[2]
probe="""window.checkNotice=()=>{
 const assert=(v,k)=>{if(!v)throw Error(k)};
 me.cls='mage';me.stt={};me.lv=10;me.bag=[];me.eq={};me.down=0;aslGet().on=0;CFGV.vfx=0;
 const gear=(r,hp)=>({sl:'a',L:8,r,u:0,st:{hp,mp:.05}});
 const take=it=>pickGear({k:'e',it,t:10,x:me.x,y:me.y});
 take(gear(1,.02));assert(!$('vzs'),'common');
 const first=gear(4,.12);take(first);
 const e=$('vzs');assert(me.eq.a===first&&e.textContent.includes('สวมแล้ว')&&e.textContent.includes(itemName(first)),'auto swap');
 assert(e.classList.contains('still'),'reduced effects');
 window.gallery=[e.cloneNode(true)];
 me.lv=30;const next=gear(6,.22);take(next);next.L=9;
 take({...gear(4,.03),lg:1});assert(VZ3.show.length===2,'queue');
 vz3Next();assert(e.textContent.includes('สูงกว่า')&&e.textContent.includes('Lv8'),'higher snapshot');gallery.push(e.cloneNode(true));
 vz3Next();assert(e.textContent.includes('ต่ำกว่า')&&e.textContent.includes(LGD[1].d),'legend');gallery.push(e.cloneNode(true));
 vz3Next();assert(!VZ3.showing&&!e.classList.contains('on'),'queue end');
 me.bag=Array(MAXBAG).fill(first);take(gear(5,.12));assert(!VZ3.showing,'full');
 document.body.replaceChildren(...gallery);return true
};"""
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.getenv('CHROME_BIN'))
 page=b.new_page()
 html=(root/os.getenv('LOOT_HTML','public/index.html')).read_text().replace('function vz3Show(it){',probe+'function vz3Show(it){')
 page.route('**/*',lambda r:r.fulfill(body=html,content_type='text/html') if r.request.resource_type=='document' else r.abort())
 page.add_init_script('window.requestAnimationFrame=()=>0')
 page.goto('http://localhost:17853/')
 assert page.evaluate('checkNotice()')
 for width,height in [(320,568),(390,844),(667,320),(1440,900)]:
  page.set_viewport_size(dict(width=width,height=height))
  assert page.evaluate("""gallery.every(e=>{const b=e.getBoundingClientRect();return b.left>=0&&b.right<=innerWidth&&b.bottom<=innerHeight&&e.scrollWidth<=e.clientWidth&&getComputedStyle(e).pointerEvents==='none'})""")
 if os.getenv('NOTICE_OUT'):
  page.set_viewport_size(dict(width=408,height=480))
  page.add_style_tag(content='body{display:flex!important;flex-direction:column;gap:22px;align-items:center;justify-content:center;background:#0a1120!important}#vzs{position:relative;transform:none;top:auto;left:auto}')
  page.screenshot(path=os.environ['NOTICE_OUT'])
 print('Rare gear notices passed')
 b.close()
