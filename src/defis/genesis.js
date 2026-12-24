// "Le ballet des preuves": sealed batches drift in on the pond, each prover needs time for its proof, each proof settles its own batch, in order.
import { THREE, PAL, glow, lum, mesh, villager, G, Builder, xf, canvasTex } from '../core/kit.js';
import { clamp, damp } from '../core/noise.js';
import { Ballet, aside, calm, forger, SIGS, WATER, LAYOUT } from '../levels/genesis_pond.js';

const text = {
  fr: {
    _title: 'Le ballet des preuves', _rule: 'Règle le plus de lots possible, **dans l’ordre**, chacun avec sa propre preuve.', _how: 'Touche un [[batch|lot]] pour le confier à un [[prover|prouveur]], puis sa [[proof|preuve]] dès que la fleur s’ouvre.', _learn: 'Plus de prouveurs, c’est plus rapide. Mais chaque preuve est vérifiée, et chaque lot se règle à son tour.',
    raw: 'Pas encore mûre : Core refuse une preuve inachevée.', far: 'Trop en avance : le lot {n} doit passer d’abord.', fake: 'Fausse preuve : son empreinte n’est pas celle du lot {n}.', full: 'File pleine : confie un lot, les suivants attendent au large.', left: 'Le bac est parti. Core ne garde pas les données pour toujours.', busy: 'Tous les prouveurs travaillent. Un lot à la fois.',
    more: '+1 prouveur', kept: 'Copié !', seen: 'Bien vu !', run: 'Cascade ×{n}', heavy: 'Lot lourd : sa preuve prend deux fois plus de temps.', forger: 'Compare l’**empreinte** : ce prouveur-là triche.', ferry: 'Touche le bac pour garder une copie des données.',
  },
  en: {
    _title: 'Ballet of proofs', _rule: 'Settle as many batches as you can, **in order**, each with its own proof.', _how: 'Tap a [[batch|batch]] to hand it to a [[prover|prover]], then tap its [[proof|proof]] as soon as the flower opens.', _learn: 'More provers means more speed. Yet every proof is checked, and every batch waits its turn to settle.',
    raw: 'Not ripe yet: Core refuses an unfinished proof.', far: 'Too far ahead: batch {n} has to go first.', fake: 'Forged proof: this is not the fingerprint of batch {n}.', full: 'Queue full: hand one over, the next batches wait offshore.', left: 'The ferry has left. Core does not keep data forever.', busy: 'Every prover is busy. One batch at a time.',
    more: '+1 prover', kept: 'Copied!', seen: 'Spotted!', run: 'Cascade ×{n}', heavy: 'Heavy batch: its proof takes twice as long.', forger: 'Compare the **fingerprint**: this prover is cheating.', ferry: 'Tap the ferry to keep a copy of the data.',
  },
};

const FRESH = 0.8, BASE = 20;

/** everything that chance decides, drawn once: two friends with the same seed meet the same batches at the same moments */
function draw(g) {
  const items = [], order = []; let last = -1; for (let i = 0; i < 160; i++) { let sig = g.int(0, SIGS - 1); if (sig === last) sig = (sig + 1 + g.int(0, SIGS - 3)) % SIGS; last = sig; items.push({ n: 24 + i, sig, big: i > 9 && !items[i - 1].big && g.chance(0.2) }); order.push(24 + i); }
  for (let i = 13; i < 158; i++) if (g.chance(0.24)) { [order[i], order[i + 1]] = [order[i + 1], order[i]]; i++; }
  const forgers = [0.42, 0.52, 0.61, 0.69, 0.77, 0.85, 0.92].map(k => ({ k: k + g.range(-0.02, 0.02), off: g.int(1, SIGS - 1), side: g.chance(0.5) ? 1 : -1 })), ferries = [0.55, 0.73, 0.89].map(k => ({ k: k + g.range(-0.02, 0.02), side: g.chance(0.5) ? 1 : -1 }));
  return { items, order, forgers, ferries };
}

