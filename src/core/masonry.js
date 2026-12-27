// Small buildings drawn stone by stone, and the tools the monuments share: level rings, stones round an opening, doors of planks, roofs of slates, landing stages.
import * as THREE from 'three';
import { G, PAL, xf } from './kit.js';
import { rng } from './noise.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z), ID = new THREE.Matrix4(), _c = new THREE.Color(), FREE = 1000;
/** the same tone, a little lighter or darker */
export const shade = (c, k) => _c.set(c).multiplyScalar(k).getStyle();
const vary = (c, R, d = 0.18) => shade(c, 1 - d / 2 + R() * d);
/** a tone kept as it is told, for wood that has lost its colour to the sun and the sea */
export const raw = (c, k = 1) => Object.assign(new THREE.Color(c).multiplyScalar(k), { pure: true });
const worn = (c, R, d = 0.3) => raw(c, 1 - d / 2 + R() * d);

/** A ring of straight faces: every corner keeps its edge, and the matter is laid in metres, round and up, so that courses of stone stay level. open: half angle left free on the side of the door (+z) */
export function ring(pts, n = 64, open = 0) {
  const P = [], D = [0]; pts.forEach(([x, y], i) => { const p = new THREE.Vector2(x, y); if (i && i < pts.length - 1) { const a = new THREE.Vector2(...pts[i - 1]).sub(p), c = new THREE.Vector2(...pts[i + 1]).sub(p); P.push(p.clone().addScaledVector(a, Math.min(0.3, 0.018 / a.length())), p.clone().addScaledVector(c, Math.min(0.3, 0.018 / c.length()))); } else P.push(p); });
  for (let i = 1; i < P.length; i++) D.push(D[i - 1] + P[i].distanceTo(P[i - 1])); const span = Math.PI * 2 - open * 2, g = new THREE.LatheGeometry(P, n, open, span).toNonIndexed(), uv = g.attributes.uv, U = new Float32Array(uv.count * 4), R = Math.max(...pts.map(p => p[0])), y0 = pts[0][1];
  for (let i = 0; i < uv.count; i++) U.set([uv.getX(i) * span * R, y0 + D[Math.round(uv.getY(i) * (P.length - 1))], FREE, FREE], i * 4); g.userData.aU = U; return g;
}
/** the same piece in many places, drawn at once. b: a Builder that holds the piece */
export function many(b, places) { const g = new THREE.Group(); b.build().children.forEach(m => { const q = new THREE.InstancedMesh(m.geometry, m.material, places.length); places.forEach((M, i) => q.setMatrixAt(i, M)); q.castShadow = m.castShadow; q.receiveShadow = m.receiveShadow; q.frustumCulled = false; g.add(q); }); return g; }

