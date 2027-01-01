// Four lighthouses of grey granite around the plaza. Each one speaks for a group of Sentries: its light turns mint when the group has signed.
import { THREE, PAL, G, Builder, xf, pure, still, arch, villager } from '../core/kit.js';
import { patch } from '../core/env.js';
import { current } from '../core/quality.js';
import { noise3, clamp } from '../core/noise.js';
import { once, onceIn, rnd } from '../core/stage_base.js';
import { drain } from '../core/works.js';
import { Line } from '../core/quick.js';
import { turned, pane, Lamp, Beam } from '../core/stage_set.js';
import { tier } from '../core/stage_glass.js';

/** where the towers stand: [x, z, height] */
export const WIDE = [[-10.6, -5.2, 7.4], [-4.5, -10.9, 9.2], [4.5, -10.9, 8.4], [10.6, -5.2, 7.0]];
export const SIGNED = '#46dcae';
const TAU = Math.PI * 2, step = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); }, C = h => new THREE.Color(h);
const GREY = ['#8a8c8d', '#9b9b98', '#7f8386', '#a6a39c', '#958f8a', '#9c9486', '#777b7e'].map(C), LICHEN = C('#a8893c'), ALGAE = C('#3f4334'), SALT = C('#c4c1b8'), RUST = C('#7c4a2c'), LIME = C('#efece2'), JOINT = C('#74757a'), COPPER = C('#5f4a35'), PATINA = C('#789788'), OAK = '#6f6455', IRON = pure('#3b3c3e');

/**
 * Blocks of granite fitted in rings. Every block is a piece of its own, with its own grey, worn edges and a joint around it.
 * ring(r0, r1, y0, y1, n, o): radius at the foot and at the head, from y0 to y1, n blocks ; o.cap = how far the top goes inwards ; o.turn ; o.paint(x, y, z, angle, block colour) ; o.holes = [[angle, half width, y0, y1]]
 */
