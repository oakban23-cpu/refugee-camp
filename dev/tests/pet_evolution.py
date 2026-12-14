"""Offline checks and optional gallery rendered from the actual game canvas."""
from pathlib import Path
import os,base64
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[2]
probe="""window.petCheck=()=>{
const check=(x,m)=>{if(!x)throw Error(m)};
const cv=document.createElement('canvas');cv.width=1620;cv.height=1140;
const old=g;g=cv.getContext('2d');
me.cls='melee';me.pets=Array.from({length:15},(_,i)=>i+1);me.pet=6;me.ptx={};
check(PT_N===15,'count');
for(const [xp,stage] of [[0,1],[809,1],[810,2],[3609,2],[3610,3]]){
 me.ptx[6]=xp;check(petStage(vpLv(6))===stage,'stage '+xp);
 check(Math.abs(petV('dm')-.05*(1+(vpLv(6)-1)*.05))<1e-6,'buff');
}
me.ptx[6]=809;vpGain(6,1);check(vpLv(6)===10&&banner.s.includes('วิวัฒนาการ'),'level up');
me.ptx[6]=3609;vpGain(6,1);check(vpLv(6)===20&&banner.s.includes('ร่างสมบูรณ์'),'level cap');
const q0=LOWQ;
for(const q of [true,false]){
 LOWQ=q;
 for(const id of me.pets)for(let stage=1;stage<=3;stage++)for(const mode of [0,1,2]){
  drawPetForm(id,180,210,mode===1?-1:1,mode+.5,mode===1,4,false,stage,mode===2);
  check(g.getTransform().isIdentity,'transform '+id);
 }
}
LOWQ=false;
g.fillStyle='#101123';g.fillRect(0,0,1620,1140);
g.textAlign='center';
function label(x,y,txt,size,color){g.fillStyle=color;g.font='bold '+size+'px "Noto Sans Thai", sans-serif';g.fillText(txt,x,y)}
label(810,54,'วิวัฒนาการสัตว์เลี้ยง   •   15 สายพันธุ์',34,'#ffe1a1');
for(const id of me.pets){
 const x=18+530*Math.floor((id-1)/5),y=116+(id-1)%5*202;
 g.fillStyle='#202239';g.beginPath();g.roundRect(x,y,520,194,18);g.fill();
 label(x+260,y+34,PETS[id].n,24,petHues[id]);
 const icons=new Set();
 for(let s=1;s<=3;s++){
  const cx=x+86+(s-1)*174;
  if((id-1)%5===0)label(cx,98,petForms[s]+'  Lv '+[0,1,10,20][s],18,'#f2e8df');
  drawPetForm(id,cx,y+119+(PETS[id].fly?15:id===14?12:8)*3.05,1,.9,0,3.05,false,s);
  icons.add(petIcon(id,s))
 }
 check(icons.size===3,'unique icons '+id)
}
check(!PTV.err,PTV.err);
LOWQ=q0;g=old;petUI();check(ov.querySelector('[data-evolution="3"] img'),'preview');
return cv.toDataURL()
};"""
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.getenv('CHROME_BIN'))
 page=b.new_page(viewport={'width':360,'height':740})
 html=(root/os.getenv('PET_HTML','public/index.html')).read_text().replace('function drawPets(){',probe+'function drawPets(){')
 page.route('**/*',lambda r:r.fulfill(body=html,content_type='text/html') if r.request.resource_type=='document' else r.abort())
 page.on('pageerror',lambda e:print(str(e)[:200]))
 page.goto('http://localhost:17853/')
 image=page.evaluate('petCheck()')
 if os.getenv('PET_OUT'):
  Path(os.environ['PET_OUT']).write_bytes(base64.b64decode(image.split(',')[1]))
 print('Pet evolution checks passed')
 b.close()