/** stones round an opening, looking towards +z: straight sides, then a half circle of wedges. r: half width ; H: height of the sides ; t: thickness of the ring ; from z, `deep` metres forward */
export function surround(b, r, H, t, z, deep, m = null, n = 11, tone = PAL.stoneL) {
  const R = rng(Math.round(r * 100)), put = P => { const S = new THREE.Shape(); P.forEach(([x, y], q) => q ? S.lineTo(x, y) : S.moveTo(x, y)); S.closePath(); b.add(new THREE.ExtrudeGeometry(S, { depth: deep * (0.94 + R() * 0.12), bevelEnabled: true, bevelSize: 0.014, bevelThickness: 0.018, bevelSegments: 1, curveSegments: 1 }), vary(tone, R), (m || ID).clone().multiply(xf(0, 0, z)), 'stone'); };
  const gap = Math.min(0.018, r * 0.05); for (let i = 0; i < n; i++) { const a = Math.PI * i / n + gap / r, c = Math.PI * (i + 1) / n - gap / r, q = r + t * (i === (n - 1) / 2 ? 1.45 : i % 2 ? 1.0 : 1.16), P = []; for (let s = 0; s <= 3; s++) { const u = a + (c - a) * s / 3; P.push([Math.cos(u) * r, H + Math.sin(u) * r]); } for (let s = 3; s >= 0; s--) { const u = a + (c - a) * s / 3; P.push([Math.cos(u) * q, H + Math.sin(u) * q]); } put(P); }
  const k = Math.max(2, Math.round(H / (t > 0.2 ? 0.42 : 0.26))); for (const s of [-1, 1]) for (let i = 0; i < k; i++) { const y0 = H * i / k + 0.012, y1 = H * (i + 1) / k - 0.012, w = t * (i % 2 ? 1.0 : 1.35); put(s > 0 ? [[r, y0], [r + w, y0], [r + w, y1], [r, y1]] : [[-r - w, y0], [-r, y0], [-r, y1], [-r - w, y1]]); }
}
/** a door of thick old planks under a round arch, iron straps and studs. leaves: 1 or 2 ; k: scale of the iron */
export function gate(b, r, H, z, m = null, { leaves = 2, tone = '#7a614a', planks = Math.max(4, Math.round(r * 9)), k = 1 } = {}) {
  const M = m || ID, top = x => H + Math.sqrt(Math.max(0, r * r - x * x)), w = 2 * r / planks, R = rng(5), at = (...q) => M.clone().multiply(xf(...q));
  for (let i = 0; i < planks; i++) { const g = 0.012 * k, x0 = -r + i * w + g, x1 = x0 + w - g * 2, S = new THREE.Shape(); S.moveTo(x0, 0.03 * k); S.lineTo(x1, 0.03 * k); for (let q = 0; q <= 5; q++) { const x = x1 + (x0 - x1) * q / 5; S.lineTo(x, top(Math.max(-r + 0.015 * k, Math.min(r - 0.015 * k, x))) - 0.015 * k); } S.closePath(); b.add(new THREE.ExtrudeGeometry(S, { depth: (0.07 + R() * 0.014) * k, bevelEnabled: true, bevelSize: 0.008 * k, bevelThickness: 0.008 * k, bevelSegments: 1 }), worn(tone, R, 0.34), at(0, 0, z), 'wood'); }
  const hs = H > 1.2 ? [0.36, 1.02, 1.80] : [0.22 * H, 0.98 * H], one = leaves === 1; for (const y of hs) for (const s of one ? [1] : [-1, 1]) { const L = Math.sqrt(Math.max(0.05, r * r - Math.max(0, y - H) ** 2)) * (one ? 1.7 : 1) - (one ? 0 : 0.14 * k), x = one ? -0.08 * r : s * (L / 2 + 0.06 * k); b.add(G.box(L, 0.085 * k, 0.028 * k), '#3b3a39', at(x, y, z + 0.10 * k), 'iron'); for (let i = 0; i < 4; i++) b.add(new THREE.IcosahedronGeometry(0.024 * k, 1), '#4a4846', at(x + ((i + 0.5) / 4 - 0.5) * L * 0.9, y, z + 0.118 * k), 'iron'); }
  for (const s of one ? [1] : [-1, 1]) { const x = one ? r * 0.62 : s * 0.16 * k, y = H > 1.2 ? 1.18 : H * 0.56; b.add(new THREE.TorusGeometry(0.085 * k, 0.014 * k, 6, 20), '#6d5a3a', at(x, y, z + 0.145 * k), 'brass'); b.add(new THREE.CylinderGeometry(0.05 * k, 0.05 * k, 0.03 * k, 12).rotateX(Math.PI / 2), '#4a4846', at(x, y + 0.085 * k, z + 0.12 * k), 'iron'); }
}

