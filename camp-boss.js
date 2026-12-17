// Loaded beside hqReplay. Practice orders belong only to the temporary muster.
// No game commands, rewards, randomness or second animation clock here.
function campBossDrills(btn,empty){
 return '<div class="gdStage"><div class="gdTitle">ซ้อมรับมือบอส · ระลอก 5 และ 10</div>'+
  '<div class="gdTools">'+btn('gTrial','โจมตี +500',1,empty)+btn('gTrial','กางโล่ 75%',2,empty)+'</div>'+
  '<small>ซ้อมฟรี ไม่มีรางวัล · เริ่มที่บอสตัวแรกถ้าทีมผ่าน 4 ระลอกแรก</small></div>'
}

function drawCampBoss(b,w,team,kind,p,reduced){
 const giant=b.week&&Commander.giantAt(b.week),focus=giant?giant[1]:1;
 const [name,ink,light]=({
  12:['รากไม้พันธนาการ','#64d765','#e5ff97'],
  32:['ลาวาถล่ม','#ff5824','#ffe476'],
  42:['หอกเหมันต์','#399aff','#bffaff'],
  22:['คลื่นวิญญาณ','#a567fc','#ffd3ff']
 })[kind];
 const xAt=i=>94+i*116,pi=Math.PI,turn=2*pi,t=w.n*3+p*4.2;
 const ramp=(a,z)=>Math.max(0,Math.min(1,(p-a)/(z-a)));
 const pulse=(a,z)=>p<=a||p>=z?0:Math.sin(pi*ramp(a,z));
 const hit=p>.63,charge=pulse(.08,.63),impact=pulse(.59,.81);
 const blocked=w.damage===0;
 const label=['ซ้าย','กลาง','ขวา'][focus];
 if(!hit)$('gdHit').textContent=name+' · เน้นช่อง'+label+(w.skill===1?' · โจมตี +500':w.skill===2?' · โล่ 75%':'');
 function line(points,color,width){
  g.beginPath();g.moveTo(points[0],points[1]);
  for(let i=2;i<points.length;i+=2)g.lineTo(points[i],points[i+1]);
  g.strokeStyle=color;g.lineWidth=width;g.stroke()
 }
 function diamond(x,y,r,c){
  g.fillStyle=c;g.beginPath();g.moveTo(x,y-r);g.lineTo(x+r*.62,y);
  g.lineTo(x,y+r);g.lineTo(x-r*.62,y);g.closePath();g.fill()
 }
 function ring(x,y,r,h,c,width){
  g.beginPath();g.ellipse(x,y,r,h,0,0,turn);g.strokeStyle=c;g.lineWidth=width;g.stroke()
 }
 function text(s,x,y,color,size){
  g.font='bold '+size+'px "Noto Sans Thai", system-ui, sans-serif';g.textAlign='center';
  g.lineWidth=3;g.strokeStyle='#091225';g.strokeText(s,x,y);g.fillStyle=color;g.fillText(s,x,y)
 }
 function burst(x,y,r,color,f){
  if(f<=0||f>=1)return;
  g.save();g.globalAlpha*=1-f;
  groundWash(g,x,y,r,r,color+'bf');
  for(let i=0;i<12;i++){
   const a=turn*i/12,d=r*(i%2?.8:1.2);
   const dx=Math.cos(a)*d,dy=Math.sin(a)*d;
   line([x+dx*f*.6,y+dy*f*.6,x+dx*f,y+dy*f],i%2?color:'#fffada',2.5*(1-f)+.6)
  }
  g.restore()
 }
 function sigil(x,y,r){
  groundWash(g,x,y,r*1.5,r*1.3,ink+'b0');
  ring(x,y,r,r,ink+'c0',1);
  ring(x,y,r-4,r-4,light+'8c',1);
  for(let i=0;i<16;i++){
   const a=i*pi/8+t*.5;
   diamond(x+Math.cos(a)*r,y+Math.sin(a)*r,i%4?1.8:4.5,light)
  }
 }
 function enemy(st,i){
  const x=xAt(i),chief=i===focus;
  const y=chief?69:74;
  const entry=ramp(0,.16),out=reduced?0:ramp(.75,.96);
  const stop=st.damage===0;
  const dy=-48*(1-entry)**2+8*pulse(.43,.59)-6*pulse(.61,.77);
  g.save();
  g.globalAlpha*=1-out;
  if(chief)sigil(x,y+dy,43+charge*4);
  else groundWash(g,x,y+dy,44,32,ink+'77');
  g.translate(x,y+dy-out*(stop?2:38));
  const zoom=(chief?2.33:1.45)*(.8+.2*entry)*(1+.08*charge)*(stop?1-out*.7:1);
  g.scale(zoom,zoom);
  drawMonT(0,0,chief?kind%10:0,t,i===2?-1:1,0,!reduced&&p>.49&&p<.53?.38:0,Math.floor(kind/10));
  g.restore();
  const filled=1-Math.min(1,st.attack/st.target)*ramp(.29,.56);
  const width=chief?90:70;
  g.fillStyle='#0b1021';g.fillRect(x-width/2-2,7,width+4,11);
  g.fillStyle=chief?ink:'#e66056';g.fillRect(x-width/2,9,width*filled,7);
  g.fillStyle='#fff8';g.fillRect(x-width/2,9,width*filled,1.5);
  if(chief){
   for(const sign of [-1,1])diamond(x+sign*(width/2+5),12.5,6,light)
  }
  if(!reduced&&stop)burst(x,y,55,light,ramp(.72,1))
 }
 function hero(a,j){
  if(!a)return;
  const u=b.units[j],job=Commander.heroes[u.i].job,lane=j%3;
  const {gear,cls,branch,reborn}=a;
  const x=xAt(lane),y=147+58*Math.floor(j/3),face=lane===2?-1:1;
  const delay=(j%3)*.023+Math.floor(j/3)*.035;
  const action=pulse(.14+delay,.43+delay),melee=job===0||job===1||job===5;
  const forward=melee?16:5,flinch=w.strikes[lane].damage?impact*5:0;
  g.save();
  g.translate(x+face*4*action,y-forward*action+flinch);g.scale(1.02,1.02);
  CHA={mv:0,fx:face,cast:null,it:0};CHS={h:0,c:0};CHE=null;DC3=reborn;
  campRegalia(u.star||1,t);
  drawChar(0,0,cls,face,0,lkc(gear.h),t,lkc(gear.b),lkc(gear.w),lkc(gear.a),branch,action*.21,gear);
  g.restore();
  if(reduced)return;
  const q=ramp(.21+delay,.40+delay);
  const col=['#7fe8ff','#ffaf46','#ffde7c','#cb9bff','#76ffb2','#f99aff','#99ffa8','#ffbf64','#67ffe3'][job];
  if(q>0&&q<1){
   const X=x+face*(13+18*Math.sin(q*pi)),Y=y-16-(y-100)*q;
   if(melee){
    g.save();g.translate(x,101);g.scale(face,1);g.rotate(-1.5+2.9*q);
    for(let k=0;k<3;k++){
     g.beginPath();g.arc(0,0,29+k*3,-1.85,0);g.strokeStyle=k===1?'#fff6cd':col;g.lineWidth=2.5;g.stroke()
    }
    g.restore()
   }else if(job===2||job===6){
    line([X,Y,X+face*2,Y+25],col,2);line([X-4,Y+7,X,Y,X+4,Y+7],'#fffada',2)
   }else{
    groundWash(g,X,Y,15,21,col+'da');diamond(X,Y,7,'#ffffee');
    for(let k=1;k<=3;k++)diamond(X+Math.sin(k+t*13)*4,Y+k*6,3-k*.6,col)
   }
  }
  burst(x+face*(j-4)*3,83,26,col,ramp(.39+delay,.51+delay))
 }
 // The telegraph and the strike use the same lane. Only unblocked force
 // reaches the wall; a fully intercepted attack breaks above the front rank.
 function strike(st,i){
  const x=xAt(i),chief=i===focus,stop=!st.damage;
  const q=ramp(.43,.63),end=stop?110:298;
  const color=stop?'#8effdf':light;
  if(q>0&&p<.77){
   const y=90+(end-90)*q;
   g.save();g.globalAlpha*=1-ramp(.63,.77);
   const r=chief?15:9;
   groundWash(g,x,y,r*2.7,r*2.7,ink+'cf');
   const trail=g.createLinearGradient(x,78,x,y);
   trail.addColorStop(0,ink+'00');trail.addColorStop(1,ink+'bd');
   line([x,78,x,y],trail,r*1.3);
   if(kind===12){
    for(const side of [-1,1]){
     const root=[x,85];
     for(let k=1;k<=10;k++){
      const X=x+side*Math.sin(k*.92+t*4)*r,Y=85+(y-85)*k/10;
      root.push(X,Y);
      if(k%3===0)line([X,Y,X+side*10,Y-6],light,2)
     }
     line(root,'#583824',6);line(root,ink,2.5)
    }
   }else if(kind===32){
    for(let k=4;k>=0;k--)cpE(x+Math.sin(k+t*8)*k,y-k*8,r-k*1.6,r-k*1.1,k?ink+'b0':light);
    cpE(x,y+2,r*.55,r*.62,'#fffadb')
   }else if(kind===42){
    for(let k=-1;k<=1;k++)diamond(x+k*r*.82,y-Math.abs(k)*14,k?r:1.9*r,k?ink:light);
    diamond(x-2,y-4,r,'#ffffff')
   }else{
    for(let k=-1;k<=1;k++){
     const X=x+k*r+Math.sin(t*11+k)*6,Y=y-Math.abs(k)*16;
     cpE(X,Y,7,10,light);cpE(X-2,Y+2,1.4,2,'#351951');cpE(X+2,Y+2,1.4,2,'#351951')
    }
   }
   g.restore()
  }
  if(!reduced){
   burst(x,end,chief?64:40,color,ramp(.6,.85));
   if(impact>.01)ring(x,end,impact*45,impact*13,color,2*impact)
  }
  if(hit){
   const y=reduced?36:67-10*ramp(.63,.85);
   g.fillStyle='#101930df';g.beginPath();g.roundRect(x-44,y-19,88,25,8);g.fill();
   text(stop?'ป้องกันได้':'-'+st.damage,x,y,stop?'#adffdc':'#ffe3b6',stop?14:18)
   if(!reduced&&p>.80)text(st.attack+' ต่อ '+st.target,x,86,'#f3eddb',13)
  }
 }
 g.save();
 try{
  g.lineJoin='round';g.lineCap='round';
  g.fillStyle='#0b143869';g.fillRect(0,0,420,320);
  const x=xAt(focus);
  if(!hit){
   g.fillStyle=ink+'32';g.fillRect(x-44,93,88,208);
   for(const sign of [-1,1])line([x+sign*44,94,x+sign*44,299],ink+'af',1.6);
   for(let j=0;j<4;j++){
    const y=110+((j*47+p*260)%188);
    line([x-34,y-7,x,y+5,x+34,y-7],light+'73',2)
   }
  }
  if(!reduced)for(let i=0;i<32;i++){
   const y=305-((t*33+i*79)%286);
   diamond(14+(i*211%395)+7*Math.sin(t*2+i),y,1+i%3,ink+'a5')
  }
  w.strikes.forEach(enemy);
  team.forEach(hero);
  // Every valid pair contributes. Feature a different pair each boss wave.
  if(w.combos?.length&&!reduced){
   const cycle=b.week?w.n-1:w.n/5-1;
   const pair=w.combos[cycle%w.combos.length];
   const origins=pair.positions.map(j=>[xAt(j%3),147+58*Math.floor(j/3)]);
   const u=ramp(.07,.59);
   if(u>0&&u<1){
    const target=pair.boss.shield?[210,274]:[xAt(focus),78];
    hqComboFx(pair,origins,target,u);
    const labelX=xAt(focus===2?0:2);
    g.fillStyle='#091527e0';g.beginPath();g.roundRect(labelX-84,21,168,24,10);g.fill();
    text('คอมโบ  /  '+pair.name,labelX,38,pair.color,14)
   }
  }
  if(w.skill&&p>.21&&p<.82){
   g.save();g.globalAlpha*=Math.min(1,ramp(.21,.32),1-ramp(.69,.82));
   for(const x of [94,210,326]){
    if(w.skill===2){
     g.beginPath();g.arc(x,302,54,pi,turn);g.fillStyle='#63dfff44';g.fill();
     g.strokeStyle='#b6ffff';g.lineWidth=2;g.stroke();
     ring(x,302,54,6,'#75dfff',2)
    }else if(p<.59){
     const y=290-ramp(.22,.49)*206;
     groundWash(g,x,y,31,49,'#ff992acc');
     line([x-13,y+16,x,y,x+13,y+16],'#ffdf62',5);
     line([x,y+34,x,y],'#fffadd',3)
    }
   }
   g.restore()
  }
  w.strikes.forEach(strike);
  if(!reduced&&w.skills)for(const v of w.skills){
   // Match the animation to the lane and star level saved in this battle.
   if(v.key==='forge'&&!w.extra)continue;
   const start={nova:.04,pack:.24,ward:.44,forge:.69}[v.key];
   const u=ramp(start,start+.25);
   if(!u||u>=1)continue;
   const x=xAt(v.lane),y=147+58*Math.floor(v.j/3);
   const strength=Math.sin(u*pi);
   g.save();g.globalAlpha*=Math.min(1,4*strength);
   if(v.key==='nova'){
    for(const X of [94,210,326]){
     const Y=28+u*57;
     line([X+18,Y-18,X,Y],v.color,3);diamond(X,Y,7,'#fff6fe');
     if(u>.58)burst(X,78,38,v.color,(u-.58)/.42)
    }
   }else if(v.key==='pack'){
    for(const d of [-10,0,10]){
     const Y=72+(1-u)*39;
     line([x+d-10,Y+15,x+d+9,Y-13],v.color,3*strength)
    }
   }else if(v.key==='ward'){
    for(const d of [-1,1])line([x+d*42,112,x+d*42,276,x,290],v.color,2.8*strength);
    ring(x,113,42,9,v.color,2*strength)
   }else{
    for(const X of [94,210,326]){
     const Y=291-30*u;
     line([X-6,Y,X+6,Y],v.color,4);line([X,Y-6,X,Y+6],v.color,4)
    }
   }
   const sign=v.lane===2?-1:1;
   hqSignatureFx(v,x+sign*32,y-9,u);
   text(v.name,x,y+20,v.color,14);
   g.restore()
  }
  if(hit){
   if(!w.gate)text('ประตูแตก',210,306,'#ffac89',17);
   else if(w.heal)text('ซ่อมกำแพง +'+w.heal,210,306,'#abffd5',15);
   else if(blocked)text('สกัดได้ทั้ง 3 ช่อง',210,306,'#ffdf94',15)
  }else text(name+'   ช่อง'+label,210,306,light,16)
 }finally{g.restore()}
}
