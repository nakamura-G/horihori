"""親指1本だけで通し確認：練習（なぞる→溜める→払う→やさしく→長押しで地上へ）→成果発表→付属品→潜る→
掘り方の切り替え→支柱→保存と再開→地上へ→穴が残っている。python3 tools/check_play.py（ALL OK 必須）"""
import sys, math
from playwright.sync_api import sync_playwright
from _common import ROOT, launch, serve
srv = serve(ROOT, 8793); res = []
def ck(n, v): res.append(bool(v)); print('OK' if v else 'NG', n)
with sync_playwright() as p:
    b = launch(p); cx = b.new_context(viewport={'width': 390, 'height': 844}, has_touch=True, is_mobile=True, service_workers='block'); pg = cx.new_page(); errs = []; pg.on('pageerror', lambda e: errs.append(str(e))); c = cx.new_cdp_session(pg); ev = pg.evaluate; on = [False]
    def send(t, x=None, y=None): c.send('Input.dispatchTouchEvent', {'type': t, 'touchPoints': [] if x is None else [{'x': x, 'y': y, 'id': 1}]})
    def down(x, y): send('touchStart', x, y)
    def move(x, y): send('touchMove', x, y)
    def up(): send('touchEnd')
    def mid(s): return ev("s=>{const b=document.querySelector(s).getBoundingClientRect();return [b.x+b.width/2,b.y+b.height/2]}", s)
    def press(s, ms=60): x, y = mid(s); down(x, y); pg.wait_for_timeout(ms); up(); pg.wait_for_timeout(60)
    def px(x, y): return ev("([x,y])=>{const r=app.r,b=document.querySelector('#app').getBoundingClientRect();return [(x*r.S-r.ox)/r.cssK+b.left,(y*r.S-r.oy)/r.cssK+50]}", [x, y])  # 指は輪の50px下
    def front(): return ev("()=>{const R=app.run,m=R.map;for(let y=Math.max(10,Math.floor(R.plat)-8);y<m.h-10;y++)for(let k=1;k<23;k++){const x=1+(k*7)%22;if(m.solid(x,y)&&m.get(x,y)!==9&&m.bare(x,y))return [x+.5,y+.5,m.get(x,y)]}return null}")
    def rub(x, y, n=14, a=1.6):
        q = px(x, y); down(*q)
        for i in range(n): q = px(min(22.2, max(1.8, x + math.sin(i * .9) * a)), y + math.cos(i * .6) * .7); move(*q); pg.wait_for_timeout(45)
        up()
    def smash(x, y, ms=1150): q = px(x, y); down(*q); pg.wait_for_timeout(ms); up(); pg.wait_for_timeout(120)
    def flick(y, x0=2.5, x1=21.5, n=7):
        q = px(x0, y); down(*q)
        for i in range(1, n + 1): move(*px(x0 + (x1 - x0) * i / n, y)); pg.wait_for_timeout(30)
        up()
    pg.goto('http://127.0.0.1:8793/index.html'); pg.wait_for_timeout(700); pg.tap('#go'); pg.wait_for_timeout(500); ck('練習が始まる', ev("()=>app.run&&app.run.tutorial")); last = -1; t = 0
    for k in range(260):
        st, seen, unk, secs = ev("()=>[app.run.tstep,app.run.map.items.some(i=>i.kind==='fossil'&&i.seen),app.run.unk.length,app.run.time]")
        if st != last: print('  練習の段階', st, '%.0f秒' % secs); last = st
        if st == 4: break
        f = front(); x, y, m = f if f else (12, 20, 1)
        if st == 0: rub(x, y)
        elif st == 1: smash(x, y + .5)
        elif st == 2 and m == 3: flick(y, 2.5 if k % 2 else 21.5, 21.5 if k % 2 else 2.5)
        elif st == 3 and seen:
            if ev("()=>app.run.mode") != 'gentle': press('#b-mode')
            i = ev("()=>{const i=app.run.map.items.find(i=>i.kind==='fossil');return [i.x+1,i.y+1]}"); rub(i[0], i[1], 16, 1.1)
        elif k % 4 == 3: smash(x, y + 1)
        else: rub(x, y, 12, 2.2)
    ck('練習を指1本で終えられる（未解析の化石を取った）', ev("()=>app.run.unk.length") == 1); print('  完全度', ev("()=>app.run.unk[0]&&app.run.unk[0].integ")); ck('練習中に最初の強化が付く', ev("()=>app.meta.pick.n") >= 1); pg.screenshot(path='/tmp/play1.png')
    press('#b-ret', 300); ck('短く押しただけでは戻らない', ev("()=>app.at") == 'run'); press('#b-ret', 1300); pg.wait_for_timeout(300); ck('長押しで地上へ。成果発表が始まる', ev("()=>app.at") == 'report'); order = []
    for _ in range(14):
        if ev("()=>app.at") != 'report': break
        s = ev("()=>app.ui.steps[app.ui.si]"); order.append(s) if s not in order else None; pg.wait_for_timeout(500); pg.tap('#repok'); pg.wait_for_timeout(250)
    print('  発表の順', order); ck('解析のあと、次の作戦へ', any(o.startswith('ana') for o in order) and ev("()=>app.at") == 'base'); pg.tap('#dive'); pg.wait_for_timeout(500); ck('潜れる', ev("()=>app.at==='run'&&!app.run.tutorial"))
    for k in range(26):
        f = front(); (smash if k % 5 == 4 else rub)(f[0], f[1])
    s = ev("()=>[app.run.stats.dug,app.run.map.rate(),app.run.time]"); print('  掘った', s); ck('掘った分だけ発掘率が上がる', s[0] > 25 and s[1] > 0); ev("()=>{app.run.map.sectors[Math.floor((app.run.plat+3)/10)*2].s=20}"); n = ev("()=>app.run.pillN"); pg.wait_for_timeout(200); press('#b-pil'); pg.wait_for_timeout(150); ck('支柱を立てると安定度が戻る', ev("()=>app.run.pillN") == n - 1 and ev("()=>app.run.worst().s") > 50)
    ev("()=>{app.meta.pick.s=10;app.run.P=null;app.pause();app.unpause()}"); ev("async()=>{const q=await import('/src/pick.js');app.run.P=q.pickStats(app.meta);app.k={}}"); pg.wait_for_timeout(200); press('#b-mode'); ck('掘り方の一覧が開く', pg.is_visible('#modes')); press('#modes button:nth-child(3)'); pg.wait_for_timeout(150); ck('爆裂に替わる', ev("()=>app.run.mode") == 'blast'); f = front(); d0 = ev("()=>app.run.stats.dug"); smash(f[0], f[1] + 1.5); pg.wait_for_timeout(400); ck('溜めて離すと爆発する', ev("()=>app.run.stats.blasts") == 1 and ev("()=>app.run.stats.dug") > d0 + 5)
    y0 = ev("()=>app.r.top"); x, y = mid('#rl'); down(x, y + 100); move(x, y + 140); pg.wait_for_timeout(500); y1 = ev("()=>app.r.top"); up(); press('#r-now'); pg.wait_for_timeout(1500); print('  見る', y0, y1, ev("()=>[app.r.top,app.r.look,app.r.lookT]")); ck('右の目盛りで先を見て、札で戻れる', abs(y1 - y0) > 4 and abs(ev("()=>app.r.look")) < .1 and ev("()=>app.r.lookT") == 0)
    press('#b-pause'); pg.wait_for_timeout(200); ck('一時停止', pg.is_visible('#dlg')); a = ev("()=>[app.run.stats.dug,app.run.plat,app.run.map.left]"); pg.reload(); pg.wait_for_timeout(700); ck('読み込み直すと「発掘のつづき」', 'つづき' in pg.inner_text('#go')); pg.tap('#go'); pg.wait_for_timeout(300); r = ev("()=>[app.run.stats.dug,app.run.plat,app.run.map.left]"); print('  再開', a, r); ck('同じ所から再開', abs(r[2] - a[2]) < 4 and abs(r[1] - a[1]) < 3)
    ev("async()=>{const b=await import('/tests/bot.mjs');b.play(app.run,{maxT:150})}"); pg.wait_for_timeout(500); rate, plat = ev("()=>[app.run.map.rate(),app.run.goal]"); press('#b-ret', 1300); pg.wait_for_timeout(300); pg.tap('text=まとめて進む'); pg.wait_for_timeout(400); ck('拠点に発掘率が出る', ev("()=>app.meta.rate.hill") >= rate - .001); pg.tap('#dive'); pg.wait_for_timeout(500); q = ev("()=>[app.run.map.rate(),app.run.plat]"); ck('掘った穴が残り、続きの深さから始まる', abs(q[0] - rate) < .01 and q[1] == plat)
    ev("()=>{const R=app.run,w=R.worst();R.pillN=0;w.s=1;R.loosen(w.i*12+6,w.j*10+5,9,'x')}"); pg.wait_for_timeout(400); ck('崩落の予告が出る', 'hot' in (pg.get_attribute('#stab', 'class') or '')); u = ev("()=>[app.run.unk.length+app.run.finds.length,app.run.map.rate()]"); pg.wait_for_timeout(5200); v = ev("()=>[app.run.unk.length+app.run.finds.length,app.run.map.rate(),app.run.stats.collapses]"); ck('崩れても、発見と発掘率は減らない', v[2] >= 1 and v[0] >= u[0] and v[1] >= u[1]); pg.screenshot(path='/tmp/play2.png')
    ck('エラーなし', not errs and not pg.is_visible('#err')); print(errs or ''); b.close()
srv.shutdown(); print('ALL OK' if all(res) else 'PROBLEM'); sys.exit(0 if all(res) else 1)
