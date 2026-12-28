// What the graphics card has to know before the player looks: shaders, buffers, textures. Everything is sent ahead, a little at a time, and the page never stands there waiting for an answer.
//   ask(app, root)        as soon as an island, a boat... is made, shown or not: its shaders are asked for, just as it will be drawn (through the lens, in the water, in the shadows). A promise, kept when they are made
//   settling(app, root)   a work (works.js): asks, sends, waits, then draws each kind of thing under root once where nobody sees it. When it is over, showing root costs no more than any other picture
//   settling(app)         the same for what the coming picture shows, then that picture itself, behind whatever covers it: the first one the player sees is as fast as the tenth
//   settling(…, true)     for the very first picture: nothing that it does not show. What stays hidden for now comes later: settling(app, thing) for each thing, lenses(app) for the passes of the lens
//   settle(app, root)     that work played by itself: a promise
//   change(app, done)     another level of quality, maybe in the middle of a lesson
import * as THREE from 'three';
import { drained, Lane, made, play } from './easel.js';
import { current, rewrite } from './quality.js';
import { followNow } from './surface.js';
import { Lamps, track } from './lamps.js';

const now = () => performance.now(), PIECE = 5; // milliseconds: how long a piece of this work should last
const gone = app => app.noRender || app.lost || app.renderer.getContext().isContextLost();
/** somebody looks at pictures that follow each other: the card gets very little at a time, so that none of them has to wait */
const live = app => !!app.clock && !app.waiting;
/** how many shaders may be in the making at the same time: as many as one likes while the first picture is awaited, very few once it is there. Without this extension the card makes them one after the other, and the next picture waits behind them all */
const room = app => app.robot || !app.works?.single ? Infinity : app.renderer.extensions.has('KHR_parallel_shader_compile') ? live(app) ? 2 : 4 : 1;

// ---------- the same conditions as in a picture ----------
/** where a try is drawn: some points wide, but of the same nature as the picture of the lens (0), the one in the water (1) and a shadow map (2). The card prepares itself for one nature of picture, not for one size. Without a lens the picture goes straight to the page: isXRRenderTarget is how the engine is told to write its shaders for that */
const small = {}; const place = (app, to) => {
  const q = current(), n = q.msaa, T = (o, d) => new THREE.WebGLRenderTarget(16, 16, { depthTexture: d ? new THREE.DepthTexture(16, 16, THREE.UnsignedIntType) : null, ...o });
  if (to === 0) return app.post.on && q.post ? small['lens' + n] ||= T({ type: THREE.HalfFloatType, samples: n }, true) : small.page ||= Object.assign(T({ samples: 4, colorSpace: app.renderer.outputColorSpace, internalFormat: 'RGBA8' }), { isXRRenderTarget: true });
  return to === 1 ? small.water ||= T({ type: THREE.HalfFloatType }) : small.shade ||= T({}, true);
};
/** go(renderer) with the number of lights and the place to draw of a real picture: both are written in the shaders */
function aimed(app, go, to = 0) { const r = app.renderer, old = r.getRenderTarget(); (app.lamps ||= new Lamps(app.scene)).level(); app.env.lights(); r.setRenderTarget(place(app, to)); try { return go(r); } finally { r.setRenderTarget(old); } }

