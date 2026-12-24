// The archipelago: it puts together the relief, the plants, the villages and the wonders, and draws the chain of light
// that links the islands. Shapes are in world_shape.js, ground in world_terrain.js, plants in world_flora.js,
// houses and boats in world_build.js, the composition of each island in world_places.js.
import { THREE, PAL, G, mat, glow } from './core/kit.js';
import { fbm, clamp, lerp, smooth, rng } from './core/noise.js';
import { SHAPES, PLAZA_Y, gridAt } from './world_shape.js';
import { gridOf, groundMesh, vaultGeo, paintOf, stackGeo, boulders, mergeRocks } from './world_terrain.js';
import { blow } from './world_mat.js';
import { furnish } from './world_places.js';
import { buildWonders, ISLET_POS } from './world_wonders.js';

export { PLAZA_Y };
const pol = (deg, r) => [Math.cos(deg * Math.PI / 180) * r, Math.sin(deg * Math.PI / 180) * r];
/** Every island has a flat plaza (radius `plaza`) whose centre is the origin of the level stage. */
export const ISLES = {
  forge: { p: pol(18, 172), r: 44, seed: 3, plaza: 15, face: 60, style: 'volcano' },
  phares: { p: pol(-32, 172), r: 42, seed: 11, plaza: 17, face: 120, style: 'reef' },
  ancre: { p: pol(-82, 170), r: 38, seed: 23, plaza: 15, face: 85, style: 'cliff' },
  fourches: { p: pol(-131, 172), r: 44, seed: 31, plaza: 15, face: 40, style: 'gorge' },
  jumeaux: { p: pol(178, 172), r: 44, seed: 47, plaza: 17, face: 0, style: 'meadow' },
  genesis: { p: pol(129, 172), r: 44, seed: 53, plaza: 17, face: -45, style: 'terrace' },
  pali: { p: pol(82, 172), r: 40, seed: 67, plaza: 15, face: -90, style: 'garden' },
  observatoire: { p: [0, 0], r: 78, seed: 5, plaza: 14, face: 50, style: 'peak' },
};
export const ORDER = ['forge', 'phares', 'ancre', 'fourches', 'jumeaux', 'genesis', 'pali', 'observatoire'];
const plazaY = k => SHAPES[k].py || PLAZA_Y;
for (const k in ISLES) { const I = ISLES[k], a = Math.PI / 2 - I.face * Math.PI / 180; I.ry = a; I.cs = Math.cos(a); I.sn = Math.sin(a); }
/** stage coordinates of an island -> the sea chart, and back */
export const toWorld = (k, x, z) => { const I = ISLES[k]; return [I.p[0] + x * I.cs + z * I.sn, I.p[1] - x * I.sn + z * I.cs]; };
export const toStage = (k, X, Z) => { const I = ISLES[k], x = X - I.p[0], z = Z - I.p[1]; return [x * I.cs - z * I.sn, x * I.sn + z * I.cs]; };

/** where every mesh, boat and test reads the ground. With y, a point above the roof of a cave stands on the roof; without it, on the floor of the cave. */
const inGrid = (g, x, z, y) => { const h = gridAt(g, x, z); if (y !== undefined && g.S.roof && h < 0 && y > g.S.roof[2] * 0.86) { const i = Math.round((x + g.ext) / g.cell), j = Math.round((z + g.ext) / g.cell), q = g.top[j * g.N + i]; if (q > -50) return q; } return h; };
/** tall rocks standing in the sea: x, z, radius, height */
export const STACKS = [];
export function heightAt(x, z, y) {
  let h = -10;
  for (const k in ISLES) { const I = ISLES[k], dx = x - I.p[0], dz = z - I.p[1]; if (dx * dx + dz * dz < I.r * I.r * 2) h = Math.max(h, inGrid(gridOf(k), dx * I.cs - dz * I.sn, dx * I.sn + dz * I.cs, y)); }
  for (const k in ISLET_POS) { const p = ISLET_POS[k], dx = x - p[0], dz = z - p[1]; if (dx * dx + dz * dz < 680) h = Math.max(h, inGrid(gridOf(k), dx, dz, y)); }
  for (const s of STACKS) { const dx = x - s.x, dz = z - s.z, d2 = dx * dx + dz * dz, R = s.r * 1.6; if (d2 < R * R) h = Math.max(h, lerp(s.h, -9, smooth(s.r * 0.8, R, Math.sqrt(d2)))); }
  return h;
}

