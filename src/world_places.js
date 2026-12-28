// The composition of each island around its lesson: stone, water, trees, and at most two well drawn things, far from the plaza.
// Whatever stood there without a role is gone: the eye must find the monument, then the horizon.
// Coordinates are those of the stage (x right, z towards the arriving boat); y is measured from the sea.
import * as THREE from 'three';
import { PAL, xf } from './core/kit.js';
import { clamp, lerp, smooth, noise2 } from './core/noise.js';
import { Site, G, at, prism, CABLE } from './world_build.js';
import { chapel, mill, vane, lampion, torii, raw } from './core/masonry.js';
import { archGeo, stackGeo, boulders, mergeRocks, paintOf } from './world_terrain.js';
import { CRATER } from './world_shape.js';
import { lavaMat, leafMat, FIRE } from './world_mat.js';
import { planting } from './world_flora.js';
import { Gems } from './lands_forms.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z), C = h => new THREE.Color(h), TAU = Math.PI * 2;
/** arches, stacks and pebbles of one island in one mesh. A few polished stones sit around the feet of every arch, on the ground or in the water */
function* rocks(st, recipes, k = st.k) {
  const list = []; for (const f of recipes) { yield 'rocks'; list.push(f()); } yield 'rocks';
  for (const g of list) if (g?.userData.feet) { const q = new THREE.Mesh(g, paintOf(k, 0)); st.land.updateWorldMatrix(true, false); q.matrixWorld.copy(st.land.matrixWorld); q.updateWorldMatrix = q.updateMatrixWorld = () => {}; st.W.hard.push(q); }
  const fall = []; for (const g of list) (g?.userData.feet || []).forEach(([x, , z, w], f, F) => { const to = Math.atan2(F[1 - f][2] - z, F[1 - f][0] - x); for (let i = 0; i < 4; i++) { const a = to + 1.1 + i * 1.25, s = w * [0.4, 0.22, 0.34, 0.18][i], q = w * (1 + (i % 3) * 0.14), u = x + Math.cos(a) * q, v = z + Math.sin(a) * q; if (st.H(u, v) < 9) fall.push([u, Math.max(-0.4, st.H(u, v)) - s * 0.12, v, s, i + 3]); } });
  if (fall.length) { list.push(boulders(fall)); yield 'rocks'; } const m = new THREE.Mesh(mergeRocks(list), paintOf(k, st.level ? 1 : 0)); m.castShadow = m.receiveShadow = true; m.name = 'arch'; st.land.add(m); return m;
}
/**
 * The fire of a volcano: a lake in the crater that runs over the lowest place of its rim, down the wall and into the sea. It clings to the rock that is really there (the ground of
 * this quality level): a thick stream whose sides go into the stone. FIRE, in world_mat.js, says where the stream passes, so that the rock around it is lit. Returns the place where it meets the water, and which way is out.
 */
