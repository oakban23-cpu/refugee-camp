// node dev/tests/elios-sound.js
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const source=fs.readFileSync(require.resolve('../../elios-sound'),'utf8');
const bank=fs.readFileSync(require.resolve('../../public/elios-impact-v1.mp3'));
assert(bank.length>100000 && bank.length<512000);
async function run(online){
 let calls=0,now=0,tag='',oscillators=0;
 const playing=new Set(),samples=[],args=[];
 function valid(...v){assert(v.every(Number.isFinite))}
 const param=()=>({value:0,setValueAtTime:valid,setTargetAtTime:valid,linearRampToValueAtTime:valid,exponentialRampToValueAtTime:valid});
 const node=()=>({connect(){},disconnect(){},gain:param(),frequency:param(),pan:param(),Q:param(),playbackRate:param(),
  start(t,offset,len){
   assert(t>=now);args.push(tag);
   if(!this.buffer){oscillators++;return}
   if(this.buffer.duration===20){
    assert(offset>=0&&len>0&&offset+len<=20);
    samples.push([tag,t-now,offset,this.playbackRate.value]);this.end=t+len/this.playbackRate.value;playing.add(this)
   }
  },stop(){playing.delete(this)}});
 const ctx={get currentTime(){return now},createGain:node,createBufferSource:node,createOscillator:node,
  createBiquadFilter:node,createStereoPanner:node,decodeAudioData(bytes,ok){assert.equal(bytes.length,bank.length);ok({duration:20})}};
 const state={muted:false,performance:{now:()=>now*1000},aOk:()=>ctx,abus:()=>({in:node(),nb:{duration:2}}),
  fetch:async url=>{calls++;assert.equal(url,'/elios-impact-v1.mp3');return {ok:online,arrayBuffer:async()=>bank}}};
 const sound=vm.runInNewContext(source+'\neliosAudio',state);
 await Promise.all([sound.prepare(),sound.prepare()]);
 assert.equal(calls,1);assert.equal(new Set(sound.skills).size,6);
 for(const name of Object.keys(sound.cues)){
  tag=name;const before=args.length;const prev=samples.length;
  sound.cues[tag]();assert(args.length>before);
  if(online)assert(samples.length>prev);
  now+=.1;
  for(const src of playing)if(src.end<=now){playing.delete(src);src.onended()}
 }
 assert(oscillators>0);assert.equal(!!samples.length,online);
 if(online){
  const cuts=sound.skills.map(name=>samples.find(row=>row[0]===name)[2]);
  assert.equal(new Set(cuts).size,6);
  for(let i=0;i<10;i++)sound.cues[sound.skills[i%6]]();
  sound.cues.eliosStorm();sound.cues.eliosStorm();assert(playing.size<=12)
 }
 state.muted=true;sound.stop();assert.equal(playing.size,0);
 const n=args.length;sound.cues.eliosGenesis();assert.equal(args.length,n);
 assert.equal(calls,1)
}
run(true).then(()=>run(false)).then(()=>console.log('Elios audio passed: 6 skills, intro, 5 combo beats, sample timing, mute, overlap and offline fallback'));
