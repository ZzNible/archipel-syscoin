// The photographer. Each named character sits once in front of a small studio light and becomes a set of pictures used by the bubbles,
// the map and the logbook: the bust, then the same head with five expressions. The face you read is the face you meet on the island.
//
// The light is a real one: many weak lamps, each with its own shadow, are added up, so that shadows are soft and the edges smooth.
// It is done in small steps between two pictures of the game, only when a character enters the scene or a card needs a face, and never again.
import * as THREE from 'three';
import { sitter, casting, met, ROLES } from './people.js';
import { noiseTile } from './surface.js';

const S = 256, COLS = 3, ROWS = 2, W = S * COLS, H = S * ROWS, V3 = (x, y, z) => new THREE.Vector3(x, y, z), TAU = Math.PI * 2;
/** the six pictures: the bust without its head, then the heads (transparent, they lie over the bust) */
export const FRAMES = ['bust', 'calm', 'talk', 'blink', 'joy', 'ask'];

// ---------- lamps: a large white window at the upper left, a thin cool one behind the right shoulder, a pale room everywhere else. The sum stays under 1: a face keeps its colours ----------
const LAMPS = (() => {
  const L = [], put = (d, c, k) => L.push({ d: d.normalize(), c: new THREE.Color(c).multiplyScalar(k) }); const g = i => (i * 0.754877 + 0.5) % 1, h = i => (i * 0.569840 + 0.5) % 1;
  for (let i = 0; i < 9; i++) { const r = Math.sqrt(g(i)) * 0.42, a = h(i) * TAU; put(V3(-0.72, 0.86, 1).normalize().add(V3(Math.cos(a) * r, Math.sin(a) * r, Math.sin(a) * r * 0.4)), '#fff1de', 1.16 / 9); }
  for (let i = 0; i < 5; i++) { const r = Math.sqrt(g(i)) * 0.3, a = h(i) * TAU; put(V3(0.95, 0.5, -0.62).normalize().add(V3(Math.cos(a) * r, Math.sin(a) * r, 0)), '#cfdcff', 0.7 / 5); }
  for (let i = 0; i < 14; i++) { const y = 1 - (i + 0.5) / 14 * 1.5, r = Math.sqrt(1 - y * y), a = i * 2.39996, d = V3(Math.cos(a) * r, y, Math.sin(a) * r), c = new THREE.Color('#ffdcc2').lerp(new THREE.Color('#d3e0ff'), Math.min(1, Math.max(0, y * 0.8 + 0.42 + d.x * 0.25))); put(d, c, 0.94 / 14); }
  return L;
})();

