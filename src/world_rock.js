// Limestone. Cliffs, arches, sea stacks and fallen blocks are broken by the same laws: beds of unequal thickness that lie almost flat, two families of upright cracks,
// soft beds that the weather has emptied, a notch gnawed by the sea at the foot, a scar here and there where a piece fell last winter.
// Edges stay sharp: a corner of the mesh is shared only by faces that look the same way (crease).
import { clamp, lerp, smooth, noise2, noise3, fbm, rng } from './core/noise.js';
import { drain } from './core/works.js';

const len = (a, b, c) => Math.sqrt(a * a + b * b + c * c);
const hash = (x, y, z) => { let n = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(z | 0, 1440662683); n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };

// ---------- how the rock is broken ----------
/** the beds, from the sea bed to the highest summit: which bed at a height (a step of a quarter of a metre), and how far it stands out */
const BED = (() => { const id = [], out = [], R = rng(411); let y = -14, k = 0; while (y < 90) { const soft = R() < 0.24, t = soft ? 0.7 + R() * 0.5 : 1.7 + R() * R() * 5.5, o = soft ? -0.70 : (R() - 0.35) * 0.62; for (let i = Math.round(t * 4); i > 0; i--, y += 0.25) { id.push(k); out.push(o); } k++; } return { id, out }; })();
/** what the last call of `face` has seen: shade (hollows are dark), fresh (a scar, pale) */
export const seen = { shade: 1, fresh: 0 };
/**
 * how far the skin of the rock stands out of a smooth cliff at one point, in metres, about -1.3 .. 0.45. Blocks between two cracks move together.
 * seed: another place, other cracks. big: size of the blocks (1 = four to seven metres)
 */
export function face(x, y, z, seed = 1, big = 1, fine = true) {
  const yy = y + x * 0.055 - z * 0.035 + noise2(x * 0.035 + seed, z * 0.035) * 1.6, i = clamp(Math.floor((yy + 14) * 4), 0, BED.id.length - 1), bed = BED.id[i];
  const wx = noise3(x * 0.16, y * 0.09, z * 0.16 + seed), wz = noise3(x * 0.16 + 40, y * 0.09 + seed, z * 0.16), a = 0.35 + seed * 0.7, c = Math.cos(a), s = Math.sin(a), u = (x * c + z * s) / (5.4 * big) + wx * 0.34, v = (z * c - x * s) / (4.3 * big) + wz * 0.34;
  const iu = Math.floor(u), iv = Math.floor(v), fu = u - iu, fv = v - iv, tall = bed >> 1; // a block goes through two beds
  let d = (hash(iu + seed * 31, iv, tall) - 0.55) * 0.95 + (hash(iu, iv + seed * 17, bed) - 0.5) * 0.28 + BED.out[i], shade = 1;
  const eu = Math.min(fu, 1 - fu) * 5.4 * big, ev = Math.min(fv, 1 - fv) * 4.3 * big, nu = fu < 0.5 ? iu : iu + 1, nv = fv < 0.5 ? iv : iv + 1; // chimneys: some cracks are open, over a part of their height
  const cu = hash(nu, 7 + seed, tall >> 1) < 0.42 ? smooth(0.75, 0.1, eu) : 0, cv = hash(nv, 9 + seed, tall >> 1) < 0.42 ? smooth(0.75, 0.1, ev) : 0, crack = Math.max(cu, cv); d -= crack * 0.85; shade -= crack * 0.42;
  const wide = noise3(x * 0.085 + seed, y * 0.05, z * 0.085), scar = wide > -0.1 ? smooth(0.42, 0.56, noise3(x * 0.11 + 9, y * 0.13 + seed, z * 0.11)) * smooth(-0.1, 0.05, wide) : 0; d = lerp(d, -0.62, scar * 0.85) + wide * 0.75 + (fine ? noise3(x * 0.55, y * 0.55, z * 0.55) * 0.20 : 0);
  const notch = smooth(-0.6, 0.35, y) * smooth(2.3, 1.1, y); d -= notch * 0.55; shade -= notch * 0.2; if (y < 0) d += Math.min(0.7, -y * 0.5);
  seen.shade = clamp(shade + clamp((d + 0.25) * 0.34, -0.28, 0.12), 0.35, 1.1); seen.fresh = scar * smooth(2.5, 4, y); return clamp(d - 0.12, -1.35, 0.42);
}

