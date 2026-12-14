from pathlib import Path
import os,base64
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[2]
probe="""window.wbCheck=()=>{
const assert=(x,msg)=>{if(!x)throw Error(msg)};
const b={x:CX,y:CY-170,id:1,t:5,hp:1e13,mh:1e13,wb:1},nova={k:'nova',pts:[[CX-130,CY+55],[CX+140,CY+70]],r:62,t:2.3,d:3.6,ph:0};
const met={k:'met',x:CX,y:CY,r:56,d:1.3,t:.7,ph:0};
const cone={k:'cone',x:CX,y:CY,a:Math.PI,h:.4,L:620,t:1,d:1.5,ph:0,tk:0};
const fis={k:'fis',x1:CX,y1:CY,x2:CX+560,y2:CY,w:58,d:1.05,t:.7,ph:0};
for(const [f,x,y,r] of [[nova,-130,55,62],[met,0,0,56],[{...met,ph:1},0,0,42],[fis,10,0,37]]){
 for(const side of [-1,1]){
  assert(wbInside(f,CX+x,CY+y+side*(r-.1)),f.k+' inner');
  assert(!wbInside(f,CX+x,CY+y+side*r),f.k+' outer')
 }
}
assert(wbInside(cone,CX-100,CY-1)&&!wbInside(cone,CX-620,CY),'cone');
const cv=document.createElement('canvas');W=500;H=840;cv.width=W;cv.height=H;g=cv.getContext('2d');
curMap=86001;wbMap(curMap);me.x=CX;me.y=CY;me.cls='melee';dg={ph:'boss',tl:35};WB.cd=0;WB.dmg=154250;wbReset();
WBF=[met,nova];assert(wbNotice().text.includes('ลูกศร'),'priority');me.x=CX-130;me.y=CY+55;assert(wbNotice().text.includes('อยู่ในวง'),'safe');
me.x=CX;me.y=CY;WBA.weak=3;wbAdd(100);assert(WB.dmg===154400,'weak bonus');WBA.weak=0;
const imgs=[];
for(const f of [fis,met,cone,nova]){
 WBF=[f];const h=wbNotice();assert(h&&h.t===f.t,'clock');
 const bg=g.createRadialGradient(250,440,40,250,440,470);bg.addColorStop(0,'#57261d');bg.addColorStop(1,'#160e17');g.fillStyle=bg;g.fillRect(0,0,W,H);
 g.save();g.translate(W/2-CX,680-CY);
 wbCorona(b);drawWorldBoss(b,1,0);drawWBF(b);drawChar(CX,CY,'melee',1,0,0,1.8,0,0,0,0,0);g.restore();
 drawWBScreen();drawWBTop();assert(!WBV.err,WBV.err);imgs.push(cv.toDataURL())
}
for(const [tl,phase] of [[60,1],[40.01,1],[40,2],[15.01,2],[15,3],[.01,3]]){
 dg.tl=tl;assert(wbPhase()===phase,'phase '+tl);
 me.y=CY+50;WBF=[];wbMeteor();assert(WBF.length===7,'meteor count');
 for(let i=0;i<7;i++){
  const f=WBF[i],dist=Math.hypot(f.x-CX,f.y-CY-50);
  assert(f.r===56&&f.d===1.3+i*.18,'meteor timing');
  if(i&&phase===2)assert(Math.abs(dist-142)<.01,'orbit');
  if(i&&phase===3)assert(Math.abs(dist-(60+i*20))<.01,'spiral')
 }
 const lo=LOWQ;
 for(const low of [false,true]){
  LOWQ=low;
  for(const f of [fis,met,cone,nova])for(const ph of [0,1]){
   WBF=[{...f,ph}];g.save();g.translate(W/2-CX,680-CY);
   wbCorona(b);drawWorldBoss(b,1,0);drawWBF(b);g.restore();drawWBScreen();
   assert(!WBV.err,WBV.err)
  }
 }
 LOWQ=lo;
}
me.y=CY;dg.tl=35;WB.cd=2;assert(wbPhase()===1,'countdown');WB.cd=0;
const hits=[];hurt=d=>hits.push(d);me.down=0;me.mh=1000;me.hp=1000;
for(const [f,amount] of [[fis,300],[met,250],[cone,100],[nova,700]]){
 WBF=[{...f,t:.01,a:0}];hits.length=0;wbFxStep(.02,b);assert(hits[0]===amount,f.k+' damage')
}
me.x=nova.pts[0][0];me.y=nova.pts[0][1];WBF=[{...nova,t:.01}];hits.length=0;wbFxStep(.02,b);assert(!hits.length,'safe circle');
me.x=CX;me.y=CY;wbReset();
let weak=false;const seen=new Set(),novas=new Set(),showers=new Set();
for(let i=0;i<3600;i++){
 dg.tl=60-i/60;wbAttack(b,1/60);wbFxStep(1/60,b);
 assert(!!WBA.enr===(dg.tl<=15),'enrage time');
 if(WBA.weak>0)weak=true;
 for(const f of WBF){seen.add(f.k);if(f.k==='met'&&f.t===f.d-1/60&&f.ph===0)showers.add(wbPhase());if(f.k==='nova')novas.add(f)}
 if(i%30===0){W=i%60?360:844;H=i%60?740:390;drawWBScreen();drawWBTop()}
}
assert(showers.size===3,'meteor phases '+[...showers]);
assert(weak&&novas.size===2&&seen.size===4,'encounter phases');
return imgs
};
"""
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.getenv('CHROME_BIN'))
 page=b.new_page()
 html=(root/'public/index.html').read_text().replace('function wbFxStep(dt,b){',probe+'function wbFxStep(dt,b){')
 page.route('**/*',lambda r:r.fulfill(body=html,content_type='text/html') if r.request.resource_type=='document' else r.abort())
 page.goto('http://localhost:17853/')
 images=page.evaluate('wbCheck()')
 if os.getenv('WB_OUT'):
  for i,image in enumerate(images):
   (Path(os.environ['WB_OUT'])/f'wb-{i}.png').write_bytes(base64.b64decode(image.split(',')[1]))
 print('World boss checks passed')
 b.close()
