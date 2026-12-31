// The level runtime. Every chapter is an async script that talks to the player through `ctx`.
import { THREE, PAL, glow } from './kit.js';
import { clamp, damp } from './noise.js';
import { followQuality } from './surface.js';
import { world as folk } from './people.js';
import { track } from './lamps.js';

export const ABORT = Symbol('abort');
export const EASE = { io: t => t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2, out: t => 1 - Math.pow(1 - t, 3), in: t => t * t * t, lin: t => t, back: t => 1 + 2.7 * Math.pow(t - 1, 3) + 1.7 * Math.pow(t - 1, 2), sine: t => 0.5 - Math.cos(Math.PI * t) / 2,
  /** camera moves: leaves softly, arrives a hair too far and settles */
  cine: t => { const u = Math.min(1, t / 0.88), s = u * u * u * (u * (u * 6 - 15) + 10); return t < 0.6 ? s : s + 0.011 * Math.sin(Math.PI * (t - 0.6) / 0.4) ** 2 * (1 - (t - 0.6) / 0.4 * 0.4); } };
const V = p => Array.isArray(p) ? new THREE.Vector3(...p) : p.clone(), Y = new THREE.Vector3(0, 1, 0);
/** Squash and stretch that never fights with the chapter: if somebody else sets the scale in between, that new scale becomes the base. */
const bases = new WeakMap();
function squash(o, k) { let b = bases.get(o); if (!b) { if (k === 1) return; bases.set(o, b = { base: o.scale.clone(), last: o.scale.clone() }); } if (!o.scale.equals(b.last)) b.base.copy(o.scale); if (k === 1) { o.scale.copy(b.base); bases.delete(o); return; } const w = 1 / Math.sqrt(k); o.scale.set(b.base.x * w, b.base.y * k, b.base.z * w); b.last.copy(o.scale); }
/** give back the memory of what a chapter built; anything shared is simply sent again to the graphics card at its next use */
export const release = root => root.traverse(o => { o.geometry?.dispose(); if (o.isInstancedMesh) o.dispose(); if (o.isSkinnedMesh) o.skeleton?.dispose(); for (const m of [].concat(o.material || [])) for (const k of ['map', 'emissiveMap', 'alphaMap']) if (m[k]?.isCanvasTexture) m[k].dispose(); });
let ringT; const ringTex = () => ringT ||= (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'); const g = x.createRadialGradient(64, 64, 8, 64, 64, 62); g.addColorStop(0, 'rgba(255,255,255,.16)'); g.addColorStop(0.62, 'rgba(255,255,255,.05)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); x.strokeStyle = '#fff'; x.lineCap = 'round'; x.lineWidth = 5; for (let i = 0; i < 4; i++) { x.beginPath(); x.arc(64, 64, 50, i * Math.PI / 2 + 0.28, (i + 1) * Math.PI / 2 - 0.28); x.stroke(); } const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();

