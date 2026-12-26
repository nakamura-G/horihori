// 生き物は3種だけ。戦う相手ではなく、つるはしで小突くと良いことがある
import { T } from './data.js';
import { W } from './terrain.js';
import { clamp } from './rng.js';
export function spawn(R, kind, x, y, o = {}) { const c = { kind, x, y, hp: { mole: 1, worm: 3, guardian: 10 }[kind], st: 'idle', t: 0, face: 1, flash: 0, id: R.nid++, ...o }; R.creatures.push(c); return c; }
export function stepCreatures(R, dt) {
  const m = R.map, py = R.plat; for (const c of R.creatures) { c.t += dt; c.flash = Math.max(0, c.flash - dt); if (R.frozen(c.x, c.y)) continue; if (c.kind === 'mole') mole(R, c, dt); else if (c.kind === 'worm') worm(R, c, dt); else guardian(R, c, dt); } R.creatures = R.creatures.filter(c => !c.dead);
  if (R.open || (R.spawnT -= dt) > 0) return; R.spawnT = R.rng.range(45, 85); const k = m.layerAt(py + 8), s = R.rng.chance(.5) ? 1 : -1, x = s > 0 ? 1.5 : W - 1.5; if (['topsoil', 'sand', 'straw'].includes(k)) { if (R.gemHand >= 5) spawn(R, 'mole', x, py - .6, { st: 'come' }); } else if (R.rng.chance(.6) && R.lim - py > 12) { spawn(R, 'worm', x, Math.min(R.lim - 3, py + R.rng.range(8, 18)), { a: s > 0 ? 0 : Math.PI, trail: [], life: 14 }); R.emit('rumble', {}); }
}
function mole(R, c, dt) { // 宝石を持っていく。小突くと2倍で返す
  const tx = c.st === 'come' ? R.p.x : c.tx, ty = c.st === 'come' ? R.plat - .6 : c.ty, a = Math.atan2(ty - c.y, tx - c.x), sp = c.st === 'come' ? 5 : 2.6; c.x += Math.cos(a) * sp * dt; c.y += Math.sin(a) * sp * dt; c.face = Math.cos(a) > 0 ? 1 : -1; c.dig = R.map.solid(Math.floor(c.x), Math.floor(c.y)); if (c.dig && Math.random() < dt * 14) R.emit('crumb', { x: c.x, y: c.y });
  if (c.st === 'come' && Math.hypot(tx - c.x, ty - c.y) < .9) { const v = Math.round(R.haul.gems * .15); R.haul.gems -= v; c.val = v; c.st = 'flee'; c.t = 0; c.tx = c.x < W / 2 ? W - 3 : 3; c.ty = R.plat + 9; R.emit('steal', { x: c.x, y: c.y, v }); } else if (c.st === 'flee' && Math.hypot(tx - c.x, ty - c.y) < .8) { c.tx = c.tx < W / 2 ? W - 3 : 3; c.ty = R.plat + 6 + R.rng.next() * 9; if (c.t > 13) { c.dead = true; R.emit('gone', { x: c.x, y: c.y }); } } }
function worm(R, c, dt) { // 横切りながら掘っていく。通り道はゆるむ
  c.life -= dt; c.a += Math.sin(c.t * 1.7 + c.id) * dt * .9; c.a += (Math.round(c.a / Math.PI) * Math.PI - c.a) * dt * .5; c.x += Math.cos(c.a) * 3 * dt; c.y += Math.sin(c.a) * 3 * dt; c.trail.unshift([c.x, c.y]); if (c.trail.length > 44) c.trail.length = 44; if (c.life <= 0 || c.x < 0 || c.x > W) { c.dead = true; return; }
  for (const [i, j] of [[0, 0], [0, .7], [0, -.7]]) { const x = Math.floor(c.x + i), y = Math.floor(c.y + j), t = R.map.get(x, y); if (R.map.solid(x, y) && t < T.ANCIENT && !R.map.it[R.map.i(x, y)]) { R.breakTile(x, y, 'worm'); R.loosen(x, y, .9, 'worm'); } } }
function guardian(R, c, dt) { // 眠る守護者。小突くと起きて、まわりをゆらす
  const r = R.map.rooms[c.room]; if (c.st === 'sleep') { c.y = c.hy + Math.sin(c.t) * .06; return; } if (R.map.bands[Math.floor(c.y / 10)].done) { c.dead = true; return; } c.x = c.hx + Math.sin(c.t * 1.1) * (r.w / 2 - 2.2); c.y = c.hy + Math.sin(c.t * 2.3) * .4; c.face = Math.cos(c.t * 1.1) > 0 ? 1 : -1; if ((c.pt = (c.pt || 0) + dt) > 5) { c.pt = 0; R.loosen(c.x, c.y, 11, 'guardian', 3); R.emit('pulse', { x: c.x, y: c.y }); } }
export function hitCreatures(R, x, y, r, dmg) {
  for (const c of R.creatures) { if (c.dead || Math.hypot(c.x - x, c.y - y) > r + (c.kind === 'guardian' ? .7 : .5)) continue;
    if (c.kind === 'mole') { if (c.st !== 'flee') continue; const v = Math.round((c.val || 0) * 2); R.stats.moles++; R.haul.gems += v; R.emit('caught', { x: c.x, y: c.y, v }); c.dead = true; continue; }
    if (c.kind === 'guardian' && !R.map.rooms[c.room].seen) continue; c.flash = .1; if (c.kind === 'guardian' && c.st === 'sleep') { if (R.P.f.calm) continue; c.st = 'awake'; c.t = 0; R.emit('wake', { x: c.x, y: c.y }); } c.hp -= dmg; if (c.hp <= 0) { c.dead = true; if (c.kind === 'guardian') { R.stats.guardKills++; R.map.rooms[c.room].killed = true; } R.emit('gdown', { x: c.x, y: c.y }); for (let i = 0; i < (c.kind === 'guardian' ? 4 : 2); i++) R.dropGem(c.x, c.y, 2); } }
}
