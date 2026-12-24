// Building blocks shared by every island and every mini-game.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { SVGLoader } from 'three/addons/loaders/SVGLoader.js';
import { patch } from './env.js';
import { rng } from './noise.js';

export { THREE, rng };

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
/** Vertex-coloured flat material used for all architecture. */
export const matFlat = () => once('flat', () => patch(new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true })));
export const matSway = () => once('sway', () => patch(new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true, side: THREE.DoubleSide }), { sway: 0.03, rim: 0.1 }));
/** Unlit vertex colours, values above 1 feed the bloom. */
export const matGlow = () => once('glow', () => patch(new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: true }), { rim: 0 }));
export function mat(color, o = {}) {
  const { flat = true, emissive = '#000', ei = 1, rough = 0.6, metal = 0, opacity = 1, rim = 0.22, sway = 0, side = THREE.FrontSide, unlit = false } = o;
  const k = JSON.stringify([color, o]);
  return once(k, () => newMat(color, { flat, emissive, ei, rough, metal, opacity, rim, sway, side, unlit }));
}
/** Same as mat() but never shared: use it when the material is animated. */
export function newMat(color, o = {}) {
  const { flat = true, emissive = '#000', ei = 1, rough = 0.6, metal = 0, opacity = 1, rim = 0.22, sway = 0, side = THREE.FrontSide, unlit = false } = o;
  const base = { color, transparent: opacity < 1, opacity, side };
  if (opacity < 1) base.depthWrite = false;
  const m = unlit ? new THREE.MeshBasicMaterial(base)
    : (metal > 0 || o.rough != null) ? new THREE.MeshStandardMaterial({ ...base, flatShading: flat, emissive, emissiveIntensity: ei, roughness: rough, metalness: metal })
      : new THREE.MeshLambertMaterial({ ...base, flatShading: flat, emissive, emissiveIntensity: ei });
  return patch(m, { rim: unlit ? 0 : rim, sway });
}
/** Emissive colour, k > 1 blooms. */
export const lum = (hex, k = 1.6) => new THREE.Color(hex).multiplyScalar(k);
export function glowMat(hex, k = 1.8, opacity = 1) {
  const m = new THREE.MeshBasicMaterial({ transparent: opacity < 1, opacity, depthWrite: opacity >= 1 });
  m.color.copy(lum(hex, k)); return patch(m, { rim: 0 });
}

// ---------- geometry ----------
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _c = new THREE.Color();
export function xf(x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) {
  return new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), _q.setFromEuler(_e.set(rx, ry, rz)), new THREE.Vector3(sx, sy, sz));
}
export const G = {
  box: (w = 1, h = 1, d = 1) => new THREE.BoxGeometry(w, h, d),
  /** box whose base sits on y = 0 */
  slab: (w = 1, h = 1, d = 1) => new THREE.BoxGeometry(w, h, d).translate(0, h / 2, 0),
  cyl: (rt = 1, rb = 1, h = 1, s = 10) => new THREE.CylinderGeometry(rt, rb, h, s).translate(0, h / 2, 0),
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
  /** rounded box used for blocks */
  rbox: (w, h, d, r = 0.12, seg = 2) => { const s = new THREE.Shape(), x = w / 2 - r, y = h / 2 - r;
    s.absarc(x, y, r, 0, Math.PI / 2); s.absarc(-x, y, r, Math.PI / 2, Math.PI); s.absarc(-x, -y, r, Math.PI, Math.PI * 1.5); s.absarc(x, -y, r, Math.PI * 1.5, Math.PI * 2); s.closePath();
    return new THREE.ExtrudeGeometry(s, { depth: d - 2 * r, bevelEnabled: true, bevelThickness: r, bevelSize: r * 0.98, bevelOffset: -r * 0.98, bevelSegments: seg, curveSegments: seg + 1 }).translate(0, 0, -d / 2 + r); },
  tube: (pts, r = 0.1, n = 40, s = 6) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), n, r, s),
};

