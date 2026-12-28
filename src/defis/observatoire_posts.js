// The five gestures of the journey, one at a time in front of the player: a budget, a strike, two branches, four lighthouses, a proof.
// A post receives a job (post.load), wakes up when it stands in front (post.start), and answers through post.on.hit / post.on.miss.
import { THREE, glow } from '../core/kit.js';
import { clamp, damp, lerp, smooth } from '../core/noise.js';
import { Lock, Links, MINT } from '../core/stage.js';
import { Dial } from '../core/stage_pieces.js';
import { once, lit } from '../core/stage_base.js';
import { tower } from '../levels/set_phares.js';
import { Ray } from '../levels/phares_parts.js';
import { stub } from '../levels/observatoire_parts.js';
import { patch } from '../core/env.js';
import { piece, tool } from '../core/stage_craft.js';
import { Anvil, footing, gantry, glass, loupe, medal, parapet, plinth, rack, reef, SILL } from './observatoire_ledge.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), TAU = Math.PI * 2, wrap = a => ((a + Math.PI) % TAU + TAU) % TAU - Math.PI, put = (m, x, y, z = 0) => { m.position.set(x, y, z); return m; };
/** speed of a decision: seconds since the post stood in front */
const quick = (s, a, b) => s < a ? 'perfect' : s < b ? 'great' : 'good';
const RED = '#ff3b55';

/** what every post shares */
function post(ctx, K, id) {
  const g = new THREE.Group(); K.S.add(g);
  const P = { id, g, ready: false, active: false, dark: false, fuse: 1, n: 0, k: 0, on: { hit() {}, miss() {} }, kind: 'press', job: null, press() {}, release() {}, choose() {}, show() {}, draw() {}, hint: () => ({ wait: true }) };
  /** a point of the post on the stage ; while it is not in front, its place in the row of tools */
  P.at = (x = 0, y = 0, z = 0.5) => P.away > 0.4 ? K.place(id) : V(x, y, z).multiplyScalar(K.q).add(g.position);
  P.load = job => { P.job = job; P.ready = true; P.n++; P.show(job); };
  P.start = () => { if (!P.ready || P.active) return; P.active = true; P.tg = null; P.t0 = ctx.time; };
  P.end = q => { P.active = P.ready = false; P.on.hit(q, P); }; P.fail = (key, more) => P.on.miss(key, P, more); P.age = () => ctx.time - (P.t0 || 0);
  /** seconds until the ideal moment, negative just after it; a new moment is chosen after a move, or when the last one is long gone */
  P.plan = next => { const now = ctx.time; if (P.tg == null || now - P.tg > 0.6) P.tg = now + next(); else if (P.tg - now > 0.05) { const e = now + next(); if (Math.abs(e - P.tg) < 0.3) P.tg = e; } return P.tg - now; };
  return P;
}

