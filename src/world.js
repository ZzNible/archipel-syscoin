// The archipelago: it puts together the relief, the plants, the villages and the wonders, and draws the chain of light
// that links the islands. Shapes are in world_shape.js, ground in world_terrain.js, plants in world_flora.js,
// houses and boats in world_build.js, the composition of each island in world_places.js.
import { THREE, PAL, G, mat, glow } from './core/kit.js';
import { fbm, clamp, lerp, smooth, rng, segDist } from './core/noise.js';
import { SHAPES, PLAZA_Y, gridAt, ISLES, ISLET_POS, toWorld, toStage } from './world_shape.js';
import { FINE, gridOf, groundMesh, vaultGeo, paintOf, stackGeo, boulders, mergeRocks } from './world_terrain.js';
import { blow } from './world_mat.js';
import { furnish } from './world_places.js';
import { buildWonders, SPOTS, COURSE_GATES, PLACES } from './world_wonders.js';
import { awaken } from './world_life.js';

export { PLAZA_Y, ISLES, toWorld, toStage, SPOTS };
/** the story, island after island: how a block is made, why everybody agrees, what is built on top, and the finale */
export const ORDER = ['forge', 'fourches', 'phares', 'jumeaux', 'genesis', 'ancre', 'pali', 'observatoire'];
const plazaY = k => SHAPES[k].py || PLAZA_Y;
/** where every mesh, boat and test reads the ground. With y, a point above the roof of a cave stands on the roof; without it, on the floor of the cave. */
const inGrid = (g, x, z, y) => { const h = gridAt(g, x, z); if (y !== undefined && g.S.roof && h < 0 && y > g.S.roof[2] * 0.86) { const i = Math.round((x + g.ext) / g.cell), j = Math.round((z + g.ext) / g.cell), q = g.top[j * g.N + i]; if (q > -50) return q; } return h; };
/** tall rocks standing in the sea: x, z, radius, height */
export const STACKS = [];
/** height of the ground at x, z. Where a mountain has a tunnel there are two grounds: y (default: the height of the boat, for
 *  points around it) chooses between the bottom of the tunnel and the top of the mountain */
const boat = { on: false, x: 0, y: 0, z: 0 };
export function heightAt(x, z, y) {
  let h = -10; if (y === undefined && boat.on && (x - boat.x) ** 2 + (z - boat.z) ** 2 < 1300) y = boat.y;
  for (const k in ISLES) { const I = ISLES[k], dx = x - I.p[0], dz = z - I.p[1]; if (dx * dx + dz * dz < I.r * I.r * 2) h = Math.max(h, inGrid(gridOf(k), dx * I.cs - dz * I.sn, dx * I.sn + dz * I.cs, y)); }
  for (const k in ISLET_POS) { const p = ISLET_POS[k], dx = x - p[0], dz = z - p[1]; if (dx * dx + dz * dz < 680) h = Math.max(h, inGrid(gridOf(k), dx, dz, y)); }
  for (const s of STACKS) { const dx = x - s.x, dz = z - s.z, d2 = dx * dx + dz * dz, R = s.out ? s.r + 5 : s.r * 1.6; if (d2 > R * R) continue; if (s.out) { const a = ((Math.atan2(dz, dx) / 6.2832) + 1) % 1 * 16, i = Math.floor(a), e = Math.sqrt(d2) - lerp(s.out[i % 16], s.out[(i + 1) % 16], a - i); h = Math.max(h, e < 0 ? Math.min(s.h, -e * 1.4 - 0.12) : lerp(-0.12, -9, smooth(-1.2, 5, e))); } else h = Math.max(h, lerp(s.h, -9, smooth(s.r * 0.8, R, Math.sqrt(d2)))); }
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
  const clear = (x, z, m) => { for (const k in PLACES) if (Math.hypot(PLACES[k][0] - x, PLACES[k][1] - z) < 34 + m) return false; for (const k in COURSE_GATES) { const L = COURSE_GATES[k]; for (let i = 1; i < L.length; i++) if (segDist(x, z, L[i - 1].x, L[i - 1].z, L[i].x, L[i].z)[0] < 10 + m) return false; } return true; }, free = (x, z, m) => { if (heightAt(x, z) > -7 || !clear(x, z, m)) return false; for (const k in ISLET_POS) if (Math.hypot(ISLET_POS[k][0] - x, ISLET_POS[k][1] - z) < 30 + m) return false; for (const k in ISLES) if (Math.hypot(ISLES[k].p[0] - x, ISLES[k].p[1] - z) < ISLES[k].r * 1.35 + m) return false; const q = toStage('phares', x, z); return !(q[1] < -40 && Math.abs(q[0]) < 95); };
  for (let i = 0; i < 90 && sect.reduce((a, l) => a + l.length, 0) < 70; i++) { const a = R() * 6.28, r = 88 + R() * 190, x = Math.cos(a) * r, z = Math.sin(a) * r; if (!free(x, z, 0)) continue; const n = 1 + Math.floor(R() * 4), big = R() < 0.42; if (big) put(x, z, 2.2 + R() * 2.4, 6 + R() * 10, true); for (let j = 0; j < n + 1; j++) { const b = R() * 6.28, d = 3.5 + R() * 6; if (clear(x + Math.cos(b) * d, z + Math.sin(b) * d, 0)) put(x + Math.cos(b) * d, z + Math.sin(b) * d, 0.7 + R() * 1.7, 1 + R() * 2.4, big && j === 0 && R() < 0.6); } }
  for (const L of sect) if (L.length) { const m = new THREE.Mesh(mergeRocks(L), paintOf('mer', detail)); m.castShadow = m.receiveShadow = true; m.name = 'rocks'; W.group.add(m); }
}

