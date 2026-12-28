// Ground meshes, vaults over the caves and carved rocks, all painted by the same material.
import * as THREE from 'three';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { clamp, lerp, smooth, noise2, noise3, fbm, rng, segDist } from './core/noise.js';
import { SHAPES, terrace } from './world_shape.js';
import { FINE, gridOf, grounding, vaulting } from './world_relief.js';
import { drain } from './core/works.js';
import { groundMat, MEADOW } from './world_mat.js';
import { face, seen, crease, block } from './world_rock.js';

/** what each land is made of, in colours measured on true ones. An island only leans towards one tone. bed: how fast the beds of stone change colour, moss: how much grows on the ledges */
export const PAINT = {
  forge: { grass: ['#7c7f45', '#667239', '#a39a5c'], rock: ['#c6ad8e', '#9d8269'], sand: '#c2ab84', path: '#a18a68', bed: 0.42, moss: 0.12, fire: true },
  phares: { grass: ['#6c8040', '#546c33', '#929252'], rock: ['#cbc3b6', '#9f988f'], sand: '#d2bf99', path: '#a8946f', moss: 0.35 },
  ancre: { grass: ['#7a8547', '#606f3a', '#a0995a'], rock: ['#ded2b6', '#b7a686'], sand: '#d4c099', path: '#ab9670', moss: 0.25 },
  fourches: { grass: ['#838246', '#69743a', '#ac9d5e'], rock: ['#dfc6a0', '#b99872'], sand: '#d0ba92', path: '#aa9069', moss: 0.25 },
  jumeaux: { grass: ['#6a843f', '#527034', '#8f9650'], rock: ['#d0c8b5', '#a29986'], sand: '#d1be98', path: '#a6936f', moss: 0.45 },
  genesis: { grass: ['#5f8250', '#476c43', '#86955b'], rock: ['#d4d2c5', '#a5aba0'], sand: '#d3c8ac', path: '#a39c84', moss: 0.4 },
  pali: { grass: ['#6d8a43', '#557537', '#8f9c53'], rock: ['#cac3b6', '#989388'], sand: '#d3c4a3', path: '#a3957b', moss: 0.5 },
  observatoire: { grass: ['#6d7f4c', '#56693f', '#8f9159'], rock: ['#c8c4bd', '#9a9795'], sand: '#cbb995', path: '#998d79', snow: 27, bed: 0.4, moss: 0.3 },
  winter: { grass: ['#e3e9f0', '#d3dce8', '#eef2f6'], rock: ['#c3cad2', '#98a2ad'], sand: '#dfe6ee', path: '#cfd7e0', snow: 1, moss: 0.5 },
  tiny: { grass: ['#728443', '#5a7036', '#989553'], rock: ['#d6c9b0', '#ac9e88'], sand: '#d4c099', path: '#ab9670' },
  needle: { grass: ['#7a8547', '#606f3a', '#a0995a'], rock: ['#d9ccb3', '#b2a287'], sand: '#d4c099', path: '#ab9670', moss: 0.2, open: 0.12 },
  temple: { grass: ['#6c8040', '#546c33', '#929252'], rock: ['#d5d0c3', '#aaa79c'], sand: '#d3c19c', path: '#aa9874' },
  cairn: { grass: ['#6f8045', '#576c39', '#949054'], rock: ['#c9c1b3', '#9c968a'], sand: '#cfbd97', path: '#a39474', moss: 0.35, open: 0.2 },
  tortue: { grass: ['#76853f', '#5d7134', '#9c9650'], rock: ['#c6ad85', '#998262'], sand: '#cfbd97', path: '#99825f', moss: 0.3 },
  mer: { grass: ['#6f8045', '#576c39', '#949054'], rock: ['#cfc6b4', '#a19888'], sand: '#cfbd97', path: '#a39474', moss: 0.35 },
};
const mats = {}; export const paintOf = (k, detail = 1) => mats[k + detail] ||= groundMat(PAINT[k], detail);

/** colour under a point, close enough to the shader for grass to melt into the ground */
export function groundColor(k, x, z, out) { const p = PAINT[k], c = (gc[k] ||= p.grass.map(h => new THREE.Color(h))), v = fbm(x * 0.045 + 3, z * 0.045, 3); return out.copy(c[0]).lerp(c[1], smooth(-0.3, 0.35, v)).lerp(c[2], smooth(0.1, 0.5, noise2(x * 0.06, z * 0.06 + 9)) * 0.5).multiplyScalar(MEADOW); } const gc = {};

