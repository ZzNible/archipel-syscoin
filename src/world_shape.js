// The relief of the archipelago, as pure numbers. Everything is written in the coordinates of the stage of each
// island (x = right, z = towards the arriving boat, metres), then sampled once into a grid that the ground mesh,
// the sea and the boat all read: what you see is exactly what you fly over.
import { fbm, noise2, clamp, lerp, smooth, smin, smax } from './core/noise.js';

/** distance to a segment; segK: how far along it. No array is made: this runs millions of times */
let segK = 0; const segD = (x, z, ax, az, bx, bz) => { const dx = bx - ax, dz = bz - az, k = segK = clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)), u = x - ax - dx * k, v = z - az - dz * k; return Math.sqrt(u * u + v * v); };
export const PLAZA_Y = 4.6;
const hyp = (a, b) => Math.sqrt(a * a + b * b);
/** the box round a way: far from it nothing has to be measured */
const boxOf = (Q, m) => { const X = Q.map(p => p[0]), Z = Q.map(p => p[1]); return [Math.min(...X) - m, Math.max(...X) + m, Math.min(...Z) - m, Math.max(...Z) + m]; }, out4 = (b, x, z) => x < b[0] || x > b[1] || z < b[2] || z > b[3];
const hill = (x, z, cx, cz, r, h, p = 1.5) => { const d = hyp(x - cx, z - cz); return d < r ? Math.pow(1 - d / r, p) * h : 0; };
const mesa = (x, z, cx, cz, r, edge, h) => h * smooth(r + edge, r, hyp(x - cx, z - cz));
/** crests, but round ones: the root keeps the fold from being a blade */
const ridge = (x, z, f, s) => { const v = fbm(x * f - s, z * f + s, 2); return 1.16 - Math.sqrt(v * v + 0.008) * 2.1; };
/** flat steps with worn edges */
export const terrace = (h, step, sharp = 0.72) => { const q = h / step + 0.34 * Math.sin(h / step * 2.1 + 1), i = Math.floor(q); return h + (i + smooth(sharp, 1, q - i) - q) * step; };
const poly = (x, z, P) => { let b = 1e9, bi = 0, bk = 0; for (let i = 0; i < P.length - 1; i++) { const d = segD(x, z, P[i][0], P[i][1], P[i + 1][0], P[i + 1][1]); if (d < b) { b = d; bi = i; bk = segK; } } polyU = bi + bk; return b; }; let polyU = 0;

/**
 * coast   : mean radius, as a share of R.   lobes: [angle in degrees from the front, clockwise; width; metres]
 * spits   : low sand tongues [x0, z0, x1, z1, half width, height].   coves: [x, z, radius] bites in the coast
 * cliff(x, z) : 0 beach .. 1 cliff.   relief(x, z, n, out) : metres added to the meadow
 * paths   : worn ways [half width, [x, z]...].   ponds: [x, z, radius, level].   pads: flat ground for a house [x, z, r]
 * streams : [half width, depth, [x, z]...]
 */
