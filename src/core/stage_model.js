// The model: the whole of Syscoin in glass, brass and chains, on one stand. Each floor leans on the one below. What has not been learnt yet is there from
// the start, in clear glass, behind a plate with a question mark: every island gives one floor its colour and its name.
//
//   const M = S.model({ know: ['core', 'btc'] });           the parts that already have their colour. M.position = where the stand is on the ground
//   await M.rise();  M.look({ dur: 1.4 });                  the stand comes up through the ground, the camera shows it whole
//   await M.pull('zk');  M.look({ on: 'zk' });              a floor slides forward like a drawer, the lens follows it
//   await M.learn('zk');                                    the colour runs along the floor, the plate turns round, the chains come
//   M.run(1);                                               the machine turns: blocks are filled, hook on and slide away
//   await M.send(pearl, 'core');                            a payment flies into the block that is being filled, and stays in it
//   await M.sink();                                         the stand goes back into the ground
//
// Parts: btc (the work), core and nevm (layer 1, twins), node (blue lanterns), sentry (the same lanterns in mint, and the lock), zk (layer 2), mark (a landmark in Bitcoin, dotted), you (the key).
// Steel chains are links that work today, dotted ones are links in preparation.
import { THREE } from './kit.js';
import { clamp } from './noise.js';
import { GLASS, Thread } from './stage_base.js';
import { Block, Pearl } from './stage.js';
import { eyesGeo, Links, Lock, steel, Studs } from './stage_metal.js';
import { Key, Lanterns } from './stage_pieces.js';
import { Pool, tier } from './stage_glass.js';
import { plate, stand } from './stage_stand.js';

const V = (x, y, z = 0) => new THREE.Vector3(x, y, z), ease = k => k * k * (3 - 2 * k), quiet = p => p?.catch?.(() => {});
/** the floors, from the ground up, in metres: height of the middle of the blocks, how far in front they run, side of a block, gap, how many on a phone and on a wide screen, and how many blocks of Core pass while one is made here */
export const FLOORS = {
  btc: { y: 0.76, z: 0.34, size: 1.02, gap: 0.62, n: [3, 5], kind: 'btc', every: 4 },
  core: { y: 2.38, z: 0.34, size: 0.86, gap: 0.46, n: [4, 6], kind: 'sys', every: 1 },
  nevm: { y: 3.60, z: -0.30, size: 0.86, gap: 0.46, n: [4, 6], kind: 'nevm', every: 1 },
  zk: { y: 5.18, z: 0.0, size: 0.46, gap: 0.40, n: [6, 10], kind: 'zk', every: 0.2 },
};
const TOP = 6.02, BACK = -1.05, SIDE = 0.32, PLATE = [1.12, 0.29];
/** feet of the lanterns: the four corners of layer 1, where no block passes in front of them */
const LAMPS = [1.30, 4.12], ARM = [0.13, 0.24], FORM = { TOP, BACK, SIDE, lamps: LAMPS, arm: ARM, floors: FLOORS };
/** what the plates say: the same words in every language */
const NAMES = [['?', '', '#4a4f57'], ['Bitcoin', '', '#a9500c'], ['Core', 'L1', '#1546b8'], ['NEVM', 'L1', '#5636b4'], ['zkSYS', 'L2', '#ad2b7e'], ['Pali', '', '#8a5a08']], ROW = { btc: 1, core: 2, nevm: 3, zk: 4, you: 5 };

/** The eye bolts of a whole floor in one draw. A block that leaves its row for a while takes its own back */
const _m = new THREE.Matrix4(), plain = () => Math.max(0, tier() - 1);
class Bolts extends THREE.InstancedMesh {
  constructor(list, row) { super(eyesGeo(plain()), steel({ color: '#b2b6ba' }), list.length || 1); this.list = list; this.row = row; this.frustumCulled = false; this.raycast = () => {}; }
  updateMatrixWorld(f) {
    let n = 0, moved = false; const A = this.instanceMatrix.array; for (const b of this.list) { const e = b.eyes, home = b.parent === this.row; if (!e) continue; e.layers.set(home ? 31 : 0); if (!home || !b.visible || !e.visible) continue; b.updateMatrix(); e.updateMatrix(); const m = _m.multiplyMatrices(b.matrix, e.matrix).elements, o = n++ * 16; for (let i = 0; i < 16; i++) { const v = Math.fround(m[i]); if (A[o + i] !== v) { A[o + i] = v; moved = true; } } }
    this.count = n; if (moved) this.instanceMatrix.needsUpdate = true; super.updateMatrixWorld(f);
  }
}

