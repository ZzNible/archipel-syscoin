// The stage of the small games: one page, one evening, one finger. Nothing of the big game is loaded here, so that the page is there at once.
//   const S = new Stage(canvas);  S.on((dt, t) => { ... })    every picture; the function that comes back stops it
//   S.frame({ w, h, top, bottom, sky })                       what must be seen, in metres round (0, 0, 0), and the part of the screen it may use, in pixels
//   S.touch({ down, move, up })                               one finger: x, y in pixels, the time in milliseconds
//   S.look(x, y)                                              the line that goes from the eye through a point of the screen: { o, d }
//   S.where(v)                                                where a point of the scene is on the screen
import { Color, PerspectiveCamera, Scene, Vector3, Vector4, WebGLRenderer } from 'three';
import { backdrop, lanterns, surroundings } from './sky.js';

export const clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, mix = (a, b, k) => a + (b - a) * k, ease = k => (k = clamp(k), k * k * (3 - 2 * k)), out = k => 1 - (1 - clamp(k)) ** 3;
/** goes to b at a speed that does not depend on the number of pictures per second */
export const damp = (a, b, speed, dt) => a + (b - a) * (1 - Math.exp(-speed * dt));
/** a spring that is pulled towards `to`: s = { x, v } */
export const spring = (s, to, stiff, drag, dt) => { for (let n = Math.max(1, Math.ceil(dt / 0.008)), h = dt / n; n--;) { s.v += (stiff * (to - s.x) - drag * s.v) * h; s.x += s.v * h; } return s.x; };
export const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

