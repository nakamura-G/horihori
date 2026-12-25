// 道具11種の使い心地。分岐の性質もすべてここで効く
import { T, MATS } from './data.js';
import { W } from './terrain.js';
import { clamp } from './rng.js';
import { fits, PH } from './player.js';
import { hitCreatures, worms } from './creatures.js';
const TAU = Math.PI * 2;
const angd = (a, b) => { let d = a - b; while (d > Math.PI) d -= TAU; while (d < -Math.PI) d += TAU; return d; };
export const origin = p => [p.x, p.y - .85];

// 素材ごとの得意・不得意
const K = {
  drill: { [T.SAND]: .6, [T.STRAW]: .5, [T.METAL]: .9, [T.ICE]: 1.2 },
  brush: { [T.ROCK]: .3, [T.SAND]: .9, [T.STRAW]: .8, [T.ICE]: .75, [T.METAL]: .16, [T.RUBBLE]: .7 },
  cutter: { [T.ICE]: 2.4, [T.METAL]: 2.8, [T.ANCIENT]: 13, [T.DOOR]: 13, [T.SOIL]: .55, [T.ROCK]: .8, [T.SAND]: .5 },
  spray: { [T.SOIL]: 1, [T.SAND]: 1.7, [T.STRAW]: 1.6, [T.RUBBLE]: .8, [T.ROCK]: .12 },
};
export function digPower(R) { return 1.08 / (1 + .2 * (R.tier - 1)); }
// 1マスを削る。壊れたら true
export function dig(R, x, y, pow, src) {
  const m = R.map, t = m.get(x, y); if (t === T.AIR || t === T.BEDROCK || t === T.LAVA) return false; if ((t === T.ANCIENT || t === T.DOOR) && src !== 'cutter') return false;
  const i = m.i(x, y); if (m.it[i]) { const it = m.items[m.it[i] - 1]; if (it.st === 0 && it.guard > R.time && src !== 'brush') return false; }
  let k = (K[src] && K[src][t]) ?? 1; if (src === 'drill' && R.br('drill') === 'a') k *= t === T.ROCK || t === T.METAL ? 2.3 : .8;
  m.dmg[i] += pow * k; if (m.dmg[i] >= MATS[t].hard) { R.breakTile(x, y, src); return true; } return false;
}
function disc(R, cx, cy, r, pow, src) { let hit = 0, mat = 0; for (let y = Math.floor(cy - r); y <= Math.floor(cy + r); y++) for (let x = Math.floor(cx - r); x <= Math.floor(cx + r); x++) { const qx = clamp(cx, x, x + 1), qy = clamp(cy, y, y + 1), d = Math.hypot(qx - cx, qy - cy); if (d > r) continue; const t = R.map.get(x, y); if (t === T.AIR || t === T.LAVA) continue; hit++; if (!mat || d < .1) mat = t; dig(R, x, y, pow * (1.15 - .4 * d / r), src); } return [hit, mat]; }
export function ray(R, x, y, a, max, step = .2) { const dx = Math.cos(a), dy = Math.sin(a); for (let d = .3; d < max; d += step) { const X = Math.floor(x + dx * d), Y = Math.floor(y + dy * d); if (R.map.solid(X, Y)) return { d, x: X, y: Y, t: R.map.get(X, Y) }; } return { d: max, x: Math.floor(x + dx * max), y: Math.floor(y + dy * max), t: T.AIR }; }

