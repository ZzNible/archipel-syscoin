// Chapter 6. How Syscoin could look at Bitcoin. A contract lives high up on NEVM and sees only its own chain, Bitcoin is far below: the miner proposes an orange block, each Sentry checks it with its own
// Bitcoin node, and when in doubt they keep the old landmark. Everything that is still in preparation is made of loose beads, never of steel.
import { stage, Links } from '../core/stage.js';
import { THREE } from '../core/kit.js';
import { clamp, damp } from '../core/noise.js';
import { drawing } from '../core/stage_base.js';
import { landmark, crew } from './set_ancre.js';
import { Anchor, Dots, Ring, Trail, Scope, gift, Inside, Gleam } from './ancre_parts.js';
import { tick } from './genesis_parts.js';
import { welcome, ropes } from './staging.js';
import { text, where } from './ancre_text.js';

const V = (x, y, z = 0) => new THREE.Vector3(x, y, z), quiet = p => p.catch(() => {}), bell = k => Math.sin(k * Math.PI);
/** puts a piece of this island on the stage, and lets go of it when the player leaves */
const put = (S, o) => { S.add(o); S.ctx.offs.push(() => o.dispose()); return o; };
/** the drawings of the three orange blocks, from the oldest to the newest: three different figures, seen at first sight. The miner took the last one */
const DRAW = [drawing(2, 2, 2), drawing(4, 4, 4), drawing(6, 2, 6)];
/** the tile of a drawing, larger than the one of the kit: here people have to compare. k 0..1 */
const tile = (b, seed, k = 1, w = 0.27) => { b.card('btc', seed, k); b.u.uCard.value.set(0, 0.10, 0.05, w * k); };
/** what happens while a sentence is read: cuts [start, how long, k => ..., ease]. hurry(): the player goes on, so the rest is played in half a second. Every cut ends at 1 */
const film = (ctx, cuts) => {
  const end = Math.max(...cuts.map(c => c[0] + c[1])), left = [...cuts]; let t = 0, v = 1;
  const p = ctx._p(ok => { const off = ctx.on(dt => { t += dt * v; for (const c of [...left]) { const [a, d, f, e = 'io'] = c; if (t < a) continue; const k = d ? Math.min(1, (t - a) / d) : 1; if (k >= 1) left.splice(left.indexOf(c), 1); f(ctx.EASE[e](k), k); } if (t >= end) { off(); ok(); } }); }); quiet(p);
  return { p, hurry: () => { v = Math.max(1, (end - t) / 0.5); return p; } };
};
/** from where it is when the cut begins, to a place that may move */
const glide = (o, to, arc = 0) => { let a; return k => { a ||= o.position.clone(); o.position.lerpVectors(a, typeof to === 'function' ? to() : to, k).y += arc * 4 * k * (1 - k); }; };