/** the stage, or a few words when this browser cannot draw in 3D */
export const open = canvas => { try { return new Stage(canvas); } catch (e) { const w = document.querySelector('.p-wait'), fr = /^fr/i.test(navigator.language || ''); if (w) w.innerHTML = `<p>${fr ? 'Ce navigateur ne peut pas afficher la 3D.<br>Essaie avec un autre.' : 'This browser cannot draw in 3D.<br>Please try another one.'}</p>`; throw e; } };
export class Stage {
  constructor(canvas) {
    const gl = this.gl = new WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance', stencil: false }); gl.debug.checkShaderErrors = !!globalThis.DEV; gl.setClearColor(new Color('#0b1a3c'), 1); gl.info.autoReset = false;
    this.scene = new Scene(); this.cam = new PerspectiveCamera(26, 1, 0.5, 160); const uHour = { value: 0 }; this.env = surroundings(gl, uHour);
    /** shared by everything that is drawn: the evening, the time, the light that the scene gives (uGlowP, uGlowK), uDim = 1: all is dark */
    this.U = { uEnv: { value: this.env.texture }, uHour, uTime: { value: 0 }, uDim: { value: 0 }, uGlowP: { value: new Vector3() }, uGlowK: { value: 0 } };
    this.B = { uTime: this.U.uTime, uDim: this.U.uDim, uHour, uGlow: { value: new Vector4(0, 0, 0.5, 0) }, uGlowC: { value: new Color(1, 0.5, 0.14) }, uRatio: { value: 1 } };
    this.scene.add(backdrop(this.B), lanterns({ uTime: this.U.uTime, uDim: this.U.uDim, uHour }));
    this.subs = new Set(); this.t = 0; this.yaw = 0; this.tilt = 0; this.want = { w: 4, h: 5, top: 80, bottom: 200, sky: 0.7 }; this.cap = Math.min(devicePixelRatio || 1, 2.4); let was = 0; try { was = +localStorage.getItem('pocket.dpr'); } catch { /* private window */ } this.dpr = was ? Math.min(this.cap, Math.max(1, was)) : this.cap; /* what this device could follow last time */ this.cost = 0; this.count = 0; this.size();
    addEventListener('resize', () => this.size()); this.tick = this.tick.bind(this); this.lean = { x: 0, y: 0 };
    canvas.addEventListener('webglcontextrestored', () => { this.env.paint(); this.draw(); }); // a phone may take its graphics card back while one is away: what glass and steel mirror is painted again
    // the picture leans a little with the phone, or with the mouse
    addEventListener('deviceorientation', e => { if (e.gamma == null) return; const a = screen.orientation?.angle || 0, g = a === 90 ? e.beta : a === 270 || a === -90 ? -e.beta : e.gamma; this.zero = this.zero == null ? g : this.zero + (g - this.zero) * 0.01; this.lean.x = clamp((g - this.zero) / 22, -1, 1); });
    addEventListener('pointermove', e => { if (e.pointerType === 'mouse') this.lean.x = (e.clientX / innerWidth - 0.5) * 1.4; }, { passive: true });
  }
  /** the evening goes on: 0 = just after sunset, 1 = night. Slowly, a little at each picture */
  hour(v) { this.toHour = v; return this; }
  night(dt) { const u = this.U.uHour, to = this.toHour ?? 0; if (Math.abs(to - u.value) < 0.002) return; u.value = damp(u.value, to, 1.3, dt); if (Math.abs(u.value - (this.painted ?? 0)) > 0.02 || Math.abs(to - u.value) < 0.002) { this.painted = u.value; this.env.paint(); } }
  start() { this.last = performance.now(); requestAnimationFrame(this.tick); return this; }
  on(f) { this.subs.add(f); return () => this.subs.delete(f); }
  size() { const w = this.w = innerWidth, h = this.h = innerHeight; this.gl.setPixelRatio(this.dpr); this.gl.setSize(w, h, false); this.fit(); this.sized?.(); if (this.t) this.draw(); }
  frame(o) { Object.assign(this.want, o); this.fit(); }
  fit() {
    const { w, h, top, bottom, sky, left = 16, right = 16 } = this.want, W = this.w, H = this.h, c = this.cam, f = H / 2 / Math.tan(c.fov * Math.PI / 360), s = Math.min((W - left - right) / w, (H - top - bottom) / h), D = this.dist = f / s, cy = top + (H - top - bottom) / 2, cx = left + (W - left - right) / 2, sh = (sky - 0.5) * H, sx = cx - W / 2;
    this.scale = s; this.low = (cy - sky * H) * D / f; c.aspect = W / H; c.updateProjectionMatrix(); const e = c.projectionMatrix.elements; e[8] = -2 * sx / W; e[9] = 2 * sh / H; c.projectionMatrixInverse.copy(c.projectionMatrix).invert(); this.B.uRatio.value = W / H; this.aim();
  }
  aim() { const a = this.yaw, c = this.cam; const j = calm ? 0 : (this.kick || 0) ** 2 * this.dist * 0.0032; c.position.set(Math.sin(a) * this.dist + j * Math.sin(this.t * 61), this.low + this.tilt + j * Math.sin(this.t * 73 + 1), Math.cos(a) * this.dist); c.rotation.set(0, a, 0); c.updateMatrixWorld(); }
  look(x, y) { const o = this.cam.position.clone(), d = new Vector3(x / this.w * 2 - 1, 1 - y / this.h * 2, 0.5).unproject(this.cam).sub(o).normalize(); return { o, d }; }
  where(v) { const p = _v.copy(v).project(this.cam); return [(p.x + 1) / 2 * this.w, (1 - p.y) / 2 * this.h]; }
  tick(now) {
    if (this.manual) return; requestAnimationFrame(this.tick); if (document.hidden) { this.last = now; return; } const ms = now - this.last, dt = Math.min(ms / 1000, 0.05); this.last = now; if (ms <= 0) return; this.step(dt);
    // a phone that cannot follow gets fewer points, never fewer pictures
    if (ms < 200) { this.cost += ms; if (++this.count === 30) { const a = this.cost / 30; this.cost = this.count = 0; if (a > 24 && this.dpr > 1 && !globalThis.DEV) { this.dpr = Math.max(1, this.dpr * (a > 40 ? 0.7 : 0.84)); try { localStorage.setItem('pocket.dpr', this.dpr.toFixed(2)); } catch { /* same */ } this.size(); } } }
  }
  step(dt) { this.t += dt; this.U.uTime.value = this.t; this.kick = damp(this.kick || 0, 0, 6, dt); this.night(dt); for (const f of [...this.subs]) f(dt, this.t); if (!calm) { this.yaw = damp(this.yaw, this.lean.x * 0.055 + Math.sin(this.t * 0.31) * 0.012, 3, dt); this.tilt = damp(this.tilt, Math.sin(this.t * 0.23) * 0.05, 3, dt); } this.aim(); this.draw(); }
  draw() { if (this.blind) return; this.gl.info.reset(); this.before?.(); this.gl.render(this.scene, this.cam); this.after?.(); }
  touch(h) {
    const el = this.gl.domElement; let id = null; const t = e => e.timeStamp || performance.now();
    el.addEventListener('pointerdown', e => { if (id !== null || e.button) return; if (h.down?.(e.clientX, e.clientY, t(e)) === false) return; id = e.pointerId; try { el.setPointerCapture(id); } catch { /* the finger is already gone */ } e.preventDefault(); });
    el.addEventListener('pointermove', e => { if (e.pointerId !== id) return; const L = e.getCoalescedEvents?.() || []; for (const q of L.length ? L : [e]) h.move?.(q.clientX, q.clientY, t(q)); });
    const end = e => { if (e.pointerId !== id) return; id = null; h.up?.(e.clientX, e.clientY, t(e)); }; el.addEventListener('pointerup', end); el.addEventListener('pointercancel', end); el.addEventListener('contextmenu', e => e.preventDefault());
  }
}
const _v = new Vector3();
