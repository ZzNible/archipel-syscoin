// What only the lighthouses need: a crowd of 400 lanterns, thin rays of light, the hook of the cheater, rain far away, and the great lock of tomorrow.
import { THREE } from '../core/kit.js';
import { uniforms } from '../core/env.js';
import { sweep } from '../core/sculpt.js';
import { MINT, once, C, V, Thread, PRINT_GLSL } from '../core/stage_base.js';
import { soft, lampMat } from '../core/stage_pieces.js';
import { tool, piece, together } from '../core/stage_craft.js';
import { Links, Lock, steel, join } from '../core/stage_metal.js';

const TAU = Math.PI * 2, clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));

// ---------- the crowd: eight rings of lanterns around the foot of a lighthouse, 400 in all, the same gap everywhere ----------
const RINGS = [26, 33, 40, 47, 53, 60, 67, 74];
/** every place [x, y, z, ring, turn], from the centre outwards, and on each ring from the front to the back. r0, r1 = the first and the last ring, in metres */
export const places = (r0, r1) => { const L = []; RINGS.forEach((n, i) => { const r = r0 + (r1 - r0) * i / 7, Q = []; for (let j = 0; j < n; j++) { const a = j / n * TAU, w = Math.atan2(Math.sin(a), Math.cos(a)); Q.push([Math.sin(a) * r, 0, Math.cos(a) * r, i, Math.abs(w) + (w < 0 ? 1e-4 : 0)]); } L.push(...Q.sort((a, b) => a[4] - b[4])); }); return L; };
// a lantern of the crowd is a few pixels high: a foot, three bars and a roof of brass around the glass, sixty-six triangles in all
const tinyCase = () => once('ph-tiny', () => { const t = (a, b, h, y, n = 6) => new THREE.CylinderGeometry(a, b, h, n, 1, true).translate(0, y, 0); return together(...[t(0.20, 0.272, 0.13, 0.065), t(0.246, 0.23, 0.04, 0.70), t(0.03, 0.246, 0.18, 0.81), ...[0, 1, 2].map(i => t(0.018, 0.018, 0.6, 0.41, 3).translate(0, 0, 0.222).rotateY(i / 3 * TAU + 0.5))].map(g => piece(g, 'brass'))); });
const tinyGlass = () => once('ph-tinyg', () => new THREE.CylinderGeometry(0.19, 0.19, 0.58, 6, 1, true).translate(0, 0.41, 0));
/** 400 lanterns in three draws: the brass and the glass of the lantern of the kit, in their simplest form, and the light around those that are lit */
export class Crowd extends THREE.Group {
  constructor(list, { size = 0.42, low = false } = {}) {
    super(); this.list = list; this.size = size; const n = this.n = list.length; this.mg = lampMat();
    this.mh = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uCol: { value: C(MINT) }, uK: { value: 0.5 } }, vertexShader: 'attribute float aK; varying float vK; varying vec2 vP; void main(){ vK = aK; vP = position.xy; vec4 m = modelViewMatrix*instanceMatrix*vec4(0.0, 0.42, 0.0, 1.0); m.xy += position.xy*length(instanceMatrix[1].xyz)*length(modelMatrix[1].xyz)*1.05; gl_Position = aK < 0.01 ? vec4(2.0, 2.0, 2.0, 1.0) : projectionMatrix*m; }', fragmentShader: 'uniform vec3 uCol; uniform float uK; varying float vK; varying vec2 vP; void main(){ float r = length(vP), a = pow(max(1.0 - r, 0.0), 2.2)*vK*uK; if (a < 0.004) discard; gl_FragColor = vec4(uCol, a);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}' });
    const quad = once('ph-quad', () => new THREE.PlaneGeometry(2, 2)).clone(); this.aK = new THREE.InstancedBufferAttribute(new Float32Array(n), 1); quad.setAttribute('aK', this.aK); this.parts = [[tinyCase(), tool()], [tinyGlass(), this.mg], [quad, this.mh]].map(([g, m]) => { const q = new THREE.InstancedMesh(g, m, n); q.frustumCulled = false; q.raycast = () => {}; this.add(q); return q; }); this.parts[0].castShadow = this.parts[1].castShadow = !low; this.parts[2].renderOrder = 3;
    this.off = C('#c3ccda'); this.on = C(MINT); this.up = new Float32Array(n).fill(1); this._m = new THREE.Matrix4(); this._c = new THREE.Color(); for (let i = 0; i < n; i++) this.light(i, 0); this.place();
  }
  /** light of lantern i, 0..1 */
  light(i, k) { this.parts[1].setColorAt(i, this._c.lerpColors(this.off, this.on, k)); this.aK.array[i] = k; this.aK.needsUpdate = this.parts[1].instanceColor.needsUpdate = true; return this; }
  /** after changing this.up (0 = not there, 1 = standing) */
  place() { this.list.forEach(([x, y, z], i) => { const s = Math.max(1e-4, this.up[i]) * this.size; this._m.makeScale(s, s, s).setPosition(x, y, z); for (const q of this.parts) q.setMatrixAt(i, this._m); }); for (const q of this.parts) q.instanceMatrix.needsUpdate = true; return this; }
  dispose() { for (const q of this.parts) q.dispose(); this.mg.dispose(); this.mh.dispose(); this.parts[2].geometry.dispose(); }
}

