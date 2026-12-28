// Heads, hair, hands and boots of the inhabitants. A head is sculpted from a dozen soft volumes whose sizes make the person; lids, eyes and lips are separate pieces, as on the puppets of the cinema: that is what lets them live.
// Inside this file a head is told in its own measures (chin at -0.105, crown at 0.118, looking to +z); HM brings it on the shoulders.
import * as THREE from 'three';
import { V, sculpt, sculpting, finish } from './sculpt.js';
import { noise3, rng } from './noise.js';
import { col, mix, dim, sat, step, lerp, bell, shell, strand, path, curve } from './people_form.js';

const { abs, max, min, sqrt, sin, cos, atan2, exp, PI, round } = Math, TAU = PI * 2, X4 = THREE.Matrix4;
export const HS = 1.24, HC = 1.433, HZ = 0.004, HM = new X4().makeScale(HS, HS, HS).setPosition(0, HC, HZ);
/** from the measures of a head to the world */
export const H = (x, y, z) => [x * HS, HC + y * HS, HZ + z * HS];
export const EYE = { x: 0.0318, y: 0.0085, z: 0.0600, r: 0.0192 };
export const EYE_Y = HC + EYE.y * HS, EYE_Z = HZ + EYE.z * HS, MOUTH_Y = -0.0545;

const len = (x, y, z) => sqrt(x * x + y * y + z * z);
const smin = (a, b, k) => { const h = max(k - abs(a - b), 0) / k; return min(a, b) - h * h * k * 0.25; }, smax = (a, b, k) => -smin(-a, -b, k);
const egg = (x, y, z, rx, ry, rz) => { x /= rx; y /= ry; z /= rz; const a = sqrt(x * x + y * y + z * z); x /= rx; y /= ry; z /= rz; const b = sqrt(x * x + y * y + z * z); return b > 1e-9 ? a * (a - 1) / b : -min(rx, ry, rz); };
const seg = (x, y, z, ax, ay, az, ra, bx, by, bz, rb) => { const ux = bx - ax, uy = by - ay, uz = bz - az, px = x - ax, py = y - ay, pz = z - az, t = sat((px * ux + py * uy + pz * uz) / (ux * ux + uy * uy + uz * uz)); return len(px - ux * t, py - uy * t, pz - uz * t) - ra - (rb - ra) * t; };

/**
 * The form of a head. sk: skull, jw: jaw, ch: chin, ck: cheekbones, br: brow, fat: round cheeks, nl: length of the nose, nw: its width, nb: a bump on it, nu: a tip that looks up, age: 0..1 furrows and hollows, nk: neck
 */
