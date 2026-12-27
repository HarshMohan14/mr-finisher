"""Run with the Vite dev server on port 5173 and Playwright Chromium installed."""
from pathlib import Path
from playwright.sync_api import sync_playwright

with sync_playwright() as pw:
    browser=pw.chromium.launch(args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    for name in ['fast','swing','seam','spin']:
        page=browser.new_page(viewport={'width':192,'height':192})
        page.goto('http://localhost:5173/design.html?shot=card&player='+name)
        page.wait_for_function('window.__done',timeout=90000)
        page.screenshot(path=str(Path(__file__).resolve().parents[1]/'public'/'models'/f'academy-{name}.png'))
        page.close()
        print(name,flush=True)
    browser.close()
