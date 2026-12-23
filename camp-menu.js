'use strict';
function campEmblem(n){
 const pos=v=>(100*v/3).toFixed(3)+'%';
 return '<i class="campEmblem" aria-hidden="true" style="background-position:'+pos(n%4)+' '+pos(n>>2)+'"></i>'
}
function havenMenu(view,btn,guest,root){
 const c=view.camp,v=Commander.villageInfo(c),L=c.levels,guard=view.guard;
 const local=(k,s)=>'<button data-hv="'+k+'">'+s+'</button>';
 const group=(title,items)=>'<div class="hmTitle">'+title+'</div><div class="hmGrid">'+items.join('')+'</div>';
 const tab=(i,name)=>btn('tab',name,i);
 const door=Commander.buildings.map((n,i)=>'<button data-go="'+i+'"><canvas width="100" height="94"></canvas><span>'+n+'<small>'+(!L[i]?'สร้างใหม่':c.ruins&(1<<i)?'ต้องซ่อม':'Lv. '+L[i])+'</small></span></button>').join('');
 const menu=document.createElement('div');menu.className='craftShade hmShade';
 menu.innerHTML='<div class="craftCard" role="dialog" aria-label="เมนูค่าย"><div class="craftHead"><strong>ค่ายของฉัน<small>ศาลากลาง Lv. '+L[0]+'</small></strong><button data-hv="cancelMenu" aria-label="ปิดเมนูค่าย">×</button></div>'+
 '<div class="hmStats"><span>'+campEmblem(12)+'<b class="hcAlt">ทอง </b>'+me.gold.toLocaleString('en-US')+'</span><span>'+campEmblem(3)+'<b class="hcAlt">คน </b>'+c.people.count+'/'+v.space+'</span><span>'+campEmblem(15)+'<b class="hcAlt">อาหาร </b>'+v.food+'</span><span>ขวัญ '+c.people.mood+'%</span></div>'+
 '<div class="hmTabs"><button data-hv="actions" aria-pressed="true">จัดการ</button><button data-hv="places" aria-pressed="false">ไปอาคาร</button></div>'+
 '<div class="hmActions">'+
 (guest<0?'':'<button class="hmEvent" data-hv="find"><b>!</b> '+havenGuests[guest]+' · ประตูใต้ <span>›</span></button>')+
 group('ค่าย',[tab(0,'ภาพรวม'),tab(6,c.ruins?'ซ่อมอาคาร':'ก่อสร้าง'),local('edit','จัดผังค่าย'),tab(9,'ชาวบ้าน'+(c.people.waiting?' •':''))])+
 group('ฮีโร่',[tab(1,'จ้างฮีโร่'),tab(2,'จัดทีม'),tab(4,'อุปกรณ์'),tab(3,'ผจญภัย')])+
 group('ภารกิจ',[local('battle',guard.pending?'ป้องกัน •':'ป้องกันค่าย'),local('hunt',view.patrol?'ติดตามทีม':'ล่านอกค่าย'),tab(8,view.vault.run?'สำรวจต่อ':'ล่าสมบัติ'),tab(7,'บอสสัปดาห์')])+
 '</div><div class="hmPlaces" hidden>'+door+'</div></div>';
 menu.querySelectorAll('.hmGrid button').forEach((b,i)=>b.insertAdjacentHTML('afterbegin',campEmblem(i)));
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
 const hq=$('hq'),tab=HeroCamp.tab;
 const header=hq.querySelector('header');
 hq.classList.add('campPage');
 hq.dataset.page=tab;
 const icon=[0,4,5,7,6,8,1,11,10,3][tab];
 if(header){
  header.style.setProperty('--scene',['0%','33.333%','33.333%','66.667%','33.333%','100%','0%','100%','66.667%','0%'][tab]);
  header.innerHTML=campEmblem(icon)+'<div><small>ค่ายของฉัน · Lv. '+me.hq.camp.levels[0]+'</small><strong>'+(pick.selectedOptions[0]?.textContent||'ค่ายของฉัน')+'</strong></div>'+
   '<div class="campPurse">ฮีโร่ '+Object.keys(me.hq.xp).length+'/30<b>'+campEmblem(12)+me.gold.toLocaleString('en-US')+'</b></div>'
 }
 if(tab===6){
  const box=hq.querySelector('.vBox'),i=+HeroCamp.site;
  if(box&&Commander.buildings[i]){
   const art=document.createElement('canvas');art.width=200;art.height=180;art.className='campModel';
   art.setAttribute('aria-hidden','true');box.prepend(art);
   city.load(()=>{if(art.isConnected)city.draw(art.getContext('2d'),i,me.hq.camp.levels[0],100,172,160)},()=>{})
  }
 }
 if(pick.selectedIndex>=0)pick.selectedOptions[0].textContent='เปลี่ยนโหมด';
 const icons=(selector,list)=>hq.querySelectorAll(selector).forEach((b,i)=>{
  if(list[i]!==undefined)b.insertAdjacentHTML('afterbegin',campEmblem(list[i]))
 });
 if(tab===0)icons('.cmGrid .cmBox>.cmLine:first-child strong,.cmGrid label',[15,1]);
 if(tab===9)hq.querySelectorAll('.villageJob>div:first-child').forEach((el,i)=>{
  if(el.firstChild?.nodeType===3)el.firstChild.textContent=el.firstChild.textContent.replace(/^\S+\s+/,'');
  el.insertAdjacentHTML('afterbegin',campEmblem([15,13,14][i]))
 });
 back.textContent='‹ กลับค่าย';nav.classList.add('hmNav');nav.append(pick)
}
exports.source=()=>campEmblem.toString()+'\n'+havenMenu.toString()+'\n'+havenNav.toString()+'\n';
exports.css=require('./camp-style');
