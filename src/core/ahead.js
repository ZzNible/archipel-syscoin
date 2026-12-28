// What the graphics card has to know before the player looks: shaders, buffers, textures. Everything is sent ahead, a little at a time, and the page never stands there waiting for an answer.
//   ask(app, root)        as soon as an island, a boat... is made, shown or not: its shaders are asked for, just as it will be drawn (through the lens, in the water, in the shadows). A promise, kept when they are made
//   settling(app, root)   a work (works.js): asks, sends, waits, then draws each kind of thing under root once where nobody sees it. When it is over, showing root costs no more than any other picture
//   settling(app)         the same for what the coming picture shows, then that picture itself, behind whatever covers it: the first one the player sees is as fast as the tenth
//   settle(app, root)     that work played by itself: a promise
//   change(app, done)     another level of quality, maybe in the middle of a lesson
import * as THREE from 'three';
import { drained, Lane, made, play } from './easel.js';
import { current, rewrite } from './quality.js';
import { followNow } from './surface.js';
import { Lamps, track } from './lamps.js';

const now = () => performance.now(), PIECE = 5; // milliseconds: how long a piece of this work should last
const gone = app => app.noRender || app.lost || app.renderer.getContext().isContextLost();

// ---------- the same conditions as in a picture ----------
/** where a try is drawn: some points wide, but of the same nature as the picture of the lens (0), the one in the water (1) and a shadow map (2). The card prepares itself for one nature of picture, not for one size */
const small = {}; const place = (app, to) => {
  const q = current(), n = q.msaa, T = (o, d) => new THREE.WebGLRenderTarget(16, 16, { depthTexture: d ? new THREE.DepthTexture(16, 16, THREE.UnsignedIntType) : null, ...o });
  if (to === 0) return app.post.on && q.post ? small['lens' + n] ||= T({ type: THREE.HalfFloatType, samples: n }, true) : null; return to === 1 ? small.water ||= T({ type: THREE.HalfFloatType }) : small.shade ||= T({}, true);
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
  root[hidden ? 'traverse' : 'traverseVisible'](o => { if (o.isPointLight) track(o); if (!(o.isMesh || o.isPoints || o.isLine || o.isSprite) || !o.material) return; all.push(o); for (const m of [o.material].flat()) if (m?.isMaterial) { add(o, m, 0); if (cast && o.castShadow && !o.isSprite) add(o, shade(o, m), 2); } });
  return { all, kinds: [...kinds.values()] };
}

