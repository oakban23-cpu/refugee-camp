'use strict';
function cityView(C){
 const atlas=[];
 // Source rectangles follow the painted silhouettes, including the wider command tents.
 const columns=[[0,270,506,750,989,1254],[0,267,520,735,984,1254]];
 const rows=[[0,245,492,745,995,1244],[26,249,486,724,956,1215]];
 function ready(){return atlas.length===2&&atlas.every(img=>img.naturalWidth&&img.complete)}
 function load(refresh,failed){
  if(ready()){if(failed)refresh();return}
  if(atlas.some(img=>img.complete&&!img.naturalWidth))atlas.length=0;
  if(!atlas.length)for(const suffix of ['a','b']){
   const img=new Image();atlas.push(img);img.src='/camp-eras-'+suffix+'.webp'
  }
  Promise.all(atlas.map(img=>img.decode())).then(refresh).catch(()=>failed?.())
 }
 function draw(g,i,level,x,y,height){
  const a=i<5?0:1,k=i%5,e=C.eraAt(level),col=columns[a],row=rows[a];
  const sx=col[k]+3,sy=row[e]+2,sw=col[k+1]-sx-3,sh=row[e+1]-sy-3;
  const w=height*sw/sh;
  g.drawImage(atlas[a],sx,sy,sw,sh,x-w/2,y-height,w,height)
 }
 function home(g,level){
  if(!ready())return false;
  for(const [i,x,h] of [[1,80,81],[0,240,101],[4,400,79]])draw(g,i,level,x,105,h);
  return true
 }
 function heading(lv,btn){
  const e=C.eraAt(lv),next=(e+1)*5;
  return '<div class="ctName"><div><strong>'+C.eras[e]+'</strong><small>ศาลากลาง Lv. '+lv+' / 20'+
   (e<4?' · ถัดไป '+C.eras[e+1]+' Lv. '+next:' · ยุคสูงสุด')+'</small></div>'+btn('site','ศาลากลาง',0)+'</div>'+
   '<div class="ctSteps">'+C.eras.map((name,i)=>'<span class="'+(i===e?'current':i<e?'done':'')+'" title="'+name+'">Lv. '+(i*5||1)+'</span>').join('')+'</div>'
 }
 function toolbar(){
  return '<div class="ctTools"><small>ลากเพื่อเลื่อน · แตะป้ายเพื่อเลือก</small><button data-zoom="-" aria-label="ย่อแผนที่">−</button><button data-zoom="reset" aria-label="คืนขนาดแผนที่">100%</button><button data-zoom="+" aria-label="ขยายแผนที่">＋</button></div>'
 }
 const clamp=(n,lo,hi)=>Math.min(hi,Math.max(lo,n));
 // Translation in viewport units keeps the same district in view on resize.
 function transform(p,zoom,fx=.5,fy=.5,dx=0,dy=0){
  const z=clamp(zoom,1,3);
  p.x=clamp(fx-(fx-p.x)*z/p.z+dx,1-z,0);
  p.y=clamp(fy-(fy-p.y)*z/p.z+dy,1-z,0);p.z=z
 }
 function bind(cv,state){
  const layer=cv.parentElement,box=layer?.parentElement;if(!box)return;
  const p=state.camera??={x:0,y:0,z:1},buttons=box.previousElementSibling.querySelectorAll('[data-zoom]');
  const pointers=new Map();let moved=false;
  function paint(){
   layer.style.transform='translate('+p.x*100+'%,'+p.y*100+'%) scale('+p.z+')';
   box.style.cursor=p.z>1?'grab':'default';
   for(const b of buttons){
    const op=b.dataset.zoom;
    if(op==='reset')b.textContent=Math.round(p.z*100)+'%';
    b.disabled=op==='-'?p.z<=1:op==='+'?p.z>=3:false;
   }
  }
  for(const b of buttons)b.onclick=()=>{const op=b.dataset.zoom;transform(p,op==='reset'?1:p.z+(op==='+'?.5:-.5));paint()};
  box.onwheel=e=>{
   if(e.ctrlKey||!e.deltaY)return;
   const r=box.getBoundingClientRect(),z=clamp(p.z-Math.sign(e.deltaY)*.25,1,3);
   if(z===p.z)return;
   e.preventDefault();transform(p,z,(e.clientX-r.left)/r.width,(e.clientY-r.top)/r.height);paint()
  };
  box.onpointerdown=e=>{
   if(e.button!==0||pointers.size>=2)return;
   if(!pointers.size)moved=false;
   pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
   if(pointers.size===2)moved=true
  };
  box.onpointermove=e=>{
   const a=pointers.get(e.pointerId);if(!a)return;
   const dx=e.clientX-a.x,dy=e.clientY-a.y;
   if(!moved&&Math.hypot(dx,dy)<5)return;
   moved=true;box.setPointerCapture(e.pointerId);
   const r=box.getBoundingClientRect(),b=[...pointers.values()].find(v=>v!==a);
   if(b){
    const ratio=Math.hypot(e.clientX-b.x,e.clientY-b.y)/Math.max(1,Math.hypot(a.x-b.x,a.y-b.y));
    transform(p,p.z*ratio,((a.x+b.x)/2-r.left)/r.width,((a.y+b.y)/2-r.top)/r.height,dx/(2*r.width),dy/(2*r.height))
   }else transform(p,p.z,.5,.5,dx/r.width,dy/r.height);
   a.x=e.clientX;a.y=e.clientY;paint()
  };
  box.onpointerup=box.onpointercancel=e=>pointers.delete(e.pointerId);
  box.addEventListener('click',e=>{if(moved&&e.detail){e.preventDefault();e.stopPropagation()}},true);
  paint()
 }
 function wall(g,lv){
  const era=C.eraAt(lv);
  if(!era)return;
  g.save();
  for(const x of [0,292]){
   const wood=era===1;
   const palette=[null,['#5c3622','#a55e35','#e3ad67'],['#343446','#777a91','#b2b7c3'],['#495979','#a6b4d0','#f1f3ff'],['#72502d','#d19b40','#fff2a5']][era];
   const [dark,base,light]=palette;
   g.fillStyle='#20201c55';g.fillRect(x,351,228,6);
   g.fillStyle=dark;g.fillRect(x,337,228,16);
   if(wood){
    for(let dx=0;dx<228;dx+=6){
     g.fillStyle=base;g.beginPath();g.moveTo(x+dx,351);g.lineTo(x+dx,338);g.lineTo(x+dx+2.5,333);g.lineTo(x+dx+5,338);g.lineTo(x+dx+5,351);g.fill();
     g.fillStyle=light;g.fillRect(x+dx,338,1,12)
    }
    g.fillStyle=dark;g.fillRect(x,342,228,2);g.fillRect(x,348,228,2)
   }else{
    for(let row=0;row<3;row++)for(let dx=0;dx<228;dx+=12){
     g.fillStyle=base;g.fillRect(x+dx+row%2*3,338+row*5,11,4)
    }
    for(let dx=0;dx<228;dx+=12){
     g.fillStyle=dark;g.fillRect(x+dx,331,8,7);
     g.fillStyle=base;g.fillRect(x+dx,331,7,5);
     g.fillStyle=light;g.fillRect(x+dx,331,8,2)
    }
    g.fillStyle=light;g.fillRect(x,337,228,1)
   }
  }
  g.restore()
 }
 function effects(g,lv,t,small){
  if(lv<15)return;
  g.save();g.lineWidth=1;
  for(const x of small?[157,315]:[165,355]){
   g.save();g.translate(x,small?75:183);
   g.fillStyle='#694229';g.fillRect(-1,-29,2,29);
   const tip=15+2*Math.sin(t*3+x);
   g.beginPath();g.moveTo(0,-29);g.lineTo(tip,-27);g.lineTo(tip-4,-23);g.lineTo(tip,-18);g.lineTo(0,-19);g.closePath();
   g.fillStyle=lv===20?'#137478':'#bc243a';g.fill();g.strokeStyle='#ffda84';g.stroke();g.restore()
  }
  if(lv===20&&!small){
   g.save();g.translate(260,213);
   for(const [y,w,c] of [[2,19,'#76502b'],[0,19,'#ffdb73'],[-1,16,'#29b9cc'],[-4,6,'#f4e5a3']]){
    g.fillStyle=c;g.beginPath();g.ellipse(0,y,w,w*.38,0,0,Math.PI*2);g.fill()
   }
   g.shadowColor='#57ffff';g.shadowBlur=6;g.fillStyle='#b9ffff';
   for(let j=0;j<22;j++){
    const u=(t*.84+j/11)%1;
    g.beginPath();g.arc((j%2?1:-1)*u*14,-5-52*u*(1-u),1,0,7);g.fill()
   }
   g.restore();
   // A small wyvern patrol above the rooftops. Wings beat around the shoulders.
   const x=((t*29)%660)-70,y=56+Math.sin(t*.75)*19;
   g.translate(x,y);g.rotate(.12*Math.cos(t*.75));g.scale(.86,.86);
   g.shadowOffsetY=10;g.shadowColor='#16132065';g.shadowBlur=9;
   g.strokeStyle='#402335';g.lineWidth=1.2;g.fillStyle='#b45332';
   for(const side of [-1,1]){
    const flap=.58+.39*Math.sin(t*5);
    g.save();g.scale(1,flap*side);
    const wing=g.createLinearGradient(0,1,0,34);wing.addColorStop(0,'#3a172a');wing.addColorStop(.65,'#b13b28');wing.addColorStop(1,'#ffb545');g.fillStyle=wing;
    g.beginPath();g.moveTo(6,0);g.quadraticCurveTo(21,22,8,38);
    g.quadraticCurveTo(5,31,-6,33);g.quadraticCurveTo(-8,25,-23,26);g.quadraticCurveTo(-15,22,-22,14);
    g.quadraticCurveTo(-8,16,-5,0);g.closePath();g.fill();g.stroke();
    g.shadowColor='transparent';g.strokeStyle='#ffcb70';g.lineWidth=.9;
    for(const [a,b] of [[7,37],[-6,33],[-23,26],[-22,14],[-9,6]]){
     g.beginPath();g.moveTo(6,1);g.lineTo(10,20);g.lineTo(a,b);g.stroke()
    }
    g.restore()
   }
   g.shadowColor='transparent';
   g.beginPath();g.moveTo(-51,9*Math.sin(t*3));g.bezierCurveTo(-31,5*Math.cos(t*3),-24,-5,-4,-5);
   g.lineTo(13,-3);g.lineTo(13,-9);g.lineTo(23,-4);g.lineTo(30,0);g.lineTo(17,4);
   g.quadraticCurveTo(0,9,-14,2);g.closePath();g.fillStyle='#834332';g.fill();g.stroke();
   for(let k=-19;k<=12;k+=4){
    g.fillStyle='#e9a13c';g.beginPath();g.moveTo(k,-2);g.lineTo(k-4,0);g.lineTo(k,2);g.fill()
   }
   g.fillStyle='#ffef85';g.fillRect(21,-3,3,2);g.fillRect(21,2,3,2)
  }
  g.restore()
 }
 return {ready,load,draw,home,heading,toolbar,bind,transform,effects,wall}
}
module.exports={cityView,source:()=>cityView.toString()+'\n',css:`<style>
#hq .ctName,#hq .ctTools,#hq .ctSteps{display:flex;align-items:center;gap:6px}
#hq .ctName{justify-content:space-between;background:linear-gradient(115deg,#263944,#182439);padding:10px 12px;border-radius:12px 12px 0 0;border:1px solid #837450}
#hq .ctName strong{font-size:18px;color:#ffda89}
#hq .ctName button,#hq .ctTools button{width:auto;flex:none;padding:6px 10px!important}
#hq .ctTools{justify-content:flex-end;margin:6px 0}
#hq .ctTools small{margin-right:auto}
#hq .ctSteps{gap:2px;margin-bottom:8px}
#hq .ctSteps span{flex:1;text-align:center;background:#273248;color:#c3cada;padding:4px 0;font-size:12px;border-radius:0 0 5px 5px}
#hq .ctSteps .current{background:#efc478;color:#392519;font-weight:bold}
#hq .ctSteps .done{background:#266459;color:#d2ffdf}
#hq .vMap{touch-action:none;user-select:none}
#hq .ctLayer{width:100%;height:100%;position:absolute;inset:0;transform-origin:0 0}
#hq .ctLayer canvas{width:100%;height:100%;display:block}
#hq .vMap .ctLayer button.vSite:not([data-id="6"]) span{top:auto;bottom:3%}
</style>`,hooks:()=>[
 ['const hqNow=','const city=cityView(Commander);\nconst hqNow='],
 ["if(hd)for(let i=0;i<5;i++)cpSpr(g,'FENCE_STONE_H',52+104*i,355,111);","city.wall(g,levels[0]);"],
 ['full=n>=5,blocked=', 'full=n>=C.buildingCap(i),blocked='],
 ["'อาคารอื่นอัปได้ถึงระดับ '+l+", "C.eras[C.eraAt(l)]+' · คลังเสริม +'+C.cityStorage(l)+' มัด · อาคารอื่นสูงสุด Lv. '+Math.min(5,l)+"],
 ["'เก็บผลผลิตฟาร์มได้ '+(8+l*6)", "'เก็บผลผลิตฟาร์มได้ '+(8+l*6+C.cityStorage(levels[0]))"],
 ["const home='<div class=\"hqscene\">", "const home=(tab===0?city.heading(levels[0],btn):'')+'<div class=\"hqscene\">"],
 ["campControls()+'<div class=\"vMap\"><canvas", "city.heading(levels[0],btn)+campControls()+city.toolbar()+'<div class=\"vMap\"><div class=\"ctLayer\"><canvas"],
 ["(levels[j]||'＋')+'</span></button>').join('')+'</div>'","(levels[j]||'＋')+'</span></button>').join('')+'</div></div>'"],
 ["hqDistrict($('district'),levels);","city.bind($('district'),HeroCamp);hqDistrict($('district'),levels,HeroCamp.ruins);"],
 ["if(campHD()){","if(!city.home(g,me.hq.camp.levels[0])&&campHD()){"],
 ["}else{cpStall(80,90,", "}else if(!city.ready()){cpStall(80,90,"],
 ['scale=(.84+n*.065)', 'scale=(.84+Math.min(n,5)*.065)'],
 ['if(i===7){g.scale(1.12,.79);','if(city.ready()){city.draw(g,i,levels[0],0,1,i===0?78:i===6?52:70)}else if(i===7){g.scale(1.12,.79);'],
 ['bg.height=cv.height;bg.getContext(\'2d\').drawImage(cv,0,0);',`bg.height=cv.height;bg.getContext('2d').drawImage(cv,0,0);
 city.load(()=>{
  if(!cv.isConnected||me.hq!==s||!hqActive())return;
  cv.width=cv.width;
  if(small)hqScene();else hqDistrict(cv,s.camp.levels,HeroCamp.ruins);
  bg.getContext('2d').drawImage(cv,0,0)
 });`],
 ['if(!small)campBuildFx(ms/1000)','city.effects(g,lv[0],t,small);if(!small)campBuildFx(ms/1000)']
]};
