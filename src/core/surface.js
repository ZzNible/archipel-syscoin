// Matter: every lit surface of the game is made of something: cut limestone, brick, lime plaster, oak, old bronze, iron, slate, canvas...
// The grain, the relief and the wear come from the matters painted at start-up (matter.js); this file lays them on each piece, in metres, and adds
// what depends on the piece: chipped edges, streaks of rain below a ledge, dirt at the foot, rust and verdigris in the hollows, joints full of moss.
//  - Builder pieces carry two extra attributes: aS (kind, seed, softness, mode) and aU (metres along / across the piece, half sizes)
//  - kinds are guessed from the colour and the shape of the piece, or given explicitly
//  - quality: 0 = tints and joints without any texture read, 1 = one read, 2 = relief and reflections too
import * as THREE from 'three';
import { rng } from './noise.js';
import { matter, MATTER_GLSL } from './matter.js';

export const KIND = { none: 0, stone: 1, wood: 2, plaster: 3, tile: 4, brass: 5, iron: 6, cloth: 7, paper: 8, leaf: 9, crystal: 10, skin: 11, hair: 12, leather: 13, straw: 14, rope: 15, floor: 16, plain: 17, metal: 18, plaza: 19, brick: 20, ashlar: 21, bark: 22, moss: 23, slate: 4 };
/** patterns of the ground of a plaza, see arch.plaza() in kit.js */
export const PAVING = { rings: 0, slabs: 1, herringbone: 2, deck: 3, gravel: 4 };
const GRAIN = new Set([KIND.wood, KIND.brass, KIND.iron, KIND.metal, KIND.leather, KIND.rope, KIND.straw, KIND.hair]); // their grain runs along the piece
const _c = new THREE.Color(), _h = { h: 0, s: 0, l: 0 };

// ---------- which matter is it? ----------
/** kind of a surface from its colour (THREE.Color or css) and, when known, its geometry */
export function kindOf(color, geo) {
  const k = guess(color, geo), t = geo?.type || 'BufferGeometry'; // boulders and sculpted cliffs are stone whatever their tint
  return /^(Buffer|Polyhedron|Icosahedron|Dodecahedron)/.test(t) && geo?.attributes && (k === KIND.wood || k === KIND.brass || k === KIND.iron || k === KIND.cloth || k === KIND.tile) && geo.attributes.position.count > 60 ? KIND.stone : k;
}
function guess(color, geo) {
  _c.set(color).getHSL(_h, THREE.SRGBColorSpace); const h = _h.h * 360, { s, l } = _h, p = geo?.parameters, t = geo?.type || '';
  const roof = p && (t === 'ConeGeometry' || t === 'CylinderGeometry') && Math.min(p.radiusTop ?? 0, p.radius ?? p.radiusBottom) < 0.35 && Math.max(p.radius ?? 0, p.radiusBottom ?? 0) > 0.8;
  if (l > 0.93 && s < 0.6) return KIND.plaster;
  if (h >= 62 && h < 205) return roof && s > 0.43 ? KIND.tile : s > 0.16 ? (l < 0.75 ? KIND.leaf : KIND.plain) : KIND.stone;
  if (h >= 14 && h < 62) { if (l > 0.8 || (l > 0.7 && s < 0.6)) return KIND.plaster; if (s >= 0.42 && l > 0.32 && l < 0.76) return h > 38 && s > 0.8 ? KIND.cloth : KIND.brass; return s < 0.12 ? KIND.stone : KIND.wood; }
  if (h < 14 || h >= 334) { if (roof && s > 0.3) return KIND.tile; if (l < 0.45 && s < 0.36) return KIND.wood; if (s < 0.2) return KIND.stone; return l > 0.6 && h > 320 ? KIND.leaf : s > 0.55 ? KIND.cloth : KIND.wood; }
  if (roof && s > 0.24) return KIND.tile;
  if (l < 0.3 || (l < 0.36 && s > 0.36)) return KIND.iron; if (s < 0.42) return KIND.stone; if (s < 0.75 && l < 0.7) return KIND.iron; return KIND.plain;
}

// ---------- pieces: where is a point on its piece? ----------
const _a = new THREE.Vector3(), _b = new THREE.Vector3(), TAU = Math.PI * 2;
const FREE = 1000; // "no edge on this side"
/** the primitives that are read by their uv, the others by the direction of their faces */
export const ROUND = new Set(['CylinderGeometry', 'ConeGeometry', 'SphereGeometry', 'TorusGeometry', 'TubeGeometry', 'LatheGeometry', 'CapsuleGeometry', 'CircleGeometry', 'RingGeometry']);
/**
 * Writes the two attributes of a piece of n points: where each of them lies on it. `src`: the primitive as created (type, parameters, groups) ; P, N: its points and normals once no corner is shared,
 * before it is moved by m, S, U: where the result goes, all of them from the point `o` on ; V: its uv from the start (only looked at for the ROUND ones) ; box: its box when it is known.
 * Modes (aS.w): 2 rectangle, 3 wraps around u, 4 wraps around v.
 */
