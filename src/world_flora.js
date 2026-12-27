// Plants. Three shapes of tree in the whole archipelago, a round one, a tall one and a flat one, each of them a few balls that melt into one soft crown.
// An island only chooses its tones. Everything is planted by instancing, breathes with the wind, and stays away from the lesson.
import * as THREE from 'three';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { rng, clamp, lerp, smooth, noise2, noise3 } from './core/noise.js';
import { gridAt, wayAt, SHAPES, opening } from './world_shape.js';
import { gridOf, groundColor, PAINT, FINE } from './world_terrain.js';
import { leafMat, grassMat } from './world_mat.js';

const C = h => new THREE.Color(h), V = (x, y, z) => new THREE.Vector3(x, y, z), TAU = Math.PI * 2;
const _a = V(), _n = V(), _t = V(), _col = new THREE.Color(), _up = V(0, 1, 0);
let afar = false;

/** collects triangles with their own normal, colour, flexibility and inner light */
export class Sprig {
  constructor(seed = 1) { this.p = []; this.n = []; this.c = []; this.l = []; this.R = rng(seed * 131 + 7); }
  v(p, n, c, flex = 1, glow = 0) { this.p.push(p.x, p.y, p.z); this.n.push(n.x, n.y, n.z); this.c.push(c.r, c.g, c.b); this.l.push(flex, glow); }
  tri(a, b, c, n, col, flex = 1, glow = 0) { for (const q of [a, b, c]) this.v(q, n, col, flex, glow); return this; }
  /** any geometry; col: colour or function(x, y, z, normal) */
  add(g, col, m, flex = 0, glow = 0) { g = g.index ? g.toNonIndexed() : g; if (m) g.applyMatrix4(m); const p = g.attributes.position, n = g.attributes.normal, f = typeof col === 'function', k = f ? null : C(col); for (let i = 0; i < p.count; i++) { _a.fromBufferAttribute(p, i); _n.fromBufferAttribute(n, i); this.v(_a, _n, f ? _col.set(col(_a.x, _a.y, _a.z, _n)) : k, typeof flex === 'function' ? flex(_a.x, _a.y, _a.z) : flex, glow); } return this; }
  /** trunk or branch through points, tapering from r0 to r1 */
  limb(pts, r0, r1, col, s = 6, flexTop = 0.3) { s = afar ? 3 : FINE.level > 1 && r0 > 0.09 ? Math.max(s, 8) : s; const cv = new THREE.CatmullRomCurve3(pts), n = afar ? 2 : Math.max(2, pts.length * 2), g = new THREE.TubeGeometry(cv, n, 1, s), p = g.attributes.position, nn = g.attributes.normal; for (let j = 0; j <= n; j++) { cv.getPointAt(j / n, _t); const r = lerp(r0, r1, Math.pow(j / n, 0.8)); for (let i = 0; i <= s; i++) { const k = j * (s + 1) + i; p.setXYZ(k, _t.x + nn.getX(k) * r, _t.y + nn.getY(k) * r, _t.z + nn.getZ(k) * r); } } const y1 = pts[pts.length - 1].y || 1; return this.add(g, col, null, (x, y) => clamp(y / y1) * flexTop); }
  /**
   * A crown: one soft volume. balls: [x, y, z, radius], seen from their common centre they melt into a single skin; flat squeezes it from above.
   * col0 in the hollows and below, col1 where the light falls. q: 1 near, 0 further away
   */
  crown(balls, q, col0, col1, { flat = 1, k = 6, flex = 1, lump = 0.035 } = {}) {
    let w = 0; const ctr = V(0, 0, 0); for (const [x, y, z, r] of balls) { ctr.add(_t.set(x, y / flat, z).multiplyScalar(r * r * r)); w += r * r * r; } ctr.divideScalar(w);
    const L = balls.map(([x, y, z, r]) => [x - ctr.x, y / flat - ctr.y, z - ctr.z, r]), big = Math.max(...L.map(b => b[3])), g0 = new THREE.IcosahedronGeometry(1, afar ? (FINE.level > 1 ? 2 : 1) : Math.max(2, Math.round((q ? [3, 4, 6][FINE.level] : [2, 3, 4][FINE.level]) * (big > 0.8 ? 1 : 0.75)))); // a small crown needs fewer facets to look round
    g0.deleteAttribute('uv'); g0.deleteAttribute('normal');
    const g = mergeVertices(g0, 1e-3), p = g.attributes.position, hol = new Float32Array(p.count), a0 = C(col0), a1 = C(col1); let y0 = 1e9, y1 = -1e9;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i); let s = 0, t1 = 0, t2 = 0; for (const [cx, cy, cz, r] of L) { const b = x * cx + y * cy + z * cz, d = b * b - (cx * cx + cy * cy + cz * cz - r * r), t = d > 0 ? Math.max(0, b + Math.sqrt(d)) : 0; s += Math.exp(k * t / big); if (t > t1) { t2 = t1; t1 = t; } else if (t > t2) t2 = t; }
      const r = Math.log(s) / k * big * (1 + (q && !afar ? lump * noise3(x * 4.6 + ctr.y, y * 4.6, z * 4.6) : 0)); hol[i] = smooth(0.72, 1, t2 / Math.max(t1, 1e-3)); p.setXYZ(i, x * r, y * r * flat, z * r); y0 = Math.min(y0, y * r * flat); y1 = Math.max(y1, y * r * flat);
    }
    g.computeVertexNormals(); const n = g.attributes.normal, col = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) { _n.fromBufferAttribute(n, i).lerp(_t.set(p.getX(i), p.getY(i) / flat, p.getZ(i)).normalize(), 0.3).normalize(); n.setXYZ(i, _n.x, _n.y, _n.z); const h = clamp((p.getY(i) - y0) / (y1 - y0)), m = clamp(0.10 + 0.55 * h + 0.35 * _n.y) * (1 - 0.35 * hol[i]); _col.copy(a0).lerp(a1, m).multiplyScalar(0.86 + 0.14 * clamp(h * 2) - 0.06 * hol[i]).toArray(col, i * 3); }
    const f = g.toNonIndexed(), P = f.attributes.position, N = f.attributes.normal, idx = g.index; ctr.y *= flat; for (let i = 0; i < P.count; i++) { const o = idx.getX(i) * 3; _a.fromBufferAttribute(P, i).add(ctr); _n.fromBufferAttribute(N, i); this.p.push(_a.x, _a.y, _a.z); this.n.push(_n.x, _n.y, _n.z); this.c.push(col[o], col[o + 1], col[o + 2]); this.l.push(flex, 0); } return this;
  }
  build() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3)); g.setAttribute('aL', new THREE.Float32BufferAttribute(this.l, 2)); return g; }
}
const at = (x, y, z, rx = 0, ry = 0, rz = 0, s = 1, sy = s, sz = s) => new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), V(s, sy, sz));