export function headForm({ sk = 1, jw = 1, ch = 1, ck = 1, br = 1, fat = 0, nl = 1, nw = 1, nb = 0, nu = 0, age = 0, nk = 1 } = {}) {
  const E = EYE, tz = 0.0995 + 0.004 * nl, ty = -0.020 - 0.006 * nl + nu * 0.005;
  return (px, y, z) => {
    const x = abs(px), far = len(x, y + 0.03, z) - 0.17; if (far > 0.06) return far;
    let d = egg(x, y - 0.027, z + 0.012, 0.0745 * sk, 0.091, 0.092); d = smin(d, egg(x, y + 0.034, z - 0.020, 0.0555 * (jw * 0.5 + 0.5), 0.070, 0.0585), 0.034);
    d = smin(d, seg(x, y, z, 0.0475 * jw, -0.043, 0.002, 0.0175, 0.018 * ch, -0.086, 0.050, 0.0165), 0.030); d = smin(d, egg(x, y + 0.0885, z - 0.056, 0.0185 * ch, 0.0150, 0.0165), 0.018);
    d = smin(d, len(x - 0.0425 * ck, y + 0.012, z - 0.0485) - 0.0225, 0.028); d = smin(d, len(x - 0.0455 * sk, y - 0.0265, z - 0.0300) - 0.0215, 0.032); if (fat) d = smin(d, len(x - 0.040, y + 0.036, z - 0.050) - 0.0205 * fat, 0.024);
    d = smin(d, seg(x, y, z, 0, -0.050, -0.024, 0.0425 * nk, 0, -0.17, -0.030, 0.0465 * nk), 0.024);
    if (z > 0.012) {
      if (br > 0) d = smin(d, min(seg(x, y, z, 0.008, 0.0300, 0.0800, 0.0062 * br, 0.034, 0.0360, 0.0745, 0.0078 * br), seg(x, y, z, 0.034, 0.0360, 0.0745, 0.0078 * br, 0.057, 0.0255, 0.0520, 0.0075 * br)), 0.018);
      d = smax(d, -egg(x - E.x, y - 0.0085, z - 0.0915, 0.0235, 0.0165, 0.0185 + age * 0.002), 0.016);
      { const m = len(x - E.x, y - E.y, z - E.z) - E.r * 0.99; d = smin(d, m, 0.010); d = smax(d, -egg(x - E.x, y - E.y - 0.0008, z - E.z - E.r * 1.05, E.r * 1.02, E.r * 0.62, E.r * 0.75), 0.003); }
      d = smin(d, egg(x, y + 0.054, z - 0.0660, 0.0275, 0.0200, 0.0180), 0.016);
      let n = seg(x, y, z, 0, 0.0240, 0.0795, 0.0066, 0, ty + 0.006, tz - 0.007, 0.0082 * nw); n = smin(n, len(x, y - ty, z - tz + 0.0075) - 0.0112 * nw, 0.008); if (nb) n = smin(n, len(x, y - 0.006, z - 0.0865) - 0.0076 * nb, 0.012);
      n = smin(n, egg(x - 0.0108 * nw, y - ty + 0.0030, z - 0.0880, 0.0082 * nw, 0.0072, 0.0100), 0.006); d = smin(d, n, 0.013); d = smax(d, -(len(x - 0.0056 * nw, y - ty + 0.0112, z - 0.0935) - 0.0036), 0.004);
      const t1 = seg(x, y, z, 0.0175, -0.026, 0.084, 0, 0.0325, -0.060, 0.070, 0), t2 = seg(x, y, z, 0.016, -0.009, 0.082, 0, 0.044, -0.012, 0.070, 0); d += (0.0008 + 0.0026 * age) * exp(-((t1 / 0.0052) ** 2)) + 0.0020 * age * exp(-((t2 / 0.005) ** 2));
    }
    if (age > 0.3) d += age * 0.0006 * noise3(px * 45, y * 95, z * 45);
    return d;
  };
}
let earGeo = [];
const ear = q => earGeo[q] ||= sculpt(V.join(V.melt(0.004, V.cut(0.004, V.egg(0, 0, 0, 0.0062, 0.0305, 0.0185), V.egg(0.0085, 0.002, 0.002, 0.0078, 0.0205, 0.0115)), V.limb(Array.from({ length: 8 }, (_, i) => { const a = -0.5 + i / 7 * 4.2; return [0.0045, 0.004 + sin(a) * 0.0255, 0.0015 + cos(a) * 0.0155, 0.0030]; })), V.ball(0.002, -0.0265, 0.0055, 0.0068), V.ball(0.004, -0.003, 0.0125, 0.0042))), { min: [-0.014, -0.038, -0.025], max: [0.016, 0.038, 0.025], cell: [0.0056, 0.0043, 0.0034][q], loose: 1.8 });