export function settle(src, P, N, V, o, n, m, kind, seed, S, U, box = null, T = new Uint32Array(S.buffer, S.byteOffset, S.length >> 2)) {
  const p = src.parameters || {}, t = src.type, grain = GRAIN.has(kind), end = o + n, e = m?.elements, sx = e ? Math.hypot(e[0], e[1], e[2]) : 1, sy = e ? Math.hypot(e[4], e[5], e[6]) : 1, sz = e ? Math.hypot(e[8], e[9], e[10]) : 1, sc = Math.cbrt(sx * sy * sz) || 1, stamp = (soft, mode) => (kind | seed << 8 | soft << 16 | mode << 24) >>> 0;
  if (V && (t === 'CylinderGeometry' || t === 'ConeGeometry')) {
    const r1 = p.radiusTop ?? 0, r2 = p.radius ?? p.radiusBottom, h = p.height * sc, K = p.radialSegments, R = Math.max(r1, r2) * sc, facet = 2 * R * Math.sin(Math.PI / K), round = K >= 8 ? facet < 0.72 : K >= 5 && facet < 0.2;
    if (round || K >= 7) {
      const soft = round ? 255 : 0, C = (r1 + r2) * 0.5 * sc * (p.thetaLength ?? TAU); T.fill(0, o, end); U.fill(0, o * 4, end * 4);
      for (const q of src.groups?.length ? src.groups : [{ start: 0, count: n, materialIndex: 0 }]) { const z = Math.min(n, q.start + q.count), r = (q.materialIndex === 1 ? r1 : r2) * sc; if (z <= q.start) continue; T.fill(q.materialIndex !== 0 ? stamp(0, 2) : stamp(soft, grain ? 4 : 3), o + q.start, o + z);
        if (q.materialIndex !== 0) along(U, V, o, q.start, z, 2 * r, 2 * r, -r, -r); else if (grain) across(U, V, o, q.start, z, C, h, h / 2, C / 2); else along(U, V, o, q.start, z, C, h, C / 2, h / 2); }
      return;
    }
  } else if (V) {
    const flat = t === 'CircleGeometry' || t === 'RingGeometry'; let L = 1, H = 1; if (flat) L = (p.radius ?? p.outerRadius) * sc; else if (t === 'SphereGeometry') { L = p.radius * (p.phiLength ?? TAU); H = p.radius * (p.thetaLength ?? Math.PI); } else if (t === 'TorusGeometry') { L = p.radius * TAU; H = p.tube * TAU; } else if (t === 'TubeGeometry') { L = (src.userData.len ||= p.path?.getLength?.() || 1); H = p.radius * TAU; } else { const b = src.boundingBox || (src.computeBoundingBox(), src.boundingBox); L = (b.max.x - b.min.x) * Math.PI; H = b.max.y - b.min.y; }
    if (flat) { T.fill(stamp(0, 2), o, end); along(U, V, o, 0, n, 2 * L, 2 * L, -L, -L); return; }
    L *= sc; H *= sc; T.fill(stamp(t === 'SphereGeometry' && p.widthSegments < 6 ? 0 : 255, 2), o, end); if (t !== 'TorusGeometry' && t !== 'TubeGeometry' && grain) across(U, V, o, 0, n, L, H, FREE, FREE); else along(U, V, o, 0, n, L, H, FREE, FREE); return;
  }
  if (src.userData.free) { T.fill(stamp(255, 2), o, end); T.fill(stamp(0, 2), o + n - n % 3, end); faced(P, N, U, o, end, sx, sy, sz, grain); return; } // a sculpted form: read from the side each triangle looks at, in metres, without any edge
  // flat faces: along the two natural axes of each face
  if (box) { const { min: a, max: b } = box; _box[0] = a.x; _box[1] = a.y; _box[2] = a.z; _box[3] = b.x; _box[4] = b.y; _box[5] = b.z; } else bounds(P, o, end); T.fill(stamp(0, 2), o, end); faces(P, U, T, o, end, sx, sy, sz, grain, t === 'RoundedBoxGeometry', stamp(255, 2), stamp(0, 2));
}
// The loops stand alone, with nothing but numbers and arrays of numbers around them: the engine makes them fast once and for all.
const _box = new Float64Array(6);
/** u follows U.x over L metres, v follows U.y over H metres ; hx, hy: how far the piece goes. The points from `from` to `to` */
function along(U, V, o, from, to, L, H, hx, hy) { for (let i = from, j = (o + from) * 4, k = from * 2; i < to; i++, j += 4, k += 2) { U[j] = (V[k] - 0.5) * L; U[j + 1] = (V[k + 1] - 0.5) * H; U[j + 2] = hx; U[j + 3] = hy; } }
/** the same, turned: the matter runs along v */
function across(U, V, o, from, to, L, H, hx, hy) { for (let i = from, j = (o + from) * 4, k = from * 2; i < to; i++, j += 4, k += 2) { U[j] = (V[k + 1] - 0.5) * H; U[j + 1] = (V[k] - 0.5) * L; U[j + 2] = hx; U[j + 3] = hy; } }
function bounds(P, o, end) { let x0 = Infinity, y0 = Infinity, z0 = Infinity, x1 = -Infinity, y1 = -Infinity, z1 = -Infinity; for (let i = o * 3, z = end * 3; i < z; i += 3) { const x = P[i], y = P[i + 1], w = P[i + 2]; x0 = Math.min(x0, x); y0 = Math.min(y0, y); z0 = Math.min(z0, w); x1 = Math.max(x1, x); y1 = Math.max(y1, y); z1 = Math.max(z1, w); } _box[0] = x0; _box[1] = y0; _box[2] = z0; _box[3] = x1; _box[4] = y1; _box[5] = z1; }
function faced(P, N, U, o, end, sx, sy, sz, grain) {
  for (let i = o; i + 2 < end; i += 3) { const a = i * 3, ax = Math.abs(N[a] + N[a + 3] + N[a + 6]), ay = Math.abs(N[a + 1] + N[a + 4] + N[a + 7]), az = Math.abs(N[a + 2] + N[a + 5] + N[a + 8]), q = ay > ax * 1.3 && ay > az * 1.3 ? 1 : ax > az ? 0 : 2;
    for (let k = a, j = i * 4; k < a + 9; k += 3, j += 4) { const u = q === 0 ? P[k + 2] * sz : P[k] * sx, v = q === 1 ? P[k + 2] * sz : P[k + 1] * sy; U[j] = grain ? v : u; U[j + 1] = grain ? u : v; U[j + 2] = U[j + 3] = FREE; } }
}
function faces(P, U, T, o, end, sx, sy, sz, grain, round, soft, hard) {
  const cx = (_box[0] + _box[3]) / 2, cy = (_box[1] + _box[4]) / 2, cz = (_box[2] + _box[5]) / 2, hx = (_box[3] - _box[0]) / 2 * sx, hy = (_box[4] - _box[1]) / 2 * sy, hz = (_box[5] - _box[2]) / 2 * sz, edge = round ? soft : hard;
  for (let i = o; i + 2 < end; i += 3) {
    const a = i * 3, tx = P[a + 3] - P[a], ty = P[a + 4] - P[a + 1], tz = P[a + 5] - P[a + 2], ux = P[a + 6] - P[a], uy = P[a + 7] - P[a + 1], uz = P[a + 8] - P[a + 2]; let nx = ty * uz - tz * uy, ny = tz * ux - tx * uz, nz = tx * uy - ty * ux, l = Math.sqrt(nx * nx + ny * ny + nz * nz); if (l > 1e-12) { l = 1 / l; nx *= l; ny *= l; nz *= l; } else { nx = 0; ny = 1; nz = 0; }
    const ax = Math.abs(nx), ay = Math.abs(ny), az = Math.abs(nz), M = Math.max(ax, ay, az);
    if (M > 0.97 || (round && M < 0.999)) { const q = M === ay ? 1 : M === ax ? 0 : 2, hu = q === 0 ? hz : hx, hv = q === 1 ? hz : hy, turn = (grain || q === 1) && hv > hu; for (let k = a, j = i * 4; k < a + 9; k += 3, j += 4) { const x = (P[k] - cx) * sx, y = (P[k + 1] - cy) * sy, w = (P[k + 2] - cz) * sz, u = q === 0 ? w : x, v = q === 1 ? w : y; if (turn) { U[j] = v; U[j + 1] = u; U[j + 2] = hv; U[j + 3] = hu; } else { U[j] = u; U[j + 1] = v; U[j + 2] = hu; U[j + 3] = hv; } } T[i] = T[i + 1] = T[i + 2] = edge; continue; }
    nx /= sx; ny /= sy; nz /= sz; l = 1 / (Math.sqrt(nx * nx + ny * ny + nz * nz) || 1); nx *= l; ny *= l; nz *= l; // a slope: one axis level, the other up the slope
    let px = nz - 0 * ny, py = 0 * nx - 0 * nz, pz = 0 * ny - nx; l = 1 / (Math.sqrt(px * px + py * py + pz * pz) || 1); px *= l; py *= l; pz *= l; if (!(px * px + py * py + pz * pz > 0.5)) { px = 1; py = pz = 0; } const qx = ny * pz - nz * py, qy = nz * px - nx * pz, qz = nx * py - ny * px;
    for (let k = a, j = i * 4; k < a + 9; k += 3, j += 4) { const x = (P[k] - cx) * sx, y = (P[k + 1] - cy) * sy, w = (P[k + 2] - cz) * sz, u = x * px + y * py + w * pz, v = x * qx + y * qy + w * qz; U[j] = grain ? v : u; U[j + 1] = grain ? u : v; U[j + 2] = U[j + 3] = FREE; }
  }
}
const plainly = a => { if (!a) return null; if (!a.isInterleavedBufferAttribute && !a.normalized && a.array instanceof Float32Array) return a.array; const w = a.itemSize, r = new Float32Array(a.count * w); for (let i = 0; i < r.length; i++) r[i] = a.getComponent(i / w | 0, i % w); return r; };
/** the same for a geometry `g` whose corners are not shared: { S, U } */
export function annotate(src, g, m, kind, seed) {
  const { position, normal, uv } = g.attributes, n = position.count, S = new Uint8Array(n * 4), U = new Float32Array(n * 4); settle(src, plainly(position), plainly(normal), ROUND.has(src.type) ? plainly(uv) : null, 0, n, m, kind, seed, S, U, g.boundingBox); return { S, U };
}
/** a tube told along and around: matters with a grain follow it, the others wrap it upright */
export const lay = (aU, kind) => { if (GRAIN.has(kind)) return aU; const U = aU.slice(); for (let i = 0; i < U.length; i += 4) { U[i] = aU[i + 1]; U[i + 1] = aU[i]; } return U; };
export function writeSurface(g, a) { g.setAttribute('aS', new THREE.BufferAttribute(a.S, 4)); g.setAttribute('aU', new THREE.BufferAttribute(a.U, 4)); return g; }
/** gives any single geometry its coordinates (used for props made of one mesh) */
export function dress(geo, like = KIND.plain) { // `like` only orients the grain: the matter itself is told by the material
  const kind = like;
  if (geo.userData.dressed || !geo.attributes.position || geo.attributes.aS || geo.attributes.position.count > 6000) return geo; geo.userData.dressed = true;
  if (geo.index && !/Sphere|Torus|Tube|Cylinder|Cone|Lathe|Capsule|Circle|Ring/.test(geo.type)) { // faces must not share their corners
    if (geo.type !== 'BoxGeometry' && geo.type !== 'PlaneGeometry') return geo; const P = geo.attributes.position, N = geo.attributes.normal, n = P.count, p = geo.parameters, S = new Uint8Array(n * 4), U = new Float32Array(n * 4); geo.computeBoundingBox(); const B = geo.boundingBox, C = B.getCenter(_a), H = B.getSize(_b).multiplyScalar(0.5); void p;
    for (let i = 0; i < n; i++) { const q = Math.abs(N.getY(i)) > 0.7 ? 1 : Math.abs(N.getX(i)) > 0.7 ? 0 : 2, x = P.getX(i) - C.x, y = P.getY(i) - C.y, z = P.getZ(i) - C.z, r = q === 1 ? [x, z, H.x, H.z] : q === 0 ? [z, y, H.z, H.y] : [x, y, H.x, H.y]; U.set(GRAIN.has(kind) && r[3] > r[2] ? [r[1], r[0], r[3], r[2]] : r, i * 4); S.set([0, 77, 0, 2], i * 4); } return writeSurface(geo, { S, U });
  }
  const ni = geo.index ? null : geo; if (ni) { const a = annotate(geo, geo, null, kind, 77); for (let i = 0; i < a.S.length; i += 4) a.S[i] = 0; return writeSurface(geo, a); }
  const flat = geo.toNonIndexed(), a = annotate(geo, flat, null, kind, 77), idx = geo.index, n = geo.attributes.position.count, S = new Uint8Array(n * 4), U = new Float32Array(n * 4); for (let i = 0; i < idx.count; i++) { const v = idx.getX(i); for (let k = 0; k < 4; k++) { S[v * 4 + k] = k ? a.S[i * 4 + k] : 0; U[v * 4 + k] = a.U[i * 4 + k]; } } return writeSurface(geo, { S, U });
}

