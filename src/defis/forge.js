// "Une frappe, deux mondes": a needle swings over a dial with two targets. One blow, one hash, two judges.
import { THREE, PAL, block, glow } from '../core/kit.js';
import { clamp, damp } from '../core/noise.js';
import { crew } from '../levels/forge_set.js';
import { emitter } from '../levels/_props.js';
import { AN, V3, Hammer, hiss, platePair } from '../levels/forge_strike.js';

const text = {
  fr: {
    _title: 'Une frappe, deux mondes', _rule: 'Forge un maximum de [[block|blocs]] : un seul coup peut servir Syscoin **et** Bitcoin.',
    _how: 'Clique, ou tape Espace, quand l’aiguille passe dans le **bleu**, la [[target|cible]] de Syscoin. Au cœur **orange**, le coup compte aussi pour [[bitcoin|Bitcoin]].', _how_touch: 'Touche l’écran quand l’aiguille passe dans le **bleu**, la [[target|cible]] de Syscoin. Au cœur **orange**, le coup compte aussi pour [[bitcoin|Bitcoin]].',
    _learn: 'Le même coup, deux [[target|cibles]] : celle de Bitcoin est bien plus étroite. Dans une vraie mine, le hasard tient le marteau, et Syscoin réajuste sa cible tous les 144 blocs. Ici, tous les 8.',
    high: 'Au-dessus des deux cibles : travail perdu.', notag: 'Sans étiquette sys, Syscoin refuse ce bloc.', stale: 'Trop tard : un autre bloc est arrivé avant.', end: 'Le même coup, deux cibles : celle de **Bitcoin** est bien plus étroite.',
    both: 'Deux mondes !', tagtip: 'Pose l’étiquette', tagkey: 'Pose l’étiquette (clic ou ←)', harder: 'Trop facile : la cible rétrécit', easier: 'Trop dur : la cible s’élargit', aside: 'Le cœur orange se décale', crowd: 'Des mineurs arrivent : tout s’accélère', drift: 'Le cadran glisse, suis-le', slow: 'Attends que l’aiguille entre dans le **bleu**', sys: 'Syscoin', btc: 'Bitcoin', fire: 'Forge en feu !',
  },
  en: {
    _title: 'One strike, two worlds', _rule: 'Forge as many [[block|blocks]] as you can: a single blow can serve Syscoin **and** Bitcoin.',
    _how: 'Click, or press Space, when the needle crosses the **blue**, the [[target|target]] of Syscoin. In the **orange** heart, the blow counts for [[bitcoin|Bitcoin]] too.', _how_touch: 'Tap the screen when the needle crosses the **blue**, the [[target|target]] of Syscoin. In the **orange** heart, the blow counts for [[bitcoin|Bitcoin]] too.',
    _learn: 'The same blow, two [[target|targets]]: Bitcoin’s is far narrower. In a real mine, chance holds the hammer, and Syscoin adjusts its target every 144 blocks. Here, every 8.',
    high: 'Above both targets: the work is lost.', notag: 'Without its sys tag, Syscoin refuses this block.', stale: 'Too late: another block got there first.', end: 'The same blow, two targets: **Bitcoin’s** is far narrower.',
    both: 'Two worlds!', tagtip: 'Put the tag on', tagkey: 'Put the tag on (click or ←)', harder: 'Too easy: the target shrinks', easier: 'Too hard: the target widens', aside: 'The orange heart moves aside', crowd: 'More miners join in: everything speeds up', drift: 'The dial is sliding, follow it', slow: 'Wait until the needle is in the **blue**', sys: 'Syscoin', btc: 'Bitcoin', fire: 'The forge is on fire!',
  },
};
const PI = Math.PI, SWING = 1.2, WORK = '#ffcf8a', D2R = PI / 180;
/** how the game grows: seconds for one swing, half widths of the wide target. HEART: share of it that the orange heart takes, wide at first; ASIDE: when it leaves the middle, in seconds; EDGE: how far it goes. Late in the game a steady hand wins as much with the blue alone, gold asks for the heart */
const PACE = [[0, 1.62], [0.12, 1.45], [0.4, 1.2], [0.75, 1.02], [1, 0.84]], WIDE = 25 * D2R, NARROW = 15 * D2R, HEART = [0.3, 0.17], ASIDE = 15, EDGE = 0.83, WORTH = 140;
const at = (T, k) => { let i = 1; while (i < T.length - 1 && k > T[i][0]) i++; const [a, b] = [T[i - 1], T[i]], u = clamp((k - a[0]) / (b[0] - a[0])); return a[1] + (b[1] - a[1]) * u; };

