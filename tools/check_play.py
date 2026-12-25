"""指の操作だけで通し確認：練習（歩く→掘る→吸う→発見→長押しで地上へ）→成果発表・解析→分岐→潜る→壁登り→読み込み直して再開。
2本指を同時に使う。python3 tools/check_play.py（ALL OK 必須）"""
import sys
from playwright.sync_api import sync_playwright
from _common import ROOT, launch, serve
srv = serve(ROOT, 8793); res = []
def ck(n, v): res.append(bool(v)); print('OK' if v else 'NG', n)
with sync_playwright() as p:
    b = launch(p); cx = b.new_context(viewport={'width': 844, 'height': 390}, has_touch=True, is_mobile=True, service_workers='block'); pg = cx.new_page(); errs = []; pg.on('pageerror', lambda e: errs.append(str(e))); c = cx.new_cdp_session(pg); pts = {}
    def send(t): c.send('Input.dispatchTouchEvent', {'type': t, 'touchPoints': [{'x': x, 'y': y, 'id': i} for i, (x, y) in pts.items()]})
    def down(i, x, y): pts[i] = (x, y); send('touchStart')
    def move(i, x, y): pts[i] = (x, y); send('touchMove')
    def up(i):
        if pts: pts.clear(); send('touchEnd')  # 試験用の指は1本ずつ離せないので、まとめて離す
    def center(s): r = pg.evaluate("s=>{const b=document.querySelector(s).getBoundingClientRect();return [b.x+b.width/2,b.y+b.height/2]}", s); return r
    def tapb(s): x, y = center(s); down(9, x, y); pg.wait_for_timeout(60); up(9)
    ev = pg.evaluate
    pg.goto('http://127.0.0.1:8793/index.html'); pg.wait_for_timeout(900); pg.tap('#go'); pg.wait_for_timeout(500)
    down(1, 120, 300); move(1, 170, 300); down(2, 640, 300); move(2, 690, 306); pg.wait_for_timeout(300); s = ev("()=>[app.input.s.mx,app.input.s.use]"); ck('2本指で移動と道具を同時に使える', s[0] > .5 and s[1])
    sel = lambda i: ev(f"()=>{{app.run&&app.run.sel!=={i}&&0;return app.run?app.run.sel:-1}}") == i
    last = -1
    for k in range(240):
        st = ev("()=>app.run?app.run.tstep:9")
        if st >= 5: break
        if st != last: print('  練習の段階', st, '%.1f秒' % ev("()=>app.run.time")); last = st
        want = {0: 0, 1: 0, 2: 1, 3: 0, 4: 2}[st]
        if not sel(want): up(1); tapb(f'#tools button:nth-child({want+1})'); down(1, 120, 300); move(1, 170, 300); down(2, 640, 300)
        # 段差で止まったら左スティックを上へはじいて跳ぶ
        if k % 5 == 4 and st != 4: move(1, 160, 252); pg.wait_for_timeout(350); move(1, 170, 300)
        a = [(690, 300), (686, 322), (686, 280)][k % 3] if st < 4 else (690, 300); move(2, *a); pg.wait_for_timeout(250)
    print('  位置', ev("()=>app.run&&[app.run.p.x,app.run.p.y,app.run.sel,app.run.stats.sandV,app.run.p.ax,app.run.p.ay]")); pg.screenshot(path='/tmp/play.png')
    up(1); up(2); ck('化石を掘り出せた', ev("()=>app.run&&app.run.unk.length") == 1); print('  完全度', ev("()=>app.run.unk[0]&&app.run.unk[0].integ"))
    x, y = center('#b-ret'); down(3, x, y); pg.wait_for_timeout(1300); up(3); pg.wait_for_timeout(400); ck('長押しで地上へ上がり、成果発表が始まる', ev("()=>app.at") == 'report'); pg.wait_for_timeout(4200)
    seen = []
    for k in range(9):
        if ev("()=>app.at") != 'report': break
        seen.append(ev("()=>app.ui.steps[app.ui.si]")); pg.wait_for_timeout(1300)
        if seen[-1].startswith('ana'): ck('解析で正体が分かる', '渦巻きの殻' in pg.inner_text('.stage'))
        pg.tap('#repok'); pg.wait_for_timeout(250)
    print('  発表の順', seen); ck('発表のあと、工房で分岐を選べる', ev("()=>app.at") == 'base' and pg.is_enabled('#upbtn')); pg.tap('#upbtn'); pg.wait_for_timeout(250); ck('分岐が付いた', ev("()=>app.meta.tools.drill.br") == 'a'); pg.tap('.spot:nth-of-type(1)'); pg.wait_for_timeout(200)
    pg.tap('#dive'); pg.wait_for_timeout(600); down(1, 120, 300); move(1, 170, 300); down(2, 640, 300); move(2, 680, 330); pg.wait_for_timeout(2500); up(1); up(2); dug = ev("()=>app.run.stats.dug"); ck('本番の発掘で掘れた', dug > 5)
    tapb('#b-pil'); pg.wait_for_timeout(1300); print('  立てた支柱', ev("()=>app.run.stats.pillars")); tapb('#b-pause'); pg.wait_for_timeout(200); ck('一時停止', pg.is_visible('text=続ける')); before = ev("()=>[app.run.stats.dug,Math.round(app.run.p.x)]"); pg.reload(); pg.wait_for_timeout(900); ck('読み込み直すと「発掘のつづき」', '発掘のつづき' in pg.inner_text('#go')); pg.tap('#go'); pg.wait_for_timeout(500); ck('同じ所から再開', ev("()=>[app.run.stats.dug,Math.round(app.run.p.x)]") == before)
    ev("""()=>{const R=app.run,m=R.map,p=R.p,x=Math.floor(p.x),y=Math.floor(p.y);for(let i=-3;i<12;i++)for(let j=-14;j<3;j++){const X=x+i,Y=y+j;m.it[m.i(X,Y)]=0;m.set(X,Y,j>=0?9:i>=3&&j>=-10?2:0)}R.live=[];app.wy=y}"""); pg.wait_for_timeout(200)
    down(1, 120, 300); move(1, 152, 262); pg.wait_for_timeout(3200); up(1); ck('左スティックを斜め上に倒すだけで、10マスの壁を登れる', ev("()=>app.wy-app.run.p.y") >= 9.9)
    ev("()=>{const R=app.run;R.caught=2;R.map.camps.forEach(c=>c.used=false);R.loosen(R.p.x,R.p.y-1,500,'x')}"); pg.wait_for_timeout(900); ck('崩落の予告が出る', pg.is_visible('#stab')); pg.wait_for_timeout(6500); ck('何度も巻きこまれると救助され、成果発表へ進む', ev("()=>app.at+(app.meta.report||{}).how") == 'reportrescue'); ck('エラーなし', not errs); print(errs or ''); b.close()
srv.shutdown(); print('ALL OK' if all(res) else 'PROBLEM'); sys.exit(0 if all(res) else 1)
