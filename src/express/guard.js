// The place of the second and of the third move: our chain in the middle, the four lighthouses around it.
import { stage } from '../core/stage.js';
import { THREE } from '../core/kit.js';
import { crew } from '../levels/set_phares.js';
import { sparks } from './shatter.js';
import { mooring } from './props.js';
import { shut, run, pearlLight } from '../levels/phares.js';

export const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), go = p => { p.catch(() => {}); }, FIRST = 3001;
/** a lock is seen from a little below, so that it always reads as a ring */
const TILT = 0.40;

export function guard(ctx) {
  const S = stage(ctx), port = ctx.portrait, flat = !port && innerHeight < 480, low = port && innerHeight < 720 /* a short phone: the caption takes a third of it */, L = ctx.isle.landmark, T = L.towers; S.calm(0.94, { r0: 72, r1: 110 }); // behind the lesson there is only the sea and the sky
  const SIZE = port ? 0.36 : flat ? 0.48 : 0.55, SPOT = port ? [[-2.02, -1.6], [-4.0, -11.5], [4.0, -11.5], [2.02, -1.6]] : [[-8.5, -2], [-4.0, -2], [4.0, -2], [8.5, -2]]; L.take(); ctx.offs.push(() => L.reset()); const vega = !port && crew(ctx, { vega: [flat ? -13.4 : -13.1, 0, -1.6, 0.55], size: 1.05 }).vega;
  // the trees and the rock arch of the island stand right behind the lesson on a wide screen: they step out of the picture for as long as it lasts. The one on the rock to the right stays: it closes the picture
  { const out = [], F = ctx.app.world.forest, land = ctx.isle.land, p = V(); ctx.isle.group?.traverse(o => { if (o.isMesh && o.visible && o.name === 'arch') out.push(o); }); out.forEach(o => { o.visible = false; });
    const kept = (F?.sets || []).filter(s => s.tall).map(s => [s, s.L]), draw = () => { if (F) F.sum = ''; }; ctx.stage.updateWorldMatrix(true, false); for (const [s, L] of kept) { const rest = L.filter(e => e.land !== land || (ctx.stage.worldToLocal(p.set(e.x, 0, e.z)), p.x > 14 || p.z > -3)); if (rest.length) s.L = rest; } draw(); ctx.offs.push(() => { out.forEach(o => { o.visible = true; }); kept.forEach(([s, L]) => { s.L = L; }); draw(); }); }
  // five blocks. The first one never moves: one always knows where our payment is
  const size = port ? 1.25 : 2.3, gap = 0.32, step = size * (1 + gap), A = S.chain({ at: port ? [0, 1.2, 0] : [2 * step, flat ? 7.35 : 8.2, 0], size, gap, first: FIRST, count: 0, max: 5 }); A.shift = A.want = port ? -FIRST : -FIRST - 4;
  // on a phone the chain stands: it is moored to a stone of the pavement
  if (port) { const m = S.add(mooring(0.62, 0.34)); m.position.set(0, 0, 0); ctx.on(() => { const e = A.blocks[0]; m.visible = !!e; if (!e) return; A.line.u.uTail.value = 0; A.line.pts[0].set(0, 0.33, 0); }); }
  const ring = b => { const K = A.ring(b); K.position.y = size * 0.21; return K; }; // a little higher than in the lessons: the clasp leaves the number of the block in the clear
  const G = { vega, S, A, L, T, port, flat, low, size, step, eye: i => T[i].eye.clone().multiplyScalar(SIZE).add(V(SPOT[i][0], 0, SPOT[i][1])),
    /** the camera of the second move: the chain hangs below the words. tale: on a small screen, held either way, the picture stands above the caption */
    look: (dur = 1.7, tale = false) => S.board({ at: [0, port ? (low ? (tale ? 4.1 : 5.15) : tale ? 4.65 : 5.35) : flat ? (tale ? 4.8 : 7.0) : 6.25, 0], tall: low ? 58 : 56, wide: flat && tale ? 48 : 45 }).look({ dur, pitch: port ? 0.15 : 0.11, fov: port ? 38 : 34 }),
    raise: (v = true, but = -1) => Promise.all(T.map((_, i) => i !== but && ctx.wait(i * 0.12).then(() => { if (v) L.put(i, ...SPOT[i], SIZE); L.rise(i, v); }))),
    /** a block of the chain takes its place. j = 0 is ours */
    add: (j, o) => A.push(j ? { pays: 5, seed: 20 + j } : { pays: 0, ours: true }, { slide: false, dur: 0.6, from: port ? [0, 1.9, 0] : [2.2, 1.6, 0], sound: 'tick', ...o }),
    /** the ring closes on the last block, the mint light runs down, our pearl answers */
    async lock(rays) { const b = A.blocks.at(-1); const K = ring(b); go(ctx.wait(1.06).then(() => sparks(ctx, b.position.clone().add(V(0, K.position.y + K.R * Math.sin(TILT), K.R)), size * 0.7, 14, ['#ffffff', '#b8ffe6', '#ffdca6']))); await shut(S, A, b, { rays }); go(ctx.tween(0.8, k => rays.forEach(r => r.k(1 - k)))); G.locked(run(S, A, b)); await ctx.wait(0.75); },
    /** the same, already done: the game starts again at the third move */
    ready() { const b = A.blocks.at(-1), K = ring(b); K.ring.rotation.y = Math.PI; K.rotation.x = -TILT; K.set(1).clip(1); G.locked(run(S, A, b)); },
    locked(p) { go(p); G.gold = pearlLight(ctx, A.blocks[0]); go(ctx.wait(0.9).then(() => G.gold(0.2))); /* a flash, then little: more light would bleach its gold */ } };
  return G;
}
