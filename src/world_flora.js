// Plants of a mild rocky coast: oaks, olive trees, birches, cherries, umbrella pines, cypresses, and meadows with their dry grass and flowers.
// Every species grows once at start-up (core/foliage.js), near, further and far. One forest for the whole archipelago shares out its trees between these three as the camera moves.
// Everything stays away from the lesson.
import * as THREE from 'three';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { rng, clamp, lerp, smooth, noise2, noise3 } from './core/noise.js';
import { gridAt, wayAt, SHAPES, opening } from './world_shape.js';
import { gridOf, groundColor, PAINT, FINE } from './world_terrain.js';
import { drain } from './core/works.js';
import { bareAt } from './world_rock.js';
import { leafMat as plainLeaf } from './world_mat.js';
import { Builder, xf } from './core/kit.js';
import { V as F3, sculpting } from './core/sculpt.js';
import { Foliage, grow, leafMat, leafDepth } from './core/foliage.js';
import { Sight } from './core/sight.js';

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

// ---------- species ----------
/** h: height at scale 1 ; wood: how it grows ; cut, n, size, r: the twigs at each tip (how many, how large, how far round it) ; tones: from the shade to the light */
const TREES = {
  oak: { h: 5.0, bark: '#7d6c59', wood: { r: 0.24, seed: 3, first: 0.30, kids: [8, 4], reach: 0.42, rise: 0.42 }, cut: 'broad', n: 24, size: 0.66, r: [0.86, 0.62, 0.86], tones: ['#4c662c', '#7c9440'] },
  olive: { h: 4.3, bark: '#8d8376', wood: { r: 0.30, seed: 8, first: 0.24, kids: [6, 4], reach: 0.50, rise: 0.34, lean: 0.13 }, cut: 'olive', n: 21, size: 0.66, r: [0.74, 0.52, 0.74], tones: ['#66754f', '#a3ae88'] },
  birch: { h: 5.8, bark: '#d6d0c3', wood: { r: 0.12, seed: 14, first: 0.34, kids: [10, 3], reach: 0.27, rise: 0.62, lean: 0.045 }, cut: 'broad', n: 17, size: 0.46, r: [0.62, 0.62, 0.62], tones: ['#83913a', '#c4b04c'], droop: 0.35 },
  maple: { h: 4.8, bark: '#66564a', wood: { r: 0.19, seed: 9, first: 0.28, kids: [7, 4], reach: 0.48, rise: 0.36 }, cut: 'maple', n: 18, size: 0.56, r: [0.80, 0.40, 0.80], tones: ['#8c3a24', '#c8622e'], flat: 0.35 },
  cherry: { h: 4.9, bark: '#5b4c44', wood: { r: 0.20, seed: 12, first: 0.28, kids: [7, 4], reach: 0.47, rise: 0.46 }, cut: 'blossom', n: 17, size: 0.64, r: [0.78, 0.52, 0.78], tones: ['#6d7a42', '#8a8f55'], two: ['#dfa9b4', '#f8e3e2'] },
  weeper: { h: 5.0, bark: '#7a6d5c', wood: { r: 0.25, seed: 21, first: 0.40, kids: [8, 3], reach: 0.40, rise: 0.62, bow: -0.25 }, cut: 'olive', n: 26, size: 0.80, r: [0.55, 1.15, 0.55], tones: ['#5d7b45', '#a0b161'], droop: 1.7, low: 0.55 },
  parasol: { h: 5.2, bark: '#93674c', wood: { r: 0.21, seed: 5, first: 0.66, kids: [8, 4], reach: 0.42, rise: 0.34, lean: 0.07 }, cut: 'pine', n: 19, size: 0.58, r: [0.92, 0.30, 0.92], tones: ['#3f5a34', '#6d8a45'], rise: 0.9, flat: 0.25 },
  windpine: { h: 5.0, bark: '#8a614a', wood: { r: 0.22, seed: 31, first: 0.46, kids: [7, 4], reach: 0.46, rise: 0.16, lean: 0.12 }, cut: 'pine', n: 19, size: 0.58, r: [0.90, 0.30, 0.90], tones: ['#3c5636', '#67824a'], rise: 0.9, flat: 0.25, blown: 0.22 },
  spruce: { h: 5.8, bark: '#6e5848', wood: { r: 0.17, seed: 17, first: 0.10, kids: [26, 2], reach: 0.30, rise: -0.10, bow: 0.22, lean: 0.01, top: true }, cut: 'pine', n: 10, size: 0.62, r: [0.52, 0.22, 0.52], tones: ['#2f4a34', '#56744a'], rise: 0.3, flat: 0.55 },
  snowfir: { h: 5.8, bark: '#6a5b50', wood: { r: 0.17, seed: 17, first: 0.10, kids: [26, 2], reach: 0.30, rise: -0.10, bow: 0.22, lean: 0.01, top: true }, cut: 'pine', n: 10, size: 0.62, r: [0.52, 0.22, 0.52], tones: ['#3c5548', '#f3f7fa'], rise: 0.3, flat: 0.55 },
  cypress: { h: 5.6, bark: '#7a6555', wood: { r: 0.13, seed: 2, first: 0.9, kids: [], top: true, lean: 0.01 }, cut: 'pine', flame: [0.62, 640, 0.50], tones: ['#33502f', '#5f7c41'], rise: 1.5 },
  mintflame: { h: 5.6, bark: '#7a6555', wood: { r: 0.13, seed: 2, first: 0.9, kids: [], top: true, lean: 0.01 }, cut: 'pine', flame: [0.66, 640, 0.52], tones: ['#3d5f50', '#7b9d7c'], rise: 1.5 },
};
/** one tree, q: 2 near, 1 further away, 0 far. The wood (null when it is too thin to be seen) and the leaves */
function* tree(k, q) {
  const T = TREES[k], G = grow({ h: T.h, ...T.wood, fine: q }), F = new Foliage(T.wood.seed), [c0, c1] = T.tones, dens = [0.10, 0.30, 1][q], big = [2.5, 1.62, 1][q]; let tips = G.tips.filter(p => p[1] > T.h * 0.12);
  if (!q && tips.length > 24) { const s = Math.ceil(tips.length / 18); tips = tips.filter((_, i) => i % s === 0); } const few = q ? 1 : Math.min(3, G.tips.length / Math.max(1, tips.length));
  if (T.flame) { const [w, n, size] = T.flame, H = T.h, N = Math.round(n * (q ? dens : 0.11)); // a flame: rings of upright twigs, wide at a third of its height
    for (let i = 0; i < N; i++) { const t = (i + F.R()) / N, a = i * 2.39996, r = w * Math.pow(Math.sin(Math.PI * Math.min(1, 0.10 + t * 0.90)), 0.75) * (0.55 + 0.45 * F.R()), y = 0.25 + t * (H - 0.75), s = size * big * (1.1 - 0.45 * t) * (0.8 + F.R() * 0.4), n3 = V(Math.cos(a), 0.45, Math.sin(a)).normalize(), up = V(Math.cos(a) * 0.32, 1, Math.sin(a) * 0.32).normalize(), sd = V(-Math.sin(a) + (F.R() - 0.5), 0, Math.cos(a) + (F.R() - 0.5)).normalize(); F.card(T.cut, V(Math.cos(a) * r, y - s * 0.4, Math.sin(a) * r), up, sd, s, { n: n3, color: C(c0).lerp(C(c1), clamp(t * 0.6 + F.R() * 0.5)), k: 0.55 + 0.5 * r / w, flex: 0.05 + 0.10 * t, root: 0.6 }); }
  } else { let y0 = 1e9, y1 = -1e9, R = 0; for (const p of tips) { y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); R = Math.max(R, Math.hypot(p[0], p[2])); } const yc = (y0 + y1) / 2 - 0.2, ar = Math.max(R, (y1 - y0) / 2) + T.r[0] * 0.8, tone = (t, y) => C(c0).lerp(C(c1), clamp(0.25 + 0.5 * t + 0.35 * (y - yc) / ar));
    let n = 0; for (const p of tips) { if (q && !(++n % (q > 1 ? 8 : 24))) yield k; F.cloud(T.cut, [p[0], p[1] - (T.low || 0), p[2]], T.r.map(v => v * (q ? 1 : 1.25)), Math.max(2, Math.round(T.n * dens * few)), T.size * big, { color: t => tone(t, p[1]), two: T.two ? C(T.two[0]).lerp(C(T.two[1]), clamp(0.3 + F.R() * 0.7)) : undefined, rise: T.rise ?? 0.25, droop: T.droop || 0, flat: T.flat || 0, hollow: 0.5, about: [0, yc, 0, ar], flex: T.size * big * 0.12 }); } }
  if (q) yield k; const b = new Builder(T.wood.seed), sh = T.blown ? new THREE.Matrix4().makeShear(0, 0, T.blown, 0, 0, 0) : null; for (const g of G.wood) b.add(g, T.bark, null, 'bark'); if (q) yield k; const w = (yield* b.building()).userData.lit; if (q) yield k; const g = F.geometry(); if (sh) { w.geometry.applyMatrix4(sh); g.applyMatrix4(sh); } return [w, g];
}
const shrub = (cut, tones, two, size = 0.40, n = 150) => q => { const F = new Foliage(cut.length * 7 + size * 100), d = [0.12, 0.38, 1][q], big = [2.3, 1.45, 1][q]; for (const [x, y, z, r] of [[0, 0.36, 0, 0.62], [0.56, 0.24, 0.16, 0.42], [-0.45, 0.26, -0.22, 0.46], [0.05, 0.22, 0.46, 0.38]]) F.cloud(cut, [x, y, z], [r, r * 0.86, r], Math.max(3, Math.round(n * d * r)), size * big, { color: t => C(tones[0]).lerp(C(tones[1]), t), two, hollow: 0.4, about: [0, 0.1, 0, 1.0], flex: 0.03 }); return [null, F.geometry()]; };
/** three broken stones that have lain here for ever */
const stones = function* (q) { const b = new Builder(39); for (const [x, y, z, s, k] of [[0, 0.10, 0, 0.62, 1], [0.78, 0.02, 0.24, 0.36, 2], [-0.44, 0.0, 0.58, 0.25, 3]]) { const R = rng(k * 77); let f = F3.egg(0, 0, 0, s * 1.05, s * 0.74, s * 0.92); for (let i = 0; i < 9; i++) { const a = R() * TAU, e = (R() - 0.25) * 1.2, n = V(Math.cos(a) * Math.cos(e), Math.sin(e), Math.sin(a) * Math.cos(e)); f = F3.both(s * 0.12, f, F3.half(n.x, n.y, n.z, s * (0.60 + R() * 0.24))); } yield 'rock'; b.add(yield* sculpting(F3.skin(f, (u, v, w) => 0.03 * s * noise3(u / s * 3 + k * 9, v / s * 3, w / s * 3)), { min: [-s * 1.2, -s, -s * 1.2], max: [s * 1.2, s, s * 1.2], cell: s * [0.42, 0.24, 0.13][q] }), '#ffffff', xf(x, y, z, 0, k * 1.7), 'stone'); } yield 'rock'; return [(yield* b.building()).userData.lit, null]; };
/** h: height of the plant at scale 1 */
export const SPECIES = Object.fromEntries(Object.entries(TREES).map(([k, t]) => [k, { h: t.h, make: q => tree(k, q) }]));
Object.assign(SPECIES, { palm: SPECIES.parasol, bush: { h: 0.95, make: shrub('small', ['#3f5a2c', '#77903f']) }, bloom: { h: 0.95, make: shrub('blossom', ['#5a7038', '#7d9048'], '#cfc4e2', 0.46, 120) }, rock: { h: 0.6, make: stones },
  lily: { h: 0.3, make: () => { const S = new Sprig(43), pad = (x, z, r, a0) => { const c = V(x, 0.03, z); for (let i = 0; i < 14; i++) { const a = a0 + i / 15 * TAU, b = a0 + (i + 1) / 15 * TAU; S.tri(c, V(x + Math.cos(b) * r, 0.04, z + Math.sin(b) * r), V(x + Math.cos(a) * r, 0.04, z + Math.sin(a) * r), _up, C('#4f7043').lerp(C('#7d9a5a'), r), 0.1); } }; pad(0, 0, 0.42, 0); pad(0.7, 0.3, 0.3, 2); pad(-0.35, 0.66, 0.26, 4); for (const [n, r, h] of [[8, 0.17, 0.09], [6, 0.1, 0.16]]) for (let i = 0; i < n; i++) { const a = i / n * TAU + h * 5, s = V(-Math.sin(a), 0, Math.cos(a)), o = V(0.05, 0.05, 0.02); S.tri(o.clone().addScaledVector(s, 0.05), o.clone().addScaledVector(s, -0.05), V(0.05 + Math.cos(a) * r, 0.05 + h, 0.02 + Math.sin(a) * r), V(Math.cos(a) * 0.3, 1, Math.sin(a) * 0.3).normalize(), C('#f4ece6'), 0.1); } return S; } },
});
/** a plant as it is seen from near (2), from further away (1) or from far (0): made once, in small pieces */
const cache = {}, begun = {}, making = function* (k, q) {
  const id = k + q; while (!cache[id]) { const g = begun[id] ||= (function* () { let g = SPECIES[k].make(q); if (g.next) g = yield* g; cache[id] = g; })(); let x; /* two islands may need the same one: they make it together */ try { x = g.next(); } catch (e) { delete begun[id]; throw e; } if (x.done) delete begun[id]; else yield x.value; } return cache[id];
};

