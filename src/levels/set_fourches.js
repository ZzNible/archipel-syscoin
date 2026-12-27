// The forks: one white trunk that parts in two. The arm on the left is longer, the arm on the right is heavier: the question of the island in one shape.
import { THREE, PAL, Builder, arch, villager } from '../core/kit.js';
import { turned, melt, inlay, Lamp } from '../core/stage_set.js';

export const FORK = { x: -8.6, z: -7.8, ry: 0.7 };
const LEFT = [[0, -0.6, 0], [0, 2.4, 0], [-0.22, 4.3, 0], [-1.5, 6.6, 0], [-2.75, 8.9, 0], [-3.05, 11.6, 0], [-3.05, 15.4, 0]], RIGHT = [[0, -0.6, 0], [0, 2.4, 0], [0.24, 4.1, 0], [1.5, 5.9, 0], [2.6, 7.8, 0], [2.8, 9.9, 0], [2.8, 12.0, 0]];
const flare = k => 0.62 * Math.exp(-(((k - 0.03) / 0.045) ** 2)) * (k > 0.03 ? 1 : 0) + (k <= 0.03 ? 0.62 : 0), thin = k => 0.86 - 0.64 * Math.min(1, k * 1.15) ** 0.8 + flare(k), thick = k => 0.86 - 0.36 * k + flare(k), FLAT = 0.82;

export function landmark() {
  const g = new THREE.Group(), b = new Builder(), k = new Builder(), fork = new THREE.Group(), lamps = []; arch.plaza(b, 14.6, 0.02); arch.stairs(b, 0, 0, 14.2, 0, 7, 4.6); g.add(b.build());
  k.add(turned([[2.5, 0], [2.5, 0.3], [2.4, 0.4], [2.1, 0.42]], 64, 24), PAL.stone, null, 'stone');
  const body = melt([{ p: LEFT, r: thin }, { p: RIGHT, r: thick }], { k: 0.8, cell: 0.15, flat: FLAT }); k.add(body, PAL.stoneL, null, 'plaster');
  // the thread of the chain, in brass: one line on the trunk, two after the fork
  k.add(inlay(body, [[0, 1.2], [0, 2.6], [-0.22, 4.3], [-1.5, 6.6], [-2.75, 8.9], [-3.05, 11.6], [-3.05, 15.1]]), PAL.brass, null, 'brass'); k.add(inlay(body, [[0, 2.9], [0.24, 4.1], [1.5, 5.9], [2.6, 7.8], [2.8, 9.9], [2.8, 11.9]]), PAL.brass, null, 'brass'); fork.add(k.build());
  // a light at each end
  for (const [p, r] of [[[-3.05, 16.16, 0], 0.3], [[2.8, 13.12, 0], 0.46]]) { const L = new Lamp({ r, halo: 10 }); L.position.set(...p); fork.add(L); lamps.push(L.set(0.2)); }
  fork.position.set(FORK.x, 0, FORK.z); fork.rotation.y = FORK.ry; g.add(fork); let lit = 0; const on = [0.2, 0.2], goal = [null, null];
  return { group: g, fork, lamps, setLit(v) { lit = v; }, reset() { goal[0] = goal[1] = null; },
    /** the light of one arm: 0 left, 1 right */
    light(i, v) { goal[i] = v; }, update(dt) { for (let i = 0; i < 2; i++) { const w = goal[i] ?? (i ? 0.25 + lit * 0.75 : 0.25); on[i] += (w - on[i]) * Math.min(1, dt * 3); lamps[i].set(on[i]); } } };
}
export function crew(ctx, { bear = [-6.2, 0, -1.4, 0.75] } = {}) { const B = villager('#3f7a5c', { hat: 'hood', scale: 1.4 }); B.position.set(bear[0], bear[1], bear[2]); B.rotation.y = bear[3]; ctx.add(B); return { bear: B, all: [B] }; }
