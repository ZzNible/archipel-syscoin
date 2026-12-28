// The photographer. Each named character sits once in front of a small studio light and becomes a set of pictures used by the bubbles,
// the map and the logbook: the bust, then the same head with five expressions. The face you read is the face you meet on the island.
//
// The light is a real one: many weak lamps, each with its own shadow, are added up, so that shadows are soft and the edges smooth.
// It is done in small steps between two pictures of the game, only when a character enters the scene or a card needs a face, and never again.
import * as THREE from 'three';
import * as people from './people.js';
import { noiseTile } from './surface.js';
import { Lane, made } from './easel.js';

const { sitter, casting, met, ROLES, HEAD, mimic, sewn } = people; // sewn: a character made one piece at a time

const COLS = 3, ROWS = 2, V3 = (x, y, z) => new THREE.Vector3(x, y, z), TAU = Math.PI * 2;
/** the six pictures: the bust without its head on its background, then the heads (transparent, they lie over the bust) */
export const FRAMES = ['bust', 'calm', 'talk', 'blink', 'joy', 'ask'];
/** how each one is taken: height of the centre, height of the picture in metres, colour of the light behind them, colour of the shade */
const SHOT = {
  ferro: [1.405, 0.50, '#e7b592', '#8a4a30'], vega: [1.425, 0.54, '#efdfb8', '#a98a4e'], maren: [1.425, 0.53, '#a5d3d2', '#2d6a70'], orso: [1.440, 0.61, '#bcd3ab', '#46684a'], ida: [1.425, 0.51, '#b3cbea', '#4a6ca6'],
  noe: [1.430, 0.52, '#cbb9e6', '#6a4fa0'], zelie: [1.425, 0.51, '#aedbc8', '#2f7a66'], hana: [1.395, 0.53, '#ecbccb', '#944765'], astra: [1.425, 0.51, '#8d86cf', '#2c2666'], nova: [1.415, 0.51, '#a3c8f0', '#345f9e'],
};

// ---------- lamps: a large soft window at the left, a thin cool light behind the right shoulder, little in the shade. The sum stays near 1: a face keeps its colours ----------
const LAMPS = (() => {
  const L = [], put = (d, c, k) => L.push({ d: d.normalize(), c: new THREE.Color(c).multiplyScalar(k) }); const g = i => (i * 0.754877 + 0.5) % 1, h = i => (i * 0.569840 + 0.5) % 1;
  for (let i = 0; i < 10; i++) { const r = Math.sqrt(g(i)) * 0.40, a = h(i) * TAU; put(V3(-0.80, 0.62, 0.86).normalize().add(V3(Math.cos(a) * r * 0.8, Math.sin(a) * r, Math.cos(a) * r * 0.6)), '#fff0dc', 1.95 / 10); }
  for (let i = 0; i < 5; i++) { const r = Math.sqrt(g(i)) * 0.26, a = h(i) * TAU; put(V3(0.88, 0.55, -0.72).normalize().add(V3(Math.cos(a) * r, Math.sin(a) * r, 0)), '#d6e2ff', 1.15 / 5); }
  for (let i = 0; i < 13; i++) { const y = 1 - (i + 0.5) / 13 * 1.45, r = Math.sqrt(1 - y * y), a = i * 2.39996, d = V3(Math.cos(a) * r, y, Math.sin(a) * r), c = new THREE.Color('#e8d3c4').lerp(new THREE.Color('#c4d4f2'), Math.min(1, Math.max(0, y * 0.8 + 0.42 + d.x * 0.25))); put(d, c, 0.92 / 13); }
  return L;
})();

