// "Keep or advance": cross the archipelago by swinging the anchor from one healthy Bitcoin block to the next, and hold it when in doubt.
// Rules used here (what a Sentry checks before it signs, design being integrated, not active on mainnet or testnet):
// the candidate is on Bitcoin's active chain, at most 36 blocks behind the tip, not before the previous reference, the tip is less than two hours old
// and no other branch ends within two blocks of the tip. One missing answer = KEEP. The vote opens five Syscoin blocks after the candidate (H+5).
import { THREE, PAL } from '../core/kit.js';
import { clamp, lerp } from '../core/noise.js';
import { Crossing, verdict, pads } from './ancre_sky.js';

const text = {
  fr: {
    _title: 'Garder ou avancer', _rule: 'Fais avancer l’ancre sur chaque bloc Bitcoin sain. Au moindre doute, garde l’ancien [[btcc|repère]].', _how: 'Quand l’anneau se ferme, clique ou flèches : **AVANCER** à droite, **GARDER** à gauche.', _how_touch: 'Quand l’anneau se ferme, touche ou glisse : **AVANCER** à droite, **GARDER** à gauche.', _note: 'Pas encore en service : ce vote est en intégration.', _learn: 'Au moindre doute, les [[sentry|Sentries]] gardent l’ancien repère, et Syscoin continue.',
    b_keep: 'GARDER', s_keep: 'KEEP', b_adv: 'AVANCER', s_adv: 'ADVANCE', early: 'Vote lancé d’avance : il ne peut plus changer.',
    l_ok: 'Chaîne saine', l_orphan: 'Branche abandonnée', l_rival: 'Rivale à 2 blocs ou moins', l_ghost: 'Bloc inventé, hors de la chaîne', l_far: 'Trop loin : plus de 36 blocs', l_back: 'Plus ancien que le repère', l_old: 'Plus de 2 h sans nouveau bloc', l_stub: 'Rivale à 3 blocs ou plus : sans danger', l_long: 'En retard, mais 36 blocs au plus', l_young: 'Moins de 2 h : encore récent',
    l_grow: 'Attention, la rivale se rapproche', l_fade: 'La rivale décroche : bientôt 3 blocs', l_news: 'Un nouveau bloc arrive', l_tick: 'L’heure tourne : limite 2 h', l_flip: 'Attention, la rivale passe devant',
    lag: '{n} / 36 blocs', age: '{h} h {m} / 2 h', gap: 'à {n} blocs', gap1: 'à 1 bloc', gap0: 'à égalité', lead: 'devant !',
    orphan: 'Branche abandonnée : il fallait **garder**.', ghost: 'Ce bloc n’existe pas dans Bitcoin : il fallait **garder**.', rival: 'Rivale à 2 blocs ou moins : il fallait **garder**.', old: 'Plus de 2 h sans bloc Bitcoin : il fallait **garder**.', far: 'Plus de 36 blocs de retard : il fallait **garder**.', back: 'Un repère ne recule jamais : il fallait **garder**.',
    safe: 'Prudent : rien de perdu, le repère attend.', stub: 'Prudent. À 3 blocs ou plus, une rivale ne gêne plus.', long: 'Prudent. Jusqu’à 36 blocs de retard, tout va bien.', young: 'Prudent. Moins de 2 h, c’est encore récent.', late: 'Trop tard : cette voix ne compte pas.',
  },
  en: {
    _title: 'Keep or advance', _rule: 'Move the anchor to every healthy Bitcoin block. At the slightest doubt, keep the old [[btcc|reference]].', _how: 'When the ring closes, click or use the arrows: **ADVANCE** on the right, **KEEP** on the left.', _how_touch: 'When the ring closes, tap or swipe: **ADVANCE** on the right, **KEEP** on the left.', _note: 'Not live yet: this vote is still in integration.', _learn: 'At the slightest doubt, [[sentry|Sentries]] keep the old reference, and Syscoin goes on.',
    b_keep: 'KEEP', s_keep: 'old reference', b_adv: 'ADVANCE', s_adv: 'new reference', early: 'Vote cast early: it can no longer change.',
    l_ok: 'Healthy chain', l_orphan: 'Abandoned branch', l_rival: 'Rival 2 blocks behind or less', l_ghost: 'Made-up block, off the chain', l_far: 'Too far: more than 36 blocks', l_back: 'Older than the reference', l_old: 'Over 2 h without a new block', l_stub: 'Rival 3 blocks behind or more: no threat', l_long: 'Behind, but 36 blocks at most', l_young: 'Under 2 h: still recent',
    l_grow: 'Watch out, the rival is catching up', l_fade: 'The rival drops back: soon 3 blocks', l_news: 'A new block is coming', l_tick: 'Time is passing: limit 2 h', l_flip: 'Watch out, the rival takes the lead',
    lag: '{n} / 36 blocks', age: '{h} h {m} / 2 h', gap: '{n} behind', gap1: '1 behind', gap0: 'level', lead: 'ahead!',
    orphan: 'Abandoned branch: you had to **keep**.', ghost: 'This block is not in Bitcoin: you had to **keep**.', rival: 'Rival 2 blocks behind or less: you had to **keep**.', old: 'Over 2 h without a Bitcoin block: you had to **keep**.', far: 'More than 36 blocks behind: you had to **keep**.', back: 'A reference never goes backward: you had to **keep**.',
    safe: 'Careful: nothing lost, the reference waits.', stub: 'Careful. 3 blocks behind or more, a rival is no threat.', long: 'Careful. Up to 36 blocks behind is fine.', young: 'Careful. Under 2 h is still recent.', late: 'Too late: this voice does not count.',
  },
};

