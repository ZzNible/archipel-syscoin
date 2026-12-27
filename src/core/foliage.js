// Foliage: twigs, needles, ferns, blades and flowers, painted once at start-up and cut out of small cards. Light comes through the leaves, the wind goes over them.
//   const F = new Foliage(7); F.cloud('broad', [0, 5, 0], [2.4, 1.8, 2.4], 260, 0.9, { color: '#5b7a35' }); F.tuft('grass', 2, 0, 1, 0.5); group.add(F.mesh());
//   const T = grow({ h: 7, seed: 3 }); for (const g of T.wood) builder.add(g, '#6f5a44', null, 'bark'); for (const p of T.tips) F.cloud('broad', p, [0.8, 0.6, 0.8], 14, 0.8);
// A card is a square: its foot is in the middle of the low side, the twig grows upwards. `n` is the way it seems to face: a whole crown is lit like one round cloud, never like a pile of flat papers.
// The same geometry may be used many times: new THREE.InstancedMesh(F.geometry(), leafMat(), n) with customDepthMaterial = leafDepth().
import * as THREE from 'three';
import { HASH } from './render_bake.js';
import { current } from './quality.js';
import { patch, uniforms, GUST_GLSL } from './env.js';
import { sweep } from './sculpt.js';
import { rng, clamp } from './noise.js';

export const CUTS = ['broad', 'small', 'olive', 'maple', 'pine', 'fern', 'palm', 'ivy', 'grass', 'reed', 'bloom', 'blossom'], CUT = Object.fromEntries(CUTS.map((k, i) => [k, i]));
/** R shade, G share of the second colour (petals, ears), B how young and yellow the leaf is, A cut */
export const leaves = { uLeaf: { value: null } };

