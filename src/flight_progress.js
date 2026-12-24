// What the player earns while flying: experience, ranks, glimmers and the looks of the boat. Saved under progress.v2.
import { ORDER } from './world.js';
import { clamp } from './core/noise.js';

export const RANKS = [0, 140, 380, 760, 1300, 2050, 3000];
/** boatyard: [id, price, rank needed]. The first of each list is free. */
export const YARD = {
  sail: [['luciole', 0, 0], ['raies', 60, 0], ['spirale', 90, 0], ['vagues', 140, 1], ['soleil', 160, 1], ['fleurs', 200, 2], ['empreinte', 240, 3], ['etoiles', 280, 4]],
  hull: [['bois', 0, 0], ['corail', 70, 0], ['ivoire', 110, 1], ['menthe', 130, 1], ['nuit', 170, 2], ['glycine', 210, 3]],
  lamp: [['ambre', 0, 0], ['bleue', 50, 0], ['menthe', 80, 0], ['rose', 80, 1], ['violette', 110, 2], ['aurore', 320, 5]],
  trail: [['lueurs', 0, 0], ['bulles', 80, 0], ['feuilles', 110, 1], ['petales', 150, 2], ['papier', 180, 3], ['etoiles', 260, 4]],
  flag: [['chaine', 0, 0], ['marine', 40, 0], ['fete', 70, 1], ['lune', 120, 2]],
  pal: [['aucun', 0, 0], ['mouette', 120, 0], ['poisson', 180, 1], ['grue', 240, 2], ['nuage', 300, 3], ['renard', 420, 5]],
};
const START = { sail: 'luciole', hull: 'bois', lamp: 'ambre', trail: 'lueurs', flag: 'chaine', pal: 'aucun' };
const read = k => { try { return JSON.parse(localStorage.getItem(k)) || {}; } catch { return {}; } }, write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; } };

export class Progress {
  constructor(app) { this.app = app; this.pics = read('archipel-syscoin-photos'); this.ghosts = read('archipel-syscoin-ghosts'); this.load(); }
  /** reads the save, whatever its age: an older voyage is rewarded for what it had already done */
  load() {
    const P = this.app.progress, v = P.v2 ||= {}; if (v.xp == null) { let xp = 0; for (const k of ORDER) if (P.stars[k]) xp += 60 + 20 * P.stars[k]; xp += 20 * (P.shards?.length || 0); v.xp = xp; v.coins = Math.round(xp * 0.6); if (xp) v.tuto = 1; }
    v.coins ??= 0; v.own ||= {}; v.wear = { ...START, ...(v.wear || {}) }; v.race ||= {}; v.mail ||= {}; v.photo ||= {}; v.best ||= 0; v.easy ??= true; v.inv ??= false; v.ghost ??= true; this.v = v; return v;
  }
  /** two saves of the same player become one: the best of each */
  merge(d) { if (!d) return; const v = this.v; v.xp = Math.max(v.xp, d.xp || 0); v.coins = Math.max(v.coins, d.coins || 0); for (const k in d.own || {}) v.own[k] = [...new Set([...(v.own[k] || []), ...d.own[k]])]; if (d.wear) v.wear = { ...v.wear, ...d.wear }; for (const k in d.race || {}) if (!v.race[k] || d.race[k].t < v.race[k].t) v.race[k] = d.race[k]; Object.assign(v.mail, d.mail); Object.assign(v.photo, d.photo); v.tuto ||= d.tuto; v.best = Math.max(v.best, d.best || 0); }
  wipe() { this.pics = {}; this.ghosts = {}; write('archipel-syscoin-photos', {}); write('archipel-syscoin-ghosts', {}); this.load(); }
  save() { clearTimeout(this._t); this._t = setTimeout(() => this.app.save(), 250); }
  get rank() { let r = 0; while (r < RANKS.length - 1 && this.v.xp >= RANKS[r + 1]) r++; return r; }
  /** share of the way to the next rank */
  get part() { const r = this.rank; return r >= RANKS.length - 1 ? 1 : clamp((this.v.xp - RANKS[r]) / (RANKS[r + 1] - RANKS[r])); }
  /** { xp, coins } earned; tells the interface, and celebrates a new rank */
  gain({ xp = 0, coins = 0, quiet = false }) { const r = this.rank; this.v.xp += Math.round(xp); this.v.coins += Math.round(coins); this.save(); if (!quiet) this.app.flight?.hud.purse(coins); if (this.rank > r) this.app.flight?.promote(this.rank); }
  owns(cat, id) { return YARD[cat][0][0] === id || !!this.v.own[cat]?.includes(id); }
  buy(cat, id) { const it = YARD[cat].find(i => i[0] === id); if (!it || this.owns(cat, id) || this.v.coins < it[1] || this.rank < it[2]) return false; this.v.coins -= it[1]; (this.v.own[cat] ||= []).push(id); this.wear(cat, id); return true; }
  wear(cat, id) { if (!this.owns(cat, id)) return; this.v.wear[cat] = id; this.save(); }
  get looks() { return this.v.wear; }
  // ---------- pictures and ghosts live in their own drawers: they are heavier ----------
  photo(id, img) { const first = !this.v.photo[id]; this.v.photo[id] = 1; if (img) { this.pics[id] = img; if (!write('archipel-syscoin-photos', this.pics)) { delete this.pics[Object.keys(this.pics)[0]]; write('archipel-syscoin-photos', this.pics); } } this.save(); return first; }
  ghost(id, rec) { if (rec) { this.ghosts[id] = rec; write('archipel-syscoin-ghosts', this.ghosts); } return this.ghosts[id]; }
}