const VERT = /* glsl */`
#include <common>
#include <skinning_pars_vertex>
attribute vec4 aS; attribute vec4 aU; attribute vec3 color; uniform vec4 uTile; uniform vec2 uJit; uniform float uPart;
varying vec3 vN, vW, vC; varying vec4 vU; flat varying vec4 vS; varying vec2 vIn;
void main(){
  #include <beginnormal_vertex>
  #include <skinbase_vertex>
  #include <skinnormal_vertex>
  #include <begin_vertex>
  #include <skinning_vertex>
  vec4 w = modelMatrix * vec4(transformed, 1.0); vW = w.xyz; vN = mat3(modelMatrix) * objectNormal; vC = color; vS = aS; vU = aU;
  float b = skinIndex.x + 0.5, hd = b > ${HEAD[0]}.0 && b < ${HEAD[1] + 1}.0 ? 1.0 : 0.0; // the head and all that turns with it
  gl_Position = projectionMatrix * viewMatrix * w; vIn = gl_Position.xy / gl_Position.w; gl_Position.xy = (gl_Position.xy + uJit * gl_Position.w) * uTile.zw + uTile.xy * gl_Position.w; if (uPart >= 0.0 && abs(hd - uPart) > 0.5) gl_Position = vec4(9.0, 9.0, 9.0, 1.0);
}`;
const FRAG = /* glsl */`
varying vec3 vN, vW, vC; varying vec4 vU; flat varying vec4 vS; varying vec2 vIn;
uniform sampler2D tS, tN; uniform mat4 uLM; uniform vec3 uL, uC, uEye; uniform float uW;
/** grain: the height h bends the light */
vec3 grain(vec3 N, float h){ vec3 a = dFdx(vW), b = dFdy(vW), r = cross(b, N), t = cross(N, a); float d = dot(a, r); return normalize(abs(d) * N - sign(d) * (dFdx(h) * r + dFdy(h) * t) + N * 1e-9); }
float shade(vec3 q){ float s = 0.0; for (int i = 0; i < 4; i++) s += smoothstep(-0.0012, 0.0004, texture2D(tS, q.xy + (vec2(i & 1, i >> 1) - 0.5) / 560.0).r - q.z); return s * 0.25; }
void main(){
  if (max(abs(vIn.x), abs(vIn.y)) > 1.0) discard;
  vec3 V = normalize(uEye - vW), F = cross(dFdx(vW), dFdy(vW)), N = normalize(vN); F = dot(F, F) < 1e-16 ? V : normalize(F); if (dot(F, V) < 0.0) F = -F; if (dot(N, F) < -0.2) N = -N; if (vS.z < 0.5) N = F; // the outline of a round shape keeps its own side
  float k = vS.x, seed = vS.y, wrap = 0.12, sp = 0.04, po = 12.0; vec3 c = vC, sss = vec3(0.0);
  vec2 off = vec2(fract(seed * 0.618) * 7.0, fract(seed * 0.3819 + 0.31) * 5.0); vec4 D = texture2D(tN, vU.xy * (k > 11.5 && k < 14.5 ? vec2(0.35, 4.0) : vec2(1.9, 1.8)) + off.yx), E = texture2D(tN, vU.xy * 5.3 + off);
  bool skin = k > 10.5 && k < 11.5, cloth = k > 6.5 && k < 7.5, metal = k > 4.5 && k < 6.5 || k > 17.5 && k < 18.5; float sheen = 0.0;
  if (skin) { vec2 sk = abs(N.x) > abs(N.z) ? vW.zy + 0.37 : vW.xy; vec4 P = texture2D(tN, sk * 9.0); vec4 Q = texture2D(tN, sk * 3.1); c *= 0.90 + 0.20 * P.g; c = mix(c, c * vec3(1.06, 0.90, 0.86), smoothstep(0.45, 0.75, Q.r) * 0.35); N = grain(N, (P.g + P.a * 0.5) * 0.0009); wrap = 0.32; sss = c * vec3(0.34, 0.13, 0.09); sp = 0.075 * (0.6 + 0.8 * P.g); po = 16.0; }
  else if (k > 11.5 && k < 12.5) { c *= 0.42 + 1.10 * D.a; wrap = 0.2; sp = 0.13; po = 20.0; }
  else if (cloth) { vec2 w = vU.xy * 300.0; float fd = smoothstep(3.0, 1.2, max(fwidth(w.x), fwidth(w.y))), kn = sin(w.x) * sin(w.y) * fd; c *= (0.70 + 0.32 * D.g + 0.24 * E.g) * (1.0 + 0.16 * kn); N = grain(N, kn * 0.0004 + D.g * 0.0022); wrap = 0.24; sp = 0.0; sheen = 0.20; }
  else if (metal) { c *= 0.85 + 0.3 * D.r; sp = 1.5; po = 34.0; }
  else if (k > 12.5 && k < 13.5) { c *= 0.70 + 0.58 * D.r; N = grain(N, D.r * 0.0016); sp = 0.20; po = 18.0; }
  else if (k > 13.5 && k < 14.5) c *= 0.74 + 0.56 * D.a;
  else if (k > 16.5 && k < 17.5) { sp = 0.35; po = 90.0; }
  float hot = smoothstep(1.02, 1.3, max(c.r, max(c.g, c.b))), nl = dot(N, uL); vec4 q = uLM * vec4(vW + N * 0.0060 + uL * 0.0080, 1.0); q.xyz = q.xyz * 0.5 + 0.5;
  float sh = shade(q.xyz); vec3 hv = normalize(uL + V);
  vec3 o = (c * (1.0 - hot * 0.6) * clamp((nl + wrap) / (1.0 + wrap), 0.0, 1.0) + sss * smoothstep(-0.45, 0.15, nl) * smoothstep(0.7, 0.05, nl) + mix(vec3(1.0), c * 1.8, metal ? 0.85 : 0.0) * pow(max(dot(N, hv), 1e-4), po) * sp * (po + 8.0) * 0.0125 * clamp(nl * 5.0, 0.0, 1.0)) * uC * sh;
  float fr = 1.0 - clamp(dot(N, V), 0.0, 1.0); o += c * sheen * fr * fr * uC * sh * clamp(nl + 0.3, 0.0, 1.0); o += (vec3(1.0, 0.86, 0.74) * 0.03 + c * 0.10) * fr * fr * fr * uW * (0.4 + 0.6 * smoothstep(-0.2, 0.6, N.y)); o += c * hot * uW;
  gl_FragColor = vec4(clamp(o, 0.0, 6.0), uW);
}`;
const VOID = 'varying vec2 vIn; void main(){ if (max(abs(vIn.x), abs(vIn.y)) > 1.0) discard; gl_FragColor = vec4(0.0); }'; // hides what lies behind, or gives its depth to a lamp
const QUAD = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
const ADD = 'varying vec2 vUv; uniform sampler2D tC; void main(){ vec4 c = texture2D(tC, vUv); if (!(dot(c, c) < 1e9)) c = vec4(0.0); gl_FragColor = c; }';
// development of the picture: behind the bust, a garden far out of focus in the colour of the person ; a small halo around what shines, a soft curve, then straight colour and coverage
const DEVELOP = (W, H) => /* glsl */`varying vec2 vUv; uniform sampler2D tC; uniform vec3 uHi, uLo; uniform float uSeed;
vec3 back(vec2 p){ float l = smoothstep(1.25, 0.0, distance(p, vec2(0.22, 0.80))); vec3 c = mix(uLo, uHi, l * 0.92 + 0.06); for (int i = 0; i < 9; i++) { float f = float(i) + uSeed; vec2 q = vec2(fract(f * 0.7549), fract(f * 0.5698 + 0.2)); float r = 0.06 + 0.10 * fract(f * 0.381), d = distance(p, q); c = mix(c, i % 3 == 0 ? uLo * 0.9 : uHi * 1.12, smoothstep(r, r * 0.45, d) * 0.16); } return c * (1.0 - 0.28 * smoothstep(0.35, 0.95, distance(p, vec2(0.45, 0.58)))); }
void main(){ vec4 c = texture2D(tC, vUv); vec2 px = vec2(1.0 / ${W}.0, 1.0 / ${H}.0), t0 = floor(vUv * vec2(${COLS}.0, ${ROWS}.0)); vec3 g = vec3(0.0);
  for (int i = 0; i < 32; i++) { float r = sqrt((float(i) + 0.5) / 32.0) * 20.0, a = float(i) * 2.39996; vec2 u = vUv + vec2(cos(a), sin(a)) * r * px; if (floor(u * vec2(${COLS}.0, ${ROWS}.0)) != t0) continue; vec3 s = texture2D(tC, u).rgb; g += s * smoothstep(1.6, 2.8, max(s.r, max(s.g, s.b))) * exp(-r * 0.12); }
  float a = clamp(c.a, 0.0, 1.0); vec3 o = c.rgb / max(a, 1e-3) + min(g * 0.05, vec3(0.4)); o = mix(vec3(dot(o, vec3(0.3, 0.59, 0.11))), o, 1.03); o = max(o, 0.0); o = o * o * 0.18 + o * 0.92; o = mix(o, 1.0 - 0.35 * exp(-(o - 0.65) / 0.35), step(0.65, o));
  if (t0.x < 0.5 && t0.y > 0.5) { o = mix(back(fract(vUv * vec2(${COLS}.0, ${ROWS}.0))), o, a); a = 1.0; }
  o = clamp(o, 0.0, 1.0); o = mix(o * 12.92, 1.055 * pow(max(o, vec3(0.0031308)), vec3(1.0 / 2.4)) - 0.055, step(0.0031308, o)); gl_FragColor = vec4(o, a); }`;

