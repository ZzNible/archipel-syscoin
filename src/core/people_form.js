// The workshop where the inhabitants are made. Cloth is a surface told as a function (folds, hems and cuffs included), hair and straps are strands, faces and hands are sculpted.
// Everything ends in one skinned mesh for each person: indexed, with its matter, its colours and the soft shade of its hollows.
import * as THREE from 'three';
import { KIND, ROUND, settle } from './surface.js';
import { noise3 } from './noise.js';
import { move, facets } from './heap.js';
import { drain } from './works.js';

const { abs, max, min, sqrt, hypot, sin, cos, exp, PI, sign, round } = Math, TAU = PI * 2, FREE = 1000;
export const sat = v => v < 0 ? 0 : v > 1 ? 1 : v, step = (a, b, v) => { const t = sat((v - a) / (b - a)); return t * t * (3 - 2 * t); }, lerp = (a, b, k) => a + (b - a) * k, bell = (v, m, w) => exp(-((v - m) / w) * ((v - m) / w));
/** dyes and skins are never pure: grey(c, k) takes k of their strength away */
export const grey = (c, k) => { const q = col(c).clone(), l = q.r * 0.25 + q.g * 0.62 + q.b * 0.13; return q.lerp(new THREE.Color(l, l, l), k); };
export const col = c => c?.isColor ? c : new THREE.Color(c), mix = (a, b, k) => col(a).clone().lerp(col(b), k), dim = (c, k) => { const q = col(c).clone(); q.r *= k; q.g *= k; q.b *= k; return q; };
/** a smooth line through [x, value, value...] sorted by x, read from a table */
export function curve(keys, n = 96) {
  const m = keys[0].length - 1, x0 = keys[0][0], x1 = keys.at(-1)[0], T = new Float32Array((n + 1) * m); let i = 0;
  for (let s = 0; s <= n; s++) { const x = x0 + (x1 - x0) * s / n; while (i < keys.length - 2 && (x - keys[i + 1][0]) * (x1 - x0) > 0) i++; const a = keys[max(0, i - 1)], b = keys[i], c = keys[i + 1], d = keys[min(keys.length - 1, i + 2)], h = c[0] - b[0], t = (x - b[0]) / h, t2 = t * t, t3 = t2 * t;
    for (let q = 1; q <= m; q++) { const m0 = c === a ? 0 : (c[q] - a[q]) / (c[0] - a[0]) * h, m1 = d === b ? 0 : (d[q] - b[q]) / (d[0] - b[0]) * h; T[s * m + q - 1] = (2 * t3 - 3 * t2 + 1) * b[q] + (t3 - 2 * t2 + t) * m0 + (3 * t2 - 2 * t3) * c[q] + (t3 - t2) * m1; } }
  return (x, q = 0) => { const p = sat((x - x0) / (x1 - x0)) * n, k = min(n - 1, p | 0), f = p - k; return T[k * m + q] * (1 - f) + T[(k + 1) * m + q] * f; };
}

