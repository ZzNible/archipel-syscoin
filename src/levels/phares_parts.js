// What only the lighthouses need: a crowd of 400 lanterns, thin rays of light, the hook of the cheater, rain far away, and the great lock of tomorrow.
import { THREE, glow } from '../core/kit.js';
import { uniforms, patch, SKY_GLSL } from '../core/env.js';
import { sweep } from '../core/sculpt.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { MINT, once, lit, C, V, rnd, Thread, PRINT_GLSL } from '../core/stage_base.js';

const TAU = Math.PI * 2, clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), lathe = (p, n) => new THREE.LatheGeometry(p.map(([x, y]) => new THREE.Vector2(x, y)), n);

// ---------- the crowd: eight rings of lanterns around the foot of a lighthouse, 400 in all, the same gap everywhere ----------
const RINGS = [26, 33, 40, 47, 53, 60, 67, 74];
/** every place [x, y, z, ring, turn], from the centre outwards, and on each ring from the front to the back. r0, r1 = the first and the last ring, in metres */
export const places = (r0, r1) => { const L = []; RINGS.forEach((n, i) => { const r = r0 + (r1 - r0) * i / 7, Q = []; for (let j = 0; j < n; j++) { const a = j / n * TAU, w = Math.atan2(Math.sin(a), Math.cos(a)); Q.push([Math.sin(a) * r, 0, Math.cos(a) * r, i, Math.abs(w) + (w < 0 ? 1e-4 : 0)]); } L.push(...Q.sort((a, b) => a[4] - b[4])); }); return L; };
/** 400 lanterns in three draws: dark bronze, glass, and the light around those that are lit. Same outline as the lantern of the kit, with only the corners that can be seen from here */
export class Crowd extends THREE.Group {
  constructor(list, { size = 0.42, low = false } = {}) {
    super(); this.list = list; this.size = size; const n = this.n = list.length, seg = low ? 8 : 14, k = low ? 'l' : 'h';
    const shell = once('ph-shell' + k, () => { const a = lathe([[0.27, 0], [0.27, 0.07], [0.20, 0.11], [0.15, 0.11]], seg), b = lathe([[0.17, 0.70], [0.235, 0.705], [0.235, 0.755], [0.12, 0.83], [0, 0.845]], seg), P = [], N = [], I = [], bars = low ? [] : [0, 1, 2, 3].map(i => { const t = (i + 0.5) / 4 * TAU, g = new THREE.CylinderGeometry(0.013, 0.013, 0.62, 3, 1, true); return g.translate(Math.sin(t) * 0.205, 0.41, Math.cos(t) * 0.205); }); let o = 0; for (const g of [a, b, ...bars]) { P.push(...g.attributes.position.array); N.push(...g.attributes.normal.array); I.push(...[...g.index.array].map(i => i + o)); o += g.attributes.position.count; } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setIndex(I); return g; }), glass = once('ph-glass' + k, () => lathe([[0.165, 0.10], [0.19, 0.18], [0.19, 0.62], [0.165, 0.71]], seg));
    this.ms = patch(new THREE.MeshStandardMaterial({ color: '#6a5736', roughness: 0.42, metalness: 0.75 }), { rim: 0.10, key: 'crowdb', surf: 'float g_ = texture2D(tNoise, vOP.xz*3.0 + vOP.y*2.0 + vWP.xz*0.7).r; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.13, 0.20, 0.15), smoothstep(0.52, 0.72, g_)*0.6); roughnessFactor += (g_ - 0.4)*0.6; metalnessFactor *= 1.0 - smoothstep(0.52, 0.72, g_)*0.7;' }); this.mg = patch(new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.25 }), { rim: 0.2, key: 'crowd', surf: 'float hi_ = max(diffuseColor.r, max(diffuseColor.g, diffuseColor.b)), lo_ = min(diffuseColor.r, min(diffuseColor.g, diffuseColor.b)), on_ = smoothstep(0.18, 0.6, (hi_ - lo_)/max(hi_, 1e-3)); totalEmissiveRadiance += diffuseColor.rgb*on_*(0.85 + uNight*0.5);' });
    this.mh = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uCol: { value: C(MINT) }, uK: { value: 0.5 } }, vertexShader: 'attribute float aK; varying float vK; varying vec2 vP; void main(){ vK = aK; vP = position.xy; vec4 m = modelViewMatrix*instanceMatrix*vec4(0.0, 0.42, 0.0, 1.0); m.xy += position.xy*length(instanceMatrix[1].xyz)*length(modelMatrix[1].xyz)*1.05; gl_Position = aK < 0.01 ? vec4(2.0, 2.0, 2.0, 1.0) : projectionMatrix*m; }', fragmentShader: 'uniform vec3 uCol; uniform float uK; varying float vK; varying vec2 vP; void main(){ float r = length(vP), a = pow(max(1.0 - r, 0.0), 2.2)*vK*uK; if (a < 0.004) discard; gl_FragColor = vec4(uCol, a);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}' });
    const quad = once('ph-quad', () => new THREE.PlaneGeometry(2, 2)).clone(); this.aK = new THREE.InstancedBufferAttribute(new Float32Array(n), 1); quad.setAttribute('aK', this.aK); this.parts = [[shell, this.ms], [glass, this.mg], [quad, this.mh]].map(([g, m]) => { const q = new THREE.InstancedMesh(g, m, n); q.frustumCulled = false; q.raycast = () => {}; this.add(q); return q; }); this.parts[0].castShadow = this.parts[1].castShadow = !low; this.parts[2].renderOrder = 3;
    this.off = C('#c3ccda'); this.on = C(MINT); this.up = new Float32Array(n).fill(1); this._m = new THREE.Matrix4(); this._c = new THREE.Color(); for (let i = 0; i < n; i++) this.light(i, 0); this.place();
  }
  /** light of lantern i, 0..1 */
  light(i, k) { this.parts[1].setColorAt(i, this._c.lerpColors(this.off, this.on, k)); this.aK.array[i] = k; this.aK.needsUpdate = this.parts[1].instanceColor.needsUpdate = true; return this; }
  /** after changing this.up (0 = not there, 1 = standing) */
  place() { this.list.forEach(([x, y, z], i) => { const s = Math.max(1e-4, this.up[i]) * this.size; this._m.makeScale(s, s, s).setPosition(x, y, z); for (const q of this.parts) q.setMatrixAt(i, this._m); }); for (const q of this.parts) q.instanceMatrix.needsUpdate = true; return this; }
  dispose() { for (const q of this.parts) q.dispose(); this.ms.dispose(); this.mg.dispose(); this.mh.dispose(); this.parts[2].geometry.dispose(); }
}

