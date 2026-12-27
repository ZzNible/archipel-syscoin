// Building blocks shared by every island and every mini-game.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { SVGLoader } from 'three/addons/loaders/SVGLoader.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { patch, uniforms } from './env.js';
import { rng } from './noise.js';
import { surface, annotate, writeSurface, dress, kindOf, KIND, noiseTile } from './surface.js';
import { person } from './people.js';

export { THREE, rng, surface, KIND };

/** Palette. Each kind of energy keeps one colour in the whole game. */
export const PAL = {
  sys: '#2f6bff', sysLight: '#8fb4ff', btc: '#ff9a2e', btcLight: '#ffd08a', nevm: '#a071ff', nevmLight: '#d3bcff',
  zk: '#2fe0b5', zkLight: '#a9f7e0', pali: '#ff7fa8', paliLight: '#ffc4d6', lock: '#ffe28a', bad: '#ff4b4b', ok: '#7dffb0',
  lamp: '#ffb655', paper: '#fff4df', ink: '#1a1d4a',
  stone: '#8b83a8', stoneL: '#b9b0cf', stoneD: '#5a5480', wood: '#8a5a44', woodD: '#5e3b3a', sand: '#e9c89a', grass: '#6f9a63', grassD: '#47735c',
  roof: '#d9644f', roofB: '#4563b8', plaster: '#f3dcc0', metal: '#6f7ba6', dark: '#2b2a52', snow: '#eef2ff',
};

// ---------- materials (shared, so that everything batches well) ----------
const cache = new Map();
const once = (k, f) => { if (!cache.has(k)) cache.set(k, f()); return cache.get(k); };
/** Vertex-coloured material used for all architecture; each piece brings its own matter (see surface.js). */
export const matFlat = () => once('flat', () => surface(patch(new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: false }))));
export const matSway = () => once('sway', () => surface(patch(new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true, side: THREE.DoubleSide }), { sway: 0.03, rim: 0.1 })));
/** Unlit vertex colours, values above 1 feed the bloom. */
export const matGlow = () => once('glow', () => patch(new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: true }), { rim: 0 }));
export function mat(color, o = {}) { return once(JSON.stringify([color, o]), () => newMat(color, o)); }
/** Same as mat() but never shared: use it when the material is animated. kind: 'wood' | 'stone' | 'brass'... forces the matter, null = guessed from the colour */
export function newMat(color, o = {}) {
  const { flat = false, emissive = '#000', ei = 1, rough = 0.6, metal = 0, opacity = 1, rim = 0.22, sway = 0, side = THREE.FrontSide, unlit = false, kind = null, soft = false } = o;
  const base = { color, transparent: opacity < 1, opacity, side };
  if (opacity < 1) base.depthWrite = false;
  const m = unlit ? new THREE.MeshBasicMaterial(base)
    : (metal > 0 || o.rough != null) ? new THREE.MeshStandardMaterial({ ...base, flatShading: flat, emissive, emissiveIntensity: ei, roughness: rough, metalness: metal })
      : new THREE.MeshLambertMaterial({ ...base, flatShading: flat, emissive, emissiveIntensity: ei });
  patch(m, { rim: unlit ? 0 : rim, sway }); if (unlit) return m;
  const lit = o.emissive != null && ei > 0.5; // things that shine keep a quiet skin
  return surface(m, { kind: kind ? KIND[kind] : opacity < 1 || lit ? KIND.plain : kindOf(color), soft, force: !!kind || opacity < 1 || lit });
}
/** Emissive colour, k > 1 blooms. */
export const lum = (hex, k = 1.6) => new THREE.Color(hex).multiplyScalar(k);
export function glowMat(hex, k = 1.8, opacity = 1) {
  const m = new THREE.MeshBasicMaterial({ transparent: opacity < 1, opacity, depthWrite: opacity >= 1 });
  m.color.copy(lum(hex, k)); return patch(m, { rim: 0 });
}

