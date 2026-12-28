// Building blocks shared by every island and every mini-game.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { SVGLoader } from 'three/addons/loaders/SVGLoader.js';
import { rounded, pebble, Line } from './quick.js';
import { patch, uniforms } from './env.js';
import { current } from './quality.js';
import { rng } from './noise.js';
import { surface, settle, ROUND, dress, kindOf, KIND, PAVING, lay, noiseTile } from './surface.js';
import { Heap, move, facets, spread, spread2, fill } from './heap.js';
import { drain } from './works.js';
import { person } from './people.js';
import { house, dock, lantern } from './masonry.js';

export { THREE, rng, surface, KIND };

/**
 * Palette. The first lines carry INFORMATION: each of them means one thing in the whole game and nothing else may use it.
 * The others are the quiet world around the lesson: pale stone, light oak, sage, porcelain, a little brass.
 */
export const PAL = {
  sys: '#2f6bff', sysLight: '#8fb4ff', btc: '#ff9238', btcLight: '#ffc793', nevm: '#8f6bff', nevmLight: '#c9b9ff', zk: '#a184ff', zkLight: '#d6caff',
  lock: '#4fe3b5', ok: '#4fe3b5', good: '#4fe3b5', bad: '#d8334b', pay: '#ffb72e',
  pali: '#f08fae', paliLight: '#fbd3df', lamp: '#ffdfae', paper: '#fbf6ec', ink: '#0f1c33',
  stone: '#a79b87', stoneL: '#bdb29d', stoneD: '#857a6a', wood: '#8f6b46', woodD: '#694c33', sand: '#cdb990', grass: '#6c8040', grassD: '#546c33',
  roof: '#6d7478', roofB: '#5f6d7c', plaster: '#d6ccb8', metal: '#8b9198', brass: '#a07d45', dark: '#3a414b', snow: '#e6ebf0', brick: '#94604a', iron: '#4a4845',
};
/** colours that mean something: the harmonisation below never touches them, nor the colours of the glass of the blocks */
const INFO = new Set([...['sys', 'sysLight', 'btc', 'btcLight', 'nevm', 'nevmLight', 'zk', 'zkLight', 'lock', 'bad', 'pay', 'lamp'].map(k => PAL[k]), '#4a93ff', '#0b3fd9', '#a58bff', '#5a2fd6', '#ff9c42', '#cf5a08', '#5a0820'].map(h => new THREE.Color(h).getHexString()));
/** b.add(geo, pure('#e0457b')): this colour is information, it stays exactly as it is written. For a material: mat(color, { pure: true }) */
export const pure = hex => Object.assign(new THREE.Color(hex), { pure: true });
const INFO_AT = [...INFO].map(h => new THREE.Color('#' + h)), told = (raw, c) => { if (raw?.pure) return true; for (const q of INFO_AT) if (Math.abs(q.r - c.r) < 0.006 && Math.abs(q.g - c.g) < 0.006 && Math.abs(q.b - c.b) < 0.006) return INFO.has(c.getHexString()); return false; };

// ---------- materials (shared, so that everything batches well) ----------
const cache = new Map();
const once = (k, f) => { if (!cache.has(k)) cache.set(k, f()); return cache.get(k); };
/** Vertex-coloured material used for all architecture; each piece brings its own matter (see surface.js). */
export const matFlat = () => once('flat', () => surface(patch(new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: false }))));
export const matSway = () => once('sway', () => surface(patch(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), { sway: 0.03, rim: 0.1 })));
/** Unlit vertex colours, values above 1 feed the bloom. */
export const matGlow = () => once('glow', () => patch(new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: true }), { rim: 0 }));
/** window panes: by day dark glass that mirrors the sky, by night the warm light of the room */
export const matPane = () => once('pane', () => patch(new THREE.MeshBasicMaterial({ vertexColors: true }), { rim: 0, key: 'pane', extraFrag: `{ if (dot(sysN, sysV) > 0.0) sysN = -sysN; float nk = smoothstep(0.30, 0.85, uNight), fr = 0.04 + 0.96*pow(1.0 - clamp(-dot(sysN, sysV), 0.0, 1.0), 5.0); vec3 rf = reflect(sysV, sysN); rf.y = abs(rf.y) + 0.03; vec3 day = vec3(0.012, 0.014, 0.017) + vColor.rgb*0.045 + skyBase(normalize(rf))*(0.10 + fr*0.9); outgoingLight = mix(day, vColor.rgb*1.05, nk); }` }));
export function mat(color, o = {}) { return once(JSON.stringify([color, o]), () => newMat(color, o)); }
/**
 * Same as mat() but never shared: use it when the material is animated. kind: 'wood' | 'stone' | 'brass'... forces the matter, null = guessed from the colour.
 * The colour is softened like everything else (see tone), unless it means something: colours of PAL that carry information, things that shine, glass, or pure: true
 */
export function newMat(color, o = {}) {
  const { flat = false, emissive = '#000', ei = 1, rough = 0.6, metal = 0, opacity = 1, rim = 0.22, sway = 0, side = THREE.FrontSide, unlit = false, kind = null, soft = false } = o, c0 = new THREE.Color(color), lamp = o.emissive != null && ei > 0.5;
  const id = kind ? KIND[kind] : kindOf(color), base = { color: unlit || o.emissive != null || opacity < 1 || o.pure || told(color, c0) ? c0 : tone(c0, id), transparent: opacity < 1, opacity, side };
  if (opacity < 1) base.depthWrite = false;
  const m = unlit ? new THREE.MeshBasicMaterial(base)
    : (metal > 0 || o.rough != null) ? new THREE.MeshStandardMaterial({ ...base, flatShading: flat, emissive, emissiveIntensity: ei, roughness: rough, metalness: metal })
      : new THREE.MeshLambertMaterial({ ...base, flatShading: flat, emissive, emissiveIntensity: ei });
  patch(m, { rim: unlit ? 0 : rim, sway }); if (unlit) return m;
  return surface(m, { kind: kind ? id : opacity < 1 || lamp ? KIND.plain : id, soft, force: !!kind || opacity < 1 || lamp }); // things that shine keep a quiet skin
}
/** Emissive colour, k > 1 blooms. */
export const lum = (hex, k = 1.6) => new THREE.Color(hex).multiplyScalar(k);
export function glowMat(hex, k = 1.8, opacity = 1) {
  const m = new THREE.MeshBasicMaterial({ transparent: opacity < 1, opacity, depthWrite: opacity >= 1 });
  m.color.copy(lum(hex, k)); return patch(m, { rim: 0 });
}

