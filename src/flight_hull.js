// The shipyard of "La Luciole": the tools that build a boat piece by piece (planks, rails, ropes, turned brass), the matter of all of it, and the hull itself.
// Clinker planks of oak and cedar on a stem and a keel, copper nails, a transom with its rudder, a laid deck with black seams, a coaming with a leather roll.
import { THREE } from './core/kit.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { patch } from './core/env.js';
import { matter, MATTER_GLSL } from './core/matter.js';
import { current } from './core/quality.js';
import { clamp, lerp, smooth } from './core/noise.js';

export const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), C = h => new THREE.Color(h), TAU = Math.PI * 2, span = (n, a = 0, b = 1) => Array.from({ length: n + 1 }, (_, i) => lerp(a, b, i / n));
const g3 = h => { const c = C(h); return `vec3(${c.r.toFixed(4)},${c.g.toFixed(4)},${c.b.toFixed(4)})`; };
/** what a piece is made of */
export const PLANK = 0, DECK = 1, OAK = 2, BRASS = 3, BLADE = 4, LEATHER = 5, ROPE = 6, WORN = 7, TRANSOM = 8, /** cloth and paper: their number says which */ CLOTH = 9;
export const LINEN = 0, RUST = 1, SLATE = 2, KRAFT = 3, WAX = 4, WICKER = 5, PAPER = 6;
/** how fine: 1 on a good device, less on a modest one */
export const fine = () => { const v = current().veg; return v >= 1 ? 1 : v >= 0.6 ? 0.64 : 0.4; };
/** things seen from further away are built with less */
export const DETAIL = { k: 1 };
export const N = (n, k = fine()*DETAIL.k) => Math.max(3, Math.round(n * k));