// ---------- does this request fit in what is left? Its payments stand above the places that are still free ----------
export function pali(ctx, K) {
  const P = post(ctx, K, 'pali'), STEP = 0.272, X = i => (i - 5.5) * STEP, UP = 0.55, LOW = -0.35, on = glass('#7d55f5', 0.62), off = new THREE.MeshStandardMaterial({ color: '#17131f', roughness: 0.9 }), wordM = patch(new THREE.MeshStandardMaterial({ color: '#f3ead6', emissive: '#f3ead6', emissiveIntensity: 0.26, roughness: 0.9 }), { rim: 0, key: 'ob-slip', surf: 'float w_ = vOP.y*13.0 + 0.55*sin(vOP.x*47.0 + 1.5*sin(vOP.x*19.0)); float i_ = smoothstep(0.42, 0.18, abs(w_))*step(abs(vOP.x), 0.22); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.03, 0.04, 0.10), i_*0.9); totalEmissiveRadiance *= 1.0 - i_*0.9;' }); P.g.add(rack(Array.from({ length: 10 }, (_, i) => X(i)), LOW, 0.234, 0.302)); ctx.offs.push(() => { on.dispose(); off.dispose(); wordM.dispose(); });
  const cells = Array.from({ length: 10 }, (_, i) => { const m = new THREE.Mesh(K.box(0.232, 0.30, 0.16, 0.06), on); P.g.add(put(m, X(i), LOW)); return m; }), coins = Array.from({ length: 12 }, () => { const p = K.S.pearl({ ours: false, r: 0.115 }); P.g.add(p); p.visible = false; return p; }), words = Array.from({ length: 12 }, (_, i) => { const m = new THREE.Mesh(K.box(0.62, 0.15, 0.06, 0.05), wordM); P.g.add(put(m, (i % 4 - 1.5) * 0.74, UP + 0.27 - Math.floor(i / 4) * 0.27)); m.visible = false; return m; });
  let out = 0, dir = 0, took = false, born = 9; const T = [null, null], tag = (i, s, y) => { const at = V(0, y, 0); T[i]?.remove(); T[i] = s ? ctx.tag(at, s, { line: false }) : null; if (T[i]) T[i].home = at; };
  Object.assign(P, { kind: 'choice', rem: 100, free: 10 });
  P.budget = (n, quiet) => { P.rem = n; if (!quiet && n >= 100) ctx.sfx('drop'); };
  P.show = () => { out = 0; dir = 0; born = 0; took = false; };
  P.choose = d => { if (!P.active) return; const j = P.job, ok = (d > 0) === j.ok; dir = d; out = 0.001; took = ok && d > 0; ctx.sfx(d > 0 ? 'tap' : 'page'); if (ok) P.end(quick(P.age(), 0.8, 1.5)); else { P.active = P.ready = false; P.fail(j.phrase ? 'm_phrase' : d > 0 ? 'm_over' : 'm_shy', { n: P.rem }); } };
  P.hint = () => ({ do: () => P.choose(P.job.ok ? 1 : -1), id: 'ask' + P.n, bad: { do: () => P.choose(P.job.ok ? -1 : 1) } });
  P.draw = (dt, t, front) => {
    born += dt; if (out) out += dt; const j = P.job, live = !!j && (P.ready || out > 0 && out < 0.8), n = live && !j.phrase ? j.amt / 10 : 0, e = smooth(0.05, 0.5, out), first = Math.round((100 - P.rem) / 10); P.free = damp(P.free, P.rem / 10, 9, dt);
    // the places already taken are on the left: the request stands above the free ones
    const base = took ? P.base : (P.base = first); cells.forEach((c, i) => { const w = i >= (took && out < 0.45 ? P.base : first); c.material = w ? on : off; c.scale.z = w ? 1 : 0.15; c.position.z = w ? -0.055 : -0.125; });
    coins.forEach((c, i) => { c.visible = i < n && e < 0.99; if (!c.visible) return; const k = smooth(0, 1, clamp(born * 5 - i * 0.18)), x = X(i + (took ? base : Math.min(base, 12 - n))); c.position.set(x + (took ? 0 : dir * e * (dir > 0 ? 0.2 : 1.6)), lerp(UP, took ? LOW : UP + (dir ? 0.25 : 0), e) + (1 - k) * 0.4 + Math.sin(t * 2 + i * 0.5) * 0.012, 0.10); c.scale.setScalar(Math.max(0.01, k * (1 - (took ? 0.4 : 1) * e))); });
    words.forEach((w, i) => { const k = smooth(0, 1, clamp(born * 5 - i * 0.12)) * (1 - e); w.visible = live && !!j.phrase && k > 0.01; w.scale.setScalar(Math.max(0.01, k)); });
    const s0 = !front || !live || e > 0.3 ? '' : j.phrase ? `${ctx.t('c_phrase1')} ${ctx.t('c_phrase2')}` : `${j.amt} SYS`, s1 = front ? `${Math.round(P.rem)} SYS` : ''; if (s0 !== P.s0) { P.s0 = s0; tag(0, s0, 0); } if (s1 !== P.s1) { P.s1 = s1; tag(1, s1, 0); } T[0]?.pos.copy?.(P.at(0, j?.phrase ? UP + 0.62 : UP + 0.42, 0)); T[1]?.pos.copy?.(P.at(0, LOW - 0.42, 0));
  };
  ctx.offs.push(() => T.forEach(x => x?.remove())); return P;
}

// ---------- the strike: the needle has to be in the blue ----------
export function forge(ctx, K) {
  const P = post(ctx, K, 'forge'), size = 1.12, b = K.S.block({ kind: 'clear', size, pays: 3, seed: 11 }), h = stub(K.S.hammer({ size: 0.60 }), 0.8), d = new Dial((ctx.portrait ? 1.40 : 1.20) * K.q); P.g.add(b, h, d, Anvil(-0.35 - size / 2, 1.36)); put(b, 0, -0.35); put(h, 0, -0.35 + size / 2 + 0.03); put(d, 0, -0.35, 0.8); h.rest = null; for (let i = 0; i < 3; i++) b.put(i, 0);
  Object.assign(P, { gems: 0, a: 0, cool: 0 }); let hv = 0, hot = 0, half = 0.4; const have = [0, 0, 0]; let done = 0;
  P.show = j => { half = j.half; P.a = j.zone - j.dir * j.w * j.lead; };
  P.press = () => { if (!P.active || P.cool > 0) return; P.tg = null; const j = P.job, e = Math.abs(wrap(P.a - j.zone)); hv = 1; P.cool = 0.32; ctx.sfx('hammer'); ctx.cam.shake(0.1); if (e <= j.half + 0.02) { hot = 1; done = 0.001; P.end(e <= j.heart + 0.015 ? 'perfect' : e <= j.half * 0.6 ? 'great' : 'good'); } else P.fail('m_out'); };
  P.eta = () => P.plan(() => { const j = P.job; return ((j.zone - P.a) * j.dir % TAU + TAU) % TAU / j.w; });
  P.hint = () => ({ do: P.press, in: P.eta(), id: 'strike' + P.n, bad: { do: () => { P.slip = 0.42 * P.job.half * 2.4 / P.job.w + 0.12; } } });
  P.draw = (dt, t) => {
    const j = P.job; P.cool -= dt; if (P.active && j) { P.a += j.w * j.dir * dt; if (j.drift) j.zone += Math.sin((t - P.t0) * 1.7) * j.drift * dt; if (P.slip > 0 && (P.slip -= dt) <= 0) P.press(); } if (j) { half = damp(half, j.half, 8, dt); d.set(((P.a / TAU) % 1 + 1) % 1, ((j.zone / TAU) % 1 + 1) % 1, half / TAU, Math.abs(wrap(P.a - j.zone)) <= j.half ? 1 : 0); }
    K.of.dial = damp(K.of.dial || 0, P.active ? 1 : P.ready ? 0.55 : 0, 9, dt); d.show(K.of.dial * P.k);
    // struck: the block turns blue and leaves ; the next one is glass again
    if (done) { done += dt; const k = smooth(0, 0.22, done), q = smooth(0.38, 0.62, done); b.tint('sys', Math.min(0.999, k)); b.clear(1 - k); b.fade(q); if (done > 0.66) { done = 0; b.tint('clear', 1).clear(1); } } else b.fade(P.gems > 0 ? Math.max(0, b.u.uFade.value - dt * 6) : Math.min(1, b.u.uFade.value + dt * 6));
    for (let i = 0; i < 3; i++) { have[i] = done ? have[i] : P.gems > i ? Math.min(1, have[i] + dt * 3) : 0; b.put([0, 1, 2][i], have[i]); }
    hv = Math.max(0, hv - dt * 3.4); const down = hv > 0.7 ? (1 - hv) / 0.3 : hv / 0.7; h.up = 1 - smooth(0, 1, hv > 0 ? down : 0); hot = damp(hot, 0, 5, dt); b.lit(0.06 + hot * 0.9);
  };
  ctx.offs.push(() => d.dispose()); return P;
}

