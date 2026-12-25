// 生き物と守護者。敵というより、地下の環境の一部
import { T } from './data.js';
import { W } from './terrain.js';
import { clamp } from './rng.js';
const dist = (a, b, c, d) => Math.hypot(a - c, b - d);
export function spawn(R, kind, x, y, o = {}) { const c = { kind, x, y, vx: 0, vy: 0, hp: { mole: 1, worm: 3, mite: .2, guardian: 9, shade: 4 }[kind], st: 'idle', t: 0, face: 1, sleep: 0, flash: 0, id: R.nid++, ...o }; R.creatures.push(c); return c; }
export function populate(R) { for (const r of R.map.rooms) if (r.guard) spawn(R, 'guardian', r.x + r.w / 2, r.y + r.h - 3.2, { room: r.id, st: 'sleep', hx: r.x + r.w / 2, hy: r.y + r.h - 3.2 }); }

export function stepCreatures(R, dt) {
  const p = R.p, m = R.map, py = p.y - .8; let mites = 0;
  for (const c of R.creatures) {
    c.t += dt; c.flash = Math.max(0, c.flash - dt); const d = dist(c.x, c.y, p.x, py); if (d > 34 && c.kind !== 'guardian') { if (c.kind === 'mite' || c.kind === 'shade') c.dead = d > 50; if (c.kind !== 'mole') continue; }
    if (c.sleep > 0) { c.sleep -= dt; continue; } if (R.frozen(c.x, c.y)) continue;
    if (c.kind === 'mole') mole(R, c, dt, d, p, py); else if (c.kind === 'worm') worm(R, c, dt, d, p, py); else if (c.kind === 'mite') { mite(R, c, dt, d, p, py); if (d < 5) mites++; } else if (c.kind === 'guardian') guardian(R, c, dt, d, p, py); else shade(R, c, dt, d, p, py);
  }
  R.mites = mites; R.creatures = R.creatures.filter(c => !c.dead);
  // 気まぐれに現れる（地層ごと）
  R.spawnT -= dt; if (R.spawnT <= 0) {
    R.spawnT = R.rng.range(16, 30); const k = m.layerAt(p.y), near = R.creatures.filter(c => dist(c.x, c.y, p.x, py) < 26), has = q => near.some(c => c.kind === q), side = R.rng.chance(.5) ? 1 : -1, x = clamp(p.x + side * 15, 3, W - 3);
    if (R.tutorial) return;
    if ((k === 'topsoil' || k === 'sand' || k === 'straw') && !has('mole') && R.gemHand >= 4 && R.rng.chance(R.lv('detector') >= 1 && R.has('detector') ? .75 : .5)) spawn(R, 'mole', x, p.y - .8, { st: 'come' });
    else if ((k === 'sand' || k === 'magma' || k === 'straw') && !has('worm') && R.rng.chance(.35)) worms(R);
    else if ((k === 'ice' || k === 'water' || k === 'machine') && near.filter(c => c.kind === 'mite').length < 10) for (let i = 0; i < 6; i++) spawn(R, 'mite', x + R.rng.range(-1, 1), py + R.rng.range(-3, 3));
    else if (k === 'abyss' && near.filter(c => c.kind === 'shade').length < 2) spawn(R, 'shade', x, py - 3);
  }
}
export function worms(R) { const p = R.p, s = R.rng.chance(.5) ? 1 : -1, x = clamp(p.x + s * 17, 3, W - 3); spawn(R, 'worm', x, p.y + R.rng.range(-5, 4), { a: s > 0 ? Math.PI : 0, life: 16, trail: [] }); R.emit('rumble', { x, y: p.y }); }