// ---------- meshes ----------
/** splits the corners where the faces turn by more than an edge. pos: numbers, idx: triangles -> { pos, nor, idx, from } (from: which old point each new one comes from) */
export const crease = (pos, idx, edge) => drain(creasing(pos, idx, edge));
export function* creasing(pos, idx, edge = 0.74) {
  const n = pos.length / 3, F = idx.length / 3, fn = new Float32Array(F * 3), ar = new Float32Array(F), start = new Int32Array(n + 1);
  for (let f = 0; f < F; f++) { const a = idx[f * 3] * 3, b = idx[f * 3 + 1] * 3, c = idx[f * 3 + 2] * 3, ux = pos[b] - pos[a], uy = pos[b + 1] - pos[a + 1], uz = pos[b + 2] - pos[a + 2], vx = pos[c] - pos[a], vy = pos[c + 1] - pos[a + 1], vz = pos[c + 2] - pos[a + 2], x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx, l = len(x, y, z) || 1e-9; fn[f * 3] = x / l; fn[f * 3 + 1] = y / l; fn[f * 3 + 2] = z / l; ar[f] = l; }
  for (let i = 0; i < idx.length; i++) start[idx[i] + 1]++; for (let i = 0; i < n; i++) start[i + 1] += start[i]; const fill = start.slice(), at = new Int32Array(idx.length); for (let i = 0; i < idx.length; i++) at[fill[idx[i]]++] = i;
  const P = [], N = [], from = [], out = new Uint32Array(idx.length), gx = [], gy = [], gz = [];
  const part = (v, to) => { for (; v < to; v++) { let k = 0; const base = from.length; for (let q = start[v]; q < start[v + 1]; q++) { const i = at[q], f = (i / 3 | 0) * 3, w = ar[f / 3]; let g = -1, best = edge; for (let e = 0; e < k; e++) { const l = len(gx[e], gy[e], gz[e]) || 1, d = (gx[e] * fn[f] + gy[e] * fn[f + 1] + gz[e] * fn[f + 2]) / l; if (d > best) { best = d; g = e; } } if (g < 0) { g = k++; gx[g] = gy[g] = gz[g] = 0; } gx[g] += fn[f] * w; gy[g] += fn[f + 1] * w; gz[g] += fn[f + 2] * w; out[i] = base + g; }
    for (let e = 0; e < k; e++) { const l = len(gx[e], gy[e], gz[e]) || 1; P.push(pos[v * 3], pos[v * 3 + 1], pos[v * 3 + 2]); N.push(gx[e] / l, gy[e] / l, gz[e] / l); from.push(v); } } };
  for (let v = 0; v < n; v += 3000) { if (v) yield 'crease'; part(v, Math.min(n, v + 3000)); }
  return { pos: P, nor: N, idx: out, from };
}

const ROOM = { v: null };
/**
 * the skin where f = 0 (negative inside), read column after column. c: size of a cell ; col(x, z, i, j): [lowest, highest] height to look at, or null where there is nothing ; below that everything is rock, above everything is air
 */