/** every tree and bush of the archipelago. add() plants one, update() gives each of them the drawing that fits its distance: two draw calls for each species and distance */
export class Forest {
  /** rides: the trees stand on something that moves; the group must then be put inside it */
  constructor(level, rides = false) { this.level = level; this.rides = rides; this.group = new THREE.Group(); this.group.userData.veg = 'forest'; this.group.name = 'forest'; this.by = {}; this.sets = null; this.lands = new Set(); /** plants that step out of the picture for a while (without) */ this.apart = null; this.eye = new THREE.Vector3(1e9, 0, 0); this.sum = ''; }
  /** m: place in the space of land ; tint: multiplies its colours */
  add(type, land, m, tint = null) { (this.by[SPECIES[type] ? type : 'oak'] ||= []).push({ land, m, tint }); return this; }
  build() { drain(this.growing()); return this; }
  /** plants: a Set of entries of the lists (see sets) that are not drawn until the next call, null to show them all again */
  without(plants) { this.apart = plants; this.sum = ''; }
  /** makes what has been planted since the last time. The kinds that have new trees get larger lists: their forms stay */
  *growing() {
    const p = V(), white = new THREE.Color(1, 1, 1), last = this.level ? 3 : 2; this.sets ||= []; for (const k in this.by) { if (this.sets.find(s => s.k === k)?.n === this.by[k].length) continue; for (let q = 0; q < last; q++) { yield k; yield* making(k, q); } /* the forms first. From here to the end without a pause: another island may plant the same kind meanwhile */ const L = this.by[k], tall = SPECIES[k].h > 2, old = this.sets.find(s => s.k === k), S = old || { k, L, tall, q: [], n: 0 }, n = L.length; if (S.n === n) continue; for (let i = S.n; i < n; i++) { const e = L[i]; this.lands.add(e.land); e.land.updateWorldMatrix(true, false); e.w = e.land.matrixWorld.clone().multiply(e.m); p.setFromMatrixPosition(e.w); e.x = p.x; e.y = p.y; e.z = p.z; e.s = e.w.getMaxScaleOnAxis(); e.q = -1; if (this.rides) e.w = e.m; const c = noise2(p.x * 0.31, p.z * 0.31) * 0.10 + 1.0; e.c = (e.tint ? C(e.tint) : white.clone()).multiplyScalar(c); e.c.r *= 1 + noise2(p.z * 0.7, p.x * 0.7) * 0.05; }
      const now = []; for (let q = 0; q < 3; q++) { if (q >= last) { now.push(null); continue; } const [w, g] = cache[k + q], M = []; for (const [geo, mat] of [[w?.geometry, w?.material], [g, leafMat()]]) if (geo) { const im = new THREE.InstancedMesh(geo, mat, n); im.count = 0; im.frustumCulled = false; im.receiveShadow = true; im.castShadow = tall ? true : q > 0 && this.level > 1; if (geo === g) im.customDepthMaterial = leafDepth(); im.near = im.all = 0; im.onBeforeShadow = (r, o, c, sun) => { im.seen = im.count; im.count = sun === this.sight?.sun ? im.near : im.all; }; im.onAfterShadow = () => { im.count = im.seen; }; im.setColorAt(0, white); im.name = 'plant ' + k; M.push(im); } now.push(M); }
      if (!old) { S.up = S.r = 0; /* a ball round any plant of this kind */ for (const q of [0, 1]) for (const g of [cache[k + q][0]?.geometry, cache[k + q][1]]) if (g) { if (!g.boundingSphere) g.computeBoundingSphere(); const { center: c, radius: r } = g.boundingSphere; S.up ||= c.y; S.r = Math.max(S.r, r + Math.hypot(c.x, c.y - S.up, c.z)); } }
      for (const M of S.q) M?.forEach(im => { this.group.remove(im); im.dispose(); }); for (const M of now) M?.forEach(im => this.group.add(im)); S.q = now; S.n = n; S.fresh = true; this.eye.set(1e9, 0, 0); if (!old) this.sets.push(S); }
  }
  /** now: quality 0..2. Which drawing each of them has */
  update(cam, now) {
    if (!this.sets) return; let sum = '' + now; for (const l of this.lands) sum += l.visible && l.parent.visible ? 1 : 0; if (sum === this.sum && Math.hypot(cam.x - this.eye.x, cam.z - this.eye.z) < 1.5) return; this.sum = sum; this.eye.copy(cam);
    for (const S of this.sets) { const a = S.tall ? [0, 18, 34][now] : [0, 10, 20][now], b = S.tall ? [18, 52, 105][now] : [10, 34, 66][now], end = S.tall ? 1e9 : [60, 130, 200][now]; for (let i = 0; i < S.n; i++) { const e = S.L[i]; e.q = -1; if (!e.land.visible || !e.land.parent.visible || this.apart?.has(e)) continue; const d = Math.hypot(cam.x - e.x, cam.z - e.z); if (d > end) continue; e.q = d < a ? 2 : d < b ? 1 : 0; if (!S.q[e.q]) e.q = 1; } }
    this.write();
  }
  /** just before a picture (sight.js): the trees that it shows are the only ones that are drawn, and the only ones that the near shadow map draws are those whose shadow is in it. The wide one has them all */
  face(cam, env) { if (this.sets && !this.rides && (this.sight ||= new Sight()).look(cam, env)) this.write(); }
  /** in each list: those that are seen and throw a shadow in the picture, those that are seen, those whose shadow alone is seen, the others */
  write() {
    const s = this.sight; for (const S of this.sets) {
      const T = [0, 1, 2].map(() => [0, 0, 0, 0, 0]); let fresh = S.fresh; for (let i = 0; i < S.n; i++) { const e = S.L[i]; let v = -1; if (e.q >= 0) { const y = e.y + S.up * e.s, r = S.r * e.s, a = !s || s.sees(e.x, y, e.z, r), b = !s || s.shades(e.x, y, e.z, r); e.k = a ? b ? 0 : 1 : b ? 2 : 3; T[e.q][e.k + 1]++; v = e.q * 4 + e.k; } if (e.v !== v) { e.v = v; fresh = true; } }
      S.fresh = false; if (!fresh) continue; /* every plant of this kind is in the same list as before */
      S.q.forEach((M, q) => { const t = T[q]; for (let i = 1; i < 5; i++) t[i] += t[i - 1]; M?.forEach(im => { im.count = t[2]; im.near = t[3] > t[2] ? t[3] : t[1]; im.all = t[4]; im.visible = t[4] > 0; if (t[4]) { im.instanceMatrix.needsUpdate = true; im.instanceColor.needsUpdate = true; } }); });
      for (let i = 0; i < S.n; i++) { const e = S.L[i]; if (e.q < 0) continue; const n = T[e.q][e.k]++; for (const im of S.q[e.q]) { im.setMatrixAt(n, e.w); im.setColorAt(n, e.c); } }
    }
  }
}
/** a tuft of the meadow, drawn n times: short grass, tall dry grass, flowers */
const tuftG = {}; const tuftGeo = (kind, cards) => tuftG[kind + cards] ||= (() => { const F = new Foliage(51 + kind.length), [cut, h, two] = TUFT[kind], wild = !!cut.pop, n = kind === 'grass' ? 3 : wild ? cut.length : 2; for (let i = 0; i < n; i++) F.tuft(wild ? cut[i] : cut, (F.R() - 0.5) * (wild ? 0.9 : 0.55), 0, (F.R() - 0.5) * (wild ? 0.9 : 0.55), h * (wild ? 0.5 + i / n * 0.8 : 0.8 + F.R() * 0.4), { cards, color: '#ffffff', two, flex: h * 0.34, lean: wild ? 0.62 : 0.3 }); return F.geometry(); })();
const TUFT = { grass: ['grass', 0.42], dune: [['grass', 'grass', 'reed', 'grass'], 0.70, '#d2c08a'], dry: ['reed', 0.78, '#8f7d5a'], daisy: ['bloom', 0.42, '#f2efe6'], poppy: ['bloom', 0.50, '#c4583c'], lavender: ['bloom', 0.46, '#9a8cc4'], cream: ['bloom', 0.42, '#dcc25a'] };