/** one slope of an old roof: a sheet of slates that sags a little between its beams. From the eaves (y = 0) up to the ridge. w: along the ridge ; run, rise: of the slope */
function slope(w, run, rise, sag = 0.03, th = 0.07) {
  const nx = 8, ny = 5, L = Math.hypot(run, rise), P = [], U = [], put = (i, j, dy) => { const u = i / nx - 0.5, v = j / ny, s = (0.25 - u * u) * 4 * Math.sin(Math.PI * (0.15 + v * 0.7)) * sag + 0.035 * (1 - v) ** 3; P.push(u * w, v * rise - s * 0.7 - dy, -v * run + run); U.push(u * w, v * L, FREE, FREE); }, quad = (a, b, c, d) => { for (const [i, j, y] of [a, b, c, a, c, d]) put(i, j, y); };
  for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) quad([i, j, 0], [i + 1, j, 0], [i + 1, j + 1, 0], [i, j + 1, 0]);
  for (let i = 0; i < nx; i++) { quad([i, 0, th], [i + 1, 0, th], [i + 1, 0, 0], [i, 0, 0]); quad([i + 1, 0, th], [i, 0, th], [i, ny, th], [i + 1, ny, th]); } for (let j = 0; j < ny; j++) { quad([0, j, th], [0, j, 0], [0, j + 1, 0], [0, j + 1, th]); quad([nx, j, 0], [nx, j, th], [nx, j + 1, th], [nx, j + 1, 0]); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.computeVertexNormals(); g.userData.aU = new Float32Array(U); return g;
}
/** a roof with two slopes, its ridge along z. w, d: the walls ; y: top of the walls ; rise: height of the ridge above them */
export function roof(b, M, w, d, y, rise, { tone = PAL.roof, over = 0.2, end = 0.16, seed = 3, kind = 'slate', cap = '#8d6a55' } = {}) {
  const at = (...q) => M.clone().multiply(xf(...q)), R = rng(seed), k = rise / (w / 2), run = w / 2 + over, W = d + end * 2, L = Math.hypot(run, run * k), a = Math.atan(k), y0 = y - over * k + 0.03;
  for (const s of [-1, 1]) { b.add(slope(W, run, run * k), tone, at(0, y0, 0, 0, s * Math.PI / 2), kind);
    for (let i = 0, n = Math.round(W / 0.2); i < n; i++) b.add(G.box(0.10, 0.030, W / n - 0.014), vary(tone, R, 0.4), at(s * (run + 0.010 + R() * 0.022), y0 - 0.066 - R() * 0.008, (i + 0.5) / n * W - W / 2, 0, 0, -s * a), 'plain'); // the first row hangs over the wall, no two alike
    for (let i = 0; i < 5; i++) b.add(G.box(0.34, 0.075, 0.06), raw('#5b4a3b'), at(s * (w / 2 + 0.06), y - 0.075, (i / 4 - 0.5) * (d - 0.1), 0, 0, -s * a), 'wood');
    for (const e of [-1, 1]) b.add(G.box(L, 0.11, 0.035), raw('#6f5f4e'), at(s * run / 2, y0 + run * k / 2 - 0.085, e * (W / 2 - 0.02), 0, 0, -s * a), 'wood'); }
  const n = Math.round(W / 0.27), top = y0 + run * k; for (let i = 0; i < n; i++) b.add(new THREE.CylinderGeometry(0.075, 0.088, W / n + 0.05, 10, 1, false, Math.PI, Math.PI).rotateX(Math.PI / 2), vary(cap, R, 0.3), at(0, top - 0.012 - Math.sin((i + 0.5) / n * Math.PI) * 0.02, (i + 0.5) / n * W - W / 2, 0.03), 'plain');
  return top;
}
/** a window in a wall that looks towards +z: warm panes set deep, a wooden frame, a stone sill, two shutters when there is room. w, h: the opening, centred on x = 0, its sill at y = 0 */
export function pane(b, M, w, h, { deep = 0.12, shutters = '#6f8791', glow = '#ffbf73' } = {}) {
  const at = (...q) => M.clone().multiply(xf(...q)), wood = raw('#7d6a55'), put = (x, y, sx, sy, sz = 0.045, z = 0.012 - deep) => b.add(G.box(sx, sy, sz), wood, at(x, y, z), 'wood');
  b.pane(new THREE.PlaneGeometry(w, h), glow, at(0, h / 2, -deep)); for (const s of [-1, 1]) { put(s * (w / 2 - 0.018), h / 2, 0.036, h); put(0, h / 2 + s * (h / 2 - 0.018), w, 0.036); } put(0, h / 2, 0.026, h, 0.03); put(0, h * 0.64, w, 0.022, 0.03); b.add(G.box(w + 0.16, 0.055, 0.17), PAL.stoneL, at(0, -0.028, 0.045), 'stone');
  if (shutters) for (const s of [-1, 1]) { const sw = w * 0.52; for (let i = 0; i < 3; i++) b.add(G.box(sw / 3 - 0.006, h + 0.03, 0.024), raw(shutters, 0.62 + ((i * 7) % 3) * 0.07), at(s * (w / 2 + sw / 2 + 0.014) + (i - 1) * sw / 3, h / 2, 0.028), 'wood'); for (const y of [0.2, 0.8]) b.add(G.box(sw * 0.94, 0.045, 0.018), raw(shutters, 0.55), at(s * (w / 2 + sw / 2 + 0.014), h * y, 0.048), 'wood'); }
}
/** a small house of lime and stone under old slates, its gable and its door towards +z. 2.4 metres wide, 2 deep */
export function house(b, M, { tone = PAL.roof, wall = PAL.plaster, seed = 1, shutters = '#6f8791', logs = true } = {}) {
  const R = rng(seed * 7 + 3), at = (...q) => M.clone().multiply(xf(...q)), W = 1.18, D = 0.98, H = 1.62, up = 1.02, T = 0.2;
  const rect = (S, x, y, w, h) => { const q = new THREE.Path(); q.moveTo(x, y); q.lineTo(x, y + h); q.lineTo(x + w, y + h); q.lineTo(x + w, y); q.closePath(); S.holes.push(q); }, gable = () => { const S = new THREE.Shape(); S.moveTo(-W, 0); S.lineTo(W, 0); S.lineTo(W, H); S.lineTo(0, H + up); S.lineTo(-W, H); S.closePath(); return S; }, slab = (S, m) => b.add(new THREE.ExtrudeGeometry(S, { depth: T, bevelEnabled: false, curveSegments: 14 }), wall, m, 'plaster');
  const F = gable(), dx = -0.46, dr = 0.29, dh = 0.84; { const q = new THREE.Path(); q.moveTo(dx - dr, 0.01); q.lineTo(dx - dr, dh); q.absarc(dx, dh, dr, Math.PI, 0, true); q.lineTo(dx + dr, 0.01); q.closePath(); F.holes.push(q); } rect(F, 0.32, 0.66, 0.42, 0.56); { const q = new THREE.Path(); q.absarc(0, 1.98, 0.14, 0, Math.PI * 2, true); F.holes.push(q); }
  slab(F, at(0, 0, D - T)); slab(gable(), at(0, 0, -D)); for (const s of [-1, 1]) { const S = new THREE.Shape(); S.moveTo(-D + T, 0); S.lineTo(D - T, 0); S.lineTo(D - T, H); S.lineTo(-D + T, H); S.closePath(); rect(S, -0.21, 0.70, 0.42, 0.5); slab(S, at(s > 0 ? W - T : -W + T, 0, 0, 0, s * Math.PI / 2)); pane(b, at(s * W, 0.70, 0, 0, s * Math.PI / 2), 0.42, 0.5, { shutters }); }
  pane(b, at(0.53, 0.66, D), 0.42, 0.56, { shutters: null }); b.pane(new THREE.CircleGeometry(0.14, 20), '#ffbf73', at(0, 1.98, D - 0.1)); b.add(new THREE.TorusGeometry(0.155, 0.024, 6, 24), PAL.stoneL, at(0, 1.98, D), 'stone'); surround(b, dr, dh, 0.075, -0.05, 0.075, at(dx, 0, D), 7); gate(b, dr, dh, -0.12, at(dx, 0, D), { leaves: 1, planks: 4, k: 0.55, tone: '#74604c' });
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) for (let i = 0; i < 6; i++) { const a = i % 2, w = a ? 0.30 : 0.19, d = a ? 0.19 : 0.30; b.add(G.box(w, H / 6 - 0.014, d), vary(PAL.stoneL, R, 0.24), at(sx * (W + 0.018 - w / 2), (i + 0.5) * H / 6, sz * (D + 0.018 - d / 2)), 'stone'); } // corner stones
  b.add(G.box(W * 2 + 0.1, 0.86, D * 2 + 0.1), PAL.stone, at(0, -0.40, 0), 'ashlar'); b.add(G.rbox(0.92, 0.11, 0.42, 0.03, 1), PAL.stoneL, at(dx, -0.015, D + 0.20), 'stone'); b.add(G.rbox(1.2, 0.11, 0.62, 0.03, 1), PAL.stoneL, at(dx, -0.125, D + 0.31), 'stone');
  roof(b, M, W * 2, D * 2, H, up, { tone, seed }); const cx = 0.52, cz = -0.46; b.add(G.box(0.36, 1.0, 0.36), '#9a604a', at(cx, 2.42, cz), 'brick'); b.add(G.rbox(0.46, 0.07, 0.46, 0.02, 1), PAL.stoneL, at(cx, 2.94, cz), 'stone'); b.add(new THREE.CylinderGeometry(0.075, 0.095, 0.2, 12, 1, true), '#a86a50', at(cx, 3.07, cz), 'plain');
  if (logs) for (let r = 0; r < 3; r++) for (let i = 0; i < 6 - r; i++) { const q = 0.052 + R() * 0.013, y = 0.05 + r * 0.10, z = -0.62 + (i + r * 0.5) * 0.118; b.add(new THREE.CylinderGeometry(q, q, 0.44, 8, 1, true).rotateZ(Math.PI / 2), worn('#8d7a66', R, 0.4), at(-W - 0.26, y, z), 'bark'); b.add(new THREE.CircleGeometry(q, 8).rotateY(-Math.PI / 2), worn('#c2a37c', R, 0.3), at(-W - 0.48, y, z), 'wood'); b.add(new THREE.CircleGeometry(q, 8).rotateY(Math.PI / 2), worn('#c2a37c', R, 0.3), at(-W - 0.04, y, z), 'wood'); }
}