async function play(ctx) {
  const S = stage(ctx), port = ctx.portrait, say = (k, who = 'maren') => ctx.say(k, { who }); S.steps = 4; S.calm(); ctx.turn(0.3); const { maren } = crew(ctx); if (!port) S.add(ropes(1)).position.set(5.3, 0.02, -2.4); /* a cask and a coil at the right edge ; a phone has the foot of the crane there */

  // 1. where we are: the contract of the fundraiser lives on NEVM, high up, and a gift in bitcoin arrives far below. It cannot know
  const M = S.model({ know: ['btc', 'core', 'nevm', 'sentry', 'zk'] }), { btc, core, nevm } = M.rows, I = port ? 1 : 2, old = port ? 2 : 3, at = { deal: nevm.block(I), home: btc.block(0) };
  const scope = new Scope(0.60), eye = { up: 0.62, side: -0.35, seek: 0 }, room = new Inside(S, scope, () => at.deal, { at: [-0.05, -0.365, 0], r: 0.42, foot: [0, 0.30, '#2a1570'] }); at.deal.show(0); let up = eye.up, side = eye.side; ctx.on((dt, t) => { up = damp(up, eye.up + eye.seek * 0.28 * Math.sin(t * 1.9), 5, dt); side = damp(side, eye.side + eye.seek * 0.8 * Math.sin(t * 1.15), 5, dt); scope.aim(up).face(side); });
  const R = 0.165, gem = gift(S.pearl({ ours: false, r: R })), rest = V(at.home.P[1].x, R - 0.365, at.home.P[1].z), far = V(1.0, 3.4, 2.4), over = V(rest.x, 0.80, rest.z + 0.1), own = new Inside(S, gem, () => at.home, { at: far, r: 0.3, foot: [R, 0.24, '#7a2a00'] }); own.k = 0; at.home.put(1, 0);
  /* where Core looks at Bitcoin: on a phone, only the end of the rows where it happens, half as large again */
  const near = (dur = 1.5) => { if (!port) return M.look({ on: 'btc', dur }); const p = M.position, Q = S.board({ at: [p.x - 0.95, (M.ground ?? p.y) + 1.95, p.z], tall: 100, beside: true }); Q.look({ dur, yaw: -0.12, pitch: 0.12, soft: 0.5 }); return Q; };
  ctx.offs.push(() => { room.dispose(); own.dispose(); });
  let P = M.frame(), F, hopJ; const late = welcome(ctx, S, maren, P, P.shot); ctx.floor('nevm');
  F = film(ctx, [[late + 0.3, 0.4, k => at.home.open(k), 'out'], [late + 0.5, 0, () => ctx.sfx('whoosh', { d: 0.8 })], [late + 0.5, 1.0, (k, t) => { own.k = clamp(t * 5); own.spot.lerpVectors(far, over, k).y += 0.5 * bell(k); }], [late + 1.5, 0.34, k => own.spot.lerpVectors(over, rest, k), 'in'], [late + 1.84, 0, () => ctx.sfx('drop')], [late + 1.84, 0.4, k => at.home.open(1 - k), 'in'], [late + 2.1, 0.7, k => btc.tick(0.4 * k), 'lin'], [late + 2.5, 0, () => { ctx.sfx('lock'); eye.seek = 1; }], [late + 1.9, 0, () => S.label(at.home, 'd2', { side: 'b', r: at.home.size * 0.6 })], [late + 2.5, 0.8, k => at.deal.lit(0.5 * bell(k)), 'lin'], [late + 2.5, 0, () => S.label(at.deal, 'd1', { side: 't' })]]);
  await say('m1'); await F.hurry(); eye.seek = 0;
  F = film(ctx, [[0, 0, () => { eye.up = 0.08; eye.side = -2.75; quiet(M.glint('nevm', 1.5)); }], [1.0, 0, () => { eye.side = -0.35; }], [2.0, 0, () => { eye.up = -0.70; ctx.floor('btc'); quiet(M.glint('btc', 1.6)); }], [3.6, 0, () => { eye.up = 0.25; eye.seek = 0.5; }]]); await say('m2'); await F.hurry();
  // the print of a blue block went down into Bitcoin at the Forge, along a chain of steel. Here a look goes down to an orange block that is already old, bead after bead, and its light comes back up: the other direction
  const mark = M.ties.find(l => l.part === 'mark'), front2 = V(0, 0, 0.44), link = put(S, new Dots(() => mark.a().add(M.position).add(front2), () => mark.b().add(M.position).add(front2), { r: 0.052, gap: 0.19 })); mark.on = 0; link.k(0); ctx.on(dt => link.tick(dt)); /* the same beads as in the lesson, instead of the thin dots of the model */
  { S.unlabel(); P = near(); ctx.floor('core'); const tie = M.ties.find(l => l.part === 'btc'), a = core.block(1), b = btc.block(1), seed = 11, q = S.print({ kind: 'sys', seed, size: 0.46 }), front = o => S.where(o).add(V(0, 0.04, o.size * 0.62)), from = core.block(I), to = btc.block(old); q.visible = false; link.color('#1f6bff', '#ffb04a');
    F = film(ctx, [[0.3, 0, () => { q.visible = true; ctx.sfx('pick'); }], [0.3, 0.4, k => { q.position.copy(front(a)); q.scale.setScalar(Math.max(0.01, k)); q.ink(k).glow(1 - 0.7 * k); }, 'back'], [0.7, 0, () => ctx.sfx('whoosh', { d: 0.4 })], [0.7, 0.7, k => { q.position.lerpVectors(front(a), front(b), k); tie.pulse(1 - k); }], [1.4, 0.35, k => { q.position.copy(front(b)); q.scale.setScalar(Math.max(0.01, 1 - k)); b.card('sys', seed, k); b.lit(0.5 * (1 - k)); tie.pulse(-1); }], [1.4, 0, () => ctx.sfx('drop')], [1.75, 0, () => { q.visible = false; }],
      [2.1, 0, () => ctx.sfx('lamp')], [2.1, 0.8, k => { link.k(k); from.lit(0.35 * k); }, 'out'], [2.8, 0.4, k => to.lit(0.6 * k)], [3.1, 0, () => ctx.sfx('ring', { pitch: 2 })], [3.1, 1.0, k => link.pulse(k >= 1 ? -1 : k)], [3.9, 0.5, k => from.lit(0.35 + 0.35 * bell(k)), 'lin']]);
    await say('m2b'); await F.hurry(); quiet(ctx.tween(0.45, k => { link.k(1 - k); to.lit(0.6 * (1 - k)); from.lit(0.35 * (1 - k)); b.card('sys', seed, 1 - k); }).then(() => link.color('#1f6bff'))); }

  // 2. into the model: one block of Core, three blocks of Bitcoin. One picture until the end of the lesson
  P = S.board({ at: [0, 2.95, 1.0], tall: 88, beside: true }); const px = n => P.m(n), step = 112, T = S.chain({ kind: 'btc', size: px(80), gap: step / 80 - 1, at: P([82, 85]), axis: 'x', first: 1, count: 0, max: 3, numbers: false }), B = S.chain({ kind: 'sys', size: px(90), gap: step / 90 - 1, at: P([50, 28.3]), axis: 'x', first: M.num - I, count: 1, max: 3, pays: core.block(I).pays });
  const blue = B.blocks[0], gone = [btc.block(1), btc.block(0), core.block(I)], pair = gone.slice(0, 2).map(b => T._make({ pays: b.pays, seed: b.seed })); T.shift = T.want = -3; pair[1].put(1, 0); const [old1, mid] = pair, seats = [...pair, blue].map((b, i) => { const p = S.where(gone[i]), s = gone[i].size / b.size; b.free = true; b.position.copy(p); b.scale.setScalar(s); return [b, p, s]; }); for (const b of gone) { b.out = 1; b.visible = false; } at.home = mid; T.line.k(0); B.line.k(0);
  const A = S.add(new Anchor(px(76))), hang = P([50, 57.5], undefined, 0.7), D = put(S, new Dots(() => blue.position.clone().add(V(0, -blue.size * 0.5 * blue.scale.y, 0)), () => A.eye(), { r: px(3.9), gap: px(15) })); let grip = null, calm = 1; A.visible = false; D.k(0); ctx.on(dt => { if (grip) A.position.copy(grip()); A.tick(dt, calm); D.tick(dt); });
  P.look({ dur: 1.6 }); ctx.floor('core'); ctx.status('integration'); quiet(ctx.wait(0.2).then(() => { room.k = 0; return M.sink(0.95); })); quiet(ctx.wait(0.75).then(() => T.push({ pays: 4 }, { from: [1.8, 0, 0], slide: false })));
  F = film(ctx, [[0, 0, () => ctx.sfx('whoosh', { d: 0.6 })], [0, 1.3, k => { for (const [b, p, s] of seats) { b.position.lerpVectors(p, b.chain.place(b.i), k); b.scale.setScalar(s + (1 - s) * k); } }], [1.3, 0, () => { for (const [b] of seats) b.free = false; }], [0.8, 0.6, k => { T.line.k(k); B.line.k(k); }], [1.2, 0, () => { A.visible = true; ctx.sfx('pick'); }], [1.2, 0.9, k => { A.position.copy(hang).y += px(60) * (1 - k); A.scale.setScalar(0.3 + 0.7 * k); D.k(k); }, 'out'], [1.7, 0, () => A.swing(0.5)]]);
  await say('a1'); await F.hurry(); const fresh = T.blocks[2], all = [old1, mid, fresh];
  // the hammer of the miner engraves the print of an orange block in the blue one, then the orange blocks show theirs
  const ham = S.hammer({ size: 0.52 }), top = blue.position.clone().add(V(0, blue.size / 2, 0)); ham.position.copy(top).y += 0.36; quiet(S.enter(ham, { dur: 0.3 }));
  quiet(ctx.wait(0.25).then(() => ham.strike(top, () => { ctx.sfx('hammer'); ctx.cam.shake(0.18); quiet(ctx.tween(0.7, k => { tile(blue, DRAW[2], Math.min(1, k * 1.5), 0.25); blue.u.uNumK.value = 1 - Math.min(1, k * 2); blue.lit(0.8 * (1 - k)); }, 'out')); })).then(() => S.leave(ham)));
  F = film(ctx, [[0.6, 0.4, k => { own.k = 1 - k; }], ...all.map((b, i) => [0.9 + i * 0.13, 0.4, k => tile(b, DRAW[i], k), 'back']), ...all.map((b, i) => [0.9 + i * 0.13, 0, () => ctx.sfx('tick', { pitch: 3 + i * 2 })])]); await say('a2'); await F.hurry();
  const bite = b => b.position.clone().add(V(0, (b.size + A.size) / 2 - px(8), 0)), ride = b => { grip = () => bite(b); }, hop = (b, arc = 0.35) => { const g = glide(A, () => bite(b), arc); return k => { grip = null; g(k); if (k >= 1) ride(b); }; };
  await moor(ctx, S, A, all, 2, bite); const l0 = A.position.clone(), z0 = A.rotation.z; ctx.sfx('whoosh', { d: 0.3 }); await ctx.tween(0.28, k => { A.position.lerpVectors(l0, bite(fresh), k); A.rotation.z = z0 * (1 - k); calm = 1 - k; }, 'in'); ride(fresh); A.push = 0; ctx.sfx('dock'); ctx.cam.shake(0.2); ctx.isle.landmark.swing(1);
  const pulse = (up = true) => k => { D.pulse(k >= 1 ? -1 : up ? k : 1 - k); }; /* a light on the beads, up to Core or down to Bitcoin */
  S.label(A, 'l5', { side: 'l' }); F = film(ctx, [[0, 0.5, k => fresh.lit(0.8 * (1 - k)), 'out'], [0.15, 0, () => ctx.sfx('ring', { pitch: 4 })], [0.15, 0.9, pulse()], [0.95, 0.6, k => blue.lit(0.6 * bell(k)), 'lin'], ...all.map((b, i) => [0.5 + i * 0.08, 0.45, k => { if (i < 2) tile(b, DRAW[i], 1 - k); }]), [0.9, 0.4, k => { own.k = k; }]]); await say('a3'); await F.hurry();

  // 3. a lie would go up to the contracts. The Sentry looks at the real chain with its own node
  const N = S.chain({ kind: 'nevm', size: px(70), gap: step / 70 - 1, at: P([50, 8.3]), axis: 'x', first: 1, count: 1, max: 3, pays: 0, numbers: false }), deal = N.blocks[0], pins = S.add(new THREE.Group()), pin = (a, b) => { const l = new Links({ size: px(46), cut: () => [] }); pins.add(l); ctx.on(() => { if (!a.visible) return l.k(0); const f = 1 - Math.max(a.u.uFade.value, b.u.uFade.value); l.k(f); l.set([a.position.clone().add(V(0, -a.size / 2, 0)), b.position.clone().add(V(0, b.size / 2, 0))]); }); return l; }; at.deal = deal; pin(deal, blue); N.at0 = N.at.clone();
  const false_ = S.block({ kind: 'btc', size: T.size, pays: 5, seed: 23 }), seat = T.place(3).clone(); false_.fade(1); const watch = new Watch(ctx, S, 0.92), corner1 = P([14, 55]); eye.seek = 0; eye.up = 0.62; eye.side = -0.35;
  F = film(ctx, [[0, 0.7, k => { room.k = clamp(k * 3 - 1.5); deal.gone = 1 - k; N.at.copy(N.at0).y += 0.9 * (1 - k); }, 'out'], [0, 0, () => { T.want = -4; ctx.sfx('whoosh', { d: 0.4 }); }], [0.5, 0.5, k => { false_.fade(1 - k); false_.position.copy(seat).x += 1.0 * (1 - k); }, 'out'], [1.1, 0.7, hop(false_, 0.3)], [1.8, 0, () => { ctx.sfx('dock'); D.color('#ff3b52', '#ffc2c8'); }], [1.8, 0.8, pulse()], [2.4, 0.4, k => blue.tint('bad', 0.999 * k)], [2.8, 0, () => { ctx.sfx('bad'); eye.up = -0.42; }], [2.8, 0.5, k => { deal.tint('bad', 0.999 * k); scope.blush(k); }],
    [3.6, 0, () => watch.come(corner1)], [4.2, 0, () => watch.look([mid, fresh])], [4.9, 0.4, k => false_.tint('bad', 0.999 * k)], [5.1, 0.7, hop(fresh, 0.3)], [5.2, 0.8, k => { false_.position.copy(seat).y -= 4.2 * k; false_.rotation.z = -0.7 * k; false_.fade(clamp(k * 1.6 - 0.6)); }, 'in'], [5.3, 0, () => { ctx.sfx('good'); D.color('#1f6bff'); eye.up = 0.62; }], [5.3, 0.6, k => { blue.tint('bad', 0.999 * (1 - k)); deal.tint('bad', 0.999 * (1 - k)); scope.blush(1 - k); }]]);
  await say('a4'); await F.hurry(); false_.visible = false;

  // 4. the player is one of the Sentries: its lantern goes along the chain, from the old landmark to the proposed block, and each block it has seen gets a tick
  const ring = put(S, new Ring(T.size, { r: px(4.6) })), low = { side: 'b', r: T.size * 0.66 }; /* under the ring, not on it */ let held = old1; ring.k(0); ctx.on(dt => { if (held) ring.at.copy(held.position); ring.tick(dt); }); S.unlabel();
  F = film(ctx, [[0, 0, () => { T.want = -3; ctx.sfx('whoosh', { d: 0.4 }); watch.look([]); }], [0.8, 0.7, k => { ring.k(k); ring.open = 1.2 * (1 - k); }, 'out'], [1.3, 0, () => { ctx.sfx('lock'); S.label(old1, 'l2', low); }], [1.3, 0.7, k => old1.lit(0.6 * bell(k)), 'lin'], [2.2, 0, () => { ctx.sfx('tick'); S.label(fresh, 'l1', low); }], [2.2, 0.7, k => fresh.lit(0.6 * bell(k)), 'lin']]); await say('a5'); await F.hurry();
  const beam = { position: old1.position.clone(), size: T.size, lit() {} }, seen = all.map(b => { const q = tick(); b.add(q); q.position.set(b.size * 0.34, b.size * 0.34, b.size * 0.57); return q; }), ticks = k => seen.forEach((q, i) => { const e = clamp((k - [0.06, 0.5, 0.9][i]) * 10); q.visible = e > 0; q.scale.setScalar(Math.max(1e-3, T.size * 0.36 * e * (1 + 0.5 * bell(e)))); }); let was = 0, n = 0; watch.look([beam]); watch.on[0] = 0.3;
  await S.press(watch.g, { key: 'o2', time: 2.3, onTick(k) { watch.on[0] = k > was ? 1 : 0.3; was = k; beam.position.lerpVectors(old1.position, fresh.position, k); T.line.pulse(k > 0 && k < 1 ? 0.2 + 0.8 * k : -1); all.forEach((b, i) => b.lit(0.6 * Math.exp(-(((k * 2 - i) * 1.9) ** 2)))); ticks(k); const m = seen.filter(q => q.visible).length; if (m > n) ctx.sfx('ring', { pitch: [0, 4, 7][n] }); n = m; } });
  quiet(ctx.tween(0.5, k => fresh.lit(0.6 * (1 - k)))); watch.look([]); quiet(ctx.wait(1.6).then(() => ctx.tween(0.5, k => ticks(1 - k))).then(() => seen.forEach(q => { q.removeFromParent(); q.material.dispose(); })));
  S.unlabel(); watch.agree(); const many = crowd(ctx, S, P, port); quiet(many.up()); ctx.sfx('charge', { d: 0.8 });
  F = film(ctx, [[0, 0.3, k => { ring.open = 0.9 * k; }, 'out'], [0.3, 0, () => { held = null; }], [0.3, 1.0, (() => { let a; return k => { a ||= ring.at.clone(); ring.at.lerpVectors(a, fresh.position, k); }; })()], [1.3, 0, () => { held = fresh; }], [1.3, 0.22, k => { ring.open = 0.9 * (1 - k); }, 'in'], [1.5, 0, () => { ctx.sfx('great'); ctx.cam.shake(0.12); ctx.glee?.(0.4); S.label(A, 'l6', { side: 'l', cls: 'good' }); }], [1.5, 0.8, k => { fresh.lit(0.7 * (1 - k)); ring.glow = 1 - k; }, 'out'], [1.6, 0.8, pulse()], [2.3, 0.6, k => blue.lit(0.5 * bell(k)), 'lin']]); await say('a6'); await F.hurry();

  // 5. Bitcoin splits in two after the landmark: nobody knows which side will last
  S.unlabel(); quiet(many.down()); watch.look([]); const lane = px(53), J = T.branch(3, { lane: [0, lane, 0], pays: 4, numbers: false }), K = T.branch(3, { lane: [0, -lane, 0], pays: 4, numbers: false }); J.line.k(0); K.line.k(0); const y0 = T.at.y;
  F = film(ctx, [[0, 0, () => { T.want = -5; ctx.sfx('whoosh', { d: 0.5 }); watch.rest(); }], [0, 1.0, k => { T.at.y = y0 + px(20) * k; }], [0.2, 0.9, k => { watch.to(P([87, 88]), k); }], [0.7, 0, () => { ctx.sfx('thunder'); quiet(J.push({ pays: 4 }, { from: [1.0, 0.2, 0], sound: 'drop' })); }], [0.7, 0.6, k => { J.line.k(k); K.line.k(k); }], [0.95, 0, () => quiet(K.push({ pays: 4 }, { from: [1.0, -0.2, 0], sound: 'drop' }))], [1.7, 0.7, k => { hopJ ||= hop(J.blocks[0], 0.35); hopJ(k); }], [2.4, 0, () => { ctx.sfx('dock'); watch.doubt(J, K); }]]); await say('a7'); await F.hurry();
  const next = J.blocks[0]; let W = null, falls = false; S.label(fresh, 'l4', low); S.label(next, 'l3', { side: 'r' });
  await S.pick([fresh, next], { key: 'o3', ok: 0, no: 'e3', tol: 40, delay: 14, onNo: () => { if (falls) return; falls = true; let a; // too soon: Bitcoin leaves that side, and the landmark falls with it. Then the picture goes back
    W = film(ctx, [[0, 0, () => { held = null; }], [0, 0.6, k => { a ||= ring.at.clone(); ring.at.lerpVectors(a, next.position, k); }], [0.8, 0, () => { ctx.sfx('thunder'); D.color('#ff3b52', '#ffc2c8'); eye.up = -0.42; }], [0.8, 0.6, k => { next.tint('old', 0.999 * k); J.line.k(1 - 0.75 * k); ring.k(1 - 0.6 * k); }], [1.0, 0.8, pulse()], [1.5, 0.4, k => { deal.tint('bad', 0.999 * k); scope.blush(k); }], [3.2, 0, () => { D.color('#1f6bff'); eye.up = 0.62; }], [3.2, 0.6, k => { next.tint('old', 0.999 * (1 - k)); J.line.k(0.25 + 0.75 * k); ring.k(0.4 + 0.6 * k); deal.tint('bad', 0.999 * (1 - k)); scope.blush(1 - k); ring.at.lerpVectors(next.position, fresh.position, k); }], [3.8, 0, () => { held = fresh; falls = false; }]]); } });
  await W?.hurry(); S.unlabel(); watch.agree();
  // the landmark stays, and the blue blocks go on
  const grow = () => { const o = { from: [1.3, 0, 0], slide: false }, c = N.push({ pays: 2 }, { ...o, sound: 'drop' }), b = B.push({ pays: 4 }, o); pin(N.blocks.at(-1), B.blocks.at(-1)); return Promise.all([b, c]); };
  F = film(ctx, [[0, 0.9, k => { ring.glow = bell(k); fresh.lit(0.6 * bell(k)); }, 'lin'], [0.1, 0.7, hop(fresh, 0.35)], [0.8, 0, () => { ctx.sfx('dock'); watch.look([]); }], [1.0, 0, () => quiet(grow())], [2.2, 1.1, (k, t) => { const v = t >= 1 ? -1 : 0.35 + 0.65 * t; B.line.pulse(v); N.line.pulse(v); B.blocks.at(-1).lit(0.5 * bell(k)); N.blocks.at(-1).lit(0.5 * bell(k)); }, 'lin']]); await say('a8'); await F.hurry();
  // once Bitcoin has decided, one side is left. What all this would be for: the player goes the way of the contract, down to the landmark, then along the chain back to the gift
  ctx.floor('nevm'); S.leave(watch.g, { dur: 0.4 }).catch(() => {}); watch.look([]);
  const ask = put(S, new Trail(8, { r: px(6.2), gap: px(13), color: '#ffffff', light: '#ffffff' })), at2 = b => b.position.clone().setZ(b.position.z + b.size * 0.62), way = () => [at2(deal), at2(blue), A.eye(), at2(fresh), at2(mid)], go = (pts, k) => { ask.way(pts).flow(k); const near = b => k >= 1 ? 0 : Math.exp(-((ask.head.distanceTo(at2(b)) / b.size * 1.3) ** 2)); for (const b of [deal, blue, fresh, mid]) b.lit(0.6 * near(b)); ring.glow = near(fresh); };
  F = film(ctx, [[0, 0.7, k => { next.tint('old', 0.999 * k); next.gone = k; J.line.k(1 - k); K.lane.y = -lane * (1 - k); }], [0.2, 0, () => { T.want = -4; }], [0.8, 0, () => { ctx.sfx('tick'); S.label(mid, 'd2', { side: 'b' }); }], [0.8, 0.8, k => { mid.lit(0.6 * bell(k)); gem.scale.setScalar(1 + 0.22 * bell(k)); }, 'lin'], [1.6, 0, () => { eye.up = 0.1; eye.seek = 0.6; S.label(deal, 'd1', { side: 't' }); }], [1.6, 0.8, k => { deal.lit(0.5 * bell(k)); ring.glow = bell(k); }, 'lin']]); await say('a9'); await F.hurry(); await ctx.until(() => Math.abs(T.want - T.shift) < 0.004);
  const ink = await S.trace(way(), { key: 'o4', px: 20, color: '#ffffff', tol: port ? 62 : 54, onTick: k => go(way(), Math.min(0.999, k * 0.8)) }); quiet(ctx.tween(0.7, k => ink.k(1 - k)).then(() => ink.removeFromParent())); eye.seek = 0;
  F = film(ctx, [[0, 0, () => { go(way(), 1); ctx.sfx('star'); }], [0, 0.8, k => { mid.lit(0.7 * bell(k)); gem.scale.setScalar(1 + 0.3 * bell(k)); }, 'lin'], [0.5, 1.1, (k, t) => go(way().reverse(), t)], [1.6, 0, () => { eye.up = 0.85; ctx.sfx('good'); ctx.glee?.(0.3); }], [1.6, 0.9, k => { scope.shine(0.9 * k); deal.lit(0.5 * bell(k)); }]]); await say('a10'); await F.hurry();

  // 6. back to the model: each block goes home, and the same beads go down from Core to an orange block that is already old
  S.unlabel(); P = near(1.7); ctx.floor('core'); const stone = btc.block(old), stay = [blue, deal, fresh, mid], more = [...B.blocks, ...N.blocks, ...J.blocks, ...K.blocks, ...T.blocks].filter(b => !stay.includes(b)), homes = [core.block(I), nevm.block(I), stone, btc.block(old + 1)]; for (const b of [...btc.list, ...core.list]) { b.out = 0; b.visible = true; } btc.lay(); core.lay(); nevm.block(I).show(0);
  const back = stay.map((b, i) => { const h = homes[i]; h.out = 1; h.visible = false; b.free = true; return { b, h, a: b.position.clone(), s: h.size / b.size }; }), seat2 = h => { const p = S.where(h); return p.setY(p.y - M.position.y + (M.ground || 0)); }, lines = [T.line, B.line, N.line, K.line]; held = null; quiet(ctx.wait(0.3).then(() => M.rise(1.1)));
  F = film(ctx, [[0, 0.5, k => { for (const b of more) b.gone = Math.max(b.gone || 0, k); for (const l of lines) l.k(1 - k); D.k(1 - k); A.scale.setScalar(1 - 0.999 * k); scope.shine(0.9 * (1 - k)); }], [0.1, 1.35, k => { for (const o of back) { o.b.position.lerpVectors(o.a, seat2(o.h), k); o.b.scale.setScalar(1 + (o.s - 1) * k); } ring.at.copy(fresh.position); ring.h = fresh.size * fresh.scale.x; }],
    [1.45, 0, () => { pins.visible = A.visible = false; grip = null; for (const o of back) { o.h.out = 0; o.h.visible = true; o.b.gone = 1; o.b.visible = false; } at.deal = homes[1]; at.home = homes[3]; at.home.put(1, 0); ring.at.copy(S.where(stone)); ctx.sfx('lock'); quiet(M.learn('mark')); }],
    [1.5, 1.2, k => link.k(k), 'lin'], [2.7, 0, () => { ctx.sfx('great'); ctx.glee?.(0.5); }], [2.7, 0.9, k => { stone.lit(0.7 * bell(k)); ring.glow = bell(k); }, 'lin']]);
  await say('m3'); await F.hurry();
  // the machine turns: it does not need this link yet. The telescope and the gift leave with their blocks
  const ends = [link.a, link.b], now = ends.map(f => f()); link.a = () => now[0]; link.b = () => now[1]; ctx.on(dt => { const k = Math.min(1, dt * 5); now.forEach((p, i) => p.lerp(ends[i](), k)); ring.at.lerp(S.where(btc.block(old)), k); for (const [o, b] of [[room, at.deal], [own, at.home]]) if (b.at === 0) o.k = 0; });
  P = M.look({ dur: 1.6 }); M.run(0.7); ctx.status(null); ctx.status('integration'); await say('m4', 'nova');
  await ctx.quiz({ q: 'q', a: ['q1', 'q2', 'q3'], ok: 1, why: 'why' }); return {};
}

