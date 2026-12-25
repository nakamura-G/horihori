// 博物館・巨大骨格・発掘率・値段の計算
import { FINDS, SETS, SITES, GIANT_PARTS, KEYS, STRATA } from './data.js';
import { siteLayers, giantOf } from './terrain.js';
export const FIND = Object.fromEntries(FINDS.map(f => [f.id, f]));
export const TIER = [0, 1, 1.7, 2.8, 4.4];
export const keyOf = (site, rule) => site + (rule && rule !== 'none' ? ':' + rule : '');
export const findValue = (id, integ, gen = 0) => Math.round(FIND[id].v * (.3 + .7 * integ / 100) * (1 + .3 * gen) * (integ >= 90 ? 1.35 : 1));
export const setDone = (meta, s) => FINDS.filter(f => f.set === s).every(f => meta.museum[f.id] && meta.museum[f.id].shown);
export const setCount = (meta, s) => { const a = FINDS.filter(f => f.set === s); return [a.filter(f => meta.museum[f.id] && meta.museum[f.id].shown).length, a.length]; };
export const doneSets = meta => Object.fromEntries(Object.keys(SETS).filter(s => setDone(meta, s)).map(s => [s, true]));
export function siteRate(meta, siteId, rule) { // 現場の発掘率（骨格60・中継所20・発見12・片付け8）
  const k = keyOf(siteId, rule), site = SITES.find(s => s.id === siteId), ls = siteLayers(site, rule), bones = (meta.bones[k] || []).length / GIANT_PARTS, camps = Math.min(1, (meta.camps[k] || 0) / (ls.length * 2)), pool = FINDS.filter(f => f.l.some(l => ls.includes(l))), found = pool.filter(f => meta.museum[f.id]).length / pool.length, tidy = Math.min(1, (meta.sectors[k] || 0) / 60);
  return Math.floor((bones * 60 + camps * 20 + found * 12 + tidy * 8) * 10) / 10;
}
export function curatorTips(meta) { const o = []; for (const s of Object.keys(SETS)) { const [a, b] = setCount(meta, s); if (a < b) { const miss = FINDS.filter(f => f.set === s && !(meta.museum[f.id] && meta.museum[f.id].shown)); o.push({ s, left: b - a, miss, where: [...new Set(miss.flatMap(f => f.l))].map(l => STRATA[l].name) }); } } return o.sort((a, b) => a.left - b.left).slice(0, 3); }

// 巨大骨格の形。20の部位を決まった場所に置く（描くのは render 側）。座標は幅1000×高さ420
export function giantShape(kind) {
  const o = [], add = (t, x, y, r = 0, s = 1) => o.push({ t, x, y, r, s });
  if (kind === 'whale') { add('skull', 160, 225, .05, 1.5); add('jaw', 170, 300, .12, 1.35); for (let i = 0; i < 9; i++) add('vert', 285 + i * 68, 195 - Math.sin(i / 8 * 3.14) * 46 + i * 4, .02 * i, 1.2 - i * .06); for (let i = 0; i < 6; i++) add('rib', 300 + i * 62, 262 - Math.sin((i + 1) / 7 * 3.14) * 40, .08 * i - .1, 1.45 - Math.abs(i - 2) * .16); add('fin', 330, 345, .5, 1.1); add('tail', 900, 190, -.1, 1.2); add('orb', 128, 210, 0, .5); }
  else if (kind === 'dragon') { add('skull', 120, 130, .2, 1.15); add('jaw', 126, 176, .3, 1); add('horn', 170, 72, -.4, 1); for (let i = 0; i < 9; i++) { const q = i / 8; add('vert', 210 + i * 78, 175 + Math.sin(q * 6.28) * 74, Math.cos(q * 6.28) * .5, 1.05 - q * .45); } for (let i = 0; i < 4; i++) add('rib', 330 + i * 62, 260 + (i % 2) * 6, .05, 1.05 - i * .1); add('limb', 360, 345, .15, 1); add('limb', 590, 330, -.2, .95); add('wing', 420, 92, 0, 1.2); add('tail', 915, 235, .5, .8); }
  else if (kind === 'city') { for (let i = 0; i < 5; i++) add('tower', 130 + i * 185, 250 - (i % 2) * 50, 0, 1.1 + (i % 3) * .22); for (let i = 0; i < 5; i++) add('gear', 210 + i * 160, 350 - (i % 2) * 40, i, .7 + (i % 3) * .22); for (let i = 0; i < 4; i++) add('arch', 222 + i * 185, 300, 0, 1); for (let i = 0; i < 3; i++) add('pipe', 200 + i * 300, 392, 0, 1.1); add('dome', 500, 120, 0, 1.4); add('orb', 500, 70, 0, .8); add('gear', 500, 215, 0, 1.4); }
  else if (kind === 'king') { add('crown', 500, 40, 0, 1.2); add('skull2', 500, 105, 0, 1.3); for (let i = 0; i < 4; i++) add('vert', 500, 172 + i * 38, 1.57, .85); for (let i = 0; i < 4; i++) add('ribs2', 500, 190 + i * 32, 0, 1.25 - i * .12); add('limb', 330, 230, .5, 1.2); add('limb', 670, 230, -.5, 1.2); add('hand2', 235, 330, .3, 1); add('hand2', 765, 330, -.3, 1); add('pelvis', 500, 335, 0, 1.2); add('limb', 400, 385, 1.2, 1.1); add('limb', 600, 385, -1.2, 1.1); add('sword', 850, 235, .12, 1.3); add('orb', 235, 285, 0, .6); add('throne', 500, 250, 0, 1); }
  else { add('skull', 110, 300, -.2, 1); add('jaw', 120, 345, -.1, .9); for (let i = 0; i < 12; i++) { const q = i / 11; add('vert', 190 + i * 62, 270 + Math.sin(q * 9.4) * 88, Math.cos(q * 9.4) * .7, 1 - q * .4); } for (let i = 0; i < 4; i++) add('fin', 230 + i * 160, 190 + (i % 2) * 150, i % 2 ? .5 : -2.6, .7); add('tail', 930, 280, 0, .8); add('orb', 95, 285, 0, .4); }
  return o;
}
