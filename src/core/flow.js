// The level runtime. Every chapter is an async script that talks to the player through `ctx`.
import { THREE, PAL, glow } from './kit.js';
import { clamp, damp } from './noise.js';

export const ABORT = Symbol('abort');
export const EASE = { io: t => t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2, out: t => 1 - Math.pow(1 - t, 3), in: t => t * t * t, lin: t => t, back: t => 1 + 2.7 * Math.pow(t - 1, 3) + 1.7 * Math.pow(t - 1, 2), sine: t => 0.5 - Math.cos(Math.PI * t) / 2 };
const V = p => Array.isArray(p) ? new THREE.Vector3(...p) : p.clone();

/** Camera rig used in levels. All positions are given in stage coordinates (metres, y = 0 is the plaza). */
export class Rig {
  constructor(app) { this.app = app; this.pos = new THREE.Vector3(); this.look = new THREE.Vector3(); this.fov = 45; this.shakeK = 0; this.space = null; this.par = new THREE.Vector2(); this.sway = 1; this.follow = null; this.shift = 0; this.fitK = 1; this.framed = null; }
  /** portrait screens see less on the sides: widen the lens first, then step back */
  fit() { const a = this.app.camera.aspect, r = Math.max(1, 1.34 / a); const lens = Math.min(1.42, r), back = Math.min(2.1, r / lens), k = this.fitK; return { lens: 1 + (lens - 1) * k, back: 1 + (back - 1) * k }; }
  /** camera position that shows a box of w x h metres centred on `at`, whatever the shape of the screen */
  solve({ at, w, h, yaw = 0, pitch = 0.22, fov = 40, portrait }) { const a = this.app.camera.aspect; if (a < 0.95 && portrait) ({ at, w, h, yaw, pitch, fov } = { at, w, h, yaw, pitch, fov, ...portrait }); const t = Math.tan(fov * Math.PI / 360), d = Math.max(h / (2 * t * (a < 0.95 ? 0.6 : 0.74)), w / (2 * t * a * 0.92)); return { look: V(at), pos: V(at).add(new THREE.Vector3(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch)).multiplyScalar(d)), fov }; }
  refit() { if (this.framed && !this.busy) { const f = this.solve(this.framed); this.pos.copy(f.pos); this.look.copy(f.look); this.fov = f.fov; } }
  apply(dt, t) {
    const cam = this.app.camera, { lens, back } = this.fit(), p = this.pos.clone(), l = this.look.clone(); if (this.follow) this.follow(p, l, dt);
    p.sub(l).multiplyScalar(back).add(l);
    const inp = this.app.input; this.par.x = damp(this.par.x, inp.ndc.x, 2, dt); this.par.y = damp(this.par.y, inp.ndc.y, 2, dt);
    if (this.space) { this.space.updateWorldMatrix(true, false); this.space.localToWorld(p); this.space.localToWorld(l); }
    const d = p.distanceTo(l), right = new THREE.Vector3().subVectors(l, p).cross(new THREE.Vector3(0, 1, 0)).normalize(), k = this.sway * (this.app.reduced ? 0 : 1);
    p.addScaledVector(right, (this.par.x * 0.028 + Math.sin(t * 0.31) * 0.006) * d * k); p.y += (this.par.y * 0.016 + Math.sin(t * 0.43) * 0.004) * d * k;
    if (this.shakeK > 0.001) { const s = this.shakeK * (this.app.reduced ? 0.15 : 1); p.x += (Math.random() - 0.5) * s; p.y += (Math.random() - 0.5) * s; p.z += (Math.random() - 0.5) * s; this.shakeK *= Math.exp(-5 * dt); }
    cam.position.copy(p); cam.up.set(0, 1, 0); cam.lookAt(l); const f = 2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(this.fov) / 2) * lens) * 180 / Math.PI; cam.fov = f;
    const want = this.app.ui.viewShift(); this.shift = damp(this.shift, want, 4, dt); const w = innerWidth, h = innerHeight; if (this.shift > 0.004) cam.setViewOffset(w, h, 0, this.shift * h, w, h); else cam.clearViewOffset(); cam.updateProjectionMatrix();
  }
}

