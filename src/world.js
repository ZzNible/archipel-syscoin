// The archipelago: terrain, vegetation, far scenery and the chain of light that links the islands.
import { THREE, PAL, G, Builder, xf, matFlat, matSway, mat, glow, block, rng } from './core/kit.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { fbm, noise2, clamp, lerp, smooth } from './core/noise.js';
import { patch, uniforms } from './core/env.js';

const pol = (deg, r) => [Math.cos(deg * Math.PI / 180) * r, Math.sin(deg * Math.PI / 180) * r];
export const PLAZA_Y = 4.6;
/** Every island has a flat plaza (radius `plaza`) whose centre is the origin of the level stage. */
export const ISLES = {
  forge: { p: pol(18, 172), r: 44, seed: 3, plaza: 15, face: 60, style: 'volcano', trees: { pine: 34 }, tint: ['#a08d70', '#7a7a60', '#6a5a70', '#d0ac86'] },
  phares: { p: pol(-32, 172), r: 42, seed: 11, plaza: 17, face: 120, style: 'reef', trees: { pine: 16, round: 10 }, tint: ['#8fae7a', '#5c8a72', '#7d7a99', '#ecd2a4'] },
  ancre: { p: pol(-82, 170), r: 38, seed: 23, plaza: 15, face: 85, style: 'cliff', trees: { cypress: 26, round: 8 }, tint: ['#96a86a', '#64885e', '#8a7690', '#e8c896'] },
  fourches: { p: pol(-131, 172), r: 44, seed: 31, plaza: 15, face: 40, style: 'gorge', trees: { pine: 30 }, tint: ['#93ab8c', '#5f8a80', '#7a7298', '#e0ccac'] },
  jumeaux: { p: pol(178, 172), r: 44, seed: 47, plaza: 17, face: 0, style: 'meadow', trees: { round: 34, cypress: 10 }, tint: ['#a5b565', '#6f9a5c', '#8c7c92', '#efd3a0'] },
  genesis: { p: pol(129, 172), r: 44, seed: 53, plaza: 17, face: -45, style: 'terrace', trees: { cypress: 14, round: 12 }, tint: ['#6fa88f', '#3f7d78', '#5f6795', '#d6d3c0'] },
  pali: { p: pol(82, 172), r: 40, seed: 67, plaza: 15, face: -90, style: 'garden', trees: { cherry: 30, round: 6 }, tint: ['#9db877', '#6f9b72', '#8f7f9c', '#f3dcb8'] },
  observatoire: { p: [0, 0], r: 78, seed: 5, plaza: 14, face: 50, style: 'peak', trees: { pine: 84, round: 22 }, tint: ['#9ab07c', '#5f8a70', '#837ba2', '#efd6ac'] },
};
export const ORDER = ['forge', 'phares', 'ancre', 'fourches', 'jumeaux', 'genesis', 'pali', 'observatoire'];
const plazaY = k => k === 'observatoire' ? 26 : PLAZA_Y;

