"""Play both guest and signed-in commander flows on an isolated game server."""
from field_hud import local_test, PREVIEW
from pathlib import Path

def exercise(p):
    p.set_default_timeout(6000)
    p.on("pageerror",lambda e:print(str(e)[:250]))
    def tap(op):
        p.locator('[data-action="'+op+'"]:enabled').first.click()
        p.wait_for_function("()=>!HeroCamp.busy")
    def tab(n):
        p.click(f'#hq nav button:nth-child({n+1})')
    def shot(name):
        if PREVIEW:
            p.screenshot(path=str(Path(PREVIEW)/('commander-'+name+'.jpg')),quality=94)
    p.tap('#mn')
    p.tap('#hqOpen')
    p.wait_for_timeout(400)
    tab(2)
    tab(1)
    assert p.evaluate("Commander.heroes.every((h,i)=>hqPortrait(i).length>1000)")
    gold=p.evaluate('me.gold')
    tap('ask')
    tap('hire')
    assert p.evaluate('me.gold===saves.chars[me.slot].gold && me.hq.team.length===1')
    assert p.evaluate('me.gold')==gold
    assert p.evaluate('cleanSaves(lsRead()).chars[me.slot].hq.team.length')==1
    print('Guest save verified')
    # Simulate a separate fresh character on a test account.
    assert p.evaluate("""async()=>{
      const r=await accApi('register',{a:'testcamp',pin:'111222'});
      if(!r.ok)return false;
      ACC={a:r.a,t:r.t};accRev=0;accLast=Date.now();me.hq=Commander.clean();hqView();
      return !!srvAcc()
    }""")
    shot('tavern')
    for n in range(1,6):
        tap('ask')
        tap('hire')
        assert p.evaluate('me.hq.team.length')==n,p.inner_text('#hq')
    assert p.evaluate('me.gold')<gold
    tab(2)
    shot('team')
    tap('toggle')
    assert p.evaluate('me.hq.team.length===4')
    tap('toggle')
    assert p.evaluate('me.hq.team.length===5')
    tab(0)
    shot('camp')
    for w,h in [(320,568),(390,844),(844,390),(1100,730)]:
        p.set_viewport_size({'width':w,'height':h})
        for n in [1,2,0]:
            tab(n)
            assert p.evaluate('ov.scrollWidth<=ov.clientWidth+1'),(w,n,p.evaluate('[ov.scrollWidth,ov.clientWidth]'))
        if w==1100:
            shot('desktop')
    tap('train')
    assert p.evaluate('me.hq.until>hqNow()')
    assert p.evaluate("""async()=>{
      const r=await accApi('load',ACC),c=r.data.chars[me.slot];
      return c.gold===me.gold&&JSON.stringify(c.hq)===JSON.stringify(me.hq)
    }""")
    p.wait_for_timeout(400)
    assert p.evaluate("""async()=>{
      const r=await accApi('save',{...ACC,r:accRev,data:saves,order:{slot:me.slot,seq:me.hq.seq,op:'claim'}});
      return r.err==='locked'
    }""")
    p.wait_for_timeout(1600)
    assert p.evaluate("""async()=>{
      const data=structuredClone(saves);data.chars[me.slot].hq={team:[29],xp:{29:9900}};
      const r=await accApi('save',{...ACC,r:accRev,data});
      const check=await accApi('load',ACC);
      return r.ok&&JSON.stringify(check.data.chars[me.slot].hq)===JSON.stringify(me.hq)
    }""")
    p.tap('#ovx')
    assert p.evaluate("ov.hidden")
    print('Account hire, gold, line-up, training, cloud reload, tamper resistance and viewports OK')

if __name__=='__main__':
    local_test(exercise)
