"""Exercise server limits with the real client generators, including late-game sets."""
import subprocess,json
from field_hud import local_test,ROOT

def exercise(page):
    gear=page.evaluate("""()=>{
      const items=[];
      for(const cls of Object.keys(CL))for(const sl of SLOTS){
        for(let L=1;L<=ILMAX;L++)for(let r=0;r<=6;r++)items.push(genItem(L,sl,r,r,cls));
        for(let i=1;i<=6;i++)items.push(makeSetItem(i,sl),makeCosmicSet(i,sl))
      }
      return items
    }""")
    subprocess.run(['node','-e',"""
      const check=require('./save-validation'),items=JSON.parse(require('node:fs').readFileSync(0,'utf8'));
      for(const it of items)if(check({mage:{bag:[it]}},null,{},Date.now()))throw Error(JSON.stringify(it))
    """],input=json.dumps(gear),text=True,cwd=ROOT,check=True)
    print(len(gear),'generated items passed')
local_test(exercise)
