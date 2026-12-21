'use strict';
const {playerNeed}=require('./commander');
const stats={fd:.07,hp:1.17,dm:.78,sp:.65,mp:1.43,red:.22,reg:14.3,cr:.58,as:.39,ls:.22,cdm:.5,cdr:.08,mpr:4.5,mcr:.08,spw:.15,hpw:.15};
const slots=['w','a','c','h','b'];
const record=x=>!!x&&typeof x==='object'&&!Array.isArray(x);
const int=(x,max,min=0)=>Number.isSafeInteger(x)&&x>=min&&x<=max;
function item(x,slot){
  if(!record(x)||!slots.includes(x.sl)||(slot&&slot!==x.sl))return false;
  if(!int(x.r,6)||!int(x.L,x.ss===7?23:22,1)||!int(x.u,30)||!record(x.st))return false;
  if(x.ss!==undefined&&(!int(x.ss,7,1)||x.r<4))return false;
  if(x.ss===7&&(x.L!==23||x.r!==6||x.cz!==1))return false;
  const scale=1+Math.max(0,x.L-12)*.04;
  return Object.entries(x.st).every(([k,v])=>{
    const bonus=x.r===6&&['hp','dm','mp','reg','cr','as','cdm'].includes(k)?1.22:1;
    return Object.hasOwn(stats,k)&&Number.isFinite(v)&&v>=0&&v<=stats[k]*scale*bonus+.005001
  })
}
function counts(o,caps){
  return o===undefined||record(o)&&Object.entries(o).every(([k,v])=>Object.hasOwn(caps,k)&&int(v,caps[k]))
}
// Guest saves can be imported. Check structure even when no earlier snapshot exists.
module.exports=function invalid(chars,sv,A,now){
  if(!record(chars)||Object.keys(chars).length>12)return 'chars';
  const minutes=Math.max(1,(now-(sv?.at||now))/60000);
  for(const [k,c] of Object.entries(chars)){
    if(!/^[a-z0-9]{1,12}$/.test(k)||k==='constructor'||!record(c))return 'slot';
    if(c.cls!==undefined&&!['melee','mage','sup','archer','assn'].includes(c.cls))return 'class';
    const old=sv?.data.chars[k];
    if(c.gold!==undefined&&!int(c.gold,999999999))return 'gold';
    if(c.lv!==undefined&&!int(c.lv,99,1))return 'level';
    if(c.xp!==undefined&&!int(c.xp,c.lv&&c.lv<99?playerNeed(c.lv)-1:10000000))return 'xp';
    if(c.ast!==undefined&&(!record(c.ast)||!int(c.ast.n,200)||!int(c.ast.x,c.ast.n===200?0:Math.round(500000*(1+c.ast.n*.01))-1)))return 'ast';
    if(!counts(c.inv,{hp:999,mp:999,ps:999,s1:999,s2:999,s3:999})||
       !counts(c.mat,{sc:9999,hr:999,fe:9999,ec:9999,sf:9999,nt:9999,rs:9999}))return 'items';
    if(c.bag!==undefined&&(!Array.isArray(c.bag)||c.bag.length>512||c.bag.some(it=>!item(it))))return 'bag';
    if(c.eq!==undefined&&(!record(c.eq)||Object.entries(c.eq).some(([s,it])=>!slots.includes(s)||it!==null&&!item(it,s))))return 'gear';
    if(old&&old.cls===c.cls){
      const prior=A.exp?.[k]?.g??old.gold??0;
      if(c.gold>prior+(A.cr?.[k]||0)+1e6+2e5*minutes)return 'gold';
      const window=A.gb?.[k];
      if(window&&window.c===c.cls&&now-window.at<=120*60000){
        const credits=window.cr+(A.cr?.[k]||0);
        if(c.gold>window.g+credits+1e6+2e5*Math.max(1,(now-window.at)/60000))return 'gold'
      }
      if(c.lv>=40&&c.lv-(old.lv||1)>Math.max(20,minutes*3))return 'level'
    }else if(c.gold>=3e8)return 'gold'
  }
};
