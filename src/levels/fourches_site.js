// The gorge of Les Fourches: a natural arch, giant scales, one path that splits over two bridges, a watchtower and the four Sentry fires.
import { THREE, PAL, G, Builder, xf, mesh, glowMat, matGlow, glow, lum, arch, rng } from '../core/kit.js';
import { noise2, clamp, damp, lerp, smooth } from '../core/noise.js';
import { SHAPES } from '../world_shape.js';
import { energyMat, crates } from './_props.js';

// Behind the arch the gorge opens on the sea: a low pass between two walls, right where the sun goes down.
{ const F = SHAPES.fourches, relief = F.relief; F.relief = (x, z, n, o) => { const h = relief(x, z, n, o), w = 9.5 + Math.max(0, -z - 16) * 0.4, k = smooth(w + 5, w, Math.abs(x + 2.4)) * smooth(-13, -17, z); const low = k > 0 ? lerp(h, Math.min(h, lerp(5.6, 1.6, smooth(-34, -41, z)) + n * 1.2), k) : h, e = Math.max(smooth(6, 3, Math.abs(x - 26)) * smooth(-19.5, -21.5, z), smooth(4.5, 2, Math.abs(x + 20)) * smooth(-21.5, -23, z)); /* two notches: no water hanging in front of the sky */ return e > 0 ? lerp(low, Math.min(low, x > 0 ? 5.5 : 2.6), e) : low; }; }

export const FY = 3, BY = 4.4; // height of the front plateau and of the back ledge
export const HUB = [0, 15.1, -8.4], SPAN = 6.6; // the scales
const v3 = (x, y, z) => new THREE.Vector3(x, y, z);
const edgeF = x => 1.5 + noise2(x * 0.42, 3.1) * 0.8 - x * x * 0.004, edgeB = x => -5.5 + noise2(x * 0.45, 9.7) * 0.7 + x * x * 0.004;
/** half width of the fork: wide on a computer, tight on a phone held upright (chosen when the island is built) */
export const geo = { W: 8.3, D: 4.7 };
/** the path of light: side -1 = left bridge, 1 = right bridge */
export const way = s => { const w = geo.W * s; return new THREE.CatmullRomCurve3([v3(0, FY, 3.9), v3(w * 0.27, FY, 2.5), v3(w * 0.56, FY + 0.12, 0.3), v3(w * 0.8, FY + 0.62, -2.5), v3(w * 0.97, BY, -5.6), v3(w * 1.06, BY, -8.3)]); };
export const trunk = () => new THREE.CatmullRomCurve3([v3(0, FY, 14.6), v3(0.25, FY, 9), v3(0, FY, 3.9)]);
const CROWN = new THREE.CatmullRomCurve3([v3(-15.6, -2.5, -12.4), v3(-14.6, 5, -12.4), v3(-12.6, 12.2, -12), v3(-7.4, 18.1, -11.6), v3(0, 20, -11.4), v3(7.6, 18.4, -11.6), v3(13, 12.6, -12), v3(15.2, 5, -12.4), v3(16.4, -2.5, -12.4)]);
const FIRE_U = [0.36, 0.455, 0.545, 0.64];

