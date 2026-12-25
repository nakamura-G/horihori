// 主人公の動き：歩く・跳ぶ・駆ける・壁を蹴る・泳ぐ
import { T } from './data.js';
import { W, flowDir } from './terrain.js';
import { clamp } from './rng.js';
export const PW = .35, PH = 1.5;
export function newPlayer(x, y) { return { x, y, vx: 0, vy: 0, face: 1, ax: 1, ay: 0, ground: false, coy: 0, buf: 0, dash: 0, dcd: 0, jumps: 0, wall: 0, stun: 0, inv: 0, using: false, wet: false, climb: false, oy: 0, walk: 0, build: 0, res: 0, resMat: 0, wjump: 0, slam: false, idle: 0 }; }
export function fits(m, x, y) { const x0 = Math.floor(x - PW), x1 = Math.floor(x + PW - 1e-6), y0 = Math.floor(y - PH), y1 = Math.floor(y - 1e-4); for (let j = y0; j <= y1; j++) for (let i = x0; i <= x1; i++) if (m.solid(i, j)) return false; return true; }
export function overlaps(p, x, y) { return x + 1 > p.x - PW && x < p.x + PW && y + 1 > p.y - PH && y < p.y; }

export function stepPlayer(R, dt, inp) {
  const p = R.p, m = R.map, F = R.fx;
  p.inv = Math.max(0, p.inv - dt); p.stun = Math.max(0, p.stun - dt); p.dcd = Math.max(0, p.dcd - dt); p.wjump = Math.max(0, p.wjump - dt);
  const cx = Math.floor(p.x), wet = m.water(cx, Math.floor(p.y - .6)) > 3; if (wet !== p.wet) { R.emit(wet ? 'splash' : 'unsplash', { x: p.x, y: p.y - .6 }); if (!wet && R.sets.river && R.dryT <= 0) { R.addStab(1, 'river'); R.dryT = 8; } } p.wet = wet;
  const footT = m.get(cx, Math.floor(p.y + .1)), onIce = footT === T.ICE && p.ground && !R.gifts.dragon;
  let mx = p.stun > 0 || p.build > 0 ? 0 : clamp(inp.mx, -1, 1);
  let sp = 6.4; if (wet) sp *= R.gifts.dragon ? 1.15 : .72; if (footT === T.SAND && p.ground) sp *= R.sets.sea ? 1.15 : .84; if (R.perks.heavy) sp *= .88; if (p.slow) sp *= p.slow; if (F.bounce && Math.abs(mx) > .1) sp *= 1;
  const acc = onIce ? 7 : p.ground ? 60 : 34;
  if (p.wjump <= 0) { const tv = mx * sp; p.vx += clamp(tv - p.vx, -acc * dt, acc * dt); }
  if (wet) { const f = flowDir(m, p.x, p.y - .5); p.vx += f * dt * (R.primeFlow ? 16 : 7); }
  if (Math.abs(mx) > .15 && !p.using) p.face = Math.sign(mx);
  // ダッシュ
  if (inp.dash && p.dcd <= 0 && p.stun <= 0 && p.build <= 0) {
    inp.dash = false;
    if (R.gifts.whale && !p.ground && inp.my > .5) { p.slam = true; p.vy = 24; p.vx = 0; p.dcd = .7; R.emit('dash', { x: p.x, y: p.y }); }
    else { p.dash = .17; p.dcd = .62; p.dx = Math.abs(mx) > .15 ? Math.sign(mx) : p.face; p.inv = Math.max(p.inv, .22); R.emit('dash', { x: p.x, y: p.y, d: p.dx }); R.onDash && R.onDash(); }
  } inp.dash = false;
  if (p.dash > 0) { p.dash -= dt; p.vx = p.dx * 17; p.vy = Math.min(p.vy, 0) * .2; }
  // 柱を登る
  const pil = R.climbPillar ? R.pillars.find(q => Math.abs(q.x - p.x) < .7 && p.y > q.y0 - .1 && p.y <= q.y1 + .1) : null;
  p.climb = !!pil && inp.my < -.45 && p.stun <= 0;
  // 跳ぶ
  p.coy = p.ground ? .1 : Math.max(0, p.coy - dt); if (p.ground) p.jumps = R.airJump ? 1 : 0;
  if (inp.jump) { p.buf = .13; inp.jump = false; } else p.buf = Math.max(0, p.buf - dt);
  const grav = wet ? 11 : (R.inField && R.inField(p.x, p.y, 'float')) ? 11 : 34;
  p.wall = 0; if (!p.ground && Math.abs(mx) > .3) { const q = Math.sign(mx), wx = Math.floor(p.x + q * (PW + .08)); if (m.solid(wx, Math.floor(p.y - .5)) || m.solid(wx, Math.floor(p.y - 1.2))) p.wall = q; }
  if (p.buf > 0 && p.stun <= 0 && p.build <= 0) {
    if (p.coy > 0) { p.vy = -13.6; p.coy = 0; p.buf = 0; p.ground = false; R.emit('jump', { x: p.x, y: p.y }); }
    else if (wet) { p.vy = -7.5; p.buf = 0; R.emit('swim', { x: p.x, y: p.y }); }
    else if (p.wall) { p.vy = -12.6; p.vx = -p.wall * 5.5; p.wjump = .13; p.buf = 0; R.emit('jump', { x: p.x, y: p.y, wall: p.wall }); }
    else if (p.jumps > 0) { p.jumps--; p.vy = -12.4; p.buf = 0; R.emit('airjump', { x: p.x, y: p.y }); }
  }
  p.vy += grav * dt; if (!inp.jumpHeld && p.vy < -5 && !wet) p.vy += 30 * dt;
  if (p.wall && p.vy > 2.6) p.vy = 2.6; if (p.climb) p.vy = -5; const vmax = wet ? 4.5 : p.slam ? 26 : 21; if (p.vy > vmax) p.vy = vmax;
  // 動かす
  const n = Math.max(1, Math.ceil(Math.max(Math.abs(p.vx), Math.abs(p.vy)) * dt / .3)), sx = p.vx * dt / n, sy = p.vy * dt / n; const was = p.ground; p.ground = false;
  for (let k = 0; k < n; k++) {
    if (sx) { if (fits(m, p.x + sx, p.y)) p.x += sx; else { const up = Math.floor(p.y - 1e-3); if ((was || p.wet || p.dash > 0) && fits(m, p.x + sx, up) && p.y - up <= 1.01) { p.oy += p.y - up; p.y = up; p.x += sx; } else p.vx = 0; } }
    if (sy) {
      let ny = p.y + sy;
      const plat = sy > 0 && R.climbPillar && !p.climb && inp.my < .6 && R.pillars.find(q => Math.abs(q.x - p.x) < .7 && p.y <= q.y0 + .02 && ny >= q.y0);
      if (plat) { p.y = plat.y0; p.vy = 0; p.ground = true; }
      else if (fits(m, p.x, ny)) p.y = ny;
      else if (sy > 0) { p.y = Math.floor(ny + 1e-4); if (!fits(m, p.x, p.y)) p.y = Math.ceil(p.y - 1); land(R, p); p.vy = 0; p.ground = true; }
      else p.vy = Math.max(p.vy, 0);
    }
  }
  if (!p.ground && p.vy >= 0 && !fits(m, p.x, p.y + .06) && fits(m, p.x, p.y)) p.ground = true;
  // 埋もれたら、すき間へ押し出す
  if (!fits(m, p.x, p.y)) { p.stuck = (p.stuck || 0) + dt; for (const [dx, dy] of [[0, -.12], [.12, 0], [-.12, 0], [0, .12]]) if (fits(m, p.x + dx, p.y + dy)) { p.x += dx; p.y += dy; break; } if (p.stuck > .5) { R.unbury(); p.stuck = 0; } } else p.stuck = 0;
  p.x = clamp(p.x, 1.4, W - 1.4); p.oy += (0 - p.oy) * Math.min(1, dt * 16);
  p.walk += Math.abs(p.vx) * dt; p.idle = Math.abs(p.vx) < .2 && p.ground && !p.using ? p.idle + dt : 0;
  // 溶岩に触れた
  if (m.get(cx, Math.floor(p.y - .05)) === T.LAVA || m.get(cx, Math.floor(p.y + .06)) === T.LAVA) { p.vy = -13; R.hurt(R.sets.fire ? 1.5 : 3, p.face * -1, 'lava'); }
}
function land(R, p) { if (p.vy > 9) R.emit('land', { x: p.x, y: p.y, v: p.vy }); if (p.slam) { p.slam = false; R.slam(); } }
