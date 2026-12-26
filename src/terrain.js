// 地形：縦穴の生成・掘る・砂と水の流れ・保存。DOMに触らないのでNodeでそのまま試せる。
// 幅24マス（両端は岩盤）。10段ごとに「区画（band）」。いちばん上の10段は地上とつながる空き
import { T, SITES, RULES, FINDS, KEYS, GIANT_PARTS } from './data.js';
import { Rng, hash2, vnoise, fbm, hashStr, clamp } from './rng.js';
export const W = 24, TOP = 10, CH = 8, SX = 12, SY = 10;
export const F_DEEP = 1, F_DUG = 2;
const air = t => t === T.AIR || t === T.LAVA;

export class GameMap {
  constructor(h) {
    this.w = W; this.h = h; const n = W * h;
    this.t = new Uint8Array(n); this.wat = new Uint8Array(n); this.flag = new Uint8Array(n); this.dmg = new Float32Array(n);
    this.it = new Int16Array(n); this.items = []; this.camps = []; this.rooms = []; this.layers = []; this.hp = [[1, 1]]; this.rows = h;
    this.dirty = new Set(); this.sw = W / SX; this.sh = Math.ceil(h / SY); this.sectors = []; this.bands = []; this.plots = [{ a: TOP, b: h - 10 }];
    this.tick = 0; this.left = 0; this.total = 0; this.best = 0;
  }
  i(x, y) { return y * W + x; }
  in(x, y) { return x >= 0 && y >= 0 && x < W && y < this.h; }
  get(x, y) { return x < 0 || x >= W || y >= this.h || y < 0 ? T.BEDROCK : this.t[y * W + x]; }
  solid(x, y) { return !air(this.get(x, y)); }
  open(x, y) { return !this.solid(x, y); }
  bare(x, y) { return this.open(x, y - 1) || this.open(x - 1, y) || this.open(x + 1, y) || this.open(x, y + 1); } // 空気に触れているか
  water(x, y) { return this.in(x, y) ? this.wat[y * W + x] : 0; }
  mark(x, y) { const a = (x - 2) >> 3, b = (x + 2) >> 3, c = (y - 2) >> 3, d = (y + 2) >> 3; for (let j = c; j <= d; j++) for (let i = a; i <= b; i++) this.dirty.add(j * 64 + i); }
  set(x, y, t) { if (!this.in(x, y)) return; const i = y * W + x, o = this.t[i]; if (o === t) return; if (air(o) !== air(t)) this.left += air(t) ? -1 : 1; this.t[i] = t; this.dmg[i] = 0; if (!air(t)) this.wat[i] = 0; this.mark(x, y); }
  layerIdx(y) { return clamp(Math.floor((y - TOP) / this.rows), 0, this.layers.length - 1); }
  layerAt(y) { return this.layers[this.layerIdx(y)]; }
  plotOf(y) { for (let i = 0; i < this.plots.length; i++) if (y < this.plots[i].b) return i; return this.plots.length - 1; }
  hpAt(y) { const l = this.layerIdx(y), a = this.hp[l], k = clamp((y - TOP) / this.rows - l, 0, 1); return a[0] + (a[1] - a[0]) * k; } // 深いほど硬い。新しい地層に入ると、一段硬くなる
  depth(y) { return Math.round(clamp(this.from + (y - TOP) / (this.h - TOP - 10) * (this.to - this.from), this.from, this.to)); }
  sector(x, y) { return this.sectors[Math.floor(y / SY) * this.sw + Math.floor(x / SX)]; }
  rate() { this.best = Math.max(this.best, this.total ? clamp(1 - this.left / this.total, 0, 1) : 0); return this.best; } // 発掘率。下がらない
  bandLeft(b) { let n = 0; for (let i = b * SY * W; i < Math.min(this.h, b * SY + SY) * W; i++) { const t = this.t[i]; if (!air(t) && t !== T.BEDROCK && t !== T.ANCIENT) n++; } return n; }
}

