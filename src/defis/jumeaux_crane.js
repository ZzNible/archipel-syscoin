// The small crane of the challenge: one mast of oak that grows with the towers, one long beam, two trolleys that run in mirror, hemp and iron. It carries both twins at once.
// Every kind of part is one draw: the timbers, the bars of steel, the ropes, the trolleys, the hooks, the clamps, the splinters of glass.
import { THREE } from '../core/kit.js';
import { patch } from '../core/env.js';
import { matter, MATTER_GLSL } from '../core/matter.js';
import { damp, lerp } from '../core/noise.js';
import { once } from '../core/stage_base.js';
import { tier } from '../core/stage_glass.js';
import { piece, together, turn as turn_, forged, tool } from '../core/stage_craft.js';
import { sweep } from '../core/sculpt.js';
import { hewn } from '../lands_forms.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z), M = new THREE.Matrix4(), X = V(), Y = V(), Z = V(), A = V(), B = V(), UP = V(0, 1, 0), DEPTH = V(0, 0, 1), T = (x, y, z) => new THREE.Matrix4().makeTranslation(x, y, z);
const SEG = 2, LONG = 5.75, BACK = -1.02, HIGH = 3.95;

/** many copies of one part, told again at every picture */
export class Many extends THREE.InstancedMesh {
  constructor(geo, mat, n, { cast = true } = {}) { super(geo, mat, n); this.count = 0; this.frustumCulled = false; this.castShadow = cast; this.instanceMatrix.setUsage(THREE.DynamicDrawUsage); this.raycast = () => {}; this.userData.live = true; }
  begin() { this.count = 0; } add(m) { if (this.count < this.instanceMatrix.count) this.setMatrixAt(this.count++, m); return this; }
  /** a part told along x from 0 to `unit`, stretched from a to b, `s` times as thick */
  bar(a, b, s = 1, unit = 1) { X.subVectors(b, a); const l = X.length(); if (l < 1e-4) return this; X.divideScalar(l); Z.copy(Math.abs(X.z) > 0.9 ? UP : DEPTH).addScaledVector(X, -X.dot(Math.abs(X.z) > 0.9 ? UP : DEPTH)).normalize(); Y.crossVectors(Z, X); return this.add(M.makeBasis(X.multiplyScalar(l / unit), Y.multiplyScalar(s), Z.multiplyScalar(s)).setPosition(a)); }
  end() { this.visible = this.count > 0; if (!this.visible) return; this.instanceMatrix.clearUpdateRanges(); this.instanceMatrix.addUpdateRange(0, this.count * 16); this.instanceMatrix.needsUpdate = true; }
}