/** the anchor goes to one of the orange blocks: the finger only shows that they can be tried, never which one. On a wrong one it skids and swings back. Arrows choose a block, Space drops */
async function moor(ctx, S, A, blocks, ours, bite) {
  S.goal('o1', 'drag'); const spot = blocks.map(b => { const o = new THREE.Object3D(); o.position.z = A.position.z - b.position.z; b.add(o); return o; }), list = blocks.map((b, i) => ({ obj: spot[i], b, ok: i === ours, radius: Math.max(58, S.px(b.position) * b.size * 0.72) })), lit = t => blocks.forEach(b => b.lit(t?.b === b ? 0.35 : 0)), was = ctx.onKey, home = A.position.clone();
  const G = S.show('trace', [() => S.where(A), ...blocks.map(b => () => S.where(b).add(V(0, 0, b.size / 2)))], { delay: 2.2, every: 4 }); let h, at = -1;
  const skid = async t => { h.enabled = false; lit(); const p = A.position.clone(), q = bite(t.b), s = t.b.position.x < home.x - 0.1 ? 1 : -1, r = q.clone().add(V(0.36 * s, -0.10, 0.25)); await ctx.tween(0.16, k => A.position.lerpVectors(p, q, k), 'in'); ctx.mistake('e1'); await ctx.tween(0.34, k => { A.position.lerpVectors(q, r, k); A.rotation.z = -0.55 * s * k; }, 'out'); A.swing(1); await ctx.tween(0.45, k => { A.position.lerpVectors(r, home, k); A.rotation.z = -0.55 * s * (1 - k); }); h.enabled = true; G.rest(false); };
  await ctx._p(done => {
    const win = () => { h.off(); ctx.onKey = was; ctx.hint = null; G.off(); lit(); ctx.objective(null); spot.forEach(o => o.removeFromParent()); done(); };
    h = ctx.drag(A, { targets: list, tol: 60, lift: 0, onStart: () => { G.rest(true); at = -1; }, onOver: lit, onDrop: t => { lit(); if (t?.ok) { win(); return true; } if (t) { quiet(skid(t)); return true; } G.rest(false); A.swing(0.6); return false; } });
    const send = i => { h.enabled = false; G.rest(true); const p = blocks[i].position.clone().setZ(home.z); ctx.move(A, p, 0.55).then(() => list[i].ok ? win() : skid(list[i])).catch(() => {}); };
    ctx.hint = { drag: h, to: list[ours], do: () => { if (h.enabled) send(ours); } };
    ctx.onKey = k => { if (ctx.ui.dlg || document.querySelector('#card') || !h.enabled || h.dragging) return false; const d = { ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1 }[k]; if (d) { at = at < 0 ? (d > 0 ? 0 : blocks.length - 1) : clamp(at + d, 0, blocks.length - 1); lit(list[at]); ctx.sfx('tick', { pitch: at }); return true; } if (k !== ' ' && k !== 'Enter') return false; if (at < 0) { at = 0; lit(list[0]); return true; } send(at); return true; };
  });
}

