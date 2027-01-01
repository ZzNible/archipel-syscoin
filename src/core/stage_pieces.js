// The small things of the lessons: the fingerprint of a block, the lanterns of those who watch, a key, a hammer, and the signs that show a gesture.
import { toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js';
import { THREE } from './kit.js';
import { uniforms } from './env.js';
import { GLASS, MINT, once, C, V, PRINT_GLSL } from './stage_base.js';
import { sweep } from './sculpt.js';
import { noise3 } from './noise.js';
import { craft, tool, piece, together, turn, forged, plainly, MADE } from './stage_craft.js';
import { tier } from './stage_glass.js';

const lathe = (pts, n = 40) => new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), n);
/** a profile with a soft edge: points [radius, height], every corner rounded by r */
export const soft = (pts, r = 0.02, n = 40) => { const P = []; pts.forEach(([x, y], i) => { const a = pts[i - 1], b = pts[i + 1]; if (!a || !b) return P.push([x, y]); const u = [a[0] - x, a[1] - y], v = [b[0] - x, b[1] - y], lu = Math.hypot(...u), lv = Math.hypot(...v), k = Math.min(r, lu / 2, lv / 2); for (let j = 0; j <= 4; j++) { const t = j / 4, p = (1 - t) ** 2, q = 2 * t * (1 - t), s = t * t; P.push([(x + u[0] / lu * k) * p + x * q + (x + v[0] / lv * k) * s, (y + u[1] / lu * k) * p + y * q + (y + v[1] / lv * k) * s]); } }); return lathe(P, n); };

const TAU = Math.PI * 2, sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

// ---------- the fingerprint of a block: a plaque of white enamel in a brass frame, its drawing cut in it and filled with the colour of the block ----------
/** how far a point is from the lines of the drawing of PRINT_GLSL (same numbers, same drawing), negative inside: what an engraver needs */
const CUT_GLSL = /* glsl */`float cutOf(vec2 p, float s){ p.y *= 0.82; float r = length(p), o = 9.0; if (s < -0.5) { float a = atan(p.x, p.y)/6.28318, n = -s + 0.5; o = r - 0.09; for (int i=0;i<3;i++) { float q = floor(mod(n, 8.0)); n = floor(n/8.0) + 0.5; o = min(o, gapd(r, 0.30 + float(i)*0.225, a, q/8.0, 0.155) - 0.066); } return o; }
  float a = atan(p.x, -p.y)/6.28318 + 0.5; for (int i=0;i<5;i++) { float f = float(i), R = 0.10 + f*0.172, g = prh(s + f*7.31), h = 0.06 + 0.11*prh(s + f*3.17 + 5.0), d = gapd(r, R, a, g, h); if (i > 1) d = max(d, gapd(r, R, a, g + 0.30 + 0.34*prh(s + f*1.7 + 9.0), 0.03 + 0.05*prh(s + f + 2.0))); o = min(o, d - 0.043); } return o; }`;
/** a plaque one metre wide: a frame of brass with a thin step, a field that swells a little */
const plaque = () => { const n = plainly() ? 6 : 10, R = [[0.30, -0.080], [0.455, -0.080], [0.485, -0.072], [0.500, -0.045], [0.500, 0.045], [0.494, 0.066], [0.480, 0.080], [0.462, 0.084], [0.450, 0.078], [0.446, 0.062], [0.440, 0.057], [0.41, 0.061], [0.33, 0.067], [0.18, 0.073], [0.001, 0.075]], pos = [], idx = [], N = 4 * (n + 1), ring = (h, z) => { const c = Math.min(h, Math.max(0.001, 0.105 - (0.5 - h))) ; for (let q = 0; q < 4; q++) for (let j = 0; j <= n; j++) { const a = (q + j / n) * Math.PI / 2, x = [1, -1, -1, 1][q] * (h - c), y = [1, 1, -1, -1][q] * (h - c); pos.push(x + Math.cos(a) * c, y + Math.sin(a) * c, z); } };
  pos.push(); for (const [h, z] of R) ring(h, z); for (let i = 0; i < R.length - 1; i++) for (let j = 0; j < N; j++) { const a = i * N + j, b = i * N + (j + 1) % N, c = a + N, d = b + N; idx.push(a, b, c, b, d, c); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); piece(g, 'brass', { s: 0.012 }); const k = g.attributes.color; for (let i = 0; i < R.length; i++) if (i > 9) for (let j = 0; j < N; j++) { const q = i * N + j, x = pos[q * 3], y = pos[q * 3 + 1], l = Math.hypot(x * 0.2, y * 0.2, 1); k.setX(q, MADE.china / 8); g.attributes.normal.setXYZ(q, x * 0.2 / l, y * 0.2 / l, 1 / l); } return g; };