// ---------- what there is to draw ----------
/** what makes the shader of a thing, besides its material */
const shape = o => { const g = o.geometry, a = g?.attributes || {}, m = g?.morphAttributes || {}; return [o.isInstancedMesh, o.instanceColor, o.morphTexture, o.isBatchedMesh, o._colorsTexture, o.isSkinnedMesh, a.normal, a.tangent, a.uv, a.color?.itemSize === 4, m.position].map(x => x ? 1 : 0).join('') + o.type[0]; };
/** in a shadow map the engine draws with a material of its own, turned inside out. This one has the same shader, and keeps it alive */
const SIDE = { [THREE.FrontSide]: THREE.BackSide, [THREE.BackSide]: THREE.FrontSide, [THREE.DoubleSide]: THREE.DoubleSide }, casts = new Map();
function shade(o, m) { const side = m.shadowSide ?? SIDE[m.side], cut = m.alphaToCoverage ? 0.5 : m.alphaTest, k = [side, cut > 0, !!m.map, !!m.alphaMap, m.wireframe].join(); let d = o.customDepthMaterial; if (!d) { d = casts.get(k); if (!d) casts.set(k, d = new THREE.MeshDepthMaterial()); } d.side = side; d.alphaTest = cut; d.map = m.map; d.alphaMap = m.alphaMap; d.wireframe = m.wireframe; return d; }
/** a thing alone, in full sight, with this material */
const as = (o, m, more) => Object.create(o, { material: { value: m }, children: { value: [] }, visible: { value: true }, frustumCulled: { value: false }, ...more });
/** all: every thing under root ; kinds: one of each sort for each place, { o, m, to, key }. Lamps are counted on the way */
function look(app, root, hidden) {
  const all = [], kinds = new Map(), cast = app.env.key.castShadow, add = (o, m, to) => { const key = m.uuid + shape(o) + to; if (!kinds.has(key)) kinds.set(key, { o, m, to, key }); };
  root[hidden ? 'traverse' : 'traverseVisible'](o => { if (o.isPointLight) track(o); if (!(o.isMesh || o.isPoints || o.isLine || o.isSprite) || !o.material || !hidden && o.isInstancedMesh && !o.count) return; all.push(o); for (const m of [o.material].flat()) if (m?.isMaterial) { add(o, m, 0); if (cast && o.castShadow && !o.isSprite) add(o, shade(o, m), 2); } });
  return { all, kinds: [...kinds.values()] };
}

// ---------- the pieces of the work ----------
/** what the card knows already: shapes that were sent, kinds whose shader was asked for (with the version of their material), kinds that were drawn once */
let sent = new WeakSet(), asked = new Map(), tried = new Set(), card = null; const again = () => { asked = new Map(); tried = new Set(); };
/** the shaders of these kinds are asked for: writing them is work for the page. lens: those of its passes too (1: only what every picture goes through ; 2: all of them, and the rings on the water). Its value: their materials */
function* asking(app, kinds, lens) {
  const L = new Set(kinds.map(k => k.m)), P = app.renderer.properties, some = to => kinds.filter(k => (k.to === 2) === (to === 2) && !(asked.get(k.key) === k.m.version && P.get(k.m).programs)); // the lens and the water share theirs. What was asked for before is not asked again
  for (const to of [0, 2]) for (let i = 0, K = some(to); i < K.length;) {
    if (gone(app)) return L; const r = app.renderer, few = room(app), n0 = r.info.programs.length, own = []; aimed(app, r => r.compile({ traverse(f) { const end = now() + PIECE; do { const { o, m, key } = K[i++]; f(as(o, m)); own.push(m); asked.set(key, m.version); } while (i < K.length && now() < end && r.info.programs.length - n0 < few); }, traverseVisible() { /* its lamps are counted with those of the scene */ } }, app.camera, app.scene), to);
    if (few < Infinity && r.info.programs.length > n0) yield made(r, own); else yield;
  }
  if (lens && !gone(app)) { for (const m of [...app.post.on && current().post ? app.post.ask(lens === 1) : [], ...lens === 1 ? [] : app.sea.ask()]) L.add(m); yield; } return L;
}
/** the first time a shader is used, the engine reads what it holds: a question to the card, short when it has nothing else to do */
const met = new WeakSet();
function* meeting(app, L) { const r = app.renderer; let end = now() + PIECE; for (const m of L) for (const p of r.properties.get(m).programs?.values() || []) { if (met.has(p)) continue; if (gone(app)) return; met.add(p); p.getUniforms(); p.getAttributes(); if (now() > end) { yield drained(r); end = now() + PIECE; } } }

