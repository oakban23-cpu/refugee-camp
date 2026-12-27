'use strict';
// Only the commander settles rewards. This layer replays the server-clock timeline.
function patrolPanel(s,btn,local,msg,now){
 const running=!!s.patrol,log=s.patrolLog,team=s.team,defenders=team.filter(i=>s.guard.grid.includes(i));
 const names=list=>list.map(i=>Commander.heroes[i].name).join(' · ');
 const blocked=s.vault.run||s.until;
 const report=log&&!running?'<div class="huntReport">กลับถึงค่ายแล้ว · รับไม้ '+log.wood+' หิน '+log.stone+' เศษดาว '+log.dust+' · EXP +18 ต่อคน (สูงสุด Lv.100)</div>':'';
 const start=!team.length?btn('tab',Object.keys(s.xp).length?'เลือกทีม':'จ้างฮีโร่',Object.keys(s.xp).length?2:1,false,'gold'):
  blocked?'<small>ทีมกำลังทำภารกิจ ให้จบงานและรับรางวัลก่อน</small>':
  btn('patrolStart','ออกล่า 3 นาที',0,false,'gold')+btn('tab','จัดทีม',2);
 return '<div class="craftShade"><div class="craftCard huntPanel" role="dialog" aria-label="ล่านอกกำแพง">'+
  '<div class="craftHead"><strong>ล่านอกกำแพง</strong>'+local('huntClose','กลับเมือง')+'</div>'+
  '<div class="huntField"><canvas width="960" height="540" aria-label="เส้นทางล่าหน้าประตูเมือง"></canvas><span></span></div>'+
  '<div role="status">'+(msg||'')+'</div>'+report+
  '<div>ทีม '+team.length+'/5　'+names(team)+'</div>'+
  (team.length&&!running?'<div class="hcSquad">'+team.map(hqPortrait).join('')+'</div>':'')+
  (running?'<progress max="180000" value="'+Math.max(0,now-s.patrol)+'"></progress><div class="huntBag"></div><small>กลับเมืองหรือปิดเกมได้ ระบบจะนำของเข้าค่ายเมื่อจบรอบ</small>':
   '<div class="huntLoot"><span>'+campEmblem(13)+'ไม้ 6</span><span>'+campEmblem(14)+'หิน 3</span><span>✦ เศษดาว 1</span></div><small>3 ระลอก · EXP 18 ต่อคน · รับตามพื้นที่คลังที่เหลือ</small>'+
   (defenders.length?'<small class="craftWarn">ระหว่างล่า ฮีโร่เหล่านี้จะไม่ช่วยป้องกันค่าย · '+names(defenders)+'</small>':'')+start)+
  '</div></div>'
}
function patrolFrame(ctx,s,p,still){
 const prev=g;
 g=ctx;ctx.save();
 try{
  g.setTransform(2,0,0,2,0,0);g.clearRect(0,0,480,270);
  const out=p.phase==='out',back=p.phase==='back',fight=p.phase==='fight',drop=p.phase==='drop';
  const t=still?0:p.elapsed/1000,walk=out||back;
  const travel=out?p.elapsed/6000:back?(180000-p.elapsed)/6000:1;

  const beat=Math.max(0,p.offset)/2600,hit=Math.floor(beat),f=beat-hit;
  const attacker=hit%s.team.length;
  const impact=fight&&f>.58&&f<.76&&!still;
  const mx=360+(impact?9:0)+Math.sin(t*2)*4,my=182;
  const colors=['#fff2ac','#ffa666','#9bf694','#8bf2ff','#cff9ff','#de9dff','#ffe189','#ff996f','#89edb6'];
  const label=(str,x,y,color)=>{
   g.font='bold 15px "Noto Sans Thai",sans-serif';g.lineWidth=3;g.strokeStyle='#261628';g.textAlign='center';
   g.strokeText(str,x,y);g.fillStyle=color;g.fillText(str,x,y)
  };
  if(fight){
   g.save();g.translate(mx,my-27);g.scale(2.1,2.1);
   drawMonT(0,0,p.wave,t,-1,0,impact?.48:0,p.wave+1);g.restore();
   g.fillStyle='#321c27';g.fillRect(mx-49,my-97,98,10);g.fillStyle='#f75b51';
   g.fillRect(mx-47,my-95,94*(1-(hit+(f>.58?1:0))/20),6)
  }
  const actors=[];
  s.team.forEach((i,j)=>{
   const role=Commander.heroes[i].job,ranged=[2,3,4,6,8].includes(role),cast=fight&&attacker===j&&!still;
   const opening=walk?Math.min(1,Math.max(0,(travel-j*.065)/(1-j*.065))):1;
   const distance=opening*opening*(3-2*opening);
   const x=18+distance*(202-(j%3)*54-24*Math.floor(j/3)),y=155+distance*(11+Math.floor(j/3)*38+(j%3)*5);
   const dash=cast&&f<.85?Math.sin(Math.PI*Math.min(1,Math.max(0,(f-.25)/.6))):0;
   const a=x+(ranged?7:mx-x-44)*dash;
   actors.push({i,a,y,j,opening,cast,dash,ranged,color:colors[role]})
  });
  actors.sort((a,b)=>a.y-b.y);
  for(const {i,a,y,j,opening,cast,dash,ranged,color} of actors){
   g.save();g.globalAlpha=walk?Math.min(1,opening*8):1;
   campResident(i,a,y,back?-1:1,!still&&(walk||dash>.05),cast&&dash>.15?4:0,t+j*.15,1.48);g.restore();
   if(!cast)continue;
   g.save();g.lineCap='round';g.shadowColor=color;g.shadowBlur=9;
   if(ranged&&f>=.22&&f<.6){
    const z=(f-.22)/.38;
    for(let k=0;k<7;k++){
     const q=Math.max(0,z-k*.022);
     g.globalAlpha=1-k/7;g.fillStyle=color;g.beginPath();
     g.arc(a+(mx-a)*q,y-27+(my-y)*q-35*Math.sin(q*Math.PI),5-k*.5,0,7);g.fill()
    }
   }else if(!ranged&&f>.44&&f<.68){
    g.strokeStyle=color;g.lineWidth=5;g.beginPath();g.arc(mx-28,my-41,37,-1.25,-1.25+2.8*(f-.44)/.24);g.stroke()
   }
   if(f>.58&&f<.91){
    const z=(f-.58)/.33;
    g.fillStyle=color;g.globalAlpha=1-z;
    for(let k=0;k<10;k++)g.fillRect(mx+Math.cos(k*2.4)*36*z,my-28+Math.sin(k*2.4)*36*z,4,4);
    label('−'+Commander.stats(s,i).atk,mx,my-61-25*z,color)
   }
   g.restore()
  }
  if(drop){
   const q=still?1:Math.min(1,(p.offset-52000)/750);
   const y=189-Math.sin(Math.PI*q)*55;
   g.fillStyle='#492712';g.fillRect(340,y-24,40,27);g.fillStyle='#d58125';g.fillRect(343,y-21,34,20);
   g.fillStyle='#fff279';g.fillRect(342,y-15,36,4);g.fillRect(357,y-15,6,10);
   label('ไม้ +2 · หิน +1',351,98,'#fff0a2');
   if(p.wave===2)label('เศษดาว +1',351,119,'#a7fcff')
  }
 }finally{ctx.restore();g=prev}
}
function watchPatrol(root,s){
 const field=root.querySelector('.huntField'),canvas=field.querySelector('canvas'),ctx=canvas.getContext('2d');
 const title=field.querySelector('span'),bag=root.querySelector('.huntBag'),bar=root.querySelector('.huntPanel progress');
 let last=-Infinity,status='';
 function update(ms){
  if(!root.isConnected||!hqActive())return;
  const still=campMotion.matches;
  if(s.patrol)requestAnimationFrame(update);
  if(document.hidden||ms-last<(still?500:LOWQ?125:42))return;
  last=ms;
  if(!s.patrol){
   title.textContent=s.patrolLog?'กลับถึงประตูเมืองแล้ว':'เส้นทางป่าหน้าค่าย';
   patrolFrame(ctx,s,{phase:'idle',elapsed:0,offset:0,wave:0},true);return
  }
  const p=Commander.patrolPhase(s.patrol,hqNow());
  if(p.phase==='home'){if(!HeroCamp.busy)hqView('ทีมล่ากลับถึงค่ายแล้ว');return}
  const text={out:'ออกจากประตูเมือง',fight:'ต่อสู้ · ระลอก '+(p.wave+1)+'/3',drop:'เก็บของดรอป',back:'เดินทางกลับค่าย'}[p.phase];
  const next=text+' · '+Math.ceil((Commander.patrolDuration-p.elapsed)/1000)+' วิ';
  if(next!==status){
   status=next;title.textContent=next;bar.value=p.elapsed;
   bag.textContent='ของที่นำกลับ · ไม้ '+p.wood+' หิน '+p.stone+' เศษดาว '+p.dust+' · EXP '+p.xp
  }
  patrolFrame(ctx,s,p,still)
 }
 requestAnimationFrame(update)
}
exports.source=()=>[patrolPanel,patrolFrame,watchPatrol].map(f=>f.toString()+'\n').join('');
exports.hooks=[
 ["const btn=(op,label,id='',off=false,style='')=>",`const btn=(op,label,id='',off=false,style='')=>s.patrol&&(['train','depart','vaultEnter','toggle'].includes(op)||(['star','remove','wear'].includes(op)&&s.team.includes(HeroCamp.hero)))?'<button disabled>ทีมกำลังล่า</button>':`],
 ['const C=Commander,s=me.hq,now=hqNow(),ids=Object.keys(s.xp).map(Number),tab=HeroCamp.tab;',`const C=Commander,now=hqNow(),tab=HeroCamp.tab;
 let s=me.hq;
 if(s.patrol&&now>=s.patrol+C.patrolDuration){s=C.clean(s);C.settle(s,now)}
 HeroCamp.patrolEnd=s.patrol?s.patrol+C.patrolDuration:0;
 const ids=Object.keys(s.xp).map(Number);`],
 ['if(!s||HeroCamp.busy)return;',`if(!s||HeroCamp.busy)return;
 if(HeroCamp.patrolEnd&&now>=HeroCamp.patrolEnd&&!HeroCamp.film){hqView('ทีมล่ากลับถึงค่ายแล้ว');return}`],
 ["if(op==='formation'){HeroCamp.draft=null;", "if(op==='patrolStart'){HeroCamp.hunt=true;HeroCamp.town=true;HeroCamp.tab=0}if(op==='formation'){HeroCamp.draft=null;"],
 ["if(op==='defend')order.expected=", "hqMsg.patrolBusy='ทีมกำลังล่านอกกำแพง โปรดรอจนกลับค่าย';if(op==='frontline'){order.expected=HeroCamp.visit?.raid?.expected;order.impact=HeroCamp.visit?.raid?.field?.impact}if(op==='defend')order.expected="]
];
exports.css=`<style>
#town .huntPanel{width:min(100%,610px)}
#town .huntField{position:relative;aspect-ratio:16/9;background:#346449 url(/camp-patrol.webp) center/cover;border-radius:10px;overflow:hidden;margin:8px 0}
.huntField canvas{display:block;width:100%;height:100%}
#town .huntField span{position:absolute;top:5px;left:50%;transform:translateX(-50%);padding:4px 10px;white-space:nowrap;background:#111929e8;color:#ffdf9e;border-radius:14px;font-size:12px}
#town .huntPanel progress{width:100%;accent-color:#ffbe5e;margin:8px 0}
.huntReport,.huntBag{color:#a4ecc4;font-size:13px;padding:6px 0}
#town .huntPanel button{margin:2px}
#town .townZoom button[data-local=hunt]{color:#ffe098!important;border-color:#ffc373!important}
</style>`;