/** weights of the soft part of a face: the jaw and the two corners of the mouth */
const flesh = (mw, my) => (x, y, z) => {
  const X = x / HS, Y = (y - HC) / HS, Z = (z - HZ) / HS, nk = step(-0.095, -0.150, Y) * step(0.06, 0.02, Z), ja = step(my + 0.004, my - 0.012, Y) * step(-0.01, 0.05, Z) * (1 - nk), m = exp(-(((abs(X) - mw * 1.05) / 0.019) ** 2 + ((Y - my - 0.004) / 0.020) ** 2)) * step(0.02, 0.05, Z) * 0.8;
  return ['head', (1 - ja * (1 - m)) * (1 - nk) - m + 0.0001, 'jaw', ja * (1 - m), X > 0 ? 'mouthL' : 'mouthR', m, 'chest', nk];
};
/** the whole face. F: see CAST ; hide(x, y, z): what hair and hats cover, in the measures of the world */
export const face = (o, F, hide) => finish(facing(o, F, hide));
/** the same, feature by feature: a generator that returns it */
export function* facing(o, F, hide = null) {
  const s = col(F.skin), f = headForm(F.form), A = F.form?.age || 0, my = MOUTH_Y + (F.my || 0), mw = 0.0225 * (F.mw || 1), L = (s.r + s.g + s.b) / 3, red = mix(s, '#a02a1c', 0.30 + L * 0.12), deep = dim(mix(s, '#6a2415', 0.35), 0.62), stub = F.stubble ? mix(s, F.stubble, 0.42) : null, c = new THREE.Color(), lipc = F.lip ? col(F.lip) : mix(s, '#8c2a24', 0.40);
  const tint = (x, y, z) => { const X = x / HS, Y = (y - HC) / HS, Z = (z - HZ) / HS, ax = abs(X); c.copy(s); c.lerp(red, 0.62 * exp(-(((ax - 0.043) / 0.019) ** 2 + ((Y + 0.021) / 0.017) ** 2)) * step(0.03, 0.06, Z) + 0.55 * exp(-((X / 0.013) ** 2 + ((Y + 0.026) / 0.012) ** 2)) * step(0.085, 0.098, Z) + 0.18 * exp(-((X / 0.02) ** 2 + ((Y + 0.09) / 0.016) ** 2)));
    c.lerp(deep, (0.34 + A * 0.12) * exp(-(((ax - 0.030) / 0.022) ** 2 + ((Y - 0.004) / 0.0165) ** 2)) * step(0.05, 0.07, Z)); if (stub) c.lerp(stub, step(-0.028, -0.052, Y) * step(-0.02, 0.03, Z) * (0.7 + 0.3 * noise3(X * 300, Y * 300, Z * 300)) * (1 - 0.6 * exp(-((ax / 0.022) ** 2 + ((Y - my) / 0.010) ** 2))));
    const n = noise3(X * 60, Y * 60, Z * 60) * 0.5 + noise3(X * 170, Y * 170, Z * 170) * 0.5; const k = 1 + n * (0.075 + A * 0.05); c.r *= k; c.g *= k * (1 - n * 0.02); c.b *= k; if (F.freckles && Y < 0.02 && Y > -0.045 && Z > 0.03) { const q = noise3(X * 330 + 7, Y * 330, Z * 330); if (q > 0.22) c.lerp(deep, sat((q - 0.22) * 4) * 0.55 * exp(-(((Y + 0.012) / 0.024) ** 2))); } return c; };
  const cell = o.lite ? 0.0110 : [0.0104, 0.0080, 0.0066][o.q]; const skin = yield* sculpting(f, { min: [-0.096, -0.172, -0.115], max: [0.096, 0.128, 0.122], cell, loose: 1.5, lies: 2 }); yield; o.add(skin, tint, flesh(mw, my), 'skin', { m: HM, hide: (x, y, z) => y < 1.262 || !!hide?.(x, y, z) });
  const onFace = (x, y) => { let z = 0.13; for (let i = 0; i < 14; i++) { const d = f(x, y, z); z -= d * 0.95; if (d < 0.0003) break; } return z; };
  if (!F.noEars) { const ec = (x, y, z) => c.copy(s).lerp(red, 0.38).multiplyScalar(0.80 + 0.35 * sat((abs(x) / HS - 0.070 * (F.form?.sk || 1)) / 0.014)); o.add(ear(o.q), ec, 'head', 'skin', { both: true, m: new X4().copy(HM).multiply(new X4().makeTranslation(0.0735 * (F.form?.sk || 1) + 0.0015, -0.002, -0.010)).multiply(new X4().makeRotationFromEuler(new THREE.Euler(-0.16, -0.36, -0.10))).multiply(new X4().makeScale(1, F.ears || 1, F.ears || 1)) }); }
  yield; // eyes: a real ball with its iris, that turns in its socket
  const er = EYE.r, ir = F.lit ? col(F.eyes).clone().multiplyScalar(F.lit) : col(F.eyes), white = new THREE.Color(0.82, 0.78, 0.72), R = [0, 0.20, 0.23, 0.34, 0.46, 0.53, 0.60, 0.95, 1.4, 1.9], nr = R.length - 1, irD = dim(ir, 0.30), irL = mix(ir, '#e8d8b8', 0.22).multiplyScalar(1.25), blk = new THREE.Color(0.006, 0.005, 0.007), cc = [blk, blk, irD, ir, irL, irD, white, white, dim(mix(white, '#a03020', 0.2), 0.8), dim(white, 0.5)];
  for (const [k, n] of [[1, 'irisL'], [-1, 'irisR']]) { let q = 0; const g = shell(o.k(16, 12, 8), nr, (u, v, p) => { const a = u * TAU, t = R[round(v * nr)]; p[0] = k * EYE.x + sin(t) * sin(a) * er; p[1] = EYE.y + sin(t) * cos(a) * er; p[2] = EYE.z + cos(t) * er * (t < 0.55 ? 1.012 : 1); return 1; }, { from: [k * EYE.x, EYE.y, EYE.z] }), nu = o.k(16, 12, 8) + 1; o.add(g, () => cc[min(nr, (q++ / nu) | 0)], n, 'plain', { m: HM }); }
  { const gl = new THREE.Color(1, 0.98, 0.94).multiplyScalar(F.lit ? 2.6 : 2.1), d = [-0.30, 0.36, 0.88]; for (const k of [1, -1]) { const g = new THREE.SphereGeometry(1, 7, 5); o.add(g, gl, 'head', 'plain', { m: new X4().copy(HM).multiply(new X4().makeTranslation(k * EYE.x + d[0] * er, EYE.y + d[1] * er, EYE.z + d[2] * er * 1.03)).multiply(new X4().makeScale(0.0021, 0.0025, 0.0010)) }); } }
  yield; // lids: two shells of skin that slide over the ball
  const eo = 0.50 * (F.open || 1), ed = 0.30 * (F.open || 1), W = 0.98, tilt = F.tilt || 0, lash = col(F.lash || '#1d1413'); const lid = (up, k) => { const nu = o.k(16, 12, 8), rows = up ? [0, 0.0, 0.05, 0.30, 0.62, 0.95, 1.25] : [0, 0.0, 0.06, 0.25, 0.5, 0.8], nv = rows.length - 1; let q = 0; const g = shell(nu, nv, (u, v, p) => { const az = (u * 2 - 1) * 1.42, j = round(v * nv), b = sat(1 - (az / W) ** 2) ** 0.72, e0 = (up ? eo * b - 0.02 : -ed * b + 0.0) + tilt * az * k + (up ? 0 : -0.01), el = up ? e0 + rows[j] * (1 - e0 / 1.6) : e0 - rows[j], rr = er * (j === 0 ? 0.985 : (up ? 1.085 : 1.055) + (up ? 0.03 * bell(rows[j], 0.62, 0.25) : 0.02 * bell(rows[j], 0.5, 0.2) * (1 + A))); p[0] = k * EYE.x + sin(az) * cos(el) * rr; p[1] = EYE.y + sin(el) * rr; p[2] = EYE.z + cos(az) * cos(el) * rr; return 1; }, { closed: false, from: [k * EYE.x, EYE.y, EYE.z] });
    const lc = mix(s, deep, up ? 0.22 : 0.14), rim = up ? mix(lash, s, 0.12) : mix(red, s, 0.55), N = nu + 1; o.add(g, () => { const j = (q++ / N) | 0; return up ? (j < 2 ? rim : lc) : j < 1 ? rim : lc; }, up ? 'eyes' : 'lidD', 'skin', { m: HM }); }; for (const k of [1, -1]) { lid(true, k); lid(false, k); }
  yield; // brows: hair laid on the ridge
  { const bc = col(F.browc || dim(F.hair, 0.8)), B = (F.brow || 1), P = [[0.0095, 0.0285], [0.022, 0.0345], [0.038, 0.0365], [0.053, 0.0290]].map(([x, y]) => [x, y + (F.browy || 0), 0]).map(p => { p[2] = onFace(p[0], p[1]) + 0.0012; return p; }); for (const [k, n] of [[1, 'browL'], [-1, 'browR']]) for (let i = 0; i < (o.lite ? 1 : 3); i++) { const t = i * 0.26, p = path(P); o.add(strand(v => { const q = p(min(1, t + v * (o.lite ? 1 : 0.52))); return [q[0] * k, q[1] + (i === 1 ? 0.0006 : 0), q[2]]; }, { w: v => 0.0036 * B * sin(PI * min(1, 0.22 + v * 0.8)), t: 0.0015 * B, n: 5, m: o.k(7, 5, 4), up: [k * 0.35, 0.15, 1] }), bc, n, 'hair', { m: HM }); } }
  yield; // lips, and the dark of the mouth that opens behind them
  { const zf = (x, y) => onFace(x, y), nu = o.k(16, 12, 8), th = F.lips || 1, sm = 0.0016, top = (u) => (0.0060 * th) * (1 - abs(u) ** 2.4) * (1 - 0.20 * exp(-((u / 0.16) ** 2))), low = u => 0.0078 * th * (1 - abs(u) ** 2.2), line = u => my + sm * u * u + 0.0008 * exp(-((u / 0.22) ** 2)) * -1; const Z = Array.from({ length: nu + 1 }, (_, i) => { const u = i / nu * 2 - 1; return zf(u * mw, my); });
    const lip = up => { let q = 0; const nv = 5, g = shell(nu, nv, (a, v, p) => { const u = a * 2 - 1, i = round(a * nu), h = up ? top(u) : low(u), y = up ? line(u) + h * (1 - v) : line(u) - 0.0002 - h * (1 - v), bulge = sin(PI * (0.10 + v * 0.80)) * 0.0044 * th * (1 - abs(u) ** 3) * (up ? 0.9 : 1.05); p[0] = u * mw; p[1] = y; p[2] = (v < 0.4 ? zf(u * mw, y) * (1 - v * 2.5) + Z[i] * v * 2.5 : Z[i]) + bulge - (v > 0.9 ? 0.0022 : 0) - (v < 0.05 ? 0.0010 : 0); return 1; }, { closed: false, from: [0, my, 0] }); const N = nu + 1, d1 = dim(lipc, 0.45);
      o.add(g, () => { const j = (q++ / N) | 0; return j === 0 ? mix(s, lipc, 0.45) : j === nv ? d1 : j === nv - 1 ? dim(lipc, 0.8) : lipc; }, (x, y) => { const u = x / HS / mw, k = step(0.25, 1, abs(u)); return ['head', up ? 1 - k : 0.0001, 'jaw', up ? 0 : 1 - k, u > 0 ? 'mouthL' : 'mouthR', k]; }, 'skin', { m: HM }); }; lip(true); lip(false);
    const zc = zf(0, my - 0.004), hole = shell(12, 3, (u, v, p) => { const a = u * TAU, x = sin(a) * v * mw * 0.90, y = my - 0.0010 - 0.0062 + cos(a) * v * 0.0066; p[0] = x; p[1] = y; p[2] = zc + 0.0014 - (x / mw) ** 2 * 0.004; return 1; }, { from: [0, my, -1] }); o.add(hole, (x, y) => mix('#2e0c0c', '#7a302a', sat((my - 0.008 - (y - HC) / HS) * 90)), 'open', 'plain', { m: HM });
    o.add(shell(10, 2, (u, v, p) => { const x = (u * 2 - 1) * mw * 0.56; p[0] = x; p[1] = my - 0.0022 - v * (0.0030 - (x / mw) ** 2 * 0.0035); p[2] = zc + 0.0017 - (x / mw) ** 2 * 0.007; return 1; }, { closed: false, from: [0, my, -1] }), new THREE.Color(0.58, 0.52, 0.43), 'open', 'plain', { m: HM }); }
  return { f, onFace, my, mw };
}

