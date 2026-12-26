// つるはし：育ち（12段階・72ノード）の効き目と、なぞる・溜める・払うの働き。DOMに触らない
import { T, MATS, WEAK, PICKS, NODES, PER, NEED, NEED1, MODES } from './data.js';
import { W, SX, SY } from './terrain.js';
import { clamp } from './rng.js';
import { hitCreatures } from './creatures.js';

// ---- 今のつるはしの力をまとめる ----
export function pickStats(meta) {
  const k = meta.pick, f = {}; let pow = .33, rad = 1.06, spd = 1; const s = k.s; for (let i = 0; i < s; i++) { pow *= PICKS[i].up; if (i) rad += .035; }
  NODES.slice(0, (s - 1) * PER + k.n).forEach(n => { f[n.id] = true; if (n.num) { pow *= n.num.pow || 1; rad += n.num.rad || 0; spd *= n.num.spd || 1; } });
  const a = q => meta.att[q] && meta.att[q].br, h = a('head'), t = a('haft'); if (h === 'a') rad -= .2; if (h === 'b') rad += .4; if (t === 'a') spd *= .92; if (t === 'b') spd *= 1.2;
  return { s, f, pow, rad, spd, a, charge: t === 'a' ? .55 : t === 'b' ? 1 : .8, big: t === 'a' ? .5 : 0, sweep: 1.25 + (f.swSand ? .5 : 0) + (s >= 6 ? .7 : 0) + (f.r6 ? .4 : 0) + (a('bag') === 'a' ? 1.1 : 0), magnet: s >= 6 ? 4.4 : 2.6, rel: meta.relics || {} };
}
export const modesOf = meta => Object.keys(MODES).filter(k => meta.pick.s >= MODES[k].from);
export function nextNode(meta) { const k = meta.pick; return k.n >= PER ? null : NODES[(k.s - 1) * PER + k.n]; }
export const needXp = meta => { const k = meta.pick; return k.n >= PER ? (k.s >= PICKS.length ? Infinity : NEED[Math.min(k.s, NEED.length - 1)] * 2) : k.s === 1 ? NEED1[k.n] : NEED[k.s - 1]; };
export const deep = R => Math.pow(R.map.hpAt(R.plat), .25); // 深い所ほど、よく鍛えられる
export function addXp(R, v) { // 鍛えがたまると、その場で次のノードが付く
  const k = R.meta.pick, cap = needXp(R.meta); k.xp = k.n >= PER ? Math.min(cap, k.xp + v) : k.xp + v; if (!R.canForge && k.n >= PER && k.s < PICKS.length) R.canForge = true;
  if (k.n < PER && k.xp >= cap && !(R.nodeT > R.time)) { const n = nextNode(R.meta); k.xp -= cap; k.n++; R.nodeT = R.time + 9; R.P = pickStats(R.meta); R.dirtySave = true; R.emit('node', { id: n.id, name: n.name, d: n.d, kind: n.k, full: k.n >= PER && k.s < PICKS.length }); if (k.n >= PER && k.s < PICKS.length) R.canForge = true; }
}

// ---- 1マスへの一打 ---- 傷は 0〜1 でためる
export function eff(R, t, x, y) { const M = MATS[t]; let e = 1; if (M.need && R.P.s < M.need) e = WEAK[t]; const h = R.P.a('head'); if (t === T.ROCK || t === T.METAL) e *= h === 'a' ? 2 : h === 'b' ? .85 : 1; if (R.P.rel.cutter && (t === T.ICE || t === T.METAL || t === T.ANCIENT)) e *= 3; return e / (M.hard * R.map.hpAt(y)); }
export function strike(R, x, y, d, src, ch) {
  const m = R.map, t = m.get(x, y); if (y >= R.lim || t === T.AIR || t === T.LAVA) return 0; if (t === T.BEDROCK) return -1; const i = m.i(x, y), e = eff(R, t, x, y); m.dmg[i] += d * e; if (m.dmg[i] >= 1) { R.breakTile(x, y, src, ch); return 2; } return MATS[t].need > R.P.s ? -2 : 1; }
