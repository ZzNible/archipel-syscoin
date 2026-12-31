// A slab of cast glass and the light that is written inside it.
//   const ink = new Ink(gl, 3, 3.6);  ink.add(0, points, width)   a line of light. 0 = gold (the mark), 1 = white (the player), 2 = mint and 3 = red (what joins the two)
//   const g = new Glass({ w: 3, h: 3.6, d: 0.8, tint: '#2f86ff', ink, env })
// One ray goes through the slab as through the real thing: it bends when it enters, is thrown back by the walls, meets the lines that stand in the middle, and leaves towards the evening.
import { BufferAttribute, BufferGeometry, Color, CustomBlending, HalfFloatType, InstancedBufferAttribute, InstancedBufferGeometry, LinearFilter, MaxEquation, Mesh, OneFactor, OrthographicCamera, RGBAFormat, Scene, ShaderMaterial, UnsignedByteType, Vector3, Vector4, WebGLRenderTarget, DynamicDrawUsage } from 'three';
import { SHOW, lin } from './sky.js';

const REACH = 0.7, MAX = 640; // how far from a line its light is known, in metres; how many pieces of line at once

/** A small picture as large as the face of the slab. It does not hold colours but distances: how far the nearest line of each of the four kinds is. So a line stays sharp from close, and its glow costs nothing */
export class Ink {
  constructor(gl, w, h, px = 150) {
    this.gl = gl; this.w = w; this.h = h; const half = gl.extensions.has('EXT_color_buffer_float') || gl.extensions.has('EXT_color_buffer_half_float');
    this.rt = new WebGLRenderTarget(Math.round(w * px), Math.round(h * px), { type: half ? HalfFloatType : UnsignedByteType, format: RGBAFormat, depthBuffer: false, minFilter: LinearFilter, magFilter: LinearFilter });
    const g = this.g = new InstancedBufferGeometry(); g.setAttribute('position', new BufferAttribute(new Float32Array([0, -1, 0, 1, -1, 0, 1, 1, 0, 0, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
    this.a = new InstancedBufferAttribute(new Float32Array(MAX * 4), 4).setUsage(DynamicDrawUsage); this.b = new InstancedBufferAttribute(new Float32Array(MAX * 4), 4).setUsage(DynamicDrawUsage); g.setAttribute('aA', this.a); g.setAttribute('aB', this.b); g.instanceCount = 0;
    this.m = new ShaderMaterial({ depthTest: false, depthWrite: false, transparent: true, blending: CustomBlending, blendEquation: MaxEquation, blendSrc: OneFactor, blendDst: OneFactor, blendEquationAlpha: MaxEquation, blendSrcAlpha: OneFactor, blendDstAlpha: OneFactor, uniforms: { uS: { value: new Vector3(w / 2, h / 2, REACH) } },
      vertexShader: 'attribute vec4 aA, aB; varying vec2 vP; flat varying vec4 vA; flat varying vec3 vB; uniform vec3 uS; void main(){ vec2 a = aA.xy, b = aA.zw, t = b - a; float l = length(t), r = uS.z + max(aB.x, aB.y); t = l > 1e-5 ? t/l : vec2(1.0, 0.0); vP = a + t*mix(-r, l + r, position.x) + vec2(-t.y, t.x)*r*position.y; vA = aA; vB = aB.xyz; gl_Position = vec4(vP/uS.xy, 0.0, 1.0); }',
      fragmentShader: 'varying vec2 vP; flat varying vec4 vA; flat varying vec3 vB; uniform vec3 uS; void main(){ vec2 a = vA.xy, t = vA.zw - a; float k = clamp(dot(vP - a, t)/max(dot(t, t), 1e-8), 0.0, 1.0), d = length(vP - a - t*k) - mix(vB.x, vB.y, k), v = max(1.0 - d/uS.z, 0.0); gl_FragColor = v*vec4(equal(vec4(vB.z), vec4(0.0, 1.0, 2.0, 3.0))); }' });
    const q = new Mesh(g, this.m); q.frustumCulled = false; this.sc = new Scene(); this.sc.add(q); this.cam = new OrthographicCamera(); this.n = 0; this.wipe = true;
  }
  /** everything goes out */
  clear() { this.n = 0; this.wipe = true; return this; }
  seg(ch, ax, ay, bx, by, wa, wb) { if (this.n >= MAX) this.flush(); const i = this.n++ * 4; this.a.array.set([ax, ay, bx, by], i); this.b.array.set([wa, wb, ch, 0], i); return this; }
  /** a line through points [x, y, width factor]. from, to: which part of it, 0 to 1 */
  add(ch, P, w = 0.03, from = 0, to = 1) {
    const n = P.length - 1, a = from * n, b = to * n; if (b <= a && P.length > 1) return this; if (P.length === 1) return this.seg(ch, P[0][0], P[0][1], P[0][0], P[0][1], w, w);
    const at = u => { const i = Math.min(n - 1, Math.floor(u)), k = u - i, p = P[i], q = P[i + 1]; return [p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k, (p[2] ?? 1) + ((q[2] ?? 1) - (p[2] ?? 1)) * k]; };
    for (let i = Math.floor(a); i < b; i++) { const p = at(Math.max(a, i)), q = at(Math.min(b, i + 1)); this.seg(ch, p[0], p[1], q[0], q[1], w * p[2], w * q[2]); } return this;
  }
  flush() { const { gl } = this; if (!this.n && !this.wipe) return; const was = gl.getRenderTarget(), ac = gl.autoClear, c = gl.getClearColor(new Color()), ca = gl.getClearAlpha(); gl.setRenderTarget(this.rt); gl.autoClear = false; if (this.wipe) { gl.setClearColor(0, 0); gl.clear(true, false, false); this.wipe = false; } if (this.n) { this.g.instanceCount = this.n; for (const t of [this.a, this.b]) { t.clearUpdateRanges(); t.addUpdateRange(0, this.n * 4); t.needsUpdate = true; } gl.render(this.sc, this.cam); this.n = 0; } gl.setRenderTarget(was); gl.autoClear = ac; gl.setClearColor(c, ca); }
  dispose() { this.rt.dispose(); this.g.dispose(); this.m.dispose(); }
}

/** A box of glass: flat faces, a flat bevel ground at 45 degrees, its two arrises barely rounded. c = width of the bevel */
export function brick(w, h, d, c) {
  const at = [1, 0.36, 0.13, 0], P = [], O = [], I = [], H = [w / 2, h / 2, d / 2], e = 0.22;
  for (let f = 0; f < 6; f++) { const a = f >> 1, s = f % 2 ? -1 : 1, u = (a + 1) % 3, v = (a + 2) % 3, U = [...at.map(t => [-1, t]), ...[...at].reverse().map(t => [1, t])], o = P.length / 3, n = U.length;
    for (const [gu, tu] of U) for (const [gv, tv] of U) { const m = 1 + tu + tv, p = [0, 0, 0], q = [0, 0, 0]; p[a] = s * (H[a] - c + c / m); p[u] = gu * (H[u] - c + c * tu / m); p[v] = gv * (H[v] - c + c * tv / m); q[a] = s; q[u] = tu > 0 ? gu * Math.pow(tu, e) : 0; q[v] = tv > 0 ? gv * Math.pow(tv, e) : 0; const l = Math.hypot(...q); P.push(...p); O.push(q[0] / l, q[1] / l, q[2] / l); }
    for (let i = 0; i < n - 1; i++) for (let j = 0; j < n - 1; j++) { const k = o + i * n + j; if (s > 0) I.push(k, k + n, k + 1, k + 1, k + n, k + n + 1); else I.push(k, k + 1, k + n, k + 1, k + n + 1, k + n); } }
  const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(new Float32Array(P), 3)); g.setAttribute('normal', new BufferAttribute(new Float32Array(O), 3)); g.setIndex(I); return g;
}

/** a pearl, the same inside and outside the glass: thin layers of nacre. n, v = the skin and the look, in the world. g = 1 for a golden one, l = the light it carries */
export const PEARL = /* glsl */`uniform samplerCube uEnv;
vec3 pearl(vec3 n, vec3 v, float g, float l){
  vec3 r = reflect(v, n); float nv = clamp(-dot(v, n), 0.0, 1.0), rim = pow(1.0 - nv, 4.0); vec3 amb = textureLod(uEnv, n, 6.0).rgb*0.75 + vec3(0.10, 0.13, 0.20)*(0.7 + 0.3*n.y), soft = textureLod(uEnv, r, 4.2).rgb, fine = textureLod(uEnv, r, 1.0).rgb;
  vec3 base = mix(vec3(0.95, 0.93, 0.92), vec3(1.0, 0.62, 0.16), g), deep = mix(vec3(0.62, 0.60, 0.70), vec3(0.75, 0.26, 0.03), g); float key = clamp(dot(n, normalize(vec3(-0.62, 0.66, 0.42)))*0.6 + 0.4, 0.0, 1.0);
  vec3 ir = 0.5 + 0.5*cos(6.28318*(nv*1.35 + n.y*0.35 + n.x*0.25 + vec3(0.0, 0.33, 0.62))), c = mix(deep, base, smoothstep(0.0, 0.9, nv))*(amb*1.5 + vec3(0.62, 0.76, 1.0)*key*key*0.95); c *= mix(vec3(1.0), 0.78 + 0.44*ir, 0.42*smoothstep(1.0, 0.3, nv));
  c += soft*mix(vec3(1.0), base, 0.55)*(0.16 + 0.5*rim) + fine*(0.045 + 0.40*rim); return c + mix(vec3(0.55, 0.65, 0.9), vec3(1.6, 0.62, 0.10), g)*l*(0.30 + 0.70*nv*nv); }`;

const VERT = 'varying vec3 vO, vN; varying vec3 vEye; void main(){ vO = position; vN = normal; vEye = (inverse(modelMatrix)*vec4(cameraPosition, 1.0)).xyz; gl_Position = projectionMatrix*modelViewMatrix*vec4(position, 1.0); }';
const FRAG = steps => /* glsl */`uniform mat4 modelMatrix; uniform sampler2D uInk; uniform vec3 uH, uTint, uBody, uLight, uLineK; uniform vec4 uPearl, uLine; uniform float uBev, uPx, uFrost, uLock, uLockAt, uTime, uFade, uPearlL, uWarm, uDim, uFine; varying vec3 vO, vN, vEye; mat3 M;
${PEARL} ${SHOW}
vec3 env(vec3 d, float l){ return textureLod(uEnv, normalize(M*d), l).rgb; }
/** the way out of the box: how far, and the face or the bevel that is met */
float leave(vec3 o, vec3 r, out vec3 n){ vec3 s = 1.0 - 2.0*step(r, vec3(0.0)), q = (uH*s - o)/(r + s*1e-5); float t = max(min(q.x, min(q.y, q.z)), 0.0); vec3 f = step(q, vec3(t + 1e-5)), p = o + r*t; n = normalize(s*f + sign(p)*step(uH - uBev, abs(p))*(1.0 - f)); return t; }
/** the light of the lines at a point of the middle plane. uLine = how bright each of them is */
vec3 lines(vec2 p, float w){
  vec2 uv = p/(2.0*uH.xy) + 0.5; vec4 d = (1.0 - texture2D(uInk, clamp(uv, 0.002, 0.998)))*${REACH.toFixed(2)}, core = smoothstep(vec4(w), vec4(-w), d), e = max(d, 0.0), a = exp(-e*24.0), b = exp(-e*7.0), c = max(exp(-e*2.6) - ${Math.exp(-REACH * 2.6).toFixed(4)}, 0.0); a *= 1.0 - 0.62*uFine; b *= 1.0 - 0.80*uFine; c *= 1.0 - 0.70*uFine;
  float hot = smoothstep(0.004, -0.026, d.r)*(1.0 - uFine), hot2 = smoothstep(0.004, -0.020, d.g);
  vec3 L = uLine.x*(core.r*mix(vec3(1.7, 0.56, 0.05), vec3(3.0, 1.75, 0.46), hot) + vec3(1.0, 0.36, 0.040)*(a.r*0.66 + b.r*0.24 + c.r*0.080));
  L += uLine.y*(core.g*mix(vec3(0.75, 1.05, 1.6), vec3(2.3, 2.5, 2.7), hot2) + vec3(0.42, 0.66, 1.0)*(a.g*0.34 + b.g*0.12 + c.g*0.04));
  L += uLine.z*vec3(0.06, 1.0, 0.55)*(core.b*1.7 + a.b*0.7 + b.b*0.2) + uLine.w*vec3(1.0, 0.10, 0.13)*(core.a*2.2 + a.a*0.9 + b.a*0.3); return L; }
void main(){
  M = mat3(modelMatrix); vec3 n = normalize(vN), rd = normalize(vO - vEye), an = abs(n); float flat_ = max(an.x, max(an.y, an.z)), bev = smoothstep(0.985, 0.90, flat_);
  vec3 wav = 0.0045*vec3(sin(vO.y*2.7 + 1.0) + sin(vO.x*1.9 + vO.y*1.1), sin(vO.x*2.3 + vO.z*3.0), 0.0)*(1.0 - bev), ns = normalize(n + wav), T = vec3(1.0), L = vec3(0.0), p = clamp(vO, -uH, uH), d = refract(rd, ns, 1.0/1.5), m, sig = -log(max(uTint, vec3(1e-3))); float w = uPx*0.75;
  vec3 up = env(vec3(0.0, 1.0, 0.0), 6.0); float len = 0.0; bool seen = false;
  for (int i=0;i<${steps};i++) {
    float t = leave(p, d, m); vec3 v = refract(d, -m, 1.5); float s = abs(d.z) > 1e-3 ? -p.z/d.z : -1.0;
    if (uPearl.w > 0.0) { vec3 o = p - uPearl.xyz; float b = dot(o, d), h = b*b - dot(o, o) + uPearl.w*uPearl.w; if (h > 0.0) { float q = -b - sqrt(h); if (q > 0.0 && q < t) { if (s > 0.0 && s < q - uPearl.w*0.4) L += T*lines(p.xy + d.xy*s, w); vec3 pn = normalize(o + d*q); L += mix(T*exp(-sig*q), vec3(1.0), 0.72)*pearl(normalize(M*pn), normalize(M*d), 1.0, uPearlL); T = vec3(0.0); break; } } float near_ = length(o + d*clamp(-b, 0.0, t)); L += T*uLight*uPearlL*(0.36*exp(-(near_ - uPearl.w)*9.0) + 0.10*exp(-(near_ - uPearl.w)*2.6)); }
    if (s > 0.0 && s < t) L += mix(T*exp(-sig*s*0.6), vec3(max(T.r, max(T.g, T.b))), i == 0 ? 0.80 : 0.10)*lines(p.xy + d.xy*s, w);
    vec3 a = exp(-sig*t); float y = (p.y + d.y*t*0.5)/uH.y; L += T*(1.0 - exp(-t*0.75))*uBody*(0.42 + 0.34*y + up*2.2 + uWarm*vec3(1.2, 0.55, 0.12)*0.30); T *= a; p += d*t; len += t;
    if (dot(v, v) < 0.01) { d = reflect(d, m); T *= 0.985; continue; }
    float f = 0.04 + 0.96*pow(1.0 - clamp(dot(v, m), 0.0, 1.0), 5.0); L += T*(1.0 - f)*env(v, 1.2 + uFrost*4.0); T *= f; d = reflect(d, m); if (max(T.r, max(T.g, T.b)) < 0.045) break; }
  L += T*uBody*0.4;
  // the polished skin mirrors the evening; the ground bevel drinks the light and gives it back
  vec3 r = reflect(rd, ns); float f = 0.055 + 0.945*pow(1.0 - clamp(-dot(rd, ns), 0.0, 1.0), 5.0); vec3 wn = normalize(M*n), c = L*(1.0 - f) + env(r, bev*1.5)*f; float dl = max(dot(wn, normalize(vec3(-0.62, 0.66, 0.42))), 0.0), gr = fract(sin(dot(floor(vO.xy*90.0) + floor(vO.z*90.0)*7.0, vec2(12.9898, 78.233)))*43758.5453);
  float band = smoothstep(0.955, 0.86, flat_), hair = smoothstep(0.992, 0.955, flat_)*(1.0 - band); vec3 frost = (uTint*0.5 + 0.35)*(vec3(0.62, 0.78, 1.0)*dl*1.25 + env(n, 5.0)*1.15 + uWarm*vec3(1.0, 0.5, 0.12)*0.22)*(0.88 + 0.24*gr); c = mix(c, c*0.75 + frost, band*0.42); c += (uTint*0.5 + 0.5)*hair*(0.10 + 1.0*dl + 0.4*max(wn.y, 0.0));
  if (uLock > 0.0) { float a = fract(atan(vO.x, vO.y)/6.28318 + 0.5), go = smoothstep(uLockAt, uLockAt - 0.03, a), head = exp(-pow((a - uLockAt)*26.0, 2.0))*step(uLockAt, 1.02); vec3 mint = vec3(0.10, 1.0, 0.62); c = mix(c, mint*(0.75 + 0.9*dl) , band*go*uLock*0.80); c += mint*uLock*(band*head*4.0 + hair*go*1.2 + go*0.05*exp(-(1.0 - max(abs(vO.x)/uH.x, abs(vO.y)/uH.y))*9.0)); }
  if (uFrost > 0.0) { vec2 q = vO.xy; float g = 0.5 + 0.5*sin(q.x*9.0 + sin(q.y*7.0)*1.7)*sin(q.y*8.0 + sin(q.x*6.0)*1.9), k = smoothstep(g*0.35, g*0.35 + 0.35, uFrost); c = mix(c, vec3(0.60, 0.74, 0.92)*(0.22 + 0.55*dl + 0.35*up) + L*0.18 + 0.03*gr, k*0.94); }
  gl_FragColor = show(c*(1.0 - uDim), 1.0 - uFade);
}`;

export class Glass extends Mesh {
  constructor({ w, h, d, bevel = 0.07, tint = '#86b6ff', body = '#1f62dc', ink, env, px = 0.004, steps = 5, tone = [1, 1, 1, 1] }) {
    const c = x => { const v = lin(x).match(/[\d.]+(?=[,)])/g).map(Number); return new Vector3(...v); }, t = c(tint);
    const u = { uEnv: { value: env }, uInk: { value: ink?.rt.texture || null }, uH: { value: new Vector3(w / 2, h / 2, d / 2) }, uTint: { value: new Vector3(Math.pow(t.x, 0.85), Math.pow(t.y, 0.85), Math.pow(t.z, 0.85)) }, uBody: { value: c(body).multiplyScalar(0.095) }, uLight: { value: new Vector3(1.0, 0.52, 0.12) }, uLineK: { value: new Vector3() }, uLine: { value: new Vector4(...tone) }, uPearl: { value: new Vector4(0, 0, 0, 0) }, uPearlL: { value: 0.35 }, uWarm: { value: 0 }, uBev: { value: bevel }, uPx: { value: px }, uFrost: { value: 0 }, uLock: { value: 0 }, uLockAt: { value: 0 }, uTime: { value: 0 }, uFade: { value: 0 }, uDim: { value: 0 }, uFine: { value: 0 } };
    super(brick(w, h, d, bevel), new ShaderMaterial({ uniforms: u, vertexShader: VERT, fragmentShader: FRAG(steps) })); this.u = u; this.size3 = [w, h, d];
  }
}
