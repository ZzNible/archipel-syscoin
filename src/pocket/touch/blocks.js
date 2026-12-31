// What one sees of "Une seule touche": blocks of glass with pearls inside, the shards, the freed pearls, the rings of the lock. Everything is drawn in a handful of calls, and what flies is computed by the graphics card.
import { AdditiveBlending, BufferAttribute, BufferGeometry, Color, DoubleSide, DynamicDrawUsage, Group, InstancedBufferAttribute, InstancedBufferGeometry, InstancedMesh, Matrix4, Mesh, Quaternion, ShaderMaterial, SphereGeometry, TorusGeometry, Vector3 } from 'three';
import { PEARL, brick } from '../glass.js';
import { SHOW } from '../sky.js';

const light = (h, k = 1) => { const c = new Color(h); return [c.r * k, c.g * k, c.b * k]; }; // Color gives the light itself, not the code of the screen
/** the glass of the chains: what goes through it, and the light it holds */
export const GLASS = [['#5b9dff', '#1a5cf0'], ['#b49cff', '#5a34f0'], ['#ffc08c', '#ff6a18'], ['#72dcec', '#0f94b4']];

const VERT = `attribute vec4 aTint, aState; attribute vec3 aBody; varying vec3 vO, vN, vEye; flat varying vec4 vTint, vState; flat varying vec3 vBody; flat varying mat3 vM;
void main(){ mat4 m = modelMatrix*instanceMatrix; float k = length(m[0].xyz); vO = position; vN = normal; vEye = (inverse(m)*vec4(cameraPosition, 1.0)).xyz; vM = mat3(m)/k; vTint = aTint; vState = aState; vBody = aBody; gl_Position = projectionMatrix*viewMatrix*m*vec4(position, 1.0); }`;
// a cube of side 1. aState: how cracked (0 to 1), the heat it shows, a trembling, a number of its own. aTint.w: 1 = a large block, with thicker walls
const FRAG = /* glsl */`varying vec3 vO, vN, vEye; flat varying vec4 vTint, vState; flat varying vec3 vBody; flat varying mat3 vM; uniform float uDim, uTime; const float H = 0.5;
${PEARL} ${SHOW}
float h1(float n){ return fract(sin(n*127.1 + 311.7)*43758.5453); }
vec3 env(vec3 d, float l){ return textureLod(uEnv, normalize(vM*d), l).rgb; }
float leave(vec3 o, vec3 r, out vec3 n){ vec3 s = 1.0 - 2.0*step(r, vec3(0.0)), q = (H*s - o)/(r + s*1e-5); float t = max(min(q.x, min(q.y, q.z)), 0.0); vec3 f = step(q, vec3(t + 1e-5)), p = o + r*t; n = normalize(s*f + sign(p)*step(H - 0.085, abs(p))*(1.0 - f)); return t; }
/** a blow in the glass: rays that start from one point, and a few arcs between them */
float cracks(vec2 p, float s){ vec2 c = vec2(h1(s) - 0.5, h1(s + 1.0) - 0.5)*0.5, q = p - c; float r = length(q), a = atan(q.y, q.x)/6.28318 + 0.5, m = 1.0; for (int i = 0; i < 9; i++) { float g = (float(i) + 0.75*h1(s + float(i)*3.1))/9.0 + 0.022*sin(r*17.0 + float(i)*2.0), d = abs(fract(a - g + 0.5) - 0.5)*6.28318*r; m = min(m, d + step(0.30 + 0.55*h1(s + float(i)*5.7), r)); } float cell = floor(a*9.0), arc = 0.10 + 0.13*h1(cell + s) + 0.16*step(0.5, h1(cell + s + 4.0)); m = min(m, abs(r - arc - 0.03*sin(a*40.0))*1.3); return m; }
void main(){
  vec3 n = normalize(vN), rd = normalize(vO - vEye), an = abs(n), L = vec3(0.0), T = vec3(1.0), m, p = clamp(vO, -H, H), d = refract(rd, n, 1.0/1.5), sig = -log(max(vTint.rgb, vec3(0.003)))*1.5; float s = vState.w, flat_ = max(an.x, max(an.y, an.z)); vec3 up = env(vec3(0.0, 1.0, 0.0), 6.0);
  vec4 B0 = vec4(-0.20 + 0.06*h1(s), -0.262, 0.10 - 0.2*h1(s + 2.0), 0.150), B1 = vec4(0.13 + 0.05*h1(s + 3.0), -0.245, -0.12 + 0.22*h1(s + 5.0), 0.166), B2 = vec4(-0.02 + 0.08*h1(s + 6.0), -0.02 - 0.03*h1(s + 7.0), 0.02, 0.140);
  for (int i = 0; i < 4; i++) {
    float t = leave(p, d, m), hit = t; vec4 b = vec4(0.0); for (int j = 0; j < 3; j++) { vec4 q = j == 0 ? B0 : j == 1 ? B1 : B2; vec3 o = p - q.xyz; float e = dot(o, d), h = e*e - dot(o, o) + q.w*q.w; if (h > 0.0) { float x = -e - sqrt(h); if (x > 0.0 && x < hit) { hit = x; b = q; } } }
    vec3 a = exp(-sig*hit); float y = p.y + d.y*hit*0.5; L += T*(1.0 - exp(-hit*1.6))*vBody*(0.55 + 0.5*y + up*2.0 + vState.y*3.2);
    if (b.w > 0.0) { vec3 pn = normalize(p + d*hit - b.xyz); L += T*mix(a, vec3(1.0), 0.45)*pearl(normalize(vM*pn), normalize(vM*d), step(0.80, h1(s + b.w*90.0)), 0.10 + vState.y); T = vec3(0.0); break; }
    T *= a; p += d*t; vec3 v = refract(d, -m, 1.5); if (dot(v, v) < 0.01) { d = reflect(d, m); continue; } float f = 0.04 + 0.96*pow(1.0 - clamp(dot(v, m), 0.0, 1.0), 5.0); L += T*(1.0 - f)*env(v, 1.0); T *= f; d = reflect(d, m); if (max(T.r, max(T.g, T.b)) < 0.05) break; }
  L += T*vBody*0.5; vec3 wn = normalize(vM*n), key = normalize(vec3(-0.62, 0.66, 0.42)); float f = 0.055 + 0.945*pow(1.0 - clamp(-dot(rd, n), 0.0, 1.0), 5.0), dl = max(dot(wn, key), 0.0), band = smoothstep(0.955, 0.86, flat_), hair = smoothstep(0.992, 0.955, flat_)*(1.0 - band);
  vec3 c = L*(1.0 - f) + env(reflect(rd, n), band*1.5)*f; c = mix(c, c*0.7 + (vTint.rgb*0.5 + 0.35)*(vec3(0.62, 0.78, 1.0)*dl*1.2 + env(n, 5.0)*1.1), band*0.5); c += (vTint.rgb*0.5 + 0.5)*hair*(0.12 + 1.1*dl + 0.4*max(wn.y, 0.0));
  if (vState.x > 0.0) { float k = cracks(an.x > 0.8 ? vO.yz : an.y > 0.8 ? vO.xz : vO.xy, s*7.0 + dot(step(0.8, an), vec3(1.0, 2.0, 3.0))), w = 0.010 + fwidth(k)*0.7; c = mix(c, vec3(0.86, 0.95, 1.0)*(0.75 + dl), smoothstep(w, w*0.2, k)*vState.x*0.95) + vec3(0.5, 0.7, 1.0)*exp(-k*22.0)*0.22*vState.x; c = mix(c, vec3(0.6, 0.72, 0.9)*(0.25 + dl*0.4), 0.16*vState.x); }
  c += vec3(1.0, 0.72, 0.36)*vState.y*(0.10 + band*0.5); gl_FragColor = show(c*(1.0 - uDim), 1.0); }`;

