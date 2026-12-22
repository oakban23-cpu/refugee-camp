'use strict';
// These functions run in the game client alongside tfUI, tfFix and tfCheck.
function tfWhere(key){
 return key.startsWith('eq:')?'สวมอยู่':'กระเป๋า #'+(Number(key.slice(4))+1);
}
function tfCell(o,attr,selected){
 return '<div style="min-width:0;text-align:center;font-size:10px">'+
  cellH(o.it,attr,selected,o.it.sl)+tfWhere(o.k)+'</div>';
}
function tfBind(rows,S,D){
 // Resolve a click against what the player saw. tfFix then finds its current position.
 const select=(attr,src)=>ov.querySelectorAll('[data-'+attr+']').forEach(b=>{
  const row=rows.find(o=>o.k===b.dataset[attr]);
  b.onclick=()=>{
   if(U65.pending)return;
   U65.cf=0;
   if(src){U65.si=row.it;U65.di=null}else U65.di=row.it;
   try{sfx('click')}catch(e){}
   tfUI();
  };
 });
 select('tfs',true);select('tfd',false);
 ov.querySelectorAll('[data-tfr]').forEach(b=>b.onclick=()=>{
  if(U65.pending)return;
  U65.si=U65.di=null;U65.cf=0;tfUI();
 });
 const confirmed=U65.cf,n=S?.u|0,m=D?.u|0,cost=S&&D?tfCost(S,D):0;
 ov.querySelectorAll('[data-tfgo]').forEach(b=>b.onclick=()=>{
  if(U65.pending||confirmed!==U65.cf||ov.hidden||ov.dataset.k!=='tf')return;
  tfFix();
  if(!S||!D||S!==U65.si||D!==U65.di||n!==(S.u|0)||m!==(D.u|0)||cost!==tfCost(S,D)){
   U65.cf=0;return tfUI('รายการเปลี่ยนไป กรุณาตรวจสอบอีกครั้ง');
  }
  if(!confirmed){U65.cf=1;return tfUI()}
  return tfDo();
 });
}
async function tfDo(){
 if(U65.pending||!U65.cf)return;
 U65.cf=0;tfFix();
 const {si:S,di:D,s,d}=U65,err=tfCheck(S,D);
 if(err)return tfUI(err);
 if(inflight||saveMode==='wait')return tfUI('กำลังบันทึกเกม กรุณาลองอีกครั้ง');
 if(saveMode==='off'||ASES.kick)return tfUI('ยังโอนไม่ได้ กรุณาตรวจสอบการบันทึกเกม');
 const n=S.u|0,m=D.u|0,stone=tfStone(n),cost=tfCost(S,D),slot=me.slot||me.cls;
 const stats=me.stt,inv=me.inv,source=itemName(S),target=itemName(D);
 const changed={...stats,tf:(stats?.tf|0)+1};
 if(n>=10)changed.up10=1;
 // Verify the normalized snapshot before storage, including items filtered out by cleanChar.
 function matches(c,key,it,u){
  const [kind,index]=key.split(':'),saved=c[kind]?.[index];
  return saved?.u===u&&saved.sl===it.sl&&saved.ss===it.ss&&saved.r===it.r&&saved.L===it.L;
 }
 U65.pending=true;
 let saved=false;
 try{
  S.u=0;D.u=n;me.gold-=cost;if(stone)inv['s'+stone]-=2;
  me.stt=changed;
  saved=await writeSave(c=>c.bag.length===me.bag.length&&matches(c,s,S,0)&&matches(c,d,D,n));
 }catch(e){console.warn('Gear transfer save failed',e)}
 finally{U65.pending=false}
 const current=(me.slot||me.cls)===slot&&inv===me.inv;
 const visible=current&&!ov.hidden&&ov.dataset.k==='tf'&&U65.si===S&&U65.di===D;
 if(!saved){
  S.u=n;D.u=m;if(stone)inv['s'+stone]+=2;
  if(current){me.gold+=cost;me.stt=stats}
  if(visible)tfUI('บันทึกไม่สำเร็จ ยกเลิกการโอนแล้ว ไม่มีการหักทองหรือหิน');
  return;
 }
 if(!current)return;
 try{recalc()}catch(e){}
 if(saveMode==='local'&&ACC&&srvAcc()&&!accBusy)accKick(true);
 if(!visible)return;
 try{sfx('up');burst(me.x,me.y-10,['#9ad8ff','#ffe08a','#ffffff'],LOWQ?10:24,120,.6,{glow:1,g:-30})}catch(e){}
 U65.fx=performance.now();U65.si=U65.di=U65.s=U65.d=null;
 tfUI('<b style="color:#2a9a4a">✨ โอนสำเร็จ</b><br>ต้นทาง ('+tfWhere(s)+') '+source+' ➜ <b>+0</b>'+
  '<br>ปลายทาง ('+tfWhere(d)+') '+target+' ➜ <b>+'+n+'</b>');
}

module.exports=function installTransfer(replace,between){
 for(const [attr,selected] of [['tfs','0'],['tfd','U65.di===o.it']]){
  const args=`'data-${attr}="'+o.k+'"',${selected}`;
  replace(`cellH(o.it,${args},o.it.sl)`,`tfCell(o,${args})`);
 }
 between("ov.querySelectorAll('[data-tfs]')",'function tfCSS(){',
  'tfBind(L,S,D)}\n'+[tfWhere,tfCell,tfBind,tfDo].map(f=>f.toString()).join('\n')+'\n');
 // Other save callers omit the optional pre-write check.
 replace('async function writeSave(){','async function writeSave(verifyGear){');
 replace('cc.cls=me.cls;next.chars[me.slot||me.cls]=cc',"cc.cls=me.cls;if(typeof verifyGear==='function'&&!verifyGear(cc))return false;next.chars[me.slot||me.cls]=cc");
 replace('inflight=false;','inflight=false;return saves===next;');
};
