// What only the garden needs: the case of Pali, the padlock, the toy crystal, the front door of an account, the gate of a contract, stacks of discs, and sheets to read.
import { THREE, glow } from '../core/kit.js';
import { uniforms, patch } from '../core/env.js';
import { clamp } from '../core/noise.js';
import { GLASS, C, once, PRINT_GLSL } from '../core/stage_base.js';
import { Key, soft } from '../core/stage_pieces.js';

const FONT = '"Google Sans Flex Rounded", sans-serif', TAU = Math.PI * 2, INK = '#16294d', V3 = (x, y, z) => new THREE.Vector3(x, y, z);
const mat = (n, o, p) => once('pl-' + n, () => patch(new THREE.MeshPhysicalMaterial({ roughness: 0.32, clearcoat: 0.7, clearcoatRoughness: 0.25, ...o }), { rim: 0.12, ...p }));
const white = () => mat('white', { color: '#fbf8f3', emissive: '#fff6ea', emissiveIntensity: 0.12 }), brass = () => once('pl-brass', () => patch(new THREE.MeshStandardMaterial({ color: '#d8bd8c', emissive: '#c9a467', emissiveIntensity: 0.34, roughness: 0.34, metalness: 0.35 }), { rim: 0.12 })), blush = () => mat('blush', { color: '#f7d2cd', emissive: '#ffd2c8', emissiveIntensity: 0.16, roughness: 0.62, clearcoat: 0.15 }), steel = () => mat('steel', { color: '#eceae6', emissive: '#fff2e0', emissiveIntensity: 0.13, roughness: 0.24, metalness: 0.22 });
const mesh = (g, m, o = {}) => { const q = new THREE.Mesh(g, m); q.castShadow = o.cast !== false; q.receiveShadow = !!o.receive; return q; };

// ---------- smooth plates: an outline with round corners, and a profile that goes from the middle of the back, around the edge, to the middle of the front ----------
/** points [x, y, nx, ny] of a rounded rectangle ; rt, rb = radius of the corners above and below */
const outline = (w, h, rt, rb = rt, n = 16) => { const P = []; [[1, 1, rt], [-1, 1, rt], [-1, -1, rb], [1, -1, rb]].forEach(([sx, sy, r], q) => { for (let i = 0; i <= n; i++) { const a = (q + i / n) * Math.PI / 2, c = Math.cos(a), s = Math.sin(a); P.push([sx * (w / 2 - r) + c * r, sy * (h / 2 - r) + s * r, c, s]); } }); return P; };
/** a line [inset, z, radius] whose corners are rounded */
const bend = L => { const P = []; L.forEach(([x, y, r = 0], i) => { const a = L[i - 1], b = L[i + 1]; if (!a || !b || !r) return P.push([x, y]); const u = [a[0] - x, a[1] - y], v = [b[0] - x, b[1] - y], lu = Math.hypot(...u), lv = Math.hypot(...v), k = Math.min(r, lu * 0.499, lv * 0.499); for (let j = 0; j <= 7; j++) { const t = j / 7, p = (1 - t) ** 2, s = t * t; P.push([x + u[0] / lu * k * p + v[0] / lv * k * s, y + u[1] / lu * k * p + v[1] / lv * k * s]); } }); return P; };
function plate(O, L, { back = true, front = true, y0 = 0 } = {}) {
  const R = bend(L), n = O.length, P = [], N = [], I = []; for (const [d, z] of R) for (const [x, y, a, b] of O) P.push(x - a * d, y - b * d + y0, z); for (let i = 0; i < R.length - 1; i++) for (let j = 0; j < n; j++) { const a = i * n + j, b = i * n + (j + 1) % n; I.push(a, b, b + n, a, b + n, a + n); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); N.push(...g.attributes.normal.array); const cap = (i, s) => { const o = P.length / 3; P.push(0, y0, R[i][1]); N.push(0, 0, s); for (let j = 0; j < n; j++) { const k = (i * n + j) * 3; P.push(P[k], P[k + 1], P[k + 2]); N.push(0, 0, s); } for (let j = 0; j < n; j++) { const a = o + 1 + j, b = o + 1 + (j + 1) % n; s > 0 ? I.push(o, a, b) : I.push(o, b, a); } }; if (back) cap(0, -1); if (front) cap(R.length - 1, 1);
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setIndex(I); return g;
}
/** a fine line of metal that follows the same outline */
const wire = (O, d, z, r = 0.012, y0 = 0) => { const L = []; O.forEach(([x, y, a, b], i) => { const p = V3(x - a * d, y - b * d + y0, z); if (!i || p.distanceTo(L.at(-1)) > 1e-3) L.push(p); }); const Q = []; L.forEach((p, i) => { const q = L[(i + 1) % L.length], m = Math.max(1, Math.round(p.distanceTo(q) / 0.12)); for (let k = 0; k < m; k++) Q.push(p.clone().lerp(q, k / m)); }); return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Q, true, 'catmullrom', 0.5), Q.length * 2, r, 8, true); };

