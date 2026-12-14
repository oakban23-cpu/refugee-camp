from playwright.sync_api import sync_playwright
import os,base64
from pathlib import Path
root=Path(__file__).resolve().parents[2]
probe=r"""window.preview=()=>{
Object.defineProperty(performance,"now",{value:()=>2000,configurable:true});
const old=g,eq=me.eq,cls=me.cls,wdr=me.wdr,cv=document.createElement('canvas'),out=document.createElement('canvas');
cv.width=cv.height=200;out.width=1000;out.height=1200;
const ctx=out.getContext('2d');ctx.fillStyle='#232338';ctx.fillRect(0,0,1000,1200);
g=cv.getContext('2d',{willReadFrequently:true});me.wdr=null;
let n=0,errors=[];
try{
['melee','archer','mage','assn','sup'].forEach((c,i)=>{
me.cls=c;
for(let f of [1,-1]){
function test(slots,r,ss,u,row){
me.eq={};for(const sl of slots)me.eq[sl]={sl,r,ss,u:typeof u==="number"?u:u[sl],L:20,st:{}};
let v=[...'hbwa'].map(k=>myLk(k));
g.reset();g.setTransform(2.6,0,0,2.6,100,140);
drawChar(0,0,c,f,f===1?0:1.5,v[0],2,v[1],v[2],v[3],0,0,me.eq);
if(row>=0&&f===1)ctx.drawImage(cv,i*200,row*200);
n++;return cv.toDataURL()
}
for(let r=0;r<=6;r++){
 for(const sl of ['h','a','b','hbwa']){
  const pictures=[0,4,7,10].map(u=>test(sl,r,0,u,-1))
  if(new Set(pictures).size!==4)errors.push([c,f,r,sl,'glint'])
 }
 test('hbwa',r,0,{h:4,a:7,b:10,w:10},-1)
}
let base=test('',0,0,0,0);
for(let [j,sl] of ['h','b','w','a','hbwa'].entries()){
let a=test(sl,3,0,0,j===4?1:-1),b=test(sl,4,0,7,j===4?2:-1);
if(a===base||b===a)errors.push([c,f,sl,'same']);
for(let ss=1;ss<=6;ss++)test(sl,4,ss,7,j===4&&ss>=4?ss-1:-1);
if(test('',0,0,0,-1)!==base)errors.push([c,f,sl,'restore'])
}
}
});if(n!==1650||errors.length||HM.err||BTV.err||AL.err)throw Error(JSON.stringify({n,errors,hm:HM.err,bt:BTV.err,al:AL.err}));return out.toDataURL()
}finally{delete performance.now;g=old;me.eq=eq;me.cls=cls;me.wdr=wdr}
};
"""
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.getenv('CHROME_BIN'),args=['--no-sandbox'])
 a=b.new_page(viewport={'width':1150,'height':340})
 a.on('console',lambda m:print(m.text[:450]) if m.text.startswith('{') else None)
 a.on('pageerror',lambda e:print(str(e)[:100]))
 def route(r):
  s=(root/'public/index.html').read_text().replace('function drawChar(x,',probe+'function drawChar(x,')
  r.fulfill(body=s,content_type='text/html')
 a.route('http://localhost:17853/',route)
 a.goto('http://localhost:17853/',wait_until='domcontentloaded')
 a.wait_for_timeout(800)
 (root/'dev/art/equipment-25d.png').write_bytes(base64.b64decode(a.evaluate('preview()').split(',')[1]))
 print('1650 render checks passed')
