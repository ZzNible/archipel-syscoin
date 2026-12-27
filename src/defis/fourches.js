// "La course des branches": the next block carries our pearl. On the way it catches payments, and at every fork it goes on top of the branch that a node would keep.
import { clamp, lerp } from '../core/noise.js';
import { crew } from '../levels/set_fourches.js';
import { Climb } from './fourches_climb.js';

const text = {
  fr: {
    _title: 'La course des branches', _rule: 'À chaque fourche, garde la branche valide qui a coûté le plus de [[work|travail]].', _how: 'Flèches gauche et droite, ou un clic d’un côté ou de l’autre : tu attrapes les perles, puis tu choisis ta branche.', _how_touch: 'Touche à gauche ou à droite : tu attrapes les perles, puis tu choisis ta branche.',
    _note: 'Un anneau vert : ce bloc est [[chainlock|verrouillé]], sa branche passe avant tout. Un bloc rouge de travers : branche refusée.',
    _learn: 'Un nœud garde la branche valide qui a coûté le plus de [[work|travail]], même si elle est plus courte. Les poids sont exagérés pour le jeu.',
    light: 'Trop légère : un nœud garde le plus de travail.', long: 'Plus de blocs, mais moins de travail.', lock: 'Elle oublie le bloc verrouillé : refusée.', bad: 'Un bloc invalide : toute la branche est refusée.', late: 'Trop tard : choisis avant la fourche.', seal: '{n} protégés',
  },
  en: {
    _title: 'The branch race', _rule: 'At every fork, keep the valid branch that cost the most [[work|work]].', _how: 'Left and right arrows, or a click on either side: you catch the pearls, then you choose your branch.', _how_touch: 'Tap left or right: you catch the pearls, then you choose your branch.',
    _note: 'A green ring: this block is [[chainlock|locked]], its branch comes first. A crooked red block: branch rejected.',
    _learn: 'A node keeps the valid branch that cost the most [[work|work]], even if it is shorter. The weights are exaggerated for the game.',
    light: 'Too light: a node keeps the most work.', long: 'More blocks, but less work.', lock: 'It leaves out the locked block: rejected.', bad: 'One invalid block: the whole branch is rejected.', late: 'Too late: choose before the fork.', seal: '{n} protected',
  },
};

const SECONDS = 70, V0 = 15.5, V1 = 25, plan = t => lerp(V0, V1, clamp(t / SECONDS));
const sum = L => L.reduce((a, b) => a + b, 0);