// ---------- the parts ----------
/** a device gets the detail it can carry */
const pick = (a, b, c) => [a, b, c][tier()], turn = (p, o) => turn_(p, { ...o, bend: pick(1, 1, 3) });
const band = (x, a, b = a, w = 0.05, n = pick(8, 12, 24)) => piece(forged([[x - w, a - 0.012, b - 0.012, 9], [x - w + 0.004, a, b, 9], [x + w - 0.004, a, b, 9], [x + w, a - 0.012, b - 0.012, 9]], { axis: 'x', n, steps: 1, dent: 0.003, seed: x }), 'steel');
/** a squared oak, its corners worn, two bands of iron driven on it. far: the length seen only when the whole work is shown */
const timber = far => once(far ? 'jc-oak-far' : 'jc-oak', () => { const n = far ? 8 : pick(8, 12, 24); return together(piece(forged([[0, 0.185, 0.185, 8], [SEG, 0.185, 0.185, 8]], { axis: 'x', n, steps: far ? 1 : pick(1, 2, 7), dent: 0.009 }), 'wood', { rub: 0.12 }), band(0.10, 0.200, 0.200, 0.05, n), band(1.10, 0.200, 0.200, 0.05, n)); });
const beam = () => once('jc-beam', () => {
  const L = []; for (const z of [-0.155, 0.155]) L.push(piece(forged([[-LONG, 0.095, 0.055, 8], [0, 0.150, 0.062, 8], [LONG, 0.095, 0.055, 8]], { axis: 'x', n: pick(8, 10, 20), steps: pick(3, 6, 16), dent: 0.006, seed: z }), 'wood', { rub: 0.1, m: T(0, 0.15, z) }), piece(hewn(LONG * 2 - 0.1, 0.022, 0.05, 3, { cut: 0.004, chip: 0.01, rough: 0 }), 'steel', { rub: 0.75, m: T(0, 0.0, z) }));
  for (let i = -4; i <= 4; i++) if (i) L.push(piece(band(0, lerp(0.168, 0.118, Math.abs(i) / 4.6), 0.232, 0.032), 'steel', { m: T(i * 1.22, 0.15, 0) })); L.push(piece(hewn(0.86, 0.03, 0.62, 5, { cut: 0.006, rough: 0 }), 'steel', { m: T(0, 0.315, 0) }));
  for (const s of [-1, 1]) L.push(piece(hewn(0.05, 0.27, 0.48, 7, { cut: 0.010, rough: 0.002 }), 'steel', { m: T(s * LONG, 0.13, 0) }), piece(turn([[0.001, -0.05], [0.055, -0.045], [0.06, 0], [0.055, 0.045], [0.001, 0.05]], { r: 0.012, n: pick(8, 10, 16) }), 'steel', { rub: 0.4, m: T(s * (LONG + 0.03), -0.02, 0) }));
  for (const x of [-0.42, 0.42]) for (const z of [-0.22, 0.22]) L.push(piece(turn([[0.001, 0.37], [0.032, 0.366], [0.042, 0.35], [0.045, 0.33]], { r: 0.008, n: 10 }), 'steel', { rub: 0.3, m: T(x * 0.86, 0, z) })); L.push(piece(turn([[0.001, 1.93], [0.10, 1.90], [0.145, 1.84], [0.150, 1.70], [0.128, 1.69]], { r: 0.02, n: 20 }), 'steel', { rub: 0.2 })); return together(...L); });