const PAINT = `${HASH} varying vec2 vUv; uniform float uCut, uPx; float R = 0.45, G = 0.0, B = 0.5, A = 0.0; const float PI = 3.14159265;
  float r1(float n){ return h3(vec3(n, uCut + 3.0, 1.7)).x; }
  void lay(float d, float r, float g, float b){ float a = smoothstep(-uPx, uPx, d), s = smoothstep(-0.09, 0.0, d); R = mix(R*(1.0 - 0.36*s), r, a); G = mix(G, g, a); B = mix(B, b, a); A += a*(1.0 - A); }
  // one leaf: foot o, direction an, length L, half width W (share of the length), widest at k
  void leaf(vec2 p, vec2 o, float an, float L, float W, float k, float s, float g){ p -= o; float c = cos(an), n = sin(an); p = vec2(p.x*c + p.y*n, p.y*c - p.x*n)/L; if (p.x < -0.25 || p.x > 1.25 || abs(p.y) > W + 0.25) return;
    float u = clamp(p.x, 0.0, 1.0), w = W*sin(PI*pow(u, log(0.5)/log(k)))*(1.12 - 0.24*u), d = min(w - abs(p.y), min(p.x + 0.01, 1.0 - p.x))*L, t = 0.42 + 0.26*r1(s); t += p.y > 0.0 ? 0.045 : -0.045; t -= 0.10*smoothstep(0.035, 0.0, abs(p.y)); lay(d, t*mix(0.68, 1.16, u), g, r1(s + 0.37)); }
  void line(vec2 p, vec2 a, vec2 b, float w, float r, float g, float y){ vec2 e = b - a, q = p - a; float t = clamp(dot(q, e)/dot(e, e), 0.0, 1.0); lay(w*(1.0 - 0.65*t) - length(q - e*t), r*(0.8 + 0.3*t), g, y); }
  void flower(vec2 p, vec2 o, float z, float s){ if (length(p - o) > z*1.6) return; float a = r1(s)*6.28; for (int i = 0; i < 5; i++) leaf(p, o, a + float(i)*1.2566, z, 0.36, 0.62, s + float(i)*0.11, 1.0); lay(z*0.20 - length(p - o), 0.62, 0.35, 1.0); }
  void main(){ vec2 p = vUv*2.0 - 1.0; float n = uCut + 0.5;
    if (n < 1.0) { for (int j = 0; j < 5; j++) { float g = float(j) - 2.0; vec2 a = vec2(0.0, -1.0 + abs(g)*0.26), b = vec2(g*0.37, 0.60 - abs(g)*0.16); line(p, a, b, 0.018, 0.30, 0.0, 0.2); for (int i = 0; i < 11; i++) { float f = float(i) + g*17.0 + 40.0, t = 0.10 + 0.90*float(i)/10.0, s = mod(float(i), 2.0) < 0.5 ? 1.0 : -1.0; leaf(p, mix(a, b, t), atan(b.y - a.y, b.x - a.x) + s*(1.15 - 0.85*t) + (r1(f) - 0.5)*0.6, 0.31*(0.78 + 0.4*r1(f + 40.0)), 0.27, 0.45, f, 0.0); } } }
    else if (n < 2.0) { for (int i = 0; i < 54; i++) { float f = float(i), a = f*2.39996, r = sqrt(1.0 - f/54.0)*0.70; vec2 o = vec2(cos(a), sin(a))*r; leaf(p, o*0.86, a + (r1(f) - 0.5)*1.4, 0.30*(0.8 + 0.4*r1(f + 9.0)), 0.30, 0.52, f, 0.0); } }
    else if (n < 3.0) { for (int j = 0; j < 3; j++) { float g = float(j) - 1.0; vec2 a = vec2(g*0.06, -1.0 + abs(g)*0.35), b = vec2(g*0.52, 0.62 - abs(g)*0.22); line(p, a, b, 0.018, 0.34, 0.0, 0.3); for (int i = 0; i < 14; i++) { float f = float(i) + g*20.0 + 30.0, t = (float(i) + 0.6)/14.0, s = mod(float(i), 2.0) < 0.5 ? 1.0 : -1.0; leaf(p, mix(a, b, t), atan(b.y - a.y, b.x - a.x) + s*(0.85 - 0.35*t) + (r1(f) - 0.5)*0.3, 0.42*(0.8 + 0.3*r1(f + 5.0)), 0.095, 0.5, f, 0.0); } } }
    else if (n < 4.0) { for (int i = 0; i < 9; i++) { float f = float(i), a = f*2.39996 + 0.6, r = sqrt(1.0 - f/9.0)*0.56; vec2 o = vec2(cos(a), sin(a))*r - vec2(0.0, 0.10); float m = PI*0.5 + (r1(f) - 0.5)*2.4 - o.x*0.8, z = 0.44*(0.8 + 0.35*r1(f + 3.0)); for (int j = 0; j < 7; j++) { float q = float(j < 4 ? j : j - 7), k = abs(q); leaf(p, o, m + q*0.55, z*(1.0 - 0.055*k*k), 0.125, 0.42, f + 0.01, 0.0); } } }
    else if (n < 5.0) { for (int j = 0; j < 5; j++) { float g = float(j) - 2.0; vec2 a = vec2(0.0, -1.0 + abs(g)*0.24), b = vec2(g*0.36, 0.70 - abs(g)*0.20); line(p, a, b, 0.026, 0.30, 0.0, 0.1); for (int i = 0; i < 26; i++) { float f = float(i) + g*31.0 + 80.0, t = 0.12 + 0.88*float(i)/25.0, s = mod(float(i), 2.0) < 0.5 ? 1.0 : -1.0, an = atan(b.y - a.y, b.x - a.x) + s*(0.80 - 0.45*t) + (r1(f) - 0.5)*0.35; vec2 o = mix(a, b, t); line(p, o, o + vec2(cos(an), sin(an))*0.30*(0.8 + 0.4*r1(f + 2.0)), 0.011, 0.36 + 0.34*r1(f + 7.0), 0.0, r1(f + 11.0)); } } }
    else if (n < 7.0) { bool palm = n > 6.0; int N = palm ? 24 : 16; vec2 q0 = vec2(0.0, -1.0); for (int i = 0; i < N; i++) { float t = (float(i) + 0.8)/float(N); vec2 o = vec2(0.22*t*t, -1.0 + 1.72*t); float dir = atan(1.72, 0.44*t), z = (palm ? 0.62 : 0.60)*pow(sin(PI*min(1.0, 0.12 + t*0.90)), palm ? 0.5 : 0.8); line(p, q0, o, 0.016, 0.42, 0.0, 0.6); q0 = o; for (int s = -1; s < 2; s += 2) leaf(p, o, dir + float(s)*(palm ? 0.95 - 0.55*t : 1.25 - 0.45*t), z, palm ? 0.050 : 0.115, palm ? 0.35 : 0.30, float(i*2 + s + 3), 0.0); } }
    else if (n < 8.0) { for (int i = 0; i < 34; i++) { float f = float(i); vec2 o = vec2(r1(f)*1.5 - 0.75, 0.80 - 1.45*(f/34.0) + (r1(f + 50.0) - 0.5)*0.24); float m = -PI*0.5 + (r1(f + 3.0) - 0.5)*1.5, z = 0.34*(0.75 + 0.5*r1(f + 8.0)); leaf(p, o, m - 0.85, z*0.72, 0.27, 0.45, f + 0.01, 0.0); leaf(p, o, m + 0.85, z*0.72, 0.27, 0.45, f + 0.01, 0.0); leaf(p, o, m, z, 0.27, 0.40, f + 0.01, 0.0); } }
    else if (n < 9.0) { for (int i = 0; i < 22; i++) { float f = float(i), h = 0.75 + 1.15*r1(f), t = clamp((p.y + 1.0)/h, 0.0, 1.0), x = (r1(f + 30.0) - 0.5)*0.9 + (r1(f + 60.0) - 0.5)*1.15*t*t; float w = 0.034*(1.0 - pow(t, 1.6)) + 0.004; lay(min(w - abs(p.x - x)*0.88, (h - 1.0 - p.y)), (0.30 + 0.42*t)*(0.8 + 0.4*r1(f + 90.0)), 0.0, r1(f + 120.0)); } }
    else if (n < 10.0) { for (int i = 0; i < 15; i++) { float f = float(i), h = 1.05 + 0.85*r1(f), t = clamp((p.y + 1.0)/h, 0.0, 1.0), x = (r1(f + 30.0) - 0.5)*0.75 + (r1(f + 60.0) - 0.5)*0.75*t*t; if (i < 10) lay(min(0.036*(1.0 - pow(t, 2.0)) + 0.004 - abs(p.x - x), h - 1.0 - p.y), (0.32 + 0.38*t)*(0.8 + 0.4*r1(f + 90.0)), 0.0, r1(f + 120.0)); else { lay(min(0.011 - abs(p.x - x), h - 1.0 - p.y), 0.42, 0.4, 0.5); vec2 e = vec2((p.x - x)/0.045, (p.y - (h - 1.14))/0.17); lay((1.0 - length(e))*0.04, 0.42 + 0.16*fract(p.y*22.0), 1.0, 0.5); } } }
    else if (n < 11.0) { for (int i = 0; i < 12; i++) { float f = float(i), h = 0.35 + 0.55*r1(f), t = clamp((p.y + 1.0)/h, 0.0, 1.0), x = (r1(f + 30.0) - 0.5)*1.1 + (r1(f + 60.0) - 0.5)*0.9*t*t; lay(min(0.030*(1.0 - pow(t, 1.6)) + 0.004 - abs(p.x - x), h - 1.0 - p.y), (0.30 + 0.38*t), 0.0, r1(f + 120.0)); } for (int i = 0; i < 9; i++) { float f = float(i) + 200.0; vec2 o = vec2((r1(f) - 0.5)*1.45, -0.05 + 0.80*r1(f + 3.0)); line(p, vec2(o.x*0.55, -1.0), o, 0.012, 0.42, 0.0, 0.5); flower(p, o, 0.135*(0.75 + 0.5*r1(f + 6.0)), f); } }
    else { line(p, vec2(0.0, -1.0), vec2(0.10, 0.72), 0.034, 0.24, 0.0, 0.0); for (int i = 0; i < 26; i++) { float f = float(i), a = f*2.39996, r = sqrt(1.0 - f/26.0)*0.74; vec2 o = vec2(cos(a)*0.82, sin(a))*r + vec2(0.05, 0.0); if (i % 6 == 0) leaf(p, o, a, 0.28, 0.24, 0.45, f + 300.0, 0.0); flower(p, o, 0.165*(0.8 + 0.4*r1(f + 6.0)), f + 20.0); } }
    gl_FragColor = vec4(clamp(vec3(R, G, B), 0.0, 1.0), A); }`;
