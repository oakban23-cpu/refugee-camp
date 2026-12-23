'use strict';
function roomPanel(view,i,btn,msg){
 const C=Commander,c=view.camp,now=hqNow(),shop=C.workshops.findIndex(w=>w.site===i);
 if(shop>=0){
  const job=c.shops.jobs[shop];
  HeroCamp.craftTick=job&&job.end>now?job.end:0;
  return shopPanel(view,shop,btn,now,me.gold,msg,true)
 }
 const line=(title,controls)=>'<div class="craftLine"><div>'+title+'</div><div>'+controls+'</div></div>';
 let body='';
 if(i===0){
  for(const [id,r] of C.market.entries()){
   body+=line(r.name+' × '+r.qty+'<small>มีอยู่ '+c[r.key]+'</small>',
    btn('buySupply','ซื้อ '+r.buy+' ทอง',id,me.gold<r.buy||c[r.key]+r.qty>999999,'gold')+
    btn('sellSupply','ขาย '+r.sell+' ทอง',id,c[r.key]<r.qty||me.gold+r.sell>999999999))
  }
  body+=btn('tab','บริหารค่าย',0)
 }
 if(i===2)body+=btn('tab','จัดสรรชาวบ้าน',9);
 if(i===4)body+=btn('tab','จัดทีม',2)+btn('tab','ฝึกฮีโร่',0);
 if(i===8)body+=line('ไม้ '+c.reserve*2+' · หิน '+c.reserve,btn('harvest','เก็บผลผลิต',0,!c.reserve,'gold'));
 if(i===9){
  for(const [who,pay,op] of [['ฮีโร่',C.workStatus(view,now),'collectWork'],['ชาวบ้าน',C.villageInfo(c),'villageTake']]){
   body+=line(who+'<small>ไม้ '+pay.wood+' · หิน '+pay.stone+'</small>',btn(op,'รับผลผลิต',0,!pay.wood&&!pay.stone,'gold'))
  }
 }
 return '<div class="craftShade"><div class="craftCard" role="dialog"><div class="craftHead"><strong>'+C.buildings[i]+' · Lv. '+c.levels[i]+'</strong><button data-hv="close">ปิด</button></div>'+
 '<small>ไม้ '+c.wood+' · หิน '+c.stone+' · ทอง '+me.gold.toLocaleString('en-US')+'</small><div role="status">'+(msg||'')+'</div>'+body+btn('site','ดูอาคาร / อัปเกรด',i)+'</div></div>'
}
function drawRoom(ctx,art,p,t){
 const k=[0,1,1,3,2,2,0,3,1,0][p.id],side=art.width/2;
 ctx.fillStyle='#14121e';ctx.fillRect(-5000,-5000,10000,10000);
 ctx.drawImage(art,k%2*side,Math.floor(k/2)*side,side,side,0,0,500,500);
 const old=g;ctx.save();g=ctx;
 try{campFolk(250,132,{s:1.9,k:p.id%3,f:1,c:['#4360ac','#a13936','#805330','#8356ae'][k]},t)}
 finally{ctx.restore();g=old}
 ctx.textAlign='center';ctx.font='bold 12px system-ui';
 ctx.fillStyle='#131d30ee';ctx.beginPath();ctx.roundRect(195,154,110,23,8);ctx.fill();
 ctx.fillStyle='#ffe297';ctx.fillText(p.id===0?'ซื้อขาย · บริหาร':'แตะเคาน์เตอร์',250,170)
}
exports.source=()=>[roomPanel,drawRoom].map(f=>f.toString()).join('\n')+'\n';