// ---------- two branches: which one carries the most work? ----------
export const BULK = { 1: 0.46, 3: 0.72, 9: 1.04 };
export function fourches(ctx, K) {
  const P = post(ctx, K, 'fourches'), FLOOR = -1.5, SX = 0.92, pool = Array.from({ length: 11 }, (_, i) => { const b = K.S.block({ size: 1, pays: 4, seed: 20 + i }); b.fade(1); b.at = null; P.g.add(b); return b; }), mine = K.S.block({ kind: 'sys', size: 0.46, pays: 3, seed: 4 }), wires = [-1, 1].map(s => { const w = new Links({ size: 0.62, cut: () => L.filter(b => b.at?.s === s && b.u.uFade.value < 0.6) }); w.k(0); P.g.add(w, footing(s * SX)); return w; }); P.g.add(mine); [...pool, mine].forEach(b => b.thread('y')); mine.fade(1); mine.lit(0.35);
  let L = [], grey = 0, hop = 0, hopTo = 0, seen = 0; Object.assign(P, { kind: 'choice', gems: 0 }); ctx.offs.push(() => wires.forEach(w => w.dispose()));
  P.show = j => { grey = hop = hopTo = seen = 0; L = []; pool.forEach(b => { b.fade(1); b.at = null; }); let n = 0; for (const [s, list] of [[-1, j.L], [1, j.R]]) { let y = FLOOR; for (const w of list) { const b = pool[n++], z = BULK[w.w]; b.tint(w.crack ? 'bad' : 'sys', 1); b.heavy(w.w === 9 ? 1 : w.w === 3 ? 0.35 : 0); b.mint(w.gold ? 1 : 0); b.scale.setScalar(z / b.body.scale.x); b.at = { s, y: y + z / 2, i: n }; L.push(b); y += z + 0.10; } wires[s < 0 ? 0 : 1].top = y; } };
  P.clear = () => { L.forEach(b => { b.gone = true; }); };
  P.choose = d => { if (!P.active) return; const j = P.job, ok = d === j.right; grey = -j.right; hopTo = ok ? d : 0; ctx.sfx(ok ? 'lock' : 'close'); if (ok) P.end(quick(P.age(), 0.85, 1.6)); else P.fail(j.why); };
  P.hint = () => ({ do: () => P.choose(P.job.right), id: 'weigh' + P.n, bad: { do: () => P.choose(-P.job.right) } });
  P.draw = (dt, t) => {
    seen += dt; hop = damp(hop, hopTo, 10, dt); let gr = 0; for (const b of L) { const a = b.at, k = smooth(0, 1, clamp(seen * 5 - a.i * 0.25)); if (grey === a.s) { b.g = Math.min(1, (b.g || 0) + dt * 4); gr = b.g; } else b.g = 0; if (b.g) b.tint('old', b.g * 0.999); if (b.gone) b.out = Math.min(1, (b.out || 0) + dt * 4); else b.out = 0; b.position.set(a.s * SX, a.y + (1 - k) * 0.7 - b.g * b.g * 0.35, 0); b.fade(Math.max(1 - k, b.out, b.g * 0.55)); if (b.g === 0 && b.from) { b.from = null; } }
    if (L.length && L[0].gone && L[0].out >= 1) { L.forEach(b => { b.gone = false; }); L = []; } wires.forEach((w, i) => { const s = i ? 1 : -1, on = L.length && !L[0].gone ? 1 : 0; w.kv = damp(w.kv || 0, on * (grey === s ? 0.15 : 1), 8, dt); w.k(w.kv); if (w.top !== w.was) { w.was = w.top; w.set([[s * SX, SILL + 0.06, 0], [s * SX, w.top - 0.10, 0]]); } });
    const top = hopTo ? wires[hopTo > 0 ? 1 : 0].top + 0.23 : 0, h = Math.abs(hop), f = mine.u.uFade.value; mine.position.set(hop * SX, lerp(-0.55 + Math.sin(t * 2) * 0.03, top, h) + Math.sin(h * Math.PI) * 0.45, 0.25 * (1 - h)); mine.fade(damp(f, P.gems > 0 && !(L.length && L[0].gone) ? 0 : 1, 10, dt)); for (let i = 0; i < 3; i++) mine.put(i, i < P.gems ? 1 : 0); void gr;
  };
  return P;
}