const VERT = /* glsl */`
#include <common>
#include <skinning_pars_vertex>
attribute vec4 aS; attribute vec4 aU; attribute vec3 color; uniform vec4 uTile; uniform vec2 uJit; uniform float uPart, uLid;
varying vec3 vN, vW, vC; varying vec4 vU; flat varying vec4 vS; varying vec2 vIn;
void main(){
  #include <beginnormal_vertex>
  #include <skinbase_vertex>
  #include <skinnormal_vertex>
  #include <begin_vertex>
  #include <skinning_vertex>
  vec4 w = modelMatrix * vec4(transformed, 1.0); vW = w.xyz; vN = mat3(modelMatrix) * objectNormal; vC = color; vS = aS; vU = aU;
  int b = int(skinIndex.x + 0.5); float hd = b == 3 || b >= 12 && b <= 18 ? 1.0 : 0.0; // the head and all that turns with it
  gl_Position = projectionMatrix * viewMatrix * w; vIn = gl_Position.xy / gl_Position.w; gl_Position.xy = (gl_Position.xy + uJit * gl_Position.w) * uTile.zw + uTile.xy * gl_Position.w; if (uPart >= 0.0 && abs(hd - uPart) > 0.5) gl_Position = vec4(9.0, 9.0, 9.0, 1.0);
  if (b == 13 || b == 14) { if (uLid > 0.5) { vC = vec3(0.045, 0.028, 0.05); vS.x = 11.0; } if (uPart < -1.5) gl_Position = vec4(9.0, 9.0, 9.0, 1.0); } // closed eyes: a dark line. eyes throw no shadow
}`;
const FRAG = /* glsl */`
varying vec3 vN, vW, vC; varying vec4 vU; flat varying vec4 vS; varying vec2 vIn;
uniform sampler2D tS, tN; uniform mat4 uLM; uniform vec3 uL, uC, uEye; uniform float uW;
void main(){
  if (max(abs(vIn.x), abs(vIn.y)) > 1.0) discard;
  vec3 V = normalize(uEye - vW), F = cross(dFdx(vW), dFdy(vW)), N = normalize(vN); F = dot(F, F) < 1e-16 ? V : normalize(F); if (dot(F, V) < 0.0) F = -F; if (dot(N, F) < 0.0) N = -N; if (vS.z < 0.5) N = F; // the outline of a round shape keeps its own side
  float k = vS.x, seed = vS.y, wrap = 0.12, sp = 0.04, po = 12.0, sky = 0.0; vec3 c = vC, sss = vec3(0.0);
  vec2 off = vec2(fract(seed * 0.618) * 7.0, fract(seed * 0.3819 + 0.31) * 5.0); vec4 D = texture2D(tN, vU.xy * (k > 11.5 && k < 14.5 ? vec2(0.7, 6.0) : vec2(0.93, 0.87)) + off.yx);
  bool skin = k > 10.5 && k < 11.5, metal = k > 4.5 && k < 6.5 || k > 17.5;
  if (skin) { wrap = 0.45; sss = c * vec3(0.42, 0.17, 0.12); sp = 0.05; }
  else if (k > 11.5 && k < 12.5) { c *= 0.72 + 0.62 * D.a; wrap = 0.2; sp = 0.09; po = 22.0; }
  else if (k > 6.5 && k < 7.5) { c *= 0.92 + 0.16 * D.r; wrap = 0.28; sp = 0.02; }
  else if (metal) { c *= 0.85 + 0.3 * D.a; sp = 1.3; po = 26.0; }
  else if (k > 12.5 && k < 13.5) { c *= 0.84 + 0.32 * D.r; sp = 0.14; po = 16.0; }
  else if (k > 13.5 && k < 14.5) c *= 0.74 + 0.56 * D.a;
  else if (k > 16.5 && k < 17.5) { sp = 0.25; po = 60.0; }
  float hot = smoothstep(1.02, 1.3, max(c.r, max(c.g, c.b))), nl = dot(N, uL); vec4 q = uLM * vec4(vW + N * 0.022 + uL * 0.012, 1.0); q.xyz = q.xyz * 0.5 + 0.5;
  float sh = step(q.z, texture2D(tS, q.xy).r); vec3 hv = normalize(uL + V);
  vec3 o = (c * (1.0 - hot * 0.6) * clamp((nl + wrap) / (1.0 + wrap), 0.0, 1.0) + sss * smoothstep(-0.45, 0.15, nl) * smoothstep(0.7, 0.05, nl) + mix(vec3(1.0), c * 1.8, metal ? 0.85 : 0.0) * pow(max(dot(N, hv), 1e-4), po) * sp * (po + 8.0) * 0.0125 * clamp(nl * 5.0, 0.0, 1.0)) * uC * sh;
  float rim = pow(1.0 - clamp(dot(N, V), 0.0, 1.0), 3.0); o += (vec3(1.0, 0.72, 0.5) * 0.16 + c * 0.25) * rim * uW * (0.4 + 0.6 * smoothstep(-0.2, 0.6, N.y)); o += c * hot * uW;
  gl_FragColor = vec4(o, uW);
}`;
const VOID = 'varying vec2 vIn; void main(){ if (max(abs(vIn.x), abs(vIn.y)) > 1.0) discard; gl_FragColor = vec4(0.0); }'; // hides what lies behind, or gives its depth to a lamp
const QUAD = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
const ADD = 'varying vec2 vUv; uniform sampler2D tC; void main(){ vec4 c = texture2D(tC, vUv); if (!(dot(c, c) < 1e9)) c = vec4(0.0); gl_FragColor = c; }';
// development of the picture: a small halo around what shines, a soft curve, then straight colour and coverage
const DEVELOP = /* glsl */`varying vec2 vUv; uniform sampler2D tC; void main(){ vec4 c = texture2D(tC, vUv); vec2 px = vec2(1.0 / ${W}.0, 1.0 / ${H}.0), t0 = floor(vUv * vec2(${COLS}.0, ${ROWS}.0)); vec3 g = vec3(0.0);
  for (int i = 0; i < 48; i++) { float r = sqrt((float(i) + 0.5) / 48.0) * 26.0, a = float(i) * 2.39996; vec2 u = vUv + vec2(cos(a), sin(a)) * r * px; if (floor(u * vec2(${COLS}.0, ${ROWS}.0)) != t0) continue; vec3 s = texture2D(tC, u).rgb; g += s * smoothstep(1.5, 2.6, max(s.r, max(s.g, s.b))) * exp(-r * 0.11); }
  float a = clamp(c.a, 0.0, 1.0); vec3 o = c.rgb / max(a, 1e-3) + min(g * 0.05, vec3(0.5)); float l = dot(o, vec3(0.3, 0.59, 0.11)); o = max(mix(vec3(l), o, 1.04), 0.0); o = mix(o, 1.0 - 0.3 * exp(-(o - 0.7) / 0.3), step(0.7, o)); o = clamp(o, 0.0, 1.0); o = mix(o * 12.92, 1.055 * pow(max(o, vec3(0.0031308)), vec3(1.0 / 2.4)) - 0.055, step(0.0031308, o));
  gl_FragColor = vec4(o, a); }`;