/** Camera rig used in levels. All positions are given in stage coordinates (metres, y = 0 is the plaza). */
export class Rig {
  constructor(app) { this.app = app; this.pos = new THREE.Vector3(); this.look = new THREE.Vector3(); this.fov = 45; this.shakeK = 0; this.space = null; this.par = new THREE.Vector2(); this.sway = 1; this.follow = null; this.cx = this.cy = 0.5; this.zoom = 1; this.fitK = 1; this.framed = null; this.lean = 0; this.leanTo = 0; followQuality(() => app.quality); folk.camera = app.camera; }
  /** portrait screens see less on the sides: widen the lens first, then step back */
  fit() { const a = this.app.camera.aspect, r = Math.max(1, 1.34 / a); const lens = Math.min(1.42, r), back = Math.min(2.1, r / lens), k = this.fitK; return { lens: 1 + (lens - 1) * k, back: 1 + (back - 1) * k }; }
  /** camera position that shows a box of w x h metres centred on `at`, whatever the shape of the screen */
  solve({ at, w, h, yaw = 0, pitch = 0.22, fov = 40, portrait }) { const a = this.app.camera.aspect; if (a < 0.95 && portrait) ({ at, w, h, yaw, pitch, fov } = { at, w, h, yaw, pitch, fov, ...portrait }); const t = Math.tan(fov * Math.PI / 360), d = Math.max(h / (2 * t * (a < 0.95 ? 0.6 : 0.74)), w / (2 * t * a * 0.92)); return { look: V(at), pos: V(at).add(new THREE.Vector3(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch)).multiplyScalar(d)), fov }; }
  refit() { if (this.framed && !this.busy) { const f = this.framed.solve?.() || this.solve(this.framed); this.pos.copy(f.pos); this.look.copy(f.look); this.fov = f.fov; } }
  apply(dt, t) {
    folk.reduced = !!this.app.reduced;
    const cam = this.app.camera, { lens, back } = this.fit(), p = this.pos.clone(), l = this.look.clone(); if (this.follow) this.follow(p, l, dt);
    p.sub(l).multiplyScalar(back).add(l); this.lean = damp(this.lean, this.app.reduced || this.busy || this.follow ? 0 : this.leanTo, 0.9, dt); if (this.lean > 1e-4) p.lerp(l, this.lean * 0.035);
    const inp = this.app.input; this.par.x = damp(this.par.x, inp.ndc.x, 2, dt); this.par.y = damp(this.par.y, inp.ndc.y, 2, dt);
    if (this.space) { this.space.updateWorldMatrix(true, false); this.space.localToWorld(p); this.space.localToWorld(l); }
    const d = p.distanceTo(l), right = new THREE.Vector3().subVectors(l, p).cross(new THREE.Vector3(0, 1, 0)).normalize(), k = this.sway * (this.app.reduced ? 0 : 1);
    p.addScaledVector(right, (this.par.x * 0.028 + Math.sin(t * 0.31) * 0.0065 + Math.sin(t * 0.83 + 1.7) * 0.0016) * d * k); p.y += (this.par.y * 0.016 + Math.sin(t * 0.43) * 0.0045 + Math.sin(t * 1.07) * 0.0011) * d * k; l.addScaledVector(right, Math.sin(t * 0.57 + 0.6) * 0.0012 * d * k); // a camera held by somebody who breathes
    if (this.shakeK > 0.001) { const s = this.shakeK * (this.app.reduced ? 0.15 : 1), w = t * 38; p.addScaledVector(right, (Math.sin(w) + Math.sin(w * 1.7 + 2) * 0.5) * 0.3 * s); p.y += (Math.sin(w * 1.23 + 1) + Math.sin(w * 2.1) * 0.5) * 0.3 * s; this.shakeK *= Math.exp(-5 * dt); }
    cam.position.copy(p); cam.up.set(0, 1, 0); cam.lookAt(l); const f = 2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(this.fov) / 2) * lens) * 180 / Math.PI; cam.fov = f;
    // where the middle of the picture goes: a little higher when somebody speaks (a shot made by the lesson kit already leaves room for the caption), into the free part of the screen beside or above the question of an island and its last card
    const R = this.app.ui.clearing, x = R ? (R[0] + R[1]) / 2 : 0.5, y = R ? (R[2] + R[3]) / 2 : 0.5 - (this.framed?.safe ? 0 : this.app.ui.viewShift()), z = R ? R[4] : 1, s = R ? 2.6 : 4;
    this.cx = damp(this.cx, x, s, dt); this.cy = damp(this.cy, y, s, dt); this.zoom = damp(this.zoom, z, s, dt); const w = innerWidth, h = innerHeight, Z = this.zoom; if (Math.abs(this.cx - 0.5) + Math.abs(this.cy - 0.5) + 1 - Z > 0.004) cam.setViewOffset(w, h, w * (0.5 - this.cx / Z), h * (0.5 - this.cy / Z), w / Z, h / Z); else cam.clearViewOffset(); cam.updateProjectionMatrix();
  }
}

/** from one shot to the next the camera swings around its subject instead of sliding along a straight line */
function orbit(p0, l0, p1, l1) {
  const a = p0.clone().sub(l0), b = p1.clone().sub(l1), ra = Math.max(a.length(), 1e-3), rb = Math.max(b.length(), 1e-3), ya = Math.atan2(a.x, a.z), pa = Math.asin(clamp(a.y / ra, -1, 1)), pb = Math.asin(clamp(b.y / rb, -1, 1)); let dy = Math.atan2(b.x, b.z) - ya; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); const far = l0.distanceTo(l1), mix = Math.abs(dy) > 2.2 ? 0 : clamp(1.4 - far / Math.max(ra, rb) * 0.5), L = new THREE.Vector3(), S = new THREE.Vector3();
  return (k, out) => { S.lerpVectors(p0, p1, k); if (k <= 0 || k === 1 || mix <= 0) return out.copy(S); const y = ya + dy * k, p = pa + (pb - pa) * k, r = ra * Math.pow(rb / ra, k); L.lerpVectors(l0, l1, k); out.set(L.x + Math.sin(y) * Math.cos(p) * r, L.y + Math.sin(p) * r, L.z + Math.cos(y) * Math.cos(p) * r); return out.lerp(S, 1 - mix); };
}

