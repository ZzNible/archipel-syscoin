// What is far away is drawn with fewer triangles: the points of one small cell melt into one, the edges between two directions stay sharp.
// The coarse forms are made one by one while the game runs, so that nothing waits for them at the start.
//   const F = new Far(); F.watch(root, { x, z, r })   every still mesh under root, seen from a camera; F.update(cam) at each picture
import * as THREE from 'three';

const side = (v, k) => v > k ? 2 : v < -k ? 0 : 1;
/** the corners that the picture draws: a form may keep others behind them for its shadow (the lighthouses) */
const corners = g => Math.min(g.index ? g.index.count : g.attributes.position.count, g.drawRange.count);
let T = null; /* the tables serve for all the forms, one after the other: fresh memory is the dearest part of the work. The last form gives them back */
const SLICE = 6000;
/** corners `from` to `to` of one form. X: numbers of its points, N: its normals, ix: which point each corner takes, k: cells in one unit */
function knead(X, N, ix, k, mask, from, to) {
  const { cells, points, at3, at, first, of, dir, sum, tri } = T, D = N?.array, w = N?.itemSize, lim = D instanceof Int8Array ? 0.38 * 127 : 0.38; let { spots, m, t } = T;
  for (let e = from; e < to; e++) { // e: a corner, i: its point, s: the cell, p: the new point
    const i = ix ? ix[e] : e, x = X[i * 3], y = X[i * 3 + 1], z = X[i * 3 + 2]; let p = of[i], s = 0;
    if (p >= 0) s = at[p]; else {
      const a = Math.round(x * k), b = Math.round(y * k), c = Math.round(z * k), d = D ? side(D[i * w], lim) * 9 + side(D[i * w + 1], lim) * 3 + side(D[i * w + 2], lim) : 0; let h = Math.imul(a, 73856093) ^ Math.imul(b, 19349663) ^ Math.imul(c, 83492791); h = (h ^ h >>> 15) & mask;
      while ((s = cells[h] - 1) >= 0 && (at3[s * 3] !== a || at3[s * 3 + 1] !== b || at3[s * 3 + 2] !== c)) h = h + 1 & mask; if (s < 0) { s = spots++; cells[h] = s + 1; at3[s * 3] = a; at3[s * 3 + 1] = b; at3[s * 3 + 2] = c; }
      h = Math.imul(s * 27 + d, 40503) & mask; while ((p = points[h] - 1) >= 0 && (at[p] !== s || dir[p] !== d)) h = h + 1 & mask; if (p < 0) { p = m++; points[h] = p + 1; at[p] = s; dir[p] = d; first[p] = i; } of[i] = p; }
    s *= 4; sum[s] += x; sum[s + 1] += y; sum[s + 2] += z; sum[s + 3]++;
    tri[t++] = p; if (e % 3 === 2) { const a = at[tri[t - 3]], b = at[tri[t - 2]], c = at[p]; if (a === b || b === c || a === c) t -= 3; }
  }
  T.spots = spots; T.m = m; T.t = t;
}
/**
 * The same form, its points melted in cells of `cell` units. The other attributes come from the first point met. Null when it would save too little.
 * A phone does this while the game runs: tables of plain numbers, each point looked for only once, and a slice at a time (next() until done), so that no picture waits for a big form
 */
function* melt(g, cell, keep = 0.7) {
  const own = { ...g.attributes }, P = own.position, ix = g.index?.array, V = P.count, /* as they are now: the shape may be packed closer (ahead.js) before the end */ n = corners(g) - corners(g) % 3; let bits = 4; while (1 << bits < V * 2) bits++; const size = 1 << bits;
  if (!T || T.V < V || T.n < n || T.size < size) { const v = Math.max(V, T?.V || 0), z = Math.max(size, T?.size || 0), c = Math.max(n, T?.n || 0), I = q => new Int32Array(q); T = { V: v, n: c, size: z, cells: I(z), points: I(z), at3: I(v * 3), at: I(v), first: I(v), of: I(v), dir: new Uint8Array(v), sum: new Float64Array(v * 4), tri: new Uint32Array(c) }; }
  T.cells.fill(0, 0, size); T.points.fill(0, 0, size); T.of.fill(-1, 0, V); T.sum.fill(0, 0, V * 4); T.spots = T.m = T.t = 0;
  for (let e = 0; e < n; e += SLICE) { knead(P.array, own.normal, ix, 1 / cell, size - 1, e, Math.min(n, e + SLICE)); yield; }
  const { at, first, sum, tri, m, t } = T; if (t > n * keep) return null; const o = new THREE.BufferGeometry();
  for (const name in own) { const A = own[name], s = A.itemSize, B = new A.array.constructor(m * s); if (name === 'position') for (let i = 0; i < m; i++) { const q = at[i] * 4, w = sum[q + 3]; B[i * 3] = sum[q] / w; B[i * 3 + 1] = sum[q + 1] / w; B[i * 3 + 2] = sum[q + 2] / w; } else for (let i = 0; i < m; i++) for (let j = 0; j < s; j++) B[i * s + j] = A.array[first[i] * s + j]; o.setAttribute(name, new THREE.BufferAttribute(B, s, A.normalized)); }
  o.setIndex(new THREE.BufferAttribute(m > 65535 ? tri.slice(0, t) : new Uint16Array(tri.subarray(0, t)), 1)); g.boundingSphere || g.computeBoundingSphere(); o.boundingSphere = g.boundingSphere.clone(); o.boundingBox = g.boundingBox?.clone() || null; return o;
}
/** the whole form at once, on tables of its own: another form may be half made */
export function coarse(g, cell, keep) { const others = T; T = null; try { const M = melt(g, cell, keep); for (;;) { const r = M.next(); if (r.done) return r.value; } } finally { T = others; } }