/** All the steel chains of the model in one draw: those of the floors, then those between two floors, which cast no shadow on a phone. Each one lays its own links, here they are put together */
class Steel extends Links {
  constructor(M) { super({ far: tier() < 2, max: 72 * (Object.keys(M.rows).length + M.ties.length) }); this.M = M; this.onBeforeShadow = () => { if (tier() < 2) this.count = this.first; }; this.onAfterShadow = () => { this.count = this.all; }; }
  lay() {
    const { M } = this, A = this.instanceMatrix.array, K = this.lk.array; let n = 0; const take = (l, r) => { const home = l.parent === (r || M) && (!r || r.parent === M); l.layers.set(home ? 31 : 0); if (!home || !l.visible || r && !r.visible) return; const c = l.count, o = n * 16; A.set(l.instanceMatrix.array.subarray(0, c * 16), o); K.set(l.lk.array.subarray(0, c * 4), n * 4); if (r) { const { x, y, z } = r.position; for (let i = o + 12; i < o + c * 16; i += 16) { A[i] += x; A[i + 1] += y; A[i + 2] += z; } } n += c; };
    for (const p in M.rows) take(M.rows[p].line, M.rows[p]); this.first = n; for (const l of M.ties) take(l); this.count = this.all = n; this.instanceMatrix.needsUpdate = this.lk.needsUpdate = true;
  }
}

/** One floor: a row of blocks. Place 0, at the right end, is the block being filled, in clear glass. The same blocks come back again and again: nothing is made while the machine turns */
class Row extends THREE.Group {
  constructor(M, part) {
    super(); const F = this.F = FLOORS[part], n = this.n = F.n[M.port ? 0 : 1]; this.M = M; this.part = part; this.step = F.size * (1 + F.gap); this.right = M.R - F.size / 2 - 0.03; this.slide = 0; this.known = 0; this.out = 0; this.list = []; this.made = 0; this.c = 0; this.k = 0;
    for (let i = 0; i <= n; i++) { const b = new Block({ kind: F.kind, size: F.size, pays: 3 + (i * 7 + n) % 3, seed: i * 3.17 + F.y }); b.thread('x'); b.at = i; b.full = i ? 1 : 0; b.hue = 0; this.list.push(b); this.add(b); }
    this.line = new Links({ size: F.size, color: GLASS[F.kind][0], cut: () => this.list, far: tier() < 2 }); this.bolts = new Bolts(this.list, this); this.add(this.line, this.bolts); this.size = F.size; this.lay();
  }
  /** middle of place i, in the space of the model */
  place(i, out = V(0, 0)) { return out.set(this.right - (i + this.slide) * this.step, this.F.y, this.F.z + this.out); }
  block(i) { return this.list.find(b => b.at === i); }
  lay() {
    const n = this.n; this.position.set(0, this.F.y, this.F.z + this.out);
    for (const b of this.list) { const i = b.at + this.slide; b.position.x = this.right - i * this.step; b.fade(Math.max(clamp(i - n + 1.2), clamp(-i * 1.4)) * 0.999); if (b.out) b.visible = false; b.clear(1 - clamp(this.known * (n + 2) - (n - i)) * b.full); }
    this.line.set([V(this.right - (n - 0.2) * this.step, 0), V(this.right, 0)]); this.line.u.uTail.value = 0.14; return this;
  }
  /** the block of place 0 is finished: it takes its colour, everything moves one place to the left, and the oldest comes back at the right, empty */
  tick(k) {
    this.k = k; const b = this.block(0); if (k < 0.4) { b.full = ease(k / 0.4); b.lit(0.55 * Math.sin(Math.min(1, k / 0.4) * Math.PI) * this.known); this.slide = 0; } else { b.full = 1; b.lit(0); this.slide = ease((k - 0.4) / 0.6); }
    this.lay();
  }
  shift() { for (const b of this.list) b.at++; const o = this.list.find(b => b.at > this.n); o.at = 0; o.full = 0; if (o.ours) o.show(o.pays, false); this.slide = 0; this.k = 0; this.made++; this.onShift?.(o); this.lay(); }
}

