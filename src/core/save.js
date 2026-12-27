// The save of the player: read with care, and never written over what another tab of the game has won in the meantime.
//   const store = new Store({ isles, langs, levels, looks });
//   store.open()             reads and cleans the save when the game starts
//   store.put(progress, own) writes it; what another tab has written since is added first, to `progress` too
//   store.take(progress)     adds what another tab has just written, without writing anything
// put() and take() answer false (nothing new), 'some' (figures or settings have changed), 'more' (an island or a shard was won elsewhere) or 'reset' (another tab started again from zero: get() reads its save).
export const KEY = 'archipel-syscoin-v1', ASIDE = KEY + '-aside';

const table = o => !!o && typeof o === 'object' && !Array.isArray(o) ? o : {}, words = l => Array.isArray(l) ? [...new Set(l.filter(x => typeof x === 'string'))] : [], copy = o => JSON.parse(JSON.stringify(o)), same = (a, b) => a === b || JSON.stringify(a) === JSON.stringify(b);
const fine = (v, hi = 1e9) => typeof v === 'number' && v >= 0 && v <= hi, keep = (o, test) => Object.fromEntries(Object.entries(table(o)).filter(([k, v]) => k !== '__proto__' && test(v, k)));
/** settings of a wrong type are forgotten: the game puts its own values back */
const SET = { music: v => fine(v, 1), fx: v => fine(v, 1), motion: v => v === null || typeof v === 'boolean', text: v => [0, 1, 2].includes(v), easy: v => typeof v === 'boolean', hand: v => typeof v === 'boolean' };

/** things that have left the boatyard, and what they had cost: the glimmers come back, once */
const GONE = { lamp: { bleue: 50, menthe: 80, rose: 80, violette: 110, aurore: 320 }, flag: { marine: 40, fete: 70, lune: 120 } };

/** whatever was in the drawer, a save the game can read. Things it does not know are left as they are */
export function clean(raw, { isles = [], langs = [], levels = [], looks = {} } = {}) {
  const s = table(raw), o = { stars: {}, seenIntro: !!s.seenIntro, shards: words(s.shards) };
  for (const k of isles) { const n = Math.round(Number(table(s.stars)[k])); if (n >= 1) o.stars[k] = Math.min(3, n); }
  if (langs.includes(s.lang)) o.lang = s.lang; if (levels.includes(s.quality)) { o.quality = s.quality; if (s.manual) o.manual = true; } if (typeof s.sound === 'boolean') o.sound = s.sound; if (fine(s.sharp, 1)) o.sharp = s.sharp; if (fine(s.born, 1e15)) o.born = s.born;
  if (s.v2 === undefined || s.v2 === null) return o;
  const v = o.v2 = { ...table(s.v2) }, known = (cat, id) => !looks[cat] ? false : looks[cat].includes(id); for (const k of ['xp', 'coins', 'best']) if (!fine(v[k])) delete v[k];
  for (const k of ['easy', 'inv', 'ghost']) if (typeof v[k] !== 'boolean') delete v[k]; for (const k of ['tuto', 'lands']) if (v[k] !== undefined && !fine(v[k])) delete v[k];
  if ('own' in v) for (const c in GONE) if (!Object.hasOwn(looks, c)) for (const id of words(table(v.own)[c])) v.coins = (v.coins || 0) + (Object.hasOwn(GONE[c], id) ? GONE[c][id] : 0);
  if ('own' in v) v.own = Object.fromEntries(Object.entries(table(v.own)).filter(([c]) => Object.hasOwn(looks, c)).map(([c, l]) => [c, words(l).filter(id => known(c, id))]));
  if ('wear' in v) v.wear = keep(v.wear, (id, c) => Object.hasOwn(looks, c) && known(c, id)); if ('read' in v) v.read = words(v.read); if ('set' in v) v.set = keep(v.set, (x, k) => !Object.hasOwn(SET, k) || SET[k](x));
  if ('race' in v) v.race = keep(v.race, r => fine(table(r).t) && r.t > 0 && (r.m === undefined || fine(r.m, 3))); if ('mail' in v) v.mail = keep(v.mail, n => fine(n, 9)); if ('photo' in v) v.photo = keep(v.photo, n => !!n);
  if ('defis' in v) v.defis = Object.fromEntries(Object.entries(table(v.defis)).filter(([, d]) => d && typeof d === 'object' && !Array.isArray(d)).map(([k, d]) => [k, { ...d, best: fine(d.best) ? d.best : 0, medal: fine(d.medal, 3) ? Math.floor(d.medal) : 0, plays: fine(d.plays) ? d.plays : 0 }]));
  if ('express' in v) { const x = table(v.express), n = fine(x.n) ? Math.floor(x.n) : 0; if (n) v.express = { n, best: fine(x.best) && x.best >= 1 ? x.best : 3600 }; else delete v.express; }
  if ('daily' in v) { const d = table(v.daily); if (fine(d.day) && fine(d.best ?? 0) && fine(d.streak ?? 0)) v.daily = { ...d }; else delete v.daily; }
  return o;
}

const top = (a, b) => Math.max(a || 0, b || 0), union = (a, b) => [...new Set([...(a || []), ...(b || [])])];
/**
 * The flight, the medals and the settings of two saves of the same player become one, in place: the best of each.
 * base: what both had in common. With it, what is counted (experience, glimmers, games played) adds up and purchases stay paid, and a choice made on one side wins over no choice on the other.
 * Without it, the highest count and the choices of `b` win.
 */
