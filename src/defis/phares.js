// "Tempête sur les feux": one round light, four lighthouses in the storm. Light the lanterns of three lighthouses, then raise the light to the block before the tide.
// The set and what moves in it live in phares_plaza.js; here: the words, the rounds, the points.
import { plaza, FORM, NEED } from './phares_plaza.js';

const text = {
  fr: {
    _title: 'Tempête sur les feux', _rule: '**3 lanternes** allument leur phare. Trois [[quorum|phares]] **sur 4** ferment le [[chainlock|verrou]] du bloc.', _how: 'Bouge la souris, ou les flèches : la lumière te suit.', _how_touch: 'Glisse le doigt : la lumière te suit.',
    _learn: 'Un phare réunit 400 [[sentry|Sentries]] : 240 signatures l’allument. Trois phares sur quatre ferment le verrou, ou [[chainlock|ChainLock]]. Ici, une lanterne en vaut 80.',
    o1: 'Éclaire 3 lanternes', o2: 'Il faut 3 phares sur 4', now: 'Ferme le verrou ici : ×3', more: '4e phare : ×5', all: 'Quatre phares : ×5 !', gale: 'Un grain ! Il éteint les phares inachevés', dark: 'Même numéro, autre bloc : évite-le',
    late: 'Trop tard : ce bloc passe sans verrou. Au suivant.', twin: 'Même numéro, autre bloc : un Sentry honnête ne le signe pas.', snuff: 'Le grain a éteint une lanterne. Finis un phare avant qu’il passe.',
  },
  en: {
    _title: 'Storm on the lights', _rule: '**3 lanterns** light their lighthouse. Three [[quorum|lighthouses]] **out of 4** close the [[chainlock|lock]] on the block.', _how: 'Move the mouse, or use the arrow keys: the light follows you.', _how_touch: 'Slide your finger: the light follows you.',
    _learn: 'A lighthouse gathers 400 [[sentry|Sentries]]: 240 signatures light it. Three lighthouses out of four close the lock, or [[chainlock|ChainLock]]. Here, one lantern stands for 80.',
    o1: 'Light 3 lanterns', o2: '3 lighthouses out of 4 needed', now: 'Close the lock here: ×3', more: '4th lighthouse: ×5', all: 'Four lighthouses: ×5!', gale: 'A squall! It puts out unfinished lighthouses', dark: 'Same number, different block: avoid it',
    late: 'Too late: this block goes by without a lock. On to the next.', twin: 'Same number, different block: an honest Sentry won’t sign it.', snuff: 'The squall put out a lantern. Finish a lighthouse before it comes.',
  },
};

/** what changes from one block to the next: shorter tides, livelier lanterns, the red block from the third, the squall from the fourth */
function round(g, S, n) {
  const names = Object.keys(FORM); S.n = n; S.at = -9; S.multi = 0; S.goal = null;
  S.round({
    height: 3015 + n * 5, /* only one block in five gets a lock, the multiples of five; the lesson ends on 3010 */ T: [17, 15, 14, 13, 12, 11.5][n] ?? Math.max(9.5, 11.5 - (n - 5) * 0.5), still: !n && !g.live,
    groups: [0, 1, 2, 3].map(() => ({ form: n ? g.any(names) : 'ring', a: g.range(0, 6.28), w: (n ? g.range(0.12, 0.30) + Math.min(n, 9) * 0.02 : 0.08) * (g.chance(0.5) ? 1 : -1), amp: Math.min(0.9, n * 0.2), ph: g.range(0, 6), k: g.range(0.9, 1.02) })),
    twin: n >= 2 ? { t: -g.range(0.6, 1.8), dir: g.chance(0.5) ? 1 : -1, guard: n >= 5 && g.chance(0.6), dur: g.range(9.5, 11) - Math.min(3, n * 0.3), v: Math.max(g.range(0.2, 0.8), n > 2 ? 0 : 0.74), hot: 0, cool: 0, sx: -999 } : null,
    wind: n >= 3 && (n % 2 || g.chance(0.4)) ? { t: -g.range(2.6, 4), dir: g.chance(0.5) ? 1 : -1, dur: 4.6 } : null,
  });
}
/** a lantern gives points, but only a lighthouse or a seal feeds the streak */
const grain = (g, base, at) => { const p = Math.round(base * g.mult / 10) * 10, { x, y } = g._xy(at); g.points += p; g.ui.pop(`+${p}`, { kind: 'good', x, y }); g._show(); };

