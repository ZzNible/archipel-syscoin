// Challenges ("défis"): one short, replayable game of skill per island. This file is the common engine: clock, score,
// combo, medals, seeds, result card. A challenge only describes its own play: see src/defis/<id>.js.
import { THREE, PAL } from './core/kit.js';
import { Ctx, ABORT } from './core/flow.js';
import { clamp } from './core/noise.js';

/** small seeded generator: the same seed gives the same game to everybody */
export const seeded = seed => { let a = seed >>> 0 || 1; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
export const today = (d = new Date()) => Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5);
const QUAL = { good: 1, great: 1.5, perfect: 2.5 };

/** what a challenge receives as `g`: the whole ctx of a chapter (pick, drag, tween, cam, tag, sfx...) plus the arcade part */
export class Arena extends Ctx {
  constructor(app, isle, level, defi, { seed, rival = 0, daily = false } = {}) {
    super(app, isle, level); this.defi = defi; this.seed = seed ?? (Math.random() * 0x7fffffff | 0); this.rand = seeded(this.seed); this.rival = rival; this.daily = daily;
    this.total = defi.seconds || 70; this.left = this.total; this.points = 0; this.combo = 0; this.top = 0; this.hits = 0; this.perfects = 0; this.misses = 0; this.live = false; this.over = false; this.elapsed = 0; this._said = {};
  }
  /** 0 at the start, 1 at the end of the planned time: use it to make things faster and richer */
  get k() { return clamp(this.elapsed / this.total); }
  /** ramp from a to b along the game */
  ramp(a, b, pow = 1) { return a + (b - a) * Math.pow(this.k, pow); }
  /** random helpers, always from the seed */
  range(a, b) { return a + (b - a) * this.rand(); }
  int(a, b) { return Math.floor(this.range(a, b + 1)); }
  any(list) { return list[Math.floor(this.rand() * list.length)]; }
  chance(p) { return this.rand() < p; }
  get mult() { return Math.min(5, 1 + Math.floor(this.combo / 4)); }
  _xy(at) { if (!at) return { x: innerWidth / 2, y: innerHeight * 0.36 }; const v = this.world(at).project(this.app.camera); return { x: (v.x * 0.5 + 0.5) * innerWidth, y: (0.5 - v.y * 0.5) * innerHeight }; }
  /** a good move. quality: 'good' | 'great' | 'perfect'; at: object or stage position; word: text key shown instead of the points */
  hit(quality = 'good', { at = null, base = 100, word = null, quiet = false } = {}) {
    if (!this.live) return 0; const p = Math.round(base * QUAL[quality] * this.mult / 10) * 10; this.points += p; this.combo++; this.hits++; if (quality === 'perfect') this.perfects++; this.top = Math.max(this.top, this.combo);
    const { x, y } = this._xy(at); this.ui.pop2?.(word ? this.t(word) : `+${p}`, { kind: quality, x, y }); this.ui.score?.(this.points, { combo: this.combo, mult: this.mult });
    if (!quiet) this.sfx(quality === 'perfect' ? 'perfect' : quality === 'great' ? 'great' : 'good', { pitch: Math.min(12, this.combo) }); if (at) { this.burst(at, quality === 'perfect' ? PAL.lamp : PAL.good, quality === 'perfect' ? 26 : 12, { speed: quality === 'perfect' ? 5 : 3, life: 0.7 }); if (quality === 'perfect') this.ring(at, PAL.lamp); }
    if (this.combo && this.combo % 10 === 0) { this.app.post?.pulse?.(0.6); this.sfx('combo'); } return p;
  }
  /** a wrong move: the combo breaks, a few seconds go, and the reason is said (not more than once every few seconds) */
  miss(key, { at = null, cost = 3, vars } = {}) {
    if (!this.live) return; this.misses++; this.combo = 0; this.left = Math.max(0, this.left - cost); this.sfx('bad'); this.cam.shake(0.22); const { x, y } = this._xy(at); this.ui.pop2?.(cost ? `−${cost} s` : '×', { kind: 'miss', x, y }); this.ui.score?.(this.points, { combo: 0, mult: 1 });
    if (key && !(this.time - (this._said[key] ?? -99) < 6)) { this._said[key] = this.time; this.ui.toast(this.t(key, vars), 'bad'); }
  }
  /** a present: seconds back on the clock */
  gift(s, at) { if (!this.live) return; this.left = Math.min(this.total, this.left + s); const { x, y } = this._xy(at); this.ui.pop2?.(`+${s} s`, { kind: 'great', x, y }); this.sfx('good'); }
  /** ends the game now (a tower that falls, a bridge that breaks) */
  finish() { this.left = 0; }
  /**
   * One handler for every simple gesture: fn('tap' | 'left' | 'right' | 'up' | 'down', { x, y }). Finger or mouse (tap, swipe), keyboard (Space, Enter, arrows, WASD, ZQSD).
   * sides: a tap on the left or right half of the screen counts as 'left' or 'right'. Taps answer on press, not on release, unless swipe is true.
   */
  gesture(fn, { sides = false, swipe = false } = {}) {
    const dom = this.app.input.dom, call = (d, p = { x: innerWidth / 2, y: innerHeight / 2 }) => { if (this.live && !this.paused && !this.dead) fn(d, p); }; let s = null;
    const side = p => sides ? (p.x < innerWidth / 2 ? 'left' : 'right') : 'tap', P = e => ({ x: e.clientX, y: e.clientY });
    const down = e => { if (!e.isPrimary || this.app.input.active) return; s = P(e); if (!swipe) { const p = s; s = null; call(side(p), p); } };
    const move = e => { if (!s || !swipe) return; const dx = e.clientX - s.x, dy = e.clientY - s.y, m = Math.min(70, innerWidth * 0.12); if (Math.max(Math.abs(dx), Math.abs(dy)) < m) return; const p = s; s = null; call(Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 'left' : 'right') : dy < 0 ? 'up' : 'down', p); };
    const up = () => { if (!s) return; const p = s; s = null; if (swipe) call(side(p), p); };
    dom.addEventListener('pointerdown', down); addEventListener('pointermove', move); addEventListener('pointerup', up); const K = { ' ': 'tap', Enter: 'tap', ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down', a: 'left', q: 'left', d: 'right', w: 'up', z: 'up', s: 'down' };
    const off = this.key(k => { const d = K[k.length === 1 ? k.toLowerCase() : k]; if (!d) return false; call(d); return true; }); this._gesture = call;
    const end = () => { off(); dom.removeEventListener('pointerdown', down); removeEventListener('pointermove', move); removeEventListener('pointerup', up); if (this._gesture === call) this._gesture = null; }; this.offs.push(end); return end;
  }
  /** keyboard: fn(key) returns true when it used the key */
  key(fn) { const L = this._keys ||= new Set(); L.add(fn); return () => L.delete(fn); }
  onKey(k) { if (!this.live || this.paused) return false; for (const f of this._keys || []) if (f(k)) return true; return false; }
  _clock() { return this.on(dt => { if (!this.live || this.paused) return; this.elapsed += dt; this.left = Math.max(0, this.left - dt); this.ui.timer?.(this.left, { max: this.total }); if (this.left <= 8 && Math.ceil(this.left) !== this._tick) { this._tick = Math.ceil(this.left); if (this._tick > 0) this.sfx('tick'); } if (this.left <= 0) { this.live = false; this.over = true; } }); }
}