// ---------- the lighthouses: hold, and let go when three out of four agree ----------
export function phares(ctx, K) {
  const P = post(ctx, K, 'phares'), Z = 0.20, SPOT = [[-1.34, 0], [-0.70, -1.6], [0.70, -1.6], [1.34, 0]], FLOOR = -1.62, TOP = 1.02, B = 0.64, L = [7.4, 8.6, 8.0, 7.0].map((h, i) => { const w = tower(h); w.resize(Z); put(w, SPOT[i][0], FLOOR, SPOT[i][1]); P.g.add(w, reef(SPOT[i][0], SPOT[i][1], i * 1.9 + 0.4, [1.02, 1.10, 1.06, 1][i])); return w; }), rays = L.map((w, i) => { const y = new Ray(w.eye.clone().multiplyScalar(Z).add(w.position), V((i - 1.5) * 0.06, TOP - B * 0.42, 0.05), { width: 0.032 }); P.g.add(y); return y; });
  const pool = Array.from({ length: 7 }, (_, i) => { const b = K.S.block({ size: B, pays: 3, seed: 50 + i }); b.fade(1); P.g.add(b); return b; }), ring = new Lock(B); P.g.add(ring); ring.ring.rotation.y = Math.PI; ring.rotation.x = -0.40; ctx.offs.push(() => { rays.forEach(y => y.dispose()); ring.dispose(); });
  Object.assign(P, { kind: 'hold', pile: [], held: false, t: 0, lv: [0, 0, 0, 0] }); let seal = 0, closed = 0; const flying = [];
  const count = () => { const j = P.job; let n = 0; j.t.forEach((x, k) => { if (P.t >= x && !j.wrong.includes(j.order[k])) n++; }); return n; }, third = () => { const j = P.job; let n = 0; for (const [k, x] of j.t.entries()) if (!j.wrong.includes(j.order[k]) && ++n === 3) return x; return 9; };
  /** a block of n payments joins the ones that wait for the lock */
  P.push = n => { const b = pool.find(q => !q.used); if (b) { b.used = true; b.mint(0); b.k = 0; b.y = TOP + 0.9; b.show(n, false); } P.pile.push({ n, b }); };
  /** they leave together, locked */
  P.fly = list => { flying.push(...list.filter(q => q.b).map((q, i) => ({ b: q.b, t: -0.30 - i * 0.05, y: q.b.y }))); };
  P.press = () => { if (!P.active || P.held) return; if (P.cool > 0) { P.want = true; ctx.sfx('step'); return; } P.want = false; P.held = true; P.t = 0; ctx.sfx('charge', { d: 1.1 }); }; // a press made during the pause counts as soon as the pause ends
  P.release = () => { P.want = false; if (!P.held) return; P.held = false; if (!P.active || P.t < 0.2) return; const n = count(); if (n >= 3) { const e = P.t - third(); seal = 1; ctx.sfx('lock'); ctx.cam.shake(0.16); P.end(e < 0.24 ? 'perfect' : e < 0.55 ? 'great' : 'good'); } else { P.cool = 0.28; P.tries++; P.fail(P.job.wrong.length && P.job.t.filter(x => P.t >= x).length >= 3 ? 'm_other' : 'm_two', { n }); } };
  P.hint = () => P.held ? { do: P.release, in: third() + 0.07 - P.t, id: 'seal' + P.n + P.tries, bad: { do: () => {} } } : { do: () => P.press(), id: 'hold' + P.n + (P.tries || 0), bad: { do: () => { P.press(); P.slip = P.job.t[1] + 0.12; } } };
  P.show = () => { P.tries = 0; P.held = P.want = false; P.t = 0; };
  P.draw = (dt, t) => {
    const j = P.job; P.cool = (P.cool || 0) - dt; if (P.want && P.active && P.cool <= 0) P.press(); if (P.held && j) { const n0 = count(); P.t += dt; const n1 = count(); if (n1 > n0) { ctx.sfx('tick', { pitch: 2 + n1 * 4 }); if (n1 === 3) ctx.sfx('good', { pitch: 5 }); } if (P.slip && P.t > P.slip) { P.slip = 0; P.release(); } if (P.held && P.t > j.t[3] + j.slack) { P.held = false; P.cool = 0.28; P.tries++; P.fail('m_late'); } }
    const lit_ = i => j && (P.held || seal > 0.3) && P.t >= j.t[j.order.indexOf(i)]; let good = 0; L.forEach((w, i) => { const on = lit_(i), bad = j?.wrong.includes(i), y = rays[i]; if (on && !bad) good++; P.lv[i] = damp(P.lv[i], on && !P.dark ? 1 : 0, 16, dt); w.set(on && !bad && !P.dark ? 1 : 0); if (on && y.bad !== bad) { y.bad = bad; for (const q of [y.line, y.air]) q.color(bad ? RED : '#1fc896'); } y.k(P.lv[i]).go(P.lv[i]); w.tick(dt); });
    closed = damp(closed, seal > 0.3 || flying.some(f => f.t < 0) ? 1 : 0, 14, dt); seal = damp(seal, 0, 2.2, dt); const any = P.pile.length || flying.some(f => f.t < 0); ring.visible = !!any; ring.set(0.62 + 0.13 * Math.min(3, good) * (1 - closed) + 0.38 * closed); ring.clip(closed); ring.position.set(0, TOP + lerp(B * 0.98, B * 0.13, closed), 0); ring.m.emissiveIntensity = 0.30 + 0.16 * good + 0.5 * closed;
    const N = P.pile.length, gap = Math.min(B * 1.18, 2.35 / Math.max(1, N)), s = Math.min(1, gap / (B * 1.18)); P.pile.forEach((q, i) => { const b = q.b; if (!b) return; b.k = damp(b.k, 1, 9, dt); b.y = damp(b.y, TOP - (N - 1 - i) * gap, 11, dt); b.position.set(0, b.y, 0); b.scale.setScalar(damp(b.scale.x, i === N - 1 ? 1 : s, 11, dt)); b.fade(1 - b.k); b.lit(0.10 * good); });
    for (const f of [...flying]) { f.t += dt; const b = f.b, k = clamp(f.t / 0.5); b.mint(clamp((f.t + 0.32) * 7)); b.position.set(0, f.y + k * k * 1.6, 0); b.fade(k); if (k >= 1) { b.used = false; flying.splice(flying.indexOf(f), 1); } }
  };
  return P;
}

