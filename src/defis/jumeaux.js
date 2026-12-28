// Challenge "Two towers, one tap": a Core block and its NEVM twin swing in mirror above two towers of glass, under the beam of one small crane. One tap drops both.
// The rule of the game is the rule of the chain: one Core block, one NEVM block, forward together and backward together.
import { THREE, PAL } from '../core/kit.js';
import { clamp, damp } from '../core/noise.js';
import { Yard, Pour, FLOOR as H } from './jumeaux_yard.js';

const text = {
  fr: {
    _title: 'Deux tours, un geste', _rule: 'Empile les blocs [[syscoin|Core]] et [[nevm|NEVM]], deux par deux.', _how: 'Clique ou appuie sur Espace quand la paire est **au-dessus des tours**. Une paire devient transparente ? **Flèche bas** pour la retirer.', _how_touch: 'Touche l’écran quand la paire est **au-dessus des tours**. Une paire devient transparente ? **Glisse vers le bas** pour la retirer.',
    _learn: 'Chaque bloc Core va avec un seul bloc NEVM : les deux tours montent et reculent ensemble, même pendant une [[reorg|réorganisation]].',
    slip: 'Trop décalés : un bloc Core ne va jamais sans son jumeau.', stale: 'Retire d’abord les paires transparentes : une autre branche les remplace.', keep: 'Cette paire est sur la bonne branche : on la garde.', dark: 'NEVM n’a pas encore répondu « connected » : Core attend.',
    less: 'Pas assez versé : le paiement n’est pas complet.', more: 'Trop versé : le reste devait te revenir.', pay: 'Payer {n}', cue: 'Payer {n} : touche au repère', last: 'Parfait : points ×2', reo: 'Réorganisation', branch: 'Nouvelle branche', lock: 'Verrou', conn: '« connected »',
  },
  en: {
    _title: 'Two towers, one tap', _rule: 'Stack [[syscoin|Core]] and [[nevm|NEVM]] blocks, two by two.', _how: 'Click or press Space when the pair is **above the towers**. A pair turns see-through? **Down arrow** takes it off.', _how_touch: 'Tap when the pair is **above the towers**. A pair turns see-through? **Swipe down** to take it off.',
    _learn: 'Each Core block goes with exactly one NEVM block: both towers rise and step back together, even in a [[reorg|reorganization]].',
    slip: 'Too far off: a Core block never goes without its twin.', stale: 'Take off the see-through pairs first: another branch replaces them.', keep: 'This pair is on the right branch: keep it.', dark: 'NEVM has not answered “connected” yet: Core waits.',
    less: 'Not enough poured: the payment is not complete.', more: 'Too much poured: the rest was your change.', pay: 'Pay {n}', cue: 'Pay {n}: tap at the mark', last: 'Perfect: points ×2', reo: 'Reorganization', branch: 'New branch', lock: 'Lock', conn: '“connected”',
  },
};

/** distance of the towers from the middle, first width, how far a pair swings inwards and outwards, narrowest storey, height at which the pair waits */
const D = 2.45, W0 = 2.4, IN = 1.32, OUT = 1.9, WMIN = 0.72, HANG = 0.95, BASE = 0.62;

