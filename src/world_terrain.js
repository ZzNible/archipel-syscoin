// Ground meshes, vaults over the caves and carved rocks, all painted by the same material.
import * as THREE from 'three';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { clamp, lerp, smooth, noise2, noise3, fbm, rng, segDist } from './core/noise.js';
import { SHAPES, ISLETS, sampleIsland, gridAt } from './world_shape.js';
import { groundMat } from './world_mat.js';

/** what each land is made of */
export const PAINT = {
  forge: { grass: ['#8a8148', '#5c6642', '#b98a3c'], rock: ['#6b4a56', '#2f2437'], sand: '#5d4f64', path: '#a98f7c', lava: 1, moss: 0.12 },
  phares: { grass: ['#93c65a', '#4c9c62', '#c9d468'], rock: ['#d8bfa6', '#9a8296'], sand: '#ffe6bd', path: '#e6cc9c', moss: 0.6 },
  ancre: { grass: ['#a6ad58', '#73904c', '#cdb860'], rock: ['#f7ead6', '#dcc0a8'], sand: '#f0d8a6', path: '#e3cb9f', moss: 0.35 },
  fourches: { grass: ['#cf9a44', '#8a8a48', '#d9743a'], rock: ['#b96a4c', '#6f4058'], sand: '#dcb48a', path: '#caa27c', moss: 0.45 },
  jumeaux: { grass: ['#9ccd4c', '#5da548', '#d8d65a'], rock: ['#aaa3a6', '#77708c'], sand: '#f4d9a0', path: '#dcb981', moss: 0.8 },
  genesis: { grass: ['#4bab8c', '#2b7478', '#7cc79a'], rock: ['#eef0e2', '#93b3bf'], sand: '#dce2cf', path: '#c3d3c6', glow: '#5dffd0', moss: 0.35 },
  pali: { grass: ['#8fcf66', '#57a45e', '#c3dc78'], rock: ['#968da6', '#5f5979'], sand: '#f8e2c4', path: '#d2c8d4', moss: 0.75 },
  observatoire: { grass: ['#84b45a', '#437f56', '#b9c465'], rock: ['#9a92b4', '#584f82'], sand: '#eed2a6', path: '#d4c1b0', snow: 27, moss: 0.55 },
  winter: { grass: ['#dfe9ff', '#b9cdf2', '#f6f8ff'], rock: ['#a9c4ea', '#6a80b8'], sand: '#dde6f6', path: '#cfd9ee', snow: 1, moss: 0.9 },
  tiny: { grass: ['#93c65a', '#4c9c62', '#c9d468'], rock: ['#d8bfa6', '#9a8296'], sand: '#ffe6bd', path: '#e6cc9c' },
  needle: { grass: ['#a6ad58', '#73904c', '#cdb860'], rock: ['#f7ead6', '#dcc0a8'], sand: '#f0d8a6', path: '#e3cb9f', moss: 0.35 },
  temple: { grass: ['#93c65a', '#4c9c62', '#c9d468'], rock: ['#cfd6d0', '#8aa3b0'], sand: '#ffe9c8', path: '#e6cc9c' },
  cairn: { grass: ['#7fa652', '#4b7a55', '#b3a85c'], rock: ['#9a94ac', '#625a80'], sand: '#e6cfa8', path: '#cbbba6', moss: 0.7 },
  tortue: { grass: ['#8fb654', '#5a8a4e', '#c3c862'], rock: ['#c69a62', '#8a6650'], sand: '#e6cfa8', path: '#8f6d52', moss: 0.25 },
  mer: { grass: ['#7fae5c', '#4b8258', '#b9bd6a'], rock: ['#a298b4', '#756b94'], sand: '#e6cfa8', path: '#cbbba6', moss: 0.7 },
};
const mats = {}; export const paintOf = (k, detail = 1) => mats[k + detail] ||= groundMat(PAINT[k], detail);
const grids = {}; export const gridOf = k => grids[k] ||= sampleIsland(k, SHAPES[k] ? 0.75 : 0.6);