/** a flat ferry that carries the data of a batch away: tap it to keep a copy */
function ferry(g, B) {
  const H = B.L.ferry.h, by = 0.6 + 0.45 * H, b = new Builder(), sh = new THREE.Shape(); /* H: a low sail never hides the ring behind it */ b.add(G.rbox(2.5, 0.3, 1.2, 0.1, 1), '#a4654a', xf(0, 0.05, 0), 'wood'); b.add(G.box(2.2, 0.06, 1), '#d9a271', xf(0, 0.22, 0), 'wood'); for (const s of [-1, 1]) { b.add(G.cone(0.34, 0.7, 5), '#a4654a', xf(s * 1.35, 0.12, 0, 0, 0, -s * 1.15), 'wood'); b.glow(G.sph(0.13, 8, 6), PAL.lamp, xf(s * 1.5, 0.75, 0), 2); b.add(G.cyl(0.03, 0.03, 0.5, 5), '#e8c788', xf(s * 1.5, 0.2, 0), 'brass'); } b.add(G.cyl(0.05, 0.08, by + 2.5 * H, 7), '#a4654a', xf(-0.45, 0.2, -0.3), 'wood');
  sh.moveTo(0, 0); sh.quadraticCurveTo(1.7, 0.5, 1.75, 1.0); sh.quadraticCurveTo(1.0, 1.6, 0.1, 2.5); sh.closePath(); b.glow(new THREE.ExtrudeGeometry(sh, { depth: 0.05, bevelEnabled: false }), (x, y) => new THREE.Color('#2f62e8').lerp(new THREE.Color('#a9c8ff'), clamp(y / 2.6)), xf(-0.38, by, -0.3, 0, 0, 0, 1, H, 1), 1.05); const o = b.build(), S = { on: false, o }; o.visible = false; g.add(o);
  const roll = new THREE.Group(), rb = new Builder(); for (const y of [0, 0.78]) rb.add(G.cyl(0.38, 0.38, 0.1, 12), '#e8c788', xf(0, y, 0), 'brass'); rb.glow(G.cyl(0.3, 0.3, 0.7, 14), PAL.sysLight, xf(0, 0.09, 0), 1.35); for (let i = 0; i < 18; i++) rb.glow(G.box(0.1, 0.06, 0.02), '#1f49c8', xf(Math.sin(i * 1.1) * 0.3, 0.16 + (i % 6) * 0.11, Math.cos(i * 1.1) * 0.3, 0, i * 1.1), 0.7); roll.add(rb.build(), glow(PAL.sys, 3.4, 0.6)); o.add(roll); o.scale.setScalar(B.L.ferry.s); const zone = B.proxy(3.2, 3.6, 2.4, 1.3); o.add(zone); const rest = () => { roll.visible = true; roll.scale.setScalar(1.25); roll.position.set(0.55, 0.28, 0.12); };
  S.come = F => { if (S.on) return; S.on = true; S.kept = false; S.side = F.side; S.x = -F.side * B.L.ferry.x; o.position.set(S.x, WATER, B.L.ferry.z); o.visible = true; rest(); g.sfx('dock'); S.h = B.press(zone, () => S.take(), 46, 1); };
  B.front = () => { const r = S.on && !S.kept && g.app.input.setRay?.(); if (!r || !r.intersectObject(zone).length) return false; S.take(); return true; }; // the ferry passes behind the flowers: a tap that shows it is for the ferry
  S.take = () => { if (S.kept) return; S.kept = true; S.h.off(); g.hit('great', { at: o, base: BASE * 1.5, word: 'kept' }); g.gift(2, [o.position.x, 2.4, o.position.z]); const y = roll.position.y; g.tween(0.5, k => { roll.position.y = y + 4 * k; roll.rotation.y = k * 9; roll.scale.setScalar(Math.max(0.01, 1.25 * (1 - k))); }, 'in').then(() => { roll.visible = false; }, () => {}); };
  g.on((dt, t) => { if (!S.on) return; S.x += S.side * dt * B.L.ferry.x * 2 / 5.2; o.position.x = S.x; o.position.y = WATER + 0.04 + Math.sin(t * 2.2) * 0.05; o.rotation.set(0, S.side > 0 ? 0 : Math.PI, Math.sin(t * 1.7) * 0.03); if (Math.random() < dt * 5) B.water.drop(S.x - S.side, B.L.ferry.z, 0.12); if (S.x * S.side > B.L.ferry.x) { S.on = false; o.visible = false; if (!S.kept) { S.h.off(); if (g.live && !S.told) { S.told = true; g.toast('left'); } } } }); return S;
}
const V = new THREE.Vector3();
let markT = null; const markTex = () => markT ||= canvasTex(128, 128, x => { x.strokeStyle = '#fff'; x.lineCap = 'round'; x.lineWidth = 7; for (let i = 0; i < 4; i++) { x.beginPath(); x.arc(64, 64, 52, i * Math.PI / 2 + 0.35, (i + 1) * Math.PI / 2 - 0.35); x.stroke(); } });

