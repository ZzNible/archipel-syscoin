// Ground meshes, vaults over the caves and carved rocks, all painted by the same material.
import * as THREE from 'three';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { clamp, lerp, smooth, noise2, noise3, fbm, rng, segDist } from './core/noise.js';
import { SHAPES, sampleIsland, gridAt, wayAt, terrace } from './world_shape.js';
import { groundMat, MEADOW } from './world_mat.js';
import { face, seen, carve, crease, crust, debris, block, bare, bareAt, leanAt } from './world_rock.js';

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
const grids = {}; export const gridOf = k => grids[k] ||= sampleIsland(k, SHAPES[k] ? 0.75 : 0.6);

/** colour under a point, close enough to the shader for grass to melt into the ground */
export function groundColor(k, x, z, out) { const p = PAINT[k], c = (gc[k] ||= p.grass.map(h => new THREE.Color(h))), v = fbm(x * 0.045 + 3, z * 0.045, 3); return out.copy(c[0]).lerp(c[1], smooth(-0.3, 0.35, v)).lerp(c[2], smooth(0.1, 0.5, noise2(x * 0.06, z * 0.06 + 9)) * 0.5).multiplyScalar(MEADOW); } const gc = {};

/** the edge of the turf, one law for the ground and for the stone that comes through it. b: how bare, L: how flat. rock: a slope from turf (under 0) to stone (over 1) that never lies flat near the edge, so that the paint reads in it how many metres away the edge is ; dive: how far the turf has gone down its bank */
const edge = { rock: 0, dive: 0 }, edgeOf = (b, L) => { const mild = smooth(0.80, 0.92, L); edge.rock = clamp((b - lerp(0.26, 0.44, mild)) / 0.30 + 1.7 * smooth(0.70, 0.52, L), -1.5, 1.6); edge.dive = smooth(lerp(0.45, 0.63, mild), lerp(0.85, 0.88, mild), b); return edge; };
/** the ground of an island in one mesh: turf, paths and beaches on a round net whose rings follow the water line, then the broken crust of the cliffs and what has fallen from them (world_rock.js) */
export function groundMesh(k, { step = 1, detail = 1 } = {}) {
  const G = gridOf(k), S = G.S, H = (x, z) => gridAt(G, x, z), wild = !SHAPES[k], large = S.R > 60, r0 = wild ? 0 : S.plaza - 2.2, dr = (wild ? 0.66 : large ? 1.2 : 0.90) * step, R1 = S.R * 1.32, NR = Math.ceil((R1 - r0) / dr) & ~1, NA = Math.round(Math.PI * 2 * S.R * 0.94 / ((wild ? 0.86 : large ? 1.5 : 1.22) * step) / 2) * 2, n = (NR + 1) * NA;
  bare(G, S === SHAPES.forge ? (x, z, y) => smooth(11, 18, y) : null); const e = 0.7, dig = new Float32Array(n), CS = [0, 1, 2, 3, 4, 5].map(q => [Math.cos(q * 1.047), Math.sin(q * 1.047)]);
  // crust: cells of the near and of the far drawing
  const c1 = (wild ? 0.75 : large ? 1.5 : 1.08) * [1.75, 1.25, 1][FINE.level], L1 = crust(G, c1, { wild: wild ? 0.6 : 1, big: large ? 1.35 : wild ? 0.6 : 1 }), L2 = crust(G, c1 * 2.4, { wild: wild ? 0.6 : 1, big: large ? 1.35 : wild ? 0.6 : 1 }), fall = debris(G, Math.round((wild ? 8 : large ? 60 : 38) * [0.35, 0.65, 1][FINE.level]), [1, 1, 2][FINE.level]);
  const rocks = [L1, fall[0], L2, fall[1]].map(g => { const q = crease(g.pos, g.idx, 0.70); q.shade = g.shade; return q; }), total = n + rocks.reduce((a, q) => a + q.from.length, 0);
  const pos = new Float32Array(total * 3), nor = new Float32Array(total * 3), col = new Float32Array(total * 3), aM = new Float32Array(total * 4);
  for (let j = 0; j <= NR; j++) for (let i = 0; i < NA; i++) {
    const id = j * NA + i, a = (i + (j % 2) * 0.5) / NA * Math.PI * 2, r = Math.max(0.01, r0 + (R1 - r0) * j / NR); let x = Math.sin(a) * r, z = Math.cos(a) * r, y = H(x, z);
    // a point close to the water line or to the edge of the turf slides onto it: both outlines stay smooth
    if (y > -1 && y < 2.2 && j && j < NR) for (const lv of [0.02, 1.30]) { const h = 0.4, gx = (H(x + h, z) - H(x - h, z)) / (2 * h), gz = (H(x, z + h) - H(x, z - h)) / (2 * h), g2 = gx * gx + gz * gz, d = (y - lv) / g2; if (g2 < 0.002 || Math.abs(d) * Math.sqrt(g2) > Math.max(dr, r * 6.283 / NA) * 0.56) continue; x -= gx * d; z -= gz * d; y = H(x, z); const d2 = clamp((y - lv) / g2, -0.3, 0.3); x -= gx * d2; z -= gz * d2; y = H(x, z); break; }
    const dx = (H(x - e, z) - H(x + e, z)) / (2 * e), dz = (H(x, z - e) - H(x, z + e)) / (2 * e), L = 1 / Math.hypot(dx, 1, dz), b = bareAt(G, x, z), v = noise2(x * 0.11 + S.seed, z * 0.11);
    let s1 = 0, s2 = 0, held = 0; if (y < -1.2) s1 = s2 = 6 * y; else for (let q = 0; q < 6; q++) { const c = CS[q][0], s = CS[q][1]; const w = Math.max(-1, H(x + c * 1.8, z + s * 1.8)); s1 += w; if (w > y - 2) held++; s2 += Math.max(-1, H(x + c * 5.5, z + s * 5.5)); } const cav = clamp(1 - Math.max(0, s1 / 6 - y) * 0.24 - Math.max(0, s2 / 6 - y) * 0.06, 0.55, 1) + clamp((y - s1 / 6) * 0.12, 0, 0.10);
    const way = wayAt(G, x, z); edgeOf(b, L); aM[id * 4] = k === 'winter' ? clamp(edge.rock) : edge.rock; aM[id * 4 + 1] = smooth(1.55 + v * 0.2, 1.15, y); aM[id * 4 + 2] = smooth(0.25, 1.1, s1 / 6 - y + (s2 / 6 - y) * 0.18) * smooth(-0.1, 0.3, noise2(x * 0.17, z * 0.17 + 5) + 0.35) * (1 - way); aM[id * 4 + 3] = way;
    // under the crust the smooth ground steps back
    const dive = y > -1.5 ? edge.dive : 0, back = dig[id] = dive * (wild ? 0.62 : 1); if (back) { x -= dx * L * 1.5 * back; y -= L * 1.5 * back; z -= dz * L * 1.5 * back; if (held < 2 && y > 1) y = Math.min(y, Math.max(0, s1 / 6)); }
    pos[id * 3] = x; pos[id * 3 + 1] = y; pos[id * 3 + 2] = z; nor[id * 3] = dx * L; nor[id * 3 + 1] = L; nor[id * 3 + 2] = dz * L; col[id * 3] = cav * (1 + v * 0.02); col[id * 3 + 1] = cav; col[id * 3 + 2] = cav * (1 - v * 0.015) + (1 - Math.min(1, cav)) * 0.03;
  }
  // stone: everything but the ledges and the tops, where the turf comes back
  let o = n; for (const q of rocks) { q.base = o; pos.set(q.pos, o * 3); nor.set(q.nor, o * 3); const block = q === rocks[1] || q === rocks[3], flat = new Float32Array(q.shade.length * 2); q.from.forEach((v, i) => { flat[v * 2] += q.nor[i * 3 + 1]; flat[v * 2 + 1]++; }); // one value per point, not per face: the turf ends where the noise of the paint says, not along the triangles
    const wide = new Float32Array(q.shade.length * 2); if (!block) for (let i = 0; i < q.idx.length; i += 3) for (let e = 0; e < 3; e++) { const v = q.from[q.idx[i + e]], w = q.from[q.idx[i + (e + 1) % 3]], hv = flat[v * 2] / flat[v * 2 + 1], hw = flat[w * 2] / flat[w * 2 + 1]; wide[v * 2] += hw; wide[v * 2 + 1]++; wide[w * 2] += hv; wide[w * 2 + 1]++; } // a ledge one stone wide holds no turf: its neighbours have to be flat too
    for (let i = 0; i < q.from.length; i++, o++) { const v = q.from[i], s = q.shade[v], x = q.pos[i * 3], y = q.pos[i * 3 + 1], z = q.pos[i * 3 + 2], up = Math.min(flat[v * 2] / flat[v * 2 + 1], wide[v * 2 + 1] ? wide[v * 2] / wide[v * 2 + 1] + 0.05 : 1); col[o * 3] = s; col[o * 3 + 1] = s; col[o * 3 + 2] = s * (s < 1 ? 1.02 : 1); const rim = block || y < 1.3 ? 0 : smooth(0.40, 0.10, y - H(x, z)) * smooth(0.74, 0.88, leanAt(G, x, z)); /* on gentle ground the last hand of stone is under the turf: no loose tiles on the grass */ aM[o * 4] = block ? 1.6 : 1.6 - 2.05 * Math.max(rim, smooth(0.76, 0.93, up) * smooth(1.6, 2.6, y) * smooth(-0.42, 0.0, noise2(x * 0.45 + 3, z * 0.45))); if (!block && y > 1.3) { const L = leanAt(G, x, z), near = smooth(0.55, 0.15, (y - H(x, z)) * L); if (near > 0) aM[o * 4] = Math.min(aM[o * 4], lerp(1.6, edgeOf(bareAt(G, x, z), L).rock, near)); } /* where the two meet they carry the same paint: the line is drawn by its noise, on the one or on the other, never by the triangles */ aM[o * 4 + 3] = 0; } }
  const index = (s, R) => { const out = []; for (let j = 0; j + s <= NR; j += s) for (let i = 0; i < NA; i += s) { const a = j * NA + i, b = j * NA + (i + s) % NA, c = a + NA * s, d = b + NA * s; if (Math.max(pos[a * 3 + 1], pos[b * 3 + 1], pos[c * 3 + 1], pos[d * 3 + 1]) < -1.9 || Math.min(dig[a], dig[b], dig[c], dig[d]) > (wild ? 0.61 : 0.995)) continue; if ((j / s) % 2) out.push(a, c, d, a, d, b); else out.push(a, c, b, b, c, d); } for (const q of R) for (let i = 0; i < q.idx.length; i++) out.push(q.base + q.idx[i]); return out; };
  const P = new THREE.BufferAttribute(pos, 3), N = new THREE.BufferAttribute(nor, 3), C = new THREE.BufferAttribute(col, 3), M = new THREE.BufferAttribute(aM, 4), mk = (s, R) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', P); g.setAttribute('normal', N); g.setAttribute('color', C); g.setAttribute('aM', M); g.setIndex(index(s, R)); return g; };
  const near = mk(1, [rocks[0], rocks[1]]), far = mk(2, [rocks[2], rocks[3]]), m = new THREE.Mesh(near, paintOf(k, detail)); near.computeBoundingSphere(); far.boundingSphere = near.boundingSphere; m.castShadow = m.receiveShadow = true; m.userData.lod = [near, far]; m.userData.n = rocks.map(q => q.idx.length / 3 | 0).join(); return m;
}

