// What the forge adds to the lesson kit: a payment that can be falsified, a chain that can let go, the copies that other computers keep, the machines of the miners with their
// numbers on drums, and an anvil at the edge of the plaza.
import { THREE, G, xf } from '../core/kit.js';
import { clamp, damp } from '../core/noise.js';
import { Block, Lanterns, Links, Print, Thread } from '../core/stage.js';
import { once, C, drawing, lit, rnd } from '../core/stage_base.js';
import { craft, forged, piece, plainly, together, tool, turn } from '../core/stage_craft.js';
import { sweep } from '../core/sculpt.js';

export const seg = (t, a, b) => clamp((t - a) / (b - a)), io = k => k * k * (3 - 2 * k), out = k => 1 - (1 - k) ** 3, bump = k => Math.sin(clamp(k) * Math.PI);
const V = (x, y, z) => new THREE.Vector3(x, y, z), FONT = '"Google Sans Flex Rounded", sans-serif', RED = '#ff2f45', BLUE = '#1f6bff';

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
  copy(j, k, from, size) { const g = this.rows[j], e = io(k), to = this.lamps.at(j, this.at_), a = size / this.side, u = 1 - e; g.visible = k > 0 && k < 1; if (!g.visible) return this; g.position.set(0, 0, 0).addScaledVector(from, u * u).addScaledVector(V((from.x + to.x) / 2, from.y - 0.2, Math.max(from.z, to.z) + 0.9), 2 * u * e).addScaledVector(to, e * e); g.scale.setScalar(a * Math.pow(0.42 / a, e)); for (const b of g.list) b.lit(0.45 * bump(k)); return this.fade(j, 0.5 * (1 - seg(k, 0, 0.2))); }
  rise(j, k, up = 0.95) { const g = this.rows[j], e = io(k); g.visible = k > 0.001; this.lamps.at(j, g.position); g.position.y += (up * this.size + 0.02) * e; g.scale.setScalar(0.15 + 0.85 * e); return this.fade(j, 0); }
  dispose() { this.removeFromParent(); this.lamps.dispose(); for (const g of this.rows) { g.list.forEach(b => b.dispose()); g.line.dispose(); } }
}

