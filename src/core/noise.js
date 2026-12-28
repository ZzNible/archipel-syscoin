// Small deterministic noise + random helpers.
import { drain } from './works.js';
export function rng(seed) {
  let s = seed >>> 0 || 1;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function h2(x, y) {
  let n = Math.imul(x, 374761393) + Math.imul(y, 668265263);
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}
const fade = t => t * t * t * (t * (t * 6 - 15) + 10);
export function noise2(x, y) {
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
  const u = fade(xf), v = fade(yf);
  const a = h2(xi, yi), b = h2(xi + 1, yi), c = h2(xi, yi + 1), d = h2(xi + 1, yi + 1);
  return (a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v) * 2 - 1;
}
export function fbm(x, y, oct = 4) {
  let s = 0, a = 0.5, f = 1;
  for (let i = 0; i < oct; i++) { s += a * noise2(x * f, y * f); f *= 2.03; a *= 0.5; }
  return s;
}
export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
export const damp = (a, b, k, dt) => lerp(a, b, 1 - Math.exp(-k * dt));
function h3(x, y, z) { let n = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(z, 1440662683); n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; }
/** smooth value noise in space, -1..1 */
export function noise3(x, y, z) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z), u = fade(x - xi), v = fade(y - yi), w = fade(z - zi);
  const L = (a, b, t) => a + (b - a) * t, q = k => L(L(h3(xi, yi, zi + k), h3(xi + 1, yi, zi + k), u), L(h3(xi, yi + 1, zi + k), h3(xi + 1, yi + 1, zi + k), u), v);
  return L(q(0), q(1), w) * 2 - 1;
}
/** distance from (x, z) to the segment a-b, and the position k (0..1) along it */
export function segDist(x, z, ax, az, bx, bz) { const dx = bx - ax, dz = bz - az, k = clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)); return [Math.hypot(x - ax - dx * k, z - az - dz * k), k]; }
/** smooth minimum and maximum (k = width of the blend) */
export const smin = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25; };
export const smax = (a, b, k) => -smin(-a, -b, k);
/** four tiling noises in one 256 x 256 RGBA image: R soft clouds, G other clouds, B cells, A fine grain */
export const noiseTile = N => drain(tiling(N));
/** the same as a work in pieces (works.js) */
export function* tiling(N = 256) {
  const out = new Uint8Array(N * N * 4), lat = (x, y, p, s) => h2(((x % p) + p) % p + s * 131, ((y % p) + p) % p + s * 71);
  const vn = (x, y, p, s) => { const xi = Math.floor(x), yi = Math.floor(y), u = fade(x - xi), v = fade(y - yi), a = lat(xi, yi, p, s), b = lat(xi + 1, yi, p, s), c = lat(xi, yi + 1, p, s), d = lat(xi + 1, yi + 1, p, s); return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; };
  const C = 14, px = [], py = []; for (let i = 0; i < C * C; i++) { px.push(h2(i, 7)); py.push(h2(i, 19)); }
  for (let j = 0; j < N; j++) { if (j % 16 === 15) yield 'noise'; for (let i = 0; i < N; i++) {
    const x = i / N, y = j / N; let r = 0, g = 0, a = 0.52; for (let o = 0, p = 5; o < 4; o++, p *= 2) { r += a * vn(x * p, y * p, p, o + 1); g += a * vn(x * p, y * p, p, o + 9); a *= 0.52; }
    const cx = x * C, cy = y * C, ix = Math.floor(cx), iy = Math.floor(cy); let d1 = 9, d2 = 9; for (let m = -1; m <= 1; m++) for (let n = -1; n <= 1; n++) { const k = ((iy + m + C) % C) * C + (ix + n + C) % C, dx = ix + n + px[k] - cx, dy = iy + m + py[k] - cy, d = dx * dx + dy * dy; if (d < d1) { d2 = d1; d1 = d; } else if (d < d2) d2 = d; }
    const f = vn(x * 90, y * 90, 90, 21) * 0.6 + vn(x * 45, y * 45, 45, 22) * 0.4, k = (j * N + i) * 4;
    out[k] = clamp((r - 0.5) * 1.75 + 0.5) * 255; out[k + 1] = clamp((g - 0.5) * 1.75 + 0.5) * 255; out[k + 2] = clamp((Math.sqrt(d2) - Math.sqrt(d1)) * 1.6) * 255; out[k + 3] = f * 255;
  } }
  return out;
}
