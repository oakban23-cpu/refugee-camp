'use strict';
function havenMenu(view,btn,guest,root){
 const c=view.camp,v=Commander.villageInfo(c),L=c.levels,guard=view.guard;
 const local=(k,s)=>'<button data-hv="'+k+'">'+s+'</button>';
 const group=(title,items)=>'<div class="hmTitle">'+title+'</div><div class="hmGrid">'+items.join('')+'</div>';
 const tab=(i,name)=>btn('tab',name,i);
 const door=Commander.buildings.map((n,i)=>'<button data-go="'+i+'"><canvas width="100" height="94"></canvas><span>'+n+'<small>'+(!L[i]?'สร้างใหม่':c.ruins&(1<<i)?'ต้องซ่อม':'Lv. '+L[i])+'</small></span></button>').join('');
 const menu=document.createElement('div');menu.className='craftShade hmShade';
 menu.innerHTML='<div class="craftCard" role="dialog" aria-label="เมนูค่าย"><div class="craftHead"><strong>ค่ายของฉัน · Lv. '+L[0]+'</strong><button data-hv="cancelMenu">ปิด</button></div>'+
 '<div class="hmStats">ทอง '+me.gold.toLocaleString('en-US')+'　คน '+c.people.count+'/'+v.space+'　อาหาร '+v.food+'　ขวัญ '+c.people.mood+'%</div>'+
 '<div class="hmTabs"><button data-hv="actions" aria-pressed="true">จัดการ</button><button data-hv="places" aria-pressed="false">ไปอาคาร</button></div>'+
 '<div class="hmActions">'+
 (guest<0?'':'<button class="hmEvent" data-hv="find">⚑　'+havenGuests[guest]+' · ประตูใต้　›</button>')+
 group('ค่าย',[tab(0,'ภาพรวม'),tab(6,c.ruins?'ซ่อมอาคาร':'ก่อสร้าง'),local('edit','จัดผังค่าย'),tab(9,'ชาวบ้าน'+(c.people.waiting?' •':''))])+
 group('ฮีโร่',[tab(1,'จ้างฮีโร่'),tab(2,'จัดทีม'),tab(4,'อุปกรณ์'),tab(3,'ผจญภัย')])+
 group('ภารกิจ',[local('battle',guard.pending?'ป้องกัน •':'ป้องกันค่าย'),local('hunt',view.patrol?'ติดตามทีม':'ล่านอกค่าย'),tab(8,view.vault.run?'สำรวจต่อ':'ล่าสมบัติ'),tab(7,'บอสสัปดาห์')])+
 '</div><div class="hmPlaces" hidden>'+door+'</div></div>';
 root.appendChild(menu);
 const paint=()=>{if(menu.isConnected)menu.querySelectorAll('[data-go]').forEach(b=>city.draw(b.firstChild.getContext('2d'),+b.dataset.go,L[0],50,90,78))};
 city.load(paint,()=>{});
 menu.querySelector('[data-hv=cancelMenu]').focus({preventScroll:true})
}
function havenNav(){
 if(!HeroCamp.visit||HeroCamp.town)return;
 const nav=$('hq').querySelector('nav');if(!nav)return;
 $('hq').querySelector('.hqscene')?.remove();
 const map=$('district')?.closest('.vMap');
 if(map){
  const selector=document.createElement('select');selector.className='hmSite';
  selector.setAttribute('aria-label','เลือกอาคาร');
  const buttons=[...map.querySelectorAll('[data-action=site]')];
  for(const b of buttons){
   const i=+b.dataset.id,level=me.hq.camp.levels[i];
   selector.add(new Option(Commander.buildings[i]+' · '+(level?'Lv. '+level:'ยังไม่ได้สร้าง'),i,false,i===HeroCamp.site))
  }
  selector.onchange=()=>{if(!HeroCamp.busy){HeroCamp.confirm=null;HeroCamp.site=+selector.value;hqView();$('hq').querySelector('.hmSite')?.focus({preventScroll:true})}};
  for(const el of $('hq').querySelectorAll('.ctTools,.vClimate'))el.remove();
  map.replaceWith(selector)
 }
 const back=nav.querySelector('[data-action=walk]');
 if(!back)return;
 const tabs=[...nav.querySelectorAll('[data-action=tab]')],pick=document.createElement('select');
 pick.setAttribute('aria-label','เลือกหน้าจัดการค่าย');
 for(const b of tabs){
  const option=new Option(b.textContent,b.dataset.id);option.selected=+b.dataset.id===HeroCamp.tab;pick.add(option);
  b.hidden=true
 }
 pick.onchange=()=>tabs.find(b=>b.dataset.id===pick.value)?.click();
 back.textContent='‹ กลับค่าย';nav.classList.add('hmNav');nav.append(pick)
}
exports.source=()=>havenMenu.toString()+'\n'+havenNav.toString()+'\n';
exports.css=`<style>
#hq nav.hmNav{display:grid;grid-template-columns:1fr 1.35fr;position:sticky;top:0;z-index:5;background:#151d30;padding:5px;border-radius:10px}
#hq nav.hmNav button[hidden]{display:none!important}
.hmSite{width:100%;margin:14px 0 6px}
.hmNav select,.hmSite{background:#263650;color:#ffdf9a;border-radius:9px;border:1px solid #bc9756;font:inherit;padding:6px;min-width:0}
#town .hmShade .craftCard{width:min(470px,100%);background:linear-gradient(160deg,#1f3745,#12212f 60%);padding:14px;scrollbar-width:thin}
#town .hmShade .craftHead{background:#1e3443;top:-14px}
#town .hmStats{font-size:12px;color:#e1e9e8;margin:5px 0 13px;text-align:center}
#town .hmTabs,#town .hmPlaces:not([hidden]){display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:7px}
#town .hmGrid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:6px}
#town .hmTitle{display:flex;align-items:center;gap:10px;margin:13px 0 6px;font-size:13px;color:#ebc786}
.hmTitle:after{content:'';flex:1;height:1px;background:#e9ca892f}
#ov #hq #town.haven .hmShade button{padding:9px 3px!important;border:1px solid #7a9eac61!important;background:#293e51!important;font-size:13px!important;min-height:44px;min-width:0}
#ov #hq #town.haven .hmShade .craftHead button{padding:5px 15px!important}
#ov #hq #town.haven .hmShade button[aria-pressed=true],#ov #hq #town.haven .hmShade button:hover{background:#24635d!important;border-color:#72c5a8!important}
#ov #hq #town.haven .hmShade .hmEvent{width:100%!important;margin-top:10px!important;background:#41382c!important;color:#ffe1a3!important;border-color:#af8956!important}
#town .hmPlaces{margin-top:12px}
#town .hmPlaces button{display:flex;align-items:center;text-align:left;gap:5px}
#ov #hq #town.haven .hmPlaces canvas{position:static;z-index:auto;width:42px!important;height:40px!important;touch-action:pan-y}
#town.haven .hmBar{position:absolute;top:max(10px,env(safe-area-inset-top));left:max(10px,env(safe-area-inset-left));right:max(10px,env(safe-area-inset-right));display:flex;gap:6px;justify-content:space-between;pointer-events:none;align-items:center}
#town.haven .hmBar>*{background:#0e222bea;border:1px solid #c9a86b;border-radius:14px;padding:7px 12px;font-size:13px;line-height:1.5;box-shadow:0 3px 9px #10182344}
#town.haven .hmBar strong{color:#ffe3a0}
#town.haven .hmBar small{color:#e0eee9}
#town.haven .hmBar button{pointer-events:auto}
#ov #hq #town.haven .hmBar button{font-size:13px!important;min-height:44px;padding:7px 10px!important}
#ov #hq #town.haven .hmBar [data-action]{margin-right:auto;background:#185147ed!important;border-color:#95cfb1!important}
#ov #hq #town.haven .hmOpen{position:absolute;right:max(15px,env(safe-area-inset-right));bottom:max(20px,env(safe-area-inset-bottom));background:linear-gradient(#fee4a0,#daab59)!important;border:1px solid #ffdfa2!important;color:#352410!important;font-size:16px!important;box-shadow:0 3px 0 #76512a,0 6px 14px #0005!important;min-height:48px;padding:10px 20px!important;border-radius:16px}
#town.haven .hmOpen em{display:inline-block;border-radius:50%;vertical-align:top;width:8px;height:8px;background:#ba3228;margin-left:6px}
#town.haven .hmOpen~.hvNear{bottom:calc(84px + env(safe-area-inset-bottom))}
#town.haven .hmToast{position:absolute;top:78px;left:50%;transform:translateX(-50%);text-align:center;border-radius:16px;background:#0d2329ef;color:#ffedae;padding:7px 16px;pointer-events:none;width:max-content;max-width:88%}
@media(max-width:370px){#town .hmGrid{grid-template-columns:repeat(2,1fr)}#town.haven .hmBar>*{padding:5px;font-size:12px}#town .hmPlaces button{flex-direction:column}}
#ov #hq #town.haven .hmBar button[data-action]{margin-right:auto!important}
#ov #hq #town.haven .hmBar [data-hv=exit]{margin-left:auto!important}
#ov #hq #town.haven .hmShade button[data-go]{justify-content:flex-start;padding-left:8px!important}
#ov #hq #town.haven .hmGrid button{border-color:#52677a!important}
#ov #hq #town.haven .hmGrid button:hover{border-color:#8fe2c6!important}
#ov #hq #town.haven .huntField canvas{position:static;z-index:auto}
#ov #hq #town.haven .hmShade .hmEvent{display:block}
#ov #hq #town.haven .hmBar [data-action]{margin-left:0!important}
#ov #hq #town.haven .hmBar{justify-content:flex-start}
#town.haven:has(.craftShade) .hmBar,#town.haven:has(.craftShade) .hmOpen,#town.haven:has(.craftShade) .hvNear,#town.haven:has(.craftShade) .hvStick{visibility:hidden}
@media(max-height:490px) and (min-width:600px){
#town .hmShade .craftCard{width:min(680px,100%);padding:8px 14px}
#town .hmShade .craftHead{float:left;top:0;position:static;gap:9px;padding:0}
#town .hmStats{float:right;margin-top:12px}
#town .hmTabs{clear:both;padding-top:5px}
#town .hmActions:not([hidden]){display:grid;grid-template-columns:1fr 1fr 1fr;gap:4px 8px}
#town .hmActions .hmTitle{grid-row:2;margin-top:3px}
#town .hmActions .hmGrid{grid-row:3;grid-template-columns:1fr 1fr}
#town .hmEvent{grid-column:1/-1}
#town .hmPlaces:not([hidden]){grid-template-columns:repeat(5,1fr)}
#ov #hq #town.haven .hmShade button{min-height:36px;padding:5px 2px!important}
}
</style>`;
