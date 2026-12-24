// "Tempête sur les feux": one beam of light, a sea at night. Light the lanterns of three quorums, then raise the light to the block before the tide.
// The set and its rules live in levels/phares_watch.js, shared with the story; here: the storm, the rounds, the points.
import { watch, SHAPE, NEED } from '../levels/phares_watch.js';

const text = {
  fr: {
    _title: 'Tempête sur les feux', _rule: 'Balaie la mer avec ta lumière : 3 lanternes de la même forme allument un phare. Avec 3 phares sur 4, éclaire le bloc pour le sceller.', _how: 'Glisse le doigt ou la souris (ou les flèches) : la lumière te suit.',
    _learn: '240 Sentries sur 400 font signer un quorum ; 3 quorums sur 4 scellent le bloc. Ici, une lanterne en vaut 80.',
    o1: 'Éclaire 3 formes pareilles', o2: 'Il faut 3 phares sur 4', o3: 'Éclaire le bloc !', gale: 'Un grain ! Il éteint les groupes incomplets', dark: 'Autre bloc, même hauteur : évite-le',
    late: 'Cinq blocs de plus : la cible a changé, on passe au suivant.', twin: 'Même hauteur, autre bloc : un signataire honnête refuse.',
  },
  en: {
    _title: 'Storm on the lights', _rule: 'Sweep the sea with your light: 3 lanterns of the same shape light a lighthouse. With 3 lighthouses out of 4, light the block to seal it.', _how: 'Slide your finger or the mouse (or use the arrow keys): the light follows you.',
    _learn: '240 Sentries out of 400 make a quorum sign; 3 quorums out of 4 seal the block. Here, one lantern stands for 80.',
    o1: 'Light 3 matching shapes', o2: '3 lighthouses out of 4 needed', o3: 'Light the block!', gale: 'A squall! It puts out unfinished groups', dark: 'Different block, same height: avoid it',
    late: 'Five more blocks: the target has moved, on to the next one.', twin: 'Same height, different block: an honest signer refuses.',
  },
};

/** what changes from one block to the next: shorter tides, livelier groups, the dark ship from the third, the squall from the fourth */
function round(g, S, n) {
  const spots = [0, 1, 2, 3]; for (let i = 3; i > 0; i--) { const j = Math.floor(g.rand() * (i + 1)); [spots[i], spots[j]] = [spots[j], spots[i]]; } const names = Object.keys(SHAPE);
  S.n = n; S.at = -9; S.multi = 0; S.goal = null;
  S.round({
    height: 1005 + n * 5, T: [17, 15, 14, 13, 12, 11.5][n] ?? Math.max(9.5, 11.5 - (n - 5) * 0.5), still: !n && !g.live,
    groups: spots.map((s, f) => ({ s, to: n >= 3 && f < 2 ? spots[f ^ 1] : s, form: SHAPE[n ? g.any(names) : f % 2 ? 'cross' : 'ring'], a: g.range(-0.5, 0.5), w: (n ? g.range(0.12, 0.3) + n * 0.02 : 0.05) * (g.chance(0.5) ? 1 : -1), amp: Math.min(0.9, n * 0.2), ph: g.range(0, 6), k: g.range(0.86, 1) })),
    twin: n >= 2 ? { t: -g.range(0.6, 1.8), dir: g.chance(0.5) ? 1 : -1, guard: n >= 5 && g.chance(0.6), dur: g.range(9.5, 11) - Math.min(3, n * 0.3), v: g.range(0.25, 0.75), hot: 0, cool: 0 } : null,
    wind: n >= 3 && (n % 2 || g.chance(0.4)) ? { t: -g.range(2.6, 4), dir: g.chance(0.5) ? 1 : -1, dur: 4.6 } : null,
  });
}

export const defi = {
  id: 'phares', status: 'mainnet', seconds: 70, medals: [3000, 7000, 12000], text,
  async setup(g) {
    const { app, cam } = g; app.post?.look('storm'); app.env.target = 1; app.audio.setMood(1); g.isle.landmark.dark?.(); let told = {};
    const S = g.S = watch(g, { storm: true, clock: true, on: {
      light(L) { S.multi = g.time - S.at < 0.32 ? S.multi + 1 : 0; S.at = g.time; g.hit(S.multi >= 2 ? 'perfect' : S.multi ? 'great' : 'good', { at: L.p.toArray(), base: 10, quiet: true }); g.sfx('ring', { pitch: Math.min(12, S.groups.reduce((s, f) => s + Math.min(3, f.lit), 0)) }); },
      group(f, n) { if (n === 3) { g.sfx('good'); if (S.n < 3) S.tell('o3', S.overSky, null, 'btc'); } else if (n < 3 && !S.n) S.tell('o2', S.overSky); },
      seal(all) { const left = Math.max(0, 5 - Math.floor(S.t / S.T * 5)); S.tell(null); g.hit(all ? 'perfect' : 'great', { at: S.sky.position.toArray(), base: 60 + left * 14, quiet: true }); g.sfx(all ? 'perfect' : 'great', { pitch: Math.min(9, g.combo) }); S.close3(all); g.wait(0.42).then(() => S.pass(true, () => round(g, S, S.n + 1))).catch(() => {}); },
      late() { S.tell(null); g.miss('late', { at: S.sky.position.toArray(), cost: 3 }); S.pass(false, () => round(g, S, S.n + 1)); },
      twin(at) { g.miss('twin', { at, cost: 3 }); },
      ship() { g.sfx('alarm'); if (told.ship) return; told.ship = 1; const T = S.twin; S.tell('dark', p => { p.copy(S.ship.position); p.y += 21 * S.ship.scale.x; }, null, 'bad'); g.until(() => S.twin !== T || T.t > 4.5).then(() => S.tell(null)).catch(() => {}); },
      squall() { if (told.gale) return; told.gale = 1; S.tell('gale', p => p.copy(S.eye.at(0.5, S.P.hz + 0.05, 90))); g.wait(3).then(() => S.tell(null)).catch(() => {}); },
    } }); round(g, S, 0); S.after = () => plan(g, S);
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
    if (G !== 'twin' && on) { // around the dark ship, never across it
      const dx = x - T.sx, dy = y - T.sy, d = Math.hypot(dx, dy) || 1, m = R * 1.25; if (d < m) { x = T.sx + dx / d * m; y = T.sy + dy / d * m; } const mx = S.ax - T.sx, my = S.ay - T.sy, dm = Math.hypot(mx, my) || 1; if (dm < R * 1.7 && mx * (x - S.ax) + my * (y - S.ay) < 0) { const s = Math.sign(mx * (y - S.ay) - my * (x - S.ax)) || 1; x = T.sx + (mx / dm * 0.8 - my / dm * s * 0.9) * R * 1.6; y = T.sy + (my / dm * 0.8 + mx / dm * s * 0.9) * R * 1.6; }
    } return S.under(x, y);
  };
  if (!stale) { g.hint = { aim }; return; } S.turn ||= S.turns = (S.turns || 0) + 1; const go = f => ({ do: () => { S.goal = f(); S.turn = 0; } });
  g.hint = { aim, ...go(next), id: 'go' + S.turn, bad: go(() => on && T.cool <= 0 && S.turns % 2 ? 'twin' : rest()[Math.floor(rest().length / 2)] || 'sky') };
}
