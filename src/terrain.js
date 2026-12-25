// 地形：生成・掘る・砂と水の流れ。DOMに触らないのでNodeでそのまま試せる。
import { T, SITES, RULES, FINDS, KEYS, GIANT_PARTS } from './data.js';
import { Rng, hash2, vnoise, fbm, hashStr, clamp } from './rng.js';
export const W = 72, TOP = 8, LH = 78, CH = 8, SX = 12, SY = 10;
export const F_DEEP = 1, F_DUG = 2;

export class GameMap {
  constructor(h) {
    this.w = W; this.h = h; const n = W * h;
    this.t = new Uint8Array(n); this.wat = new Uint8Array(n); this.flag = new Uint8Array(n); this.dmg = new Float32Array(n);
    this.it = new Int16Array(n); this.items = []; this.objs = []; this.camps = []; this.rooms = []; this.layers = [];
    this.dirty = new Set(); this.sw = W / SX; this.sh = Math.ceil(h / SY); this.sectors = [];
    this.tick = 0;
  }
  i(x, y) { return y * W + x; }
  in(x, y) { return x >= 0 && y >= 0 && x < W && y < this.h; }
  get(x, y) { return x < 0 || x >= W || y >= this.h || y < 0 ? T.BEDROCK : this.t[y * W + x]; }
  solid(x, y) { const t = this.get(x, y); return t !== T.AIR && t !== T.LAVA; }
  water(x, y) { return this.in(x, y) ? this.wat[y * W + x] : 0; }
  mark(x, y) { const a = (x - 2) >> 3, b = (x + 2) >> 3, c = (y - 2) >> 3, d = (y + 2) >> 3; for (let j = c; j <= d; j++) for (let i = a; i <= b; i++) this.dirty.add(j * 64 + i); }
  set(x, y, t) { if (!this.in(x, y)) return; const i = y * W + x; if (this.t[i] === t) return; this.t[i] = t; this.dmg[i] = 0; if (t !== T.AIR && t !== T.LAVA) this.wat[i] = 0; this.mark(x, y); }
  layerAt(y) { const n = this.layers.length; return this.layers[clamp(Math.floor((y - TOP) / LH), 0, n - 1)]; }
  layerIdx(y) { return clamp(Math.floor((y - TOP) / LH), 0, this.layers.length - 1); }
  depth(y) { return Math.round(clamp(this.from + (y - TOP) / (this.h - TOP - 6) * (this.to - this.from), this.from, this.to)); }
  rowOf(m) { return TOP + (m - this.from) / (this.to - this.from) * (this.h - TOP - 6); }
  sector(x, y) { return this.sectors[Math.floor(y / SY) * this.sw + Math.floor(x / SX)]; }
}

const SOLID = { topsoil: T.SOIL, sand: T.ROCK, straw: T.SOIL, ice: T.ICE, water: T.ROCK, machine: T.ROCK, abyss: T.ROCK };

export function siteLayers(site, rule) { return rule && RULES[rule] && RULES[rule].layers || site.layers; }
export const giantOf = siteId => SITES.find(s => s.id === siteId).giant;

function cell(key, x, y, y0, s, rule) {
  const n = fbm(x / 9, y / 7, s, 3), m = fbm(x / 5, y / 5, s + 90, 2), c = fbm(x / 11, y / 6, s + 200, 3), v = hash2(x, y, s + 7);
  const cave = (k) => c > k;
  switch (key) {
    case 'topsoil': if (cave(.715)) return T.AIR; if (n > .63) return T.ROCK; if (m > .72) return T.RUBBLE; return T.SOIL;
    case 'sand': { const shelf = vnoise(x / 9, y / 3.2, s + 33); if (cave(.70)) return T.AIR; if (shelf > .74) return T.ROCK; if (n < .28) return T.SOIL; if (m > .74) return T.RUBBLE; return T.SAND; }
    case 'straw': if (cave(.70)) return T.AIR; if (n < .37) return T.SOIL; if (m > .69) return T.RUBBLE; if (n > .69) return T.ROCK; if (vnoise(x / 2, y / 9, s + 44) > .93) return T.ANCIENT; return T.STRAW;
    case 'ice': if (cave(.69)) return T.AIR; if (n > .66) return T.ROCK; if (m > .75) return T.RUBBLE; return T.ICE;
    case 'water': if (cave(.62)) return T.AIR; if (n > .6) return T.ROCK; if (n < .33) return T.SAND; if (m > .72) return T.RUBBLE; return T.SOIL;
    case 'machine': { const bx = Math.floor(x / 6), by = Math.floor(y / 5), b = hash2(bx, by, s + 5); if (cave(.72)) return T.AIR; if (b > .82 && (y % 5 < 3)) return T.AIR; if (b < .2) return T.METAL; if (b < .42) return T.RUBBLE; if (b < .47 && (x % 6 === 0 || y % 5 === 0)) return T.ANCIENT; return n > .68 ? T.METAL : T.ROCK; }
    case 'abyss': if (cave(.61)) return T.AIR; if (m > .74) return T.RUBBLE; if (n < .27) return T.SOIL; if (n > .72) return T.METAL; return T.ROCK;
  }
  return T.SOIL;
}

