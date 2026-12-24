// "La course des branches": a cart runs along the chain, the line forks, the branch to follow is the one a node would follow.
import { PAL } from '../core/kit.js';
import { clamp, lerp } from '../core/noise.js';
import { Ride } from '../levels/fourches_ride.js';

const text = {
  fr: {
    _title: 'La course des branches', _rule: 'À chaque aiguillage, prends la branche valide qui porte le plus de [[work|travail]].', _how: 'Flèches gauche et droite, ou un clic d’un côté ou de l’autre : tu attrapes les paiements et tu choisis ta voie.', _how_touch: 'Touche à gauche ou à droite : tu attrapes les paiements et tu choisis ta voie.',
    _learn: 'Un nœud suit la branche valide qui cumule le plus de [[work|travail]]. Il refuse toute branche qui oublie un bloc [[chainlock|verrouillé]]. Les poids sont exagérés pour le jeu.',
    light: 'Trop légère : un nœud suit le plus de travail.', long: 'Plus longue, mais moins de travail.', lock: 'Elle oublie le bloc verrouillé : refusée.', bad: 'Un bloc invalide : toute la branche est refusée.', late: 'Trop tard : choisis avant l’aiguillage.',
    seal: '{n} scellés', dark: 'Sentries éteintes : le travail décide', lit: 'Les Sentries signent de nouveau', load: 'à sceller',
  },
  en: {
    _title: 'The branch race', _rule: 'At every switch, take the valid branch that carries the most [[work|work]].', _how: 'Left and right arrows, or a click on either side: you grab payments and you choose your track.', _how_touch: 'Tap left or right: you grab payments and you choose your track.',
    _learn: 'A node follows the valid branch with the most cumulative [[work|work]]. It rejects any branch that leaves out a [[chainlock|locked]] block. The weights are exaggerated for the game.',
    light: 'Too light: a node follows the most work.', long: 'Longer, but with less work.', lock: 'It leaves out the locked block: rejected.', bad: 'One invalid block: the whole branch is rejected.', late: 'Too late: choose before the switch.',
    seal: '{n} sealed', dark: 'Sentries out: work decides', lit: 'The Sentries are signing again', load: 'to seal',
  },
};

const SECONDS = 70, V0 = 15.5, V1 = 25, plan = t => lerp(V0, V1, clamp(t / SECONDS));
const sum = L => L.reduce((a, b) => a + b, 0);