// ---------- geometry ----------
/**
 * One place keeps the whole archipelago believable: whatever colour an island asks for, its scenery comes out as strong and as clear as a true matter can be.
 * Works in OKLab, where equal steps look equal: nothing is whiter than sunlit lime, every hue has a ceiling of saturation (reds, oranges, blues and violets less
 * than greens, because there they would be read as information), old violet greys turn into warm stone, woods and metals lean towards one oak and one bronze.
 */
const CEIL = [[0, 0.085], [40, 0.090], [62, 0.085], [85, 0.085], [112, 0.100], [140, 0.095], [190, 0.080], [225, 0.065], [262, 0.055], [300, 0.045], [340, 0.075], [360, 0.085]], LEAN = {};
const ceil = h => { let i = 0; while (CEIL[i + 1][0] < h) i++; const [a, x] = CEIL[i], [b, y] = CEIL[i + 1]; return x + (y - x) * (h - a) / (b - a); };
/** room: more than 1 lets a colour keep more of its strength (the clothes of the characters, by which they are recognised) */
export function tone(c, kind = 0, room = 1) {
  const r = c.r, g = c.g, b = c.b, l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b), m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b), s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  let L = 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, A = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, B = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s, C = Math.hypot(A, B), h = Math.atan2(B, A) * 180 / Math.PI; if (h < 0) h += 360;
  const grey = Math.max(0, 1 - Math.abs(((h - 298 + 540) % 360) - 180) / 40) * Math.max(0, 1 - Math.max(0, C - 0.05) / 0.09), top = ceil(h) * room; // violet greys only: a true violet stays one, paler
  { const w = Math.min(1, Math.max(0, (L - 0.74) / 0.22)); L -= 0.115 * w * w * (3 - 2 * w); } L += (0.80 - L) * 0.12 * grey; C = top * (1 - Math.exp(-C / top)); A = Math.cos(h * Math.PI / 180) * C * (1 - grey) + 0.004 * grey; B = Math.sin(h * Math.PI / 180) * C * (1 - grey) + 0.016 * grey;
  const l2 = (L + 0.3963377774 * A + 0.2158037573 * B) ** 3, m2 = (L - 0.1055613458 * A - 0.0638541728 * B) ** 3, s2 = (L - 0.0894841775 * A - 1.291485548 * B) ** 3, q = v => Math.min(1, Math.max(0, v));
  c.setRGB(q(4.0767416621 * l2 - 3.3077115913 * m2 + 0.2309699292 * s2), q(-1.2684380046 * l2 + 2.6097574011 * m2 - 0.3413193965 * s2), q(-0.0041960863 * l2 - 0.7034186147 * m2 + 1.707614701 * s2), THREE.LinearSRGBColorSpace);
  const to = { [KIND.wood]: PAL.wood, [KIND.brass]: PAL.brass, [KIND.iron]: PAL.iron, [KIND.straw]: PAL.sand }[kind]; return to ? c.lerp(LEAN[kind] ||= new THREE.Color(to), kind === KIND.wood ? 0.5 : 0.45) : c;
}
const _q = new THREE.Quaternion(), _e = new THREE.Euler(), _c = new THREE.Color();
export function xf(x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) {
  return new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), _q.setFromEuler(_e.set(rx, ry, rz)), new THREE.Vector3(sx, sy, sz));
}
/** round things are round when the device can afford it: how many sides for a radius r, when s are asked for */
export const sides = (s, r) => s < 8 ? s : current().veg < 1 ? (s <= 16 && r > 0.4 ? Math.round(s * 1.5) : s) : Math.max(s, r > 1.4 ? 44 : r > 0.5 ? 30 : r > 0.12 ? 18 : 12), fine = () => current().veg >= 1;
export const G = {
  box: (w = 1, h = 1, d = 1) => new THREE.BoxGeometry(w, h, d),
  /** box whose base sits on y = 0 */
  slab: (w = 1, h = 1, d = 1) => new THREE.BoxGeometry(w, h, d).translate(0, h / 2, 0),
  cyl: (rt = 1, rb = 1, h = 1, s = 10) => new THREE.CylinderGeometry(rt, rb, h, sides(s, Math.max(rt, rb))).translate(0, h / 2, 0),
  cone: (r = 1, h = 1, s = 8) => new THREE.ConeGeometry(r, h, sides(s, r)).translate(0, h / 2, 0),
  sph: (r = 1, s = 10, t = 8) => fine() ? new THREE.SphereGeometry(r, Math.max(s, r > 1 ? 26 : r > 0.4 ? 18 : r > 0.08 ? 12 : s), Math.max(t, r > 1 ? 16 : r > 0.4 ? 11 : r > 0.08 ? 8 : t)) : new THREE.SphereGeometry(r, s, t),
  dome: (r = 1, s = 20, t = 8) => new THREE.SphereGeometry(r, sides(s, r), fine() ? Math.max(t, 12) : t, 0, Math.PI * 2, 0, Math.PI / 2),
  /** a smooth ball. d: how fine */
  ico: (r = 1, d = 0) => new THREE.IcosahedronGeometry(r, Math.max(Math.min(d, 2), fine() ? (r > 2 ? 4 : r > 0.7 ? 3 : r > 0.2 ? 2 : 1) : r > 0.6 ? 2 : 1)),
  oct: (r = 1) => new THREE.OctahedronGeometry(r, 0),
  tor: (r = 1, t = 0.1, s = 6, n = 32) => new THREE.TorusGeometry(r, t, fine() && t > 0.03 && s > 4 ? Math.max(s, 8) : s, fine() && r > 0.8 && n > 12 ? Math.max(n, 48) : n),
  ring: (a, b, n = 48) => new THREE.RingGeometry(a, b, n).rotateX(-Math.PI / 2),
  arch: (w, h, d, t) => { // flat arch with a semicircular opening
    const s = new THREE.Shape(); s.moveTo(-w / 2, 0); s.lineTo(-w / 2, h); s.lineTo(w / 2, h); s.lineTo(w / 2, 0);
    s.lineTo(w / 2 - t, 0); const r = w / 2 - t; s.lineTo(r, h - t - r); s.absarc(0, h - t - r, r, 0, Math.PI, false); s.lineTo(-r, 0); s.closePath();
    return new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false, curveSegments: 10 }).translate(0, 0, -d / 2);
  },
  /** a pebble: round, polished, never twice the same. How fine it is follows its size */
  rock: (r = 1, seed = 1) => pebble(r, fine() ? (r > 2 ? 4 : r > 0.9 ? 3 : r > 0.3 ? 2 : 1) : r > 0.6 ? 2 : 1, seed),
  /** rounded box with soft normals, centred */
  rbox: (w, h, d, r = 0.12, seg = 2) => rounded(w, h, d, seg, r),
  tube: (pts, r = 0.1, n = 40, s = 6) => new THREE.TubeGeometry(new Line(pts), n, r, fine() && r > 0.04 ? Math.max(s, 9) : s),
};

