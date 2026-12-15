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
  function clean(v){
    const xp={};
    heroes.forEach((_,i)=>{if(Number.isInteger(v?.xp?.[i]))xp[i]=Math.max(0,Math.min(9900,v.xp[i]))});
    const team=Array.isArray(v?.team)?[...new Set(v.team.filter(i=>valid(i)&&i in xp))].slice(0,5):[];
    return {xp,team,until:team.length&&Number.isSafeInteger(v?.until)&&v.until>0?v.until:0,seq:Number.isSafeInteger(v?.seq)?v.seq:0}
  }
  function offers(period){
    let seed=(period^0x345fce)>>>0;
    function rand(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
    const ids=[];
    for(let i=0;i<5;i++){
      const pool=heroes.map((_,j)=>j).filter(j=>!ids.includes(j));
      const w=pool.map(j=>[400,300,180,90,25,5][heroes[j].r]/pool.filter(k=>heroes[k].r===heroes[j].r).length);
      let x=rand()*w.reduce((a,b)=>a+b);
      ids.push(pool[w.findIndex(n=>(x-=n)<0)])
    }
    return ids
  }
  const level=(s,i)=>1+Math.floor((s.xp[i]||0)/100);
  function stats(s,i){
    const {r,job}=heroes[i], scale=1+r*.22+(level(s,i)-1)*.08;
    const hp=Math.round((900+[600,350,50,0,150,100,180,400,230][job])*scale);
    const atk=Math.round((80+[0,25,36,45,7,50,17,10,23][job])*scale);
    const def=Math.round((42+[65,28,8,0,12,5,15,40,16][job])*scale);
    return {hp,atk,def,power:Math.round(hp/10+atk*2+def)}
  }
  function apply(state,cmd,gold,now){
    const s=clean(state),{id,op,seq,period}=cmd;
    let cost=0;
    if(seq!==s.seq)return {err:'stale'};
    if(op==='hire'){
      if(period!==Math.floor(now/round)||!offers(period).includes(id))return {err:'expired'};
      if(id in s.xp)return {err:'duplicate'};
      cost=Object.keys(s.xp).length?heroes[id].price:0;
      if(!Number.isFinite(gold)||gold<cost)return {err:'gold'};
      s.xp[id]=0;
      if(!s.until&&s.team.length<5)s.team.push(id)
    }else if(op==='toggle'){
      if(s.until||!valid(id)||!(id in s.xp))return {err:'locked'};
      if(s.team.includes(id))s.team=s.team.filter(j=>j!==id);
      else if(s.team.length<5)s.team.push(id);
      else return {err:'full'}
    }else if(op==='train'){
      if(s.until||!s.team.some(i=>s.xp[i]<9900))return {err:'locked'};
      s.until=now+duration
    }else if(op==='claim'){
      if(!s.until||now<s.until)return {err:'locked'};
      for(const i of s.team)s.xp[i]=Math.min(9900,s.xp[i]+50);
      s.until=0
    }else return {err:'invalid'};
    s.seq++;
    return {state:s,cost}
  }
  return {heroes,jobs,ranks,round,duration,clean,offers,stats,level,apply}
})();
if(typeof module!=='undefined')module.exports=Commander;
