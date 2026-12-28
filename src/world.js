// The archipelago: it puts together the relief, the plants, the quiet places and the wonders. The thread of light that links the
// islands is in flight_thread.js, shapes are in world_shape.js, ground in world_terrain.js, plants in world_flora.js,
// houses and boats in world_build.js, the composition of each island in world_places.js.
import { THREE } from './core/kit.js';
import { fbm, clamp, lerp, smooth, rng, segDist } from './core/noise.js';
import { SHAPES, PLAZA_Y, gridAt, ISLES, ISLET_POS, toWorld, toStage } from './world_shape.js';
import { FINE, gridOf, groundMesh, vaultGeo, paintOf, stackGeo, boulders, mergeRocks } from './world_terrain.js';
import { gridIf, gridding, grounding, vaulting } from './world_relief.js';
import { drain } from './core/works.js';
import { blow } from './world_mat.js';
import { furnishing } from './world_places.js';
import { Forest } from './world_flora.js';
import { buildingWonders, SPOTS, COURSE_GATES, PLACES, WONDERS, UPDRAFTS } from './world_wonders.js';
import { awaken } from './world_life.js';
import { Far } from './core/far.js';
import { farRanges } from './world_far.js';

export { PLAZA_Y, ISLES, toWorld, toStage, SPOTS };
/** the story, island after island: how a block is made, why everybody agrees, what is built on top, and the finale */
export const ORDER = ['forge', 'fourches', 'phares', 'jumeaux', 'genesis', 'ancre', 'pali', 'observatoire'];
const plazaY = k => SHAPES[k].py || PLAZA_Y;
/** where every mesh, boat and test reads the ground. With y, a point above the roof of a cave stands on the roof; without it, on the floor of the cave. */
const inGrid = (g, x, z, y) => { const h = gridAt(g, x, z); if (y !== undefined && g.S.roof && h < 0 && y > g.S.roof[2] * 0.86) { const i = Math.round((x + g.ext) / g.cell), j = Math.round((z + g.ext) / g.cell), q = g.top[j * g.N + i]; if (q > -50) return q; } return h; };
/** tall rocks standing in the sea: x, z, radius, height */
export const STACKS = [];
/** height of the ground at x, z; a land that is not made yet counts as open sea. Where a mountain has a tunnel there are two grounds: y (default: the height of the boat, for
 *  points around it) chooses between the bottom of the tunnel and the top of the mountain */
const boat = { on: false, x: 0, y: 0, z: 0 };
const LANDS = [...Object.keys(ISLES).map(k => { const I = ISLES[k]; return { k, x: I.p[0], z: I.p[1], q: I.r * I.r * 2, cs: I.cs, sn: I.sn, g: null }; }), ...Object.keys(ISLET_POS).map(k => ({ k, x: ISLET_POS[k][0], z: ISLET_POS[k][1], q: 680, cs: 1, sn: 0, g: null }))];
export function heightAt(x, z, y) { return among(LANDS, STACKS, x, z, y); }
function among(lands, stacks, x, z, y) {
  let h = -10; if (y === undefined && boat.on && (x - boat.x) ** 2 + (z - boat.z) ** 2 < 1300) y = boat.y;
  for (let i = 0; i < lands.length; i++) { const l = lands[i], dx = x - l.x, dz = z - l.z; if (dx * dx + dz * dz < l.q && (l.g ||= gridIf(l.k))) h = Math.max(h, inGrid(l.g, dx * l.cs - dz * l.sn, dx * l.sn + dz * l.cs, y)); }
  for (let i = 0; i < stacks.length; i++) { const s = stacks[i], dx = x - s.x, dz = z - s.z, d2 = dx * dx + dz * dz, R = s.out ? s.r + 5 : s.r * 1.6; if (d2 > R * R) continue; if (s.out) { const a = ((Math.atan2(dz, dx) / 6.2832) + 1) % 1 * 16, i = Math.floor(a), e = Math.sqrt(d2) - lerp(s.out[i % 16], s.out[(i + 1) % 16], a - i); h = Math.max(h, e < 0 ? Math.min(s.h, -e * 1.4 - 0.12) : lerp(-0.12, -9, smooth(-1.2, 5, e))); } else h = Math.max(h, lerp(s.h, -9, smooth(s.r * 0.8, R, Math.sqrt(d2)))); }
  return h;
}

