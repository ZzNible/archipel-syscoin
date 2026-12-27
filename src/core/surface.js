// Matter: every lit surface of the game gets a painterly, procedural finish (stone, wood, brass, cloth...).
// Nothing is loaded: one small noise tile is computed at start-up, then a single shader chunk does the rest.
//  - Builder pieces carry two extra attributes: aS (kind, seed, softness, mode) and aU (metres along / across the piece, half sizes)
//  - kinds are guessed from the colour and the shape of the piece, or given explicitly
//  - quality: 0 = tints and joints without any texture read, 1 = one read, 2 = relief and reflections too
import * as THREE from 'three';
import { rng } from './noise.js';

export const KIND = { none: 0, stone: 1, wood: 2, plaster: 3, tile: 4, brass: 5, iron: 6, cloth: 7, paper: 8, leaf: 9, crystal: 10, skin: 11, hair: 12, leather: 13, straw: 14, rope: 15, floor: 16, plain: 17, metal: 18 };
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
const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _d = new THREE.Vector3(), _n = new THREE.Vector3(), _t = new THREE.Vector3(), _u = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0), TAU = Math.PI * 2;
const FREE = 1000; // "no edge on this side"
/**
 * Computes the two attributes of a piece. `src`: the primitive as created (type, parameters, groups), `g`: the same, not indexed, before it is moved by m.
 * Modes (aS.w): 2 rectangle, 3 wraps around u, 4 wraps around v.
 */
