// The monuments. One per island, all drawn by the same hand: pale plaster, one smooth idea, two or three thin lines of brass, one light.
// They stand at the back of the plaza, to one side: the middle stays free for the lesson.
import { THREE, PAL, xf, glow } from './kit.js';
import { patch } from './env.js';
import { once } from './stage_base.js';

const V2 = ([x, y]) => new THREE.Vector2(x, y);
/** a turned shape: the outline goes softly through the points [radius, height] */
export const turned = (pts, n = 64, m = 40) => new THREE.LatheGeometry(new THREE.SplineCurve(pts.map(V2)).getPoints(m), n);
/** an arched opening. r = half width, H = height of the straight sides */
export const door = (s, r, H, y0 = 0) => { s.moveTo(-r, y0); s.lineTo(-r, H); s.absarc(0, H, r, Math.PI, 0, true); s.lineTo(r, y0); s.closePath(); return s; };
/** a thin line around a round thing */
export const hoop = (r, y = 0, t = 0.03, n = 72) => new THREE.TorusGeometry(r, t, 8, n).rotateX(Math.PI / 2).translate(0, y, 0);
/**
 * A smooth limb along a curve. size(k) gives [width, depth] in metres, k = 0..1 along the way. `up` = the direction of its depth.
 * square 0 = an ellipse, 1 = nearly a box. Both ends are rounded unless caps = false.
 */
export function limb(points, size, { n = 72, m = 24, square = 0.45, up = [0, 0, 1], caps = true } = {}) {
  const c = points.getPointAt ? points : new THREE.CatmullRomCurve3(points.map(p => new THREE.Vector3(...p)), false, 'centripetal'), L = c.getLength(), U = new THREE.Vector3(...up).normalize(), e = 1 - 0.62 * square, P = [], I = [], S = [];
  const [w0, d0] = size(0), [w1, d1] = size(1), r0 = Math.min(w0, d0) / 2, r1 = Math.min(w1, d1) / 2, K = 9; if (caps) for (let i = 0; i < K; i++) { const a = i / K * Math.PI / 2; S.push([(1 - Math.cos(a)) * r0, Math.sin(a), 1 - Math.sin(a), r0]); }
  const s0 = caps ? r0 : 0, s1 = caps ? L - r1 : L; for (let i = 0; i <= n; i++) S.push([s0 + (s1 - s0) * i / n, 1, 0, 0]); if (caps) for (let i = K - 1; i >= 0; i--) { const a = i / K * Math.PI / 2; S.push([L - (1 - Math.cos(a)) * r1, Math.sin(a), 1 - Math.sin(a), r1]); }
  const q = new THREE.Vector3(), t = new THREE.Vector3(), D = new THREE.Vector3(), W = new THREE.Vector3(), pow = v => Math.sign(v) * Math.pow(Math.abs(v), e);
  for (const [s, f, , r] of S) { const k = Math.min(1, Math.max(0, s / L)); c.getPointAt(k, q); c.getTangentAt(k, t); D.copy(U).addScaledVector(t, -U.dot(t)).normalize(); W.crossVectors(D, t).normalize(); const [w, d] = size(k), a = Math.max(0.0001, w / 2 - r * (1 - f)), b = Math.max(0.0001, d / 2 - r * (1 - f)); for (let j = 0; j < m; j++) { const o = j / m * Math.PI * 2, x = pow(Math.cos(o)) * a * (f < 0.001 ? 0.001 : 1), y = pow(Math.sin(o)) * b * (f < 0.001 ? 0.001 : 1); P.push(q.x + W.x * x + D.x * y, q.y + W.y * x + D.y * y, q.z + W.z * x + D.z * y); } }
  for (let i = 0; i < S.length - 1; i++) for (let j = 0; j < m; j++) { const a = i * m + j, b = i * m + (j + 1) % m, d = a + m, h = b + m; I.push(a, b, d, d, b, h); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); return g;
}
/**
 * Several limbs melted into one smooth body, like porcelain. limbs = [{ p: points, r: k => radius }], k = how softly they meet (metres), flat = depth / width,
 * cell = size of the net. The surface is found on a grid, then every point is pushed exactly onto it and takes the true normal.
 */