// ---------- the proofs: only the shape made for this batch fits its place ----------
export function genesis(ctx, K) {
  const P = post(ctx, K, 'genesis'), ROW = 0.92, LOT = -0.75, GAP = 0.86, N = 5; const poly = (n, r, a0 = 0, in0 = 0) => { const s = new THREE.Shape(); for (let i = 0; i < n; i++) { const a = a0 + i / n * TAU, q = in0 && i % 2 ? r * in0 : r; s[i ? 'lineTo' : 'moveTo'](Math.sin(a) * q, Math.cos(a) * q); } s.closePath(); return s; }, SH = [r => poly(40, r), r => poly(4, r * 1.22, Math.PI / 4), r => poly(3, r * 1.26), r => poly(10, r * 1.24, 0, 0.52)];
  const solid = SH.map((f, i) => once('ob-sh' + i, () => { const g = new THREE.ExtrudeGeometry(f(0.185), { depth: 0.09, bevelEnabled: true, bevelSize: 0.030, bevelThickness: 0.055, bevelOffset: 0, bevelSegments: 1, curveSegments: 12 }); g.translate(0, i === 2 ? -0.04 : 0, -0.045); return g; })), good = glass(MINT, 0.46), wrong = glass(RED, 0.46), white = lit('#f4f8ff', 0.45), dark = new THREE.MeshBasicMaterial({ color: '#140a3c', toneMapped: false }), lip = SH.map((f, i) => once('ob-lip' + i, () => { const s = f(0.335); s.holes.push(new THREE.Path(f(0.280).getPoints().reverse())); return piece(new THREE.ExtrudeGeometry(s, { depth: 0.030, bevelEnabled: true, bevelSize: 0.008, bevelThickness: 0.010, bevelSegments: 1 }), 'silver', { rub: 0.6 }); }));
  const lot = K.S.block({ kind: 'nevm', size: 1.25, pays: 0, seed: 8 }); lot.show(0, false); P.g.add(put(lot, 0, LOT)); const holes = SH.map((f, i) => { const g = new THREE.Group(), y = i === 2 ? -0.06 : 0; g.add(put(new THREE.Mesh(lip[i], tool()), 0, y, -0.012), put(new THREE.Mesh(new THREE.ShapeGeometry(f(0.290), 24), dark), 0, y, 0.004)); g.visible = false; P.g.add(put(g, 0, LOT, 0.632)); return g; });
  const cross = [-1, 1].map(s => { const b = new THREE.Mesh(K.box(0.34, 0.07, 0.05, 0.022), white); b.rotation.z = s * Math.PI / 4; b.position.z = 0.10; return b; }), pool = Array.from({ length: N }, () => { const g = new THREE.Group(), m = new THREE.Mesh(solid[0], good), x = new THREE.Group(); cross.forEach(c => x.add(c.clone())); g.add(m, x); g.visible = false; P.g.add(g); return Object.assign(g, { m, x }); });
  const hoop = loupe(0.40); P.g.add(put(hoop, 0, ROW, 0), gantry(ROW, 1.6), plinth(LOT - 0.625, 1.34)); ctx.offs.push(() => { [good, wrong, white, dark].forEach(m => m.dispose()); holes.forEach(h => h.children[1].geometry.dispose()); });
  Object.assign(P, { t: 0 }); let drop = null, hk = 0, on = 0; const X = i => P.job.v * P.t - GAP * i - P.job.x0;
  P.show = j => { P.t = 0; P.cool = 0; holes.forEach((h, i) => { h.visible = i === j.shape; }); drop = null; }; P.hide = () => { P.off = true; };
  /** the row slows down where it is */
  P.slower = k => { const j = P.job, v = j.v * k; P.t = P.t * j.v / v; j.v = v; };
  const item = i => { const L = P.job.list; return L[((i % L.length) + L.length) % L.length]; }, fits = q => q.shape === P.job.shape && !q.broken, near = () => Math.round((P.job.v * P.t - P.job.x0) / GAP), dress = (m, q) => { m.m.geometry = solid[q.shape]; m.m.material = q.broken ? wrong : good; m.x.visible = !!q.broken; m.visible = true; };
  P.press = () => { if (!P.active || drop || P.cool > 0) return; P.tg = null; const i = near(), x = i < 0 ? 9 : X(i), a = Math.abs(x); hk = 1; if (a > 0.32) { ctx.sfx('tick', { pitch: -4 }); return; } const q = item(i); drop = { i, x, q, t: 0, ok: fits(q) }; ctx.sfx('drop'); if (drop.ok) P.end(a < 0.09 ? 'perfect' : a < 0.19 ? 'great' : 'good'); else P.fail(q.broken ? 'm_fake' : 'm_batch'); };
  P.eta = () => P.plan(() => { for (let i = Math.max(0, near() - 1); i < near() + 14; i++) if (fits(item(i))) { const e = -X(i) / P.job.v; if (e > 0.01) return e; } return 9; });
  P.hint = () => drop ? { wait: true } : { do: P.press, in: P.eta(), id: 'proof' + P.n, bad: { do: () => { P.slip = 1; } } };
  P.draw = (dt, t) => {
    const j = P.job, live = !!j && (P.ready || !!drop); P.cool = (P.cool || 0) - dt; hk = damp(hk, 0, 7, dt); hoop.scale.setScalar(1 + hk * 0.14); on = damp(on, live ? 1 : 0, 8, dt); lot.fade(1 - on * 0.999); if (!live) holes.forEach(h => { h.visible = false; }); let n = 0;
    if (live) { if (P.active || drop) P.t += dt * (drop ? 0.25 : 1); if (P.slip && !drop) { const i = near(); if (i >= 0 && Math.abs(X(i)) < 0.1 && !fits(item(i))) { P.slip = 0; P.press(); } } for (let i = Math.max(0, near() - 2); i <= near() + 2 && n < N; i++) { if (drop?.i === i) continue; const x = X(i); if (Math.abs(x) > 1.5) continue; const m = pool[n++]; dress(m, item(i)); m.position.set(x, ROW, 0); m.rotation.set(0, Math.sin(t * 1.4 + i) * 0.14, 0); m.scale.setScalar(Math.max(0.01, smooth(1.5, 1.2, Math.abs(x)))); } }
    if (drop && n < N) { drop.t += dt; const m = pool[n++], k = Math.min(1, drop.t / 0.2); dress(m, drop.q); m.rotation.set(0, 0, 0); if (drop.ok) { m.position.set(lerp(drop.x, 0, k), lerp(ROW, LOT, k * k), lerp(0.2, 0.66, k)); m.scale.setScalar(1 + 0.36 * k); if (k >= 1) lot.lit(0.6 * (1 - clamp((drop.t - 0.2) / 0.4))); if (k >= 1 && !drop.hit) { drop.hit = true; ctx.sfx('lock'); } if (drop.t > 0.66) { drop = null; lot.lit(0); } } else { const q = Math.min(1, drop.t / 0.17), z = Math.max(0, drop.t - 0.17); m.position.set(lerp(drop.x, 0, q) + z * 1.8, z ? 0.25 + z * 2.6 - z * z * 9 : lerp(ROW, 0.25, q * q), 0.3 + z); m.rotation.z = -z * 6; m.scale.setScalar(Math.max(0.01, 1 - z * 1.7)); if (drop.t > 0.75) drop = null; } }
    for (let i = n; i < N; i++) pool[i].visible = false;
  };
  return P;
}