export class Ctx {
  constructor(app, isle, level) {
    this.app = app; this.isle = isle; this.level = level; this.stage = isle.stage; this.root = new THREE.Group(); this.made = new Set(); this.stage.add(this.root);
    this.ui = app.ui; this.fx = app.fx; this.env = app.env; this.audio = app.audio; this.dead = false; this.rej = new Set(); this.ups = new Set(); this.offs = []; this.mistakes = 0; this.time = 0; this.hint = null; this.EASE = EASE; this.dir = { who: null, me: null, t: 0, hold: 0, said: '', pulse: -9 };
    const rig = app.rig, self = this; rig.space = this.stage; rig.follow = null;
    this.cam = {
      rig,
      set(pos, look, fov = 45) { self._id = {}; rig.framed = null; rig.busy = false; rig.fitK = 1; rig.pos.copy(V(pos)); rig.look.copy(V(look)); rig.fov = fov; },
      /**
       * PREFERRED way to move the camera: say what must be visible and it always fits, on a wide screen as on a phone.
       * box: { at: [x, y, z] centre, w, h: size in metres, yaw: 0 = from the front (+z), pitch: 0.22 rad above, fov: 40, portrait: { overrides for phones held upright } }
       */
      frame(box, dur = 1.6, { ease = 'cine' } = {}) { const f = rig.solve(box); return this._go(f.pos, f.look, f.fov, 0, dur, ease, box); },
      _go(p1, l1, fov, fit, dur, ease, box) { if (self.app.reduced && ease === 'cine') ease = 'io'; const p0 = rig.pos.clone(), l0 = rig.look.clone(), arc = orbit(p0, l0, p1, l1), f0 = rig.fov, k0 = rig.fitK, id = self._id = {}, a0 = self.app.camera.aspect; rig.framed = box || null; rig.busy = true; return self.tween(dur, k => { if (self._id !== id) return; rig.look.lerpVectors(l0, l1, k); arc(k, rig.pos); rig.fov = f0 + (fov - f0) * k; rig.fitK = k0 + (fit - k0) * k; if (k >= 1) { rig.busy = false; if (self.app.camera.aspect !== a0) rig.refit(); /* the phone was turned during the move */ } }, ease); },
      /** glide to a new shot; resolves when it is reached */
      to(pos, look, dur = 1.8, { fov = 45, ease = 'cine' } = {}) { return this._go(V(pos), V(look), fov, 1, dur, ease); },
      /** cam.chain(cam.to(...), () => cam.to(...)): the second shot starts only if nothing else moved the camera meanwhile */
      chain(shot, next) { const id = self._id; return shot.then(() => (self._id === id && !self.dead ? next() : 0)).catch(() => {}); },
      shake(k = 0.5) { rig.shakeK = Math.max(rig.shakeK, k); },
    };
  }
  get lang() { return this.app.lang; }
  /** The whole lesson turns round the middle of the plaza, and the light with it: another part of the island comes behind it. Before anything is built; the monument and the camera stay where they are */
  turn(a) {
    const rig = this.app.rig, I = this.isle, old = this.stage; old.updateWorldMatrix(true, false); const p = old.localToWorld(rig.pos.clone()), l = old.localToWorld(rig.look.clone());
    if (old === I.stage) { const g = this.stage = rig.space = new THREE.Group(); I.stage.add(g); g.add(this.root); this.offs.push(() => { I.turned = 0; }); }
    I.turned = this.stage.rotation.y = a; this.stage.updateWorldMatrix(true, true); rig.pos.copy(this.stage.worldToLocal(p)); rig.look.copy(this.stage.worldToLocal(l)); return this;
  }
  /** true on phones held upright: lay things out on fewer columns */
  get portrait() { return this.app.camera.aspect < 0.95; }
  /** localised text of this level; {name} placeholders are replaced by vars */
  t(k, vars) { const T = this.level.text, s = (T[this.lang] || T.fr)[k] ?? T.fr[k]; if (s == null) { console.warn('missing text', this.level.id, k); return k; } return typeof s === 'string' && vars ? s.replace(/\{(\w+)\}/g, (_, n) => vars[n] ?? '') : s; }
  _p(fn) { if (this.dead) return Promise.reject(ABORT); return new Promise((res, rej) => { this.rej.add(rej); const ok = v => { this.rej.delete(rej); if (!this.dead) res(v); }; fn(ok, rej); }); }
  abort() { this.dead = true; this._quiet(); this.app.post?.focus?.(null); this.app.rig.leanTo = 0; for (const r of this.rej) r(ABORT); this.dispose(); }
  dispose() { this.dead = true; this.offs.forEach(f => f()); this.offs = []; this.ups.clear(); this.stage.remove(this.root); if (this.stage !== this.isle.stage) this.stage.removeFromParent(); this.ui.clearLevel(); this.app.input.items = []; this.app.input.active = null; this.app.input.hover = null; this.app.input.dom.style.cursor = ''; this.app.onPointer = null; this.app.onEmptyDown = null; this.app.audio.setMood(0); for (const o of [this.root, ...this.made]) release(o); this.made.clear(); }
  tick(dt) { this.time += dt; for (const f of [...this.ups]) f(dt, this.time); if (!this.dead) this._direct(dt); }