/** what `tone` makes of a colour written as '#rrggbb', for each matter: the same few colours come back thousands of times */
const TONED = new Map(); let _uv = new Float32Array(8192), _turn = 0; const _ink = new Float32Array(4096 * 3), _met = new Int32Array(4096 * 4);
const odd = a => a.isInterleavedBufferAttribute || a.normalized || !(a.array instanceof Float32Array);
/** a colour that depends on the place and on nothing else (no dice, no count of the points): the corners of the faces that meet in one point are asked once. It may give the same object every time */
export const still = f => Object.assign(f, { still: true });
const toned = (hex, kd, room) => { const key = room === 1 ? hex : hex + room; let L = TONED.get(key); if (!L) TONED.set(key, L = []); let v = L[kd]; if (!v) { _c.set(hex); if (!told(hex, _c)) tone(_c, kd, room); L[kd] = v = [_c.r, _c.g, _c.b]; } return v; };
/** Merge many coloured primitives into one mesh (one draw call). Each piece is written straight into the arrays of the mesh, see heap.js */
export class Builder {
  constructor(seed = 0, room = 1) { this.n = seed; this.room = room; this.clear(); }
  clear() { this.g = new Heap(true); this.e = new Heap(); this.w = new Heap(); }
  _add(heap, geo, color, m, k = 1, kind = null) {
    const { position: A, normal: B, uv } = geo.attributes; if (odd(A) || B && odd(B)) throw new Error('Builder: points in plain arrays only');
    const lit = heap.lit, I = geo.index ? geo.index.array : null, n = I ? I.length : A.count, b = heap.room(n), o = heap.o, { p, q, c } = b, P = A.array, N = B ? B.array : null, fn = typeof color === 'function'; let kd = 0;
    if (I) { spread(P, I, p, o * 3); if (N) spread(N, I, q, o * 3); } else { p.set(P.length === n * 3 ? P : P.subarray(0, n * 3), o * 3); if (N) q.set(N.length === n * 3 ? N : N.subarray(0, n * 3), o * 3); }
    if (lit) { // which matter, and where each point lies on its piece
      kd = kind == null ? 0 : typeof kind === 'number' ? kind : KIND[kind] ?? 0; if (kind == null) { if (fn) { const i = Math.floor(n / 2), j = (o + i) * 3; kd = kindOf(color(p[j], p[j + 1], p[j + 2], i), geo); if ((kd === KIND.brass && !/^(Box|Cylinder|Torus|Tube|Extrude|RoundedBox|Lathe|Shape)/.test(geo.type)) || kd === KIND.tile) kd = KIND.stone; } else kd = kindOf(color, geo); }
      const seed = (this.n++ * 37 + 11) % 256, aU = geo.userData.aU, { S, T, U } = b;
      if (aU) { T.fill((kd | seed << 8 | (geo.userData.style || 0) << 16 | 2 << 24) >>> 0, o, o + n); U.set(geo.userData.along ? lay(aU, kd) : aU, o * 4); }
      else { let V = null; if (uv && ROUND.has(geo.type)) { V = uv.array; if (I) { if (_uv.length < n * 2) _uv = new Float32Array(n * 3); spread2(V, I, _uv); V = _uv; } } settle(geo, p, q, V, o, n, m, kd, seed, S, U, I ? null : geo.boundingBox, T); }
    }
    if (m) move(p, N ? q : null, o, n, m); if (!N) facets(p, q, o, n);
    if (fn) { if (color.still) this.stain(color, b, o, n, lit, kd, k); else this.tint(color, b, o, n, lit, kd, k); }
    else { if (lit && typeof color === 'string') { const v = toned(color, kd, this.room); fill(c, o, n, v[0] * k, v[1] * k, v[2] * k); } else { _c.set(color); if (lit && !told(color, _c)) tone(_c, kd, this.room); fill(c, o, n, _c.r * k, _c.g * k, _c.b * k); } }
    return this;
  }
  /** the colours of a piece, told by a function (x, y, z, number of the point) */
  tint(color, { p, c }, o, n, lit, kd, k) {
    let was = null, r = 0, g = 0, l = 0; for (let i = 0, j = o * 3; i < n; i++, j += 3) {
      const h = color(p[j], p[j + 1], p[j + 2], i), word = typeof h === 'string'; if (h !== was || !word) { // neighbours often share a colour: it is read once
        if (h.pure === true) { r = h.r; g = h.g; l = h.b; } else if (lit && word) { const t = toned(h, kd, this.room); r = t[0]; g = t[1]; l = t[2]; } else { _c.set(h); if (lit && !told(h, _c)) tone(_c, kd, this.room); r = _c.r; g = _c.g; l = _c.b; } was = h; }
      c[j] = r * k; c[j + 1] = g * k; c[j + 2] = l * k; }
  }
  /** the same for a colour that only depends on the place (see still): the corners that meet in one point are asked once. P: the points as whole numbers, to tell them apart quickly */
  stain(color, { p, P, c }, o, n, lit, kd, k) {
    const turn = ++_turn; for (let i = 0, j = o * 3; i < n; i++, j += 3) {
      const x = P[j], y = P[j + 1], z = P[j + 2], s = (Math.imul(x, 0x9E3779B1) ^ Math.imul(y, 0x85EBCA77) ^ Math.imul(z, 0xC2B2AE3D)) >>> 20, a = s * 4, b = s * 3; if (_met[a] === turn && _met[a + 1] === x && _met[a + 2] === y && _met[a + 3] === z) { c[j] = _ink[b]; c[j + 1] = _ink[b + 1]; c[j + 2] = _ink[b + 2]; continue; }
      const h = color(p[j], p[j + 1], p[j + 2], i); let r = 0, g = 0, l = 0; if (h.pure === true) { r = h.r; g = h.g; l = h.b; } else if (lit && typeof h === 'string') { const t = toned(h, kd, this.room); r = t[0]; g = t[1]; l = t[2]; } else { _c.set(h); if (lit && !told(h, _c)) tone(_c, kd, this.room); r = _c.r; g = _c.g; l = _c.b; }
      c[j] = _ink[b] = r * k; c[j + 1] = _ink[b + 1] = g * k; c[j + 2] = _ink[b + 2] = l * k; _met[a] = turn; _met[a + 1] = x; _met[a + 2] = y; _met[a + 3] = z; }
  }
  /** lit primitive. kind: name of the matter ('stone', 'ashlar', 'brick', 'wood', 'bark', 'plaster', 'slate', 'brass', 'iron', 'metal', 'cloth', 'paper', 'leaf', 'moss', 'leather', 'straw', 'rope', 'floor', 'plain'), guessed from the colour when left out. pure(colour) keeps a colour as it is */
  add(geo, color, m, kind = null) { return this._add(this.g, geo, color, m, 1, kind); }
  /** glowing primitive */
  glow(geo, color, m, k = 1.7) { return this._add(this.e, geo, color, m, k); }
  /** glass of a window, see matPane */
  pane(geo, color, m) { return this._add(this.w, geo, color, m, 1); }
  /** a lit piece whose points already lie in arrays. f: `w` numbers a point: place (3), normal (3), where it lies on the piece (4), colour (3), and its own seed when w = 14 */
  raw(f, n, kind, m = null, w = 13) {
    const b = this.g.room(n), o = this.g.o, { p, q, c, S, U } = b, kd = typeof kind === 'number' ? kind : KIND[kind] ?? 0, seed = (this.n++ * 37 + 11) % 256;
    for (let i = 0, k = 0, a = o * 3, j = o * 4; i < n; i++, k += w, a += 3, j += 4) { p[a] = f[k]; p[a + 1] = f[k + 1]; p[a + 2] = f[k + 2]; q[a] = f[k + 3]; q[a + 1] = f[k + 4]; q[a + 2] = f[k + 5]; U[j] = f[k + 6]; U[j + 1] = f[k + 7]; U[j + 2] = f[k + 8]; U[j + 3] = f[k + 9]; c[a] = f[k + 10]; c[a + 1] = f[k + 11]; c[a + 2] = f[k + 12]; S[j] = kd; S[j + 1] = w > 13 ? f[k + 13] : seed; S[j + 2] = 0; S[j + 3] = 2; }
    if (m) move(p, q, o, n, m); return this;
  }
  /** room for n lit points that the caller writes himself, from the point o on: place p, normal q, colour c (three numbers each), and where they lie on their piece U (four numbers, the first one along the grain) */
  blank(n, kind) { const b = this.g.room(n), o = this.g.o, seed = (this.n++ * 37 + 11) % 256; b.T.fill(((typeof kind === 'number' ? kind : KIND[kind] ?? 0) | seed << 8 | 2 << 24) >>> 0, o, o + n); return { p: b.p, q: b.q, c: b.c, U: b.U, o }; }
  /** the last lit piece takes this colour, exactly as it is written */
  paint(color) { _c.set(color); const { at: { c }, o, n } = this.g; for (let j = o * 3, z = j + n * 3; j < z; j += 3) { c[j] = _c.r; c[j + 1] = _c.g; c[j + 2] = _c.b; } return this; }
  /** the same as build(), for a work: it can be left on the way */
  *building({ cast = true, receive = true, material } = {}) {
    const grp = new THREE.Group(), { g, e, w } = this; this.clear();
    if (g.length) { const me = new THREE.Mesh(yield* g.merging(), material || matFlat()); me.castShadow = cast; me.receiveShadow = receive; grp.add(me); grp.userData.lit = me; }
    if (e.length) { const me = new THREE.Mesh(yield* e.merging(), matGlow()); grp.add(me); grp.userData.glow = me; }
    if (w.length) { const me = new THREE.Mesh(yield* w.merging(), matPane()); grp.add(me); grp.userData.pane = me; }
    return grp;
  }
  build(o) { return drain(this.building(o)); }
}
export function mesh(geo, material, { cast = true, receive = true, pos, rot, scale } = {}) {
  if (material?.userData.surface) dress(geo, material.userData.kind); const m = new THREE.Mesh(geo, material); m.castShadow = cast; m.receiveShadow = receive;
  if (pos) m.position.set(...pos); if (rot) m.rotation.set(...rot); if (scale) m.scale.setScalar(scale); return m;
}

