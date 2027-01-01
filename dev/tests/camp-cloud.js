// Offline integration test. Use Node >=22 with @electric-sql/pglite 0.3.14 on NODE_PATH.
// Only the HTTPS boundary is simulated. The SQL, permissions and game server are real.
'use strict';
const fs=require('node:fs'),os=require('node:os'),path=require('node:path'),assert=require('node:assert/strict');
const {fork}=require('node:child_process'),{once}=require('node:events');
const cloud=require('../../camp-cloud');
if(process.argv[2]==='serve'){
  const wait=new Map();let nonce=0;
  process.on('message',m=>{wait.get(m.id)(m);wait.delete(m.id)});
  global.fetch=async(url,opts)=>{
    assert.equal(url,'https://fixture.supabase.co/rest/v1/rpc/camp_storage_v1');
    assert.equal(opts.headers.apikey,'sb_secret_local_test');assert.equal(opts.redirect,'error');
    const id=++nonce,reply=new Promise(done=>wait.set(id,done));
    process.send({id,request:JSON.parse(opts.body).request});
    const r=await reply;
    return {ok:r.ok,status:r.ok?200:503,json:async()=>r.data}
  };
  require('../../server')
}else main().catch(e=>{console.error(e.stack);process.exitCode=1});
async function main(){
  const {PGlite}=require('@electric-sql/pglite');
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'camp-check-')),db=new PGlite();
  let child,base,exited,outage=false,port=0;
  const sql=fs.readFileSync(path.join(__dirname,'../../camp-cloud.sql'),'utf8');
  const rpc=async request=>(await db.query('select public.camp_storage_v1($1::jsonb) as value',[JSON.stringify(request)])).rows[0].value;
  async function start(mode,mounted){
    const net=require('node:net'),probe=net.createServer();
    probe.listen(0,'127.0.0.1');await once(probe,'listening');port=probe.address().port;
    probe.close();await once(probe,'close');base='http://127.0.0.1:'+port;
    const env={DATA_DIR:mounted||(mode==='disk'?dir:path.join(dir,'unused')),CAMP_STORAGE:mode,PORT:String(port),ADMIN_KEY:'fixture-admin'};
    if(mode!=='disk')Object.assign(env,{SUPABASE_URL:'https://fixture.supabase.co',SUPABASE_SECRET_KEY:'sb_secret_local_test'});
    child=fork(__filename,['serve'],{env,silent:true});exited=once(child,'exit');
    child.on('message',async m=>{
      let data,ok=false;
      if(!(outage&&m.request.op==='write')){
        try{data=await rpc(m.request);ok=true}catch(e){console.error('fixture sql',e.message)}
      }
      if(child.connected)child.send({id:m.id,ok,data})
    });
    let err='';child.stderr.on('data',b=>{err+=b});
    await new Promise((resolve,reject)=>{
      const timeout=setTimeout(()=>reject(Error('Startup timeout '+err)),18000);
      child.stdout.on('data',d=>{if(String(d).includes('listening on')){clearTimeout(timeout);resolve()}});
      child.once('exit',()=>{clearTimeout(timeout);reject(Error('Startup failed '+err))})
    });
    assert.equal(await (await fetch(base+'/health')).text(),'ok')
  }
  async function stop(){
    child.kill('SIGTERM');assert.equal((await exited)[0],0);child=null
  }
  const call=async (op,body,expected=200)=>{
    const admin=op.startsWith('admin/');
    const r=await fetch(base+(admin?'/':'/api/acc/')+op,{method:'POST',
      headers:admin?{'x-admin-key':'fixture-admin'}:{},body:JSON.stringify(body)});
    const v=await r.json();assert.equal(r.status,expected,op+' '+v.err);return v
  };
  const read=p=>JSON.parse(fs.readFileSync(path.join(dir,p),'utf8'));
  const write=(p,v)=>fs.writeFileSync(path.join(dir,p),JSON.stringify(v));
  const a='camp_test',pin='local_only';
  try{
    await db.exec('create role anon; create role authenticated; create role service_role');
    await db.exec(sql);await db.exec(sql);
    for(const role of ['anon','authenticated']){
      await db.exec('set role '+role);
      await assert.rejects(rpc({op:'info'}),/permission denied/);
      await assert.rejects(db.query('select * from camp_private.files'),/permission denied/);
      await db.exec('reset role')
    }
    await db.exec('set role service_role');
    assert.equal((await rpc({op:'info'})).ready,false);
    await assert.rejects(cloud.restore(rpc),/not ready/);
    assert.throws(()=>cloud.client({SUPABASE_URL:'http://example.com',SUPABASE_SECRET_KEY:'bad'}));
    assert.throws(()=>cloud.client({SUPABASE_URL:'https://sample.supabase.co',SUPABASE_SECRET_KEY:'sb_publishable_invalid'}));
    await assert.rejects(cloud.boot({CAMP_STORAGE:'typo'}));
    console.log('OK permissions, empty database, configuration guards');
    await start('disk');
    const auth=await call('register',{a,pin});
    const data={chars:{one:{nm:'ผู้กล้า',cls:'melee',lv:18,gold:321,inv:{hp:9}}}};
    assert.equal((await call('save',{a,t:auth.t,r:0,data})).rev,1);
    await stop();
    const acct=read('accounts.json'),first=read('saves/'+a+'.json');
    for(let i=0;i<35;i++){
      const id='fixture'+i;acct[id]={...acct[a],tk:[]};write('saves/'+id+'.json',first)
    }
    write('accounts.json',acct);
    write('guild.json',{n:2,g:{1:{id:1,nm:'บ้านป่า',mem:{},lvl:4}},by:{}});
    write('market.json',{n:3,L:[{id:2,at:Date.now(),u:'m:owner',p:700}],ret:{},sales:{},ep:'market1'});
    write('mail.json',{n:2,b:{owner:[{id:1,t:'สวัสดี',at:Date.now()}]},tk:{},dy:{}});
    const folder=path.join(dir,'saves'),f=path.join(folder,'fixture0.json');
    fs.unlinkSync(f);assert.throws(()=>cloud.snapshot(dir),/missing its save/);
    fs.writeFileSync(f,'{');assert.throws(()=>cloud.snapshot(dir),/invalid JSON/);
    write('saves/fixture0.json',first);
    const orphan=path.join(dir,'.backups','saves','other.json');
    fs.writeFileSync(orphan,JSON.stringify(first));
    assert.throws(()=>cloud.snapshot(dir),/unmatched/);fs.unlinkSync(orphan);
    const corrupt=Buffer.from(JSON.stringify(first));
    const char=corrupt.indexOf('ผู้กล้า');
    assert.ok(char>=0);
    corrupt[char]=0xff; // The JSON would still parse after lossy UTF-8 conversion.
    fs.writeFileSync(f,corrupt);
    assert.throws(()=>cloud.snapshot(dir),/invalid UTF-8/);
    write('saves/fixture0.json',first);
    const index='.backups/accounts.json',mirrorIndex=read(index);
    write(index,{...mirrorIndex,missing:acct[a]});
    assert.throws(()=>cloud.snapshot(dir),/mirror account conflict/);
    write(index,mirrorIndex);
    const mirror='.backups/saves/fixture0.json';
    const newer={...first,rev:first.rev+1};
    write(mirror,newer);
    let requests=0;
    await assert.rejects(cloud.migrate(()=>{requests++},dir),/newer save/);
    assert.equal(requests,0);
    assert.deepEqual(read('saves/fixture0.json'),first);
    assert.deepEqual(read(mirror),newer);
    write(mirror,{...first,data:{chars:{}}});
    assert.throws(()=>cloud.snapshot(dir),/conflicting saves/);
    write(mirror,first);
    write('saves/fixture0.json.bak',newer);
    assert.throws(()=>cloud.snapshot(dir),/history contains a newer save/);
    write('saves/fixture0.json',newer);
    write('saves/fixture0.json.bak',first);
    assert.equal(cloud.inspect(cloud.snapshot(dir)).saves,36);
    fs.unlinkSync(f+'.bak');write('saves/fixture0.json',first);
    const custom=path.join(dir,'secondary');
    fs.mkdirSync(path.join(custom,'saves'),{recursive:true});
    write('secondary/saves/fixture0.json',newer);
    assert.throws(()=>cloud.snapshot(dir,custom),/newer save/);
    assert.throws(()=>cloud.snapshot(dir,dir),/invalid mirror/);
    write(mirror+'.tmp',first);
    assert.throws(()=>cloud.snapshot(dir),/unfinished mirror/);
    fs.unlinkSync(path.join(dir,mirror+'.tmp'));
    const before=cloud.snapshot(dir);
    const report=cloud.inspect(before),values=[...before.values()];
    assert.equal(report.rawBytes,values.reduce((sum,r)=>sum+fs.statSync(path.join(dir,r.name)).size,0));
    assert.equal(report.payloadBytes,values.reduce((sum,r)=>sum+Buffer.byteLength(r.payload),0));
    assert.equal(report.largestPayloadBytes,Math.max(...values.map(r=>r.payload.length)));
    console.log('OK byte counts, invalid UTF-8, mirror conflicts, older history, separate mirror, no upload on conflict');
    let n=0;
    await assert.rejects(cloud.migrate(r=>{if(r.op==='stage'&&++n===2)throw Error('disconnect');return rpc(r)},dir),/disconnect/);
    await assert.rejects(cloud.restore(rpc),/not ready/);
    if(fs.existsSync('/dev/shm')&&fs.statSync('/dev/shm').dev!==fs.statSync(__dirname).dev){
      const mounted=fs.mkdtempSync('/dev/shm/camp-volume-');
      try{
        fs.cpSync(dir,mounted,{recursive:true});
        await start('migrate',mounted);await stop();
        for(const [k,r] of cloud.snapshot(mounted))assert.equal(before.get(k).checksum,r.checksum);
        console.log('OK mounted source migration, server readiness, disk untouched')
      }finally{fs.rmSync(mounted,{recursive:true,force:true})}
    }else await cloud.migrate(rpc,dir);
    const initial=await cloud.restore(rpc);
    assert.equal(cloud.inspect(initial.rows).accounts,36);
    await assert.rejects(cloud.restore(async r=>{
      const v=await rpc(r);if(r.op==='page')v[0].checksum='0'.repeat(64);return v
    }),/checksum/);
    await assert.rejects(rpc({op:'stage',rev:initial.m.rev,source:initial.m.source,rows:[]}));
    await assert.rejects(rpc({op:'write',rev:initial.m.rev,rows:[
      {name:'saves/fixture0.json',remove:true},
      {...initial.rows.get('accounts.json'),name:'../../unauthorized'}
    ]}));
    assert.equal((await cloud.restore(rpc)).m.rev,initial.m.rev);
    const old=await cloud.open(rpc,dir);
    await cloud.open(rpc,dir);old.write(path.join(dir,'stats.json'),{n:99});
    await assert.rejects(old.checkpoint(),/revision conflict/);
    console.log('OK legacy saves, interrupted import, resumption, 2-page verification, bad checksum, stale writer');
    await start('supabase');
    const {t}=await call('login',{a,pin});
    const claimed=await call('claim',{a,t});assert.deepEqual(claimed.data,data);
    const saved={chars:{one:{...data.chars.one,gold:777}}};
    assert.equal((await call('save',{a,t,sid:claimed.sid,r:1,data:saved})).rev,2);
    assert.equal((await call('load',{a,t})).data.chars.one.gold,777);
    const extra=await call('register',{a:'second',pin});
    assert.equal((await call('save',{a:'second',t:extra.t,r:0,data})).rev,1);
    const ws=new WebSocket(base.replace('http:','ws:')+'/ws');
    await once(ws,'open');
    const send=o=>ws.send(JSON.stringify(o));
    function emit(k,d,want){
      return new Promise((resolve,reject)=>{
        const timer=setTimeout(()=>reject(Error('Timeout '+k)),4000);
        function listen(e){
          const msg=JSON.parse(e.data);
          if(msg.k!==want)return;
          clearTimeout(timer);ws.removeEventListener('message',listen);resolve(msg.d.d)
        }
        ws.addEventListener('message',listen);
        send({t:'emit',k,d:{d}})
      })
    }
    send({t:'presence',p:{uid:'player001',n:'ผู้กล้า',mp:1,lv:25,cls:'melee'}});
    const mid='example001';
    assert.equal((await emit('nmq',{mid,n:'ผู้กล้า',op:'claim'},'nmr')).ok,1);
    assert.equal((await emit('gdo',{mid,op:'mk',nm:'ค่ายน้ำใส',tag:'WTR'},'gdn')).ok,1);
    const listing=await emit('mkl',{mid,acc:{a,t},p:883,k:'st',d:{k:'hp',n:1},t:'listing1'},'mka');
    assert.equal(listing.ok,1);
    child.kill('SIGKILL');await exited;child=null;
    await cloud.migrate(rpc,dir);
    await start('supabase');
    assert.deepEqual((await call('load',{a,t})).data,saved);
    assert.equal((await call('save',{a,t,r:1,data} ,409)).err,'rev');
    assert.equal((await call('admin/accbak',{a})).ok,1);
    assert.deepEqual((await call('load',{a,t})).data,data);
    assert.equal((await call('delete',{a:'second',t:extra.t,pin,confirm:'second'})).ok,1);
    await stop();
    const dest=path.join(dir,'out');
    const counts=await cloud.exportFiles(rpc,dest);
    assert.equal(counts.accounts,36);assert.equal(counts.saves,36);
    assert.equal(read('out/market.json').L[0].p,700);
    assert.equal(read('out/market.json').L[1].p,883);
    assert.equal(read('out/guild.json').g[2].nm,'ค่ายน้ำใส');
    assert.ok(Object.values(read('out/names.json')).some(v=>v.mid===mid));
    assert.equal(read('out/guild.json').g[1].lvl,4);
    assert.equal(read('out/mail.json').b.owner[0].t,'สวัสดี');
    assert.equal(read('out/saves/'+a+'.json').rev,3);
    assert(!fs.existsSync(path.join(dest,'saves/second.json')));
    assert(!fs.existsSync(path.join(dir,'unused')));
    await assert.rejects(cloud.exportFiles(rpc,dest),/EEXIST/);
    console.log('OK WebSocket guild, names, market, HTTP saves, crash/restart, import replay, revision guard, restore, delete, world export');
    await start('supabase');
    outage=true;
    assert.equal((await call('save',{a,t,r:3,data:saved},503)).err,'disk');
    assert.equal((await exited)[0],1);child=null;outage=false;
    await start('supabase');
    assert.deepEqual((await call('load',{a,t})).data,data);
    await stop();
    for(const [key,r] of before)assert.equal(cloud.snapshot(dir).get(key).checksum,r.checksum);
    console.log('OK outage returns 503, no local fallback, source unchanged')
  }finally{
    if(child)child.kill('SIGKILL');
    await db.close();fs.rmSync(dir,{recursive:true,force:true})
  }
}