let kit = null;
/** what every photograph shares: targets, camera, materials */
function studio() {
  if (kit) return kit; const T = (w, h, o) => new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthBuffer: false, ...o });
  const shadow = T(512, 512, { type: THREE.UnsignedByteType, depthBuffer: true, depthTexture: new THREE.DepthTexture(512, 512) }), one = T(W, H, { depthBuffer: true }), sum = T(W, H), out = T(W, H, { type: THREE.UnsignedByteType });
  const cam = new THREE.PerspectiveCamera(19, 1, 1, 8), sun = new THREE.OrthographicCamera(-1.05, 1.05, 1.05, -1.05, 0.5, 6), U = { tS: { value: shadow.depthTexture }, tN: { value: noiseTile() }, uLM: { value: new THREE.Matrix4() }, uL: { value: V3(0, 1, 0) }, uC: { value: new THREE.Color() }, uEye: { value: cam.position }, uW: { value: 1 / LAMPS.length }, uJit: { value: new THREE.Vector2() } };
  const all = [], own = m => { all.push(m); return m; }, mat = (tile, part, hide, lid = 0) => own(new THREE.ShaderMaterial({ uniforms: { ...U, uTile: { value: tile }, uPart: { value: part }, uLid: { value: lid } }, vertexShader: VERT, fragmentShader: hide ? VOID : FRAG, side: THREE.DoubleSide, toneMapped: false })), tile = i => new THREE.Vector4((i % COLS * 2 + 1) / COLS - 1, 1 - ((i / COLS | 0) * 2 + 1) / ROWS, 1 / COLS, 1 / ROWS);
  const tri = new THREE.Mesh(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)).setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 2, 0, 0, 2], 2))), flat = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); tri.frustumCulled = false;
  const pass = (f, t, blend) => own(new THREE.ShaderMaterial({ uniforms: { tC: { value: t.texture } }, vertexShader: QUAD, fragmentShader: f, depthTest: false, depthWrite: false, toneMapped: false, ...(blend ? { blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneFactor, transparent: true } : { blending: THREE.NoBlending }) }));
  return kit = { shadow, one, sum, out, cam, sun, U, tri, flat, tile, body: mat(tile(0), 0, 0), hides: [1, 2, 3, 4, 5].map(i => mat(tile(i), 0, 1)), heads: [1, 2, 3, 4, 5].map(i => mat(tile(i), 1, 0, FRAMES[i] === 'blink' ? 1 : 0)), cast: mat(new THREE.Vector4(0, 0, 1, 1), -2, 1), add: pass(ADD, one, true), dev: pass(DEVELOP, sum), free() { for (const t of [shadow, one, sum, out]) { t.depthTexture?.dispose(); t.dispose(); } for (const m of all) m.dispose(); tri.geometry.dispose(); kit = null; } };
}