function localHeight(k, I, x, z) {
  const r = Math.hypot(x, z), a = Math.atan2(z, x), s = I.seed, ca = Math.cos(a), sa = Math.sin(a);
  const Rc = I.r * (0.8 + 0.34 * fbm(ca * 1.25 + s, sa * 1.25 + s * 2, 3) + 0.05 * noise2(ca * 5 + s, sa * 5));
  const t = r / Rc, py = plazaY(k);
  const out = smooth(I.plaza + 0.5, I.plaza + 13, r); // 0 on the plaza
  const n = fbm(x * 0.052 + s, z * 0.052 - s, 4), rg = 1 - Math.abs(fbm(x * 0.045 - s, z * 0.045 + s, 3)) * 2.2;
  let h = k === 'observatoire' ? 5 : PLAZA_Y * 0.82;
  h += out * n * 6;
  const back = -(Math.cos(I.face * Math.PI / 180) * x + Math.sin(I.face * Math.PI / 180) * z); // >0 behind the plaza
  if (I.style === 'volcano') { const d = Math.hypot(x + Math.cos(I.face * Math.PI / 180) * 25, z + Math.sin(I.face * Math.PI / 180) * 25); const c = Math.max(0, 1 - d / 25); h += Math.pow(c, 1.35) * 36 - smooth(6.4, 3.2, d) * 9 + out * smooth(0, 1, c) * rg * 2.2; }
  if (I.style === 'cliff') h += out * smooth(4, 24, back) * (9 + rg * 5);
  if (I.style === 'gorge') { const side = Math.abs(-Math.sin(I.face * Math.PI / 180) * x + Math.cos(I.face * Math.PI / 180) * z); h += out * smooth(9, 24, side) * (11 + rg * 9) * smooth(1.05, 0.55, t); }
  if (I.style === 'reef') h += out * (rg * 1.8 - 1.2);
  if (I.style === 'meadow') h += out * (n * 3 + smooth(6, 28, back) * 4);
  if (I.style === 'terrace') { const e = out * smooth(2, 26, back) * 11; h += Math.floor(e / 2.6) * 2.6 + smooth(0.75, 1, (e / 2.6) % 1) * 2.6; }
  if (I.style === 'garden') h += out * (n * 2 + smooth(8, 26, back) * 7);
  if (I.style === 'peak') { const c = Math.max(0, 1 - r / 60); h += Math.pow(c, 1.5) * 31 + rg * 6.5 * smooth(0.02, 0.4, c) * smooth(16, 26, r) + Math.max(0, n) * 5 * smooth(18, 34, r); }
  // coast
  h = lerp(h, 0.55, smooth(I.style === 'peak' ? 0.7 : 0.62, 0.98, t));
  if (t > 0.96) h = lerp(h, -9.5, smooth(0.96, 1.42, t));
  return lerp(py - 0.05, h, smooth(I.plaza - 0.5, I.plaza + (I.style === 'peak' ? 11 : 7), r));
}
export function heightAt(x, z) {
  let h = -10;
  for (const k in ISLES) { const I = ISLES[k], dx = x - I.p[0], dz = z - I.p[1]; if (dx * dx + dz * dz < I.r * I.r * 3.2) h = Math.max(h, localHeight(k, I, dx, dz)); }
  return h;
}