// ---------- tools ----------
const _a = V3(), _b = V3(), _c = V3(), _d = V3(), _n = V3();
/** collects pieces into one mesh. Every point knows its matter, its shade, a number of its own, and where it lies on its piece in metres (along the grain, across it, and one more word for the shader) */
export class Form {
  constructor() { this.p = []; this.n = []; this.k = []; this.u = []; this.i = []; }
  get count() { return this.p.length / 3; }
  v(p, n, k, u) { this.p.push(p.x, p.y, p.z); this.n.push(n.x, n.y, n.z); this.k.push(k[0], k[1] ?? 1, k[2] ?? 0); this.u.push(u[0], u[1], u[2] ?? 0); }
  /** a skin of points f(u, v) => Vector3 ; meta(u, v, p) => [matter, shade, number, along, across, word] ; out(p, u, v) tells roughly where the outside is */
  grid(U, V, f, meta, { wrap = false, out = null } = {}) {
    const nu = U.length, nv = V.length, P = [], NN = [], o = this.count, at = (i, j) => P[i * nv + j]; for (const u of U) for (const v of V) P.push(f(u, v)); let s = 0;
    for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { _a.subVectors(at(Math.min(i + 1, nu - 1), j), at(Math.max(i - 1, 0), j)); _b.subVectors(at(i, j + 1 < nv ? j + 1 : wrap ? 1 : j), at(i, j ? j - 1 : wrap ? nv - 2 : 0)); const n = V3().crossVectors(_a, _b), l = n.length(); if (l > 1e-9) n.divideScalar(l); else n.set(0, 1, 0); NN.push(n); if (out && l > 1e-9) { const q = out(at(i, j), U[i], V[j]); s += Math.sign(q.x * n.x + q.y * n.y + q.z * n.z); } }
    const f0 = s < 0 ? -1 : 1, L = new Float32Array(nv); for (let i = 0; i < nu; i++) { let w = 0; for (let j = 0; j < nv; j++) { const p = at(i, j); if (i) L[j] += p.distanceTo(at(i - 1, j)); if (j) w += p.distanceTo(at(i, j - 1)); const m = typeof meta === 'function' ? meta(U[i], V[j], p) : meta; this.v(p, NN[i * nv + j].multiplyScalar(f0), m, [m[3] ?? L[j], m[4] ?? w, m[5]]); if (i && j) { const d = o + i * nv + j, c = d - 1, b = d - nv, e = b - 1; this.i.push(e, c, b, b, c, d); } } }
    return this;
  }
  /** a tube along points, thick as r (a number, or a function of 0..1) ; flat squeezes it */
  tube(pts, r, meta, { sides = 6, steps = 0, cap = false, closed = false } = {}) {
    const cv = pts.getPoint ? pts : new THREE.CatmullRomCurve3(pts, closed, 'centripetal'), n = steps || Math.max(2, N((pts.length - 1) * 5)); cv.arcLengthDivisions = Math.min(cv.arcLengthDivisions, Math.max(24, n * 2)); const R = typeof r === 'function' ? r : () => r, F = []; const t = V3(), up = V3(), old = V3(), q = new THREE.Quaternion(); cv.getTangentAt(0, t); up.set(Math.abs(t.y) < 0.9 ? 0 : 1, Math.abs(t.y) < 0.9 ? 1 : 0, 0); up.addScaledVector(t, -up.dot(t)).normalize(); old.copy(t);
    for (let i = 0; i <= n; i++) { cv.getTangentAt(i / n, t); up.applyQuaternion(q.setFromUnitVectors(old, t)); up.addScaledVector(t, -up.dot(t)).normalize(); old.copy(t); F.push({ p: cv.getPointAt(i / n, V3()), x: up.clone(), y: V3().crossVectors(t, up), t: t.clone() }); }
    this.grid(span(n), span(sides), (u, v) => { const f = F[Math.round(u * n)], a = v * TAU, w = R(u); return f.p.clone().addScaledVector(f.x, Math.cos(a) * w).addScaledVector(f.y, Math.sin(a) * w); }, meta, { wrap: true, out: (p, u) => _d.subVectors(p, F[Math.round(u * n)].p) });
    if (cap) for (const e of [0, n]) { const f = F[e], w = R(e / n), d = f.t.clone().multiplyScalar(e ? 1 : -1), o = this.count, m = typeof meta === 'function' ? meta(e / n, 0, f.p) : meta; this.v(f.p.clone().addScaledVector(d, w * 0.35), d, m, [0, 0]); for (let j = 0; j <= sides; j++) { const a = j / sides * TAU; this.v(_c.copy(f.p).addScaledVector(f.x, Math.cos(a) * w).addScaledVector(f.y, Math.sin(a) * w), _d.copy(_c).sub(f.p).multiplyScalar(0.6 / Math.max(w, 1e-4)).add(d).normalize().clone(), m, [Math.cos(a) * w, Math.sin(a) * w]); if (j) this.i.push(o, o + j, o + j + 1); } } return this;
  }
  /** a moulding: a flat outline carried along a path of places { p, x, y }. Every side of the outline keeps its edges sharp */
  loft(path, prof, meta, caps = false) {
    const L = [0]; path.forEach((q, i) => { if (i) L.push(L[i - 1] + q.p.distanceTo(path[i - 1].p)); }); let w = 0; prof.forEach((a, j) => { const b = prof[(j + 1) % prof.length], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy), o = this.count; if (l < 1e-6) return;
      path.forEach((q, i) => { const k = q.k ?? 1, m = typeof meta === 'function' ? meta(i / (path.length - 1), j) : meta; _n.set(0, 0, 0).addScaledVector(q.x, dy / l).addScaledVector(q.y, -dx / l).normalize(); for (const [e, c] of [[0, a], [1, b]]) { _c.copy(q.p).addScaledVector(q.x, c[0] * k).addScaledVector(q.y, c[1] * k); this.v(_c, _n, m, [L[i], w + e * l, m[5] ?? 0]); } if (i) { const d = o + i * 2; this.i.push(d - 2, d - 1, d, d, d - 1, d + 1); } }); w += l; });
    if (caps) for (const e of [0, path.length - 1]) { const q = path[e], k = q.k ?? 1, o = this.count, n = V3().subVectors(path[e].p, path[e ? e - 1 : 1].p).normalize(), m = typeof meta === 'function' ? meta(e ? 1 : 0, 0) : meta; for (const c of prof) this.v(_c.copy(q.p).addScaledVector(q.x, c[0] * k).addScaledVector(q.y, c[1] * k), n, m, [c[0], c[1]]); for (let j = 2; j < prof.length; j++) this.i.push(o, o + j - 1, o + j); } return this;
  }
  /** something turned on a lathe: [radius, height] ; corners stay crisp, curves stay smooth */
  lathe(prof, m, meta, n = N(20)) {
    const q = prof.map(([r, y]) => [r, y]), seg = q.slice(1).map((b, i) => { const a = q[i], x = b[1] - a[1], y = a[0] - b[0], l = Math.hypot(x, y) || 1; return [x / l, y / l]; }), nm = new THREE.Matrix3().getNormalMatrix(m || new THREE.Matrix4()), near = (a, b) => b && a[0] * b[0] + a[1] * b[1] > 0.6 ? [a[0] + b[0], a[1] + b[1]] : a; let h = 0;
    seg.forEach((s, i) => { const o = this.count, a = q[i], b = q[i + 1], na = near(s, seg[i - 1]), nb = near(s, seg[i + 1]), l = Math.hypot(b[0] - a[0], b[1] - a[1]); for (let j = 0; j <= n; j++) { const t = j / n * TAU, x = Math.cos(t), z = Math.sin(t); for (const [k, c, w] of [[0, a, na], [1, b, nb]]) { _c.set(x * c[0], c[1], z * c[0]); _n.set(x * w[0], w[1], z * w[0]).applyMatrix3(nm).normalize(); if (m) _c.applyMatrix4(m); this.v(_c, _n, meta, [t * Math.max(a[0], b[0]), h + k * l]); } if (j) { const d = o + j * 2; this.i.push(d - 2, d - 1, d, d, d - 1, d + 1); } } h += l; }); return this;
  }
  /** any geometry of the engine ; its grain runs along its longest side */
  geo(g, m, meta) {
    const p = g.attributes.position, q = g.attributes.normal, o = this.count, nm = new THREE.Matrix3().getNormalMatrix(m || new THREE.Matrix4()); g.computeBoundingBox(); const s = g.boundingBox.getSize(V3()), ax = s.x >= s.y && s.x >= s.z ? 'x' : s.z >= s.y ? 'z' : 'y', ot = ['x', 'y', 'z'].filter(k => k !== ax);
    for (let i = 0; i < p.count; i++) { _c.fromBufferAttribute(p, i); _n.fromBufferAttribute(q, i); const w = Math.abs(_n[ot[0]]) > Math.abs(_n[ot[1]]) ? ot[1] : ot[0], u = [_c[ax], _c[w] - g.boundingBox.min[w]]; if (m) { _c.applyMatrix4(m); _n.applyMatrix3(nm).normalize(); } this.v(_c, _n, typeof meta === 'function' ? meta(_c) : meta, u); } if (g.index) for (const i of g.index.array) this.i.push(o + i); else for (let i = 0; i < p.count; i++) this.i.push(o + i); return this;
  }
  /** the mesh: every triangle looks to the side its points look to */
  build() {
    const { p, n, i } = this; for (let t = 0; t < i.length; t += 3) { const a = i[t] * 3, b = i[t + 1] * 3, c = i[t + 2] * 3, ux = p[b] - p[a], uy = p[b + 1] - p[a + 1], uz = p[b + 2] - p[a + 2], vx = p[c] - p[a], vy = p[c + 1] - p[a + 1], vz = p[c + 2] - p[a + 2]; if ((uy * vz - uz * vy) * (n[a] + n[b] + n[c]) + (uz * vx - ux * vz) * (n[a + 1] + n[b + 1] + n[c + 1]) + (ux * vy - uy * vx) * (n[a + 2] + n[b + 2] + n[c + 2]) < 0) { const q = i[t + 1]; i[t + 1] = i[t + 2]; i[t + 2] = q; } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('aK', new THREE.Float32BufferAttribute(this.k, 3)); g.setAttribute('aU', new THREE.Float32BufferAttribute(this.u, 3)); g.setIndex(i); return g;
  }
}
export const box = (w, h, d, r = 0.008, s = 1) => new RoundedBoxGeometry(w, h, d, s, r);

