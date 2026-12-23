'use strict';
// All locations are in camp-haven's 1000 unit world. These effects have no save state.
function havenNature(items){
 const birds=[[449,437],[533,463],[552,398]].map(([x,y],i)=>({x,y,side:i?1:-1,flight:0,wait:0}));
 const blossoms=[[42,228],[53,500],[969,357],[944,612],...items.filter(a=>a[2]===0).map(([x,y])=>[x,y-50])];
 const flowers=[[439,397],[552,513],[331,524],[651,448],[188,560],[535,282],[675,735],[820,333],
  ...items.filter(a=>a[2]===1).map(([x,y])=>[x,y-20])];
 const lamps=items.filter(a=>a[2]===2).map(([x,y,,flip])=>[x+(flip?-9:9),y-37]);
 // Fly out and back on different arcs. Wait offstage until the player moves away.
 function flock(player,dt,still){
  for(const b of birds){
   const r=Math.hypot(b.x-player.x,b.y-player.y);
   if(still){b.flight=b.wait=0;continue}
   if(!b.flight&&r<72)b.flight=.001;
   if(!b.flight)continue;
   if(b.flight>=1&&b.flight<2){
    b.wait=r>110?b.wait+dt:0;
    if(b.wait>2.8+b.side*.5)b.flight=2;
   }else{
    b.flight+=dt*(b.flight<1?.76:.62);
    if(b.flight>=3)b.flight=b.wait=0
   }
  }
 }
 function water(g,t,visible){
  g.save();g.lineCap='round';
  if(visible(494,432,80)){
   // The pressure jet, small ballistic jets and ripples share their landing points.
   g.save();g.translate(494,420);
   g.strokeStyle='#e1ffff';g.fillStyle='#edffff';
   for(let i=0;i<6;i++){
    const a=i*1.0472+.37,dx=Math.cos(a),dy=Math.sin(a)*.68;
    if(dy<0&&Math.abs(dx)<.6)continue;
    const h=30+Math.sin(3*t+i)*2;
    const x=dx*32,y=dy*32+23;
    g.lineWidth=1.35;g.globalAlpha=.42;
    g.beginPath();g.moveTo(dx*7,0);g.quadraticCurveTo(dx*19,-h,x,y);g.stroke();
    for(let j=0;j<3;j++){
     const u=(t*1.65+i*.47+j/3)%1,v=1-u;
     g.globalAlpha=.9;g.beginPath();g.arc(dx*(7*v*v+38*v*u+32*u*u),-2*h*v*u+y*u*u,1.25,0,7);g.fill()
    }
    const r=(t*1.65+i*.47)%1;
    g.globalAlpha=.88*(1-r);g.beginPath();g.ellipse(x,y,2+r*6,1+r*3,0,0,7);g.stroke()
   }
   for(let i=0;i<13;i++){
    const u=(t*1.46+i*.23)%1;
    g.globalAlpha=1-u*u;g.beginPath();g.arc(Math.sin(i*19)*u*14,-8-4*u*(1-u)*(26+i%4*3),1.35,0,7);g.fill()
   }
   g.restore()
  }
  if(visible(916,101,98)){
   g.strokeStyle='#e6ffff';g.fillStyle='#f3ffff';
   for(let i=0;i<27;i++){
    const x=895+(i*17%42),u=(t*(.95+i%4*.08)+i*.381)%1;
    g.globalAlpha=.25+.4*Math.sin(u*3.14);g.lineWidth=1+i%3;
    const y=44+u*u*101;
    g.beginPath();g.moveTo(x,y);g.lineTo(x+1,y+4+u*13);g.stroke();
    const v=(i*.73+t*1.66)%1;
    g.globalAlpha=.85*(1-v);
    g.beginPath();g.arc(x+(x-916)*v*.64,154-4*v*(1-v)*(7+i%13)+v*9,1+v*2,0,7);g.fill()
   }
  }
  g.strokeStyle='#dfffff';
  for(let i=0;i<84;i++){
   const x=25+i*137%960,y=811+i*23%59;
   if(!visible(x,y,30)||(x>431&&x<550)||(y>845&&(x<226||Math.abs(x-348)<49||Math.abs(x-614)<48||Math.abs(x-812)<32||x>926)))continue;
   const u=(t*.7+i*.618)%1,a=x-17*u;
   g.globalAlpha=Math.sin(u*Math.PI)*.8;g.lineWidth=1.6;
   g.beginPath();g.moveTo(a,y);g.quadraticCurveTo(a+5,y-2,a+9,y);g.stroke();
   if(i%4===0){g.beginPath();g.moveTo(a+4,y-4);g.lineTo(a+4,y+3);g.stroke()}
  }
  g.restore()
 }
 function bird(g,b,i,t){
  if(b.flight>=1&&b.flight<2)return;
  const incoming=b.flight>=2,u=incoming?3-b.flight:b.flight;
  const face=b.side*(incoming||!u?-1:1);
  const x=b.x+b.side*(u*230+u*u*90),y=b.y-u*213-48*Math.sin(u*3.14);
  g.save();g.translate(x,y);
  g.globalAlpha*=Math.min(1,(1-u)*4);g.scale(face,1);
  const oval=(x,y,w,h,color,angle=0)=>{
   g.fillStyle=color;g.beginPath();g.ellipse(x,y,w,h,angle,0,7);g.fill()
  };
  if(!u)oval(0,1,8,2.8,'#18334777');
  const lift=u?Math.sin(33*t+i)*.9:Math.max(0,Math.sin(3*t+i*2.2))**12*3;
  g.translate(0,-7-lift);
  const coat=['#2e98d2','#f29428','#4c96da'][i],shade=i===1?'#963e27':'#17426d';
  oval(-9,-1,7,2.2,shade,.36);
  oval(0,0,8,6.7,'#172337');oval(0,-.5,7.3,6,coat);oval(2,2,5.5,3.4,'#fff0cf');
  oval(4,-4,5,5,'#172337');oval(4,-4,4.2,4.3,coat);
  g.fillStyle='#ffbe46';g.beginPath();g.moveTo(8,-5);g.lineTo(12,-3);g.lineTo(8,-2);g.fill();
  oval(5.5,-4,1.4,1.65,'#0f1423');oval(5.8,-4.5,.55,.55,'white');
  g.translate(-1,0);g.rotate(u?.4+lift*1.25:-.3);
  oval(-4,0,u?11:5.8,3.5,shade);oval(-4,-1,u?9:4.4,2,i===1?'#ffc157':'#7bcff6');g.restore()
 }
 // Emit short-lived motes from the actual active building, including moved plots.
 function workshop(g,i,x,y,size,t){
  if(i!==5&&i!==7)return;
  const forge=i===5;
  g.save();g.translate(x+(forge?.09:0)*size,y-size*(forge?.26:.84));
  g.globalCompositeOperation='lighter';
  for(let j=0;j<10;j++){
   const a=t*2+j*2.4,f=(t*(forge?.67:.33)+j*.37)%1;
   const dx=Math.sin(a)*(forge?13:20),dy=forge?-f*46:Math.cos(a)*7+9-38*f;
   g.fillStyle=forge?'#ff9934':'#82acff';
   g.globalAlpha=Math.sin(f*Math.PI);
   g.beginPath();g.arc(dx,dy,forge?1.55:1.9,0,7);g.fill();
   if(!forge){g.fillRect(dx-.55,dy-4,1.1,8);g.fillRect(dx-3,dy-.55,6,1.1)}
  }
  g.restore()
 }
 function air(g,t,dark,visible){
  g.save();
  if(dark<1){
   g.globalAlpha=1-dark;
   birds.forEach((b,i)=>{if(visible(b.x,b.y,400))bird(g,b,i,t)});
   for(let i=0;i<flowers.length;i++){
    const [a,b]=flowers[i];if(!visible(a,b,55))continue;
    const u=t+i*7,x=a+27*Math.sin(u*.91)+8*Math.sin(u*2.3),y=b+14*Math.cos(u)+6*Math.sin(u*3);
    g.save();g.translate(x,y);g.rotate(.45*Math.sin(u*2));g.scale(.22+.78*Math.abs(Math.sin(u*10)),1);
    for(const d of [-1,1]){
     g.fillStyle=['#ff992d','#72eaff','#fff7c3'][i%3];g.strokeStyle='#473342';g.lineWidth=1;
     g.beginPath();g.ellipse(d*3,-2,3,4.5,d*.7,0,7);g.ellipse(d*2.5,2.2,2,2.5,0,0,7);g.fill();g.stroke()
    }
    g.fillStyle='#35223e';g.fillRect(-.75,-3,1.5,7);g.restore()
   }
  }
  for(let i=0;i<blossoms.length;i++){
   const [x,y]=blossoms[i];if(!visible(x,y,228))continue;
   for(let j=0;j<9;j++){
    const k=i*9+j,f=(t*(.105+j%3*.019)+k*.618)%1;
    const dx=(x>830?-1:1)*f*(74+j*16)+Math.sin(t*2+k)*12;
    g.globalAlpha=(1-dark*.56)*Math.min(1,f*7,(1-f)*4);
    g.fillStyle=j%2?'#ffacc6':'#fff0f4';g.beginPath();
    g.ellipse(x+dx,y+f*98+Math.cos(k*8)*26+Math.sin(t+k)*12,3.4,1.2+Math.sin(t*5+k)*.85,t*2+k,0,7);g.fill()
   }
  }
  if(dark){
   g.globalCompositeOperation='lighter';
   for(let i=0;i<56;i++){
    const x=64+i*163%865+18*Math.cos(t*.87+i),y=144+i*97%628+10*Math.sin(t*1.4+i);
    if(!visible(x,y,16))continue;
    const a=dark*(.5+.5*Math.sin(i*13+t*2.35))**2;
    if(a<.07)continue;
    for(const r of [10,5,1.8]){
     g.globalAlpha=a*(r===10?.08:r===5?.22:1);g.fillStyle='#e4ff83';
     g.beginPath();g.arc(x,y,r,0,7);g.fill()
    }
   }
  }
  g.restore()
 }
 return {water,flock,air,lamps,workshop}
}
exports.source=()=>havenNature.toString()+'\n';
