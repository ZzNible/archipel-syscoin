// The relief of an island, in numbers only: the grid of its heights, its ground with the crust of its cliffs, the roof of its cave.
// Nothing here knows how to draw, so that another thread can do this work while the first pictures are shown (relief_worker.js, world_quarry.js). world_terrain.js makes meshes of it.
import { clamp, lerp, smooth, noise2, noise3 } from './core/noise.js';
import { SHAPES, sampling, gridAt, wayAt, cleftOf, ISLETS, brim, lipOf, openAt } from './world_shape.js';
import { face, seen, creasing, crusting, falling, baring, bareAt, leanAt } from './world_rock.js';
import { drain } from './core/works.js';

/** how fine the merged shapes are: 2 computers, 1 phones, 0 small phones. Set once, before anything is made */
export const FINE = { level: 2 };
const grids = {}, cells = k => SHAPES[k] ? 0.75 : 0.6;
/** the grid of an island or an islet, made at once if it is not there yet */
export const gridOf = k => grids[k] ||= drain(sampling(k, cells(k)));
/** the same, or nothing when nobody has made it yet: for whoever only asks how high the ground is here */
export const gridIf = k => grids[k] || null;
export function* gridding(k) { if (grids[k]) return grids[k]; const g = yield* sampling(k, cells(k)); return grids[k] ||= g; }
/** a grid made by another thread: numbers travel, functions do not */
export const pack = G => { const { S, cleft, ...rest } = G; return rest; };
export const unpack = G => { const S = SHAPES[G.k] || ISLETS[G.k]; return grids[G.k] ||= { ...G, S, cleft: cleftOf(S) }; };