// ---------- surfaces ----------
/** the corners of a sheet of nu x nv faces, seen from one side and from the other: the same few sizes come back all the time */
const FACES = new Map(), faces = (nu, nv) => { const key = nu * 4096 + nv; let L = FACES.get(key); if (L) return L; const S = nu + 1, T = S * (nv + 1) > 65535 ? Uint32Array : Uint16Array; L = [new T(nu * nv * 6), new T(nu * nv * 6)]; let q = 0; for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * S + i, b = a + 1, c = a + S, d = c + 1; for (const v of [a, b, c, b, d, c]) L[0][q++] = v; } for (let i = 0; i < q; i += 3) { L[1][i] = L[0][i + 1]; L[1][i + 1] = L[0][i]; L[1][i + 2] = L[0][i + 2]; } FACES.set(key, L); return L; };
/** a sheet of (nu + 1) x (nv + 1) points: f(u, v, out) writes a point and may answer how much light reaches it (1: all). closed: u goes round. out(x, y, z): from where it is looked at */
export function shell(nu, nv, f, { closed = true, from = null, wide = 1, high = 0 } = {}) {
  const S = nu + 1, n = S * (nv + 1), P = new Float32Array(n * 3), K = new Float32Array(n), U = new Float32Array(n * 2), o = [0, 0, 0]; let len = 0;
  for (let j = 0, q = 0, p = 0; j <= nv; j++) { let g = 0; for (let i = 0; i <= nu; i++, q++, p += 3) { const k = f(i / nu, j / nv, o), x = o[0], y = o[1], z = o[2]; P[p] = x; P[p + 1] = y; P[p + 2] = z; K[q] = k ?? 1; if (j && !high) { const r = p - S * 3, a = x - P[r], b = y - P[r + 1], c = z - P[r + 2]; g += sqrt(a * a + b * b + c * c); } } len += g / S; const v = high ? j / nv * high : len; for (let i = 0, r = (q - S) * 2; i <= nu; i++, r += 2) { U[r] = i / nu * wide; U[r + 1] = v; } }
  return sheet(P, K, U, nu, nv, closed, from);
}
/** the normals of a sheet, then which of its sides is outside */
function sheet(P, K, U, nu, nv, closed, from) {
  const S = nu + 1, R = S * 3, N = new Float32Array(P.length); let turn = 0;
  for (let j = 0; j < nv; j++) for (let i = 0, a = j * R; i < nu; i++, a += 3) { // two triangles for each face: a b c, b d c
    const b = a + 3, c = a + R, d = c + 3, bx = P[b], by = P[b + 1], bz = P[b + 2], cx = P[c], cy = P[c + 1], cz = P[c + 2]; let x1 = bx - P[a], y1 = by - P[a + 1], z1 = bz - P[a + 2], x2 = cx - P[a], y2 = cy - P[a + 1], z2 = cz - P[a + 2], x = y1 * z2 - z1 * y2, y = z1 * x2 - x1 * z2, z = x1 * y2 - y1 * x2;
    N[a] += x; N[a + 1] += y; N[a + 2] += z; N[b] += x; N[b + 1] += y; N[b + 2] += z; N[c] += x; N[c + 1] += y; N[c + 2] += z; x1 = P[d] - bx; y1 = P[d + 1] - by; z1 = P[d + 2] - bz; x2 = cx - bx; y2 = cy - by; z2 = cz - bz; x = y1 * z2 - z1 * y2; y = z1 * x2 - x1 * z2; z = x1 * y2 - y1 * x2;
    N[b] += x; N[b + 1] += y; N[b + 2] += z; N[d] += x; N[d + 1] += y; N[d + 2] += z; N[c] += x; N[c + 1] += y; N[c + 2] += z; }
  if (closed) for (let a = 0, e = nu * 3; a < N.length; a += R) for (let q = a; q < a + 3; q++) { const v = N[q] + N[q + e]; N[q] = v; N[q + e] = v; }
  for (let i = 0; i < N.length; i += 3) { const x = N[i], y = N[i + 1], z = N[i + 2], l = sqrt(x * x + y * y + z * z) || 1; N[i] = x / l; N[i + 1] = y / l; N[i + 2] = z / l; }
  for (let j = 0; j <= nv; j++) { const a = j * R; let x = 0, y = 0, z = 0; if (from) { x = from[0]; y = from[1]; z = from[2]; } else for (let i = 0, q = a; i < nu; i++, q += 3) { x += P[q] / nu; y += P[q + 1] / nu; z += P[q + 2] / nu; } for (let q = a; q < a + R; q += 3) turn += (P[q] - x) * N[q] + (P[q + 1] - y) * N[q + 1] + (P[q + 2] - z) * N[q + 2]; }
  if (turn < 0) for (let i = 0; i < N.length; i++) N[i] = -N[i]; return { P, N, K, U, idx: faces(nu, nv)[turn < 0 ? 1 : 0] };
}
/** a smooth path through a few points: t => [x, y, z] */
export const path = (Q, loop = false) => { const n = Q.length, m = loop ? n : n - 1, at = i => Q[loop ? ((i % n) + n) % n : i < 0 ? 0 : i >= n ? n - 1 : i]; return t => { const x = min(t, 0.99999) * m, i = x | 0, f = x - i, a = at(i - 1), b = at(i), c = at(i + 1), d = at(i + 2), r = [0, 0, 0]; for (let q = 0; q < 3; q++) { const A = a[q], B = b[q], C = c[q], D = d[q]; r[q] = 0.5 * (2 * B + (C - A) * f + (2 * A - 5 * B + 4 * C - D) * f * f + (3 * B - A - 3 * C + D) * f * f * f); } return r; }; };
const always = v => () => v; let _cos = new Float64Array(64), _sin = new Float64Array(64);
/**
 * A strand: a lock of hair, a strap, a scarf, a rim, a rod. p: points or t => point ; w, t: half width and half thickness (number or t => number) ; up: which way its flat side looks ([x, y, z] or (point, t) => vector) ;
 * sq: 1 round, less is square ; groove: [how many, how deep] ; loop: closed on itself
 */
