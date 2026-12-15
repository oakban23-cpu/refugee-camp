"""Journal regression checks using the game slot in the isolated HUD harness."""
from pathlib import Path
from field_hud import local_test, PREVIEW, ROOT, TOUCH

CHECK = """()=>{
 const check=(ok,msg)=>{if(!ok)throw Error(msg)};
 const book=journalBook(0),files=new Set();
 check(book.parts.length===10&&book.chapters.length===54&&STY.length===281,'story totals');
 const before=JSON.stringify([me.sty,me.gold,me.inv,me.mts,me.pets]);
 for(let i=0;i<=STY.length;i++){
  const b=journalBook(i),p=b.parts[b.current-1],st=STY[i];
  check(b.parts.reduce((s,x)=>s+x.done,0)===i,'completed '+i);
  if(!st){check(!b.here&&p.done===p.total,'ending');break}
  check(st.c===b.here.id&&b.here.steps[b.here.done]===st,'chapter '+i);
  check(b.here.steps.length-b.here.done===STY.slice(i).filter(s=>s.c===st.c).length,'left '+i);
  if(AQINST[st.g]||['tw','boss','wb'].includes(st.g))check(journalBoss(st)&&journalBoss(st)!=='-','boss '+i);
  const rewards=journalRewards(b.here);
  check(!/undefined|NaN/.test(rewards),'reward '+i);
  for(const key of ['g','s1','s2','s3','twc']){
   const n=STY.slice(i).reduce((v,q)=>q.c===st.c?v+(q.rw?.[key]||0):v,0);
   if(n)check(rewards.includes(STRW[key]+' <strong>'+n.toLocaleString('en-US')+'</strong>'),'reward count '+i)
  }
  if([223,250,279].includes(i))check(rewards.includes('พาหนะ'),'mount '+i);
  if([250,279].includes(i))check(rewards.includes('สัตว์เลี้ยง'),'pet '+i);
  if(journalBoss(st))files.add(/src="([^"]+)"/.exec(journalImage(journalBoss(st),p.id,st))[1])
 }
 for(const p of book.parts){
  const html=journalPage(book,p.id);
  check(!/undefined|NaN/.test(html),'broken part '+p.id);
  for(const m of html.matchAll(/src="([^"]+)"/g))files.add(m[1]);
  files.add(rgSrc(p.id))
 }
 check(JSON.stringify([me.sty,me.gold,me.inv,me.mts,me.pets])===before,'preview modified player');
 return [...files]
}"""

def exercise(page):
    def click(selector):
        loc=page.locator(selector).first
        if TOUCH:
            loc.tap(timeout=4000)
        else:
            loc.click(timeout=4000)

    def shot(name):
        if PREVIEW:
            page.wait_for_timeout(420)
            page.screenshot(path=str(Path(PREVIEW)/('journal-'+name+'.jpg')),quality=96)

    files=page.evaluate(CHECK)
    missing=[f for f in files if not (ROOT/'public'/f).is_file()]
    assert not missing,missing
    print('Verified 281 quests, 54 chapters, 10 parts and',len(files),'assets',flush=True)
    click('#stq .sqb')
    page.wait_for_selector('.jr-go',timeout=4000)
    assert page.locator('.jr-count strong').inner_text()=='74%'
    assert 'ผู้เฝ้าระฆังร่วง' in page.locator('.jr-boss').inner_text()
    assert '250,000' in page.locator('.jr-gifts').inner_text()
    shot('mobile')
    click('.jr-route [data-jpart="10"]')
    assert not page.locator('.jr-go,[data-st]').count()
    assert page.evaluate('()=>me.sty.s===145 && !AQ')
    click('.jr-summary button')
    assert page.locator('.jr-go').is_visible()
    click('[data-jtab="2"]')
    assert page.locator('#cggal').is_visible()
    click('[data-cgv]')
    page.wait_for_function("()=>document.querySelector('#cgview img')?.naturalWidth>0",timeout=6000)
    click("#cgview .x")
    click('[data-jtab="1"]')
    assert page.locator('[data-csr]').first.is_visible()
    shot('scenes')
    click('[data-jtab="0"]')
    click('[data-st="r29"]')
    assert page.evaluate('()=>ov.hidden&&SD.on')
    page.evaluate('()=>{stClose();storyUI()}')
    click('.jr-go')
    assert page.evaluate("()=>ov.hidden&&AQ?.src==='st'")
    page.evaluate("()=>storyUI()")
    assert 'หยุด' in page.locator('.jr-go').inner_text()
    click('.jr-go')
    assert page.evaluate('()=>ov.hidden&&!AQ')
    page.evaluate("()=>{me.sty.s=145;storyUI();ov.scrollTop=ov.scrollHeight}")
    shot('chapters')
    for w,h in [(320,568),(360,740),(390,844),(568,320),(844,390),(1280,800)]:
        page.set_viewport_size({'width':w,'height':h})
        page.evaluate('()=>{fitStage();storyUI()}')
        page.wait_for_timeout(350)
        issues=page.evaluate("""()=>{const a=[];
         for(let p=1;p<=10;p++){
          const btn=ov.querySelector('.jr-route [data-jpart="'+p+'"]');btn.click();
          if(ov.scrollWidth>ov.clientWidth+1 || ov.querySelector('.journal').scrollWidth>ov.querySelector('.journal').clientWidth+1)a.push(p)
         }
         ov.querySelector('.jr-route [data-jpart="6"]').click();
         const tabs=ov.querySelector('.jr-tabs');
         if(tabs.clientWidth<ov.querySelector('.journal').clientWidth*.7 || tabs.firstChild.offsetWidth<tabs.clientWidth*.28)a.push("tabs");
         return a}""")
        assert not issues,(w,issues)
        if w==1280:shot('desktop')
        print('layout',w,h,flush=True)
    page.evaluate("()=>{me.sty={s:0,n:0,a:0,e:0};storyUI()}")
    assert '0%' in page.locator('.jr-count').inner_text()
    page.evaluate("()=>{me.sty.s=STY.length;storyUI()}")
    assert not page.locator('.jr-go').count()
    assert '100%' in page.locator('.jr-count').inner_text()
    click('[data-jtab="1"]')
    click('[data-csr="p1o"]')
    assert page.evaluate('()=>ov.hidden&&(SD.on||CZ.on||CZ.rp)')
    print('Read, archive, story auto start/stop, ending and replay OK')

if __name__=='__main__':
    local_test(exercise)
