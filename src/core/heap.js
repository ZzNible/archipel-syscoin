// The pieces of one mesh, written one after the other in long arrays. A piece is written once, at the place where it stays until the mesh is made: thousands of small
// geometries used to be copied four times each, and that was a good part of the wait before the first picture.
import * as THREE from 'three';

const { sqrt } = Math, WORDS = { position: ['p', 3], normal: ['q', 3], color: ['c', 3], aS: ['S', 4], aU: ['U', 4] };
/** blocks whose mesh is made: the next one writes over them, that is quicker than asking for new memory. They are let go once nothing has been made for a while */
const FREE = [[], []]; let idle = 0; const give = B => { for (const b of B) { const F = FREE[b.S ? 1 : 0]; if (F.length < 12 && b.size <= 65536) F.push(b); } clearTimeout(idle); idle = setTimeout(() => { FREE[0].length = FREE[1].length = 0; }, 6000); idle.unref?.(); };
/** room for `size` points, at least n: place, normal, colour, and for the lit ones the two attributes of surface.js (T: S again, four numbers at a time ; P: p again, as whole numbers) */
const block = (size, lit, n) => {
  const F = FREE[lit ? 1 : 0]; let k = -1; for (let i = 0; i < F.length; i++) if (F[i].size >= n && (k < 0 || F[i].size > F[k].size)) k = i; if (k >= 0) { const b = F.splice(k, 1)[0]; b.n = 0; return b; }
  const S = lit ? new Uint8Array(size * 4) : null; const p = new Float32Array(size * 3); return { size, n: 0, p, P: new Int32Array(p.buffer), q: new Float32Array(size * 3), c: new Float32Array(size * 3), S, T: lit ? new Uint32Array(S.buffer) : null, U: lit ? new Float32Array(size * 4) : null };
};

export class Heap {
  constructor(lit = false) { this.lit = lit; this.B = []; this.length = 0; this.at = null; this.o = 0; this.n = 0; }
  /** n points more. They go in the block `at`, from its point `o` on */
  room(n) { let b = this.at; if (!b || b.n + n > b.size) this.B.push(b = block(Math.max(n, b ? Math.min(b.size * 4, 16384) : 768), this.lit, n)); this.at = b; this.o = b.n; this.n = n; b.n += n; this.length++; return b; }
  /** all the pieces in one geometry; it can be left between two attributes */
  *merging() {
    const g = new THREE.BufferGeometry(), B = this.B; let n = 0; for (const b of B) n += b.n;
    for (const name in WORDS) { const [k, w] = WORDS[name]; if (!B[0][k]) continue; let a; if (B.length === 1) a = B[0][k].slice(0, n * w); else { a = new B[0][k].constructor(n * w); let o = 0; for (const b of B) { a.set(b[k].subarray(0, b.n * w), o); o += b.n * w; } } g.setAttribute(name, new THREE.BufferAttribute(a, w)); if (n > 20000) yield; }
    give(B); return g;
  }
}

/** the points V (three numbers each) of the corners I, written in `to` from its number j on */
export function spread(V, I, to, j) { for (let i = 0, n = I.length; i < n; i++, j += 3) { const v = I[i] * 3; to[j] = V[v]; to[j + 1] = V[v + 1]; to[j + 2] = V[v + 2]; } }
/** the same with two numbers each, from the beginning */
export function spread2(V, I, to) { for (let i = 0, j = 0, n = I.length; i < n; i++, j += 2) { const v = I[i] * 2; to[j] = V[v]; to[j + 1] = V[v + 1]; } }
/** one colour for the n points from o on */
export function fill(c, o, n, r, g, b) { for (let j = o * 3, z = j + n * 3; j < z; j += 3) { c[j] = r; c[j + 1] = g; c[j + 2] = b; } }