/** the lantern of one Sentry, and the light it throws on the blocks it looks at */
class Watch {
  constructor(ctx, S, size) {
    this.ctx = ctx; this.S = S; this.size = size; const N = this.g = S.lanterns([[0, -0.42 * size, 0]], { size }); N.visible = false; this.fans = [0, 1].map(() => put(S, new Gleam())); this.seen = [[], []]; this.k = [0, 0]; this.on = [0, 0]; this.mint = 0; this.wake = 0; this.split = false; this.at = V(0, 0, 0);
    ctx.on((dt, t) => { N.position.copy(this.at).y += Math.sin(t * 1.3) * 0.03; if (this.split) { const w = Math.sin(t * 2.1), s = clamp(w * 2.2, -1, 1); this.on = [clamp(s), clamp(-s)]; } this.fans.forEach((f, i) => { this.k[i] += ((this.seen[i].length ? this.on[i] : 0) - this.k[i]) * Math.min(1, dt * 7); this.fan(f, this.seen[i], this.k[i]); f.k(this.k[i]); }); this.draw(t); });
  }
  draw(t) { const N = this.g, w = this.wake * (this.split ? 0.8 + 0.2 * Math.sin(t * 4.2) : 1); if (this.mint > 0) N.set(0, 'mint', this.mint); else N.set(0, '#ffd98a', w * 0.9); }
  /** the fan leaves the glass and just covers the side of the blocks that it lights: from above when they lie under it, from the side when they stand beside it */
  fan(f, L, k) { if (k > 0.01) L.forEach(b => b.lit(k * 0.30)); if (!L.length) return; const m = L.reduce((a, b) => a.add(b.position), V(0, 0, 0)).divideScalar(L.length), c = this.at, h = L[0].size / 2, r = this.size * 0.2, lie = !this.split, p = c.clone(), q = c.clone(); if (lie) { const s = Math.sign(m.y - c.y); p.y += s * this.size * 0.44; q.set(m.x, m.y - s * h, c.z); } else { const s = Math.sign(m.x - c.x); p.x += s * r; q.set(m.x - s * h, m.y, c.z); } const span = Math.max(...L.map(b => (lie ? Math.abs(b.position.x - m.x) : Math.abs(b.position.y - m.y)))) + h * 0.92; f.aim(p, q, r * 0.7, span); }
  come(p) { const N = this.g; N.visible = true; this.at.copy(p); quiet(this.ctx.tween(0.7, k => { this.at.copy(p).add(V(-0.9 * (1 - k), 0.5 * (1 - k), 0)); N.scale.setScalar(Math.min(1, 0.3 + k)); }, 'out')); this.ctx.sfx('lamp'); quiet(this.ctx.tween(0.6, k => { this.wake = k; })); }
  /** goes to p, k 0..1 */
  to(p, k) { if (!this.a || k <= 0.02) this.a = this.at.clone(); this.at.lerpVectors(this.a, p, k); if (k >= 1) this.a = null; }
  look(L) { this.split = false; for (const s of this.seen) s.forEach(b => b.lit(0)); if (L.length) { this.seen = [L, []]; this.on = [1, 0]; } else this.on = [0, 0]; }
  /** two sides, one after the other: it cannot decide */
  doubt(a, b) { this.seen = [a.blocks, b.blocks]; this.split = true; }
  agree() { const c = this.ctx; this.split = false; c.sfx('good'); quiet(c.tween(0.35, k => { this.mint = k; }, 'out')); }
  rest() { this.on = [0, 0]; quiet(this.ctx.tween(0.5, k => { this.mint = 1 - k; })); }
}

