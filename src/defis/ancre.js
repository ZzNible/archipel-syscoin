// "Keep or advance": cross the archipelago by swinging the anchor from one healthy Bitcoin block to the next, and hold it when in doubt.
// Rules used here (what a Sentry checks before it signs, design being integrated, not active on mainnet or testnet):
// the candidate is on Bitcoin's active chain, at most 36 blocks behind the tip, not before the previous reference, the tip is less than two hours old
// and no other branch ends within two blocks of the tip. One missing answer = KEEP. The vote opens five Syscoin blocks after the candidate (H+5).
import { THREE, PAL } from '../core/kit.js';
import { clamp, lerp } from '../core/noise.js';
import { Crossing, verdict, pads } from './ancre_sky.js';

const text = {
  fr: {
    _title: 'Garder ou avancer', _rule: 'Fais avancer l’ancre sur chaque bloc Bitcoin sain, et garde-la au moindre doute.', _how: 'Quand l’anneau se ferme : droite pour ADVANCE, gauche pour KEEP.', _learn: 'En cas de doute, KEEP : le repère Bitcoin reste, et Syscoin continue.',
    adv: 'avancer', keep: 'garder', early: 'Vote lancé d’avance : il ne peut plus changer.',
    l_ok: 'Chaîne saine', l_orphan: 'Branche abandonnée', l_rival: 'Deux branches presque à égalité', l_ghost: 'Hash inventé, hors de la chaîne', l_far: 'La pointe est trop loin', l_back: 'Le candidat recule', l_old: 'Bitcoin sans nouvelles', l_stub: 'Vieille branche, loin derrière', l_long: 'En retard, mais dans la limite',
    lag: '{n} blocs d’écart', age: '{h} h {m} sans bloc', gap: '−{n}', gap0: '=',
    orphan: 'Ce bloc est sur une branche abandonnée : KEEP.', ghost: 'Ce hash n’est dans aucune chaîne Bitcoin : KEEP.', rival: 'Une branche rivale à 2 blocs ou moins : KEEP.', old: 'Dernier bloc Bitcoin vieux de plus de 2 h : KEEP.', far: 'Plus de 36 blocs derrière la pointe : KEEP.', back: 'Un repère ne recule jamais : KEEP.',
    safe: 'Tout était sain : ADVANCE donne un repère plus récent.', stub: 'Une branche à 3 blocs derrière ne gêne plus : ADVANCE.', long: 'Jusqu’à 36 blocs derrière la pointe : ADVANCE.', young: 'Un bloc récent, moins de 2 h : ADVANCE.', late: 'Sans vote à temps, cette voix ne compte pas.',
  },
  en: {
    _title: 'Keep or advance', _rule: 'Move the anchor to every healthy Bitcoin block, and keep it at the slightest doubt.', _how: 'When the ring closes: right for ADVANCE, left for KEEP.', _learn: 'When in doubt, KEEP: the Bitcoin reference stays, and Syscoin goes on.',
    adv: 'move on', keep: 'hold', early: 'Vote cast early: it can no longer change.',
    l_ok: 'Healthy chain', l_orphan: 'Abandoned branch', l_rival: 'Two branches almost level', l_ghost: 'Made-up hash, off the chain', l_far: 'The tip is too far ahead', l_back: 'The candidate goes backward', l_old: 'No news from Bitcoin', l_stub: 'Old branch, far behind', l_long: 'Behind, but within the limit',
    lag: '{n} blocks behind', age: '{h} h {m} with no block', gap: '−{n}', gap0: '=',
    orphan: 'This block sits on an abandoned branch: KEEP.', ghost: 'This hash is in no Bitcoin chain: KEEP.', rival: 'A rival branch 2 blocks behind or less: KEEP.', old: 'The last Bitcoin block is over 2 h old: KEEP.', far: 'More than 36 blocks behind the tip: KEEP.', back: 'A reference never goes backward: KEEP.',
    safe: 'Everything was healthy: ADVANCE gives a newer reference.', stub: 'A branch 3 blocks behind is no threat: ADVANCE.', long: 'Up to 36 blocks behind the tip: ADVANCE.', young: 'A recent block, under 2 h: ADVANCE.', late: 'With no vote in time, this voice does not count.',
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
const ADV = /^(ok|stub|long|young|news|fade)$/, LABEL = { ok: 'l_ok', orphan: 'l_orphan', rival: 'l_rival', ghost: 'l_ghost', far: 'l_far', back: 'l_back', old: 'l_old', stub: 'l_stub', long: 'l_long' };

export const defi = {
  id: 'ancre', status: 'integration', seconds: 70, medals: [3500, 7000, 12000], text,
  async setup(g) {
    const lm = g.isle.landmark; lm.reset?.(); lm.main.visible = false; if (lm.tail) lm.tail.visible = false; g.offs.push(() => { lm.main.visible = true; if (lm.tail) lm.tail.visible = true; lm.reset?.(); }); g.env.target = 0.44; const tst = g.ui.$('#toast'); tst.style.top = g.portrait ? 'calc(70% + var(--st))' : '80%'; g.offs.push(() => { tst.style.top = ''; }); const sky = g.sky = new Crossing(g, { glide: 1.5 }), ring = g.ring.bind(g); g.ring = (at, c, o) => ring(at, c, { normal: sky.facing(), size: 4.6, dur: 0.55, ...o }); /* rings face the player instead of lying flat on the sea */ g.pads = pads(g, k => g.t(k)); g.pads.dim(0, 0);
    const a = g.int(0, 1) + 4; sky.set({ ref: 100, cand: { h: 103, on: 'a' }, a: { tip: 100 + a }, b: null, age: 12 }, 0.01); g.btop = 100 + a; g.ref = 100; await g.wait(1.2);
  },
  async run(g) {
    const sky = g.sky, P = g.pads; P.dim(1, 1); let n = 0, cur = null, t = 0, T = 3, busy = false, last = [], tags = []; const seen = new Set(), clear = () => { tags.forEach(x => x.remove()); tags = []; };
    // what comes next: first the plain cases with their name, then numbers and decoys, then things that change under your eyes, then a sprint
    const pick = () => {
      const k = g.k; if (n < 4) return ['ok', 'orphan', 'ok', 'rival'][n]; const sprint = g.left < 9.5; let bag;
      if (sprint) bag = [['ok', 5], ['orphan', 2], ['rival', 2], ['ghost', 1], ['stub', 1]]; else if (k < 0.32) bag = [['ok', 4], ['stub', 2], ['orphan', 2], ['rival', 1.6], ['ghost', 1.6], ['long', 1.3], ['old', 1.3]]; else if (k < 0.58) bag = [['ok', 3.2], ['stub', 1.5], ['long', 1.3], ['young', 1.2], ['orphan', 1.3], ['rival', 1], ['far', 1.5], ['back', 1.4], ['old', 1], ['grow', 1.6], ['fade', 1.4]]; else bag = [['ok', 3], ['stub', 1], ['long', 1.3], ['young', 1.3], ['news', 1.5], ['fade', 1.4], ['orphan', 1], ['ghost', 1], ['far', 1.3], ['back', 1], ['tick', 1.2], ['grow', 1.4], ['flip', 1.7]];
      const adv = x => ADV.test(x), run = last.length > 2 && last.slice(-3).every(x => adv(x) === adv(last[last.length - 1])), L = last[last.length - 1]; bag = bag.filter(([x]) => x !== L || x === 'ok').filter(([x]) => !run || adv(x) !== adv(L)); let r = g.rand() * bag.reduce((q, b) => q + b[1], 0); for (const [x, w] of bag) if ((r -= w) <= 0) return x; return bag[0][0];
    };
    const beat = () => { if (n < 4) return [3.5, 3.3, 3, 2.9][n]; if (g.left < 9.5) return 1.32; return lerp(2.55, 1.62, Math.pow(clamp((g.k - 0.15) / 0.7), 0.8)); };
    const next = (gap = 0, swap = false) => {
      if (!g.live) return; const kind = pick(); last.push(kind); cur = situation(g, kind, g.ref, g.btop, g.k > 0.55 ? 1 : 0); cur.id = ++n; T = beat(); const fresh = !seen.has(kind) && LABEL[kind]; if (fresh && n > 4) T += 0.75; seen.add(kind); t = -gap; cur.read = Math.min(0.42, T * 0.26); cur.voted = false; cur.tick = 0;
      sky.set(cur.s, Math.min(0.46, T * 0.27), swap); g.btop = cur.s.a.tip; g.sfx('whoosh', { d: 0.4 }); clear(); const s = cur.s;
      if (fresh) tags.push(g.tag(sky.at.cand, g.t(LABEL[kind]), { cls: ADV.test(kind) ? 'good' : 'bad', dy: g.portrait ? -2.7 : -2.45 }));
      if (s.tag === 'lag') tags.push(g.tag(g.portrait ? sky.at.cand : sky.at.cand, g.t('lag', { n: s.a.tip - s.cand.h }), { cls: 'big num', dy: 2.6 })); if (s.tag === 'age') { cur.ageTag = g.tag(sky.at.tip, '', { cls: 'num', dy: g.portrait ? 2.2 : -2.1 }); tags.push(cur.ageTag); }
      if (s.b && !fresh && s.cand.on === 'a') { cur.gapTag = g.tag(sky.at.rival, '', { cls: 'num', dy: -1.5 }); tags.push(cur.gapTag); }
      const v = verdict({ ...s, a: { tip: s.a.tip + cur.live.filter(e => e[1] === 'a').reduce((q, e) => q + e[2], 0) }, b: s.b && { ...s.b, tip: s.b.tip + cur.live.filter(e => e[1] === 'b').reduce((q, e) => q + e[2], 0) }, age: cur.live.some(e => e[1] === 'a') ? 0 : s.age + cur.live.filter(e => e[1] === 'age').reduce((q, e) => q + e[2], 0) }); cur.good = v === 'ok'; cur.ready = cur.live.length ? T - cur.live[cur.live.length - 1][0] + 0.08 : cur.read;
      if (n < 3) P.want(cur.good ? 1 : 1.12, cur.good ? 1.12 : 1); else P.want(1, 1);
    };
    const vote = async (dir, now = false) => {
      if (!cur || cur.voted || busy || !['left', 'right'].includes(dir)) return; const early = Math.min(0.42, T * 0.24); 
      // a vote cast before the ring closes leaves when signing opens: it is safe but plain, and it cannot follow a late change of Bitcoin
      if (!now && t < T - early) { if (t < cur.read * 0.5) return; if (cur.armed) { g.sfx('step'); return; } cur.armed = dir; P.press(dir); P.dim(dir === 'left' ? 1 : 0.4, dir === 'right' ? 1 : 0.4); sky.ret.u.uC.value.set(dir === 'left' ? PAL.sysLight : '#ff9d3a'); g.sfx('pick'); if (!g._early) { g._early = 1; g.toast('early'); } return; } if (cur.armed && !now) return;
      cur.voted = true; const d = Math.abs(t - T), q = now ? 'good' : d <= 0.1 ? 'perfect' : d <= 0.21 ? 'great' : 'good', why = verdict(cur.s), adv = dir === 'right', ok = adv === (why === 'ok'), at = sky.spot('cand'); if (!now) P.press(dir); P.want(1, 1); P.dim(1, 1); const lead = cur.s.b && cur.s.b.tip > cur.s.a.tip, C = cur;
      if (ok && adv) { g.ref = C.s.cand.h; sky.boat.pilot.emote('joy', 0.8); const loop = (g.combo + 1) % 8 === 0; await sky.advance({ good: 0.3, great: 0.7, perfect: 1 }[q], loop); if (loop) g.sfx('boost'); g.hit(q, { at: sky.spot('cand') }); g.sfx('hammer'); g.cam.shake(q === 'perfect' ? 0.2 : 0.12); if (lead) g.btop = C.s.b.tip; next(0, lead); }
      else if (ok) { sky.keep(why); g.hit(q, { at }); g.sfx('dock'); g.ring(sky.spot('ref'), PAL.sysLight, { size: 7, dur: 0.6 }); if (lead) g.btop = C.s.b.tip; next(0, !!lead); }
      else if (adv) { busy = true; P.dim(0.4, 0.4); g.miss(why, { at, cost: 3 }); sky.boat.pilot.emote('surprise', 1.2); await sky.slip(why); busy = false; P.dim(1, 1); if (lead) g.btop = C.s.b.tip; next(0.12, !!lead && why !== 'rival'); }
      else { g.miss(C.why || 'safe', { at, cost: 2 }); sky.keep('none'); next(0.15); }
    };
    g.gesture(d => { vote(d === 'tap' ? null : d).catch(() => {}); }, { sides: true, swipe: false }); next(0.1);
    g.on(dt => {
      if (!g.live || !cur) return; if (busy) { g.hint = { wait: true }; return; } t += dt; const s = cur.s, u = sky.ret.u; g.env.target = Math.min(1, lerp(0.44, 0.97, g.k));
      if (!cur.voted) {
        const k = clamp((t - cur.read * 0.6) / (T - cur.read * 0.6)); u.uK.value = k; u.uN.value = Math.floor(k * 5 + 0.001); u.uA.value = clamp((t + 0.05) / 0.2); if (u.uN.value > cur.tick && k < 1) { cur.tick = u.uN.value; g.sfx('tick', { pitch: cur.tick - 1 }); }
        while (cur.live.length && t >= T - cur.live[0][0]) { const [, what, m] = cur.live.shift(); if (what === 'age') s.age += m; else { sky.grow(what, m); if (what === 'a') g.btop = s.a.tip; g.burst(sky.spot(what === 'a' ? 'tip' : 'rival'), what === 'a' ? PAL.btcLight : '#ff4f6a', 12, { speed: 4, life: 0.5 }); } g.sfx('lamp', { pitch: what === 'a' ? 3 : 0 }); }
        if (cur.ageTag) { const m = Math.round(sky.age); cur.ageTag.set(g.t('age', { h: Math.floor(m / 60), m: String(m % 60).padStart(2, '0') })); } if (cur.gapTag && s.b) { const d = s.a.tip - s.b.tip; cur.gapTag.set(d > 0 ? g.t('gap', { n: d }) : d === 0 ? g.t('gap0') : '+' + -d); }
        if (cur.armed && t >= T) { vote(cur.armed, true).catch(() => {}); return; }
        if (t > T + 0.4) { cur.voted = true; g.miss('late', { at: sky.spot('cand'), cost: 2 }); sky.keep('none'); next(0.15); }
      }
      g.hint = cur.voted || t < cur.ready ? { wait: true } : { key: cur.good ? 'right' : 'left', in: T - t, id: 'v' + cur.id, bad: { key: cur.good ? 'left' : 'right' } };
    });
    await g.until(() => !g.live); clear(); P.remove();
  },
  async end(g) { const sky = g.sky; sky.ret.visible = sky.clock.visible = false; sky.boat.pilot.emote('joy', 3); sky.view = { x: 0, y: 1.5, z: 1.25, ly: 0.6 }; await g.wait(1.4); },
};
