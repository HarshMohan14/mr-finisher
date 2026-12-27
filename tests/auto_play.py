import sys,json
from playwright.sync_api import sync_playwright
W,H=(int(x) for x in sys.argv[1].split('x')); chase=int(sys.argv[2]); tag=sys.argv[3]; plan=json.loads(sys.argv[4])
JS='''([to,step])=>{const m=window.__mf;const R=m.gl.render.bind(m.gl);m.gl.render=()=>{};while(window.__now<to){window.__now=Math.min(to,window.__now+step);m.advance(window.__now/1000)}delete m.gl.render;m.gl.render=R;m.advance((window.__now+=1)/1000);const g=m.g,F=g.flight;return{ph:g.phase,rel:g.tRel,ideal:g.ideal,need:g.need,log:g.log.join(' '),calls:m.gl.info.render.calls,fl:F&&{k:F.kind,at:+F.at.toFixed(2),az:+F.az.toFixed(0),runs:F.runs}}}'''
with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']); c=b.new_context(viewport={'width':W,'height':H},has_touch=W<600,is_mobile=W<600); pg=c.new_page(); er=[]
    pg.on('console',lambda m:er.append(m.text[:500]) if m.type in('error','warning') and 'GPU stall' not in m.text else None); pg.on('pageerror',lambda e:er.append('PE '+str(e)[:500]))
    pg.goto('http://localhost:4175/?still'); pg.wait_for_function('window.__mf',timeout=60000); pg.evaluate('window.__now=1000')
    shot=lambda n: pg.screenshot(path=f'previews/{tag}_{n}.png',timeout=120000)
    to=lambda ms,step=16: pg.evaluate(JS,[ms,step]); now=lambda: pg.evaluate('window.__now')
    to(1400,50); shot('title')
    if chase>=0: pg.evaluate(f"()=>{{const s=window.__mf.g.save;s.chase={chase};s.games={3 if chase else 0};s.shots=['run','slam','pull','scoop','whirl'].slice(0,{2+(chase>0)+(chase>2)+(chase>4)})}}")
    if chase<0: pg.click('#nets')
    elif chase==0: pg.click('#start'); pg.click('#bat')
    else: pg.click('#start'); pg.click('#start') if pg.query_selector('#start') else None; pg.click(f'#chase-{chase}'); pg.click('#bat')
    to(now()+100,50)
    for i,x in enumerate(plan):
        pg.evaluate('''(x)=>{const g=window.__mf.g;if(x.m)g.c.assist=45;if(x.t){g.type=x.t;g.line=.05}g.setShot(x.s);if(x.m){g.mover={kind:x.m,t0:g.gt-(x.mt||0),az:x.maz||-18,ph:.5}}}''',x)
        st=to(now()+20,20); to(st['rel']-600); pg.evaluate("f=>window.__mf.g.setFace(f)",x.get('f',0)); to(st['rel']-250); shot(f'{i}read'); idl=st['ideal']
        if x['s']=='whirl': to(idl-300); pg.evaluate("()=>window.__mf.g.down(window.__now)")
        if x.get('aim')=='m':
            f=pg.evaluate('''()=>{const g=window.__mf.g,G=g.constructor;return 0}''')
        to(idl+x.get('e',0),8)
        if x.get('e') is not None or True: pg.evaluate("()=>{const g=window.__mf.g;g.shot==='whirl'?g.up(window.__now):g.down(window.__now)}")
        t=idl+x.get('e',0); r=to(t+80,8); shot(f'{i}hit'); r=to(t+430); shot(f'{i}slow'); k=0
        while r['ph']=='flight' and pg.evaluate("()=>{const g=window.__mf.g;return g.flight&&g.ft<g.flight.at+.28}") and k<200: r=to(now()+40,20); k+=1
        shot(f'{i}res'); fl=r['fl']; k=0
        while r['ph'] in('flight','after','bowl','stop') and k<120: r=to(now()+120,40); k+=1
        print(i,x['s'],x.get('t'),x.get('f'),fl,r['ph'],r['need'],r['log'],r['calls'])
        if r['ph'] in('won','lost'): to(now()+1500,40); shot('end'); break
    print('errors',list(dict.fromkeys(er))[:5])