// ---------- the pose ----------
/** a little more or less room for tall hats and large beards: [height of the centre, distance] */
const SHOT = { ferro: [1.2, 1], vega: [1.26, 1.04], maren: [1.2, 0.98], orso: [1.2, 1.04], ida: [1.25, 1.02], noe: [1.2, 1], zelie: [1.27, 1.04], hana: [1.26, 1.08], astra: [1.25, 1.02], nova: [1.21, 0.98] };
const TURN = 0.52, HEAD = -0.24; // the shoulders turn away, the face comes back to the reader
function pose(p, mood) {
  const J = p.joints, y = n => J[n].userData.r.y; p.position.set(0, 0, 0); p.rotation.set(0, TURN, 0); p.userData.skin.onBeforeRender = () => {}; p.userData.skin.frustumCulled = false;
  for (const n of ['armL', 'armR', 'foreL', 'foreR']) J[n].rotation.set(0, 0, 0); J.armL.rotation.set(-0.1, 0, 0.14); J.armR.rotation.set(-0.1, 0, -0.14); for (const n of ['toolL', 'toolR']) J[n].scale.setScalar(1e-4); if (p.role === 'orso') for (const n of ['armR', 'foreR']) J[n].rotation.set(-0.1, 0, -0.1);
  J.hips.rotation.set(0, 0, 0); J.chest.rotation.set(0, 0, 0); J.cape.rotation.set(0.05, 0, 0); J.hair.rotation.set(0, 0, 0); J.skirt.rotation.set(0, 0, 0); J.head.rotation.set(0.02, HEAD, 0.035, 'YXZ');
  const f = { calm: { eye: 1, sm: 0.72 }, talk: { eye: 1.02, op: 0.82 }, blink: { eye: 0.1, sm: 0.72 }, joy: { eye: 0.7, op: 1.12, up: 0.035 }, ask: { eye: 1.1, sm: 0.34, up: 0.012, one: 0.05 } }[mood];
  J.eyes.scale.set(1, f.eye, 1); J.iris.position.set(-(TURN + HEAD) * 0.05, 0.002, J.iris.userData.r.z); J.browL.position.y = y('browL') + (f.up || 0) + (f.one || 0); J.browR.position.y = y('browR') + (f.up || 0); J.browL.rotation.z = -(f.one || 0) * 2; J.browR.rotation.z = 0;
  const op = f.op || 0.001; J.open.scale.set(op > 0.1 ? Math.min(1.12, 0.35 + op * 0.75) : 0.001, op, 1); J.smile.scale.set(f.sm ? 1 : 0.001, f.sm || 0.001, 1); p.updateMatrixWorld(true); return p;
}

