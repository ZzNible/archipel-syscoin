// Masonry: walls laid stone by stone. Every stone has its own size, its own grey, its own worn corners; joints are real hollows, openings are real holes.
// It costs little: a stone of a round wall is 18 to 24 triangles, a loose one 12 to 44, and everything is merged by the Builder.
//   const S = soups(6); courses(S, { R: y => 2, y0: 0, y1: 3 }); S.forEach(s => s.into(builder, 'stone', matrix));
import { THREE } from '../core/kit.js';
import { rng, clamp, noise3 } from '../core/noise.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { patch } from '../core/env.js';
import { current } from '../core/quality.js';
import { grow } from '../core/foliage.js';
import { drain } from '../core/works.js';

const TAU = Math.PI * 2, FREE = 1000, { sin, cos, abs, max, min, round, floor, hypot, sqrt } = Math, _c = Object.assign(new THREE.Color(), { pure: true });
/** colours in linear light, mixed without any class: [r, g, b] */
const HUES = new Map(); export const hue = h => { let v = HUES.get(h); if (!v) { _c.set(h); HUES.set(h, v = [_c.r, _c.g, _c.b]); } return v; };
export const mix = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k], shade = (a, k) => [a[0] * k, a[1] * k, a[2] * k];

/** the points of the stone, the ring or the arch that is being made, before its faces are written: 13 numbers each, as in a Soup. Only used between two breaths of a work */
let T = new Float64Array(13 * 1024); const table = n => T.length < n * 13 ? T = new Float64Array(n * 26) : T;
const point = (o, x, y, z, nx, ny, nz, u, v, hu, hv, c) => { o *= 13; T[o] = x; T[o + 1] = y; T[o + 2] = z; T[o + 3] = nx; T[o + 4] = ny; T[o + 5] = nz; T[o + 6] = u; T[o + 7] = v; T[o + 8] = hu; T[o + 9] = hv; T[o + 10] = c[0]; T[o + 11] = c[1]; T[o + 12] = c[2]; };
const put = (f, i, o) => { for (let k = 0; k < 13; k++) f[i + k] = T[o + k]; };
/** a heap of triangles that remember where they lie on their stone: place (3 numbers), normal (3), where on the stone (4), colour (3). plain: loose stones are drawn without their worn edges when the device is weak (0), or when they are small (1) */
export class Soup {
  constructor() { this.f = new Float32Array(1024 * 13); this.i = 0; this.plain = current().veg >= 1 ? 2 : current().veg > 0.5 ? 1 : 0; }
  room(n) { let f = this.f; if (this.i + n * 13 > f.length) { f = new Float32Array(f.length * 2); f.set(this.f); this.f = f; } return f; }
  three(a, b, c) { const f = this.room(3), i = this.i; put(f, i, a * 13); put(f, i + 13, b * 13); put(f, i + 26, c * 13); this.i = i + 39; }
  /** four points of the table in turn; the side that shows is the side of the normals */
  four(a, b, c, d) {
    a *= 13; b *= 13; c *= 13; d *= 13; const f = this.room(6), i = this.i, x1 = T[b] - T[a], y1 = T[b + 1] - T[a + 1], z1 = T[b + 2] - T[a + 2], x2 = T[d] - T[a], y2 = T[d + 1] - T[a + 1], z2 = T[d + 2] - T[a + 2], back = (y1 * z2 - z1 * y2) * (T[a + 3] + T[c + 3]) + (z1 * x2 - x1 * z2) * (T[a + 4] + T[c + 4]) + (x1 * y2 - y1 * x2) * (T[a + 5] + T[c + 5]) < 0;
    put(f, i, a); put(f, i + 13, back ? c : b); put(f, i + 26, back ? b : c); put(f, i + 39, a); put(f, i + 52, back ? d : c); put(f, i + 65, back ? c : d); this.i = i + 78;
  }
  /** a cut stone, w h d, its middle at the origin of M: worn edges, corners that are not quite square. behind: its back shows too */
  stone(M, w, h, d, color, { ch = 0.022, jit = 0.010, R = Math.random, behind = false } = {}) {
    const e = M.elements, hx = w / 2, hy = h / 2, hz = d / 2, simple = !this.plain || (this.plain < 2 && max(w, h) < 0.5), q = simple ? 0 : min(ch, hx * 0.6, hy * 0.6, hz * 0.6), k = q * 0.4;
    for (let i = 0; i < 8; i++) { const sx = i & 1 ? 1 : -1, sy = i & 2 ? 1 : -1, sz = i & 4 ? 1 : -1, jx = (R() - 0.5) * 2 * jit, jy = (R() - 0.5) * 2 * jit, jz = (R() - 0.5) * 2 * jit;
      for (let a = 0; a < 3; a++) { const x = sx * (hx - (a === 0 ? 0 : q)) + jx, y = sy * (hy - (a === 1 ? 0 : q)) + jy, z = sz * (hz - (a === 2 ? 0 : q)) + jz, g = a * 4, side = i >> a & 1, u = a === 0 ? sz * (hz - k) : sx * (hx - k), v = a === 1 ? sz * (hz - k) : sy * (hy - k);
        point(i * 3 + a, e[0] * x + e[4] * y + e[8] * z + e[12], e[1] * x + e[5] * y + e[9] * z + e[13], e[2] * x + e[6] * y + e[10] * z + e[14], side ? e[g] : -e[g], side ? e[g + 1] : -e[g + 1], side ? e[g + 2] : -e[g + 2], u, v, a === 0 ? hz : hx, a === 1 ? hz : hy, color); } }
    for (let a = 0; a < 3; a++) { const b = (a + 1) % 3, c = (a + 2) % 3, B = 1 << b, C = 1 << c, A = 1 << a; for (let s = 0; s <= A; s += A) if (behind || s || a < 2) this.four(s * 3 + a, (s | B) * 3 + a, (s | B | C) * 3 + a, (s | C) * 3 + a);
      if (q) for (let n = 0; n < 4; n++) { const s = (n & 1 ? B : 0) | (n & 2 ? C : 0); if (!behind && ((b === 2 && !(s & B)) || (c === 2 && !(s & C)))) continue; this.four(s * 3 + b, (s | A) * 3 + b, (s | A) * 3 + c, s * 3 + c); } } // faces, then the edges that run along a
    if (q) for (let i = behind ? 0 : 4; i < 8; i++) if ((i & 1) + (i >> 1 & 1) + (i >> 2) & 1) this.three(i * 3, i * 3 + 1, i * 3 + 2); else this.three(i * 3, i * 3 + 2, i * 3 + 1);
    return this;
  }
  get count() { return this.i / 39; }
  /** inside out: a wall seen from the room */
  turn() { const f = this.f; for (let t = 0; t < this.i; t += 39) { for (let v = 0; v < 3; v++) for (let c = 3; c < 6; c++) f[t + v * 13 + c] *= -1; for (let c = 0; c < 13; c++) { const a = f[t + 13 + c]; f[t + 13 + c] = f[t + 26 + c]; f[t + 26 + c] = a; } } return this; }
  into(b, kind, m = null) { if (this.i) b.raw(this.f, this.i / 13, kind, m); return this; }
}
export const soups = n => Array.from({ length: n }, () => new Soup());

