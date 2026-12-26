// 起動・画面の切り替え・毎コマの進行
import * as D from './data.js';
import { Run, restoreRun, departure, endRun, ensureSurface, digAgain, CRACK } from './game-state.js';
import { loadMeta, saveMeta, saveRun, loadRunData, saveSite, loadSite, putSites } from './save-data.js';
import { Renderer } from './render.js';
import { Sound } from './audio.js';
import { Input } from './input.js';
import { UI, $, paintCard, paintPick, toolIcon } from './ui.js';
import { giantOf, SY } from './terrain.js';
import { giantShape } from './museum.js';
import { progress } from './contracts.js';
import { nextNode, needXp, modesOf } from './pick.js';
import { setStage } from './art.js';
import { clamp } from './rng.js';

const num = n => Math.round(n).toLocaleString('ja-JP'), REVEAL = { fossil: '化石だ。「やさしく」なら無傷で掘れる', relic: '何か埋まっている', chest: '宝箱が見えた', part: '古代機械の部品だ', bone: 'とても大きな何かの一部だ', bag: '埋もれた収穫だ' };
class App {
  constructor() {
    const L = loadMeta(); this.meta = L.meta; this.note = L.note; this.sound = new Sound(); this.r = new Renderer($('#cv')); this.touch = $('#touch'); this.input = new Input(this.touch, () => this.meta.settings); this.ui = new UI(this); this.at = 'title'; this.run = null; this.paused = false; this.last = performance.now(); this.acc = 0; this.hudT = 0; this.saveT = 0; this.hold = 0; this.stop = 0;
    const rd = loadRunData(); this.rd = rd && rd.v === 3 ? rd : null; if (rd && !this.rd) saveRun(null); this.hasRun = !!this.rd; if (this.meta.moved) { delete this.meta.moved; this.note = '縦持ちの新しい発掘になりました。コイン・博物館・骨格は引き継いでいます'; } if (this.meta.sites) { putSites(this.meta.sites); delete this.meta.sites; }
    this.applySettings(); this.bind(); this.show('title'); this.ui.title(); const fit = () => { this.fit(); if (this.at === 'title' || this.at === 'base') this.ui.scene(); }; addEventListener('resize', fit); addEventListener('orientationchange', () => { for (const t of [80, 300, 700, 1500]) setTimeout(fit, t); }); if (window.visualViewport) visualViewport.addEventListener('resize', fit); requestAnimationFrame(t => this.frame(t));
  }
  fit() { this.r.headPx = $('#top').offsetTop + (this.run && this.run.tutorial ? 232 : 150); this.r.fit(); }
  show(at) { this.at = at; document.body.dataset.at = at; const run = at === 'run'; $('#hud').hidden = !run; this.touch.hidden = !run; $('#cv').style.visibility = run ? 'visible' : 'hidden'; this.input.enabled = run; this.input.reset(); }
  save() { if (!saveMeta(this.meta) && !this.warned) { this.warned = true; this.toast('この端末ではセーブできません（プライベートモードなど）', 'warn'); } }
  saveAll() { this.save(); if (this.run && this.at === 'run') this.hasRun = saveRun(this.run.toJSON()); }
  sfx(k, d) { this.sound.event({ k, ...d }); }
  buzz(v) { if (this.meta.settings.vib && navigator.vibrate) try { navigator.vibrate(v); } catch { } }
  applySettings() { const s = this.meta.settings; this.sound.vol(s.sfx, s.bgm); document.body.classList.toggle('left', !!s.left); document.body.classList.toggle('cb', s.cb !== 'off'); if (this.gq !== s.gfx) { this.gq = s.gfx; this.r.setQuality(s.gfx); } this.r.cb = s.cb !== 'off'; setStage(this.meta.pick.s); }
  replace(m, fresh) { saveRun(null); this.run = null; this.rd = null; this.hasRun = false; putSites(fresh ? {} : m.sites || {}); delete m.sites; delete m.moved; this.meta = m; this.applySettings(); this.save(); this.show('title'); this.ui.title(); this.toast(fresh ? '最初からはじめます' : '読み込みました', 'good'); }

