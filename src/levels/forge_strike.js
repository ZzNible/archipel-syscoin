// The strike: the brass dial and its needle, the steam hammer, the sparks, the two chains. Shared by the story of the forge and by its challenge.
import { THREE, G, Builder, xf, newMat, glowMat, glow, lum, logoGeo } from '../core/kit.js';
import { clamp, damp } from '../core/noise.js';

/** the anvil: x, z of its axis, height of its table, height of the raised hammer */
export const AN = { x: 0, z: -1, top: 2.1, rest: 6.45 };
/** the dial: centre, radii of the band, how far the needle swings on each side (radians) */
export const DIAL = { y: 2.72, z: 0.32, r0: 2.62, r1: 3.36, A: 1.27 };
export const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
/** a point of the dial, in stage coordinates. a = 0 at the top, positive to the right */
export const onDial = (a, r = 3, dz = 0.1) => V3(AN.x + Math.sin(a) * r, DIAL.y + Math.cos(a) * r, DIAL.z + dz);

// ---------- the dial ----------
const FACE = /* glsl */`
uniform float uTime, uOn, uC, uS, uB, uE, uH, uN, uV, uW, uTone; uniform vec3 uWc; uniform vec3 uM[3]; varying vec2 vP;
const float R0 = ${DIAL.r0.toFixed(2)}, R1 = ${DIAL.r1.toFixed(2)}, A = ${DIAL.A.toFixed(2)};
void main(){
  float r = length(vP), a = atan(vP.x, vP.y), px = max(fwidth(r), 0.001), ac = abs(a - uC) * r, d = (a - uN) * r;
  #define AA(x) clamp((x) / px * 0.5 + 0.5, 0.0, 1.0)
  float band = AA(r - R0) * AA(R1 - r) * AA((A + 0.1 - abs(a)) * r), u = (r - R0) / (R1 - R0);
  vec3 c = mix(vec3(0.014, 0.010, 0.050), vec3(0.050, 0.036, 0.120), u * u);
  float k6 = 0.1047, t = abs(fract(a / k6 + 0.5) - 0.5) * k6 * r, big = step(abs(fract(a / (k6 * 3.0) + 0.5) - 0.5) * 3.0, 0.5); // engraved ticks
  c += vec3(0.95, 0.62, 0.28) * AA(0.012 + 0.012 * big - t) * AA(u - (big > 0.5 ? 0.58 : 0.78)) * (0.35 + 0.35 * uOn);
  float ah = abs(a - uC - uE) * r, s = uS * r - ac, b = uB * r - ah, on = uOn;
  vec3 blue = vec3(0.030, 0.125, 0.95), org = vec3(1.0, 0.235, 0.012);
  float inS = AA(s) * on, edge = AA(0.055 - abs(s - 0.055)) * on, hatch = 0.80 + 0.20 * smoothstep(0.35, 0.65, abs(fract((a * 3.0 * 3.1 + u * 0.75)) - 0.5) * 2.0);
  c = mix(c, blue * (0.70 + 0.35 * u) * hatch, inS); c = mix(c, vec3(0.50, 0.70, 1.0) * 1.25, edge * AA(s));
  c += vec3(0.10, 0.34, 1.0) * uH * (0.75 + 0.45 * sin(uTime * 9.0)) * (inS + 0.30 * exp(-max(0.0, -s) * 3.0) * on); // the wide zone calls out
  float tall = AA(r - (R0 - 0.10)) * AA((R1 + 0.17 - max(0.0, ah - uB * r * 0.35) * 0.5) - r), inB = AA(b) * on * tall; // the heart is taller than the rest: seen without its colour
  c = mix(c, org * (0.98 + 0.12 * sin(uTime * 5.0)), inB); c = mix(c, vec3(1.0, 0.86, 0.50) * 1.5, inB * AA(0.03 - abs(b - 0.03)));
  vec2 q = vec2((a - uC - uE) * r, r - (R0 + R1) * 0.5); float dia = abs(q.x) + abs(q.y) * 0.75; c = mix(c, vec3(1.0, 0.97, 0.86) * 1.6, on * AA(0.115 - dia) * step(0.09, uB * r)); 
  float tr = d * sign(uV); float trail = tr < 0.0 ? exp(tr * 2.6) : exp(-tr * 16.0); c += vec3(1.0, 0.70, 0.36) * trail * 0.26 * on * abs(clamp(uV, -1.0, 1.0));
  float cover = max(band, inB);
  for (int i = 0; i < 3; i++) { float m = (a - uM[i].x) * r, g = uM[i].z; vec3 mc = uM[i].y > 1.5 ? vec3(1.0, 0.80, 0.35) : uM[i].y > 0.5 ? vec3(0.65, 0.82, 1.0) : vec3(1.0, 0.28, 0.22); float ln = AA(0.03 - abs(m)) * AA(r - R0 + 0.05) * AA(R1 + 0.05 - r); c = mix(c, mc * 1.6, ln * g); c += mc * exp(-m * m * 40.0) * g * g * 0.12; }
  c += uWc * uW * (0.06 + 0.20 * exp(-ac * ac * 0.6)); // the wave of a strike
  c *= uTone; if (cover < 0.01) discard; gl_FragColor = vec4(c, cover);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;
/**
 * The dial of the hammer. The middle of the bright zone is the lowest hash; the farther the needle, the higher the number.
 * .c .s .b: middle, half width of the wide zone (Syscoin), half width of the heart (Bitcoin), in radians; .e: how far the heart sits from the middle; .n: angle of the needle; .help 0..1: the wide zone lights up; .on: 0..1
 */
export function dial(uniforms) {
  const g = new THREE.Group(); g.position.set(AN.x, DIAL.y, DIAL.z); const M = [0, 1, 2].map(() => V3(9, 0, 0));
  const U = { uTime: uniforms.uTime, uOn: { value: 0 }, uC: { value: 0 }, uS: { value: 0.4 }, uB: { value: 0.13 }, uE: { value: 0 }, uH: { value: 0 }, uN: { value: 0 }, uV: { value: 0 }, uW: { value: 0 }, uWc: { value: new THREE.Color('#fff') }, uM: { value: M }, uTone: { value: 1 } };
  const w = (DIAL.r1 + 0.3) * 2, face = new THREE.Mesh(new THREE.PlaneGeometry(w, DIAL.r1 + 0.3).translate(0, (DIAL.r1 + 0.3) / 2, 0), new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, vertexShader: 'varying vec2 vP; void main(){ vP = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: FACE })); face.position.z = 0.09; face.renderOrder = 2; face.userData.noPick = true; g.add(face);
  // the needle: a white-hot blade, a diamond at its tip
  const nd = new THREE.Group(), b = new Builder(), kite = new THREE.Shape(); kite.moveTo(0, 1.0); kite.lineTo(-0.095, 1.5); kite.lineTo(-0.028, DIAL.r1 + 0.02); kite.lineTo(0.028, DIAL.r1 + 0.02); kite.lineTo(0.095, 1.5); kite.closePath();
  b.glow(new THREE.ExtrudeGeometry(kite, { depth: 0.05, bevelEnabled: false }), '#fff3d6', xf(0, 0, 0.12), 1.5); b.glow(G.oct(0.17), '#fff3d6', xf(0, DIAL.r1 + 0.16, 0.14, 0, 0, 0, 0.8, 1.35, 0.6), 1.9); const blade = b.build({ cast: false, receive: false }); nd.add(blade); const tip = glow('#ffd58a', 1.5, 0); tip.position.set(0, DIAL.r1 + 0.1, 0.22); nd.add(tip); g.add(nd); blade.visible = false;
  Object.assign(g, {
    c: 0, s: 0.4, b: 0.13, e: 0, help: 0, n: 0, v: 0, on: 0, want: 0, U, needle: nd,
    /** leaves a mark where the blow fell. kind: 2 both worlds, 1 one world, 0 nothing */
    mark(a, kind) { M.unshift(M.pop()); M[0].set(a, kind, 1); },
    /** a wave of light runs over the dial */
    wave(color, k = 1) { U.uWc.value.copy(lum(color, 1)); U.uW.value = k; },
    /** turns the dial on or off */
    light(k) { g.want = k; },
    clear() { M.forEach(m => m.set(9, 0, 0)); },
    tick(dt) { g.on = damp(g.on, g.want, 5, dt); U.uOn.value = g.on; U.uC.value = g.c; U.uS.value = g.s; U.uB.value = g.b; U.uE.value = g.e; U.uH.value = damp(U.uH.value, g.help, 7, dt); U.uN.value = g.n; U.uV.value = damp(U.uV.value, clamp(g.v / 1.4, -1, 1), 14, dt); U.uW.value = damp(U.uW.value, 0, 5, dt); for (const m of M) m.z = damp(m.z, 0, 2.4, dt); blade.visible = g.on > 0.04; nd.rotation.z = -g.n; nd.scale.setScalar(0.6 + 0.4 * g.on); tip.material.opacity = 0.6 * g.on; },
  }); return g;
}

// ---------- sparks ----------
/** a fan of burning filings: they fly, cool down, fall and bounce once on the paving. One draw call, all the motion is in the shader */
export class Sparks {
  constructor(parent, n = 260) {
    this.n = n; this.i = 0; this.end = -1; const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([0, -1, 0, 1, -1, 0, 1, 1, 0, 0, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
    this.P = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4); this.V = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4); this.C = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4); for (let i = 0; i < n; i++) this.P.array[i * 4 + 3] = -99; for (const [k, a] of [['aP', this.P], ['aV', this.V], ['aC', this.C]]) { a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(k, a); } g.instanceCount = n;
    this.U = { uT: { value: 0 }, uFl: { value: 0.12 } };
    this.m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: this.U, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
      vertexShader: /* glsl */`attribute vec4 aP, aV, aC; uniform float uT, uFl; varying vec2 vQ; varying vec3 vC; varying float vA;
        vec3 at(float t){ float e = (1.0 - exp(-1.5 * t)) / 1.5, g = 15.0; vec3 q = aP.xyz + aV.xyz * e; float y = aP.y + aV.y * t - 0.5 * g * t * t, T = (aV.y + sqrt(max(0.0, aV.y * aV.y + 2.0 * g * (aP.y - uFl)))) / g; if (t > T) { float w = (g * T - aV.y) * 0.36, s = t - T; y = max(uFl, uFl + w * s - 0.5 * g * s * s); } q.y = y; return q; }
        void main(){ float t = uT - aP.w, k = t / aV.w; if (k < 0.0 || k > 1.0) { gl_Position = vec4(0.0, 0.0, 2.0, 1.0); return; } vec4 h = modelViewMatrix * vec4(at(t), 1.0), q = modelViewMatrix * vec4(at(max(0.0, t - 0.045 * (1.0 - k * 0.6))), 1.0); vec2 d = h.xy - q.xy; float L = length(d); d = L > 1e-4 ? d / L : vec2(0.0, 1.0); float w = aC.w * (1.0 - 0.65 * k); vec4 p = mix(q, h, position.x); p.xy += d * (position.x - 0.5) * w * 2.0 + vec2(-d.y, d.x) * position.y * w; vQ = position.xy; vC = mix(aC.rgb, vec3(1.0, 0.16, 0.02), smoothstep(0.25, 0.95, k)) * (2.6 - 1.7 * k); vA = 1.0 - k * k; gl_Position = projectionMatrix * p; }`,
      fragmentShader: `varying vec2 vQ; varying vec3 vC; varying float vA; void main(){ float e = 1.0 - vQ.y * vQ.y; gl_FragColor = vec4(vC, e * e * vA * smoothstep(0.0, 0.35, vQ.x));\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}` })); this.m.frustumCulled = false; this.m.renderOrder = 4; this.m.visible = false; this.m.userData.noPick = true; this.m.raycast = () => {}; parent.add(this.m); this._c = new THREE.Color();
  }
  /** n sparks from a point. color: css; side: 0 all around, -1 or 1 more to one side */
  throw(at, n, { color = '#ffe2a8', speed = 9, up = 4.5, life = 0.95, size = 0.045, side = 0, front = 0.35 } = {}) {
    const { P, V, C } = this, t = this.U.uT.value; this._c.set(color); for (let i = 0; i < n; i++) { const j = this.i * 4; this.i = (this.i + 1) % this.n; const a = Math.random() * 6.283, s = speed * (0.25 + Math.random() * 0.95), l = life * (0.45 + Math.random() * 0.8); P.array.set([at.x + Math.cos(a) * 0.35, at.y, at.z + Math.sin(a) * 0.3, t], j); V.array.set([Math.cos(a) * s + side * speed * 0.4, up * (0.15 + Math.random() * 1.05), Math.sin(a) * s * 0.7 + front * speed, l], j); C.array.set([this._c.r, this._c.g, this._c.b, size * (0.6 + Math.random() * 0.8)], j); this.end = Math.max(this.end, t + l); }
    P.needsUpdate = V.needsUpdate = C.needsUpdate = true; this.m.visible = true;
  }
  tick(dt) { this.U.uT.value += dt; if (this.m.visible && this.U.uT.value > this.end) this.m.visible = false; }
}

// ---------- the hammer ----------
/** Drives the head of the steam hammer that stands on the island. The camera, the light, the sparks and the noise of a blow are here, once for all. */
export class Hammer {
  constructor(ctx, lm) {
    this.ctx = ctx; this.lm = lm; this.sparks = new Sparks(ctx.root, ctx.app.quality === 'low' ? 110 : 260); this.y = AN.rest; this.t = 0; this.st = 'rest'; this.kick = 0; this.off = 0; this.heat = 0; this.flash = 0; this.blows = 0; /** what lies on the anvil: it is crushed by the blow and springs back */ this.on = null; this.q = 1; this.qv = 0;
    lm.head.position.y = AN.rest; ctx.on(dt => this.tick(dt)); ctx.offs.push(() => { lm.head.position.y = AN.rest; lm.fire(0); lm.head.scale.set(1, 1, 1); if (!ctx.app.rig.busy) ctx.app.rig.fov -= this.off; });
  }
  get ready() { return this.st === 'rest' || this.st === 'rise' && this.t > this.o.rise * 0.45; }
  /** one blow. wind: seconds of breath before the fall, lean: fewer rings and no dust (when blows follow each other), onHit: called at the impact. Resolves at the impact */
  strike({ power = 1, wind = 0.13, fall = 0.1, hold = 0.07, rise = 0.5, color = '#ffd9a0', quiet = false, lean = false, stop = AN.top + 0.22, onHit = null } = {}) {
    this.o = { lean, power, wind, fall, hold, rise, color, quiet, stop, onHit }; this.st = 'wind'; this.t = 0; this.y0 = this.y; return this.ctx._p(ok => { this.done = ok; });
  }
  impact() {
    const { power: k, color, quiet } = this.o, c = this.ctx, calm = c.app.reduced, at = V3(AN.x, AN.top + 0.12, AN.z + 0.75); this.blows++; this.kick = calm ? 0 : 1.1 + 1.5 * k; this.flash = Math.min(1, 0.3 + 0.28 * k);
    if (!quiet) { c.sfx('hammer'); boom(c, k); } c.cam.shake((0.1 + 0.17 * k) * (quiet ? 0.6 : 1));
    this.sparks.throw(at, Math.round((c.app.quality === 'low' ? 14 : 30) * Math.min(3, 0.5 + k)), { color, speed: 6.5 + 2.6 * k, up: 3.2 + 1.9 * k, life: 0.75 + 0.22 * k, size: 0.036 + 0.008 * k });
    c.ring(V3(AN.x, AN.top + 0.1, AN.z), color, { size: this.o.lean ? 3 : 2.6 + 1.2 * k, dur: this.o.lean ? 0.28 : 0.45 }); if (k > 1.4 && !this.o.lean) { c.ring(V3(AN.x, 0.16, AN.z + 0.6), color, { size: 7 + 2 * k, dur: 0.8, width: 0.07 }); const P = V3(0, 0, 0); for (let i = 0; i < 18; i++) { const a = i / 18 * 6.283; P.copy(c.world([AN.x + Math.cos(a) * 3, 0.2, AN.z + Math.sin(a) * 2.6])); c.fx.emit(P, '#a08a98', { v: [Math.cos(a) * 2.4, 0.7, Math.sin(a) * 2.4], life: 1.1, size: 1.1, k: 0.5, kind: 4, add: 0, grow: 1.6, drag: 1.8, rot: a }); } }
    this.q = 1 - Math.min(0.55, 0.24 + 0.12 * k); this.qv = 0; this.puff(0.5 + 0.4 * k); const f = this.o.onHit, d = this.done; this.done = null; f?.(); d?.();
  }
  /** steam from the cylinder */
  puff(k = 1) { const c = this.ctx, n = c.app.quality === 'low' ? 2 : 5; for (const s of [-1, 1]) for (let i = 0; i < n; i++) c.fx.emit(c.world([AN.x + s * 1.35, 10.6 + Math.random() * 0.3, AN.z + 0.5]), '#f2e8f0', { v: [s * (1.4 + Math.random() * 2.2) * k, 0.5 + Math.random() * 0.9, 0.5], life: 0.7 + Math.random() * 0.6, size: 0.85, k: 0.75, kind: 4, add: 0, grow: 1.8, drag: 1.6, rot: Math.random() * 6 }); }
  /** the smith gives the beat: the arm goes up before a blow and falls with it. keep: the arm stays up between two blows */
  smith(p, keep = false) {
    const J = p.joints, me = J.root.parent, f = me.onBeforeRender; let last = -1, a = 0, w = 0; if (typeof f !== 'function') return;
    me.onBeforeRender = (...q) => { f.apply(me, q); if (this.ctx.time === last) return; const dt = last < 0 ? 0 : Math.min(0.1, this.ctx.time - last); last = this.ctx.time; const down = this.st === 'fall' || this.st === 'hold', busy = down || this.st === 'wind' || this.st === 'rise' && this.t < 0.5; w = damp(w, keep || busy ? 1 : 0, busy ? 14 : 5, dt); a = down ? damp(a, -0.55, 40, dt) : damp(a, -2.45, this.st === 'wind' ? 16 : 9, dt); if (w < 0.01) return; const A = J.armR.rotation, E = J.foreR.rotation; A.x += (a - A.x) * w; A.z += (-0.3 - A.z) * w; E.x += ((down ? -0.15 : -0.75) - E.x) * w; J.chest.rotation.x += (down ? 0.2 : -0.08) * w; };
    this.ctx.offs.push(() => { me.onBeforeRender = f; });
  }
  /** puts something on the anvil. size: its normal scale */
  lay(o, size = o.scale.x) { this.on = o; this.size = size; this.q = 1; this.qv = 0; return o; }
  tick(dt) {
    const e = Math.min(dt, 1 / 30); this.qv += ((1 - this.q) * 620 - this.qv * 17) * e; this.q += this.qv * e; if (this.on?.parent && Math.abs(this.q - 1) + Math.abs(this.qv) > 0.002) { const q = Math.max(0.3, this.q), w = this.size / Math.sqrt(q); this.on.scale.set(w, this.size * q, w); this.on.position.y = AN.top + this.size * 0.5 * q; }
    this.sparks.tick(dt); const H = this.lm.head, o = this.o; this.t += dt; const R = AN.rest;
    if (this.st === 'wind') { const k = o.wind > 0 ? Math.min(1, this.t / o.wind) : 1; this.y = this.y0 + (R + 0.42 * Math.min(1, o.wind * 7) - this.y0) * (1 - (1 - k) * (1 - k)); if (k >= 1) { this.st = 'fall'; this.y0 = this.y; this.t = 0; if (!o.wind) this.fall(Math.min(dt, o.fall)); } }
    else if (this.st === 'fall') this.fall(0);
    else if (this.st === 'hold') { this.y = o.stop + Math.sin(Math.min(1, this.t / o.hold) * Math.PI) * 0.07; if (this.t >= o.hold) { this.st = 'rise'; this.t = 0; this.y0 = this.y; } }
    else if (this.st === 'rise') { const k = Math.min(1, this.t / o.rise), e = 1 - Math.pow(1 - k, 2.4); this.y = this.y0 + (R - this.y0) * e + Math.sin(k * Math.PI) * 0.12; if (k >= 1) this.st = 'rest'; }
    else this.y = damp(this.y, R + Math.sin(this.ctx.time * 1.3) * 0.05, 6, dt);
    H.position.y = this.y; const st = this.st === 'fall' ? 1.07 : this.st === 'hold' ? 0.93 : 1; H.scale.y = damp(H.scale.y, st, 40, dt); H.scale.x = H.scale.z = 1 / Math.sqrt(H.scale.y);
    this.flash = damp(this.flash, 0, 7, dt); this.lm.fire(this.heat, this.flash); const rig = this.ctx.app.rig; this.kick = damp(this.kick, 0, 9, dt); if (rig.busy) this.off = 0; else { rig.fov -= this.off; this.off = -this.kick; rig.fov += this.off; }
  }
  fall(first) { const o = this.o; if (first) this.t = first; const k = Math.min(1, this.t / o.fall); this.y = this.y0 + (o.stop - this.y0) * k * k; if (k >= 1) { this.y = o.stop; this.st = 'hold'; this.t = 0; this.impact(); } }
}
/** the ground trembles under a big blow, the metal rings for a while */
export function boom(ctx, k = 1) { const A = ctx.audio; if (!A.ctx || !A.live?.()) return; const t = A.ctx.currentTime; A.tone(t, 92, 34, 0.24 + 0.16 * k, 0.2 + 0.13 * k); A.noise(t, 0.09 + 0.05 * k, 3400, 500, 0.12 + 0.05 * k); if (k > 1.2) { A.noise(t + 0.05, 0.9, 420, 110, 0.12 * k, 'lowpass', 0.7); A.tone(t + 0.02, 1180, 1172, 1.1, 0.022 * k, 'triangle'); A.tone(t + 0.02, 1766, 1758, 0.8, 0.014 * k, 'triangle'); } }
/** hiss of steam or water */
export function hiss(ctx, d = 0.5, v = 0.09, at = 0) { const A = ctx.audio; if (!A.ctx || !A.live?.()) return; A.noise(A.ctx.currentTime + at, d, 5200, 2100, v, 'highpass', 0.5); }

// ---------- the sys tag ----------
/** the little enamel plate of the sys tag, and the empty place that waits for it: [plate, empty] */
let PLATES; export function platePair() {
  if (!PLATES) { const b = new Builder(); b.add(G.rbox(0.74, 0.5, 0.09, 0.05, 1), '#f6c64c', null, 'brass'); b.add(G.box(0.64, 0.4, 0.05), '#1748d6', xf(0, 0, 0.035), 'plain'); const on = b.build({ cast: false }), l = new THREE.Mesh(logoGeo(0.36, 0.03), glowMat('#ffffff', 1.1)); l.position.z = 0.07; const A = new THREE.Group(); A.add(on, l); const c = new Builder(); for (const s of [-1, 1]) { c.glow(G.box(0.74, 0.05, 0.05), '#ff6a5a', xf(0, s * 0.24, 0), 1.5); c.glow(G.box(0.05, 0.5, 0.05), '#ff6a5a', xf(s * 0.36, 0, 0), 1.5); } c.add(G.box(0.68, 0.44, 0.03), '#3a1a2c', xf(0, 0, -0.02), 'plain'); PLATES = [A, c.build({ cast: false })]; }
  return PLATES.map(p => p.clone());
}

// ---------- the two chains ----------
let links; const linkGeo = () => links ||= (() => { // a lantern: four posts, two plates, glass that is brighter at the top, a flame, a ring towards the next one
  const b = new Builder(5), s = 0.44; for (const x of [-s, s]) for (const z of [-s, s]) b.add(G.box(0.1, 0.9, 0.1), '#fff', xf(x, 0, z), 'metal'); for (const y of [-s, s]) b.add(G.box(1.02, 0.12, 1.02), '#fff', xf(0, y, 0), 'metal'); b.add(new THREE.TorusGeometry(0.2, 0.055, 3, 7), '#fff', xf(0.74, 0, 0, Math.PI / 2), 'metal'); const g = b.build().userData.lit.geometry;
  for (let i = 0; i < 4; i++) { const m = new THREE.Matrix4().makeRotationY(i * Math.PI / 2), P = (w, h, y, z) => new THREE.PlaneGeometry(w, h).translate(0, y, z).applyMatrix4(m), side = i % 2 ? 0.72 : 1; b.glow(P(0.8, 0.8, 0, 0.415), new THREE.Color(0.42 * side, 0.42 * side, 0.42 * side), null, 1); b.glow(P(0.44, 0.44, 0, 0.425).applyMatrix4(new THREE.Matrix4()), new THREE.Color(side, side, side), null, 1); } return [g, b.build().userData.glow.geometry]; })();
/** a chain of small lanterns that follows a path from the forge to the sky. push() forges one more link; the others move up by one */
export class Chain {
  constructor(parent, color, pts, { n = 20, size = 0.82 } = {}) {
    this.n = n; this.size = size; this.col = new THREE.Color(color); this.k = Array(n).fill(0); this.want = Array(n).fill(0); this.slide = 0; this.pop = 1; this.count = 0; const [g1, g2] = linkGeo(); this.a = new THREE.InstancedMesh(g1, newMat('#ffffff', { kind: 'metal', emissive: '#ffffff', ei: 0.04 }), n); this.b = new THREE.InstancedMesh(g2, glowMat('#ffffff', 1), n); this.a.castShadow = false; for (const m of [this.a, this.b]) { m.frustumCulled = false; m.userData.noPick = true; m.raycast = () => {}; parent.add(m); m.setColorAt(0, this.col); } this.route(pts); this.o = new THREE.Object3D(); this.c = new THREE.Color(); this.tick(0, 0);
  }
  route(pts) { this.curve = new THREE.CatmullRomCurve3(pts.map(p => V3(...p))); this.len = this.curve.getLength(); return this; }
  /** the place of the newest link */
  dock(out = V3(0, 0, 0)) { return this.curve.getPointAt(0, out); }
  /** n links already there. lit: do they shine? */
  fill(n, lit = 1) { for (let i = 0; i < this.n; i++) { this.k[i] = this.want[i] = i < n ? Math.max(0.001, lit) : 0; } this.shown = Math.min(n, this.n); return this; }
  push(lit = 1) { this.k.unshift(lit); this.want.unshift(lit); this.k.length = this.want.length = this.n; this.shown = Math.min(this.n, (this.shown || 0) + 1); this.slide = 1; this.pop = 0; this.wave = 0; this.count++; }
  /** the last link goes out: its work was not valid after all */
  dim(lit) { this.want[0] = lit; }
  tick(dt, t) {
    this.slide = damp(this.slide, 0, 9, dt); this.pop = Math.min(1, this.pop + dt * 4); this.wave = (this.wave ?? 9) + dt * 14; const o = this.o, step = this.size * 1.42 / this.len;
    for (let i = 0; i < this.n; i++) {
      this.k[i] = damp(this.k[i], this.want[i], 6, dt); const u = (i - this.slide) * step, on = i < (this.shown || 0) && u < 1; if (!on) { o.scale.setScalar(0); o.position.set(0, -50, 0); } else {
        this.curve.getPointAt(clamp(u), o.position); this.curve.getTangentAt(clamp(u), tan); o.position.y += Math.sin(t * 1.1 + i * 0.7) * 0.09; o.rotation.set(0, Math.atan2(-tan.z, tan.x), Math.asin(clamp(tan.y, -1, 1)) * 0.6 + Math.sin(t * 0.9 + i) * 0.05); const w = Math.exp(-((this.wave - i) ** 2) * 0.5), p = i ? 1 : 1 - Math.pow(1 - this.pop, 3) + Math.sin(this.pop * Math.PI) * 0.35; o.scale.setScalar(this.size * Math.max(0.001, p) * (1 + w * 0.22)); const L = this.k[i]; this.b.setColorAt(i, this.c.copy(this.col).lerp(white, 0.06).multiplyScalar(0.13 + 1.75 * L + w * 1.6)); this.a.setColorAt(i, this.c.copy(this.col).lerp(white, 0.35).multiplyScalar(0.42 + 0.5 * L));
      }
      o.updateMatrix(); this.a.setMatrixAt(i, o.matrix); this.b.setMatrixAt(i, o.matrix);
    }
    for (const m of [this.a, this.b]) { m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; }
  }
}
const tan = V3(0, 0, 0), white = new THREE.Color('#fff');