export function stepTool(R, dt, press) { // press=押した瞬間
  const p = R.p, id = R.tool(), [ox, oy] = origin(p), a = Math.atan2(p.ay, p.ax), dx = Math.cos(a), dy = Math.sin(a); R.act = null; p.slow = 0;
  if (!p.using || p.stun > 0 || p.build > 0) return;
  const br = R.br(id), map = R.map, pw = digPower(R);
  if (id === 'drill') {
    const r = .98, tx = ox + dx * 1.15, ty = oy + dy * 1.15, [hit, mat] = disc(R, tx, ty, r, 5.4 * dt * pw, 'drill'); R.act = { id, hit, mat, x: tx + dx * .4, y: ty + dy * .4 }; hitCreatures(R, tx, ty, r + .3, 5 * dt, 'drill');
  } else if (id === 'vacuum') {
    const wide = br === 'a', L = wide ? 6.2 : 4.6, H = wide ? .85 : .6; if (wide) p.slow = .55; p.suck = (p.suck || 0) + dt * (wide ? 30 : 21); const list = [];
    for (let y = Math.floor(oy - L); y <= oy + L; y++) for (let x = Math.floor(ox - L); x <= ox + L; x++) {
      const t = map.get(x, y); if (!t || !(MATS[t].vac > 0 || (wide && t === T.RUBBLE))) continue; const cx = x + .5 - ox, cy = y + .5 - oy, d = Math.hypot(cx, cy); if (d > L || (d > 1.4 && Math.abs(angd(Math.atan2(cy, cx), a)) > H)) continue;
      if (map.solid(x - 1, y) && map.solid(x + 1, y) && map.solid(x, y - 1) && map.solid(x, y + 1)) continue; const q = ray(R, ox, oy, Math.atan2(cy, cx), d); if (q.d < d - 1.5) continue; list.push([d, x, y, t]);
    }
    list.sort((q, w) => q[0] - w[0]); let n = 0; for (const [, x, y, t] of list) { const c = t === T.SAND || t === T.STRAW ? 1 : 2; if (p.suck < c) break; p.suck -= c; R.breakTile(x, y, 'vacuum'); R.emit('suck', { x: x + .5, y: y + .5, mat: t }); n++; } if (!list.length) p.suck = Math.min(p.suck, 1);
    R.act = { id, hit: list.length, n, x: ox + dx, y: oy + dy, L, H };
    for (const it of R.live) { const d = Math.hypot(it.px - ox, it.py - oy); if (d < L + 1 && (d < 1.5 || Math.abs(angd(Math.atan2(it.py - oy, it.px - ox), a)) < H + .15)) { it.vx += (ox - it.px) / d * 60 * dt; it.vy += (oy - it.py) / d * 75 * dt; } } hitCreatures(R, ox + dx * 1.6, oy + dy * 1.6, .8, 0, 'vacuum');
  } else if (id === 'brush') {
    const r = br === 'b' ? 1.2 : .85, tx = ox + dx * 1.15, ty = oy + dy * 1.15, [hit, mat] = disc(R, tx, ty, r, 3.7 * dt * pw * (br === 'b' ? 2.2 : br === 'a' ? .85 : 1), 'brush');
    if (br === 'a') { if (hit) { for (const it of map.items) if (it.st === 0 && !it.free && Math.hypot(it.x + it.w / 2 - tx, it.y + it.h / 2 - ty) < 5.5) it.glow = R.time + 3; } else { const f = R.allFinds().filter(q => q.integ < 100).pop(); if (f) { p.slow = .01; f.integ = Math.min(100, f.integ + 14 * dt); R.polish = f; } } }
    R.act = { id, hit, mat, x: tx, y: ty }; hitCreatures(R, tx, ty, r, .8 * dt, 'brush');
  } else if (id === 'cutter') {
    const q = ray(R, ox, oy, a, 7.5), ends = [[ox + dx * q.d, oy + dy * q.d]]; if (q.t) { const k = 7 * dt * pw, v = Math.abs(dx) < .7; if (q.t === T.STRAW || q.t === T.GAS) R.ignite(q.x, q.y); else for (const o of [0, 1, -1]) dig(R, q.x + (v ? o : 0), q.y + (v ? 0 : o), k, 'cutter'); } for (let d = .5; d < q.d; d += .8) hitCreatures(R, ox + dx * d, oy + dy * d, .2, 2.2 * dt, 'cutter');
    R.act = { id, hit: 1, ends, x: ends[0][0], y: ends[0][1] };
  } else if (id === 'pump') pump(R, dt, press, p, ox, oy, a, dx, dy, pw);
  // ---- 押した瞬間だけ働く道具 ----
  if (!press) return;
  if (id === 'bomb') { if (R.bombN > 0 && R.bombCd <= 0) { R.bombN--; R.bombCd = .35; R.stats.bombs++; R.bombs.push({ x: ox + dx * .6, y: oy + dy * .6, vx: dx * 13 + p.vx * .4, vy: dy * 13 - 1.5, t: 1.15, kind: br === 'b' ? 'small' : 'n', r: br === 'a' ? 3.7 : br === 'b' ? 1.9 : 2.7, chain: br === 'a' }); R.emit('throw', { x: ox, y: oy }); } else R.emit('empty', {}); }
  else if (id === 'phase') phase(R, p, ox, oy, a);
  else if (id === 'pillar') R.buildPillar();
  else if (id === 'anchor') { if (R.cd.anchor > 0) return R.emit('empty', {}); R.cd.anchor = 18; R.fields.push({ x: p.x, y: p.y - .8, r: 7, t: 8 }); R.emit('anchor', { x: p.x, y: p.y }); }
  else if (id === 'sonar') { if (R.cd.sonar > 0) return R.emit('empty', {}); R.cd.sonar = 7; const r = 20; R.sonar = { x: ox, y: oy, r, t: 6.5, t0: R.time, items: true }; R.emit('sonar', { x: ox, y: oy, r }); R.lure = 3; if (!R.tutorial && R.rng.chance(.25) && !R.creatures.some(c => c.kind === 'worm')) worms(R); }
  else if (id === 'detector') { if (R.cd.ping > 0) return; R.cd.ping = 1.5; R.scan(); R.ping = R.time; for (const q of R.targets) if (Math.hypot(q.it.x - ox, q.it.y - oy) < 8) q.it.glow = R.time + 2.5; if (br === 'b') R.sonar = { x: ox, y: oy, r: 13, t: 5, t0: R.time, items: false }; R.emit('ping', { x: ox, y: oy, n: R.targets.length }); }
}

