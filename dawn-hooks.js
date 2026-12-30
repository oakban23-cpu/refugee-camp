'use strict';
// Scope every patch to the prologue. Keep the exported combat logic, text and
// completion callback intact. Other maps and the character picker don't load art.
const fs=require('node:fs'),path=require('node:path');
module.exports=function composeDawn(page,apply){
 const start=page.indexOf('function prologueStart(done){');
 const end=page.indexOf('const GX={tex:',start);
 if(start<0||end<start)return page;
 const original=page.slice(start,end);
 const scene=fs.readFileSync(path.join(__dirname,'dawn-scene.js'),'utf8')
  .replace('/* dawn-finale */',()=>fs.readFileSync(path.join(__dirname,'dawn-finale.js'),'utf8'))
  .replace('/* dawn-wrath */',()=>fs.readFileSync(path.join(__dirname,'dawn-wrath.js'),'utf8'))
  .replace('/* dawn-clash */',()=>fs.readFileSync(path.join(__dirname,'dawn-clash.js'),'utf8'))
  .replace('/* dawn-sound */',()=>fs.readFileSync(path.join(__dirname,'dawn-sound.js'),'utf8'))
  .replace('/* dawn-vfx */',()=>fs.readFileSync(path.join(__dirname,'dawn-vfx.js'),'utf8'))
  .replace('/* dawn-world */',()=>fs.readFileSync(path.join(__dirname,'dawn-world.js'),'utf8'))
  .replace('/* dawn-actors */',()=>fs.readFileSync(path.join(__dirname,'dawn-actors.js'),'utf8'))
  .replace('/* elios joints */',()=>fs.readFileSync(path.join(__dirname,'elios-joints.js'),'utf8'));
 const s=apply(original,[
  ['if(closed)return;closed=true;','if(closed)return;closed=true;dawn.stop();'],
  ['if(!cv.isConnected){window.PRO_ON=0;', 'if(!cv.isConnected){dawn.stop();window.PRO_ON=0;'],
  ['const INTRO=[[',scene+'\nconst INTRO=[['],
  ['DN.push({x:(px||DX())','if(dawn.on())dawn.hit(real,big);else DN.push({x:(px||DX())'],
  ['P.cast=1;P.tip=0;k.go();','P.cast=1;P.tip=0;dawn.cast(i);k.go();'],
  ['function fxDraw(f,dt){f.t+=dt;', 'function fxDraw(f,dt){f.t+=dt;if(dawn.replace(f))return f.t<f.d;'],
  ["P.ph='end';P.endT=0;FX.length=0;","P.ph='end';P.endT=0;FX.length=0;HITQ.length=0;P.stun=0;P.wingX=1;"],
  ["if(P.stun<=0){P.aT-=dt","if(P.ph==='fight'&&P.stun<=0){P.aT-=dt"],
  ['function demonAtk(){const k=R();','function demonAtk(){const k=R();dawn.attack(k);'],
  ['try{proSfx(i)}','try{if(dawn.fallback())proSfx(i)}'],
  ['try{proImpact(sc)}','try{if(dawn.fallback())proImpact(sc)}'],
  ["try{sfx('boss')}","try{if(dawn.fallback())sfx('boss');else dawn.event('battle')}"],
  ["try{sfx('lvl')}","try{if(dawn.fallback())sfx('lvl');else dawn.event('end')}"],
  ["if(P.ph==='fight'){for(let i=0;i<BTN.length;i++){","if(dawn.wrath.active())return;if(dawn.clash.active()){dawn.clash.press();return}if(P.ph==='fight'){for(let i=0;i<BTN.length;i++){"],
  ['const onKey=e=>{KEYS','const onKey=e=>{if(dawn.wrath.active()||dawn.clash.key(e))return;KEYS'],
  ['last=now;P.t+=dt;','last=now;if(dawn.loading(now)||(!dawn.wrath.active()&&dawn.clash.frame(dt))||dawn.wrath.frame(dt)){raf=requestAnimationFrame(loop);return}P.t+=dt;dawn.mixSound();if(dawn.finale.frame(dt)){if(!closed)raf=requestAnimationFrame(loop);return}'],
  ['x.save();if(P.shake>0)x.translate((R()-.5)*P.shake*18,(R()-.5)*P.shake*18);bg(t);',
   'x.save();if(dawn.on())dawn.stage(t);else{if(P.shake>0)x.translate((R()-.5)*P.shake*18,(R()-.5)*P.shake*18);bg(t)}'],
  ['demon(t);x.restore();','if(dawn.on())dawn.boss(t);else demon(t);x.restore();'],
  ['hero(t);shkDraw(dt);','if(dawn.on())dawn.hero(t);else hero(t);shkDraw(dt);'],
  ['Math.min(.8,P.flash)','Math.min(dawn.on()?dawn.flash():.8,P.flash)'],
  ["if(P.ph==='intro'||P.end){const lb=H*.09;", "if(dawn.on()){dawn.ui(t,dt)}else{if(P.ph==='intro'||P.end){const lb=H*.09;"],
  ['dlgDraw(dt);','dlgDraw(dt);}'],
 ]);
 if(!s)return page;
 const out=page.slice(0,start)+s+page.slice(end);
 return apply(out,[["function mzTheme(){if(window.PRO_ON)return'pro';",
  "function mzTheme(){if(window.PRO_ON)return window.dawnScoreActive?'':'pro';"]])||page
};