// ---------- words written on things ----------
const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); x.textBaseline = 'middle'; const t = new THREE.CanvasTexture(c); t.anisotropy = 8; return [x, t]; };
/** ink on a surface: the shape carries the uv ; .go(0..1) writes it from left to right, .k(0..1) its strength */
export class Ink extends THREE.Mesh {
  constructor(geo, [w, h], draw, color = INK) { const [x, t] = canvas(w, h); super(geo, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { ...uniforms, uMap: { value: t }, uCol: { value: C(color) }, uGo: { value: 1 }, uK: { value: 1 } }, vertexShader: 'varying vec2 vU; void main(){ vU = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position, 1.0); }', fragmentShader: 'uniform sampler2D uMap; uniform vec3 uCol; uniform float uGo, uK; varying vec2 vU; void main(){ float a = texture2D(uMap, vU).a*uK*smoothstep(uGo*1.06, uGo*1.06 - 0.06, vU.x); if (a < 0.004) discard; gl_FragColor = vec4(uCol, a);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}' })); this.x = x; this.map = t; this.draw(draw); this.renderOrder = 1; this.raycast = () => {}; }
  draw(f) { this.x.clearRect(0, 0, this.x.canvas.width, this.x.canvas.height); this.x.fillStyle = '#fff'; f(this.x); this.map.needsUpdate = true; return this; }
  go(k) { this.material.uniforms.uGo.value = k; return this; } k(v) { this.material.uniforms.uK.value = v; this.visible = v > 0.004; return this; }
  dispose() { this.map.dispose(); this.material.dispose(); }
}

// ---------- Pali: a white case that opens like a shell. The key lives inside, and never crosses its edge ----------
const CW = 3.1, CH = 3.2, caseLine = () => outline(CW, CH, 1.16, 0.52, 24);
export class Case extends THREE.Group {
  constructor() {
    super(); this.w = CW; this.h = CH; this.size = CH; const O = caseLine(), shut = V3(0, -CH / 2, 0), hull = [[0.50, -0.36], [0.12, -0.33, 0.22], [0, -0.13, 0.12], [0, 0, 0.045], [0.085, 0, 0.03], [0.10, -0.03]], bowl = [[0.09, -0.012], [0.105, -0.05, 0.03], [0.17, -0.235, 0.26], [0.50, -0.24]];
    const W = once('pl-case', () => [plate(O, hull, { front: false }), plate(O, bowl, { back: false }), wire(O, 0.092, 0.001, 0.0105)]), half = () => { const g = new THREE.Group(); g.add(mesh(W[0], white()), mesh(W[1], blush(), { cast: false, receive: true }), mesh(W[2], brass(), { cast: false })); return g; };
    this.back = half(); this.add(this.back); this.lid = new THREE.Group(); this.lid.position.copy(shut); const f = half(); f.scale.z = -1; f.position.y = CH / 2; for (const q of f.children) if (q.material === blush()) q.receiveShadow = true; this.lid.add(f); this.add(this.lid); this.set(0);
  }
  /** 0 = shut, 1 = open: the front half lies down and becomes a tray */
  set(k) { this.k = k; const a = k * Math.PI / 2; this.lid.rotation.x = a; this.lid.scale.set(1, 1 - 0.70 * Math.min(1, k * 1.15), 1); return this; }
}
/** the little stand of the key */
export const stand = () => mesh(once('pl-stand', () => soft([[0, 0], [0.20, 0], [0.20, 0.05], [0.12, 0.09], [0.075, 0.17], [0, 0.17]], 0.025, 40)), white(), { receive: true });

