"""Offline simulation using game movement and collisions. Check story goals and field interactions from part six onward."""
from playwright.sync_api import sync_playwright
from pathlib import Path
import os
root=Path(__file__).resolve().parents[2]
html=(root/os.getenv('AQ_HTML','public/index.html')).read_text()
coll=html[html.index('if(curMap===5){const dx=me.x-TWX',html.index('huntStep(dt,C);try{aqStep')):html.index('if(Math.hypot(me.x-SX,me.y-SY)<SR)me.hp',html.index('huntStep(dt,C);try{aqStep'))]
probe="""window.testAQ=()=>{
 let now=1e5,seed=47;Object.defineProperty(performance,'now',{value:()=>now});Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 run=true;me.cls='mage';me.lv=65;me.stt={b:{}};me.eq={};me.down=0;me.sty={s:0,a:1,n:0,e:0};ov.hidden=true;me.inv={};me.hp=me.mh=100;me.mp=me.mm=100;
 const setup=id=>{const M=MAPS[id];enterMap(id,{x:M.sx,y:M.sy+40});ov.hidden=true;HB.on=false;AQ=null};
 const check=(ok,msg)=>{if(!ok)throw Error(msg)};
 const step=()=>{now+=40;aqStep(.04,CL[me.cls]);COLLIDE
 qTick()};
 setup(1);me.lv=99;me.rb=1;AQ={src:'st'};const out=[];
me.qs=[];writeSave=()=>{};const start6=STY.findIndex(x=>x.p5z)+1;
const counts={},bad=[];let detours=0;
for(let i=start6;i<STY.length;i++){
 const st=STY[i],part=STCH[st.c].split(' · ')[0];counts[part]=(counts[part]||0)+1;
 for(const a of [0,1])for(const [rb,lv] of [[0,99],[1,99],[1,20]]){
  me.sty={s:i,a,e:1,n:0};me.rb=rb;me.lv=lv;curMap=1;
  const t=aqTarget();if(!t||t.none||t.rbLv||!t.mp||!aqRoute(t.mp))bad.push([i,a,rb,lv,t]);
  if(a&&rb&&lv===99&&rbMapLv(t.mp)>107)detours++;
  if(st.k&&(t.k!==st.k||t.mp!==aqNpcMap(st.k)))bad.push([i,t.k,st.k]);
  if(a&&!st.k&&st.m&&t.mp!==st.m)bad.push([i,t.mp,st.m])
 }
}
check(!bad.length,JSON.stringify(bad.slice(0,3)));
out.push(counts,{aboveCap:detours});
me.sty={s:STY.findIndex(x=>x.pa3p),a:1,e:1,n:0};
for(let i=0;i<8;i++){
 me.sty.pa3p=(1<<i)-1;curMap=PAQ8[i][1][0];
 const t=aqTarget();check(t.k===PAQ8[i][0]&&t.mp===curMap,'pledge '+i)
}
me.sty={s:STY.findIndex(x=>x.p9kt),a:1,e:1,n:0,q9:1};curMap=42;
check(aqTarget().act==='hunt','web combat branch');
me.sty.q9=2;check(aqTarget().act==='reach','web knots branch');
me.lv=99;me.sty={s:STY.findIndex(x=>x.g==='clk'),a:1,n:0,e:1};
setup(32);arTick(.04,now,me.x,me.y,false);
let hit=null;const btn=$('npcb');btn.onclick=()=>{hit=stTalkKey()};aqStart('st');
for(let j=0;j<1600&&AQ;j++){arTick(.04,now,me.x,me.y,false);const p=aqNpcPos('eda3');npcSel=1;btn.style.display=Math.hypot(me.x-p.x,me.y-p.y)<70?'block':'none';step()}
check(hit==='eda3'&&!AQ,'clock tower entry');
out.push({clock:hit});
setup(39);me.sty={s:STY.findIndex(x=>x.g==='wbl'),a:1,e:1,n:0};
const N=MAPS[39].npc2;N.x=-9999;aqStart('st');step();
check(AQ&&AQ.waitNpc>0,'delayed NPC');N.x=600;N.y=1700;step();check(AQ&&AQ.waitNpc===0,'NPC ready');aqStop();
seed=47;now=1e5;let completed=0,interactive=0;
me.qs=[];writeSave=()=>{};stHud=()=>{};sfx=()=>{};burst=()=>{};const fields={31:[mktTick],32:[arTick,ckTickX],33:[hpTick,hfTick],34:[sfTick],35:[kmTick],36:[obTick],10:[qsField],38:[phTick,p8Tick],39:[sgyTick],40:[q9Tick],41:[q9rTick],42:[wb9Tick],43:[paTick],44:[pbTick],45:[pzTick]};
 for(let i=start6;i<STY.length;i++){
 const st=STY[i];if(!['clue','fest'].includes(st.g)||!st.m)continue;
 me.sty={s:i,a:1,e:1,n:0,q9:2};setup(st.m);aqStart('st');let j=0;
 for(;j<4000&&AQ&&me.sty.n<st.n;j++){
  step();for(const f of fields[st.m])f(.04,now,me.x,me.y,false);
  if(st.p8sp&&$('p8sp')&&!$('p8sp').hidden||st.p8rp&&P8RP.on>=0)break
 }
 if(st.p8sp||st.p8rp){
  check(st.p8sp?$('p8sp')&&!$('p8sp').hidden:P8RP.on>=0,'interaction '+i);interactive++
 }else{
  check(me.sty.n===st.n,'field '+[i,me.sty.n,st.n,me.x,me.y,AQ?.msg]);completed++
 }
 aqStop()
}
out.push({completed,interactive});
 return out
}
""".replace('COLLIDE',coll)
html=html.replace('function aqRoute(to){',probe+'\nfunction aqRoute(to){')
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.getenv('CHROME_BIN'))
 a=b.new_page()
 a.route('**/*',lambda r:r.fulfill(body=html,content_type='text/html') if r.request.resource_type=='document' else r.abort())
 a.add_init_script('window.requestAnimationFrame=()=>0')
 a.goto('http://localhost:17853/')
 a.wait_for_timeout(2500)
 print(a.evaluate('testAQ()'))
 b.close()