let kit = null;
/** what every photograph shares: targets, camera, materials */
function studio() {
  if (kit) return kit; const S = { low: 256, medium: 320 }[app()?.quality] || 384, W = S * COLS, H = S * ROWS, T = (w, h, o) => new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthBuffer: false, ...o });
  const shadow = T(640, 640, { type: THREE.UnsignedByteType, depthBuffer: true, depthTexture: new THREE.DepthTexture(640, 640) }), one = T(W, H, { depthBuffer: true }), sum = T(W, H), out = T(W, H, { type: THREE.UnsignedByteType });
  const cam = new THREE.PerspectiveCamera(13, 1, 1, 8), sun = new THREE.OrthographicCamera(-0.46, 0.46, 0.46, -0.46, 0.5, 6), U = { tS: { value: shadow.depthTexture }, tN: { value: noiseTile() }, uLM: { value: new THREE.Matrix4() }, uL: { value: V3(0, 1, 0) }, uC: { value: new THREE.Color() }, uEye: { value: cam.position }, uW: { value: 1 / LAMPS.length }, uJit: { value: new THREE.Vector2() } };
  const all = [], own = m => { all.push(m); return m; }, mat = (tile, part, hide) => own(new THREE.ShaderMaterial({ uniforms: { ...U, uTile: { value: tile }, uPart: { value: part } }, vertexShader: VERT, fragmentShader: hide ? VOID : FRAG, side: THREE.DoubleSide, toneMapped: false })), tile = i => new THREE.Vector4((i % COLS * 2 + 1) / COLS - 1, 1 - ((i / COLS | 0) * 2 + 1) / ROWS, 1 / COLS, 1 / ROWS);
  const tri = new THREE.Mesh(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)).setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 2, 0, 0, 2], 2))), flat = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); tri.frustumCulled = false;
  const pass = (f, t, blend, more = {}) => own(new THREE.ShaderMaterial({ uniforms: { tC: { value: t.texture }, ...more }, vertexShader: QUAD, fragmentShader: f, depthTest: false, depthWrite: false, toneMapped: false, ...(blend ? { blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneFactor, transparent: true } : { blending: THREE.NoBlending }) }));
  return kit = { S, W, H, shadow, one, sum, out, cam, sun, U, tri, flat, tile, body: mat(tile(0), 0, 0), hides: [1, 2, 3, 4, 5].map(i => mat(tile(i), 0, 1)), heads: [1, 2, 3, 4, 5].map(i => mat(tile(i), 1, 0)), cast: mat(new THREE.Vector4(0, 0, 1, 1), -2, 1), add: pass(ADD, one, true), dev: pass(DEVELOP(W, H), sum, false, { uHi: { value: new THREE.Color() }, uLo: { value: new THREE.Color() }, uSeed: { value: 0 } }), free() { for (const t of [shadow, one, sum, out]) { t.depthTexture?.dispose(); t.dispose(); } for (const m of all) m.dispose(); tri.geometry.dispose(); kit = null; } };
}

