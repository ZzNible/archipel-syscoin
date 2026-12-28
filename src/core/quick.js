// Two shapes of three that come back hundreds of times, made of the same numbers to the last bit with far less work: the box with round edges and the smooth line.
import * as THREE from 'three';

const { sqrt, floor, min, max, sign, PI } = Math, V3 = THREE.Vector3;

// ---------- a box with round edges ----------
class RoundedBox extends THREE.BufferGeometry { constructor() { super(); this.type = 'RoundedBoxGeometry'; } }
/** for each face: which way it looks, then for u and for v: the axis it follows, the axis it forgets, 1 when it is turned over */
const FACES = [[[1, 0, 0], [2, 1, 0], [1, 2, 1]], [[-1, 0, 0], [2, 1, 1], [1, 2, 1]], [[0, 1, 0], [0, 2, 1], [2, 0, 0]], [[0, -1, 0], [0, 2, 1], [2, 0, 1]], [[0, 0, 1], [0, 1, 1], [1, 0, 1]], [[0, 0, -1], [0, 1, 0], [1, 0, 1]]], TEMPLATES = [];
/** what does not depend on the size: the corner each point belongs to, its normal, how far round the edge it lies */
function template(seg) {
  const k = seg * 2 + 1, g = new THREE.BoxGeometry(1, 1, 1, k, k, k), p = g.toNonIndexed().attributes.position.array, n = p.length / 3, S = new Float64Array(n * 3), N = new Float64Array(n * 3), A = new Float64Array(n * 2), low = new Uint8Array(n * 2), v = new V3(), w = new V3(), d = new V3(), half = 0.5 / k;
  for (let i = 0; i < n; i++) {
    v.fromArray(p, i * 3); for (let c = 0; c < 3; c++) S[i * 3 + c] = sign(p[i * 3 + c]); v.x -= sign(v.x) * half; v.y -= sign(v.y) * half; v.z -= sign(v.z) * half; v.normalize().toArray(N, i * 3); const F = FACES[floor(i / (n / 6))]; d.fromArray(F[0]);
    for (let c = 0; c < 2; c++) { const [axis, flat] = F[c + 1]; w.copy(v).setComponent(flat, 0).normalize(); A[i * 2 + c] = 1.0 - w.angleTo(d) / (PI / 4); low[i * 2 + c] = sign(w.getComponent(axis)) === 1 ? 1 : 0; }
  }
  return { n, S, N, A, low, f: Float32Array.from(N), groups: g.groups };
}
/** the same as new RoundedBoxGeometry(w, h, d, seg, r) */
export function rounded(w = 1, h = 1, d = 1, seg = 2, r = 0.1) {
  const T = TEMPLATES[seg] ||= template(seg), { n, S, N, A, low } = T, g = new RoundedBox(); r = min(w / 2, h / 2, d / 2, r); g.parameters = { width: w, height: h, depth: d, segments: seg, radius: r };
  const p = new Float32Array(n * 3), uv = new Float32Array(n * 2), x = w * 0.5 - r, y = h * 0.5 - r, z = d * 0.5 - r, side = [w, h, d], arc = 2 * PI * r / 4, m = n / 6;
  for (let i = 0; i < n * 3; i += 3) { p[i] = x * S[i] + N[i] * r; p[i + 1] = y * S[i + 1] + N[i + 1] * r; p[i + 2] = z * S[i + 2] + N[i + 2] * r; }
  for (let f = 0; f < 6; f++) for (let c = 0; c < 2; c++) { const [axis, , over] = FACES[f][c + 1], mid = max(side[axis] - 2 * r, 0), k = 0.5 * arc / (arc + mid), l = mid / (arc + mid); for (let i = f * m * 2 + c, e = (f + 1) * m * 2; i < e; i += 2) { const q = low[i] ? A[i] * k : l + k + k * (1.0 - A[i]); uv[i] = over ? 1.0 - q : q; } }
  g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(T.f.slice(), 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); for (const q of T.groups) g.addGroup(q.start, q.count, q.materialIndex); return g;
}

