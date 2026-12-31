// A mark: one stroke, without lifting the finger. Here: how two strokes are compared, how a stroke travels inside a link, and the five marks of the day.
// A stroke is a list of [x, y, t]: metres on the face of the slab, seconds since the finger touched it.
// Rule of this file: what decides a number uses only + - * / and the square root. The other functions differ by a hair from one browser to another, and everybody must read the same number.
export const W = 1.32, H = 1.60, N = 64; // half of the part of the glass where one may write; how many points are compared
const { sqrt, abs, max, min, floor, round, PI, sin, cos } = Math, hyp = (x, y) => sqrt(x * x + y * y);

/** the same stroke with n points at equal distances from one another. The time is kept */
export const even = (S, n = N) => {
  const D = [0]; for (let i = 1; i < S.length; i++) D.push(D[i - 1] + hyp(S[i][0] - S[i - 1][0], S[i][1] - S[i - 1][1])); const L = D[D.length - 1], O = [];
  for (let i = 0, j = 1; i < n; i++) { const d = L * i / (n - 1); while (j < S.length - 1 && D[j] < d) j++; const a = S[j - 1], b = S[j] || a, k = b === a ? 0 : min(1, max(0, (d - D[j - 1]) / (D[j] - D[j - 1] || 1))); O.push([a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, (a[2] || 0) + ((b[2] || 0) - (a[2] || 0)) * k]); } return O;
};
export const long = S => { let l = 0; for (let i = 1; i < S.length; i++) l += hyp(S[i][0] - S[i - 1][0], S[i][1] - S[i - 1][1]); return l; };
const middle = P => { let x = 0, y = 0, r = 0; for (const p of P) { x += p[0]; y += p[1]; } x /= P.length; y /= P.length; for (const p of P) r += (p[0] - x) * (p[0] - x) + (p[1] - y) * (p[1] - y); return { x, y, r: sqrt(r / P.length) || 1 }; };
/** for each point of A, how far the nearest point of B is, among those that come at about the same moment of the stroke */
const apart = (A, B, w) => A.map((a, i) => { let m = 1e9, k = i; for (let j = max(0, i - w); j <= min(B.length - 1, i + w); j++) { const d = hyp(a[0] - B[j][0], a[1] - B[j][1]); if (d < m) { m = d; k = j; } } return [m, k]; });
/**
 * How alike two strokes are, from 0 to 100. The place on the glass does not count, the size counts a little, the way (from which end) does not count.
 * { score, move: { x, y, s } brings the second stroke onto the first one, gap: how far apart they are at each point, from 0 (the same) }
 */
export function compare(first, second) {
  const a = even(first), one = b => { const ma = middle(a), mb = middle(b), s = ma.r / mb.r, A = a.map(p => [(p[0] - ma.x) / ma.r, (p[1] - ma.y) / ma.r]), B = b.map(p => [(p[0] - mb.x) / mb.r, (p[1] - mb.y) / mb.r]), ab = apart(A, B, 5), ba = apart(B, A, 5), sum = L => L.reduce((t, v) => t + v[0], 0) / L.length;
    const e = max(sum(ab), sum(ba)) + 0.10 * max(0, max(s, 1 / s) - 1.12), k = e / 0.34; return { e, score: 100 / (1 + k * k), move: { x: ma.x - mb.x * s, y: ma.y - mb.y * s, s }, pair: ab, B: b }; };
  const f = one(even(second)), r = one(even(second).reverse()), b = r.e < f.e ? r : f; return { score: b.score, move: b.move, A: a, B: b.B, pair: b.pair, back: b === r };
}