export class Model extends THREE.Group {
  constructor(S, { know = [], first = 3000 } = {}) {
    super(); this.S = S; this.ctx = S.ctx; this.isModel = true; const port = this.port = S.ctx.portrait; this.R = port ? 1.98 : 3.55; this.rows = {}; this.ties = []; this.speed = 0; this.plates = {}; this.has = { node: 0, sentry: 0, you: 0, mark: 0 };
    this.add(this.stand = stand(this.R * 2, port, FORM)); for (const p in FLOORS) this.add(this.rows[p] = new Row(this, p));
    const { btc, core, nevm, zk } = this.rows, num = this.num = first + core.n, L = -this.R + PLATE[0] / 2 + (port ? 0.02 : 0.1); core.list.forEach(b => b.number(S.num(num - b.at))); core.onShift = b => { b.number(S.num(num + core.made)); this._ring(); };
    for (const p in ROW) { const q = this.plates[p] = plate(ROW[p], NAMES, PLATE), F = FLOORS[p]; if (F && p !== 'btc') q.position.set(L, F.y - F.size / 2 - 0.05 - PLATE[1] / 2, F.z + F.size * 0.30 + 0.03); else q.position.set(L, p === 'btc' ? 0.125 : TOP - 0.06 - PLATE[1] / 2, p === 'btc' ? 1.17 : BACK + 1.01); this.add(q); }
    // the chains between the floors. Each one follows its blocks
    for (let i = 0; i <= core.n; i++) this.tie('nevm', () => this.edge(core, i, 1, 0, -0.30), () => this.edge(nevm, i, -1, 0, -0.16) /* behind the plate of the row, never across its name */, { size: 0.5, gone: () => Math.max(clamp(i + core.slide - core.n + 1.2), clamp(-(i + core.slide) * 1.4)) });
    this.tie('btc', () => this.edge(btc, 1, 1, -0.10), () => this.edge(core, 1, -1, 0.16), { size: 0.62 });
    this.tie('zk', () => this.edge(zk, port ? 2 : 4, -1), () => this.edge(core, port ? 1 : 2, 1, port ? 0.24 : 0.2), { size: 0.5 });
    this.tie('zk', () => this.edge(zk, port ? 4 : 7, -1), () => this.edge(nevm, port ? 2 : 4, 1, 0), { size: 0.5 });
    this.tie('mark', () => this.edge(core, port ? 1 : 2, -1, -0.2), () => this.edge(btc, port ? 2 : 3, 1, 0.1), { real: 0, gone: () => 1 - this.has.mark });
    this.add(this.studs = new Studs(this.ties.length * 2), this.pool = new Pool(btc, btc.list, 0.2405, [-this.R - 0.49, -1.46, this.R + 0.49, 0.96]));
    // the nodes, then the Sentries: four lanterns on the columns, around layer 1. Their lock closes on every fifth block of Core
    const x = this.R + SIDE + ARM[0], z = BACK + ARM[1]; this.watch = new Lanterns([[-x, LAMPS[0], z], [x, LAMPS[0], z], [-x, LAMPS[1], z], [x, LAMPS[1], z]], { size: 0.62 }); this.add(this.watch); this.lock = new Lock(core.F.size); this.lock.set(0); this.lock.visible = false;
    // you: a key and a payment, on the top board
    this.key = new Key({ size: 0.72, plain: tier() < 2 }); this.key.position.set(port ? 0.05 : -0.2, TOP + 0.42, -0.1); this.add(this.key); this.pearl = new Pearl(S, { r: 0.21 }); this.pearl.position.set(port ? 1.05 : 1.0, TOP + 0.40, -0.1); this.add(this.pearl);
    // shadows that nobody could see: the eye bolts, and on a phone the thin chains, the plates, the key and the lanterns
    for (const p in this.rows) for (const b of this.rows[p].list) b.eyes.castShadow = false; if (tier() < 2) for (const o of [...this.ties, ...Object.values(this.plates), this.key, this.pearl, this.watch]) o.traverse(q => { q.castShadow = false; });
    for (const p of know) this.know(p, 1); if (know.includes('zk')) for (const l of this.ties) if (l.part === 'zk') l.real = 0; /* whoever knows zkSYS already knows that its links are still being prepared on the real network */ this._ring(); this.lay(); this.add(this.steel = new Steel(this)); S.ctx.on(dt => this.update(dt));
  }
  /** a point on the top (s = 1) or under (s = -1) the block at place i of a floor */
  edge(r, i, s, dx = 0, dz = 0) { return r.place(i).add(V(dx, s * r.F.size * 0.5, dz)); }
  /** a chain between two floors. a, b = its two ends (functions). on 0..1: is it hooked on ? real 0..1: steel, or dots for what is still being prepared */
  tie(part, a, b, { size = 0.5, gone = () => 0, real = 1 } = {}) { const l = new Links({ size, cut: () => [], far: true }), d = l.dots = new Thread([a(), b()], { color: '#1f5fe6', width: 0.062, dots: 0.20 }); l.a = a; l.b = b; l.part = part; l.gone = gone; l.on = 1; l.real = real; this.add(l, d); this.ties.push(l); return l; }
  known(p) { return this.rows[p] ? this.rows[p].known : this.has[p] || 0; }
  /** colour of a part, 0 (clear glass) to 1 */
  know(p, k = 1) { if (this.rows[p]) { this.rows[p].known = k; this.rows[p].lay(); } else { this.has[p] = k; if (p === 'node' || p === 'sentry') { const { node, sentry: s } = this.has; if (s > 0.5) this.watch.all('mint', s); else this.watch.all('blue', Math.max(node, s) * (1 - s * 1.6)); this._ring(); } } const q = this.plates[p]; if (q) q.rotation.x = Math.PI * (1 - ease(clamp(Math.max(k, q.named || 0) * 2.4 - 1.2))); return this; }
  /** its plate alone turns round and says its name ; the row takes its colour later, when it is learnt */
  reveal(p, dur = 0.8) { const q = this.plates[p]; return this.ctx.tween(dur, k => { q.named = 0.5 + 0.5 * k; this.know(p, this.known(p)); }, 'lin'); }
  _ring() { const c = this.rows.core, k = this.has.sentry, b = c.list.filter(b => b.at > 0 && (this.num + c.made - b.at) % 5 === 0).sort((p, q) => p.at - q.at)[0]; if (!k || !b) { this.lock.visible = false; for (const q of c.list) q.mint(0); return; } if (this.lock.parent !== b) b.add(this.lock); this.lock.visible = true; this.lock.set(k); this.lock.clip(k); for (const q of c.list) q.mint(q.at >= b.at ? k : 0); }
  lay() { for (const l of this.ties) { const p = [l.a(), l.b()], k = (1 - l.gone()) * (0.22 + 0.78 * this.known(l.part)) * l.on; l.set(p); l.k(k * l.real); l.dots.visible = k * (1 - l.real) > 0.01; if (l.dots.visible) { l.dots.set(p); l.dots.u.uK.value = k * (1 - l.real); } const up = p[0].y < p[1].y ? 1 : -1, i = this.ties.indexOf(l) * 2; this.studs.put(i, p[0], up, l.size * 1.5, k * l.real); this.studs.put(i + 1, p[1], -up, l.size * 1.5, k * l.real); } this.pool.tick(); }
  update(dt) {
    if (this.speed > 0) for (const p in this.rows) { const r = this.rows[p]; r.c += dt * this.speed * 0.42 / r.F.every; if (r.c >= 1) { r.c %= 1; r.shift(); } const part = p === 'zk' ? 0 : 0.62; r.tick(clamp((r.c - part) / (1 - part))); }
    this.lay();
  }
  /** the machine stops, and what was moving comes to its place */
  rest(dur = 0.45) { this.speed = 0; return Promise.all(Object.values(this.rows).map(async r => { const k0 = r.k; r.c = 0; if (!k0) return; const on = k0 > 0.4; await this.ctx.tween(dur, k => r.tick(k0 + ((on ? 1 : 0) - k0) * k), 'out'); if (on) r.shift(); r.tick(0); })); }
  run(k = 1) { this.speed = k; return this; }
  /** a floor comes forward (k = 1), the others go back in line. Nothing = all in line */
  pull(part, k = 1, dur = 0.9) { const L = Object.values(this.rows).map(r => [r, r.out, r.part === part ? 0.8 * k : 0]); this.ctx.sfx('whoosh', { d: 0.4 }); return this.ctx.tween(dur, q => { for (const [r, a, b] of L) { r.out = a + (b - a) * q; r.lay(); const p = this.plates[r.part]; if (r.part !== 'btc') p.position.z = r.F.z + r.F.size * 0.30 + 0.03 + r.out; } }, 'io'); }
  /** the colour runs along the floor, the plate turns round, the chains tighten */
  async learn(part, dur = 1.5) { const c = this.ctx, r = this.rows[part]; [0, 4, 7, 12].forEach((p, i) => quiet(c.wait(dur * i / 4).then(() => c.sfx('ring', { pitch: p })))); quiet(c.wait(dur * 0.62).then(() => c.sfx('lock'))); if (r) quiet(c.tween(dur, k => r.list.forEach((b, i) => b.at && b.lit(0.6 * Math.exp(-Math.pow(((r.n - b.at) / r.n * 1.4 - 0.2 - k * 1.3) * 5, 2)))), 'lin')); await c.tween(dur, k => this.know(part, k), 'lin'); return this; }
  /** a payment flies into the block that is being filled */
  async send(p, part) { const r = this.rows[part], b = r.block(0), s = this.speed; this.speed = 0; const to = this.localToWorld(r.place(0)); p.parent.worldToLocal(to); await p.fly(to.clone().add(V(0, r.F.size * 0.9, 0)), { dur: 0.8, arc: 0.6 }); this.ctx.sfx('drop'); const y = p.position.y; await this.ctx.tween(0.3, k => { p.position.y = y - (y - to.y) * k; p.scale.setScalar(1 - 0.5 * k); }, 'in'); p.visible = false; b.show(b.pays, true); this.speed = s; return b; }
  /** up through the ground, and back */
  rise(dur = 1.1) { const y = this.ground ??= this.position.y; this.visible = true; this.ctx.sfx('dock'); return this.ctx.tween(dur, k => { this.position.y = y - 7.4 * (1 - k); }, 'out'); }
  sink(dur = 0.8) { const y = this.ground ??= this.position.y; this.ctx.sfx('whoosh', { d: 0.5 }); return this.ctx.tween(dur, k => { this.position.y = y - 7.4 * k; }, 'in').then(() => { this.visible = false; }); }
  /** a floor lights up for a moment, to show which one is meant */
  glint(part, dur = 0.9) { const L = part === 'sentry' ? [this.rows.core] : [this.rows[part]].filter(Boolean); return this.ctx.tween(dur, k => { for (const r of L) for (const b of r.list) if (b.at) b.lit(0.55 * Math.exp(-Math.pow(((r.n - b.at) / r.n * 1.2 - k * 1.5 + 0.2) * 4, 2))); }, 'lin'); }
  /** the picture of the whole stand, or of one floor and what is next to it. Its look() already has the right angle */
  frame(on = null) {
    const p = this.position, s = this.scale.x, y0 = this.ground ?? p.y, F = FLOORS[on], c = F ? [F.y + (on === 'btc' ? 0.7 : 0.1), 3.9] : on === 'you' ? [5.4, 3.6] : [this.port ? 2.98 : 3.42, 6.9], H = c[1] * s, port = this.port, P = this.S.board({ at: [p.x, y0 + c[0] * s, p.z], tall: port ? Math.min(480 / H, 350 / ((this.R * 2 + 1.0) * s)) : 60, wide: 430 / H }), look = P.look;
    P.shot = { yaw: -0.12, pitch: 0.12, soft: 0.5, beside: true, area: () => this.S.free() }; P.look = (o = {}) => look({ dur: 1.4, ...P.shot, ...o });
    if (!port) { const w = (this.R * 2 + 1.5) * s; P.box.w = F ? w * 0.74 : w; if (F) P.box.at[0] = p.x + (w - P.box.w) / 2; } /* wide: the whole stand, or the end of a row where things happen */ return P;
  }
  look({ on, ...o } = {}) { const P = this.frame(on); P.look(o); return P; }
  dispose() { for (const p in this.rows) { this.rows[p].list.forEach(b => b.dispose()); this.rows[p].line.dispose(); this.rows[p].bolts.dispose(); } this.ties.forEach(l => { l.dispose(); l.dots.dispose(); }); this.steel.dispose(); this.studs.dispose(); this.pool.dispose(); this.lock.dispose(); this.watch.dispose(); this.key.dispose(); this.pearl.dispose(); }
}

/** the matter of the stand and of its plates, for what is prepared ahead (spares.js) */
export const sample = () => new THREE.Group().add(stand(3.96, true, FORM), plate(1, NAMES, PLATE), new Bolts([], null), new Pool(new THREE.Group(), [], 0, [0, 0, 0, 0]));
