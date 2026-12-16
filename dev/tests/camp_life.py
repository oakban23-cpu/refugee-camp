"""Exercise camp actors, weather, clock, accessibility and scene lifecycle locally."""
from field_hud import local_test,PREVIEW
from pathlib import Path

def exercise(p):
    p.set_default_timeout(8000)
    p.on('pageerror',lambda e:print(str(e)[:200]))
    assert p.evaluate("""()=>{
      const now=hqNow(),xp=Object.fromEntries(Array.from({length:12},(_,i)=>[i,0]));
      const s=me.hq=Commander.clean({xp,team:[0,1,2,3,4],stars:{0:6,1:4,2:5,3:3,4:2}});
      s.camp.levels.fill(5);
      const check=Commander.clean({...s,until:now+1000,trip:1});
      if(campRoster(check,now,10).some(i=>i<5))return false;
      if(!campRoster(check,now+1000,30).includes(0))return false;
      check.trip=null;
      if(campRoster(check,now,5).join()!=='0,1,2,3,4')return false;
      const a=hqPortrait(0);s.stars[0]=1;const b=hqPortrait(0);s.stars[0]=6;
      if(a===b)return false;
      HeroCamp.hour=12;HeroCamp.sky=0;
      window.savedHQ=JSON.stringify(s);
      return true
    }""")
    p.wait_for_timeout(500)
    if PREVIEW:p.screenshot(path=str(Path(PREVIEW)/'field.png'))
    p.tap('#mn')
    p.tap('#hqOpen')
    p.locator('#hq nav button').nth(6).click()
    p.wait_for_selector('#district')
    def shot(name):
        if PREVIEW:p.locator('#hq .vMap').screenshot(path=str(Path(PREVIEW)/(name+'.png')))
    def sky(n,h):
        p.select_option('#campHour',str(h))
        p.select_option('#campSky',str(n))
        assert p.evaluate('[campDay().w,campDay().h]')==[n,h]
        p.wait_for_timeout(250)
    assert p.evaluate('ov.scrollWidth<=ov.clientWidth+1')
    shot('small')
    p.set_viewport_size({'width':1120,'height':850})
    sky(2,12)
    shot('day')
    before=p.evaluate("$('district').toDataURL().slice(-70000)")
    p.wait_for_timeout(750)
    assert before!=p.evaluate("$('district').toDataURL().slice(-70000)")
    for n,h in [(1,18.5),(3,6),(4,12),(5,22)]:
        sky(n,h)
        shot('sky'+str(n))
    p.emulate_media(reduced_motion='reduce')
    p.wait_for_timeout(1200)
    assert p.evaluate('campMotion.matches && JSON.stringify(me.hq)===savedHQ')
    p.click('#ovx')
    p.wait_for_timeout(500)
    assert p.evaluate('!hqActive()')
    print('Camp actors, six stars, weather, day/night, motion and unchanged save OK')
local_test(exercise)