const _m = new Matrix4(), _q = new Quaternion(), _p = new Vector3(), _s = new Vector3(), Z = new Vector3(0, 0, 1);
/** all the blocks. set(i, x, y, z, size, roll, yaw), state(i, crack, heat), look(i, glass, big, seed); a size of 0 hides one */
export class Blocks extends InstancedMesh {
  constructor(U, max = 64) { const g = brick(1, 1, 1, 0.075); super(g, new ShaderMaterial({ uniforms: { ...U }, vertexShader: VERT, fragmentShader: FRAG }), max); const a = (n, k) => { const b = new InstancedBufferAttribute(new Float32Array(max * k), k).setUsage(DynamicDrawUsage); g.setAttribute(n, b); return b; }; this.tint = a('aTint', 4); this.st = a('aState', 4); this.body = a('aBody', 3); this.frustumCulled = false; this.instanceMatrix.setUsage(DynamicDrawUsage); this.count = 0; }
  look(i, kind, big, seed) { const [t, b] = GLASS[kind % GLASS.length]; this.tint.setXYZW(i, ...light(t).map(v => Math.pow(v, big ? 1.15 : 0.8)), big ? 1 : 0); this.body.setXYZ(i, ...light(b, big ? 0.42 : 0.32)); this.st.setXYZW(i, 0, 0, 0, seed); this.tint.needsUpdate = this.body.needsUpdate = this.st.needsUpdate = true; }
  set(i, x, y, z, size, roll = 0, yaw = 0, nod = 0) { _q.setFromAxisAngle(Z, roll).multiply(_r.set(Math.sin(nod / 2), 0, 0, Math.cos(nod / 2))).multiply(_r.set(0, Math.sin(yaw / 2), 0, Math.cos(yaw / 2))); this.setMatrixAt(i, _m.compose(_p.set(x, y, z), _q, _s.setScalar(Math.max(size, 1e-4)))); this.instanceMatrix.needsUpdate = true; }
  state(i, crack, heat) { this.st.setX(i, crack); this.st.setY(i, heat); this.st.needsUpdate = true; }
}
const _r = new Quaternion();