// ---------- a ray: one thin line with a white heart, and a breath of light around it ----------
export class Ray extends THREE.Group {
  constructor(a, b, { width = 0.05 } = {}) { super(); this.line = new Thread([a, b], { color: '#05bf88', core: '#96ffe0', width, seg: 24 }); this.air = new Thread([a, b], { color: '#1fdda6', core: '#1fdda6', width: width * 4.6, seg: 24 }); this.add(this.air, this.line); this.k(0).go(0); }
  go(k) { this.line.go(k); this.air.go(k); return this; } k(v) { this.line.k(v); this.air.k(v * 0.26); this.visible = v > 0.004; return this; } pulse(k) { this.line.pulse(k); return this; }
  dispose() { this.line.dispose(); this.air.dispose(); }
}

// ---------- forged metal: the marks of the hammer, darker where hands never go ----------
const steel = (col, k = 0.2, metal = 0.85) => patch(new THREE.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: k, roughness: 0.34, metalness: metal }), { rim: 0.12, key: 'forged', surf: 'float g_ = texture2D(tNoise, vOP.xy*2.3 + vOP.z).g, w_ = texture2D(tNoise, vOP.yx*0.9 + 0.3).r; sysN = normalize(sysN + (vec3(g_, w_, fract(g_*5.0)) - 0.5)*0.16); diffuseColor.rgb *= 0.72 + 0.50*w_; totalEmissiveRadiance *= 0.6 + 0.8*w_; roughnessFactor += (g_ - 0.5)*0.35;' });
const ringOf = (R, t) => { const g = new THREE.TorusGeometry(R, t, 14, 56), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, p.getZ(i) * 1.15); return g; };
/** a hook drawn out at the anvil: thick in its bend, a barb at its point */
function hook() { const P = Array.from({ length: 15 }, (_, i) => { const a = Math.PI * (0.55 + 1.45 * i / 14), r = 1 + 0.10 * Math.max(0, i - 11); return [Math.cos(a) * r, Math.sin(a) * r, 0]; }), g = sweep(P, t => 0.115 + 0.095 * Math.sin(Math.PI * Math.min(1, t * 1.12)) - 0.075 * Math.max(0, t - 0.82) / 0.18, { sides: 12, steps: 44, flat: 0.8 }), e = P[14], b = sweep([[e[0], e[1] - 0.02, 0], [e[0] - 0.13, e[1] - 0.12, 0], [e[0] - 0.24, e[1] - 0.30, 0]], [0.075, 0.06, 0.012], { sides: 8, steps: 6 }); for (const q of [g, b]) for (const k of Object.keys(q.attributes)) if (k !== 'position' && k !== 'normal') q.deleteAttribute(k); return mergeGeometries([g, b]); }

