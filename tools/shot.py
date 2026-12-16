"""Rychlý test 3D města bez celé hry: python3 tools/shot.py [hodina] [low|high]
Potřebuje: pip install playwright && playwright install chromium, a npm install three@0.128.0 do tools/
Udělá screenshot do shot.png. Režim low = mobilní profil (lehčí materiály, méně objektů)."""
import sys,os
from playwright.sync_api import sync_playwright
h=sys.argv[1] if len(sys.argv)>1 else '14'
q=sys.argv[2] if len(sys.argv)>2 else 'low'
here=os.path.dirname(os.path.abspath(__file__))
with sync_playwright() as p:
    b=p.chromium.launch(args=["--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader","--ignore-gpu-blocklist"])
    pg=b.new_page(viewport={'width':390,'height':700})
    pg.add_init_script("window.__Q='%s'"%q)
    errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
    pg.goto("file://"+here+"/t.html#"+h);pg.wait_for_timeout(3000)
    pg.evaluate("C.tp(0,-9,0.25)");pg.wait_for_timeout(4000)
    print(pg.evaluate("JSON.stringify(C.stats())"),errs[:3])
    pg.screenshot(path='shot.png',timeout=120000);b.close()
