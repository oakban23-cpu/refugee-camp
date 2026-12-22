// Shared by the equipment preview, field character and combat renderer.
function eclipseRegalia(){
 // Peers receive only the five visual flags, never the contents of a bag.
 const slots=['w','a','c','h','b'],peerLooks=new Map();
 function mask(eq){return slots.reduce((bits,k,i)=>eq?.[k]?.ss===7?bits|(1<<i):bits,0)}
 function peer(bits){
  bits&=31;if(!bits)return null;
  if(!peerLooks.has(bits)){
   const eq={};slots.forEach((k,i)=>{if(bits&(1<<i))eq[k]={ss:7,sl:k,r:6,u:0}});
   peerLooks.set(bits,eq)
  }
  return peerLooks.get(bits)
 }
 const info={n:'ชุดจักรพรรดิคราสนิรันดร์',c:'#ff7651',pn:{w:'ศาสตราผ่าสุริยัน',a:'เกราะปีกเพลิงทมิฬ',h:'มงกุฎกลืนตะวัน',c:'ตราคราสนิรันดร์',b:'รองเท้าย่ำดาวดับ'},
 b:[[2,{fd:.07},'ดาเมจสุดท้าย +7%'],[3,{cr:.08,hp:.14,red:.05},'คริติคอล +8% · HP +14% · ลดดาเมจที่ได้รับ 5%'],[5,{fd:.05,ls:.03},'พิพากษาสุริยคราส · ทุก 3 วิเมื่อโจมตี ฟันวงกว้างรอบเป้า 650% ฟื้น HP 4% · ดาเมจสุดท้าย +5% · ดูดเลือด +3%']]};
 // Dedicated inventory textures are available even before the legacy atlas loads.
 function iconURL(sl){return slots.includes(sl)?'/hd-eclipse-'+sl+'-v1.webp':null}
 function icon(sl,size,u=0,cell=false){
  const src=iconURL(sl);if(!src)return '';
  const level=itUpLv(u),border=level?'outline:'+level+'px solid '+ITUPC[level]+';outline-offset:-'+level+'px;':'';
  const align=cell?'display:block;margin:auto;':'vertical-align:middle;';
  return '<img src="'+src+'" alt="'+info.pn[sl]+'" draggable="false" style="width:'+size+'px;height:'+size+'px;pointer-events:none;border-radius:12%;'+align+border+'">';
 }
 function cost(sl){return sl==='w'?{rs:40,ec:80,hr:3,g:1800000}:{rs:24,ec:50,hr:2,g:1200000}}
 const can=c=>me.bag.length<MAXBAG&&Object.keys(c).every(k=>(k==='g'?me.gold:me.mat?.[k]||0)>=c[k]);
 function forge(sl){
  if(curMap!==1||!SLOTS.includes(sl))return;
  const c=cost(sl);if(!can(c))return smithUI(me.bag.length>=MAXBAG?'กระเป๋าเต็ม':'วัตถุดิบหรือทองไม่พอ');
  const item=makeCosmicSet(7,sl,23);
  for(const k of ['rs','ec','hr'])me.mat[k]-=c[k];
  me.gold-=c.g;me.bag.push(item);me.stt.leg=1;writeSave();sfx('lvl');smithUI('สร้าง '+info.pn[sl]+' สำเร็จ · ล็อกไว้ในกระเป๋าแล้ว')
 }
 function shop(){
  const m=me.mat||{};
  return '<div class="card" style="background:linear-gradient(140deg,#281128,#10101e);color:#ffecca;border:1px solid #e89953"><b style="color:#ffc477">☀ '+info.n+' · Cosmic Lv 23</b><div>ยางรากทอง '+(m.rs||0)+' · เศษคราส '+(m.ec||0)+' · หัวใจห้วงลึก '+(m.hr||0)+'</div>'+setHtml(7)+'<div class="bt" style="flex-wrap:wrap">'+SLOTS.map(sl=>{const c=cost(sl);return '<button data-setc="7:'+sl+'" '+(can(c)?'':'disabled')+'>'+itSetIco(7,sl)+' '+info.pn[sl]+'<br><small>🍯 '+c.rs+' · 🌑 '+c.ec+' · 💠 '+c.hr+' · '+c.g.toLocaleString()+' ทอง</small></button>'}).join('')+'</div></div>'
 }
 const gold='#ffca72',red='#ff5127',dark='#170f24',white='#fff3be';
 function poly(c,...a){g.beginPath();for(let i=0;i<a.length;i+=2)g.lineTo(a[i],a[i+1]);g.closePath();g.fillStyle=c;g.fill();g.strokeStyle='#130b1d';g.lineWidth=.5;g.stroke()}
 function jewel(x,y,s){poly(gold,x-s,y,x,y-s*1.4,x+s,y,x,y+s*1.4);poly('#d21d32',x-s*.68,y,x,y-s,x+s*.68,y,x,y+s);g.fillStyle=white;g.fillRect(x-.4,y-s*.65,.8,s*.75)}
 function mirror(fn){for(const side of [-1,1]){g.save();g.scale(side,1);fn();g.restore()}}
 function sun(x,y,r,t){
  g.save();g.translate(x,y);g.rotate(t*.45);
  const glow=g.createRadialGradient(0,0,r*.55,0,0,r*1.8);glow.addColorStop(0,'#ff3a0b');glow.addColorStop(1,'#ff250000');g.fillStyle=glow;g.beginPath();g.arc(0,0,r*1.8,0,7);g.fill();
  for(let j=0;j<16;j++){g.rotate(Math.PI/8);poly(j%2?red:gold,-1,-r,0,-r*(j%4?1.18:1.5),1,-r)}
  g.beginPath();g.arc(0,0,r,0,7);g.fillStyle='#0c071a';g.fill();g.strokeStyle=white;g.lineWidth=1;g.stroke();g.restore()
 }
 function wings(t){
  g.save();g.lineJoin='round';sun(0,-22,16,t);
  mirror(()=>{g.rotate(Math.sin(t*2.6)*.06);
   for(let i=3;i>=0;i--){const x=34-i*2,y=-37+i*14;
    poly(gold,4,-6,14,y*.46-2,x,y,x-5,y+11,12,0);
    poly(dark,6,-6,16,y*.46,x-1,y+3,x-6,y+10,11,0);
    poly('#85304a',10,-5,x-3,y+6,x-9,y+10);
    poly(red,11,-4,x-4,y+7,x-10,y+10);
   }
   jewel(16,-9,2.5)
  });g.restore()
 }
 function crown(hy){
  g.save();g.translate(.6,hy);
  poly(dark,-9,-1,-8,-7,-4,-10,0,-12,5,-9,8,-7,9,-1,4,-2,0,-1);
  mirror(()=>{
   poly(gold,0,-4,6,-7,13,-14,10,-3,8,4,5,-2,0,0);
   poly(dark,0,-3,7,-6,11,-10,8,0,5,-3,0,-1);
   poly(red,6,-5,10,-9,8,-5);
  });poly(gold,-4,-5,0,-16,4,-5,0,0);jewel(0,-6,3.2);g.restore()
 }
 function plate(){
  g.save();mirror(()=>{poly(gold,0,-6,11,-13,9,-4,5,-1,5,4,0,7);poly(dark,0,-5,10,-11,7,-4,4,-2,4,3,0,6);poly(red,0,2,7,-4,4,1,0,4)});jewel(0,-3,2.8);g.restore()
 }
 const blasts=[];
 function burst(m){if(CFGV.vfx){if(blasts.length>=3)blasts.shift();blasts.push({x:m.x,y:m.y,t:performance.now(),map:curMap})}}
 function draw(){
  const now=performance.now();
  for(let i=blasts.length-1;i>=0;i--){const b=blasts[i],p=(now-b.t)/740;
   if(p>=1||b.map!==curMap||!CFGV.vfx){blasts.splice(i,1);continue}
   g.save();g.translate(b.x,b.y);g.globalAlpha=1-p*p;
   g.strokeStyle=gold;g.lineWidth=3*(1-p);g.beginPath();g.ellipse(0,0,165*Math.min(1,.35+p*2),72*Math.min(1,.35+p*2),0,0,7);g.stroke();
   sun(0,-54-p*20,21+6*p,p*3);
   mirror(()=>{poly(red,-64,26,5,-18,100,-103,12,-12);poly(white,-52,18,5,-16,90,-94,8,-14)});
   g.restore()
  }
 }
 return {mask,peer,info,iconURL,icon,forge,shop,wings,crown,plate,burst,draw,sun}
}
module.exports=eclipseRegalia;
