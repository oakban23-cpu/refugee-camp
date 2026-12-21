'use strict';

// Serialized into the game closure by the page composer, like gear-sets.js.
function gmClient(){
 const local=location.protocol==='file:'||['localhost','127.0.0.1','[::1]'].includes(location.hostname);
 let enabled=false,epoch=0,dialog=null,tab='player',total=0,start=0,hits=[];
 const tabs={player:'ตัวละคร',gear:'อุปกรณ์',items:'ของใช้',map:'แผนที่',fight:'บอสและเควส'};
 const stones=['s1','s2','s3','ps'],materials=['sc','hr','fe','sf','nt','ec','rs'];
 // Keep the normal save validator intact. Track GM changes across off/on in the same page.
 const budgets=new Map();
 function online(){return !!(srvAcc()&&ACC)}
 function budget(){
  const id=JSON.stringify([ACC.a,me.slot||me.cls]);
  if(!budgets.has(id))budgets.set(id,{gold:0,levels:0});
  return budgets.get(id);
 }
 const fmt=n=>Number(n).toLocaleString('en-US');
 function reset(){hits=[];start=performance.now();total=0}
 function damage(d){
  if(!enabled||!Number.isFinite(d)||d<=0)return;
  const now=Math.floor(performance.now()/100)*100;total+=d;
  while(hits.length&&hits[0].at<=now-10000)hits.shift();
  const last=hits[hits.length-1];
  if(last&&last.at===now)last.d+=d;
  else hits.push({at:now,d});
 }
 function stats(){
  const now=performance.now(),recent=hits.reduce((s,h)=>s+(now-h.at<10000?h.d:0),0);
  return 'DPS 10 วิ <b>'+fmt(Math.round(recent/10))+'</b> · เฉลี่ย <b>'+fmt(Math.round(total/Math.max(1,(now-start)/1000)))+'</b> · รวม '+fmt(Math.round(total));
 }
 setInterval(()=>{if(enabled&&!ov.hidden&&ov.dataset.k==='gm'&&$('gmdps'))$('gmdps').innerHTML=stats()},1000);
 function cancel(){
  epoch++;
  if(dialog){dialog.close();dialog.remove();dialog=null}
 }
 function set(on,quiet=false){
  cancel();enabled=on;
  if($('gmb'))$('gmb').hidden=!on;
  if(!on){
   gmGod=gmMp=false;tab='player';reset();
   if(ov.dataset.k==='gm'){ov.hidden=true;ov.dataset.k=''}
  }
  // A modified character must stay excluded from rankings after the panel is closed.
  if(!quiet)sysMsg(on?'🛠 เปิด GM แล้ว · เมนู → ระบบ → ทดสอบ GM':'🛠 ปิด GM แล้ว');
 }
 function signIn(){
  cancel();
  const id=epoch,box=dialog=document.createElement('dialog');
  box.className='gmLogin';box.setAttribute('aria-labelledby','gmTitle');
  box.innerHTML='<form autocomplete="off"><b id="gmTitle">ยืนยันสิทธิ์ GM</b><label>รหัสผู้ดูแล<input type="password" autocomplete="off" required autofocus></label><small role="status">รหัสจะไม่ถูกส่งเข้าแชท</small><div><button type="button">ยกเลิก</button><button type="submit">ยืนยัน</button></div></form>';
  const input=box.querySelector('input'),status=box.querySelector('small'),submit=box.querySelector('[type=submit]');
  box.querySelector('[type=button]').onclick=cancel;
  box.oncancel=e=>{e.preventDefault();cancel()};
  box.querySelector('form').onsubmit=async e=>{
   e.preventDefault();if(submit.disabled||epoch!==id)return;
   const key=input.value.trim();input.value='';if(!key)return;
   submit.disabled=true;status.textContent='กำลังตรวจสอบ…';
   try{
    const r=await fetch('/admin/gm',{method:'POST',headers:{'x-admin-key':key},cache:'no-store',redirect:'error',signal:AbortSignal.timeout(12000)});
    const data=await r.json();
    if(epoch!==id)return;
    if(r.ok&&data.gm===true){set(true);ui();return}
    status.textContent=r.status===429?'ลองอีกครั้งใน '+Math.max(1,Math.ceil((Number(data.wait)||600)/60))+' นาที':r.status===503?'เซิร์ฟเวอร์ยังไม่ได้ตั้งรหัส GM':r.status===401?'รหัสผู้ดูแลไม่ถูกต้อง':'ตรวจสอบสิทธิ์ไม่สำเร็จ';
   }catch{status.textContent='เชื่อมต่อไม่ได้ กรุณาลองอีกครั้ง'}
   if(epoch===id){submit.disabled=false;input.focus()}
  };
  document.body.appendChild(box);box.showModal();input.focus();
 }
 function chat(inp){
  const t=inp.value.trim().replace(/[\u0000-\u001f\u007f]/g,' ');
  if(!/^[/／]\s*gm/i.test(t)&&!/^gmmode(?:\s|$)/i.test(t))return false;
  inp.value='';
  if(/^\/gmmode\s+off$/i.test(t))set(false);
  else if(/^\/gmmode\s+on$/i.test(t)){
   if(enabled)ui();
   else if(local){set(true);ui()}
   else if(srvAcc()&&location.protocol==='https:')signIn();
   else sysMsg('🛠 ใช้ GM ผ่านหน้าเกม HTTPS หรือเครื่องทดสอบเท่านั้น');
  }else sysMsg('🛠 ใช้ /gmmode on หรือ /gmmode off เท่านั้น · อย่าใส่รหัสในแชท');
  return true;
 }
 reset();if(local)set(true,true);
 else if(!window.RFG_SRV){
  const id=epoch;
  gmLocalOk().then(ok=>{if(ok&&id===epoch)set(true,true)});
 }
 const B=(key,label,disabled=false)=>'<button type="button" data-gm="'+key+'"'+(disabled?' disabled':'')+'>'+label+'</button>';
 const group=(title,body)=>'<section class="card"><div class="cap">'+title+'</div><div class="gmGrid">'+body+'</div></section>';
 const opts=(key,label,list,value)=>'<label>'+label+'<select id="'+key+'">'+list.map(([v,t])=>'<option value="'+v+'"'+(String(v)===String(value)?' selected':'')+'>'+t+'</option>').join('')+'</select></label>';
 const range=(first,last,prefix)=>Array.from({length:last-first+1},(_,i)=>[i+first,prefix+(i+first)]);
 const setNames=()=>Object.keys(SETS).map(Number).sort((a,b)=>b-a);
 const mapIds=()=>Object.keys(WMN).map(Number).filter(id=>id>0&&MAPS[id]&&!MAPS[id].dg&&Number.isFinite(MAPS[id].sx)&&Number.isFinite(MAPS[id].sy));
 const protect=it=>gearSets.protectedItem(it);
 const capacity=()=>Math.max(0,MAXBAG-me.bag.length);
 const G={gmsl:'all',gmss:0,gmr:4,gmL:0,gmu:0,gmn:1};
 function equipment(){
  if(!G.gmL)G.gmL=ILMAX;
  const sets=setNames();
  return '<section class="card"><div class="cap">เสกอุปกรณ์ · ว่าง '+capacity()+' / '+MAXBAG+' ช่อง</div><div class="gmGrid">'+
   opts('gmss','ชุดเซ็ต',[[0,'อุปกรณ์ทั่วไป'],...sets.map(id=>[id,SETS[id].n])],G.gmss)+
   opts('gmsl','ตำแหน่ง',[['all','ครบ 5 ช่อง'],...SLOTS.map(s=>[s,SLN[s]])],G.gmsl)+
   opts('gmr','เกรด',RN.map((r,i)=>[i,r]),G.gmr)+opts('gmL','เลเวล',range(1,ILMAX,'Lv '),G.gmL)+
   opts('gmu','ตีบวก',range(0,UMAX,'+'),G.gmu)+opts('gmn','จำนวนต่อช่อง',[1,2,3,5].map(n=>[n,'× '+n]),G.gmn)+
   '</div><small id="gmPreview" role="status"></small>'+B('gi','เสกตามที่เลือก')+'</section>'+
   group('ชุดสำเร็จ 5 ชิ้น · +0',sets.map(id=>B('gs'+id,SETS[id].n,capacity()<5)).join('')+B('set','สุ่มหนึ่งเซ็ต',capacity()<5))+
   B('gclr','ล้างของทั่วไปในกระเป๋า',!me.bag.some(it=>!protect(it)));
 }
 function recipe(){
  const {gmsl:sl,gmss:ss,gmr:r,gmL:L,gmu:u,gmn:n}=G;
  if((sl!=='all'&&!SLOTS.includes(sl))||(ss!==0&&!setNames().includes(ss))||!RN[r]||!Number.isInteger(L)||L<1||L>ILMAX||!Number.isInteger(u)||u<0||u>UMAX||![1,2,3,5].includes(n))return null;
  const slots=sl==='all'?SLOTS:[sl],count=slots.length*n;
  const grade=ss?(ss===7?6:5):r;
  return {slots,count,ss,r:grade,L:ss?gearSets.levels[ss]:L,u:Math.min(u,tfCap({ss,r:grade}))};
 }
 function preview(){
  for(const key of Object.keys(G))G[key]=key==='gmsl'?$(key).value:+$(key).value;
  const p=recipe();
  $('gmr').disabled=$('gmL').disabled=!!G.gmss;
  $('gmPreview').textContent=p?RN[p.r].split(' · ')[0]+' Lv '+p.L+' +'+p.u+' · ใช้ '+p.count+' ช่อง'+(p.count>capacity()?' · พื้นที่ไม่พอ':''):'เลือกข้อมูลให้ครบ';
  ov.querySelector('[data-gm="gi"]').disabled=!p||p.count>capacity();
 }
 function allowed(k){
  const boss=mons.some(m=>m.t===3),field=!isDg()&&!MAPS[curMap].hub&&!!MAPS[curMap].boss;
  switch(k){
   case 'wb':return field;
   case 'bs':return isHost()&&field&&!boss;
   case 'mvs':return isHost()&&!isDg()&&!!MVDEF[curMap];
   case 'ka':return isHost();
   case 'bk':case 'b20':case 'b55':return isHost()&&boss;
   case 'tn':return isHost()&&isTw()&&['run','clear','lobby'].includes(dg.ph);
   case 'cq':return !me.cls2&&(me.cq?.s||0)<4;
   case 'br2':return !!CL2B[me.cls];
   default:return true;
  }
 }
 function content(){
  if(tab==='gear')return equipment();
  if(tab==='player')return group('ทดสอบการต่อสู้',B('god',(gmGod?'✓ เปิด':'ปิด')+' · อมตะ')+B('mp',(gmMp?'✓ เปิด':'ปิด')+' · MP / ไร้คูลดาวน์')+B('heal','ฟื้น HP และ MP')+B('gold','ทอง +100,000',online()&&budget().gold>=1000000))+
   '<section class="card"><div class="cap">เลเวล 1–'+LMAX+'</div><div class="gmGrid"><input id="gmlv" aria-label="เลเวล" inputmode="numeric" value="'+me.lv+'">'+B('lv','ตั้งเลเวล')+B('br2','สลับสายอาชีพขั้น 2',!allowed('br2'))+B('gear','ชุด Relic Lv '+ILMAX,capacity()<5)+'</div></section>'+
   '<section class="card"><div class="cap">วัดดาเมจ</div><small id="gmdps">'+stats()+'</small>'+B('dps','รีเซ็ตตัววัด')+'</section>';
  if(tab==='items')return group('วัตถุดิบ · จำนวนที่มี',materials.map(k=>B('gm_'+k,GDM[k].n+' +99 · '+fmt(gdGet(k)),gdGet(k)>=GDM[k].max)).join('')+B('gm_tw','เหรียญหอคอย +10,000'))+
   group('ยา ทอง และหินตีบวก',stones.map(k=>B('gm_'+k,GDM[k].n+' +10',gdGet(k)>=GDM[k].max)).join('')+B('sts','หินทุกชนิด +99')+B('pot','เติมยาเต็ม')+B('gm_gmax',online()?'เติมทองเต็ม · ออฟไลน์เท่านั้น':'เติมทองเต็ม',online())+B('gm_all','เติมของใช้และวัตถุดิบเต็ม'))+
   group('รูน · ช่องลิงก์ '+sgSockN()+'/3',B('sgsh','ผงรูน +1,000')+B('sgall','รูนเสริมทุกแบบ ×3')+B('sgmax','รูนเสริมขั้น III')+B('sgmain','รูนหลักขั้น III'))+
   group('สะสม',B('pet','สัตว์เลี้ยงครบ')+B('gm_mt','พาหนะครบ')+B('gm_cd1','การ์ดทุกใบ ×1')+B('gm_cd5','การ์ดทุกใบ ×5')+B('gm_tt','ฉายาความสำเร็จ'));
  if(tab==='map'){
   const ids=mapIds();
   return '<section class="card"><div class="cap">วาร์ป · '+ids.length+' แผนที่</div><input id="gmFind" type="search" aria-label="ค้นหาแผนที่" placeholder="ค้นหาชื่อหรือเลขแผนที่"><div class="gmGrid">'+ids.map(id=>B('w'+id,id+' · '+MAPS[id].n,id===curMap)).join('')+'</div><small id="gmEmpty" hidden>ไม่พบแผนที่</small></section>';
  }
  const action=(k,label)=>B(k,label,!allowed(k));
  return group(isHost()?'ควบคุมสนาม · เจ้าของห้อง':'ควบคุมสนาม · ต้องเป็นเจ้าของห้อง',action('wb','ไปหน้าบอส')+action('bs','เรียกบอส')+action('b55','HP บอส 55%')+action('b20','HP บอส 20%')+action('mvs','เรียก MVP')+action('bk','กำจัดบอส')+action('ka','ล้างมอนรอบตัว'))+
   group('เควสและหอคอย',action('cq','ข้ามขั้นตื่นรู้ · '+(me.cq?.s||0)+'/5')+B('c2',me.cls2?'กลับอาชีพขั้น 1':'เปลี่ยนอาชีพขั้น 2')+B('tw','ปลดจุดเซฟชั้น 91')+action('tn','ข้ามชั้นหอคอย'));
 }
 function ui(msg=''){
  if(!enabled||!me.cls||!run)return;
  ov.dataset.k='gm';ov.hidden=false;
  ov.innerHTML='<div class="pn" data-pn="gm">'+hdr('🛠','GM · '+clsName()+' Lv '+me.lv,MAPS[curMap].n+' · '+(gmUsed?'งดส่งอันดับรอบนี้':'ใช้คำสั่งเปลี่ยนเกมแล้วจะงดส่งอันดับ'))+
   '<div class="gmGrid">'+B('close','กลับเข้าเกม')+B('off','ปิด GM')+'</div>'+
   '<nav>'+Object.entries(tabs).map(([k,t])=>'<button data-gm="tab-'+k+'" aria-pressed="'+(tab===k)+'">'+t+'</button>').join('')+'</nav>'+
   '<small>คำสั่งมีผลต่อเซฟตัวละคร'+(online()?' · ออนไลน์เพิ่มทองได้รวม 1 ล้าน และเลเวลได้รวม 20 ขั้นต่อหน้าเกม':'')+'</small><div id="gmResult" role="status"></div>'+content()+'</div>';
  $('gmResult').textContent=msg;
  if(tab==='gear'){
   for(const key of Object.keys(G))$(key).onchange=preview;
   preview();
  }
  if(tab==='map')$('gmFind').oninput=e=>{
   const q=e.target.value.trim().toLowerCase();let n=0;
   for(const b of ov.querySelectorAll('.gmGrid [data-gm^="w"]')){
    b.hidden=!b.textContent.toLowerCase().includes(q);if(!b.hidden)n++;
   }
   $('gmEmpty').hidden=n>0;
  };
 }
 function mark(){gmUsed=true;bf=null}
 function give(k){
  let p;
  if(k==='gi'){preview();p=recipe()}
  else{
   const ids=setNames(),ss=k==='gear'?0:k==='set'?ids[Math.floor(Math.random()*ids.length)]:Number(k.slice(2));
   if(k!=='gear'&&!ids.includes(ss))return;
   p={ss,slots:SLOTS,count:SLOTS.length,L:ILMAX,r:4,u:0};
  }
  if(!p)return ui('กรุณาตรวจสอบตัวเลือก');
  if(capacity()<p.count)return ui('ต้องใช้ '+p.count+' ช่อง · เหลือ '+capacity()+' ช่อง ยังไม่ได้เพิ่มของ');
  const batch=Array.from({length:p.count},(_,i)=>{
   const sl=p.slots[i%p.slots.length];
   const item=p.ss?makeSetItem(p.ss,sl):genItem(p.L,sl,p.r,p.r);
   item.u=p.u;return item;
  });
  mark();me.bag.push(...batch);
  ui('ได้รับ '+(p.ss?SETS[p.ss].n:RN[p.r])+' +'+p.u+' จำนวน '+p.count+' ชิ้น');
 }
 function change(k){
  const bo=mons.find(m=>m.t===3);
  if(k==='gold'||k==='gm_gmax'){
   if(online()&&(k==='gm_gmax'||budget().gold>=1000000))return 'ถึงขีดจำกัดทองสำหรับการทดสอบออนไลน์';
   const old=me.gold;me.gold=k==='gold'?Math.min(GMAX,old+100000):GMAX;
   if(online())budget().gold+=me.gold-old;
   return 'ทอง +'+fmt(me.gold-old)+' · รวม '+fmt(me.gold);
  }
  if(k==='pot'||k==='sts'||k==='gm_all'){
   if(k!=='sts')for(const key of ['hp','mp'])gdSet(key,GDM[key].max);
   if(k==='sts')for(const key of stones)gdSet(key,gdGet(key)+99);
   if(k==='gm_all'){
    for(const key of [...stones,...materials,'twc'])gdSet(key,GDM[key].max);
    if(!online())me.gold=GMAX;
   }
   return k==='pot'?'เติมยาเต็มแล้ว':k==='sts'?'เพิ่มหินชนิดละ 99 ตามพื้นที่ที่เหลือ':'เติมยา หิน วัตถุดิบ และเหรียญหอคอยแล้ว'+(online()?' · เว้นทองเพื่อป้องกันเซฟถูกปฏิเสธ':' พร้อมทองเต็ม');
  }
  if(k.startsWith('gm_')){
   const q=k.slice(3),key=q==='tw'?'twc':q;
   if(materials.includes(key)||stones.includes(key)||key==='twc'){
    const old=gdGet(key);gdSet(key,old+(key==='twc'?10000:stones.includes(key)?10:99));
    return GDM[key].n+' +'+fmt(gdGet(key)-old)+' · รวม '+fmt(gdGet(key));
   }
   if(q==='cd1'||q==='cd5'){
    const t=q==='cd5'?5:1;for(const id of Object.keys(CARDS))for(let i=0;i<t;i++)cardGet(id,true);
    return 'ได้รับการ์ดทุกใบ ×'+t;
   }
   if(q==='mt'){me.mts=MOUNTS.map((_,i)=>i).slice(1);return 'มีพาหนะ '+me.mts.length+' ตัว'}
   if(q==='tt'){me.ach=me.ach||{};for(const a of ACH)me.ach[a[0]]=1;return 'ปลดฉายาจากความสำเร็จแล้ว'}
  }
  if(k.startsWith('sg')){
   const S=rnSt(),X=sgSt();
   if(k==='sgsh'){S.sh=Math.min(99999,(S.sh|0)+1000);return 'ผงรูนรวม '+fmt(S.sh)}
   if(k==='sgmain'){
    for(const pair of Object.values(RUNES[me.cls]||{}))for(const side of ['a','b'])if(pair[side])S.u[pair[side][0]]=3;
    return 'รูนหลักทุกแบบขั้น III';
   }
   for(const id of Object.keys(SGD)){
    X.i[id]=Math.max(k==='sgmax'?1:3,X.i[id]|0);
    if(k==='sgmax')X.v[id]=3;
   }
   X.g=1;return k==='sgmax'?'รูนเสริมทุกแบบขั้น III':'มีรูนเสริมทุกแบบอย่างน้อย 3 ชิ้น';
  }
  if(/^w\d+$/.test(k)){
   const id=+k.slice(1),M=MAPS[id];ov.hidden=true;
   enterMap(id,{x:M.sx,y:M.sy+(id===5?0:30)});return;
  }
  switch(k){
   case 'god':gmGod=!gmGod;return gmGod?'เปิดอมตะ':'ปิดอมตะ';
   case 'mp':gmMp=!gmMp;return gmMp?'เปิด MP ไม่จำกัดและรีเซ็ตคูลดาวน์สกิล':'ปิด MP ไม่จำกัด';
   case 'heal':me.down=0;me.hp=me.mh;me.mp=me.mm;return 'ฟื้นเต็มแล้ว';
   case 'pet':me.pets=Array.from({length:PT_N},(_,i)=>i+1);if(!me.pet)me.pet=PT_N;recalc();return 'มีสัตว์เลี้ยง '+PT_N+' ตัว';
   case 'br2':if(me.lv<AWLV)gmSetLv(AWLV);me.brU={1:1,2:1};brSet(BR2()?1:2);return 'เปลี่ยนเป็น '+clsName();
   case 'cq':if(me.lv<AWLV)gmSetLv(AWLV);me.cq=me.cq||{s:0};me.cq.s++;me.cq.n=0;return 'เควสตื่นรู้ขั้น '+me.cq.s+'/5';
   case 'c2':
    if(!me.cls2&&me.lv<AWLV)gmSetLv(AWLV);
    me.cls2=me.cls2?0:1;
    if(me.cls2)me.cq={s:5,n:0};else if(me.cq?.s===5)me.cq.s=4;
    recalc();return clsName();
   case 'tw':me.twCp=Math.max(me.twCp||0,91);me.twBest=Math.max(me.twBest||0,90);return 'ปลดจุดเซฟถึงชั้น '+me.twCp;
   case 'tn':
    if(dg.ph==='run'){mons=[];teles=[];twClear()}else if(dg.ph==='lobby')twStart();else twNext();
    return 'ข้ามชั้นแล้ว';
   case 'mvs':ov.hidden=true;mvSpawn(1);return;
   case 'bs':case 'wb':{if(k==='bs'){bossCd=1e9;spawnBoss()}const b=BS();me.x=b.x;me.y=b.y+170;ov.hidden=true;return}
   case 'b55':case 'b20':case 'bk':bo.hp=k==='bk'?0:bo.mh*(k==='b55'?.55:.2);return 'HP บอส '+fmt(Math.round(bo.hp));
   case 'ka':{let n=0;for(const m of mons)if(m.t!==3&&dist(m,me)<450){m.hp=0;n++}return 'ล้างมอน '+n+' ตัว'}
  }
 }
 function levelAllowed(target){
  if(!online())return true;
  const delta=Math.max(0,target-me.lv),b=budget();
  if(b.levels+delta>20){ui('เลเวลเกินขอบเขตทดสอบออนไลน์ · เพิ่มได้อีก '+(20-b.levels)+' ขั้น');return false}
  b.levels+=delta;return true;
 }
 function act(k){
  if(!enabled||!me.cls||!run||ov.hidden||ov.dataset.k!=='gm'||typeof k!=='string')return;
  // Accept only currently displayed controls. Recheck changing host and boss state below.
  const button=Array.from(ov.querySelectorAll('button[data-gm]')).find(b=>b.dataset.gm===k);
  if(!button||button.disabled||button.hidden)return;
  if(k==='off'){set(false);return}
  if(k==='close'){ov.hidden=true;return}
  if(k.startsWith('tab-')){tab=k.slice(4);ui();ov.scrollTop=0;return}
  if(k==='dps'){reset();return ui('รีเซ็ตตัววัดแล้ว')}
  if(k==='gi'||k==='gear'||k==='set'||/^gs\d+$/.test(k))return give(k);
  if(k==='gclr'){
   const keep=me.bag.filter(protect),n=me.bag.length-keep.length;
   if(!n||!confirm('ลบอุปกรณ์ทั่วไป '+n+' ชิ้นจากกระเป๋า?\nเก็บของล็อก ชุดเซ็ต และอุปกรณ์ตำนานไว้ · ย้อนกลับไม่ได้'))return;
   mark();me.bag=keep;return ui('ลบแล้ว '+n+' ชิ้น · เก็บไว้ '+keep.length+' ชิ้น');
  }
  if(!allowed(k)||(/^w\d+$/.test(k)&&!mapIds().includes(+k.slice(1))))return ui('สถานะห้องเปลี่ยนไป กรุณาตรวจสอบอีกครั้ง');
  if(k==='lv'){
   const v=$('gmlv').value.trim();
   if(!/^\d+$/.test(v)||+v<1||+v>LMAX)return ui('กรอกเลเวลเป็นจำนวนเต็ม 1–'+LMAX);
   if(+v===me.lv)return ui('เลเวลเท่าเดิม');
   if(+v<me.lv&&!confirm('ลดเลเวลเป็น '+v+'? อาจรีเซ็ตแต้มและอาชีพขั้น 2'))return;
   if(!levelAllowed(+v))return;
   mark();gmSetLv(+v);return ui('ตั้งเลเวลเป็น '+me.lv);
  }
  if(['cq','c2','br2'].includes(k)&&me.lv<AWLV&&!levelAllowed(AWLV))return;
  if(['bk','ka'].includes(k)&&!confirm('ยืนยันคำสั่ง '+button.textContent+' ในห้องนี้?'))return;
  mark();const msg=change(k);
  if(!ov.hidden&&ov.dataset.k==='gm')ui(msg);
 }
 return {chat,ui,act,damage,leave:()=>set(false,true)};
}

