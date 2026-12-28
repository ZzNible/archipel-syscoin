// What is far away is drawn with fewer triangles: the points of one small cell melt into one, the edges between two directions stay sharp.
// The coarse forms are made one by one while the game runs, so that nothing waits for them at the start.
//   const F = new Far(); F.watch(root, { x, z, r })   every still mesh under root, seen from a camera; F.update(cam) at each picture
import * as THREE from 'three';

const side = v => v > 0.38 ? 2 : v < -0.38 ? 0 : 1;
/** the same form, its points melted in cells of `cell` units. The other attributes come from the first point met. Null when it would save too little */
export function coarse(g, cell, keep = 0.7) {
  const P = g.attributes.position, N = g.attributes.normal, ix = g.index, n = ix ? ix.count : P.count, spots = new Map(), points = new Map(), sum = [], at = [], first = [], tri = [], k = 1 / cell;
  const put = i => { const x = P.getX(i), y = P.getY(i), z = P.getZ(i), q = ((Math.round(x * k) + 1024) * 2048 + Math.round(y * k) + 1024) * 2048 + Math.round(z * k) + 1024; let s = spots.get(q); if (s === undefined) { s = sum.length / 4; spots.set(q, s); sum.push(0, 0, 0, 0); } sum[s * 4] += x; sum[s * 4 + 1] += y; sum[s * 4 + 2] += z; sum[s * 4 + 3]++;
    const d = N ? side(N.getX(i)) * 9 + side(N.getY(i)) * 3 + side(N.getZ(i)) : 0, w = s * 27 + d; let p = points.get(w); if (p === undefined) { p = at.length; points.set(w, p); at.push(s); first.push(i); } return p; };
  for (let i = 0; i + 2 < n; i += 3) { const a = put(ix ? ix.getX(i) : i), b = put(ix ? ix.getX(i + 1) : i + 1), c = put(ix ? ix.getX(i + 2) : i + 2); if (at[a] !== at[b] && at[b] !== at[c] && at[a] !== at[c]) tri.push(a, b, c); }
  if (tri.length > n * keep) return null; const o = new THREE.BufferGeometry(), m = at.length;
  for (const name in g.attributes) { const A = g.attributes[name], s = A.itemSize, B = new A.array.constructor(m * s); if (name === 'position') for (let i = 0; i < m; i++) { const q = at[i] * 4, w = sum[q + 3]; B[i * 3] = sum[q] / w; B[i * 3 + 1] = sum[q + 1] / w; B[i * 3 + 2] = sum[q + 2] / w; } else for (let i = 0; i < m; i++) for (let j = 0; j < s; j++) B[i * s + j] = A.array[first[i] * s + j]; o.setAttribute(name, new THREE.BufferAttribute(B, s, A.normalized)); }
  o.setIndex(m > 65535 ? new THREE.BufferAttribute(new Uint32Array(tri), 1) : new THREE.BufferAttribute(new Uint16Array(tri), 1)); g.boundingSphere || g.computeBoundingSphere(); o.boundingSphere = g.boundingSphere.clone(); o.boundingBox = g.boundingBox?.clone() || null; return o;
}

const still = m => m.isMesh && !m.isSkinnedMesh && !m.isBatchedMesh && m.geometry?.attributes.position && !m.geometry.isInstancedBufferGeometry && !m.geometry.attributes.position.isInterleavedBufferAttribute && !m.geometry.morphAttributes.position && m.geometry.attributes.position.usage === THREE.StaticDrawUsage && !m.userData.live;
const size = new THREE.Vector3();
export class Far {
  /** steps: beyond so many metres, cells of so many metres */
  constructor(steps = [[70, 0.2], [190, 0.55]]) { this.steps = steps; this.list = []; this.twins = []; this.lent = []; this.todo = []; this.made = new WeakMap(); this.beat = 0; }
  /** everything still under root: spot { x, z, r } is where it stands and how wide it is (it may be a position that moves) */
  watch(root, spot) {
    const E = { spot, meshes: [], tiny: [], now: 0 }; root.updateWorldMatrix(true, true);
    root.traverse(m => { if (!still(m)) return; const g = m.geometry, n = (g.index ? g.index.count : g.attributes.position.count) / 3; g.boundingSphere || g.computeBoundingSphere(); const s = m.getWorldScale(size).x || 1; if (m.isInstancedMesh) { if (g.boundingSphere.radius * s < 0.3) E.tiny.push(m); return; } if (n < 500) return; const e = { m, near: g, far: this.steps.map(() => undefined), s, n: n * (m.isInstancedMesh ? m.count : 1), E }; E.meshes.push(e); this.todo.push(e); });
    this.list.push(E); return this;
  }
  /** a mesh that already has its two forms, changed by somebody else: the mirror always takes the coarse one */
  pair(m, far) { this.twins.push([m, far]); return this; }
  /** the picture in the water is small and rippled: coarse forms are enough there. begin() before it is drawn, end() after */
  begin() { const L = this.lent; for (const E of this.list) for (const e of E.meshes) { const g = e.far[E.now ? 1 : 0] || e.far[0]; if (g && e.m.geometry !== g && (e.m.geometry === e.near || e.far.includes(e.m.geometry))) { L.push([e.m, e.m.geometry]); e.m.geometry = g; } } for (const [m, g] of this.twins) if (m.geometry !== g) { L.push([m, m.geometry]); m.geometry = g; } }
  end() { for (const [m, g] of this.lent) m.geometry = g; this.lent.length = 0; }
  /** pace: forms are prepared every so many pictures, the heaviest of the far ones first: one at least, more if they take less than ms thousandths of a second in all */
  update(cam, pace = 5, ms = 0) {
    for (const E of this.list) { const d = Math.hypot(cam.x - E.spot.x, cam.z - E.spot.z) - E.spot.r; let k = 0; this.steps.forEach((s, i) => { if (d > s[0] * (E.now > i ? 0.92 : 1)) k = i + 1; }); E.now = k; for (const e of E.meshes) { const g = (k && e.far[k - 1]) || e.near; if (e.m.geometry !== g && (e.m.geometry === e.near || e.far.includes(e.m.geometry))) e.m.geometry = g; } for (const m of E.tiny) m.visible = k < 1; }
    if (this.todo.length && ++this.beat % pace === 0) { const t0 = performance.now(); do { let at = 0, most = -1; this.todo.forEach((e, i) => { const w = e.E.now ? e.n : e.n * 0.01; if (w > most) { most = w; at = i; } }); const e = this.todo.splice(at, 1)[0], g = e.near; let q = this.made.get(g); if (!q) { q = []; for (const s of this.steps) { let f = null; try { f = (q[q.length - 1] && coarse(q[q.length - 1], s[1] / e.s)) || coarse(g, s[1] / e.s); } catch { /* it keeps its near form */ } q.push(f); } this.made.set(g, q); } e.far = q.map((f, i) => f || (i ? q[i - 1] : null)); } while (this.todo.length && performance.now() - t0 < ms); }
  }
}
