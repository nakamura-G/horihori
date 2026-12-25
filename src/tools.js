// 道具12種の使い心地。段階と分岐の性質はすべてここで効く
import { T, MATS, TOOLS } from './data.js';
import { W } from './terrain.js';
import { clamp } from './rng.js';
import { fits, PH } from './player.js';
import { hitCreatures, wake, worms } from './creatures.js';
const TAU = Math.PI * 2;
const angd = (a, b) => { let d = a - b; while (d > Math.PI) d -= TAU; while (d < -Math.PI) d += TAU; return d; };
export const origin = p => [p.x, p.y - .85];

// 素材ごとの得意・不得意
const K = {
  drill: { [T.SAND]: .6, [T.STRAW]: .5, [T.MUD]: .6, [T.METAL]: .7, [T.ICE]: 1.2 },
  brush: { [T.ROCK]: .3, [T.SAND]: .9, [T.STRAW]: .8, [T.ICE]: .75, [T.METAL]: .07, [T.MAGMA]: .28, [T.ABYSS]: .3, [T.ORE]: .5, [T.RUBBLE]: .7 },
  cutter: { [T.ICE]: 2.2, [T.METAL]: 2.6, [T.ANCIENT]: 13, [T.DOOR]: 13, [T.SOIL]: .55, [T.ROCK]: .75, [T.MUD]: .4, [T.ORE]: 1.2, [T.SAND]: .5, [T.MAGMA]: .8 },
  spray: { [T.SOIL]: 1, [T.SAND]: 1.6, [T.STRAW]: 1.6, [T.MUD]: 1, [T.RUBBLE]: .8 },
};
export function digPower(R, src) { let k = 1 + .2 * R.lv(src); if (R.perks.brave && R.stab <= 30) k *= 1.6; if (R.mites > 12) k *= .65; return k / (1 + .22 * (R.tier - 1) + .1 * R.gen); }
// 1マスを削る。壊れたら true
export function dig(R, x, y, pow, src) {
  const m = R.map, t = m.get(x, y); if (t === T.AIR || t === T.BEDROCK || t === T.LAVA) return false; if ((t === T.ANCIENT || t === T.DOOR) && src !== 'cutter') return false;
  const i = m.i(x, y); if (m.it[i]) { const it = m.items[m.it[i] - 1]; if (it.st === 0 && it.guard > R.time && src !== 'brush') return false; }
  m.dmg[i] += pow * ((K[src] && K[src][t]) ?? 1); if (m.dmg[i] >= MATS[t].hard) { R.breakTile(x, y, src); return true; } return false;
}
function disc(R, cx, cy, r, pow, src) { let hit = 0, mat = 0; for (let y = Math.floor(cy - r); y <= Math.floor(cy + r); y++) for (let x = Math.floor(cx - r); x <= Math.floor(cx + r); x++) { const qx = clamp(cx, x, x + 1), qy = clamp(cy, y, y + 1), d = Math.hypot(qx - cx, qy - cy); if (d > r) continue; const t = R.map.get(x, y); if (t === T.AIR || t === T.LAVA) continue; hit++; if (!mat || d < .1) mat = t; dig(R, x, y, pow * (1.15 - .4 * d / r), src); } return [hit, mat]; }
export function ray(R, x, y, a, max, step = .2) { const dx = Math.cos(a), dy = Math.sin(a); for (let d = .3; d < max; d += step) { const X = Math.floor(x + dx * d), Y = Math.floor(y + dy * d); if (R.map.solid(X, Y)) return { d, x: X, y: Y, t: R.map.get(X, Y) }; } return { d: max, x: Math.floor(x + dx * max), y: Math.floor(y + dy * max), t: T.AIR }; }