// ---------- matter ----------
/** bends a normal by a slope told along the two axes of the piece. Needs vec2 dx, dy (how U changes from one pixel to the next) */
export const BEND = `vec3 bend(vec3 n, vec2 push, vec2 dx, vec2 dy){ vec3 q0 = dFdx(vWP), q1 = dFdy(vWP), a1 = cross(q1, n), a0 = cross(n, q0), T = a1*dx.x + a0*dy.x, B = a1*dx.y + a0*dy.y; float d = max(dot(T, T), dot(B, B)); if (d < 1e-20) return n; vec3 r = n + (T*push.x + B*push.y)*inversesqrt(d); return dot(r, r) > 1e-6 ? normalize(r) : n; }`;
/** the tide mark of the rocks is not for us */
export const DRY = 'float dry = smoothstep(0.95, 0.30, vWP.y + (texture2D(tNoise, vWP.xz*0.06).r-0.5)*0.9); diffuseColor.rgb /= mix(vec3(1.0), vec3(0.80,0.79,0.77), dry); roughnessFactor = min(roughnessFactor/(1.0-0.55*dry), 1.0);';
/** one material for the whole boat: wood under varnish, paint, brass, forged steel, leather and rope are told apart by an attribute, so that everything that does not move is one draw call */
export function boatMat(uni) {
  const m = patch(new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.4, metalness: 0 }), { rim: 0.10, key: 'skiff', extraVert: 'vK = aK; vQ = aU;', uni: { ...matter, ...uni }, pars: `varying vec3 vK, vQ; uniform vec3 uHullLow, uHullLine, uHullUp; uniform float uHullOak;\n${MATTER_GLSL}\n${BEND}\nfloat h1(float n){ return fract(sin(n*12.98 + 4.1)*43758.5453); }`, surf: `
    float id = floor(vK.x + 0.5), sd = floor(vK.z + 0.5); vec2 U = vQ.xy, dx = dFdx(U), dy = dFdy(U), push = vec2(0.0); float px = sqrt(max(max(dot(dx, dx), dot(dy, dy)), 1e-12)), near = 1.0 - smoothstep(0.006, 0.030, px), me = 0.0, ro = 0.5; vec3 c;
    bool plank = id < 0.5, deck = id > 0.5 && id < 1.5, brass = id > 2.5 && id < 3.5, blade = id > 3.5 && id < 4.5, hide = id > 4.5 && id < 5.5, rope = id > 5.5 && id < 6.5, worn = id > 6.5 && id < 7.5, tran = id > 7.5 && id < 8.5, cloth = id > 8.5;
    float bed = 0.0; bool floorB = sd > 0.5; if (deck) { bed = sd > 0.5 ? U.y/0.115 : (U.y - 0.085)/0.062; sd = 60.0 + floor(bed) + (vQ.z > 0.0 ? 40.0 : 0.0); }
    vec2 sc = vec2(0.9, 2.3)/TILE_oak, of = vec2(h1(sd)*7.0, h1(sd + 9.0)*5.0); float L = M_oak; if (brass || blade) { L = M_metal; sc = vec2(blade ? 2.6 : 3.4)/TILE_metal; } else if (hide) { L = M_plaster; sc = vec2(7.0)/TILE_plaster; } else if (rope || cloth) { L = M_weave; sc = vec2(sd > 4.5 ? 0.22 : 1.0)/TILE_weave; if (cloth && (abs(sd - 3.5) < 0.6 || sd > 5.5)) { L = M_plaster; sc = vec2(1.6)/TILE_plaster; } }
    Mat m = matG(L, U*sc + of, dx*sc, dy*sc); vec3 g = m.c/matFar(L); float spot = texture2D(tNoise, U*0.23 + of*0.31).r, fleck = texture2D(tNoise, U*1.9 + of).g;
    if (brass) { float low = smoothstep(0.52, 0.24, m.h + (spot - 0.5)*0.5); c = mix(${g3('#c79a50')}, ${g3('#8a6a35')}, 0.35 + 0.5*spot)*g; c = mix(c, ${g3('#3f3a26')}, low*0.7); me = 0.95 - low*0.5; ro = mix(0.24, 0.62, low) + (1.0 - m.h)*0.10; push = m.n*0.35; }
    else if (blade) { float edge = smoothstep(0.045, 0.012, U.y + (m.h - 0.5)*0.02), low = smoothstep(0.50, 0.2, m.h + (spot - 0.5)*0.4); c = mix(${g3('#54575b')}, ${g3('#26282b')}, 0.3 + 0.6*spot)*g; c = mix(c, ${g3('#4b3a2c')}, low*0.30); c = mix(c, ${g3('#aeb4ba')}, edge*0.85); me = 0.92 - low*0.3; ro = mix(0.36 + 0.25*(1.0 - m.h), 0.20, edge); push = m.n*mix(1.1, 0.2, edge); }
    else if (hide) { c = mix(${g3('#4a2817')}, ${g3('#754325')}, clamp(spot*0.9 + (m.h - 0.5)*0.5, 0.0, 1.0)); float rub = smoothstep(0.35, 0.95, sysN.y)*smoothstep(0.35, 0.65, fleck*0.5 + spot*0.5); c = mix(c, ${g3('#a87345')}, rub*0.45); ro = 0.52 - rub*0.12; push = m.n*0.45; }
    else if (rope) { float sp = sd > 0.5 ? U.x/0.017 : (U.x + U.y*1.5)/0.034, f = fract(sp), k = 1.0 - smoothstep(0.008, 0.028, px); c = (sd > 1.5 ? ${g3('#6d5338')} : ${g3('#b99d70')})*(0.85 + 0.3*spot)*mix(0.80, 0.42 + 0.72*sin(f*3.14159), k)*mix(1.0, g.r, 0.5*k); push = vec2(1.0, sd > 0.5 ? 0.0 : 1.5)*cos(f*3.14159)*0.45*k; ro = 0.95; }
    else if (cloth) { c = sd < 0.5 ? ${g3('#efe6d3')} : sd < 1.5 ? ${g3('#a4694c')} : sd < 2.5 ? ${g3('#48607e')} : sd < 3.5 ? ${g3('#a78457')} : sd < 4.5 ? ${g3('#8c2f22')} : sd < 5.5 ? ${g3('#96703f')} : ${g3('#e6dabd')}; float st = 1.0 - smoothstep(0.012, 0.018 + px, vQ.z); c *= mix(vec3(1.0), g, sd > 4.5 && sd < 5.5 ? 1.6 : 0.6)*(0.90 + 0.18*spot); c *= 1.0 - st*0.30; if (sd < 2.5) c *= 1.0 - 0.30*near*st*step(0.45, fract(U.x/0.05)); ro = sd > 3.5 && sd < 4.5 ? 0.35 : 0.92; push = m.n*(sd > 4.5 && sd < 5.5 ? 1.6 : 0.5); }
    else { // wood: open grain under many coats of varnish, darker where it has drunk, grey where hands and ropes have worn it bare
      vec3 oak = mix(${g3('#8a5a2c')}, ${g3('#b07a42')}, h1(sd + 3.0)*0.8 + spot*0.3), cedar = mix(${g3('#75401f')}, ${g3('#94592f')}, h1(sd + 5.0)*0.7 + spot*0.35); float bare = 0.0, seam = 0.0; c = oak; ro = 0.33; push = m.n*0.30;
      if (plank) { bool up = sd > 4.5; vec3 low = mix(oak, uHullLow, 0.55); low = mix(low, cedar, step(0.62, h1(sd*1.7))*0.55); c = up ? mix(cedar, uHullUp, 0.62) : low; }
      if (tran) c = mix(cedar, oak, 0.25);
      if (deck) { float n = floor(bed), f = (fract(bed) - 0.5)*(floorB ? 0.115 : 0.062); c = mix(${g3('#bb9562')}, ${g3('#a38d6c')}, spot*0.75)*(0.86 + 0.26*h1(sd)); ro = 0.62; push = m.n*0.8; float e = min(abs(vQ.z) < 2.0 ? abs(abs(vQ.z) - 0.060) : 9.0, 9.0), hw = 0.0044, w = (floorB ? 0.0575 : 0.031) - abs(f); if (bed < 0.0 && !floorB) { c = cedar; ro = 0.42; push = m.n*0.3; w = 0.085 - U.y; } if (vQ.z > -1.0 && abs(vQ.z) < 0.060 && !floorB) { c = cedar; ro = 0.42; w = 1.0; }
        if (vQ.z > -1.0 && abs(vQ.z) < 2.0) w = min(w, e); float x = U.x/1.55 + h1(sd + 2.0)*5.0; w = min(w, (0.5 - abs(fract(x) - 0.5))*1.55 + 0.0015); seam = (1.0 - smoothstep(hw - px*0.5, hw + px*0.8, w))*min(1.0, hw*1.7/px); }
      c *= mix(vec3(1.0), g, deck ? 0.95 : 0.62);
      if (worn) { float k = smoothstep(0.30, 0.62, spot*0.6 + fleck*0.45 + (m.h - 0.5)*0.4); c = mix(oak*0.8*g, ${g3('#a08f76')}*g, k*0.85); ro = mix(0.32, 0.85, k); push = m.n*mix(0.4, 1.3, k); }
      if (plank && sd > 4.5 && uHullOak < 0.5) { float chip = smoothstep(0.62, 0.70, fleck*0.55 + spot*0.35 + smoothstep(0.018, 0.0, U.y)*0.32 + (m.h - 0.5)*0.25); c = mix(uHullUp*(0.90 + 0.16*spot)*mix(vec3(1.0), g, 0.22), oak*0.75*g, chip); ro = mix(0.34, 0.7, chip); push *= 0.6; }
      if (plank && sd > 7.5) { float fw = max(fwidth(U.y), 1e-4), l = 1.0 - smoothstep(0.0055, 0.0055 + fw, abs(U.y - 0.062)); l *= smoothstep(0.25, 0.4, fleck*0.6 + spot*0.5); c = mix(c, uHullLine, l); me = l*0.95; ro = mix(ro, 0.28, l); }
      if (tran) { float l = 1.0 - smoothstep(0.005, 0.005 + px, abs(vQ.z - 0.050)); c = mix(c, uHullLine, l*0.9); me = l*0.95; }
      c = mix(c, vec3(0.012, 0.011, 0.010), seam*0.92); ro = mix(ro, 0.8, seam);
      if ((plank || tran) && near > 0.0) { // copper nails, their heads turned green, a dark ring where the water sat
        vec2 q = tran ? vec2(9.0, 9.0) : vec2((fract(U.x/0.135 + sd*0.5) - 0.5)*0.135, U.y - 0.020); float r = length(q), head = 1.0 - smoothstep(0.0075, 0.0075 + px, r); c *= 1.0 - 0.35*near*smoothstep(0.020, 0.008, r)*(1.0 - head); c = mix(c, mix(${g3('#a8683c')}, ${g3('#54705e')}, smoothstep(0.45, 0.7, fleck)*0.6), head*near); me = max(me, head*near*0.8); push += q/0.0075*head*near*0.7; }
      c *= mix(1.0, m.o, 0.7); }
    diffuseColor.rgb = c*vK.y; roughnessFactor = clamp(ro, 0.05, 1.0); metalnessFactor = me; sysN = bend(sysN, push*(0.35 + 0.65*near), dx, dy); ${DRY}`,
    extraFrag: 'if (vK.x > 8.5 && vK.z < 2.5) outgoingLight += diffuseColor.rgb*diffuseColor.rgb*uKeyCol*clamp(0.15 - dot(sysN, uKeyDir)*0.8, 0.0, 1.0)*0.28; { float w = floor(vK.x + 0.5); /* old wood, rope and cloth do not glare against the sun */ outgoingLight -= totalSpecular*(1.0 - metalnessFactor)*(w == 1.0 || w == 6.0 || w == 9.0 ? 0.80 : w == 3.0 || w == 4.0 ? 0.0 : 0.42); }' });
  const f = m.onBeforeCompile; m.onBeforeCompile = (sh, r) => { f(sh, r); sh.vertexShader = 'attribute vec3 aK, aU; varying vec3 vK, vQ;\n' + sh.vertexShader; }; return m;
}