// ---------- sprites ----------
export const glowTex = () => once('gtex', () => {
  const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.18, 'rgba(255,255,255,.55)'); g.addColorStop(0.45, 'rgba(255,255,255,.14)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = g; x.fillRect(0, 0, 128, 128); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
});
/** a glow far from the stage melts with what surrounds it (see THE CALM in env.js) */
const mist = sh => { sh.uniforms.uCalm = uniforms.uCalm; sh.uniforms.uCalmR = uniforms.uCalmR; sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform vec4 uCalm; uniform vec2 uCalmR; varying float vMist;').replace('void main() {', 'void main() {\n vMist = 1.0 - 0.85 * uCalm.w * smoothstep(uCalmR.x, uCalmR.y, distance(modelMatrix[3].xz, uCalm.xz));'); sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vMist;').replace('#include <opaque_fragment>', 'outgoingLight *= vMist;\n#include <opaque_fragment>'); }, MIST = () => 'mist';
export function glow(color, size = 3, opacity = 0.8) {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), color, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false })); s.material.onBeforeCompile = mist; s.material.customProgramCacheKey = MIST;
  s.scale.setScalar(size); s.userData.noReflect = false; return s;
}

// ---------- canvas textures ----------
export function canvasTex(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
/** Visual fingerprint of a hash: symmetric 7x7 pattern. The same hash always gives the same drawing. */
export function glyphCanvas(x, w, hex, { fg = '#fff', bg = null, pad = 0.12 } = {}) {
  if (bg) { x.fillStyle = bg; x.fillRect(0, 0, w, w); }
  const n = 7, p = w * pad, s = (w - 2 * p) / n; x.fillStyle = fg;
  let k = 0;
  for (let j = 0; j < n; j++) for (let i = 0; i < 4; i++) {
    const v = parseInt(hex[(k * 2 + 1) % hex.length], 16) ^ parseInt(hex[(k * 3 + 7) % hex.length], 16); k++;
    if (v % 16 < 7) for (const c of i === 3 ? [3] : [i, 6 - i]) { x.beginPath(); x.roundRect(p + c * s + s * 0.06, p + j * s + s * 0.06, s * 0.88, s * 0.88, s * 0.22); x.fill(); }
  }
}
export const glyphTex = (hex, o = {}) => once('gl' + hex + JSON.stringify(o), () => canvasTex(256, 256, (x, w) => glyphCanvas(x, w, hex, o)));
/** A flat glowing glyph to stick on any object. */
export function glyphMesh(hex, size = 1, color = '#ffffff', k = 1.6) {
  const m = new THREE.MeshBasicMaterial({ map: glyphTex(hex), transparent: true, depthWrite: false, side: THREE.DoubleSide }); m.color.copy(lum(color, k));
  return new THREE.Mesh(new THREE.PlaneGeometry(size, size), patch(m, { rim: 0 }));
}
/** Text on a plane (in-world signs). Prefer ctx.tag() for anything the player must read. */
export function textMesh(str, { size = 1, color = '#fff', k = 1.4, weight = 700, font = '"Google Sans Flex Rounded", sans-serif' } = {}) {
  const c = document.createElement('canvas').getContext('2d'); c.font = `${weight} 96px ${font}`; const w = Math.ceil(c.measureText(str).width) + 32;
  const t = canvasTex(w, 128, (x) => { x.font = `${weight} 96px ${font}`; x.fillStyle = '#fff'; x.textBaseline = 'middle'; x.fillText(str, 16, 70); });
  const m = new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, side: THREE.DoubleSide }); m.color.copy(lum(color, k));
  return new THREE.Mesh(new THREE.PlaneGeometry(size * w / 128, size), patch(m, { rim: 0 }));
}

