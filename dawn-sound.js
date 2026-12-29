// One audio sprite for the duel. Offsets and durations in seconds, with 80 ms
// of silence between cuts so MP3 padding never bleeds into a neighbouring cue.
const combat=(()=>{
 const clips={
  wing:[0,.98],roar:[1.06,2.38],snarl:[3.52,1.41],void:[5.01,1.65],
  blast:[6.74,1.64],steel:[8.46,1.42],volley:[9.96,1.08],
  swords:[11.12,1.54],lance:[12.74,.76],wind:[13.58,3.18],solar:[16.84,2],
  arc:[18.92,1.27],thunder:[20.27,2.1],lock:[22.45,3.14],glass:[25.67,1.89],
  meteor:[27.64,2.92],ascend:[30.64,3.24],rift:[33.96,2.88]
 };
 // Windups and finishers follow the same game clock as the queued damage.
 const skills=[
  ['swords',.64,1.5,'steel',.94],['lance',.85,.72,'blast',.86],
  ['wind',.55,1.35,'glass',.73],['solar',.63,1.95,'blast',.91],
  ['arc',.66,1.2,'thunder',.99],['lock',.57,3.05,'glass',.96],
  ['meteor',.63,2.9,'blast',.93],['ascend',.85,3.25,'rift',1.13]
 ];
 const live=new Set(),queue=[];
 let ctx,bank,mix,limiter,disposed=false,ult=-20,last=-20,duck=0,phase;
 const silent=()=>muted||document.hidden||CFGV.vs===0;
 const fallback=()=>!silent()&&!bank&&!disposed;
 async function load(){
  try{
   ctx=acx();
   if(!ctx||!ctx.decodeAudioData)return;
   const response=await fetch('/dawn-combat.mp3');
   if(!response.ok||disposed)return;
   const decoded=await ctx.decodeAudioData(await response.arrayBuffer());
   if(disposed||decoded.duration<36.8)return;
   mix=ctx.createGain();
   limiter=ctx.createDynamicsCompressor();
   limiter.threshold.value=-9;limiter.knee.value=7;limiter.ratio.value=6;
   limiter.attack.value=.003;limiter.release.value=.15;
   mix.connect(limiter);limiter.connect(sfxDest(ctx));
   bank=decoded
  }catch(e){/* Offline or unsupported codec: keep the original synth. */}
 }
 function fade(voice){
  const t=ctx.currentTime;
  voice.gain.gain.setTargetAtTime(0,t,.014);voice.src.stop(t+.08);
  live.delete(voice)
 }
 function play(name,volume=1,pan=0,rate=1){
  if(!bank||disposed||silent()||ctx.state!=='running')return;
  const [offset,length]=clips[name];
  const t=ctx.currentTime;
  const src=ctx.createBufferSource(),gain=ctx.createGain();
  src.buffer=bank;src.playbackRate.value=rate;
  const voice={src,gain,end:t+length/rate};
  if(live.size>=10)fade(live.values().next().value);
  gain.gain.value=volume/Math.sqrt(1+.21*live.size);
  src.connect(gain);
  if(pan&&ctx.createStereoPanner){
   const p=ctx.createStereoPanner();p.pan.value=Math.max(-1,Math.min(1,pan));
   gain.connect(p);p.connect(mix)
  }else gain.connect(mix);
  src.onended=()=>live.delete(voice);
  src.start(t,offset,length);live.add(voice);
  duck=Math.max(duck,Math.min(.4,volume*.39))
 }
 function cast(i){
  sync();
  if(!bank||silent())return;
  const [start,v,delay,end,w]=skills[i];
  if(i===7)ult=P.t;
  play(start,v,(HX()/W-.5)*.84);
  queue.push({due:P.t+delay,end,w,i})
 }
 function attack(k){
  const v=P.t-ult<4.3?.14:.44;
  play(k<.4?'volley':k<.7?'snarl':'roar',v,(DX()/W-.5)*.65,k<.7?.88:1.16)
 }
 function event(type){
  sync();
  const key={roar:'roar',charge:'void',glide:'wing',hit:'blast',slash:'steel',battle:'snarl',end:'glass'}[type];
  play(key,{charge:.41,glide:.62,battle:.45,roar:.72}[type]||.93,type==='glide'?-.27:0);
  if(type==='slash')play('blast',.52,0,1.17)
 }
 function clear(){
  queue.length=0;
  for(const voice of live)fade(voice);
  duck=0
 }
 function sync(){
  // Discard pending impacts on exit, rapid dialogue advance or tab suspension.
  const next=P.dlg?P.ph+P.dlg.i:P.ph;
  if(phase!==next||silent()){
   if(phase!==undefined)clear();
   phase=next
  }
 }
 function tick(pausedDt){
  const dt=pausedDt??(P.t-last);last=P.t;
  sync();
  if(!bank||silent())return 1;
  for(const v of live)if(v.end<=ctx.currentTime)live.delete(v);
  duck*=Math.exp(-dt*3.4);
  for(let i=queue.length-1;i>=0;i--){
   const q=queue[i];if(q.due>P.t+.0001)continue;
   queue.splice(i,1);
   if(P.ph!=='fight')continue;
   play(q.end,q.w*(q.i!==7&&P.t-ult<4?.65:1),0,q.i===6?.81:q.i===1?1.14:1);
   if(q.i===0)play('blast',.44,0,1.25)
  }
  return 1-duck
 }
 function stop(){
  disposed=true;clear();bank=null;
  if(mix){
   const bus=mix,comp=limiter;
   setTimeout(()=>{bus.disconnect();comp.disconnect()},110)
  }
 }
 load();
 function clash(key,v,rate){
  if(fallback()){
   try{if(key==='steel')sShing(.042,0,0);else if(key==='rift'||key==='blast')proImpact(2.2);else sRumble(.68,.16,0)}catch(e){}
   return
  }
  play(key,v,0,rate)
 }
 return {fallback,cast,attack,event,clash,tick,stop}
})();
