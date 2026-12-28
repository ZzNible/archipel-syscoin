// The bed of the sea: one map of the whole archipelago for the water, with the height of the ground and how far the shore is. Numbers only, so that another thread can make it (relief_worker.js).
import { clamp, lerp, smooth, fbm } from './core/noise.js';
import { ISLES, ISLET_POS } from './world_shape.js';
import { gridOf } from './world_relief.js';
import { LANDS, among } from './world_height.js';

/** N points a side, from -ext to ext metres */
export const BED = { N: 832, ext: 282 };
const f32 = new Float32Array(1), u32 = new Uint32Array(f32.buffer);
/** a number as the graphics card keeps it in two bytes, and back */
export const toHalf = v => { f32[0] = v; const f = u32[0], s = f >>> 16 & 0x8000, e = (f >>> 23 & 255) - 127, m = f & 0x7fffff; return e < -27 ? s : e < -14 ? s | (0x400 >> -e - 14) + (m >> -e - 1) : e > 15 ? s | 0x7c00 : s | (e + 15 << 10) + (m >> 13); };
const ofHalf = u => { const e = u >> 10 & 31, m = u & 1023; return (u & 0x8000 ? -1 : 1) * (e ? 2 ** (e - 15) * (1 + m / 1024) : 2 ** -24 * m); };

