// What the forge adds to the lesson kit: a payment that can be falsified, a chain that can let go, the copies that other computers keep, the machines of the miners with their
// numbers on drums, and an anvil at the edge of the plaza.
import { toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js';
import { THREE, G, xf } from '../core/kit.js';
import { patch } from '../core/env.js';
import { clamp, damp } from '../core/noise.js';
import { Block, Links, Lanterns } from '../core/stage.js';
import { once, C, rnd } from '../core/stage_base.js';
import { forged, piece, plainly, together, tool, turn } from '../core/stage_craft.js';
import { sweep } from '../core/sculpt.js';

export const seg = (t, a, b) => clamp((t - a) / (b - a)), io = k => k * k * (3 - 2 * k), out = k => 1 - (1 - k) ** 3, bump = k => Math.sin(clamp(k) * Math.PI);
const V = (x, y, z) => new THREE.Vector3(x, y, z), FONT = '"Google Sans Flex Rounded", sans-serif', RED = '#ff2f45';

// ---------- time ----------
/**
 * A part of a scene, told by its time in seconds. It goes on by itself while the words are read. cues: [[second, what happens then], ...].
 * hurry(): the player is ahead, the rest goes five times faster ; its value is kept when all of it is told
 */
export function tale(ctx, dur, f, cues = []) {
  let t = 0, v = 1; const L = [...cues].sort((a, b) => a[0] - b[0]), end = ctx._p(ok => { f(0); const off = ctx.on(dt => { t = Math.min(dur, t + dt * v); f(t); while (L.length && L[0][0] <= t + 1e-4) L.shift()[1](); if (t >= dur) { off(); ok(); } }); });
  end.catch(() => {}); return { end, hurry(k = 5) { v = k; return end; } };
}
/** something that comes back again and again while the words are read: f(seconds since it began, how many times before), every `every` seconds. Returns what stops it: the turn that has begun goes to its end quickly */
export function again(ctx, every, dur, f, { delay = 0 } = {}) {
  let t = -delay, n = 0, last = false, live = true; const off = ctx.on(dt => { if (!live) return; const was = t; t += dt * (last ? 5 : 1); if (t < 0) return; if (last && (was < 0 || was >= dur)) { live = false; off(); return; } if (t >= every) { t -= every; n++; } f(Math.min(t, dur), n); });
  return () => { last = true; };
}

// ---------- a payment that somebody has changed ----------
/** The glass of a block, with one payment that can turn red: b.fake(i, k). To be told before the block is drawn for the first time */
export function dye(b) {
  const fake = { value: new THREE.Vector2(-1, 0) }, add = { uFake: fake }, m = b.m; if (b.fake) return b; Object.assign(b.u, add); Object.assign(m.uniforms, add);
  const paint = s => s.replace('uniform float uGold, uMint', 'uniform vec2 uFake; uniform float uGold, uMint').replace('float hide = ', 'if (abs(id - uFake.x) < 0.5) pc = mix(pc, pc*vec3(1.06, 0.115, 0.150) + vec3(0.10, 0.0, 0.004), uFake.y); float hide = '), first = m.userData.follow;
  m.fragmentShader = paint(m.fragmentShader); if (!/uFake\.y/.test(m.fragmentShader)) console.warn('forge: the glass has changed');
  m.userData.follow = () => { m.fragmentShader = ''; first(); m.fragmentShader = paint(m.fragmentShader); }; /* another level of quality writes the glass again */ b.fake = (i, k = 1) => { fake.value.set(i, k); return b; }; return b;
}

// ---------- a chain that can let go ----------
const _m = new THREE.Matrix4(), _r = new THREE.Matrix4(), _p = V(0, 0, 0), _q = V(0, 0, 0), G9 = 9.8;
/** The links between two blocks of a row, the older one on the left. hurt 0..1: they turn red ; cut: seconds since the middle one gave way (0 = whole) ; mend 0..1: it comes back. ground: height of the ground in the space of the row */
export class Tie extends Links {
  constructor(a, b, { size, ground = -2.38, color } = {}) { super({ size, cut: () => [a, b], color }); this.a = a; this.b = b; this.hurt = 0; this.cut_ = 0; this.mend = 0; this.ground = ground; this.set([a.position, b.position]); }
  lay() {
    this.set([this.a.position, this.b.position]); super.lay(); const n = this.count, A = this.lk.array, h = this.hurt; if (h > 0) { const c = C(RED), e = 0.85 * h; for (let i = 0; i < n; i++) { A[i * 4] += c.r * e; A[i * 4 + 1] += c.g * e; A[i * 4 + 2] += c.b * e; } this.lk.needsUpdate = true; }
    const t = this.cut_, s = 1 - io(this.mend); if (t <= 0 || s <= 0 || n < 2) return; const mid = n >> 1, S = this.size, pa = V(this.a.position.x + S * 0.553, this.a.position.y, 0), pb = V(this.b.position.x - S * 0.553, this.b.position.y, 0), swing = 1 - Math.exp(-2.6 * t) * Math.cos(8.5 * t);
    for (let i = 0; i < n; i++) {
      this.getMatrixAt(i, _m); if (i !== mid) { const left = i < mid, p = left ? pa : pb, a = (left ? -1 : 1) * Math.PI / 2 * 0.96 * swing * s; _r.makeTranslation(p.x, p.y, 0).multiply(new THREE.Matrix4().makeRotationZ(a)).multiply(new THREE.Matrix4().makeTranslation(-p.x, -p.y, 0)); _m.premultiply(_r); }
      else { _p.setFromMatrixPosition(_m); const H = _p.y - this.ground - 0.03, t1 = Math.sqrt(2 * H / G9), u = t - t1, v = G9 * t1 * 0.24, y = t < t1 ? -G9 * t * t / 2 : -H + Math.max(0, v * u - G9 * u * u / 2), k = Math.min(1, t / (t1 + 0.3)); _q.set(0.10 * k * s, y * s, 0.26 * k * s); _r.makeTranslation(_p.x + _q.x, _p.y + _q.y, _p.z + _q.z).multiply(new THREE.Matrix4().makeRotationX(k * s * Math.PI / 2)).multiply(new THREE.Matrix4().makeRotationZ(k * s * 3.9)).multiply(new THREE.Matrix4().makeTranslation(-_p.x, -_p.y, -_p.z)); _m.premultiply(_r); }
      this.setMatrixAt(i, _m); }
    this.instanceMatrix.needsUpdate = true;
  }
}

// ---------- the copies: four lanterns, each one a computer somewhere in the world, and the small row that it keeps ----------
/** places: the foot of each lantern, on the stage. stand(k): the lanterns come, one after the other ; copy(j, k, from, size): a copy of the row leaves the large one and goes into lantern j ; rise(j, k): it comes out again and stays above it */
export class Copies extends THREE.Group {
  constructor(places, { size = 0.60, side = 0.235, n = 3, clear = 0 } = {}) {
    super(); this.size = size; this.side = side; this.n = places.length; this.lamps = new Lanterns(places, { size }); this.add(this.lamps); this.at_ = V(0, 0, 0);
    this.rows = places.map((_, j) => { const g = new THREE.Group(), L = g.list = []; for (let i = 0; i < n; i++) { const b = dye(new Block({ kind: 'sys', size: side, pays: 3 + (i + 1) % 2, seed: 3 + i * 5.3, clear })); b.clear(clear); b.position.x = (i - (n - 1) / 2) * side * 1.46; L.push(b); g.add(b); } const l = g.line = new Links({ size: side, cut: () => L }); l.set([L[0].position, L.at(-1).position]); l.castShadow = false; g.add(l); g.visible = false; this.add(g); return g; });
  }
  stand(k) { this.lamps.spots.forEach((o, i) => { const q = clamp(k * (1 + 0.16 * (this.n - 1)) - i * 0.16), s = q < 1 ? out(q) * (1 + 0.10 * bump(q)) : 1; o.scale.setScalar(Math.max(0.001, this.size * s)); }); this.lamps.place(); this.lamps.visible = k > 0.002; return this; }
  /** the look of the copy j: how far it is gone in the light */
  fade(j, k) { const g = this.rows[j]; for (const b of g.list) b.fade(k); g.line.k(1 - k); return this; }
  copy(j, k, from, size) { const g = this.rows[j], e = io(k), to = this.lamps.at(j, this.at_), a = size / this.side, u = 1 - e; g.visible = k > 0 && k < 1; if (!g.visible) return this; g.position.set(0, 0, 0).addScaledVector(from, u * u).addScaledVector(V((from.x + to.x) / 2, from.y - 0.2, Math.max(from.z, to.z) + 0.9), 2 * u * e).addScaledVector(to, e * e); g.scale.setScalar(a * Math.pow(0.30 / a, e)); return this.fade(j, 0.35 + 0.25 * bump(k)); }
  rise(j, k, up = 0.95) { const g = this.rows[j], e = io(k); g.visible = k > 0.001; this.lamps.at(j, g.position); g.position.y += (up * this.size + 0.02) * e; g.scale.setScalar(0.15 + 0.85 * e); return this.fade(j, 0); }
}

// ---------- the anvil at the edge of the plaza ----------
/** the anvil on its length of oak, a pair of tongs laid across it, a bucket to quench the iron. It stands at the edge of the picture, never in front of the lesson */
export function anvil() {
  const lo = plainly(), n = lo ? 20 : 40, rub = (x, y) => clamp((y - 0.055) * 26) * 0.95, iron = (g, o) => piece(g, 'steel', { s: 0.02, ...o }), T = 0.86, L = [
    iron(forged([[-0.70, 0.004], [-0.68, 0.020, 0.025, 2, 0, 0.030], [-0.58, 0.042, 0.066, 2, 0, 0.020], [-0.44, 0.060, 0.106, 2.2, 0, 0.010], [-0.35, 0.076, 0.135, 2.6, 0, 0.002], [-0.34, 0.086, 0.150, 7, 0, 0], [0.40, 0.086, 0.150, 9, 0, 0], [0.47, 0.066, 0.140, 7, 0, 0.018], [0.48, 0.004, 0.02, 3, 0, 0.02]], { axis: 'x', n, steps: lo ? 1 : 3, dent: 0.004, seed: 3 }).translate(0, T + 0.30, 0), { rub: (x, y) => rub(x, y - T - 0.30) }),
    iron(forged([[0, 0.02, 0.02, 3], [0.002, 0.27, 0.19, 5], [0.05, 0.262, 0.185, 5], [0.095, 0.17, 0.12, 3.4], [0.16, 0.125, 0.088, 3], [0.215, 0.18, 0.118, 4], [0.23, 0.20, 0.13, 5]], { axis: 'y', n, steps: lo ? 1 : 2, dent: 0.004, seed: 8 }).translate(0.04, T, 0)),
    piece(turn([[0, 0], [0.355, 0], [0.350, 0.10], [0.322, 0.34], [0.318, 0.62], [0.322, T - 0.02], [0.300, T], [0, T]], { r: 0.014, n, bend: 2, wave: 0.05 }), 'wood', { rub: 0.1, s: 0.03 }), ...[0.17, 0.70].map(y => iron(turn([[0.318, y - 0.032], [0.352, y - 0.032], [0.352, y + 0.032], [0.318, y + 0.032]], { r: 0.006, n, closed: true, bend: 1 }), { rub: 0.12 }))];
  const rod = (P, r) => iron(sweep(P, r, { sides: lo ? 5 : 8, steps: lo ? 8 : 18 }), { rub: 0.35 }), y = T + 0.402; for (const s of [-1, 1]) L.push(rod([[-0.10, y, 0.10 * s - 0.02], [0.06, y + 0.012, 0.022 * s], [0.14, y + 0.012 + 0.010 * s, 0], [0.24, y + 0.012, -0.028 * s], [0.52, y - 0.010, -0.040 * s], [0.70, y - 0.10, -0.045 * s]], k => 0.013 - 0.003 * k)); // the tongs, their jaws open on the face of the anvil
  const B = xf(-0.62, 0, 0.44), staves = turn([[0.01, 0.02], [0.150, 0.02], [0.152, 0], [0.166, 0], [0.200, 0.36], [0.186, 0.365], [0.158, 0.06], [0.01, 0.055]], { r: 0.006, n, bend: 1 }); L.push(piece(staves, 'wood', { m: B, rub: 0.05, s: 0.02 }), ...[[0.075, 0.176], [0.285, 0.1965]].map(([y, r]) => iron(turn([[r - 0.010, y - 0.016], [r + 0.004, y - 0.016], [r + 0.007, y + 0.016], [r - 0.010, y + 0.016]], { r: 0.003, n, closed: true, bend: 1 }), { m: B })), piece(new THREE.CircleGeometry(0.178, n).rotateX(-Math.PI / 2).translate(0, 0.27, 0), 'dark', { m: B }), iron(sweep([...Array(9)].map((_, i) => { const a = i / 8 * Math.PI; return [Math.cos(a) * 0.196, 0.345 - 0.055 * Math.sin(a), Math.sin(a) * 0.21]; }), 0.0065, { sides: 5, steps: lo ? 8 : 16 }), { m: B }));
  const g = new THREE.Mesh(once('fo-anvil' + lo, () => together(...L)), tool()); g.castShadow = g.receiveShadow = true; g.raycast = () => {}; const r = new THREE.Group(); r.add(g); return r;
}
