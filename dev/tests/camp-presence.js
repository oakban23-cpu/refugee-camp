'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const {spawn}=require('node:child_process'),{once}=require('node:events'),{setTimeout:delay}=require('node:timers/promises');
const root=path.join(__dirname,'../..'),dir=fs.mkdtempSync(path.join(os.tmpdir(),'haven-test-'));
const port=32000+process.pid%15000;
const server=spawn(process.execPath,['server.js'],{cwd:root,env:{...process.env,PORT:String(port),DATA_DIR:dir}});
server.stderr.pipe(process.stderr);
const sockets=[];
async function player(uid){
 const s=new WebSocket('ws://127.0.0.1:'+port+'/ws');sockets.push(s);
 s.onmessage=e=>{const m=JSON.parse(e.data);if(m.t==='peers')s.row=m};
 await once(s,'open');
 s.enter=privateMap=>s.send(JSON.stringify({t:'presence',p:privateMap?{haven:true}:{uid,cls:'melee',mp:1,x:222,y:333,hp:100}}));
 s.enter(false);return s
}
async function waitFor(fn){for(let i=0;i<60;i++){if(fn())return;await delay(50)}assert.fail('peer state not updated')}
(async()=>{
 try{
  await once(server.stdout,'data',{signal:AbortSignal.timeout(8000)});
  const a=await player('havenA'),b=await player('havenB');
  await waitFor(()=>b.row?.rows[0]?.[0]==='havenA');
  a.enter(true);await waitFor(()=>b.row.n===1&&b.row.rows.length===0&&b.row.host==='havenB');
  b.enter(true);a.row=null;a.enter(false);await waitFor(()=>a.row?.n===1);
  b.enter(false);await waitFor(()=>a.row?.n===2);
  assert.deepEqual(a.row.rows[0].slice(0,3),['havenB',222,333]);
  console.log('PASS separate camp visits, host handover and map presence after return')
 }finally{for(const s of sockets)s.close();server.kill();if(server.exitCode===null&&!server.signalCode)await once(server,'exit');fs.rmSync(dir,{recursive:true,force:true})}
})().catch(e=>{console.error(e);process.exitCode=1})