/** colour under a point, close enough to the shader for grass to melt into the ground */
export function groundColor(k, x, z, out) { const p = PAINT[k], c = (gc[k] ||= p.grass.map(h => new THREE.Color(h))), v = fbm(x * 0.045 + 3, z * 0.045, 3); return out.copy(c[0]).lerp(c[1], smooth(-0.3, 0.35, v)).lerp(c[2], smooth(0.1, 0.5, noise2(x * 0.06, z * 0.06 + 9)) * 0.7); } const gc = {};

export function groundMesh(k, { step = 1, detail = 1 } = {}) {
  const G = gridOf(k), S = G.S, H = (x, z) => gridAt(G, x, z), wild = !SHAPES[k], r0 = wild ? 0 : S.plaza - 2.2, dr = (wild ? 0.62 : S.R > 60 ? 1.12 : 0.86) * step, R1 = S.R * 1.32, NR = Math.ceil((R1 - r0) / dr) & ~1, NA = Math.round(Math.PI * 2 * S.R * 0.94 / ((wild ? 0.8 : S.R > 60 ? 1.4 : 1.16) * step) / 2) * 2, n = (NR + 1) * NA;
  const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), col = new Float32Array(n * 3), aM = new Float32Array(n * 4), e = 0.7, W = (x, z) => { const u = Math.round((x + G.ext) / G.cell), v = Math.round((z + G.ext) / G.cell); return u >= 0 && v >= 0 && u < G.N && v < G.N ? G.way[v * G.N + u] : 0; };
  for (let j = 0; j <= NR; j++) for (let i = 0; i < NA; i++) {
    const id = j * NA + i, a = (i + (j % 2) * 0.5) / NA * Math.PI * 2, r = Math.max(0.01, r0 + (R1 - r0) * j / NR); let x = Math.sin(a) * r, z = Math.cos(a) * r; const y = H(x, z), dx = (H(x - e, z) - H(x + e, z)) / (2 * e), dz = (H(x, z - e) - H(x, z + e)) / (2 * e), L = 1 / Math.hypot(dx, 1, dz), ny = L;
    const rock = clamp(smooth(0.80, 0.60, ny) + (S === SHAPES.forge ? smooth(9, 16, y) : 0)), v = noise2(x * 0.11 + S.seed, z * 0.11);
    if (rock > 0.3 && y > 0.6) { const f = (noise2(y * 0.62 + 7, S.seed) * 0.75 + noise2(y * 1.7, 5) * 0.25 + noise3(x * 0.3, y * 0.3, z * 0.3) * 0.7) * 0.7 * rock * (dx * dx + dz * dz > 0.3 ? 1 : 0), q = 1 / (Math.hypot(dx, dz) || 1); x += dx * q * f; z += dz * q * f; }
    pos[id * 3] = x; pos[id * 3 + 1] = y; pos[id * 3 + 2] = z; nor[id * 3] = dx * L; nor[id * 3 + 1] = L; nor[id * 3 + 2] = dz * L;
    let s1 = 0, s2 = 0; for (let q = 0; q < 6; q++) { const t = q * 1.047, c = Math.cos(t), s = Math.sin(t); s1 += Math.max(-1, H(x + c * 1.8, z + s * 1.8)); s2 += Math.max(-1, H(x + c * 5.5, z + s * 5.5)); } const cav = clamp(1 - Math.max(0, s1 / 6 - y) * 0.34 - Math.max(0, s2 / 6 - y) * 0.085, 0.42, 1) + clamp((y - s1 / 6) * 0.16, 0, 0.16);
    col[id * 3] = cav * (1 + v * 0.03); col[id * 3 + 1] = cav; col[id * 3 + 2] = cav * (1.02 - v * 0.02) + (1 - Math.min(1, cav)) * 0.07;
    aM[id * 4] = rock; aM[id * 4 + 1] = smooth(2.05 + v * 0.5, 0.95, y) * (1 - rock * 0.6); aM[id * 4 + 2] = 0; aM[id * 4 + 3] = W(x, z);
  }
  const index = s => { const out = []; for (let j = 0; j + s <= NR; j += s) for (let i = 0; i < NA; i += s) { const a = j * NA + i, b = j * NA + (i + s) % NA, c = a + NA * s, d = b + NA * s; if (Math.max(pos[a * 3 + 1], pos[b * 3 + 1], pos[c * 3 + 1], pos[d * 3 + 1]) < -1.9) continue; if ((j / s) % 2) out.push(a, c, d, a, d, b); else out.push(a, c, b, b, c, d); } return out; };
  const mk = s => { const g = new THREE.BufferGeometry(); g.setAttribute('position', P); g.setAttribute('normal', N); g.setAttribute('color', C); g.setAttribute('aM', M); g.setIndex(index(s)); return g; }, P = new THREE.BufferAttribute(pos, 3), N = new THREE.BufferAttribute(nor, 3), C = new THREE.BufferAttribute(col, 3), M = new THREE.BufferAttribute(aM, 4);
  const near = mk(1), far = mk(2), m = new THREE.Mesh(near, paintOf(k, detail)); near.computeBoundingSphere(); far.boundingSphere = near.boundingSphere; m.castShadow = m.receiveShadow = true; m.userData.lod = [near, far]; return m;
}

