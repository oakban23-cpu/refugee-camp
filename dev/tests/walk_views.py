"""Exercise directional player art through the game renderer in an isolated slot."""
import base64
import os
from pathlib import Path
from field_hud import local_test, PREVIEW

SHEET="""()=>{
 const classes=['melee','archer','mage','assn','sup'],dirs=[6,7,0,1,2,3,4,5];
 const check=(a,k)=>{if(!a)throw Error(k)};
 const out=document.createElement('canvas'),ctx=out.getContext('2d');
 const prev=g,pose=CHA;
 const eqs=[null,...[1,4,6].map(i=>{
   const eq={};for(const sl of SLOTS){eq[sl]=genItem(10,sl,i,i);eq[sl].u=5}return eq
 })];
 const gearState=JSON.stringify(eqs);
 const actor={x:me.x,y:me.y,dt:performance.now()+999999};
 for(let i=0;i<8;i++){
  const a=i*Math.PI/4;walkTick(actor,Math.cos(a)*3,Math.sin(a)*3);
  check(walkHeadings.get(actor).i===i,'bearing '+i);
  walkTick(actor,0,0);walkTick(actor,110,0);
  check(walkHeadings.get(actor).i===i,'idle or warp '+i)
 }
 window.walkSheet=(variant,phase=1,video=false)=>{
  out.width=1440;out.height=video?810:1060;g=ctx;
  const text=(s,x,y,font,col)=>{ctx.font=font+'px system-ui';ctx.textAlign='center';ctx.fillStyle=col;ctx.fillText(s,x,y)};
  try{
   const bg=g.createLinearGradient(0,0,0,out.height);bg.addColorStop(0,'#17263e');bg.addColorStop(1,'#0c0f1d');g.fillStyle=bg;g.fillRect(0,0,out.width,out.height);
   text(video?'ท่าเดิน  •  8 ทิศทาง':variant?'ชุดสวมใส่  •  8 ทิศทาง':'ชุดประจำอาชีพ  •  8 ทิศทาง',720,48,'bold 29','#ffe2a3');
   const rows=video?3:5,step=video?221:185;
   const now=phase*.1+1.1;
   for(let j=0;j<8;j++){
    const i=dirs[j],x=90+180*j;
    text(['เหนือ','ตะวันออกเฉียงเหนือ','ตะวันออก','ตะวันออกเฉียงใต้','ใต้','ตะวันตกเฉียงใต้','ตะวันตก','ตะวันตกเฉียงเหนือ'][j],x,93,'18','#c1d8ec');
    for(let row=0;row<rows;row++){
     const cls=classes[video?[0,2,1][row]:row],y=110+step*row;
     const eq=eqs[variant?(row%3)+1:0],code=s=>eq?lkc(eq[s]):0;
     ctx.save();ctx.translate(x,y+step*.685);
     ctx.fillStyle='#92b7e00c';ctx.beginPath();ctx.roundRect(-85,-step*.685,170,step-7,12);ctx.fill();
     ctx.fillStyle='#060817aa';ctx.beginPath();ctx.ellipse(0,step*.222,42,10,0,0,7);ctx.fill();
     const sc=video?3.12:2.6;ctx.scale(sc,sc);
     CHA={view:walkViews[i],fx:walkViews[i].sign,mv:1,pace:.35,cast:null};
     drawChar(0,0,cls,CHA.fx,phase,code('h'),now,code('b'),code('w'),code('a'),0,0,eq);
     ctx.restore()
    }
   }
   check(JSON.stringify(eqs)===gearState,'gear mutation');
   return out.toDataURL(video?'image/jpeg':'image/png',.96).split(',')[1]
  }finally{g=prev;CHA=pose}
 };
 return true
}"""

def exercise(p):
    p.on('pageerror',lambda e:print(str(e)[:200]))
    assert p.evaluate(SHEET)
    for i in range(2):
        data=p.evaluate('i=>walkSheet(i)',i)
        if PREVIEW:
            (Path(PREVIEW)/f'views{i}.png').write_bytes(base64.b64decode(data))
    print("Bearings and costume sheets OK")
    result=p.evaluate("""()=>{
      const must=(v,k)=>{if(!v)throw Error(k)},oldEq=me.eq,oldFace=me.face;
      const remote={x:CX,y:CY,dt:performance.now()+30000};
      const key='walkDemo';others[key]=remote;
      const save=[me.x,me.y,me.wk,me.atkT,me.cast,me.riding,me.dt,me.fx];
      me.x=CX;me.y=CY+88;me.dt=remote.dt;me.atkT=0;me.cast=null;me.riding=false;
      const angles=[];
      try{
       for(let i=0;i<8;i++){
        const a=i*Math.PI/4,dx=Math.cos(a)*4,dy=Math.sin(a)*4;
        walkTick(me,dx,dy);walkTick(remote,-dx,-dy);
        const look={...myLook(),u:uid};
        must(actorView({u:key},null).i===(i+4)%8,'remote');
        villagePlayer(me.x,me.y,me.cls,'Astra',100,100,false,look.h,look.b,me.wk,1,null,1,look);
        angles.push(ANS[uid].view.i);
        must(ANS[uid].view.i===i,'player '+i);
        walkTick(me,0,0);must(actorView(look,null).i===i,'stopped');
       }
       me.face=-Math.PI/2;
       must(actorView({u:uid,ak:.2},null).i===6,'attack');
       me.eq={};
       for(const sl of ['a','w','b','h']){
        const it=genItem(10,sl,4,4);me.eq[sl]=it;
        must(myLk(sl)===lkc(it)&&myLk(sl)!==0,'equip '+sl);
        draw();
       }
       ov.hidden=false;gearUI();const canvas=$('gpv');
       must(canvas,'gear preview');
       canvas.scrollIntoView({block:'center'});
       const eq=JSON.stringify(me.eq);
       for(let i=1;i<=8;i++){
        for(const ev of ['pointerdown','pointerup'])canvas.dispatchEvent(new PointerEvent(ev,{bubbles:true,clientX:80,pointerId:4}));
        must(Math.abs(GPV.tr-i*Math.PI/4)<.01,'tap '+i);
        GPV.rot=GPV.tr;GPV.pose='run';GPV.drag={};drawGearPreview();GPV.drag=null;
       }
       must(JSON.stringify(me.eq)===eq,'preview changed gear');
       return angles
      }finally{
       delete others[key];me.eq=oldEq;me.face=oldFace;ov.hidden=true;
       [me.x,me.y,me.wk,me.atkT,me.cast,me.riding,me.dt,me.fx]=save
      }
    }""")
    print("Local, remote, equipment, rotation",result)
    if PREVIEW and os.getenv('WALK_VIDEO'):
        for i in range(32):
            data=p.evaluate('i=>walkSheet(1,i*Math.PI/16,true)',i)
            (Path(PREVIEW)/f'step{i:02}.jpg').write_bytes(base64.b64decode(data))

if __name__=='__main__':
    local_test(exercise)