/** what the years do to a wall: rain, earth near the ground, moss where water stays. foot: the height of the ground, wet: how much moss */
export const aged = (c, x, y, z, { foot = 0, wet = 0.5, soot = 0 } = {}) => {
  const n = noise3(x * 0.55 + 3, y * 0.35, z * 0.55), f = noise3(x * 2.3, y * 1.9 + 7, z * 2.3), st = noise3(x * 1.9 + 11, y * 0.16, z * 1.9 + 4), low = clamp(1 - (y - foot) / 1.9 + n * 0.6), k = 1 + 0.15 * n + 0.09 * f - 0.20 * clamp(st * 2.2) - soot, mud = low * 0.46, moss = clamp((f * 0.7 + n * 0.7 + low * 0.95 - 0.86 + wet * 0.36) * 1.7) * 0.70;
  let r = c[0] * k, g = c[1] * k, b = c[2] * k; r += (0.105 - r) * mud; g += (0.092 - g) * mud; b += (0.066 - b) * mud; return [r + (0.082 - r) * moss, g + (0.098 - g) * moss, b + (0.036 - b) * moss];
};
const LIME = ['#a99c86', '#9a8f7c', '#b3a78f', '#8d8576', '#a08a6c', '#a7a294'].map(hue);
/** the grey of one stone of the hill */
export const lime = R => { const a = LIME[floor(R() * 6)], b = LIME[floor(R() * 6)]; return shade(mix(a, b, R()), 0.86 + R() * 0.30); };