export const grip = (R, y) => clamp(2.6 * R.P.pow / R.map.hpAt(y), .25, 1.15); // 硬い層では、ひびや連鎖も広がりにくい
export function crackAt(R, x, y, v = .55, t = .05, ch) { const m = R.map, k = m.get(x, y); if (y >= R.lim || !m.solid(x, y) || k === T.BEDROCK || (k === T.ANCIENT && R.P.s < 11) || (k === T.VOID && R.P.s < 12)) return; const i = m.i(x, y); if (R.P.f.safeChain && fragile(R, i)) return; m.dmg[i] += v * grip(R, y); if (m.dmg[i] >= 1) { m.dmg[i] = .99; R.later(t, x, y, 'crack', k, ch); } }
export const fragile = (R, i) => { const it = R.map.it[i] ? R.map.items[R.map.it[i] - 1] : null; return !!it && (it.kind === 'fossil' || it.kind === 'relic'); };
// 指の先に掘れるマスがないとき、いちばん近い表面を選ぶ
export function surface(R, x, y, reach = 1.7) {
  const m = R.map; let b = null, bd = reach; for (let j = Math.floor(y - reach); j <= y + reach; j++) for (let i = Math.floor(x - reach); i <= x + reach; i++) { if (j >= R.lim || !m.in(i, j) || !m.solid(i, j) || m.get(i, j) === T.BEDROCK || !m.bare(i, j)) continue; const d = Math.hypot(i + .5 - x, j + .5 - y); if (d < bd) { bd = d; b = [i + .5, j + .5]; } } if (b) return b;
  const c = clamp(Math.floor(x), 1, W - 2); let j = Math.min(Math.floor(y), R.lim - 1); if (m.open(c, j)) return null; for (let k = 0; k < 44 && j > 0; k++, j--) if (m.open(c, j - 1)) return [c + .5, j + .5]; return null; }

function hit(R, x, y, gentle) { // なぞって削る。空気に触れているマスだけ
  const P = R.P, m = R.map, s = surface(R, x, y); R.act = { id: gentle ? 'gentle' : 'pick', x, y, hit: false, t: .16 }; if (!s) return; const [cx, cy] = Math.hypot(s[0] - x, s[1] - y) > 1.8 ? s : [x + (s[0] - x) * .5, y + (s[1] - y) * .5]; Object.assign(R.act, { x: cx, y: cy, hit: true });
  let pow = P.pow; if (gentle) pow *= P.a('brush') === 'b' ? 1.1 : P.a('brush') === 'a' ? .5 : .58; if (P.f.wedge) { if (R.wedge && Math.hypot(R.wedge[0] - cx, R.wedge[1] - cy) < 1.2 && R.time - R.wedge[2] < .5) { R.wedge[3] = Math.min(3, R.wedge[3] + .35); pow *= R.wedge[3]; } else R.wedge = [cx, cy, 0, 1]; R.wedge[2] = R.time; }
  const r = gentle ? Math.min(1.15, P.rad) : P.rad, cells = []; let best = 0, clank = 0; for (let j = Math.floor(cy - r - 1); j <= cy + r + 1; j++) for (let i = Math.floor(cx - r - 1); i <= cx + r + 1; i++) { const dx = i + .5 - cx, dy = j + .5 - cy, w = !gentle && P.f.wide && Math.abs(dy) < .8 ? r + .75 : r, d = Math.hypot(dx, dy); if ((d < r || Math.abs(dx) < w && Math.abs(dy) < .8) && j < R.lim && m.solid(i, j) && m.bare(i, j)) cells.push([i, j, clamp(1.15 - .45 * d / r, .45, 1)]); }
  if (!cells.length) cells.push([Math.floor(s[0]), Math.floor(s[1]), 1]); for (const [i, j, k] of cells) { const t = m.get(i, j), q = strike(R, i, j, pow * k * (R.P.s === 1 && (t === T.SOIL || t === T.RUBBLE) ? 1.7 : 1) /* 木でも、土はなぞるだけで気持ちよく崩れる */, gentle ? 'gentle' : 'pick'); if (q === -2) clank++; if (q === 1 || q === 2 || q === -2) { best = Math.max(best, q); R.act.mat = t; } } if (best < 2 && R.act.mat) R.emit('tap', { x: cx, y: cy, mat: R.act.mat, weak: clank > 0 && clank >= cells.length / 2 });
}
function sweep(R, x0, y0, x1, y1, dt, suck) { // 素早く払う：砂・わら（育つと瓦礫）をまとめて飛ばす
  const P = R.P, m = R.map, r = P.sweep + (suck ? 1.3 : 0), L = Math.hypot(x1 - x0, y1 - y0) || 1, n = Math.max(1, Math.ceil(L / .8)); R.swBudget = Math.min(5, (R.swBudget || 0) + dt * (5.5 + P.s * .55) * (P.f.swSand ? 1.3 : 1) * (suck ? 1.5 : 1)); let any = false;
  for (let k = 1; k <= n; k++) { const x = x0 + (x1 - x0) * k / n, y = y0 + (y1 - y0) * k / n; for (let j = Math.floor(y - r); j <= y + r; j++) for (let i = Math.floor(x - r); i <= x + r; i++) { if (R.swBudget < 1) break; if (j >= R.lim) continue; const t = m.get(i, j), d = Math.hypot(i + .5 - x, j + .5 - y); if (d > r) continue; const q = m.it[m.i(clamp(i, 0, W - 1), clamp(j, 0, m.h - 1))]; if (q && (suck || P.f.suckGem) && m.items[q - 1].kind === 'gem' && m.items[q - 1].st === 0) { R.freeItem(m.items[q - 1]); any = true; continue; } if (q && P.f.sweepFossil && m.items[q - 1].seen && m.items[q - 1].st === 0 && m.items[q - 1].w > 1) { R.freeItem(m.items[q - 1]); any = true; continue; } if (!(MATS[t].sweep || (t === T.RUBBLE && (suck || P.f.suckRubble)) || t === T.GAS) || !m.bare(i, j)) continue; if (MATS[t].hard * m.hpAt(y) > P.pow * 9) { R.swBudget -= .5; strike(R, i, j, P.pow * 1.4, 'sweep'); any = true; continue; } R.swBudget -= 1; R.breakTile(i, j, 'sweep'); any = true; } }
  if (any) { R.act = { id: 'sweep', x: x1, y: y1, dx: (x1 - x0) / L, dy: (y1 - y0) / L, hit: true, t: .14 }; if (P.a('bag') === 'a') R.loosen(x1, y1, dt * 5, 'sweep'); } return any; }

