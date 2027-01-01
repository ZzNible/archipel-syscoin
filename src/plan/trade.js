// What a part gets, and what it gives. While its page is open the machine shows it, one thing after the other: something travels along a link with one word beside it, the part at the other end wakes up
// for a moment, and the line of the panel that says the same thing lights up (panel.js). Nothing is changed in the machine: another page, or a script that begins, stops it at any moment.
//
//   const t = new Trade(m); t.start('core', way => {});     way = 'g': what this part gets, 'v': what it gives, null: nothing for a moment
//   t.update(dt); t.stop();
import { THREE, glow, glowMat } from '../core/kit.js';
import { clamp } from '../core/noise.js';
import { once } from '../core/stage_base.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z), ease = k => k * k * (3 - 2 * k), YES = 1, BOOK = 0;
/** seconds: a thing comes out, travels, goes in, then a silence. FIRST = the time the camera takes to come */
const OUT = 0.35, WAY = 1.6, IN = 0.4, REST = 0.7, FIRST = 1.3, AWAKE = 0.66;
/** the share of its turn where a row is at rest: after it, its new block is finished and everything slides (see Row.tick in core/stage_model.js) */
const STILL = { btc: 0.61, core: 0.61, nevm: 0.61, zk: 0.38 };

// ---------- where things start and arrive: functions, since blocks move ----------
const block = (m, p, i, dz = 0.5) => { const r = m.M.rows[p], b = r.block(i), v = V(); const f = () => v.copy(b.position).add(r.position).add(m.M.position).add({ x: 0, y: 0, z: dz * r.F.size }); f.b = b; return f; };
const screen = m => () => m.desk(0.18), flame = m => () => m.lamp().add({ x: 0, y: 0, z: 0.2 }), board = (m, x = m.R * 0.99, y = 6.30) => () => V(x, y, -0.05).add(m.M.position), cup = m => () => m.M.pearl.position.clone().add(m.M.position);
/** a phone held upright with the bars of its browser: no room for a word above the machine. A phone held sideways: no room at the right of it */
const short = m => m.port && innerHeight < 700, flat = m => !m.port && innerHeight <= 480;
/** on a phone the word keeps to the free height y between two rows while its thing goes by: it never covers a block, a name or the gold coin */
const gap = (m, y) => m.port ? { side: 'r', hold: y } : flat(m) ? { side: 'l', hold: y } : { side: 't' };
/** along a chain or a line of dots, in front of it. n = which one, when there are several */
const tie = (m, part, n = 0) => { const l = m.M.ties.filter(l => l.part === part)[n], end = f => () => f().add(m.M.position).add({ x: 0, y: 0, z: 0.36 }); return { a: end(l.a), b: end(l.b), l, still: 1 }; };
/** the Sentries sign, and their lock closes on the newest block: the machine does the rest by itself (see ring) */
const lock = m => { const n = m.no(1), b = m.core(n); return { lock: 1, on: b, cls: 'good', still: 1, tick: k => { if (k === 0) m.flare = 1; if (k > 0.22 && m.last < n) { m.flare = 1; m.prev = m.last; m.last = n; m.shut = 0; } } }; };