  // ----- staging: who is on stage, who speaks, who listens -----
  /** the character of the 3D scene that plays `who` ('ferro', 'vega', ..., 'nova' = the pilot of the skiff), or null */
  actor(who) { const seen = o => { for (; o; o = o.parent) if (!o.visible) return false; return true; }; for (const p of this.folk()) if (p.role === who && seen(p)) return p; return null; }
  folk() { if (this._folk && this.time - this._folkT < 1.5 && this.time >= this._folkT) return this._folk; const L = [], add = o => { if (o.userData.person === o) L.push(o); }; this.stage.traverse(add); this.app.player?.g?.traverse(add); this._folkT = this.time; return this._folk = L; }
  /** somebody reacts: act('ferro', 'joy' | 'worry' | 'surprise' | 'nod' | 'wave' | 'think' | 'point' | 'proud'), or everybody on stage: act(null, 'joy') */
  act(who, emote, look) { for (const p of who ? [this.actor(who)].filter(Boolean) : this.folk()) { p.emote(emote); if (look !== undefined) p.look(look); } }
  /** the end of a chapter: everybody jumps for joy, waves, and the light swells (called when the lanterns are handed over) */
  celebrate() { this.dir.pulse = -9; this.glee(1); this.act(null, 'joy', 'camera'); let n = 0; const off = this.on(() => { n++; if (n === 110) this.act(null, 'wave', 'camera'); if (n === 240) this.act(null, 'joy'); if (n > 240) off(); }); }
  /** small wave of light over the picture for a success, never two in a row */
  glee(k = 0.5) { if (this.time - this.dir.pulse < 3) return; this.dir.pulse = this.time; this.app.post?.pulse?.(this.app.reduced ? k * 0.3 : k); }
  _speak(who, text, blocks) {
    const d = this.dir, me = this.actor(who); if (d.me && d.me !== me) { d.me.talk(false); d.me.look(null); } d.who = who; d.me = me; d.t = 0; d.text = Math.min(9, text.length / 24); d.blocks = blocks; d.over = false; d.said = text; if (!me) return; me.look('camera'); me.talk(true); if (/[!]/.test(text) && Math.random() < 0.5) me.emote('proud'); const head = me.joints?.head; for (const p of this.folk()) if (p !== me && !this.hands) p.look(head || null);
  }
  _quiet() { const d = this.dir; if (d.me) { d.me.talk(false); for (const p of this.folk()) p.look(null); } d.me = null; d.who = null; d.hold = 0.5; }
  _direct(dt) {
    const d = this.dir, rig = this.app.rig; if (d.who) { d.t += dt; if (!d.over) { const typing = this.ui.dlg?.typing?.(); if (d.t > 0.5 && !typing && d.t > d.text * 0.55) { d.over = true; if (d.me) { d.me.talk(false); d.me.emote(/\?\s*$/.test(d.said) ? 'think' : 'listen'); } } } if (!this.ui.dlg && d.t > 0.2) this._quiet(); }
    // while somebody explains, the camera leans in and the far background melts like in a photograph of a miniature
    const on = !!d.who && d.blocks && !rig.busy && !rig.follow; if (on) d.hold = 0.35; else if (d.hold > 0) d.hold -= dt; const want = on || d.hold > 0 && d.focus; rig.leanTo = on ? 1 : 0;
    if (want && on) { const f = (d.focus ||= new THREE.Vector3()); this.stage.localToWorld(f.copy(rig.look)); const c = this.app.camera.position, far = c.distanceTo(f), him = d.me?.headAt ? c.distanceTo(d.me.headAt(tmpF)) : far; this.app.post?.focus?.(f, { range: Math.max(9, Math.abs(him - far) + 7, far * 0.45), blur: this.app.reduced ? 0.3 : 0.75 }); } else if (!want && d.focus) { d.focus = null; this.app.post?.focus?.(...(d.rest || [null])); }
  }