  // ---- 入口 ----
  start() { this.sound.start(); if (this.meta.report) return this.toReport(); if (this.hasRun) return this.resume(); if (!this.meta.tut) return this.tutorial(); this.toBase(); }
  resume() { const R = restoreRun(this.meta, this.rd || loadRunData()); this.rd = null; if (!R) { saveRun(null); this.hasRun = false; this.toast('中断した発掘は読み込めなかったので、拠点から始めます', 'warn'); return this.toBase(); } this.enter(R); }
  skipTut() { this.meta.tut = 2; this.meta.coins += 230; this.meta.parts += 1; this.save(); this.toBase(); }
  tutorial() { this.enter(new Run(this.meta, { tutorial: true, seed: 'tutorial', key: 'tutorial' })); }
  tutAgain() { this.tutorial(); }
  toBase() { if (this.meta.report) return this.toReport(); this.show('base'); ensureSurface(this.meta); if (this.meta.tut === 1) this.meta.tut = 2; this.save(); this.ui.base('dive'); }
  toTitle() { this.show('title'); this.ui.title(); }
  toReport() { this.show('report'); this.ui.report(); }
  repDone() { this.meta.report = null; this.save(); this.toBase(); }
  dive() { const m = this.meta; if (this.hasRun) { this.dialog(`<div class="box nar"><h3>発掘の途中です</h3><p class="sub">中断した発掘があります。続きから掘るか、そこまでの収穫を持って地上へ戻れます。</p><div class="btns"><button class="btn" data-a="bankOld">地上へ戻る</button><button class="btn go" data-a="resumeDlg">つづきから</button></div></div>`); return; } const R = departure(m, loadSite); this.save(); this.enter(R); }
  resumeDlg() { this.closeDlg(); this.resume(); }
  bankOld() { this.closeDlg(); const R = restoreRun(this.meta, loadRunData()); saveRun(null); this.hasRun = false; if (R) { this.bank(R); this.toReport(); } else this.toBase(); }
  again(key) { saveSite(key, null); digAgain(this.meta, key); this.save(); this.closeDlg(); this.ui.base(); this.toast('新しい地形になった。記録と博物館はそのまま', 'good'); }
  enter(R) { this.ui.clear(); this.run = R; this.closeDlg(); this.show('run'); setStage(this.meta.pick.s); this.fit(); this.r.begin(R); this.paused = false; this.acc = 0; this.hold = 0; this.guideK = null; this.lastLay = null; this.k = {}; this.build(); this.hud(true); this.saveAll(); if (!R.tutorial && R.time < 1) this.toast(R.map.aim && !R.map.aim.found ? '調査隊の印は、右の目盛りの赤い点' : D.STRATA[R.map.layerAt(R.plat + 4)].tip, '', 3800); }

