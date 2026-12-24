// The railway of the forks: a line on trestles that leaves the gorge, crosses the open sea around the archipelago and comes back
// towards the sunset. This file only knows about ground and wood: the line itself (Course), its rails, bridges, cliffs, tunnels and trees.
// Everything is written in world coordinates, in slices of 50 metres that are built little by little and shown only when they are near.
import { THREE, PAL, Builder, G, xf, KIND, rope, banner, glow } from '../core/kit.js';
import { surface } from '../core/surface.js';
import { patch, uniforms, SKY_GLSL } from '../core/env.js';
import { clamp, lerp, smooth, noise2, noise3, rng } from '../core/noise.js';
import { PAINT, rockAttrs, stackGeo, archGeo, boulders, mergeRocks, FINE } from '../world_terrain.js';
import { plantGeo } from '../world_flora.js';
import { leafMat, groundMat, noiseTex } from '../world_mat.js';
import { heightAt } from '../world.js';

const TAU = Math.PI * 2, V = (x, y, z) => new THREE.Vector3(x, y, z), C = h => new THREE.Color(h);
export const SLICE = 50, HALF = 0.62; // length of a slice, half gauge
const ease = u => { u = clamp(u); return u * u * (3 - 2 * u); };

// ---------- the line ----------
/**
 * legs: [{ len, y (height at the end), free (may bend), turn (radians of the S bend), hump, humps }]. The line stays on a ring of radius R
 * around the archipelago, anticlockwise seen from the sky, so that the islands are always on the left.
 */
export class Course {
  constructor(legs, { phi = -2.32, r = 236, y = 12, R = 322 } = {}) {
    const L = Math.ceil(legs.reduce((a, l) => a + l.len, 0)) + 1, F = () => new Float32Array(L + 1); Object.assign(this, { L, X: F(), Y: F(), Z: F(), H: F(), K: F(), B: F() });
    let x = Math.cos(phi) * r, z = Math.sin(phi) * r, h = phi - Math.PI / 2, k = 0, i = 0, s0 = 0, y0 = y;
    for (let s = 0; s <= L; s++) {
      while (i < legs.length - 1 && s - s0 >= legs[i].len) { s0 += legs[i].len; y0 = legs[i].y ?? y0; i++; } const l = legs[i], u = clamp((s - s0) / l.len), y1 = l.y ?? y0;
      let want = 0; if (l.free) { const p = Math.atan2(z, x), hd = p - Math.PI / 2 + clamp((R - Math.hypot(x, z)) * 0.012, -0.5, 0.5); let d = hd - h; d = Math.atan2(Math.sin(d), Math.cos(d)); want = clamp(d * 0.05, -0.016, 0.016) + (l.turn || 0) * Math.PI / l.len * Math.sin(TAU * u); }
      k += (clamp(want, -0.042, 0.042) - k) * (l.free ? 0.22 : 0.3); h += k; x += Math.cos(h); z += Math.sin(h);
      this.X[s] = x; this.Z[s] = z; this.H[s] = h; this.K[s] = k; this.Y[s] = lerp(y0, y1, ease(u)) + (l.hump || 0) * Math.sin(Math.PI * (l.humps || 1) * u) ** 2;
    }
    for (let s = 0; s <= L; s++) { let a = 0, n = 0; for (let j = -5; j <= 5; j++) if (this.K[s + j] !== undefined) { a += this.K[s + j]; n++; } this.B[s] = clamp(a / n * 13, -0.46, 0.46); }
  }
  /** everything about one point of the line: p (centre of the rails), f, r, u = forward, right, up */
  at(s, o = {}) {
    s = clamp(s, 0, this.L - 1.01); const i = Math.floor(s), f = s - i, m = A => A[i] + (A[i + 1] - A[i]) * f; (o.p ||= V()).set(m(this.X), m(this.Y), m(this.Z)); const h = m(this.H), b = m(this.B), dy = this.slope(s), l = 1 / Math.hypot(1, dy), ch = Math.cos(h), sh = Math.sin(h), cb = Math.cos(b), sb = Math.sin(b);
    (o.f ||= V()).set(ch * l, dy * l, sh * l); (o.u ||= V()).set(-ch * dy * l, l, -sh * dy * l); (o.r ||= V()).set(-sh, 0, ch); const ux = o.u.x, uy = o.u.y, uz = o.u.z; o.u.multiplyScalar(cb).addScaledVector(o.r, sb); o.r.multiplyScalar(cb); o.r.x -= ux * sb; o.r.y -= uy * sb; o.r.z -= uz * sb; o.h = h; o.k = m(this.K); o.b = b; o.dy = dy; return o;
  }
  slope(s) { s = clamp(s, 1, this.L - 2); const i = Math.floor(s), f = s - i, d = j => (this.Y[Math.min(this.L, j + 1)] - this.Y[Math.max(0, j - 1)]) / 2; return d(i) + (d(i + 1) - d(i)) * f; }
  y(s) { s = clamp(s, 0, this.L - 1.01); const i = Math.floor(s); return this.Y[i] + (this.Y[i + 1] - this.Y[i]) * (s - i); }
  /** a point beside the line: o metres to the right, h above the rails (level: upright, whatever the bank) */
  side(s, o, h = 0, level = false, out = V()) { const q = this.at(s, this._q ||= {}); if (level) return out.set(q.p.x - Math.sin(q.h) * o, q.p.y + h, q.p.z + Math.cos(q.h) * o); return out.copy(q.p).addScaledVector(q.r, o).addScaledVector(q.u, h); }
}

/** how far each branch of a fork is from the middle, u = 0..1 along the fork. The branch that wins comes back, the others leave for good */
export const spread = (lane, u, back) => { const a = ease(u / 0.42); return lane * (back ? a * (1 - ease((u - 0.6) / 0.4)) : a * (1 + 0.55 * ease((u - 0.42) / 0.4))); };

