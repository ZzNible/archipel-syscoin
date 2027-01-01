// Water, a few small buildings and the boats, for the places nobody lands on. Few things, each of them drawn with care: lime, fitted stone,
// old oak, iron and rope. Everything static of one place goes into one mesh; what the wind moves uses the matter of the leaves.
import * as THREE from 'three';
import { PAL, G as K, Builder, arch, sides, xf, villager, rng } from './core/kit.js';
import { clamp, lerp, noise3, damp } from './core/noise.js';
import { gridAt, brim, lipOf, openAt } from './world_shape.js';
import { drain } from './core/works.js';
import { gridOf, FINE } from './world_terrain.js';
import { ring, surround, gate, raw } from './core/masonry.js';
import { Sprig } from './world_flora.js';
import { leafMat, flowMat } from './world_mat.js';
import { pelt } from './beast_coat.js';
import { catGeo, catCoat } from './beast_forms.js';

/** the shapes of the kit, with fewer sides on phones (never fewer than what gives the silhouette) */
const sd = (n, m = 5) => n <= m ? n : Math.max(m, Math.round(n * [0.55, 0.75, 1][FINE.level]));
export const G = { ...K, cyl: (a, b, h, s = 10) => K.cyl(a, b, h, sd(s, 6)), cone: (r, h, s = 8) => K.cone(r, h, sd(s, 6)), sph: (r, s = 10, t = 8) => K.sph(r, sd(s), sd(t, 4)), dome: (r, s = 20, t = 8) => K.dome(r, sd(s, 8), sd(t, 4)), tor: (r, t, s = 6, n = 32) => K.tor(r, t, sd(s, 4), sd(n, 10)), tube: (p, r, n = 40, s = 6) => K.tube(p, r, sd(n, 6), sd(s, 4)) };
const V = (x, y, z) => new THREE.Vector3(x, y, z), C = h => new THREE.Color(h), TAU = Math.PI * 2;
export const WOOD = PAL.wood, WOODD = PAL.woodD, STONE = PAL.stoneL, STONED = PAL.stone, WHITE = PAL.plaster, CABLE = '#efe6d6';
/** Y rotation and position, then local offsets */
export const at = (x, y, z, ry = 0, s = 1) => new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), ry), V(s, s, s));
/** a profile [radius, height] turned around the y axis, soft from top to bottom: towers, columns, feet */
export const lathe = (P, s = 32) => new THREE.LatheGeometry(P.map(p => new THREE.Vector2(p[0], p[1])), sides(sd(s, 12), Math.max(...P.map(p => p[0]))));
/** a column with six soft edges. tip: 0 a flat top with a worn rim, more: how much of its height the point takes */
export function prism(r, h, tip = 0) {
  const out = [], m = FINE.level ? 3 : 2, q = r * 0.3, c = r - q / Math.cos(Math.PI / 6); for (let i = 0; i < 6; i++) for (let j = 0; j < m; j++) { const a = i / 6 * TAU, t = a + (j / (m - 1) - 0.5) * TAU / 6; out.push([Math.sin(a) * c + Math.sin(t) * q, Math.cos(a) * c + Math.cos(t) * q, Math.sin(t), Math.cos(t)]); }
  const e = r * 0.16, R = tip ? [[1.02, 0, 0], [1, h * (1 - tip), 0.12], [0.94, h * (1 - tip) + e, 0.4], [0.03, h, 0.5]] : [[1.02, 0, 0], [1, h - e, 0], [1 - e * 0.35 / r, h - e * 0.3, 0.72], [1 - e / r, h, 1], [0, h, 1]], P = [], N = [], n = out.length;
  for (let k = 0; k < R.length - 1; k++) for (let i = 0; i < n; i++) { const v = (o, l) => { const [s, y, u] = l, w = Math.sqrt(1 - u * u); P.push(o[0] * s, y, o[1] * s); N.push(o[2] * w, u, o[3] * w); }, a = out[i], b = out[(i + 1) % n]; v(a, R[k]); v(b, R[k]); v(b, R[k + 1]); if (R[k + 1][0] > 0) { v(a, R[k]); v(b, R[k + 1]); v(a, R[k + 1]); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); return g;
}

/** one place: an island or an islet. x, z in the coordinates of its stage, y in metres above the sea */
export class Site {
  constructor(k, land, W, level) { this.k = k; this.land = land; this.W = W; this.level = level; this.G = gridOf(k); this.b = new Builder(); this.s = new Sprig(k.length * 13 + 1); this.occ = []; this.water = { p: [], c: [], f: [], i: [] }; this.R = rng(k.length * 991 + this.G.S.seed); land.updateWorldMatrix(true, false); this.M = land.matrixWorld; }
  H(x, z) { return gridAt(this.G, x, z); }
  /** ground, or the surface of the sea */
  y(x, z) { return Math.max(0, this.H(x, z)); }
  /** the lowest ground under something as wide as r: a foundation never floats */
  low(x, z, r = 1.2) { return Math.min(...[[0, 0], [r, 0], [-r, 0], [0, r], [0, -r]].map(o => this.H(x + o[0], z + o[1]))); }
  world(x, y, z) { return V(x, y, z).applyMatrix4(this.M); }
  keep(x, z, r) { this.occ.push([x, z, r]); return this; }
  add(g, c, m, M, kind = null) { this.b.add(g, c, M ? M.clone().multiply(m) : m, kind); return this; }
  glow(g, c, m, k, M) { this.b.glow(g, c, M ? M.clone().multiply(m) : m, k); return this; }
  /** a plant that the composition asks for, in the mesh of the trees of this place */
  tree(type, x, y, z, s = 1, ry = 0, M = null) { const m = xf(x, y, z, 0, ry, 0, s); this.W.forest.add(type, this.land, M ? M.clone().multiply(m) : m); return this; }
  /** a light: halo in the air, pool on the ground */
  light(x, y, z, { size = 3.4, color = PAL.lamp, pool = 2.6, ground = null } = {}) { const p = this.world(x, y, z); this.W.lamps.push([p.x, p.y, p.z, size, color]); if (pool) { const h = ground ?? this.H(x, z); if (h > 0.1) { const r = pool, e = 0.8, n = V((this.H(x - e, z) - this.H(x + e, z)) / (2 * e), 1, (this.H(x, z - e) - this.H(x, z + e)) / (2 * e)).normalize().transformDirection(this.M); const q = this.world(x, h + 0.1, z); this.W.pools.push([q, n, r, color]); } } return this; }
  smoke(x, y, z, k = 1) { const p = this.world(x, y, z); this.W.smokes.push([p.x, p.y, p.z, k]); }
  person(x, z, yaw, cloak, o = {}, y = null) { this.W.people.push({ p: V(x, y ?? this.H(x, z), z), yaw, cloak, o, land: this.land }); return this; }
  boat(x, z, yaw, kind = 'row', color = '#ffffff', s = 1) { const p = this.world(x, 0, z); const e = new THREE.Euler().setFromRotationMatrix(this.M, 'YXZ'); this.W.boats.push({ kind, x: p.x, z: p.z, yaw: yaw + e.y, color, s, ph: this.R() * 6 }); return this; }
  finish() { return drain(this.finishing()); }
  *finishing() {
    yield 'place'; const g = this.b.build(); g.traverse(o => { if (o.isMesh) o.name = 'site'; }); this.land.add(g); const leaf = (geo, name, cast) => { const m = new THREE.Mesh(geo, leafMat()); m.castShadow = cast; m.receiveShadow = true; m.name = name; this.land.add(m); return m; };
    yield 'cloth'; if (this.s.p.length) { const m = leaf(this.s.build(), 'cloth', this.level > 1), c = this.world(0, 0, 0); m.userData.veg = 'tuft'; this.W.lods.push({ x: c.x, z: c.z, r: this.G.S.R, set: d => { m.visible = d < [45, 75, 115][this.W.now]; } }); }
    if (this.water.p.length) { const w = this.water, q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(w.p, 3)); q.setAttribute('color', new THREE.Float32BufferAttribute(w.c, 3)); q.setAttribute('aF', new THREE.Float32BufferAttribute(w.f, 4)); q.setIndex(w.i); const m = new THREE.Mesh(q, flowMat()); m.name = 'water'; m.renderOrder = 1; this.land.add(m); } return this;
  }

  // ----- water -----
  pond(x, z, r, y, col = '#4fb0b8') { const P = this.G.S.ponds, q = lipOf(P, P?.findIndex(p => p[0] === x && p[1] === z)), w = this.water, c = C(col), n = 48, o = w.p.length / 3, pale = d => 0.78 + 0.444 * (d + 0.35); /* d metres outside the shore. A thin pale line follows it */ w.p.push(x, y, z); w.c.push(c.r, c.g, c.b); w.f.push(0, pale(-r), 0, 1); for (let i = 0; i < n; i++) { const a = i / n * TAU, X = Math.sin(a), Z = Math.cos(a), e = brim(x, z, r, Math.atan2(X, Z)), R = e + 0.02 + 0.3 * openAt(q, X * e, Z * e); /* it ends under its banks, and right at its lip */ w.p.push(x + X * R, y, z + Z * R); w.c.push(c.r, c.g, c.b); w.f.push(0, pale(R - e), 0, 1); w.i.push(o, o + 1 + i, o + 1 + (i + 1) % n); } return this; }
  /** a ribbon of water along points [x, y, z]; w: half width; kind 1 stream, 2 fall */
  ribbon(pts, w, { kind = 1, speed = 1, col = '#6fbec4', cols = 4, face = null, steep = false } = {}) { const W = this.water, c = C(col), o = W.p.length / 3; let L = 0; pts.forEach((p, i) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)]; let dx = b[0] - a[0], dz = b[2] - a[2]; if (face) { dx = face[0]; dz = face[1]; } const l = Math.hypot(dx, dz) || 1, nx = -dz / l, nz = dx / l; if (i) L += Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1], p[2] - pts[i - 1][2]); const hw = typeof w === 'function' ? w(i / (pts.length - 1)) : w; for (let j = 0; j <= cols; j++) { const v = j / cols * 2 - 1, bulge = kind === 2 ? (1 - v * v) * 0.35 : 0; W.p.push(p[0] + nx * v * hw + dx / l * bulge, p[1], p[2] + nz * v * hw + dz / l * bulge); W.c.push(c.r, c.g, c.b); W.f.push(L, j / cols, steep && Math.abs(b[1] - a[1]) > l * 0.8 ? 2 : kind, speed); if (i && j) { const q = o + i * (cols + 1) + j, r = q - cols - 1; W.i.push(r - 1, q - 1, r, r, q - 1, q); } } }); return this; }
  /** the water of basin i goes over its lip and lands in the next one */
  spill(i, w, o) { const P = this.G.S.ponds, [x, z, r, y] = P[i], q = lipOf(P, i), e = brim(x, z, r, Math.atan2(q[0], q[1])) * 0.98; return this.fall(x + q[0] * e, y + 0.1, z + q[1] * e, P[i + 1][3], w, q[0], q[1], { out: clamp(q[2] * 0.16, 1.1, 1.5), ...o }); }
  /** water that runs in the bed dug by the relief, a few pebbles on its banks */
  stream(i, { speed = 1, col, lift = 0.32, steep = true } = {}) { const S = this.G.streams[i], pts = [], R = this.R, tones = ['#ddd5c9', '#ebe4d9', '#cfc7bb']; for (let j = 0; j < S.q.length; j++) { const q = S.q[j]; if (j > 4 && S.y[j - 1] - S.dig + lift < -0.3) break; const under = (this.G.S.ponds || []).some(o => Math.hypot(q[0] - o[0], q[1] - o[1]) < o[2] * 0.86); pts.push([q[0], Math.max(0.05, S.y[j] - S.dig + lift) - (under ? 0.22 : 0), q[1]]); }
    for (let j = 1; j < pts.length - 1; j++) for (const a of [-1, 1]) { if (R() < 0.7) continue; const [x0, , z0] = pts[j - 1], [x1, , z1] = pts[j + 1], l = Math.hypot(x1 - x0, z1 - z0) || 1, q = S.w * (1 + R() * 0.4), x = pts[j][0] - (z1 - z0) / l * a * q, z = pts[j][2] + (x1 - x0) / l * a * q, s = 0.2 + R() * R() * 0.5; this.add(K.rock(s, j * 2 + a), tones[j % 3], xf(x, Math.max(this.H(x, z), pts[j][1] - 0.1) + s * 0.1, z, 0, j)); }
    const w = pts.map((_, j) => S.w * (0.98 + 0.16 * Math.sin(j * 1.3) + 0.1 * Math.sin(j * 2.9 + 1))), n = pts.length - 1; return this.ribbon(pts, u => w[Math.round(u * n)], { speed, col, steep }); }
  /** a waterfall from [x, y, z] down to y1, thrown towards (dx, dz) */
  fall(x, y, z, y1, w, dx, dz, { col = '#bfe6ea', out = 1.6, mist = false } = {}) { const l = Math.hypot(dx, dz) || 1, h = y - y1, pts = []; dx /= l; dz /= l; for (let i = 0; i <= 12; i++) { const k = i / 12, u = Math.sqrt(k) * out; pts.push([x + dx * u, y - h * k, z + dz * u]); } const F = this.water.f, f0 = F.length; this.ribbon(pts, k => w * (1 + k * 0.25), { kind: 2, speed: 1, col, cols: 6, face: [dx, dz] }); if (mist) for (let i = f0; i < F.length; i += 4) F[i + 2] += Math.floor((i - f0) / 28) / 12; /* it turns into mist before it lands */ const p = this.world(x + dx * (out + 0.4), y1, z + dz * (out + 0.4)); this.W.motes.push({ kind: 'spray', x: p.x, y: p.y, z: p.z, r: w * 1.5, n: Math.round(8 + w * 7), h: 1.4 + h * 0.1, color: '#ffffff' }); return this; }

  // ----- small architecture -----
  /** a small white house, one warm window */
  house(x, z, ry, s = 1, roof = PAL.roof, y = null) { arch.house(this.b, x, y ?? this.low(x, z) + 0.35, z, ry, s, roof); this.keep(x, z, 2.4 * s); return this; }
  /** a landing stage of light oak */
  jetty(x, z, ry, len = 10, { w = 2, y = 1.05, tee = 0 } = {}) { arch.dock(this.b, x, y, z, ry, len, w); if (tee) { const e = V(0, 0, len - 0.9).applyMatrix4(at(x, y, z, ry)), o = V(-tee / 2, 0, 0).applyMatrix4(at(0, 0, 0, ry)); arch.dock(this.b, e.x + o.x, y + 0.01, e.z + o.z, ry + Math.PI / 2, tee, w); } return this.keep(x, z, 1.4); }
  /** a small lighthouse of lime on a foot of granite: an iron gallery, a copper cap. Its light turns on with the night. s = 1 is 5 metres high */
  beacon(x, z, s = 1, y = null) {
    const g = y ?? this.y(x, z), M = at(x, g, z, 0, s), n = sd(48, 20), b = this.b, A = (...q) => M.clone().multiply(xf(...q)), iron = '#454a4c', copper = '#6f9a8c';
    b.add(ring([[1.45, -0.9], [1.42, 0.22], [1.30, 0.34], [0.2, 0.35]], n), STONED, M, 'ashlar'); b.add(ring([[0.95, 0.3], [0.93, 0.74], [0.82, 0.84], [0.5, 0.85]], n, 0.34), STONED, M, 'ashlar'); b.add(ring([[0.80, 0.3], [0.70, 1.3], [0.60, 2.4], [0.54, 3.4], [0.53, 3.70], [0.62, 3.82], [0.64, 3.95], [0.4, 3.96]], n), WHITE, M, 'plaster');
    surround(b, 0.21, 0.64, 0.075, 0.60, 0.26, A(0, 0.35, 0), 7); gate(b, 0.21, 0.64, 0.72, A(0, 0.35, 0), { leaves: 1, planks: 4, k: 0.5 }); for (const [a, h, r] of [[0.0, 2.35, 0.60], [2.2, 1.7, 0.665], [-2.0, 2.9, 0.565]]) { const W = A(0, h, 0, 0, a, 0); surround(b, 0.085, 0.20, 0.05, r - 0.05, 0.085, W, 5); b.pane(new THREE.PlaneGeometry(0.17, 0.30), '#ffbf73', W.clone().multiply(xf(0, 0.14, r + 0.004))); }
    b.add(ring([[0.3, 3.95], [0.90, 3.95], [0.93, 3.98], [0.93, 4.04], [0.3, 4.05]], n), iron, M, 'iron'); for (let i = 0; i < 12; i++) { const a = (i + 0.5) / 12 * TAU, X = Math.sin(a), Z = Math.cos(a); b.add(K.box(0.022, 0.42, 0.022), iron, A(X * 0.89, 4.25, Z * 0.89, 0, a), 'iron'); b.add(K.box(0.028, 0.05, 0.34), iron, A(X * 0.74, 3.90, Z * 0.74, 0, a), 'iron'); } for (const [h, t] of [[4.45, 0.018], [4.25, 0.009]]) b.add(G.tor(0.89, t, 6, 44).rotateX(Math.PI / 2), iron, A(0, h, 0), 'iron');
    b.add(ring([[0.44, 4.04], [0.44, 4.24], [0.41, 4.26], [0.2, 4.27]], n), WHITE, M, 'plaster'); this.glow(G.cyl(0.24, 0.24, 0.44, 24), PAL.lamp, xf(0, 4.27, 0), 1.7, M); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; b.add(K.box(0.022, 0.50, 0.03), iron, A(Math.sin(a) * 0.40, 4.51, Math.cos(a) * 0.40, 0, a), 'iron'); } b.add(G.tor(0.405, 0.012, 5, 32).rotateX(Math.PI / 2), iron, A(0, 4.5, 0), 'iron');
    b.add(ring([[0.2, 4.74], [0.49, 4.75], [0.49, 4.80], [0.42, 4.92], [0.28, 5.08], [0.12, 5.18], [0.07, 5.27], [0.0, 5.28]], n), copper, M, 'metal'); b.add(G.sph(0.06, 12, 8), PAL.brass, A(0, 5.33, 0), 'brass'); b.add(G.cyl(0.008, 0.012, 0.42, 5), iron, A(0, 5.36, 0), 'iron');
    this.light(x, g + 4.4 * s, z, { size: 8 * s, pool: 3.4 * s }); return this.keep(x, z, 2.2 * s);
  }
  /** an old footbridge: boards on two bent beams, rails of oak */
  bridge(x, z, ry, len = 6, { rise = 1.1, w = 1.7, y = 0.4 } = {}) {
    const M = at(x, y, z, ry), R = this.R, P = (k, dx, dy) => V(dx, (1 - k * k) * rise + dy, k * len / 2), n = Math.round(len / 0.25); for (let i = 0; i < n; i++) { const k = (i + 0.5) / n * 2 - 1, p = P(k, 0, 0); this.add(K.box(w * (0.96 + R() * 0.07), 0.055, len / n - 0.014), raw('#a1937f', 0.82 + R() * 0.34), xf(p.x, p.y, p.z, Math.atan(4 * k * rise / len), (R() - 0.5) * 0.02, 0), M, 'wood'); }
    for (const s of [-1, 1]) { this.add(G.tube([-1.04, -0.5, 0, 0.5, 1.04].map(k => P(k, s * w * 0.42, -0.13)), 0.10, 28, 8), raw('#6d5f50'), xf(), M, 'wood'); this.add(G.tube([-1, -0.5, 0, 0.5, 1].map(k => P(k, s * w / 2, 0.84)), 0.042, 28, 8), raw('#8f806c'), xf(), M, 'wood'); const m = Math.max(3, Math.round(len / 1.1)); for (let i = 0; i <= m; i++) { const q = P(i / m * 2 - 1, s * w / 2, 0); this.add(K.box(0.075, 1.0, 0.075), raw('#857562'), xf(q.x, q.y + 0.38, q.z), M, 'wood'); if (i < m) { const e = P((i + 1) / m * 2 - 1, s * w / 2, 0), d = e.clone().sub(q); this.add(K.box(0.035, 0.045, d.length()), raw('#97876f'), xf((q.x + e.x) / 2, (q.y + e.y) / 2 + 0.44, (q.z + e.z) / 2, -Math.atan2(d.y, d.z), 0, 0), M, 'wood'); } } } return this;
  }
  /** a hanging bridge between two points [x, y, z]: worn boards on ropes, two posts at each end */
  hanging(a, b, sag = 1.4) {
    const A = V(...a), B = V(...b), L = A.distanceTo(B), R = this.R, P = k => A.clone().lerp(B, k).add(V(0, -4 * k * (1 - k) * sag, 0)), ry = Math.atan2(B.x - A.x, B.z - A.z), ux = Math.cos(ry), uz = -Math.sin(ry), w = 0.62, n = Math.round(L / 0.36), ks = [0, 0.12, 0.25, 0.375, 0.5, 0.625, 0.75, 0.88, 1], rope = '#b99e76';
    for (let i = 0; i < n; i++) { const p = P((i + 0.5) / n), sl = Math.atan2(P((i + 1) / n).y - P(i / n).y, L / n); this.add(K.box(w * (2.0 + R() * 0.16), 0.045, L / n - 0.05 - R() * 0.03), raw('#9c8c76', 0.78 + R() * 0.40), xf(p.x, p.y + (R() - 0.5) * 0.02, p.z, -sl, ry + (R() - 0.5) * 0.05, (R() - 0.5) * 0.03), null, 'wood'); }
    for (const s of [-1, 1]) { const hand = k => 0.62 + 0.75 * (2 * k - 1) ** 2; this.add(G.tube(ks.map(k => P(k).add(V(ux * s * w * 0.9, -0.05, uz * s * w * 0.9))), 0.036, 30, 6), rope, xf(), null, 'rope'); this.add(G.tube(ks.map(k => P(k).add(V(ux * s * w, hand(k), uz * s * w))), 0.032, 30, 6), rope, xf(), null, 'rope'); for (let i = 1; i < n; i += 2) { const k = i / n, p = P(k); this.add(G.cyl(0.012, 0.012, hand(k) + 0.05, 4), rope, xf(p.x + ux * s * w, p.y - 0.04, p.z + uz * s * w), null, 'rope'); }
      for (const e of [A, B]) { const x = e.x + ux * s * w, z = e.z + uz * s * w; this.add(G.cyl(0.095, 0.125, 2.45, 12), raw('#8f7f6b'), xf(x, e.y - 0.8, z, (R() - 0.5) * 0.08, R() * 3, (R() - 0.5) * 0.08), null, 'wood'); for (let q = 0; q < 4; q++) this.add(G.tor(0.115, 0.022, 5, 16).rotateX(Math.PI / 2), rope, xf(x, e.y + 1.24 + q * 0.042, z), null, 'rope'); } } return this;
  }
  /** a garden lantern */
  lamp(x, z, h = 1.2, y = null) { const g = y ?? this.y(x, z); arch.lamp(this.b, x, g, z, h * 1.8); return this.light(x, g + h * 0.4 + 0.3, z, { size: 2.4, pool: 1.8, ground: g }); }
  /** a cat, seated: it keeps an eye on whoever sails by */
  cat(x, y, z, ry, c = null, s = 1) { const mat = catCoat(), look = mat.userData.look, m = pelt(catGeo(this.level), mat, [at(x, y, z, ry, s)], { layers: [3, 6, 11], level: this.level, near: 7, name: 'chat' }), W = this.W, q = V(), p = this.world(x, y + 0.5 * s, z); this.land.add(m); W.lods.push({ x: p.x, z: p.z, r: 1, set: d => { m.visible = d < 170; } });
    W.ups.push((dt, t, app) => { if (!m.visible) return; q.copy(app.player?.pos || app.camera.position).sub(p); const d = q.length(), w = Math.atan2(q.x, q.z) - ry - Math.atan2(m.matrixWorld.elements[8], m.matrixWorld.elements[10]), e = Math.atan2(Math.sin(w), Math.cos(w)), near = d < 60 && Math.abs(e) < 2.1; look.x = damp(look.x, near ? clamp(e, -1.15, 1.15) : Math.sin(t * 0.23) * 0.6, 2.2, dt); look.y = damp(look.y, near ? clamp(-Math.atan2(q.y, Math.hypot(q.x, q.z)), -0.45, 0.3) : 0.06, 2.2, dt); }); return this; }
}