/** what grows where. trees: species -> [count, smallest, largest, lowest ground, highest ground]; flowers: kind -> [patches, per patch, radius]. Two trees per island at most */
export const GARDEN = {
  forge: { trees: { windpine: [15, 0.75, 1.15, 2.2, 13], cypress: [9, 0.7, 1.05, 2.2, 13] }, small: { bush: [23, 0.5, 1.2, 2], rock: [12, 0.5, 1.5, 0.4] }, flowers: { cream: [7, 16, 2.6] }, grass: 0.75, bushTint: '#d8d6b4' },
  phares: { trees: { parasol: [20, 0.75, 1.2, 1.5, 11], oak: [9, 0.6, 0.85, 2, 9] }, small: { bush: [31, 0.5, 1.2, 1.8], rock: [10, 0.5, 1.3, 0.3] }, flowers: { daisy: [6, 12, 2.4] }, grass: 0.75 },
  ancre: { trees: { cypress: [20, 0.75, 1.2, 2, 20], olive: [15, 0.6, 0.9, 1.8, 18] }, small: { bush: [26, 0.5, 1.1, 1.7], rock: [10, 0.5, 1.4, 0.4] }, flowers: { lavender: [7, 16, 2.6] }, grass: 0.65, bushTint: '#e4e8cc' },
  fourches: { trees: { birch: [27, 0.7, 1.15, 1.8, 24], cypress: [10, 0.7, 1.1, 2.4, 28] }, small: { bush: [26, 0.5, 1.1, 1.8], rock: [12, 0.6, 1.6, 0.4] }, flowers: { cream: [5, 10, 2.4] }, grass: 0.7, bushTint: '#efdcb4' },
  jumeaux: { trees: { oak: [26, 0.8, 1.2, 1.9, 16], cypress: [8, 0.7, 1, 2, 14] }, small: { bush: [31, 0.5, 1.2, 1.8], rock: [8, 0.5, 1.2, 0.4] }, flowers: { daisy: [9, 14, 3], cream: [5, 12, 2.6] }, grass: 0.95 },
  genesis: { trees: { weeper: [22, 0.75, 1.15, 1.9, 18], mintflame: [9, 0.7, 1, 1.9, 18] }, small: { bush: [31, 0.5, 1.2, 1.8], rock: [10, 0.5, 1.4, 0.4] }, flowers: { lavender: [7, 13, 2.6] }, grass: 0.75, bushTint: '#cfe6da' },
  pali: { trees: { cherry: [24, 0.75, 1.15, 1.7, 14], windpine: [8, 0.7, 1, 2, 14] }, small: { bush: [29, 0.5, 1.1, 1.8], rock: [10, 0.5, 1.4, 0.4] }, flowers: { poppy: [8, 13, 2.6] }, grass: 0.8 },
  observatoire: { trees: { spruce: [60, 0.75, 1.3, 2, 26], oak: [24, 0.75, 1.1, 1.9, 13] }, small: { bush: [57, 0.5, 1.2, 1.8], rock: [20, 0.6, 1.9, 0.4, 34] }, flowers: { daisy: [12, 14, 3], lavender: [6, 14, 2.6] }, grass: 1 },
};
/** never plant a tall thing between the cameras of the chapters and the plaza */
export const clearH = (S, x, z) => { if (opening(S, x, z) > 0.5) return 1.2; /* behind the lesson: the sea and the sky */ const a = Math.atan2(x, z) * 180 / Math.PI, r = Math.hypot(x, z); return a > -58 && a < 46 ? Math.max(0.9, (r - S.plaza - 5) * (S.py ? 0.1 : 0.18)) : 99; };

