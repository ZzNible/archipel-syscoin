// Sculpting. A form is told as a distance: how far a point is from its skin, negative inside. Simple volumes melt into each other like clay, are cut, bent and wrinkled, and come out as one smooth mesh.
// This is what heads, hands, cloth, trunks, roots, anchors and worn stones are made of: things that no box, ball or lathe can give without looking like a toy.
//   const f = V.melt(0.05, V.ball(0, 1.6, 0, 0.11), V.bone(0, 1.4, 0, 0.05, 0, 1.55, 0, 0.045));          // a head on a neck
//   builder.add(sculpt(f, { min: [-0.2, 1.3, -0.2], max: [0.2, 1.8, 0.2], cell: 0.01 }), '#c98f6c', null, 'plain');
//   sweep([[0,0,0],[0,2,0.3],[0.5,4,0]], [0.4, 0.3, 0.1])                                                       // a branch: a tube that bends and grows thinner, its matter runs along it
// A volume must not lie by much: moving one metre may change the answer by about one metre at most (see `loose` when it changes faster).
import * as THREE from 'three';

const { abs, max, min, sqrt, hypot, floor, ceil } = Math, clamp = (v, a, b) => v < a ? a : v > b ? b : v;
/** volumes: each one is a function (x, y, z) => metres to the skin */
export const V = {
  ball: (cx, cy, cz, r) => (x, y, z) => hypot(x - cx, y - cy, z - cz) - r,
  egg: (cx, cy, cz, rx, ry, rz) => (x, y, z) => { x -= cx; y -= cy; z -= cz; const a = hypot(x / rx, y / ry, z / rz), b = hypot(x / (rx * rx), y / (ry * ry), z / (rz * rz)); return b > 1e-9 ? a * (a - 1) / b : -min(rx, ry, rz); },
  /** a limb: from one point to another, with a radius at each end */
  bone(ax, ay, az, ra, bx, by, bz, rb = ra) {
    const ux = bx - ax, uy = by - ay, uz = bz - az, l2 = ux * ux + uy * uy + uz * uz, rr = ra - rb, a2 = l2 - rr * rr, il = 1 / max(l2, 1e-12);
    return (x, y, z) => { const px = x - ax, py = y - ay, pz = z - az, yy = px * ux + py * uy + pz * uz, zz = yy - l2, cx = px * l2 - ux * yy, cy = py * l2 - uy * yy, cz = pz * l2 - uz * yy, x2 = cx * cx + cy * cy + cz * cz, y2 = yy * yy * l2, z2 = zz * zz * l2, k = Math.sign(rr) * rr * rr * x2;
      if (Math.sign(zz) * a2 * z2 > k) return sqrt(x2 + z2) * il - rb; if (Math.sign(yy) * a2 * y2 < k) return sqrt(x2 + y2) * il - ra; return (sqrt(x2 * a2 * il) + yy * rr) * il - ra; };
  },
  /** a limb through many points: [[x, y, z, r], ...] */
  limb: (pts, k = 0) => { const b = []; for (let i = 0; i < pts.length - 1; i++) b.push(V.bone(...pts[i], ...pts[i + 1])); return k ? V.melt(k, ...b) : V.join(...b); },
  box: (cx, cy, cz, w, h, d, r = 0) => { const a = w / 2 - r, b = h / 2 - r, c = d / 2 - r; return (x, y, z) => { const p = abs(x - cx) - a, q = abs(y - cy) - b, s = abs(z - cz) - c; return hypot(max(p, 0), max(q, 0), max(s, 0)) + min(max(p, q, s), 0) - r; }; },
  /** a ring lying flat, R: its size, r: how thick */
  ring: (cx, cy, cz, R, r) => (x, y, z) => hypot(hypot(x - cx, z - cz) - R, y - cy) - r,
  /** a post from y0 to y1, its foot r0 and its top r1 wide */
  post: (cx, cz, y0, y1, r0, r1 = r0, round = 0) => (x, y, z) => { const t = clamp((y - y0) / (y1 - y0), 0, 1), d = (hypot(x - cx, z - cz) - (r0 + (r1 - r0) * t) + round) * 0.97, v = max(y0 - y, y - y1) + round; return hypot(max(d, 0), max(v, 0)) + min(max(d, v), 0) - round; },
  /** everything on one side of a plane: nx, ny, nz point out of the matter */
  half: (nx, ny, nz, d) => (x, y, z) => x * nx + y * ny + z * nz - d,
  join: (...f) => (x, y, z) => { let d = 1e9; for (let i = 0; i < f.length; i++) { const v = f[i](x, y, z); if (v < d) d = v; } return d; },
  /** volumes that run into each other like clay, over k metres */
  melt: (k, ...f) => (x, y, z) => { let d = f[0](x, y, z); for (let i = 1; i < f.length; i++) { const v = f[i](x, y, z), h = max(k - abs(d - v), 0) / k; d = min(d, v) - h * h * k * 0.25; } return d; },
  /** takes g out of f; the edge is rounded over k */
  cut: (k, f, ...g) => (x, y, z) => { let d = f(x, y, z); for (let i = 0; i < g.length; i++) { const v = -g[i](x, y, z), h = k ? max(k - abs(d - v), 0) / k : 0; d = max(d, v) + h * h * k * 0.25; } return d; },
  both: (k, f, g) => (x, y, z) => { const d = f(x, y, z), v = g(x, y, z), h = k ? max(k - abs(d - v), 0) / k : 0; return max(d, v) + h * h * k * 0.25; },
  /** the same on both sides of x = 0 */
  twin: f => (x, y, z) => f(abs(x), y, z),
  /** moved, turned, scaled by a matrix (scale: the same on the three axes) */
  at: (m, f) => { const i = m.clone().invert().elements, s = 1 / hypot(i[0], i[1], i[2]); return (x, y, z) => f(i[0] * x + i[4] * y + i[8] * z + i[12], i[1] * x + i[5] * y + i[9] * z + i[13], i[2] * x + i[6] * y + i[10] * z + i[14]) * s; },
  /** the skin itself is moved: h(x, y, z) in metres, positive swells. Wrinkles, folds, bark, blows of a chisel */
  skin: (f, h) => (x, y, z) => { const d = f(x, y, z); return abs(d) > 0.25 ? d : d - h(x, y, z); },
  /** a wall of thickness t round the skin: cloth, a hood, a bowl */
  shell: (t, f) => (x, y, z) => abs(f(x, y, z)) - t / 2,
};