export class Ctx {
  constructor(app, isle, level) {
    this.app = app; this.isle = isle; this.level = level; this.stage = isle.stage; this.root = new THREE.Group(); this.stage.add(this.root);
    this.ui = app.ui; this.fx = app.fx; this.env = app.env; this.audio = app.audio; this.dead = false; this.rej = new Set(); this.ups = new Set(); this.offs = []; this.mistakes = 0; this.time = 0; this.hint = null; this.EASE = EASE;
    const rig = app.rig, self = this; rig.space = this.stage; rig.follow = null;
    this.cam = {
      rig,
      set(pos, look, fov = 45) { self._id = {}; rig.framed = null; rig.busy = false; rig.fitK = 1; rig.pos.copy(V(pos)); rig.look.copy(V(look)); rig.fov = fov; },
      /**
       * PREFERRED way to move the camera: say what must be visible and it always fits, on a wide screen as on a phone.
       * box: { at: [x, y, z] centre, w, h: size in metres, yaw: 0 = from the front (+z), pitch: 0.22 rad above, fov: 40, portrait: { overrides for phones held upright } }
       */
      frame(box, dur = 1.6, { ease = 'io' } = {}) { const f = rig.solve(box); return this._go(f.pos, f.look, f.fov, 0, dur, ease, box); },
      _go(p1, l1, fov, fit, dur, ease, box) { const p0 = rig.pos.clone(), l0 = rig.look.clone(), f0 = rig.fov, k0 = rig.fitK, id = self._id = {}, a0 = self.app.camera.aspect; rig.framed = box || null; rig.busy = true; return self.tween(dur, k => { if (self._id !== id) return; rig.pos.lerpVectors(p0, p1, k); rig.look.lerpVectors(l0, l1, k); rig.fov = f0 + (fov - f0) * k; rig.fitK = k0 + (fit - k0) * k; if (k >= 1) { rig.busy = false; if (self.app.camera.aspect !== a0) rig.refit(); /* the phone was turned during the move */ } }, ease); },
      /** glide to a new shot; resolves when it is reached */
      to(pos, look, dur = 1.8, { fov = 45, ease = 'io' } = {}) { return this._go(V(pos), V(look), fov, 1, dur, ease); },
      /** cam.chain(cam.to(...), () => cam.to(...)): the second shot starts only if nothing else moved the camera meanwhile */
      chain(shot, next) { const id = self._id; return shot.then(() => (self._id === id && !self.dead ? next() : 0)).catch(() => {}); },
      shake(k = 0.5) { rig.shakeK = Math.max(rig.shakeK, k); },
    };
  }
  get lang() { return this.app.lang; }
  /** true on phones held upright: lay things out on fewer columns */
  get portrait() { return this.app.camera.aspect < 0.95; }
  /** localised text of this level; {name} placeholders are replaced by vars */
  t(k, vars) { const T = this.level.text, s = (T[this.lang] || T.fr)[k] ?? T.fr[k]; if (s == null) { console.warn('missing text', this.level.id, k); return k; } return typeof s === 'string' && vars ? s.replace(/\{(\w+)\}/g, (_, n) => vars[n] ?? '') : s; }
  _p(fn) { if (this.dead) return Promise.reject(ABORT); return new Promise((res, rej) => { this.rej.add(rej); const ok = v => { this.rej.delete(rej); if (!this.dead) res(v); }; fn(ok, rej); }); }
  abort() { this.dead = true; for (const r of this.rej) r(ABORT); this.dispose(); }
  dispose() { this.dead = true; this.offs.forEach(f => f()); this.offs = []; this.ups.clear(); this.stage.remove(this.root); this.ui.clearLevel(); this.app.input.items = []; this.app.input.active = null; this.app.input.hover = null; this.app.input.dom.style.cursor = ''; this.app.onPointer = null; this.app.onEmptyDown = null; this.app.audio.setMood(0); this.root.traverse(o => { if (o.isMesh && o.geometry?.userData.own) o.geometry.dispose(); }); }
  tick(dt) { this.time += dt; for (const f of [...this.ups]) f(dt, this.time); }

  // ----- time -----
  /** run fn(dt, time) every frame until the level ends (or until you call the returned function) */
  on(fn) { this.ups.add(fn); return () => this.ups.delete(fn); }
  frame() { return this._p(ok => { const off = this.on(dt => { off(); ok(dt); }); }); }
  wait(s) { return this._p(ok => { let t = 0; const off = this.on(dt => { t += dt; if (t >= s) { off(); ok(); } }); }); }
  until(test) { return this._p(ok => { const off = this.on(() => { const v = test(); if (v) { off(); ok(v); } }); }); }
  tween(dur, fn, ease = 'io') { const e = typeof ease === 'function' ? ease : EASE[ease] || EASE.io; return this._p(ok => { let t = 0; if (dur <= 0) { fn(1, 1); return ok(); } fn(e(0), 0); const off = this.on(dt => { t += dt; const k = Math.min(1, t / dur); fn(e(k), k); if (k >= 1) { off(); ok(); } }); }); }
  /** move an object to a point of its parent's space, with an optional hop */
  move(obj, to, dur = 0.7, { hop = 0, ease = 'io', scale = null, rot = null } = {}) { const a = obj.position.clone(), b = V(to), s0 = obj.scale.x, r0 = obj.rotation.y; return this.tween(dur, (k, r) => { obj.position.lerpVectors(a, b, k); obj.position.y += Math.sin(Math.PI * r) * hop; if (scale != null) obj.scale.setScalar(s0 + (scale - s0) * k); if (rot != null) obj.rotation.y = r0 + (rot - r0) * k; }, ease); }
  pop(obj, scale = 1, dur = 0.5) { obj.visible = true; return this.tween(dur, k => obj.scale.setScalar(Math.max(0.0001, scale * k)), 'back'); }
  vanish(obj, dur = 0.35) { const s = obj.scale.x; return this.tween(dur, k => obj.scale.setScalar(Math.max(0.0001, s * (1 - k))), 'in').then(() => { obj.visible = false; }); }

