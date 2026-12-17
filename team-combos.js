// Use the same paired slots as the simulation. No saved state or extra clock.
function hqComboEffect(c,defense){
 if(defense){
  if(c.boss.shield)return 'ลดความเสียหายทุกช่อง '+c.boss.shield+'%';
  if(c.boss.focus)return 'โจมตีช่องที่บอสเน้น +'+c.boss.focus;
  return 'โจมตีทั้ง 3 ช่อง +'+c.boss.all+' ต่อช่อง'
 }
 const {chance,chest,rare}=c.trip;
 return (chance?'โอกาสสำเร็จ':chest?'โอกาสพบหีบลับ':'โอกาสได้อุปกรณ์ดารา')+
  ' +'+(chance||chest||rare)+' จุดเปอร์เซ็นต์'
}
function hqComboPanel(s,report=null,guide=false){
 const C=Commander,defense=!!report;
 const ids=defense?report.units.map(u=>u?.i):s.team;
 const active=defense?C.bossCombos(report):C.tripCombos(s);
 if(!active.length&&!guide)return '';
 const book=C.comboGuide(ids);
 const beforeUpdate=!defense&&!C.combosEnabled(s);
 const title=defense?'คอมโบระลอกบอส':'คอมโบผจญภัย';
 const badge=c=>'<span style="color:'+c.color+';font-weight:700">'+c.name+'</span>';
 const list=active.map(c=>'<div style="padding:6px 0;border-top:1px solid #ffffff20">'+badge(c)+
  '<small>'+c.positions.map(j=>C.heroes[ids[j]].name).join(' + ')+' · '+hqComboEffect(c,defense)+'</small></div>').join('');
 const shown=active.length>2?
  '<details><summary style="cursor:pointer;padding:5px 0;font-size:13px">'+active.map(badge).join(' · ')+'</summary>'+list+'</details>':list;
 const missing=guide&&!beforeUpdate?book.filter(c=>c.missing.length).sort((a,b)=>a.missing.length-b.missing.length):[];
 const more=missing.length?'<details><summary style="cursor:pointer;color:#c6dcf5;padding:6px 0">ดูคู่ที่ยังขาด · '+missing.length+' สูตร</summary>'+
  missing.map(c=>'<div style="padding:5px 0">'+badge(c)+'<small>'+c.jobs.map(j=>c.missing.includes(j)?C.jobs[j]:'✓ '+C.jobs[j]).join(' + ')+
   '<br>'+hqComboEffect(c,defense)+'</small></div>').join('')+
  '<small>ฮีโร่คนเดียวจับคู่ได้หลายสูตร แต่ละสูตรให้ผลครั้งเดียว</small></details>':'';
 const note=beforeUpdate?'ทริปนี้ออกเดินทางก่อนอัปเดต คอมโบจะเริ่มในทริปถัดไป':
  !active.length?'เลือกฮีโร่ให้ครบคู่เพื่อเปิดคอมโบ':defense?'มีผลเมื่อสู้บอสเท่านั้น':'รวมโบนัสในตัวเลขเส้นทางแล้ว · โอกาสสำเร็จสูงสุด 100%';
 return '<div style="background:linear-gradient(110deg,#14273f,#101a2b);border:1px solid #435876;border-radius:10px;padding:8px 12px;margin:7px 0;font-size:14px;overflow-wrap:anywhere">'+
  '<strong style="color:#ffda8b">'+title+' · '+active.length+'/'+book.length+'</strong><small>'+note+'</small>'+shown+more+'</div>'
}
function hqComboHint(s,i){
 if(s.until||s.team.length>=5||s.team.includes(i))return '';
 const unlock=Commander.comboGuide(s.team).filter(c=>c.missing.length===1&&c.missing[0]===Commander.heroes[i].job);
 return unlock.length?'<small style="color:#ffda8b">เข้าทีมแล้วเปิด '+unlock.map(c=>c.name).join(' · ')+'</small>':''
}

// Two luminous trails converge on the impact point. The end shape reflects
// the defense effect of the pair: barrier, concentrated strike or three lanes.
function hqComboFx(pair,origins,target,u){
 if(!(u>0&&u<1))return;
 const tau=Math.PI*2,color=pair.color,[tx,ty]=target;
 const charge=Math.min(1,u/.57),hit=Math.max(0,(u-.53)/.47);
 function path(points,c,width){
  g.strokeStyle=c;g.lineWidth=width;g.beginPath();
  points.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.stroke()
 }
 g.save();
 try{
  g.globalAlpha*=Math.min(1,u*8,(1-u)*6);
  g.lineJoin='round';g.lineCap='round';
  for(let i=0;i<2;i++){
   const [x,y]=origins[i],sign=i?1:-1;
   g.beginPath();g.ellipse(x,y+14,22+charge*4,7,0,0,tau);
   g.lineWidth=2;g.strokeStyle=color;g.stroke();
   const trail=[];
   for(let k=0;k<=16;k++){
    const f=charge*k/16;
    trail.push([x+(tx-x)*f+sign*17*Math.sin(Math.PI*f),
     y-7+(ty-y+7)*f+sign*28*Math.sin(Math.PI*f)])
   }
   path(trail,color+'55',6);path(trail,color,1.8);
   const [X,Y]=trail[16];
   groundWash(g,X,Y,21,21,color+'d0');cpE(X,Y,3.5,3.5,'#ffffea')
  }
  if(hit>0){
   const radius=15+24*Math.sin(hit*Math.PI);
   g.translate(tx,ty);
   groundWash(g,0,0,radius*1.6,radius*1.3,color+'db');
   if(pair.boss.shield){
    const r=radius*.72;
    const edge=[[0,-r],[r,-r*.6],[r*.8,r*.35],[0,r],[-r*.8,r*.35],[-r,-r*.6],[0,-r]];
    path(edge,color,5);path(edge,'#fffeeb',1.5);
    path([[-r*.4,0],[-r*.1,r*.32],[r*.48,-r*.34]],'#ffffff',3)
   }else if(pair.boss.focus){
    for(const sign of [-1,1]){
     const a=[[sign*radius,-radius*.8],[-sign*radius,radius*.8]];
     path(a,color,7);path(a,'#ffffff',2)
    }
   }else{
    for(const sign of [-1,0,1]){
     const X=sign*radius*.77;
     path([[X-8,4],[X,-9],[X+8,4]],color,4);
     path([[X,-8],[X,16]],'#fff7d8',2)
    }
   }
   for(let i=0;i<12;i++){
    const a=i*tau/12+hit,r=12+hit*(i%2?36:52);
    cpE(Math.cos(a)*r,Math.sin(a)*r,2,2,i%2?'#fff8da':color)
   }
  }
 }finally{g.restore()}
}