// ---------- the pieces of the work ----------
/** the shaders of these kinds are asked for: writing them is work for the page. Its value: their materials */
function* asking(app, kinds, lens) {
  const L = new Set(), some = to => kinds.filter(k => (k.to === 2) === (to === 2)); // the lens and the water share theirs
  for (const to of [0, 2]) for (let i = 0, K = some(to); i < K.length;) { if (gone(app)) return L; aimed(app, r => r.compile({ traverse(f) { const end = now() + PIECE; do { const { o, m } = K[i++]; f(as(o, m)); L.add(m); } while (i < K.length && now() < end); }, traverseVisible() { /* its lamps are counted with those of the scene */ } }, app.camera, app.scene), to); yield; }
  if (lens && !gone(app)) { for (const m of [...app.post.on && current().post ? app.post.ask() : [], ...app.sea.ask()]) L.add(m); yield; } return L;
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
const HIDDEN = { visible: false }, bytes = a => a?.array?.byteLength || 0; let sent = new WeakSet(), tried = new Set(), card = null;
/** the points of these things: one or two megabytes at a time. Nothing is drawn, so their shaders may still be in the making. The size of each thing is measured on the way, for the first time it is looked for */
function* sending(app, all, lane) {
  const L = []; let heap = 0, load = 0, pace = 1; const go = function* () { const t0 = now(), one = L.map(o => as(o, HIDDEN)); draw(app, one, 1); pace = Math.max(0.3, Math.min(8, pace * 0.5 + (now() - t0) / Math.max(0.4, heap / 1e6) * 0.5)); load += heap; L.length = heap = 0; if (load > 4e6) { load = 0; yield* lane.pass(); } else yield; };
  for (const o of all) {
    if (gone(app)) return; const g = o.geometry, n = [g, o.instanceMatrix, o.instanceColor].filter(x => x && !sent.has(x)); if (!n.length) continue; for (const x of n) { sent.add(x); if (x === g) { for (const k in g.attributes) heap += bytes(g.attributes[k]); if (!g.boundingSphere && g.attributes.position) g.computeBoundingSphere(); } else heap += bytes(x); }
    if (o.boundingSphere === null) o.computeBoundingSphere(); L.push(o); if (heap / 1e6 * pace > PIECE * 0.7 || L.length > 40) yield* go();
  } if (L.length) yield* go();
}
/** the textures of these materials, one or some at a time */
function* pictures(app, L, lane) {
  const r = app.renderer, T = new Set(); for (const m of L) { const p = r.properties.get(m); for (const u of Object.values(p.uniforms || {})) if (u?.value?.isTexture) T.add(u.value); for (const k in m) if (m[k]?.isTexture) T.add(m[k]); }
  let end = now() + PIECE; for (const t of T) { const i = t.image; if (t.isRenderTargetTexture || t.isDepthTexture || !(t.version > 0) || !i || i.complete === false || r.properties.get(t).__version === t.version) continue; if (gone(app)) return; r.initTexture(t); if (now() > end) { yield* lane.pass(); end = now() + PIECE; } }
}
/** each kind of thing is drawn once, one triangle of it: the card learns how, which is long the first time on many devices */
function* trying(app, kinds, lane) {
  const wet = current().refl > 0 && app.sea.enabled; let pace = 0.5; const dry = new Set(app.noMirror || []), K = kinds.flatMap(k => k.to === 0 && wet && !dry.has(k.o) ? [k, { ...k, to: 1, key: k.key + 'w' }] : [k]).filter(k => !tried.has(k.key)).sort((a, b) => a.to - b.to);
  for (let i = 0; i < K.length;) {
    if (gone(app)) return; const to = K[i].to, L = [], G = new Map(), n = Math.max(1, Math.min(8, Math.floor(PIECE / pace))); while (i < K.length && K[i].to === to && L.length < n) { const { o, m, key } = K[i++], g = o.geometry; tried.add(key); if (!G.has(g)) G.set(g, [g.drawRange.start, g.drawRange.count]); L.push(as(o, m, o.isInstancedMesh ? { count: { value: 1 } } : undefined)); }
    const t0 = now(); try { for (const [g, [a]] of G) g.setDrawRange(a, 3); draw(app, L, to); } finally { for (const [g, [a, c]] of G) g.setDrawRange(a, c); } pace = Math.max(0.05, pace * 0.4 + (now() - t0) / L.length * 0.6); yield* lane.pass();
  }
}
/** the coming picture itself: the wide shadow map, the near one, the mirror, then the scene through the whole lens. The next one is made like all the others */
const nobody = new THREE.OrthographicCamera(0, 1, 1, 0, 0, 1); nobody.position.y = -9e4;
function* picture(app) {
  const r = app.renderer, S = r.shadowMap, k = app.env.key.shadow, f = app.env.far.shadow, auto = [S.autoUpdate, k.autoUpdate, k.needsUpdate];
  if (app.env.lights()) for (const near of [false, true]) { if (gone(app)) return; const need = f.needsUpdate; k.autoUpdate = k.needsUpdate = near; if (near) f.needsUpdate = false; S.autoUpdate = true; try { aimed(app, r => r.render(app.scene, nobody)); } finally { [S.autoUpdate, k.autoUpdate, k.needsUpdate] = auto; if (near) f.needsUpdate = need; } yield drained(r); }
  for (const go of [() => { app.sea.reflect(app.scene, app.camera, app.noMirror, app.world?.far); }, () => { S.autoUpdate = false; app.post.whole = true; app.post.render(0); }]) { if (gone(app)) return; app.lamps.level(); try { go(); } finally { S.autoUpdate = auto[0]; app.post.whole = false; } yield drained(r); }
}

// ---------- what the others call ----------
export const ask = (app, root) => gone(app) ? Promise.resolve() : play(asking(app, look(app, root, true).kinds)).then(L => made(app.renderer, L));
export function* settling(app, root = null) {
  if (gone(app)) return; const r = app.renderer, all = !root; if (card !== r.properties) { card = r.properties; sent = new WeakSet(); tried = new Set(); } // a card that has forgotten everything
  const S = look(app, root || app.scene, !all), L = yield* asking(app, S.kinds, all), lane = new Lane(r); yield* sending(app, S.all, lane); yield* pictures(app, L, lane); yield* lane.end();
  yield made(r, L); if (gone(app)) return; yield* meeting(app, L); maps(app); yield* trying(app, S.kinds, lane); yield* lane.end(); if (all) yield* picture(app);
}
export const settle = (app, root) => play(settling(app, root));
/** everything there is, even what is hidden for now */
export const warm = app => settle(app, app.scene);

/**
 * Another level of quality, maybe in the middle of a lesson: nearly every shader changes. The next picture is worked out for the new level but not drawn: the shaders of what it shows are asked for, the device makes several at a time while the page still answers;
 * the last picture stays until they are there (never more than some seconds), then the game goes on where it was. done(): what changes the size of the picture, which would wipe it out
 */
let turn = 0; /** whoever makes everything again puts an end to a change that was still waiting */ export const stop = () => { turn++; };
export function change(app, done) {
  const me = ++turn, end = () => { if (me !== turn) return; turn++; app.waiting = false; if (app.clock) app.clock = now(); done(); }; app.unready = null; app.waiting = false; followNow(); rewrite(); if (!app.clock || gone(app)) return end();
  const work = function* () { const r = app.renderer, L = yield* asking(app, look(app, app.scene, false).kinds, true); yield made(r, L); yield* meeting(app, L); yield drained(r); }, mine = function* (g) { for (;;) { const x = g.next(); if (x.done || me !== turn) return; yield x.value; } };
  app.unready = () => { app.unready = null; app.waiting = true; Promise.race([play(mine(work())), new Promise(ok => setTimeout(ok, 6000))]).catch(e => console.error(e)).then(end); };
}