// ---------- the row of five tools: which one is lit, how long it will wait ----------
class Mark extends THREE.Group {
  constructor(it, r) {
    super(); this.r = r; this.it = it; this.add(it); this.v = 0; this.u = { uF: { value: 1 }, uK: { value: 0.2 }, uC: { value: new THREE.Color(MINT) } };
    this.halo = glow('#cfe4ff', r * 4.2, 0); this.back = medal(); this.ring = new THREE.Mesh(once('ob-ring', () => new THREE.RingGeometry(0.935, 1.045, 96)), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, toneMapped: false, uniforms: this.u, vertexShader: 'varying vec2 vP; void main(){ vP = position.xy; gl_Position = projectionMatrix*modelViewMatrix*vec4(position, 1.0); }', fragmentShader: 'varying vec2 vP; uniform float uF, uK; uniform vec3 uC; void main(){ float a = fract(atan(vP.x, vP.y)/6.28318), on = step(a, uF), r = length(vP); gl_FragColor = vec4(mix(vec3(0.42, 0.50, 0.66), uC*(0.86 + 0.30*smoothstep(0.045, 0.0, abs(r - 0.985))), on), mix(0.16, 1.0, on)*uK); }' })); for (const [o, z] of [[this.back, -0.75], [this.halo, -0.70], [this.ring, -0.72]]) o.position.z = z * r; this.back.scale.setScalar(r); this.ring.scale.setScalar(r); this.halo.renderOrder = 0; this.ring.renderOrder = 2; this.add(this.back, this.halo, this.ring);
  }
  tick(dt, t, P, front) { const w = P.ready || P.active, lively = w && !P.dark; this.v = damp(this.v, lively ? 1 : 0, 9, dt); this.u.uF.value = lively ? P.fuse : 0; this.u.uK.value = P.dark ? 0.15 : 0.45 + 0.55 * this.v; this.u.uC.value.set(P.fuse < 0.35 ? RED : MINT); const hurry = lively && !front ? 0.06 * Math.sin(t * (P.fuse < 0.35 ? 13 : 5)) : 0; this.it.scale.setScalar((0.72 + 0.28 * this.v) * (P.dark ? 0.8 : 1) * (1 + hurry)); this.scale.setScalar(damp(this.scale.x, front ? 1.16 : 1, 9, dt)); this.halo.material.opacity = 0.22 * this.v * (0.8 + hurry * 3); }
  dispose() { this.ring.material.dispose(); this.halo.material.dispose(); }
}