function phase(R, p, ox, oy, a) {
  if (R.cd.phase > 0) return R.emit('empty', {}); const L = 6, m = R.map, dx = Math.cos(a), dy = Math.sin(a); let best = 0;
  for (let d = L; d > 1; d -= .25) if (fits(m, p.x + dx * d, p.y + dy * d)) { best = d; break; }
  let carve = false; if (best < 1.5) { for (let d = L; d > 1.4; d -= .5) { const X = p.x + dx * d, Y = p.y + dy * d; let ok = true; for (let y = Math.floor(Y - PH); y <= Math.floor(Y - .01); y++) for (const x of [Math.floor(X - .35), Math.floor(X + .34)]) { const t = m.get(x, y); if (t === T.BEDROCK || t === T.ANCIENT || t === T.DOOR) ok = false; } if (ok) { best = d; carve = true; break; } } } if (!best) return R.emit('empty', {});
  R.cd.phase = 1.4; const x0 = p.x, y0 = p.y, nx = p.x + dx * best, ny = p.y + dy * best;
  if (carve) for (let y = Math.floor(ny - PH); y <= Math.floor(ny - .01); y++) for (const x of [Math.floor(nx - .35), Math.floor(nx + .34)]) if (m.solid(x, y)) R.breakTile(x, y, 'phase');
  p.x = nx; p.y = ny; p.vx = dx * 3; p.vy = Math.min(0, dy * 5) - 1; p.inv = .4; R.loosen(nx, ny - 1, 20, 'phase'); R.emit('phase', { x: x0, y: y0 - .8, x2: nx, y2: ny - .8 }); hitCreatures(R, nx, ny - .8, 1.3, 3, 'phase');
}

