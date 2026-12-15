"""Check flat map projection, input, and camera after leaving the camp."""
import base64
from pathlib import Path
from field_hud import local_test, PREVIEW

def exercise(p):
    assert p.evaluate('()=>typeof Village==="undefined" && !HD2.pv')
    p.evaluate('()=>{ov.hidden=false;cfgUI()}')
    assert p.locator('[data-camplens]').count()==0
    p.evaluate('()=>{ov.hidden=true;me.x=CX;me.y=CY+70;window.DNH=11}')
    for w,h in [(1160,750),(390,844),(844,390)]:
        p.set_viewport_size(dict(width=w,height=h))
        p.evaluate('()=>fitStage()')
        p.wait_for_timeout(650)
        assert p.evaluate("""()=>{
          banner=null;draw();
          if(drawErr||HD2.pvA||!CAMP.cache)return false;
          const old=wbsTap;
          try{
            let pos;wbsTap=(x,y)=>{pos=[x,y];return true};
            const x=me.x+68,y=me.y-79;
            tapTarget({x:(x-cam.x)*ZM.z,y:(y-cam.y)*ZM.z});
            return pos&&Math.hypot(pos[0]-x,pos[1]-y)<.1
          }finally{wbsTap=old}
        }""")
        if w==1160 and PREVIEW:
            data=p.evaluate("""()=>{banner=null;draw();return cv.toDataURL('image/jpeg',.96).split(',')[1]}""")
            (Path(PREVIEW)/'camp-flat.jpg').write_bytes(base64.b64decode(data))
        print(w,h,'flat camera and tap OK')
    p.keyboard.down('ArrowRight')
    p.wait_for_function('()=>me.x>CX+18',timeout=6000)
    p.keyboard.up('ArrowRight')
    p.evaluate('()=>enterMap(2,{x:CX,y:CY})')
    p.wait_for_function('()=>curMap===2&&!WARP.on&&!drawErr&&!HD2.pvA',timeout=12000)
    print('Walk and map exit OK')

if __name__=='__main__':
    local_test(exercise)