// ---------- lone rocks ----------
/** a few lone rocks and sea stacks out at sea, one mesh per sector. The bay stays free: it belongs to the boat and to the thread of light */
function* seaRocks(W, detail) {
  const R = rng(99), sect = [[], [], [], [], [], []], put = (x, z, r, h, stack) => { const a = Math.floor(((Math.atan2(z, x) / 6.2832) + 1) % 1 * 6), s = Math.floor(R() * 900) + 1; if (Math.hypot(x - 108, z - 176) < 56) return; /* the water where the voyage starts */ const q = toStage('pali', x, z); if (q[1] < -40 && Math.abs(q[0] - 8) < 26) [x, z] = toWorld('pali', q[0] + 55, q[1]); /* behind the lesson of the garden, only the sea */ if (stack) { const g = stackGeo(r, h, s, { seg: 20, rows: 14, waist: 0.3 }); g.translate(x, 0, z); sect[a].push(g); STACKS.push({ x, z, r: r * 0.95, h }); } else { sect[a].push(boulders([[x, h * 0.2 - 0.3, z, r, s, h / r]])); if (r > 1.2) STACKS.push({ x, z, r: r * 0.8, h: h * 0.6 }); } };
  const clear = (x, z, m) => { for (const k in PLACES) if (Math.hypot(PLACES[k][0] - x, PLACES[k][1] - z) < 34 + m) return false; for (const k in COURSE_GATES) { const L = COURSE_GATES[k]; for (let i = 1; i < L.length; i++) if (segDist(x, z, L[i - 1].x, L[i - 1].z, L[i].x, L[i].z)[0] < 10 + m) return false; } return true; }, free = (x, z, m) => { if (heightAt(x, z) > -7 || !clear(x, z, m)) return false; for (const k in ISLET_POS) if (Math.hypot(ISLET_POS[k][0] - x, ISLET_POS[k][1] - z) < 30 + m) return false; for (const k in ISLES) if (Math.hypot(ISLES[k].p[0] - x, ISLES[k].p[1] - z) < ISLES[k].r * 1.35 + m) return false; const q = toStage('phares', x, z); return !(q[1] < -40 && Math.abs(q[0]) < 95); };
  for (let i = 0; i < 90 && sect.reduce((a, l) => a + l.length, 0) < 28; i++) { const a = R() * 6.28, r = 134 + R() * 146, x = Math.cos(a) * r, z = Math.sin(a) * r; if (!free(x, z, 0)) continue; yield 'rocks'; const n = Math.floor(R() * 3), big = R() < 0.5; if (big) put(x, z, 2.2 + R() * 2.4, 6 + R() * 10, true); for (let j = 0; j < n + 1; j++) { const b = R() * 6.28, d = 3.5 + R() * 6; if (clear(x + Math.cos(b) * d, z + Math.sin(b) * d, 0)) put(x + Math.cos(b) * d, z + Math.sin(b) * d, 0.7 + R() * 1.7, 1 + R() * 2.4, big && j === 0 && R() < 0.6); } }
  for (const L of sect) if (L.length) { yield 'rocks'; const m = new THREE.Mesh(mergeRocks(L), paintOf('mer', detail)); m.castShadow = m.receiveShadow = true; m.name = 'rocks'; W.group.add(m); }
}

/** 2 computers, 1 phones, 0 small phones */
export const levelOf = ({ veg = 1 }) => veg > 0.8 ? 2 : veg > 0.45 ? 1 : 0;
/** every land with the step of its net, the islands in the order of the voyage. For the other threads, see world_quarry.js */
const stepOf = (k, level) => SHAPES[k] ? [1.7, 1.3, 1][level] : level === 2 ? 1 : 1.35;
export const landsOf = (level, first = []) => [...new Set([...first, ...ORDER, ...Object.keys(ISLET_POS)])].map(k => [k, stepOf(k, level)]);
/**
 * The archipelago before anything stands on it: eight empty places in the open sea. The rest is made by works (core/works.js), in the order in which the player needs it:
 *   heights(): how high the ground is everywhere, for the boat, the roads of light and the map ; relief(k): the ground of an island and the shallows round it ; furnish(k): what stands and grows on it ; far(): the mountains of the horizon ;
 *   open(): the rocks, the islets and the wonders between the islands, once all of them are there ; life(): lamps, smoke, boats, animals, people, for all that stands so far.
 * After each of them the world is whole again and can be shown.
 */