// ---------- geometry ----------
/** one place repaints the whole archipelago: pale, warm, a little colour left */
const lin = v => v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
export function tone(c) {
  const r = c.r, g = c.g, b = c.b, l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b), m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b), s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  let L = 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, A = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, B = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s, C = Math.hypot(A, B), h = Math.atan2(B, A) * 180 / Math.PI; if (h < 0) h += 360;
  const violet = Math.max(0, 1 - Math.abs(((h - 295 + 540) % 360) - 180) / 42); // violets become pale warm stone
  L = 0.30 + 0.70 * Math.pow(L, 0.86); C *= 0.82 * (1 - 0.86 * violet); const H = (h * (1 - violet) + 75 * violet) * Math.PI / 180; L += 0.05 * violet; A = Math.cos(H) * C; B = Math.sin(H) * C; if (violet > 0.3) { A += 0.004; B += 0.010; }
  const l2 = (L + 0.3963377774 * A + 0.2158037573 * B) ** 3, m2 = (L - 0.1055613458 * A - 0.0638541728 * B) ** 3, s2 = (L - 0.0894841775 * A - 1.291485548 * B) ** 3; const q = v => Math.min(1, Math.max(0, v));
  return c.setRGB(q(4.0767416621 * l2 - 3.3077115913 * m2 + 0.2309699292 * s2), q(-1.2684380046 * l2 + 2.6097574011 * m2 - 0.3413193965 * s2), q(-0.0041960863 * l2 - 0.7034186147 * m2 + 1.707614701 * s2), THREE.LinearSRGBColorSpace);
}
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _c = new THREE.Color();
export function xf(x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) {
  return new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), _q.setFromEuler(_e.set(rx, ry, rz)), new THREE.Vector3(sx, sy, sz));
}
export const G = {
  box: (w = 1, h = 1, d = 1) => new THREE.BoxGeometry(w, h, d),
  /** box whose base sits on y = 0 */
  slab: (w = 1, h = 1, d = 1) => new THREE.BoxGeometry(w, h, d).translate(0, h / 2, 0),
  cyl: (rt = 1, rb = 1, h = 1, s = 10) => new THREE.CylinderGeometry(rt, rb, h, s >= 9 && s <= 16 && Math.max(rt, rb) > 0.4 ? Math.round(s * 1.5) : s).translate(0, h / 2, 0),
  cone: (r = 1, h = 1, s = 8) => new THREE.ConeGeometry(r, h, s).translate(0, h / 2, 0),
  sph: (r = 1, s = 10, t = 8) => new THREE.SphereGeometry(r, s, t),
  dome: (r = 1, s = 20, t = 8) => new THREE.SphereGeometry(r, s, t, 0, Math.PI * 2, 0, Math.PI / 2),
  ico: (r = 1, d = 0) => new THREE.IcosahedronGeometry(r, d),
  oct: (r = 1) => new THREE.OctahedronGeometry(r, 0),
  tor: (r = 1, t = 0.1, s = 6, n = 32) => new THREE.TorusGeometry(r, t, s, n),
  ring: (a, b, n = 48) => new THREE.RingGeometry(a, b, n).rotateX(-Math.PI / 2),
  arch: (w, h, d, t) => { // flat arch with a semicircular opening
    const s = new THREE.Shape(); s.moveTo(-w / 2, 0); s.lineTo(-w / 2, h); s.lineTo(w / 2, h); s.lineTo(w / 2, 0);
    s.lineTo(w / 2 - t, 0); const r = w / 2 - t; s.lineTo(r, h - t - r); s.absarc(0, h - t - r, r, 0, Math.PI, false); s.lineTo(-r, 0); s.closePath();
    return new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false, curveSegments: 10 }).translate(0, 0, -d / 2);
  },
  rock: (r = 1, seed = 1, d = 1) => { const g = new THREE.IcosahedronGeometry(r, d), p = g.attributes.position, R = rng(seed), map = new Map();
    for (let i = 0; i < p.count; i++) { const k = [p.getX(i), p.getY(i), p.getZ(i)].map(v => v.toFixed(3)).join(); if (!map.has(k)) map.set(k, 0.72 + R() * 0.5); const s = map.get(k); p.setXYZ(i, p.getX(i) * s, p.getY(i) * s * 0.8, p.getZ(i) * s); } return g; },
  /** rounded box with soft normals, centred */
  rbox: (w, h, d, r = 0.12, seg = 2) => new RoundedBoxGeometry(w, h, d, seg, r),
  tube: (pts, r = 0.1, n = 40, s = 6) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), n, r, s),
};