function mole(R, c, dt, d, p, py) { // 土の中を泳ぐように進む。盗んだら巣へ逃げる
  const go = (tx, ty, sp) => { const a = Math.atan2(ty - c.y, tx - c.x); c.x += Math.cos(a) * sp * dt; c.y += Math.sin(a) * sp * dt; c.face = Math.cos(a) > 0 ? 1 : -1; c.dig = R.map.solid(Math.floor(c.x), Math.floor(c.y)); if (c.dig && Math.random() < dt * 14) R.emit('crumb', { x: c.x, y: c.y }); };
  if (c.st === 'come') { go(p.x, py, 5.2); if (d < .9 && p.inv <= 0) { const n = Math.min(R.gemHand, 3 + R.tier); c.loot = n; R.gemHand -= n; const v = Math.round(R.haul.gems * (n / Math.max(1, n + R.gemHand))); R.haul.gems -= v; c.val = v; c.st = 'flee'; R.stats.hits++; const nest = R.map.objs.filter(o => o.type === 'nest').sort((a, b) => dist(a.x, a.y, c.x, c.y) - dist(b.x, b.y, c.x, c.y))[0]; c.nx = nest ? nest.x : c.x + 30; c.ny = nest ? nest.y - .6 : c.y; R.emit('steal', { x: c.x, y: c.y, n }); } if (c.t > 14) c.dead = true; }
  else if (c.st === 'flee') { const sp = 5.4; go(c.nx, c.ny, sp); if (dist(c.x, c.y, c.nx, c.ny) < .6) c.st = 'home'; }
  else if (c.st === 'home') { if (d < 6 && !c.pan) { c.pan = true; R.emit('spot', { x: c.x, y: c.y }); } }
  else c.st = 'come';
}
function worm(R, c, dt, d, p, py) {
  c.life -= dt; if (c.life <= 0 && d > 14) { c.dead = true; return; } const lure = p.using && R.tool() === 'drill' || R.lure > 0;
  const want = Math.atan2((lure ? py : py + Math.sin(c.t * .7 + c.id) * 7) - c.y, p.x - c.x); let da = want - c.a; while (da > Math.PI) da -= 6.283; while (da < -Math.PI) da += 6.283; if (c.st === 'dive' || c.life < 0) da = -da; c.a += clamp(da, -1, 1) * dt * 1.3; const sp = c.st === 'dive' ? 7 : 3.7; c.x += Math.cos(c.a) * sp * dt; c.y += Math.sin(c.a) * sp * dt; c.x = clamp(c.x, 2, W - 2); c.y = clamp(c.y, 9, R.map.h - 9);
  c.trail.unshift([c.x, c.y]); if (c.trail.length > 46) c.trail.length = 46;
  for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const x = Math.floor(c.x + i * .7), y = Math.floor(c.y + j * .7), t = R.map.get(x, y); if (t !== T.AIR && t !== T.ANCIENT && t !== T.BEDROCK && t !== T.DOOR && t !== T.LAVA && !R.map.it[R.map.i(x, y)]) { R.breakTile(x, y, 'worm'); c.dug = (c.dug || 0) + 1; if (c.dug % 7 === 0) R.addStab(-.25, 'worm'); } }
  if (d < 1.1 && p.inv <= 0) { R.hurt(3, Math.sign(p.x - c.x) || 1, 'worm'); c.st = 'dive'; c.t = 0; } if (c.st === 'dive' && c.t > 3) c.st = 'idle';
}
function mite(R, c, dt, d, p, py) { const a = c.t * 1.7 + c.id * 2.4, tx = p.x + Math.cos(a) * (1.2 + (c.id % 5) * .35), ty = py - .3 + Math.sin(a * 1.3) * (.9 + (c.id % 3) * .4), k = R.flareNear(c.x, c.y) ? -1 : 1; c.vx += ((tx - c.x) * 2.2 * k - c.vx) * dt * 2; c.vy += ((ty - c.y) * 2.2 * k - c.vy) * dt * 2; const s = Math.hypot(c.vx, c.vy); if (s > 5) { c.vx *= 5 / s; c.vy *= 5 / s; } c.x += c.vx * dt; c.y += c.vy * dt; if (p.dash > 0 && d < 2.5) { c.vx = Math.sign(c.x - p.x) * 14; c.vy = -5; } }
function guardian(R, c, dt, d, p, py) {
  const r = R.map.rooms[c.room]; if (r.halted) { c.st = 'off'; c.y += (r.y + r.h - 1.7 - c.y) * dt * 3; return; } const slow = R.sets.gear ? .6 : 1, inside = p.x > r.x && p.x < r.x + r.w && p.y > r.y && p.y <= r.y + r.h;
  if (c.st === 'sleep') { c.y = c.hy + Math.sin(c.t) * .06; if (inside && !R.gifts.city && (d < 5.2 || p.using)) wake(R, c); return; }
  if (c.st === 'wake') { if (c.t > .9 / slow) { c.st = 'chase'; c.t = 0; } return; }
  if (c.st === 'chase') { const tx = inside ? p.x : c.hx, ty = inside ? py - .6 : c.hy; c.x += clamp(tx - c.x, -1, 1) * 2.1 * slow * dt; c.y += clamp(ty - c.y, -1, 1) * 1.4 * slow * dt; c.face = p.x > c.x ? 1 : -1; if (inside && c.t > 1.8 / slow && d < 9) { c.st = 'aim'; c.t = 0; c.aa = Math.atan2(py - c.y, p.x - c.x); } if (!inside && c.t > 8) { c.st = 'sleep'; } }
  else if (c.st === 'aim') { if (c.t < .55 / slow) c.aa = Math.atan2(py - c.y, p.x - c.x); if (c.t > 1.05 / slow) { c.st = 'fire'; c.t = 0; R.emit('beam', { x: c.x, y: c.y }); } }
  else if (c.st === 'fire') { const dx = p.x - c.x, dy = py - c.y, al = dx * Math.cos(c.aa) + dy * Math.sin(c.aa), off = Math.abs(-dx * Math.sin(c.aa) + dy * Math.cos(c.aa)); if (al > 0 && off < .6 && c.t < .25 && p.inv <= 0) R.hurt(6, Math.sign(dx) || 1, 'guardian'); if (c.t > .35) { c.st = 'chase'; c.t = 0; } }
  c.x = clamp(c.x, r.x + 1.8, r.x + r.w - 1.8); c.y = clamp(c.y, r.y + 1.8, r.y + r.h - 1.9);
}
export function wake(R, c) { if (c.st !== 'sleep') return; c.st = 'wake'; c.t = 0; R.emit('wake', { x: c.x, y: c.y }); }
function shade(R, c, dt, d, p, py) { const fl = R.flareNear(c.x, c.y) || R.mites > 5; const k = fl ? -2.4 : d < 9 ? 1.5 : .5; const a = Math.atan2(py - c.y, p.x - c.x) + Math.sin(c.t * .9 + c.id) * .7; c.x += Math.cos(a) * k * dt; c.y += Math.sin(a) * k * dt; R.shadeD = Math.min(R.shadeD, d); if (d < 1 && p.inv <= 0) { R.hurt(4, Math.sign(p.x - c.x) || 1, 'shade'); c.x -= Math.cos(a) * 5; } }

