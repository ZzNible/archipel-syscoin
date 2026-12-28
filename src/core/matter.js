// Matter: rock, meadow, sand, slabs, brick, planks... painted once by the graphics card when the game starts, then only read.
// Each layer is a square that repeats without a seam. It gives a relief, a colour and a roughness; the slope and the shade in its hollows are measured from the relief.
//   layer: { tile: metres covered by the square, relief: metres between its lowest and highest point, rough: [in the hollows, on the tops], far: its mean colour (light, not sRGB), glsl }
//   glsl:  void layer(vec2 p, out float h, out vec3 c)   p: 0..1 on the square ; h: height 0..1 ; c: colour as the eye sees it (sRGB)
//          with the helpers of render_bake.js: gn(p*N, N, seed), fbmT(p*N, N, seed, octaves), cells(p*N, N, seed), h3(vec3) ; N whole, so that the square repeats
// In a shader: put MATTER_GLSL before main(), give the uniforms of `matter`, then  Mat m = mat(M_brick, metres/TILE_brick)  or matTri(...) on a cliff. A material gets a picture sharp at two metres and calm at two hundred.
import * as THREE from 'three';
import { HASH } from './render_bake.js';
import { current } from './quality.js';
import { Easel } from './easel.js';
import { drain } from './works.js';
import { LAND } from './matter_land.js';
import { BUILT } from './matter_built.js';
import { leafKit, paintLeaves } from './foliage.js';

export const LAYERS = { ...LAND, ...BUILT }, KEYS = Object.keys(LAYERS), LAYER = Object.fromEntries(KEYS.map((k, i) => [k, i]));
/** the two stacks of pictures: A = colour (square root) and height, B = slope, roughness and shade of the hollows. F = the colour of each matter seen from very far */
const plain = f => { const t = new THREE.DataArrayTexture(new Uint8Array(KEYS.flatMap(k => f(LAYERS[k]).map(v => Math.round(v * 255)))), 1, 1, KEYS.length); t.needsUpdate = true; return t; }; // before the painting: each matter in its own colour, smooth
export const matter = { uMA: { value: plain(l => [...l.far.map(Math.sqrt), 0.5]) }, uMB: { value: plain(l => [0.5, 0.5, (l.rough[0] + l.rough[1]) / 2, 1]) }, uMF: { value: KEYS.map(k => new THREE.Vector3(...LAYERS[k].far)) } };

