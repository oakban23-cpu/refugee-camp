// Verify the server's peer encoding against the game client's decoder.
// Uses disposable peer records and local page data only.
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const root=path.resolve(__dirname,'../..');
const src=fs.readFileSync(path.join(root,'server.js'),'utf8');
const html=require('../../page').pageBytes(path.join(root,'public/index.html')).toString();
const regalia=require('../../eclipse')();
const part=(source,start,end)=>{
 const a=source.indexOf(start),b=source.indexOf(end,a+start.length);assert(a>=0&&b>a,start);return source.slice(a,b)
};
const clients=[],ctx=vm.createContext({clients,recompute(){},rr:()=>100,d2:()=>1,R_PEER:100,MAXPEERS:40,gdTag:()=>'',hostByMap:{},countByMap:{},send:(client,s)=>client.packet=JSON.parse(s)});
vm.runInContext(part(src,'const num=(v,a,b,d)=>','const inMap=')+part(src,'function tickPeers(){','setInterval(tickPeers'),ctx);
for(const uid of ['viewer','player'])clients.push({p:ctx.cleanPresence({uid,cls:'mage',mp:1,pe:2}),known:new Map()});
const client=vm.createContext({R:{},st:{info:{}},uid:'viewer',curMap:1,others:{},cleanName:x=>x,ACHM:{},AMAX:200,MT_N:15});
function update(){
 ctx.tickPeers();client.m=clients[0].packet;
 return new vm.Script('{'+decodeText+'}').runInContext(client)
}
const decodeText=part(html,'(m.info||[]).forEach','st.cb&&st.cb({peers})')+'\nconst ch={peers};'+part(html,'room.onPeers(ch=>{const o={};','Object.keys(o).forEach').split('room.onPeers(ch=>{')[1]+'\no.player';
for(let i=0;i<32;i++){
 const eq=regalia.peer(i);assert.equal(regalia.mask(eq),i);clients[1].p=ctx.cleanPresence({...clients[1].p,e7:i});
 const p=update();assert.equal(p.e7,i);assert.equal(p.pe,2);assert.equal(update().e7,i);assert.equal(client.m.info.length,0)
}
clients[1].p.e7=0;assert.equal(update().e7,0);
const validate=require('../../save-validation');
const item={ss:7,r:6,cz:1,u:30,L:23,sl:'a',st:{hp:1}};
const check=it=>validate({a:{eq:{a:it}}},null,{},Date.now());
assert.equal(check(item),undefined);
for(const diff of [{ss:6},{ss:8},{r:5},{cz:0},{L:22},{L:24},{ss:undefined}])assert.equal(check({...item,...diff}),'gear');
console.log('PASS: 32 appearance combinations, cache, removal, save limits');