export class Print extends THREE.Group {
  constructor({ kind = 'sys', seed = 1, size = 0.8 } = {}) {
    super(); this.isPrint = true; this.kind = kind; this.seed = seed; this.size = size; const u = this.u = { uSeed: { value: seed }, uInk: { value: C(GLASS[kind][0]) }, uSeen: { value: 1 }, uGlow: { value: 0 }, uWide: { value: seed < 0 ? 0.42 : 0.415 } }; // a drawing told exactly fills its tile as inside a block
    const m = this.m = craft(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.3, metalness: 1 }), { rim: 0.05, uni: u, key: 'print', pars: `uniform float uSeed, uSeen, uGlow, uWide; uniform vec3 uInk; ${PRINT_GLSL}\n${CUT_GLSL}`, surf: /* glsl */`
      made(vColor.r > 0.45 ? vec3(0.625, 0.5, 0.0) : vec3(0.25, vColor.gb), vON, sysV, diffuseColor.rgb, roughnessFactor, metalnessFactor, sysN);
      if (vColor.r > 0.45) { vec2 p_ = vRaw.xy/uWide; float w_ = fwidth(p_.x) + 1e-4, d_ = cutOf(p_, uSeed); vec2 e_ = vec2(max(0.012, w_), 0.0), g_ = vec2(cutOf(p_ + e_.xy, uSeed), cutOf(p_ + e_.yx, uSeed)) - d_; g_ /= max(length(g_), 1e-4);
        float in_ = smoothstep(w_, -w_, d_)*uSeen, fine_ = smoothstep(0.030, 0.008, w_), wire_ = smoothstep(w_, -w_, abs(d_ - 0.011) - 0.011)*uSeen*fine_, lip_ = smoothstep(0.034, 0.0, abs(d_ + 0.004))*uSeen*fine_;
        // enamel: deep where the cut is deep, thinner and brighter near its walls ; a thread of brass keeps it from the white
        float sun_ = dot(g_, vec2(0.45, 0.80)), cut_ = smoothstep(-0.040, 0.0, d_); vec3 deep_ = uInk*mix(0.62, 0.86, cut_)*(1.0 - 0.72*cut_*smoothstep(0.0, 0.7, sun_)*fine_) + (uInk*0.45 + 0.10)*cut_*smoothstep(0.1, 0.9, -sun_)*fine_; { float age_ = texture2D(tNoise, vRaw.xy*0.9 + uSeed*0.13).r, dot_ = smoothstep(0.80, 0.86, texture2D(tNoise, vRaw.xy*5.3 + uSeed*0.31).r), rim_ = smoothstep(0.38, 0.45, max(abs(vRaw.x), abs(vRaw.y))); diffuseColor.rgb *= mix(vec3(1.0), vec3(0.80, 0.74, 0.62), clamp(rim_*(0.35 + age_*0.6) + (age_ - 0.62)*0.5, 0.0, 1.0)); diffuseColor.rgb *= 1.0 - 0.35*dot_; } diffuseColor.rgb = mix(diffuseColor.rgb, deep_, in_); vec3 b_ = vec3(0.55, 0.36, 0.13)*roomOf(reflect(sysV, sysN)); diffuseColor.rgb = mix(diffuseColor.rgb, b_, wire_*0.85); metalnessFactor = wire_*0.85; roughnessFactor = mix(roughnessFactor, mix(0.10, 0.30, wire_), max(in_, wire_));
        sysN = bend(sysN, dFdx(vRaw.xy), dFdy(vRaw.xy), g_*lip_*(d_ < -0.004 ? 0.55 : -0.35)); totalEmissiveRadiance += mix(vec3(0.20, 0.20, 0.205)*(1.0 - 0.45*uNight), uInk*(0.14 + uGlow), in_); }
      else totalEmissiveRadiance += uInk*uGlow*0.12;` });
    this.tile = new THREE.Mesh(once('st-tile' + plainly(), plaque), m); this.tile.scale.setScalar(size); this.tile.castShadow = true; this.add(this.tile);
  }
  /** its light 0..1, and how much of the drawing is there */
  glow(k) { this.u.uGlow.value = k; return this; } ink(k) { this.u.uSeen.value = k; return this; }
  dispose() { this.m.dispose(); }
}

// ---------- lanterns: one for each machine that watches. A lamp of a ship: brass, a cage, thick ribbed glass, a small flame. All of them in three draws ----------
/** off: clear glass, no flame. Any other name or colour lights the glass */
const LAMP = { off: '#c3ccda', mint: MINT, blue: '#4b95ff', bad: '#ff5a6b' };
/** brass of a lantern one metre high. fine 2: near the eye, 1: a few together, 0: a crowd */
export const lampCase = fine => once('st-lamp' + fine, () => { const n = [9, 16, 36][fine], r = fine ? 0.007 : 0.001, bend = fine > 1 ? 2 : 1, T = (p, o = {}) => piece(turn(p, { r, n, bend, ...o }), 'brass', { s: 0.016 });
  if (!fine) { const bar = i => { const a = (i + 0.5) / 4 * TAU, g = new THREE.CylinderGeometry(0.014, 0.014, 0.62, 3, 1, true).translate(0, 0.41, 0.222).rotateY(a); return piece(g, 'brass'); }; return together(T([[0.27, 0], [0.272, 0.05], [0.215, 0.075], [0.20, 0.13]]), T([[0.17, 0.70], [0.24, 0.71], [0.235, 0.74], [0.13, 0.79], [0.115, 0.85], [0.001, 0.885]]), piece(new THREE.TorusGeometry(0.228, 0.011, 3, 12).rotateX(Math.PI / 2).translate(0, 0.42, 0), 'brass'), ...[0, 1, 2, 3].map(bar)); }
  const bars = fine > 1 ? 6 : 5, L = [T([[0, 0.004], [0.24, 0.004], [0.262, 0], [0.272, 0.014], [0.272, 0.034], [0.256, 0.046], [0.246, 0.050], [0.250, 0.062], [0.236, 0.078], [0.212, 0.084], [0.206, 0.098], [0.214, 0.108], [0.214, 0.126], [0.196, 0.134], [0.150, 0.134]]),
    T([[0.150, 0.694], [0.200, 0.694], [0.214, 0.702], [0.214, 0.716], [0.246, 0.722], [0.252, 0.736], [0.240, 0.750], [0.190, 0.764], [0.140, 0.784], [0.112, 0.800], [0.106, 0.812], [0.106, 0.848], [0.124, 0.852], [0.128, 0.862], [0.100, 0.878], [0.040, 0.892], [0.026, 0.900], [0.028, 0.912], [0.016, 0.922], [0, 0.923]]),
    ...[0.262, 0.560].map(y => piece(new THREE.TorusGeometry(0.2275, 0.0085, fine > 1 ? 6 : 4, n).rotateX(Math.PI / 2).translate(0, y, 0), 'brass', { s: 0.01 }))];
  for (let i = 0; i < bars; i++) { const a = (i + 0.5) / bars * TAU, c = Math.sin(a), d = Math.cos(a), p = (q, y) => [c * q, y, d * q]; L.push(piece(sweep([p(0.226, 0.066), p(0.236, 0.10), p(0.237, 0.41), p(0.236, 0.70), p(0.222, 0.740)], 0.0095, { sides: fine > 1 ? 6 : 3, steps: fine > 1 ? 10 : 6 }), 'brass', { s: 0.01, rub: 0.15 })); if (fine > 1) for (const y of [0.262, 0.560]) L.push(piece(new THREE.SphereGeometry(0.0145, 6, 4).translate(c * 0.236, y, d * 0.236), 'brass')); }
  // holes that let the smoke out, and the handle on its two ears
  if (fine > 1) for (let i = 0; i < 9; i++) { const a = i / 9 * TAU; L.push(piece(new THREE.CylinderGeometry(0.011, 0.011, 0.004, 8).rotateX(Math.PI / 2).translate(0, 0.830, 0.1055).rotateY(a), 'dark')); }
  const ring = []; for (let i = 0; i <= 12; i++) { const a = i / 12 * Math.PI; ring.push([Math.cos(a) * 0.150, 0.772 + Math.sin(a) * 0.176, 0]); } L.push(piece(sweep(ring, k => 0.0085 + 0.004 * sm(0.30, 0.5, k) * sm(0.70, 0.5, k), { sides: fine > 1 ? 7 : 4, steps: fine > 1 ? 24 : 12 }), 'brass', { s: 0.01, rub: (x, y) => sm(0.86, 0.94, y) })); for (const x of [-1, 1]) L.push(piece(new THREE.SphereGeometry(0.022, 12, 8).scale(0.8, 1, 1).translate(x * 0.152, 0.772, 0), 'brass')); return together(...L); });