// opts: {seed, site, rule, bones:[見つけた部位], keys:{手に入れた機械}, intel:{type,layer}, tutorial}
export function genMap(opts) {
  const site = SITES.find(s => s.id === opts.site) || SITES[0], rule = opts.rule || 'none';
  const layers = opts.tutorial ? ['topsoil'] : siteLayers(site, rule), h = opts.tutorial ? 34 : TOP + LH * layers.length + 8;
  const m = new GameMap(h); m.layers = layers; m.from = opts.tutorial ? 0 : site.from; m.to = opts.tutorial ? 60 : site.to; m.tier = site.tier;
  const s = hashStr(opts.seed + '|' + site.id + '|' + rule), rng = new Rng(s), ns = s % 100000;
  if (opts.tutorial) return tutorialMap(m, rng);
  // 1. 地層を敷く
  for (let y = 0; y < h; y++) for (let x = 0; x < W; x++) {
    let t;
    if (y < 2 || y >= h - 2 || x < 1 || x >= W - 1) t = T.BEDROCK;
    else {
      const li = m.layerIdx(y + (fbm(x / 8, 0, ns + 3) - .5) * 9), k = layers[li];
      t = y < TOP + 1 ? (layers[0] === 'topsoil' ? T.SOIL : SOLID[layers[0]]) : cell(k, x, y, TOP, ns + li * 1000, rule);
      if (rule === 'dune' && t !== T.SAND && t !== T.AIR && hash2(x >> 1, y >> 1, ns) < .35) t = T.SAND;
    }
    m.t[y * W + x] = t; if (t === T.AIR) m.flag[y * W + x] = F_DEEP;
  }
  const fill = (x0, y0, w, hh, t, f) => { for (let y = y0; y < y0 + hh; y++) for (let x = x0; x < x0 + w; x++) if (m.in(x, y) && m.t[m.i(x, y)] !== T.BEDROCK) { m.t[m.i(x, y)] = t; m.wat[m.i(x, y)] = 0; if (f !== undefined) m.flag[m.i(x, y)] = f; } };
  const used = []; const free = (x, y, w, hh, pad = 1) => !used.some(r => x - pad < r[0] + r[2] && x + w + pad > r[0] && y - pad < r[1] + r[3] && y + hh + pad > r[1]);
  // 2. 出発点と中継所
  const camp = (cx, y, k) => { fill(cx - 5, y - 5, 11, 5, T.AIR, F_DEEP); fill(cx - 5, y, 11, 1, T.SOIL, 0); fill(cx - 1, y, 3, 1, T.BEDROCK); fill(cx - 5, y - 6, 11, 1, SOLID[m.layerAt(y - 6)]); used.push([cx - 6, y - 7, 13, 9]); m.camps.push({ x: cx + .5, y, k, on: false, used: false }); };
  camp(W >> 1, TOP, 0); m.camps[0].on = m.camps[0].used = true;
  const segs = layers.length * 2; for (let k = 1; k < segs; k++) camp(rng.int(14, W - 15), TOP + Math.round(LH / 2) * k, k);
  // 最深部の広間
  { const cx = rng.int(20, W - 21), y = h - 4; fill(cx - 9, y - 8, 19, 8, T.AIR, F_DEEP); fill(cx - 9, y, 19, 1, T.ANCIENT, 0); used.push([cx - 10, y - 9, 21, 12]); m.bottom = { x: cx, y }; m.camps.push({ x: cx - 6.5, y, k: segs, on: false, used: false }); }
  // 3. 遺跡の部屋
  const makeRoom = (k, li, x, y, w, hh, old, extra = {}) => {
    used.push([x - 4, y, w + 8, hh]); const id = m.rooms.length, side = rng.chance(.5) ? -1 : 1, room = { id, x, y, w, h: hh, side, open: false, halted: false, seen: false, layer: k, guard: old, ...extra };
    fill(x, y, w, hh, T.ANCIENT, 0); fill(x + 1, y + 1, w - 2, hh - 2, T.AIR, F_DEEP);
    const dx = side < 0 ? x : x + w - 1, fy = y + hh - 1; fill(dx, fy - 3, 1, 3, T.DOOR); const px = side < 0 ? x - 3 : x + w; fill(px, fy - 3, 3, 3, T.AIR, F_DEEP); fill(px, fy, 3, 1, T.ANCIENT, 0);
    m.objs.push({ type: 'lever', x: side < 0 ? x - 1.5 : x + w + 1.5, y: fy, room: id, on: false }); const far = side < 0 ? x + w - 2.5 : x + 2.5;
    if (old) { m.objs.push({ type: 'console', x: far, y: fy, room: id, on: false, p: 0 }); const nt = k === 'straw' ? 1 : 2; for (let q = 0; q < nt; q++) m.objs.push(k === 'machine' && q ? { type: 'crush', x: x + w / 2 + .5, y: y + 1, len: hh - 2, room: id, ph: rng.range(0, 3) } : { type: 'beam', x: x + 1, y: fy - 1 - q * 2 + .5, len: w - 2, room: id, ph: rng.range(0, 4) }); }
    room.slot = [side < 0 ? x + w - (old ? 5 : 3) : x + (old ? 4 : 2), fy]; m.rooms.push(room); return room;
  };
  // 調査情報の目当ての場所
  const I = opts.intel, ili = I ? layers.lastIndexOf(I.layer) : -1; let vault = null;
  if (ili >= 0) for (let tr = 0; tr < 200; tr++) { const v = I.type === 'vault', w = v ? 12 : 16, hh = v ? 5 : 11, x = rng.int(8, W - w - 9), y = rng.int(TOP + ili * LH + 14, TOP + ili * LH + LH - hh - 8); if (!free(x - 3, y, w + 6, hh, 1)) continue; m.aim = { x: x + w / 2, y: y + hh / 2, li: ili, type: I.type, layer: I.layer, found: false }; if (v) vault = makeRoom(I.layer, ili, x, y, w, hh, false, { vault: true }); else m.zone = [x, y, w, hh]; break; }
  layers.forEach((k, li) => {
    const y0 = TOP + li * LH, old = k === 'straw' || k === 'machine' || k === 'abyss', n = (old ? 2 : 1) * (rule === 'gears' ? 2 : 1);
    for (let a = 0; a < n; a++) for (let tr = 0; tr < 60; tr++) { const w = old ? rng.int(13, 17) : 9, hh = old ? 7 : 5, x = rng.int(6, W - w - 7), y = rng.int(y0 + 8, y0 + LH - hh - 6); if (!free(x - 3, y, w + 6, hh, 1) || (m.zone && x < m.zone[0] + m.zone[2] + 4 && x + w > m.zone[0] - 4 && y < m.zone[1] + m.zone[3] && y + hh > m.zone[1])) continue; makeRoom(k, li, x, y, w, hh, old); break; }
  });
  // 4. 埋蔵物
  const put = (kind, li, w, hh, extra, tries = 80) => {
    const y0 = TOP + li * LH;
    for (let k = 0; k < tries; k++) { const x = rng.int(4, W - w - 5), y = rng.int(y0 + 5, y0 + LH - hh - 3); if (!free(x, y, w, hh, 1)) continue; used.push([x, y, w, hh]); return addItem(m, kind, x, y, w, hh, { layer: layers[li], ...extra }); }
    return null;
  };
  const inZone = (kind, w, hh, extra) => { const [zx, zy, zw, zh] = m.zone; for (let k = 0; k < 60; k++) { const x = rng.int(zx, zx + zw - w), y = rng.int(zy, zy + zh - hh); if (!free(x, y, w, hh, 0)) continue; used.push([x, y, w, hh]); return addItem(m, kind, x, y, w, hh, { layer: layers[ili], zone: true, ...extra }); } return null; };
  const bonesLeft = []; for (let b = 0; b < GIANT_PARTS; b++) if (!(opts.bones || []).includes(b)) bonesLeft.push(b);
  const boneOrder = rng.shuffle(bonesLeft), nB = Math.min(5, boneOrder.length);
  if (m.zone && I.type === 'bones') for (let b = nB; b < Math.min(nB + 4, boneOrder.length); b++) inZone('bone', 3, 2, { ref: boneOrder[b], rar: 3 });
  if (m.zone && I.type === 'fossil') { const pool = FINDS.filter(f => f.l.includes(I.layer) && f.k === 'fossil'), p2 = pool.length ? pool : FINDS.filter(f => f.l.includes(I.layer)); for (let b = 0; b < 5; b++) { const f = rng.pick(p2); inZone('fossil', 2, 2, { ref: f.id, rar: f.r }); } }
  if (m.zone && I.type === 'machine') { for (let b = 0; b < 5; b++) inZone('part', 1, 1, { rar: 2 }); inZone('chest', 1, 1, { rar: 3 }); const f = rng.pick(FINDS.filter(q => q.l.includes(I.layer))); inZone('relic', 1, 1, { ref: f.id, rar: f.r }); }
  for (let b = 0; b < nB; b++) put('bone', b % layers.length, 3, 2, { ref: boneOrder[b], rar: 3 });
  const roomItem = (room, kind, extra, off = 0) => { const it = addItem(m, kind, room.slot[0] + off, room.slot[1] - 1, 1, 1, { layer: room.layer, ...extra }, true); it.free = true; return it; };
  layers.forEach((k, li) => {
    const pool = FINDS.filter(f => f.l.includes(k)); const pickF = () => { const ws = pool.map(f => [0, 10, 6, 3, 1.2][f.r]); let r = rng.next() * ws.reduce((a, b) => a + b, 0), q = 0; while ((r -= ws[q]) > 0 && q < pool.length - 1) q++; return pool[q]; };
    const nf = 6; for (let a = 0; a < nf; a++) { const f = pickF(); f.k === 'fossil' ? put('fossil', li, 2, 2, { ref: f.id, rar: f.r }) : put('relic', li, 1, 1, { ref: f.id, rar: f.r }); }
    for (let a = 0; a < 3; a++) put('chest', li, 1, 1, { rar: 2 });
    for (let a = 0; a < (k === 'machine' ? 5 : 3); a++) put('part', li, 1, 1, { rar: 2 });
    for (let a = 0; a < 15; a++) put('coin', li, 1, 1, { rar: 1, n: rng.int(2, 4) });
    // 宝石は、かたまりで埋まる
    for (let a = 0; a < 17; a++) { const n = rng.int(2, 5), y0 = TOP + li * LH, cx = rng.int(5, W - 6), cy = rng.int(y0 + 3, y0 + LH - 4), col = rng.int(0, 3), big = rng.chance(.08); for (let q = 0; q < n; q++) { const x = cx + rng.int(-2, 2), y = cy + rng.int(-2, 2); if (free(x, y, 1, 1, 0)) { used.push([x, y, 1, 1]); addItem(m, 'gem', x, y, 1, 1, { layer: k, rar: big && !q ? 3 : 1, ref: col }); } } }
    // 鉱脈は、つながって伸びる
    for (let a = 0; a < 11; a++) { let x = rng.int(4, W - 5), y = rng.int(TOP + li * LH + 3, TOP + li * LH + LH - 4), dx = rng.pick([-1, 1]), n = rng.int(5, 11); while (n--) { const i = m.i(x, y); if (m.t[i] !== T.AIR && m.t[i] < T.ANCIENT && free(x, y, 1, 1, 0)) m.t[i] = T.METAL; if (rng.chance(.6)) x += dx; else y += rng.pick([-1, 1]); x = clamp(x, 3, W - 4); y = clamp(y, TOP + 2, h - 6); } }
    const ng = { topsoil: 4, abyss: 8, machine: 6 }[k] ?? 5;
    for (let a = 0; a < ng; a++) { const x = rng.int(5, W - 7), y = rng.int(TOP + li * LH + 6, TOP + li * LH + LH - 6); if (free(x, y, 3, 2, 0)) for (const [ax, ay] of [[0, 0], [1, 0], [0, 1], [1, 1], [2, 0]]) if (hash2(x + ax, y + ay, ns) > .2) { m.t[m.i(x + ax, y + ay)] = T.GAS; } }
    // 巣
    for (let a = 0; a < 2; a++) for (let tr = 0; tr < 40; tr++) { const x = rng.int(6, W - 12), y = rng.int(TOP + li * LH + 8, TOP + li * LH + LH - 9); if (!free(x, y, 5, 3, 1)) continue; used.push([x, y, 5, 3]); fill(x, y, 5, 3, T.AIR, F_DEEP); const kind = ['topsoil', 'sand', 'straw'].includes(k) ? 'mole' : 'worm'; m.objs.push({ type: 'nest', kind, x: x + 2.5, y: y + 3, seen: false }); fill(x, y + 3, 5, 1, SOLID[k], 0); addItem(m, 'gem', x + 1, y + 2, 1, 1, { layer: k, rar: 2, ref: 0 }, true).free = true; addItem(m, 'coin', x + 3, y + 2, 1, 1, { layer: k, rar: 1, n: 3 }, true).free = true; break; }
    // 水・溶岩
    if (k === 'water') for (let y = TOP + li * LH + 3; y < TOP + li * LH + LH; y++) for (let x = 2; x < W - 2; x++) { const i = m.i(x, y); if (m.t[i] === T.AIR && free(x, y, 1, 1, 0) && vnoise(x / 14, y / 12, ns + 71) > .42) m.wat[i] = 8; }
    if (k === 'water' || k === 'ice') for (let a = 0; a < 3; a++) { const x = rng.int(6, W - 7), y = rng.int(TOP + li * LH + 10, TOP + li * LH + LH - 12); if (free(x, y, 1, 1, 1)) { used.push([x, y, 1, 1]); m.objs.push({ type: 'spring', x: x + .5, y, left: 90, on: false }); m.t[m.i(x, y)] = T.SOIL; } }
    if (k === 'machine' || k === 'abyss') for (let y = TOP + li * LH + 6; y < TOP + li * LH + LH - 2; y++) for (let x = 2; x < W - 2; x++) { const i = m.i(x, y); if (m.t[i] === T.AIR && free(x, y, 1, 1, 0) && m.solid(x, y + 1) && vnoise(x / 8, y / 8, ns + 72) > (k === 'abyss' ? .6 : .72)) m.t[i] = T.LAVA; }
  });
  // 部屋の中身：未発見の古代機械があれば最優先
  for (const key of KEYS) if (key.site === site.id && !(opts.keys || {})[key.id] ) { const room = m.rooms.find(r => r.layer === key.layer && !r.key && !r.vault); if (room) { room.key = true; roomItem(room, 'key', { ref: key.id, rar: 4 }); } }
  if (vault) for (const o of [-4, -2, 2, 4]) { const x = vault.x + 5 + o; const it = addItem(m, 'chest', x, vault.slot[1] - 1, 1, 1, { layer: I.layer, rar: 3 }, true); it.free = true; }
  for (const r of m.rooms) { if (!r.key) { const pool = FINDS.filter(f => f.l.includes(r.layer) && f.r >= 2 && f.k === 'relic'), p2 = pool.length ? pool : FINDS.filter(f => f.l.includes(r.layer)); const f = rng.pick(p2); roomItem(r, 'relic', { ref: f.id, rar: f.r }); } roomItem(r, 'chest', { rar: 3 }, r.side < 0 ? -2 : 2); }
  if (site.id === 'abyss' && rule === 'none') { const it = addItem(m, 'core', m.bottom.x, m.bottom.y - 2, 1, 1, { layer: 'abyss', rar: 4 }, true); it.free = true; } else { const it = addItem(m, 'chest', m.bottom.x + 3, m.bottom.y - 1, 1, 1, { layer: layers[layers.length - 1], rar: 4 }, true); it.free = true; }
  finish(m); return m;
}

