// UI and effects only. Numeric values come from the shared Commander rules.
function hqSkillText(v){
 const a=v.battle,b=v.trip;
 switch(v.key){
  case 'ward':return ['ลดความเสียหายในช่องตัวเอง '+a+'%','โอกาสสำเร็จ +'+b+' จุดเปอร์เซ็นต์'];
  case 'forge':return ['ซ่อมกำแพงเพิ่มสูงสุด '+a+' เมื่อประตูยังอยู่','โอกาสได้อุปกรณ์ดารา +'+b+' จุดเปอร์เซ็นต์'];
  case 'pack':return ['พลังโจมตีช่องตัวเอง +'+a,'โอกาสพบหีบลับ +'+b+' จุดเปอร์เซ็นต์'];
  case 'nova':return ['พลังโจมตีทั้ง 3 ช่อง +'+a+' ต่อช่อง','EXP เมื่อสำเร็จ +'+b+'%']
 }
}
function hqSkillLine(v,mode){
 const [guard,trip]=hqSkillText(v);
 const who=mode?Commander.heroes[v.i].name+' · ':'';
 const effect=mode==='guard'?guard:mode==='trip'?trip:'บอส · '+guard+'<br>ผจญภัย · '+trip;
 return '<div style="margin:6px 0;padding:6px 9px;background:#0c172b;border-left:3px solid '+v.color+';border-radius:6px;font-size:13px;overflow-wrap:anywhere">'+
  '<b style="color:'+v.color+'">'+who+v.name+' ★'+v.rank+'</b><small>'+effect+'</small></div>'
}
function hqSkillCard(s,i,upgrade=false){
 const v=Commander.signature(i,s.stars[i]);
 if(!v)return '';
 const next=upgrade&&v.rank<6?Commander.signature(i,v.rank+1):null;
 return hqSkillLine(v)+(next?'<small>ดาวถัดไป ★'+next.rank+' · '+hqSkillText(next).join(' · ')+'</small>':'')
}
function hqSkillTeam(list,mode){
 if(!list.length)return '';
 return '<details style="margin:8px 0"><summary style="color:#edc8ff;cursor:pointer;font-size:14px">✦ สกิล SSR '+(mode==='trip'?'ผจญภัย':'สู้บอส')+' · '+list.length+' คน</summary>'+
  list.map(v=>hqSkillLine(v,mode)).join('')+'</details>'
}
function hqSkillBook(s){
 return '<details style="margin:8px 0"><summary style="color:#efc6ff;cursor:pointer">✦ ดูสกิลฮีโร่ SSR ทั้ง 4 คน</summary>'+
  '<small>สกิลทำงานอัตโนมัติเมื่อเข้าทีมผจญภัยหรือยืนป้องกันระลอกบอส อัปดาวเพื่อเพิ่มพลัง</small>'+
  Commander.heroes.map((h,i)=>Commander.signature(i,1)?
    '<div style="margin-top:10px"><strong>'+h.name+' · '+Commander.jobs[h.job]+'</strong> '+(i in s.xp?'อยู่ในค่าย':'ยังไม่ได้จ้าง')+hqSkillCard(s,i)+'</div>':'').join('')+'</details>'
}

// A shared, time-driven emblem for the boss and expedition canvases.
function hqSignatureFx(v,x,y,u){
 const tau=2*Math.PI,glow=Math.sin(Math.PI*u),color=v.color;
 if(u<=0||u>=1)return;
 g.save();
 try{
  g.translate(x,y);
  g.globalAlpha*=Math.min(1,glow*3);
  g.lineCap='round';g.lineJoin='round';g.lineWidth=1.8;
  groundWash(g,0,0,45,42,color+'aa');
  g.strokeStyle=color;g.fillStyle='#101934c9';
  g.beginPath();g.arc(0,0,16,0,tau);g.fill();g.stroke();
  g.beginPath();g.arc(0,0,20,0,tau*u);g.strokeStyle='#fff6d5';g.stroke();
  for(let k=0;k<8;k++){
   const a=tau*(u*.55+k/8),r=18+13*glow;
   cpE(Math.cos(a)*r,Math.sin(a)*r,1.5,1.5,color)
  }
  g.strokeStyle='#fff9e9';g.fillStyle=color;
  if(v.key==='ward'){
   for(const sign of [-1,1])for(let j=0;j<3;j++){
    g.strokeStyle=color;g.beginPath();g.moveTo(sign*7,j*4);
    g.quadraticCurveTo(sign*20,j*4-3,sign*(31-j*4),j*4-12-glow*6);g.stroke()
   }
   g.beginPath();g.moveTo(0,-10);g.lineTo(9,-6);g.quadraticCurveTo(9,6,0,11);
   g.quadraticCurveTo(-9,6,-9,-6);g.closePath();g.fill()
  }else if(v.key==='forge'){
   g.rotate(-.8+glow*1.4);g.fillRect(-2,-6,4,17);g.fillRect(-10,-9,20,7);
   g.fillStyle='#fff4d2';g.fillRect(-10,-9,4,7);g.fillRect(6,-9,4,7)
  }else if(v.key==='pack'){
   cpE(0,5,7,5,color);
   for(const sign of [-1,1]){
    cpE(sign*3.5,-6,2.6,3.8,color);cpE(sign*9,-1,2.3,3,color)
   }
  }else{
   g.rotate(u*2);g.beginPath();
   for(let i=0;i<16;i++){
    const r=i%2?4:i%4?8:13,a=i*tau/16;
    g.lineTo(Math.cos(a)*r,Math.sin(a)*r)
   }
   g.closePath();g.fill();cpE(0,0,3,3,'#fff')
  }
 }finally{g.restore()}
}