// 区画：足場が次へ下りるまでの、ひと続きの段。1地層を40段と30段に分ける
export function plotsFor(rows, layers) { const o = []; for (let l = 0; l < layers; l++) { const n = rows / SY; let k3 = 0; while (k3 * 3 < n && (n - k3 * 3) % 4) k3++; if (!l) while ((k3 + 4) * 3 <= n && k3 < 4) k3 += 4; const L = []; for (let i = 0; i < k3; i++) L.push(3); for (let i = 0; i < (n - k3 * 3) / 4; i++) L.push(4); if (l) L.reverse(); else if (L.includes(4)) { L.pop(); L.unshift(4); } let y = TOP + l * rows; for (const b of L) { o.push({ a: y, b: y + b * SY }); y += b * SY; } } return o; }
const SOLID = { topsoil: T.SOIL, sand: T.ROCK, straw: T.SOIL, ice: T.ICE, water: T.ROCK, machine: T.ROCK, abyss: T.ROCK };
const ruleOf = r => r && r !== 'none' && RULES[r] ? RULES[r] : null;
export const siteOf = id => SITES.find(s => s.id === id) || SITES[0];
export const siteLayers = (site, rule) => (ruleOf(rule) || site).layers;
export const giantOf = siteId => siteOf(siteId).giant;

function cell(key, x, y, s, e = 1) { // e=序盤のやさしさ（0〜1）。浅いほど岩と空洞が少ない
  const n = fbm(x / 6.5, y / 6, s, 3), m = fbm(x / 4, y / 4, s + 90, 2), c = fbm(x / 7, y / 5, s + 200, 3);
  switch (key) {
    case 'topsoil': if (c > .82 - .08 * e) return T.AIR; if (n > .81 - .19 * e) return T.ROCK; if (m > .74) return T.RUBBLE; return T.SOIL;
    case 'sand': { const shelf = vnoise(x / 7, y / 3.2, s + 33); if (c > .74) return T.AIR; if (shelf > .8) return T.ROCK; if (n < .32) return T.SOIL; if (m > .76) return T.RUBBLE; return T.SAND; }
    case 'straw': if (c > .74) return T.AIR; if (n < .4) return T.SOIL; if (m > .73) return T.RUBBLE; if (n > .66) return T.ROCK; return T.STRAW;
    case 'ice': if (c > .73) return T.AIR; if (n > .63) return T.ROCK; if (m > .77) return T.RUBBLE; return T.ICE;
    case 'water': if (c > .67) return T.AIR; if (n > .6) return T.ROCK; if (n < .36) return T.SAND; if (m > .74) return T.RUBBLE; return T.SOIL;
    case 'machine': { const bx = Math.floor(x / 6), by = Math.floor(y / 5), b = hash2(bx, by, s + 5); if (c > .74) return T.AIR; if (b < .14) return T.METAL; if (b < .36) return T.RUBBLE; if (b < .42 && (x % 6 === 0 || y % 5 === 0)) return T.ANCIENT; if (n < .36) return T.SOIL; return T.ROCK; }
    case 'abyss': if (c > .68) return T.AIR; if (m > .74) return T.RUBBLE; if (n < .36) return T.SOIL; if (n > .6) return T.VOID; return T.ROCK;
  }
  return T.SOIL;
}
const wpick = (rng, pool, w) => { let r = rng.next() * pool.reduce((a, f) => a + w(f), 0); for (const f of pool) if ((r -= w(f)) <= 0) return f; return pool[pool.length - 1]; };
const pickFind = (rng, layer, own, kind) => { let pool = FINDS.filter(f => f.l.includes(layer) && (!kind || f.k === kind)); if (!pool.length) pool = FINDS.filter(f => f.l.includes(layer)); return wpick(rng, pool, f => [0, 10, 7, 4, 2.5][f.r] * (own && own[f.id] ? 1 : 2.6)); };

