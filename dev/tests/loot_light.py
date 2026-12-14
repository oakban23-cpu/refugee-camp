"""Offline drop, pickup and graphics checks with optional preview."""
from pathlib import Path
import os,subprocess,base64
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[2]
probe="""window.lootCheck=()=>{
 const assert=(v,k)=>{if(!v)throw Error(k)};
 const c=document.createElement('canvas');c.width=1120;c.height=800;g=c.getContext('2d');
 cam.x=cam.y=0;W=640;H=480;me.cls='mage';me.x=185;me.y=380;me.lv=65;me.down=0;curMap=1;CFGV.vfx=1;
 let now=5000;Object.defineProperty(performance,'now',{value:()=>now,configurable:true});
 const d={x:30,y:380,k:'e',rm:2,t:30,L:1};drops=[d];pickup(.05);
 const it=d.it;assert(it&&it.r>=2&&lootResolve(d)===it,'stable roll');
 aslGet().on=0;me.bag=Array(MAXBAG).fill(it);d.pf=1;pickup(.2);pickup(.02);
 assert(d.x===me.x&&d.t>0&&!lootFlashes.length,'pet / full');
 me.bag=[];pickup(.02);assert(!drops.length&&lootFlashes.length===1&&lootFlashes[0].c===lootColor(it.r),'pickup');
 now+=600;lootDrawFlashes();assert(!lootFlashes.length,'expiry');
 me.inv.hp=POTMAX;drops=[{x:me.x,y:me.y,k:'hp',t:10}];pickup(.01);assert(!lootFlashes.length,'full potions');
 for(let i=0;i<20;i++)lootFlash('#ffffff');assert(lootFlashes.length===12,'limit');
 curMap++;lootDrawFlashes();assert(!lootFlashes.length,'map change');
 const all=Array.from({length:8},(_,r)=>({k:'e',it:{r:Math.min(6,r)},lg:r===7,_snd:1,t:25,x:80+160*(r%4),y:174+220*(r>>2)}));
 drops=all;CFGV.vfx=0;lootFlash('#fff');vz3Beams();assert(!lootFlashes.length&&!g.getImageData(0,0,c.width,c.height).data.some(Boolean),'off');
 CFGV.vfx=1;LOWQ=true;vz3Beams();assert(g.getImageData(0,0,c.width,c.height).data.some(Boolean),'low');
 LOWQ=false;LITEQ=0;fxs=[];g.scale(1.75,1.75);
 window.lootFrame=i=>{
  now=5000+i*50;g.fillStyle='#080e19';g.fillRect(0,0,640,460);
  for(const [r,o] of all.entries()){
   const {x,y}=o,col=lootColor(r);
   g.fillStyle='#111d30';g.beginPath();g.roundRect(x-75,y-164,150,212,9);g.fill();
   landBloom(x,y-34,75,col+'30');landOval(x,y+3,40,9,'#070e1b');
   g.fillStyle=col;g.textAlign='center';g.font='bold 13px sans-serif';g.fillText(r===7?'Legendary':RNE[r],x,y+30);
   if(i===68){me.x=x;me.y=y+6;lootFlash(col,r)}
  }
  drops=i<68?all:[];vz3Beams();
  for(const o of drops)lootChest(o,o.y-5-3*Math.sin(now*.003+o.x));
  lootDrawFlashes();return c.toDataURL('image/jpeg',.95)
 };
 return true
};"""
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.getenv('CHROME_BIN'))
 page=b.new_page()
 html=(root/os.getenv('LOOT_HTML','public/index.html')).read_text().replace('function vz3Beams(){',probe+'function vz3Beams(){')
 page.route('**/*',lambda r:r.fulfill(body=html,content_type='text/html') if r.request.resource_type=='document' else r.abort())
 page.add_init_script('window.requestAnimationFrame=()=>0')
 page.goto('http://localhost:17853/')
 page.wait_for_timeout(850)
 assert page.evaluate('lootCheck()')
 print('Loot passed')
 if os.getenv('LOOT_OUT'):
  path=Path(os.environ['LOOT_OUT'])
  f=subprocess.Popen('ffmpeg -loglevel error -y -f image2pipe -vcodec mjpeg -r 20 -i - -c:v libx264 -pix_fmt yuv420p -crf 20 -movflags +faststart'.split()+[str(path.with_suffix('.mp4'))],stdin=subprocess.PIPE)
  for i in range(80):
   data=base64.b64decode(page.evaluate('i=>lootFrame(i)',i).split(',')[1])
   if i==13:path.with_suffix('.jpg').write_bytes(data)
   f.stdin.write(data)
  f.stdin.close()
  assert f.wait()==0
 b.close()