function terrain(k, I) {
  const NR = k === 'observatoire' ? 74 : 54, NA = k === 'observatoire' ? 128 : 96, pos = [], idx = [], R = I.r * 1.42;
  for (let j = 0; j <= NR; j++) for (let i = 0; i < NA; i++) {
    const rr = R * Math.pow(j / NR, 0.92), a = (i + (j % 2) * 0.5) / NA * Math.PI * 2, x = Math.cos(a) * rr, z = Math.sin(a) * rr; pos.push(x, localHeight(k, I, x, z), z);
  }
  for (let j = 0; j < NR; j++) for (let i = 0; i < NA; i++) { const a = j * NA + i, b = j * NA + (i + 1) % NA, c = a + NA, d = b + NA; if (j % 2) idx.push(a, b, d, a, d, c); else idx.push(a, b, c, b, d, c); }
  let g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g = g.toNonIndexed(); g.computeVertexNormals();
  const p = g.attributes.position, n = g.attributes.normal, col = new Float32Array(p.count * 3), c = new THREE.Color(), t = I.tint.map(h => new THREE.Color(h)), snow = new THREE.Color('#dfe6ff'), lava = new THREE.Color('#3a2a3c'), R1 = rng(I.seed);
  for (let i = 0; i < p.count; i += 3) {
    const y = (p.getY(i) + p.getY(i + 1) + p.getY(i + 2)) / 3, ny = n.getY(i), x = p.getX(i), z = p.getZ(i), v = noise2(x * 0.11 + I.seed, z * 0.11);
    c.copy(t[0]).lerp(t[1], clamp(0.5 + v * 0.9));
    c.lerp(t[2], smooth(0.86, 0.66, ny));
    c.lerp(t[3], smooth(1.9 + v, 0.7, y));
    if (I.style === 'peak') c.lerp(snow, smooth(23, 27, y + v * 5) * smooth(0.6, 0.85, ny) * 0.55);
    if (I.style === 'volcano') c.lerp(lava, smooth(12, 26, y + v * 5));
    if (y < 0) c.lerp(new THREE.Color('#2b5f84'), clamp(-y / 5));
    c.multiplyScalar(0.92 + R1() * 0.14);
    for (let q = 0; q < 3; q++) { col[(i + q) * 3] = c.r; col[(i + q) * 3 + 1] = c.g; col[(i + q) * 3 + 2] = c.b; }
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.deleteAttribute('uv');
  const m = new THREE.Mesh(g, matFlat()); m.receiveShadow = true; m.castShadow = true; return m;
}

// ---------- vegetation ----------
const TREE = {
  pine: () => { const b = new Builder(); b.add(G.cyl(0.13, 0.2, 1.1, 6), '#6b4a45', xf()); [[1.25, 1.7, 0.8], [1.0, 1.5, 1.75], [0.68, 1.35, 2.65]].forEach(([r, h, y], i) => b.add(G.cone(r, h, 8), (x, yy) => new THREE.Color('#3b7d6c').lerp(new THREE.Color('#93c795'), clamp((yy - 0.8) / 3.2)), xf(0, y, 0, 0, i))); return b; },
  round: () => { const b = new Builder(); b.add(G.cyl(0.13, 0.2, 1.4, 6), '#7a5148', xf()); const c = (x, y) => new THREE.Color('#4a8a58').lerp(new THREE.Color('#b9cf6c'), clamp((y - 1.1) / 2)); b.add(G.rock(1.15, 4), c, xf(0, 2.05, 0)); b.add(G.rock(0.8, 9), c, xf(0.68, 1.7, 0.25)); b.add(G.rock(0.72, 14), c, xf(-0.6, 1.85, -0.2)); return b; },
  cypress: () => { const b = new Builder(); b.add(G.cyl(0.1, 0.15, 0.6, 5), '#6b4a45', xf()); b.add(new THREE.SphereGeometry(0.55, 7, 7).scale(1, 3.1, 1), (x, y) => new THREE.Color('#2c5f5a').lerp(new THREE.Color('#79ab78'), clamp(y / 4)), xf(0, 2.05, 0)); return b; },
  cherry: () => { const b = new Builder(); b.add(G.cyl(0.11, 0.24, 1.5, 6), '#5b3c48', xf(0, 0, 0, 0, 0, 0.1)); b.add(G.cyl(0.07, 0.11, 0.9, 5), '#5b3c48', xf(-0.1, 1.3, 0, 0, 0, -0.7)); const c = (x, y) => new THREE.Color('#f0709a').lerp(new THREE.Color('#ffe6ec'), clamp((y - 1.3) / 1.7)); b.add(G.rock(1.05, 21), c, xf(-0.1, 2.3, 0)); b.add(G.rock(0.85, 25), c, xf(0.8, 2.0, 0.25)); b.add(G.rock(0.78, 29), c, xf(-0.85, 2.1, -0.3)); b.add(G.rock(0.6, 31), c, xf(0.15, 2.85, 0.35)); return b; },
  tuft: () => { const b = new Builder(); for (let i = 0; i < 5; i++) { const g = new THREE.ConeGeometry(0.05, 0.55 + (i % 3) * 0.16, 3).translate(0, 0.28, 0); b.add(g, (x, y) => new THREE.Color('#5d9465').lerp(new THREE.Color('#d8dd86'), clamp(y / 0.7)), xf((i - 2) * 0.09, 0, Math.sin(i * 2) * 0.09, Math.sin(i) * 0.3, i, (i - 2) * 0.16)); } return b; },
  rock: () => { const b = new Builder(); b.add(G.rock(0.7, 6), '#a39ab0', xf(0, 0.15, 0)); b.add(G.rock(0.4, 8), '#bcb2c4', xf(0.6, 0.05, 0.25)); return b; },
};
const treeGeo = {}; const tg = k => treeGeo[k] ||= mergeGeometries(TREE[k]().g);

function scatter(k, I, grp, q) {
  const R = rng(I.seed * 77), list = {}; const add = (type, x, y, z, s) => (list[type] ||= []).push([x, y, z, s, R() * 6.28]);
  const slope = (x, z) => Math.hypot(localHeight(k, I, x + 0.8, z) - localHeight(k, I, x - 0.8, z), localHeight(k, I, x, z + 0.8) - localHeight(k, I, x, z - 0.8)) / 1.6;
  const place = (type, n, s0, s1, ymin, maxSlope, ymax = 40) => { let tries = n * 14, c = 0; while (c < n && tries--) { const a = R() * 6.283, r = Math.sqrt(R()) * I.r * 1.05, x = Math.cos(a) * r, z = Math.sin(a) * r; if (r < I.plaza + 2.2) continue; const f = I.face * Math.PI / 180, ang = Math.abs(Math.atan2(Math.sin(a - f), Math.cos(a - f))); if (ang < 0.42 && type !== 'tuft') continue; const y = localHeight(k, I, x, z); if (y < ymin || y > ymax || slope(x, z) > maxSlope) continue; add(type, x, y - 0.1, z, lerp(s0, s1, R())); c++; } };
  for (const t in I.trees) place(t, I.trees[t], 0.95, 1.9, 1.7, 0.85, I.style === 'peak' ? 23 : 17);
  place('tuft', Math.round((I.style === 'volcano' ? 60 : 170) * q), 0.8, 1.7, 1.5, 0.75, 20); place('rock', 16, 0.6, 1.7, 0.3, 1.3, 30);
  const m4 = new THREE.Matrix4(), qq = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), c = new THREE.Color();
  for (const t in list) { const L = list[t], im = new THREE.InstancedMesh(tg(t), t === 'rock' ? matFlat() : matSway(), L.length); L.forEach((e, i) => { m4.compose(new THREE.Vector3(e[0], e[1], e[2]), qq.setFromAxisAngle(up, e[4]), new THREE.Vector3(e[3], e[3] * (0.9 + R() * 0.25), e[3])); im.setMatrixAt(i, m4); c.setScalar(0.86 + R() * 0.28); if (t !== 'rock') c.r *= 0.93 + R() * 0.22; im.setColorAt(i, c); }); im.castShadow = t !== 'tuft'; im.receiveShadow = true; im.computeBoundingSphere(); im.userData.veg = t; grp.add(im); }
}