// opts: {seed, site, rule, bones:[見つけた部位], keys:{手に入れた機械}, own:{博物館にある物}, tutorial}
export function genMap(opts) {
  const site = siteOf(opts.site), rule = opts.rule || 'none', P = ruleOf(rule) || site, layers = P.layers, rows = P.rows, h = TOP + rows * layers.length + 10;
  const m = new GameMap(h); Object.assign(m, { layers, rows, hp: P.hp, from: site.from, to: site.to, tier: site.tier, rule, plots: plotsFor(rows, layers.length) }); const s = hashStr(opts.seed + '|' + site.id + '|' + rule), rng = new Rng(s), ns = s % 100000, end = TOP + rows * layers.length;
  for (let y = 0; y < h; y++) for (let x = 0; x < W; x++) {
    let t; if (x < 1 || x >= W - 1 || y >= end) t = T.BEDROCK; else if (y < TOP) t = T.AIR;
    else { const li = m.layerIdx(y + (fbm(x / 6, 0, ns + 3) - .5) * 7), k = layers[li]; t = y < TOP + 2 ? (k === 'topsoil' ? T.SOIL : SOLID[k]) : cell(k, x, y, ns + li * 1000, k === 'topsoil' ? clamp((y - TOP) / 150, 0, 1) : 1); if (rule === 'dune' && t !== T.SAND && t !== T.AIR && hash2(x >> 1, y >> 1, ns) < .35) t = T.SAND; }
    m.t[y * W + x] = t; if (t === T.AIR) m.flag[y * W + x] = F_DEEP;
  }
  for (let k = 1; k < layers.length * 2; k++) m.camps.push({ y: TOP + Math.round(rows / 2 * k), k, used: false });
  for (const c of m.camps) { const p = m.plots.reduce((a, q) => Math.abs(q.b - c.y) < Math.abs(a.b - c.y) ? q : a); c.y = p.b; }
  const ctx = { m, rng, own: opts.own || {}, used: [], cut: m.plots.map(p => p.b) }, opening = site.id === 'hill' && rule === 'none' && !opts.custom; if (opening) openingPlots(ctx, opts);
  layers.forEach((k, li) => {
    const y0 = TOP + li * rows, old = ['straw', 'machine', 'abyss'].includes(k);
    // 遺跡と小部屋
    const nr = Math.max(1, Math.round(rows / (old ? 140 : 210))), keyHere = KEYS.find(q => q.site === site.id && q.layer === li && !(opts.keys || {})[q.id] && rule === 'none' && !opts.custom);
    for (let a = 0; a < nr; a++) for (let tr = 0; tr < 40; tr++) { const w = old ? rng.int(11, 14) : 9, hh = old ? 7 : 6, x = rng.int(2, W - w - 2), y = y0 + Math.round(rows * (a + .45 + rng.next() * .3) / nr); if (!free(ctx, x, y, w, hh, 1) || y + hh > y0 + rows - 4) continue; const r = makeRoom(ctx, k, x, y, w, hh, old); if (keyHere && a === 0) roomItem(ctx, r, 'key', { ref: keyHere.id, rar: 4 }, 0); else { const f = pickFind(rng, k, ctx.own, 'relic'); roomItem(ctx, r, 'relic', { ref: f.id, rar: f.r }, 0); } roomItem(ctx, r, 'chest', { rar: 3 }, -2); if (old) roomItem(ctx, r, 'chest', { rar: 2 }, 2); break; }
    // 発見物は、間が空きすぎないよう段をそろえて散らす
    const L = []; const bones = []; for (let b = 0; b < GIANT_PARTS; b++) if (b % layers.length === li && !(opts.bones || []).includes(b)) bones.push(['bone', 3, 2, { ref: b, rar: 3 }]); L.push(...(rule === 'none' ? bones : bones.slice(0, 3)));
    const nf = Math.round(rows / 42); for (let a = 0; a < nf; a++) { const f = pickFind(rng, k, ctx.own), z = f.k === 'fossil' ? 2 : 1; ctx.own = { ...ctx.own, [f.id]: 1 }; L.push([f.k, z, z, { ref: f.id, rar: f.r }]); }
    for (let a = 0; a < Math.round(rows / 70); a++) L.push(['chest', 1, 1, { rar: 2 }]); for (let a = 0; a < Math.round(rows / 85) + (k === 'machine' ? 2 : 0); a++) L.push(['part', 1, 1, { rar: 2 }]);
    const skip = opening && li === 0 ? 72 : 0, S = rng.shuffle(L.filter(e => !(skip && e[0] === 'bone' && ctx.bones.includes(e[3].ref)))), gap = (rows - 8 - skip) / S.length;
    S.forEach(([kind, w, hh, ex], i) => { for (let tr = 0; tr < 60; tr++) { const x = rng.int(2, W - w - 2), y = clamp(Math.round(y0 + 4 + skip + gap * (i + (tr < 30 ? .2 + .6 * rng.next() : rng.range(-1, 2)))), y0 + 3, y0 + rows - hh - 2); if (!free(ctx, x, y, w, hh, 1)) continue; ctx.used.push([x, y, w, hh]); addItem(m, kind, x, y, w, hh, { layer: k, ...ex }); break; } });
    // 宝石はかたまりで、鉱脈はつながって伸びる
    for (let a = 0; a < Math.round(rows / 7.5); a++) { const n = rng.int(2, 4), cx = rng.int(3, W - 4), cy = y0 + 2 + Math.floor((a + rng.next()) * (rows - 5) / Math.round(rows / 7.5)), col = rng.int(0, 3), big = rng.chance(.1); for (let q = 0; q < n; q++) { const x = clamp(cx + rng.int(-2, 2), 1, W - 2), y = clamp(cy + rng.int(-1, 2), y0 + 2, y0 + rows - 2); if (free(ctx, x, y, 1, 1, 0)) { ctx.used.push([x, y, 1, 1]); addItem(m, 'gem', x, y, 1, 1, { layer: k, rar: big && !q ? 3 : rng.chance(.12) ? 2 : 1, ref: col }); } } }
    for (let a = 0; a < Math.round(rows / 22); a++) { let x = rng.int(2, W - 3), y = rng.int(y0 + 6, y0 + rows - 5), dx = rng.pick([-1, 1]), n = rng.int(5, 11); while (n--) { const i = m.i(x, y); if (!air(m.t[i]) && m.t[i] < T.ANCIENT && !m.it[i] && free(ctx, x, y, 1, 1, 0)) m.t[i] = T.METAL; if (rng.chance(.6)) x += dx; else y += rng.pick([-1, 1]); x = clamp(x, 1, W - 2); y = clamp(y, y0 + 3, y0 + rows - 3); } }
    for (let a = 0; a < Math.round(rows / ({ topsoil: 70, abyss: 40 }[k] ?? 55)); a++) { const x = rng.int(2, W - 5), y = rng.int(y0 + 14, y0 + rows - 8); if (free(ctx, x, y, 3, 2, 0)) for (const [ax, ay] of [[0, 0], [1, 0], [0, 1], [1, 1], [2, 0]]) if (!m.it[m.i(x + ax, y + ay)]) m.t[m.i(x + ax, y + ay)] = T.GAS; }
    for (let y = y0 + 3; y < y0 + rows; y++) for (let x = 1; x < W - 1; x++) { const i = m.i(x, y); if (m.t[i] !== T.AIR || !free(ctx, x, y, 1, 1, 0)) continue; if (k === 'water' && vnoise(x / 9, y / 9, ns + 71) > .4) m.wat[i] = 8; else if ((k === 'machine' || k === 'abyss') && m.solid(x, y + 1) && vnoise(x / 6, y / 7, ns + 72) > .72) { m.t[i] = T.LAVA; } }
  });
  if (site.id === 'abyss' && rule === 'none' && !opts.custom) { const y = end - 4; for (let j = -4; j < 4; j++) for (let i = -5; i <= 5; i++) { const q = m.i(12 + i, y + j); if (m.it[q]) continue; if (Math.hypot(i / 5.4, (j + .5) / 4) < 1) { m.t[q] = T.AIR; m.flag[q] = F_DEEP; } } const it = addItem(m, 'core', 12, y + 2, 1, 1, { layer: 'abyss', rar: 4 }, true); it.free = true; }
  finish(m); return m;
}
// はじまりの丘の最初の2区画。どこから掘っても、宝石→化石→宝箱→骨の順に出会えるよう置いておく
function openingPlots(c, opts) {
  const m = c.m, rng = c.rng, put = (k, x, y, w, h, ex) => { c.used.push([x, y, w, h]); addItem(m, k, x, y, w, h, { layer: 'topsoil', ...ex }); }, y = TOP, own = opts.own || {}, fs = FINDS.filter(f => f.k === 'fossil' && f.l.includes('topsoil')), pick = q => (fs.filter(f => !own[f.id] && f.id !== q).sort((a, b) => a.r - b.r)[0] || fs.find(f => f.id !== q) || fs[0]), f1 = pick(''), f2 = pick(f1.id), left = [...Array(GIANT_PARTS).keys()].filter(b => b % 3 === 0 && !(opts.bones || []).includes(b)); c.bones = left.slice(0, 2);
  for (let j = y; j < y + 9; j++) for (let i = 1; i < W - 1; i++) if (m.t[m.i(i, j)] !== T.RUBBLE) { m.t[m.i(i, j)] = T.SOIL; m.flag[m.i(i, j)] = 0; }
  for (let j = y + 26; j < y + 40; j++) for (let i = 1; i < W - 1; i++) if (m.t[m.i(i, j)] === T.ROCK && ((i >> 1) + (j >> 1)) % 3) m.t[m.i(i, j)] = T.RUBBLE; // 最後に硬い岩だけが残らないように
  [[3, 1], [4, 1], [8, 2], [12, 1], [13, 1], [17, 2], [20, 1], [6, 5], [10, 6], [15, 5], [19, 6], [2, 9], [16, 11], [17, 12], [6, 14], [21, 15], [12, 18], [13, 18], [3, 20], [19, 21], [9, 24], [10, 25], [20, 27], [5, 30], [13, 33], [14, 33], [21, 35], [8, 37]].forEach(([x, d], i) => put('gem', x, y + d, 1, 1, { rar: i % 9 === 8 ? 2 : 1, ref: i % 4 }));
  put('fossil', 10, y + 9, 2, 2, { ref: f1.id, rar: f1.r }); put('chest', 4, y + 17, 1, 1, { rar: 2 }); if (c.bones.length) put('bone', 15, y + 25, 3, 2, { ref: c.bones[0], rar: 3 }); else put('chest', 15, y + 25, 1, 1, { rar: 3 }); put('part', 7, y + 34, 1, 1, { rar: 2 }); // 1つめの区画
  put('gem', 17, y + 44, 1, 1, { rar: 2, ref: 1 }); put('fossil', 6, y + 49, 2, 2, { ref: f2.id, rar: f2.r }); put('chest', 15, y + 54, 1, 1, { rar: 2 }); if (c.bones[1] !== undefined) put('bone', 9, y + 61, 3, 2, { ref: c.bones[1], rar: 3 }); // 2つめ
  for (const [a, b, r] of [[18, 15, 2.6], [8, 21, 2.4], [18, 33, 2.4], [15, 48, 2.8]]) for (let j = -3; j <= 3; j++) for (let i = -3; i <= 3; i++) { const q = m.i(clamp(a + i, 1, W - 2), y + b + j); if (Math.hypot(i, j) < r && !m.it[q]) { m.t[q] = T.RUBBLE; m.flag[q] = 0; } } // もろい所
}
const free = (c, x, y, w, h, pad) => !(h > 1 && c.cut && c.cut.some(b => y - 1 < b && y + h > b)) && !c.used.some(r => x - pad < r[0] + r[2] && x + w + pad > r[0] && y - pad < r[1] + r[3] && y + h + pad > r[1]);
function makeRoom(c, layer, x, y, w, h, guard, vault) { // 古代壁の部屋。天井のまん中に扉がある
  const m = c.m, set = (i, j, t, f) => { const q = m.i(i, j); m.t[q] = t; m.wat[q] = 0; m.it[q] = 0; m.flag[q] = f; }; c.used.push([x, y - 1, w, h + 1]); for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) { const e = i === x || i === x + w - 1 || j === y || j === y + h - 1; set(i, j, e ? T.ANCIENT : T.AIR, e ? 0 : F_DEEP); } const dx = x + (w >> 1) - 1; for (let i = 0; i < 3; i++) set(dx + i, y, T.DOOR, 0);
  const r = { id: m.rooms.length, x, y, w, h, layer, guard: !!guard, vault: !!vault, seen: false }; m.rooms.push(r); return r; }