/** stacks: the rocks and the feet of arches that stand in the water (STACKS in world_height.js); without: names of the islets that do not stand yet, where the sea is still deep. Returns { h: height of the ground at each point, map: for the shader, height and distance to the shore in metres, negative on land, N, ext } */
export function* bedding(stacks, without = []) {
  const { N, ext } = BED, D = new Float32Array(N * N).fill(-10), px = v => clamp(Math.round((v / (2 * ext) + 0.5) * N), 0, N), at = i => (i / N - 0.5) * 2 * ext, lands = LANDS.filter(l => !without.includes(l.k));
  // round each land the bed goes on beyond its grid and sinks slowly, at a pace that changes along the coast: the shallows end like water, not like a plate
  const shore = function* (cx, cz, r, soft) {
    const R = r + soft, A = 512, L = lands.filter(l => Math.hypot(l.x - cx, l.z - cz) < Math.sqrt(l.q) + r + 1), S = stacks.filter(s => Math.hypot(s.x - cx, s.z - cz) < (s.out ? s.r + 5 : s.r * 1.6) + r + 1), rim = Float32Array.from({ length: A }, (_, k) => { const a = k / A * Math.PI * 2; return Math.min(-0.9, among(lands, stacks, cx + Math.cos(a) * r, cz + Math.sin(a) * r)); }), i0 = px(cx - R), i1 = px(cx + R), j1 = px(cz + R);
    const row = j => { for (let i = i0; i < i1; i++) { const x = at(i), z = at(j), d = Math.hypot(x - cx, z - cz), o = j * N + i; if (d >= R || d >= r && D[o] > -1) continue;
      const h = d < r ? Math.min(6, among(L, S, x, z)) : rim[Math.round((Math.atan2(z - cz, x - cx) / Math.PI / 2 + 1) * A) % A]; if (h > -0.6 || d < r - soft * 0.85) { D[o] = Math.max(D[o], h); continue; }
      const m = clamp(0.5 + 0.9 * fbm(x * 0.021 + 7, z * 0.021 - 3, 3)), from = r - soft * 0.85 * (1 - m), to = r + soft * (0.25 + 0.75 * m); D[o] = Math.max(D[o], lerp(h, -10, smooth(from, to, d) * Math.max(smooth(-0.6, -2.2, h), smooth(r - 3, r, d)))); } };
    for (let j = px(cz - R); j < j1; j++) { row(j); if (j % 14 === 13) yield 'bed'; }
  };
  for (const k in ISLES) yield* shore(ISLES[k].p[0], ISLES[k].p[1], ISLES[k].r * 1.4, 34); for (const k in ISLET_POS) if (!without.includes(k)) yield* shore(ISLET_POS[k][0], ISLET_POS[k][1], gridOf(k).ext * 0.985, 20); for (const s of stacks) yield* shore(s.x, s.z, s.r * 1.55, 5);
  // open sea all around: the last row goes on for ever
  yield 'bed'; const n = N * N, h = D, deep = -10; for (let o = 0; o < n; o++) if (h[o] !== deep) { const i = o % N, j = o / N | 0; h[o] = ofHalf(toHalf(lerp(-10, h[o], smooth(0, 16, Math.min(i, j, N - 1 - i, N - 1 - j))))); }
  // hollows of the land that are lower than the sea but not linked to it stay dry: they are marked 60, and the water sinks there
  yield 'dry'; { const open = new Uint8Array(n), q = new Int32Array(n); let a = 0, m = 0; const wet = c => { if (!open[c] && h[c] < 0) { open[c] = 1; q[a++] = c; } }; for (let i = 0; i < N; i++) { wet(i); wet((N - 1) * N + i); wet(i * N); wet(i * N + N - 1); }
    while (a) { const c = q[--a], i = c % N; if (i < N - 1) wet(c + 1); if (i > 0) wet(c - 1); if (c < n - N) wet(c + N); if (c >= N) wet(c - N); if (!(++m & 65535)) yield 'dry'; }
    yield 'dry'; const holes = []; for (let c = 0; c < n; c++) if (!open[c] && h[c] < 0) holes.push(c); for (const c of holes) for (let x = -1; x <= 1; x++) for (let y = -1; y <= 1; y++) { const k = c + x + y * N; if (k >= 0 && k < n && !open[k]) h[k] = 60; } }
  // on both sides of the waterline the slope tells the distance; from there it spreads, there and back
  yield 'coast'; const E = new Float32Array(n).fill(1e4), metres = 2 * ext / N, ROWS = 24; for (let j = 1; j < N - 1; j++) { for (let k = j * N + 1, e = k + N - 2; k < e; k++) { const a = h[k], b = h[k + 1], c = h[k + N]; if (a < 0 !== b < 0) { const t = Math.min(1, a / (a - b)); E[k] = Math.min(E[k], t); E[k + 1] = Math.min(E[k + 1], 1 - t); } if (a < 0 !== c < 0) { const t = Math.min(1, a / (a - c)); E[k] = Math.min(E[k], t); E[k + N] = Math.min(E[k + N], 1 - t); } } if (j % 96 === 0) yield 'coast'; }
  const B = Math.SQRT2, C = Math.sqrt(5), S = [[-1, 0, 1], [0, -1, 1], [-1, -1, B], [1, -1, B], [-2, -1, C], [2, -1, C], [-1, -2, C], [1, -2, C]], O = S.map(([x, y]) => y * N + x), W = S.map(s => s[2]);
  for (const way of [1, -1]) for (let i = 0, a = 2 * N + 2, m = n - a; i < m;) { for (const e = Math.min(m, i + ROWS * N); i < e; i++) { const k = way > 0 ? a + i : n - 1 - a - i; let d = E[k]; for (let q = 0; q < 8; q++) { const v = E[k + way * O[q]] + W[q]; if (v < d) d = v; } E[k] = d; } yield 'coast'; }
  const map = new Uint16Array(n * 2); for (let k = 0; k < n;) { for (const e = Math.min(n, k + ROWS * N); k < e; k++) { map[k * 2] = toHalf(h[k]); let d = E[k]; if (k > N && k < n - N) d = d * 0.4 + (E[k - 1] + E[k + 1] + E[k - N] + E[k + N]) * 0.15; map[k * 2 + 1] = toHalf(Math.min(60, d * metres) * (h[k] < 0 ? 1 : -1)); } yield 'coast'; }
  return { h, map, N, ext };
}