// ---------- far scenery ----------
function farRing(radius, h, seed, tone) {
  const N = 260, pos = [], idx = [], R = seed;
  for (let i = 0; i <= N; i++) { const a = i / N * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), m = Math.max(0, fbm(c * 2.6 + R, s * 2.6 - R, 5) + 0.12); const y = Math.pow(m, 0.8) * h; pos.push(c * radius, -4, s * radius, c * (radius + 20), y - 3, s * (radius + 20)); if (i < N) { const k = i * 2; idx.push(k, k + 2, k + 1, k + 1, k + 2, k + 3); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  const m = new THREE.Mesh(g, mat(tone, { unlit: true, side: THREE.DoubleSide })); m.frustumCulled = false; return m;
}

export function buildWorld(scene, quality) {
  const W = { isles: {}, group: new THREE.Group() }; scene.add(W.group);
  for (const k of ORDER) {
    const I = ISLES[k], g = new THREE.Group(); g.position.set(I.p[0], 0, I.p[1]); g.name = k;
    g.add(terrain(k, I)); scatter(k, I, g, quality.veg);
    const stage = new THREE.Group(); stage.position.y = plazaY(k); stage.rotation.y = Math.PI / 2 - I.face * Math.PI / 180; g.add(stage);
    W.group.add(g); W.isles[k] = { key: k, spec: I, group: g, stage, pos: new THREE.Vector3(I.p[0], plazaY(k), I.p[1]), localHeight: (x, z) => localHeight(k, I, x, z) };
    /** height of the terrain in stage coordinates (0 = plaza) */
    const ry = stage.rotation.y, cs = Math.cos(ry), sn = Math.sin(ry);
    W.isles[k].ground = (x, z) => localHeight(k, I, x * cs + z * sn, -x * sn + z * cs) - plazaY(k);
  }
  W.group.add(farRing(760, 95, 3.1, '#5a5f9e'), farRing(980, 170, 8.4, '#666bb0'));
  // small rocks in the sea
  const b = new Builder(), R = rng(99); for (let i = 0; i < 46; i++) { const a = R() * 6.28, r = 70 + R() * 210, x = Math.cos(a) * r, z = Math.sin(a) * r; if (heightAt(x, z) > -7) continue; const s = 1 + R() * 3.4; b.add(G.rock(s, i + 1), new THREE.Color('#7d7494').lerp(new THREE.Color('#b8aabf'), R()), xf(x, R() * 0.5 - 0.3, z, 0, R() * 6, 0, 1, 0.8 + R() * 1.3, 1)); }
  W.group.add(b.build());
  // height map for the sea shader
  const N = 768, ext = 260, data = new Uint16Array(N * N); data.fill(THREE.DataUtils.toHalfFloat(-10));
  for (const k in ISLES) { const I = ISLES[k], rr = I.r * 1.45, px = v => Math.round((v / (2 * ext) + 0.5) * N); for (let j = Math.max(0, px(I.p[1] - rr)); j < Math.min(N, px(I.p[1] + rr)); j++) for (let i = Math.max(0, px(I.p[0] - rr)); i < Math.min(N, px(I.p[0] + rr)); i++) { const x = (i / N - 0.5) * 2 * ext - I.p[0], z = (j / N - 0.5) * 2 * ext - I.p[1]; if (x * x + z * z < rr * rr) data[j * N + i] = THREE.DataUtils.toHalfFloat(Math.min(6, localHeight(k, I, x, z))); } }
  const tex = new THREE.DataTexture(data, N, N, THREE.RedFormat, THREE.HalfFloatType); tex.minFilter = tex.magFilter = THREE.LinearFilter; tex.needsUpdate = true;
  W.depthTex = tex; W.extent = ext;
  return W;
}

/** Glowing causeway of blocks drawn between two completed islands. */
export class LightChain {
  constructor(scene) { this.g = new THREE.Group(); scene.add(this.g); this.links = []; }
  link(a, b, instant = false) {
    const A = a.clone(), B = b.clone(), d = A.distanceTo(B), n = Math.max(6, Math.round(d / 7)), pts = [], dir = B.clone().sub(A).normalize();
    A.addScaledVector(dir, 20); B.addScaledVector(dir, -20);
    for (let i = 0; i <= n; i++) { const t = i / n, p = A.clone().lerp(B, t); p.y = lerp(A.y, B.y, t) + 5 + Math.sin(t * Math.PI) * d * 0.12; pts.push(p); }
    const L = { t: instant ? 1 : 0, items: [] };
    const geo = new THREE.OctahedronGeometry(0.75, 0), m = new THREE.InstancedMesh(geo, mat(PAL.sys, { emissive: PAL.sys, ei: 1.4 }), pts.length); m.frustumCulled = false; L.mesh = m; L.pts = pts;
    const curve = new THREE.CatmullRomCurve3(pts), tube = new THREE.Mesh(new THREE.TubeGeometry(curve, n * 3, 0.07, 5), new THREE.MeshBasicMaterial({ color: new THREE.Color(PAL.sysLight).multiplyScalar(1.6), transparent: true, opacity: 0.85 })); L.tube = tube; tube.geometry.setDrawRange(0, 0);
    const spark = glow(PAL.sysLight, 7, 0.9); L.spark = spark; L.curve = curve;
    this.g.add(m, tube, spark); this.links.push(L); this.update(0, 0); return L;
  }
  clear() { for (const L of this.links) for (const o of [L.mesh, L.tube, L.spark]) { o.removeFromParent(); o.geometry?.dispose?.(); } this.links = []; }
  update(dt, time) {
    const m4 = new THREE.Matrix4(), e = new THREE.Euler(), q = new THREE.Quaternion();
    for (const L of this.links) {
      L.t = Math.min(1, L.t + dt * 0.35); const c = L.tube.geometry.index.count; L.tube.geometry.setDrawRange(0, Math.floor(c * L.t / 6) * 6);
      L.pts.forEach((p, i) => { const k = clamp(L.t * L.pts.length - i), s = k * (1 + 0.12 * Math.sin(time * 2 + i)); m4.compose(new THREE.Vector3(p.x, p.y + Math.sin(time * 0.9 + i * 0.7) * 0.25, p.z), q.setFromEuler(e.set(0, time * 0.5 + i, 0)), new THREE.Vector3(s, s * 1.35, s)); L.mesh.setMatrixAt(i, m4); }); L.mesh.instanceMatrix.needsUpdate = true;
      const u = L.t < 1 ? L.t : (time * 0.11 + L.pts[0].x * 0.01) % 1; L.spark.position.copy(L.curve.getPoint(Math.abs(u) % 1)); L.spark.material.opacity = 0.9 * Math.sin(Math.PI * clamp(Math.abs(u) % 1));
    }
  }
}