export function strand(p, { w = 0.01, t = w, n = 6, m = 8, up = [0, 1, 0], sq = 1, groove = null, loop = false, ends = !loop, wave = 0 } = {}) {
  const F = typeof p === 'function' ? p : path(p, loop), W = typeof w === 'function' ? w : always(w), H = typeof t === 'function' ? t : always(t), M = ends ? m + 2 : m, S = n + 1, P = new Float32Array(S * (M + 1) * 3), K = new Float32Array(S * (M + 1)).fill(1), U = new Float32Array(S * (M + 1) * 2), L = new Float64Array(M + 1), e = 0.5 / m, [gn, gd] = groove || [0, 0]; let len = 0, x0 = 0, y0 = 0, z0 = 0; if (_cos.length < S) { _cos = new Float64Array(S); _sin = new Float64Array(S); }
  for (let i = 0; i <= n; i++) { const a = i / n * TAU, x = cos(a), y = sin(a); _cos[i] = sq === 1 ? x : sign(x) * abs(x) ** sq; _sin[i] = sq === 1 ? y : sign(y) * abs(y) ** sq; }
  for (let j = 0, q = 0, k = 0; j <= M; j++) {
    const s = ends ? (j === 0 ? 0 : j === M ? 1 : (j - 1) / m) : j / m, c = F(s), cx = c[0], cy = c[1], cz = c[2], a = F(loop ? (s - e + 1) % 1 : max(0, s - e)), b = F(loop ? (s + e) % 1 : min(1, s + e)); let tx = b[0] - a[0], ty = b[1] - a[1], tz = b[2] - a[2], l = sqrt(tx * tx + ty * ty + tz * tz) || 1; tx /= l; ty /= l; tz /= l;
    const u = typeof up === 'function' ? up(c, s) : up, d = u[0] * tx + u[1] * ty + u[2] * tz; let nx = u[0] - tx * d, ny = u[1] - ty * d, nz = u[2] - tz * d; l = sqrt(nx * nx + ny * ny + nz * nz) || 1; nx /= l; ny /= l; nz /= l; const bx = ty * nz - tz * ny, by = tz * nx - tx * nz, bz = tx * ny - ty * nx, rw = W(s), rt = H(s), tip = ends && (j === 0 || j === M) ? 0 : 1, turn = wave * (j / M);
    if (j) { const x = cx - x0, y = cy - y0, z = cz - z0; len += sqrt(x * x + y * y + z * z); } L[j] = j / M; x0 = cx; y0 = cy; z0 = cz;
    for (let i = 0; i <= n; i++, q += 3, k++) { let g = tip; if (groove) { const v = cos(i / n * TAU * gn + turn); g = (1 + gd * v) * tip; K[k] = 1 - 0.35 * sat(0.5 - 0.5 * v); } const X = _cos[i] * rw * g, Y = _sin[i] * rt * g; P[q] = cx + bx * X + nx * Y; P[q + 1] = cy + by * X + ny * Y; P[q + 2] = cz + bz * X + nz * Y; } }
  const wide = TAU * (W(0.5) + H(0.5)) / 2; for (let j = 0, r = 0; j <= M; j++) for (let i = 0; i <= n; i++, r += 2) { U[r] = i / n * wide; U[r + 1] = L[j] * len; } return sheet(P, K, U, n, M, true, null);
}