/** plants one island. occ: circles already taken [x, z, r]; extra: plants asked by the composition */
export function* planting(k, isle, W, level, { occ = [], extra = [] } = {}) {
  const S = SHAPES[k], A = GARDEN[k], G = gridOf(k), R = rng(S.seed * 77), dens = [0.4, 0.68, 1][level], land = isle.land, H = (x, z) => gridAt(G, x, z), big = S.R > 60, sectors = big ? 4 : 1, taken = occ.map(o => [...o]); void sectors;
  const slope = (x, z) => Math.hypot(H(x + 0.8, z) - H(x - 0.8, z), H(x, z + 0.8) - H(x, z - 0.8)) / 1.6, wet = (x, z, m) => (S.ponds || []).some(p => Math.hypot(x - p[0], z - p[1]) < p[2] * 1.1 + m) || G.streams.some(s => s.q.some(q => Math.hypot(q[0] - x, q[1] - z) < s.w + m));
  const roofed = (x, z) => { if (!G.top) return false; const i = Math.round((x + G.ext) / G.cell), j = Math.round((z + G.ext) / G.cell); return G.top[j * G.N + i] > -50; }, busy = (x, z, m) => taken.some(o => Math.hypot(o[0] - x, o[1] - z) < o[2] + m) || (S.pads || []).some(p => Math.hypot(p[0] - x, p[1] - z) < p[2] + m);
  const list = {}, put = (type, x, y, z, s, yaw = R() * TAU, tint = null) => { const sec = big ? Math.floor((Math.atan2(z, x) / TAU + 1) % 1 * 4) : 0; ((list[type] ||= [])[sec] ||= []).push([x, y, z, s, yaw, tint]); };
  // where the rock comes out the ground is a little lower than the relief says: a trunk stands deeper, and nothing small grows
  const rock = (x, z) => G.bare ? bareAt(G, x, z) : 0, sunk = (x, z) => 0.7 * smooth(0.45, 0.85, rock(x, z));
  // groves: a few trees close together, then nothing for a while. per: how many in one grove
  const r0 = S.plaza + 9.5, find = (tries, y0, y1, sl, m, tall, fn, per = 1, wide = 9) => { let c = 0, ctr = null; while (tries-- > 0) { const a = R() * TAU, r = lerp(r0, S.R * 1.18, Math.sqrt(R())), near = ctr && c % per; let x = Math.sin(a) * r, z = Math.cos(a) * r; if (near) { const d = R() * TAU, e = Math.sqrt(R()) * wide; x = ctr[0] + Math.cos(d) * e; z = ctr[1] + Math.sin(d) * e; } if (Math.hypot(x, z) < r0) continue; const y = H(x, z); if (y < y0 || y > y1 || slope(x, z) > sl || wayAt(G, x, z) > 0.05 || roofed(x, z)) continue; if (tall > clearH(S, x, z) || busy(x, z, m) || wet(x, z, m * 0.6)) continue; if (!near) ctr = [x, z]; if (fn(x, y, z) === false) return c; c++; } return c; };
  for (const t in A.trees) { yield 'trees'; const [n, s0, s1, y0, y1] = A.trees[t], N = Math.round(n * (level ? 1 : 0.6)); let left = N; find(N * 60, y0, y1, 0.8, 1.3, SPECIES[t].h * s1, (x, y, z) => { const s = lerp(s0, s1, R()); put(t, x, y - 0.12 - sunk(x, z), z, s); taken.push([x, z, 1.1 * s]); return --left > 0; }, 5, 6.5); }
  for (const e of extra) for (const q of e.at) { const y = H(q[0], q[1]); if (y > 0.25) put(e.type, q[0], y - 0.05, q[1], q[2] || 1, q[3], e.tint); }
  for (const t in A.small) { yield 'bushes'; const [n, s0, s1, y0, y1 = 30] = A.small[t], N = Math.round(n * (0.5 + 0.5 * dens)); let left = N; find(N * 40, y0, y1, t === 'rock' ? 1.2 : 0.8, 0.5, SPECIES[t].h * s1, (x, y, z) => { put(t, x, y - 0.06 - sunk(x, z), z, lerp(s0, s1, R())); return --left > 0; }, 3, 4); }
  for (const p of S.ponds || []) if (k !== 'forge') { const m = Math.round(p[2] * 0.8); for (let i = 0; i < m; i++) { const a = R() * TAU, r = p[2] * (0.5 + R() * 0.35); put('lily', p[0] + Math.sin(a) * r, p[3] + 0.01, p[1] + Math.cos(a) * r, 0.8 + R() * 0.7); } }
  for (const t in A.flowers) { yield 'flowers'; const [n, m, rad] = A.flowers[t], M = Math.round(m * (0.4 + 0.6 * dens)); let left = n; find(n * 40, 1.7, 26, 0.6, 0.2, 0.4, (x, y, z) => { for (let i = 0; i < M; i++) { const a = R() * TAU, r = Math.sqrt(R()) * rad, u = x + Math.cos(a) * r, w = z + Math.sin(a) * r, h = H(u, w); if (Math.hypot(u, w) < S.plaza + 4 || h < 1.7 || slope(u, w) > 0.8 || wayAt(G, u, w) > 0.2 || busy(u, w, 0) || wet(u, w, 0.2) || rock(u, w) > 0.42) continue; put('f:' + t, u, h - 0.02, w, 0.8 + R() * 0.6); } return --left > 0; }); }
  // meadow: tufts in patches, denser and taller in the middle; none on the sand, none against the plaza. Dry stems stand in the thin places
  const low = { grass: [], dry: [] }, gN = Math.round((big ? 5200 : 3600) * A.grass * [0, 0.30, 1][level]), col = new THREE.Color(); if (gN) { let tr = gN * 9, c = 0; while (c < gN && tr--) { if (tr % 700 === 0) yield 'meadow'; const a = R() * TAU, r = lerp(S.plaza + 2.2, S.R * 1.08, Math.pow(R(), 0.80)), x = Math.sin(a) * r, z = Math.cos(a) * r, y = H(x, z), bare = rock(x, z), lip = smooth(0.10, 0.24, bare), /* the edge above the stone always wears long grass */ w0 = smooth(-0.25, 0.45, noise2(x * 0.13 + S.seed, z * 0.13) + 0.25 * noise2(x * 0.4, z * 0.4 + S.seed)) * smooth(S.plaza + 1.6, S.plaza + 5, r), w = Math.max(lip * 0.6, w0); if (R() > w || y < 1.6 || y > (S.py ? 27 : 24) || slope(x, z) > 0.8 + lip * 0.5 || wayAt(G, x, z) > 0.30 || roofed(x, z) || (S.pads || []).some(p => Math.hypot(p[0] - x, p[1] - z) < p[2] - 0.4) || wet(x, z, 0) || bare > 0.42) continue; const dry = R() < 0.05 + 0.16 * smooth(0.2, 0.7, noise2(x * 0.09 - 5, z * 0.09 + S.seed)) * (1.2 - w); low[dry ? 'dry' : 'grass'].push([x, y - 0.03, z, (0.62 + R() * 0.5) * (0.48 + 0.67 * w0), R() * TAU, dry ? col.set('#9a9270').clone().multiplyScalar(0.8 + R() * 0.3) : groundColor(k, x, z, col).clone().multiplyScalar((1.05 + R() * 0.3) * (1 - 0.3 * lip))]); c++; } }
  // where the turf gives way to the sand grows long grass, in drifts: the meadow never ends on a clean line. Short tufts lean over the paths
  if (level) { low.dune = []; const N = G.N, m0 = [0, 0.62, 1][level], pale = C('#cbbd86'); for (let j = 1; j < N - 1; j++) { if (j % 12 === 11) yield 'dunes'; for (let i = 1; i < N - 1; i++) { const h = G.H[j * N + i], x = i * G.cell - G.ext + (R() - 0.5) * G.cell, z = j * G.cell - G.ext + (R() - 0.5) * G.cell, w = wayAt(G, x, z); if (h < 1.10 || h > 24) continue;
    const shore = h < 2.3 && w < 0.22 ? smooth(1.05, 1.30, h) * smooth(2.3, 1.55, h) * smooth(-0.38, 0.10, noise2(x * 0.13 + S.seed * 3, z * 0.13) + 0.3 * noise2(x * 0.5, z * 0.5)) * 0.95 : 0, side = w > 0.12 && w < 0.44 && h > 1.5 && Math.hypot(x, z) > S.plaza + 1.2 ? 0.34 * smooth(-0.3, 0.2, noise2(x * 0.3, z * 0.3 + S.seed)) : 0; if (R() > (shore + side) * m0 || slope(x, z) > (shore ? 1.9 : 0.9) || roofed(x, z) || wet(x, z, 0) || rock(x, z) > (shore ? 0.55 : 0.40) || (S.pads || []).some(p => Math.hypot(p[0] - x, p[1] - z) < p[2])) continue;
    if (shore) for (let q = 0, big = 0.66 + R() * 0.60; q < 4; q++) { const u = q ? x + (R() - 0.5) * 1.5 : x, v = q ? z + (R() - 0.5) * 1.5 : z, y = H(u, v); if (y < 1.0 || y > 2.7) continue; low.dune.push([u, y - 0.05, v, big * (q ? 0.62 + R() * 0.36 : 1), R() * TAU, groundColor(k, u, v, col).clone().lerp(pale, 0.25 + R() * 0.5).multiplyScalar(1.05 + R() * 0.35)]); } else low.grass.push([x, H(x, z) - 0.03, z, 0.42 + R() * 0.42, R() * TAU, groundColor(k, x, z, col).clone().lerp(pale, 0.25).multiplyScalar(1.0 + R() * 0.25)]); } } }
  yield 'plants'; for (const t in list) list[t].forEach(L => L?.forEach(e => { if (t.startsWith('f:')) { (low[t.slice(2)] ||= []).push([e[0], e[1], e[2], e[3] * 0.9, e[4], groundColor(k, e[0], e[2], col).clone().multiplyScalar(1.2)]); return; }
    const m = new THREE.Matrix4().compose(V(e[0], e[1], e[2]), new THREE.Quaternion().setFromAxisAngle(_up, e[4]), V(e[3], e[3] * (0.90 + R() * 0.2), e[3])); if (t === 'lily') { (low.lily ||= []).push(m); return; } W.forest.add(t, land, m, t === 'rock' ? '#' + C(PAINT[k].rock[0]).lerp(C(PAINT[k].rock[1]), R()).getHexString() : e[5] || (t === 'bush' ? A.bushTint : null)); }));
  // ----- low plants, one mesh for each quarter of a large island -----
  land.updateWorldMatrix(true, false); const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), pos = V(), sc = V(), thin = [0, 0.5, 1]; for (const t in low) { yield 'tufts'; if (t === 'lily') { const im = new THREE.InstancedMesh(lily(), plainLeaf(), low.lily.length); low.lily.forEach((m, i) => im.setMatrixAt(i, m)); im.receiveShadow = true; im.name = 'lily'; im.userData.veg = 'tuft'; land.add(im); continue; }
    const sl = big ? 4 : 1, by = [...Array(sl)].map(() => []); for (const e of low[t]) by[big ? Math.floor((Math.atan2(e[2], e[0]) / TAU + 1) % 1 * 4) : 0].push(e);
    for (const L of by) if (L.length) { yield 'tufts'; const im = new THREE.InstancedMesh(tuftGeo(t, level > 1 && t !== 'dune' ? 3 : 2), leafMat(t === 'dune' ? [0, 120, 180][level] : level > 1 ? 120 : 60), L.length); L.forEach((e, i) => { m4.compose(pos.set(e[0], e[1], e[2]), q.setFromAxisAngle(_up, e[4]), sc.setScalar(e[3])); im.setMatrixAt(i, m4); im.setColorAt(i, e[5]); }); im.receiveShadow = true; im.computeBoundingSphere(); im.name = 'tuft'; im.userData.veg = 'tuft'; land.add(im); const p = im.boundingSphere.center.clone().applyMatrix4(land.matrixWorld), full = L.length; W.lods.push({ x: p.x, z: p.z, r: im.boundingSphere.radius, set: d => { im.visible = W.now > 0 && d < (t === 'dune' ? [0, 100, 150] : [0, 56, 90])[W.now]; if (im.visible) im.count = Math.round(full * thin[W.now] / thin[level]); } }); } }
  return list;
}
let lilyG = null; const lily = () => lilyG ||= SPECIES.lily.make().build();
export { mergeGeometries, noise2, smooth };
