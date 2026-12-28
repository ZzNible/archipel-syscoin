// Long work in small pieces. What takes long is written as a generator (function*) that says `yield` wherever it can be left for a moment.
// The pieces are played one after the other and the page answers in between: a finger on a button never waits for the world to be finished.
//   const W = new Works(); W.add('isle:forge', function* () { ... yield; ... return value; }, 30); await W.need('isle:forge');
// `yield 'name'` names the next piece, for whoever looks for the longest one (log). `yield promise` puts a work aside until the promise is kept (shaders that the graphics card is making, for instance) and gives it what was promised: the next work goes on meanwhile.

/** plays a work to its end, at once; what it waits for is not waited for: only for works that never yield a promise */
export const drain = g => { if (!g || typeof g.next !== 'function') return g; for (;;) { const r = g.next(); if (r.done) return r.value; } };
/** the page may answer, draw and move here, and hear what the graphics card has finished: this piece waits behind all that has come in the meantime (scheduler.yield() would go before it) */
const breath = (() => {
  let c = null; const L = [], open = () => { c = new MessageChannel(); c.port1.onmessage = () => L.shift()?.(); return c; }; // opened with the first use only: an open channel would keep a tool of the command line alive
  return () => typeof MessageChannel !== 'function' ? new Promise(ok => setTimeout(ok, 0)) : new Promise(ok => { L.push(ok); (c || open()).port2.postMessage(0); });
})();

/** `yield CARD`: from here on this work asks things of the graphics card, until `yield FREE`. See only() */
export const CARD = Symbol('card'), FREE = Symbol('free');

