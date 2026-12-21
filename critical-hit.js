// Hook the existing critical roll, monster pose, damage label and SFX channel.
// Never change monster coordinates, timers, hit packets or combat randomness.
const criticalHit=(()=>{
 const motion=typeof matchMedia==='function'?matchMedia('(prefers-reduced-motion: reduce)'):null;
 const impulses=new WeakMap(),tau=2*Math.PI;
 const clamp=x=>Math.max(0,Math.min(1,x));
 const active=()=>CFGV.critFx!==0;
 const dynamic=()=>active()&&CFGV.vfx!==0&&!motion?.matches;
 function note(m,cr,level){
  // Called after skill critical rolls and shield checks, including auto attacks.
  m._hcr=cr?1.6:1;
  if(!cr||!dynamic()||m.t<0||m.t>2||m.inv||m.dum||m.wb||m.pv||m.mir||m.wsp||m.hg||m.ank||m.mr)return;
  const angle=Math.atan2(m.y-me.y,m.x-me.x);
  const weight=m.el||m.t===2?.7:1;
  impulses.set(m,{at:m.hitT,dx:Math.cos(angle),dy:Math.sin(angle),power:weight*(level===2?1.17:1)})
 }
 function recoil(m){
  const q=impulses.get(m);
  if(!q||!dynamic())return null;
  const t=(performance.now()-q.at)/1000;
  if(t<0||t>=.36){impulses.delete(m);return null}
  // Snap away from the attacker, arc up and settle into the original pose.
  const a=clamp(t/.104),b=clamp((t-.104)/.256),hop=clamp(t/.265);
  const f=(a*(2-a))*(1-b*b*(3-2*b))*q.power;
  const squash=Math.exp(-t*19)*Math.cos(38*t)*q.power;
  return {ox:19*f*q.dx,oy:13*f*q.dy-7*4*hop*(1-hop)*q.power,
   sx:.24*squash,sy:-.25*squash,r:q.dx*(.31*f+.1*squash)}
 }
 function pad(m){
  const q=impulses.get(m);
  return q&&performance.now()-q.at<360?30:0
 }
 function slam(){
  // Short attack, low thump and a delayed metallic tail. SFXG rate-limits groups.
  noise(.061,.23,4600);tone(214,.23,'triangle',.31,38);
  tone(103,.39,'sine',.42,34,.019);noise(.29,.3,780,.024);
  tone(1270,.21,'triangle',.088,740,.013);tone(1930,.16,'sine',.065,1140,.04);
  noise(.18,.085,2300,.11)
 }
 function burst(d,age,lite){
  if(!d.c||typeof d.c==='string'||!active())return false;
  if(!dynamic()||lite||age<0||age>=.34||d.hx==null)return true;
  const k=age/.34,p=1-(1-k)**3,fade=(1-k)**1.4,ult=d.s===2;
  const radius=9+32*p,scale=ult?1.24:1;
  g.save();
  try{
   g.translate(d.hx,d.hy);g.rotate(d.angle||0);g.scale(scale,scale);
   g.globalAlpha*=fade;
   landBloom(0,0,46,'#ff5814ce');
   // Thin shock front with a bright edge and a wider ember trail.
   for(const side of [-1,1]){
    g.save();g.scale(side,1);g.rotate(-.32);
    g.beginPath();g.moveTo(-radius*.33,-radius*.61);
    g.quadraticCurveTo(radius*1.8,-radius*.03,-radius*.06,radius*.72);
    g.quadraticCurveTo(radius*(1.63-.34*fade),0,-radius*.33,-radius*.61);
    g.fillStyle=side>0?'#fff0a3':'#ff853a';g.fill();g.restore()
   }
   for(let j=0;j<(ult?16:12);j++){
    const a=j*2.4+(d.target|0)*.61,x=Math.cos(a),y=Math.sin(a);
    const r=4+(19+j%5*5)*p,len=(j%3?12:25)*(1-k)+2,w=(j%3?1.95:3)*fade;
    const dx=x*r+11*p,dy=y*r*.8;
    landFacet(j%2?'#ff7035':'#ffe55b',dx-y*w,dy+x*w,dx+x*len,dy+y*len,dx+y*w,dy-x*w);
    if(j%3===0)landSpark(dx+x*len,dy+y*len,3*fade,'#fffbe6')
   }
   g.rotate(-.15);
   landFacet('#ffab28',-51*fade,0,-5,-6,62*fade,0,3,6);
   landFacet('#fff7b5',-39*fade,0,-7,-2,51*fade,0,3,2);
   landSpark(0,0,16*fade,'#ffffee')
  }finally{g.restore()}
  return true
 }
 // Draw inside the space already reserved by combatSpace. A single row
 // owns the badge and number, including the ultimate/critical combination.
 function label(d,age,x,y,half,sz,str,badge,lite){
  if(!active()||!d.c||typeof d.c==='string'||d.hx==null||lite||!dynamic())return false;
  const f=clamp(age/.29),kick=Math.sin(Math.PI*f)*(1-f);
  const w=half-4,ult=d.s===2;
  g.save();
  try{
   g.translate(x,y-5);g.globalAlpha*=clamp(d.t*4);
   const cap=-sz-6,span=Math.min(w-1,ult?49:35);
   const edge=ult?'#ffe660':'#ffac29';
   if(f<1){
    g.save();g.globalAlpha*=1-f;
    for(let j=0;j<8;j++){
     const s=j%2?-1:1,h=(j>>1)-1.5;
     const dx=s*(w*.5+w*.52*f),dy=-sz*.5+h*6;
     landFacet(j%3?edge:'#fff5d4',dx,dy-2,dx+s*(1-f)*15,dy+h*5,dx,dy+2)
    }
    g.restore()
   }
   // Slanted enamel flash and a dark lower edge keep the value readable on snow.
   landFacet('#39101a',-span-3,cap+7,-span+3,cap-7,span+3,cap-7,span-3,cap+7);
   landFacet(ult?'#ab2170':'#c43018',-span,cap+5,-span+5,cap-6,span,cap-6,span-5,cap+5);
   atlasLine(edge,1.3,-span+3,cap-7,span+3,cap-7);
   g.font='900 italic 9px system-ui';g.fillStyle='#fff9d2';g.fillText(badge,0,cap+3,2*span-11);
   g.font='900 italic '+sz+'px system-ui';
   const raw=g.measureText(str).width;
   const stretch=Math.min((2*w-4)/Math.max(1,raw),1+.24*kick);
   g.scale(stretch,1+.16*kick);
   const ink=g.createLinearGradient(0,-sz,0,2);
   ink.addColorStop(0,'#ffffff');ink.addColorStop(.42,'#fff9d4');
   ink.addColorStop(.69,'#ffdd47');ink.addColorStop(1,ult?'#ff495c':'#ff6d19');
   g.lineJoin='round';
   const chunks=[];
   if(f===1||str.length>9)chunks.push([str,0,0]);
   else{
    let dx=-raw/2;
    for(let i=0;i<str.length;i++){
     const width=g.measureText(str[i]).width;
     chunks.push([str[i],dx+width/2,(i%2?5:-4)*kick]);dx+=width
    }
   }
   // Stroke all digits before the fill so adjacent outlines never hide a digit.
   g.strokeStyle='#340f1c';g.lineWidth=5;
   for(const [ch,dx,dy] of chunks)g.strokeText(ch,dx,dy+1);
   g.fillStyle=ink;
   for(const [ch,dx,dy] of chunks)g.fillText(ch,dx,dy);
   if(f<1)landSpark(-raw*.42+raw*.84*f,-sz*.7,5*(1-f),'#ffffff')
  }finally{g.restore()}
  return true
 }
 return {note,recoil,pad,slam,burst,label,active,dynamic}
})();
