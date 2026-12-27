// Shared by the account save handler and the standalone client.
const Commander = (()=>{
  const round=21600000, duration=300000, ranks=['N','R','SR','SSR','UR','MR'];
  const jobs=['อัศวิน','นักรบ','นักธนู','จอมเวท','นักบวช','นักฆ่า','นักสำรวจ','ช่างฝีมือ','ผู้ฝึกสัตว์'];
  const names=[
    'เรน โบรัน มีนา ไอริส โนอา เคน ลูน่า ทอร์',
    'ฟินน์ อาเชอร์ มิรา วีร่า โซล เรเวน คีรา',
    'อัลบา ลีโอ ริน เซลีน เอลิน ไค',
    'เซราฟีน วัลแคน ซิลวา ออโรรา',
    'อาเธอร์ เฟย์ อาซูรา',
    'อาเธน่า ออริออน'
  ];
  const roles=[[0,1,2,3,4,5,6,7],[8,2,4,3,0,5,6],[7,1,2,3,4,5],[0,7,8,3],[1,4,5],[0,2]];
  const heroes=names.flatMap((s,r)=>s.split(' ').map((name,i)=>({name,r,job:roles[r][i],price:[30,100,350,1200,4500,12000][r]})));
  const valid=i=>Number.isInteger(i)&&i>=0&&i<heroes.length;
  // These IDs already belong to the four SSR heroes. Keep save IDs and offers stable.
  const signatures={
    21:{key:'ward',name:'ปีกพิทักษ์',color:'#7ce5ff',battle:[20,2],trip:[3,1]},
    22:{key:'forge',name:'เตาหลอมดารา',color:'#ffc264',battle:[40,10],trip:[3,1]},
    23:{key:'pack',name:'จ่าฝูงพฤกษา',color:'#86f3b0',battle:[120,20],trip:[10,2]},
    24:{key:'nova',name:'ฝนดาวตก',color:'#dfafff',battle:[50,10],trip:[10,2]}
  };
  function signature(i,star){
    const skill=valid(i)&&signatures[i];
    if(!skill)return null;
    const rank=amt(star,6)||1;
    const value=([base,step])=>base+step*(rank-1);
    return {i,rank,key:skill.key,name:skill.name,color:skill.color,battle:value(skill.battle),trip:value(skill.trip)}
  }
  // Version 1 enabled signatures. Version 2 also enables job combinations.
  // Resolve by job, once per recipe. The first slot only identifies the
  // animation source, so reordering a team never changes its trip bonuses.
  const skillVersion=2;
  const combos=[
    {name:'โล่ศรัทธา',jobs:[0,4],trip:{chance:4},boss:{shield:10},color:'#70ddff'},
    {name:'ค้อนเพลิง',jobs:[1,7],trip:{rare:4},boss:{focus:130},color:'#ffa45d'},
    {name:'ตาเหยี่ยว',jobs:[2,6],trip:{chest:8},boss:{all:50},color:'#87efb5'},
    {name:'เงาอัสนี',jobs:[3,5],trip:{chance:5},boss:{focus:150},color:'#d6a6ff'},
    {name:'เขี้ยวประสาน',jobs:[8,1],trip:{chest:7},boss:{shield:8},color:'#ffd478'},
    {name:'ศรดารา',jobs:[3,2],trip:{rare:3},boss:{all:45},color:'#f7a8d7'}
  ];
  function comboGuide(ids){
    const slots=new Map();
    ids.forEach((id,j)=>{
      if(valid(id)&&!slots.has(heroes[id].job))slots.set(heroes[id].job,j)
    });
    return combos.map(c=>({...c,positions:c.jobs.map(job=>slots.get(job)??-1),
      missing:c.jobs.filter(job=>!slots.has(job))}))
  }
  const activeCombos=ids=>comboGuide(ids).filter(c=>!c.missing.length);
  const combosEnabled=s=>s.trip===null||s.tripSkills===skillVersion;
  const tripCombos=s=>combosEnabled(s)?activeCombos(s.team):[];
  const bossCombos=b=>b.bossSkills===skillVersion?activeCombos(b.units.map(u=>u?.i)):[];
  function comboBonus(list,mode){
    const totals={chance:0,chest:0,rare:0,shield:0,focus:0,all:0};
    for(const c of list)for(const [key,value] of Object.entries(c[mode]))totals[key]+=value;
    return totals
  }
  // A trip already in progress at upgrade keeps its original odds. The team
  // and stars are locked until collection, so only the rule version is needed.
  function tripSkills(s){
    if(s.trip!==null&&!s.tripSkills)return [];
    return s.team.map(i=>signature(i,s.stars[i])).filter(Boolean)
  }
  function bossSkills(b){
    if(!b.bossSkills)return [];
    const list=[];
    b.units.forEach((u,j)=>{
      const skill=u&&signature(u.i,u.star);
      if(skill&&!list.some(v=>v.i===u.i))list.push({...skill,j,lane:j%3})
    });
    return list
  }
  // Rates are fixed at departure because deployed members cannot change equipment.
  const routes=[
    ['ป่าเรืองแสง','wtr',15,300,80,100,2,'hp',2],
    ['เหมืองแมงป่อง','sco',30,740,165,190,3,'s1',2],
    ['ล่าหมาป่าสายฟ้า','wwf',60,1200,360,360,5,'hp',6],
    ['สุสานใต้พิภพ','mum',180,1950,940,880,9,'s1',5],
    ['ผู้พิทักษ์วิหาร','anu',360,2900,2080,1650,15,'s2',2],
    ['รอยแยกต้องห้าม','shd',720,4400,4600,3100,26,'s2',4]
  ].map(([name,art,min,target,gold,xp,dust,item,count])=>({name,art,min,target,gold,xp,dust,item,count}));
  const slots=['อาวุธ','เกราะ','หมวก','รองเท้า','แหวน','สร้อย'];
  const gear=Array.from({length:24},(_,i)=>{
    const tier=Math.floor(i/6),slot=i%6;
    const [hp,atk,def]=[[0,17,0],[120,0,12],[80,0,10],[60,6,5],[0,10,4],[100,9,0]][slot].map(x=>x*(tier+1));
    return {tier,slot,hp,atk,def,name:slots[slot]+['ผู้บุกเบิก','อัศวิน','ดารา','ผู้พิทักษ์ตำนาน'][tier]}
  });
  const starCost=[0,2,6,12,24,48];
  const routeOK=k=>Number.isInteger(k)&&k>=0&&k<routes.length;
  const gearOK=k=>Number.isInteger(k)&&k>=0&&k<gear.length;
  const amt=(n,max=999999)=>Number.isSafeInteger(n)?Math.min(max,Math.max(0,n)):0;
  const buildings=['ศาลากลาง','โรงเตี๊ยม','บ้านพักฮีโร่','โรงพยาบาล','สนามฝึก','โรงตีเหล็ก','กำแพง','หอคอยเวท','ฟาร์ม','คลังเสบียง'];
  const defaults=[1,1,0,0,1,0,0,0,0,0];
  const hour=3600000,week=168*hour;
  // Monday 00:00 in Bangkok.
  const monday=now=>Math.floor((now+79*hour)/week)*week-79*hour;
  const giants=[['ราชันลาวา',0,32],['อสูรเหมันต์',1,42],['เจ้าสุสาน',2,22]];
  const giantAt=start=>giants[Math.abs(Math.floor(start/week))%giants.length];
  const eras=['ค่ายผู้ลี้ภัย','หมู่บ้านไม้','ป้อมปราการหิน','นครอัศวิน','มหานครจักรพรรดิ'];
  const eraAt=lv=>Math.min(4,Math.floor(amt(lv,20)/5));
  const buildingCap=i=>i===0?20:5;
  const cityStorage=lv=>Math.max(0,eraAt(lv)-1)*6;
const havenPlots=[[500,306,193],[295,377,138],[276,228,122],[709,239,130],[719,383,135],[231,615,140],[495,768,114],[822,569,132],[694,632,158],[357,714,115]];
const havenSizes=[80,46,60,46,25];
function havenPlan(c){
 return c.plan?c.plan.map(a=>a.slice()):havenPlots.map(([x,y])=>[x,y])
}
function planError(plan,paths=true){
 if(!Array.isArray(plan)||plan.length<10||plan.length>170)return 'space';
 const boxes=[],seen=new Set();
 let furniture=0;
 for(let i=0;i<plan.length;i++){
  const a=plan[i],building=i<10;
  if(!Array.isArray(a)||a.length!==(building?2:4)||!a.every(Number.isSafeInteger))return 'siteInvalid';
  const [x,y,k,flip]=a;
  if(!building&&(k<0||k>4||flip<0||flip>1))return 'siteInvalid';
  if(i===6&&(x!==495||y!==768))return 'gateFixed';
  const original=building&&x===havenPlots[i][0]&&y===havenPlots[i][1];
  if(!original&&(x%25||y%25||x<100||x>875||y<175||y>750))return 'siteInvalid';
  const road=k===4;
  if(!building&&!road&&++furniture>48)return 'space';
  const w=building?havenPlots[i][2]*.37:road?10:[24,19,10,19][k],h=building?havenPlots[i][2]*.53:road?10:21;
  const cy=road?y:y-h/2;
  if(!original&&(x-w<78||x+w>890||y-h<131||Math.hypot((x-494)/1.1,cy-446)<77+Math.max(w,h/2)||
    Math.abs(x-494)<w+27&&Math.abs(cy-524)<h/2+22||
    [[176,252],[799,254],[168,590],[687,681]].some(([a,b])=>Math.abs(x-a)<w+32&&Math.abs(cy-b)<h/2+20)))return 'terrain';
  if(seen.has(x+','+y))return 'overlap';
  seen.add(x+','+y);
  for(const [a,b,r,t] of boxes)if(Math.abs(x-a)<w+r&&Math.abs(cy-b)<h/2+t)return 'overlap';
  boxes.push([x,cy,w,h/2])
 }
 if(!paths)return '';
 // Include future buildings so construction can never seal off an entrance.
 const map=havenLayout(Array(10).fill(1),plan),seenCells=new Set();
 const todo=[[500,525]];
 for(let j=0;j<todo.length;j++){
  const [x,y]=todo[j];
  for(const [a,b] of [[x+12.5,y],[x-12.5,y],[x,y+12.5],[x,y-12.5]]){
   const key=a*10000+b;
   if(seenCells.has(key)||!map.open(a,b))continue;
   seenCells.add(key);todo.push([a,b])
  }
 }
 if([...map.plots.map(([x,y])=>[x,y+24]),[495,935]].some(([x,y])=>!todo.some(([a,b])=>Math.hypot(x-a,y-b)<23)))return 'pathBlocked';
 return ''
}
function havenLayout(levels,plan){
 const plots=havenPlots.map(([x,y,h],i)=>plan?[...plan[i],h]:[x,y,h]);
 const items=plan?.slice(10).filter(a=>a[2]!==4)||[];
 const rocks=[[494,446,60,51],[176,252,38,25],[799,254,34,24],[168,590,40,24],[687,681,28,19]];
 function open(x,y){
  if(x<79||x>882||y<145||y>954)return false;
  if(y>776&&y<910&&(x<464||x>523))return false;
  if(y>=910&&(x<350||x>655))return false;
  if(rocks.some(([a,b,w,h])=>((x-a)/w)**2+((y-b)/h)**2<1))return false;
  if(items.some(([a,b,k])=>Math.abs(x-a)<[25,20,12,20][k]&&Math.abs(y-b+9)<16))return false;
  return !plots.some(([a,b,h],i)=>levels[i]&&!(i===6&&Math.abs(x-a)<24)&&Math.abs(x-a)<h*.37+9&&y>b-h*.52&&y<b+4)
 }
 // Route taps around footprints on an 80 by 80 grid. Do not cut corners.
 function route(x,y,tx,ty){
  const cell=12.5,index=(x,y)=>Math.round(y/cell)*80+Math.round(x/cell);
  const point=k=>[k%80*cell,Math.floor(k/80)*cell];
  const start=index(x,y),queue=[start],prev=new Map([[start,null]]);
  let best=start,dist=Infinity;
  for(let j=0;j<queue.length;j++){
   const k=queue[j],[a,b]=point(k),d=Math.hypot(a-tx,b-ty);
   if(d<dist){dist=d;best=k;if(d<9)break}
   for(const [u,v] of [[1,0],[0,1],[-1,0],[0,-1],[1,1],[-1,-1],[1,-1],[-1,1]]){
    const n=k+u+v*80;
    if(prev.has(n)||!open(a+u*cell,b+v*cell))continue;
    if(u&&v&&(!open(a+u*cell,b)||!open(a,b+v*cell)))continue;
    prev.set(n,k);queue.push(n)
   }
  }
  const path=[];for(let k=best;k!==start;k=prev.get(k))path.push(point(k));
  return path.reverse()
 }
 return {plots,open,route}
}
  function campData(c){
    const levels=defaults.map((x,i)=>Math.max(x,amt(c?.levels?.[i],buildingCap(i))));
    for(let i=1;i<levels.length;i++)levels[i]=Math.min(levels[i],levels[0]);
    return {levels,...(c?.visitRound?{visitRound:amt(c.visitRound,Number.MAX_SAFE_INTEGER)}:{}),...(c?.plan&&!planError(c.plan,false)?{plan:havenPlan(c)}:{}),wood:amt(c?.wood??24),stone:amt(c?.stone??12),farmAt:amt(c?.farmAt,Number.MAX_SAFE_INTEGER),
      reserve:amt(c?.reserve,capacity({levels})),training:amt(c?.training,90)||50,boost:amt(c?.boost,15)}
  }
  const capacity=c=>8+6*c.levels[9]+cityStorage(c.levels[0]);
  // One resource equals four quarters of a person-hour, stored as integers.
  // This preserves fractions across job changes and repeated save/load cycles.
  const unit=hour*4, housing=c=>4+2*c.levels[0]+4*c.levels[2];
  const pantry=c=>capacity(c)*12, depot=c=>capacity(c)*6;
  const rescue=[1,1,2,2,3,4];
  const rescueCount=(c,i)=>Math.min(rescue[i],64-c.people.count-c.people.waiting);
  function cleanVillage(c,v){
    const count=amt(v?.count,housing(c));
    let left=count;
    const jobs=[0,1,2].map(i=>{const n=amt(v?.jobs?.[i],left);left-=n;return n});
    return {count,jobs,waiting:amt(v?.waiting,64-count),rescued:amt(v?.rescued,4),
      mood:amt(v?.mood??70,100),food:amt(v?.food,pantry(c)*unit),
      wood:amt(v?.wood,depot(c)*2*unit),stone:amt(v?.stone,depot(c)*unit),
      at:count&&Number.isSafeInteger(v?.at)&&v.at>=0?v.at:null,
      elapsed:amt(v?.elapsed,hour-1),hungry:!!v?.hungry}
  }
  function villageInfo(c){
    const p=c.people,[farm,wood,stone]=p.jobs,rate=p.mood>=90?5:p.mood<40?2:4;
    return {free:p.count-farm-wood-stone,space:housing(c),maxFood:pantry(c),maxStock:depot(c),
      food:Math.floor(p.food/unit),wood:Math.floor(p.wood/unit),stone:Math.floor(p.stone/unit),
      change:3*farm-p.count,rate,percent:25*rate,next:p.at===null?0:p.at+hour-p.elapsed}
  }
  function villageTick(c,now){
    const p=c.people;
    if(!p.count)return;
    if(p.at===null)p.at=now;
    if(now<=p.at)return;
    const net=p.jobs[0]*3-p.count,limit=depot(c)*unit,foodCap=pantry(c)*unit;
    while(p.at<now){
      const dt=Math.min(now-p.at,hour-p.elapsed),rate=villageInfo(c).rate;
      const remaining=p.food+net*4*dt;
      if(remaining<0)p.hungry=true;
      p.food=Math.max(0,Math.min(foodCap,remaining));
      p.wood=Math.min(2*limit,p.wood+p.jobs[1]*2*rate*dt);
      p.stone=Math.min(limit,p.stone+p.jobs[2]*rate*dt);
      p.at+=dt;p.elapsed+=dt;
      if(p.elapsed<hour)break;
      p.mood=Math.max(0,Math.min(100,p.mood+(p.hungry?-10:5)));
      p.elapsed=0;p.hungry=false;
      // Skip whole hours after all stores and morale have reached equilibrium.
      if((!p.jobs[1]||p.wood===2*limit)&&(!p.jobs[2]||p.stone===limit)&&
         (net<0?p.food===0&&p.mood===0:(net===0||p.food===foodCap)&&p.mood===100)){
        p.at+=Math.floor((now-p.at)/hour)*hour
      }
    }
  }
  // One crew per workplace. Production is separate from the passive farm.
  const workplaces=[
    {name:'ทำฟาร์ม',site:8,unit:'มัด',base:1,jobs:[3,4,8],wood:2,stone:1,pose:8},
    {name:'ขุดหิน',site:5,unit:'หิน',base:2,jobs:[0,1,7],wood:0,stone:1,pose:5},
    {name:'ตัดไม้',site:2,unit:'ไม้',base:3,jobs:[2,5,6],wood:1,stone:0,pose:10}
  ];
  const duty=(s,i)=>valid(i)&&s.camp?.work?s.camp.work.findIndex(w=>w.hero===i):-1;
  const output=(s,j,i)=>workplaces[j].base+(s.stars[i]-1)+(workplaces[j].jobs.includes(heroes[i].job)?2:0);
  const workCap=(c,j)=>capacity(c)*workplaces[j].base;
  function cleanWork(c,raw,xp,team,grid){
    const used=new Set([...team,...grid]);
    return workplaces.map((job,j)=>{
      const w=raw?.[j],i=w?.hero;
      const hero=c.levels[job.site]&&valid(i)&&i in xp&&!used.has(i)?i:null;
      if(hero!==null)used.add(hero);
      const cap=workCap(c,j),qty=amt(w?.qty,cap);
      return {hero,qty,part:qty===cap?0:amt(w?.part,hour-1),at:hero===null?0:amt(w?.at,Number.MAX_SAFE_INTEGER)}
    })
  }
  function workStatus(s,now){
    const result={wood:0,stone:0,next:0,full:false,count:0};
    result.rows=s.camp.work.map((w,j)=>{
      const cap=workCap(s.camp,j),job=workplaces[j],active=w.hero!==null;
      const rate=active?output(s,j,w.hero):0;
      // Keep sub-unit work across swaps. Settle at the old rate before star changes.
      const at=active?Math.max(now,w.at):0;
      const units=Math.min(cap*hour,w.qty*hour+w.part+(active?at-w.at:0)*rate);
      const qty=Math.floor(units/hour),part=units%hour;
      const next=rate&&qty<cap?at+Math.ceil((hour-part)/rate):0;
      if(next&&(!result.next||next<result.next))result.next=next;
      if(active)result.count++;
      if(qty===cap)result.full=true;
      result.wood+=qty*job.wood;result.stone+=qty*job.stone;
      return {hero:w.hero,qty,part,at,cap,rate,next}
    });
    return result
  }
  function accrue(c,now){
    if(!c.levels[8])return;
    if(!c.farmAt)c.farmAt=now;
    const ticks=Math.max(0,Math.floor((now-c.farmAt)/hour));
    c.farmAt+=ticks*hour;
    c.reserve=Math.min(capacity(c),c.reserve+ticks*c.levels[8])
  }
  function price(c,i){
    const n=c.levels[i]+1,f=i===0?2:1;
    return {gold:50*n*n*f,wood:6*n*f,stone:3*n*f}
  }
  const supplies=(id,win)=>[3,5,8,15,24,36][id]*(win?2:1);
  const fort=c=>[c.levels[6],c.levels[7],c.levels[3]];
  function contest(v){
    return {start:amt(v?.start,Number.MAX_SAFE_INTEGER),tries:amt(v?.tries,3),best:amt(v?.best,10000000),
      last:v?.last?guardClean({logs:[v.last]},{}).logs[0]||null:null}
  }
  const weekPrize=score=>score?Math.min(30,1+Math.floor(score/4000)):0;
  const tier3=[0,0,2,6,14,25],tier2=[6,12,20,40,65,85];
  const tripXP=(id,bonus)=>Math.floor(routes[id].xp*(100+bonus)/100);
  function forecast(s,id){
    const skill=Object.fromEntries(tripSkills(s).map(v=>[v.key,v.trip]));
    const power=s.team.reduce((n,i)=>n+stats(s,i).power,0);
    const bonus=comboBonus(tripCombos(s),'trip');
    const lodging=s.trip===null?s.camp.levels[2]*3:s.camp.boost;
    const base=Math.floor(100*power/routes[id].target)+lodging;
    const xpBonus=skill.nova||0;
    return {
      chance:s.team.length?Math.min(100,base+(skill.ward||0)+bonus.chance):0,
      chest:(s.team.some(i=>heroes[i].job===6)?30:10)+(skill.pack||0)+bonus.chest,
      rare:tier3[id]+(skill.forge||0)+bonus.rare,xp:tripXP(id,xpBonus),xpBonus
    }
  }
  const chance=(s,id)=>forecast(s,id).chance;
  function reward(id,win,drop,bonus,xpBonus=0){
    const r=routes[id],share=n=>win?n:Math.floor(n/4);
    const xp=win?tripXP(id,xpBonus):share(r.xp);
    return {id,win,drop:win?drop:null,bonus:win&&bonus,gold:share(r.gold),xp,player:Math.floor(xp*.2),
      ...(win&&xpBonus?{xpBonus}:{}),dust:win?r.dust+(bonus?2:0):1,item:r.item,count:win?r.count:0}
  }
  function roll(s,random){
    const id=s.trip,odds=forecast(s,id),win=random()<odds.chance/100;
    const rare=random()*100,tier=rare<odds.rare?2:rare<tier2[id]?1:0;
    return reward(id,win,6*tier+Math.floor(random()*6),random()<odds.chest/100,odds.xpBonus)
  }
  // The account save includes the character rewards and the completed order together.
  function credit(c,r,addXP){
    c.gold=Math.min(999999999,amt(c.gold,999999999)+r.gold);
    if(!c.inv||typeof c.inv!=='object'||Array.isArray(c.inv))c.inv={};
    c.inv[r.item]=Math.min(999,amt(c.inv[r.item],999)+r.count);
    if(addXP){addXP(r.player);return}
    c.lv=Math.max(1,amt(c.lv,99));
    if(c.lv===99){
      if(!c.ast||typeof c.ast!=='object'||Array.isArray(c.ast))c.ast={};
      const a=c.ast;
      a.n=amt(a.n,200);a.x=amt(a.x,2000000)+r.player;
      while(a.n<200&&a.x>=Math.round(500000*(1+a.n*.01))){a.x-=Math.round(500000*(1+a.n*.01));a.n++}
      if(a.n===200)a.x=0;
      return
    }
    c.xp=amt(c.xp,10000000)+r.player;
    while(c.lv<99&&c.xp>=playerNeed(c.lv)){c.xp-=playerNeed(c.lv);c.lv++}
    if(c.lv===99)c.xp=0
  }
  const playerNeed=lv=>Math.round((lv<30?50+lv*40+(lv>19?(lv-19)*(lv-19)*60:0):7210+(lv-29)*1000+(lv-29)*(lv-29)*15)*(lv>=60?1+(Math.min(lv,75)-59)*.15+Math.max(0,lv-75)*.05:1));
  const waves=['กูลป่า','ฝูงค้างคาวพิษ','ภูตหิมะ','ฝูงอิมป์เพลิง','ราชันยักษ์ไม้','กองทัพโครงกระดูก','อัศวินกระดูก','วิญญาณหลอน','โกเลมน้ำแข็ง','เจ้าแห่งลาวา'];
  const notifyLead=15*60000;
  const nine=fn=>Array.from({length:9},(_,j)=>fn(j));
  const position=j=>Number.isInteger(j)&&j>=0&&j<9;
  // Rewards stay claimable, but guard availability is evaluated at the raid timestamp.
  // A single sortie has a fixed end. Derive encounters from time, never from frame counts.
  const patrolDuration=180000;
  function patrolPhase(start,now){
    const elapsed=Math.min(patrolDuration,Math.max(0,now-start));
    const wave=Math.min(2,Math.max(0,Math.floor((elapsed-6000)/56000)));
    const offset=elapsed-6000-wave*56000;
    const phase=elapsed<6000?'out':elapsed===patrolDuration?'home':elapsed>=174000?'back':offset>=52000?'drop':'fight';
    const wins=wave+(offset>=52000?1:0);
    return {phase,wave,elapsed,offset,wins,wood:wins*2,stone:wins,dust:wins===3?1:0,xp:wins*6}
  }
  function patrolHome(s,now){
    const start=s.patrol;
    if(!start||now<start+patrolDuration)return;
    const p=patrolPhase(start,now),c=s.camp;
    const wood=Math.min(p.wood,999999-c.wood),stone=Math.min(p.stone,999999-c.stone),dust=Math.min(p.dust,999999-s.dust);
    c.wood+=wood;c.stone+=stone;s.dust+=dust;
    for(const i of s.team)s.xp[i]=Math.min(9900,s.xp[i]+p.xp);
    s.patrolLog={end:start+patrolDuration,wood,stone,dust};
    delete s.patrol
  }
  const away=(s,i,at=Date.now())=>duty(s,i)>=0||s.team.includes(i)&&
    (s.until>at||!!s.patrol&&at>=s.patrol&&at<s.patrol+patrolDuration);
  const raidPercent=tier=>100+12*((amt(tier,5)||1)-1);
  const preferred=i=>[0,0,2,2,2,1,1,1,1][heroes[i].job];
  // Site 6 includes the gate, which exists even before the first wall upgrade.
  const gateBit=1<<6;
  function damageSites(mask,levels){
    return buildings.map((_,i)=>i).filter(i=>i!==6&&(mask&(1<<i))&&(!levels||levels[i])).slice(0,3)
  }
  function damageMask(value,levels){
    if(!Number.isInteger(value)||value<0||value>=1<<buildings.length)return 0;
    return damageSites(value,levels).reduce((n,i)=>n|(1<<i),value&gateBit)
  }
  function damageInfo(mask){
    const gate=!!(mask&gateBit),fires=damageSites(mask);
    return {gate,fires,gateLoss:gate?200:0,wallLoss:fires.length*80,
      wood:(gate?4:0)+fires.length*2,stone:(gate?2:0)+fires.length}
  }
  // Rank the intact sites on each approach using the saved layout, not a client building id.
  function siegeSites(c){
    const plots=c.plan||havenPlots,used=new Set();
    const sites=buildings.map((_,i)=>i).filter(i=>i!==6&&c.levels[i]&&!(c.ruins&(1<<i)));
    return [245,495,745].map(x=>{
      const cost=i=>Math.hypot(plots[i][0]-x,plots[i][1]-740)+(used.has(i)?1200:0);
      const site=sites.slice().sort((a,b)=>cost(a)-cost(b))[0];
      if(site===undefined)return -1;
      used.add(site);return site
    })
  }
  const relicChance=.10;
  function breach(c,b,r,impact){
    const last=r.steps[r.steps.length-1];
    const lane=last.strikes.reduce((best,hit,i,all)=>hit.damage>all[best].damage?i:best,0);
    // The hardest-hit approach determines which buildings are exposed first.
    const paths=[[2,1,5],[7,0,9],[3,4,8]];
    const targets=paths[lane].concat(paths[(lane+1)%3],paths[(lane+2)%3]);
    const before=c.ruins;
    if(!r.win)c.ruins|=gateBit;
    if(impact!==undefined){
      const sites=siegeSites(c);
      for(const j of [lane,(lane+1)%3,(lane+2)%3]){
        if((impact&(1<<j))&&sites[j]>=0&&damageSites(c.ruins).length<3)c.ruins|=1<<sites[j]
      }
      if(!r.win&&!impact&&sites[lane]>=0&&damageSites(c.ruins).length<3)c.ruins|=1<<sites[lane];
      b.hit=c.ruins&~before;
      return
    }
    if(damageSites(before).length<3){
      const i=targets.find(i=>c.levels[i]&&!(before&(1<<i)));
      if(i!==undefined)c.ruins|=1<<i;
    }
    b.hit=c.ruins&~before
  }
  function formation(ids,xp){
    const taken=new Set();
    return nine(j=>{
      const i=ids?.[j];
      if(!valid(i)||!(i in xp)||taken.has(i))return null;
      taken.add(i);return i
    })
  }
  // Per wave, 2 bits per approach encode the fraction stopped (0..3).
  const validFront=a=>Array.isArray(a)&&a.length===10&&Array.from(a).every(x=>Number.isInteger(x)&&x>=0&&x<=63);
  function guardClean(v,xp){
    const logs=Array.isArray(v?.logs)?v.logs.slice(0,4).filter(b=>b&&Array.isArray(b.units)).map(b=>({
      at:amt(b.at,Number.MAX_SAFE_INTEGER),tier:amt(b.tier,5)||1,help:amt(b.help,2),fort:[0,1,2].map(j=>amt(b.fort?.[j],5)),
      ...(!b.week&&validFront(b.front)?{front:b.front.slice()}:{}),
      ...(!b.week&&Number.isInteger(b.sortie)&&b.sortie>=0&&b.sortie<1048576?{sortie:b.sortie}:{}),
      ...([1,skillVersion].includes(b.bossSkills)?{bossSkills:b.bossSkills}:{}),
      ...(b.week?{week:amt(b.week,Number.MAX_SAFE_INTEGER),prize:amt(b.prize,30)}:{}),
      ...(b.ruins&&!b.week?{ruins:damageMask(b.ruins)}:{}),
      ...(validFront(b.front)&&gearOK(b.relic)&&b.relic>=18?{relic:b.relic}:{}),
      ...(b.hit!==undefined&&!b.week?{hit:damageMask(b.hit)}:{}),
      units:nine(j=>{
        const u=b.units[j];
        return valid(u?.i)?{i:u.i,p:amt(u.p,99999),star:amt(u.star,6)||1,style:slots.map((_,m)=>gearOK(u.style?.[m])?u.style[m]:null)}:null
      })
    })):[];
    return {grid:formation(v?.grid,xp),next:amt(v?.next,Number.MAX_SAFE_INTEGER),logs,
      pending:amt(v?.pending,4),gold:amt(v?.gold,100000),dust:amt(v?.dust,100)}
  }
  function muster(s,at,help=0){
    return {at,help,...(s.camp.ruins?{ruins:s.camp.ruins}:{}),bossSkills:skillVersion,tier:Math.min(s.camp.levels[0],5),fort:fort(s.camp),units:s.guard.grid.map(i=>i===null||away(s,i,at)?null:{i,p:stats(s,i).power,star:s.stars[i],style:s.kit[i].slice()})}
  }
  // A report holds only the deployed units as they were when the wave started.
  // Each lane takes its own hits, then overflow passes through the common wall to the gate.
  function siege(b){
    const lanes=[0,0,0],steps=[];
    const [wallLv,tower,clinic]=b.fort||[0,0,0],wallMax=1200+wallLv*200;
    const damageAtStart=damageInfo(b.week?0:b.ruins);
    let wall=wallMax-damageAtStart.wallLoss,gate=1000-damageAtStart.gateLoss,repair=clinic*12,score=0;
    b.units.forEach((u,j)=>{
      if(!u)return;
      const job=heroes[u.i].job,p=u.p*(preferred(u.i)===Math.floor(j/3)?1.25:1);
      lanes[j%3]+=p;
      if(job===7||job===4)repair+=Math.round(p*.04)
    });
    // Calculate from the report only. Old reports never gain skills on replay.
    const skills=bossSkills(b),ward=[0,0,0],strike=[0,0,0];
    const pairs=bossCombos(b),bonus=comboBonus(pairs,'boss');
    const focus=b.week?giantAt(b.week)[1]:1;
    let forge=0;
    for(const v of skills){
      if(v.key==='ward')ward[v.lane]=v.battle;
      if(v.key==='forge')forge=v.battle;
      if(v.key==='pack')strike[v.lane]+=v.battle;
      if(v.key==='nova')for(let j=0;j<3;j++)strike[j]+=v.battle
    }
    // Two bits per wave. Zero means the player did not strike, 1..3 select one lane.
    const free=!b.week&&validFront(b.front),live=!free&&!b.week&&Number.isInteger(b.sortie);
    const total=lanes.reduce((n,x)=>n+x,0);
    for(let n=1;n<=10&&gate>0;n++){
      const boss=!!b.week||n%5===0,base=b.week?400+200*n+25*n*n:[140,220,320,440,615,610,760,930,1140,1540][n-1];
      const before=[wall,gate],skill=b.help&&n%5===0?b.help:0;
      const lane=live?((b.sortie>>((n-1)*2))&3)-1:-1;
      const strikes=lanes.map((p,j)=>{
        const target=Math.round(base*(b.week?1:raidPercent(b.tier)/100)*(boss?(j===focus?1.65:.8):((j+n)%3===0?1.25:.9)));
        const defense=Math.round(.74*p+total*.26/3+tower*55+(skill===1?500:0)+(live?65:0)+(lane===j?650:0))+
          (boss?strike[j]+bonus.all+(j===focus?bonus.focus:0):0);
        const stopped=free?(b.front[n-1]>>(2*j))&3:0;
        const attack=free?Math.min(target,Math.round(defense*.55+target*stopped/3)):defense;
        score+=Math.min(target,attack);
        const leak=Math.max(0,target-attack);
        const raw=leak*.39*(skill===2?.25:1);
        const afterWard=boss&&ward[j]?raw*(100-ward[j])/100:raw;
        const damage=Math.ceil(boss&&bonus.shield?afterWard*(100-bonus.shield)/100:afterWard);
        return {target,attack,damage}
      });
      const damage=strikes.reduce((n,l)=>n+l.damage,0);
      gate=Math.max(0,gate-Math.max(0,damage-wall));
      wall=Math.max(0,wall-damage);
      const heal=gate>0?Math.min(wallMax-wall,repair,100+clinic*12):0;
      const extra=gate>0&&boss?Math.min(wallMax-wall-heal,forge):0;
      wall+=heal+extra;
      steps.push({n,boss,before,wall,gate,...(live?{lane}:{}),strikes,heal:heal+extra,damage,skill,
        ...(boss&&skills.length?{skills,extra}:{}),
        ...(boss&&pairs.length?{combos:pairs}:{})})
    }
    const win=gate>0,cleared=steps.length-(win?0:1);
    return {steps,win,cleared,wallMax,score:score+gate+wall,gold:total?cleared*30+(win?200:0):0,dust:total?Math.floor(cleared/3)+(win?3:0):0}
  }
  function resolveRaid(s,at,help,sortie,impact,random){
    const d=s.guard,b=muster(s,at,help);
    if(validFront(sortie))b.front=sortie.slice();else if(sortie!==undefined)b.sortie=sortie;
    const r=siege(b);
    if(!r.win||impact)breach(s.camp,b,r,impact);
    if(b.front&&r.win&&random&&random()<relicChance){
      const id=18+Math.floor(random()*slots.length);
      if(gearOK(id)&&s.stock[id]<999999){s.stock[id]++;b.relic=id}
    }
    d.logs.unshift(b);d.logs.length=Math.min(4,d.logs.length);
    if(d.pending<4&&(r.gold||r.dust)){
      d.gold+=r.gold;d.dust+=r.dust;d.pending++
    }
  }
  // Lazy offline resolution always runs BEFORE any changes to the lineup or stats.
  function settle(s,now){
    villageTick(s.camp,now);
    s.camp.work=workStatus(s,now).rows.map(({hero,qty,part,at})=>({hero,qty,part,at}));
    accrue(s.camp,now);
    const start=monday(now);
    if(start>s.contest.start)s.contest={start,tries:0,best:0,last:null};
    const d=s.guard;
    if(!d.next||now<d.next){patrolHome(s,now);return}
    const count=1+Math.floor((now-d.next)/round);
    d.next+=count*round;
    for(let n=Math.min(4,count);n>0;n--){
      const at=d.next-n*round;
      patrolHome(s,at);resolveRaid(s,at,0)
    }
    patrolHome(s,now)
  }
  // The temple is turn-based. Persist only the path and final drop, never a
  // client-supplied payout. A room code is safe, chest, bonus chest or miss.
  const templeDay=now=>Math.floor((now+7*hour)/(24*hour)),templeLimit=3;
  const templeRooms=['ซุ้มจันทร์','โถงผลึก','ธารคืนชีพ','สะพานดาว','บัลลังก์ผู้พิทักษ์'];
  function templeDoor(seed,j){
    const shrine=j===2,boss=j===4;
    const event=(seed>>(4+j*2))&3;
    const safe={name:shrine?'บ่อน้ำฟื้นพลัง':'ทางลัด',gold:[18,25,12,45][j],dust:0,heal:shrine?1:0};
    const risk={name:boss?'ราชันขุมดาว':['หีบต้องสาป','อสูรเฝ้าคลัง','ทางหมอก','ประตูผนึก'][event],
      gold:[45,65,90,125,240][j]+(boss?0:event*8),dust:[1,1,2,3,6][j],
      base:[69,61,56,48,43][j]-(boss?0:event*2)};
    return boss?[risk]:(seed>>j)&1?[risk,safe]:[safe,risk]
  }
  function templeTally(run){
    let hp=2,gold=0,dust=0,bonus=0;
    const log=[];
    for(const [j,code] of run.path.entries()){
      if(!hp||j>=5)break;
      const doors=templeDoor(run.seed,j),side=doors.findIndex(d=>!!d.base===!!code);
      const door=doors[side],miss=code===3,extra=code===2?2:0;
      const heal=door.heal&&hp<2?1:0;
      hp+=miss?-1:heal;
      if(!miss){gold+=door.gold;dust+=door.dust+extra;bonus+=extra}
      log.push({side,name:door.name,miss,heal,gold:miss?0:door.gold,dust:miss?0:door.dust+extra})
    }
    const depth=log.length,win=depth===5&&!log[4].miss,done=depth===5||!hp;
    if(!hp){gold=Math.floor(gold/2);dust=Math.floor(dust/2)}
    const xp=Math.floor((depth*30+(win?180:0))*(100+run.xpBonus)/100);
    return {depth,hp,gold,dust,xp,bonus,win,done,log,drop:win?run.drop:null}
  }
  function templeRun(v,receipt=false){
    if(!Array.isArray(v?.path)||v.path.length>5||!Number.isInteger(v.seed)||v.seed<0||v.seed>65535)return null;
    const path=Array.from(v.path);
    if(path.some((code,j)=>![0,1,2,3].includes(code)||(j===4&&!code)))return null;
    const run={seed:v.seed,path,xpBonus:amt(v.xpBonus,20),drop:gearOK(v.drop)&&v.drop>=6?v.drop:null};
    const a=templeTally(run);
    if(a.depth!==path.length||a.win!==(run.drop!==null))return null;
    if(receipt&&v.paid)run.paid={gold:amt(v.paid.gold,a.gold),dust:amt(v.paid.dust,a.dust),
      drop:v.paid.drop===a.drop?a.drop:null};
    return run
  }
  function templeClean(v){
    return {day:amt(v?.day,99999999),used:amt(v?.used,templeLimit),run:templeRun(v?.run),last:templeRun(v?.last,true)}
  }
  // Only return an alternative payout if at least one inventory would overflow.
  function templeOverflow(s,a,gold){
    const g=Math.min(a.gold,Math.max(0,999999999-gold)),dust=Math.min(a.dust,999999-s.dust);
    const drop=a.drop!==null&&s.stock[a.drop]>=999999?null:a.drop;
    return g===a.gold&&dust===a.dust&&drop===a.drop?null:{gold:g,dust,drop}
  }
  function temple(s,now){
    const d=s.vault,r=d.run,day=templeDay(now);
    const used=day>d.day?0:d.used,remaining=templeLimit-used;
    const tally=r?templeTally(r):null,odds=forecast(s,5);
    const doors=r&&!tally.done?templeDoor(r.seed,tally.depth).map((door,side)=>({
      ...door,id:tally.depth*2+side,
      chance:door.base?Math.min(95,door.base+Math.floor(odds.chance*.4)):100
    })):[];
    return {day,remaining,limit:templeLimit,rooms:templeRooms,doors,tally,odds,
      last:d.last?{...templeTally(d.last),...d.last.paid}:null}
  }
  function templeOrder(s,op,id,now,random,gold){
    const d=s.vault,r=d.run,view=temple(s,now);
    if(op==='vaultEnter'){
      if(r||s.until||!s.team.length)return {err:'vaultBusy'};
      if(!view.remaining)return {err:'vaultLimit'};
      if(view.day>d.day){d.day=view.day;d.used=0}
      d.used++;
      d.run={seed:Math.floor(random()*65536),path:[],xpBonus:view.odds.xpBonus,drop:null};
      return {}
    }
    if(!r)return {err:'stale'};
    if(op==='vaultDoor'){
      const door=view.doors.find(d=>d.id===id);
      if(!door)return {err:'stale'};
      if(!door.base)r.path.push(0);
      else if(random()*100>=door.chance)r.path.push(3);
      else{
        r.path.push(random()*100<view.odds.chest?2:1);
        if(r.path.length===5)r.drop=(random()*100<view.odds.rare?12:6)+Math.floor(random()*6)
      }
      return {}
    }
    const a=view.tally;
    if(id!==a.depth||!a.depth)return {err:'stale'};
    if(!Number.isSafeInteger(gold)||gold<0)return {err:'cap'};
    const partial=templeOverflow(s,a,gold);
    if(partial&&op!=='vaultPartial')return {err:'cap'};
    if(partial)r.paid=partial;
    const prize=partial||a;
    if(prize.drop!==null)s.stock[prize.drop]++;
    s.dust+=prize.dust;
    for(const i of s.team)s.xp[i]=Math.min(9900,s.xp[i]+a.xp);
    d.last=r;d.run=null;
    return {bounty:{gold:prize.gold,dust:prize.dust}}
  }
  // Stable recipe IDs are stored in saves. A workshop holds one paid order until claimed.
  const workshops=[
    {site:5,name:'โรงตีเหล็ก',icon:'⚒'},
    {site:3,name:'ร้านปรุงยา',icon:'⚗'},
    {site:1,name:'ร้านอาหาร',icon:'🍲'},
    {site:7,name:'โรงประดิษฐ์',icon:'💎'}
  ];
  const recipes=[
    {shop:0,gear:0,wood:6,stone:5,gold:90,sec:90},
    {shop:0,gear:1,wood:5,stone:7,gold:90,sec:90},
    {shop:0,gear:2,wood:4,stone:4,gold:65,sec:60},
    {shop:0,gear:3,wood:5,stone:3,gold:65,sec:60},
    {shop:1,name:'ยากระตุ้น',boost:60,wood:2,stone:1,gold:20,sec:30},
    {shop:1,name:'น้ำอมฤต',boost:150,wood:4,stone:3,gold:45,sec:75,level:2},
    {shop:2,name:'ซุปผัก',food:12,wood:2,stone:1,gold:10,sec:20},
    {shop:2,name:'สตูว์หม้อใหญ่',food:32,wood:4,stone:2,gold:25,sec:50,level:2},
    {shop:3,gear:4,wood:4,stone:6,gold:80,sec:80},
    {shop:3,gear:5,wood:3,stone:7,gold:80,sec:80}
  ].map((r,id)=>({id,level:1,name:r.name||gear[r.gear].name,...r}));
  function cleanShops(c,raw){
    const jobs=workshops.map(({site},j)=>{
      const job=raw?.jobs?.[j],r=Number.isInteger(job?.id)&&recipes[job.id];
      if(!r||r.shop!==j||c.levels[site]<r.level||!Number.isSafeInteger(job.end)||job.end<r.sec*1000)return null;
      return {id:r.id,end:job.end}
    });
    return {jobs,items:recipes.map(r=>r.gear===undefined?amt(raw?.items?.[r.id],99):0)}
  }
  function craftCheck(s,r,op,now,gold){
    const c=s.camp,site=workshops[r.shop].site,job=c.shops.jobs[r.shop];
    if(op==='useCraft'){
      if(!c.shops.items[r.id])return 'emptyCraft';
      if(r.boost)return s.trip!==null||s.until<=now?'needTraining':null;
      return c.people.food+r.food*unit>pantry(c)*unit?'foodFull':null
    }
    if(op==='makeCraft'){
      if(job)return 'craftBusy';
      if(c.levels[site]<r.level)return 'craftLevel';
      if(c.ruins&(1<<site))return 'craftFire';
      if(c.wood<r.wood||c.stone<r.stone)return 'material';
      if(!Number.isFinite(gold)||gold<r.gold)return 'gold'
    }else if(job?.id!==r.id||job.end>now)return 'craftWait';
    return (r.gear===undefined?c.shops.items[r.id]>=99:s.stock[r.gear]>=999999)?'craftFull':null
  }
  function clean(v){
    const xp={};
    heroes.forEach((_,i)=>{if(Number.isInteger(v?.xp?.[i]))xp[i]=Math.max(0,Math.min(9900,v.xp[i]))});
    const team=Array.isArray(v?.team)?[...new Set(v.team.filter(i=>valid(i)&&i in xp))].slice(0,5):[];
    const until=team.length?amt(v?.until,Number.MAX_SAFE_INTEGER):0;
    const stars={},kit={};
    for(const i in xp){
      stars[i]=amt(v?.stars?.[i],6)||1;
      kit[i]=slots.map((_,j)=>{
        const k=v?.kit?.[i]?.[j];
        return gearOK(k)&&gear[k].slot===j?k:null
      })
    }
    const last=v?.last;
    const trip=until&&routeOK(v?.trip)?v.trip:null;
    const [minXP,stepXP]=signatures[24].trip;
    const bonus=amt(last?.xpBonus,minXP+stepXP*5);
    const vault=templeClean(v?.vault);
    if(until||!team.length)vault.run=null;
    const camp=campData(v?.camp),guard=guardClean(v?.guard,xp);
    camp.shops=cleanShops(camp,v?.camp?.shops);
    camp.ruins=damageMask(v?.camp?.ruins,camp.levels);
    camp.people=cleanVillage(camp,v?.camp?.people);
    camp.work=cleanWork(camp,v?.camp?.work,xp,team,guard.grid);
    const patrol=team.length&&!until&&!vault.run&&amt(v?.patrol,Number.MAX_SAFE_INTEGER-patrolDuration);
    const log=v?.patrolLog,end=amt(log?.end,Number.MAX_SAFE_INTEGER);
    return {xp,team,until,vault,camp,...(patrol?{patrol}:{}),
      ...(end?{patrolLog:{end,wood:amt(log.wood,6),stone:amt(log.stone,3),dust:amt(log.dust,1)}}:{}),contest:contest(v?.contest),guard,seq:amt(v?.seq,Number.MAX_SAFE_INTEGER),stars,kit,dust:amt(v?.dust),
      stock:gear.map((_,k)=>amt(v?.stock?.[k])),trip,
      ...((trip!==null&&[1,skillVersion].includes(v?.tripSkills))?{tripSkills:v.tripSkills}:{}),
      last:routeOK(last?.id)&&(!last.win||gearOK(last.drop))?reward(last.id,!!last.win,last.drop,!!last.bonus,bonus>=minXP&&(bonus-minXP)%stepXP===0?bonus:0):null}
  }
  function offers(period,level=1){
    let seed=(period^0x345fce)>>>0;
    function rand(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
    const ids=[];
    for(let i=0;i<4+level;i++){
      const pool=heroes.map((_,j)=>j).filter(j=>!ids.includes(j));
      const w=pool.map(j=>[400,300,180,90,25,5][heroes[j].r]/pool.filter(k=>heroes[k].r===heroes[j].r).length);
      let x=rand()*w.reduce((a,b)=>a+b);
      ids.push(pool[w.findIndex(n=>(x-=n)<0)])
    }
    return ids
  }
  const level=(s,i)=>1+Math.floor((s.xp[i]||0)/100);
  function stats(s,i){
    const {r,job}=heroes[i], scale=1+r*.22+(level(s,i)-1)*.08+((s.stars?.[i]||1)-1)*.25;
    const plus=k=>(s.kit?.[i]||[]).reduce((n,j)=>n+(gear[j]?.[k]||0),0);
    const hp=Math.round((900+[600,350,50,0,150,100,180,400,230][job])*scale)+plus('hp');
    const atk=Math.round((80+[0,25,36,45,7,50,17,10,23][job])*scale)+plus('atk');
    const def=Math.round((42+[65,28,8,0,12,5,15,40,16][job])*scale)+plus('def');
    return {hp,atk,def,power:Math.round(hp/10+atk*2+def)}
  }
  // Stable for this slot and round. The client submits a choice, never the reward.
  function visitor(slot,period){
    let seed=period>>>0;
    for(const ch of String(slot))seed=Math.imul(seed^ch.charCodeAt(0),16777619);
    seed=Math.imul(seed^(seed>>>16),0x45d9f3b);
    return ((seed^(seed>>>16))>>>0)%3
  }
  const market=[{key:'wood',name:'ไม้',qty:5,buy:100,sell:40},{key:'stone',name:'หิน',qty:5,buy:150,sell:60}];
  function availableGoods(s,now){
    const c=s.camp,v=villageInfo(c),w=workStatus(s,now);
    return {wood:c.reserve*2+v.wood+w.wood,stone:c.reserve+v.stone+w.stone}
  }
  function apply(state,cmd,gold,now,random=Math.random){
    const s=clean(state),{id,op,seq,period}=cmd;
    let cost=0,loot=null,bounty=null;
    if(seq!==s.seq)return {err:'stale'};
    settle(s,now);
    const c=s.camp;
    let challenge=null;
    if(s.patrol&&(['toggle','train','depart','vaultEnter','patrolStart'].includes(op)||
      (['assign','wear','remove','star'].includes(op)&&s.team.includes(id))))return {err:'patrolBusy'};
    if(s.vault.run&&(['toggle','train','depart'].includes(op)||
      (['star','wear','remove'].includes(op)&&s.team.includes(id))))return {err:'vaultBusy'};
    if(['vaultEnter','vaultDoor','vaultTake','vaultPartial'].includes(op)){
      const result=templeOrder(s,op,id,now,random,gold);
      if(result.err)return result;
      bounty=result.bounty||null
    }else if(['makeCraft','takeCraft','useCraft'].includes(op)){
      const r=Number.isInteger(id)&&recipes[id];
      if(!r)return {err:'invalid'};
      const err=craftCheck(s,r,op,now,gold);
      if(err)return {err};
      const {items,jobs}=c.shops;
      if(op==='makeCraft'){
        cost=r.gold;c.wood-=r.wood;c.stone-=r.stone;
        jobs[r.shop]={id,end:now+r.sec*1000}
      }else if(op==='takeCraft'){
        if(r.gear===undefined)items[id]++;else s.stock[r.gear]++;
        jobs[r.shop]=null
      }else{
        items[id]--;
        if(r.boost)s.until=Math.max(now,s.until-r.boost*1000);
        else c.people.food+=r.food*unit
      }
    }else if(op==='repair'){
      // The order names exactly the sites confirmed, even if another raid just landed.
      if(!id||damageMask(id,c.levels)!==id||(id&c.ruins)!==id)return {err:'stale'};
      const bill=damageInfo(id);
      if(c.wood<bill.wood||c.stone<bill.stone)return {err:'material'};
      c.wood-=bill.wood;c.stone-=bill.stone;c.ruins&=~id
    }else if(op==='encounter'){
      if(period!==Math.floor(now/round)||(c.visitRound||0)>period)return {err:'stale'};
      if(!Number.isInteger(id)||id<0||id>=6||Math.floor(id/2)!==visitor(cmd.slot,period))return {err:'invalid'};
      const p=c.people;
      if(id===2){
        if(p.count>=housing(c)||p.count+p.waiting>=64)return {err:'housing'};
        if(!p.count)p.at=now;
        p.count++;p.food=Math.min(pantry(c)*unit,p.food+6*unit)
      }else if(id===3){
        if(c.wood<2)return {err:'material'};
        if(p.mood>=100)return {err:'moodFull'};
        c.wood-=2;p.mood=Math.min(100,p.mood+5)
      }else{
        const key=id%2?'stone':'wood',qty=[5,5,0,0,4,2][id];
        cost=[60,90,0,0,0,0][id];
        if(!Number.isFinite(gold)||gold<cost)return {err:'gold'};
        if(c[key]+qty>999999)return {err:'materialCap'};
        c[key]+=qty
      }
      c.visitRound=period+1
    }else if(op==='admit'){
      const p=c.people;
      if(!Number.isInteger(id)||id<1||id>p.waiting||id+p.count>housing(c))return {err:'housing'};
      if(!p.count)p.at=now;
      p.waiting-=id;p.count+=id;
      p.food=Math.min(pantry(c)*unit,p.food+id*6*unit)
    }else if(op==='labor'){
      const p=c.people;
      if(!Array.isArray(id)||id.length!==3||![0,1,2].every(i=>Number.isInteger(id[i])&&id[i]>=0&&id[i]<=p.count)||
        id[0]+id[1]+id[2]>p.count||!p.count)return {err:'labor'};
      p.jobs=id.slice()
    }else if(op==='villageTake'){
      const p=c.people,{wood,stone}=villageInfo(c);
      if(!wood&&!stone)return {err:'emptyFarm'};
      if(c.wood+wood>999999||c.stone+stone>999999)return {err:'materialCap'};
      c.wood+=wood;c.stone+=stone;p.wood-=wood*unit;p.stone-=stone*unit
    }else if(op==='assign'||op==='recall'){
      const j=cmd.station;
      if(!Number.isInteger(j)||j<0||j>=workplaces.length||!valid(id)||!(id in s.xp))return {err:'invalid'};
      const w=c.work[j];
      if(op==='recall'){
        if(w.hero!==id)return {err:'stale'};
        w.hero=null;w.at=0
      }else{
        if(!c.levels[workplaces[j].site])return {err:'workSite'};
        if(w.hero!==null||duty(s,id)>=0||s.guard.grid.includes(id))return {err:'workBusy'};
        if(s.team.includes(id)){
          if(s.until||s.vault.run||cmd.leaveTeam!==true)return {err:'workBusy'};
          s.team=s.team.filter(i=>i!==id)
        }
        w.hero=id;w.at=now
      }
    }else if(op==='collectCamp'){
      const {wood,stone}=availableGoods(s,now),v=villageInfo(c);
      if(!wood&&!stone)return {err:'emptyFarm'};
      if(c.wood+wood>999999||c.stone+stone>999999)return {err:'materialCap'};
      c.wood+=wood;c.stone+=stone;c.reserve=0;
      c.people.wood-=v.wood*unit;c.people.stone-=v.stone*unit;
      for(const w of c.work)w.qty=0
    }else if(op==='collectWork'){
      const pay=workStatus(s,now);
      if(!pay.wood&&!pay.stone)return {err:'emptyFarm'};
      if(c.wood+pay.wood>999999||c.stone+pay.stone>999999)return {err:'materialCap'};
      c.wood+=pay.wood;c.stone+=pay.stone;
      for(const w of c.work)w.qty=0
    }else if(op==='buySupply'||op==='sellSupply'){
      if(!Number.isInteger(id)||id<0||id>=market.length)return {err:'invalid'};
      if(!Number.isFinite(gold)||gold<0)return {err:'gold'};
      if(c.ruins&1)return {err:'craftFire'};
      const r=market[id];
      if(op==='buySupply'){
        if(gold<r.buy)return {err:'gold'};
        if(c[r.key]+r.qty>999999)return {err:'materialCap'};
        c[r.key]+=r.qty;cost=r.buy
      }else{
        if(c[r.key]<r.qty)return {err:'material'};
        if(gold+r.sell>999999999)return {err:'goldFull'};
        c[r.key]-=r.qty;bounty={gold:r.sell,dust:0}
      }
    }else if(op==='landscape'){
      const err=planError(id);if(err)return {err};
      c.plan=id.map(a=>a.slice())
    }else if(op==='build'){
      if(!Number.isInteger(id)||id<0||id>=buildings.length)return {err:'invalid'};
      const current=c.levels[id];
      if(current!==cmd.level||current>=buildingCap(id)||id&&current>=c.levels[0])return {err:'hall'};
      const bill=price(c,id);
      if(c.wood<bill.wood||c.stone<bill.stone)return {err:'material'};
      if(!Number.isFinite(gold)||gold<bill.gold)return {err:'gold'};
      cost=bill.gold;c.wood-=bill.wood;c.stone-=bill.stone;c.levels[id]++;
      if(id===8&&!current)c.farmAt=now
    }else if(op==='harvest'){
      if(!c.reserve)return {err:'emptyFarm'};
      if(c.wood+c.reserve*2>999999||c.stone+c.reserve>999999)return {err:'materialCap'};
      c.wood+=c.reserve*2;c.stone+=c.reserve;c.reserve=0
    }else if(op==='forge'){
      const n=c.levels[5];
      if(!gearOK(id)||id>=12||s.stock[id]<3||n<(id<6?1:3))return {err:'forge'};
      cost=(id<6?100:300)*(11-n)/10;
      if(!Number.isFinite(gold)||gold<cost)return {err:'gold'};
      s.stock[id]-=3;s.stock[id+6]++
    }else if(op==='weekly'){
      const start=monday(now),w=s.contest;
      if(cmd.start!==start||w.tries>=3||![1,2].includes(id))return {err:'week'};
      const fight=muster(s,now,id);
      delete fight.ruins;
      if(!fight.units.some(Boolean))return {err:'noTeam'};
      fight.week=start;
      const score=siege(fight).score;
      const dust=Math.max(0,weekPrize(score)-weekPrize(w.best));
      if(s.dust+dust>999999)return {err:'cap'};
      s.dust+=dust;fight.prize=dust;w.tries++;w.best=Math.max(score,w.best);w.last=fight;
      challenge={score,dust,start}
    }else if(op==='formation'){
      if(!Array.isArray(cmd.grid)||cmd.grid.length!==9)return {err:'grid'};
      const grid=formation(cmd.grid,s.xp);
      if(grid.some((i,j)=>cmd.grid[j]!==i||i!==null&&away(s,i,now)&&s.guard.grid[j]!==i))return {err:'grid'};
      s.guard.grid=grid
    }else if(op==='defend'||op==='sortie'||op==='frontline'){
      const d=s.guard,live=op!=='defend';
      if(op==='frontline'?(!validFront(id)||d.pending>=4):live?(!Number.isInteger(id)||id<0||id>=1048576):![1,2].includes(id))return {err:'raid'};
      if(cmd.expected!==d.next||now<d.next-notifyLead||!d.grid.some(i=>i!==null&&!away(s,i,now)))return {err:'raid'};
      const impact=op==='frontline'?cmd.impact:undefined;
      if(impact!==undefined&&(!Number.isInteger(impact)||impact<0||impact>7))return {err:'raid'};
      resolveRaid(s,now,live?0:id,live?id:undefined,impact,random);d.next=(d.next||now)+round
    }else if(op==='spoils'){
      const d=s.guard;
      if(!d.pending)return {err:'empty'};
      if(gold+d.gold>999999999||s.dust+d.dust>999999)return {err:'cap'};
      bounty={gold:d.gold,dust:d.dust};
      s.dust+=d.dust;d.pending=d.gold=d.dust=0
    }else if(op==='hire'){
      if(period!==Math.floor(now/round)||!offers(period,c.levels[1]).includes(id))return {err:'expired'};
      if(id in s.xp)return {err:'duplicate'};
      cost=Object.keys(s.xp).length?heroes[id].price:0;
      if(!Number.isFinite(gold)||gold<cost)return {err:'gold'};
      s.xp[id]=0;s.stars[id]=1;s.kit[id]=slots.map(()=>null);
      if(!s.until&&!s.patrol&&!s.vault.run&&s.team.length<5)s.team.push(id)
    }else if(op==='toggle'){
      if(s.until||!valid(id)||!(id in s.xp)||duty(s,id)>=0)return {err:'locked'};
      if(s.team.includes(id))s.team=s.team.filter(j=>j!==id);
      else if(s.team.length<5)s.team.push(id);
      else return {err:'full'}
    }else if(op==='patrolStart'){
      if(!s.team.length||s.until||s.vault.run)return {err:'locked'};
      s.patrol=now
    }else if(op==='depart'){
      if(s.until||!s.team.length||!routeOK(id))return {err:'locked'};
      c.boost=c.levels[2]*3;s.trip=id;s.tripSkills=skillVersion;s.until=now+routes[id].min*60000
    }else if(op==='collect'){
      if(s.trip===null||now<s.until)return {err:'locked'};
      loot=s.last=roll(s,random);
      c.people.rescued=loot.win?rescueCount(c,s.trip):0;
      c.people.waiting+=c.people.rescued;
      const timber=supplies(s.trip,loot.win);
      c.wood=amt(c.wood+timber);c.stone=amt(c.stone+Math.ceil(timber/2));
      for(const i of s.team)s.xp[i]=Math.min(9900,s.xp[i]+loot.xp);
      s.dust=amt(s.dust+loot.dust);
      if(loot.win)s.stock[loot.drop]=amt(s.stock[loot.drop]+1);
      s.trip=null;delete s.tripSkills;s.until=0
    }else if(op==='star'||op==='wear'||op==='remove'){
      if(!valid(id)||!(id in s.xp)||(s.until&&s.team.includes(id)))return {err:'locked'};
      if(op==='star'){
        const fee=starCost[s.stars[id]];
        if(!fee||fee>s.dust)return {err:'dust'};
        s.dust-=fee;s.stars[id]++
      }else{
        const k=cmd.gear;
        if(!gearOK(k))return {err:'gear'};
        const j=gear[k].slot,old=s.kit[id][j];
        if(op==='wear'){
          if(!s.stock[k]||old===k)return {err:'gear'};
          s.stock[k]--;s.kit[id][j]=k
        }else{
          if(old!==k)return {err:'gear'};
          s.kit[id][j]=null
        }
        if(old!==null)s.stock[old]++
      }
    }else if(op==='train'){
      if(s.until||!s.team.some(i=>s.xp[i]<9900))return {err:'locked'};
      c.training=40+10*c.levels[4];s.until=now+duration
    }else if(op==='claim'){
      if(s.trip!==null||!s.until||now<s.until)return {err:'locked'};
      for(const i of s.team)s.xp[i]=Math.min(9900,s.xp[i]+c.training);
      s.until=0
    }else return {err:'invalid'};
    s.seq++;
    return {state:s,cost,loot,bounty,challenge}
  }
  return {siegeSites,relicChance,availableGoods,visitor,market,havenPlan,havenLayout,havenSizes,planError,patrolPhase,patrolDuration,workshops,recipes,craftCheck,damageInfo,villageInfo,rescueCount,eras,eraAt,buildingCap,cityStorage,workplaces,workStatus,workCap,duty,output,temple,templeDay,templeOverflow,comboGuide,combosEnabled,tripCombos,bossCombos,signature,tripSkills,bossSkills,forecast,raidPercent,buildings,capacity,price,supplies,giantAt,weekPrize,monday,week,hour,waves,notifyLead,preferred,away,muster,siege,settle,routes,chance,slots,gear,starCost,credit,playerNeed,heroes,jobs,ranks,round,duration,clean,offers,stats,level,apply}
})();
if(typeof module!=='undefined')module.exports=Commander;