export class Works {
  /** now: everything at once, for the robots that test the game. slice: how long the page may wait, in milliseconds */
  constructor({ now = false, slice = 12 } = {}) { this.now = now; this.slice = slice; this.list = []; this.all = new Map(); this.going = false; this.held = 0; this.log = []; /** the pieces that kept the page waiting longer than a slice: [work, piece, ms] */ this.slow = []; this.tell = null; /** how the page breathes between two slices: the game puts its own way here once pictures are drawn (one slice after each picture) */ this.rest = breath; }
  /** a new work, after those that are waiting. make: a generator function, or a plain function. weight: how long it takes compared with the others, for the thread of the first screen. after: works that must be finished before this one starts. Resolves with what it returns; a work that fails says so in the console and gives null: the game goes on without it */
  add(id, make, weight = 1, after = []) { if (this.all.has(id)) return this.all.get(id).done; const w = { id, make, weight, after, g: null, over: false, ms: 0, top: 0, n: 0, at: '' }; w.done = new Promise(ok => { w.ok = ok; }); this.all.set(id, w); this.list.push(w); this.stir?.(); this.go(); return w.done; }
  /** these works come next, in this order, each behind those it cannot start without */
  first(...ids) { const L = [], put = i => { const w = this.all.get(i); if (!w || w.over || L.includes(w)) return; w.after.forEach(put); L.push(w); }; ids.forEach(put); this.list = [...L, ...this.list.filter(w => !L.includes(w))]; return this; }
  /** waits for some works, which become the next ones */
  need(...ids) { this.first(...ids); this.go(); return Promise.all(ids.map(i => this.all.get(i)?.done)); }
  has(...ids) { return ids.every(i => this.all.get(i)?.over); }
  /**
   * What one is waiting for has the graphics card for itself: these works, and those they cannot start without. The others go on as far as they can without it, and wait there until these are over; and still after that, as long as `closed` is true.
   * Without a name: the card is for everybody again
   */
  only(...ids) { const S = new Set(), put = i => { const w = this.all.get(i); if (!w || S.has(i)) return; S.add(i); w.after.forEach(put); }; ids.forEach(put); this.mine = S.size ? S : null; this.stir?.(); return this; }
  mine = null; closed = false;
  /** true once pictures are drawn: a single work at a time has the card, the first of the list among those that want it and may have it. Its queue stays short, and the next picture never waits behind the shaders of five islands */
  single = false;
  apart(w) { return !!this.mine && !this.mine.has(w.id) && (this.closed || this.owed); }
  /** somebody still waits for one of these works */
  get owed() { return !!this.mine && [...this.mine].some(i => !this.has(i)); }
  shut(w) { return !!w.card && (this.apart(w) || this.single && this.list.find(x => x.card && !this.apart(x)) !== w); }
  get idle() { return !this.list.length; }
  /** when nothing is left to do */
  async empty() { while (this.list.length) await Promise.all(this.list.map(w => w.done)); }
  /** 0..1: how much of these works is done (all of them when none is named) */
  share(...ids) { let a = 0, b = 0; for (const w of ids.length ? ids.map(i => this.all.get(i)).filter(Boolean) : this.all.values()) { b += w.weight; a += w.over ? w.weight : Math.min(0.9, w.n / 40) * w.weight; } return b ? a / b : 1; }
  /** somebody plays: nothing more is made until free() */
  hold() { this.held++; } free() { this.held = Math.max(0, this.held - 1); this.go(); }
  /** the first work that can go on now. For a robot always the first of the list, even when it has to be waited for: the same order each time */
  get next() { if (this.now) return this.list[0]?.wait ? undefined : this.list[0]; return this.list.find(w => !w.wait && !this.shut(w) && w.after.every(i => this.has(i))); }
  /** one piece of the first work. Returns false when there is nothing left */
  piece(w = this.next) {
    if (!w) return false; const t0 = performance.now(); let r; try { w.g ??= w.make(); r = w.g && typeof w.g.next === 'function' ? w.g.next(w.back) : { done: true, value: w.g }; } catch (e) { console.error(w.id, e); if (typeof window !== 'undefined') window.__lastError ??= String(e?.stack || e); r = { done: true, value: null }; }
    const ms = performance.now() - t0; w.ms += ms; w.n++; if (ms > this.slice) this.slow.push([w.id, w.at, Math.round(ms)]); if (ms > w.top) { w.top = ms; w.worst = w.at; } w.at = typeof r.value === 'string' ? r.value : ''; if (r.done) { w.over = true; w.card = false; if (this.wide) { this.single = true; this.wide = false; } this.list.splice(this.list.indexOf(w), 1); this.log.push([w.id, Math.round(w.ms), Math.round(w.top), w.n, w.worst]); w.ok(r.value); this.tell?.(w); } else if (typeof r.value?.then === 'function') { w.wait = true; const on = v => { w.back = v; w.wait = false; this.stir?.(); }; r.value.then(on, e => { console.error(w.id, e); on(null); }); } else { w.back = undefined; if (r.value === CARD || r.value === FREE) w.card = r.value === CARD; } return true;
  }
  /** what one is waiting for is not finished yet: whatever is done meanwhile must not be in its way */
  get tight() { return !!this.mine && !this.now && (this.closed || this.owed); }
  /** asks the graphics card whether it has finished something (easel.js). Once per slice: it does not answer more often */
  look = null;
  /** what the last slice has taken, in seconds */
  took = 0;
  /** somebody waits and nothing has moved for a long time: maybe one of these works needs something that another one holds, which has been put aside. Rather than never, everybody goes on */
  open() { if (!this.owed) return; console.warn('works: nothing moves, everybody goes on', this.list.filter(w => w.wait).map(w => w.id).join(' ')); this.wide = this.single; this.closed = this.single = false; this.only(); }
  async go() {
    if (this.going) return; this.going = true; await null; /* those who have just added a work may still change the order */
    while (this.list.length && !this.held) { const t0 = performance.now(), end = t0 + this.slice; let more; const tight = this.tight; let w; do { w = this.next; more = this.piece(w); } while (more && !this.held && (this.now || performance.now() < end && (!tight || this.mine?.has(w.id)))); this.took = (performance.now() - t0) / 1000; if (!more && this.list.length) { const late = this.owed && !this.now && setTimeout(() => this.open(), 12000); await new Promise(ok => { this.stir = ok; if (this.next) ok(); }); clearTimeout(late); } else if (!this.now) { await this.rest(); if (this.look?.()) await null; /* those who were waiting for it are back in the list */ } }
    this.going = false;
  }
}
