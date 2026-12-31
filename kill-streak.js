// A personal, cosmetic chain. Only confirmed deaths reach credit(). A kill
// shared for quests or loot does not identify the player who dealt the damage.
const killStreak=(()=>{
 const windowMs=6000,marks=[5,10,20,50];
 const titles=['ล่าต่อเนื่อง','สังหารหมู่','หยุดไม่อยู่','ตำนานนักล่า'];
 const colors=['#9ffbe8','#ffbf43','#ff6042','#d17aff','#ffce4e'];
 const tau=Math.PI*2,clamp=x=>Math.max(0,Math.min(1,x));
 const reduced=typeof matchMedia==='function'?matchMedia('(prefers-reduced-motion: reduce)'):null;
 const recent=new Set();
 let zone=-1,count=0,tier=0,last=0,burstAt=-Infinity,pending=0;
 let sample=null,voice=null,request=0;
 function stop(){
  request++;
  if(voice){try{voice.stop()}catch(_){}voice=null}
 }
 function clear(){
  zone=curMap;count=tier=pending=last=0;burstAt=-Infinity;recent.clear();stop()
 }
 function enabled(){return CFGV.streak>0&&me.cls&&!(me.down>0)&&!over}
 function sync(now){
  if(zone!==curMap||count&&(!enabled()||now-last>=windowMs))clear()
 }
 // Four two-second segments in a single mono MP3. Decode only when needed
 // and use the game's effects bus, including its independent volume slider.
 function loadAudio(a){
  if(!sample)sample=fetch('/kill-streak-v1.mp3').then(r=>{
   if(!r.ok)throw Error('streak audio');
   return r.arrayBuffer()
  }).then(data=>a.decodeAudioData(data)).catch(()=>{sample=null;return null});
  return sample
 }
 function audible(){return CFGV.streak===2&&!muted&&CFGV.vs>0&&!document.hidden}
 function announce(level){
  stop();
  if(!audible())return;
  const ticket=request;
  try{
   const a=acx();if(!a||a.state!=='running')return;
   const root=[196,247,294,392][level-1];
   tone(110,.37,'triangle',.21,34);noise(.15,.12,2600);
   for(let i=0;i<=level;i++)tone(root*2**(i/4),.33,'sine',.09,root*2**(i/4),i*.064);
   loadAudio(a).then(buffer=>{
    if(!buffer||ticket!==request||!audible()||performance.now()-burstAt>900)return;
    const src=a.createBufferSource(),gain=a.createGain();
    src.buffer=buffer;gain.gain.value=.56;src.connect(gain);gain.connect(sfxDest(a));
    src.onended=()=>{if(voice===src)voice=null};
    src.start(a.currentTime+.045,(level-1)*2,1.98);voice=src
   }).catch(()=>{})
  }catch(_){}
 }
 function credit(id,type,owner){
  if(!owner||owner!==uid||!Number.isSafeInteger(id)||id<=0||![0,1,2].includes(type))return;
  const now=performance.now();sync(now);
  if(!enabled()||recent.has(id))return;
  if(recent.size>=256)recent.delete(recent.values().next().value);
  recent.add(id);last=now;count++;
  if(count===1&&audible()){
   try{const a=acx();if(a)loadAudio(a)}catch(_){}
  }
  if(count===marks[tier]){
   pending=++tier;burstAt=now
  }
 }
 function path(points,color){
  g.beginPath();g.moveTo(points[0],points[1]);
  for(let i=2;i<points.length;i+=2)g.lineTo(points[i],points[i+1]);
  g.closePath();g.fillStyle=color;g.fill()
 }
 function star(x,y,w,color){
  path([x,y-w,x+w*.21,y-w*.19,x+w*.85,y,x+w*.18,y+w*.2,x,y+w,x-w*.18,y+w*.2,
   x-w*.85,y,x-w*.2,y-w*.2],color)
 }
 function ring(r,w,color){
  g.beginPath();g.ellipse(0,0,r,r*.34,0,0,tau);
  g.lineWidth=w;g.strokeStyle=color;g.stroke()
 }
 // World-space pulse follows the player without changing movement or stats.
 function world(now){
  sync(now);
  const t=(now-burstAt)/1060;
  if(!tier||t<0||t>=1||!ov.hidden||document.hidden||reduced?.matches||CFGV.vfx===0)return;
  const color=colors[tier],lite=LOWQ||LITEQ,n=lite?8:10+4*tier;
  g.save();
  try{
   g.translate(me.x,me.y+12);
   g.globalAlpha*=1-t*t;
   const r=16+(1-(1-t)**3)*(20+tier*5);
   ring(r,3.4*(1-t),color+'66');ring(r,1.12,'#fffbd8');
   ring(r*.78,.85,color);
   for(let i=0;i<n;i++){
    const a=tau*(i/n+t*.09),k=(t*1.25+i%4*.13)%1;
    const x=Math.cos(a)*r*.76,y=Math.sin(a)*r*.27-7-k*(33+tier*7);
    const w=(1-k)*2.4+.26;
    path([x-w,y,x,y-10*w,x+w,y,x,y+2*w],color+'ae');
    if(!lite||i%2===0)star(x,y,w*1.75,'#fffce3')
   }
  }finally{g.restore()}
 }
 function screen(now){
  sync(now);
  // A single area attack can cross several milestones in one frame.
  if(pending){
   if(now-burstAt<700&&ov.hidden)announce(pending);
   pending=0
  }
  if(count<2||!ov.hidden||document.hidden)return;
  const calm=reduced?.matches||CFGV.vfx===0;
  const age=now-burstAt,flash=age<1700,full=flash&&H>=360;
  const color=colors[tier],life=clamp(1-(now-last)/windowMs);
  const top=hudTY(),w=full?88:60,slot=typeof bossHud==='undefined'?null:bossHud.slot;
  const x=slot?(slot.side?slot.cx-70:W/2+26):W/2;
  const y=slot?slot.end+(full?33:22):Math.min(H*.32,top+(isDg()?120:105));
  const scale=Math.min(slot?.side ? 0.62 : slot ? 0.82 : 1.13,W/350,H/425);
  const kick=calm?0:Math.max(0,1-(now-last)/220);
  const pulse=calm?0:Math.max(0,1-age/510);
  g.save();
  try{
   g.translate(x,y);g.scale(scale,scale);
   g.globalAlpha*=clamp(life*8);
   if(full){
    for(const side of [-1,1]){
     g.save();g.scale(side,1);
     for(let j=0;j<tier+1;j++){
      const a=w-15-j*4,b=-14+j*6;
      path([a,b,a+53-j*3+12*pulse,b-10,a+31-j*3,b+1,a,b+6],j%2?'#fff3bc':color);
      path([a,b+3,a+31-j*3,b-4,a+25-j*3,b+2,a,b+5],'#462030a8')
     }
     g.restore()
    }
   }
   g.scale(1+pulse*.13,1+pulse*.13);
   path([-w-5,-17,w+6,-17,w-6,15,-w+5,15],'#130f22e9');
   path([-w-6,-18,w+7,-18,w+5,-15,-w-4,-15],color);
   path([-w-4,-15,full?-23:-8,-15,full?-34:-18,12,-w+6,12],color+'3d');
   const nx=full?-56:-35;
   g.textAlign='center';g.textBaseline='middle';
   g.save();g.translate(nx,-.5);g.scale(1+kick*.22,1+kick*.22);
   g.font='900 italic 23px system-ui';g.fillStyle='#fff9d8';g.fillText('×'+count,0,0,full?54:42);g.restore();
   g.fillStyle=color;g.font=full?'900 15px system-ui':'bold 10px system-ui';
   g.fillText(full?titles[tier-1]:'KILL STREAK',full?26:19,0,full?100:64);
   const left=-w+6,range=2*w-13;
   g.fillStyle='#332839';g.fillRect(left,12,range,3);
   g.fillStyle=life<.25?'#ff5641':color;g.fillRect(left,12,range*life,3);
   star(left+range*life,13,3.3,'#fff7c9');
   if(full)for(let i=0;i<tier;i++)star((i-(tier-1)/2)*13,-18,5.1,'#fffbd6');
   if(full&&pulse>0&&!LOWQ&&!LITEQ){
    g.globalAlpha*=pulse;
    for(let i=0;i<16;i++){
     const a=i*tau/16;
     star(Math.cos(a)*(105+25*(1-pulse)),Math.sin(a)*(25+16*(1-pulse)),3+i%3,color)
    }
   }
  }finally{g.restore()}
 }
 return {credit,screen,world,clear,stop,get count(){return count},get tier(){return tier}}
})();