// ---------- a ray: one thin line with a white heart, and a breath of light around it ----------
export class Ray extends THREE.Group {
  constructor(a, b, { width = 0.05 } = {}) { super(); this.line = new Thread([a, b], { color: '#05bf88', core: '#96ffe0', width, seg: 24 }); this.air = new Thread([a, b], { color: '#1fdda6', core: '#58f0c4', width: width * 9, seg: 24, soft: 5 }); this.add(this.air, this.line); this.k(0).go(0); }
  go(k) { this.line.go(k); this.air.go(k); return this; } set(a, b) { this.line.set([a, b]); this.air.set([a, b]); return this; } k(v) { this.line.k(v); this.air.k(v * 0.55); this.visible = v > 0.004; return this; } pulse(k) { this.line.pulse(k); return this; }
  dispose() { this.line.dispose(); this.air.dispose(); }
}

// ---------- forged metal: the marks of the hammer, darker where hands never go ----------
const ringOf = (R, t) => { const g = new THREE.TorusGeometry(R, t, 14, 56), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, p.getZ(i) * 1.15); return g; };
/** a hook drawn out at the anvil: thick in its bend, a barb at its point, an eye for the chain on its back */
function hook() { const P = Array.from({ length: 15 }, (_, i) => { const a = Math.PI * (0.55 + 1.45 * i / 14), r = 1 + 0.10 * Math.max(0, i - 11); return [Math.cos(a) * r, Math.sin(a) * r, 0]; }), g = sweep(P, t => 0.115 + 0.095 * Math.sin(Math.PI * Math.min(1, t * 1.12)) - 0.075 * Math.max(0, t - 0.82) / 0.18, { sides: 12, steps: 44, flat: 0.8 }), e = P[14], b = sweep([[e[0], e[1] - 0.02, 0], [e[0] - 0.13, e[1] - 0.12, 0], [e[0] - 0.24, e[1] - 0.30, 0]], [0.075, 0.06, 0.012], { sides: 8, steps: 6 }); const eye = new THREE.TorusGeometry(0.185, 0.082, 10, 26).translate(-0.02, 1.26, 0); return join([g, b, eye]); }