/** Merge many coloured primitives into one mesh (one draw call). */
export class Builder {
  constructor() { this.g = []; this.e = []; }
  _add(list, geo, color, m, k = 1) {
    let g = geo.index ? geo.toNonIndexed() : geo.clone();
    if (m) g.applyMatrix4(m);
    for (const n of Object.keys(g.attributes)) if (n !== 'position' && n !== 'normal') g.deleteAttribute(n);
    if (!g.attributes.normal) g.computeVertexNormals();
    const n = g.attributes.position.count, a = new Float32Array(n * 3);
    if (typeof color === 'function') { const p = g.attributes.position; for (let i = 0; i < n; i++) { _c.set(color(p.getX(i), p.getY(i), p.getZ(i), i)); a[i * 3] = _c.r * k; a[i * 3 + 1] = _c.g * k; a[i * 3 + 2] = _c.b * k; } }
    else { _c.set(color); for (let i = 0; i < n; i++) { a[i * 3] = _c.r * k; a[i * 3 + 1] = _c.g * k; a[i * 3 + 2] = _c.b * k; } }
    g.setAttribute('color', new THREE.BufferAttribute(a, 3)); list.push(g); return this;
  }
  /** lit primitive */
  add(geo, color, m) { return this._add(this.g, geo, color, m); }
  /** glowing primitive */
  glow(geo, color, m, k = 1.7) { return this._add(this.e, geo, color, m, k); }
  build({ cast = true, receive = true, material } = {}) {
    const grp = new THREE.Group();
    if (this.g.length) { const me = new THREE.Mesh(mergeGeometries(this.g), material || matFlat()); me.castShadow = cast; me.receiveShadow = receive; grp.add(me); grp.userData.lit = me; }
    if (this.e.length) { const me = new THREE.Mesh(mergeGeometries(this.e), matGlow()); grp.add(me); grp.userData.glow = me; }
    this.g = []; this.e = []; return grp;
  }
}
export function mesh(geo, material, { cast = true, receive = true, pos, rot, scale } = {}) {
  const m = new THREE.Mesh(geo, material); m.castShadow = cast; m.receiveShadow = receive;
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
export function textMesh(str, { size = 1, color = '#fff', k = 1.4, weight = 700, font = '"Syne Variable", "Figtree Variable", sans-serif' } = {}) {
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

/**
 * A chain block: a lantern of glass with a glowing heart. This is THE recurring object of the game.
 * kind: 'sys' | 'btc' | 'nevm' | 'zk'. Returns a Group with .setGlow(k), .setColor(hex), .core, .shell
 */
export function block(kind = 'sys', size = 2, { hash = null, logo = kind === 'sys', opacity = 0.42 } = {}) {
  const col = { sys: PAL.sys, btc: PAL.btc, nevm: PAL.nevm, zk: PAL.zk }[kind] || kind, g = new THREE.Group();
  const shell = mesh(once('blk', () => G.rbox(1, 1, 1, 0.1, 2)), newMat(col, { flat: false, opacity, rough: 0.3, metal: 0.05, emissive: col, ei: 0.35, rim: 0.5 }), { receive: false });
  const cage = mesh(once('blkc', () => { const b = new Builder(); const s = 0.5, t = 0.055; for (const a of [-s, s]) for (const c of [-s, s]) { b.add(G.box(1 + t, t, t), '#fff', xf(0, a, c)); b.add(G.box(t, 1 + t, t), '#fff', xf(a, 0, c)); b.add(G.box(t, t, 1 + t), '#fff', xf(a, c, 0)); } return b.build().userData.lit.geometry; }), newMat(new THREE.Color(col).lerp(new THREE.Color('#fff'), 0.45), { emissive: col, ei: 0.5 }), { receive: false });
  const core = new THREE.Mesh(once('blko', () => new THREE.IcosahedronGeometry(0.2, 1)), glowMat(col, 2.6));
  const halo = glow(col, 2.1, 0.55);
  g.add(cage, shell, core, halo);
  if (logo || hash) {
    const m = new THREE.MeshBasicMaterial({ map: hash ? glyphTex(hash) : logoTex(), transparent: true, depthWrite: false }); m.color.copy(lum(new THREE.Color(col).lerp(new THREE.Color('#fff'), 0.75), 1.25)); patch(m, { rim: 0 });
    const pg = once('blkp', () => { const L = []; for (let i = 0; i < 4; i++) L.push(new THREE.PlaneGeometry(0.62, 0.62).translate(0, 0, 0.512).rotateY(i * Math.PI / 2)); return mergeGeometries(L); });
    const f = new THREE.Mesh(pg, m); g.add(f); g.userData.face = f;
  }
  g.scale.setScalar(size);
  Object.assign(g.userData, { core, shell, cage, halo, kind });
  g.setGlow = k => { core.scale.setScalar(0.4 + 0.6 * k); core.material.color.copy(lum(col, 0.35 + 2.3 * k)); halo.material.opacity = 0.55 * k; shell.material.emissiveIntensity = 0.05 + 0.32 * k; cage.material.emissiveIntensity = 0.08 + 0.45 * k; };
  g.setColor = h => { shell.material.color.set(h); shell.material.emissive.set(h); cage.material.emissive.set(h); cage.material.color.set(h).lerp(new THREE.Color('#fff'), 0.4); core.material.color.copy(lum(h, 2.4)); halo.material.color.set(h); };
  return g;
}

/** Small hooded villager. Returns a Group; call .bob(t) each frame if you want life. */
export function villager(cloak = '#3f56b0', { hat = 'hood', lantern = true, scale = 1, skin = '#e8b48c' } = {}) {
  const b = new Builder(), d = new THREE.Color(cloak).multiplyScalar(0.7);
  b.add(G.cone(0.52, 1.25, 9), cloak, xf(0, 0, 0)); b.add(G.cyl(0.56, 0.6, 0.12, 9), d, xf(0, 0.02, 0));
  b.add(G.sph(0.27, 10, 8), skin, xf(0, 1.28, 0.03));
  if (hat === 'hood') { b.add(new THREE.SphereGeometry(0.34, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.62), cloak, xf(0, 1.32, -0.05, -0.35)); b.add(G.cone(0.16, 0.34, 7), cloak, xf(0, 1.55, -0.2, -0.9)); }
  else if (hat === 'straw') { b.add(G.cone(0.55, 0.3, 12), '#e8c27a', xf(0, 1.42, 0)); }
  else if (hat === 'helmet') { b.add(G.dome(0.33, 10, 5), '#c98b4a', xf(0, 1.32, 0)); b.add(G.cyl(0.36, 0.36, 0.05, 12), '#a86f3a', xf(0, 1.31, 0)); }
  else if (hat === 'bun') { b.add(new THREE.SphereGeometry(0.29, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.55), '#2b2238', xf(0, 1.32, -0.03, -0.3)); b.add(G.sph(0.13, 8, 6), '#2b2238', xf(0, 1.62, -0.1)); }
  b.add(G.box(0.07, 0.03, 0.03), '#2a2140', xf(-0.1, 1.3, 0.28)); b.add(G.box(0.07, 0.03, 0.03), '#2a2140', xf(0.1, 1.3, 0.28));
  b.add(G.box(0.1, 0.1, 0.62), cloak, xf(0.44, 0.78, 0.2, 0.1)); b.add(G.box(0.1, 0.1, 0.4), cloak, xf(-0.42, 0.72, 0.12, 0.35));
  if (lantern) { b.add(G.cyl(0.02, 0.02, 0.3, 4), '#3a2f4a', xf(0.46, 0.42, 0.5)); b.glow(G.rbox(0.18, 0.24, 0.18, 0.04, 1), PAL.lamp, xf(0.46, 0.34, 0.5), 2.2); }
  const g = b.build({ receive: false }); g.scale.setScalar(scale);
  if (lantern) { const h = glow(PAL.lamp, 1.6, 0.5); h.position.set(0.46, 0.34, 0.5); g.add(h); }
  const ph = Math.random() * 6; g.bob = t => { g.children[0].rotation.z = Math.sin(t * 1.6 + ph) * 0.03; g.children[0].position.y = Math.abs(Math.sin(t * 1.6 + ph)) * 0.03; };
  return g;
}

/** Architecture helpers that draw into a Builder. */
export const arch = {
  house(b, x, y, z, ry = 0, s = 1, roof = PAL.roof, wall = PAL.plaster) {
    const M = new THREE.Matrix4().makeRotationY(ry).setPosition(x, y, z).scale(new THREE.Vector3(s, s, s)), at = m => M.clone().multiply(m);
    b.add(G.slab(2.4, 1.9, 2), wall, at(xf(0, -0.3, 0))); b.add(G.slab(2.6, 0.35, 2.2), PAL.stoneD, at(xf(0, -0.5, 0)));
    const r = new THREE.CylinderGeometry(0, 1.72, 1.25, 4, 1).rotateY(Math.PI / 4); b.add(r, roof, at(xf(0, 2.2, 0, 0, 0, 0, 1.12, 1, 0.98)));
    b.add(G.slab(0.3, 0.8, 0.3), PAL.stone, at(xf(0.6, 2.05, -0.3))); b.add(G.slab(0.5, 0.95, 0.08), PAL.woodD, at(xf(-0.55, -0.12, 1.0)));
    b.glow(G.box(0.42, 0.42, 0.06), PAL.lamp, at(xf(0.5, 0.85, 1.01)), 1.6); b.glow(G.box(0.06, 0.42, 0.42), PAL.lamp, at(xf(1.21, 0.85, 0)), 1.5); b.glow(G.box(0.06, 0.42, 0.42), PAL.lamp, at(xf(-1.21, 0.85, 0.1)), 1.5);
  },
  lamp(b, x, y, z, h = 2.2, col = PAL.lamp) {
    b.add(G.cyl(0.05, 0.08, h, 5), PAL.dark, xf(x, y, z)); b.add(G.box(0.34, 0.06, 0.34), PAL.dark, xf(x, y + h + 0.36, z)); b.add(G.cone(0.24, 0.2, 4), PAL.dark, xf(x, y + h + 0.38, z, 0, Math.PI / 4)); b.glow(G.box(0.22, 0.32, 0.22), col, xf(x, y + h + 0.17, z), 2.3);
  },
  /** round paved plaza with a pattern of slabs, top at y */
  plaza(b, r, y = 0, c1 = PAL.stoneL, c2 = PAL.stone, rings = 4) {
    b.add(G.cyl(r, r + 0.8, 1.6, 40), c2, xf(0, y - 1.62, 0));
    const R = rng(r * 100 | 0);
    for (let i = 0; i < rings; i++) { const r0 = r * i / rings, r1 = r * (i + 1) / rings - 0.09, n = Math.max(6, Math.round((i + 0.7) * 8));
      for (let k = 0; k < n; k++) { const a0 = k / n * Math.PI * 2 + i * 0.2, a1 = (k + 0.96) / n * Math.PI * 2 + i * 0.2, s = new THREE.Shape(); s.absarc(0, 0, r1, a0, a1, false); if (r0 > 0.01) s.absarc(0, 0, r0, a1, a0, true); else s.lineTo(0, 0); s.closePath();
        b.add(new THREE.ExtrudeGeometry(s, { depth: 0.1 + R() * 0.05, bevelEnabled: false, curveSegments: 3 }).rotateX(-Math.PI / 2), new THREE.Color(c1).lerp(new THREE.Color(c2), R() * 0.6), xf(0, y - 0.07, 0)); } }
  },
  stairs(b, x, y, z, ry, n, w = 3, c = PAL.stoneL) { const M = new THREE.Matrix4().makeRotationY(ry).setPosition(x, y, z); for (let i = 0; i < n; i++) b.add(G.slab(w, 0.32, 0.62), c, M.clone().multiply(xf(0, -(i + 1) * 0.3, i * 0.55))); },
  dock(b, x, y, z, ry, len = 9, w = 2.2) { const M = new THREE.Matrix4().makeRotationY(ry).setPosition(x, y, z); for (let i = 0; i < len / 0.55; i++) b.add(G.box(w, 0.12, 0.46), i % 3 ? PAL.wood : '#a06d4e', M.clone().multiply(xf(0, 0, i * 0.55, 0, (i % 2) * 0.02, 0))); for (let i = 0; i <= len; i += 3) for (const s of [-1, 1]) b.add(G.cyl(0.13, 0.15, 3.4, 6), PAL.woodD, M.clone().multiply(xf(s * w * 0.48, -2.6, i))); },
};
