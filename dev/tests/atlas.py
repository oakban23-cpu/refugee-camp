"""Visual layers, quality modes, animal behaviour and optional staged preview."""
from pathlib import Path
import os,base64,subprocess
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[2]
probe="""window.atlasCheck=()=>{
const ok=(v,k)=>{if(!v)throw Error(k)};
const cv=document.createElement('canvas');cv.width=1080;cv.height=720;
g=cv.getContext('2d');me.cls='mage';me.x=300;me.y=300;curMap=13;cam.x=cam.y=0;DPR=1;
LOWQ=false;LITEQ=false;CFGV.vfx=1;
for(const k of ['hare','deer']){
 const c={...vzSpawn(k),x:330,y:315,t:2};atlasRoam(c,35);
 ok(c.fl&&c.vx>0&&c.vy>0&&c.l<=3.81,k);
 c.map=1;atlasRoam(c,99);ok(c.t>c.l,'map transition')
}
for(const [w,h] of [[360,740],[844,390],[1080,720]]){
 W=w;H=h;
 for(const mode of [1,2,3,0]){
  LOWQ=mode===1;LITEQ=mode===2;CFGV.vfx=mode===3?0:1;
  for(const k of ['snow','fog','rain','storm']){
   VZ.wx={k,a:.9};VZ.thn=0;vzWxDraw();
   ok(g.getTransform().isIdentity,'weather '+k)
  }
  const G=Object.freeze({x:110,y:130,to:4,nm:'test'});
  drawOneGate(G);atlasPlaza(3);fieldDrift(3);
  for(const k of ['hare','deer','bird'])atlasCritter({...vzSpawn(k),x:123,y:222,t:3},1);
  ok(g.getTransform().isIdentity,'state '+mode)
 }
}
curMap=1;window.DNH=20;campBuild();
const saved=performance.now.bind(performance);
const animal=(k,x,y,t,s,vx=1)=>atlasCritter({k,x,y,vx,vy:0,ph:.3,t,s},1);
window.atlasFrame=idx=>{
 const t=idx/20+2;
 Object.defineProperty(performance,'now',{configurable:true,value:()=>t*1000});
 W=540;H=360;
 for(let j=0;j<4;j++){
  const x=j%2*540,y=j>1?360:0;
  g.save();g.translate(x,y);g.beginPath();g.rect(0,0,540,360);g.clip();
  const bg=g.createLinearGradient(0,0,0,H);
  bg.addColorStop(0,['#243b28','#173f32','#111932','#223043'][j]);bg.addColorStop(1,['#376034','#587536','#494065','#577289'][j]);
  g.fillStyle=bg;g.fillRect(0,0,540,360);
  cam.x=cam.y=0;
  if(j===0){
   curMap=1;cam.x=CX-270;cam.y=CY-180;
   g.save();g.translate(-cam.x,-cam.y);drawCamp();g.restore()
  }else if(j===1){
   curMap=13;
   for(let i=0;i<20;i++){
    g.save();g.translate((71*i+53)%540,124+(i*59)%204);g.scale(.73,.73);
    atlasSoil(i,shoreColors.w);landDetail('w',t,i,false);g.restore()
   }
   for(const [x,y,r] of [[56,174,54],[215,124,43],[472,189,64],[360,123,36]]){
    const tree={x,y,r};atlasCrown(tree,r,.5,t*1000,{tree:'oak'},MXTR.oak)
   }
   animal('hare',132+Math.sin(t)*21,258,t,1.72,Math.cos(t));
   animal('deer',341,250,t,2.35,0);
   animal('bird',26+((t-2)*64)%535,199+Math.sin(t*3)*10,t,1.42)
  }else if(j===2){
   curMap=2;
   for(let i=0;i<3;i++){
    const id=[3,4,11][i],x=98+i*172;
    const gate={x,y:206,to:id,req:1,nm:MAPS[id].n};
    g.save();g.translate(x,206);g.scale(1.31,1.31);g.translate(-x,-206);
    drawOneGate(gate);g.restore()
   }
   GLQ.length=0
  }else{
   curMap=4;
   const k=['rain','fog','storm','snow'][Math.floor(idx/40)%4];
   for(let i=0;i<18;i++){
    g.save();g.translate((i*91+13)%552,185+(i*49)%150);g.scale(1.6,1.6);
    landDetail('ice',t,i,false);g.restore()
   }
   for(let i=0;i<5;i++){
    const x=i*114+25,y=157+Math.sin(i)*20;
    MXTR.icecr({x,y,r:45},45,0,t*1000,MXC[4])
   }
   VZ.wx={k,a:1};if(idx===84)VZ.thn=0;
   // Render weather in a separate viewport because it resets the transform.
   const old=g;g=window.weatherCtx;g.clearRect(0,0,W,H);vzWxDraw();g=old;
   g.drawImage(weatherCtx.canvas,0,0)
  }
  g.fillStyle='#0f1325d9';g.fillRect(0,309,540,51);
  g.font='bold 22px "Noto Sans Thai"';g.textAlign='center';g.fillStyle='#ffdf9c';
  g.fillText(['ลานค่ายและถนนหิน','ป่าและสัตว์ธรรมชาติ','ประตูวาร์ปตามปลายทาง',['ฝน','หมอก','พายุฟ้าคะนอง','พายุหิมะ'][Math.floor(idx/40)%4]][j],270,343);
  g.restore()
 }
 Object.defineProperty(performance,'now',{value:saved,configurable:true});
 return cv.toDataURL('image/jpeg',.93)
};
const w=document.createElement('canvas');w.width=540;w.height=360;window.weatherCtx=w.getContext('2d');
return atlasFrame(84)
};"""
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.getenv('CHROME_BIN'))
 page=b.new_page()
 html=(root/os.getenv('ATLAS_HTML','public/index.html')).read_text().replace('function fieldDrift(t){',probe+'function fieldDrift(t){')
 page.route('**/*',lambda r:r.fulfill(body=html,content_type='text/html') if r.request.resource_type=='document' else r.abort())
 page.add_init_script('window.requestAnimationFrame=()=>0')
 page.goto('http://localhost:17853/')
 data=page.evaluate('atlasCheck()')
 if os.getenv('ATLAS_OUT'):
  path=Path(os.environ['ATLAS_OUT'])
  path.with_suffix('.jpg').write_bytes(base64.b64decode(data.split(',')[1]))
  f=subprocess.Popen('ffmpeg -loglevel error -y -f image2pipe -vcodec mjpeg -r 20 -i - -c:v libx264 -pix_fmt yuv420p -crf 21 -movflags +faststart'.split()+[str(path.with_suffix('.mp4'))],stdin=subprocess.PIPE)
  for i in range(160):
   f.stdin.write(base64.b64decode(page.evaluate('i=>atlasFrame(i)',i).split(',')[1]))
  f.stdin.close()
  assert f.wait()==0
 print('Atlas checks passed')
 b.close()
