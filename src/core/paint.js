// Everything that the graphics card paints once: noises, clouds, the squares of matter, the leaves, then the moon and the galaxy.
// Painting is a work like the others (see works.js): the brushes are asked for all at once, then one stroke is laid per piece, and neither the page nor the card is ever kept waiting.
//   works.add('paint', () => painting(r));                      what the first picture shows
//   works.add('paint:night', () => painting(r, true));          the moon and the galaxy, for later; when nobody has asked for them they come by themselves at dusk
import { uniforms } from './env.js';
import { Easel, OVER } from './easel.js';
import { bake, lacksSky, paintSky, skyKit } from './render_bake.js';
import { bakeMatter, easeMatter, lacksMatter, matterKit, paintMatter } from './matter.js';
import { lacksLeaves, leafKit, paintLeaves } from './foliage.js';

let at = null, hand = null; // the easel in use; the painting that goes on by itself between two pictures
const dusk = () => uniforms.uNight.value > 0.12;
export const lacking = (night = dusk()) => lacksSky(night) || lacksMatter() || lacksLeaves();
/** paints what the level in use still lacks, in the order in which a picture needs it */
export function* painting(r, night = dusk()) {
  while (at) yield at.done; if (!lacking(night)) return; const E = at = new Easel(r), all = [], L = [], go = (make, paint) => { const K = make(E); all.push(...K.all); L.push(paint(E, K)); };
  try { if (lacksSky(night)) go(e => skyKit(e, night), paintSky); if (lacksMatter()) go(matterKit, paintMatter); if (lacksLeaves()) go(leafKit, paintLeaves); E.ask(all); yield; E.check(); for (const g of L) yield* g; } catch (e) { if (e !== OVER) throw e; } finally { if (at === E) at = null; E.free(); }
}
/** once per picture: another level or the first dusk may ask for something new. One stroke at a time, while the game goes on with what is there */
export function tend(r) {
  if (!hand) { easeMatter(r); if (at || !lacking()) return; hand = { g: painting(r), wait: false }; }
  const h = hand; if (h.wait) return; const x = h.g.next(); if (x.done) hand = null; else if (x.value) { h.wait = true; x.value.then(() => { h.wait = false; }); }
}
/** the graphics card has forgotten everything: all of it again, at once */
export function repaint(r) { at?.stop(); at = hand = null; bake(r, true, dusk()); bakeMatter(r, true); }
