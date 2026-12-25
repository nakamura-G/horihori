"""実際のゲーム画面を撮る。手順はJSON：
  python3 tools/shot.py '[["click","#go"],["wait",800],["shot","/tmp/a.png"]]' [844x390] [セーブ用JSファイル]
手順：click <セレクタ>／wait <ms>／key・down・up <キー>／mouse x y／mdown／mup／js <式>／shot <ファイル>
window.app（app.run＝探検、app.meta＝セーブ）でゲームの中身を読み書きできる。最後に error box を表示する。"""
import sys, json
from playwright.sync_api import sync_playwright
from _common import ROOT, launch, serve
steps = json.loads(sys.argv[1]); W, H = (int(x) for x in (sys.argv[2] if len(sys.argv) > 2 else '844x390').split('x'))
srv = serve(ROOT, 8792)
with sync_playwright() as p:
    b = launch(p); pg = b.new_page(viewport={'width': W, 'height': H}, service_workers='block', device_scale_factor=2 if W < 1000 else 1)
    pg.on('pageerror', lambda e: print('PAGEERROR:', e)); pg.on('console', lambda m: print('console:', m.text) if m.type in ('error', 'log') else None)
    pg.goto('http://127.0.0.1:8792/index.html'); pg.wait_for_timeout(900)
    for st in steps:
        k = st[0]
        if k == 'shot': pg.screenshot(path=st[1])
        elif k == 'click': pg.click(st[1])
        elif k == 'wait': pg.wait_for_timeout(st[1])
        elif k == 'key': pg.keyboard.press(st[1])
        elif k == 'down': pg.keyboard.down(st[1])
        elif k == 'up': pg.keyboard.up(st[1])
        elif k == 'mouse': pg.mouse.move(st[1], st[2])
        elif k == 'mdown': pg.mouse.down()
        elif k == 'mup': pg.mouse.up()
        elif k == 'js': print(pg.evaluate(st[1]))
    print('error box:', pg.inner_text('#err') or 'none'); b.close()
srv.shutdown()