function fire(st, [cx, cz, cy]) {
  const g = st.land.children.find(o => o.isMesh && !o.name && o.geometry.attributes.aM), S = [], ray = new THREE.Ray(), q = V(), D = Math.PI / 180, top = cy - 1.8, p = [], f = [], ix = [];
  for (const e of new Set([g.geometry, ...(g.userData.lod || [])])) { const P = e.attributes.position.array, I = e.index.array, T = []; S.push(T); for (let i = 0; i < I.length; i += 3) { const a = I[i] * 3; if (Math.hypot(P[a] - cx, P[a + 2] - cz) < 14) T.push([a, I[i + 1] * 3, I[i + 2] * 3].map(k => V(P[k], P[k + 1], P[k + 2]))); } } /* the near and the far drawing of the wall */
  /* how far from the axis of the crater the outer wall stands: at the height y, for each angle */
  const wallOf = T => (y, A) => { const N = T.filter(t => Math.min(t[0].y, t[1].y, t[2].y) <= y && Math.max(t[0].y, t[1].y, t[2].y) >= y); return A.map(a => { let r = 0; a *= D; ray.origin.set(cx + Math.cos(a) * 16, y, cz + Math.sin(a) * 16); ray.direction.set(-Math.cos(a), 0, -Math.sin(a)); for (const t of N) if (ray.intersectTriangle(t[0], t[1], t[2], true, q)) r = Math.max(r, Math.hypot(q.x - cx, q.z - cz)); return r; }); }, wall = wallOf(S.flat());
  const n0 = 48, turn = [...Array(n0)].map((_, i) => i * 360 / n0), all = S.map(T => wallOf(T)(top - 0.7, turn)), rim = turn.map((_, i) => Math.min(...all.map(r => r[i] || 3.9))); p.push(cx, top, cz); f.push(0, 0, 0, 1); rim.forEach((r, i) => { const a = i / n0 * TAU; r = Math.min(6.2, r - 0.55); for (const [q, y, e] of [[r, top, 1], [r - 0.4, top - 2.6, 3]]) { p.push(cx + Math.cos(a) * q, y, cz + Math.sin(a) * q); f.push(0, e, 0, 1); } const e = 1 + i * 2, o = 1 + (i + 1) % n0 * 2; ix.push(0, o, e, e, o, e + 1, o, o + 1, e + 1); }); /* its side goes down: no light passes under the lake */
  const L = [[FIRE.at(top), 2.4, top + 0.06, 1.7], [FIRE.at(top), 3.4, top + 0.03, 1.75]]; for (let i = 0; i <= 17; i++) { const k = i / 17, y = lerp(top - 1.1, 2.4, k), a = FIRE.at(y), [r, r1, r2] = wall(y, [a, a - 7, a + 7]); L.push([a, Math.max(r, r1 - 0.2, r2 - 0.2, 3.9), y, lerp(lerp(1.75, 0.95, smooth(0, 0.35, k)), 1.5, smooth(0.6, 1, k))]); }
  for (let i = 3; i < L.length - 1; i++) L[i][1] = Math.max(L[i][1] - 0.1, (L[i - 1][1] + L[i][1] * 2 + L[i + 1][1]) / 4); const [a0, r0, y0] = L.at(-1); let sea = 0; for (let i = 1; i <= 6; i++) { const r = r0 + i * 0.95, a = a0 + i * 0.6, y = Math.min(y0 - 0.12, Math.max(st.H(cx + Math.cos(a * D) * r, cz + Math.sin(a * D) * r) + 0.12, -0.5)); L.push([a, r, y, 1.5 + i * 0.19]); if (!sea && y < 0.3) sea = r; }
  const at = i => { const [a, r, y] = L[clamp(i, 0, L.length - 1)]; return V(cx + Math.cos(a * D) * r, y, cz + Math.sin(a * D) * r); }, side = V(), out = V(), n = 9, base = p.length / 3; let len = 0;
  L.forEach(([a, , , w], i) => { const c = at(i); if (i) len += c.distanceTo(at(i - 1)); side.set(-Math.sin(a * D), 0, Math.cos(a * D)); out.crossVectors(side, at(i + 1).sub(at(i - 1))).normalize(); if (out.y < 0 && out.x * Math.cos(a * D) + out.z * Math.sin(a * D) < 0) out.negate(); const fat = i < 2 ? 0.05 : 1; for (let j = 0; j < n; j++) { const v = j / (n - 1) * 2 - 1, h = (0.62 * (1 - v * v) - 1.1 * v ** 6) * fat; const u = v * w * (1 + 0.34 * noise2(len * 0.42, v < 0 ? 3 : 11)); p.push(c.x + side.x * u + out.x * h, c.y + out.y * h, c.z + side.z * u + out.z * h); f.push(len, j / (n - 1), 1, 2.4); if (i && j) { const e = base + i * n + j, o = e - n; ix.push(o - 1, e - 1, o, o, e - 1, e); } } });
  const m = new THREE.BufferGeometry(); m.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); m.setAttribute('aF', new THREE.Float32BufferAttribute(f, 4)); m.setIndex(ix); const o = new THREE.Mesh(m, lavaMat()); o.name = 'lava'; st.land.add(o);
  st.land.updateWorldMatrix(true, false); const c = st.world(cx, 0, cz), x = st.world(cx + 1, 0, cz).sub(c), a = a0 + 2; FIRE.u.value.set(c.x, c.z, Math.atan2(x.z, x.x), 1); return [cx + Math.cos(a * D) * (sea || r0 + 4), cz + Math.sin(a * D) * (sea || r0 + 4), Math.cos(a * D), Math.sin(a * D)];
}
/** a group of clear crystals: a few tall ones that lean apart, many small ones round their feet. They keep a little light at night. down: they hang from a roof */
function crystals(st, x, z, n, c0, c1, s = 1, y = null, down = false) { const g = st.gems ||= new Gems(st.land), a0 = C(c0), a1 = C(c1), U = V(0, 1, 0), few = [2, 4, 5][st.level] + n; for (let i = 0; i < few; i++) { const big = i < n, a = i * 2.4 + st.R() * 0.5, r = i ? (big ? 0.22 * Math.sqrt(i) : 0.42 + st.R() * 0.34) * s : 0, u = x + Math.cos(a) * r, w = z + Math.sin(a) * r, h = s * (i ? big ? 0.75 + st.R() * 0.75 : 0.22 + st.R() * 0.3 : 1.95), t = i ? (big ? 0.24 : 0.5) + st.R() * 0.22 : 0.06, q = new THREE.Quaternion().setFromUnitVectors(U, V(Math.cos(a) * Math.sin(t), (down ? -1 : 1) * Math.cos(t), Math.sin(a) * Math.sin(t))); g.add(new THREE.Matrix4().compose(V(u, (y ?? st.y(u, w)) - (down ? -0.1 : 0.12) * h, w), q, V(1, 1, 1)), h * (big ? 0.125 : 0.16) + 0.02 * s, h, a0, a1, st.R); } g.done(); return st; }

