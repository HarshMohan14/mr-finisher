import sys
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    for n in sys.argv[1:]:
        nm,_,s=n.partition(':'); w,h=(int(x) for x in (s or '1600x1000').split('x')); pg=b.new_page(viewport={'width':w,'height':h}); er=[]
        pg.on('console',lambda m:er.append(m.text[:900]) if m.type in('error','warning') and 'GPU stall' not in m.text else None); pg.on('pageerror',lambda e:er.append('PE '+str(e)[:600]))
        pg.goto(f'http://localhost:5173/design.html?shot={nm}')
        try: pg.wait_for_function('window.__done',timeout=100000)
        except Exception as e: er.append(str(e)[:100])
        pg.screenshot(path=f'previews/new_{nm}.png',timeout=100000); print(nm,list(dict.fromkeys(er))[:3]); pg.close()