const RIB = 0.0633;
export const lampGlass = fine => once('st-lampg' + fine, () => { const P = [], m = [3, 10, 40][fine]; for (let i = 0; i <= m; i++) { const k = i / m, y = 0.125 + 0.58 * k; P.push(new THREE.Vector2(0.176 + 0.022 * Math.sin(k * Math.PI) ** 0.6 + (fine > 1 ? 0.0055 * Math.abs(Math.cos(y / RIB * Math.PI)) : 0), y)); } return new THREE.LatheGeometry(P, [9, 16, 36][fine]); });
const WICK = 0.30;
/** thick glass in the colour of the instance: grey = no flame. The ray goes through a ribbed wall and passes near the flame; nothing is really transparent, so four hundred of them cost little */
export const lampMat = (key = 'lamp') => craft(new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.12 }), { rim: 0, eye: true, key, surf: /* glsl */`
  vec3 col_ = diffuseColor.rgb; float hi_ = max(col_.r, max(col_.g, col_.b)), lo_ = min(col_.r, min(col_.g, col_.b)), on_ = smoothstep(0.18, 0.6, (hi_ - lo_)/max(hi_, 1e-3)), px_ = length(vec2(dFdx(vRaw.y), dFdy(vRaw.y)))/${RIB}, see_ = smoothstep(0.55, 0.12, px_), ph_ = vRaw.y/${RIB}*3.14159, rib_ = sin(ph_*2.0)*see_, seam_ = pow(abs(sin(ph_)), 14.0)*see_;
  vec3 rd_ = normalize(vRaw - vEye); rd_.y += rib_*0.22; rd_ = normalize(rd_); float t_ = -dot(vRaw.xz, rd_.xz)/max(dot(rd_.xz, rd_.xz), 1e-3); vec3 q_ = vRaw + rd_*max(t_, 0.0); float x_ = length(q_.xz), y_ = q_.y - ${WICK}, id_ = dot(floor(vWP.xz*1.3), vec2(1.7, 2.9)), fl_ = 1.0 + 0.07*sin(uTime*9.0 + id_) + 0.05*sin(uTime*14.3 + id_*2.0), up_ = y_/(0.20*fl_), body_ = 0.052*sqrt(max(up_, 0.0))*max(1.0 - up_, 0.0)*2.3;
  float flame_ = smoothstep(0.018, -0.012, x_ - body_)*step(0.0, up_)*step(up_, 1.0), near_ = length(vec2(x_, (y_ - 0.07)*0.72)), halo_ = 1.0/(1.0 + near_*near_*62.0), burn_ = smoothstep(0.014, -0.010, x_ - mix(0.105, 0.026, smoothstep(0.205, 0.262, q_.y)))*smoothstep(${WICK} - 0.008, ${WICK} - 0.022, q_.y), nv_ = clamp(-dot(sysN, sysV), 0.0, 1.0), wall_ = pow(1.0 - nv_, 2.2);
  vec3 rf_ = refract(sysV, sysN, 0.72), back_ = skyBase(normalize(vec3(-rf_.x, abs(rf_.y + rib_*0.5)*0.8 + 0.03, -rf_.z)))*(0.30 + 0.16*rib_); back_ = mix(back_, vec3(dot(back_, vec3(0.2, 0.7, 0.1))), 0.72)*vec3(0.86, 0.98, 0.92)*mix(0.6, 1.0, nv_); back_ = mix(back_, vec3(0.10, 0.066, 0.026), burn_*0.85); back_ *= 1.0 - 0.45*seam_;
  vec3 tint_ = pow(max(col_/max(hi_, 1e-3), vec3(0.002)), vec3(1.25)), lit_ = tint_*(0.24 + 1.55*halo_ + 0.35*wall_ + 0.13*rib_)*(1.0 - 0.35*seam_)*(1.0 - 0.7*burn_); lit_ += mix(tint_, vec3(1.0), 0.72)*flame_*3.0; lit_ *= 0.92 + 0.35*uNight;
  diffuseColor.rgb = mix(vec3(0.035, 0.045, 0.045), tint_*0.12, on_); totalEmissiveRadiance += mix(back_, lit_, on_); roughnessFactor = 0.10; sysN = normalize(sysN + vec3(0.0, rib_*0.30, 0.0));` });