// ---------- logo ----------
const LOGO = 'M63,60.93a28.68,28.68,0,0,1-5,3.44c.34-.27-.73-1.39-.4-1.68,8.08-7,9.92-16.07,6.66-24-.44-1.08.49-1.51.49-2.49C72.28,43.21,71.47,53.6,63,60.93Z|M64.83,36.18A26.88,26.88,0,0,0,53.3,30.11l-.06,0,.06,0c1.64.43,1.76,2.32,2.89,3.27,2.41,2,3.06,4.66,3.31,8.11.37,5.14.34,10.22-3.41,14.75a20.32,20.32,0,0,1-7.4,5.81l-.66.28-.1,0a25.12,25.12,0,0,1-4.71,1.35c-6.09,1.15-14.15.67-23.89-2.43a35.32,35.32,0,0,0,12.26,6.16,35.85,35.85,0,0,0,13.66,1h0c.66-.07,1.3-.17,1.94-.28a35.4,35.4,0,0,0,7.28-2.08h0a33.56,33.56,0,0,0,3.57-1.71c.34-.27.68-.55,1-.83C68.25,55.56,70.33,44.75,64.83,36.18Z|M48,62.33c11.39-4.64,12-16.4-1.23-23-9.62-4.81-5.37-12.45,6.5-9.2C66.57,33.59,62.65,56.69,48,62.33Z|M65.71,23.75c-12.52-4-22.23-3.64-28.6-1.07l-.1,0C27.54,26.58,25.52,35.36,32.72,42c-1.9-1.57-4.06-3.24-5-5.37a16.29,16.29,0,0,1-1.08-8.91,13.11,13.11,0,0,1,7-9.38,21.19,21.19,0,0,1,6.11-1.76A35.18,35.18,0,0,1,65.71,23.75Z|M34.84,55.57c-.82-.26-1.75-.39-2.51-.7C22.66,51,17.5,43.75,17.68,36.61c.14-5.07,3.11-10.2,8-14.44A33.32,33.32,0,0,1,30.53,19h0a35.41,35.41,0,0,1,7.28-2.09c.65-.11,1.31-.21,2-.29a18.43,18.43,0,0,0-2.24.48C25,20.47,24.3,35,32.72,42h0a23.65,23.65,0,0,0,5.51,3.72C47,50.1,44.28,56.79,34.84,55.57Z|M34.84,55.57a22.45,22.45,0,0,1-3.1-.63C13.2,49.87,10.48,34.13,22,24.11A30.62,30.62,0,0,1,30.53,19a31.67,31.67,0,0,0-4.6,3.29C13.67,32.93,16.11,49.51,34.84,55.57Z'.split('|');
export const LOGO_SVG = `<svg viewBox="12 12 62 62" aria-hidden="true">${LOGO.map(d => `<path fill="currentColor" d="${d}"/>`).join('')}</svg>`;
export const logoTex = () => once('logo', () => canvasTex(256, 256, (x) => { x.translate(-40, -40); x.scale(256 / 85 * 1.31, 256 / 85 * 1.31); x.fillStyle = '#fff'; LOGO.forEach(d => x.fill(new Path2D(d))); }));
export function logoGeo(size = 1, depth = 0.08) {
  const svg = new SVGLoader().parse(`<svg xmlns="http://www.w3.org/2000/svg">${LOGO.map(d => `<path d="${d}"/>`).join('')}</svg>`);
  const gs = svg.paths.flatMap(p => p.toShapes()).map(s => new THREE.ExtrudeGeometry(s, { depth: depth / size * 60, bevelEnabled: false, curveSegments: 5 })).map(g => g.index ? g.toNonIndexed() : g);
  const g = mergeGeometries(gs); g.translate(-42.5, -42.5, 0); g.scale(size / 60, -size / 60, size / 60); g.computeVertexNormals(); return g;
}


