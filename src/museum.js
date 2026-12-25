// 博物館・巨大骨格・発掘率・値段の計算
import { FINDS, SITES, GIANT_PARTS } from './data.js';
export const FIND = Object.fromEntries(FINDS.map(f => [f.id, f]));
export const TIER = [0, 1, 1.5, 2.2];
export const keyOf = (site, rule) => site + (rule && rule !== 'none' ? ':' + rule : '');
export const findValue = (id, integ) => Math.round(FIND[id].v * (.3 + .7 * integ / 100) * (integ >= 90 ? 1.35 : 1));
export const setDone = (meta, s) => FINDS.filter(f => f.set === s).every(f => meta.museum[f.id]);
export const setCount = (meta, s) => { const a = FINDS.filter(f => f.set === s); return [a.filter(f => meta.museum[f.id]).length, a.length]; };
export const boneRate = (meta, site, extra = 0) => Math.min(100, Math.round(((meta.bones[site] || []).length + extra) / GIANT_PARTS * 100));
export function siteRate(meta, siteId, extra = 0) { // 現場の発掘率（骨格や遺跡60・中継所20・発見12・片付け8）
  const site = SITES.find(s => s.id === siteId), ls = site.layers, bones = Math.min(1, ((meta.bones[siteId] || []).length + extra) / GIANT_PARTS), camps = Math.min(1, (meta.camps[siteId] || 0) / (ls.length * 2)), pool = FINDS.filter(f => f.l.some(l => ls.includes(l))), found = pool.filter(f => meta.museum[f.id]).length / pool.length, tidy = Math.min(1, (meta.sectors[siteId] || 0) / 60);
  return Math.floor((bones * 60 + camps * 20 + found * 12 + tidy * 8) * 10) / 10;
}

// 巨大骨格の形。20の部位を決まった場所に置く（描くのは render 側）。座標は幅1000×高さ420
export function giantShape(kind) {
  const o = [], add = (t, x, y, r = 0, s = 1) => o.push({ t, x, y, r, s });
  if (kind === 'whale') { add('skull', 160, 225, .05, 1.5); add('jaw', 170, 300, .12, 1.35); for (let i = 0; i < 9; i++) add('vert', 285 + i * 68, 195 - Math.sin(i / 8 * 3.14) * 46 + i * 4, .02 * i, 1.2 - i * .06); for (let i = 0; i < 6; i++) add('rib', 300 + i * 62, 262 - Math.sin((i + 1) / 7 * 3.14) * 40, .08 * i - .1, 1.45 - Math.abs(i - 2) * .16); add('fin', 330, 345, .5, 1.1); add('tail', 900, 190, -.1, 1.2); add('orb', 128, 210, 0, .5); }
  else if (kind === 'city') { for (let i = 0; i < 5; i++) add('tower', 130 + i * 185, 250 - (i % 2) * 50, 0, 1.1 + (i % 3) * .22); for (let i = 0; i < 5; i++) add('gear', 210 + i * 160, 350 - (i % 2) * 40, i, .7 + (i % 3) * .22); for (let i = 0; i < 4; i++) add('arch', 222 + i * 185, 300, 0, 1); for (let i = 0; i < 3; i++) add('pipe', 200 + i * 300, 392, 0, 1.1); add('dome', 500, 120, 0, 1.4); add('orb', 500, 70, 0, .8); add('gear', 500, 215, 0, 1.4); }
  else if (kind === 'king') { add('crown', 500, 40, 0, 1.2); add('skull2', 500, 105, 0, 1.3); for (let i = 0; i < 4; i++) add('vert', 500, 172 + i * 38, 1.57, .85); for (let i = 0; i < 4; i++) add('ribs2', 500, 190 + i * 32, 0, 1.25 - i * .12); add('limb', 330, 230, .5, 1.2); add('limb', 670, 230, -.5, 1.2); add('hand2', 235, 330, .3, 1); add('hand2', 765, 330, -.3, 1); add('pelvis', 500, 335, 0, 1.2); add('limb', 400, 385, 1.2, 1.1); add('limb', 600, 385, -1.2, 1.1); add('sword', 850, 235, .12, 1.3); add('orb', 235, 285, 0, .6); add('throne', 500, 250, 0, 1); }
  return o;
}