// ---------- quick boxes, straight into arrays ----------
const GRAIN = new Set([KIND.wood, KIND.rope]); const FACES = [[0, 1, 2, 1], [0, 1, 2, -1], [1, 2, 0, 1], [1, 2, 0, -1], [2, 0, 1, 1], [2, 0, 1, -1]];
export class Slab {
  constructor(seed = 1) { this.p = []; this.n = []; this.c = []; this.S = []; this.U = []; this.i = []; this.q = seed; }
  /** c: centre; X, Y, Z: unit axes; h: half sizes; skip: bits of the faces left out (1 +Z, 2 -Z, 4 +X, 8 -X, 16 +Y, 32 -Y) */
  box(c, X, Y, Z, hx, hy, hz, col, kind = KIND.wood, skip = 0) {
    const A = [X, Y, Z], h = [hx, hy, hz], W = (X.y * Y.z - X.z * Y.y) * Z.x + (X.z * Y.x - X.x * Y.z) * Z.y + (X.x * Y.y - X.y * Y.x) * Z.z < 0 ? -1 : 1, sd = (this.q = (this.q * 73 + 41) % 251), { p, n, c: cc, S, U, i } = this;
    for (let f = 0; f < 6; f++) { if (skip >> f & 1) continue; const [a, b, w, s] = FACES[f], u = A[a], v = A[b], m = A[w], hu = h[a], hv = h[b], hw = h[w] * s, base = p.length / 3, sw = GRAIN.has(kind) && hv > hu;
      for (const [q, r] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { p.push(c.x + u.x * hu * q + v.x * hv * r + m.x * hw, c.y + u.y * hu * q + v.y * hv * r + m.y * hw, c.z + u.z * hu * q + v.z * hv * r + m.z * hw); n.push(m.x * s, m.y * s, m.z * s); cc.push(col.r, col.g, col.b); S.push(kind, sd, 0, 2); if (sw) U.push(r * hv, q * hu, hv, hu); else U.push(q * hu, r * hv, hu, hv); }
      if (s * W > 0) i.push(base, base + 1, base + 2, base, base + 2, base + 3); else i.push(base, base + 2, base + 1, base, base + 3, base + 2); }
  }
  /** a beam between two points */
  bar(a, b, w, t, col, kind = KIND.wood, up = Y1) { _z.subVectors(b, a); const l = _z.length(); if (l < 1e-3) return; _z.divideScalar(l); _x.crossVectors(up, _z); if (_x.lengthSq() < 1e-4) _x.set(1, 0, 0); _x.normalize(); _y.crossVectors(_z, _x); this.box(_c.copy(a).lerp(b, 0.5), _x, _y, _z, w / 2, t / 2, l / 2, col, kind); }
  build(mat) { if (!this.p.length) return null; const g = new THREE.BufferGeometry(), F = (n, a, k) => g.setAttribute(n, new THREE.BufferAttribute(new Float32Array(a), k)); F('position', this.p, 3); F('normal', this.n, 3); F('color', this.c, 3); F('aU', this.U, 4); g.setAttribute('aS', new THREE.BufferAttribute(new Uint8Array(this.S), 4)); g.setIndex(this.i); g.computeBoundingSphere(); const m = new THREE.Mesh(g, mat || timberMat()); m.castShadow = m.receiveShadow = true; m.matrixAutoUpdate = false; return m; }
}
const Y1 = V(0, 1, 0), _x = V(), _y = V(), _z = V(), _c = V(), _a = V(), _b = V();
const RAIL = C('#c9c3d6'), TIE = [C('#8a5c46'), C('#7a4e3e'), C('#94664c')], POST = C('#7b4d3b'), BRACE = C('#63403a'), DARK = C('#4a4566');

/** lights of the line: one material of its own, so that a black-out can turn them down */
let gl = null; export const lineGlow = () => gl ||= patch(new THREE.MeshBasicMaterial({ vertexColors: true }), { rim: 0, key: 'rail' });

/** rails, sleepers and trestle between s0 and s1. off(s): distance from the middle. Returns nothing: writes in b (Slab) and gw (Slab of lights) */
export function track(b, gw, C0, s0, s1, off = null, { fine = 1, line = '#3f7bff', posts = true, ground = heightAt } = {}) {
  const q = {}, F = V(), R = V(), P = V(), prev = { l: V(), r: V(), on: false }, step = 2, lc = C(line).multiplyScalar(1.5), o = s => off ? off(s) : 0;
  const pose = s => { C0.at(s, q); const d = off ? (o(s + 0.5) - o(s - 0.5)) : 0; P.copy(q.p).addScaledVector(q.r, o(s)); F.copy(q.f).addScaledVector(q.r, d).normalize(); R.crossVectors(F, q.u).normalize(); };
  for (let s = s0; s <= s1 + 0.01; s += step) { const e = Math.min(s, s1); pose(e); const l = V().copy(P).addScaledVector(R, -HALF), r = V().copy(P).addScaledVector(R, HALF), m = V().copy(P).addScaledVector(q.u, -0.1);
    if (prev.on) { for (const [a, c] of [[prev.l, l], [prev.r, r]]) { _z.subVectors(c, a); const n = _z.length(); if (n < 0.01) continue; _z.divideScalar(n); _x.crossVectors(q.u, _z).normalize(); _y.crossVectors(_z, _x); b.box(_c.copy(a).lerp(c, 0.5), _x, _y, _z, 0.055, 0.075, n / 2 + 0.03, RAIL, KIND.metal, 3 | 32); } if (gw) { _z.subVectors(m, prev.m); const n = _z.length(); _z.divideScalar(n || 1); _x.crossVectors(q.u, _z).normalize(); _y.crossVectors(_z, _x); gw.box(_c.copy(m).lerp(prev.m, 0.5), _x, _y, _z, 0.07, 0.03, n / 2 + 0.02, lc, 0, 3 | 32); } }
    prev.l = l; prev.r = r; prev.m = m; prev.on = true; }
  const gap = fine ? 1 : 1.6; for (let s = Math.ceil(s0 / gap) * gap; s < s1; s += gap) { pose(s); b.box(_c.copy(P).addScaledVector(q.u, -0.17), R, q.u, F, 1.12 + 0.08 * Math.sin(s * 7.3), 0.075, 0.2, TIE[Math.floor(s * 1.7) % 3], KIND.wood, 32); }
  if (!posts) return; let last = null; const gap2 = fine ? 7 : 10;
  for (let s = Math.ceil(s0 / gap2) * gap2; s < s1 + gap2; s += gap2) { const e = Math.min(s, s1); pose(e); const y = Math.max(-2.5, ground(P.x, P.z, P.y)), top = P.y - 0.3, H = top - y, rx = -Math.sin(q.h), rz = Math.cos(q.h); if (H < 0.5) { last = null; continue; }
    const tl = V(P.x - rx * 0.95, top, P.z - rz * 0.95), tr = V(P.x + rx * 0.95, top, P.z + rz * 0.95), w = 0.95 + Math.min(2.2, H * 0.13), bl = V(P.x - rx * w, y, P.z - rz * w), br = V(P.x + rx * w, y, P.z + rz * w);
    b.bar(bl, tl, 0.3, 0.3, POST); b.bar(br, tr, 0.3, 0.3, POST); b.bar(_a.copy(tl).addScaledVector(_x.set(rx, 0, rz), -0.35).clone(), _b.copy(tr).addScaledVector(_x.set(rx, 0, rz), 0.35).clone(), 0.32, 0.3, BRACE);
    const at = (a, c, k) => V().lerpVectors(a, c, k); if (H > 2.4) { b.bar(at(bl, tl, 0.18), at(br, tr, 0.92), 0.16, 0.14, BRACE); if (fine) b.bar(at(br, tr, 0.18), at(bl, tl, 0.92), 0.16, 0.14, BRACE); }
    if (H > 7) b.bar(at(bl, tl, 0.5), at(br, tr, 0.5), 0.2, 0.2, POST); if (last) { b.bar(last.tl, tl, 0.2, 0.26, POST); b.bar(last.tr, tr, 0.2, 0.26, POST); if (fine && H > 4 && Math.floor(s / gap2) % 2) { b.bar(at(last.bl, last.tl, 0.45), at(bl, tl, 0.97), 0.13, 0.13, BRACE); b.bar(at(last.br, last.tr, 0.45), at(br, tr, 0.97), 0.13, 0.13, BRACE); } } last = { tl, tr, bl, br }; }
}

// ---------- the land ----------
/** the stone of the line: the red rock of the island, with the evening light that bounces between the walls and a warm edge. fill: 1, less in the storm */
export const fill = { value: 1 }; let gorge = null;
const gorgeMat = () => {
  if (gorge) return gorge; const m = groundMat({ ...PAINT.fourches, rock: ['#d98a62', '#9a5a72'] }), before = m.onBeforeCompile, key = m.customProgramCacheKey;
  m.onBeforeCompile = (sh, r) => { before.call(m, sh, r); sh.uniforms.uGorge = fill; sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uGorge;').replace('#include <opaque_fragment>', 'outgoingLight += diffuseColor.rgb * uGorge * (1.0 - 0.85 * smoothstep(0.10, 0.62, dot(outgoingLight, vec3(0.3, 0.5, 0.2)))) * mix(vec3(0.16, 0.13, 0.24), vec3(0.52, 0.31, 0.26), smoothstep(-4.0, 15.0, vTW.y)) + vec3(1.0, 0.50, 0.26) * uGorge * 0.30 * pow(1.0 - clamp(dot(normalize(vViewPosition), normal), 0.0, 1.0), 3.0) * smoothstep(2.0, 12.0, vTW.y);\n#include <opaque_fragment>'); }; m.customProgramCacheKey = () => 'gorge|' + key.call(m); return gorge = m;
};
/** wood, houses, carts: the same light bounces on them, so that nothing is a black shape in front of the sunset */
let timber = null; export const timberMat = () => timber ||= surface(patch(new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true }), { key: 'timber', uni: { uGorge: fill }, pars: 'uniform float uGorge;', extraFrag: 'outgoingLight += diffuseColor.rgb * uGorge * (1.0 - 0.7 * smoothstep(0.10, 0.62, dot(outgoingLight, vec3(0.3, 0.5, 0.2)))) * vec3(0.52, 0.36, 0.36);' }));
/** layers of the walls: a pale one here and there, as in a real canyon */
const BEDS = [[1.05, 0.98, 1.02], [1.36, 1.24, 1.14], [0.92, 0.86, 1], [1.24, 1.04, 0.96], [1.58, 1.46, 1.32], [1.08, 0.94, 1.06], [1.34, 1.12, 1]];
const beds = g => { const p = g.attributes.position, c = g.attributes.color; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), l = (y + 40 + noise2(x * 0.03, z * 0.03) * 3.4) / 1.9, a = BEDS[Math.floor(l) % 7]; c.setXYZ(i, c.getX(i) * a[0], c.getY(i) * a[1], c.getZ(i) * a[2]); } return g; };
/** falling water: clear green threads, white where it leaves the edge and where it lands. aF = (metres from the top, across 0..1, metres to the foot, speed) */
let fm = null; const fallMat = () => fm ||= new THREE.ShaderMaterial({ side: THREE.DoubleSide, transparent: true, depthWrite: false, uniforms: { ...uniforms, uNz: { value: noiseTex() } },
  vertexShader: 'attribute vec4 aF; varying vec4 vF; varying vec3 vP; void main(){ vF = aF; vec4 w = modelMatrix * vec4(position, 1.0); vP = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
  fragmentShader: `${SKY_GLSL}
    uniform sampler2D uNz; varying vec4 vF; varying vec3 vP;
    void main(){ float t = uTime * vF.w, x = vF.y; vec4 a = texture2D(uNz, vec2(x * 0.34, vF.x * 0.022 - t * 0.10)), b = texture2D(uNz, vec2(x * 1.05 + 0.3, vF.x * 0.030 - t * 0.17));
      float th = smoothstep(0.50, 0.74, a.r * 0.55 + b.g * 0.5), foam = max(smoothstep(1.5, 0.1, vF.x + (a.g - 0.5) * 1.6), smoothstep(4.6, 0.2, vF.z + (b.r - 0.5) * 4.0)), white = clamp(th * 0.55 + foam, 0.0, 1.0);
      float side = smoothstep(0.0, 0.22, x + (a.g - 0.5) * 0.26) * smoothstep(1.0, 0.78, x + (b.r - 0.5) * 0.26); vec3 c = mix(mix(vec3(0.10, 0.42, 0.50), vec3(0.26, 0.66, 0.70), a.b), vec3(0.90, 0.98, 1.0), white) * mix(vec3(0.82, 0.86, 1.0), uLow * 0.45 + 0.62, 0.45) * (1.0 - 0.42 * uNight); float al = side * mix(0.50, 0.93, white) * smoothstep(-0.6, 0.5, vF.z);
      vec3 V = cameraPosition - vP; float dist = length(V); V /= max(dist, 1e-4); float fa = 1.0 - exp(-pow(dist * uFog, 1.55)); c = mix(c, skyBase(normalize(vec3(-V.x, max(-V.y, 0.015), -V.z))), clamp(fa, 0.0, 1.0));
      gl_FragColor = vec4(c, al);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }` });