/** the edge of the turf, one law for the ground and for the stone that comes through it. b: how bare, L: how flat. rock: a slope from turf (under 0) to stone (over 1) that never lies flat near the edge, so that the paint reads in it how many metres away the edge is ; dive: how far the turf has gone down its bank */
const edge = { rock: 0, dive: 0 }, edgeOf = (b, L) => { const mild = smooth(0.80, 0.92, L); edge.rock = clamp((b - lerp(0.26, 0.44, mild)) / 0.30 + 1.7 * smooth(0.70, 0.52, L), -1.5, 1.6); edge.dive = smooth(lerp(0.45, 0.63, mild), lerp(0.85, 0.88, mild), b); return edge; };
/** the ground of an island in one piece: turf, paths and beaches on a round net whose rings follow the water line, then the broken crust of the cliffs and what has fallen from them (world_rock.js) */
export function* grounding(k, step = 1) {
  const G = yield* gridding(k), S = G.S, H = (x, z) => gridAt(G, x, z), wild = !SHAPES[k], large = S.R > 60, r0 = wild ? 0 : S.plaza - 2.2, dr = (wild ? 0.66 : large ? 1.2 : 0.90) * step, R1 = S.R * 1.32, NR = Math.ceil((R1 - r0) / dr) & ~1, NA = Math.round(Math.PI * 2 * S.R * 0.94 / ((wild ? 0.86 : large ? 1.5 : 1.22) * step) / 2) * 2, n = (NR + 1) * NA;
  yield* baring(G, S === SHAPES.forge ? (x, z, y) => smooth(11, 18, y) : null); const e = 0.7, dig = new Float32Array(n), CS = [0, 1, 2, 3, 4, 5].map(q => [Math.cos(q * 1.047), Math.sin(q * 1.047)]);
  // crust: cells of the near and of the far drawing
  const c1 = (wild ? 0.75 : large ? 1.5 : 1.08) * [1.75, 1.25, 1][FINE.level], L1 = yield* crusting(G, c1, { wild: wild ? 0.6 : 1, big: large ? 1.35 : wild ? 0.6 : 1 }), L2 = yield* crusting(G, c1 * 2.4, { wild: wild ? 0.6 : 1, big: large ? 1.35 : wild ? 0.6 : 1 }), fall = yield* falling(G, Math.round((wild ? 8 : large ? 60 : 38) * [0.35, 0.65, 1][FINE.level]), [1, 1, 2][FINE.level]);
  const rocks = []; for (const g of [L1, fall[0], L2, fall[1]]) { yield 'crease'; const q = yield* creasing(g.pos, g.idx, 0.70); q.shade = g.shade; rocks.push(q); } const total = n + rocks.reduce((a, q) => a + q.from.length, 0);
  const pos = new Float32Array(total * 3), nor = new Float32Array(total * 3), col = new Float32Array(total * 3), aM = new Float32Array(total * 4);
  const basins = (S.ponds || []).map((p, i, P) => [...p, lipOf(P, i)]).sort((a, b) => b[3] - a[3]), runs = (x, z) => G.streams?.some(p => p.q.some(q => Math.hypot(q[0] - x, q[1] - z) < p.w + 0.7));
  const ringed = j => { for (let i = 0; i < NA; i++) {
    const id = j * NA + i, a = (i + (j % 2) * 0.5) / NA * Math.PI * 2, r = Math.max(0.01, r0 + (R1 - r0) * j / NR); let x = Math.sin(a) * r, z = Math.cos(a) * r, y = H(x, z);
    // a point close to the water line or to the edge of the turf slides onto it: both outlines stay smooth
    if (y > -1 && y < 2.2 && j && j < NR) for (const lv of [0.02, 1.30]) { const h = 0.4, gx = (H(x + h, z) - H(x - h, z)) / (2 * h), gz = (H(x, z + h) - H(x, z - h)) / (2 * h), g2 = gx * gx + gz * gz, d = (y - lv) / g2; if (g2 < 0.002 || Math.abs(d) * Math.sqrt(g2) > Math.max(dr, r * 6.283 / NA) * 0.56) continue; x -= gx * d; z -= gz * d; y = H(x, z); const d2 = clamp((y - lv) / g2, -0.3, 0.3); x -= gx * d2; z -= gz * d2; y = H(x, z); break; }
    // the same at the shore of a basin, right at the level of its water: the grid is too coarse to draw it. Lower where water runs in or out
    if (y > -1) for (const [px, pz, pr, lv, lip] of basins) {
      const X = x - px, Z = z - pz, d = Math.hypot(X, Z) || 1e-3; if (d > pr * 1.1301 + 1.3) continue; const s = brim(px, pz, pr, Math.atan2(X, Z)); if (d > s + 1.3) continue; const shut = openAt(lip, X, Z) > 0.5;
      if (Math.abs(d - s) < Math.max(dr, r * 6.283 / NA) * 0.56) { if (shut) { x = px + X / d * s; z = pz + Z / d * s; y = runs(x, z) ? Math.min(lv + 0.03, H(x, z)) : lv + 0.03; } } else if (d < s) y = Math.min(y, lv - 1.1 * (1 - (d / s) ** 2)); else if (shut && !runs(x, z)) y = Math.max(y, lv + 0.12); break;
    }
    const dx = (H(x - e, z) - H(x + e, z)) / (2 * e), dz = (H(x, z - e) - H(x, z + e)) / (2 * e), L = 1 / Math.hypot(dx, 1, dz), b = bareAt(G, x, z), v = noise2(x * 0.11 + S.seed, z * 0.11);
    let s1 = 0, s2 = 0, held = 0; if (y < -1.2) s1 = s2 = 6 * y; else for (let q = 0; q < 6; q++) { const c = CS[q][0], s = CS[q][1]; const w = Math.max(-1, H(x + c * 1.8, z + s * 1.8)); s1 += w; if (w > y - 2) held++; s2 += Math.max(-1, H(x + c * 5.5, z + s * 5.5)); } const cav = clamp(1 - Math.max(0, s1 / 6 - y) * 0.24 - Math.max(0, s2 / 6 - y) * 0.06, 0.55, 1) + clamp((y - s1 / 6) * 0.12, 0, 0.10);
    const way = wayAt(G, x, z); edgeOf(b, L); aM[id * 4] = k === 'winter' ? clamp(edge.rock) : edge.rock; aM[id * 4 + 1] = smooth(1.55 + v * 0.2, 1.15, y); aM[id * 4 + 2] = smooth(0.25, 1.1, s1 / 6 - y + (s2 / 6 - y) * 0.18) * smooth(-0.1, 0.3, noise2(x * 0.17, z * 0.17 + 5) + 0.35) * (1 - way); aM[id * 4 + 3] = way;
    // under the crust the smooth ground steps back
    const dive = y > -1.5 ? edge.dive : 0, back = dig[id] = dive * (wild ? 0.62 : 1); if (back) { x -= dx * L * 1.5 * back; y -= L * 1.5 * back; z -= dz * L * 1.5 * back; if (held < 2 && y > 1) y = Math.min(y, Math.max(0, s1 / 6)); }
    pos[id * 3] = x; pos[id * 3 + 1] = y; pos[id * 3 + 2] = z; nor[id * 3] = dx * L; nor[id * 3 + 1] = L; nor[id * 3 + 2] = dz * L; col[id * 3] = cav * (1 + v * 0.02); col[id * 3 + 1] = cav; col[id * 3 + 2] = cav * (1 - v * 0.015) + (1 - Math.min(1, cav)) * 0.03;
  } };
  for (let j = 0; j <= NR; j++) { ringed(j); if (j % 5 === 4) yield 'rings'; }
  // stone: everything but the ledges and the tops, where the turf comes back
  let o = n; for (const q of rocks) { yield 'stone'; q.base = o; pos.set(q.pos, o * 3); nor.set(q.nor, o * 3); const block = q === rocks[1] || q === rocks[3], flat = new Float32Array(q.shade.length * 2); q.from.forEach((v, i) => { flat[v * 2] += q.nor[i * 3 + 1]; flat[v * 2 + 1]++; }); // one value per point, not per face: the turf ends where the noise of the paint says, not along the triangles
    const wide = new Float32Array(q.shade.length * 2); if (!block) for (let i = 0; i < q.idx.length; i += 3) for (let e = 0; e < 3; e++) { const v = q.from[q.idx[i + e]], w = q.from[q.idx[i + (e + 1) % 3]], hv = flat[v * 2] / flat[v * 2 + 1], hw = flat[w * 2] / flat[w * 2 + 1]; wide[v * 2] += hw; wide[v * 2 + 1]++; wide[w * 2] += hv; wide[w * 2 + 1]++; } // a ledge one stone wide holds no turf: its neighbours have to be flat too
    const paint = (i, to) => { for (; i < to; i++, o++) { const v = q.from[i], s = q.shade[v], x = q.pos[i * 3], y = q.pos[i * 3 + 1], z = q.pos[i * 3 + 2], up = Math.min(flat[v * 2] / flat[v * 2 + 1], wide[v * 2 + 1] ? wide[v * 2] / wide[v * 2 + 1] + 0.05 : 1); col[o * 3] = s; col[o * 3 + 1] = s; col[o * 3 + 2] = s * (s < 1 ? 1.02 : 1); const rim = block || y < 1.3 ? 0 : smooth(0.40, 0.10, y - H(x, z)) * smooth(0.74, 0.88, leanAt(G, x, z)); /* on gentle ground the last hand of stone is under the turf: no loose tiles on the grass */ aM[o * 4] = block ? 1.6 : 1.6 - 2.05 * Math.max(rim, smooth(0.76, 0.93, up) * smooth(1.6, 2.6, y) * smooth(-0.42, 0.0, noise2(x * 0.45 + 3, z * 0.45))); if (!block && y > 1.3) { const L = leanAt(G, x, z), near = smooth(0.55, 0.15, (y - H(x, z)) * L); if (near > 0) aM[o * 4] = Math.min(aM[o * 4], lerp(1.6, edgeOf(bareAt(G, x, z), L).rock, near)); } /* where the two meet they carry the same paint: the line is drawn by its noise, on the one or on the other, never by the triangles */ aM[o * 4 + 3] = 0; } };
    for (let i = 0; i < q.from.length; i += 2500) { yield 'stone'; paint(i, Math.min(q.from.length, i + 2500)); } }
  const index = (s, R) => { const out = []; for (let j = 0; j + s <= NR; j += s) for (let i = 0; i < NA; i += s) { const a = j * NA + i, b = j * NA + (i + s) % NA, c = a + NA * s, d = b + NA * s; if (Math.max(pos[a * 3 + 1], pos[b * 3 + 1], pos[c * 3 + 1], pos[d * 3 + 1]) < -1.9 || Math.min(dig[a], dig[b], dig[c], dig[d]) > (wild ? 0.61 : 0.995)) continue; if ((j / s) % 2) out.push(a, c, d, a, d, b); else out.push(a, c, b, b, c, d); } for (const q of R) for (let i = 0; i < q.idx.length; i++) out.push(q.base + q.idx[i]); return total > 65535 ? new Uint32Array(out) : new Uint16Array(out); };
  yield 'index'; const near = index(1, [rocks[0], rocks[1]]); yield 'index'; const far = index(2, [rocks[2], rocks[3]]); yield 'index';
  // the ball that holds everything: whoever draws asks for it at once
  let a0 = 1e9, a1 = -1e9, b0 = 1e9, b1 = -1e9, c0 = 1e9, c1_ = -1e9, r2 = 0; for (let i = 0; i < pos.length; i += 3) { const x = pos[i], y = pos[i + 1], z = pos[i + 2]; if (x < a0) a0 = x; if (x > a1) a1 = x; if (y < b0) b0 = y; if (y > b1) b1 = y; if (z < c0) c0 = z; if (z > c1_) c1_ = z; } const mx = (a0 + a1) / 2, my = (b0 + b1) / 2, mz = (c0 + c1_) / 2; for (let i = 0; i < pos.length; i += 3) r2 = Math.max(r2, (pos[i] - mx) ** 2 + (pos[i + 1] - my) ** 2 + (pos[i + 2] - mz) ** 2);
  return { pos, nor, col, aM, near, far, ball: [mx, my, mz, Math.sqrt(r2)], n: rocks.map(q => q.idx.length / 3 | 0).join() };
}