// ---------- where the cheater wants to hang his branch: an eyelet of polished steel that breathes, and the open hook at the end of his thread ----------
export class Eyelet extends THREE.Group {
  constructor(r = 0.2) { super(); this.r = r; this.m = steel({ own: true, color: '#dfe6ee', emissive: '#dfe6ee', emissiveIntensity: 0.10 }); this.mb = new THREE.MeshBasicMaterial({ color: '#2a78ff', transparent: true, depthWrite: false }); this.core = new THREE.Group(); this.core.add(new THREE.Mesh(once('ph-eye', () => ringOf(1, 0.19)), this.m), new THREE.Mesh(once('ph-eyeb', () => new THREE.RingGeometry(1.17, 1.30, 64)), this.mb)); this.air = new THREE.Mesh(once('ph-eyea', () => new THREE.RingGeometry(0.94, 1, 64)), new THREE.MeshBasicMaterial({ color: '#2a78ff', transparent: true, depthWrite: false })); this.add(this.core, this.air); }
  /** it breathes, and a thin blue ring opens around it now and then */
  tick(t, k = 1) { this.core.scale.setScalar(this.r * (1 + 0.07 * Math.sin(t * 3.4))); const w = (t % 1.5) / 1.5; this.air.scale.setScalar(this.r * (1.3 + 1.7 * w)); this.air.material.opacity = 0.7 * (1 - w) ** 1.5 * k; }
  dispose() { this.m.dispose(); this.mb.dispose(); this.air.material.dispose(); }
}
/** the loose end of the cheater's branch: his chain goes on beside his blocks, with an open hook at its end (the origin). cut = the blocks that this chain joins */
export class Lead extends THREE.Group {
  constructor(points, r = 0.17, { size = r / 0.12, cut } = {}) {
    super(); const [a, b] = points.map(V), d = b.clone().sub(a), at = a.clone().addScaledVector(d.normalize(), r * 1.36); this.line = new Links({ size: size * 0.62, color: '#ff4a5e', cut }); this.line.set([at, ...points.slice(1)]); this.m = steel({ own: true, color: '#c2596a', emissive: '#d22f45', emissiveIntensity: 0.22, key: 'hook' }); this.arc = new THREE.Mesh(once('ph-hook', hook), this.m); this.arc.rotation.z = Math.atan2(d.y, d.x) - Math.PI / 2; this.arc.castShadow = true; this.arc.scale.setScalar(r); this.r = r; this.add(this.line, this.arc); }
  k(v) { this.line.k(v); this.arc.scale.setScalar(Math.max(0.001, this.r * v)); return this; }
  dispose() { this.line.dispose(); this.m.dispose(); }
}
/** one thin mint wave that opens from a point and is gone. flat = it lies in the plane of a lock, else it faces the eye */
export function wave(c, parent, at, r0, r1, flat = false) {
  const m = new THREE.Mesh(once('ph-wave', () => new THREE.RingGeometry(0.955, 1, 96)), new THREE.MeshBasicMaterial({ color: '#35e0ae', transparent: true, depthWrite: false, side: THREE.DoubleSide, forceSinglePass: true })); m.position.copy(V(at)); if (flat) m.rotation.x = -Math.PI / 2; m.raycast = () => {}; parent.add(m); return c.tween(0.75, k => { m.scale.setScalar(r0 + (r1 - r0) * k); m.material.opacity = 0.75 * (1 - k) ** 1.4; }, 'out').then(() => { m.removeFromParent(); m.material.dispose(); }, () => m.material.dispose());
}