export function stepTool(R, dt, press) { // press=押した瞬間
  const p = R.p, id = R.tool(), [ox, oy] = origin(p), a = Math.atan2(p.ay, p.ax), dx = Math.cos(a), dy = Math.sin(a); R.act = null; p.slow = 0;
  if (!p.using || p.stun > 0 || p.build > 0) { p.res = Math.max(0, p.res - dt * 1.2); return; }
  const lv = R.lv(id), br = R.br(id), wide = R.perks.wide ? .35 : 0, map = R.map;
  if (id === 'drill') {
    const r = (lv >= 1 && br !== 'b' ? 1.12 : .82) + wide, res = lv >= 2 ? 1 + p.res : 1, tx = ox + dx * 1.15, ty = oy + dy * 1.15;
    const [hit, mat] = disc(R, tx, ty, r, 5.4 * dt * digPower(R, 'drill') * res, 'drill'); if (hit) { if (mat === p.resMat) p.res = Math.min(1.3, p.res + dt * .45); else { p.res = 0; p.resMat = mat; } } else p.res = Math.max(0, p.res - dt);
    R.act = { id, hit, mat, x: tx + dx * .4, y: ty + dy * .4 }; hitCreatures(R, tx, ty, r + .3, 5 * dt, 'drill');
    if (br === 'a' && p.dash > 0 && !p.spun) { p.spun = true; R.addStab(-2, 'drill'); for (let k = 0; k < 5; k++) disc(R, ox + p.dx * (1 + k), oy + .1, 1.05, 9, 'drill'); R.emit('boom', { x: ox + p.dx * 3, y: oy, r: 1.5, quiet: true }); } if (p.dash <= 0) p.spun = false;
  } else if (id === 'vacuum') {
    const L = (lv >= 1 ? 5.4 : 4.1) + wide * 2, H = lv >= 1 ? .72 : .52; if (lv >= 1) p.slow = .6; p.suck = (p.suck || 0) + dt * (lv >= 1 ? 26 : 19) * (br === 'b' ? .75 : 1) * (R.mites > 12 ? .65 : 1); const list = [];
    for (let y = Math.floor(oy - L); y <= oy + L; y++) for (let x = Math.floor(ox - L); x <= ox + L; x++) {
      const t = map.get(x, y); if (!t) continue; const ok = MATS[t].vac > 0 || (lv >= 1 && t === T.RUBBLE) || (br === 'a' && (t === T.ORE || t === T.MUD)); const itm = br === 'a' && map.in(x, y) && map.it[map.i(x, y)] ? map.items[map.it[map.i(x, y)] - 1] : null; if (!ok && !(itm && itm.st === 0 && itm.kind === 'gem')) continue;
      const cx = x + .5 - ox, cy = y + .5 - oy, d = Math.hypot(cx, cy); if (d > L || (d > 1.4 && Math.abs(angd(Math.atan2(cy, cx), a)) > H)) continue;
      if (map.solid(x - 1, y) && map.solid(x + 1, y) && map.solid(x, y - 1) && map.solid(x, y + 1)) continue; const q = ray(R, ox, oy, Math.atan2(cy, cx), d); if (q.d < d - 1.5) continue; list.push([d, x, y, t]);
    }
    list.sort((q, w) => q[0] - w[0]); let n = 0; for (const [, x, y, t] of list) { const c = t === T.SAND || t === T.STRAW ? 1 : t === T.GAS ? 2 : 3; if (p.suck < c) break; p.suck -= c; R.breakTile(x, y, 'vacuum'); R.emit('suck', { x: x + .5, y: y + .5, mat: t }); n++; } if (!list.length) p.suck = Math.min(p.suck, 1);
    if (br === 'a') R.addStab(-.45 * dt, 'vacuum'); R.act = { id, hit: list.length, n, x: ox + dx, y: oy + dy, L, H };
    for (const it of R.live) { const d = Math.hypot(it.px - ox, it.py - oy); if (d < L + 1 && (d < 1.5 || Math.abs(angd(Math.atan2(it.py - oy, it.px - ox), a)) < H + .15)) { it.vx += (ox - it.px) / d * 60 * dt; it.vy += (oy - it.py) / d * 75 * dt; } }
    for (const c of R.creatures) if (c.kind === 'mite' && Math.hypot(c.x - ox, c.y - oy) < L && Math.abs(angd(Math.atan2(c.y - oy, c.x - ox), a)) < H + .3) { c.dead = true; R.emit('suck', { x: c.x, y: c.y, mat: 0 }); R.haul.gems += 3 * R.tier; } hitCreatures(R, ox + dx * 1.6, oy + dy * 1.6, .8, 0, 'vacuum');
  } else if (id === 'brush') {
    const r = (lv >= 1 ? 1.2 : .78) + wide, tx = ox + dx * 1.15, ty = oy + dy * 1.15; let pow = 3.7 * dt * digPower(R, 'brush') * (br === 'b' ? 2 : 1) * (br === 'a' ? .85 : 1); const [hit, mat] = disc(R, tx, ty, r, pow * (lv >= 1 && (R.map.get(Math.floor(tx), Math.floor(ty)) === T.ROCK) ? .7 : 1), 'brush');
    if (br === 'a' && hit) for (const it of map.items) if (it.st === 0 && !it.free && Math.hypot(it.x + it.w / 2 - tx, it.y + it.h / 2 - ty) < 5.5) it.glow = R.time + 3;
    if (lv >= 2 && !hit) { const f = R.finds.filter(q => q.integ < (br === 'b' ? 92 : 100)).pop(); if (f) { p.slow = .01; f.integ = Math.min(br === 'b' ? 92 : 100, f.integ + 14 * dt); R.polish = f; } }
    R.act = { id, hit, mat, x: tx, y: ty }; hitCreatures(R, tx, ty, r, .8 * dt, 'brush');
  } else if (id === 'cutter') {
    if (lv >= 1) { p.ca = p.ca ?? a; p.ca += clamp(angd(a, p.ca), -4.2 * dt, 4.2 * dt); } else p.ca = a; const L = (lv >= 1 ? 9 : 5.2) * (br === 'a' ? .5 : 1), beams = br === 'a' ? [-.3, 0, .3] : [0]; const ends = [];
    for (const o of beams) { const q = ray(R, ox, oy, p.ca + o, L); ends.push([ox + Math.cos(p.ca + o) * q.d, oy + Math.sin(p.ca + o) * q.d]); if (q.t) { const pw = 7 * dt * digPower(R, 'cutter') * (br === 'b' ? .7 : 1); if (br !== 'b' && (q.t === T.STRAW || q.t === T.GAS)) R.ignite(q.x, q.y); else for (const [X, Y] of [[q.x, q.y], [q.x + (Math.abs(Math.cos(p.ca)) < .7 ? 1 : 0), q.y + (Math.abs(Math.cos(p.ca)) >= .7 ? 1 : 0)], [q.x - (Math.abs(Math.cos(p.ca)) < .7 ? 1 : 0), q.y - (Math.abs(Math.cos(p.ca)) >= .7 ? 1 : 0)]]) dig(R, X, Y, pw, 'cutter'); } for (let d = .5; d < q.d; d += .8) hitCreatures(R, ox + Math.cos(p.ca + o) * d, oy + Math.sin(p.ca + o) * d, .2, 2.6 * dt * .8, 'cutter'); }
    R.act = { id, hit: 1, ends, x: ends[0][0], y: ends[0][1] };
  } else if (id === 'magnet') {
    const L = (lv >= 1 ? 8 : 5.2) * (br === 'a' ? .85 : 1); p.mag = (p.mag || 0) + dt * 5; R.act = { id, hit: 1, x: ox, y: oy, L }; const c = []; const inC = (X, Y) => { const d = Math.hypot(X - ox, Y - oy); return d < L && (d < 1.6 || Math.abs(angd(Math.atan2(Y - oy, X - ox), a)) < .62) ? d : 0; };
    for (const it of map.items) if (it.st === 0 && !it.free && (it.kind === 'gem' || it.kind === 'coin' || (br === 'b' && ['part', 'relic', 'chest'].includes(it.kind)))) { const d = inC(it.x + .5, it.y + .5); if (d) c.push([d, it]); }
    for (let y = Math.floor(oy - L); y <= oy + L; y++) for (let x = Math.floor(ox - L); x <= ox + L; x++) { const t = map.get(x, y); if ((t === T.METAL || t === T.ORE) && !map.it[map.i(x, y)]) { const d = inC(x + .5, y + .5); if (d) c.push([d + (t === T.METAL ? 1.5 : 0), null, x, y]); } }
    c.sort((q, w) => q[0] - w[0]); while (p.mag >= 1 && c.length) { p.mag -= 1; const [, it, x, y] = c.shift(); if (it) R.freeItem(it); else { const t0 = map.get(x, y); R.breakTile(x, y, 'magnet'); if (lv >= 2) R.veinChain(x, y, t0); } } p.mag = Math.min(p.mag, 1);
    for (const it of R.live) { const d = Math.hypot(it.px - ox, it.py - oy); if (d < L + 1) { it.vx += (ox - it.px) / d * 70 * dt; it.vy += (oy - it.py) / d * 80 * dt; } }
    for (const g of R.creatures) { const d = Math.hypot(g.x - ox, g.y - oy); if (g.kind === 'guardian' && d < (br === 'b' ? 999 : lv >= 1 ? 16 : 8)) wake(R, g); if (br === 'a' && d < 6 && d > .1) { g.x += (g.x - ox) / d * 9 * dt; g.y += (g.y - oy) / d * 5 * dt; } }
    if (br === 'a') for (let y = -3; y <= 2; y++) for (let x = -4; x <= 4; x++) if (map.get(Math.floor(ox + x), Math.floor(oy + y)) === T.RUBBLE && Math.random() < dt * 5) R.breakTile(Math.floor(ox + x), Math.floor(oy + y), 'magnet');
  } else if (id === 'pump') pump(R, dt, press, p, ox, oy, a, dx, dy, lv, br);
  // ---- 押した瞬間だけ働く道具 ----
  if (!press) return;
  if (id === 'bomb') { if (R.bombN > 0 && R.bombCd <= 0) { R.bombN--; R.bombCd = .35; R.stats.bombs++; R.bombs.push({ x: ox + dx * .6, y: oy + dy * .6, vx: dx * 13 + p.vx * .4, vy: dy * 13 - 1.5, t: 1.15, a, kind: br === 'a' ? 'line' : br === 'b' ? 'freeze' : 'n', r: lv >= 1 ? 3.5 : 2.6, chain: lv >= 2 }); R.emit('throw', { x: ox, y: oy }); } else R.emit('empty', {}); }
  else if (id === 'phase') phase(R, p, ox, oy, a, lv, br);
  else if (id === 'pillar') R.buildPillar();
  else if (id === 'anchor') { if (R.cd.anchor > 0) return R.emit('empty', {}); R.cd.anchor = 20 + (lv >= 1 ? 6 : 0); R.fields.push({ x: p.x, y: p.y - .8, r: lv >= 1 ? 8 : 5.2, t: lv >= 2 ? 6 : 8, lv, br }); R.emit('anchor', { x: p.x, y: p.y }); }
  else if (id === 'sonar') { if (R.cd.sonar > 0) return R.emit('empty', {}); R.cd.sonar = 6 + (lv >= 1 ? 3 : 0); const r = (lv >= 1 ? 25 : 15) * (br === 'b' ? .75 : 1); R.sonar = { x: ox, y: oy, r, t: lv >= 2 ? 4.5 : 6.5, t0: R.time, kinds: lv >= 2 }; R.emit('sonar', { x: ox, y: oy, r }); R.lure = 3; if (!R.tutorial && R.rng.chance(.3) && !R.creatures.some(c => c.kind === 'worm')) worms(R);
    if (br === 'a') { R.addStab(-1.5, 'sonar'); for (let y = -5; y <= 5; y++) for (let x = -5; x <= 5; x++) if (x * x + y * y < 26) { const X = Math.floor(ox + x), Y = Math.floor(oy + y), t = map.get(X, Y); if (t === T.RUBBLE || t === T.ICE) R.later(.02 * Math.hypot(x, y) * 2, X, Y, 'sonar', t); } } if (br === 'b') for (const c of R.creatures) if (Math.hypot(c.x - ox, c.y - oy) < r) c.sleep = 8; }
  else if (id === 'detector') { if (R.cd.ping > 0) return; R.cd.ping = 1.2; R.scan(); R.ping = R.time; for (const q of R.targets) { const it = q.it; if (it && Math.hypot(it.x - ox, it.y - oy) < 8) it.glow = R.time + 2.5; } R.emit('ping', { x: ox, y: oy, n: R.targets.length }); }
}