/** what every layer may use, on top of the noises of render_bake.js */
const HELP = `
float sat(float x){ return clamp(x, 0.0, 1.0); }
// noises whose two axes repeat at their own pace: fibres, beds, streaks of rain
float gnV(vec2 p, vec2 P, float s){ vec2 i = floor(p), f = p - i, u = f*f*(3.0 - 2.0*f); float g[4]; for (int k = 0; k < 4; k++) { vec2 o = vec2(float(k&1), float(k>>1)); float a = h3(vec3(mod(i + o, P), s)).x*6.2831853; g[k] = dot(vec2(cos(a), sin(a)), f - o); } return mix(mix(g[0], g[1], u.x), mix(g[2], g[3], u.x), u.y)*1.5; }
float fbmV(vec2 p, vec2 P, float s, int n){ float a = 0.5, v = 0.0; for (int i = 0; i < n; i++) { v += a*gnV(p, P, s + float(i)); p *= 2.0; P *= 2.0; a *= 0.5; } return v; }
vec2 cellsV(vec2 p, vec2 P, float s){ vec2 i = floor(p), f = p - i; float a = 9.0, b = 9.0; for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 o = vec2(x, y), c = o + h3(vec3(mod(i + o, P), s)).xy*0.86 + 0.07 - f; float d = dot(c, c); if (d < a) { b = a; a = d; } else if (d < b) b = d; } return sqrt(vec2(a, b)); }
// courses of blocks: N rows of unequal height (jit: how unequal), each cut into M0..M0+M1 blocks. x, y: distance to the nearest joint, in squares ; z: which row ; w: which block
vec4 course(vec2 w, float N, float jit, float M0, float M1, float s){ float y = w.y*N, i0 = floor(y), lo = -9.0, hi = i0 + 9.0, id = 0.0; lo = i0 - 9.0; for (int k = -1; k <= 2; k++) { float i = i0 + float(k), b = i + (h3(vec3(mod(i, N), s, 1.0)).x - 0.5)*jit; if (b <= y && b > lo) { lo = b; id = mod(i, N); } if (b > y && b < hi) hi = b; }
  vec3 q = h3(vec3(id, s, 2.0)); float M = M0 + floor(q.y*(M1 + 0.99)), x = w.x*M + q.z*M, j0 = floor(x), l = j0 - 9.0, r = j0 + 9.0, jd = 0.0; for (int k = -1; k <= 2; k++) { float j = j0 + float(k), b = j + (h3(vec3(mod(j, M), id, s + 9.0)).x - 0.5)*0.6; if (b <= x && b > l) { l = b; jd = mod(j, M); } if (b > x && b < r) r = b; } return vec4(min(x - l, r - x)/M, min(y - lo, hi - y)/N, id, jd); }
// round stones strewn on a grid of N: x = height of the dome (0 between them), yz = two numbers of the stone. fill: share of the grid that holds one
vec4 stones(vec2 p, float N, float s, float fill){ vec2 q = p*N, i = floor(q), f = q - i; vec4 o = vec4(0.0); for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 d = vec2(x, y), k = wrap(i + d, N); vec3 a = h3(vec3(k, s)), b = h3(vec3(k, s + 1.0)); if (a.z > fill) continue; vec2 m = f - d - 0.2 - a.xy*0.6; float g = b.x*6.2831853, R = 0.24 + 0.26*b.y; m = vec2(m.x*cos(g) + m.y*sin(g), (m.y*cos(g) - m.x*sin(g))*1.35); float e = 1.0 - length(m)/R + 0.10*sin(atan(m.y, m.x)*3.0 + b.z*9.0); if (e > 0.0) { float z = sqrt(min(1.0, e*1.7))*(0.6 + 0.4*b.y); if (z > o.x) o = vec4(z, b.z, fract(b.x*7.7), 0.0); } } return o; }
`;
const PAINT = l => `${HASH}${HELP} varying vec2 vUv;
${l.glsl}
void main(){ float h; vec3 c; layer(vUv, h, c); c = clamp(c, 0.0, 1.0); c = pow(c, vec3(1.1)); /* what the eye sees, to the square root of the light */ gl_FragColor = vec4(c, clamp(h, 0.0, 1.0)); }`;
// the slope comes from the neighbours, the shade from how much higher the surroundings are, near and less near
const SLOPE = `varying vec2 vUv; uniform highp sampler2DArray tA; uniform float uL, uPx, uK; uniform vec2 uR; float H(vec2 o){ return texture(tA, vec3(vUv + o*uPx, uL)).a; }
  void main(){ vec2 g = vec2(H(vec2(1,0)) - H(vec2(-1,0)), H(vec2(0,1)) - H(vec2(0,-1)))*0.5*uK; float s = 0.0, h = H(vec2(0));
  for (int i = 0; i < 16; i++) { float a = float(i)*2.39996, d = 1.5 + float(i)*1.5; s += max(0.0, H(vec2(cos(a), sin(a))*d) - h)*uK/d; }
  gl_FragColor = vec4(-g/sqrt(1.0 + dot(g, g))*0.5 + 0.5, clamp(mix(uR.x, uR.y, h), 0.03, 1.0), 1.0/(1.0 + s*0.32)); }`;