// ---------- rain, far behind the lesson: two thin curtains, drawn on one screen of air ----------
export class Rain extends THREE.Mesh {
  constructor({ w = 90, h = 34, at = [0, 12, -17] } = {}) { super(new THREE.PlaneGeometry(w, h), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uTime: uniforms.uTime, uK: { value: 0 }, uS: { value: new THREE.Vector2(w, h) } }, vertexShader: 'varying vec2 vP; uniform vec2 uS; void main(){ vP = (uv - 0.5)*uS; gl_Position = projectionMatrix*modelViewMatrix*vec4(position, 1.0); }', fragmentShader: `uniform float uTime, uK; uniform vec2 uS; varying vec2 vP; float h1(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233)))*43758.5453); }
    float fall(vec2 p, float dx, float len, float v, float w){ p.x += p.y*0.10; float c = floor(p.x/dx), r = h1(vec2(c, 3.0)), y = p.y/len + uTime*v*(0.85 + 0.3*r) + r*17.0, j = floor(y); float on = step(0.52, h1(vec2(c, j))), f = fract(y), x = abs(fract(p.x/dx) - 0.5)*dx, a = fwidth(p.x); return on*smoothstep(w + a, w, x)*min(1.0, w/a*2.0)*smoothstep(0.0, 0.12, f)*smoothstep(0.62, 0.2, f); }
    void main(){ float a = fall(vP, 0.34, 2.1, 5.6, 0.011)*0.42 + fall(vP + 7.3, 0.21, 1.5, 4.4, 0.008)*0.26; vec2 e = abs(vP)/uS*2.0; a *= uK*smoothstep(1.0, 0.7, e.x)*smoothstep(1.0, 0.6, e.y); if (a < 0.004) discard; gl_FragColor = vec4(vec3(0.80, 0.87, 0.98), a);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}` })); this.position.set(...at); this.renderOrder = 1; this.frustumCulled = false; this.raycast = () => {}; this.set(0); }
  set(k) { this.material.uniforms.uK.value = k; this.visible = k > 0.004; return this; }
  dispose() { this.geometry.dispose(); this.material.dispose(); }
}