/** draws one situation after the last sure block `ref`, on top of a Bitcoin chain that already reaches `top`. Returns { s, ok, why, live: [[seconds before the vote, 'a' | 'b' | 'age', n]] } */
export function situation(g, kind, ref, top, hard = 0) {
  const lag = g.int(0, 2), up = n => Math.max(top + g.int(1, 2), ref + n); let a, s, live = [], why = null; const S = (cand, tip, x = {}) => ({ ref, cand: { on: 'a', ...cand }, a: { tip }, b: null, age: g.int(4, 45), ...x });
  switch (kind) {
    case 'stub': { a = up(7); const c = a - g.int(0, 1), d = g.int(3, 4); s = S({ h: c }, a, { b: { from: a - d - g.int(2, 3), tip: a - d } }); why = 'stub'; break; }
    case 'long': { const n = hard ? g.int(33, 36) : g.int(18, 28); a = Math.max(up(n + 3), top + 9); s = S({ h: a - n }, a, { tag: 'lag' }); why = 'long'; break; }
    case 'orphan': { a = up(7); const f = a - g.int(5, 6), c = f + g.int(1, 2); s = S({ h: c, on: 'b' }, a, { b: { from: f, tip: c } }); break; }
    case 'ghost': { a = up(5); s = S({ h: a - 2, on: 'x' }, a); break; }
    case 'rival': { a = up(5); const c = a - g.int(0, 1); s = S({ h: c }, a, { b: { from: c - g.int(1, 2), tip: a - g.int(0, 2) } }); if (s.b.tip <= s.b.from) s.b.tip = s.b.from + 1; break; }
    case 'far': { const n = hard ? g.int(37, 39) : g.int(40, 46); a = Math.max(up(n + 2), top + 9); s = S({ h: a - n }, a, { tag: 'lag' }); break; }
    case 'back': { a = Math.max(top, ref + 2); s = S({ h: ref - g.int(1, 3) }, a); break; }
    case 'old': a = up(4 + lag); s = S({ h: a - 1 - lag }, a, { age: g.int(12, 16) * 10 + 5, tag: 'age' }); break;
    case 'young': a = up(4 + lag); s = S({ h: a - 1 - lag }, a, { age: hard ? 115 : g.int(7, 10) * 10 + 5, tag: 'age' }); why = 'young'; break;
    // ----- things that change while you are deciding
    case 'grow': { a = up(6); const c = a - 1; s = S({ h: c }, a, { b: { from: a - 5, tip: a - 3 } }); live = [[0.72, 'b', 1]]; break; }
    case 'fade': { a = up(5); const c = a - 1; s = S({ h: c }, a, { b: { from: a - 4, tip: a - 2 } }); live = [[0.72, 'a', 1]]; why = 'stub'; break; }
    case 'news': a = up(5); s = S({ h: a - 2 }, a, { age: g.int(12, 15) * 10 + 5, tag: 'age' }); live = [[0.74, 'a', 1]]; why = 'young'; break;
    case 'tick': a = up(5); s = S({ h: a - 2 }, a, { age: 112, tag: 'age' }); live = [[0.95, 'age', 4], [0.7, 'age', 7]]; break;
    case 'flip': { a = up(5); const c = a - 1; s = S({ h: c }, a, { b: { from: a - 4, tip: a - 3 } }); live = [[0.98, 'b', 1], [0.84, 'b', 1], [0.7, 'b', 2]]; break; }
    default: a = up(3 + lag); s = S({ h: a - lag }, a); why = 'safe';
  }
  return { kind, s, live, why };
}