/** pieces of glass and freed pearls: thrown once, then the graphics card alone follows them. burst(x, y, z, size, kind, seed) */
export class Debris extends Group {
  constructor(U, max = 900, beads = 150) {
    super(); this.U = U; const own = { ...U, uNow: this.now = { value: 0 } }, R = n => { const v = Math.sin(n * 91.7 + 3.1) * 43758.5453; return v - Math.floor(v); };
    // a splinter: a thin wedge with four faces, never the same twice thanks to what the shader does to it
    const v = [[-0.5, -0.4, 0], [0.5, -0.3, 0.02], [0.05, 0.6, 0], [0.0, 0.0, 0.16], [0.02, -0.02, -0.14]], F = [[0, 1, 3], [1, 2, 3], [2, 0, 3], [1, 0, 4], [2, 1, 4], [0, 2, 4]], P = [], N = []; for (const f of F) { const [a, b, c] = f.map(i => new Vector3(...v[i])), n = b.clone().sub(a).cross(c.clone().sub(a)).normalize(); for (const q of [a, b, c]) { P.push(q.x, q.y, q.z); N.push(n.x, n.y, n.z); } }
    const make = (g, max, frag, extra, how) => { const h = new InstancedBufferGeometry(); if (g.index) h.setIndex(g.index); h.setAttribute('position', g.attributes.position); h.setAttribute('normal', g.attributes.normal); const at = {}; for (const [n, k] of [['aP', 4], ['aV', 4], ['aC', 4]]) { at[n] = new InstancedBufferAttribute(new Float32Array(max * k).fill(n === 'aP' ? -99 : 0), k).setUsage(DynamicDrawUsage); h.setAttribute(n, at[n]); } h.instanceCount = max;
      const m = new Mesh(h, new ShaderMaterial({ uniforms: own, ...extra, vertexShader: `attribute vec4 aP, aV, aC; uniform float uNow; varying vec3 vN, vW; varying vec4 vC; varying float vK; mat3 turn(vec3 a, float g){ float c = cos(g), s = sin(g), k = 1.0 - c; return mat3(c + a.x*a.x*k, a.x*a.y*k + a.z*s, a.x*a.z*k - a.y*s, a.y*a.x*k - a.z*s, c + a.y*a.y*k, a.y*a.z*k + a.x*s, a.z*a.x*k + a.y*s, a.z*a.y*k - a.x*s, c + a.z*a.z*k); }
void main(){ float t = uNow - aP.w, on = step(0.0, t)*step(t, 3.2); vec3 h = fract(sin(vec3(aV.w, aV.w + 7.3, aV.w + 13.7)*vec3(127.1, 269.5, 419.2))*43758.5453); float slow = (1.0 - exp(-t*1.5))/1.5; vec3 c = aP.xyz + aV.xyz*slow; c.y -= ${how.fall.toFixed(2)}*t*t; vK = clamp(t/3.0, 0.0, 1.0); mat3 r = turn(normalize(h - 0.5 + 1e-3), (h.x*6.0 + ${how.spin.toFixed(1)}*(h.y + 0.25)*slow*2.0)); vec3 q = position*mix(vec3(1.0), vec3(0.45, 0.6, 0.7) + h.yzx*vec3(1.2, 1.0, 0.9), ${how.odd.toFixed(1)}); vN = r*normal; vW = c + r*q*aC.w*on*mix(1.0, smoothstep(-0.03, 0.11, t), ${how.odd.toFixed(1)})*(1.0 - smoothstep(0.75, 1.0, vK)); vC = vec4(aC.rgb, aV.w); gl_Position = projectionMatrix*viewMatrix*vec4(vW, 1.0); }`, fragmentShader: frag })); m.frustumCulled = false; m.userData = { at, n: 0, max }; this.add(m); return m; };
    const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(new Float32Array(P), 3)); g.setAttribute('normal', new BufferAttribute(new Float32Array(N), 3));
    this.glass = make(g, max, `varying vec3 vN, vW; varying vec4 vC; varying float vK; uniform float uDim; uniform samplerCube uEnv; ${SHOW} void main(){ vec3 n = normalize(vN), v = normalize(vW - cameraPosition); if (dot(n, v) > 0.0) n = -n; float nv = clamp(-dot(n, v), 0.0, 1.0), f = 0.08 + 0.92*pow(1.0 - nv, 4.0), dl = max(dot(n, normalize(vec3(-0.62, 0.66, 0.42))), 0.0); vec3 r = reflect(v, n); float sp = pow(max(dot(r, normalize(vec3(-0.62, 0.66, 0.42))), 0.0), 26.0); vec3 c = textureLod(uEnv, refract(v, n, 0.72), 1.5).rgb*vC.rgb*1.3 + textureLod(uEnv, r, 0.6).rgb*(f*1.5 + 0.10) + vC.rgb*(0.10 + dl*0.22) + vec3(0.85, 0.94, 1.0)*sp*7.0 + vC.rgb*exp(-vK*20.0)*0.9; gl_FragColor = show(c*(1.0 - uDim), clamp(0.42 + f*0.8 + sp*2.0 + exp(-vK*20.0)*0.25, 0.0, 1.0)); }`, { side: DoubleSide, transparent: true, depthWrite: false }, { fall: 2.6, spin: 9, odd: 1 });
    this.beads = make(new SphereGeometry(1, 22, 16), beads, `varying vec3 vN, vW; varying vec4 vC; uniform float uDim; ${PEARL} ${SHOW} void main(){ gl_FragColor = show(pearl(normalize(vN), normalize(vW - cameraPosition), vC.r, 0.15)*(1.0 - uDim), 1.0); }`, {}, { fall: 3.4, spin: 0, odd: 0 }); this.R = R; this.seed = 1;
  }
  put(m, p, v, c) { const u = m.userData, i = u.n++ % u.max, { aP, aV, aC } = u.at; aP.setXYZW(i, ...p); aV.setXYZW(i, ...v); aC.setXYZW(i, ...c); aP.needsUpdate = aV.needsUpdate = aC.needsUpdate = true; }
  burst(x, y, z, size, kind, away = [0, 0]) {
    const t = this.now.value, tint = light(GLASS[kind % GLASS.length][0]), n = Math.round(15 + size * 11), R = () => this.R(this.seed++); for (let i = 0; i < n; i++) { const a = R() * 6.283, e = Math.acos(R() * 2 - 1), d = [Math.sin(e) * Math.cos(a), Math.cos(e), Math.sin(e) * Math.sin(a)], s = 1.6 + 3.8 * R() ** 1.4; this.put(this.glass, [x + d[0] * size * 0.38, y + d[1] * size * 0.38, z + d[2] * size * 0.38, t], [d[0] * s + away[0], d[1] * s + 0.8 + away[1], d[2] * s * 1.1, this.seed % 977 + R()], [...tint, size * (0.13 + 0.30 * R() ** 2)]); }
    for (let i = 0; i < 3; i++) this.put(this.beads, [x + (i - 1) * size * 0.2, y - size * 0.15, z, t], [(R() - 0.5) * 3 + away[0], 1.6 + 2 * R(), (R() - 0.5) * 2.4 + 0.6, this.seed++ % 977], [R() > 0.75 ? 1 : 0, 0, 0, size * 0.155]);
  }
}

