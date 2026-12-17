// Compose the game once per cached page, keeping the large exported HTML intact.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),zlib=require('node:zlib');
const {promisify}=require('node:util');
const gzip=promisify(zlib.gzip),brotli=promisify(zlib.brotliCompress);
const COMBAT_TAG='<script src="/expedition-combat.js?v=3"></script>';
// Do not inject part of a feature if an HTML export has changed.
function applyHooks(section,hooks){
 for(const [anchor,replacement] of hooks){
  if(!section.includes(anchor)||section.indexOf(anchor)!==section.lastIndexOf(anchor)){
   console.warn('Missing or ambiguous HQ markup:',anchor);
   return null
  }
  section=section.replace(anchor,()=>replacement)
 }
 return section
}
// Both the source and exported pages have the same replay controller. Keep its
// clock, controls, state restoration and settlement. If the export format changes,
// fall back to the stock replay instead of shipping a partially patched game.
function withBossReplay(html){
 const from=html.indexOf('function hqReplay(cv,b){'),to=html.indexOf('function menuToggle(',from);
 if(from<0||to<0)return html;
 let section=html.slice(from,to);
 const hooks=[
  ['for(let lane=0;lane<3;lane++){',
   'if(w.boss)return drawCampBoss(b,w,team,kind,p,reduced);\n   for(let lane=0;lane<3;lane++){'],
  ['if(t-then>=65){','const boss=seq[frame].boss&&!reduced;\n  if(t-then>=(boss?32:65)){'],
  ['*speed/2200','*speed/(boss?4200:2200)'],
  ['start(0)\n}', 'start(HeroCamp.practice&&b.help&&seq.length>=5?4:0)\n}'],
  ["C.muster({...s,guard:{grid}},now):d.logs[id]", "C.muster({...s,guard:{grid}},now,id):d.logs[id]"],
  ["(open?'<small>เลือกคำสั่ง", "campBossDrills(btn,!deployed.length)+(open?'<small>เลือกคำสั่ง"]
 ];
 section=applyHooks(section,hooks);
 if(!section)return html;
 return html.slice(0,from)+fs.readFileSync(path.join(__dirname,'camp-boss.js'),'utf8')+'\n'+section+html.slice(to)
}
// The exported HTML includes a historical inline Commander. Replace that block
// once before caching, so the browser always runs the server's exact rules.
function withSignatures(html){
 const from=html.indexOf('const Commander = ('),
       end=html.indexOf('const HeroCamp=',from),
       view=html.indexOf('function hqView(',end),
       to=html.indexOf('function menuToggle(',view);
 if(from<0||end<0||view<0||to<0)throw Error('Unknown Commander export');
 const rules=fs.readFileSync(path.join(__dirname,'commander.js'),'utf8');
 const skills=['hero-skills.js','team-combos.js'].map(f=>fs.readFileSync(path.join(__dirname,f),'utf8')).join('\n');
 const ui=html.slice(view,to);
 const hooks=[
  [`'<div class="hqstats">`,`hqSkillCard(s,i)+(tab===2?hqComboHint(s,i):'')+'<div class="hqstats">`],
  [`'<div class="exHero">`,`hqSkillCard(s,i,true)+'<div class="exHero">`],
  ['armory():top+', "armory():top+(tab===1?hqSkillBook(s):hqComboPanel(s,null,true))+"],
  [`const strip='<div class="hqrow">`,`const strip=hqComboPanel(s)+hqSkillTeam(C.tripSkills(s),'trip')+'<div class="hqrow">`],
  ['const odds=C.chance(s,i),','const rates=C.forecast(s,i),odds=rates.chance,'],
  ["money(r.xp)+' EXP / คน", "money(rates.xp)+' EXP / คน"],
  ["+r.dust+' เศษดาว</div>'+","+r.dust+' เศษดาว<br>อุปกรณ์ดารา '+rates.rare+'%</div>'+"],
  [`(s.team.some(i=>C.heroes[i].job===6)?'30% (มีนักสำรวจ)':'10% หรือ 30% เมื่อมีนักสำรวจ')`,`(C.forecast(s,0).chest+'% เมื่อชนะ')`],
  [`'<div class="gdStrip">`,`hqComboPanel(s,film)+hqSkillTeam(C.bossSkills(film),'guard')+'<div class="gdStrip">`],
  ['const slot=(i,j)=>{','const preview=C.muster({...s,guard:{grid}},now);const slot=(i,j)=>{'],
  ['(HeroCamp.confirm===0?', 'hqComboPanel(s,C.muster(view,now))+(HeroCamp.confirm===0?'],
  [`(cards?'<div class="gdBench">`,`hqComboPanel(s,preview,true)+hqSkillTeam(C.bossSkills(preview),'guard')+(cards?'<div class="gdBench">`]
 ];
 const patched=applyHooks(ui,hooks);
 return html.slice(0,from)+rules+html.slice(end,view)+skills+'\n'+(patched||ui)+html.slice(to)
}
// Keep temple controls inside the existing HQ view and its serialized order
// handler. The server decides random outcomes for account saves.
function withTemple(html){
 const start=html.indexOf('const HeroCamp='),end=html.indexOf('function menuToggle(',start);
 if(start<0||end<0)return html;
 const hooks=[
  ['const hqMsg={', "const hqMsg={vaultBusy:'ตรวจสอบทีมและรอบสำรวจที่ยังไม่จบ',vaultLimit:'ครบสิทธิ์วันนี้แล้ว',"],
  ['if(HeroCamp.film)return;', 'if(HeroCamp.film)return;\n if(HeroCamp.tab===8&&HeroCamp.templeDay!==Commander.templeDay(now)){hqView();return}'],
  ["ACC&&srvAcc()&&op==='collect'?{}", "ACC&&srvAcc()&&(op==='collect'||op.startsWith('vault'))?{}"],
  ['msg=({build:',"msg=({vaultEnter:'เข้าวิหารขุมดาวแล้ว',vaultDoor:'สำรวจห้องแล้ว',vaultTake:'รับสมบัติแล้ว',vaultPartial:'รับสมบัติเท่าที่เก็บได้แล้ว',build:"],
  ['const train=s.trip!==null?', "const train=s.vault.run?btn('tab','กลับวิหาร',8):s.trip!==null?"],
  ['const deploy=active?', "const deploy=s.vault.run?btn('tab','สำรวจต่อ',8):active?"],
  ['function expedition(){', "function expedition(){if(s.vault.run)return btn('tab','สำรวจวิหารต่อ',8,false,'gold');"],
  ['busy=!!s.until&&s.team.includes(i)', 'busy=!!(s.until||s.vault.run)&&s.team.includes(i)'],
  ["btn('toggle',s.until?", "s.vault.run?btn('tab','กลับวิหาร',8):btn('toggle',s.until?"],
  ["nav(7,'บอสสัปดาห์')", "nav(7,'บอสสัปดาห์')+nav(8,s.vault.run?'สำรวจต่อ':'ล่าสมบัติ')"],
  ['tab===6?district()', 'tab===8?hqTemple(s,now,btn):tab===6?district()'],
  ["if($('exTrail'))hqTrail", "if(tab===8){HeroCamp.templeDay=C.templeDay(now);if($('treasureScene'))hqTempleScene($('treasureScene'),s,now)}\n if($('exTrail'))hqTrail"]
 ];
 const ui=applyHooks(html.slice(start,end),hooks);
 if(!ui)return html;
 const scene=fs.readFileSync(path.join(__dirname,'treasure.js'),'utf8');
 const css='<style>#hq nav button[data-id="8"]{grid-column:1/-1;border-color:#cb9b4b!important;color:#ffda8f!important}#hq nav button.gold[data-id="8"]{color:#352310!important}</style>';
 return (html.slice(0,start)+ui+scene+'\n'+html.slice(end)).replace('</head>',css+'</head>')
}
function pageBytes(file){
 const html=withTemple(withSignatures(withBossReplay(fs.readFileSync(file,'utf8'))));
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
module.exports.pageBytes=pageBytes;