// ---------- the pose ----------
const TURN = -0.50, HEADS = 0.36, MOOD = { calm: { smile: 0.62, glad: 0.24, shut: 0.06 }, talk: { shut: 0.04, smile: 0.35, open: 0.62, up: 0.2 }, blink: { smile: 0.62, glad: 0.22, shut: 1 }, joy: { smile: 1.15, glad: 0.85, open: 0.46, up: 0.55 }, ask: { smile: 0.05, open: 0.16, up: 0.45, one: 1, wide: 0.35 } }; // the shoulders turn away, the face comes back to the reader
function pose(p, mood) {
  const J = p.joints; for (const n in J) { J[n].rotation.set(0, 0, 0); J[n].scale.setScalar(1); if (J[n].userData.r) J[n].position.copy(J[n].userData.r); } p.position.set(0, 0, 0); p.rotation.set(0, TURN, 0); J.root.parent.scale.setScalar(1); p.userData.skin.onBeforeRender = () => {}; p.userData.skin.frustumCulled = false;
  for (const n of ['L', 'R']) { const k = n === 'L' ? 1 : -1; J['arm' + n].rotation.set(-0.06, 0, 0.05 * k); J['tool' + n].scale.setScalar(1e-4); }
  J.cape.rotation.set(0.03, 0, 0); J.head.rotation.set(-0.015, HEADS, -0.045, 'YXZ'); mimic(J, { ...MOOD[mood], x: 0.29, y: 0.03 }); p.updateMatrixWorld(true); return p;
}

