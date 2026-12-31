// Narrow layouts have no strip between the player panel and the minimap.
// Keep the button row fixed. Reserve the next row before quests and buffs.
const bossHud=(()=>{
 let slot=null,nextRead=0,layoutKey='',gap=0;
 window.addEventListener('resize',()=>{nextRead=0});
 const style=document.createElement('style');
 style.textContent='#app #stage #topb.boss-space::before{content:"";grid-column:1/-1;grid-row:2;height:var(--boss-space);pointer-events:none}';
 document.head.appendChild(style);
 function reserve(px){
  if(px===gap)return;
  const row=$('topb');
  if(!row)return;
  gap=px;
  row.classList.toggle('boss-space',px>0);
  if(px)row.style.setProperty('--boss-space',px+'px');
  else row.style.removeProperty('--boss-space');
  U61YT=_bnYt=0
 }
 function update(){
  const boss=me.cls&&mons.find(m=>m.t===3);
  if(!boss||Math.hypot(boss.x-me.x,boss.y-me.y)>=650){
   slot=null;nextRead=0;layoutKey='';reserve(0);return
  }
  // Measure in screen space, after zmPost restores the unzoomed canvas.
  const now=performance.now(),key=[W,H,VW.on,HUDC.on,curMap,!!FEVC].join('/');
  if(now<nextRead&&key===layoutKey)return;
  if(VW.on&&(!nextRead||key!==layoutKey))vwBB();
  layoutKey=key;nextRead=now+250;
  slot=null;
  const wide=VW.on&&VW.bb&&VW.bb.r-VW.bb.l>=130;
  if(wide&&HUDC.on){reserve(0);return}
  const c=cv.getBoundingClientRect();
  if(!c.width||!c.height){nextRead=0;reserve(0);return}
  const kx=W/c.width,ky=H/c.height;
  const bounds=id=>{
   const r=$(id)?.getBoundingClientRect();
   if(!r?.width||!r.height)return null;
   return {left:(r.left-c.left)*kx,right:(r.right-c.left)*kx,bottom:(r.bottom-c.top)*ky}
  };
  const hud=bounds('hud'),audio=bounds('aud');
  const buttons=['mn','evt','cht','emb'].map(bounds).filter(Boolean);
  const rowBottom=Math.max(0,...buttons.map(b=>b.bottom));
  const rowRight=Math.max(0,...buttons.map(b=>b.right));
  // Classic HUD overlays the canvas in wide mode, even though hudTY() is zero.
  // Keep native wide HP positioning and place the timer below the two bars.
  const side=VW.on&&W-rowRight>300;
  const left=side?Math.ceil(rowRight+12):12;
  const right=side?W-104:Math.floor(Math.min(W-104,audio?.left??W)-9);
  const top=Math.ceil(Math.max(hud?.bottom||0,side?audio?.bottom||0:rowBottom))+8;
  const bar=wide?vwBossBar():[left,right-left,top];
  const pillY=Math.max(bar[2]+50,top),extra=isDg()?(isTw()?40:23):FEVC?35:0;
  const end=pillY+extra;
  const cx=(left+right)/2;
  const above=side&&!wide&&audio&&hud&&audio.left-hud.right>=112;
  const auxX=above?(hud.right+audio.left)/2:side?cx+74:(right+W)/2;
  const auxY=above?42:side?end+35:Math.max(top,audio?.bottom||0,106)+32;
  slot={bar,cx,pillY,end,side,limit:right-left,auxX,auxY};
  // The spacer is in untransformed CSS pixels. No element captures taps.
  reserve(side?0:Math.ceil((end-rowBottom+3)*cv.offsetHeight/H))
 }
 function ultimate(vt,sc){
  if(!slot){g.translate(W/2,(isDg()?78:64)+hudTY());return}
  g.translate(slot.auxX,slot.auxY);
  // Bound even the first-frame pulse of a large multi-hit total.
  g.font='900 23px system-ui';
  const s=Math.min(.78,100/(Math.max(120,g.measureText(vt).width+8)*sc));
  g.scale(s,s)
 }
 function avoid(list){
  if(!slot)return;
  const [x,w,y]=slot.bar,z=ZM.on?ZM.z:1;
  list.push({x:cam.x+(x+w/2)/z,y:cam.y+(y+46)/z,half:(w/2+4)/z,height:50/z});
  if(slot.end>slot.pillY)list.push({x:cam.x+slot.cx/z,y:cam.y+slot.end/z,half:slot.limit/(2*z),height:(slot.end-slot.pillY)/z})
 }
 return {update,ultimate,avoid,get slot(){return slot}}
})();
