// "Tempête sur les feux": one beam of light, a sea at night. Light the lanterns of three lighthouses, then raise the light to the block before the tide.
// The set and its rules live in levels/phares_watch.js, shared with the story; here: the storm, the rounds, the points.
import { watch, SHAPE, NEED } from '../levels/phares_watch.js';

const text = {
  fr: {
    _title: 'Tempête sur les feux', _rule: '**3 lanternes** de la même forme allument un [[quorum|phare]]. **3 phares sur 4** scellent le [[chainlock|bloc]].', _how: 'Bouge la souris, ou les flèches : la lumière te suit.', _how_touch: 'Glisse le doigt : la lumière te suit.',
    _learn: 'Un phare est un groupe de 400 [[sentry|Sentries]] : 240 signatures l’allument. Trois groupes sur 4 scellent le bloc : c’est le verrou, ou [[chainlock|ChainLock]]. Ici, une lanterne en vaut 80.',
    o1: 'Éclaire 3 formes pareilles', o2: 'Il faut 3 phares sur 4', now: 'Scelle ici : ×3', more: '4e phare : ×5', all: 'Quatre phares : ×5 !', gale: 'Un grain ! Il éteint les groupes inachevés', dark: 'Autre bloc, même hauteur : évite-le',
    late: 'Cinq blocs de plus : la cible a changé, on passe au suivant.', twin: 'Même hauteur, autre bloc : un signataire honnête refuse.', snuff: 'Le grain a éteint un groupe inachevé. Finis-le avant, ou attends.',
  },
  en: {
    _title: 'Storm on the lights', _rule: '**3 lanterns** of the same shape light a [[quorum|lighthouse]]. **3 lighthouses out of 4** seal the [[chainlock|block]].', _how: 'Move the mouse, or use the arrow keys: the light follows you.', _how_touch: 'Slide your finger: the light follows you.',
    _learn: 'A lighthouse is a group of 400 [[sentry|Sentries]]: 240 signatures light it. Three groups out of 4 seal the block: that is the lock, or [[chainlock|ChainLock]]. Here, one lantern stands for 80.',
    o1: 'Light 3 matching shapes', o2: '3 lighthouses out of 4 needed', now: 'Seal here: ×3', more: '4th lighthouse: ×5', all: 'Four lighthouses: ×5!', gale: 'A squall! It puts out unfinished groups', dark: 'Different block, same height: avoid it',
    late: 'Five more blocks: the target has moved, on to the next one.', twin: 'Same height, different block: an honest signer refuses.', snuff: 'The squall put out an unfinished group. Finish it first, or wait.',
  },
};

/** what changes from one block to the next: shorter tides, livelier groups, the dark ship from the third, the squall from the fourth */
function round(g, S, n) {
  const spots = [0, 1, 2, 3]; for (let i = 3; i > 0; i--) { const j = Math.floor(g.rand() * (i + 1)); [spots[i], spots[j]] = [spots[j], spots[i]]; } const names = Object.keys(SHAPE);
  S.n = n; S.at = -9; S.multi = 0; S.goal = null;
  S.round({
    height: 1005 + n * 5, T: [17, 15, 14, 13, 12, 11.5][n] ?? Math.max(9.5, 11.5 - (n - 5) * 0.5), still: !n && !g.live,
    groups: spots.map((s, f) => ({ s, to: n >= 3 && f < 2 ? spots[f ^ 1] : s, form: SHAPE[n ? g.any(names) : f % 2 ? 'cross' : 'ring'], a: g.range(-0.5, 0.5), w: (n ? g.range(0.12, 0.3) + n * 0.02 : 0.05) * (g.chance(0.5) ? 1 : -1), amp: Math.min(0.9, n * 0.2), ph: g.range(0, 6), k: g.range(0.86, 1) })),
    twin: n >= 2 ? { t: -g.range(0.6, 1.8), dir: g.chance(0.5) ? 1 : -1, guard: n >= 5 && g.chance(0.6), dur: g.range(9.5, 11) - Math.min(3, n * 0.3), v: g.range(0.25, 0.75), hot: 0, cool: 0, flee: 0 } : null,
    wind: n >= 3 && (n % 2 || g.chance(0.4)) ? { t: -g.range(2.6, 4), dir: g.chance(0.5) ? 1 : -1, dur: 4.6 } : null,
  });
}
/** a lantern gives points, but only a lighthouse or a seal feeds the streak */
const grain = (g, base, at) => { const p = Math.round(base * g.mult / 10) * 10, { x, y } = g._xy(at); g.points += p; g.ui.pop(`+${p}`, { kind: 'good', x, y }); g._show(); };