/** what a hole takes from a wall, between two heights: { a: angle, r: half width, y: its foot, H: height of the straight sides, rim: the frame round it } */
const gap = (o, y0, y1) => { const r = o.r + (o.rim || 0), top = o.y + o.H + (o.flat ? 0 : r); if (y1 <= o.y + 0.02 || y0 >= top - 0.02) return 0; const v = max(0, y0 - o.y - o.H); return o.flat ? r : sqrt(max(0, r * r - v * v)); };

/**
 * Courses of stone round a tower. R(y): its radius ; h, w: size of a stone ; holes: see gap() ; out(y): how far a course stands out ; bed: colour of what is behind ;
 * S: a few soups, so that the stones do not all wear the same marks ; tint(colour, x, y, z): what the years did
 */
export function courses(S, o) { drain(laying(S, o)); }
/** the same as a work in pieces: it can be left after each course */
export function* laying(S, { R, y0, y1, h = 0.34, w = 0.62, holes = [], out = () => 0, seed = 1, color = lime, tint = aged, joint = 0.014, bev = 0.034, deep = 0.055, rough = 0.016, cols = 2, from = 0, to = TAU }) {
  const rnd = rng(seed * 97 + 5), n = max(1, round((y1 - y0) / h)), Y = [y0]; for (let i = 1; i < n; i++) Y.push(y0 + (y1 - y0) * (i + (rnd() - 0.5) * 0.42) / n); Y.push(y1); const span = to - from, ring = span > TAU - 1e-3;
  for (let j = 0; j < n; j++) {
    const ya = Y[j], yb = Y[j + 1], ym = (ya + yb) / 2, r = R(ym), K = max(3, round(span * r / (w * (0.8 + rnd() * 0.45)))), a0 = ring ? rnd() * TAU : from, A = []; for (let i = 0; i <= K; i++) A.push(a0 + span * (i + (ring || (i && i < K) ? (rnd() - 0.5) * 0.5 : 0)) / K); if (ring) A[K] = A[0] + TAU;
    const H = holes.map(o => [o.a, gap(o, ya, yb) / r]).filter(q => q[1] > 0);
    for (let i = 0; i < K; i++) { let L = [[A[i], A[i + 1]]]; for (const [c, k] of H) L = L.flatMap(([p, q]) => { let m = c; while (m < p - Math.PI) m += TAU; while (m > p + Math.PI) m -= TAU; const u = m - k, v = m + k; return v <= p || u >= q ? [[p, q]] : [[p, min(q, u)], [max(p, v), q]].filter(z => (z[1] - z[0]) * r > 0.09); }); for (const [p, q] of L) lay1(p, q, ya, yb); }
    if (j < n - 1) yield;
  }
  function lay1(p, q, ya, yb) {
    const s = S[floor(rnd() * S.length)], ym = (ya + yb) / 2, r = R(ym), g = joint / 2, e = out(ym) + (rnd() - 0.5) * 2 * rough, W = (q - p) * r, b = min(bev, W * 0.3, (yb - ya) * 0.3), db = b / r, nc = W > 0.34 && cols > 1 ? 2 : 1, hu = W / 2 - g, hv = (yb - ya) / 2 - g, flip = rnd() < 0.5 ? -1 : 1, flop = rnd() < 0.5 ? -1 : 1, am = (p + q) / 2, N = nc + 3, cut = nc > 1 ? am + (rnd() - 0.5) * 0.2 * (q - p) : 0;
    const c0 = color(rnd, am, ym), sm = sin(am) * r, cm = cos(am) * r, foot = tint(c0, sm, ya, cm), head = tint(c0, sm, yb, cm), low = shade(foot, 0.80), top = shade(head, 0.80), tx = (rnd() - 0.5) * 0.03, ty = (rnd() - 0.5) * 0.03, wu = max(hu, 0.1), wv = max(hv, 0.1); table(20);
    for (let i = 0; i < N; i++) { const a = i === 0 ? p + g / r : i === 1 ? p + g / r + db : i === N - 1 ? q - g / r : i === N - 2 ? q - g / r - db : cut; _A[i] = a; _S[i] = sin(a); _K[i] = cos(a); }
    for (let j = 0; j < 4; j++) { const y = j === 0 ? ya + g : j === 1 ? ya + g + b : j === 2 ? yb - g - b : yb - g, v = y - ym, ry = R(y) + e, lv = j === 0 ? -0.75 : j === 3 ? 0.75 : 0; for (let i = 0; i < N; i++) { const edge = j === 0 || j === 3 || i === 0 || i === N - 1, u = (_A[i] - am) * r, rr = ry + (edge ? -deep : (rnd() - 0.5) * 0.012 + tx * u / wu + ty * v / wv), sa = _S[i], ca = _K[i], lu = i === 0 ? -0.75 : i === N - 1 ? 0.75 : 0, l = LEAN[(lu ? 1 : 0) + (lv ? 1 : 0)];
      point(j * N + i, sa * rr, y, ca * rr, (sa + ca * lu) * l, lv * l, (ca - sa * lu) * l, u * flip, v * flop, hu, hv, edge ? (j < 2 ? low : top) : j < 2 ? foot : head); } }
    for (let j = 0; j < 3; j++) for (let i = 0; i < N - 1; i++) { const o = j * N + i; s.four(o, o + 1, o + N + 1, o + N); }
  }
}
/** angles of the corners of a stone, their sines and cosines ; how much shorter the normal of an edge gets: none, one or two edges meet */
const _A = new Float64Array(5), _S = new Float64Array(5), _K = new Float64Array(5), LEAN = [1 / hypot(1, 0, 0), 1 / hypot(1, 0.75, 0), 1 / hypot(1, 0.75, 0.75)];
/** one round skin with real holes in it: the mortar behind the stones, or a wall of brick. n: how many sides ; lump: metres by which it is not a perfect circle */
export function shaft(s, o) { drain(shafting(s, o)); }
/** the same as a work in pieces. Only two rows of points are kept at a time, and they are put back after each breath */
export function* shafting(s, { R, y0, y1, n = 96, step = 0.4, holes = [], color = () => [0.2, 0.18, 0.15], lump = 0 }) {
  const Y = [], da = TAU / n, H = holes.map(o => { const top = o.y + o.H + (o.flat ? 0 : o.r * 0.96), r = R((o.y + top) / 2), k = max(1, round(o.r * 2 / (r * da))) / 2, c = round(o.a / da - k) + k; Y.push(o.y, top); return { c, k, a: o.y, b: top }; }); const m = max(1, round((y1 - y0) / step)); for (let i = 0; i <= m; i++) Y.push(y0 + (y1 - y0) * i / m);
  const L = Y.filter(y => y >= y0 - 1e-6 && y <= y1 + 1e-6).sort((a, b) => a - b).filter((y, i, l) => !i || y - l[i - 1] > 1e-3), rm = R((y0 + y1) / 2), N = n + 1, A = new Float64Array(N * 3); for (let i = 0; i < N; i++) { const a = A[i * 3] = (i - n / 2) * da; A[i * 3 + 1] = sin(a); A[i * 3 + 2] = cos(a); } table(2 * N);
  for (let j = 0; j < L.length; j++) {
    if (j && j % 14 === 0) { const keep = T.slice(0, 2 * N * 13); yield; table(2 * N); T.set(keep); } const y = L[j], ry = R(y), b = (j % 2) * N, a = N - b; for (let i = 0; i < N; i++) { const t = A[i * 3], sa = A[i * 3 + 1], ca = A[i * 3 + 2], r = ry + (lump ? lump * noise3(sa * 2.1 + 9, y * 0.9, ca * 2.1) : 0), x = sa * r, z = ca * r; point(b + i, x, y, z, sa, 0, ca, (i - n / 2) * da * rm, y, FREE, FREE, color(x, y, z, t)); }
    if (!j) continue; const ym = (L[j - 1] + y) / 2, on = H.filter(o => ym > o.a && ym < o.b); for (let i = 0; i < n; i++) { const c = i + 0.5 - n / 2; let open = false; for (const o of on) { let d = abs(c - o.c) % n; if (d > n / 2) d = n - d; if (d < o.k) { open = true; break; } } if (!open) s.four(a + i, a + i + 1, b + i + 1, b + i); }
  }
}
/** a flat ring that looks up (or down): the top of a step, the floor behind a parapet */
export function ringTop(s, r0, r1, y, color, n = 48, up = 1) {
  r0 = max(r0, 0.02); table(n * 2 + 2); for (let i = 0; i <= n; i++) { const a = i / n * TAU, sa = sin(a), ca = cos(a); for (let e = 0; e < 2; e++) { const r = e ? r1 : r0, x = sa * r, z = ca * r; point(i * 2 + e, x, y, z, 0, up, 0, x, z, FREE, FREE, typeof color === 'function' ? color(x, y, z) : color); } }
  for (let i = 0; i < n; i++) s.four(i * 2, i * 2 + 2, i * 2 + 3, i * 2 + 1);
}