function addItem(m, kind, x, y, w, h, extra, noFill) {
  const it = { id: m.items.length, kind, x, y, w, h, integ: 100, st: 0, seen: false, ...extra }; m.items.push(it);
  if (!noFill) for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) { const c = m.i(i, j), t = m.t[c]; m.it[c] = it.id + 1; m.wat[c] = 0; m.flag[c] = 0; if (t === T.AIR || t === T.LAVA || t === T.ANCIENT || t === T.GAS) { const k = m.layerAt(j); m.t[c] = SOLID[k]; } }
  return it;
}
function finish(m) {
  for (let sy = 0; sy < m.sh; sy++) for (let sx = 0; sx < m.sw; sx++) { let n = 0; for (let y = sy * SY; y < Math.min(m.h, sy * SY + SY); y++) for (let x = sx * SX; x < sx * SX + SX; x++) { const t = m.t[m.i(x, y)]; if (t && t !== T.ANCIENT && t !== T.BEDROCK && t !== T.LAVA && t !== T.DOOR) n++; } m.sectors.push({ n, c: 0, done: n < 40, s: 100, cr: 0 }); }
  m.dirty.clear();
}

// 練習用の小さな坑道：土の壁→砂の部屋→化石
function tutorialMap(m, rng) {
  for (let y = 0; y < m.h; y++) for (let x = 0; x < W; x++) m.t[m.i(x, y)] = (y < 2 || y >= m.h - 2 || x < 1 || x > 59 || y > 16) ? T.BEDROCK : (fbm(x / 6, y / 5, 5) > .64 ? T.ROCK : T.SOIL);
  const f = (x0, y0, w, h, t, deep) => { for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) { m.t[m.i(x, y)] = t; m.flag[m.i(x, y)] = deep ? F_DEEP : 0; } };
  f(6, 9, 12, 5, T.AIR, 1); f(18, 9, 8, 6, T.SOIL); f(26, 7, 13, 7, T.AIR, 1); f(28, 7, 9, 7, T.SAND); f(39, 9, 5, 6, T.SOIL); f(44, 8, 14, 6, T.AIR, 1); f(5, 14, 54, 3, T.SOIL); f(26, 6, 13, 1, T.ROCK); f(44, 7, 14, 1, T.ROCK); f(4, 14, 14, 1, T.BEDROCK);
  m.camps.push({ x: 9.5, y: 14, k: 0, on: true, used: true }); m.bottom = { x: 50, y: 14 };
  for (const [x, y, c] of [[20, 11, 0], [21, 12, 0], [23, 11, 0], [30, 12, 1], [33, 10, 1], [35, 12, 1], [41, 11, 2], [42, 12, 2]]) addItem(m, 'gem', x, y, 1, 1, { layer: 'topsoil', rar: 1, ref: c });
  f(44, 14, 16, 3, T.BEDROCK); f(51, 8, 9, 9, T.BEDROCK); f(51, 12, 5, 2, T.SOIL); /* 上も下も回りこめない一本道 */ addItem(m, 'fossil', 53, 12, 2, 2, { layer: 'topsoil', rar: 1, ref: 'ammon' });
  finish(m); m.tutorial = true; return m;
}