export const medalOf = (defi, points) => { const m = defi.medals || [1000, 2000, 3000]; return points >= m[2] ? 3 : points >= m[1] ? 2 : points >= m[0] ? 1 : 0; };

/** runs one game from the rule card to the result. Returns 'again' or 'leave' */
export async function runDefi(app, g) {
  const D = g.defi, T = g.level.text[app.lang] || g.level.text.fr, V2 = app.progress.v2 ||= {}, S = (V2.defis ||= {})[D.id] ||= { best: 0, medal: 0, plays: 0 }, U = app.ui;
  g.status(D.status || null); await D.setup?.(g); g.hint = { dom: '#card .foot .btn' };
  await g._p(ok => U.briefing({ title: T._title, rule: T._rule, how: T._how, learn: T._learn, medals: D.medals, best: S.best, rival: g.rival, daily: g.daily, first: !S.plays }, ok));
  g.hint = { wait: true }; if (U.countdown) await g._p(ok => U.countdown(3).then(ok)); g.live = true; g.points = 0; U.score?.(0, { combo: 0, mult: 1 }); const off = g._clock(); app.audio.setMood?.(3); g.sfx('go');
  const work = Promise.resolve(D.run(g)).catch(e => { if (e !== ABORT) throw e; }); await g.until(() => g.over); off(); g.hint = { wait: true }; g.sfx('stop'); app.audio.setMood?.(0);
  await Promise.race([work, g.wait(1.6)]); await D.end?.(g); g.hush(); g.objective(null); U.timer?.(null); U.score?.(null); g.buttons(null);
  const rank = medalOf(D, g.points), record = g.points > S.best, won = g.rival > 0 && g.points > g.rival; S.plays++; S.best = Math.max(S.best, g.points); S.medal = Math.max(S.medal, rank); if (g.daily) { const d = V2.daily ||= {}, n = today(); if (d.day !== n) { d.streak = d.day === n - 1 ? (d.streak || 0) + 1 : 1; d.day = n; d.best = 0; } d.best = Math.max(d.best, g.points); }
  app.save(); if (rank || record || won) { app.post?.pulse?.(1); g.sfx('star'); }
  g.hint = { dom: '#card .foot .btn' }; return g._p(ok => U.medal({ rank, title: T._title, points: g.points, best: S.best, record, medals: D.medals, rival: g.rival, won, daily: g.daily ? V2.daily : null, learn: T._learn, stats: { hits: g.hits, perfects: g.perfects, misses: g.misses, combo: g.top }, link: `defi=${D.id}.${g.seed}.${g.points}`, seed: g.seed }).then(ok));
}

/** the address of a challenge: #defi=fourches  or  #defi=fourches.<seed>.<score to beat> */
export const parseDefi = (s, DEFIS) => { const m = /^#?defi=([a-z]+)(?:\.(\d+))?(?:\.(\d+))?$/.exec(s || ''); return m && DEFIS[m[1]] ? { id: m[1], seed: m[2] ? +m[2] : undefined, rival: m[3] ? Math.min(+m[3], 9999999) : 0 } : null; };
/** the challenge of the day: same island and same draw for everybody */
export const dailyDefi = ORDER => { const n = today(); return { id: ORDER[(n * 5 + 3) % ORDER.length], seed: 100000 + n, daily: true }; };
export { THREE };
