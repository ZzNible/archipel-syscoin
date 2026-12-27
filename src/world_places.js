// The composition of each island around its lesson: stone, water, trees, and at most two well drawn things, far from the plaza.
// Whatever stood there without a role is gone: the eye must find the monument, then the horizon.
// Coordinates are those of the stage (x right, z towards the arriving boat); y is measured from the sea.
import * as THREE from 'three';
import { PAL, xf } from './core/kit.js';
import { clamp, lerp, smooth, noise2 } from './core/noise.js';
import { Site, G, at, lathe, prism, WOOD, STONE, WHITE, CABLE } from './world_build.js';
import { archGeo, stackGeo, boulders, mergeRocks, paintOf } from './world_terrain.js';
import { CRATER } from './world_shape.js';
import { lavaMat, leafMat } from './world_mat.js';
import { plant } from './world_flora.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z), C = h => new THREE.Color(h), TAU = Math.PI * 2;
/** arches, stacks and pebbles of one island in one mesh. A few polished stones sit around the feet of every arch, on the ground or in the water */
const rocks = (st, list, k = st.k) => {
  for (const g of list) if (g?.userData.feet) { const q = new THREE.Mesh(g, paintOf(k, 0)); st.land.updateWorldMatrix(true, false); q.matrixWorld.copy(st.land.matrixWorld); q.updateWorldMatrix = q.updateMatrixWorld = () => {}; st.W.hard.push(q); }
  const fall = []; for (const g of list) (g?.userData.feet || []).forEach(([x, , z, w], f, F) => { const to = Math.atan2(F[1 - f][2] - z, F[1 - f][0] - x); for (let i = 0; i < 4; i++) { const a = to + 1.1 + i * 1.25, s = w * [0.4, 0.22, 0.34, 0.18][i], q = w * (1 + (i % 3) * 0.14), u = x + Math.cos(a) * q, v = z + Math.sin(a) * q; if (st.H(u, v) < 9) fall.push([u, Math.max(-0.4, st.H(u, v)) - s * 0.12, v, s, i + 3]); } });
  if (fall.length) list.push(boulders(fall)); const m = new THREE.Mesh(mergeRocks(list), paintOf(k, st.level ? 1 : 0)); m.castShadow = m.receiveShadow = true; m.name = 'arch'; st.land.add(m); return m; };
/** a disc or ribbon of molten rock */
function lava(st, discs, ribbons) { const p = [], f = [], ix = []; for (const [x, y, z, r] of discs) { const o = p.length / 3, n = 40; p.push(x, y, z); f.push(0, 0, 0, 1); for (let i = 0; i < n; i++) { const a = i / n * TAU; p.push(x + Math.sin(a) * r, y, z + Math.cos(a) * r); f.push(0, 1, 0, 1); ix.push(o, o + 1 + i, o + 1 + (i + 1) % n); } } for (const [pts, w] of ribbons) { let L = 0; const o = p.length / 3; pts.forEach((q, i) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], dx = b[0] - a[0], dz = b[2] - a[2], l = Math.hypot(dx, dz) || 1; if (i) L += Math.hypot(q[0] - pts[i - 1][0], q[1] - pts[i - 1][1], q[2] - pts[i - 1][2]); for (let j = 0; j <= 4; j++) { const v = j / 2 - 1; p.push(q[0] - dz / l * v * w, q[1], q[2] + dx / l * v * w); f.push(L, j / 4, 1, 1); if (i && j) { const e = o + i * 5 + j, g = e - 5; ix.push(g - 1, e - 1, g, g, e - 1, e); } } }); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('aF', new THREE.Float32BufferAttribute(f, 4)); g.setIndex(ix); const m = new THREE.Mesh(g, lavaMat()); m.name = 'lava'; st.land.add(m); return m; }
/** a group of tall crystals, six soft sides each, pale and lit from inside, more at night */
function crystals(st, x, z, n, c0, c1, s = 1, y = null) { for (let i = 0; i < n; i++) { const a = i * 2.4, r = i ? 0.4 * s * Math.sqrt(i) : 0, u = x + Math.cos(a) * r, w = z + Math.sin(a) * r, h = s * (i ? 0.8 + st.R() * 0.7 : 2), g = prism(h * 0.17, h, 0.3), y0 = (y ?? st.y(u, w)) - h * 0.08, a0 = C(c0).lerp(C('#ffffff'), 0.35), a1 = C(c1).lerp(C('#ffffff'), 0.5), t = clamp(i ? 0.24 : 0.05); st.s.add(g, (px, py) => a0.clone().lerp(a1, clamp((py - y0) / h)), xf(u, y0, w, Math.sin(a) * t, a, -Math.cos(a) * t), 0, 0.45); } return st; }

