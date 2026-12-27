// Matter: every lit surface of the game gets a quiet, precise finish: porcelain, pale limestone, light oak, brushed brass, cloth...
// The detail comes from thin lines, soft bevels and light, never from dirt: no bricks, no tiles, no planks, no cracks, no moss, no rust.
// Nothing is loaded: one small noise tile is computed at start-up, then a single shader chunk does the rest.
//  - Builder pieces carry two extra attributes: aS (kind, seed, softness, mode) and aU (metres along / across the piece, half sizes)
//  - kinds are guessed from the colour and the shape of the piece, or given explicitly
//  - quality: 0 = tints and joints without any texture read, 1 = one read, 2 = relief and reflections too
import * as THREE from 'three';
import { rng } from './noise.js';

export const KIND = { none: 0, stone: 1, wood: 2, plaster: 3, tile: 4, brass: 5, iron: 6, cloth: 7, paper: 8, leaf: 9, crystal: 10, skin: 11, hair: 12, leather: 13, straw: 14, rope: 15, floor: 16, plain: 17, metal: 18, plaza: 19 };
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
/** a thin line w metres wide at a distance d from its middle: it never shimmers, seen from far away it only grows fainter */
float sLine(float d, float w, float px){ return (1.0 - smoothstep(-px * 0.5, px, abs(d) - w * 0.5)) * min(1.0, w / px); }`;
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
    float small = min(H.x, H.y), bw = clamp(small * 0.16, 0.004, 0.04); vec2 push = vec2(0.0);
    bool stone = kind < 1.5, wood = kind > 1.5 && kind < 2.5, glaze = kind > 2.5 && kind < 4.5, brass = kind > 4.5 && kind < 5.5, iron = kind > 5.5 && kind < 6.5, cloth = kind > 6.5 && kind < 7.5, leaf = kind > 8.5 && kind < 9.5, skin = kind > 10.5 && kind < 11.5, hair = kind > 11.5 && kind < 12.5, leather = kind > 12.5 && kind < 13.5, straw = kind > 13.5 && kind < 14.5, rope = kind > 14.5 && kind < 15.5, flag = kind > 15.5 && kind < 16.5, metal = kind > 17.5 && kind < 18.5, plaza = kind > 18.5, brushed = brass || iron || metal;
    #if SQ > 0
      vec4 A = texture(uSurfN, U * (wood ? vec2(0.05, 0.42) : brushed ? vec2(0.2, 0.3) : plaza ? vec2(0.03) : vec2(0.11)) + vec2(h1 * 7.0, h2 * 5.0));
    #else
      vec4 A = vec4(0.5);
    #endif
    #if SQ > 1
      vec4 D = texture(uSurfN, U * (wood ? vec2(0.24, 1.8) : brushed ? vec2(0.4, 6.0) : hair || straw ? vec2(0.5, 4.0) : vec2(0.61, 0.57)) + vec2(h2 * 5.0, h1 * 7.0), 0.4);
    #else
      vec4 D = A;
    #endif
    col *= 0.985 + 0.03 * h1; sWrap = 0.10; // each piece is a hair lighter or darker than its neighbour
    if (stone) { // pale limestone: one broad cloud of tone, and on tall walls a line drawn with a ruler
      col *= 0.965 + 0.07 * A.r; sSpec = 0.09; sPow = 14.0;
      if (vSu.z > 0.0 && H.y > 0.85 && H.y < 900.0) { float up = inverseTransformDirection(normal, viewMatrix).y, n = max(1.0, floor(H.y / 0.7 + 0.5)), y = (U.y / H.y * 0.5 + 0.5) * n, f = fract(y); f = (f > 0.5 ? f - 1.0 : f) * 2.0 * H.y / n; float ln = sLine(f, 0.02, px) * step(0.5, y) * step(y, n - 0.5) * (1.0 - smoothstep(0.5, 0.8, abs(up))); col *= 1.0 - 0.13 * ln; push.y += sign(f) * smoothstep(0.05, 0.0, abs(f)) * step(0.5, y) * step(y, n - 0.5) * 0.30 * mid; }
    } else if (flag) { // paving, polished by the steps
      col *= 0.975 + 0.05 * A.r; sSpec = 0.14; sPow = 20.0; sSky = 0.05; bw = 0.03;
    } else if (plaza) { // one calm disc: thin rings, fine marks near the rim, a trace of brass, the polish of a stone that many feet have crossed
      float d = max(length(U), 1e-3), R = H.x, m = R * 0.9; vec2 rq = U / d, tq = vec2(-rq.y, rq.x); float pr = length(vec2(dot(dx, rq), dot(dy, rq))) + 1e-4, pt = length(vec2(dot(dx, tq), dot(dy, tq))) + 1e-4; // metres per pixel along the radius and along the ring: seen at a low angle the two are very different
      float ln = sLine(d - R * 0.968, 0.045, pr), k = sLine(d - m, 0.045, pr) + sLine(d - R * 0.62, 0.040, pr) + sLine(d - R * 0.60, 0.026, pr) * 0.8 + sLine(d - R * 0.30, 0.040, pr), an = atan(U.y, U.x) * 15.2788745 + 0.5, id = floor(an), at = (fract(an) - 0.5) * d / 15.2788745;
      float major = step(mod(id + 0.5, 8.0), 1.0), from = mix(R * 0.936, R * 0.912, major); k += sLine(at, 0.034, pt) * smoothstep(from - pr, from + pr, d) * (1.0 - smoothstep(R * 0.956 - pr, R * 0.956 + pr, d)) * mix(0.6, 1.0, major);
      col *= (0.975 + 0.05 * A.r) * (1.0 - 0.05 * smoothstep(m - 0.02 - pr, m + 0.02 + pr, d)) * (1.0 - 0.025 * smoothstep(R * 0.30 - pr, R * 0.30 + pr, d)); col *= 1.0 - 0.34 * min(k, 1.0); ln = max(ln, sLine(d - R * 0.36, 0.036, pr)); // the second ring of brass goes round the lesson
      col = mix(col, vec3(0.60, 0.44, 0.23), ln * 0.7); sMetal = ln * 0.8; sSpec = 0.15 + ln * 0.5; sPow = 22.0; sSky = 0.07 + 0.25 * ln; bw = 0.0; e = 1.0;
    } else if (wood) { // light oak: long quiet fibres
      col *= 0.95 + 0.10 * A.a; col = mix(col, col * vec3(0.86, 0.80, 0.73), smoothstep(0.52, 0.88, D.a) * 0.42 * mid); sSpec = 0.08; sPow = 18.0;
    } else if (glaze) { // porcelain: light sinks a little into it, the sky lies on it
      col *= 0.985 + 0.03 * A.r; sWrap = 0.16; sSpec = 0.17; sPow = 30.0; sSky = 0.06;
    } else if (brass) { // brushed, never a mirror
      float turned = vSu.z < 0.0 ? 1.0 : 0.0, tr = 0.5 + 0.5 * sin(length(U) * 120.0) * (1.0 - smoothstep(0.008, 0.024, px)); col *= (0.90 + 0.12 * A.r) * (1.0 + (mix(D.a, tr * 0.6 + 0.2, turned) - 0.5) * 0.16 * mid); sSpec = 0.72; sPow = 18.0; sSky = 0.42; sMetal = 0.85;
    } else if (metal) {
      col *= (0.90 + 0.1 * A.r) * (1.0 + (D.a - 0.5) * 0.12 * mid); sSpec = 0.85; sPow = 26.0; sSky = 0.42; sMetal = 0.6; bw = clamp(small * 0.45, 0.004, 0.05);
    } else if (iron) { // satin paint on metal
      col *= 0.97 + 0.06 * A.r; sSpec = 0.24; sPow = 20.0; sSky = 0.12; sMetal = 0.2;
    } else if (cloth) {
      vec2 w = sin(U * 190.0); col *= 0.97 + 0.06 * A.r; col *= 1.0 + (w.x * w.y) * 0.04 * (1.0 - smoothstep(0.003, 0.012, px)); sWrap = 0.28; sSss = col * 0.10;
    } else if (leaf) {
      col *= 0.93 + 0.14 * A.r; sWrap = 0.38; sSss = col * vec3(0.26, 0.30, 0.12);
    } else if (skin) {
      col *= 1.02 + 0.04 * A.r; col += (vec3(0.30, 0.17, 0.12) - col) * 0.35 * smoothstep(0.30, 0.0, col.g); sWrap = 0.62; sSss = col * vec3(0.40, 0.21, 0.16); sSpec = 0.10; sPow = 14.0; sCalm = 0.72; // an orange sun on a warm skin gives a brick: faces take the light of the evening, not all its colour
    } else if (hair) {
      col *= 0.86 + 0.32 * D.a; sSpec = 0.22; sPow = 14.0; sWrap = 0.24;
    } else if (leather) {
      col *= 0.95 + 0.1 * A.r; sSpec = 0.18; sPow = 16.0;
    } else if (straw) {
      col *= 0.90 + 0.2 * D.a; sWrap = 0.25; sSpec = 0.06;
    } else if (rope) {
      float s = fract((U.x * 0.9 + U.y * 1.6) / 0.06), f = 1.0 - smoothstep(0.012, 0.045, px); col *= mix(0.96, 0.84 + 0.24 * sin(s * 3.1416), f); sWrap = 0.2;
    } else if (kind > 9.5 && kind < 10.5) { // cut stone: light travels inside
      col *= 0.92 + 0.16 * A.r; sSpec = 0.6; sPow = 50.0; sSky = 0.4;
    } else { col *= 0.98 + 0.04 * A.r; sWrap = 0.14; sSpec = 0.10; sPow = 22.0; }
    // a bevel made of light only
    if (bw > 0.0 && !skin && !hair && !leaf && !rope) {
      float aa = 1.0 - smoothstep(bw * 0.7, bw * 3.2, px), b1 = smoothstep(bw * 0.9, bw * 0.2, e) * aa, b2 = smoothstep(bw * 1.3, 0.0, e) * aa;
      col = mix(col, col * (brushed ? 1.24 : cloth ? 1.06 : 1.10) + 0.004, b1 * 0.7); push += en * b2 * (cloth ? 0.0 : 0.5);
    }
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
    first?.call(mat, sh, r); const q = LEVEL; sh.uniforms.uSurfN = uTile; sh.uniforms.uSid = sid;
    sh.vertexShader = sh.vertexShader.replace('#include <color_pars_vertex>', `#include <color_pars_vertex>\n${VPARS}`).replace('#include <normal_vertex>', '#include <normal_vertex>\n vSid = aS; vSu = aU; vSn = vec4(transformedNormal, position.y);');
    let f = sh.fragmentShader.replace('#include <color_pars_fragment>', `#include <color_pars_fragment>\n${FPARS(q)}`).replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>\n${MAIN}`);
    if (f.includes('#include <lights_lambert_pars_fragment>')) f = f.replace('#include <lights_lambert_pars_fragment>', `#include <lights_lambert_pars_fragment>\n${LIGHT}`);
    if (f.includes('vec3 skyBase') && f.includes('vWP')) f = f.replace('#include <lights_fragment_end>', `#if defined( RE_IndirectDiffuse )\n if (sCalm > 0.0) irradiance = sMild(irradiance);\n#endif\n#include <lights_fragment_end>\n${TAIL(q)}`); sh.fragmentShader = f;
  };
  mat.customProgramCacheKey = () => `${key0 ? key0.call(mat) : ''}|surf${LEVEL}`;
  return mat;
}