export function annotate(src, g, m, kind, seed) {
  const P = g.attributes.position, n = P.count, S = new Uint8Array(n * 4), U = new Float32Array(n * 4), uv = g.attributes.uv, p = src.parameters || {}, t = src.type, grain = GRAIN.has(kind);
  const e = m?.elements, sx = e ? Math.hypot(e[0], e[1], e[2]) : 1, sy = e ? Math.hypot(e[4], e[5], e[6]) : 1, sz = e ? Math.hypot(e[8], e[9], e[10]) : 1, sc = Math.cbrt(sx * sy * sz) || 1;
  let soft = 0; const put = (i, u, v, hu, hv, mode, k) => { const j = i * 4; U[j] = u; U[j + 1] = v; U[j + 2] = hu; U[j + 3] = hv; S[j] = kind; S[j + 1] = seed; S[j + 2] = k; S[j + 3] = mode; };
  const cyl = t === 'CylinderGeometry' || t === 'ConeGeometry';
  if (cyl && uv) {
    const r1 = p.radiusTop ?? 0, r2 = p.radius ?? p.radiusBottom, h = p.height * sc, N = p.radialSegments, R = Math.max(r1, r2) * sc, facet = 2 * R * Math.sin(Math.PI / N), round = N >= 8 ? facet < 0.72 : N >= 5 && facet < 0.2;
    if (round || N >= 7) {
      soft = round ? 255 : 0; const C = (r1 + r2) * 0.5 * sc * (p.thetaLength ?? TAU), side = src.groups?.[0] ? src.groups[0].count : p.openEnded ? n : n; let gi = src.groups?.length ? src.groups : [{ start: 0, count: side, materialIndex: 0 }];
      for (const q of gi) for (let i = q.start; i < Math.min(n, q.start + q.count); i++) {
        const x = uv.getX(i) - 0.5, y = uv.getY(i) - 0.5;
        if (q.materialIndex === 0) { if (grain) put(i, y * h, x * C, h / 2, C / 2, 4, soft); else put(i, x * C, y * h, C / 2, h / 2, 3, soft); }
        else { const r = (q.materialIndex === 1 ? r1 : r2) * sc; put(i, x * 2 * r, y * 2 * r, -r, -r, 2, 0); }
      }
      return { S, U };
    }
  }
  if (uv && (t === 'SphereGeometry' || t === 'TorusGeometry' || t === 'TubeGeometry' || t === 'LatheGeometry' || t === 'CapsuleGeometry')) {
    let L = 1, H = 1; if (t === 'SphereGeometry') { L = p.radius * (p.phiLength ?? TAU); H = p.radius * (p.thetaLength ?? Math.PI); } else if (t === 'TorusGeometry') { L = p.radius * TAU; H = p.tube * TAU; } else if (t === 'TubeGeometry') { L = (src.userData.len ||= p.path?.getLength?.() || 1); H = p.radius * TAU; } else { const b = src.boundingBox || (src.computeBoundingBox(), src.boundingBox); L = (b.max.x - b.min.x) * Math.PI; H = b.max.y - b.min.y; }
    L *= sc; H *= sc; soft = t === 'SphereGeometry' && p.widthSegments < 6 ? 0 : 255; const sw = t === 'TorusGeometry' || t === 'TubeGeometry' ? false : grain; for (let i = 0; i < n; i++) { const x = (uv.getX(i) - 0.5) * L, y = (uv.getY(i) - 0.5) * H; if (sw) put(i, y, x, FREE, FREE, 2, soft); else put(i, x, y, FREE, FREE, 2, soft); } return { S, U };
  }
  if (uv && (t === 'CircleGeometry' || t === 'RingGeometry')) { const r = (p.radius ?? p.outerRadius) * sc; for (let i = 0; i < n; i++) put(i, (uv.getX(i) - 0.5) * 2 * r, (uv.getY(i) - 0.5) * 2 * r, -r, -r, 2, 0); return { S, U }; }
  // flat faces: along the two natural axes of each face
  if (!g.boundingBox) g.computeBoundingBox(); const B = g.boundingBox, cx = (B.min.x + B.max.x) / 2, cy = (B.min.y + B.max.y) / 2, cz = (B.min.z + B.max.z) / 2, hx = (B.max.x - B.min.x) / 2 * sx, hy = (B.max.y - B.min.y) / 2 * sy, hz = (B.max.z - B.min.z) / 2 * sz; soft = t === 'RoundedBoxGeometry' ? 255 : 0;
  for (let i = 0; i + 2 < n; i += 3) {
    _a.fromBufferAttribute(P, i); _b.fromBufferAttribute(P, i + 1); _d.fromBufferAttribute(P, i + 2); _n.crossVectors(_t.subVectors(_b, _a), _u.subVectors(_d, _a)); const l = _n.length(); if (l > 1e-12) _n.divideScalar(l); else _n.copy(Y);
    const ax = Math.abs(_n.x), ay = Math.abs(_n.y), az = Math.abs(_n.z), M = Math.max(ax, ay, az), curved = soft && M < 0.999;
    if (M > 0.97 || curved) { const q = M === ay ? 1 : M === ax ? 0 : 2; for (let k = 0; k < 3; k++) { const j = i + k, x = (P.getX(j) - cx) * sx, y = (P.getY(j) - cy) * sy, z = (P.getZ(j) - cz) * sz; let u, v, hu, hv; if (q === 1) { u = x; v = z; hu = hx; hv = hz; } else if (q === 0) { u = z; v = y; hu = hz; hv = hy; } else { u = x; v = y; hu = hx; hv = hy; } if ((grain || q === 1) && hv > hu) put(j, v, u, hv, hu, 2, soft); else put(j, u, v, hu, hv, 2, soft); } }
    else { _n.set(_n.x / sx, _n.y / sy, _n.z / sz).normalize(); _t.crossVectors(Y, _n).normalize(); if (!(_t.lengthSq() > 0.5)) _t.set(1, 0, 0); _u.crossVectors(_n, _t); for (let k = 0; k < 3; k++) { const j = i + k; _a.set((P.getX(j) - cx) * sx, (P.getY(j) - cy) * sy, (P.getZ(j) - cz) * sz); const u = _a.dot(_t), v = _a.dot(_u); if (grain) put(j, v, u, FREE, FREE, 2, 0); else put(j, u, v, FREE, FREE, 2, 0); } }
  }
  return { S, U };
}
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
const uTile = { get value() { check(); return noiseTile(); } };