// ---------- the collector ----------
/** matters whose grain runs along the piece */
const LONG = new Set(['hair', 'wood', 'brass', 'iron', 'metal', 'leather', 'straw', 'rope'].map(k => KIND[k])), SIZE = { cloth: 4.2, brass: 5, metal: 5, iron: 5 }, WORDS = { p: 3, q: 3, c: 3, S: 4, U: 4, I: 4, W: 4 };
/** room for some points: place, normal, colour, the two attributes of surface.js, four bones and their weights */
const block = size => ({ size, n: 0, p: new Float32Array(size * 3), q: new Float32Array(size * 3), c: new Float32Array(size * 3), S: new Uint8Array(size * 4), U: new Float32Array(size * 4), I: new Uint8Array(size * 4), W: new Float32Array(size * 4) });
export class Work {
  /** q: 2 near and strong, 1 ordinary phone, 0 far away or weak device ; B: name of a bone => its number */
  constructor(q, B) { this.q = q; this.B = B; this.L = []; this.seed = 5; this.b = null; /** the bone on the other side, by name and by number */ this.R = {}; for (const k in B) this.R[k] = B[k.replace(/[LR]$/, e => e === 'L' ? 'R' : 'L')]; this.back = []; for (const k in B) this.back[B[k]] = this.R[k]; }
  /** picks a number by fineness */
  k(hi, mid, lo) { return this.q > 1 ? hi : this.q > 0 ? mid : lo; }
  /** room for n points in a block, from its point `n` on */
  room(n) { let b = this.b; if (!b || b.n + n > b.size) b = this.b = block(max(n, b ? min(b.size * 2, 8192) : 1024)); return b; }
  /**
   * g: a sheet, a sculpted form or any geometry of three ; color: a colour or (x, y, z, nx, ny, nz) => colour ; bone: name or (x, y, z) => [name, weight, ...] ; m: matrix ; size: how fine its matter is laid ; both: also its mirror image on the other side (names of bones ending with L become R) ; 'R': only that image
   */
  add(g, color, bone = 'chest', kind = 'cloth', { m = null, size = SIZE[kind] || 2, both = false, shade = 1, hide = null } = {}) {
    const id = KIND[kind] ?? 0, long = LONG.has(id), form = g.P ? null : g.attributes, soft = !!g.P || !!g.userData?.free, A = g.P || form.position.array, C = g.P ? g.N : form.normal?.array, I = g.P ? g.idx : g.index?.array, n = soft || !I ? A.length / 3 : I.length, K = g.P ? g.K : null, V = g.P ? g.U : null, b = this.room(n), o = b.n, { p, q, U, S } = b; b.n += n; let ix = soft ? I : null;
    if (soft || !I) { p.set(A, o * 3); if (C) q.set(C, o * 3); } else for (let i = 0, j = o * 3; i < n; i++, j += 3) { const v = I[i] * 3; p[j] = A[v]; p[j + 1] = A[v + 1]; p[j + 2] = A[v + 2]; if (C) { q[j] = C[v]; q[j + 1] = C[v + 1]; q[j + 2] = C[v + 2]; } } if (!C) facets(p, q, o, n);
    if (!soft) { let uv = null; if (form.uv && ROUND.has(g.type)) { uv = form.uv.array; if (I) { const u = uv; uv = new Float32Array(n * 2); for (let i = 0; i < n; i++) { const v = I[i] * 2; uv[i * 2] = u[v]; uv[i * 2 + 1] = u[v + 1]; } } } settle(g, p, q, uv, o, n, m, id, 0, S, U, I ? null : g.boundingBox); }
    if (m) move(p, q, o, n, m); const z = o + n; if (soft) for (let i = o, k = o * 3, j = o * 4, e = 0; i < z; i++, k += 3, j += 4, e += 2) { let u, v; if (V) { u = V[e]; v = V[e + 1]; } else { u = abs(q[k]) > abs(q[k + 2]) ? p[k + 2] : p[k]; v = p[k + 1]; } U[j] = (long ? v : u) * size; U[j + 1] = (long ? u : v) * size; U[j + 2] = U[j + 3] = FREE; S[j] = id; S[j + 2] = 255; S[j + 3] = 2; }
    if (hide) { const h = new Uint8Array(n); for (let i = 0, k = o * 3; i < n; i++, k += 3) h[i] = hide(p[k], p[k + 1], p[k + 2]) ? 1 : 0; const keep = []; for (let i = 0; i < ix.length; i += 3) if (!(h[ix[i]] && h[ix[i + 1]] && h[ix[i + 2]])) keep.push(ix[i], ix[i + 1], ix[i + 2]); ix = keep; }
    let big = typeof bone === 'string' && bone.startsWith('tool'); if (!big) for (let k = o * 3; k < o * 3 + 3 && !big; k++) { let a = Infinity, e = -Infinity; for (let i = k; i < z * 3; i += 3) { const v = p[i]; if (v < a) a = v; if (v > e) e = v; } big = e - a > 0.115; }
    const piece = { b, o, n, ix, t: ix ? ix.length : n, over: both === 'R', big, glow: kind === 'plain' }, twin = both && both !== 'R' ? this.copy(piece) : null; this.dye(piece, color, bone, K, shade); if (twin) this.dye(twin, color, bone, K, shade, piece); return this;
  }
  /** the same points once more, for the other side of the body */
  copy(l) { const b = this.room(l.n), o = b.n, a = l.b, u = l.o, v = u + l.n; b.n += l.n; b.p.set(a.p.subarray(u * 3, v * 3), o * 3); b.q.set(a.q.subarray(u * 3, v * 3), o * 3); b.S.set(a.S.subarray(u * 4, v * 4), o * 4); b.U.set(a.U.subarray(u * 4, v * 4), o * 4); return { ...l, b, o, over: true }; }
  /** colours and bones of a piece. l.over: it is turned over to the other side of the body here ; first: the piece it is the image of */
  dye(l, color, bone, K, shade, first = null) {
    const { b: { p, q, c, S, I, W }, o, n, over } = l, { B, R } = this, sd = (this.seed++ * 37 + 11) % 256, fn = typeof color === 'function', cc = fn ? null : col(color), rigid = typeof bone === 'string' ? (over && bone.endsWith('L') ? R[bone] : B[bone]) : -1;
    for (let i = 0, j = o * 3, k = o * 4; i < n; i++, j += 3, k += 4) {
      const x = p[j], y = p[j + 1], z = p[j + 2], h = fn ? color(over ? -x : x, y, z, q[j], q[j + 1], q[j + 2]) : cc, e = (K ? K[i] : 1) * shade; c[j] = h.r * e; c[j + 1] = h.g * e; c[j + 2] = h.b * e; S[k + 1] = sd;
      if (rigid >= 0) { I[k] = rigid; W[k] = 1; } else if (first) { const f = first.o * 4 + i * 4, G = first.b; for (let v = 0; v < 4; v++) { I[k + v] = this.back[G.I[f + v]]; W[k + v] = G.W[f + v]; } } else { const w = bone(x, y, z), m = min(w.length, 8), T = over ? R : B; let s = 0; for (let v = 1; v < m; v += 2) s += w[v]; for (let v = 0; v < m; v += 2) { I[k + v / 2] = T[w[v]]; W[k + v / 2] = w[v + 1] / s; } }
      if (over) { p[j] = -x; q[j] = -q[j]; } }
    this.L.push(l);
  }
  /** round: [x, y, z, r] volumes that take light away from what is near them */
  build(round) { return drain(this.building(round)); }
  /** the same as build(), for a work: it can be left on the way */
  *building(round = []) {
    const L = this.L; L.sort((a, b) => b.big - a.big); let n = 0, t = 0, big = 0, o = 0, x = 0, done = 0; for (const l of L) { if (l.big) big += l.t; n += l.n; t += l.t; } const out = {}, X = n > 65535 ? new Uint32Array(t) : new Uint16Array(t), D = round.map(([x, y, z, r]) => [x, y, z, r, r * r * 1.3, r * r * 30]);
    for (const k in WORDS) out[k] = new (k === 'S' || k === 'I' ? Uint8Array : Float32Array)(n * WORDS[k]);
    for (const l of L) { const { b, ix } = l, m = l.n; if (!l.glow) for (let i = l.o * 3, e = i + m * 3, { p, q, c } = b; i < e; i += 3) { const x = p[i], y = p[i + 1], z = p[i + 2], u = q[i], v = q[i + 1], w = q[i + 2]; let k = 1; for (let s = 0; s < D.length; s++) { const V = D[s], dx = V[0] - x, dy = V[1] - y, dz = V[2] - z, d2 = dx * dx + dy * dy + dz * dz; if (d2 < V[4] || d2 > V[5]) continue; const h = (dx * u + dy * v + dz * w) / sqrt(d2) * 0.75 + 0.25; if (h > 0) k *= 1 - min(0.8, h * V[3] * V[3] / d2); } c[i] *= k; c[i + 1] *= k * 0.98 + 0.02 * k * k; c[i + 2] *= k; }
      for (const k in WORDS) { const w = WORDS[k]; out[k].set(b[k].subarray(l.o * w, (l.o + m) * w), o * w); } const f = l.over ? 1 : 0, g = 1 - f; for (let i = 0; i < l.t; i += 3) { X[x++] = (ix ? ix[i + f] : i + f) + o; X[x++] = (ix ? ix[i + g] : i + g) + o; X[x++] = (ix ? ix[i + 2] : i + 2) + o; } o += m; if ((done += m) > 1500) { done = 0; yield; } }
    const g = new THREE.BufferGeometry(), at = (k, a) => g.setAttribute(k, new THREE.BufferAttribute(out[a], WORDS[a])); at('position', 'p'); at('normal', 'q'); at('color', 'c'); at('aS', 'S'); at('aU', 'U'); at('skinIndex', 'I'); at('skinWeight', 'W'); g.setIndex(new THREE.BufferAttribute(X, 1)); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.9, 0), 1.7); g.userData.big = big; this.L = []; this.b = null; return g;
  }
}