/**
 * Small arches in a row, along any path. at(s, out, up): the point s metres along, `out` metres from the wall, `up` metres above the path ; depth: from the wall to the face ;
 * high: from the foot of the arches to the top of the band ; pier: width of what is left between two arches
 */
export function arcade(s, o) { drain(arcading(s, o)); }
/** the same as a work in pieces */
export function* arcading(s, { at, len, bays, out0 = 0, out1 = 0.4, high = 0.42, pier = 0.12, seg = 6, back = false, color }) {
  const p = len / bays, r = (p - pier) / 2, rise = min(r, high * 0.72), P = at, m = seg + 3, M = (out0 + out1) / 2; table(m * 2);
  /** the point u, o, v of the path, and which way the wall looks there */
  const stand = (k, u, o, v, sgn) => { const a = P(u, o, v), b = P(u, o + 0.05, v), l = hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]); point(k, a[0], a[1], a[2], (b[0] - a[0]) / l * sgn, (b[1] - a[1]) / l * sgn, (b[2] - a[2]) / l * sgn, u, v, FREE, FREE, color(a[0], a[1], a[2], v)); };
  const row = function* (o, sgn) { for (let i = 0; i < bays; i++) { if (i && i % 16 === 0) yield; const u0 = i * p, um = u0 + p / 2, X = [u0]; for (let k = 0; k <= seg; k++) X.push(um - r * cos(k / seg * Math.PI)); X.push(u0 + p);
    for (let k = 0; k < m; k++) { stand(k * 2, X[k], o, k === 0 || k === m - 1 ? -high : -high + rise * sin((k - 1) / seg * Math.PI), sgn); stand(k * 2 + 1, X[k], o, 0, sgn); } for (let k = 0; k < m - 1; k++) if (!(X[k + 1] - X[k] < 1e-4)) s.four(k * 2, k * 2 + 2, k * 2 + 3, k * 2 + 1); } };
  yield* row(out1, 1); if (back) yield* row(out0, -1);
  for (let i = 0; i < bays; i++) { if (i % 16 === 0) yield; const u0 = i * p, um = u0 + p / 2, L = [[u0, -high, 0, -1], [um - r, -high, 0, -1]], run = [0]; for (let k = 0; k <= seg; k++) { const t = k / seg * Math.PI; L.push([um - r * cos(t), -high + rise * sin(t), cos(t), -sin(t)]); } L.push([um + r, -high, 0, -1], [u0 + p, -high, 0, -1]); L.forEach((q, k) => { if (k) run[k] = run[k - 1] + hypot(q[0] - L[k - 1][0], q[1] - L[k - 1][1]); }); table(L.length * 2); // the vault under each arch
    for (let k = 0; k < L.length; k++) { const [x, y, a, b] = L[k], c = P(x + a * 0.05, M, y + b * 0.05), d = P(x, M, y); for (let e = 0; e < 2; e++) { const o = e ? out1 : out0, q = P(x, o, y); point(k * 2 + e, q[0], q[1], q[2], (c[0] - d[0]) * 20, (c[1] - d[1]) * 20, (c[2] - d[2]) * 20, o, run[k], FREE, FREE, shade(color(q[0], q[1], q[2], -high), e ? 0.85 : 0.55)); } }
    for (let k = 0; k < L.length - 1; k++) if (!(hypot(L[k + 1][0] - L[k][0], L[k + 1][1] - L[k][1]) < 1e-4)) s.four(k * 2, k * 2 + 1, k * 2 + 3, k * 2 + 2); }
}
/** a strip along a path: outline in [out, up], drawn from s = 0 to len */
export function band(s, { at, len, n, outline, color, closed = false }) {
  const E = outline.length, K = E - (closed ? 0 : 1), nr = outline.map((_, i) => { const a = outline[i % E], b = outline[(i + 1) % E], x = b[1] - a[1], y = a[0] - b[0], l = hypot(x, y) || 1; return [x / l, y / l, hypot(b[0] - a[0], b[1] - a[1])]; }); table((n + 1) * K * 2);
  for (let i = 0, q = 0; i <= n; i++) { const u = i / n * len, first = at(u, outline[0][0], outline[0][1]), c = color(first[0], first[1], first[2]); let acc = 0; for (let k = 0; k < K; k++, q += 2) { const a = outline[k], b = outline[(k + 1) % E], [nx, ny, w] = nr[k], p = k ? at(u, a[0], a[1]) : first, o = at(u, a[0] + nx * 0.05, a[1] + ny * 0.05), e = at(u, b[0], b[1]), x = (o[0] - p[0]) * 20, y = (o[1] - p[1]) * 20, z = (o[2] - p[2]) * 20; point(q, p[0], p[1], p[2], x, y, z, u, acc, FREE, FREE, c); point(q + 1, e[0], e[1], e[2], x, y, z, u, acc + w, FREE, FREE, c); acc += w; } }
  for (let i = 0, q = 0; i < n; i++) for (let k = 0; k < K; k++, q += 2) s.four(q, q + K * 2, q + K * 2 + 1, q + 1);
}
/** the frame of an opening: jambs of cut stone or brick, an arch of wedges, a sill. M: middle of its foot, on the face of the wall, z out of the wall */
export function frame(s, M, { r, H, rim = 0.12, deep = 0.34, out = 0.05, parts = 0, sill = 0.10, color, R, keys = 0, ch = 0.014 }) {
  const m = new THREE.Matrix4(), t = new THREE.Matrix4(), z = out - deep / 2, n = parts || max(1, round(H / 0.32)), a = keys || max(5, round(Math.PI * (r + rim / 2) / 0.17) | 1), put = (x, y, rz) => t.multiplyMatrices(M, m.makeRotationZ(rz).setPosition(x, y, z)); const o = () => ({ ch, jit: 0.005, R });
  for (const e of [-1, 1]) for (let i = 0; i < n; i++) { const long = (i + (e > 0)) % 2 ? 0.05 : 0; s.stone(put(e * (r + rim / 2 + long / 2), H * (i + 0.5) / n, 0), rim + long, H / n - 0.010, deep, color(R), o()); }
  for (let i = 0; i < a; i++) { const q = (i + 0.5) / a * Math.PI, c = r + rim / 2; s.stone(put(cos(q) * c, H + sin(q) * c, q + Math.PI / 2), Math.PI * c / a - 0.008, rim, deep, color(R), o()); }
  if (sill) { const w = (r + rim) * 2 + 0.10; m.identity().setPosition(0, -sill / 2, z + 0.05); s.stone(t.multiplyMatrices(M, m), w, sill, deep + 0.05, color(R), o()); }
}
/** where something lies against a round wall: angle, height, radius */
export const face = (a, y, r) => new THREE.Matrix4().makeRotationY(a).multiply(new THREE.Matrix4().makeTranslation(0, y, r));