export const defi = {
  id: 'phares', status: 'mainnet', seconds: 70, medals: [6000, 11500, 18500], gesture: 'drag', turns: true, text,
  async setup(g) {
    const { app, cam } = g; app.post?.look('storm'); app.env.target = 1; app.audio.setMood(1); g.isle.landmark.dark?.(); g.messages('low'); let told = {}, seals = 0, offer = null; const drop = () => { offer?.remove(); offer = null; };
    /** the bargain, written on the block and above the last group during the first three seals: seal now, or dare the fourth lighthouse */
    const bargain = () => { S.tell('now', S.overSky, null, 'btc'); const f = S.last(), T = offer = g.tag([0, 0, 0], g.t('more'), { cls: 'good' }), off = g.on(() => { if (offer !== T || S.groups[f].done || S.sealed) { off(); T.remove(); if (offer === T) offer = null; return; } S.over(f)(T.pos); }); };
    const S = g.S = watch(g, { storm: true, clock: true, on: {
      light(L, F) { g.sfx('ring', { pitch: Math.min(12, S.groups.reduce((s, f) => s + Math.min(3, f.lit), 0)) }); if (F.lit === NEED) return; S.multi = g.time - S.at < 0.32 ? S.multi + 1 : 0; S.at = g.time; grain(g, 10 + 5 * Math.min(2, S.multi), L.p); },
      group(f, n) {
        g.hit('good', { at: S.lights[f].sign.toArray(), base: 40, quiet: true }); S.tell(null);
        if (n === 3) { g.sfx('good'); if (seals < 3) bargain(); } else if (n === 4) { if (seals < 3) S.tell('all', S.overSky, null, 'btc'); } else if (!S.n) S.tell('o2', S.overSky);
      },
      /* the more of the tide is left, the more a seal is worth: x3 with three lighthouses, x5 with four */
      seal(all) { const left = Math.max(0, 1 - S.t / S.T); S.tell(null); drop(); seals++; g.hit(all ? 'perfect' : 'great', { at: S.sky.position.toArray(), base: 90 + left * 160, quiet: true }); g.sfx(all ? 'perfect' : 'great', { pitch: Math.min(9, g.combo) }); S.close3(all); g.wait(0.42).then(() => S.pass(true, () => { round(g, S, S.n + 1); g.fresh(); })).catch(() => {}); },
      late() { S.tell(null); drop(); g.miss('late', { at: S.sky.position.toArray(), cost: 3 }); S.pass(false, () => { round(g, S, S.n + 1); g.wait(1).then(() => g.ui.unsay('bad')).catch(() => {}); }); },
      twin(at) { g.miss('twin', { at, cost: 3 }); },
      snuff(L) { g.miss('snuff', { at: L.p.toArray(), cost: 0 }); },
      ship() { g.sfx('alarm'); if (told.ship) return; told.ship = 1; const T = S.twin, t = g.tag([0, 0, 0], g.t('dark'), { cls: 'bad' }), off = g.on(() => { if (S.twin !== T || T.t > 4.5 || S.sealed) { off(); t.remove(); return; } t.pos.copy(S.ship.position).y += 21 * S.ship.scale.x; }); },
      squall() { if (told.gale) return; told.gale = 1; const t = g.tag([0, 0, 0], g.t('gale')), W = S.wind, off = g.on(() => { if (S.wind !== W || W.t > 3.6) { off(); t.remove(); return; } S.eye.at(Math.max(0.16, Math.min(0.84, S.gale.u.uX.value.x)), S.P.hz + 0.06, 90, t.pos); }); },
    } }); round(g, S, 0); S.after = () => {
      S.pace = g.helping ? 0.6 : 1; if (g.helping && S.aid !== S.n && !S.sealed && !S.ready) { S.aid = S.n; const f = S.groups.map((F, i) => [F.done ? -1 : F.lit, i]).sort((a, b) => b[0] - a[0])[0][1]; S.tell('o1', S.over(f)); } // after three misses in a row: a slower tide, and the group to finish
      plan(g, S);
    };
    // from the crown of the island down to the lamp, between two flashes
    cam.set([10, 13, 26], [-3, 11, -20], 46); S.bolt.strike(S.eye.at(0.2, 0.02, 420), S.eye.at(0.24, S.P.hz, 420), { w: 1.6, flash: 0.12 }); await cam._go(cam.rig.pos.clone().set(-1, 14, -12), cam.rig.look.clone().set(-6, 9, -50), 50, 0, 1.5, 'cine', null); await S.enter(1.5);
  },
  async run(g) { const S = g.S; S.live = true; S.tell('o1', S.over(1)); await g.until(() => !g.live); S.live = false; S.tell(null); },
  /** the storm opens on the sealed chain */
  async end(g) {
    const S = g.S, { app } = g; S.live = false; app.post?.look('phares'); app.env.target = 0.92; S.twin = S.wind = null; for (const c of S.chain) c.sealed = true; S.vega.emote('joy'); Object.assign(S.wave, { r: 1, k: 1.2 }); g.tween(2.6, k => { S.up = k; }).catch(() => {});
    for (let i = 0; i < 7; i++) g.wait(0.12 * i).then(() => { if (S.chain[i]) S.chain[i].fresh = 1; g.sfx('ring', { pitch: i }); }).catch(() => {}); await g.wait(2.7);
  },
};

