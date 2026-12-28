'use strict';
const fs=require('node:fs'),path=require('node:path');
module.exports=function addGoblin(html,apply){
 const src=fs.readFileSync(path.join(__dirname,'treasure-goblin.js'),'utf8');
 const art=fs.readFileSync(path.join(__dirname,'public/treasure-goblin.webp')).toString('base64');
 const hooks=[
  ['function spawnTgb(x,y,L){',src.replace('GOBLIN_SHEET','data:image/webp;base64,'+art)+'\nfunction spawnTgb(x,y,L,field=false){'],
  ["tgb:1,life:50});fx({k:'msg',s:'💰 ก็อบลินถุงทองโผล่มาแล้ว! รีบไล่จับก่อนมันหนีลงรู'})",
   "tgb:field?2:1,life:field?18:50});const thief=mons[mons.length-1];treasureRun.start(thief);return thief"],
  ["function tgbAI(m,dt,pl){m.life-=dt;m.sl=(m.sl||0)-dt;if(m.life<=0){m.gone=1;m.hp=0;fx({k:'msg',s:'ก็อบลินถุงทองหนีลงรูไปแล้ว…'});return}",
   "function tgbAI(m,dt,pl){if(treasureRun.tick(m,dt))return;const x0=m.x,y0=m.y;"],
  ['const sp=(m.sl>0?40:104)*(m.root>0?0:1);','const sp=m.sl>0?40:m.tgb===2?116:104;'],
  ["if(Math.random()<dt*.8)fx({k:'ring',x:m.x,y:m.y+6,r:10,c:'#ffd84a'})","treasureRun.steer(m,x0,y0)"],
  ['dead.forEach(m=>{if(m.gone)return;', 'dead.forEach(m=>{if(m.gone)return;treasureRun.roll(m,pl);'],
  ["mineRew(m,v,gd,gl):[v,gd,gl];if(m.tgb)fx({k:'msg',s:'💰 จับก็อบลินถุงทองได้แล้ว! ทองกระจายเต็มพื้น'});",
   "mineRew(m,v,gd,gl):m.tgb===2?[v,gd*16,m.L]:[v,gd,gl];if(m.tgb)treasureRun.finish(m,true);"],
  // Append to the existing XP row only for a field goblin. All loot still uses dropLoot.
  ['dropLoot(m.x,m.y,gd3,pz,gl2);','dropLoot(m.x,m.y,gd3,pz,gl2,m.tgb===2);'],
  ['m.id,monsterFinish.codeOf(m),killer])','m.id,monsterFinish.codeOf(m),killer].concat(m.tgb===2?[1]:[]))'],
  ['el,mobId,finishCode,killer])=>','el,mobId,finishCode,killer,bag])=>'],
  ['dropLoot(x,y,gd||0,pz||0,gl||0);','if(bag===1)dropLoot(x,y,gd||0,pz||0,gl||0,true);else dropLoot(x,y,gd||0,pz||0,gl||0);'],
  ['function dropLoot(x,y,g,pz,gl){','function dropLoot(x,y,g,pz,gl,bag=false){'],
  ['if(g>=400){const n=Math.min(9,2+Math.floor(g/450))','if(g>=400||bag&&g>=6){const n=bag?6:Math.min(9,2+Math.floor(g/450))'],
  // Standard non-boss slots 9 and 10 are reserved for elite and named status.
  ['.concat(m.t>=3?[m.mvp?1:0,m.ph|0]:[])', '.concat(m.tgb?treasureRun.pack(m):m.t>=3?[m.mvp?1:0,m.ph|0]:[])'],
  ['if(BB){m.mvp=mvf?1:0;m.ph=phf}return m','if(BB){m.mvp=mvf?1:0;m.ph=phf}if(t===1||m.tgb)treasureRun.receive(m,e);return m'],
  ['mR=m=>MT[m.t].r*szOf(m)','mR=m=>m.tgb?18:MT[m.t].r*szOf(m)'],
  ['function szOf(m){if(!m||','function szOf(m){if(!m||m.tgb||'],
  ['const ntOf=m=>!!(m&&m.t<3','const ntOf=m=>!!(m&&m.tgb!==2&&m.t<3'],
  ['function handleFx(o){try{vsBoss(o)}','function handleFx(o){if(o&&o.k==="goldRun"){treasureRun.notice(o);return}try{vsBoss(o)}'],
  // The ordinary flying monster's layer clips at y-35.3. Include the goblin's
  // full sprite, bounce, hit recoil, outline and portal in the composite/clear area.
  ['else{drawMonAnim(m,T,hf);const _r=s?s.r:12;', 'else if(m.tgb&&treasureRun.draw(m,T,hf)){gxLayerMark(m.x,m.y-16,40,40);gxLayerBox(m.x,m.y-16,80,80)}else{drawMonAnim(m,T,hf);const _r=s?s.r:12;'],
  ['g.fillRect(m.x-10,m.y-br-8,20,3);','if(m.tgb){treasureRun.label(m);return}g.fillRect(m.x-10,m.y-br-8,20,3);'],
  ['renderFxLayer(true);drawRtTf();','renderFxLayer(true);treasureRun.effects();drawRtTf();'],
  ['function mSpawnCorpse(L){','function mSpawnCorpse(L){if(L.m.tgb)return;'],
  ['const m=lastMons[id];if(monsterFinish.handled(m))','const m=lastMons[id];if(m.tgb||monsterFinish.handled(m))'],
  ['function enterMap(id,arr){const M=MAPS[id];','function enterMap(id,arr){treasureRun.clear();const M=MAPS[id];']
 ];
 return apply(html,hooks)||html
};