  // ---- 地上へ ----
  bank(R) { if (!R.tutorial) saveSite(R.key, R.siteJSON()); endRun(R); this.save(); }
  finish() { const R = this.run; if (!R) return; this.bank(R); this.run = null; this.hasRun = false; saveRun(null); this.closeDlg(); this.toReport(); }
  pause() { if (this.at !== 'run' || !this.run || !$('#dlg').hidden) return; this.paused = true; this.saveAll(); this.pauseDlg(); }
  pauseDlg() { const R = this.run; if (!R) return; const k = this.meta.pick; this.dialog(`<div class="box scrl"><h3>一時停止</h3><p class="sub">ここまで保存しました。閉じても続きから遊べます。</p><div class="btns" style="margin:0 0 12px"><button class="btn go" data-a="unpause" style="flex:1 1 100%">続ける</button><button class="btn" data-a="retNow">${R.tutorial ? '練習を終える' : '地上へ上がる'}</button><button class="btn" data-a="leave">タイトルへ</button></div>${R.tutorial ? '' : `<h4>地上へ戻ると開くもの</h4>${R.opens().map(o => `<p class="li">${o[1]}</p>`).join('') || '<p class="note">まだありません。もう少し掘ってみよう。</p>'}${R.contracts.length ? `<h4>契約</h4>${R.contracts.map(c => { const q = progress(c, R); return `<p class="li">${c.text}<b>${q.done ? '達成' : !q.ok ? '条件外' : `${num(q.v)}/${num(q.n)}`}</b></p>`; }).join('')}` : ''}`}<h4>${D.PICKS[k.s - 1].name}</h4>${this.ui.nodes(k.s)}<h4>設定</h4>${this.ui.settings()}<p class="note" style="margin-top:8px">パソコンでは、マウスで同じ操作ができます。1〜5で掘り方、Fで支柱、R長押しで地上へ、Escで一時停止。</p></div>`); this.dlgFn = () => this.pauseDlg(); }
  unpause() { this.closeDlg(); this.paused = false; this.last = performance.now(); this.input.reset(); }
  retNow() { this.closeDlg(); this.paused = false; this.finish(); }
  leave() { this.saveAll(); this.closeDlg(); this.run = null; this.paused = false; this.rd = null; this.toTitle(); }
  openSet() { this.dialog(`<div class="box scrl"><h3>設定</h3><p class="sub">いつでも変えられます。</p>${this.ui.settings()}<div class="btns"><button class="btn go" data-a="closeDlg">閉じる</button></div></div>`); this.dlgFn = () => this.openSet(); }
  dialog(h) { const d = $('#dlg'), old = d.querySelector('.scrl'), sc = old ? old.scrollTop : 0; d.innerHTML = h; d.hidden = false; this.input.enabled = false; this.input.reset(); const n = d.querySelector('.scrl'); if (n && this.keepSc) n.scrollTop = sc; this.keepSc = false; this.dlgFn = null; }
  redlg() { if (this.dlgFn) { this.keepSc = true; this.dlgFn(); } }
  closeDlg() { const d = $('#dlg'); d.hidden = true; d.innerHTML = ''; this.dlgFn = null; this.input.enabled = this.at === 'run'; this.last = performance.now(); }