function roomItem(c, r, kind, ex, off) { const it = addItem(c.m, kind, r.x + (r.w >> 1) + off, r.y + r.h - 2, 1, 1, { layer: r.layer, ...ex }, true); it.free = true; return it; }
export function addItem(m, kind, x, y, w, h, extra, noFill) {
  const it = { id: m.items.length, kind, x, y, w, h, integ: 100, st: 0, seen: false, ...extra }; m.items.push(it);
  if (!noFill) for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) { const c = m.i(i, j), t = m.t[c]; m.it[c] = it.id + 1; m.wat[c] = 0; m.flag[c] = 0; if (air(t) || t === T.ANCIENT || t === T.GAS || t === T.DOOR) m.t[c] = SOLID[m.layerAt(j)]; }
  return it;
}
function finish(m) {
  for (let k = 0; k < m.sh * m.sw; k++) m.sectors.push({ s: 100, cr: 0 });
  m.total = 0; for (let y = 0; y < m.h; y++) for (let x = 0; x < W; x++) { const t = m.t[m.i(x, y)]; if (!air(t) && t !== T.BEDROCK) m.total++; } m.left = m.total;
  for (let b = 0; b < m.sh; b++) { const n = m.bandLeft(b); m.bands.push({ n, done: n === 0 }); } m.dirty.clear();
}
// 調査情報の目当て：まだ掘っていない段に、あとから場所を作る。作れたら m.aim を返す
export function addZone(m, type, y0, rng, opts = {}) {
  const v = type === 'vault', w = v ? 12 : 16, h = v ? 6 : 9, end = m.h - 10; for (let tr = 0; tr < 300; tr++) {
    const x = rng.int(2, W - w - 2), y = rng.int(y0, Math.min(end - h - 3, y0 + 45 + (tr >> 2))); if (y < y0) return null; if (m.items.some(i => i.st !== 2 && i.x < x + w + 1 && i.x + i.w > x - 1 && i.y < y + h + 1 && i.y + i.h > y - 1 && !(i.kind === 'gem' && !v)) || m.rooms.some(r => r.x < x + w + 1 && r.x + r.w > x - 1 && r.y < y + h + 1 && r.y + r.h > y - 1)) continue; let dug = 0; for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) if (m.flag[m.i(i, j)] & F_DUG) dug++; if (dug) continue;
    if (m.plots.some(p => y - 1 < p.b && y + h > p.b)) continue; const layer = m.layerAt(y), c = { m, rng, used: [] }, before = m.left; const solidIn = () => { let n = 0; for (let j = y - 1; j <= y + h; j++) for (let i = x; i < x + w; i++) if (m.solid(i, j)) n++; return n; }, n0 = solidIn();
    if (v) { const r = makeRoom(c, layer, x, y, w, h, false, true); for (const o of [-4, -2, 2, 4]) roomItem(c, r, 'chest', { rar: 3, zone: true }, o); }
    else { const L = []; if (type === 'bones') { const got = new Set([...(opts.bones || []), ...m.items.filter(i => i.kind === 'bone' && i.st !== 2).map(i => i.ref)]), left = rng.shuffle([...Array(GIANT_PARTS).keys()].filter(b => !got.has(b))).slice(0, 3); const far = m.items.filter(i => i.kind === 'bone' && i.st === 0 && !i.seen && i.y > y + 60); while (left.length < 3 && far.length) { const it = far.pop(); for (let j = it.y; j < it.y + it.h; j++) for (let i = it.x; i < it.x + it.w; i++) m.it[m.i(i, j)] = 0; it.st = 2; left.push(it.ref); } left.forEach(b => L.push(['bone', 3, 2, { ref: b, rar: 3 }])); if (!L.length) L.push(['chest', 1, 1, { rar: 3 }], ['chest', 1, 1, { rar: 3 }]); }
      else if (type === 'fossil') for (let q = 0; q < 4; q++) { const f = pickFind(rng, layer, opts.own, 'fossil'); L.push([f.k, f.k === 'fossil' ? 2 : 1, f.k === 'fossil' ? 2 : 1, { ref: f.id, rar: f.r }]); }
      else { for (let q = 0; q < 4; q++) L.push(['part', 1, 1, { rar: 2 }]); const f = pickFind(rng, layer, opts.own); L.push([f.k, f.k === 'fossil' ? 2 : 1, f.k === 'fossil' ? 2 : 1, { ref: f.id, rar: f.r }], ['chest', 1, 1, { rar: 3 }]); }
      for (const [k, a, b, ex] of L) for (let q = 0; q < 50; q++) { const X = rng.int(x, x + w - a), Y = rng.int(y, y + h - b); if (!free(c, X, Y, a, b, 0)) continue; let bad = false; for (let j = Y; j < Y + b; j++) for (let i = X; i < X + a; i++) if (m.it[m.i(i, j)]) bad = true; if (bad) continue; c.used.push([X, Y, a, b]); addItem(m, k, X, Y, a, b, { layer, zone: true, ...ex }); break; } }
    const d = solidIn() - n0; m.left = before + d; m.total += d; for (let b = Math.floor((y - 1) / SY); b <= Math.floor((y + h) / SY); b++) m.bands[b].n = m.bandLeft(b); for (let j = y; j < y + h; j += 4) for (let i = 0; i < W; i += 4) m.mark(i, j); m.aim = { x: x + w / 2, y: y + h / 2, type, layer, found: false }; return m.aim;
  } return null;
}