// ---------- the noise tile: R soft clouds, G fine grain, B cells (distance to the cracks), A fibres running along u ----------
let tile = null;
export function noiseTile() {
  if (tile) return tile; const N = 256, D = new Uint8Array(N * N * 4), F = new Float32Array(N * N * 4);
  const lat = (px, py, seed) => { const R = rng(seed), v = new Float32Array(px * py); for (let i = 0; i < v.length; i++) v[i] = R(); return (x, y) => { x *= px / N; y *= py / N; const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, u = f * f * (3 - 2 * f), w = g * g * (3 - 2 * g), a = i % px, b = (i + 1) % px, c = (j % py) * px, d = ((j + 1) % py) * px; return (v[c + a] * (1 - u) + v[c + b] * u) * (1 - w) + (v[d + a] * (1 - u) + v[d + b] * u) * w; }; };
  const cl = [[4, 1], [8, 0.55], [16, 0.32], [32, 0.18], [64, 0.1]].map(([p, a], i) => [lat(p, p, 11 + i), a]), gr = [lat(64, 64, 31), lat(128, 128, 32), lat(256, 256, 33)], fb = [lat(3, 24, 41), lat(6, 64, 42), lat(12, 128, 43), lat(5, 11, 44)];
  const Q = 9, R = rng(7), pt = []; for (let i = 0; i < Q * Q; i++) pt.push([(i % Q + 0.12 + R() * 0.76) * N / Q, ((i / Q | 0) + 0.12 + R() * 0.76) * N / Q]);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const o = (y * N + x) * 4; let s = 0; for (const [f, a] of cl) s += f(x, y) * a; F[o] = s; F[o + 1] = gr[0](x, y) * 0.5 + gr[1](x, y) * 0.7 + gr[2](x, y) * 0.6; F[o + 3] = fb[0](x, y) * 0.8 + fb[1](x, y) * 0.8 + fb[2](x, y) * 0.6 + fb[3](x, y) * 0.35;
    let d1 = 1e9, d2 = 1e9; const ci = Math.floor(x * Q / N), cj = Math.floor(y * Q / N); for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const q = pt[((cj + j + Q) % Q) * Q + (ci + i + Q) % Q], dx = q[0] + (ci + i < 0 ? -N : ci + i >= Q ? N : 0) - x, dy = q[1] + (cj + j < 0 ? -N : cj + j >= Q ? N : 0) - y, d = Math.hypot(dx, dy); if (d < d1) { d2 = d1; d1 = d; } else if (d < d2) d2 = d; } F[o + 2] = Math.min(1, (d2 - d1) / 16);
  }
  for (let c = 0; c < 4; c++) { let a = 1e9, b = -1e9; for (let i = c; i < F.length; i += 4) { a = Math.min(a, F[i]); b = Math.max(b, F[i]); } const k = c === 2 ? 0 : 0.06; for (let i = c; i < F.length; i += 4) D[i] = Math.max(0, Math.min(255, ((F[i] - a) / (b - a) * (1 + 2 * k) - k) * 255)); }
  tile = new THREE.DataTexture(D, N, N, THREE.RGBAFormat, THREE.UnsignedByteType); tile.wrapS = tile.wrapT = THREE.RepeatWrapping; tile.magFilter = THREE.LinearFilter; tile.minFilter = THREE.LinearMipmapLinearFilter; tile.generateMipmaps = true; tile.anisotropy = 4; tile.needsUpdate = true; return tile;
}

