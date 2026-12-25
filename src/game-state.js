// 発掘1回ぶんの進行（Run）と、地上での解析・売買・解放
import { T, MATS, SITES, RULES, GIANT_PARTS, GIANT_RP, SETS, SET_RP, TOOLS, BASIC, BRANCH_COST, SUPPLY, RESEARCH, RESTORE_RP, AUTOS, KEYS, FINDS, INTEL } from './data.js';
import { Rng, clamp, hashStr } from './rng.js';
import { genMap, flow, W, TOP, F_DUG, F_DEEP, SX, SY, saveMap, loadMap, giantOf, flowDir } from './terrain.js';
import { newPlayer, stepPlayer, overlaps } from './player.js';
import { stepTool, explode } from './tools.js';
import { stepCreatures, populate, hitCreatures } from './creatures.js';
import { offers, progress } from './contracts.js';
import { keyOf, TIER, FIND, findValue, setDone, siteRate, boneRate } from './museum.js';

export function trapState(o, time) { if (o.type === 'beam') { const q = (time + o.ph) % 4.2; return q < 2.4 ? 0 : q < 3.3 ? 1 : 2; } const q = (time + o.ph) % 3.6; return q < 1.6 ? 0 : q < 2 ? (q - 1.6) / .4 : q < 2.5 ? 1 : 1 - (q - 2.5) / 1.1; }
const zero = () => ({ dug: 0, depth: 0, bales: 0, bones: 0, parts: 0, chest_sand: 0, chests: 0, ruinPeace: 0, gems: 0, coins: 0, comboMax: 0, sandV: 0, strawV: 0, sectors: 0, iceMax: 0, drain: 0, metal: 0, moles: 0, halts: 0, propped: 0, camps: 0, bombs: 0, pillars: 0, hits: 0, guardKills: 0, collapses: 0 });
const KEEP = ['site', 'rule', 'seed', 'tier', 'time', 'mult', 'haul', 'safe', 'finds', 'unk', 'straw', 'bales', 'gemHand', 'stats', 'pillars', 'pillN', 'bombN', 'load', 'sel', 'contracts', 'tank', 'custom', 'tutorial', 'tstep', 'usedGuard', 'topDepth', 'newBones', 'spawnT', 'droneT', 'cprog', 'supply', 'campK', 'caught', 'bottom'];
export const CRACK = 40; // 周りの安定度がこれを切ると、ひびが見え始める
const HURT = { lava: .1, worm: .08, guardian: .14, gas: .12, trap: .12 }, HURTN = { lava: 3, worm: 7, guardian: 8, gas: 6, trap: 6 };

export class Run {
  constructor(meta, o = {}) {
    this.meta = meta; this.ev = []; this.p = null; this.nid = 1; this.queue = []; this.bombs = []; this.fields = []; this.fires = new Map(); this.creatures = []; this.live = []; this.cd = { anchor: 0, sonar: 0, phase: 0, ping: 0 }; this.targets = []; this.risks = []; this.riskAge = {}; this.combo = 0; this.comboT = 0; this.murk = 0; this.lure = 0; this.act = null; this.bombCd = 0; this.over = null; this.flowT = 0; this.spanT = 0; this.scanT = 0; this.sectorNow = null; this.press = false; this.heat = 0; this.quakes = [];
    if (o.restore) { const d = o.restore; for (const k of KEEP) if (d[k] !== undefined) this[k] = d[k]; this.map = loadMap(d.map); this.rng = new Rng(d.rs); this.p = Object.assign(newPlayer(d.p.x, d.p.y), { face: d.p.face, inv: 1.5 }); this.setup(); for (const it of this.map.items) if (it.st === 1) this.live.push(it); for (const c of d.cr || []) { this.creatures.push({ ...c, trail: [] }); this.nid = Math.max(this.nid, c.id + 1); } return; }
    const siteId = o.site || meta.site, S = SITES.find(s => s.id === siteId); this.site = siteId; this.rule = o.rule || 'none'; this.seed = o.seed ?? (meta.base + ':' + meta.runs); this.custom = !!o.custom; this.tutorial = !!o.tutorial; this.tstep = 0; this.tier = S.tier;
    this.map = genMap({ seed: this.seed, site: siteId, rule: this.rule, bones: this.custom ? [] : meta.bones[siteId] || [], keys: this.custom ? Object.fromEntries(KEYS.map(q => [q.id, true])) : meta.keys, intel: o.intel, tutorial: this.tutorial }); this.rng = new Rng(hashStr(this.seed + '/run'));
    const l = o.load || meta.load; this.load = { main: l.main.slice(), aux: l.aux }; this.supply = { ...(o.supply || {}) }; this.sel = 0; this.time = 0; this.mult = 1; this.haul = { mats: 0, gems: 0 }; this.safe = 0; this.finds = []; this.unk = []; this.straw = 0; this.bales = 0; this.gemHand = 0; this.stats = zero(); this.pillars = []; this.contracts = o.contracts || []; this.tank = 0; this.usedGuard = false; this.newBones = []; this.spawnT = 22; this.droneT = 75; this.topDepth = 0; this.cprog = {}; this.campK = 0; this.caught = 0; this.bottom = false;
    const c = this.map.camps[Math.min(o.startK || 0, this.map.camps.length - 2 > 0 ? this.map.camps.length - 2 : 0)]; for (const q of this.map.camps) if (q.k <= c.k) q.on = q.used = true; this.p = newPlayer(c.x, c.y); this.topDepth = Math.floor((this.map.depth(c.y) - this.map.from) / ((this.map.to - this.map.from) / 12));
    this.setup(); this.bombN = this.bombMax; this.pillN = this.tutorial ? 3 : 5 + (meta.research.brace ? 2 : 0) + (this.supply.props ? 4 : 0) + (this.has('pillar') ? (this.br('pillar') === 'b' ? 4 : 6) : 0);
    for (const it of this.map.items) if (it.free) this.toLive(it, it.x + .5, it.y + .5); if (!this.tutorial) populate(this);
  }
  setup() { this.mul = TIER[this.tier]; this.climbPillar = this.has('pillar') && this.br('pillar') === 'a'; this.bombMax = this.br('bomb') === 'b' ? 5 : 3; }
  toJSON() { const o = {}; for (const k of KEEP) o[k] = this[k]; o.map = saveMap(this.map); o.p = { x: this.p.x, y: this.p.y, face: this.p.face }; o.rs = this.rng.s; o.cr = this.creatures.map(c => { const q = { ...c }; delete q.trail; return q; }); o.v = 2; return o; }
  emit(k, d) { if (this.ev.length < 400) this.ev.push({ k, ...d }); }
  br(id) { const t = this.meta.tools[id]; return t ? t.br || null : null; }
  has(id) { return this.load.main.includes(id) || this.load.aux === id; }
  slots() { return [this.load.main[0], this.load.main[1], this.load.aux]; }
  tool() { return this.slots()[this.sel]; }
  select(i) { i = (i + 3) % 3; if (i !== this.sel) { this.sel = i; this.p.pmode = null; this.emit('switch', { i }); } }
  allFinds() { return [...this.finds, ...this.unk.filter(u => u.t === 'find')]; }