let size = 0;
export const leafBrush = () => new THREE.ShaderMaterial({ uniforms: { uCut: { value: 0 }, uPx: { value: 0.01 } }, depthTest: false, depthWrite: false, blending: THREE.NoBlending, vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }', fragmentShader: PAINT });
/** called by bakeMatter() */
export function bakeLeaves(renderer, again = false, m = leafBrush()) {
  const n = current().leaf || 256; if (size === n && !again) return m.dispose(); size = n; const t = new THREE.WebGLArrayRenderTarget(n, n, CUTS.length, { depthBuffer: false }), o = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), m), cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), old = renderer.getRenderTarget(); o.frustumCulled = false;
  Object.assign(t.texture, { minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, anisotropy: n > 200 ? 4 : 1, generateMipmaps: false }); m.uniforms.uPx.value = 2 / n; CUTS.forEach((k, i) => { m.uniforms.uCut.value = i; t.texture.generateMipmaps = i === CUTS.length - 1; renderer.setRenderTarget(t, i); renderer.render(o, cam); });
  renderer.setRenderTarget(old); m.dispose(); o.geometry.dispose(); leaves.uLeaf.rt?.dispose(); leaves.uLeaf.rt = t; leaves.uLeaf.value = t.texture;
}

const VPARS = 'attribute vec4 aLf; attribute vec3 aTwo; varying vec4 vLf; varying vec3 vTwo;', READ = `uniform highp sampler2DArray uLeaf; varying vec4 vLf; varying vec3 vTwo;
  /** the leaf under this pixel; its edge stays a pixel wide, and a far crown does not get thinner */
  vec4 sysLeaf(){ vec4 q = texture(uLeaf, vLf.xyz); vec2 s = vLf.xy*vec2(textureSize(uLeaf, 0).xy), dx = dFdx(s), dy = dFdy(s); float a = q.a*(1.0 + 0.22*max(0.0, 0.5*log2(max(max(dot(dx, dx), dot(dy, dy)), 1e-6)))); q.a = clamp((a - 0.42)/max(fwidth(a), 1e-3) + 0.5, 0.0, 1.0); return q; }`;