// ---------- the three trees, each in a few tones: [deep, light, bark deep, bark light] ----------
const TONES = {
  sage: ['#7f9f72', '#c0d49e', '#a08a76', '#c4b09a'], pine: ['#75987a', '#b6cd9c', '#a48770', '#c8ad95'], cool: ['#6d9482', '#abc8a8', '#a08a76', '#c4b09a'], silver: ['#94a98c', '#d3ddbd', '#a99a8b', '#cbbfb0'],
  mint: ['#7db09f', '#c6e3d1', '#a3978c', '#c9beb2'], wheat: ['#c9ab7c', '#f0dfb6', '#a68d78', '#cbb49f'], rose: ['#d3a896', '#f3d8c9', '#a68d78', '#c9b19d'], blossom: ['#e0aebb', '#fdecef', '#9f877c', '#c2aa9e'],
};
const bark = t => (x, y, z) => _col.set(TONES[t][2]).lerp(C(TONES[t][3]), clamp(0.5 + noise3(x * 3, y * 1.4, z * 3) * 0.7));
/** the round one: a slim trunk that opens into two limbs, a generous crown */
const round = t => q => { const S = new Sprig(11), [a, b] = TONES[t]; S.limb([V(0, -0.3, 0), V(0.06, 0.8, 0.02), V(-0.03, 1.7, 0.02), V(0.05, 2.6, 0)], 0.19, 0.09, bark(t), 6); if (q && !afar) for (const [x, y, z] of [[0.8, 2.5, 0.2], [-0.72, 2.6, -0.24]]) S.limb([V(0, 1.45, 0), V(x * 0.5, 2.0, z * 0.5), V(x, y, z)], 0.075, 0.04, bark(t), 6); return S.crown([[0, 3.35, 0, 1.2], [0.98, 2.95, 0.3, 0.82], [-0.95, 3.0, -0.3, 0.86], [0.1, 2.85, 0.95, 0.78], [-0.1, 2.85, -0.95, 0.76], [0.42, 4.0, -0.2, 0.72]], q, a, b, { flex: 0.8 }); };
/** the tall one: a flame that never moves much */
const tall = t => q => { const S = new Sprig(9), [a, b] = TONES[t]; S.limb([V(0, -0.3, 0), V(0, 0.7, 0)], 0.13, 0.1, bark(t), 6); return S.crown([[0, 1.05, 0, 0.62], [0.05, 1.55, 0.04, 0.72], [-0.03, 2.1, 0, 0.62], [0.03, 2.65, 0.03, 0.44], [0, 3.02, 0, 0.26]], q, a, b, { flat: 1.62, k: 7, flex: 0.45, lump: 0.03 }); };
/** the flat one: an umbrella pine leaning in the wind of the sea */
const flat = t => q => { const S = new Sprig(7), [a, b] = TONES[t]; S.limb([V(-0.1, -0.3, 0), V(0.1, 1.3, 0.03), V(0.02, 2.6, 0.05), V(0.42, 3.8, 0)], 0.2, 0.085, bark(t), 6); if (!afar) for (const [x, y, z] of [[1.35, 4.05, 0.35], [-0.72, 3.62, -0.3]]) S.limb([V(0.03, 2.55, 0.05), V(x * 0.45 + 0.1, 3.2, z * 0.5), V(x, y, z)], 0.07, 0.035, bark(t), 5); S.crown([[0.5, 4.35, 0, 1.0], [1.35, 4.25, 0.35, 0.82], [-0.3, 4.3, 0.3, 0.78], [0.55, 4.25, -0.8, 0.76], [0.6, 4.28, 0.85, 0.72]], q, a, b, { flat: 0.5, flex: 0.7 }); if (!afar) S.crown([[-0.85, 3.72, -0.3, 0.6], [-1.25, 3.68, -0.1, 0.42]], q, a, b, { flat: 0.5, flex: 0.7 }); return S; };
const bush = t => q => new Sprig(31).crown([[0, 0.34, 0, 0.62], [0.55, 0.24, 0.16, 0.42], [-0.45, 0.24, -0.22, 0.44], [0.05, 0.24, 0.45, 0.38]], q, TONES[t][0], TONES[t][1], { flat: 0.82, flex: 0.25 });
const pebbles = q => { const S = new Sprig(39); for (const [x, y, z, s, k] of [[0, 0.06, 0, 0.6, 1], [0.72, 0, 0.22, 0.34, 2], [-0.4, -0.02, 0.52, 0.24, 3]]) { const g0 = new THREE.IcosahedronGeometry(s, afar ? 1 : (q ? (k === 1 ? 4 : 2) : k === 1 ? 2 : 1)); g0.deleteAttribute('uv'); g0.deleteAttribute('normal'); const g = mergeVertices(g0, 1e-3), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const f = 0.94 + 0.2 * noise3(p.getX(i) / s * 0.8 + k * 9, p.getY(i) / s * 0.8, p.getZ(i) / s * 0.8); p.setXYZ(i, p.getX(i) * f * 1.08, p.getY(i) * f * 0.66, p.getZ(i) * f * 0.94); } g.computeVertexNormals(); S.add(g, (px, py) => { const v = 0.82 + 0.2 * clamp(py / s + 0.4); return _col.setRGB(v, v, v); }, at(x, y, z)); } return S; };
/** h: height of the plant at scale 1. The old names still answer, dressed in the new shapes */
export const SPECIES = {
  oak: { h: 4.8, make: round('sage') }, olive: { h: 4.8, make: round('silver') }, birch: { h: 4.8, make: round('wheat') }, maple: { h: 4.8, make: round('rose') }, cherry: { h: 4.8, make: round('blossom') }, weeper: { h: 4.8, make: round('mint') },
  cypress: { h: 5.4, make: tall('cool') }, spruce: { h: 5.4, make: tall('cool') }, mintflame: { h: 5.4, make: tall('mint') }, parasol: { h: 4.9, make: flat('pine') }, windpine: { h: 4.9, make: flat('pine') }, palm: { h: 4.9, make: flat('pine') },
  bush: { h: 0.9, make: bush('sage') }, bloom: { h: 0.9, make: bush('silver') }, rock: { h: 0.6, make: pebbles },
  lily: { h: 0.3, make: () => { const S = new Sprig(43), pad = (x, z, r, a0) => { const c = V(x, 0.03, z); for (let i = 0; i < 14; i++) { const a = a0 + i / 15 * TAU, b = a0 + (i + 1) / 15 * TAU; S.tri(c, V(x + Math.cos(b) * r, 0.04, z + Math.sin(b) * r), V(x + Math.cos(a) * r, 0.04, z + Math.sin(a) * r), _up, C('#9dc49a').lerp(C('#b9d7ae'), r), 0.1); } }; pad(0, 0, 0.42, 0); pad(0.7, 0.3, 0.3, 2); pad(-0.35, 0.66, 0.26, 4); for (const [n, r, h] of [[8, 0.17, 0.09], [6, 0.1, 0.16]]) for (let i = 0; i < n; i++) { const a = i / n * TAU + h * 5, s = V(-Math.sin(a), 0, Math.cos(a)), o = V(0.05, 0.05, 0.02); S.tri(o.clone().addScaledVector(s, 0.05), o.clone().addScaledVector(s, -0.05), V(0.05 + Math.cos(a) * r, 0.05 + h, 0.02 + Math.sin(a) * r), V(Math.cos(a) * 0.3, 1, Math.sin(a) * 0.3).normalize(), C('#fff8f4'), 0.1); } return S; } },
};
/** small flowers in the grass: pale dots on thin stems, one tone per kind */
const DOTS = { daisy: ['#ffffff', '#fffaf0'], poppy: ['#fbe3dc', '#fff2ec'], lavender: ['#e3e0f2', '#f4f1fb'], cream: ['#fdf0cc', '#fff8e6'] };
function flower(kind) {
  const S = new Sprig(kind.length * 7 + 3), [c0, c1] = DOTS[kind] || DOTS.daisy, R = S.R; for (let i = 0; i < 5; i++) { const a = i * 2.4, r = 0.1 + i * 0.09, x = Math.cos(a) * r, z = Math.sin(a) * r, h = 0.2 + R() * 0.14, s = 0.055 + R() * 0.02, o = V(x, h, z), c = C(c0).lerp(C(c1), R()); S.tri(V(x - 0.008, 0, z), V(x + 0.008, 0, z), o, _up, C('#a3bf86'), h); for (let j = 0; j < 7; j++) { const u = j / 7 * TAU, w = (j + 1) / 7 * TAU; S.tri(V(x, h + 0.015, z), V(x + Math.cos(w) * s, h, z + Math.sin(w) * s), V(x + Math.cos(u) * s, h, z + Math.sin(u) * s), _up, c, 1); } }
  return S.build();
}
const cacheG = {}; /** q: 1 near, 0 further away, -1 seen from the next island */
export const plantGeo = (k, q = 1) => cacheG[(SPECIES[k] ? k : 'oak') + q] ||= (() => { afar = q < 0; const g = (SPECIES[k] || SPECIES.oak).make(Math.max(0, q)).build(); afar = false; return g; })(); export const flowerGeo = k => cacheG['f' + k] ||= flower(k);
/** a cushion of short grass: soft blades with round tips. aL = (height 0..1, tip) */
function tuftGeo(n) { const S = new Sprig(51), R = S.R; for (let i = 0; i < n; i++) { const a = i * 2.4 + R(), r = 0.06 + Math.sqrt((i + 0.5) / n) * 0.42, h = (0.26 - r * 0.22) * (0.8 + R() * 0.5), w = 0.034 + R() * 0.012, x = Math.cos(a) * r, z = Math.sin(a) * r, bx = Math.cos(a) * h * 0.55, bz = Math.sin(a) * h * 0.55, u = a + 1.2 + R(), sx = -Math.sin(u) * w, sz = Math.cos(u) * w, p = (k, s) => V(x + bx * k * k + sx * s, h * (k - 0.16 * k * k), z + bz * k * k + sz * s), q = [p(0, 1), p(0, -1), p(0.6, 0.95), p(0.6, -0.95), p(1, 0.34), p(1, -0.34)], k = [0, 0, 0.6, 0.6, 1, 1]; for (const t of [[0, 1, 2], [1, 3, 2], [2, 3, 4], [3, 5, 4]]) for (const j of t) { const b = 0.88 + 0.22 * k[j]; S.v(q[j], _up, new THREE.Color(b, b, b * (0.98 - k[j] * 0.05)), k[j] * h / 0.5, k[j] * 0.249); } } return S.build(); }