export function buildWorld(scene, quality) {
  const veg = quality.veg ?? 1, level = veg > 0.8 ? 2 : veg > 0.45 ? 1 : 0, detail = level ? 1 : 0, W = { isles: {}, group: new THREE.Group(), level, now: level, ups: [], lods: [], lamps: [], pools: [], smokes: [], motes: [], boats: [], people: [], fish: [], solids: [], hard: [] }; FINE.level = level; scene.add(W.group);
  for (const k of ORDER) {
    const I = ISLES[k], g = new THREE.Group(); g.position.set(I.p[0], 0, I.p[1]); g.name = k; const land = new THREE.Group(); land.rotation.y = I.ry; g.add(land);
    const ground = groundMesh(k, { step: [1.7, 1.3, 1][level], detail }); land.add(ground); const vg = vaultGeo(k); if (vg) { const m = new THREE.Mesh(vg, paintOf(k, detail)); m.castShadow = m.receiveShadow = true; m.name = 'vault'; land.add(m); W.hard.push(m); }
    const [gn, gf] = ground.userData.lod; W.lods.push({ x: I.p[0], z: I.p[1], r: I.r, set: d => { const g = d < [20, 40, 110][W.now] ? gn : gf; if (ground.geometry !== g) ground.geometry = g; } });
    const stage = new THREE.Group(); stage.position.y = plazaY(k); stage.rotation.y = I.ry; g.add(stage);
    const local = (x, z) => { const h = gridAt(gridOf(k), x * I.cs - z * I.sn, x * I.sn + z * I.cs); return h; };
    W.group.add(g); W.isles[k] = { key: k, spec: I, group: g, land, stage, terrain: ground, pos: new THREE.Vector3(I.p[0], plazaY(k), I.p[1]), localHeight: local };
    /** height of the terrain in stage coordinates (0 = plaza) */
    W.isles[k].ground = (x, z) => gridAt(gridOf(k), x, z) - plazaY(k);
    furnish(k, W.isles[k], W, level);
  }
  seaRocks(W, detail); buildWonders(W, level);
  W.group.updateMatrixWorld(true); W.group.traverse(o => { if (o.isMesh && ['arch', 'vault', 'rocks'].includes(o.name)) W.solids.push(o); });
  // where the feet of the arches stand in the water, the sea draws its foam and the boat finds a floor
  const v1 = new THREE.Vector3(), v2 = new THREE.Vector3(); for (const m of W.solids) if (m.name === 'arch') {
    const p = m.geometry.attributes.position, L = []; for (let i = 0; i < p.count; i += 3) for (let e = 0; e < 3; e++) { v1.fromBufferAttribute(p, i + e).applyMatrix4(m.matrixWorld); v2.fromBufferAttribute(p, i + (e + 1) % 3).applyMatrix4(m.matrixWorld); if (v1.y > 0 === v2.y > 0) continue; v1.lerp(v2, v1.y / (v1.y - v2.y)); L.push([v1.x, v1.z]); }
    while (L.length) { const g = [L.pop()]; for (let i = 0; i < g.length; i++) for (let k = L.length - 1; k >= 0; k--) if (Math.hypot(L[k][0] - g[i][0], L[k][1] - g[i][1]) < 2.4) g.push(...L.splice(k, 1)); if (g.length < 8) continue; const x = g.reduce((a, q) => a + q[0], 0) / g.length, z = g.reduce((a, q) => a + q[1], 0) / g.length, out = new Array(16).fill(0); if (heightAt(x, z) > 0) continue; for (const q of g) { const a = ((Math.atan2(q[1] - z, q[0] - x) / 6.2832) + 1) % 1 * 16, d = Math.hypot(q[0] - x, q[1] - z); for (const k of [Math.floor(a), Math.ceil(a) % 16]) out[k] = Math.max(out[k], d); } const r = out.reduce((a, d) => a + d, 0) / 16; for (let k = 0; k < 16; k++) if (!out[k]) out[k] = r; STACKS.push({ x, z, r: Math.max(...out), h: 2.5, out }); }
  }
  // who lives in the water and on the beaches
  const fish = [], crabs = [], RR = rng(7); for (const k of ORDER) { const I = ISLES[k]; let n = 0; for (let i = 0; i < 90 && n < (I.r > 60 ? 5 : 3); i++) { const a = RR() * 6.28, r = I.r * (0.95 + RR() * 0.4), x = I.p[0] + Math.cos(a) * r, z = I.p[1] + Math.sin(a) * r; if (heightAt(x, z) > -2.2 || heightAt(x, z) < -8 || [0, 1, 2, 3].some(q => heightAt(x + Math.cos(q * 1.57) * 5, z + Math.sin(q * 1.57) * 5) > -0.7)) continue; fish.push([x, z, 5, [6, 10, 14][level], 0.16, 0.75 + RR() * 0.5, '#16395c']); n++; } n = 0; for (let i = 0; i < 160 && n < 4; i++) { const a = RR() * 6.28, r = I.r * (0.8 + RR() * 0.35), x = I.p[0] + Math.cos(a) * r, z = I.p[1] + Math.sin(a) * r, h = heightAt(x, z); if (h < 0.35 || h > 1.1) continue; const g = Math.atan2(heightAt(x, z + 1) - heightAt(x, z - 1), heightAt(x + 1, z) - heightAt(x - 1, z)); crabs.push({ x, z, a: g + 1.57, h: heightAt }); n++; } }
  for (const k in ISLET_POS) fish.push([ISLET_POS[k][0], ISLET_POS[k][1], 21, 10, 0.16, 0.8, '#16395c']); awaken(W, level, { fish: fish.concat(W.fish), crabs, deep: (x, z) => heightAt(x, z) < -6 });
  W.group.add(farRing(760, 95, 3.1, '#5a5f9e', 0.8), farRing(980, 170, 8.4, '#666bb0', 0.95));
  // height map for the sea shader: depth of the water, height of the shore
  const N = 832, ext = 282, data = new Uint16Array(N * N), F = THREE.DataUtils.toHalfFloat, D = new Float32Array(N * N).fill(-10), px = v => clamp(Math.round((v / (2 * ext) + 0.5) * N), 0, N), at = i => (i / N - 0.5) * 2 * ext;
  // round each land the bed goes on beyond its grid and sinks slowly, at a pace that changes along the coast: the shallows end like water, not like a plate
  const shelf = (cx, cz, r, soft) => { const R = r + soft, A = 512, rim = Float32Array.from({ length: A }, (_, k) => { const a = k / A * Math.PI * 2; return Math.min(-0.9, heightAt(cx + Math.cos(a) * r, cz + Math.sin(a) * r)); });
    for (let j = px(cz - R); j < px(cz + R); j++) for (let i = px(cx - R); i < px(cx + R); i++) { const x = at(i), z = at(j), d = Math.hypot(x - cx, z - cz), o = j * N + i; if (d >= R || d >= r && D[o] > -1) continue;
      const h = d < r ? Math.min(6, heightAt(x, z)) : rim[Math.round((Math.atan2(z - cz, x - cx) / Math.PI / 2 + 1) * A) % A]; if (h > -0.6 || d < r - soft * 0.85) { D[o] = Math.max(D[o], h); continue; }
      const m = clamp(0.5 + 0.9 * fbm(x * 0.021 + 7, z * 0.021 - 3, 3)), from = r - soft * 0.85 * (1 - m), to = r + soft * (0.25 + 0.75 * m); D[o] = Math.max(D[o], lerp(h, -10, smooth(from, to, d) * Math.max(smooth(-0.6, -2.2, h), smooth(r - 3, r, d)))); } };
  for (const k in ISLES) shelf(ISLES[k].p[0], ISLES[k].p[1], ISLES[k].r * 1.4, 34); for (const k in ISLET_POS) shelf(ISLET_POS[k][0], ISLET_POS[k][1], gridOf(k).ext * 0.985, 20); for (const s of STACKS) shelf(s.x, s.z, s.r * 1.55, 5); D.forEach((h, i) => { const u = i % N, v = i / N | 0; data[i] = F(lerp(-10, h, smooth(0, 16, Math.min(u, v, N - 1 - u, N - 1 - v)))); }); // open sea all around: the last row goes on for ever
  const tex = new THREE.DataTexture(data, N, N, THREE.RedFormat, THREE.HalfFloatType); tex.minFilter = tex.magFilter = THREE.LinearFilter; tex.needsUpdate = true; W.depthTex = tex; W.extent = ext;
  /** every frame: wind, level of detail, everything that moves on land */
  // houses and small trees too far away to be told apart in the waves are left out of the reflection
  const far = []; let out = []; const v0 = new THREE.Vector3(), faint = (app, cam) => {
    if (!far.length) W.group.traverse(o => { if (o.isMesh && o.userData.veg !== 'tuft' && (o.name === 'site' || o.isInstancedMesh && o.frustumCulled)) { if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere(); const b = o.boundingSphere || o.geometry.boundingSphere, p = v0.copy(b.center).applyMatrix4(o.matrixWorld); far.push([o, p.x, p.z, b.radius, o.name === 'site' ? [40, 60, 90] : [70, 110, 170]]); } });
    const L = app.noMirror; for (const o of out) { const i = L.indexOf(o); if (i >= 0) L.splice(i, 1); } out = far.filter(f => Math.hypot(cam.x - f[1], cam.z - f[2]) - f[3] > f[4][W.now]).map(f => f[0]); L.push(...out);
  };
  /** the arches and cave roofs of the islands, for whoever tests collisions: anything with traverse() */
  W.wondersGroup = { isObject3D: true, traverse: f => W.hard.forEach(f) }; W.heightAt = heightAt; W.stacks = STACKS; W.chart = { islets: ISLET_POS, places: PLACES }; // for tools/gates.mjs
  W.update = (dt, t, app) => {
    const cam = app.camera.position, P = app.player?.pos; blow(dt, t, app.mode === 'fly' ? P : null, app.player?.speed || 0);
    boat.on = app.mode === 'fly' && !!P; if (boat.on) { boat.x = P.x; boat.y = P.y; boat.z = P.z; } W.now = Math.min(level, { high: 2, medium: 1, low: 0 }[app.quality] ?? level); for (const L of W.lods) { const d = Math.hypot(cam.x - L.x, cam.z - L.z) - L.r; L.set(d, L); } for (const f of W.ups) f(dt, t, app); if (app.noMirror && !(W.tick = ((W.tick || 0) + 1) % 12)) faint(app, cam);
  };
  return W;
}

