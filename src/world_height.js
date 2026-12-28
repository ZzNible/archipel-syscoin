// How high the ground is, anywhere: the grids of the lands and the tall rocks that stand in the sea. Numbers only, for the boat, the roads of light, the plants, the water, and for the other threads (relief_worker.js).
import { lerp, smooth } from './core/noise.js';
import { gridAt, ISLES, ISLET_POS } from './world_shape.js';
import { gridIf } from './world_relief.js';

/** where every mesh, boat and test reads the ground. With y, a point above the roof of a cave stands on the roof; without it, on the floor of the cave. */
const inGrid = (g, x, z, y) => { const h = gridAt(g, x, z); if (y !== undefined && g.S.roof && h < 0 && y > g.S.roof[2] * 0.86) { const i = Math.round((x + g.ext) / g.cell), j = Math.round((z + g.ext) / g.cell), q = g.top[j * g.N + i]; if (q > -50) return q; } return h; };
/** tall rocks standing in the sea: x, z, radius, height */
export const STACKS = [];
/** where the boat is, when it flies: see heightAt */
export const boat = { on: false, x: 0, y: 0, z: 0 };
export const LANDS = [...Object.keys(ISLES).map(k => { const I = ISLES[k]; return { k, x: I.p[0], z: I.p[1], q: I.r * I.r * 2, cs: I.cs, sn: I.sn, g: null }; }), ...Object.keys(ISLET_POS).map(k => ({ k, x: ISLET_POS[k][0], z: ISLET_POS[k][1], q: 680, cs: 1, sn: 0, g: null }))];
/** height of the ground at x, z; a land that nobody has measured yet counts as open sea. Where a mountain has a tunnel there are two grounds: y (default: the height of the boat, for
 *  points around it) chooses between the bottom of the tunnel and the top of the mountain */
export function heightAt(x, z, y) { return among(LANDS, STACKS, x, z, y); }
/** the same among some lands and some rocks only */
export function among(lands, stacks, x, z, y) {
  let h = -10; if (y === undefined && boat.on && (x - boat.x) ** 2 + (z - boat.z) ** 2 < 1300) y = boat.y;
  for (let i = 0; i < lands.length; i++) { const l = lands[i], dx = x - l.x, dz = z - l.z; if (dx * dx + dz * dz < l.q && (l.g ||= gridIf(l.k))) h = Math.max(h, inGrid(l.g, dx * l.cs - dz * l.sn, dx * l.sn + dz * l.cs, y)); }
  for (let i = 0; i < stacks.length; i++) { const s = stacks[i], dx = x - s.x, dz = z - s.z, d2 = dx * dx + dz * dz, R = s.out ? s.r + 5 : s.r * 1.6; if (d2 > R * R) continue; if (s.out) { const a = ((Math.atan2(dz, dx) / 6.2832) + 1) % 1 * 16, i = Math.floor(a), e = Math.sqrt(d2) - lerp(s.out[i % 16], s.out[(i + 1) % 16], a - i); h = Math.max(h, e < 0 ? Math.min(s.h, -e * 1.4 - 0.12) : lerp(-0.12, -9, smooth(-1.2, 5, e))); } else h = Math.max(h, lerp(s.h, -9, smooth(s.r * 0.8, R, Math.sqrt(d2)))); }
  return h;
}