export function* netting(c, x0, z0, nx, nz, col, f) {
  const W = nx + 1, K0 = new Int32Array(W * (nz + 1)), Kn = new Int32Array(W * (nz + 1)), O = new Int32Array(W * (nz + 1)), T = ROOM; let val = T.v || new Float32Array(1 << 17), top = 0; T.v = null; /* lent to one net at a time: two of them may be half made */ const field = j => { for (let i = 0; i <= nx; i++) { const q = j * W + i, x = x0 + i * c, z = z0 + j * c, r = col(x, z, i, j); if (!r) continue; const a = Math.floor(r[0] / c), b = Math.ceil(r[1] / c); K0[q] = a; Kn[q] = b - a + 1; O[q] = top; if (top + b - a + 1 > val.length) { const w = new Float32Array(val.length * 2); w.set(val); val = w; } for (let k = a; k <= b; k++) val[top++] = f(x, k * c, z, q); } };
  for (let j = 0; j <= nz; j++) { field(j); if (j % 3 === 2) yield 'field'; }
  const V = (q, k) => { const t = k - K0[q]; return t < 0 ? -1 : t >= Kn[q] ? 1 : val[O[q] + t]; }, I0 = new Int32Array(nx * nz), In = new Int32Array(nx * nz), IO = new Int32Array(nx * nz), id = [], pos = [], idx = [], cells = [], v = new Float32Array(8), Q = new Int32Array(4);
  const cell = j => { for (let i = 0; i < nx; i++) { const q = j * W + i; if (!Kn[q] || !Kn[q + 1] || !Kn[q + W] || !Kn[q + W + 1]) continue; Q[0] = q; Q[1] = q + 1; Q[2] = q + W; Q[3] = q + W + 1; const a = Math.min(K0[Q[0]], K0[Q[1]], K0[Q[2]], K0[Q[3]]) - 1, b = Math.max(K0[Q[0]] + Kn[Q[0]], K0[Q[1]] + Kn[Q[1]], K0[Q[2]] + Kn[Q[2]], K0[Q[3]] + Kn[Q[3]]), o = j * nx + i; I0[o] = a; In[o] = b - a + 1; IO[o] = id.length;
    for (let k = a; k <= b; k++) { let m = 0; for (let e = 0; e < 8; e++) { v[e] = V(Q[(e & 1) + (e >> 2) * 2], k + (e >> 1 & 1)); if (v[e] < 0) m |= 1 << e; } if (m === 0 || m === 255) { id.push(-1); continue; }
      let x = 0, y = 0, z = 0, n = 0; for (const [p, r] of EDGES) if ((v[p] < 0) !== (v[r] < 0)) { const t = v[p] / (v[p] - v[r]); x += (p & 1) + ((r & 1) - (p & 1)) * t; y += (p >> 1 & 1) + ((r >> 1 & 1) - (p >> 1 & 1)) * t; z += (p >> 2) + ((r >> 2) - (p >> 2)) * t; n++; }
      id.push(pos.length / 3); pos.push(x0 + (i + x / n) * c, (k + y / n) * c, z0 + (j + z / n) * c); cells.push(i, k, j); } } };
  for (let j = 0; j < nz; j++) { cell(j); if (j % 12 === 11) yield 'cells'; }
  const at = (i, k, j) => { if (i < 0 || j < 0) return -1; const o = j * nx + i, t = k - I0[o]; return t < 0 || t >= In[o] ? -1 : id[IO[o] + t]; };
  const sew = (e, to) => { for (; e < to; e += 3) { const i = cells[e], k = cells[e + 1], j = cells[e + 2], q = j * W + i, o = V(q, k) < 0, me = at(i, k, j); for (let d = 0; d < 3; d++) { const w = V(q + (d === 0 ? 1 : d === 2 ? W : 0), k + (d === 1 ? 1 : 0)) < 0; if (w === o) continue; const p = d === 0 ? at(i, k - 1, j) : d === 1 ? at(i, k, j - 1) : at(i - 1, k, j), r = d === 0 ? at(i, k - 1, j - 1) : d === 1 ? at(i - 1, k, j - 1) : at(i - 1, k - 1, j), s = d === 0 ? at(i, k, j - 1) : d === 1 ? at(i - 1, k, j) : at(i, k - 1, j); if (p < 0 || r < 0 || s < 0) continue; if (o) idx.push(me, p, r, me, r, s); else idx.push(me, r, p, me, s, r); } } };
  for (let e = 0; e < cells.length; e += 9000) { sew(e, Math.min(cells.length, e + 9000)); yield 'sew'; }
  T.v = val; return { pos, idx };
}
const EDGES = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];

