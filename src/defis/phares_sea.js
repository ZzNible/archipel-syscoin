// The sea of the storm: the plaza is under water. Four reefs of granite carry the small lighthouses, the lanterns ride on floats of oak, the swell breaks on the rocks,
// and the water rises with the time that is left. One sheet of water, one shape of reef, one draw for the floats, one for the lights that lie on the water.
import { THREE } from '../core/kit.js';
import { patch, uniforms } from '../core/env.js';
import { matter, MATTER_GLSL } from '../core/matter.js';
import { piece, tool, together, turn } from '../core/stage_craft.js';
import { once } from '../core/stage_base.js';
import { tier } from '../core/stage_glass.js';
import { alone } from './alone.js';
import { crease } from '../world_rock.js';
import { clamp, damp, noise3, rng } from '../core/noise.js';

export const LOW = -0.40, HIGH = -0.07; // the water when a tide begins and when it is full, in metres of the stage
const WIND = [0.90, 0.44];

/** a reef: broken granite, flat where the tower stands. Half a metre above the low water, about one metre wide */
function reef(q) {
  const R = rng(77), P = [], I = [], S = [], rock = (x, y, z, r, sy, flat, d) => { const g = new THREE.IcosahedronGeometry(1, d), p = g.attributes.position, at = new Map(), base = P.length / 3; let n = 0; const s = R() * 40, cuts = Array.from({ length: 7 }, () => new THREE.Vector4(R() - 0.5, R() * 0.7 - 0.2, R() - 0.5, 0.70 + R() * 0.2)); for (const c of cuts) { const l = Math.hypot(c.x, c.y, c.z); c.x /= l; c.y /= l; c.z /= l; }
    for (let i = 0; i < p.count; i++) { let a = p.getX(i), b = p.getY(i), c = p.getZ(i); const key = `${Math.round(a * 1e3)},${Math.round(b * 1e3)},${Math.round(c * 1e3)}`; let k = at.get(key); if (k === undefined) { k = base + n++; at.set(key, k); for (const e of cuts) { const u = a * e.x + b * e.y + c * e.z - e.w; if (u > 0) { a -= e.x * u * 0.92; b -= e.y * u * 0.92; c -= e.z * u * 0.92; } } const m = 1 + 0.16 * noise3(a * 1.6 + s, b * 1.6, c * 1.6) + 0.06 * noise3(a * 4.6 + s, b * 4.6, c * 4.6); let Y = y + b * m * r * sy; if (flat !== null && Y > flat) Y = flat + (Y - flat) * 0.12; P.push(x + a * m * r, Y, z + c * m * r); S.push(clamp(0.72 + 0.5 * b + 0.35 * Math.hypot(a, c) - 0.2, 0.4, 1.1)); } I.push(k); } };
  rock(0, -0.42, 0, 0.98, 0.52, 0.015, q ? 4 : 2); const n = 6; for (let i = 0; i < n; i++) { const a = i / n * 6.283 + R() * 0.7, d = 0.74 + R() * 0.24, r = 0.20 + R() * 0.24; rock(Math.sin(a) * d, -0.40 + R() * 0.12, Math.cos(a) * d, r, 0.8 + R() * 0.5, null, q ? 2 : 1); }
  const c = crease(P, I, 0.80), g = new THREE.BufferGeometry(), C = new Float32Array(c.from.length * 3); c.from.forEach((f, i) => { C[i * 3] = C[i * 3 + 1] = C[i * 3 + 2] = S[f]; }); g.setAttribute('position', new THREE.Float32BufferAttribute(c.pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(c.nor, 3)); g.setAttribute('color', new THREE.BufferAttribute(C, 3)); g.setIndex(new THREE.BufferAttribute(c.idx, 1)); return g;
}
/** a float: a slice of oak, two hoops of brass, four pegs for the rope. One metre is the height of its lantern */
const float = () => once('ph-float', () => { const n = tier() ? 26 : 12, L = [piece(turn([[0, -0.16], [0.36, -0.16], [0.445, -0.10], [0.455, -0.03], [0.43, 0.03], [0.34, 0.045], [0, 0.045]], { r: 0.02, n, bend: 1 }), 'wood', { rub: 0.25, s: 0.03 })]; if (tier()) for (const y of [-0.105, -0.005]) L.push(piece(turn([[0.44, y - 0.018], [0.47, y - 0.018], [0.47, y + 0.018], [0.44, y + 0.018]], { r: 0.006, n, closed: true, bend: 1 }), 'brass', { rub: 0.1 })); return together(...L); });

const WATER = q => /* glsl */`
  vec2 p_ = vOP.xz, w_ = vec2(${WIND[0]}, ${WIND[1]}), o_ = vec2(-w_.y, w_.x); float t_ = uTime, d_ = 9.0, lap_ = 0.0, a_ = 0.0;
  vec3 b_ = texture2D(tNoise, p_*0.045 + w_*t_*0.012).rgb, m_ = texture2D(tNoise, p_*0.135 - w_*t_*0.030 + 0.4).rgb, f_ = texture2D(tNoise, vec2(dot(p_, w_)*0.30 - t_*0.10, dot(p_, o_)*0.62)).rgb; ${q ? 'vec3 s_ = texture2D(tNoise, p_*0.52 + w_*t_*0.07 + (m_.rg - 0.5)*0.10).rgb;' : 'vec3 s_ = m_.grb;'}
  float ph_ = dot(p_, w_)*1.25 - t_*1.7 + (b_.r - 0.5)*7.0, pg_ = dot(p_, vec2(0.34, 0.94))*0.83 - t_*1.25 + (m_.r - 0.5)*3.0 + 1.7, sw_ = sin(ph_)*0.62 + sin(pg_)*0.38, h_ = sw_*0.5 + 0.5 + (m_.g - 0.5)*0.9; vec2 n_ = w_*cos(ph_)*0.17 + vec2(0.34, 0.94)*cos(pg_)*0.10 + (b_.gr - 0.5)*0.40 + (m_.rg - 0.5)*0.66 + (f_.rg - 0.5)*0.34 + (s_.rg - 0.5)*0.40;
  for (int i = 0; i < 4; i++) { vec2 e_ = p_ - uReef[i].xy; float l_ = length(e_), g_ = atan(e_.x, e_.y), r_ = l_ - uReef[i].z*(1.0 + 0.09*sin(g_*3.0 + float(i)*2.0) + 0.05*sin(g_*7.0)); if (r_ > 1.6) continue;                  // the swell reaches the rock, climbs, and leaves lace behind it
    float to_ = dot(e_/max(l_, 1e-3), -w_)*0.5 + 0.5, k_ = fract(t_*0.27 + float(i)*0.37 + to_*0.16), at_ = 1.25*(1.0 - k_)*(1.0 - k_); r_ += (m_.r - 0.5)*0.40 + (s_.r - 0.5)*0.14; d_ = min(d_, r_);
    lap_ = max(lap_, smoothstep(0.17, 0.0, abs(r_ - at_))*smoothstep(0.0, 0.25, k_)*smoothstep(1.0, 0.72, k_)*(0.45 + 0.55*to_)); a_ = max(a_, smoothstep(0.55 + 0.35*k_, 0.0, r_)*(0.42 + 0.58*to_)); }
  // foam is a net: thick lines where bubbles meet, holes that grow as it dies
  float net_ = smoothstep(0.42, 0.04, m_.b)*0.75 + smoothstep(0.46, 0.05, s_.b)*0.55, lace_ = clamp(net_*smoothstep(0.30, 0.62, s_.g*0.5 + m_.r*0.5)*1.25, 0.0, 1.0), cap_ = smoothstep(0.60, 0.84, f_.g*0.40 + b_.r*0.26 + h_*0.34), g_ = smoothstep(uGale.y*1.45, uGale.y*0.45, abs(p_.x - uGale.x + p_.y*0.10 + (m_.g - 0.5)*0.8))*uGale.z, far_ = smoothstep(9.0, 30.0, length(p_));
  float foam_ = clamp(lap_*(0.40 + 0.75*lace_) + a_*(0.10 + 0.95*lace_)*0.85 + smoothstep(0.16, 0.0, d_)*0.55 + cap_*(0.08 + 0.56*lace_)*mix(1.0, 0.55, smoothstep(5.0, 14.0, length(p_))) + g_*(0.05 + 0.60*lace_*smoothstep(0.35, 0.60, f_.g) + 0.30*smoothstep(0.56, 0.74, f_.r)), 0.0, 1.0);
  ${q ? `vec2 c_ = p_*2.1, u_ = floor(c_); float z_ = fract(sin(dot(u_, vec2(12.9898, 78.233)))*43758.5453), y_ = fract(t_*1.15 + z_*7.0), x_ = length(fract(c_) - 0.5 - (vec2(z_, fract(z_*17.0)) - 0.5)*0.5), px_ = fwidth(c_.x); foam_ += smoothstep(0.035 + px_, 0.0, abs(x_ - y_*0.26))*(1.0 - y_)*0.16*smoothstep(0.075, 0.035, px_)*step(0.45 - 0.4*g_, fract(z_*31.0))*(1.0 - far_);` : ''}
  n_ *= mix(1.0, 0.45, smoothstep(6.0, 34.0, length(p_))); sysN = normalize(vec3(uRy.x*n_.x + uRy.y*n_.y, 1.0/uStep, uRy.x*n_.y - uRy.y*n_.x)); vec3 v_ = -sysV; float nv_ = dot(sysN, v_); sysN = normalize(sysN + v_*max(0.0, 0.14 - nv_)); nv_ = 0.5*(nv_ + sqrt(nv_*nv_ + 0.045)); // a slope that turns away hides behind the next wave: it fades, without an edge
  float fr_ = 0.03 + 0.72*pow(1.0 - min(nv_, 1.0), 4.0); vec3 deep_ = mix(vec3(0.008, 0.034, 0.060), vec3(0.018, 0.088, 0.112), smoothstep(0.30, 1.25, h_ + (m_.r - 0.5)*0.5))*mix(1.0, 0.62, g_); deep_ += vec3(0.020, 0.095, 0.098)*smoothstep(0.9, 0.0, d_);
  diffuseColor.rgb = mix(deep_, vec3(0.72, 0.79, 0.84), foam_); roughnessFactor = mix(0.20, 0.95, foam_); metalnessFactor = 0.0; vec3 r_ = reflect(sysV, sysN); r_.y = abs(r_.y) + 0.03; totalEmissiveRadiance += skyBase(normalize(r_))*fr_*(1.0 - foam_)*0.95 + deep_*0.42;
  // the light of the hand: the same waves, lit. The body of the water turns green, the crests and the streaks of foam catch the light, the middle is the brightest
  float q_ = length(p_ - uPool.xy)/uPool.z, lit_ = smoothstep(1.0, 0.985, q_)*uPool.w; if (lit_ > 0.0) { float up_ = smoothstep(0.20, 1.20, h_ + (m_.r - 0.5)*0.55 + (s_.b - 0.5)*0.30), sk_ = smoothstep(0.42, 0.80, f_.g*0.55 + s_.g*0.45), th_ = smoothstep(0.17, 0.0, abs(m_.r - s_.g + (f_.r - 0.5)*0.30));
    totalEmissiveRadiance += (mix(vec3(0.020, 0.140, 0.155), vec3(0.150, 0.500, 0.455), up_) + vec3(0.62, 0.62, 0.50)*(sk_*0.60 + th_*th_*0.17)*(0.4 + 0.6*up_) + vec3(0.80, 0.76, 0.64)*foam_*0.9)*(1.20 - 0.38*q_*q_)*lit_; }`;

const ROCK = /* glsl */`vec3 n1_, n2_; Mat a_ = matTri(M_rock, vOP/3.0 + uSeed, vON, n1_), b_ = matTri(M_rock, vOP/0.9 + 0.37 + uSeed, vON, n2_); vec3 k_ = texture2D(tNoise, vOP.xz*0.55 + vOP.y*0.4 + uSeed).rgb, s_ = texture2D(tNoise, vOP.xy*4.3 + vOP.z*3.1).rgb; vec3 c_ = mix(vec3(1.0), a_.c/matFar(M_rock)*b_.c/matFar(M_rock), 0.6)*mix(vec3(0.260, 0.250, 0.240), vec3(0.480, 0.450, 0.415), k_.r)*(0.75 + 0.5*step(0.60, s_.g) - 0.35*step(0.64, s_.r));
  float w_ = vOP.y - uSea + (k_.g - 0.5)*0.12, wet_ = smoothstep(0.30, 0.10, w_), weed_ = smoothstep(0.13, 0.02, w_)*smoothstep(0.35, 0.6, k_.b*0.6 + s_.b*0.4); c_ *= mix(1.0, 0.42, wet_); c_ = mix(c_, vec3(0.045, 0.062, 0.022), weed_*0.8); c_ = mix(c_, vec3(0.62, 0.68, 0.72), smoothstep(0.045, 0.0, abs(w_ - 0.015))*0.6);
  diffuseColor.rgb = c_*vColor.r*a_.o; vec3 n_ = normalize(n1_ + (n2_ - vON)*0.7); sysN = normalize(vec3(uRy.x*n_.x + uRy.y*n_.z, n_.y, uRy.x*n_.z - uRy.y*n_.x)); roughnessFactor = mix(0.86, 0.26, wet_); metalnessFactor = 0.0;
  vec3 q_ = vWP - uO; totalEmissiveRadiance += diffuseColor.rgb*vec3(1.0, 0.90, 0.72)*(uPool.w*0.9)*smoothstep(1.02, 0.94, length(vec2(uTurn.x*q_.x - uTurn.y*q_.z, uTurn.y*q_.x + uTurn.x*q_.z) - uPool.xy)/uPool.z)*(0.35 + 0.65*max(n_.y, 0.0));`; // the last line: the light of the hand climbs on the rock

export class Shore {
  /** g: the challenge ; K: its stage ; lamps: the lanterns */
  constructor(g, K, lamps) {
    const q = tier(), I = g.isle, a = I.stage.rotation.y; alone(g); Object.assign(this, { g, lamps, y: LOW, want: LOW, next: [0.6, 1.5, 2.4, 3.1], spray: 0 }); this.u = { uRy: { value: new THREE.Vector2(Math.cos(a), Math.sin(a)) }, uReef: { value: [0, 1, 2, 3].map(() => new THREE.Vector4(0, 0, 1, 0)) }, uGale: { value: new THREE.Vector3(99, 1, 0) }, uSea: { value: LOW }, uPool: { value: new THREE.Vector4(0, 0, 1, 0) }, uO: { value: I.stage.getWorldPosition(new THREE.Vector3()) }, uStep: { value: q ? 1 : 0.8 } };
    const std = q ? THREE.MeshStandardMaterial : THREE.MeshLambertMaterial, own = m => { m.raycast = () => {}; return K.add(m); }, water = this.water = own(new THREE.Mesh(new THREE.CircleGeometry(420, 48).rotateX(-Math.PI / 2), patch(new std({ color: '#ffffff' }), { rim: 0, key: 'storm' + q, uni: this.u, pars: 'uniform vec2 uRy; uniform vec4 uReef[4], uPool; uniform vec3 uGale; uniform float uStep;', surf: WATER(q) }))); water.receiveShadow = q > 0;
    const geo = reef(q); this.reefs = [0.4, 2.3, 4.1, 5.5].map((rot, i) => { const m = own(new THREE.Mesh(geo, patch(new std({ vertexColors: true }), { rim: 0.05, key: 'reef' + q, uni: { ...matter, uRy: { value: new THREE.Vector2(Math.cos(a + rot), Math.sin(a + rot)) }, uSea: this.u.uSea, uPool: this.u.uPool, uTurn: this.u.uRy, uO: this.u.uO, uSeed: { value: i * 0.27 } }, pars: `${MATTER_GLSL}uniform vec4 uPool; uniform vec3 uO; uniform vec2 uRy, uTurn; uniform float uSea, uSeed;`, surf: ROCK }))); m.rotation.y = rot; m.receiveShadow = true; m.castShadow = q > 1; m.visible = false; return m; });
    const n = lamps.n; this.floats = own(new THREE.InstancedMesh(float(), tool(), n)); this.floats.frustumCulled = false; this.floats.castShadow = q > 1; this.floats.receiveShadow = true; this._o = new THREE.Object3D();
    // the light of each lantern lies on the water in front of it, broken by the swell
    const quad = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2).translate(0, 0, 0.5); this.aL = new THREE.InstancedBufferAttribute(new Float32Array(n * 2), 2); quad.setAttribute('aL', this.aL); this.gleam = own(new THREE.InstancedMesh(quad, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uTime: uniforms.uTime }, vertexShader: 'attribute vec2 aL; varying vec2 vU, vL; void main(){ vU = vec2(position.x*2.0, position.z); vL = aL; gl_Position = projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position, 1.0); }', fragmentShader: 'varying vec2 vU, vL; uniform float uTime; void main(){ float y = vU.y, x = vU.x + 0.28*sin(y*17.0 - uTime*3.1 + vL.y)*y + 0.14*sin(y*41.0 - uTime*4.7 + vL.y*2.0), a = smoothstep(0.62, 0.0, abs(x))*(0.45 + 0.55*sin(y*30.0 - uTime*4.0 + vL.y*3.0))*smoothstep(1.0, 0.25, y)*smoothstep(0.0, 0.10, y); if (a < 0.01) discard; gl_FragColor = vec4(mix(vec3(0.30, 0.34, 0.36), vec3(0.10, 0.95, 0.66), vL.x), a*(0.16 + 0.52*vL.x));\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}' }), n)); this.gleam.frustumCulled = false; this.gleam.renderOrder = 1;
    g.offs.push(() => { for (const m of [water, this.gleam]) { m.geometry.dispose(); m.material.dispose(); } geo.dispose(); this.reefs.forEach(m => m.material.dispose()); this.floats.dispose(); });
  }
  /** the reefs go where the towers are: spots [x, z], s = how wide one reef is */
  lay(spots, s) { this.s = s; this.reefs.forEach((m, i) => { m.position.set(spots[i][0], 0, spots[i][1]); m.scale.setScalar(s); m.visible = true; }); this.spots = spots; }
  /** 0 = the tide is low, 1 = it is full */
  tide(k) { this.want = LOW + (HIGH - LOW) * clamp(k); }
  /** where the light of the hand lies */
  lamp(x, z, r, k) { this.u.uPool.value.set(x, z, r, k); }
  gale(x, w, k) { this.u.uGale.value.set(x, w, k); }
  /** height of the swell at one place */
  swell(x, z) { const t = uniforms.uTime.value; return 0.045 * Math.sin((x * WIND[0] + z * WIND[1]) * 1.25 - t * 1.7) + 0.02 * Math.sin(x * 2.1 - z * 1.7 + t * 2.3); }
  /** puts one lantern on its float. up 0..1: it is there */
  ride(i, o, h, lit) { const y = this.y + this.swell(o.position.x, o.position.z), e = 0.35, s = o.scale.x, X = (this.swell(o.position.x + e, o.position.z) - this.swell(o.position.x - e, o.position.z)) / (2 * e), Z = (this.swell(o.position.x, o.position.z + e) - this.swell(o.position.x, o.position.z - e)) / (2 * e); o.position.y = y + 0.045 * s; o.rotation.set(Z * 1.1, 0, -X * 1.1); const f = this._o; f.position.set(o.position.x, y + 0.03, o.position.z); f.rotation.set(o.rotation.x, i * 1.7, o.rotation.z); f.scale.setScalar(s); f.updateMatrix(); this.floats.setMatrixAt(i, f.matrix); f.position.set(o.position.x, this.y + 0.02, o.position.z + s * 0.25); f.rotation.set(0, 0, 0); f.scale.set(s * 0.62, 1, s * 2.0); f.updateMatrix(); this.gleam.setMatrixAt(i, f.matrix); this.aL.setXY(i, lit, i * 1.3); }
  update(dt, wet = 0) {
    const g = this.g; this.y = damp(this.y, this.want, 1.8, dt); this.water.position.y = this.y; this.u.uSea.value = this.y; this.floats.instanceMatrix.needsUpdate = this.gleam.instanceMatrix.needsUpdate = this.aL.needsUpdate = true;
    this.reefs.forEach((m, i) => { const r = this.s * (1.02 - (this.y + 0.42) * 0.42); this.u.uReef.value[i].set(m.position.x, m.position.z, r, 0); });
    // a wave breaks on one of the rocks
    this.next = this.next.map((t, i) => { t -= dt * (1 + wet); if (t > 0) return t; const [x, z] = this.spots[i], s = this.s; if (!g.paused && this.reefs[i].visible) { const p = g.world(new THREE.Vector3(x - WIND[0] * s * 0.95, this.y + 0.1, z - WIND[1] * s * 0.95 + 0.1)); g.fx.burst(p, ['#c9d6e2', '#93a8bb', '#e6eef4'], g.app.reduced ? 5 : 15, { speed: 1.5, up: 2.1, size: 0.30 * s, life: 0.75, grav: -5.5, kind: 4, add: 0, k: 0.75, drag: 1.0 }); } return 2.6 + Math.random() * 2.2; });
  }
}