// aLf.w: how far, in metres, the wind moves this point
const WIND = `{ vec3 wq = (sysM * vec4(position, 1.0)).xyz; float gu = gustAt(wq.xz); vec3 wo = (vec3(uGust.x, -0.25, uGust.y)*(0.35 + 1.3*gu)*(0.6 + 0.4*sin(uTimeV*1.5 + dot(wq.xz, vec2(0.21, 0.17)))) + vec3(sin(uTimeV*5.1 + dot(wq, vec3(3.1, 1.7, 2.3))), cos(uTimeV*4.3 + dot(wq, vec3(1.9, 2.9, 1.1))), sin(uTimeV*4.7 + dot(wq, vec3(2.3, 1.3, 3.7))))*(0.10 + 0.28*gu))*aLf.w*uWind; mat3 im = mat3(sysM); transformed += (wo*im)/max(dot(im[0], im[0]), 1e-6); vLf = aLf; vTwo = aTwo; }`;
let mat = null, dep = null;
/** the matter of every leaf of the game: one single program */
export function leafMat() {
  if (mat) return mat; mat = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide, alphaToCoverage: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.ZeroFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.ZeroFactor }); // the cut decides how many samples of a pixel are covered; the alpha that is stored stays 0, "nothing transparent here", for the lens
  patch(mat, { rim: 0.05, uni: { ...leaves, uGust: uniforms.uGust }, key: 'leaf', extraVert: WIND, pars: READ, surf: /* glsl */`
    if (!gl_FrontFacing) sysN = -sysN; vec4 lf = sysLeaf(); if (lf.a < 0.05) discard; diffuseColor.a = lf.a;
    diffuseColor.rgb = mix(diffuseColor.rgb*mix(vec3(0.84, 0.95, 0.78), vec3(1.20, 1.08, 0.86), lf.b), vTwo, lf.g)*(0.28 + 1.40*lf.r); sysN = normalize(sysN + (vec3(lf.b, lf.r, fract(lf.b*7.0)) - 0.5)*0.55); roughnessFactor = 0.72;`,
  extraFrag: 'outgoingLight += diffuseColor.rgb*vec3(1.10, 1.12, 0.52)*(uKeyCol*sysSh*(0.075 + 0.32*pow(max(dot(sysV, uKeyDir), 0.0), 3.0)) + uBounce*0.10); // the sun comes through' });
  const old = mat.onBeforeCompile; mat.onBeforeCompile = (sh, r) => { old(sh, r); sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>\n${VPARS}\nuniform vec4 uGust;\n${GUST_GLSL}`); }; return mat;
}
/** the same cut for the shadows: mesh.customDepthMaterial = leafDepth() */
export function leafDepth() {
  if (dep) return dep; dep = new THREE.MeshDepthMaterial({ side: THREE.DoubleSide }); dep.onBeforeCompile = sh => { sh.uniforms.uLeaf = leaves.uLeaf; sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>\n${VPARS}`).replace('#include <begin_vertex>', '#include <begin_vertex>\n vLf = aLf; vTwo = aTwo;'); sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>\n${READ}`).replace('#include <alphatest_fragment>', '#include <alphatest_fragment>\n if (sysLeaf().a < 0.5) discard;'); }; dep.customProgramCacheKey = () => 'leafdepth'; return dep;
}

const _c = new THREE.Color(), _d = new THREE.Color(), _u = new THREE.Vector3(), _s = new THREE.Vector3(), _n = new THREE.Vector3(), _r = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0);
export class Foliage {
  constructor(seed = 1) { this.R = rng(seed * 7919 + 13); this.p = []; this.n = []; this.c = []; this.l = []; this.t = []; this.i = []; }
  get count() { return this.i.length / 3; }
  /** one card. o: its foot ; up: where it grows ; side: along its width ; n: the way it seems to face ; w: width / height ; bend: metres its top leans along n ; flex: metres the wind moves its top ; k: light or dark */
  card(cut, o, up, side, size, { n = up, color = '#5f7a38', two = '#ffffff', w = 1, bend = 0, flex = size * 0.10, root = 0.15, k = 1 } = {}) {
    const L = CUT[cut] ?? 0, b = this.p.length / 3, rows = bend ? 2 : 1; _c.set(color).multiplyScalar(k); _d.set(two).multiplyScalar(k); const f = this.R() < 0.5 ? 1 : -1;
    for (let r = 0; r <= rows; r++) { const v = r / rows, q = bend * v * v; for (const s of [-0.5, 0.5]) { this.p.push(o.x + up.x * size * v + side.x * size * w * s + n.x * q, o.y + up.y * size * v + side.y * size * w * s + n.y * q, o.z + up.z * size * v + side.z * size * w * s + n.z * q); this.n.push(n.x, n.y, n.z); this.c.push(_c.r, _c.g, _c.b); this.t.push(_d.r, _d.g, _d.b); this.l.push(0.5 + s * f, v, L, flex * (root + (1 - root) * v)); } }
    for (let r = 0; r < rows; r++) { const a = b + r * 2; this.i.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } return this;
  }
  /** grass, ferns, flowers: upright cards crossed on one foot. n: the slope of the ground */
  tuft(cut, x, y, z, h, { cards = 3, lean = 0.22, n = Y, ...o } = {}) { const a0 = this.R() * 6.28; for (let i = 0; i < cards; i++) { const a = a0 + i / cards * Math.PI + (this.R() - 0.5) * 0.5; _s.set(Math.cos(a), 0, Math.sin(a)); _u.set((this.R() - 0.5) * lean * 2, 1, (this.R() - 0.5) * lean * 2).add(n).normalize(); this.card(cut, _r.set(x + (this.R() - 0.5) * h * 0.25, y - h * 0.03, z + (this.R() - 0.5) * h * 0.25), _u, _s, h * (0.8 + this.R() * 0.4), { n, root: 0, ...o }); } return this; }
  /** a mass of leaves: twigs on the skin of an egg (centre c, radii r), pointing out. count, size: how many and how large ; hollow: 0 filled, 1 only the skin ; rise: how much they look up ; droop: how much they hang ; color: one colour or a function of the height 0..1 */
  cloud(cut, c, r, count, size, { color = '#5f7a38', two, hollow = 0.62, rise = 0.25, droop = 0, flat = 0, ...o } = {}) {
    const R = this.R, K = typeof color === 'function' ? color : () => color; for (let i = 0; i < count; i++) {
      const y = 1 - (i + R()) / count * 1.86, q = Math.sqrt(Math.max(0, 1 - y * y)), a = i * 2.39996 + R() * 0.7, d = hollow + (1 - hollow) * Math.cbrt(R()); _n.set(Math.cos(a) * q / r[0], y / r[1], Math.sin(a) * q / r[2]).normalize(); const px = c[0] + Math.cos(a) * q * r[0] * d, py = c[1] + y * r[1] * d, pz = c[2] + Math.sin(a) * q * r[2] * d;
      _u.copy(_n).multiplyScalar(0.75); _u.x += (R() - 0.5) * 1.3; _u.y += (R() - 0.5) * 1.3 * (1 - flat) + rise - droop; _u.z += (R() - 0.5) * 1.3; if (flat) _u.y *= 1 - flat; _u.normalize(); _s.set(R() - 0.5, (R() - 0.5) * (1 - flat), R() - 0.5).cross(_u).normalize(); const s = size * (0.75 + R() * 0.5), n = _n.clone(); n.y += 0.35; n.normalize();
      this.card(cut, _r.set(px - _u.x * s * 0.5, py - _u.y * s * 0.5, pz - _u.z * s * 0.5), _u, _s, s, { n, color: K(clamp(y * 0.5 + 0.5)), two, k: (0.62 + 0.38 * d) * (0.80 + 0.22 * clamp(y * 0.5 + 0.5)) * (0.9 + R() * 0.2), root: 0.5, ...o }); } return this; }
  /** leaves on a wall: from a to b on the ground, up to h (a number or a function of 0..1), n: out of the wall */
  climb(cut, a, b, h, n, count, size, o = {}) { const N = new THREE.Vector3(...n).normalize(), E = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), H = typeof h === 'function' ? h : () => h; for (let i = 0; i < count; i++) { const t = this.R(), y = Math.pow(this.R(), 1.35) * H(t); _u.set((this.R() - 0.5) * 0.7, 1, (this.R() - 0.5) * 0.7).addScaledVector(N, 0.25 + this.R() * 0.3).normalize(); _s.crossVectors(_u, N).normalize(); _r.set(a[0] + E.x * t + N.x * 0.03, a[1] + E.y * t + y - size * 0.5, a[2] + E.z * t + N.z * 0.03); this.card(cut, _r, _u, _s, size * (0.7 + this.R() * 0.6), { n: _n.copy(N).addScaledVector(Y, 0.35).normalize().clone(), flex: size * 0.05, k: 0.8 + this.R() * 0.35, ...o }); } return this; }
  geometry() { const g = new THREE.BufferGeometry(), A = (k, a, n) => g.setAttribute(k, new THREE.Float32BufferAttribute(a, n)); A('position', this.p, 3); A('normal', this.n, 3); A('color', this.c, 3); A('aLf', this.l, 4); A('aTwo', this.t, 3); g.setIndex(this.i); g.computeBoundingSphere(); return g; }
  mesh({ cast = true, receive = true } = {}) { const m = new THREE.Mesh(this.geometry(), leafMat()); m.castShadow = cast; m.receiveShadow = receive; m.customDepthMaterial = leafDepth(); m.name = 'leaves'; return m; }
}

/**
 * The wood of a tree and the places where its leaves go. h: height ; r: width at the foot ; first: where the first branch leaves (0..1) ; kids: how many branches at each step ; reach: length of the first branches (share of h) ;
 * rise: -0.3 hanging, 0 flat, 1 upright ; bow: how much they bend up ; lean: how crooked the trunk is ; top: the trunk goes on to the top (a fir) or ends in branches.
 * wood: geometries for the kind 'bark' ; tips: [x, y, z, size] of every end of a twig
 */
export function grow({ h = 6, r = 0.26, seed = 1, first = 0.35, kids = [7, 4], reach = 0.42, rise = 0.45, bow = 0.25, lean = 0.06, top = false, taper = 0.62 } = {}) {
  const R = rng(seed * 331 + 7), wood = [], tips = [], H = h * (top ? 0.97 : 0.78), T = []; let x = 0, z = 0; for (let i = 0; i <= 6; i++) { const t = i / 6; if (i > 1) { x += (R() - 0.5) * h * lean; z += (R() - 0.5) * h * lean; } T.push(new THREE.Vector3(x, t * H, z)); }
  const C = new THREE.CatmullRomCurve3(T), W = t => r * (1 - t * taper) * (1 + 0.55 * Math.exp(-t * 16)) * (top ? 1 - t * 0.9 : 1); wood.push(sweep(T, W, { sides: r > 0.14 ? 11 : 7, steps: 12, lobes: [5, 0.05] }));
  const branch = (o, az, el, len, w, d) => { const P = [o.clone()], v = new THREE.Vector3(Math.cos(az) * Math.cos(el), Math.sin(el), Math.sin(az) * Math.cos(el)), p = o.clone(), n = 4; for (let i = 0; i < n; i++) { p.addScaledVector(v, len / n); P.push(p.clone()); v.y += bow / n; v.x += (R() - 0.5) * 0.34; v.z += (R() - 0.5) * 0.34; v.normalize(); }
    wood.push(sweep(P, t => w * (1 - t * 0.72), { sides: w > 0.07 ? 7 : w > 0.03 ? 5 : 4, steps: d ? 4 : 6, caps: false })); const c = new THREE.CatmullRomCurve3(P), k = kids[d + 1] || 0; if (!k) { tips.push([p.x, p.y, p.z, len]); return; } for (let i = 0; i < k; i++) { const t = 0.38 + 0.62 * (i + R() * 0.6) / k, q = c.getPoint(Math.min(1, t)), s = i % 2 ? 1 : -1; branch(q, az + s * (0.45 + R() * 0.7), el + (R() - 0.35) * 0.7, len * (0.62 - 0.22 * t) * (0.8 + R() * 0.4), w * 0.52, d + 1); } tips.push([p.x, p.y, p.z, len * 0.6]); };
  const n = kids[0] || 0; for (let i = 0; i < n; i++) { const t = first + (0.98 - first) * (i + R() * 0.5) / n, u = (t - first) / (1 - first); branch(C.getPoint(t), i * 2.39996 + R() * 0.6, rise * 1.25 + u * 0.45 * (top ? 0 : 1) + (R() - 0.5) * 0.25, h * reach * (top ? 1.05 - u * 0.92 : 1 - 0.42 * u) * (0.85 + R() * 0.3), W(t) * 0.55, 0); } if (top) tips.push([T[6].x, T[6].y, T[6].z, h * 0.08]);
  return { wood, tips };
}
