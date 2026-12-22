'use strict';
function workPanel(s,now,btn,time){
 const C=Commander,summary=C.workStatus(s,now),c=s.camp,open=HeroCamp.workOpen;
 const {wood,stone,count}=summary;
 HeroCamp.workTick=summary.next;
 const overflow=c.wood+wood>999999||c.stone+stone>999999;
 const header='<div class="cmLine"><strong>งานประจำค่าย · '+count+'/3</strong>'+
   btn('workPanel',open?'ย่อรายการ':'มอบหมายงาน')+'</div>'+
   ((wood||stone)?'<div class="cmLine"><div>ไม้ +'+wood+' · หิน +'+stone+
    (summary.full?'<small>คลังงานเต็มบางจุด</small>':'')+(overflow?'<small>ใช้ทรัพยากรก่อนรับเพิ่ม</small>':'')+
    '</div>'+btn('collectWork','รับผลผลิตฮีโร่',0,overflow,'gold')+'</div>':
    count?'<small>ผลผลิตชิ้นถัดไปใน '+time(summary.next)+'</small>':'');
 if(!open)return '<div class="cmBox">'+header+'</div>';
 const ids=Object.keys(s.xp).map(Number);
 const rows=summary.rows.map(({hero,qty,cap,rate,next},j)=>{
  const job=C.workplaces[j],site=C.buildings[job.site];
  const title='<strong>'+['🌾','⛏️','🪓'][j]+' '+job.name+'</strong><small>'+site+' · '+qty+'/'+cap+' '+job.unit+'</small>';
  const wrap=body=>'<div class="cmJob">'+title+body+'</div>';
  if(!c.levels[job.site])return wrap(btn('site','สร้าง'+site,job.site));
  const label=i=>C.heroes[i].name+' ★'+s.stars[i]+' · '+C.jobs[C.heroes[i].job];
  if(hero!==null)return wrap('<div class="cmPerson">'+hqPortrait(hero)+'<div>'+label(hero)+
   '<small>+'+rate+' '+job.unit+'/ชม. · '+(next?time(next):'คลังเต็ม')+'</small></div></div>'+
   '<progress aria-label="'+job.name+'" max="'+cap+'" value="'+qty+'"></progress>'+btn('recall','เรียกกลับ',j));
  const available=ids.filter(i=>C.duty(s,i)<0&&!s.guard.grid.includes(i)&&
   !(s.team.includes(i)&&(s.until||s.patrol||s.vault.run)));
  const byRate=(a,b)=>C.output(s,j,b)-C.output(s,j,a)||a-b;
  const options=available.sort(byRate).map(i=>'<option value="'+i+'" '+(HeroCamp.workChoice?.[j]===i?'selected':'')+'>'+
   label(i)+' · +'+C.output(s,j,i)+'/ชม.'+(s.team.includes(i)?' (อยู่ในทีม)':'')+'</option>').join('');
  const specialty='<small>ถนัดงานนี้ · '+job.jobs.map(k=>C.jobs[k]).join(' / ')+'</small>';
  if(!options)return wrap(specialty+btn('tab',ids.length?'ไม่มีคนว่าง · ดูทีม':'จ้างฮีโร่',ids.length?2:1));
  const selected=HeroCamp.workChoice?.[j],ok=available.includes(selected);
  return wrap(specialty+'<select aria-label="เลือกฮีโร่'+job.name+'" id="workHero'+j+'" '+(HeroCamp.busy?'disabled':'')+
   '><option value="">เลือกฮีโร่</option>'+options+'</select>'+
   btn('assign',ok&&s.team.includes(selected)?'ออกจากทีมแล้วเริ่มงาน':'เริ่มงาน',j,!ok,'gold'));
 }).join('');
 return '<div class="cmBox">'+header+'<small>ทำงานต่อเมื่อออฟไลน์ · อาชีพถนัด +2 ต่อชั่วโมง · ทุกดาวหลังดาวแรก +1 ต่อชั่วโมง<br>1 มัด = ไม้ 2 และหิน 1 · คลังเสบียงเพิ่มพื้นที่เก็บงานทุกจุด</small>'+
  '<div class="cmJobs">'+rows+'</div><small>ฮีโร่ติดภารกิจหรืออยู่แนวป้องกันจะเลือกไม่ได้ เรียกกลับก่อนจัดเข้าทีม ผลผลิตที่ทำไว้ยังอยู่</small></div>';
}