export const defi = {
  id: 'phares', status: 'mainnet', seconds: 70, medals: [5000, 12500, 15500], gesture: 'drag', turns: true, text,
  async setup(g) {
    const { app } = g; app.env.target = 1; app.env.stormTarget = 0.55; app.post.dry = true; g.offs.push(() => { app.env.stormTarget = 0; app.post.dry = false; }); g.audio.setMood(1); g.messages('low'); let told = {}, seals = 0, offer = null; const drop = () => { offer?.remove(); offer = null; };
    /** the bargain, written on the block and above the last lighthouse during the first three locks: close now, or dare the fourth lighthouse */
    const bargain = () => { S.tell('now', S.overSky); const f = S.last(), T = offer = g.tag([0, 0, 0], g.t('more'), { cls: 'good' }); S.over(f)(T.pos); const off = g.on(() => { if (offer === T && !S.groups[f].done && !S.sealed) return; off(); T.remove(); if (offer === T) offer = null; }); };
    const S = g.S = plaza(g, { on: {
      light(L, F) { g.sfx('ring', { pitch: Math.min(12, S.groups.reduce((s, f) => s + Math.min(3, f.lit), 0)) }); if (F.lit === NEED) return; S.multi = g.time - S.at < 0.32 ? S.multi + 1 : 0; S.at = g.time; grain(g, 10 + 5 * Math.min(2, S.multi), L.p); },
      group(f, n) {
        const p = g.isle.landmark.towers[f].position.clone().setY(2.4); g.hit('good', { at: p.toArray(), base: 40, quiet: true }); S.tell(null);
        if (n === 3) { g.sfx('good'); if (seals < 3) bargain(); } else if (n === 4) { if (seals < 3) S.tell('all', S.overSky); } else if (!S.n) S.tell('o2', S.overSky);
      },
      /* the more of the tide is left, the more a lock is worth: x3 with three lighthouses, x5 with four */
      seal(all) { const left = Math.max(0, 1 - S.t / S.T); S.tell(null); drop(); seals++; g.hit(all ? 'perfect' : 'great', { at: S.sky.toArray(), base: 40 + left * 300, quiet: true, ring: 0 }); g.sfx(all ? 'perfect' : 'great', { pitch: Math.min(9, g.combo) }); S.lock(all); g.wait(0.55).then(() => S.pass(() => { round(g, S, S.n + 1); g.fresh(); })).catch(() => {}); },
      late() { S.tell(null); drop(); g.miss('late', { at: S.sky.toArray(), cost: 3 }); S.pass(() => { round(g, S, S.n + 1); g.wait(1).then(() => g.ui.unsay('bad')).catch(() => {}); }); },
      twin(at) { g.miss('twin', { at, cost: 3 }); },
      snuff(L) { g.miss('snuff', { at: L.p.toArray(), cost: 0 }); },
      ship() { g.sfx('alarm'); if (told.ship) return; told.ship = 1; const T = S.twin, t = g.tag(T.b, g.t('dark'), { cls: 'bad', side: 'up', r: S.P.twin * 0.7, line: false }), off = g.on(() => { if (S.twin === T && T.t < 4.5 && !S.sealed) return; off(); t.remove(); }); },
      squall() { if (told.gale) return; told.gale = 1; const W = S.wind, t = g.tag([0, 0, 0], g.t('gale')), off = g.on(() => { if (S.wind !== W || W.t > 3.6) { off(); t.remove(); return; } t.pos.set(S.P.say, 5.0, S.P.spots[0][1]); }); },
    } }); round(g, S, 0); S.after = () => {
      S.pace = g.helping ? 0.6 : 1; if (g.helping && S.aid !== S.n && !S.sealed && !S.ready) { S.aid = S.n; const f = S.groups.map((F, i) => [F.done ? -1 : F.lit, i]).sort((a, b) => b[0] - a[0])[0][1]; S.tell('o1', S.over(f)); } // after three misses in a row: a slower tide, and the lighthouse to finish
      plan(g, S);
    };
    await S.enter(1.5);
  },
  async run(g) { const S = g.S; S.live = true; S.tell('o1', S.over(1)); await g.until(() => !g.live); S.live = false; S.tell(null); },
  /** the storm opens on the chain, and the lock closes on every block */
  async end(g) { const S = g.S, { app } = g; S.live = false; S.home = false; app.env.stormTarget = 0; app.env.target = 0.55; S.wind = null; await g.wait(0.5); S.lock(true); g.isle.landmark.towers.forEach(t => t.set(1)); for (let i = 0; i < 5; i++) { g.sfx('ring', { pitch: i * 2 }); await g.wait(0.14); } await g.wait(1.2); },
};

/** what a good player would do now: read by the robot that tests the game */
function plan(g, S) {
  if (!g.live || S.sealed) { g.hint = { wait: true }; S.goal = null; return; } const R = S.P.R * S.unit, T = S.twin, left = S.T - S.t, G0 = S.goal, on = T && T.sx > -900;
  const danger = (x, y) => on && Math.hypot(T.sx - x, T.sy - y) < T.r + R * 0.4, wet = L => S.wx != null && Math.abs(L.x - S.wx) < S.P.gale * 1.2;
  const cost = L => S.far(L.sx - S.ax, L.sy - S.ay) / R - S.groups[L.f].lit * 1.6 - (G0 && G0.f === L.f ? 1.2 : 0) + (danger(L.sx, L.sy) ? 9 : 0) + (wet(L) ? 7 : 0), rest = () => S.L.filter(L => !L.lit && !S.groups[L.f].done).sort((a, b) => cost(a) - cost(b));
  const next = () => { const o = rest()[0]; return S.ready && (!o || left < 3.4 || cost(o) + (NEED - S.groups[o.f].lit) * 1.2 > left - 1.2) ? 'sky' : o || 'sky'; };
  const stale = !G0 || (G0.p && (G0.lit || S.groups[G0.f].done || (danger(G0.sx, G0.sy) && !G0.in))) || (G0 === 'sky' && !S.ready) || (G0 === 'twin' && (T?.cool > 0 || !on)) || (S.ready && G0 !== 'sky' && left < 2.6);
  const aim = () => {
    let x = S.ax, y = S.ay; const G = S.goal; if (G === 'sky') { x = S.sx; y = S.sy; } else if (G === 'twin') { x = T.sx; y = T.sy; } else if (G) [x, y] = S.aimAt(G);
    if (G !== 'twin' && on) [x, y] = S.dodge(x, y); return S.under(x, y);
  };
  if (!stale) { g.hint = { aim }; return; } S.turn ||= S.turns = (S.turns || 0) + 1; const go = f => ({ do: () => { S.goal = f(); S.turn = 0; } });
  g.hint = { aim, ...go(next), id: 'go' + S.turn, bad: go(() => on && T.cool <= 0 && S.turns % 2 ? 'twin' : rest()[Math.floor(rest().length / 2)] || 'sky') };
}