function phase(R, p, ox, oy, a, lv, br) {
  if (R.cd.phase > 0) return R.emit('empty', {}); const L = lv >= 1 ? 8 : 4.8, m = R.map, dx = Math.cos(a), dy = Math.sin(a); let best = 0;
  for (let d = L; d > 1; d -= .25) if (fits(m, p.x + dx * d, p.y + dy * d)) { best = d; break; }
  let carve = false; if (best < 1.5) { for (let d = L; d > 1.4; d -= .5) { const X = p.x + dx * d, Y = p.y + dy * d; let ok = true; for (let y = Math.floor(Y - PH); y <= Math.floor(Y - .01); y++) for (const x of [Math.floor(X - .35), Math.floor(X + .34)]) { const t = m.get(x, y); if (t === T.BEDROCK || t === T.ANCIENT || t === T.DOOR) ok = false; } if (ok) { best = d; carve = true; break; } } } if (!best) return R.emit('empty', {});
  R.cd.phase = (1.3 + (lv >= 2 ? .5 : 0)) * (br === 'b' ? 1.6 : 1); let cost = 3.5 + (lv >= 1 ? Math.max(0, best - 4.8) * .5 : 0); if (br === 'a') cost *= 1.5; if (br === 'b') cost /= 3; R.addStab(-cost, 'phase'); const x0 = p.x, y0 = p.y, nx = p.x + dx * best, ny = p.y + dy * best;
  if (lv >= 2) for (const it of m.items) if (it.st === 0 && !it.free) { const ix = it.x + it.w / 2 - x0, iy = it.y + it.h / 2 - (y0 - .8), al = ix * dx + iy * dy; if (al > 0 && al < best + .6 && Math.abs(-ix * dy + iy * dx) < 1.4) R.freeItem(it); }
  if (br === 'a') for (let d = 0; d <= best; d += .4) for (let k = 0; k < 2; k++) dig(R, Math.floor(x0 + dx * d), Math.floor(y0 - .3 - k + dy * d), 999, 'phase');
  if (carve) for (let y = Math.floor(ny - PH); y <= Math.floor(ny - .01); y++) for (const x of [Math.floor(nx - .35), Math.floor(nx + .34)]) if (m.solid(x, y)) R.breakTile(x, y, 'phase');
  p.x = nx; p.y = ny; p.vx = dx * 3; p.vy = Math.min(0, dy * 5) - 1; p.inv = .4; R.emit('phase', { x: x0, y: y0 - .8, x2: nx, y2: ny - .8 }); hitCreatures(R, nx, ny - .8, 1.3, 3, 'phase');
}

