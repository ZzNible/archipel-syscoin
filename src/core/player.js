import { THREE } from './kit.js';
import { heightAt, ISLES, ORDER } from '../world.js';
import { clamp, damp, lerp, smooth } from './noise.js';
import { skiff, skiffing, companion, TRAILS, Wake } from '../flight_skiff.js';
import { Ribbon, Spray } from './fx.js';

const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), UP = V3(0, 1, 0);
/** how the boat flies: metres and seconds */
export const FLY = { cruise: 25, boost: 50, slow: 11, max: 62, turn: 1.32, climb: 0.66, gauge: 3.6, scale: 1.15 };

/** The skiff and its pilot: flight model, tricks, soft landings, trails and the chase camera. */
export class Player {
  /** the same as `new Player(scene, fx)`, for a work: it can be left on the way (see works.js) */
  static *make(scene, fx) { const g = yield* skiffing(); yield; return new Player(scene, fx, g); }
  constructor(scene, fx, g = skiff()) {
    this.fx = fx; this.scene = scene; this.g = g; this.g.scale.setScalar(FLY.scale); this.g.rotation.order = 'YXZ'; scene.add(this.g);
    this.pos = this.g.position; this.pos.set(108, 14, 176); this.yaw = 2.72; this.pitch = 0; this.roll = 0; this.speed = 0; this.auto = null; this.acc = 0; this.fwd = V3(0, 0, 1);
    this.easy = true; this.gauge = 1; this.boosting = 0; this.bank = 0; this.climbing = 0; this.lift = 0; this.skim = 0; this.bumpK = 0; this.air = null; this.solids = null; this.sea = null; this.on = {}; this.calm = false; this.trick = null; this.cool = 0; this.drift = V3(); this.F = {};
    this.camPos = V3(); this.camLook = V3(); this.first = true; this.cam = { yaw: 0, pit: 0, dist: 11, lift: 0, off: 0, piv: V3(), kick: 0, side: 0 }; this.trail = TRAILS.lueurs; this.rib = [[0.035, 26], [0.035, 26], [0.05, 34]].map(([width, n]) => new Ribbon(scene, '#eaf6fb', { width, n, k: 1 })); this.spray = new Spray(scene); this.wake = new Wake(scene); this._a = V3(); this._b = V3(); this._n = V3(); this._v = V3();
  }
  emit(k, ...a) { this.on[k]?.(...a); }
  place(p, yaw) { this.pos.copy(p); this.home = null; this.yaw = yaw; this.pitch = this.roll = this.speed = this.bank = this.climbing = 0; this.first = true; this.auto = null; this.trick = null; this.drift.set(0, 0, 0); this.rib.forEach(r => r.clear()); this.spray.clear(); this.wake.clear(); this.g.rotation.set(0, yaw, 0); this.heading(); }
  heading(pitch = this.pitch) { this.fwd.set(Math.sin(this.yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(this.yaw) * Math.cos(pitch)); return this.fwd; }
  /** looks chosen at the boatyard */
  dress(o = {}) { this.g.dress(o); if (o.trail) this.trail = TRAILS[o.trail] || TRAILS.lueurs; if ('pal' in o && o.pal !== this._pal) { this._pal = o.pal; this.pal?.removeFromParent(); this.pal = companion(o.pal); if (this.pal) { this.scene.add(this.pal); this.pal.position.copy(this.pos).add(V3(3, 2, 0)); } } }
  /** waits in the air and turns gently towards a point while someone talks, however long the player reads */
  hover(dt, t, to) {
    if (!this.home) { this.home = this.pos.clone(); this.t0 = t; } const h = this.home, u = t - this.t0, want = to ? Math.atan2(to.x - h.x, to.z - h.z) : this.yaw, e = wrap(want - this.yaw), v = clamp(e * 0.8, -0.42, 0.42);
    this.yaw += v * dt; this.pitch = damp(this.pitch, 0, 3, dt); this.bank = damp(this.bank, -v * 0.8, 2.5, dt); this.roll = this.bank * 0.7 + Math.sin(u * 0.7) * 0.05 * Math.min(1, u); this.speed = damp(this.speed, 0, 1.6, dt); this.boosting = damp(this.boosting, 0, 3, dt); this.climbing = damp(this.climbing, 0, 3, dt); this.heading(0); h.addScaledVector(this.fwd, this.speed * dt); h.y = Math.max(h.y, heightAt(h.x, h.z) + 5); const s = Math.min(1, u * 0.4);
    this.pos.set(h.x + Math.sin(u * 0.23) * 1.6 * s, h.y + Math.sin(u * 0.8) * 0.45 * s, h.z + Math.sin(u * 0.19) * 1.6 * s); this.g.rotation.set(-this.pitch * 0.9, this.yaw, this.roll); this.trick = null; this.skim = 0; this.show(dt, t, { brake: 0.4 }); this.trails(dt, 0);
  }
  /** a joyful barrel roll (also what a wind ring gives) */
  spin(dir = 1) { if (!this.trick) this.trick = { k: 'roll', t: 0, dir, dur: 0.8, free: true }; this.emit('ring'); }
  /** a figure asked by the player: 'roll' to one side, or 'loop' */
  figure(k, dir = 1) { if (this.trick || this.cool > 0) return false; this.trick = { k, t: 0, dir, dur: k === 'loop' ? 1.45 : 0.72 }; this.cool = 0.25; this.speed = Math.max(this.speed, k === 'loop' ? 32 : 28); this.emit('trick', k); return true; }
  /** the islands that are done, in the order of the story: they say what our payment travels in (the forge puts it in a block, the lighthouses lock that block) and where it is still dark. still: without the little ceremony */
  setFlags(done, still) { const has = k => !!done[ORDER.indexOf(k)]; this.g.hold(has('phares') ? 2 : has('forge') ? 1 : 0, still); this.dark = ORDER.filter((k, i) => !done[i]).map(k => ISLES[k].p); }
  /** fly there without the player having to steer. o.speed: calmly, in metres a second */
  autopilot(target, onArrive, o = {}) { this.auto = target ? { target, onArrive, ...o } : null; }
  refill(k) { this.gauge = clamp(this.gauge + k); }
  /** what the autopilot does with the helm */
  pilotAuto(dt) {
    const A = this.auto, T = A.target, dx = T.x - this.pos.x, dz = T.z - this.pos.z, d = Math.hypot(dx, dz); if (d < (A.near || 15)) { const f = A.onArrive; this.auto = null; f?.(); return null; }
    // steer around the central mountain
    let tx = T.x, tz = T.z; const cx = this.pos.x, cz = this.pos.z, ux = dx / d, uz = dz / d, tca = -(cx * ux + cz * uz);
    if (tca > 0 && tca < d) { const px = cx + ux * tca, pz = cz + uz * tca, m = Math.hypot(px, pz), safe = 86; if (m < safe && Math.hypot(T.x, T.z) > 60) { const nx = m > 1 ? px / m : -uz, nz = m > 1 ? pz / m : ux; tx = px + nx * (safe - m + 12); tz = pz + nz * (safe - m + 12); } }
    const to = Math.atan2(tx - cx, tz - cz), way = this.clear(to, Math.min(d - 5, Math.max(26, this.speed * 1.5))), e = wrap(way - this.yaw), alt = Math.max(T.y + (A.alt ?? 6), A.floor ?? 15) - this.pos.y, off = Math.abs(e), short = off > 1.2 || off > 0.5 && d < 62 || off > 0.2 && !this.free(this.yaw, this.speed); // the goal is behind, or close but not in front, or a rock is: it slows down to turn short, instead of circling for ever or bumping
    return { x: clamp(-e * 2.2, -1, 1), y: clamp(alt * 0.09 - this.pitch * 1.2, -1, 1), boost: !A.speed && d > 60 && way === to && off < 0.6, brake: short, auto: true };
  }
  /** is there air, straight ahead in this direction, for so many metres? */
  free(yaw, reach) { const S = this.solids, p = this.pos, sx = Math.sin(yaw), sz = Math.cos(yaw), up = clamp(this.pitch, -0.3, 0.4); if (S) for (let s = 4; s <= reach; s += 2.4) for (let w = -3.2, y = p.y + up * s; w < 4; w += 1.6) { const x = p.x + sx * s - sz * w, z = p.z + sz * s + sx * w; if (S.has(x, y - 2.2, z) || S.has(x, y - 0.6, z) || S.has(x, y + 1.6, z)) return false; } return true; }
  /** arches, monuments and houses are seen from afar: the free way that is closest to the one wanted, on the same side as long as it takes */
  clear(yaw, reach) { if (this.free(yaw, reach)) return yaw; const g = this.side || 1; for (let i = 1; i < 9; i++) for (const k of [g, -g]) if (this.free(yaw + k * i * 0.17, reach)) { this.side = k; return yaw + k * i * 0.17; } return yaw; }
  update(dt, t, input) {
    this.home = null; let { x = 0, y = 0, boost = false, brake = false } = input;
    if (this.auto) { if (Math.abs(x) > 0.25 || Math.abs(y) > 0.25) this.auto = null; else { const a = this.pilotAuto(dt); if (!a) return; ({ x, y, boost, brake } = a); } }
    const auto = !!this.auto, easy = this.easy || auto, p = this.pos, F = this.F; this.cool = Math.max(0, this.cool - dt); if (input.trick && !auto) this.figure(input.trick.k, input.trick.dir);
    const T = this.trick, loop = T?.k === 'loop';
    // the ground is seen from afar: with easy flight the boat rises and turns away by itself
    let up = 0, away = 0; const ground = Math.max(heightAt(p.x, p.z), -10); if (easy && !loop) { const reach = Math.max(18, this.speed * 1.35), sx = Math.sin(this.yaw), sz = Math.cos(this.yaw); for (let i = 1; i <= 4; i++) { const d = reach * i / 4, h = heightAt(p.x + sx * d, p.z + sz * d); if (h > -1) up = Math.max(up, Math.atan2(h + 3.4 - p.y, d)); } if (up > 0.45) { const d = reach * 0.8, l = heightAt(p.x + Math.sin(this.yaw + 0.6) * d, p.z + Math.cos(this.yaw + 0.6) * d), r = heightAt(p.x + Math.sin(this.yaw - 0.6) * d, p.z + Math.cos(this.yaw - 0.6) * d); away = clamp((up - 0.45) * 1.6) * (l < r ? -1 : 1); } }
    // helm: the boat leans first, then turns
    const guide = input.guide || 0; this.bank = damp(this.bank, clamp(x + away * 0.8 + guide, -1, 1), Math.abs(x) > Math.abs(this.bank) ? 6.2 : 4.4, dt); const slow = clamp((this.speed - 24) / 34); this.yaw -= this.bank * FLY.turn * (1 - slow * 0.26) * (brake ? 1.35 : 1) * dt;
    let want = y > 0 ? y * FLY.climb : y * 0.74; if (easy) want = up > 0 ? Math.max(want, Math.min(1.0, up * 1.25)) : want; want += input.lift || 0; const settle = y === 0 && !up ? 2.1 : 3.3; this.pitch = damp(this.pitch, want, settle, dt); this.climbing = damp(this.climbing, clamp(this.pitch / 0.66, -1, 1), 7, dt);
    // engine: diving gives speed, climbing costs some, the gauge feeds the boost
    const can = auto || this.gauge > 0.02, push = boost && can; if (push && !this.was) { this.speed += this.gauge > 0.12 || auto ? 6 : 2; this.cam.kick = 1; this.emit('boost'); } if (boost && !can && !this.dry) { this.dry = true; this.emit('empty'); } if (!boost) this.dry = false; this.was = push; if (push && !auto) this.gauge = Math.max(0, this.gauge - dt / FLY.gauge); else this.gauge = clamp(this.gauge + dt * 0.045);
    this.boosting = damp(this.boosting, push ? 1 : 0, push ? 7 : 2.6, dt); const goal = auto && brake ? FLY.slow : this.auto?.speed ? this.auto.speed : push ? (auto ? 44 : FLY.boost) : brake ? FLY.slow : boost ? 31 : this.calm ? 15 : FLY.cruise, g = -Math.sin(this.pitch) * (this.pitch > 0 ? 9 : 21), k = this.speed > goal ? (brake ? 1.9 : 0.36) : push ? 1.7 : 0.95; this.speed = clamp(this.speed + (g + (goal - this.speed) * k) * dt, 8, FLY.max);
    // wind: thermals lift, streams carry
    const W = this.air?.(p, dt); if (W) { this.drift.lerp(W.v, 1 - Math.exp(-3 * dt)); if (W.gauge) this.refill(W.gauge * dt); if (W.speed) this.speed = Math.max(this.speed, damp(this.speed, W.speed, 1.5, dt)); if (W.turn) this.yaw += W.turn * dt; if (W.hold && y > -0.3 && y < 0.3) this.pitch = damp(this.pitch, W.pitch, 3 * W.hold, dt); } else this.drift.multiplyScalar(Math.exp(-2.5 * dt));
    // figures
    let roll = this.bank * (this.easy ? 0.78 : 0.95), nose = this.pitch, spin = 0; if (T) { T.t += dt / T.dur; const q = Math.min(1, T.t), e = q * q * (3 - 2 * q); if (T.k === 'roll') { spin = e * Math.PI * 2 * T.dir; const s = 6 * q * (1 - q) * (T.free ? 0 : 8.5) / T.dur; p.x += -Math.cos(this.yaw) * T.dir * s * dt; p.z += Math.sin(this.yaw) * T.dir * s * dt; } else { nose = this.pitch * (1 - q) + q * Math.PI * 2; roll *= 1 - Math.sin(Math.PI * q); } if (q >= 1) { this.trick = null; if (!T.free) { this.refill(T.k === 'loop' ? 0.3 : 0.2); this.speed = Math.min(FLY.max, this.speed + (T.k === 'loop' ? 8 : 4)); } if (loop) { nose = 0; this.pitch = 0.02; } this.emit('landed', T.k); } }
    this.roll = roll; this.heading(nose); p.addScaledVector(this.fwd, this.speed * dt).addScaledVector(this.drift, dt);
    this.touch(dt, t, y, easy, loop);
    if (p.y > 88) p.y = damp(p.y, 88, 3, dt); const r = Math.hypot(p.x, p.z), edge = this.edge || 300; if (r > edge) this.yaw += wrap(Math.atan2(-p.x, -p.z) - this.yaw) * dt * 1.8; void ground;
    F.spin = spin; this.g.rotation.set(-nose * 0.94 - this.bumpK * 0.1, this.yaw, roll + spin); this.show(dt, t, { brake: brake ? 1 : 0 }); this.trails(dt, this.speed);
  }
  /** water, slopes and walls: always a soft slide, never a stop */
  touch(dt, t, y, easy, loop) {
    const p = this.pos, h = heightAt(p.x, p.z), wet = h < -0.8, swell = wet ? this.sea?.heightAt?.(p.x, p.z) || 0 : 0, floor = wet ? swell + 0.78 : h + 2.1; let hard = 0; this.bumpK = damp(this.bumpK, 0, 6, dt); this.over = wet ? 'sea' : 'land';
    if (wet) { // a cushion of air: skimming is easy to hold and throws spray
      const a = p.y - floor; if (a < 1.6 && !loop) { this.pitch = Math.max(this.pitch, lerp(0.02, -0.35, clamp(a / 1.6))); if (a < 0) { if (this.vy < -7) { hard = -this.vy; this.pitch = 0.16; } p.y = damp(p.y, floor, 12, dt); if (p.y < floor - 0.3) p.y = floor - 0.3; } } this.skim = damp(this.skim, clamp(1 - a / 2.3) * clamp((this.speed - 12) / 10), 8, dt);
    } else { this.skim = damp(this.skim, 0, 6, dt); if (p.y < floor) { const e = 1.2, n = this._n.set(heightAt(p.x - e, p.z) - heightAt(p.x + e, p.z), 2 * e, heightAt(p.x, p.z - e) - heightAt(p.x, p.z + e)).normalize(); this.bounce(n, floor - p.y, dt); } }
    if (this.solids) { this.solids.build(1.5); const d = this.solids.push(p, 1.7, this._n); if (d > 0) this.bounce(this._n, Math.min(d, 1.2), dt); }
    this.vy = (p.y - (this.y1 ?? p.y)) / Math.max(dt, 1e-3); this.y1 = p.y; if (hard) { this.splash(1); this.emit('splash', hard); }
    // never stuck: if nothing moves for a second, rise and turn to the open sea
    this.st = (this.st || 0) + dt; this.sp0 ||= p.clone(); if (this.st > 1.1) { if (p.distanceTo(this.sp0) < 2.2 && this.speed > 8) { p.y += 5; this.yaw = Math.atan2(p.x, p.z) + (Math.hypot(p.x, p.z) > 240 ? Math.PI : 0); this.pitch = 0.4; this.drift.set(0, 6, 0); } this.sp0.copy(p); this.st = 0; }
  }
  bounce(n, depth, dt) {
    const p = this.pos, v = this._v.copy(this.fwd).multiplyScalar(this.speed), into = v.dot(n); p.addScaledVector(n, Math.min(depth, 0.9)); if (into < 0) { v.addScaledVector(n, -into * (into < -9 ? 1.5 : 1.08)); const s = v.length(), k = into < -9 ? 0.86 : 0.99; if (s > 1) { this.yaw = Math.abs(v.x) + Math.abs(v.z) > 2 ? Math.atan2(v.x, v.z) : this.yaw; this.pitch = clamp(Math.asin(clamp(v.y / s, -1, 1)), -0.3, 0.8); } this.speed = Math.max(12, Math.min(this.speed, s) * k); this.trick = null; this.heading();
      if (into < -9 && !(this.hitT > 0)) { this.hitT = 0.5; this.bumpK = 1; this.g.pilot.emote('surprise', 0.9); this.fx.burst(p, '#ffe9c4', 16, { speed: 6, life: 0.7, kind: 4, add: 0, k: 1, size: 0.7 }); this.emit('bump', -into); } }
    this.hitT = (this.hitT || 0) - dt;
  }
  splash(k) { const q = this._a; for (let i = 0; i < 60 * k; i++) { const a = Math.random() * 6.28, d = i % 4; q.set(this.pos.x + Math.cos(a) * 1.1, 0.3, this.pos.z + Math.sin(a) * 1.6); this.fx.emit(q, '#eef8ff', { v: [Math.cos(a) * 5 + this.fwd.x * 8, 4 + Math.random() * 6, Math.sin(a) * 5 + this.fwd.z * 8], life: 0.9, size: d ? 0.06 + Math.random() * 0.12 : 0.9, grav: -13, k: d ? 1.1 : 0.6, add: 0, kind: d ? 0 : 4, grow: d ? 0 : 1.6 }); } this.fx.ring(q.set(this.pos.x, 0.15, this.pos.z), '#e6f4ff', { size: 4.5, dur: 0.8 }); this.spray.Q[1].y = Math.max(this.spray.Q[1].y, 1.3 * k); }
  /** gives the model everything it needs to look alive */
  show(dt, t, o = {}) { const F = this.F; F.turn = this.bank; F.climb = this.climbing; F.boost = this.boosting; F.brake = o.brake || 0; F.dock = o.dock || 0; F.bump = this.bumpK; this.g.animate(t, clamp(this.speed / 44), F); if (this.pal) this.friend(dt, t); }
  friend(dt, t) { const g = this.pal, s = Math.sin(t * 0.21) > 0 ? 1 : -1, w = this._a.set(this.pos.x - Math.cos(this.yaw) * 3.7 * s - Math.sin(this.yaw) * 0.6, this.pos.y + 1.5 + Math.sin(t * 1.3) * 0.5, this.pos.z + Math.sin(this.yaw) * 3.7 * s - Math.cos(this.yaw) * 0.6), d = w.distanceTo(g.position); if (d > 60) g.position.copy(w); const o = this._b.copy(g.position); g.position.lerp(w, 1 - Math.exp(-(2.6 + d * 0.35) * dt)); o.subVectors(g.position, o); const sp = o.length() / Math.max(dt, 1e-3); if (sp > 1.5) { const y = Math.atan2(o.x, o.z), e = wrap(y - g.rotation.y); g.rotation.y += e * (1 - Math.exp(-6 * dt)); g.rotation.z = damp(g.rotation.z, clamp(-e * 1.4, -0.8, 0.8), 5, dt); g.rotation.x = damp(g.rotation.x, clamp(-Math.asin(clamp(o.y / Math.max(o.length(), 1e-4), -1, 1)), -0.7, 0.7), 5, dt); } g.anim(t, clamp(sp / 40)); g.visible = this.g.visible; }
  /** the wake: lace on the water when the blades cut it, a breath of mist from the stern in the air, two finer ones from the wings when it leans or hurries, and a little of what was chosen at the boatyard */
  trails(dt, speed) {
    const p = this.pos, K = this.trail, fx = this.fx, f = this.fwd, bo = this.boosting, tail = this._b.set(0, 0.02, -2.3).applyEuler(this.g.rotation).multiplyScalar(FLY.scale).add(p); this.acc += dt * (speed / 25) * (9 + bo * 16) * (K.n ?? 1) * fx.density; while (this.acc > 1) { this.acc--; const q = this._a.copy(tail); q.x += (Math.random() - 0.5) * 0.5; q.y += (Math.random() - 0.5) * 0.3; q.z += (Math.random() - 0.5) * 0.5; const c = K.c[Math.random() * K.c.length | 0]; fx.emit(q, c, { v: [f.x * speed * 0.12 + (Math.random() - 0.5) * 0.7, 0.1 + (Math.random() - 0.5) * 0.6, f.z * speed * 0.12 + (Math.random() - 0.5) * 0.7], life: 1 + Math.random() * 0.9, size: (K.size || 0.26) * (0.6 + Math.random() * 0.8), k: K.k ?? 1.4, kind: K.kind, add: K.add ?? 1, grav: K.grav || 0, spin: (K.spin || 0) * (Math.random() - 0.5) * 2, rot: Math.random() * 6 }); }
    const eye = this.eye || p, a = clamp(Math.max(bo * 0.8, (Math.abs(this.bank) - 0.45) * 1.1 * clamp(speed / 26), this.trick ? 0.9 : 0, (speed - 36) / 22)); this.g.tips.forEach((w, i) => { w.p.updateWorldMatrix(true, false); const q = this._a.set(w.s * w.tip[0], w.tip[1], w.tip[2]); w.p.localToWorld(q); this.rib[i].push(q, a * 0.7, eye, dt); }); this.rib[2].push(tail, clamp((speed - 5) / 16) * 0.36 * bo, eye, dt);
    const wet = this.skim > 0.05 && speed > 10, cut = wet ? this.skim * clamp(speed / 34, 0.35, 1.35) : 0; this.spray.push(p.x + f.x * 1.3, p.z + f.z * 1.3, this.yaw, cut, 0, dt); this.wake.push(p.x + f.x * 0.2, p.z + f.z * 0.2, this.yaw, clamp(cut * 1.6), wet ? this.sea?.heightAt?.(p.x, p.z) || 0 : 0, dt);
    if (wet) { const s = this.skim; this.sea?.wake?.(p.x, p.z, this.yaw, s * clamp(speed / 40)); this.spr = Math.min(8, (this.spr || 0) + dt * 130 * s * fx.density); const cx = Math.cos(this.yaw), sx = Math.sin(this.yaw); while (this.spr > 1) { this.spr--; const e = Math.random() < 0.5 ? 1 : -1, z = Math.random() * 3.2 - 1.6, u = 0.5 + Math.random() * 0.9, q = this._a.set(p.x + cx * e * 1.45 + f.x * z * 0.4, 0.2, p.z - sx * e * 1.45 + f.z * z * 0.4); fx.emit(q, '#f4faff', { v: [cx * e * 3.4 * u + f.x * speed * 0.3, (1.6 + 3.6 * Math.random()) * s, -sx * e * 3.4 * u + f.z * speed * 0.3], life: 0.45 + Math.random() * 0.4, size: 0.05 + Math.random() * 0.1, grav: -15, k: 1.1, add: 0, kind: 0, drag: 0.4 }); } }
    else if (this.over === 'land' && p.y - heightAt(p.x, p.z) < 4 && speed > 15 && Math.random() < dt * 26 * fx.density) { const q = this._a.set(p.x + (Math.random() - 0.5) * 3, p.y - 1.5, p.z + (Math.random() - 0.5) * 3); fx.emit(q, ['#b9cf6c', '#e9b45c', '#ffc4d6'][Math.random() * 3 | 0], { v: [(Math.random() - 0.5) * 3, 2 + Math.random() * 2, (Math.random() - 0.5) * 3], life: 1.4, size: 0.34, grav: -3, k: 1, add: 0, kind: 5, spin: 4, rot: Math.random() * 6 }); }
  }
  /** chase camera: behind and above, looks into the turn, never below the ground or inside a wall */
  camera(cam, dt, portrait) {
    const c = this.cam, p = this.pos, sp = clamp((this.speed - 20) / 34), calm = this.calm || this.reduced, base = portrait ? 13.4 : 11.6, h = (portrait ? 5.9 : 5.1) - this.skim * 1.3; if (this.first) { this.first = false; c.yaw = this.yaw; c.pit = this.pitch * 0.5; c.dist = base; c.lift = 0; c.piv.copy(p); c.side = 0; c.kick = 0; }
    c.yaw += wrap(this.yaw - c.yaw) * (1 - Math.exp(-4.6 * dt)); c.pit = damp(c.pit, this.trick?.k === 'loop' ? 0.1 : this.pitch * 0.52, 3.4, dt); c.kick = damp(c.kick, 0, 2.2, dt); c.dist = damp(c.dist, base + sp * 1.8 + this.boosting * 1.5, 3.2, dt); c.side = damp(c.side, this.bank, 3.4, dt);
    const q = c.piv, over = this.trick?.k === 'loop' ? 3 : 14; q.x = damp(q.x, p.x, 26, dt); q.z = damp(q.z, p.z, 26, dt); q.y = damp(q.y, p.y, over, dt); if (q.distanceTo(p) > 14) q.copy(p);
    const cp = Math.cos(c.pit), dx = Math.sin(c.yaw) * cp, dy = Math.sin(c.pit), dz = Math.cos(c.yaw) * cp, want = this.camPos.set(q.x - dx * c.dist, q.y - dy * c.dist + h, q.z - dz * c.dist), L = this._a; let lift = 0, near = 1;
    for (const s of [0.3, 0.5, 0.7, 0.85, 1]) { L.lerpVectors(q, want, s); const g = Math.max(heightAt(L.x, L.z), (this.sea?.heightAt?.(L.x, L.z) || 0)) + 1.5; if (L.y < g) lift = Math.max(lift, (g - L.y) / s); if (near === 1 && s > 0.3 && this.solids?.has(L.x, L.y + 0.4, L.z)) near = Math.max(0.42, s - 0.2); }
    c.lift = damp(c.lift, lift, lift > c.lift ? 9 : 2, dt); c.off = damp(c.off, 1 - near, near < 1 - c.off ? 10 : 1.6, dt); want.y += c.lift; want.lerp(this._b.copy(q).setY(q.y + 2), c.off);
    // an island still in the dark is just ahead: the boat steps aside, its mast must not hide the place to go to
    let ask = 0, at = 0; if (globalThis.__game?.mode === 'fly' && !this.trick) for (const o of this.dark || []) { const ox = o[0] - p.x, oz = o[1] - p.z, sn = Math.sin(this.yaw), cs = Math.cos(this.yaw), f = ox * sn + oz * cs, l = oz * sn - ox * cs, k = smooth(128, 96, f) * smooth(26, 44, f) * smooth(40, 14, Math.abs(l)); if (k > ask) { ask = k; at = l; } }
    if (Math.abs(c.aside || 0) < 0.05) c.dir = at > 0 ? 1 : -1; c.aside = damp(c.aside || 0, ask * (c.dir || 1), 1.5, dt); { const m = c.aside * (portrait ? 1.25 : 2.3); want.x -= Math.cos(this.yaw) * m; want.z += Math.sin(this.yaw) * m; want.y += Math.abs(c.aside) * 0.9; }
    const rx = -Math.cos(this.yaw), rz = Math.sin(this.yaw), ah = 13 + sp * 5, look = this.camLook.set(q.x + Math.sin(this.yaw) * ah + rx * c.side * (calm ? 1.4 : 3.4), q.y + Math.sin(c.pit) * ah * 1.15 + (portrait ? -1.2 : 0.1) - this.skim * 0.6 - c.lift * 0.25, q.z + Math.cos(this.yaw) * ah + rz * c.side * (calm ? 1.4 : 3.4));
    look.x -= Math.cos(this.yaw) * c.aside * (portrait ? 1.25 : 2.3); look.z += Math.sin(this.yaw) * c.aside * (portrait ? 1.25 : 2.3);
    cam.position.copy(want); cam.up.copy(UP); cam.lookAt(look); cam.rotateZ(-this.roll * (calm ? 0.08 : 0.27)); if (this.shake > 0.002 && !this.reduced) { cam.position.x += (Math.random() - 0.5) * this.shake; cam.position.y += (Math.random() - 0.5) * this.shake; this.shake *= Math.exp(-6 * dt); } this.eye = cam.position;
    const f = (portrait ? 66 : 55) + sp * (calm ? 3 : 7) + this.boosting * (calm ? 1 : 5) + c.kick * (calm ? 0 : 4); cam.fov = damp(cam.fov, f, 5, dt); cam.updateProjectionMatrix();
  }
}
export { lerp, smooth };
