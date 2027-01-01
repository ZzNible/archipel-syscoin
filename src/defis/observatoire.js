// The great mix: the five gestures of the journey, while the comet crosses the sky. Payments go from the budget to the hammer,
// to the branches, to the lighthouses. Bring the tool that is lit in front, make its gesture, deliver as many payments as possible.
import { THREE } from '../core/kit.js';
import { clamp, damp, lerp, smooth } from '../core/noise.js';
import { stage } from '../core/stage.js';
import { seeded } from '../arcade.js';
import { crew } from '../levels/set_observatoire.js';
import { night, Comet } from '../levels/observatoire_night.js';
import { crown } from './observatoire_posts.js';
import { unseen } from './unseen.js';

const text = {
  fr: {
    _title: 'La nuit de la comète', _rule: 'Mène un maximum de paiements jusqu’au verrou des Sentries avant que la comète s’en aille.', _how: 'Glisse, ou utilise les flèches, pour amener devant toi l’outil qui s’allume. Puis fais son geste. Chaque [[chainlock|verrou]] livre tous les blocs qui l’attendent.', _learn: 'Chaque outil a son travail, et aucun ne remplace l’autre.',
    c_pali: 'Ça tient dans le budget ? **Droite** oui, **gauche** non', c_forge: 'Frappe quand l’aiguille est **dans le bleu**', c_fourches: 'Gauche ou droite : garde **le plus de travail**', c_phares: '**Maintiens**, puis lâche à **trois phares**', c_genesis: 'Touche quand passe **la bonne forme**',
    c_phrase1: 'PHRASE DE', c_phrase2: 'RÉCUPÉRATION', c_two: 'Encore un phare', c_go: 'Lâche !',
    t_dark: 'Les phares s’éteignent. Sans verrou, on continue de miner.', t_back: 'Ils reviennent : un seul verrou rattrape le retard, sauf les tout derniers blocs.', t_comet: 'La comète est au plus près : tout compte double', t_crack: 'Attention, des blocs invalides se glissent dans les branches', t_gold: 'Un bloc au bord vert est verrouillé : garde toujours sa branche', t_fake: 'Une croix ? Cette preuve est fausse : laisse-la passer', t_liar: 'Un phare rouge signe un autre bloc : il ne compte pas',
    w_deliverN: '{n} livrés', w_two: 'Deux mondes',
    m_out: 'Hors du bleu : ce travail ne compte pas.', m_two: 'Trop tôt : il en faut trois sur quatre.', m_other: 'Le phare rouge signe un autre bloc : il en faut trois verts.', m_late: 'Trop tard : ce tour ne se signe plus.', m_long: 'Plus longue, mais moins de travail.', m_light: 'Cette branche porte moins de travail.', m_crack: 'Bloc invalide : toute la branche tombe.', m_lock: 'Elle efface le bloc verrouillé : refusée.', m_fake: 'Une croix : cette preuve est fausse.', m_batch: 'Cette preuve est celle d’un autre lot.', m_over: 'Il reste {n} SYS : le contrat refuse.', m_shy: 'Refus de trop : le budget suffisait.', m_phrase: 'Une phrase de récupération ne se donne jamais.',
    m_t_pali: 'Sans réponse, la demande est repartie.', m_t_forge: 'Sans travail, un bloc ne compte pas.', m_t_fourches: 'Deux branches : il fallait choisir.', m_t_phares: 'Tour manqué : aucune signature réunie.', m_t_genesis: 'Sans preuve, le lot attend.',
  },
  en: {
    _title: 'Night of the comet', _rule: 'Lead as many payments as you can to the Sentries’ lock before the comet leaves.', _how: 'Swipe, or use the arrows, to bring the tool that lights up in front of you. Then make its move. Each [[chainlock|lock]] delivers every block waiting for it.', _learn: 'Each tool has its own job, and none replaces another.',
    c_pali: 'Within the budget? **Right** yes, **left** no', c_forge: 'Strike when the needle is **in the blue**', c_fourches: 'Left or right: keep **the most work**', c_phares: '**Hold**, then let go at **three lighthouses**', c_genesis: 'Tap when **the right shape** passes',
    c_phrase1: 'RECOVERY', c_phrase2: 'PHRASE', c_two: 'One more lighthouse', c_go: 'Let go!',
    t_dark: 'The lighthouses go dark. Without a lock, mining goes on.', t_back: 'They’re back: one lock catches up, except for the very latest blocks.', t_comet: 'The comet is at its closest: everything counts double', t_crack: 'Careful, invalid blocks slip into the branches', t_gold: 'A block with a green edge is locked: always keep its branch', t_fake: 'A cross? That proof is false: let it pass', t_liar: 'A red lighthouse signs another block: it doesn’t count',
    w_deliverN: '{n} delivered', w_two: 'Two worlds',
    m_out: 'Outside the blue: this work doesn’t count.', m_two: 'Too early: it takes three out of four.', m_other: 'The red lighthouse signs another block: it takes three green ones.', m_late: 'Too late: this round can’t be signed anymore.', m_long: 'Longer, but with less work.', m_light: 'This branch carries less work.', m_crack: 'Invalid block: the whole branch falls.', m_lock: 'It erases the locked block: refused.', m_fake: 'A cross: this proof is false.', m_batch: 'This proof belongs to another batch.', m_over: '{n} SYS left: the contract refuses.', m_shy: 'Refused for nothing: it fit in the budget.', m_phrase: 'Never give out a recovery phrase.',
    m_t_pali: 'No answer, so the request went away.', m_t_forge: 'Without work, a block doesn’t count.', m_t_fourches: 'Two branches: a choice was needed.', m_t_phares: 'Round missed: no signatures gathered.', m_t_genesis: 'Without a proof, the batch waits.',
  },
};