/** the breath of light around each lit lantern: one draw for all */
const airMat = () => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uCalm: uniforms.uCalm, uCalmR: uniforms.uCalmR }, vertexShader: `attribute float aK; varying vec4 vC; varying vec2 vP; uniform vec4 uCalm; uniform vec2 uCalmR; void main(){ vP = position.xy; vec4 w = modelMatrix*instanceMatrix*vec4(0.0, 0.42, 0.0, 1.0); vec3 c = vec3(1.0);
#ifdef USE_INSTANCING_COLOR
 c = instanceColor;
#endif
 vC = vec4(c, aK*(1.0 - 0.85*uCalm.w*smoothstep(uCalmR.x, uCalmR.y, distance(w.xz, uCalm.xz)))); vec4 m = viewMatrix*w; m.xy += position.xy*length(instanceMatrix[1].xyz)*length(modelMatrix[1].xyz)*0.95; gl_Position = aK < 0.01 ? vec4(2.0, 2.0, 2.0, 1.0) : projectionMatrix*m; }`, fragmentShader: `varying vec4 vC; varying vec2 vP; void main(){ float r = min(length(vP), 1.0), a = (0.80*exp(-r*r*18.0) + 0.24*pow(1.0 - r, 2.0))*vC.a; if (a < 0.003) discard; gl_FragColor = vec4(vC.rgb, a);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}` });
export class Lanterns extends THREE.Group {
  /** places: list of [x, y, z] (foot of each lantern) ; size = its height in metres */
  constructor(places, { size = 0.9, light = 'off' } = {}) {
    super(); this.isLanterns = true; this.size = size; const n = this.n = places.length, fine = n > 8 || plainly() && n > 3 ? 0 : plainly() || n > 3 ? 1 : 2, inst = (g, m) => { const q = new THREE.InstancedMesh(g, m, n); q.frustumCulled = false; this.add(q); return q; };
    this.mg = lampMat(); this.shell = inst(lampCase(fine), tool()); this.glass = inst(lampGlass(fine), this.mg); this.shell.castShadow = this.glass.castShadow = true; const quad = new THREE.PlaneGeometry(2, 2); this.aK = new THREE.InstancedBufferAttribute(new Float32Array(n), 1); quad.setAttribute('aK', this.aK); this.air = inst(quad, airMat()); this.air.raycast = () => {}; this.air.renderOrder = 3;
    this.spots = places.map(p => { const o = new THREE.Object3D(); o.position.copy(V(p)); o.scale.setScalar(size); o.r = size * 0.3; this.add(o); return o; });
    const { aK } = this; this.halos = this.spots.map((_, i) => ({ material: { get opacity() { return aK.array[i]; }, set opacity(v) { aK.array[i] = v; aK.needsUpdate = true; } } })); // a light can flare
    this.col = this.spots.map(() => C(LAMP.off)); this.k = this.spots.map(() => 0); this._c = new THREE.Color(); for (let i = 0; i < n; i++) this.set(i, light); this.place();
  }
  /** one lantern takes a light: 'off' | 'mint' | 'blue' | 'bad' | a colour ; k = how far it is on the way */
  set(i, light = 'mint', k = 1) { const c = this.col[i].lerpColors(C(LAMP.off), C(LAMP[light] || light), light === 'off' ? 0 : k); this.k[i] = light === 'off' ? 0 : k; this.glass.setColorAt(i, c); this.glass.instanceColor.needsUpdate = true; this.air.setColorAt(i, this._c.set(LAMP[light] || light)); this.aK.array[i] = this.k[i] * 0.34; this.aK.needsUpdate = this.air.instanceColor.needsUpdate = true; this.air.visible = this.k.some(q => q > 0.01); return this; }
  all(light, k) { for (let i = 0; i < this.n; i++) this.set(i, light, k); return this; }
  /** after moving or scaling a spot */
  place() { this.spots.forEach((o, i) => { o.updateMatrix(); for (const q of [this.shell, this.glass, this.air]) q.setMatrixAt(i, o.matrix); }); this.shell.instanceMatrix.needsUpdate = this.glass.instanceMatrix.needsUpdate = this.air.instanceMatrix.needsUpdate = true; return this; }
  /** the middle of the glass of lantern i: for labels, targets and sparks */
  at(i, out = new THREE.Vector3()) { return out.copy(this.spots[i].position).setY(this.spots[i].position.y + this.spots[i].scale.y * 0.42); }
  dispose() { this.shell.dispose(); this.glass.dispose(); this.air.dispose(); this.mg.dispose(); this.air.material.dispose(); this.air.geometry.dispose(); }
}

