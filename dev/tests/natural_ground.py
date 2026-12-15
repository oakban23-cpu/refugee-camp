"""Offline checks for cached landscape decoration and flat camp interaction geometry."""
from field_hud import local_test

def exercise(page):
    page.wait_for_function('()=>cpOk()&&campHD()',timeout=15000)
    print(page.evaluate("""()=>{
      const check=(b,m)=>{if(!b)throw Error(m)};
      const state=()=>JSON.stringify([me.x,me.y,CAMP.cols,MAPS[1].gates,MAPS[1].npc,MAPS[1].npc4]);
      const before=state();
      campBuild();const a=CAMP.cache;
      check(a&&before===state(),'camp geometry');
      const c=document.createElement('canvas');c.width=768;c.height=384;
      const x=c.getContext('2d',{willReadFrequently:true});
      let count=0;
      for(const C of Object.values(MXC)){
        if(!C)continue;
        for(const low of [true,false])fieldEdges(x,0,0,384,C,low);
        check(x.getTransform().isIdentity&&x.globalAlpha===1,'context leaked '+C.k);
        count++
      }
      for(const k of ['grass','snow','sand','bone','w13']){
        const render=(split)=>{
          x.clearRect(0,0,768,384);
          const n=split?384:768;
          for(let x0=0;x0<768;x0+=n){
            x.save();x.beginPath();x.rect(x0,0,n,384);x.clip();
            fieldEdges(x,x0,0,n,{k},false);x.restore()
          }
          return x.getImageData(378,0,12,384).data
        };
        const left=render(true),right=render(false);
        check(left.some(v=>v>0),'empty '+k);
        let diff=0;for(let i=3;i<left.length;i+=4)diff+=Math.abs(left[i]-right[i]);
        check(diff<left.length/4,'seam '+k+' '+diff)
      }
      check(before===state()&&!HD2.pv,'movement or camera changed');
      return {themes:count,flat:true,geometry:true}
    }"""))

if __name__=='__main__':
    local_test(exercise)