// ---------- lines of the boat ----------
export const Z0 = -2.25, Z1 = 2.5, FLOOR = -0.24, PIT = { z: -0.78, l: 1.06, w: 0.54, p: 2.6 };
/** where the payment stands: y is the top of its foot */
export const BOW = { z: 1.98, y: 0.6 };
/** one slice of the hull. u: 0 the transom, 1 the stem ; r: how much the transom leans back */
export function sec(u) { const s = 2 * u - 1, a = Math.abs(s), f = s > 0, top = 0.12 + (f ? 0.42 * Math.pow(a, 2.4) : 0.20 * a * a); return { z: lerp(Z0, Z1, u), w: f ? 0.86 * Math.pow(1 - Math.pow(a, 2.05), 0.92) + 0.022 : lerp(0.882, 0.56, Math.pow(a, 2.3)), top, keel: f ? lerp(-0.52, top - 0.03, Math.pow(a, 4.6)) : lerp(-0.52, -0.20, Math.pow(a, 2.8)), hollow: f ? lerp(0.88, 1.15, a * a) : lerp(0.88, 1.45, a * a), r: 0.30 * Math.max(0, 1 - u / 0.08) }; }
export const uOf = z => (z - Z0) / (Z1 - Z0), pit = z => { const q = Math.abs((z - PIT.z) / PIT.l); return q < 1 ? PIT.w * Math.pow(1 - Math.pow(q, PIT.p), 1 / PIT.p) : 0; }, deckY = (S, x) => S.top + 0.012 + 0.05 * (1 - (S.w > 1e-3 ? Math.min(1, (x / S.w) ** 2) : 1));
/** a point of the skin. v: 0 the keel, 1 the rail on the left, -1 on the right ; o: metres outside it */
export function skin(u, v, o = 0) {
  const S = sec(u), f = Math.abs(v) * Math.PI / 2, q = (g, h) => { const x = S.w * Math.pow(Math.sin(g), S.hollow), y = S.top - (S.top - S.keel) * Math.pow(Math.max(0, Math.cos(g)), 1.12); return h.set(x, y, 0); }, p = q(f, V3()); if (o) { const a = q(Math.max(0, f - 0.02), _a), b = q(Math.min(Math.PI / 2, f + 0.02), _b), nx = b.y - a.y, ny = a.x - b.x, l = Math.hypot(nx, ny) || 1; p.x += nx / l * o; p.y += ny / l * o; }
  p.z = S.z - S.r * (p.y - S.keel); if (v < 0) p.x = -p.x; return p;
}
const loop = t => { const a = t * TAU, c = Math.cos(a), s = Math.sin(a), e = 2 / PIT.p; return [Math.sign(c) * Math.pow(Math.abs(c), e) * PIT.w, PIT.z + Math.sign(s) * Math.pow(Math.abs(s), e) * PIT.l]; };
const T = (x, y, z, rx = 0, ry = 0, rz = 0, s = 1) => new THREE.Matrix4().compose(V3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), V3(s, s, s));
/** the feet of the two legs of the mast, where they meet, and the mast that bends backwards like a reed */
export const LEG = s => [V3(s * 0.79, 0.15, 0.52), V3(s * 0.735, 0.78, 0.50), V3(s * 0.43, 1.40, 0.36), V3(s * 0.03, 1.80, 0.17)];
export const MAST = new THREE.CatmullRomCurve3([V3(0, 1.74, 0.17), V3(0, 2.7, 0.13), V3(0, 3.7, -0.02), V3(0, 4.62, -0.32)]);
export const HORSE = { y: 0.385, z: -2.03 };