// ---------- a key: old silver, cut and engraved by hand, with a ring of blue enamel in its bow ----------
const bow = (p, n) => turn(p, { r: 0.006, n, closed: true, bend: 1 }).rotateX(Math.PI / 2).translate(-0.36, 0, 0);
const keyShape = plain => { const n = plain ? 28 : 56, L = [], put = (g, o) => L.push(piece(g, 'silver', { s: 0.012, ...o })), half = [[0.092, 0], [0.094, 0.030], [0.106, 0.044], [0.120, 0.040], [0.126, 0.048], [0.136, 0.048], [0.140, 0.026], [0.206, 0.026], [0.210, 0.050], [0.220, 0.052], [0.226, 0.040], [0.236, 0.042], [0.250, 0.050], [0.264, 0.040], [0.272, 0.018]];
  put(bow([...half, ...half.slice(1).reverse().map(([r, z]) => [r, -z])], n)); // the bow: a bead, a groove for the enamel, a moulding
  for (const a of [0, Math.PI / 2, Math.PI]) put(turn([[0.024, -0.016], [0.022, -0.006], [0.015, 0.002], [0.025, 0.010], [0.031, 0.022], [0.027, 0.036], [0.013, 0.046], [0.006, 0.052], [0, 0.053]], { r: 0.004, n: plain ? 6 : 12, bend: 1 }).translate(0, 0.274, 0).rotateZ(a).translate(-0.36, 0, 0)); // three small buds
  // the neck and the stem, turned in one piece ; its end is hollow, as in old locks
  put(turn([[0.034, -0.105], [0.052, -0.098], [0.060, -0.086], [0.058, -0.074], [0.042, -0.066], [0.040, -0.058], [0.066, -0.048], [0.074, -0.034], [0.066, -0.020], [0.043, -0.010], [0.041, -0.002], [0.054, 0.006], [0.056, 0.016], [0.045, 0.026], [0.0415, 0.044], [0.0415, 0.064], [0.0375, 0.067], [0.0375, 0.072], [0.0415, 0.075], [0.0410, 0.092], [0.0370, 0.095], [0.0370, 0.100], [0.0405, 0.103], [0.0385, 0.170], [0.0385, 0.186], [0.044, 0.190], [0.044, 0.200], [0.0385, 0.204], [0.0375, 0.452], [0.043, 0.458], [0.0445, 0.470], [0.043, 0.488], [0.036, 0.500], [0.026, 0.502], [0.021, 0.494], [0.020, 0.450], [0, 0.448]], { r: 0.004, n: plain ? 10 : 24, bend: 1 }).rotateZ(-Math.PI / 2), { rub: (x) => sm(0.05, 0.2, x) });
  const s = new THREE.Shape(); [[0.215, 0.0], [0.215, -0.080], [0.232, -0.084], [0.232, -0.104], [0.215, -0.108], [0.215, -0.200], [0.224, -0.210], [0.300, -0.210], [0.308, -0.202], [0.308, -0.150], [0.291, -0.146], [0.291, -0.120], [0.308, -0.116], [0.308, -0.062], [0.330, -0.062], [0.330, -0.104], [0.352, -0.108], [0.352, -0.128], [0.330, -0.132], [0.330, -0.152], [0.338, -0.160], [0.424, -0.160], [0.434, -0.150], [0.434, -0.104], [0.416, -0.100], [0.416, -0.082], [0.434, -0.078], [0.434, 0.0]].forEach(([x, y], i) => i ? s.lineTo(x, y) : s.moveTo(x, y)); s.closePath();
  const bit = toCreasedNormals(new THREE.ExtrudeGeometry(s, { depth: 0.044, bevelEnabled: true, bevelThickness: 0.009, bevelSize: 0.006, bevelOffset: -0.004, bevelSegments: 2, steps: 1 }).translate(0, 0, -0.022), 0.3), p = bit.attributes.position, v = new THREE.Vector3(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(bit.attributes.normal, i); if (Math.abs(v.z) > 0.97) { v.set((p.getX(i) - 0.325) * 2.6, (p.getY(i) + 0.09) * 3.4, v.z).normalize(); bit.attributes.normal.setXYZ(i, v.x, v.y, v.z); } } // its two cheeks were filed by hand: never quite flat, so that light slides on them
  put(bit, { s: 0.006, rub: 0.5 }); return together(...L); };
export class Key extends THREE.Group {
  constructor({ size = 1, light = '#3f8dff', plain = plainly() } = {}) { /* plain: small in the picture, a simpler shape is enough */
    super(); this.isKey = true; const n = plain ? 28 : 56, dome = z => new THREE.LatheGeometry([0.139, 0.146, 0.158, 0.173, 0.188, 0.200, 0.207].map((r, i) => new THREE.Vector2(r, z * [0.027, 0.036, 0.0415, 0.043, 0.0415, 0.036, 0.027][i])), n).rotateX(Math.PI / 2).translate(-0.36, 0, 0);
    this.shell = new THREE.Mesh(once('st-key' + plain, () => keyShape(plain)), tool()); this.shell.castShadow = true;
    // enamel: glass melted over an engraved bed, the light comes back from the bottom
    this.m = craft(new THREE.MeshStandardMaterial({ color: light, emissive: light, emissiveIntensity: 0.9, roughness: 0.1 }), { rim: 0, key: 'enamel', surf: /* glsl */`{ vec2 p_ = vRaw.xy + vec2(0.36, 0.0); float a_ = atan(p_.y, p_.x), r_ = length(p_), w_ = fwidth(r_)*180.0, s_ = sin(a_*60.0 + sin((r_ - 0.139)*92.0)*1.1)*smoothstep(3.0, 0.8, w_), e_ = smoothstep(0.034, 0.012, abs(r_ - 0.173)), nv_ = clamp(-dot(sysN, sysV), 0.0, 1.0); vec3 c_ = diffuseColor.rgb; diffuseColor.rgb = c_*c_*mix(0.25, 0.9, e_)*(1.0 + 0.20*s_); totalEmissiveRadiance *= (0.34 + 0.085*s_ + 0.34*e_*nv_)*0.52; roughnessFactor = 0.08; }` });
    this.heart = new THREE.Mesh(once('st-keyh' + plain, () => together(...[dome(1), dome(-1)].map((g, i) => { g.deleteAttribute('uv'); if (!i) { const I = g.index.array; for (let t = 0; t < I.length; t += 3) { const q = I[t]; I[t] = I[t + 1]; I[t + 1] = q; } } g.computeVertexNormals(); return g; }))), this.m); this.add(this.shell, this.heart); this.scale.setScalar(size); this.r = 0.5 * size;
  }
  light(c, k = 0.9) { this.m.color.set(c); this.m.emissive.set(c); this.m.emissiveIntensity = k; return this; }
  dispose() { this.m.dispose(); }
}