function pump(R, dt, press, p, ox, oy, a, dx, dy, pw) {
  const m = R.map, max = 320, L = 5.8, cells = []; for (let y = Math.floor(oy - L); y <= oy + L; y++) for (let x = Math.floor(ox - L); x <= ox + L; x++) { if (!m.water(x, y)) continue; const cx = x + .5 - ox, cy = y + .5 - oy, d = Math.hypot(cx, cy); if (d > L || (d > 1.8 && Math.abs(angd(Math.atan2(cy, cx), a)) > .7)) continue; cells.push([d, x, y]); }
  if (press || !p.pmode) p.pmode = cells.length && R.tank < max - 4 ? 'in' : 'out';
  if (p.pmode === 'in') { let n = Math.ceil(110 * dt), got = 0; cells.sort((q, w) => q[0] - w[0]); for (const [, x, y] of cells) { if (n <= 0 || R.tank >= max) break; const i = m.i(x, y), q = Math.min(n, m.wat[i]); m.wat[i] -= q; n -= q; got += q; } R.tank += got; R.drainU = (R.drainU || 0) + got; while (R.drainU >= 8) { R.drainU -= 8; R.stats.drain++; } if (R.tank >= max) p.pmode = 'full'; for (const it of R.live) { const d = Math.hypot(it.px - ox, it.py - oy); if (d < 10 && m.water(Math.floor(it.px), Math.floor(it.py)) > 2) { it.vx += (ox - it.px) / d * 40 * dt; it.vy += (oy - it.py) / d * 30 * dt; } } R.act = { id: 'pump', mode: 'in', hit: got, x: ox + dx, y: oy + dy }; }
  else if (p.pmode === 'out' && R.tank > 0) { const q = ray(R, ox, oy, a, 6.5), use = Math.min(R.tank, Math.ceil(60 * dt)); R.tank -= use; const X = Math.floor(ox + dx * Math.max(.5, q.d - .5)), Y = Math.floor(oy + dy * Math.max(.5, q.d - .5)); if (m.in(X, Y) && !m.solid(X, Y)) { const i = m.i(X, Y); if (m.t[i] !== T.LAVA) m.wat[i] = Math.min(8, m.wat[i] + Math.ceil(use * .5)); }
    for (let k = -1; k <= 1; k++) for (let j = -1; j <= 1; j++) for (const [bx, by] of [[X, Y], [q.x, q.y]]) if (m.get(bx + k, by + j) === T.LAVA) { m.set(bx + k, by + j, T.ROCK); R.emit('steam', { x: bx + k, y: by + j }); } if (q.t) disc(R, ox + dx * q.d, oy + dy * q.d, 1, 6 * dt * pw, 'spray'); if (q.t === T.SAND) R.murk = Math.min(1, R.murk + dt); hitCreatures(R, ox + dx * 2.5, oy + dy * 2.5, 1.2, .7 * dt, 'pump'); R.act = { id: 'pump', mode: 'out', hit: 1, len: q.d, x: ox + dx * q.d, y: oy + dy * q.d }; }
  else R.act = { id: 'pump', mode: 'idle', hit: 0, x: ox, y: oy };
}

export function explode(R, b) { // kind: n=ふつう small=小爆破 gas=ガス puff=連なるガス
  const m = R.map, r = b.r, pow = { n: 7, small: 7, gas: 5, puff: 2.4 }[b.kind]; let n = 0; R.emit('boom', { x: b.x, y: b.y, r, kind: b.kind, quiet: b.kind === 'puff' });
  for (let y = Math.floor(b.y - r); y <= b.y + r; y++) for (let x = Math.floor(b.x - r); x <= b.x + r; x++) { const d = Math.hypot(x + .5 - b.x, y + .5 - b.y); if (d > r || !m.in(x, y)) continue; const t = m.get(x, y);
    if (t === T.STRAW && R.rng.chance(.4)) { R.ignite(x, y); continue; } if (t === T.GAS) { R.later(.12, x, y, 'gas', t); continue; } if (b.chain && (t === T.RUBBLE || t === T.ICE || t === T.METAL)) { R.chainFrom(x, y, t, .05); n++; continue; }
    if (dig(R, x, y, pow * (1.5 - d / r) * digPower(R), b.kind === 'small' ? 'small' : 'bomb')) n++; }
  R.loosen(b.x, b.y, { n: r > 3 ? 38 : 26, small: 3, gas: 26, puff: 3 }[b.kind], 'bomb', b.kind === 'small' ? 0 : 7); hitCreatures(R, b.x, b.y, r, b.kind === 'puff' ? 1.5 : 5, 'bomb'); if (b.kind !== 'puff') R.burnBales(b.x, b.y, r + 2);
  const p = R.p, d = Math.hypot(p.x - b.x, p.y - .8 - b.y); if (d < r + .4 && b.kind !== 'puff') { p.vx = (p.x - b.x) / (d || 1) * 14; p.vy = -9; p.stun = .25; if (b.kind === 'gas') R.hurt('gas', Math.sign(p.x - b.x) || 1); }
  return n;
}