// ---------- where the cheater wants to hang his branch: an eyelet of polished steel that breathes, and the open hook at the end of his thread ----------
export class Eyelet extends THREE.Group {
  constructor(r = 0.2) { super(); this.r = r; this.m = steel('#dfe6ee', 0.30); this.mb = new THREE.MeshBasicMaterial({ color: '#2a78ff', transparent: true, depthWrite: false }); this.core = new THREE.Group(); this.core.add(new THREE.Mesh(once('ph-eye', () => ringOf(1, 0.19)), this.m), new THREE.Mesh(once('ph-eyeb', () => new THREE.RingGeometry(1.17, 1.30, 64)), this.mb)); this.air = new THREE.Mesh(once('ph-eyea', () => new THREE.RingGeometry(0.94, 1, 64)), new THREE.MeshBasicMaterial({ color: '#2a78ff', transparent: true, depthWrite: false })); this.add(this.core, this.air); }
  /** it breathes, and a thin blue ring opens around it now and then */
  tick(t, k = 1) { this.core.scale.setScalar(this.r * (1 + 0.07 * Math.sin(t * 3.4))); const w = (t % 1.5) / 1.5; this.air.scale.setScalar(this.r * (1.3 + 1.7 * w)); this.air.material.opacity = 0.7 * (1 - w) ** 1.5 * k; }
  dispose() { this.m.dispose(); this.mb.dispose(); this.air.material.dispose(); }
}
/** the loose end of the cheater's branch: his thread goes on beside his blocks, with an open hook at its end (the origin) */
export class Lead extends THREE.Group {
  constructor(points, r = 0.17) { super(); this.line = new Thread(points, { color: '#d22f45', core: '#ff8d97', width: r * 0.30, seg: 60 }); this.m = steel('#b3202f', 0.20, 0.55); this.arc = new THREE.Mesh(once('ph-hook', hook), this.m); this.arc.castShadow = true; this.arc.scale.setScalar(r); this.r = r; this.add(this.line, this.arc); }
  k(v) { this.line.k(v); this.arc.scale.setScalar(Math.max(0.001, this.r * v)); return this; }
  dispose() { this.line.dispose(); this.m.dispose(); }
}
/** one thin mint wave that opens from a point and is gone. flat = it lies in the plane of a lock, else it faces the eye */
export function wave(c, parent, at, r0, r1, flat = false) {
  const m = new THREE.Mesh(once('ph-wave', () => new THREE.RingGeometry(0.955, 1, 96)), new THREE.MeshBasicMaterial({ color: '#35e0ae', transparent: true, depthWrite: false, side: THREE.DoubleSide })); m.position.copy(V(at)); if (flat) m.rotation.x = -Math.PI / 2; m.raycast = () => {}; parent.add(m); return c.tween(0.75, k => { m.scale.setScalar(r0 + (r1 - r0) * k); m.material.opacity = 0.75 * (1 - k) ** 1.4; }, 'out').then(() => { m.removeFromParent(); m.material.dispose(); }, () => m.material.dispose());
}