// ---------- windows ----------


/** the leaded glass of one opening: its place on the wall is kept in the colour, in metres (x, y from its foot, seed) */
export const light = (r, H, M, seed = 0) => { const s = new THREE.Shape(); s.moveTo(-r, 0); s.lineTo(r, 0); s.lineTo(r, H); s.absarc(0, H, r, 0, Math.PI, false); s.lineTo(-r, 0); const g = new THREE.ShapeGeometry(s, 8), p = g.attributes.position, c = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) { c[i * 3] = p.getX(i); c[i * 3 + 1] = p.getY(i); c[i * 3 + 2] = seed; } g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.deleteAttribute('uv'); return g.applyMatrix4(M); };
/** all of them: small panes held by lead, none quite flat, none quite of the same colour. set(k): how much light is inside */
export function leaded(list, tones) {
  const uni = { uIn: { value: 0.3 }, uG0: { value: new THREE.Color(tones[0]) }, uG1: { value: new THREE.Color(tones[1]) }, uG2: { value: new THREE.Color(tones[2]) } }, m = patch(new THREE.MeshLambertMaterial({ vertexColors: true }), { rim: 0, uni, key: 'leaded', pars: 'uniform float uIn; uniform vec3 uG0, uG1, uG2; float gGl = 0.0; vec3 gCol = vec3(0.0); float gh(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1)))*4375.85); }', surf: /* glsl */`
    vec2 p = vColor.xy; float w = 0.115; vec2 q = vec2(p.x + p.y*0.62, p.x - p.y*0.62)/w + vColor.z*7.0, i = floor(q), f = abs(fract(q) - 0.5); float px = max(fwidth(q.x), fwidth(q.y)), lead = smoothstep(0.415 - px*0.5, 0.445 + px*0.5, max(f.x, f.y))*min(1.0, 0.16/px + 0.25), a = gh(i + vColor.z), b = gh(i*1.7 + 3.1), bar = smoothstep(0.016, 0.010, abs(fract(p.y/0.46 + 0.5) - 0.5)*0.46);
    gCol = mix(uG0, uG1, smoothstep(0.25, 0.75, a)); gCol = mix(gCol, uG2, step(0.86, b)); gCol *= 0.70 + 0.55*a; lead = max(lead, bar); gGl = 1.0 - lead; sysN = normalize(sysN + (vec3(a, b, fract(a*7.3)) - 0.5)*0.17*gGl); diffuseColor.rgb = mix(gCol*0.10, vec3(0.052, 0.054, 0.058), lead); roughnessFactor = 1.0;`,
  extraFrag: /* glsl */`{ vec3 r_ = reflect(sysV, sysN); float fz = 0.05 + 0.75*pow(1.0 - clamp(-dot(sysV, sysN), 0.0, 1.0), 4.0); outgoingLight += (skyBase(normalize(vec3(r_.x, abs(r_.y)*0.9 + 0.04, r_.z)))*fz*0.9 + uKeyCol*sysSh*pow(max(dot(r_, uKeyDir), 0.0), 180.0)*0.8)*gGl; outgoingLight += gCol*gGl*uIn*(1.15 + 0.35*uNight)*(0.75 + 0.5*smoothstep(1.2, 0.0, vColor.y)); }` });
  const o = new THREE.Mesh(mergeGeometries(list), m); o.name = 'glass'; o.receiveShadow = true; o.set = k => { uni.uIn.value = k; return o; }; return o;
}
/** an old tree at the edge of the square, on the side of the sun: its shadow falls over a corner of the paving. at: its foot on the stage ; home: { x, z, ry } of the group that holds the wood (b) and the leaves (F) */
export function oldTree(...a) { drain(planting(...a)); }
/** the same as a work in pieces */
export function* planting(b, F, at, home, { h = 6.4, r = 0.30, seed = 3, cut = 'broad', bark = '#7d6c59', tones = ['#4a642c', '#83994a'], leaf = 0.66, n = 24, puff = [0.95, 0.66, 0.95], first = 0.36, ry = 0 } = {}) {
  const dx = at[0] - home.x, dz = at[1] - home.z, hc = cos(home.ry), hs = sin(home.ry), x = dx * hc - dz * hs, z = dx * hs + dz * hc;
  const v = current().veg, q = v >= 1 ? 2 : v > 0.5 ? 1 : 0, G = grow({ h, r, seed, first, kids: [8, 4], reach: 0.42, rise: 0.42, fine: q }), M = new THREE.Matrix4().makeRotationY(ry).setPosition(x, 0, z), p = new THREE.Vector3(), [c0, c1] = tones.map(t => new THREE.Color(t)), tips = G.tips.filter((t, i) => t[1] > h * 0.2 && (q || i % 3 === 0));
  yield; for (const w of G.wood) b.add(w, bark, M, 'bark'); let i = 0; for (const t of tips) { if (++i % 12 === 0) yield; p.set(t[0], t[1], t[2]).applyMatrix4(M); F.cloud(cut, [p.x, p.y, p.z], puff.map(k => k * (q ? 1 : 1.4)), round(n * [0.35, 0.5, 1][q]), leaf * [1.9, 1.35, 1][q], { color: k => _t.copy(c0).lerp(c1, max(0, min(1, 0.2 + 0.45 * k + 0.4 * (t[1] - h * 0.62) / (h * 0.4)))), rise: 0.25, hollow: 0.5, about: [x, h * 0.66, z, h * 0.55], flex: 0.07 }); }
}
const _t = new THREE.Color();