async function setup(g) {
  const lm = g.isle.landmark, app = g.app, rig = app.rig; g.ring = (at, c, o) => g.fx.ring(g.world(at), c, { size: 0.8, dur: 0.3, width: 0.04, ...o });
  // the two towers stand in the middle of the square, where the lesson was: behind them, a low green line, the sea and the sky
  const S = new THREE.Group(); S.position.set(0, BASE, 0.5); g.stage.remove(g.root); g.isle.stage.add(S); S.add(g.root); g.stage = S; rig.space = S; g.offs.push(() => { S.removeFromParent(); g.isle.stage.remove(g.root); });
  g.yard = new Yard(g, { D, W0 }); g.pour = new Pour(g); const hidden = lm.group.children.filter(o => o === lm.twins); hidden.forEach(o => { o.visible = false; }); g.offs.push(() => { hidden.forEach(o => { o.visible = true; }); app.audio.wind?.(0); });
  app.env.setShadowSpan(34); Object.assign(g, { floors: [], camY: H, topY: 2 * H, zoom: 0, view: 'play' }); for (let i = 0; i < 2; i++) g.floors.push({ r: D, w: W0, lamp: 0, seed: 0.13 + i * 0.31, gold: 0, best: true, t: 9 });
  // the higher, the wider: the horizon opens little by little
  const box = g.box = y => { const k = clamp(y / H / 60); return { at: [0, y + 0.7, 0], w: 12.6, h: 9.6 + 1.6 * k, yaw: 0, pitch: 0.13 - 0.03 * k, fov: 34, portrait: { at: [0, y + 0.1, 0], w: 10.8 + 1.2 * k, h: 15, pitch: 0.15 - 0.03 * k } }; };
  g.on((dt, t) => stage(g, dt, t));
  // arrival: the eye comes closer and settles in front of the two towers
  g.view = 'intro'; g.pair = null; const f = rig.solve(box(2 * H)); g.cam.set([app.reduced ? 0 : 5, 7, app.reduced ? 30 : 34], [0, 3, 0], 40); g.cam.to(f.pos.toArray(), f.look.toArray(), app.reduced ? 0.6 : 2.2, { fov: f.fov }).then(() => { g.view = 'play'; }).catch(() => {}); rig.fitK = 0;
  await g.wait(app.test ? 0.1 : 1.5);
}

/** everything that moves, whether the clock runs or not */
function stage(g, dt, t) {
  const { yard: Y, floors: F, app } = g, K = Y.stack, rig = app.rig, n = F.length - (g.reo ? g.reo.left : 0), y = F.length * H, q = g.pair;
  g.topY = damp(g.topY, y, 9, dt); g.camY = damp(g.camY, y, 3.6, dt);
  // ----- the storeys
  Y.begin(); const wave = g.wave, near = Math.max(0, F.length - (g.portrait ? 18 : 14)), from = g.view === 'end' ? 0 : near; for (let i = from; i < F.length; i++) {
    const f = F[i], doomed = i >= n, base = i * H; f.t += dt; const fall = f.t < 0.075 ? HANG * (1 - (f.t / 0.075) ** 2) : 0, k = f.t - 0.075, kick = k > 0 && k < 0.16 && !app.reduced ? Math.sin(k / 0.16 * Math.PI) * 0.035 * (1 - k / 0.16) : 0, run = !f.best || k <= 0 || k > 1.5 ? 0 : k < 0.32 ? k / 0.32 : 1 + (k - 0.32) / 1.18;
    if (f.want && f.gold < 1) f.gold = Math.min(1, f.gold + dt * 2.2); f.lamp = damp(f.lamp, 0, 4, dt); let lit = f.lamp; if (wave != null) lit += 0.9 * Math.exp(-(((wave - i) / 2.2) ** 2)); if (doomed) { Y.ghost(f, base + fall, t, 1, i); continue; }
    const o = { lit, seed: f.seed, gold: f.gold, run, far: i < near /* only the last view goes down there */ }, h = base + fall + kick; K.put(0, -f.r, h, f.w, { ...o, n: i + 1 }); K.put(1, f.r, h, f.w, o); Y.weave(f, h, run, i > from ? F[i - 1] : null);
  }
  // ----- the pair that swings, and the place that waits for it
  let held = 0; if (q) {
    q.t += dt; q.show = damp(q.show, q.gone ? 0 : 1, 16, dt); const e = 1 - Math.min(1, q.t / 0.22), yy = g.topY + HANG + e * e * 0.7 + q.lift + Math.sin(t * 2.1) * 0.02, top = F.at(-1), near = !q.dark && Math.abs(q.p - q.r) <= 0.095 + q.v * 0.008 ? 1 : 0; q.lean = damp(q.lean, clamp(q.dir * q.v * 0.012 + g.gust * 0.05, -0.12, 0.12), 7, dt); q.off = damp(q.off ??= q.dark ? 1 : 0, q.dark ? 1 : 0, 12, dt); q.flash = damp(q.flash, 0, 5, dt); held = yy;
    if (q.tag) { q.tag.pos.set(q.p, yy + H + 0.78, 0.5); if (!q.dark && (q.say -= dt) < 0) { q.tag.remove(); q.tag = null; } }
    if (!q.gone) { const a = Math.min(1, q.t * 6) * (q.lift > 0.1 ? 1 - 0.55 * clamp(q.lift) : 1), o = { lit: q.flash * 0.4 + 0.10 * near, seed: q.seed, a }; K.put(0, -q.p, yy, q.w, { ...o, rot: q.lean, n: F.length + 1 }); K.put(1, q.p, yy, q.w, { ...o, rot: -q.lean, off: q.off }); if (!g.reo && q.lift < 0.1) { Y.threads(q, yy, near); q.near = damp(q.near || 0, near, 30, dt); Y.place(top, y, q.near, q.show * (g.helping ? 1 : 0.85)); } }
  }
  Y.tick(dt, t); g.pour.tick(dt, t); Y.carry(q, held, dt, t); K.end(); if (g.word) { const w = g.word; w.t -= dt; w.at(w.T.pos); if (w.t < 0) { w.T.remove(); g.word = null; } }
  // ----- the camera climbs with the towers, and takes a breath on big moments
  if (g.view === 'play') { const calm = app.reduced ? 0 : 1, f = rig.solve(g.box(g.camY)); g.zoom = damp(g.zoom, 0, 4.5, dt); const d = f.pos.clone().sub(f.look).multiplyScalar(1 - g.zoom * calm).applyAxisAngle(UP, Math.sin(t * 0.16) * 0.03 * calm); rig.look.copy(f.look); rig.pos.copy(f.look).add(d); rig.fov = f.fov; rig.fitK = 0; rig.framed = null; app.post?.focus?.(g.world([0, g.camY + 1, 0]), { range: 6, blur: 0.8 }); }
}
const UP = new THREE.Vector3(0, 1, 0);
/** one word beside what has just happened, never two at once */
const word = (g, text, at, { cls = '', s = 1.4 } = {}) => { g.word?.T.remove(); const T = g.tag([0, 0, 0], text, { cls, line: false }); g.word = { T, at, t: s }; };

