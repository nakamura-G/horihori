// 契約：目標 × 条件 × 報酬 を組み合わせて作る。最近出た組み合わせは避ける
import { GOALS, CLAUSES, REWARDS } from './data.js';
import { siteLayers } from './terrain.js';
import { Rng } from './rng.js';
export function makeContract(rng, site, rule, meta, used = []) {
  const layers = siteLayers(site, rule), recent = meta.hist || [], s = meta.pick.s; let g, cl, rw, key; for (let k = 0; k < 60; k++) { const pool = GOALS.filter(c => !used.some(u => u.id === c.id) && (!c.layer || c.layer.split('|').some(l => layers.includes(l)))); g = rng.pick(pool); cl = rng.chance(.4) ? CLAUSES[0] : rng.pick(CLAUSES.slice(1).filter(c => !c.from || s >= c.from)); if (g.id === 'perfect' && cl.id === 'nohurt') cl = CLAUSES[0]; rw = rng.chance(.35) ? REWARDS[0] : rng.pick(REWARDS.slice(1)); key = `${g.id}/${cl.id}`; if (!recent.includes(key) && !(k < 40 && recent.slice(-4).some(r => r.split('/')[0] === g.id))) break; }
  const k = rng.next(), q = Math.min(1, .25 + .5 * k + s * .025); let n = g.t[0] + (g.t[1] - g.t[0]) * q; if (g.t[1] > 60) n = Math.round(n / 10) * 10; n = Math.round(n); const w = g.w * cl.w * (.8 + .6 * k), base = 130 * Math.pow(site.tier, 1.5) * (1 + s * .12) * w;
  const c = { id: g.id, key, m: g.m, n, clause: cl.id, text: (cl.text ? cl.text + '、' : '') + g.text.replace('{n}', n), coin: Math.round(base * (rw.k.coin || 0) / 10) * 10, rp: Math.max(1, Math.round((1.2 + site.tier) * w * (rw.k.rp || .6))) }; for (const x of ['xp', 'part', 'prop', 'intel']) if (rw.k[x]) c[x] = x === 'part' ? 1 + (site.tier > 1 ? 1 : 0) : rw.k[x]; c.gift = rw.id === 'coin' || rw.id === 'rp' ? '' : rw.text; return c;
}
export function offers(seed, site, rule, meta, n = 3) { const rng = new Rng(seed), out = []; for (let i = 0; i < n; i++) out.push(makeContract(rng, site, rule, meta, out)); return out; }
export function progress(c, R) { const S = R.stats, v = c.m === 'perfect' ? R.allFinds().filter(f => f.integ >= 90).length : c.m === 'finds' ? R.allFinds().length : S[c.m] || 0, cl = CLAUSES.find(q => q.id === c.clause) || CLAUSES[0], ok = !cl.ok || cl.ok(S), end = !cl.end || cl.end(S); return { v: Math.floor(Math.min(v, c.n)), n: c.n, ok, end, done: v >= c.n && ok && end }; }