/** a horn cleat, seven centimetres each side */
const cleat = (F, m) => { const p = q => V3(...q).applyMatrix4(m); F.tube([p([-0.085, 0.050, 0]), p([-0.035, 0.040, 0]), p([0.035, 0.040, 0]), p([0.085, 0.050, 0])], u => 0.0105 * Math.sin(Math.PI * (0.16 + u * 0.68)), [BRASS], { sides: 6, steps: 6, cap: true }); for (const s of [-1, 1]) F.lathe([[0.017, 0], [0.012, 0.012], [0.010, 0.04]], m.clone().multiply(T(s * 0.026, 0, 0)), [BRASS, 0.8], 7); };
/** a wooden block with its brass strap and its sheave */
export const block = (F, m, s = 1) => { F.geo(box(0.052 * s, 0.082 * s, 0.040 * s, 0.014 * s, 2), m, [OAK, 0.95, 31]); F.geo(box(0.012 * s, 0.100 * s, 0.046 * s, 0.004 * s), m, [BRASS]); F.lathe([[0, 0], [0.011 * s, 0], [0.011 * s, 0.050 * s], [0, 0.050 * s]], m.clone().multiply(T(0, 0, -0.025 * s, Math.PI / 2)), [BRASS], 8); };

export function hullGeo() {
  const F = new Form(), k = fine(), US = span(N(30)), out = p => _d.set(p.x, p.y - 0.34, 0), NP = 9, TH = 0.027, gain = u => TH * (1 - 0.88 * smooth(0.70, 0.97, u));
  // ----- nine planks on each side, each one lapped over the one below -----
  for (const s of [1, -1]) for (let i = 0; i < NP; i++) {
    const a = i / NP, b = Math.min(1, (i + 1) / NP + 0.01), wet = (u, y) => lerp(0.72, 1, smooth(-0.5, 0.0, y)), Q = [0, 0.5, 0.76, 0.90, 1], D = i < NP - 1 ? [1, 1.04, 0.98, 0.16, 0.16] : [1, 1, 1, 0.7, 0.6];
    F.grid(US, k > 0.6 ? Q : [0, 0.76, 0.90], (u, q) => skin(u, s * lerp(a, b, q), gain(u) * (1 - q) + 0.001), (u, q, p) => [PLANK, wet(u, p.y) * D[Q.indexOf(q)], i], { out }); if (i) F.grid(US, [0, 1], (u, q) => skin(u, s * a, gain(u) * q), [PLANK, 0.42, i], { out: () => _d.set(0, -1, 0) });
  }
  // ----- the backbone: keel and stem in one sweep of oak, a brass band on its face -----
  { const P = []; for (const u of [0.0, 0.1, 0.2, 0.35, 0.5, 0.65, 0.76, 0.84, 0.9, 0.94, 0.97, 0.99]) { const q = skin(u, 0); P.push(q); } P.push(V3(0, 0.55, 2.512), V3(0, 0.63, 2.512), V3(0, 0.69, 2.482), V3(0, 0.715, 2.440)); const cv = new THREE.CatmullRomCurve3(P, false, 'centripetal'), n = N(46), X = V3(1, 0, 0), path = span(n).map(t => { const p = cv.getPointAt(t), g = cv.getTangentAt(t); return { p, x: X, y: V3().crossVectors(g, X).normalize(), k: 1 - 0.55 * smooth(0.95, 1, t) }; }); for (const q of path) if (q.y.y > 0 && q.p.z < 2) q.y.negate(); for (let i = 1; i < path.length; i++) if (path[i].y.dot(path[i - 1].y) < 0) path[i].y.negate();
    F.loft(path, [[-0.030, -0.035], [0.030, -0.035], [0.030, 0.034], [0.018, 0.054], [-0.018, 0.054], [-0.030, 0.034]], [OAK, 0.92, 21], true); F.loft(path.slice(Math.round(n * 0.62), -1), [[-0.011, 0.052], [0.011, 0.052], [0.008, 0.062], [-0.008, 0.062]], [BRASS], true); }
  // ----- the transom, a fashion piece round it, the rudder on its pintles -----
  { const S = sec(0), rim = t => { if (t < 0.72) return skin(0, lerp(-1, 1, t / 0.72)); const q = (t - 0.72) / 0.28, x = lerp(1, -1, q) * S.w, y = S.top + 0.05 * (1 - (x / S.w) ** 2) + 0.012; return V3(x, y, S.z - S.r * (y - S.keel)); }, mid = V3(0, 0.12, S.z - S.r * (0.12 - S.keel)); F.grid([0.001, 0.5, 0.84, 1], [...span(N(34), 0, 0.72), ...span(7, 0.76, 1)], (q, t) => mid.clone().lerp(rim(t), q).add(V3(0, 0, -0.012)), (q, t, p) => [TRANSOM, lerp(0.95, 0.8, smooth(-0.05, -0.3, p.y)), 24, p.x, p.y, (1 - q) * 0.32], { out: () => _d.set(0, 0, -1) });
    const R = span(N(30)).map(t => { const v = lerp(-1, 1, t), p = skin(0, v), g = skin(0, Math.min(1, v + 0.02)).sub(skin(0, Math.max(-1, v - 0.02))).normalize(); return { p, x: V3(g.y, -g.x, 0).normalize(), y: V3(0, 0, -1) }; }); F.loft(R, [[-0.034, -0.02], [0.022, -0.02], [0.024, 0.018], [0.014, 0.028], [-0.026, 0.028], [-0.034, 0.020]], [OAK, 1, 22]);
    const za = y => S.z - S.r * (y - S.keel) - 0.05, H = [[0.44, 0.075], [0.30, 0.085], [0.12, 0.12], [-0.10, 0.20], [-0.30, 0.27], [-0.46, 0.26], [-0.52, 0.17]], path = H.map(([y, w]) => ({ p: V3(0, y, za(y)), x: V3(1, 0, 0), y: V3(0, 0, -1), w })); // the blade grows wider towards its foot
    for (const s of [1, -1]) F.grid(span(6), [0, 0.12, 0.6, 1], (t, q) => { const h = path[Math.round(t * 6)], e = [0.55, 1, 0.8, 0.12][[0, 0.12, 0.6, 1].indexOf(q)]; return V3(s * 0.021 * e, h.p.y, h.p.z - q * h.w); }, [OAK, 0.95, 26], { out: () => _d.set(s, 0, 0) }); F.grid(span(6), [0, 1], (t, q) => { const h = path[Math.round(t * 6)]; return V3(lerp(-1, 1, q) * 0.0026, h.p.y, h.p.z - h.w); }, [OAK, 0.8, 26], { out: () => _d.set(0, 0, -1) }); F.geo(box(0.062, 0.075, 0.115, 0.012), T(0, 0.455, za(0.45) - 0.03), [OAK, 1, 27]);
    for (const y of [0.22, -0.12]) { F.geo(box(0.056, 0.026, 0.17, 0.006), T(0, y, za(y) - 0.045, 0.06), [BRASS]); F.lathe([[0, -0.03], [0.012, -0.028], [0.012, 0.028], [0, 0.034]], T(0, y, za(y) + 0.012), [BRASS], 8); }
    // a curved tiller of ash, bound with cord where the hand holds it
    const tl = [V3(0, 0.468, za(0.45) - 0.02), V3(0.05, 0.505, -1.98), V3(0.24, 0.47, -1.66), V3(0.345, 0.40, -1.30)]; F.tube(tl, u => lerp(0.021, 0.0125, u), [OAK, 1, 28], { sides: 7, steps: N(14), cap: true }); const tc = new THREE.CatmullRomCurve3(tl, false, 'centripetal'); F.tube(span(6, 0.78, 0.94).map(t => tc.getPointAt(t)), 0.0165, [ROPE, 1, 1], { sides: 7 }); }
  // ----- the deck: planks bent along the rail, a margin of cedar, a king plank in the middle -----
  { const ring = [...span(N(34)), ...[0, 0.004, 0.014, 0.034, 0.07, 0.13].flatMap(q => [uOf(PIT.z - PIT.l * (1 - q)), uOf(PIT.z + PIT.l * (1 - q))])].sort((a, b) => a - b), zd = S => S.z - S.r * (S.top - S.keel); for (const s of [1, -1]) F.grid(ring, k > 0.6 ? [0, 0.35, 0.7, 0.94, 1] : [0, 0.6, 1], (u, v) => { const S = sec(u), z = zd(S), x = lerp(Math.min(pit(z), S.w), S.w, v); return V3(s * x, deckY(S, x), z); }, (u, v, p) => { const S = sec(u), e = S.w - Math.abs(p.x), h = pit(p.z), lee = h > 0 ? lerp(0.62, 1, clamp((Math.abs(p.x) - h) * 9)) : 1; return [DECK, lerp(0.70, 1, clamp(e * 12)) * lee, 0, p.z, e, h > 0 ? -5 : p.x]; }, { out: () => _d.set(0, 1, 0) }); }
  { const S = sec(0.965); F.geo(box(0.105, 0.05, 0.26, 0.012), T(0, S.top + 0.018, S.z + 0.02, -0.33), [OAK, 0.95, 36]); } // the breast hook that ties both sides to the stem
  // ----- the rail and the rubbing strake below it -----
  for (const s of [1, -1]) {
    const R = [...span(N(36), 0, 0.955), 0.970, 0.982, 0.991, 0.999].map(u => { const p = skin(u, s), q = skin(Math.min(1, u + 0.01), s).sub(skin(Math.max(0, u - 0.01), s)).setY(0).normalize(); return { p: p.add(V3(0, -0.006, 0)), x: V3(q.z * s, 0, -q.x * s).normalize(), y: V3(0, 1, 0), k: lerp(1, 0.62, smooth(0.85, 1, u)) }; }); F.loft(R, [[-0.050, 0], [0.034, 0], [0.043, 0.008], [0.043, 0.024], [0.034, 0.034], [-0.040, 0.036], [-0.050, 0.028]], [OAK, 1, 33], true);
    F.tube([...span(N(24), 0.002, 0.965), 0.982, 0.997].map(u => skin(u, s * 0.925, 0.020)), u => lerp(0.026, 0.017, smooth(0.8, 1, u)), [WORN, 0.95, 35], { sides: 7, steps: N(34), cap: true });
  }
  { const S = sec(0); F.loft(span(6, -1, 1).map(v => { const x = v * (S.w + 0.03), y = S.top + 0.05 * (1 - v * v) + 0.016; return { p: V3(x, y, S.z - S.r * (y - S.keel)), x: V3(0, 0, -1), y: V3(0, 1, 0) }; }), [[-0.046, 0], [0.036, 0], [0.042, 0.010], [0.042, 0.026], [0.032, 0.036], [-0.040, 0.036], [-0.046, 0.028]], [OAK, 1, 34], true); }
  // ----- the well: planked sides, bent ribs, floor boards, a coaming, and a leather roll where one leans back -----
  { const n = N(52), wall = (t, v, i = 0) => { const [x, z] = loop(t), S = sec(uOf(z)), q = (1 - 0.10 * smooth(0.5, 1, v)) * (1 - i); return V3(x * q, lerp(deckY(S, x), FLOOR, v), PIT.z + (z - PIT.z) * q); }, dir = p => _d.set(-p.x, 0, PIT.z - p.z); F.grid(span(n), [0, 0.2, 0.5, 0.85, 1], (t, v) => wall(t, v), (t, v) => [OAK, lerp(0.80, 0.30, v), 40 + Math.floor(v * 4)], { wrap: false, out: dir });
    for (let i = 0; i < 18; i++) { const t = (i + 0.5) / 18, c = V3(...[loop(t)].map(([x, z]) => [-x, 0, PIT.z - z])[0]).normalize(), x = V3(c.z, 0, -c.x); F.loft(span(4).map(v => ({ p: wall(t, v), x, y: c })), [[-0.016, -0.01], [-0.014, 0.018], [0.014, 0.018], [0.016, -0.01]], v => [OAK, lerp(0.75, 0.32, v), 45 + i % 3]); }
    F.grid(span(N(18), -0.905, 0.905), span(4, -1, 1), (u, v) => { const z = PIT.z + u * PIT.l; return V3(v * pit(z) * 0.93, FLOOR + 0.004, z); }, (u, v, p) => [DECK, 0.42 - 0.14 * Math.abs(v), 1, p.z, p.x + 2.3, -5], { out: () => _d.set(0, 1, 0) });
    const rim = (t, h = 0) => { const [x, z] = loop(t), [x1, z1] = loop(t + 0.004), [x0, z0] = loop(t - 0.004), g = V3(x1 - x0, 0, z1 - z0).normalize(); return { p: V3(x, deckY(sec(uOf(z)), x) - 0.012 + h, z), x: V3(g.z, 0, -g.x), y: V3(0, 1, 0) }; }, W = []; for (const t of span(n)) W.push(rim(t)); F.loft(W, [[-0.020, -0.02], [0.022, -0.02], [0.020, 0.080], [0.010, 0.094], [-0.008, 0.094], [-0.018, 0.082]], (t, j) => [OAK, j === 0 ? 0.5 : j === 1 ? 0.88 : 1, 37]);
    const roll = span(N(40), 0.525, 0.975).map(t => { const r = rim(t); return r.p.add(V3(0, 0.106, 0)).addScaledVector(r.x, -0.004); }); F.tube(roll, u => 0.040 * Math.pow(Math.sin(Math.PI * clamp(u * 0.94 + 0.03)), 0.28) * (1 - 0.13 * Math.pow(Math.abs(Math.cos(u * Math.PI * 11)), 12)), u => [LEATHER, 1 - 0.45 * Math.pow(Math.abs(Math.cos(u * Math.PI * 11)), 12)], { sides: N(9), steps: N(64, Math.max(k, 0.6)), cap: true });
    F.geo(box(0.70, 0.12, 0.40, 0.045, 2), T(0, 0.045, -1.60, 0.05), p => [LEATHER, lerp(0.55, 0.85, smooth(0, 0.1, p.y))]); F.geo(box(0.74, 0.22, 0.36, 0.012), T(0, -0.13, -1.62), [OAK, 0.5, 48]); for (const s of [-1, 1]) F.lathe([[0.012, 0], [0.010, 0.006], [0, 0.009]], T(s * 0.2, 0.055, -1.395, Math.PI / 2), [BRASS, 0.8], 7); }
  // ----- brass: the horse and its block, cleats, chain plates, the compass, the foot of the lantern -----
  { const S = sec(uOf(HORSE.z)), y = deckY(S, 0.3) - 0.01; F.tube([V3(-0.34, y, HORSE.z), V3(-0.335, HORSE.y - 0.01, HORSE.z), V3(-0.27, HORSE.y, HORSE.z), V3(0, HORSE.y + 0.004, HORSE.z), V3(0.27, HORSE.y, HORSE.z), V3(0.335, HORSE.y - 0.01, HORSE.z), V3(0.34, y, HORSE.z)], 0.0095, [BRASS], { sides: 6, steps: N(20) }); for (const s of [-1, 1]) F.lathe([[0.03, 0], [0.028, 0.006], [0.014, 0.012]], T(s * 0.34, y, HORSE.z), [BRASS], 9);
    for (const [x, z, a] of [[0.45, 1.42, 1.25], [-0.45, 1.42, -1.25], [0.62, -1.72, 1.5], [-0.62, -1.72, -1.5]]) cleat(F, T(x, deckY(sec(uOf(z)), x) - 0.004, z, 0, a));
    for (const s of [-1, 1]) { const f = LEG(s)[0]; F.lathe([[0.062, 0], [0.060, 0.010], [0.046, 0.016], [0.044, 0.075], [0.048, 0.082], [0.040, 0.086]], T(f.x, f.y - 0.035, f.z, 0, 0, -s * -0.03), [BRASS], N(12)); F.geo(box(0.006, 0.17, 0.034, 0.002), T(s * 0.893, 0.075, 0.30, 0, 0, s * 0.02), [BRASS]); F.lathe([[0.0, -0.008], [0.024, -0.008], [0.027, 0], [0.024, 0.008], [0, 0.008]], T(s * 0.872, 0.215, 0.30, 0, 0, Math.PI / 2), [OAK, 0.9, 30], 12); // the bronze shoes that hold the foils
      const p = [0.835, -0.075, 0.18]; F.geo(box(0.05, 0.11, 0.50, 0.020, 1), T(s * p[0], p[1], p[2], 0, 0, s * 0.30), [BRASS, 0.85]); for (const z of [-0.20, 0.20]) F.lathe([[0.013, 0], [0.011, 0.007], [0, 0.010]], T(s * 0.868, p[1] + 0.012, p[2] + z, 0, 0, -s * 1.27), [BRASS], 7); }
    const cz = 0.44, cy = deckY(sec(uOf(cz)), 0); F.lathe([[0.088, 0], [0.086, 0.012], [0.070, 0.020], [0.066, 0.060], [0.078, 0.068], [0.080, 0.080], [0.070, 0.086], [0.066, 0.080]], T(0, cy - 0.004, cz, -0.10), [BRASS], N(15)); F.lathe([[0.066, 0.078], [0.048, 0.094], [0.024, 0.102], [0, 0.104]], T(0, cy - 0.004, cz, -0.10), [BLADE, 0.55], N(15));
    const B = sec(uOf(BOW.z)), by = deckY(B, 0); BOW.y = by + 0.235; F.lathe([[0.125, 0], [0.122, 0.012], [0.080, 0.022], [0.046, 0.036], [0.030, 0.070], [0.036, 0.085], [0.026, 0.100], [0.022, 0.150], [0.034, 0.172], [0.060, 0.186], [0.128, 0.214], [0.150, 0.226], [0.150, 0.238], [0.136, 0.241], [0, 0.235]], T(0, by - 0.006, BOW.z), [BRASS], N(20)); for (let i = 0; i < 4; i++) { const a = (i + 0.5) * TAU / 4; F.lathe([[0.010, 0], [0.008, 0.006], [0, 0.009]], T(Math.cos(a) * 0.102, by + 0.008, BOW.z + Math.sin(a) * 0.102), [BRASS], 6); } }
  // ----- two legs of bent ash become the mast ; cord where they are bound, hoops that carry the sail -----
  for (const s of [1, -1]) { const L = LEG(s), cv = new THREE.CatmullRomCurve3(L, false, 'centripetal'); F.tube(L, u => lerp(0.034, 0.027, u) + 0.006 * Math.sin(Math.PI * u), [OAK, 1, 51], { sides: N(9), steps: N(26) }); for (const [a, b] of [[0.30, 0.34], [0.62, 0.66], [0.90, 0.985]]) F.tube(span(4, a, b).map(t => cv.getPointAt(t)), u => lerp(0.0425, 0.0405, u) - (a > 0.8 ? 0.006 : 0), [ROPE, 1, 1], { sides: N(9), steps: 4 }); }
  F.tube(MAST, u => lerp(0.036, 0.017, u * u), [OAK, 1, 53], { sides: N(10), steps: N(26) }); F.lathe([[0.041, -0.05], [0.055, -0.045], [0.057, -0.03], [0.045, -0.022], [0.045, 0.03], [0.054, 0.036], [0.052, 0.05], [0.037, 0.055]], T(0, 1.80, 0.17), [BRASS], N(12)); F.lathe([[0.016, 0], [0.030, 0.012], [0.034, 0.030], [0.024, 0.048], [0, 0.056]], T(0, 4.60, -0.31, -0.3), [BRASS], N(12)); F.lathe([[0.034, -0.012], [0.040, 0], [0.034, 0.012]], T(0, 3.93, -0.075, -0.2), [BRASS], N(12));
  const q = V3(); for (let i = 0; i < 7; i++) { const t = MAST.getUtoTmapping(0.075 + i * 0.094, null); MAST.getPoint(t, q); const g = new THREE.TorusGeometry(0.052, 0.0065, 4, N(14)).rotateX(Math.PI / 2 - 0.15); F.geo(g, T(q.x, q.y, q.z - 0.012), [OAK, 1.1, 55]); }
  // ----- what does not move of the rigging: the forestay, two shrouds with their deadeyes, a tidy coil on the foredeck -----
  { const top = MAST.getPoint(0.90), hd = MAST.getPoint(0.76); F.tube([top, V3(0, 2.66, 0.99), V3(0, 0.70, 2.44)], 0.0085, [ROPE, 1, 2], { sides: 5, steps: N(14) }); for (const s of [-1, 1]) { F.tube([hd, V3(s * 0.44, 1.98, 0.13), V3(s * 0.86, 0.42, 0.295)], 0.0085, [ROPE, 1, 2], { sides: 5, steps: N(12) }); F.lathe([[0, -0.008], [0.024, -0.008], [0.027, 0], [0.024, 0.008], [0, 0.008]], T(s * 0.862, 0.40, 0.296, 0, 0, Math.PI / 2 + s * 0.2), [OAK, 0.9, 30], 12); for (const d of [-0.014, 0, 0.014]) F.tube([V3(s * 0.863, 0.40, 0.296 + d), V3(s * 0.872, 0.215, 0.30 + d)], 0.0042, [ROPE, 1, 0], { sides: 4, steps: 2 }); F.tube([V3(s * 0.045, 1.86, 0.12), V3(s * 0.050, 2.9, 0.085), V3(s * 0.030, 4.50, -0.27)], 0.0065, [ROPE, 0.95, 0], { sides: 4, steps: N(10) }); }
    const c = [], y0 = deckY(sec(uOf(0.92)), 0.42) + 0.010, n = 5.2; for (let i = 0; i <= 60; i++) { const t = i / 60, a = t * n * TAU, r = 0.036 + t * 0.150; c.push(V3(-0.42 + Math.cos(a) * r, y0 - Math.abs(Math.cos(a) * r) * 0.02 + (Math.sin(a * 0.5) > 0.96 ? 0.004 : 0), 0.92 + Math.sin(a) * r)); } c.push(V3(-0.30, y0, 1.13), V3(-0.40, y0 + 0.02, 1.38), V3(-0.45, y0 + 0.10, 1.42)); F.tube(new THREE.CatmullRomCurve3(c), 0.0145, [ROPE, 0.97, 0], { sides: 4, steps: Math.round(96 * Math.max(k, 0.6)) }); }
  return F.build();
}