// ---------- a hammer: a head of forged steel, bright where it strikes, on a handle of ash held by a wedge. Its origin is the face that strikes ----------
const hammerShape = () => { const lo = plainly(), n = lo ? 20 : 48; return together(
  piece(toCreasedNormals(forged([[0, 0.001], [0.001, 0.13], [0.005, 0.215], [0.013, 0.262], [0.026, 0.288, 0.288, 2, 0.4], [0.058, 0.316, 0.316, 2, 0.8], [0.070, 0.322, 0.322, 2, 1], [0.082, 0.324, 0.324, 2, 1], [0.190, 0.316, 0.316, 2, 1], [0.255, 0.292, 0.298, 2, 1], [0.275, 0.288, 0.296, 2, 1], [0.46, 0.284, 0.294, 2, 1], [0.645, 0.288, 0.296, 2, 1], [0.665, 0.292, 0.298, 2, 1], [0.730, 0.313, 0.313, 2, 1], [0.838, 0.318, 0.318, 2, 1], [0.850, 0.316, 0.316, 2, 1], [0.862, 0.310, 0.310, 2, 0.8], [0.894, 0.284, 0.284, 2, 0.4], [0.907, 0.258], [0.915, 0.21], [0.919, 0.125], [0.920, 0.001]], { n, steps: lo ? 1 : 2, dent: 0.0055 }), 0.38), 'steel', { s: 0.016, rub: (x, y, z) => Math.max(sm(0.060, 0.012, y) * (1 - 0.3 * sm(0.24, 0.30, Math.hypot(x, z))), 0.8 * sm(0.865, 0.908, y), 0.30 + 0.34 * noise3(x * 4, y * 4, z * 4)) }),
  piece(forged([[-0.326, 0.001], [-0.325, 0.090, 0.050, 3], [-0.318, 0.102, 0.060, 3], [-0.20, 0.106, 0.063, 3], [-0.198, 0.001]], { axis: 'x', n: lo ? 12 : 26, steps: 1, dent: 0.003, seed: 4 }).translate(0, 0.46, 0), 'wood', { s: 0.03, rub: 0.15 }),
  piece(new THREE.BoxGeometry(0.020, 0.150, 0.013).translate(-0.324, 0.46, 0), 'steel', { rub: 0.7 }), piece(new THREE.BoxGeometry(0.018, 0.012, 0.070).rotateX(0.12).translate(-0.323, 0.478, 0), 'steel', { rub: 0.6 }),
  piece(forged([[0.278, 0.112, 0.070, 3], [0.287, 0.110, 0.068, 3], [0.289, 0.092, 0.050, 3]], { axis: 'x', n: 20, steps: 1, dent: 0 }).translate(0, 0.46, 0), 'dark')); };
/** the handle apart, so that a small hammer can have a short one */
const handleShape = () => { const lo = plainly(); return piece(forged([[0.10, 0.001], [0.101, 0.104, 0.060, 3], [0.24, 0.104, 0.060, 3], [0.36, 0.092, 0.056, 2.6, 0, -0.002], [0.55, 0.076, 0.050, 2.4, 0, -0.008], [0.95, 0.069, 0.047, 2.3, 0, -0.016], [1.35, 0.074, 0.050, 2.3, 0, -0.014], [1.70, 0.086, 0.056, 2.3, 0, -0.006], [1.95, 0.090, 0.059, 2.3, 0, 0.002], [2.10, 0.098, 0.063, 2.4, 0, 0.004], [2.18, 0.098, 0.062, 2.5, 0, 0.003], [2.222, 0.082, 0.050, 2.6], [2.238, 0.050, 0.030, 2.6], [2.24, 0.001]], { axis: 'x', n: lo ? 12 : 26, steps: lo ? 1 : 3, dent: 0.003, seed: 4 }).translate(0, 0.46, 0), 'wood', { s: 0.03, rub: x => 0.15 + 0.85 * sm(1.1, 1.6, x) * sm(2.24, 2.1, x) }); };
export class Hammer extends THREE.Group {
  constructor(S, { size = 1 } = {}) {
    super(); this.S = S; this.isHammer = true; this.arm = new THREE.Group(); this.add(this.arm); this.scale.setScalar(size);
    const put = (n, f) => { const q = new THREE.Mesh(once(n + plainly(), f), tool()); q.castShadow = true; return q; }, none = () => new THREE.Object3D(); this.arm.add(put('st-ham', hammerShape), none(), none(), put('st-hamo', handleShape), none()); // the handle is the fourth: observatoire_parts shortens it there
    this.up = 1; let t = 0; S.ctx.on(dt => { t += dt; this.arm.position.y = Math.sin(t * 1.7) * 0.035 * this.up; this.arm.rotation.z = -0.24 * this.up + Math.sin(t * 1.3) * 0.012 * this.up; });
  }
  /** falls once on a point and comes back. onHit when it touches ; soft = it only skims, for a stroke that misses */
  async strike(to, onHit, { back = true, soft = false } = {}) {
    const c = this.S.ctx, id = this.turn = (this.turn || 0) + 1, a = (this.rest ||= this.position.clone()), s0 = this.position.clone(), b = V(to), h = a.clone().add(new THREE.Vector3(0.05, soft ? 0.12 : 0.42, 0)), go = (dur, f, e) => c.tween(dur, k => { if (id === this.turn) f(k); }, e); if (soft) b.lerp(a, 0.55);
    await go(0.17, k => { this.position.lerpVectors(s0, h, k); this.up = 1 + 0.9 * k; }, 'out'); await go(0.12, k => { this.position.lerpVectors(h, b, k); this.up = 1.9 * (1 - k) + (soft ? 0.6 * k : 0); }, 'in'); if (id !== this.turn) return this; onHit?.();
    const r = b.clone().lerp(a, 0.3); await go(0.16, k => { this.position.lerpVectors(b, r, k); this.up = 0.35 * k + (soft ? 0.6 * (1 - k) : 0); }, 'out'); if (back) await go(0.55, k => { this.position.lerpVectors(r, a, k); this.up = 0.35 + 0.65 * k; }, 'io'); return this;
  }
  dispose() {}
}