/** for each part, what happens in turn. way: this part gets it (g) or gives it (v). far: the part at the other end. word: its key in the words of the plan. side: where this word stands beside it (above, if nothing is said). hold: the height it keeps meanwhile, low: the height it never leaves upward (metres). it: what travels, from a to b. still: the rows wait meanwhile. fresh: it begins with a new block. yes: from this share of the way on, the computers show that it is right */
const TRADE = {
  you: [m => ({ way: 'g', word: 'f_yes', on: m.M.key, side: short(m) ? 'l' : 't', tick: k => { if (!m.c.app.reduced) m.M.key.rotation.x = Math.PI * 2 * ease(k); } }), m => ({ way: 'v', word: 'f_pay', it: 'gold', far: 'node', a: cup(m), b: screen(m) })],
  zk: [m => ({ way: 'g', word: 'f_small', it: 'few', far: 'you', ...gap(m, 5.78), a: m.port ? board(m, 0.30, 6.55) : board(m, 2.3), b: block(m, 'zk', 0) }), m => ({ way: 'v', word: 'f_data', it: 'zk', far: 'core', side: m.port ? 'b' : 'r', ...tie(m, 'zk', 0) }), m => ({ way: 'v', word: 'f_res', it: 'zk', far: 'nevm', side: 'r', ...tie(m, 'zk', 1) })],
  nevm: [m => ({ way: 'g', word: 's_ask', it: 'pearl', far: 'node', a: screen(m), b: block(m, 'nevm', 0) }), m => ({ way: 'v', word: 'f_print', it: 'nevm', far: 'core', a: block(m, 'nevm', 0), b: block(m, 'core', 0) }), m => ({ way: 'g', word: 'f_res', it: 'zk', far: 'zk', side: 'r', ...tie(m, 'zk', 1) })],
  core: [m => ({ way: 'g', word: 'f_pay', it: 'pearl', far: 'node', a: screen(m), b: block(m, 'core', 0) }), m => ({ way: 'g', word: 'f_work', it: 'spark', far: 'btc', side: flat(m) ? 'l' : 'r', ...tie(m, 'btc') }), m => ({ way: 'v', word: 'f_block', it: 'sys', far: 'node', still: 1, fresh: 1, a: block(m, 'core', 1), b: screen(m) }), m => ({ way: 'g', word: 'f_lock', far: 'sentry', ...lock(m) })],
  sentry: [m => ({ way: 'g', word: 'f_block', it: 'sys', far: 'core', still: 1, fresh: 1, a: block(m, 'core', 1), b: flame(m) }), m => ({ way: 'v', word: 'f_lock', far: 'core', ...lock(m) })],
  node: [m => ({ way: 'g', word: 'f_pay', it: 'pearl', far: 'you', side: m.port || flat(m) ? 'l' : 't', low: m.port ? 3.95 : undefined, a: board(m), b: screen(m), yes: 0.97 }), m => ({ way: 'v', word: 's_check', it: 'pearl', far: 'core', a: screen(m), b: block(m, 'core', 0), yes: 0 }), m => ({ way: 'g', word: 'f_block', it: 'sys', far: 'core', still: 1, fresh: 1, a: block(m, 'core', 1), b: screen(m) })],
  btc: [m => ({ way: 'g', word: 'f_print', it: 'sys', far: 'core', a: block(m, 'core', 0), b: block(m, 'btc', 0) }), m => ({ way: 'v', word: 'f_same', it: 'spark', far: 'core', side: flat(m) ? 'l' : 'r', low: m.port ? 1.58 : undefined, ...tie(m, 'btc') })],
};
/** the work of the miners: an ember, since a mere light is lost in front of a bright sky */
export const ember = S => { const g = S.add(new THREE.Group()), b = new THREE.Mesh(once('pl-ember', () => new THREE.SphereGeometry(0.095, 20, 14)), once('pl-ember-m', () => glowMat('#ff7a14', 1.5))); b.raycast = () => {}; g.add(b, glow('#ff8a3a', 0.66, 0.9)); g.r = 0.13; return g; };
const DOT = { gold: 'pay', zk: 'zk', nevm: 'nevm', sys: 'sys', spark: 'btc' };