// ---------- the body under the clothes, and what the tailor puts on it ----------
/** height, half width, depth in front, depth behind (metres, feet on y = 0) */
const TORSO = [[1.318, 0.060, 0.044, 0.062], [1.285, 0.066, 0.050, 0.070], [1.262, 0.104, 0.056, 0.080], [1.243, 0.150, 0.066, 0.088], [1.215, 0.180, 0.078, 0.095], [1.165, 0.190, 0.094, 0.099], [1.10, 0.186, 0.106, 0.099], [1.02, 0.168, 0.104, 0.090], [0.95, 0.154, 0.099, 0.082], [0.88, 0.161, 0.100, 0.090], [0.81, 0.174, 0.104, 0.108], [0.72, 0.178, 0.104, 0.113], [0.4, 0.178, 0.104, 0.113]];
const TT = curve(TORSO, 160);
/**
 * A garment that covers the trunk, from the neck to its hem. at(a, y, off): the point of its skin at an angle (0 in front, PI behind) and a height: straps, buttons, pockets and belts are laid on it.
 */
export function garment({ hem = 0.5, flare = 0.24, deep = 0.84, fold = 0.07, nf = 6, seed = 1, w = 1, d = 1, belly = 0, bust = 0, hip = 0, ease = 0.006, cinch = 0, waist = 0.9, slack = 1, top = 1.31 } = {}) {
  const s1 = seed * 1.7, s2 = seed * 2.9 + 1, s3 = seed * 4.1 + 2;
  const at = (a, y, off, o) => { if (a > PI) a -= TAU; else if (a < -PI) a += TAU;
    const s = sin(a), c = cos(a), k = sat((waist - y) / (waist - hem)), yb = max(y, 0.72); let rx = TT(yb, 0) * w + ease, rf = TT(yb, 1) * d + ease, rb = TT(yb, 2) * d + ease;
    if (y < 1.24) { rf += belly * bell(y, 0.93, 0.10); rx += (belly * 0.5 + hip) * bell(y, 0.84, 0.10); if (bust && c > 0) rf += bust * bell(y, 1.115, 0.05) * bell(abs(a), 0.55, 0.42); }
    if (cinch) { const e = 1 - cinch * bell(y, waist, 0.028) + 0.045 * (bell(y, waist + 0.05, 0.03) + bell(y, waist - 0.045, 0.03)); rx *= e; rf *= e; rb *= e; }
    if (k > 0) { const e = k ** 0.9; rx = lerp(rx, flare, e); rf = lerp(rf, flare * deep, e); rb = lerp(rb, flare * deep * 1.06, e); }
    let h = 0, sh = 1; // the folds: born at the waist, deep at the hem, never evenly spaced
    if (k > 0) { const q = a + 0.24 * sin(a * 2 + s1) + 0.13 * sin(a * 3 + s2) + 0.16 * sin(y * 7 + s3) * k; h = 0.62 * cos(nf * q + s3) + 0.38 * cos((nf * 2 - 1) * q + s1); const g = k ** 1.1 * fold; const m = 1 + g * (h > 0 ? h * 0.8 : h); rx *= m; rf *= m; rb *= m; sh -= 0.66 * sat(-h) * sat(k * 2.2) * min(1, fold * 14); }
    { const wr = noise3(a * 2.2 + s1, y * 11 + abs(a - PI * sign(a)) * 2.4, s2) * bell(y, 1.0, 0.22), z = noise3(a * 4.5 + s2, y * 26 - abs(a) * 3, s3) * bell(y, waist + 0.07, 0.10); const e = (wr * 0.015 + z * 0.009) * slack; rx += e; rf += e; rb += e; sh += min(0, e * 30); }
    rx += off; rf += off; rb += off; o[0] = rx * sign(s) * abs(s) ** 0.84; o[1] = y - 0.016 * k * k * h * min(1, fold * 12); o[2] = (c > 0 ? rf : rb) * sign(c) * abs(c) ** 0.88 - 0.010; return sh;
  };
  const P = (a, y, off = 0) => { const o = [0, 0, 0]; at(a, y, off, o); return o; };
  return { at, P, hem, waist, top, w,
    /** which way the skin looks */
    N(a, y) { const p = P(a - 0.04, y), q = P(a + 0.04, y), r = P(a, y - 0.012), s = P(a, y + 0.012), u = [q[0] - p[0], q[1] - p[1], q[2] - p[2]], v = [s[0] - r[0], s[1] - r[1], s[2] - r[2]], n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = hypot(...n) || 1, e = n[0] * sin(a) + n[2] * cos(a) < 0 ? -1 : 1; return n.map(x => x / l * e); },
    /** the garment itself, its hem turned inside */
    cloth(o, nu = o.k(60, 42, 24), nv = o.k(34, 23, 13)) { return shell(nu, nv + 2, (u, v, out) => { const j = round(v * (nv + 2)), y = j < 2 ? hem + (j ? 0 : 0.06) : lerp(hem, top, ((j - 2) / nv) ** 0.92); return at((u - 0.5) * TAU, y, j < 2 ? -0.010 : 0, out) * (j < 2 ? 0.35 : 1 - 0.14 * bell(y, hem + 0.012, 0.006)); }, { wide: 1.15 }); },
    /** weights: the hips above, then the skirt that follows late, and a little of each leg */
    skin: (x, y) => { if (y > waist + 0.03) return ['chest', 1]; const c = step(waist - 0.05, waist + 0.03, y), k = sat((waist - 0.04 - y) / max(0.2, waist - hem)) , l = step(-0.07, 0.07, x), g = k * 0.5; return ['chest', c, 'hips', (1 - c) * (1 - k) + 0.001, 'skirt', k * 0.5 + 0.0001, l > 0.5 ? 'legL' : 'legR', g * abs(l * 2 - 1) + 0.0001]; },
    /** a flat piece laid on the garment: a pocket, a bib, an apron, a lapel. x0, x1: angles (number or v => number) */
    patch(o, x0, x1, y0, y1, { th = 0.006, off = 0.001, nu = o.k(12, 8, 5), nv = o.k(10, 7, 4), sag = 0, round: rd = 0.12, puff = 0 } = {}) { const A = typeof x0 === 'function' ? x0 : () => x0, Z = typeof x1 === 'function' ? x1 : () => x1; return shell(nu + 2, nv + 2, (u, v, out) => { const i = round(u * (nu + 2)), j = round(v * (nv + 2)), edge = i === 0 || j === 0 || i === nu + 2 || j === nv + 2, U = sat((i - 1) / nu), V = sat((j - 1) / nv), cu = abs(U * 2 - 1), cv = abs(V * 2 - 1), cut = V < 0.3 ? rd * (1 - V / 0.3) ** 2 : 0, a = lerp(A(V), Z(V), 0.5 + (U - 0.5) * (1 - cut)), y = lerp(y0, y1, V) - sag * (1 - (U * 2 - 1) ** 2) * (1 - V); const k = at(a, y, (edge ? off - 0.004 : off + th + puff * (1 - cu ** 4) * (1 - cv ** 4)) + 0.0015 * noise3(U * 5, V * 5, seed), out); return k * (edge ? 0.45 : cu > 0.98 || cv > 0.98 ? 0.8 : 1); }, { closed: false, from: P((A(0.5) + Z(0.5)) / 2, (y0 + y1) / 2, -0.4) }); },
    /** a band laid on it through points [angle, height] */
    band(L, wd, th, { m = 24, n = 6, off = 0, loop = false, groove = null } = {}) { const F = path(L.map(([a, y]) => [a, y, 0]), false), N = this.N; return strand(s => { const [a, y] = F(s); return P(a, y, off + th * 0.6); }, { w: wd, t: th, m, n, sq: 0.5, loop, groove, ends: !loop, up: (p, s) => { const [a, y] = F(s); return N(a, y); } }); },
    /** a belt that closes on itself */
    ring(y, wd, th, { m = 30, n = 6, off = 0, tilt = 0 } = {}) { const N = this.N; return strand(s => { const a = s * TAU - PI; return P(a, y + tilt * cos(a), off + th * 0.6); }, { w: wd, t: th, m, n, sq: 0.45, loop: true, up: (p, s) => N(s * TAU - PI, y) }); },
    /** a matrix that sets a button flat on it */
    set(a, y, off = 0, turn = 0) { const p = P(a, y, off), n = this.N(a, y), q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), new THREE.Vector3(...n)); return new THREE.Matrix4().compose(new THREE.Vector3(...p), q.multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), turn)), new THREE.Vector3(1, 1, 1)); },
  };
}