function pump(R, dt, press, p, ox, oy, a, dx, dy, lv, br) {
  const m = R.map, max = lv >= 1 ? 480 : 160, L = 5.6; const cells = [], mud = [];
  for (let y = Math.floor(oy - L); y <= oy + L; y++) for (let x = Math.floor(ox - L); x <= ox + L; x++) { const w = m.water(x, y), t = m.get(x, y); if (!w && t !== T.MUD) continue; const cx = x + .5 - ox, cy = y + .5 - oy, d = Math.hypot(cx, cy); if (d > L || (d > 1.8 && Math.abs(angd(Math.atan2(cy, cx), a)) > .7)) continue; (w ? cells : mud).push([d, x, y]); }
  if (press || !p.pmode) p.pmode = (cells.length || mud.length) && R.tank < max - 4 ? 'in' : 'out'; if (lv >= 1) p.slow = 1 - .35 * R.tank / max;
  if (p.pmode === 'in') { let n = Math.ceil(95 * dt), got = 0; cells.sort((q, w) => q[0] - w[0]); for (const [, x, y] of cells) { if (n <= 0 || R.tank >= max) break; const i = m.i(x, y), q = Math.min(n, m.wat[i]); m.wat[i] -= q; n -= q; got += q; } R.tank += got; R.drainU = (R.drainU || 0) + got; while (R.drainU >= 8) { R.drainU -= 8; R.stats.drain++; } if (mud.length && Math.random() < dt * 7) { const [, x, y] = mud[Math.floor(Math.random() * mud.length)]; m.set(x, y, T.SOIL); R.emit('dry', { x: x + .5, y: y + .5 }); } if (R.map.layerAt(p.y) === 'sand' || m.get(Math.floor(ox + dx * 2), Math.floor(oy + dy * 2)) === T.SAND) R.murk = Math.min(1, R.murk + dt * .8); if (R.tank >= max) p.pmode = 'full'; R.act = { id: 'pump', mode: 'in', hit: got, x: ox + dx, y: oy + dy }; }
  else if (p.pmode === 'out' && R.tank > 0) { const q = ray(R, ox, oy, a, 6.5), use = Math.min(R.tank, Math.ceil((br === 'a' ? 90 : 55) * dt)); R.tank -= use; const X = Math.floor(ox + dx * Math.max(.5, q.d - .5)), Y = Math.floor(oy + dy * Math.max(.5, q.d - .5)); if (m.in(X, Y) && !m.solid(X, Y)) { const i = m.i(X, Y); if (m.t[i] === T.LAVA) { if (lv >= 2) { m.set(X, Y, T.ROCK); R.emit('steam', { x: X, y: Y }); R.murk = Math.min(1, R.murk + .2); } } else m.wat[i] = Math.min(8, m.wat[i] + Math.ceil(use * .7)); }
    if (lv >= 2) for (let k = -1; k <= 1; k++) for (let j = -1; j <= 1; j++) { const t = m.get(q.x + k, q.y + j); if ((t === T.MAGMA && Math.random() < dt * 5) || t === T.LAVA) { m.set(q.x + k, q.y + j, T.ROCK); R.emit('steam', { x: q.x + k, y: q.y + j }); R.murk = Math.min(1, R.murk + .1); } } if (br === 'a' && q.t) disc(R, ox + dx * q.d, oy + dy * q.d, 1, 6.5 * dt * digPower(R, 'pump'), 'spray'); if (q.t === T.SAND) R.murk = Math.min(1, R.murk + dt); hitCreatures(R, ox + dx * 2.5, oy + dy * 2.5, 1.2, .7 * dt, 'pump'); R.act = { id: 'pump', mode: 'out', hit: 1, len: q.d, x: ox + dx * q.d, y: oy + dy * q.d }; }
  else R.act = { id: 'pump', mode: 'idle', hit: 0, x: ox, y: oy };
}

