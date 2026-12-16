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
            p.screenshot(path=str(Path(PREVIEW)/('district-'+name+'.jpg')),quality=94)
    def click(action,idx=None):
        loc=p.locator('#hq [data-action="'+action+'"]'+('' if idx is None else f'[data-id="{idx}"]')+':enabled').first
        loc.click()
        p.wait_for_function('()=>!HeroCamp.busy')
    def tab(i):
        p.wait_for_timeout(240)
        p.locator('#hq nav button').nth(i).click()
    assert p.evaluate("""async()=>{
      const r=await accApi('register',{a:'districtuser',pin:'424242'});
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
    click('gAuto')
    click('formation')
    tab(6)
    shot('camp')
    click('site',8)
    click('ask',8)
    click('build',8)
    assert p.evaluate('me.hq.camp.levels[8]===1'),p.inner_text('#hq')
    click('site',6)
    click('ask',6)
    click('build',6)
    assert p.evaluate('HeroCamp.construction.id===6 && HeroCamp.construction.level===1')
    print('Built farm and wall')
    tab(7)
    click('ask',0)
    click('weekly',1)
    p.wait_for_selector('#gdArena')
    p.wait_for_timeout(720)
    shot('fight')
    click('gEnd')
    click('gBack')
    p.wait_for_selector('.vRank.own')
    print(p.inner_text('#hq')[:300])
    shot('boss')
    assert p.evaluate('me.hq.contest.tries===1 && me.hq.contest.best>0')
    # A second account sees only public fields. Its submitted score cannot set its rank.
    assert p.evaluate("""async()=>{
      const a=await accApi('register',{a:'secondcamp',pin:'333456'});
      if(!a.ok)return false;
      const r=await accApi('campRanks',{a:a.a,t:a.t,score:99999999});
      return r.top.length===1&&!r.mine&&!r.top[0].mine&&r.top[0].score===me.hq.contest.best&&Object.keys(r.top[0]).sort().join()==='mine,name,rank,score'
    }""")
    before=p.evaluate('me.hq.dust')
    click('review')
    click('gBack')
    assert p.evaluate('me.hq.dust')==before
    p.click('#ovx')
    clock.write_text('7200500')
    p.tap('#mn')
    p.tap('#hqOpen')
    p.wait_for_function("()=>HeroCamp.offset>7200000")
    tab(6)
    click('harvest')
    assert p.evaluate("""async()=>{
      const r=await accApi('load',ACC),c=r.data.chars[me.slot];
      return c.hq.camp.wood===16 && c.hq.camp.stone===8&&c.hq.camp.reserve===0&&c.hq.contest.tries===1&&c.gold===me.gold
    }""")
    print('Account persistence and passive rewards OK')
    for w,h in [(320,568),(390,844),(844,390),(1180,800)]:
        p.set_viewport_size({'width':w,'height':h})
        for n in (6,7):
            tab(n)
            assert p.evaluate('ov.scrollWidth<=ov.clientWidth+1'),(w,n,p.evaluate('[ov.scrollWidth,ov.clientWidth]'))
    p.evaluate("""()=>{ACC=null;me.hq.camp.levels.fill(5);HeroCamp.site=0;hqView()}""")
    tab(6)
    shot('max')
    p.set_viewport_size({'width':390,'height':844})
    p.wait_for_timeout(600)
    tab(6)
    shot('mobile')
    print('District and weekly boss layout OK')
if __name__=='__main__':
    with tempfile.TemporaryDirectory() as d:
        clock=Path(d)/'offset'
        clock.write_text('0')
        script=Path(d)/'clock.cjs'
        script.write_text("const now=Date.now,fs=require('fs');if(process.argv[1]?.endsWith('server.js'))Date.now=()=>now()+Number(fs.readFileSync("+repr(str(clock))+",'utf8'))")
        os.environ['NODE_OPTIONS']='--require='+str(script)
        local_test(exercise)
