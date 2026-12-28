// Sculpting. A form is told as a distance: how far a point is from its skin, negative inside. Simple volumes melt into each other like clay, are cut, bent and wrinkled, and come out as one smooth mesh.
// This is what heads, hands, cloth, trunks, roots, anchors and worn stones are made of: things that no box, ball or lathe can give without looking like a toy.
//   const f = V.melt(0.05, V.ball(0, 1.6, 0, 0.11), V.bone(0, 1.4, 0, 0.05, 0, 1.55, 0, 0.045));          // a head on a neck
//   builder.add(sculpt(f, { min: [-0.2, 1.3, -0.2], max: [0.2, 1.8, 0.2], cell: 0.01 }), '#c98f6c', null, 'plain');
//   sweep([[0,0,0],[0,2,0.3],[0.5,4,0]], [0.4, 0.3, 0.1])                                                       // a branch: a tube that bends and grows thinner, its matter runs along it
// A volume must not lie by much: moving one metre may change the answer by about one metre at most (see `loose` when it changes faster).
import * as THREE from 'three';

const { abs, max, min, sqrt, floor, ceil } = Math, clamp = (v, a, b) => v < a ? a : v > b ? b : v, AWAY = 1e9;
/** where a volume is looked at from. A part that is further than the nearest one by more than their blend adds exactly nothing, so f.focus(x, y, z, r) keeps the parts that count within r metres of a point (and answers for that point), f.focus() keeps them all again */
const look = (f, x, y, z, r) => f.focus ? f.focus(x, y, z, r) : r === undefined ? 0 : f(x, y, z), wise = (f, focus) => { f.focus = focus; return f; };
/** keeps in A the parts of f that count, given what each of them answered (v); k: the width of the blend. Gives how many they are */
const near = (f, A, v, k, r) => { let m = AWAY, n = 0; for (let i = 0; i < v.length; i++) if (v[i] < m) m = v[i]; m += 2 * k + 2 * r; for (let i = 0; i < v.length; i++) if (v[i] <= m) A[n++] = f[i]; return n; }, every = (f, A) => { for (let i = 0; i < f.length; i++) { A[i] = f[i]; f[i].focus?.(); } return f.length; };
/** volumes: each one is a function (x, y, z) => metres to the skin */
export const V = {
  ball: (cx, cy, cz, r) => (x, y, z) => { x -= cx; y -= cy; z -= cz; return sqrt(x * x + y * y + z * z) - r; },
  egg: (cx, cy, cz, rx, ry, rz) => (x, y, z) => { x = (x - cx) / rx; y = (y - cy) / ry; z = (z - cz) / rz; const a = sqrt(x * x + y * y + z * z); x /= rx; y /= ry; z /= rz; const b = sqrt(x * x + y * y + z * z); return b > 1e-9 ? a * (a - 1) / b : -min(rx, ry, rz); },
  /** a limb: from one point to another, with a radius at each end */
  bone(ax, ay, az, ra, bx, by, bz, rb = ra) {
    const ux = bx - ax, uy = by - ay, uz = bz - az, l2 = ux * ux + uy * uy + uz * uz, rr = ra - rb, a2 = l2 - rr * rr, il = 1 / max(l2, 1e-12);
    return (x, y, z) => { const px = x - ax, py = y - ay, pz = z - az, yy = px * ux + py * uy + pz * uz, zz = yy - l2, cx = px * l2 - ux * yy, cy = py * l2 - uy * yy, cz = pz * l2 - uz * yy, x2 = cx * cx + cy * cy + cz * cz, y2 = yy * yy * l2, z2 = zz * zz * l2, k = Math.sign(rr) * rr * rr * x2;
      if (Math.sign(zz) * a2 * z2 > k) return sqrt(x2 + z2) * il - rb; if (Math.sign(yy) * a2 * y2 < k) return sqrt(x2 + y2) * il - ra; return (sqrt(x2 * a2 * il) + yy * rr) * il - ra; };
  },
  /** a limb through many points: [[x, y, z, r], ...] */
  limb(pts, k = 0) {
    const N = pts.length - 1; if (k) return V.melt(k, ...Array.from({ length: N }, (_, i) => V.bone(...pts[i], ...pts[i + 1]))); const F = new Float64Array(N * 13), on = new Uint8Array(N), w = new Float64Array(N); let n = N;
    for (let i = 0; i < N; i++) { const [ax, ay, az, ra] = pts[i], [bx, by, bz, rb = ra] = pts[i + 1], ux = bx - ax, uy = by - ay, uz = bz - az, l2 = ux * ux + uy * uy + uz * uz, rr = ra - rb; F.set([ax, ay, az, ux, uy, uz, l2, l2 - rr * rr, 1 / max(l2, 1e-12), rr, ra, rb, Math.sign(rr) * rr * rr], i * 13); on[i] = i; }
    /** the bones that count, one after the other: the same sum as V.bone */
    const run = (x, y, z, m, keep) => { let d = AWAY; for (let q = 0; q < m; q++) { const o = keep ? q * 13 : on[q] * 13, ux = F[o + 3], uy = F[o + 4], uz = F[o + 5], l2 = F[o + 6], a2 = F[o + 7], il = F[o + 8], rr = F[o + 9], px = x - F[o], py = y - F[o + 1], pz = z - F[o + 2], yy = px * ux + py * uy + pz * uz, zz = yy - l2, cx = px * l2 - ux * yy, cy = py * l2 - uy * yy, cz = pz * l2 - uz * yy, x2 = cx * cx + cy * cy + cz * cz, y2 = yy * yy * l2, z2 = zz * zz * l2, h = F[o + 12] * x2;
      const v = (zz > 0 ? a2 * z2 : zz < 0 ? -a2 * z2 : 0) > h ? sqrt(x2 + z2) * il - F[o + 11] : (yy > 0 ? a2 * y2 : yy < 0 ? -a2 * y2 : 0) < h ? sqrt(x2 + y2) * il - F[o + 10] : (sqrt(x2 * a2 * il) + yy * rr) * il - F[o + 10]; if (keep) w[q] = v; if (v < d) d = v; } return d; };
    return wise((x, y, z) => run(x, y, z, n, false), (x, y, z, r) => { if (r === undefined) { n = N; for (let i = 0; i < N; i++) on[i] = i; return 0; } const d = run(x, y, z, N, true), m = d + 2 * r; n = 0; for (let i = 0; i < N; i++) if (w[i] <= m) on[n++] = i; return d; });
  },
  box: (cx, cy, cz, w, h, d, r = 0) => { const a = w / 2 - r, b = h / 2 - r, c = d / 2 - r; return (x, y, z) => { const p = abs(x - cx) - a, q = abs(y - cy) - b, s = abs(z - cz) - c, u = max(p, 0), v = max(q, 0), w = max(s, 0); return sqrt(u * u + v * v + w * w) + min(max(p, q, s), 0) - r; }; },
  /** a ring lying flat, R: its size, r: how thick */
  ring: (cx, cy, cz, R, r) => (x, y, z) => { x -= cx; y -= cy; z -= cz; const a = sqrt(x * x + z * z) - R; return sqrt(a * a + y * y) - r; },
  /** a post from y0 to y1, its foot r0 and its top r1 wide */
  post: (cx, cz, y0, y1, r0, r1 = r0, round = 0) => (x, y, z) => { x -= cx; z -= cz; const t = clamp((y - y0) / (y1 - y0), 0, 1), d = (sqrt(x * x + z * z) - (r0 + (r1 - r0) * t) + round) * 0.97, v = max(y0 - y, y - y1) + round, a = max(d, 0), b = max(v, 0); return sqrt(a * a + b * b) + min(max(d, v), 0) - round; },
  /** everything on one side of a plane: nx, ny, nz point out of the matter */
  half: (nx, ny, nz, d) => (x, y, z) => x * nx + y * ny + z * nz - d,
  join: (...f) => { const A = f.slice(), w = new Float64Array(f.length); let n = f.length;
    return wise((x, y, z) => { let d = AWAY; for (let i = 0; i < n; i++) { const v = A[i](x, y, z); if (v < d) d = v; } return d; }, (x, y, z, r) => { if (r === undefined) { n = every(f, A); return 0; } let d = AWAY; for (let i = 0; i < f.length; i++) { const v = w[i] = look(f[i], x, y, z, r); if (v < d) d = v; } n = near(f, A, w, 0, r); return d; }); },
  /** volumes that run into each other like clay, over k metres */
  melt: (k, ...f) => { const A = f.slice(), w = new Float64Array(f.length); let n = f.length;
    return wise((x, y, z) => { let d = A[0](x, y, z); for (let i = 1; i < n; i++) { const v = A[i](x, y, z), h = max(k - abs(d - v), 0) / k; d = min(d, v) - h * h * k * 0.25; } return d; }, (x, y, z, r) => { if (r === undefined) { n = every(f, A); return 0; } let d = w[0] = look(f[0], x, y, z, r); for (let i = 1; i < f.length; i++) { const v = w[i] = look(f[i], x, y, z, r), h = max(k - abs(d - v), 0) / k; d = min(d, v) - h * h * k * 0.25; } n = near(f, A, w, k, r); return d; }); },
  /** takes g out of f; the edge is rounded over k */
  cut: (k, f, ...g) => { const A = g.slice(); let n = g.length;
    return wise((x, y, z) => { let d = f(x, y, z); for (let i = 0; i < n; i++) { const v = -A[i](x, y, z), h = k ? max(k - abs(d - v), 0) / k : 0; d = max(d, v) + h * h * k * 0.25; } return d; }, (x, y, z, r) => { if (r === undefined) { f.focus?.(); n = every(g, A); return 0; } let d = look(f, x, y, z, r); const least = d - k - 2 * r; n = 0; for (let i = 0; i < g.length; i++) { const v = -look(g[i], x, y, z, r), h = k ? max(k - abs(d - v), 0) / k : 0; d = max(d, v) + h * h * k * 0.25; if (v >= least) A[n++] = g[i]; } return d; }); },
  both: (k, f, g) => { let on = 3;
    return wise((x, y, z) => { if (on === 1) return f(x, y, z); if (on === 2) return g(x, y, z); const d = f(x, y, z), v = g(x, y, z), h = k ? max(k - abs(d - v), 0) / k : 0; return max(d, v) + h * h * k * 0.25; }, (x, y, z, r) => { const d = look(f, x, y, z, r), v = look(g, x, y, z, r), h = k ? max(k - abs(d - v), 0) / k : 0; on = r === undefined || abs(d - v) <= k + 2 * r ? 3 : d > v ? 1 : 2; return max(d, v) + h * h * k * 0.25; }); },
  /** the same on both sides of x = 0 */
  twin: f => wise((x, y, z) => f(abs(x), y, z), (x, y, z, r) => look(f, abs(x), y, z, r)),
  /** moved, turned, scaled by a matrix (scale: the same on the three axes) */
  at: (m, f) => { const i = m.clone().invert().elements, l = sqrt(i[0] * i[0] + i[1] * i[1] + i[2] * i[2]), s = 1 / l, g = (h, x, y, z, r) => h(i[0] * x + i[4] * y + i[8] * z + i[12], i[1] * x + i[5] * y + i[9] * z + i[13], i[2] * x + i[6] * y + i[10] * z + i[14], r) * s; return wise((x, y, z) => f(i[0] * x + i[4] * y + i[8] * z + i[12], i[1] * x + i[5] * y + i[9] * z + i[13], i[2] * x + i[6] * y + i[10] * z + i[14]) * s, (x, y, z, r) => r === undefined ? look(f) : g(f.focus || f, x, y, z, r * l)); },
  /** the skin itself is moved: h(x, y, z) in metres, positive swells. Wrinkles, folds, bark, blows of a chisel */
  skin: (f, h) => wise((x, y, z) => { const d = f(x, y, z); return abs(d) > 0.25 ? d : d - h(x, y, z); }, (x, y, z, r) => { const d = look(f, x, y, z, r); return r === undefined || abs(d) > 0.25 ? d : d - h(x, y, z); }),
  /** a wall of thickness t round the skin: cloth, a hood, a bowl */
  shell: (t, f) => wise((x, y, z) => abs(f(x, y, z)) - t / 2, (x, y, z, r) => abs(look(f, x, y, z, r)) - t / 2),
};

