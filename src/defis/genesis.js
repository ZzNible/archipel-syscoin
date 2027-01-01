// "Le ballet des preuves": batches wait in line, each flower needs time for its proof, and each proof settles its own batch, in order.
import { THREE, PAL } from '../core/kit.js';
import { stage, Links } from '../core/stage.js';
import { clamp, damp } from '../core/noise.js';
import { crew, DOME } from '../levels/set_genesis.js';
import { Lot, Lily } from '../levels/genesis_parts.js';
import { Shelves, Stop } from './genesis_pond.js';

const text = {
  fr: {
    _title: 'Le ballet des preuves', _rule: 'Règle le plus de lots possible, **dans l’ordre**, chacun avec sa propre preuve.', _how: 'Touche un [[batch|lot]] pour le confier à une [[prover|fleur]], puis touche la fleur dès que sa [[proof|preuve]] brille.', _note: 'Pas encore en service : la vérification des preuves par Core est en intégration.', _learn: 'Plus de machines, c’est plus rapide. Le but : chaque preuve vérifiée, et chaque lot réglé à son tour.',
    raw: 'Pas encore prête : Core refuse une preuve inachevée.', far: 'Trop en avance : le lot {n} doit passer d’abord.', fake: 'Une croix : cette preuve est fausse, Core la refuse.', full: 'File pleine : confie un lot, les suivants attendent.', busy: 'Chaque fleur s’occupe d’un seul lot à la fois.',
    more: '+1 fleur', seen: 'Bien vu !', run: 'Cascade ×{n}', heavy: 'Lot long : sa preuve prend deux fois plus de temps.', forger: 'Une **croix** ? N’y touche pas : la preuve est fausse.',
  },
  en: {
    _title: 'Ballet of proofs', _rule: 'Settle as many batches as you can, **in order**, each with its own proof.', _how: 'Tap a [[batch|batch]] to hand it to a [[prover|flower]], then tap the flower as soon as its [[proof|proof]] shines.', _note: 'Not live yet: proof checking by Core is still in integration.', _learn: 'More machines means more speed. The goal: every proof checked, and every batch settled in turn.',
    raw: 'Not ready yet: Core refuses an unfinished proof.', far: 'Too far ahead: batch {n} has to go first.', fake: 'A cross: this proof is false, Core refuses it.', full: 'Line full: hand one over, the next ones are waiting.', busy: 'Each flower works on one batch at a time.',
    more: '+1 flower', seen: 'Spotted!', run: 'Cascade ×{n}', heavy: 'Long batch: its proof takes twice as long.', forger: 'A **cross**? Leave it alone: the proof is false.',
  },
};
const BASE = 20, FIRST = 24, CAP = 5, AHEAD = 5, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), quiet = p => p.catch(() => {});

/** everything that chance decides, drawn once: two friends with the same seed meet the same batches at the same moments */
function draw(g) {
  const items = [], order = []; for (let i = 0; i < 160; i++) { items.push({ n: FIRST + i, big: i > 9 && !items[i - 1].big && g.chance(0.2) }); order.push(i); }
  for (let i = 13; i < 158; i++) if (g.chance(0.24)) { [order[i], order[i + 1]] = [order[i + 1], order[i]]; i++; }
  return { items, order, false_: [0.42, 0.52, 0.61, 0.69, 0.77, 0.85, 0.92].map(k => k + g.range(-0.02, 0.02)) };
}