/** Takes the pictures of one character, one lamp at each step. The last value holds six data addresses, in the order of FRAMES. */
export function* photograph(role, r) {
  const K = studio(), scene = new THREE.Scene(), dark = new THREE.Scene(), P = [], twin = (p, m, s) => { const q = p.userData.skin, t = new THREE.SkinnedMesh(q.geometry, m); t.bind(q.skeleton, q.bindMatrix); t.frustumCulled = false; t.position.copy(p.position); t.rotation.copy(p.rotation); s.add(t); return t; };
  for (const m of FRAMES.slice(1)) { P.push(pose(sitter(role), m)); yield; }
  // the bones live in their own small tree: the meshes only borrow them
  const bones = new THREE.Group(); for (const p of P) bones.add(p); bones.updateMatrixWorld(true); const [cy, cd] = SHOT[role] || [1.2, 1]; K.cam.position.set(0, cy + 0.1, 3.55 * cd); K.cam.lookAt(0, cy - 0.075, 0); K.cam.updateMatrixWorld();
  twin(P[0], K.body, scene); P.forEach((p, i) => { twin(P[0], K.hides[i], scene).renderOrder = 1; twin(p, K.heads[i], scene).renderOrder = 2; }); twin(P[0], K.cast, dark); yield;
  // the shaders are made ready first, away from the main thread where the browser can do it
  if (!K.made && r.extensions.has('KHR_parallel_shader_compile')) { const t = r.getRenderTarget(), wait = []; let ok = false; for (const [o, c, to] of [[scene, K.cam, K.one], [dark, K.sun, K.shadow]]) { r.setRenderTarget(to); wait.push(r.compileAsync(o, c)); r.setRenderTarget(t); yield; } for (const [m, to] of [[K.add, K.sum], [K.dev, K.out]]) { K.tri.material = m; r.setRenderTarget(to); wait.push(r.compileAsync(K.tri, K.flat)); } r.setRenderTarget(t); Promise.allSettled(wait).then(() => { ok = true; }); while (!ok) yield 'wait'; K.made = true; }
  const old = new THREE.Color(), draw = f => { const t = r.getRenderTarget(), a = r.getClearAlpha(), au = r.autoClear, sa = r.shadowMap.autoUpdate; r.getClearColor(old); r.setClearColor(0, 0); r.shadowMap.autoUpdate = false; r.autoClear = false; try { f(); } finally { r.setRenderTarget(t); r.setClearColor(old, a); r.autoClear = au; r.shadowMap.autoUpdate = sa; } }, quad = (m, to) => { K.tri.material = m; r.setRenderTarget(to); r.render(K.tri, K.flat); };
  for (let i = 0; i < LAMPS.length; i++) {
    draw(() => {
      const L = LAMPS[i], U = K.U; K.sun.position.copy(L.d).multiplyScalar(3).add(V3(0, 1.1, 0)); K.sun.up.set(0, Math.abs(L.d.y) > 0.98 ? 0 : 1, Math.abs(L.d.y) > 0.98 ? 1 : 0); K.sun.lookAt(0, 1.1, 0); K.sun.updateMatrixWorld(); U.uLM.value.multiplyMatrices(K.sun.projectionMatrix, K.sun.matrixWorldInverse); U.uL.value.copy(L.d); U.uC.value.copy(L.c);
      U.uJit.value.set(0, 0); r.setRenderTarget(K.shadow); r.clear(); r.render(dark, K.sun); U.uJit.value.set(((i * 0.754877 + 0.5) % 1 - 0.5) * 2 / S, ((i * 0.569840 + 0.5) % 1 - 0.5) * 2 / S);
      r.setRenderTarget(K.one); r.clear(); r.render(scene, K.cam); if (!i) { r.setRenderTarget(K.sum); r.clear(); } quad(K.add, K.sum);
    }); yield;
  }
  draw(() => { r.setRenderTarget(K.out); r.clear(); quad(K.dev, K.out); }); const px = new Uint8Array(W * H * 4); let ready = false, bad = false; r.readRenderTargetPixelsAsync(K.out, 0, 0, W, H, px).then(() => { ready = true; }, () => { bad = true; });
  while (!ready && !bad) yield 'wait'; for (const p of P) p.userData.skin.skeleton.dispose(); if (bad) return null;
  { const o = ((H - 1 - (S >> 1)) * W + S + (S >> 1)) * 4; if (px[o + 3] < 200) return null; } // the middle of a face is never empty
  const c = document.createElement('canvas'), x = c.getContext('2d'), L = []; c.width = c.height = S; for (let n = 0; n < FRAMES.length; n++) { const im = x.createImageData(S, S), ox = n % COLS * S, oy = H - 1 - (n / COLS | 0) * S; for (let j = 0; j < S; j++) { const o = ((oy - j) * W + ox) * 4; im.data.set(px.subarray(o, o + S * 4), j * S * 4); } x.putImageData(im, 0, 0); L.push(c.toDataURL('image/webp', 0.9)); yield; } return L;
}