// ---- 砂・瓦礫・水の流れ ---- 画面のまわりだけ動かす。blocked(x,y)=体やアンカーで止まる所
export function flow(m, x0, y0, x1, y1, blocked, frozen, onFall) {
  x0 = Math.max(1, x0); y0 = Math.max(1, y0); x1 = Math.min(W - 2, x1); y1 = Math.min(m.h - 3, y1); m.tick++;
  const { t, wat } = m, lr = m.tick & 1;
  for (let y = y1; y >= y0; y--) for (let k = x0; k <= x1; k++) {
    const x = lr ? k : x1 + x0 - k, i = y * W + x, c = t[i];
    if (c === T.SAND || c === T.RUBBLE) {
      if (m.it[i] && m.items[m.it[i] - 1].st === 0) continue; // 埋蔵物を抱えたマスは落ちない
      if (frozen && frozen(x, y)) continue;
      const d = i + W; let to = -1, tx = x;
      if (t[d] === T.AIR && !blocked(x, y + 1)) to = d;
      else if (c === T.SAND || (m.tick + x) % 3 === 0) { const s = (hash2(x, m.tick) < .5) ? 1 : -1; for (const q of [s, -s]) if (t[i + q] === T.AIR && t[d + q] === T.AIR && !blocked(x + q, y + 1) && !blocked(x + q, y)) { to = d + q; tx = x + q; break; } }
      if (to >= 0) { t[to] = c; t[i] = T.AIR; m.flag[i] |= F_DUG; m.dmg[to] = m.dmg[i]; m.dmg[i] = 0; const wt = wat[to]; wat[to] = 0; wat[i] = wt; m.mark(x, y); m.mark(tx, y + 1); if (onFall) onFall(tx, y + 1, c); }
    } else if (c === T.AIR && wat[i]) {
      if (frozen && frozen(x, y)) continue;
      let v = wat[i]; const d = i + W;
      if (t[d] === T.AIR && wat[d] < 8) { const q = Math.min(v, 8 - wat[d]); wat[d] += q; v -= q; }
      else if (t[d] === T.LAVA) { t[d] = T.ROCK; m.mark(x, y + 1); v = Math.max(0, v - 4); if (onFall) onFall(x, y + 1, T.LAVA); }
      if (v > 0) { const a = lr ? 1 : -1; for (const q of [a, -a]) if (t[i + q] === T.AIR && wat[i + q] < v) { const mv = Math.max(1, (v - wat[i + q]) >> 1); if (v === 1 && wat[d] >= 8 && t[d] === T.AIR) break; if (v - mv < 0) break; if (v === 1 && hash2(x, y, m.tick) < .6) break; wat[i + q] += mv; v -= mv; if (v <= 0) break; } }
      if (v === 1 && hash2(x, y, m.tick + 5) < .02) v = 0; // うすい水はやがて消える
      wat[i] = v;
    }
  }
}
export function flowDir(m, x, y) { x = Math.floor(x); y = Math.floor(y); const w = m.water(x, y); if (!w) return 0; const l = m.solid(x - 1, y) ? w : m.water(x - 1, y), r = m.solid(x + 1, y) ? w : m.water(x + 1, y); return clamp((l - r) / 4, -1, 1) || 0; }