  // ----- narration & HUD (keys are looked up in level.text) -----
  /** dialogue line(s); waits for the player. who: 'nova' or a key of level.cast */
  async say(keys, { who = 'nova', vars } = {}) { for (const k of [].concat(keys)) await this._p(ok => this.ui.say(this.t(k, vars), this.speaker(who), ok)); }
  /** same bubble, but does not block; replaced by the next line, removed by hush() */
  narrate(key, { who = 'nova', vars } = {}) { this.ui.say(this.t(key, vars), this.speaker(who), null); }
  hush() { this.ui.hush(); }
  speaker(w) { if (w === 'nova') return { name: 'Nova', color: '#1f5eff' }; const c = this.level.cast?.[w] || {}; return { name: c[this.lang] || c.fr || w, color: c.color || '#8a4b2f' }; }
  objective(key, vars) { this.ui.objective(key ? this.t(key, vars) : null); }
  toast(key, { kind = '', vars } = {}) { this.ui.toast(this.t(key, vars), kind); }
  /** a gauge under the objective. Returns {set(v, text?), remove()} */
  meter({ label, max = 1, value = 0, color = PAL.sys, mark = null, fmt = null, bar = true }) { return this.ui.meter({ label: this.t(label), max, value, color, mark, fmt, bar }); }
  /** badge telling whether what is shown is live: 'mainnet' | 'testnet' | 'integration' | 'research' | null */
  status(s) { this.ui.status(s); }
  mistake(key, vars) { this.mistakes++; this.sfx('bad'); this.cam.shake(0.25); if (key) this.ui.toast(this.t(key, vars), 'bad'); }
  sfx(n, o) { this.audio.play(n, o); }
  /** big buttons at the bottom; resolves with the index of the one pressed. items: text keys or {key, kind} */
  choose(items, vars) { const H = { dom: '[data-act="0"]' }; this.hint ||= H; return this._p(ok => this.ui.actions(items.map((k, i) => ({ label: this.t(k.key || k, vars), kind: k.kind || (i ? 'ghost' : ''), on: () => { this.ui.actions(null); if (this.hint === H) this.hint = null; ok(i); } })))); }
  /** persistent action buttons, you handle the clicks: [{key, kind, on}] ; pass null to remove */
  buttons(list) { return this.ui.actions(list && list.map(b => ({ ...b, label: b.label ?? this.t(b.key, b.vars) }))); }
  /** quiz card. q, a (array of keys), ok (index), why : text keys. Resolves true when the first answer was right */
  async quiz({ q, a, ok, why }) { const r = await this._p(done => this.ui.quiz({ q: this.t(q), a: a.map(k => this.t(k)), ok, why: this.t(why) }, done)); if (!r) this.mistakes++; return r; }

