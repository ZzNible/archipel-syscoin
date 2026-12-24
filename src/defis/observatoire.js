// The great mix. A crown of five guardians turns on the summit while the comet crosses the sky: payments go from the wallet to the forge,
// to the scales, to the lighthouses. Bring the lit post in front, make its gesture, deliver as many payments as possible.
import { THREE } from '../core/kit.js';
import { clamp, damp, lerp, smooth } from '../core/noise.js';
import { seeded } from '../arcade.js';
import { crown, cueLine } from '../levels/observatoire_orrery.js';
import { makeConsole } from '../levels/observatoire_console.js';
import { COL } from '../levels/observatoire_posts.js';
import { LAMP_ORDER } from '../levels/observatoire_monument.js';

const text = {
  fr: {
    _title: 'La nuit de la comète', _rule: 'Mène un maximum de paiements jusqu’au verrou des Sentries avant que la comète s’en aille.', _how: 'Glisse, ou utilise les flèches, pour amener devant toi le poste qui s’allume. Puis fais le geste de son gardien. Chaque [[chainlock|verrou]] livre tous les blocs qui l’attendent.', _learn: 'Chaque poste a son travail, et aucun ne remplace l’autre.',
    c_pali: 'Ça tient dans le budget ? **Droite** oui, **gauche** non', c_forge: 'Frappe quand l’aiguille est **dans le bleu**', c_fourches: 'Gauche ou droite : garde **le plus de travail**', c_phares: '**Maintiens**, puis lâche à **trois feux**', c_genesis: 'Touche quand passe **la bonne forme**',
    c_phrase1: 'PHRASE DE', c_phrase2: 'RÉCUPÉRATION', c_two: 'Encore un feu', c_go: 'Lâche !',
    t_dark: 'Les phares s’éteignent. Sans verrou, on continue de miner.', t_back: 'Ils reviennent : un seul verrou rattrape le retard, sauf les tout derniers blocs.', t_comet: 'La comète est au plus près : tout compte double', t_crack: 'Attention, des blocs invalides se glissent dans les branches', t_gold: 'Un bloc doré est verrouillé : garde toujours sa branche', t_fake: 'Attention aux preuves fendues', t_liar: 'Un groupe signe un autre bloc : il ne compte pas',
    w_deliverN: '{n} livrés', w_two: 'Deux mondes',
    m_out: 'Hors du bleu : ce travail ne compte pas.', m_two: 'Trop tôt : il en faut trois sur quatre.', m_other: 'Le groupe rouge signe un autre bloc.', m_late: 'Trop tard : ce tour ne se signe plus.', m_long: 'Plus longue, mais moins de travail.', m_light: 'Cette branche porte moins de travail.', m_crack: 'Bloc invalide : toute la branche tombe.', m_lock: 'Elle efface le bloc verrouillé : refusée.', m_fake: 'Preuve fendue : elle est rejetée.', m_batch: 'Cette preuve est celle d’un autre lot.', m_over: 'Il reste {n} SYS : le contrat refuse.', m_shy: 'Refus de trop : le budget suffisait.', m_phrase: 'Une phrase de récupération ne se donne jamais.',
    m_t_pali: 'Sans réponse, la demande est repartie.', m_t_forge: 'Sans travail, un bloc ne compte pas.', m_t_fourches: 'Deux branches : il fallait choisir.', m_t_phares: 'Tour manqué : aucune signature réunie.', m_t_genesis: 'Sans preuve, le lot attend.',
  },
  en: {
    _title: 'Night of the comet', _rule: 'Lead as many payments as you can to the Sentries’ lock before the comet leaves.', _how: 'Swipe, or use the arrows, to bring the post that lights up in front of you. Then make its guardian’s gesture. Each [[chainlock|lock]] delivers every block waiting for it.', _learn: 'Each post has its own job, and none replaces another.',
    c_pali: 'Within the budget? **Right** yes, **left** no', c_forge: 'Strike when the needle is **in the blue**', c_fourches: 'Left or right: keep **the most work**', c_phares: '**Hold**, then let go at **three lights**', c_genesis: 'Tap when **the right shape** passes',
    c_phrase1: 'RECOVERY', c_phrase2: 'PHRASE', c_two: 'One more light', c_go: 'Let go!',
    t_dark: 'The lighthouses go dark. Without a lock, mining goes on.', t_back: 'They are back: one lock catches up, except for the very latest blocks.', t_comet: 'The comet is at its closest: everything counts double', t_crack: 'Careful, invalid blocks slip into the branches', t_gold: 'A golden block is locked: always keep its branch', t_fake: 'Watch out for cracked proofs', t_liar: 'One group signs another block: it does not count',
    w_deliverN: '{n} delivered', w_two: 'Two worlds',
    m_out: 'Outside the blue: this work does not count.', m_two: 'Too early: it takes three out of four.', m_other: 'The red group signs another block.', m_late: 'Too late: a past round stays unsigned.', m_long: 'Longer, but with less work.', m_light: 'This branch carries less work.', m_crack: 'Invalid block: the whole branch falls.', m_lock: 'It erases the locked block: refused.', m_fake: 'Cracked proof: it is rejected.', m_batch: 'This proof belongs to another batch.', m_over: '{n} SYS left: the contract refuses.', m_shy: 'Refused for nothing: it fit in the budget.', m_phrase: 'A recovery phrase is never given away.',
    m_t_pali: 'No answer: the request has left.', m_t_forge: 'Without work, a block does not count.', m_t_fourches: 'Two branches: a choice was needed.', m_t_phares: 'Round missed: no signatures gathered.', m_t_genesis: 'Without a proof, the batch waits.',
  },
};

