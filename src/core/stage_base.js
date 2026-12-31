// What the pieces of the lesson kit share: the colours of the glass, shapes used many times, the thread of light and the drawing of a fingerprint.
import { THREE } from './kit.js';
import { uniforms, patch } from './env.js';

// a = the light that comes out of the glass, b = its deep tone, c = the light on its edges
export const GLASS = {
  sys: ['#1c82fa', '#063a9e', '#a9d6ff'], nevm: ['#8f6bfa', '#3c1a9e', '#ddd0ff'], zk: ['#ea5cb0', '#7a1552', '#ffd9f0'], btc: ['#ff8f2a', '#a84a04', '#ffdcab'],
  bad: ['#e0283f', '#5c0618', '#ff9d97'], old: ['#aeb9c8', '#6f7c91', '#eef2f8'], clear: ['#dcebff', '#8fb4e8', '#7ba7ea'],
};
export const MINT = '#2fd9a8', GOLD = '#ffb72e';
const kept = new Map(); export const once = (k, f) => { if (!kept.has(k)) kept.set(k, f()); return kept.get(k); }; // shapes and matters shared by every lesson
/** the same for a shape that is made in pieces (works.js): v = yield* onceIn('name', function* () { ... }) */
export function* onceIn(k, f) { if (!kept.has(k)) { const v = yield* f(); if (!kept.has(k)) kept.set(k, v); } return kept.get(k); }
export const C = h => new THREE.Color(h), V = p => p?.isVector3 ? p.clone() : p?.isObject3D ? p.position.clone() : new THREE.Vector3(...p), N = 10, Y = new THREE.Vector3(0, 1, 0);
export const rnd = s => { const v = Math.sin(s * 91.7 + 12.3) * 43758.5453; return v - Math.floor(v); };

export const lit = (col, k = 0.3, o = {}) => patch(new THREE.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: k, roughness: 0.35, metalness: 0, ...o }), { rim: 0.1 });
/** the drawing of a fingerprint: p from -1 to 1, s = whose it is. Same seed, same drawing, on a tile as inside a block.
    A negative seed says exactly what is drawn, for those who have to compare two drawings: see drawing() */
export const PRINT_GLSL = /* glsl */`float prh(float s){ return fract(sin(s*91.7 + 12.3)*43758.5453); }
float gapd(float r, float R, float a, float g, float h){ float q = abs(fract(a - g + 0.5) - 0.5); if (q > h) return abs(r - R); float th = (h - q)*6.28318; return length(vec2(r*cos(th) - R, r*sin(th))); }
float inkOf(vec2 p, float s){ p.y *= 0.82; if (s < -0.5) { float r_ = length(p), a_ = atan(p.x, p.y)/6.28318, w_ = fwidth(p.x) + 1e-4, k_ = smoothstep(w_, -w_, r_ - 0.09), n_ = -s + 0.5; for (int i=0;i<3;i++) { float q_ = floor(mod(n_, 8.0)); n_ = floor(n_/8.0) + 0.5; k_ = max(k_, smoothstep(w_, -w_, gapd(r_, 0.30 + float(i)*0.225, a_, q_/8.0, 0.155) - 0.066)); } return k_; } float r = length(p), a = atan(p.x, -p.y)/6.28318 + 0.5, ink = 0.0, w = fwidth(p.x) + 1e-4; for (int i=0;i<5;i++) { float f = float(i), R = 0.10 + f*0.172, g = prh(s + f*7.31) + (f < 1.5 ? 0.0 : 0.0), h = 0.06 + 0.11*prh(s + f*3.17 + 5.0), d = gapd(r, R, a, g, h); if (i > 1) d = max(d, gapd(r, R, a, g + 0.30 + 0.34*prh(s + f*1.7 + 9.0), 0.03 + 0.05*prh(s + f + 2.0))); ink = max(ink, smoothstep(w, -w, d - 0.043)); } return ink; }`;

/** the seed of a drawing made of a dot and three rings, each with one wide opening. a, b, c = where they open, from the inner ring to the outer one: 0 = top, then clockwise by eighths */
export const drawing = (a, b, c) => -(a + b * 8 + c * 64 + 512);