// ---- 溜めて離す ----
export function smash(R, x, y, c, mode, echo) {
  const P = R.P, m = R.map, S = R.stats, f = P.f, ch = { n: 0, smash: true }; if (!echo) { S.smashes++; const s = surface(R, x, y, 2.4); if (s && m.solid(Math.floor(x), Math.floor(y)) && Math.hypot(s[0] - x, s[1] - y) > 2.6) [x, y] = s; } hitCreatures(R, x, y, 2.2 + c, 3 + 3 * c);
  const disc = (X, Y, r, d, src) => { for (let j = Math.floor(Y - r); j <= Y + r; j++) for (let i = Math.floor(X - r); i <= X + r; i++) { const q = Math.hypot(i + .5 - X, j + .5 - Y); if (q < r) strike(R, i, j, d * (1.2 - .6 * q / r), src, ch); } };
  if (mode === 'blast') { const b = P.a('powder'), r = (b === 'a' ? 3.9 : b === 'b' ? 2.1 : 2.9) + c * .9; if (!echo) S.blasts++; explode(R, x, y, r, ch, b); if (f.double) R.queue.push({ t: .22, x, y: y + r * .9, src: 'blast2', r: r * .75, b }); }
  else if (mode === 'water') { R.washes.push({ x: Math.floor(x), y: Math.floor(y), n: Math.round((22 + 34 * c) * (1 + P.s * .03)), t: 0, d: 1 }); R.emit('splash', { x, y }); }
  else if (mode === 'gravity') { R.fields.push({ x, y, r: 4.2 + c * 1.6, t: 8 }); R.emit('anchor', { x, y }); if (f.fieldFirm) R.firm(x, y, 60, 6); }
  else {
    const r = 1.35 + c * 1.05 + P.big + (P.rad - 1) * .5, d = P.pow * (1.6 + 2.8 * c); disc(x, y, r, d, 'smash'); const X = Math.floor(x), Y = Math.floor(y); if (f.chargeDown) for (let k = 1; k <= 3 + 3 * c; k++) { strike(R, X, Math.floor(y + r + k - .5), d * 1.1, 'smash', ch); if (P.s > 4) strike(R, X + 1, Math.floor(y + r + k - .5), d * .8, 'smash', ch); } if (f.chargeSide) for (let k = 1; k <= 2 + 3 * c; k++) for (const q of [-1, 1]) strike(R, Math.floor(x + q * (r + k - .5)), Y, d, 'smash', ch); if (f.pierce) for (let k = 1; k <= 10; k++) for (const q of [-1, 0, 1]) strike(R, X + q, Math.floor(y + r + k), d * 1.6, 'smash', ch);
    if (f.crackPop) for (let j = Y - 6; j <= Y + 6; j++) for (let i = X - 6; i <= X + 6; i++) { if (!m.in(i, j) || Math.hypot(i - X, j - Y) > 6 || m.dmg[m.i(i, j)] < .35 || !m.solid(i, j) || (f.safeChain && fragile(R, m.i(i, j)))) continue; R.later(.06 + Math.hypot(i - X, j - Y) * .035, i, j, 'crack', m.get(i, j), ch); }
    if (f.chargeSuck) for (let j = Y - 6; j <= Y + 6; j++) for (let i = X - 6; i <= X + 6; i++) { const t = m.get(i, j), q = Math.hypot(i - X, j - Y); if (q < 4 + 2 * c && MATS[t].sweep) R.later(.05 + (6 - q) * .02, i, j, 'sweep', t, ch); }
    if (f.heavy) for (let i = X - 2; i <= X + 2; i++) for (let j = Y - 1; j > Y - 14; j--) { const t = m.get(i, j); if (m.solid(i, j) && t < T.ANCIENT && t !== T.RUBBLE && !m.it[m.i(i, j)]) { m.set(i, j, T.RUBBLE); m.dmg[m.i(i, j)] = .5; R.emit('crumb', { x: i + .5, y: j + .5, mat: T.ROCK }); } }
    if (P.rel.phase) disc(x, y + 4, 1.7, d, 'smash'); if (P.rel.pump) R.washes.push({ x: X, y: Y, n: 14, t: 0, d: 1 }); if (P.rel.sonar) R.outline(x, y, 11, 4); R.loosen(x, y, 2 + 3 * c, 'smash');
  }
  if (!echo && f.echo && mode !== 'gravity') R.queue.push({ t: .42, x, y, src: 'echo', c: c * .75, mode }); R.emit('smash', { x, y, c, mode, r: 2 + c * 2 });
}
export function explode(R, x, y, r, ch, b) { // 爆裂。広いが、ゆるむし化石も傷む
  const P = R.P, m = R.map, f = P.f, d = P.pow * 9; for (let j = Math.floor(y - r); j <= y + r; j++) for (let i = Math.floor(x - r); i <= x + r; i++) { const q = Math.hypot(i + .5 - x, j + .5 - y); if (q > r || !m.in(i, j)) continue; if ((b === 'b' || f.blastGem && m.it[m.i(i, j)] && m.items[m.it[m.i(i, j)] - 1].kind === 'gem') && fragileOrGem(R, m.i(i, j))) { const it = m.it[m.i(i, j)] ? m.items[m.it[m.i(i, j)] - 1] : null; if (it && it.st === 0 && it.kind === 'gem') R.freeItem(it); continue; } const t = m.get(i, j), w = strike(R, i, j, d * (1.25 - .7 * q / r), 'blast', ch); if (w === 1 && Math.random() < .6) crackAt(R, i, j, .4); if (f.blastChain && q > r - 1.6 && (t === T.ICE || t === T.METAL || t === T.GAS)) R.later(.08 + Math.random() * .1, i, j, 'chain', t, ch); }
  if (f.blastGem) for (const it of m.items) if (it.kind === 'gem' && it.st === 0 && Math.hypot(it.x - x, it.y - y) < r + 3.5) R.freeItem(it); R.loosen(x, y, b === 'a' ? 22 : b === 'b' ? 4 : 15, 'blast', f.blastFocus ? 0 : 5); R.emit('boom', { x, y, r }); hitCreatures(R, x, y, r + .5, 6);
}
const fragileOrGem = (R, i) => { const it = R.map.it[i] ? R.map.items[R.map.it[i] - 1] : null; return !!it && it.kind !== 'chest'; };
export function stepWash(R, dt) { // 水流：下へ下へと土や砂を流して進む
  const m = R.map, f = R.P.f; for (const w of R.washes) { w.t += dt; while (w.t > .035 && w.n > 0) { w.t -= .035; w.n--; const at = (x, y) => { const t = m.get(x, y); return y >= R.lim ? 3 : t === T.AIR ? 0 : t === T.LAVA ? 4 : MATS[t].sweep || t === T.SOIL || t === T.RUBBLE || t === T.GAS || t === T.ICE ? 1 : t === T.BEDROCK || t === T.ANCIENT ? 3 : 2; }; let to = null; for (const [a, b] of R.rng.chance(.5) ? [[0, 1], [w.d, 1], [-w.d, 1], [w.d, 0], [-w.d, 0]] : [[0, 1], [-w.d, 1], [w.d, 1], [w.d, 0]]) { const X = w.x + a, Y = w.y + b, k = at(X, Y); if (k < 2) { to = [X, Y, k]; break; } if (k === 4 && f.coolLava) { m.set(X, Y, T.RUBBLE); m.total++; R.emit('steam', { x: X, y: Y }); break; } if (k === 2 && f.waterCrack) crackAt(R, X, Y, .5); } if (!to) { if (f.waterCrack && at(w.x, w.y + 1) === 2) { strike(R, w.x, w.y + 1, R.P.pow * 5, 'water'); w.n -= 2; continue; } w.d = -w.d; w.n -= 3; continue; }
      const [X, Y, k] = to; if (k) { const t = m.get(X, Y); if (MATS[t].hard * m.hpAt(Y) > R.P.pow * 14) { strike(R, X, Y, R.P.pow * 5, 'water'); w.n--; continue; } R.breakTile(X, Y, 'water'); } w.x = X; w.y = Y; const i = m.i(X, Y); if (m.t[i] === T.AIR) m.wat[i] = Math.max(m.wat[i], 2); if (f.mud) for (const q of [-1, 1]) if (m.get(X + q, Y) === T.SOIL || m.get(X + q, Y) === T.SAND) crackAt(R, X + q, Y, .6); if (f.waterGem) for (const q of [-2, -1, 1, 2]) { const it = m.in(X + q, Y) && m.it[m.i(X + q, Y)] ? m.items[m.it[m.i(X + q, Y)] - 1] : null; if (it && it.kind === 'gem' && it.st === 0) { R.freeItem(it); it.fly = true; } } if (f.waterFirm && w.n % 6 === 0) R.firm(X, Y, 14, 1); if (w.n % 3 === 0) R.emit('drip', { x: X + .5, y: Y + .5 }); } } R.washes = R.washes.filter(w => w.n > 0); }