// ---- 砂・瓦礫・水の流れ ---- 画面のまわりだけ動かす。frozen=重力の輪などで止まる所
export function flow(m, x0, y0, x1, y1, frozen, onFall) {
  x0 = Math.max(1, x0); y0 = Math.max(1, y0); x1 = Math.min(W - 2, x1); y1 = Math.min(m.h - 3, y1); m.tick++;
  const { t, wat } = m, lr = m.tick & 1;
  for (let y = y1; y >= y0; y--) for (let k = x0; k <= x1; k++) {
    const x = lr ? k : x1 + x0 - k, i = y * W + x, c = t[i];
    if (c === T.SAND || c === T.RUBBLE) {
      if (m.it[i] && m.items[m.it[i] - 1].st === 0) continue; // 埋蔵物を抱えたマスは落ちない
      if (frozen && frozen(x, y)) continue;
      const d = i + W; let to = -1, tx = x;
      if (t[d] === T.AIR) to = d;
      else if (c === T.SAND || (m.tick + x) % 3 === 0) { const s = (hash2(x, m.tick) < .5) ? 1 : -1; for (const q of [s, -s]) if (t[i + q] === T.AIR && t[d + q] === T.AIR) { to = d + q; tx = x + q; break; } }
      if (to >= 0) { t[to] = c; t[i] = T.AIR; m.flag[i] |= F_DUG; m.dmg[to] = m.dmg[i]; m.dmg[i] = 0; const wt = wat[to]; wat[to] = 0; wat[i] = wt; m.mark(x, y); m.mark(tx, y + 1); if (onFall) onFall(tx, y + 1, c); }
    } else if (c === T.AIR && wat[i]) {
      if (frozen && frozen(x, y)) continue;
      let v = wat[i]; const d = i + W;
      if (t[d] === T.AIR && wat[d] < 8) { const q = Math.min(v, 8 - wat[d]); wat[d] += q; v -= q; }
      else if (t[d] === T.LAVA) { t[d] = T.RUBBLE; m.left++; m.total++; m.mark(x, y + 1); v = Math.max(0, v - 4); if (onFall) onFall(x, y + 1, T.LAVA); }
      if (v > 0) { const a = lr ? 1 : -1; for (const q of [a, -a]) if (t[i + q] === T.AIR && wat[i + q] < v) { const mv = Math.max(1, (v - wat[i + q]) >> 1); if (v === 1 && wat[d] >= 8 && t[d] === T.AIR) break; if (v - mv < 0) break; if (v === 1 && hash2(x, y, m.tick) < .6) break; wat[i + q] += mv; v -= mv; if (v <= 0) break; } }
      if (v <= 2 && hash2(x, y, m.tick + 5) < .03) v--; // うすい水はやがて消える
      wat[i] = v;
    }
  }
}