/** what grows where. trees: species -> [count, smallest, largest, lowest ground, highest ground]; flowers: kind -> [patches, per patch, radius]. Two trees per island at most */
export const GARDEN = {
  forge: { trees: { windpine: [10, 0.75, 1.15, 2.2, 13], cypress: [6, 0.7, 1.05, 2.2, 13] }, small: { bush: [9, 0.6, 1.2, 2], rock: [12, 0.5, 1.5, 0.4] }, flowers: { cream: [4, 10, 2.4] }, grass: 0.55, bushTint: '#d8d6b4' },
  phares: { trees: { parasol: [13, 0.75, 1.2, 1.5, 11], oak: [6, 0.6, 0.85, 2, 9] }, small: { bush: [12, 0.6, 1.2, 1.8], rock: [10, 0.5, 1.3, 0.3] }, flowers: { daisy: [6, 12, 2.4] }, grass: 0.75 },
  ancre: { trees: { cypress: [13, 0.75, 1.2, 2, 20], olive: [10, 0.6, 0.9, 1.8, 18] }, small: { bush: [10, 0.6, 1.1, 1.7], rock: [10, 0.5, 1.4, 0.4] }, flowers: { lavender: [7, 16, 2.6] }, grass: 0.65, bushTint: '#e4e8cc' },
  fourches: { trees: { birch: [18, 0.7, 1.15, 1.8, 24], cypress: [7, 0.7, 1.1, 2.4, 28] }, small: { bush: [10, 0.6, 1.1, 1.8], rock: [12, 0.6, 1.6, 0.4] }, flowers: { cream: [5, 10, 2.4] }, grass: 0.7, bushTint: '#efdcb4' },
  jumeaux: { trees: { oak: [17, 0.8, 1.2, 1.9, 16], cypress: [5, 0.7, 1, 2, 14] }, small: { bush: [12, 0.6, 1.2, 1.8], rock: [8, 0.5, 1.2, 0.4] }, flowers: { daisy: [9, 14, 3], cream: [5, 12, 2.6] }, grass: 0.95 },
  genesis: { trees: { weeper: [15, 0.75, 1.15, 1.9, 18], mintflame: [6, 0.7, 1, 1.9, 18] }, small: { bush: [12, 0.6, 1.2, 1.8], rock: [10, 0.5, 1.4, 0.4] }, flowers: { lavender: [7, 13, 2.6] }, grass: 0.75, bushTint: '#cfe6da' },
  pali: { trees: { cherry: [16, 0.75, 1.15, 1.7, 14], windpine: [5, 0.7, 1, 2, 14] }, small: { bush: [11, 0.6, 1.1, 1.8], rock: [10, 0.5, 1.4, 0.4] }, flowers: { poppy: [8, 13, 2.6] }, grass: 0.8 },
  observatoire: { trees: { spruce: [40, 0.75, 1.3, 2, 26], oak: [16, 0.75, 1.1, 1.9, 13] }, small: { bush: [22, 0.6, 1.2, 1.8], rock: [20, 0.6, 1.9, 0.4, 34] }, flowers: { daisy: [12, 14, 3], lavender: [6, 14, 2.6] }, grass: 1 },
};
/** never plant a tall thing between the cameras of the chapters and the plaza */
export const clearH = (S, x, z) => { if (opening(S, x, z) > 0.5) return 1.2; /* behind the lesson: the sea and the sky */ const a = Math.atan2(x, z) * 180 / Math.PI, r = Math.hypot(x, z); return a > -58 && a < 46 ? Math.max(0.9, (r - S.plaza - 5) * (S.py ? 0.1 : 0.18)) : 99; };