// ---------- a stroke inside a link ----------
const PTS = 48, BEATS = 22, A64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
const text = B => { let s = ''; for (let i = 0; i < B.length; i += 3) { const v = B[i] << 16 | (B[i + 1] || 0) << 8 | (B[i + 2] || 0); s += A64[v >> 18] + A64[v >> 12 & 63] + (i + 1 < B.length ? A64[v >> 6 & 63] : '') + (i + 2 < B.length ? A64[v & 63] : ''); } return s; };
const bytes = s => { const B = []; for (let i = 0; i < s.length; i += 4) { const c = [0, 1, 2, 3].map(k => i + k < s.length ? A64.indexOf(s[i + k]) : 0); if (c.some(v => v < 0)) return null; const v = c[0] << 18 | c[1] << 12 | c[2] << 6 | c[3]; B.push(v >> 16); if (i + 2 < s.length) B.push(v >> 8 & 255); if (i + 3 < s.length) B.push(v & 255); } return B; };
/** n points, closer to one another where the stroke turns */
const chosen = (S, n) => { const Q = even(S, 241), w = Q.map((p, i) => { const a = Q[max(0, i - 4)], b = Q[min(240, i + 4)], u = [p[0] - a[0], p[1] - a[1]], v = [b[0] - p[0], b[1] - p[1]], l = hyp(...u) * hyp(...v) || 1; return 0.30 + min(1, abs(u[0] * v[1] - u[1] * v[0]) / l * 1.6 + (u[0] * v[0] + u[1] * v[1] < 0 ? 0.6 : 0)); }), A = [0]; for (let i = 1; i < 241; i++) A.push(A[i - 1] + (w[i] + w[i - 1]) / 2); return Array.from({ length: n }, (_, i) => { const a = A[240] * i / (n - 1); let j = 1; while (j < 240 && A[j] < a) j++; const k = min(1, max(0, (a - A[j - 1]) / (A[j] - A[j - 1]))), p = Q[j - 1], q = Q[j]; return [0, 1, 2].map(c => p[c] + (q[c] - p[c]) * k); }); };
/** 48 points, then the rhythm: how long each of 22 pieces lasts, then the whole */
export const pack = S => {
  const P = chosen(S, PTS), T = min(12, max(0.4, P[PTS - 1][2] - P[0][2])), B = []; for (const [x, y] of P) B.push(round(max(0, min(1, x / W / 2 + 0.5)) * 255), round(max(0, min(1, y / H / 2 + 0.5)) * 255));
  const t = i => P[round(i * (PTS - 1) / BEATS)][2], D = Array.from({ length: BEATS }, (_, i) => max(0, t(i + 1) - t(i))), m = max(...D) || 1, q = D.map(d => max(1, round(sqrt(d / m) * 15))); for (let i = 0; i < BEATS; i += 2) B.push(q[i] << 4 | q[i + 1]); B.push(round(T * 20)); return text(B);
};
export const unpack = s => {
  const B = bytes(s || ''); if (!B || B.length !== PTS * 2 + BEATS / 2 + 1) return null; const P = [], q = []; for (let i = 0; i < PTS; i++) P.push([(B[i * 2] / 255 - 0.5) * 2 * W, (B[i * 2 + 1] / 255 - 0.5) * 2 * H]); for (let i = 0; i < BEATS / 2; i++) { const b = B[PTS * 2 + i]; q.push(b >> 4, b & 15); }
  const T = max(8, B[B.length - 1]) / 20, sum = q.reduce((a, v) => a + v * v, 0) || 1, at = [0]; for (const v of q) at.push(at[at.length - 1] + v * v / sum * T); if (long(P) < 0.6) return null;
  P.forEach((p, i) => { const u = i / (PTS - 1) * BEATS, k = min(BEATS - 1, floor(u)); p.push(at[k] + (at[k + 1] - at[k]) * (u - k)); }); return round_(P);
};
/** the corners that a short list of points leaves are taken off: a soft way through them, three pieces for one */
const round_ = P => { const O = [], q = i => P[max(0, min(P.length - 1, i))]; for (let i = 0; i < P.length - 1; i++) for (let k = 0; k < 4; k++) { const t = k / 4, a = q(i - 1), b = q(i), c = q(i + 1), d = q(i + 2), f = j => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t * t * t); O.push([f(0), f(1), b[2] + (c[2] - b[2]) * t]); } O.push(P[P.length - 1]); return O; };