/** Three rows: on top the chain, then the flowers with their batch at their feet, below the batches that wait. on: what the game does with each event */
class Garden {
  constructor(g, S, on, beat) {
    Object.assign(this, { g, S, on, beat, queue: [], st: [], slots: new Map(), next: FIRST, chain: 0 }); const port = this.port = g.portrait, flat = !port && innerHeight < 480, P = this.P = S.board({ at: [0, 2.9, 1.0], tall: 100, wide: 84 });
    this.a = P.m(port ? 46 : flat ? 62 : 60); this.b = P.m(port ? 54 : 62); this.c = P.m(port ? 50 : flat ? 78 : 68); this.gap = P.m(port ? 11 : flat ? 16 : 20); this.w = P.m(port ? 152 : 184); this.reach = port ? 46 : flat ? 30 : 48;
    this.row = i => P([10 + 16 * (i + 1), -4], [44 + 6.9 * (i + 1), 5]); this.home = [[[25, 27], [60, 48]], [[75, 27], [76, 48]], [[25, 66], [44, 48]], [[75, 66], [92, 48]]].map(q => P(...q)); this.foot = P.m(port ? 57 : flat ? 58 : 62); this.lane = P([1, 104], [flat ? 38 : 41.4, 95]); this.keys = port ? [0, 1, 2, 3] : [2, 0, 1, 3];
    { const at = (x, y) => P(...(port ? [[x, y], [0, 0]] : [[0, 0], [x, y]])), side = port ? [-3.5, 103.5] : [39.6, 98.6], x0 = at(side[0], 0).x, x1 = at(side[1], 0).x, ys = [...new Set((port ? this.home : this.home.slice(0, 1)).map(q => q.y))], r = this.row(0); // the shelves that carry all this
      this.shelf = new Shelves(S, { rows: ys.map(y => ({ y, x0, x1 })), rail: { y: r.y, x0: this.row(-1).x - this.a * (port ? 2.4 : 3.4), x1: this.row(AHEAD).x + this.a * (port ? 0.2 : -0.2) }, lane: { y: this.lane.y, x0: this.lane.x - 0.05, x1: x1 + (port ? 0.04 : 0) }, a: this.a, b: this.b, c: this.c, foot: this.foot, size: this.w / 2.3, z: r.z, x0: x0 + 0.06, x1: x1 - 0.06 }); }
    for (let i = 0; i < AHEAD; i++) this.slot(FIRST + i, true); const t = this.tail = S.add(new Lot({ size: this.a, n: FIRST - 1, kind: 'sys' })); t.position.copy(this.row(-1)); const e = this.row(-1); this.line = S.add(new Links({ size: this.a, cut: () => [this.tail] })); this.line.set([e.clone().add(V(port ? -1 : -1.9, 0, 0)), e]); this.line.u.uTail.value = 0.4; g.on((dt, t) => this.tick(dt, t));
  }
  slot(n, now) { const m = this.S.add(new Stop(this.S, n, this.a)), s = { n, m, state: 'empty', x: this.row(n - this.next + (now ? 0 : 1)).x }; m.position.copy(this.row(n - this.next)).x = s.x; m.k = now ? 1 : 0; this.slots.set(n, s); return s; }
  /** answers as soon as the finger lands ; the help button uses the same function */
  press(obj, fn, tol, up = 0) { let done = false; const h = this.g.item(obj, { tol, cursor: 'pointer', onDown: () => { done = true; fn(); }, onUp: () => queueMicrotask(() => { done = false; }), onTap: () => { if (!done) fn(); } }); h.center = V(0, up, 0); return h; }
  /** one more machine: a closed flower comes up */
  grow() { const i = this.st.length, l = this.S.add(new Lily(this.S, { size: this.w / 2.3 })), s = { i, l, state: 'new', p: 0, left: 0, age: 0, shake: 0, lot: null, at: this.home[i] }; l.held = true; l.proof.visible = false; l.heart = out => Lily.prototype.heart.call(l, out).add(V(0, this.w * 0.22 * l.k, this.w * 0.12 * l.k)); /* it rises above the petals: it is what one waits for */ l.position.copy(s.at); this.st.push(s); const spot = this.S.add(new THREE.Object3D()); spot.position.copy(s.at).y -= this.foot * 0.2; s.h = this.press(spot, () => this.touch(s), this.reach * 1.25, 0); s.h.station = s; s.tray = this.shelf.under(this.home[i]); this.shelf.stir(i); quiet(this.S.enter(s.tray, { dur: 0.5 })); quiet(this.S.enter(l, { dur: 0.6 }).then(() => { s.state = 'idle'; })); return s; }
  get free() { return this.st.find(s => s.state === 'idle'); }
  lowest() { return this.queue.reduce((a, q) => !a || q.item.n < a.item.n ? q : a, null); }
  /** a batch joins the line */
  arrive(item) { const lot = this.S.add(new Lot({ size: this.c, n: item.n, long: item.big })), q = { item, lot, no: 0 }; lot.position.copy(this.lane).x = this.end(this.queue.length) + 3; this.queue.push(q); q.h = this.press(lot, () => this.give(q), this.reach); q.h.batch = q; return q; }
  /** left side of place i of the line */
  end(i) { let x = this.lane.x; for (let k = 0; k < i; k++) x += this.queue[k].lot.len * this.c + this.gap; return x; }
  give(q) { const s = this.free; if (!s) { q.no = 1; this.on.busy(q); return; } this.feed(q, s); }
  feed(q, s) {
    const i = this.queue.indexOf(q); if (i < 0) return; if (!this.slots.has(q.item.n)) { q.no = 1; this.on.far(this.next); return; } // no place yet for this one: its proof would keep a flower busy for good
    this.queue.splice(i, 1); this.still = 0.28; q.h.off(); s.state = 'work'; s.lot = q.lot; s.item = q.item; s.p = 0; s.early = false; s.need = (q.item.big ? 4 : 2) * this.beat(); s.left = s.need + 0.3; const l = q.lot, a = l.position.clone(), b = s.at.clone().add(V(0, -this.foot, 0)); quiet(this.g.tween(0.32, (k, t) => { l.position.lerpVectors(a, b, k); l.position.z += Math.sin(Math.PI * t) * 0.5; l.scale.setScalar(1 + (this.b / this.c - 1) * k); }, 'sine')); this.on.feed(q.item);
  }
  /** what a finger on a flower means now */
  touch(s) { if (s.state === 'ripe') return this.send(s); if (s.state === 'false') return this.on.fake(s); if (s.state === 'work') { if (s.left < 0.2) { s.early = true; return; } s.shake = 1; const d = Math.min(0.8, s.p * s.need); s.p -= d / s.need; s.left += d; return this.on.raw(s); } const q = s.state === 'idle' && this.lowest(); if (q) this.feed(q, s); }
  ripen(s, bad) { s.age = 0; s.state = bad ? 'false' : 'ripe'; s.l.held = false; s.l.proof.bad(bad); s.l.open(1); this.shelf.stir(s.i); this.on.ripe(s, bad); if (!bad && s.early) this.send(s); }
  /** the false proof is gone, the good one follows */
  redo(s) { s.state = 'work'; s.need = 0.5; s.left = 0.5; s.p = 0; s.l.held = true; s.early = false; const p = s.l.proof, k0 = p.scale.x; quiet(this.g.tween(0.2, k => p.scale.setScalar(k0 * (1 - k) + 1e-3)).then(() => { p.visible = false; })); s.l.open(0.34); }
  /** the proof goes down into its batch, and the batch goes to its own place in the chain */
  send(s) {
    const sl = this.slots.get(s.item.n), p = s.l.proof, old = s.lot, a = p.position.clone(), b = old.position.clone(), age = s.age; s.state = 'idle'; s.lot = null; s.l.held = true; s.l.open(0); this.shelf.stir(s.i); const k0 = p.scale.x; this.on.send(); sl.state = 'fly'; sl.age = age; sl.big = s.item.big;
    const lot = sl.lot = old.long ? this.S.add(new Lot({ size: this.c, n: sl.n })) : old, z = this.b / this.c, z1 = this.a / this.c; if (lot !== old) { lot.position.copy(b); lot.visible = false; }
    quiet((async () => { await this.g.tween(0.13, k => { p.position.lerpVectors(a, b, k); p.scale.setScalar(k0 * (1 - 0.7 * k)); old.lit(0.5 * k); }, 'in'); if (s.state !== 'ripe' && s.state !== 'false') p.visible = false; if (lot !== old) { old.removeFromParent(); old.dispose(); lot.visible = true; }
      await this.g.tween(0.27, (k, t) => { lot.position.lerpVectors(b, sl.m.position, k); lot.position.z += Math.sin(Math.PI * t) * 0.8; lot.scale.setScalar(z + (z1 - z) * k); lot.lit(0.5 * (1 - k)); }, 'sine'); sl.state = 'wait'; sl.m.visible = false; if (sl.n === this.next) this.settle(sl); else this.on.wait(sl); })());
  }
  /** Core checks the proof, the batch turns blue, the chain moves on. A batch that was waiting next follows at once */
  settle(sl) {
    if (sl.state === 'done') return; sl.state = 'done'; const lot = sl.lot; this.on.settle(sl, this.chain); this.chain++; quiet(this.g.tween(0.17, (k, t) => { lot.tint('sys', k); lot.lit(0.5 * Math.sin(Math.PI * t)); lot.scale.setScalar(this.a / this.c * (1 + 0.14 * Math.sin(Math.PI * t))); }, 'lin').then(() => {
      const old = this.tail; this.tail = lot; this.next++; this.slots.delete(sl.n); sl.m.removeFromParent(); this.slot(this.next + AHEAD - 1); const x = old.position.x; this.g.tween(0.25, k => { old.position.x = x - this.a * 1.1 * k; old.scale.setScalar(this.a / old.size * Math.max(1e-3, 1 - k)); }, 'out').then(() => { old.removeFromParent(); old.dispose(); }, () => {});
      const nx = this.slots.get(this.next); if (nx?.state === 'wait') quiet(this.g.wait(0.09).then(() => { if (nx.n === this.next) this.settle(nx); })); else this.chain = 0; }));
  }
  tick(dt, t) {
    if (this.over) return;
    let edge = -1e9; this.still = Math.max(0, (this.still || 0) - dt); this.queue.forEach((q, i) => { const o = q.lot, x = this.end(i) + o.len * this.c / 2; q.no = Math.max(0, q.no - dt * 3.4); if (!this.still || o.position.x - x > 2) o.position.x = damp(o.position.x, x, o.position.x - x > 2 ? 3.4 : 8, dt); const w = o.len * this.c / 2; o.position.x = Math.max(o.position.x, edge + this.gap * 0.7 + w); edge = o.position.x + w; /* never through its neighbour */ o.rotation.z = Math.sin(q.no * 16) * 0.10 * q.no; o.scale.setScalar(damp(o.scale.x, q.h.hovered ? 1.06 : 1, 10, dt)); });
    for (const s of this.st) {
      s.shake = Math.max(0, s.shake - dt * 3); s.l.position.x = s.at.x + Math.sin(s.shake * 22) * 0.05 * s.shake;
      if (s.state === 'work') { s.left -= dt; s.p = clamp(1 - s.left / s.need); s.l.open(0.06 + 0.28 * s.p); s.lot?.lit(0.16 * s.p * (1 + 0.5 * Math.sin(t * 9))); if (s.left <= 0) this.ripen(s, s.item && this.on.lie(s)); }
      else if (s.state === 'ripe') s.age += dt; else if (s.state === 'false') { s.age += dt; if (s.age > 1.35) { this.on.seen(s); this.redo(s); } } else if (s.state === 'idle' && !s.lot) s.l.open(this.queue.length ? 0.05 + 0.05 * Math.sin(t * 4 + s.i) : 0);
    }
    for (const s of this.slots.values()) { const i = s.n - this.next, m = s.m; s.x = damp(s.x, this.row(i).x, 11, dt); m.k = damp(m.k, 1, 8, dt); m.position.x = s.x; m.scale.setScalar(m.size * (0.7 + 0.3 * m.k)); m.u.uK.value = m.k; m.u.uOn.value = damp(m.u.uOn.value, i ? 0 : 1, 10, dt); if (s.lot && s.state !== 'fly') s.lot.position.set(s.x, this.row(0).y, this.row(0).z); }
    this.shelf.tick(dt, this.st.map(s => s.l)); const o = this.tail; o.position.x = damp(o.position.x, this.row(-1).x, 11, dt); o.position.y = this.row(-1).y; o.scale.setScalar(this.a / o.size);
  }
}

