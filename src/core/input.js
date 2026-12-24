// Pointer + keyboard. One pointer abstraction for mouse, pen and touch.
import * as THREE from 'three';
export class Input {
  constructor(dom, app) {
    this.dom = dom; this.app = app; this.keys = new Set(); this.ptr = { x: 0, y: 0, down: false, id: -1, sx: 0, sy: 0, moved: 0, type: 'mouse' }; this.ndc = new THREE.Vector2(); this.ray = new THREE.Raycaster(); this.items = []; this.active = null; this.hover = null; this.joy = null;
    dom.style.touchAction = 'none';
    dom.addEventListener('pointerdown', e => this.down(e)); addEventListener('pointermove', e => this.move(e)); addEventListener('pointerup', e => this.up(e)); addEventListener('pointercancel', e => this.up(e, true)); dom.addEventListener('contextmenu', e => e.preventDefault());
    addEventListener('keydown', e => { if (e.target.closest?.('input,textarea')) return; if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key) && e.target.tagName !== 'BUTTON') e.preventDefault(); if (!e.repeat) this.app.onKey?.(e.key, e); this.keys.add(e.code); });
    addEventListener('keyup', e => this.keys.delete(e.code)); addEventListener('blur', () => this.keys.clear()); addEventListener('visibilitychange', () => { if (document.hidden) { this.keys.clear(); this.release(); } });
  }
  at(e) { const r = this.dom.getBoundingClientRect(); this.ptr.x = e.clientX - r.left; this.ptr.y = e.clientY - r.top; this.ndc.set(this.ptr.x / r.width * 2 - 1, -(this.ptr.y / r.height) * 2 + 1); this.ptr.type = e.pointerType; }
  setRay() { this.ray.setFromCamera(this.ndc, this.app.camera); return this.ray; }
  /** nearest interactive object under the pointer, with a finger-sized tolerance */
  find() {
    const L = this.items.filter(i => i.enabled !== false && i.obj.visible); if (!L.length) return null; this.setRay();
    let best = null, bd = 1e9; for (const it of L) { const h = this.ray.intersectObject(it.obj, true).find(q => !q.object.isSprite && !q.object.userData.noPick); if (h && h.distance < bd) { bd = h.distance; best = it; } } if (best) return best;
    const w = innerWidth, h = innerHeight, v = new THREE.Vector3(), tol = this.ptr.type === 'mouse' ? 22 : 46; let bp = 1e9;
    for (const it of L) { it.obj.getWorldPosition(v); if (it.center) v.add(it.center); v.project(this.app.camera); if (v.z > 1) continue; const d = Math.hypot((v.x * 0.5 + 0.5) * w - this.ptr.x, (0.5 - v.y * 0.5) * h - this.ptr.y); if (d < Math.max(tol, it.tol || 0) && d < bp) { bp = d; best = it; } } return best;
  }
  /** lets go of whatever is held: the "up" event was lost (tab hidden, finger lost by the system) */
  release() { if (!this.ptr.down) return; this.ptr.down = false; const a = this.active; this.active = null; this.joy = null; a?.onUp?.(this, true); }
  down(e) {
    if (this.ptr.down) { if (e.pointerId !== this.ptr.id && !e.isPrimary) return; this.release(); } this.at(e); Object.assign(this.ptr, { down: true, id: e.pointerId, sx: this.ptr.x, sy: this.ptr.y, moved: 0 }); this.app.audio.start();
    if (this.app.mode === 'fly') { this.joy = { x: this.ptr.x, y: this.ptr.y }; return; }
    const it = this.find(); this.active = it; if (it) { try { this.dom.setPointerCapture(e.pointerId); } catch { /* synthetic pointer */ } it.onDown?.(this); } else this.app.onEmptyDown?.(this);
  }
  move(e) {
    if (this.ptr.down && e.pointerId !== this.ptr.id) return; const px = this.ptr.x, py = this.ptr.y; this.at(e); if (this.ptr.down) this.ptr.moved += Math.hypot(this.ptr.x - px, this.ptr.y - py);
    if (this.active) this.active.onMove?.(this); else if (!this.ptr.down && this.app.mode === 'level') { const h = this.find(); if (h !== this.hover) { this.hover?.onHover?.(false); this.hover = h; h?.onHover?.(true); this.dom.style.cursor = h ? (h.cursor || 'pointer') : ''; } }
    this.app.onPointer?.(this);
  }
  up(e, cancel) {
    if (!this.ptr.down || e.pointerId !== this.ptr.id) return; this.at(e); this.ptr.down = false; const a = this.active; this.active = null; this.joy = null;
    if (a) { a.onUp?.(this, cancel); if (!cancel && (a.onTap && this.ptr.moved < 24)) a.onTap(this); }
  }
  /** steering vector for the skiff */
  steer() {
    const k = this.keys, L = k.has('ArrowLeft') || k.has('KeyA') || k.has('KeyQ'), R = k.has('ArrowRight') || k.has('KeyD'), U = k.has('ArrowUp') || k.has('KeyW') || k.has('KeyZ'), D = k.has('ArrowDown') || k.has('KeyS'); let x = (R ? 1 : 0) - (L ? 1 : 0), y = (U ? 1 : 0) - (D ? 1 : 0), boost = k.has('ShiftLeft') || k.has('ShiftRight') || k.has('Space');
    if (this.joy && this.ptr.down) { const dx = (this.ptr.x - this.joy.x) / 90, dy = (this.ptr.y - this.joy.y) / 90; x += Math.max(-1, Math.min(1, dx)); y += Math.max(-1, Math.min(1, -dy)); if (Math.hypot(dx, dy) > 1.35) boost = true; }
    return { x: Math.max(-1, Math.min(1, x)), y: Math.max(-1, Math.min(1, y)), boost };
  }
}