export function melt(limbs, { k = 0.6, cell = 0.17, flat = 1, floor = null } = {}) {
  const parts = limbs.map(l => { const c = new THREE.CatmullRomCurve3(l.p.map(p => new THREE.Vector3(p[0], p[1], p[2] / flat)), false, 'centripetal'), n = l.n || Math.max(1, l.p.length > 2 ? l.p.length * 5 : 1), S = []; let a = c.getPointAt(0), ra = l.r(0); for (let i = 1; i <= n; i++) { const b = c.getPointAt(i / n), rb = l.r(i / n), d = b.clone().sub(a); S.push([a.x, a.y, a.z, d.x, d.y, d.z, ra, rb - ra, 1 / Math.max(1e-6, d.lengthSq())]); a = b; ra = rb; } return S; });
  const dist = (x, y, z) => { let o = 1e9; z /= flat; for (const S of parts) { let m = 1e9; for (const s of S) { const u = x - s[0], v = y - s[1], w = z - s[2], t = Math.min(1, Math.max(0, (u * s[3] + v * s[4] + w * s[5]) * s[8])), e = Math.hypot(u - s[3] * t, v - s[4] * t, w - s[5] * t) - s[6] - s[7] * t; if (e < m) m = e; } if (o > 1e8) o = m; else { const h = Math.max(0, k - Math.abs(o - m)) / k; o = Math.min(o, m) - h * h * h * k / 6; } } return floor == null ? o : Math.max(o, floor - y); };
  const B = new THREE.Box3(); for (const l of limbs) l.p.forEach((p, i) => { const r = Math.max(l.r(0), l.r(1), l.r(i / (l.p.length - 1))) + cell * 2; B.expandByPoint(new THREE.Vector3(p[0] - r, p[1] - r, p[2] - r)).expandByPoint(new THREE.Vector3(p[0] + r, p[1] + r, p[2] + r)); });
  const N = ['x', 'y', 'z'].map(a => Math.ceil((B.max[a] - B.min[a]) / cell / 4) * 4 + 1), [nx, ny, nz] = N, at = (i, j, l) => i + nx * (j + ny * l), D = new Float32Array(nx * ny * nz), X = i => B.min.x + i * cell, Y = j => B.min.y + j * cell, Z = l => B.min.z + l * cell, far = cell * 5.2 * Math.max(1, 1 / flat);
  for (let l = 0; l < nz; l += 4) for (let j = 0; j < ny; j += 4) for (let i = 0; i < nx; i += 4) { const d = dist(X(i + 1.5), Y(j + 1.5), Z(l + 1.5)), skip = Math.abs(d) > far; for (let c = l; c < Math.min(nz, l + 4); c++) for (let b = j; b < Math.min(ny, j + 4); b++) for (let a = i; a < Math.min(nx, i + 4); a++) D[at(a, b, c)] = skip ? d : dist(X(a), Y(b), Z(c)); }
  const id = new Int32Array(D.length).fill(-1), P = [], I = [], C = []; for (let c = 0; c < 8; c++) C.push([c & 1, c >> 1 & 1, c >> 2 & 1]);
  for (let l = 0; l < nz - 1; l++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) { let neg = 0; const v = C.map(([a, b, c]) => { const q = D[at(i + a, j + b, l + c)]; if (q < 0) neg++; return q; }); if (!neg || neg === 8) continue; let sx = 0, sy = 0, sz = 0, n = 0; for (let a = 0; a < 8; a++) for (const q of [1, 2, 4]) { const b = a | q; if (b === a || (v[a] < 0) === (v[b] < 0)) continue; const t = v[a] / (v[a] - v[b]); sx += C[a][0] + (C[b][0] - C[a][0]) * t; sy += C[a][1] + (C[b][1] - C[a][1]) * t; sz += C[a][2] + (C[b][2] - C[a][2]) * t; n++; } id[at(i, j, l)] = P.length / 3; P.push(X(i + sx / n), Y(j + sy / n), Z(l + sz / n)); }
  for (let l = 1; l < nz - 1; l++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) { const s = D[at(i, j, l)] < 0, quad = (a, b, c, d, f) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; f ? I.push(a, b, c, a, c, d) : I.push(a, c, b, a, d, c); }; if (s !== D[at(i + 1, j, l)] < 0) quad(id[at(i, j - 1, l - 1)], id[at(i, j, l - 1)], id[at(i, j, l)], id[at(i, j - 1, l)], s); if (s !== D[at(i, j + 1, l)] < 0) quad(id[at(i - 1, j, l - 1)], id[at(i - 1, j, l)], id[at(i, j, l)], id[at(i, j, l - 1)], s); if (s !== D[at(i, j, l + 1)] < 0) quad(id[at(i - 1, j - 1, l)], id[at(i, j - 1, l)], id[at(i, j, l)], id[at(i - 1, j, l)], s); }
  const Q = new Float32Array(P.length), e = 0.004; for (let i = 0; i < P.length; i += 3) for (let q = 0; q < 3; q++) { let [x, y, z] = [P[i], P[i + 1], P[i + 2]]; const d = dist(x, y, z), gx = dist(x + e, y, z) - dist(x - e, y, z), gy = dist(x, y + e, z) - dist(x, y - e, z), gz = dist(x, y, z + e) - dist(x, y, z - e), n = Math.hypot(gx, gy, gz) || 1, k2 = d / (n / (2 * e)); if (q < 2) { P[i] -= gx / n * k2; P[i + 1] -= gy / n * k2; P[i + 2] -= gz / n * k2; } Q[i] = gx / n; Q[i + 1] = gy / n; Q[i + 2] = gz / n; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(Q, 3)); g.setIndex(I);
  /** where the front of the body is, seen along z */
  g.userData.front = (x, y) => { let z = B.max.z; for (let i = 0; i < 40; i++) { const d = dist(x, y, z); if (d < 0.002 || z < B.min.z) break; z -= d * Math.min(1, flat) * 0.9; } return z; }; return g;
}
/** a fine line drawn on the front of a melted body, along the points [x, y] */
export const inlay = (body, points, r = 0.024, n = 60) => { const c = new THREE.CatmullRomCurve3(points.map(([x, y]) => new THREE.Vector3(x, y, 0)), false, 'centripetal'), L = []; for (let i = 0; i <= n; i++) { const q = c.getPointAt(i / n); q.z = body.userData.front(q.x, q.y) + r * 0.25; L.push(q); } return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(L), n * 3, r, 8); };
/** a line laid on a limb, on its face that looks towards `up`: same curve, moved by the depth */
export const seam = (points, size, r = 0.028, { up = [0, 0, 1], from = 0.02, to = 0.98, n = 90 } = {}) => { const c = new THREE.CatmullRomCurve3(points.map(p => new THREE.Vector3(...p)), false, 'centripetal'), U = new THREE.Vector3(...up), L = []; for (let i = 0; i <= 40; i++) { const k = from + (to - from) * i / 40; L.push(c.getPointAt(k).addScaledVector(U, size(k)[1] / 2 + r * 0.2)); } return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(L), n, r, 8); };