/**
 * The mesh of a form. min, max: a box that holds it all. cell: size of the finest detail in metres (cost grows with the surface divided by cell squared).
 * loose: 1 for exact volumes, up to 2 when the distance is a rough guess (strong skins, flat eggs) and holes appear.
 */
export const sculpt = (f, o) => finish(sculpting(f, o));
/** does all the steps of a generator at once */
export const finish = it => { let r; do r = it.next(); while (!r.done); return r.value; };
/** the same mesh in small steps, for work that must not stop the picture: a generator that returns it */
export function* sculpting(f, { min: a = [-1, -1, -1], max: b = [1, 1, 1], cell = 0.05, loose = 1.25 } = {}) {
  const N = [0, 1, 2].map(i => max(2, ceil((b[i] - a[i]) / cell))), [nx, ny, nz] = N, sx = nx + 1, sxy = sx * (ny + 1), val = new Float32Array(sxy * (nz + 1)).fill(NaN), id = new Int32Array(nx * ny * nz).fill(-1), P = [], B = 6, half = B * cell * 0.8661 * loose, cells = [];
  const at = (i, j, k) => { const q = i + j * sx + k * sxy; let v = val[q]; if (v !== v) v = val[q] = f(a[0] + i * cell, a[1] + j * cell, a[2] + k * cell); return v; };
  for (let K = 0; K < nz; K += B) for (let J = 0; J < ny; J += B, yield) for (let I = 0; I < nx; I += B) { // blocks far from the skin are never looked at
    if (abs(f(a[0] + (I + B / 2) * cell, a[1] + (J + B / 2) * cell, a[2] + (K + B / 2) * cell)) > half) continue;
    for (let k = K; k < min(nz, K + B); k++) for (let j = J; j < min(ny, J + B); j++) for (let i = I; i < min(nx, I + B); i++) {
      const v = [at(i, j, k), at(i + 1, j, k), at(i, j + 1, k), at(i + 1, j + 1, k), at(i, j, k + 1), at(i + 1, j, k + 1), at(i, j + 1, k + 1), at(i + 1, j + 1, k + 1)]; let m = 0; for (let c = 0; c < 8; c++) if (v[c] < 0) m |= 1 << c; if (m === 0 || m === 255) continue;
      let x = 0, y = 0, z = 0, n = 0; for (const [p, q] of EDGES) if ((v[p] < 0) !== (v[q] < 0)) { const t = v[p] / (v[p] - v[q]); x += (p & 1) + ((q & 1) - (p & 1)) * t; y += (p >> 1 & 1) + ((q >> 1 & 1) - (p >> 1 & 1)) * t; z += (p >> 2) + ((q >> 2) - (p >> 2)) * t; n++; }
      id[i + j * nx + k * nx * ny] = P.length / 3; P.push(a[0] + (i + x / n) * cell, a[1] + (j + y / n) * cell, a[2] + (k + z / n) * cell); cells.push(i, j, k); } }
  const pos = new Float32Array(P), nor = new Float32Array(P.length), idx = [], e = cell * 0.4, at3 = (i, j, k) => i < 0 || j < 0 || k < 0 || i >= nx || j >= ny || k >= nz ? -1 : id[i + j * nx + k * nx * ny];
  for (let r = 0; r < 2; r++) for (let i = 0; i < pos.length; i += 3) { // each point slides onto the true skin, then takes its true normal
    if (i % 600 === 0) yield; const x = pos[i], y = pos[i + 1], z = pos[i + 2], gx = f(x + e, y, z) - f(x - e, y, z), gy = f(x, y + e, z) - f(x, y - e, z), gz = f(x, y, z + e) - f(x, y, z - e), l = hypot(gx, gy, gz) || 1;
    if (r === 0) { const d = clamp(f(x, y, z) * 2 * e / l, -cell * 0.6, cell * 0.6); pos[i] -= gx / l * d; pos[i + 1] -= gy / l * d; pos[i + 2] -= gz / l * d; } else { nor[i] = gx / l; nor[i + 1] = gy / l; nor[i + 2] = gz / l; } }
  for (let c = 0; c < cells.length; c += 3) { const i = cells[c], j = cells[c + 1], k = cells[c + 2], o = val[i + j * sx + k * sxy] < 0, me = at3(i, j, k);
    for (let d = 0; d < 3; d++) { const w = val[(i + (d === 0)) + (j + (d === 1)) * sx + (k + (d === 2)) * sxy] < 0; if (w === o) continue; const p = d === 0 ? at3(i, j - 1, k) : d === 1 ? at3(i, j, k - 1) : at3(i - 1, j, k), q = d === 0 ? at3(i, j - 1, k - 1) : d === 1 ? at3(i - 1, j, k - 1) : at3(i - 1, j - 1, k), r = d === 0 ? at3(i, j, k - 1) : d === 1 ? at3(i - 1, j, k) : at3(i, j - 1, k); if (p < 0 || q < 0 || r < 0) continue; if (o) idx.push(me, p, q, me, q, r); else idx.push(me, q, p, me, r, q); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setIndex(idx); g.userData.free = true; return g;
}
const FREE = 1000; // as in surface.js, which is not called from here (it would go round in circles): "no edge on this side"
const EDGES = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];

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