/** a foil: one blade of dark forged steel that leaves the hull, dips to the water and lifts its tip like a wing. Root at the origin, tip towards +x (or -x for the other side) */
export function foilGeo(side = 1) {
  const F = new Form(), cv = new THREE.CatmullRomCurve3([V3(0, 0, 0), V3(0.52, -0.33, -0.05), V3(1.02, -0.60, -0.12), V3(1.42, -0.62, -0.20), V3(1.78, -0.26, -0.28), V3(2.05, 0.46, -0.34)], false, 'centripetal'), n = N(30), S = span(n).map(t => ({ p: cv.getPointAt(t), g: cv.getTangentAt(t) })), chord = t => lerp(0.36, 0.20, smooth(0, 0.7, t)) * Math.pow(Math.max(0.02, 1 - Math.pow(t, 6)), 0.6), sec = [[0.5, 0], [0.42, 0.30], [0.25, 0.48], [0, 0.5], [-0.28, 0.28], [-0.5, 0.02], [-0.28, -0.16], [0, -0.26], [0.25, -0.26], [0.42, -0.18], [0.5, 0]];
  F.grid(span(n), span(sec.length - 1), (t, v) => { const q = S[Math.round(t * n)], w = chord(t), [a, b] = sec[Math.round(v * (sec.length - 1))], th = 0.012 + w * 0.105, nx = -q.g.y, ny = q.g.x, l = Math.hypot(nx, ny) || 1; return V3((q.p.x + nx / l * b * th * 1.6) * side, q.p.y + ny / l * b * th * 1.6, q.p.z + a * w); }, (t, v, p) => { const w = chord(t), a = sec[Math.round(v * (sec.length - 1))][0]; return [BLADE, 1, side > 0 ? 3 : 8, t * 2.6, (a + 0.5) * w, 0]; }, { wrap: true, out: (p, t, v) => { const q = S[Math.round(t * n)], b = sec[Math.round(v * (sec.length - 1))]; return _d.set(-q.g.y * b[1] * side, q.g.x * b[1], b[0] * 0.3); } });
  // a rib of bronze where the blade is riveted to its arm
  for (const t of [0.12, 0.50]) { const i = Math.round(t * n), q = S[i], w = chord(t); F.geo(box(0.026, 0.036 + w * 0.10, w * 0.84, 0.008), new THREE.Matrix4().compose(V3(q.p.x * side, q.p.y, q.p.z + 0.01), new THREE.Quaternion().setFromAxisAngle(V3(0, 0, 1), Math.atan2(q.g.y, q.g.x) * side), V3(1, 1, 1)), [BRASS, 0.9]); }
  return F.build();
}

let shared = null;
/** the same matter for everything else that floats or flies: mailboxes, crates, hoops, other boats */
const plain = () => boatMat({ uHullLow: { value: C('#a5703c') }, uHullLine: { value: C('#c9a052') }, uHullUp: { value: C('#e2d8c2') }, uHullOak: { value: 0 } });
export const thingMat = () => shared ||= plain();
/** the same, with a little light of its own: letters must be found in the shade too */
export const litMat = () => { const m = plain(); m.emissive.set('#8d7650'); m.emissiveIntensity = 0.42; return m; };