// ---- 毎コマ：指の動きを、なぞる・溜める・払うに分ける ----
export function stepPick(R, dt, inp) {
  const P = R.P, k = R.hand, mode = R.mode; if (R.act && (R.act.t -= dt) <= 0) R.act = null; k.cd = Math.max(0, k.cd - dt);
  if (inp.down && !k.down) { Object.assign(k, { down: true, x: inp.x, y: inp.y, ax: inp.x, ay: inp.y, still: 0, c: 0, ch: false, sp: 0, cd: Math.min(k.cd, .03) }); }
  if (!inp.down) { if (k.down) { k.down = false; if (k.ch && k.c > .3) { smash(R, k.x, k.y, clamp(k.c, 0, 1), mode === 'gentle' ? 'normal' : mode); k.cd = .12; } k.ch = false; k.c = 0; } return; }
  const dx = inp.x - k.x, dy = inp.y - k.y, d = Math.hypot(dx, dy), v = d / Math.max(dt, .001); k.sp += (Math.min(60, v) - k.sp) * Math.min(1, dt * 14); const ox = k.x, oy = k.y; k.x = inp.x; k.y = inp.y;
  if (Math.hypot(k.x - k.ax, k.y - k.ay) > .6) { k.ax = k.x; k.ay = k.y; k.still = 0; if (k.ch && k.c < .3) { k.ch = false; k.c = 0; } } else k.still += dt;
  if (mode === 'suck') { const q = d > .02 ? 0 : .01; sweep(R, ox - q, oy, k.x, k.y, dt, true); R.act = R.act || { id: 'sweep', x: k.x, y: k.y, dx: 0, dy: -1, hit: true, t: .14 }; if (k.cd <= 0) { k.cd = .3 / P.spd; hit(R, k.x, k.y, true); hitCreatures(R, k.x, k.y, 1.2, 1); } return; } // 吸引：止めていても吸い続ける
  if (!k.ch && k.still > .24 && mode !== 'gentle' && near(R, k.x, k.y)) { k.ch = true; k.c = 0; R.emit('charge', { x: k.x, y: k.y }); }
  if (k.ch) { const was = k.c; k.c = Math.min(1, k.c + dt / P.charge); if (was < 1 && k.c >= 1) R.emit('full', { x: k.x, y: k.y }); return; }
  if (k.sp > 11 && d > .02) sweep(R, ox, oy, k.x, k.y, dt); if (k.cd <= 0) { k.cd = .165 / P.spd; hit(R, k.x, k.y, mode === 'gentle'); hitCreatures(R, k.x, k.y, 1.2, 1); }
}
const near = (R, x, y) => { const m = R.map; for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) if (m.solid(Math.floor(x + i), Math.floor(y + j)) && m.get(Math.floor(x + i), Math.floor(y + j)) !== T.BEDROCK) return true; return false; };