  // ---- 倍率 ---- 掘るほど上がり、崩落や被害で下がる
  addMult(d) { this.mult = clamp(this.mult + d, 1, 3); }
  loose() { return Math.round(this.haul.mats + this.haul.gems) + this.baleValue(); }
  gross() { return this.safe + this.loose(); }
  // ---- 周りの安定度（区画ごと）----
  secAt(x, y) { return this.map.sector(clamp(Math.floor(x), 0, W - 1), clamp(Math.floor(y), 0, this.map.h - 1)); }
  atCamp(x, y) { return this.map.camps.some(c => c.used && Math.abs(c.x - x) < 7 && y < c.y + 2 && y > c.y - 7); }
  propped(x, y) { return this.pillars.some(q => Math.hypot(q.x - x, (q.y0 + q.y1) / 2 - y) < q.r + 2); }
  loosen(x, y, d, why, rad = 0) { if (this.tutorial || this.atCamp(x, y)) return; if (this.propped(x, y)) d *= this.meta.research.brace ? .35 : .5; const m = this.map, cx = Math.floor(x / SX), cy = Math.floor(y / SY), n = rad ? 1 : 0; for (let j = cy - n; j <= cy + n; j++) for (let i = cx - n; i <= cx + n; i++) { if (i < 0 || j < 0 || i >= m.sw || j >= m.sh) continue; const s = m.sectors[j * m.sw + i]; if (s.cr > 0) continue; const k = i === cx && j === cy ? 1 : clamp(1 - Math.hypot((i + .5) * SX - x, (j + .5) * SY - y) / (rad + 7), 0, 1); if (!k) continue; const was = s.s; s.s = Math.max(0, s.s - d * k); if (was > CRACK && s.s <= CRACK) this.emit('crack', { x: (i + .5) * SX, y: (j + .5) * SY }); if (was > 0 && s.s <= 0) { s.cr = 3.6; this.quakes.push([i, j]); this.emit('quake', { x: (i + .5) * SX, y: (j + .5) * SY }); } } }
  firm(x, y, d, rad = 6) { const m = this.map; for (let j = Math.floor((y - rad) / SY); j <= Math.floor((y + rad) / SY); j++) for (let i = Math.floor((x - rad) / SX); i <= Math.floor((x + rad) / SX); i++) if (i >= 0 && j >= 0 && i < m.sw && j < m.sh) { const s = m.sectors[j * m.sw + i]; s.s = Math.min(100, s.s + d); } }
  hurt(src, dir) { const p = this.p; if (p.inv > 0 || this.over) return; p.inv = 1.5; p.vx = dir * 9; if (src !== 'lava') p.vy = -7; p.stun = .22; p.build = 0; this.stats.hits++; this.addMult(-HURT[src]); this.loosen(p.x, p.y - 1, HURTN[src], src); const v = Math.min(this.haul.gems, 12 * this.mul); this.haul.gems -= v; if (v > 1) for (let i = 0; i < 2; i++) this.dropCoin(p.x, p.y - 1); this.emit('hurt', { x: p.x, y: p.y - .8, src, d: HURT[src] }); }
  later(t, x, y, src, mat, chain) { if (this.queue.length < 500) this.queue.push({ t, x, y, src, mat, chain }); }
  price(t) { let v = MATS[t].val * .42 * this.mul; if (t === T.SAND && this.rule === 'dune') v *= 2; if (this.meta.autos.sorter) v *= 1.2; return v; }