// ---------- at the edge of the plaza ----------
/** the bucket that quenches the iron, at the foot of whatever holds it: B = where */
const pail = (L, iron, B, n, lo) => { const hoop = ([y, r]) => iron(turn([[r - 0.010, y - 0.016], [r + 0.004, y - 0.016], [r + 0.007, y + 0.016], [r - 0.010, y + 0.016]], { r: 0.003, n, closed: true, bend: 1 }), { m: B, rub: 0.2 }); L.push(piece(turn([[0.01, 0.02], [0.150, 0.02], [0.152, 0], [0.166, 0], [0.200, 0.36], [0.186, 0.365], [0.158, 0.06], [0.01, 0.055]], { r: 0.006, n, bend: 1 }), 'wood', { m: B, rub: 0.05, s: 0.02 }), hoop([0.075, 0.176]), hoop([0.285, 0.1965]), piece(new THREE.CircleGeometry(0.178, n).rotateX(-Math.PI / 2).translate(0, 0.27, 0), 'dark', { m: B }), iron(sweep([...Array(9)].map((_, i) => { const a = i / 8 * Math.PI; return [Math.cos(a) * 0.196, 0.345 - 0.055 * Math.sin(a), Math.sin(a) * 0.21]; }), 0.0065, { sides: 5, steps: lo ? 8 : 16 }), { m: B })); };
/** the anvil on its length of oak, a pair of tongs laid across it, and the bucket. small: only the bucket, with the tongs in it. It holds a corner of the picture, never in front of the lesson */
export function anvil(small = false) {
  const lo = plainly(), n = lo ? 20 : 40, rub = (x, y) => clamp((y - 0.055) * 26) * 0.95, iron = (g, o) => piece(g, 'steel', { s: 0.02, ...o }), T = 0.86, L = [], rod = (P, r) => iron(sweep(P, r, { sides: lo ? 5 : 8, steps: lo ? 8 : 18 }), { rub: 0.35 });
  const jaws = m => { for (const s of [-1, 1]) L.push(rod([[-0.10, 0, 0.10 * s - 0.02], [0.06, 0.012, 0.022 * s], [0.14, 0.012 + 0.010 * s, 0], [0.24, 0.012, -0.028 * s], [0.52, -0.010, -0.040 * s], [0.70, -0.10, -0.045 * s]], k => 0.013 - 0.003 * k).applyMatrix4(m)); };
  if (small) { pail(L, iron, xf(0, 0, 0, 0, 0, 0, 1.25), n, lo); jaws(xf(0.11, 0.60, 0.06, 0, 0.7, -1.32)); }
  else {
    L.push(iron(forged([[-0.70, 0.004], [-0.68, 0.020, 0.025, 2, 0, 0.030], [-0.58, 0.042, 0.066, 2, 0, 0.020], [-0.44, 0.060, 0.106, 2.2, 0, 0.010], [-0.35, 0.076, 0.135, 2.6, 0, 0.002], [-0.34, 0.086, 0.150, 7, 0, 0], [0.40, 0.086, 0.150, 9, 0, 0], [0.47, 0.066, 0.140, 7, 0, 0.018], [0.48, 0.004, 0.02, 3, 0, 0.02]], { axis: 'x', n, steps: lo ? 1 : 3, dent: 0.004, seed: 3 }).translate(0, T + 0.30, 0), { rub: (x, y) => rub(x, y - T - 0.30) }),
      iron(forged([[0, 0.02, 0.02, 3], [0.002, 0.27, 0.19, 5], [0.05, 0.262, 0.185, 5], [0.095, 0.17, 0.12, 3.4], [0.16, 0.125, 0.088, 3], [0.215, 0.18, 0.118, 4], [0.23, 0.20, 0.13, 5]], { axis: 'y', n, steps: lo ? 1 : 2, dent: 0.004, seed: 8 }).translate(0.04, T, 0)),
      piece(turn([[0, 0], [0.355, 0], [0.350, 0.10], [0.322, 0.34], [0.318, 0.62], [0.322, T - 0.02], [0.300, T], [0, T]], { r: 0.014, n, bend: 2, wave: 0.05 }), 'wood', { rub: 0.35, s: 0.03 }), ...[0.17, 0.70].map(y => iron(turn([[0.318, y - 0.032], [0.352, y - 0.032], [0.352, y + 0.032], [0.318, y + 0.032]], { r: 0.006, n, closed: true, bend: 1 }), { rub: 0.12 })));
    jaws(xf(0, T + 0.402, 0)); pail(L, iron, xf(-0.62, 0, 0.44), n, lo); }
  const g = new THREE.Mesh(once('fo-anvil' + small + lo, () => together(...L)), tool()); g.castShadow = g.receiveShadow = true; g.raycast = () => {}; const r = new THREE.Group(); r.add(g); return r;
}