const grid = (rows, cols, at) => { const p = [], idx = []; for (let j = 0; j <= rows; j++) for (let i = 0; i <= cols; i++) { const v = at(j / rows, i / cols, j, i); p.push(v.x, v.y, v.z); } for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) { const a = j * (cols + 1) + i, b = a + 1, c = a + cols + 1, d = c + 1; if ((i + j) % 2) idx.push(a, c, b, b, c, d); else idx.push(a, c, d, a, d, b); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(idx); g.computeVertexNormals(); return g; };
/** turns the faces so that vertex i looks along (x, y, z) */
const face = (g, i, x, y, z) => { const n = g.attributes.normal; return n.getX(i) * x + n.getY(i) * y + n.getZ(i) * z < 0 ? flip(g) : g; };
const flip = g => { const I = g.index.array; for (let i = 0; i < I.length; i += 3) { const t = I[i]; I[i] = I[i + 1]; I[i + 1] = t; } g.computeVertexNormals(); return g; };
const lit = (g, y0, y1, o = {}) => rockAttrs(g, { cap: 0.95, shade: (x, y, z) => lerp(0.62, 1.32, smooth(y0, y1, y)) + noise2(y * 1.3, 3) * 0.08 + (y > 0 ? Math.sin(y * 2.3 + noise2(x * 0.08, z * 0.08) * 3) * 0.07 : 0), ...o });