// ---------- quality ----------
let LEVEL = 2, source = null, timer = 0; const seen = new Set(), RANK = { low: 0, medium: 1, high: 2 };
/** get() tells the quality level of the moment: a change recompiles the surfaces once */
export function followQuality(get) { source = get; check(); clearInterval(timer); timer = setInterval(check, 600); }
export const surfaceLevel = () => LEVEL;
function check() { const q = RANK[source?.()] ?? LEVEL; if (q === LEVEL) return; LEVEL = q; for (const r of seen) { const m = r.deref(); if (m) m.needsUpdate = true; else seen.delete(r); } }
/** at once, instead of at the next look */
export { check as followNow };
const uTile = { get value() { check(); return noiseTile(); } };

// ---------- shader ----------
const VPARS = 'attribute vec4 aS; attribute vec4 aU;\nflat varying vec4 vSid; varying vec4 vSu; varying vec4 vSn;';
const FPARS = q => /* glsl */`
#define SQ ${q}
${MATTER_GLSL}
uniform sampler2D uSurfN; uniform vec2 uSid;
flat varying vec4 vSid; varying vec4 vSu; varying vec4 vSn;
float sSpec = 0.0, sPow = 24.0, sWrap = 0.0, sSky = 0.0, sMetal = 0.0, sCalm = 0.0; vec3 sSss = vec3(0.0);
vec3 sMild(vec3 c){ return mix(c, vec3(dot(c, vec3(0.2126, 0.7152, 0.0722))), sCalm); } // the same light with less colour in it
/** a thin line w metres wide at a distance d from its middle: it never shimmers, seen from far away it only grows fainter */
float sLine(float d, float w, float px){ return (1.0 - smoothstep(-px * 0.5, px, abs(d) - w * 0.5)) * min(1.0, w / px); }
vec3 sH(vec2 p){ vec3 q = fract(vec3(p.xyx) * vec3(0.1031, 0.1030, 0.0973)); q += dot(q, q.yxz + 33.33); return fract((q.xxy + q.yzz) * q.zyx); } // three numbers for one stone
#if SQ > 0
#define sMat(L, uv, a, b) matG(L, uv, a, b)
#else
Mat sMat(float L, vec2 uv, vec2 a, vec2 b){ vec4 t = textureGrad(uMA, vec3(uv, L), a, b); return Mat(t.rgb*t.rgb, vec2(0.0), 0.9, 1.0, t.a); }
#endif`;
// light response: soft wrap for thin or living matter, a highlight that follows the shadows
const LIGHT = /* glsl */`
#ifdef LAMBERT
void RE_Direct_Surface( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in LambertMaterial material, inout ReflectedLight reflectedLight ) {
  float nl = dot( geometryNormal, directLight.direction ); vec3 lit = sMild( directLight.color ), irr = saturate( ( nl + sWrap ) / ( 1.0 + sWrap ) ) * lit;
  reflectedLight.directDiffuse += irr * BRDF_Lambert( material.diffuseColor ) + sSss * lit * smoothstep( -0.45, 0.15, nl ) * smoothstep( 0.65, 0.05, nl ) * 0.3183;
  if ( sSpec > 0.0 ) { vec3 hv = directLight.direction + geometryViewDir; float nh = saturate( dot( geometryNormal, hv * inversesqrt( max( dot( hv, hv ), 1e-6 ) ) ) ); reflectedLight.directSpecular += directLight.color * mix( vec3( 1.0 ), material.diffuseColor * 1.8, sMetal ) * ( pow( max( nh, 1e-4 ), sPow ) * sSpec * ( sPow + 8.0 ) * 0.0125 * saturate( nl * 5.0 ) ); }
}
#undef RE_Direct
#define RE_Direct RE_Direct_Surface
#endif`;
const MAIN = /* glsl */`
{
  float kind = uSid.x < -0.5 ? -uSid.x : vSid.x > 0.5 ? vSid.x : uSid.x, seed = vSid.y; bool own = vSid.w > 1.5;
  #ifdef FLAT_SHADED
  if (vSid.z > 0.5 || uSid.y > 0.5) { float sl = dot(vSn.xyz, vSn.xyz); if (sl > 1e-5) { vec3 sn = vSn.xyz * inversesqrt(sl); if (dot(sn, normal) < 0.0) sn = -sn; normal = normalize(mix(normal, sn, uSid.y > 0.5 ? 1.0 : 0.94)); } }
  #endif
  if (own && kind > 0.5) {
    vec2 U = vSu.xy, dx = dFdx(U), dy = dFdy(U); float px = sqrt(max(max(dot(dx, dx), dot(dy, dy)), 1e-12)); // metres per pixel: every detail fades out before it can shimmer
    float mid = 1.0 - smoothstep(0.03, 0.12, px); vec3 col = diffuseColor.rgb; float h1 = fract(seed * 0.6180), h2 = fract(seed * 0.3819 + 0.31);
    // distance to the edge of the piece, and which way it lies
    float e; vec2 en, H = abs(vSu.zw); if (vSu.z < 0.0) { float r = length(U); e = H.x - r; en = U / max(r, 1e-4); } else { vec2 d = H - abs(U); if (vSid.w > 2.5) { if (vSid.w < 3.5) d.x = 1000.0; else d.y = 1000.0; } if (d.x < d.y) { e = d.x; en = vec2(U.x < 0.0 ? -1.0 : 1.0, 0.0); } else { e = d.y; en = vec2(0.0, U.y < 0.0 ? -1.0 : 1.0); } }
    float small = min(H.x, H.y), bw = clamp(small * 0.16, 0.004, 0.03), up = inverseTransformDirection(normal, viewMatrix).y; vec2 push = vec2(0.0);
    bool stone = kind < 1.5, wood = kind > 1.5 && kind < 2.5, plaster = kind > 2.5 && kind < 3.5, slate = kind > 3.5 && kind < 4.5, brass = kind > 4.5 && kind < 5.5, iron = kind > 5.5 && kind < 6.5, cloth = kind > 6.5 && kind < 7.5, leaf = kind > 8.5 && kind < 9.5, skin = kind > 10.5 && kind < 11.5, hair = kind > 11.5 && kind < 12.5, leather = kind > 12.5 && kind < 13.5, straw = kind > 13.5 && kind < 14.5, rope = kind > 14.5 && kind < 15.5, flag = kind > 15.5 && kind < 16.5, metal = kind > 17.5 && kind < 18.5, plaza = kind > 18.5 && kind < 19.5, brick = kind > 19.5 && kind < 20.5, ashlar = kind > 20.5 && kind < 21.5, bark = kind > 21.5 && kind < 22.5, moss = kind > 22.5 && kind < 23.5, metals = brass || iron || metal;
    if (stone && small > 0.8 && H.y < 900.0) ashlar = true; // a tall wall of stone is a wall of blocks
    #if SQ > 0
      vec4 A = texture(uSurfN, U * 0.11 + vec2(h1 * 7.0, h2 * 5.0));
    #else
      vec4 A = vec4(0.5);
    #endif
    // which painted matter, and at which scale it lies on the piece
    float L = M_plaster, amount = 1.0, bump = 1.0; vec2 sc = vec2(1.0 / TILE_plaster), of = vec2(h1 * 7.0, h2 * 5.0); sWrap = 0.0;
    if (ashlar) { L = M_ashlar; sc = vec2(1.0 / TILE_ashlar); } else if (stone || flag) { L = M_slab; sc = vec2(1.0 / TILE_slab); } else if (brick) { L = M_brick; sc = vec2(1.0 / TILE_brick); } else if (slate) { L = M_shingle; sc = vec2(1.0 / TILE_shingle); }
    else if (wood) { L = M_oak; sc = vec2(0.55, 1.0) / TILE_oak; } else if (metals) { L = M_metal; sc = vec2(1.0 / TILE_metal); amount = 0.65; } else if (cloth) { L = M_weave; sc = vec2(1.0 / TILE_weave); amount = 0.8; } else if (leather) { L = M_slab; sc = vec2(2.2 / TILE_slab); amount = 0.6; bump = 0.5; }
    else if (bark) { L = M_bark; sc = vec2(1.0 / TILE_bark); } else if (moss || leaf) { L = M_moss; sc = vec2(1.0 / TILE_moss); amount = leaf ? 0.7 : 1.0; } else if (straw || hair) { L = M_oak; sc = vec2(0.8, 4.0) / TILE_oak; amount = 0.8; bump = 0.6; } else if (!plaster) { amount = 0.4; bump = 0.4; }
    if (skin || rope || plaza || (kind > 9.5 && kind < 10.5)) amount = 0.0;
    Mat m = Mat(vec3(1.0), vec2(0.0), 0.9, 1.0, 0.5);
    if (amount > 0.0) { m = sMat(L, U * sc + of, dx * sc, dy * sc); col *= mix(vec3(1.0), m.c / matFar(L), amount); push += m.n * bump; }
    col *= 0.94 + 0.12 * h1; col *= 1.0 + (texture2D(tNoise, vWP.xz * 0.043 + vWP.y * vec2(0.061, 0.037)).r - 0.5) * (skin || cloth || hair ? 0.0 : 0.34); // the same stone is never twice the same grey
    float gl = 1.0 - m.r; sSpec = 0.13; sPow = exp2(2.0 + 7.0 * gl);
    if (plaza) { // worn paving, moss in the joints, the meadow that comes back over the rim. Its pattern is told by the piece (see PAVING)
      float style = vSid.z, d = max(length(U), 1e-3), R = H.x, n = 1.0, ring = 0.0, er, et, joint = 1.0, grain = M_slab, gs = 1.0 / TILE_slab; vec2 rq = U / d, tq = vec2(-rq.y, rq.x), ax = rq, ay = tq, turn = vec2(1.0, 0.0); vec3 q, q2; float pr = length(vec2(dot(dx, rq), dot(dy, rq))) + 1e-4, pt = length(vec2(dot(dx, tq), dot(dy, tq))) + 1e-4; // metres per pixel along the radius and along the ring: seen at a low angle the two are very different
      #define RB(i) ((i) + 0.16 * sin((i) * 2.7))
      #define JB(q) ((q) + 0.5 * (sH(vec2(mod(q, n), ring)).x - 0.5))
      if (style < 0.5) { // rings round one great stone
        float kk = (d - 1.25) / 0.94; ring = floor(kk); if (kk < RB(ring)) ring -= 1.0; else if (kk >= RB(ring + 1.0)) ring += 1.0; ring = max(ring, -1.0); float r0 = ring < 0.0 ? -9.0 : 1.25 + 0.94 * RB(ring), r1 = 1.25 + 0.94 * RB(ring + 1.0);
        n = floor(6.2831853 * max(r0, 0.0) / 1.42 + 1.5); float x = (atan(U.y, U.x) / 6.2831853 + 0.5 + sH(vec2(ring, 3.0)).x) * n, j = floor(x); if (x < JB(j)) j -= 1.0; else if (x >= JB(j + 1.0)) j += 1.0; float a0 = JB(j), a1 = JB(j + 1.0); j = mod(j, n);
        q = sH(vec2(j + 31.0, ring + 9.0)); q2 = sH(vec2(j + 7.0, ring + 50.0)); er = min(d - r0, r1 - d); et = ring < 0.0 ? 9.0 : min(x - a0, a1 - x) / n * 6.2831853 * d; ax *= d - r0 < r1 - d ? -1.0 : 1.0; ay *= x - a0 < a1 - x ? -1.0 : 1.0; turn = vec2(cos(q.x * 6.2831853), sin(q.x * 6.2831853));
      } else if (style < 1.5 || (style > 2.5 && style < 3.5)) { // rows: great slabs, or the boards of a deck
        bool deck = style > 1.5; float w = deck ? 0.27 : 1.12, l = deck ? 3.4 : 1.75; ring = floor(U.y / w); n = 97.0; float x = U.x / l + sH(vec2(ring, 3.0)).x * 7.0 + 40.0, j = floor(x); if (x < JB(j)) j -= 1.0; else if (x >= JB(j + 1.0)) j += 1.0; float a0 = JB(j), a1 = JB(j + 1.0), y = U.y / w - ring;
        q = sH(vec2(j + 31.0, ring + 9.0)); q2 = sH(vec2(j + 7.0, ring + 50.0)); er = min(y, 1.0 - y) * w; et = min(x - a0, a1 - x) * l; ax = vec2(0.0, y < 0.5 ? -1.0 : 1.0); ay = vec2(x - a0 < a1 - x ? -1.0 : 1.0, 0.0); pr = length(vec2(dx.y, dy.y)) + 1e-4; pt = length(vec2(dx.x, dy.x)) + 1e-4; if (deck) { grain = M_oak; gs = 1.0 / TILE_oak; joint = 0.25; } else if (q.x > 0.5) turn = vec2(-1.0, 0.0);
      } else if (style < 2.5) { // bricks laid in herringbone
        const float w = 0.24; vec2 p = U / w, i = floor(p), f = p - i, z = vec2(2.0, 1.0); float k = mod(i.x - i.y, 4.0); if (k > 0.5 && k < 1.5) { i.x -= 1.0; f.x += 1.0; } else if (k > 1.5) { z = vec2(1.0, 2.0); if (k < 2.5) { i.y -= 1.0; f.y += 1.0; } }
        q = sH(i + 57.0); q2 = sH(i + 150.0); er = min(f.y, z.y - f.y) * w; et = min(f.x, z.x - f.x) * w; ax = vec2(0.0, f.y < z.y * 0.5 ? -1.0 : 1.0); ay = vec2(f.x < z.x * 0.5 ? -1.0 : 1.0, 0.0); pr = length(vec2(dx.y, dy.y)) + 1e-4; pt = length(vec2(dx.x, dy.x)) + 1e-4; joint = 0.4;
      } else { q = vec3(0.5); q2 = vec3(0.5); er = et = 9.0; grain = M_sand; gs = 1.0 / TILE_sand; } // gravel, raked in rings
      mat2 rot = mat2(turn.x, turn.y, -turn.y, turn.x); m = sMat(grain, rot * U * gs + q2.xy, rot * dx * gs, rot * dy * gs); push = m.n * rot + (q2.yz - 0.5) * 0.075 * joint;
      if (style > 3.5) { float k = 1.0 - smoothstep(0.02, 0.09, pr), a = d / 0.17 + (A.r - 0.5) * 0.5, s0 = sin(a * 6.2831853); push = m.n * 0.6 + rq * s0 * 0.42 * k; col *= 1.0 - 0.16 * k * smoothstep(0.2, 1.0, cos(a * 6.2831853)); m.n = vec2(0.0); }
      float ir = ((A.g - 0.5) * 0.035 + (m.h - 0.5) * 0.03) * joint, jw = 0.030 * mix(0.45, 1.0, joint); er += ir; et += ir;
      float jr = 1.0 - (1.0 - smoothstep(jw * 0.33 - pr * 0.5, jw + pr * 0.6, er)) * min(1.0, jw * 1.5 / pr), jt = 1.0 - (1.0 - smoothstep(jw * 0.33 - pt * 0.5, jw + pt * 0.6, et)) * min(1.0, jw * 1.5 / pt), on = jr * jt;
      push += (ax * smoothstep(0.10 * joint, 0.0, er) + ay * smoothstep(0.10 * joint, 0.0, et)) * 0.5 * mid;
      col *= m.c / matFar(grain) * mix(style > 1.5 && style < 2.5 ? 0.70 : 0.84, style > 1.5 && style < 2.5 ? 1.25 : 1.10, q.y); col = mix(col, col * vec3(1.08, 0.95, 0.80), step(0.78, q.z) * 0.6); col = mix(col, col * vec3(0.86, 0.90, 0.95), step(q.z, 0.16) * 0.6);
      float ln = style > 2.5 ? 0.0 : sLine(d - R * 0.36, 0.055, length(vec2(dot(dx, rq), dot(dy, rq))) + 1e-4); // one ring of bronze goes round the lesson
      #if SQ > 0
      { float wild = d - (R - 1.3) + (A.r - 0.5) * 3.2 + (A.g - 0.5) * 1.0; if (on < 0.995 || wild > -1.2) { bool lawn = wild > 0.0; float lay = lawn ? M_grass : M_moss, tl = lawn ? TILE_grass : TILE_moss; vec2 mu = U / tl; Mat z = matG(lay, mu, dx / tl, dy / tl); vec3 green = z.c * vec3(0.92, 0.88, 0.80); if (lawn) { float v = floor(H.y + 0.5); green = vec3(floor(v / 4096.0), floor(mod(v, 4096.0) / 64.0), mod(v, 64.0)) / 63.0; green *= green * z.c / matFar(lay) * (0.68 + 0.42 * A.b); } float gro = clamp(smoothstep(0.0, 1.5, wild) * 1.3 - (m.h - 0.5) * 0.5 + (1.0 - on) * step(-1.2, wild) * 0.5, 0.0, 1.0); vec3 soil = mix(vec3(0.115, 0.090, 0.062), z.c * 0.85, smoothstep(0.38, 0.62, A.r + (z.h - 0.5) * 0.2)); col = mix(soil, col, on); push = mix(z.n * 0.7, push, on); gro = smoothstep(0.45, 0.62, gro); col = mix(col, green, gro); push = mix(push, z.n, gro); m.o = mix(z.o, m.o, on); ln *= 1.0 - gro; on *= 1.0 - gro; } }
      #else
        col *= mix(0.55, 1.0, on);
      #endif
      col = mix(col, vec3(0.36, 0.25, 0.115) * (0.8 + 0.4 * m.h), ln); sMetal = ln * 0.9; gl = (1.0 - m.r) * on; sSpec = 0.13 * on + ln * 1.6; sPow = exp2(2.0 + 7.0 * gl); sSky = 0.10 * gl + 0.4 * ln; bw = 0.0; e = 1.0;
    } else if (metals) { // iron rusts, bronze turns green, hands polish what stands out
      float low = smoothstep(0.50, 0.22, m.h + (A.r - 0.5) * 0.55); sMetal = 0.92; bw = clamp(small * 0.45, 0.004, 0.05);
      if (iron) { col = mix(col, vec3(0.125, 0.062, 0.034) * (0.7 + 0.6 * A.g), low * 0.70); sMetal = 0.70 * (1.0 - low); } else if (brass) { col = mix(col, vec3(0.135, 0.185, 0.130) * (0.8 + 0.4 * A.g), low * 0.45); sMetal *= 1.0 - low * 0.6; }
      gl *= 1.0 - low * 0.6; sSpec = mix(0.13, 1.7, sMetal); sPow = exp2(2.0 + 6.0 * gl); sSky = mix(0.08, 0.80, sMetal) * (0.30 + 0.8 * gl);
    } else if (cloth) { vec3 b0 = col; col *= 0.94 + 0.12 * A.r; sWrap = 0.24; sSss = b0 * 0.10; sSpec = 0.03; }
    else if (leaf) { sWrap = 0.30; sSss = col * vec3(0.26, 0.30, 0.12); sSpec = 0.05; }
    else if (skin) { col *= 1.02 + 0.04 * A.r; col += (vec3(0.30, 0.17, 0.12) - col) * 0.35 * smoothstep(0.30, 0.0, col.g); sWrap = 0.42; sSss = col * vec3(0.40, 0.21, 0.16); sSpec = 0.10; sPow = 14.0; sCalm = 0.6; } // an orange sun on a warm skin gives a brick: faces take the light of the evening, not all its colour
    else if (hair || straw) { sSpec = 0.20; sPow = 14.0; sWrap = 0.18; }
    else if (leather) { sSpec = 0.22; sPow = 16.0; }
    else if (rope) { float sp = fract((U.x * 0.9 + U.y * 1.6) / 0.06), f = 1.0 - smoothstep(0.012, 0.045, px); col *= mix(0.85, 0.50 + 0.62 * sin(sp * 3.1416), f); push += vec2(0.9, 1.6) * cos(sp * 3.1416) * 0.28 * f; sSpec = 0.03; }
    else if (kind > 9.5 && kind < 10.5) { col *= 0.92 + 0.16 * A.r; sSpec = 0.6; sPow = 50.0; sSky = 0.4; } // cut stone: light travels inside
    else if (moss || bark) sSpec = 0.04;
    else { // walls: rain draws grey lines below the ledges, earth splashes the foot, moss sits where nothing dries
      float wall = 1.0 - smoothstep(0.35, 0.75, abs(up));
      #if SQ > 0
      if (!wood && small > 0.25) { float t = texture(uSurfN, vec2(U.x * 0.42 + h1, U.y * 0.025)).r, top = vSu.w < 900.0 ? H.y - U.y : 9.0, foot = vSu.w < 900.0 ? H.y + U.y : 9.0; col *= 1.0 - wall * (0.10 + 0.24 * exp(-max(top, 0.0) * 0.9)) * smoothstep(0.46, 0.72, t); col = mix(col, col * vec3(0.62, 0.60, 0.50), wall * smoothstep(0.75, 0.0, foot + (A.g - 0.5) * 0.5) * 0.75); }
      #endif
      if (flag || stone) sSky = 0.10 * gl; if (brick || ashlar) bw = 0.0;
    }
    // edges are never perfect: chipped stone, rounded oak, bare metal
    if (bw > 0.0 && !skin && !hair && !leaf && !rope && !moss) {
      float aa = 1.0 - smoothstep(bw * 0.7, bw * 3.2, px), ed = e + (m.h - 0.5) * bw * (metals ? 0.4 : 1.8), b1 = smoothstep(bw * 0.9, bw * 0.2, ed) * aa, b2 = smoothstep(bw * 1.4, 0.0, ed) * aa;
      col = mix(col, col * (metals ? 1.35 : cloth ? 1.04 : 1.16) + 0.004, b1 * 0.7); push += en * b2 * (cloth ? 0.0 : 0.6);
    }
    col *= mix(1.0, m.o, 0.8);
    diffuseColor.rgb = max(col, vec3(0.0));
    #if SQ > 0
    { // bend the normal: bevels, joints and grain catch the light
      vec3 q0 = dFdx(-vViewPosition), q1 = dFdy(-vViewPosition), a1 = cross(q1, normal), a0 = cross(normal, q0), T = a1 * dx.x + a0 * dy.x, Bt = a1 * dx.y + a0 * dy.y; float det = max(dot(T, T), dot(Bt, Bt));
      if (det > 1e-20) {
        det = inversesqrt(det); vec3 nn = normal + (T * push.x + Bt * push.y) * det;
        float nl2 = dot(nn, nn); if (nl2 > 1e-6) normal = nn * inversesqrt(nl2);
      }
    }
    #endif
  }
}`;
const TAIL = q => q > 0 ? /* glsl */`
#ifdef LAMBERT
totalEmissiveRadiance += min(reflectedLight.directSpecular, vec3(3.0));
#endif
#if SQ > 1
if (sSky > 0.0) { // polished things mirror the sky of the moment
  vec3 rv = normalize(vWP - cameraPosition), rn = inverseTransformDirection(normal, viewMatrix), rr = reflect(rv, rn); float fz = 1.0 - saturate(-dot(rv, rn)), hz = smoothstep(-0.25, 0.12, rr.y);
  vec3 sk = skyBase(normalize(vec3(rr.x, abs(rr.y) + 0.02, rr.z))) * mix(vec3(0.26, 0.25, 0.25), vec3(1.0), hz);
  totalEmissiveRadiance += sk * mix(vec3(1.0), diffuseColor.rgb * 1.7, sMetal) * sSky * (mix(0.10, 0.55, sMetal) + 0.65 * fz * fz * fz);
}
#endif` : '';