/** the cases where the right answer is ADVANCE */
const ADV = /^(ok|stub|long|young|news|fade)$/;

export const defi = {
  id: 'ancre', status: 'integration', statuses: ['integration'], gesture: 'tap', seconds: 70, medals: [4500, 8000, 11000], text,
  async setup(g) {
    const lm = g.isle.landmark; lm.reset?.(); lm.hang?.(false); lm.main.visible = false; if (lm.tail) lm.tail.visible = false; g.offs.push(() => { lm.main.visible = true; if (lm.tail) lm.tail.visible = true; lm.reset?.(); }); g.env.target = 0.44; g.messages({ wide: 'low', flat: 'low', port: 80 }); const sky = g.sky = new Crossing(g, { glide: 1.5 }), ring = g.ring.bind(g), low = g.portrait ? 0 : innerHeight < 480 ? 0.55 : 0.35; sky.view = { y: low, ly: low }; /* clear of the score */ g.ring = (at, c, o) => ring(at, c, { normal: sky.facing(), size: 4.6, dur: 0.55, ...o }); /* rings face the player instead of lying flat on the sea */ g.pads = pads(g, k => g.t(k)); g.pads.dim(0, 0);
    const a = g.int(0, 1) + 4; sky.set({ ref: 100, cand: { h: 103, on: 'a' }, a: { tip: 100 + a }, b: null, age: 12 }, 0.01); g.btop = 100 + a; g.ref = 100; await g.wait(1.2);
  },
  async run(g) {
    const sky = g.sky, P = g.pads, port = g.portrait, flat = !port && innerHeight < 480; P.dim(1, 1); let n = 0, cur = null, t = 0, T = 3, busy = false, last = [], tags = [], told = false; const seen = new Set(), clear = () => { tags.forEach(x => x.remove()); tags = []; };
    // what comes next: first the plain cases with their name, then numbers and decoys, then things that change under your eyes, then a sprint
    const pick = () => {
      const k = g.k; if (n < 4) return ['ok', 'orphan', 'ok', 'rival'][n]; const sprint = g.left < 9.5; let bag;
      if (sprint) bag = [['ok', 5], ['orphan', 2], ['rival', 2], ['ghost', 1], ['stub', 1]]; else if (k < 0.32) bag = [['ok', 4], ['stub', 2], ['orphan', 2], ['rival', 1.6], ['ghost', 1.6], ['long', 1.3], ['old', 1.3]]; else if (k < 0.58) bag = [['ok', 3.2], ['stub', 1.5], ['long', 1.3], ['young', 1.2], ['orphan', 1.3], ['rival', 1], ['far', 1.5], ['back', 1.4], ['old', 1], ['grow', 1.6], ['fade', 1.4]]; else bag = [['ok', 3], ['stub', 1], ['long', 1.3], ['young', 1.3], ['news', 1.5], ['fade', 1.4], ['orphan', 1], ['ghost', 1], ['far', 1.3], ['back', 1], ['tick', 1.2], ['grow', 1.4], ['flip', 1.7]];
      if (sprint) bag = bag.filter(([x]) => seen.has(x)); // nothing new in the last seconds
      const adv = x => ADV.test(x), run = last.length > 2 && last.slice(-3).every(x => adv(x) === adv(last[last.length - 1])), L = last[last.length - 1]; bag = bag.filter(([x]) => x !== L || x === 'ok').filter(([x]) => !run || adv(x) !== adv(L)); let r = g.rand() * bag.reduce((q, b) => q + b[1], 0); for (const [x, w] of bag) if ((r -= w) <= 0) return x; return bag[0][0];
    };
    const beat = () => { if (n < 4) return [3.5, 3.3, 3, 2.9][n]; if (g.left < 9.5) return 1.32; return lerp(2.55, 1.62, Math.pow(clamp((g.k - 0.15) / 0.7), 0.8)); };
    const next = (gap = 0, swap = false) => {
      if (!g.live) return; const kind = pick(); last.push(kind); cur = situation(g, kind, g.ref, g.btop, g.k > 0.55 ? 1 : 0); cur.id = ++n; T = beat(); const first = !seen.has(kind); if (first) T += 0.75; /* time to read its name and its limit */ if (g.helping) T += 0.6; if (first && kind === 'rival') cur.s.b.tip = cur.s.a.tip; /* the first rival is level: the plainest one, and far from the ring */ seen.add(kind); t = -gap; cur.read = Math.min(0.42, T * 0.26); cur.voted = false; cur.tick = 0;
      sky.set(cur.s, Math.min(0.46, T * 0.27), swap); g.btop = cur.s.a.tip; g.sfx('whoosh', { d: 0.4 }); clear(); if (!told) g.fresh(); else cur.hush = 0.9; told = false; /* a word about the last block never stays until the next answer */ const s = cur.s, low = port ? -2.6 : -2.75;
      if (s.tag === 'lag') tags.push(g.tag(sky.at.cand, g.t('lag', { n: s.a.tip - s.cand.h }), { cls: 'big num', dy: low })); if (s.tag === 'age') { cur.ageTag = g.tag(sky.at.tip, '', { cls: 'big num', dy: port ? 2.1 : -1.9, dx: port ? -30 : 0 }); tags.push(cur.ageTag); }
      const side = !port && s.b && s.cand.on === 'a' && !(flat && kind === 'rival'); /* the name of the case hangs under the block that makes it: the rival, or the block to judge */ if (first) tags.push(g.tag(side ? sky.at.rival : sky.at.cand, g.t('l_' + kind), { cls: ADV.test(kind) ? 'good' : 'bad', dx: side && flat ? -52 : 0, dy: side ? (flat ? -2.3 : -2) : low - (s.tag === 'lag' ? (port ? 1.1 : flat ? 1.15 : 0.75) : 0) }));
      if (s.b && s.cand.on === 'a') { cur.gapTag = g.tag(sky.at.rival, '', { cls: 'num', dy: -1.35 }); tags.push(cur.gapTag); }
      const v = verdict({ ...s, a: { tip: s.a.tip + cur.live.filter(e => e[1] === 'a').reduce((q, e) => q + e[2], 0) }, b: s.b && { ...s.b, tip: s.b.tip + cur.live.filter(e => e[1] === 'b').reduce((q, e) => q + e[2], 0) }, age: cur.live.some(e => e[1] === 'a') ? 0 : s.age + cur.live.filter(e => e[1] === 'age').reduce((q, e) => q + e[2], 0) }); cur.good = v === 'ok'; cur.ready = cur.live.length ? T - cur.live[cur.live.length - 1][0] + 0.08 : cur.read;
      if (n < 4 || g.helping) P.want(cur.good ? 1 : 1.12, cur.good ? 1.12 : 1); else P.want(1, 1);
    };
    /** at: when the finger came down, if it was a finger. A vote is judged on the press, whatever the time the finger stays */
    const vote = async (dir, now = false, at = t) => {
      if (!cur || cur.voted || busy || !['left', 'right'].includes(dir)) return; const early = Math.min(0.42, T * 0.24);
      // a vote cast before the ring closes leaves when signing opens: it is safe but plain, and it cannot follow a late change of Bitcoin
      if (!now && at < T - early) { if (at < cur.read * 0.5) return; if (cur.armed) { g.sfx('step'); return; } cur.armed = dir; P.press(dir); P.dim(dir === 'left' ? 1 : 0.4, dir === 'right' ? 1 : 0.4); sky.ret.u.uC.value.set(dir === 'left' ? PAL.sysLight : '#ff9d3a'); g.sfx('pick'); if (!g._early) { g._early = 1; g.toast('early'); } return; } if (cur.armed && !now) return;
      cur.voted = true; const d = Math.abs(at - T), q = now ? 'good' : d <= 0.1 ? 'perfect' : d <= 0.21 ? 'great' : 'good', why = verdict(cur.s), adv = dir === 'right', ok = adv === (why === 'ok'), spot = sky.spot('cand'); if (!now) P.press(dir); P.want(1, 1); P.dim(1, 1); const lead = cur.s.b && cur.s.b.tip > cur.s.a.tip, C = cur;
      if (ok && adv) { g.ref = C.s.cand.h; sky.boat.pilot.emote('joy', 0.8); const loop = (g.combo + 1) % 8 === 0; await sky.advance({ good: 0.3, great: 0.7, perfect: 1 }[q], loop); if (loop) g.sfx('boost'); g.hit(q, { at: sky.spot('cand') }); g.sfx('hammer'); g.cam.shake(q === 'perfect' ? 0.2 : 0.12); if (lead) g.btop = C.s.b.tip; next(0, lead); }
      else if (ok) { sky.keep(why); g.hit(q, { at: spot }); g.sfx('dock'); g.ring(sky.spot('ref'), PAL.sysLight, { size: 2.5, dur: 0.35 }); if (lead) g.btop = C.s.b.tip; next(0, !!lead); }
      else if (adv) { busy = true; P.dim(0.4, 0.4); clear(); g.miss(why, { at: spot, cost: 3 }); sky.boat.pilot.emote('surprise', 1.2); await sky.slip(why); busy = false; P.dim(1, 1); if (lead) g.btop = C.s.b.tip; next(0.12, !!lead && why !== 'rival'); }
      else { g.even(C.why || 'safe', { at: spot }); sky.keep('none'); told = true; next(0.3); } // careful for nothing: the reference waits, no harm done
    };
    const press = new Map(), down = e => { if (cur && !g.paused) press.set(e.clientX + ',' + e.clientY, { t, id: cur.id, on: true }); while (press.size > 8) press.delete(press.keys().next().value); }, up = () => { for (const p of press.values()) p.on = false; }, dom = g.app.input.dom; dom.addEventListener('pointerdown', down); addEventListener('pointerup', up); addEventListener('pointercancel', up); g.offs.push(() => { dom.removeEventListener('pointerdown', down); removeEventListener('pointerup', up); removeEventListener('pointercancel', up); });
    g.gesture((d, p) => { const q = press.get(p.x + ',' + p.y); if (q && cur && q.id !== cur.id) return; vote(d, false, q ? Math.max(q.t, t - 0.16) : t).catch(() => {}); }, { sides: true, swipe: true }); next(0.1);
    // every quarter of a minute, an island passes sharp behind the chain
    const eye = new THREE.Vector3(), fwd = new THREE.Vector3(), far = { p: new THREE.Vector3(), range: 30, blur: 0.5 }, look = () => { const cam = g.app.camera; cam.getWorldPosition(eye); cam.getWorldDirection(fwd); let best = null, top = 0.86; if (g.elapsed % 17 > 11) for (const I of Object.values(g.app.world.isles)) { const v = far.p.copy(I.pos).sub(eye), d = v.length(), k = v.dot(fwd) / d; if (d > 45 && d < 190 && k > top) { top = k; best = d; } } const z = best ? best * 0.5 + 12 : 34; far.p.copy(eye).addScaledVector(fwd, z); far.range = best ? z - 6 : 22; far.blur = best ? 0.42 : 0.5; }; look(); sky.sharp = far;
    g.on(dt => {
      if (!g.live || !cur) return; look(); if (busy) { g.hint = { wait: true }; return; } t += dt; const s = cur.s, u = sky.ret.u; g.env.target = Math.min(1, lerp(0.44, 0.97, g.k));
      if (cur.hush && t > cur.hush) { cur.hush = 0; g.fresh(); }
      if (!cur.voted) {
        const k = clamp((t - cur.read * 0.6) / (T - cur.read * 0.6)); u.uK.value = k; u.uN.value = Math.floor(k * 5 + 0.001); u.uA.value = clamp((t + 0.05) / 0.2); if (u.uN.value > cur.tick && k < 1) { cur.tick = u.uN.value; g.sfx('tick', { pitch: cur.tick - 1 }); }
        while (cur.live.length && t >= T - cur.live[0][0]) { const [, what, m] = cur.live.shift(); if (what === 'age') s.age += m; else { sky.grow(what, m); if (what === 'a') g.btop = s.a.tip; g.burst(sky.spot(what === 'a' ? 'tip' : 'rival'), what === 'a' ? PAL.btcLight : '#ff4f6a', 16, { speed: 5, life: 0.5 }); } g.sfx('lamp', { pitch: what === 'a' ? 3 : 0 }); }
        if (cur.ageTag) { const m = Math.round(sky.age); cur.ageTag.set(g.t('age', { h: Math.floor(m / 60), m: String(m % 60).padStart(2, '0') })); } if (cur.gapTag && s.b) { const d = s.a.tip - s.b.tip; cur.gapTag.set(d > 1 ? g.t('gap', { n: d }) : g.t(d === 1 ? 'gap1' : d === 0 ? 'gap0' : 'lead')); }
        if (cur.armed && t >= T) { vote(cur.armed, true).catch(() => {}); return; }
        const held = [...press.values()].some(q => q.on && q.id === cur.id && q.t > T - 0.42); if (t > T + (held ? 0.65 : 0.4)) { cur.voted = true; g.miss('late', { at: sky.spot('cand'), cost: 2 }); sky.keep('none'); told = true; next(0.15); }
      }
      g.hint = cur.voted || t < cur.ready ? { wait: true } : { key: cur.good ? 'right' : 'left', in: T - t, id: 'v' + cur.id, bad: { key: cur.good ? 'left' : 'right' } };
    });
    await g.until(() => !g.live); clear(); P.remove();
  },
  async end(g) { const sky = g.sky; sky.ret.visible = sky.clock.visible = false; sky.boat.pilot.emote('joy', 3); sky.view = { x: 0, y: 1.5, z: 1.25, ly: 0.6 }; await g.wait(1.4); },
};