export function mergeV2(a, b, base = null) {
  if (!b) return a; const o = table(base), sum = (x, y, z) => z === undefined ? top(x, y) : Math.max(0, (x || 0) + (y || 0) - z), pick = (x, y, z) => y === undefined || base && !same(x, z) ? x : y;
  for (const k of ['xp', 'coins']) if (b[k] !== undefined) a[k] = sum(a[k], b[k], o[k]); for (const k of ['best', 'tuto', 'lands']) if (b[k] !== undefined) a[k] = top(a[k], b[k]); for (const k of ['inv', 'ghost']) a[k] = pick(a[k], b[k], o[k]);
  if (b.own) { a.own ||= {}; for (const c in b.own) a.own[c] = union(a.own[c], b.own[c]); } if (b.read) a.read = union(a.read, b.read);
  for (const t of ['wear', 'set']) if (b[t]) { a[t] ||= {}; for (const k in b[t]) a[t][k] = pick(a[t][k], b[t][k], table(o[t])[k]); }
  if (b.race) { a.race ||= {}; for (const k in b.race) { const x = a.race[k], y = b.race[k]; a.race[k] = !x ? y : { ...(y.t < x.t ? y : x), m: top(x.m, y.m) }; } }
  for (const t of ['mail', 'photo']) if (b[t]) { a[t] ||= {}; for (const k in b[t]) a[t][k] = top(+a[t][k], +b[t][k]); }
  if (b.defis) { a.defis ||= {}; for (const k in b.defis) { const x = a.defis[k] ||= { best: 0, medal: 0, plays: 0 }, y = b.defis[k]; x.best = top(x.best, y.best); x.medal = top(x.medal, y.medal); x.plays = sum(x.plays, y.plays, table(table(o.defis)[k]).plays); } }
  if (b.daily) { const x = a.daily, y = b.daily; if (!x || !(x.day >= y.day)) a.daily = { ...y }; else if (x.day === y.day) { x.best = top(x.best, y.best); x.streak = top(x.streak, y.streak); } }
  if (b.express) { const x = a.express, y = b.express; a.express = x ? { n: sum(x.n, y.n, table(o.express).n), best: Math.min(x.best, y.best) } : { ...y }; }
  for (const k in b) if (a[k] === undefined) a[k] = b[k]; return a; // a field that only the other version of the game knows
}
/** the same for the whole progress. True when an island or a shard was won on the other side */
export function merge(a, b, base = null) {
  let more = false; for (const k in b.stars) if (b.stars[k] > (a.stars[k] || 0)) { a.stars[k] = b.stars[k]; more = true; } for (const s of b.shards) if (!a.shards.includes(s)) { a.shards.push(s); more = true; }
  a.seenIntro ||= !!b.seenIntro; if (b.v2) mergeV2(a.v2 ||= {}, copy(b.v2), base ? base.v2 || {} : null); return more;
}

export class Store {
  constructor(known) { this.known = known; this.raw = null; this.base = null; this.mine = null; }
  /** the text in the drawer; null when there is none or when the page may not look (private mode, sandbox) */
  text() { try { return localStorage.getItem(KEY); } catch { return null; } }
  parse(t) { let s = null; try { s = JSON.parse(t); } catch { /* damaged: starts from nothing */ } return clean(s, this.known); }
  get() { return this.parse(this.text()); }
  open() { this.raw = this.text(); this.base = this.parse(this.raw); this.mine = { ...this.base }; return this.parse(this.raw); }
  take(progress) {
    const t = this.text(); if (t === null || t === this.raw) return false; const other = this.parse(t), old = this.base; this.raw = t; this.base = other;
    if ((other.born || 0) > (progress.born || 0)) return 'reset'; if ((other.born || 0) < (progress.born || 0)) return false; return merge(progress, other, old) ? 'more' : 'some';
  }
  /** own: the language, the quality and the sound of this tab; those it has not changed itself are left as another tab chose them */
  put(progress, own) {
    const news = this.take(progress); if (news === 'reset') return news; const out = { ...progress, ...own }; if (this.mine) for (const k in own) if (same(own[k], this.mine[k])) out[k] = this.base[k];
    const s = JSON.stringify(out); try { localStorage.setItem(KEY, s); this.raw = s; this.base = JSON.parse(s); this.mine = { ...own }; } catch { /* private mode or full: the last common version stays the one on disk */ } return news;
  }
  /**
   * The game did not start. First a simple new try; then the save is put aside and the game starts without it, once; if that does not help either, the save was not the reason and it goes back to its place.
   * True: reload the page.
   */
  rescue() {
    try {
      const n = +(sessionStorage.getItem(ASIDE) || 0), t = this.text(); if (n === 0 && t) { sessionStorage.setItem(ASIDE, 1); return true; }
      if (n === 1 && t) { localStorage.setItem(ASIDE, t); localStorage.removeItem(KEY); sessionStorage.setItem(ASIDE, 2); return true; }
      if (n === 2) { const old = localStorage.getItem(ASIDE); if (old && !t) localStorage.setItem(KEY, old); sessionStorage.setItem(ASIDE, 3); }
    } catch { /* no storage: nothing to set aside */ } return false;
  }
  /** the game has started: the next failure will be a first one again */
  fine() { try { sessionStorage.removeItem(ASIDE); } catch { /* no storage */ } }
}