/** the glass of the lamp rooms and of the great dome: nearly nothing but the sky on its edges */
export const pane = (color = '#e6f1ff', { edge = 0.7, veil = 0.05 } = {}) => once(`set-pane${color}${edge}${veil}`, () => patch(new THREE.MeshLambertMaterial({ color, transparent: true, depthWrite: false, side: THREE.DoubleSide }), { rim: 0, key: 'pane', uni: { uPane: { value: new THREE.Vector2(edge, veil) } }, pars: 'uniform vec2 uPane;', extraFrag: `{ float fz = pow(1.0 - clamp(abs(dot(sysN, sysV)), 0.0, 1.0), 2.6); vec3 r_ = reflect(sysV, sysN); vec3 s_ = skyBase(normalize(vec3(r_.x, abs(r_.y) + 0.05, r_.z))); outgoingLight = mix(diffuseColor.rgb*s_*1.1, s_*1.25, fz); float hl = pow(max(dot(r_, uKeyDir), 0.0), 160.0); outgoingLight += uKeyCol*hl*0.6; diffuseColor.a = clamp(uPane.y + uPane.x*fz + hl*0.5, 0.0, 0.92); }` }));

/** a small sun behind glass. set(k) lights it; its colour can change */
export class Lamp extends THREE.Group {
  constructor({ r = 0.3, color = PAL.lamp, halo = 9 } = {}) { super(); this.u = { uLK: { value: 0 }, uLC: { value: new THREE.Color(color) } }; this.bulb = new THREE.Mesh(once('set-bulb', () => new THREE.SphereGeometry(1, 28, 20)), patch(new THREE.MeshLambertMaterial(), { rim: 0, local: true, uni: this.u, key: 'setlamp', pars: 'uniform float uLK; uniform vec3 uLC;', extraFrag: /* glsl */`{ // a lens of cut glass: rings of prisms around a burning heart
    float y_ = clamp(vOP.y, -1.0, 1.0), q_ = asin(y_)*7.0, w_ = fwidth(q_) + 1e-4, s_ = (fract(q_) - 0.5)*smoothstep(0.7, 0.15, w_), cut_ = smoothstep(0.5 - min(w_*1.2, 0.4) - 0.03, 0.5, abs(fract(q_) - 0.5))*smoothstep(0.7, 0.15, w_);
    vec3 n_ = normalize(sysN + vec3(0.0, s_*0.75, 0.0)), r_ = reflect(sysV, n_), sky_ = skyBase(normalize(vec3(r_.x, abs(r_.y) + 0.04, r_.z))); float f_ = clamp(-dot(sysN, sysV), 0.0, 1.0), g_ = clamp(-dot(n_, sysV), 0.0, 1.0), edge_ = 0.06 + 0.80*pow(1.0 - g_, 3.0);
    vec3 t_ = refract(sysV, n_, 0.72), thru_ = skyBase(normalize(vec3(-t_.x, 0.06 + abs(t_.y)*0.6, t_.z)))*mix(0.42, 0.74, smoothstep(-0.8, 0.9, y_ + s_*0.7)); float lamp_ = smoothstep(0.24, 0.12, length(vec2(1.0 - f_, 0.0)) + abs(s_)*0.05); /* the cold burner in the middle */
    vec3 off_ = mix(thru_*vec3(0.86, 0.97, 0.95), vec3(0.20, 0.17, 0.13)*thru_*1.6, lamp_*0.45) + outgoingLight*0.05; off_ = mix(off_, sky_, clamp(edge_, 0.0, 0.8)) + uKeyCol*0.35*pow(max(dot(r_, uKeyDir), 0.0), 90.0); off_ = mix(vec3(dot(off_, vec3(0.25, 0.65, 0.10))), off_, 0.42)*vec3(0.98, 1.02, 0.99)*(1.0 - 0.26*cut_);
    vec3 on_ = mix(uLC*1.15, vec3(1.0, 0.98, 0.94)*1.7, smoothstep(0.25, 1.0, f_ + s_*0.16)); on_ *= 1.0 - 0.16*cut_*(1.0 - f_*0.6); outgoingLight = mix(off_, on_, uLK); }` })); this.bulb.scale.setScalar(r); this.halo = glow(color, halo * r, 0); this.add(this.bulb, this.halo); this.k = 0; this.max = 0.42; }
  set(k) { this.k = k; this.u.uLK.value = Math.min(1, k); this.halo.material.opacity = this.max * k; this.halo.visible = k > 0.004; return this; }
  color(c) { this.u.uLC.value.set(c); this.halo.material.color.set(c); return this; }
}
/** a soft beam of light that leaves a lamp along +z */
export class Beam extends THREE.Mesh {
  constructor({ len = 22, r0 = 0.3, r1 = 2.6, color = PAL.lamp } = {}) { const u = { uBK: { value: 0 }, uBC: { value: new THREE.Color(color) } }; super(new THREE.CylinderGeometry(r1, r0, len, 40, 1, true).translate(0, len / 2, 0).rotateX(Math.PI / 2), patch(new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, forceSinglePass: true, blending: THREE.AdditiveBlending }), { rim: 0, local: true, uni: u, key: `beam${len}`, pars: 'uniform float uBK; uniform vec3 uBC;', extraFrag: `{ float z_ = vOP.z/${len.toFixed(2)}, f_ = abs(dot(sysN, sysV)); outgoingLight = uBC; diffuseColor.a = uBK*pow(max(1.0 - z_, 0.0), 1.6)*smoothstep(0.0, 0.06, z_)*smoothstep(0.02, 0.75, f_)*0.55; }` })); this.uk = u.uBK; this.uc = u.uBC; this.visible = false; this.raycast = () => {}; this.castShadow = false; }
  set(k) { this.uk.value = k; this.visible = k > 0.004; return this; } color(c) { this.uc.value.set(c); return this; }
}
/** a crown of soft foliage: a few large round volumes that melt into each other. Returns [x, y, z, radius] for each */
export const puff = (b, list, color, seed = 1) => { list.forEach(([x, y, z, r], i) => { const g = new THREE.IcosahedronGeometry(r, 5), p = g.attributes.position, n = g.attributes.normal, q = new THREE.Vector3(); for (let j = 0; j < p.count; j++) { q.fromBufferAttribute(p, j); const s = 1 + 0.045 * Math.sin(q.x * 3.1 / r + seed + i) * Math.sin(q.y * 2.7 / r + i * 2.1) * Math.sin(q.z * 3.3 / r - seed); p.setXYZ(j, q.x * s, q.y * s * 0.86, q.z * s); q.normalize(); n.setXYZ(j, q.x, q.y, q.z); } b.add(g, color, xf(x, y, z), 'leaf'); }); return list; };