const IDS = ['pali', 'forge', 'fourches', 'phares', 'genesis'], ST = { pali: 'timeless', forge: 'mainnet', fourches: 'mainnet', phares: 'mainnet', genesis: 'integration' };
/** requests on one shared budget of 100 SYS: the answer follows from what is left */
const FUNDS = [[80, 120], [50, 60, 40], [80, 30, 20], [120, 100], [90, 20, 10], [60, 50, 40, 10], [80, 10, 10, 10], [70, 'p', 30], ['p', 80, 40]];
const sum = L => L.reduce((a, q) => a + q.w, 0), work = L => L.map(w => ({ w }));

export const defi = {
  id: 'observatoire', status: 'mainnet', statuses: ['mainnet', 'integration'], gesture: 'drag', seconds: 75, medals: [6000, 15000, 26000], text,

  async setup(g) {
    const S = stage(g), port = g.portrait, flat = !port && innerHeight < 480, M = g.lm = g.isle.landmark; g.S = S; S.calm(1, { r0: 72, r1: 110 }); M.reset(); M.setLit?.(0); g.offs.push(() => M.reset()); g.sky = night(g); g.sky.set(0.85); g.people = crew(g, { astra: port ? [-5.6, 0, -1.5, 0.6] : [-4.3, 0, 1.7, 0.7] }); /* behind the parapet, or beside the picture: she comes back for the end */ g.wake = unseen(g, g.people.astra);
    const P = S.board({ at: [port ? 2.3 : 4.5, 3.5, 0], tall: 100, wide: 84 }), K = g.crown = crown(g, S, IDS, P); K.pali.budget(100, true); K.set('pali'); P.look({ dur: 1.8, pitch: port ? 0.06 : 0.05, area: port ? { y0: 0.135, y1: 0.76 } : { y0: flat ? 0.195 : 0.14, y1: flat ? 0.775 : 0.85 } });
    const c = g.comet = new Comet(g); Object.assign(c, { az: port ? -0.15 : -0.42, el: port ? 0.140 : 0.142, ang: 2.90, s: port ? 0.28 : 0.36, shine: 0 }); await g.wait(1.2);
  },

  async run(g) {
    const K = g.crown, M = g.lm, port = g.portrait, P = K, pend = [], fly = [], count = {}; let fund = [], first = true, sent = 0, nextAsk = 0.2, nextProof = 9, dark = 0, dimmed = false, comet = false, delivered = 0, seenCrack = false, seenGold = false, seenFake = false, seenLiar = false, forks = 0, wait = 0; const T = { pali: 0, forge: 0, fourches: 0, phares: 0, genesis: 0 }, L = {};
    { const xy = g._xy; g._xy = at => { const p = xy.call(g, at), m = Math.min(110, innerWidth * 0.28); p.x = clamp(p.x, m, innerWidth - m); return p; }; } // the words that pop up never leave the screen
    const spray = g.burst.bind(g); g.burst = (at, c, n = 20, o = {}) => spray(at, c, Math.min(n, 14), { size: 0.2, ...o }); const wave = g.ring.bind(g); g.ring = (at, c, o = {}) => wave(at, c, { size: 1.3, dur: 0.45, width: 0.05, ...o });
    const x2 = () => comet ? 2 : 1, tell = (k, kind = 'info') => g.toast(k, { kind });
    // ---------- payments travel as small pearls, from the tool in front to the next one in the row
    const pool = Array.from({ length: 8 }, () => { const p = g.S.pearl({ ours: false, r: 0.085 }); p.visible = false; return p; }), send = (a, b, c, done, d = 0.42) => { const e = pool.find(q => !q.visible); g.sfx('whoosh', { vol: 0.5 }); if (!e) return done?.(); e.visible = true; e.position.copy(a()); fly.push({ e, a: a(), b, t: 0, d, done }); };
    g.on(dt => { for (const f of [...fly]) { f.t += dt; const k = Math.min(1, f.t / f.d), b = f.b(); f.e.position.lerpVectors(f.a, b, k * k * (3 - 2 * k)); f.e.position.z += Math.sin(k * Math.PI) * 0.8; if (k >= 1) { f.e.visible = false; fly.splice(fly.indexOf(f), 1); f.done?.(); } } });
    const from = p => () => p.at(0, 0, 0.7), into = p => () => K.place(p.id);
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
    const point = (p, y = 0.4) => p.at(0, y, 0.6);
    P.pali.on = { hit: q => { const p = P.pali, j = p.job; g.hit(q, { at: point(p), base: (j.ok ? 60 : 80) * x2() }); nextAsk = j.ok ? g.ramp(3.4, 1.3) * g.range(0.85, 1.15) : 0.45; if (j.ok) { p.budget(p.rem - j.amt); sent++; const go = g.time + 0.4; pend.push({ at: go, fn: () => send(from(p), into(P.forge), 0, toForge) }); } }, miss: (key, p, more) => { g.miss(key, { at: point(p), vars: more }); nextAsk = 1.2; } };
    P.forge.on = { hit: q => { const p = P.forge, n = Math.max(1, p.gems); g.hit(q, { at: point(p), base: (60 + 30 * n) * x2(), word: q === 'perfect' ? 'w_two' : null }); p.gems = 0; forks++; const fork = forks === 2 || forks > 2 && g.chance(0.62); if (fork && queue.fourches.length < 2) send(from(p), into(P.fourches), 0, () => { queue.fourches.push(n); }); else send(from(p), into(P.phares), 0, () => toSeal(n)); }, miss: (key, p, more) => { g.miss(key, { at: point(p), vars: more }); if (g.helping) { p.job.w = Math.min(p.job.w, 1.9); p.job.half = 0.7; p.job.drift = 0; } } };
    P.fourches.on = { hit: q => { const p = P.fourches, n = Math.max(1, p.gems); g.hit(q, { at: point(p), base: 100 * x2() }); pend.push({ at: g.time + 0.45, fn: () => { p.gems = 0; p.clear(); send(from(p), into(P.phares), 0, () => toSeal(n)); } }); }, miss: (key, p, more) => { g.miss(key, { at: point(p), vars: more }); p.active = p.ready = false; pend.push({ at: g.time + 0.7, fn: () => { p.clear(); } }); wait = 0.8; } };
    P.phares.on = { done() {}, hit: q => { const p = P.phares, list = p.pile, n = list.reduce((a, b) => a + b.n, 0); p.pile = []; delivered += n; g.hit(q, { at: point(p), base: 110 * n * x2(), word: null }); if (n > 1) g.ui.pop(g.t('w_deliverN', { n }), { kind: 'perfect', x: innerWidth / 2, y: Math.max(190, innerHeight * 0.3) }); if (n > 3) { g.app.post?.pulse?.(g.app.reduced ? 0.3 : 0.9); g.act('astra', 'joy'); } p.fly(list); for (let q = 0; q < Math.min(8, Math.round(delivered * 0.7)); q++) M.lamp(q, 1); list.forEach((b, i) => { g.wait(0.3 + i * 0.07).then(() => g.sfx('star', { pitch: Math.min(12, i * 2) })).catch(() => {}); }); }, miss: (key, p, more) => { g.miss(key, { at: point(p), vars: more }); if (g.helping) { p.job.wrong = []; p.job.slack = 1.6; } } };
    P.genesis.on = { hit: q => { const p = P.genesis; g.hit(q, { at: point(p), base: 90 * x2() }); pend.push({ at: g.time + 0.35, fn: () => g.gift(2, point(p, -0.4)) }); nextProof = g.ramp(9, 5.5) * g.range(0.85, 1.15); }, miss: (key, p, more) => { g.miss(key, { at: point(p), vars: more }); if (g.helping) p.slower(0.65); } };
    K.on.turn = () => g.ui.unsay('bad'); K.on.settle = p => { if (p.active) g.status(ST[p.id]); }; g.key(k => K.key(k)); K.play(true); g.offs.push(() => K.play(false));
    // ---------- a short line under the front post, the first times only
    g.messages({ port: 'low', wide: 'low', flat: 'side' }); const line = cue(g), said = g.ui.$('#toast'), say = (key, on) => line.say(key, on && !said.childElementCount); // a message takes the place of the instruction for a moment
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
      if (!dimmed && k > 0.46 && !P.phares.active) { dimmed = true; dark = 10.5; P.phares.dark = true; P.phares.ready = false; g.sfx('thunder'); tell('t_dark'); nextAsk = Math.min(nextAsk, 0.6); } if (dark > 0 && (dark -= dt) <= 0) { P.phares.dark = false; g.sfx('star'); tell('t_back', 'good'); }
      if (!comet && g.left < 12 && g.left > 0) { comet = true; tell('t_comet', 'good'); g.sfx('combo'); g.app.post?.pulse?.(g.app.reduced ? 0.3 : 1); }
      // fuses: they stop as soon as somebody takes care of the post
      for (const p of K.posts) { if (!p.ready || p.active || p.dark) { if (p.active) p.fuse = Math.max(p.fuse, 0.05); continue; } T[p.id] -= dt; p.fuse = clamp(T[p.id] / L[p.id]); if (T[p.id] <= 0) { g.miss('m_t_' + p.id, { at: point(p), cost: 2 }); p.ready = false; if (p.id === 'pali') nextAsk = 1.5; if (p.id === 'genesis') { p.hide(); nextProof = g.ramp(9, 5.5); } if (p.id === 'forge') wake('forge'); if (p.id === 'fourches') p.clear(); } }
      const f = K.settled() ? K.front() : null; if (f && f.ready && !f.active && !f.dark && !K.drag) { f.start(); if (f.active) g.status(ST[f.id]); }
      // the comet crosses the whole sky, larger and larger
      { const c = g.comet, e = smooth(0, 1, sky); c.k = damp(c.k, 0.75 + 0.25 * smooth(0.5, 0.9, sky), 1.2, dt); c.az = damp(c.az, port ? lerp(-0.15, 0.17, e) : lerp(-0.42, 0.42, e), 1, dt); c.s = damp(c.s, (port ? 0.28 : 0.36) + (port ? 0.09 : 0.18) * smooth(0.55, 1, sky), 1, dt); }
      // help for the eye, and the move that a good player would make now
      const b = best(), a = K.front(), act = f?.active ? f : null; 
      if (act) { const n = count[act.id]; say(act.id === 'phares' && act.held ? (act.lv && count.phares <= 3 ? (gold(act) ? 'c_go' : 'c_two') : 'c_' + act.id) : 'c_' + act.id, n <= 2 || g.helping || t - act.t0 > 2.5); } else line.hide();
      g.hint = act ? act.hint() : !b || K.drag ? { wait: true } : b === a ? { wait: true } : { do: () => K.go(b.id), id: 'turn' + b.id + b.n, bad: { do: () => K.turn(-Math.sign(K.angle(IDS.indexOf(b.id)))) } };
    });
    const gold = p => { let n = 0; p.job.t.forEach((x, i) => { if (p.t >= x && !p.job.wrong.includes(p.job.order[i])) n++; }); return n >= 3; };
    g.out = { get delivered() { return delivered; }, get sent() { return sent; }, count }; await g.until(() => !g.live); K.play(false); line.remove();
  },

  async end(g) { // the dome opens on the comet, wide open when many payments have arrived
    const { crown: K, lm: M, comet: c, people: folk } = g, port = g.portrait, flat = !port && innerHeight < 480; g.status(null); g.hush(); g.S.enter && [...K.marks, ...K.posts.map(p => p.g)].forEach(o => { const s = o.scale.x; g.tween(0.35, k => { o.scale.setScalar(Math.max(0.001, s * (1 - k))); }, 'in').then(() => { o.visible = false; }).catch(() => {}); }); K.gone = true; g.wake(); { const w = K.wall, y = w.position.y; g.tween(0.9, k => { w.position.y = y - 3.4 * k; if (k >= 1) w.visible = false; }, 'in').catch(() => {}); }
    M.open(1).inside(0.3).reach(2).turn(1, 0.6).aim(port ? 0.86 : 0.70); for (let i = 0; i < 8; i++) M.lamp(i, 1); g.sfx('open'); g.sfx('star'); g.sky.to(1, 1.5).catch(() => {}); const a = { az: c.az, el: c.el, s: c.s, ang: c.ang }, b = port ? { az: 0.04, el: 0.42, s: 0.55, ang: 2.74 } : { az: 0.10, el: flat ? 0.19 : 0.235, s: 0.76, ang: 2.95 }; g.tween(2.6, k => { for (const q in b) c[q] = lerp(a[q], b[q], k); c.k = lerp(c.k, 1, k); }, 'sine').catch(() => {});
    folk.astra.rotation.y = Math.PI; const E = port ? [[1.0, 4.3, 19.2], [1.0, 6.9, 0], 58] : flat ? [[3.6, 3.4, 18.6], [2.6, 4.4, 0], 38] : [[3.6, 3.6, 18.8], [2.5, 4.7, 0], 41]; g.cam._go(new THREE.Vector3(...E[0]), new THREE.Vector3(...E[1]), E[2], 0, 2.6, 'cine', null).catch(() => {}); await g.wait(1.6); g.sfx('good'); folk.astra.emote('joy'); await g.wait(1.9);
  },
};

/** a short line at the bottom of the screen: the gesture expected right now. say(key, visible) */
function cue(g) {
  const low = innerHeight < 480, e = document.createElement('div'); e.style.cssText = `position:absolute;left:50%;bottom:${g.portrait ? '8.5%' : low ? '6px' : '3.2%'};transform:translateX(-50%);width:max-content;max-width:88vw;box-sizing:border-box;text-align:center;pointer-events:none;font:560 ${low ? 15 : 17}px/1.3 var(--body);color:#12213f;background:#fffffff2;border-radius:18px;padding:${low ? '6px 16px' : '11px 20px'};box-shadow:0 10px 30px #0b1a3830;transition:opacity .18s;opacity:0`; g.ui.el.append(e); g.offs.push(() => e.remove()); let cur = null;
  return { say(key, on = true) { if (key !== cur) { cur = key; if (key) e.innerHTML = g.t(key).replace(/\*\*(.+?)\*\*/g, '<b style="font-weight:760;color:#1257e0">$1</b>'); } e.style.opacity = key && on ? 1 : 0; }, hide() { e.style.opacity = 0; }, remove() { e.remove(); } };
}
