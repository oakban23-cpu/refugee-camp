// เซิร์ฟเวอร์กลางของเกม: เสิร์ฟหน้าเกม + ส่งต่อข้อความ (ไม่มีลอจิกเกมในนี้)
// รองรับผู้เล่นจำนวนมากด้วยการส่งเฉพาะข้อมูลที่อยู่ใกล้ผู้เล่นแต่ละคน ไม่ต้องติดตั้งไลบรารีเพิ่ม
const http=require('http'),fs=require('fs'),path=require('path'),crypto=require('crypto'),zlib=require('zlib');
const Commander=require('./commander');
// Restore and validate the entire remote dataset before accepting connections.
function startGame(cloud){
const savingAccounts=new Set();
let stopped=false,scheduled;
function storageFault(){
  if(stopped)return;
  stopped=true;
  console.error('Cloud persistence unavailable. Stopping to reload committed data.');
  server.close();
  for(const c of clients)c.sock.destroy();
  setTimeout(()=>process.exit(1),150);
}
function checkpoint(){
  if(scheduled)return scheduled;
  // Coalesce synchronous guild/market broadcasts. Wait until the operation has
  // finished updating the account, inventory and shared state before snapshotting.
  scheduled=new Promise(resolve=>setImmediate(resolve)).then(()=>{
    scheduled=null;
    if(accDirty&&!persistAccounts())throw Error('account write failed');
    if(mkDirty){cloud.write(MKF,MK);mkDirty=false}
    if(mlDirty){cloud.write(MLF,ML);mlDirty=false}
    if(gdDirty){cloud.write(GDF,GD);gdDirty=false}
    if(nmDirty){cloud.write(NMF,NM);nmDirty=false}
    if(lbDirty){cloud.write(LBF,LB);lbDirty=false}
    return cloud.checkpoint()
  });
  scheduled.catch(storageFault);
  return scheduled
}
function sendStored(c,str){
  if(!cloud)return send(c,str);
  checkpoint().then(()=>send(c,str),()=>{})
}
function replyStored(res,code,headers,data){
  const payload=JSON.stringify(data);
  const reply=()=>{res.writeHead(code,headers);res.end(payload)};
  if(!cloud||code!==200)return reply();
  return checkpoint().then(reply,()=>{res.writeHead(503,headers);res.end('{"err":"disk"}')})
}
const PORT=process.env.PORT||3000, MAX=Number(process.env.MAX_PLAYERS||120), MAXMSG=256*1024;
const R_PEER=650, R_WORLD=480, R_XP=420, R_FX=520, MAXPEERS=40, BUFCAP=1<<17;
const page=path.join(__dirname,'public','index.html');
const server=http.createServer((req,res)=>{
  if(stopped||cloud?.failed){res.writeHead(503);return res.end('unavailable')}
  if(req.url==='/health'){res.writeHead(200);return res.end('ok')}
  if(req.url==='/version'){res.writeHead(200,{'Content-Type':'application/json','Cache-Control':'no-store'});return res.end(JSON.stringify({v:SRV_V,up:Math.round(process.uptime())}))}
  if(req.url==='/admin'||req.url.startsWith('/admin/'))return adminRoute(req,res);
  if(req.url.startsWith('/api/acc/'))return accRoute(req,res);
  if (req.url.split('?')[0] === '/corpse-fusion') {
    const demo = path.join(__dirname, 'public', 'corpse-fusion.html');
    return fs.readFile(demo, (err, html) => {
      if (err) { res.writeHead(404); return res.end(); }
      res.writeHead(200, {
        'Content-Type': 'text/html; charset=utf-8',
        'Cache-Control': 'no-cache',
        'Content-Length': html.length
      });
      res.end(html);
    });
  }
  if(req.url.split('?')[0]==='/privacy'){return fs.readFile(path.join(__dirname,'public','privacy.html'),(e,b)=>{if(e){res.writeHead(404);return res.end()}res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Cache-Control':'public, max-age=3600'});res.end(b)})}
  if(req.url==='/stats'){res.writeHead(200,{'Content-Type':'application/json'});return res.end(JSON.stringify(stats()))}
  /* v492 ติดตั้งเป็นแอป: ไฟล์รายละเอียดแอป + service worker (ไม่แคช ให้ได้รุ่นล่าสุดเสมอ) */
  {const u=req.url.split('?')[0];if(u==='/manifest.webmanifest'||u==='/sw.js'){const sw=u==='/sw.js';return fs.readFile(path.join(__dirname,'public',u.slice(1)),(e,b)=>{if(e){res.writeHead(404);return res.end()}res.writeHead(200,{'Content-Type':sw?'application/javascript; charset=utf-8':'application/manifest+json; charset=utf-8','Cache-Control':'no-cache','Content-Length':b.length});bytesOut+=b.length;res.end(b)})}}
  {const m=/^\/([a-z0-9_-]+\.(jpg|jpeg|png|webp|mp3))(\?.*)?$/i.exec(req.url);if(m){const f=path.join(__dirname,'public',m[1]);return fs.readFile(f,(e,b)=>{if(e){res.writeHead(404);return res.end()}const x=m[2].toLowerCase();res.writeHead(200,{'Content-Type':x==='mp3'?'audio/mpeg':'image/'+(x==='jpg'?'jpeg':x),'Cache-Control':'public, max-age=604800','Content-Length':b.length});bytesOut+=b.length;res.end(b)})}}
  return servePage(req,res)
});
const servePage=require('./page')(page,n=>{bytesOut+=n});
const clients=new Set(),byUid=new Map();let nextId=1,hostByMap={},countByMap={},bytesOut=0,msgsOut=0;
function frame(op,buf,z){const n=buf.length,b0=0x80|op|(z?0x40:0);let h;
  if(n<126)h=Buffer.from([b0,n]);
  else if(n<65536){h=Buffer.alloc(4);h[0]=b0;h[1]=126;h.writeUInt16BE(n,2)}
  else{h=Buffer.alloc(10);h[0]=b0;h[1]=127;h.writeBigUInt64BE(BigInt(n),2)}
  return Buffer.concat([h,buf])}
/* บีบอัดข้อความ websocket (permessage-deflate) · ข้อความเดียวกันที่ส่งหลายคนบีบครั้งเดียว */
const ZMIN=96,TAIL=Buffer.from([0,0,255,255]);let zLastS=null,zLastB=null;
function zmsg(str){if(str===zLastS)return zLastB;let b=zlib.deflateRawSync(Buffer.from(str),{level:6,finishFlush:zlib.constants.Z_SYNC_FLUSH});
  if(b.length>=4&&b.subarray(b.length-4).equals(TAIL))b=b.subarray(0,b.length-4);zLastS=str;zLastB=b;return b}
function send(c,str,droppable){if(c.dead||!c.sock.writable)return;
  if(droppable&&c.sock.writableLength>BUFCAP)return; // ผู้รับช้า ข้ามข้อมูลที่ทดแทนได้
  let b;if(c.z&&str.length>=ZMIN){try{b=frame(1,zmsg(str),1)}catch(e){b=null}}if(!b)b=frame(1,Buffer.from(str));
  bytesOut+=b.length;msgsOut++;c.sock.write(b)}
function kill(c){if(c.dead)return;c.dead=true;clients.delete(c);if(c.uid&&byUid.get(c.uid)===c)byUid.delete(c.uid);if(c.mid&&byMid.get(c.mid)===c)byMid.delete(c.mid);try{c.sock.destroy()}catch(e){}}
const num=(v,a,b,d)=>Number.isFinite(v)?Math.max(a,Math.min(b,v)):d;
function cleanPresence(p){return{uid:String(p.uid||'').slice(0,12),x:num(p.x,0,20000,0),y:num(p.y,0,20000,0),hp:num(p.hp,0,1e6,0),mh:num(p.mh,1,1e6,1),
  cls:String(p.cls||'').slice(0,8),n:String(p.n||'').replace(/[\u0000-\u001f<>]/g,'').slice(0,24),lv:num(p.lv|0,1,99,1),sl:p.sl?1:0,rb:num(p.rb|0,0,2,0),mp:num(p.mp|0,1,199999,1),hd:num(p.hd|0,0,399,0),bt:num(p.bt|0,0,399,0),wp:num(p.wp|0,0,399,0),wu:num(p.wu|0,0,30,0),im:num(p.im|0,0,3,0),ar:num(p.ar|0,0,399,0),tt:String(p.tt||'').replace(/[^a-z0-9]/gi,'').slice(0,8),c2:num(p.c2|0,0,2,0),aw:p.aw?1:0,at:num(p.at|0,0,99,0),mt:num(p.mt|0,0,15,0),pt:num(p.pt|0,0,30,0),pe:num(p.pe|0,1,3,1),e7:num(p.e7|0,0,31,0),sw:p.sw?1:0,as:num(p.as|0,0,200,0),rw:p.rw?1:0,sd:num(p.sd|0,0,9,0),zz:p.zz?1:0,fa:num(p.fa|0,0,40,0),rp:/^[a-z0-9]{1,24}$/i.test(String(p.rp||''))?String(p.rp):'',sk:/^[a-z0-9]{1,32}$/i.test(String(p.sk||''))?String(p.sk):'',dy:num(p.dy|0,0,65535,0),vr:num(p.vr|0,0,800,0)}}
const inMap=mp=>{const a=[];for(const c of clients)if(c.p&&c.p.mp===mp)a.push(c);return a};
/* เลือก host ต่อแมพ: คงคนเดิมไว้ถ้ายังใช้ได้ · ข้ามคนที่พับจอ/ไม่ส่ง world · เลือกคนที่อยู่ในแมพนานสุด */
function okHost(c,now){return c.p&&!c.dead&&!c.p.aw&&!(c.badUntil>now)}
/* v435 ดาเมจที่ส่งไปหาโฮสต์ที่ค้าง (ไม่ส่ง world) จะหายเมื่อสลับโฮสต์ → เก็บ 'hit' ล่าสุด 8 วิต่อแมพ
   แล้วส่งต่อให้โฮสต์ใหม่เฉพาะที่มาหลัง world ครั้งสุดท้ายของโฮสต์เก่า (สถานะมอนของโฮสต์ใหม่มาจาก world นั้น จึงไม่นับซ้ำ) */
const HITB={};
function hitKeep(mp,w){const now=Date.now(),L=HITB[mp]||(HITB[mp]=[]);L.push([now,w]);while(L.length&&(now-L[0][0]>8000||L.length>400))L.shift()}
function hitHandover(mp,h0,h){const L=HITB[mp];if(!L||!L.length||!h0)return 0;const t0=(h0.lastW||0),W=L.filter(([t])=>t>t0).map(x=>x[1]);let n=W.length;
  /* ส่งหลังเครื่องใหม่รู้ตัวว่าเป็นโฮสต์แล้ว (รอบ peers ถัดไป) ไม่งั้นเครื่องนั้นจะทิ้ง hit เพราะยังไม่ใช่โฮสต์ */
  if(n)setTimeout(()=>{if(hostByMap[mp]!==h)return;for(const w of W)send(h,w)},600);if(process.env.HDBG)try{fs.appendFileSync(process.env.HDBG,JSON.stringify({mp,L:L.length,n,t0,now:Date.now(),first:L[0]&&L[0][0]})+'\n')}catch(e){}L.length=0;return n}
function recompute(){const now=Date.now(),prev=hostByMap,byMap={};hostByMap={};countByMap={};
  for(const c of clients){if(!c.p||!c.uid)continue;const mp=c.p.mp;countByMap[mp]=(countByMap[mp]||0)+1;(byMap[mp]=byMap[mp]||[]).push(c)}
  for(const mp in byMap){const L=byMap[mp],h0=prev[mp];
    if(h0&&h0.p&&h0.p.mp==mp&&h0.hostSince&&now-h0.hostSince>3000&&now-(h0.lastW||0)>1800)h0.badUntil=now+15000;
    let h=null;if(h0&&L.includes(h0)&&okHost(h0,now))h=h0;
    else{const ok=L.filter(c=>okHost(c,now));const P=ok.length?ok:L;P.sort((a,b)=>(a.mapSince||0)-(b.mapSince||0)||(a.uid<b.uid?-1:1));h=P[0]}
    if(h!==h0&&h0){try{hitHandover(mp,h0,h)}catch(e){if(process.env.HDBG)try{fs.appendFileSync(process.env.HDBG,'ERR '+e.stack+'\n')}catch(_){}}if(process.env.HDBG)try{fs.appendFileSync(process.env.HDBG,'switch '+mp+' '+(h0.uid||'')+' -> '+(h.uid||'')+'\n')}catch(_){}}
    if(h!==h0||!h.hostSince){h.hostSince=now;h.lastW=now}hostByMap[mp]=h}
  for(const c of clients)if(c.hostSince&&!Object.values(hostByMap).includes(c))c.hostSince=0}
const d2=(ax,ay,bx,by)=>{const dx=ax-bx,dy=ay-by;return dx*dx+dy*dy};
/* v479 จอกว้าง/แนวนอน: ผู้รับที่จอเห็นไกลกว่าค่าเดิม (presence vr ≤800) ได้มอน/ผู้เล่น/เอฟเฟกต์ไกลตามจอ */
const rr=(o,R0)=>{const v=o&&o.p?o.p.vr|0:0;return v>R0?v:R0};
function tickPeers(){
  recompute();
  for(const c of clients){
    if(!c.p)continue;const mp=c.p.mp,cand=[],RP=rr(c,R_PEER);
    for(const o of clients){if(o===c||!o.p||o.p.mp!==mp)continue;const dd=d2(c.p.x,c.p.y,o.p.x,o.p.y);if(dd<RP*RP)cand.push([dd,o])}
    if(cand.length>MAXPEERS){cand.sort((a,b)=>a[0]-b[0]);cand.length=MAXPEERS}
    const rows=[],info=[],seen=new Map();
    for(const [,o] of cand){const p=o.p;rows.push([p.uid,Math.round(p.x),Math.round(p.y),Math.round(p.hp),p.sl,p.at|0]);
      const ex=[p.wp,p.ar,p.c2,p.mt,p.wu,p.pt,p.im,p.sw|0,p.as|0,p.rw|0,p.rb|0,p.sd|0,p.zz|0,p.fa|0,p.rp||'',p.sk||'',p.dy|0,gdTag(o),p.pe,p.e7|0];
      const key=p.n+'|'+p.cls+'|'+p.lv+'|'+p.mh+'|'+p.mp+'|'+p.hd+'|'+p.bt+'|'+p.tt+'|'+ex.join(',');seen.set(p.uid,key);
      if(c.known.get(p.uid)!==key)info.push([p.uid,p.n,p.cls,p.lv,p.mh,p.mp,p.hd,p.bt,p.tt,ex])}
    c.known=seen;
    const m={t:'peers',rows,info,host:hostByMap[mp]?hostByMap[mp].uid:'',n:countByMap[mp]||1};
    if(hostByMap[mp]===c){m.all=[];for(const o of clients){if(o===c||!o.p||o.p.mp!==mp)continue;m.all.push([o.p.uid,Math.round(o.p.x),Math.round(o.p.y),(o.p.hp<=0||o.p.sl)?1:0,o.p.vr|0])}}
    send(c,JSON.stringify(m),true);
  }
}
setInterval(tickPeers,100);
/* รายชื่อทุกคนในแมพเดียวกัน (ทุก 2 วิ · ใกล้สุด 80 คน) ให้แลกเปลี่ยน/เชิญปาร์ตี้ได้แม้อยู่ไกลกันในแมพใหญ่ */
setInterval(()=>{const by={};for(const c of clients){if(!c.p||!c.uid)continue;(by[c.p.mp]=by[c.p.mp]||[]).push(c)}
  for(const mp in by){const L=by[mp];for(const c of L){let r=L.filter(o=>o!==c);if(!r.length&&!c.rosterN)continue;if(r.length>80){r.sort((a,b)=>d2(a.p.x,a.p.y,c.p.x,c.p.y)-d2(b.p.x,b.p.y,c.p.x,c.p.y));r=r.slice(0,80)}
    c.rosterN=r.length;send(c,JSON.stringify({t:'roster',mp:+mp,r:r.map(o=>[o.p.uid,o.p.n,o.p.cls,o.p.lv])}),true)}}},2000);
/* ===== ที่เก็บข้อมูลถาวร: ตั้ง DATA_DIR ให้ชี้ไปดิสก์ถาวร (เช่น Render Disk) · เขียนแบบปลอดภัย (ไฟล์ชั่วคราวแล้วเปลี่ยนชื่อ) ===== */
const DATA_DIR=process.env.DATA_DIR||__dirname;
const storage=cloud||require('./save-store')(DATA_DIR);
function readData(f){return cloud?cloud.read(f):JSON.parse(fs.readFileSync(f,'utf8'))}
const invalidSave=require('./save-validation');
function wj(f,o,cb){
  if(cloud){try{cloud.write(f,o);checkpoint().then(()=>cb?.(),e=>cb?.(e))}catch{storageFault()}return}
  const t=f+'.tmp';fs.writeFile(t,JSON.stringify(o),e=>{if(e){if(cb)cb(e);return}fs.rename(t,f,e2=>{if(cb)cb(e2)})})}
function wjSync(f,o){if(cloud)return cloud.write(f,o);try{const t=f+'.tmp';fs.writeFileSync(t,JSON.stringify(o));fs.renameSync(t,f)}catch(e){console.error('save fail',f,e.message)}}
const byMid=new Map();
function mkOwner(c,d){const v=d&&typeof d.mid==='string'&&/^[a-z0-9]{8,16}$/.test(d.mid)?'m:'+d.mid:c.uid;if(v&&v!==c.uid){if(c.mid&&c.mid!==v&&byMid.get(c.mid)===c)byMid.delete(c.mid);c.mid=v;byMid.set(v,c)}return v}
/* ตารางอันดับบอส: เก็บลงไฟล์ leaderboard.json */
const LBF=path.join(DATA_DIR,'leaderboard.json');let LB={},lbDirty=false;
/* หนึ่งตัวละคร (ชื่อ+อาชีพ) = หนึ่งแถว เก็บเฉพาะสถิติที่ดีที่สุด */
const lbId=r=>String(r.n||'').trim().toLowerCase()+'|'+String(r.c||'');
const lbHi=key=>key==='wb'||key==='pv'||/^s\d{4}$/.test(key)||/^[nq]\d{6}$/.test(key);
/* ผู้ดูแลคุมตารางอันดับ: แบนชื่อ · ตั้งเพดานสถิติต่อตาราง (ตารางคะแนน=ค่าสูงสุดที่ Lv75 ลดตามเลเวลแบบเส้นตรง · ตารางเวลา=เวลาเร็วสุดที่ยอมรับ) · เก็บสถิติที่ถูกปัดตก */
const LBCF=path.join(DATA_DIR,'lbcfg.json');let LBC={caps:{},ban:{},rej:[]};
try{const j=readData(LBCF);if(j&&typeof j==='object')LBC={caps:j.caps||{},ban:j.ban||{},rej:Array.isArray(j.rej)?j.rej:[]}}catch(e){}
const lbcSave=()=>wj(LBCF,LBC);
const lbCapFor=(key,l)=>{const v=+LBC.caps[key]||0;if(!v)return 0;return lbHi(key)?v*Math.min(1,Math.max(.2,l/75)):v};
function lbBlock(key,row,hi){if(LBC.ban[lbId(row)])return'ban';const cap=lbCapFor(key,row.l);if(cap&&(hi?row.t>cap:row.t<cap))return'cap';return''}
function lbRej(key,row,why){LBC.rej.unshift({k:key,n:row.n,c:row.c,l:row.l,t:row.t,why,at:Date.now()});if(LBC.rej.length>40)LBC.rej.length=40;lbcSave()}
function lbAdmin(act,q){const key=String(q.k||''),id=String(q.n||'').trim().toLowerCase()+'|'+String(q.c||'');
  if(act==='lbdel'){let n=0;for(const k in LB){if(key!=='*'&&k!==key)continue;const b=LB[k].length;LB[k]=LB[k].filter(r=>lbId(r)!==id);n+=b-LB[k].length}lbDirty=true;console.log('ลบแถวอันดับ',key,id,n);return{ok:1,n}}
  if(act==='lbban'){if(q.on){LBC.ban[id]={n:String(q.n||'').slice(0,12),c:String(q.c||'').slice(0,8),at:Date.now()};for(const k in LB)LB[k]=LB[k].filter(r=>lbId(r)!==id);lbDirty=true}else delete LBC.ban[id];lbcSave();console.log('แบนอันดับ',id,!!q.on);return{ok:1}}
  if(act==='lbcap'){if(!/^(m[1-4678]|m10|d[1-37]|tw|wb|pv|s\d{4})$/.test(key))return{ok:0};const v=Math.max(0,+q.v||0);if(v)LBC.caps[key]=v;else delete LBC.caps[key];
    let n=0;if(v){const hi=lbHi(key),b=(LB[key]||[]).length;LB[key]=(LB[key]||[]).filter(r=>{const c=lbCapFor(key,r.l);return!(c&&(hi?r.t>c:r.t<c))});n=b-LB[key].length;if(n)lbDirty=true}
    lbcSave();return{ok:1,removed:n}}
  return{ok:0}}
function lbDedupe(){let ch=false;for(const key in LB){const arr=LB[key];if(!Array.isArray(arr))continue;const hi=lbHi(key),best=new Map();
  for(const r of arr){const id=lbId(r),o=best.get(id);if(!o||(hi?r.t>o.t:r.t<o.t))best.set(id,r)}
  const out=[...best.values()].sort((a,b)=>hi?b.t-a.t:a.t-b.t);if(out.length!==arr.length)ch=true;LB[key]=out}return ch}
try{const j=readData(LBF);if(j&&typeof j==='object')LB=j}catch(e){}
if(lbDedupe()){lbDirty=true;console.log('ตารางอันดับ: รวมแถวซ้ำของตัวละครเดียวกันแล้ว')}
setInterval(()=>{if(!lbDirty)return;lbDirty=false;wj(LBF,LB)},10000);
const RSTT={};
function onEmit(c,m){
  const k=m.k,pl=m.d;if(typeof k!=='string'||k.length>12)return;
  if(k==='chat'){if(!pl||typeof pl!=='object'||typeof pl.t!=='string')return;const now=Date.now();c.chB=Math.min(5,(c.chB==null?5:c.chB)+(now-(c.chT||now))/1500);c.chT=now;if(c.chB<1)return;c.chB--;
    const cm={u:c.uid||'',n:String(pl.n||'').replace(/[\u0000-\u001f\u007f<>]/g,'').trim().slice(0,12),t:pl.t.replace(/[\u0000-\u001f\u007f]/g,'').trim().slice(0,80)};if(!cm.t)return;
    const s=JSON.stringify({t:'emit',k,d:cm,from:c.id});for(const o of clients)if(o!==c)send(o,s);try{chatLog(c,pl)}catch(e){}return}
  if(k==='nmq'){nameReq(c,pl&&pl.d);return}
  if(!c.p||!pl||typeof pl!=='object')return;
  const mp=c.p.mp,d=pl.d,host=hostByMap[mp];
  // Tag each forwarded hit batch with the sender's current presence, including
  // buffered hits handed to a new host. Do not trust an ID in a damage row.
  const wrap=x=>JSON.stringify({t:'emit',k,d:{mp,d:x,attacker:k==='hit'?c.uid:undefined},from:c.id});
  if(k==='lbs'){if(!d||typeof d!=='object')return;const key=String(d.k||'');if(!/^(m[1-4678]|m10|d[1-37]|tw|wb|pv|s\d{4}|[nq]\d{6})$/.test(key))return;const ss=/^s\d{4}$/.test(key),nw=/^[nq]\d{6}$/.test(key),hi=lbHi(key),t=+d.t;if(hi?!(t>=1&&t<(ss?100000:nw?191:1e12)):!(t>=5&&t<36000))return;
    const row={n:String(d.n||'').replace(/[\u0000-\u001f<>]/g,'').slice(0,12)||'ผู้เล่น',c:String(d.cls||'').slice(0,8),l:num(d.lv|0,1,99,1),t:hi?Math.round(t):Math.round(t*10)/10,p:num(d.pc|0,1,99,1),u:c.uid||'',at:Date.now()};
    {const why=lbBlock(key,row,hi);if(why){lbRej(key,row,why);return}}
    const arr=LB[key]||(LB[key]=[]),i=arr.findIndex(r=>lbId(r)===lbId(row));if(i>=0){if(hi?arr[i].t>=row.t:arr[i].t<=row.t)return;arr.splice(i,1)}
    arr.push(row);arr.sort((a,b)=>hi?b.t-a.t:a.t-b.t);if(arr.length>50)arr.length=50;lbDirty=true;
    /* v564 ฝันร้ายรายสัปดาห์ nYYMMDD: เก็บ 3 สัปดาห์ล่าสุด */if(nw){const pf=key[0],ks=Object.keys(LB).filter(x=>x[0]===pf&&/^[nq]\d{6}$/.test(x)).sort();while(ks.length>3)delete LB[ks.shift()]}/* ตารางคะแนนฤดูกาลรายเดือน sYYMM: เก็บไว้แค่ 3 ฤดูกาลล่าสุด */if(ss){const ks=Object.keys(LB).filter(x=>/^s\d{4}$/.test(x)).sort();while(ks.length>3)delete LB[ks.shift()]}return}
  if(k==='ride'){if(!d||typeof d!=='object'||typeof d.to!=='string')return;const o=byUid.get(d.to);if(o&&o!==c&&o.p&&o.p.mp===mp){d.from=c.uid||d.from;d.n=String(d.n||'').replace(/[\u0000-\u001f<>]/g,'').slice(0,24);if(typeof d.why==='string')d.why=d.why.slice(0,40);send(o,wrap(d))}return}
  if(k==='trade'){if(!d||typeof d!=='object'||typeof d.to!=='string')return;const o=byUid.get(d.to);if(o&&o!==c&&o.p&&o.p.mp===mp){d.from=c.uid||d.from;send(o,wrap(d))}return}
  if(k==='pvc'||k==='pva'||k==='pvn'||k==='pvh'||k==='pvd'||k==='pvt'){if(!d||typeof d!=='object'||typeof d.to!=='string')return;const o=byUid.get(d.to);if(o&&o!==c){d.from=c.uid||'';send(o,wrap(d))}return}
  if(k==='mkq'||k==='mkl'||k==='mkb'||k==='mkx'||k==='mkc'){const why=mkGate(c,d,k);if(why){const t=String(d&&d.t||'').slice(0,12);
      if(k==='mkq')mkReply(c,'mkr',{err:why});else if(k==='mkl')mkReply(c,'mka',{t,ok:0,why});else if(k==='mkb')mkReply(c,'mkg',{ok:0,why});else if(k==='mkc')mkReply(c,'mkc',{g:0,r:[],why});return}}
  if(k==='mkq'){const u=mkOwner(c,d),A=ACCS[c.accA]||{};mkReply(c,'mkr',{L:MK.L.slice(-150).map(x=>({id:x.id,k:x.k,d:x.d,p:x.p,n:x.n,me:x.u===u?1:0})),sale:Math.floor(MK.sales[u]||0),ret:(MK.ret[u]||[]).length,ban:A.mkban?1:0,fl:(A.fo|0)>0?1:0,ep:MK.ep,mine:MK.L.filter(x=>x.u===u).map(x=>x.id)});return}
  if(k==='mkl'){const u=mkOwner(c,d);if(!u||!d||typeof d!=='object')return;const p=Math.floor(+d.p||0),ok=mkOk(d.k,d.d)&&p>=1&&p<=1e9&&MK.L.filter(x=>x.u===u).length<8;
    let id=0;if(ok){id=MK.n++;MK.L.push({id,u,n:c.p.n,k:d.k,d:d.d,p,at:Date.now()});mkDirty=true}mkReply(c,'mka',{t:String(d.t||'').slice(0,12),ok:ok?1:0,id,ep:MK.ep});return}
  if(k==='mkb'){const u=mkOwner(c,d),i=MK.L.findIndex(x=>x.id===+(d&&d.id));if(i<0||MK.L[i].u===u){mkReply(c,'mkg',{ok:0});return}
    {const A=ACCS[c.accA],f=svChar(c.accA,d.mid);if(!A||!f){mkReply(c,'mkg',{ok:0,why:'sync'});return}const gold=Math.max(0,+f.ch.gold||0),ex=A.exp&&A.exp[f.k],have=ex?Math.min(gold,ex.g):gold;
      if(have<MK.L[i].p){mkReply(c,'mkg',{ok:0,why:'gold'});return}A.exp=A.exp||{};A.exp[f.k]={g:have-MK.L[i].p,at:ex?ex.at:Date.now()};accDirty=true}const x=MK.L.splice(i,1)[0];MK.sales[x.u]=(MK.sales[x.u]||0)+Math.floor(x.p*.95);mkDirty=true;mkReply(c,'mkg',{ok:1,k:x.k,d:x.d,p:x.p,id:x.id});const s=byMid.get(x.u)||byUid.get(x.u);if(s)mkReply(s,'mks',{n:c.p.n,p:x.p,id:x.id,g:Math.floor(x.p*.95)});return}
  if(k==='mkx'){const u=mkOwner(c,d),i=MK.L.findIndex(x=>x.id===+(d&&d.id)&&x.u===u);if(i<0)return;const x=MK.L.splice(i,1)[0];mkDirty=true;mkReply(c,'mkg',{ok:1,back:1,k:x.k,d:x.d,p:0,id:x.id});return}
  if(k==='mkc'){const u=mkOwner(c,d);if(!u)return;const g=Math.floor(MK.sales[u]||0),r=MK.ret[u]||[];if(g>0){const A=ACCS[c.accA],f=svChar(c.accA,d.mid);if(A&&f){A.cr=A.cr||{};A.cr[f.k]=(A.cr[f.k]||0)+g;accDirty=true}}delete MK.sales[u];delete MK.ret[u];mkDirty=true;mkReply(c,'mkc',{g,r});return}
  if(k==='pty'){if(!d||typeof d!=='object'||typeof d.to!=='string')return;let o=byUid.get(d.to);if(!o&&d.op==='lnk'&&typeof d.toN==='string'&&d.toN){const nm=d.toN.slice(0,24);for(const x of clients)if(x!==c&&x.p&&x.p.n===nm){o=x;break}}if(o&&o!==c){d.from=c.uid||d.from;send(o,wrap(d))}return}
  /* ===== กล่องจดหมาย: ส่งข้อความ/ของ/ทองถึงตัวละครตามชื่อ (ผู้รับออฟไลน์ก็ได้) ===== */
  if(k==='mlq'||k==='mls'||k==='mlc'||k==='mlm'){if(!d||typeof d!=='object')return;const mid=typeof d.mid==='string'&&/^[a-z0-9]{8,16}$/.test(d.mid)?d.mid:'';if(!mid)return;
    const R=(kk,o)=>mkReply(c,kk,o),t=String(d.t||'').slice(0,12),own=MK.own&&MK.own[mid];let accOk=false;
    if(d.acc&&typeof d.acc==='object'){const a=accName(String(d.acc.a||'')),A=a&&accAuth(a,d.acc.t);if(A&&(!own||own===a)){accOk=true;c.accA=a}}
    /* ตัวละครที่ผูกบัญชีแล้ว ต้องแนบบัญชีเดียวกันมาด้วยถึงจะเปิดกล่องได้ */
    if(own&&!accOk){if(k==='mls'){const T=ML.tk[mid]||(ML.tk[mid]={});if(t&&T[t]==null){T[t]=0;mlTrim(mid);mlDirty=true}R('mla',{t,ok:T[t]?1:0,why:'acc'})}else R(k==='mlc'?'mlg':'mlr',{id:+d.id|0,ok:0,err:'acc',why:'acc'});return}
    mkOwner(c,d);const now=Date.now();
    if(k==='mlq'){if(now-(c.mlQ||0)<1000)return;c.mlQ=now;const out={};if(Array.isArray(d.tk)){const T=ML.tk[mid]||(ML.tk[mid]={});d.tk.slice(0,20).forEach(x=>{x=String(x).slice(0,12);if(!x)return;if(T[x]==null){T[x]=0;mlDirty=true}out[x]=T[x]});mlTrim(mid)}R('mlr',mlList(mid,out));return}
    if(k==='mlm'){const B=ML.b[mid];if(B){const ids=new Set((Array.isArray(d.ids)?d.ids:[]).slice(0,60).map(v=>+v));
        if(d.op==='rd')B.forEach(x=>{if(ids.has(x.id)&&!x.rd){x.rd=1;mlDirty=true}});
        else if(d.op==='del'){const L=B.filter(x=>!(ids.has(x.id)&&!x.a&&!(x.g>0)));if(L.length!==B.length){mlDirty=true;if(L.length)ML.b[mid]=L;else delete ML.b[mid]}}}
      R('mlr',mlList(mid,{}));return}
    if(k==='mls'){if(!t)return;const T=ML.tk[mid]||(ML.tk[mid]={});if(T[t]!=null){R('mla',{t,ok:T[t]?1:0,why:T[t]?'':'dup'});return}
      const no=why=>{T[t]=0;mlTrim(mid);mlDirty=true;R('mla',{t,ok:0,why})};
      if(now-(c.mlT||0)<1500)return no('busy');c.mlT=now;
      const S0=NM[nmKey(c.p.n)];if(!S0||S0.mid!==mid)return no('name');
      const tn=nmClean(d.to),tk=nmKey(tn),R0=tk&&NM[tk];if(!R0||!R0.mid||now-(R0.at||0)>NM_TTL)return no('who');if(R0.mid===mid)return no('self');
      const tx=String(d.tx||'').replace(/[\u0000-\u0009\u000b-\u001f\u007f]/g,'').trim().slice(0,200);
      let a=null;if(d.k!=null){if(!mkOk(d.k,d.d))return no('bad');a={k:d.k,d:d.d}}
      const g=Math.floor(+d.g||0);if(!(g>=0&&g<=1e9))return no('bad');if(!tx&&!a&&!g)return no('empty');
      if((ML.dy[mid]|0)>=ML_DAY)return no('day');
      const B=ML.b[R0.mid]||[];if(B.length>=ML_MAX)return no('full');if(B.filter(x=>x.fm===mid&&!x.rd).length>=10)return no('spam');
      if(a||g){const why=mkGate(c,d,'mkl');if(why)return no(why);
        if(g>0){const A=ACCS[c.accA],f=svChar(c.accA,mid);if(!A||!f)return no('sync');if((A.fo|0)>0)return no('flag');
          const gold=Math.max(0,+f.ch.gold||0),ex=A.exp&&A.exp[f.k],have=ex?Math.min(gold,ex.g):gold,need=g+mlFee(g);if(have<need)return no('gold');
          A.exp=A.exp||{};A.exp[f.k]={g:have-need,at:ex?ex.at:now};accDirty=true}}
      const x={id:ML.n++,fn:c.p.n,fc:c.p.cls,fm:mid,tn:R0.n,t:tx,a,g,at:now,rd:0};mlBox(R0.mid).push(x);ML.dy[mid]=(ML.dy[mid]|0)+1;T[t]=1;mlTrim(mid);mlDirty=true;
      R('mla',{t,ok:1,id:x.id,tn:R0.n});mlNotify(R0.mid,R0.n,x);return}
    if(k==='mlc'){const B=ML.b[mid]||[],x=B.find(q=>q.id===+d.id);if(!x||(!x.a&&!(x.g>0))){R('mlg',{id:+d.id|0,ok:0,why:'gone'});return}
      const why=mkGate(c,d,'mkc');if(why){R('mlg',{id:x.id,ok:0,why});return}
      const g=x.g|0,a=x.a;if(g>0){const A=ACCS[c.accA],f=svChar(c.accA,mid);if(!A||!f){R('mlg',{id:x.id,ok:0,why:'sync'});return}A.cr=A.cr||{};A.cr[f.k]=(A.cr[f.k]||0)+g;accDirty=true}
      x.a=null;x.g=0;x.rd=1;x.cl=1;mlDirty=true;R('mlg',{id:x.id,ok:1,a,g});return}}
  /* ===== เพื่อน: ถามสถานะตามชื่อ / ส่งข้อความหาคนตามชื่อ (ข้ามแมพได้) ===== */
  if(k==='frq'){if(!d||!Array.isArray(d.n))return;const now=Date.now();if(now-(c.frqT||0)<2500)return;c.frqT=now;const want=new Set(d.n.slice(0,50).map(x=>String(x).slice(0,24)));const L=[];
    for(const o of clients){if(!o.p||o===c||!want.has(o.p.n))continue;L.push([o.p.n,o.p.cls,o.p.lv,o.p.mp,Math.round(o.p.x),Math.round(o.p.y),o.uid||'',o.p.aw?1:0]);if(L.length>=50)break}
    send(c,JSON.stringify({t:'emit',k:'frr',d:{mp,d:{L}},from:0}));return}
  if(k==='frm'){if(!d||typeof d!=='object')return;const op=String(d.op||'');if(!/^(req|acc|dec|del|w)$/.test(op))return;const now=Date.now();c.frB=Math.min(6,(c.frB==null?6:c.frB)+(now-(c.frT||now))/2000);c.frT=now;if(c.frB<1)return;c.frB--;
    const tn=String(d.toN||'').slice(0,24);let o=typeof d.to==='string'?byUid.get(d.to):null;if(o&&(!o.p||(tn&&o.p.n!==tn)))o=null;if(!o&&tn){for(const x of clients)if(x!==c&&x.p&&x.p.n===tn){o=x;break}}
    if(!o||o===c||!o.p){if(op==='req'||op==='w')send(c,JSON.stringify({t:'emit',k:'frm',d:{mp,d:{op:'off',toN:tn}},from:0}));return}
    const out={op,from:c.uid||'',n:c.p.n,c:c.p.cls,lv:c.p.lv};if(op==='w'){out.t=String(d.t||'').replace(/[\u0000-\u001f\u007f]/g,'').trim().slice(0,80);if(!out.t)return}
    send(o,JSON.stringify({t:'emit',k:'frm',d:{mp:o.p.mp,d:out},from:c.id}));return}
  if(k==='gdo'){try{gdOp(c,d)}catch(e){console.error('guild',e.message)}return}
  if(k==='lbq'){const out={};for(const key in LB)out[key]=LB[key].slice(0,(key==='wb'||/^[snq]\d{4,6}$/.test(key))?30:10).map(r=>[r.n,r.c,r.l,r.t,r.p]);send(c,JSON.stringify({t:'emit',k:'lbr',d:{mp,d:out},from:0}));return}
  if(k==='mvq'){send(c,JSON.stringify({t:'emit',k:'mvr',d:{mp,d:mvTable()},from:0}));return}
  if(k==='mva'||k==='mvd'||k==='mvk'||k==='mvlost'){const V=MV[mp];if(!V)return;const now=Date.now();
    if(k==='mva'){if(host!==c||V.alive)return;const id=+(d&&d.id)||0;if(!id)return;V.alive=1;V.id=id;V.dm={};V.ask=0;V.empty=0;mvDirty=true;mvAll({s:'sp',mp});return}
    if(k==='mvd'){if(!V.alive||!d||+d.id!==V.id||!c.uid)return;const x=Math.max(0,Math.min(5e6,+d.d||0));const r=V.dm[c.uid]||(V.dm[c.uid]={n:c.p.n,c:c.p.cls,l:c.p.lv,d:0});r.d+=x;r.n=c.p.n;r.c=c.p.cls;return}
    if(k==='mvk'){if(!V.alive||host!==c||!d||+d.id!==V.id)return;const arr=Object.entries(V.dm).sort((a,b)=>b[1].d-a[1].d),w=arr[0];
      V.alive=0;V.id=0;V.next=now+MVDEF[mp]*60000;V.k=(V.k|0)+1;if(w)V.last={n:w[1].n,c:w[1].c,l:w[1].l,d:Math.round(w[1].d),at:now};mvDirty=true;
      mvAll({s:'kill',mp,w:w?{u:w[0],n:w[1].n,c:w[1].c,d:Math.round(w[1].d)}:null,top:arr.slice(0,5).map(([u,r])=>[r.n,r.c,Math.round(r.d)])});return}
    if(k==='mvlost'){if(!V.alive||host!==c)return;V.alive=0;V.id=0;V.next=now;V.ask=0;return}}
  if(k==='hit'){if(host&&host!==c&&Array.isArray(d)){const w=wrap(d.slice(0,80));send(host,w);hitKeep(mp,w)}return}
  if(k==='world'){
    if(host!==c||!d||!Array.isArray(d.m)||d.m.length>3000)return;if(d.wm!==undefined&&+d.wm!==+mp)return;c.lastW=Date.now();
    const dgs=d.dg&&typeof d.dg==='object'?{ph:String(d.dg.ph).slice(0,6),w:d.dg.w|0,tl:+d.dg.tl||0,nx:+d.dg.nx||0,why:String(d.dg.why||'').slice(0,40)}:0;
    if(dgs&&d.dg.tw&&typeof d.dg.tw==='object'){const t=d.dg.tw;dgs.tw={f:num(t.f|0,1,9999,1),ft:String(t.ft||'').slice(0,8),k:+t.k||0,kn:+t.kn||0,af:Array.isArray(t.af)?t.af.slice(0,3).map(x=>num(x|0,0,4,0)):[],ch:t.ch|0}}
    for(const o of inMap(mp)){if(o===c)continue;const ox=o.p.x,oy=o.p.y,rows=[],RW=rr(o,R_WORLD),RW2=RW*RW;
      for(const r of d.m){if(r[4]===3||r[4]===4||d2(r[1],r[2],ox,oy)<RW2)rows.push(r)}
      send(o,JSON.stringify({t:'emit',k,d:{mp,d:{wm:mp,m:rows,g:d.g,c:d.c,w:d.w,o:d.o,dg:dgs}},from:c.id}),true)}
    return}
  if(k==='dmg'){if(host!==c||!Array.isArray(d))return;const by=new Map();
    for(const e of d.slice(0,120)){if(!Array.isArray(e))continue;const o=byUid.get(e[0]);if(o&&o.p&&o.p.mp===mp){if(!by.has(o))by.set(o,[]);by.get(o).push(e)}}
    for(const [o,arr] of by)send(o,wrap(arr));return}
  if(k==='xp'){if(host!==c||!Array.isArray(d))return;
    for(const o of inMap(mp)){if(o===c)continue;const arr=d.filter(e=>Array.isArray(e)&&d2(e[0],e[1],o.p.x,o.p.y)<R_XP*R_XP);if(arr.length)send(o,wrap(arr))}return}
  if(k==='fx'){if(!d||typeof d!=='object')return;if(d.k==='tb'&&c!==host)return;if((d.k==='ggs'||d.k==='ggd'||d.k==='ggx')&&c!==host)return;const s=wrap(d),all=d.k==='msg'||d.k==='tb'||d.k==='ggs'||d.k==='ggd'||d.k==='ggx'||d.k==='ggh'||d.k==='nmap',hostOnly=d.k==='nmsum'||d.k==='tmsum'||d.k==='taunt'||d.k==='fog'||d.k==='frost'||d.k==='pin'||d.k==='tstop'||d.k==='mtrapx'||d.k==='rift'||d.k==='stun';
    for(const o of inMap(mp)){if(o===c)continue;
      if(all||(hostOnly&&o===host)){send(o,s);continue}const RF=rr(o,R_FX);if(d2(d.x,d.y,o.p.x,o.p.y)<RF*RF)send(o,s)}return}
  if(k==='reset'){const now=Date.now();RSTT[mp]=RSTT[mp]||0;if(now-RSTT[mp]<20000)return;RSTT[mp]=now}
  if(k==='reset'||k==='dinv'){const s=wrap(d);for(const o of inMap(mp))if(o!==c)send(o,s);return}
  if(k==='dgo'){if(host&&host!==c)send(host,wrap({}));return}
}
/* ===== บอส MVP: เซิร์ฟเวอร์เป็นคนจับเวลาเกิด/ตาย และนับดาเมจหาผู้ได้ MVP ===== */
const MVDEF={8:60,10:60,18:60,22:60},MVF=path.join(DATA_DIR,'mvp.json');let MV={},mvDirty=false;
{let j={};try{j=readData(MVF)||{}}catch(e){}const now=Date.now();
  for(const k in MVDEF){const o=j[k]||{};MV[k]={next:process.env.MVP_FAST?now:Math.max(+o.next||0,now+(60+Math.random()*240)*1000),k:o.k|0,last:o.last||null,alive:0,id:0,dm:{},ask:0,empty:0}}}
setInterval(()=>{if(!mvDirty)return;mvDirty=false;const o={};for(const k in MV){const v=MV[k];o[k]={next:v.next,k:v.k,last:v.last}}wj(MVF,o)},15000);
function mvAll(o){const s=JSON.stringify({t:'emit',k:'mvn',d:{mp:0,d:o},from:0});for(const c of clients)if(c.p)send(c,s)}
function mvTable(){const now=Date.now(),o={};for(const k in MV){const v=MV[k];o[k]={in:v.alive?0:Math.max(0,Math.round((v.next-now)/1000)),al:v.alive?1:0,k:v.k,last:v.last,n:countByMap[k]||0}}return o}
setInterval(()=>{const now=Date.now();for(const k in MV){const v=MV[k],mp=+k;
  if(v.alive){if(!(countByMap[mp]>0)){if(!v.empty)v.empty=now;else if(now-v.empty>90000){v.alive=0;v.id=0;v.next=now;v.empty=0}}else v.empty=0;continue}
  if(now<v.next)continue;const h=hostByMap[mp];if(!h)continue;if(v.ask&&now-v.ask<8000)continue;v.ask=now;
  send(h,JSON.stringify({t:'emit',k:'mvsp',d:{mp,d:{}},from:0}))}},2000);
/* ===== ตลาดกลาง: เก็บรายการขาย เงินที่ขายได้ และของที่หมดเวลา ===== */
const MKF=path.join(DATA_DIR,'market.json');let MK={n:1,L:[],sales:{},ret:{}},mkDirty=false;
try{const j=readData(MKF);if(j&&Array.isArray(j.L))MK=Object.assign(MK,j)}catch(e){}
if(!MK.ep){MK.ep=crypto.randomBytes(6).toString('hex');mkDirty=true}/* ep เปลี่ยน = ข้อมูลตลาดชุดเดิมหายไป ผู้เล่นจะได้ของที่ฝากขายคืนจากสำเนาในเซฟ */
setInterval(()=>{const now=Date.now();MK.L=MK.L.filter(x=>{if(now-x.at>48*3600e3){(MK.ret[x.u]=MK.ret[x.u]||[]).push({k:x.k,d:x.d});mkDirty=true;return false}return true});if(!mkDirty)return;mkDirty=false;wj(MKF,MK)},15000);
function mkOk(k,d){if(k==='it')return!!d&&typeof d==='object'&&typeof d.sl==='string'&&d.sl.length<3&&!!d.st&&typeof d.st==='object'&&JSON.stringify(d).length<700;if(k==='cd')return typeof d==='string'&&/^[a-z]{2,5}$/.test(d);if(k==='st')return!!d&&typeof d==='object'&&/^(hp|mp|ps|s1|s2|s3|twc|sc|hr|fe|sf|ec|nt|rs|o1|o2|o3|gm|h1|h2|h3|rt|d[1-8])$/.test(d.k)&&(d.n|0)>=1&&(d.n|0)<=999;return false}
/* ===== กล่องจดหมาย: เก็บตามรหัสตัวละครถาวร (mid) · 50 ฉบับต่อกล่อง · 30 วัน (ของแนบที่ไม่ได้รับจะตีกลับผู้ส่ง) ===== */
const MLF=path.join(DATA_DIR,'mail.json'),ML_MAX=50,ML_TTL=30*864e5,ML_DAY=60;let ML={n:1,b:{},tk:{},dy:{},dk:''},mlDirty=false;
try{const j=readData(MLF);if(j&&typeof j==='object'&&j.b&&typeof j.b==='object')ML=Object.assign(ML,j)}catch(e){}
const mlFee=g=>50+Math.floor(g*.01);
function mlBox(mid){return ML.b[mid]||(ML.b[mid]=[])}
function mlTrim(mid){const T=ML.tk[mid];if(!T)return;const ks=Object.keys(T);if(ks.length>40)ks.slice(0,ks.length-40).forEach(x=>delete T[x])}
function mlList(mid,tk){const B=ML.b[mid]||[];return{L:B.slice(-ML_MAX).map(x=>({id:x.id,fn:x.fn,fc:x.fc||'',tn:x.tn||'',t:x.t||'',a:x.a||null,g:x.g|0,at:x.at,rd:x.rd?1:0,rt:x.rt?1:0})),tk:tk||{},sent:ML.dy[mid]|0,day:ML_DAY}}
function mlNotify(mid,nm,x){let o=byMid.get('m:'+mid);if(!o||!o.p||o.p.n!==nm){o=null;for(const q of clients)if(q.p&&q.p.n===nm){o=q;break}}if(o)mkReply(o,'mln',{fn:x.fn,rt:x.rt?1:0,n:(ML.b[mid]||[]).filter(q=>!q.rd).length,a:x.a||x.g>0?1:0})}
setInterval(()=>{const now=Date.now(),dk=new Date(now+7*3600e3).toISOString().slice(0,10);if(ML.dk!==dk){ML.dk=dk;ML.dy={};mlDirty=true}
  for(const mid of Object.keys(ML.b)){const B=ML.b[mid];for(let i=B.length-1;i>=0;i--){const x=B[i];if(now-x.at<ML_TTL)continue;B.splice(i,1);mlDirty=true;
      if((x.a||x.g>0)&&!x.rt&&x.fm){const S=mlBox(x.fm);if(S.length<ML_MAX+10)S.push({id:ML.n++,fn:x.tn||'?',fc:'',fm:'',tn:'',t:'',a:x.a||null,g:x.g|0,at:now,rd:0,rt:1})}}
    if(!B.length)delete ML.b[mid]}
  if(!mlDirty)return;mlDirty=false;wj(MLF,ML)},15000);
function mkReply(c,k,d){sendStored(c,JSON.stringify({t:'emit',k,d:{mp:c.p?c.p.mp:0,d},from:0}))}
/* เวอร์ชันเซิร์ฟเวอร์ (เปิด /version เช็กว่า Render ใช้โค้ดล่าสุดแล้ว) */
/* ===== v425 กิลด์ (เซิร์ฟเวอร์เก็บข้อมูลจริง · ระบุตัวด้วย mid ของตัวละคร + ชื่อต้องตรงกับที่บันทึก) =====
   GD.g[id] = {id,nm,tag,e,col,lead,mem:{mid:{n,c,lv,r(2 หัวหน้า/1 รอง/0 สมาชิก),at}},cr,lvl,nt,iv:{ชื่อ:เวลา},wk:{k,p:{k,b,g},ct:{mid:n},cl:{mid:1},done},log:[{n,t,at}]}
   GD.by[mid] = id กิลด์ · ข้อความเข้า 'gdo' {op,mid,...} → ตอบ 'gdr' (สถานะกิลด์) / 'gdn' (แจ้งเตือน) */
const GDF=path.join(DATA_DIR,'guild.json'),GDMAX=30,GDEMB=['⚔️','🛡️','🏹','🔮','🐉','🦅','🐺','🌙','☀️','🔥','❄️','🌸'],GDCN=8,GDLV=20,GDBASE=process.env.GD_FAST?{k:3,b:1,g:1}:{k:1500,b:10,g:120},GDMIN=process.env.GD_FAST?1:30;
let GD={n:1,g:{},by:{}},gdDirty=false;
try{const j=readData(GDF);if(j&&typeof j==='object'&&j.g&&typeof j.g==='object')GD=Object.assign(GD,j)}catch(e){}
setInterval(()=>{if(!gdDirty)return;gdDirty=false;wj(GDF,GD)},15000);
const gdMidOk=m=>typeof m==='string'&&/^[a-z0-9]{8,16}$/.test(m);
const gdClean=(s,n)=>String(s||'').replace(/[\u0000-\u001f\u007f<>"'`\\]/g,'').replace(/\s+/g,' ').trim().slice(0,n);
const gdWeek=()=>{const d=new Date(Date.now()+7*3600e3),day=(d.getUTCDay()+6)%7;d.setUTCDate(d.getUTCDate()-day);return d.toISOString().slice(0,10)};
const gdGoal=G=>{const k=Math.max(1,Math.min(4,Object.keys(G.mem).length/5));return{k:Math.round(GDBASE.k*k),b:Math.round(GDBASE.b*k),g:Math.round(GDBASE.g*k)}};
function gdWk(G){const w=gdWeek();if(!G.wk||G.wk.k!==w){G.wk={k:w,p:{k:0,b:0,g:0},ct:{},cl:{},done:0};gdDirty=true}return G.wk}
/* v429 บอสกิลด์ประจำสัปดาห์: ขั้นละเลือดเพิ่ม ×1.6 · วันละ 3 ครั้ง/คน · ดาเมจเกินทะลุไปขั้นถัดไป · รับรางวัลได้ทุกขั้นที่ล้ม (ต้องท้าอย่างน้อย 1 ครั้งในสัปดาห์) */
const GBB=process.env.GD_FAST?1000:3e6,GBF=1.6,GBMX=20,GBD=3;
const gbDay=()=>new Date(Date.now()+7*3600e3).toISOString().slice(0,10);
const gbHp=(s,n)=>Math.round(GBB*Math.pow(GBF,s-1)*(.7+.06*Math.max(1,Math.min(30,n))));
function gbWk(G){const w=gdWeek();let B=G.gb;if(!B||B.k!==w){const last=B&&B.k?{k:B.k,s:Math.max(0,(B.s|0)-1),top:Object.keys(B.dm||{}).map(m=>[B.dm[m].nm||'',B.dm[m].d]).sort((a,b)=>b[1]-a[1]).slice(0,3)}:(B&&B.last)||null;
  const n=Object.keys(G.mem).length;B=G.gb={k:w,s:1,mx:gbHp(1,n),hp:gbHp(1,n),dm:{},cl:{},day:{},tk:{},last};gdDirty=true}return B}
function gbLeft(B,mid){const D=B.day[mid];return D&&D.k===gbDay()?Math.max(0,GBD-D.n):GBD}
function gbView(G,mid){const B=gbWk(G),my=B.dm[mid]||{d:0,n:0,b:0};return{s:B.s,hp:B.hp,mx:B.mx,smx:GBMX,left:gbLeft(B,mid),my:{d:my.d,n:my.n,b:my.b},cl:B.cl[mid]||[],
  rk:Object.keys(B.dm).map(m=>[(G.mem[m]&&G.mem[m].n)||B.dm[m].nm||'?',B.dm[m].d,B.dm[m].n,m===mid?1:0]).sort((a,b)=>b[1]-a[1]).slice(0,30),last:B.last||null,tk:B.tk[mid]?1:0}}
/* v452 บ้านกิลด์ รอบ 1: คลังบริจาค (เข้าอย่างเดียว) · เพดานต่อคนต่อวัน · แต้มกิลด์ · หัวหน้า/รองกดขึ้นขั้น 1→5 */
const HQK=process.env.GD_FAST?.001:1,HQCAP=2e6,HQMIN=1000,HQLV=20,HQPT=1e4,HQT=[null,{f:0,l:1},{f:20e6,l:2},{f:80e6,l:4},{f:250e6,l:6},{f:800e6,l:8}];
/* v453 บ้านกิลด์ รอบ 2: ฟาร์ม · สวนผลไม้ · โกดัง · ครัวกิลด์ (บัฟทั้งกิลด์ 1 ชม.) · แจกเสบียง · ร้านกิลด์ (แต้มกิลด์) */
const HFK=process.env.GD_FAST?1/2000:1,HPLOT=[0,2,4,6,8,10],HFC={wheat:{h:4,y:6},carrot:{h:6,y:5},pumpkin:{h:12,y:4},herb:{h:24,y:3}},HTD={oak:{h:48,y:4,k:'wood'},apple:{h:24,y:6,k:'apple'}},HTN=[0,0,0,2,4,6],
  HITM=['wheat','carrot','pumpkin','herb','apple','wood'],HGV={wheat:2000,carrot:3000,pumpkin:6000,herb:12000,apple:2500,wood:4000},HSTMX=999,
  HRC={bread:{n:{wheat:8},t:1},stew:{n:{carrot:6,wheat:2},t:1},soup:{n:{herb:3,carrot:3},t:1},pie:{n:{pumpkin:3,wheat:4,apple:3},t:3},feast:{n:{wheat:10,carrot:6,pumpkin:3,herb:2,apple:6},t:4}},HBUF=3600e3,
  HSH={s3:{p:5,w:5},ps:{p:6,w:5},rn:{p:15,w:5},th:{p:15,w:3},rl:{p:40,w:2},d7:{p:30,w:2},d8:{p:80,w:1}};
/* v454 บ้านกิลด์ รอบ 3: กำแพง/ประตู Lv (เพดาน = ขั้นบ้าน×2) · ช่องป้อม 4 แบบ (อัป 1–5) · ค่ายทหาร 3 แบบ (จ้างถาวร) */
const HTSL=[0,0,2,4,6,8],HSCAP=[0,0,4,8,12,16],HTWK={ar:3e6,fi:5e6,ic:4e6,ca:6e6},HSOL={sp:{c:2e5,t:2},ar:{c:2.5e5,t:2},pr:{c:4e5,t:4}};
const hwCost=(w,n)=>({g:Math.round(n*n*4e5*(w==='gate'?.8:1)*HQK),w:Math.max(0,(n-4)*6)}),htCost=(k,lv)=>({g:Math.round(HTWK[k]*lv*HQK),w:lv>=3?(lv-2)*4:0});
function hqDef(H){if(!(H.wl>=1))H.wl=1;if(!(H.gl>=1))H.gl=1;if(!Array.isArray(H.tw))H.tw=[];if(!H.sol||typeof H.sol!=='object')H.sol={sp:0,ar:0,pr:0};return H}
const hqSolN=H=>(H.sol.sp|0)+(H.sol.ar|0)+(H.sol.pr|0);
/* v455 บ้านกิลด์ รอบ 4: ศึกมอนบุก — หัวหน้า/รองเปิด (คนในบ้าน ≥3 · วันละครั้ง · ซ่อมก่อน) · โฮสต์ของแมพจำลองศึก ส่งสถานะผ่านเซิร์ฟเวอร์ (hrt) · จบด้วย hre
   ชนะ: รางวัลคลัง/ไม้/รายคน (3 ศึกแรกของสัปดาห์) · แพ้: ค่าซ่อม · ทหารที่ตายต้องจ้างใหม่ · อันดับป้องกันเมืองระหว่างกิลด์ (รายสัปดาห์) */
const HRMIN=process.env.GD_FAST?1:3,HRCD=process.env.GD_FAST?3000:60000,HRMAXT=20*60000,HRIDLE=process.env.GD_FAST?8000:40000;
const ghMp=G=>5000+(G.id%5000);
function hrIn(G){const mp=ghMp(G),L=[];for(const c of clients)if(c.p&&c.p.mp===mp&&c.gmid&&G.mem[c.gmid]&&!c.dead)L.push(c);return L}
const hrWaves=t=>4+t,hrGM=H=>3000*H.gl,hrWM=H=>2000*H.wl,hrFM=H=>4000+3000*H.t;
function hrView(H){const R=H.rd,now=Date.now();if(!R)return null;return{id:R.id,ph:R.ph,in:Math.max(0,R.st-now),w:R.w,W:R.W,gate:R.gate,gm:R.gm,wall:R.wall,wm:R.wm,flag:R.flag,fm:R.fm,bx:R.bx,by:R.by,L:R.L,np:R.np,so:R.so||null,sw:R.sw|0,tt:R.t}}
function hrRepair(H,R,lose){return Math.round(((1-R.gate/R.gm)*hwCost('gate',H.gl).g+(1-R.wall/R.wm)*hwCost('wall',H.wl).g)*.4+(lose?1e6*H.t*HQK:0))}
function hrEnd(G,res,why){const H=hqOf(G),R=H.rd;if(!R)return;const now=Date.now(),wk=gdWeek();H.rd=null;
  if(R.so&&res!=='abort'){const al={sp:0,ar:0,pr:0};R.so.forEach(q=>{if(q&&al[q[0]]!=null&&q[3]>0)al[q[0]]++});for(const k in al)H.sol[k]=Math.min(H.sol[k]|0,al[k])}
  const lost={};if(R.sol0)for(const k in R.sol0)lost[k]=Math.max(0,(R.sol0[k]|0)-(H.sol[k]|0));
  let rp=res==='abort'?0:hrRepair(H,R,res==='lose');H.rp=(H.rp|0)+rp;
  if(!H.rw||H.rw.k!==wk)H.rw={k:wk,n:0};const rew=res==='win'&&H.rw.n<3;if(res==='win')H.rw.n++;
  const sc=res==='abort'?0:H.t*100+R.w*10+(res==='win'?50:0)+Math.floor(10*R.flag/R.fm);if(!H.rb||H.rb.k!==wk)H.rb={k:wk,s:0};if(sc>H.rb.s)Object.assign(H.rb,{s:sc,w:R.w,W:R.W,win:res==='win'?1:0,t:H.t});
  let rw=null;if(rew){const fg=Math.round(5e5*H.t*HQK),wd=3*H.t;H.f+=fg;H.st.wood=Math.min(HSTMX,(H.st.wood|0)+wd);rw={fund:fg,wood:wd,g:40000*H.t,pt:3*H.t}}
  const ppl=hrIn(G),ids=[];ppl.forEach(c=>{const D=H.dn[c.gmid]||(H.dn[c.gmid]={d:gbDay(),a:0,tot:0,n:c.p.n});if(rw)D.bp=(D.bp|0)+rw.pt;const id=crypto.randomBytes(5).toString('hex');ids.push(c.p.n);gdSend(c,'gdn',{t:'hrd',res,why:why||'',rw,id,rp,lost,w:R.w,W:R.W,sc,me:1})});
  G.log=G.log||[];G.log.push({n:'⚔️',t:'ศึกมอนบุก: '+(res==='win'?'ชนะ!':res==='lose'?'แพ้ (ธงศึกล้ม)':'ยุติ')+' · คลื่น '+R.w+'/'+R.W+(rp?' · ค่าซ่อม '+rp.toLocaleString():''),at:now});if(G.log.length>40)G.log.splice(0,G.log.length-40);
  hqLog(H,{k:'d2',n:'⚔️',a:0,wd:0,s:'ศึกมอนบุก '+(res==='win'?'ชนะ':res==='lose'?'แพ้':'ยุติ')+' · คลื่น '+R.w+'/'+R.W+(rw?' · รางวัลเข้าคลัง '+rw.fund.toLocaleString():'')+(rp?' · ค่าซ่อม '+rp.toLocaleString():''),at:now});
  for(const m in G.mem){const o=gdOnline(m);if(o&&!ppl.includes(o))gdSend(o,'gdn',{t:'hrd',res,why:why||'',rw:null,rp,lost,w:R.w,W:R.W,sc})}
  gdDirty=true;gdRefresh(G)}
function hrRank(mid){const wk=gdWeek(),L=[];for(const id in GD.g){const X=GD.g[id],B=X.hq&&X.hq.rb;if(B&&B.k===wk&&B.s>0)L.push([X.tag,X.nm,B.s,B.w,B.W,B.win,B.t,X.mem[mid]?1:0])}return L.sort((a,b)=>b[2]-a[2]).slice(0,10)}
setInterval(()=>{const now=Date.now();for(const id in GD.g){const G=GD.g[id],R=G.hq&&G.hq.rd;if(!R)continue;if(now-R.at0>HRMAXT)hrEnd(G,'lose','หมดเวลา');else if(now>R.st+5000&&now-(R.lt||R.st)>HRIDLE)hrEnd(G,'abort','ไม่มีผู้เล่นในบ้านกิลด์ (การเชื่อมต่อขาด)')}},2000);
const hqPt=D=>Math.floor((D.tot||0)/HQPT)+(D.bp|0)-(D.ps|0);
function hqFl(H,e){H.fl=H.fl||[];H.fl.push(e);if(H.fl.length>40)H.fl.splice(0,H.fl.length-40)}
function hqTr(H,now){H.tr=Array.isArray(H.tr)?H.tr:[];while(H.tr.length<HTN[H.t])H.tr.push(now);return H.tr}
const hqTk=i=>i%2?'apple':'oak';
function hqTrN(H,i,now){const D=HTD[hqTk(i)],P=D.h*3600e3*HFK,el=Math.max(0,now-H.tr[i]);return{n:Math.min(2,Math.floor(el/P)),r:el>=2*P?0:P-el%P,P}}
function hqOf(G){let H=G.hq;if(!H||typeof H!=='object'){H=G.hq={t:1,f:0,dn:{},log:[],wk:{k:gdWeek(),m:{}},sp:0};gdDirty=true}if(!H.dn)H.dn={};if(!H.log)H.log=[];if(!H.st)H.st={};if(!Array.isArray(H.farm))H.farm=[];if(!H.gift)H.gift={};if(!H.buy)H.buy={};hqDef(H);if(!H.wk||H.wk.k!==gdWeek()){H.wk={k:gdWeek(),m:{}};gdDirty=true}return H}
/* v467 · ภารกิจกิลด์รายวัน */
const HDQ={v:{n:1},f:{n:2},d:{n:1},k:{n:60}},HDQK=['v','f','d','k'];
const hdqGoal=G=>Math.min(60,Math.max(6,Math.ceil(Object.keys(G.mem).length*2.5)));
const hdqEnd=()=>{const d=new Date(Date.now()+7*3600e3);d.setUTCHours(24,0,0,0);return d.getTime()-7*3600e3};
function hdqOf(H){const day=gbDay();if(!H.dq||H.dq.d!==day){H.dq={d:day,m:{},n:0,full:0,bu:0,bc:{}};gdDirty=true}return H.dq}
function hdqMe(Q,mid){return Q.m[mid]||(Q.m[mid]={p:{v:0,f:0,d:0,k:0},c:[]})}
function hdqView(G,H,mid){const Q=hdqOf(H),M=Q.m[mid]||{p:{v:0,f:0,d:0,k:0},c:[]},now=Date.now();return{p:M.p,c:M.c,n:Q.n,goal:hdqGoal(G),full:Q.full?1:0,bu:Q.bu>now?Q.bu-now:0,bc:Q.bc[mid]?1:0,me:M.c.filter(k=>HDQ[k]).length}}
function hdqAdd(G,mid,k,n,c){try{const H=hqOf(G),Q=hdqOf(H),M=hdqMe(Q,mid),goal=HDQ[k].n,was=M.p[k]|0;if(was>=goal)return;M.p[k]=Math.min(goal,was+Math.max(0,n|0));gdDirty=true;
  const o=c||gdOnline(mid);if(o)gdSend(o,'gdn',{t:'hdq',k,done:M.p[k]>=goal?1:0,dq:hdqView(G,H,mid)})}catch(e){}}
function hqLog(H,e){H.log.push(e);if(H.log.length>60)H.log.splice(0,H.log.length-60)}
function hqView(G,mid){const H=hqOf(G),D=H.dn[mid]||{},td=D.d===gbDay()?D.a|0:0,nx=HQT[H.t+1]||null,nm=m=>(G.mem[m]&&G.mem[m].n)||(H.dn[m]&&H.dn[m].n)||'?';
  return{t:H.t,f:H.f,cap:HQCAP,min:HQMIN,today:td,left:Math.max(0,HQCAP-td),tot:D.tot||0,pt:hqPt(D),nx:nx?{f:Math.round(nx.f*HQK),l:nx.l,w:H.t*2}:null,
    top:Object.keys(H.dn).filter(m=>H.dn[m].tot>0).map(m=>[nm(m),H.dn[m].tot,m===mid?1:0,G.mem[m]?1:0]).sort((a,b)=>b[1]-a[1]).slice(0,10),
    wk:Object.keys(H.wk.m).map(m=>[nm(m),H.wk.m[m],m===mid?1:0]).sort((a,b)=>b[1]-a[1]).slice(0,10),log:H.log.slice(-30),...hqView2(G,H,mid)}}
function hqView2(G,H,mid){const now=Date.now(),tr=hqTr(H,now),B=H.buy[mid];
  return{farm:Array.from({length:HPLOT[H.t]},(_,i)=>{const F=H.farm[i];if(!F)return null;const rp=F.at+F.d*(1-.1*F.w.length);return{c:F.c,r:Math.max(0,rp-now),d:F.d,w:F.w.length,mw:F.w.includes(mid)?1:0,by:F.n||''}}),
    trees:tr.map((_,i)=>{const q=hqTrN(H,i,now);return{k:hqTk(i),n:q.n,r:q.r,P:q.P}}),st:H.st,
    buff:H.bf&&H.bf.u>now?{k:H.bf.k,r:H.bf.u-now,n:H.bf.n}:null,gift:H.gift[mid]||null,buy:B&&B.k===gdWeek()?B.c:{},dq:hdqView(G,H,mid),fl:(H.fl||[]).slice(-20),rd:hrView(H),rp:H.rp|0,rdd:H.rdd===gbDay()?1:0,rw:H.rw&&H.rw.k===gdWeek()?H.rw.n:0,rb:H.rb&&H.rb.k===gdWeek()?H.rb:null,rkl:hrRank(mid),wl:H.wl,gl:H.gl,tw:Array.from({length:HTSL[H.t]},(_,i)=>H.tw[i]?Object.assign({},H.tw[i],{cu:H.tw[i].lv<5?htCost(H.tw[i].k,H.tw[i].lv+1):null}):null),sol:H.sol,scap:HSCAP[H.t],cw:H.wl<10?hwCost('wall',H.wl+1):null,cg:H.gl<10?hwCost('gate',H.gl+1):null,ctb:Object.fromEntries(Object.keys(HTWK).map(k=>[k,htCost(k,1)])),cs:Object.fromEntries(Object.keys(HSOL).map(k=>[k,{g:Math.round(HSOL[k].c*HQK),t:HSOL[k].t}]))}}
function gdOf(mid){const id=GD.by[mid];const G=id&&GD.g[id];if(!G||!G.mem[mid]){if(id)delete GD.by[mid];return null}return G}
function gdOnline(mid){for(const o of clients)if(o.gmid===mid&&o.p&&!o.dead)return o;return null}
function gdTag(o){const m=o&&o.gmid;if(!m)return'';const G=gdOf(m);if(!G||!o.p||G.mem[m].n!==o.p.n)return'';return G.e+'|'+G.tag+'|'+G.col}
function gdView(G,mid){const W=gdWk(G),goal=gdGoal(G);return{id:G.id,nm:G.nm,tag:G.tag,e:G.e,col:G.col,lvl:G.lvl,nt:G.nt||'',lead:G.lead,me:mid,r:G.mem[mid]?G.mem[mid].r:0,max:GDMAX,
  mem:Object.keys(G.mem).map(m=>{const M=G.mem[m],o=gdOnline(m);return[m,M.n,o&&o.p?o.p.cls:M.c,o&&o.p?o.p.lv:M.lv,M.r,o?1:0,o&&o.p?o.p.mp:0,o&&o.p&&o.p.aw?1:0]}),
  wk:{k:W.k,p:W.p,goal,done:W.done?1:0,cl:W.cl[mid]?1:0,ct:W.ct[mid]|0},gb:gbView(G,mid),hq:hqView(G,mid),log:(G.log||[]).slice(-30)}}
function gdSend(o,k,d){mkReply(o,k,d)}
function gdCast(G,d,skip){for(const m in G.mem){const o=gdOnline(m);if(o&&o!==skip)gdSend(o,'gdn',d)}}
function gdRefresh(G){for(const m in G.mem){const o=gdOnline(m);if(o)gdSend(o,'gdr',{g:gdView(G,m),inv:[]})}}
function gdRemove(G,m){delete G.mem[m];delete GD.by[m];if(G.lead===m){const L=Object.keys(G.mem).sort((a,b)=>(G.mem[b].r-G.mem[a].r)||(G.mem[a].at-G.mem[b].at));if(L.length){G.lead=L[0];G.mem[L[0]].r=2}}
  if(!Object.keys(G.mem).length)delete GD.g[G.id];gdDirty=true}
function gdInvites(name){const L=[],now=Date.now();for(const id in GD.g){const G=GD.g[id],t=G.iv&&G.iv[name];if(t&&now-t<600000)L.push({id:G.id,nm:G.nm,tag:G.tag,e:G.e,col:G.col,n:Object.keys(G.mem).length})}return L}
function gdOp(c,d){if(!d||typeof d!=='object'||!c.p)return;const now=Date.now();
  if(d.op==='hrt'||d.op==='hre'){if(now-(c.hrT||0)<180&&d.op==='hrt')return;c.hrT=now;const G=gdMidOk(d.mid)&&gdOf(d.mid);if(!G||G.mem[d.mid].n!==c.p.n)return;const H=hqOf(G),R=H.rd;if(!R||d.id!==R.id)return;
    if(c.p.mp!==ghMp(G)||hostByMap[c.p.mp]!==c)return;R.lt=now;const n=v=>Math.max(0,Math.floor(+v||0));
    if(now<R.st-500)return;if(R.ph==='cd')R.ph='run';R.w=Math.max(R.w,Math.min(R.W,n(d.w)));R.sw=d.sw?1:0;if(d.gate!=null)R.gate=Math.min(R.gate,n(d.gate));if(d.wall!=null)R.wall=Math.min(R.wall,n(d.wall));if(d.flag!=null)R.flag=Math.max(0,Math.min(R.fm,n(d.flag)));if(d.bx!=null&&R.bx==null)R.bx=Math.max(-560,Math.min(560,+d.bx|0));
    if(Array.isArray(d.so))R.so=d.so.slice(0,16).map(q=>Array.isArray(q)?[['sp','ar','pr'].includes(q[0])?q[0]:'sp',q[1]|0,q[2]|0,Math.max(0,Math.min(100,q[3]|0))]:null);
    if(d.op==='hrt'){const o={t:'hrx',...hrView(H)};for(const x of hrIn(G))if(x!==c)gdSend(x,'gdn',o);return}
    const res=d.res==='w'?'win':'lose';if(R.ph!=='run')return;if(res==='win'&&(R.w<R.W||now-R.st<(process.env.GD_FAST?1000:60000)))return;if(res==='lose'&&R.flag>0)return;hrEnd(G,res);return}c.gdB=Math.min(8,(c.gdB==null?8:c.gdB)+(now-(c.gdT||now))/700);c.gdT=now;if(c.gdB<1)return;c.gdB--;
  const op=String(d.op||''),mid=d.mid;if(!gdMidOk(mid))return;const name=c.p.n;let G=gdOf(mid);
  const no=s=>gdSend(c,'gdn',{t:'err',s});
  if(G&&G.mem[mid].n!==name){no('ชื่อตัวละครไม่ตรงกับในกิลด์');return}
  if(c.gmid!==mid){c.gmid=mid;if(G)gdCast(G,{t:'on',n:name},c)}
  if(G){const M=G.mem[mid];M.c=c.p.cls;M.lv=c.p.lv;gdWk(G)}
  if(op==='q'){gdSend(c,'gdr',{g:G?gdView(G,mid):null,inv:G?[]:gdInvites(name)});return}
  if(op==='mk'){if(G)return no('อยู่กิลด์อยู่แล้ว');if((c.p.lv|0)<GDLV)return no('ต้องเลเวล '+GDLV+' ขึ้นไป');
    const nm=gdClean(d.nm,16),tag=gdClean(d.tag,4).toUpperCase();if(nm.length<2)return no('ชื่อกิลด์ 2–16 ตัวอักษร');if(!/^[A-Z0-9ก-๙]{2,4}$/.test(tag))return no('ตราย่อ 2–4 ตัว (ตัวอักษร/ตัวเลข)');
    for(const id in GD.g){const X=GD.g[id];if(X.nm.toLowerCase()===nm.toLowerCase())return no('ชื่อกิลด์นี้มีคนใช้แล้ว');if(X.tag===tag)return no('ตราย่อนี้มีคนใช้แล้ว')}
    const id=GD.n++;G=GD.g[id]={id,nm,tag,e:GDEMB[(d.e|0)%GDEMB.length],col:Math.abs(d.col|0)%GDCN,lead:mid,mem:{},cr:now,lvl:1,nt:'',iv:{},log:[]};G.mem[mid]={n:name,c:c.p.cls,lv:c.p.lv,r:2,at:now};GD.by[mid]=id;gdWk(G);gdDirty=true;
    gdSend(c,'gdn',{t:'mk',ok:1,nm});gdSend(c,'gdr',{g:gdView(G,mid),inv:[]});return}
  if(op==='acc'||op==='dec'){const X=GD.g[d.id|0];if(!X||!X.iv||!X.iv[name])return no('คำเชิญหมดอายุแล้ว');delete X.iv[name];gdDirty=true;if(op==='dec')return gdSend(c,'gdr',{g:G?gdView(G,mid):null,inv:gdInvites(name)});
    if(G)return no('ออกจากกิลด์เดิมก่อน');if(Object.keys(X.mem).length>=GDMAX)return no('กิลด์เต็มแล้ว ('+GDMAX+' คน)');
    X.mem[mid]={n:name,c:c.p.cls,lv:c.p.lv,r:0,at:now};GD.by[mid]=X.id;gdDirty=true;gdCast(X,{t:'join',n:name},c);gdSend(c,'gdn',{t:'joined',nm:X.nm});gdRefresh(X);return}
  if(!G)return no('ยังไม่มีกิลด์');const me=G.mem[mid];
  if(op==='inv'){if(me.r<1)return no('เฉพาะหัวหน้า/รองหัวหน้าที่เชิญได้');if(Object.keys(G.mem).length>=GDMAX)return no('กิลด์เต็มแล้ว');const tn=gdClean(d.to,24);let o=null;for(const x of clients)if(x.p&&x.p.n===tn&&x!==c){o=x;break}
    if(!o)return no(tn+' ไม่ได้ออนไลน์');if(o.gmid&&gdOf(o.gmid))return no(tn+' อยู่กิลด์อื่นแล้ว');G.iv=G.iv||{};G.iv[tn]=now;gdDirty=true;
    gdSend(o,'gdn',{t:'inv',id:G.id,nm:G.nm,tag:G.tag,e:G.e,col:G.col,from:name});gdSend(c,'gdn',{t:'sent',n:tn});return}
  if(op==='lv'){gdRemove(G,mid);gdSend(c,'gdr',{g:null,inv:gdInvites(name)});gdSend(c,'gdn',{t:'left',nm:G.nm});if(GD.g[G.id]){gdCast(G,{t:'leave',n:name});gdRefresh(G)}return}
  if(op==='dis'){if(me.r<2)return no('เฉพาะหัวหน้ากิลด์');const L=Object.keys(G.mem);L.forEach(m=>delete GD.by[m]);delete GD.g[G.id];gdDirty=true;
    L.forEach(m=>{const o=gdOnline(m);if(o){gdSend(o,'gdn',{t:'dis',nm:G.nm});gdSend(o,'gdr',{g:null,inv:[]})}});return}
  const T=typeof d.t==='string'&&G.mem[d.t]?d.t:'';
  if(op==='kick'){if(!T||T===mid||G.mem[T].r>=me.r)return no('เตะได้เฉพาะคนที่ตำแหน่งต่ำกว่า');const tn=G.mem[T].n;gdRemove(G,T);const o=gdOnline(T);if(o){gdSend(o,'gdn',{t:'kicked',nm:G.nm});gdSend(o,'gdr',{g:null,inv:[]})}gdCast(G,{t:'kick',n:tn});gdRefresh(G);return}
  if(op==='rk'){if(me.r<2||!T||T===mid)return no('เฉพาะหัวหน้ากิลด์');G.mem[T].r=d.r?1:0;gdDirty=true;gdCast(G,{t:'rk',n:G.mem[T].n,r:G.mem[T].r});gdRefresh(G);return}
  if(op==='ld'){if(me.r<2||!T||T===mid)return no('เฉพาะหัวหน้ากิลด์');G.mem[T].r=2;me.r=1;G.lead=T;gdDirty=true;gdCast(G,{t:'ld',n:G.mem[T].n});gdRefresh(G);return}
  if(op==='set'){if(me.r<1)return no('เฉพาะหัวหน้า/รองหัวหน้า');if(typeof d.nt==='string')G.nt=gdClean(d.nt,80);if(me.r>=2){if(d.e!=null)G.e=GDEMB[Math.abs(d.e|0)%GDEMB.length];if(d.col!=null)G.col=Math.abs(d.col|0)%GDCN}gdDirty=true;gdRefresh(G);return}
  if(op==='ch'){const t=gdClean(d.s,80);if(!t)return;const now2=Date.now();if(now2-(c.gdC||0)<1200)return;c.gdC=now2;G.log=G.log||[];G.log.push({n:name,t,at:now2});if(G.log.length>40)G.log.splice(0,G.log.length-40);gdDirty=true;gdCast(G,{t:'ch',n:name,s:t,at:now2});return}
  if(op==='wk'){if(now-(c.gdW||0)<(process.env.GD_FAST?800:15000))return;c.gdW=now;const a=d.a&&typeof d.a==='object'?d.a:{},W=gdWk(G),add={k:Math.max(0,Math.min(150,a.k|0)),b:Math.max(0,Math.min(4,a.b|0)),g:Math.max(0,Math.min(25,a.g|0))};
    W.p.k+=add.k;if(add.k)hdqAdd(G,mid,'k',add.k,c);W.p.b+=add.b;W.p.g+=add.g;W.ct[mid]=(W.ct[mid]|0)+add.k+add.b*20+add.g*3;gdDirty=true;const goal=gdGoal(G);
    if(!W.done&&W.p.k>=goal.k&&W.p.b>=goal.b&&W.p.g>=goal.g){W.done=1;const up=G.lvl<10;if(up)G.lvl++;gdCast(G,{t:'wkdone',lvl:G.lvl,up:up?1:0});gdRefresh(G)}return}
  if(op==='gbs'){const B=gbWk(G);if(B.s>GBMX)return no('ล้มอสูรกิลด์ครบทุกขั้นแล้ว รอสัปดาห์หน้า');if(gbLeft(B,mid)<=0)return no('วันนี้ท้าอสูรกิลด์ครบ '+GBD+' ครั้งแล้ว');
    const T0=B.tk[mid];if(T0&&now-T0.at<90000)return gdSend(c,'gdn',{t:'gbs',tk:T0.tk,s:B.s,re:1});
    const D=B.day[mid]&&B.day[mid].k===gbDay()?B.day[mid]:(B.day[mid]={k:gbDay(),n:0});D.n++;const tk=crypto.randomBytes(6).toString('hex');B.tk[mid]={tk,at:now};gdDirty=true;
    gdSend(c,'gdn',{t:'gbs',tk,s:B.s});gdSend(c,'gdr',{g:gdView(G,mid),inv:[]});return}
  if(op==='gbh'){const B=gbWk(G),T0=B.tk[mid];if(!T0||typeof d.tk!=='string'||d.tk!==T0.tk)return no('รอบท้าอสูรนี้หมดอายุแล้ว');delete B.tk[mid];gdDirty=true;
    const el=now-T0.at;if(el<(process.env.GD_FAST?0:3000)||el>15*60000)return no('รอบท้าอสูรนี้หมดอายุแล้ว');
    const M=G.mem[mid],cap=Math.min(1e11,Math.max(process.env.GD_FAST?1e12:1e8,4*(M.gbb||0)));let dm=Math.max(0,Math.min(cap,Math.floor(+d.d||0)));if(!isFinite(dm))dm=0;
    const R0=B.dm[mid]||(B.dm[mid]={d:0,n:0,b:0,nm:name});R0.d+=dm;R0.n++;R0.b=Math.max(R0.b,dm);R0.nm=name;M.gbb=Math.max(M.gbb||0,dm);
    const kills=[],n=Object.keys(G.mem).length;let rem=dm;while(rem>0&&B.s<=GBMX){if(rem>=B.hp){rem-=B.hp;kills.push(B.s);B.s++;if(B.s<=GBMX){B.mx=B.hp=gbHp(B.s,n)}else{B.hp=0}}else{B.hp-=rem;rem=0}}
    gdSend(c,'gdn',{t:'gbh',d:dm,kills,s:B.s});
    if(kills.length){G.log=G.log||[];kills.forEach(k=>{G.log.push({n:'🐉',t:name+' ล้มอสูรกิลด์ขั้น '+k+'!',at:now});gdCast(G,{t:'gbk',n:name,s:k},c)});if(G.log.length>40)G.log.splice(0,G.log.length-40)}
    gdRefresh(G);return}
  if(op==='gbc'){const B=gbWk(G),st=d.s|0;if(st<1||st>=B.s||st>GBMX)return no('ขั้นนี้ยังไม่ถูกล้ม');if(!B.dm[mid]||!B.dm[mid].n)return no('ต้องท้าอสูรกิลด์อย่างน้อย 1 ครั้งในสัปดาห์นี้ก่อน');
    const L=B.cl[mid]||(B.cl[mid]=[]);if(L.includes(st))return no('รับรางวัลขั้นนี้ไปแล้ว');L.push(st);gdDirty=true;gdSend(c,'gdn',{t:'gbc',s:st,k:B.k});gdSend(c,'gdr',{g:gdView(G,mid),inv:[]});return}
  if(op==='hdv'){if(c.p.mp!==ghMp(G))return;hdqAdd(G,mid,'v',1,c);return}
  if(op==='hdc'){const H=hqOf(G),Q=hdqOf(H),M=hdqMe(Q,mid),k=String(d.k||''),t=H.t|0,D=H.dn[mid]||(H.dn[mid]={d:gbDay(),a:0,tot:0,n:name});let g=0,pt=0;
    if(HDQ[k]){if((M.p[k]|0)<HDQ[k].n)return no('ภารกิจนี้ยังไม่สำเร็จ');if(M.c.includes(k))return no('รับรางวัลภารกิจนี้ไปแล้ว');M.c.push(k);g=15000*t;pt=2;Q.n++}
    else if(k==='all'){if(!HDQK.every(q=>M.c.includes(q)))return no('รับรางวัลครบทั้ง 4 ภารกิจก่อน');if(M.c.includes('all'))return no('รับโบนัสครบภารกิจไปแล้ว');M.c.push('all');g=50000*t;pt=5}
    else if(k==='bar'){if(!Q.full)return no('หลอดภารกิจของกิลด์ยังไม่เต็ม');if(!M.c.some(q=>HDQ[q]))return no('ทำภารกิจอย่างน้อย 1 อย่างวันนี้ก่อนถึงรับหีบได้');if(Q.bc[mid])return no('รับหีบกิลด์วันนี้ไปแล้ว');Q.bc[mid]=1;g=40000*t;pt=3}
    else return no('ไม่มีภารกิจนี้');
    D.bp=(D.bp|0)+pt;D.n=name;gdDirty=true;const id=crypto.randomBytes(5).toString('hex');gdSend(c,'gdn',{t:'hdc',k,g,pt,id,tp:hqPt(D)});
    if(HDQ[k]&&!Q.full&&Q.n>=hdqGoal(G)){Q.full=1;Q.bu=hdqEnd();const fb=200000*t,wd=2*t;H.f+=fb;H.st.wood=Math.min(HSTMX,(H.st.wood|0)+wd);
      hqLog(H,{k:'d2',n:'📋',a:0,wd:0,s:'ภารกิจกิลด์วันนี้ครบหลอด! คลัง +'+fb.toLocaleString()+' · 🪵 +'+wd,at:now});G.log=G.log||[];G.log.push({n:'📋',t:'ภารกิจกิลด์วันนี้ครบหลอด! ทั้งกิลด์ได้บัฟ EXP/ทอง +5% ถึงเที่ยงคืน',at:now});if(G.log.length>40)G.log.splice(0,G.log.length-40);
      gdCast(G,{t:'hdqf',n:name,f:fb,w:wd})}
    gdRefresh(G);return}
  if(op==='hqd'){const n=typeof d.n==='string'?d.n.slice(0,16):'',bad=s=>gdSend(c,'gdn',{t:'hqe',n,s});const H=hqOf(G),a=Math.floor(+d.a||0);
    if((c.p.lv|0)<HQLV)return bad('ต้องเลเวล '+HQLV+' ขึ้นไปถึงบริจาคได้');if(!isFinite(a)||a<HQMIN)return bad('บริจาคขั้นต่ำ '+HQMIN.toLocaleString()+' ทอง');
    const day=gbDay(),D=H.dn[mid]||(H.dn[mid]={d:day,a:0,tot:0,n:name});if(D.d!==day){D.d=day;D.a=0}if(D.a+a>HQCAP)return bad('เกินเพดานบริจาควันนี้ (เหลือ '+Math.max(0,HQCAP-D.a).toLocaleString()+' ทอง)');
    D.a+=a;D.tot+=a;D.n=name;hdqAdd(G,mid,'d',1,c);H.f+=a;H.wk.m[mid]=(H.wk.m[mid]||0)+a;hqLog(H,{k:'d',n:name,a,at:now});gdDirty=true;
    gdSend(c,'gdn',{t:'hqd',n,a,f:H.f,pt:hqPt(D)});gdCast(G,{t:'hqx',n:name,a},c);gdRefresh(G);return}
  if(op==='hqu'){const H=hqOf(G);if(me.r<1)return no('เฉพาะหัวหน้า/รองหัวหน้าที่สั่งขยายบ้านได้');if(H.t>=5)return no('บ้านกิลด์ขั้นสูงสุดแล้ว');if((d.t|0)!==H.t)return no('ขั้นบ้านเปลี่ยนไปแล้ว ลองใหม่อีกครั้ง');
    const R=HQT[H.t+1],cost=Math.round(R.f*HQK);if(G.lvl<R.l)return no('ต้องกิลด์ Lv '+R.l+' ก่อน');if(H.wl<H.t*2||H.gl<H.t*2)return no('ต้องอัปกำแพงและประตูถึง Lv '+H.t*2+' ก่อน');if(H.f<cost)return no('คลังกิลด์ไม่พอ (ต้อง '+cost.toLocaleString()+' ทอง)');
    H.f-=cost;H.t++;hqLog(H,{k:'u',n:name,a:cost,t:H.t,at:now});G.log=G.log||[];G.log.push({n:'🏰',t:name+' ขยายบ้านกิลด์เป็นขั้น '+H.t+'!',at:now});if(G.log.length>40)G.log.splice(0,G.log.length-40);gdDirty=true;
    gdCast(G,{t:'hqu',n:name,tt:H.t,a:cost});gdRefresh(G);return}
  if(op==='hfp'||op==='hfw'||op==='hfh'||op==='htc'||op==='hck'||op==='hgv'||op==='hqg'||op==='hqb'){const H=hqOf(G),i=d.p|0,ST=H.st,add=(k,n)=>{ST[k]=Math.min(HSTMX,(ST[k]|0)+n)};hqTr(H,now);
    const D=H.dn[mid]||(H.dn[mid]={d:gbDay(),a:0,tot:0,n:name});
    if(op==='hfp'){const c2=String(d.c||'');if(!HFC[c2])return no('ไม่มีเมล็ดพันธุ์นี้');if(i<0||i>=HPLOT[H.t])return no('แปลงนี้ยังไม่เปิด');if(H.farm[i])return no('แปลงนี้ปลูกอยู่แล้ว');
      H.farm[i]={c:c2,at:now,d:Math.round(HFC[c2].h*3600e3*HFK),w:[],n:name};gdDirty=true;hdqAdd(G,mid,'f',1,c);gdRefresh(G);return}
    const F=H.farm[i];
    if(op==='hfw'){if(!F||i>=HPLOT[H.t])return no('แปลงนี้ยังว่างอยู่');if(now>=F.at+F.d*(1-.1*F.w.length))return no('โตเต็มที่แล้ว เก็บเกี่ยวได้เลย');if(F.w.length>=3)return no('รดน้ำครบ 3 ครั้งแล้ว');if(F.w.includes(mid))return no('คุณรดแปลงนี้ไปแล้ว ให้เพื่อนช่วยรดบ้าง');
      F.w.push(mid);gdDirty=true;hdqAdd(G,mid,'f',1,c);gdSend(c,'gdn',{t:'hfw',p:i});gdRefresh(G);return}
    if(op==='hfh'){if(!F||i>=HPLOT[H.t])return no('แปลงนี้ยังว่างอยู่');if(now<F.at+F.d*(1-.1*F.w.length))return no('ยังไม่สุก');const y=HFC[F.c].y;add(F.c,y);H.farm[i]=null;D.bp=(D.bp|0)+1;hdqAdd(G,mid,'f',1,c);hqFl(H,{k:'h',n:name,c:F.c,a:y,at:now});gdDirty=true;
      gdSend(c,'gdn',{t:'hfh',c:F.c,a:y,pt:hqPt(D)});gdRefresh(G);return}
    if(op==='htc'){if(i<0||i>=HTN[H.t])return no('ยังไม่มีต้นไม้ต้นนี้');const q=hqTrN(H,i,now);if(q.n<1)return no('ยังไม่มีผลให้เก็บ');const T=HTD[hqTk(i)],y=T.y*q.n;add(T.k,y);H.tr[i]=q.n>=2?now:now-(q.P-q.r);hdqAdd(G,mid,'f',1,c);hqFl(H,{k:'t',n:name,c:T.k,a:y,at:now});gdDirty=true;
      gdSend(c,'gdn',{t:'htc',c:T.k,a:y});gdRefresh(G);return}
    if(op==='hck'){if(me.r<1)return no('เฉพาะหัวหน้า/รองหัวหน้าที่สั่งครัวกิลด์ได้');const R=HRC[d.r];if(!R)return no('ไม่มีสูตรนี้');if(H.t<R.t)return no('ต้องบ้านกิลด์ขั้น '+R.t+' ขึ้นไป');
      for(const k in R.n)if((ST[k]|0)<R.n[k])return no('วัตถุดิบในโกดังไม่พอ');for(const k in R.n)ST[k]-=R.n[k];H.bf={k:d.r,u:now+HBUF,n:name};hqFl(H,{k:'c',n:name,c:d.r,at:now});gdDirty=true;
      gdCast(G,{t:'hck',n:name,r:d.r});gdRefresh(G);return}
    if(op==='hgv'){if(me.r<1)return no('เฉพาะหัวหน้า/รองหัวหน้าที่แจกเสบียงได้');const T=typeof d.t==='string'&&G.mem[d.t]?d.t:'';if(!T)return no('ไม่พบสมาชิกคนนี้');const it=d.it&&typeof d.it==='object'?d.it:{},take={};let tot=0;
      for(const k of HITM){const n=Math.max(0,Math.min(999,Math.floor(+it[k]||0)));if(n){if((ST[k]|0)<n)return no('ของในโกดังไม่พอ');take[k]=n;tot+=n}}if(!tot)return no('เลือกของที่จะแจกก่อน');
      for(const k in take)ST[k]-=take[k];const P=H.gift[T]||(H.gift[T]={it:{},g:0});for(const k in take){P.it[k]=(P.it[k]|0)+take[k];P.g+=take[k]*HGV[k]}hqFl(H,{k:'g',n:name,to:G.mem[T].n,a:tot,at:now});gdDirty=true;
      const o=gdOnline(T);if(o)gdSend(o,'gdn',{t:'hgv',n:name,it:take});gdSend(c,'gdn',{t:'hgvok',to:G.mem[T].n,a:tot});gdRefresh(G);return}
    if(op==='hqg'){const P=H.gift[mid];if(!P||!(P.g>0))return no('ไม่มีเสบียงรอรับ');delete H.gift[mid];const id=crypto.randomBytes(5).toString('hex');gdDirty=true;gdSend(c,'gdn',{t:'hqg',it:P.it,g:P.g,id});gdRefresh(G);return}
    if(op==='hqb'){const k=String(d.i||''),S=HSH[k];if(!S)return no('ไม่มีของชิ้นนี้');const w=gdWeek();let B=H.buy[mid];if(!B||B.k!==w)B=H.buy[mid]={k:w,c:{}};if((B.c[k]|0)>=S.w)return no('ซื้อชิ้นนี้ครบโควตาสัปดาห์นี้แล้ว');if(hqPt(D)<S.p)return no('แต้มกิลด์ไม่พอ');
      D.ps=(D.ps|0)+S.p;B.c[k]=(B.c[k]|0)+1;const id=crypto.randomBytes(5).toString('hex');gdDirty=true;gdSend(c,'gdn',{t:'hqb',i:k,id,pt:hqPt(D)});gdRefresh(G);return}}
  if(op==='hwu'||op==='htb'||op==='htu'||op==='htx'||op==='hsh'||op==='hsd'){const H=hqOf(G);if(me.r<1)return no('เฉพาะหัวหน้า/รองหัวหน้าที่สั่งงานป้องกันเมืองได้');const ST=H.st;
    const pay=(C,what)=>{if(H.f<C.g)return no('คลังกิลด์ไม่พอ (ต้อง '+C.g.toLocaleString()+' ทอง)'),false;if((ST.wood|0)<C.w)return no('ไม้ในโกดังไม่พอ (ต้อง '+C.w+')'),false;H.f-=C.g;if(C.w)ST.wood-=C.w;hqLog(H,{k:'d2',n:name,a:C.g,wd:C.w,s:what,at:now});return true};
    if(op==='hwu'){const w=d.w==='gate'?'gate':'wall',k=w==='gate'?'gl':'wl',cur=H[k];if((d.lv|0)!==cur)return no('ระดับเปลี่ยนไปแล้ว ลองใหม่');if(cur>=10)return no('ระดับสูงสุดแล้ว');if(cur>=H.t*2)return no('ขยายบ้านก่อน (ขั้น '+H.t+' อัปได้ถึง Lv '+H.t*2+')');
      if(!pay(hwCost(w,cur+1),(w==='gate'?'ประตูเมือง':'กำแพงเมือง')+' Lv '+(cur+1)))return;H[k]=cur+1;gdDirty=true;gdCast(G,{t:'hdf',n:name,s:(w==='gate'?'🚪 ประตูเมือง':'🧱 กำแพงเมือง')+' Lv '+(cur+1)});gdRefresh(G);return}
    const i=d.s|0;
    if(op==='htb'){const k=String(d.k||'');if(!HTWK[k])return no('ไม่มีป้อมแบบนี้');if(i<0||i>=HTSL[H.t])return no('ช่องป้อมนี้ยังไม่เปิด');if(H.tw[i])return no('ช่องนี้มีป้อมแล้ว');
      if(!pay(htCost(k,1),'สร้างป้อม '+k))return;H.tw[i]={k,lv:1};gdDirty=true;gdCast(G,{t:'hdf',n:name,s:'สร้างป้อมช่อง '+(i+1)});gdRefresh(G);return}
    if(op==='htu'){const T=H.tw[i];if(!T||i>=HTSL[H.t])return no('ช่องนี้ยังไม่มีป้อม');if((d.lv|0)!==T.lv)return no('ระดับเปลี่ยนไปแล้ว ลองใหม่');if(T.lv>=5)return no('ป้อมระดับสูงสุดแล้ว');
      if(!pay(htCost(T.k,T.lv+1),'อัปป้อมช่อง '+(i+1)+' Lv '+(T.lv+1)))return;T.lv++;gdDirty=true;gdCast(G,{t:'hdf',n:name,s:'อัปป้อมช่อง '+(i+1)+' เป็น Lv '+T.lv});gdRefresh(G);return}
    if(op==='htx'){if(!H.tw[i])return no('ช่องนี้ว่างอยู่แล้ว');H.tw[i]=null;hqLog(H,{k:'d2',n:name,a:0,wd:0,s:'รื้อป้อมช่อง '+(i+1),at:now});gdDirty=true;gdRefresh(G);return}
    if(op==='hsh'){const k=String(d.k||''),S=HSOL[k];if(!S)return no('ไม่มีทหารแบบนี้');if(H.t<S.t)return no('ต้องบ้านกิลด์ขั้น '+S.t+' ขึ้นไป');if(hqSolN(H)>=HSCAP[H.t])return no('ค่ายทหารเต็มแล้ว ('+HSCAP[H.t]+' นาย)');
      if(!pay({g:Math.round(S.c*HQK),w:0},'จ้างทหาร '+k))return;H.sol[k]=(H.sol[k]|0)+1;gdDirty=true;gdRefresh(G);return}
    if(op==='hsd'){const k=String(d.k||'');if(!HSOL[k]||!(H.sol[k]>0))return no('ไม่มีทหารแบบนี้ให้ปลด');H.sol[k]--;hqLog(H,{k:'d2',n:name,a:0,wd:0,s:'ปลดทหาร '+k,at:now});gdDirty=true;gdRefresh(G);return}}
  if(op==='hrs'||op==='hrr'){const H=hqOf(G);if(me.r<1)return no('เฉพาะหัวหน้า/รองหัวหน้าที่สั่งได้');
    if(op==='hrr'){const c2=H.rp|0;if(!c2)return no('ไม่มีความเสียหายให้ซ่อม');if(H.f<c2)return no('คลังกิลด์ไม่พอค่าซ่อม ('+c2.toLocaleString()+')');H.f-=c2;H.rp=0;hqLog(H,{k:'d2',n:name,a:c2,wd:0,s:'ซ่อมกำแพง/ประตูหลังศึก',at:now});gdDirty=true;gdCast(G,{t:'hdf',n:name,s:'ซ่อมแนวป้องกันเรียบร้อย'});gdRefresh(G);return}
    if(H.t<2)return no('ต้องบ้านกิลด์ขั้น 2 ขึ้นไป');if(H.rd)return no('กำลังมีศึกอยู่');if(H.rdd===gbDay())return no('วันนี้เปิดศึกไปแล้ว (วันละ 1 ครั้ง)');if(H.rp>0)return no('ต้องซ่อมแนวป้องกันก่อน (ค่าซ่อม '+(H.rp|0).toLocaleString()+')');
    const ppl=hrIn(G);if(ppl.length<HRMIN)return no('ต้องมีสมาชิกอยู่ในบ้านกิลด์อย่างน้อย '+HRMIN+' คน (ตอนนี้ '+ppl.length+')');if(c.p.mp!==ghMp(G))return no('ต้องอยู่ในบ้านกิลด์');
    const lv=Math.round(ppl.reduce((a,x)=>a+(x.p.lv|0),0)/ppl.length),L=Math.max(10,Math.min(115,lv+H.t));
    H.rdd=gbDay();H.rd={id:crypto.randomBytes(5).toString('hex'),ph:'cd',at0:now,st:now+HRCD,lt:now,w:0,W:hrWaves(H.t),gate:hrGM(H),gm:hrGM(H),wall:hrWM(H),wm:hrWM(H),flag:hrFM(H),fm:hrFM(H),bx:null,by:name,L,np:ppl.length,sol0:Object.assign({},H.sol),t:H.t};gdDirty=true;
    gdCast(G,{t:'hrs',n:name,...hrView(H)});gdRefresh(G);return}
  if(op==='wkc'){const W=gdWk(G);if(!W.done)return no('ภารกิจกิลด์สัปดาห์นี้ยังไม่ครบ');if(W.cl[mid])return no('รับรางวัลสัปดาห์นี้ไปแล้ว');if((W.ct[mid]|0)<GDMIN)return no('ต้องช่วยภารกิจกิลด์สัปดาห์นี้ก่อน (แต้มช่วยอย่างน้อย '+GDMIN+')');
    W.cl[mid]=1;gdDirty=true;gdSend(c,'gdn',{t:'wkc',ok:1,lvl:G.lvl,k:W.k});gdSend(c,'gdr',{g:gdView(G,mid),inv:[]});return}
}
const SRV_V='v492';
function onMsg(c,raw){
  let m;try{m=JSON.parse(raw)}catch(e){return}
  if(!m||typeof m!=='object')return;
  const now=Date.now();if(now-c.last>1000){c.last=now;c.n=0}if(++c.n>400)return;c.rx=now;
  if(m.t==='presence'&&m.p&&typeof m.p==='object'){
    // Private camp has no shared coordinates. Retain the socket and UID for return.
    if(m.p.haven===true){c.p=null;return}
    const p=cleanPresence(m.p);if(!p.uid)return;
    if(c.uid!==p.uid){const o=byUid.get(p.uid);if(o&&o!==c&&!o.dead){if(now-(o.rx||0)<5000)return;kill(o)}if(c.uid&&byUid.get(c.uid)===c)byUid.delete(c.uid);c.uid=p.uid;byUid.set(p.uid,c)}
    if(!c.p||c.p.mp!==p.mp)c.mapSince=Date.now();if(!c.p){try{stSeen(p)}catch(e){}}c.p=p}
  else if(m.t==='emit'){try{onEmit(c,m)}catch(e){console.error('emit error',m.k,e.message)}}
}
function parse(c){
  for(;;){const b=c.buf;if(b.length<2)return;
    const op=b[0]&15,masked=b[1]&128,rsv=b[0]&0x40;let len=b[1]&127,off=2;
    if(len===126){if(b.length<4)return;len=b.readUInt16BE(2);off=4}
    else if(len===127){if(b.length<10)return;len=Number(b.readBigUInt64BE(2));off=10}
    if(len>MAXMSG||!masked)return kill(c);
    if(b.length<off+4+len)return;
    const mk=b.subarray(off,off+4),data=Buffer.from(b.subarray(off+4,off+4+len));
    for(let i=0;i<len;i++)data[i]^=mk[i&3];
    c.buf=b.subarray(off+4+len);
    if(op===8){try{c.sock.write(frame(8,Buffer.alloc(0)))}catch(e){}return kill(c)}
    if(op===9)c.sock.write(frame(10,data));
    else if(op===10)c.alive=true;
    else if(op===1){let txt;if(rsv){if(!c.z)return kill(c);try{txt=zlib.inflateRawSync(Buffer.concat([data,TAIL]),{maxOutputLength:MAXMSG,finishFlush:zlib.constants.Z_SYNC_FLUSH}).toString('utf8')}catch(e){return kill(c)}}else txt=data.toString('utf8');onMsg(c,txt)}
    if(c.dead)return}
}
/* v426 กันก๊อป: รับ WebSocket เฉพาะหน้าเว็บของเราเอง (Origin ต้องตรงกับโฮสต์นี้) · เพิ่มเว็บอื่นได้ทาง env ALLOW_ORIGINS=https://a.com,https://b.com
   ไม่มีหัว Origin เลย (ไม่ใช่เบราว์เซอร์) = ปล่อยผ่าน เพราะปลอมได้อยู่แล้ว · Origin 'null' (ไฟล์ file://) = ปฏิเสธ */
const ALLOW_ORIGINS=String(process.env.ALLOW_ORIGINS||'').split(',').map(x=>x.trim().toLowerCase().replace(/\/+$/,'')).filter(Boolean);
function originOk(req){const o=req.headers.origin;if(o===undefined)return true;const ol=String(o).trim().toLowerCase();
  let h='';try{h=new URL(ol).host}catch(e){return false}if(!h)return false;
  if(h===String(req.headers.host||'').toLowerCase()||h===String(req.headers['x-forwarded-host']||'').split(',')[0].trim().toLowerCase())return true;
  return ALLOW_ORIGINS.includes(ol)||ALLOW_ORIGINS.includes(h)}
server.on('upgrade',(req,sock)=>{
  const key=req.headers['sec-websocket-key'];
  if(req.url==='/ws'&&key&&!originOk(req)){try{stDay().badOrigin=(stDay().badOrigin|0)+1}catch(e){}sock.end('HTTP/1.1 403 Forbidden\r\nConnection: close\r\n\r\n');return}
  if(req.url==='/ws'&&key&&clients.size>=MAX){try{stDay().full=(stDay().full|0)+1}catch(e){}}
  if(req.url!=='/ws'||!key||clients.size>=MAX){sock.end('HTTP/1.1 503 Service Unavailable\r\n\r\n');return}
  const acc=crypto.createHash('sha1').update(key+'258EAFA5-E914-47DA-95CA-C5AB0DC85B11').digest('base64');
  const z=/permessage-deflate/i.test(String(req.headers['sec-websocket-extensions']||''));
  sock.write('HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: '+acc+(z?'\r\nSec-WebSocket-Extensions: permessage-deflate; server_no_context_takeover; client_no_context_takeover':'')+'\r\n\r\n');
  sock.setNoDelay(true);
  const c={sock,z,id:nextId++,uid:null,p:null,known:new Map(),last:0,n:0,buf:Buffer.alloc(0),alive:true,dead:false,since:Date.now()};clients.add(c);
  sock.on('data',d=>{c.buf=Buffer.concat([c.buf,d]);parse(c)});
  sock.on('close',()=>kill(c));sock.on('error',()=>kill(c));
});
setInterval(()=>{for(const c of [...clients]){if(!c.alive){kill(c);continue}c.alive=false;try{c.sock.write(frame(9,Buffer.alloc(0)))}catch(e){}}},25000);
/* ===== หน้าผู้ดูแล /admin: สถิติผู้เล่น · ประวัติคนออนไลน์ · ตลาด · บอส · สุขภาพเซิร์ฟเวอร์ · ประกาศถึงทุกคน =====
   ตั้งรหัสด้วย Environment Variable ADMIN_KEY · เพิ่มรหัสผู้ดูแลคนอื่นได้ที่ ADMIN_KEY2, ADMIN_KEY3 (ไม่ตั้งเลย = ปิดหน้านี้) */
const ADMIN_KEYS=['ADMIN_KEY','ADMIN_KEY2','ADMIN_KEY3'].map(k=>String(process.env[k]||'').trim()).filter(Boolean),ADMIN_KEY=ADMIN_KEYS[0]||'',STF=path.join(DATA_DIR,'stats.json'),TZ=7*3600e3;
let ST={s:[],days:{},peak:{n:0,at:0}},stWin=0,stDirty=false;
try{const j=readData(STF);if(j&&typeof j==='object'){ST.s=Array.isArray(j.s)?j.s:[];ST.days=j.days&&typeof j.days==='object'?j.days:{};ST.peak=j.peak||ST.peak}}catch(e){}
const dayKey=t=>new Date(t+TZ).toISOString().slice(0,10);
function stDay(){const k=dayKey(Date.now());return ST.days[k]||(ST.days[k]={peak:0,u:[],min:0,sess:0,full:0,hs:Array(24).fill(0),hn:Array(24).fill(0)})}
const onlineNow=()=>{let n=0;for(const c of clients)if(c.p)n++;return n};
function stSeen(p){const d=stDay();d.sess++;const h=crypto.createHash('sha1').update(String(p.n)+'|'+String(p.cls)).digest('base64').slice(0,10);if(!d.u.includes(h))d.u.push(h);stDirty=true}
setInterval(()=>{const now=Date.now(),n=onlineNow(),d=stDay();if(n>stWin)stWin=n;if(n>d.peak)d.peak=n;if(n>ST.peak.n)ST.peak={n,at:now}},5000);
setInterval(()=>{const now=Date.now(),n=onlineNow(),d=stDay(),h=new Date(now+TZ).getUTCHours();d.min+=n;d.hs[h]+=n;d.hn[h]++;stDirty=true},60000);
setInterval(()=>{const now=Date.now();ST.s.push([now,Math.max(stWin,onlineNow())]);stWin=0;const cut=now-7*864e5;while(ST.s.length&&ST.s[0][0]<cut)ST.s.shift();
  const keep=new Set(Object.keys(ST.days).sort().slice(-30));for(const k in ST.days)if(!keep.has(k))delete ST.days[k];stDirty=true},300000);
setInterval(()=>{if(!stDirty)return;stDirty=false;wj(STF,ST)},60000);
let cpuPrev=process.cpuUsage(),cpuAt=Date.now(),cpuPct=0,bwPrev=0,bwRate=0,msgPrev=0,msgRate=0;
setInterval(()=>{const u=process.cpuUsage(cpuPrev),now=Date.now();cpuPct=(u.user+u.system)/1000/(now-cpuAt)*100;cpuPrev=process.cpuUsage();cpuAt=now;bwRate=(bytesOut-bwPrev)/10;bwPrev=bytesOut;msgRate=(msgsOut-msgPrev)/10;msgPrev=msgsOut},10000);

/* ===== บัญชีเซฟตัวละครบนเซิร์ฟเวอร์: ชื่อบัญชี + PIN · ไฟล์ accounts.json + saves/<ชื่อ>.json (+ .bak รุ่นก่อนหน้า) ===== */
const ACF=path.join(DATA_DIR,'accounts.json'),SVD=path.join(DATA_DIR,'saves'),SVMAX=1200*1024;
let ACCS=Object.assign(Object.create(null),storage.readIndex(ACF)),accDirty=false;
function persistAccounts(){
  try{storage.write(ACF,ACCS);accDirty=false;return true}
  catch(e){accDirty=true;console.error('account storage',e.code);return false}
}
setInterval(()=>{if(accDirty)persistAccounts()},4000);
const ACFAIL=new Map(),ACREG=new Map(),ACLAST=new Map(),ACNF=new Map();let ACHASH={t:0,n:0},ACREGG={t:0,n:0};
function accHashSlot(){const now=Date.now();if(now-ACHASH.t>1000)ACHASH={t:now,n:0};return++ACHASH.n<=8}
const accName=a=>typeof a==='string'&&/^[a-z0-9][a-z0-9_]{2,19}$/.test(a)?a:null;
const accPinOk=p=>typeof p==='string'&&p.length>=4&&p.length<=32;
const accHash=(pin,salt)=>crypto.scryptSync(String(pin),salt,32).toString('hex');
const tkHash=t=>crypto.createHash('sha256').update(String(t)).digest('hex');
function accNewToken(A){const t=crypto.randomBytes(24).toString('hex');A.tk=(A.tk||[]).concat(tkHash(t)).slice(-6);return t}
function accAuth(a,t){const A=ACCS[a];if(!A||A.lock||typeof t!=='string'||t.length!==48)return null;const h=tkHash(t);return(A.tk||[]).includes(h)?A:null}
const svPath=a=>path.join(SVD,a+'.json');
function svRead(a){
  try{
    const sv=storage.readSave(svPath(a));
    if(!sv&&ACCS[a]?.sz)return {damaged:true};
    return sv
  }catch(e){console.error('save read',e.message);return {damaged:true}}
}
function svSum(d){let n=0,l=0;try{for(const k in d.chars){n++;l=Math.max(l,d.chars[k].lv|0)}}catch(e){}return{n,l}}
function accRoute(req,res){const H={'Content-Type':'application/json','Cache-Control':'no-store'};const J=(c,o)=>{
    if(c===200&&o.ok&&(o.t||act==='setpin'||act==='glink')&&!persistAccounts()){c=503;o={err:'disk'}}
    return replyStored(res,c,H,o)};
  const act=req.url.slice(9).split('?')[0],ip=String(req.headers['x-forwarded-for']||req.socket.remoteAddress||'').split(',')[0].trim(),now=Date.now();
  if(act==='clock')return J(200,{now});
  if(act==='gcfg')return J(200,{cid:GCID});
  if(req.method!=='POST')return J(405,{err:'post'});
  req.setEncoding('utf8');
  let body='',big=false;req.on('data',d=>{body+=d;if(body.length>SVMAX+4096){big=true;req.destroy()}});
  req.on('end',()=>{if(big)return;let q={};try{q=JSON.parse(body)||{}}catch(e){return J(400,{err:'json'})}
    if(act==='google'||act==='glink')return gRoute(act,q,ip,now,J).catch(e=>{console.error('google',e.message);J(500,{err:'g'})});
    const a=accName(String(q.a||'').toLowerCase().trim());if(!a)return J(400,{err:'name'});
    if(act==='register'||act==='login'){
      const fk=ip+'|'+a,f=ACFAIL.get(ip),f2=ACFAIL.get(fk);
      if((f&&f.n>=20&&now-f.t<15*60e3)||(f2&&f2.n>=6&&now-f2.t<15*60e3))return J(429,{err:'locked',wait:Math.ceil((15*60e3-(now-Math.max(f?f.t:0,f2?f2.t:0)))/1000)});
      {const nf=ACNF.get(a);if(nf&&nf.n>=10&&now-nf.t<15*60e3)return J(429,{err:'locked',wait:Math.ceil((15*60e3-(now-nf.t))/1000)})}
      if(!accPinOk(q.pin))return J(400,{err:'pin'});
      if(!accHashSlot())return J(429,{err:'busy',wait:2});
      if(act==='register'){if(ACCS[a])return J(409,{err:'taken'});if(svRead(a))return J(503,{err:'disk'});
        const r=ACREG.get(ip);if(r&&r.n>=8&&now-r.t<3600e3)return J(429,{err:'many'});ACREG.set(ip,{n:(r&&now-r.t<3600e3?r.n:0)+1,t:r&&now-r.t<3600e3?r.t:now});if(ACREG.size>2000)ACREG.clear();
        if(now-ACREGG.t>3600e3)ACREGG={t:now,n:0};if(++ACREGG.n>150)return J(429,{err:'many'});
        const salt=crypto.randomBytes(12).toString('hex');const A=ACCS[a]={s:salt,h:accHash(q.pin,salt),c:now,l:now,tk:[]};const t=accNewToken(A);accDirty=true;console.log('สร้างบัญชี: '+a);return J(200,{ok:1,a,t,rev:0})}
      const A=ACCS[a];let ok=false;if(A){const h=accHash(q.pin,A.s);ok=h.length===A.h.length&&crypto.timingSafeEqual(Buffer.from(h),Buffer.from(A.h))}
      if(!ok){for(const k of[ip,fk]){const g=ACFAIL.get(k);const v=g&&now-g.t<15*60e3?g:{n:0,t:now};v.n++;v.t=now;ACFAIL.set(k,v)}if(ACFAIL.size>5000)ACFAIL.clear();if(A){const g=ACNF.get(a);const v=g&&now-g.t<15*60e3?g:{n:0,t:now};v.n++;v.t=now;ACNF.set(a,v);if(ACNF.size>5000)ACNF.clear()}return J(401,{err:A?'pin':'none'})}
      ACFAIL.delete(fk);ACNF.delete(a);if(A.lock)return J(403,{err:'lock'});A.l=now;const t=accNewToken(A);accDirty=true;const sv=svRead(a);if(sv?.damaged)return J(503,{err:"disk"});return J(200,{ok:1,a,t,rev:sv?sv.rev|0:0,g:A.g?1:0})}
    const A=accAuth(a,q.t);if(!A)return J(401,{err:'auth'});
    if(act==='campRanks'){
      const start=Commander.monday(Date.now()),rows=[];
      for(const key of Object.keys(ACCS)){
        const v=ACCS[key]?.campBest;
        if(v?.start===start&&!ACCS[key].lock)rows.push({name:v.name,score:v.score,mine:key===a})
      }
      rows.sort((x,y)=>y.score-x.score);
      let rank=0;
      rows.forEach((r,i)=>{if(!i||rows[i-1].score!==r.score)rank=i+1;r.rank=rank});
      return J(200,{ok:1,start,top:rows.slice(0,20),mine:rows.find(r=>r.mine)||null})
    }
    if(act==='claim'){const sv=svRead(a);if(sv?.damaged)return J(503,{err:'disk'});const sid=crypto.randomBytes(9).toString('hex');A.ss=sid;A.l=now;accDirty=true;return J(200,{ok:1,sid,rev:sv?sv.rev|0:0,data:sv?sv.data:null,at:sv?sv.at:0})}
    if(act==='load'){const sv=svRead(a);if(sv?.damaged)return J(503,{err:"disk"});A.l=now;accDirty=true;return J(200,{ok:1,rev:sv?sv.rev|0:0,data:sv?sv.data:null,at:sv?sv.at:0,g:A.g?1:0,np:A.np?1:0})}
    if(act==='save'){const d=q.data;if(!d||typeof d!=='object'||!d.chars||typeof d.chars!=='object')return J(400,{err:'data'});
      {const qs=typeof q.sid==='string'?q.sid.slice(0,40):'';if(qs){if(A.ss&&A.ss!==qs)return J(409,{err:'sess'});if(!A.ss){A.ss=qs;accDirty=true}}}
      const lt=ACLAST.get(a)||0;if(savingAccounts.has(a)||now-lt<(q.order?300:1500))return J(429,{err:'fast'});
      const sv=svRead(a);
      if(sv?.damaged)return J(503,{err:'disk'});
      const cur=sv?sv.rev|0:0;if((q.r|0)!==cur)return J(409,{err:'rev',rev:cur,data:sv?sv.data:null});
      const reason=invalidSave(d.chars,sv,A,now);
      if(reason)return J(422,{err:'invalidSave',reason});
      ACLAST.set(a,now);if(ACLAST.size>5000)ACLAST.clear();
      // Account rosters can only change via a validated order in the same save as its gold debit.
      const old=sv?.data?.chars||{};
      for(const [slot,c] of Object.entries(d.chars)){
        if(!c||typeof c!=='object')continue;
        const prev=old[slot];
        if(prev?.hq&&prev.cls===c.cls)c.hq=prev.hq;
        else delete c.hq
      }
      let result;
      if(q.order){
        const slot=q.order.slot;
        if(typeof slot!=='string'||!/^[a-z0-9]{1,12}$/.test(slot)||!Object.hasOwn(d.chars,slot))return J(400,{err:'slot'});
        const c=d.chars[slot];
        if(!c||typeof c!=='object'||Array.isArray(c)||!Number.isSafeInteger(c.gold)||c.gold<0)return J(400,{err:'data'});
        const max=A.exp?.[slot]?.g;
        result=Commander.apply(c.hq,q.order,Number.isFinite(max)?Math.min(max,c.gold):c.gold,now,()=>crypto.randomInt(1000000)/1000000);
        if(result.err)return J(422,{err:result.err,state:Commander.clean(c.hq),now});
        c.hq=result.state;
        c.gold-=result.cost;
        if(result.bounty)c.gold=Math.min(999999999,c.gold+result.bounty.gold);
        if(result.loot)Commander.credit(c,result.loot)
      }
      const o={rev:cur+1,at:now,data:d},js=JSON.stringify(o);if(js.length>SVMAX)return J(413,{err:'size'});
      const f=svPath(a);try{if(!cloud&&sv&&(!fs.existsSync(f+'.bak')||now-fs.statSync(f+'.bak').mtimeMs>30*60e3))fs.copyFileSync(f,f+'.bak')}catch(e){}
      savingAccounts.add(a);
      storage.save(f,js).then(()=>{
        try{accInspect(a,A,sv,d,now)}catch(e){console.error('inspect',e.message)}
        A.l=now;A.sz=js.length;const s=svSum(d);A.n=s.n;A.lv=s.l;
        if(result?.challenge){
          const {start,score}=result.challenge;
          if(!A.campBest||A.campBest.start!==start||A.campBest.score<score)
            A.campBest={start,score,name:String(d.chars[q.order.slot].nm||'ผู้บัญชาการ').slice(0,24)}
        }
        accDirty=true;return J(200,{ok:1,rev:o.rev,result,now})
      }).catch(e=>{console.error('save failed',e.code);J(503,{err:'disk'})})
        .finally(()=>savingAccounts.delete(a));return}
    if(act==='setpin'){if(!A.np)return J(403,{err:'haspin'});if(!accPinOk(q.pin))return J(400,{err:'pin'});if(!accHashSlot())return J(429,{err:'busy',wait:2});A.s=crypto.randomBytes(12).toString('hex');A.h=accHash(q.pin,A.s);delete A.np;accDirty=true;return J(200,{ok:1})}
    if(act==='delete'){if(String(q.confirm||'').toLowerCase().trim()!==a)return J(400,{err:'confirm'});if(!gRate(ip))return J(429,{err:'busy',wait:60});
      const done=()=>{if(!ACCS[a])return J(404,{err:'gone'});J(200,accWipe(a,'เจ้าของบัญชี'))};
      if(q.cred&&A.g)return gVerify(q.cred).then(s=>{if(s!==A.g)return J(401,{err:'gtoken'});done()}).catch(e=>J(500,{err:'g'}));
      if(A.np)return J(400,{err:'needg'});if(!accPinOk(q.pin))return J(400,{err:'pin'});if(!accHashSlot())return J(429,{err:'busy',wait:2});
      const h=Buffer.from(accHash(q.pin,A.s)),H2=Buffer.from(String(A.h||''));if(h.length!==H2.length||!crypto.timingSafeEqual(h,H2))return J(401,{err:'badpin'});return done()}
    if(act==='logout'){const h=tkHash(q.t);A.tk=(A.tk||[]).filter(x=>x!==h);accDirty=true;return J(200,{ok:1})}
    J(404,{err:'act'})})}

/* ===== v656 ล็อกอินด้วย Google (Gmail) · ตรวจ ID token (JWT RS256) ด้วยกุญแจสาธารณะของ Google ในเซิร์ฟเวอร์เอง
   เก็บแค่รหัสผู้ใช้ Google (sub) ไว้ผูกบัญชี · ไม่เก็บอีเมล/ชื่อ/รูป · เปิดใช้เมื่อตั้ง env GOOGLE_CLIENT_ID ===== */
const GCID=String(process.env.GOOGLE_CLIENT_ID||'').trim();
const GSUB=new Map();for(const a in ACCS){const s=ACCS[a]&&ACCS[a].g;if(s)GSUB.set(s,a)}
let GKEYS={},GKT=0,GKF=null;const GRL=new Map();
async function gKeys(force){const now=Date.now();if(!force&&now-GKT<6*3600e3&&Object.keys(GKEYS).length)return GKEYS;if(force&&now-GKT<60e3)return GKEYS;
  if(GKF)return GKF;GKF=(async()=>{try{const jf=process.env.GOOGLE_JWKS_FILE;/* ใช้เฉพาะชุดทดสอบ (กุญแจปลอม) */const j=jf?JSON.parse(fs.readFileSync(jf,'utf8')):await (await fetch('https://www.googleapis.com/oauth2/v3/certs')).json();const o={};for(const k of j.keys||[]){try{o[k.kid]=crypto.createPublicKey({key:k,format:'jwk'})}catch(e){}}if(Object.keys(o).length){GKEYS=o;GKT=Date.now()}}catch(e){console.error('google certs',e.message)}GKF=null;return GKEYS})();return GKF}
const b64u=s=>Buffer.from(String(s).replace(/-/g,'+').replace(/_/g,'/'),'base64');
async function gVerify(cred){if(!GCID||typeof cred!=='string'||cred.length>4096)return null;const p=cred.split('.');if(p.length!==3)return null;
  let h,c;try{h=JSON.parse(b64u(p[0]).toString('utf8'));c=JSON.parse(b64u(p[1]).toString('utf8'))}catch(e){return null}
  if(h.alg!=='RS256'||typeof h.kid!=='string')return null;let K=(await gKeys())[h.kid];if(!K)K=(await gKeys(true))[h.kid];if(!K)return null;
  let ok=false;try{ok=crypto.verify('RSA-SHA256',Buffer.from(p[0]+'.'+p[1]),K,b64u(p[2]))}catch(e){}if(!ok)return null;
  const now=Date.now()/1000;if(c.aud!==GCID||(c.iss!=='accounts.google.com'&&c.iss!=='https://accounts.google.com')||!(c.exp>now-30)||(c.iat&&c.iat>now+300)||typeof c.sub!=='string'||!/^[0-9]{5,40}$/.test(c.sub))return null;
  return c.sub}
function gRate(ip){const now=Date.now(),g=GRL.get(ip);const v=g&&now-g.t<60e3?g:{n:0,t:now};v.n++;GRL.set(ip,v);if(GRL.size>5000)GRL.clear();return v.n<=20}
async function gRoute(act,q,ip,now,J){
  if(!GCID)return J(503,{err:'off'});if(!gRate(ip))return J(429,{err:'busy',wait:60});
  const sub=await gVerify(q.cred);if(!sub)return J(401,{err:'gtoken'});
  if(act==='glink'){const a=accName(String(q.a||'').toLowerCase().trim()),A=a&&accAuth(a,q.t);if(!A)return J(401,{err:'auth'});
    const o=GSUB.get(sub);if(o&&o!==a)return J(409,{err:'glinked'});if(A.g&&A.g!==sub)GSUB.delete(A.g);A.g=sub;GSUB.set(sub,a);accDirty=true;console.log('ผูก Google: '+a);return J(200,{ok:1,g:1})}
  /* google: มีบัญชีผูกแล้ว → ล็อกอิน · ยังไม่มี + ส่งชื่อมา → สร้างบัญชีใหม่ผูก Google (ไม่มี PIN) · ไม่ส่งชื่อ → บอกให้ตั้งชื่อ */
  const ex=GSUB.get(sub);
  if(ex&&ACCS[ex]){const A=ACCS[ex];if(A.lock)return J(403,{err:'lock'});A.l=now;const t=accNewToken(A);accDirty=true;const sv=svRead(ex);if(sv?.damaged)return J(503,{err:"disk"});return J(200,{ok:1,a:ex,t,rev:sv?sv.rev|0:0,g:1,np:A.np?1:0})}
  if(ex)GSUB.delete(sub);
  if(!q.a)return J(200,{ok:0,err:'new'});
  const a=accName(String(q.a).toLowerCase().trim());if(!a)return J(400,{err:'name'});if(ACCS[a])return J(409,{err:'taken'});if(svRead(a))return J(503,{err:'disk'});
  const r=ACREG.get(ip);if(r&&r.n>=8&&now-r.t<3600e3)return J(429,{err:'many'});ACREG.set(ip,{n:(r&&now-r.t<3600e3?r.n:0)+1,t:r&&now-r.t<3600e3?r.t:now});if(ACREG.size>2000)ACREG.clear();
  if(now-ACREGG.t>3600e3)ACREGG={t:now,n:0};if(++ACREGG.n>150)return J(429,{err:'many'});
  /* ไม่มี PIN: ใส่แฮชสุ่มที่ไม่มีใครรู้ (ล็อกอินด้วย PIN ไม่ได้จนกว่าผู้ดูแลตั้ง PIN ให้) */
  const salt=crypto.randomBytes(12).toString('hex');const A=ACCS[a]={s:salt,h:crypto.randomBytes(32).toString('hex'),c:now,l:now,tk:[],g:sub,np:1};GSUB.set(sub,a);
  const t=accNewToken(A);accDirty=true;console.log('สร้างบัญชี (Google): '+a);return J(200,{ok:1,a,t,rev:0,g:1,np:1})}
/* ===== ตรวจเซฟหาความผิดปกติ (ติดธงให้ผู้ดูแลตรวจ · บัญชีที่มีธงค้างซื้อของในตลาดไม่ได้) ===== */
const FL_GOLD0=1e6,FL_GOLDM=2e5,FL_NEWG=3e8,FL_WIN=30*60e3;
function accFlag(a,A,f){A.fl=A.fl||[];f.at=Date.now();A.fl.unshift(f);if(A.fl.length>30)A.fl.length=30;A.fo=(A.fo|0)+1;accDirty=true;console.log('⚑ ธงบัญชี '+a+': '+f.k+' '+(f.n||f.s)+' '+f.v)}
function accInspect(a,A,sv,d,now){const old=sv&&sv.data&&sv.data.chars||{},mins=sv?Math.max(1,Math.min(180,(now-(sv.at||now))/60000)):1,EX=A.exp||{},CR=A.cr||{};
  for(const k in d.chars){const c=d.chars[k];if(!c||typeof c!=='object')continue;const o=old[k],g=Math.max(0,+c.gold||0),L=c.lv|0,cr=+CR[k]||0,nm=String(c.nm||'').slice(0,12);
    if(o&&o.cls===c.cls){A.gb=A.gb||{};let b=A.gb[k];if(!b||b.c!==c.cls||now-b.at>FL_WIN*4){b=A.gb[k]={g:Math.max(0,+o.gold||0),at:sv.at||now,cr:0,c:c.cls}}b.cr+=cr;
      const bm=Math.max(1,(now-b.at)/60000),gain=g-b.g-b.cr;if(gain>FL_GOLD0+FL_GOLDM*bm){accFlag(a,A,{k:'gold',s:k,n:nm,c:c.cls,v:Math.round(gain),m:Math.round(bm)});b.g=g;b.at=now;b.cr=0}
      else if(now-b.at>FL_WIN){b.g=Math.min(g,b.g+b.cr+FL_GOLDM*bm);b.at=now;b.cr=0}accDirty=true;
      const lg=L-(o.lv|0);if(L>=40&&!c.rb&&lg>=Math.max(8,mins*1.5))accFlag(a,A,{k:'lv',s:k,n:nm,c:c.cls,v:lg,m:Math.round(mins),L})}
    else if(g>=FL_NEWG)accFlag(a,A,{k:'new',s:k,n:nm,c:c.cls,v:Math.round(g),L});
    const ex=EX[k];if(ex){const em=Math.max(1,(now-ex.at)/60000);if(g-cr>ex.g+FL_GOLD0+FL_GOLDM*em)accFlag(a,A,{k:'buy',s:k,n:nm,c:c.cls,v:Math.round(g-ex.g),m:Math.round(em)})}}
  if(A.exp||A.cr){delete A.exp;delete A.cr;accDirty=true}}
/* ===== ตลาดต้องล็อกอินบัญชี: รหัสผู้ขายของตัวละคร (mid) ผูกกับบัญชี · ตรวจทองจากเซฟบนเซิร์ฟเวอร์ก่อนซื้อ ===== */
function mkGate(c,d,k){if(!d||typeof d!=='object'||!d.acc||typeof d.acc!=='object')return'acc';const a=accName(String(d.acc.a||'')),A=a&&accAuth(a,d.acc.t);if(!A)return'acc';
  const mid=typeof d.mid==='string'&&/^[a-z0-9]{8,16}$/.test(d.mid)?d.mid:'';if(!mid)return'acc';MK.own=MK.own||{};
  if(MK.own[mid]&&MK.own[mid]!==a)return'own';if(!MK.own[mid]){MK.own[mid]=a;mkDirty=true}
  c.accA=a;if((k==='mkl'||k==='mkb')&&A.mkban)return'ban';if(k==='mkb'&&(A.fo|0)>0)return'flag';return''}
function svChar(a,mid){const sv=svRead(a);if(!sv||!sv.data||!sv.data.chars)return null;for(const k in sv.data.chars){const ch=sv.data.chars[k];if(ch&&ch.mkid===mid)return{k,ch}}return null}
/* ===== v657 ลบบัญชี (เจ้าของลบเอง / ผู้ดูแลลบ): เซฟ + สำรอง · ของในตลาด/ยอดขายค้าง · กล่องจดหมาย · ชื่อที่จอง · แถวอันดับ · การผูก Google ===== */
function accWipe(a,why){if(savingAccounts.has(a))return{err:'busy'};const A=ACCS[a];if(!A)return{err:'ไม่พบบัญชี'};const sv=svRead(a),mids=new Set(),ids=new Set();let n=0;
  try{for(const k in sv.data.chars){const ch=sv.data.chars[k];if(!ch)continue;n++;if(typeof ch.mkid==='string'&&ch.mkid)mids.add(ch.mkid);if(ch.nm)ids.add(lbId({n:ch.nm,c:ch.cls}))}}catch(e){}
  try{for(const m in (MK.own||{}))if(MK.own[m]===a)mids.add(m)}catch(e){}
  let mk=0;try{const us=new Set([...mids].map(m=>'m:'+m)),b=MK.L.length;MK.L=MK.L.filter(x=>!us.has(x.u));mk=b-MK.L.length;us.forEach(u=>{delete MK.sales[u];delete MK.ret[u]});if(MK.own)mids.forEach(m=>delete MK.own[m]);mkDirty=true}catch(e){}
  try{mids.forEach(m=>{delete ML.b[m];if(ML.tk)delete ML.tk[m]});mlDirty=true}catch(e){}
  try{for(const k in NM)if(mids.has(NM[k].mid))delete NM[k];nmDirty=true}catch(e){}
  try{if(ids.size){for(const k in LB)LB[k]=LB[k].filter(r=>!ids.has(lbId(r)));lbDirty=true}}catch(e){}
  try{storage.remove(svPath(a))}catch(e){return{err:'disk'}}
  try{if(A.g)GSUB.delete(A.g)}catch(e){}delete ACCS[a];ACLAST.delete(a);if(!persistAccounts())return{err:'disk'};console.log('🗑️ ลบบัญชี ('+why+'): '+a+' · ตัวละคร '+n+' · ของในตลาด '+mk);return{ok:1,n,mk}}
function accAdmin(act,q){const a=accName(String(q.a||'').toLowerCase().trim());if(!a||!ACCS[a])return{err:'ไม่พบบัญชี'};const A=ACCS[a];
  if(act==='accpin'){if(!accPinOk(String(q.pin||'')))return{err:'PIN ต้อง 4-32 ตัว'};A.s=crypto.randomBytes(12).toString('hex');A.h=accHash(String(q.pin),A.s);delete A.np;A.tk=[];accDirty=true;console.log('รีเซ็ต PIN: '+a);return{ok:1}}
  if(act==='accbak'){if(savingAccounts.has(a))return{err:'busy'};const f=svPath(a);try{const b=readData(f+'.bak');const sv=svRead(a);b.rev=(sv?sv.rev|0:0)+1;b.at=Date.now();if(!storage.validSave(b))return{err:'disk'};storage.write(f,b);const s=svSum(b.data);A.n=s.n;A.lv=s.l;accDirty=true;return{ok:1,n:s.n}}catch(e){return{err:'ไม่มีไฟล์สำรอง'}}}
  if(act==='accmod'){const op=String(q.op||'');
    if(op==='clear'){A.fo=0;(A.fl||[]).forEach(f=>f.ok=1)}
    else if(op==='mkban')A.mkban=1;else if(op==='mkunban')delete A.mkban;
    else if(op==='lock'){A.lock=1;A.tk=[]}else if(op==='unlock')delete A.lock;
    else if(op==='lban'){const sv=svRead(a);let n=0;if(sv&&sv.data&&sv.data.chars)for(const k in sv.data.chars){const ch=sv.data.chars[k];if(ch&&ch.nm){lbAdmin('lbban',{n:ch.nm,c:ch.cls,on:1});n++}}A.lban=1;accDirty=true;console.log('แบนอันดับจากบัญชี',a,n);return{ok:1,n}}
    else if(op==='gunlink'){if(!A.g)return{err:'บัญชีนี้ไม่ได้ผูก Google'};if(A.np)return{err:'บัญชีนี้ไม่มี PIN · ตั้ง PIN ใหม่ให้ก่อน ไม่งั้นจะเข้าบัญชีไม่ได้'};try{GSUB.delete(A.g)}catch(e){}delete A.g}
    else if(op==='del'){if(String(q.confirm||'')!==a)return{err:'พิมพ์ชื่อบัญชียืนยันไม่ตรง'};return accWipe(a,'ผู้ดูแล')}
    else return{err:'op'};accDirty=true;console.log('จัดการบัญชี',a,op);return{ok:1}}
  return{err:'act'}}
function accTable(){const L=Object.keys(ACCS).map(a=>{const A=ACCS[a];return{a,c:A.c,l:A.l,n:A.n|0,lv:A.lv|0,sz:A.sz|0,fo:A.fo|0,fl:(A.fl||[]).slice(0,8),mb:A.mkban?1:0,lk:A.lock?1:0,lb:A.lban?1:0,g:A.g?1:0,np:A.np?1:0}}).sort((x,y)=>(y.fo>0)-(x.fo>0)||y.l-x.l);return{n:L.length,fo:L.filter(r=>r.fo>0).length,g:L.filter(r=>r.g).length,np:L.filter(r=>r.np).length,rows:L.slice(0,400)}}
const AFAIL=new Map();let AFALL={t:0,n:0};
function adminWho(req){const k=String(req.headers['x-admin-key']||''),a=crypto.createHash('sha256').update(k).digest();let who=0;ADMIN_KEYS.forEach((K,i)=>{const b=crypto.createHash('sha256').update(K).digest();if(crypto.timingSafeEqual(a,b))who=i+1});return who}
function adminOk(req){return ADMIN_KEYS.length>0&&adminWho(req)>0}
function adminData(){const now=Date.now(),pl=[];
  for(const c of clients){if(!c.p)continue;const p=c.p;pl.push({n:p.n,c:p.cls,l:p.lv,mp:p.mp,on:Math.round((now-c.since)/1000),inMap:Math.round((now-(c.mapSince||c.since))/1000),aw:p.aw?1:0,dead:p.hp<=0?1:0,host:hostByMap[p.mp]===c?1:0})}
  const days=Object.keys(ST.days).sort().slice(-30).map(k=>{const d=ST.days[k];return{d:k,peak:d.peak|0,u:(d.u||[]).length,min:d.min|0,sess:d.sess|0,full:d.full|0}});
  const today=stDay(),hours=today.hs.map((v,i)=>today.hn[i]?Math.round(v/today.hn[i]*10)/10:null);
  const mk={n:MK.L.length,val:MK.L.reduce((a,x)=>a+(x.p|0),0),sellers:new Set(MK.L.map(x=>x.u)).size,pend:Object.values(MK.sales||{}).reduce((a,v)=>a+Math.floor(v||0),0),ret:Object.values(MK.ret||{}).reduce((a,v)=>a+(Array.isArray(v)?v.length:0),0),
    recent:MK.L.slice(-12).reverse().map(x=>({n:x.n,k:x.k,d:x.k==='st'?x.d:x.k==='cd'?x.d:(x.d&&x.d.n)||'',p:x.p,at:x.at}))};
  const lb={};for(const k in LB){const hi=lbHi(k),A=LB[k];lb[k]={n:A.length,top:A[0]?{n:A[0].n,t:A[0].t}:null,hi,cap:+LBC.caps[k]||0,
    rows:A.map((r,i)=>{const nx=A[i+1];let fl=0;if(nx&&i<5){if(hi?r.t>nx.t*4&&r.t-nx.t>1000:r.t<nx.t*.4)fl=1}return{n:r.n,c:r.c,l:r.l,t:r.t,p:r.p,at:r.at,fl}})}}
  const lbc={ban:Object.values(LBC.ban),rej:LBC.rej.slice(0,20)};
  let disk=null;try{if(!cloud&&fs.statfsSync){const f=fs.statfsSync(DATA_DIR);disk={free:f.bavail*f.bsize,total:f.blocks*f.bsize}}}catch(e){}
  const mem=process.memoryUsage();
  return{storage:{backend:cloud?'supabase':'disk',sameDisk:storage.sameDisk,separateDataDevice:storage.mounted},now,online:pl.length,conn:clients.size,max:MAX,players:pl,byMap:countByMap,peak:ST.peak,today:{peak:today.peak,u:today.u.length,min:today.min,sess:today.sess,full:today.full|0},hours,days,samples:ST.s,
    mk,ml:{box:Object.keys(ML.b).length,n:Object.values(ML.b).reduce((a,v)=>a+v.length,0),att:Object.values(ML.b).reduce((a,v)=>a+v.filter(x=>x.a||x.g>0).length,0)},mvp:mvTable(),lb,lbc,acc:accTable(),chat:{n:CHL.length,today:CHL.filter(x=>dayKey(x.at)===dayKey(now)).length},srv:{up:Math.round(process.uptime()),rss:mem.rss,heap:mem.heapUsed,cpu:Math.round(cpuPct*10)/10,bw:Math.round(bwRate),msg:Math.round(msgRate),node:process.version,names:Object.keys(NM).length,dataDir:DATA_DIR,persist:!!cloud||!!process.env.DATA_DIR,disk}}}
function adminRoute(req,res){const H={'Cache-Control':'no-store','X-Robots-Tag':'noindex','X-Frame-Options':'DENY','Referrer-Policy':'no-referrer'};
  if(req.url==='/admin'||req.url==='/admin/'){return fs.readFile(path.join(__dirname,'admin.html'),(e,b)=>{if(e){res.writeHead(404,H);return res.end('missing admin.html')}res.writeHead(200,Object.assign({'Content-Type':'text/html; charset=utf-8',"Content-Security-Policy":"default-src 'self'; style-src 'self' 'unsafe-inline'; script-src 'self' 'unsafe-inline'; img-src 'self' data:"},H));res.end(b)})}
  const J=(code,o)=>replyStored(res,code,Object.assign({'Content-Type':'application/json'},H),o);
  if(!ADMIN_KEYS.length)return J(503,{err:'nokey'});
  const ip=String(req.headers['x-forwarded-for']||req.socket.remoteAddress||'').split(',')[0].trim(),now=Date.now(),f=AFAIL.get(ip);
  if(f&&f.n>=8&&now-f.t<10*60e3)return J(429,{err:'locked',wait:Math.ceil((10*60e3-(now-f.t))/1000)});
  if(AFALL.n>=40&&now-AFALL.t<10*60e3)return J(429,{err:'locked',wait:Math.ceil((10*60e3-(now-AFALL.t))/1000)});
  if(!adminOk(req)){const g=f&&now-f.t<10*60e3?f:{n:0,t:now};g.n++;g.t=now;AFAIL.set(ip,g);if(now-AFALL.t>10*60e3)AFALL={t:now,n:0};if(++AFALL.n===40)console.log('⚠️ มีการเดารหัสผู้ดูแลผิดเกิน 40 ครั้ง · ล็อกหน้า admin 10 นาที');if(AFAIL.size>500)AFAIL.clear();return J(401,{err:'bad'})}
  AFAIL.delete(ip);
  // Use the same authentication and throttling as /admin without sending player data.
  if(req.url==='/admin/gm')return req.method==='POST'?J(200,{gm:true}):J(405,{err:'post'});
  if(req.url.startsWith('/admin/api'))return J(200,adminData());
  if(req.url.startsWith('/admin/chat'))return J(200,chatQuery(new URL(req.url,'http://x').searchParams));
  if(req.method!=='POST')return J(405,{err:'post'});
  const act=req.url.slice(7).split('?')[0];const who=adminWho(req);
  let body='';req.on('data',d=>{body+=d;if(body.length>2000)req.destroy()});req.on('end',()=>{let q={};try{q=JSON.parse(body)||{}}catch(e){}console.log('[ผู้ดูแล #'+who+'] '+act+' '+JSON.stringify(q).replace(/"pin":"[^"]*"/,'"pin":"***"').slice(0,160));
    if(act==='ann'){let t=String(q.t||'').replace(/[\u0000-\u001f\u007f<>]/g,'').trim().slice(0,120);if(!t)return J(400,{err:'empty'});
      const s=JSON.stringify({t:'emit',k:'ann',d:{mp:0,d:{t}},from:0});try{CHL.push({id:++chId,at:Date.now(),n:'📢 ประกาศ (ผู้ดูแล)',t,mp:0,c:'',l:0,a:1});chDirty=true}catch(e){}let n=0;for(const c of clients){if(c.p){send(c,s);n++}}console.log('ประกาศ: '+t);return J(200,{ok:1,n})}
    if(act==='lbdel'||act==='lbban'||act==='lbcap')return J(200,lbAdmin(act,q));
    if(act==='chdel'||act==='chdeln'||act==='chclear')return J(200,chAdmin(act,q));
    if(act==='accpin'||act==='accbak'||act==='accmod')return J(200,accAdmin(act,q));
    J(404,{err:'act'})})}
/* ===== จองชื่อตัวละคร: หนึ่งชื่อใช้ได้ตัวละครเดียวทั้งเซิร์ฟเวอร์ (ผูกกับรหัสตัวละครถาวร mid) · ไม่ได้ใช้ 90 วันปล่อยคืน ===== */
const NMF=path.join(DATA_DIR,'names.json'),NM_TTL=90*864e5;let NM={},nmDirty=false;
try{const j=readData(NMF);if(j&&typeof j==='object')NM=j}catch(e){}
setInterval(()=>{if(!nmDirty)return;nmDirty=false;wj(NMF,NM)},15000);
const nmClean=v=>String(v==null?'':v).replace(/[\u0000-\u001f\u007f<>]/g,'').trim().slice(0,12);
const nmKey=v=>nmClean(v).toLowerCase().normalize('NFC').replace(/[\s​-‏⁠﻿]/g,'');
const NM_BAD=['gm','admin','ผู้ดูแล','แอดมิน','ระบบ','ประกาศ','📢ประกาศ','ผู้เล่น'];
function nameReq(c,d){if(!d||typeof d!=='object')return;const t=String(d.t||'').slice(0,12),op=d.op==='chk'?'chk':'claim',n=nmClean(d.n),key=nmKey(n),mid=typeof d.mid==='string'&&/^[a-z0-9]{8,16}$/.test(d.mid)?d.mid:'';
  const reply=o=>sendStored(c,JSON.stringify({t:'emit',k:'nmr',d:{mp:0,d:Object.assign({t,n},o)},from:0}));
  const now=Date.now();c.nmN=(c.nmT&&now-c.nmT<60000?c.nmN:0)+1;if(!c.nmT||now-c.nmT>=60000)c.nmT=now;if(c.nmN>20)return reply({ok:0,why:'busy'});
  if(!key||!mid)return reply({ok:0,why:'bad'});
  if(NM_BAD.includes(key))return reply({ok:0,why:'reserved'});
  const cur=NM[key];const free=!cur||cur.mid===mid||now-(cur.at||0)>NM_TTL;
  if(!free)return reply({ok:0,why:'taken'});
  if(op==='chk')return reply({ok:1});
  for(const k in NM)if(k!==key&&NM[k].mid===mid)delete NM[k];
  NM[key]={n,mid,at:now};nmDirty=true;
  const ks=Object.keys(NM);if(ks.length>60000){ks.sort((a,b)=>NM[a].at-NM[b].at).slice(0,ks.length-60000).forEach(k=>delete NM[k])}
  reply({ok:1})}
/* ===== บันทึกแชท: เก็บ 3000 ข้อความล่าสุดลงดิสก์ (chatlog.json) ให้ผู้ดูแลอ่านในหน้า /admin ===== */
const CHF=path.join(DATA_DIR,'chatlog.json'),CHMAX=3000;let CHL=[],chDirty=false;
try{const j=readData(CHF);if(Array.isArray(j))CHL=j.slice(-CHMAX)}catch(e){}
let chId=CHL.reduce((m,x)=>Math.max(m,x.id|0),0);CHL.forEach(x=>{if(!x.id)x.id=++chId});
function chAll(d){const s=JSON.stringify({t:'emit',k:'chdel',d:{mp:0,d},from:0});for(const c of clients)if(c.p)send(c,s)}
function chAdmin(act,q){const n0=CHL.length;
  if(act==='chdel'){const id=q.id|0,x=CHL.find(x=>x.id===id);if(!x)return{err:'ไม่พบข้อความ'};CHL=CHL.filter(y=>y!==x);chDirty=true;chAll({n:x.n,t:x.t});return{ok:1,n:1}}
  if(act==='chdeln'){const n=String(q.n||'');if(!n)return{err:'name'};CHL=CHL.filter(y=>y.n!==n);chDirty=true;chAll({n});return{ok:1,n:n0-CHL.length}}
  if(act==='chclear'){CHL=[];chDirty=true;chAll({all:1});return{ok:1,n:n0}}
  return{err:'act'}}
setInterval(()=>{if(!chDirty)return;chDirty=false;wj(CHF,CHL)},30000);
function chatLog(c,pl){if(!pl||typeof pl!=='object')return;const t=String(pl.t||'').replace(/[\u0000-\u001f\u007f]/g,'').trim().slice(0,80);if(!t)return;
  const p=c.p||{},n=String(p.n||pl.n||'').replace(/[\u0000-\u001f<>]/g,'').trim().slice(0,12)||'ผู้เล่น';
  CHL.push({id:++chId,at:Date.now(),n,t,mp:p.mp|0,c:String(p.cls||'').slice(0,8),l:p.lv|0});if(CHL.length>CHMAX)CHL.splice(0,CHL.length-CHMAX);chDirty=true}
function chatQuery(q){const n=Math.max(1,Math.min(500,+q.get('n')||150)),before=+q.get('before')||Infinity,s=String(q.get('q')||'').trim().toLowerCase().slice(0,40);
  const out=[];for(let i=CHL.length-1;i>=0&&out.length<n;i--){const x=CHL[i];if(x.at>=before)continue;if(s&&!(x.t.toLowerCase().includes(s)||x.n.toLowerCase().includes(s)))continue;out.push(x)}
  return{items:out,total:CHL.length,more:out.length===n}}
function stats(){return{clients:clients.size,countByMap,bytesOut,msgsOut,uptime:Math.round(process.uptime())}}
function flushAll(){persistAccounts();try{wjSync(CHF,CHL)}catch(e){}try{wjSync(LBCF,LBC)}catch(e){}try{wjSync(NMF,NM)}catch(e){}try{wjSync(STF,ST)}catch(e){}wjSync(LBF,LB);{const o={};for(const k in MV){const v=MV[k];o[k]={next:v.next,k:v.k,last:v.last}}wjSync(MVF,o)}wjSync(MKF,MK);try{wjSync(GDF,GD)}catch(e){}try{wjSync(MLF,ML)}catch(e){}}
if(cloud)setInterval(()=>{if(accDirty||gdDirty||mlDirty||mkDirty||lbDirty||nmDirty)checkpoint()},1000);
for(const sig of['SIGTERM','SIGINT'])process.on(sig,()=>{if(stopped)return;stopped=true;console.log('ปิดเซิร์ฟเวอร์: บันทึกข้อมูล...');server.close();
  if(cloud)for(const c of clients)c.sock.destroy();
  const drain=async()=>{
    if(savingAccounts.size)return setTimeout(drain,20);
    try{flushAll();if(cloud)await checkpoint();process.exit(0)}
    catch{console.error('Shutdown save failed');process.exit(1)}
  };
  drain()});
process.on('uncaughtException',e=>{console.error('uncaught (เซิร์ฟเวอร์ยังทำงานต่อ):',e&&e.stack||e)});
server.listen(PORT,()=>console.log('listening on '+PORT+' (สูงสุด '+MAX+' คน)'));

}
require('./camp-cloud').boot().then(startGame).catch(e=>{
  console.error('Server startup stopped:',e.message);
  process.exit(1)
});