// ---------- rain, far behind the lesson: two thin curtains, drawn on one screen of air ----------
export class Rain extends THREE.Mesh {
  constructor({ w = 90, h = 34, at = [0, 12, -17] } = {}) { super(new THREE.PlaneGeometry(w, h), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uTime: uniforms.uTime, uK: { value: 0 }, uS: { value: new THREE.Vector2(w, h) } }, vertexShader: 'varying vec2 vP; uniform vec2 uS; void main(){ vP = (uv - 0.5)*uS; gl_Position = projectionMatrix*modelViewMatrix*vec4(position, 1.0); }', fragmentShader: `uniform float uTime, uK; uniform vec2 uS; varying vec2 vP; float h1(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233)))*43758.5453); }
    float fall(vec2 p, float dx, float len, float v, float w){ p.x += p.y*0.10; float c = floor(p.x/dx), r = h1(vec2(c, 3.0)), y = p.y/len + uTime*v*(0.85 + 0.3*r) + r*17.0, j = floor(y); float on = step(0.52, h1(vec2(c, j))), f = fract(y), x = abs(fract(p.x/dx) - 0.5)*dx, a = fwidth(p.x); return on*smoothstep(w + a, w, x)*min(1.0, w/a*2.0)*smoothstep(0.0, 0.12, f)*smoothstep(0.62, 0.2, f); }
    void main(){ float a = fall(vP, 0.34, 2.1, 5.6, 0.011)*0.42 + fall(vP + 7.3, 0.21, 1.5, 4.4, 0.008)*0.26; vec2 e = abs(vP)/uS*2.0; a *= uK*smoothstep(1.0, 0.7, e.x)*smoothstep(1.0, 0.6, e.y); if (a < 0.004) discard; gl_FragColor = vec4(vec3(0.80, 0.87, 0.98), a);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}` })); this.position.set(...at); this.renderOrder = 1; this.frustumCulled = false; this.raycast = () => {}; this.set(0); }
  set(k) { this.material.uniforms.uK.value = k; this.visible = k > 0.004; return this; }
  dispose() { this.geometry.dispose(); this.material.dispose(); }
}

