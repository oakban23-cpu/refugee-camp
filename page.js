// Keep just compressed assets resident. A stale/missing manifest never serves a stale page.
const fs=require('node:fs'),crypto=require('node:crypto'),zlib=require('node:zlib');
const {promisify}=require('node:util');
const gzip=promisify(zlib.gzip),brotli=promisify(zlib.brotliCompress);
function checksum(file){
  const h=crypto.createHash('sha256'),buf=Buffer.allocUnsafe(128*1024);
  const fd=fs.openSync(file,'r');
  try{let n;while((n=fs.readSync(fd,buf,0,buf.length,null)))h.update(buf.subarray(0,n))}
  finally{fs.closeSync(fd)}
  return h.digest('hex')
}
function pageHandler(file,account){
  let cached;
  function load(){
    const st=fs.statSync(file);
    if(cached&&st.mtimeMs===cached.mt&&st.size===cached.size)return cached;
    const hash=checksum(file);
    const p={mt:st.mtimeMs,size:st.size,etag:'W/"'+hash+'"'};
    try{
      const manifest=JSON.parse(fs.readFileSync(file+'.hashes.json','utf8'));
      if(manifest.html===hash){
        const bytes=fs.readFileSync(file+'.br');
        if(crypto.createHash('sha256').update(bytes).digest('hex')===manifest.br)p.br=bytes
      }
    }catch{}
    return cached=p
  }
  function encode(p,key){
    if(!p[key]){
      const compress=key==='br'?data=>brotli(data,{params:{[zlib.constants.BROTLI_PARAM_QUALITY]:6}}):gzip;
      p[key]=fs.promises.readFile(file).then(data=>compress(data)).catch(err=>{delete p[key];throw err})
    }
    return p[key]
  }
  return async(req,res)=>{
    try{
      const p=load(),h={'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-cache','ETag':p.etag,'Vary':'Accept-Encoding','Document-Policy':'js-profiling'};
      if(req.headers['if-none-match']===p.etag){res.writeHead(304,h);return res.end()}
      const ae=(req.headers['accept-encoding']||'').toLowerCase().split(',').map(s=>s.trim()).filter(s=>!s.match(/;\s*q=0(?:\.0*)?$/)).map(s=>s.split(';')[0].trim());
      const key=ae.includes('br')?'br':ae.includes('gzip')?'gzip':null;
      const buf=key?await encode(p,key):null;
      if(key)h['Content-Encoding']=key;
      h['Content-Length']=buf?buf.length:p.size;
      res.writeHead(200,h);
      if(req.method==='HEAD')return res.end();
      account(h['Content-Length']);
      if(buf)return res.end(buf);
      const stream=fs.createReadStream(file);
      res.once('close',()=>stream.destroy());
      stream.on('error',()=>res.destroy()).pipe(res)
    }catch(err){if(!res.headersSent)res.writeHead(500);res.end('page unavailable')}
  }
}
module.exports=pageHandler;