export class Trade {
  constructor(m) { this.m = m; this.p = null; this.box = {}; }
  /** the things that travel are made once, the first time they are needed */
  thing(k) {
    const S = this.m.S, few = n => { const g = S.add(new THREE.Group()); for (let i = 0; i < n; i++) { const p = S.pearl({ ours: false, r: 0.075 }); g.add(p); p.position.set([0, -0.17, 0.15][i], [0.07, -0.05, -0.10][i], 0); } g.r = 0.2; return g; };
    return this.box[k] ||= k === 'gold' ? S.pearl({ r: 0.19 }).sign(1) : k === 'pearl' ? S.pearl({ ours: false, r: 0.115 }) : k === 'few' ? few(3) : k === 'spark' ? ember(S) : S.print({ kind: k, seed: { zk: 9, nevm: 7, sys: 5 }[k], size: 0.36 });
  }
  start(p, tell = () => {}) { this.stop(); if (!TRADE[p]) return; this.p = p; this.tell = tell; this.i = 0; this.t = -FIRST; this.made = this.m.M.rows.core.made; this.locks = TRADE[p].some(f => f(this.m).lock); }
  stop() { if (this.now) { this.leave(); this.m.show(BOOK); } this.p = null; }
  /** what is shown stands on rows that do not move: one that has begun to slide hurries to its place, then they all wait. fresh: layer 1 first finishes the block that is being filled. true = nothing slides */
  still(dt, fresh) {
    const { rows } = this.m.M, now = fresh && rows.core.made === this.made; let ok = !now;
    for (const p in STILL) { const r = rows[p], end = STILL[p]; if (r.c > end || now && (p === 'core' || p === 'nevm')) { r.c = Math.min(0.9999, r.c + dt * (r.c > end ? 0.4 : 1)); ok = false; } else r.c = Math.min(r.c, end - 0.02); } return ok;
  }
  enter(w) {
    const { m } = this, o = w.o = w.on || this.thing(w.it); this.now = w; this.t = 0; this.made = m.M.rows.core.made; m.show(w.yes === 0 ? YES : BOOK); if (w.far) m.want[w.far] = AWAKE; if (w.it === 'gold') m.M.pearl.visible = false; if (!w.on) { o.position.copy(w.a()); o.visible = true; o.scale.setScalar(0.001); }
    const pin = w.hold || w.low ? this.pin ||= m.S.add(new THREE.Object3D()) : o; if (pin !== o) { pin.r = o.r; this.stay(); } w.tag = m.S.label(pin, w.word, { side: w.side || 't', cls: w.cls || DOT[w.it] || '' }); this.tell(w.way);
  }
  /** where the word is held, when it does not simply follow its thing */
  stay() { const { now: w, m } = this, { x, y, z } = w.o.position, h = m.M.position.y; this.pin.position.set(x, w.hold ? w.hold + h : Math.min(y, w.low + h), z); }
  leave() {
    const { m, now: w } = this, { M } = m; this.now = null; w.tag?.remove(); this.tell(null); if (w.far) m.want[w.far] = 0; w.l?.pulse(-1); w.b?.b?.lit(0); if (!w.on) { w.o.visible = false; w.o.scale.setScalar(1); } if (w.it === 'gold') { M.pearl.visible = true; M.pearl.scale.setScalar(1); } M.key.rotation.x = 0;
  }
  update(dt) {
    if (!this.p) return; this.t += dt; if (this.t < 0) return; if (!this.now) { const L = TRADE[this.p], w = L[this.i % L.length](this.m); if (w.still && !this.still(dt, w.fresh)) return; this.i++; this.enter(w); } else if (this.now.still) this.still(dt);
    const { now: w, m, t } = this, { o } = w, T = OUT + WAY + IN, still = m.c.app.reduced; w.tick?.(clamp(t / (T - 0.3)));
    if (!w.on) {
      const k = still ? 1 : ease(clamp((t - OUT) / WAY)), u = 1 - k, a = w.a(), b = w.b(), dx = Math.abs(a.x - b.x), lift = w.l ? 0 : 0.95 * dx / (dx + Math.abs(a.y - b.y) + 0.01), z = Math.max(a.z, b.z) + (w.l ? 0.1 : 0.75), s = ease(clamp(t / OUT)) * (1 - ease(clamp((t - OUT - WAY) / IN)));
      o.position.set(a.x * u * u + (a.x + b.x) * u * k + b.x * k * k, a.y * u * u + (a.y + b.y + 2 * lift) * u * k + b.y * k * k, a.z * u * u + 2 * z * u * k + b.z * k * k); o.scale.setScalar(Math.max(0.001, s * (w.it === 'spark' ? 1 + 0.12 * Math.sin(t * 9) : 1))); if (w.hold || w.low) this.stay(); w.l?.pulse(w.it === 'spark' ? k : -1); if (w.yes && t > OUT + WAY * w.yes) m.show(YES);
      if (t > OUT + WAY) { const q = Math.sin(clamp((t - OUT - WAY) / (IN + REST)) * Math.PI); w.b.b?.lit(0.5 * q); if (!w.hit) { w.hit = true; if (!w.b.b) m.hail(w.way === 'g' ? this.p : w.far); } }
      if (w.it === 'gold' && t > T) { m.M.pearl.visible = true; m.M.pearl.scale.setScalar(Math.max(0.001, ease(clamp((t - T) / (REST * 0.8))))); }
    }
    if (t > T + 0.25) w.tag.remove(); if (t > T + REST) { this.leave(); this.t = 0; }
  }
}