  // ----- time -----
  /** run fn(dt, time) every frame until the level ends (or until you call the returned function) */
  on(fn) { this.ups.add(fn); return () => this.ups.delete(fn); }
  frame() { return this._p(ok => { const off = this.on(dt => { off(); ok(dt); }); }); }
  wait(s) { return this._p(ok => { let t = 0; const off = this.on(dt => { t += dt; if (t >= s) { off(); ok(); } }); }); }
  until(test) { return this._p(ok => { const off = this.on(() => { const v = test(); if (v) { off(); ok(v); } }); }); }
  tween(dur, fn, ease = 'io') { const e = typeof ease === 'function' ? ease : EASE[ease] || EASE.io; return this._p(ok => { let t = 0; if (dur <= 0) { fn(1, 1); return ok(); } fn(e(0), 0); const off = this.on(dt => { t += dt; const k = Math.min(1, t / dur); fn(e(k), k); if (k >= 1) { off(); ok(); } }); }); }
  /** move an object to a point of its parent's space, with an optional hop */
  move(obj, to, dur = 0.7, { hop = 0, ease = 'io', scale = null, rot = null } = {}) { const a = obj.position.clone(), b = V(to), s0 = obj.scale.x, r0 = obj.rotation.y; return this.tween(dur, (k, r) => { obj.position.lerpVectors(a, b, k); obj.position.y += Math.sin(Math.PI * r) * hop; if (hop > 0.2 && scale == null && obj.isObject3D) squash(obj, r >= 1 ? 1 : 1 + Math.cos(Math.PI * r) ** 2 * Math.sin(Math.PI * r) * 0.42 - (r < 0.08 ? (0.08 - r) * 1.6 : 0)); if (scale != null) obj.scale.setScalar(s0 + (scale - s0) * k); if (rot != null) obj.rotation.y = r0 + (rot - r0) * k; }, ease); }
  pop(obj, scale = 1, dur = 0.5) { obj.visible = true; return this.tween(dur, (k, r) => { const v = Math.max(0.0001, scale * k), j = r >= 1 ? 0 : Math.sin(r * Math.PI * 2.4) * (1 - r) * 0.26; obj.scale.set(v * (1 - j * 0.5), v * (1 + j), v * (1 - j * 0.5)); }, 'back'); }
  vanish(obj, dur = 0.35) { const s = obj.scale.x; return this.tween(dur, k => obj.scale.setScalar(Math.max(0.0001, s * (1 - k))), 'in').then(() => { obj.visible = false; }); }

  // ----- narration & HUD (keys are looked up in level.text) -----
  /** dialogue line(s); waits for the player. who: 'nova' or a key of level.cast. A line m3 whose text also has a key m3x offers this longer explanation to whoever wants it */
  async say(keys, { who = 'nova', vars } = {}) { for (const k of [].concat(keys)) await this._p(ok => { const s = this.t(k, vars), T = this.level.text; this.ui.say(s, this.speaker(who), ok, (T[this.lang] || T.fr)[k + 'x'] && this.t(k + 'x', vars)); this._speak(who, s, true); }); }
  /** same bubble, but does not block; replaced by the next line, removed by hush() */
  narrate(key, { who = 'nova', vars } = {}) { const s = this.t(key, vars); this.ui.say(s, this.speaker(who), null); this._speak(who, s, false); }
  hush() { this.ui.hush(); this._quiet(); }
  speaker(w) { if (w === 'nova') return { name: 'Nova', color: '#1f5eff' }; const c = this.level.cast?.[w] || {}; return { name: c[this.lang] || c.fr || w, color: c.color || '#8a4b2f' }; }
  /** the instruction. o: { icon, n, of } when the gesture or the step cannot be guessed (see ui_lesson.js) */
  objective(key, vars, o) { this.ui.objective(key ? this.t(key, vars) : null, o); }
  /** where the messages unroll from now on, see Interface.messages */
  messages(at) { this.ui.messages(at); }
  toast(key, { kind = '', vars } = {}) { this.ui.toast(this.t(key, vars), kind); }
  /** a gauge under the objective. Returns {set(v, text?), remove()} */
  meter({ label, max = 1, value = 0, color = PAL.sys, mark = null, fmt = null, bar = true }) { return this.ui.meter({ label: this.t(label), max, value, color, mark, fmt, bar }); }
  /** badge telling whether what is shown is live: 'mainnet' | 'testnet' | 'integration' | 'design' | null */
  status(s) { this.ui.status(s); }
  /** the floor of the model one is on, for the small tower in the corner: 'btc' | 'core' | 'nevm' | 'l1' | 'zk' | 'you' */
  floor(p) { this.ui.floor?.(p); return this; }
  mistake(key, vars) { this.mistakes++; this.sfx('bad'); this.cam.shake(0.25); this.act(null, 'worry'); if (key) this.ui.toast(this.t(key, vars), 'bad'); }
  sfx(n, o) { this.audio.play(n, o); if (n === 'star') { this.act(null, 'joy'); this.glee(0.55); } else if (n === 'good') { this.act(null, 'nod'); this.glee(0.22); } else if (n === 'alarm') this.act(null, 'surprise'); }
  /** big buttons at the bottom; resolves with the index of the one pressed. items: text keys or {key, kind} */
  choose(items, vars) { const H = { dom: '[data-act="0"]' }; this.hint ||= H; return this._p(ok => this.ui.actions(items.map((k, i) => ({ label: this.t(k.key || k, vars), kind: k.kind || (i ? 'ghost' : ''), on: () => { this.ui.actions(null); if (this.hint === H) this.hint = null; ok(i); } })))); }
  /** persistent action buttons, you handle the clicks: [{key, kind, on}] ; pass null to remove */
  buttons(list) { return this.ui.actions(list && list.map(b => ({ ...b, label: b.label ?? this.t(b.key, b.vars) }))); }
  /** quiz card. q, a (array of keys), ok (index), why : text keys. Resolves true when the first answer was right */
  async quiz({ q, a, ok, why }) { const r = await this._p(done => this.ui.quiz({ q: this.t(q), a: a.map(k => this.t(k)), ok, why: this.t(why) }, done)); if (!r) { this.mistakes++; this.act(null, 'think'); } else { this.act(null, 'joy'); this.glee(0.45); } return r; }

