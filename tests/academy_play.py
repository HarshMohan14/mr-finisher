"""Deterministic browser smoke test. Start vite preview on port 4175 first."""
import os,sys
from pathlib import Path
from playwright.sync_api import sync_playwright
tag=sys.argv[1] if len(sys.argv)>1 else "game"
folder=Path('previews')
folder.mkdir(exist_ok=True)
errs=[]
with sync_playwright() as pw:
    b=pw.chromium.launch(args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    p=b.new_page(viewport={'width':1200,'height':700})
    p.on('pageerror',lambda e:errs.append(str(e)))
    p.on('console',lambda m:errs.append(m.text[:480]) if m.type=='error' else None)
    p.on('pageerror',lambda e:print(str(e)[:240],flush=True))
    if os.environ.get('OFFLINE'):
        p.context.set_offline(True)
        p.goto(Path(os.environ['OFFLINE']).resolve().as_uri()+'?still',timeout=90000)
    else:
        p.goto('http://localhost:4175/?still')
    p.wait_for_function('window.__mf',timeout=90000)
    p.evaluate("""()=>{window.__now=1000;const m=window.__mf;window.step=(to,show=false)=>{
        window.__skipDraw=true;const R=m.gl.render;m.gl.render=()=>{};
        while(__now+16<to){__now+=16;m.advance(__now/1000)}
        __now=to;window.__skipDraw=!show;if(show)m.gl.render=R;m.advance(to/1000);m.gl.render=R;
        return [m.g.phase,m.g.log.slice(),m.g.need]};}""")
    def step(t,frame=''):
        q=p.evaluate('([t,s])=>step(t,s)',[t,bool(frame)])
        if frame:
            p.wait_for_timeout(90)
            p.screenshot(path=str(folder/f'{tag}_{frame}.png'))
        return q
    step(1400,'title')
    p.click('#start');p.click('#bat')
    for i,shot in enumerate(['slam','run','slam']):
        rel,ideal=p.evaluate("""s=>{const g=__mf.g;g.setShot(s);return [g.tRel,g.ideal]}""",shot)
        step(rel-320,'ready' if i==0 else '')
        step(rel+110,'ball' if i==0 else '')
        step(ideal);p.evaluate('()=>__mf.g.down(__now)')
        assert step(ideal+59)[0]=='bowl'
        assert step(ideal+60,'hit' if not i else '')[0]=='stop'
        step(ideal+455,'finish' if not i else '')
        result=p.evaluate("""()=>{let j=0;while(['flight','stop','after'].includes(__mf.g.phase)&&j++<160)step(__now+64);return [__mf.g.log,__mf.g.phase]}""")
        print(i,shot,result,flush=True)
        assert len(result[0])==i+1
    # Four different releases, four ball paths, all five playable shot inputs.
    p.evaluate("()=>__mf.g.start(-1)")
    for i,(name,card) in enumerate([("fast","pull"),("swing","slam"),("seam","whirl"),("spin","scoop")]):
        who,rel,ideal,travel=p.evaluate("""s=>{const g=__mf.g;g.setShot(s);
            return [g.bowler,g.tRel,g.ideal,g.travel]}""",card)
        assert who==name
        step(rel-1)
        assert p.evaluate("()=>__mf.scene.getObjectByName('Ball in hand').visible")
        step(rel,name if os.getenv('SHOW_NETS') else '')
        err=p.evaluate("""()=>{const {scene,g}=__mf;
          const a=scene.getObjectByName('Ball in hand'),b=scene.getObjectByName('Live ball');
          if (a.visible || !b.visible || !scene.getObjectByName('Bowler '+g.bowler).visible) return -1;
          return a.position.distanceTo(b.position)}""")
        assert 0<=err<1.e-6,(name,err)
        step(ideal-140)
        if card=='whirl':p.evaluate("()=>__mf.g.down(__now)")
        step(ideal)
        p.evaluate("()=>__mf.g." + ("up" if card=="whirl" else "down") + "(__now)")
        assert step(ideal+59)[0]=='bowl'
        assert step(ideal+60)[0]=='stop'
        contact=p.evaluate("""()=>{const {scene,g}=__mf;
          const bat=scene.getObjectByName('Willow'),ball=scene.getObjectByName('Live ball');
          const v=bat.worldToLocal(ball.position.clone());
          return [Math.hypot(v.x,v.z),-v.y,g.travel,g.grade]}""")
        print(name,card,'release error',err,'contact',contact,flush=True)
        assert contact[0] < .076 and .235 < contact[1] < .83
        assert contact[2]==travel and contact[3]=="perfect"
        assert p.evaluate("""()=>{let j=0;while(['flight','stop','after'].includes(__mf.g.phase)&&j++<160)step(__now+64);return __mf.g.phase}""")=="ready"
    b.close()
    assert not errs,errs[:3]
    print("PASS | contact at 60 ms | no browser errors")