// ---------- hair ----------
const HL = curve([[0, 47, 0], [35, 45, 0], [58, 34, 0], [72, 14, 0], [84, -6, 0], [98, 4, 0], [118, -14, 0], [145, -34, 0], [180, -40, 0]], 72);
/** direction of a point of the skull: turn 0 in front, 180 behind, + to the left ; el: degrees above the ears */
const dir = (tu, el) => { const a = tu * PI / 180, e = el * PI / 180; return [sin(a) * cos(e), sin(e), cos(a) * cos(e)]; };
/** a point of the skull in that direction, off metres above the skin */
export const skull = (d, off = 0, sk = 1) => { const [x, y, z] = d, k = 1 / sqrt((x / (0.0745 * sk)) ** 2 + (y / 0.091) ** 2 + (z / 0.092) ** 2); return H(x * k * (1 + off / 0.09), 0.027 + y * k * (1 + off / 0.09), -0.012 + z * k * (1 + off / 0.09)); };
const slerp = (a, b, t) => { const c = max(-1, min(1, a[0] * b[0] + a[1] * b[1] + a[2] * b[2])), w = Math.acos(c); if (w < 1e-3) return a; const s = sin(w), p = sin((1 - t) * w) / s, q = sin(t * w) / s; return [a[0] * p + b[0] * q, a[1] * p + b[1] * q, a[2] * p + b[2] * q]; };
const OUT = p => [p[0], p[1] - (HC + 0.02), p[2] + 0.01];
export const LOCK = { n: [4, 5, 5], m: [4, 5, 6] };
/** one lock: root dark, tip lighter, two grooves along it */
export function lock(o, P, w, t, c, bone = 'head', { k = 1, up = OUT, tip = 0.25, m = 0, curl = 0 } = {}) {
  const F = typeof P === 'function' ? P : path(P); let q = 0; const n = o.lite ? 5 : LOCK.n[o.q], mm = m || (o.lite ? 5 : LOCK.m[o.q]), g = strand(F, { w: s => w * (0.62 + 0.38 * sin(PI * min(1, s * 1.15))) * (s > 1 - tip ? max(0.06, sqrt(sat((1 - s) / tip))) : 1), t: s => t * (0.7 + 0.3 * sin(PI * s)) * (s > 1 - tip ? max(0.1, (1 - s) / tip) : 1), n, m: mm, up, groove: o.q > 1 && !o.lite ? [4, 0.16] : o.q ? [3, 0.10] : null, wave: curl }), N = n + 1, C = [], base = col(c); for (let j = 0; j <= mm + 2; j++) C.push(dim(mix(base, '#c9a27c', 0.10 * j / mm), k * lerp(0.62, 1.12, step(0, 0.55, j / (mm + 2)))));
  o.add(g, () => C[(q++ / N) | 0], bone, 'hair', { size: 3 });
}
/**
 * A head of hair combed from the hairline to one point (a knot, a tail), or from a crown outwards. to: [turn, el] of that point ; n: locks around the head ; back: from the crown to the hairline ; el(turn): the hairline, moved ;
 * lift: volume in metres ; over: how far locks pass beyond the hairline (fringe) ; part: where the locks part
 */