/** where the face of a cliff stands: metres from the middle of the line, at height y above the sea. top: height of the edge */
const wall = (s, y, sd, w, top) => { const k = Math.pow(clamp((y + 3) / Math.max(0.5, top + 3)), 1 / 0.92), l = (y + noise2(s * 0.07, sd * 2) * 1.6) / 2.7, f = l - Math.floor(l), le = f > 0.72 ? (f - 0.72) / 0.28 : 0, st = noise2(y * 0.55 + sd * 9, 2) * 1.0 + noise2(y * 1.7, sd * 4) * 0.35 + (hash(Math.floor(l) * 7 + sd) - 0.5) * 1.1 + le * (hash(Math.floor(l + 1) * 7 + sd) - hash(Math.floor(l) * 7 + sd)) * 1.1; return Math.max(w - 0.5, w + 1.6 * (1 - k) + st + noise3(s * 0.16, y * 0.13, sd * 7) * 2.2 + (k > 0.86 ? (k - 0.86) * 5 : 0)); };
const hash = n => { const x = Math.sin(n * 127.1) * 43758.5453; return x - Math.floor(x); };
/** a cliff along the line. sd: side (-1, 1); clear(s): free width; tall(s): height above the rails, under -2 = nothing there */
function cliff(C0, s0, s1, sd, clear, tall) {
  const fine = FINE.level, rows = Math.round((s1 - s0) / (fine > 1 ? 1.35 : fine ? 2 : 3.4)), F = fine > 1 ? 18 : fine ? 11 : 7, P = 4, B = 3, N = F + P + B, out = V(); let any = false;
  const g = grid(rows, N, (a, b, j, i) => { const s = lerp(s0, s1, a), q = C0.y(s), w = clear(s), T = tall(s), H = Math.max(-3, q + T) , top = H; if (H > -2) any = true; let d, y;
    if (i <= F) { y = lerp(-3, top, Math.pow(i / F, 0.92)); d = wall(s, y, sd, w, top); }
    else if (i <= F + P) { const k = (i - F) / P; d = w + 1.4 + k * (9 + 3 * noise2(s * 0.05, sd)) + noise3(s * 0.1, k, sd) * 1.2; y = top + 0.5 * Math.sin(k * 3) + noise2(s * 0.13 + sd * 5, k * 2) * 1.1; }
    else { const k = (i - F - P) / B; d = w + 11 + k * 7 + noise3(s * 0.1, k * 2, sd * 3) * 2; y = lerp(top, -3.2, Math.pow(k, 0.7)); }
    return C0.side(s, sd * d, y - q, true, out); });
  if (!any) { g.dispose(); return null; } return lit(face(g, Math.floor(rows / 2) * (N + 1) + F + 2, 0, 1, 0), -2, 9);
}
/** a hill with the line running through it */
function hill(C0, s0, s1) {
  const fine = FINE.level, rows = Math.round((s1 - s0) / 2.2), n = fine ? 22 : 12, feet = fine ? 2 : 1, out = V(), RAD = 5.4, G0 = [];
  const inn = (s, a) => { const k = RAD * (1 + noise3(s * 0.22, Math.cos(a) * 1.7, Math.sin(a) * 1.7) * 0.16 + noise2(a * 3, 3) * 0.05); return C0.side(s, Math.cos(a) * k * 1.02, 1.3 + Math.sin(a) * k * 0.98, true, out); };
  const outer = (s, a, u) => { const e = ease(Math.min(u, 1 - u) * 5.5), R = lerp(RAD + 1.2, 15 + noise3(s * 0.06, a, 2) * 5, e), h = lerp(RAD + 1.4, 13 + noise2(s * 0.07, 6) * 4, e), c = Math.cos(a), d = Math.sin(a), st = noise2(d * h * 0.5, 4) * 1.1 + noise3(s * 0.2, c * 2, d * 2) * 1.5; return C0.side(s, c * (R + st) * (1 + 0.25 * (1 - Math.abs(d)) * e), 1.0 + d * (h + st * 0.6), true, out); };
  /** the vault, then its two walls down to the bottom of the sea: b = 0 and 1 are the feet */
  const full = (f, b, low, lean) => { const i = Math.round(b * n), k = Math.max(feet - i, i - n + feet, 0), p = f(lerp(low, Math.PI - low, clamp((i - feet) / (n - 2 * feet)))); if (k) { const t = k / feet, c = f.mid; p.x += (p.x - c.x) * lean * t; p.z += (p.z - c.z) * lean * t; p.y = lerp(p.y, -2.5, t); if (t < 1) { const q = noise3(p.x * 0.2, p.y * 0.3, p.z * 0.2) * 0.14; p.x += (p.x - c.x) * q; p.z += (p.z - c.z) * q; } } return p; };
  const line = s => C0.side(s, 0, 0, true).clone(), IN = (s, b) => { const f = a => inn(s, a); f.mid = line(s); return full(f, b, -0.42, 0.06); }, OUT = (s, b, u) => { const f = a => outer(s, a, u); f.mid = line(s); return full(f, b, -0.12, 0.16); };
  const mid = Math.floor(rows / 2) * (n + 1) + Math.floor(n / 2); G0.push(lit(face(grid(rows, n, (a, b) => IN(lerp(s0, s1, a), b)), mid, 0, -1, 0), -4, 12, { shade: () => 1 })); { const c = G0[0].attributes.color; for (let i = 0; i < c.count; i++) c.setXYZ(i, 2.1, 1.75, 1.95); }
  G0.push(lit(face(grid(rows, n, (a, b) => OUT(lerp(s0, s1, a), b, a)), mid, 0, 1, 0), -2, 12));
  for (const [s, u, f] of [[s0, 0, 1], [s1, 1, 0]]) { const g = grid(3, n, (a, b) => { const p = IN(s, b).clone(), q = OUT(s, b, u); const w = Math.sin(a * Math.PI) * 0.9 * (f ? -1 : 1), t = C0.at(s, C0._w ||= {}); return p.lerp(q, a).addScaledVector(t.f, w); }); const t = C0.at(s, {}), e = f ? -1 : 1; G0.push(lit(face(g, n + 1 + Math.floor(n / 2), t.f.x * e, t.f.y * e, t.f.z * e), -2, 10)); }
  return G0;
}