// ---------- the padlock: porcelain, a shackle of pale metal, and a round place on its front for the drawing that everybody may see ----------
/** a public key: dots in a rosette, the same six times. Not to be confused with the rings of a fingerprint */
const ROSE = /* glsl */`float roh(float s){ return fract(sin(s*47.13 + 3.7)*24634.6345); }
float roseOf(vec2 p, float s){ float r = length(p), w = fwidth(p.x)*1.1 + 1e-4, a = atan(p.x, p.y)/6.28318*6.0, d = r - 0.115; for (int i=0;i<4;i++) { float f = float(i), R = 0.30 + f*0.165, o = mod(f, 2.0)*0.5, t = (fract(a - o + 0.5) - 0.5)/6.0*6.28318, two = roh(s + f*5.1) > 0.55 && i > 1 ? 0.5 : 0.0, u = two > 0.0 ? abs(t) - 0.5236*0.42 : t, z = i == 3 ? 0.052 : 0.058 + 0.040*roh(s + f*2.3); d = min(d, length(vec2(r*cos(u) - R, r*sin(u))) - z*(two > 0.0 ? 0.86 : 1.0)); } return smoothstep(w, -w, d); }`;
const LH = 1.52, BODY = -0.29;
export class Padlock extends THREE.Group {
  /** kind: 'key' = the drawing is a public key, 'print' = it is made of fingerprints ; seed = which drawing ; seen 0..1 = how much of it shows */
  constructor({ kind = 'key', seed = 1, seen = 0, ink = kind === 'key' ? '#1f6bff' : '#5a2fd6' } = {}) {
    super(); this.size = LH; this.kind = kind; this.seed = seed; const u = this.u = { uSeed: { value: seed }, uKind: { value: kind === 'key' ? 0 : 1 }, uSeen: { value: seen }, uInk: { value: C(ink) }, uRead: { value: 9 }, uHeat: { value: 0 }, uWarm: { value: 0 } }, t = this.turn = new THREE.Group(); this.add(t);
    const O = once('pl-lockO', () => outline(1.18, 0.94, 0.27, 0.31, 18)), body = mesh(once('pl-lockB', () => plate(O, [[0.30, -0.27], [0, -0.27, 0.20], [0, 0.27, 0.20], [0.30, 0.27]])), white(), { receive: true }); body.position.y = BODY; t.add(body);
    this.m = patch(new THREE.MeshPhysicalMaterial({ color: '#f4f6fb', roughness: 0.42, clearcoat: 0.5, clearcoatRoughness: 0.3 }), { rim: 0.05, uni: u, key: 'pl-face', pars: `uniform float uSeed, uKind, uSeen, uRead, uHeat, uWarm; uniform vec3 uInk; ${PRINT_GLSL}\n${ROSE}`, surf: /* glsl */`{ vec2 p = vOP.xy/0.335; float r = length(p), k = uKind > 0.5 ? inkOf(p/0.92, uSeed) : roseOf(p/0.98, uSeed); k *= smoothstep(uSeen*1.25, uSeen*1.25 - 0.22, r);
      diffuseColor.rgb *= 1.0 - 0.20*smoothstep(0.80, 1.0, r)*(0.55 + 0.45*p.y/max(r, 0.01)); float got = smoothstep(uRead - 0.04, uRead + 0.04, p.y), ln = exp(-pow((p.y - uRead)*11.0, 2.0)); vec3 hot = vec3(0.62, 0.42, 1.0), ik = mix(uInk, vec3(0.42, 0.10, 1.0), got*uHeat);
      diffuseColor.rgb = mix(diffuseColor.rgb, ik, k); totalEmissiveRadiance += mix(vec3(0.24, 0.25, 0.28)*(1.0 - 0.35*uNight), ik*(0.30 + 0.55*got*uHeat), k) + hot*(ln*0.9 + got*(1.0 - k)*0.10)*uHeat + vec3(0.30, 0.40, 0.62)*uWarm*(1.0 - k)*0.5; }` });
    this.face = mesh(once('pl-lockF', () => new THREE.CircleGeometry(0.335, 64)), this.m, { cast: false, receive: true }); this.face.position.set(0, BODY, 0.272); const ring = mesh(once('pl-lockR', () => new THREE.TorusGeometry(0.343, 0.0135, 12, 80)), brass(), { cast: false }); ring.position.copy(this.face.position); t.add(this.face, ring);
    const s = this.bow = new THREE.Group(), x = 0.30, top = BODY + 0.47, H = 0.21, r = 0.074; s.position.set(-x, top, 0); s.add(mesh(once('pl-lockS', () => { const P = [V3(0, -0.34, 0), V3(0, -0.1, 0), V3(0, H * 0.6, 0)]; for (let i = 0; i <= 20; i++) { const a = Math.PI * (1 - i / 20); P.push(V3(x + Math.cos(a) * x, H + Math.sin(a) * x, 0)); } P.push(V3(2 * x, H * 0.6, 0), V3(2 * x, -0.02, 0)); return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(P, false, 'centripetal'), 90, r, 24); }), steel())); const tip = mesh(once('pl-lockT', () => new THREE.SphereGeometry(r, 24, 12)), steel()); tip.position.set(2 * x, -0.02, 0); s.add(tip); t.add(s);
    for (const q of [-1, 1]) { const c = mesh(once('pl-lockC', () => soft([[0, 0], [0.105, 0], [0.105, 0.03], [0, 0.03]], 0.012, 36)), brass(), { cast: false }); c.position.set(q * x, top - 0.008, 0); t.add(c); } const w = mesh(once('pl-lockW', () => soft([[0, 0], [0.105, 0], [0.13, 0.05], [0, 0.05]], 0.012, 36)), brass(), { cast: false }); w.position.set(0, BODY - 0.47 - 0.035, 0); t.add(w);
    this.hole = new THREE.Object3D(); this.hole.position.set(0, BODY - 0.49, 0); this.add(this.hole); this.mid = new THREE.Object3D(); this.mid.position.set(0, BODY, 0.28); this.mid.r = 0.35; this.add(this.mid);
  }
  /** the drawing appears from its middle */
  show(k) { this.u.uSeen.value = k; return this; } draw(seed) { this.seed = this.u.uSeed.value = seed; return this; }
  /** a line of light reads the drawing from top (0) to bottom (1). heat = strength of what has been read */
  read(k, heat = 1) { this.u.uRead.value = 1.1 - 2.25 * k; this.u.uHeat.value = heat; return this; }
  /** a soft light of its face: look here */
  warm(k) { this.u.uWarm.value = k; return this; }
  /** 0 = shut, 1 = the shackle has jumped up and turned aside */
  open(k) { this.bow.position.y = BODY + 0.47 + 0.20 * clamp(k / 0.45); const a = clamp((k - 0.4) / 0.6); this.bow.rotation.y = -0.95 * a * a * (3 - 2 * a); return this; }
  dispose() { this.m.dispose(); }
}