/** draws some things out of sight, and nothing else of the scene */
function draw(app, L, to, shadows = false) {
  const s = app.scene, S = app.renderer.shadowMap, kids = s.children, own = s.matrixWorldAutoUpdate, auto = S.autoUpdate, need = S.needsUpdate, sun = []; s.traverseVisible(o => { if (o.isLight) sun.push(o); });
  try { s.children = [...sun, ...L]; s.matrixWorldAutoUpdate = false; S.autoUpdate = shadows; S.needsUpdate = false; aimed(app, r => r.render(s, app.camera), to); } finally { s.children = kids; s.matrixWorldAutoUpdate = own; S.autoUpdate = auto; S.needsUpdate = need; }
}
/** the shadow maps exist, empty for now: whatever receives a shadow reads them, even out of sight */
function maps(app) { const k = app.env.key.shadow, f = app.env.far.shadow, auto = k.autoUpdate; if (!app.env.lights() || k.map && f.map) return; f.needsUpdate = k.autoUpdate = true; try { draw(app, [], 0, true); } finally { f.needsUpdate = true; k.autoUpdate = auto; } }
const HIDDEN = { visible: false }, bytes = a => a?.array?.byteLength || 0; 
/** the numbers of matter that a shape carries once it is finished: nobody takes it apart any more */
const over = ({ aS, aU, aM, aLf }) => aS && aU || aM || aLf, same = a => a.usage === THREE.StaticDrawUsage && !a.isInstancedBufferAttribute && !a.isInterleavedBufferAttribute;
/** a direction does not need twelve bytes: four are enough, on the card and in memory. The engine reads and turns it as before */
function thin(g) {
  const { normal: N, position: P } = g.attributes; if (!over(g.attributes) || !(N?.array instanceof Float32Array) || N.itemSize !== 3 || N.count < 1000 || !same(N) || !same(P)) return;
  const a = N.array, b = new Int8Array(N.count * 4); for (let i = 0, j = 0; j < b.length; i += 3, j += 4) for (let k = 0; k < 3; k++) { const v = a[i + k] * 127; b[j + k] = v > 127 ? 127 : v < -127 ? -127 : v < 0 ? v - 0.5 : v + 0.5; } g.setAttribute('normal', new THREE.BufferAttribute(b, 4, true));
}
/** The builder (kit.js) gives each triangle three points of its own. Two out of three are the same as another one, to the last bit: each is kept once, and an index says where it is used, in the same order. The twins are never far from each other in the list, so a small table finds them */
function* weld(g) {
  const A = Object.entries(g.attributes), n = g.attributes.position?.count; if (g.index || !(g.attributes.aS && g.attributes.aU && g.attributes.normal) || n < 3000 || n % 3 || g.morphAttributes.position || A.some(([, a]) => !same(a) || a.count !== n || a.array.byteLength / n % 4)) return;
  const size = 8192, seen = new Int32Array(size).fill(-1), first = new Uint32Array(n), at = new Uint32Array(n), W = A.map(([, a]) => new Uint32Array(a.array.buffer, a.array.byteOffset, a.array.byteLength >> 2)), S = W.map(w => w.length / n), p = W[A.findIndex(x => x[0] === 'position')], q = W[A.findIndex(x => x[0] === 'normal')]; let m = 0, end = now() + PIECE;
  for (let i = 0; i < n; i++) {
    if (!(i & 2047) && now() > end) { yield; end = now() + PIECE; } const j = i * 3; let h = Math.imul(p[j], 73856093) ^ Math.imul(p[j + 1], 19349663) ^ Math.imul(p[j + 2], 83492791) ^ Math.imul(q[j], 40503) ^ Math.imul(q[j + 2], 2654435); h = (h ^ h >>> 15) & (size - 1);
    const e = seen[h]; if (e >= 0) { const f = first[e]; let twin = true; for (let w = 0; twin && w < W.length; w++) for (let v = W[w], s = S[w], x = f * s, y = i * s, z = y + s; y < z; x++, y++) if (v[x] !== v[y]) { twin = false; break; } if (twin) { at[i] = e; continue; } } seen[h] = m; first[m] = i; at[i] = m++;
  }
  if (m > n * 0.8) return; const own = []; for (const [k, a] of A) { if (now() > end) { yield; end = now() + PIECE; } const s = a.itemSize, B = new a.array.constructor(m * s); for (let i = 0, j = 0; i < m; i++) for (let x = first[i] * s, z = x + s; x < z;) B[j++] = a.array[x++]; own.push([k, new THREE.BufferAttribute(B, s, a.normalized)]); }
  for (const [k, a] of own) g.setAttribute(k, a); g.setIndex(new THREE.BufferAttribute(m > 65535 ? at : new Uint16Array(at), 1));
}
/** the points of these things: one or two megabytes at a time. Nothing is drawn, so their shaders may still be in the making. The size of each thing is measured on the way, for the first time it is looked for */
function* sending(app, all, lane) {
  const L = []; let heap = 0, load = 0, pace = 1, t = now(); const go = function* () { const t0 = now(), one = L.map(o => as(o, HIDDEN)); draw(app, one, 1); pace = Math.max(0.3, Math.min(8, pace * 0.5 + (now() - t0) / Math.max(0.4, heap / 1e6) * 0.5)); load += heap; L.length = heap = 0; if (load > 4e6) { load = 0; yield* lane.pass(); } else yield; t = now(); };
  for (const o of all) {
    if (gone(app)) return; const g = o.geometry, n = [g, o.instanceMatrix, o.instanceColor].filter(x => x && !sent.has(x)); if (!n.length) continue; for (const x of n) { sent.add(x); if (x === g) { yield* weld(g); thin(g); heap += bytes(g.index); for (const k in g.attributes) heap += bytes(g.attributes[k]); if (!g.boundingSphere && g.attributes.position) g.computeBoundingSphere(); } else heap += bytes(x); }
    if (o.boundingSphere === null) o.computeBoundingSphere(); L.push(o); if (now() - t + heap / 1e6 * pace > PIECE * 0.8 || L.length > 40) yield* go();
  } if (L.length) yield* go();
}
/** the textures of these materials, one or some at a time */
function* pictures(app, L, lane) {
  const r = app.renderer, T = new Set(); for (const m of L) { const p = r.properties.get(m); for (const u of Object.values(p.uniforms || {})) if (u?.value?.isTexture) T.add(u.value); for (const k in m) if (m[k]?.isTexture) T.add(m[k]); }
  let end = now() + PIECE; for (const t of T) { const i = t.image; if (t.isRenderTargetTexture || t.isDepthTexture || !(t.version > 0) || !i || i.complete === false || r.properties.get(t).__version === t.version) continue; if (gone(app)) return; r.initTexture(t); if (now() > end) { yield* lane.pass(); end = now() + PIECE; } }
}
/** each kind of thing is drawn once, one triangle of it: the card learns how, which is long the first time on many devices */
function* trying(app, kinds, lane) {
  const wet = current().refl > 0 && app.sea.enabled; let pace = 1.2; const dry = new Set(app.noMirror || []), K = kinds.flatMap(k => k.to === 0 && wet && !dry.has(k.o) ? [k, { ...k, to: 1, key: k.key + 'w' }] : [k]).filter(k => !tried.has(k.key)).sort((a, b) => a.to - b.to);
  for (let i = 0; i < K.length;) {
    if (gone(app)) return; const to = K[i].to, L = [], G = new Map(), n = Math.max(1, Math.min(8, Math.floor(PIECE / pace))); while (i < K.length && K[i].to === to && L.length < n) { const { o, m, key } = K[i++], g = o.geometry; tried.add(key); if (!G.has(g)) G.set(g, [g.drawRange.start, g.drawRange.count]); L.push(as(o, m, o.isInstancedMesh ? { count: { value: 1 } } : undefined)); }
    const t0 = now(); try { for (const [g, [a]] of G) g.setDrawRange(a, 3); draw(app, L, to); } finally { for (const [g, [a, c]] of G) g.setDrawRange(a, c); } pace = Math.max(0.05, pace * 0.4 + (now() - t0) / L.length * 0.6); yield* lane.pass();
  }
}
/** the coming picture itself: the wide shadow map, the near one, the mirror, then the scene through the whole lens. The next one is made like all the others */
const nobody = new THREE.OrthographicCamera(0, 1, 1, 0, 0, 1); nobody.position.y = -9e4;
function* picture(app, whole) {
  const r = app.renderer, S = r.shadowMap, k = app.env.key.shadow, f = app.env.far.shadow, auto = [S.autoUpdate, k.autoUpdate, k.needsUpdate];
  if (app.env.lights()) for (const near of [false, true]) { if (gone(app)) return; const need = f.needsUpdate; k.autoUpdate = k.needsUpdate = near; if (near) f.needsUpdate = false; S.autoUpdate = true; try { aimed(app, r => r.render(app.scene, nobody)); } finally { [S.autoUpdate, k.autoUpdate, k.needsUpdate] = auto; if (near) f.needsUpdate = need; } yield drained(r); }
  for (const go of [() => { app.sea.reflect(app.scene, app.camera, app.noMirror, app.world?.far); }, () => { S.autoUpdate = false; app.post.whole = whole; app.post.render(0); }]) { if (gone(app)) return; app.lamps.level(); try { go(); } finally { S.autoUpdate = auto[0]; app.post.whole = false; } yield drained(r); }
}

