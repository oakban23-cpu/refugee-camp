"""Check inventory identities, simulated forge outcomes and local aura rendering offline."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import os,base64
root=Path(__file__).resolve().parents[2]
probe="""window.loadPack=()=>{
 me.cls='mage';me.lv=65;me.stt={};me.inv={};me.eq={};me.down=0;LOWQ=false;LITEQ=0;CFGV.vfx=1;
 me.bag=Array.from({length:15},(_,i)=>genItem(8,SLOTS[i%5],i%7,i%7));
 me.bag[7].lg=1;me.bag[7].r=4;me.bag[5].u=18;me.bag[6].lk=1;
 window.before=JSON.stringify(me.bag);window.unchanged=()=>before===JSON.stringify(me.bag);
 ov.hidden=false;gearUI()
};
window.sampleGear=()=>{
 const check=(v,k)=>{if(!v)throw Error(k)},out=document.createElement('canvas');
 out.width=1080;out.height=740;const ctx=out.getContext('2d');
 ctx.fillStyle='#101828';ctx.fillRect(0,0,1080,740);
 function label(x,y,text){ctx.fillStyle='#ffe5bf';ctx.font='bold 19px system-ui';ctx.textAlign='center';ctx.fillText(text,x,y)}
 const prev=g;g=ctx;
 for(let i=0;i<3;i++){
  const eq={};for(const sl of SLOTS){eq[sl]=genItem(10,sl,4+i,4+i);eq[sl].u=[5,15,25][i];if(i===2)eq[sl].ss=1}
  const state=JSON.stringify(eq);
  ctx.save();ctx.translate(180+360*i,145);ctx.scale(2.95,2.95);
  gearSigil(0,0,eq,2);drawChar(0,0,'mage',1,0,lkc(eq.h),2,lkc(eq.b),lkc(eq.w),lkc(eq.a),0,0,eq);
  ctx.restore();check(JSON.stringify(eq)===state,'equipment changed');
  label(180+i*360,255,['Relic  +5','Ancient  +15','Cosmic  +25  ·  เซ็ต 5 ชิ้น'][i])
 }
 g=prev;smSel='bag:0';fgOpen();const cv=$('fgx').querySelector('canvas');
 const keys=['ok','great','prot','fail','down','break'];
 for(const [i,k] of keys.entries()){
  const u=[5,5,10,5,10,20][i],it=genItem(10,'a',6,6);it.u=u;
  me.bag=[it];me.gold=1e8;me.inv={s1:99,s2:99,s3:99,ps:1};smProt=k==='prot';smSel='bag:0';
  const cost=upCost(it),rate=fgRate(u,0),random=Math.random;
  const rolls=[i<2?0:.999,k==='great'||k==='break'?0:.99];
  let R;try{Math.random=()=>rolls.shift()??.5;R=fgDo(0)}finally{Math.random=random}
  check(R.k===k&&R.rate===rate&&me.gold===1e8-cost,'forge '+k);
  const state=()=>JSON.stringify([me.bag,me.inv,me.gold,me.fg]),old=state();
  FG.ph='res';FG.t0=0;FG.res=R;fgDraw(280);check(state()===old,'double charge');
  const x=i%3*360,y=275+Math.floor(i/3)*230;
  ctx.drawImage(cv,x,y);ctx.fillStyle="#16141f";ctx.beginPath();ctx.arc(x+180,y+84,24,0,7);ctx.fill();label(x+180,y+93,['+6','+7','+10','+5','+9','×'][i]);
  label(x+180,y+209,['สำเร็จ','สำเร็จสองขั้น','หินป้องกัน','พลาด','ลดระดับ','แตกสลาย'][i])
 }
 const v=document.createElement('canvas');g=v.getContext('2d');const eq={a:{r:6,u:15}};
 CFGV.vfx=0;gearSigil(60,60,eq,2);forgeHalo(g,.3);
 check(!g.getImageData(0,0,300,150).data.some(Boolean),'off');
 CFGV.vfx=1;LOWQ=true;gearSigil(60,60,eq,2);check(g.getImageData(0,0,300,150).data.some(Boolean),'low');g=prev;
 return out.toDataURL()
};"""
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.getenv('CHROME_BIN'))
 page=b.new_page(viewport={'width':390,'height':844})
 html=(root/os.getenv('GEAR_HTML','public/index.html')).read_text().replace('function gearUI(msg){',probe+'function gearUI(msg){')
 page.route('**/*',lambda r:r.fulfill(body=html,content_type='text/html') if r.request.resource_type=='document' else r.abort())
 page.add_init_script('window.requestAnimationFrame=()=>0')
 page.goto('http://localhost:17853/')
 page.wait_for_timeout(2300)
 page.evaluate('loadPack()')
 page.add_style_tag(content='#ttl,#cs{display:none!important}')
 def order(k,v):
  page.evaluate("""([k,v])=>{const el=document.querySelector('.packOrder [data-order='+k+']');el.value=v;el.dispatchEvent(new Event('change',{bubbles:true}))}""",[k,v])
  return page.locator('[data-gp^="bag:"]').evaluate_all('els=>els.map(e=>e.dataset.gp)')
 assert order('rank','7')==['bag:7']
 assert set(order('rank','6'))=={'bag:6','bag:13'}
 order('rank','all')
 assert order('sort','up')[0]=='bag:5'
 assert order('sort','rare')[0]=='bag:7'
 assert page.evaluate('unchanged()')
 if os.getenv('PREVIEW'):
  page.locator('.packOrder').evaluate('e=>e.parentElement.scrollIntoView()')
  page.wait_for_timeout(300)
  page.screenshot(path=str(root/'dev/art/pack-gear.png'))
 data=page.evaluate('sampleGear()')
 if os.getenv('PREVIEW'):(root/'dev/art/forge-gear.png').write_bytes(base64.b64decode(data.split(',')[1]))
 print('Inventory, forge and aura passed')
 b.close()