export function comb(o, c, { to = [180, 40], n = 30, lift = 0.012, el = null, back = false, over = 0, sk = 1, seed = 3, w = 1, side = 0, range = [-180, 180], layers = 2, wave = 0, bone = 'head' } = {}) {
  const R = rng(seed), G = dir(...to), line = el || (t => HL(abs(t))), N = o.lite ? round(n * 0.5) : o.k(n, round(n * 0.8), round(n * 0.5)), cd = dim(c, 0.42), g = shell(o.k(28, 20, 12), o.k(9, 7, 5), (u, v, p) => { const t = lerp(range[0], range[1], u), h = dir(t, line(t) + 4), q = skull(slerp(h, G, v), (0.35 + 0.65 * sin(PI * min(1, v + 0.1))) * lift * 0.55, sk); p[0] = q[0]; p[1] = q[1]; p[2] = q[2]; return 1; }, { closed: false, from: H(0, 0.02, 0) }); o.add(g, cd, bone, 'hair', { size: 3 });
  for (let l = 0; l < (o.q ? layers : 1); l++) for (let i = 0; i < N; i++) { const t = lerp(range[0], range[1], (i + 0.5 + l * 0.5 + (R() - 0.5) * 0.5) / N), h = dir(t, line(t) - (l ? 0 : 1.5)), j = R(), wd = 0.60 / N * w * (0.85 + R() * 0.5), s0 = l ? 0.02 + R() * 0.25 : 0, s1 = 1 - (l ? 0.05 + R() * 0.2 : 0), off = lift * (0.55 + 0.35 * l + 0.35 * j), bw = (R() - 0.5) * 0.10 + side, f = s => { const e = back ? lerp(1 - s0, -over * (0.75 + 0.5 * j), s) : lerp(s0, s1, s), D = e >= 0 ? slerp(h, G, e) : (() => { const z = dir(t + side * 60 * -e, line(t) + e * 60); return z; })(), a = bw * sin(PI * sat(e)) + wave * sin(s * 7 + i), x = D[0] * cos(a) + D[2] * sin(a), z = D[2] * cos(a) - D[0] * sin(a); return skull([x, D[1], z], off * (back ? 0.45 + 0.75 * sin(PI * min(1, s * 0.8 + 0.05)) : 0.10 + 1.0 * sin(PI * min(1, 0.06 + s * 0.9))) + 0.001, sk); };
    lock(o, f, wd, wd * 0.42, c, bone, { k: 0.86 + R() * 0.32, tip: back ? 0.4 : 0.12 }); }
}
/** a knot of hair: strands that turn round a ball */
export function knot(o, c, p, r, { bone = 'hair', turns = 1.4, flat = 0.85, axis = [0, 0.6, -0.8] } = {}) {
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), new THREE.Vector3(...axis).normalize()), v = new THREE.Vector3(), N = o.k(9, 7, 5); o.add(new THREE.SphereGeometry(r * 0.86, 12, 8), dim(c, 0.4), bone, 'hair', { m: new X4().compose(new THREE.Vector3(...p), q, new THREE.Vector3(1, 1, flat)) });
  for (let i = 0; i < N; i++) { const a0 = i / N * TAU, F = s => { const a = a0 + s * turns * PI, e = lerp(1.45, -0.55, s) + 0.1 * sin(i * 3); v.set(cos(a) * cos(e) * r, sin(a) * cos(e) * r, sin(e) * r * flat).applyQuaternion(q); return [p[0] + v.x, p[1] + v.y, p[2] + v.z]; }; lock(o, F, r * 0.34, r * 0.17, c, bone, { k: 0.85 + (i * 7 % 5) * 0.07, up: P => [P[0] - p[0], P[1] - p[1], P[2] - p[2]], m: o.k(10, 7, 5), tip: 0.2 }); }
}
/** three strands woven along a path */
export function braid(o, c, P, r, { bone = 'hair', len = 5 } = {}) { const F = path(P); for (let i = 0; i < 3; i++) lock(o, s => { const p = F(s), a = s * len * PI * 1.35 + i * TAU / 3, k = 1 - 0.35 * s; return [p[0] + sin(a) * r * 0.85 * k, p[1], p[2] + sin(a * 2) * r * 0.42 * k]; }, r * 0.72, r * 0.62, c, bone, { m: o.k(26, 18, 11), tip: 0.06, up: [0.2, 0, 1], k: 0.9 + i * 0.1 }); }
/** a beard: rows of locks rooted on the jaw. len: how long, wide: how far to the ears */
export function beard(o, c, fc, { len = 0.05, wide = 92, rows = 4, n = 15, puff = 0.012, seed = 5, moustache = 1, grey = 0 } = {}) {
  const R = rng(seed), root = (t, e) => { const d = dir(t, e); let k = 0.02; const p = [0, 0, 0]; for (let i = 0; i < 16; i++) { p[0] = d[0] * k; p[1] = -0.028 + d[1] * k; p[2] = 0.006 + d[2] * k; const v = fc.f(p[0], p[1], p[2]); if (v > -0.0004) break; k -= v * 0.95; } return { p, d }; }, N = o.lite ? round(n * 0.5) : o.k(n, round(n * 0.8), round(n * 0.5)), W = (x, y) => { const k = step(HC - 0.02 * HS, HC - 0.075 * HS, y) * 0.75; return ['jaw', k + 0.001, 'head', 1 - k]; };
  o.add(sculpt(V.melt(0.03, V.twin(V.limb([[0.056, -0.030, 0.006, 0.011], [0.047, -0.066, 0.030, 0.018], [0.018, -0.094, 0.056, 0.020]])), V.egg(0, -0.098 - len * 0.35, 0.050, 0.030 + len * 0.12, 0.018 + len * 0.42, 0.022)), { min: [-0.08, -0.125 - len, -0.02], max: [0.08, -0.005, 0.10], cell: o.k(0.009, 0.011, 0.014), loose: 1.8 }), dim(c, 0.45), W, 'hair', { m: HM });
  for (let r = 0; r < rows; r++) { const v = r / max(1, rows - 1); for (let i = 0; i < N; i++) { const u = (i + 0.5 + (r % 2) * 0.5 + (R() - 0.5) * 0.4) / N * 2 - 1, t = u * wide, e = lerp(-64, -14 - 10 * (1 - abs(u)), v) + (R() - 0.5) * 5, { p, d } = root(t, e); if (abs(p[0]) < fc.mw * 1.15 && p[1] > fc.my - 0.013) continue; const q = lerp(0.35, 1, sat((1 - abs(u)) * 1.7)), l = len * q * (0.75 + R() * 0.45) * lerp(1, 0.75, v) + 0.012, pf = puff * (0.6 + R() * 0.7), x1 = p[0] * (1 - 0.10 * l / 0.05) + (R() - 0.5) * 0.008;
    const Q = [p, [p[0] * 1.02 + d[0] * pf * 0.8, p[1] - l * 0.28, p[2] + d[2] * pf * 0.8 + 0.002], [lerp(p[0], x1, 0.7) + d[0] * pf, p[1] - l * 0.68, p[2] + d[2] * pf + 0.002], [x1 * 0.94, p[1] - l, p[2] + d[2] * pf * 0.35 - 0.002]].map(a => H(...a)); lock(o, Q, 0.0098 * (0.8 + R() * 0.5) * (o.q ? 1 : 1.6), 0.0060, grey && R() < grey ? mix(c, '#a89e92', 0.34) : c, W, { k: 0.78 + R() * 0.42, tip: 0.45, up: a => [a[0], (a[1] - HC) * 0.3, a[2] + 0.02] }); } }
  if (moustache) for (const k of [1, -1]) for (let i = 0; i < 4; i++) { const b = i / 3, z = x => fc.onFace(x, -0.040) + 0.003, x1 = lerp(0.018, 0.037, b), Q = [[0.0015 + b * 0.007, -0.0365 + b * 0.0015, z(0.004) + 0.001], [0.010 + b * 0.006, -0.0395 - (1 - b) * 0.002, z(0.012) + 0.0035], [lerp(0.016, 0.027, b), -0.0455 - (1 - b) * 0.005, z(0.024) + 0.003], [x1, -0.055 - 0.012 * moustache + b * 0.004, z(min(0.034, x1)) + 0.001]].map(a => H(a[0] * k, a[1], a[2])); lock(o, Q, 0.0078, 0.0055, c, (x, y) => ['head', 0.55, k > 0 ? 'mouthL' : 'mouthR', 0.45], { k: 0.95 + i * 0.07, tip: 0.5, up: [k * 0.3, 0.2, 1] }); }
}