/** the vault of rock over a canyon: ground above, cave below */
export function vaultGeo(k) {
  const G = gridOf(k), S = G.S; if (!S.roof) return null; const [u0, u1, top] = S.roof, C = S.canyon, T = G.raw;
  const at = (x, z) => { const u = (x + G.ext) / G.cell, v = (z + G.ext) / G.cell, i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, q = j * G.N + i; return (T[q] * (1 - a) + T[q + 1] * a) * (1 - b) + (T[q + G.N] * (1 - a) + T[q + G.N + 1] * a) * b; };
  const P = u => { const i = Math.min(C.length - 2, Math.floor(u)), f = u - i, a = C[i], b = C[i + 1]; return [lerp(a[0], b[0], f), lerp(a[1], b[1], f)]; }, rows = Math.round((u1 - u0) * (S.R > 60 ? 13 : 9)), V = 14, pos = [], aM = [], col = [], idx = [], w = S.canyonW;
  for (let j = 0; j <= rows; j++) { const u = lerp(u0, u1, j / rows), p = P(u), q = P(Math.min(C.length - 1.001, u + 0.25)), p2 = P(Math.max(0, u - 0.25)), dx = q[0] - p2[0], dz = q[1] - p2[1], L = Math.hypot(dx, dz) || 1, nx = -dz / L, nz = dx / L, edge = Math.min(j, rows - j) / rows;
    for (const side of [0, 1]) for (let i = 0; i <= V; i++) { const v = i / V * 2 - 1, o = v * (w + 2.6), jit = noise3(p[0] * 0.3, i, 5) * 1.6 * (edge < 0.04 ? 1 : 0.3), x = p[0] + nx * o + dx / L * jit, z = p[1] + nz * o + dz / L * jit, ty = at(x, z); let y; if (!side) y = ty + 0.07; else { const e = clamp(1 - Math.pow(Math.abs(v) * (w + 2.6) / (w + 1.3), 2.2)); y = Math.min(ty - 1.1, -3 + (top + 3) * Math.pow(e, 0.42) + noise3(x * 0.35, 3, z * 0.35) * 1.5 * e); }
      pos.push(x, y, z); aM.push(side ? 1 : 0.35 + (y > 0 ? 0.3 : 0), 0, 0, 0); const s = side ? 0.42 + 0.35 * (1 - Math.min(1, edge * 5)) : 1; col.push(s, s, s * 1.08); } }
  const R = (V + 1) * 2; for (let j = 0; j < rows; j++) for (let i = 0; i < V; i++) { const a = j * R + i, b = a + R; idx.push(a, a + 1, b, a + 1, b + 1, b); const c = a + V + 1, d = c + R; idx.push(c, d, c + 1, c + 1, d, d + 1); } for (const j of [0, rows]) for (let i = 0; i < V; i++) { const a = j * R + i, c = a + V + 1; if (j) idx.push(a, a + 1, c, a + 1, c + 1, c); else idx.push(a, c, a + 1, a + 1, c, c + 1); }
  let g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setAttribute('aM', new THREE.Float32BufferAttribute(aM, 4)); g.setIndex(idx); g.computeVertexNormals(); return g;
}

