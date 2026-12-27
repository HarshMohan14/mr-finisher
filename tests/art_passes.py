"""Record the twelve cumulative passes with the offline game and Playwright."""
from pathlib import Path
import sys
from playwright.sync_api import sync_playwright

game=Path(sys.argv[1] if len(sys.argv)>1 else 'Mr-Finisher-Refined.html').resolve()
shots=Path('previews/refined')
shots.mkdir(exist_ok=True,parents=True)
names=['grain','relief','roughness','occlusion','sun','kit','willow','reflection','haze','motion','bloom','aces']
errors=[]
with sync_playwright() as pw:
    browser=pw.chromium.launch(args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    for n,label in enumerate(names,1):
        page=browser.new_page(viewport={'width':1152,'height':648},offline=True)
        page.set_default_timeout(120000)
        page.on('pageerror',lambda e:errors.append(str(e)))
        page.on('console',lambda m:errors.append(m.text[:480]) if m.type=='error' else None)
        page.goto(f'{game.as_uri()}?still&pass={n}')
        page.wait_for_function('window.__mf')
        # Simulate at fixed intervals. Render the intended frame, plus the
        # preceding one for camera and object velocity during flight.
        page.evaluate("""()=>{
            window.__now=1000;
            window.tick=(t,draw=false)=>{
              const m=window.__mf;
              window.__now=t;
              window.__skipDraw=!draw;
              const old=m.gl.render;
              if(!draw)m.gl.render=()=>{};
              try{m.advance(t/1000)}finally{m.gl.render=old}
            };
            tick(1000);
            window.jump=t=>{while(__now+45<t)tick(__now+45);tick(t,true)};
        }""")
        if n==6:
            page.evaluate('jump(1350)')
        else:
            page.click('#start')
            page.click('#bat')
            if n==9:
                page.evaluate('()=>__mf.g.start(-1)')
            if n==11:
                # Isolate the floodlight response with the same first delivery.
                # This change is local to this isolated test page.
                page.evaluate("()=>{__mf.g.c.time='night'}")
            page.evaluate('jump(__mf.g.tRel-120)')
            if n in (7,10,11,12):
                page.evaluate("""()=>{
                    const g=__mf.g;
                    tick(g.tRel);tick(g.ideal);g.down(__now);jump(g.ideal+60)
                }""")
                if n!=7:page.evaluate('jump(__mf.g.ideal+474);jump(__mf.g.ideal+490)')
        page.wait_for_timeout(90)
        page.screenshot(path=str(shots/f'{n:02d}-{label}.png'))
        results=page.evaluate("""()=>{
            const g=__mf.g;g.start(-1);const out=[];
            for(let i=0;i<3;i++){
              tick(g.tRel);tick(g.ideal);g.down(__now);tick(__now+59);
              if(g.phase!=='bowl')throw Error(g.phase);
              tick(__now+1);
              if(g.phase!=='stop')throw Error(g.phase);
              out.push(g.grade);
              for(let j=0;j<180&&g.phase!=='ready';j++)tick(__now+64);
            }return out
        }""")
        assert results==['perfect']*3 and not errors,(n,results,errors)
        print(n,label,results,flush=True)
        page.close()
    browser.close()