async function run(g) {
  const { yard: Y, floors: F, app } = g; let n = 0, side = 1, streak = 0, grace = 0, bonus = 0, said = 0, locked = -1, gustT = 0, fin = null, tubes = 0; g.messages({ wide: 'side', flat: 'side', port: 'low' }); g.gust = 0; g.reo = null; g.view = 'play'; const top = () => F.at(-1), speed = () => Math.min(4.75, (n < 2 ? 1.85 : n < 4 ? 2.2 : 2.45) + g.k * 2.05) * (fin ? 1.12 : 1);
  // a mistake costs a few seconds, a series of mistakes costs little and slows the pairs down: nobody drowns
  let fails = 0, deaf = 0; const trip = (key, at, cost) => { fails++; deaf = 0.4; streak = 0; if (g.reo) g.reo.clean = false; g.miss(key, { at, cost: fails > 1 ? 1 : cost }); };
  // what will happen, and about when: the draw decides, except for the first reorganisation, which everybody meets early. Nothing at all in the last seconds
  const plan = (() => { const L = [['pour'], ['dark'], ['reorg', 3], ['gust'], ['pour'], ['reorg', g.int(2, 4)], ['gust']], fair = o => o[0][0] !== 'reorg' && o.findIndex(e => e[0] === 'pour') < 3 && o.findIndex(e => e[0] === 'dark') < 4 && o.every((e, i) => !i || e[0] !== o[i - 1][0]); let o = L; for (let j = 0; j < 60; j++) { const q = [...L]; for (let i = q.length - 1; i > 0; i--) { const z = g.int(0, i); [q[i], q[z]] = [q[z], q[i]]; } if (fair(q)) { o = q; break; } } return [['reorg', 2], ...o].map(([what, a], i) => ({ k: [0.17, 0.29, 0.38, 0.47, 0.56, 0.65, 0.74, 0.82][i] + g.range(-0.02, 0.02), what, a })); })(); let darks = 0, sinceDark = 9;
  let first = false; const spawn = () => { n++; tag?.remove(); tag = null; side = -side; const r = top().r, w = top().w, dark = darks > 0 && sinceDark > 1 && g.chance(0.34); sinceDark = dark ? 0 : sinceDark + 1; const lo = Math.max(w / 2 + 0.03, r - IN), hi = r + OUT; g.pair = { id: n, r, w, lo, hi, p: side > 0 ? hi : lo, dir: side > 0 ? -1 : 1, v: speed() * (g.helping ? 0.58 : fails > 1 ? 0.7 : 1), t: 0, seed: g.rand(), show: 0, lift: 0, lean: 0, flash: 0, cross: 9, pass: 0, dark, lit: dark ? g.range(0.55, 1.15) : 0, bonus: bonus > 0, say: 0.75, first }; first = false; if (bonus > 0) bonus--; if (dark) { g.fresh(); ask(); } }; const ask = () => { const q = g.pair; q.tag = g.tag([q.p, g.topY + HANG + H + 0.78, 0.5], '…', { cls: 'nevm', line: false }); tag = q.tag; }; let tag = null;
  /** speed along the way: soft at both ends, pushed by the wind when it blows outwards */
  const pace = (q, p, dir) => { const e = Math.min(p - q.lo, q.hi - p); return q.v * (0.34 + 0.66 * clamp(e / 0.4)) * (1 + g.gust * (dir > 0 ? 0.5 : -0.38)); };
  const step = (q, s, dt) => { s.p += s.dir * pace(q, s.p, s.dir) * dt; if (s.p >= q.hi) { s.p = q.hi - 1e-3; s.dir = -1; } else if (s.p <= q.lo) { s.p = q.lo + 1e-3; s.dir = 1; } };
  /** seconds before the pair is exactly above the towers (not before `from`) */
  const eta = (q, from = 0) => { const s = { p: q.p, dir: q.dir }; for (let a = 0; a < 6; a += 1 / 120) { const b = s.p - q.r; step(q, s, 1 / 120); if (b * (s.p - q.r) <= 0 && a >= from) return a; } return 1; };

  const drop = () => {
    const q = g.pair; if (!q || q.gone || q.t < 0.1 || q.lift > 0.1) return; if (q.dark) { q.lift = 0.05; trip('dark', [q.p, F.length * H + HANG + 0.6, 1.2], 2); return; }
    const f = top(), off = q.p - f.r, a = Math.abs(off), fine = 0.095 + q.v * 0.008, left = q.w - a, y = F.length * H, at = [0, y + 0.7, 1.2];
    if (left < Math.max(0.24, q.w * 0.3)) { q.gone = true; Y.fall(q.p, y + HANG, q.w, q.seed, Math.sign(off) || 1, 1); trip('slip', [0, y + 0.7 + H * 0.6, 1.2], 3); /* above the points of the pair before */ app.audio.play('drop'); const now = g.misses; g.wait(1.7).then(() => { if (g.misses === now) g.fresh(); }, () => {}); return next(0.34); }
    fails = 0; const best = a <= fine, half = W0 / 2; let w = best ? q.w : left, r = best ? f.r : f.r + off / 2; streak = best ? streak + 1 : 0; let grown = false; if (best && streak >= 3 && w < W0) { w = Math.min(W0, w + 0.22); grown = true; } if (w < WMIN) w = WMIN; r = clamp(r, D - half + w / 2, D + half - w / 2);
    F.push({ r, w, lamp: best ? 0.8 : 0.35, seed: q.seed, gold: 0, best, t: 0 }); q.gone = true; if (q.tag) { q.tag.remove(); q.tag = null; }
    const quality = best ? 'perfect' : a < 0.36 ? 'great' : 'good'; g.hit(quality, { at, base: ((q.bonus ? 40 : 20) + Math.max(0, F.length - 20)) * (fin && best ? 2 : 1), word: q.bonus && q.first ? 'branch' : null }); g.cam.shake(best ? 0.06 : 0.12); app.audio.play('drop'); if (best) g.zoom = Math.min(0.05, 0.02 + streak * 0.004); if (!best) Y.fall(f.r + Math.sign(off) * (q.w / 2 + a / 2), y, a, q.seed, Math.sign(off), 0.6);
    Y.land(r, w, y, best, Math.min(8, streak)); if (grown) Y.grow(r, w, y); if (best && streak % 4 === 0) g.act(null, 'joy'); seal(); if (F.length > mile) { mile += 25; party(y); } next(0.05);
  };
  /** heights that are multiples of five are locked once five others cover them (the first floor stands for Core block 1,317,500) */
  const seal = () => { const i = Math.floor((F.length - 1 - 5) / 5) * 5; if (i <= locked || i < 0) return; locked = i; F[i].want = true; Y.lock(F[i], i * H); if (said++ < 3) word(g, g.t('lock'), p => p.set(0, i * H + H / 2, 0.8)); app.audio.play('lock'); };
  /** every twenty-five floors the sky answers */
  let mile = 25; const party = y => { app.audio.play('star'); for (let i = 0; i < 6; i++) g.wait(i * 0.16).then(() => { const s = i & 1 ? 1 : -1; g.burst([s * (6 + (i >> 1) * 2.4), y + 2 + (i % 3) * 1.6, -5], s < 0 ? PAL.sysLight : PAL.nevmLight, 20, { speed: 7, life: 1.4 }); }, () => {}); };
  const undo = () => {
    const R = g.reo; if (!R) { if (grace > 0 || !g.pair) return; return trip('keep', [0, F.length * H, 1.2], 2); }
    const f = F.pop(), y = F.length * H; R.left--; fails = 0; Y.lift(f, y); app.audio.play('whoosh', { pitch: (R.n - R.left) * 2 }); g.hit('great', { at: [0, y + 0.6, 1.2], by: [0, y - H * 1.15, 1.2], /* the word of the reorganisation stays readable */ base: 14 + (R.left <= 0 && R.clean ? 14 * R.n : 0) });
    if (R.left <= 0) { g.reo = null; grace = 0.45; bonus = R.n; first = true; Y.arrows(0); app.audio.play('good'); if (g.word) g.word.t = 0; next(0.12); } else Y.arrows(R.left);
  };
  const reorg = k => { const free = F.length - 1 - Math.max(locked, 1), m = Math.min(k, free); if (m < 1) return false; g.fresh(); g.reo = { n: m, left: m, id: n, clean: true }; if (g.pair) g.pair.lift = 0.8; Y.arrows(m); app.audio.play('alarm'); word(g, g.t('reo'), p => p.set(0, F.length * H + 0.68, 0.8), { cls: 'bad', s: 99 }); return true; };
  let wait = 0; const next = s => { wait = s; };
  const act = d => { if (!g.live || g.paused || g.dead || deaf > 0) return; if (g.pour.on) { if (d === 'tap' || d === 'down') g.pour.stop(); return; } if (d === 'down') undo(); else if (d === 'tap') { if (g.reo) trip('stale', [0, (F.length - g.reo.left) * H - 0.9, 1.2], 2); else drop(); } };

  // ----- one finger or one key. A tap answers on press; while floors have to go, the finger may slide
  { const dom = app.input.dom; let s = null; const step1 = () => Math.min(56, innerHeight * 0.075);
    const down = e => { if (!e.isPrimary || app.input.active) return; if (g.reo) s = { x: e.clientX, y: e.clientY, used: false }; else if (!(grace > 0.15)) act('tap'); }, move = e => { if (!s) return; if (e.clientY - s.y > step1()) { s.y += step1(); s.used = true; if (g.reo) act('down'); } }, up = () => { if (s && !s.used && g.reo) act('tap'); s = null; };
    dom.addEventListener('pointerdown', down); addEventListener('pointermove', move); addEventListener('pointerup', up); g.offs.push(() => { dom.removeEventListener('pointerdown', down); removeEventListener('pointermove', move); removeEventListener('pointerup', up); });
    g.key(k => { const K = { ' ': 'tap', enter: 'tap', arrowdown: 'down', s: 'down' }[k.toLowerCase()]; if (!K) return false; act(K); return true; }); g._gesture = act; }

  g.on(dt => {
    if (!g.live) return; if (!fin && g.left <= 10 && !g.pour.on) { fin = true; if (!g.reo) word(g, g.t('last'), p => p.set(0, g.topY + HANG + H + 1.15, 0.5), { cls: 'good', s: 3 }); gustT = 0; app.audio.setMood(1); }
    grace = Math.max(0, grace - dt); deaf -= dt; const q = g.pair; gustT -= dt; const wantG = gustT > 0 ? 1 : 0; g.gust = damp(g.gust, wantG, 2.4, dt); if (g.gust > 0.1) Y.wind(g.gust, g.topY); app.audio.wind?.(g.gust * 0.7);
    if (wait > 0 && !g.pour.on) { wait -= dt; if (wait <= 0) { const e = fin ? null : plan[0]; if (e && g.k >= e.k && F.length > 4) { plan.shift(); if (e.what === 'dark') { darks = 1; sinceDark = 2; spawn(); if (!g.pair.dark) { g.pair.dark = true; ask(); } g.pair.lit = 1.1; return; } if (e.what === 'gust') { gustT = 7.5; app.audio.play('whoosh'); spawn(); return; } if (e.what === 'reorg') { spawn(); reorg(e.a); return; } if (e.what === 'pour') { /* the first tube fills slowly, says what to do, and costs nothing */ const calm = !tubes++; g.pair = null; g.fresh(); g.pour.start(F.length * H, (calm ? g.int(4, 7) : g.int(2, 7)) * 10, (0.62 + g.k * 0.4) * (calm ? 0.45 : g.helping ? 0.6 : 1), calm).then(res => { const at = [0, F.length * H + 1.2, 1.4]; if (res == null) return; if (res.q) { g.hit(res.q, { at, base: 30 }); g.gift({ perfect: 5, great: 3, good: 2 }[res.q], at); } else g.miss(res.key, { at, cost: calm ? 0 : 2 }); next(0.15); }).catch(() => {}); return; } } spawn(); } }
    if (!q || q.gone || g.pair !== q) return; if (g.reo) { q.lift = damp(q.lift, 0.95, 9, dt); return; } if (q.lift > 0) q.lift = Math.max(0, q.lift - dt * 5);
    if (q.dark && q.t >= q.lit) { q.dark = false; q.flash = 1.2; Y.answer(q.p, g.topY + HANG); app.audio.play('lamp', { pitch: 7 }); q.tag?.set(g.t('conn')); }
    const b = q.p - q.r; step(q, q, dt); q.cross += dt; if (b * (q.p - q.r) <= 0) { q.cross = 0; } if (q.cross > 0.26 && q.cross < 5) { q.cross = 9; q.pass++; }
  });
  g.hint = () => {
    if (g.pour.on) return g.pour.hint(); const q = g.pair; if (g.reo) return { key: 'down', id: `r${g.reo.id}-${g.reo.left}`, bad: { key: 'tap' } }; if (!q || q.gone || q.t < 0.1 || q.lift > 0.1) return { wait: true };
    if (q.dark) return { do: () => {}, id: `d${q.id}`, in: Math.min(eta(q), Math.max(0, q.lit - q.t - 0.05)), bad: { key: 'tap' } }; return { key: 'tap', id: `p${q.id}-${q.pass}`, in: q.cross < 5 ? 0 : eta(q) };
  };
  spawn(); await g.until(() => !g.live); g.reo = null; tag?.remove(); g.word?.T.remove(); g.word = null; if (g.pair) g.pair.tag = null; Y.arrows(0); g.pour.cancel();
}