export const defi = {
  id: 'forge', status: 'mainnet', seconds: 70, gesture: 'tap', medals: [7000, 17500, 32000], text,
  async setup(g) {
    const lm = g.lm = g.isle.landmark, port = g.portrait; lm.reset(); g.offs.push(() => lm.reset()); const D = lm.dial, ring = g.ring.bind(g); g.ring = (at, c, o = { size: 2, dur: 0.26 }) => ring(at, c, o); // blows follow each other: short rings only
     g.H = new Hammer(g, lm); g.H.heat = 0.15;
    if (port) { lm.gates([-3.5, 0, -3.4, 0.35], [3.5, 0, -3.4, -0.35], 0.72); lm.route([[-3.35, 8.3, 0.6], [-3.5, 9.9, -0.6], [-3.3, 12.5, -3], [-3.6, 17, -7], [-5, 22, -12]], [[3.35, 8.3, 0.6], [3.5, 9.9, -0.6], [3.3, 12.5, -3], [3.6, 17, -7], [5, 22, -12]]); } else lm.route([[-7.1, 6.9, 1.2], [-8.6, 7.7, 0.6], [-11.4, 10, -2], [-14.4, 15, -7], [-13, 21, -13]], [[7.1, 6.9, 1.2], [8.6, 7.7, 0.6], [11.4, 10, -2], [14.4, 15, -7], [13, 21, -13]]); lm.cS.fill(4, 0.55); lm.cB.fill(4, 0.55); lm.gS.setOpen(0.6); lm.gB.setOpen(0.6);
    g.crew = crew(g, { ferro: port ? [-3.05, 0, 3.3, 0.6] : [-5.0, 0, 3.4, 0.7], mate: null }); g.H.smith(g.crew.ferro, true); if (g.app.quality !== 'low') { emitter(g, V3(0, 1.6, -8.6), '#ffb14a', { rate: 9, spread: 3.2, v: [0, 2, 0.8], life: 2.2, size: 0.15 }); for (const s of [-1, 1]) emitter(g, V3(s * 9.1, 20.4, -11.2), '#ff9a4a', { rate: 5, spread: 0.6, v: [0.5, 2.6, 0], life: 2.4, size: 0.26 }); } D.c = 0; D.s = WIDE; D.b = WIDE * HEART[0]; D.e = D.help = 0; g.messages('low'); D.n = -SWING; D.light(1);
    // nine lanterns are enough for the whole game: they come back to the queue
    g.pool = []; const plate = platePair(); for (let i = 0; i < 9; i++) { const B = block(WORK, 1, { logo: false }), p = new THREE.Group(); p.add(plate[0].clone(), plate[1].clone()); p.position.z = 0.56; B.add(p); B.plate = p; B.visible = false; g.add(B); g.pool.push(B); }
    g.frame = port ? { at: [0, 5.15, 0], w: 8.5, h: 13.4, yaw: 0, pitch: 0.05 } : { at: [0, 4.75, 0], w: 16, h: 8.6, yaw: 0, pitch: 0.05, fov: 42 }; await g.cam.frame(g.frame, 1.3);
  },
  async run(g) {
    const { lm, H, portrait: port } = g, D = lm.dial, SZ = 1.22, table = V3(AN.x, AN.top + SZ / 2, AN.z), low = !port && innerHeight < 480;
    // the draw: everything that depends on chance is decided now, so that two friends get the same game
    const luck = Array.from({ length: 160 }, () => g.rand()), centre = Array.from({ length: 24 }, (_, i) => (i % 2 ? 1 : -1) * g.range(0.7, 1)), side0 = g.chance(0.5) ? 1 : -1; let bare = 0;
    const POP = innerHeight * 0.72, queue = [], spot = i => port ? V3(1.55 + i * 1.02, 0.55 + i * 0.03, 2.9 - i * 0.55) : V3((low ? 5.3 : 3.4) + i * 1.28, 0.62, 2.5 - i * 0.12), QN = port ? 2 : 3; let made = 0, cur = null, crossings = 0;
    // who is next
    const make = () => { const B = g.pool.find(b => !b.visible) || g.pool[0], n = made++, k = clamp((g.elapsed + 3) / g.total); B.untag = k > 0.2 && (bare === 0 || luck[n] < 0.16 + 0.14 * k) && !queue.at(-1)?.untag; if (B.untag) bare++; B.visible = true; B.setColor(WORK); B.setGlow(0.45); B.rotation.set(0, 0, 0); B.plate.visible = true; B.plate.children[0].visible = !B.untag; B.plate.children[1].visible = B.untag; B.n = n; queue.push(B); return B; };
    const settle = first => queue.forEach((B, i) => { const p = spot(i); if (i === queue.length - 1 && !first) { B.position.copy(p).add(V3(1.4, 0, -0.4)); B.scale.setScalar(0.01); } g.move(B, p, 0.2, { hop: 0.35, scale: port ? 0.72 : 0.86 }).catch(() => {}); });
    for (let i = 0; i < QN; i++) { const B = make(); B.position.copy(spot(i)); B.scale.setScalar(0.01); } settle(true);
    // the missing tag floats beside the lantern
    const tg = platePair()[0]; tg.scale.setScalar(1.9); const chip = new THREE.Group(), halo = glow(PAL.sysLight, 2.2, 0.5); chip.add(tg, halo); chip.position.set(port ? -1.85 : -2.9, 2.35, 1.5); chip.visible = false; g.add(chip); const tap = g.item(chip, { tol: port ? 74 : 84, onDown: () => putTag() }); tap.enabled = false;
    const say = (k, kind) => { g.ui.toast(g.t(k), kind); }, tip = g.tag(chip, g.t(g.app.touch ? 'tagtip' : 'tagkey'), { cls: 'sys', dy: port ? -0.85 : -0.95 }), tags = [[lm.cS, 'sys', -1], [lm.cB, 'btc', 1]].map(([c, k, s]) => { const p = c.dock(); return g.tag(V3(port ? s * 3.1 : s * 7.0, port ? 7.15 : p.y - 0.95, p.z + 0.4), '0', { cls: `num ${k}` }); }), n = { sys: 0, btc: 0 }, count = () => { tags[0].set(`${g.t('sys')} ${n.sys}`); tags[1].set(`${g.t('btc')} ${n.btc}`); }; count();
    const bring = () => { cur = queue.shift(); const B = cur; make(); settle(); B.live = false; crossings = 0; g.move(B, table, 0.2, { hop: 1.1, scale: SZ }).then(() => { if (cur !== B || B.live) return; ready(B); }).catch(() => {}); };
    const ready = B => { B.live = true; B.position.copy(table); B.scale.setScalar(SZ); H.lay(B, SZ); g.sfx('drop'); if (B.untag) { g.fresh(); chip.visible = true; tap.enabled = true; chip.scale.setScalar(0.01); g.pop(chip, 1, 0.22).catch(() => {}); tip.show(shown++ < 4); } }; let shown = 0;
    const putTag = () => { const B = cur; if (!g.live || !B?.live || !B.untag) return; B.untag = false; tap.enabled = false; chip.visible = false; B.plate.children[0].visible = true; B.plate.children[1].visible = false; B.setGlow(0.6); g.sfx('lock'); g.burst(B, PAL.sysLight, 22, { speed: 3 }); g.points += Math.round(5 * g.mult) * 10; g._show(); H.q = 0.86; lock = null; };
    /** the lantern leaves the anvil by one of the two sides */
    const fly = (B, s, net) => { const c = net === 'sys' ? lm.cS : lm.cB, q = c.dock(), a = B.position.clone(), m = V3((a.x + q.x) / 2 + s * 0.8, Math.max(a.y, q.y) + (port ? 0.6 : 1.4), 2.2), v = V3(0, 0, 0), sc = B.scale.x; B.setColor(net === 'sys' ? PAL.sys : PAL.btc); B.setGlow(1.25); B.plate.visible = false; g.tween(0.46, k => { const u = 1 - k; v.set(u * u * a.x + 2 * u * k * m.x + k * k * q.x, u * u * a.y + 2 * u * k * m.y + k * k * q.y, u * u * a.z + 2 * u * k * m.z + k * k * q.z); B.position.copy(v); B.rotation.z = -s * k * 4.2; B.scale.setScalar(sc + (0.8 - sc) * k); if (Math.random() < 0.6) g.fx.emit(g.world(v), net === 'sys' ? PAL.sysLight : PAL.btcLight, { v: [0, 0.4, 0], life: 0.45, size: 0.3, k: 1.6 }); }, 'inout').then(() => { B.visible = false; c.push(1); n[net]++; count(); tags[net === 'sys' ? 0 : 1].cls(`num ${net}`); g.burst(q, net === 'sys' ? PAL.sysLight : PAL.btcLight, 14, { speed: 3 }); }).catch(() => {}); };
    const lose = B => { B.setColor('#5d5876'); B.setGlow(0.02); hiss(g, 0.45, 0.06); const s = B.n % 2 ? 1 : -1, a = B.position.clone(), sc = B.scale.x; for (let i = 0; i < 5; i++) g.fx.emit(g.world(a), '#d9ccd8', { v: [(Math.random() - 0.5) * 2, 1.4, 0.8], life: 0.9, size: 0.9, k: 0.7, kind: 4, add: 0, grow: 1.6, drag: 1.4 }); g.tween(0.6, (k, r) => { B.position.set(a.x + s * 2.4 * r, a.y + 2.6 * r - 7.2 * r * r, a.z + 2.6 * r); B.rotation.set(r * 5, 0, -s * r * 6); B.scale.setScalar(sc * (1 - 0.35 * r)); }, 'linear').then(() => { B.visible = false; }).catch(() => {}); };

    // the needle and the zone
    let ph = -PI / 2, P = PACE[0][1], since = 0, blocks = 0, scale = 1, c0 = 0, c1 = 0, turn = 0, crowd = 0, step = 0, lock = null, cool = 0, wasIn = false, late = 0, lit = false, zone = 0, e0 = 0, e1 = 0, eside = side0, apart = false;
    const ang = p => Math.sin(p) * SWING, half = () => (WIDE + (NARROW - WIDE) * clamp(g.k * 1.15)) * scale;
    /** what was under the needle when the finger came down (2 heart, 1 blue, 0 nothing), and at which angle? Screens and fingers are late by a few hundredths of a second: the blue forgives a lot, the heart very little */
    const read = () => { let q = 0, a = D.n, best = 9; for (let i = 0; i <= 11; i++) { const t = 0.01 - 0.005 * i, x = ang(ph + PI / P * t), h = Math.abs(x - D.c - D.e), z = h <= D.b && t < 0.001 && t > -0.021 ? 2 : Math.abs(x - D.c) <= D.s ? 1 : 0; if (z > q || z === q && h < best) { q = z; best = h; a = x; } } return [q, a]; };
    const strike = () => {
      const B = cur; if (!B?.live || cool > 0) return; const [q, a] = read(); cool = 0.12; g.fresh(); B.live = false; lock = null; const p = V3(AN.x, AN.top + 1.7, AN.z + 1), bareNow = B.untag; tap.enabled = false; chip.visible = false; D.mark(a, bareNow ? 0 : q);
      if (H.on === B) H.on = null; const good = q && !bareNow, power = good ? (q === 2 ? 2.1 : 1.1) + H.heat * 0.4 : 0.6;
      H.lay(B, SZ); H.strike({ power, wind: 0, lean: true, fall: 0.045, hold: 0.05, rise: 0.24, color: q === 2 ? '#ffe9b8' : q ? '#a9c4ff' : '#b8b0c8' }).then(() => { H.on = null; if (!good) return lose(B); D.wave(q === 2 ? PAL.btcLight : PAL.sys, q === 2 ? 1.2 : 0.6); fly(B, -1, 'sys'); if (q === 2) { const T = g.pool.find(b => !b.visible); if (T) { T.visible = true; T.position.copy(table); T.scale.setScalar(SZ); T.rotation.set(0, 0, 0); fly(T, 1, 'btc'); } } }).catch(() => {});
      if (good) { blocks++; g.hit(q === 2 ? 'perfect' : 'good', { at: p, base: q === 2 ? WORTH : 100, word: q === 2 && g.perfects === 0 ? 'both' : null }); if (g.mult >= 3 && !lit) { lit = true; g.ui.pop(g.t('fire'), { kind: 'perfect', x: innerWidth / 2, y: innerHeight * 0.3 }); g.sfx('burst'); g.act(null, 'joy'); } else if (g.combo % 8 === 0) g.act(null, 'joy'); } else { g.miss(bareNow ? 'notag' : 'high', { at: p, cost: bareNow ? 2 : 3 }); lit = false; if (g.row === 3 && !bareNow) g.ui.toast(g.t('slow')); }
      bring(); if (good && blocks >= 8) adjust();
    };
    /** the network measures how long the last blocks took, then moves the target by a factor kept between 0.8 and 1.25 */
    const adjust = () => { const f = clamp(since / (8 * 1.55), 0.8, 1.25), o = scale; scale = clamp(scale * f, 0.82, 1.12); blocks = 0; since = 0; step++; c0 = D.c; c1 = g.k > 0.18 ? centre[step % 24] * side0 * (0.22 + 0.5 * g.k) : 0; /* a zone that is not in the middle gives an uneven beat: short, then long */ if (apart) aside(-eside); turn = 0; g.ui.pop(g.t(scale < o || scale === 0.82 ? 'harder' : 'easier'), { kind: 'great', x: innerWidth / 2, y: POP }); g.sfx('lock'); D.wave('#ffffff', 0.7); lock = null; };
    /** the heart goes to one edge of the blue: aiming at it may cost both worlds */
    const aside = s => { eside = s; e0 = D.e / D.s; e1 = s * EDGE; turn = 0; };
    g.gesture(d => { if (d === 'tap') strike(); else if (cur?.untag) putTag(); });
    bring(); let said = 0; const N0 = Math.sign(ang(ph)); let side = N0;
    g.on((dt, t) => {
      if (chip.visible) { chip.rotation.y = Math.sin(t * 2.4) * 0.25; chip.position.y = 2.35 + Math.sin(t * 3) * 0.07; halo.material.opacity = 0.35 + 0.2 * Math.sin(t * 6); } H.heat = damp(H.heat, g.live ? 0.15 + (g.mult - 1) * 0.44 : 0.4, 3, dt); if (!g.live || g.paused) return;
      cool -= dt; since += dt; const k = g.k; if (!crowd && k > 0.45) { crowd = 1; say('crowd'); g.act(null, 'joy'); lm.pump(0.5); } if (crowd === 1 && k > 0.62) { crowd = 2; adjust(); } if (!said && k > 0.72) { said = 1; say('drift'); } if (!apart && g.elapsed > ASIDE) { apart = true; c0 = c1 = D.c; aside(side0); g.ui.pop(g.t('aside'), { kind: 'great', x: innerWidth / 2, y: POP }); g.sfx('lock'); }
      D.help = g.helping ? 1 : 0; const want = at(PACE, k) * (crowd === 1 ? 0.86 : 1) / (g.helping ? 0.6 : 1); /* three misses in a row: a slower needle, the blue lights up */ P = damp(P, want, g.helping ? 6 : 1.5, dt); ph += PI / P * dt; if (ph > PI * 4) ph -= PI * 2; const o = D.n; D.n = ang(ph); D.v = (D.n - o) / Math.max(dt, 1e-3);
      turn = Math.min(1, turn + dt / 0.7); const ez = turn * turn * (3 - 2 * turn), sway = k > 0.72 ? Math.sin((k - 0.72) * g.total * 1.05) * 0.2 * clamp((k - 0.72) * 12) : 0; D.c = c0 + (c1 - c0) * ez; if (turn >= 1) c0 = c1; D.c = clamp(D.c + sway, -0.74, 0.74); D.s = damp(D.s, half() * (crowd === 1 ? 1.12 : 1), 5, dt); D.b = D.s * (HEART[0] + (HEART[1] - HEART[0]) * clamp((g.elapsed - ASIDE * 0.5) / (ASIDE * 0.8))); D.e = D.s * (e0 + (e1 - e0) * ez); if (turn >= 1) e0 = e1;
      const s = Math.sign(D.v); if (s !== side) { side = s; g.sfx('tick', { pitch: s > 0 ? 0 : 2 }); lm.pump(P); }
      // the lantern itself answers the needle: warm in the blue, white-hot in the heart. At the beginning a small bell marks the heart too
      const far = Math.abs(D.n - D.c), z = Math.abs(D.n - D.c - D.e) < D.b ? 2 : far < D.s ? 1 : 0; if (z !== zone) { if (cur?.live && !cur.untag) cur.setGlow(z === 2 ? 1.25 : z ? 0.8 : 0.42 - 0.09 * crossings); if (z === 2 && made < 9) g.sfx('tick', { pitch: 9 }); zone = z; }
      // a lantern that nobody strikes gets old
      const inz = z > 0; if (wasIn && !inz && cur?.live) { crossings++; if (crossings >= (g.elapsed < 9 ? 6 : 4)) { const B = cur; B.live = false; H.on = null; tap.enabled = false; chip.visible = false; g.miss('stale', { at: V3(AN.x, AN.top + 1.7, AN.z + 1), cost: 2 }); lose(B); bring(); } } wasIn = inz;
      // what a good player does now
      if (!cur) g.hint = { wait: true }; else if (cur.untag) g.hint = cur.live ? { do: putTag, id: 'tag' + cur.n, bad: { key: 'tap' } } : { wait: true }; else { late = lock ? lock.t - g.time : 0; const c = turn < 1 ? c1 : D.c, a = Math.asin(clamp(c / SWING, -1, 1)), w = PI / P, L = []; for (const x of [a, PI - a]) for (let i = -2; i < 5; i++) L.push((x + i * 2 * PI - ph) / w); if (!lock || late < -0.25) lock = { t: g.time + Math.min(...L.filter(d => d > 0.5)), id: (lock?.id || 0) + 1 }; else { let b = 9; for (const d of L) if (Math.abs(d - late) < Math.abs(b - late)) b = d; if (Math.abs(b - late) < 0.25) lock.t = g.time + b; } const hc = clamp(c + (turn < 1 ? D.s * e1 : D.e), -SWING * 0.98, SWING * 0.98), hv = Math.cos(ph + w * (lock.t - g.time)) * SWING * w; g.hint = { key: 'tap', in: lock.t - g.time, heart: lock.t - g.time + (hc - c) / (Math.abs(hv) < 0.4 ? 0.4 * (Math.sign(hv) || 1) : hv), v: Math.max(0.4, Math.abs(hv)), id: 'hit' + lock.id }; }
    });
    await g.until(() => !g.live); tap.enabled = false; chip.visible = false; D.help = 0; g.count = n; g.signs = tags;
  },
  async end(g) { // the two chains, seen from far away: the same blows, and many more blocks on one side
    const { lm, H } = g, port = g.portrait; lm.dial.light(0.35); g.act(null, 'joy'); g.fresh(); g.signs?.forEach((t, i) => t.cls(`num big ${i ? 'btc' : 'sys'}`)); g.toast('end'); g.cam.frame(port ? { at: [0, 6.6, 0], w: 11.5, h: 18, yaw: -0.12, pitch: 0.04 } : { at: [0, 6.6, -1], w: 27, h: 15, yaw: -0.16, pitch: 0.05 }, 1.3); await H.strike({ power: 2.8, wind: 0.35, fall: 0.1, hold: 0.12, rise: 1 }); for (const c of [lm.cS, lm.cB]) { c.wave = 0; g.burst(c.dock(), c === lm.cS ? PAL.sysLight : PAL.btcLight, 40, { speed: 5 }); } await g.wait(2.1);
  },
};
