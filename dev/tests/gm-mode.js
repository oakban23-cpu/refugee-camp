'use strict';
// Exercise the composed client in a disposable VM and verify the server route on loopback.
const assert=require('node:assert/strict'),vm=require('node:vm'),path=require('node:path'),fs=require('node:fs'),os=require('node:os');
const {spawn}=require('node:child_process'),{once}=require('node:events');
const root=path.resolve(__dirname,'../..'),validate=require('../../save-validation');
const compose=require('../../page').pageBytes;

function fixture(html,remote=false){
 const nodes={gmb:{hidden:true},cin:{}},sent=[],notes=[];
 let controls=[],box;
 const ov={hidden:true,dataset:{},set innerHTML(s){
  controls=[...s.matchAll(/<button [^>]*data-gm="([^"]+)"([^>]*)>([^<]+)<\/button>/g)].map(([,gm,attrs,textContent])=>({dataset:{gm},textContent,disabled:attrs.includes('disabled')}));
  for(const [,id] of s.matchAll(/ id="([^"]+)"/g))nodes[id]={};
  for(const [,id,opts] of s.matchAll(/<select id="([^"]+)">([\s\S]*?)<\/select>/g))nodes[id].value=opts.match(/value="([^"]+)" selected/)[1];
 },querySelectorAll(q){return q.includes('^=')?controls.filter(b=>b.dataset.gm.startsWith('w')):controls},
 querySelector(){return controls.find(b=>b.dataset.gm==='gi')}};
 const c=vm.createContext({
  window:{RFG_SRV:1},location:{hostname:remote?'game.test':'localhost',protocol:'https:'},srvAcc:()=>true,ACC:null,
  document:{body:{appendChild(){}},createElement(){const fields={};return box={setAttribute(){},showModal(){},close(){},remove(){},querySelector(q){return fields[q]||=({focus(){}})}}}},
  ov,$:id=>nodes[id],run:true,MAXBAG:50,LMAX:99,GMAX:999999999,AWLV:50,bf:1,confirm:()=>c.yes,
  setInterval:f=>c.tick=f,setTimeout:f=>f(),performance:{now:()=>c.now},now:20000,
  me:{cls:'mage',slot:'c1',gold:45,bag:[],mat:{},inv:{},lv:10,xp:10,eq:{}},MATN:{},GTI:{},gtGdReg(){},
  CL2B:{mage:{}},clsName:()=>'mage',hdr:()=>'',pts:()=>1,spts:()=>1,maxHp:()=>120,maxMp:()=>40,
  WMN:{1:[],45:[]},MAPS:{1:{n:'Camp',sx:10,sy:5,hub:true},45:{n:'ฐานแผ่นดิน',sx:100,sy:300,boss:{}},88000:{dg:1}},
  curMap:1,mons:[],isHost:()=>c.host,isTw:()=>false,isDg:()=>false,MVDEF:{},enterMap:id=>c.curMap=id,
  sgSockN:()=>2,sysMsg:m=>notes.push(m),addChat(){},myName:'tester',uid:1,room:{emit:(ch,data)=>sent.push(data.t)},lastChat:0,
  AbortSignal,fetch:async()=>({ok:true,json:async()=>({gm:true})})
 });
 const block=(a,b)=>{const i=html.indexOf(a),j=html.indexOf(b,i+a.length);assert.ok(i>=0&&j>i,a);return html.slice(i,j)};
 const run=s=>vm.runInContext(s,c);
 run([
  block('let gmGod=false,gmMp=false','const RAIDLV=58,'),
  block('function sendChat()','function toggleChat('),
  block('async function lbSubmit(','async function wbSubmit('),
  block("const RN=['Basic",'const cdrV='),block('const r2=v=>','const itemName='),
  block('const SETS=','function setUI('),block('setTimeout(()=>{SETS[3]','let CHN='),
  'const IL60=12,UMAX=30;',block('setTimeout(()=>{SETS[5]','const SETCOST5'),
  block('setTimeout(()=>{SETS[6]','const SETCOST6'),block('function tfCap(','function tfStone('),
  block('const GOODS=[','const gdClean=')
 ].join('\n'));
 const chat=t=>{nodes.cin.value=t;run('sendChat()')};
 const act=k=>run('gmAct('+JSON.stringify(k)+')');
 return {nodes,sent,notes,c,run,chat,act,box:()=>box,button:k=>controls.find(b=>b.dataset.gm===k)};
}
async function test(html){
 assert.equal(html.split('const gmPanel=(').length,2);
 assert(!html.includes('const _gu=gmUI;'));assert(!html.includes("fetch('/admin/api'"));
 assert.equal(require('../../gm-mode')(html),html);
 new vm.Script(html.split('<script>').at(-1).split('</script>')[0]);
 const {nodes:n,run,act,chat,sent,c,button}=fixture(html),me=c.me;
 run('gmUI()');run('for(let i=0;i<5000;i++)dpsAdd(2)');c.tick();assert.match(n.gmdps.innerHTML,/10,000/);
 act('dps');assert(!run('gmUsed'));assert.equal(c.bf,1);
 n.gmlv.value='';act('lv');assert.equal(me.lv,10);assert(!run('gmUsed'));
 act('tab-map');n.gmFind.oninput({target:{value:'ฐาน'}});assert(button('w1').hidden);assert(!button('w45').hidden);assert(!button('w88000'));
 act('tab-gear');n.gmss.value='7';n.gmu.value='30';n.gmn.value='2';n.gmss.onchange();
 assert.match(n.gmPreview.textContent,/23 \+30/);assert(n.gmL.disabled);
 c.MAXBAG=9;act('gi');assert.equal(me.bag.length,0);assert(!run('gmUsed'));c.MAXBAG=50;run('gmUI()');act('gi');
 assert.equal(me.bag.length,10);assert(me.bag.every(x=>x.ss===7&&x.r===6&&x.L===23&&x.u===30&&x.lk));
 assert.equal(validate({c1:me},null,{},Date.now()),undefined);
 await run("lbSubmit('tw',100)");assert(run('gmUsed'));assert.equal(c.bf,null);
 for(let id=1;id<=7;id++){me.bag=[];act('gs'+id);assert.equal(me.bag.length,5);assert(me.bag.every(x=>x.ss===id))}
 me.bag=[];act('set');assert.equal(new Set(me.bag.map(x=>x.ss)).size,1);assert.equal(new Set(me.bag.map(x=>x.sl)).size,5);
 me.bag=[{lk:1},{lg:2},{ss:4},{}];run('gmUI()');act('gclr');assert.equal(me.bag.length,4);
 c.yes=true;act('gclr');assert.equal(me.bag.length,3);
 act('tab-items');me.inv.s1=101;me.inv.s2=950;act('sts');assert.equal(me.inv.s1,200);assert.equal(me.inv.s2,999);
 act('gm_rs');act('gm_ec');assert.equal(me.mat.rs,99);assert.equal(me.mat.ec,99);
 c.ACC={a:'test'};act('gm_all');assert.equal(me.gold,45);assert.equal(me.mat.nt,9999);assert.equal(me.mat.hr,999);
 act('tab-player');n.gmlv.value='99';act('lv');assert.equal(me.lv,10);n.gmlv.value='30';act('lv');assert.equal(me.lv,30);
 for(let i=0;i<11;i++)act('gold');assert.equal(me.gold,1000045);
 act('tab-map');act('w45');assert.equal(c.curMap,45);
 c.mons=[{t:3,hp:100,mh:100}];c.host=true;run('gmUI()');act('tab-fight');c.host=false;act('b20');assert.equal(c.mons[0].hp,100);
 c.host=true;run('gmUI()');act('b20');assert.equal(c.mons[0].hp,20);
 act('tab-player');act('god');act('mp');assert(run('gmGod&&gmMp'));act('off');assert(run('!gmGod&&!gmMp&&gmUsed'));assert(n.gmb.hidden);
 chat('/gmmode on');act('gold');assert.equal(me.gold,1000045);
 chat('/gmmode on dummy text');chat('/GMMode xyz');chat('gmmode on test');assert.deepEqual(sent,[]);chat('hello');assert.deepEqual(sent,['hello']);
 const auth=fixture(html,true);
 auth.run('gmUI()');assert(auth.nodes.gmb.hidden);auth.chat('/gmmode on');
 const box=auth.box();assert.match(box.innerHTML,/type="password"/);
 const submit=()=>{box.querySelector('input').value='test';return box.querySelector('form').onsubmit({preventDefault(){}})};
 const respond=auth.c.fetch;auth.c.fetch=async()=>({ok:false,status:401,json:async()=>({err:'bad'})});
 await submit();assert.equal(box.querySelector('input').value,'');assert(auth.nodes.gmb.hidden);
 auth.c.fetch=respond;const pending=submit();auth.chat('/gmmode off');await pending;assert(auth.nodes.gmb.hidden);
 auth.chat('/gmmode on');const next=auth.box();next.querySelector('input').value='test';await next.querySelector('form').onsubmit({preventDefault(){}});
 assert(!auth.nodes.gmb.hidden);auth.run('gmPanel.leave()');assert(auth.nodes.gmb.hidden);assert.deepEqual(auth.sent,[]);
}
async function serverTest(){
 const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'gm-mode-'));
 const listener=require('node:net').createServer().listen(0,'127.0.0.1');await once(listener,'listening');
 const port=listener.address().port;await new Promise(resolve=>listener.close(resolve));
 const key=require('node:crypto').randomUUID();
 const child=spawn(process.execPath,['server.js'],{cwd:root,env:{PATH:process.env.PATH,PORT:port,DATA_DIR:tmp,SAVE_BACKUP_DIR:path.join(tmp,'backup'),ADMIN_KEY:key},stdio:['ignore','pipe','inherit']});
 try{
  await once(child.stdout,'data',{signal:AbortSignal.timeout(10000)});
  const request=(method,token)=>fetch('http://127.0.0.1:'+port+'/admin/gm',{method,headers:token?{'x-admin-key':token}:{}});
  assert.equal((await request('POST')).status,401);
  assert.equal((await request('GET',key)).status,405);
  const response=await request('POST',key);assert.equal(response.status,200);
  assert.equal(response.headers.get('cache-control'),'no-store');assert.deepEqual(await response.json(),{gm:true});
  const html=await (await fetch('http://127.0.0.1:'+port+'/')).text();
  assert(html.includes('const gmPanel=('));assert(!html.includes(key));
  console.log('PASS local server: authentication, minimal response, served GM panel');
 }finally{
  if(child.exitCode===null){const exited=once(child,'exit');child.kill();await exited}
  fs.rmSync(tmp,{recursive:true,force:true});
 }
}
(async()=>{
 for(const file of ['public/index.html','dev/src/index.html']){
  await test(compose(path.join(root,file)).toString());console.log('PASS GM',file)
 }
 await serverTest();
})().catch(e=>{console.error(e.stack.slice(0,1200));process.exitCode=1});
