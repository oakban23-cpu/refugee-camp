// Keep the expedition renderer separate from the large game document.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),zlib=require('node:zlib');
const {promisify}=require('node:util');
const gzip=promisify(zlib.gzip),brotli=promisify(zlib.brotliCompress);
const COMBAT_TAG='<script src="/expedition-combat.js?v=1"></script>';
function pageBytes(file){
 const html=fs.readFileSync(file,'utf8');
 return Buffer.from(html.includes('expedition-combat.js')?html:html.replace('</body>',COMBAT_TAG+'</body>'),'utf8')
}
function pageHandler(file,account){
 let cached;
 function load(){
  const st=fs.statSync(file);
  if(cached&&st.mtimeMs===cached.mt&&st.size===cached.fileSize)return cached;
  const html=pageBytes(file),hash=crypto.createHash('sha256').update(html).digest('hex');
  return cached={mt:st.mtimeMs,fileSize:st.size,html,etag:'W/"'+hash+'"'};
 }
 function encode(p,key){
  if(!p[key]){
   const compress=key==='br'?data=>brotli(data,{params:{[zlib.constants.BROTLI_PARAM_QUALITY]:6}}):gzip;
   p[key]=compress(p.html).catch(err=>{delete p[key];throw err})
  }
  return p[key]
 }
 return async(req,res)=>{
  try{
   const url=req.url.split('?')[0];
   if(url==='/expedition-combat.js'){
    const f=path.join(__dirname,'expedition-combat.js');
    return fs.readFile(f,(e,b)=>{if(e){res.writeHead(404);return res.end()}res.writeHead(200,{'Content-Type':'application/javascript; charset=utf-8','Cache-Control':'public, max-age=300','Content-Length':b.length});account(b.length);res.end(b)})
   }
   const p=load(),h={'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-cache','ETag':p.etag,'Vary':'Accept-Encoding','Document-Policy':'js-profiling'};
   if(req.headers['if-none-match']===p.etag){res.writeHead(304,h);return res.end()}
   const ae=(req.headers['accept-encoding']||'').toLowerCase().split(',').map(s=>s.trim()).filter(s=>!s.match(/;\s*q=0(?:\.0*)?$/)).map(s=>s.split(';')[0].trim());
   const key=ae.includes('br')?'br':ae.includes('gzip')?'gzip':null,buf=key?await encode(p,key):null;
   if(key)h['Content-Encoding']=key;
   h['Content-Length']=buf?buf.length:p.html.length;
   res.writeHead(200,h);if(req.method==='HEAD')return res.end();
   account(h['Content-Length']);if(buf)return res.end(buf);
   res.end(p.html)
  }catch(err){if(!res.headersSent)res.writeHead(500);res.end('page unavailable')}
 }
}
module.exports=pageHandler;
