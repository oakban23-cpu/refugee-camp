import os
from pathlib import Path
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[2]
probe="""window.demoBag=()=>{
 me.cls='melee';me.lv=15;me.eq={w:genItem(1,'w',0,0)};
 me.bag=['a','h','b','w','a','b'].map((k,i)=>genItem(3,k,i%5,i%5));
 me.bag[2].lk=1;me.bag[4].ss=1;me.bag[4].r=4;
 ov.hidden=false;gearUI();drawGearPreview2();window.sel=()=>gsel
};
window.checkPreview=()=>{
 const c=document.getElementById('gpv'),old=LOWQ;
 try{
  LOWQ=true;
  c._previewAt=performance.now()-100;
  drawGearPreview2();
  const stamp=c._previewAt;
  drawGearPreview2();
  if(c._previewAt!==stamp)throw Error('low quality redraw was not capped');
  c.style.transform='translateY(-4000px)';
  c._previewAt=0;
  drawGearPreview2();
  if(c._previewAt!==0)throw Error('offscreen preview was redrawn')
 }finally{LOWQ=old;c.style.transform=''}
};
window.testField=()=>{
const old=g,v=document.createElement('canvas'),before=curMap,lo=LOWQ;
v.width=1000;v.height=420;g=v.getContext('2d');
try{
for(const low of [true,false]){
LOWQ=low;
g.fillStyle='#252338';g.fillRect(0,0,1000,420);
for(let i=1;i<=13;i++){curMap=i;fieldDrift(2.5)}
curMap=1;
for(let i=0;i<5;i++){
 g.save();g.setTransform(3,0,0,3,90+i*183,330);
 const c=['melee','archer','mage','assn','sup'][i];
 drawChar(0,0,c,1,1.45,0,2,0,0,0,0,.48);g.restore()
}
for(let i=0;i<4;i++){
 g.save();g.setTransform(i===3?1.5:2.8,0,0,i===3?1.5:2.8,100+i*240,138);
 const m={id:i+1,x:0,y:0,t:i,fx:1,hp:90,mh:100};
 if(i===3)drawBossAnim(m,1.8,0,.5,false);else drawMonAnim(m,1.8,0);
 g.restore()
}
}
for(const c of ['melee','archer','mage','assn','sup']){
 for(const ty of ['raise','pray','draw','thrust','slam']){
  const prior=CHA;
  try{CHA={mv:1,fx:1,pace:.8,cast:{ty,p:.52}};g.save();g.translate(-1500,-1500);drawChar(0,0,c,1,1,0,1,0,0,0,0,.42);g.restore()}finally{CHA=prior}
 }
}
return true
}finally{curMap=before;LOWQ=lo;g=old}
};
"""
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.getenv('CHROME_BIN'),args=['--no-sandbox'])
 a=b.new_page(viewport={'width':390,'height':844},is_mobile=True,has_touch=True)
 errors=[];a.on('pageerror',lambda e:errors.append(str(e)))
 html=(root/'public/index.html').read_text().replace('function gearUI(msg){',probe+'function gearUI(msg){')
 a.route('**/*',lambda r:r.fulfill(body=html,content_type='text/html') if r.request.resource_type=='document' else r.abort())
 a.goto('http://localhost:17853/')
 a.wait_for_timeout(2700)
 a.evaluate('testField()')
 a.evaluate('demoBag()')
 a.add_style_tag(content='#ttl,#cs{display:none!important}')
 a.wait_for_timeout(250)
 a.locator('#gpv').scroll_into_view_if_needed()
 a.evaluate('checkPreview()')
 a.set_default_timeout(2500)
 for width,height in [(390,844),(360,740),(844,390)]:
  a.set_viewport_size({'width':width,'height':height})
  a.wait_for_timeout(150)
  for key,expected in [('set',['bag:4']),('lock',['bag:2']),('all',None),('better',None)]:
   a.locator('[data-packview='+key+']').click()
   got=a.locator('[data-gp^="bag:"]').evaluate_all('els=>els.map(e=>e.dataset.gp)')
   if expected: assert got==expected,got
   if key=='all': assert len(got)==6
   if key=='better': assert 'bag:2' in got
   assert a.locator('.packBar').evaluate('e=>e.scrollWidth<=e.clientWidth+1')
  a.locator('[data-packview=lock]').click()
  a.locator('[data-gp="bag:2"]').click()
  assert a.evaluate('sel()')=='bag:2'
  a.locator('[data-gwx="1"].gwx').click()
  a.locator('[data-packview=all]').click()
  a.locator('[data-gs=w]').click()
  assert a.locator('[data-gp^="bag:"]').count()==1
  a.locator('[data-gs=all]').click()
  print(width,height,'passed')
 assert not errors,errors
 b.close()