// ---------- signs: they always face the eye and lie over everything ----------
const FACE = /* glsl */`uniform float uR; varying vec2 vP; void main(){ vP = position.xy; vec4 m = modelViewMatrix*vec4(0.0, 0.0, 0.0, 1.0); m.xy += position.xy*uR*length(modelMatrix[0].xyz); gl_Position = projectionMatrix*m; }`;
/** The closing ring of a strike. r = radius of the outline that waits, .set(k): 1 = far, 0 = it touches, below 0 = too late */
export class Aim extends THREE.Mesh {
  constructor(r = 1) { super(once('st-quad2', () => new THREE.PlaneGeometry(2, 2)), new THREE.ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false, toneMapped: false, uniforms: { ...uniforms, uR: { value: r * 2.5 }, uD: { value: 1 }, uOk: { value: 0 }, uK: { value: 1 } }, vertexShader: FACE, fragmentShader: /* glsl */`uniform float uD, uOk, uK; varying vec2 vP; float ring(float r, float R, float w, float f){ return smoothstep(w + f, w, abs(r - R)); }
    void main(){ float r = length(vP)*2.5, f = fwidth(r)*1.2, R = 1.0 + uD*1.35; vec3 mint = vec3(0.10, 0.80, 0.56); float an = abs(fract(atan(vP.y, vP.x)/1.5708) - 0.5)*1.5708*r, wait = max(ring(r, 1.0, 0.015, f), smoothstep(0.012 + f, 0.012, an)*smoothstep(0.052 + f, 0.052, abs(r - 1.055))), move = max(ring(r, R, 0.022, f), ring(r, R + 0.060, 0.007, f)*0.75)*smoothstep(1.0, 0.75, uD), dark = exp(-pow(abs(r - 1.0)*9.0, 2.0))*0.24 + exp(-pow(abs(r - R)*7.0, 2.0))*0.28*smoothstep(1.0, 0.7, uD); float a = max(max(wait*0.92, move), dark); vec3 c = mix(vec3(0.05, 0.10, 0.22), mix(vec3(1.0), mint, uOk), max(wait, move)/max(a, 1e-3)); a *= uK; if (a < 0.004) discard; gl_FragColor = vec4(c, a);
      #include <colorspace_fragment>
    }` })); this.frustumCulled = false; this.renderOrder = 8; this.raycast = () => {}; }
  set(k, ok = 0) { this.material.uniforms.uD.value = k; this.material.uniforms.uOk.value = ok; return this; } show(k) { this.material.uniforms.uK.value = k; this.visible = k > 0.004; return this; }
  dispose() { this.material.dispose(); }
}
/**
 * The dial of a strike: a thin ring, one arc on it is the target, a needle turns. All angles in turns, 0 = top, clockwise.
 * .set(needle, target, half width of the target, 1 if the needle is in it)
 */
