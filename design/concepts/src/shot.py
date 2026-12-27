import sys, pathlib, asyncio
from playwright.async_api import async_playwright
root=pathlib.Path(__file__).resolve().parent.parent; out=pathlib.Path(sys.argv[1]); out.mkdir(exist_ok=True)
JS='''()=>{const R=document.querySelector('.r').getBoundingClientRect(),o=[];for(const e of document.querySelectorAll('.r *')){if(e.closest('svg')&&e.tagName!='text')continue;const b=e.getBoundingClientRect();if(!b.width)continue;const t=(e.textContent||'').trim().slice(0,40);if((b.right>R.right+2||b.bottom>R.bottom+2||b.left<R.left-2)&&t)o.push(['OUT',e.tagName,t]);if(e.scrollWidth>e.clientWidth+3&&e.clientWidth&&getComputedStyle(e).display!='inline'&&t)o.push(['WIDE',e.tagName,t])}return o.slice(0,8)}'''
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(channel="chrome"); sem=asyncio.Semaphore(5)
        async def one(f):
            async with sem:
                g=await b.new_page(viewport=dict(width=1440,height=900)); await g.goto(f.as_uri()); await g.evaluate("document.fonts.ready"); await g.wait_for_timeout(300)
                await g.screenshot(path=str(out/(f.name.split(".")[0]+".png"))); r=await g.evaluate(JS); await g.close()
                if r: print(f.name,r)
        want=sys.argv[2:]; await asyncio.gather(*[one(f) for f in sorted((root/"project").glob("*.dc.html")) if not want or f.name.split(".")[0] in want]); await b.close()
asyncio.run(main())