/** a landing stage: old grey boards, no two alike, round posts bound with rope. From z = 0 to z = len, the deck at y = 0. ropes: a handline between the posts */
export function dock(b, M, len = 9, w = 2.2, { seed = 1, ropes = true, deep = 2.9 } = {}) {
  const R = rng(seed * 13 + 5), at = (...q) => M.clone().multiply(xf(...q)), n = Math.max(3, Math.round(len / 0.25)), s0 = len / n, m = Math.max(1, Math.round((len - 0.5) / 2.7)), post = i => 0.22 + i / m * (len - 0.55), hs = [];
  for (let i = 0; i < n; i++) b.add(G.box(w * (0.965 + R() * 0.06), 0.052, s0 - 0.012 - R() * 0.012), worn('#a1937f', R, 0.34), at((R() - 0.5) * 0.05, (R() - 0.5) * 0.010, (i + 0.5) * s0, (R() - 0.5) * 0.012, (R() - 0.5) * 0.016, (R() - 0.5) * 0.010), 'wood');
  for (const s of [-1, 1]) b.add(G.box(0.13, 0.17, len - 0.08), raw('#6d5f50'), at(s * w * 0.36, -0.115, len / 2), 'wood');
  for (let i = 0; i <= m; i++) { const z = post(i); b.add(G.box(w * 1.02, 0.15, 0.13), raw('#66594c'), at(0, -0.27, z), 'wood');
    for (const s of [-1, 1]) { const h = 0.44 + R() * 0.3, r = 0.10 + R() * 0.018, x = s * (w * 0.5 + 0.015), t = (R() - 0.5) * 0.05; hs.push([x, h, z]); b.add(new THREE.CylinderGeometry(r * 0.93, r * 1.08, deep + h, 11, 1).translate(0, (h - deep) / 2, 0), worn('#a39079', R, 0.24), at(x, 0, z, t, R() * 3, t * 0.6), 'wood'); b.add(new THREE.CylinderGeometry(r * 0.80, r * 0.96, 0.03, 11).translate(0, h + 0.012, 0), raw('#a3937c'), at(x, 0, z, t, 0, t * 0.6), 'wood');
      for (let q = 0; q < 3; q++) b.add(new THREE.TorusGeometry(r + 0.012, 0.019, 5, 14).rotateX(Math.PI / 2 + (R() - 0.5) * 0.12), '#c2a981', at(x, h - 0.16 - q * 0.036, z), 'rope'); } }
  if (ropes) for (const s of [0, 1]) for (let i = 0; i < m; i++) { const a = hs[i * 2 + s], c = hs[i * 2 + 2 + s], y = q => (a[1] - 0.2) * (1 - q) + (c[1] - 0.2) * q - 0.17 * 4 * q * (1 - q); b.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([0, 0.25, 0.5, 0.75, 1].map(q => V(a[0] * (1 - q) + c[0] * q, y(q), a[2] * (1 - q) + c[2] * q))), 12, 0.021, 5), '#c2a981', M, 'rope'); }
}
/** a garden lantern: a granite foot, an iron rod, a small glass house for the light. H: height of the rod */
export function lantern(b, M, H = 0.6, col = PAL.lamp) {
  const at = (...q) => M.clone().multiply(xf(...q)), iron = '#3f4142'; b.add(G.rbox(0.24, 0.13, 0.24, 0.025, 1), PAL.stone, at(0, 0.045, 0), 'stone'); b.add(new THREE.CylinderGeometry(0.02, 0.03, H, 8).translate(0, H / 2, 0), iron, at(0, 0.08, 0), 'iron'); const y = H + 0.08; b.add(new THREE.CylinderGeometry(0.085, 0.045, 0.04, 8), iron, at(0, y, 0), 'iron');
  b.glow(new THREE.CylinderGeometry(0.058, 0.05, 0.15, 10), col, at(0, y + 0.095, 0), 1.35); for (let i = 0; i < 4; i++) b.add(G.box(0.012, 0.17, 0.012), iron, at(Math.cos(i * 1.5708 + 0.785) * 0.082, y + 0.10, Math.sin(i * 1.5708 + 0.785) * 0.082), 'iron'); b.add(new THREE.ConeGeometry(0.125, 0.085, 8), iron, at(0, y + 0.225, 0), 'iron'); b.add(new THREE.TorusGeometry(0.026, 0.006, 5, 12), iron, at(0, y + 0.29, 0), 'iron');
}