// ---- 保存 ---- 連長圧縮してbase64へ。取った物は残さない
export function pack(a) { const o = []; for (let i = 0; i < a.length;) { const v = a[i]; let n = 1; while (n < 255 && i + n < a.length && a[i + n] === v) n++; o.push(n, v); i += n; } let s = ''; for (let i = 0; i < o.length; i += 4096) s += String.fromCharCode(...o.slice(i, i + 4096)); return btoa(s); }
export function unpack(s, len) { const b = atob(s), a = new Uint8Array(len); let p = 0; for (let i = 0; i + 1 < b.length; i += 2) { const n = b.charCodeAt(i), v = b.charCodeAt(i + 1); for (let k = 0; k < n && p < len; k++) a[p++] = v; } if (p !== len) throw new Error('地形データの長さが合いません'); return a; }
const KINDS = ['gem', 'coin', 'chest', 'part', 'fossil', 'relic', 'bone', 'key', 'core', 'bag'];
export function saveMap(m) { return { v: 3, h: m.h, t: pack(m.t), w: pack(m.wat), f: pack(m.flag), items: m.items.filter(i => i.st !== 2).map(i => [KINDS.indexOf(i.kind), i.x, i.y, i.w, i.h, i.st, i.seen ? 1 : 0, i.ref ?? 0, i.rar || 1, Math.round(i.integ), i.free ? 1 : 0, i.zone ? 1 : 0, i.st === 1 ? +i.px.toFixed(2) : 0, i.st === 1 ? +i.py.toFixed(2) : 0, i.n || 0, i.val || 0]), camps: m.camps, rooms: m.rooms, layers: m.layers, rows: m.rows, hp: m.hp, rule: m.rule, from: m.from, to: m.to, tier: m.tier, aim: m.aim || null, sec: m.sectors.map(s => Math.round(s.s)), bands: m.bands.map(b => [b.n, b.done ? 1 : 0]), total: m.total, best: m.best }; }
export function loadMap(d) {
  if (d.v !== 3) throw new Error('古い形の地形です'); const m = new GameMap(d.h), n = W * d.h; m.t = unpack(d.t, n); m.wat = unpack(d.w, n); m.flag = unpack(d.f, n); Object.assign(m, { plots: plotsFor(d.rows, d.layers.length), camps: d.camps, rooms: d.rooms, layers: d.layers, rows: d.rows, hp: d.hp, rule: d.rule, from: d.from, to: d.to, tier: d.tier, aim: d.aim, total: d.total, best: d.best });
  m.items = d.items.map((a, id) => ({ id, kind: KINDS[a[0]], x: a[1], y: a[2], w: a[3], h: a[4], st: a[5], seen: !!a[6], ref: a[7], rar: a[8], integ: a[9], free: !!a[10], zone: !!a[11], px: a[12], py: a[13], n: a[14] || undefined, val: a[15], vx: 0, vy: 0, age: 1, layer: m.layerAt(a[2]) }));
  m.sectors = d.sec.map(s => ({ s, cr: 0 })); m.bands = d.bands.map(([n, q]) => ({ n, done: !!q })); let left = 0; for (const t of m.t) if (!air(t) && t !== T.BEDROCK) left++; m.left = left;
  for (const it of m.items) if (it.st === 0 && !it.free) for (let j = it.y; j < it.y + it.h; j++) for (let i = it.x; i < it.x + it.w; i++) if (m.solid(i, j)) m.it[m.i(i, j)] = it.id + 1; return m; // 掘り終わったマスには印を付けない
}
