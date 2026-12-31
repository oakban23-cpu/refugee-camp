'use strict';
const fs=require('node:fs'),path=require('node:path');
module.exports=function withBossHud(html,apply){
 const code=fs.readFileSync(path.join(__dirname,'boss-hud.js'),'utf8');
 const after=(key,s)=>[key,key+s];
 return apply(html,[
  after('function vwBossBar(){','if(bossHud.slot)return bossHud.slot.bar;'),
  ['function u60Hud(){',code+'\nfunction u60Hud(){'],
  after('drawGLQ();g.lineWidth=1;g.restore();zmPost();','bossHud.update();'),
  after('const result=cache.boxes.map(b=>({x:cam.x+b.x*W,y:cam.y+b.y*H,half:b.half*W,height:b.height*H}));','bossHud.avoid(result);'),
  ["g.font='bold 10px system-ui';g.textAlign='left';g.fillStyle='#fff3cc';g.fillText((bo.mvp",
   "g.font=bossHud.slot?'bold 11px system-ui':'bold 10px system-ui';g.textAlign='left';g.fillStyle='#fff3cc';g.fillText((bo.mvp"],
  ['+BS().n,x0+5,by+10,bw-50);','+BS().n,x0+5,by+11,bw-50);'],
  ["+'%',x0+bw-4,by+10);","+'%',x0+bw-4,by+11);"],
  after('function dgPillOff(){','if(bossHud.slot)return bossHud.slot.pillY-8-hudTY();'),
  ['w=Math.min(W-150,g.measureText(tx).width+22),bx=W/2-w/2,by=8+hudTY()+po;',
   'w=Math.min(bossHud.slot?.limit??(W-150),g.measureText(tx).width+22),bx=(bossHud.slot?.cx??W/2)-w/2,by=8+hudTY()+po;'],
  ['twvBar(W/2,by+29)','twvBar(bossHud.slot?.cx??W/2,by+29)'],
  ['L0=66,R0=W-150,cx=(L0+R0)/2;', 'L0=66,R0=W-150,cx=bossHud.slot?.cx??(L0+R0)/2;'],
  ['y=8+hudTY(),h=l2?34:22;', 'y=bossHud.slot?.pillY??(8+hudTY()),h=l2?34:22;'],
  ['g.translate(W/2,(isDg()?78:64)+hudTY());','bossHud.ultimate(vt,sc);'],
  ['g.translate(W/2,H*.3);g.scale(sc,sc);','g.translate(W/2,Math.max(H*.3,bossHud.slot?bossHud.slot.end+38:0));g.scale(sc,sc);'],
  ['by=bannerY(),a=Math.min(1,banner.t*2.5);','by=Math.max(bannerY(),bossHud.slot?bossHud.slot.end+5:0),a=Math.min(1,banner.t*2.5);']
 ])||html
}