async function end(g) {
  const { floors: F, app } = g, n = F.length, h = n * H; if (g.pair) g.pair.gone = true; g.view = 'end'; g.gust = 0; app.audio.setMood(2);
  // the whole work, from the square to the last floor, then a light that climbs both towers at once
  const vh = Math.max(16, h * 1.2 + 6), box = { at: [0, h * 0.5, 0], w: 12, h: vh, yaw: 0.42, pitch: 0.06, fov: 40, portrait: { at: [0, h * 0.5 + vh * 0.04, 0], w: 9, h: vh * 1.08, yaw: 0.36 } }; g.cam.frame(box, app.reduced ? 0.8 : 2.2);
  g.sfx('charge', { d: 1.4 }); await g.wait(0.5); g.tween(1.6, k => { g.wave = k * (n + 6) - 3; }, 'sine').catch(() => {}); await g.wait(1.35); g.sfx('star'); for (const s of [-1, 1]) g.burst([s * D, h + 0.4, 0], s < 0 ? PAL.sysLight : PAL.nevmLight, 26, { speed: 4, life: 1.3 }); g.act(null, 'joy', 'camera'); await g.wait(app.test ? 0.3 : 1.3);
}

export const defi = { id: 'jumeaux', status: 'mainnet', seconds: 70, gesture: 'tap', medals: [3500, 14000, 27000], text, setup, run, end };