// ---------- the lock of tomorrow: the same jade between two lips of steel, broad enough to read what it is made of ----------
const ROWS = 3, COLS = 56, H = 0.185;
export class Seal extends THREE.Group {
  constructor(r = 1) {
    super(); this.r = r; this.u = { uArc: { value: 0.9 }, uWave: { value: 0 }, uLine: { value: 0 }, uFlash: { value: 0 } };
    const g = once('ph-seal', () => soft([[1.046, 0], [1.046, 0.136], [1.060, 0.144], [1.064, 0.150], [1.064, H - 0.008], [1.054, H], [0.950, H], [0.940, H - 0.008], [0.940, 0.150], [0.944, 0.144], [0.956, 0.136], [0.956, -0.136], [0.944, -0.144], [0.940, -0.150], [0.940, 0.008 - H], [0.950, -H], [1.054, -H], [1.064, 0.008 - H], [1.064, -0.150], [1.060, -0.144], [1.046, -0.136], [1.046, 0]], 0.007, 200));
    this.m = steel({ own: true, side: THREE.DoubleSide, fine: 0.8, key: 'seal', uni: this.u, pars: `uniform float uArc, uWave, uLine, uFlash; varying vec3 vRing; ${PRINT_GLSL}`, extra: /* glsl */`{ vec3 q_ = vRing; float a_ = atan(q_.x, q_.z)/6.28318, away = clamp(q_.x/2.128 + 0.5, 0.0, 1.0); if (abs(a_)*2.0 < 1.0 - uArc) discard; // the opening is in front, where the clasp waits ; the cut runs from the left to the right, under the finger
      float r_ = length(q_.xz), h_ = q_.y/0.136, y_ = (h_*0.5 + 0.5)*${ROWS}.0, row = floor(y_), x_ = (a_ + 0.5)*${COLS}.0 + mod(row, 2.0)*0.5, col = mod(floor(x_), ${COLS}.0), s_ = col + row*${COLS}.0 + 1.0, r1 = prh(s_), r2 = prh(s_ + 41.0), jade_ = smoothstep(1.0, 0.97, abs(h_))*step(0.05, abs(r_ - 1.0) + 0.012);
      vec2 p_ = vec2(fract(x_), fract(y_))*2.0 - 1.0; float px_ = fwidth(q_.y)*22.0 + 1e-4, wire_ = smoothstep(0.955 - px_, 0.965, max(abs(p_.x), abs(p_.y)))*min(1.0, 0.10/px_)*jade_, deep_ = 1.0 - smoothstep(0.35, 1.0, max(abs(p_.x), abs(p_.y)));
      float loose = 1.0 - uLine, t_ = (r1 - 0.5)*2.6*loose, c_ = cos(t_), n_ = sin(t_); vec2 e_ = p_ - vec2(r2 - 0.5, r1 - 0.5)*0.42*loose; vec2 w_ = mat2(c_, -n_, n_, c_)*e_; float in_ = smoothstep(0.98, 0.90, max(abs(e_.x), abs(e_.y)))*jade_*(1.0 - wire_), on_ = smoothstep(0.0, 0.05, uWave*1.12 - away - 0.03*r2), k_ = inkOf(w_*1.10, s_)*in_*on_;
      float g1_ = texture2D(tNoise, vec2(a_*9.0, q_.y*2.0) + s_*0.37).r, g2_ = texture2D(tNoise, vec2(a_*37.0, q_.y*6.0 + 0.3)).g; vec3 j_ = mix(vec3(0.008, 0.165, 0.105), vec3(0.070, 0.740, 0.490), clamp(0.12 + 0.46*deep_ + 0.16*h_ + (g1_ - 0.5)*1.2 + (g2_ - 0.5)*0.5 + (r1 - 0.5)*0.22, 0.0, 1.0));
      float en_ = jade_*(1.0 - wire_); diffuseColor.rgb = mix(diffuseColor.rgb, j_, en_); roughnessFactor = mix(roughnessFactor, 0.13, en_); metalnessFactor *= 1.0 - en_; vec3 rf_ = reflect(sysV, sysN); float fz_ = pow(1.0 - max(-dot(sysV, sysN), 0.0), 4.0);
      float front = exp(-pow(abs(uWave*1.12 - away)*13.0, 2.0))*step(0.001, uWave)*step(uWave, 0.999); diffuseColor.rgb = mix(diffuseColor.rgb*(1.0 - 0.45*in_*on_), vec3(0.93, 0.97, 0.93), k_*0.95); roughnessFactor = mix(roughnessFactor, 0.30, k_); // white enamel in the cut
      totalEmissiveRadiance += en_*(1.0 - k_)*(j_*(0.34 + 0.7*uNight) + skyBase(normalize(vec3(rf_.x, abs(rf_.y) + 0.05, rf_.z)))*(0.05 + 0.5*fz_)) + vec3(0.62, 0.90, 0.80)*k_*0.24 + vec3(0.10, 0.95, 0.62)*en_*(front*1.3 + uFlash*0.8 + uLine*0.10)*(0.4 + 0.6*deep_); }` });
    const f = this.m.onBeforeCompile; this.m.onBeforeCompile = (sh, q) => { f.call(this.m, sh, q); sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vRing;').replace('#include <begin_vertex>', '#include <begin_vertex>\n vRing = position;'); };
    this.ring = new THREE.Mesh(g, this.m); this.ring.scale.setScalar(r); this.ring.castShadow = true; this.add(this.ring);
    // the clasp of the small lock, forged larger: its hasp stays open until the ring is whole
    this.lock = new Lock(1); this.clasp = new THREE.Group(); const c = this.lock.clasp; c.removeFromParent(); c.position.set(0, 0, 0.045); c.visible = true; c.scale.setScalar(1.95); this.clasp.add(c); this.clasp.position.z = r; this.clasp.scale.setScalar(r); this.add(this.clasp); this.arc(0.9);
  }
  arc(k) { this.u.uArc.value = k; const s = clamp((k - 0.9) / 0.1); this.lock.hasp.rotation.y = -1.9 * (1 - s) ** 1.3; this.lock.mg.emissiveIntensity = 0.12 + 0.75 * s; return this; } wave(k) { this.u.uWave.value = k; return this; } line(k) { this.u.uLine.value = k; return this; } flash(k) { this.u.uFlash.value = k; return this; }
  dispose() { this.m.dispose(); this.lock.dispose(); }
}
