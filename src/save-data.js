// セーブ：localStorage。本体＋控えの2枚持ち。壊れていたら控え→初期化の順で必ず起動する
import { DEFAULT_SETTINGS } from './data.js';
export const SAVE_V = 1, KEY = 'horihori-save', BAK = 'horihori-save-bak', RUN = 'horihori-run', SLOT = 'horihori-slot-';
export function newMeta() {
  return { v: SAVE_V, coins: 0, rp: 0, tools: { drill: { lv: 0 }, vacuum: { lv: 0 }, brush: { lv: 0 }, pillar: { lv: 0 } }, research: {}, autos: {}, bones: {}, gifts: {}, museum: {}, keys: {}, camps: {}, sectors: {}, doneC: {}, core: false, gen: 0, rules: [],
    load: { main: ['drill', 'vacuum'], aux: 'pillar', cons: 'props' }, site: 'valley', rule: 'none', startK: 0, custom: { on: false, seed: '', site: 'valley', rule: 'none' }, chal: {}, offers: null, chosen: [], reroll: 1, runs: 0, tut: 0, pending: null, new: {},
    rec: { depth: 0, dug: 0, haul: 0, returns: 0, collapses: 0, contracts: 0, combo: 0, chain: 0, perfect: 0, sectors: 0, time: 0, bySite: {} }, settings: { ...DEFAULT_SETTINGS }, base: (Math.random() * 1e9) | 0, t: 0 };
}
const obj = v => v && typeof v === 'object' && !Array.isArray(v);
export function migrate(d) { // 足りない項目を初期値で埋める。型が違う物は捨てる
  if (!obj(d) || typeof d.v !== 'number') throw new Error('セーブデータの形が違います'); const n = newMeta(); const mix = (a, b) => { for (const k in a) { if (b[k] === undefined || b[k] === null) continue; if (obj(a[k])) { if (obj(b[k])) { if (Object.keys(a[k]).length) mix(a[k], b[k]); for (const q in b[k]) if (!(q in a[k])) a[k][q] = b[k][q]; } } else if (Array.isArray(a[k])) { if (Array.isArray(b[k])) a[k] = b[k]; } else if (a[k] === null || typeof a[k] === typeof b[k]) { if (typeof b[k] !== 'number' || Number.isFinite(b[k])) a[k] = b[k]; } } }; mix(n, d); n.v = SAVE_V; return n;
}
const store = () => { try { return globalThis.localStorage || null; } catch { return null; } };
export function saveMeta(meta, st = store()) { if (!st) return false; try { meta.t = Date.now(); const s = JSON.stringify(meta), old = st.getItem(KEY); if (old && old.length > 50) st.setItem(BAK, old); st.setItem(KEY, s); return true; } catch { return false; } }
export function loadMeta(st = store()) { const r = { meta: null, note: '' }; if (st) for (const [k, note] of [[KEY, ''], [BAK, 'セーブデータが壊れていたため、ひとつ前の控えから復旧しました']]) { let s = null; try { s = st.getItem(k); } catch { } if (!s) continue; try { r.meta = migrate(JSON.parse(s)); r.note = note; return r; } catch { r.note = 'セーブデータが壊れていたため、はじめから始めます'; } } r.meta = newMeta(); return r; }
export function saveRun(d, st = store()) { if (!st) return false; try { if (d) st.setItem(RUN, JSON.stringify(d)); else st.removeItem(RUN); return true; } catch { return false; } }
export function loadRunData(st = store()) { if (!st) return null; try { const s = st.getItem(RUN); return s ? JSON.parse(s) : null; } catch { return null; } }
export function saveSlot(i, meta, st = store()) { try { st.setItem(SLOT + i, JSON.stringify({ ...meta, t: Date.now() })); return true; } catch { return false; } }
export function loadSlot(i, st = store()) { try { const s = st.getItem(SLOT + i); return s ? migrate(JSON.parse(s)) : null; } catch { return null; } }
export function exportText(meta) { return 'HORI1.' + btoa(unescape(encodeURIComponent(JSON.stringify(meta)))); }
export function importText(s) { s = String(s).trim(); if (!s.startsWith('HORI1.')) throw new Error('この文字列はセーブデータではありません'); return migrate(JSON.parse(decodeURIComponent(escape(atob(s.slice(6)))))); }