// ---------- the chain block ----------
/** light travels inside this glass: thick edges in front and behind, a heart that glows, slow caustics. One intersection per pixel, no extra pass. */
function jewel(m) {
  const f = m.onBeforeCompile, key = m.customProgramCacheKey, st = m.userData.state = { value: 0 }, lit = m.userData.light = { value: 1 };
  m.onBeforeCompile = (sh, r) => {
    f?.call(m, sh, r); sh.uniforms.uSurfN = { value: noiseTile() }; sh.uniforms.uState = st; sh.uniforms.uLight = lit;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vOP; varying vec3 vOC;').replace('#include <begin_vertex>', '#include <begin_vertex>\n vOP = position; vOC = (inverse(modelMatrix) * vec4(cameraPosition, 1.0)).xyz;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D uSurfN; uniform float uState, uLight; varying vec3 vOP; varying vec3 vOC;\nfloat midOf(vec3 a){ return a.x + a.y + a.z - max(a.x, max(a.y, a.z)) - min(a.x, min(a.y, a.z)); }').replace('#include <opaque_fragment>', /* glsl */`{
      vec3 o = clamp(vOP, vec3(-0.499), vec3(0.499)), rd = normalize(vOP - vOC), a = abs(o); float mx = max(a.x, max(a.y, a.z)); vec3 n = vec3(a.x >= mx ? 1.0 : 0.0, a.y >= mx ? 1.0 : 0.0, a.z >= mx ? 1.0 : 0.0) * sign(o); n = normalize(n + 1e-5);
      float front = smoothstep(0.33, 0.47, midOf(a)); vec3 r = refract(rd, n, 0.80); if (!(dot(r, r) > 0.01)) r = rd;
      vec3 t3 = (vec3(0.47) - o * sign(r)) / (abs(r) + 1e-4); float t = max(min(t3.x, min(t3.y, t3.z)), 0.0); vec3 ex = o + r * t; float back = smoothstep(0.34, 0.47, midOf(abs(ex)));
      vec3 cp = o + r * clamp(-dot(o, r), 0.0, t); float d2 = dot(cp, cp), heart = exp(-d2 * 16.0), aura = exp(-d2 * 4.5);
      vec2 cu = t3.x <= t + 1e-4 ? ex.zy : t3.y <= t + 1e-4 ? ex.xz : ex.xy; float w1 = texture(uSurfN, cu * 0.42 + uTime * 0.009).b, w2 = texture(uSurfN, cu * 0.36 - uTime * 0.007 + 0.37).b, caus = pow(1.0 - min(w1, w2), 5.0), veil = texture(uSurfN, cp.xy * 0.35 + cp.z * 0.3 + uTime * 0.006).r;
      float fz = 1.0 - clamp(-dot(rd, n), 0.0, 1.0); fz = fz * fz * fz; vec3 tint = diffuseColor.rgb, lamp = emissive;
      vec3 deep = tint * exp((tint - 1.0) * (0.55 + t * 1.5)); // the thicker the glass, the deeper its colour
      vec3 c = outgoingLight * 0.22 + deep * (0.16 + 0.30 * veil) + lamp * (aura * 0.95 + heart * 1.7 + caus * (0.12 + 0.95 * aura)) + deep * back * 0.55 + (tint * 0.8 + 0.2) * front * 0.10;
      vec3 wn = inverseTransformDirection(normal, viewMatrix), wv = normalize(vWP - cameraPosition), rf = reflect(wv, wn); c += skyBase(normalize(vec3(rf.x, abs(rf.y) + 0.02, rf.z))) * (0.03 + 0.42 * fz) * smoothstep(-0.4, 0.2, rf.y);
      vec2 gl = o.xy * n.z + o.zy * n.x; float glint = smoothstep(0.035, 0.0, abs(gl.x + gl.y * 0.45 + 0.30)) + 0.6 * smoothstep(0.012, 0.0, abs(gl.x + gl.y * 0.45 + 0.22)); c += (tint * 0.5 + 0.5) * glint * 0.16 * (1.0 - abs(n.y)) * smoothstep(-0.45, 0.35, o.y); // a window reflected on the pane
      float al = diffuseColor.a * (1.05 + 0.55 * veil + t * 0.35) + (front * 0.18 + back * 0.12 + fz * 0.25 + heart * 0.2 + caus * 0.08 + glint * 0.1 * (1.0 - abs(n.y))) * clamp(diffuseColor.a * 2.6, 0.12, 1.0); al *= mix(0.40, 1.0, uLight); // an empty block stays a frame you can see through
      if (uState > 0.5 && uState < 1.5) { float dash = step(0.5, fract((o.x + o.y + o.z) * 3.0 - uTime * 0.6)); al *= 0.55 + 0.35 * dash; c += lamp * dash * 0.5 * (front + 0.15); } // waiting: the light walks along the glass
      else if (uState > 1.5 && uState < 2.5) { float cr = smoothstep(0.10, 0.02, texture(uSurfN, (abs(n.y) > 0.5 ? o.xz : abs(n.x) > 0.5 ? o.zy : o.xy) * 0.33 + 0.21).b); c = mix(c, vec3(1.0, 0.75, 0.65) * 1.1, cr * 0.75); al = max(al, cr * 0.9); } // refused: cracked
      else if (uState > 2.5) { vec2 q = (abs(n.y) > 0.5 ? o.xz : abs(n.x) > 0.5 ? o.zy : o.xy); vec2 g = abs(fract(vec2(q.x + q.y, q.x - q.y) * 3.0) - 0.5); float la = smoothstep(0.46, 0.5, max(g.x, g.y)); c += (tint * 0.6 + 0.25) * la * 0.35; al += la * 0.22; } // sealed: a golden lattice
      outgoingLight = min(c, vec3(6.0)); diffuseColor.a = clamp(al, 0.0, 0.97);
    }\n#include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => (key ? key.call(m) : '') + '|jewel'; return m;
}
/** frame of a block: twelve rails, eight corner studs. `sealed` adds a clasp in the middle of each rail */
const cageGeo = sealed => once('blkc' + (sealed ? 1 : 0), () => {
  const b = new Builder(), s = 0.487, t = sealed ? 0.072 : 0.056, L = 0.8; for (const a of [-s, s]) for (const c of [-s, s]) { b.add(G.box(L, t, t), '#fff', xf(0, a, c), 'metal'); b.add(G.box(t, L, t), '#fff', xf(a, 0, c), 'metal'); b.add(G.box(t, t, L), '#fff', xf(a, c, 0), 'metal'); if (sealed) { b.add(G.box(0.17, 0.115, 0.115), '#fff', xf(0, a, c), 'metal'); b.add(G.box(0.115, 0.17, 0.115), '#fff', xf(a, 0, c), 'metal'); b.add(G.box(0.115, 0.115, 0.17), '#fff', xf(a, c, 0), 'metal'); } }
  for (const x of [-1, 1]) for (const y of [-1, 1]) for (const z of [-1, 1]) { b.add(G.box(0.135, 0.135, 0.135), '#fff', xf(x * 0.462, y * 0.462, z * 0.462), 'metal'); }
  return b.build().userData.lit.geometry;
});
/** small brilliant: the light in the heart of a block */
const sparkGeo = () => once('blko', () => { const p = [[0, 1], [0.42, 0.52], [0.62, 0.08], [0.62, -0.08], [0.36, -0.55], [0, -1]].map(([x, y]) => new THREE.Vector2(x * 0.24, y * 0.24)); return new THREE.LatheGeometry(p, 6); });
const near = (a, b) => { const x = new THREE.Color(a), y = new THREE.Color(b); return Math.abs(x.r - y.r) + Math.abs(x.g - y.g) + Math.abs(x.b - y.b) < 0.02; };
/**
 * A chain block: a lantern of glass with a glowing heart. This is THE recurring object of the game.
 * kind: 'sys' | 'btc' | 'nevm' | 'zk'. Returns a Group with .setGlow(k), .setColor(hex), .setState('' | 'pending' | 'bad' | 'locked'), .core, .shell
 */