/** the whole course is drawn before the start, from the seed: two friends with the same code meet the same forks */
export function draw(g) {
  const R = g, forks = [], pays = []; let t = 0, s = 0, last = 0; const mix = L => { for (let i = L.length - 1; i > 0; i--) { const j = R.int(0, i); [L[i], L[j]] = [L[j], L[i]]; } return L; };
  /** two piles of blocks where the first carries clearly more work: k = 0 obvious, 1 = you must look */
  const pair = (k, style = R.any(['short', 'short', 'long', 'same'])) => { let A, B, n = 0; const small = m => Array.from({ length: m }, () => (R.chance(0.15 + k * 0.3) ? 2 : 1));
    do { if (style === 'short') { A = R.any(k < 0.4 ? [[4, 4], [4, 4, 2]] : [[4, 2], [4, 4], [4, 4, 1], [4, 2, 2]]); B = small(R.int(3, 5)); } else if (style === 'long') { const end = R.chance(0.6) ? [4] : [2, 2]; A = small(R.int(3, 5 - end.length)).concat(end); B = R.any([[4], [2, 2], [4, 1], [2, 1, 2]]); } else { const m = R.int(2, 4); A = Array.from({ length: m }, () => R.any([2, 4, 4])); B = Array.from({ length: m }, () => R.any([1, 1, 2, 4])); } n++; } while ((sum(A) < sum(B) * lerp(1.75, 1.28, k) || sum(A) - sum(B) < 2 || sum(A) > 16) && n < 60); return [mix(A), mix(B)]; };
  const wrap = L => L.map(w => ({ w })), side = () => { let w = R.int(0, 1); if (w === last && R.chance(0.35)) w = 1 - w; last = w; return w; };
  const make = (kind, k) => {
    let L, win, late = null; const two = (A, B) => { win = side(); return win ? [B, A] : [A, B]; };
    if (kind === 'first') L = two(wrap([4, 4]), wrap([1, 1])); else if (kind === 'feather') L = two(wrap([4, 4]), wrap([1, 1, 1, 1, 1]));
    else if (kind === 'work') L = two(...pair(k).map(wrap));
    else if (kind === 'lock') { const [A, B] = pair(k), heavy = !R.chance(0.25); const own = wrap(heavy ? B.slice(0, 4) : A.slice(0, 4)); own[R.int(0, own.length - 1)].lock = true; L = two(own, wrap(heavy ? A : B)); }
    else if (kind === 'bad') { const [A, B] = pair(k), foul = wrap(R.chance(0.8) ? A : B); foul[R.int(0, foul.length - 1)].bad = true; L = two(wrap(foul.length === A.length ? B : A), foul); }
    else if (kind === 'late') { const w0 = side(), A = [2, 2], B = R.any([[2, 1], [1, 1, 1], [2]]); L = w0 ? [wrap(B), wrap(A)] : [wrap(A), wrap(B)]; win = w0; late = { lane: 1 - w0, w: 4, at: lerp(1.35, 1.05, k), win: 1 - w0 }; }
    else { // three branches
      const [A, B] = pair(k), D = pair(k)[1], X = [A, B, D].map(wrap); if (sum(D) >= sum(A)) X[2].splice(1); if (kind === 'three-lock') { X[0] = wrap([1, 2].concat(R.chance(0.5) ? [1] : [])); X[0][R.int(0, 1)].lock = true; X[1] = wrap(A); } else if (kind === 'three-bad') { X[1] = wrap([...A.slice(0, 4), 2]); X[1][R.int(0, X[1].length - 1)].bad = true; }
      const o = mix([0, 1, 2]); if (o[1] === 0 && R.chance(0.6)) [o[0], o[1]] = [o[1], o[0]]; L = o.map(i => X[i]); win = o.indexOf(0); }
    return { kind, win, late, lanes: L.map((blocks, i) => ({ side: L.length > 2 ? i - 1 : i ? 1 : -1, blocks })) };
  };
  // five forks to learn the rules. Then bags of four, shuffled by the seed: a lock, an invalid block, a surprise, a plain weighing, never the same twice in a row.
  const order = ['first', 'feather', 'lock', 'work', 'bad'], bag = m => ({ lock: m > 1 ? R.any(['lock', 'three-lock']) : 'lock', bad: m ? R.any(['bad', 'three-bad']) : 'bad', twist: m === 1 ? 'late' : R.any(['late', 'three']), work: 'work' });
  for (let m = 0, before = 'bad'; m < 4; m++) { const B = bag(m), L = m ? mix(['lock', 'bad', 'twist', 'work']) : ['lock', ...mix(['bad', 'twist', 'work'])]; if (L[0] === before) L.push(L.shift()); before = L[3]; order.push(...L.map(f => B[f])); }
  s = 26; t = 26 / V0; let i = 0;
  while (i < order.length) {
    const k = clamp(t / SECONDS), v = plan(t), kind = order[i], n = i < 1 ? 2 : i < 3 ? 3 : R.int(2, 4), beat = lerp(0.7, 0.4, k), lead = i ? lerp(0.6, 0.45, k) : 0.9, free = lead + (n - 1) * beat + lerp(0.45, 0.3, k), s0 = s, len = free * v; let sd = R.chance(0.5) ? 1 : -1;
    for (let j = 0; j < n; j++) { if (R.chance(i < 2 ? 0.5 : lerp(0.5, 0.72, k))) sd = -sd; pays.push({ s: s0 + (lead + j * beat) * v, side: sd }); }
    s += len;
    const three = kind.startsWith('three'), read = i < 2 ? 2.9 : lerp(2.35, 1.55, k) + (three ? 0.4 : 0) + (kind === 'late' ? 0.55 : 0), gap = (read + 0.12) * v; s += gap; const F = make(kind, k); Object.assign(F, { s, len: Math.max(30, v * 1.55), read, n: i, easy: i < 1, k }); forks.push(F); s += F.len; t += free + read + 0.12 + F.len / v; i++;
  }
  return { forks, pays };
}

