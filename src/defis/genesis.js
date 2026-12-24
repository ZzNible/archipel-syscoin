// "Le ballet des preuves": sealed batches drift in on the pond, each prover needs time for its proof, each proof settles its own batch, in order.
import { THREE, PAL, glow, villager, mesh, G, Builder, xf, canvasTex } from '../core/kit.js';
import { clamp, damp } from '../core/noise.js';
import { Ballet, dancer, proof, lantern, SIGS, WATER, LAYOUT } from '../levels/genesis_pond.js';

const text = {
  fr: {
    _title: 'Le ballet des preuves', _rule: 'Règle le plus de lots possible, **dans l’ordre**, chacun avec sa propre preuve.', _how: 'Touche un lot pour le confier à un prouveur, puis sa preuve dès que la fleur s’ouvre.', _learn: 'Plus de prouveurs, c’est plus rapide. Mais chaque preuve est vérifiée, et chaque lot se règle à son tour.',
    raw: 'Pas encore mûre : Core refuse une preuve inachevée.', far: 'Trop en avance : le lot {n} doit passer d’abord.', fake: 'Fausse preuve : son empreinte n’est pas celle du lot {n}.', full: 'File pleine : confie vite un lot à un prouveur.', left: 'Le bac est parti. Core ne garde pas les données pour toujours.', busy: 'Tous les prouveurs travaillent. Un lot à la fois.',
    more: 'Un prouveur de plus !', kept: 'Copie gardée', seen: 'Bien vu !', run: 'Cascade ×{n}', heavy: 'Lot lourd : sa preuve prend deux fois plus de temps.', forger: 'Compare l’**empreinte** : ce prouveur-là triche.', ferry: 'Touche le bac pour garder une copie des données.',
  },
  en: {
    _title: 'Ballet of proofs', _rule: 'Settle as many batches as you can, **in order**, each with its own proof.', _how: 'Tap a batch to hand it to a prover, then tap its proof as soon as the flower opens.', _learn: 'More provers means more speed. Yet every proof is checked, and every batch waits its turn to settle.',
    raw: 'Not ripe yet: Core refuses an unfinished proof.', far: 'Too far ahead: batch {n} has to go first.', fake: 'Forged proof: this is not the fingerprint of batch {n}.', full: 'Queue full: hand a batch to a prover, quickly.', left: 'The ferry has left. Core does not keep data forever.', busy: 'Every prover is busy. One batch at a time.',
    more: 'One more prover!', kept: 'Copy kept', seen: 'Well spotted!', run: 'Cascade ×{n}', heavy: 'Heavy batch: its proof takes twice as long.', forger: 'Compare the **fingerprint**: this prover is cheating.', ferry: 'Tap the ferry to keep a copy of the data.',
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

/** the forger: comes with a proof on a string, tempting and wrong */
function forger(g, B) {
  const b = dancer(true), S = { b, on: false, p: null, t: 0 }; b.scale.setScalar(0.62); b.visible = false; g.add(b); b.eye.mood(3); const line = mesh(G.cyl(0.02, 0.02, 1, 4), new THREE.MeshBasicMaterial({ color: '#c98a6a' }), { cast: false }); g.add(line); line.visible = false; const zone = B.proxy(2, 3.2, 2, 0); g.add(zone);
  S.come = (F, dur) => {
    const n = B.next, sl = B.slots.get(n); if (!sl || S.on) return false; const s = B.st.filter(q => q.state === 'work').sort((a, c) => c.left - a.left)[0] || B.st[B.st.length > 2 ? 2 : 0]; if (!s) return false; S.on = true; S.t = 0; S.dur = dur; S.n = n; S.s = s; S.out = 0; S.side = F.side; S.p = proof(n, (sl.sig + F.off) % SIGS, true); S.p.scale.setScalar(0.01); g.add(S.p); b.visible = line.visible = true; S.from = [s.x + F.side * 7, 9, s.z - 4]; b.position.set(...S.from); g.sfx('alarm'); S.h = B.press(zone, () => S.take(), 44); return true;
  };
  S.take = () => { if (S.out || S.t < 0.35) return; const p = S.p, sl = B.slots.get(S.n)?.state === 'empty' ? B.slots.get(S.n) : [...B.slots.values()].find(q => q.n === B.next) || B.slots.values().next().value; S.p = null; S.leave(true); g.sfx('whoosh', { d: 0.3 }); B.launch(p, sl, () => { B.break(p, sl); g.miss('fake', { at: B.at(sl), vars: { n: S.n } }); }); };
  S.leave = happy => { if (S.out) return; S.out = 1; S.t = 0; S.h?.off(); S.h = null; line.visible = false; b.eye.mood(happy ? 2 : 3); if (S.p) { g.burst(S.p, [PAL.bad, '#8a5a6a'], 14, { speed: 3, life: 0.6 }); S.p.removeFromParent(); S.p.free(); S.p = null; } };
  g.on((dt, t) => {
    if (!S.on) return; S.t += dt; b.eye.step(dt, t); const s = S.s, tx = s.x + S.side * 0.9, ty = B.L.ry + 0.95, tz = s.z + B.L.rz + 0.9;
    if (S.out) { b.position.x += S.side * dt * (4 + S.t * 14); b.position.y += dt * (3 + S.t * 10); b.body.rotation.z += dt * 5; if (S.t > 0.9) { S.on = false; b.visible = false; } return; }
    const k = Math.min(1, S.t / 0.55), e = 1 - Math.pow(1 - k, 3); b.position.set(S.from[0] + (tx - S.from[0]) * e, S.from[1] + (ty - S.from[1]) * e + Math.sin(t * 5) * 0.12, S.from[2] + (tz - S.from[2]) * e); b.body.rotation.set(0.25, Math.sin(t * 3) * 0.25, Math.sin(t * 6) * 0.13);
    const p = S.p; p.scale.setScalar(damp(p.scale.x, 1.05 * B.L.k, 9, dt)); p.position.set(b.position.x - S.side * 0.75 + Math.sin(t * 4.4) * 0.16, b.position.y - 1.35 + Math.abs(Math.sin(t * 4.4)) * 0.05, b.position.z + 0.75); p.inner.quaternion.copy(B.faceQ); p.cut.rotation.z = Math.sin(t * 17) * 0.12; p.halo.material.opacity = 0.3 + 0.18 * Math.sin(t * 13) * Math.sin(t * 7.3); zone.position.copy(p.position);
    line.position.copy(p.position); line.position.y += 0.6; const up = V.set(b.position.x - S.side * 0.3, b.position.y - 0.35, b.position.z + 0.4).sub(line.position); line.scale.set(1, up.length(), 1); line.quaternion.setFromUnitVectors(Y, up.normalize());
    if (S.t > S.dur || B.next > S.n) { S.leave(false); if (g.live) { g.hit('good', { at: b, base: BASE, word: 'seen' }); } }
  });
  return S;
}

/** a flat ferry that carries the data of a batch away: tap it to keep a copy */
function ferry(g, B) {
  const b = new Builder(); b.add(G.rbox(2.3, 0.3, 1.2, 0.1, 1), '#8a5a44', xf(0, 0.05, 0), 'wood'); b.add(G.box(2.1, 0.06, 1), '#c08a5c', xf(0, 0.22, 0), 'wood'); for (const s of [-1, 1]) b.add(G.cyl(0.05, 0.06, 1.3, 6), '#7a4b3c', xf(s * 0.95, 0.2, -0.35), 'wood'); b.add(G.box(2.1, 0.06, 0.9), '#3f63c9', xf(0, 1.52, -0.05, 0.12), 'cloth'); const o = b.build(), S = { on: false, o }; o.visible = false; g.add(o);
  const roll = new THREE.Group(), rb = new Builder(); rb.add(G.cyl(0.36, 0.36, 0.09, 12), '#e8c788', xf(0, 0, 0), 'brass'); rb.add(G.cyl(0.36, 0.36, 0.09, 12), '#e8c788', xf(0, 0.78, 0), 'brass'); rb.glow(G.cyl(0.29, 0.29, 0.7, 14), PAL.sysLight, xf(0, 0.09, 0), 1.25); for (let i = 0; i < 18; i++) rb.glow(G.box(0.1, 0.06, 0.02), '#1f49c8', xf(Math.sin(i * 1.1) * 0.29, 0.16 + (i % 6) * 0.11, Math.cos(i * 1.1) * 0.29, 0, i * 1.1), 0.7); roll.add(rb.build(), glow(PAL.sys, 2.6, 0.5)); roll.position.set(0, 0.26, 0.05); o.add(roll); o.scale.setScalar(B.L === LAYOUT.port ? 0.85 : 1.05); const zone = B.proxy(2.6, 2.6, 2, 0.8); o.add(zone);
  S.come = F => { if (S.on) return; S.on = true; S.kept = false; S.side = F.side; S.x = -F.side * B.L.ferry.x; o.position.set(S.x, WATER, B.L.ferry.z); o.visible = true; roll.visible = true; roll.position.set(0, 0.26, 0.05); g.sfx('dock'); S.h = B.press(zone, () => S.take(), 46); };
  S.take = () => { if (S.kept) return; S.kept = true; S.h.off(); g.hit('great', { at: o, base: BASE * 1.5, word: 'kept' }); g.gift(2, [o.position.x, 2.4, o.position.z]); const y = roll.position.y; g.tween(0.5, k => { roll.position.y = y + 4 * k; roll.rotation.y = k * 9; roll.scale.setScalar(Math.max(0.01, 1 - k)); }, 'in').then(() => { roll.visible = false; roll.scale.setScalar(1); }, () => {}); };
  g.on((dt, t) => { if (!S.on) return; S.x += S.side * dt * B.L.ferry.x * 2 / 5.2; o.position.x = S.x; o.position.y = WATER + 0.04 + Math.sin(t * 2.2) * 0.05; o.rotation.set(0, S.side > 0 ? 0 : Math.PI, Math.sin(t * 1.7) * 0.03); if (Math.random() < dt * 5) B.water.drop(S.x - S.side, B.L.ferry.z, 0.12); if (S.x * S.side > B.L.ferry.x) { S.on = false; o.visible = false; if (!S.kept) { S.h.off(); if (g.live && !S.told) { S.told = true; g.toast('left'); } } } }); return S;
}
const V = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0);
let markT = null; const markTex = () => markT ||= canvasTex(128, 128, x => { x.strokeStyle = '#fff'; x.lineCap = 'round'; x.lineWidth = 7; for (let i = 0; i < 4; i++) { x.beginPath(); x.arc(64, 64, 52, i * Math.PI / 2 + 0.35, (i + 1) * Math.PI / 2 - 0.35); x.stroke(); } });

export const defi = {
  id: 'genesis', status: 'integration', seconds: 70, medals: [2500, 6000, 10000], text,
  async setup(g) {
    const D = g.D = draw(g), lm = g.isle.landmark; lm.drive(0.1, 0.35, 0); lm.riders(true); g.offs.push(() => lm.release()); g.env.target = Math.max(g.env.target, 0.56); g.done = 0;
    const beat = () => g.ramp(1.2, 0.8);
    const B = g.B = new Ballet(g, { first: 24, cap: 5, fresh: FRESH, beat, list: n => D.items[n - 24], on: {
      feed: b => { g.sfx('tick', { pitch: 2 + (b.n % 5) }); if (b.big && !g.told1) { g.told1 = true; g.toast('heavy'); } }, busy: b => { g.sfx('hover'); if (!g.told2) { g.told2 = true; g.toast('busy'); } void b; },
      ripe: s => g.sfx('lamp', { pitch: s.i }), send: () => g.sfx('whoosh', { d: 0.28 }), wait: sl => { g.sfx('drop'); g.ring(B.at(sl), PAL.lock, { size: 1.5, normal: [0, 0, 1], dur: 0.5 }); },
      settle: (sl, chain, at) => { const q = sl.age < 0.45 ? 'perfect' : sl.age < 1.15 ? 'great' : 'good', c = Math.min(4, chain); g.done++; g.hit(q, { at, base: BASE * (sl.big ? 1.5 : 1) * (1 + 0.35 * c) }); if (chain >= 2) { g.ui.pop(g.t('run', { n: chain + 1 }), { kind: 'great', ...g._xy([0, B.L.rack.y - 1.9, B.L.rack.z]) }); g.act('zelie', 'joy'); } lm.drive(0.1 + 0.9 * clamp(g.done / 60), 0.35 + 0.65 * clamp(g.done / 45), clamp(g.done / 60 - 0.3)); },
      refuse: (k, s, vars) => g.miss(k, { at: [s.x, 1.6, s.z], cost: k === 'raw' ? 1 : 2, vars }),
    } });
    const L = B.L, z = villager('#17907a', { hat: 'bun', scale: L === LAYOUT.port ? 1.15 : 1.4 }), port = L === LAYOUT.port, zp = port ? [-4.1, 0.5, -3.4] : L === LAYOUT.short ? [-9.9, 0.5, -1.4] : [-8.4, 0.5, 4.2]; { const b = new Builder(); b.add(G.cyl(0.95, 1.1, 0.5, 9), '#8d8cb8', null, 'stone'); b.add(G.cyl(1, 1, 0.08, 9), '#ddd6e2', xf(0, 0.48, 0), 'stone'); const o = b.build(); o.position.set(zp[0], 0, zp[2]); g.add(o); } z.position.set(zp[0], 0.56, zp[2]); z.rotation.y = 0.5; g.add(z); g.z = z;
    g.fg = forger(g, B); g.fy = ferry(g, B);
    const m = g.mark = new THREE.Sprite(new THREE.SpriteMaterial({ map: markTex(), color: '#fff1c4', transparent: true, opacity: 0, depthWrite: false, depthTest: false })); m.renderOrder = 7; g.add(m);
    for (const i of [0, 1]) B.prover(i, 1.1); g.app.post?.focus?.(g.world([0, 1.5, 1]), { range: 26, blur: 0.7 }); g.offs.push(() => g.app.post?.focus?.(null));
    const box = port ? { at: [0, 1.6, 2.0], w: 9.9, h: 17.5, pitch: 0.74, fov: 38 } : L === LAYOUT.short ? { at: [0, 1.7, 1.6], w: 20, h: 9.6, pitch: 0.46, fov: 36 } : { at: [0, 1.75, 1.35], w: 18.5, h: 12.2, pitch: 0.5, fov: 38 }; await g.cam.frame(box, 1.6);
  },
  async run(g) {
    const { B, D } = g; let i = 0, wait = 0.05, full = 0, idle = 0, acts = 0; const F = [...D.forgers], Y2 = [...D.ferries], port = B.L === LAYOUT.port;
    const next = () => { B.arrive(D.items[D.order[i++] - 24]); g.sfx('tick', { pitch: -6 }); };
    const more = async n => { const s = B.prover(n, 1.2); g.sfx('quest'); g.ui.pop(g.t('more'), { kind: 'great', ...g._xy([B.L.S[n][0], 3, B.L.S[n][1]]) }); g.act('zelie', 'proud'); await s; };
    // keyboard and gamepad: Space hands over the batch that comes first, the arrows pick the flower in that direction, 1 to 4 as well
    const K = { ArrowLeft: 0, ArrowRight: 1, ArrowUp: 2, ArrowDown: 3, 1: 0, 2: 2, 3: 1, 4: 3, '&': 0, 'é': 2, '"': 1, "'": 3 }; if (B.L === LAYOUT.short) Object.assign(K, { 1: 2, 2: 0, 3: 1, 4: 3 });
    g.key(k => { if (k === ' ' || k === 'Enter') { const q = B.lowest(); if (q) B.give(q); return true; } const s = B.st[K[k]]; if (K[k] == null) return false; if (s) B.touch(s); return true; });
    g.on(dt => {
      if (!g.live) return; const k = g.k; wait -= dt; full = Math.max(0, full - dt);
      if (wait <= 0) { if (B.queue.length < B.cap) { next(); wait = B.o.beat() * (i < 3 ? 1.35 : B.queue.length <= 1 ? 0.62 : 1) * (k > 0.88 ? 0.8 : 1); } else if (!full) { full = 5; wait = 1.2; g.miss('full', { at: [B.L.lane.x + 3.6 * B.L.lane.d, 1.6, B.L.lane.z], cost: 2 }); B.queue.forEach(b => { b.no = 1; }); } else wait = 0.4; }
      if (B.st.length === 2 && (g.done >= 6 || k > 0.3)) more(2).catch(() => {}); if (B.st.length === 3 && (g.done >= 20 || k > 0.6)) more(3).catch(() => {});
      if (F.length && k > F[0].k) { if (g.fg.come(F[0], 2.5)) { F.shift(); if (!g.told3) { g.told3 = true; g.toast('forger'); } } } if (Y2.length && k > Y2[0].k) { g.fy.come(Y2.shift()); if (!g.told4) { g.told4 = true; g.toast('ferry'); } }
      const h = plan(); g.hint = h; if (h.id !== idle.id) idle = { id: h.id, t: 0 }; idle.t += dt; // a ring shows what to touch: always at the start, later only to someone who hesitates
      const o = h.tap?.obj, show = o && (h.in ?? 0) <= 0.05 && (acts < 5 && idle.t > 0.25 || idle.t > 3.2) ? 1 : 0, m = g.mark; m.material.opacity = damp(m.material.opacity, show, 12, dt); if (show) { o.getWorldPosition(V); g.root.worldToLocal(V); V.y += 0.75; m.position.copy(V); m.scale.setScalar((port ? 2.3 : 2.6) * (1 + 0.1 * Math.sin(g.time * 7))); m.material.rotation = g.time * 0.8; }
      g.app.rig.leanTo = Math.min(1, g.combo / 14);
    });
    const feed0 = B.on.feed; B.on.feed = (...a) => { acts++; feed0(...a); }; const send0 = B.on.send; B.on.send = (...a) => { acts++; send0(...a); };
    /** the best thing to do now, for the ring, the hint and the robot */
    const plan = () => {
      const raw = B.st.filter(s => s.state === 'work' && s.left > 0.5).sort((a, b) => a.left - b.left)[0], bad = g.fg.on && !g.fg.out && g.fg.h ? { tap: g.fg.h } : raw ? { tap: raw.h } : null;
      const ripe = B.st.filter(s => s.state === 'ripe' && B.slots.has(s.hold.n)).sort((a, b) => a.hold.n - b.hold.n)[0]; if (ripe) return { tap: ripe.h, in: 0, id: 'h' + ripe.hold.n, bad };
      if (g.fy.on && !g.fy.kept && Math.abs(g.fy.x) < B.L.ferry.x * 0.7) return { tap: g.fy.h, id: 'f' + g.fy.side + i, bad: null };
      const soon = B.st.filter(s => s.state === 'work').sort((a, b) => a.left - b.left)[0]; if (soon && soon.left < 0.3) return { tap: soon.h, in: soon.left, id: 'h' + soon.job.n, bad: null };
      const q = B.lowest(); if (q && B.free_ && B.slots.has(q.n)) return { tap: q.h, id: 'b' + q.n, bad }; return { wait: true };
    };
    await g.until(() => !g.live);
  },
  async end(g) {
    const { B } = g; g.mark.material.opacity = 0; if (g.fg.on) g.fg.leave(false); for (const s of B.st) { s.bot.eye.mood(2); s.bot.spin = 1; s.bot.hop = 1; s.want = 1; B.water.drop(s.x, s.z, 0.5); } g.act('zelie', 'joy', 'camera'); g.isle.landmark.flash(0.9); g.isle.landmark.spin(4); await g.wait(1.1);
  },
};