const style=`<style>
.gmLogin{width:min(330px,86vw);background:#151e34;color:#fff3d7;border:1px solid #dab472;border-radius:16px;padding:18px}
.gmLogin::backdrop{background:#050712cc}
.gmLogin form,.gmLogin label,.pn[data-pn="gm"] label{display:grid;gap:6px;min-width:0}
.gmLogin form{gap:14px}.gmLogin form>div{display:flex;justify-content:space-between;gap:8px}
.gmLogin button{border:1px solid #c39e62;background:#29304b;color:#ffefbf;border-radius:10px;padding:9px 16px;font:inherit}
.gmLogin button[type=submit]{background:#edc684;color:#291c12}
#ov [data-pn="gm"] nav,#ov .gmGrid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:7px}
#ov [data-pn="gm"] nav{grid-template-columns:repeat(5,minmax(0,1fr))}
#ov [data-pn="gm"] button{white-space:normal;line-height:1.4;min-height:42px;min-width:0;padding:7px 4px;font-size:13px;overflow-wrap:anywhere}
#ov [data-pn="gm"] button[aria-pressed=true],#ov [data-gm="gi"]{background:linear-gradient(#ffe8ac,#dca856)!important;color:#302015!important}
#ov [data-pn="gm"] button:is([data-gm="gclr"],[data-gm="off"],[data-gm="bk"]){color:#ffb6b0!important;background:#401f2b!important}
#ov [data-pn="gm"] [hidden],#gmResult:empty{display:none!important}
#ov [data-pn="gm"] input,#ov [data-pn="gm"] select,.gmLogin input{background:#11172b;color:#fff2d0;box-sizing:border-box;width:100%;min-width:0;border:1px solid #97835d;border-radius:8px;font:inherit;padding:8px}
#gmPreview,#gmResult,#gmdps{display:block;color:#a2efd7;margin:6px 0}
#gmFind{margin-bottom:8px}
@media(max-width:460px){#ov [data-pn="gm"] nav{grid-template-columns:repeat(3,minmax(0,1fr))}}
</style>`;