export const defi = {
  id: 'genesis', status: 'integration', gesture: 'tap', seconds: 70, medals: [1800, 4800, 7000], text,
  async setup(g) {
    const D = g.D = draw(g), lm = g.isle.landmark; calm(g); lm.drive(0.1, 0.35, 0); lm.riders(false); g.offs.push(() => lm.release()); g.env.target = Math.max(g.env.target, 0.56); g.done = 0;
    const ring = g.ring; g.ring = (at, c, o) => ring.call(g, at, c, o || { size: 2, normal: [0, 0.3, 1], dur: 0.5, width: 0.09 }); // small rings: the pond must stay readable
    const xy = g._xy; g._xy = at => { const p = xy.call(g, at), m = Math.min(130, innerWidth * 0.31); p.x = clamp(p.x, m, innerWidth - m); return p; }; // words that pop up never leave the screen
    const beat = () => g.ramp(1.2, 0.8) * (1 - 0.3 * clamp((g.combo - 6) / 26)); // a clean run makes the ballet faster, a mistake lets it breathe
    const B = g.B = new Ballet(g, { first: 24, cap: 5, fresh: FRESH, beat, list: n => D.items[n - 24], on: {
      feed: b => { g.ui.unsay('bad'); g.sfx('tick', { pitch: 2 + (b.n % 5) }); if (b.big && !g.told1) { g.told1 = true; g.toast('heavy'); } }, busy: b => { g.sfx('hover'); if (!g.told2) { g.told2 = true; g.toast('busy'); } void b; }, far: (b, n) => { g.sfx('hover'); if (!(g.time - g.told5 < 5)) { g.told5 = g.time; g.toast('far', { vars: { n } }); } },
      ripe: s => g.sfx('lamp', { pitch: s.i }), send: () => g.sfx('whoosh', { d: 0.28 }), wait: sl => { g.sfx('drop'); g.ring(B.at(sl), PAL.lock, { size: 1.5, normal: [0, 0, 1], dur: 0.5 }); },
      settle: (sl, chain, at) => { const q = sl.age < 0.45 ? 'perfect' : sl.age < 1.15 ? 'great' : 'good', c = Math.min(4, chain); g.done++; g.hit(q, { at, base: BASE * (sl.big ? 1.5 : 1) * (1 + 0.35 * c) }); if (chain >= 2) { g.ui.pop(g.t('run', { n: chain + 1 }), { kind: 'great', ...g._xy([0, B.L.rack.y - 1.9, B.L.rack.z]) }); g.act('zelie', 'joy'); } lm.drive(0.1 + 0.9 * clamp(g.done / 60), 0.35 + 0.65 * clamp(g.done / 45), 0); },
      refuse: (k, s, vars) => { if (k === 'raw') B.back(s, 0.8); /* a proof touched too early goes back a little: tapping everywhere never pays */ g.miss(k, { at: [s.x, 1.6, s.z], cost: k === 'raw' ? 1 : 2, vars }); },
    } });
    aside(g);
    const L = B.L, z = villager('#17907a', { hat: 'bun', scale: L === LAYOUT.port ? 1.5 : 1.4 }), port = L === LAYOUT.port, zp = port ? [-3.6, 0.5, -3] : L === LAYOUT.short ? [-9.9, 0.5, -1.4] : [-8.4, 0.5, 4.2]; { const b = new Builder(); b.add(G.cyl(0.95, 1.1, 0.5, 9), '#8d8cb8', null, 'stone'); b.add(G.cyl(1, 1, 0.08, 9), '#ddd6e2', xf(0, 0.48, 0), 'stone'); const o = b.build(); o.position.set(zp[0], 0, zp[2]); g.add(o); } z.position.set(zp[0], 0.56, zp[2]); z.rotation.y = 0.5; g.add(z); g.z = z;
    g.fg = forger(g, B, { taken: (n, sl) => g.miss('fake', { at: B.at(sl), vars: { n } }), gone: b => { if (g.live) g.hit('good', { at: b, base: BASE, word: 'seen' }); } }); g.fy = ferry(g, B);
    const m = g.mark = new THREE.Sprite(new THREE.SpriteMaterial({ map: markTex(), color: '#fff1c4', transparent: true, opacity: 0, depthWrite: false, depthTest: false })); m.renderOrder = 7; g.add(m);
    for (const i of [0, 1]) B.prover(i, 1.1); g.app.post?.focus?.(g.world([0, 1.5, 1]), { range: 26, blur: 0.7 }); g.offs.push(() => g.app.post?.focus?.(null));
    const box = port ? { at: [0, 1.5, 1.3], w: 9.7, h: 17.5, pitch: 0.96, fov: 38 } : L === LAYOUT.short ? /* the scene leans to the left: the messages have the right side for themselves */ { at: [2.7, 3.05, 1.7], w: 20, h: 10.8, pitch: 0.48, fov: 36 } : { at: [0, 2.05, 1.35], w: 18, h: 11.9, pitch: 0.48, fov: 38 }; await g.cam.frame(box, 1.6);
  },
  async run(g) {
    const { B, D } = g; let i = 0, wait = 0.05, full = 0, idle = { id: null, t: 0 }, acts = 0; const F = [...D.forgers], Y2 = [...D.ferries], port = B.L === LAYOUT.port;
    // the place that is about to be taken glows amber when the line fills up
    const place = mesh(G.ring(0.78, 1.02, 36).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: lum('#ffb347', 1.5), transparent: true, opacity: 0, depthWrite: false }), { cast: false, receive: false, pos: [B.L.lane.x + 3 * B.L.lane.d, WATER + 0.09, B.L.lane.z] }); g.add(place);
    const next = () => { B.arrive(D.items[D.order[i++] - 24]); g.sfx('tick', { pitch: -6 }); };
    const more = async n => { const s = B.prover(n, 1.2); g.sfx('quest'); g.ui.pop(g.t('more'), { kind: 'great', ...g._xy([B.L.S[n][0], 3, B.L.S[n][1]]) }); g.act('zelie', 'proud'); await s; };
    // keyboard and gamepad: Space hands over the batch that comes first, the arrows pick the flower in that direction, 1 to 4 as well
    const K = { ArrowLeft: 0, ArrowRight: 1, ArrowUp: 2, ArrowDown: 3, 1: 0, 2: 2, 3: 1, 4: 3, '&': 0, 'é': 2, '"': 1, "'": 3 }; if (B.L === LAYOUT.short) Object.assign(K, { 1: 2, 2: 0, 3: 1, 4: 3 });
    g.key(k => { if (k === ' ' || k === 'Enter') { const q = B.lowest(); if (q) B.give(q); return true; } const s = B.st[K[k]]; if (K[k] == null) return false; if (s) B.touch(s); return true; });
    g.on(dt => {
      if (!g.live) return; const k = g.k; wait -= dt; full = Math.max(0, full - dt);
      if (wait <= 0) { if (B.queue.length < B.cap) { next(); wait = B.o.beat() * (i < 3 ? 1.35 : [0.6, 0.62, 0.85, 1.3, 2.2][B.queue.length - 1] ?? 1) * (k > 0.88 ? 0.8 : 1); } else { /* a full line only stops the next batches: the time lost is the price */ if (!full) { full = 9; g.sfx('hover'); g.toast('full'); B.queue.forEach(b => { b.no = 1; }); } wait = 0.35; } if (g.helping) wait *= 1.5; }
      if (B.st.length === 2 && (g.done >= 6 || k > 0.3)) more(2).catch(() => {}); if (B.st.length === 3 && (g.done >= 20 || k > 0.6)) more(3).catch(() => {});
      { const n = B.queue.length, on = n > 2 && n < B.cap; place.material.opacity = damp(place.material.opacity, on ? 0.55 + 0.4 * Math.sin(g.time * (n > 3 ? 13 : 7)) : 0, 10, dt); if (on) place.position.x = damp(place.position.x, B.L.lane.x + n * B.L.lane.d, 14, dt); }
      if (F.length && k > F[0].k && !g.helping) { if (g.fg.come({ ...F[0], dur: 2.5 })) { F.shift(); if (!g.told3) { g.told3 = true; g.toast('forger'); } } } if (Y2.length && k > Y2[0].k) { g.fy.come(Y2.shift()); if (!g.told4) { g.told4 = true; g.toast('ferry'); } }
      const h = plan(); g.hint = h; if (h.id !== idle.id) idle = { id: h.id, t: 0 }; idle.t += dt; // a ring shows what to touch: always at the start, later only to someone who hesitates
      const o = h.tap?.obj, show = o && (h.in ?? 0) <= 0.05 && (acts < 5 && idle.t > 0.25 || g.helping || idle.t > 3.2) ? 1 : 0, m = g.mark; m.material.opacity = damp(m.material.opacity, show, 12, dt); if (show) { o.getWorldPosition(V); g.root.worldToLocal(V); V.y += 0.75; m.position.copy(V); m.scale.setScalar((port ? 2.3 : 2.6) * (1 + 0.1 * Math.sin(g.time * 7))); m.material.rotation = g.time * 0.8; }
      g.app.rig.leanTo = Math.min(1, g.combo / 14);
    });
    const feed0 = B.on.feed; B.on.feed = (...a) => { acts++; feed0(...a); }; const send0 = B.on.send; B.on.send = (...a) => { acts++; send0(...a); };
    /** the best thing to do now, for the ring and the hint */
    const plan = () => {
      const raw = B.st.filter(s => s.state === 'work' && s.left > 0.5).sort((a, b) => a.left - b.left)[0], bad = g.fg.on && !g.fg.out && g.fg.h ? { tap: g.fg.h } : raw ? { tap: raw.h } : { do: () => {} };
      const ripe = B.st.filter(s => s.state === 'ripe' && B.slots.has(s.hold.n)).sort((a, b) => a.hold.n - b.hold.n)[0]; if (ripe) return { tap: ripe.h, in: 0, id: 'h' + ripe.hold.n, bad };
      if (g.fy.on && !g.fy.kept && Math.abs(g.fy.x) < B.L.ferry.x * 0.7) return { tap: g.fy.h, id: 'f' + g.fy.side + i, bad: null };
      const soon = B.st.filter(s => s.state === 'work').sort((a, b) => a.left - b.left)[0]; if (soon && soon.left < 0.3) return { tap: soon.h, in: soon.left, id: 'h' + soon.job.n, bad: null };
      const q = B.lowest(); if (q && B.free_ && B.slots.has(q.n)) return { tap: q.h, id: 'b' + q.n, bad }; return { wait: true };
    };
    await g.until(() => !g.live);
  },
  async end(g) {
    const { B } = g, lm = g.isle.landmark, k = clamp(g.done / 55); g.mark.material.opacity = 0; if (g.fg.on) g.fg.leave(false); for (const s of B.st) { s.bot.eye.mood(2); s.bot.spin = 1; s.bot.hop = 1; s.want = 1; B.water.drop(s.x, s.z, 0.5); }
    // the lotus shows how far the evening went, one small lantern leaves the water for each settled batch
    g.app.post?.focus?.(null); g.act('zelie', 'joy', 'camera'); B.water.lotus(0.25 + 0.55 * k); lm.drive(0.25 + 0.75 * k, 0.45 + 0.55 * k, k * k); lm.flash(1); lm.spin(4); g.sfx('star'); B.release(Math.max(12, Math.min(90, g.done))); g.app.rig.leanTo = 0; g.cam.frame(B.L === LAYOUT.port ? { at: [0, 8.6, -6], w: 15, h: 22, pitch: 0.2, fov: 50 } : { at: [0, 8.6, -6], w: 24, h: 19, pitch: 0.12, fov: 50 }, 2).catch(() => {}); await g.wait(2.1);
  },
};