export function block(kind = 'sys', size = 2, { hash = null, logo = kind === 'sys', opacity = 0.42 } = {}) {
  const col = { sys: PAL.sys, btc: PAL.btc, nevm: PAL.nevm, zk: PAL.zk }[kind] || kind, g = new THREE.Group(), white = new THREE.Color('#fff');
  const sm = patch(new THREE.MeshStandardMaterial({ color: col, transparent: true, opacity, depthWrite: false, roughness: 0.3, metalness: 0.05, emissive: col, emissiveIntensity: 0.35 }), { rim: 0.12 }), shell = new THREE.Mesh(once('blk', () => G.rbox(0.985, 0.985, 0.985, 0.085, 2)), jewel(sm)); shell.castShadow = true;
  const cage = mesh(cageGeo(false), newMat(new THREE.Color(col).lerp(white, 0.1), { emissive: col, ei: 0.2, kind: 'metal' }), { receive: false });
  const core = new THREE.Mesh(sparkGeo(), glowMat(col, 2.6)), halo = glow(col, 1.9, 0.3), ph = Math.random() * 6; core.onBeforeRender = () => { const t = uniforms.uTime.value; core.rotation.set(Math.sin(t * 0.7 + ph) * 0.25, t * 0.9 + ph, 0); };
  g.add(cage, shell, core, halo);
  if (logo || hash) {
    const m = new THREE.MeshBasicMaterial({ map: hash ? glyphTex(hash) : logoTex(), transparent: true, depthWrite: false }); m.color.copy(lum(new THREE.Color(col).lerp(white, 0.72), 0.98)); patch(m, { rim: 0 });
    // a drawing to compare is engraved on the glass, the emblem floats inside it
    const z = hash ? 0.512 : 0.4, pg = once('blkp' + z, () => { const L = []; for (let i = 0; i < 4; i++) L.push(new THREE.PlaneGeometry(0.62, 0.62).translate(0, 0, z).rotateY(i * Math.PI / 2)); return mergeGeometries(L); });
    const f = new THREE.Mesh(pg, m); g.add(f); g.userData.face = f;
  }
  g.scale.setScalar(size);
  Object.assign(g.userData, { core, shell, cage, halo, kind });
  g.setGlow = k => { sm.userData.light.value = Math.min(1, Math.max(0, k * 1.7)); core.scale.setScalar(0.4 + 0.6 * k); core.material.color.copy(lum(col, 0.35 + 2.3 * k)); halo.material.opacity = 0.3 * k; shell.material.emissiveIntensity = 0.05 + 0.32 * k; cage.material.emissiveIntensity = 0.04 + 0.2 * k; };
  g.setState = s => { const v = { pending: 1, bad: 2, locked: 3 }[s] || 0; sm.userData.state.value = v; cage.geometry = cageGeo(v === 3); return g; };
  g.setColor = h => { shell.material.color.set(h); shell.material.emissive.set(h); cage.material.emissive.set(h); cage.material.color.set(h).lerp(white, 0.1); core.material.color.copy(lum(h, 2.4)); halo.material.color.set(h); if (near(h, PAL.lock)) { cage.material.color.set('#f6c64c'); cage.material.emissive.set('#ffae2a'); shell.material.color.set('#ffcf3c'); shell.material.emissive.set('#ffc43a'); } g.setState(near(h, PAL.lock) ? 'locked' : near(h, PAL.bad) ? 'bad' : ''); };
  return g;
}

/**
 * A person of the archipelago (see people.js). The keepers of the islands are recognised by their cloak; anybody else is a passer-by drawn from `seed`.
 * Returns a Group with .bob(t), .update(dt, t), .talk(on), .emote(name), .look(point | null), .walk(k), .sit(on)
 */
export const villager = (cloak = '#3f56b0', o = {}) => person(cloak, o);

// ---------- architecture helpers that draw into a Builder ----------
/** the calm disc of a plaza: a flat top, a rim that sinks slowly into the meadow, a foot under the ground. It carries its own coordinates (metres from the centre, radius) for the rings drawn by its matter,
 *  and the colour of the grass around it, in one number */
