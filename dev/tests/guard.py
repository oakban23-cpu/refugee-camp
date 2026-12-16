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
            p.screenshot(path=str(Path(PREVIEW)/('guard-'+name+'.jpg')),quality=94)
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
    for _ in range(5):
        click('ask')
        click('hire')
    tab(5)
    first=p.evaluate('me.hq.team[0]')
    click('gPick',first)
    click('gSlot',1)
    assert p.evaluate('HeroCamp.draft[1]')==first
    p.drag_and_drop('[data-action=gSlot][data-id="1"]','[data-action=gSlot][data-id="3"]')
    assert p.evaluate('HeroCamp.draft[3]')==first
    click('gSlot',3)
    click('gRemove')
    assert p.evaluate('HeroCamp.draft.every(i=>i===null)')
    click('gAuto')
    click('formation')
    assert p.evaluate('me.hq.guard.grid.filter(i=>i!==null).length===5')
    shot('line')
    print('Line saved')
    click('gTrial')
    click('gPause')
    click('gJump',0)
    click('gSpeed')
    click('gEnd')
    click('gBack')
    assert p.evaluate('!me.hq.guard.next')
    click('defend',2)
    p.wait_for_selector('#gdArena')
    p.wait_for_timeout(950)
    shot('battle')
    click('gEnd')
    shot('boss')
    click('gBack')
    print(p.inner_text('#hq')[:260])
    assert p.evaluate('me.hq.guard.logs.length===1 && me.hq.guard.pending===1')
    click('spoils')
    assert p.evaluate('!me.hq.guard.pending')
    for w,h in [(320,568),(390,844),(844,390),(1180,800)]:
        p.set_viewport_size({'width':w,'height':h})
        tab(5)
        assert p.evaluate('ov.scrollWidth<=ov.clientWidth+1'),(w,p.evaluate('[ov.scrollWidth,ov.clientWidth]'))
        if w==1180:
            shot('desktop')
    p.click('#ovx')
    clock.write_text('64802000')
    p.set_viewport_size({'width':390,'height':844})
    p.tap('#mn')
    p.tap('#hqOpen')
    p.wait_for_function("()=>HeroCamp.offset>64000000")
    tab(5)
    click('spoils')
    print('Collected offline')
    assert p.evaluate("""async()=>{
      const r=await accApi('load',ACC),c=r.data.chars[me.slot];
      return c.gold===me.gold&&c.hq.dust===me.hq.dust&&c.hq.guard.logs.length===4&&
        c.hq.guard.logs[0].help===0&&c.hq.guard.pending===0
    }""")
    click('gWatch',0)
    click('gEnd')
    click('gBack')
    p.evaluate("ov.scrollTop=ov.scrollHeight")
    shot('history')
    print('Battle, rewards, offline return, replay and layout OK')
if __name__=='__main__':
    with tempfile.TemporaryDirectory() as d:
        clock=Path(d)/'offset'
        clock.write_text('0')
        script=Path(d)/'clock.cjs'
        script.write_text("const now=Date.now,fs=require('fs');if(process.argv[1]?.endsWith('server.js'))Date.now=()=>now()+Number(fs.readFileSync("+repr(str(clock))+",'utf8'))")
        os.environ['NODE_OPTIONS']='--require='+str(script)
        local_test(exercise)