/** the whole course is drawn before the start, from the seed: two friends with the same code ride the same line */
export function draw(g) {
  const R = g, legs = [], forks = [], pays = [], zones = []; let t = 0, s = 0, y = 15, last = 0; const go = (len, o) => { legs.push({ len, ...o }); s += len; }, mix = L => { for (let i = L.length - 1; i > 0; i--) { const j = R.int(0, i); [L[i], L[j]] = [L[j], L[i]]; } return L; };
  /** two piles of blocks where the first carries clearly more work: k = 0 obvious, 1 = you must look */
  const pair = (k, style = R.any(['short', 'short', 'long', 'same'])) => { let A, B, n = 0; const small = m => Array.from({ length: m }, () => (R.chance(0.15 + k * 0.3) ? 2 : 1));
    do { if (style === 'short') { A = R.any(k < 0.4 ? [[4, 4], [4, 4, 2]] : [[4, 2], [4, 4], [4, 4, 1], [4, 2, 2]]); B = small(R.int(3, k < 0.4 ? 5 : 7)); } else if (style === 'long') { A = small(R.int(4, 6)).concat(R.chance(0.6) ? [4] : [2, 2]); B = R.any([[4], [2, 2], [4, 1], [2, 1, 2]]); } else { const m = R.int(2, 4); A = Array.from({ length: m }, () => R.any([2, 4, 4])); B = Array.from({ length: m }, () => R.any([1, 1, 2, 4])); } n++; } while ((sum(A) < sum(B) * lerp(1.75, 1.28, k) || sum(A) - sum(B) < 2 || sum(A) > 16 || A.length > 7) && n < 60); return [mix(A), mix(B)]; };
  const wrap = L => L.map(w => ({ w })), side = () => { let w = R.int(0, 1); if (w === last && R.chance(0.35)) w = 1 - w; last = w; return w; };
  const make = (kind, k) => {
    let L, win, late = null; const two = (A, B) => { win = side(); return win ? [B, A] : [A, B]; };
    if (kind === 'first') L = two(wrap([4, 4]), wrap([1, 1])); else if (kind === 'feather') L = two(wrap([4, 4]), wrap([1, 1, 1, 1, 1]));
    else if (kind === 'work') L = two(...pair(k).map(wrap));
    else if (kind === 'lock') { const [A, B] = pair(k), heavy = !R.chance(0.25); const own = wrap(heavy ? B.slice(0, 4) : A.slice(0, 4)); own[R.int(0, own.length - 1)].lock = true; L = two(own, wrap(heavy ? A : B)); }
    else if (kind === 'bad') { const [A, B] = pair(k), foul = wrap(R.chance(0.8) ? A : B); foul[R.int(0, foul.length - 1)].bad = true; L = two(wrap(foul.length === A.length ? B : A), foul); }
    else if (kind === 'late') { const w0 = side(), A = [2, 2], B = R.any([[2, 1], [1, 1, 1], [2]]); L = w0 ? [wrap(B), wrap(A)] : [wrap(A), wrap(B)]; win = w0; late = { lane: 1 - w0, w: 4, at: lerp(1.35, 1.05, k), win: 1 - w0 }; }
    else { // three branches
      const [A, B] = pair(k), D = pair(k)[1], X = [A, B, D].map(wrap); if (sum(D) >= sum(A)) X[2].splice(1); if (kind === 'three-lock') { X[0] = wrap([1, 2].concat(R.chance(0.5) ? [1] : [])); X[0][R.int(0, 1)].lock = true; X[1] = wrap(A); } else if (kind === 'three-bad') { X[1] = wrap([...A, 2]); X[1][R.int(0, A.length)].bad = true; }
      const o = mix([0, 1, 2]); if (o[1] === 0 && R.chance(0.6)) [o[0], o[1]] = [o[1], o[0]]; L = o.map(i => X[i]); win = o.indexOf(0); }
    return { kind, win, late, lanes: L.map((blocks, i) => ({ side: L.length > 2 ? i - 1 : i ? 1 : -1, blocks })) };
  };
  // five forks to learn the rules. Then bags of four, shuffled by the seed: a lock, an invalid block, a surprise, a plain weighing, never the same twice in a row. The storm (7th to 9th fork) has no lock
  const order = ['first', 'feather', 'lock', 'work', 'bad'], bag = m => ({ lock: m > 1 ? R.any(['lock', 'three-lock']) : 'lock', bad: m ? R.any(['bad', 'three-bad']) : 'bad', twist: m === 1 ? 'late' : R.any(['late', 'three']), work: 'work' });
  for (let m = 0, before = 'bad'; m < 4; m++) { const B = bag(m), L = m ? mix(['lock', 'bad', 'twist', 'work']) : ['lock', ...mix(['bad', 'twist', 'work'])]; if (L[0] === before) L.push(L.shift()); before = L[3]; order.push(...L.map(f => B[f])); }
  go(26, { y: 15 }); t += 26 / V0; let i = 0; const at = [];
  while (i < order.length) {
    const k = clamp(t / SECONDS), v = plan(t), kind = order[i], n = i < 1 ? 2 : i < 3 ? 3 : R.int(2, 4), beat = lerp(0.7, 0.4, k), lead = i ? lerp(0.6, 0.45, k) : 0.9, free = lead + (n - 1) * beat + lerp(0.45, 0.3, k), s0 = s, len = free * v; let sd = R.chance(0.5) ? 1 : -1;
    for (let j = 0; j < n; j++) { if (R.chance(i < 2 ? 0.5 : lerp(0.5, 0.72, k))) sd = -sd; pays.push({ s: s0 + (lead + j * beat) * v, side: sd }); }
    const drop = i % 4 === 2, climb = i % 4 === 0 && i; y = drop ? R.range(7.5, 9.5) : climb ? R.range(17, 21) : clamp(y + R.range(-4, 4), 8, 21); go(len, { y, free: true, turn: R.range(0.22, 0.5) * (R.chance(0.5) ? 1 : -1), hump: k > 0.1 && R.chance(0.5) ? R.range(1, 1.9) : 0, humps: 1 });
    const three = kind.startsWith('three'), read = i < 2 ? 2.9 : lerp(2.35, 1.55, k) + (three ? 0.4 : 0) + (kind === 'late' ? 0.55 : 0), gap = (read + 0.12) * v; go(gap, {}); const F = make(kind, k); Object.assign(F, { s, len: Math.max(30, v * 1.55), read, n: i, easy: i < 1, k }); forks.push(F); at.push(t); go(F.len, {}); t += free + read + 0.12 + F.len / v; i++;
  }
  go(120, {}); // zones follow the forks: a set never changes in the middle of a choice
  const S = j => forks[j].s + forks[j].len + 2, Z = (type, a, b, o) => zones.push({ type, s0: a, s1: b, ...o }); Z('quay', 0, 58); Z('gorge', 58, S(2), { in: 14, out: 14 });
  const tun = (j, len) => { const f = forks[j], a = f.s - f.read * plan(at[j]) - 4 - len, b = a + len; return [Math.max(S(j - 1) + 2, a), b]; };
  const [a1, b1] = tun(3, 34); Z('tunnel', a1, b1); Z('sea', b1, S(4)); Z('gorge', S(4), S(5), { open: -0.1 }); Z('dark', S(5), S(8)); Z('arches', S(8), S(10)); const [a2, b2] = tun(11, 28); Z('tunnel', a2, b2); Z('gorge', b2, S(12), { open: 0.05 }); Z('arches', S(12), s); zones.sort((a, b) => a.s0 - b.s0);
  return { legs, forks, pays, zones, dark: [S(5) - 4, S(8) + 2] };
}