  breakTile(x, y, src, chain) {
    const m = this.map, t = m.get(x, y); if (t === T.AIR || t === T.BEDROCK || t === T.LAVA) return; const i = m.i(x, y), M = MATS[t], it = m.it[i] ? m.items[m.it[i] - 1] : null;
    m.set(x, y, T.AIR); m.flag[i] = (m.flag[i] | F_DUG) & ~F_DEEP; m.it[i] = 0; const mine = src !== 'worm' && src !== 'fall';
    if (mine) {
      this.stats.dug++; this.addMult(.00025); if (t !== T.STRAW || src !== 'vacuum') this.haul.mats += this.price(t);
      const k = { drill: 1, brush: .2, vacuum: .5, cutter: .9, vein: .8, ice: .45, spray: .7, small: .15 }[src] ?? 0; if (k) this.loosen(x, y, M.stab * k * .82, src);
      if (t === T.SAND && src === 'vacuum') this.stats.sandV++;
      if (t === T.STRAW && src === 'vacuum') { this.stats.strawV++; if (++this.straw >= (this.br('vacuum') === 'b' ? 5 : 8)) { this.straw = 0; this.bales++; this.stats.bales++; this.emit('bale', { x: this.p.x, y: this.p.y - 1 }); } }
      if (t === T.METAL) { this.stats.metal++; this.emit('orehit', { x: x + .5, y: y + .5 }); if (src === 'drill' && this.br('drill') === 'b') this.vein(x, y); }
      const s = m.sector(x, y); if (s && !s.done) { s.c++; if (s.c >= s.n * .42) { s.done = true; this.stats.sectors++; const c = Math.round(14 * this.mul); this.haul.gems += c; this.addMult(.02); s.s = Math.min(100, s.s + 25); this.emit('sector', { x: x + .5, y: y + .5, c }); } }
    }
    this.emit('break', { x, y, mat: t, src });
    if (t === T.GAS) { if (src === 'brush' || src === 'vacuum') { let n = 0; const st = [[x, y]]; while (st.length && n < 12) { const [a, b] = st.pop(); for (const [q, r] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (m.get(a + q, b + r) === T.GAS) { m.set(a + q, b + r, T.AIR); m.flag[m.i(a + q, b + r)] |= F_DUG; this.emit('puff', { x: a + q + .5, y: b + r + .5 }); st.push([a + q, b + r]); n++; } } this.haul.gems += Math.round(8 * this.mul); this.emit('gassafe', { x: x + .5, y: y + .5 }); } else if (src !== 'gas' && src !== 'worm') { this.queue.push({ t: .95, x, y, src: 'gasboom' }); this.emit('hiss', { x: x + .5, y: y + .5 }); } }
    if (t === T.ICE && src !== 'brush' && src !== 'phase') this.crack(x, y, chain || { n: 1 });
    if (t === T.RUBBLE && src !== 'vacuum' && src !== 'worm') for (const [q, r] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (m.get(x + q, y + r) === T.RUBBLE && this.rng.chance(.55)) this.later(.06, x + q, y + r, src, T.RUBBLE);
    if (it) { this.itemCell(it, src); if (it.kind === 'gem' && src === 'drill' && this.br('drill') === 'b') this.vein(x, y); }
    for (const o of m.objs) if (o.type === 'spring' && !o.on && Math.floor(o.x) === x && o.y === y) { o.on = true; this.emit('spring', { x: o.x, y: o.y }); }
  }
  crack(x, y, ch) { ch.n++; if (ch.n > this.stats.iceMax) this.stats.iceMax = ch.n; const big = this.rule === 'crack', lim = big ? 130 : 60, pr = big ? .66 : .5; for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { if (!i && !j) continue; if (this.map.get(x + i, y + j) === T.ICE && ch.n < lim && this.rng.chance(i && j ? pr * .5 : pr)) this.later(.045 + this.rng.next() * .05, x + i, y + j, 'ice', T.ICE, ch); } if (ch.n === 12 || ch.n === 30 || ch.n === 60) { this.addMult(.03); this.emit('bigchain', { x: x + .5, y: y + .5, n: ch.n }); } }
  chainFrom(x, y, t, d) { const s = t === T.ICE ? 'ice' : 'bomb'; this.later(d, x, y, s, t); for (const [q, r] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (this.map.get(x + q, y + r) === t && this.rng.chance(.7)) this.later(d + .07, x + q, y + r, s, t); }
  vein(x, y) { // つながった金属と、近くの宝石を順に抜く
    const m = this.map, seen = new Set([y * W + x]), q = [[x, y, 0]]; let n = 0; while (q.length && n < 16) { const [a, b, d] = q.shift(); for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const X = a + i, Y = b + j, k = Y * W + X; if (seen.has(k) || !m.in(X, Y)) continue; seen.add(k); if (m.get(X, Y) === T.METAL) { n++; this.later(.05 * (d + 1), X, Y, 'vein', T.METAL); q.push([X, Y, d + 1]); } } } let g = 0; for (const it of m.items) if (it.kind === 'gem' && it.st === 0 && Math.hypot(it.x - x, it.y - y) < 4.5 && g < 5) { g++; this.freeItem(it); } if (n + g > 3) this.emit('bigchain', { x: x + .5, y: y + .5, n: n + g }); }
  ignite(x, y) { const k = y * W + x; if (this.fires.has(k) || this.fires.size > 140) return; const t = this.map.get(x, y); if (t === T.GAS) { this.breakTile(x, y, 'cutter'); return; } if (t !== T.STRAW) return; this.fires.set(k, .45); this.emit('flame', { x: x + .5, y: y + .5 }); this.burnBales(x, y, 3); }
  burnBales(x, y, r) { if (this.bales > 0 && this.br('vacuum') === 'b' && Math.hypot(this.p.x - x, this.p.y - y) < r + 1.5 && !(this.burnT > this.time)) { const n = Math.ceil(this.bales / 3); this.bales -= n; this.burnT = this.time + 2; this.emit('burn', { x: this.p.x, y: this.p.y - 1, n }); } }

  // ---- 埋蔵物 ----
  itemCell(it, src) {
    const loss = { drill: 74, bomb: 85, cutter: 60, ice: 45, spray: 40, worm: 30, gas: 85 }[src] || 0, frag = it.kind === 'fossil' || it.kind === 'relic';
    if (loss && frag) { const v = loss / (it.w * it.h) * (this.supply.gel ? .5 : 1); it.integ = Math.max(5, it.integ - v); if (v > 4) this.emit('crackitem', { x: it.x + it.w / 2, y: it.y + it.h / 2 }); }
    if (!it.seen) { it.seen = true; if (it.kind !== 'gem' && it.kind !== 'coin') { it.guard = this.time + .75; this.emit('reveal', { x: it.x + it.w / 2, y: it.y + it.h / 2, kind: it.kind, big: it.w > 1 }); } }
    if (it.st !== 0) return; let left = 0; for (let y = it.y; y < it.y + it.h; y++) for (let x = it.x; x < it.x + it.w; x++) if (this.map.solid(x, y)) left++; if (!left) this.toLive(it, it.x + it.w / 2, it.y + it.h / 2); else if (left === 1 && it.w * it.h >= 4) this.freeItem(it); // 残り1マスなら、ぽろりと取れる
  }
  freeItem(it) { if (it.st !== 0) return; const px = it.x + it.w / 2, py = it.y + it.h / 2, m = this.map; for (let y = it.y; y < it.y + it.h; y++) for (let x = it.x; x < it.x + it.w; x++) { m.it[m.i(x, y)] = 0; if (m.solid(x, y)) { m.set(x, y, T.AIR); m.flag[m.i(x, y)] |= F_DUG; this.emit('break', { x, y, mat: T.SOIL, src: 'vein' }); } } it.pass = 1.2; this.toLive(it, px, py); }
  toLive(it, x, y) { it.st = 1; it.px = x; it.py = y; it.vx = 0; it.vy = it.free ? 0 : -3; it.age = 0; this.live.push(it); }
  dropGem(x, y, rar = 1) { this.live.push({ id: -1, kind: 'gem', st: 1, rar, ref: this.rng.int(0, 3), px: x, py: y, vx: this.rng.range(-4, 4), vy: this.rng.range(-8, -4), age: 0, w: 1, h: 1, integ: 100 }); }
  dropCoin(x, y, n = 1) { this.live.push({ id: -1, kind: 'coin', st: 1, rar: 1, n, px: x, py: y, vx: this.rng.range(-3, 3), vy: this.rng.range(-7, -3), age: 0, w: 1, h: 1, integ: 100 }); }
  stepItems(dt) {
    const p = this.p, m = this.map, oy = p.y - .8; for (const it of this.live) { it.age += dt; const dx = p.x - it.px, dy = oy - it.py, d = Math.hypot(dx, dy); if (d > 26) continue; const small = it.kind === 'gem' || it.kind === 'coin' || it.kind === 'part', R0 = small ? 3 : 2.1, w = m.water(Math.floor(it.px), Math.floor(it.py));
      if (it.pass > 0) it.pass -= dt; it.vy += (w > 3 ? 4 : 26) * dt; if (w > 3) { it.vx += flowDir(m, it.px, it.py) * 9 * dt; it.vx *= 1 - 2 * dt; it.vy *= 1 - 3 * dt; }
      if (it.age > .35 && d < R0 && p.stun <= 0 && !(it.free && !small && d > 1.5)) { const k = 30 + 90 * (1 - d / R0); it.vx += dx / (d || 1) * k * dt * 2; it.vy += dy / (d || 1) * k * dt * 2; it.pull = true; } else it.pull = false;
      const nx = it.px + clamp(it.vx, -18, 18) * dt, ny = it.py + clamp(it.vy, -18, 18) * dt, g = it.pull || it.pass > 0, sy = Math.floor(it.py), half = it.w > 1 ? .5 : .28;
      if (g || !m.solid(Math.floor(nx + Math.sign(it.vx) * .2), sy)) it.px = nx; else it.vx *= -.4; if (g || !m.solid(Math.floor(it.px), Math.floor(ny + (it.vy > 0 ? half : -.2)))) it.py = ny; else { if (it.vy > 0) { it.py = Math.floor(ny + half) - half; it.vx *= 1 - 7 * dt; } it.vy *= -.25; if (Math.abs(it.vy) < 1) it.vy = 0; }
      if (d < .85 && it.age > .3) { it.st = 2; this.collect(it); } else if (!g && m.solid(Math.floor(it.px), Math.floor(it.py)) && it.age > 1) it.py -= 2 * dt; }
    this.live = this.live.filter(it => it.st === 1);
  }
  comboUp() { this.combo = Math.min(20, this.combo + 1); this.comboT = 4; if (this.combo > this.stats.comboMax) this.stats.comboMax = this.combo; return 1 + this.combo * .08; }
  collect(it) {
    const S = this.stats, x = it.px, y = it.py, meta = this.meta;
    if (it.kind === 'gem') { const v = Math.round([0, 9, 22, 75][it.rar] * this.mul * this.comboUp()); this.haul.gems += v; this.gemHand++; S.gems++; this.addMult(.002); this.emit('gem', { x, y, v, n: this.combo, rar: it.rar, ref: it.ref }); }
    else if (it.kind === 'coin') { const v = Math.round(6 * (it.n || 1) * this.mul * this.comboUp()); this.haul.gems += v; S.coins += it.n || 1; this.emit('coin', { x, y, v, n: this.combo }); }
    else if (it.kind === 'bag') { this.haul.gems += it.val; this.emit('find', { x, y, kind: 'bag', name: '埋もれた収穫', sub: `+${it.val} を取り戻した` }); }
    else if (it.kind === 'part') { S.parts++; this.addMult(.02); this.haul.gems += Math.round(16 * this.mul); this.emit('find', { x, y, kind: 'part', name: '古代機械の部品', sub: '工房で道具の分岐に使える' }); }
    else if (it.kind === 'fossil' || it.kind === 'relic') { const known = !!meta.museum[it.ref], f = { id: it.ref, integ: Math.round(it.integ) }; this.addMult(.02 + .01 * (it.rar || 1)); if (known) this.finds.push(f); else this.unk.push({ t: 'find', kind: it.kind, ...f }); this.emit('find', { x, y, kind: it.kind, id: it.ref, unk: !known, name: known ? FIND[it.ref].name : it.kind === 'fossil' ? '未知の化石' : '未知の遺物', integ: f.integ, sub: known ? null : '地上で解析すると正体が分かる', v: known && meta.autos.appraiser ? findValue(it.ref, it.integ) : null }); }
    else if (it.kind === 'chest') { S.chests++; if (it.layer === 'sand') S.chest_sand++; for (let i = 0; i < 3 + it.rar; i++) this.rng.chance(.5) ? this.dropGem(x, y - .5, this.rng.chance(.15 * it.rar) ? 2 : 1) : this.dropCoin(x, y - .5, 2); let sub = '宝石と金貨'; if (this.rng.chance(.4)) { this.pillN += 2; sub = '支柱 +2本'; } this.addMult(.015); this.emit('find', { x, y, kind: 'chest', name: '宝箱', sub }); }
    else if (it.kind === 'bone') { S.bones++; if (!this.newBones.includes(it.ref) && !(meta.bones[this.site] || []).includes(it.ref)) this.newBones.push(it.ref); this.addMult(.03); this.emit('find', { x, y, kind: 'bone', name: this.site === 'ice' ? '古代都市の一部' : '巨大な骨', sub: `地上で組み上がる　${boneRate(meta, this.site, this.newBones.length)}%`, part: it.ref, giant: giantOf(this.site) }); }
    else if (it.kind === 'key') { this.unk.push({ t: 'key', id: it.ref }); this.addMult(.06); this.emit('find', { x, y, kind: 'key', unk: true, name: '正体不明の古代機械', sub: '地上で解析すると使えるかもしれない' }); }
    else if (it.kind === 'core') { this.unk.push({ t: 'core' }); this.haul.gems += 3000; this.addMult(.3); this.emit('find', { x, y, kind: 'core', name: '深淵の核', sub: '脈を打っている。地上へ持ち帰ろう' }); }
    if (this.map.aim && it.zone || (this.map.aim && Math.hypot(this.map.aim.x - x, this.map.aim.y - y) < 9)) this.map.aim.found = true; this.dirtySave = true;
  }

  // ---- 支柱 ----
  buildPillar() { const p = this.p, m = this.map; if (p.build > 0 || !p.ground || p.stun > 0) return; if (this.pillN <= 0) return this.emit('nopillar', {}); const x = Math.floor(p.x), y1 = Math.floor(p.y + .01); let y = y1 - 1; while (y > y1 - 9 && !m.solid(x, y)) y--; if (!m.solid(x, y)) return this.emit('noceil', {}); if (this.pillars.some(q => Math.abs(q.x - (x + .5)) < 1.5 && Math.abs(q.y1 - y1) < 3)) return this.emit('nearpillar', {}); p.build = this.climbPillar ? .4 : .75; p.vx = 0; p.bp = { x: x + .5, y0: y + 1, y1 }; this.emit('build', { x: x + .5, y: y1 }); }
  finishPillar() { const p = this.p, b = p.bp; if (!b) return; p.bp = null; const iron = this.has('pillar') && this.br('pillar') === 'b', r = iron ? 9.5 : this.climbPillar ? 5 : 6; this.pillN--; this.stats.pillars++; if (this.risks.some(q => Math.abs(q.y - b.y0) <= 1 && b.x > q.x0 - 1 && b.x < q.x1 + 1) || this.secAt(b.x, b.y1 - 1).s <= CRACK) { this.stats.propped++; this.haul.gems += Math.round(10 * this.mul); this.emit('propped', { x: b.x, y: b.y0 }); } this.pillars.push({ ...b, r, iron }); this.firm(b.x, b.y1 - 1.5, this.meta.research.brace ? 45 : 34, iron ? 9 : 5); this.emit('pillar', b); }

  // ---- まわりへの問い合わせ ----
  frozen(x, y) { for (const f of this.fields) if (Math.hypot(x + .5 - f.x, y + .5 - f.y) < f.r) return true; return false; }
  onDash() { hitCreatures(this, this.p.x + this.p.face, this.p.y - .7, 1, 1, 'dash'); }
  unbury() { const p = this.p; for (let y = Math.floor(p.y - 1.5); y <= Math.floor(p.y - .01); y++) for (const x of [Math.floor(p.x - .34), Math.floor(p.x + .34)]) { const t = this.map.get(x, y); if (t && t !== T.BEDROCK) this.breakTile(x, y, 'fall'); } }
  secure(why) { const v = this.loose(); if (v <= 0) return 0; this.safe += v; this.haul.mats = this.haul.gems = 0; this.bales = 0; this.gemHand = 0; this.emit('secure', { v, why }); return v; }
  baleValue() { return Math.round(this.bales * 26 * this.mul * (this.br('vacuum') === 'b' ? 2 : 1)); }
  scan() { const p = this.p, br = this.br('detector'); if (!this.has('detector')) { this.targets = []; return; } const rg = br === 'a' ? 80 : br === 'b' ? 15 : 24, c = []; for (const it of this.map.items) { if (it.st === 2 || it.seen) continue; const big = ['bone', 'key', 'core'].includes(it.kind) || it.free; if (br === 'a' ? !big : it.kind === 'gem' || it.kind === 'coin') continue; const d = Math.hypot(it.x - p.x, it.y - p.y); if (d < rg) c.push({ d, it, x: it.x + it.w / 2, y: it.y + it.h / 2 }); } c.sort((a, b) => a.d - b.d); this.targets = c.slice(0, 1); }
  opens() { // 地上へ戻ると開くもの（HUDの「地上へ」に出す）
    const o = [], m = this.meta; if (this.unk.length) o.push(['unk', `未解析 ${this.unk.length}`]); if (this.newBones.length) o.push(['bone', `${this.site === 'ice' ? '遺跡' : '骨格'} ${boneRate(m, this.site, this.newBones.length)}%`]); const c = this.contracts.filter(q => progress(q, this).done).length; if (c) o.push(['contract', '契約達成']); if (m.order && this.allFinds().some(f => f.id === m.order.id && m.museum[f.id])) o.push(['order', '注文の品']); const n = branchCost(m); if (n && m.parts + this.stats.parts >= n.parts && m.coins + this.gross() * this.mult >= n.coin) o.push(['branch', '道具の分岐']); return o; }

  step(dt, inp) {
    if (this.over) return; this.time += dt; const p = this.p, m = this.map;
    if (inp.sel !== undefined && inp.sel !== null) { this.select(inp.sel); inp.sel = null; } if (inp.pillar) { inp.pillar = false; this.buildPillar(); }
    const L = Math.hypot(inp.ax, inp.ay); if (L > .01) { p.ax = inp.ax / L; p.ay = inp.ay / L; if (inp.use && Math.abs(p.ax) > .15) p.face = Math.sign(p.ax); } const press = inp.use && !this.press; this.press = inp.use; p.using = inp.use;
    if (p.build > 0) { p.build -= dt; if (p.build <= 0) this.finishPillar(); }
    stepPlayer(this, dt, inp); stepTool(this, dt, press); this.stepQueue(dt); this.stepItems(dt); stepCreatures(this, dt);
    // 砂と水
    this.flowT += dt; if (this.flowT > .05) { this.flowT = Math.min(.05, this.flowT - .05); const cx = Math.floor(p.x), cy = Math.floor(p.y); flow(m, cx - 24, cy - 17, cx + 24, cy + 14, (x, y) => overlaps(p, x, y), this.fields.length ? (x, y) => this.frozen(x, y) : null, (x, y, t) => { if (t === T.LAVA) this.emit('steam', { x, y }); else if (Math.random() < .12) this.emit('trickle', { x, y, mat: t }); }); for (const o of m.objs) if (o.type === 'spring' && o.on && o.left > 0 && Math.abs(o.x - p.x) < 24 && Math.abs(o.y - p.y) < 17) { const i = m.i(Math.floor(o.x), o.y); if (m.t[i] === T.AIR && m.wat[i] < 8 && !this.frozen(o.x, o.y)) { const q = 8 - m.wat[i]; m.wat[i] = 8; o.left -= q / 8; } } }
    this.spanT += dt; if (this.spanT > .6) { this.stepSpans(this.spanT); this.spanT = 0; } this.stepQuakes(dt); this.stepPlaces(dt);
    // 時間で変わる物
    for (const k in this.cd) this.cd[k] = Math.max(0, this.cd[k] - dt); this.bombCd = Math.max(0, this.bombCd - dt); this.lure = Math.max(0, this.lure - dt); this.murk = Math.max(0, this.murk - dt * .25);
    if (this.bombN < this.bombMax) { this.bombR = (this.bombR || 0) + dt; if (this.bombR > 6) { this.bombR = 0; this.bombN++; } } if (this.comboT > 0 && (this.comboT -= dt) <= 0) this.combo = 0; if (this.sonar && (this.sonar.t -= dt) <= 0) this.sonar = null; for (const f of this.fields) f.t -= dt; this.fields = this.fields.filter(f => f.t > 0);
    if (this.meta.autos.drone && !this.tutorial && (this.droneT -= dt) <= 0) { this.droneT = 75; this.secure('drone'); }
    if ((this.scanT -= dt) <= 0) { this.scanT = .35; this.scan(); }
    const dep = m.depth(p.y); if (dep > this.stats.depth) { this.stats.depth = dep; const st = Math.floor((dep - m.from) / ((m.to - m.from) / 12)); if (st > this.topDepth) { this.topDepth = st; const c = Math.round(12 * this.mul); this.haul.gems += c; this.addMult(.03); this.emit('depth', { d: dep, c, best: dep > this.meta.rec.depth }); } }
    if (!this.tutorial && !this.bottom && Math.abs(p.x - m.bottom.x) < 9 && p.y > m.bottom.y - 2) { this.bottom = true; this.addMult(.2); this.emit('bottom', { x: p.x, y: p.y }); }
    this.sectorNow = m.sector(clamp(Math.floor(p.x + p.ax), 0, W - 1), Math.floor(p.y - .8 + p.ay)); this.hereS = this.secAt(p.x, p.y - .8);
    for (let i = 0; i < this.contracts.length; i++) { const q = progress(this.contracts[i], this); if (q.done && !this.cprog[i]) { this.cprog[i] = 1; this.addMult(.05); this.emit('contract', { text: this.contracts[i].text }); } }
  }
  stepQueue(dt) {
    const q = this.queue; if (q.length) { this.queue = []; for (const e of q) { e.t -= dt; if (e.t > 0) { this.queue.push(e); continue; } if (e.src === 'gasboom') explode(this, { x: e.x + .5, y: e.y + .5, r: 3, kind: 'gas' }); else if (e.src === 'gas') { if (this.map.get(e.x, e.y) === T.GAS) { this.map.set(e.x, e.y, T.AIR); explode(this, { x: e.x + .5, y: e.y + .5, r: 2.4, kind: 'puff' }); } } else if (this.map.get(e.x, e.y) === e.mat) this.breakTile(e.x, e.y, e.src, e.chain); } }
    for (const [k, t] of this.fires) { const n = t - dt; if (n > 0) { this.fires.set(k, n); continue; } this.fires.delete(k); const x = k % W, y = (k - x) / W; if (this.map.get(x, y) === T.STRAW) { const it = this.map.it[k]; this.map.set(x, y, T.AIR); this.map.flag[k] |= F_DUG; if (it) { this.map.it[k] = 0; this.itemCell(this.map.items[it - 1], 'cutter'); } for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (this.map.get(x + a, y + b) === T.STRAW && this.rng.chance(.62)) this.ignite(x + a, y + b); else if (this.map.get(x + a, y + b) === T.GAS) this.later(.1, x + a, y + b, 'gas'); } }
    for (const b of this.bombs) { b.t -= dt; b.vy += 24 * dt; const nx = b.x + b.vx * dt, ny = b.y + b.vy * dt; let hit = false; if (this.map.solid(Math.floor(nx), Math.floor(b.y))) { b.vx *= -.35; hit = true; } else b.x = nx; if (this.map.solid(Math.floor(b.x), Math.floor(ny))) { b.vy *= -.35; b.vx *= .7; hit = true; } else b.y = ny; if (hit && b.t > .28) b.t = .28; if (b.t <= 0) explode(this, b); } this.bombs = this.bombs.filter(b => b.t > 0);
  }
  // たるんだ天井（小さな崩れ）
  stepSpans(el) {
    const m = this.map, px = Math.floor(this.p.x), py = Math.floor(this.p.y), out = []; for (let y = Math.max(3, py - 9); y <= Math.min(m.h - 4, py + 8); y++) { let x0 = -1, dug = 0; for (let x = Math.max(1, px - 18); x <= Math.min(W - 1, px + 19); x++) { const t = m.get(x, y - 1), open = !m.solid(x, y) && m.solid(x, y - 1) && t < T.ANCIENT && !this.pillars.some(q => Math.abs(q.y0 - y) <= 2 && Math.abs(q.x - x - .5) < q.r); if (open) { if (x0 < 0) { x0 = x; dug = 0; } if (m.flag[m.i(x, y)] & F_DUG) dug++; } else { if (x0 >= 0 && x - x0 >= 9 && dug >= (x - x0) * .5) out.push({ x0, x1: x - 1, y, age: 0 }); x0 = -1; } } }
    const age = {}; for (const s of out) { const k = s.y + ':' + ((s.x0 + s.x1) >> 4), a = (this.riskAge[k] || 0) + el; if (this.fields.some(f => Math.hypot((s.x0 + s.x1) / 2 - f.x, s.y - f.y) < f.r + 3)) { age[k] = a - el; continue; } age[k] = a; s.age = a; if (this.riskAge[k] === undefined) this.emit('sag', { x: (s.x0 + s.x1) / 2, y: s.y }); if (a > 9.5) { age[k] = 1; this.dropCeiling(s); } } this.riskAge = age; this.risks = out;
  }
  dropCeiling(s) { const c = Math.floor((s.x0 + s.x1) / 2), m = this.map; let n = 0; for (let x = c - 2; x <= c + 2; x++) for (let y = s.y - 1; y >= s.y - 1 - (x === c ? 1 : 0); y--) { const t = m.get(x, y); if (!t || t >= T.ANCIENT || m.it[m.i(x, y)]) continue; m.set(x, y, T.RUBBLE); n++; } this.loosen(c, s.y, 14, 'cave'); this.emit('cavein', { x: c + .5, y: s.y, n }); }
  // 大きな崩落（周りの安定度が尽きた区画）
  stepQuakes(dt) { const m = this.map; if (!this.quakes.length) return; this.quakes = this.quakes.filter(([i, j]) => { const s = m.sectors[j * m.sw + i], cx = (i + .5) * SX, cy = (j + .5) * SY; if (s.s > 0) { s.cr = 0; this.emit('calm', { x: cx, y: cy }); return false; } if (this.fields.some(f => Math.hypot(f.x - cx, f.y - cy) < f.r + 6)) return true; s.cr -= dt; if (s.cr > 0) return true; if (!this.usedGuard && this.has('pillar') && this.br('pillar') === 'b' && this.pillars.some(q => Math.abs(q.x - cx) < 11 && Math.abs(q.y1 - cy) < 9)) { this.usedGuard = true; s.cr = 0; s.s = 50; this.emit('guard', { x: cx, y: cy }); return false; } this.collapse(i, j, s); return false; }); }
  collapse(i, j, s) {
    const m = this.map, x0 = i * SX, y0 = j * SY, p = this.p, near = (x, y) => m.camps.some(c => Math.abs(c.x - x) < 6.5 && y <= c.y + 1 && y > c.y - 7); s.cr = 0; s.s = 70; this.stats.collapses++; let n = 0;
    for (let x = Math.max(2, x0 - 1); x <= Math.min(W - 3, x0 + SX); x++) for (let y = y0 + SY; y >= Math.max(3, y0 - 1); y--) { const t = m.get(x, y); if (near(x, y) || (m.in(x, y) && m.it[m.i(x, y)])) continue; if (t && t < T.ANCIENT && t !== T.RUBBLE && !m.solid(x, y + 1) && this.rng.chance(.8)) { for (let k = 0; k < 2; k++) { const u = m.get(x, y - k); if (u && u < T.ANCIENT && !m.it[m.i(x, y - k)]) { m.set(x, y - k, T.RUBBLE); n++; } } } else if (t === T.AIR && !overlaps(p, x, y) && this.rng.chance(.3) && !this.inRoom(x, y)) { m.set(x, y, T.RUBBLE); n++; } }
    this.pillars = this.pillars.filter(q => !(q.x > x0 && q.x < x0 + SX && q.y1 > y0 && q.y1 <= y0 + SY + 1 && !q.iron)); this.emit('collapse', { x: x0 + SX / 2, y: y0 + SY / 2, n });
    if (p.x > x0 - 1 && p.x < x0 + SX + 1 && p.y > y0 && p.y - 1.4 < y0 + SY) { // 巻きこまれた
      this.caught++; this.addMult(-.35); p.inv = 1.6; p.stun = .5; p.vy = -4; const v = Math.round((this.haul.mats + this.haul.gems) * .3); if (v > 5) { this.haul.mats *= .7; this.haul.gems *= .7; let best = null, bd = 99; for (let y = y0; y < y0 + SY; y++) for (let x = Math.max(2, x0); x < Math.min(W - 2, x0 + SX); x++) { const d = Math.abs(Math.hypot(x - p.x, y - p.y) - 3.5); if (m.get(x, y) === T.RUBBLE && !m.it[m.i(x, y)] && d < bd) { bd = d; best = [x, y]; } } if (best) { const it = { id: m.items.length, kind: 'bag', x: best[0], y: best[1], w: 1, h: 1, integ: 100, st: 0, seen: true, val: v, layer: m.layerAt(best[1]), rar: 3 }; m.items.push(it); m.it[m.i(best[0], best[1])] = it.id + 1; } }
      this.emit('caughtin', { x: p.x, y: p.y, v }); if (this.caught >= 3) { this.over = 'rescue'; this.emit('rescue', {}); return; }
    }
    if (this.rng.chance(.55)) this.newCave(x0, y0);
  }
  inRoom(x, y) { return this.map.rooms.some(r => x > r.x && x < r.x + r.w - 1 && y > r.y && y < r.y + r.h - 1); }
  newCave(x0, y0) { const m = this.map, [dx, dy] = this.rng.pick([[-9, 1], [SX + 1, 1], [2, SY - 1]]), x1 = clamp(x0 + dx, 3, W - 13), y1 = clamp(y0 + dy, TOP + 3, m.h - 14); let n = 0; for (let y = 0; y < 5; y++) for (let x = 0; x < 9; x++) { const X = x1 + x, Y = y1 + y, t = m.get(X, Y); if (Math.hypot((x - 4) / 4.8, (y - 2) / 2.8) > 1 || !t || t >= T.ANCIENT || m.it[m.i(X, Y)] || m.camps.some(c => Math.abs(c.x - X) < 6 && Math.abs(c.y - Y) < 7)) continue; m.set(X, Y, T.AIR); m.flag[m.i(X, Y)] = F_DEEP; n++; } if (n < 16) return; const cx = x1 + 4.5, cy = y1 + 2; for (let k = 0; k < 3; k++) this.dropGem(cx, cy, 2); if (this.rng.chance(.5)) { const it = { id: m.items.length, kind: 'chest', x: Math.floor(cx), y: cy, w: 1, h: 1, integ: 100, st: 0, seen: true, layer: m.layerAt(cy), rar: 2, free: true }; m.items.push(it); this.toLive(it, cx, cy + .5); } this.emit('newcave', { x: cx, y: cy }); }
  stepPlaces(dt) { // 中継所・遺跡・罠・溶岩の熱
    const p = this.p, m = this.map; for (const c of m.camps) if (!c.used && Math.abs(p.x - c.x) < 4.5 && Math.abs(p.y - c.y) < 1.2 && p.ground) { c.on = c.used = true; this.stats.camps++; this.campK = Math.max(this.campK, c.k); this.addMult(.05); this.secure('camp'); this.pillN += 2; this.emit('camp', { x: c.x, y: c.y, n: c.k }); this.dirtySave = true; }
    for (const r of m.rooms) if (!r.seen && p.x > r.x + 1 && p.x < r.x + r.w - 1 && p.y > r.y && p.y <= r.y + r.h) { r.seen = true; if (r.guard && !r.killed) this.stats.ruinPeace++; if (r.vault) m.aim.found = true; this.emit('room', { x: r.x + r.w / 2, y: r.y + 2, guard: r.guard, vault: r.vault }); }
    for (const o of m.objs) {
      if (Math.abs(o.x - p.x) > 20 || Math.abs(o.y - p.y) > 14) continue; if (o.type === 'lever' && !o.on && Math.hypot(o.x - p.x, o.y - p.y) < 1.1) { o.on = true; const r = m.rooms[o.room]; r.open = true; for (let y = r.y; y < r.y + r.h; y++) for (const x of [r.x, r.x + r.w - 1]) if (m.get(x, y) === T.DOOR) m.set(x, y, T.AIR); this.loosen(o.x, o.y - 1, 18, 'machine', 4); this.emit('door', { x: o.x, y: o.y }); }
      else if (o.type === 'console' && !o.on) { if (Math.abs(o.x - p.x) < 1 && Math.abs(o.y - p.y) < 1.2) { o.p += dt / 1.3; if (o.p >= 1) { o.on = true; const r = m.rooms[o.room]; r.halted = true; this.stats.halts++; this.addMult(.05); this.firm(o.x, o.y, 40, 8); this.emit('halt', { x: o.x, y: o.y }); } } else o.p = Math.max(0, o.p - dt); }
      else if (o.type === 'nest' && !o.seen && Math.hypot(o.x - p.x, o.y - p.y) < 3.2) { o.seen = true; this.emit('nest', { x: o.x, y: o.y }); }
      else if ((o.type === 'beam' || o.type === 'crush') && !m.rooms[o.room].halted && p.inv <= 0) { const s = trapState(o, this.time); if (o.type === 'beam') { if (s === 2 && p.x > o.x && p.x < o.x + o.len && o.y > p.y - 1.45 && o.y < p.y) this.hurt('trap', -p.face); } else if (s > .3 && Math.abs(p.x - o.x) < 1.05 && o.y + o.len * s > p.y - 1.4) this.hurt('trap', p.x > o.x ? 1 : -1); }
    }
    this.heatT = (this.heatT || 0) + dt; if (this.heatT > .4) { this.heatT = 0; let n = 0; const cx = Math.floor(p.x), cy = Math.floor(p.y); for (let y = -4; y <= 3; y++) for (let x = -4; x <= 4; x++) if (m.get(cx + x, cy + y) === T.LAVA) n++; this.heat = n ? Math.min(1, .25 + n / 14) : 0; if (n > 3) this.burnBales(p.x, p.y, 2); }
  }
}
export function restoreRun(meta, d) { if (!d || !d.map || !d.p || d.v !== 2) return null; try { return new Run(meta, { restore: d }); } catch { return null; } }

// ---- 地上 ----
export const siteOpen = (meta, id) => id === 'hill' || !!meta.research['s_' + id];
const S_ = id => SITES.find(s => s.id === id);
// 道具の分岐：買った数で値段が上がる。付け替えは無料
export function branchCost(meta) { const n = Object.values(meta.tools).reduce((a, t) => a + (t.own || []).length, 0); return n >= BRANCH_COST.length ? null : { coin: BRANCH_COST[n], parts: 1 + Math.floor(n / 2) }; }
export function buyBranch(meta, id, b) { const t = meta.tools[id], c = branchCost(meta); if (!t || !BASIC.includes(id) || !['a', 'b'].includes(b)) return false; t.own = t.own || []; if (t.own.includes(b)) { t.br = t.br === b ? null : b; return true; } if (!c || meta.coins < c.coin || meta.parts < c.parts) return false; meta.coins -= c.coin; meta.parts -= c.parts; t.own.push(b); t.br = b; return true; }
export function research(meta, id) { const r = RESEARCH[id]; if (meta.research[id] || meta.rp < r.rp || (r.req && !meta.research[r.req])) return false; meta.rp -= r.rp; meta.research[id] = true; if (r.tool) { meta.tools[r.tool] = meta.tools[r.tool] || { own: [] }; meta.new[r.tool] = true; } if (r.site) meta.new[r.site] = true; if (id === 'intel' || r.site) { meta.intel = null; ensureSurface(meta); } return true; }
export function restoreTool(meta, keyId) { const K = KEYS.find(k => k.id === keyId); if (!K || meta.keys[keyId] || meta.rp < RESTORE_RP || !siteOpen(meta, K.site)) return false; meta.rp -= RESTORE_RP; meta.keys[keyId] = true; meta.tools[K.tool] = { own: [] }; meta.new[K.tool] = true; return true; }
export function buyAuto(meta, id) { if (meta.autos[id] || meta.coins < AUTOS[id].cost) return false; meta.coins -= AUTOS[id].cost; meta.autos[id] = true; return true; }
export function makeIntel(meta) { // 調査隊が見つけた、次の狙い目
  const rng = new Rng(`${meta.base}/intel/${meta.runs}`), open = SITES.filter(s => siteOpen(meta, s.id)), n = meta.research.intel ? 3 : 2, out = []; for (let k = 0; k < 40 && out.length < n; k++) { const s = rng.chance(.6) ? open[open.length - 1] : rng.pick(open), layer = rng.pick(s.layers), type = rng.pick(Object.keys(INTEL)); if (type === 'bones' && (meta.bones[s.id] || []).length >= GIANT_PARTS) continue; if (type === 'fossil' && layer === 'machine') continue; if (out.some(q => q.type === type || (q.layer === layer && q.site === s.id))) continue; out.push({ type, site: s.id, layer }); }
  for (const s in SETS) if (setDone(meta, s) && siteOpen(meta, SETS[s].intel.site) && !(SETS[s].intel.type === 'bones' && (meta.bones[SETS[s].intel.site] || []).length >= GIANT_PARTS)) out.push({ ...SETS[s].intel, sp: s }); return out; }
export function ensureSurface(meta) { // 契約・注文・調査情報をそろえる
  if (!meta.intel) { meta.intel = makeIntel(meta); meta.aim = meta.intel.length && !meta.custom.on && meta.rule === 'none' ? 0 : -1; if (meta.aim === 0) meta.site = meta.intel[0].site; }
  const k = keyOf(meta.site, meta.rule), S = { ...S_(meta.site), layers: RULES[meta.rule].layers || S_(meta.site).layers }; if (!meta.offers || meta.offers.k !== k) { meta.offers = { k, list: offers(`${meta.base}/${meta.runs}/${k}`, S, 'none', meta.tools, 3) }; meta.chosen = []; }
  if (!meta.order) { const rng = new Rng(`${meta.base}/order/${meta.runs}`), pool = FINDS.filter(f => meta.museum[f.id] && SITES.some(s => siteOpen(meta, s.id) && f.l.some(l => s.layers.includes(l)))); if (pool.length) { const f = rng.pick(pool); meta.order = { id: f.id, pay: Math.round(f.v * 3.2 / 10) * 10 }; } } }
export const supplyCost = (meta, site) => Object.keys(SUPPLY).filter(k => meta.supply[k]).reduce((a, k) => a + Math.round(SUPPLY[k].price * TIER[S_(site).tier] / 10) * 10, 0);
export function departure(meta) { // 出発。支度の代金を払い、Runを作る
  const cu = meta.custom.on, site = cu ? meta.custom.site : meta.site, rule = cu ? meta.custom.rule : meta.rule, cost = supplyCost(meta, site); let supply = {}; if (cost <= meta.coins) { meta.coins -= cost; supply = { ...meta.supply }; } ensureSurface(meta); const contracts = cu ? [] : meta.chosen.map(i => meta.offers.list[i]).filter(Boolean), aim = !cu && rule === 'none' && meta.intel[meta.aim] && meta.intel[meta.aim].site === site ? meta.intel[meta.aim] : null;
  const run = new Run(meta, { site, rule, contracts, supply, intel: aim, custom: cu, seed: cu ? 'c:' + meta.custom.seed : undefined, startK: cu || !meta.research.relay ? 0 : Math.min(meta.startK, meta.camps[site] || 0) }); run.aimI = aim; meta.runs++; meta.offers = null; meta.chosen = []; meta.intel = null; return run; }

export function endRun(R, how) { // 地上へ。成果をすべて確定し、見せるための報告書を meta.report に作る
  const meta = R.meta, resc = how === 'rescue', site = R.site, r = meta.rec, base0 = R.loose(), lost = resc ? Math.round(base0 * .4) : 0, base = R.safe + base0 - lost, mult = Math.round(R.mult * 100) / 100; let coins = Math.round(base * mult), rp = 0; const rng = new Rng(hashStr(R.seed + '/end' + Math.round(R.time))), rep = { site, rule: R.rule, how, tut: R.tutorial, depth: R.stats.depth, time: R.time, base, mult, lost, stats: R.stats, analyses: [], dups: [], bones: [], sets: [], contracts: [], custom: R.custom ? R.seed.slice(2) : null }; rep.haul = coins;
  if (R.tutorial) { coins = Math.max(coins, 170); rep.haul = coins; }
  const before = Object.fromEntries(Object.keys(SETS).map(s => [s, setDone(meta, s)]));
  const show = f => { const e = meta.museum[f.id], v = findValue(f.id, f.integ); if (e.best >= f.integ) { rep.dups.push({ ...f, v, act: 'sell' }); return v; } const old = findValue(f.id, e.best); e.best = f.integ; rep.dups.push({ ...f, v: old, act: 'swap' }); return old; };
  for (const u of R.unk) { // 解析
    if (u.t === 'key') { const K = KEYS.find(k => k.id === u.id); if (meta.keys[K.id]) continue; meta.keys[K.id] = true; meta.tools[K.tool] = meta.tools[K.tool] || { own: [] }; meta.new[K.tool] = true; rp += 4; rep.analyses.push({ t: 'key', id: K.id, tool: K.tool }); }
    else if (u.t === 'core') { rp += meta.core ? 8 : 40; rep.analyses.push({ t: 'core', first: !meta.core }); meta.core = true; }
    else { const f = FIND[u.id]; if (meta.museum[u.id]) { meta.museum[u.id].n++; coins += show(u); continue; } const jump = rng.pick([1, 1, 1.5, 1.5, 2, 3]), v = Math.round(findValue(u.id, u.integ) * jump); meta.museum[u.id] = { n: 1, best: u.integ }; coins += v; rp += f.r * 2; rep.analyses.push({ t: 'find', id: u.id, integ: u.integ, base: findValue(u.id, u.integ), jump, v }); } }
  for (const f of R.finds) { meta.museum[f.id].n++; if (meta.order && meta.order.id === f.id && !rep.order) { rep.order = { ...meta.order }; coins += meta.order.pay; rp += 2; meta.order = null; r.orders++; } else coins += show(f); }
  const a = meta.bones[site] || (meta.bones[site] = []), was = a.length; for (const b of R.newBones) if (!a.includes(b)) { a.push(b); rep.bones.push(b); rp += 2; } rep.boneWas = was; rep.boneNow = a.length; if (was < GIANT_PARTS && a.length >= GIANT_PARTS) { rep.giant = giantOf(site); rp += GIANT_RP; }
  meta.parts += R.stats.parts; rep.parts = R.stats.parts;
  for (const c of R.contracts) { const q = progress(c, R), ok = q.done; rep.contracts.push({ ...c, ok, v: q.v }); if (ok) { coins += c.coin; rp += c.rp; meta.doneC[c.id] = (meta.doneC[c.id] || 0) + 1; r.contracts++; } }
  if (!R.tutorial) { rp += 1 + Math.floor((R.stats.depth - R.map.from) / (R.map.to - R.map.from) * 3); if (!R.custom) { if (R.campK > (meta.camps[site] || 0)) { rp += R.campK - (meta.camps[site] || 0); meta.camps[site] = R.campK; } if (R.bottom && R.rule === 'none' && !meta.clear[site]) { meta.clear[site] = true; rep.rule2 = Object.keys(RULES).find(k => RULES[k].site === site); meta.new[rep.rule2] = true; rp += 10; } }
    rep.best = R.stats.depth > r.depth; r.depth = Math.max(r.depth, R.stats.depth); r.dug += R.stats.dug; r.combo = Math.max(r.combo, R.stats.comboMax); r.chain = Math.max(r.chain, R.stats.iceMax); r.perfect += R.allFinds().filter(f => f.integ >= 90).length; r.sectors += R.stats.sectors; r.time += R.time; r.mult = Math.max(r.mult, mult); resc ? r.rescues++ : r.returns++; meta.sectors[site] = (meta.sectors[site] || 0) + R.stats.sectors; r.haul = Math.max(r.haul, coins); if (R.custom) { const s = R.seed.slice(2) + '|' + keyOf(site, R.rule), sc = R.stats.depth - R.map.from + rep.haul; rep.score = sc; rep.bestScore = sc > (meta.chal[s] || 0); meta.chal[s] = Math.max(meta.chal[s] || 0, sc); } }
  for (const s in SETS) if (!before[s] && setDone(meta, s)) { rep.sets.push(s); rp += SET_RP; } if (R.tutorial) { meta.tut = Math.max(meta.tut, 1); meta.parts = Math.max(meta.parts, 1); } meta.coins += coins; meta.rp += rp; rep.coins = coins; rep.rp = rp; rep.rate = siteRate(meta, site); meta.report = rep; meta.intel = null; ensureSurface(meta); return rep;
}