const PLACES = {
  forge(st) {
    // the heart of the volcano and the thin river of fire that reaches the sea, behind the mountain
    const S = st.G.streams[0], bed = S.q.map((q, i) => [q[0], Math.max(-0.4, S.y[i] - S.dig + 0.75), q[1]]); const [cx, cz, cy] = CRATER; lava(st, [[cx, cy, cz, 6.2]], [[bed, 1.7]]); st.W.lamps.push([...st.world(cx, cy + 3, cz).toArray(), 22, '#ffb489']); st.W.pools.push([st.world(cx, cy + 0.4, cz), V(0, 1, 0), 9, '#ff9a62']); for (let i = 3; i < bed.length; i += 4) st.W.pools.push([st.world(bed[i][0], Math.max(0.2, bed[i][1]) + 0.6, bed[i][2]), V(0, 1, 0), 4.5, '#ff9a62']);
    st.smoke(cx, cy + 7, cz, 3.6); const e = st.world(-50, 0, -55); st.W.motes.push({ kind: 'steam', x: e.x, y: 0, z: e.z, r: 5, n: 14, h: 12, color: '#fffaf4' });
    // three warm springs that pour into one another
    for (const [x, z, r, y] of st.G.S.ponds) { st.pond(x, z, r, y, '#6fc7c4'); const p = st.world(x, y, z); st.W.motes.push({ kind: 'steam', x: p.x, y, z: p.z, r: r * 0.8, n: 5, h: 4, color: '#fffaf4' }); } st.fall(-28.9, 8.35, -3.8, 6.3, 0.9, -0.7, 0.7, { out: 0.5 }); st.fall(-33.5, 6.25, 1.9, 3.75, 0.9, -0.6, 0.8, { out: 0.6 });
    // the stone organ: six-sided columns that walk into the sea, lower and lower
    for (let i = 0; i < 108; i++) { const k = i / 108, row = i % 6 - 2.5, o = Math.floor(i / 6) % 2, x = 31 + k * 24 + o * 0.5, z = -10 - (x - 32) * 0.24 + row * 1.32 + o * 0.66, h = Math.max(0.35, 2.9 * smooth(1.06, 0.1, k) * (1 - (row / 3.4) ** 2 * 0.7) + noise2(i * 1.7, 3) * 0.55), y0 = Math.max(-1.6, st.H(x, z) - 1); st.add(prism(0.77, h + 1.4), (px, py) => C('#d3c8bd').lerp(C('#efe8dc'), clamp((py - y0) / (h + 1.4)) ** 1.5), xf(x, y0, z, 0, (i % 5) * 0.03), null, 'plaster'); } st.keep(33, -10, 5).keep(40, -11, 5).keep(48, -12, 5);
    rocks(st, [archGeo([[35.5, -3, -43, 6.5], [38.5, 7, -47, 4.7], [42.5, 14.5, -51, 3.5], [49, 18.5, -55, 2.7], [56, 14, -58, 2.6], [59, 4, -59.5, 3], [59.5, -4, -60, 4.2]], 4), stackGeo(2.6, 9, 12).translate(-62, 0, 12), boulders([[33, 0.1, 32, 1.7, 4], [36, 0, 35, 1.1, 5], [-45, 0.2, 14, 1.8, 6], [55, 0, -8, 1.4, 9]])]);
  },
  phares(st) {
    // the smallest lighthouse in the world, and its cat
    const lx = -57.5, lz = -7.5, ly = st.y(lx, lz); st.beacon(lx, lz, 0.95); st.cat(lx + 1.05, ly + 0.42, lz + 0.5, 0.9, '#efc9a4', 1.35); st.wonder = { cat: [lx, ly + 3, lz] };
    // the wreck that became a garden: only its bleached ribs are left
    const M = new THREE.Matrix4().compose(V(47, 0.4, -12.5), new THREE.Quaternion().setFromEuler(new THREE.Euler(0.12, 0.9, 0.42)), V(1, 1, 1)), W = k => 2.6 * Math.sqrt(Math.max(0.05, 1 - Math.pow(Math.abs(k), 2.6))), oak = '#dcc9ac'; for (let i = 0; i < 9; i++) { const k = (i - 4) / 4, w = W(k), h = 2.4 + k * k * 1.1; for (const s of [-1, 1]) st.add(G.tube([V(0, -1.6, k * 7), V(s * w * 0.75, -1.0, k * 7), V(s * w, h * 0.4, k * 7), V(s * w * 1.02, h * (i % 3 === 1 && s > 0 ? 0.8 : 1), k * 7)], 0.13, 14, 9), oak, xf(), M, 'wood'); }
    for (const [s, y0] of [[-1, 0.3], [-1, 1.3], [1, 0.3]]) st.add(G.tube([-0.98, -0.6, -0.2, 0.2, 0.6, 0.98].map(k => V(s * W(k) * (0.99 + y0 * 0.015), y0 + k * k * 0.5, k * 7)), 0.09, 30, 8), oak, xf(), M, 'wood'); st.add(G.tube([V(0, 0.4, -7.6), V(0, -1.6, -5.6), V(0, -1.75, 0), V(0, -1.6, 5.8), V(0, 0.9, 8)], 0.17, 30, 9), oak, xf(), M, 'wood'); st.add(G.cyl(0.12, 0.22, 6.4, 16), oak, xf(0, -1.2, 1, 0.1, 0, 0.1), M, 'wood');
    st.tree('windpine', 0.2, 0.2, -2.4, 0.85, 1, M).tree('windpine', -0.4, 0.4, 3.4, 0.62, 3, M).tree('bush', 0.5, 0.1, 1, 0.9, 0, M).tree('bush', -0.6, 0.1, -4.6, 0.8, 2, M); st.keep(47, -12.5, 7);
    for (const [x, z, r, y] of st.G.S.ponds) st.pond(x, z, r, y, '#63c0c6'); st.jetty(43, 6.2, 0.15, 10, { tee: 4.5 }); st.boat(39.4, 15.4, 0.2, 'sail'); st.boat(47.6, 12.6, 0.2, 'row'); st.person(43.2, 13.6, 0.2, '#e8c39a', { hat: 'straw', lantern: false }, 1.12);
    rocks(st, [archGeo([[25.5, 5, -22, 4.6], [30, 13.5, -26, 3.1], [37, 15.5, -32, 2.5], [43.5, 11, -37.5, 2.4], [46, 3, -40, 2.7], [46.5, -5, -40.5, 3.6]], 9), boulders([[-52, 0, 24, 1.2, 1], [56, 0.1, 0, 1.3, 3], [40, 0.1, 36, 1.2, 4], [21, 0.2, 40, 1.6, 5], [24, 0, 43, 1, 6]])]);
  },
  ancre(st) {
    // a white chapel on the western cliff, one house below it
    const x = -32, z = -4, y = st.low(x, z, 2) + 0.35, M = at(x, y, z, 1.25); st.keep(x, z, 5); const wall = (g, m, k = 'plaster', c = WHITE) => st.add(g, c, m, M, k);
    wall(G.rbox(4.2, 0.9, 5.6, 0.1), xf(0, -0.4, 0), 'stone', STONE); wall(G.rbox(3.3, 2.7, 4.6, 0.14), xf(0, 1.3, 0)); { const s = new THREE.Shape(); s.moveTo(-1.62, 0); s.absarc(0, 0, 1.62, Math.PI, 0, true); s.closePath(); wall(new THREE.ExtrudeGeometry(s, { depth: 4.44, bevelEnabled: true, bevelSize: 0.07, bevelThickness: 0.07, bevelSegments: 3, curveSegments: 24 }).translate(0, 0, -2.22).scale(1, 0.62, 1), xf(0, 2.58, 0)); } wall(G.dome(1.15, 32, 14), xf(0, 1.6, -2.3)); wall(G.cyl(1.15, 1.15, 1.7, 32), xf(0, -0.1, -2.3));
    const tw = [1.55, 1.35]; wall(G.rbox(1.3, 5.1, 1.3, 0.1), xf(tw[0], 2.4, tw[1])); for (const a of [-1, 1]) for (const b of [-1, 1]) wall(G.cyl(0.11, 0.11, 1.05, 16), xf(tw[0] + a * 0.46, 4.94, tw[1] + b * 0.46)); wall(G.rbox(1.34, 0.16, 1.34, 0.06), xf(tw[0], 6.05, tw[1])); wall(G.dome(0.6, 32, 12), xf(tw[0], 6.12, tw[1]), 'plaster', PAL.roofB); st.add(lathe([[0.3, 0], [0.24, 0.05], [0.18, 0.2], [0.14, 0.36], [0.05, 0.44], [0, 0.45]], 24), PAL.brass, xf(tw[0], 5.2, tw[1]), M, 'brass');
    st.add(G.rbox(0.86, 1.62, 0.09, 0.04), WOOD, xf(-0.2, 0.75, 2.3), M, 'wood'); st.glow(new THREE.CircleGeometry(0.34, 28), PAL.lamp, xf(-0.2, 2.6, 2.375), 1.05, M); { const q = V(-0.2, 1.6, 3.4).applyMatrix4(M); st.light(q.x, q.y, q.z, { size: 3, pool: 2.4 }); } st.house(-29, 10, 2.1, 1.05);
    st.jetty(-33.5, 38.6, -1.1, 9, { tee: 4 }); st.boat(-41.4, 38, 0.3, 'sail'); st.boat(-36, 45, 2, 'row'); st.person(-36.5, 40.4, -0.8, '#9fb6cf', { hat: 'straw', lantern: false }, 1.12);
    /* the rock arch stands in the cove on the right: behind the lesson there is only the sea */ rocks(st, [archGeo([[34.5, -5, -19.3, 6.4], [35.5, 5, -18.9, 5.6], [40.2, 15, -18.5, 4.6], [46.1, 21.5, -18.1, 3.7], [53.3, 21.5, -17.2, 2.9], [59.1, 14, -16.8, 2.6], [61.4, 4, -16.9, 3], [62, -4, -17.2, 4]], 2), stackGeo(2.2, 12, 5).translate(-43, 0, -31), stackGeo(1.5, 6.5, 8).translate(-46, 0, -25), boulders([[40, 0.1, 6, 1.5, 2], [42, 0, 1, 1, 3], [30, 0.1, 32, 1.4, 4]])]); { let x = -30; while (x > -44 && !(st.H(x - 1.2, -14) < st.H(x, -14) - 3)) x -= 0.5; const h = st.H(x, -14); if (h > 4) st.fall(x - 0.3, h + 0.1, -14, 0, 1.1, -1, -0.1, { out: 1.4 }); }
  },
  fourches(st) {
    // the canyon: a hanging bridge and two falls that disappear between the walls
    const top = (x, z0, z1) => { let b = [x, -9, z0]; for (let i = 0; i <= 20; i++) { const z = lerp(z0, z1, i / 20), y = st.H(x, z); if (y > b[1]) b = [x, y, z]; } return b; }; /* between the high walls, left of the window that stays open behind the lesson */ const edge = (x, dir) => { let zc = -31.8; for (let i = 0; i < 26; i++) { const z = zc + dir * i * 0.4; if (st.H(x, z) > 9) return [x, st.H(x, z + dir * 0.7) + 0.35, z + dir * 0.7]; } return top(x, zc, zc + dir * 10); };
    const A = edge(-24, 1), B = edge(-26, -1); st.hanging(A, B, 1.5); st.keep(A[0], A[2], 2).keep(B[0], B[2], 2); st.wonder = { canyon: [-22, 7, -32.5] };
    for (const [x, dir, w] of [[12, -1, 2], [-20, 1, 1.5]]) { const zc = x < 0 ? -33 : -32; let e = null; for (let i = 0; i < 30; i++) { const z = zc + dir * i * 0.35, h = st.H(x, z); if (h > 8 && st.H(x, z + dir * 0.6) - h < 1.2) { e = [x, h, z]; break; } } if (e) st.fall(x, e[1] + 0.1, e[2] - dir * 0.1, 0, w, 0, -dir, { out: 1.7 }); }
    // paper lanterns between the walls, for whoever flies through
    for (const [x, y, z] of [[-31, 10, -29.4], [-20.5, 9.4, -32.4], [31, 11, -29.3]]) { st.glow(G.sph(0.26, 18, 12), PAL.lamp, xf(x, y, z, 0, 0, 0, 1, 1.25, 1), 1.5); st.light(x, y, z, { size: 3.4, pool: 0 }); }
    rocks(st, [stackGeo(3.2, 17, 3, { waist: 0.35 }).translate(-52, 0, -31), stackGeo(2.2, 10, 6).translate(-56, 0, -24), stackGeo(2.8, 14, 9, { waist: 0.35 }).translate(53, 0, -26), boulders([[56, 0, -20, 1.6, 1], [44, 0.1, 18, 1.6, 3], [40, 0.1, 27, 1.1, 4], [-20, 0, 48, 1.3, 5]])]);
  },
  jumeaux(st) {
    // on one hill a white mill, its four long sails turn slowly
    const y = st.H(-25, -27), M = at(-25, y, -27, 0.75); st.keep(-25, -27, 3.4); st.add(lathe([[2.1, -0.7], [2.06, 0.1], [1.98, 0.2], [1.7, 0.24], [1.62, 0.6], [1.4, 2.4], [1.2, 4.4], [1.12, 5.4], [1.16, 5.52], [1.24, 5.58], [1.24, 5.66], [0, 5.66]], 48), WHITE, xf(), M, 'plaster'); st.add(lathe([[1.2, 0], [1.22, 0.06], [1.12, 0.5], [0.82, 1.0], [0.4, 1.32], [0.07, 1.42], [0.05, 1.7], [0, 1.74]], 48), PAL.roofB, xf(0, 5.64, 0), M, 'plaster');
    st.add(G.rbox(0.84, 1.5, 0.16, 0.05), WOOD, xf(0, 0.86, 1.6, -0.09), M, 'wood'); for (const [h, r] of [[2.7, 1.39], [4.3, 1.225]]) st.glow(G.rbox(0.36, 0.5, 0.08, 0.03), PAL.lamp, xf(0, h, r, -0.1), 1.05, M); st.add(G.cyl(0.11, 0.14, 1.3, 16).rotateX(Math.PI / 2), WOOD, xf(0, 5.95, 0.75), M, 'wood'); st.light(-23.6, y + 1.4, -25.6, { size: 3, pool: 2.4 });
    const sg = new THREE.Group(), sb = new Site('jumeaux', sg, st.W, st.level); sb.b.add(G.sph(0.2, 18, 12), PAL.brass, xf(0, 0, 0.1), 'brass'); for (let i = 0; i < 4; i++) { const m = new THREE.Matrix4().makeRotationZ(i * Math.PI / 2); sb.b.add(G.cyl(0.03, 0.07, 5.6, 10), WOOD, m, 'wood'); const n = 10, P = (u, v) => V(0.05 + u * 1.05 * (1 - Math.pow(Math.abs(v * 2 - 1), 8)), 1.1 + v * 4.3, 0.02 + u * (0.34 - v * 0.3)).applyMatrix4(m), N = v => V(-(0.34 - v * 0.3), 0, 1.05).normalize().applyMatrix4(m), c = C('#fffaf0'); for (let j = 0; j < n; j++) for (const [a, b] of [[0, j], [1, j], [1, j + 1], [0, j], [1, j + 1], [0, j + 1]]) sb.s.v(P(a, b / n), N(b / n), c, 0.05 * a); } sb.finish(); const e = V(0, 5.95, 1.42).applyMatrix4(M); sg.position.copy(e); sg.rotation.set(0, 0.75, 0); st.land.add(sg); st.W.ups.push((dt, t) => { sg.rotation.z -= dt * (0.22 + 0.10 * Math.sin(t * 0.21)); });
    // on the other hill the wishing oak and its paper lanterns
    { const h = st.H(28, -25); st.tree('oak', 28, h - 0.2, -25, 2.1, 1); st.keep(28, -25, 4.6); for (let i = 0; i < 8; i++) { const a = i * 2.4, r = 1.5 + (i % 3) * 0.7, x = 28 + Math.cos(a) * r, z = -25 + Math.sin(a) * r, yy = h + 2.9 + (i % 4) * 0.5; st.add(G.cyl(0.01, 0.01, 1.4, 4), CABLE, xf(x, yy, z), null, 'plaster'); st.glow(G.sph(0.15, 14, 10), PAL.lamp, xf(x, yy, z, 0, 0, 0, 1, 1.25, 1), 1.5); st.light(x, yy, z, { size: 2, pool: i % 4 ? 0 : 3, ground: h }); } st.wonder = { oak: [28, h + 7, -25] }; }
    st.pond(-28.8, 13.8, 4.1, 1.7, '#62b3bd'); st.stream(0, { speed: 0.8 }); st.jetty(17.8, 48.6, 0.55, 10, { tee: 4.5 }); st.boat(27, 56.5, 0.7, 'sail'); st.boat(19.6, 56, 0.4, 'row'); st.person(19, 53, 0.6, '#b7c7a0', { hat: 'straw', lantern: false }, 1.12);
    rocks(st, [boulders([[-48, 0, -4, 1.6, 1], [-46, 0.1, 10, 1.2, 2], [44, 0, 26, 1.3, 3], [-37, 0, -43, 1.9, 4], [-33, 0, -46, 1.2, 5]]), stackGeo(2, 7, 4).translate(-41, 0, -42)]);
  },
  genesis(st) {
    // turquoise basins that pour into one another
    const P = st.G.S.ponds; P.forEach(([x, z, r, y], i) => { st.pond(x, z, r, y, ['#6accc6', '#76d2ca', '#84d8d0'][i % 3]); if (i % 3 === 0) { const p = st.world(x, y, z); st.W.motes.push({ kind: 'steam', x: p.x, y, z: p.z, r: r * 0.8, n: 4, h: 3, color: '#ffffff' }); } }); for (let i = 0; i < 5; i++) { const a = P[i], b = P[i + 1], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz); st.fall(a[0] + dx / l * a[2] * 0.96, a[3] + 0.12, a[1] + dz / l * a[2] * 0.96, b[3], 1.15, dx, dz, { out: Math.min(1.5, l * 0.16) }); }
    // the fall with a rainbow
    st.stream(0, { speed: 1.2, col: '#7fd0d0' }); { const q = st.G.streams[0], i = q.q.length - 1; let e = null; for (let j = 0; j <= i; j++) { const y = st.H(q.q[j][0], q.q[j][1]); if (y > 5) e = [q.q[j][0], y, q.q[j][1], j]; } if (e) { const n = q.q[Math.min(i, e[3] + 2)], dx = n[0] - e[0], dz = n[1] - e[2]; st.fall(e[0], e[1] + 0.9, e[2], 0, 2.6, dx, dz, { out: 3.2 }); st.wonder = { rainbow: [e[0] + dx * 1.6, 7, e[2] + dz * 1.6], dir: Math.atan2(dx, dz) }; } }
    st.jetty(-2.4, 43, -0.15, 9, { tee: 4 }); st.boat(-8, 49.5, -0.3, 'row');
    st.keep(39, -3, 6); rocks(st, [archGeo([[37.8, -5, -3, 4.4], [38.8, 3, -3.2, 4.1], [42, 11.8, -3.8, 3], [49.5, 17.5, -4.4, 2.5], [57.5, 12, -5, 2.4], [60.8, 4, -5.4, 2.7], [61.4, -4, -5.5, 3.6]], 6), stackGeo(2.6, 11, 7).translate(-50, 0, -20), stackGeo(1.8, 6, 2).translate(-52, 0, -13), boulders([[-24, 0, -52, 1.8, 1], [40, 0.1, 30, 1.4, 2], [37, 0, 34, 1, 3], [-46, 0.1, 22, 1.4, 4]])]);
  },
  pali(st) {
    // the pond of the old carp under one thin bridge
    st.pond(28, 3, 7.4, 4, '#69b3b6'); st.stream(0, { speed: 0.9 }); st.stream(1, { speed: 0.8 }); st.bridge(28, 3, 1.05, 15.6, { rise: 1.7, y: 4.35, w: 1.7 }); for (let i = 0; i < 7; i++) st.add(G.rock(0.45 + (i % 3) * 0.2, i + 3), ['#e6dfd5', '#d5ccc1'][i % 2], xf(28 + Math.cos(i * 0.92 + 0.3) * 7.9, 4, 3 + Math.sin(i * 0.92 + 0.3) * 7.9)); st.koi = [28, 3, 5.2, 4.03];
    // the gate that stands in the sea, pale stone and light oak
    { const M = at(-43, 0.6, 27, 0.9, 3.3); st.keep(-43, 27, 4); for (const a of [-1, 1]) { st.add(lathe([[0.36, -1.5], [0.36, -0.2], [0.33, -0.1], [0.25, -0.06], [0.22, 1.6], [0.205, 4.0], [0, 4.0]], 32), WHITE, xf(a * 2, 0, 0, 0, 0, a * 0.035), M, 'plaster'); } st.add(G.rbox(5.1, 0.3, 0.3, 0.05), WHITE, xf(0, 3.12, 0), M, 'plaster');
      const top = (w, h, d, y, up) => { const g = new THREE.BoxGeometry(w, h, d, 32, 1, 1), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) + Math.pow(Math.abs(p.getX(i)) / (w / 2), 2.4) * up); g.computeVertexNormals(); st.add(g, WOOD, xf(0, y, 0), M, 'wood'); }; top(6.3, 0.26, 0.42, 3.98, 0.4); top(6.7, 0.14, 0.6, 4.2, 0.44); st.add(G.rbox(0.42, 0.62, 0.14, 0.04), WHITE, xf(0, 3.56, 0), M, 'plaster'); st.wonder = { torii: [-43, 4, 27] }; }
    st.jetty(10.6, 38, 0.3, 9, { tee: 4 }); st.boat(16.4, 44, 0.5, 'row'); { const p = st.world(0, 0, 0); st.W.motes.push({ kind: 'petal', x: p.x, y: 2, z: p.z, r: 42, n: 46, h: 13, color: '#fbe3e8' }); }
    rocks(st, [archGeo([[-18.5, 6, -29, 4], [-22, 13, -33, 2.8], [-28.5, 15, -39.5, 2.3], [-34.5, 10, -45.5, 2.3], [-36.5, 3, -47.5, 2.6], [-37, -4, -48, 3.2]], 7), boulders([[-46, 0, -4, 1.4, 1], [-48, 0, 6, 1, 2], [44, 0.1, 26, 1.5, 3], [41, 0, -34, 1.5, 4], [26, 0, 42, 1.2, 6]]), stackGeo(1.7, 6, 3).translate(47, 0, -14)]);
  },
  observatoire(st) {
    // three white houses above a small harbour, a beacon at the end of the bay
    st.house(42, 48, -2.6, 1.1).house(54, 38, -2.1, 1.2).house(61, 25, -1.6, 1.05); st.jetty(61, 38.6, 1.05, 14, { tee: 8, w: 2.3 }); st.boat(72.5, 39.6, 0.4, 'sail'); st.boat(66, 47.4, 1, 'row'); st.person(70, 43.8, 1.1, '#9fb6cf', { hat: 'straw', lantern: false }, 1.12); st.beacon(82, 40.4, 1.5);
    // cascades on the western side
    st.stream(0, { speed: 1.4, steep: true }); for (const [x, z, r, y] of st.G.S.ponds) st.pond(x, z, r, y, '#62b0bf'); { const p = st.G.S.ponds; for (let i = 0; i < 2; i++) { const a = p[i], b = p[i + 1], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz), ex = a[0] + dx / l * a[2] * 1.05, ez = a[1] + dz / l * a[2] * 1.05; st.fall(ex, a[3] + 0.15, ez, Math.max(b[3], st.H(ex + dx / l * 3, ez + dz / l * 3) - 0.3), 1.8, dx, dz, { out: 2.4 }); } }
    // the swallows' tunnel: pale crystals under the mountain
    const C2 = st.G.S.canyon; for (let i = 0; i < 9; i++) { const u = 2.2 + i * 0.4, q = Math.floor(u), f = u - q, x = lerp(C2[q][0], C2[q + 1][0], f), z = lerp(C2[q][1], C2[q + 1][1], f), dx = C2[q + 1][0] - C2[q][0], dz = C2[q + 1][1] - C2[q][1], l = Math.hypot(dx, dz), s = i % 2 ? 1 : -1, px = x - dz / l * 7.3 * s, pz = z + dx / l * 7.3 * s; crystals(st, px, pz, 4, '#9cc3e8', '#e4f2ff', 1.7, 0.1); st.light(px, 2, pz, { size: 7, pool: 0, color: '#a9cdf5' }); } st.wonder = { tunnel: [-2, 5, -56.5] };
    rocks(st, [archGeo([[-54, -3, 27.5, 6.5], [-57.5, 7, 29, 4.7], [-63, 15, 31.5, 3.5], [-73.5, 17.5, 33.5, 2.9], [-82, 10, 34.5, 2.8], [-84.5, 2, 35, 3.2], [-85, -5, 35, 4.2]], 11), stackGeo(3, 13, 21).translate(-74, 0, -60), stackGeo(2.1, 8, 22).translate(-79, 0, -54), stackGeo(2.6, 11, 23, { waist: 0.35 }).translate(80, 0, -36), boulders([[-20, 0, 82, 1.8, 1], [28, 0.1, 68, 1.8, 3], [74, 0, 10, 2, 4], [-78, 0, 10, 1.6, 6], [60, 0, -56, 2.2, 7]])]);
  },
};

