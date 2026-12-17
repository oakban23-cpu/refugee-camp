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
function pageBytes(file){
 const html=withSignatures(withBossReplay(fs.readFileSync(file,'utf8')));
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
