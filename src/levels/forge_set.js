// The forge of the archipelago: the hall in the flank of the volcano, the great steam hammer and its dial, the two gates, the two chains, the workbench that rises from the floor.
import { THREE, PAL, G, Builder, xf, newMat, glowMat, glow, lum, arch, rope, banner, logoGeo, villager } from '../core/kit.js';
import { uniforms } from '../core/env.js';
import { energyMat, crystal, gate, gear, crates, crate, barrel } from './_props.js';
import { AN, DIAL, V3, dial, Chain } from './forge_strike.js';

const IRON = '#4a4672', IRON_L = '#6d6896', BRASS = '#c98b4a', BRASS_L = '#e0a85a', STONE = '#6a5874', STONE_L = '#8b7690', STONE_D = '#4c3f5a', ROOF = '#8d3f41';
/** the two chains leave from above the gates and climb to the sky. port: on a phone held upright they start closer to the hammer */
export const ROUTE = { sys: [[-8.2, 7.2, 1], [-10.6, 8.6, -0.6], [-13.4, 11.4, -4], [-15.2, 15.6, -8.5], [-13, 21, -13], [-8, 27, -17]], btc: [[8.2, 7.2, 1], [10.6, 8.6, -0.6], [13.4, 11.4, -4], [15.2, 15.6, -8.5], [13, 21, -13], [8, 27, -17]] };
/** the workbench: its place, its size, how deep it waits under the paving */
export const LIFT = { z: 5.6, w: 8, d: 3.2, down: -1.75 };
/** the step behind the workbench: the smith comes up with it, and stays in sight above the capsule */
export const STEP = { x: 0.72, y: 1.95, z: 2.95 };
export const GATES = { sys: [-7.5, 0, 1.0, 0.4], btc: [7.5, 0, 1.0, -0.4] };

/** cast-iron leg of the hammer: a curved outline with three holes, seen from the front. s: -1 left, 1 right */
function leg(b, s) {
  const S = new THREE.Shape(); S.moveTo(s * 5.35, 0.5); S.bezierCurveTo(s * 4.7, 3.6, s * 2.85, 5.4, s * 2.6, 9.6); S.lineTo(s * 1.62, 9.6); S.bezierCurveTo(s * 1.72, 6.9, s * 3.0, 4.6, s * 3.75, 0.5); S.closePath();
  const hole = (x, y, r) => { const h = new THREE.Path(); h.absarc(s * x, y, r, 0, Math.PI * 2, false); S.holes.push(h); }; hole(4.26, 1.75, 0.36); hole(3.72, 3.25, 0.31); hole(3.16, 4.75, 0.26); hole(2.68, 6.2, 0.22);
  b.add(new THREE.ExtrudeGeometry(S, { depth: 1.1, bevelEnabled: true, bevelSize: 0.07, bevelThickness: 0.07, bevelOffset: -0.07, bevelSegments: 1, curveSegments: 9 }).translate(AN.x, 0, AN.z - 0.55), IRON, null, 'iron');
  const rail = (o, w) => new THREE.TubeGeometry(new THREE.CubicBezierCurve3(V3(AN.x + s * (5.35 + o), 0.5, AN.z + 0.62), V3(AN.x + s * (4.7 + o), 3.6, AN.z + 0.62), V3(AN.x + s * (2.85 + o), 5.4, AN.z + 0.62), V3(AN.x + s * (2.6 + o), 9.6, AN.z + 0.62)), 18, w, 5); b.add(rail(-0.06, 0.085), BRASS, null, 'brass');
  b.add(G.slab(2.7, 0.55, 2.7), STONE_D, xf(AN.x + s * 4.5, 0, AN.z), 'stone'); b.add(G.slab(2.3, 0.2, 2.2), IRON_L, xf(AN.x + s * 4.5, 0.5, AN.z), 'iron'); for (const i of [-1, 1]) for (const j of [-1, 1]) b.add(G.cyl(0.13, 0.13, 0.14, 6), BRASS_L, xf(AN.x + s * 4.5 + i * 0.95, 0.7, AN.z + j * 0.88), 'brass');
}
/** toothed stones around an opening */
function voussoirs(b, r0, r1, y, z, d, n, c0, c1) { for (let i = 0; i < n; i++) { const a0 = Math.PI * i / n + 0.012, a1 = Math.PI * (i + 1) / n - 0.012, key = i === (n - 1) / 2, R = r1 + (key ? 0.55 : i % 2 ? 0.16 : 0), S = new THREE.Shape(), am = (a0 + a1) / 2, P = (r, a) => [Math.cos(a) * r, Math.sin(a) * r]; [P(r0, a0), P(R, a0), P(R, am), P(R, a1), P(r0, a1), P(r0, am)].forEach((q, k) => (k ? S.lineTo(...q) : S.moveTo(...q))); S.closePath(); const D = d + (key ? 0.5 : i % 2 ? 0.14 : 0); b.add(new THREE.ExtrudeGeometry(S, { depth: D - 0.1, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.05, bevelOffset: -0.05, bevelSegments: 1 }).translate(0, y, z - D / 2 + 0.05), key ? '#a78d9a' : i % 2 ? c1 : c0, null, 'stone'); } }