// ---------- the marks of the day ----------
export const random = s => () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
/** a soft way through a few points */
const through = (P, m = 24, closed = false) => { const O = [], q = i => P[max(0, min(P.length - 1, i))]; for (let i = 0; i < P.length - 1; i++) for (let k = 0; k < m; k++) { const t = k / m, [a, b, c, d] = [q(i - 1), q(i), q(i + 1), q(i + 2)], f = j => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t * t * t); O.push([f(0), f(1)]); } O.push(q(P.length - 1).slice(0, 2)); return O; };
const plot = (f, n = 160) => Array.from({ length: n + 1 }, (_, i) => f(i / n));
/** corners a little rounded, as a hand does them */
const corners = (P, r = 0.16) => { const O = [P[0]]; for (let i = 1; i < P.length - 1; i++) { const [a, b, c] = [P[i - 1], P[i], P[i + 1]], u = [a[0] - b[0], a[1] - b[1]], v = [c[0] - b[0], c[1] - b[1]], lu = hyp(...u), lv = hyp(...v), k = min(r, lu * 0.4, lv * 0.4); for (let j = 0; j <= 8; j++) { const t = j / 8, p = [b[0] + u[0] / lu * k, b[1] + u[1] / lu * k], q = [b[0] + v[0] / lv * k, b[1] + v[1] / lv * k]; O.push([(1 - t) * (1 - t) * p[0] + 2 * t * (1 - t) * b[0] + t * t * q[0], (1 - t) * (1 - t) * p[1] + 2 * t * (1 - t) * b[1] + t * t * q[1]]); } } O.push(P[P.length - 1]); return O; };
/** what a hand likes to draw. R: a source of chance */
export const SHAPES = {
  wave: R => { const k = 1.5 + floor(R() * 3) * 0.5, up = R() < 0.5 ? 1 : -1, g = R() * 0.7 - 0.35; return plot(t => [-1 + 2 * t, up * 0.42 * sin(2 * PI * k * t) * (1 + g * (2 * t - 1))]); },
  loops: R => { const k = 2 + floor(R() * 2), a = 0.36 + 0.10 * R(), b = 0.46 + 0.14 * R(), up = R() < 0.5 ? 1 : -1, g = R() * 0.6 - 0.3; return plot(t => [-1 + 2 * t + a * sin(2 * PI * k * t), up * b * cos(2 * PI * k * t) * (1 + g * (2 * t - 1))]); },
  snail: R => { const n = 1.9 + 0.5 * R(), w = R() < 0.5 ? 1 : -1, o = R() * 0.8, tail = plot(t => { const r = 0.09 + 0.82 * t, a = w * (2 * PI * n * t) + o; return [r * cos(a) * 0.95, r * sin(a)]; }); return R() < 0.5 ? tail : tail.reverse(); },
  eight: R => { const o = R() * 0.5, w = R() < 0.5 ? 1 : -1, h = 0.5 + 0.2 * R(), tall = R() < 0.4, P = plot(t => { const a = 2 * PI * (t * 0.96 + 0.02) + o; return [sin(a), w * h * sin(2 * a)]; }); return tall ? P.map(([x, y]) => [y * 1.1, x]) : P; },
  spark: R => { const n = 4 + floor(R() * 2), w = R() < 0.5 ? 1 : -1; return corners(Array.from({ length: n + 1 }, (_, i) => [-0.95 + 1.9 * i / n + (R() - 0.5) * 0.26, w * (i % 2 ? 1 : -1) * (0.36 + 0.36 * R())]), 0.12); },
  star: R => { const o = PI / 2 + (R() - 0.5) * 0.3, w = R() < 0.5 ? 1 : -1; return corners(Array.from({ length: 6 }, (_, i) => { const a = o + w * i * 4 * PI / 5; return [cos(a), sin(a)]; }), 0.10); },
  heart: R => { const w = R() < 0.5 ? 1 : -1, P = plot(t => { const a = 2 * PI * t; return [w * 0.98 * sin(a) ** 3, 0.80 * cos(a) - 0.31 * cos(2 * a) - 0.12 * cos(3 * a) - 0.06 * cos(4 * a)]; }); return P; },
  fish: R => { const w = R() < 0.5 ? 1 : -1; return through([[1, 0.42], [0.72, 0.14], [0.2, -0.36], [-0.55, -0.36], [-1, 0.02], [-0.55, 0.40], [0.2, 0.38], [0.72, -0.10], [1, -0.40]].map(([x, y]) => [w * x, y])); },
  flourish: R => { const k = 2 + floor(R() * 2), a = 0.30, w = R() < 0.5 ? 1 : 0.8, P = plot(t => [-0.92 + 1.55 * t + a * sin(2 * PI * k * t), 0.34 + 0.38 * w * cos(2 * PI * k * t) * (1 - 0.35 * t)], 110), q = P[P.length - 1]; return [...P, ...through([q, [0.98, 0.10], [0.72, -0.42], [-0.35, -0.50], [-0.98, -0.62], [-0.55, -0.78], [0.35, -0.62], [1, -0.50]]).slice(1)]; },
  clover: R => { const o = R() * 2, w = R() < 0.5 ? 1 : -1; return plot(t => { const a = 2 * PI * t * 0.98, r = 0.52 + 0.48 * cos(3 * a); return [r * cos(w * a + o), r * sin(w * a + o)]; }, 200); },
  key: R => { const w = R() < 0.5 ? 1 : -1; return through([[-0.1, 0.02], [-0.42, 0.34], [-0.82, 0.24], [-0.96, -0.10], [-0.70, -0.40], [-0.30, -0.30], [-0.08, 0.0], [0.38, 0.04], [0.92, 0.04], [0.96, -0.12], [0.90, -0.42], [0.74, -0.40], [0.70, -0.06], [0.56, -0.04], [0.50, -0.30], [0.36, -0.28]].map(([x, y]) => [w * x, y * 1.15])); },
  note: R => { const w = R() < 0.5 ? 1 : 0.9; return through([[0.04, -0.52], [-0.30, -0.42], [-0.28, -0.12], [0.10, -0.08], [0.34, -0.36], [0.14, -0.70], [-0.34, -0.66], [-0.56, -0.24], [-0.24, 0.22], [0.20, 0.62], [0.12, 1.0], [-0.10, 0.80], [-0.02, 0.10], [0.14, -0.92], [-0.08, -1.12], [-0.26, -0.98]].map(([x, y]) => [x * 1.05 * w, y * 0.98])); },
};
const EASY = ['wave', 'heart', 'loops', 'spark', 'fish'], MID = ['loops', 'eight', 'star', 'snail', 'spark', 'fish'], HARD = ['flourish', 'clover', 'key', 'note', 'snail'];
/** natural pace: a hand slows down in the bends. Fits the stroke in the slab, turns it a little, and gives each point its time. Between 1.5 and 3.4 seconds in all, whatever its length: nobody likes to wait */
export const dress = (P, R, { size = 1, lean = 0.22, pace = 2.6 } = {}) => {
  const c = (R() - 0.5) * 2 * lean, k = cos(c), s = sin(c); let Q = P.map(([x, y]) => [x * k - y * s, x * s + y * k]); const X = Q.map(p => p[0]), Y = Q.map(p => p[1]), x0 = min(...X), x1 = max(...X), y0 = min(...Y), y1 = max(...Y), f = min(2 * W * 0.86 / (x1 - x0), 2 * H * 0.78 / (y1 - y0)) * size, ox = (R() - 0.5) * max(0, 2 * W * 0.94 - (x1 - x0) * f), oy = (R() - 0.5) * max(0, 2 * H * 0.90 - (y1 - y0) * f) * 0.7;
  Q = even(Q.map(([x, y]) => [(x - (x0 + x1) / 2) * f + ox, (y - (y0 + y1) / 2) * f + oy, 0]), 120); let t = 0; Q.forEach((p, i) => { if (i) { const a = Q[max(0, i - 3)], b = Q[i], d = Q[min(119, i + 3)], u = [b[0] - a[0], b[1] - a[1]], v = [d[0] - b[0], d[1] - b[1]], bend = abs(u[0] * v[1] - u[1] * v[0]) / (hyp(...u) * hyp(...v) || 1), end = min(1, 0.35 + min(i, 119 - i) / 14); t += hyp(b[0] - Q[i - 1][0], b[1] - Q[i - 1][1]) / (pace * end * (1 - 0.62 * min(1, bend * 1.5))); } p[2] = t; }); const T = 1.5 + 1.9 * (1 - 1 / (1 + max(0, t - 1.2) / 2.4)); for (const p of Q) p[2] *= T / t; return Q;
};
export const FIRST = Date.UTC(2027, 0, 1); // day 1
export const today = (d = new Date()) => floor((Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) - FIRST) / 864e5) + 1;
/** five marks, the same for everybody that day: two easy ones, two that ask for more, one that nobody gets at the first try */
export const daily = day => { const R = random(day * 7919 + 13), used = [], pick = L => { let n; do n = L[floor(R() * L.length)]; while (used.includes(n)); used.push(n); return n; }; return [EASY, EASY, MID, MID, HARD].map((L, i) => { const n = pick(L); return dress(SHAPES[n](R), R, { size: 0.84 + 0.12 * R(), pace: 2.5 + 0.25 * i }); }); };