/** n points and their normals moved by the matrix m, with the arithmetic of three to the last bit. q may be null */
export function move(p, q, o, n, m) {
  const e = m.elements, a = o * 3, z = a + n * 3, e0 = e[0], e1 = e[1], e2 = e[2], e4 = e[4], e5 = e[5], e6 = e[6], e8 = e[8], e9 = e[9], e10 = e[10], e12 = e[12], e13 = e[13], e14 = e[14];
  if (e[3] === 0 && e[7] === 0 && e[11] === 0 && e[15] === 1) for (let i = a; i < z; i += 3) { const x = p[i], y = p[i + 1], w = p[i + 2]; p[i] = e0 * x + e4 * y + e8 * w + e12; p[i + 1] = e1 * x + e5 * y + e9 * w + e13; p[i + 2] = e2 * x + e6 * y + e10 * w + e14; }
  else for (let i = a; i < z; i += 3) { const x = p[i], y = p[i + 1], w = p[i + 2], k = 1 / (e[3] * x + e[7] * y + e[11] * w + e[15]); p[i] = (e0 * x + e4 * y + e8 * w + e12) * k; p[i + 1] = (e1 * x + e5 * y + e9 * w + e13) * k; p[i + 2] = (e2 * x + e6 * y + e10 * w + e14) * k; }
  if (!q) return; const t1 = e10 * e5 - e6 * e9, t2 = e6 * e8 - e10 * e4, t3 = e9 * e4 - e5 * e8, det = e0 * t1 + e1 * t2 + e2 * t3, d = det === 0 ? 0 : 1 / det; // the inverse, turned over
  const n0 = t1 * d, n1 = t2 * d, n2 = t3 * d, n3 = (e2 * e9 - e10 * e1) * d, n4 = (e10 * e0 - e2 * e8) * d, n5 = (e1 * e8 - e9 * e0) * d, n6 = (e6 * e1 - e2 * e5) * d, n7 = (e2 * e4 - e6 * e0) * d, n8 = (e5 * e0 - e1 * e4) * d;
  let x0 = NaN, y0 = 0, w0 = 0, u = 0, v = 0, w = 0; for (let i = a; i < z; i += 3) { const x = q[i], y = q[i + 1], c = q[i + 2]; if (x !== x0 || y !== y0 || c !== w0) { x0 = x; y0 = y; w0 = c; u = n0 * x + n3 * y + n6 * c; v = n1 * x + n4 * y + n7 * c; w = n2 * x + n5 * y + n8 * c; const l = 1 / (sqrt(u * u + v * v + w * w) || 1); u *= l; v *= l; w *= l; } q[i] = u; q[i + 1] = v; q[i + 2] = w; }
}

/** one normal for each triangle, as computeVertexNormals() gives it when no corner is shared */
export function facets(p, q, o, n) {
  for (let i = o * 3, z = i + n * 3; i + 8 < z; i += 9) {
    const bx = p[i + 3], by = p[i + 4], bz = p[i + 5], cx = p[i + 6] - bx, cy = p[i + 7] - by, cz = p[i + 8] - bz, ax = p[i] - bx, ay = p[i + 1] - by, az = p[i + 2] - bz;
    q[i] = cy * az - cz * ay; q[i + 1] = cz * ax - cx * az; q[i + 2] = cx * ay - cy * ax; const x = q[i], y = q[i + 1], w = q[i + 2], l = 1 / (sqrt(x * x + y * y + w * w) || 1); q[i] = q[i + 3] = q[i + 6] = x * l; q[i + 1] = q[i + 4] = q[i + 7] = y * l; q[i + 2] = q[i + 5] = q[i + 8] = w * l;
  }
}
/** the normals of points that several faces share (X: their corners), as computeVertexNormals() finds them */
export function soft(P, X, N = new Float32Array(P.length)) {
  for (let i = 0; i < X.length; i += 3) { const a = X[i] * 3, b = X[i + 1] * 3, c = X[i + 2] * 3, x0 = P[b], y0 = P[b + 1], z0 = P[b + 2], x1 = P[c] - x0, y1 = P[c + 1] - y0, z1 = P[c + 2] - z0, x2 = P[a] - x0, y2 = P[a + 1] - y0, z2 = P[a + 2] - z0, x = y1 * z2 - z1 * y2, y = z1 * x2 - x1 * z2, z = x1 * y2 - y1 * x2; N[a] += x; N[a + 1] += y; N[a + 2] += z; N[b] += x; N[b + 1] += y; N[b + 2] += z; N[c] += x; N[c + 1] += y; N[c + 2] += z; }
  for (let i = 0; i < N.length; i += 3) { const x = N[i], y = N[i + 1], z = N[i + 2], l = 1 / (Math.sqrt(x * x + y * y + z * z) || 1); N[i] = x * l; N[i + 1] = y * l; N[i + 2] = z * l; } return N;
}
