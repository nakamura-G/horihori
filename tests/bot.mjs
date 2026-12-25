// 自動プレイ：掘り進みながら宝を拾い、危なくなったら帰る。バランス確認と「落ちないか」の検査に使う
import { Run, endRun, settle, departure } from '../src/game-state.js';
import { T } from '../src/data.js';
import { Rng } from '../src/rng.js';
export function play(R, { maxT = 900, leave = 22, seed = 1, dt = 1 / 30, onTick } = {}) {
  const g = new Rng(seed), inp = { mx: 0, my: 0, ax: 1, ay: 0, use: false, jump: false, jumpHeld: false, dash: false, sel: null, pillar: false }; let stuck = 0, lx = 0, ly = 0, side = 1, goal = null, gt = 0, evs = {}, log = [];
  while (!R.over && R.time < maxT) {
    if (R.choice) { if (R.choice.type === 'perk') R.pickPerk(g.pick(R.choice.opts)); else if (R.choice.type === 'key') { log.push([Math.round(R.time), 'key ' + R.choice.tool]); R.equipKey(1); } else R.choice = null; continue; }
    const p = R.p; gt -= dt; if (gt <= 0 || !goal || goal.st === 2) { gt = 7; const c = R.map.camps.find(q => !q.used) || R.map.bottom; goal = null; let bd = 11; for (const it of R.map.items) { if (it.st === 2 || it.y < p.y - 5) continue; const d = Math.hypot(it.x - p.x, it.y - p.y) + (it.kind === 'gem' || it.kind === 'coin' ? 4 : 0); if (d < bd && g.chance(.8)) { bd = d; goal = it; } } if (!goal) goal = { x: c.x, y: c.y - 1, w: 1, h: 1 }; }
    const tx = (goal.st === 1 ? goal.px : goal.x + goal.w / 2), ty = (goal.st === 1 ? goal.py : goal.y + goal.h / 2), dx = tx - p.x, dy = ty - (p.y - .8); inp.mx = Math.abs(dx) > .5 ? Math.sign(dx) : 0; inp.ax = dx; inp.ay = dy; if (stuck > 1.2) { inp.mx = side; inp.ax = side; inp.ay = g.range(-.6, 1); } inp.use = true; inp.my = 0;
    const t = R.map.get(Math.floor(p.x + Math.sign(dx) * 1.2), Math.floor(p.y - .8)); inp.sel = (t === T.SAND || t === T.STRAW) && R.load.main[1] === 'vacuum' ? 1 : 0;
    inp.jump = (dy < -1.5 || stuck > .8) && g.chance(.08); inp.jumpHeld = true; if (g.chance(.002)) inp.dash = true; if (R.risks.length && R.pillN > 0 && g.chance(.03)) inp.pillar = true; if (R.stab < 60 && R.pillN > 0 && p.ground && g.chance(.004)) inp.pillar = true;
    if (Math.hypot(p.x - lx, p.y - ly) < .25) stuck += dt; else { stuck = 0; lx = p.x; ly = p.y; } if (stuck > 4) { stuck = 0; side = -side; goal = null; }
    if (!Number.isFinite(p.x + p.y + R.stab + R.haul.mats + R.haul.gems)) throw new Error('数値が壊れた'); R.step(dt, inp); for (const e of R.ev) { evs[e.k] = (evs[e.k] || 0) + 1; if (['camp', 'collapse', 'room', 'steal', 'gdown'].includes(e.k)) log.push([Math.round(R.time), e.k, Math.round(R.stab)]); } if (onTick) onTick(R); R.ev.length = 0; if (R.stab < leave) break;
  } return { evs, log };
}
