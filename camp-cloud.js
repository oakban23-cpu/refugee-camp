// Node 18+. Keep service credentials and the player's files on the server only.
'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),zlib=require('node:zlib');
const {isDeepStrictEqual,TextDecoder}=require('node:util');
const utf8=new TextDecoder('utf-8',{fatal:true,ignoreBOM:true});
const {validIndex,validSave}=require('./save-store');
const world=['accounts','leaderboard','lbcfg','mvp','market','mail','guild','stats','names','chatlog'].map(k=>k+'.json');
const save=/^saves\/([a-z0-9][a-z0-9_]{2,19})\.json(\.bak)?$/;
const object=v=>v!==null&&typeof v==='object'&&!Array.isArray(v);
const hash=b=>crypto.createHash('sha256').update(b).digest('hex');
const requireOk=(v,message)=>{if(!v)throw new Error(message)};
function validate(name,str){
  let o;
  try{o=JSON.parse(str)}catch{throw new Error('invalid JSON in game data')}
  let ok=false;
  if(save.test(name))ok=validSave(o);
  else if(name==='accounts.json')ok=validIndex(o);
  else if(name==='chatlog.json')ok=Array.isArray(o);
  else if(name==='market.json')ok=object(o)&&Array.isArray(o.L)&&object(o.sales)&&object(o.ret);
  else if(name==='guild.json')ok=object(o)&&object(o.g)&&object(o.by);
  else if(name==='mail.json')ok=object(o)&&object(o.b);
  else ok=world.includes(name)&&object(o);
  requireOk(ok,'unexpected game data format');
  return o
}
function pack(name,text,saved_at=Date.now()){
  validate(name,text);
  return {name,payload:zlib.gzipSync(text,{level:2}).toString('base64'),checksum:hash(text),saved_at}
}
function decode(bytes){
  try{return utf8.decode(bytes)}catch{throw new Error('invalid UTF-8 in game data')}
}
function unpack(row){
  const str=decode(zlib.gunzipSync(Buffer.from(row.payload,'base64'),{maxOutputLength:64*1024*1024}));
  requireOk(hash(str)===row.checksum,'game data checksum mismatch');
  return str
}
function manifest(rows){
  return hash(JSON.stringify([...rows.keys()].sort().map(k=>[k,rows.get(k).checksum])))
}
function inspect(rows){
  requireOk(rows.has('accounts.json'),'missing account index');
  const accounts=validate('accounts.json',unpack(rows.get('accounts.json')));
  let saves=0,characters=0,rawBytes=0,payloadBytes=0,largestPayloadBytes=0;
  for(const [name,row] of rows){
    const str=unpack(row),o=validate(name,str),m=save.exec(name);
    rawBytes+=Buffer.byteLength(str);
    payloadBytes+=row.payload.length; // gzip in base64, excluding database overhead
    largestPayloadBytes=Math.max(largestPayloadBytes,row.payload.length);
    if(!m)continue;
    requireOk(Object.hasOwn(accounts,m[1]),'orphan save found');
    if(m[2]){
      const key='saves/'+m[1]+'.json',primary=rows.get(key);
      requireOk(primary,'only an old save is present');
      requireOk(o.rev<=validate(key,unpack(primary)).rev,'history contains a newer save')
    }
    else{saves++;characters+=Object.keys(o.data.chars).length}
  }
  for(const [a,v] of Object.entries(accounts)){
    if(v.sz||v.n)requireOk(rows.has('saves/'+a+'.json'),'an account is missing its save')
  }
  return {accounts:Object.keys(accounts).length,saves,characters,files:rows.size,rawBytes,payloadBytes,largestPayloadBytes}
}
function readSource(file){
  const st=fs.lstatSync(file);
  requireOk(st.isFile()&&st.size<=64*1024*1024,'invalid source file');
  return {text:decode(fs.readFileSync(file)),time:Math.trunc(st.mtimeMs)}
}
// The mirror follows successful writes. The .bak files are separate history.
// Never resolve conflicting versions by guessing which player's data to keep.
function checkMirror(rows,dir,custom){
  const root=custom?path.resolve(custom):path.join(dir,'.backups');
  if(!custom&&!fs.existsSync(root))return;
  requireOk(fs.lstatSync(root).isDirectory()&&fs.realpathSync(root)!==fs.realpathSync(dir),'invalid mirror directory');
  const index=path.join(root,'accounts.json'),folder=path.join(root,'saves');
  requireOk(!fs.existsSync(index+'.tmp'),'unfinished mirror index');
  if(fs.existsSync(index)){
    const text=readSource(index).text,current=rows.get('accounts.json');
    if(hash(text)!==current.checksum){
      const accounts=validate('accounts.json',unpack(current));
      for(const [id,account] of Object.entries(validate('accounts.json',text))){
        requireOk(Object.hasOwn(accounts,id)&&isDeepStrictEqual(accounts[id],account),'mirror account conflict')
      }
    }
  }
  if(!custom&&!fs.existsSync(folder))return;
  requireOk(fs.lstatSync(folder).isDirectory(),'invalid mirror saves directory');
  for(const n of fs.readdirSync(folder)){
    requireOk(!n.endsWith('.tmp'),'unfinished mirror save');
    if(!n.endsWith('.json'))continue;
    const name='saves/'+n,current=rows.get(name);
    requireOk(current,'mirror contains an unmatched save');
    const text=readSource(path.join(folder,n)).text;
    if(hash(text)===current.checksum)continue;
    const mirror=validate(name,text),primary=validate(name,unpack(current));
    requireOk(mirror.rev<=primary.rev,'mirror contains a newer save');
    requireOk(mirror.rev<primary.rev||isDeepStrictEqual(mirror.data,primary.data),'conflicting saves at same revision')
  }
}
// Read a stopped game's primary files. Never repair a source, upload arbitrary
// files, or silently substitute a stale backup. The disk stays untouched.
function snapshot(dir,mirrorDir){
  requireOk(dir&&path.isAbsolute(dir),'absolute DATA_DIR required');
  const rows=new Map();
  function add(name){
    const {text,time}=readSource(path.join(dir,name));
    rows.set(name,pack(name,text,time))
  }
  for(const n of world)if(fs.existsSync(path.join(dir,n)))add(n);
  const saves=path.join(dir,'saves');
  requireOk(fs.lstatSync(saves).isDirectory(),'missing saves directory');
  for(const n of fs.readdirSync(saves)){
    if(n.endsWith('.tmp'))throw new Error('unfinished save on source disk');
    if(!n.endsWith('.json')&&!n.endsWith('.json.bak'))continue;
    requireOk(save.test('saves/'+n),'unknown filename in saves');
    add('saves/'+n)
  }
  for(const n of world)requireOk(!fs.existsSync(path.join(dir,n+'.tmp')),'unfinished world save');
  const counts=inspect(rows);
  requireOk(counts.accounts>0,'refusing empty legacy migration');
  checkMirror(rows,dir,mirrorDir);
  return rows
}
function client(env){
  const url=env.SUPABASE_URL||'',key=env.SUPABASE_SECRET_KEY||'';
  requireOk(/^https:\/\/[a-z0-9-]+\.supabase\.co\/?$/.test(url)&&/^sb_secret_[\w-]+$/.test(key),'missing or invalid Supabase configuration');
  const endpoint=url.replace(/\/$/,'')+'/rest/v1/rpc/camp_storage_v1';
  return async request=>{
    // Never follow a redirect with a secret header. An ambiguous write is
    // reconciled on a clean restart instead of retrying a non-idempotent RPC.
    const r=await fetch(endpoint,{method:'POST',redirect:'error',signal:AbortSignal.timeout(10000),
      headers:{'Content-Type':'application/json',apikey:key},body:JSON.stringify({request})});
    requireOk(r.ok,'storage HTTP '+r.status);
    return r.json()
  }
}
async function download(rpc,meta){
  const rows=new Map();
  let after='';
  while(rows.size<meta.total){
    const page=await rpc({op:'page',rev:meta.rev,after});
    requireOk(Array.isArray(page)&&page.length,'short read from database');
    for(const row of page){
      requireOk(row.name>after&&Number.isSafeInteger(row.saved_at),'invalid database page');
      rows.set(row.name,row);after=row.name
    }
  }
  requireOk(rows.size===meta.total,'database row count mismatch');
  return {rows,report:inspect(rows)}
}
async function migrate(rpc,dir,mirrorDir){
  const rows=snapshot(dir,mirrorDir),source=manifest(rows),total=rows.size;
  let m=await rpc({op:'info'});
  requireOk(!m.source||m.source===source,'another source is already present');
  if(m.ready){
    requireOk(m.source===source,'unrelated database');
    return // Never re-import the old disk over subsequent gameplay.
  }
  let batch=[],bytes=0;
  async function send(){
    m=await rpc({op:'stage',source,rev:m.rev,rows:batch});batch=[];bytes=0
  }
  for(const row of rows.values()){
    if(batch.length&&(bytes+row.payload.length>1024*1024||batch.length>=32))await send();
    batch.push(row);bytes+=row.payload.length
  }
  if(batch.length)await send();
  // Release each dataset before loading the next one on a small instance.
  rows.clear();
  const {rows:checked,report}=await download(rpc,{rev:m.rev,total});
  requireOk(manifest(checked)===source,'migration changed');
  checked.clear();
  requireOk(manifest(snapshot(dir,mirrorDir))===source,'source changed');
  await rpc({op:'publish',rev:m.rev,source,total});
  console.log('Verified import',report)
}
async function restore(rpc){
  const m=await rpc({op:'info'});
  requireOk(m?.ready===true&&Number.isSafeInteger(m.rev)&&m.total>0,'database not ready');
  return {m,...await download(rpc,m)}
}
async function open(rpc,root){
  const {m,rows}=await restore(rpc);
  let {rev}=await rpc({op:'claim',rev:m.rev});
  requireOk(rev===m.rev+1,'invalid game revision');
  const changed=new Map();
  let chain=Promise.resolve(),failed=false;
  const key=f=>path.relative(root,f).split(path.sep).join('/');
  function read(f){
    const row=rows.get(key(f));
    return row?JSON.parse(unpack(row)):null
  }
  function put(name,text){
    if(rows.get(name)?.checksum===hash(text))return;
    const row=pack(name,text);
    rows.set(name,row);changed.set(name,row)
  }
  function checkpoint(){
    if(!changed.size)return chain;
    const batch=[...changed.values()];changed.clear();
    chain=chain.then(async()=>{
      const result=await rpc({op:'write',rev,rows:batch});
      requireOk(result?.rev===rev+1,'unconfirmed cloud write');
      rev=result.rev
    });
    chain.catch(()=>{failed=true});
    return chain
  }
  return {
    sameDisk:false,mounted:false,validSave,read,readIndex:read,readSave:read,checkpoint,
    get failed(){return failed},
    write(f,obj){put(key(f),JSON.stringify(obj))},
    async save(f,text){
      const name=key(f),old=rows.get(name),backup=name+'.bak';
      if(old&&(!rows.has(backup)||Date.now()-rows.get(backup).saved_at>1800000)){
        put(backup,unpack(old))
      }
      put(name,text)
    },
    remove(f){
      const name=key(f);
      requireOk(save.test(name),'invalid save path');
      for(const n of [name,name+'.bak']){
        rows.delete(n);changed.set(n,{name:n,remove:true})
      }
    }
  }
}
async function boot(env=process.env){
  const mode=env.CAMP_STORAGE||'disk';
  if(mode==='disk'){
    requireOk(!env.SUPABASE_SECRET_KEY&&!env.SUPABASE_URL,'select cloud storage explicitly');
    return null
  }
  requireOk(['migrate','supabase'].includes(mode),'unknown storage mode');
  const rpc=client(env),root=env.DATA_DIR||__dirname;
  if(mode==='migrate'){
    requireOk(env.DATA_DIR&&fs.statSync(root).dev!==fs.statSync(__dirname).dev,'migration requires mounted source disk');
    await migrate(rpc,root,env.SAVE_BACKUP_DIR)
  }
  return open(rpc,root)
}
async function exportFiles(rpc,dest){
  const {rows,m,report}=await restore(rpc);
  requireOk(dest&&path.isAbsolute(dest),'absolute export folder required');
  fs.mkdirSync(dest,{mode:0o700});
  fs.mkdirSync(path.join(dest,'saves'),{mode:0o700});
  for(const [name,row] of rows)fs.writeFileSync(path.join(dest,name),unpack(row),{flag:'wx',mode:0o600});
  const copy=new Map([...rows].map(([k])=>[k,{checksum:hash(fs.readFileSync(path.join(dest,k)))}]));
  requireOk(manifest(rows)===manifest(copy),'export verification failed');
  return {revision:m.rev,...report}
}
module.exports={client,boot,open,migrate,restore,inspect,snapshot,exportFiles};
if(require.main===module)(async()=>{
  const [cmd,dir]=process.argv.slice(2);
  if(cmd==='check')return inspect(snapshot(dir,process.env.SAVE_BACKUP_DIR));
  if(cmd==='import')return migrate(client(process.env),dir,process.env.SAVE_BACKUP_DIR);
  if(cmd==='verify')return (await restore(client(process.env))).report;
  if(cmd==='export')return exportFiles(client(process.env),dir);
  throw new Error('use check, import, verify or export')
})().then(out=>console.log(out||'OK')).catch(e=>{console.error('Stopped:',e.message);process.exitCode=1});