// ---------- the queue: who is photographed, and when ----------
const got = new Map(), wish = [...ROLES].reverse(), asked = new Set(['nova']), app = () => globalThis.__game; let hang = null, job = null, dead = false, honest = null, timer = 0, due = 0;
const first = k => { const i = wish.indexOf(k); if (i >= 0) { wish.splice(i, 1); wish.push(k); } };
/** some browsers hide what a canvas holds: then the drawings stay */
function trusted() { if (honest !== null) return honest; try { const c = document.createElement('canvas'), x = c.getContext('2d', { willReadFrequently: true }); c.width = c.height = 2; x.fillStyle = '#4080c0'; x.fillRect(0, 0, 2, 2); const d = x.getImageData(0, 0, 2, 2).data; honest = d[0] === 64 && d[5] === 128 && d[10] === 192 && d[15] === 255; } catch { honest = false; } return honest; }
/** a face is missing on screen now */
const awaited = () => !!document.querySelector?.('svg[data-face]');
/** never while the player flies or plays: at the title, while somebody speaks, on a card */
const calm = g => g.mode === 'title' || g.mode === 'cut' || g.mode === 'level' && !g.ctx?.live || !!document.getElementById('card') || awaited();
function tick() {
  timer = 0; if (dead || !job && !wish.length) return; const g = app(), r = g?.renderer; if (!r || !g.mode || document.hidden) return later(600);
  if (!job) { if (!trusted() || !r.extensions?.has?.('EXT_color_buffer_float') && !r.extensions?.has?.('EXT_color_buffer_half_float') || /[?&]nr\b/.test(location.search)) { dead = true; return; } }
  if (r.getContext().isContextLost()) { if (job) wish.push(job.role); job = null; kit?.free(); return later(1500); } if (!calm(g)) return later(400);
  // only faces that are already in the world or that somebody asked for: building the others now would be work for nothing
  let at = wish.length - 1; if (!job) { while (at >= 0 && !met(wish[at]) && !asked.has(wish[at])) at--; if (at < 0) return later(1500); }
  const rush = awaited(), t0 = performance.now(), room = (rush ? 9 : 2) + Math.min(40, Math.max(0, t0 - due - 50) * 0.3); let s; // a slow device shows few pictures a second: more work fits between two of them
  try { if (!job) { const [role] = wish.splice(at, 1); job = { role, g: photograph(role, r) }; } do s = job.g.next(); while (!s.done && s.value !== 'wait' && performance.now() - t0 < room); } catch (e) { console.warn('portraits: the drawings stay.', e?.message || e); dead = true; job = null; kit?.free(); return; }
  if (!s.done) return later(s.value === 'wait' ? 12 : rush ? 4 : 28);
  const { role } = job; job = null; if (!s.value) { dead = true; kit?.free(); return; }
  const swap = hang?.(role, s.value), two = s.value.slice(0, 2); Promise.all(two.map(u => { const im = new Image(); im.src = u; return im.decode(); })).then(() => { got.set(role, two); swap?.(); }, () => { dead = true; }).finally(() => { if (wish.length) later(60); else kit?.free(); });
}
const later = ms => { if (!timer && !dead) { due = performance.now() + ms; timer = setTimeout(tick, ms); } };
casting.on = first;
export const faces = {
  has: role => got.has(role), /** addresses of the bust and of the calm face */ pics: role => got.get(role) || [],
  /** asks for a face as soon as possible. false: there will never be one */
  want(role) { if (dead || !ROLES.includes(role)) return false; if (!got.has(role)) { asked.add(role); first(role); if (timer) { clearTimeout(timer); timer = 0; } later(0); } return true; },
  start(fn) { hang = fn; first('nova'); later(900); },
};
export { ROLES };