const BANDS = ['#6b5583', '#8f6a8c', '#b3808b', '#7c6090', '#cf9d8d', '#97718f', '#60507f'];
/** rock tube with strata: noisy section, small ledges, one flat colour per face */
function rockTube(curve, rad, nu, nv, seed, sz = 1) {
  const P = [], z = v3(0, 0, 1), A = v3(), B = v3(), d = v3();
  for (let i = 0; i <= nu; i++) {
    const u = i / nu, p = curve.getPointAt(u), t = curve.getTangentAt(u); A.crossVectors(t, z).normalize(); B.crossVectors(A, t).normalize(); const row = [];
    for (let j = 0; j < nv; j++) { const a = (j + (i % 2) * 0.5) / nv * Math.PI * 2; d.copy(A).multiplyScalar(Math.cos(a)).addScaledVector(B, Math.sin(a) * sz); const y = p.y + d.y * rad(u), k = rad(u) * (0.9 + 0.3 * noise2(p.x * 0.33 + seed + d.x, y * 0.33 + d.z * 1.4) + (Math.floor(y * 0.85) % 2 ? 0.055 : -0.055)); row.push(p.clone().addScaledVector(d, k)); }
    P.push(row);
  }
  const pos = [], col = [], R = rng(seed * 31 + 7), c = new THREE.Color(), tri = (a, b, e) => { pos.push(...a.toArray(), ...b.toArray(), ...e.toArray()); const y = (a.y + b.y + e.y) / 3 + noise2(a.x * 0.2, a.z * 0.3) * 0.8; c.set(BANDS[((Math.floor(y * 0.62) % 7) + 7) % 7]).multiplyScalar(0.92 + R() * 0.16); if (y < 1.5) c.lerp(new THREE.Color('#3a3166'), clamp((1.5 - y) / 3)); col.push('#' + c.getHexString()); };
  for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const a = P[i][j], b = P[i][(j + 1) % nv], e = P[i + 1][j], f = P[i + 1][(j + 1) % nv]; if (i % 2) { tri(a, e, f); tri(a, f, b); } else { tri(a, e, b); tri(b, e, f); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); return [g, (x, y, zz, i) => col[Math.floor(i / 3)]];
}
/** plateau: stacked layers of rock with a grassy lip. pts: outline as [x, z] */
function mesa(b, pts, y, seed) {
  const cx = pts.reduce((a, p) => a + p[0], 0) / pts.length, cz = pts.reduce((a, p) => a + p[1], 0) / pts.length;
  const layer = (y0, y1, grow, c, wob) => { const s = new THREE.Shape(); pts.forEach(([x, z], i) => { const dx = x - cx, dz = z - cz, l = Math.hypot(dx, dz), k = 1 + (grow + noise2(i * 0.9 + seed, y0 * 2) * wob) / l; const X = cx + dx * k, Y = -(cz + dz * k); if (i) s.lineTo(X, Y); else s.moveTo(X, Y); }); s.closePath(); b.add(new THREE.ExtrudeGeometry(s, { depth: y1 - y0, bevelEnabled: false }).rotateX(-Math.PI / 2), c, xf(0, y0, 0)); };
  const n = Math.round((y + 0.4) / 0.85), h = (y + 0.4) / n; for (let i = 0; i < n; i++) layer(-0.4 + i * h, -0.4 + (i + 1) * h - (i === n - 1 ? 0.2 : 0), 0.5 - i * 0.14, new THREE.Color(BANDS[(i + seed) % 5]).lerp(new THREE.Color('#3a3166'), clamp(0.62 - i * 0.2)), 0.42);
  layer(y - 0.2, y, 0.34, '#7cb58c', 0.12);
}
/** flat strip along a curve */
export function ribbon(curve, w, dy, n = 40, t0 = 0, t1 = 1) {
  const pos = [], idx = []; for (let i = 0; i <= n; i++) { const t = t0 + (t1 - t0) * i / n, p = curve.getPointAt(t), d = curve.getTangentAt(t), nx = -d.z, nz = d.x, l = Math.hypot(nx, nz) || 1; pos.push(p.x + nx / l * w / 2, p.y + dy, p.z + nz / l * w / 2, p.x - nx / l * w / 2, p.y + dy, p.z - nz / l * w / 2); if (i < n) { const k = i * 2; idx.push(k, k + 2, k + 1, k + 1, k + 2, k + 3); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
const rod = (b, p, q, r, c, s = 5) => { const d = q.clone().sub(p), l = d.length(), m = new THREE.Matrix4().compose(p.clone().lerp(q, 0.5), new THREE.Quaternion().setFromUnitVectors(v3(0, 1, 0), d.normalize()), v3(1, 1, 1)); b.add(new THREE.CylinderGeometry(r, r, l, s), c, m); };
const pine = (b, x, y, z, s, ry = 0) => { b.add(G.cyl(0.13, 0.2, 1.1, 5), '#6b4a45', xf(x, y, z, 0, ry, 0, s)); [[1.2, 1.7, 0.8], [0.95, 1.5, 1.75], [0.64, 1.35, 2.6]].forEach(([r, h, yy], i) => b.add(G.cone(r, h, 7), ['#3c7a70', '#4f917c', '#79b08c'][i], xf(x, y + yy * s, z, 0, ry + i, 0, s))); };

function bridge(b, s) {
  const c = way(s), at0 = z => { let t = 0; while (t < 1 && c.getPointAt(t).z > z) t += 0.005; return t; }, t0 = at0(1.75), t1 = at0(-5.15), N = Math.round(c.getLength() * (t1 - t0) / 0.36), m = new THREE.Matrix4();
  for (let i = 0; i <= N; i++) { const t = t0 + (t1 - t0) * i / N, p = c.getPointAt(t), d = c.getTangentAt(t); m.makeRotationY(Math.atan2(d.x, d.z)).setPosition(p.x, p.y - 0.09, p.z); b.add(G.box(2, 0.11, 0.3), i % 3 ? '#9a6c50' : '#b5835c', m.clone()); }
  for (const w of [-1, 1]) {
    const side = t => { const p = c.getPointAt(t), d = c.getTangentAt(t), l = Math.hypot(d.x, d.z); return p.add(v3(d.z / l * w * 1.02, 0, -d.x / l * w * 1.02)); }; let prev = null;
    for (let i = 0; i <= 4; i++) { const t = t0 - 0.02 + (t1 - t0 + 0.04) * i / 4, p = side(t), main = i === 0 || i === 4, h = main ? 1.25 : 0.72; b.add(G.cyl(main ? 0.1 : 0.05, main ? 0.13 : 0.05, h + (main ? 0.9 : 0.3), 6), '#6a4640', xf(p.x, p.y - (main ? 0.9 : 0.3), p.z)); if (main) { b.glow(G.box(0.2, 0.26, 0.2), PAL.lamp, xf(p.x, p.y + h + 0.16, p.z), 2.2); b.add(G.cone(0.22, 0.18, 4), PAL.dark, xf(p.x, p.y + h + 0.3, p.z, 0, Math.PI / 4)); } const q = p.clone().add(v3(0, h - 0.08, 0)); if (prev) { const mid = prev.clone().lerp(q, 0.5).add(v3(0, -0.14, 0)); rod(b, prev, mid, 0.035, '#d8b58a', 4); rod(b, mid, q, 0.035, '#d8b58a', 4); } prev = q; }
  }
  for (const w of [-0.8, 0.8]) for (let i = 0; i < 6; i++) { const at = t => { const p = c.getPointAt(t), d = c.getTangentAt(t), l = Math.hypot(d.x, d.z); return p.add(v3(d.z / l * w, -0.2 - Math.sin((t - t0) / (t1 - t0) * Math.PI) * 0.12, -d.x / l * w)); }; rod(b, at(t0 + (t1 - t0) * i / 6), at(t0 + (t1 - t0) * (i + 1) / 6), 0.07, '#6a4640', 5); }
}

function tower(b, x, z) {
  b.add(...rockTube(new THREE.CatmullRomCurve3([v3(x - 0.4, -2, z), v3(x, 3, z - 0.2), v3(x + 0.1, 7.6, z)]), u => 2.7 - u * 0.9, 10, 8, 5));
  b.add(G.cyl(1.85, 1.6, 0.35, 9), '#7cb58c', xf(x, 7.5, z)); const y = 7.8;
  for (const [i, k] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) rod(b, v3(x + i * 1.15, y - 0.4, z + k * 1.15), v3(x + i * 0.85, y + 5.2, z + k * 0.85), 0.13, '#7a5146', 6);
  for (let h = 0; h < 3; h++) for (const [ax, az] of [[1, 0], [0, 1]]) for (const s of [-1, 1]) { const r0 = 1.12 - h * 0.1, y0 = y + 0.2 + h * 1.6, a = v3(x + (ax ? -r0 : s * r0), y0, z + (ax ? s * r0 : -r0)), c = v3(x + (ax ? r0 : s * r0), y0 + 1.45, z + (ax ? s * r0 : r0)); rod(b, a, c, 0.06, '#8f6350', 4); b.add(G.box(ax ? r0 * 2 : 0.1, 0.1, ax ? 0.1 : r0 * 2), '#8f6350', xf(x + (ax ? 0 : s * r0), y0 + 1.5, z + (ax ? s * r0 : 0))); }
  b.add(G.slab(3.3, 0.26, 3.3), '#a8785a', xf(x, y + 5.1, z)); b.add(G.slab(2.2, 1.7, 2.2), '#c99a72', xf(x, y + 5.35, z)); b.add(G.slab(2.4, 0.18, 2.4), '#7a5146', xf(x, y + 7, z));
  for (const s of [-1, 1]) { b.add(G.box(3.3, 0.08, 0.08), '#7a5146', xf(x, y + 6, z + s * 1.6)); b.add(G.box(0.08, 0.08, 3.3), '#7a5146', xf(x + s * 1.6, y + 6, z)); for (const w of [-1.6, 0, 1.6]) { b.add(G.slab(0.09, 0.75, 0.09), '#7a5146', xf(x + w, y + 5.3, z + s * 1.6)); b.add(G.slab(0.09, 0.75, 0.09), '#7a5146', xf(x + s * 1.6, y + 5.3, z + w)); } }
  b.glow(G.box(0.9, 0.62, 0.05), PAL.lamp, xf(x, y + 6.3, z + 1.11), 1.9); b.glow(G.box(0.05, 0.62, 0.9), PAL.lamp, xf(x + 1.11, y + 6.3, z), 1.9); b.add(G.box(0.06, 0.66, 0.08), '#7a5146', xf(x, y + 6.3, z + 1.13));
  b.add(new THREE.ConeGeometry(2.5, 2.7, 4).rotateY(Math.PI / 4), '#2f7f78', xf(x, y + 8.45, z)); b.add(new THREE.ConeGeometry(2.62, 0.5, 4).rotateY(Math.PI / 4), '#245f63', xf(x, y + 7.3, z)); b.add(G.cyl(0.05, 0.05, 1.6, 5), '#e6b565', xf(x, y + 9.6, z)); b.add(new THREE.ConeGeometry(0.3, 1.3, 3).rotateZ(-Math.PI / 2).scale(1, 1, 0.12), '#ff6f61', xf(x + 0.68, y + 10.85, z));
  for (let i = 0; i < 9; i++) b.add(G.box(0.6, 0.06, 0.06), '#d8b58a', xf(x + 0.2, y + 0.3 + i * 0.55, z + 1.3 - i * 0.03)); for (const s of [-1, 1]) rod(b, v3(x + 0.2 + s * 0.3, y - 0.3, z + 1.33), v3(x + 0.2 + s * 0.3, y + 5.2, z + 1.05), 0.035, '#d8b58a', 4);
}

export function landmark(I, app) {
  { const up = innerWidth / innerHeight < 0.95; geo.W = up ? 4.7 : 8.3; geo.D = up ? 3.7 : 4.7; } const DROP = geo.D; const g = new THREE.Group(), b = new Builder(), GOLD = '#d39a4e', GOLDL = '#f0c679';
  // --- the two sides of the gorge ---
  const arcPts = (r, a0, a1, n) => Array.from({ length: n + 1 }, (_, i) => { const a = a0 + (a1 - a0) * i / n; return [Math.sin(a) * r, Math.cos(a) * r]; }), line = (f, x0, x1, n) => Array.from({ length: n + 1 }, (_, i) => { const x = x0 + (x1 - x0) * i / n; return [x, f(x)]; });
  mesa(b, [...line(edgeF, -14.4, 14.4, 24), ...arcPts(15, 1.44, -1.44, 26)], FY, 1); mesa(b, [...line(edgeB, 14.8, -14.8, 24), ...arcPts(16.6, -2.02, -Math.PI * 2 + 2.02, 22)], BY, 2);
  { const t = new Builder(); arch.plaza(t, 5.6, 0, '#c2a6a8', '#8d7796', 3); for (const q of t.g.slice(1)) b.g.push(q.translate(0, FY + 0.03, 7.6)); }
  // --- arch, tower, bridges ---
  b.add(...rockTube(CROWN, u => 1.75 + 2.1 * Math.pow(Math.abs(u - 0.5) * 2, 1.7), 46, 9, 2, 0.95)); for (const [x, y, z, s, k] of [[-12.2, 0.4, -9.6, 2.6, 3], [13.2, 0.6, -9.4, 2.8, 8], [-16.5, 0, -8.4, 2.4, 12], [16.8, 0, -7.6, 2.2, 15], [-15.4, 1.4, 3.4, 1.8, 21], [15.2, 1.4, 4, 2, 24]]) b.add(G.rock(s, k), BANDS[k % 5], xf(x, y, z));
  tower(b, -12.3, -2.1); bridge(b, -1); bridge(b, 1);
  for (const [x, y, z, s] of [[-9.4, 17.4, -11.6, 0.8], [10.2, 16.3, -11.6, 0.9], [11.4, 15.1, -11.2, 0.6], [-12, BY, -7.6, 0.8], [12.4, BY, -7.4, 1.05], [11.6, BY, -9.6, 0.8], [-12.6, FY, 6.2, 1.15], [12.8, FY, 4, 1.05], [-6.4, BY, -11.6, 0.75], [-4.6, BY, -12.6, 0.95], [5.2, BY, -12.4, 1], [6.9, BY, -11.8, 0.7]]) pine(b, x, y - 0.1, z, s, x);
  arch.house(b, 9.7, FY + 0.1, 5.4, -0.55, 0.92, '#2f7f78', '#e2bd97'); crates(b, 7.2, 4.2, 5, FY); arch.stairs(b, 0, FY, 14.4, 0, 14, 4.4, '#a894a4');
  for (const [x, z] of [[-3, 12.2], [3, 12.2], [-6.9, 4.6], [6.9, 9.8], [-7, 9.6]]) arch.lamp(b, x, FY, z, 2.1); arch.lamp(b, 3.6, BY, -8.8, 1.9); arch.lamp(b, -3.6, BY, -8.8, 1.9);
  { const s = v3(2.6, FY, 3.9); b.add(G.cyl(0.09, 0.11, 2.1, 6), '#6a4640', xf(s.x, s.y, s.z)); for (const [k, y] of [[-1, 1.75], [1, 1.35]]) { b.add(G.box(1.25, 0.32, 0.1), '#c99a72', xf(s.x + k * 0.42, s.y + y, s.z + 0.06, 0, -k * 0.35)); b.add(new THREE.CylinderGeometry(0.23, 0.23, 0.1, 3).rotateX(Math.PI / 2).rotateZ(-k * Math.PI / 2), '#c99a72', xf(s.x + k * 1.05, s.y + y, s.z + 0.06 + 0.23, 0, -k * 0.35)); } }
  // life on the ledges: tufts, bushes, flat stones, flowers
  { const R = rng(77), spot = (x, z) => (z > edgeF(x) + 0.5 && Math.hypot(x, z - 7.6) > 6 && Math.hypot(x, z) < 14.2 ? FY : z < edgeB(x) - 0.4 && Math.hypot(x, z) < 15.6 && Math.abs(Math.abs(x) - geo.W * 1.06) > 2.1 ? BY : 0); let n = 0; for (let i = 0; i < 700 && n < 120; i++) { const x = (R() - 0.5) * 29, z = R() * 29 - 15, y = spot(x, z); if (!y) continue; n++; const k = R(), c = new THREE.Color('#5d9a78').lerp(new THREE.Color('#b9d28a'), R()); if (k < 0.45) for (let q = 0; q < 4; q++) b.add(new THREE.ConeGeometry(0.06, 0.5 + R() * 0.35, 3).translate(0, 0.25, 0), c, xf(x + (q - 1.5) * 0.1, y, z + (q % 2) * 0.1, (R() - 0.5) * 0.7, 0, (q - 1.5) * 0.22)); else if (k < 0.62) b.add(G.rock(0.3 + R() * 0.32, n), c.multiplyScalar(0.86), xf(x, y + 0.1, z)); else if (k < 0.7) b.add(G.cyl(0.4 + R() * 0.5, 0.5 + R() * 0.5, 0.07, 7), '#8f8a9c', xf(x, y, z, 0, R() * 3)); else if (k < 0.92) b.add(G.oct(0.1), ['#ffb0c4', '#ffe28a', '#cdb7ff'][n % 3], xf(x, y + 0.28, z)); else b.add(G.rock(0.24 + R() * 0.3, n + 50), '#9c8cab', xf(x, y + 0.06, z)); } }
  // landings under the pans, bracket and ring that carry the scales
  for (const s of [-1, 1]) { const x = s * geo.W * 1.06; b.add(G.cyl(1.9, 2.1, 0.22, 16), '#8d7796', xf(x, BY - 0.06, -8.7)); b.add(G.cyl(1.55, 1.6, 0.1, 16), '#c2a6a8', xf(x, BY + 0.14, -8.7)); }
  b.add(G.box(0.8, 0.7, 4.2), '#7a5146', xf(0, 18.35, -9.7, 0.06)); b.add(G.box(1, 0.16, 4.3), GOLD, xf(0, 18.75, -9.7, 0.06)); for (let i = 0; i < 3; i++) b.add(G.tor(0.3, 0.085, 6, 12).scale(0.8, 1.25, 1).rotateY(i % 2 ? Math.PI / 2 : 0), i % 2 ? GOLDL : GOLD, xf(0, 17.85 - i * 0.55, HUB[2])); b.add(G.tor(0.56, 0.12, 6, 18), GOLD, xf(0, 16.2, HUB[2]));
  const st = b.build(), lampMat = new THREE.MeshBasicMaterial().copy(matGlow()); lampMat.onBeforeCompile = matGlow().onBeforeCompile; lampMat.customProgramCacheKey = matGlow().customProgramCacheKey; st.userData.glow.material = lampMat; g.add(st);
  // --- river, mist ---
  const river = new THREE.Mesh(new THREE.PlaneGeometry(35, 9.6).rotateX(-Math.PI / 2), energyMat('#5d8dff', '#1a1f6b', { scale: 1.7, speed: 0.7, k: 0.62, flow: [1, 0.15] })); river.position.set(0, 0.12, -2.1); g.add(river); const rA = river.material.uniforms.uA.value.clone(), rB = river.material.uniforms.uB.value.clone();
  const mist = [[-5, 0.9, -2.6, 13], [5.5, 0.9, -2.4, 13]].map(([x, y, z, s]) => { const m = glow('#7f9dff', s, 0.2); m.scale.y = s * 0.36; m.position.set(x, y, z); g.add(m); return m; });
  // --- the path of light ---
  const ways = [[trunk(), 0.62], [way(-1), 0.62], [way(1), 0.62]].map(([c, w], i) => { const m = mesh(ribbon(c, w, i ? 0.1 : 0.13, i ? 46 : 20), glowMat(PAL.sys, 0.4), { cast: false, receive: false }); g.add(m); return m; });
  // --- the scales ---
  const hub = new THREE.Group(), arms = new THREE.Group(); hub.position.set(...HUB); g.add(hub); hub.add(arms);
  { const a = new Builder(); for (const s of [-1, 1]) { a.add(new THREE.CylinderGeometry(0.17, 0.36, SPAN - 0.2, 8).rotateZ(-s * Math.PI / 2), GOLD, xf(s * SPAN / 2, 0, 0)); a.add(G.cyl(0.3, 0.3, 0.24, 8).rotateZ(Math.PI / 2), GOLDL, xf(s * 2.1, 0, 0)); a.add(G.cyl(0.26, 0.26, 0.2, 8).rotateZ(Math.PI / 2), GOLDL, xf(s * 4.4, 0, 0)); a.add(G.tor(0.34, 0.09, 6, 14), GOLDL, xf(s * SPAN, 0, 0)); rod(a, v3(s * 0.5, 0.95, 0), v3(s * 3.9, 0.16, 0), 0.07, GOLDL); } arms.add(a.build());
    const h = new Builder(); h.add(new THREE.CylinderGeometry(0.82, 0.82, 0.62, 20).rotateX(Math.PI / 2), GOLD, xf()); h.add(new THREE.CylinderGeometry(0.62, 0.62, 0.74, 20).rotateX(Math.PI / 2), '#8a5f3a', xf()); h.add(G.cone(0.2, 2.5, 5).rotateX(Math.PI), GOLDL, xf(0, -0.7, 0.28)); h.add(G.cone(0.3, 0.7, 6), GOLDL, xf(0, 0.74, 0)); hub.add(h.build()); }
  const heart = mesh(G.oct(0.4), glowMat(PAL.sysLight, 0.8), { cast: false, receive: false }); heart.position.z = 0.42; hub.add(heart); const dial = new Builder(); dial.add(new THREE.TorusGeometry(3.05, 0.07, 5, 26, 1.1).rotateZ(-Math.PI / 2 - 0.55), GOLD, xf()); for (let i = -3; i <= 3; i++) dial.add(G.box(0.06, i ? 0.24 : 0.46, 0.08), GOLDL, new THREE.Matrix4().makeRotationZ(i * 0.17).multiply(xf(0, -3.05, 0))); const dl = dial.build(); dl.position.set(HUB[0], HUB[1], HUB[2] + 0.1); g.add(dl);
  const pans = [-1, 1].map(s => { const p = new THREE.Group(), q = new Builder(), R = 1.72; q.add(G.cyl(R, 1.05, 0.3, 20), GOLD, xf(0, -0.3, 0)); q.add(G.cyl(0.5, 0.2, 0.24, 10), '#8a5f3a', xf(0, -0.52, 0)); q.add(G.tor(R, 0.085, 6, 28).rotateX(Math.PI / 2), GOLDL, xf()); for (let i = 0; i < 3; i++) { const a = i / 3 * Math.PI * 2 + Math.PI / 6; rod(q, v3(Math.cos(a) * R, 0.02, Math.sin(a) * R), v3(0, DROP - 0.55, 0), 0.034, GOLDL, 4); } q.add(G.cone(0.2, 0.5, 6), GOLD, xf(0, DROP - 0.72, 0)); p.add(q.build()); p.userData.side = s; const r = mesh(G.ring(1.3, 1.42, 32), glowMat(PAL.lamp, 0.7), { cast: false, receive: false }); r.position.y = 0.02; p.add(r); p.userData.ring = r; g.add(p); return p; });
  // --- the four Sentry fires, on the crown of the arch ---
  const fb = new Builder(), fires = FIRE_U.map((u, i) => { const p = CROWN.getPointAt(u), y = p.y + 1.75; fb.add(G.cyl(0.42, 0.72, 1.5, 6), '#8f7a9c', xf(p.x, y - 1, p.z)); fb.add(G.cyl(0.62, 0.42, 0.22, 6), '#d8c3cc', xf(p.x, y + 0.5, p.z)); for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2 + Math.PI / 4; fb.add(G.cyl(0.04, 0.04, 1.35, 4), '#4a4066', xf(p.x + Math.cos(a) * 0.46, y + 0.7, p.z + Math.sin(a) * 0.46)); } fb.add(G.cone(0.72, 0.6, 6), '#4a4066', xf(p.x, y + 2.05, p.z));
    const o = new THREE.Group(); o.position.set(p.x, y + 1.36, p.z); const c = mesh(new THREE.OctahedronGeometry(0.42, 0).scale(0.8, 1.35, 0.8), glowMat(PAL.lock, 1.4), { cast: false, receive: false }), h = glow(PAL.lock, 5, 0.5); o.add(c, h); g.add(o); return { obj: o, gem: c, halo: h, k: 0.4, to: 0.4, i }; }); g.add(fb.build());
  const L = new THREE.PointLight('#ffb070', 120, 34, 1.7); L.position.set(0, 9.5, -3.6); g.add(L);

  let span = SPAN, tilt = 0, vel = 0, want = 0, power = 1, lit = 0, pulse = 0; const wk = [0.5, 0.35, 0.35], wc = [PAL.sys, PAL.sys, PAL.sys].map(c => new THREE.Color(c));
  const S = {
    group: g, pans, fires, hub, ways,
    /** arms length: shorter on a phone held upright */
    setSpan(k) { span = k; arms.scale.x = k / SPAN; },
    /** weight on the left and right pans; the beam leans towards the heavier one */
    weigh(l, r) { want = clamp((l - r) * 0.028, -0.19, 0.19); },
    kick(v) { vel += v; }, get tilt() { return tilt; },
    setPower(k) { power = k; }, get power() { return power; },
    setFire(i, k) { fires[i].to = k; }, fireAll(k) { fires.forEach(f => { f.to = k; }); },
    /** i: 0 trunk, 1 left, 2 right */
    setWay(i, k, c = PAL.sys) { wk[i] = k; wc[i].set(c); },
    setLit(k) { lit = k; S.rest(); },
    rest() { S.setSpan(SPAN); want = 0; power = 1; S.fireAll(lit ? 1 : 0.38); S.setWay(0, lit ? 2 : 0.5); S.setWay(1, lit ? 0.05 : 0.3); S.setWay(2, lit ? 2.2 : 0.5); pulse = lit; },
    update(dt, t) {
      const n = Math.max(1, Math.ceil(dt / 0.02)), h = dt / n; for (let i = 0; i < n; i++) { vel += (-(tilt - want) * 26 - vel * 3.1) * h; tilt += vel * h; } const th = tilt + Math.sin(t * 0.7) * 0.012; hub.rotation.z = th;
      for (const p of pans) { const s = p.userData.side; p.position.set(HUB[0] + s * span * Math.cos(th), HUB[1] + s * span * Math.sin(th) - DROP, HUB[2]); p.rotation.y = Math.sin(t * 0.4 + s) * 0.05; p.rotation.z = -vel * 0.06; }
      heart.rotation.y = t * 0.8; heart.material.color.copy(lum(PAL.sysLight, 0.5 + pulse * 1.4 + Math.sin(t * 2) * 0.12)); const pw = damp(S._pw ?? 1, power, 5, dt); S._pw = pw; lampMat.color.setScalar(0.04 + 0.96 * pw); L.intensity = 120 * pw; river.material.uniforms.uA.value.copy(rA).multiplyScalar(0.3 + 0.7 * pw); river.material.uniforms.uB.value.copy(rB).multiplyScalar(0.35 + 0.65 * pw); mist.forEach((m, i) => { m.material.opacity = (0.07 + 0.13 * pw) * (0.85 + 0.15 * Math.sin(t * 0.6 + i * 2)); });
      for (const f of fires) { f.k = damp(f.k, f.to, 6, dt); f.gem.rotation.y = t * 0.9 + f.i; const q = f.k * (1 + 0.1 * Math.sin(t * 7 + f.i * 3) + 0.06 * Math.sin(t * 13 + f.i)); f.gem.material.color.copy(lum(PAL.lock, 0.12 + 2.1 * q)); f.halo.material.opacity = 0.62 * q; }
      ways.forEach((m, i) => { const k = damp(m.userData.k ?? 0.4, wk[i], 6, dt); m.userData.k = k; m.material.color.copy(wc[i]).multiplyScalar(k * (1 + (k > 1 ? 0.12 * Math.sin(t * 2.4 - i) : 0))); });
    },
  };
  S.rest(); S.update(0.016, 0); return S;
}
