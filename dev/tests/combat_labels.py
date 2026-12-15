"""Offline checks for combat text and an optional four-panel comparison."""
from pathlib import Path
import os,subprocess,base64
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[2]
probe="""window.combatCheck=()=>{
 const assert=(v,k)=>{if(!v)throw Error(k)};
 const c=document.createElement('canvas');c.width=960;c.height=650;g=c.getContext('2d');
 cam.x=cam.y=0;W=360;H=740;me.cls='mage';me.x=185;me.y=380;me.lv=65;curMap=1;CFGV.vfx=1;
 const d=(target,v,s=0,cr=0)=>({target,v,s,c:cr,t:.6,d0:.6,x:180,y:240,hx:180,hy:263,col:'#62ddff',vx:s?undefined:0,vy:s?undefined:-120});
 dn=[d(1,125),d(1,200),d(2,320),d(1,999,0,1),d(2,812,1,1)];
 dnStack();const kept=dn.filter(o=>o.t>0);
 assert(kept.length===4&&kept[0].n===2&&kept[0].v===325&&kept[1].v===320,'target merge');
 const snapshot=JSON.stringify(kept);
 for(const [w,h] of [[360,740],[390,844],[844,390],[1280,720]]){
  W=w;H=h;
  for(const mode of [0,1,2,3]){
   LOWQ=mode===1;LITEQ=mode===2;CFGV.vfx=mode===3?0:1;
   const slots=combatLabels(kept);assert(slots.length===4,'labels');
   slots.forEach((a,i)=>{
    assert(a.x-a.half>=4&&a.x+a.half<=W-4&&a.y-a.height>=4&&a.y<=H-4,'bounds');
    for(const b of slots.slice(0,i))assert(Math.abs(a.x-b.x)>=a.half+b.half||a.y-a.height>=b.y||b.y-b.height>=a.y,'overlap')
   });
   combatLabels(Array.from({length:80},(_,i)=>({...d(i,1234567,i%4,i%2),x:25+i%6*60,y:110+Math.floor(i/6)*19})));
   assert(g.getTransform().isIdentity&&JSON.stringify(kept)===snapshot,'mutated')
  }
 }
 // A critical hit, healing and a combo at the same coordinates must leave the player visible.
 const clear=(a,b)=>Math.abs(a.x-b.x)>=a.half+b.half||a.y-a.height>=b.y||b.y-b.height>=a.y;
 for(const [w,h] of [[320,568],[390,844],[650,370],[1280,800]]){
  W=SW0=w;H=h;me.x=w/2;me.y=h/2;LFD.length=0;
  const msg=(v,s=0)=>({x:me.x,y:me.y-40,v,s,t:1.1,d0:1.2});
  dn=[msg('+ยา HP'),msg('+12 ทอง'),msg('+15 XP'),msg('+18 XP')];
  dnTidy();assert(LFD.length===3&&LFD.find(q=>q.u==='XP').sum===33,'loot aggregation');
  const feed=lfBounds(),loot={x:feed.x-feed.w/2,y:feed.y+60,half:feed.w/2,height:72};
  const face={x:me.x,y:me.y+10,height:72,half:30};
  const mixed=[msg(3456,2),msg(517,1),msg('+125 HP'),msg('หลบ!'),msg('⚡ อัลติคอมโบ ×2',2),{...msg('expired'),t:0}];
  mixed[0].c=1;
  const original=JSON.stringify(mixed);
  const slots=combatLabels(mixed);
  assert(slots.length===5,'visible messages');
  for(const [i,a] of slots.entries()){
   assert(a.x-a.half>=4&&a.x+a.half<=W-4&&a.y-a.height>=4&&a.y<=H-4,'bounds '+w);
   assert(clear(a,face)&&clear(a,loot)&&slots.slice(0,i).every(b=>clear(a,b)),'occupied '+w+'/'+i+' '+JSON.stringify(slots))
  }
  assert(original===JSON.stringify(mixed),'combat events changed');
  lfDraw(.2);lfDraw(3);assert(LFD.length===0&&g.getTransform().isIdentity,'feed expiry')
 }
 W=SW0=360;H=740;me.x=185;me.y=380;
 dn=[];
 fvCall('สังหารหมู่ ×9!',true);
 RXFX=[{x:me.x,y:me.y,t:.1,r:'steam',c:2}];
 const reactions=drawRx();
 assert(reactions.length===1&&reactions[0].v.includes('ไอน้ำระเบิด'),'element label');
 const pair=combatLabels(dn.concat(reactions));
 assert(pair.length===2&&clear(pair[0],pair[1]),'multikill and element overlap');
 RXFX=[];
 AQ={msg:'กำลังเดิน',remaining:360};
 aqDraw(me.x,me.y);
 const byPath=combatLabels([{x:me.x,y:me.y+38,t:1,v:554}]);
 assert(byPath.length===1&&clear(byPath[0],aqBadge),'route distance covered');
 AQ=null;
 LOWQ=false;LITEQ=false;CFGV.vfx=1;dn=[];
 const m={id:482,t:0,x:170,y:150,hp:1e6,mh:1e6,fx:1};
 addHit(m,1234,1,1,'frost');
 assert(dn.some(q=>q.target===m.id&&q.hx===170&&q.hy===145&&q.c&&q.s===1),'real hit');
 const labels=['โจมตีปกติ','สกิลน้ำแข็ง','คริติคอล','อัลติเมตติดคริ'];
 const hues=['#abdaff','#65e7ff','#ffb94d','#ff8970'];
 const mob=labels.map((_,i)=>({...m,id:i+1,t:[0,1,2,2][i],x:0,y:0,fx:-1,el:i===3?1:0}));
 let clock=20000;Object.defineProperty(performance,'now',{value:()=>clock});
 window.combatFrame=i=>{
  clock=20000+i*50;const t=i/20;
  g.fillStyle='#10121f';g.fillRect(0,0,960,650);g.textAlign='center';
  for(let j=0;j<4;j++){
   curMap=[1,4,6,3][j];const x=(j%2)*480,y=Math.floor(j/2)*325;
   g.save();g.translate(x+7,y+7);g.beginPath();g.roundRect(0,0,466,311,16);g.clip();
   const bg=g.createRadialGradient(233,210,3,233,210,288);
   bg.addColorStop(0,hues[j]+'47');bg.addColorStop(1,'#171829');g.fillStyle=bg;g.fillRect(0,0,466,311);
   g.font='bold 19px "Noto Sans Thai"';g.fillStyle=hues[j];g.fillText(labels[j],233,35);
   const age=(t+1.8)%2-.25,cr=j>=2,s=[0,1,0,2][j];
   const q=mob[j];q.hitT=age>=0?clock-age*1000:0;
   g.save();g.translate(233,221);g.scale(2.8,2.8);drawMonAnim(q,t+j,Math.max(0,1-(clock-q.hitT)/120));g.restore();
   if(age>=0&&age<1.2){
    g.save();g.scale(2,2);W=233;H=155;
    const pop={...d(j,[1850,12480,35720,128640][j],s,cr),x:116.5,y:81-age*16,hx:116.5,hy:107,t:1.2-age,d0:1.2,col:hues[j]};
    combatLabels([pop]);g.restore()
   }
   g.restore()
  }
  return c.toDataURL('image/jpeg',.94)
 };
 return true
};"""
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.getenv('CHROME_BIN'))
 page=b.new_page()
 html=(root/os.getenv('COMBAT_HTML','public/index.html')).read_text().replace('function dnStack(){',probe+'function dnStack(){')
 page.route('**/*',lambda r:r.fulfill(body=html,content_type='text/html') if r.request.resource_type=='document' else r.abort())
 page.add_init_script('window.requestAnimationFrame=()=>0')
 page.goto('http://localhost:17853/')
 page.wait_for_timeout(850)
 assert page.evaluate('combatCheck()')
 print('Combat labels passed')
 if os.getenv('COMBAT_OUT'):
  path=Path(os.environ['COMBAT_OUT'])
  f=subprocess.Popen('ffmpeg -loglevel error -y -f image2pipe -vcodec mjpeg -r 20 -i - -c:v libx264 -pix_fmt yuv420p -crf 20 -movflags +faststart'.split()+[str(path.with_suffix('.mp4'))],stdin=subprocess.PIPE)
  for i in range(120):
   data=base64.b64decode(page.evaluate('i=>combatFrame(i)',i).split(',')[1])
   if i==13:path.with_suffix('.jpg').write_bytes(data)
   f.stdin.write(data)
  f.stdin.close()
  assert f.wait()==0
 b.close()