// ---------- the crystal of the exercise: a pale stone on a little stick, like something out of a box of toys ----------
const gem = () => once('pl-gem', () => {
  const L = [[0.115, -0.12], [0.235, 0.03], [0.21, 0.27], [0, 0.54]], P = [], E = [], at = (i, j) => { const a = j / 6 * TAU + 0.26; return V3(Math.cos(a) * L[i][0], L[i][1], Math.sin(a) * L[i][0]); };
  /** aE = distance to each side of the triangle ; the diagonal of a face is not a side */
  const tri = (p, diag) => { const A = p[1].clone().sub(p[0]).cross(p[2].clone().sub(p[0])).length(); p.forEach((v, k) => { P.push(v.x, v.y, v.z); for (let q = 0; q < 3; q++) E.push(q === diag ? 9 : q === k ? A / p[(q + 1) % 3].distanceTo(p[(q + 2) % 3]) : 0); }); };
  for (let i = 0; i < 3; i++) for (let j = 0; j < 6; j++) { const a = at(i, j), b = at(i, j + 1), c = at(i + 1, j + 1), d = at(i + 1, j); if (i === 2) tri([a, c, b], -1); else { tri([a, c, b], 2); tri([a, d, c], 1); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('aE', new THREE.Float32BufferAttribute(E, 3)); g.computeVertexNormals(); return g;
});
export class Crystal extends THREE.Group {
  constructor() {
    super(); this.size = 1; this.r = 0.42; const u = this.u = { uLight: { value: 0 } }, a = this.arm = new THREE.Group(); this.add(a);
    this.m = patch(new THREE.MeshStandardMaterial({ color: '#e9e4ff', transparent: true, depthWrite: false, roughness: 0.2 }), { rim: 0, local: true, uni: u, key: 'pl-gem', extraVert: 'vE = aE;', pars: 'varying vec3 vE; uniform float uLight;', extraFrag: /* glsl */`{ float nv = clamp(abs(dot(sysN, sysV)), 0.0, 1.0), fz = pow(1.0 - nv, 2.2), e = min(vE.x, min(vE.y, vE.z)), w = fwidth(e), ln = smoothstep(0.009 + w, 0.004, e), day = 1.0 - uNight; vec3 rf = reflect(sysV, sysN), sk = skyBase(normalize(vec3(rf.x, abs(rf.y) + 0.05, rf.z))); float up = sysN.y*0.5 + 0.5, si = sysN.x*0.5 + 0.5;
      vec3 c = mix(vec3(0.30, 0.22, 0.66), vec3(0.80, 0.76, 1.0), clamp(up*0.55 + si*0.55, 0.0, 1.0))*mix(0.82, 1.0, day); c = mix(c, sk, 0.06 + 0.26*fz); c += vec3(1.0)*ln*0.42 + uKeyCol*pow(max(dot(rf, uKeyDir), 0.0), 60.0)*0.5; c += vec3(0.62, 0.42, 1.0)*uLight*(0.34 + 0.5*nv + 0.5*ln); outgoingLight = c; diffuseColor.a = clamp(0.70 + 0.22*fz + 0.4*ln, 0.0, 0.97); }` }); const cc = this.m.onBeforeCompile; this.m.onBeforeCompile = (s, r) => { cc.call(this.m, s, r); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aE; varying vec3 vE;'); };
    this.stone = mesh(gem(), this.m); this.stone.renderOrder = 3; a.add(this.stone);
    a.add(mesh(once('pl-gemC', () => soft([[0, -0.26], [0.055, -0.26], [0.07, -0.20], [0.15, -0.10], [0.15, -0.065], [0.10, -0.065], [0, -0.09]], 0.02, 40)), white()), mesh(once('pl-gemR', () => new THREE.TorusGeometry(0.151, 0.0125, 10, 48).rotateX(Math.PI / 2).translate(0, -0.082, 0)), brass(), { cast: false }), mesh(once('pl-gemH', () => soft([[0, -0.5], [0.05, -0.5], [0.058, -0.44], [0.036, -0.36], [0.034, -0.24], [0, -0.24]], 0.02, 28)), once('pl-oak', () => patch(new THREE.MeshStandardMaterial({ color: '#cfa77b', roughness: 0.55 }), { rim: 0.12 }))));
    this.halo = glow('#b79cff', 1.7, 0); this.halo.position.y = 0.18; this.halo.raycast = () => {}; a.add(this.halo); this.ghost = new Key({ size: 0.36 }); this.gm = new THREE.MeshBasicMaterial({ color: '#7a4dff', transparent: true, opacity: 0, depthWrite: false }); this.ghost.shell.material = this.ghost.heart.material = this.gm; this.ghost.rotation.z = Math.PI / 2; this.ghost.position.y = 0.155; this.ghost.renderOrder = 4; this.ghost.shell.renderOrder = this.ghost.heart.renderOrder = 4; this.ghost.visible = false; a.add(this.ghost); this.tip = V3(0, 0.52, 0);
  }
  light(k) { this.u.uLight.value = k; this.halo.material.opacity = 0.42 * k; this.halo.visible = k > 0.004; return this; }
  /** the ghost of a key forms inside */
  dream(k) { this.gm.opacity = 0.92 * k; this.ghost.visible = k > 0.004; this.ghost.scale.setScalar(0.36 * (0.82 + 0.18 * k)); return this; }
  dispose() { this.m.dispose(); this.gm.dispose(); this.ghost.m.dispose(); this.halo.material.dispose(); }
}
/** the light that goes from the tip of the crystal to a drawing: from (0, 0) up to a width w at height h */
export class Ray extends THREE.Mesh {
  constructor(w, h) { const g = new THREE.PlaneGeometry(1, 1, 1, 24), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i) + 0.5; p.setXY(i, p.getX(i) * (0.05 + (w - 0.05) * y), y * h); } super(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { uK: { value: 0 } }, vertexShader: 'varying vec2 vU; void main(){ vU = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position, 1.0); }', fragmentShader: 'uniform float uK; varying vec2 vU; void main(){ float x = abs(vU.x - 0.5)*2.0, a = smoothstep(1.0, 0.55, x)*smoothstep(1.0, 0.72, vU.y)*smoothstep(0.0, 0.06, vU.y)*(0.85 - 0.35*vU.y)*uK; if (a < 0.004) discard; gl_FragColor = vec4(0.66, 0.50, 1.0, a);\n#include <colorspace_fragment>\n}' })); this.renderOrder = 4; this.raycast = () => {}; this.k(0); }
  k(v) { this.material.uniforms.uK.value = v; this.visible = v > 0.004; return this; } dispose() { this.geometry.dispose(); this.material.dispose(); }
}