export const defi = {
  id: 'fourches', status: 'mainnet', gesture: 'tap', seconds: SECONDS, medals: [1000, 3000, 9500], text,
  async setup(g) {
    // three wrong branches in a row: the cart slows down until the next right one
    const D = draw(g); let calm = 1; g.on(dt => { calm += ((g.helping ? 0.7 : 1) - calm) * Math.min(1, dt * 1.5); }); const base = () => (plan(g.elapsed) + Math.min(4, (g.mult - 1) * 1.9) * (g.app.reduced ? 0.6 : 1)) * calm; g.plan = D; g.env.target = 0.3; g.messages('side');
    const ride = g.ride = new Ride(g, { ...D, seed: g.seed % 997, start: { phi: -2.36, r: 238, y: 15, R: 288 }, speed: base }); ride.line.show(ride.s, 120);
    const more = g.on(() => { if (!ride.line.next()) more(); }); // the rest of the line is laid while the rule is read
  },
  async run(g) {
    const ride = g.ride, { forks, pays, dark } = g.plan, P = []; ride.go = true; ride.shotTo(null, 1.4); g.sfx('go'); let storm = false;
    // one line under the cart: the payments that wait for a lock, or a short piece of news
    const flat = innerWidth / innerHeight > 1.95, chip = g.tag(ride.car, '', { cls: 'num', dy: flat ? 0 : g.portrait ? -1.5 : -0.9 }); chip.show(false); ride.chip = chip; let news = 0; const at = w => { if (flat) chip.dx = w; }; /* beside the cart when there is no room under it */ const tell = () => { if (news > 0) return; const n = ride.bank.length; chip.show(n > 0); chip.cls('num'); at(108); if (n) chip.set(`**${n}** ${g.t('load')}`); }, say = (k, cls, s = 2.6, vars) => { news = s; chip.show(true); chip.cls(cls); at(k === 'seal' ? 108 : 190); chip.set(g.t(k, vars)); };
    // what is won is won on the cart, not left behind on the line
    const mul = { [PAL.lamp]: 1.5 }; g.burst = (at, c, n) => { if (at?.isObject3D) ride.puff(c, n, at.side || 0, mul[c] || 1); }; g.ring = () => {};
    Object.assign(ride.on, {
      pay(p, q) { const e = ride.spot(p.from); e.side = p.side; g.hit(q, { at: e, base: 20 }); tell(); },
      // a payment left on its post costs nothing, but the streak cools down a little
      miss() { if (g.combo) { g.combo = Math.max(0, g.combo - 3); g._show?.(); } },
      reveal() { g.fresh(); },
      choose(f, i, same) { f.tapId = f.id; if (!same) f.turns = (f.turns || 0) + 1; },
      right(f) { const e = ride.spot(ride.g.position); e.side = 0; const r = f.touched ? f.at - f.born : 9, sure = (f.turns || 0) <= (f.late?.done ? 2 : 1), q = !sure ? 'good' : r < f.read * 0.4 ? 'perfect' : r < f.read * 0.7 ? 'great' : 'good'; /* swinging from one lane to the other is not reading */ g.hit(q, { at: e, base: 60 }); ride.pump = 1; g.cam.shake(0.1); },
      wrong(f) { const l = f.lanes[f.took], w = f.lanes[f.win], key = !f.touched ? 'late' : l.blocks.some(b => b.bad) ? 'bad' : w.blocks.some(b => b.lock) ? 'lock' : l.blocks.length > w.blocks.length ? 'long' : 'light'; g.miss(key, { at: ride.spot(ride.g.position), cost: 3 }); tell(); },
      gate(f, c, j) { if (!c.b.lock) g.sfx('tick', { pitch: j }); },
      lock(n) { if (n) { const e = ride.spot(ride.g.position); e.side = 0; g.hit('great', { at: e, base: 16 * n, quiet: true }); say('seal', 'num btc', 1.8, { n }); } ride.puff(PAL.lock, 30, 0, 1.8); g.app.post?.pulse?.(g.app.reduced ? 0.3 : 0.9); },
    });
    g.gesture(d => { if (d === 'left' || d === 'right') ride.press(d === 'left' ? -1 : 1); }, { sides: true });
    g.on(dt => {
      if (!g.live) return; if (news > 0 && (news -= dt) <= 0) tell(); const s = ride.s, on = s > dark[0] && s < dark[1]; if (on !== storm) { storm = on; ride.storm(on); g.sfx(on ? 'thunder' : 'boost'); say(on ? 'dark' : 'lit', on ? 'num bad' : 'num good', 3); }
      g.hint = think(g, ride, forks, pays); ride.tip = (g.elapsed < 16 || g.helping) && !g.hint.wait && (g.hint.in ?? 9) < 0.9 ? (g.hint.key === 'left' ? -1 : 1) : 0; void P;
    });
    await g.until(() => !g.live); ride.tip = 0;
  },
  async end(g) {
    const ride = g.ride; ride.storm(false); ride.relit = 9; ride.chip?.show(false); ride.parade({ a: 2.05, d: 6.2, h: 2.1, la: 0.9, lh: 1.7, side: 0, fov: 44 }, 1.5); await g.wait(0.7); ride.puff(PAL.lock, 40, 0, 2); g.app.fx.confetti?.(g.world(ride.car), 60); await g.wait(1.5);
  },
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