const mesh = (R, index) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', R.P ||= new THREE.BufferAttribute(R.pos, 3)); g.setAttribute('normal', R.N ||= new THREE.BufferAttribute(R.nor, 3)); g.setAttribute('color', R.C ||= new THREE.BufferAttribute(R.col, 3)); g.setAttribute('aM', R.M ||= new THREE.BufferAttribute(R.aM, 4)); g.setIndex(new THREE.BufferAttribute(index, 1)); return g; };
/** the ground of an island in one mesh, out of the numbers of world_relief.js. Its two drawings share the same points: userData.lod = [near, far] */
export function groundMesh(k, { step = 1, detail = 1 } = {}, R = drain(grounding(k, step))) {
  const near = mesh(R, R.near), far = mesh(R, R.far), m = new THREE.Mesh(near, paintOf(k, detail)); near.boundingSphere = far.boundingSphere = new THREE.Sphere(new THREE.Vector3(R.ball[0], R.ball[1], R.ball[2]), R.ball[3]); m.castShadow = m.receiveShadow = true; m.userData.lod = [near, far]; m.userData.n = R.n; return m;
}
/** the vault of rock over a canyon, or null: ground above, cave below */
export function vaultGeo(k, R = drain(vaulting(k))) { return R && mesh(R, R.near); }