/** an arch whose rings were wound the other way shows its inside: turn it */
const outward = g => { const p = g.attributes.position, n = g.attributes.normal; let b = 0; for (let i = 1; i < p.count; i++) if (p.getY(i) > p.getY(b)) b = i; return n.getY(b) < 0 ? rockAttrs(flip(g), { cap: 0.85 }) : g; };
/** a crystal in three tones, one per pair of faces: a glowing thing that keeps its edges */
const CRYSTAL = [0, 1, 2].map(k => { const P = [], ring = (i, r, y) => [Math.cos(i / 6 * TAU) * r, y, Math.sin(i / 6 * TAU) * r], tri = (...v) => v.forEach(p => P.push(...p)); for (const i of [k, k + 3]) { const a = ring(i, 0.13, 0), b = ring(i + 1, 0.13, 0), c = ring(i, 0.19, 0.72), d = ring(i + 1, 0.19, 0.72); tri(a, c, b); tri(b, c, d); tri(c, [0, 1, 0], d); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.computeVertexNormals(); return g; });
export const ZONES = ['quay', 'gorge', 'tunnel', 'sea', 'dark', 'arches'];
/**
 * Builds the slices. zones: [{ s0, s1, type }]; forks: [{ s, len, lanes }]; pays: [{ s, side }].
 * Call next() to build one more slice, show(s) every frame.
 */
export class Line {
  constructor(parent, C0, { zones, forks = [], pays = [], seed = 1, level = 2 }) {
    Object.assign(this, { parent, C0, zones, forks, pays, level, seed }); this.list = []; this.n = Math.ceil((C0.L - 4) / SLICE); this.built = 0; this.gone = []; const wide = this.wide = new Float32Array(C0.L + 2).fill(5.7);
    for (const f of forks) for (let s = Math.max(0, f.s - 22 | 0); s < Math.min(C0.L, f.s + f.len + 12); s++) { const d = s < f.s ? 1 - (f.s - s) / 22 : s > f.s + f.len ? 1 - (s - f.s - f.len) / 12 : 1; wide[s] = Math.max(wide[s], lerp(5.7, 10.6, ease(d * 1.4))); }
  }
  zone(s) { return this.zones.find(z => s >= z.s0 && s < z.s1) || this.zones[this.zones.length - 1]; }
  clear(s) { return this.wide[clamp(Math.round(s), 0, this.C0.L)]; }
  get done() { return this.built >= this.n; }
  next() { if (this.done) return false; const g = this.slice(this.built); g.visible = false; this.parent.add(g); this.list[this.built++] = g; return true; }
  /** everything needed around s exists, and only that is drawn */
  show(s, ahead = 235, back = 45) { while (!this.done && this.built * SLICE < s + ahead) this.next(); for (let i = 0; i < this.built; i++) if (this.list[i]) this.list[i].visible = (i + 1) * SLICE > s - back && i * SLICE < s + ahead; }
  dispose() { this.parent.traverse(o => { if (o.isInstancedMesh) o.dispose(); else if (o.isMesh && o.userData.own) o.geometry.dispose(); }); }

  slice(i) {
    const { C0, level } = this, s0 = i * SLICE, s1 = Math.min(C0.L - 3, s0 + SLICE), g = new THREE.Group(), R = rng(this.seed * 131 + i * 17), b = new Slab(i + 3), w = new Slab(1), B = new Builder(i), rocks = [], trees = {}, own = m => { if (m) { m.userData.own = true; g.add(m); } return m; };
    // the rails: the middle line stops where a fork begins, unless one of its branches goes straight on
    let a = s0; const cut = this.forks.filter(f => f.s < s1 && f.s + f.len > s0); for (const f of cut) { if (f.s > a) track(b, w, C0, a, Math.min(f.s, s1), null, { fine: level }); a = Math.max(a, Math.min(s1, f.s + f.len)); } if (a < s1 - 0.5) track(b, w, C0, a, s1, null, { fine: level });
    for (const z of this.zones) { const u0 = Math.max(s0, z.s0), u1 = Math.min(s1, z.s1); if (u1 - u0 > 1) this[z.type]?.(z, u0, u1, { b, w, B, rocks, trees, R, g }); }
    for (const p of this.pays) if (p.s >= s0 && p.s < s1) this.crane(b, w, p); this.lamps(b, w, s0, s1);
    own(b.build()); const gm = w.build(lineGlow()); if (gm) { gm.castShadow = gm.receiveShadow = false; own(gm); }
    if (B.g.length || B.e.length) { const q = B.build({ material: timberMat() }); q.children.forEach(m => { m.userData.own = true; if (m === q.userData.glow) m.material = lineGlow(); }); g.add(q); }
    const solid = rocks.filter(Boolean); if (solid.length) /* a slice where the cliffs stay under the sea has no rock at all */ { const m = own(new THREE.Mesh(beds(mergeRocks(solid)), gorgeMat())); m.castShadow = m.receiveShadow = true; m.geometry.computeBoundingSphere(); }
    for (const t in trees) { const L = trees[t], im = new THREE.InstancedMesh(plantGeo(t, level > 1 ? 1 : 0), leafMat(), L.length), m = new THREE.Matrix4(), c = new THREE.Color(); L.forEach(([p, s, y], j) => { m.compose(p, _q.setFromAxisAngle(Y1, y), _a.setScalar(s)); im.setMatrixAt(j, m); im.setColorAt(j, c.setScalar(0.85 + R() * 0.35)); }); im.castShadow = true; im.receiveShadow = true; im.computeBoundingSphere(); g.add(im); }
    return g;
  }
  /** a post with an arm that holds a payment out to the cart, as mail was once handed to trains that did not stop */
  crane(b, w, p) { const { C0 } = this, o = p.side * 3.15, a = C0.side(p.s, o, -1.2), t = C0.side(p.s, o, 3.35), e = C0.side(p.s, p.side * 2.25, 3.2); b.bar(a, t, 0.16, 0.16, POST); b.bar(C0.side(p.s, o + p.side * 0.25, 3.2), e, 0.11, 0.11, BRACE); b.bar(C0.side(p.s, o, 2.5), C0.side(p.s, p.side * 2.6, 3.2), 0.08, 0.08, BRACE); const q = C0.at(p.s, {}); b.box(C0.side(p.s, p.side * 2.2, -0.24), q.r, q.u, q.f, 1.15, 0.07, 0.2, BRACE); }
  lamps(b, w, s0, s1) { const { C0 } = this, gap = this.level ? 18 : 36; for (let s = Math.ceil(s0 / gap) * gap; s < s1; s += gap) { const sd = Math.round(s / gap) % 2 ? 1 : -1, o = sd * (this.forks.some(f => s > f.s - 3 && s < f.s + f.len + 3) ? 7.6 : 3.2); if (this.pays.some(p => Math.abs(p.s - s) < 2 && p.side === sd)) continue; const a = C0.side(s, o, -1.4, true), t = C0.side(s, o, 2.7, true); b.bar(a, t, 0.14, 0.14, DARK, KIND.iron); const q = C0.at(s, {}); b.box(_c.copy(t).addScaledVector(Y1, 0.42), q.r, Y1, _z.crossVectors(q.r, Y1).clone(), 0.24, 0.05, 0.24, DARK, KIND.iron); w.box(_c.copy(t).addScaledVector(Y1, 0.18), q.r, Y1, _z.clone(), 0.15, 0.2, 0.15, LAMP, 0); if (Math.abs(o) < 4) b.bar(C0.side(s, sd * 1.0, -0.3), C0.side(s, o, -0.3), 0.12, 0.12, BRACE); } }
  tree(T, kind, p, s, R) { (T[kind] ||= []).push([p, s, R() * TAU]); }
  /** trees on the edge of a cliff */
  wood(T, s0, s1, tall, R, n) { const { C0 } = this; for (let j = 0; j < n; j++) { const s = lerp(s0, s1, R()), sd = R() < 0.5 ? -1 : 1, h = tall(s, sd), d = this.clear(s) + 2.6 + R() * 6; if (h < 3) continue; const p = C0.side(s, sd * d, h - 0.35, true); this.tree(T, R() < 0.34 ? 'spruce' : R() < 0.62 ? 'maple' : 'birch', p, 0.75 + R() * 0.75, R); } }

  quay(z, s0, s1, o) { const { C0, level } = this, { rocks, R, trees } = o; const env = s => ease((s - z.s0 - 14) / 24); for (const sd of [-1, 1]) rocks.push(cliff(C0, s0, s1, sd, s => this.clear(s) + 3, s => env(s) * (5 + 3 * noise2(s * 0.06, sd)) - (1 - env(s)) * 40)); if (level) this.wood(trees, s0, s1, (s, sd) => env(s) * (5 + 3 * noise2(s * 0.06, sd)) - (1 - env(s)) * 40, R, 4); }
  gorge(z, s0, s1, o) {
    const { C0, level } = this, { b, B, rocks, trees, R } = o, open = z.open ?? 0.12, env = (s, sd) => ease((s - z.s0) / (z.in ?? 18)) * ease((z.s1 - s) / (z.out ?? 18)) * smooth(-0.62 - open, -0.2 - open, noise2(s * 0.018 + this.seed, sd * 3)), tall = (s, sd) => { const e = env(s, sd); return e * (8.5 + 4.5 * noise2(s * 0.05, sd * 2)) - (1 - e) * 34; };
    for (const sd of [-1, 1]) rocks.push(cliff(C0, s0, s1, sd, s => this.clear(s), s => tall(s, sd))); if (level) this.wood(trees, s0, s1, tall, R, level > 1 ? 9 : 5);
    // footbridges and strings of flags from one edge to the other
    for (let s = Math.ceil(s0 / 34) * 34; s < s1; s += 34) { const hl = tall(s, -1), hr = tall(s, 1); if (hl < 6 || hr < 6 || this.forks.some(f => s > f.s - 14 && s < f.s + f.len)) continue; const h = Math.min(hl, hr, 10.5), w = this.clear(s) + 1.6, A = C0.side(s, -w, h, true), D = C0.side(s, w, h, true); if (R() < 0.55) this.foot(B, A, D); else { rope(B, A.toArray(), D.toArray(), 0.7, 0.035); for (let j = 1; j < 12; j++) { const k = j / 12, p = V().lerpVectors(A, D, k); p.y -= 4 * 0.7 * k * (1 - k); B.add(G.cone(0.22, 0.55, 3), ['#3f7bff', '#ffb655', '#e8605a', '#fff4df'][j % 4], xf(p.x, p.y, p.z, Math.PI, R() * 6, 0), 'cloth'); } } }
    if (level) for (let j = 0; j < (level > 1 ? 12 : 5); j++) { const s = lerp(s0, s1, R()), sd = R() < 0.5 ? -1 : 1, h = tall(s, sd); if (h < 5 || this.forks.some(f => s > f.s && s < f.s + f.len + 34)) continue; const y = 0.5 + R() * (h - 2.5); this.tree(trees, R() < 0.6 ? 'bush' : 'fern', C0.side(s, sd * (this.clear(s) + 0.9 + R() * 0.8), y, true), 0.7 + R() * 0.9, R); }
    // somebody lives here: every ten metres or so the wall holds a house, windows cut in the rock, a ladder, lanterns, a banner or a fall
    const gap = [25, 16.7, 12.5][level], wet = level && R() < 0.8 ? Math.floor(R() * 4) : -1; let n = Math.floor(R() * 5), k = 0;
    for (const sd of [-1, 1]) for (let s = s0 + gap * (sd > 0 ? 0.3 : 0.7); s < s1 - 2; s += gap) {
      const h = tall(s, sd), j = k++; if (h < 4.6) continue; if (j === wet && h > 6) { this.fall(o.g, s, sd, h); continue; }
      const kind = ['home', 'panes', 'glim', 'ladder', 'flag', 'panes', 'glim'][n++ % 7]; if (kind === 'home' && h > 7.5 && level > 1) this.home(o, s, sd, 1.2 + R() * Math.min(3.4, h - 6.5)); else this[kind === 'home' ? 'panes' : kind](o, s, sd, h);
    }
  }
  /** a point on the face of the wall, h metres above the rails: x runs along the line, z comes out of the rock */
  face(s, sd, h, top) { const q = this.C0.at(s, {}), p = this.C0.side(s, sd * wall(s, q.p.y + h, sd, this.clear(s), q.p.y + top), h, true), m = new THREE.Matrix4().makeRotationY(Math.atan2(Math.sin(q.h) * sd, -Math.cos(q.h) * sd)).setPosition(p); return (...a) => m.clone().multiply(xf(...a)); }
  /** windows cut in the rock */
  panes({ B, R }, s, sd, top) { const n = 2 + (R() < 0.5), h = 1.4 + R() * Math.min(3.6, top - 3.6), c = ['#4563b8', '#b5523f', '#3f7a7a'][Math.floor(R() * 3)]; for (let i = 0; i < n; i++) { const at = this.face(s + (i - (n - 1) / 2) * 1.75, sd, h + (i % 2) * 0.55, top); B.add(G.box(1.05, 1.35, 1.7), '#e8d3bd', at(0, 0, -0.55), 'plaster'); B.glow(G.box(0.66, 0.92, 0.06), PAL.lamp, at(0, -0.02, 0.31), 1.5); B.add(G.box(0.07, 0.92, 0.09), '#63403a', at(0, -0.02, 0.33), 'wood'); B.add(G.box(0.66, 0.07, 0.09), '#63403a', at(0, 0.1, 0.33), 'wood'); B.add(G.box(1.35, 0.14, 0.9), c, at(0, 0.82, 0.42, 0.42), 'tile'); B.add(G.box(1.2, 0.12, 0.5), '#8a5c46', at(0, -0.72, 0.42), 'wood'); } }
  /** lanterns that hang from a beam */
  glim({ B, R }, s, sd, top) { const h = Math.min(top - 1, 3.4 + R() * 2.4); for (let i = 0; i < 3; i++) { const at = this.face(s + (i - 1) * 1.5, sd, h + (i % 2) * 0.7, top), l = 0.55 + (i % 2) * 0.35; B.add(G.box(0.14, 0.14, 1.9), '#63403a', at(0, 0, 0.35), 'wood'); B.add(G.cyl(0.018, 0.018, l, 4), '#4a4566', at(0, -l, 1.15), 'iron'); B.glow(G.oct(0.3), i === 1 ? '#ff9a5a' : PAL.lamp, at(0, -l - 0.36, 1.15, 0, 0, 0, 1, 1.25, 1), 2.1); B.add(G.cone(0.24, 0.16, 6), '#4a4566', at(0, -l - 0.04, 1.15), 'iron'); } }
  /** a ladder and the ledge of somebody who came to see the carts go by */
  ladder({ B, R }, s, sd, top) { const h = Math.min(top - 1.6, 3.2 + R() * 1.6), at = this.face(s, sd, h, top), W = '#a8745a'; B.add(G.box(3, 0.2, 2.6), '#8a5c46', at(0, 0, 0.2), 'floor'); for (const x of [-1.3, 1.3]) { B.add(G.box(0.12, 0.9, 0.12), '#63403a', at(x, 0.5, 1.4), 'wood'); B.add(G.box(0.16, 2, 0.16), '#63403a', at(x, -0.8, 0.5, -0.8), 'wood'); } B.add(G.box(2.7, 0.1, 0.1), '#63403a', at(0, 0.92, 1.4), 'wood'); for (const x of [-0.32, 0.32]) B.add(G.box(0.1, 5, 0.1), W, at(x - 0.8, -2.2, 1.55, 0.06), 'wood'); for (let i = 0; i < 9; i++) B.add(G.box(0.66, 0.08, 0.08), W, at(-0.8, -4.4 + i * 0.52, 1.42 + i * 0.03), 'wood'); B.glow(G.oct(0.22), PAL.lamp, at(1.3, 1.25, 1.4), 2.1); this.folk(B, at(0.5, 0.1, 0.9), ['#d9694a', '#4563b8', '#e0a03f'][Math.floor(R() * 3)], 1); }
  flag({ B, R }, s, sd, top) { const at = this.face(s, sd, Math.min(top - 0.8, 5.6 + R() * 2), top); B.add(G.box(0.12, 0.12, 2.8), '#63403a', at(0, 0.1, 0.5), 'wood'); banner(B, 1.5, 3.4, ['#3558c8', '#c8503f', '#d99a3a'][Math.floor(R() * 3)], at(0, 0, 1.05, 0, Math.PI / 2)); }
  /** somebody small, far away, with one arm in the air */
  folk(B, m, c, k = 1) { const at = (...a) => m.clone().multiply(xf(...a)); B.add(G.cone(0.3 * k, 0.95 * k, 8), c, at(0, 0.4 * k, 0), 'cloth'); B.add(G.sph(0.21 * k, 8, 6), '#e6ab84', at(0, 1.02 * k, 0), 'skin'); B.add(G.cone(0.3 * k, 0.3 * k, 8), '#8a5c46', at(0, 1.18 * k, 0), 'cloth'); B.add(G.box(0.1 * k, 0.52 * k, 0.1 * k), c, at(0.28 * k, 1.0 * k, 0.04, 0, 0, -0.5), 'cloth'); }
  /** a small house that holds on to the face of the cliff: a lit window, a balcony, somebody who waves */
  home({ B, R }, s, sd, h) {
    const q = this.C0.at(s, {}), p = this.C0.side(s, sd * (this.clear(s) + 1.7), h, true), dx = Math.sin(q.h) * sd, dz = -Math.cos(q.h) * sd, m = new THREE.Matrix4().makeRotationY(Math.atan2(dx, dz)).setPosition(p), at = (...a) => m.clone().multiply(xf(...a)), W = '#8a5c46', D = '#63403a', wall = ['#f0dcc4', '#e8c9b0', '#dfd3da'][Math.floor(R() * 3)], tile = ['#4563b8', '#b5523f', '#3f7a7a'][Math.floor(R() * 3)], w = 2.4 + R() * 0.8;
    B.add(G.box(w + 1.2, 0.18, 3.2), W, at(0, 0, 0.1), 'floor'); for (const x of [-1, 1]) { B.add(G.box(0.2, 2.4, 0.2), D, at(x * w * 0.42, -0.95, 0.55, -0.72, 0, 0), 'wood'); B.add(G.box(0.12, 0.8, 0.12), D, at(x * (w / 2 + 0.5), 0.45, 1.6), 'wood'); }
    B.add(G.box(w, 2.2, 2.4), wall, at(0, 1.15, -0.7), 'plaster'); for (const e of [-1, 1]) { B.add(G.box(0.14, 2.2, 0.14), D, at(e * w / 2, 1.15, 0.5), 'wood'); B.add(G.box(w * 0.66, 0.14, 3.1), tile, at(e * w * 0.27, 2.62, -0.6, 0, 0, -e * 0.62), 'tile'); } B.add(G.box(0.2, 0.18, 3.2), '#e6b565', at(0, 3.08, -0.6), 'brass'); B.add(G.box(w + 1.2, 0.1, 0.1), D, at(0, 0.84, 1.6), 'wood');
    B.glow(G.box(0.62, 0.7, 0.06), PAL.lamp, at(-w * 0.2, 1.4, 0.52), 1.5); for (const e of [0, 1]) B.add(G.box(e ? 0.06 : 0.74, e ? 0.8 : 0.06, 0.08), D, at(-w * 0.2, 1.4, 0.54), 'wood'); B.add(G.box(0.7, 1.4, 0.08), tile, at(w * 0.24, 0.8, 0.52), 'wood'); B.add(G.box(0.9, 0.22, 0.3), '#7a4e3e', at(-w * 0.2, 0.92, 0.66), 'wood'); for (let j = 0; j < 4; j++) B.add(G.sph(0.13, 6, 5), ['#ff8a7a', '#ffd06b', '#e86a9a'][j % 3], at(-w * 0.2 - 0.33 + j * 0.22, 1.1, 0.68), 'leaf'); B.glow(G.oct(0.16), PAL.lamp, at(w / 2 + 0.4, 1.9, 0.7), 2.1);
    this.folk(B, at(w * 0.24, 0.1, 1.15), ['#3f7a5c', '#d9694a', '#4563b8', '#a66bb0'][Math.floor(R() * 4)], 0.95);
  }
  foot(B, A, D) { const d = V().subVectors(D, A), n = Math.round(d.length() / 0.55), ry = Math.atan2(d.x, d.z), at = k => { const p = V().lerpVectors(A, D, k); p.y -= 4 * 0.8 * k * (1 - k); return p; }; for (let j = 0; j < n; j++) { const p = at((j + 0.5) / n); B.add(G.box(1.3, 0.08, 0.42), j % 3 ? '#8a5c46' : '#9d6d50', xf(p.x, p.y, p.z, 0, ry, 0), 'wood'); } for (const e of [-0.65, 0.65]) { const x = Math.cos(ry) * e, z = -Math.sin(ry) * e; rope(B, [A.x + x, A.y + 1, A.z + z], [D.x + x, D.y + 1, D.z + z], 0.8, 0.04); } if (this.level > 1) for (const [k, c] of [[0.38, '#d9694a'], [0.55, '#4563b8']]) { const p = at(k); this.folk(B, new THREE.Matrix4().makeRotationY(ry + Math.PI / 2).setPosition(p.x, p.y + 0.05, p.z), c); } }
  /** a waterfall on the face of the cliff */
  fall(g, s, sd, h) {
    const { C0 } = this, w = 1.15, p = [], f = [], I = [], n = 10, m = 4, y = C0.y(s), top = h + 0.1, H = h + y, D = []; let d = 99; /* water never goes back into the rock */ for (let j = 0; j <= n; j++) { const yy = y + lerp(h, -y, j / n); for (const x of [-1.5, -0.5, 0.5, 1.5]) d = Math.min(d, wall(s + x, yy, sd, this.clear(s + x), y + h) - 0.3); D.push(d); } for (let j = 0; j <= n; j++) for (let k = 0; k <= m; k++) { const u = j / n, x = (k / m - 0.5) * 2 * w * (1 + u * 0.35), q = C0.side(s + x, sd * (D[j] + (j ? 0 : 1.6) + Math.abs(k / m - 0.5) * 0.3), lerp(top, -y + 0.05, u), true); p.push(q.x, q.y, q.z); f.push(u * H, k / m, (1 - u) * H, 1.5); }
    for (let j = 0; j < n; j++) for (let k = 0; k < m; k++) { const a = j * (m + 1) + k, b = a + m + 1; I.push(a, a + 1, b, a + 1, b + 1, b); } const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); q.setAttribute('aF', new THREE.Float32BufferAttribute(f, 4)); q.setIndex(I); const M = new THREE.Mesh(q, fallMat()); M.userData.own = true; g.add(M);
    const foot = C0.side(s, sd * (d - 1), -y + 0.4, true), mist = glow('#cfeef4', 7.5, 0.3); mist.scale.y = 4.4; mist.position.copy(foot).setY(1.5); g.add(mist); (this.falls ||= []).push({ s, p: foot });
  }
  tunnel(z, s0, s1, o) {
    const { C0 } = this, { b, w, B, rocks, R } = o; if (z.s0 >= s0 - 0.01 && z.s0 < s0 + SLICE && !z.made) { z.made = true; rocks.push(...hill(C0, z.s0, z.s1)); }
    for (let s = Math.ceil(s0 / 8) * 8; s < s1; s += 8) { const q = C0.at(s, {}), up = Y1; for (let j = 0; j < 9; j++) { const a0 = j / 9 * Math.PI, a1 = (j + 1) / 9 * Math.PI, P = a => C0.side(s, Math.cos(a) * 4.75, 1.3 + Math.sin(a) * 4.6, true); b.bar(P(a0), P(a1), 0.42, 0.3, POST, KIND.wood, q.f); if (!j || j === 8) { const sd = j ? -1 : 1; b.bar(j ? P(a1) : P(a0), C0.side(s, sd * 6.6, 0.2, true), 0.42, 0.3, POST, KIND.wood, q.f); b.bar(j ? P(a1 - 0.5) : P(a0 + 0.5), C0.side(s, sd * 6.4, 3.2, true), 0.2, 0.2, POST, KIND.wood, q.f); } if (j === 4) w.box(P(Math.PI / 2).addScaledVector(up, -0.35), q.r, up, _z.crossVectors(q.r, up).clone(), 0.4, 0.1, 0.12, LAMP, 0); } }
    const cr = ['#2fe0b5', '#5aa2ff', '#a071ff']; for (let j = 0; j < (this.level ? 11 : 5); j++) { const s = lerp(s0 + 2, s1 - 2, R()), a = (R() < 0.5 ? 0.15 : 0.62) * Math.PI + R() * 0.7, p = C0.side(s, Math.cos(a) * 5.7, 1.3 + Math.sin(a) * 5.5, true), c = cr[Math.floor(R() * 3)], t = C0.side(s, 0, 1.3, true).sub(p).normalize(); for (let k = 0; k < 4; k++) { const d = t.clone().add(V(R() - 0.5, R() - 0.5, R() - 0.5).multiplyScalar(0.8)).normalize(), l = (k ? 0.9 : 1.7) + R() * 0.7, m = new THREE.Matrix4().compose(p, _q.setFromUnitVectors(Y1, d), _a.set(1, l, 1)); CRYSTAL.forEach((g, i) => B.glow(g.clone(), c, m, [1.5, 0.75, 0.34][i])); } }
  }
  sea(z, s0, s1, o, dark) {
    const { C0, level } = this, { rocks, trees, R } = o; const n = level > 1 ? 3 : 2;
    for (let j = 0; j < n; j++) { const s = lerp(s0, s1, (j + R()) / n), sd = R() < 0.5 ? -1 : 1, r = 2.4 + R() * 4.2, d = this.clear(s) + r + 2 + R() * 24, p = C0.side(s, sd * d, 0, true), y = C0.y(s), h = Math.max(4, y + (R() * 15 - 6)), seed = Math.floor(R() * 900); const q = stackGeo(r, h, seed, { waist: 0.3 }); q.translate(p.x, 0, p.z); rocks.push(q); if (level && r > 3 && !dark) for (let t = 0; t < 2; t++) this.tree(trees, R() < 0.6 ? 'windpine' : 'birch', V(p.x + (R() - 0.5) * r * 0.9, h, p.z + (R() - 0.5) * r * 0.9), 0.7 + R() * 0.5, R); }
    if (level) { const L = []; for (let j = 0; j < 7; j++) { const s = lerp(s0, s1, R()), p = C0.side(s, (R() < 0.5 ? -1 : 1) * (5 + R() * 14), 0, true); L.push([p.x, -0.2, p.z, 0.7 + R() * 1.6, R() * 9]); } rocks.push(boulders(L, 1)); }
    if (level > 1 && !dark) for (let j = 0; j < 2; j++) if (R() < 0.7) { const s = lerp(s0, s1, R()); this.boat(o, C0.side(s, (R() < 0.6 ? -1 : 1) * (this.clear(s) + 7 + R() * 26), 0, true).setY(0)); }
  }
  /** a little boat with its lamp, out for the evening */
  boat({ B, R }, p) { const m = new THREE.Matrix4().makeRotationY(R() * TAU).setPosition(p), at = (...a) => m.clone().multiply(xf(...a)), k = 1 + R() * 0.5, c = ['#fff4df', '#ffb655', '#e8705a', '#6f9bff'][Math.floor(R() * 4)]; m.scale(_a.set(k, k, k)); B.add(new THREE.SphereGeometry(1, 10, 5, 0, TAU, Math.PI / 2, Math.PI / 2).scale(0.75, 0.7, 2), '#7a4e3e', at(0, 0.5, 0), 'wood'); B.add(G.box(1.2, 0.1, 3.2), '#b98258', at(0, 0.5, 0), 'floor'); B.add(G.cyl(0.05, 0.07, 3.8, 6), '#63403a', at(0, 0.4, 0.2), 'wood'); const sh = new THREE.BufferGeometry(); sh.setAttribute('position', new THREE.Float32BufferAttribute([0, 1, 0.15, 0, 4.1, 0.15, 0.25, 1.1, -1.7, 0, 1, 0.15, 0.25, 1.1, -1.7, 0, 4.1, 0.15], 3)); sh.computeVertexNormals(); B.add(sh, c, at(), 'cloth'); B.glow(G.oct(0.2), PAL.lamp, at(0, 1.15, 1.75), 2.2); }
  dark(z, s0, s1, o) { this.sea(z, s0, s1, o, true); for (let s = Math.ceil(s0 / 62) * 62 + 20; s < s1; s += 62) this.tower(o, s, Math.round(s / 62) % 2 ? 1 : -1); }
  arches(z, s0, s1, o) { const { C0 } = this; this.sea(z, s0, s1, o); for (let s = Math.ceil((s0 + 4) / 19) * 19; s < s1 - 3; s += 19) { /* never between the eye and a sign: only where payments are taken */ if (s - (this.lastArch ?? -99) < 30 || this.forks.some(f => s > f.s - (f.read || 2) * (z.pace || 27) - 3 && s < f.s + f.len + 3)) continue; this.lastArch = s; (this.arcs ||= []).push(s); const w = this.clear(s) + 3.4, y = C0.y(s), P = (d, h, r) => { const p = C0.side(s + (o.R() - 0.5) * 3, d, h, true); return [p.x, p.y, p.z, r]; }; o.rocks.push(outward(archGeo([P(-w - 1.5, -y - 2, 3.2), P(-w, 3.5, 2.2), P(-w * 0.45, 9.8, 1.7), P(w * 0.45, 10.2, 1.7), P(w, 3.6, 2.2), P(w + 1.8, -y - 2, 3.2)], s, { n: 24, s: 9 }))); } for (let s = Math.ceil(s0 / 74) * 74 + 12; s < s1; s += 74) this.tower(o, s, Math.round(s / 74) % 2 ? 1 : -1); }
  /** a light of the Sentries on its rock */
  tower({ B, rocks }, s, sd) {
    const { C0 } = this, p = C0.side(s, sd * (this.clear(s) + 8), 0, true), h = Math.max(3, C0.y(s) - 5), q = stackGeo(3.3, h, Math.floor(s), { waist: 0.2 }); q.translate(p.x, 0, p.z); rocks.push(q); const T = (x, y, z) => xf(p.x + x, h + y, p.z + z);
    B.add(G.cyl(1.05, 1.5, 6, 10), '#e9dccb', T(0, 0, 0), 'plaster'); B.add(G.cyl(1.36, 1.42, 0.7, 10), '#4563b8', T(0, 2.6, 0), 'plaster'); B.add(G.cyl(1.55, 1.3, 0.35, 10), '#6d6488', T(0, 6, 0), 'stone'); B.add(G.cyl(0.2, 0.2, 1.5, 6), '#4a4566', T(0, 6.3, 0), 'iron'); B.add(G.cone(1.35, 1.2, 10), '#4563b8', T(0, 7.9, 0), 'tile'); for (let j = 0; j < 6; j++) B.add(G.box(0.08, 1.6, 0.08), '#4a4566', xf(p.x + Math.cos(j / 6 * TAU) * 0.95, h + 7.1, p.z + Math.sin(j / 6 * TAU) * 0.95), 'iron');
    (this.towers ||= []).push({ s, p: V(p.x, h + 7.05, p.z) });
  }
}
const LAMP = C('#ffb655').multiplyScalar(2.1), _q = new THREE.Quaternion();
export { ease, heightAt, banner };