const wheel = (r, w, kind = 'steel') => piece(turn([[0.02, -w], [r * 0.86, -w], [r, -w * 0.8], [r * 0.88, 0], [r, w * 0.8], [r * 0.86, w], [0.02, w]], { r: 0.006, n: pick(8, 11, 28) }), kind, { rub: 0.6, s: 0.03, m: new THREE.Matrix4().makeRotationX(Math.PI / 2) });
const trolley = () => once('jc-trol', () => { const L = [], at = (g, x, y, z) => { g.applyMatrix4(T(x, y, z)); L.push(g); }; for (const s of [-1, 1]) { at(piece(hewn(0.50, 0.17, 0.026, 2, { cut: 0.028, chip: 0, rough: 0 }), 'steel', { rub: 0.15 }), 0, -0.10, s * 0.285); at(piece(hewn(0.20, 0.24, 0.026, 2, { cut: 0.02, chip: 0, rough: 0 }), 'steel', { rub: 0.1 }), 0, -0.24, s * 0.12); for (const x of [-0.16, 0.16]) { at(wheel(0.085, 0.035), x, -0.095, s * 0.24); at(wheel(0.036, 0.022, 'brass'), x, -0.095, s * 0.31); } } at(piece(hewn(0.34, 0.03, 0.62, 2, { cut: 0.006, rough: 0 }), 'steel'), 0, -0.175, 0); at(wheel(0.115, 0.05, 'brass'), 0, -0.27, 0); return together(...L); });
const hook = () => once('jc-hook', () => { const L = [], at = (g, x, y, z) => { g.applyMatrix4(T(x, y, z)); L.push(g); }, f = pick(0, 0, 1); for (const s of [-1, 1]) at(piece(hewn(0.20, 0.30, 0.024, 4, { cut: 0.045, chip: 0, rough: 0 }), 'steel', { rub: 0.25 }), 0, 0.33, s * 0.066); at(wheel(0.098, 0.045, 'brass'), 0, 0.36, 0); at(wheel(0.030, 0.092), 0, 0.36, 0); L.push(piece(sweep([[0, 0.20, 0], [0, 0.12, 0], [0.020, 0.075, 0], [0.066, 0.030, 0], [0.050, -0.028, 0], [0, -0.050, 0], [-0.055, -0.022, 0], [-0.074, 0.030, 0]], [0.020, 0.022, 0.024, 0.028, 0.028, 0.026, 0.019, 0.007], { sides: 6 + 6 * f, steps: 12 + 14 * f }), 'steel', { rub: 0.35 }), piece(turn([[0.02, 0.215], [0.052, 0.21], [0.056, 0.185], [0.040, 0.165], [0.02, 0.16]], { r: 0.008, n: 16 }), 'steel')); return together(...L); });
/** a claw of iron lined with leather, that holds the upper edge of a block ; it stands at the edge, the block lies towards -x */
const claw = () => once('jc-claw', () => together(piece(hewn(0.17, 0.030, 0.40, 6, { cut: 0.008, rough: 0 }), 'steel', { rub: 0.25, m: T(-0.055, 0.016, 0) }), piece(hewn(0.030, 0.17, 0.40, 8, { cut: 0.008, rough: 0 }), 'steel', { rub: 0.25, m: T(0.017, -0.052, 0) }), piece(new THREE.TorusGeometry(0.044, 0.012, pick(4, 5, 8), pick(8, 10, 18)).translate(-0.05, 0.068, 0), 'steel', { rub: 0.5 })));
/** hemp: three strands laid together, hairs that stand out */
const hemp = () => once('jc-hemp', () => patch(new THREE.MeshLambertMaterial({ color: '#b89d70' }), { rim: 0.05, key: 'jc-hemp', surf: /* glsl */`float an_ = atan(vON.z, vON.y)/6.28318, l_ = vOP.x/0.105, s_ = fract((an_ + l_)*3.0) - 0.5, px_ = fwidth(l_)*3.0, k_ = 1.0 - smoothstep(0.25, 0.7, px_); float r_ = 1.0 - 4.0*s_*s_; vec3 c_ = pow(vec3(178.0, 150.0, 106.0)/255.0, vec3(2.2)); diffuseColor.rgb = c_*mix(0.72, 0.36 + 0.62*r_ + 0.18*sin((an_ - l_*1.4)*60.0)*step(px_, 0.1), k_)*(0.86 + 0.28*texture2D(tNoise, vOP.xy*1.7).r); sysN = normalize(sysN + vec3(0.0, -s_*0.7*k_, 0.0));` }));
const rope = () => once('jc-rope', () => new THREE.CylinderGeometry(1, 1, 1, pick(4, 5, 8), 1, true).rotateZ(-Math.PI / 2).translate(0.5, 0, 0)), rod = () => once('jc-rod', () => piece(new THREE.CylinderGeometry(1, 1, 1, pick(5, 6, 12), 1).rotateZ(-Math.PI / 2).translate(0.5, 0, 0), 'steel', { rub: 0.4, s: 0 }));

/** splinters: broken glass in the colour of its tower, thick, sharp, that turns in the light */
const splinter = () => once('jc-chip', () => { const g = new THREE.OctahedronGeometry(1, 0), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setXYZ(i, p.getX(i) * (p.getX(i) > 0 ? 1.5 : 0.7) + p.getY(i) * 0.4, p.getY(i) * 0.75, p.getZ(i) * 0.34 + p.getX(i) * 0.12); g.computeVertexNormals(); return g; });
const chipMat = () => once('jc-chipm', () => patch(new THREE.MeshLambertMaterial({ color: '#ffffff' }), { rim: 0.2, key: 'jc-chip', local: true, extraFrag: '{ vec3 r_ = reflect(sysV, sysN), a_ = diffuseColor.rgb; float f_ = 0.10 + 0.8*pow(1.0 - clamp(-dot(sysN, sysV), 0.0, 1.0), 3.0), s_ = smoothstep(0.93, 0.99, dot(r_, uKeyDir)); vec3 k_ = refract(sysV, sysN, 0.66); outgoingLight = a_*(skyBase(normalize(vec3(k_.x, abs(k_.y) + 0.1, k_.z)))*0.75 + 0.16) + skyBase(normalize(vec3(r_.x, abs(r_.y) + 0.03, r_.z)))*f_ + uKeyCol*s_*0.8; }' }));
export class Splinters extends Many {
  constructor(n) { super(splinter(), chipMat(), n); this.L = []; this.setColorAt(0, new THREE.Color('#fff')); this._q = new THREE.Quaternion(); this._s = V(); this._c = new THREE.Color(); }
  /** n pieces from a box of half sizes (hx, hy, hz) around (x, y, z), thrown in the direction dx */
  burst(n, [x, y, z], [hx, hy, hz], color, { dx = 0, up = 1.5, speed = 1.6, size = 0.09 } = {}) { const R = () => Math.random() * 2 - 1; for (let i = 0; i < n && this.L.length < this.instanceMatrix.count; i++) this.L.push({ p: V(x + R() * hx, y + R() * hy, z + R() * hz), v: V(dx + R() * speed, up * (0.3 + Math.random()), 0.5 + Math.random() * speed), a: V(R(), R(), R()).normalize(), w: 4 + Math.random() * 9, t: 0, l: 0.55 + Math.random() * 0.4, s: size * (0.35 + 0.9 * Math.random() ** 2), c: color, r: Math.random() * 6 }); }
  tick(dt) { this.begin(); this.L = this.L.filter(b => { b.t += dt; if (b.t > b.l) return false; b.v.y -= 13 * dt; b.p.addScaledVector(b.v, dt); const s = b.s * Math.min(1, (b.l - b.t) * 7); this.setColorAt(this.count, this._c.set(b.c)); this.add(M.compose(b.p, this._q.setFromAxisAngle(b.a, b.r + b.t * b.w), this._s.setScalar(s))); return true; }); this.end(); if (this.count && this.instanceColor) this.instanceColor.needsUpdate = true; }
}