  // ----- 3D interaction -----
  item(obj, o) { const h = { obj, enabled: true, ...o }; this.app.input.items.push(h); h.off = () => { const L = this.app.input.items, i = L.indexOf(h); if (i >= 0) L.splice(i, 1); if (this.app.input.hover === h) { this.app.input.hover = null; this.app.input.dom.style.cursor = ''; } }; return h; }
  /** make an object tappable */
  pick(obj, onTap, { hover = true, tol = 0, center = null } = {}) { const s = obj.scale.x; let k = 1, want = 1, v = 0; const h = this.item(obj, { tol, center, onTap: () => { this.sfx('tap'); v = -3.2; onTap(h); }, onHover: v => { want = v && hover ? 1.08 : 1; h.hovered = v; } }); if (hover) { const off = this.on(dt => { const q = Math.min(dt, 1 / 30); v += ((want - k) * 420 - v * 22) * q; const n = clamp(k + v * q, 0.7, 1.3); if (Math.abs(n - k) > 1e-4) { obj.scale.multiplyScalar(n / k); k = n; } }); const o = h.off; h.off = () => { off(); obj.scale.multiplyScalar(1 / k); k = 1; o(); }; } void s; return h; }
  /** press and hold */
  hold(obj, { onStart, onTick, onEnd, tol = 0 }) { let on = false, t = 0; const h = this.item(obj, { tol, onDown: () => { on = true; t = 0; onStart?.(h); }, onUp: () => { if (on) { on = false; onEnd?.(t, h); } } }); h.isHold = true; const off = this.on(dt => { if (on) { t += dt; onTick?.(t, dt, h); } }), o = h.off; h.off = () => { off(); o(); }; return h; }
  /**
   * Drag & drop. targets: array of {obj, radius?, ...yourData}. onDrop(target|null) must return true to accept
   * (you then place the object yourself); otherwise the object flies back home.
   */
  drag(obj, { targets = [], onStart, onOver, onDrop, lift = 0.4, tol = 0 }) {
    const plane = new THREE.Plane(), hit = new THREE.Vector3(), off = new THREE.Vector3(), tmp = new THREE.Vector3(), n = new THREE.Vector3(); let home = obj.position.clone(), over = null; const par = obj.parent;
    const near = inp => { let b = null, bd = 1e9; for (const T of h.targets) { if (T.enabled === false) continue; T.obj.getWorldPosition(tmp); tmp.project(this.app.camera); const d = Math.hypot((tmp.x * 0.5 + 0.5) * innerWidth - inp.ptr.x, (0.5 - tmp.y * 0.5) * innerHeight - inp.ptr.y); if (d < (T.radius || (inp.ptr.type === 'mouse' ? 80 : 105)) && d < bd) { bd = d; b = T; } } return b; };
    // feel: the object is lifted, leans into the movement, is drawn to a target that wants it, and lands with weight
    const goal = new THREE.Vector3(), prev = new THREE.Vector3(), vel = new THREE.Vector3(), q0 = new THREE.Quaternion(), qL = new THREE.Quaternion(), qT = new THREE.Quaternion(), ax = new THREE.Vector3(), calm = () => this.app.reduced; let live = false, pull = 0, up = 0, marks = null, stop = null;
    const release = () => { if (!live) return; live = false; this.hands = null; squash(obj, 1); if (obj.quaternion.equals(qL)) obj.quaternion.copy(q0); marks?.off(); marks = null; for (const p of this.folk()) p.look(null); };
    const settle = () => { let t = 0; stop?.(); stop = this.on(dt => { t += dt; const k = Math.min(1, t / 0.42); squash(obj, k >= 1 || !obj.parent ? 1 : 1 - Math.sin(k * Math.PI * 2.5) * (1 - k) ** 2 * 0.3 * (calm() ? 0.3 : 1)); if (k >= 1) { stop(); stop = null; } }); };
    const begin = () => { stop?.(); stop = null; squash(obj, 1); live = true; this.hands = obj; pull = 0; up = 0; goal.copy(obj.position); prev.copy(obj.position); vel.set(0, 0, 0); q0.copy(obj.quaternion); qL.copy(q0); marks = this._marks(obj, h.targets); for (const p of this.folk()) p.look(obj);
      const off = this.on(dt => {
        if (!h.dragging || !live || !obj.parent) { off(); release(); return; } const f = Math.max(dt, 1e-3), e = 1 - Math.exp(-26 * dt); pull = damp(pull, over ? 0.42 : 0, 11, dt); ax.copy(goal); if (over && pull > 0.01) { over.obj.getWorldPosition(tmp); par.worldToLocal(tmp); if (Number.isFinite(tmp.x) && tmp.distanceTo(goal) < 40) ax.lerp(tmp, pull); }
        obj.position.lerp(ax, e); vel.lerp(ax.copy(obj.position).sub(prev).divideScalar(f), 1 - Math.exp(-12 * dt)); prev.copy(obj.position); up = damp(up, 1, 12, dt);
        if (!calm()) { const sp = Math.min(1, vel.length() / 14); if (!obj.quaternion.equals(qL)) q0.copy(obj.quaternion); qT.setFromAxisAngle(ax.set(vel.y * 0.4, 0, -vel.x).normalize().multiplyScalar(sp > 0.01 ? 1 : 0).lengthSq() > 0.5 ? ax : Y, sp > 0.01 ? sp * 0.34 : 0); obj.quaternion.copy(qT).multiply(q0); qL.copy(obj.quaternion); squash(obj, 1 + 0.10 * Math.sin(Math.min(1, up) * Math.PI) + sp * 0.05 + (over ? Math.sin(this.time * 14) * 0.012 : 0)); }
        marks?.tick(dt, over);
      }); };
    const h = this.item(obj, { tol, cursor: 'grab', targets, onDown: inp => { home = obj.position.clone(); obj.getWorldPosition(tmp); this.app.camera.getWorldDirection(n).negate(); plane.setFromNormalAndCoplanarPoint(n, tmp); inp.setRay().ray.intersectPlane(plane, hit); off.subVectors(tmp, hit); h.dragging = true; this.sfx('pick'); this.app.input.dom.style.cursor = 'grabbing'; release(); begin(); onStart?.(h); }, onMove: inp => { if (!h.dragging) return; if (!inp.setRay().ray.intersectPlane(plane, hit)) return; hit.add(off); hit.y += lift; par.worldToLocal(hit); goal.copy(hit); if (!live) obj.position.copy(hit); const o = near(inp); if (o !== over) { over = o; onOver?.(o, h); if (o) this.sfx('tick'); } }, onUp: (inp, cancel) => { if (!h.dragging) return; h.dragging = false; this.app.input.dom.style.cursor = ''; const T = cancel ? null : near(inp); over = null; release(); onOver?.(null, h); h.finish(T); } });
    h.finish = T => { release(); if (onDrop?.(T, h)) { this.sfx('drop'); if (T) settle(); return true; } h.enabled = false; this.move(obj, home, 0.35, { ease: 'out' }).then(() => { h.enabled = true; settle(); }, () => {}); return false; };
    return h;
  }
  /** soft signs over the places that can receive the dragged object, and its ghost in the one it is about to join */
  _marks(obj, targets) {
    const L = targets.filter(T => T.enabled !== false && T.obj?.isObject3D).slice(0, 8), g = new THREE.Group(), box = new THREE.Box3(), S = new THREE.Vector3(), m = new THREE.Matrix4(), size = o => { box.makeEmpty(); let n = 0; o.traverse(x => { if (x.isMesh && x.visible && x.geometry && n < 24 && !x.isInstancedMesh && !x.isSkinnedMesh) { n++; x.geometry.boundingBox || x.geometry.computeBoundingBox(); box.union(b2.copy(x.geometry.boundingBox).applyMatrix4(x.matrixWorld)); } }); return box.isEmpty() ? 1.4 : clamp(box.getSize(S).length() * 0.62, 0.9, 4.2); };
    obj.updateWorldMatrix(true, true); const R = size(obj), big = []; obj.traverse(x => { if (x.isMesh && !x.isInstancedMesh && !x.isSkinnedMesh && x.visible && !x.material.isMeshBasicMaterial && x.material.visible !== false && x.geometry?.attributes.position) big.push([x.geometry.attributes.position.count, x]); }); big.sort((a, b) => b[0] - a[0]); const inv = m.copy(obj.matrixWorld).invert();
    const gm = new THREE.MeshBasicMaterial({ color: '#cfe0ff', transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending }), ghost = new THREE.Group(); for (const [, x] of big.slice(0, 3)) { const c = new THREE.Mesh(x.geometry, gm); c.matrixAutoUpdate = false; c.matrix.multiplyMatrices(inv, x.matrixWorld); ghost.add(c); } ghost.visible = false; ghost.traverse(o => { o.userData.noPick = true; });
    const marks = L.map(T => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: ringTex(), color: '#dbe6ff', transparent: true, opacity: 0, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending })); s.renderOrder = 6; s.raycast = () => {}; g.add(s); return { T, s, r: Math.min(R, size(T.obj) * 1.15), k: 0 }; }); g.add(ghost); this.app.scene.add(g); let a = 0, out = false; const p = new THREE.Vector3();
    const tick = (dt, over) => { a = damp(a, out ? 0 : 1, out ? 12 : 6, dt); for (const M of marks) { const on = M.T === over, ok = M.T.enabled !== false; M.k = damp(M.k, on ? 1 : 0, 14, dt); M.T.obj.getWorldPosition(M.s.position); const w = 1 + Math.sin(this.time * 4.2) * 0.035; M.s.scale.setScalar(M.r * 1.38 * w * (1.22 - 0.3 * M.k) * (1.35 - 0.35 * a)); M.s.material.rotation = this.time * 0.35 * (1 - M.k); M.s.material.opacity = ok ? a * (0.3 + 0.62 * M.k) : 0; }
      const on = over && marks.find(M => M.T === over); ghost.visible = !!on; if (on) { over.obj.getWorldPosition(p); ghost.position.copy(p); obj.getWorldQuaternion(ghost.quaternion); obj.getWorldScale(ghost.scale); gm.opacity = (0.10 + 0.04 * Math.sin(this.time * 6)) * a * on.k; } };
    const drop = () => { this.app.scene.remove(g); gm.dispose(); marks.forEach(M => M.s.material.dispose()); }; this.offs.push(drop);
    return { tick, off: () => { out = true; ghost.visible = false; let t = 0; const end = this.on(dt => { t += dt; tick(dt, null); if (t > 0.35) { end(); drop(); const i = this.offs.indexOf(drop); if (i >= 0) this.offs.splice(i, 1); } }); } };
  }
  /** point of the horizontal plane y = h (stage coordinates) under the pointer */
  pointerOnPlane(y = 0, normal = [0, 1, 0]) { const inp = this.app.input, r = inp.setRay().ray, o = this.stage.worldToLocal(r.origin.clone()), d = r.direction.clone().transformDirection(new THREE.Matrix4().copy(this.stage.matrixWorld).invert()), n = new THREE.Vector3(...normal), k = (y - o.dot(n)) / d.dot(n); return k > 0 ? o.addScaledVector(d, k) : null; }
  get pointer() { return this.app.input.ptr; }
  /** DOM label glued to a 3D object or a stage position. cls: '' | 'big' | 'num' | 'good' | 'bad' | 'btc' | 'sys' | 'nevm' | 'zk' | 'pay' | 'ghost'. Also side, prio and line, see ui_tags.js: labels never overlap, and the three that matter most are shown */
  tag(target, text, { cls = '', dy = 0, dx = 0, ...o } = {}) { const T = this.ui.tag(target.isObject3D ? target : null, target.isObject3D ? null : V(target), this.stage, text, cls, dx, dy, o); this.offs.push(() => T.remove()); return T; }
  world(obj) { return obj.isObject3D ? obj.getWorldPosition(new THREE.Vector3()) : this.stage.localToWorld(V(obj)); }
  burst(at, color, n, o) { const p = this.world(at); this.fx.burst(p, color, n, o); if ((n ?? 40) >= 24) this._spark(p, color, Math.min(5, 1.2 + (n ?? 40) * 0.035)); }
  /** the flash at the start of a burst: closes on itself for an instant, then opens */
  _spark(p, color, size) { if (this.dead || this.app.reduced) return; const g = glow(color, 1, 0); g.position.copy(p); this.app.scene.add(g); let t = 0; const kill = () => { this.app.scene.remove(g); g.material.dispose(); }, off = this.on(dt => { t += dt; const k = t / 0.36; if (k >= 1) { off(); kill(); const i = this.offs.indexOf(kill); if (i >= 0) this.offs.splice(i, 1); return; } g.scale.setScalar(size * (k < 0.18 ? 1 - k * 2.6 : 0.53 + (k - 0.18) * 2.1)); g.material.opacity = k < 0.18 ? 0.9 : 0.9 * (1 - (k - 0.18) / 0.82) ** 2; }); this.offs.push(kill); }
  ring(at, color, o) { this.fx.ring(this.world(at), color, o); }
  beam(a, b, color, o) { return this.fx.beam(this.world(a), this.world(b), color, o); }
  add(...o) { this.root.add(...o); for (const x of o) this.made.add(x); return o[0]; }
  glow(color, size, pos, op) { const g = glow(color, size, op); if (pos) g.position.set(...pos); this.root.add(g); return g; }
  light(color, intensity, pos, dist = 30) { const l = new THREE.PointLight(color, intensity, dist, 1.7); l.position.set(...pos); this.root.add(track(l)); return l; }
}
const b2 = new THREE.Box3(), tmpF = new THREE.Vector3();
export { clamp };