export function landmark(I, app) {
  const g = new THREE.Group(), b = new Builder(), Q = app?.quality || 'high', rich = Q === 'high', lean = Q === 'low'; // small things thin out on medium and go away on low
  arch.plaza(b, 14.6, 0.02, '#a894a4', '#7a6a86', 4);
  // ---------- the hall, built into the volcano: a mouth of fire, two towers, a steep roof ----------
  const Z = -11.6; for (const s of [-1, 1]) { b.add(G.slab(3.4, 8.2, 3.2), STONE, xf(s * 6.35, -0.4, Z), 'stone'); b.add(G.slab(3.8, 0.9, 3.6), STONE_D, xf(s * 6.35, -0.4, Z), 'stone'); b.add(G.slab(3.7, 0.42, 3.5), STONE_L, xf(s * 6.35, 4.2, Z), 'stone'); for (let i = 0; i < 4; i++) b.add(G.box(1.0 + (i % 2) * 0.3, 0.5, 0.16), STONE_L, xf(s * (6.9 - (i % 2) * 0.9), 1.1 + i * 0.86, Z + 1.62), 'stone'); }
  voussoirs(b, 4.6, 5.9, 4.4, Z, 3.1, 11, STONE, STONE_L); b.add(G.box(16.6, 0.55, 3.5), STONE_L, xf(0, 11.05, Z), 'stone'); b.add(G.slab(15.6, 1.15, 3), STONE, xf(0, 9.9, Z), 'stone'); for (let i = 0; i < 11; i++) b.add(G.box(0.5, 0.42, 0.5), STONE_D, xf(-7.5 + i * 1.5, 10.62, Z + 1.72), 'stone');
  b.add(G.cyl(0.3, 8.8, 4.6, 4).rotateY(Math.PI / 4), ROOF, xf(0, 11.3, Z - 0.6, 0, 0, 0, 1.22, 1, 0.52), 'tile'); b.add(G.box(11, 11, 0.6), '#1d1428', xf(0, 4.6, Z - 2.1), 'plain');
  for (const s of [-1, 1]) { // chimneys, banded with brass, a lantern gallery at the top
    const x = s * 9.1, z = Z + 0.4; b.add(G.cyl(1.35, 2.15, 13.6, 10), STONE, xf(x, -0.6, z), 'stone'); for (const [y, r] of [[2.6, 2.02], [6.2, 1.8], [9.8, 1.58]]) b.add(G.tor(r, 0.13, 4, 14).rotateX(Math.PI / 2), BRASS, xf(x, y, z), 'brass'); b.add(G.cyl(1.95, 1.5, 0.8, 10), STONE_L, xf(x, 12.8, z), 'stone'); b.add(G.cyl(0.92, 1.25, 6.2, 10), STONE_D, xf(x, 13.6, z), 'stone'); b.add(G.cyl(1.3, 0.95, 0.65, 10), STONE_L, xf(x, 19.4, z), 'stone'); b.glow(G.cyl(0.88, 0.88, 0.12, 10), '#ff7a2e', xf(x, 20, z), 2.4);
    for (let i = 0; i < 5; i++) { const a = i / 5 * 6.283 + 0.3; b.glow(G.box(0.16, 0.42, 0.16), PAL.lamp, xf(x + Math.sin(a) * 1.72, 13.85, z + Math.cos(a) * 1.72), 1.6); } b.glow(G.box(0.62, 1.15, 0.1), '#ffb35a', xf(x, 7.6, z + 1.68, -0.07), 1.25); b.add(G.box(0.86, 0.14, 0.4), STONE_L, xf(x, 6.95, z + 1.74), 'stone'); b.add(G.box(0.07, 1.15, 0.14), IRON, xf(x, 7.6, z + 1.74, -0.07), 'iron');
    banner(b, 1.5, 4.6, s < 0 ? '#3a63d8' : '#e08434', xf(s * 6.35, 8.9, Z + 1.85), { fold: 0.16 });
  }
  // ---------- the great hammer ----------
  const { x: ax, z: az, top } = AN; b.add(G.cyl(6.1, 6.5, 0.16, 28), STONE_D, xf(ax, 0.02, az), 'stone'); b.add(G.cyl(3.0, 3.2, 0.3, 24), STONE_L, xf(ax, 0.1, az + 0.1), 'floor'); leg(b, -1); leg(b, 1);
  b.add(G.rbox(6.0, 1.15, 1.75, 0.12, 1), IRON, xf(ax, 10.05, az), 'iron'); b.add(G.box(6.3, 0.2, 1.95), BRASS, xf(ax, 9.48, az), 'brass'); b.add(G.box(6.3, 0.2, 1.95), BRASS, xf(ax, 10.66, az), 'brass'); for (let i = -3; i <= 3; i++) if (Math.abs(i) > 1) for (const y of [9.75, 10.36]) b.add(G.sph(0.09, 7, 5), BRASS_L, xf(ax + i * 0.86, y, az + 0.9), 'brass');
  for (const s of [-1, 1]) { b.add(G.box(0.24, 4.4, 0.7), IRON_L, xf(ax + s * 1.46, 7.5, az), 'iron'); b.add(G.box(0.1, 4.4, 0.16), BRASS, xf(ax + s * 1.32, 7.5, az + 0.3), 'brass'); }
  b.add(G.cyl(1.16, 1.16, 3.3, 14), '#b57a42', xf(ax, 10.7, az), 'brass'); for (const y of [10.9, 12.3, 13.8]) b.add(G.cyl(1.32, 1.32, 0.24, 14), BRASS_L, xf(ax, y, az), 'brass'); b.add(G.dome(1.2, 16, 6), '#a86f3a', xf(ax, 14.0, az), 'brass'); b.add(G.cyl(0.2, 0.26, 0.9, 8), IRON, xf(ax, 15.0, az), 'iron'); b.add(G.cone(0.42, 0.36, 8), BRASS, xf(ax, 15.9, az), 'brass');
  b.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V3(ax + 1.1, 12.9, az), V3(ax + 2.6, 12.8, az - 0.3), V3(ax + 3.6, 11.4, az - 1), V3(ax + 4.6, 7, az - 2.4), V3(ax + 5.6, 3.6, az - 3.6)]), 22, 0.2, 7), BRASS, null, 'brass'); for (const [x, y, z] of [[2.6, 12.8, -0.3], [4.55, 7.2, -2.3]]) b.add(G.sph(0.3, 8, 6), BRASS_L, xf(ax + x, y, az + z), 'brass');
  // the emblem of the archipelago on the lintel
  b.add(new THREE.CylinderGeometry(0.82, 0.9, 0.24, 24).rotateX(Math.PI / 2), BRASS_L, xf(ax, 10.05, az + 0.95), 'brass'); b.add(new THREE.CylinderGeometry(0.68, 0.68, 0.1, 24).rotateX(Math.PI / 2), '#1c1f4e', xf(ax, 10.05, az + 1.06), 'plain');
  // anvil block, anvil, horn
  b.add(G.slab(3.3, 0.5, 2.4), IRON, xf(ax, 0.3, az), 'iron'); b.add(G.slab(2.0, 0.62, 1.4), IRON_L, xf(ax, 0.75, az), 'iron'); b.add(G.rbox(2.9, 0.72, 1.6, 0.08, 1), '#7d79a6', xf(ax, top - 0.36, az), 'metal'); b.add(G.cone(0.5, 1.1, 10), '#7d79a6', xf(ax - 1.4, top - 0.28, az, 0, 0, Math.PI / 2, 1), 'metal'); b.add(G.box(3.0, 0.1, 1.7), BRASS, xf(ax, top - 0.7, az), 'brass');
  // the frame of the dial: two brass arcs bolted on the legs, studs at both ends
  const cy = DIAL.y, dz = DIAL.z, arc = (r, t) => new THREE.TorusGeometry(r, t, 6, 44, DIAL.A * 2 + 0.24).rotateZ(Math.PI / 2 - DIAL.A - 0.12); b.add(arc(DIAL.r0 - 0.03, 0.07), BRASS_L, xf(ax, cy, dz), 'brass'); b.add(arc(DIAL.r1 + 0.04, 0.09), BRASS_L, xf(ax, cy, dz), 'brass'); b.add(new THREE.RingGeometry(DIAL.r0, DIAL.r1, 44, 1, Math.PI / 2 - DIAL.A - 0.1, DIAL.A * 2 + 0.2), '#191338', xf(ax, cy, dz + 0.02), 'plain'); for (const s of [-1, 1]) { const a = s * (DIAL.A + 0.13), r = (DIAL.r0 + DIAL.r1) / 2; b.add(G.box(1.0, 0.24, 0.3), BRASS, xf(ax + Math.sin(a) * r, cy + Math.cos(a) * r, dz, 0, 0, Math.PI / 2 - a), 'brass'); b.add(G.cyl(0.13, 0.13, 0.95, 7).rotateX(-Math.PI / 2), IRON_L, xf(ax + Math.sin(a) * r, cy + Math.cos(a) * r, dz - 0.95), 'iron'); }
  // river of lava from the hearth to the anvil
  for (const s of [-1, 1]) b.add(G.slab(0.34, 0.44, 6.6), STONE_D, xf(ax + s * 0.78, 0, -6.2), 'stone'); b.add(G.box(1.3, 0.1, 6.6), '#2a1d30', xf(ax, 0.06, -6.2), 'plain');
  // ---------- left: the bellows; right: the boiler ----------
  { const x = 6.1, z = -5.2; b.add(G.slab(2.1, 0.5, 4), STONE_D, xf(x, 0, z), 'stone'); b.add(new THREE.CylinderGeometry(1.25, 1.25, 3.5, 18).rotateX(Math.PI / 2), IRON, xf(x, 1.75, z), 'iron'); for (const q of [-1.6, -0.5, 0.6, 1.6]) b.add(G.tor(1.28, 0.09, 4, 15), BRASS, xf(x, 1.75, z + q), 'brass'); b.add(new THREE.CylinderGeometry(0.9, 0.9, 0.2, 18).rotateX(Math.PI / 2), IRON_L, xf(x, 1.75, z + 1.8), 'iron'); b.glow(new THREE.CircleGeometry(0.42, 14), '#ff8a3a', xf(x, 1.5, z + 1.92), 1.7); for (const q of [-0.2, 0, 0.2]) b.add(G.box(0.06, 0.8, 0.08), IRON, xf(x + q, 1.5, z + 1.95), 'iron'); b.add(new THREE.CylinderGeometry(0.24, 0.24, 0.12, 14).rotateX(Math.PI / 2), PAL.paper, xf(x + 0.5, 2.25, z + 1.88), 'plain'); b.add(G.cyl(0.34, 0.4, 3.2, 8), IRON, xf(x + 0.2, 2.7, z - 1), 'iron'); b.add(G.cone(0.6, 0.5, 8), BRASS, xf(x + 0.2, 5.9, z - 1), 'brass'); }
  b.add(G.slab(2.6, 0.7, 3.4), STONE_D, xf(-6.1, 0, -5.4), 'stone'); for (const s of [-1, 1]) b.add(G.slab(0.26, 3.4, 0.3), PAL.woodD, xf(-6.1 + s * 1.35, 0.4, -5.2), 'wood'); b.add(G.box(3.2, 0.26, 0.32), PAL.wood, xf(-6.1, 3.75, -5.2), 'wood');
  // ---------- the hatch from which the workbench rises, flush with the paving ----------
  { const [w, d] = [LIFT.w + 0.5, LIFT.d + 0.5]; b.add(G.box(w, 0.06, d), '#2c2140', xf(0, 0.1, LIFT.z), 'plain'); for (const s of [-1, 1]) { b.add(G.box(w + 0.4, 0.14, 0.2), BRASS, xf(0, 0.1, LIFT.z + s * (d / 2 + 0.1)), 'brass'); b.add(G.box(0.2, 0.14, d + 0.4), BRASS, xf(s * (w / 2 + 0.1), 0.1, LIFT.z), 'brass'); for (let i = 0; i < 4; i++) b.add(G.box(w / 8 - 0.05, 0.1, d - 0.08), i % 2 ? PAL.wood : '#a06d4e', xf(s * (w / 16 + i * w / 8), 0.1, LIFT.z), 'wood'); for (const q of [-1, 1]) b.add(G.cyl(0.16, 0.16, 0.12, 8), BRASS_L, xf(s * (w / 2 + 0.1), 0.1, LIFT.z + q * (d / 2 + 0.1)), 'brass'); } }
  // ---------- small life of a workshop ----------
  for (const [x, z] of [[-13.2, 4.4], [13.2, 4.4], [-12.6, -5.4], [12.6, -5.4], [-6.2, 12.4], [6.2, 12.4]]) arch.lamp(b, x, 0, z, 2.5, '#ffa04a');
  if (!lean) { crates(b, -11.2, 1.0, 4); for (let i = 0; i < 9; i++) b.add(G.box(1.1, 0.24, 0.42), i % 2 ? BRASS_L : BRASS, xf(-10.8 + (i % 3) * 0.02, 0.15 + Math.floor(i / 3) * 0.27, -3.0 + (i % 3) * 0.5, 0, Math.floor(i / 3) % 2 ? 0.08 : -0.05), 'brass'); }
  if (!lean) { const x = 10.9, z = -3.4; b.add(G.slab(2.6, 0.7, 1.3), PAL.woodD, xf(x, 0, z), 'wood'); for (let i = 0; i < (rich ? 26 : 14); i++) { const a = i * 2.4, r = 0.5 * Math.sqrt(i / 26); b.add(G.ico(0.17 + (i % 3) * 0.05, 0), i % 7 ? '#2a2236' : '#5a3a3a', xf(x + Math.cos(a) * r * 2, 0.72 + (1 - r) * 0.4, z + Math.sin(a) * r, i, i * 2), 'stone'); } barrel(b, 0.46, 1.1, xf(x - 0.4, 0, z + 1.7)); barrel(b, 0.42, 1, xf(x + 0.75, 0, z + 1.9, 0, 1)); b.add(G.cyl(0.36, 0.36, 0.04, 14), '#5fc8d8', xf(x - 0.4, 1.02, z + 1.7), 'plain'); for (let i = 0; i < 4; i++) b.add(G.cyl(0.035, 0.035, 1.9, 5), i % 2 ? PAL.wood : IRON_L, xf(x - 0.55 + i * 0.12, 0.8, z + 1.6 + (i % 2) * 0.12, 0.1 * (i - 1.5), 0, 0.12 * (i - 1.5)), i % 2 ? 'wood' : 'iron'); }
  // a rack of tongs and hammers against the left tower
  if (rich) { b.add(G.box(3, 0.14, 0.14), PAL.woodD, xf(-10.6, 2.5, -6.6, 0, 0.5), 'wood'); for (const s of [-1, 1]) b.add(G.slab(0.16, 2.6, 0.16), PAL.woodD, xf(-10.6 + s * 1.32, 0, -6.6 - s * 0.72), 'wood'); for (let i = 0; i < 6; i++) { const u = -1.1 + i * 0.44, x = -10.6 + u * 0.88, z = -6.6 - u * 0.48 + 0.1; b.add(G.cyl(0.035, 0.035, 1.25, 5), i % 3 ? PAL.wood : IRON_L, xf(x, 1.22, z), i % 3 ? 'wood' : 'iron'); b.add(i % 3 ? G.box(0.42, 0.22, 0.2) : G.tor(0.13, 0.04, 4, 10), i % 3 ? IRON_L : BRASS, xf(x, 1.2, z, 0, 0.5), i % 3 ? 'iron' : 'brass'); } }
  // garlands of lanterns between the hammer and the lamps
  const swag = (p, q, sag, n) => { rope(b, p, q, sag, 0.025, '#5b4a52', 14); const P = V3(...p), Q = V3(...q), M = P.clone().lerp(Q, 0.5); M.y -= sag * 2; const c = new THREE.QuadraticBezierCurve3(P, M, Q); for (let i = 1; i < n; i++) { const v = c.getPoint(i / n); b.add(G.box(0.2, 0.06, 0.2), IRON, xf(v.x, v.y - 0.08, v.z), 'iron'); b.glow(G.box(0.15, 0.22, 0.15), i % 3 ? PAL.lamp : '#ff8f5a', xf(v.x, v.y - 0.22, v.z), 1.5); } };
  if (!lean) for (const s of [-1, 1]) { swag([ax + s * 3.1, 10.3, az + 0.6], [s * 13.2, 3.3, 4.4], 1.3, 9); swag([ax + s * 3.1, 10.3, az - 0.5], [s * 9.1, 12.6, Z + 1.8], 0.9, 6); }
  arch.stairs(b, 0, 0, 14.2, 0, 7, 4.6, '#a894a4'); arch.house(b, -14.4, 0.2, -10.2, 0.7, 1.1, ROOF, '#d8b79a'); arch.house(b, 14.8, 0.1, -9.8, -0.8, 1, ROOF, '#d8b79a');
  g.add(b.build());

  // ---------- what moves ----------
  const lava = new THREE.Mesh(new THREE.PlaneGeometry(9.4, 8.6), energyMat('#ff7a1c', '#8f1508', { scale: 0.95, speed: 0.7, k: 0.72, flow: [0.1, 1] })); lava.position.set(0, 4.2, Z - 0.6); g.add(lava);
  const gut = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 7.4).rotateX(-Math.PI / 2), energyMat('#ffb03a', '#d4330f', { scale: 0.8, speed: 1.6, k: 1.4, flow: [0, 1] })); gut.position.set(ax, 0.2, -6.4); g.add(gut);
  const heat = glow('#ff7a2e', 19, 0.24); heat.position.set(0, 4.2, -8.6); g.add(heat); const L = new THREE.PointLight('#ff8a3a', 190, 34, 1.7), L0 = V3(0, 4.6, -7.2), L1 = V3(AN.x, 3.6, AN.z + 2.2); L.position.copy(L0); g.add(L);
  const g1 = gear(1.9, 16, 0.5, '#b07a4c'), g2 = gear(1.1, 10, 0.46, '#7d7aa8'); g1.position.set(6.4, 7.4, Z + 1.95); g2.position.set(6.4 - 2.1, 7.4 + 2.3, Z + 1.9); g.add(g1, g2);
  const head = new THREE.Group(); { const h = new Builder(); h.add(G.rbox(2.5, 1.5, 1.6, 0.1, 1), '#5a557f', xf(0, 0.95, 0), 'iron'); h.add(G.box(2.64, 0.26, 1.74), BRASS, xf(0, 1.42, 0), 'brass'); h.add(G.rbox(2.1, 0.44, 1.3, 0.07, 1), '#a8a4cc', xf(0, 0.12, 0), 'metal'); h.add(G.cyl(0.3, 0.3, 7.2, 10), '#c9c6e4', xf(0, 1.6, 0), 'metal'); h.add(G.box(0.34, 0.6, 1.0), IRON_L, xf(-1.34, 1.0, 0), 'iron'); h.add(G.box(0.34, 0.6, 1.0), IRON_L, xf(1.34, 1.0, 0), 'iron'); h.glow(G.box(1.3, 0.1, 0.05), '#ff9a2e', xf(0, 0.62, 0.82), 1.8); for (const s of [-1, 1]) h.add(G.sph(0.1, 7, 5), BRASS_L, xf(s * 0.9, 1.05, 0.82), 'brass'); head.add(h.build()); } head.position.set(ax, AN.rest, az); g.add(head);
  const bel = new THREE.Group(); { const h = new Builder(), S = new THREE.Shape(); S.moveTo(-0.2, 0.0); S.lineTo(-1.15, 1.0); S.quadraticCurveTo(0, 3.6, 1.15, 1.0); S.lineTo(0.2, 0); S.closePath(); h.add(new THREE.ExtrudeGeometry(S, { depth: 0.16, bevelEnabled: false, curveSegments: 8 }).rotateX(-Math.PI / 2), PAL.wood, null, 'wood'); h.add(new THREE.TorusGeometry(0.2, 0.06, 5, 12), BRASS, xf(0, 0.12, -2.3), 'brass'); bel.add(h.build()); } bel.position.set(-6.1, 1.7, -3.9); const bag = new THREE.Mesh(new THREE.CylinderGeometry(1, 0.9, 1, 14, 5, true).translate(0, 0.5, 0), newMat('#7a4a34', { kind: 'leather', side: THREE.DoubleSide })); { const p = bag.geometry.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i), k = 1 - 0.13 * (Math.round(y * 5) % 2); p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); } bag.geometry.computeVertexNormals(); } bag.position.set(-6.1, 0.7, -5.3); bag.castShadow = true; bag.scale.set(1.0, 1, 1.15); g.add(bel, bag);
  // the workbench: a steam lift brings it up through the hatch
  const table = new THREE.Group(); { const h = new Builder(), W = LIFT.w, D = LIFT.d; h.add(G.rbox(W, 0.34, D, 0.06, 1), '#8d6250', xf(0, 1.2, 0), 'wood'); h.add(G.rbox(W + 0.24, 0.14, D + 0.24, 0.05, 1), '#b98a5e', xf(0, 1.43, 0), 'wood'); for (const q of [-1, 1]) h.add(G.box(W + 0.26, 0.1, 0.08), BRASS, xf(0, 1.4, q * (D / 2 + 0.12)), 'brass'); for (const x of [-1, 1]) for (const z of [-1, 1]) { h.add(G.slab(0.42, 3.2, 0.42), PAL.woodD, xf(x * (W / 2 - 0.5), -1.9, z * (D / 2 - 0.45)), 'wood'); h.add(G.box(0.5, 0.16, 0.5), BRASS, xf(x * (W / 2 - 0.5), 0.75, z * (D / 2 - 0.45)), 'brass'); } for (const x of [-1.1, 1.1]) h.add(G.cyl(0.24, 0.24, 3, 10), '#c9c6e4', xf(x, -1.9, 0), 'metal'); h.add(G.box(W - 1, 0.18, 0.18), PAL.woodD, xf(0, 0.55, D / 2 - 0.45), 'wood');
    h.add(G.cyl(0.22, 0.26, 0.46, 10), BRASS, xf(-W / 2 + 0.4, 1.5, -D / 2 + 0.4), 'brass'); for (let i = 0; i < 3; i++) h.add(G.cyl(0.03, 0.03, 0.8, 5), i % 2 ? IRON_L : PAL.wood, xf(-W / 2 + 0.4 + (i - 1) * 0.08, 1.75, -D / 2 + 0.4, 0.2 * (i - 1), 0, 0.2 * (i - 1)), i % 2 ? 'iron' : 'wood'); crate(h, 0.46, xf(W / 2 - 0.45, 1.5, -D / 2 + 0.4, 0, 0.3)); h.add(G.rbox(3.2, 0.22, 1.5, 0.05, 1), '#a06d4e', xf(STEP.x, STEP.y - 0.11, STEP.z - LIFT.z), 'wood'); h.add(G.box(3.3, 0.1, 0.08), BRASS, xf(STEP.x, STEP.y - 0.1, STEP.z - LIFT.z + 0.76), 'brass'); for (const x of [-1.4, 1.4]) for (const z of [-0.55, 0.55]) h.add(G.slab(0.22, 3, 0.22), PAL.woodD, xf(STEP.x + x, STEP.y - 3.1, STEP.z - LIFT.z + z), 'wood'); table.add(h.build()); }
  table.position.set(0, LIFT.down, LIFT.z); table.visible = false; g.add(table);
  const emb = new THREE.Mesh(logoGeo(0.92, 0.06), glowMat(PAL.sysLight, 0.35)); emb.position.set(ax, 10.05, az + 1.12); g.add(emb);
  const D = dial(uniforms); g.add(D); const gS = gate(PAL.sys), gB = gate(PAL.btc); for (const [q, p] of [[gS, GATES.sys], [gB, GATES.btc]]) { q.position.set(p[0], 0, p[2]); q.rotation.y = p[3]; g.add(q); q.setOpen(0.25); }
  const nc = { n: lean ? 13 : 20 }, cS = new Chain(g, PAL.sys, ROUTE.sys, nc).fill(7, 0), cB = new Chain(g, PAL.btc, ROUTE.btc, nc).fill(11, 0.75);
  const lights = [[-1, PAL.sys], [1, PAL.btc]].map(([s, c]) => { const q = crystal(c, { size: 1.15 }); q.position.set(s * 9.1, 22.2, Z + 0.4); g.add(q); return q; });

  // wheels and bellows stand against the wall: their shadows would cost a pass and change nothing
  for (const o of [g1, g2, bel, bag]) o.traverse(m => { m.castShadow = false; }); if (lean) for (const q of [gS, gB]) q.children.at(-1).visible = false;
  let lit = 0, fire = 0, flash = 0, beat = 0, pump = 0; const O = {
    group: g, head, lava, dial: D, gS, gB, cS, cB, table, emblem: emb,
    setLit(k) { lit = k; lights[0].visible = k > 0; emb.material.color.copy(lum(PAL.sysLight, k ? 1.5 : 0.35)); cS.fill(k ? 16 : 7, k ? 0.8 : 0); cB.fill(k ? 16 : 11, 0.75); gS.setOpen(k ? 0.7 : 0.2); gB.setOpen(0.6); },
    /** heat 0..1: how hard the hearth burns, on top of its usual breath. f 0..1: the flash of a blow */
    fire(heat, f = 0) { fire = heat; flash = f; },
    /** one stroke of the bellows, in d seconds */
    pump(d = 1) { beat = 0; pump = d; },
    /** portrait screens see a narrow strip: gates and chains come closer to the hammer */
    route(sys, btc) { cS.route(sys || ROUTE.sys); cB.route(btc || ROUTE.btc); },
    gates(S = GATES.sys, B = GATES.btc, k = 1) { for (const [q, p] of [[gS, S], [gB, B]]) { q.position.set(p[0], p[1], p[2]); q.rotation.y = p[3]; q.scale.setScalar(k); } },
    /** the stage as it was found: called when the player leaves */
    reset() { while (table.children.length > 1) table.remove(table.children.at(-1)); O.route(); O.gates(); table.visible = false; table.position.y = LIFT.down; D.want = 0; D.clear(); D.c = 0; D.n = 0; pump = 0; O.setLit(lit); fire = 0; },
    update(dt, t) {
      g1.rotation.z += dt * (0.25 + lit * 0.35 + fire * 0.8); g2.rotation.z -= dt * (0.25 + lit * 0.35 + fire * 0.8) * 1.72; heat.material.opacity = 0.12 + Math.sin(t * 3.1) * 0.05 + Math.sin(t * 7.7) * 0.03 + fire * 0.05 + flash * 0.05; L.position.lerpVectors(L0, L1, Math.min(1, flash * 1.4)); L.intensity = 190 * (1 + Math.sin(t * 5.3) * 0.05 + Math.sin(t * 11.9) * 0.04) * (1 - 0.62 * flash) + fire * 45; lava.material.uniforms.uO.value = 1;
      const T = pump || 2.4; beat += dt; if (!pump && beat > T) beat = 0; const u = Math.min(1, beat / T), a = u < 0.45 ? Math.sin(u / 0.45 * Math.PI / 2) : Math.cos((u - 0.45) / 0.55 * Math.PI / 2); bag.scale.y = 1.75 - a * 1.05; bel.position.y = 0.72 + bag.scale.y; bel.rotation.x = -0.05 - (1 - a) * 0.12;
      lights.forEach((c, i) => { if (!c.visible) return; c.rotation.y = t * 0.8 + i; c.position.y = 22.2 + Math.sin(t + i * 2) * 0.3; }); D.tick(dt); cS.tick(dt, t); cB.tick(dt, t);
    } }; O.setLit(0); return O;
}
/** people at work around the hammer. Returns { ferro, mate, hop(k) } */
export function crew(ctx, { ferro = [-5.6, 0, 4.2, 0.6], mate = [4.7, 0, 3.0, -0.75], bellow = [-4.3, 0, -4.2, -2.0] } = {}) {
  const put = (v, p) => { v.position.set(p[0], p[1], p[2]); v.rotation.y = p[3]; ctx.add(v); return v; }, F = put(villager('#b4552d', { hat: 'helmet', scale: 1.4 }), ferro), lite = ctx.app.quality === 'low', all = [F];
  const M = mate && put(villager('#6a5aa8', { hat: 'helmet', scale: 1.2, lantern: false, seed: 41 }), mate), B = bellow && !lite && put(villager('#a8703a', { hat: 'bun', scale: 1.15, lantern: false, seed: 77 }), bellow); if (M) all.push(M); if (B) all.push(B);
  return { ferro: F, mate: M, bellow: B, all };
}