  // ----- 3D interaction -----
  item(obj, o) { const h = { obj, enabled: true, ...o }; this.app.input.items.push(h); h.off = () => { const L = this.app.input.items, i = L.indexOf(h); if (i >= 0) L.splice(i, 1); if (this.app.input.hover === h) { this.app.input.hover = null; this.app.input.dom.style.cursor = ''; } }; return h; }
  /** make an object tappable */
  pick(obj, onTap, { hover = true, tol = 0, center = null } = {}) { const s = obj.scale.x; let k = 1, want = 1; const h = this.item(obj, { tol, center, onTap: () => { this.sfx('tap'); onTap(h); }, onHover: v => { want = v && hover ? 1.08 : 1; h.hovered = v; } }); if (hover) { const off = this.on(dt => { const n = damp(k, want, 14, dt); if (Math.abs(n - k) > 1e-4) { obj.scale.multiplyScalar(n / k); k = n; } }); const o = h.off; h.off = () => { off(); obj.scale.multiplyScalar(1 / k); k = 1; o(); }; } void s; return h; }
  /** press and hold */
  hold(obj, { onStart, onTick, onEnd, tol = 0 }) { let on = false, t = 0; const h = this.item(obj, { tol, onDown: () => { on = true; t = 0; onStart?.(h); }, onUp: () => { if (on) { on = false; onEnd?.(t, h); } } }); h.isHold = true; const off = this.on(dt => { if (on) { t += dt; onTick?.(t, dt, h); } }), o = h.off; h.off = () => { off(); o(); }; return h; }
  /**
   * Drag & drop. targets: array of {obj, radius?, ...yourData}. onDrop(target|null) must return true to accept
   * (you then place the object yourself); otherwise the object flies back home.
   */
  drag(obj, { targets = [], onStart, onOver, onDrop, lift = 0.4, tol = 0 }) {
    const plane = new THREE.Plane(), hit = new THREE.Vector3(), off = new THREE.Vector3(), tmp = new THREE.Vector3(), n = new THREE.Vector3(); let home = obj.position.clone(), over = null; const par = obj.parent;
    const near = inp => { let b = null, bd = 1e9; for (const T of h.targets) { if (T.enabled === false) continue; T.obj.getWorldPosition(tmp); tmp.project(this.app.camera); const d = Math.hypot((tmp.x * 0.5 + 0.5) * innerWidth - inp.ptr.x, (0.5 - tmp.y * 0.5) * innerHeight - inp.ptr.y); if (d < (T.radius || (inp.ptr.type === 'mouse' ? 80 : 105)) && d < bd) { bd = d; b = T; } } return b; };
    const h = this.item(obj, { tol, cursor: 'grab', targets, onDown: inp => { home = obj.position.clone(); obj.getWorldPosition(tmp); this.app.camera.getWorldDirection(n).negate(); plane.setFromNormalAndCoplanarPoint(n, tmp); inp.setRay().ray.intersectPlane(plane, hit); off.subVectors(tmp, hit); h.dragging = true; this.sfx('pick'); this.app.input.dom.style.cursor = 'grabbing'; onStart?.(h); }, onMove: inp => { if (!h.dragging) return; if (!inp.setRay().ray.intersectPlane(plane, hit)) return; hit.add(off); hit.y += lift; par.worldToLocal(hit); obj.position.copy(hit); const o = near(inp); if (o !== over) { over = o; onOver?.(o, h); if (o) this.sfx('tick'); } }, onUp: (inp, cancel) => { if (!h.dragging) return; h.dragging = false; this.app.input.dom.style.cursor = ''; const T = cancel ? null : near(inp); over = null; onOver?.(null, h); h.finish(T); } });
    h.finish = T => { if (onDrop?.(T, h)) { this.sfx('drop'); return true; } h.enabled = false; this.move(obj, home, 0.35, { ease: 'out' }).then(() => { h.enabled = true; }, () => {}); return false; };
    return h;
  }
  /** point of the horizontal plane y = h (stage coordinates) under the pointer */
  pointerOnPlane(y = 0, normal = [0, 1, 0]) { const inp = this.app.input, r = inp.setRay().ray, o = this.stage.worldToLocal(r.origin.clone()), d = r.direction.clone().transformDirection(new THREE.Matrix4().copy(this.stage.matrixWorld).invert()), n = new THREE.Vector3(...normal), k = (y - o.dot(n)) / d.dot(n); return k > 0 ? o.addScaledVector(d, k) : null; }
  get pointer() { return this.app.input.ptr; }
  /** DOM label glued to a 3D object or a stage position. cls: '' | 'big' | 'num' | 'good' | 'bad' | 'btc' | 'sys' | 'nevm' | 'zk' | 'ghost' */
  tag(target, text, { cls = '', dy = 0, dx = 0 } = {}) { const T = this.ui.tag(target.isObject3D ? target : null, target.isObject3D ? null : V(target), this.stage, text, cls, dx, dy); this.offs.push(() => T.remove()); return T; }
  world(obj) { return obj.isObject3D ? obj.getWorldPosition(new THREE.Vector3()) : this.stage.localToWorld(V(obj)); }
  burst(at, color, n, o) { this.fx.burst(this.world(at), color, n, o); }
  ring(at, color, o) { this.fx.ring(this.world(at), color, o); }
  beam(a, b, color, o) { return this.fx.beam(this.world(a), this.world(b), color, o); }
  add(...o) { this.root.add(...o); return o[0]; }
  glow(color, size, pos, op) { const g = glow(color, size, op); if (pos) g.position.set(...pos); this.root.add(g); return g; }
  light(color, intensity, pos, dist = 30) { const l = new THREE.PointLight(color, intensity, dist, 1.7); l.position.set(...pos); this.root.add(l); return l; }
}
export { clamp };