/** the vault of rock over a canyon: ground above, cave below */
export function vaultGeo(k) {
  const G = gridOf(k), S = G.S; if (!S.roof) return null; const [u0, u1, top] = S.roof, C = S.canyon, T = G.raw;
  const at = (x, z) => { const u = (x + G.ext) / G.cell, v = (z + G.ext) / G.cell, i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, q = j * G.N + i; return (T[q] * (1 - a) + T[q + 1] * a) * (1 - b) + (T[q + G.N] * (1 - a) + T[q + G.N + 1] * a) * b; };
  const P = u => { const i = Math.min(C.length - 2, Math.floor(u)), f = u - i, a = C[i], b = C[i + 1]; return [lerp(a[0], b[0], f), lerp(a[1], b[1], f)]; }, rows = Math.round((u1 - u0) * (S.R > 60 ? 13 : 9)), V = 14, pos = [], aM = [], col = [], idx = [], w = S.canyonW;
  for (let j = 0; j <= rows; j++) { const u = lerp(u0, u1, j / rows), p = P(u), q = P(Math.min(C.length - 1.001, u + 0.25)), p2 = P(Math.max(0, u - 0.25)), dx = q[0] - p2[0], dz = q[1] - p2[1], L = Math.hypot(dx, dz) || 1, nx = -dz / L, nz = dx / L, edge = Math.min(j, rows - j) / rows;
    for (const side of [0, 1]) for (let i = 0; i <= V; i++) { const v = i / V * 2 - 1, o = v * (w + 2.6), jit = noise3(p[0] * 0.3, i, 5) * 1.6 * (edge < 0.04 ? 1 : 0.3), x = p[0] + nx * o + dx / L * jit, z = p[1] + nz * o + dz / L * jit, ty = at(x, z); let y; if (!side) y = ty + 0.07; else { const e = clamp(1 - Math.pow(Math.abs(v) * (w + 2.6) / (w + 1.3), 2.2)); y = Math.min(ty - 1.1, -3 + (top + 3) * Math.pow(e, 0.42) + noise3(x * 0.35, 3, z * 0.35) * 1.5 * e); }
      pos.push(x, y, z); aM.push(side ? 1 : 0.35 + (y > 0 ? 0.3 : 0), 0, 0, 0); const s = side ? 0.42 + 0.35 * (1 - Math.min(1, edge * 5)) : 1; col.push(s, s, s * 1.08); } }
  const R = (V + 1) * 2; for (let j = 0; j < rows; j++) for (let i = 0; i < V; i++) { const a = j * R + i, b = a + R; idx.push(a, a + 1, b, a + 1, b + 1, b); const c = a + V + 1, d = c + R; idx.push(c, d, c + 1, c + 1, d, d + 1); }
  // the two porches: a broken wall between the turf above and the mouth of the cave
  const F = 5; for (const j of [0, rows]) { const p = P(lerp(u0, u1, j / rows)), q = P(clamp(lerp(u0, u1, j / rows) + (j ? 0.2 : -0.2), 0, C.length - 1.001)), dx = q[0] - p[0], dz = q[1] - p[1], l = Math.hypot(dx, dz) || 1, row = [Array.from({ length: V + 1 }, (_, i) => j * R + i)]; for (let f = 1; f < F; f++) row.push(Array.from({ length: V + 1 }, (_, i) => { const a = (j * R + i) * 3, b = a + (V + 1) * 3, e = f / F, x = lerp(pos[a], pos[b], e), y = lerp(pos[a + 1], pos[b + 1], e), z = lerp(pos[a + 2], pos[b + 2], e), o = (face(x, y, z, S.seed % 13 + 1, S.R > 60 ? 1.35 : 0.8) + 0.45) * 1.1, s = seen.shade; pos.push(x + dx / l * o, y, z + dz / l * o); aM.push(1, 0, 0, 0); col.push(s, s, s * 1.02); return pos.length / 3 - 1; })); row.push(Array.from({ length: V + 1 }, (_, i) => j * R + V + 1 + i));
    for (let f = 0; f < F; f++) for (let i = 0; i < V; i++) { const a = row[f][i], b = row[f][i + 1], c = row[f + 1][i], d = row[f + 1][i + 1]; if (j) idx.push(a, b, c, b, d, c); else idx.push(a, c, b, b, c, d); } }
  const cr = crease(pos, idx, 0.6), g = new THREE.BufferGeometry(), pick = (A, n) => { const o = new Float32Array(cr.from.length * n); cr.from.forEach((v, i) => { for (let c = 0; c < n; c++) o[i * n + c] = A[v * n + c]; }); return new THREE.BufferAttribute(o, n); };
  g.setAttribute('position', new THREE.Float32BufferAttribute(cr.pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(cr.nor, 3)); g.setAttribute('color', pick(col, 3)); g.setAttribute('aM', pick(aM, 4)); g.setIndex(new THREE.BufferAttribute(cr.idx, 1)); return g;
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
/** how fine the merged shapes are: 2 computers, 1 phones, 0 small phones. Set once by buildWorld */
export const FINE = { level: 2 };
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
export { smooth, segDist };
