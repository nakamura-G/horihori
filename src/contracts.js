// 契約：目標×縛りの組み合わせで作る
import { CONTRACTS, CLAUSES, SITES } from './data.js';
import { siteLayers } from './terrain.js';
import { Rng } from './rng.js';
export function makeContract(rng, site, rule, owned, exclude = []) {
  const layers = siteLayers(site, rule), pool = CONTRACTS.filter(c => !exclude.includes(c.id) && (!c.layer || c.layer.split('|').some(l => layers.includes(l))) && (!c.tool || owned[c.tool]));
  const c = rng.pick(pool), k = rng.next(); let n;
  if (c.t === 'depth') n = Math.round((site.from + (site.to - site.from) * (.3 + .6 * k)) / 50) * 50; else n = Math.round(c.t[0] + (c.t[1] - c.t[0]) * k);
  const cl = rng.chance(.6) ? CLAUSES[0] : rng.pick(CLAUSES.slice(1));
  const w = c.w * cl.w * (.8 + .7 * k); return { id: c.id, m: c.m, n, clause: cl.id, text: (cl.text ? cl.text + '、' : '') + c.text.replace('{n}', n), coin: Math.round(110 * Math.pow(site.tier, 1.45) * w / 10) * 10, rp: Math.max(2, Math.round((1.4 + site.tier) * w)) };
}
export function offers(seed, site, rule, owned, n = 4) { const rng = new Rng(seed), out = []; for (let i = 0; i < n; i++) out.push(makeContract(rng, site, rule, owned, out.map(o => o.id))); return out; }
export function progress(c, R) { const v = c.m === 'perfect' ? R.allFinds().filter(f => f.integ >= 90).length : c.m === 'finds' ? R.allFinds().length : c.m === 'unk' ? R.unk.length : R.stats[c.m] || 0; const cl = CLAUSES.find(q => q.id === c.clause), ok = !cl || !cl.ok || cl.ok(R.stats); return { v: Math.floor(Math.min(v, c.n)), n: c.n, ok, done: v >= c.n && ok }; }
