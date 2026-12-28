// Everything that the graphics card paints once: noises, clouds, the squares of matter, the leaves, then the moon and the galaxy.
// Painting is a work like the others (see works.js): the brushes are asked for all at once, then one stroke is laid per piece, and neither the page nor the card is ever kept waiting.
//   works.add('paint', () => painting(r, { keys: ['oak', 'weave'], leaves: false }));    what the first picture shows: the sky, and these squares only
//   works.add('matter', () => painting(r, { night: false }));                            all the others, and the leaves
//   works.add('dusk', () => painting(r, { night: true, keys: [], leaves: false }));      the moon and the galaxy; when nobody has asked for them they come by themselves with the first dusk
import { uniforms } from './env.js';
import { Easel, OVER } from './easel.js';
import { bake, lacksSky, paintSky, skyKit } from './render_bake.js';
import { bakeMatter, easeMatter, lacksMatter, matterKit, paintMatter } from './matter.js';
import { lacksLeaves, leafKit, paintLeaves } from './foliage.js';

let at = null, hand = null, part = false; // the easel in use; the painting that goes on by itself between two pictures; something was left for a work that comes later
const dusk = () => uniforms.uNight.value > 0.12;
/** The strokes that are left on this easel. Whoever needs the easel next helps to finish: the work that had it may have been put aside (see only() in works.js), and would never give it back */
function* strokes(E) { for (;;) { if (E.rest) { yield E.rest; continue; } const x = E.run.next(); if (x.done) return; if (typeof x.value?.then !== 'function') { yield x.value; continue; } const p = E.rest = x.value.then(() => { if (E.rest === p) E.rest = null; }); yield p; } }
/** keys: these squares only (all of them when none is named) */
export const lacking = ({ night = dusk(), keys, leaves = true } = {}) => lacksSky(night) || lacksMatter(keys) || leaves && lacksLeaves();
/** paints what the level in use still lacks, in the order in which a picture needs it. few: somebody looks at the pictures meanwhile */
export function* painting(r, what = {}) {
  const { night = dusk(), keys, leaves = true } = what; if (keys?.length) part = true; while (at) yield* strokes(at); if (!keys) part = false; if (!lacking(what)) return; const E = at = new Easel(r, what.few), all = [], L = [], go = (make, paint) => { const K = make(E); all.push(...K.all); L.push(paint(E, K)); };
  E.run = (function* () { try { if (lacksSky(night)) go(e => skyKit(e, night), paintSky); if (lacksMatter(keys)) go(e => matterKit(e, keys), paintMatter); if (leaves && lacksLeaves()) go(leafKit, paintLeaves); if (!what.few) E.ask(all); yield; E.check(); for (const g of L) yield* g; } catch (e) { if (e !== OVER) throw e; } finally { if (at === E) at = null; E.free(); } })(); yield* strokes(E);
}
/** once per picture: another level or the first dusk may ask for something new. One stroke at a time, while the game goes on with what is there */
export function tend(r) {
  if (!hand) { easeMatter(r); if (at || part || !lacking()) return; hand = { g: painting(r, { few: true }), wait: false }; }
  const h = hand; if (h.wait) return; const x = h.g.next(); if (x.done) hand = null; else if (x.value) { h.wait = true; x.value.then(() => { h.wait = false; }); }
}
/** the graphics card has forgotten everything: all of it again, at once */
export function repaint(r) { at?.stop(); at = hand = null; bake(r, true, dusk()); bakeMatter(r, true); }
