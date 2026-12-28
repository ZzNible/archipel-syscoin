// Challenges ("défis"): one short, replayable game of skill per island. This file is the common engine: clock, score,
// combo, medals, seeds, result card. A challenge only describes its own play: see src/defis/<id>.js.
import { THREE, PAL } from './core/kit.js';
import { Ctx, ABORT } from './core/flow.js';
import { clamp } from './core/noise.js';
import { DEFIS } from './defis/index.js';

/** small seeded generator: the same seed gives the same game to everybody */
export const seeded = seed => { let a = seed >>> 0 || 1; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
export const today = (d = new Date()) => Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5);
const QUAL = { good: 1, great: 1.5, perfect: 2.5 }, LOST = 20; // no game ever takes more than this many seconds back
const DAY0 = 100000; // seed of the challenge of the day = this + the number of the day

/** what a challenge receives as `g`: the whole ctx of a chapter (pick, drag, tween, cam, tag, sfx...) plus the arcade part */
export class Arena extends Ctx {
  constructor(app, isle, level, defi, { seed, rival = 0, daily = false, given = seed != null } = {}) {
    super(app, isle, level); this.defi = defi; this.seed = seed ?? (Math.random() * 0x7fffffff | 0); this.rand = seeded(this.seed); /** the draw came with a code or with the day: playing again keeps it */ this.given = given; this.rival = rival; this.daily = daily;
    this.total = defi.seconds || 70; this.left = this.total; this.points = 0; this.combo = 0; this.top = 0; this.hits = 0; this.perfects = 0; this.misses = 0; this.live = false; this.over = false; this.elapsed = 0; this.lost = 0; this.row = 0; this.wrong = new Map();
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
  _show() { this.ui.score(this.points, { combo: this.mult, label: this.rival > 0 ? (this.points > this.rival ? this.ui.L.rivalBeaten : `${this.ui.L.rival} ${this.num(this.rival)}`) : '' }); }
  num(n) { return Math.round(n).toLocaleString(this.lang === 'fr' ? 'fr-FR' : 'en-US'); }
  /** true while a card (pause, codex...) covers the game, and until the short count that follows it is over: the clock and the gestures are stopped */
  get paused() { return !!this._held || !!this._back || !!this.ui.$('#card'); }
  /** a card has just opened over the game: when it is gone, a count from 2 gives the hands the time to come back */
  onCard() { if (this.live && !this._held) this._back = true; }
  tick(dt) { if (this._back && !this.ui.$('#card')) { this._back = false; if (this.live) { this._held = true; this.ui.countdown(2).then(() => { this._held = false; }); } } if (!this._held) super.tick(dt); }
  /** x1, x1.5, x2, x2.5, x3: one step every four good moves in a row */
  get mult() { return Math.min(3, 1 + Math.floor(this.combo / 4) / 2); }
  /** true after three wrong moves in a row, until the next good one: slow down, light up the right thing, show the gesture again */
  get helping() { return this.row >= 3; }
  /** a new situation is on the table: the message about the last one goes away. Call it at each new block, paper, fork... */
  fresh() { this.ui.unsay(); }
  _xy(at) { if (!at) return { x: innerWidth / 2, y: innerHeight * 0.36 }; const v = this.world(at).project(this.app.camera); return { x: (v.x * 0.5 + 0.5) * innerWidth, y: (0.5 - v.y * 0.5) * innerHeight }; }
  /** a good move. quality: 'good' | 'great' | 'perfect'; at: object or stage position; by: where the points are written, when what is at that place must stay readable; word: text key shown instead of the points */
  hit(quality = 'good', { at = null, by = at, base = 100, word = null, quiet = false, ring = 1.6 } = {}) {
    if (!this.live) return 0; const p = Math.round(base * QUAL[quality] * this.mult / 10) * 10; this.points += p; this.combo++; this.hits++; this.row = 0; this.ui.unsay('bad'); if (quality === 'perfect') this.perfects++; this.top = Math.max(this.top, this.combo);
    const { x, y } = this._xy(by); this.ui.pop(word ? this.t(word) : `+${p}`, { kind: quality, x, y }); this._show();
    if (!quiet) this.audio.play(quality === 'good' ? 'ring' : quality, { pitch: Math.min(12, this.combo) }); if (at) { this.burst(at, quality === 'perfect' ? PAL.lamp : PAL.good, quality === 'perfect' ? 26 : 12, { speed: quality === 'perfect' ? 5 : 3, life: 0.7 }); if (quality === 'perfect' && ring) this.ring(at, PAL.lamp, { size: ring, dur: 0.5 }); }
    if (this.combo && this.combo % 10 === 0) { this.app.post?.pulse?.(this.app.reduced ? 0.2 : 0.6); this.audio.play('combo'); } return p;
  }
  /** a wrong move: the streak is halved, a few seconds go (never more than LOST in one game), and the reason is said. It is kept for the result card */
  miss(key, { at = null, by = at, cost = 3, vars } = {}) {
    if (!this.live) return; cost = Math.max(0, Math.min(cost, LOST - this.lost)); this.lost += cost; this.misses++; this.row++; this.combo = Math.floor(this.combo / 2); this.left = Math.max(0, this.left - cost); this.audio.play('bad'); this.act(null, 'worry'); this.cam.shake(0.22); const { x, y } = this._xy(by); this.ui.pop(cost ? `−${this.num1(cost)} s` : '×', { kind: 'miss', x, y }); this._show();
    if (key) { const t = this.t(key, vars), w = this.wrong.get(key) || { n: 0 }; this.wrong.set(key, { t, n: w.n + 1, at: this.time }); this.ui.toast(t, 'bad'); }
  }
  /** neither good nor bad (being careful for nothing): no points, no seconds lost, the streak is halved, a quiet word */
  even(key, { at = null, vars } = {}) { if (!this.live) return; this.row = 0; this.combo = Math.floor(this.combo / 2); this.audio.play('step'); const { x, y } = this._xy(at); this.ui.pop('=', { kind: 'good', x, y }); this._show(); if (key) this.ui.toast(this.t(key, vars)); }
  num1(n) { return n.toLocaleString(this.lang === 'fr' ? 'fr-FR' : 'en-US', { maximumFractionDigits: 1 }); }
  /** a present: seconds back on the clock */
  gift(s, at) { if (!this.live) return; this.left = Math.min(this.total, this.left + s); const { x, y } = this._xy(at); this.ui.pop(`+${s} s`, { kind: 'great', x, y }); this.audio.play('good'); }
  /** ends the game now (a tower that falls, a bridge that breaks) */
  finish() { this.left = 0; }
  /**
   * One handler for every simple gesture: fn('tap' | 'left' | 'right' | 'up' | 'down', { x, y }). Finger or mouse (tap, swipe), keyboard (Space, Enter, arrows, WASD, ZQSD).
   * sides: a tap on the left or right half of the screen counts as 'left' or 'right'. Taps answer on press, not on release, unless swipe is true:
   * then the finger that slides gives its direction, and a finger that does not slide counts as a tap when it is lifted. Every finger counts, even when a thumb rests on the screen.
   */
  gesture(fn, { sides = false, swipe = false } = {}) {
    const dom = this.app.input.dom, call = (d, p = { x: innerWidth / 2, y: innerHeight / 2 }) => { if (this.live && !this.paused && !this.dead) fn(d, p); }, S = new Map();
    const side = p => sides ? (p.x < innerWidth / 2 ? 'left' : 'right') : 'tap', P = e => ({ x: e.clientX, y: e.clientY });
    const down = e => { if (this.app.input.active || (!e.isPrimary && !sides && !swipe)) return; const p = P(e); if (swipe) S.set(e.pointerId, p); else call(side(p), p); };
    const move = e => { const s = S.get(e.pointerId); if (!s) return; const dx = e.clientX - s.x, dy = e.clientY - s.y, m = sides ? 24 : Math.min(48, innerWidth * 0.1); if (Math.max(Math.abs(dx), Math.abs(dy)) < m) return; const p = s; S.delete(e.pointerId); call(Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 'left' : 'right') : dy < 0 ? 'up' : 'down', p); };
    const up = e => { const p = S.get(e.pointerId); if (!p) return; S.delete(e.pointerId); if (e.type === 'pointerup') call(side(p), p); };
    dom.addEventListener('pointerdown', down); addEventListener('pointermove', move); addEventListener('pointerup', up); addEventListener('pointercancel', up); const K = { ' ': 'tap', Enter: 'tap', ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down', a: 'left', q: 'left', d: 'right', w: 'up', z: 'up', s: 'down' };
    const off = this.key(k => { const d = K[k.length === 1 ? k.toLowerCase() : k]; if (!d) return false; call(d); return true; }); this._gesture = call;
    const end = () => { off(); dom.removeEventListener('pointerdown', down); removeEventListener('pointermove', move); removeEventListener('pointerup', up); removeEventListener('pointercancel', up); if (this._gesture === call) this._gesture = null; }; this.offs.push(end); return end;
  }
  /** keyboard: fn(key) returns true when it used the key */
  key(fn) { const L = this._keys ||= new Set(); L.add(fn); return () => L.delete(fn); }
  onKey(k) { if (!this.live || this.paused) return false; for (const f of this._keys || []) if (f(k)) return true; return false; }
  _clock() { return this.on(dt => { if (!this.live || this.paused) return; this.elapsed += dt; this.left = Math.max(0, this.left - dt); this.ui.timer(this.left, { limit: 9 }); if (this.left <= 8 && Math.ceil(this.left) !== this._tick) { this._tick = Math.ceil(this.left); if (this._tick > 0) this.audio.play('tick', { pitch: 8 - this._tick }); } if (this.left <= 0) { this.live = false; this.over = true; } }); }
}

export const medalOf = (defi, points) => { const m = defi.medals || [1000, 2000, 3000]; return points >= m[2] ? 3 : points >= m[1] ? 2 : points >= m[0] ? 1 : 0; };

/** runs one game from the rule card to the result. Returns 'again' | 'leave' | 'isle' (play the story of the island) | 'list' | 'go:...' (what the result card suggested, see App.follow) */
export async function runDefi(app, g) {
  const D = g.defi, T = g.level.text[app.lang] || g.level.text.fr, V2 = app.progress.v2 ||= {}, S = (V2.defis ||= {})[D.id] ||= { best: 0, medal: 0, plays: 0 }, U = app.ui, info = { id: D.id, status: D.status, statuses: D.statuses || (D.status ? [D.status] : []), seconds: g.total, gesture: D.gesture, title: T._title, rule: T._rule, how: (app.touch && T._how_touch) || T._how, note: T._note, learn: T._learn, medals: D.medals, best: S.best, medal: S.medal, rival: g.rival, daily: g.daily, first: !S.plays };
  g.status(D.status || null); await D.setup?.(g); g.hint = { dom: '#card .foot .btn' };
  setTimeout(() => { if (!g.dead) app.warm?.(); }, 60); /* what this challenge has just built gets its shaders behind the rule card, not in the first second of play */
  if (await g._p(ok => U.briefing(info, ok)) === 'leave') return 'leave';
  g.hint = { wait: true }; app.audio.setMood(2); await g._p(ok => U.countdown(3).then(ok)); g.live = true; g._show(); const off = g._clock(), upright = g.portrait; let turned = false; const turn = () => { if (turned || !g.live || g.paused || g.portrait === upright) return; turned = true; U.turned().then(a => { turned = false; if (a === 'again' && !g.dead) app.startDefi(D.id, { seed: g.seed, rival: g.rival, daily: g.daily, given: g.given }); }); }; if (!D.turns) { const f = () => setTimeout(turn, 120); addEventListener('resize', f); g.offs.push(() => removeEventListener('resize', f)); }
  const work = Promise.resolve(D.run(g)).catch(e => { if (e !== ABORT) throw e; }); let broke = null; work.catch(e => { broke = e; }); await g.until(() => g.over || broke); if (broke) throw broke; off(); g.hint = { wait: true }; app.audio.play('stop'); app.audio.setMood(0);
  await Promise.race([work, g.wait(1.6)]); await D.end?.(g); g.hush(); g.objective(null); U.timer(null); U.score(null); g.buttons(null);
  const old = S.medal, old0 = S.best, rank = medalOf(D, g.points), record = g.points > S.best && S.plays > 0, won = g.rival > 0 && g.points > g.rival; S.plays++; S.best = Math.max(S.best, g.points); S.medal = Math.max(old, rank);
  if (g.daily) { const d = V2.daily ||= {}, n = g.seed - DAY0; /* the day of the draw, even when midnight has passed since */ if (!(d.day > n)) { if (d.day !== n) { d.streak = d.day === n - 1 ? (d.streak || 0) + 1 : 1; d.day = n; d.best = 0; } d.best = Math.max(d.best || 0, g.points); } }
  const up = rank - old; app.flight?.prog.gain({ xp: up > 0 ? 25 * up + 15 : 8, coins: up > 0 ? 25 * up : 8, quiet: true }); app.save(); app.tell?.(D.id, { medal: rank, points: g.points }); if (rank || record || won) { app.post?.pulse?.(app.reduced ? 0.3 : 1); g.celebrate(); }
  g.hint = { dom: '#card .foot .btn' }; return g._p(ok => U.result({ ...info, rank, up, points: g.points, best: S.best, before: old0, record, won, streak: g.daily ? V2.daily.streak : 0, hits: g.hits, perfects: g.perfects, misses: g.misses, wrong: [...g.wrong.values()].sort((a, b) => b.n - a.n || b.at - a.at).slice(0, 2), combo: g.top, seed: g.seed, code: codeOf(D.id, g.seed, g.points) }).then(ok));
}

/** a game that can be sent to somebody: same island, same draw, a score to beat */
export const codeOf = (id, seed, points) => `${id}.${seed}.${points}`;
/** the address of a challenge: #defi=fourches  or  #defi=fourches.<seed>.<score to beat> */
export const parseDefi = (s, DEFIS) => /* also accepts a bare code typed by hand */ { const m = /^#?(?:defi=)?([a-z]+)(?:\.(\d{1,10})(?:\.(\d+))?)?$/.exec(String(s || '').trim().toLowerCase()); return m && (/defi=/.test(s) || m[2]) && Object.hasOwn(DEFIS, m[1]) ? { id: m[1], seed: m[2] ? +m[2] : undefined, rival: m[3] ? Math.min(+m[3], 9999999) : 0 } : null; };
/** what somebody typed or pasted: a bare code, an address, or a whole message with a code in it */
export const findCode = (text, DEFIS) => { const s = String(text || '').toLowerCase(), bare = parseDefi(s, DEFIS); if (bare) return bare; for (const m of s.matchAll(/(?:^|[^a-z])([a-z]+)\.(\d{1,10})(?:\.(\d+))?/g)) if (Object.hasOwn(DEFIS, m[1])) return { id: m[1], seed: +m[2], rival: m[3] ? Math.min(+m[3], 9999999) : 0 }; const a = /defi=([a-z]+)/.exec(s)?.[1] || s.trim(); return Object.hasOwn(DEFIS, a) ? { id: a, seed: undefined, rival: 0 } : null; };
/** the challenge an address leads to, even when a chat has left a full stop, a bracket or a tracking word behind the link. null: none was asked for; false: one was, but it cannot be read */
export const linkOf = (hash, DEFIS) => { let s = String(hash || ''); try { s = decodeURIComponent(s); } catch { /* cut in the middle of a letter */ } const i = s.toLowerCase().indexOf('defi='); return i < 0 ? null : findCode(s.slice(i), DEFIS) || false; };
/** the challenge of the day: same island and same draw for everybody */
export const dailyDefi = ORDER => { const n = today(); return { id: ORDER[(n * 5 + 3) % ORDER.length], seed: DAY0 + n, daily: true }; };
/** how far the player is with it: played today, best score of the day, days in a row (a missed day puts the garland out) */
export const dailyState = (app, ORDER) => { const L = ORDER.filter(k => DEFIS[k]); if (!L.length) return null; const n = today(), d = app.progress.v2?.daily || {}, done = d.day === n; return { ...dailyDefi(L), done, best: done ? d.best || 0 : 0, streak: d.day >= n - 1 ? d.streak || 0 : 0 }; };
/** what the board of challenges shows for each of them */
export const defiModes = app => Object.fromEntries(Object.values(DEFIS).map(D => ['defi-' + D.id, { defi: D.id, name: { fr: D.text.fr._title, en: D.text.en._title }, text: { fr: D.text.fr._rule, en: D.text.en._rule }, get medal() { return app.progress.v2?.defis?.[D.id]?.medal || 0; }, get best() { const b = app.progress.v2?.defis?.[D.id]?.best; return b ? b.toLocaleString(app.lang === 'fr' ? 'fr-FR' : 'en-US') : ''; }, start: () => app.startDefi(D.id) }]));
export { THREE };