// ---------- a smooth line ----------
const _a = new V3(), _b = new V3(), _p = new V3(), _q = new V3();
/**
 * THREE.CatmullRomCurve3 through points that do not move any more. Each stretch between two points is one polynomial: it is worked out once, not at every question,
 * and measuring the line (200 points of it, before anything can be laid along) leaves nothing behind.
 */
export class Line extends THREE.CatmullRomCurve3 {
  /** the twelve numbers of the stretch that begins at the point i */
  told(i) {
    const P = this.points, l = P.length, K = this.K ||= new Float64Array(l * 12), a = P[i % l], b = P[(i + 1) % l], round = this.closed; let p, q;
    if (round || i > 0) p = P[(i - 1 + l) % l]; else p = _p.subVectors(P[0], P[1]).add(P[0]); if (round || i + 2 < l) q = P[(i + 2) % l]; else q = _q.subVectors(P[l - 1], P[l - 2]).add(P[l - 1]);
    const pow = this.curveType === 'chordal' ? 0.5 : 0.25; let d0 = Math.pow(p.distanceToSquared(a), pow), d1 = Math.pow(a.distanceToSquared(b), pow), d2 = Math.pow(b.distanceToSquared(q), pow); if (d1 < 1e-4) d1 = 1; if (d0 < 1e-4) d0 = d1; if (d2 < 1e-4) d2 = d1;
    const put = (o, x0, x1, x2, x3) => { let t1 = (x1 - x0) / d0 - (x2 - x0) / (d0 + d1) + (x2 - x1) / d1, t2 = (x2 - x1) / d1 - (x3 - x1) / (d1 + d2) + (x3 - x2) / d2; t1 *= d1; t2 *= d1; K[o] = x1; K[o + 1] = t1; K[o + 2] = -3 * x1 + 3 * x2 - 2 * t1 - t2; K[o + 3] = 2 * x1 - 2 * x2 + t1 + t2; };
    put(i * 12, p.x, a.x, b.x, q.x); put(i * 12 + 4, p.y, a.y, b.y, q.y); put(i * 12 + 8, p.z, a.z, b.z, q.z); (this.D ||= new Uint8Array(l))[i] = 1;
  }
  getPoint(t, o = new V3()) {
    const l = this.points.length; if (!(t >= 0 && t <= 1) || l < 2 || this.curveType === 'catmullrom') return super.getPoint(t, o); const x = (l - (this.closed ? 0 : 1)) * t; let i = floor(x), w = x - i;
    if (this.closed) { if (i >= l) i -= l; } else if (w === 0 && i === l - 1) { i = l - 2; w = 1; } if (!this.D?.[i]) this.told(i);
    const K = this.K, j = i * 12, w2 = w * w, w3 = w2 * w; o.x = K[j] + K[j + 1] * w + K[j + 2] * w2 + K[j + 3] * w3; o.y = K[j + 4] + K[j + 5] * w + K[j + 6] * w2 + K[j + 7] * w3; o.z = K[j + 8] + K[j + 9] * w + K[j + 10] * w2 + K[j + 11] * w3; return o;
  }
  getTangent(t, o = new V3()) { this.getPoint(max(t - 0.0001, 0), _a); this.getPoint(min(t + 0.0001, 1), _b); return o.copy(_b).sub(_a).normalize(); }
  getLengths(n = this.arcLengthDivisions) {
    if (this.cacheArcLengths && this.cacheArcLengths.length === n + 1 && !this.needsUpdate) return this.cacheArcLengths; this.needsUpdate = false; const L = new Array(n + 1); let { x, y, z } = this.getPoint(0, _a), s = 0; L[0] = 0;
    for (let i = 1; i <= n; i++) { const q = this.getPoint(i / n, _a), a = q.x - x, b = q.y - y, c = q.z - z; s += sqrt(a * a + b * b + c * c); L[i] = s; x = q.x; y = q.y; z = q.z; } return this.cacheArcLengths = L;
  }
}
