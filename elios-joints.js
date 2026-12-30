// Shared by the prologue and the playable form. Atlas pivots use 1000 units per hero.
 function mantle(front,t,speed,lean){
  const count=12,rows=[[0,-223,85]],drift=front?.21:1;
  let a=0,b=-223;
  for(let i=1;i<=count;i++){
   const k=i/count;
   const offset=drift*(.67+.38*speed+.36*pose.jump)+lean*.44;
   const angle=follow('cloth'+i,offset+.33*k*sin(5.1*t-5.8*k)+.28*k*cos(wingTime-.7-3*k),21-k*11,.73);
   a-=53*sin(angle);b+=53*cos(angle);
   rows.push([a,b,83+k*(front?205:124)+k*22*sin(t*3.9-4*k)])
  }
  function point(row,q){
   const [px,py,w]=rows[row],k=row/count;
   return [px+q*w,py+k*(32*sin(t*4+k*4+q*4)+q*drift*w*.37)-k*k*46*abs(q)]
  }
  function band(lo,hi,c){
   x.beginPath();
   for(let i=0;i<=count;i++)x.lineTo(...point(i,lo));
   for(let i=count;i>=0;i--)x.lineTo(...point(i,hi));
   x.closePath();x.fillStyle=c;x.fill()
  }
  band(-1,1,'#b57f3a');band(-.965,.965,'#142054');
  for(let i=0;i<5;i++){
   const q=i*.38-.95,g=x.createLinearGradient(...point(8,q),...point(8,q+.38));
   g.addColorStop(0,'#12183c');g.addColorStop(.29,'#263987');g.addColorStop(.56,'#4866c2');g.addColorStop(1,'#101438');
   band(q,q+.386,g)
  }
  for(const side of [-1,1]){
   band(.91*side,.926*side,'#ffdd8b');
   for(let i=4;i<count;i+=2){
    x.save();x.translate(...point(i,.955*side));
    x.fillStyle='#ffe39e';x.rotate(.62);x.fillRect(-6,-6,12,12);x.restore()
   }
  }
  x.beginPath();for(let j=0;j<=32;j++)x.lineTo(...point(count,j/16-1));stroke('#ffcf7d',6,.98)
 }
 // Two-link inverse kinematics. The grip is shared by the sword, sparks and fist.
 function arm(side,sx,sy,tx,ty,open,blade,shine){
  const theta=Math.atan2(ty-sy,tx-sx),d=limit(hypot(tx-sx,ty-sy),52,322);
  const upper=153,lower=172;
  const angle=theta-side*Math.acos(limit((upper*upper+d*d-lower*lower)/(2*upper*d),-1,1));
  const ex=sx+upper*cos(angle),ey=sy+upper*sin(angle);
  const hx=sx+cos(theta)*d,hy=sy+sin(theta)*d;
  const mirror=side===1?-1:1;
  x.save();x.translate(sx,sy);x.rotate(angle-PI/2-mirror*.365);x.scale(mirror,1);
  part('armor',922,0,321,388,1107,150,.712);x.restore();
  if(blade!==null){
   x.save();x.translate(hx,hy);x.rotate(blade);
   part('armor',1794,0,328,724,1956,586,.86);
   if(shine>.02){
    light(0,-96,97,'#ffe384',shine*.72);
    star(0,-495,56,'#fff3ad',shine)
   }
   x.restore()
  }
  x.save();x.translate(ex,ey);
  x.rotate(Math.atan2(hy-ey,hx-ex)-PI/2+mirror*(open?-.086:.203));
  x.scale(mirror,1);
  if(open)part('armor',1381,312,242,386,1513,351,.722);
  else part('armor',923,310,252,361,1029,354,.737);
  x.restore();
  if(open&&shine>.01)light(hx,hy,97,'#66dfff',shine)
 }