/**
 * Adds the finish to a lit built-in material that already went through patch(). kind: matter of the meshes whose geometry says nothing, force: of all of them.
 * soft: use the smooth normals of the geometry even if the material is flat shaded.
 */
export function surface(mat, { kind = 0, soft = false, force = false } = {}) {
  const first = mat.onBeforeCompile, key0 = mat.customProgramCacheKey, sid = { value: new THREE.Vector2(force ? -kind : kind, soft ? 1 : 0) }; mat.userData.kind = kind; mat.userData.surface = sid; seen.add(new WeakRef(mat));
  mat.onBeforeCompile = (sh, r) => {
    first?.call(mat, sh, r); const q = LEVEL; sh.uniforms.uSurfN = uTile; sh.uniforms.uSid = sid; Object.assign(sh.uniforms, matter);
    sh.vertexShader = sh.vertexShader.replace('#include <color_pars_vertex>', `#include <color_pars_vertex>\n${VPARS}`).replace('#include <normal_vertex>', '#include <normal_vertex>\n vSid = aS; vSu = aU; vSn = vec4(transformedNormal, position.y);');
    let f = sh.fragmentShader.replace('#include <color_pars_fragment>', `#include <color_pars_fragment>\n${FPARS(q)}`).replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>\n${MAIN}`);
    if (f.includes('#include <lights_lambert_pars_fragment>')) f = f.replace('#include <lights_lambert_pars_fragment>', `#include <lights_lambert_pars_fragment>\n${LIGHT}`);
    if (f.includes('vec3 skyBase') && f.includes('vWP')) f = f.replace('#include <lights_fragment_end>', `#if defined( RE_IndirectDiffuse )\n if (sCalm > 0.0) irradiance = sMild(irradiance);\n#endif\n#include <lights_fragment_end>\n${TAIL(q)}`); sh.fragmentShader = f;
  };
  mat.customProgramCacheKey = () => `${key0 ? key0.call(mat) : ''}|surf${LEVEL}`;
  return mat;
}