/**
 * The mesh of a form. min, max: a box that holds it all. cell: size of the finest detail in metres (cost grows with the surface divided by cell squared).
 * loose: 1 for exact volumes, up to 2 when the distance is a rough guess (strong skins, flat eggs) and holes appear. lies: the same for the small parts of a block, where wrinkles count more: the usual value is safe, a smaller one is a little faster and has to be checked
 */
export const sculpt = (f, o) => finish(sculpting(f, o));
/** does all the steps of a generator at once */
export const finish = it => { let r; do r = it.next(); while (!r.done); return r.value; };
const B = 6, PART = 2, _val = new Float64Array((B + 1) ** 3), _on = new Uint8Array((B / PART) ** 3), _eight = new Float64Array(8), E0 = [0, 2, 4, 6, 0, 1, 4, 5, 0, 1, 2, 3], E1 = [1, 3, 5, 7, 2, 3, 6, 7, 4, 5, 6, 7];
/** the same mesh in small steps, for work that must not stop the picture: a generator that returns it */
export function* sculpting(f, { min: a = [-1, -1, -1], max: b = [1, 1, 1], cell = 0.05, loose = 1.25, lies = max(loose, 2.5) } = {}) {
  const [nx, ny, nz] = [0, 1, 2].map(i => max(2, ceil((b[i] - a[i]) / cell))), sx = nx + 1, sxy = sx * (ny + 1), nxy = nx * ny, bx = ceil(nx / B), by = ceil(ny / B), val = new Float32Array(sxy * (nz + 1)).fill(NaN), id = new Int32Array(nxy * nz).fill(-1), full = new Uint8Array(bx * by * ceil(nz / B)), P = [], cells = [], half = B * cell * 0.8661 * loose, part = PART * cell * 0.8661 * lies, W = B + 1, Q = B / PART, [ax, ay, az] = a; let narrow = false; const look = f.focus ? (x, y, z, r) => { narrow = true; return f.focus(x, y, z, r); } : f, wide = () => { if (narrow) f.focus(); narrow = false; };
  /** is this corner of the grid read here for the first time by a cell? The one who reads it first has all the digits of the answer, the others what the grid keeps of it */
  const first = (i, j, k, x, y, z) => { const I = floor(i / B), J = floor(j / B), K = floor(k / B); for (let c = z - 1; c <= z; c++) for (let q = y - 1; q <= y; q++) for (let p = x - 1; p <= x; p++) { if (p < 0 || q < 0 || c < 0 || p >= nx || q >= ny || c >= nz) continue; const R = floor(p / B), S = floor(q / B), T = floor(c / B); if (!full[R + (S + T * by) * bx]) continue; if ((T - K || S - J || R - I || c - k || q - j || p - i) < 0) return false; } return true; };
  for (let K = 0; K < nz; K += B) for (let J = 0; J < ny; J += B, wide(), yield) for (let I = 0; I < nx; I += B) { // blocks far from the skin are never looked at, nor the parts of a block that are far from it
    wide(); if (abs(f(ax + (I + B / 2) * cell, ay + (J + B / 2) * cell, az + (K + B / 2) * cell)) > half) continue; full[I / B + (J / B + K / B * by) * bx] = 1; const i1 = min(nx, I + B), j1 = min(ny, J + B), k1 = min(nz, K + B); _val.fill(NaN); let some = 0;
    for (let c = 0; c < Q; c++) for (let q = 0; q < Q; q++) for (let p = 0; p < Q; p++) {
      const i0 = I + p * PART, j0 = J + q * PART, k0 = K + c * PART, me = p + (q + c * Q) * Q; _on[me] = 0; if (i0 >= nx || j0 >= ny || k0 >= nz) continue; if (abs(look(ax + (i0 + PART / 2) * cell, ay + (j0 + PART / 2) * cell, az + (k0 + PART / 2) * cell, part)) > part) continue; _on[me] = 1; some++;
      for (let k = k0, k9 = min(k1, k0 + PART); k <= k9; k++) for (let j = j0, j9 = min(j1, j0 + PART); j <= j9; j++) for (let i = i0, i9 = min(i1, i0 + PART), o = i + j * sx + k * sxy; i <= i9; i++, o++) if (val[o] !== val[o]) val[o] = _val[i - I + (j - J + (k - K) * W) * W] = f(ax + i * cell, ay + j * cell, az + k * cell);
    }
    if (some) for (let k = K; k < k1; k++) for (let j = J; j < j1; j++) for (let i = I, o = i + j * sx + k * sxy; i < i1; i++, o++) {
      if (!_on[floor((i - I) / PART) + (floor((j - J) / PART) + floor((k - K) / PART) * Q) * Q]) continue; let m = 0; if (val[o] < 0) m = 1; if (val[o + 1] < 0) m |= 2; if (val[o + sx] < 0) m |= 4; if (val[o + sx + 1] < 0) m |= 8; if (val[o + sxy] < 0) m |= 16; if (val[o + sxy + 1] < 0) m |= 32; if (val[o + sxy + sx] < 0) m |= 64; if (val[o + sxy + sx + 1] < 0) m |= 128; if (m === 0 || m === 255) continue;
      for (let c = 0; c < 8; c++) { const p = c & 1, q = c >> 1 & 1, r = c >> 2, w = _val[i + p - I + (j + q - J + (k + r - K) * W) * W]; _eight[c] = w === w && (p || i === I) && (q || j === J) && (r || k === K) && (c === 7 || first(i, j, k, i + p, j + q, k + r)) ? w : val[o + p + q * sx + r * sxy]; }
      let x = 0, y = 0, z = 0, n = 0; for (let e = 0; e < 12; e++) { const p = E0[e], q = E1[e]; if ((_eight[p] < 0) !== (_eight[q] < 0)) { const t = _eight[p] / (_eight[p] - _eight[q]); x += (p & 1) + ((q & 1) - (p & 1)) * t; y += (p >> 1 & 1) + ((q >> 1 & 1) - (p >> 1 & 1)) * t; z += (p >> 2) + ((q >> 2) - (p >> 2)) * t; n++; } }
      id[i + j * nx + k * nxy] = P.length / 3; P.push(ax + (i + x / n) * cell, ay + (j + y / n) * cell, az + (k + z / n) * cell); cells.push(i, j, k); } }
  const pos = new Float32Array(P), nor = new Float32Array(P.length), idx = [], e = cell * 0.4, reach = cell * 1.01 * lies, at3 = (i, j, k) => i < 0 || j < 0 || k < 0 || i >= nx || j >= ny || k >= nz ? -1 : id[i + j * nx + k * nxy];
  for (let i = 0; i < pos.length; i += 3) { // each point slides onto the true skin, then takes its true normal
    if (i % 450 === 0) { wide(); yield; } let x = pos[i], y = pos[i + 1], z = pos[i + 2]; const v = look(x, y, z, reach); let gx = f(x + e, y, z) - f(x - e, y, z), gy = f(x, y + e, z) - f(x, y - e, z), gz = f(x, y, z + e) - f(x, y, z - e), l = sqrt(gx * gx + gy * gy + gz * gz) || 1; const d = clamp(v * 2 * e / l, -cell * 0.6, cell * 0.6);
    pos[i] -= gx / l * d; pos[i + 1] -= gy / l * d; pos[i + 2] -= gz / l * d; x = pos[i]; y = pos[i + 1]; z = pos[i + 2]; gx = f(x + e, y, z) - f(x - e, y, z); gy = f(x, y + e, z) - f(x, y - e, z); gz = f(x, y, z + e) - f(x, y, z - e); l = sqrt(gx * gx + gy * gy + gz * gz) || 1; nor[i] = gx / l; nor[i + 1] = gy / l; nor[i + 2] = gz / l; }
  wide(); yield;
  for (let c = 0; c < cells.length; c += 3) { if (c % 6000 === 5997) yield; const i = cells[c], j = cells[c + 1], k = cells[c + 2], o = val[i + j * sx + k * sxy] < 0, me = at3(i, j, k);
    for (let d = 0; d < 3; d++) { const w = val[(i + (d === 0)) + (j + (d === 1)) * sx + (k + (d === 2)) * sxy] < 0; if (w === o) continue; const p = d === 0 ? at3(i, j - 1, k) : d === 1 ? at3(i, j, k - 1) : at3(i - 1, j, k), q = d === 0 ? at3(i, j - 1, k - 1) : d === 1 ? at3(i - 1, j, k - 1) : at3(i - 1, j - 1, k), r = d === 0 ? at3(i, j, k - 1) : d === 1 ? at3(i - 1, j, k) : at3(i, j - 1, k); if (p < 0 || q < 0 || r < 0) continue; if (o) idx.push(me, p, q, me, q, r); else idx.push(me, q, p, me, r, q); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setIndex(idx); g.userData.free = true; return g;
}
const FREE = 1000; // as in surface.js, which is not called from here (it would go round in circles): "no edge on this side"

const _p = new THREE.Vector3(), _t = new THREE.Vector3(), _u = new THREE.Vector3(), _v = new THREE.Vector3(), _q = new THREE.Quaternion();
/**
 * A tube that bends and changes its width: branches, roots, horns, ropes, rails. pts: [x, y, z] or Vector3 ; r: one radius, one for each point, or a function of 0..1 ; sides, steps: how fine ;
 * flat: 1 round, 0.3 a strap ; lobes: [how many, how deep] makes a fluted trunk ; caps: closes the ends. Its matter runs along it, in metres.
 */
export function sweep(pts, r = 0.1, { sides = 8, steps = 0, flat = 1, lobes = null, caps = true, twist = 0 } = {}) {
  const C = new THREE.CatmullRomCurve3(pts.map(p => p.isVector3 ? p : new THREE.Vector3(...p)), false, 'centripetal'), n = steps || max(2, (pts.length - 1) * 4), W = typeof r === 'function' ? r : Array.isArray(r) ? t => { const x = t * (r.length - 1), i = min(r.length - 2, floor(x)); return r[i] + (r[i + 1] - r[i]) * (x - i); } : () => r;
  const pos = [], U = [], idx = [], L = C.getLength(), up = new THREE.Vector3(); C.getTangentAt(0, _t); up.set(abs(_t.y) < 0.9 ? 0 : 1, abs(_t.y) < 0.9 ? 1 : 0, 0); up.sub(_u.copy(_t).multiplyScalar(up.dot(_t))).normalize(); const old = _t.clone();
  const mid = W(0.5) || W(0), round = Math.PI * 2 * max(mid, 1e-3);
  for (let i = 0; i <= n; i++) { const t = i / n; C.getPointAt(t, _p); C.getTangentAt(t, _t); up.applyQuaternion(_q.setFromUnitVectors(old, _t)); old.copy(_t); _u.copy(up); _v.crossVectors(_t, _u); const w = W(t);
    for (let j = 0; j <= sides; j++) { const a = j / sides * Math.PI * 2, b = a + twist * t, k = lobes ? 1 + lobes[1] * Math.cos(b * lobes[0]) : 1, c = Math.cos(b), s = Math.sin(b) * flat; pos.push(_p.x + (_u.x * c + _v.x * s) * w * k, _p.y + (_u.y * c + _v.y * s) * w * k, _p.z + (_u.z * c + _v.z * s) * w * k); U.push(t * L, (j / sides - 0.5) * round, FREE, FREE); } }
  const S = sides + 1; for (let i = 0; i < n; i++) for (let j = 0; j < sides; j++) { const a = i * S + j, b = a + 1, c = a + S, d = c + 1; idx.push(a, b, c, b, d, c); }
  if (caps) for (const e of [0, n]) { const c = pos.length / 3; C.getPointAt(e / n, _p); pos.push(_p.x, _p.y, _p.z); U.push(e ? L : 0, 0, FREE, FREE); for (let j = 0; j < sides; j++) { const a = e * S + j; if (e) idx.push(c, a, a + 1); else idx.push(c, a + 1, a); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); const N = g.attributes.normal; for (let i = 0; i <= n; i++) { const a = i * S, b = a + sides; _u.fromBufferAttribute(N, a).add(_v.fromBufferAttribute(N, b)).normalize(); N.setXYZ(a, _u.x, _u.y, _u.z); N.setXYZ(b, _u.x, _u.y, _u.z); }
  const h = g.toNonIndexed(), q = new Float32Array(idx.length * 4); for (let i = 0; i < idx.length; i++) for (let c = 0; c < 4; c++) q[i * 4 + c] = U[idx[i] * 4 + c]; h.userData.aU = q; h.userData.along = true; return h;
}