  // ---- 画面の部品 ----
  bind() {
    const press = (id, f, g) => { const b = $(id); b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); this.sound.start(); b.classList.add('dn'); f(e); }); const u = () => { b.classList.remove('dn'); g && g(); }; for (const k of ['pointerup', 'pointercancel', 'pointerleave']) b.addEventListener(k, u); }, I = this.input;
    press('#b-pil', () => { I.s.pillar = true; }); press('#b-ret', () => { I.ret = true; }, () => { if (I.ret && this.hold > 0 && this.hold < 1 && this.run) this.toast('長押しで地上へ', '', 1200); I.ret = false; }); press('#b-pause', () => this.pause()); press('#b-mode', () => { const L = modesOf(this.meta); if (L.length <= 2) I.s.mode = L[(L.indexOf(this.run.mode) + 1) % L.length]; else $('#modes').hidden = !$('#modes').hidden; });
    $('#modes').addEventListener('pointerdown', e => { const b = e.target.closest('button'); e.preventDefault(); e.stopPropagation(); if (b) { I.s.mode = b.dataset.m; $('#modes').hidden = true; } }); this.touch.addEventListener('pointerdown', () => { this.sound.start(); $('#modes').hidden = true; });
    // 右の目盛り：なぞると上の片付け残しを見に行ける。離しても、足場の札を押すまでそこにいる
    const ru = $('#ruler'); let on = false; const look = e => { const R = this.run; if (!R) return; const b = $('#rl').getBoundingClientRect(), y = clamp((e.clientY - b.top) / b.height, 0, 1) * (R.map.h - 20) + 10; this.r.lookT = clamp(y - R.plat - 6, -R.plat + 10, 14); if (Math.abs(this.r.lookT) < 6) this.r.lookT = 0; }; ru.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); if (e.target.closest('#r-now')) { this.r.lookT = 0; return; } on = true; try { ru.setPointerCapture(e.pointerId); } catch { } look(e); }); ru.addEventListener('pointermove', e => { if (on) look(e); }); for (const k of ['pointerup', 'pointercancel']) ru.addEventListener(k, () => { on = false; });
    addEventListener('keydown', e => { if (e.key === 'Escape') { if (this.at === 'run') { if (!$('#dlg').hidden) { if (this.paused) this.unpause(); } else this.pause(); } else if (!$('#dlg').hidden) this.closeDlg(); } });
    const hide = () => { if (document.visibilityState === 'hidden') { this.pause(); this.saveAll(); this.sound.suspend(true); } else { this.sound.suspend(false); this.last = performance.now(); for (const t of [50, 400]) setTimeout(() => this.fit(), t); } }; document.addEventListener('visibilitychange', hide); addEventListener('pagehide', () => this.saveAll()); addEventListener('pageshow', () => this.fit());
    // 勝手な拡大・スクロールを止める
    document.addEventListener('touchmove', e => { if (!(e.target.closest && e.target.closest('.scrl,input,textarea'))) e.preventDefault(); }, { passive: false }); let lt = 0; document.addEventListener('touchend', e => { const n = Date.now(); if (n - lt < 350 && !(e.target.closest && e.target.closest('button,input,textarea,.scrl'))) e.preventDefault(); lt = n; }, { passive: false }); for (const k of ['gesturestart', 'gesturechange', 'dblclick', 'contextmenu']) document.addEventListener(k, e => e.preventDefault(), { passive: false });
  }
  build() { const R = this.run; $('#b-pil').hidden = !!R.tutorial; $('#site').textContent = R.tutorial ? '練習の縦穴' : this.ui.siteName(R.site, R.rule); $('#rl').innerHTML = R.map.layers.map(l => `<i style="background:${D.STRATA[l].color}"></i>`).join('') + R.map.camps.map(c => `<u style="top:${this.rul(R, c.y)}%"></u>`).join('') + '<canvas width="6" height="400"></canvas>'; const g = $('#b-pil canvas').getContext('2d'); g.clearRect(0, 0, 96, 96); const im = new Image(); im.onload = () => g.drawImage(im, 4, 4, 88, 88); im.src = toolIcon('pillar'); for (const q of ['#b-mode', '#b-ret']) $(q).classList.remove('point'); $('#modes').hidden = true; $('#card').hidden = true; $('#toast').innerHTML = ''; }
  rul(R, y) { return clamp((y - 10) / (R.map.h - 20), 0, 1) * 100; }
  toast(s, cls = '', ms = 2200) { let t = $('#toast'); const out = this.at !== 'run' || !$('#dlg').hidden; if (out) { t = $('#toast2'); if (!t) { t = document.createElement('div'); t.id = 'toast2'; $('#app').append(t); } } const d = document.createElement('div'); d.textContent = s; d.className = cls + (out ? ' t2' : ''); t.append(d); while (t.children.length > 2) t.firstChild.remove(); setTimeout(() => d.remove(), ms); }
  card(e, ms = 2200) { const c = $('#card'); c.hidden = false; c.className = e.cls || (e.unk ? 'unk' : ''); c.innerHTML = `<canvas width="116" height="116"></canvas><div>${e.top ? `<small class="t">${e.top}</small>` : ''}<b>${e.name}</b><small>${e.sub || `完全度 ${e.integ}%${e.v != null ? `　価値 ${num(e.v)}` : ''}`}</small></div>`; const cv = c.querySelector('canvas'); if (e.pick) paintPick(cv, e.pick); else { if (e.kind === 'bone') e.shape = giantShape(e.giant)[e.part].t; paintCard(cv, e); } c.style.animation = 'none'; void c.offsetWidth; c.style.animation = ''; clearTimeout(this.cardT); this.cardT = setTimeout(() => { c.hidden = true; }, ms); }
  events(R) {
    const s = this.meta.settings; for (const e of R.ev) { this.sound.event(e); this.r.event(e, R, s); switch (e.k) {
      case 'node': this.card({ cls: 'node', top: `${e.kind}が強くなった`, name: e.name, sub: e.d, pick: this.meta.pick.s }, 3600); this.stop = .12; this.buzz([20, 40, 60]); this.k.pick = null; if (e.full) this.toast(`地上で${D.PICKS[this.meta.pick.s].name}に鍛え直せる`, 'good', 4200); break;
      case 'find': this.card(e, e.kind === 'bone' || e.unk ? 3000 : 2000); this.stop = .07; this.buzz([15, 40, 25]); break; case 'reveal': if (REVEAL[e.kind]) this.toast(REVEAL[e.kind], '', 1700); this.stop = .05; break;
      case 'smash': this.stop = Math.max(this.stop, .02 + .05 * e.c); this.buzz(20 + 30 * e.c); break; case 'full': this.buzz(12); break; case 'sag': if (!(this.sagT > R.time)) { this.sagT = R.time + 8; this.toast('天井がたるんできた。支柱で支えよう', 'warn'); } break; case 'cavein': this.toast('天井が落ちた', 'warn'); this.buzz(60); break; case 'hiss': this.toast('ガスだ。次からは払うと安全に抜ける', 'warn', 1600); break;
      case 'steal': this.toast('モグラ盗賊だ。叩けば2倍で取り返せる', 'warn', 2600); this.buzz(40); break; case 'gone': this.toast('モグラに逃げられた', '', 1400); break; case 'room': this.toast(e.vault ? '宝物庫だ' : e.guard ? '遺跡だ。守護者が眠っている' : '埋もれた小部屋だ', 'good', 2600); break; case 'wake': this.toast('守護者が目を覚ました。まわりがゆるむ', 'warn'); break; case 'rumble': this.toast('地面の奥で何かが動いている', 'warn', 1600); break;
      case 'crack': this.toast('ひびが入ってきた。支柱で止まる', 'warn', 2400); this.buzz(30); break; case 'quake': this.toast('大きく崩れるぞ！ 支柱を', 'warn', 3400); this.buzz([60, 80, 60]); break; case 'calm': this.toast('間に合った', 'good', 1400); break; case 'caughtin': this.toast(e.v > 5 ? '崩れた。収穫の一部が埋まり、倍率が下がった' : '崩れた。倍率が下がった', 'warn', 3200); this.buzz([80, 60, 200]); break; case 'newcave': this.toast('崩れた先に、新しい空洞が開いた', 'good', 3000); break; case 'guard': this.toast('鉄支柱が崩落を食い止めた', 'good', 2600); break;
      case 'camp': this.toast(`中継所${e.n}に着いた。収穫を載せた　支柱 +2`, 'good', 3000); if (e.opens.length > 1) this.toast('区切りがいい。地上に戻ると色々開く', '', 4200); break; case 'bottom': this.toast('最深部に着いた。地上へ知らせよう', 'good', 5000); break; case 'contract': this.toast('契約の目標を達成。持ち帰ろう', 'good', 3200); this.buzz(30); break;
      case 'nopillar': this.toast('支柱がもうない', 'warn', 1300); break; case 'noneed': this.toast('いまは支えなくて大丈夫', '', 1300); break; case 'gassafe': this.toast('ガスを抜いた', 'good', 1200); break; case 'switch': this.toast(`${D.MODES[e.m].name}：${D.MODES[e.m].d}`, '', 2200); this.k.mode = null; break; case 'boom': this.buzz(35); break; case 'band': this.buzz(18); break;
    } } R.ev.length = 0;
  }
  hud(force) {
    const R = this.run, m = R.map, K = this.k; if (!force && (this.hudT -= 1) > 0) return; this.hudT = 6; const set = (q, v) => { if (K[q] !== v) { K[q] = v; $(q).textContent = v; } }, html = (q, v) => { if (K[q] !== v) { K[q] = v; $(q).innerHTML = v; } };
    const rate = m.rate(); set('#rate', (rate * 100).toFixed(1) + '%'); $('#rbar').style.transform = `scaleX(${rate})`; set('#gain', num(R.gross())); set('#mult', '×' + R.mult.toFixed(2)); if (this.lastM !== undefined && Math.abs(R.mult - this.lastM) > .012) { const M = $('#mult'); M.classList.remove('up', 'dn'); M.classList.add(R.mult > this.lastM ? 'up' : 'dn'); clearTimeout(this.mT); this.mT = setTimeout(() => M.classList.remove('up', 'dn'), 700); } this.lastM = R.mult;
    // 札：未解析・骨格・この区画・契約
    const bone = (this.meta.bones[R.site] || []).length + R.newBones.length, y = R.hand.down ? R.hand.y : R.plat + 2, b = clamp(Math.floor(y / SY), 1, m.sh - 2), B = m.bands[b], q = B.done ? 100 : clamp(Math.round((B.r || 0) / .86 * 100), 0, 99); html('#chips', R.tutorial ? (R.unk.length ? '<span class="bl">未解析 1</span>' : '') : `<span class="bl ${R.unk.length ? '' : 'z'}">未解析 ${R.unk.length}</span>${R.custom || R.rule !== 'none' ? '' : `<span>${D.GIANTS[giantOf(R.site)].name} ${bone}/${D.GIANT_PARTS}</span>`}<span>この区画 ${q}%</span>${R.contracts.map(c => { const p = progress(c, R); return `<span class="${p.done ? 'ok' : p.ok ? '' : 'bad'}">契約 ${p.done ? '達成' : !p.ok ? '条件外' : `${num(p.v)}/${num(p.n)}${p.v >= p.n ? ' 条件待ち' : ''}`}</span>`; }).join('')}`);
    // 右の目盛り
    set('#r-now b', num(m.depth(R.plat))); const at = this.rul(R, R.plat); $('#r-now').style.top = clamp(at, 3, 97) + '%'; $('#r-me').style.top = at + '%'; $('#r-now').classList.toggle('off', this.r.lookT !== 0); const a = m.aim, e = $('#r-aim'); e.hidden = !a || a.found; if (a) e.style.top = this.rul(R, a.y) + '%'; const bk = m.bands.map(b => b.done ? 1 : 0).join(''); if (K.bk !== bk) { K.bk = bk; const g = $('#rl canvas').getContext('2d'), h = 400 / (m.sh - 2); g.clearRect(0, 0, 6, 400); m.bands.forEach((b, i) => { if (i < 1 || i > m.sh - 2) return; if (b.done) { g.fillStyle = '#fff'; g.fillRect(0, (i - 1) * h, 6, h + .5); } }); }
    const w = R.worst(), hot = w && w.cr > 0, lo = !R.tutorial && w && (w.s <= 60 || hot); $('#stab').hidden = !lo; if (lo) { $('#stab').className = hot ? 'hot' : ''; $('#stab .bar i').style.transform = `scaleX(${hot ? w.cr / 4 : w.s / 100})`; set('#stab span', hot ? '崩れる！' : w.s <= CRACK ? 'ひび割れ' : 'ゆるみ'); } set('#b-pil b', String(R.pillN)); $('#b-pil').classList.toggle('warn', (R.risks.length > 0 || (lo && w.s <= CRACK)) && R.pillN > 0);
    // つるはし
    const k = this.meta.pick, n = nextNode(this.meta), mx = k.s >= D.PICKS.length && !n; if (K.pick !== k.s * 10 + k.n) { K.pick = k.s * 10 + k.n; setStage(k.s); paintPick($('#pick canvas'), k.s); $('#pick h3').innerHTML = `${D.PICKS[k.s - 1].name}<small>${k.s}/12</small>`; $('#pick p').textContent = n ? `次：${n.name}　${n.d}` : mx ? 'すべての強化を終えた' : `地上へ戻ると、${D.PICKS[k.s].name}になる`; $('#pick').classList.toggle('full', !n && !mx); this.k.mode = null; } $('#pick .bar i').style.transform = `scaleX(${n ? clamp(k.xp / needXp(this.meta), 0, 1) : 1})`;
    if (K.mode !== R.mode) { K.mode = R.mode; paintPick($('#b-mode canvas'), k.s, R.mode); $('#b-mode span').textContent = D.MODES[R.mode].name; $('#b-mode').classList.toggle('alt', R.mode !== 'normal'); $('#modes').innerHTML = modesOf(this.meta).map(q => `<button data-m="${q}" class="${q === R.mode ? 'on' : ''}"><canvas width="80" height="80" data-m="${q}"></canvas>${D.MODES[q].name}</button>`).join(''); for (const c of document.querySelectorAll('#modes canvas')) paintPick(c, k.s, c.dataset.m); }
    const op = R.tutorial ? [] : R.opens(), t = op.length ? op[0][0] === 'forge' ? '鍛え直せる' : op[0][0] === 'unk' ? `解析 ${R.unk.length}` : op[0][1] : ''; html('#b-ret span', `地上へ${t ? `<b>${t}${op.length > 1 ? ` ほか${op.length - 1}` : ''}</b>` : '<b>長押し</b>'}`); $('#b-ret').classList.toggle('hot', op.some(o => o[0] === 'forge') || R.bottom && R.stats.dug > 50);
    const cb = $('#combo'); cb.hidden = R.combo < 2; if (R.combo >= 2) html('#combo', `${R.combo}<small>連鎖</small>`); const l = m.layerAt(R.plat + 4); if (this.lastLay !== l) { if (this.lastLay && !R.tutorial) this.toast(`${D.STRATA[l].name}　${D.STRATA[l].tip}`, '', 4200); this.lastLay = l; }
  }
  guide(R) { // 練習：文章は短く、やれば進む
    const S = R.stats, f = R.map.items.some(i => i.kind === 'fossil' && i.seen), G = [['なぞって掘ろう', '指の少し上が削れる', () => S.dug > 28], ['指を止めて、溜めて、離そう', '輪がたまるほど大きく崩れる', () => S.smashes >= 2], ['下の砂は、素早く払おう', '砂とわらは、払うとまとめて飛ぶ', () => S.sandV > 45 || R.unk.length > 0 || R.goal >= 30], [f ? '化石だ。「やさしく」に替えて掘ろう' : 'もっと下へ掘り進もう', f ? '左下のボタン。ふつうに掘ると傷がつく' : '片付けると、足場が下りていく', () => R.unk.length > 0], ['正体不明だ。地上へ上がって解析しよう', '右下の「地上へ」を長押し', () => false]], st = G[R.tstep]; if (st && st[2]()) { R.tstep++; this.sfx('sector'); return; } const k = R.tstep + st[0]; if (this.guideK !== k) { this.guideK = k; const g = $('#guide'); g.hidden = false; g.innerHTML = `${st[0]}<small>${st[1]}</small>`; } $('#b-mode').classList.toggle('point', R.tstep === 3 && f && R.mode === 'normal'); $('#b-ret').classList.toggle('point', R.tstep === 4); }

  // ---- 毎コマ ----
  frame(t) {
    requestAnimationFrame(q => this.frame(q)); const lim = this.meta.settings.fps < 60 ? 31 : 0; if (lim && t - (this.lastDraw || 0) < lim) return; this.lastDraw = t; const raw = Math.max(0, (t - this.last) / 1000), dt = Math.min(raw, .07); this.last = Math.max(this.last, t); const R = this.run; if (this.at !== 'run' || !R) { this.sound.music(dt, 'topsoil', false); return; }
    if (this.fitT === undefined || (this.fitT -= dt) < 0) { this.fitT = .5; this.fit(); } const halt = this.paused || !$('#dlg').hidden, I = this.input, aim = I.poll(this.r); if (I.num) { const L = modesOf(this.meta); if (L[I.num - 1]) I.s.mode = L[I.num - 1]; I.num = 0; }
    if (!halt) {
      let k = 1; if (this.stop > 0) { this.stop -= dt; k = .12; } this.acc = Math.min(.1, this.acc + dt * k); while (this.acc >= 1 / 60) { this.acc -= 1 / 60; R.step(1 / 60, I.s); } this.events(R);
      const ret = I.ret || I.keys.r; this.hold = ret ? this.hold + dt / .8 : 0; $('#b-ret').style.setProperty('--p', Math.min(1, this.hold)); if (this.hold >= 1) { this.hold = 0; I.ret = false; return this.finish(); } if (R.tutorial) this.guide(R); else if (!$('#guide').hidden) $('#guide').hidden = true; this.hud(); this.saveT -= dt; if (this.saveT <= 0 || (R.dirtySave && this.saveT < 14)) { this.saveT = 20; R.dirtySave = false; this.saveAll(); } this.sound.music(dt, R.map.layerAt(R.plat + 4), R.quakes.length > 0);
    } const t0 = performance.now(); this.r.draw(R, halt ? 0 : dt, this.meta.settings, halt ? null : aim); if (!halt && raw < .2) this.r.perf(Math.max(raw * 1000 * (this.meta.settings.fps < 60 ? .5 : 1), performance.now() - t0));
  }
}
window.app = new App();