// ---------- numbers on drums ----------
const digits = () => once('fo-digits', () => { const w = 96, h = 136, c = document.createElement('canvas'); c.width = w * 10; c.height = h; const x = c.getContext('2d'); x.font = `720 128px ${FONT}`; x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle'; for (let i = 0; i < 10; i++) x.fillText(i, w * (i + 0.5), h * 0.545); const t = new THREE.CanvasTexture(c); t.anisotropy = 8; return t; });
export const DRUM = [1.12, 0.36]; // the window of four drums, in its own metres
/** Four drums of ivory that turn behind a window, like in an old counter. spin(1): numbers are tried ; stop('0417'): it is found, drum after drum ; light: it holds ; hurt: it is worth nothing any more. tick(dt) at every picture */
export class Drums extends THREE.Mesh {
  constructor(size = 1, num = '0000') {
    const u = { uRoll: { value: [0, 0, 0, 0] }, uBlur: { value: [0, 0, 0, 0] }, uOn: { value: 0 }, uBad: { value: 0 }, uDig: { value: digits() } }, [W, H] = DRUM;
    super(once('fo-drums', () => new THREE.PlaneGeometry(W, H)), craft(new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.34, metalness: 0 }), { rim: 0, key: 'drums', uni: u, pars: 'uniform float uRoll[4], uBlur[4], uOn, uBad; uniform sampler2D uDig;', surf: /* glsl */`
      { float x_ = (vRaw.x/${W} + 0.5)*4.0, y_ = clamp(vRaw.y/${H}*2.0, -1.0, 1.0), roll_ = 0.0, blur_ = 0.0, ink_ = 0.0; int c_ = int(clamp(floor(x_), 0.0, 3.0)); float f_ = x_ - float(c_); for (int i=0;i<4;i++) if (i == c_) { roll_ = uRoll[i]; blur_ = uBlur[i]; }
        vec2 dx_ = vec2(dFdx(vRaw.x)*0.30, dFdx(vRaw.y)*2.2), dy_ = vec2(dFdy(vRaw.x)*0.30, dFdy(vRaw.y)*2.2); float an_ = y_*0.96; for (int i=0;i<5;i++) { float v_ = roll_ + sin(an_)*0.80 + (float(i) - 2.0)*0.24*blur_ + 0.5, d_ = mod(floor(v_), 10.0); ink_ += textureGrad(uDig, vec2((d_ + 0.5 + clamp((f_ - 0.5)*0.92, -0.48, 0.48))/10.0, fract(v_)), dx_, dy_).a*0.2; }
        float gap_ = smoothstep(0.0, 0.035, f_)*smoothstep(1.0, 0.965, f_), lip_ = smoothstep(0.10, 0.03, f_) + smoothstep(0.90, 0.97, f_), old_ = texture2D(tNoise, vec2(vRaw.x*0.7 + 0.1, roll_*0.031 + y_*0.05)).r; vec3 ivory_ = mix(vec3(0.70, 0.63, 0.50), vec3(0.86, 0.82, 0.72), old_)*(1.0 - 0.18*lip_), dark_ = mix(vec3(0.030, 0.034, 0.045), vec3(0.010, 0.115, 0.560), uOn); dark_ = mix(dark_, vec3(0.62, 0.02, 0.05), uBad);
        ivory_ *= mix(0.50, 1.0, uOn); diffuseColor.rgb = mix(ivory_, dark_, ink_*mix(1.0, 0.62, blur_))*gap_; float round_ = cos(an_*1.35); sysN = normalize(sysN*cos(an_) + vec3(0.0, 1.0, 0.0)*sin(an_)); diffuseColor.rgb *= 0.35 + 0.65*max(round_, 0.0); roughnessFactor = 0.32; totalEmissiveRadiance += (vec3(0.62, 0.68, 0.74)*(1.0 - ink_) + vec3(0.02, 0.16, 0.80)*ink_)*uOn*gap_*(0.20 + 0.36*round_); }` }));
    this.isDrums = true; this.u = u; this.scale.setScalar(size); this.raycast = () => {}; this.go = 0; this.v = [0, 0, 0, 0]; this.halt = -1; this.on = this.lamp = 0; this.write(num);
  }
  write(num) { this.num = String(num).padStart(4, '0').slice(-4); this.halt = -1; this.go = 0; this.v.fill(0); [...this.num].forEach((d, i) => { this.u.uRoll.value[i] = +d; this.u.uBlur.value[i] = 0; }); return this; }
  spin(k = 1) { this.go = k; this.halt = -1; return this; }
  stop(num = this.num) { this.num = String(num).padStart(4, '0').slice(-4); this.halt = 0; this.from = null; return this; }
  /** how long it takes until the last drum is still */
  get left() { return this.halt < 0 ? 0 : Math.max(0, 0.80 - this.halt); }
  light(k) { this.on = k; return this; } bad(k) { this.u.uBad.value = k; return this; }
  tick(dt) {
    const R = this.u.uRoll.value, B = this.u.uBlur.value; this.lamp = damp(this.lamp, this.on, 12, dt); this.u.uOn.value = this.lamp;
    for (let i = 0; i < 4; i++) { const t = this.halt - i * 0.14; if (this.halt >= 0 && t >= 0) { const F = this.from ||= []; if (F[i] === undefined) { const a = R[i]; let b = Math.floor(a / 10) * 10 + +this.num[i]; while (b < a + 2.5) b += 10; F[i] = [a, b]; } const k = Math.min(1, t / 0.36), u = 1 - k, e = 1 - u * u * u * (1 - 1.1 * k); R[i] = F[i][0] + (F[i][1] - F[i][0]) * e; B[i] = u * u * u; this.v[i] = 0; continue; }
      const to = (this.halt >= 0 || this.go > 0) ? (15 + 3.7 * i) * Math.max(this.go, this.halt >= 0 ? 1 : 0) : 0; this.v[i] = damp(this.v[i], to, 7, dt); if (this.v[i] < 0.02) continue; R[i] += this.v[i] * dt; B[i] = clamp(this.v[i] / 14); }
    if (this.halt >= 0) { this.halt += dt; if (this.halt > 0.82) { this.halt = -1; this.go = 0; for (let i = 0; i < 4; i++) { R[i] = +this.num[i]; B[i] = 0; } } } return this;
  }
  dispose() { this.material.dispose(); }
}
/** a rectangle with a window in it, W x H round a window w x h, d thick, with soft edges */
const rim = (W, H, w, h, d, r = 0.05, b = 0.012) => /* b = how round its edges are */ { const box = (s, W, H, r) => { const x = W / 2, y = H / 2; s.moveTo(-x + r, -y); s.lineTo(x - r, -y); s.absarc(x - r, -y + r, r, -Math.PI / 2, 0); s.lineTo(x, y - r); s.absarc(x - r, y - r, r, 0, Math.PI / 2); s.lineTo(-x + r, y); s.absarc(-x + r, y - r, r, Math.PI / 2, Math.PI); s.lineTo(-x, -y + r); s.absarc(-x + r, -y + r, r, Math.PI, Math.PI * 1.5); return s; }, s = box(new THREE.Shape(), W - 2 * b, H - 2 * b, r); s.holes.push(box(new THREE.Path(), w + 2 * b, h + 2 * b, 0.02)); return new THREE.ExtrudeGeometry(s, { depth: d - 2 * b, bevelEnabled: true, bevelSize: b, bevelThickness: b, bevelSegments: plainly() ? 1 : 3, curveSegments: plainly() ? 3 : 6 }).translate(0, 0, -d / 2 + b); };