// ---------- hands ----------
const hands = new Map();
/** the left hand, its wrist at the origin, fingers down, the palm looks inward (to -x), the thumb forward. fist: closed round a rod that goes through GRIP along z */
export const GRIP = [-0.023, -0.088, 0.002];
export const hand = (q, fist) => finish(handing(q, fist));
/** the same, for a work: it can be left on the way */
export function* handing(q, fist) {
  const key = q + (fist ? 'f' : 'o'); let g = hands.get(key); if (g) return g; const F = [], Z = [0.0275, 0.0095, -0.0090, -0.0265], L = [0.93, 1.05, 1, 0.80];
  for (let i = 0; i < 4; i++) { const z = Z[i], l = L[i], r = 0.0098 - (i === 3 ? 0.0014 : 0); if (fist) F.push(V.limb([[-0.001, -0.074, z, r * 1.06], [-0.004, -0.110 * (0.97 + 0.03 * l), z * 0.98, r], [-0.034, -0.1175 * (0.97 + 0.03 * l), z * 0.94, r * 0.94], [-0.0475, -0.092, z * 0.92, r * 0.86]])); else { const c = 0.30 + i * 0.07; F.push(V.limb([[0, -0.074, z, r * 1.04], [-0.004, -0.074 - 0.034 * l, z * 1.10, r * 0.98], [-0.004 - 0.028 * l * sin(c * 1.2), -0.074 - (0.034 + 0.027 * cos(c)) * l, z * 1.13, r * 0.90], [-0.004 - 0.050 * l * sin(c * 1.5), -0.074 - (0.034 + 0.046 * cos(c)) * l, z * 1.10, r * 0.78]])); } }
  const palm = V.melt(0.016, V.limb([[0, 0.028, -0.002, 0.0265], [0, 0.0, -0.001, 0.0235]]), V.at(new X4().makeTranslation(0.0005, -0.046, 0), V.box(0, 0, 0, 0.030, 0.076, 0.074, 0.0145))), thumb = V.limb(fist ? [[-0.006, -0.022, 0.027, 0.0135], [-0.022, -0.054, 0.043, 0.0118], [-0.044, -0.075, 0.036, 0.0104], [-0.055, -0.092, 0.020, 0.0088]] : [[-0.006, -0.018, 0.024, 0.0135], [-0.012, -0.048, 0.045, 0.0118], [-0.016, -0.074, 0.055, 0.0102], [-0.019, -0.095, 0.057, 0.0085]]);
  const f = V.melt(0.007, V.melt(0.013, palm, thumb), V.join(...F)); g = yield* sculpting(f, { min: [-0.075, -0.170, -0.052], max: [0.032, 0.05, 0.078], cell: [0.0125, 0.0094, 0.0073][q] }); hands.set(key, g); yield; return g;
}
// ---------- boots: the left one, standing on y = 0 ----------
const boots = new Map();
export const boot = (o, c, p) => finish(booting(o, c, p));
export function* booting(o, c, { top = 0.27, sole = '#2a211c', both = true, cuff = null } = {}) {
  const key = o.q + '|' + top; let g = boots.get(key); if (!g) { const f = V.skin(V.cut(0.006, V.melt(0.035, V.limb([[0, top - 0.004, -0.008, 0.062], [0, 0.17, -0.012, 0.054], [0, 0.085, -0.016, 0.046]]), V.at(new X4().makeScale(1, 1, 1), V.egg(0, 0.050, -0.022, 0.041, 0.042, 0.046)), V.egg(0.003, 0.046, 0.060, 0.0395, 0.034, 0.064), V.egg(0.001, 0.040, 0.100, 0.0355, 0.0275, 0.042)), V.half(0, 1, 0, 0.016), V.half(0, -1, 0, -top)), (x, y, z) => 0.0042 * sin(y * 95 + 2.4 * sin(atan2(x, z) * 1.5 + 1)) * bell(y, 0.135, 0.05) + 0.003 * noise3(x * 26, y * 26, z * 26)); g = yield* sculpting(f, { min: [-0.075, 0.004, -0.085], max: [0.075, top + 0.01, 0.16], cell: [0.0230, 0.0185, 0.0155][o.q], loose: 1.5 }); boots.set(key, g); yield; }
  const W = (x, y) => { const k = step(0.065, 0.13, y); return ['shinL', k, 'footL', 1 - k]; }, at = new X4().makeTranslation(0.095, 0, 0), cc = col(c), dk = dim(cc, 0.45), w = cc.clone(); o.add(g, (x, y, z) => { const n = noise3(x * 30, y * 30, z * 30); w.copy(cc).lerp(dk, sat(0.5 - y * 7 + n * 0.5) * 0.7).lerp(cc, 0.0); const toe = bell(z, 0.135, 0.03) * step(0.03, 0.06, y); w.multiplyScalar(1 + toe * 0.35 + n * 0.22); return w; }, W, 'leather', { m: at, both, size: 1.6 });
  const out = (u, v, p) => { const a = u * TAU, s = sin(a), z = cos(a), rx = lerp(0.037, 0.0435, step(-0.6, 0.5, z)) - (z > 0.7 ? (z - 0.7) * 0.012 : 0), L = [[0, 0], [1.0, 0], [1.03, 0.004], [1.03, 0.017], [0.97, 0.022], [0.8, 0.022]][round(v * 5)]; p[0] = 0.002 + s * abs(s) ** -0.12 * rx * L[0]; p[1] = L[1] + (L[1] < 0.003 && z > 0.6 ? (z - 0.6) * 0.012 : 0); p[2] = 0.038 + z * 0.107 * L[0]; return 1; }; if (o.q || !o.lite) o.add(shell(o.k(22, 16, 10), 5, (u, v, p) => { const k = out(u + 1e-5, v, p); return k; }), sole, 'footL', 'leather', { m: at, both });
  if (cuff) o.add(shell(o.k(18, 14, 9), 4, (u, v, p) => { const a = u * TAU, [r, y] = [[0.060, top - 0.055], [0.0705, top - 0.050], [0.0715, top - 0.02], [0.069, top + 0.008], [0.060, top + 0.004]][round(v * 4)]; p[0] = sin(a) * r; p[1] = y + 0.003 * sin(a * 3); p[2] = -0.008 + cos(a) * r; return v === 1 ? 0.4 : 1; }), cuff, 'shinL', 'leather', { m: at, both });
}