export function explode(R, b) { // kind: n=ふつう line=前へ freeze=凍らせる gas=ガス big=大発破 mini=置き土産
  const m = R.map, r = b.r, pow = { n: 7, line: 7, freeze: 2.2, gas: 5, big: 12, mini: 2.4 }[b.kind]; let n = 0; R.emit('boom', { x: b.x, y: b.y, r, kind: b.kind });
  const cells = []; if (b.kind === 'line') { for (let d = -1; d < 9; d += .5) for (let k = -1; k <= 1; k++) cells.push([Math.floor(b.x + Math.cos(b.a) * d - Math.sin(b.a) * k * .8), Math.floor(b.y + Math.sin(b.a) * d + Math.cos(b.a) * k * .8), .7]); } else for (let y = Math.floor(b.y - r); y <= b.y + r; y++) for (let x = Math.floor(b.x - r); x <= b.x + r; x++) { const d = Math.hypot(x + .5 - b.x, y + .5 - b.y); if (d <= r) cells.push([x, y, 1.5 - d / r]); }
  const seen = new Set(); for (const [x, y, k] of cells) { const key = y * W + x; if (seen.has(key) || !m.in(x, y)) continue; seen.add(key); const t = m.get(x, y);
    if (b.kind === 'freeze') { if (t === T.LAVA) { m.set(x, y, T.ROCK); continue; } if (!t && m.wat[key]) { m.set(x, y, T.ICE); continue; } if (t === T.ICE) continue; }
    if (t === T.STRAW && b.kind !== 'freeze' && Math.random() < .4) { R.ignite(x, y); continue; } if (t === T.GAS) { R.later(.12, x, y, 'gas', t); continue; } if (b.chain && (t === T.RUBBLE || t === T.ICE || t === T.ORE)) { R.chainFrom(x, y, t, .05); n++; continue; }
    if (dig(R, x, y, pow * k / (1 + .2 * (R.tier - 1)), b.kind === 'line' ? 'line' : 'bomb')) n++; }
  const c0 = { n: 4.2, line: 3.8, freeze: 2, gas: 6, big: 7, mini: .6 }[b.kind]; R.addStab(-c0 * (r > 3 && b.kind === 'n' ? 1.4 : 1), 'bomb'); hitCreatures(R, b.x, b.y, r, b.kind === 'mini' ? 1.5 : 5, 'bomb'); if (b.kind !== 'mini' && b.kind !== 'freeze') R.burnBales(b.x, b.y, r + 2);
  const p = R.p, d = Math.hypot(p.x - b.x, p.y - .8 - b.y); if (d < r + .4 && b.kind !== 'mini') { p.vx = (p.x - b.x) / (d || 1) * 14; p.vy = -9; p.stun = .25; if (b.kind === 'gas' && p.inv <= 0) R.hurt(4, Math.sign(p.x - b.x) || 1, 'gas'); }
  return n;
}