/** the volcano of the first island, back left, so that it frames the lesson: x, z, height of the fire */
export const CRATER = [-20, -31, 24.4];
export const SHAPES = {
  forge: { R: 44, seed: 3, plaza: 15, coast: 0.86, rough: 0.1, lobes: [[-150, 44, 11], [60, 22, 5], [-50, 22, 2], [0, 14, 4]], coves: [[-24, 40, 13], [22, 44, 11], [44, -26, 9]], spits: [[32, -8, 53, -13, 5, 2.2], [-32, 18, -41, 33, 3.4, 1.1], [2, 36, 4, 50, 3.4, 1]], beach: 11, shelf: 9,
    cliff: (x, z) => smooth(-14, -32, z), relief: (x, z, n) => {
      const [X, Z] = CRATER, d = hyp(x - X, z - Z), a = Math.atan2(z - Z, x - X), c = clamp(1 - d / 27), ribs = noise2(a * 3.2 + 5, d * 0.05) * 2.6; let v = Math.pow(c, 1.32) * 40 + ribs * Math.sin(Math.PI * clamp(c * 1.25)) ;
      const lip = 6 + noise2(a * 1.4, 9) * 1.1; v = d < lip + 2 ? lerp(v, 16.5, smooth(lip + 0.4, lip - 3.2, d)) : v; return v + hill(x, z, -31, -1, 14, 4.5, 1) + n * 2; },
    streams: [[2.1, 2.2, [-26, -36], [-31, -41], [-37, -45], [-44, -50], [-53, -58]]], /* cuts the notch where the fire runs over */ ponds: [[-26, -6, 3.6, 8.4], [-31.5, -1.2, 3.8, 6.3], [-36, 5.4, 3.6, 3.7]], terr: [2.2, (x, z) => smooth(12, 3, hyp(x + 31, z + 1)) * 0.8],
    paths: [[1.2, [13, 6], [20, 8], [27, 9], [34, 14], [38, 21]], [0.9, [-13, 5], [-20, 7], [-27, 5]], [1.1, [0, 15], [2, 24], [-2, 33]]], pads: [[25, 4, 3], [31, 5.5, 3], [27, 15, 3.2], [35, 9, 2.6]] },

  phares: { R: 42, seed: 11, plaza: 17, view: [-0.20, 0.42], coast: 0.82, rough: 0.12, lobes: [[150, 22, 8], [-60, 22, -4], [30, 16, 5], [-140, 24, 5], [90, 16, 4]], coves: [[-40, 2, 13], [36, 22, 12], [2, -46, 11]], spits: [[-22, 34, -46, 30, 3.2, 1.3], [-46, 30, -57, 12, 3.4, 1.7], [-57, 12, -58, -9, 3, 1.4], [36, 4, 52, 4, 3.2, 1.3], [52, 4, 58, -10, 3.4, 1.7], [30, 34, 42, 33, 2.6, 1]], beach: 15, shelf: 26, lagoon: 3,
    cliff: (x, z) => smooth(24, 34, x * 0.55 - z * 0.84), relief: (x, z, n) => hill(x, z, 22, -31, 18, 11, 0.8) + hill(x, z, -20, -28, 15, 6, 1) + n * 1.6, terr: [2.6, (x, z) => smooth(18, 8, hyp(x - 24, z + 31))],
    ponds: [[13, 33, 2, 1.7], [17.5, 29.5, 1.7, 2.1], [9, 37.5, 1.6, 1.15]],
    paths: [[1.2, [0, 17], [-4, 27], [-12, 33], [-24, 34]], [1, [-16, 3], [-22, 4], [-28, 3]], [1.1, [16, 6], [24, 7], [36, 4]]], pads: [[26, 11, 3], [25, -2, 3]] },

  ancre: { R: 38, seed: 23, plaza: 15, view: [-0.16, 0.46], coast: 0.96, rough: 0.09, lobes: [[142, 15, 12], [185, 34, 5], [-72, 18, 5], [36, 16, 4], [-30, 14, 3]], coves: [[2, 43, 11], [43, -14, 12], [-38, -30, 11]], spits: [[-20, 32, -36, 38, 3.4, 1]], beach: 9, shelf: 6,
    cliff: (x, z) => Math.max(smooth(-8, -20, z), smooth(24, 32, x) * smooth(12, 2, z)), relief: (x, z, n) => smooth(-13, -25, z) * (13.5 + n * 3) + hill(x, z, 31, -33, 17, 9, 0.7) + smooth(-20, -29, x) * smooth(18, 4, z) * 6.5 + smooth(18, 30, x) * smooth(20, -6, z) * 3 + n * 1.2, terr: [3.4, (x, z) => smooth(-12, -22, z) * 0.85 + smooth(-18, -26, x) * 0.9],
    paths: [[1.1, [-14, 5], [-20, 8], [-26, 5], [-29, -4], [-26, -13], [-18, -24], [-8, -30]], [1.2, [0, 15], [-4, 23], [-15, 28], [-23, 32]], [1, [14, 6], [22, 9], [28, 8]]], pads: [[-24, 1, 2.8], [-32, 1, 2.8], [-33, -8, 2.8], [-24, -8, 2.8], [-29, 10, 3], [-9, -31, 4], [25, 14, 2.8]] },

  fourches: { R: 44, seed: 31, plaza: 15, coast: 0.93, rough: 0.12, lobes: [[180, 40, 8], [90, 24, 4], [-90, 24, 4], [-40, 14, 4]], coves: [[33, 38, 11], [-14, 47, 11]], spits: [[-30, 30, -45, 38, 3.4, 1], [10, 38, 14, 48, 3.4, 0.9]], beach: 9, shelf: 6,
    cliff: (x, z) => Math.max(smooth(-14, -26, z), smooth(26, 36, Math.abs(x)) * smooth(22, 8, z)), relief: (x, z, n) => { const s = Math.abs(x), r = ridge(x, z, 0.045, 31); return smooth(18, 30, s) * smooth(30, 10, z) * (12 + r * 6) + smooth(-17, -26, z) * (15 + r * 5) * smooth(46, 20, s) + hill(x, z, -12, -46, 20, 9, 1) + n * 1.5; }, terr: [3.1, (x, z) => clamp(smooth(-14, -22, z) + smooth(20, 27, Math.abs(x))) * 0.8],
    canyon: [[-62, -12], [-46, -22], [-28, -31], [-8, -34.5], [12, -33], [32, -29], [48, -18], [62, -6]], canyonW: 6.4,
    paths: [[1.2, [0, 15], [3, 24], [10, 31], [19, 35]], [1, [-14, 6], [-20, 12], [-27, 17]]], pads: [[-28, 19, 4], [23, 21, 3], [30, 25, 2.6]] },

  jumeaux: { R: 44, seed: 47, plaza: 17, coast: 0.92, rough: 0.09, lobes: [[-140, 26, 8], [130, 26, 8], [60, 16, 4], [-30, 16, 5], [90, 14, -4]], coves: [[34, 37, 9], [-46, 6, 9], [2, -46, 12]], spits: [[9, 36, 20, 52, 3.6, 0.9], [40, -6, 52, 2, 3.6, 1.3]], beach: 12, shelf: 10,
    cliff: (x, z) => smooth(-26, -36, z) * 0.9, relief: (x, z, n) => mesa(x, z, -25, -27, 5, 16, 9.5) + mesa(x, z, 28, -25, 7, 14, 6.5) + n * 2.6 + hill(x, z, 0, -36, 16, 4, 1), streams: [[1.1, 0.7, [-26, -13], [-31, -6], [-31, 3], [-28, 12], [-34, 19], [-40, 25], [-46, 30]]], ponds: [[-28.8, 13.8, 4.1, 1.7]],
    paths: [[1.2, [0, 17], [3, 27], [9, 36], [13, 43]], [1, [-16, 4], [-21, -4], [-21, -14], [-24, -21]], [1, [16, 5], [24, 7], [30, 13], [30, 18]], [0.8, [17, -4], [24, -12], [27, -20]]], pads: [[-25, -27, 4], [31, 18, 4], [24, 23, 3], [-21.6, 8.4, 3], [-24.9, 3.8, 2.8], [28, -25, 6]] },

  genesis: { R: 44, seed: 53, plaza: 17, view: [-0.16, 0.5], coast: 0.94, rough: 0.1, lobes: [[165, 30, 8], [100, 20, 6], [-55, 18, 5], [-125, 20, 4], [20, 14, 3]], coves: [[34, 34, 14], [-12, 49, 10], [-20, -47, 9]], spits: [[-26, 33, -40, 41, 3.4, 0.9], [44, 2, 56, 10, 3.4, 1.2]], beach: 10, shelf: 10,
    cliff: (x, z) => smooth(-10, -24, z), relief: (x, z, n) => { const b = smooth(-8, -32, z + Math.max(0, x) * 0.12); return b * 14.5 + smooth(24, 40, x) * smooth(18, -8, z) * 2.5 + n * 2; }, terr: [2.7, (x, z) => smooth(-6, -18, z) * 0.95],
    ponds: [[-27, -24, 4.8, 13.2], [-34, -18, 4.6, 10.4], [-29, -12.5, 4, 7.8], [-36.5, -8.5, 4.4, 5.6], [-31, -2.5, 3.8, 3.9], [-38, 1.5, 3.8, 2.4], [28, -22, 4, 10.6]], streams: [[1.2, 0.8, [28, -22], [35, -23], [41, -25.2], [46.5, -27]]],
    paths: [[1.2, [0, 17], [-3, 27], [-2, 38]], [1, [16, 4], [24, 4], [31, -2], [33, -11]], [0.9, [-16, 5], [-22, 7], [-27, 6]]], pads: [[27, 10, 3], [-24, 12, 3]] },

  pali: { R: 40, seed: 67, plaza: 15, coast: 0.93, rough: 0.09, lobes: [[142, 22, 8], [-140, 20, 6], [80, 20, 7], [-42, 14, 5], [12, 12, 3]], coves: [[-43, 12, 12], [28, 36, 10], [-2, -44, 11]], spits: [[-22, 30, -34, 42, 3.2, 0.9]], beach: 10, shelf: 9,
    cliff: (x, z) => smooth(-20, -30, z), relief: (x, z, n) => mesa(x, z, 27.5, -27, 5, 14, 9.5) + hill(x, z, -20, -28, 17, 6, 0.9) + n * 1.8, ponds: [[28, 3, 7.4, 4], [-25, 8, 3, 4.1]], streams: [[1, 0.6, [26, -16], [28, -11], [28, -4]], [1, 0.6, [32, 8], [38, 13], [46, 18]]],
    paths: [[1.1, [0, 15], [2, 24], [8, 29], [10, 36]], [1, [14, -6], [20, -9], [24, -17], [26, -23]], [1, [-14, -2], [-22, 0], [-27, -3]], [0.8, [14, 7], [19, 9], [22, 14], [30, 14]]], pads: [[27.5, -27, 4.4], [-28, -4, 3.6], [-22, -17, 3], [32, 17, 2.6]] },

  observatoire: { R: 78, seed: 5, plaza: 14, py: 26, view: [-0.80, 0.86], coast: 0.86, rough: 0.12, lobes: [[180, 40, 10], [58, 22, 11], [-28, 14, 8], [100, 14, -5]], coves: [[-76, 20, 20], [28, 78, 15], [82, -6, 15], [-22, 84, 12]], spits: [[-26, 70, -44, 78, 4, 1.1], [70, 34, 84, 40, 4, 1.2]], beach: 13, shelf: 9, blend: 11,
    cliff: (x, z) => Math.max(smooth(-20, -46, z), smooth(-34, -52, x) * smooth(4, -10, z)), relief: (x, z, n, out) => {
      const r = hyp(x, z), c = clamp(1 - r / 60), rg = ridge(x, z, 0.045, 5); let v = Math.pow(c, 1.5) * 31 + rg * 5.5 * smooth(0.02, 0.4, c) * smooth(16, 26, r) + Math.max(0, n) * 4 * smooth(18, 34, r);
      const back = smooth(-26, -44, z), peak = Math.max(hill(x, z, -27, -52, 32, 45, 1.12), hill(x, z, 31, -52, 28, 34, 1.12), hill(x, z, -2, -56, 26, 26, 1), hill(x, z, 46, -46, 22, 22, 1.1)); v = Math.max(v, 0) + back * (peak + ridge(x, z, 0.075, 9) * 4.2 * clamp(peak / 14)); return v; }, terr: [3.6, (x, z) => 0.55 * smooth(20, 34, hyp(x, z)) * smooth(26, 8, z)],
    canyon: [[-92, -14], [-72, -30], [-52, -45], [-30, -54], [-4, -56.5], [22, -55], [46, -46], [66, -32], [88, -16]], canyonW: 8.2, roof: [2.92, 5.62, 17],
    streams: [[1.6, 0.9, [-19, 4], [-27, 6], [-34, 5], [-41, 9], [-50, 10], [-60, 14]]], ponds: [[-28, 6, 3.6, 17.6], [-42, 9, 4.6, 9.4], [-54, 11, 4.4, 3.4]],
    paths: [[1.7, [0, 16], [-1.5, 30], [-2, 44], [0, 58], [4, 68]], [1.3, [4, 60], [18, 58], [34, 50], [50, 38], [60, 32]], [1.1, [13, 8], [22, 14], [33, 14], [42, 20], [50, 32]]], pads: [[44, 44, 4], [52, 40, 4], [57, 27, 4], [47, 31, 3.4], [38, 38, 3], [36, 52, 3.4], [24, 16, 3.2], [-34, 34, 4]] },
};

