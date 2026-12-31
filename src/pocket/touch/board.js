// "Une seule touche": the rules, without any picture. Chains of glass blocks sway; one touch breaks one block.
//   1. The chain: a block that breaks lets go of those that come after it, and they break one after the other. Never the ones before.
//   2. The lock: the block in the green ring, and all those before it, never break.
//   3. The shards: a block that breaks throws its glass around. A small block of another chain that is hit breaks; a large one cracks, and breaks at the second blow.
// Only + - * / and the square root, in fixed steps (60 a second): the same touch gives the same result on every machine, so a link can play it again.
const { floor, min, max } = Math;
export const GAP = 1.24, HOP = 13, GROW = 20, STAY = 24, SHRINK = 20, LIFE = GROW + STAY + SHRINK, PULL = 0.00042; // PULL: how fast what is no longer held goes down
export const random = s => () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const sway = x => { x -= floor(x); const y = x < 0.5 ? 4 * x - 1 : 3 - 4 * x; return y * (1.5 - 0.5 * y * y); }; // from -1 to 1 and back, without a sine
/** five boards, each one a little fuller than the one before. c: chains, big: how many large blocks, r: how far the glass flies */
export const LEVELS = [{ c: 3, n: 4, big: 0.0, r: 1.20 }, { c: 4, n: 4, big: 0.16, r: 1.18 }, { c: 5, n: 5, big: 0.28, r: 1.15 }, { c: 6, n: 5, big: 0.36, r: 1.12 }, { c: 6, n: 6, big: 0.46, r: 1.12 }];
/** how large a board is: all its chains, with the room they need to sway */
export const size = o => ({ w: (o.c - 1) * o.d + 2.5, h: (o.n + 2) * GAP + 1.5 });
export function board(seed, o) {
  const R = random(seed), C = [], L = [], d = 1.34, H = size({ ...o, d }).h; let W = 0; for (let c = 0; c < o.c; c++) {
    const n = o.n + floor(R() * 3), lock = 1 + (n > 5 && R() < 0.5 ? 1 : 0), room = H - 1.5 - (n - 1) * GAP; C.push({ n, lock, x: 1.25 + c * d + (R() - 0.5) * 0.5, y: 0.8 + R() * max(0, min(2.4, room)), dx: (R() - 0.5) * 0.10, a: 0.45 + R() * 0.75, p: R(), v: 1 / (230 + R() * 220), lag: 0.025 + R() * 0.045, from: L.length });
    for (let i = 0; i < n; i++) { const big = i >= lock && R() < o.big; L.push({ c, i, safe: i < lock, big, s: big ? 0.54 : 0.42, id: L.length }); }
  }
  // the picture is as wide as the chains sway, never less
  let lo = 99, hi = 0; for (const b of L) { const c = C[b.c], x = c.x + c.dx * b.i, a = c.a * (0.22 + b.i / 7) + b.s; lo = min(lo, x - a); hi = max(hi, x + a); } for (const c of C) c.x += 0.35 - lo; W = hi - lo + 0.7;
  return { seed, r: o.r, w: W, h: H, C, L, free: L.filter(b => !b.safe).length };
}
/** where a block is at step t. held: the step at which what held it went away, or -1 */
export const at = (D, b, t, held = -1) => { const c = D.C[b.c], k = b.i / 7, d = held >= 0 && t > held ? t - held : 0; return [c.x + c.dx * b.i + c.a * (0.22 + k) * sway(c.p + t * c.v - b.i * c.lag), c.y + b.i * GAP + 0.5 * PULL * d * d]; };
/** touches block k at step t0 and follows what happens. { n, log: [[step, block, 'break' | 'crack', by]], end } */
export function play(D, k, t0) {
  const { L, C, r } = D, N = L.length, gone = new Int32Array(N).fill(-1), held = new Int32Array(N).fill(-1), hits = new Uint8Array(N), due = new Int32Array(N).fill(-1), by = new Int32Array(N).fill(-1), B = [], log = []; let n = 0, end = t0, left = 1; due[k] = t0;
  for (let t = t0; left > 0 && t < t0 + 1500; t++) {
    left = 0; for (let i = 0; i < N; i++) if (due[i] === t && gone[i] < 0) { const b = L[i], p = at(D, b, t, held[i]); gone[i] = t; n++; end = t; log.push([t, i, 'break', by[i]]); B.push({ x: p[0], y: p[1], t, c: b.c, i, seen: new Uint8Array(N) }); const c = C[b.c]; for (let j = b.i + 1; j < c.n; j++) if (held[c.from + j] < 0) held[c.from + j] = t; if (b.i + 1 < c.n && gone[i + 1] < 0 && (due[i + 1] < 0 || due[i + 1] > t + HOP)) { due[i + 1] = t + HOP; by[i + 1] = i; } }
    for (const b of B) { const a = t - b.t; if (a > LIFE) continue; left = 1; const q = r * (a < GROW ? a / GROW : a < GROW + STAY ? 1 : 1 - (a - GROW - STAY) / SHRINK); for (let i = 0; i < N; i++) { const l = L[i]; if (l.safe || l.c === b.c || gone[i] >= 0 || b.seen[i]) continue; const p = at(D, l, t, held[i]), dx = p[0] - b.x, dy = p[1] - b.y, d = q + l.s; if (dx * dx + dy * dy < d * d) { b.seen[i] = 1; if (++hits[i] >= (l.big ? 2 : 1)) { if (due[i] < 0 || due[i] > t + 2) { due[i] = t + 2; by[i] = b.i; } } else log.push([t, i, 'crack', b.i]); } } }
    for (let i = 0; i < N; i++) if (due[i] > t && gone[i] < 0) left = 1;
  } return { n, log, end, held, gone, alive: L.filter((b, i) => gone[i] < 0 && hits[i]).map(b => b.id) };
}
/** looks for the best touch, a little at a time: call it until it says { done: true } */
export function* best(D, span = 900, every = 12) { let b = { n: 0, k: 0, t: 0 }, c = 0; for (let t = 0; t < span; t += every) for (const l of D.L) if (!l.safe) { const r = play(D, l.id, t); if (r.n > b.n) { b = { n: r.n, k: l.id, t }; if (b.n === D.free) return b; } if (++c % 6 === 0) yield b; } return b; }
/** board i of a day: among a few draws, the one where a good touch does far more than a touch at random. Made when it is needed */
const made = new Map(); export function daily(day, i) { const id = day * 8 + i; if (made.has(id)) return made.get(id); const o = LEVELS[i]; let pick = null, top = -1; for (let k = 0; k < 6; k++) { const D = board(day * 7919 + i * 101 + k * 13 + 5, o), N = []; for (let t = 0; t < 600; t += 75) for (const l of D.L) if (!l.safe && l.i % 2 === D.C[l.c].lock % 2) N.push(play(D, l.id, t).n / D.free); N.sort((a, b) => a - b); const v = N[N.length - 1] - N[N.length >> 1] * 0.6; if (v > top) { top = v; pick = D; } } made.set(id, pick); return pick; }
const A64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_', num = (v, n) => { let s = ''; for (let i = 0; i < n; i++) { s = A64[v % 64] + s; v = floor(v / 64); } return s; }, val = s => [...s].reduce((a, c) => a * 64 + A64.indexOf(c), 0);
/** the day and the five touches, as a few letters for a link */
export const pack = (day, T) => num(day, 3) + T.map(([k, t]) => num(min(4095, floor(t / 2)) * 64 + k, 3)).join('');
export const unpack = s => { if (!/^[\w-]{6,18}$/.test(s || '') || s.length % 3) return null; const T = []; for (let i = 3; i < s.length; i += 3) { const v = val(s.slice(i, i + 3)); T.push([v % 64, floor(v / 64) * 2]); } return { day: val(s.slice(0, 3)), T }; };