/** Merge many coloured primitives into one mesh (one draw call). */
export class Builder {
  constructor(seed = 0) { this.g = []; this.e = []; this.n = seed; }
  _add(list, geo, color, m, k = 1, kind = null) {
    const lit = list === this.g; let g = geo.index ? geo.toNonIndexed() : geo.clone(), s = null; const fn = typeof color === 'function', n = g.attributes.position.count, a = new Float32Array(n * 3), p = g.attributes.position;
    if (lit) { // which matter, and where each point lies on its piece
      let id = kind == null ? 0 : typeof kind === 'number' ? kind : KIND[kind] ?? 0; if (kind == null) { if (fn) { const o = Math.floor(n / 2); id = kindOf(color(p.getX(o), p.getY(o), p.getZ(o), o), geo); if ((id === KIND.brass && !/^(Box|Cylinder|Torus|Tube|Extrude|RoundedBox|Lathe|Shape)/.test(geo.type)) || id === KIND.tile) id = KIND.stone; } else id = kindOf(color, geo); }
      const seed = (this.n++ * 37 + 11) % 256; if (geo.userData.aU) { const S = new Uint8Array(n * 4); for (let i = 0; i < n; i++) { S[i * 4] = id; S[i * 4 + 1] = seed; S[i * 4 + 3] = 2; } s = { S, U: geo.userData.aU }; } else s = annotate(geo, g, m, id, seed);
    }
    if (m) g.applyMatrix4(m);
    for (const q of Object.keys(g.attributes)) if (q !== 'position' && q !== 'normal') g.deleteAttribute(q);
    if (!g.attributes.normal) g.computeVertexNormals();
    if (fn) { for (let i = 0; i < n; i++) { _c.set(color(p.getX(i), p.getY(i), p.getZ(i), i)); if (lit) tone(_c); a[i * 3] = _c.r * k; a[i * 3 + 1] = _c.g * k; a[i * 3 + 2] = _c.b * k; } }
    else { _c.set(color); if (lit) tone(_c); for (let i = 0; i < n; i++) { a[i * 3] = _c.r * k; a[i * 3 + 1] = _c.g * k; a[i * 3 + 2] = _c.b * k; } }
    g.setAttribute('color', new THREE.BufferAttribute(a, 3)); g.userData = { s }; list.push(g); return this;
  }
  /** lit primitive. kind: name of the matter ('stone', 'wood', 'plaster', 'tile', 'brass', 'iron', 'cloth', 'paper', 'leaf', 'leather', 'straw', 'rope', 'floor', 'plain'), guessed from the colour when left out */
  add(geo, color, m, kind = null) { return this._add(this.g, geo, color, m, 1, kind); }
  /** glowing primitive */
  glow(geo, color, m, k = 1.7) { return this._add(this.e, geo, color, m, k); }
  build({ cast = true, receive = true, material } = {}) {
    const grp = new THREE.Group();
    if (this.g.length) { for (const g of this.g) { if (g.userData.s) writeSurface(g, g.userData.s); g.userData = {}; } const me = new THREE.Mesh(mergeGeometries(this.g), material || matFlat()); me.castShadow = cast; me.receiveShadow = receive; grp.add(me); grp.userData.lit = me; }
    if (this.e.length) { const me = new THREE.Mesh(mergeGeometries(this.e), matGlow()); grp.add(me); grp.userData.glow = me; }
    this.g = []; this.e = []; return grp;
  }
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
export function glow(color, size = 3, opacity = 0.8) {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), color, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false }));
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
/** slab of a paved ring, with its own coordinates so that the worn border follows the curve */
function arcSlab(r0, r1, a0, a1, h, seg) {
  const P = [], N = [], U = [], rm = (r0 + r1) / 2, am = (a0 + a1) / 2, hu = (a1 - a0) / 2 * rm, hv = (r1 - r0) / 2, at = (r, a, y) => [Math.cos(a) * r, y, -Math.sin(a) * r];
  const quad = (p, n, u) => { for (const i of [0, 1, 2, 0, 2, 3]) { P.push(...p[i]); N.push(...n[i % n.length]); U.push(...u[i]); } }, ch = Math.min(0.045, hv * 0.3);
  for (let i = 0; i < seg; i++) {
    const a = a0 + (a1 - a0) * i / seg, b = a0 + (a1 - a0) * (i + 1) / seg, ua = (a - am) * rm, ub = (b - am) * rm, up = [[0, 1, 0]], q = Math.max(r0, 0.001);
    quad([at(q, a, h), at(r1 - ch, a, h), at(r1 - ch, b, h), at(q, b, h)], up, [[ua, -hv, hu, hv], [ua, hv - ch, hu, hv], [ub, hv - ch, hu, hv], [ub, -hv, hu, hv]]);
    const n = [[Math.cos(a) * 0.7, 0.7, -Math.sin(a) * 0.7]]; quad([at(r1 - ch, a, h), at(r1, a, h - ch), at(r1, b, h - ch), at(r1 - ch, b, h)], n, [[ua, hv - ch, hu, hv], [ua, hv, hu, hv], [ub, hv, hu, hv], [ub, hv - ch, hu, hv]]);
    const o = [[Math.cos(a), 0, -Math.sin(a)]]; quad([at(r1, a, h - ch), at(r1, a, 0), at(r1, b, 0), at(r1, b, h - ch)], o, [[ua, hv, hu, hv], [ua, hv, hu, hv], [ub, hv, hu, hv], [ub, hv, hu, hv]]);
    if (r0 > 0.01) { const m = [[-Math.cos(a), 0, Math.sin(a)]]; quad([at(r0, a, 0), at(r0, a, h), at(r0, b, h), at(r0, b, 0)], m, [[ua, -hv, hu, hv], [ua, -hv, hu, hv], [ub, -hv, hu, hv], [ub, -hv, hu, hv]]); }
  }
  for (const [a, s] of [[a0, -1], [a1, 1]]) { const u = (a - am) * rm, n = [[-Math.sin(a) * s, 0, -Math.cos(a) * s]], q = [at(r0, a, 0), at(r1, a, 0), at(r1, a, h), at(r0, a, h)], w = [[u, -hv, hu, hv], [u, hv, hu, hv], [u, hv, hu, hv], [u, -hv, hu, hv]]; quad(s < 0 ? q : q.reverse(), n, s < 0 ? w : w.reverse()); }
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
const DARKWOOD = '#5e4038';
export const arch = {
  house(b, x, y, z, ry = 0, s = 1, roof = PAL.roof, wall = PAL.plaster) {
    const M = new THREE.Matrix4().makeRotationY(ry).setPosition(x, y, z).scale(new THREE.Vector3(s, s, s)), at = m => M.clone().multiply(m), D = new THREE.Color(roof).multiplyScalar(0.7);
    b.add(G.slab(2.62, 0.5, 2.22), PAL.stone, at(xf(0, -0.5, 0)), 'stone'); b.add(G.slab(2.4, 1.72, 2), wall, at(xf(0, -0.1, 0)), 'plaster');
    // timber frame
    for (const i of [-1, 1]) for (const j of [-1, 1]) b.add(G.slab(0.16, 1.72, 0.16), DARKWOOD, at(xf(i * 1.17, -0.08, j * 0.97)), 'wood');
    for (const j of [-1, 1]) { b.add(G.box(2.36, 0.13, 0.12), DARKWOOD, at(xf(0, 1.55, j * 1.0)), 'wood'); b.add(G.box(2.36, 0.12, 0.1), DARKWOOD, at(xf(0, 0.04, j * 1.0)), 'wood'); b.add(G.box(0.12, 0.13, 1.96), DARKWOOD, at(xf(j * 1.2, 1.55, 0)), 'wood'); }
    b.add(G.box(0.1, 1.1, 0.07), DARKWOOD, at(xf(-0.02, 0.8, 1.0)), 'wood');
    // roof: overhanging eaves, tiles, a finial
    b.add(new THREE.CylinderGeometry(1.75, 1.86, 0.14, 4, 1).rotateY(Math.PI / 4), D, at(xf(0, 1.62, 0, 0, 0, 0, 1.12, 1, 0.98)), 'wood'); b.add(new THREE.CylinderGeometry(0.07, 1.78, 1.24, 4, 1).rotateY(Math.PI / 4), roof, at(xf(0, 2.3, 0, 0, 0, 0, 1.12, 1, 0.98)), 'tile'); b.add(G.sph(0.1, 8, 6), '#e6b565', at(xf(0, 2.97, 0)), 'brass');
    b.add(G.slab(0.32, 0.86, 0.32), PAL.stone, at(xf(0.6, 2.0, -0.3)), 'stone'); b.add(G.slab(0.42, 0.1, 0.42), PAL.stoneD, at(xf(0.6, 2.84, -0.3)), 'stone');
    // door and windows
    b.add(G.slab(0.64, 1.04, 0.07), DARKWOOD, at(xf(-0.55, -0.12, 0.99)), 'wood'); b.add(G.slab(0.5, 0.95, 0.09), '#8a4f3c', at(xf(-0.55, -0.12, 1.0)), 'wood'); b.add(G.sph(0.035, 6, 5), '#e6b565', at(xf(-0.38, 0.36, 1.06)), 'brass'); b.add(G.slab(0.8, 0.14, 0.36), PAL.stoneL, at(xf(-0.55, -0.28, 1.16)), 'stone');
    const win = (m, w = 0.42) => { b.glow(G.box(w, 0.42, 0.05), PAL.lamp, m, 1.5); for (const i of [-1, 1]) { b.add(G.box(0.06, 0.52, 0.1), DARKWOOD, m.clone().multiply(xf(i * (w / 2 + 0.02), 0, 0.01)), 'wood'); b.add(G.box(0.19, 0.46, 0.04), D, m.clone().multiply(xf(i * (w / 2 + 0.16), 0, 0.02)), 'wood'); } b.add(G.box(w + 0.1, 0.06, 0.1), DARKWOOD, m.clone().multiply(xf(0, 0.24, 0.01)), 'wood'); b.add(G.box(w + 0.18, 0.07, 0.16), DARKWOOD, m.clone().multiply(xf(0, -0.24, 0.03)), 'wood'); b.add(G.box(0.035, 0.42, 0.07), DARKWOOD, m, 'wood'); b.add(G.box(w, 0.035, 0.07), DARKWOOD, m, 'wood'); };
    win(at(xf(0.5, 0.85, 1.01))); win(at(xf(1.21, 0.85, 0, 0, Math.PI / 2))); win(at(xf(-1.21, 0.85, 0.1, 0, -Math.PI / 2)));
  },
  lamp(b, x, y, z, h = 2.2, col = PAL.lamp) {
    b.add(G.cyl(0.15, 0.19, 0.14, 8), PAL.stoneD, xf(x, y, z), 'stone'); b.add(G.cyl(0.05, 0.075, h, 8), PAL.dark, xf(x, y, z), 'iron'); b.add(G.cyl(0.085, 0.06, 0.12, 8), '#b98a4a', xf(x, y + h * 0.62, z), 'brass'); b.add(G.cyl(0.17, 0.08, 0.07, 8), PAL.dark, xf(x, y + h - 0.05, z), 'iron');
    for (const i of [-1, 1]) for (const j of [-1, 1]) b.add(G.box(0.025, 0.34, 0.025), PAL.dark, xf(x + i * 0.125, y + h + 0.18, z + j * 0.125), 'iron'); b.add(G.box(0.34, 0.05, 0.34), PAL.dark, xf(x, y + h + 0.36, z), 'iron'); b.add(G.cone(0.25, 0.2, 4), PAL.dark, xf(x, y + h + 0.38, z, 0, Math.PI / 4), 'iron'); b.add(G.sph(0.045, 6, 5), '#b98a4a', xf(x, y + h + 0.6, z), 'brass');
    b.glow(G.box(0.2, 0.31, 0.2), col, xf(x, y + h + 0.17, z), 2.3);
  },
  /** round paved plaza: worn slabs in rings, thin brass inlays between them, top at y */
  plaza(b, r, y = 0, c1 = PAL.stoneL, c2 = PAL.stone, rings = 4) {
    b.add(G.cyl(r, r + 0.8, 1.6, 48), new THREE.Color(c2).multiplyScalar(0.72), xf(0, y - 1.62, 0), 'stone');
    const R = rng(r * 100 | 0), a = new THREE.Color(c1), d = new THREE.Color(c2), hue = new THREE.Color();
    for (let i = 0; i < rings; i++) { const r0 = r * i / rings, r1 = r * (i + 1) / rings - 0.09, n = Math.max(6, Math.round((i + 0.7) * 8)), seg = Math.max(3, Math.ceil(54 / n));
      for (let k = 0; k < n; k++) { const a0 = k / n * Math.PI * 2 + i * 0.2, a1 = (k + 0.965) / n * Math.PI * 2 + i * 0.2, h = 0.1 + R() * 0.05, t = R() * 0.6, key = i > 0 && i < rings - 1 && k % 4 === 0 ? 0.2 : 0;
        b.add(arcSlab(r0 > 0.01 ? r0 : 0, r1, a0, a1, h, seg), hue.copy(a).lerp(d, Math.min(1, t + key)).multiplyScalar(1.06 - 0.14 * i / rings).clone(), xf(0, y - 0.07, 0), 'floor'); }
      if (i < rings - 1) b.add(G.ring(r1 + 0.012, r1 + 0.078, 72), '#c08a4a', xf(0, y + 0.022, 0), 'brass'); }
  },
  stairs(b, x, y, z, ry, n, w = 3, c = PAL.stoneL) { const M = new THREE.Matrix4().makeRotationY(ry).setPosition(x, y, z), k = new THREE.Color(c).multiplyScalar(0.8); for (let i = 0; i < n; i++) { b.add(G.slab(w, 0.24, 0.62), k, M.clone().multiply(xf(0, -(i + 1) * 0.3, i * 0.55)), 'stone'); b.add(G.slab(w + 0.08, 0.09, 0.67), c, M.clone().multiply(xf(0, -(i + 1) * 0.3 + 0.23, i * 0.55 + 0.015)), 'floor'); } },
  dock(b, x, y, z, ry, len = 9, w = 2.2) {
    const M = new THREE.Matrix4().makeRotationY(ry).setPosition(x, y, z), at = m => M.clone().multiply(m), R = rng(len * 31 + w * 7 | 0); for (let i = 0; i < len / 0.55; i++) b.add(G.box(w + (R() - 0.5) * 0.14, 0.12, 0.47), i % 3 ? PAL.wood : '#a06d4e', at(xf((R() - 0.5) * 0.05, (R() - 0.5) * 0.02, i * 0.55, 0, (R() - 0.5) * 0.03, 0)), 'wood');
    for (const s of [-1, 1]) b.add(G.box(0.16, 0.16, len), PAL.woodD, at(xf(s * w * 0.36, -0.14, len / 2 - 0.2)), 'wood');
    let prev = {}; for (let i = 0; i <= len; i += 3) for (const s of [-1, 1]) { b.add(G.cyl(0.13, 0.15, 3.4, 8), PAL.woodD, at(xf(s * w * 0.48, -2.6, i)), 'wood'); b.add(G.cyl(0.15, 0.15, 0.05, 8), '#8d6250', at(xf(s * w * 0.48, 0.8, i)), 'wood'); b.add(G.tor(0.15, 0.028, 5, 12).rotateX(Math.PI / 2), '#c9a273', at(xf(s * w * 0.48, 0.55, i)), 'rope'); const p = new THREE.Vector3(s * w * 0.48, 0.55, i).applyMatrix4(M); if (prev[s]) rope(b, prev[s].toArray(), p.toArray(), 0.16, 0.026); prev[s] = p; }
  },
};