// ---------- one account, like a small front door: its address above, its padlock below ----------
export class Door extends THREE.Group {
  constructor({ w = 2.9, h = 3.36 } = {}) { super(); this.w = w; this.h = h; this.size = h; const O = outline(w, h, 0.62, 0.30, 24); this.add(mesh(once('pl-door', () => plate(O, [[0.28, -0.13], [0, -0.13, 0.07], [0, 0.09, 0.06], [0.10, 0.09, 0.02], [0.115, 0.05]], { front: false })), white(), { receive: true }), mesh(once('pl-doorI', () => plate(O, [[0.11, 0.056], [0.13, 0.045, 0.02], [0.20, 0.04], [0.28, 0.04]], { back: false })), blush(), { cast: false, receive: true }), mesh(once('pl-doorW', () => wire(O, 0.107, 0.066, 0.0095)), brass(), { cast: false })); }
}
export class Address extends THREE.Group {
  constructor(text) { super(); this.size = 0.64; this.w = 2.36; const O = outline(2.36, 0.64, 0.2); this.m = patch(new THREE.MeshPhysicalMaterial({ color: '#fbf8f3', emissive: '#fff6ea', emissiveIntensity: 0.12, roughness: 0.32, clearcoat: 0.7, clearcoatRoughness: 0.25 }), { rim: 0.12 }); this.add(mesh(once('pl-addr', () => plate(O, [[0.19, -0.06], [0, -0.06, 0.05], [0, 0.06, 0.05], [0.19, 0.06]])), this.m, { receive: true }), mesh(once('pl-addrW', () => wire(O, 0.075, 0.061, 0.0065)), brass(), { cast: false })); this.ink = new Ink(new THREE.PlaneGeometry(2.05, 0.41), [1025, 205], x => { x.font = `600 118px ${FONT}`; x.textAlign = 'center'; if ('letterSpacing' in x) x.letterSpacing = '3px'; x.fillText(text, 512, 110); }); this.ink.position.z = 0.066; this.ink.go(0); this.add(this.ink); }
  /** it shines quietly */
  lit(k) { this.m.emissiveIntensity = 0.12 + 0.5 * k; return this; }
  dispose() { this.ink.dispose(); this.m.dispose(); }
}

