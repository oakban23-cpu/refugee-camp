"""Offline simulation using game movement and collisions. Intercept claims before rewards."""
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
 const start=(t,x,y,mp=curMap)=>{me.qs=[{id:'demo',t,h:0,n:1,mp,x,y}];aqStart('bq','demo')};
 const step=()=>{now+=40;aqStep(.04,CL[me.cls]);COLLIDE
 qTick()};
 setup(1);
 const check=(ok,msg)=>{if(!ok)throw Error(msg)};
 const a={};W=390;H=844;
 const trial=(id)=>{setup(id);const out=[];for(const [x,y] of MAPS[id].nests||[]){
 me.x=SX;me.y=SY+40;campLM=0;start('reach',x,y);
 let j=0;for(;j<1500&&AQ&&!me.qs[0].h;j++)step();
 out.push(me.qs[0].h?1:[x,y,Math.round(me.x),Math.round(me.y),AQ?.msg]);aqStop()}
 return out};
 const trips=[1,2,3,4].flatMap(trial);
 check(trips.length===41&&trips.every(v=>v===1),JSON.stringify(trips));a.reach=trips.length;
 setup(1);a.routes=[];
 for(const [from,to] of [[1,2],[1,3],[1,4],[2,1],[3,2],[4,1],[1,6]]){
 setup(from);const goal=MAPS[to].nests?.[0];if(!goal)continue;
 start('reach',...goal,to);const via=[from];
 for(let j=0;j<2500&&AQ&&!me.qs[0].h;j++){
 step();if(curMap!==via.at(-1))via.push(curMap)}
 a.routes.push([from,to,me.qs[0].h,via,AQ?.msg,Math.round(me.x),Math.round(me.y)])}
 check(a.routes.length===7&&a.routes.every(v=>v[2]===1),'maps '+JSON.stringify(a.routes));a.routes=a.routes.length;
 setup(1);const merchant=MAPS[1].npc;
 let claims=0;const claim=qClaim;
 qClaim=id=>{
  check(id==='demo'&&Math.hypot(me.x-merchant.x,me.y-merchant.y)<60,'merchant too far');
  claims++
 };
 for(const [x,y] of MAPS[1].nests){
  me.x=x;me.y=y;campLM=0;start('kill',0,0);me.qs[0].h=1;
  const initial=claims;
  for(let j=0;j<1200&&AQ;j++)step();
  check(claims===initial+1,'merchant '+[x,y,me.x,me.y,AQ?.msg])
 }
 qClaim=claim;a.claims=claims;
 for(const cls of ['mage','melee']){
  setup(2);me.cls=cls;
  const normal={id:1,x:me.x+30,y:me.y,t:0,hp:100},elite={id:2,x:me.x+500,y:me.y,t:2,hp:100};
  mons=[normal,elite,{...elite,x:me.x+10,id:3,inv:1},{...elite,x:me.x+20,id:4,hp:0}];
  lockId=1;start('elite');step();
  check(AQ.focus===elite&&AQ.remaining>300&&!HB.on,'elite selection');
  for(let i=0;i<240;i++){huntStep(.04,CL[me.cls]);step()}
  check(HB.on&&HB.tid===2&&pickTarget(CL[cls].rg)===elite,'elite approach '+[cls,me.x,me.y,HB.tid,AQ?.msg]);
  normal.x=me.x;normal.y=me.y;qKill(me.x,me.y,0,false);check(!me.qs[0].h,'normal credited');
  elite.hp=0;step();check(!AQ.focus,'dead target');
  const next={...elite,hp:100,id:5,x:me.x+10,y:me.y};mons.push(next);step();
  check(AQ.focus===next,'replacement');qKill(next.x,next.y,2,false);step();
  check(me.qs[0].h===1&&!AQ?.focus&&!HB.on,'elite completion');aqStop()
 }
 a.elite=true;
 setup(2);me.cls='mage';mons=[{id:8,t:0,hp:100,x:me.x+20,y:me.y}];
 start('kill');step();huntStep(.04,CL[me.cls]);
 check(HB.on&&HB.tid===8&&!AQ.focus,'ordinary hunt');
 aqStop();check(!HB.on,'restore hunt');
 HB.on=true;start('reach',me.x+400,me.y);
 const priorJoy=joy;joy={mv:1,dx:40,dy:0};step();joy=priorJoy;
 check(!AQ&&HB.on,'manual takeover');a.manual=true;
 setup(1);start('reach',CX+900,CY);step();
 const route=AQ.route;me.qs[0].x=CX-1000;
 for(let i=0;i<15;i++)step();
 check(AQ.route!==route&&AQ.route.x===CX-1000,'target refresh');
 for(let i=0;i<480&&AQ;i++){
  me.x=CX+Math.cos(i*.25)*50;me.y=CY+Math.sin(i*.25)*50;
  step()
 }
 check(!AQ&&banner.s.includes('เดินติด'),'cycle not stopped');a.loop=true;
 setup(1);start('reach',CX+900,CY);
 for(let i=0;i<480&&AQ;i++){me.x=CX;me.y=CY;step()}
 check(!AQ&&banner.s.includes('เดินติด'),'stuck');a.stuck=true;
 me.lv=99;
 setup(1);AQ={src:'st'};a.missing={};a.badNpc=[];a.noRoute=[];
 for(let i=0;i<STY.length;i++){
 const st=STY[i];me.sty={s:i,a:1,n:0,e:1};curMap=1;
 const t=aqTarget();
 if(!t||t.none||!t.mp)(a.missing[st.g]??=[]).push(i);
 else if(t.mp!==1&&!aqRoute(t.mp))a.noRoute.push([i,t.mp]);
 if(st.k){me.sty.a=0;const q=aqTarget();if(q.act==='talk'){curMap=q.mp;if(!aqNpcPos(q.k))a.badNpc.push([i,q.k,q.mp])}}
 }
 check(!Object.keys(a.missing).length&&!a.badNpc.length&&!a.noRoute.length,JSON.stringify(a));a.story=STY.length;
 return a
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
