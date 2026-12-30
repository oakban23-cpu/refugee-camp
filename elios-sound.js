// One stereo sprite for the awakened form. Short transient layers are synthesized
// on the same clock so the cast still has a distinct sound while the bank loads.
const eliosAudio=(()=>{
 let bank=null,pending=null,retryAt=0,focusUntil=0;
 const voices=new Set();
 const combo=new Set(['eliosEdge','eliosLift','eliosWheel','eliosPierce','eliosRend']);
 const skills=['eliosBlade','eliosSpear','eliosGenesis','eliosMercy','eliosSun','eliosStorm'];
 function prepare(){
  if(bank||pending||typeof fetch!=='function'||performance.now()<retryAt)return pending;
  const a=aOk();
  if(!a)return;
  pending=fetch('/elios-impact-v1.mp3').then(r=>{
   if(!r.ok)throw Error('Elios sound unavailable');
   return r.arrayBuffer()
  }).then(bytes=>new Promise((ok,no)=>a.decodeAudioData(bytes,ok,no)))
  .then(buf=>{if(buf.duration<19)throw Error('Incomplete Elios sound');bank=buf})
  .catch(()=>{retryAt=performance.now()+12000})
  .finally(()=>{pending=null});
  return pending
 }
 function release(v){
  voices.delete(v);
  const t=v.a.currentTime;
  v.out.gain.setTargetAtTime(0,t,.008);
  for(const node of v.nodes)node.stop(t+.043)
 }
 function stop(){
  focusUntil=0;
  for(const v of voices)release(v)
 }
 function play(name){
  if(muted)return;
  const a=aOk();if(!a)return;
  const bus=abus();if(!bus)return;
  prepare();
  const t=a.currentTime,minor=combo.has(name),major=skills.includes(name);
  for(const v of voices){
   if(v.end<t){voices.delete(v);continue}
   if(v.name===name)release(v);
   else if(major&&v.minor)v.out.gain.setTargetAtTime(.33,t,.024)
  }
  if(major)focusUntil=t+(name==='eliosGenesis'?1.14:.56);
  while(voices.size>=5)release(voices.values().next().value);
  const out=a.createGain(),v={name,minor,a,out,nodes:new Set(),end:t};
  out.gain.value=minor&&t<focusUntil?.47:1;
  out.connect(bus.in);voices.add(v);
  function layer(src,processor,vol,at,dur,delay=0,pan=0){
   const time=t+delay,end=time+dur,amp=a.createGain();
   let last=src;
   if(processor){src.connect(processor);last=processor}
   last.connect(amp);last=amp;
   if(pan&&a.createStereoPanner){
    const pos=a.createStereoPanner();pos.pan.value=pan;amp.connect(pos);last=pos
   }
   last.connect(out);
   const gain=amp.gain;
   gain.setValueAtTime(0,time);
   gain.linearRampToValueAtTime(vol,time+at);
   if(src.buffer===bank&&bank)gain.setValueAtTime(vol,time+dur*.74);
   gain.exponentialRampToValueAtTime(.0001,end);
   v.end=Math.max(v.end,end);
   v.nodes.add(src);
   src.onended=()=>{v.nodes.delete(src);if(!v.nodes.size){voices.delete(v);out.disconnect()}};
   return time
  }
  function clip(offset,len,vol,rate=1,delay=0,pan=0){
   if(!bank)return;
   const src=a.createBufferSource();src.buffer=bank;src.playbackRate.value=rate;
   src.start(layer(src,null,vol,.003,len/rate,delay,pan),offset,len)
  }
  function hit(f0,f1,dur,vol,delay=0,pan=0,type='sine'){
   const src=a.createOscillator();src.type=type;
   const start=layer(src,null,vol,.006,dur,delay,pan);
   src.frequency.setValueAtTime(f0,start);src.frequency.exponentialRampToValueAtTime(f1,start+dur*.61);
   src.start(start);src.stop(start+dur)
  }
  function air(f0,f1,dur,vol,delay=0,pan=0,attack=.012){
   if(!bus.nb)return;
   const src=a.createBufferSource(),bp=a.createBiquadFilter();
   src.buffer=bus.nb;src.loop=true;bp.type='bandpass';bp.Q.value=1.12;
   const start=layer(src,bp,vol,attack,dur,delay,pan);
   bp.frequency.setValueAtTime(f0,start);bp.frequency.exponentialRampToValueAtTime(f1,start+dur*.78);
   src.start(start,Math.random());src.stop(start+dur)
  }
  // Bass plus a grainy low-mid transient so small phone speakers keep the punch.
  function weight(vol,dur,delay=0){
   hit(148,43,dur,vol,delay);hit(319,92,dur*.59,vol*.43,delay+.005,0,'triangle');
   air(1670,153,dur*.73,vol*.59,delay)
  }
  const cut=(pan,delay)=>{air(4300,480,.23,.29,delay,pan,.038);hit(1920,1700,.33,.046,delay+.03,pan)};
  switch(name){
   case 'eliosBlade':
    clip(.03,.73,.58,1.65,0,-.54);clip(1.04,.74,.56,1.48,.104,.56);
    cut(-.68,0);cut(.68,.112);weight(.24,.42,.114);break;
   case 'eliosSpear':
   case 'eliosLance':
    clip(2.73,1.47,.65,1.25);air(4500,170,.26,.27,0,0,.082);
    weight(.32,.66,.153);hit(1014,933,.67,.075,.152);break;
   case 'eliosGenesis':
    clip(4.994,2.01,.62,.93);clip(16.99,1.9,.36,.95,.28);
    air(190,3900,.51,.22,0,0,.19);weight(.31,.81);weight(.34,1.24,.31);
    hit(640,613,1.45,.077,.29,-.44);hit(951,919,1.29,.052,.34,.5);break;
   case 'eliosMercy':
    clip(7.49,2.1,.83,1.1);air(230,2400,.6,.29,0,-.47,.19);air(490,3600,.71,.24,.088,.55,.23);
    hit(124,188,.81,.21);hit(808,821,1.21,.08,.075,-.22);hit(1791,1810,1.42,.032,.13,.4);break;
   case 'eliosSun':
    clip(9.994,2.1,.57,1.12);weight(.33,.94);
    air(510,140,.95,.5,.042);air(1310,285,.6,.21,.072,-.55);air(2210,515,.56,.17,.104,.56);break;
   case 'eliosStorm':
    clip(12.488,1.97,.7);clip(12.49,.42,.42,.82,.163,-.57);
    air(6900,1330,.19,.42);air(6300,570,.26,.33,.16,.62);weight(.29,.71,.044);
    clip(5.04,1.6,.31,.81,.21);hit(89,41,1.32,.22,.23);break;
   case 'eliosRise':
    clip(15.15,1.77,.46,1.05);air(200,4600,.71,.27,0,0,.28);hit(83,141,.68,.2);break;
   case 'eliosBreak':
    weight(.31,.78);clip(17,1.77,.42,1.14);air(5900,280,.37,.2);break;
   case 'eliosOpen':
    clip(7.5,.77,.53,1.21,0,-.57);clip(7.5,.77,.53,1.13,.09,.62);
    air(3000,260,.53,.31,0,-.6,.15);air(3200,390,.55,.26,.076,.61,.16);break;
   case 'eliosCrown':
    clip(5,1.91,.41,1.13);weight(.28,.94);hit(755,743,1.12,.052);hit(1511,1494,1.26,.035,.043,.26);break;
   case 'eliosEdge':
    clip(.05,.51,.31,1.61,0,-.46);cut(-.42,0);hit(198,76,.24,.146);break;
   case 'eliosLift':
    clip(1.06,.53,.32,1.42,0,.45);air(530,4500,.25,.23,0,.46,.072);hit(1380,1500,.23,.041,.04);break;
   case 'eliosWheel':
    air(3800,530,.26,.28,0,-.7,.07);air(1650,5000,.23,.23,.088,.76,.065);
    clip(.04,.55,.29,1.52,.04,.4);break;
   case 'eliosPierce':
    clip(2.78,.72,.39,1.62);air(4700,340,.3,.27,0,.28);weight(.18,.32,.066);break;
   case 'eliosRend':
    clip(16.997,1.92,.59,1.04);weight(.32,.8);air(5100,420,.24,.31);
    hit(1280,1120,.51,.048,.027);air(3500,1500,.64,.14,.11,-.45);break
  }
 }
 const names=[...skills,...combo,'eliosLance','eliosRise','eliosBreak','eliosOpen','eliosCrown'];
 const cues=Object.fromEntries(names.map(n=>[n,()=>play(n)]));
 return {prepare,stop,cues,skills}
})();