// ---------- a contract of NEVM: a gate of violet glass, with an opening of exactly 100 ----------
export const GAP = 1.0; // 100 discs' worth: one metre for 100 SYS
export class Gate extends THREE.Group {
  constructor(S, { w = 2.3, h = 2.12, gw = 1.24, d = 0.40 } = {}) {
    super(); this.w = w; this.h = h; this.d = d; this.size = h; const T = GLASS.nevm.map(C), u = this.u = { uA: { value: T[0] }, uB: { value: T[1] }, uC: { value: T[2] }, uOk: { value: 0 }, uNo: { value: 0 }, uLit: { value: 0 }, uWH: { value: V3(w, h, gw) } };
    const g = once('pl-gate', () => { const s = new THREE.Shape(), a = w / 2, i = gw / 2, r = 0.36, q = 0.05, e = 0.10; s.moveTo(-a + e, 0); s.lineTo(-i - q, 0); s.quadraticCurveTo(-i, 0, -i, q); s.lineTo(-i, GAP - q); s.quadraticCurveTo(-i, GAP, -i + q, GAP); s.lineTo(i - q, GAP); s.quadraticCurveTo(i, GAP, i, GAP - q); s.lineTo(i, q); s.quadraticCurveTo(i, 0, i + q, 0); s.lineTo(a - e, 0); s.quadraticCurveTo(a, 0, a, e); s.lineTo(a, h - r); s.absarc(a - r, h - r, r, 0, Math.PI / 2); s.lineTo(-a + r, h); s.absarc(-a + r, h - r, r, Math.PI / 2, Math.PI); s.lineTo(-a, e); s.quadraticCurveTo(-a, 0, -a + e, 0); const b = 0.055; return new THREE.ExtrudeGeometry(s, { depth: d - 2 * b, bevelEnabled: true, bevelSize: b, bevelThickness: b, bevelOffset: -b, bevelSegments: 7, curveSegments: 24 }).translate(0, 0, -d / 2 + b); });
    this.m = patch(new THREE.MeshStandardMaterial({ color: '#8f72ff' }), { rim: 0, local: true, uni: u, key: 'pl-gate', extraVert: 'vOP = position;', pars: 'uniform vec3 uA, uB, uC, uWH; uniform float uOk, uNo, uLit;', extraFrag: /* glsl */`{ vec2 p = vOP.xy; float day = 1.0 - uNight, y = p.y/uWH.y, nv = clamp(-dot(sysN, sysV), 0.0, 1.0), fr = smoothstep(0.90, 0.999, vON.z); vec3 rf = reflect(sysV, sysN), sk = skyBase(normalize(vec3(rf.x, abs(rf.y) + 0.03, rf.z)));
      vec2 q = abs(vec2(p.x, p.y - uWH.y*0.5)) - (uWH.xy*0.5 - 0.36); float so = 0.36 - length(max(q, 0.0)) - min(max(q.x, q.y), 0.0); vec2 h = vec2(abs(p.x) - uWH.z*0.5, p.y - ${GAP.toFixed(1)}); float si = max(h.x, h.y) < 0.0 ? 0.0 : length(max(h, 0.0)), s = min(so, si); // how far from the edge
      vec3 c = mix(uB*0.95, uA*1.0, 0.30 + 0.52*y)*mix(0.84, 1.0, day); c += uC*0.12*smoothstep(0.45, 1.0, y)*fr; c = mix(c, uA*0.88 + uC*0.40, smoothstep(0.24, 0.05, s)*0.50); c += uC*smoothstep(0.012, 0.0, abs(s - 0.075))*fr*0.20; c += (uA*0.5 + uC*0.25)*exp(-p.y*p.y*3.0)*0.22;
      c = mix(c, sk, 0.04 + 0.5*pow(1.0 - nv, 3.2)); c += mix(vec3(1.0), uKeyCol, 0.4)*pow(max(dot(rf, uKeyDir), 0.0), 200.0)*0.7*day; float bv = 1.0 - smoothstep(0.75, 0.99, max(abs(vON.z), max(abs(vON.x), abs(vON.y)))); c += uC*bv*(0.16 + 0.24*smoothstep(-0.3, 0.7, sysN.y));
      float beam = smoothstep(0.42, 0.0, p.y - ${GAP.toFixed(1)})*step(${(GAP - 0.03).toFixed(2)}, p.y)*smoothstep(uWH.z*0.5 + 0.10, uWH.z*0.5 - 0.10, abs(p.x)); c = mix(c, vec3(0.90, 0.10, 0.20), beam*uNo*0.85); vec3 mint = vec3(0.16, 0.95, 0.66); c = mix(c, mint*mix(0.85, 1.05, day), uOk*max(bv*0.9, smoothstep(0.085, 0.045, s)*0.95)); c += mint*uOk*exp(-si*5.0)*0.16; c += (uA*0.5 + 0.35)*uLit*0.3; outgoingLight = c; }` });
    this.body = mesh(g, this.m); this.add(this.body); const sill = this.sill = mesh(once('pl-sill', () => plate(outline(2.5, 2.1, 0.3), [[0.29, -0.045], [0, -0.045, 0.035], [0, 0.045, 0.035], [0.29, 0.045]]).rotateX(-Math.PI / 2)), white(), { receive: true }); sill.position.set(0, -0.047, 0.30); this.add(sill); this.top = new THREE.Object3D(); this.top.position.set(0, h / 2, 0); this.add(this.top);
  }
  ok(k) { this.u.uOk.value = k; return this; } no(k) { this.u.uNo.value = k; return this; }
  dispose() { this.m.dispose(); }
}
/** a request: thin white discs, 10 SYS each, held by a white band that carries the number. lie = how many discs on top were added by the page that lies */
export class Stack extends THREE.Group {
  constructor(sum, { lie = 0 } = {}) {
    super(); this.sum = sum; const n = this.n = Math.round(sum / 10), R = 0.40; this.size = n * 0.1; this.r = R; this.body = new THREE.Group(); this.add(this.body); this.m = patch(new THREE.MeshPhysicalMaterial({ color: '#ffffff', roughness: 0.34, clearcoat: 0.5, clearcoatRoughness: 0.3 }), { rim: 0.12, key: 'pl-disc', surf: 'totalEmissiveRadiance += diffuseColor.rgb*0.13;' });
    const D = this.discs = new THREE.InstancedMesh(once('pl-disc', () => soft([[0, 0.006], [R, 0.006], [R, 0.094], [0, 0.094]], 0.032, 64)), this.m, n), q = new THREE.Matrix4(); this.hue = Array.from({ length: n }, (_, i) => C(i >= n - lie ? '#a81731' : '#fbf8f3')); for (let i = 0; i < n; i++) { D.setMatrixAt(i, q.makeTranslation(0, i * 0.1, 0)); D.setColorAt(i, this.hue[i]); } D.castShadow = D.receiveShadow = true; this.body.add(D);
    const y = this.y = 0.40, h = 0.30, a = 1.9; const band = mesh(once('pl-band', () => soft([[R - 0.02, 0], [R + 0.014, 0], [R + 0.014, h], [R - 0.02, h]], 0.006, 72)), white(), { receive: true }); band.position.y = y; this.body.add(band); this.band = band; this.ink = new Ink(once('pl-bandI', () => new THREE.CylinderGeometry(R + 0.018, R + 0.018, h, 40, 1, true, -a / 2, a)), [760, 300], x => { x.font = `680 262px ${FONT}`; x.textAlign = 'center'; x.fillText(String(sum), 380, 162); }); this.ink.position.y = y + h / 2; this.body.add(this.ink); this.seat = V3(0, 0.20, R - 0.055); this._c = new THREE.Color();
  }
  /** refused: it turns grey */
  grey(k) { this.hue.forEach((c, i) => this.discs.setColorAt(i, this._c.copy(c).lerp(C('#9aa5b6'), k))); this.discs.instanceColor.needsUpdate = true; this.ink.k(1 - 0.5 * k); return this; }
  dispose() { this.discs.dispose(); this.m.dispose(); this.ink.dispose(); }
}

