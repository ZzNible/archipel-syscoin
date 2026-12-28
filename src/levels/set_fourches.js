// The forks: one very old tree whose trunk parts in two. The arm on the left is longer, the arm on the right is heavier: the question of the island in one shape.
// Living bark next to dead silver wood, a hollow, roots that hold the rock. Two lanterns hang in it, one at the end of each arm.
import { THREE, PAL, Builder, xf, pure, still, arch, villager } from '../core/kit.js';
import { V, sculpting, sweep } from '../core/sculpt.js';
import { Line } from '../core/quick.js';
import { Foliage } from '../core/foliage.js';
import { current } from '../core/quality.js';
import { noise3, rng, clamp } from '../core/noise.js';
import { Lamp } from '../core/stage_set.js';

export const FORK = { x: -8.6, z: -7.8, ry: 0.7 };
const TAU = Math.PI * 2, step = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
// [x, y, z, radius] along the living heart of the tree
const TRUNK = [[0.10, -0.7, 0, 1.42], [0.06, 0.9, 0, 1.20], [-0.06, 2.3, 0.04, 1.10], [0.02, 3.5, 0, 1.04]], LEFT = [[-0.10, 3.2, 0, 0.78], [-0.82, 4.8, 0.16, 0.74], [-1.75, 6.5, 0.22, 0.61], [-2.45, 8.5, -0.10, 0.49], [-2.72, 10.6, -0.34, 0.38], [-3.25, 12.6, -0.16, 0.27], [-3.55, 14.6, -0.10, 0.17], [-3.50, 16.2, -0.08, 0.10], [-3.24, 17.0, 0, 0.055], [-3.05, 16.98, 0, 0.04]], RIGHT = [[0.24, 3.1, 0, 0.90], [1.05, 4.5, -0.20, 0.92], [1.95, 6.0, -0.30, 0.84], [2.50, 7.7, 0.02, 0.74], [3.05, 9.3, 0.20, 0.61], [2.95, 10.9, -0.04, 0.46], [3.42, 12.5, -0.20, 0.32], [3.62, 14.0, -0.16, 0.19], [3.24, 14.92, -0.02, 0.10], [2.80, 14.86, 0, 0.06]];
const ROOTS = Array.from({ length: 9 }, (_, i) => { const a = i / 9 * TAU + 0.25 + 0.3 * Math.sin(i * 2.3), l = 2.35 + 0.75 * ((i * 5) % 9) / 9, w = 0.30 + 0.10 * ((i * 4) % 7) / 7, b = a + 0.45 * Math.sin(i * 1.7 + 1), p = (q, r, y, s) => [Math.cos(q) * r + 0.06, y, Math.sin(q) * r, s]; return [p(a, 0.72, 1.35, w), p(a + 0.05, 1.32, 0.62, w * 0.88), p((a + b) / 2, l * 0.72, 0.36, w * 0.62), p(b, l, 0.05, w * 0.40), p(b + 0.1, l + 0.4, -0.35, w * 0.22)]; });
const { sqrt, abs, min, max, sin } = Math, noseg = 0.95, LIES = 3, WIDE = 0.42, KNOT = 0.30;
/** what `wood` found last: the limb nearest to the point, how far along it and round it the point lies, its radius there */
const at = { s: 0, a: 0, r: 1, i: 0 };
const spine = P => { const S = []; let L = 0; for (let j = 0; j < P.length - 1; j++) { const [x, y, z, r] = P[j], q = P[j + 1], u = [q[0] - x, q[1] - y, q[2] - z], l = Math.hypot(...u), e = abs(u[1]) > l * 0.55 ? [1, 0, 0] : [0, 1, 0], k = (e[0] * u[0] + e[1] * u[1]) / (l * l), A = [e[0] - u[0] * k, e[1] - u[1] * k, -u[2] * k], m = Math.hypot(...A).valueOf(), [ax, ay, az] = A.map(v => v / m), R = max(r, q[3]) + noseg;
  S.push({ x, y, z, ux: u[0], uy: u[1], uz: u[2], il: 1 / (l * l), r, dr: q[3] - r, L, l, y0: min(y, q[1]) - R, y1: max(y, q[1]) + R, e0: j === 0, e1: j === P.length - 2, ax, ay, az, bx: (u[1] * az - u[2] * ay) / l, by: (u[2] * ax - u[0] * az) / l, bz: (u[0] * ay - u[1] * ax) / l }); L += l; } return S; };