module.exports=function workerHooks(){
 return [
  ['const hqMsg={',`const hqMsg={housing:'ที่พักไม่พอหรือไม่มีผู้รอเข้าค่าย',labor:'ตรวจจำนวนแรงงานอีกครั้ง',workSite:'สร้างอาคารประจำงานก่อน',workBusy:'ฮีโร่ติดภารกิจ อยู่แนวป้องกัน หรือมีงานแล้ว',`],
  ['tab:0,site:0,confirm:null','tab:0,site:0,workOpen:false,workChoice:{},laborDraft:null,confirm:null'],
  ['async function hqOrder(op,id){','async function hqOrder(op,id,station,leaveTeam){'],
  ["if(op==='build')order.level=",`if(op==='assign'||op==='recall'){order.station=station;order.leaveTeam=!!leaveTeam}
 if(op==='build')order.level=`],
  ["if(op==='build'||op==='forge'||op==='harvest')",`if(op==='assign'||op==='recall'){HeroCamp.workChoice={};HeroCamp.picked=null;HeroCamp.draft=null}
  if(op==='build'||op==='forge'||op==='collectWork'||op==='harvest')`],
  ["forge:'หลอมอุปกรณ์สำเร็จ'",`assign:'ฮีโร่เริ่มงานแล้ว',recall:'เรียกฮีโร่กลับแล้ว',collectWork:op==='collectWork'?'รับไม้ +'+(me.hq.camp.wood-old.camp.wood)+' · หิน +'+(me.hq.camp.stone-old.camp.stone):'',forge:'หลอมอุปกรณ์สำเร็จ'`],
  ['if(HeroCamp.period!==Math.floor(now/Commander.round)',`if(HeroCamp.tab===0&&HeroCamp.workTick&&now>=HeroCamp.workTick){hqView();return}
 if(HeroCamp.period!==Math.floor(now/Commander.round)`],
  ['tab===0?home+', 'tab===0?home+villagePanel(camp,now,btn,time,true)+workPanel(view,now,btn,time)+'],
  ["$('hq').onclick=e=>{",`if(!tab&&HeroCamp.workOpen)C.workplaces.forEach((_,j)=>{
   const el=$('workHero'+j);if(!el)return;
   el.onchange=()=>{(HeroCamp.workChoice??={})[j]=el.value===''?null:+el.value;hqView();$('workHero'+j)?.focus({preventScroll:true})}
  });
 $('hq').onclick=e=>{`],
  ["if(op==='review'){HeroCamp.film=",`if(op==='workPanel'){HeroCamp.workOpen=!HeroCamp.workOpen;hqView();return}
  if(op==='assign'||op==='recall'){
   const hero=op==='assign'?HeroCamp.workChoice?.[id]:s.camp.work[id]?.hero;
   if(Number.isInteger(hero))hqOrder(op,hero,id,s.team.includes(hero));
   return
  }
  if(op==='review'){HeroCamp.film=`],
  ["s.vault.run?btn('tab','กลับวิหาร',8):btn('toggle',",`C.duty(s,i)>=0?btn('workHome',C.workplaces[C.duty(s,i)].name+' · ดูงาน'):s.vault.run?btn('tab','กลับวิหาร',8):btn('toggle',`],
  ["if(op==='detail'){HeroCamp.hero=",`if(op==='workHome'){HeroCamp.tab=0;HeroCamp.workOpen=true;HeroCamp.confirm=null;hqView();$('hq').querySelector('.cmJobs')?.scrollIntoView({block:'nearest'});return}
  if(op==='detail'){HeroCamp.hero=`],
  // Keep assigned residents out of the idle/training pool. Use their actual post in the district.
  ['if(Commander.away(s,i,now)){if(s.trip===null)', 'if(Commander.duty(s,i)>=0||s.patrol&&s.team.includes(i))continue;\n  if(Commander.away(s,i,now)){if(s.trip===null)'],
  ['const available=trainees?stops.filter(a=>a[1]!==115):stops;',`const workers=Commander.workplaces.flatMap((job,j)=>{
     const i=s.camp.work[j].hero;if(i===null)return [];
     const [, ,x,y]=stops.find(a=>a[4]===job.pose);
     return [{i,x:small?55+j*92:x,y:small?105:y,f:job.pose===8?1:-1,move:false,work:job.pose}]
    });
    const available=stops.filter(a=>(!trainees||a[1]!==115)&&!workers.some(w=>w.work===a[4]));`],
  ['for(const a of people.sort((a,b)=>a.y-b.y))',`if(small&&workers.length)people.splice(trainees);
    for(const a of people.concat(workers).sort((a,b)=>a.y-b.y))`]
 ];
};
module.exports.workPanel=workPanel;