let size = 0, lean = 0; const slant = n => n >= 512 ? 6 : n >= 384 ? 3 : 1; // how many readings on a surface seen at a slant
/** the layers that are painted in the stacks in use; the others are plain there, in their own colour */
const there = new Set();
/** some of these layers are not painted yet, or the level in use wants finer squares than those that are there. A level that falls in the middle of a lesson paints nothing; robots never look */
export const lacksMatter = (keys = KEYS) => !current().blind && (keys.length > 0 && size < (current().matter || 512) || keys.some(k => !there.has(k)));
/** the brushes for what is lacking: one for each matter, one for all the slopes. Stacks that are fine enough receive the layers they lack; others give way to new ones, where all that they had is painted again */
export function matterKit(E, keys = KEYS) {
  const n = current().matter || 512, more = size >= n, L = KEYS.map((k, i) => i).filter(i => more ? !there.has(KEYS[i]) && keys.includes(KEYS[i]) : there.has(KEYS[i]) || keys.includes(KEYS[i])), full = KEYS.every((k, i) => there.has(k) || L.includes(i));
  const u = { tA: { value: null }, uL: { value: 0 }, uPx: { value: 1 }, uK: { value: 1 }, uR: { value: new THREE.Vector2() } }, paint = L.map(i => E.brush(PAINT(LAYERS[KEYS[i]]))), slope = E.brush(SLOPE, u), mean = full ? E.brush(`varying vec2 vUv; uniform highp sampler2DArray tA; void main(){ gl_FragColor = textureLod(tA, vec3(0.5, 0.5, floor(vUv.x*${KEYS.length}.0)), 12.0); }`, { tA: u.tA }) : null; return { n: more ? size : n, more, L, u, paint, slope, mean, all: [...paint, slope, ...mean ? [mean] : []] };
}
/** a layer without a painting: one plain colour, one plain roughness */
function smooth(r, A, B, i) { const l = LAYERS[KEYS[i]], g = r.getContext(), old = r.getRenderTarget(); r.state.buffers.color.setMask(true); for (const [t, c] of [[A, [...l.far.map(Math.sqrt), 0.5]], [B, [0.5, 0.5, (l.rough[0] + l.rough[1]) / 2, 1]]]) { r.initRenderTarget(t); r.setRenderTarget(t, i); g.clearBufferfv(g.COLOR, 0, c); } r.setRenderTarget(old); }
/** new stacks take the place of the old ones together, once their last layer is finished */
export function* paintMatter(E, K) {
  const { n, u, L, more } = K, stack = () => { const t = new THREE.WebGLArrayRenderTarget(n, n, KEYS.length, { depthBuffer: false }); Object.assign(t.texture, { minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, anisotropy: slant(n) }); return t; }, A = more ? matter.uMA.rt : stack(), B = more ? matter.uMB.rt : stack(), end = L.at(-1); let kept = more;
  try {
    if (!more) for (let i = 0; i < KEYS.length; i++) if (!L.includes(i)) smooth(E.r, A, B, i);
    for (let j = 0; j < L.length; j++) yield* E.paint(K.paint[j], A, { at: L[j], last: L[j] === end });
    u.tA.value = A.texture; u.uPx.value = 1 / n; for (const i of L) { const l = LAYERS[KEYS[i]]; u.uL.value = i; u.uK.value = l.relief / l.tile * n; u.uR.value.set(...l.rough); yield* E.paint(K.slope, B, { at: i, last: i === end, load: 0.2 }); }
    if (!more) { for (const [v, t] of [[matter.uMA, A], [matter.uMB, B]]) { v.rt?.dispose(); v.rt = t; v.value = t.texture; } kept = true; size = n; lean = slant(n); there.clear(); } for (const i of L) there.add(KEYS[i]); if (K.mean) yield* weigh(E, K.mean);
  } finally { for (const m of K.all) m.dispose(); if (!kept) { A.dispose(); B.dispose(); } }
}
/** kept when the mean colour of every matter has been read back. Nobody has to wait for it: until then the colours are those of `far` in LAYERS, measured once and nearly the same */
export let known = Promise.resolve();
function* weigh(E, m) {
  const r = E.r, t = new THREE.WebGLRenderTarget(KEYS.length, 1, { depthBuffer: false }), px = new Uint8Array(KEYS.length * 4); yield* E.paint(m, t, { last: false, load: 0 });
  known = r.readRenderTargetPixelsAsync(t, 0, 0, KEYS.length, 1, px).then(() => KEYS.forEach((k, i) => matter.uMF.value[i].set(...[0, 1, 2].map(c => Math.max(0.01, (px[i * 4 + c] / 255) ** 2)))), () => { /* the card is gone: the colours of the last painting stay */ }).then(() => t.dispose());
}
/** the only thing a lighter level changes in pictures that are already there: fewer readings on what is seen at a slant */
export function easeMatter(r) { const k = slant(current().matter || 512); if (!size || lean === k) return; const e = r.extensions.get('EXT_texture_filter_anisotropic'), g = r.getContext(); lean = k; if (e) for (const u of [matter.uMA, matter.uMB]) { const t = r.properties.get(u.value).__webglTexture; if (t) { r.state.bindTexture(g.TEXTURE_2D_ARRAY, t); g.texParameterf(g.TEXTURE_2D_ARRAY, e.TEXTURE_MAX_ANISOTROPY_EXT, k); } } }
/** paints every matter and every leaf at once, and the page waits: only for a graphics card that has forgotten them (again). Everybody else uses painting() in paint.js */
export function bakeMatter(renderer, again = false) { if (current().blind || !again && !lacksMatter()) return; if (again) { size = 0; there.clear(); } const E = new Easel(renderer), K = matterKit(E), L = leafKit(E); E.ask([...K.all, ...L.all]); drain(paintMatter(E, K)); drain(paintLeaves(E, L)); E.free(); }

