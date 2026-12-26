// 自動プレイ：人の指に近い速さで、なぞる・溜める・払うを混ぜて掘る。間隔とバランスの確認に使う
import { T, MATS } from '../src/data.js';
import { Rng } from '../src/rng.js';
import { W } from '../src/terrain.js';
import { modesOf } from '../src/pick.js';
export function play(R, { maxT = 900, seed = 1, dt = 1 / 30, onEvent, stop, rest = .22, plain = false } = {}) {
  const g = new Rng(seed), inp = { down: false, x: 12, y: 12, mode: null, pillar: false }, t1 = R.time + maxT, evs = {}; let goal = null, st = 'think', w = 0, path = 0, dir = 1, pauseT = 0;
  const front = () => { const m = R.map, a = Math.max(1, Math.floor(R.plat / 10) - 1); for (let b = a; b < m.sh - 1; b++) { if (m.bands[b].done) continue; let best = null; for (let k = 0; k < 40; k++) { const x = g.int(1, W - 2), y = b * 10 + g.int(0, 9); if (!m.solid(x, y) || m.get(x, y) === T.BEDROCK || !m.bare(x, y)) continue; const t = m.get(x, y), c = (MATS[t].need > R.P.s ? 6 : 0) + Math.abs(x - inp.x) * .25 + (y - b * 10) * .15 + g.next(); if (!best || c < best.c) best = { x: x + .5, y: y + .5, t, c }; } if (best) return best; } return null; };
  while (R.time < t1 && !(stop && stop(R))) {
    w -= dt; const q = R.worst(); if (q && (q.cr > 0 || q.s <= 35) && R.pillN > 0 && g.chance(.04)) inp.pillar = true;
    if (pauseT > 0) { pauseT -= dt; inp.down = false; }
    else if (st === 'think') { goal = front(); if (!goal) { if (R.goal >= R.map.h - 10) break; inp.down = false; w = .3; } else { const it = R.map.items.find(i => i.st === 0 && i.seen && i.w > 1 && Math.abs(i.y - R.plat) < 24), ms = modesOf(R.meta); if (plain) { st = 'rub'; w = g.range(.8, 1.8); } else if (it && R.P.s < 7) { goal = { x: it.x + it.w / 2, y: it.y + it.h / 2 }; inp.mode = 'gentle'; st = 'rub'; w = 1.6; } else { inp.mode = ms.length > 2 && g.chance(.25) ? g.pick(ms.slice(2)) : 'normal'; const hard = MATS[goal.t].hard * R.map.hpAt(goal.y) > R.P.pow * 2.2; st = MATS[goal.t].sweep && g.chance(.7) ? 'sweep' : (inp.mode && inp.mode !== 'normal') || g.chance(hard ? .5 : .2) ? 'charge' : 'rub'; w = st === 'charge' ? R.P.charge + .35 : g.range(.8, 1.8); } inp.x = goal.x; inp.y = goal.y; inp.down = true; dir = goal.x < W / 2 ? 1 : -1; } }
    else if (w <= 0) { inp.down = false; st = 'think'; pauseT = g.chance(rest) ? g.range(.3, 1.6) : .08; }
    else if (st === 'rub') { path += dt; inp.x = goal.x + Math.sin(path * 5) * 1.6; inp.y = goal.y + Math.cos(path * 3.1) * .8; }
    else if (st === 'sweep') { inp.x += dir * dt * 17; inp.y = goal.y + Math.sin(path += dt * 4) * .8; if (inp.x > W - 2) dir = -1; else if (inp.x < 2) dir = 1; }
    if (!Number.isFinite(R.mult + R.haul.mats + R.haul.gems + R.meta.pick.xp + R.plat)) throw new Error('数値が壊れた'); R.step(dt, inp); for (const e of R.ev) { evs[e.k] = (evs[e.k] || 0) + 1; if (onEvent) onEvent(e, R); } R.ev.length = 0;
  } inp.down = false; return evs;
}
