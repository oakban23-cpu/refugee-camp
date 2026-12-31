'use strict';
const fs=require('node:fs'),path=require('node:path');
const record=x=>!!x&&typeof x==='object'&&!Array.isArray(x);
const validSave=x=>Number.isSafeInteger(x?.rev)&&x.rev>0&&record(x.data?.chars)&&Object.values(x.data.chars).every(record);
const validIndex=x=>record(x)&&Object.entries(x).every(([k,v])=>/^[a-z0-9][a-z0-9_]{2,19}$/.test(k)&&record(v)&&typeof v.h==='string'&&typeof v.s==='string');
function atomic(file,str){
  const tmp=file+'.tmp';
  const fd=fs.openSync(tmp,'w',0o600);
  try{fs.writeFileSync(fd,str);fs.fsyncSync(fd)}finally{fs.closeSync(fd)}
  fs.renameSync(tmp,file)
}
async function prepare(file,str){
  const fd=await fs.promises.open(file+'.tmp','w',0o600);
  try{await fd.writeFile(str);await fd.sync()}finally{await fd.close()}
}
module.exports=function store(root){
  const mirror=path.resolve(process.env.SAVE_BACKUP_DIR||path.join(root,'.backups'));
  for(const dir of [root,mirror]){
    fs.mkdirSync(path.join(dir,'saves'),{recursive:true,mode:0o700});
    fs.accessSync(path.join(dir,'saves'),fs.constants.W_OK);
  }
  const primary=fs.realpathSync(root),secondary=fs.realpathSync(mirror);
  if(primary===secondary)throw Error('SAVE_BACKUP_DIR must be separate');
  const sameDisk=fs.statSync(root).dev===fs.statSync(mirror).dev;
  const mounted=fs.statSync(root).dev!==fs.statSync(__dirname).dev;
  if(process.env.REQUIRE_DATA_DISK==='1'&&!mounted)throw Error('DATA_DIR disk not mounted');
  if(process.env.RENDER&&!mounted)console.warn('DATA_DIR is on the application filesystem. Check persistent storage before redeploying.');
  const copy=f=>path.join(mirror,path.relative(root,f));
  function read(file,valid,history=false){
    let damaged=false;
    const backup=copy(file);
    for(const f of history?[file,backup,file+'.bak']:[file,backup]){
      let str;
      try{str=fs.readFileSync(f,'utf8')}catch(e){if(e.code==='ENOENT')continue;throw e}
      let data;
      try{data=JSON.parse(str)}catch{}
      if(!valid(data)){damaged=true;continue}
      if(f!==file){atomic(file,str);console.warn('Recovered stored data from backup')}
      if(f!==backup&&(!fs.existsSync(backup)||f!==file))atomic(backup,str);
      return data
    }
    if(damaged)throw Error('Storage damaged, refusing overwrite');
    return null
  }
  function write(file,obj){
    const str=JSON.stringify(obj);
    atomic(file,str);atomic(copy(file),str)
  }
  async function save(file,str){
    const backup=copy(file);
    const results=await Promise.allSettled([prepare(file,str),prepare(backup,str)]);
    for(const r of results)if(r.status==='rejected')throw r.reason;
    await fs.promises.rename(file+'.tmp',file);
    await fs.promises.rename(backup+'.tmp',backup)
  }
  function remove(file){
    for(const f of [file,copy(file)])for(const suffix of ['','.tmp','.bak'])fs.rmSync(f+suffix,{force:true})
  }
  return {readIndex:f=>read(f,validIndex),readSave:f=>read(f,validSave,true),write,save,remove,validSave,sameDisk,mounted}
};

// The importer and the disk adapter must agree on legacy file formats.
module.exports.validIndex=validIndex;
module.exports.validSave=validSave;