/** the other Sentries, far behind: rows of small lanterns on the ground, never behind the things of the lesson. Most of them agree: enough is not all */
function crowd(ctx, S, P, port) {
  const L = []; for (let j = 0; j < 5; j++) for (let i = -9; i <= 9; i++) { const z = -4.5 - j * 2.1, x = (i + (j % 2) * 0.5) * 1.55; if (Math.hypot(x, z) < 13.6) L.push([x, 0.03, z]); }
  if (port) for (let j = 0; j < 3; j++) for (let i = -3; i <= 3; i++) L.push([(i + (j % 2) * 0.5) * 0.86, 0.03, 2.3 + j * 0.95]); /* held upright, a phone shows the quay in front of the lesson too */
  const cam = ctx.app.camera, q = V(0, 0, 0), px = p => { ctx.stage.localToWorld(q.set(...p)).project(cam); return [(q.x * 0.5 + 0.5) * innerWidth, (0.5 - q.y * 0.5) * innerHeight]; }, maren = px([-6.9, 0, -1.2])[0], keep = L.filter(p => { const [x, y] = px(p); if (!ctx.isle.landmark.dry(ctx.stage.localToWorld(q.set(...p)))) return false; if (!port && Math.abs(x - maren) < innerWidth * 0.062) return false; return x > 14 && x < innerWidth - 14 && y < innerHeight * (port ? 0.80 : 0.84); });
  const N = S.lanterns(keep, { size: port ? 0.62 : 0.55 }), one = N.spots[0].scale.x, d = keep.map(p => Math.hypot(p[0], p[2] + 3) * 0.075), yes = keep.map((p, i) => (i * 7) % 5 !== 3), run = (dur, f) => ctx.tween(dur, (k, t) => { N.spots.forEach((o, i) => f(o, i, t * dur)); N.place(); }, 'lin'); N.spots.forEach(o => o.scale.setScalar(0.001)); N.place();
  return { up: () => run(1.9, (o, i, s) => { const e = clamp((s - d[i]) / 0.4), k = 1 - (1 - e) ** 3; o.scale.setScalar(Math.max(0.001, one * k)); if (yes[i]) N.set(i, 'mint', clamp((s - d[i] - 0.15) / 0.35)); }), down: () => run(0.6, (o, i, s) => o.scale.setScalar(Math.max(0.001, one * (1 - clamp(s / 0.6))))).then(() => { N.visible = false; }) };
}

export const level = { id: 'ancre', steps: 4, cast: { maren: { fr: 'Maren, garde de l’ancre', en: 'Maren, anchor keeper', color: '#20707c' } }, where, text, landmark, play };