const BODY = [TRUNK, LEFT, RIGHT, ...ROOTS].map(spine), LIMBS = BODY.length, SEG = BODY.flat(), F = new Float64Array(SEG.length * 11), FROM = []; { let n = 0; for (const S of BODY) { FROM.push(n); n += S.length; } FROM.push(n); SEG.forEach((s, i) => F.set([s.x, s.y, s.z, s.ux, s.uy, s.uz, s.il, s.r, s.dr, s.y0, s.y1], i * 11)); }
/** the pieces of limbs that are looked at: all of them, or those that count near a point (see V in sculpt.js) */
const on = new Uint8Array(SEG.length), OF = new Uint8Array(SEG.length), far = new Float64Array(SEG.length), all = () => { many = SEG.length; for (let i = 0; i < many; i++) on[i] = i; knots = KNOTS.length; hollow = true; for (let i = 0; i < knots; i++) burr[i] = i; }; BODY.forEach((S, j) => { for (let i = FROM[j]; i < FROM[j + 1]; i++) OF[i] = j; });
let _w = -1, _t = 0, many = 0, knots = 0, hollow = true;
/** metres to the skin of the piece i */
const reach = (o, x, y, z) => { const a = x - F[o], b = y - F[o + 1], c = z - F[o + 2], ux = F[o + 3], uy = F[o + 4], uz = F[o + 5], t = (a * ux + b * uy + c * uz) * F[o + 6], k = t < 0 ? 0 : t > 1 ? 1 : t, p = a - ux * k, q = b - uy * k, r = c - uz * k; _t = t; return sqrt(p * p + q * q + r * r) - F[o + 7] - F[o + 8] * k; };
/** metres to the skin of a limb; the piece of it that is nearest stays in _w, _t */
const near = (j, x, y, z) => { let d = 9, w = -1, t = 0; for (let i = FROM[j]; i < FROM[j + 1]; i++) { const o = i * 11; if (y < F[o + 9] || y > F[o + 10]) continue; const e = reach(o, x, y, z); if (e < d) { d = e; w = i; t = _t; } } _w = w; _t = t; return d; };
const place = (o, i, w, t, x, y, z) => { const k = t < 0 ? 0 : t > 1 ? 1 : t, u = (t < 0 && w.e0) || (t > 1 && w.e1) ? t : k, a = x - w.x - w.ux * u, b = y - w.y - w.uy * u, c = z - w.z - w.uz * u; o.i = i; o.s = w.L + w.l * u; o.r = w.r + w.dr * k; o.a = Math.atan2(a * w.bx + b * w.by + c * w.bz, a * w.ax + b * w.ay + c * w.az); };
const TURN = [-0.34, 0.42, -0.36], PHASE = [0, 1.2, 0.4], blend = (a, b, k) => { const e = k - abs(a - b); return e > 0 ? min(a, b) - e * e / k * 0.25 : min(a, b); };
/** 0 living bark, 1 dead wood: a strip that climbs round the trunk from the roots, goes up the inside of the left arm and dies in a bare snag. side: how far its middle is */
const side = o => { const i = o.i, q = o.a + o.s * TURN[i], c = i === 0 ? -1.85 : i === 1 ? 0.35 : 2.9, w = i === 0 ? 0.66 - 0.02 * o.s : i === 1 ? 1.0 - 0.045 * o.s : 0.55 - 0.05 * o.s; return abs(((q - c) % TAU + TAU * 1.5) % TAU - Math.PI) - w; };
const rim = o => o.i > 2 ? (o.i === 9 || o.i === 5 ? -9 : 9) : (side(o) - 0.13 * sin(o.s * 2.3) - 0.07 * sin(o.s * 6.1)) * o.r, dead = o => { const e = side(o); return (e - 0.2001) * o.r > 0.06 ? 0 : (e + 0.2001) * o.r < -0.06 ? 1 : step(0.06, -0.06, rim(o)); };
const egg = (cx, cy, cz, rx, ry, rz) => (x, y, z) => (sqrt(((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 + ((z - cz) / rz) ** 2) - 1) * min(rx, rz), H1 = egg(0.30, 1.95, 1.12, 0.30, 0.78, 0.62), H2 = egg(-1.52, 6.3, 0.86, 0.16, 0.34, 0.40), HOLLOW = (x, y, z) => y < 4 ? H1(x, y, z) : H2(x, y, z);
const KNOTS = [[-0.95, 2.5, 0.75, 0.42], [1.02, 1.3, 0.55, 0.36], [0.85, 3.7, 0.72, 0.40], [-1.05, 3.6, 0.35, 0.34], [2.45, 6.2, 0.35, 0.42], [1.5, 6.9, 0.3, 0.30], [-2.35, 7.6, 0.25, 0.28], [2.2, 9.0, 0.5, 0.30], [-0.4, 0.9, 1.15, 0.36]], burr = new Uint8Array(KNOTS.length); all();
/** the bare limbs, melted together; when the point is near their skin, `at` tells where it lies. round: also the angle around the roots */
function limbs(x, y, z, round = true) {
  let d = 9, m = 9, i = 0, w = -1, t = 0, e = 9, v = -1, l = 0, last = -1; const top = y < 5.4, arms = y > 1.4, low = y < 2.7;
  for (let n = 0; n <= many; n++) { const s = n < many ? on[n] : -1, j = s < 0 ? 99 : OF[s]; if (j !== last) { if (e < 9) { if (e < m) { m = e; i = last; w = v; t = l; } d = blend(d, e, last < 3 ? WIDE : 0.34); } last = j; e = 9; } if (s < 0 || !(j === 0 ? top : j < 3 ? arms : low)) continue; const o = s * 11; if (y < F[o + 9] || y > F[o + 10]) continue; const h = reach(o, x, y, z); if (h < e) { e = h; v = s; l = _t; } }
  if (d > 0.45 || d < -0.45 || w < 0) return d; if (round || i < 3) place(at, i, SEG[w], t, x, y, z); else { const s = SEG[w]; at.i = i; at.r = s.r + s.dr * (t < 0 ? 0 : t > 1 ? 1 : t); } return d;
}
function wood(x, y, z) {
  let d = limbs(x, y, z, false); if (d > 0.45 || d < -0.45) return d; const o = at, i = o.i, big = min(1, o.r / 0.9);
  if (i < 3) { for (let j = 0; j < knots; j++) { const [a, b, c, r] = KNOTS[burr[j]]; if (abs(y - b) < 0.9) { const p = x - a, q = y - b, v = z - c; d = blend(d, sqrt(p * p + q * q + v * v) - r, KNOT); } } // burrs
    const q = o.a + o.s * TURN[i] + PHASE[i], u = sin(q * 2.5 + 0.7 * sin(o.s * 0.8 + PHASE[i])), n = sin(q * 6 + 1.7 * sin(o.s * 0.7 + q)); d -= big * (0.24 * (1 - (1 - abs(u)) ** 1.7) - 0.16 + 0.07 * n * abs(n)); d += dead(o) * 0.10 * big; }
  if (d < 0.35 && d > -0.35) { d -= (i > 2 ? 0.4 : 1) * 0.07 * big * noise3(x * 2.4, y * 0.8, z * 2.4); if (hollow) { const h = -HOLLOW(x, y, z), k = max(0.16 - abs(d - h), 0) / 0.16; d = max(d, h) + k * k * 0.04; } } return d;
}
/** what counts within r metres of a point, see V in sculpt.js. The bark swells by 0.40 and digs by 0.22 at most: further than that from the bare limbs there is no skin at all */
wood.focus = (x, y, z, r) => { all(); if (r === undefined) return 0; r *= 1.1 / LIES; let m = 9; const n = SEG.length; for (let i = 0; i < n; i++) { const e = far[i] = reach(i * 11, x, y, z); if (e < m) m = e; } m += 2 * WIDE + 2 * r; many = 0;
  for (let j = 0; j < LIMBS; j++) { let l = 9; for (let i = FROM[j]; i < FROM[j + 1]; i++) if (far[i] < l) l = far[i]; l = min(m, l + 2 * r); for (let i = FROM[j]; i < FROM[j + 1]; i++) if (far[i] <= l) on[many++] = i; }
  knots = 0; for (let i = 0; i < KNOTS.length; i++) { const k = KNOTS[i], a = x - k[0], b = y - k[1], c = z - k[2]; if (sqrt(a * a + b * b + c * c) - k[3] < 0.45 + KNOT + r) burr[knots++] = i; } hollow = min(H1(x, y, z), H2(x, y, z)) < 0.52 + r; const d = limbs(x, y, z, false); return (d > 0.25 + r && !knots) || (d < -0.42 - r && !hollow) ? 9 : wood(x, y, z); };
const bark = new THREE.Color('#7f7466'), grey = new THREE.Color('#958d80'), silver = new THREE.Color('#aea597'), old = new THREE.Color('#8d8272'), mossy = new THREE.Color('#5d6b36'), soot = new THREE.Color('#231d18'), _c = new THREE.Color();
/** the sculpted mesh cut into living bark and dead wood, the grain of each running along its limb. It is written straight into the builder k: first the bark, then the wood. In pieces, see works.js */
function* skinning(k, g, cell) {
  const P = g.attributes.position.array, N = g.attributes.normal.array, I = g.index.array, n = P.length / 3, S = new Float32Array(n), A = new Float32Array(n), R = new Float32Array(n), J = new Uint8Array(n), D = new Uint8Array(n), C = [new Float32Array(n * 3), new Float32Array(n * 3)], out = [[], []];
  const tint = (T, o, from, to, a, b, c) => { let r = from.r, g = from.g, l = from.b; r += (to.r - r) * a; g += (to.g - g) * a; l += (to.b - l) * a; r += (mossy.r - r) * b; g += (mossy.g - g) * b; l += (mossy.b - l) * b; T[o] = r + (soot.r - r) * c; T[o + 1] = g + (soot.g - g) * c; T[o + 2] = l + (soot.b - l) * c; };
  for (let v = 0, o = 0; v < n; v++, o += 3) { if (v % 900 === 899) yield; const x = P[o], y = P[o + 1], z = P[o + 2]; limbs(x, y, z); S[v] = at.s; A[v] = at.a; R[v] = at.r; J[v] = at.i; const e = rim(at); D[v] = e < 0 ? 1 : 0;
    if (abs(e) < cell * 0.62) { const h = 0.02, f = (a, b, c) => { limbs(a, b, c); return (rim(at) - e) / h; }, a = f(x + h, y, z), b = f(x, y + h, z), c = f(x, y, z + h), l = a * a + b * b + c * c; if (l > 0.2 && l < 9) { P[o] = x - a * e / l; P[o + 1] = y - b * e / l; P[o + 2] = z - c * e / l; D[v] = 2; } } // the border between the two is a clean line
    const q = noise3(x * 1.3, y * 0.7, z * 1.3), low = y < 2.8 ? clamp((1.8 - y) * 0.5 + q * 0.7 - 0.2) * 0.8 : 0, s = step(0.16, -0.16, HOLLOW(x, y, z)) * 0.92, t = clamp(0.35 + q * 0.9); tint(C[0], o, bark, grey, t, low, s); tint(C[1], o, silver, old, t, low * 0.25, s); }
  yield; for (let i = 0; i < I.length; i += 3) { let a = 0, b = 0; for (let j = 0; j < 3; j++) { const t = D[I[i + j]]; if (t === 1) a++; else if (t === 0) b++; } out[a > b ? 1 : 0].push(i); }
  for (let w = 0; w < 2; w++) { const T = out[w], B = k.blank(T.length * 3, w ? 'wood' : 'bark'), { p, q, c, U } = B, K = C[w], along = w ? 0 : 1; let u = B.o * 4, o = B.o * 3; for (let m = 0; m < T.length; m++) { if (m % 2500 === 2499) yield; const i = T[m], f = I[i], me = J[f], a0 = A[f], turn = TURN[me] ?? 0;
    for (let j = 0; j < 3; j++, o += 3, u += 4) { const v = I[i + j], e = v * 3; let s = S[v], a = A[v], r = R[v]; if (J[v] !== me) { near(me, P[e], P[e + 1], P[e + 2]); place(at, me, SEG[_w], _t, P[e], P[e + 1], P[e + 2]); s = at.s; a = at.a; r = at.r; } if (a - a0 > Math.PI) a -= TAU; else if (a0 - a > Math.PI) a += TAU;
      p[o] = P[e]; p[o + 1] = P[e + 1]; p[o + 2] = P[e + 2]; q[o] = N[e]; q[o + 1] = N[e + 1]; q[o + 2] = N[e + 2]; c[o] = K[e]; c[o + 1] = K[e + 1]; c[o + 2] = K[e + 2]; U[u + along] = s * (w ? 0.7 : 0.72); U[u + 1 - along] = (a + s * turn) * max(r, 0.16) * 0.9 + me * 0.7; U[u + 2] = U[u + 3] = 1000; } } }
}
/** a branch that forks again and again; put receives its pieces, its ends are kept in tips */
function branch(R, put, tips, p, v, len, w, depth, { up = 0.25, wild = 0.42 } = {}) {
  const P = [p.clone()], q = p.clone(), d = v.clone().normalize(), n = 4; for (let i = 0; i < n; i++) { d.x += (R() - 0.5) * wild; d.z += (R() - 0.5) * wild; d.y += (R() - 0.5) * wild * 0.7 + up / n; d.normalize(); q.addScaledVector(d, len / n); P.push(q.clone()); }
  const c = new Line(P); put(sweep(c, t => w * (1 - 0.68 * t) * (1 + 0.45 * Math.exp(-t * 9)), { sides: w > 0.11 ? 8 : w > 0.045 ? 5 : 3, steps: w > 0.045 ? 7 : 4, caps: w > 0.1 })); if (!depth) { tips.push([q.x, q.y, q.z, len]); return; }
  const k = depth > 1 ? 4 : 3; for (let i = 0; i < k; i++) { const t = 0.42 + 0.58 * (i + 0.6 * R()) / k, a = (i % 2 ? 1 : -1) * (0.5 + R() * 0.7), e = c.getTangentAt(Math.min(1, t)), g = new THREE.Vector3(e.x * Math.cos(a) - e.z * Math.sin(a), e.y * 0.7 + (R() - 0.25) * 0.5, e.x * Math.sin(a) + e.z * Math.cos(a)); branch(R, put, tips, c.getPointAt(Math.min(1, t)), g, len * (0.66 - 0.16 * t) * (0.8 + R() * 0.4), w * (1 - 0.68 * t) * 0.68, depth - 1, { up, wild }); }
  tips.push([q.x, q.y, q.z, len * 0.6]);
}
/** a ship's lantern of black iron around a lamp of radius r, whose heart is the origin; it hangs from a hook at the height top */
function cage(b, r, m, top) {
  const at = q => m.clone().multiply(q), lathe = p => new THREE.LatheGeometry(p.map(([x, y]) => new THREE.Vector2(x * r, y * r)), 20); b.add(lathe([[0, -1.42], [0.55, -1.42], [0.98, -1.34], [1.10, -1.20], [1.08, -1.02], [0.7, -0.98]]), PAL.iron, m, 'iron').add(lathe([[0.7, 1.0], [1.26, 0.96], [1.30, 1.06], [0.98, 1.32], [0.46, 1.60], [0.40, 1.84], [0.52, 1.90], [0.30, 2.06], [0, 2.10]]), PAL.iron, m, 'iron');
  for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; b.add(new THREE.CylinderGeometry(0.045 * r, 0.045 * r, 2.1 * r, 6), PAL.iron, at(xf(Math.cos(a) * 1.08 * r, 0, Math.sin(a) * 1.08 * r)), 'iron'); } b.add(new THREE.TorusGeometry(1.09 * r, 0.04 * r, 6, 28).rotateX(Math.PI / 2), PAL.iron, m, 'iron');
  const h = top - 2.1 * r, n = Math.max(1, Math.round(h / 0.16)); for (let i = 0; i < n; i++) b.add(new THREE.TorusGeometry(h / n * 0.44, 0.022, 6, 12).scale(0.7, 1.3, 1), PAL.iron, at(xf(0, 2.1 * r + (i + 0.5) * h / n, 0, 0, i % 2 ? Math.PI / 2 : 0)), 'iron');
}
/** a work in pieces, see works.js: it says yield between two parts */
export function* landmark() {
  const q = current(), rich = q.veg >= 1 ? 2 : q.veg >= 0.5 ? 1 : 0, g = new THREE.Group(), b = new Builder(), k = new Builder(3), fork = new THREE.Group(), lamps = [], R = rng(41), v3 = (...p) => new THREE.Vector3(...p); arch.plaza(b, 14.6, 0.02, PAL.stoneL, 'slabs', ['#838246', '#69743a']); yield; g.add(yield* b.building()); yield;
  const cell = [0.25, 0.175, 0.132][rich]; yield* skinning(k, yield* sculpting(wood, { min: [-4.2, -0.2, -3.4], max: [4.3, 16, 3.4], cell, loose: 1.2, lies: LIES }), cell); yield;
  // the rock it was born on, split by its roots
  { const E = [[0.9, -0.1, 1.2, 1.6, 0.50, 1.1], [-1.2, -0.1, 0.9, 1.5, 0.42, 1.3], [-0.6, -0.1, -1.3, 1.9, 0.62, 1.2], [1.5, -0.12, -0.6, 1.3, 0.55, 1.4], [0.1, -0.15, 2.0, 1.2, 0.34, 0.9], [2.3, -0.15, 0.8, 0.8, 0.36, 0.7], [-2.3, -0.15, -0.3, 0.8, 0.34, 1.0]].map(e => V.egg(...e)), rock = V.skin(V.both(0.06, V.melt(0.10, ...E), V.half(0.10, 0.99, 0.06, 0.44)), (x, y, z) => 0.10 * noise3(x * 1.5, y * 3.2, z * 1.5) + 0.05 * noise3(x * 4, y * 6, z * 4)); const net = yield* sculpting(rock, { min: [-3.4, -0.08, -2.9], max: [3.4, 0.9, 3.2], cell: cell * 1.25, loose: 1.7 }); yield; k.add(net, still((x, y, z) => { const n = noise3(x * 1.1, 3, z * 1.1); return pure(_c.set('#a0988a').lerp(mossy, clamp(n * 1.6 + 0.15) * 0.75)); }), null, 'stone'); yield; }
  // branches: airy and high on the left, broad and full on the right; bare ones where the wood is dead
  const live = pure('#7a6c5b'), dry = pure('#aaa192'), twig = t => k.add(t, live, null, 'bark'), bare = t => k.add(t, dry, null, 'wood'), tl = [], tr = [], none = [], on = (P, i, t) => v3(...P[i]).lerp(v3(...P[i + 1]), t);
  for (const [i, t, x, y, z, l, w] of [[3, 0.4, -1, 0.30, 0.35, 3.0, 0.21], [4, 0.1, 0.55, 0.45, -0.8, 2.5, 0.17], [4, 0.7, -0.8, 0.40, -0.7, 2.7, 0.16], [5, 0.0, 0.9, 0.45, 0.35, 2.5, 0.15], [5, 0.6, -0.9, 0.45, 0.4, 2.3, 0.12], [6, 0.1, 0.6, 0.5, -0.8, 1.9, 0.10], [6, 0.7, -0.7, 0.7, -0.2, 1.7, 0.08]]) { branch(R, twig, tl, on(LEFT, i, t), v3(x, y, z), l, w, rich ? 2 : 1); yield; }
  for (const [i, t, x, y, z, l, w] of [[2, 0.9, 1, 0.34, 0.12, 3.4, 0.30], [3, 0.5, 0.35, 0.40, -1, 3.2, 0.28], [4, 0.0, -0.55, 0.45, 0.75, 2.6, 0.21], [4, 0.4, 1, 0.35, -0.35, 3.8, 0.27], [4, 0.9, 0.8, 0.55, 0.45, 2.7, 0.22], [5, 0.3, -0.8, 0.5, -0.6, 2.7, 0.19], [5, 0.9, 1, 0.5, 0.35, 2.9, 0.18], [6, 0.5, 0.2, 0.7, -0.9, 2.4, 0.14], [7, 0.2, 0.9, 0.6, 0.0, 2.1, 0.11]]) { branch(R, twig, tr, on(RIGHT, i, t), v3(x, y, z), l, w, rich ? 2 : 1); yield; }
  for (const [P, i, t, x, y, z, l, w] of [[LEFT, 1, 0.7, 0.75, 1.1, 0.3, 2.3, 0.21], [LEFT, 2, 0.5, -1, 0.35, 0.5, 1.7, 0.15], [RIGHT, 1, 0.8, 0.9, -0.05, 0.9, 1.3, 0.16]]) branch(R, bare, none, on(P, i, t), v3(x, y, z), l, w, 1, { up: 0.1, wild: 0.75 }); yield;
  // the light of each end, in a lantern
  for (const [p, r, top] of [[[-3.05, 16.16, 0], 0.3, 0.80], [[2.8, 13.46, 0], 0.6, 1.40]]) { const L = new Lamp({ r: r * 0.55, halo: 18 }); L.position.set(...p); fork.add(L); lamps.push(L.set(0.2)); yield; cage(k, r, xf(...p), top); yield; }
  // the leaves: small, narrow, silver underneath
  const F = new Foliage(9), much = [0.42, 0.62, 1][rich], wide = [1.5, 1.22, 1][rich], leaf = t => t > 0.62 ? '#87936c' : t > 0.3 ? '#6b7a52' : '#535f42', free = (p, l, r) => Math.hypot(p[0] - l[0], p[1] - l[1]) < r && p[2] > -0.6;
  for (const [T, C, n, s] of [[tl, [-3.2, 13, 0, 3.9], 13, 0.92], [tr, [3.3, 11.6, 0, 4.6], 17, 1.12]]) { let i = 0; for (const p of T) { if (free(p, [-3.05, 16.1], 1.0) || free(p, [2.8, 13.4], 1.5)) continue; if (++i % 12 === 0) yield; F.cloud('olive', [p[0], p[1] + 0.12, p[2]], [s, s * 0.60, s], Math.round(n * much), 0.66 * wide, { color: leaf, hollow: 0.35, rise: 0.3, about: C }); } }
  yield;
  if (rich) for (let i = 0; i < (rich > 1 ? 46 : 24); i++) { const a = R() * TAU, d = 1.7 + R() * 1.9, x = Math.cos(a) * d, z = Math.sin(a) * d; F.tuft(i % 9 === 4 ? 'bloom' : i % 5 === 2 ? 'fern' : 'grass', x, 0.02 + Math.max(0, 0.36 - (d - 1.5) * 0.28), z, 0.24 + R() * 0.24, { color: R() < 0.3 ? '#9a9450' : '#667a38', two: '#e6e0d0', cards: 2 }); }
  yield; fork.add(yield* k.building()); yield; fork.add(F.mesh()); fork.position.set(FORK.x, 0, FORK.z); fork.rotation.y = FORK.ry; g.add(fork); let lit = 0; const now = [0.2, 0.2], goal = [null, null];
  return { group: g, fork, lamps, setLit(v) { lit = v; }, reset() { goal[0] = goal[1] = null; },
    /** the light of one arm: 0 left, 1 right */
    light(i, v) { goal[i] = v; }, update(dt) { for (let i = 0; i < 2; i++) { const w = goal[i] ?? (i ? 0.25 + lit * 0.75 : 0.25); now[i] += (w - now[i]) * Math.min(1, dt * 3); lamps[i].set(now[i]); } } };
}
export function crew(ctx, { bear = [-6.2, 0, -1.4, 0.75] } = {}) { const B = villager('#3f7a5c', { hat: 'hood', scale: 1.4 }); B.position.set(bear[0], bear[1], bear[2]); B.rotation.y = bear[3]; ctx.add(B); return { bear: B, all: [B] }; }
