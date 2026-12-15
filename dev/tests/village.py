"""Camp camera, input and depth tests. Optional stills and walking preview."""
import base64
import os
from pathlib import Path
from field_hud import local_test, PREVIEW

def exercise(p):
    def place(x,y,z=1):
        p.evaluate("""([x,y,z])=>{me.x=CX+x;me.y=CY+y;Village.zoom=ZM.z=z;banner=null;draw()}""",[x,y,z])
    def still(name):
        if PREVIEW:
            data=p.evaluate("""()=>{banner=null;draw();return cv.toDataURL('image/jpeg',.96).split(',')[1]}""")
            (Path(PREVIEW)/(name+'.jpg')).write_bytes(base64.b64decode(data))
    p.set_viewport_size(dict(width=1160,height=750))
    p.evaluate('()=>{fitStage();window.DNH=11;me.x=CX;me.y=CY+70}')
    p.wait_for_function('()=>campHD()&&HDI.ok===1&&CAMP.village',timeout=15000)
    p.wait_for_timeout(1000)
    assert p.evaluate('()=>!drawErr&&Village.items.length>30&&Village.models.size===3')
    p.evaluate('()=>{ov.hidden=false;cfgUI()}')
    assert p.locator('[data-camplens] button').count()==1
    p.evaluate('()=>{ov.querySelector("[data-camplens] button").click();ov.hidden=true}')
    assert p.evaluate('()=>Village.zoom===1.3')
    p.evaluate('()=>{Village.enabled=false}')
    place(0,70)
    assert p.evaluate('()=>Village.pitch===1&&!CAMP.village')
    still('camp-before')
    p.evaluate('()=>{Village.enabled=true}')
    place(0,70)
    still('camp-plaza')
    place(-197,-175,1.6)
    still('camp-market')
    place(-254,-313,1.3)
    assert p.evaluate('()=>Village.items.find(o=>o.x===-254).alpha<.4')
    place(-254,-158)
    p.keyboard.down('ArrowRight')
    p.wait_for_function('()=>me.x>CX-226',timeout=4500)
    p.keyboard.up('ArrowRight')
    for w,h,z in [(1160,750,1),(390,844,1.3),(844,390,1.6)]:
        p.set_viewport_size(dict(width=w,height=h))
        p.evaluate('()=>fitStage()')
        p.wait_for_timeout(450)
        place(-157,-93,z)
        assert p.evaluate("""()=>{let pos;const old=wbsTap;
            try{
             wbsTap=(x,y)=>{pos=[x,y];return true};
             const x=me.x+68,y=me.y-79;
             const a=(x-cam.x)*ZM.z/W,b=(y-cam.y)*ZM.z*Village.pitch/H;
             const q=HD2.pvA?hd2Fwd(a,b):[a,b];
             tapTarget({x:q[0]*W,y:q[1]*H});
             return pos&&Math.hypot(pos[0]-x,pos[1]-y)<.1&&!drawErr
            }finally{wbsTap=old}
        }""")
        if w==390:
            place(-221,-166,z)
            still('camp-mobile')
        print(w,h,z,'OK',flush=True)
    if PREVIEW and os.getenv('VILLAGE_VIDEO'):
        p.set_viewport_size(dict(width=1160,height=750))
        p.evaluate('()=>fitStage()')
        p.wait_for_timeout(500)
        place(-332,-166,1.6)
        p.evaluate("""()=>{window.PRO_ON=1;window.vNow=performance.now();performance.now=()=>vNow;
          window.vFrame=i=>{vNow+=50;U63.k=i<7||i>=103?{}:i<41?{ArrowRight:1,ArrowDown:1}:{ArrowRight:1};
          step(.05);banner=null;draw();return cv.toDataURL('image/jpeg',.94).split(',')[1]}}""")
        for i in range(115):
            (Path(PREVIEW)/f'walk{i:03}.jpg').write_bytes(base64.b64decode(p.evaluate('i=>vFrame(i)',i)))
        p.evaluate('()=>{u63Clear();delete performance.now;window.PRO_ON=0}')
    assert p.evaluate('''()=>{
      enterMap(2,{x:CX,y:CY});
      return curMap===2&&Village.pitch===1&&ZM.z===1&&!HD2.pvA
    }''')
    p.wait_for_function('()=>!WARP.on && !drawErr && Village.pitch===1 && Math.abs(ZM.z-camZoomT())<.01',timeout=12000)
    print('Walk, depth, zoom, tap and map exit OK')

if __name__=='__main__':
    local_test(exercise)