// ---------- the lock of tomorrow: the same mint ring, broad enough to read what it is made of ----------
const ROWS = 3, COLS = 56;
export class Seal extends THREE.Group {
  constructor(r = 1) {
    super(); this.r = r; this.u = { uArc: { value: 0.9 }, uWave: { value: 0 }, uLine: { value: 0 }, uFlash: { value: 0 }, uRad: { value: r } }; const H = 0.185, T = 0.052;
    const g = once('ph-seal', () => { const P = [], q = 0.045, c = [[1 + T, -H, 0], [1 + T, H, 1], [1 - T, H, 2], [1 - T, -H, 3]], n = 7; for (const [x, y, k] of c) for (let i = 0; i <= n; i++) { const a = -Math.PI / 2 + (k + i / n) * Math.PI / 2; P.push([x - Math.sign(x - 1) * q + Math.cos(a) * q, y - Math.sign(y) * q + Math.sin(a) * q]); } P.push(P[0]); return lathe(P, 200); });
    this.m = patch(new THREE.MeshPhysicalMaterial({ color: MINT, roughness: 0.26, clearcoat: 0.9, clearcoatRoughness: 0.16, emissive: MINT, emissiveIntensity: 0.16 }), { rim: 0.2, uni: this.u, key: 'seal', pars: `uniform float uArc, uWave, uLine, uFlash, uRad; ${PRINT_GLSL}`, surf: /* glsl */`{ vec3 q_ = vOP/uRad; float a_ = atan(q_.x, q_.z)/6.28318, away = abs(a_)*2.0; if (away < 1.0 - uArc) discard; // the opening is in front, where the clasp waits
      float side = step(0.6, abs(dot(normalize(vec3(vON.x, 0.0, vON.z) + 1e-5), normalize(vec3(q_.x, 0.0, q_.z))))*(1.0 - abs(vON.y))), y_ = (q_.y/${(H - 0.028).toFixed(3)}*0.5 + 0.5)*${ROWS}.0, row = floor(y_), x_ = (a_ + 0.5)*${COLS}.0 + mod(row, 2.0)*0.5, col = mod(floor(x_), ${COLS}.0), s_ = col + row*${COLS}.0 + 1.0, r1 = prh(s_), r2 = prh(s_ + 41.0);
      vec2 p_ = vec2(fract(x_), fract(y_))*2.0 - 1.0; float loose = 1.0 - uLine, t_ = (r1 - 0.5)*2.6*loose, c_ = cos(t_), n_ = sin(t_); p_ -= vec2(r2 - 0.5, r1 - 0.5)*0.42*loose; vec2 w_ = mat2(c_, -n_, n_, c_)*p_; float in_ = smoothstep(0.98, 0.90, max(abs(p_.x), abs(p_.y)))*side*step(0.0, y_)*step(y_, ${ROWS}.0), on_ = smoothstep(0.0, 0.05, uWave*1.12 - away - 0.03*r2), k_ = inkOf(w_*1.12, s_)*in_*on_;
      float rim_ = smoothstep(0.128, 0.140, abs(q_.y)), flo_ = texture2D(tNoise, vec2(a_*9.0, q_.y*1.6)).r; diffuseColor.rgb = mix(diffuseColor.rgb*vec3(0.62, 0.80, 0.74)*(0.70 + 0.60*flo_), vec3(0.50, 0.53, 0.56)*(0.75 + 0.5*flo_), rim_); totalEmissiveRadiance *= (1.0 - rim_)*(0.55 + 0.9*flo_); metalnessFactor = rim_*0.85; roughnessFactor = mix(0.22 + 0.16*flo_, 0.38, rim_);
      float front = exp(-pow((uWave*1.12 - away)*13.0, 2.0))*step(0.001, uWave)*step(uWave, 0.999); diffuseColor.rgb = mix(diffuseColor.rgb*(1.0 - 0.30*in_*on_), vec3(0.93, 1.0, 0.97), k_*0.92); totalEmissiveRadiance += vec3(0.62, 0.90, 0.80)*k_*0.34 + vec3(0.7, 1.0, 0.9)*(front*0.85 + uFlash*0.55); }` });
    this.ring = new THREE.Mesh(g, this.m); this.ring.scale.setScalar(r); this.ring.castShadow = false; this.add(this.ring); this.clasp = new THREE.Group(); this.mc = steel('#c9d1d8', 0.16); const b = new THREE.Mesh(once('ph-clasp', () => { const s = new THREE.Shape(), w = 0.115, h = 0.235, q = 0.05; s.moveTo(-w + q, -h); s.lineTo(w - q, -h); s.absarc(w - q, -h + q, q, -Math.PI / 2, 0); s.lineTo(w, h - q); s.absarc(w - q, h - q, q, 0, Math.PI / 2); s.lineTo(-w + q, h); s.absarc(-w + q, h - q, q, Math.PI / 2, Math.PI); s.lineTo(-w, -h + q); s.absarc(-w + q, -h + q, q, Math.PI, Math.PI * 1.5); return new THREE.ExtrudeGeometry(s, { depth: 0.10, bevelEnabled: true, bevelSize: 0.022, bevelThickness: 0.022, bevelSegments: 5, curveSegments: 14 }).translate(0, 0, -0.03); }), this.mc), d = this.dot = new THREE.Mesh(once('ph-dot', () => new THREE.CircleGeometry(0.042, 32)), lit(MINT, 0.5)); d.position.z = 0.0935; this.clasp.add(b, d); this.clasp.position.z = r; this.clasp.scale.setScalar(r); this.add(this.clasp);
  }
  arc(k) { this.u.uArc.value = k; return this; } wave(k) { this.u.uWave.value = k; return this; } line(k) { this.u.uLine.value = k; return this; } flash(k) { this.u.uFlash.value = k; return this; }
  dispose() { this.m.dispose(); this.mc.dispose(); this.dot.material.dispose(); }
}