/** the geometry of a rock out of its points: sharp edges, stone, a little turf on what looks up. shade: one number per point */
export function carve(pos, idx, shade, { cap = 0.5, edge = 0.74, turf = 2.2 } = {}) {
  const q = crease(pos, idx, edge), n = q.from.length, M = new Float32Array(n * 4), C = new Float32Array(n * 3), g = new THREE.BufferGeometry();
  for (let i = 0; i < n; i++) { const up = smooth(0.80, 0.95, q.nor[i * 3 + 1]) * smooth(turf - 0.6, turf + 0.5, q.pos[i * 3 + 1]); M[i * 4] = 1 - up * cap; const s = shade ? shade[q.from[i]] : 1; C[i * 3] = s; C[i * 3 + 1] = s; C[i * 3 + 2] = s * (s < 1 ? 1.02 : 1); }
  g.setAttribute('position', new THREE.Float32BufferAttribute(q.pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(q.nor, 3)); g.setAttribute('aM', new THREE.BufferAttribute(M, 4)); g.setAttribute('color', new THREE.BufferAttribute(C, 3)); g.setIndex(new THREE.BufferAttribute(q.idx, 1)); return g;
}
// ---------- carved rocks ----------
/** a ball whose vertices are shared, so that it can be sculpted without cracks and shaded softly */
export function ico(r = 1, d = 2) { const g = new THREE.IcosahedronGeometry(r, d); g.deleteAttribute('uv'); g.deleteAttribute('normal'); const q = mergeVertices(g, 1e-3); q.computeVertexNormals(); return q; }
/** a closed shape turned around the y axis; profile [radius, y] from the bottom to the top */
export function turn(prof, seg = 24) { const pos = [], idx = [], n = prof.length; prof.forEach(([r, y]) => { for (let i = 0; i < seg; i++) { const a = i / seg * Math.PI * 2; pos.push(Math.sin(a) * r, y, Math.cos(a) * r); } }); const b = pos.length / 3; pos.push(0, prof[0][1], 0, 0, prof[n - 1][1], 0); for (let j = 0; j < n - 1; j++) for (let i = 0; i < seg; i++) { const p = j * seg + i, q = j * seg + (i + 1) % seg; idx.push(p, q, p + seg, q, q + seg, p + seg); } for (let i = 0; i < seg; i++) { idx.push((i + 1) % seg, i, b); const o = (n - 1) * seg; idx.push(o + i, o + (i + 1) % seg, b + 1); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g; }
/** gives a plain geometry the attributes of the ground: rock everywhere, grass and moss on what looks up. shade: function(x, y, z) */
export function rockAttrs(g, { rock = 1, cap = 0.55, sand = 0, shade } = {}) {
  if (!g.attributes.normal) g.computeVertexNormals(); const p = g.attributes.position, n = g.attributes.normal, M = new Float32Array(p.count * 4), C = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) { const up = smooth(0.72, 0.93, n.getY(i)); M[i * 4] = clamp(rock - up * cap); M[i * 4 + 1] = sand; const s = shade ? shade(p.getX(i), p.getY(i), p.getZ(i)) : 1; C[i * 3] = s; C[i * 3 + 1] = s; C[i * 3 + 2] = s; }
  g.setAttribute('aM', new THREE.BufferAttribute(M, 4)); g.setAttribute('color', new THREE.BufferAttribute(C, 3)); for (const a of Object.keys(g.attributes)) if (!['position', 'normal', 'aM', 'color'].includes(a)) g.deleteAttribute(a); return g;
}
/** pushes every vertex along its normal: layers of stone and bumps */
export function erode(g, { amp = 0.5, f = 0.35, strata = 0.4, sf = 0.8, seed = 1 } = {}) {
  g.computeVertexNormals(); const p = g.attributes.position, n = g.attributes.normal; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), side = 1 - Math.abs(n.getY(i)), k = noise3(x * f + seed, y * f, z * f - seed) * amp + noise2(y * sf + seed, 4) * strata * side; p.setXYZ(i, x + n.getX(i) * k, y + n.getY(i) * k * 0.6, z + n.getZ(i) * k); } g.computeVertexNormals(); return g;
}
/** a pillar of rock left alone by the sea: upright faces that meet at sharp corners, beds that stand out or have been emptied, a broken top, a foot gnawed by the waves. Base at y = -2 */
export function stackGeo(r, h, seed, { seg = 30, rows = 0, waist = 0.25, lean = 0.05 } = {}) {
  seg = cut(seg, 12); rows = cut(Math.max(10, Math.min(26, Math.round((h + 2) * 1.5))), 8); const pos = [], idx = [], shade = [], R = rng(seed * 97), lx = (R() - 0.5) * lean * h, lz = (R() - 0.5) * lean * h, nP = 6 + (seed % 2), pl = [], ta = R() * 6.283, split = R() * 6.283;
  for (let i = 0; i < nP; i++) pl.push([(i + (R() - 0.5) * 0.6) / nP * Math.PI * 2, 0.80 + R() * 0.26, (R() - 0.5) * 0.12, R() < 0.4 ? h * (0.45 + R() * 0.3) : 99]); // some faces have lost their upper part
  const put = (a, v, q, y) => { const x = Math.sin(a) * q + lx * v, z = Math.cos(a) * q + lz * v; pos.push(x, y, z); };
  for (let j = 0; j <= rows + 3; j++) { const k = Math.min(1, j / rows), in_ = [1, 0.80, 0.5, 0][Math.max(0, j - rows)]; for (let i = 0; i < seg; i++) {
    const a = (i + (j % 2) * 0.5) / seg * Math.PI * 2, y0 = -2 + (h + 2) * k, v = k, prof = 1.24 - 0.30 * v - waist * 0.5 * Math.sin(Math.PI * clamp((v - 0.05) * 1.15)); let q = 9; for (const [b, d, t, top] of pl) { const c = Math.cos(a - b); if (c > 0.12) q = Math.min(q, (d + t * v * 2 - (y0 > top ? 0.20 : 0)) / c); } q = Math.min(q, 1.12);
    face(Math.sin(a) * r * 2 + seed * 13, y0, Math.cos(a) * r * 2, seed % 9, 0.62); const f = face(Math.sin(a) * r + seed * 13, y0, Math.cos(a) * r, seed % 9, 0.62), sd = seen.shade * (1 + seen.fresh * 0.3); let rr = r * prof * q + f * Math.min(1, r * 0.34); const w = Math.abs(Math.atan2(Math.sin(a - split), Math.cos(a - split))); rr -= smooth(0.34, 0.06, w) * r * 0.34 * smooth(0.25, 0.9, v); rr *= in_;
    const top = y0 - (k === 1 ? 1 : smooth(0.8, 1, k)) * (h * 0.07 * (1 + Math.sin(a - ta)) * (0.4 + in_ * 0.6) + 0.5 * Math.max(0, noise2(Math.sin(a) * rr * 0.7 + seed, Math.cos(a) * rr * 0.7))); put(a, v, Math.max(rr, 0.01), top); shade.push(sd * (1 - smooth(0.34, 0.1, w) * 0.35 * smooth(0.25, 0.9, v))); } }
  const nr = rows + 3; for (let j = 0; j < nr; j++) for (let i = 0; i < seg; i++) { const a = j * seg + i, b = j * seg + (i + 1) % seg, c = a + seg, d = b + seg; if (j % 2) idx.push(a, b, d, a, d, c); else idx.push(a, b, c, b, d, c); }
  return carve(pos, idx, shade, { cap: 0.9 });
}
const cut = (n, m) => Math.max(m, Math.round(n * [0.55, 0.7, 1][FINE.level]));
/** a natural arch along a list of points [x, y, z, radius], from one foot to the other: a wall of the old cliff in which the sea has opened a window. Thick shoulders, a flat broken roof, blocks and cracks; the window itself stays as wide as the points say */
export function archGeo(pts, seed = 1, { n = 60, s = 22, amp = 0.5 } = {}) {
  const feet = [pts[0], pts[pts.length - 1]]; if (pts[0][1] > -1) pts = [[pts[0][0] * 1.5 - pts[1][0] * 0.5, pts[0][1] - 9, pts[0][2] * 1.5 - pts[1][2] * 0.5, pts[0][3] * 1.15], ...pts]; // a foot that stands on land goes down into it
  n = cut(Math.max(n, 60), 26); s = cut(s, 12); const cv = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(p[0], p[1], p[2])), false, 'centripetal'), pos = [], idx = [], shade = [], rad = t => { const u = t * (pts.length - 1), i = Math.min(pts.length - 2, Math.floor(u)); return lerp(pts[i][3], pts[i + 1][3], smooth(0, 1, u - i)); };
  const N = new THREE.Vector3(), B = new THREE.Vector3(), T = new THREE.Vector3(), P = new THREE.Vector3(), a = pts[0], b = pts[pts.length - 1], hi = Math.max(...pts.map(p => p[1])), R = rng(seed * 53); B.set(-(b[2] - a[2]), 0, b[0] - a[0]).normalize(); if (!(B.lengthSq() > 0.5)) B.set(0, 0, 1); const lop = [0.55 + R() * 0.5, 0.55 + R() * 0.5], wide = [1.12, 0.98 + R() * 0.1];
  for (let j = 0; j <= n; j++) { const t = j / n; cv.getPoint(t, P); cv.getTangent(t, T); N.crossVectors(B, T).normalize(); if (N.y < 0 && Math.abs(T.y) < 0.7) N.negate(); const r = rad(t), arc = Math.max(3, hi * 0.75), up = clamp(N.y), sh = Math.pow(Math.abs(2 * up * Math.sqrt(1 - up * up)), 1.3) * arc * 0.36 * lop[t < 0.5 ? 0 : 1];
    for (let i = 0; i < s; i++) { const q = (i + (j % 2) * 0.5) / s * Math.PI * 2, c = Math.cos(q), d = Math.sin(q), box = Math.min(1.16, 1 / Math.max(Math.abs(c) / 1.02, Math.abs(d) / 0.92)), out = Math.max(0, c); // c: 1 on the outside of the arch, -1 on the edge of the window
      let u = c * r * lerp(1, box, 0.85), w = d * r * lerp(1, box, 0.85) * wide[t < 0.5 ? 0 : 1] * (1 + 0.12 * noise2(P.y * 0.12 + seed, i * 0.01)); u += sh * smooth(0.0, 0.7, out); const l = Math.hypot(u, w) || 1; let x = P.x + N.x * u + B.x * w, y = P.y + N.y * u + B.y * w, z = P.z + N.z * u + B.z * w; let f = face(x + seed * 11, y, z, seed % 9, 0.8) * (0.55 + amp * 0.6); shade.push(seen.shade * (1 + seen.fresh * 0.32) * (c < -0.3 ? 0.86 : 1)); f = lerp(f, Math.min(f, 0.0), smooth(0.2, -0.3, c)); if (c < -0.2) f *= 0.7;
      x += (N.x * u + B.x * w) / l * f; y += (N.y * u + B.y * w) / l * f; z += (N.z * u + B.z * w) / l * f; if (out > 0.2 && y > hi * 0.55) { const st = terrace(y + noise2(x * 0.18, z * 0.18 + seed) * 1.2, 2.3, 0.7); y = lerp(y, Math.min(st, hi + r * 1.02), 0.8 * smooth(0.2, 0.6, out) * smooth(0.25, 0.6, up)); } pos.push(x, y, z); } }
  for (let j = 0; j < n; j++) for (let i = 0; i < s; i++) { const e = j * s + i, f = j * s + (i + 1) % s, g = e + s, h = f + s; if (j % 2) idx.push(e, f, h, e, h, g); else idx.push(e, f, g, f, h, g); }
  const out = carve(pos, idx, shade, { cap: 0.85 }); out.userData.feet = feet; return out;
}
/** height of the top of a carved rock at x, z: to stand a tree on it */
export const topOf = (g, x, z, r = 2.4) => { const p = g.attributes.position; let y = -99; for (let i = 0; i < p.count; i++) if (Math.hypot(p.getX(i) - x, p.getZ(i) - z) < r) y = Math.max(y, p.getY(i)); return y; };
/** fallen blocks: a merged geometry from a list [x, y, z, size, seed, flatness]. Broken faces, blunt edges */
export function boulders(list, d = 3) { const top = [1, 2, 3][FINE.level]; return mergeRocks(list.map(([x, y, z, s, q, sy = 0.8]) => { const o = block({ pos: [], idx: [], shade: [] }, x, y, z, s, q, sy, Math.min(d, top, s < 0.7 ? 1 : 9)); return carve(o.pos, o.idx, o.shade, { cap: s > 2.2 ? 0.5 : 0, edge: 0.78 }); })); }
/** one geometry out of several; nothing to merge gives an empty geometry, which draws nothing */
export function mergeRocks(L) { const G = L.filter(Boolean).map(g => g.index ? g.toNonIndexed() : g); return G.length ? mergeGeometries(G) : new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([], 3)); }
export { smooth, segDist, gridOf, FINE };