/** The mark of the computation: it hangs under a block and shows the number that was found. w = its width in metres */
export class Counter extends THREE.Group {
  constructor(num, w = 0.80) {
    super(); const s = w / 1.34, lo = plainly(), [W, H] = DRUM; this.num = num; const g = new THREE.Mesh(once('fo-counter' + lo, () => { const L = [piece(rim(1.34, 0.56, W - 0.02, H - 0.02, 0.20, 0.09, 0.040), 'brass', { rub: 0.5 }), piece(G.rbox(1.24, 0.46, 0.04, 0.015, 1).translate(0, 0, -0.07), 'dark')]; for (const x of [-0.46, 0.46]) L.push(piece(turn([[0.001, 0.20], [0.030, 0.20], [0.030, 0.25], [0.062, 0.25], [0.062, 0.30], [0.001, 0.30]].map(([a, b]) => [a, b + 0.03]), { r: 0.008, n: lo ? 8 : 18 }).translate(x, 0, 0), 'steel', { rub: 0.4 })); for (const x of [-0.61, 0.61]) for (const y of [-0.215, 0.215]) L.push(piece(new THREE.SphereGeometry(0.022, 8, 6).scale(1, 1, 0.6).translate(x, y, 0.10), 'steel', { rub: 0.7 })); return together(...L); }), tool()); g.castShadow = true; g.raycast = () => {};
    this.drums = new Drums(1, num); this.drums.position.z = 0.012; this.scale.setScalar(s); this.add(g, this.drums); this.s = s; this.isCounter = true;
  }
  tick(dt) { this.drums.tick(dt); } dispose() { this.drums.dispose(); }
}