export function hitCreatures(R, x, y, r, dmg, src) {
  for (const c of R.creatures) {
    if (c.dead || dist(c.x, c.y, x, y) > r + (c.kind === 'guardian' ? .9 : .6)) continue;
    if (c.kind === 'mole') { if (c.st === 'flee' || c.st === 'home') { R.stats.moles++; R.haul.gems += Math.round((c.val || 0) * 2); R.gemHand += c.loot || 0; R.emit('caught', { x: c.x, y: c.y, v: (c.val || 0) * 2 }); } else R.emit('caught', { x: c.x, y: c.y, v: 0 }); c.dead = true; }
    else if (c.kind === 'mite') { if (src !== 'magnet') c.dead = true; }
    else if (c.kind === 'guardian') { if (c.st === 'off') continue; if (c.st === 'sleep') wake(R, c); c.hp -= dmg; c.flash = .1; if (c.hp <= 0) { c.dead = true; R.stats.guardKills++; R.map.rooms[c.room].killed = true; R.emit('gdown', { x: c.x, y: c.y }); for (let i = 0; i < 4; i++) R.dropGem(c.x, c.y, 2); } }
    else { c.hp -= dmg; c.flash = .1; if (c.kind === 'worm') { c.st = 'dive'; c.t = 0; } if (c.hp <= 0) { c.dead = true; R.emit('gdown', { x: c.x, y: c.y }); R.dropGem(c.x, c.y, 2); } }
  }
}