// ---------- shader ----------
const VPARS = 'attribute vec4 aS; attribute vec4 aU;\nflat varying vec4 vSid; varying vec4 vSu; varying vec4 vSn;';
const FPARS = q => /* glsl */`
#define SQ ${q}
uniform sampler2D uSurfN; uniform vec2 uSid;
flat varying vec4 vSid; varying vec4 vSu; varying vec4 vSn;
float sSpec = 0.0, sPow = 24.0, sWrap = 0.0, sSky = 0.0, sMetal = 0.0, sCalm = 0.0; vec3 sSss = vec3(0.0);
vec3 sMild(vec3 c){ return mix(c, vec3(dot(c, vec3(0.2126, 0.7152, 0.0722))), sCalm); } // the same light with less colour in it
float sH1(vec2 p){ vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
/** courses of bricks, planks or tiles that always fit the piece. returns: distance to the joint (m), id of the piece */
vec2 sCourse(vec2 U, vec2 H, vec2 size, float shift, out vec2 toJoint){
  float n = H.y > 500.0 ? 1.0 : max(1.0, floor(2.0 * H.y / size.y + 0.5)), rh = H.y > 500.0 ? size.y : 2.0 * H.y / n, y = (H.y > 500.0 ? U.y : U.y + H.y) / rh, row = floor(y), fy = y - row;
  float m = H.x > 500.0 ? 1.0 : max(1.0, floor(2.0 * H.x / size.x + 0.5)), bw = H.x > 500.0 ? size.x : 2.0 * H.x / m, x = (H.x > 500.0 ? U.x : U.x + H.x) / bw + mod(row, 2.0) * shift, col = floor(x), fx = x - col;
  if (H.x < 500.0 && vSid.w > 2.5) col = mod(col, m);
  vec2 a = vec2(min(fx, 1.0 - fx) * bw, min(fy, 1.0 - fy) * rh); toJoint = a.x < a.y ? vec2(fx < 0.5 ? -1.0 : 1.0, 0.0) : vec2(0.0, fy < 0.5 ? -1.0 : 1.0);
  return vec2(min(a.x, a.y), sH1(vec2(col + 3.0, row * 7.0 + vSid.y)));
}`;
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
    float mid = 1.0 - smoothstep(0.03, 0.12, px), fin = 1.0 - smoothstep(0.007, 0.03, px);
    vec3 col = diffuseColor.rgb, col0 = col; float h1 = fract(seed * 0.6180), h2 = fract(seed * 0.3819 + 0.31);
    // distance to the edge of the piece, and which way it lies
    float e; vec2 en, H = abs(vSu.zw); if (vSu.z < 0.0) { float r = length(U); e = H.x - r; en = U / max(r, 1e-4); } else { vec2 d = H - abs(U); if (vSid.w > 2.5) { if (vSid.w < 3.5) d.x = 1000.0; else d.y = 1000.0; } if (d.x < d.y) { e = d.x; en = vec2(U.x < 0.0 ? -1.0 : 1.0, 0.0); } else { e = d.y; en = vec2(0.0, U.y < 0.0 ? -1.0 : 1.0); } }
    float small = min(H.x, H.y), bw = clamp(small * 0.2, 0.004, 0.05); vec2 push = vec2(0.0); float hgt = 0.0;
    bool stone = kind < 1.5, wood = kind > 1.5 && kind < 2.5, plaster = kind > 2.5 && kind < 3.5, tiles = kind > 3.5 && kind < 4.5, brass = kind > 4.5 && kind < 5.5, iron = kind > 5.5 && kind < 6.5, cloth = kind > 6.5 && kind < 7.5, leaf = kind > 8.5 && kind < 9.5, skin = kind > 10.5 && kind < 11.5, hair = kind > 11.5 && kind < 12.5, leather = kind > 12.5 && kind < 13.5, straw = kind > 13.5 && kind < 14.5, rope = kind > 14.5 && kind < 15.5, flag = kind > 15.5 && kind < 16.5, metal = kind > 17.5;
    #if SQ > 0
      vec2 k1 = wood ? vec2(0.07, 0.62) : brass || iron || metal ? vec2(0.31, 0.43) : cloth ? vec2(0.35) : flag ? vec2(0.12) : vec2(0.19), off = vec2(h1 * 7.0, h2 * 5.0);
      vec4 A = texture(uSurfN, U * k1 + off);
    #else
      vec4 A = vec4(0.5);
    #endif
    #if SQ > 1
      vec4 D = texture(uSurfN, U * (wood ? vec2(0.32, 2.1) : brass || iron || metal ? vec2(0.5, 5.0) : hair || straw ? vec2(0.7, 6.0) : vec2(0.93, 0.87)) + off.yx, stone || plaster ? 1.25 : 0.0); // the grain of stone is read a little softer than it is, so that its relief is never a pixel wide
    #else
      vec4 D = A;
    #endif
    // each piece has its own shade: a little lighter, darker, warmer or cooler than its neighbour
    col *= (0.93 + 0.14 * h1) * mix(vec3(1.05, 1.0, 0.94), vec3(0.96, 0.99, 1.06), h2);
    float foot = 0.0, up = 0.0;
    if (stone || plaster || flag) {
      vec3 wn = inverseTransformDirection(normal, viewMatrix); up = wn.y; foot = (1.0 - smoothstep(-0.1, 1.15 + A.g * 0.7, vSn.w + (A.r - 0.5) * 1.1)) * step(-1.2, vSn.w) * (1.0 - smoothstep(0.35, 0.8, abs(up)));
    }
    if (stone) {
      float gap = 0.0; vec2 jn = vec2(0.0);
      if (vSu.z > 0.0 && abs(up) < 0.8 && min(vSid.w > 2.5 && vSid.w < 3.5 ? H.x * 0.34 : H.x, H.y) > 0.76 && max(H.x, H.y) < 900.0) { // dressed blocks in courses
        vec2 q = sCourse(U + (D.rg - 0.5) * 0.03, H, vec2(1.15, 0.58), 0.5, jn); float w = 0.014 + px; gap = (1.0 - smoothstep(w, w + 0.02 + px, q.x)) * mid; col *= mix(1.0, 0.82 + 0.34 * q.y, 0.4 + 0.6 * mid); col = mix(col, col * vec3(1.09, 0.98, 0.9), step(0.72, q.y) * 0.8); push += jn * smoothstep(0.075, 0.0, q.x) * 0.75 * mid; col *= 1.0 + 0.16 * smoothstep(0.085, 0.03, q.x) * (1.0 - gap) * mid;
      }
      col *= 0.84 + 0.32 * A.r; col = mix(col, col * vec3(1.1, 0.99, 0.88), smoothstep(0.55, 0.85, A.a) * 0.6); col *= 1.0 + (D.g - 0.5) * 0.18 * fin; hgt = (D.r * 0.75 + D.g * 0.2) * 0.028;
      #if SQ > 1
        float crack = smoothstep(0.09, 0.02, D.b) * smoothstep(0.56, 0.74, A.r) * mid; col *= 1.0 - 0.32 * crack; hgt -= crack * 0.02;
      #endif
      col = mix(col, col * vec3(0.34, 0.27, 0.36), gap * 0.85); sSpec = 0.10; sPow = 14.0;
    } else if (flag) { // paving: polished by the steps in the middle, darker and mossy in the corners
      float w = smoothstep(0.32, 0.02, e + (A.r - 0.5) * 0.18); col *= 0.86 + 0.3 * A.r; col *= mix(1.07, 0.84, w * mid); col = mix(col, col * vec3(0.78, 0.94, 0.72), w * smoothstep(0.5, 0.78, A.g + A.r * 0.35) * 0.55 * mid); col *= 1.0 + (D.g - 0.5) * 0.10 * fin; hgt = (D.r * 0.8 + D.g * 0.07) * 0.026; sSpec = 0.22 * (1.0 - w); sPow = 18.0; sSky = 0.10 * (1.0 - w); bw = 0.045;
      #if SQ > 1
        float crack = smoothstep(0.07, 0.015, D.b) * smoothstep(0.6, 0.76, A.r) * mid; col *= 1.0 - 0.34 * crack;
      #endif
    } else if (wood) {
      float gap = 0.0; if (vSu.z > 0.0 && H.y > 0.27) { vec2 jn, q = sCourse(U.yx, H.yx, vec2(0.36, 100.0), 0.0, jn); float w = 0.006 + px * 0.8; gap = (1.0 - smoothstep(w, w + 0.012 + px, q.x)) * mid; col *= mix(1.0, 0.80 + 0.38 * q.y, 0.35 + 0.65 * mid); push += jn.yx * smoothstep(0.045, 0.0, q.x) * 0.7 * mid; }
      float ring = D.a; col *= 0.72 + 0.56 * A.a; col = mix(col, col * vec3(0.62, 0.50, 0.47), smoothstep(0.58, 0.86, ring) * 0.6 * mid); col = mix(col, col * vec3(1.18, 1.1, 0.96), smoothstep(0.42, 0.16, ring) * 0.45 * mid); hgt = -ring * 0.012 * mid;
      col = mix(col, col * vec3(0.3, 0.24, 0.28), gap); sSpec = 0.10; sPow = 20.0;
    } else if (plaster) {
      col *= 0.90 + 0.2 * A.r; col = mix(col, col * vec3(1.06, 0.97, 0.86), smoothstep(0.5, 0.8, A.a) * 0.5); hgt = D.r * 0.02 + D.a * 0.008;
      #if SQ > 1
        float crack = smoothstep(0.05, 0.01, D.b) * smoothstep(0.6, 0.74, A.r) * mid; col *= 1.0 - 0.25 * crack;
      #endif
      sWrap = 0.08; sSpec = 0.05; sPow = 10.0;
    } else if (tiles) { // rows of round tiles, each one overlaps the next
      float rh = 0.30, tw = H.x < 500.0 ? 2.0 * H.x / max(4.0, floor(2.0 * H.x / 0.34 + 0.5)) : 0.34, y = U.y / rh, row = floor(y), fy = y - row, x = U.x / tw + 0.5 * mod(row, 2.0), c = floor(x), fx = x - c - 0.5; float ti = sH1(vec2(c, row * 3.0 + seed));
      float cut = smoothstep(0.0, 0.10 + px / rh, fy - 0.26 * 4.0 * fx * fx), shade = mix(0.55, 1.0, cut); // the round lower lip throws a small shadow on the tile below
      col *= mix(1.0, 0.72 + 0.5 * ti, 0.35 + 0.65 * mid); col = mix(col, col * vec3(1.12, 0.92, 0.8), step(0.8, ti) * 0.6); col *= mix(0.92, shade * (1.10 - 0.30 * fy), mid); col *= 0.88 + 0.24 * A.r; push += vec2(fx * 1.5, -0.55 * smoothstep(0.35, 0.1, fy)) * mid * 0.8; col = mix(col, col * vec3(0.66, 0.78, 0.56), smoothstep(0.6, 0.85, A.r) * 0.4); sSpec = 0.16; sPow = 18.0;
    } else if (brass) {
      float turned = vSu.z < 0.0 ? 1.0 : 0.0, tr = 0.5 + 0.5 * sin(length(U) * 120.0 + A.r * 2.0) * (1.0 - smoothstep(0.008, 0.024, px)); // the top of a turned piece keeps the circles of the lathe
      col *= (0.76 + 0.26 * A.r) * (1.0 + (mix(D.a, tr * 0.6 + 0.2, turned) - 0.5) * 0.26 * mid); float old = smoothstep(0.10, 0.0, e) * smoothstep(0.55, 0.8, A.r + (D.g - 0.5) * 0.4) * mid; col = mix(col, vec3(0.13, 0.27, 0.24) * (0.7 + 0.8 * A.g), old * 0.34); col *= 1.0 + 0.14 * (smoothstep(0.02, 0.14, D.b) - 0.5) * mid * (1.0 - turned); sSpec = 1.05 * (1.0 - old * 0.7); sPow = 22.0; sSky = 0.62 * (1.0 - old * 0.6); sMetal = 0.9; hgt = mix(D.a * 0.0012 + smoothstep(0.0, 0.2, D.b) * 0.004, tr * 0.0014, turned);
    } else if (metal) {
      col *= (0.72 + 0.2 * A.r) * (1.0 + (D.a - 0.5) * 0.22 * mid); sSpec = 1.2; sPow = 30.0; sSky = 0.55; sMetal = 0.7; bw = clamp(small * 0.45, 0.004, 0.05);
    } else if (iron) {
      col *= (0.84 + 0.3 * A.r) * (1.0 + (D.g - 0.5) * 0.25 * fin); float rust = smoothstep(0.7, 0.9, A.r + (D.g - 0.5) * 0.3); col = mix(col, col * vec3(1.7, 0.9, 0.62), rust * 0.35); sSpec = 0.42 * (1.0 - rust * 0.7); sPow = 26.0; sSky = 0.26 * (1.0 - rust * 0.6); sMetal = 0.35; hgt = D.r * 0.004;
    } else if (cloth) {
      vec2 w = sin(U * 190.0); col *= 0.93 + 0.14 * A.r; col *= 1.0 + (w.x * w.y) * 0.05 * (1.0 - smoothstep(0.003, 0.012, px)); col *= 1.0 + (D.a - 0.5) * 0.10; sWrap = 0.28; sSss = col * 0.10; col = mix(col, col * 1.18, smoothstep(0.02, 0.0, e) * 0.4);
    } else if (leaf) {
      col *= 0.80 + 0.42 * A.r; col = mix(col, col * vec3(1.16, 1.06, 0.78), smoothstep(0.52, 0.8, D.r) * 0.6); col *= 1.0 + (D.g - 0.5) * 0.4 * fin; sWrap = 0.38; sSss = col * vec3(0.30, 0.34, 0.12);
    } else if (skin) {
      col *= 1.02 + 0.05 * A.r; col += (vec3(0.30, 0.17, 0.12) - col) * 0.35 * smoothstep(0.30, 0.0, col.g); sWrap = 0.62; sSss = col * vec3(0.42, 0.20, 0.15); sSpec = 0.10; sPow = 14.0; sCalm = 0.72; // an orange sun on a warm skin gives a brick: faces take the light of the evening, not all its colour
    } else if (hair) {
      col *= 0.70 + 0.66 * D.a; sSpec = 0.32; sPow = 16.0; sWrap = 0.2;
    } else if (leather) {
      col *= 0.84 + 0.3 * A.r; col *= 1.0 + (D.g - 0.5) * 0.3 * fin; sSpec = 0.26; sPow = 16.0; hgt = D.g * 0.003 * fin; col = mix(col, col * 1.3, smoothstep(0.03, 0.0, e) * 0.5);
    } else if (straw) {
      col *= 0.70 + 0.62 * D.a; sWrap = 0.25; sSpec = 0.08; hgt = D.a * 0.004;
    } else if (rope) {
      float s = fract((U.x * 0.9 + U.y * 1.6) / max(0.05, 0.06)), f = 1.0 - smoothstep(0.012, 0.045, px); col *= mix(0.9, 0.62 + 0.62 * sin(s * 3.1416), f); sWrap = 0.2;
    } else if (kind > 9.5 && kind < 10.5) { // cut stone: light travels inside
      col *= 0.80 + 0.42 * A.r; col = mix(col, col * 1.5, smoothstep(0.10, 0.02, D.b) * 0.35 * mid); sSpec = 0.8; sPow = 60.0; sSky = 0.5;
    } else { col *= 0.95 + 0.1 * A.r; sWrap = 0.1; sSpec = 0.06; }
    // damp stone and a little moss where walls meet the ground
    if (foot > 0.0) { if (plaster) foot *= 0.3; col *= 1.0 - 0.30 * foot; col = mix(col, vec3(0.075, 0.125, 0.055) * (0.7 + 1.1 * A.g), (plaster ? 0.0 : 1.0) * foot * smoothstep(0.42, 0.72, D.r * 0.6 + D.g * 0.5) * 0.62); }
    // worn, lighter edges, and a bevel made of light only
    if (bw > 0.0 && !skin && !hair && !leaf && !rope && !tiles) {
      float aa = 1.0 - smoothstep(bw * 0.7, bw * 3.2, px), ww = bw * (0.55 + 1.1 * A.r), b1 = smoothstep(ww, ww * 0.25, e) * aa, b2 = smoothstep(bw * 1.15, 0.0, e) * aa; float g = wood ? 0.42 : brass || metal ? 0.55 : iron ? 0.5 : cloth ? 0.0 : flag ? 0.24 : 0.34;
      col = mix(col, col * (1.0 + g) + 0.018 * g, b1 * (0.35 + 0.65 * D.g)); push += en * b2 * (cloth ? 0.0 : flag ? 0.55 : 0.85);
    }
    diffuseColor.rgb = max(mix(col0, col, 0.42), vec3(0.0)); push *= 0.55; hgt *= 0.35;
    #if SQ > 0
    { // bend the normal: bevels, joints and grain catch the light
      vec3 q0 = dFdx(-vViewPosition), q1 = dFdy(-vViewPosition), a1 = cross(q1, normal), a0 = cross(normal, q0), T = a1 * dx.x + a0 * dy.x, Bt = a1 * dx.y + a0 * dy.y; float det = max(dot(T, T), dot(Bt, Bt));
      if (det > 1e-20) {
        det = inversesqrt(det); vec3 nn = normal + (T * push.x + Bt * push.y) * det;
        #if SQ > 1
          float hk = 1.0 - smoothstep(0.005, 0.024, px); vec3 gr = a1 * dFdx(hgt) + a0 * dFdy(hgt); float dq = dot(q0, a1); nn -= clamp(gr / (abs(dq) > 1e-9 ? dq : 1e-9), vec3(-0.35), vec3(0.35)) * hk;
        #endif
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
  vec3 sk = skyBase(normalize(vec3(rr.x, abs(rr.y) + 0.02, rr.z))) * mix(vec3(0.20, 0.15, 0.22), vec3(1.0), hz);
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
    first?.call(mat, sh, r); const q = LEVEL; sh.uniforms.uSurfN = uTile; sh.uniforms.uSid = sid;
    sh.vertexShader = sh.vertexShader.replace('#include <color_pars_vertex>', `#include <color_pars_vertex>\n${VPARS}`).replace('#include <normal_vertex>', '#include <normal_vertex>\n vSid = aS; vSu = aU; vSn = vec4(transformedNormal, position.y);');
    let f = sh.fragmentShader.replace('#include <color_pars_fragment>', `#include <color_pars_fragment>\n${FPARS(q)}`).replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>\n${MAIN}`);
    if (f.includes('#include <lights_lambert_pars_fragment>')) f = f.replace('#include <lights_lambert_pars_fragment>', `#include <lights_lambert_pars_fragment>\n${LIGHT}`);
    if (f.includes('vec3 skyBase') && f.includes('vWP')) f = f.replace('#include <lights_fragment_end>', `#if defined( RE_IndirectDiffuse )\n if (sCalm > 0.0) irradiance = sMild(irradiance);\n#endif\n#include <lights_fragment_end>\n${TAIL(q)}`); sh.fragmentShader = f;
  };
  mat.customProgramCacheKey = () => `${key0 ? key0.call(mat) : ''}|surf${LEVEL}`;
  return mat;
}