/** A machine of the miners: a case of iron with its fan and four drums. It tries numbers all day long. h = its height in metres */
const CASE = 1.0;
export class Miner extends THREE.Group {
  constructor(h = 0.95, seed = 0) {
    super(); const lo = plainly(), n = lo ? 14 : 30, st = (g, o) => piece(g, 'steel', { s: 0.02, ...o }), br = (g, o) => piece(g, 'brass', { rub: 0.2, ...o }); this.seed = seed; this.t = seed * 1.7; this.isMiner = true;
    const g = new THREE.Mesh(once('fo-miner' + lo, () => { const L = [st(G.rbox(0.94, 0.70, 0.60, 0.05, lo ? 1 : 3).translate(0, 0.50, 0), { rub: 0.06 }), st(G.rbox(1.00, 0.075, 0.66, 0.025, 2).translate(0, 0.865, 0), { rub: 0.3 }), st(G.rbox(1.00, 0.085, 0.66, 0.025, 2).translate(0, 0.135, 0), { rub: 0.12 }), br(rim(0.86, 0.37, 0.70, 0.215, 0.075, 0.06, 0.030).translate(0, 0.655, 0.315), { rub: 0.5 }), piece(G.rbox(0.76, 0.27, 0.03, 0.01, 1).translate(0, 0.655, 0.297), 'dark')];
      for (const x of [-0.40, 0.40]) for (const z of [-0.24, 0.24]) L.push(st(turn([[0.001, 0], [0.062, 0], [0.056, 0.045], [0.040, 0.10], [0.001, 0.10]], { r: 0.01, n: lo ? 8 : 16 }).translate(x, 0, z), { rub: 0.3 }));
      L.push(br(turn([[0.150, -0.022], [0.182, -0.022], [0.182, 0.022], [0.150, 0.022]], { r: 0.008, n, closed: true, bend: 2 }).rotateX(Math.PI / 2).translate(0, 0.315, 0.315)), piece(new THREE.CircleGeometry(0.152, n).translate(0, 0.315, 0.303), 'dark')); for (let i = 0; i < 3; i++) L.push(st(G.rbox(0.31, 0.012, 0.012, 0.004, 1).rotateZ(i * Math.PI / 3).translate(0, 0.315, 0.338), { rub: 0.5 })); L.push(st(turn([[0.078, -0.006], [0.090, -0.006], [0.090, 0.006], [0.078, 0.006]], { r: 0.002, n, closed: true, bend: 1 }).rotateX(Math.PI / 2).translate(0, 0.315, 0.338), { rub: 0.5 }));
      for (const x of [-0.42, 0.42]) for (const y of [0.24, 0.40]) L.push(br(new THREE.SphereGeometry(0.017, 8, 6).translate(x, y, 0.302))); for (const s of [-1, 1]) for (let i = 0; i < 4; i++) L.push(st(G.rbox(0.03, 0.50, 0.045, 0.012, 1).translate(0.483 * s, 0.50, -0.18 + i * 0.12), { rub: 0.35 })); // cooling ribs
      L.push(br(turn([[0.001, 0.90], [0.075, 0.90], [0.070, 0.935], [0.052, 0.945], [0.001, 0.945]], { r: 0.006, n: lo ? 10 : 20 }))); return together(...L); }), tool()); g.castShadow = g.receiveShadow = true; g.raycast = () => {};
    this.fan = new THREE.Mesh(once('fo-fan' + lo, () => { const L = [piece(new THREE.CylinderGeometry(0.030, 0.036, 0.03, 14).rotateX(Math.PI / 2), 'steel', { rub: 0.6 })]; for (let i = 0; i < 5; i++) L.push(piece(G.rbox(0.052, 0.108, 0.008, 0.003, 1).rotateY(0.55).translate(0, 0.082, 0).rotateZ(i * Math.PI * 0.4), 'steel', { rub: 0.35 })); return together(...L); }), tool()); this.fan.position.set(0, 0.315, 0.318); this.fan.raycast = () => {};
    this.drums = new Drums(0.70 / DRUM[0], '0000'); this.drums.position.set(0, 0.655, 0.319); this.lm = lit('#eaf2ff', 0.1, { roughness: 0.15 }); this.lamp = new THREE.Mesh(once('fo-dome', () => new THREE.SphereGeometry(0.048, 20, 12)), this.lm); this.lamp.position.y = 0.955; this.lamp.raycast = () => {}; this.add(g, this.fan, this.drums, this.lamp); this.scale.setScalar(h / CASE); this.go = 0; this.v = 0; this.want = 0;
  }
  /** 1 = it works */
  run(k = 1) { this.go = k; if (k > 0) this.drums.spin(1); return this; }
  /** its number is the right one, or it gives up */
  stop(num, ok = false) { this.go = 0; this.drums.stop(num); this.done = ok; return this; }
  tick(dt) {
    this.t += dt; this.v = damp(this.v, this.go, 3, dt); this.fan.rotation.z -= dt * this.v * 13; this.drums.tick(dt); const T = 1.15 + 0.22 * this.seed, k = this.t % T; // every try: the drums hold for a moment, and the lamp goes out: no
    if (this.go > 0) { if (k < 0.55 && !this.held) { this.held = true; this.drums.stop(1000 + Math.floor(rnd(this.t + this.seed) * 8999)); } else if (k >= 0.86 && this.held) { this.held = false; this.drums.spin(1); } } const no = this.go > 0 && this.held ? bump(seg(k, 0.42, 0.86)) : 0; this.want = damp(this.want, this.go > 0 ? 0.25 : this.done ? 1 : 0.04, 8, dt); this.lm.emissiveIntensity = (0.10 + 1.6 * this.want) * (1 - 0.85 * no); this.drums.light(this.done && !this.go ? 1 : 0.25);
  }
  dispose() { this.drums.dispose(); this.lm.dispose(); }
}