export const pol = (deg, r) => [Math.cos(deg * Math.PI / 180) * r, Math.sin(deg * Math.PI / 180) * r];
/**
 * Every island has a flat plaza (radius `plaza`) whose centre is the origin of the level stage.
 * They follow the story, one walk around the bay without a crossing, the observatory last, in the middle.
 * face: where the front looks, in degrees on the chart. The sun sets at 216, the moon rises at 240, and the camera of a lesson stands in front of the stage:
 * with these angles the light always comes over its shoulder, 45 to 75 degrees aside, and what lies behind the stage is the open sea.
 */
export const ISLES = {
  forge: { p: pol(18, 172), r: 44, seed: 3, plaza: 15, face: 170, style: 'volcano' },
  fourches: { p: pol(-32, 172), r: 44, seed: 31, plaza: 15, face: 148, style: 'gorge' },
  phares: { p: pol(-82, 172), r: 42, seed: 11, plaza: 17, face: 170, style: 'reef' },
  jumeaux: { p: pol(-131, 172), r: 44, seed: 47, plaza: 17, face: 140, style: 'meadow' },
  genesis: { p: pol(178, 172), r: 44, seed: 53, plaza: 17, face: -80, style: 'terrace' },
  ancre: { p: pol(129, 172), r: 38, seed: 23, plaza: 15, face: -80, style: 'cliff' },
  pali: { p: pol(82, 172), r: 40, seed: 67, plaza: 15, face: -70, style: 'garden' },
  observatoire: { p: [0, 0], r: 78, seed: 5, plaza: 14, face: -57, style: 'peak' },
};
for (const k in ISLES) { const I = ISLES[k], a = Math.PI / 2 - I.face * Math.PI / 180; I.ry = a; I.cs = Math.cos(a); I.sn = Math.sin(a); }
/** stage coordinates of an island -> the sea chart, and back */
export const toWorld = (k, x, z) => { const I = ISLES[k]; return [I.p[0] + x * I.cs + z * I.sn, I.p[1] - x * I.sn + z * I.cs]; };
export const toStage = (k, X, Z) => { const I = ISLES[k], x = X - I.p[0], z = Z - I.p[1]; return [x * I.cs - z * I.sn, x * I.sn + z * I.cs]; };