// ---------- far scenery ----------
/** a range of mountains on the horizon: pale crest, haze at the foot */
function farRing(radius, h, seed, tone, sharp) {
  const N = 300, pos = [], idx = [], col = [], a0 = new THREE.Color(tone), a1 = new THREE.Color('#c79ec4'); for (let i = 0; i <= N; i++) { const a = i / N * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), m = Math.max(0, fbm(c * 2.6 + seed, s * 2.6 - seed, 5) + 0.12), y = Math.pow(m, sharp) * h + Math.max(0, fbm(c * 9 + seed, s * 9, 3)) * h * 0.16 * Math.min(1, m * 4); pos.push(c * radius, -4, s * radius, c * (radius + 6), y * 0.45, s * (radius + 6), c * (radius + 20), y - 3, s * (radius + 20)); for (const k of [0.75, 0.25, 0]) { const q = a0.clone().lerp(a1, k * 0.35); col.push(q.r, q.g, q.b); } if (i < N) for (const o of [0, 1]) { const k = i * 3 + o; idx.push(k, k + 3, k + 1, k + 1, k + 3, k + 4); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals(); const m = new THREE.Mesh(g, mat('#ffffff', { unlit: true, side: THREE.DoubleSide }).clone()); m.material = farRing.m ||= (() => { const q = mat('#ffffff', { unlit: true, side: THREE.DoubleSide, ei: 1.01 }); q.vertexColors = true; return q; })(); m.frustumCulled = false; return m;
}

/** lone rocks and groups of sea stacks between the islands, one mesh per sector of the sea */
function seaRocks(W, detail) {
  const R = rng(99), sect = [[], [], [], [], [], []], put = (x, z, r, h, stack) => { const a = Math.floor(((Math.atan2(z, x) / 6.2832) + 1) % 1 * 6), s = Math.floor(R() * 900) + 1; if (stack) { const g = stackGeo(r, h, s, { seg: 11, rows: 8, waist: 0.3 }); g.translate(x, 0, z); sect[a].push(g); STACKS.push({ x, z, r: r * 0.95, h }); } else { sect[a].push(boulders([[x, h * 0.2 - 0.3, z, r, s, h / r]])); if (r > 1.2) STACKS.push({ x, z, r: r * 0.8, h: h * 0.6 }); } };
  const free = (x, z, m) => { if (heightAt(x, z) > -7) return false; for (const k in ISLET_POS) if (Math.hypot(ISLET_POS[k][0] - x, ISLET_POS[k][1] - z) < 30 + m) return false; for (const k in ISLES) if (Math.hypot(ISLES[k].p[0] - x, ISLES[k].p[1] - z) < ISLES[k].r * 1.35 + m) return false; const q = toStage('phares', x, z); return !(q[1] < -40 && Math.abs(q[0]) < 95); };
  for (let i = 0; i < 26; i++) { const a = R() * 6.28, r = 88 + R() * 190, x = Math.cos(a) * r, z = Math.sin(a) * r; if (!free(x, z, 0)) continue; const n = 1 + Math.floor(R() * 4), big = R() < 0.42; if (big) put(x, z, 2.2 + R() * 2.4, 6 + R() * 10, true); for (let j = 0; j < n + 1; j++) { const b = R() * 6.28, d = 3.5 + R() * 6; put(x + Math.cos(b) * d, z + Math.sin(b) * d, 0.7 + R() * 1.7, 1 + R() * 2.4, big && j === 0 && R() < 0.6); } }
  for (const L of sect) if (L.length) { const m = new THREE.Mesh(mergeRocks(L), paintOf('mer', detail)); m.castShadow = m.receiveShadow = true; m.name = 'rocks'; W.group.add(m); }
}

export function buildWorld(scene, quality) {
  const veg = quality.veg ?? 1, level = veg > 0.8 ? 2 : veg > 0.45 ? 1 : 0, detail = level ? 1 : 0, W = { isles: {}, group: new THREE.Group(), level, ups: [], lods: [], lamps: [], pools: [], smokes: [], motes: [], boats: [], people: [] }; scene.add(W.group);
  for (const k of ORDER) {
    const I = ISLES[k], g = new THREE.Group(); g.position.set(I.p[0], 0, I.p[1]); g.name = k; const land = new THREE.Group(); land.rotation.y = I.ry; g.add(land);
    const ground = groundMesh(k, { step: [1.7, 1.3, 1][level], detail }); land.add(ground); const vg = vaultGeo(k); if (vg) { const m = new THREE.Mesh(vg, paintOf(k, detail)); m.castShadow = m.receiveShadow = true; land.add(m); }
    const stage = new THREE.Group(); stage.position.y = plazaY(k); stage.rotation.y = I.ry; g.add(stage);
    const local = (x, z) => { const h = gridAt(gridOf(k), x * I.cs - z * I.sn, x * I.sn + z * I.cs); return h; };
    W.group.add(g); W.isles[k] = { key: k, spec: I, group: g, land, stage, terrain: ground, pos: new THREE.Vector3(I.p[0], plazaY(k), I.p[1]), localHeight: local };
    /** height of the terrain in stage coordinates (0 = plaza) */
    W.isles[k].ground = (x, z) => gridAt(gridOf(k), x, z) - plazaY(k);
    furnish(k, W.isles[k], W, level);
  }
  buildWonders(W, level); seaRocks(W, detail);
  W.group.add(farRing(760, 95, 3.1, '#5a5f9e', 0.8), farRing(980, 170, 8.4, '#666bb0', 0.95));
  // height map for the sea shader: depth of the water, height of the shore
  const N = 768, ext = 260, data = new Uint16Array(N * N), F = THREE.DataUtils.toHalfFloat; data.fill(F(-10)); const px = v => clamp(Math.round((v / (2 * ext) + 0.5) * N), 0, N), fill = (cx, cz, r) => { for (let j = px(cz - r); j < px(cz + r); j++) for (let i = px(cx - r); i < px(cx + r); i++) { const x = (i / N - 0.5) * 2 * ext, z = (j / N - 0.5) * 2 * ext; if ((x - cx) ** 2 + (z - cz) ** 2 < r * r) data[j * N + i] = F(Math.min(6, heightAt(x, z))); } };
  for (const k in ISLES) fill(ISLES[k].p[0], ISLES[k].p[1], ISLES[k].r * 1.41); for (const k in ISLET_POS) fill(ISLET_POS[k][0], ISLET_POS[k][1], 26); for (const s of STACKS) fill(s.x, s.z, s.r * 1.8);
  const tex = new THREE.DataTexture(data, N, N, THREE.RedFormat, THREE.HalfFloatType); tex.minFilter = tex.magFilter = THREE.LinearFilter; tex.needsUpdate = true; W.depthTex = tex; W.extent = ext;
  /** every frame: wind, level of detail, everything that moves on land */
  W.update = (dt, t, app) => {
    const cam = app.camera.position, P = app.player?.pos; blow(dt, t, app.mode === 'fly' ? P : null, app.player?.speed || 0);
    for (const L of W.lods) { const d = Math.hypot(cam.x - L.x, cam.z - L.z) - L.r; L.set(d, L); } for (const f of W.ups) f(dt, t, app);
  };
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