/** the left arm: height, x, z, radius */
const ARM = curve([[1.250, 0.158, -0.010, 0.010], [1.238, 0.163, -0.010, 0.036], [1.205, 0.172, -0.010, 0.0535], [1.14, 0.189, -0.011, 0.0545], [1.05, 0.208, -0.012, 0.0525], [0.965, 0.222, -0.012, 0.050], [0.90, 0.228, -0.006, 0.050], [0.82, 0.233, 0.004, 0.044], [0.735, 0.238, 0.012, 0.037]], 64);
export const armAt = (y, q) => ARM(y, q), bend = (x, y) => { const k = step(0.925, 1.005, y); return ['armL', k, 'foreL', 1 - k]; };
/** a sleeve from the shoulder to `end`, creased at the elbow and above the cuff */
export function sleeve(o, { end = 0.745, r = 1, bell: b = 0, ease = 0.004, seed = 1, slack = 1, dx = 0 } = {}) {
  const nu = o.k(24, 16, 10), nv = o.k(26, 18, 10); return shell(nu, nv + 2, (u, v, out) => { const j = round(v * (nv + 2)), t = sat(j / nv), y = j > nv ? end + (j === nv + 1 ? 0 : 0.03) : lerp(1.250, end, t), a = u * TAU, s = sin(a), c = cos(a), fr = sat(0.5 + 0.5 * cos(a - 0.4)); let R = ARM(y, 2) * r + ease * step(1.252, 1.21, y) + b * step(1.0, end, y) ** 1.6;
    const el = bell(y, 0.965, 0.055), cu = bell(y, end + 0.05, 0.05), z = sin((y - 0.965) * 175 + 1.8 * sin(a + seed) + seed) * el * (0.35 + 0.65 * fr) + sin((y - end) * 190 + 2.2 * sin(a * 2 + seed)) * cu * 0.75, w = noise3(s * 1.6 + seed, y * 13, c * 1.6) * 0.7; const e = (z * 0.0060 + w * 0.0078) * slack; R += e; if (j > nv) R -= 0.007;
    out[0] = ARM(y, 0) + dx + s * R; out[1] = y + 0.003 * sin(a * 3 + seed) * step(0.9, 1, t) * slack; out[2] = ARM(y, 1) + c * R * 0.96; return (j > nv ? 0.3 : 1) * (1 + min(0, e * 45)); }, { wide: 0.34 });
}
/** a bare arm */
export const bareArm = (o, { from = 1.0, r = 1, dx = 0 } = {}) => shell(o.k(18, 12, 8), o.k(12, 9, 6), (u, v, out) => { const y = lerp(from, 0.722, v), a = u * TAU, R = ARM(y, 2) * (y > 0.93 ? 0.84 : lerp(0.72, 0.92, step(0.74, 0.90, y))) * r * (1 + 0.08 * bell(y, 0.885, 0.05) * cos(a * 2 + 0.8)); out[0] = ARM(y, 0) + dx + sin(a) * R * 0.94; out[1] = y; out[2] = ARM(y, 1) + cos(a) * R; return 1; });
/** a trouser leg: the left one */
export const LEG = curve([[0.80, 0.080, 0.0, 0.088], [0.70, 0.084, 0.0, 0.084], [0.55, 0.090, 0.004, 0.070], [0.42, 0.093, 0.008, 0.058], [0.30, 0.094, 0.0, 0.058], [0.20, 0.095, -0.006, 0.050], [0.10, 0.095, -0.010, 0.048]], 64);
export const knee = (x, y) => { const k = step(0.36, 0.47, y); return ['legL', k, 'shinL', 1 - k]; };
export function trouser(o, { end = 0.24, r = 1, seed = 1, wide = 0, tuck = 0 } = {}) {
  const nv = o.k(20, 13, 7); return shell(o.k(20, 13, 8), nv + 1, (u, v, out) => { const j = round(v * (nv + 1)), y = j > nv ? end + 0.02 : lerp(0.80, end, j / nv), a = u * TAU, z = sin((y - 0.41) * 120 + 2 * sin(a + seed)) * bell(y, 0.41, 0.06) + 1.2 * sin((y - end) * 130 + 2 * sin(a * 2 + seed)) * bell(y, end + 0.05, 0.06), e = z * 0.006 + noise3(sin(a) * 1.5, y * 10, cos(a) * 1.5 + seed) * 0.006, R = LEG(y, 2) * r + wide * step(0.6, end, y) + e - (j > nv ? 0.008 : 0) + (tuck ? 0.010 * bell(y, tuck + 0.045, 0.030) - 0.024 * step(tuck + 0.030, tuck - 0.005, y) : 0); out[0] = LEG(y, 0) + sin(a) * R; out[1] = y; out[2] = LEG(y, 1) + cos(a) * R; return (j > nv ? 0.3 : 1) * (1 + min(0, e * 40)) * (1 - 0.3 * step(0.6, 0.74, y)); }, { wide: 0.4 });
}
/** something turned: rings [radius, height], bent by f(angle, t, radius, height) => [radius, height, light?, dx?, dz?] */
export const turned = (prof, nu, nv, f = null, smooth = true) => { const K = smooth ? null : 1, n = prof.length - 1, at = t => { const x = min(t, 0.99999) * n, i = x | 0, q = x - i, a = prof[max(0, i - 1)], b = prof[i], c = prof[i + 1], d = prof[min(n, i + 2)]; if (K) return [lerp(b[0], c[0], q), lerp(b[1], c[1], q)]; const h = k => 0.5 * (2 * b[k] + (c[k] - a[k]) * q + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * q * q + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * q * q * q); return [max(0, h(0)), h(1)]; }; return shell(nu, nv, (u, v, o) => { const a = (u - 0.5) * TAU, [r, y] = at(v), e = f ? f(a, v, r, y) : [r, y]; o[0] = sin(a) * e[0] + (e[3] || 0); o[1] = e[1]; o[2] = cos(a) * e[0] + (e[4] || 0); return e[2] ?? 1; }, { wide: 0.9 }); };
