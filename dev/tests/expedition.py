"""Isolated account and accelerated clock, never connected to live saves."""
import os
import tempfile
from pathlib import Path
from field_hud import local_test, PREVIEW

def exercise(p):
    p.set_default_timeout(9000)
    p.on('pageerror',lambda e:print(str(e)[:200]))
    def shot(name):
        if PREVIEW:
            p.screenshot(path=str(Path(PREVIEW)/('expedition-'+name+'.jpg')),quality=94)
    def click(action,idx=None):
        loc=p.locator('#hq [data-action="'+action+'"]'+('' if idx is None else f'[data-id="{idx}"]')+':enabled').first
        loc.click()
        p.wait_for_function('()=>!HeroCamp.busy')
    def tab(i):
        p.locator('#hq nav button').nth(i).click()
    assert p.evaluate("""async()=>{
      const r=await accApi('register',{a:'triptest',pin:'424242'});
      if(!r.ok)return false;
      ACC={a:r.a,t:r.t};accRev=0;accLast=Date.now();AUTO.on=false;
      return srvAcc()
    }""")
    p.tap('#mn')
    p.tap('#hqOpen')
    tab(1)
    for _ in range(3):
        click('ask')
        click('hire')
    tab(3)
    shot('routes')
    click('ask',0)
    click('depart',0)
    assert p.evaluate('me.hq.trip===0 && me.hq.until>hqNow()'),p.inner_text('#hq')
    shot('travelling')
    p.click('#ovx')
    p.wait_for_timeout(500)
    assert p.evaluate("""async()=>{
      const r=await accApi('save',{...ACC,r:accRev,data:saves,order:{op:'collect',seq:me.hq.seq,slot:me.slot}});
      return r.err==='locked'
    }""")
    clock.write_text('960000')
    # Rehydrate via the normal account response after an offline interval.
    assert p.evaluate("""async()=>{
      const r=await accApi('load',ACC);
      const c=cleanSaves(r.data).chars[me.slot];
      if(c.hq.trip!==0)return false;
      me.hq=c.hq;
      return true
    }""")
    p.tap('#mn')
    p.tap('#hqOpen')
    p.wait_for_selector('#hq [data-action=collect]')
    x=p.evaluate('()=>[me.gold,me.xp,me.inv.hp]')
    click('collect')
    print(p.inner_text('#hq')[:220])
    assert p.evaluate('me.hq.trip===null&&me.hq.last.win&&me.hq.stock.includes(1)')
    assert p.evaluate('()=>[me.gold,me.xp,me.inv.hp]')==[x[0]+80,x[1]+20,x[2]+2]
    shot('result')
    assert p.evaluate("""async()=>{
      const r=await accApi('load',ACC),c=r.data.chars[me.slot];
      return c.gold===me.gold&&c.xp===me.xp&&c.inv.hp===me.inv.hp&&c.hq.trip===null
    }""")
    tab(4)
    click('star')
    click('wear')
    assert p.evaluate('me.hq.stars[HeroCamp.hero]===2 && me.hq.kit[HeroCamp.hero].includes(me.hq.last.drop)')
    shot('armory')
    click('remove')
    assert p.evaluate('me.hq.stock[me.hq.last.drop]===1')
    for w,h in [(320,568),(844,390),(1180,800)]:
        p.set_viewport_size({'width':w,'height':h})
        for i in [3,4,0]:
            tab(i)
            assert p.evaluate('ov.scrollWidth<=ov.clientWidth+1'),(w,i,p.evaluate('[ov.scrollWidth,ov.clientWidth]'))
            if w==1180 and i==3:
                shot('desktop')
    # Render all terrain variants, then run a full guest claim without a server request.
    assert p.evaluate("""()=>{
      const cv=document.createElement('canvas');cv.width=800;cv.height=352;
      const saved=me.hq;document.body.appendChild(cv);
      for(let trip=0;trip<6;trip++){
        const old=g;
        me.hq={...saved,trip};hqTrail(cv,me.hq);
        if(g!==old||cv.toDataURL().length<2000)return false
      }
      me.hq=saved;cv.remove();
      return Array.from({length:99},(_,i)=>need(i+1)===Commander.playerNeed(i+1)).every(Boolean)
    }""")
    p.evaluate("()=>{ACC=null;HeroCamp.offset=0;me.hq=Commander.clean({xp:{0:0},team:[0]});hqView()}")
    tab(3)
    click('ask',0)
    click('depart',0)
    p.evaluate("()=>{HeroCamp.offset=960000;hqTick()}")
    click('collect')
    assert p.evaluate('()=>{const c=cleanSaves(lsRead()).chars[me.slot];return c.hq.xp[0]===100 && c.hq.last.win && c.hq.trip===null}')
    print('Account departure, offline collection, saved rewards, gear, stars and viewports passed')

if __name__=='__main__':
    with tempfile.TemporaryDirectory() as d:
        clock=Path(d)/'offset'
        clock.write_text('0')
        script=Path(d)/'clock.cjs'
        script.write_text("const now=Date.now,fs=require('fs');if(process.argv[1]?.endsWith('server.js'))Date.now=()=>now()+Number(fs.readFileSync("+repr(str(clock))+",'utf8'))")
        os.environ['NODE_OPTIONS']='--require='+str(script)
        local_test(exercise)