/** centres of the small lands: outside the ring of the islands, or well inside it, never on the way from one lesson to the next */
export const ISLET_POS = { winter: pol(-7, 232), tiny: pol(41, 176), needle: pol(-122, 262), temple: pol(52, 240), cairn: pol(-157, 118) };

/** small lands between the big ones: no plaza, no chapter, only a surprise */
export const ISLETS = {
  winter: { R: 17, seed: 71, coast: 0.95, rough: 0.1, wild: true, base: 1.6, lobes: [[70, 30, 3], [-110, 30, 2]], coves: [], spits: [[-6, 14, -14, 21, 2.2, 0.8]], beach: 5, shelf: 5, cliff: (x, z) => smooth(4, -4, z) * 0.8, relief: (x, z, n) => hill(x, z, 1, -4, 15, 19, 0.85) + hill(x, z, -8, 1, 8, 6, 1) + ridge(x, z, 0.12, 4) * 1.6 * smooth(14, 6, hyp(x, z + 3)) + n, canyon: [[-24, -9], [-9, -5], [1, -3], [11, -5], [24, -10]], canyonW: 3.7, roof: [1.02, 2.98, 9.2] },
  tiny: { R: 6, seed: 77, coast: 0.95, rough: 0.14, wild: true, base: 0.9, lobes: [], coves: [[5.5, 3, 2.4]], spits: [[-3, 3, -9, 6, 1.2, 0.5]], beach: 3.4, shelf: 7, cliff: () => 0, relief: (x, z) => hill(x, z, 0, 0, 5, 1, 1) },
  needle: { R: 7, seed: 83, clefts: [[60, 3.3, 1.45], [-30, 3.1, 1.4], [-97, 3.2, 1.4], [-165, 2.9, 1.3], [93, 1.8, 0.8]], coast: 0.86, rough: 0.12, wild: true, base: 15.5, lobes: [], coves: [], spits: [], beach: 2, shelf: 4, cliff: () => 1, relief: (x, z, n) => n * 0.6, pads: [[0, 0, 3.6]] },
  temple: { R: 20, seed: 91, coast: 0.62, rough: 0.12, wild: true, base: -2.6, lobes: [], coves: [], spits: [], beach: 1, shelf: 12, lagoon: 2.7, pass: 4.6, cliff: () => 0, relief: () => 0 },
  cairn: { R: 11, seed: 97, coast: 0.92, rough: 0.12, wild: true, base: 2.2, lobes: [[40, 30, 2]], coves: [[-9, 5, 4]], spits: [[5, 8, 12, 13, 1.6, 0.6]], beach: 4, shelf: 6, cliff: (x, z) => smooth(0, -5, z) * 0.9, relief: (x, z, n) => mesa(x, z, 1, -2, 3, 6, 4.4) + n, pads: [[1, -2, 3.4]] },
};
function stats(S) { // positions along a path, with a smoothed height for each
  return P => { const out = []; for (let i = 0; i < P.length - 1; i++) { const L = hyp(P[i + 1][0] - P[i][0], P[i + 1][1] - P[i][1]), n = Math.max(1, Math.round(L / 1.6)); for (let k = 0; k < n; k++) out.push([lerp(P[i][0], P[i + 1][0], k / n), lerp(P[i][1], P[i + 1][1], k / n)]); } out.push(P[P.length - 1]); void S; return out; };
}
/** Behind a lesson the land stays low: the eye of the player (20 m in front of the plaza) meets a meadow, the sea and the sky. 1 in the middle of that window, 0 on its sides, where the hills frame it. S.view = its two sides, as slopes from that eye */
export const opening = (S, x, z) => { if (S.wild) return 0; const a = S.view ? S.view[0] : -0.16, b = S.view ? S.view[1] : 0.30, t = x / (22 - z); return smooth(-S.plaza * 0.4, -S.plaza - 4, z) * smooth(a - 0.17, a, t) * smooth(b + 0.17, b, t); };
/** the island before paths, ponds and houses touch it. Returns metres above the sea. d (optional) receives the distance to the coast */
/** the deep vertical cracks of a lone rock, clefts [where (degrees), how deep, how wide (metres)]: how far the wall steps back here ; cleftAt.k: 0 outside .. 1 at the bottom of one */
function cleftAt(S, a, r) { let d = 0, k = 0; const out = smooth(0.32, 0.74, r / S.R); /* the heart of the rock stays whole */ if (out) for (const C of S.clefts) { let e = Math.abs(a - C[0] / 57.29578) % 6.28319; if (e > 3.14159) e = 6.28319 - e; e *= r / C[2]; if (e < 3) { const g = Math.exp(-e * e) * out; d += C[1] * g; if (g > k) k = g; } } cleftAt.k = k; return d; }
export function rawHeight(S, x, z, o) {
  const r = hyp(x, z), py = S.py || PLAZA_Y; if (!S.wild && r < S.plaza - 0.5) { if (o) o.d = S.R; return py - 0.05; }
  const a = Math.atan2(x, z), ca = Math.cos(a), sa = Math.sin(a), s = S.seed;
  let Rc = S.R * (S.coast + S.rough * fbm(ca * 1.4 + s, sa * 1.4 + s * 2, 2) + 0.02 * noise2(ca * 4 + s, sa * 4)); for (let i = 0; i < S.lobes.length; i++) { const L = S.lobes[i], g = L[0], w = L[1], m = L[2]; let e = Math.abs(a * 57.29578 - g) % 360; if (e > 180) e = 360 - e; Rc += m * Math.exp(-e * e / (w * w)); }
  let D = Rc - r + noise2(x * 0.15 + s, z * 0.15) * 0.5; for (let i = 0; i < S.coves.length; i++) { const C = S.coves[i]; D = smin(D, hyp(x - C[0], z - C[1]) - C[2], 5); }
  const cl = S.cliff(x, z); if (cl > 0.02 && D > -9 && D < 14) { const g = noise2(x * 0.13 + s, z * 0.13 - s), v = noise2(x * 0.31 - s, z * 0.31); D += cl * (1.9 - Math.sqrt(g * g + 0.004) * 6.2 + v * 0.8) * (S.wild ? 0.4 : 1) * smooth(13, 5, D); if (S.clefts) D -= cleftAt(S, a, r); } // buttresses, and gullies between them
  let main = D, sh = 0.9; for (let i = 0; i < S.spits.length; i++) { const P = S.spits[i], w = P[4], h = P[5], d = segD(x, z, P[0], P[1], P[2], P[3]); if (w * 1.35 - d < D - 3.5) continue; const e = w * (0.8 + 0.5 * noise2(x * 0.12 + s, z * 0.12)) - d; if (e > D - 3) sh = Math.max(sh, h); D = smax(D, e, 3.5); }
  let h = 0; if (D > 0) { // hills, terraces and meadows exist on land only: nothing is worked out for the sea bed
  const out = S.wild ? 1 : smooth(S.plaza + 0.5, S.plaza + 13, r), n = fbm(x * 0.045 + s, z * 0.045 - s, 2);
  h = (S.base ?? (S.py ? 5 : PLAZA_Y * 0.84)) + S.relief(x, z, n, out) * out;
  if (S.terr) { const k = S.terr[1](x, z); if (k > 0.01) h = lerp(h, terrace(h + noise2(x * 0.06 + 3, z * 0.06) * 1.2, S.terr[0]), k * (S.wild ? 1 : smooth(S.plaza + 2, S.plaza + 9, r))); }
  if (h > 1 && r > (S.plaza || 0) + 1) h += (noise2(x * 0.21 + s, z * 0.21) * 0.30 + noise2(x * 0.52, z * 0.52 + s) * 0.13) * (S.wild ? 0.5 : smooth(S.plaza + 1, S.plaza + 8, r)); // a meadow is never a carpet
  { const k = opening(S, x, z); if (k > 0) h = lerp(h, Math.min(h, py - 0.55 - 0.085 * Math.max(0, r - S.plaza) + n * 0.5), k); }
  const low = Math.min(0.22 + D * 0.1, sh) + noise2(x * 0.2, z * 0.2) * 0.12 * clamp(D), w = lerp(S.beach, 2.6, cl); h = lerp(low, h, smooth(lerp(1.6, 0.1, cl), w + 1.5, main)); h = Math.min(h, D * lerp(0.9, 9, cl) + 0.05); if (h > 0.9 && h < 2.4) h += 0.30 * (smooth(1.24, 1.46, h) - smooth(0.9, 2.4, h)); /* the turf ends with a small step above the sand */ }
  else { const q = -D, L = lerp(S.shelf, 4, cl); h = S.lagoon ? -lerp(Math.min(q * 0.85, S.lagoon + noise2(x * 0.1, z * 0.1) * 0.5), 9.5, smooth(S.shelf * 0.62, S.shelf * 1.25, q)) : -9.5 * (1 - Math.exp(-q / L)) * lerp(1, 1.05, cl); }
  if (S.pass && z > 0) h = Math.min(h, lerp(-2.2, Math.max(h, -2.2), smooth(S.pass * 0.7, S.pass * 1.4, Math.abs(x + noise2(z * 0.3, s) * 0.8)))); // a way in for the sea
  if (o) o.d = D;
  return S.wild ? h : lerp(py - 0.05, h, smooth(S.plaza - 0.5, S.plaza + (S.blend || 7), r));
}

