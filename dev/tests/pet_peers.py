"""Verify that changing the active pet's level updates a second local player."""
import asyncio
import os
import tempfile
from pathlib import Path

from playwright.async_api import async_playwright
import h


async def main():
    with tempfile.TemporaryDirectory() as tmp:
        h.DD = str(Path(tmp) / 'data')
        h.SRV = str(Path(__file__).resolve().parents[2])
        server = h.start_server()
        try:
            async with async_playwright() as pw:
                browser = await pw.chromium.launch(executable_path=os.getenv('CHROME_BIN'))
                owner, peer = await asyncio.gather(
                    h.new_client(browser, 'LittleSun'), h.new_client(browser, 'LittleMoon'))
                await owner.ev("()=>{me.pets=[6,13,14,15];me.pet=6;me.ptx={6:0};PT=null}")
                for xp, level, stage in [(0,1,1),(810,10,2),(3610,20,3)]:
                    state = await owner.ev("""xp=>{
                      me.ptx[6]=xp;petUI();
                      return [tentData().p[0],snap().ptx[6],ov.querySelector('[data-evolution]').dataset.evolution]
                    }""", xp)
                    assert state == [[6,level],xp,str(stage)], state
                    await peer.pg.wait_for_function(
                        "s=>Object.values(others).some(o=>o.pt===6&&o.pe===s)",
                        arg=stage, timeout=10000)
                for client in [owner, peer]:
                    assert not await client.ev("()=>window.__err.length"), client.errs
                await browser.close()
                print('Pet menu, save, tent and peer checks passed')
        finally:
            server.terminate()
            server.wait()


if __name__ == '__main__':
    asyncio.run(main())