// ---- 保存 ---- 連長圧縮してbase64へ
export function pack(a) { const o = []; for (let i = 0; i < a.length;) { const v = a[i]; let n = 1; while (n < 255 && i + n < a.length && a[i + n] === v) n++; o.push(n, v); i += n; } let s = ''; for (let i = 0; i < o.length; i += 4096) s += String.fromCharCode(...o.slice(i, i + 4096)); return btoa(s); }
export function unpack(s, len) { const b = atob(s), a = new Uint8Array(len); let p = 0; for (let i = 0; i + 1 < b.length; i += 2) { const n = b.charCodeAt(i), v = b.charCodeAt(i + 1); for (let k = 0; k < n && p < len; k++) a[p++] = v; } if (p !== len) throw new Error('地形データの長さが合いません'); return a; }
export function saveMap(m) { return { h: m.h, t: pack(m.t), w: pack(m.wat), f: pack(m.flag), items: m.items, objs: m.objs, camps: m.camps, rooms: m.rooms, layers: m.layers, from: m.from, to: m.to, tier: m.tier, bottom: m.bottom, tutorial: !!m.tutorial, aim: m.mark, sec: m.sectors.map(s => [s.n, s.c, s.done ? 1 : 0, Math.round(s.s)]) }; }
export function loadMap(d) { const m = new GameMap(d.h), n = W * d.h; m.t = unpack(d.t, n); m.wat = unpack(d.w, n); m.flag = unpack(d.f, n); Object.assign(m, { items: d.items, objs: d.objs, camps: d.camps, rooms: d.rooms, layers: d.layers, from: d.from, to: d.to, tier: d.tier, bottom: d.bottom, tutorial: d.tutorial, aim: d.aim }); m.sectors = d.sec.map(([n, c, q, v]) => ({ n, c, done: !!q, s: v, cr: 0 })); for (const it of m.items) if (it.st === 0 && !it.free) for (let j = it.y; j < it.y + it.h; j++) for (let i = it.x; i < it.x + it.w; i++) m.it[m.i(i, j)] = it.id + 1; return m; }