/** what a good player would do now: read by the robot that tests the game */
function plan(g, S) {
  if (!g.live || S.sealed) { g.hint = { wait: true }; S.goal = null; return; } const R = S.R, T = S.twin, left = S.T - S.t, G0 = S.goal, on = T && T.sx > -900;
  const danger = (x, y) => on && Math.hypot(T.sx - x, T.sy - y) < R * 1.3, wet = L => S.gale.visible && Math.abs(L.sx / S.w - S.gale.u.uX.value.x) < S.gale.u.uX.value.y * 1.2;
  const cost = L => Math.hypot(L.sx - S.ax, L.sy - S.ay) / R - S.groups[L.f].lit * 1.6 - (G0 && G0.f === L.f ? 1.2 : 0) + (danger(L.sx, L.sy) ? 9 : 0) + (wet(L) ? 7 : 0), rest = () => S.L.filter(L => !L.lit && !S.groups[L.f].done).sort((a, b) => cost(a) - cost(b));
  const next = () => { const o = rest()[0]; return S.ready && (!o || left < 3.4 || cost(o) + (NEED - S.groups[o.f].lit) * 1.2 > left - 1.2) ? 'sky' : o || 'sky'; };
  const stale = !G0 || (G0.p && (G0.lit || S.groups[G0.f].done || (danger(G0.sx, G0.sy) && !G0.in))) || (G0 === 'sky' && !S.ready) || (G0 === 'twin' && (T?.cool > 0 || !on)) || (S.ready && G0 !== 'sky' && left < 2.6);
  const aim = () => {
    let x = S.ax, y = S.ay; const G = S.goal; if (G === 'sky') { x = S.P.sky[0] * S.w; y = S.P.sky[1] * S.h; } else if (G === 'twin') { x = T.sx; y = T.sy; } else if (G) [x, y] = S.aimAt(G);
    if (G !== 'twin' && on) [x, y] = S.dodge(x, y); return S.under(x, y);
  };
  if (!stale) { g.hint = { aim }; return; } S.turn ||= S.turns = (S.turns || 0) + 1; const go = f => ({ do: () => { S.goal = f(); S.turn = 0; } });
  g.hint = { aim, ...go(next), id: 'go' + S.turn, bad: go(() => on && T.cool <= 0 && S.turns % 2 ? 'twin' : rest()[Math.floor(rest().length / 2)] || 'sky') };
}