// ---------- what the winner gets ----------
const sys = () => once('fo-sys', () => { const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'); x.fillStyle = '#f4f6fb'; x.fillRect(0, 0, 256, 256); x.font = `760 96px ${FONT}`; x.fillStyle = x.strokeStyle = '#1450d8'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('SYS', 128, 134); x.lineWidth = 7; x.beginPath(); x.arc(128, 128, 110, 0, 7); x.stroke(); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; });
/** a coin of silver, white enamel with three blue letters on both sides, that turns slowly on itself. r = its radius */
export class Prize extends THREE.Group {
  constructor(r = 0.22) {
    super(); const lo = plainly(), n = lo ? 28 : 64; this.r = r; this.t = 0; this.m = new THREE.MeshStandardMaterial({ map: sys(), emissive: '#ffffff', emissiveMap: sys(), emissiveIntensity: 0.26, roughness: 0.22, metalness: 0, polygonOffset: true, polygonOffsetFactor: -2 }); this.turn = new THREE.Group(); this.add(this.turn); const q = new THREE.Mesh(once('fo-coin' + lo, () => piece(turn([[0, -0.050], [0.86, -0.050], [0.885, -0.085], [0.985, -0.085], [1, -0.065], [1, 0.065], [0.985, 0.085], [0.885, 0.085], [0.86, 0.050], [0, 0.050]], { r: 0.016, n, bend: 2 }).rotateX(Math.PI / 2), 'silver', { s: 0.05, rub: 0.5 })), tool()); q.scale.setScalar(r); q.castShadow = true; q.raycast = () => {}; this.turn.add(q);
    for (const s of [0, Math.PI]) { const f = new THREE.Mesh(once('fo-face', () => new THREE.CircleGeometry(0.84, 48)), this.m); f.scale.setScalar(r); f.position.z = 0.053 * r * (s ? -1 : 1); f.rotation.y = s; f.raycast = () => {}; this.turn.add(f); }
  }
  tick(dt) { this.t += dt; this.turn.rotation.y = 0.55 * Math.sin(this.t * 1.5); this.turn.position.y = 0.03 * Math.sin(this.t * 2.1); }
  dispose() { this.m.dispose(); }
}

// ---------- the model, told by hand ----------
/** a row slides forward like a drawer, its plate too. k 0..1 */
export function drawer(M, part, k) { const r = M.rows[part], p = M.plates[part]; r.out = 0.8 * k; r.lay(); if (part !== 'btc') p.position.z = r.F.z + r.F.size * 0.30 + 0.03 + r.out; }
/** what M.learn does, at the time of a tale: the light runs along the row, the plate turns round. keep: the row has its colour already */
export function learnt(M, part, k, keep) { const r = M.rows[part]; M.know(part, k); if (keep) { r.known = 1; r.lay(); } r.list.forEach(b => { if (b.at) b.lit(k <= 0 || k >= 1 ? 0 : 0.6 * Math.exp(-((((r.n - b.at) / r.n * 1.4 - 0.2 - k * 1.3) * 5) ** 2))); }); }
/** its music: four rings that go up, then the plate that locks */
export const music = (ctx, at, dur) => [...[0, 4, 7, 12].map((p, i) => [at + dur * i / 4, () => ctx.sfx('ring', { pitch: p })]), [at + dur * 0.62, () => ctx.sfx('lock')]];

// ---------- the row of Core, taken out of the model ----------
const TILE = 0.82, _no = new THREE.Color(RED);
/** what the lesson tells on the row: the print of each block above it, the copy that the next block carries, the links that let go. H = the group that holds the row while the stand is away. Places: 1 = the last finished block, 4 = the oldest */
export class Book {
  constructor(ctx, S, M, wide = true) { /* wide: there is room for a fourth block */
    this.ctx = ctx; this.S = S; this.M = M; this.row = M.rows.core; const c = this.row, H = this.H = S.add(new THREE.Group()); H.position.x = 1.52 - c.right; H.add(c); this.wide = wide && c.n > 4; this.B = [0, 1, 2, 3, 4].map(i => c.block(i)); this.x = i => c.right - i * c.step; this.size = c.F.size;
    const o = c.block(0), was = o.position.clone(); c.known = 1; c.lay(); c.line.k(0); if (o.parent !== c) o.position.copy(was); for (const b of c.list) if (b.at > (this.wide ? 4 : 3)) { b.out = 1; b.visible = false; } if (this.wide) this.B[4].fade(0.45); for (const i of [1, 2, 3]) this.B[i].fade(0);
    this.ties = {}; for (const i of [4, 3, 2]) { const t = this.ties[i] = new Tie(this.B[i], this.B[i - 1], { size: this.size }); if (i === 4) t.u.uTail.value = 0.6; c.add(t); } this.dots = new Thread([[0, 0, 0], [1, 0, 0]], { color: '#2a78ff', width: this.size * 0.026, dots: this.size * 0.15, head: 0.25 }); this.dots.k(0); c.add(this.dots); this.drop = [0, 0, 0, 0, 0]; this.lean = [0, 0, 0, 0, 0];
    this.seed = { 4: drawing(6, 4, 0), 3: drawing(0, 3, 6), 2: drawing(4, 6, 1), 1: drawing(2, 0, 4) }; this.false = { 3: drawing(3, 7, 2), 2: drawing(1, 3, 5), 1: drawing(7, 5, 1) }; this.tiles = {}; this.minis = {};
    for (const i of [3, 2, 1]) { const p = this.tiles[i] = new Print({ kind: 'sys', seed: this.seed[i], size: TILE }), q = this.minis[i] = new Print({ kind: 'sys', seed: this.seed[i], size: TILE }); p.visible = q.visible = false; c.add(p, q); }
    for (const i of [0, 1, 2, 3]) { const b = this.B[i]; b.card('sys', this.seed[i + 1], 0); b.u.uCard.value.set(0, 0.11, 0, 0); } this.off = ctx.on(dt => { if (this.broken) this.ties[this.broken].cut_ += dt; this.lay(); });
  }
  /** the waiting thread between the last finished block and ours */
  wait(k) { this.dots.k(k); return this; }
  lay() { const { B, drop, lean } = this; for (let i = 0; i < 4; i++) if (B[i].parent === this.row && !B[i].free) { B[i].position.y = -drop[i]; B[i].rotation.z = -lean[i]; } const a = B[1].position, b = B[0].position, s = this.size; if (this.dots.visible) this.dots.set([V(a.x + s * 0.60, a.y, 0), V(b.x - s * 0.52, b.y, 0)]); }
  /** the print of block i comes off its front and stays above it */
  peel(i, k) { const p = this.tiles[i], e = out(k), b = this.B[i].position; p.visible = k > 0.001; p.position.set(b.x, b.y + 0.95 * e, this.size * 0.40 + 0.35 * bump(e) - 0.22 * e); p.scale.setScalar(0.42 + 0.58 * e); p.ink(seg(k, 0.02, 0.4)).glow(0.9 * bump(k)); }
  /** a copy of the print of block i goes into the next block, and stays in it */
  give(i, k) { const q = this.minis[i], a = this.tiles[i].position, n = this.B[i - 1], u = n.u.uCard.value, e = io(seg(k, 0, 0.82)), b = V(n.position.x + u.x * this.size, n.position.y + u.y * this.size, this.size * 0.5 + 0.04); q.visible = k > 0.001 && k < 0.80; if (q.visible) { q.position.lerpVectors(V(a.x, a.y, a.z + 0.06), b, e); q.position.y += 0.30 * bump(e); q.position.z += 0.25 * bump(e); q.scale.setScalar(1 - (1 - 0.464 / TILE) * e); } const w = seg(k, 0.72, 1); u.w = 0.27 * (w > 0 ? 0.7 + 0.3 * w + 0.12 * bump(w) : 0); n.lit(0.25 * bump(w)); }
  /** the two drawings that are the same light up together */
  match(i, k) { const p = this.tiles[i], n = this.B[i - 1]; p.glow(0.9 * k); p.scale.setScalar(1 + 0.12 * k); n.u.uCard.value.w = 0.27 * (1 + 0.20 * k); n.lit(0.22 * k); this.join(i, k); }
  /** a line of light from the print of block i to the copy that the next block carries: are they the same ? k 0..1..0 ; no: they are not */
  join(i, k, no) {
    const l = this.arc ||= new Thread([[0, 0, 0], [1, 0, 0], [2, 0, 0]], { color: BLUE, core: '#d8e8ff', width: 0.05 }); if (!l.parent) this.row.add(l); if (k <= 0) { if (this.last === i) l.k(0); return; } this.last = i; l.color(no ? RED : BLUE);
    const p = this.tiles[i].position, n = this.B[i - 1], s = this.size, a = V(p.x + TILE * 0.42, p.y - TILE * 0.53, p.z + 0.06), b = V(n.position.x - 0.25 * s, n.position.y + n.u.uCard.value.y * s + 0.05, s * 0.5 + 0.07); l.set([a, V(a.x + (b.x - a.x) * 0.42, a.y - 0.03, (a.z + b.z) / 2 + 0.06), b]).go(seg(k, 0, 0.55)).k(Math.min(1, k * 2.2));
  }
  /** the thread or the links between block i and the one after it: k 0 = whole, 1 = red */
  hurt(i, k) { if (i > 1) this.ties[i].hurt = k; else this.dots.u.uCol.value.set('#2a78ff').lerp(_no, k); }
  /** it lets go, and what comes after hangs askew. k 0..1 */
  part(i, k) { if (i > 1) { if (k > 0 && !this.broken) this.broken = i; } else this.wait(1 - k); for (let j = 0; j < i; j++) { this.drop[j] = 0.17 * k; this.lean[j] = 0.055 * k * (j % 2 ? 1 : -1.2); } }
  /** and it holds again */
  mend(i, k) { if (i > 1) { const t = this.ties[i]; t.mend = k; t.hurt = 1 - k; if (k >= 1) { this.broken = 0; t.cut_ = t.mend = t.hurt = 0; } } else { this.hurt(1, 1 - k); this.wait(k); } for (let j = 0; j < i; j++) { this.drop[j] = 0.17 * (1 - k); this.lean[j] = 0.055 * (1 - k) * (j % 2 ? 1 : -1.2); } }
  /** the prints and the copies leave, the numbers come back */
  clean(k) { for (const i of [3, 2, 1]) { const p = this.tiles[i]; p.visible = k < 0.99; p.scale.setScalar(Math.max(0.01, 1 - io(k))); p.ink(1 - k); this.minis[i].visible = false; } for (const b of this.B) { b.u.uCard.value.w = Math.min(b.u.uCard.value.w, 0.27 * (1 - k)); b.u.uNumK.value = k; } }
  /** the counter of block i */
  count(i, num) { const b = this.B[i], c = new Counter(num, this.size * 0.94); c.position.set(0, -this.size / 2 - 0.20, 0); c.k = 0; c.visible = false; b.add(c); (this.counts ||= [])[i] = c; return c; }
  /** the row goes back to the stand, as the model knows it */
  home() { const { row: c, M } = this; this.off(); for (const t of [...Object.values(this.ties), this.dots, this.arc]) if (t) { t.removeFromParent(); t.dispose(); } for (const i in this.tiles) for (const p of [this.tiles[i], this.minis[i]]) { p.removeFromParent(); p.dispose(); } for (const q of this.counts || []) if (q) { q.removeFromParent(); q.dispose(); } for (const b of c.list) { b.position.y = b.rotation.z = 0; b.u.uCard.value.set(0, 0.06, -0.16, 0); b.u.uNumK.value = 1; b.fake?.(-1, 0); b.out = 0; b.lit(0); } M.add(c); c.position.x = 0; c.line.k(1); c.lay(); this.H.removeFromParent(); }
}