const PLACES = {
  *forge(st) {
    // the heart of the volcano and the thin river of fire that reaches the sea, behind the mountain
    const [cx, cz, cy] = CRATER, [lx, lz, ux, uz] = fire(st, CRATER); st.W.lamps.push([...st.world(cx, cy + 3, cz).toArray(), 22, '#ffb489']); st.W.pools.push([st.world(cx, cy - 1.4, cz), V(0, 1, 0), 9, '#ff9a62']); st.W.pools.push([st.world(lx + ux * 1.5, 0.3, lz + uz * 1.5), V(0, 1, 0), 6.5, '#ff9a62']);
    yield; st.smoke(cx, cy + 7, cz, 3.6); const e = st.world(lx + ux * 1.4, 0, lz + uz * 1.4); st.W.motes.push({ kind: 'steam', x: e.x, y: 0, z: e.z, r: 2.6, n: 18, h: 12, s: 2.05, color: '#fffaf4' });
    // three warm springs that pour into one another
    yield; for (const [x, z, r, y] of st.G.S.ponds) { st.pond(x, z, r, y, '#6fc7c4'); const p = st.world(x, y, z); st.W.motes.push({ kind: 'steam', x: p.x, y, z: p.z, r: r * 0.8, n: 5, h: 4, color: '#fffaf4' }); } st.fall(-28.9, 8.35, -3.8, 6.3, 0.9, -0.7, 0.7, { out: 0.5 }); st.fall(-33.5, 6.25, 1.9, 3.75, 0.9, -0.6, 0.8, { out: 0.6 });
    // the stone organ: six-sided columns that walk into the sea, lower and lower
    yield; for (let i = 0; i < 108; i++) { const k = i / 108, row = i % 6 - 2.5, o = Math.floor(i / 6) % 2, x = 31 + k * 24 + o * 0.5, z = -10 - (x - 32) * 0.24 + row * 1.32 + o * 0.66, h = Math.max(0.35, 2.9 * smooth(1.06, 0.1, k) * (1 - (row / 3.4) ** 2 * 0.7) + noise2(i * 1.7, 3) * 0.55), y0 = Math.max(-1.6, st.H(x, z) - 1); st.add(prism(0.77, h + 1.4), (px, py) => C('#6f6b68').lerp(C('#a39c93'), clamp((py - y0) / (h + 1.4)) ** 1.5), xf(x, y0, z, 0, (i % 5) * 0.03), null, 'stone'); } st.keep(33, -10, 5).keep(40, -11, 5).keep(48, -12, 5);
    yield; yield* rocks(st, [() => archGeo([[35.5, -3, -43, 6.5], [38.5, 7, -47, 4.7], [42.5, 14.5, -51, 3.5], [49, 18.5, -55, 2.7], [56, 14, -58, 2.6], [59, 4, -59.5, 3], [59.5, -4, -60, 4.2]], 4), () => stackGeo(2.6, 9, 12).translate(-62, 0, 12), () => boulders([[33, 0.1, 32, 1.7, 4], [36, 0, 35, 1.1, 5], [-45, 0.2, 14, 1.8, 6], [55, 0, -8, 1.4, 9]])]);
  },
  *phares(st) {
    // the smallest lighthouse in the world, and its cat
    const lx = -57.5, lz = -7.5, ly = st.y(lx, lz); st.beacon(lx, lz, 0.95); st.cat(lx + 1.05, ly + 0.42, lz + 0.5, 0.9, '#efc9a4', 1.35); st.wonder = { cat: [lx, ly + 3, lz] };
    // the wreck that became a garden: only its bleached ribs are left
    yield; const M = new THREE.Matrix4().compose(V(47, 0.4, -12.5), new THREE.Quaternion().setFromEuler(new THREE.Euler(0.12, 0.9, 0.42)), V(1, 1, 1)), W = k => 2.6 * Math.sqrt(Math.max(0.05, 1 - Math.pow(Math.abs(k), 2.6))), oak = raw('#93877a'); for (let i = 0; i < 9; i++) { const k = (i - 4) / 4, w = W(k), h = 2.4 + k * k * 1.1; for (const s of [-1, 1]) st.add(G.tube([V(0, -1.6, k * 7), V(s * w * 0.75, -1.0, k * 7), V(s * w, h * 0.4, k * 7), V(s * w * 1.02, h * (i % 3 === 1 && s > 0 ? 0.8 : 1), k * 7)], 0.13, 14, 9), oak, xf(), M, 'wood'); }
    yield; for (const [s, y0] of [[-1, 0.3], [-1, 1.3], [1, 0.3]]) st.add(G.tube([-0.98, -0.6, -0.2, 0.2, 0.6, 0.98].map(k => V(s * W(k) * (0.99 + y0 * 0.015), y0 + k * k * 0.5, k * 7)), 0.09, 30, 8), oak, xf(), M, 'wood'); st.add(G.tube([V(0, 0.4, -7.6), V(0, -1.6, -5.6), V(0, -1.75, 0), V(0, -1.6, 5.8), V(0, 0.9, 8)], 0.17, 30, 9), oak, xf(), M, 'wood'); st.add(G.cyl(0.12, 0.22, 6.4, 16), oak, xf(0, -1.2, 1, 0.1, 0, 0.1), M, 'wood');
    yield; st.tree('windpine', 0.2, 0.2, -2.4, 0.85, 1, M).tree('windpine', -0.4, 0.4, 3.4, 0.62, 3, M).tree('bush', 0.5, 0.1, 1, 0.9, 0, M).tree('bush', -0.6, 0.1, -4.6, 0.8, 2, M); st.keep(47, -12.5, 7);
    yield; for (const [x, z, r, y] of st.G.S.ponds) st.pond(x, z, r, y, '#63c0c6'); st.jetty(43, 6.2, 0.15, 10, { tee: 4.5 }); st.boat(39.4, 15.4, 0.2, 'sail'); st.boat(47.6, 12.6, 0.2, 'row'); st.person(43.2, 13.6, 0.2, '#e8c39a', { hat: 'straw', lantern: false }, 1.12);
    yield; yield* rocks(st, [() => archGeo([[25.5, 5, -22, 4.6], [30, 13.5, -26, 3.1], [37, 15.5, -32, 2.5], [43.5, 11, -37.5, 2.4], [46, 3, -40, 2.7], [46.5, -5, -40.5, 3.6]], 9), () => boulders([[-52, 0, 24, 1.2, 1], [56, 0.1, 0, 1.3, 3], [40, 0.1, 36, 1.2, 4], [21, 0.2, 40, 1.6, 5], [24, 0, 43, 1, 6]])]);
  },
  *ancre(st) {
    // a white chapel on the western cliff, one house below it
    const x = -32, z = -4, y = st.low(x, z, 2) + 0.35, M = at(x, y, z, 1.25); st.keep(x, z, 5); chapel(st.b, M);
    yield; { const q = V(-0.2, 1.6, 3.4).applyMatrix4(M); st.light(q.x, q.y, q.z, { size: 3, pool: 2.4 }); } st.house(-29, 10, 2.1, 1.05);
    yield; st.jetty(-33.5, 38.6, -1.1, 9, { tee: 4 }); st.boat(-41.4, 38, 0.3, 'sail'); st.boat(-36, 45, 2, 'row'); st.person(-36.5, 40.4, -0.8, '#9fb6cf', { hat: 'straw', lantern: false }, 1.12);
    yield; /* the rock arch stands in the cove on the right: behind the lesson there is only the sea */ yield* rocks(st, [() => archGeo([[34.5, -5, -19.3, 6.4], [35.5, 5, -18.9, 5.6], [40.2, 15, -18.5, 4.6], [46.1, 21.5, -18.1, 3.7], [53.3, 21.5, -17.2, 2.9], [59.1, 14, -16.8, 2.6], [61.4, 4, -16.9, 3], [62, -4, -17.2, 4]], 2), () => stackGeo(2.2, 12, 5).translate(-43, 0, -31), () => stackGeo(1.5, 6.5, 8).translate(-46, 0, -25), () => boulders([[40, 0.1, 6, 1.5, 2], [42, 0, 1, 1, 3], [30, 0.1, 32, 1.4, 4]])]); { let x = -30; while (x > -44 && !(st.H(x - 1.2, -14) < st.H(x, -14) - 3)) x -= 0.5; const h = st.H(x, -14); if (h > 4) st.fall(x - 0.3, h + 0.1, -14, 0, 1.1, -1, -0.1, { out: 1.4 }); }
  },
  *fourches(st) {
    // the canyon: a hanging bridge and two falls that disappear between the walls
    const top = (x, z0, z1) => { let b = [x, -9, z0]; for (let i = 0; i <= 20; i++) { const z = lerp(z0, z1, i / 20), y = st.H(x, z); if (y > b[1]) b = [x, y, z]; } return b; }; /* between the high walls, left of the window that stays open behind the lesson */ const edge = (x, dir) => { let zc = -31.8; for (let i = 0; i < 26; i++) { const z = zc + dir * i * 0.4; if (st.H(x, z) > 9) return [x, st.H(x, z + dir * 0.7) + 0.35, z + dir * 0.7]; } return top(x, zc, zc + dir * 10); };
    yield; const A = edge(-24, 1), B = edge(-26, -1); st.hanging(A, B, 1.5); st.keep(A[0], A[2], 2).keep(B[0], B[2], 2); st.wonder = { canyon: [-22, 7, -32.5] };
    yield; for (const [x, dir, w] of [[12, -1, 2], [-20, 1, 1.5]]) { const zc = x < 0 ? -33 : -32; let e = null; for (let i = 0; i < 30; i++) { const z = zc + dir * i * 0.35, h = st.H(x, z); if (h > 8 && st.H(x, z + dir * 0.6) - h < 1.2) { e = [x, h, z]; break; } } if (e) st.fall(x, e[1] + 0.1, e[2] - dir * 0.1, 0, w, 0, -dir, { out: 1.7 }); }
    // paper lanterns between the walls, for whoever flies through
    yield; for (const [x, y, z] of [[-31, 10, -29.4], [-20.5, 9.4, -32.4], [31, 11, -29.3]]) { lampion(st.b, xf(x, y, z), 1.7); st.light(x, y, z, { size: 3.4, pool: 0 }); }
    yield; yield* rocks(st, [() => stackGeo(3.2, 17, 3, { waist: 0.35 }).translate(-52, 0, -31), () => stackGeo(2.2, 10, 6).translate(-56, 0, -24), () => stackGeo(2.8, 14, 9, { waist: 0.35 }).translate(53, 0, -26), () => boulders([[56, 0, -20, 1.6, 1], [44, 0.1, 18, 1.6, 3], [40, 0.1, 27, 1.1, 4], [-20, 0, 48, 1.3, 5]])]);
  },
  *jumeaux(st) {
    // on one hill, beside the wishing oak, a white mill: its four long sails turn slowly, and never behind the two towers
    const y = st.H(23.4, -15.6), M = at(23.4, y - 0.15, -15.6, 0.62); st.keep(23.4, -15.6, 3.6); mill(st.b, M, [20, 32, 48][st.level]); st.light(24.7, y + 1.4, -14.1, { size: 3, pool: 2.4 });
    yield; const sg = new THREE.Group(), sb = new Site('jumeaux', sg, st.W, st.level); sb.b.add(G.cyl(0.24, 0.24, 0.22, 18).translate(0, -0.11, 0).rotateX(Math.PI / 2), '#3f4142', xf(0, 0, 0.02), 'iron'); sb.b.add(G.sph(0.09, 14, 10), PAL.brass, xf(0, 0, 0.16), 'brass'); for (let i = 0; i < 4; i++) { const m = new THREE.Matrix4().makeRotationZ(i * Math.PI / 2); vane(sb.b, m); const n = 10, P = (u, v) => V(0.05 + u * 1.05 * (1 - Math.pow(Math.abs(v * 2 - 1), 8)), 1.1 + v * 4.3, 0.02 + u * (0.34 - v * 0.3)).applyMatrix4(m), N = v => V(-(0.34 - v * 0.3), 0, 1.05).normalize().applyMatrix4(m), c = C('#fffaf0'); for (let j = 0; j < n; j++) for (const [a, b] of [[0, j], [1, j], [1, j + 1], [0, j], [1, j + 1], [0, j + 1]]) sb.s.v(P(a, b / n), N(b / n), c, 0.05 * a); } sb.finish(); const e = V(0, 5.95, 1.42).applyMatrix4(M); sg.position.copy(e); sg.rotation.set(0, 0.62, 0); st.land.add(sg); st.W.ups.push((dt, t) => { sg.rotation.z -= dt * (0.22 + 0.10 * Math.sin(t * 0.21)); });
    // the wishing oak and its paper lanterns
    yield; { const h = st.H(28, -25); st.tree('oak', 28, h - 0.2, -25, 2.1, 1); st.keep(28, -25, 4.6); for (let i = 0; i < 8; i++) { const a = i * 2.4, r = 1.5 + (i % 3) * 0.7, x = 28 + Math.cos(a) * r, z = -25 + Math.sin(a) * r, yy = h + 2.9 + (i % 4) * 0.5; st.add(G.cyl(0.01, 0.01, 1.4, 4), CABLE, xf(x, yy, z), null, 'plaster'); lampion(st.b, xf(x, yy - 0.1, z), 0.95); st.light(x, yy, z, { size: 2, pool: i % 4 ? 0 : 3, ground: h }); } st.wonder = { oak: [28, h + 7, -25] }; }
    yield; st.pond(-28.8, 13.8, 4.1, 1.7, '#62b3bd'); st.stream(0, { speed: 0.8 }); st.jetty(17.8, 48.6, 0.55, 10, { tee: 4.5 }); st.boat(27, 56.5, 0.7, 'sail'); st.boat(19.6, 56, 0.4, 'row'); st.person(19, 53, 0.6, '#b7c7a0', { hat: 'straw', lantern: false }, 1.12);
    yield; yield* rocks(st, [() => boulders([[-48, 0, -4, 1.6, 1], [-46, 0.1, 10, 1.2, 2], [44, 0, 26, 1.3, 3], [-37, 0, -43, 1.9, 4], [-33, 0, -46, 1.2, 5]]), () => stackGeo(2, 7, 4).translate(-41, 0, -42)]);
  },
  *genesis(st) {
    // turquoise basins that pour into one another
    const P = st.G.S.ponds; P.forEach(([x, z, r, y], i) => { st.pond(x, z, r, y, ['#6accc6', '#76d2ca', '#84d8d0'][i % 3]); if (i % 3 === 0) { const p = st.world(x, y, z); st.W.motes.push({ kind: 'steam', x: p.x, y, z: p.z, r: r * 0.8, n: 4, h: 3, color: '#ffffff' }); } }); for (let i = 0; i < 5; i++) { const a = P[i], b = P[i + 1], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz); st.fall(a[0] + dx / l * a[2] * 0.96, a[3] + 0.12, a[1] + dz / l * a[2] * 0.96, b[3], 1.15, dx, dz, { out: Math.min(1.5, l * 0.16) }); }
    // the fall with a rainbow
    yield; st.stream(0, { speed: 1.2, col: '#7fd0d0' }); { const q = st.G.streams[0], i = q.q.length - 1; let e = null; for (let j = 0; j <= i; j++) { const y = st.H(q.q[j][0], q.q[j][1]); if (y > 5) e = [q.q[j][0], y, q.q[j][1], j]; } if (e) { const n = q.q[Math.min(i, e[3] + 2)], dx = n[0] - e[0], dz = n[1] - e[2]; st.fall(e[0], e[1] + 0.9, e[2], 0, 2.6, dx, dz, { out: 3.2 }); st.wonder = { rainbow: [e[0] + dx * 1.6, 7, e[2] + dz * 1.6], dir: Math.atan2(dx, dz) }; } }
    yield; st.jetty(-2.4, 43, -0.15, 9, { tee: 4 }); st.boat(-8, 49.5, -0.3, 'row');
    yield; st.keep(39, -3, 6); yield* rocks(st, [() => archGeo([[37.8, -5, -3, 4.4], [38.8, 3, -3.2, 4.1], [42, 11.8, -3.8, 3], [49.5, 17.5, -4.4, 2.5], [57.5, 12, -5, 2.4], [60.8, 4, -5.4, 2.7], [61.4, -4, -5.5, 3.6]], 6), () => stackGeo(2.6, 11, 7).translate(-50, 0, -20), () => stackGeo(1.8, 6, 2).translate(-52, 0, -13), () => boulders([[-24, 0, -52, 1.8, 1], [40, 0.1, 30, 1.4, 2], [37, 0, 34, 1, 3], [-46, 0.1, 22, 1.4, 4]])]);
  },
  *pali(st) {
    // the pond of the old carp under one thin bridge
    st.pond(28, 3, 7.4, 4, '#69b3b6'); st.pond(-25, 8, 3, 4.1, '#5f9f96'); st.stream(0, { speed: 0.9 }); st.stream(1, { speed: 0.8 }); st.bridge(28, 3, 1.05, 15.6, { rise: 1.7, y: 4.35, w: 1.7 }); for (let i = 0; i < 7; i++) st.add(G.rock(0.45 + (i % 3) * 0.2, i + 3), ['#e6dfd5', '#d5ccc1'][i % 2], xf(28 + Math.cos(i * 0.92 + 0.3) * 7.9, 4, 3 + Math.sin(i * 0.92 + 0.3) * 7.9)); st.koi = [28, 3, 5.2, 4.03];
    // the gate that stands in the sea, pale stone and light oak
    yield; { const M = at(-43, 0.6, 27, 0.9, 3.3); st.keep(-43, 27, 4); torii(st.b, M); st.wonder = { torii: [-43, 4, 27] }; }
    yield; st.jetty(10.6, 38, 0.3, 9, { tee: 4 }); st.boat(16.4, 44, 0.5, 'row'); { const p = st.world(0, 0, 0); st.W.motes.push({ kind: 'petal', x: p.x, y: 2, z: p.z, r: 42, n: 46, h: 13, color: '#fbe3e8' }); }
    yield; yield* rocks(st, [() => archGeo([[-18.5, 6, -29, 4], [-22, 13, -33, 2.8], [-28.5, 15, -39.5, 2.3], [-34.5, 10, -45.5, 2.3], [-36.5, 3, -47.5, 2.6], [-37, -4, -48, 3.2]], 7), () => boulders([[-46, 0, -4, 1.4, 1], [-48, 0, 6, 1, 2], [44, 0.1, 26, 1.5, 3], [41, 0, -34, 1.5, 4], [26, 0, 42, 1.2, 6]]), () => stackGeo(1.7, 6, 3).translate(47, 0, -14)]);
  },
  *observatoire(st) {
    // three white houses above a small harbour, a beacon at the end of the bay
    st.house(42, 48, -2.6, 1.1).house(54, 38, -2.1, 1.2).house(61, 25, -1.6, 1.05); st.jetty(61, 38.6, 1.05, 14, { tee: 8, w: 2.3 }); st.boat(72.5, 39.6, 0.4, 'sail'); st.boat(66, 47.4, 1, 'row'); st.person(70, 43.8, 1.1, '#9fb6cf', { hat: 'straw', lantern: false }, 1.12); st.beacon(82, 40.4, 1.5);
    // cascades on the western side
    yield; st.stream(0, { speed: 1.4, steep: true }); for (const [x, z, r, y] of st.G.S.ponds) st.pond(x, z, r, y, '#62b0bf'); { const p = st.G.S.ponds; for (let i = 0; i < 2; i++) { const a = p[i], b = p[i + 1], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz), ex = a[0] + dx / l * a[2] * 1.05, ez = a[1] + dz / l * a[2] * 1.05; st.fall(ex, a[3] + 0.15, ez, Math.max(b[3], st.H(ex + dx / l * 3, ez + dz / l * 3) - 0.3), 1.8, dx, dz, { out: 2.4 }); } }
    // the swallows' tunnel: pale crystals under the mountain
    yield; const C2 = st.G.S.canyon; for (let i = 0; i < 9; i++) { const u = 2.2 + i * 0.4, q = Math.floor(u), f = u - q, x = lerp(C2[q][0], C2[q + 1][0], f), z = lerp(C2[q][1], C2[q + 1][1], f), dx = C2[q + 1][0] - C2[q][0], dz = C2[q + 1][1] - C2[q][1], l = Math.hypot(dx, dz), s = i % 2 ? 1 : -1, px = x - dz / l * 7.3 * s, pz = z + dx / l * 7.3 * s; crystals(st, px, pz, 4, '#9cc3e8', '#e4f2ff', 1.7, 0.1); st.light(px, 2, pz, { size: 7, pool: 0, color: '#a9cdf5' }); } st.wonder = { tunnel: [-2, 5, -56.5] };
    yield; yield* rocks(st, [() => archGeo([[-54, -3, 27.5, 6.5], [-57.5, 7, 29, 4.7], [-63, 15, 31.5, 3.5], [-73.5, 17.5, 33.5, 2.9], [-82, 10, 34.5, 2.8], [-84.5, 2, 35, 3.2], [-85, -5, 35, 4.2]], 11), () => stackGeo(3, 13, 21).translate(-74, 0, -60), () => stackGeo(2.1, 8, 22).translate(-79, 0, -54), () => stackGeo(2.6, 11, 23, { waist: 0.35 }).translate(80, 0, -36), () => boulders([[-20, 0, 82, 1.8, 1], [28, 0.1, 68, 1.8, 3], [74, 0, 10, 2, 4], [-78, 0, 10, 1.6, 6], [60, 0, -56, 2.2, 7]])]);
  },
};

