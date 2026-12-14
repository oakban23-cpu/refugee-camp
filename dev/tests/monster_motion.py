"""Render all monster designs and exercise attack and death effects offline."""
import os,base64,subprocess
from pathlib import Path
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[2]
probe="""window.checkCreatures=()=>{
const check=(v,k)=>{if(!v)throw Error(k)};
const cv=document.createElement('canvas');cv.width=1080;cv.height=750;
g=cv.getContext('2d',{willReadFrequently:true});W=1080;H=750;cam.x=cam.y=0;
me.cls='mage';me.x=300;me.y=300;LITEQ=false;CFGV.vfx=1;
const mob=(id,t)=>({id,t,x:100,y:90,hp:100,mh:100,fx:1,L:10});
const keys=Object.keys(MV1D).map(Number);
for(const low of [false,true]){
 LOWQ=low;MPC.rich=1;
 for(const key of keys){
  const th=Math.floor(key/10),type=key%10;
  curMap=MAPS[th]?th:1;
  MON_CUR=mob(key,type);
  g.clearRect(0,0,210,210);
  check(drawMonT(100,100,type,1.7,low?-1:1,0,0,th),'draw '+key);
  check(g.getImageData(0,0,210,210).data.some((v,i)=>i%4===3&&v>100),'empty '+key);
  check(g.getTransform().isIdentity,'transform '+key)
 }
 MON_CUR=null;MPC.rich=0;curMap=1;
 mons=Array.from({length:80},(_,i)=>({...mob(i,i%3),x:40+i%10*70,y:70+Math.floor(i/10)*60,el:i%5?0:1,akT:performance.now()-170}));
 for(const m of mons){
  const x=m.x,y=m.y;
  drawMonAnim(m,1.4,.4);
  check(m.x===x&&m.y===y&&m.hp===100&&g.getTransform().isIdentity,'crowd')
 }
 mons=[];
 curMap=12;
 const ranged=mob(4,0);
 check(mRng(ranged),'ranged profile');
 beastAccent(ranged,11,2,-1,.51,.45);
 curMap=1;
 const boss={...mob(5,3),mvp:1};
 drawBossAnim(boss,1.5,0,.3,false);
 check(g.getTransform().isIdentity&&boss.hp===100,'MVP');

 for(const id of [1,2,3,4,5,6,7,8,14,18]){
  curMap=id;
  for(let t=0;t<3;t++){
   mSpawnCorpse({m:mob(9,t)});const q=MCORP.pop();
   for(const a of [.2,.45,.74,1.1])check(mCorpseDraw(q,q.t0+q.D*a*1000)===(a<1),'death');
  }
 }
}
LOWQ=false;curMap=1;
const clock=performance.now.bind(performance);let now=20000;
Object.defineProperty(performance,'now',{configurable:true,value:()=>now});
const rows=[1,3,4,6],titles=['ป่ารอบค่าย','ดินแดนเพลิงนรก','วิหารน้ำแข็ง','ซากนครจมบาดาล'];
const mobs=Array.from({length:12},(_,i)=>({...mob(i+1,i%3),x:0,y:0,el:i%3===2?1+i%4:0}));
window.creatureFrame=idx=>{
 const t=idx/20;now=20000+t*1000;
 g.fillStyle='#10131f';g.fillRect(0,0,W,H);g.textAlign='center';
 const label=(x,y,s,size,col)=>{g.font='bold '+size+'px "Noto Sans Thai"';g.fillStyle=col;g.fillText(s,x,y)};
 label(540,46,'มอนสเตอร์   •   '+(t<2?'เฝ้าระวัง':t<4?'เคลื่อนที่':t<5.3?'โจมตี':t<6.3?'รับความเสียหาย':'สลายตามธาตุ'),28,'#fff3cf');
 for(let j=0;j<4;j++){
  curMap=rows[j];const x=12+j*267,rgb=BTR[curMap];
  g.fillStyle='rgb('+rgb+')';g.fillRect(x,70,255,3);
  label(x+127,110,titles[j],21,'rgb('+rgb+')');
  for(let i=0;i<3;i++){
   const y=130+i*202,m=mobs[j*3+i],z=[4,3.5,2.6][i];
   g.save();g.beginPath();g.roundRect(x,y,255,194,16);g.clip();
   const bg=g.createRadialGradient(x+127,y+108,4,x+127,y+108,155);
   bg.addColorStop(0,'rgba('+rgb+',.34)');bg.addColorStop(1,'rgba('+rgb+',.06)');g.fillStyle=bg;g.fillRect(x,y,255,194);
   m.x=t>=2&&t<=4?Math.sin((t-2)*Math.PI*2)*4:0;
   g.translate(x+112,y+103);g.scale(z,z);
   m.akT=t>4&&t<5.3?24000:0;m.hitT=t>=5.44?25440:0;
   const hf=Math.max(0,1-(now-m.hitT)/120);
   if(t<6.3)drawMonAnim(m,t+j*.41,hf);
   else{
    if(!m.demo){mSpawnCorpse({m});m.demo=MCORP.pop();m.demo.t0=26300}
    mCorpseDraw(m.demo,now)
   }
   g.restore()
  }
 }
 return cv.toDataURL('image/jpeg',.94)
};
return keys.length
};"""
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.getenv('CHROME_BIN'))
 page=b.new_page()
 html=(root/os.getenv('MON_HTML','public/index.html')).read_text().replace('function drawMonAnim(m,T,hf){',probe+'function drawMonAnim(m,T,hf){')
 page.route('**/*',lambda r:r.fulfill(body=html,content_type='text/html') if r.request.resource_type=='document' else r.abort())
 page.on('pageerror',lambda e:print(str(e)[:160]))
 page.add_init_script('window.requestAnimationFrame=()=>0')
 page.goto('http://localhost:17853/')
 page.wait_for_timeout(900)
 print(page.evaluate('checkCreatures()'),'designs passed, two quality settings, crowd and corpse checks')
 if os.getenv('MON_OUT'):
  path=Path(os.environ['MON_OUT'])
  f=subprocess.Popen('ffmpeg -loglevel error -y -f image2pipe -vcodec mjpeg -r 20 -i - -c:v libx264 -pix_fmt yuv420p -crf 20 -movflags +faststart'.split()+[str(path.with_suffix('.mp4'))],stdin=subprocess.PIPE)
  for i in range(150):
   data=base64.b64decode(page.evaluate('i=>creatureFrame(i)',i).split(',')[1])
   if i==19:path.with_suffix('.jpg').write_bytes(data)
   f.stdin.write(data)
  f.stdin.close()
  assert f.wait()==0
 b.close()