// Replace the exported test panel and its delayed rune wrapper together.
// Keep the game's level/skill recalculation routine and its existing event dispatcher.
module.exports=function withGM(html){
 if(html.includes('const gmPanel=('))return html;
 const edits=[];
 function span(a,b,to,includeEnd=false){
  const i=html.indexOf(a),j=html.indexOf(b,i+a.length);
  if(i<0||j<0||html.indexOf(a,i+a.length)>=0)throw Error('GM hook mismatch: '+a);
  edits.push([i,j+(includeEnd?b.length:0),to]);
 }
 try{
  const anchor="const _gu=gmUI;window.gmUI=gmUI=";
  const i=html.indexOf(anchor),before=html.lastIndexOf('setTimeout(',i);
  if(before<html.indexOf('async function gmLocalOk()')||i-before>80)throw Error('GM rune wrapper changed');
  span(html.slice(before,i+anchor.length),"console.warn('sg gm',e)}},320);",'',true);
  span('{const gm=t.match(/^\\/gmmode','const now=Date.now();if(now-lastChat','if(gmPanel.chat(inp))return;\n');
  span('let gmOk=false,gmGod=false','function gmSetLv(L)',`let gmGod=false,gmMp=false,gmUsed=false;
const gmPanel=(${gmClient.toString()})();
const gmUI=gmPanel.ui,gmAct=gmPanel.act,dpsAdd=gmPanel.damage;
`);
  span('function gmAct(k){if(!gmOk','const RAIDLV=58,','');
  span('chSwBusy=false;run=false;me.cls=null;','me.down=0;','gmPanel.leave();chSwBusy=false;run=false;me.cls=null;');
  span('async function lbSubmit(k,t){',"if(k==='wb')return wbSubmit(t);",'async function lbSubmit(k,t){if(gmUsed)return;');
  span('function accLost(){ACC=null;', 'accStore();','function accLost(){gmPanel.leave();ACC=null;');
  span('async function accLogout(){if(me.cls)return;', "const m=$('acm');",'async function accLogout(){if(me.cls)return;gmPanel.leave();');
  span('function asesKick(){if(ASES.kick)return;', 'ASES.kick=1;','function asesKick(){if(ASES.kick)return;gmPanel.leave();');
  if(!html.includes('const gearSets=('))throw Error('Equipment rules missing');
 }catch(e){console.warn('GM panel not installed:',e.message);return html}
 let result='',pos=0;
 for(const [from,to,text] of edits.sort((a,b)=>a[0]-b[0])){
  if(from<pos)return html;
  result+=html.slice(pos,from)+text;pos=to;
 }
 return (result+html.slice(pos)).replace('</head>',style+'</head>');
};