/**
 * Glowing causeway of blocks drawn between two completed islands. It belongs to the journey: it steps aside during a chapter or a
 * challenge, where a second chain would read as part of the puzzle, and stays for the last chapter, whose ride follows it.
 */
const cm = new THREE.Matrix4(), ce = new THREE.Euler(), cq = new THREE.Quaternion(), cp = new THREE.Vector3(), cs = new THREE.Vector3();
export class LightChain {
  constructor(scene) { this.g = new THREE.Group(); scene.add(this.g); this.links = []; this.k = 1; /** null: decided by the game mode */ this.hush = null; }
  /** rest(true) hides the chain, rest(false) shows it, rest() gives the choice back to the game mode */
  rest(v = null) { this.hush = v; }
  link(a, b, instant = false) {
    const A = a.clone(), B = b.clone(), d = A.distanceTo(B), n = Math.max(6, Math.round(d / 7)), pts = [], dir = B.clone().sub(A).normalize();
    A.addScaledVector(dir, 20); B.addScaledVector(dir, -20);
    for (let i = 0; i <= n; i++) { const t = i / n, p = A.clone().lerp(B, t); p.y = lerp(A.y, B.y, t) + 5 + Math.sin(t * Math.PI) * d * 0.12; pts.push(p); }
    const L = { t: instant ? 1 : 0, items: [] };
    const geo = new THREE.OctahedronGeometry(0.75, 0), m = new THREE.InstancedMesh(geo, mat(PAL.sys, { emissive: PAL.sys, ei: 1.4 }), pts.length); m.frustumCulled = false; L.mesh = m; L.pts = pts;
    const curve = new THREE.CatmullRomCurve3(pts), tube = new THREE.Mesh(new THREE.TubeGeometry(curve, n * 3, 0.07, 5), new THREE.MeshBasicMaterial({ color: new THREE.Color(PAL.sysLight).multiplyScalar(1.6), transparent: true, opacity: 0.85 })); L.tube = tube; tube.geometry.setDrawRange(0, 0);
    const spark = glow(PAL.sysLight, 7, 0.9); L.spark = spark; L.curve = curve;
    this.g.add(m, tube, spark); this.links.push(L); this.draw(L, 0, 0); return L;
  }
  clear() { for (const L of this.links) for (const o of [L.mesh, L.tube, L.spark]) { o.removeFromParent(); o.geometry?.dispose?.(); } this.links = []; }
  update(dt, time) {
    const g = globalThis.__game, off = this.hush ?? (g?.mode === 'level' && (g.level?.id !== 'observatoire' || !!g.ctx?.defi)); this.k = clamp(this.k + (off ? -dt * 2.2 : dt * 1.1)); this.g.visible = this.k > 0; if (this.g.visible) for (const L of this.links) this.draw(L, dt, time);
  }
  draw(L, dt, time) {
    const w = smooth(0, 1, this.k); L.t = Math.min(1, L.t + dt * 0.35); const c = L.tube.geometry.index.count; L.tube.geometry.setDrawRange(0, Math.floor(c * L.t / 6) * 6); L.tube.material.opacity = 0.85 * w;
    L.pts.forEach((p, i) => { const s = clamp(L.t * L.pts.length - i) * (1 + 0.12 * Math.sin(time * 2 + i)) * w; cm.compose(cp.set(p.x, p.y + Math.sin(time * 0.9 + i * 0.7) * 0.25, p.z), cq.setFromEuler(ce.set(0, time * 0.5 + i, 0)), cs.set(s, s * 1.35, s)); L.mesh.setMatrixAt(i, cm); }); L.mesh.instanceMatrix.needsUpdate = true;
    const u = L.t < 1 ? L.t : (time * 0.11 + L.pts[0].x * 0.01) % 1; L.curve.getPoint(Math.abs(u) % 1, L.spark.position); L.spark.material.opacity = 0.9 * w * Math.sin(Math.PI * clamp(Math.abs(u) % 1));
  }
}