/** leaves until a promise is kept, and comes back with what it brings */
function* kept(p) { let v; yield p.then(x => { v = x; }); return v; }
/** a picture as an address: the browser writes it beside the page */
const sent = c => new Promise(ok => c.toBlob(b => { if (!b) return ok(null); const f = new FileReader(); f.onload = () => ok(f.result); f.onerror = () => ok(null); f.readAsDataURL(b); }, 'image/webp', 0.9));

/** Takes the pictures of one character, one lamp at each step: a work (see works.js), which leaves with a promise where the graphics card has something to finish first. Its value: six data addresses, in the order of FRAMES. */
export function* photograph(role, r) {
  const K = studio(), { S, W, H } = K, scene = new THREE.Scene(), dark = new THREE.Scene(), P = [], twin = (p, m, s) => { const q = p.userData.skin, t = new THREE.SkinnedMesh(q.geometry, m); t.bind(q.skeleton, q.bindMatrix); t.frustumCulled = false; t.position.copy(p.position); t.rotation.copy(p.rotation); s.add(t); return t; };
  if (!met(role) && sewn) yield* sewn(role, { lantern: true }); for (const m of FRAMES.slice(1)) { P.push(pose(sitter(role), m)); yield; }
  // the bones live in their own small tree: the meshes only borrow them
  const bones = new THREE.Group(); for (const p of P) bones.add(p); bones.updateMatrixWorld(true); const [cy, ch, hi, lo] = SHOT[role]; K.cam.position.set(0, cy + 0.045, ch / 2 / Math.tan(K.cam.fov * Math.PI / 360)); K.cam.lookAt(0, cy, 0); K.cam.updateMatrixWorld(); K.dev.uniforms.uHi.value.set(hi); K.dev.uniforms.uLo.value.set(lo); K.dev.uniforms.uSeed.value = ROLES.indexOf(role) * 3.1;
  twin(P[0], K.body, scene); P.forEach((p, i) => { twin(P[0], K.hides[i], scene).renderOrder = 1; twin(p, K.heads[i], scene).renderOrder = 2; }); twin(P[0], K.cast, dark); yield;
  // the shaders first: all asked for at once, and nobody waits for them
  if (!K.made) { const t = r.getRenderTarget(), L = new Set(), ask = (o, c, to) => { r.setRenderTarget(to); try { for (const m of r.compile(o, c)) L.add(m); } finally { r.setRenderTarget(t); } }; for (const [m, to] of [[K.add, K.sum], [K.dev, K.out]]) { K.tri.material = m; ask(K.tri, K.flat, to); } yield; ask(dark, K.sun, K.shadow); ask(scene, K.cam, K.one); yield made(r, L); K.made = true; }
  const lane = new Lane(r);
  const old = new THREE.Color(), draw = f => { const t = r.getRenderTarget(), a = r.getClearAlpha(), au = r.autoClear, sa = r.shadowMap.autoUpdate; r.getClearColor(old); r.setClearColor(0, 0); r.shadowMap.autoUpdate = false; r.autoClear = false; try { f(); } finally { r.setRenderTarget(t); r.setClearColor(old, a); r.autoClear = au; r.shadowMap.autoUpdate = sa; } }, quad = (m, to) => { K.tri.material = m; r.setRenderTarget(to); r.render(K.tri, K.flat); };
  for (let i = 0; i < LAMPS.length; i++) {
    draw(() => {
      const L = LAMPS[i], U = K.U; K.sun.position.copy(L.d).multiplyScalar(3).add(V3(0, 1.36, 0)); K.sun.up.set(0, Math.abs(L.d.y) > 0.98 ? 0 : 1, Math.abs(L.d.y) > 0.98 ? 1 : 0); K.sun.lookAt(0, 1.36, 0); K.sun.updateMatrixWorld(); U.uLM.value.multiplyMatrices(K.sun.projectionMatrix, K.sun.matrixWorldInverse); U.uL.value.copy(L.d); U.uC.value.copy(L.c);
      U.uJit.value.set(0, 0); r.setRenderTarget(K.shadow); r.clear(); r.render(dark, K.sun); U.uJit.value.set(((i * 0.754877 + 0.5) % 1 - 0.5) * 2 / S, ((i * 0.569840 + 0.5) % 1 - 0.5) * 2 / S);
      r.setRenderTarget(K.one); r.clear(); r.render(scene, K.cam); if (!i) { r.setRenderTarget(K.sum); r.clear(); } quad(K.add, K.sum);
    }); yield* lane.pass();
  }
  draw(() => { r.setRenderTarget(K.out); r.clear(); quad(K.dev, K.out); }); const px = new Uint8Array(W * H * 4); let bad = false; yield r.readRenderTargetPixelsAsync(K.out, 0, 0, W, H, px).catch(() => { bad = true; });
  for (const p of P) p.userData.skin.skeleton.dispose(); if (bad) return null;
  { const o = ((H - 1 - (S >> 1)) * W + S + (S >> 1)) * 4; if (px[o + 3] < 200) return null; } // the middle of a face is never empty
  const c = document.createElement('canvas'), x = c.getContext('2d'), L = []; c.width = c.height = S; for (let n = 0; n < FRAMES.length; n++) { const im = x.createImageData(S, S), ox = n % COLS * S, oy = H - 1 - (n / COLS | 0) * S; for (let j = 0; j < S; j++) { const o = ((oy - j) * W + ox) * 4; im.data.set(px.subarray(o, o + S * 4), j * S * 4); } x.putImageData(im, 0, 0); L.push(sent(c)); yield; } const all = yield* kept(Promise.all(L)); return all.every(Boolean) ? all : null;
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
  timer = 0; if (dead || job?.held || !job && !wish.length) return; const g = app(), r = g?.renderer; if (!r || !g.clock || document.hidden) return later(300); /* not before the first living picture */
  if (!job && !able(r)) { dead = true; return; } if (r.getContext().isContextLost()) { if (job) wish.push(job.role); job = null; kit?.free(); return later(1500); } if (!calm(g)) return later(400);
  // only faces that are already in the world or that somebody asked for: building the others now would be work for nothing
  let at = wish.length - 1; if (!job) { while (at >= 0 && !met(wish[at]) && !asked.has(wish[at])) at--; if (at < 0) return later(1500); }
  const rush = awaited(), t0 = performance.now(), room = (rush ? 9 : 2) + Math.min(40, Math.max(0, t0 - due - 50) * 0.3); let s; // a slow device shows few pictures a second: more work fits between two of them
  try { if (!job) { const [role] = wish.splice(at, 1); job = { role, g: photograph(role, r) }; } do s = job.g.next(); while (!s.done && !s.value && performance.now() - t0 < room); } catch (e) { return spoiled(e); }
  if (s.value && !s.done) { const j = job; j.held = true; s.value.then(() => { j.held = false; if (job === j) later(0); }, spoiled); return; } if (!s.done) return later(rush ? 4 : 28);
  const { role } = job; job = null; shown(role, s.value);
}
/** this browser can show what the card has drawn, and draws finely enough */
const able = r => trusted() && (r.extensions?.has?.('EXT_color_buffer_float') || r.extensions?.has?.('EXT_color_buffer_half_float')) && !/[?&]nr\b/.test(location.search);
const spoiled = e => { console.warn('portraits: the drawings stay.', e?.message || e); dead = true; job = null; kit?.free(); };
/** the pictures take the place of the drawing once the browser has read them */
const shown = (role, L) => { if (!L) { dead = true; kit?.free(); return; } const swap = hang?.(role, L), two = L.slice(0, 2); return Promise.all(two.map(u => { const im = new Image(); im.src = u; return im.decode(); })).then(() => { got.set(role, two); swap?.(); }, () => { dead = true; }).finally(() => { if (wish.length) later(60); else if (!job) kit?.free(); }); };
const later = ms => { if (!timer && !dead) { due = performance.now() + ms; timer = setTimeout(tick, ms); } };
casting.on = first;
export const faces = {
  has: role => got.has(role), /** addresses of the bust and of the calm face */ pics: role => got.get(role) || [],
  /** asks for a face as soon as possible. false: there will never be one */
  want(role) { if (dead || !ROLES.includes(role)) return false; if (!got.has(role)) { asked.add(role); first(role); if (timer) { clearTimeout(timer); timer = 0; } later(0); } return true; },
  start(fn) { hang = fn; first('nova'); later(900); },
  /** the same as a work of the start (works.js), behind the still picture: the first who speaks has a face from the first word */
  *work(role) {
    const r = app()?.renderer; if (dead || got.has(role) || !ROLES.includes(role) || !r || !able(r)) return; while (job) { yield new Promise(ok => setTimeout(ok, 30)); if (dead || got.has(role)) return; }
    const i = wish.indexOf(role), me = job = { role, held: true }; if (i >= 0) wish.splice(i, 1); let L = null; try { L = yield* photograph(role, r); } catch (e) { return spoiled(e); } if (job !== me) return; job = null;
    if (r.getContext().isContextLost()) { wish.push(role); kit?.free(); return later(1500); } yield shown(role, L);
  },
};
export { ROLES };
