// Pointer, keyboard and gamepad. One pointer abstraction for mouse, pen and touch.
import * as THREE from 'three';
export class Input {
  constructor(dom, app) {
    this.dom = dom; this.app = app; this.keys = new Set(); this.ptr = { x: 0, y: 0, down: false, id: -1, sx: 0, sy: 0, moved: 0, type: 'mouse' }; this.ndc = new THREE.Vector2(); this.ray = new THREE.Raycaster(); this.items = []; this.active = null; this.hover = null; this.joy = null;
    this.boostBtn = false; this.want = null; this.tap2 = {}; this.kx = this.ky = 0; this.pad = null; this.padPrev = []; this.used = matchMedia('(pointer:coarse)').matches ? 'touch' : 'keys'; this.invert = false;
    dom.style.touchAction = 'none';
    dom.addEventListener('pointerdown', e => this.down(e)); addEventListener('pointermove', e => this.move(e)); addEventListener('pointerup', e => this.up(e)); addEventListener('pointercancel', e => this.up(e, true)); dom.addEventListener('contextmenu', e => e.preventDefault());
    addEventListener('keydown', e => { if (e.target.closest?.('input,textarea')) return; if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key) && e.target.tagName !== 'BUTTON') e.preventDefault(); if (!e.repeat) { this.used = 'keys'; this.app.onKey?.(e.key, e); this.figureKey(e.code); } this.keys.add(e.code); });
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
    if (this.app.mode === 'fly' || this.app.mode === 'play') { this.joy = { x: this.ptr.x, y: this.ptr.y }; this.used = this.ptr.type === 'mouse' ? 'mouse' : 'touch'; const now = performance.now(); if (now - (this.tapT || 0) < 300 && Math.hypot(this.ptr.x - this.tapX, this.ptr.y - this.tapY) < 60) this.want = { k: 'roll', dir: this.ptr.x > innerWidth / 2 ? 1 : -1 }; this.tapT = now; this.tapX = this.ptr.x; this.tapY = this.ptr.y; return; }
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
  /** Shift, or the same direction twice: a barrel roll to that side; with the nose up, a loop */
  figureKey(code) {
    if (this.app.mode !== 'fly' && this.app.mode !== 'play') return; const now = performance.now(), d = code === 'ArrowLeft' || code === 'KeyA' || code === 'KeyQ' ? -1 : code === 'ArrowRight' || code === 'KeyD' ? 1 : 0;
    if (d) { if (this.tap2.d === d && now - this.tap2.t < 270) { this.want = { k: 'roll', dir: d }; this.tap2 = {}; } else this.tap2 = { d, t: now }; } else if (code === 'ShiftLeft' || code === 'ShiftRight') this.figure(); else if (code !== 'Space') this.tap2 = {};
  }
  /** the figure that suits the way the boat is steered right now */
  figure() { const s = this.raw(); this.want = s.y > 0.45 && Math.abs(s.x) < 0.6 ? { k: 'loop', dir: 1 } : { k: 'roll', dir: s.x ? Math.sign(s.x) : (this.side = -(this.side || 1)) }; }
  raw() { const k = this.keys, h = (...c) => c.some(q => k.has(q)); let x = (h('ArrowRight', 'KeyD') ? 1 : 0) - (h('ArrowLeft', 'KeyA', 'KeyQ') ? 1 : 0), y = (h('ArrowUp', 'KeyW', 'KeyZ') ? 1 : 0) - (h('ArrowDown', 'KeyS') ? 1 : 0); const J = this.stickAt(); if (J) { x += J.x; y += J.y; } if (this.pad) { x += this.pad.x; y += this.pad.y; } return { x, y: this.invert ? -y : y }; }
  /** thumb stick (or mouse drag): a small dead zone, then a soft curve */
  stickAt() { if (!this.joy || !this.ptr.down) return null; const R = this.ptr.type === 'mouse' ? 110 : 72, f = v => { const a = Math.min(1, Math.abs(v) / R), q = a < 0.08 ? 0 : (a - 0.08) / 0.92; return Math.sign(v) * (0.35 * q + 0.65 * q * q * (3 - 2 * q)); }; return { x: f(this.ptr.x - this.joy.x), y: f(this.joy.y - this.ptr.y), r: Math.hypot(this.ptr.x - this.joy.x, this.ptr.y - this.joy.y) }; }
  /** standard gamepad: left stick or cross to steer, A or right trigger to boost, X or bumpers for figures, B or left trigger to brake */
  poll() {
    let g = null; try { g = [...(navigator.getGamepads?.() || [])].find(p => p && p.connected && p.buttons.length >= 10); } catch { /* refused by a sandbox */ } if (!g) { this.pad = null; return; } const b = i => !!g.buttons[i]?.pressed, dz = v => Math.abs(v) < 0.16 ? 0 : Math.sign(v) * Math.pow((Math.abs(v) - 0.16) / 0.84, 1.35), P = this.padPrev, hit = i => b(i) && !P[i]; const x = dz(g.axes[0] || 0) + (b(15) ? 1 : 0) - (b(14) ? 1 : 0), y = -dz(g.axes[1] || 0) + (b(12) ? 1 : 0) - (b(13) ? 1 : 0), app = this.app, fly = app.mode === 'fly' || app.mode === 'play';
    this.pad = { x: Math.max(-1, Math.min(1, x)), y: Math.max(-1, Math.min(1, y)), boost: fly && (b(0) || b(7)), brake: b(1) || b(6) }; if (Math.abs(x) + Math.abs(y) > 0.3 || g.buttons.some(q => q.pressed)) { if (this.used !== 'pad') { this.used = 'pad'; app.onDevice?.('pad'); } }
    if (hit(0) || hit(2) || hit(9)) app.audio?.start?.(); if (hit(2)) this.figure(); if (hit(4)) this.want = { k: 'roll', dir: -1 }; if (hit(5)) this.want = { k: 'roll', dir: 1 }; for (const [i, n] of [[0, 'a'], [1, 'b'], [3, 'y'], [9, 'start'], [8, 'back'], [12, 'up'], [13, 'down'], [14, 'left'], [15, 'right']]) if (hit(i)) { this.padPrev = [...this.padPrev]; this.padPrev[i] = true; app.onPad?.(n); } this.padPrev = g.buttons.map(q => q.pressed);
  }
  /** steering vector for the skiff: { x, y, boost, brake, trick } */
  steer(dt = 1 / 60) {
    const k = this.keys, r = this.raw(), J = this.stickAt(), analog = !!J || !!(this.pad && (this.pad.x || this.pad.y)), q = analog ? 1 : 1 - Math.exp(-11 * dt), X = Math.max(-1, Math.min(1, r.x)), Y = Math.max(-1, Math.min(1, r.y)); this.kx += (X - this.kx) * q; this.ky += (Y - this.ky) * q; if (!X && Math.abs(this.kx) < 0.03) this.kx = 0; if (!Y && Math.abs(this.ky) < 0.03) this.ky = 0;
    const boost = k.has('Space') || this.boostBtn || !!this.pad?.boost || !!(J && J.r > 121 && this.ptr.type !== 'mouse'), brake = k.has('KeyC') || k.has('KeyX') || k.has('ControlLeft') || !!this.pad?.brake, trick = this.want; this.want = null;
    return { x: this.kx, y: this.ky, boost, brake, trick };
  }
}