/** two courses of pale limestone, dressed by hand: the foot of a tower */
export const footGeo = (w, d) => { const L = [hewn(w + 0.86, 0.30, d + 0.86, 4, { cut: 0.030, chip: 0.4, rough: 0.012 }).translate(0, -0.47, 0)], n = 3, a = w + 0.52; for (let i = 0; i < n; i++) L.push(hewn(a / n - 0.012, 0.31, d + 0.52, 11 + i, { cut: 0.026, chip: 0.4, rough: 0.012 }).translate((i - 1) * a / n, -0.158, 0)); const N = L.reduce((s, g) => s + g.attributes.position.count, 0), g = new THREE.BufferGeometry(); for (const k of ['position', 'normal']) { const q = new Float32Array(N * 3); let o = 0; for (const h of L) { q.set(h.attributes[k].array, o); o += h.attributes[k].array.length; } g.setAttribute(k, new THREE.BufferAttribute(q, 3)); } L.forEach(h => h.dispose()); return g; };
export const lime = () => patch(new THREE.MeshStandardMaterial({ roughness: 0.86 }), { rim: 0.05, key: 'jc-lime', uni: matter, pars: MATTER_GLSL, surf: /* glsl */`vec3 n_; Mat m_ = matTri(M_slab, vOP/1.6 + 0.2, vON, n_); float a_ = texture2D(tNoise, vOP.xy*0.23 + vOP.z*0.31).r - 0.5; vec3 c_ = pow(vec3(203.0, 191.0, 168.0)/255.0, vec3(2.2))*mix(vec3(1.0), m_.c/matFar(M_slab), 0.75)*(1.0 + 0.45*a_); c_ = mix(c_, c_*vec3(0.62, 0.60, 0.52), smoothstep(-0.10, -0.60, vOP.y)*0.6); diffuseColor.rgb = c_*mix(1.0, m_.o, 0.8); sysN = normalize(sysN + (n_ - vON)*0.9); roughnessFactor = 0.78 + 0.18*m_.r;` });