// ---------- boats: one geometry each, drawn by instancing ----------
/** a soft hull: the same skin outside and inside, a slim rail around it */
function hull(S, L, w, h, trim) {
  const n = sd(18, 10), sec = 8, P = []; for (let i = 0; i <= n; i++) { const k = i / n * 2 - 1, q = Math.sqrt(Math.max(0, 1 - Math.pow(Math.abs(k), k > 0 ? 2.1 : 3.4))) * 0.98 + 0.02, up = 0.34 * k * k * h + (k > 0 ? 0.25 * Math.pow(k, 4) * h : 0), row = []; for (let j = 0; j <= sec; j++) { const a = j / sec * Math.PI; row.push(V(-Math.cos(a) * w * q, up + h * (0.62 - Math.sin(a) * 0.95 * (0.35 + 0.65 * q)), k * L)); } P.push(row); }
  const N = P.map((r, i) => r.map((_, j) => { const a = P[Math.max(0, i - 1)][j], b = P[Math.min(n, i + 1)][j], c = r[Math.max(0, j - 1)], d = r[Math.min(sec, j + 1)]; return b.clone().sub(a).cross(d.clone().sub(c)).normalize(); })), out = C('#ffffff'), inn = C('#dcc29c'); if (N[n >> 1][sec >> 1].y > 0) N.forEach(r => r.forEach(v => v.negate()));
  for (let i = 0; i < n; i++) for (let j = 0; j < sec; j++) for (const [a, b] of [[i, j], [i, j + 1], [i + 1, j], [i, j + 1], [i + 1, j + 1], [i + 1, j]]) { S.v(P[a][b], N[a][b], out, 0); S.v(V(P[a][b].x * 0.95, P[a][b].y + 0.05, P[a][b].z * 0.985), N[a][b].clone().negate(), inn, 0); }
  for (const s of [0, sec]) S.add(K.tube(P.map(r => r[s]), 0.039, 18, 6), trim); return P;
}
/** a soft sail: a grid of points with its own smooth normals. f(u, v) gives a point, u along the foot, v up the mast */
function sail(S, f, c0, c1, n = 7, m = 10, flex = 0.3) { const e = 0.02, N = (u, v) => f(u + e, v).sub(f(u - e, v)).cross(f(u, v + e).sub(f(u, v - e))).normalize(), a = C(c0), b = C(c1); for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) for (const [p, q] of [[i, j], [i + 1, j], [i + 1, j + 1], [i, j], [i + 1, j + 1], [i, j + 1]]) { const u = p / n, v = q / m; S.v(f(u, v), N(clamp(u, 0.03, 0.97), clamp(v, 0.03, 0.97)), a.clone().lerp(b, u * 0.7 + (1 - v) * 0.3), flex * u); } }
export const BOATS = {
  row: () => { const S = new Sprig(61); hull(S, 1.7, 0.72, 0.62, PAL.wood); for (const z of [-0.7, 0.35]) S.add(K.rbox(1.22, 0.07, 0.3, 0.03), PAL.wood, xf(0, 0.38, z)); return S; },
  /** a white sailing boat: one tall sail, one jib */
  sail: () => { const S = new Sprig(65); hull(S, 2.9, 0.95, 0.85, PAL.wood); S.add(K.rbox(1.45, 0.06, 2.8, 0.03), '#e0c8a4', xf(0, 0.36, -0.4)); S.add(K.cyl(0.035, 0.06, 5.9, 10), '#efe2cc', xf(0, 0.2, 0.35)); S.add(K.cyl(0.032, 0.032, 2.6, 8), '#efe2cc', xf(0, 0.98, 0.35, -Math.PI / 2));
    sail(S, (u, v) => { const w = 2.45 * Math.pow(1 - v, 0.72) * (1 + 0.16 * Math.sin(Math.PI * v)); return V(Math.sin(u * Math.PI * 0.8) * 0.5 * Math.pow(1 - v, 0.6), 1.05 + v * 4.75, 0.3 - u * w); }, '#ffffff', '#f3e7d6'); sail(S, (u, v) => { const k = 1 - v; return V(0.34 * Math.sin(Math.PI * u) * k, 0.95 + v * 4.2, lerp(2.85, 0.42, v) - u * 1.7 * k); }, '#ffffff', '#f6eddf', 5, 8); S.add(K.sph(0.09, 10, 8), PAL.lamp, xf(0, 0.98, 2.75), 0, 1.6); return S; },
};
export { villager, clamp, noise3 };