export const defi = {
  id: 'genesis', status: 'integration', gesture: 'tap', seconds: 70, medals: [1800, 4800, 7400], text,
  async setup(g) {
    const S = g.S = stage(g), D = g.D = draw(g); S.calm(); crew(g); g.done = 0; g.messages('low');
    const xy = g._xy; g._xy = at => { const p = xy.call(g, at), m = Math.min(130, innerWidth * 0.31); p.x = clamp(p.x, m, innerWidth - m); return p; }; // words that pop up never leave the screen
    const beat = () => g.ramp(1.2, 0.8) * (1 - 0.3 * clamp((g.combo - 6) / 26)), once_ = (k, vars) => { const T = g.told ||= {}; if (T[k] > g.time - (k === 'far' ? 5 : 1e9)) return; T[k] = g.time; g.toast(k, vars && { vars }); }; // a clean run makes the ballet faster, a mistake lets it breathe
    const B = g.B = new Garden(g, S, {
      feed: item => { g.ui.unsay('bad'); g.sfx('tick', { pitch: 2 + item.n % 5 }); if (item.big) once_('heavy'); }, busy: () => { g.sfx('hover'); once_('busy'); }, far: n => { g.sfx('hover'); once_('far', { n }); },
      ripe: (s, bad) => { if (bad) { g.sfx('step'); once_('forger'); } else g.sfx('lamp', { pitch: s.i }); }, send: () => g.sfx('whoosh', { d: 0.28 }), wait: () => g.sfx('drop'),
      settle: (sl, chain) => { const at = sl.m.position.toArray(), q = sl.age < 0.45 ? 'perfect' : sl.age < 1.15 ? 'great' : 'good'; g.done++; g.hit(q, { at, by: [at[0], at[1] + B.a * 1.22, at[2]], base: BASE * (sl.big ? 1.5 : 1) * (1 + 0.35 * Math.min(4, chain)), ring: 0 }); /* a ring seen from the side would cross the numbers out */ if (chain >= 2) { g.ui.pop(g.t('run', { n: chain + 1 }), { kind: 'great', ...g._xy([at[0], at[1] - B.a * 1.6, at[2]]) }); g.act('zelie', 'joy'); } },
      lie: s => { if (!D.false_.length || g.k < D.false_[0] || g.helping || !g.live || s.redone) { s.redone = false; return false; } D.false_.shift(); s.redone = true; return true; },
      fake: s => { g.miss('fake', { at: s.at.toArray(), cost: 2 }); s.shake = 1; B.redo(s); }, seen: s => { if (g.live) g.hit('good', { at: s.at.toArray(), base: BASE, word: 'seen' }); }, raw: s => g.miss('raw', { at: s.at.toArray(), cost: 1 }),
    }, beat);
    B.grow(); B.grow(); B.P.look({ dur: 1.6, pitch: 0.205, area: g.portrait ? { y0: 0.125, y1: 0.80 } : innerHeight < 480 ? { y0: 0.235, y1: 0.9 } : { y0: 0.13, y1: 0.86 } });
  },
  async run(g) {
    const { B, D } = g; let i = 0, wait = 0.05, full = 0, idle = { id: null, t: 0 }, acts = 0, beat = 0; const more = () => { const s = B.grow(); g.sfx('quest'); g.ui.pop(g.t('more'), { kind: 'great', ...g._xy(s.at.toArray()) }); g.act('zelie', 'proud'); };
    // keyboard and gamepad: Space hands over the batch that comes first ; 1 to 4, or the arrows, are the flowers in the order one reads them
    const K = { ArrowLeft: 0, ArrowRight: 1, ArrowUp: 2, ArrowDown: 3, 1: 0, 2: 1, 3: 2, 4: 3, '&': 0, 'é': 1, '"': 2, "'": 3 }; if (!B.port) Object.assign(K, { ArrowUp: 1, ArrowRight: 3, ArrowDown: 2 });
    g.key(k => { if (k === ' ' || k === 'Enter') { const q = B.lowest(); if (q) B.give(q); return true; } if (K[k] == null) return false; const s = B.st[B.keys[K[k]]]; if (s) B.touch(s); return true; });
    /** the best thing to do now, for the ring and the help */
    const plan = () => {
      const raw = B.st.filter(s => s.state === 'work' && s.left > 0.5).sort((a, b) => a.left - b.left)[0], lie = B.st.find(s => s.state === 'false'), bad = lie ? { tap: lie.h } : raw ? { tap: raw.h } : { do: () => {} };
      const ripe = B.st.filter(s => s.state === 'ripe').sort((a, b) => a.item.n - b.item.n)[0]; if (ripe) return { tap: ripe.h, in: 0, id: 'h' + ripe.item.n, bad };
      const soon = B.st.filter(s => s.state === 'work').sort((a, b) => a.left - b.left)[0]; if (soon && soon.left < 0.3 && !(D.false_.length && g.k > D.false_[0] - 0.01)) return { tap: soon.h, in: soon.left, id: 'h' + soon.item.n, bad: null };
      const q = B.lowest(); if (q && B.free && B.slots.has(q.item.n)) return { tap: q.h, id: 'b' + q.item.n, bad }; return { wait: true };
    };
    for (const k of ['feed', 'send']) { const f = B.on[k]; B.on[k] = (...a) => { acts++; f(...a); }; }
    g.on(dt => {
      if (!g.live) return; const k = g.k; wait -= dt; full = Math.max(0, full - dt);
      if (wait <= 0) { if (B.queue.length < CAP) { B.arrive(D.items[D.order[i++]]); g.sfx('tick', { pitch: -6 }); wait = B.beat() * (i < 3 ? 1.35 : [0.6, 0.62, 0.85, 1.3, 2.2][B.queue.length - 1] ?? 1) * (k > 0.88 ? 0.8 : 1); } else { /* a full line only stops the next batches: the time lost is the price */ if (!full) { full = 9; g.sfx('hover'); g.toast('full'); for (const q of B.queue) q.no = 1; } wait = 0.35; } if (g.helping) wait *= 1.5; }
      if (B.st.length === 2 && (g.done >= 6 || k > 0.3)) more(); if (B.st.length === 3 && (g.done >= 20 || k > 0.6)) more();
      const h = plan(); g.hint = h; if (h.id !== idle.id) idle = { id: h.id, t: 0 }; idle.t += dt; beat -= dt; // a ring shows what to touch: always at the start, later only to someone who hesitates
      const o = h.tap?.obj; if (o && (h.in ?? 0) <= 0.05 && beat <= 0 && (acts < 5 && idle.t > 0.25 || g.helping || idle.t > 3.2)) { beat = 0.85; const p = h.tap.station ? h.tap.station.at : o.position; g.ring([p.x, p.y, p.z + 0.4], PAL.sys, { size: h.tap.station ? B.w * 0.62 : B.c * 0.95, normal: [0, 0.1, 1], dur: 0.8, width: 0.05 }); }
    });
    await g.until(() => !g.live);
  },
  async end(g) { // every flower opens, and the greenhouse shines as much as it has worked
    const { B } = g, k = clamp(g.done / 45); for (const s of B.st) { if (s.state === 'false') s.l.proof.bad(false); s.l.held = false; s.l.open(1); } g.act('zelie', 'joy', 'camera'); g.sfx('star'); g.isle.landmark.setLit?.(0.3 + 0.7 * k); await g.wait(1.3); const all = [...B.queue.map(q => q.lot), ...B.shelf.all, ...B.st.flatMap(s => [s.l, s.l.proof, s.lot, s.tray]), ...[...B.slots.values()].flatMap(s => [s.m, s.lot]), B.tail, B.line].filter(Boolean); B.over = true; g.tween(0.4, k => { for (const o of all) { o.position.y -= 0.05 * k; o.scale.multiplyScalar(1 - 0.25 * k); if (k >= 1) o.visible = false; } }, 'in').catch(() => {});
    g.cam.frame(g.portrait ? { at: [DOME.x, 4.2, DOME.z], w: 11, h: 15, pitch: 0.12, fov: 36 } : { at: [DOME.x + 3, 3.6, DOME.z], w: 20, h: 11, pitch: 0.12, fov: 36 }, 1.8).catch(() => {}); await g.wait(1.2);
  },
};
