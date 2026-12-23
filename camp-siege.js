'use strict';
// Art only. Old reports, drills and real raids all use the same Commander.siege result.
function siegeAssets(){
 if(typeof Image==='undefined')return null;
 if(!siegeAssets.cache){
  const cache={ready:false};siegeAssets.cache=cache;
  cache.images=['field','units'].map(name=>{
   const im=new Image();im.src='/siege-'+name+'.webp';return im
  });
  cache.loaded=Promise.all(cache.images.map(im=>im.decode())).then(()=>cache.ready=true,()=>false)
 }
 return siegeAssets.cache
}
function drawSiege(images,b,w,team,kind,p,still,live=false){
 const [field,sheet]=images,[wall,tower]=b.fort||[0,0],pi=Math.PI;
 const hit=p>.63,broken=hit&&!w.gate,gateX=48,gateY=181;
 const time=w.n*3+p*(w.boss?4.2:2.2);
 const clamp=q=>Math.max(0,Math.min(1,q));
 const ramp=(a,z)=>clamp((p-a)/(z-a));
 const arc=(a,z)=>Math.sin(pi*ramp(a,z));
 const colors=['#84e3ff','#ffb347','#ffeb99','#d7a0ff','#81ffbc','#ffa5fa','#bcff77','#ff9862','#7ffff7'];
 function line(x,y,X,Y,color,width){
  g.beginPath();g.moveTo(x,y);g.lineTo(X,Y);g.strokeStyle=color;g.lineWidth=width;g.stroke()
 }
 function label(text,x,y,color,size=11){
  g.font='bold '+size+'px "Noto Sans Thai",sans-serif';g.textAlign='center';g.strokeStyle='#180f1e';g.lineWidth=3;g.strokeText(text,x,y);g.fillStyle=color;g.fillText(text,x,y)
 }
 function sprite(k,x,y,h){
  const [a,d,width,height]=[[22,40,568,532],[610,130,630,433],[27,640,554,560],[706,565,448,670]][k],size=h*width/height;
  g.drawImage(sheet,a,d,width,height,x-size/2,y-h,size,h)
 }
 function burst(x,y,q,color,radius){
  if(q<=0||q>=1||still)return;
  g.save();g.globalAlpha=1-q;
  for(let i=0;i<13;i++){
   const a=i*2.4,r=radius*(.4+i%4*.17),dx=Math.cos(a)*r,dy=Math.sin(a)*r;
   line(x+dx*q,y+dy*q+q*q*9,x+dx*q*.6,y+dy*q*.6+q*q*9,i%2?color:'#fff7ba',1+i%3)
  }
  g.restore()
 }
 function missile(x,y,X,Y,q,lift,color,type){
  if(still||q<=0||q>=1)return;
  g.save();
  const at=u=>[x+(X-x)*u,y+(Y-y)*u-4*lift*u*(1-u)];
  const [a,d]=at(q);
  if(type==='arrow'){
   g.translate(a,d);g.rotate(Math.atan2(Y-y-4*lift*(1-2*q),X-x));
   line(-21,0,0,0,'#46241a',2.6);line(-20,0,0,0,color,1);
   for(const side of [-1,1])line(-4,side*2,1,0,'#fff7da',1.4)
  }else{
   for(let k=8;k>=0;k--){
    const [u,v]=at(Math.max(0,q-k*.009));
    g.globalAlpha=(9-k)/10;g.fillStyle=k?color:'#fffce6';
    g.beginPath();g.arc(u,v,(type==='rock'?6:4)*(1-k*.105),0,pi*2);g.fill()
   }
   if(type==='rock'){g.globalAlpha=1;g.fillStyle='#45261e';g.beginPath();g.arc(a,d,5,0,pi*2);g.fill()}
  }
  g.restore()
 }
 const ys=[111,175,239],advance=ramp(.01,.41),recoil=ramp(.57,.91);
 const finalStand=w.n===10&&w.gate>0;
 const enemyX=i=>398-advance*(w.boss&&i===1?87:121)+(w.strikes[i].damage?-74:93)*recoil+
   (finalStand&&w.strikes[i].damage?194*ramp(.76,1):0);
 function squad(i){
  const chief=w.boss&&i===1,st=w.strikes[i],x=enemyX(i),y=ys[i],repelled=!st.damage;
  const count=chief?1:3+Math.min(2,Math.floor(w.n/4));
  for(let k=count-1;k>=0;k--){
   const X=x+Math.floor((k+1)/2)*35,Y=y+(k?(k%2?-17:17):0);
   g.save();g.globalAlpha=repelled?1-ramp(.72,.99):finalStand?1-ramp(.79,.99):1;
   const scale=chief?(w.n===10?3.75:3.1):k?1.04:1.42;
   g.translate(X,Y-11*scale+2*Math.sin(time*9+k));g.scale(scale,scale);
   drawMonT(0,0,chief?kind%10:k?((k+w.n)%3):kind%10,time+k,-1,0,!still&&p>.49&&p<.56?.44:0,Math.floor(kind/10));
   g.restore()
  }
  burst(x,y-20,ramp(.49,.71),chief?'#ffe578':'#ffa379',chief?58:32);
  if(chief&&p<.71){
   const blaze=w.n===10?'#ff6338':'#9af268';
   for(let k=-1;k<=1;k++){
    const q=ramp(.36+k*.02,.63);
    missile(x-25,y-39,st.damage?57:189,ys[i]+k*38-12,q,20,blaze,'magic')
   }
  }
 }
 function defender(j){
  const a=team[j],u=b.units[j];if(!a||!u)return;
  const i=j%3,row=Math.floor(j/3),job=Commander.heroes[u.i].job;
  const melee=[0,1,5,7].includes(job),delay=.018*i+.024*row;
  const wind=arc(.22+delay,.63+delay),strike=ramp(.29+delay,.51+delay);
  const entry=w.n===1?ramp(.015*row,.24+.015*row):1;
  const x=gateX+entry*(145-47*row)+(melee?55:6)*wind-(w.strikes[i].damage?19:0)*arc(.63,.91);
  const y=gateY+(ys[i]-gateY+5*(row-1))*entry;
  const {cls,gear,branch,reborn}=a,color=colors[job];
  g.save();g.translate(x,y-16);g.scale(1.07,1.07);cpShadow(0,15,14);
  CHA={mv:entry<1||melee&&wind>.23?1:0,fx:1,cast:null,it:0};CHS={h:0,c:0};CHE=null;DC3=reborn;
  campRegalia(u.star||1,time);
  drawChar(0,0,cls,1,time*8+j,lkc(gear.h),time,lkc(gear.b),lkc(gear.w),lkc(gear.a),branch,wind*.23,gear);
  g.restore();
  if(still||strike<=0||strike>=1)return;
  if(melee){
   g.save();g.translate(x+13,y-19);g.rotate(-1.25+strike*2.7);
   for(let k=0;k<3;k++){
    g.strokeStyle=k===1?'#fff9cd':color;g.lineWidth=2;
    g.beginPath();g.arc(0,0,23+k*2,-1.42,.26);g.stroke()
   }
   g.restore()
  }else missile(x+8,y-20,enemyX(i),ys[i]-22,strike,22,color,job===2||job===6?'arrow':'magic')
 }
 g.save();
 try{
  g.lineCap='round';g.lineJoin='round';g.drawImage(field,0,0,420,320);
  if(!broken){
   for(let i=0;i<6;i++){
    const h=34-Math.abs(i-2.5)*3;
    g.fillStyle=i%2?'#562d1d':'#7d4627';g.fillRect(39+i*3,gateY-h,3,h)
   }
   for(const y of [161,174])line(39,y,57,y,'#322121',3)
  }
  if(w.n===1&&!still&&p<.48){
   for(let i=0;i<4;i++){
    const q=ramp(.015*i,.33+i*.048);
    if(q<1)campFolk(46+(151+i*31)*(1-q),170+(i%2?1:-1)*38*(1-q),{k:i,s:.77,f:-1,run:true,c:['#cd7644','#728cc0'][i%2]},time)
   }
  }
  if(tower)sprite(3,26,103,72);
  const wallUp=hit?w.wall:w.before[0];
  if(wallUp){
   for(let j=0;j<2;j++)sprite(2,17+j*25,206-j*7,32);
   if(wall)for(let j=0;j<2;j++)sprite(2,32+j*18,53-j*12,27)
  }
  if(w.n>=3){
   const x=421-54*advance,y=86;
   sprite(0,x,y,51);
   const q=ramp(.26,.63),blocked=!w.damage;
   missile(x+15,y-44,blocked?183:62,blocked?96:118,q,44,'#ff8030','rock');
   burst(blocked?183:62,blocked?96:118,ramp(.63,.81),'#ff9143',40)
  }
  for(let i=0;i<3;i++){
   squad(i);
   for(let row=2;row>=0;row--)defender(row*3+i);
   if(w.before[0]>0){
    for(let k=0;k<2;k++)missile(32+k*11,wall&&i===0?33:187,enemyX(i)+k*16,ys[i]-18,ramp(.13+.04*k+i*.03,.43+.04*k+i*.03),38,'#ffd477','arrow')
   }
   if(tower){
    missile(26,45,enemyX(i),ys[i]-17,ramp(.18+.05*i,.46+.05*i),19,'#5beeff','magic');
    burst(enemyX(i),ys[i]-18,ramp(.46+.05*i,.63+.05*i),'#8ceaff',26)
   }
   const st=w.strikes[i];
   if(hit&&st.damage){
    missile(209,ys[i]-15,54,ys[i]-4,ramp(.60,.74),14,'#ff7c34','magic');
    burst(56,ys[i],ramp(.69,.96),'#ff7434',38)
   }
  }
  if(w.lane!==undefined){
   for(let i=0;i<3;i++){
    const x=45+84*(w.n===1?ramp(0,.27):1)+15*arc(.22,.57);
    sprite(2,x-8,ys[i]+15-(still?0:Math.abs(Math.sin(time*9))*2),34);
    missile(x,ys[i],enemyX(i),ys[i]-15,ramp(.2,.5),22,'#fff2bb','arrow')
   }
   const lane=w.lane,selected=lane>=0,y=selected?ys[lane]:ys[1];
   const dash=selected?arc(.39,.84):0,x=155+95*dash;
   if(live){
    g.save();g.translate(x,y-13);g.scale(1.28,1.28);
    CHA={mv:dash,fx:1,cast:null,it:0};CHS={h:0,c:0};CHE=null;DC3=0;
    cpShadow(0,15,16);
    drawChar(0,0,me.cls,1,time*8,myLk('h'),time,myLk('b'),myLk('w'),myLk('a'),c2v(),dash*.23,me.eq);
    g.restore();label('คุณ',x,y-50,'#9afaff',10)
   }
   if(selected){
    g.save();g.globalAlpha=.65;line(115,y+10,310,y+10,'#8afaff',2);g.restore();
    missile(x,y-18,enemyX(lane),y-20,ramp(.4,.55),9,'#5deaff','magic');
    burst(enemyX(lane),y-24,ramp(.51,.81),'#51efff',57);
    if(p>.5&&p<.84)label('+650',enemyX(lane),y-42,'#9ffaff',15)
   }
  }
  if(w.n>=4){
   const breach=w.strikes[1].damage>0;
   const x=450-107*advance-(breach?252:-67)*ramp(.42,.65);
   g.save();g.globalAlpha=1-ramp(.73,.96);sprite(1,x,226-36*ramp(.44,.65)+Math.sin(time*17),47);g.restore();
   if(breach)burst(58,178,ramp(.65,.93),'#ff9039',48)
  }
  if(w.skill===2&&!still&&p>.15&&p<.85){
   g.save();g.globalAlpha=arc(.15,.85);g.strokeStyle='#a3faff';g.fillStyle='#54bcff44';g.lineWidth=3;
   g.beginPath();g.ellipse(72,166,33,109,0,0,pi*2);g.fill();g.stroke();g.restore()
  }
  if(w.skill===1)for(let i=0;i<3;i++)missile(90,14,enemyX(i),ys[i],ramp(.24,.51),24,'#ff9d27','magic');
  if(!wallUp)for(const y of [100,238])ruinFx(g,39,y,time,false,.69);
  if(broken){
   ruinFx(g,48,181,time,true,1.03,still?1:ramp(.63,.96));
   burst(48,169,ramp(.63,.98),'#ff6724',79);
   const site=Commander.damageInfo(b.hit).fires[0];
   if(site!==undefined&&p>.76&&typeof city!=='undefined'&&city.ready()){
    g.save();g.globalAlpha=ramp(.76,.91);
    g.fillStyle='#180e19ed';g.fillRect(257,197,158,77);
    city.draw(g,site,me.hq.camp.levels[0],296,266,60);
    ruinFx(g,296,253,time,false,.79);
    label(Commander.buildings[site],369,229,'#ffefce',11);
    label('ติดไฟ',369,248,'#ff995d',13);g.restore()
   }
  }
  if(hit&&w.heal)label('+'+w.heal,68,76,'#a0ffad');
  if(!live&&!hit&&w.boss)$('gdHit').textContent=(w.n===10?'ลาวาถล่ม':'รากไม้พันธนาการ')+' · เน้นช่องกลาง'+(w.skill===2?' · โล่ 75%':w.skill===1?' · โจมตี +500':'');
  for(let i=0;i<3;i++){
   const st=w.strikes[i],x=75+134*i;
   g.fillStyle='#101222de';g.fillRect(x-60,278,120,34);
   const ratio=1-Math.min(1,st.attack/st.target)*ramp(.27,.62);
   g.fillStyle='#582432';g.fillRect(x-53,302,106,4);g.fillStyle='#ff9064';g.fillRect(x-53,302,106*ratio,4);
   const desc=hit?(st.damage?'-'+st.damage:'ป้องกันได้'):st.attack+' / '+st.target;
   label(['ซ้าย','กลาง','ขวา'][i]+' · '+desc,x,296,hit?(st.damage?'#ffb193':'#b9ffc5'):'#ffebce',10)
  }
  if(broken||w.n===10&&hit){
   g.fillStyle='#160f1ada';g.fillRect(104,7,212,27);
   label(broken?'ประตูแตก':'ป้องกันเมืองสำเร็จ',210,26,broken?'#ff9e72':'#ffe29b',14)
  }
 }finally{g.restore()}
}
module.exports={source:()=>siegeAssets.toString()+'\n'+drawSiege.toString()+'\n'};