const still = m => m.isMesh && !m.isSkinnedMesh && !m.isBatchedMesh && m.geometry?.attributes.position && !m.geometry.isInstancedBufferGeometry && !m.geometry.attributes.position.isInterleavedBufferAttribute && !m.geometry.morphAttributes.position && m.geometry.attributes.position.usage === THREE.StaticDrawUsage && !m.userData.live;
const size = new THREE.Vector3();
export class Far {
  /** steps: beyond so many metres, cells of so many metres */
  constructor(steps = [[70, 0.2], [190, 0.55]]) { this.steps = steps; this.list = []; this.twins = []; this.lent = []; this.todo = []; this.made = new WeakMap(); this.work = null; }
  /** everything still under root: spot { x, z, r } is where it stands and how wide it is (it may be a position that moves) */
  watch(root, spot) {
    const E = { spot, meshes: [], tiny: [], now: 0 }; root.updateWorldMatrix(true, true);
    root.traverse(m => { if (!still(m)) return; const g = m.geometry, n = corners(g) / 3; g.boundingSphere || g.computeBoundingSphere(); const s = m.getWorldScale(size).x || 1; if (m.isInstancedMesh) { if (g.boundingSphere.radius * s < 0.3) E.tiny.push(m); return; } if (n < 500) return; const e = { m, near: g, far: this.steps.map(() => undefined), s, n: n * (m.isInstancedMesh ? m.count : 1), E }; E.meshes.push(e); this.todo.push(e); });
    this.list.push(E); return this;
  }
  /** a mesh that already has its two forms, changed by somebody else: the mirror always takes the coarse one */
  pair(m, far) { this.twins.push([m, far]); return this; }
  /** the picture in the water is small and rippled: coarse forms are enough there. begin() before it is drawn, end() after */
  begin() { const L = this.lent; for (const E of this.list) for (const e of E.meshes) { const g = e.far[E.now ? 1 : 0] || e.far[0]; if (g && e.m.geometry !== g && (e.m.geometry === e.near || e.far.includes(e.m.geometry))) { L.push([e.m, e.m.geometry]); e.m.geometry = g; } } for (const [m, g] of this.twins) if (m.geometry !== g) { L.push([m, m.geometry]); m.geometry = g; } }
  end() { for (const [m, g] of this.lent) m.geometry = g; this.lent.length = 0; }
  /** the forms that are still to be made, one after the other: the heaviest of the far ones first */
  *make() {
    while (this.todo.length) {
      let at = 0, most = -1; this.todo.forEach((e, i) => { const w = e.E.now ? e.n : e.n * 0.01; if (w > most) { most = w; at = i; } }); const e = this.todo.splice(at, 1)[0], g = e.near; let q = this.made.get(g);
      if (!q) { q = []; for (const s of this.steps) { let f = null; try { f = yield* melt(q.at(-1) || g, s[1] / e.s); } catch { /* the finer one stays */ } q.push(f); } /* the second form is made from the first, which has far fewer points */ this.made.set(g, q); }
      e.far = q.map((f, i) => f || (i ? q[i - 1] : null));
    }
  }
  /** ms: how long a picture may work on the forms to come */
  update(cam, ms = 2) {
    for (const E of this.list) { const d = Math.hypot(cam.x - E.spot.x, cam.z - E.spot.z) - E.spot.r; let k = 0; this.steps.forEach((s, i) => { if (d > s[0] * (E.now > i ? 0.92 : 1)) k = i + 1; }); E.now = k; for (const e of E.meshes) { const g = (k && e.far[k - 1]) || e.near; if (e.m.geometry !== g && (e.m.geometry === e.near || e.far.includes(e.m.geometry))) e.m.geometry = g; } for (const m of E.tiny) m.visible = k < 1; }
    if (this.work || this.todo.length) { const end = performance.now() + ms; this.work ||= this.make(); do if (this.work.next().done) this.work = T = null; while (this.work && performance.now() < end); }
  }
}