/** the vault of rock over a canyon: ground above, cave below */
export function* vaulting(k) {
  const G = yield* gridding(k), S = G.S; if (!S.roof) return null; const [u0, u1, top] = S.roof, C = S.canyon, T = G.raw;
  const at = (x, z) => { const u = (x + G.ext) / G.cell, v = (z + G.ext) / G.cell, i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, q = j * G.N + i; return (T[q] * (1 - a) + T[q + 1] * a) * (1 - b) + (T[q + G.N] * (1 - a) + T[q + G.N + 1] * a) * b; };
  const P = u => { const i = Math.min(C.length - 2, Math.floor(u)), f = u - i, a = C[i], b = C[i + 1]; return [lerp(a[0], b[0], f), lerp(a[1], b[1], f)]; }, rows = Math.round((u1 - u0) * (S.R > 60 ? 13 : 9)), V = 14, pos = [], aM = [], col = [], idx = [], w = S.canyonW;
  for (let j = 0; j <= rows; j++) { const u = lerp(u0, u1, j / rows), p = P(u), q = P(Math.min(C.length - 1.001, u + 0.25)), p2 = P(Math.max(0, u - 0.25)), dx = q[0] - p2[0], dz = q[1] - p2[1], L = Math.hypot(dx, dz) || 1, nx = -dz / L, nz = dx / L, edge = Math.min(j, rows - j) / rows;
    for (const side of [0, 1]) for (let i = 0; i <= V; i++) { const v = i / V * 2 - 1, o = v * (w + 2.6), jit = noise3(p[0] * 0.3, i, 5) * 1.6 * (edge < 0.04 ? 1 : 0.3), x = p[0] + nx * o + dx / L * jit, z = p[1] + nz * o + dz / L * jit, ty = at(x, z); let y; if (!side) y = ty + 0.07; else { const e = clamp(1 - Math.pow(Math.abs(v) * (w + 2.6) / (w + 1.3), 2.2)); y = Math.min(ty - 1.1, -3 + (top + 3) * Math.pow(e, 0.42) + noise3(x * 0.35, 3, z * 0.35) * 1.5 * e); }
      pos.push(x, y, z); aM.push(side ? 1 : 0.35 + (y > 0 ? 0.3 : 0), 0, 0, 0); const s = side ? 0.42 + 0.35 * (1 - Math.min(1, edge * 5)) : 1; col.push(s, s, s * 1.08); } }
  const R = (V + 1) * 2; for (let j = 0; j < rows; j++) for (let i = 0; i < V; i++) { const a = j * R + i, b = a + R; idx.push(a, a + 1, b, a + 1, b + 1, b); const c = a + V + 1, d = c + R; idx.push(c, d, c + 1, c + 1, d, d + 1); }
  // the two porches: a broken wall between the turf above and the mouth of the cave
  yield 'vault'; const F = 5; for (const j of [0, rows]) { const p = P(lerp(u0, u1, j / rows)), q = P(clamp(lerp(u0, u1, j / rows) + (j ? 0.2 : -0.2), 0, C.length - 1.001)), dx = q[0] - p[0], dz = q[1] - p[1], l = Math.hypot(dx, dz) || 1, row = [Array.from({ length: V + 1 }, (_, i) => j * R + i)]; for (let f = 1; f < F; f++) row.push(Array.from({ length: V + 1 }, (_, i) => { const a = (j * R + i) * 3, b = a + (V + 1) * 3, e = f / F, x = lerp(pos[a], pos[b], e), y = lerp(pos[a + 1], pos[b + 1], e), z = lerp(pos[a + 2], pos[b + 2], e), o = (face(x, y, z, S.seed % 13 + 1, S.R > 60 ? 1.35 : 0.8) + 0.45) * 1.1, s = seen.shade; pos.push(x + dx / l * o, y, z + dz / l * o); aM.push(1, 0, 0, 0); col.push(s, s, s * 1.02); return pos.length / 3 - 1; })); row.push(Array.from({ length: V + 1 }, (_, i) => j * R + V + 1 + i));
    for (let f = 0; f < F; f++) for (let i = 0; i < V; i++) { const a = row[f][i], b = row[f][i + 1], c = row[f + 1][i], d = row[f + 1][i + 1]; if (j) idx.push(a, b, c, b, d, c); else idx.push(a, c, b, b, c, d); } }
  yield 'vault'; const cr = yield* creasing(pos, idx, 0.6), pick = (A, n) => { const o = new Float32Array(cr.from.length * n); cr.from.forEach((v, i) => { for (let c = 0; c < n; c++) o[i * n + c] = A[v * n + c]; }); return o; };
  return { pos: new Float32Array(cr.pos), nor: new Float32Array(cr.nor), col: pick(col, 3), aM: pick(aM, 4), near: cr.idx };
}