export class Dial extends THREE.Mesh {
  /** r = radius ; bold: how many times heavier the ring is. Above 1 it is a clock without marks: pale brass that fills a dark groove */
  constructor(r = 1, bold = 1) { super(once('st-quad2', () => new THREE.PlaneGeometry(2, 2)), new THREE.ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false, toneMapped: false, uniforms: { ...uniforms, uB: { value: bold }, uR: { value: r * 1.5 }, uA: { value: 0 }, uT: { value: 0.5 }, uW: { value: 0.1 }, uIn: { value: 0 }, uK: { value: 1 }, uHit: { value: 0 }, uDraw: { value: 1 } }, vertexShader: FACE, fragmentShader: /* glsl */`uniform float uA, uT, uW, uIn, uK, uHit, uDraw, uB; varying vec2 vP; vec2 dir(float a){ a *= 6.28318; return vec2(sin(a), cos(a)); }
    float bar(vec2 p, vec2 a, vec2 b){ vec2 d = b - a; return length(p - a - d*clamp(dot(p - a, d)/dot(d, d), 0.0, 1.0)); }
    const vec2 SUN = vec2(0.42, 0.91);
    /** a round bar of metal or enamel seen from above: x = across it from -1 to 1, n = the way across */
    float bulge(float x, vec2 n){ return 0.62 + 0.42*dot(n, SUN)*x + 0.55*pow(max(0.0, 1.0 - abs(x - dot(n, SUN)*0.45)*2.2), 2.0); }
    void main(){ vec2 p = vP*1.5, u = normalize(p + 1e-5); float r = length(p), f = fwidth(r)*1.2, g = atan(p.x, p.y)/6.28318; g = fract(g); vec3 blue = vec3(0.045, 0.27, 1.0), mint = vec3(0.03, 0.70, 0.45), night = vec3(0.012, 0.032, 0.085), brass = vec3(0.70, 0.42, 0.13);
      float R = 1.0 + uHit*0.32, x = r - R, on = step(g, uDraw), b = 0.019*uB, big_ = step(1.01, uB), band = smoothstep(b + f, b, abs(x)), ring = band*on, d = abs(fract(g - uT + 0.5) - 0.5), arc = d < uW ? abs(x) : min(length(p - dir(uT - uW)*R), length(p - dir(uT + uW)*R)), seen = smoothstep(0.75, 1.0, uDraw), lip = smoothstep(0.066 + f, 0.066, arc)*seen; float enam = smoothstep(0.050 + f, 0.050, arc)*seen;
      float tk = abs(fract(g*60.0 + 0.5) - 0.5)/60.0*6.28318*r, big = step(abs(fract(g*12.0 + 0.5) - 0.5), 0.05), tick = smoothstep(0.006 + f, 0.006, tk)*smoothstep(f, 0.0, abs(x + mix(0.043, 0.050, big)) - mix(0.010, 0.017, big))*on*(1.0 - big_);
      float trail = fract(uA - g); float tw = max(0.030, b*0.80); trail = smoothstep(0.13, 0.0, trail)*smoothstep(tw + f, tw, abs(x))*0.75; vec2 h = dir(uA); float al = clamp((dot(p, h) - 0.84)/0.32, 0.0, 1.0), nd = bar(p, h*0.84, h*1.16), wide = mix(0.034, 0.016, al), needle = smoothstep(wide + f, wide, nd), edge = smoothstep(wide + 0.018 + f, wide + 0.018, nd), side = dot(p, vec2(h.y, -h.x))/wide, sh = exp(-pow(max(abs(x) - 0.02, 0.0)*12.0, 2.0))*0.26*on + exp(-pow(max(nd - 0.05, 0.0)*13.0, 2.0))*0.26; float gone = 1.0 - uHit; trail *= gone; needle *= gone; edge *= gone; sh *= gone; tick *= gone;
      vec3 c = night; float a = sh; c = mix(c, night, tick); a = max(max(a, tick*0.78), band*(1.0 - on)*big_*gone*0.50); vec3 metal = mix(brass, vec3(1.0, 0.80, 0.47), big_)*bulge(x/b, u)*(0.80 + 0.32*sin(g*12.566 + 0.8)); c = mix(c, metal, ring); a = max(a, ring); vec3 tc = mix(blue, mint, uIn); c = mix(c, vec3(1.0, 0.93, 0.80)*bulge(x/0.066, u), lip); a = max(a, lip); c = mix(c, tc*bulge(x/0.050, u)*1.08 + 0.35*pow(max(0.0, 1.0 - abs(x/0.050 - dot(u, SUN)*0.5)*3.0), 3.0), enam); a = max(a, enam);
      c = mix(c, vec3(1.0), trail*(1.0 - enam*0.35)); a = max(a, trail); c = mix(c, vec3(1.0), edge); a = max(a, edge); c = mix(c, mix(vec3(0.010, 0.030, 0.110), vec3(0.10, 0.24, 0.62), smoothstep(-0.9, 0.5, side*sign(dot(vec2(h.y, -h.x), SUN) + 1e-3))*0.75), needle); a = max(a, needle); a *= uK; if (a < 0.004) discard; gl_FragColor = vec4(c, a);
      #include <colorspace_fragment>
    }` })); this.frustumCulled = false; this.renderOrder = 8; this.raycast = () => {}; }
  set(a, t, w, hit = 0) { const u = this.material.uniforms; u.uA.value = a; u.uT.value = t; u.uW.value = w; u.uIn.value = hit; return this; }
  /** the ring draws itself, 0..1 */ draw(k) { this.material.uniforms.uDraw.value = k; return this; } /** it opens and leaves */ hit(k) { this.material.uniforms.uHit.value = k; return this; } show(k) { this.material.uniforms.uK.value = k; this.visible = k > 0.004; return this; }
  dispose() { this.material.dispose(); }
}
/** The finger that shows what to do: one clear dot, with a ring that fills when it has to stay down */
export class Finger extends THREE.Mesh {
  constructor(r = 0.3) { super(once('st-quad2', () => new THREE.PlaneGeometry(2, 2)), new THREE.ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false, toneMapped: false, uniforms: { uR: { value: r * 2 }, uDown: { value: 0 }, uFill: { value: 0 }, uK: { value: 0 } }, vertexShader: FACE, fragmentShader: /* glsl */`uniform float uDown, uFill, uK; varying vec2 vP;
    // a clear disc with a blue rim: it reads on pale stone as well as on blue glass. Pressed, it shrinks and fills; held, a second ring fills around it
    void main(){ float r = length(vP)*2.0, f = fwidth(r)*1.3, R = 0.78 - 0.16*uDown, a = smoothstep(R + f, R - f, r), rim = smoothstep(f, -f, abs(r - R + 0.055) - 0.055), sh = exp(-pow(max(r - R, 0.0)*3.2, 1.4))*0.26, ang = atan(vP.x, vP.y)/6.28318; ang = ang < 0.0 ? ang + 1.0 : ang;
      float w = uDown*(uFill > 0.0 ? step(ang, uFill) : 0.0)*smoothstep(f, -f, abs(r - R - 0.24) - 0.05); vec3 blue = vec3(0.12, 0.42, 1.0); float fill = 0.62 + 0.10*uDown, o = max(max(a*mix(fill, 1.0, rim), w), sh*(1.0 - a)); vec3 c = a > 0.0 || w > 0.0 ? mix(mix(vec3(1.0), blue, 0.30*uDown), blue, max(rim, w*(1.0 - a))) : vec3(0.03, 0.08, 0.20); c += a*(1.0 - rim)*0.10*smoothstep(0.55, 0.0, length(vP*2.0 - vec2(-0.20, 0.28)*R)); o *= uK; if (o < 0.004) discard; gl_FragColor = vec4(c, o);
      #include <colorspace_fragment>
    }` })); this.frustumCulled = false; this.renderOrder = 12; this.raycast = () => {}; this.show(0); }
  show(k) { this.material.uniforms.uK.value = k; this.visible = k > 0.004; return this; } press(k, fill = 0) { this.material.uniforms.uDown.value = k; this.material.uniforms.uFill.value = fill; return this; }
  dispose() { this.material.dispose(); }
}
// these forms take a few hundredths of a second each: they are made one by one while the game has nothing to do, not at the moment they appear
if (typeof requestIdleCallback === 'function') { const L = [() => new Key().dispose(), () => tier() < 2 && new Key({ plain: true }).dispose() /* the one of the model */, () => once('st-ham' + plainly(), hammerShape), () => once('st-hamo' + plainly(), handleShape), () => lampCase(plainly() ? 1 : 2), () => lampGlass(plainly() ? 1 : 2), () => lampCase(0), () => once('st-tile' + plainly(), plaque)], next = () => { L.shift()?.(); if (L.length) requestIdleCallback(next, { timeout: 4000 }); }; setTimeout(() => requestIdleCallback(next, { timeout: 4000 }), 6000); }