/** the shore of a basin in one direction: a (sine on x), its distance from the middle */
export const brim = (x, z, r, a) => { const n = q => noise2(q * 1.6 + x, 2), s = smooth(2.5, Math.PI, Math.abs(a)); return r * (1 + 0.13 * (s ? lerp(n(a), (n(Math.PI) + n(-Math.PI)) / 2, s) : n(a))); }; /* both ends of the line meet */
/** the direction in which basin i pours into the next one of the list, or null */
export const lipOf = (P, i) => { const a = P?.[i], b = P?.[i + 1]; if (!a || !b || a[3] - b[3] < 0.6) return null; const x = b[0] - a[0], z = b[1] - a[1], l = hyp(x, z); return l < a[2] + b[2] + 2 ? [x / l, z / l, l] : null; };
/** 0 in front of the lip of a basin, 1 along its banks. x, z: from the middle of the basin */
export const openAt = (lip, x, z) => lip && x * lip[0] + z * lip[1] > 0 ? smooth(1.1, 2.1, Math.abs(x * lip[1] - z * lip[0])) : 1;
/** how deep in a crack of the cliffs a point stands, or null for an island without cracks */
export const cleftOf = S => S.clefts ? (x, z) => { cleftAt(S, Math.atan2(x, z), hyp(x, z)); return cleftAt.k; } : null;
/** samples the island once. Cells are `cell` metres wide, the grid is centred on the plaza. */
export function* sampling(k, cell = 0.75) {
  const S = SHAPES[k] || ISLETS[k], ext = S.R * 1.42, N = Math.ceil(ext * 2 / cell) + 1, H = new Float32Array(N * N).fill(-10), way = new Float32Array(N * N), soft = new Uint8Array(N * N).fill(1), calm = new Uint8Array(N * N), top = S.roof ? new Float32Array(N * N).fill(-99) : null, raw = S.roof ? new Float32Array(N * N).fill(-10) : null, at = i => -ext + i * cell;
  const base = (x, z) => rawHeight(S, x, z); const dens = stats(S);
  const paths = (S.paths || []).map(p => { const q = dens(p.slice(1)), y = q.map(([x, z]) => Math.max(base(x, z), 0.5)), ys = y.map((_, i) => { let s = 0, c = 0; for (let j = -3; j <= 3; j++) if (y[i + j] != null) { s += y[i + j]; c++; } return s / c; }); return { w: p[0], q, y: ys, box: boxOf(q, 5.6) }; });
  const streams = (S.streams || []).map(p => { const q = dens(p.slice(2)); let y = 99; const y0 = q.map(([x, z]) => y = Math.min(y, base(x, z))), ys = y0.map((_, i) => { let a = 0, c = 0; for (let j = -3; j <= 3; j++) { const u = y0[clamp(i + j, 0, y0.length - 1)]; a += u; c++; } return a / c; });
    // the water: level with every pond on the way, and never uphill
    const f = p[1] - 0.32, pond = q.map(([x, z]) => (S.ponds || []).find(o => hyp(x - o[0], z - o[1]) < o[2] * 0.96)?.[3]); let lv = -99; for (let i = q.length - 1; i >= 0; i--) { if (pond[i] != null) lv = pond[i]; ys[i] = pond[i] != null ? lv + f : Math.max(ys[i], lv + f); } for (let i = 1; i < q.length; i++) ys[i] = Math.min(ys[i], ys[i - 1]);
    return { w: p[0], dig: p[1], q, y: ys, box: boxOf(q, p[0] + 3.2) }; });
  const pads = (S.pads || []).map(([x, z, r]) => ({ x, z, r, y: Math.max(1.3, (base(x, z) * 2 + base(x + r * 0.6, z) + base(x - r * 0.6, z) + base(x, z + r * 0.6) + base(x, z - r * 0.6)) / 6) }));
  /* from the lowest to the highest: a basin keeps its rim above the next one, with a lip where its water goes over */ const cw = S.canyonW, ponds = (S.ponds || []).map((p, i, P) => [...p, lipOf(P, i)]).sort((a, b) => a[3] - b[3]), gorge = S.canyon && boxOf(S.canyon, cw + 4.2);
  /** the point of a way that is closest to a cell, as (i, j) => square of the distance, and its number in `at0`: a way has few points and an island many cells, so every point marks the cells less than R metres from it */
  let at0 = 0; const nearest = (p, R) => {
    const q = p.q, lo = v => clamp(Math.floor((v - R + ext) / cell), 0, N - 1), hi = v => clamp(Math.ceil((v + R + ext) / cell), 0, N - 1), i0 = lo(p.box[0]), i1 = hi(p.box[1]), j0 = lo(p.box[2]), j1 = hi(p.box[3]), w = i1 - i0 + 1, D = new Float64Array(w * (j1 - j0 + 1)).fill(1e9), K = new Uint16Array(D.length);
    for (let k = 0; k < q.length; k++) { const X = q[k][0], Z = q[k][1], a = lo(X), b = hi(X), e = hi(Z); for (let j = lo(Z); j <= e; j++) { const dz = Z - at(j); for (let i = a, c = (j - j0) * w + a - i0; i <= b; i++, c++) { const dx = X - at(i), d = dx * dx + dz * dz; if (d < D[c]) { D[c] = d; K[c] = k; } } } }
    return (i, j) => { if (i < i0 || i > i1 || j < j0 || j > j1) return 1e9; const c = (j - j0) * w + i - i0; at0 = K[c]; return D[c]; };
  }, byPath = paths.map(p => nearest(p, 5.48)), byStream = streams.map(p => nearest(p, p.w + 3));
  yield 'ways'; const row = j => { for (let i = 0; i < N; i++) {
    const x = at(i), z = at(j), r = hyp(x, z), id = j * N + i; if (r > ext) continue; let h = rawHeight(S, x, z);
    if ((S.wild || r > S.plaza - 1) && h > -3) {
      const cut = S.clefts ? cleftAt(S, Math.atan2(x, z), r) : 0; for (const p of pads) { const d = hyp(x - p.x, z - p.z) + cut; /* a crack goes up to the rim of the flat place */ if (d < p.r + 3) calm[id] = 1; if (d < p.r + 3) h = lerp(h, p.y, smooth(p.r + 2.6, p.r - 0.2, d)); }
      for (let m = 0; m < paths.length; m++) { const p = paths[m], b = byPath[m](i, j), bi = at0; if (b < 30) { const A = p.q[Math.max(0, bi - 1)], M = p.q[bi], B = p.q[Math.min(p.q.length - 1, bi + 1)], d1 = segD(x, z, A[0], A[1], M[0], M[1]), k1 = segK, d2 = segD(x, z, M[0], M[1], B[0], B[1]), k2 = segK, f = d1 < d2 ? bi - 1 + k1 : bi + k2, d = Math.min(d1, d2), i0 = clamp(Math.floor(f), 0, p.y.length - 1), i1 = Math.min(i0 + 1, p.y.length - 1), y = lerp(p.y[i0], p.y[i1], clamp(f - i0)), w = p.w + noise2(x * 0.4, z * 0.4) * 0.3; if (h > 0.3) h = lerp(h, Math.min(y, h + 3), smooth(w + 2.4, w * 0.8, d) * smooth(S.plaza - 0.2, S.plaza + 3, r)); way[id] = Math.max(way[id], clamp(0.5 + (w - d) * 0.3)); /* a distance, not a mask: its edge stays clean between two samples */ } }
      let wet = false, below = false;
      for (const [px, pz, pr, lv, lip] of ponds) {
        const X = x - px, Z = z - pz, d = hyp(X, Z); if (d > pr * 1.1301 + 3.2) continue; const e = brim(px, pz, pr, Math.atan2(X, Z)); if (d < e + 1.9) soft[id] = 0; if (d < e + 3.2) calm[id] = 1; if (d >= e + 3) continue;
        if (d < e) { wet = true; h = lv - 1.1 * (1 - (d / e) ** 2); }
        else { const g = openAt(lip, X, Z), a = e + (h < lv + 0.25 ? lerp(0.3, 1.35, g) : 0.4); h = lerp(lerp(lv - 0.3, Math.max(lv + 0.25, Math.min(h, lv + 0.5)), g), h, smooth(a, below ? a + 1.05 : e + 3, d)); }
        below = true; // where the ground is lower than the water, a bank wide enough for the net of the mesh to hold it. Above a lower basin it ends in a wall
      }
      for (let m = 0; m < streams.length; m++) {
        const p = streams[m], Q = p.q, b = Math.sqrt(byStream[m](i, j)), bi = at0; if (b >= p.w + 3) continue; if (b < p.w + 1.4) soft[id] = 0; calm[id] = 1;
        const a = Math.max(0, bi - 1), c = Math.min(Q.length - 1, bi + 1), d1 = segD(x, z, Q[a][0], Q[a][1], Q[bi][0], Q[bi][1]), k1 = segK, d2 = segD(x, z, Q[bi][0], Q[bi][1], Q[c][0], Q[c][1]), k2 = segK, first = d1 < d2, d = Math.min(d1, d2, b), y0 = p.y[first ? a : bi], y1 = p.y[first ? bi : c], drop = (p.y[a] - p.y[c]) / (hyp(Q[a][0] - Q[c][0], Q[a][1] - Q[c][1]) || 1);
        const yb = lerp(y0, y1, first ? k1 : k2) - p.dig - clamp((drop - 0.4) * 1.1, 0, 2.2); // steep water hangs in front of the rock
        h = lerp(wet ? Math.min(h, yb) : Math.min(yb, Math.max(h, yb - 0.6)), h, smooth(p.w * 1.1, p.w + 2, d)); if (d < p.w + 0.5 && !wet) h = Math.max(h, yb - 0.05);
      }
    }
    if (raw) raw[id] = h; if (gorge && !out4(gorge, x, z)) { const d = poly(x, z, S.canyon), u = polyU; if (d < cw + 4.11) { const w = cw + noise2(x * 0.11, z * 0.11) * 1.1, floor = -3.2 + noise2(x * 0.2, z * 0.2) * 0.5; if (S.roof && d < w + 2.4) soft[id] = 0; if (d < w + 3) { const cut = lerp(floor, h, smooth(w - 1.4, w + 1.3, d)); if (cut < h) { if (top && u > S.roof[0] && u < S.roof[1]) top[id] = h; h = cut; } } } }
    if (r > S.R * 1.13 && h > -3) h = lerp(h, -3.2, smooth(S.R * 1.13, S.R * 1.3, r + noise2(x * 0.12, z * 0.12) * 1.5)); // sand banks sink before the end of the mesh
    H[id] = h;
  } };
  for (let j = 0; j < N; j++) { row(j); if (j % 10 === 9) yield 'grid'; }
  // the sea has polished everything: two passes of a small blur round every edge, except at the lip of the water and of the caves
  const T = new Float32Array(H.length), worn = new Int32Array(H.length); let n = 0; for (let z = 1; z < N - 1; z++) for (let x = 1; x < N - 1; x++) if (soft[z * N + x] && hyp(at(x), at(z)) > (S.plaza || -1)) worn[n++] = z * N + x;
  for (let q = 0; q < 2; q++) for (const [A, B, d] of [[H, T, 1], [T, H, N]]) { yield 'grid'; B.set(A); for (let k = 0; k < n; k++) { const i = worn[k]; B[i] = (A[i - d] + 2 * A[i] + A[i + d]) / 4; } }
  return { S, k, ext, N, cell, H, way, top, raw, calm, paths, streams, pads, cleft: cleftOf(S) };
}
const bil = (A, G, x, z) => { const u = (x + G.ext) / G.cell, v = (z + G.ext) / G.cell, i = Math.floor(u), j = Math.floor(v); if (i < 0 || j < 0 || i >= G.N - 1 || j >= G.N - 1) return -10; const a = u - i, b = v - j, k = j * G.N + i; return (A[k] * (1 - a) + A[k + 1] * a) * (1 - b) + (A[k + G.N] * (1 - a) + A[k + G.N + 1] * a) * b; };
export const gridAt = (G, x, z) => bil(G.H, G, x, z);
export const wayAt = (G, x, z) => Math.max(0, bil(G.way, G, x, z));
