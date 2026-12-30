// node dev/tests/dawn.js — exercise the actual composed prologue in both exports.
const assert=require('node:assert/strict'),vm=require('node:vm'),path=require('node:path');
const {pageBytes}=require('../../page');
for(const file of ['public/index.html','dev/src/index.html']){
 const page=pageBytes(path.resolve(__dirname,'../..',file)).toString();
 const js=page.split('<script>').at(-1).split('</script>')[0];
 new vm.Script(js);
 const scene=js.slice(js.indexOf('function prologueStart(done){'),js.indexOf('const GX={tex:'));
 assert.equal(scene.split('const dawn=').length,2);
 assert(js.includes('prologueStart(()=>{try{tutStart()'));
 for(const mode of ['play','missing','slow','mute','combo','novfx','reduced','partial','clashWin','clashLose','clashSkip','clashQueue','rage','rageSkip','rageFallback','rageUlt','rageQueue','rageClash']){
  const events={},noop=()=>{},grad={addColorStop:noop};
  const drawn=new Set(),layerFrames=new Map();
  const ctx=new Proxy({drawImage:(im,...args)=>{
   drawn.add(im.name);
   if(/dawn-(wrath|titan|armor|flight|knight|faces)/.test(im.name))assert(args.every(Number.isFinite),im.name);
   if(!/dawn-(islands|clouds|horizon)/.test(im.name))return;
   assert(args.every(Number.isFinite),'invalid coordinates for '+im.name);
   if(!layerFrames.has(im.name))layerFrames.set(im.name,[]);
   layerFrames.get(im.name).push(args)
  },getTransform:()=>({a:1,b:0,c:0,d:1,e:0,f:0}),createLinearGradient:()=>grad,createRadialGradient:()=>grad,measureText:s=>({width:s.length*8})},{get:(o,k)=>o[k]??noop});
  const listen=(k,f)=>events[k]=f,off=k=>delete events[k];
  const cv={style:{},getContext:()=>ctx,isConnected:true,remove(){this.isConnected=false},addEventListener:listen,removeEventListener:off,getBoundingClientRect:()=>({left:0,top:0})};
  for(const method of ['scale','rotate','translate']){
   ctx[method]=(...args)=>assert(args.every(Number.isFinite),'invalid '+method+' in '+mode)
  }
  ctx.canvas=cv;
  let now=0,next,done=0;
  const env={innerWidth:mode==='play'||mode==='clashWin'?390:1280,innerHeight:mode==='play'||mode==='clashWin'?844:720,devicePixelRatio:2,
   document:{body:{appendChild:noop},createElement:()=>cv},performance:{now:()=>now},matchMedia:()=>({matches:mode==='reduced'||mode==='rageFallback'||mode==='clashLose'}),
   addEventListener:listen,removeEventListener:off,requestAnimationFrame:f=>{next=f},cancelAnimationFrame:noop,setTimeout:f=>f(),
   Image:class {width=1600;height=900;set src(s){this.name=s;if(mode==='rageFallback'&&s.includes('wrath'))return;if(mode==='partial'&&/relics|islands|horizon|clouds|titan|knight|armor|flight|faces|finale/.test(s)){this.width=this.height=0;return}if(mode==='novfx'&&s.includes('vfx'))return;if(mode==='slow')return;if(mode==='missing'&&s.includes('sky'))this.onerror();else this.onload()}},
   Audio:class {play(){this.onplaying();return Promise.resolve()}pause(){}},muted:mode==='mute',musOn:true,PERF:{},CFGV:{vm:.8,shk:1}
  };
  env.window=env;
  const play=vm.runInNewContext(scene.replace('say(INTRO,','window.probe={P,cds,dawn,buttons:()=>BTN};say(INTRO,')+';prologueStart',env);
  const ctl=play(()=>done++),{P,cds,dawn,buttons}=env.probe;
  const tick=(n=1)=>{while(n--){now+=50;next(now)}};
  const tap=(x=110,y=560)=>events.pointerdown({clientX:x,clientY:y,preventDefault:noop});
  if(mode==='slow')now=5300;
  tick();assert.equal(dawn.on(),!['missing','slow'].includes(mode));assert.equal(!!env.dawnScoreActive,dawn.on()&&mode!=='mute');
  if(mode==='play'||mode==='reduced'){
   const archWidth=()=>layerFrames.get('/dawn-islands.webp').find(args=>args[1]===591&&args[6]>450)?.[6];
   const first=archWidth();
   layerFrames.clear();tick(18);
   const second=archWidth();
   if(mode==='play')assert(second>first,'opening arch passes camera');
   else assert.equal(second,first,'no fly-through in reduced motion');
   for(const layer of ['horizon','islands','clouds'])assert(drawn.has('/dawn-'+layer+'.webp'));
  }
  if(mode==='partial')assert(drawn.has('/dawn-sky.webp'),'optional sky layers must fail independently');
  if(mode.startsWith('rage')){
   for(let i=0;i<4;i++){tap();tick()}
   P.aT=20;P.ft=mode==='rageClash'?11.75:2;P.hp=150000001;tick();
   assert(!dawn.wrath.active());
   P.hp=150000000;
   if(mode==='rageUlt'){
    tap(...buttons()[7]);tick(50);assert(!dawn.wrath.active());tick(30)
   }else if(mode==='rageQueue'){
    tap(...buttons()[6]);tick(34)
   }else tick();
   assert(dawn.wrath.active(),mode);
   const start=P.t,ft=P.ft;cds[7]=8;
   env.document.hidden=true;tick(96);env.document.hidden=false;
   assert(!dawn.wrath.phase());
   tap(...buttons()[1]);events.keydown({key:'3',preventDefault:noop});tick(40);
   assert.equal(cds[1],0);assert.equal(cds[2],0);assert.equal(cds[7],8);
   assert.equal(P.t,start);assert.equal(P.ft,ft);assert(dawn.wrath.phase());
   for(const name of ['wrath','wrath-wings'])assert.equal(drawn.has('/dawn-'+name+'.webp'),mode!=='rageFallback',name);
   if(mode!=='rageSkip'){
    tick(40);assert(!dawn.wrath.active());assert(dawn.wrath.phase());
    tick(25);assert(!dawn.wrath.active());assert(P.t>start);
    if(mode==='rageQueue')assert.equal(P.combo,15);
    if(mode==='rageClash'){
     assert(!dawn.clash.active());tick(25);assert(dawn.clash.active())
    }else{
     P.ft=59.98;tick();assert.equal(P.ph,'end');
     tap();tick();tap();tick(175);assert(P.epi)
    }
   }
   tap(env.innerWidth-50,30)
  }else if(mode.startsWith('clash')){
   for(let i=0;i<4;i++){tap();tick()}
   P.ft=12;P.aT=20;cds[7]=8;
   if(mode==='clashQueue'){
    // Force a pending attack across the pause and ensure it lands exactly once.
    P.ft=16.97;
    tap(...buttons()[1]);tick();
    assert(!dawn.clash.active())
   }
   tick(35);assert(dawn.clash.active());
   const hp=P.hp,clock=P.t,ft=P.ft,cd=cds[7];
   env.document.hidden=true;tick(115);env.document.hidden=false;
   assert(dawn.clash.active());
   if(mode!=='clashSkip'){
    const key=(key,repeat=false)=>events.keydown({key,repeat,preventDefault:noop});
    for(let i=0;i<14;i++){
     key('1');
     if(mode==='clashWin')i%2?key(' '):tap();
     else key(' ',true);
     tick(4)
    }
    assert.equal(cds[0],0);
    assert.equal(cds[7],cd);assert.equal(P.t,clock);assert.equal(P.ft,ft);
    assert.equal(P.hp,hp);
    for(let i=0;i<100&&dawn.clash.active();i++)tick();
    assert(!dawn.clash.active());
    assert.equal(P.ph,'fight');
    if(mode==='clashWin'){
     assert(P.hp<hp);assert.equal(P.combo,1);assert(P.stun>2.9)
    }else{
     assert.equal(P.hp,hp);assert.equal(P.stun,0);assert(P.shield>0)
    }
    if(mode==='clashQueue'){tick(20);assert.equal(P.combo,1)}
    tap(...buttons()[0]);tick();assert(cds[0]>0);
    P.ft=35;tick();assert(!dawn.clash.active());
    P.ft=59.98;tick();assert.equal(P.ph,'end')
   }
   tap(env.innerWidth-50,30)
  }else if(['combo','novfx','reduced'].includes(mode)){
   for(let i=0;i<4;i++){tap();tick()}
   for(const i of [0,4,7]){
    const [x,y]=buttons()[i];tap(x,y);tap(x,y);tick();
    assert(cds[i]>0)
   }
   tick(81);
   assert.equal(P.combo,61,'one hit sequence per skill');
   assert.equal(drawn.has('/dawn-vfx.webp'),mode!=='novfx');
   assert.equal(drawn.has('/dawn-eyes.webp'),mode==='combo');
   tap(env.innerWidth-50,30)
  }else if(mode==='play'||mode==='partial'){
   for(let i=0;i<4;i++){assert.equal(P.dlg.i,i);tap();tick()}
   assert.equal(P.ph,'fight');
   buttons().forEach(([x,y],i)=>{tap(x,y);assert(cds[i]>0);tick()});
   // 37 swords + 1 spear + 31 feather hits + 8 solar pulses + 9 bolts
   // + 9 seal ticks + 15 meteors + 15 creation hits. Visuals must not modify hits.
   tick(84);assert(P.hp<300000000);
   assert.equal(P.combo,125);
   assert(drawn.has('/dawn-vfx.webp'));
   for(const texture of ['hero','boss','wings']){
    assert.equal(drawn.has('/dawn-'+texture+'.webp'),mode==='partial',texture)
   }
   for(const texture of ['relics','elements','titan','flight','knight','armor','faces']){
    assert.equal(drawn.has('/dawn-'+texture+'.webp'),mode==='play')
   }
   assert.equal(P.stun,0);
   assert.equal(cds[0],0);
   assert(cds[7]>10);
   P.ft=59.98;tick();assert.equal(P.ph,'end');
   tap();tick();tap();tick(55);assert(P.end&&!P.epi);
   tick(119);assert(P.epi);
   for(let i=0;i<3;i++){tap();tick()}
   tick(26);assert(P.fin)
  }else tap(env.innerWidth-50,30);
  ctl.finish();assert.equal(done,1);assert.equal(env.PRO_ON,0);assert.equal(env.dawnScoreActive,false);
  assert(!cv.isConnected&&!events.keydown&&!events.resize)
 }
 console.log(file,'passed');
}
