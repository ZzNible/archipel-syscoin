// Quality levels: what each kind of device can afford. This file is the only place where effects are switched on or off.
//   pr      pixel ratio to begin with; when the device shows that it has room (App.adapt) it climbs to prMax, on a screen of ordinary density up to `over` pixels for one, and never beyond mpx million pixels
//                                               refl    size of the mirror picture (0 = no mirror)
//   post    lens effects (off = direct drawing) shadow  shadows of the sun and moon      veg   density of plants
//   sh      near shadow map, follows the action far     wide shadow map of the whole archipelago, redrawn only when the sun moves (0 = none)
//   msaa    samples of the main picture         ao      samples of ambient occlusion     fxaa  last smoothing and sharpening pass
//   bloom   number of glow layers               shafts  light shafts through the haze    dof   samples of the miniature depth of field
//   sea     radial divisions of the water       ripples size of the ripple simulation (wake, splashes)   bed  visible sea bed and caustics
//   cloudTex  size of the painted clouds all round    stars number of stars               aurora  steps of the aurora
//   matter  size of one painted square of matter (see matter.js)                     leaf  size of one painted twig (see foliage.js)
export const Q = {
  high: { pr: 1.75, prMax: 2.25, over: 1.5, mpx: 6, refl: 0.5, post: true, shadow: true, veg: 1, sh: 2048, far: 2048, msaa: 4, ao: 9, fxaa: true, bloom: 6, shafts: 10, dof: 20, sea: 176, ripples: 256, bed: 1, cloudTex: 320, stars: 2400, aurora: 16, matter: 512, leaf: 256 },
  medium: { pr: 1.35, prMax: 2.1, over: 1, mpx: 2.6, refl: 0.35, post: true, shadow: true, veg: 0.6, sh: 1024, far: 1024, msaa: 4, ao: 5, fxaa: false, bloom: 5, shafts: 6, dof: 12, sea: 112, ripples: 128, bed: 1, cloudTex: 256, stars: 1700, aurora: 9, matter: 384, leaf: 192 },
  low: { pr: 1, prMax: 1.5, over: 1, mpx: 1.6, refl: 0, post: false, shadow: false, veg: 0.35, sh: 512, far: 0, msaa: 0, ao: 0, fxaa: false, bloom: 0, shafts: 0, dof: 0, sea: 72, ripples: 0, bed: 0, cloudTex: 192, stars: 1000, aurora: 5, matter: 192, leaf: 128 },
};
/** a robot that only checks the rules never looks at the picture: what is painted at the start is tiny, or left out */
const blind = new Map(), small = q => { let b = blind.get(q); if (!b) blind.set(q, b = { ...q, blind: true, cloudTex: 16 }); return b; };
/** the level in use right now: the lens, the water, the sky and the light all follow it by themselves */
export const current = () => { const g = globalThis.__game, q = Q[g?.quality] || Q.high; return g?.blind ? small(q) : q; };
/** a shader whose text depends on the level: frag() writes it for the level in use, now and each time the level changes while the material lives */
const live = new Set();
export function follow(m, frag) { const r = new WeakRef(m); live.add(r); m.addEventListener('dispose', () => live.delete(r)); m.userData.follow = () => { const f = frag(); if (m.fragmentShader !== f) { m.fragmentShader = f; m.needsUpdate = true; } }; return m; }
export function rewrite() { for (const r of live) { const m = r.deref(); if (m) m.userData.follow(); else live.delete(r); } }
