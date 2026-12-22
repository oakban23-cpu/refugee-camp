'use strict';
// Run the actual rendered transfer buttons, item normalization and save path without live accounts.
const assert=require('node:assert/strict'),vm=require('node:vm'),path=require('node:path');
const compose=require('../../page').pageBytes,invalid=require('../../save-validation');
function fixture(file){
 const html=compose(path.resolve(__dirname,'../..',file)).toString();
 new vm.Script(html.split('<script>').at(-1).split('</script>')[0]);
 function block(a,b){const i=html.indexOf(a),j=html.indexOf(b,i+a.length);assert.ok(i>=0&&j>i,a);return html.slice(i,j)}
 let buttons=[];
 const ov={dataset:{},set innerHTML(s){
  this.html=s;
  buttons=Array.from(s.matchAll(/data-(tfgo|tfs|tfd|tfr)="([^"]+)"/g),([,k,v])=>({dataset:{[k]:v}}));
 },querySelectorAll(q){return buttons.filter(b=>q.slice(6,-1) in b.dataset)}};
 const ctx=vm.createContext({
  ov,performance,me:{cls:'melee'},setTimeout:f=>f(),MATN:{},LGN:8,LGD:[],GDM:{s1:{n:'I'},s2:{n:'II'},s3:{n:'III'}},
  TFN:{n:'transfer'},U65:{},hdr:()=>'',fmtG:String,stoneIc:String,tfCSS(){},stLabel:String,CFGV:{vfx:0},
  itIcoH:()=>'',RCL:[],RTINT:[],lootTier:()=>5,lootColor:()=>'',sfx(){},recalc(){},gearUI(){},gsel:null,
  ACC:null,ASES:{},inflight:false,saveMode:'local',lastJ:'',saves:{chars:{}},setSaveState(){},
  lsWrite(next){if(ctx.fail)return false;ctx.disk=JSON.stringify(next);ctx.writes++;return true},
  BAGTOP:()=>100,cleanQs:()=>[],writes:0
 });
 const run=s=>vm.runInContext(s,ctx);
 run([
  block("const RN=['Basic",'const cdrV='),block('const r2=v=>','const UMAX=30'),
  'const IL60=12,UMAX=30;',block('const upCost=','const sellPrice='),block('function cleanItem(','const ASLN='),
  block('const SETS=','function setUI('),block('setTimeout(()=>{SETS[3]','let CHN='),
  block('setTimeout(()=>{SETS[5]','const SETCOST5'),block('setTimeout(()=>{SETS[6]','const SETCOST6'),
  block('function tfCap(','function tfCSS(){'),block('function cellH(','function detH('),
  block('function equipIdx(','function unequip('),block('function snap(){','function setSaveState('),
  'function cleanChar(c){const o={...c,eq:{},bag:[]};',block('if(c.eq&&typeof c.eq', 'const s2=(v,m)=>'), 'return o}',
  'function reload(c){',block('me.eq={w:null,a:null,c:null,h:null,b:null};SLOTS.forEach','me.qs=(c.qs'),'}',
  block('async function writeSave(','async function deleteChar(')
 ].join('\n'));
 const get=(key,value='1')=>{const b=buttons.find(b=>b.dataset[key]===value);assert.ok(b,key+' '+value);return b.onclick};
 function start(mode='bag',sl='a',n=30,m=0){
  const S=run('makeCosmicSet(6,"'+sl+'")'),D=run('makeCosmicSet(7,"'+sl+'")');
  S.u=n;D.u=m;
  ctx.me={slot:'c1',cls:'melee',lv:90,xp:0,gold:99999999,inv:{s1:8,s2:8,s3:8},eq:{},bag:[],stt:{tf:3}};
  const place=(it,kind)=>{if(mode===kind){ctx.me.eq[sl]=it;return 'eq:'+sl}return 'bag:'+ (ctx.me.bag.push(it)-1)};
  const s=place(S,'src'),d=place(D,'dst');
  Object.assign(ctx,{U65:{},writes:0,saves:{chars:{}},lastJ:'',fail:false,saveMode:'local',inflight:false,S,D});
  ctx.tfUI();
  return {S,D,s,d,me:ctx.me};
 }
 const select=(s,d)=>{get('tfs',s)();get('tfd',d)();get('tfgo')();return get('tfgo')};
 return {ctx,start,select,get,run};
}
async function test(file){
 const {ctx,start,select,get,run}=fixture(file);
 for(const mode of ['src','dst','bag'])for(const sl of 'wachb')for(const n of [1,6,11,21,30]){
  const {S,D,s,d,me}=start(mode,sl,n,n-1);
  const gold=me.gold-ctx.tfCost(S,D),stones={...me.inv},tier=ctx.tfStone(n);
  if(tier)stones['s'+tier]-=2;
  await select(s,d)();
  assert.equal(S.u,0);assert.equal(D.u,n);assert.equal(me.gold,gold);assert.deepEqual(me.inv,stones);
  assert.equal(me.stt.tf,4);assert.equal(ctx.writes,1);
  assert.ok(!ctx.cellH(S,'',0,sl).includes('class="u"'));assert.ok(ctx.cellH(D,'',0,sl).includes('class="u">+'+n+'<'));
  const save=JSON.parse(ctx.disk);assert.ok(!invalid(save.chars,null,{},Date.now()));
  ctx.reload(ctx.cleanChar(save.chars.c1));
  if(mode!=='dst')ctx.equipIdx(me.bag.findIndex(it=>it.ss===7));
  assert.equal(me.eq[sl].u,n);assert.equal(me.bag.find(it=>it.ss===6).u,0);
  assert.equal(run('eff(S,Object.keys(S.st)[0])'),Object.values(S.st)[0]);
 }
 console.log('PASS 75 transfers, persisted stats, badges and equipment swaps',file);
 {
  const {S,D,me}=start();
  const duplicate=structuredClone(S);me.bag.unshift(duplicate);ctx.tfUI();
  me.bag.splice(0,2,S,duplicate); // Bag reordered after rendering, before tapping the original second cell
  await select('bag:1','bag:2')();
  assert.deepEqual([S.u,D.u,duplicate.u],[0,30,30],'must transfer the displayed item, not a lookalike now occupying its slot');
  assert.match(ctx.ov.html,/ต้นทาง .*➜ <b>\+0<\/b>/);
  assert.match(ctx.ov.html,/ปลายทาง .*➜ <b>\+30<\/b>/);
 }
 {
  const {S,D,s,d,me}=start('src');
  assert.match(ctx.ov.html,/สวมอยู่/);
  get('tfs',s)();const pick=get('tfd',d);
  const extra=structuredClone(D);me.bag.unshift(extra);
  pick();get('tfgo')();await get('tfgo')();
  assert.deepEqual([S.u,D.u,extra.u],[0,30,0]);
 }
 for(const reason of ['removed','replaced','level','cost','disabled','busy','normalize','storage']){
  const {S,D,s,d,me}=start('src','a',21,3);
  const go=select(s,d);
  if(reason==='removed')me.bag.pop();
  if(reason==='replaced')me.eq.a=structuredClone(S);
  if(reason==='level')D.u++;
  if(reason==='cost')me.lv++;
  if(reason==='disabled')ctx.saveMode='off';
  if(reason==='busy')ctx.inflight=true;
  if(reason==='normalize')ctx.BAGTOP=()=>0;
  if(reason==='storage')ctx.fail=true;
  const before=JSON.stringify([me,S,D]);
  await go();
  assert.equal(JSON.stringify([me,S,D]),before,reason);
  assert.equal(ctx.writes,0,reason);assert.doesNotMatch(ctx.ov.html,/โอนสำเร็จ/);
  ctx.BAGTOP=()=>100;
 }
 {
  const {S,D,s,d,me}=start('dst');
  let resolve,calls=0;
  ctx.saveMode='db';ctx.saveDoc={set:()=>new Promise(r=>{calls++;resolve=r})};
  const go=select(s,d),first=go();await go();
  assert.equal(calls,1);assert.doesNotMatch(ctx.ov.html,/โอนสำเร็จ/);
  resolve();await first;
  assert.deepEqual([S.u,D.u,me.inv.s3,me.stt.tf],[0,30,6,4]);
  assert.match(ctx.ov.html,/โอนสำเร็จ/);
 }
 {
  const {S,D,me}=start('src');
  assert.ok(ctx.tfCheck(S,S));
  assert.ok(ctx.tfCheck(S,{...D,sl:'w'}));
  assert.ok(ctx.tfCheck(S,{...D,u:30}));
  assert.ok(ctx.tfCheck(S,{...D,ss:0,r:3}));
  me.inv.s3=0;assert.ok(ctx.tfCheck(S,D));
  me.inv.s3=2;me.gold=0;assert.ok(ctx.tfCheck(S,D));
  await ctx.writeSave();assert.equal(ctx.writes,1,'normal autosave');
 }
 console.log('PASS duplicate gear, stale confirmations, persistence failures, double tap, caps and fees',file);
}
(async()=>{for(const file of ['public/index.html','dev/src/index.html'])await test(file)})().catch(e=>{console.error(e);process.exitCode=1});