/** plants one island. occ: circles already taken [x, z, r]; extra: plants asked by the composition */
export function plant(k, isle, W, level, { occ = [], extra = [] } = {}) {
  const S = SHAPES[k], A = GARDEN[k], G = gridOf(k), R = rng(S.seed * 77), dens = [0.4, 0.68, 1][level], land = isle.land, H = (x, z) => gridAt(G, x, z), big = S.R > 60, sectors = big ? 4 : 1, taken = occ.map(o => [...o]); void sectors;
  const slope = (x, z) => Math.hypot(H(x + 0.8, z) - H(x - 0.8, z), H(x, z + 0.8) - H(x, z - 0.8)) / 1.6, wet = (x, z, m) => (S.ponds || []).some(p => Math.hypot(x - p[0], z - p[1]) < p[2] * 1.1 + m) || G.streams.some(s => s.q.some(q => Math.hypot(q[0] - x, q[1] - z) < s.w + m));
  const roofed = (x, z) => { if (!G.top) return false; const i = Math.round((x + G.ext) / G.cell), j = Math.round((z + G.ext) / G.cell); return G.top[j * G.N + i] > -50; }, busy = (x, z, m) => taken.some(o => Math.hypot(o[0] - x, o[1] - z) < o[2] + m) || (S.pads || []).some(p => Math.hypot(p[0] - x, p[1] - z) < p[2] + m);
  const list = {}, put = (type, x, y, z, s, yaw = R() * TAU, tint = null) => { const sec = big ? Math.floor((Math.atan2(z, x) / TAU + 1) % 1 * 4) : 0; ((list[type] ||= [])[sec] ||= []).push([x, y, z, s, yaw, tint]); };
  // groves: a few trees close together, then nothing for a while. per: how many in one grove
  const r0 = S.plaza + 9.5, find = (tries, y0, y1, sl, m, tall, fn, per = 1, wide = 9) => { let c = 0, ctr = null; while (tries-- > 0) { const a = R() * TAU, r = lerp(r0, S.R * 1.18, Math.sqrt(R())), near = ctr && c % per; let x = Math.sin(a) * r, z = Math.cos(a) * r; if (near) { const d = R() * TAU, e = Math.sqrt(R()) * wide; x = ctr[0] + Math.cos(d) * e; z = ctr[1] + Math.sin(d) * e; } if (Math.hypot(x, z) < r0) continue; const y = H(x, z); if (y < y0 || y > y1 || slope(x, z) > sl || wayAt(G, x, z) > 0.05 || roofed(x, z)) continue; if (tall > clearH(S, x, z) || busy(x, z, m) || wet(x, z, m * 0.6)) continue; if (!near) ctr = [x, z]; if (fn(x, y, z) === false) return c; c++; } return c; };
  for (const t in A.trees) { const [n, s0, s1, y0, y1] = A.trees[t], N = Math.round(n * (level ? 1 : 0.6)); let left = N; find(N * 60, y0, y1, 0.8, 1.3, SPECIES[t].h * s1, (x, y, z) => { const s = lerp(s0, s1, R()); put(t, x, y - 0.12, z, s); taken.push([x, z, 1.1 * s]); return --left > 0; }, 5, 6.5); }
  for (const e of extra) for (const q of e.at) { const y = H(q[0], q[1]); if (y > 0.25) put(e.type, q[0], y - 0.05, q[1], q[2] || 1, q[3], e.tint); }
  for (const t in A.small) { const [n, s0, s1, y0, y1 = 30] = A.small[t], N = Math.round(n * (0.5 + 0.5 * dens)); let left = N; find(N * 40, y0, y1, t === 'rock' ? 1.2 : 0.8, 0.5, SPECIES[t].h * s1, (x, y, z) => { put(t, x, y - 0.06, z, lerp(s0, s1, R())); return --left > 0; }, 3, 4); }
  for (const p of S.ponds || []) if (k !== 'forge') { const m = Math.round(p[2] * 0.8); for (let i = 0; i < m; i++) { const a = R() * TAU, r = p[2] * (0.5 + R() * 0.35); put('lily', p[0] + Math.sin(a) * r, p[3] + 0.01, p[1] + Math.cos(a) * r, 0.8 + R() * 0.7); } }
  for (const t in A.flowers) { const [n, m, rad] = A.flowers[t], M = Math.round(m * (0.4 + 0.6 * dens)); let left = n; find(n * 40, 1.7, 26, 0.6, 0.2, 0.4, (x, y, z) => { for (let i = 0; i < M; i++) { const a = R() * TAU, r = Math.sqrt(R()) * rad, u = x + Math.cos(a) * r, w = z + Math.sin(a) * r, h = H(u, w); if (Math.hypot(u, w) < S.plaza + 4 || h < 1.7 || slope(u, w) > 0.8 || wayAt(G, u, w) > 0.2 || busy(u, w, 0) || wet(u, w, 0.2)) continue; put('f:' + t, u, h - 0.02, w, 0.8 + R() * 0.6); } return --left > 0; }); }
  // grass: cushions in soft patches, denser and taller in the middle of a patch; none on the sand, none against the plaza
  const tufts = [], gN = Math.round((big ? 2600 : 1600) * A.grass * [0, 0.31, 1][level]); if (gN) { let tr = gN * 9, c = 0; const col = new THREE.Color(); while (c < gN && tr--) { const a = R() * TAU, r = lerp(S.plaza + 2.4, S.R * 1.08, Math.pow(R(), 0.72)), x = Math.sin(a) * r, z = Math.cos(a) * r, y = H(x, z), w = smooth(-0.05, 0.5, noise2(x * 0.13 + S.seed, z * 0.13) + 0.25 * noise2(x * 0.4, z * 0.4 + S.seed)) * smooth(S.plaza + 2, S.plaza + 6, r); if (R() > w || y < 1.7 || y > (S.py ? 27 : 24) || slope(x, z) > 0.7 || wayAt(G, x, z) > 0.36 || roofed(x, z) || (S.pads || []).some(p => Math.hypot(p[0] - x, p[1] - z) < p[2] - 0.4) || wet(x, z, 0)) continue; tufts.push([x, y - 0.03, z, (0.7 + R() * 0.5) * (0.75 + 0.5 * w), R() * TAU, groundColor(k, x, z, col).clone().multiplyScalar(0.97 + R() * 0.08)]); c++; } }
  // ----- instances -----
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), c = new THREE.Color(), pos = V(), sc = V(), inst = (g, m, L, type) => { const im = new THREE.InstancedMesh(g, m, L.length), tint = type === 'bush' && A.bushTint ? C(A.bushTint) : null; L.forEach((e, i) => { m4.compose(pos.set(e[0], e[1], e[2]), q.setFromAxisAngle(_up, e[4]), sc.set(e[3], e[3] * (0.92 + R() * 0.16), e[3])); im.setMatrixAt(i, m4); if (e[5]) c.copy(e[5].isColor ? e[5] : C(e[5])); else { c.setScalar(0.95 + R() * 0.12); c.r *= 0.97 + R() * 0.06; if (tint) c.multiply(tint).multiplyScalar(1.12); if (type === 'rock') c.copy(C(PAINT[k].rock[0])).lerp(C(PAINT[k].rock[1]), R() * 0.6); } im.setColorAt(i, c); }); im.receiveShadow = true; im.computeBoundingSphere(); im.name = type; land.add(im); return im; };
  const mat = leafMat(), swap = [], near = []; for (const t in list) list[t].forEach(L => { if (!L?.length) return; if (t.startsWith('f:')) { const im = inst(flowerGeo(t.slice(2)), mat, L, t); im.userData.veg = 'tuft'; im.castShadow = false; near.push([im, 110]); return; } const tree = SPECIES[t].h > 2, lo = plantGeo(t, 0), hi = plantGeo(t, 1), far = plantGeo(t, -1), im = inst(level ? hi : lo, mat, L, t); im.castShadow = tree || level > 1 && t === 'bush'; if (!tree) { im.userData.veg = 'tuft'; near.push([im, t === 'rock' ? 190 : 150]); } swap.push([im, hi, lo, far]); });
  if (tufts.length) { const sl = big ? 4 : 1, by = [...Array(sl)].map(() => []); for (const e of tufts) by[big ? Math.floor((Math.atan2(e[2], e[0]) / TAU + 1) % 1 * 4) : 0].push(e); for (const L of by) if (L.length) { const im = inst(grassGeo(level), grassMat(), L, 'tuft'); im.userData.veg = 'tuft'; im.castShadow = false; near.push([im, 90]); } }
  const tree = t => (SPECIES[t]?.h || 0) > 2, w = p => p.boundingSphere.center.clone().applyMatrix4(land.matrixWorld); land.updateWorldMatrix(true, false);
  for (const [im, hi, lo, far] of swap) { const p = w(im), from = tree(im.name) ? [0, 24, 48] : [0, 10, 24], mid = [16, 46, 105]; W.lods.push({ x: p.x, z: p.z, r: im.boundingSphere.radius, set: d => { const g = level && d < from[W.now] ? hi : d < mid[W.now] ? lo : far; if (im.geometry !== g) im.geometry = g; } }); }
  const thin = [0.4, 0.66, 1]; for (const [im, far] of near) { const p = w(im), full = im.count; W.lods.push({ x: p.x, z: p.z, r: im.boundingSphere.radius, set: d => { im.visible = d < far * [0.5, 0.75, 1][W.now] && (W.now > 0 || im.name !== 'tuft'); if (!im.visible) return; const n = Math.round(full * thin[W.now] / thin[level]); if (im.count !== n) im.count = n; } }); }
  return list;
}
const grassG = {}; const grassGeo = l => grassG[l] ||= tuftGeo(l === 2 ? 9 : 6);
export { mergeGeometries, noise2, smooth };
