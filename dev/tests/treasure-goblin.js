// node dev/tests/treasure-goblin.js
const assert=require('node:assert/strict'),vm=require('node:vm'),path=require('node:path');
const {pageBytes}=require('../../page');
for(const file of ['public/index.html','dev/src/index.html']){
 const page=pageBytes(path.resolve(__dirname,'../..',file)).toString();
 const js=page.split('<script>').at(-1).split('</script>')[0];
 new vm.Script(js);
 function part(a,b){
  const i=js.indexOf(a),j=js.indexOf(b,i+1);
  assert(i>=0&&j>i,a+' .. '+b);return js.slice(i,j)
 }
 for(const marker of ['const treasureRun=','treasureRun.draw(m,T,hf)','treasureRun.label(m)','treasureRun.effects()','treasureRun.roll(m,pl)'])assert.equal(js.split(marker).length,2,marker);
 const packets=[],drops=[],zero=()=>0,one=()=>1;
 let now=0,client;
 const env={Math:Object.create(Math),performance:{now:()=>now},window:{matchMedia:()=>({matches:false})},Image:class{naturalWidth=432},
  mid:0,mons:[],curMap:2,FIELDM:{1:1,2:1,7:1,19:1},MAPS:{2:{gates:[{x:450,y:560}]}},me:{cls:'archer',lv:22,x:1000,y:1000},WW:3200,WH:3200,SX:100,SY:100,SR:100,
  isDg:zero,terGet:zero,mhp:()=>50,tierH:()=>3,tierRw:one,TKB:one,fx:p=>packets.push(p),
  cl:(v,l,h)=>Math.max(l,Math.min(v,h)),rnd:zero,T:1,pl:[{x:960,y:1000}],ntOf:zero,shOf:zero,szHp:one,szOf:one,
  gainXP:zero,qKill:zero,monsterFinish:{ownerOf:()=>12,codeOf:one,confirm:zero},killStreak:{credit:zero},
  isTw:zero,WESTM:zero,SHADEM:zero,ROOTM:zero,CASTM:zero,rushOn:zero,drops,xpOut:[],iLv:one,
  U:x=>x,room:{on:(name,f)=>{if(name==='xp')client=f}},guards:[],dumIn:zero
 };
 const ctx=vm.createContext(env);
 const run=code=>vm.runInContext(code,ctx);
 const api=run([
  part('const treasureRun=','function mineHost('),
  part('function moveTo(o,x,y,st,maxR)','function reset(){'),
  part('function mineRew(m,v,gd,gl)','function spawnPack7()'),
  part('function dropLoot(x,y,g,pz,gl,bag=false)','function pickup(dt)'),
  part('function applyWorld(d){','let partyOpen='),
  part("room.on('xp',m=>","setInterval(()").split('\n')[0],
  'function reap(){const dead=mons.filter(m=>m.hp<=0);'+part('dead.forEach(m=>{if(m.gone)return;treasureRun.roll','mons=mons.filter(m=>m.hp>0);')+'mons=mons.filter(m=>m.hp>0)}',
  'treasureRun'
 ].join('\n'));
 // Reproduce the isolated monster pass: no adjacent mob can enlarge the blit.
 // gxLayerMark only marks lighting. The entire drawn frame must fit gxLayerBox.
 let box,offset,flip,rect;
 Object.assign(env,{gxLayerMark:zero,gxLayerBox:(...a)=>box=a,cam:{x:0,y:0},W:800,
  g:{save:zero,restore:zero,ellipse:zero,beginPath:zero,fill:zero,stroke:zero,
   roundRect:zero,fillText:zero,fillRect:zero,translate:(...a)=>offset=a,scale:x=>flip=x,
   drawImage:(img,sx,sy,sw,sh,x,y,w,h)=>{rect=[offset[0]+x*flip,offset[1]+y,offset[0]+(x+w)*flip,offset[1]+y+h]}}
 });
 const render=run('(m,T,hf)=>{if(false){}'+part('else if(m.tgb&&treasureRun.draw(m,T,hf))','else{drawMonAnim(m,T,hf);')+'}');
 for(const fx of [-1,1])for(let i=0;i<4;i++){
  const test={x:210,y:180,life:12,tgb:2,hp:30,mh:30,fx};
  box=rect=null;render(test,(i+.6)/13,1);
  const [x,y,w,h]=box;
  for(const side of [rect[0],rect[2]])assert(Math.abs(side-x)<=w/2,'clipped goblin side');
  assert(rect[1]>=y-h/2&&rect[3]<=y+h/2,'clipped goblin head or feet');
  api.label(test);assert(offset[1]+9<rect[1],'timer overlaps head');
  test.y=60;api.label(test);assert(offset[1]-14>test.y+17,'edge timer overlaps goblin')
 }
 const kill={p:1,t:0,id:78,x:1000,y:1000,L:10,hp:0};
 env.Math.random=()=>.0399;
 for(const cur of [1,7,19,9]){env.curMap=cur;api.roll(kill,env.pl)}
 env.curMap=2;
 for(const extra of [{t:3},{pv:1},{mn:1},{tgb:2},{nest:2},{gone:1},{p:0},{x:2000}])api.roll({...kill,...extra},env.pl);
 env.Math.random=()=>.04;api.roll(kill,env.pl);assert.equal(env.mons.length,0);
 env.Math.random=()=>.0399;api.roll(kill,env.pl);api.roll(kill,env.pl);
 assert.equal(env.mons.length,1);
 const m=env.mons[0];assert.equal(m.mh,900);assert.equal(m.life,18);
 m.root=.2;run('tgbAI(mons[0],.1,pl)');assert.equal(m.x,1000);
 run('tgbAI(mons[0],.15,pl)');assert(m.x>1000);
 const row=[m.id,m.x,m.y,600,1,10,1,0,0,...api.pack(m)];
 env.mons=[];env.world={m:[row],g:[]};run('applyWorld(world)');
 const peer=env.mons[0];assert.equal(peer.tgb,2);assert.equal(peer.mh,900);assert(Math.abs(peer.life-m.life)<.011);
 peer.life=.01;run('tgbAI(mons[0],.05,pl);reap()');
 assert.equal(env.xpOut.length,0);assert.equal(drops.length,0);assert.equal(packets.at(-1).stage,'out');
 api.roll(kill,env.pl);assert.equal(env.mons.length,0);
 now=90001;api.roll(kill,env.pl);assert.equal(env.mons.length,1);
 env.Math.random=()=>.6;
 run('mons[0].life=.01;mons[0].hp=0;tgbAI(mons[0],.1,pl);reap();reap()');
 assert.equal(packets.at(-1).stage,'win');assert.equal(env.xpOut.length,1);
 const reward=env.xpOut[0];assert.equal(reward[3],512);assert.equal(reward[13],1);
 function check(){
  assert.equal(drops.filter(d=>d.k==='g').length,6);
  assert.equal(drops.filter(d=>d.k==='g').reduce((s,d)=>s+d.v,0),reward[3]);
  assert.equal(drops.filter(d=>d.k==='e').length,1);
 }
 check();drops.length=0;client({data:env.xpOut});check();drops.length=0;
 env.me.x=2400;client({data:env.xpOut});assert.equal(drops.length,0);
 env.curMap=7;run('spawnTgb(1000,1000,10)');assert.equal(env.mons[0].life,50);
 run('mons[0].hp=0;reap()');assert.equal(env.xpOut[1][3],750);assert.equal(env.xpOut[1].length,13);
 console.log(file,'OK: spawn, cooldown, status, peer, escape, lethal hit, gold, equipment, mine')
}
