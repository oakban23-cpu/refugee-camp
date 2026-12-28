// node dev/tests/dawn-sound.js — exercise the real clip timeline with a fake audio clock.
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const source=fs.readFileSync(require.resolve('../../dawn-sound'),'utf8');
async function run(available=true){
 const played=[],active=new Set();
 const param=()=>({value:0,setTargetAtTime(){}});
 const node=()=>({connect(){},disconnect(){},gain:param(),pan:param(),playbackRate:param(),
  threshold:param(),knee:param(),ratio:param(),attack:param(),release:param(),
  start(t,offset,length){
   assert(offset>=0&&length>0&&offset+length<=36.92);
   played.push([t,offset]);active.add(this)
  },stop(){active.delete(this)}});
 const ctx={state:'running',currentTime:0,createGain:node,createBufferSource:node,
  createDynamicsCompressor:node,createStereoPanner:node,decodeAudioData:async()=>({duration:36.92})};
 const env={P:{ph:'fight',t:0},W:400,HX:()=>90,DX:()=>220,acx:()=>ctx,sfxDest:node,
  CFGV:{vs:.9},muted:false,document:{hidden:false},setTimeout:f=>f(),
  fetch:async()=>({ok:available,arrayBuffer:async()=>new ArrayBuffer(8)})};
 const audio=vm.runInNewContext(source+';combat',env);
 await new Promise(resolve=>setImmediate(resolve));
 assert.equal(audio.fallback(),!available);
 if(!available)return;
 const tick=dt=>{env.P.t+=dt;ctx.currentTime=env.P.t;return audio.tick()};
 tick(0);
 const delays=[1.5,.72,1.35,1.95,1.2,3.05,2.9,3.25],starts=new Set();
 for(const [i,d] of delays.entries()){
  const n=played.length;
  audio.cast(i);starts.add(played[n][1]);tick(d-.01);
  assert.equal(played.length,n+1);
  assert(tick(.01)<1,'duck on impact');
  assert.equal(played.length,n+(i===0?3:2));
  tick(4)
 }
 assert.equal(starts.size,8);
 let n=played.length;
 env.muted=true;audio.cast(2);audio.attack(.9);tick(4);
 env.muted=false;env.CFGV.vs=0;audio.event('glide');env.CFGV.vs=1;
 assert.equal(played.length,n);
 audio.cast(7);env.document.hidden=true;tick(.2);env.document.hidden=false;tick(4);
 assert.equal(played.length,n+1);
 audio.cast(4);env.P.ph='end';tick(2);assert.equal(played.length,n+2);
 for(const k of [.1,.5,.8])audio.attack(k);
 assert.equal(new Set(played.slice(-3).map(p=>p[1])).size,3);
 const final=played.length;audio.stop();tick(4);assert.equal(played.length,final)
}
run().then(()=>run(false)).then(()=>console.log('Dawn audio cues, mute, transition and fallback passed'));
