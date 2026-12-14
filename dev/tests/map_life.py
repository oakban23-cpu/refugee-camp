"""Exercise pond and field layers in the game renderer without a save or network."""
import base64,os
from pathlib import Path
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[2]
probe="""window.landTest=()=>{
const check=(v,s)=>{if(!v)throw Error(s)};
const cv=document.createElement('canvas');cv.width=1280;cv.height=834;
g=cv.getContext('2d');W=1280;H=834;cam.x=cam.y=0;me.cls='mage';me.x=me.y=2600;
const keys=Object.keys(FBN);check(keys.length===8,'ponds');
for(const low of [true,false])for(const hour of [12,23]){
 LOWQ=low;LITEQ=false;window.DNH=hour;CFGV.vfx=1;
 for(const id of Object.keys(FSB).map(Number)){
  if(!MAPS[id])continue;
  curMap=id;fieldDrift(3.1);check(g.getTransform().isIdentity,'map '+id)
 }
}
curMap=2;LOWQ=false;window.DNH=12;FSWM=2;
function render(t){
 const clock=performance.now;
 Object.defineProperty(performance,'now',{value:()=>t*1000,configurable:true});
 g.fillStyle='#121521';g.fillRect(0,0,W,H);
 g.textAlign='center';g.fillStyle='#ffe3aa';g.font='bold 32px "Noto Sans Thai"';g.fillText('แหล่งตกปลา  •  8 ภูมิประเทศ',640,55);
 keys.forEach((b,i)=>{
  const x=166+i%4*316,y=245+Math.floor(i/4)*376,p=shoreColors[b];
  const w={x,y,rx:93,ry:57,ph:1.4+i*.1,b};FSW=[w];
  g.save();g.beginPath();g.roundRect(x-152,y-160,304,360,18);g.clip();
  g.fillStyle=p[0];g.fillRect(x-152,y-160,304,360);landBloom(x,y,195,p[1]+'8a');
  g.save();g.translate(x,y);g.scale(1.15,1.15);g.translate(-x,-y);
  const z=g.getTransform().a;drawTestPond();check(g.getTransform().a===z,'canvas '+b);g.restore();
  check(FSW[0]===w&&w.rx===93&&w.ry===57,'geometry '+b);
  g.fillStyle='#101322b0';g.fillRect(x-152,y+129,304,71);g.textAlign='center';g.fillStyle='#fff3d4';g.font='bold 23px "Noto Sans Thai"';g.fillText(FBN[b][0],x,y+172);g.restore()
 });
 Object.defineProperty(performance,'now',{value:clock,configurable:true});
 return cv.toDataURL()
}
const a=render(1.5);check(a!==render(3),'animation');LOWQ=true;render(4);return a
};"""
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.getenv('CHROME_BIN'))
 page=b.new_page()
 html=(root/os.getenv('LAND_HTML','public/index.html')).read_text().replace('function fieldDrift(t){',probe+'function fieldDrift(t){')
 html=html.replace('function fshDraw(){','function fshDraw(){return drawTestPond()} function drawTestPond(){',1)
 page.route('**/*',lambda r:r.fulfill(body=html,content_type='text/html') if r.request.resource_type=='document' else r.abort())
 page.add_init_script('window.requestAnimationFrame=()=>0')
 page.goto('http://localhost:17853/')
 result=page.evaluate('landTest()')
 if os.getenv('LAND_OUT'):
  Path(os.environ['LAND_OUT']).write_bytes(base64.b64decode(result.split(',')[1]))
 print('Map life checks passed')
 b.close()
