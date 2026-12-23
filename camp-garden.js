'use strict';
function gardenItem(ctx,img,[x,y,k,flip]){
 if(k===4){
  ctx.save();ctx.translate(x-12.5,y-12.5);ctx.fillStyle='#756553';ctx.fillRect(0,0,25.5,25.5);
  for(let j=0;j<4;j++){
   const a=(j%2)*12.5,b=(j>>1)*12.5;
   ctx.fillStyle=['#ceb688','#aa9471','#bba583','#d2bf96'][j];
   ctx.beginPath();ctx.roundRect(a+.45,b+.45,11.6,11.6,2);ctx.fill();
   ctx.fillStyle='#f9e5b9';ctx.fillRect(a+2,b+1,8,1)
  }
  ctx.restore();return
 }
 if(!img.naturalWidth)return;
 const size=Commander.havenSizes[k],cx=k%2*627,cy=(k>>1)*627;
 ctx.save();ctx.translate(x,y);if(flip)ctx.scale(-1,1);
 ctx.drawImage(img,cx,cy,627,627,-size/2,-size*(k===0?.9:k===1?.85:.96),size,size);ctx.restore()
}
function gardenEdit(view,root,msg){
 const H=HeroCamp,p=H.visit,d=p.edit,C=Commander,c=view.camp,L=c.levels;
 const names=['ซากุระ','ดอกไม้','โคมไฟ','ม้านั่ง','ทางหิน'];
 const button=(k,n)=>'<button data-garden="'+k+'">'+n+'</button>';
 root.classList.add('garden');
 root.innerHTML='<div class="gdTop"><strong>จัดค่าย</strong>'+button('undo','ย้อนกลับ')+button('exit','ยกเลิก')+button('save','บันทึก')+'</div>'+
 '<div class="gdMap"><canvas width="1254" height="1254" aria-label="ผังจัดค่าย"></canvas></div>'+
 '<div class="gdStatus" role="status"></div><div class="gdKit">'+button('move','ย้าย')+names.map((n,k)=>button(k,n)).join('')+button('erase','เก็บคืน')+button('flip','กลับด้าน')+'</div>';
 const q=s=>root.querySelector(s),canvas=q('canvas'),ctx=canvas.getContext('2d'),note=q('.gdStatus');
 const terrain=new Image(),art=new Image(),errors={siteInvalid:'เลือกพื้นที่ในเขตค่าย',overlap:'ตำแหน่งนี้มีสิ่งของอยู่แล้ว',terrain:'เว้นพื้นที่ธรรมชาติและจุดวาร์ป',gateFixed:'ประตูต้องอยู่ตรงสะพาน',space:'พื้นที่เต็มแล้ว เก็บของคืนก่อน',pathBlocked:'เว้นทางเดินถึงอาคารและสะพาน'};
 let drag=null,preview=null,ready=false;
 const describe=()=>d.tool==='move'?(d.pick==null?'แตะอาคารหรือของตกแต่ง แล้วแตะจุดใหม่':'เลือกที่วาง '+(d.pick<10?C.buildings[d.pick]:names[d.plan[d.pick][2]])):
 d.tool==='erase'?'แตะของตกแต่งหรือถนนเพื่อเก็บคืน':d.tool==='4'?'ลากเพื่อปูทางหิน':'แตะพื้นเพื่อวาง'+names[+d.tool];
 function draw(message){
  if(!root.isConnected)return;
  const plan=preview?.plan||d.plan;
  note.textContent=message||describe();
  if(!message&&d.pick!=null&&d.pick<10&&!d.history.length&&!H.busy){
   const build=document.createElement('button');build.dataset.action='site';build.dataset.id=d.pick;
   build.textContent=L[d.pick]?'ดูการอัปเกรด':'สร้างอาคาร';note.append(' ',build)
  }
  for(const b of root.querySelectorAll('[data-garden]')){
   const k=b.dataset.garden;
   b.setAttribute('aria-pressed',String(k===d.tool||k==='flip'&&d.flip===1));
   b.disabled=H.busy||k==='undo'&&!d.history.length||k==='save'&&(!ready||!d.history.length)||k==='flip'&&!(+d.tool<4||d.pick>=10&&d.plan[d.pick][2]<4)
  }
  if(!ready)return;
  ctx.setTransform(1.254,0,0,1.254,0,0);ctx.drawImage(terrain,0,0,1000,1000);
  ctx.strokeStyle='#fffddd50';ctx.lineWidth=1;ctx.beginPath();
  for(let j=87.5;j<900;j+=25){ctx.moveTo(j,137.5);ctx.lineTo(j,762.5);if(j>137&&j<763){ctx.moveTo(87.5,j);ctx.lineTo(887.5,j)}}ctx.stroke();
  for(const item of plan.slice(10))if(item[2]===4)gardenItem(ctx,art,item);
  const {plots}=C.havenLayout(L,plan);
  for(const [i,[x,y,h]] of plots.entries()){
   ctx.globalAlpha=L[i]?1:.48;city.draw(ctx,i,L[0],x,y,L[i]?h:h*.74);ctx.globalAlpha=1
  }
  for(const item of plan.slice(10))if(item[2]!==4)gardenItem(ctx,art,item);
  const i=preview?.index??d.pick;
  if(i!=null&&plan[i]){
   const [x,y,k]=plan[i],s=i<10?plots[i][2]*.8:C.havenSizes[k];
   ctx.lineWidth=5;ctx.strokeStyle=preview?.error?'#ff3b37':'#71ffab';ctx.strokeRect(x-s/2,y-s+(k===4?12:0),s,s)
  }
 }
 function load(){
  terrain.src='/camp-haven.webp';art.src='/camp-garden.webp';
  const fail=()=>{note.innerHTML=button('retry','โหลดภาพอีกครั้ง')};
  Promise.all([terrain.decode(),art.decode()]).then(()=>city.load(()=>{ready=true;draw(msg)},fail)).catch(fail)
 }
 function record(next){
  if(JSON.stringify(next)===JSON.stringify(d.plan))return;
  d.history.push(d.plan);if(d.history.length>32)d.history.shift();
  d.plan=next
 }
 function point(e){
  const r=canvas.getBoundingClientRect();return [(e.clientX-r.left)*1000/r.width,(e.clientY-r.top)*1000/r.height]
 }
 function target(x,y){
  const plots=C.havenLayout(L,d.plan).plots;
  for(let i=d.plan.length-1;i>=0;i--){
   const [a,b,k]=d.plan[i],h=i<10?plots[i][2]:C.havenSizes[k];
   if(Math.abs(x-a)<h*.49+4&&y>b-h&&y<=b+14)return i
  }
  return null
 }
 function propose(x,y){
  const plan=d.plan.slice(),index=d.pick??plan.length;
  const a=Math.round(x/25)*25,b=Math.round(y/25)*25;
  if(d.tool==='4'&&drag.last){
   const [u,v]=drag.last,steps=Math.max(Math.abs(a-u),Math.abs(b-v))/25;
   for(let j=1;j<steps;j++){
    const m=u+Math.round((a-u)*j/steps/25)*25,n=v+Math.round((b-v)*j/steps/25)*25;
    if(!plan.some(t=>t[0]===m&&t[1]===n))plan.push([m,n,4,0])
   }
  }
  if(d.tool==='4'&&plan.some(t=>t[0]===a&&t[1]===b&&t[2]===4))return;
  plan[index===d.plan.length?plan.length:index]=[a,b,...(d.pick==null?[+d.tool,d.flip]:d.plan[index].slice(2))];
  const error=C.planError(plan,false);preview={index:d.pick??plan.length-1,plan,error};
  if(!error&&d.tool==='4'){drag.last=[a,b];d.plan=plan}
  draw(errors[error]||'ปล่อยเพื่อวาง')
 }
 q('.gdMap').onpointerdown=e=>{
  if(!ready||H.busy||drag)return;
  const [x,y]=point(e),i=target(x,y);if(x<0||y<0||x>1000||y>1000)return;
  if(d.tool==='erase'){
   if(i>=10)record(d.plan.filter((_,j)=>j!==i));draw();return
  }
  if(d.tool==='move'&&i!=null){
   if(i===6){d.pick=null;draw(errors.gateFixed);return}
   d.pick=i;draw()
  }
  if(d.tool==='move'&&d.pick==null)return;
  drag={id:e.pointerId,x,y,select:d.tool==='move'&&i!=null,before:d.plan};
  e.currentTarget.setPointerCapture(e.pointerId);
  if(!drag.select)propose(x,y)
 };
 q('.gdMap').onpointermove=e=>{
  if(!drag||drag.id!==e.pointerId)return;
  const [x,y]=point(e);
  if(drag.select&&Math.hypot(x-drag.x,y-drag.y)<10)return;
  propose(x,y)
 };
 function finish(e){
  if(!drag||drag.id!==e.pointerId)return;
  const error=preview?.error,next=d.plan;d.plan=drag.before;
  if(e.type==='pointerup'&&preview){
   if(d.tool==='4')record(next);
   else if(!error){record(preview.plan);d.pick=null}
  }
  drag=preview=null;draw(errors[error])
 }
 q('.gdMap').onpointerup=q('.gdMap').onpointercancel=q('.gdMap').onlostpointercapture=finish;
 root.onclick=e=>{
  if(e.target.closest('[data-action=site]')){p.edit=null;return}
  const k=e.target.closest('button')?.dataset.garden;if(!k||H.busy||drag)return;
  if(k==='retry')return load();
  if(k==='exit'){p.edit=null;hqView();return}
  if(k==='save'){
   const err=C.planError(d.plan);if(err)return draw(errors[err]);
   return hqOrder('landscape',d.plan)
  }
  if(k==='undo'){d.plan=d.history.pop()||d.plan;d.pick=null}
  else if(k==='flip'){
   if(d.pick>=10)record(d.plan.map((a,i)=>i===d.pick?[...a.slice(0,3),1-a[3]]:a));
   else d.flip=1-d.flip
  }else{d.tool=k;d.pick=null}
  draw()
 };
 draw(msg||'กำลังเปิดผังเมือง…');load()
}
exports.source=()=>gardenItem.toString()+'\n'+gardenEdit.toString()+'\n';
exports.css=`<style>
#ov #hq #town.haven.garden{display:flex;background:radial-gradient(#21484b,#0d1b28);align-items:center}
#town .gdTop,#town .gdKit{display:flex;justify-content:center;align-items:center;flex-wrap:wrap;gap:5px;padding:8px 4px}
#town .gdTop strong{font-size:16px;color:#f5d695;margin-right:6px}
#ov #hq #town.garden button{padding:7px 9px!important;font-size:13px!important;min-height:36px}
#ov #hq #town.garden button[aria-pressed=true],#ov #hq #town.garden button[data-garden=save]{background:linear-gradient(#ffe3a5,#cf913f)!important;color:#37210a!important}
#town .gdMap{min-height:0;flex:1;width:100%;display:grid;place-items:center;container-type:size}
#ov #hq #town.haven.garden canvas{position:relative;z-index:1;width:min(100cqw,100cqh)!important;height:min(100cqw,100cqh)!important;box-shadow:0 0 28px #0007}
#town .gdStatus{font-size:13px;padding:5px;color:#ffdf99;text-align:center}
#town .gdKit{max-width:660px;padding-bottom:max(10px,env(safe-area-inset-bottom))}
#ov #hq #town .hvTools [data-hv=edit]{position:absolute;right:0;top:48px;background:#234738!important}
@media(max-height:500px) and (min-width:600px){
 #ov #hq #town.haven.garden{display:grid;grid-template-columns:1fr 200px;grid-template-rows:auto 1fr auto}
 #town .gdMap{grid-column:1;grid-row:1/4;height:100%}
 #town .gdKit,#town .gdStatus,#town .gdTop{grid-column:2}
}
</style>`;