export const defi = {
  id: 'fourches', status: 'mainnet', gesture: 'tap', seconds: SECONDS, medals: [1800, 7000, 11000], text,
  async setup(g) {
    // three wrong branches in a row: everything slows down until the next right one
    const D = draw(g); let calm = 1; g.on(dt => { calm += ((g.helping ? 0.7 : 1) - calm) * Math.min(1, dt * 1.5); }); const base = () => (plan(g.elapsed) + Math.min(4, (g.mult - 1) * 1.9) * (g.app.reduced ? 0.6 : 1)) * calm; g.plan = D; g.messages('side'); crew(g); g.ride = new Climb(g, { ...D, speed: base });
  },
  async run(g) {
    const ride = g.ride, { forks, pays } = g.plan; ride.go = true; g.sfx('go'); g.burst = () => {}; g.ring = () => {}; const at = ride.home;
    Object.assign(ride.on, {
      pay(p, q) { g.hit(q, { at: ride.rings[p.side < 0 ? 0 : 1].mark, base: 20 }); },
      // a pearl that was let go costs nothing, but the streak cools down a little
      miss() { if (g.combo) { g.combo = Math.max(0, g.combo - 3); g._show?.(); } },
      reveal() { g.fresh(); },
      choose(f, i, same) { f.tapId = f.id; if (!same) f.turns = (f.turns || 0) + 1; },
      right(f) { const r = f.touched ? f.at - f.born : 9, sure = (f.turns || 0) <= (f.late?.done ? 2 : 1), q = !sure ? 'good' : r < f.read * 0.4 ? 'perfect' : r < f.read * 0.7 ? 'great' : 'good'; /* swinging from one side to the other is not reading */ g.hit(q, { at, base: 60 }); },
      wrong(f) { const l = f.lanes[f.took], w = f.lanes[f.win], key = !f.touched ? 'late' : l.blocks.some(b => b.bad) ? 'bad' : w.blocks.some(b => b.lock) ? 'lock' : l.blocks.length > w.blocks.length ? 'long' : 'light'; g.miss(key, { at, cost: 3 }); },
      lock(n) { if (n) g.hit('great', { at, base: 16 * n, quiet: true, word: null }); },
    });
    g.gesture(d => { if (d === 'left' || d === 'right') ride.press(d === 'left' ? -1 : 1); }, { sides: true });
    g.on(() => { if (!g.live) return; g.hint = think(g, ride, forks, pays); ride.tip = (g.elapsed < 16 || g.helping) && !g.hint.wait && (g.hint.in ?? 9) < 0.9 ? (g.hint.key === 'left' ? -1 : 1) : 0; });
    await g.until(() => !g.live); ride.tip = 0; ride.go = false;
  },
  async end(g) { await g.ride.rest(); await g.wait(0.8); },
};

/** the right thing to do now, for the help and for the first seconds of the ride */
function think(g, ride, forks, pays) {
  const f = forks[ride.fi], K = d => (d < 0 ? 'left' : 'right');
  if (f?.shown && !f.state) {
    if (f.lane === f.win || (f.lane == null && f.lanes.length > 2 && f.win === 1)) return { wait: true }; const cur = f.lane ?? (f.lanes.length > 2 ? 1 : 0.5), id = `f${ride.fi}${f.late?.done ? 'b' : ''}`; f.id = id; if (f.tapId === id) return { wait: true };
    const n = f.lanes.length + (f.kind.includes('lock') || f.kind.includes('bad') ? 0 : 0.6), dir = f.win - cur; return { key: K(dir), in: Math.max(0, 0.22 + n * 0.17 - f.t + (f.late?.done ? 0.25 : 0)), id, bad: { key: K(-dir) } };
  }
  for (let i = ride.pi; i < pays.length; i++) { const p = pays[i], d = (p.s - ride.s) / Math.max(5, ride.v); if (d > 1.6) break; if (!p.got && d > 0) return { key: K(p.side), in: Math.max(0, d - 0.1), id: 'p' + i, bad: { key: K(-p.side) } }; }
  return { wait: true };
}