export function frameWorld(scene, quality, quarry = null) {
  const level = levelOf(quality), detail = level, W = { isles: {}, group: new THREE.Group(), level, now: level, ups: [], lods: [], lamps: [], pools: [], smokes: [], motes: [], boats: [], people: [], fish: [], hard: [], vaults: {}, wonders: WONDERS, updrafts: UPDRAFTS }; FINE.level = level; scene.add(W.group); W.forest = new Forest(level); W.group.add(W.forest.group); W.far = new Far();
  for (const k of ORDER) {
    const I = ISLES[k], g = new THREE.Group(); g.position.set(I.p[0], 0, I.p[1]); g.name = k; const land = new THREE.Group(); land.rotation.y = I.ry; g.add(land);
    const stage = new THREE.Group(); stage.position.y = plazaY(k); stage.rotation.y = I.ry; g.add(stage); W.group.add(g);
    W.isles[k] = { key: k, spec: I, group: g, land, stage, landmark: {}, pos: new THREE.Vector3(I.p[0], plazaY(k), I.p[1]), /** height of the terrain in stage coordinates (0 = plaza) */ ground: (x, z) => gridAt(gridOf(k), x, z) - plazaY(k) };
  }
  // height map for the sea shader: depth of the water, height of the shore. Open sea all around: the last row goes on for ever
  const N = 832, ext = 282, F = THREE.DataUtils.toHalfFloat, data = new Uint16Array(N * N).fill(F(-10)), D = new Float32Array(N * N).fill(-10), px = v => clamp(Math.round((v / (2 * ext) + 0.5) * N), 0, N), at = i => (i / N - 0.5) * 2 * ext;
  const tex = new THREE.DataTexture(data, N, N, THREE.RedFormat, THREE.HalfFloatType); tex.minFilter = tex.magFilter = THREE.LinearFilter; tex.needsUpdate = true; W.depthTex = tex; W.extent = ext;
  // round each land the bed goes on beyond its grid and sinks slowly, at a pace that changes along the coast: the shallows end like water, not like a plate
  const shore = function* (cx, cz, r, soft) {
    const R = r + soft, A = 512, L = LANDS.filter(l => Math.hypot(l.x - cx, l.z - cz) < Math.sqrt(l.q) + r + 1), S = STACKS.filter(s => Math.hypot(s.x - cx, s.z - cz) < (s.out ? s.r + 5 : s.r * 1.6) + r + 1), rim = Float32Array.from({ length: A }, (_, k) => { const a = k / A * Math.PI * 2; return Math.min(-0.9, heightAt(cx + Math.cos(a) * r, cz + Math.sin(a) * r)); }), i0 = px(cx - R), i1 = px(cx + R), j0 = px(cz - R), j1 = px(cz + R);
    const row = j => { for (let i = i0; i < i1; i++) { const x = at(i), z = at(j), d = Math.hypot(x - cx, z - cz), o = j * N + i; if (d >= R || d >= r && D[o] > -1) continue;
      const h = d < r ? Math.min(6, among(L, S, x, z)) : rim[Math.round((Math.atan2(z - cz, x - cx) / Math.PI / 2 + 1) * A) % A]; if (h > -0.6 || d < r - soft * 0.85) { D[o] = Math.max(D[o], h); continue; }
      const m = clamp(0.5 + 0.9 * fbm(x * 0.021 + 7, z * 0.021 - 3, 3)), from = r - soft * 0.85 * (1 - m), to = r + soft * (0.25 + 0.75 * m); D[o] = Math.max(D[o], lerp(h, -10, smooth(from, to, d) * Math.max(smooth(-0.6, -2.2, h), smooth(r - 3, r, d)))); } };
    for (let j = j0; j < j1; j++) { row(j); if (j % 14 === 13) yield 'shore'; }
    for (let j = j0; j < j1; j++) for (let i = i0; i < i1; i++) { const o = j * N + i, h = D[o]; if (h !== -10) data[o] = F(lerp(-10, h, smooth(0, 16, Math.min(i, j, N - 1 - i, N - 1 - j)))); } tex.needsUpdate = true;
  };
  const far = []; let shores = 0; const stacks = function* () { while (shores < STACKS.length) { const s = STACKS[shores++]; yield* shore(s.x, s.z, s.r * 1.55, 5); } };
  // where the feet of the arches stand in the water, the sea draws its foam and the boat finds a floor
  const feet = root => { root.updateMatrixWorld(true); root.traverse(m => { if (!m.isMesh || m.name !== 'arch') return; const v1 = new THREE.Vector3(), v2 = new THREE.Vector3();
    const p = m.geometry.attributes.position, w = m.matrixWorld.elements, up = i => w[1] * p.getX(i) + w[5] * p.getY(i) + w[9] * p.getZ(i) + w[13] > 0, L = []; for (let i = 0; i < p.count; i += 3) if (up(i) !== up(i + 1) || up(i) !== up(i + 2)) for (let e = 0; e < 3; e++) { v1.fromBufferAttribute(p, i + e).applyMatrix4(m.matrixWorld); v2.fromBufferAttribute(p, i + (e + 1) % 3).applyMatrix4(m.matrixWorld); if (v1.y > 0 === v2.y > 0) continue; v1.lerp(v2, v1.y / (v1.y - v2.y)); L.push([v1.x, v1.z]); }
    while (L.length) { const g = [L.pop()]; for (let i = 0; i < g.length; i++) for (let k = L.length - 1; k >= 0; k--) if ((L[k][0] - g[i][0]) ** 2 + (L[k][1] - g[i][1]) ** 2 < 5.76) g.push(...L.splice(k, 1)); if (g.length < 8) continue; const x = g.reduce((a, q) => a + q[0], 0) / g.length, z = g.reduce((a, q) => a + q[1], 0) / g.length, out = new Array(16).fill(0); if (heightAt(x, z) > 0) continue; for (const q of g) { const a = ((Math.atan2(q[1] - z, q[0] - x) / 6.2832) + 1) % 1 * 16, d = Math.hypot(q[0] - x, q[1] - z); for (const k of [Math.floor(a), Math.ceil(a) % 16]) out[k] = Math.max(out[k], d); } const r = out.reduce((a, d) => a + d, 0) / 16; for (let k = 0; k < 16; k++) if (!out[k]) out[k] = r; STACKS.push({ x, z, r: Math.max(...out), h: 2.5, out }); }
  }); };
  /** the numbers of a relief, with those of the roof of its cave: from another thread when there is one */
  W.numbers = function* (k) { const far = quarry && (yield quarry.relief(k)); if (far) { W.vaults[k] = far.V; return far.R; } const R = yield* grounding(k, stepOf(k, level)); W.vaults[k] = yield* vaulting(k); return R; };
  W.heights = function* () { if (quarry && (yield quarry.heights())) return; for (const [k] of landsOf(level)) yield* gridding(k); };
  W.relief = function* (k) {
    const { p, r } = ISLES[k], I = W.isles[k], ground = groundMesh(k, { detail }, yield* W.numbers(k)); I.land.add(ground); const vg = vaultGeo(k, W.vaults[k]); if (vg) { const m = new THREE.Mesh(vg, paintOf(k, detail)); m.castShadow = m.receiveShadow = true; m.name = 'vault'; I.land.add(m); W.hard.push(m); }
    const [gn, gf] = ground.userData.lod; W.far.pair(ground, gf); W.lods.push({ x: p[0], z: p[1], r, set: d => { const g = d < [20, 40, 85][W.now] ? gn : gf; if (ground.geometry !== g) ground.geometry = g; } }); yield 'shore'; yield* shore(p[0], p[1], r * 1.4, 34);
  };
  W.furnish = function* (k) {
    const I = W.isles[k]; yield* furnishing(k, I, W, level); yield 'watch'; for (const o of I.land.children) if (o.name === 'arch' || o.children.some(c => c.name === 'site')) W.far.watch(o, { x: I.pos.x, z: I.pos.z, r: I.spec.r * 0.8 });
    yield 'feet'; feet(I.land); yield* stacks(); yield* W.forest.growing(); W.fresh();
  };
  W.distance = function* () { W.group.add(yield* farRanges(level)); };
  W.open = function* () {
    yield* seaRocks(W, detail); const before = new Set(W.group.children); yield* buildingWonders(W, level); for (const o of W.group.children) if (!before.has(o)) { yield 'watch'; W.far.watch(o, Object.defineProperties({ r: 18 }, { x: { get: () => o.position.x }, z: { get: () => o.position.z } })); feet(o); }
    // every rock and every arch is known now: the bed of the sea is drawn once more, all of it
    for (const k of ORDER) yield* shore(ISLES[k].p[0], ISLES[k].p[1], ISLES[k].r * 1.4, 34); for (const k in ISLET_POS) yield* shore(ISLET_POS[k][0], ISLET_POS[k][1], gridOf(k).ext * 0.985, 20); shores = 0; yield* stacks(); yield* W.forest.growing(); W.fresh();
  };
  // who lives in the water and on the beaches of the lands that are there
  const seas = () => { const fish = [], crabs = [], RR = rng(7); for (const k of ORDER) { if (!gridIf(k)) continue; const I = ISLES[k]; let n = 0; for (let i = 0; i < 90 && n < (I.r > 60 ? 5 : 3); i++) { const a = RR() * 6.28, r = I.r * (0.95 + RR() * 0.4), x = I.p[0] + Math.cos(a) * r, z = I.p[1] + Math.sin(a) * r; if (heightAt(x, z) > -2.2 || heightAt(x, z) < -8 || [0, 1, 2, 3].some(q => heightAt(x + Math.cos(q * 1.57) * 5, z + Math.sin(q * 1.57) * 5) > -0.7)) continue; fish.push([x, z, 5, [4, 6, 9][level], 0.16, 0.75 + RR() * 0.5, '#2b6076']); n++; } n = 0; for (let i = 0; i < 160 && n < 4; i++) { const a = RR() * 6.28, r = I.r * (0.8 + RR() * 0.35), x = I.p[0] + Math.cos(a) * r, z = I.p[1] + Math.sin(a) * r, h = heightAt(x, z); if (h < 0.35 || h > 1.1) continue; const g = Math.atan2(heightAt(x, z + 1) - heightAt(x, z - 1), heightAt(x + 1, z) - heightAt(x - 1, z)); crabs.push({ x, z, a: g + 1.57, h: heightAt }); n++; } }
    for (const k in ISLET_POS) fish.push([ISLET_POS[k][0], ISLET_POS[k][1], 21, 10, 0.16, 0.8, '#2b6076']); return { fish: fish.concat(W.fish), crabs }; };
  let grow = null; W.life = function* () { grow ||= awaken(W, level, seas, (x, z) => heightAt(x, z) < -6); yield 'air'; yield* grow(); W.fresh(); };
  /** something new stands: lists made of what there was are to be made again. whenGrown: for those who keep one of their own */
  W.fresh = () => { far.length = 0; W.group.updateMatrixWorld(true); W.whenGrown?.(); };
  /** every frame: wind, level of detail, everything that moves on land */
  // houses and small trees too far away to be told apart in the waves are left out of the reflection
  let out = []; const v0 = new THREE.Vector3(), faint = (app, cam) => {
    if (!far.length) W.group.traverse(o => { if (o.isMesh && o.userData.veg !== 'tuft' && (o.name === 'site' || o.isInstancedMesh && o.frustumCulled)) { if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere(); const b = o.boundingSphere || o.geometry.boundingSphere, p = v0.copy(b.center).applyMatrix4(o.matrixWorld); far.push([o, p.x, p.z, b.radius, o.name === 'site' ? [40, 60, 90] : [70, 110, 170], o.castShadow]); } }); for (const f of far) if (f[5]) f[0].castShadow = Math.hypot(cam.x - f[1], cam.z - f[2]) - f[3] < [30, 48, 80][W.now]; /* whose shade would fall too far away to be seen */
    const L = app.noMirror; for (const o of out) { const i = L.indexOf(o); if (i >= 0) L.splice(i, 1); } out = far.filter(f => Math.hypot(cam.x - f[1], cam.z - f[2]) - f[3] > f[4][W.now]).map(f => f[0]); L.push(...out);
  };
  /** the arches and cave roofs of the islands, for whoever tests collisions: anything with traverse() */
  W.wondersGroup = { isObject3D: true, traverse: f => W.hard.forEach(f) }; W.heightAt = heightAt; W.stacks = STACKS; W.chart = { islets: ISLET_POS, places: PLACES }; // for tools/gates.mjs
  W.update = (dt, t, app) => {
    const cam = app.camera.position, P = app.player?.pos; blow(dt, t, app.mode === 'fly' ? P : null, app.player?.speed || 0);
    boat.on = app.mode === 'fly' && !!P; if (boat.on) { boat.x = P.x; boat.y = P.y; boat.z = P.z; } W.now = Math.min(level, { high: 2, medium: 1, low: 0 }[app.quality] ?? level); for (const L of W.lods) { const d = Math.hypot(cam.x - L.x, cam.z - L.z) - L.r; L.set(d, L); } W.forest.update(cam, W.now); W.far.update(cam); for (const f of W.ups) f(dt, t, app); if (app.noMirror && !(W.tick = ((W.tick || 0) + 1) % 12)) faint(app, cam);
  };
  return W;
}
/** the whole archipelago at once */
export function buildWorld(scene, quality) { const W = frameWorld(scene, quality); drain((function* () { for (const k of ORDER) { yield* W.relief(k); yield* W.furnish(k); } yield* W.open(); yield* W.life(); yield* W.distance(); })()); return W; }