// ---------- what the others call ----------
export const ask = (app, root) => gone(app) ? Promise.resolve() : play(asking(app, look(app, root, true).kinds)).then(L => made(app.renderer, L));
/** the game works out its coming picture, camera, distances, light and all, but does not draw it: what begins to show in it is there already */
const coming = app => { if (!app.step) return; const was = app.unready; app.unready = () => {}; try { app.step(1 / 60, 0, true); } catch (e) { console.error(e); } app.unready = was; };
export function* settling(app, root = null, first = false) {
  if (gone(app)) return; const r = app.renderer, all = !root; if (all) { coming(app); yield; } if (card !== r.properties) { card = r.properties; sent = new WeakSet(); again(); } // a card that has forgotten everything
  const S = look(app, root || app.scene, !all && !first), L = yield* asking(app, S.kinds, first ? 1 : all ? 2 : 0), lane = new Lane(r, live(app) ? 1 : 2); yield* sending(app, S.all, lane); yield* pictures(app, L, lane); yield* lane.end();
  yield made(r, L); if (gone(app)) return; yield* meeting(app, L); maps(app); yield* trying(app, S.kinds, lane); yield* lane.end(); if (all) yield* picture(app, !first);
}
/** the shaders of what root shows are asked for, and nobody waits for them: the card makes them while other things are being done */
export function* calling(app, root) { if (!gone(app)) yield* asking(app, look(app, root, false).kinds, 0); }
/** the passes of the lens that the first picture has not used, and the rings on the water: drawn once where nobody sees them */
export function* lenses(app) { if (gone(app)) return; const r = app.renderer, L = yield* asking(app, [], 2); yield made(r, L); yield* meeting(app, L); if (gone(app) || !app.post.on || !current().post) return; app.post.try(); yield drained(r); }
export const settle = (app, root, first) => play(settling(app, root, first));
/** everything there is, even what is hidden for now */
export const warm = app => settle(app, app.scene);