/** what floats in the air of each island, in small numbers: [kind, number, colours, places it starts from, spread, height] */
const AIR = {
  phares: [['firefly', 12, '#fdf3c4', 4, 7, 3]], ancre: [['firefly', 14, '#fdf3c4', 4, 7, 3]], fourches: [['petal', 26, ['#f3dcae', '#f0cfa0'], 4, 11, 11], ['firefly', 14, '#fdf3c4', 5, 7, 3]], jumeaux: [['firefly', 26, '#fdf3c4', 6, 8, 3]],
  genesis: [['firefly', 22, '#dcfff2', 6, 8, 4]], pali: [['firefly', 18, '#fdf3c4', 5, 7, 3]], observatoire: [['firefly', 40, '#fdf3c4', 9, 9, 3]],
};
export function* furnishing(k, isle, W, level) {
  const st = new Site(k, isle.land, W, level), S = st.G.S; isle.site = st; yield* PLACES[k](st); yield 'air';
  for (const [kind, n, color, m, r, h] of AIR[k] || []) { let c = 0, tries = 300; while (c < m && tries--) { const a = st.R() * TAU, q = lerp(S.plaza + 9, S.R * 0.95, st.R()), x = Math.sin(a) * q, z = Math.cos(a) * q, y = st.H(x, z); if (y < 1.6) continue; const p = st.world(x, y, z); W.motes.push({ kind, x: p.x, y: y + 0.4, z: p.z, r, n: Math.round(n / m), h, color, s: kind === 'petal' ? 0.11 : 0 }); c++; } }
  yield* st.finishing(); yield* planting(k, isle, W, level, { occ: st.occ });
}
export { Site, crystals, rocks, leafMat };
