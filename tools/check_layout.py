"""開始画面と探検画面の確認：iPhone各サイズの横画面で「はじめる」が画面内にあり押せるか、練習が始まるか、
探検中のボタンが画面内で重なっていないか。縦向きの表示と設定も見る。python3 tools/check_layout.py（ALL OK 必須）"""
import sys
from playwright.sync_api import sync_playwright
from _common import ROOT, launch, serve
SIZES = [(568, 320), (667, 375), (812, 375), (844, 390), (932, 430), (1024, 768), (1280, 720)]
srv = serve(ROOT, 8790); ok = True
IN = """s=>{const e=document.querySelector(s),b=e.getBoundingClientRect(),h=document.elementFromPoint(b.x+b.width/2,b.y+b.height/2);return b.top>=0&&b.left>=0&&b.bottom<=innerHeight+.5&&b.right<=innerWidth+.5&&!!h&&(h===e||e.contains(h))}"""
OV = """()=>{const q=['#b-pause','#b-ret','#b-pil','#b-dash','#b-jump','#tools button:nth-child(1)','#tools button:nth-child(3)','#goals','#opens','#r-now'].map(s=>[s,document.querySelector(s).getBoundingClientRect()]).filter(a=>a[1].width);const o=[];for(let i=0;i<q.length;i++)for(let j=i+1;j<q.length;j++){const a=q[i][1],b=q[j][1];if(a.left<b.right-1&&b.left<a.right-1&&a.top<b.bottom-1&&b.top<a.bottom-1)o.push(q[i][0]+'×'+q[j][0])}return o}"""
with sync_playwright() as p:
    b = launch(p)
    for w, h in SIZES:
        pg = b.new_page(viewport={'width': w, 'height': h}, service_workers='block', has_touch=True, is_mobile=True); errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
        pg.goto('http://127.0.0.1:8790/index.html'); pg.wait_for_timeout(900); go = pg.evaluate(IN, '#go'); pg.tap('#go'); pg.wait_for_timeout(700); hud = pg.is_visible('#hud')
        pg.evaluate("""()=>{app.meta.tut=2;app.run=null;app.hasRun=false;app.toBase()}"""); pg.wait_for_timeout(300); dv = pg.evaluate(IN, '#dive'); sp = all(pg.evaluate(IN, f'.spot:nth-of-type({i})') for i in (1,2,3,4)); pg.evaluate("()=>{app.ui.pickC(0);app.dive()}"); pg.wait_for_timeout(500); btn = {s: pg.evaluate(IN, s) for s in ['#b-pause', '#b-ret', '#b-pil', '#b-dash', '#b-jump', '#tools button:nth-child(1)', '#tools button:nth-child(3)']}; ov = pg.evaluate(OV)
        good = go and hud and dv and sp and all(btn.values()) and not ov and not errs and not pg.is_visible('#err'); ok &= good; print(w, h, 'はじめる', go, '開始', hud, '拠点', dv and sp, 'ボタン', [k for k, v in btn.items() if not v] or 'OK', '重なり', ov or 'なし', errs or '', 'OK' if good else 'NG'); pg.close()
    pg = b.new_page(viewport={'width': 390, 'height': 844}, service_workers='block', has_touch=True, is_mobile=True); pg.goto('http://127.0.0.1:8790/index.html'); pg.wait_for_timeout(900); a = pg.evaluate(IN, '#go'); pg.tap('text=設定'); pg.wait_for_timeout(200); c = pg.is_visible('#dlg'); pg.tap('text=閉じる'); pg.tap('#go'); pg.wait_for_timeout(500); d = pg.is_visible('#turn'); good = a and c and d; ok &= good; print('縦向き：はじめる', a, '設定', c, '横向きの案内', d, 'OK' if good else 'NG'); b.close()
srv.shutdown(); print('ALL OK' if ok else 'PROBLEM'); sys.exit(0 if ok else 1)