// ---------- a sheet to read before signing: what is paid, and to whom, in letters of the same size ----------
export class Sheet extends THREE.Group {
  /** lines = [text, text] ; w, h in metres ; type = height of the letters in metres */
  constructor(lines, { w = 3.12, h = 1.40, type = 0.30, lead = 0.375, spot = 0.19, left = 0.24, tint = '#fdfdfc', K = 480, rule = true } = {}) {
    super(); this.w = w; this.h = h; this.size = h; this.type = type; this.left = left; const nx = 40, r = 0.13, P = this.flat = [], U = [], I = [], rows = []; // rows closer to each other in the round corners
    for (let i = 0; i <= 10; i++) rows.push(-h / 2 + r * (1 - Math.cos(i / 10 * Math.PI / 2))); for (let i = 1; i < 14; i++) rows.push(-h / 2 + r + (h - 2 * r) * i / 14); for (let i = 10; i >= 0; i--) rows.push(-rows[i]);
    rows.forEach((y, j) => { const e = Math.max(0, Math.abs(y) - (h / 2 - r)), in_ = r - Math.sqrt(Math.max(0, r * r - e * e)); for (let i = 0; i <= nx; i++) { const x = (i / nx - 0.5) * (w - 2 * in_); P.push([x, y]); U.push(x / w + 0.5, y / h + 0.5); if (i < nx && j < rows.length - 1) { const a = j * (nx + 1) + i; I.push(a, a + 1, a + nx + 2, a, a + nx + 2, a + nx + 1); } } });
    const g = this.geo = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P.length * 3, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); const [x, t] = canvas(Math.round(w * K), Math.round(h * K)); this.x = x; this.map = t; this.K = K; this.rule = rule; this.lead = lead; this.spotR = spot; this.write(lines);
    const u = this.u = { uMap: { value: t }, uBad: { value: V3(0, 0, 0) }, uBadK: { value: 0 }, uFade: { value: 0 }, uOk: { value: 0 }, uWH: { value: new THREE.Vector2(w, h) }, uSpot: { value: V3(w / 2 - 0.38, -h / 2 + 0.29, spot) }, uGold: { value: 0 } };
    this.m = patch(new THREE.MeshPhysicalMaterial({ color: tint, roughness: 0.85, specularIntensity: 0.15, side: THREE.DoubleSide }), { rim: 0.06, key: 'pl-sheet', uni: u, pars: 'uniform sampler2D uMap; uniform vec3 uBad, uSpot; uniform vec2 uWH; uniform float uBadK, uFade, uGold, uOk;', extraVert: 'vOP = vec3(uv - 0.5, 0.0);', surf: /* glsl */`{ vec2 vS = vOP.xy*uWH; vec4 t_ = texture2D(uMap, vS/uWH + 0.5); float f_ = gl_FrontFacing ? 1.0 : 0.0, k_ = t_.a*f_; vec3 paper = diffuseColor.rgb; float r_ = length(vS - uSpot.xy), w_ = fwidth(r_) + 1e-4; float cup = uSpot.z > 0.0 ? smoothstep(uSpot.z + w_, uSpot.z - w_, r_)*f_ : 0.0; paper *= 1.0 - 0.42*cup*(0.65 + 0.35*(vS.y - uSpot.y)/max(uSpot.z, 0.01)); paper = mix(paper, vec3(1.0, 0.80, 0.42), cup*uGold*0.35);
      diffuseColor.rgb = mix(paper, vec3(0.012, 0.030, 0.090), k_); float b_ = smoothstep(0.020 + w_, 0.020, abs(vS.y - uBad.z))*smoothstep(uBad.x - 0.01, uBad.x + 0.02, vS.x)*smoothstep(uBad.y + 0.02, uBad.y - 0.01, vS.x)*step(vS.x, uBad.x + (uBad.y - uBad.x)*min(1.0, uBadK*1.02))*step(0.001, uBadK)*f_; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.80, 0.035, 0.09), b_); totalEmissiveRadiance += mix(vec3(0.82, 0.80, 0.765)*paper*(1.0 - 0.18*uNight)*(1.0 - 0.12*cup), vec3(0.0), max(k_, b_)) + vec3(0.5, 0.02, 0.05)*b_ + vec3(0.02, 0.20, 0.13)*uOk*(1.0 - k_); diffuseColor.a = 1.0 - uFade; }`, extraFrag: 'outgoingLight = min(outgoingLight, vec3(1.09, 1.11, 1.15)*diffuse); /* brighter than this, the paper would glow and wash its own ink */ if (gl_FrontFacing) outgoingLight = mix(outgoingLight, vec3(0.010, 0.022, 0.070), texture2D(uMap, vOP.xy + 0.5).a*0.94);' });
    this.face = mesh(g, this.m, { receive: false }); this.add(this.face); this.fold(0);
  }
  write(lines) { const { x, K, w, h, type, lead, left } = this, S = K * type; x.clearRect(0, 0, x.canvas.width, x.canvas.height); x.fillStyle = '#fff'; x.textAlign = 'left'; this.rows = lines.map((s, i) => { x.font = `640 ${S}px ${FONT}`; const room = (w - 2 * left) * K, m = x.measureText(s).width, z = Math.min(1, room / m); x.font = `640 ${S * z}px ${FONT}`; const y = (0.21 + type / 2 + i * lead) * K; x.fillText(s, left * K, y); return { x0: left - w / 2, x1: left - w / 2 + m * z / K, y: h / 2 - y / K, t: s }; }); this.line = { x0: left - w / 2, x1: w / 2 - left - (this.spotR ? 0.62 : 0), y: -h / 2 + 0.22 }; if (this.rule) { x.globalAlpha = 0.55; x.fillRect(left * K, (h / 2 - this.line.y) * K - 1.5, (this.line.x1 - this.line.x0) * K, 4); x.globalAlpha = 1; } this.map.needsUpdate = true; return this; }
  /** height of the paper at a point: it is hardly ever flat */
  z(x, y) { const u = x / this.w * 2, v = y / this.h * 2; return 0.055 * u * u + 0.012 * v * u; }
  /** 0 = flat, 1 = folded in two */
  fold(k) { const p = this.geo.attributes.position, a = k * Math.PI * 0.97, c = Math.cos(a), s = Math.sin(a); this.flat.forEach(([x, y], i) => { const z = this.z(x, y); if (y > 0 && k > 0) p.setXYZ(i, x, y * c - z * s, y * s + z * c + 0.004); else p.setXYZ(i, x, y, z); }); p.needsUpdate = true; this.geo.computeVertexNormals(); this.geo.computeBoundingSphere(); return this; }
  fade(k) { this.u.uFade.value = k; if (this.m.transparent !== k > 0) { this.m.transparent = k > 0; this.m.needsUpdate = true; } this.visible = k < 0.996; this.face.castShadow = k < 0.4; return this; }
  /** a red line under one row. k 0..1 = how much of it is drawn */
  bad(i, k) { const r = this.rows[i]; this.u.uBad.value.set(r.x0, r.x1, r.y - this.type * 0.62); this.u.uBadK.value = k; return this; }
  /** where the payment rests, in the space of the sheet */
  spot() { const s = this.u.uSpot.value; return V3(s.x, s.y, 0.09); }
  gold(k) { this.u.uGold.value = k; return this; } ok(k) { this.u.uOk.value = k; return this; }
  dispose() { this.geo.dispose(); this.map.dispose(); this.m.dispose(); }
}