function disc(r, lawn = 0) {
  const n = fine() ? 128 : 72, prof = [[0, 0, 0, 1], [r - 1, 0, 0, 1], [r - 0.55, -0.012, 0.05, 0.998], [r - 0.15, -0.045, 0.10, 0.995], [r + 0.15, -0.09, 0.18, 0.984], [r + 0.5, -0.26, 0.5, 0.86], [r + 0.8, -1.6, 1, 0.1]], P = [], N = [], U = [];
  for (let j = 0; j < prof.length - 1; j++) for (let i = 0; i < n; i++) { const v = (q, k) => { const a = (i + k) / n * Math.PI * 2, c = Math.cos(a), s = Math.sin(a); P.push(c * q[0], q[1], -s * q[0]); N.push(c * q[2], q[3], -s * q[2]); U.push(c * q[0], -s * q[0], r, lawn); }, a = prof[j], b = prof[j + 1]; v(a, 0); v(b, 0); v(b, 1); if (a[0] > 0) { v(a, 0); v(b, 1); v(a, 1); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.userData.aU = new Float32Array(U); return g;
}
/** hanging rope between two points */
export function rope(b, p, q, sag = 0.3, r = 0.03, color = '#c9a273', n = 10) { const P = new THREE.Vector3(...p), Q = new THREE.Vector3(...q), m = P.clone().lerp(Q, 0.5); m.y -= sag * 2; return b.add(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(P, m, Q), n, r, 5), color, null, 'rope'); }
/** cloth banner hanging from its top edge, slightly curved, with a hem and a pointed or straight foot */
export function banner(b, w, h, color, m, { hem = '#e6b565', tail = true, fold = 0.12 } = {}) {
  const strip = (x0, x1, y0, y1, z, cut) => { const P = [], n = 8, k = 6, at = (i, j) => { const u = x0 + (x1 - x0) * i / n, v = j / k, foot = cut ? (1 - Math.abs(u) / (w / 2)) * w * 0.32 : 0, y = y0 + (y1 - foot - y0) * v; return [u, y, Math.sin(u / w * 9) * fold * 0.4 * v + v * v * fold + z]; }; for (let i = 0; i < n; i++) for (let j = 0; j < k; j++) { const q = [at(i, j), at(i, j + 1), at(i + 1, j + 1), at(i + 1, j)]; P.push(...q[0], ...q[1], ...q[2], ...q[0], ...q[2], ...q[3]); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.computeVertexNormals(); return g; };
  for (const s of [1, -1]) { const g = strip(-w / 2, w / 2, 0, -h, 0.012 * s, tail), t = strip(-w / 2, w / 2, 0, -0.1, 0.02 * s, false); if (s < 0) for (const q of [g, t]) { const p = q.attributes.position; for (let i = 0; i < p.count; i += 3) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i); p.setXYZ(i, p.getX(i + 1), p.getY(i + 1), p.getZ(i + 1)); p.setXYZ(i + 1, x, y, z); } q.computeVertexNormals(); } b.add(g, color, m, 'cloth'); b.add(t, hem, m, 'cloth'); }
  b.add(new THREE.CylinderGeometry(0.035, 0.035, w + 0.24, 8).rotateZ(Math.PI / 2), PAL.woodD, m, 'wood'); for (const s of [-1, 1]) b.add(G.sph(0.065, 8, 6), hem, (m ? m.clone() : new THREE.Matrix4()).multiply(xf(s * (w / 2 + 0.13), 0, 0)), 'brass'); return b;
}
/** a soft gable: two thin slopes that meet, w wide, h high, d deep. The foot of the slopes is at y = 0 */
export const arch = {
  /** a small house of lime and stone under old slates, its door towards +z */
  house(b, x, y, z, ry = 0, s = 1, roof = PAL.roof, wall = PAL.plaster) { const M = new THREE.Matrix4().makeRotationY(ry).setPosition(x, y, z).scale(new THREE.Vector3(s, s, s)); house(b, M, { tone: roof, wall, seed: Math.round(Math.abs(x * 3 + z)) % 97 }); },
  /** a garden lantern. h is the height of the tall lamps it replaces */
  lamp(b, x, y, z, h = 2.2, col = PAL.lamp) { lantern(b, xf(x, y, z, 0, x * 1.7 + z, 0), 0.26 + h * 0.16, new THREE.Color(col).lerp(_c.set(PAL.lamp), 0.7)); },
  /** the plaza of an island, its top at y: worn paving that the meadow invades from the rim. style: 'rings', 'slabs', 'herringbone' (bricks), 'deck' (boards), 'gravel' (raked), drawn by surface.js. c1 leans its tone a little ; grass: two tones of the island */
  plaza(b, r, y = 0, c1 = PAL.stoneL, style = 'rings', grass = ['#6c8040', '#546c33']) { const g = disc(r, _c.set(grass[0]).lerp(new THREE.Color(grass[1]), 0.5).lerp(new THREE.Color(grass[2] || '#97995a'), 0.38).multiplyScalar(1.08).toArray().reduce((n, v) => n * 64 + Math.round(Math.sqrt(v) * 63), 0)), c = new THREE.Color({ herringbone: '#94644d', deck: PAL.wood, gravel: '#c4bdae' }[style] || PAL.stoneL).lerp(tone(_c.set(c1)), 0.12); g.userData.style = PAVING[style] || 0; c.pure = true; b.add(g, c, xf(0, y, 0), 'plaza'); },
  /** a flight of thin pale steps going down */
  stairs(b, x, y, z, ry, n, w = 3, c = PAL.stoneL) { const M = new THREE.Matrix4().makeRotationY(ry).setPosition(x, y, z), k = new THREE.Color(c).lerp(_c.set(PAL.stoneL), 0.7); for (let i = 0; i < n; i++) b.add(G.rbox(w, 0.36, 0.72, 0.045), k, M.clone().multiply(xf(0, -(i + 1) * 0.3 + 0.12, i * 0.55 + 0.03)), 'floor'); },
  /** a landing stage of old boards, from (x, y, z) towards ry */
  dock(b, x, y, z, ry, len = 9, w = 2.2) { dock(b, new THREE.Matrix4().makeRotationY(ry).setPosition(x, y, z).multiply(xf(0, 0, -0.27)), len, w, { seed: Math.round(Math.abs(x + z * 5)) % 97 }); },
};

