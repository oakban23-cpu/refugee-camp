// node dev/tests/kill-streak.js
const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
const {pageBytes}=require('../../page');
const code=fs.readFileSync(path.resolve(__dirname,'../../kill-streak.js'),'utf8');
const flush=()=>new Promise(r=>setImmediate(r));
async function test(file){
 const src=pageBytes(file).toString();
 for(const key of [code,'killStreak.world(now)','killStreak.screen(performance.now())',
  'killStreak.credit(m.id,m.t,killer)','killStreak.credit(mobId,tt,killer)',
  'me.down=8;killStreak.clear()','function reset(){killStreak.clear()',
  'function gameOver(){killStreak.clear()','if(m)killStreak.stop()']){
  assert.equal(src.split(key).length,2,key.slice(0,55))
 }
 let now=3000,depth=0,stops=0,loads=0,rings=0;
 const labels=[],sounds=[],motion={matches:false},stack=[];
 const g={globalAlpha:1,save(){depth++;stack.push(this.globalAlpha)},restore(){depth--;this.globalAlpha=stack.pop()},
  fillText(s,...args){labels.push(s);assert.ok(args.every(Number.isFinite))},
  ellipse(...args){rings++;assert.ok(args.every(Number.isFinite))}};
 for(const k of ['beginPath','moveTo','lineTo','closePath','fill','stroke','translate','scale','fillRect'])
  g[k]=(...args)=>assert.ok(args.every(Number.isFinite),k);
 const bus={},audio={state:'running',currentTime:8,decodeAudioData:async()=>true,
  createBufferSource:()=>({connect(){},start(t,offset,d){sounds.push([offset,d])},stop(){stops++}}),
  createGain:()=>({gain:{value:1},connect(dest){assert.equal(dest,bus)}})};
 const app=vm.createContext({g,performance:{now:()=>now},me:{x:100,y:95,cls:'mage',down:0},uid:'me',
  ov:{hidden:true},document:{hidden:false},curMap:1,muted:false,over:false,W:360,H:640,
  LOWQ:false,LITEQ:false,matchMedia:()=>motion,isDg:()=>false,hudTY:()=>0,CFGV:{streak:2,vs:.8,vfx:1},
  fetch:async url=>{assert.equal(url,'/kill-streak-v1.mp3');loads++;return {ok:true,arrayBuffer:async()=>new ArrayBuffer(4)}},
  acx:()=>audio,sfxDest:()=>bus,tone(){},noise(){}});
 const ks=vm.runInContext(code+'\nkillStreak',app);
 const frame=()=>{labels.length=0;rings=0;ks.world(now);ks.screen(now);assert.equal(depth,0);assert.equal(g.globalAlpha,1)};
 const give=(a,b)=>{for(let i=a;i<=b;i++)ks.credit(i,i%3,'me')};
 ks.credit(3,0,'ally');ks.credit(4,3,'me');ks.credit(-1,1,'me');ks.credit(1,0,'');
 assert.equal(ks.count,0);assert.equal(loads,0);
 give(1,1);frame();assert.equal(labels.length,0);
 now+=5999;give(1,2);frame();assert.equal(ks.count,2);assert.ok(labels.includes('×2'));
 for(const [start,end,tier,title] of [[3,5,1,'ล่าต่อเนื่อง'],[6,10,2,'สังหารหมู่'],[11,20,3,'หยุดไม่อยู่'],[21,50,4,'ตำนานนักล่า']]){
  now+=2450;give(start,end);frame();await flush();
  assert.equal(ks.tier,tier);assert.equal(ks.count,end);assert.ok(labels.includes(title));assert.ok(rings>0);
  assert.deepEqual(sounds.at(-1),[(tier-1)*2,1.98]);frame()
 }
 assert.equal(loads,1);assert.equal(sounds.length,4);
 now+=6000;frame();assert.equal(ks.count,0);assert.equal(stops,4);
 give(60,110);frame();await flush();assert.equal(sounds.length,5);assert.equal(sounds.at(-1)[0],6);
 app.me.down=1;frame();assert.equal(ks.count,0);give(1,10);assert.equal(ks.count,0);
 app.me.down=0;app.CFGV.streak=1;give(1,10);frame();assert.equal(ks.count,10);
 app.curMap++;frame();assert.equal(ks.count,0);
 app.CFGV.streak=0;give(1,10);frame();assert.equal(ks.count,0);
 app.CFGV.streak=2;app.muted=true;motion.matches=true;give(1,5);frame();assert.equal(rings,0);
 assert.ok(labels.includes('×5'));app.muted=false;app.W=568;app.H=320;frame();assert.ok(labels.includes('KILL STREAK'));
 app.over=true;frame();assert.equal(ks.count,0);app.over=false;app.CFGV.vs=0;give(1,5);frame();
 await flush();assert.equal(sounds.length,5);ks.clear();
 app.CFGV.vs=1;give(1,5);frame();ks.stop();await flush();assert.equal(sounds.length,5)
}
(async()=>{
 for(const file of ['public/index.html','dev/src/index.html'])await test(file);
 console.log('OK: Kill Streak in both builds, milestones, one announcer, mute, reset, timing, visibility and reduced motion')
})().catch(e=>{console.error(e);process.exitCode=1});