/** names of the layers, and how to read them */
export const MATTER_GLSL = `
uniform highp sampler2DArray uMA, uMB; uniform vec3 uMF[${KEYS.length}];
${KEYS.map((k, i) => `const float M_${k} = ${i}.0, TILE_${k} = ${LAYERS[k].tile.toFixed(3)}, RELIEF_${k} = ${LAYERS[k].relief.toFixed(4)};`).join('\n')}
// c colour of the light ; n slope along the two axes of the square ; r roughness ; o shade of the hollows ; h height
struct Mat { vec3 c; vec2 n; float r, o, h; };
Mat mat(float L, vec2 uv){ vec4 a = texture(uMA, vec3(uv, L)), b = texture(uMB, vec3(uv, L)); return Mat(a.rgb*a.rgb, b.xy*2.0 - 1.0, b.z, b.w, a.a); }
/** the same with the size of a pixel on the square given: may be called inside a branch */
Mat matG(float L, vec2 uv, vec2 dx, vec2 dy){ vec4 a = textureGrad(uMA, vec3(uv, L), dx, dy), b = textureGrad(uMB, vec3(uv, L), dx, dy); return Mat(a.rgb*a.rgb, b.xy*2.0 - 1.0, b.z, b.w, a.a); }
/** the colour a matter takes when it is seen from very far: divide by it to keep only the detail */
vec3 matFar(float L){ return uMF[int(L + 0.5)]; }
Mat matMix(Mat a, Mat b, float k){ return Mat(mix(a.c, b.c, k), mix(a.n, b.n, k), mix(a.r, b.r, k), mix(a.o, b.o, k), mix(a.h, b.h, k)); }
/** two matters meet like in nature: the higher one shows first (k 0..1, soft: width of the passage) */
float matEdge(float ha, float hb, float k, float soft){ float a = ha + (1.0 - k)*1.6, b = hb + k*1.6; return smoothstep(-soft, soft, b - a); }
/** a wide ground without a visible repeat: two readings, the second one turned and moved, exchanged by a slow noise q (0..1) */
Mat matFree(float L, vec2 uv, float q){ vec2 w = mat2(0.8253, 0.5646, -0.5646, 0.8253)*uv*0.93 + vec2(0.37, 0.61); Mat a = mat(L, uv), b = mat(L, w); b.n = mat2(0.8253, -0.5646, 0.5646, 0.8253)*b.n; return matMix(a, b, smoothstep(0.35, 0.65, q + (b.h - a.h)*0.25)); }
/** on a cliff: read along the three axes of the world. n: normal of the ground ; gives the new normal in \`nn\` */
Mat matTri(float L, vec3 p, vec3 n, out vec3 nn){ vec3 w = pow(abs(n), vec3(5.0)); w /= w.x + w.y + w.z; Mat x = mat(L, p.zy), y = mat(L, p.xz), z = mat(L, p.xy); Mat m = Mat(x.c*w.x + y.c*w.y + z.c*w.z, vec2(0.0), x.r*w.x + y.r*w.y + z.r*w.z, x.o*w.x + y.o*w.y + z.o*w.z, x.h*w.x + y.h*w.y + z.h*w.z); nn = normalize(n + vec3(0.0, x.n.y, x.n.x)*w.x + vec3(y.n.x, 0.0, y.n.y)*w.y + vec3(z.n.x, z.n.y, 0.0)*w.z); return m; }
`;