export class Crane {
  constructor(D) {
    const g = this.group = new THREE.Group(); this.x = D + 1.2; this.y = 4; this.jib = HIGH + 2; this.off = 0; this.offY = 0; this.id = -1; this.grip = 0; this.rk = 0; this.rv = 0; this.top = 0; this.up = 0; const steel = tool();
    this.beam = new THREE.Mesh(beam(), steel); this.beam.castShadow = true; this.beam.userData.live = true; this.beam.raycast = () => {}; this.beam.frustumCulled = false; this.sets = [this.oak = new Many(timber(), steel, 72), this.low = new Many(timber(true), steel, 72), this.rods = new Many(rod(), steel, 360), this.ropes = new Many(rope(), hemp(), 16), this.cars = new Many(trolley(), steel, 2), this.hooks = new Many(hook(), steel, 2), this.claws = new Many(claw(), steel, 4)]; g.add(this.beam, ...this.sets);
  }
  begin() { this.sets.forEach(s => s.begin()); }
  /** a bar of steel between two points */ rod(a, b, r) { this.rods.bar(a, b, r); }
  /** the load has gone: the beam springs back */ let(k = 1) { this.rv += 1.5 * k; }
  /** q = the pair or null, yy = its underside, top = the last floor, h = height of a floor, low = nothing is seen below, away = the crane makes room */
  tick(dt, t, q, yy, top, h, low, away) {
    const R = this, held = q && !q.gone, d = Math.min(dt, 0.05); R.up = damp(R.up, away ? 2.6 : 0, 4, d); R.jib = damp(R.jib, top + HIGH + R.up, 7, d); R.rv += (-R.rk * 240 - R.rv * 13 - (held ? 7 : 0)) * d; R.rk += R.rv * d; const jy = R.jib + R.rk * 0.5, G = R.grip = held ? 1 : damp(R.grip, 0, 15, d);
    if (held) { const hy = yy + h + 0.36; if (R.id !== q.id) { R.id = q.id; R.off = R.x - q.p; R.offY = R.y - hy; } const e = Math.exp(-19 * d); R.off *= e; R.offY *= e; R.x = q.p + R.off + q.lean * 1.3; R.y = Math.min(hy + R.offY, jy - 0.72); } else R.y = damp(R.y, jy - 1.35, 7, d);
    R.beam.position.set(0, jy, 0); R.beam.rotation.z = 0.002 * Math.sin(t * 0.7);
    // the mast hangs under its head: it comes out of the ground while the towers grow
    const head = jy + 0.62; for (let y = head; y > Math.max(-0.8, low); y -= SEG) (y < head - 26 ? R.low : R.oak).bar(A.set(0, y, BACK), B.set(0, y - SEG, BACK), 1.08, SEG); R.oak.bar(A.set(0, jy + 0.32, 0), B.set(0, jy + 1.80, 0), 0.62, SEG); for (const s of [-1, 1]) { R.oak.bar(A.set(s * 0.29, jy + 0.44, BACK - 0.42), B.set(s * 0.29, jy + 0.44, 0.34), 0.52, SEG); R.oak.bar(A.set(s * 0.22, jy - 1.05, BACK + 0.05), B.set(s * 0.29, jy + 0.36, -0.22), 0.42, SEG); for (const x of [2.75, 5.2]) R.rods.bar(A.set(s * 0.05, jy + 1.76, 0), B.set(s * x, jy + 0.27, 0), 0.024); }
    // ropes, hooks, and the claws that let go
    for (const s of [-1, 1]) { const x = s * R.x, y = R.y, w = q ? q.w / 2 : 1, k = 0.085; R.cars.add(M.makeTranslation(x, jy, 0)); R.hooks.add(M.makeRotationY(s > 0 ? 0 : Math.PI).setPosition(x, y, 0)); for (const e of [-1, 1]) { R.ropes.bar(A.set(x + e * k, y + 0.36, 0), B.set(x + e * 0.105, jy - 0.27, 0), 0.021);
      const rot = q ? -s * q.lean : 0, cx = s * (q ? q.p : R.x) + Math.cos(rot) * e * w - Math.sin(rot) * (h - 0.09), cy = (q ? yy : y) + Math.sin(rot) * e * w + Math.cos(rot) * (h - 0.09), sw = Math.sin(t * 7 + e) * 0.05 * (1 - G), fx = x + e * (0.26 + sw), fy = y - 0.62, px = lerp(fx, cx, G), py = lerp(fy, cy, G), a = lerp(e * 0.25, rot, G); M.makeRotationZ(a); if (e < 0) M.multiply(X_ ||= new THREE.Matrix4().makeRotationY(Math.PI)); R.claws.add(M.setPosition(px, py, 0)); A.set(x, y - 0.03, 0); B.set(px - Math.cos(a) * e * 0.05, py + 0.07, 0); R.ropes.bar(A, B, 0.017); } }
    R.sets.forEach(s => s.end());
  }
  dispose() { this.sets.forEach(s => s.dispose()); }
}
let X_ = null;