const IDS = ['pali', 'forge', 'fourches', 'phares', 'genesis'], ST = { pali: 'timeless', forge: 'mainnet', fourches: 'mainnet', phares: 'mainnet', genesis: 'integration' };
/** requests on one shared budget of 100 SYS: the answer follows from what is left */
const FUNDS = [[80, 120], [50, 60, 40], [80, 30, 20], [120, 100], [90, 20, 10], [60, 50, 40, 10], [80, 10, 10, 10], [70, 'p', 30], ['p', 80, 40]];
const sum = L => L.reduce((a, q) => a + q.w, 0), work = L => L.map(w => ({ w }));

export const defi = {
  id: 'observatoire', status: 'mainnet', statuses: ['mainnet', 'integration'], gesture: 'drag', seconds: 75, medals: [6000, 15000, 26000], text,

  async setup(g) {
    const lm = g.isle.landmark || g.app.level?.landmark, port = g.portrait, K = g.crown = crown(g, IDS); makeConsole(g).pool.visible = false; g.lm = g.isle.lm || lm; const S = g.lm;
    if (S?.comet) { S.comet.state.free = false; Object.assign(S.comet.state, { az: port ? -0.34 : -0.8, el: port ? 0.4 : 0.2, ang: 2.35, k: 0, s: port ? 0.5 : 0.62 }); S.lamps = LAMP_ORDER.map(() => 0); S.aurora = 0; S.rate = 1; S.wantOpen = 0; S.dim = 0.55; g.offs.push(() => S.rest()); }
    K.pali.warmUp([80, 120, 50, 60, 40, 30, 20, 100, 90, 10, 70].map(amt => ({ amt })).concat({ phrase: true })); K.pali.budget(100, true); K.set('pali'); K.lift = 0.2;
    g.app.post?.focus?.(g.world(new THREE.Vector3(0, 2, 6)), { range: 11, blur: g.app.reduced ? 0.3 : 0.6 }); g.offs.push(() => g.app.post?.focus?.(null));
    { const boat = g.app.player?.g; if (boat) { boat.visible = false; g.offs.push(() => { boat.visible = true; }); } }
    // the shot of the whole game: the crown in front, the dome and the sky above
    const cam = port ? [[0, 5.6, 19.8], [0, 5.9, 4], 62] : innerHeight < 480 ? [[0, 5.3, 17.6], [0, 3.8, 4], 50] : [[0, 5.3, 17.6], [0, 4.15, 4], 56]; g.shot = cam; g.cam.rig.sway = 0.35; g.offs.push(() => { g.cam.rig.sway = 1; }); g.cam.set([cam[0][0] + 7, cam[0][1] + 5, cam[0][2] + 5], cam[1], cam[2]); g.cam.rig.fitK = 0; g.tween(1.8, k => { K.lift = lerp(0.2, 1, k); }, 'back').catch(() => {}); await g.cam._go(new THREE.Vector3(...cam[0]), new THREE.Vector3(...cam[1]), cam[2], 0, 2, 'cine', null);
  },

  async run(g) {
    const K = g.crown, S = g.lm, port = g.portrait, P = K, pend = [], fly = [], count = {}; let fund = [], first = true, sent = 0, nextAsk = 0.2, nextProof = 9, dark = 0, dimmed = false, comet = false, delivered = 0, seenCrack = false, seenGold = false, seenFake = false, seenLiar = false, forks = 0, wait = 0; const T = { pali: 0, forge: 0, fourches: 0, phares: 0, genesis: 0 }, L = {};
    const spray = g.burst.bind(g); g.burst = (at, c, n = 20, o = {}) => spray(at, c, Math.min(n, 22), { size: 0.3, ...o }); const wave = g.ring.bind(g); g.ring = (at, c, o = {}) => wave(at, c, { size: 1.5, dur: 0.45, width: 0.06, ...o }); // close to the camera, a full-size wave would hide the posts
    const x2 = () => comet ? 2 : 1, tell = (k, kind = 'info') => g.toast(k, { kind }), V = p => new THREE.Vector3(...p);
    // ---------- payments travel as sparks from post to post
    const pool = Array.from({ length: 14 }, () => K.glows.take({ k: 0, s: 1.6, on: false })), send = (a, b, c, done, d = 0.42) => { const e = pool.find(q => !q.on); g.sfx('whoosh'); if (!e) return done?.(); Object.assign(e, { on: true, c, k: 1.6, s: 1.7 }); fly.push({ e, a, b, t: 0, d, done }); };
    const local = v => v.sub(K.root.position);
    g.on(dt => { for (const f of [...fly]) { f.t += dt; const k = Math.min(1, f.t / f.d), a = f.a(), b = f.b(), h = Math.sin(k * Math.PI) * (1.1 + a.distanceTo(b) * 0.12); f.e.x = lerp(a.x, b.x, k); f.e.y = lerp(a.y, b.y, k) + h; f.e.z = lerp(a.z, b.z, k) + 0.4 * h; if (Math.random() < 0.8) g.fx.emit(g.world(V([f.e.x, f.e.y, f.e.z]).add(K.root.position)), f.e.c, { v: [0, 0.2, 0], life: 0.45, size: 0.26, k: 1.4, grav: 0 }); if (k >= 1) { f.e.on = false; fly.splice(fly.indexOf(f), 1); f.done?.(); } } });
    const from = (p, y = 1) => () => local(p.at(0, y, 0.3));
    // ---------- what each guardian is asked to do; everything grows with the clock
    const jobs = {
      forge: () => { const w = g.ramp(2.5, 4.7) * g.range(0.92, 1.1) * (g.helping ? 0.6 : 1), half = g.helping ? 0.7 : g.ramp(0.66, 0.4), dir = g.chance(0.5) ? 1 : -1; return { zone: g.range(-Math.PI, Math.PI), half, heart: g.ramp(0.17, 0.115), off: count.forge > 1 ? g.range(-0.55, 0.55) * half : 0, dir, w, lead: g.range(0.8, 1.15), drift: g.k > 0.6 ? 0.5 : 0 }; },
      fourches: () => {
        const n = count.fourches, kind = !g.helping && n > 2 && g.k > 0.28 ? g.any(['work', 'work', 'crack', 'gold']) : 'work'; let a, b, why = 'm_light', heavy = 1; // a: the branch to keep
        if (n <= 1 || g.helping) { a = work([9, 9]); b = work([1, 1]); } else if (kind === 'work') { [a, b] = g.any(n < 4 ? [[[9, 3], [1, 1, 1, 1]], [[9], [1, 1, 1]], [[3, 3, 3], [3, 1]]] : [[[9], [1, 1, 1, 1, 1]], [[9, 3], [3, 3, 1, 1]], [[3, 3, 3], [3, 3, 1, 1]], [[9, 9], [9, 3, 1, 1]], [[9, 3, 1], [9, 1, 1, 1]]]).map(work); why = b.length > a.length ? 'm_long' : 'm_light'; }
        else if (kind === 'crack') { [a, b] = g.any([[[3, 3], [9, 9]], [[9], [9, 3, 3]], [[3, 1, 1], [9, 3]]]).map(work); b[g.int(0, b.length - 1)].crack = 1; why = 'm_crack'; heavy = -1; if (!seenCrack) { seenCrack = true; tell('t_crack'); } }
        else { [a, b] = g.any([[[3, 3], [9, 3]], [[3, 1], [9, 9]], [[9, 1], [9, 9]]]).map(work); a[0].gold = 1; why = 'm_lock'; heavy = -1; if (!seenGold) { seenGold = true; tell('t_gold'); } }
        const right = g.chance(0.5) ? 1 : -1; return { L: right < 0 ? a : b, R: right < 0 ? b : a, right, heavy: right * heavy, why, n: sum(a) }; },
      phares: () => { const s = g.ramp(0.5, 0.3) * (g.helping ? 1.4 : 1), t = []; let q = g.range(0.4, 0.6); for (let i = 0; i < 4; i++) { t.push(q); q += s * g.range(0.75, 1.3); } const order = [0, 1, 2, 3]; for (let i = 3; i; i--) { const j = g.int(0, i); [order[i], order[j]] = [order[j], order[i]]; } const liar = g.k > 0.66 && g.chance(0.55) && !g.helping; if (liar && !seenLiar) { seenLiar = true; tell('t_liar'); } return { t, order, wrong: liar ? [order[g.int(0, 2)]] : [], slack: g.ramp(1.3, 0.75) }; },
      genesis: () => { const shape = g.int(0, 3), other = () => (shape + g.int(1, 3)) % 4, n = 6, at = g.int(1, 2), list = Array.from({ length: n }, () => ({ shape: other() })); list[at] = { shape }; list[at + 3 > n - 1 ? n - 1 : at + 3] = { shape }; if (g.k > 0.45 && !g.helping) { list[at - 1] = { shape, broken: true }; if (!seenFake) { seenFake = true; tell('t_fake'); } } return { shape, v: g.ramp(1.05, 1.8) * (g.helping ? 0.65 : 1), x0: 0.75, list }; },
      pali: () => { if (!fund.length) { fund = first ? [80, 120] : [...g.any(FUNDS)]; first = false; P.pali.budget(100); } const a = fund.shift(); return a === 'p' ? { phrase: true, ok: false } : { amt: a, ok: a <= P.pali.rem }; },
    }, LIFE = { pali: [15, 8.5], forge: [15, 9], fourches: [15, 8.5], phares: [16, 9.5], genesis: [12, 7.5] };
    /** each guardian draws from its own generator: the same code gives the same questions, whatever the pace of the player */
    const own = {}, draw = id => { const r = g.rand; g.rand = own[id] ||= seeded(g.seed + 7919 * (IDS.indexOf(id) + 1)); try { return jobs[id](); } finally { g.rand = r; } };
    const wake = id => { const p = P[id]; if (p.ready || p.active) return; count[id] = (count[id] || 0) + 1; p.load(draw(id)); L[id] = g.ramp(...LIFE[id]); T[id] = L[id]; p.fuse = 1; if (p !== K.front()) g.sfx('lamp', { pitch: IDS.indexOf(id) }); };
    // ---------- the way of a payment: wallet, forge, sometimes a fork, then the lock
    const queue = { forge: 1, fourches: [], phares: 0 }, /* a block already waits at the forge: turning the crown makes sense from the first second */ toForge = () => { queue.forge++; }, toSeal = n => { P.phares.push(n); g.sfx('dock'); };
    const point = (p, y = 1.5) => p.at(0, y, 0.5);
    P.pali.on = { hit: q => { const p = P.pali, j = p.job; g.hit(q, { at: point(p), base: (j.ok ? 60 : 80) * x2() }); nextAsk = j.ok ? g.ramp(3.4, 1.3) * g.range(0.85, 1.15) : 0.45; if (j.ok) { p.budget(p.rem - j.amt); sent++; const go = g.time + 0.4; pend.push({ at: go, fn: () => send(from(p, 1.4), from(P.forge, 0.8), '#7fb0ff', toForge) }); } }, miss: (key, p, more) => { g.miss(key, { at: point(p), vars: more }); nextAsk = 1.2; } };
    P.forge.on = { hit: q => { const p = P.forge, n = Math.max(1, p.gems); g.hit(q, { at: point(p), base: (60 + 30 * n) * x2(), word: q === 'perfect' ? 'w_two' : null }); p.gems = 0; forks++; const fork = forks === 2 || forks > 2 && g.chance(0.62); if (fork && queue.fourches.length < 2) send(from(p, 0.8), from(P.fourches, 0.9), '#7fb0ff', () => { queue.fourches.push(n); }); else send(from(p, 0.8), from(P.phares, 0.6), '#7fb0ff', () => toSeal(n)); }, miss: (key, p, more) => { g.miss(key, { at: point(p), vars: more }); if (g.helping) { p.job.w = Math.min(p.job.w, 1.9); p.job.half = 0.7; p.job.drift = 0; } } };
    P.fourches.on = { hit: q => { const p = P.fourches, n = Math.max(1, p.gems); g.hit(q, { at: point(p), base: 100 * x2() }); pend.push({ at: g.time + 0.45, fn: () => { p.gems = 0; p.clear(); send(from(p, 1), from(P.phares, 0.6), '#7fb0ff', () => toSeal(n)); } }); }, miss: (key, p, more) => { g.miss(key, { at: point(p), vars: more }); p.active = p.ready = false; pend.push({ at: g.time + 0.7, fn: () => { p.clear(); } }); wait = 0.8; } };
    P.phares.on = { done() {}, hit: q => { const p = P.phares, list = p.pile, n = list.reduce((a, b) => a + b.n, 0); p.pile = []; delivered += n; g.hit(q, { at: point(p), base: 110 * n * x2(), word: null }); if (n > 1) g.ui.pop(g.t('w_deliverN', { n }), { kind: 'perfect', x: innerWidth / 2, y: Math.max(190, innerHeight * 0.3) }); if (n > 3) { g.app.post?.pulse?.(g.app.reduced ? 0.3 : 0.9); g.act(null, 'joy'); } list.forEach((b, i) => { b.c.seal = 1; const y0 = b.c.y; g.tween(0.7 + i * 0.07, k => { b.c.y = y0 + k * k * 9; b.c.z = 0.42 - k * 5; b.c.s = 0.4 * (1 - k * 0.55); b.c.glow = 1; }, 'in').then(() => { K.cubes.give(b.c); const s = Math.min(1, delivered / 12); if (S?.comet) { S.wantOpen = s; const a = Math.min(8, Math.round(delivered * 0.7)); for (let q = 0; q < a; q++) S.lamps[q] = 1; } g.sfx('star', { pitch: Math.min(12, i * 2) }); }).catch(() => {}); }); }, miss: (key, p, more) => { g.miss(key, { at: point(p), vars: more }); if (g.helping) { p.job.wrong = []; p.job.slack = 1.6; } } };
    P.genesis.on = { hit: q => { const p = P.genesis; g.hit(q, { at: point(p), base: 90 * x2() }); pend.push({ at: g.time + 0.35, fn: () => g.gift(2, point(p, 0.7)) }); nextProof = g.ramp(9, 5.5) * g.range(0.85, 1.15); }, miss: (key, p, more) => { g.miss(key, { at: point(p), vars: more }); if (g.helping) p.slower(0.65); } };
    K.on.turn = () => g.ui.unsay('bad'); K.on.settle = p => { if (p.active) g.status(ST[p.id]); }; g.key(k => K.key(k)); K.play(true); g.offs.push(() => K.play(false));
    // ---------- a short line under the front post, the first times only; two arrows show where the lights are
    g.messages({ port: 'low', wide: 'low', flat: 'side' }); const line = cueLine(g), said = g.ui.$('#toast'), say = (key, on) => line.say(key, on && !said.childElementCount); // a message takes the place of the instruction for a moment
    const arrow = [-1, 1].map(d => { const b = document.createElement('button'); b.type = 'button'; b.tabIndex = -1; b.setAttribute('aria-label', d < 0 ? '←' : '→'); b.style.cssText = `position:absolute;${d < 0 ? 'left' : 'right'}:${port ? '2vw' : 'calc(50% - 330px)'};bottom:${port ? '25%' : '21%'};width:56px;height:64px;border:0;background:none;padding:0;cursor:pointer;opacity:0;transition:opacity .2s;pointer-events:auto`; b.innerHTML = `<svg viewBox="0 0 56 64" width="56" height="64" style="overflow:visible"><path d="${d < 0 ? 'M36 12 L16 32 L36 52' : 'M20 12 L40 32 L20 52'}" fill="none" stroke="#0b0e3a" stroke-opacity=".6" stroke-width="13" stroke-linecap="round" stroke-linejoin="round"/><path class="c" d="${d < 0 ? 'M36 12 L16 32 L36 52' : 'M20 12 L40 32 L20 52'}" fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/></svg>`; b.onpointerdown = e => { e.preventDefault(); e.stopPropagation(); if (g.live && !g.paused) K.key(d < 0 ? 'ArrowLeft' : 'ArrowRight'); }; b.dir = d; g.ui.el.append(b); g.offs.push(() => b.remove()); return b; });
    // ---------- which post should be served first: what burns out soonest, then the oldest
    const best = () => { const f = K.front(), r = K.posts.filter(p => p.ready && !p.dark); if (!r.length) return null; return r.sort((a, b) => (T[a.id] + Math.abs(K.angle(IDS.indexOf(a.id))) * 1.2 + (a === f ? -3 : 0)) - (T[b.id] + Math.abs(K.angle(IDS.indexOf(b.id))) * 1.2 + (b === f ? -3 : 0)))[0]; };
    g.on((dt, t) => {
      if (!g.live) return; for (const q of [...pend]) if (t >= q.at) { pend.splice(pend.indexOf(q), 1); q.fn(); }
      const k = g.k, sky = 1 - g.left / g.total;
      // requests, proofs, blocks that wait for their turn
      const load = queue.forge + P.forge.gems + queue.fourches.length + P.fourches.gems + P.phares.pile.length; wait -= dt; nextAsk -= dt; if (nextAsk <= 0 && !P.pali.ready && load < (dimmed ? 7 : 5)) { wake('pali'); nextAsk = 99; } else if (nextAsk <= 0 && !P.pali.ready) nextAsk = 0.5;
      if (queue.forge && P.forge.gems < 3 && !P.forge.active) { queue.forge--; P.forge.gems++; g.sfx('drop'); if (!P.forge.ready) wake('forge'); }
      if (queue.fourches.length && !P.fourches.gems) { P.fourches.gems = queue.fourches.shift(); wake('fourches'); } else if (P.fourches.gems && !P.fourches.ready && !P.fourches.active && wait <= 0 && !pend.length) wake('fourches');
      if (P.phares.pile.length && !P.phares.ready && !P.phares.dark) wake('phares');
      nextProof -= dt; if (nextProof <= 0 && !P.genesis.ready && g.left > 5) { wake('genesis'); nextProof = 99; }
      // the lighthouses fall silent in the middle of the night, then come back
      if (!dimmed && k > 0.46 && !P.phares.active) { dimmed = true; dark = 10.5; P.phares.dark = true; P.phares.ready = false; P.phares.who?.emote('worry'); g.sfx('thunder'); tell('t_dark'); nextAsk = Math.min(nextAsk, 0.6); } if (dark > 0 && (dark -= dt) <= 0) { P.phares.dark = false; g.sfx('star'); tell('t_back', 'good'); P.phares.who?.emote('joy'); }
      if (!comet && g.left < 12 && g.left > 0) { comet = true; tell('t_comet', 'good'); g.sfx('combo'); g.app.post?.pulse?.(g.app.reduced ? 0.3 : 1); }
      // fuses: they stop as soon as somebody takes care of the post
      for (const p of K.posts) { if (!p.ready || p.active || p.dark) { if (p.active) p.fuse = Math.max(p.fuse, 0.05); continue; } T[p.id] -= dt; p.fuse = clamp(T[p.id] / L[p.id]); if (T[p.id] <= 0) { g.miss('m_t_' + p.id, { at: point(p), cost: 2 }); p.ready = false; if (p.id === 'pali') nextAsk = 1.5; if (p.id === 'genesis') { p.hide(); nextProof = g.ramp(9, 5.5); } if (p.id === 'forge') wake('forge'); if (p.id === 'fourches') p.clear(); } }
      const f = K.settled() ? K.front() : null; if (f && f.ready && !f.active && !f.dark && !K.drag) { f.start(); if (f.active) g.status(ST[f.id]); }
      // the comet crosses the sky, larger and larger
      if (S?.comet) { const c = S.comet.state, e = smooth(0, 1, sky); c.k = damp(c.k, 0.7 + 0.3 * smooth(0.5, 0.9, sky), 1.2, dt); c.az = damp(c.az, port ? lerp(-0.34, 0.27, e) : lerp(-0.72, 0.6, e), 1, dt); c.el = damp(c.el, (port ? 0.42 : 0.2) + (port ? 0.08 : 0.05) * Math.sin(e * 3.1), 1, dt); c.s = damp(c.s, (port ? 0.55 : 0.75) + 0.4 * smooth(0.55, 1, sky), 1, dt); S.aurora = 0.15 + 0.7 * smooth(0.25, 0.95, sky); S.wantYaw = c.az * -0.6 + K.a * 0.12; S.wantElev = 0.3 + 0.4 * e; S.setLit(comet ? 1 : 0); }
      // help for the eye, and the move that a good player would make now
      const b = best(), a = K.front(), act = f?.active ? f : null; arrow.forEach(q => { const on = !act && b && b !== a && Math.sign(K.angle(IDS.indexOf(b.id))) === q.dir || !act && b && b !== a && K.drag; q.style.opacity = on ? 0.75 + 0.25 * Math.sin(t * 7) : 0; q.style.pointerEvents = on ? 'auto' : 'none'; if (on) q.querySelector('.c').setAttribute('stroke', COL[b.id]); });
      if (act) { const n = count[act.id]; say(act.id === 'phares' && act.held ? (act.lv && count.phares <= 3 ? (gold(act) ? 'c_go' : 'c_two') : 'c_' + act.id) : 'c_' + act.id, n <= 2 || g.helping || t - act.t0 > 2.5); } else line.hide();
      g.hint = act ? act.hint() : !b || K.drag ? { wait: true } : b === a ? { wait: true } : { do: () => K.go(b.id), id: 'turn' + b.id + b.n, bad: { do: () => K.turn(-Math.sign(K.angle(IDS.indexOf(b.id)))) } };
    });
    const gold = p => { let n = 0; p.job.t.forEach((x, i) => { if (p.t >= x && !p.job.wrong.includes(p.job.order[i])) n++; }); return n >= 3; };
    g.out = { get delivered() { return delivered; }, get sent() { return sent; }, count }; await g.until(() => !g.live); K.play(false); line.remove(); arrow.forEach(b => b.remove());
  },

  async end(g) {
    const K = g.crown, S = g.lm, port = g.portrait; if (!S?.comet) return; g.status(null); g.hush(); const c = S.comet.state; S.lamps = LAMP_ORDER.map(() => 1); S.wantOpen = 1; S.aurora = 1.1; S.setLit(1); S.rate = 1.4; g.sfx('star'); g.act(null, 'joy'); const az = port ? -0.06 : -0.5, el = port ? 0.62 : 0.4, a0 = c.az, e0 = c.el; S.wantYaw = Math.PI - az + Math.round((S.yaw - Math.PI + az) / (Math.PI * 2)) * Math.PI * 2; S.wantElev = el;
    g.tween(3, k => { c.az = lerp(a0, az, k); c.el = lerp(e0, el, k); c.k = lerp(c.k, 1, k); K.posts.forEach(p => { p.fuse = 0; }); }, 'sine').catch(() => {}); g.cam._go(new THREE.Vector3(...(port ? [0, 3.4, 21] : [1.4, 3.5, 16.8])), new THREE.Vector3(...(port ? [0, 10.5, -6] : [-3.6, 7.8, -6])), port ? 68 : 60, 0, 2.8, 'cine', null).catch(() => {}); await g.wait(1.4); g.act(null, 'wave'); g.sfx('good'); await g.wait(1.9);
  },
};