const MAKE = { pali, forge, fourches, phares, genesis };
/**
 * crown(ctx, S, ids, P) builds the posts side by side ; one is in front, the row below shows them all.
 * K.play(true) gives the hand to the player: drag, swipe, arrows, tap on a tool; the post in front takes the other gestures.
 */
export function crown(ctx, S, ids, B) {
  const N = ids.length, step = TAU / N, port = ctx.portrait, PAGE = port ? 5.2 : 15, r = B.m(port ? 27 : 30), home = B([50, 37], [50, 38]);
  const K = { S, q: port ? 1 : 1.25, of: {}, N, a: 0, v: 0, at: 0, posts: [], hand: false, drag: null, on: { settle() {}, turn() {} }, box: (w, h, d, k) => once(`ob-box${w}${h}${d}`, () => soft(w, h, d, k)) };
  for (const id of ids) { const P = MAKE[id](ctx, K); K.posts.push(P); K[id] = P; P.g.scale.setScalar(K.q); }
  const icon = { pali: () => { const g = new THREE.Group(); for (const [x, y] of [[-0.24, -0.16], [0.24, -0.16], [0, 0.24]]) { const p = S.pearl({ ours: false, r: r * 0.25 }); p.position.set(x * r, y * r, 0); g.add(p); } return g; }, forge: () => { const g = new THREE.Group(), h = stub(S.hammer({ size: r * 0.98 }), 0.36); h.up = 0; h.rest = null; h.position.set(-0.40 * r, 0.32 * r, 0); h.rotation.z = -Math.PI / 2; g.add(h); const q = new THREE.Group(); q.add(g); g.rotation.z = -0.42; return q; }, fourches: () => { const g = new THREE.Group(); for (const s of [-1, 1]) { const b = S.block({ size: r * 0.52, pays: 0 }); b.show(0, false); b.position.set(s * r * 0.33, s * r * 0.14, 0); g.add(b); } return g; }, phares: () => { const g = new THREE.Group(), l = new Lock(r * 0.66); l.position.set(0, 0, 0); l.set(1).clip(1.2); l.ring.scale.y *= 2.6; g.add(l); g.rotation.x = 0.62; return g; }, genesis: () => { const g = new THREE.Group(), m = new THREE.Mesh(once('ob-shi', () => { const s = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = i / 10 * TAU, q = i % 2 ? 0.52 : 1; s[i ? 'lineTo' : 'moveTo'](Math.sin(a) * q, Math.cos(a) * q); } s.closePath(); return new THREE.ExtrudeGeometry(s, { depth: 0.3, bevelEnabled: true, bevelSize: 0.14, bevelThickness: 0.14, bevelSegments: 4 }).translate(0, 0, -0.15); }), glass(MINT, 0.46)); m.scale.setScalar(r * 0.46); g.add(m); return g; } };
  const face = 0.62 * K.q; K.wall = parapet({ top: home.y + SILL * K.q, front: face, deep: 2.9 * K.q, w: port ? 12 : 28, x: home.x }); S.add(K.wall); S.floor = home.y + SILL * K.q + 0.012; ctx.offs.push(() => K.wall.dispose());
  ctx.light('#ffd3a1', port ? 22 : 46, [home.x - 1.5 * K.q, S.floor + 2.7 * K.q, 2.4 * K.q], port ? 5.4 : 7.2); ctx.light('#a9c4ff', port ? 14 : 44, [home.x + (port ? 2.6 : 2.4) * K.q, S.floor + 2.2 * K.q, (port ? 3.0 : 2.6) * K.q], port ? 5.4 : 6.8); /* two lamps behind the player: one warm, one of the moon */
  K.marks = ids.map((id, i) => { const m = new Mark(icon[id](), r); m.position.copy(B([10 + 20 * i, 103], [50 + (i - 2) * 7.2, 104])); m.position.x = home.x + (m.position.x - home.x) * 0.95; m.position.y = home.y + (m.position.y - home.y) * 0.95; m.position.z = face + 0.07 + 0.84 * r; S.add(m); return m; }); K.place = id => K.marks[ids.indexOf(id)].position.clone().add(V(0, 0, 0.3));
  /** angle of a post seen from the front */
  K.angle = i => wrap(i * step - K.a); K.index = () => ((Math.round(K.at / step) % N) + N) % N; K.front = () => K.posts[K.index()]; K.settled = () => !K.drag && Math.abs(K.at - K.a) < 0.07 && Math.abs(K.v) < 1.1;
  K.turn = n => { K.at += n * step; ctx.sfx('whoosh'); K.on.turn(K.index()); }; K.go = i => { const j = typeof i === 'string' ? ids.indexOf(i) : i, d = wrap(j * step - K.at); if (Math.abs(d) < 0.01) return false; K.at += d; ctx.sfx('whoosh'); K.on.turn(j); return true; };
  const place = () => K.gone || K.posts.forEach((P, i) => { const p = K.angle(i) / step, a = P.away = Math.abs(p); P.k = 1 - smooth(0.35, 0.85, a); P.g.visible = a < (port ? 0.95 : 0.99); P.g.position.copy(home).x += p * PAGE; P.g.position.z = -1.2 * a; }); K.set = i => { K.a = K.at = (typeof i === 'string' ? ids.indexOf(i) : i) * step; K.v = 0; place(); };
  let was = true; ctx.on((dt, t) => { const d = Math.min(dt, 1 / 30); if (!K.drag) { K.v += ((K.at - K.a) * 150 - K.v * 21) * d; K.a += K.v * d; } place(); const ok = K.settled(); if (ok && !was) { ctx.sfx('drop', { vol: 0.6 }); K.on.settle(K.front()); } was = ok; const f = K.index(); if (!K.gone) K.posts.forEach((P, i) => { P.draw(dt, t, i === f && P.away < 0.3); K.marks[i].tick(dt, t, P, i === f); }); if (K.held && !K.held.pointer && !down()) release(); });
  // ---------- hands ----------
  const I = ctx.app.input, dom = I.dom, down = () => I.keys.has('Space') || I.keys.has('Enter') || I.keys.has('NumpadEnter') || !!I.padPrev?.[0] || !!K.held?.soft, may = () => K.hand && !ctx.dead && !ctx.paused && (ctx.live ?? true);
  const press = (P, by) => { if (P.kind === 'hold') { K.held = { P, ...by }; P.press(); } else P.press(); }, release = () => { const h = K.held; K.held = null; h?.P.release(); }, tool = e => { let best = -1, bd = port ? 44 : 40; K.marks.forEach((m, i) => { const v = ctx.world(m.position).project(ctx.app.camera), d = Math.hypot((v.x * 0.5 + 0.5) * innerWidth - e.clientX, (0.5 - v.y * 0.5) * innerHeight - e.clientY); if (d < bd) { bd = d; best = i; } }); return best; };
  let s = null; const px = () => innerWidth * (port ? 0.62 : 0.34);
  const pd = e => { if (!e.isPrimary || I.active || !may()) return; const i = tool(e); if (i >= 0 && i !== K.index()) { K.go(i); return; } const P = K.settled() ? K.front() : null; s = { x: e.clientX, x0: e.clientX, a: K.a, vx: 0, lt: performance.now(), mode: 'turn' }; if (P?.active) { if (P.kind === 'choice') s.mode = 'choice'; else { press(P, { pointer: true }); s = P.kind === 'hold' ? { mode: 'hold' } : null; } } };
  const pm = e => { if (!s || !e.isPrimary) return; const dx = e.clientX - s.x; if (s.mode === 'choice') { if (Math.abs(dx) > Math.min(56, innerWidth * 0.1)) { const P = K.front(); s = null; if (P.active && may()) P.choose(Math.sign(dx)); } return; } if (s.mode !== 'turn') return; if (!K.drag && Math.abs(dx) > 9) K.drag = s; if (!K.drag) return; const now = performance.now(), q = Math.max(4, now - s.lt); s.vx = lerp(s.vx, (e.clientX - s.x0) / q, 0.5); s.x0 = e.clientX; s.lt = now; K.a = s.a - clamp(dx / px(), -2, 2) * step; K.v = 0; };
  const pu = () => { if (!s) return; const q = s; s = null; if (q.mode === 'hold') return release(); if (q.mode === 'choice') { const P = K.front(); if (P.active && may()) P.choose(q.x < innerWidth / 2 ? -1 : 1); return; } if (!K.drag) return; K.drag = null; const stale = performance.now() - q.lt > 120, v = stale ? 0 : -q.vx / px() * step * 1000, base = Math.round(q.a / step), n = Math.round((K.a + v * 0.16) / step), flick = Math.abs(q.vx) > 0.35 && !stale; K.at = step * (n === base && flick ? base - Math.sign(q.vx) : n); K.v = clamp(v, -9, 9); if (base !== Math.round(K.at / step)) { ctx.sfx('whoosh'); K.on.turn(K.index()); } };
  dom.addEventListener('pointerdown', pd); addEventListener('pointermove', pm); addEventListener('pointerup', pu); addEventListener('pointercancel', pu); ctx.offs.push(() => { dom.removeEventListener('pointerdown', pd); removeEventListener('pointermove', pm); removeEventListener('pointerup', pu); removeEventListener('pointercancel', pu); });
  const MAP = { ' ': 'tap', Enter: 'tap', ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'tap', ArrowDown: 'tap', a: 'left', q: 'left', d: 'right' };
  /** keyboard and gamepad: true when the key was used */
  K.key = k => { const m = MAP[k.length === 1 ? k.toLowerCase() : k]; if (!m || !may()) return false; const P = K.settled() ? K.front() : null, n = m === 'left' ? -1 : 1; if (P?.active) { if (P.kind === 'choice') { if (m !== 'tap') P.choose(n); return true; } if (m === 'tap') { if (K.held) release(); else press(P, { soft: !(I.keys.has('Space') || I.keys.has('Enter')) && k !== ' ' && k !== 'Enter' }); return true; } return true; } if (m !== 'tap') K.turn(n); return true; };
  K.play = v => { K.hand = v; if (!v) { s = null; K.drag = null; if (K.held) release(); } }; place(); return K;
}
/** a small box with round edges */
function soft(w, h, d, k) { const s = new THREE.Shape(), x = w / 2 - k, y = h / 2 - k; s.absarc(x, y, k, 0, Math.PI / 2); s.absarc(-x, y, k, Math.PI / 2, Math.PI); s.absarc(-x, -y, k, Math.PI, Math.PI * 1.5); s.absarc(x, -y, k, Math.PI * 1.5, TAU); const b = Math.min(k, d / 2) * 0.6; return new THREE.ExtrudeGeometry(s, { depth: d - 2 * b, bevelEnabled: true, bevelSize: b, bevelThickness: b, bevelOffset: -b, bevelSegments: 4, curveSegments: 8 }).translate(0, 0, -d / 2 + b); }