// ---------- fallen blocks ----------
/** the points and triangles of a ball: twenty faces, each cut in (d + 1) x (d + 1) */
const ball = {}, sphere = d => ball[d] ||= (() => { const t = (1 + Math.sqrt(5)) / 2, X = [[-1, t, 0], [1, t, 0], [-1, -t, 0], [1, -t, 0], [0, -1, t], [0, 1, t], [0, -1, -t], [0, 1, -t], [t, 0, -1], [t, 0, 1], [-t, 0, -1], [-t, 0, 1]], F = [0, 11, 5, 0, 5, 1, 0, 1, 7, 0, 7, 10, 0, 10, 11, 1, 5, 9, 5, 11, 4, 11, 10, 2, 10, 7, 6, 7, 1, 8, 3, 9, 4, 3, 4, 2, 3, 2, 6, 3, 6, 8, 3, 8, 9, 4, 9, 5, 2, 4, 11, 6, 2, 10, 8, 6, 7, 9, 8, 1], key = new Map(), P = [], I = [], mix = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k), n = d + 1;
  const put = p => { const l = len(...p), q = p.map(v => Math.fround(v / l)), k = q.map(v => Math.round(v * 1e4)).join(); let i = key.get(k); if (i === undefined) { key.set(k, i = P.length / 3); P.push(...q); } I.push(i); };
  for (let f = 0; f < F.length; f += 3) { const a = X[F[f]], b = X[F[f + 1]], c = X[F[f + 2]], v = []; for (let i = 0; i <= n; i++) { const u = mix(a, c, i / n), w = mix(b, c, i / n); v[i] = []; for (let j = 0; j <= n - i; j++) v[i][j] = i === n ? u : mix(u, w, j / (n - i)); }
    for (let i = 0; i < n; i++) for (let j = 0; j < 2 * (n - i) - 1; j++) { const k = j >> 1; if (j % 2) { put(v[i][k + 1]); put(v[i + 1][k + 1]); put(v[i + 1][k]); } else { put(v[i][k + 1]); put(v[i + 1][k]); put(v[i][k]); } } }
  return { P, I }; })();
/** a block broken out of the cliff: flat faces that meet at blunt edges, some corners knocked off. d: how fine. Its points and triangles are pushed into `out` { pos, idx, shade } */
export function block(out, x, y, z, s, seed, sy = 0.8, d = 2) {
  const { P, I } = sphere(d), R = rng(seed * 7919 + 13), pl = [], a0 = R() * 6.283, base = out.pos.length / 3; // first the six faces of a brick, out of square, then a few blows on its corners
  for (let i = 0; i < 6; i++) { const t = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]][i], e = () => (R() - 0.5) * 0.5, n = [t[0] + e(), t[1] + e() * 0.7, t[2] + e()], l = len(...n); pl.push([n[0] / l, n[1] / l, n[2] / l, [0.92, 0.92, 0.70, 0.70, 0.74, 0.74][i] * (0.82 + R() * 0.3)]); }
  for (let i = 0; i < 7; i++) { const a = R() * 6.283, h = R() * 1.5 - 0.6, l = len(1, h, 0); pl.push([Math.cos(a) / l, h / l, Math.sin(a) / l, 0.80 + R() * 0.24]); }
  const c = Math.cos(a0), sn = Math.sin(a0), tilt = (R() - 0.5) * 0.5; for (let i = 0; i < P.length; i += 3) { let k = 2; for (const q of pl) { const e = P[i] * q[0] + P[i + 1] * q[1] + P[i + 2] * q[2]; if (e > 0.05) k = Math.min(k, q[3] / e); } k *= s * 1.12 * (1 + 0.05 * noise3(P[i] * 3 + seed, P[i + 1] * 3, P[i + 2] * 3)); const px = P[i] * k, py = (P[i + 1] * k + px * tilt * 0.6) * sy / 0.8, pz = P[i + 2] * k; out.pos.push(x + px * c + pz * sn, y + py, z + pz * c - px * sn); out.shade.push(lerp(0.62, 1, smooth(-0.55, 0.15, P[i + 1])) * (0.92 + 0.12 * R())); }
  for (const i of I) out.idx.push(base + i); return out;
}