/** the light of a burst: a soft ball as large as the reach of the shards, so that what is seen is the rule itself. set(i, x, y, r, k, colour) */
export class Flashes extends Mesh {
  constructor(U, max = 48) {
    const g = new InstancedBufferGeometry(); g.setAttribute('position', new BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]); const a = new InstancedBufferAttribute(new Float32Array(max * 4), 4).setUsage(DynamicDrawUsage), c = new InstancedBufferAttribute(new Float32Array(max * 4), 4).setUsage(DynamicDrawUsage); g.setAttribute('aA', a); g.setAttribute('aC', c); g.instanceCount = 0;
    super(g, new ShaderMaterial({ transparent: true, depthWrite: false, blending: AdditiveBlending, uniforms: { uDim: U.uDim }, vertexShader: 'attribute vec4 aA, aC; varying vec2 q; varying vec4 c; void main(){ q = position.xy; c = aC; gl_Position = projectionMatrix*viewMatrix*vec4(aA.xyz + vec3(position.xy*aA.w, 0.0), 1.0); }', fragmentShader: 'varying vec2 q; varying vec4 c; uniform float uDim; void main(){ float r = length(q); if (r > 1.0) discard; float ring = smoothstep(0.80, 0.985, r)*smoothstep(1.0, 0.985, r), k = c.a*(exp(-r*r*16.0)*1.8 + exp(-r*r*4.0)*0.20 + ring*0.34 + (1.0 - r)*0.05); gl_FragColor = vec4(c.rgb*k*(1.0 - uDim), 1.0); }' })); this.a = a; this.c = c; this.frustumCulled = false; this.renderOrder = 6;
  }
  begin() { this.n = 0; } put(x, y, z, r, k, c) { this.a.setXYZW(this.n, x, y, z, r); this.c.setXYZW(this.n++, ...c, k); } end() { this.geometry.instanceCount = this.n; this.a.needsUpdate = this.c.needsUpdate = true; }
}

