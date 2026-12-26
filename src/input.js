// 操作：指1本（またはマウス）だけ。画面の点を、つるはしの当たる場所へ直す
import { clamp } from './rng.js';
import { W } from './terrain.js';
export class Input {
  constructor(root, set) { this.set = set; this.root = root; this.s = { down: false, x: W / 2, y: 0, mode: null, pillar: false }; this.id = null; this.px = 0; this.py = 0; this.touch = true; this.keys = {}; this.ret = false; this.enabled = false; this.hover = false; this.bind(); }
  reset() { this.id = null; this.s.down = false; this.keys = {}; this.ret = false; this.s.mode = null; this.s.pillar = false; }
  bind() {
    const z = this.root, at = e => { const r = z.getBoundingClientRect(); this.px = e.clientX - r.left; this.py = e.clientY - r.top; };
    z.addEventListener('pointerdown', e => { if (!this.enabled || this.id !== null || (e.pointerType === 'mouse' && e.button)) return; e.preventDefault(); this.id = e.pointerId; this.touch = e.pointerType !== 'mouse'; try { z.setPointerCapture(e.pointerId); } catch { } at(e); this.s.down = true; this.fresh = true; });
    addEventListener('pointermove', e => { if (this.id === e.pointerId) at(e); else if (this.id === null && e.pointerType === 'mouse' && this.enabled) { this.touch = false; this.hover = true; at(e); } });
    const up = e => { if (this.id !== e.pointerId) return; this.id = null; this.s.down = false; }; addEventListener('pointerup', up); addEventListener('pointercancel', up);
    addEventListener('touchend', e => { if (e.touches.length === 0) { this.id = null; this.s.down = false; this.ret = false; } }, { passive: true }); addEventListener('blur', () => this.reset()); // 離した合図の取りこぼし対策
    addEventListener('keydown', e => { if (!this.enabled || e.repeat || /INPUT|TEXTAREA/.test(document.activeElement?.tagName)) return; const k = e.key.toLowerCase(); this.keys[k] = true; if (k === 'f') this.s.pillar = true; if (/^[1-5]$/.test(k)) this.num = +k; }); addEventListener('keyup', e => { this.keys[e.key.toLowerCase()] = false; });
  }
  lift() { return this.touch ? [0, 50, 76][this.set().lift] ?? 50 : 0; } // 指で隠れないよう、少し上を掘る
  poll(r) { const [x, y] = r.toCell(this.px, this.py - this.lift()); this.s.x = clamp(x, .9, W - 1.1); this.s.y = y; return this.s.down || (this.hover && !this.touch) ? { x: this.s.x, y } : null; }
}