// ---------- the crust of an island ----------
/** where the rock shows: 0 turf .. 1 cliff, on the grid of the island, and how much the ground leans (1 = flat) */
export const bare = (G, over) => drain(baring(G, over));
export function* baring(G, over) {
  if (G.bare) return G.bare; const { H, N, cell, ext, S } = G, lean = new Float32Array(N * N).fill(1), A = new Float32Array(N * N), B = new Float32Array(N * N), P0 = (S.plaza || -9) + 1.5, at = i => -ext + i * cell;
  const slope = j => { for (let i = 2; i < N - 2; i++) { const q = j * N + i; if (H[q] < -7) continue; const x = at(i), z = at(j), r = len(x, 0, z); if (r < P0) continue; let gx = (H[q + 1] - H[q - 1]) / (2 * cell), gz = (H[q + N] - H[q - N]) / (2 * cell); const kx = Math.min(H[q] - H[q - 2], H[q] - H[q + 2]) / (2 * cell), kz = Math.min(H[q] - H[q - 2 * N], H[q] - H[q + 2 * N]) / (2 * cell); if (kx > Math.abs(gx)) gx = kx; if (kz > Math.abs(gz)) gz = kz; // the top of a sharp crest is as steep as its two sides
    const ny = lean[q] = 1 / len(gx, 1, gz); let b = smooth(0.80, 0.62, ny); if (over) b = Math.max(b, over(x, z, H[q]));
    if (b < 0.5 && r > P0 + 3.5 && H[q] > 1.5 && G.calm[q] === 0) { const o = smooth(0.21, 0.29, fbm(x * 0.13 + S.seed, z * 0.13 - 4, 2)) * smooth(0.985, 0.94, ny); b = Math.max(b, o * 0.62); } A[q] = b * (G.calm[q] ? 0.3 : 1) * smooth(P0, P0 + 2, r) * (1 - smooth(0.25, 0.6, G.way[q])); } };
  for (let j = 2; j < N - 2; j++) { slope(j); if (j % 24 === 23) yield 'bare'; }
  // a strip of turf less than three metres wide between two faces has nothing to hold on: it is rock too
  const wide = (I, sg) => { const O = new Float32Array(N * N), T = new Float32Array(N * N); for (const [a, b, d] of [[I, T, 1], [T, O, N]]) for (let q = 2 * N; q < N * (N - 2); q++) { const v = a[q] * sg; b[q] = sg * Math.max(v, a[q - d] * sg, a[q + d] * sg, a[q - 2 * d] * sg, a[q + 2 * d] * sg); } return O; }, open = wide(A, 1); yield 'bare'; const shut = wide(open, -1); yield 'bare';
  for (let j = 4; j < N - 4; j++) for (let i = 4; i < N - 4; i++) { const q = j * N + i; if (shut[q] > A[q] && !G.calm[q] && G.way[q] < 0.25 && H[q] > 1.5 && len(at(i), 0, at(j)) > P0 + 2) A[q] = shut[q]; }
  for (let j = 1; j < N - 1; j++) for (let i = 1; i < N - 1; i++) { const q = j * N + i; B[q] = Math.max(A[q] * 0.999, (A[q - 1] + A[q + 1] + A[q - N] + A[q + N]) * 0.25, Math.max(A[q - 1], A[q + 1], A[q - N], A[q + N]) * 0.72); }
  return G.bare ||= { rock: B, lean };
}
const read = (A, G, x, z) => { const u = (x + G.ext) / G.cell, v = (z + G.ext) / G.cell, i = Math.floor(u), j = Math.floor(v); if (i < 0 || j < 0 || i >= G.N - 1 || j >= G.N - 1) return 0; const a = u - i, b = v - j, k = j * G.N + i; return (A[k] * (1 - a) + A[k + 1] * a) * (1 - b) + (A[k + G.N] * (1 - a) + A[k + G.N + 1] * a) * b; };
export const bareAt = (G, x, z) => read(G.bare.rock, G, x, z), leanAt = (G, x, z) => read(G.bare.lean, G, x, z);
/** the broken skin of the cliffs and the rocks that come through the turf. It hangs a little in front of the smooth ground and dives under the grass at its rim */
export function* crusting(G, c, { wild = 1, big = 1 } = {}) {
  const { S } = G, B = G.bare, n = Math.ceil(G.ext * 2 / c), W = n + 1, HH = new Float32Array(W * W), LL = new Float32Array(W * W), RR = new Float32Array(W * W), TT = new Float32Array(W * W), UU = new Float32Array(W * W), near = new Uint8Array(W * W), x0 = -G.ext + 0.001, seed = S.seed % 13 + 1;
  for (let j = 1; j < n; j++) for (let i = 1; i < n; i++) { const q = j * W + i, r = read(B.rock, G, x0 + i * c, x0 + j * c); if (r < 0.03) continue; RR[q] = r; near[q] = 1; }
  const col = (x, z, i, j) => { const q = j * W + i; if (!near[q] && !(i && j && i < n && j < n && (near[q - 1] || near[q + 1] || near[q - W] || near[q + W] || near[q - W - 1] || near[q + W + 1] || near[q - W + 1] || near[q + W - 1]))) return null; const h = HH[q] = Math.max(-5, read(G.H, G, x, z)), l = LL[q] = clamp(read(B.lean, G, x, z), 0.16, 1);
    // on a very steep edge a small step sideways is a tall one upwards: the rock never rises above the ground around it, or it would end in thin needles, and a needle loses its point. On flat ground nothing is hollowed out deeply: the rim of the turf must meet the stone
    let m = h, s = 0, k = 0; if (l < 0.8) for (let e = 0; e < 8; e++) { const o = read(G.H, G, x + Math.cos(e * 0.785) * 1.7, z + Math.sin(e * 0.785) * 1.7); m = Math.max(m, o); s += o / 8; if (o > h - 2) k++; } TT[q] = l < 0.8 && k < 2 ? Math.min(m + 0.45, s + 1.8) : m + 0.85; UU[q] = h - 0.55 - Math.max(0, 0.55 - l) * 22; return [h - 2.3 * wild / l - c, h + 0.6 / l + c]; };
  const f = (x, y, z, q) => { const b = (y - HH[q]) * LL[q]; if (b > 0.62 || b < -2.2) return b; const r = RR[q], w = smooth(0.15, 0.8, r); return Math.max((y - TT[q]) * 0.8, Math.min(y - UU[q], b - face(x, y, z, seed, big, c < 1.7) * lerp(0.45, wild, w) + lerp(0.75, 0, smooth(0.04, 0.55, r)) - (1 - w) * 0.12 - smooth(0.62, 0.86, LL[q]) * smooth(0.34, 0.6, r) * 0.74)); }; // on gentle ground an outcrop is one low rock that stands out of the turf, not a few loose slabs
  const g = yield* netting(c, x0, x0, n, n, col, f), shade = new Float32Array(g.pos.length / 3), dim = (i, to) => { for (; i < to; i++) { face(g.pos[i * 3], g.pos[i * 3 + 1], g.pos[i * 3 + 2], seed, big); const x = g.pos[i * 3], y = g.pos[i * 3 + 1], z = g.pos[i * 3 + 2]; shade[i] = seen.shade * (1 + seen.fresh * 0.45) * lerp(0.66, 1, smooth(-0.1, 0.35, y - read(G.H, G, x, z) + (1 - clamp(read(B.lean, G, x, z) * 1.15)) * 2)); } }; for (let i = 0; i < shade.length; i += 1500) { dim(i, Math.min(shade.length, i + 1500)); yield 'shade'; } if (G.cleft) for (let i = 0; i < shade.length; i++) shade[i] *= 1 - 0.60 * G.cleft(g.pos[i * 3], g.pos[i * 3 + 2]); /* little light goes down a crack */ g.shade = shade;
  // what lies under the turf or deep in the sea is thrown away
  const deep = new Uint8Array(shade.length); for (let i = 0; i < deep.length; i++) { const x = g.pos[i * 3], y = g.pos[i * 3 + 1], z = g.pos[i * 3 + 2]; if (y < -1.8 || read(B.rock, G, x, z) < 0.42 && (read(G.H, G, x, z) - y) * read(B.lean, G, x, z) > 0.30) deep[i] = 1; }
  yield 'crust'; const keep = []; for (let i = 0; i < g.idx.length; i += 3) if (!(deep[g.idx[i]] && deep[g.idx[i + 1]] && deep[g.idx[i + 2]])) keep.push(g.idx[i], g.idx[i + 1], g.idx[i + 2]);
  // crumbs that hold to nothing go too
  const P = new Int32Array(shade.length), sum = new Int32Array(shade.length), root = i => { while (P[i] !== i) i = P[i] = P[P[i]]; return i; }; for (let i = 0; i < P.length; i++) P[i] = i;
  for (let i = 0; i < keep.length; i += 3) { const a = root(keep[i]); P[root(keep[i + 1])] = a; P[root(keep[i + 2])] = a; } yield 'crust'; for (let i = 0; i < keep.length; i += 3) sum[root(keep[i])]++;
  g.idx = []; for (let i = 0; i < keep.length; i += 3) if (sum[root(keep[i])] > 30) g.idx.push(keep[i], keep[i + 1], keep[i + 2]); return g;
}
/** what has fallen: blocks at the foot of the cliffs, on the land and in the shallows, and smaller ones along the beaches. far: only the largest */
export function* falling(G, count, fine) {
  const { H, N, cell, ext, S } = G, R = rng(S.seed * 313 + 5), B = G.bare.rock, out = { pos: [], idx: [], shade: [] }, big = { pos: [], idx: [], shade: [] }, e = Math.round(2.6 / cell), at = i => -ext + i * cell, foot = [], shore = [];
  for (let j = e; j < N - e; j += 2) for (let i = e; i < N - e; i += 2) { const q = j * N + i, h = H[q]; if (h < -1.1 || h > 22 || B[q] > 0.5 || G.calm[q] || G.way[q] > 0.2 || G.top && G.top[q] > -50) continue; const x = at(i), z = at(j); if (S.plaza && len(x, 0, z) < S.plaza + 5) continue; const up = Math.max(H[q - e], H[q + e], H[q - e * N], H[q + e * N]) - h; if (up > 2.2) foot.push([x, z, h, up]); else if (h > -0.5 && h < 0.75) shore.push([x, z, h, 0]); }
  const drop = (x, z, s) => { const u = Math.round((x + ext) / cell), v = Math.round((z + ext) / cell); if (u < 1 || v < 1 || u >= N - 1 || v >= N - 1) return; const o = v * N + u, h = Math.min(H[o], H[o - 1], H[o + 1], H[o - N], H[o + N]); if (h < -2 || G.calm[v * N + u] || G.way[v * N + u] > 0.2) return; const sd = Math.floor(R() * 9000) + 1, sy = 0.6 + R() * 0.3; block(out, x, h + s * (0.16 + R() * 0.2), z, s, sd, sy, s > 1.1 ? fine : s > 0.55 ? 1 : 0); if (s > 0.85) block(big, x, h + s * 0.25, z, s, sd, sy, 1); };
  yield 'debris'; for (let i = 0; i < count && foot.length; i++) { if (i % 8 === 7) yield 'debris'; const [x, z, , up] = foot[Math.floor(R() * foot.length)], s = 0.35 + Math.pow(R(), 2.2) * Math.min(1.5, up * 0.28); drop(x, z, s); for (let k = Math.floor(R() * 4); k > 0; k--) { const a = R() * 6.283, d = s * (1.1 + R() * 1.1); drop(x + Math.cos(a) * d, z + Math.sin(a) * d, s * (0.22 + R() * 0.3)); } }
  for (let i = 0; i < count * 0.35 && shore.length; i++) { if (i % 8 === 7) yield 'debris'; const [x, z] = shore[Math.floor(R() * shore.length)], s = 0.22 + Math.pow(R(), 3) * 0.75; drop(x, z, s); for (let k = Math.floor(R() * 4); k > 0; k--) { const a = R() * 6.283, d = s * 1.3 + R() * 0.9; drop(x + Math.cos(a) * d, z + Math.sin(a) * d, s * (0.3 + R() * 0.4)); } }
  return [out, big];
}