class Masonry {
  constructor(sub) { this.sub = sub; this.f = new Float32Array(14 * 8192); this.i = 0; this.seed = 1; this.id = this.hu = this.hv = 0; }
  /** four points of the table in turn */
  quad(i, j, k, l) { let f = this.f; const o = this.i, { hu, hv, id } = this; if (o + 84 > f.length) { f = new Float32Array(f.length * 2); f.set(this.f); this.f = f; } put(f, o, i, hu, hv, id); put(f, o + 14, j, hu, hv, id); put(f, o + 28, k, hu, hv, id); put(f, o + 42, i, hu, hv, id); put(f, o + 56, k, hu, hv, id); put(f, o + 70, l, hu, hv, id); this.i = o + 84; }
  ring(r0, r1, y0, y1, n, { cap = 0, turn = 0, paint, holes = [], rough = 0.016, under = 0 } = {}) {
    const gap = 0.006, bev = 0.016, R = y => r0 + (r1 - r0) * (y - y0) / (y1 - y0), slope = (r0 - r1) / (y1 - y0), rm = (r0 + r1) / 2, ym = (y0 + y1) / 2, w = this.sub, da = bev / rm, yb = y0 + gap, yt = y1 - gap, W = w + 1, L0 = 1 / Math.hypot(1, 0 + slope), L1 = 1 / Math.hypot(1, 1.2 + slope), L2 = 1 / Math.hypot(1, -1.2 + slope), cut = []; for (let i = 0; i < n; i++) cut.push((i + (rnd(this.seed * 3.1 + i) - 0.5) * 0.34) / n * TAU + turn);
    let out = 0, m = 0, red = 0, green = 0, blue = 0;
    /** the point k of the block: angle a, its sine and its cosine, height, depth under the face ; the normal: its sine, its cosine, how far it leans, 1 / its length */
    const at = (k, a, s, c, y, d, ns, nc, ny, l) => { const r = R(y) + out - d, x = s * r, z = c * r; _k.r = red; _k.g = green; _k.b = blue; paint?.(_k, x, y, z, a); k *= 11; Q[k] = x; Q[k + 1] = y; Q[k + 2] = z; Q[k + 3] = ns * l; Q[k + 4] = (ny + slope) * l; Q[k + 5] = nc * l; Q[k + 6] = (a - m) * rm; Q[k + 7] = y - ym; Q[k + 8] = _k.r; Q[k + 9] = _k.g; Q[k + 10] = _k.b; };
    const row = (o, y, d, ny, l) => { for (let j = 0; j <= w; j++) at(o + j, _A[j], _S[j], _K[j], y, d, _S[j], _K[j], ny, l); }, side = (o, a, s, c, d, na) => { const ns = Math.sin(a + na), nc = Math.cos(a + na); at(o, a, s, c, yb + bev, d, ns, nc, 0, L0); at(o + 1, a, s, c, yt - bev, d, ns, nc, 0, L0); };
    /** the top of a block that carries nothing, or what shows under it. n: which way it looks */
    const flat = (c, y, n) => { const o = 4 * W + 8; for (let e = 0; e < 2; e++) { const d = e ? c : bev * 1.3; for (let j = 0; j <= w; j++) { const k = o + e * W + j; at(k, _A[j], _S[j], _K[j], y, d, _S[j], _K[j], 0, L0); const q = k * 11; Q[q + 3] = Q[q + 5] = 0; Q[q + 4] = n; Q[q + 7] = this.hv - d * 0.8; } } for (let j = 0; j < w; j++) n > 0 ? this.quad(o + j, o + j + 1, o + W + 1 + j, o + W + j) : this.quad(o + j + 1, o + j, o + W + j, o + W + 1 + j); };
    for (let i = 0; i < n; i++) {
      let a0 = cut[i], a1 = i + 1 < n ? cut[i + 1] : cut[0] + TAU; a0 += gap / rm; a1 -= gap / rm; const list = [[a0, a1]]; for (const [h, w, b, t] of holes) { if (y1 < b + 0.02 || y0 > t - 0.02) continue; const e = w / rm; for (const L of list) for (const o of [-TAU, 0, TAU]) { const p = h + o - e, q = h + o + e; if (L[1] <= p || L[0] >= q) continue; if (L[0] < p && L[1] > q) { list.push([q, L[1]]); L[1] = p; } else if (L[0] < p) L[1] = p; else if (L[1] > q) L[0] = q; else L[1] = L[0]; } }
      for (const [b0, b1] of list) { if ((b1 - b0) * rm < 0.05) continue; const seed = this.seed++, k0 = GREY[Math.floor(rnd(seed + 0.5) * GREY.length)], shade = 1.00 + 0.30 * rnd(seed + 0.7); out = rnd(seed) * rough; red = k0.r * shade; green = k0.g * shade; blue = k0.b * shade; m = (b0 + b1) / 2; this.id = Math.floor(rnd(seed + 0.3) * 256); this.hu = (b1 - b0) * rm / 2 + gap; this.hv = (y1 - y0) / 2;
        for (let j = 0; j <= w; j++) { const a = _A[j] = b0 + da + (b1 - b0 - 2 * da) * j / w; _S[j] = Math.sin(a); _K[j] = Math.cos(a); } const f1 = W, t = W * 2, b = W * 3, L = W * 4;
        row(0, yb + bev, 0, 0, L0); row(f1, yt - bev, 0, 0, L0); row(t, yt, bev * 1.3, 1.2, L1); row(b, yb, bev * 1.3, -1.2, L2); for (let j = 0; j < w; j++) { this.quad(j, j + 1, f1 + j + 1, f1 + j); this.quad(f1 + j, f1 + j + 1, t + j + 1, t + j); if (!under) this.quad(b + j, b + j + 1, j + 1, j); }
        side(L, b0, Math.sin(b0), Math.cos(b0), bev * 1.3, -0.8); side(L + 2, _A[0], _S[0], _K[0], 0, -0.5); side(L + 4, b1, Math.sin(b1), Math.cos(b1), bev * 1.3, 0.8); side(L + 6, _A[w], _S[w], _K[w], 0, 0.5); this.quad(L, L + 2, L + 3, L + 1); this.quad(L + 6, L + 4, L + 5, L + 7);
        if (cap) flat(cap, yt, 1); if (under) flat(under, yb, -1); } }
  }
  into(b, kind = 'stone') { return b.raw(this.f, this.i / 14, kind, null, 14); }
}
/** the points of the block that is being made: place (3 numbers), normal (3), where on the block (2), colour (3) ; angles across the block, their sines and cosines */
const Q = new Float64Array(11 * 64), _A = new Float64Array(8), _S = new Float64Array(8), _K = new Float64Array(8), _k = new THREE.Color();
const put = (f, o, q, hu, hv, id) => { q *= 11; f[o] = Q[q]; f[o + 1] = Q[q + 1]; f[o + 2] = Q[q + 2]; f[o + 3] = Q[q + 3]; f[o + 4] = Q[q + 4]; f[o + 5] = Q[q + 5]; f[o + 6] = Q[q + 6]; f[o + 7] = Q[q + 7]; f[o + 8] = hu; f[o + 9] = hv; f[o + 10] = Q[q + 8]; f[o + 11] = Q[q + 9]; f[o + 12] = Q[q + 10]; f[o + 13] = id; };
const _c = new THREE.Color();
/** a box whose edges are cut has 24 points, three at each corner: which one stands at each corner of its 44 triangles, and the normals there */
const CUT = () => once('ph-cut', () => {
  const I = [], N = [], X = [2, 2, 2], at = (f, s) => s.map((v, i) => v * (X[i] - (i === f ? 0 : 1))), id = q => q.f * 8 + (q.s[0] > 0 ? 1 : 0) + (q.s[1] > 0 ? 2 : 0) + (q.s[2] > 0 ? 4 : 0), pt = (f, s) => ({ f, s, p: at(f, s) }), S = [-1, 1], k = Math.SQRT1_2;
  const tri = (a, b, c, n) => { const u = [0, 1, 2].map(i => b.p[i] - a.p[i]), v = [0, 1, 2].map(i => c.p[i] - a.p[i]), z = (u[1] * v[2] - u[2] * v[1]) * n[0] + (u[2] * v[0] - u[0] * v[2]) * n[1] + (u[0] * v[1] - u[1] * v[0]) * n[2]; for (const q of z > 0 ? [a, b, c] : [a, c, b]) { I.push(id(q)); N.push(...n); } };
  for (let f = 0; f < 3; f++) { const g = (f + 1) % 3, r = (f + 2) % 3, set = (a, b, c) => { const q = [0, 0, 0]; q[f] = a; q[g] = b; q[r] = c; return q; };
    for (const a of S) { const A = pt(f, set(a, -1, -1)), B = pt(f, set(a, 1, -1)), C = pt(f, set(a, 1, 1)), D = pt(f, set(a, -1, 1)), n = set(a, 0, 0); tri(A, B, C, n); tri(A, C, D, n); for (const b of S) { const n2 = set(a * k, b * k, 0), p0 = pt(f, set(a, b, -1)), p1 = pt(f, set(a, b, 1)), q0 = pt(g, set(a, b, -1)), q1 = pt(g, set(a, b, 1)); tri(p0, p1, q1, n2); tri(p0, q1, q0, n2); } } }
  for (const a of S) for (const b of S) for (const c of S) tri(pt(0, [a, b, c]), pt(1, [a, b, c]), pt(2, [a, b, c]), [a * 0.577, b * 0.577, c * 0.577]); return { I: Uint8Array.from(I), N: new Float32Array(N) };
});
/** a dressed stone: a box whose edges are cut, 44 triangles (12 when the edge is too small to be seen) */
function hewn(w, h, d, e = 0.016) {
  if (current().veg < 0.5) return G.box(w, h, d); const { I, N } = CUT(), P = new Float32Array(I.length * 3), x = w / 2, y = h / 2, z = d / 2; for (let i = 0, j = 0; i < I.length; i++, j += 3) { const q = I[i], f = q >> 3; P[j] = (q & 1 ? 1 : -1) * (x - (f === 0 ? 0 : e)); P[j + 1] = (q & 2 ? 1 : -1) * (y - (f === 1 ? 0 : e)); P[j + 2] = (q & 4 ? 1 : -1) * (z - (f === 2 ? 0 : e)); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.type = 'HewnGeometry'; return g;
}

/** the stone, the iron, the copper of one lighthouse in one mesh; the same height gives the same mesh */
const body = (h, painted) => onceIn(`ph-tower${h}${painted}${current().veg}`, function* () {
  const q = current(), rich = q.veg >= 1 ? 2 : q.veg >= 0.5 ? 1 : 0, b = new Builder(Math.round(h * 10)), M = new Masonry(rich > 1 ? 3 : 2), top = h - 0.96, R = y => { const u = clamp((y - 0.38) / (top - 0.38)); return 0.70 + 0.10 * (1 - u) + 0.36 * Math.pow(1 - u, 2.3); }, seg = [18, 28, 40][rich];
  const holes = [[0, 0.33, 0.2, 1.62], [0.55, 0.15, h * 0.40, h * 0.40 + 0.44], [-0.35, 0.15, h * 0.62, h * 0.62 + 0.44]];
  // weather: lichen where the rain comes from, weeds at the foot, salt on the side of the sea, rust under the iron
  const paint = (c, x, y, z, a) => { const n = noise3(x * 2.2, y * 1.6, z * 2.2), m = noise3(x * 5 + 9, y * 4, z * 5), west = clamp(0.25 - 0.95 * Math.sin(a + 0.35)), up = y / h; if (painted) { const e = Math.min(up - 0.44, 0.84 - up) * 9; c.lerp(LIME, step(0.0, 0.25, e + n * 0.8 - 0.10) * step(-0.62, -0.26, m + n * 0.5 - 0.22 * west) * 0.94); }
    c.lerp(LICHEN, step(0.10, 0.55, n * 0.8 + m * 0.35 + west * 0.42 - 0.16) * 0.40 * west); c.lerp(SALT, step(0.15, 0.6, m) * 0.30 * (1 - west)); c.lerp(ALGAE, step(1.5, 0.0, y + n * 0.9) * 0.72); if (y > h - 1.9) { const s = Math.pow(0.5 + 0.5 * Math.cos(a * 12), 3); c.lerp(RUST, clamp(1 - (h - y) / 1.7) * (0.16 + 0.55 * s) * (0.55 + 0.45 * m)); } c.multiplyScalar(1 - 0.42 * step(h - 0.55, h - 0.12, y) * (y < h - 0.07 ? 1 : 0)); };
  {
    M.ring(1.66, 1.64, -0.3, 0.17, 15, { cap: 0.24, paint }); M.ring(1.42, 1.40, 0.17, 0.38, 13, { cap: 0.26, turn: 0.2, paint, holes: [[0, 0.33, 0.3, 1]] });
    let y = 0.38, i = 0; const n = Math.round((top - 0.38) / (rich ? 0.315 : 0.44)); for (; i < n; i++) { const y1 = i === n - 1 ? top : 0.38 + (top - 0.38) * (i + 1 + (rnd(i + h) - 0.5) * 0.24) / n, r = (R(y) + R(y1)) / 2; M.ring(R(y), R(y1), y, y1, Math.max(8, Math.round(TAU * r / (rich ? 0.53 : 0.74))), { turn: i % 2 ? 0.28 : 0, paint, holes }); y = y1; if (i % 4 === 3) yield; }
    M.ring(0.76, 0.78, top, top + 0.11, 10, { cap: 0.1, under: 0.1, paint }); M.ring(0.70, 0.72, top + 0.11, h - 0.36, 9, { turn: 0.3, paint }); M.ring(0.72, 0.74, h - 0.36, h - 0.17, 9, { paint });
    M.ring(1.03, 1.12, h - 0.17, h - 0.06, 12, { turn: 0.1, under: 0.36, paint }); M.ring(1.175, 1.175, h - 0.06, h + 0.075, 13, { cap: 0.62, under: 0.12, paint, rough: 0.006 }); yield; M.into(b);
    b.add(new THREE.LatheGeometry([[1.40, 0.02], [1.38, 0.30], ...Array.from({ length: 12 }, (_, j) => { const v = 0.36 + (top - 0.36) * j / 11; return [R(v) - 0.030, v]; }), [0.735, top + 0.008], [0.75, top + 0.10], [0.67, top + 0.112], [0.67, h - 0.12], [1.08, h - 0.075], [1.145, h - 0.045], [1.150, h + 0.058], [0.50, h + 0.060]].map(p => new THREE.Vector2(...p)), seg), still((x, y, z) => { _c.copy(JOINT); if (painted) { paint(_c, x, y, z, Math.atan2(x, z)); _c.multiplyScalar(0.86); } return Object.assign(_c, { pure: true }); }), null, 'plaster'); yield;
    if (rich) for (let j = 0; j < 14; j++) { const a = j / 14 * TAU, k = C(GREY[j % 7]).lerp(RUST, 0.18 * (j % 3)).multiplyScalar(0.72); k.pure = true; const at = m => xf(Math.sin(a) * 0.74, h - 0.17, Math.cos(a) * 0.74, 0, a, 0).multiply(m); b.add(G.box(0.115, 0.10, 0.34), k, at(xf(0, -0.052, 0.13)), 'stone'); b.add(G.box(0.105, 0.12, 0.20), k, at(xf(0, -0.155, 0.06)), 'stone'); }
  }
  // the door and the small deep windows: jambs, lintel and sill of great dressed stones
  const dress = (i, j = 0) => Object.assign(C(GREY[(i * 3 + j) % 7]).multiplyScalar(1.10), { pure: true });
  yield; { const r = (R(0.38) + R(1.6)) / 2, at = m => xf(0, 0, r).multiply(m); for (const s of [-1, 1]) for (const [y, H, w] of [[0.52, 0.34, 0.20], [0.86, 0.33, 0.15], [1.20, 0.34, 0.20], [1.45, 0.15, 0.15]]) b.add(hewn(w, H - 0.01, 0.40, 0.018), dress(y * 9 | 0, s + 1), at(xf(s * (0.27 + w / 2), y, 0.02)), 'stone'); b.add(hewn(1.02, 0.25, 0.46, 0.022), dress(4), at(xf(0, 1.645, 0.02)), 'stone'); b.add(hewn(1.10, 0.055, 0.54, 0.014), dress(1), at(xf(0, 1.795, 0.03)), 'stone');
    for (let i = 0; i < 4; i++) b.add(G.box(0.128, 1.16, 0.05), Object.assign(C(OAK).multiplyScalar(0.8 + 0.3 * rnd(i + h)), { pure: true }), at(xf((i - 1.5) * 0.134, 0.95, 0.055)), 'wood'); for (const y of [0.62, 1.24]) b.add(G.box(0.46, 0.05, 0.02), IRON, at(xf(-0.02, y, 0.088)), 'iron'); b.add(new THREE.TorusGeometry(0.040, 0.009, 5, 12), IRON, at(xf(0.17, 0.92, 0.095)), 'iron'); b.add(hewn(1.06, 0.17, 0.62, 0.03), dress(2), xf(0, 0.29, 1.32), 'stone'); b.add(hewn(1.24, 0.17, 0.62, 0.03), dress(5), xf(0, 0.115, 1.70), 'stone'); }
  yield;
  holes.slice(1).forEach(([a, , y0, y1], i) => { const r = R((y0 + y1) / 2), at = m => xf(Math.sin(a) * r, (y0 + y1) / 2, Math.cos(a) * r, 0, a, 0).multiply(m); for (const s of [-1, 1]) b.add(hewn(0.10, 0.42, 0.20, 0.014), dress(i + 1, s + 1), at(xf(s * 0.155, 0, 0)), 'stone'); b.add(hewn(0.50, 0.13, 0.22, 0.016), dress(i + 3), at(xf(0, 0.262, 0)), 'stone'); b.add(hewn(0.46, 0.085, 0.26, 0.016), dress(i), at(xf(0, -0.245, 0.02)), 'stone'); b.add(G.box(0.24, 0.44, 0.02), pure('#1b2226'), at(xf(0, 0, -0.012)), 'crystal'); b.glow(G.box(0.17, 0.17, 0.01), PAL.lamp, at(xf(0, -0.10, 0)), 0.62); b.add(G.box(0.018, 0.42, 0.02), LIME, at(xf(0, 0, 0.004)), 'wood'); b.add(G.box(0.22, 0.018, 0.02), LIME, at(xf(0, 0.02, 0.004)), 'wood'); });
  // the gallery: posts and rails of forged iron
  yield; const rod = (r, H, n = 6) => new THREE.CylinderGeometry(r, r, H, n).translate(0, H / 2, 0), hoop = (r, y, t) => new THREE.TorusGeometry(r, t, rich > 1 ? 5 : 3, seg).rotateX(Math.PI / 2).translate(0, y, 0); for (const [y, t] of [[0.60, 0.018], [0.42, 0.009], [0.25, 0.009]]) b.add(hoop(1.09, h + y, t), IRON, null, 'iron'); const post = rod(0.015, 0.54), knob = rich && new THREE.SphereGeometry(0.030, 6, 4), foot = rich && G.cyl(0.038, 0.045, 0.03, 7); for (let i = 0; i < 12; i++) { const a = i / 12 * TAU, x = Math.sin(a) * 1.09, z = Math.cos(a) * 1.09; b.add(post, IRON, xf(x, h + 0.07, z), 'iron'); if (rich) b.add(knob, IRON, xf(x, h + 0.635, z), 'iron').add(foot, IRON, xf(x, h + 0.07, z), 'iron'); }
  // the lantern: a low wall of riveted iron, slim bars, a dome of copper gone green
  yield; b.add(turned([[0.66, h + 0.07], [0.655, h + 0.10], [0.625, h + 0.115], [0.62, h + 0.26], [0.65, h + 0.275], [0.65, h + 0.305], [0.50, h + 0.315]], seg, 20), pure('#4a4b49'), null, 'iron'); const bar = G.box(0.030, 1.10, 0.040); for (let i = 0; i < 8; i++) { const a = (i + 0.5) / 8 * TAU; b.add(bar, IRON, xf(Math.sin(a) * 0.585, h + 0.85, Math.cos(a) * 0.585, 0, a, 0), 'iron'); } if (rich) b.add(hoop(0.585, h + 0.84, 0.010), IRON, null, 'iron');
  const prof = [[0.60, 1.36], [0.76, 1.375], [0.785, 1.41], [0.775, 1.45], [0.70, 1.49], [0.665, 1.60], [0.56, 1.75], [0.40, 1.87], [0.22, 1.94], [0.13, 1.96]], skin = still((x, y, z) => { const a = Math.atan2(x, z), n = noise3(x * 4, y * 5, z * 4), s = noise3(Math.sin(a) * 7, 1, Math.cos(a) * 7); return Object.assign(_c.copy(PATINA).lerp(COPPER, step(0.05, 0.6, n * 0.6 + s * 0.6 + (y - h < 1.44 ? 0.12 : 0)) * 0.75).multiplyScalar(0.86 + 0.2 * n), { pure: true }); }); b.add(turned(prof.map(([r, y]) => [r, h + y]), seg, rich ? 34 : 16), skin, null, 'plaster');
  yield; if (rich) for (let i = 0; i < 8; i++) { const a = i / 8 * TAU, c = new Line(prof.slice(4).map(([r, y]) => new THREE.Vector3(Math.sin(a) * (r + 0.004), h + y + 0.004, Math.cos(a) * (r + 0.004)))); b.add(new THREE.TubeGeometry(c, rich > 1 ? 10 : 6, 0.014, 5), Object.assign(C('#6a6350'), { pure: true }), null, 'brass'); }
  b.add(turned([[0.15, h + 1.94], [0.13, h + 2.00], [0.085, h + 2.02], [0.085, h + 2.07], [0.125, h + 2.12], [0.10, h + 2.19], [0.03, h + 2.23], [0, h + 2.235]], 16, 18), skin, null, 'brass'); b.add(new THREE.CylinderGeometry(0.006, 0.014, 0.30, 6), IRON, xf(0, h + 2.36, 0), 'iron'); b.add(new THREE.SphereGeometry(0.024, 8, 6), PAL.brass, xf(0, h + 2.30, 0), 'brass');
  // behind all that, never drawn, what casts the shadow below the highest quality: the same outline in plain pieces, for an eighth of the work
  yield; const all = b.g.B.reduce((n, q) => n + q.n, 0), lathe = P => b.add(new THREE.LatheGeometry(P.map(p => new THREE.Vector2(...p)), 18), GREY[0], null, 'stone'), box = (w, H, d, m) => b.add(G.box(w, H, d), GREY[0], m, 'stone'), door = m => xf(0, 0, (R(0.38) + R(1.6)) / 2).multiply(m);
  lathe([[1.645, -0.3], [1.63, 0.165], [1.41, 0.168], [1.39, 0.375], ...Array.from({ length: 9 }, (_, j) => { const v = 0.376 + (top - 0.376) * j / 8; return [R(v) - 0.015, v]; }), [0.755, top + 0.01], [0.755, top + 0.10], [0.70, top + 0.11], [0.73, h - 0.17], [1.11, h - 0.15], [1.165, h - 0.055], [1.165, h + 0.07], [0.655, h + 0.07], [0.62, h + 0.12], [0.62, h + 0.26], [0.65, h + 0.30], [0, h + 0.31]]); lathe([[0, 1.37], [0.60, 1.36], [0.78, 1.40], [0.70, 1.49], [0.665, 1.60], [0.56, 1.75], [0.40, 1.87], [0.14, 1.96], [0.09, 2.05], [0.12, 2.13], [0, 2.235]].map(([r, y]) => [r, h + y]));
  for (let j = 0; j < 14; j++) { const a = j / 14 * TAU; if (rich) box(0.115, 0.20, 0.28, xf(Math.sin(a) * 0.84, h - 0.27, Math.cos(a) * 0.84, 0, a, 0)); } for (let i = 0; i < 8; i++) { const a = (i + 0.5) / 8 * TAU; box(0.030, 1.10, 0.040, xf(Math.sin(a) * 0.585, h + 0.85, Math.cos(a) * 0.585, 0, a, 0)); } for (let i = 0; i < 12; i++) { const a = i / 12 * TAU, x = Math.sin(a) * 1.09, z = Math.cos(a) * 1.09; b.add(new THREE.CylinderGeometry(0.015, 0.015, 0.54, 3, 1, true), IRON, xf(x, h + 0.34, z), 'iron'); if (rich) b.add(new THREE.OctahedronGeometry(0.031), IRON, xf(x, h + 0.635, z), 'iron'); } for (const [y, t] of [[0.60, 0.018], [0.42, 0.009], [0.25, 0.009]]) b.add(new THREE.TorusGeometry(1.09, t, 3, 20).rotateX(Math.PI / 2), IRON, xf(0, h + y, 0), 'iron');
  for (const s of [-1, 1]) box(0.16, 1.17, 0.40, door(xf(s * 0.355, 0.94, 0.02))); box(1.02, 0.25, 0.46, door(xf(0, 1.645, 0.02))); box(1.10, 0.055, 0.54, door(xf(0, 1.795, 0.03))); box(1.06, 0.17, 0.62, xf(0, 0.29, 1.32)); box(1.24, 0.17, 0.62, xf(0, 0.115, 1.70));
  for (const [a, , y0, y1] of holes.slice(1)) { const r = R((y0 + y1) / 2), at = m => xf(Math.sin(a) * r, (y0 + y1) / 2, Math.cos(a) * r, 0, a, 0).multiply(m); for (const s of [-1, 1]) box(0.10, 0.42, 0.20, at(xf(s * 0.155, 0, 0))); box(0.50, 0.13, 0.22, at(xf(0, 0.262, 0))); box(0.46, 0.085, 0.26, at(xf(0, -0.245, 0.02))); }
  yield; const g = yield* b.building(), lit = g.userData.lit; lit.geometry.setDrawRange(0, lit.userData.all = all); return g;
});
const twin = m => { const c = new THREE.Mesh(m.geometry, m.material), all = m.userData.all; c.castShadow = m.castShadow; c.receiveShadow = m.receiveShadow; if (all) { c.onBeforeShadow = () => { if (tier() < 2 && c.geometry === m.geometry) m.geometry.setDrawRange(all, Infinity); }; c.onAfterShadow = () => m.geometry.setDrawRange(0, all); } return c; };

/** the lens: six panels of ringed prisms in frames of brass, round the flame. Its colour attribute tells where a point lies on its panel */
const LR = 0.34, LH = 0.86, LW = 2 * LR * Math.tan(Math.PI / 6), optic = () => once('ph-lens', () => { const P = [], N = [], K = [], q = (a, x, y) => { const s = Math.sin(a), c = Math.cos(a); P.push(s * LR + c * x, y, c * LR - s * x); N.push(s, 0, c); K.push(x / LW + 0.5, y / LH + 0.5, 0); }; for (let i = 0; i < 6; i++) { const a = i / 6 * TAU, w = LW / 2, h = LH / 2; q(a, -w, -h); q(a, w, -h); q(a, w, h); q(a, -w, -h); q(a, w, h); q(a, -w, h); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(K, 3)); return g; });
const prisms = u => patch(new THREE.MeshLambertMaterial({ vertexColors: true, transparent: true, side: THREE.DoubleSide, depthWrite: false }), { rim: 0, local: true, uni: u, key: 'fresnel', pars: 'uniform float uLK; uniform vec3 uLC;', extraFrag: /* glsl */`{
  vec2 q = (vColor.xy - 0.5)*vec2(${LW.toFixed(4)}, ${LH.toFixed(4)}); vec3 T = normalize(vec3(sysN.z, 0.0, -sysN.x) + 1e-5); bool cap = abs(q.y) > 0.235; float r = length(q), t = cap ? abs(q.y) - 0.235 : max(r - 0.062, 0.0), w = fwidth(t)/0.034, f = fract(t/0.034), far = smoothstep(0.75, 0.25, w); vec2 d = cap ? vec2(0.0, sign(q.y)) : q/max(r, 1e-3);
  float tilt = !cap && r < 0.062 ? r*9.0 : (f - 0.35)*1.15*far + 0.12; vec3 n = normalize(sysN + (T*d.x + vec3(0.0, d.y, 0.0))*tilt), R = reflect(sysV, n), I = refract(sysV, n, 0.72); if (dot(I, I) < 0.01) I = sysV;
  vec3 sky = skyBase(normalize(vec3(R.x, abs(R.y) + 0.03, R.z))), thru = skyBase(normalize(vec3(I.x, abs(I.y*2.2) + 0.04, I.z))); float fz = pow(1.0 - clamp(abs(dot(n, sysV)), 0.0, 1.0), 2.0), edge = smoothstep(0.16 + w, 0.05, f)*far*(r < 0.062 && !cap ? 0.0 : 1.0), hl = pow(max(dot(R, uKeyDir), 0.0), 60.0);
  vec3 c = thru*vec3(0.44, 0.60, 0.55)*(0.45 + 0.75*f) + sky*(0.16 + 0.6*fz) + uKeyCol*hl*0.5; c = mix(c, vec3(0.030, 0.055, 0.050), edge*0.65); float face = clamp(abs(dot(sysN, sysV)), 0.0, 1.0), core = exp(-r*r*34.0);
  vec3 on = mix(uLC*(0.95 + 0.70*f)*(1.0 - 0.40*edge), vec3(1.0, 1.0, 0.97)*1.9, core*face*0.85) + uLC*0.35; c = mix(c, on, uLK); float al = mix(0.62 + 0.25*fz + 0.2*edge, 0.94, uLK);
  float fr = max(smoothstep(${(LW / 2 - 0.026).toFixed(4)}, ${(LW / 2 - 0.020).toFixed(4)}, abs(q.x)), max(smoothstep(0.400, 0.406, abs(q.y)), smoothstep(0.010, 0.006, abs(abs(q.y) - 0.235)))); c = mix(c, vec3(0.30, 0.21, 0.10)*(0.35 + 0.9*max(dot(sysN, uKeyDir), 0.0)*uKeyCol + sky*0.5) + uLC*uLK*0.12, fr); outgoingLight = c; diffuseColor.a = mix(al, 1.0, fr); }` });

/** one lighthouse, h metres from the ground to the gallery. painted: a band of lime wash that the sea has worn away */
export const tower = (h, painted) => drain(raising(h, painted));
/** the same as a work in pieces */
export function* raising(h = 8, painted = false) {
  const g = new THREE.Group(), src = yield* body(h, painted), top = h; yield; for (const m of src.children) g.add(twin(m));
  const L = new Lamp({ r: 0.12, halo: 30, color: SIGNED }), lens = new THREE.Mesh(optic(), prisms(L.u)), glass = new THREE.Mesh(once('ph-pane', () => new THREE.CylinderGeometry(0.575, 0.575, 1.08, 40, 1, true)), pane()), beam = new Beam({ len: 20, r0: 0.16, r1: 2.0, color: SIGNED }); L.position.y = lens.position.y = glass.position.y = beam.position.y = top + 0.84; lens.renderOrder = 1; glass.renderOrder = 2; g.add(L, beam, lens, glass);
  let on = 0, goal = 0, ray = 0, rayGoal = 0, turn = h; const eye = new THREE.Vector3(0, top + 0.84, 0), way = new THREE.Vector3();
  return Object.assign(g, { h, lamp: L, beam, eye, set(v) { goal = v; return g; },
    /** its size, 1 = as it stands on the island. The beam keeps its length */
    resize(k) { g.size = k; g.scale.setScalar(k); beam.scale.z = 1 / k; return g; }, now(v) { goal = on = v; L.set(v); return g; },
    /** turns the beam towards a point of the stage; null puts it out */
    aim(p, v = 1) { if (p) { beam.lookAt(g.parent ? g.parent.localToWorld(new THREE.Vector3(...(p.toArray?.() || p))) : new THREE.Vector3(...p)); } rayGoal = p ? v : 0; return g; },
    tick(dt) { on += (goal - on) * Math.min(1, dt * 4); L.set(on); ray += (rayGoal - ray) * Math.min(1, dt * 3); beam.set(ray); turn += dt * (0.25 + 0.35 * on); if (ray > 0.02) { way.set(0, 0, 1).applyQuaternion(beam.quaternion); turn = Math.atan2(way.x, way.z); } lens.rotation.y = turn; } });
}
export function* landmark() {
  const g = new THREE.Group(), b = new Builder(); arch.plaza(b, 16.4, 0.02, '#8f9498', 'slabs', ['#6c8040', '#546c33']); b.paint('#99999a'); g.add(yield* b.building()); const T = []; for (const [i, [x, z, h]] of WIDE.entries()) { yield; const t = yield* raising(h, i === 1); t.position.set(x, 0, z); t.rotation.y = -Math.atan2(x, -z) * 0.55; t.up = t.want = 1; t.size = 1; g.add(t); T.push(t); }
  let lit = 0, mine = false; const stand = t => { const k = t.up * t.up * (3 - 2 * t.up); t.visible = k > 0.002; t.position.y = -(1 - k) * (t.h + 2.7) * t.size; }, api = { group: g, towers: T, setLit(v) { lit = v; if (!mine) T.forEach(t => t.set(v * 0.85)); },
    /** the four towers back in their place, as they are seen from the sea */
    reset() { mine = false; T.forEach((t, i) => { const [x, z] = WIDE[i]; t.aim(null); t.set(lit * 0.85); t.resize(1); t.position.set(x, 0, z); t.up = t.want = 1; stand(t); }); },
    /** a lesson holds the lights: all dark, and the great towers go down into the plaza */
    take() { mine = true; T.forEach(t => { t.set(0); t.aim(null); t.want = 0; }); },
    /** tower i waits under the floor at this place; size = its scale */
    put(i, x, z, size) { const t = T[i]; t.resize(size); t.position.set(x, 0, z); t.up = t.want = 0; stand(t); return t; }, rise(i, v = true) { T[i].want = v ? 1 : 0; return T[i]; },
    update(dt) { for (const t of T) { if (t.up !== t.want) { t.up = t.want > t.up ? Math.min(1, t.up + dt / 0.95) : Math.max(0, t.up - dt / 0.8); stand(t); } t.tick(dt); } } }; return api;
}
/** Vega, who keeps the lights */
export function crew(ctx, { vega = [-6.6, 0, -0.4, 0.75], size = 1.4 } = {}) { const V = villager('#e2a63a', { scale: size }); V.position.set(vega[0], vega[1], vega[2]); V.rotation.y = vega[3]; ctx.add(V); return { vega: V, all: [V] }; }