// ---------- a thread of light: a ribbon that always faces the eye and is never thinner than a pixel and a half ----------
export class Thread extends THREE.Mesh {
  constructor(pts, { color = '#5aa2ff', core = '#ffffff', width = 0.05, tail = 0, head = 0, seg = 48, dots = 0, pen = 0, soft = 0 } = {}) {
    const g = new THREE.BufferGeometry(), n = seg + 1; g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 6), 3)); g.setAttribute('aD', new THREE.BufferAttribute(new Float32Array(n * 6), 3)); const uv = new Float32Array(n * 4), I = []; for (let i = 0; i < n; i++) { uv.set([i / seg, -1, i / seg, 1], i * 4); if (i < seg) { const a = i * 2; I.push(a, a + 1, a + 2, a + 2, a + 1, a + 3); } } g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setIndex(I);
    const u = { ...uniforms, uCol: { value: C(color) }, uCore: { value: C(core) }, uW: { value: width }, uTail: { value: tail }, uHead: { value: head }, uGo: { value: 1 }, uFrom: { value: -1 }, uPulse: { value: -1 }, uK: { value: 1 }, uDots: { value: dots }, uPen: { value: pen }, uSoft: { value: soft }, uLen: { value: 1 }, uRes: { value: new THREE.Vector2(innerWidth, innerHeight) } };
    super(g, new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, side: THREE.DoubleSide, vertexShader: `attribute vec3 aD; varying vec2 vU; varying float vPx, vNib; uniform float uW, uPen; uniform vec2 uRes; void main(){ vU = uv; vec4 a = projectionMatrix*modelViewMatrix*vec4(position, 1.0), b = projectionMatrix*modelViewMatrix*vec4(position + aD*0.05, 1.0); vec2 d = (b.xy/b.w - a.xy/a.w)*uRes; d = length(d) > 1e-5 ? normalize(d) : vec2(1.0, 0.0); vNib = mix(1.0, 0.42 + 0.58*abs(dot(d, vec2(0.55, -0.835))), uPen); float px = uW*projectionMatrix[1][1]/a.w*uRes.y*0.5*vNib; vPx = max(px, 2.6); a.xy += vec2(-d.y, d.x)*uv.y*vPx/uRes*a.w; gl_Position = a; }`,
      fragmentShader: `uniform vec3 uCol, uCore; uniform float uTail, uHead, uGo, uFrom, uPulse, uK, uNight, uDots, uLen, uW, uTime, uPen, uSoft; varying vec2 vU; varying float vPx, vNib; void main(){ float x = abs(vU.y), w = smoothstep(1.0, max(1.0 - 1.6/vPx, 0.55), x), a = w*step(vU.x, uGo)*uK; if (uDots > 0.0) { float n = max(floor(uLen/uDots), 1.0), q = length(vec2((fract(vU.x*n - uTime*0.9) - 0.5)*uLen/n/uW, vU.y)), f = fwidth(vU.y)*1.2; a = smoothstep(1.0, 1.0 - f, q)*step(vU.x, uGo)*uK; } if (uPen > 0.0) { float m = uLen/(uW*vNib), e = max((vU.x - uGo)*m + 1.0, 1.0 - vU.x*m); if (e > 0.0) a *= smoothstep(1.0, 1.0 - 2.0/vPx, length(vec2(e, vU.y))); } if (uSoft > 0.0) a *= exp(-x*x*uSoft)*(1.25 - 0.55*vU.x)*(0.90 + 0.10*sin(vU.x*uLen*2.1 - uTime*1.3)*sin(vU.x*uLen*0.7 + uTime*0.6)); /* light in the air: dense at its lamp, no edge */ if (uTail > 0.0) a *= smoothstep(0.0, uTail, vU.x); if (uHead > 0.0) a *= smoothstep(1.0, 1.0 - uHead, vU.x); float p = uPulse >= 0.0 ? exp(-pow(abs(vU.x - uPulse)*9.0, 2.0)) : 0.0; vec3 c = mix(uDots > 0.0 ? mix(uCol, vec3(1.0), uNight*0.75) : uCol, uCore, uDots > 0.0 ? 0.0 : smoothstep(0.75, 0.15, x)*(0.45 + 0.35*uNight) + p*0.8)*(1.0 + p*1.2 + uNight*0.35); if (a < 0.01 || vU.x < uFrom) discard; gl_FragColor = vec4(c, a);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}` }));
    this.isThread = true; this.frustumCulled = false; this.renderOrder = 2; this.seg = seg; this.u = u; this.set(pts);
  }
  /** new way: a list of points; more than two make a soft curve, measured along its length. Laid at every frame by the scenes that move, so nothing is done when nothing has moved */
  set(pts) {
    const P = this.pts = pts.map(V), n = this.seg, now = []; for (const p of P) now.push(p.x, p.y, p.z); this.u.uRes.value.set(innerWidth, innerHeight); if (this._was?.length === now.length && now.every((x, i) => Math.abs(x - this._was[i]) < 1e-5)) return this; this._was = now;
    const row = (k, L) => this[k] ||= Array.from({ length: L + 1 }, () => new THREE.Vector3()), Q = row('_q', n), a = this.geometry.attributes.position, d = this.geometry.attributes.aD, t = new THREE.Vector3(); let len;
    if (P.length > 2) { const c = new THREE.CatmullRomCurve3(P, false, 'centripetal'), m = n * 2, F = row('_f', m), L = this._l ||= new Float64Array(m + 1); for (let i = 0; i <= m; i++) { c.getPoint(i / m, F[i]); L[i] = i ? L[i - 1] + F[i].distanceTo(F[i - 1]) : 0; } len = L[m]; for (let i = 0, j = 0; i <= n; i++) { const w = len * i / n; while (j < m - 1 && L[j + 1] < w) j++; Q[i].lerpVectors(F[j], F[j + 1], Math.min(1, (w - L[j]) / Math.max(1e-9, L[j + 1] - L[j]))); } }
    else { len = P[0].distanceTo(P[1]); for (let i = 0; i <= n; i++) Q[i].lerpVectors(P[0], P[1], i / n); }
    for (let i = 0; i <= n; i++) { const q = Q[i]; t.subVectors(Q[Math.min(n, i + 1)], Q[Math.max(0, i - 1)]).normalize(); for (const j of [0, 1]) { a.setXYZ(i * 2 + j, q.x, q.y, q.z); d.setXYZ(i * 2 + j, t.x, t.y, t.z); } }
    this.u.uLen.value = len; a.needsUpdate = d.needsUpdate = true; return this;
  }
  color(c) { this.u.uCol.value.set(c); return this; } go(k) { this.u.uGo.value = k; return this; } from(k) { this.u.uFrom.value = k; return this; } pulse(k) { this.u.uPulse.value = k; return this; } k(v) { this.u.uK.value = v; this.visible = v > 0.004; return this; }
  dispose() { this.geometry.dispose(); this.material.dispose(); }
}