/** what floats in the air of each island, in small numbers: [kind, number, colours, places it starts from, spread, height] */
const AIR = {
  phares: [['firefly', 12, '#fdf3c4', 4, 7, 3]], ancre: [['firefly', 14, '#fdf3c4', 4, 7, 3]], fourches: [['petal', 26, ['#f3dcae', '#f0cfa0'], 4, 11, 11], ['firefly', 14, '#fdf3c4', 5, 7, 3]], jumeaux: [['firefly', 26, '#fdf3c4', 6, 8, 3]],
  genesis: [['firefly', 22, '#dcfff2', 6, 8, 4]], pali: [['firefly', 18, '#fdf3c4', 5, 7, 3]], observatoire: [['firefly', 40, '#fdf3c4', 9, 9, 3]],
};
export function furnish(k, isle, W, level) {
  const st = new Site(k, isle.land, W, level), S = st.G.S; PLACES[k](st);
  for (const [kind, n, color, m, r, h] of AIR[k] || []) { let c = 0, tries = 300; while (c < m && tries--) { const a = st.R() * TAU, q = lerp(S.plaza + 9, S.R * 0.95, st.R()), x = Math.sin(a) * q, z = Math.cos(a) * q, y = st.H(x, z); if (y < 1.6) continue; const p = st.world(x, y, z); W.motes.push({ kind, x: p.x, y: y + 0.4, z: p.z, r, n: Math.round(n / m), h, color, s: kind === 'petal' ? 0.11 : 0 }); c++; } }
  st.finish(); isle.site = st; plant(k, isle, W, level, { occ: st.occ });
}
export { Site, crystals, rocks, lava, leafMat };