/** the green rings of the lock */
export class Rings extends InstancedMesh {
  constructor(U, max = 8) { super(new TorusGeometry(1, 0.055, 14, 72), new ShaderMaterial({ uniforms: { uDim: U.uDim, uTime: U.uTime, uEnv: U.uEnv, uHit: { value: 0 } }, vertexShader: 'varying vec3 vN, vW; varying float a; void main(){ mat4 m = modelMatrix*instanceMatrix; vN = mat3(m)*normal; vec4 w = m*vec4(position, 1.0); vW = w.xyz; a = atan(position.y, position.x); gl_Position = projectionMatrix*viewMatrix*w; }', fragmentShader: `varying vec3 vN, vW; varying float a; uniform float uDim, uTime, uHit; uniform samplerCube uEnv; ${SHOW} void main(){ vec3 n = normalize(vN), v = normalize(vW - cameraPosition); float nv = clamp(-dot(n, v), 0.0, 1.0); vec3 c = vec3(0.05, 0.95, 0.56)*(0.85 + 0.9*nv*nv + 0.25*sin(a*3.0 - uTime*2.0) + uHit*2.0) + vec3(0.7, 1.0, 0.9)*nv*nv*nv*0.6 + textureLod(uEnv, reflect(v, n), 1.0).rgb*0.4; gl_FragColor = show(c*(1.0 - uDim), 1.0); }` }), max); this.frustumCulled = false; this.instanceMatrix.setUsage(DynamicDrawUsage); this.count = 0; }
  put(i, x, y, z, r, roll, tilt) { _q.setFromAxisAngle(Z, roll).multiply(_r.set(Math.sin(tilt / 2), 0, 0, Math.cos(tilt / 2))); this.setMatrixAt(i, _m.compose(_p.set(x, y, z), _q, _s.setScalar(r))); this.instanceMatrix.needsUpdate = true; }
}