/**
 * Another level of quality, maybe in the middle of a lesson: nearly every shader changes. The next picture is worked out for the new level but not drawn: the shaders of what it shows are asked for, the device makes several at a time while the page still answers;
 * the last picture stays until they are there (never more than some seconds), then the game goes on where it was. done(): what changes the size of the picture, which would wipe it out
 */
let turn = 0; /** whoever makes everything again puts an end to a change that was still waiting */ export const stop = () => { turn++; };
/** a work that is left for good as soon as another change begins */
function* mine(g) { const me = turn; for (;;) { const x = g.next(); if (x.done || me !== turn) return; yield x.value; } }
export function change(app, done) {
  const me = ++turn; app.unready = null; app.waiting = false; followNow(); rewrite(); again();
  const end = () => { if (me !== turn) return; turn++; app.waiting = false; if (app.clock) app.clock = now(); done(); if (app.clock && !gone(app)) app.loop(); /* its new size has wiped the picture out: the next one is drawn at once, nobody sees it empty */ if (app.spares && app.clock && !gone(app)) play(mine(settling(app, app.spares)), true).catch(e => console.error(e)); }; // last, what a lesson may still bring (spares.js): a piece after each picture
  if (!app.clock || gone(app)) return end();
  const work = function* () { const r = app.renderer, L = yield* asking(app, look(app, app.scene, false).kinds, true); yield made(r, L); yield* meeting(app, L); yield drained(r); };
  app.unready = () => { app.unready = null; app.waiting = true; Promise.race([play(mine(work())), new Promise(ok => setTimeout(ok, 6000))]).catch(e => console.error(e)).then(end); };
}