// ---------- carved rocks ----------
/** a ball whose vertices are shared, so that it can be sculpted without cracks and shaded softly */
export function ico(r = 1, d = 2) { const g = new THREE.IcosahedronGeometry(r, d); g.deleteAttribute('uv'); g.deleteAttribute('normal'); const q = mergeVertices(g, 1e-3); q.computeVertexNormals(); return q; }
/** a closed shape turned around the y axis; profile [radius, y] from the bottom to the top */
export function turn(prof, seg = 24) { const pos = [], idx = [], n = prof.length; prof.forEach(([r, y]) => { for (let i = 0; i < seg; i++) { const a = i / seg * Math.PI * 2; pos.push(Math.sin(a) * r, y, Math.cos(a) * r); } }); const b = pos.length / 3; pos.push(0, prof[0][1], 0, 0, prof[n - 1][1], 0); for (let j = 0; j < n - 1; j++) for (let i = 0; i < seg; i++) { const p = j * seg + i, q = j * seg + (i + 1) % seg; idx.push(p, q, p + seg, q, q + seg, p + seg); } for (let i = 0; i < seg; i++) { idx.push((i + 1) % seg, i, b); const o = (n - 1) * seg; idx.push(o + i, o + (i + 1) % seg, b + 1); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g; }
/** gives a plain geometry the attributes of the ground: rock everywhere, grass and moss on what looks up. shade: function(x, y, z) */
export function rockAttrs(g, { rock = 1, cap = 0.55, sand = 0, shade } = {}) {
  if (!g.attributes.normal) g.computeVertexNormals(); const p = g.attributes.position, n = g.attributes.normal, M = new Float32Array(p.count * 4), C = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) { const up = smooth(0.72, 0.93, n.getY(i)); M[i * 4] = clamp(rock - up * cap); M[i * 4 + 1] = sand; const s = shade ? shade(p.getX(i), p.getY(i), p.getZ(i)) : 1; C[i * 3] = s; C[i * 3 + 1] = s; C[i * 3 + 2] = s * 1.02; }
  g.setAttribute('aM', new THREE.BufferAttribute(M, 4)); g.setAttribute('color', new THREE.BufferAttribute(C, 3)); for (const a of Object.keys(g.attributes)) if (!['position', 'normal', 'aM', 'color'].includes(a)) g.deleteAttribute(a); return g;
}
/** pushes every vertex along its normal: layers of stone and bumps */
export function erode(g, { amp = 0.5, f = 0.35, strata = 0.4, sf = 0.8, seed = 1 } = {}) {
  g.computeVertexNormals(); const p = g.attributes.position, n = g.attributes.normal; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), side = 1 - Math.abs(n.getY(i)), k = noise3(x * f + seed, y * f, z * f - seed) * amp + noise2(y * sf + seed, 4) * strata * side; p.setXYZ(i, x + n.getX(i) * k, y + n.getY(i) * k * 0.6, z + n.getZ(i) * k); } g.computeVertexNormals(); return g;
}
/** a stack of rock rising from the sea, wider in places, with a flat green top. Base at y = -2 */
export function stackGeo(r, h, seed, { seg = 14, rows = 12, waist = 0.25, lean = 0.05 } = {}) {
  seg = cut(seg, 7); rows = cut(rows, 6);
  const pos = [], idx = [], R = rng(seed * 97), lx = (R() - 0.5) * lean * h, lz = (R() - 0.5) * lean * h; for (let j = 0; j <= rows; j++) { const k = j / rows, y = -2 + (h + 2) * Math.min(1, k * 1.0), prof = (1.2 - 0.34 * k - waist * 0.5 * Math.sin(Math.PI * clamp((k - 0.05) * 1.15)) + 0.2 * noise2(k * 5 + seed, 2)) * (j === rows ? 0.8 : 1); for (let i = 0; i < seg; i++) { const a = (i + (j % 2) * 0.5) / seg * Math.PI * 2, q = r * prof * (0.86 + 0.3 * noise3(Math.cos(a) * 1.4 + seed, y * 0.16, Math.sin(a) * 1.4)); pos.push(Math.sin(a) * q + lx * k, y + (j === rows ? noise2(a * 2, seed) * 0.3 : 0), Math.cos(a) * q + lz * k); } }
  pos.push(lx, h + 0.35, lz); const top = pos.length / 3 - 1; for (let j = 0; j < rows; j++) for (let i = 0; i < seg; i++) { const a = j * seg + i, b = j * seg + (i + 1) % seg, c = a + seg, d = b + seg; if (j % 2) idx.push(a, b, d, a, d, c); else idx.push(a, b, c, b, d, c); } for (let i = 0; i < seg; i++) idx.push(rows * seg + i, rows * seg + (i + 1) % seg, top);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return rockAttrs(g, { cap: 0.9 });
}
/** how fine the merged shapes are: 2 computers, 1 phones, 0 small phones. Set once by buildWorld */
export const FINE = { level: 2 };
const cut = (n, m) => Math.max(m, Math.round(n * [0.55, 0.7, 1][FINE.level]));
/** an arch of rock along a list of points [x, y, z, radius] */
export function archGeo(pts, seed = 1, { n = 26, s = 10, amp = 0.5 } = {}) {
  n = cut(n, 10); s = cut(s, 6);
  const cv = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(p[0], p[1], p[2])), false, 'centripetal'), pos = [], idx = [], rad = t => { const u = t * (pts.length - 1), i = Math.min(pts.length - 2, Math.floor(u)); return lerp(pts[i][3], pts[i + 1][3], u - i); };
  const N = new THREE.Vector3(), B = new THREE.Vector3(), T = new THREE.Vector3(), P = new THREE.Vector3(), a = pts[0], b = pts[pts.length - 1]; B.set(-(b[2] - a[2]), 0, b[0] - a[0]).normalize(); if (!(B.lengthSq() > 0.5)) B.set(0, 0, 1);
  for (let j = 0; j <= n; j++) { const t = j / n; cv.getPoint(t, P); cv.getTangent(t, T); N.crossVectors(B, T).normalize(); const r = rad(t); for (let i = 0; i < s; i++) { const q = (i + (j % 2) * 0.5) / s * Math.PI * 2, c = Math.cos(q), d = Math.sin(q), k = r * (0.85 + 0.35 * noise3(P.x * 0.16 + c * 1.3 + seed, P.y * 0.16 + d, P.z * 0.16)) + noise2(P.y * 0.9 + seed, i * 0.2) * amp * 0.5; pos.push(P.x + (N.x * c + B.x * d) * k, P.y + (N.y * c + B.y * d) * k, P.z + (N.z * c + B.z * d) * k); } }
  for (let j = 0; j < n; j++) for (let i = 0; i < s; i++) { const e = j * s + i, f = j * s + (i + 1) % s, g = e + s, h = f + s; if (j % 2) idx.push(e, h, f, e, g, h); else idx.push(e, g, f, f, g, h); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); const out = rockAttrs(g, { cap: 0.85 }); out.userData.feet = [pts[0], pts[pts.length - 1]]; return out;
}
/** height of the top of a carved rock at x, z: to stand a tree on it */
export const topOf = (g, x, z, r = 2.4) => { const p = g.attributes.position; let y = -99; for (let i = 0; i < p.count; i++) if (Math.hypot(p.getX(i) - x, p.getZ(i) - z) < r) y = Math.max(y, p.getY(i)); return y; };
/** boulders: a merged geometry from a list [x, y, z, size, seed] */
export function boulders(list, d = 2) { d = Math.min(d, FINE.level + (FINE.level ? 1 : 0), 2); return mergeRocks(list.map(([x, y, z, s, q, sy = 0.8]) => { const g = ico(s, d), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const k = 0.82 + 0.42 * noise3(p.getX(i) / s * 1.3 + q * 7, p.getY(i) / s * 1.3, p.getZ(i) / s * 1.3); p.setXYZ(i, p.getX(i) * k, p.getY(i) * k * sy, p.getZ(i) * k); } g.deleteAttribute('normal'); g.rotateY(q * 2.3); g.translate(x, y, z); return rockAttrs(g, { cap: 0.5 }); })); }
/** one geometry out of several; nothing to merge gives an empty geometry, which draws nothing */
export function mergeRocks(L) { const G = L.filter(Boolean).map(g => g.index ? g.toNonIndexed() : g); return G.length ? mergeGeometries(G) : new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([], 3)); }
export { smooth, segDist };
