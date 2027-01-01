// Chapter 2. Who keeps the blue row, and what they do when it splits in two: every node weighs the branches and keeps the one that cost the most work, even when it is shorter.
import { stage } from '../core/stage.js';
import { THREE } from '../core/kit.js';
import { clamp } from '../core/noise.js';
import { Lock, Links } from '../core/stage_metal.js';
import { Lanterns } from '../core/stage_pieces.js';
import { landmark, crew } from './set_fourches.js';
import { Balance, Bowl, Shell, Node, foul, signpost } from './fourches_parts.js';
import { welcome, mossy, pedestal } from './staging.js';
import { text, where } from './fourches_text.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z), quiet = p => p?.catch?.(() => {}), LIGHT = { size: 0.86, gap: 0.27, heavy: -0.17 }, HEAVY = { size: 0.95, gap: 0.47, heavy: 1 }, BIG = 1.1; // a light block, a heavy one, and the side of a heavy one

async function play(ctx) {
  const S = stage(ctx), port = ctx.portrait, say = (k, who = 'orso') => ctx.say(k, { who }); S.steps = 4; S.calm(); ctx.messages({ port: 'low', flat: 'words', wide: 'words' }); ctx.turn(0.3); const { bear } = crew(ctx);
  // the scene does what the bubble says. Whoever reads faster than it moves sees the rest at six times the pace: a bubble does not wait for a picture
  const tick = ctx.tick; let pace = 1; ctx.tick = dt => { for (let i = 0; i < pace && !ctx.dead; i++) tick.call(ctx, dt); }; const both = async (talk, show) => { quiet(show); await talk; pace = 6; await show; pace = 1; };

  // 1. where we are: the blue row runs. Four nodes come and stand in front of it, each with its own copy
  const M = S.model({ know: ['btc', 'core'] }), { core } = M.rows, nodes = [0, 1, 2, 3].map(() => S.add(new Node(ctx, { size: port ? 0.76 : 0.86 }))), front = [-1.62, -0.54, 0.54, 1.62].map(x => V(x * (port ? 1 : 1.42) - (port ? 0.72 : 1.05), 0.42 * nodes[0].scale.x, port ? 6.0 : 5.5)); nodes.forEach(n => { n.visible = false; }); M.watch.visible = false; ctx.floor('core'); M.run(0.6);
  const post = S.add(signpost()), stones = S.add(mossy()); post.position.set(-7.75, 0, -2.4); post.rotation.y = 0.42; stones.position.set(port ? 3.0 : 4.45, 0.02, port ? 3.4 : 1.0);
  const far = S.add(new Lanterns(FAR(port).map(([x, z]) => [x, 0, z]), { size: 0.66 })); quiet(crowd(ctx, far));
  const whole = () => { const P = M.frame(); if (!port) { P.box.h += 0.35; P.box.at[1] -= 0.26; } return P; }; let P = M.frame(); P.box.h += port ? 1.2 : 2.6; P.box.at[1] -= port ? 0.55 : 1.34; P.shot.pitch = 0.15; welcome(ctx, S, bear, P, P.shot); /* a little wider than the stand: the ground in front of it belongs to the picture */ quiet(ctx.wait(3.4).then(() => M.glint('core'))); await say('m1');
  await both(say('m2'), arrive(ctx, M, nodes, front, far));

  // 2. two miners win at the same time: the chain splits. Each branch grows, then a balance tells which one took more work
  await M.rest(); const seed = core.block(1), n0 = M.num + core.made - 1; P = S.board({ at: [0, 4.1, 1.2], tall: 67, beside: true }); const T = S.chain({ at: S.where(seed).toArray(), axis: 'y', first: n0, count: 0, size: 0.9, max: 4 }), root = T._make(S.block({ size: 0.9, n: seed.n, pays: seed.pays, seed: seed.seed })); T.settle(); T.line.k(0); seed.out = 1; seed.visible = false;
  P.look({ dur: 1.7 }); ctx.sfx('pick'); nodes.forEach((n, i) => { const a = n.position.clone(); quiet(ctx.wait(i * 0.05).then(() => ctx.tween(0.75, k => { n.position.copy(a).add(V((i < 2 ? -1 : 1) * 3.4 * k, 1.2 * k, 0)); n.scale.setScalar(Math.max(0.01, nodes[0].tall * (1 - 0.8 * k))); }, 'in')).then(() => { n.visible = false; })); }); quiet(T.shiftTo(P([50, 92]), 1.35)); quiet(ctx.tween(1.35, k => { root.scale.setScalar(0.956 + 0.044 * k); T.line.k(clamp(k * 3 - 2)); })); quiet(ctx.wait(0.25).then(() => M.sink(0.95)));
  const W = S.add(new Balance(ctx, { arm: 1.6 })); W.visible = false; W.position.copy(P([50, 92])).y += 0.45; const F = fork(ctx, T, W, [{ size: LIGHT.size, gap: LIGHT.gap, half: LIGHT.size * (1 + LIGHT.heavy * 0.16) / 2 }, { size: HEAVY.size, gap: HEAVY.gap, half: BIG / 2 }]), [L, R] = F.arms;
  await both(say('r1'), race(ctx, S, F)); await both(say('r2'), grow(ctx, S, F, W));
  await taps(ctx, S, () => S.where(W.pin), { key: 'o1' }); quiet(W.pop()); ctx.sfx('burst'); await ctx.wait(0.12); W.goal = Math.asin(0.36 / W.arm); ctx.sfx('whoosh', { d: 0.6 }); await ctx.wait(0.48); ctx.sfx('dock'); ctx.cam.shake(0.2); await both(say('r3'), ctx.wait(0.35).then(() => add(ctx, W, R)));

  // 3. four nodes look at the two branches. Yours chooses first, the others find the same answer by themselves
  S.unlabel(); P = S.board({ at: [0, 3.38, 1.2], tall: 60, beside: true }); P.look({ dur: 1.5, pitch: 0.12 }); W.goal = 0; quiet(W.melt(0.7)); quiet(ctx.wait(0.35).then(() => ctx.tween(0.9, k => { F.tie = k; }, 'out')));
  const high = [0.80, 1.18, 0.80, 0.80], line = [-2.42, -1.30, 0.92, 1.95].map((x, i) => V(x, 0.42 * high[i], 2.5)), mine = nodes[1]; await both(say('r4'), ctx.wait(0.4).then(() => row(ctx, nodes, line, high)).then(() => { const l = S.label(mine, 'l3', { side: 't', r: 0.62 }); if (!port && innerHeight < 480) l.dx = -24; /* on a small screen held sideways the name is as large as the block beside it */ }));
  const rail = c => { const o = S.add(new THREE.Object3D()), f = () => { const y = c.blocks.map(b => b.position.y); o.position.set(c.blocks[0].position.x, clamp(mine.position.y, y[0], y.at(-1)), T.at.z); }; f(); o.off = ctx.on(f); return o; }, rails = F.arms.map(rail); let slips = ctx.mistakes, bad = 0; const off = ctx.on((dt, t) => { if (ctx.mistakes !== slips) { slips = ctx.mistakes; bad = 0.9; } if (bad > 0) { bad = Math.max(0, bad - dt); mine.light(bad > 0 ? 0.35 + 0.35 * Math.sin(t * 38) * Math.sin(t * 13) : 1); } });
  await S.slide(mine, { obj: rails[1], radius: port ? 92 : 110 }, { key: 'o2', no: [[rails[0], 'e1']], land: false, delay: 4, onOver: t => F.arms.forEach((c, i) => c.blocks.forEach(b => b.lit(t && t.obj === rails[i] ? 0.22 : 0))) }); rails.forEach(o => { o.off(); o.removeFromParent(); }); off(); mine.light(1); S.unlabel();
  const last = R.blocks.at(-1); P = S.board({ at: [0, 4.25, 1.2], tall: 58, beside: true }); P.look({ dur: 1.4, pitch: 0.12 }); { const a = mine.position.clone(), b = last.position.clone().add(V(0, BIG / 2 + 0.42 * high[1], 0)); await ctx.tween(0.6, k => { mine.position.lerpVectors(a, b, k); mine.position.y += Math.sin(k * Math.PI) * 0.3; mine.position.z = a.z + (b.z - a.z) * k + Math.sin(Math.PI * Math.min(1, k * 1.15)) * 1.1; }, 'io'); } ctx.sfx('lock'); ctx.cam.shake(0.08); quiet(mine.keep(R.blocks)); quiet(run(ctx, [...R.blocks].reverse().concat(root), R.line));
  await both(say('r5'), follow(ctx, nodes, F).then(() => { quiet(echo(ctx, far)); }));

  // 4. the branch that nobody keeps falls. Our payment waits outside, then goes into the next block
  P = S.board({ at: [0, 4.1, 1.2], tall: 74, beside: true }); const bed = P([24, 76]), bowl = S.add(new Bowl({ r: 0.86 })), stone = S.add(pedestal(bed.y - 0.40, 0.34)), pearl = S.pearl({ r: 0.36 }).sign(1), pals = [-1, 1].map(() => S.pearl({ ours: false, r: 0.21 })); bowl.add(stone); stone.position.y = -0.40; bowl.position.copy(bed); for (const o of [bowl, ...pals]) o.visible = false;
  const A = S.chain({ at: R.blocks[0].position.toArray(), axis: 'y', first: n0 + 1, count: 0, size: HEAVY.size, gap: HEAVY.gap, max: 5 }); let next = null; await both(say('r6', 'nova'), (async () => {
    await fall(ctx, L, pearl); quiet(S.leave(nodes, { gap: 0.06 })); for (const b of R.blocks.splice(0)) A._make(b); A.room = 4; A.want = A.shift = -(n0 + 1); A.settle(); F.on = false; R.visible = false; quiet(ctx.tween(0.6, k => { root.gone = k; T.line.k(1 - k); }, 'io').then(() => { T.visible = false; })); P.look({ dur: 1.5, pitch: 0.12 }); quiet(A.shiftTo(P([73, 87]), 1.4));
    bowl.visible = true; ctx.sfx('dock'); quiet(ctx.tween(0.8, k => { bowl.position.copy(bed).y -= 3.4 * (1 - k); }, 'out')); await ctx.wait(0.55); await pearl.fly(bed.clone().add(V(0, 0.12, 0)), { dur: 0.75, arc: 0.6 }); ctx.sfx('drop'); S.label(bowl, 'l4', { side: 'b', r: 0.5 });
    pals.forEach((p, i) => { const e = bed.clone().add([V(-0.42, -0.05, -0.12), V(0.40, -0.05, -0.16)][i]); p.position.copy(e).y += 1.5; p.visible = true; quiet(ctx.tween(0.45 + i * 0.1, k => { p.position.copy(e).y += 1.5 * (1 - k); p.scale.setScalar(Math.min(1, 0.2 + k)); }, 'in').then(() => ctx.sfx('tick', { pitch: i }))); });
    next = S.block({ clear: true, n: S.num(n0 + 4), pays: 0, size: HEAVY.size, heavy: 1, seed: 21 }); next.open(1); next.position.copy(A.place(A.next)).y += 0.30; A.wait(1); await S.enter(next); })());
  await S.slide(pearl, next, { key: 'o3', no: A.blocks.slice(-2).map(q => [q, 'e2']), land: false, front: 0.95 }); S.unlabel(); const seal = (async () => {
    await into(ctx, pearl, next, 1); quiet(ctx.tween(0.7, k => { bowl.position.copy(bed).y -= 3.4 * k; }, 'in').then(() => { bowl.visible = false; })); await Promise.all(pals.map((p, i) => ctx.wait(i * 0.14).then(() => into(ctx, p, next, i ? 2 : 0)))); next.pays = 3; await shut(ctx, next); await A.hook(next, { slide: false });
    P = S.board({ at: next.position.toArray(), tall: 150, beside: true }); P.look({ dur: 1.5, pitch: 0.10 }); const low = A.blocks.slice(0, -2); quiet(run(ctx, [...A.blocks].reverse(), A.line)); await ctx.tween(0.9, k => low.forEach(b => b.fade(k))); low.forEach(b => { b.visible = false; }); })(); quiet(seal); await ctx.wait(0.55); await both(say('r7', 'nova'), seal);

  // 5. somebody wants a payment of our block back, and makes another branch in the shade. Every block above the pearl is work that he must do again
  const D = cheat(ctx, S, A, next, W, n0); await both(say('r8'), D.story); await pile(ctx, S, D); const chase = D.chase(); await say('r9'); S.unlabel();

  // 6. back to the model: the nodes take their places on the posts, around Core
  P = whole(); P.look({ dur: 1.7 }); const back = home(ctx, S, M, D, nodes, seed, n0, chase).then(() => { quiet(echo(ctx, far)); }); quiet(back); await ctx.wait(0.5); await both(say('m3'), back); M.run(1); if (!port) M.look({ on: 'core', dur: 1.6 }); const ring = lack(ctx, core); await say('m4', 'nova'); ring();
  await ctx.quiz({ q: 'q', a: ['q1', 'q2', 'q3'], ok: 1, why: 'why' }); return {};
}

// ---------- 1. the nodes ----------
/** where the nodes stand around the model (x, z): they are many. The last four are those that come forward */
const FAR = port => port ? [[-7.6, -4.6], [-8.7, -4.0], [-5.3, -5.6], [-3.7, -4.6], [3.5, -4.8], [-2.96, -3.0], [-2.98, 0.7], [-3.16, -1.5], [3.2, -1.9], [3.02, 0.5]] : [[-8.8, -4.6], [-9.7, -2.6], [-5.2, -5.6], [-3.6, -6.2], [3.8, -6.2], [6.4, -4.2], [-4.95, 1.2], [-4.9, -2.4], [5.0, -2.6], [5.5, -0.7]];
/** they light up here and there, then stay in the background */
async function crowd(ctx, far) {
  const n = far.n; far.all('blue', 0.06); await Promise.all(far.spots.map((o, i) => ctx.wait([0.7, 0.4, 1.0, 1.9, 2.2, 2.0, 2.4, 2.9, 2.6, 3.1][i]).then(() => { if (!o.visible) return; ctx.sfx('tick', { pitch: [0, 4, 7, 9, 12, 7, 4, 9, 11, 14][i] }); return ctx.tween(0.6, k => { if (o.visible) far.set(i, 'blue', 0.06 + 0.94 * k); }, 'out'); }))); await ctx.wait(1.2); await ctx.tween(1.4, k => { for (let i = 0; i < n; i++) if (far.spots[i].visible) far.set(i, 'blue', 1 - 0.5 * k); }, 'io');
}
/** the same answer everywhere: a light goes through all of them */
const echo = (ctx, far) => Promise.all(far.spots.map((o, i) => o.visible && ctx.wait((i * 7 % 10) * 0.11).then(() => ctx.tween(0.7, k => far.set(i, 'blue', 0.5 + 0.5 * Math.sin(k * Math.PI)), 'lin'))));
/** four lanterns come from far away, copy the row, then check it block by block */
async function arrive(ctx, M, nodes, places, far) {
  quiet(M.rest()); const tall = nodes[0].scale.x; nodes.forEach(n => { n.tall = tall; }); await Promise.all(nodes.map(async (n, i) => { const b = places[i], j = far.n - 4 + i, o = far.spots[j], s = o.scale.x, a = o.position.clone().add(V(0, 0.42 * s, 0)); await ctx.wait(0.1 + i * 0.17); o.visible = false; o.scale.setScalar(0.001); far.set(j, 'off').place(); n.position.copy(a); n.visible = true; n.light(1); await ctx.tween(0.95, k => { n.position.lerpVectors(a, b, k).y += Math.sin(Math.PI * k) * 0.9; n.scale.setScalar(s + (tall - s) * k); }, 'io'); ctx.sfx('lamp', { pitch: [0, 4, 7, 12][i] }); }));
  const row = M.rows.core, L = [4, 3, 2, 1].map(i => row.block(i)).filter(b => b.visible && b.u.uFade.value < 0.9); await ctx.wait(0.1); quiet(ctx.tween(0.9, k => L.forEach(b => b.lit(0.4 * Math.sin(k * Math.PI))), 'lin')); await Promise.all(nodes.map((n, i) => ctx.wait(i * 0.12).then(() => n.keep(L, { sound: !i, dur: 0.7 })))); await ctx.wait(0.3);
  await Promise.all(L.map((b, j) => ctx.wait(j * 0.22).then(() => { ctx.sfx('tick', { pitch: 5 + j }); return ctx.tween(0.5, k => { const q = Math.sin(k * Math.PI); b.lit(0.55 * q); nodes.forEach(n => n.flash(j, q)); }, 'lin'); })));
}

// ---------- 2. the fork ----------
/** Two branches start from the newest block of T and stand on the two plates of the balance W. tie 0..1 = how much there is of the two chains that hold them to this block */
function fork(ctx, T, W, sides) {
  const base = T.blocks.at(-1), F = { tie: 0, on: true, root: base }, p = V(0, 0, 0), arms = F.arms = sides.map(({ half, ...o }, i) => { const c = T.branch(base.i, { lane: [(i ? 1 : -1) * W.arm, 0, 0], ...o }); c.half = half; c.line.from(9); return c; });
  ctx.on(() => { if (!F.on) return; arms.forEach((c, i) => {
    W.plate(i, p); const e = W.v * -0.045 * (i ? 1 : 1.25), a = Math.cos(e), b = Math.sin(e); c.rotation.z = e; c.position.set(p.x - p.x * a + p.y * b, p.y - p.x * b - p.y * a, 0); p.y += c.half; c.lane.copy(p).sub(T.at).addScaledVector(c.dir, -c.step); // the pile sways round its plate
    const B = c.blocks.filter(q => !q.free), f = B[0]?.position; if (!f) return c.line.from(9); const o = base.position, u = base.body.scale.y / 2, m = f.y - c.half - o.y - u, q = (x, y) => V(o.x + (f.x - o.x) * x, o.y + u + m * y, o.z); c.line.set([q(0, 0), q(0.03, 0.14), q(0.24, 0.36), q(0.76, 0.64), q(0.97, 0.86), q(1, 1), B.at(-1).position]);
    const own = (B.at(-1).position.y - f.y + c.half) / Math.max(c.line.u.uLen.value, 1e-3); c.line.from(B.length < 2 && F.tie < 0.01 ? 9 : (1 - own) * (1 - F.tie) - (F.tie >= 1 ? 1 : 0)); }); });
  return F;
}
/** a new block falls on its pile */
async function drop(ctx, c, o, h, hard, pitch = 0) {
  const b = c._make(o); b.free = true; b.gone = 0.99; b.fade(0.99); await ctx.tween(hard ? 0.34 : 0.28, (k, t) => { b.gone = 1 - Math.min(1, t * 2.4); b.position.copy(c.place(b.i)).y += h * (1 - k); b.fade(b.gone); }, 'in'); b.free = false; b.gone = 0; ctx.sfx(hard ? 'drop' : 'tick', { pitch }); if (hard) { ctx.cam.shake(0.09); quiet(ctx.tween(0.3, k => b.lit(0.3 * (1 - k)), 'out')); } return b;
}
/** two hammers fall at the same instant on two blocks: both hook on to the same one */
async function race(ctx, S, F) {
  await ctx.wait(1.0); const [L, R] = F.arms, made = [[L, { heavy: LIGHT.heavy, pays: 3, ours: true, seed: 3 }], [R, { heavy: 1, pays: 5, seed: 11 }]].map(([c, o]) => { const b = c._make({ ...o, clear: true }); b.line_ = c.line; c.line.go(0); return b; }); F.tie = 1; quiet(S.enter(made, { gap: 0, dur: 0.4 })); ctx.sfx('tick'); await ctx.wait(0.08);
  const arm = [-1, 1].map((s, i) => { const h = S.hammer({ size: 0.78 }), b = made[i].position; if (s < 0) h.scale.x *= -1; h.rotation.y = s * -0.62; h.position.set(b.x, b.y + 4.2, b.z + 0.1); return h; }), tops = made.map(b => b.position.clone().add(V(0, b.body.scale.y / 2, 0))); await Promise.all(arm.map((h, i) => ctx.move(h, tops[i].clone().add(V(0, 1.15, 0.1)), 0.75, { ease: 'out' }))); await ctx.wait(0.12);
  let hit = 0; await Promise.all(arm.map((h, i) => h.strike(tops[i].clone().add(V(0, 0, 0.05)), () => { const b = made[i]; quiet(ctx.tween(0.45, k => { b.tint('sys', k); b.clear(1 - k); b.lit(0.9 * (1 - k)); }, 'out')); if (hit++) return; ctx.sfx('ring', { pitch: 0 }); ctx.sfx('burst'); ctx.cam.shake(0.22); quiet(ctx.wait(0.22).then(() => { ctx.sfx('whoosh', { d: 0.4 }); return ctx.tween(0.65, k => F.arms.forEach(c => c.line.go(k)), 'out'); }).then(() => { ctx.sfx('lock'); F.arms.forEach(c => c.line.go(1)); })); }))); quiet(Promise.all(arm.map(h => ctx.move(h, h.position.clone().add(V(0, 4.4, 0)), 0.6, { ease: 'in' }).then(() => { h.visible = false; })))); await ctx.wait(0.35);
}
/** four light blocks on the left, three heavy ones on the right. Then the balance opens under them, still held by its pin */
async function grow(ctx, S, F, W) {
  const [L, R] = F.arms; await ctx.wait(0.15); for (let j = 1; j < 4; j++) { quiet(drop(ctx, L, { heavy: LIGHT.heavy, pays: 3 + j % 2, seed: 3 + j }, 0.8, false, j * 2)); await ctx.wait(0.17); } await ctx.wait(0.16); S.label(L.blocks.at(-1), 'l1', { side: 't', r: 0.5 });
  await drop(ctx, R, { heavy: 1, pays: 5, seed: 12 }, 1.5, true); await drop(ctx, R, { heavy: 1, pays: 5, seed: 13 }, 1.5, true); S.label(R.blocks.at(-1), 'l2', { side: 't', r: 0.55 }); quiet(ctx.tween(0.5, k => { F.tie = 1 - k; }, 'io')); await ctx.wait(0.1); ctx.sfx('dock'); await W.grow(0.75); ctx.sfx('lock');
}
/** the work of each heavy block goes down into the plate, one after the other: it adds up */
async function add(ctx, W, c) { for (let j = c.blocks.length - 1; j >= 0; j--) { const b = c.blocks[j]; quiet(ctx.tween(0.55, k => b.lit(0.6 * Math.sin(k * Math.PI)), 'lin')); W.v += 0.10; ctx.sfx('ring', { pitch: [7, 4, 0][j] ?? 0 }); await ctx.wait(0.34); } }

// ---------- 3. the choice ----------
/** the nodes hop to their places on the ground, two from each side */
async function row(ctx, nodes, line, high) {
  await Promise.all(nodes.map(async (n, i) => { const s = i < 2 ? -1 : 1, a = line[i].clone().add(V(s * 1.7, 0, -0.2)); n.drop(1); n.visible = false; await ctx.wait([0.22, 0, 0.1, 0.32][i]); n.visible = true; n.position.copy(a); n.light(1); const b = a.clone().lerp(line[i], 0.5); quiet(ctx.tween(0.3, k => n.scale.setScalar(high[i] * (0.2 + 0.8 * k)), 'out')); await ctx.move(n, b, 0.34, { hop: 0.42, ease: 'lin', scale: null }); ctx.sfx('tick', { pitch: i }); await ctx.move(n, line[i], 0.34, { hop: 0.42, ease: 'lin' }); n.scale.setScalar(high[i]); ctx.sfx('tick', { pitch: 4 + i }); }));
}
/** light runs down a branch, from its newest block to the block where it starts */
async function run(ctx, blocks, line) { if (line) quiet(ctx.tween(0.9, k => line.pulse(1 - k), 'io').then(() => line.pulse(-1))); await Promise.all(blocks.map((b, j) => ctx.wait(j * 0.13).then(() => ctx.tween(0.5, k => b.lit(0.5 * Math.sin(k * Math.PI)), 'lin')))); }
/** the three others look at the lighter branch first, then go to the same one: each at its own pace, nobody asks nobody */
async function follow(ctx, nodes, F) {
  const [, R] = F.arms, B = R.blocks; await Promise.all([0, 2, 3].map(async (i, j) => { const n = nodes[i], b = B[j].position.clone().add(V(BIG / 2 + 0.42, -0.02, 0.62)); await ctx.wait(0.15 + j * 0.62); ctx.sfx('pick', { pitch: j * 2 }); const a = n.position.clone(), l = V(-0.55, 2.7 + j * 0.8, 1.9); await ctx.tween(0.62, k => { n.position.lerpVectors(a, l, k); }, 'io'); quiet(ctx.tween(0.3, k => n.light(1 - 0.55 * Math.sin(k * Math.PI)), 'lin')); await ctx.wait(0.16); await ctx.tween(0.6, k => { n.position.lerpVectors(l, b, k).z += 0.9 * Math.sin(k * Math.PI); }, 'io'); ctx.sfx('ring', { pitch: [0, 4, 7][j] }); await n.keep(B, { sound: false }); }));
  quiet(run(ctx, [...B].reverse().concat(F.root), R.line));
}

// ---------- 4. the waiting room ----------
/** the branch loses its colour from the top, our pearl comes out of it, and it falls */
async function fall(ctx, c, pearl) {
  c.blocks.slice().reverse().forEach((b, j) => quiet(ctx.wait(j * 0.10).then(() => { ctx.sfx('tick', { pitch: 3 - j }); const d = b.u.uDense.value; return ctx.tween(0.45, k => { b.tint('old', k); b.u.uDense.value = d + (2.2 - d) * k; }, 'io'); }))); c.line.color('#aeb9c8'); await ctx.wait(0.45);
  const b = c.blocks[0], s = 0.15 * b.size / 0.36; quiet(ctx.tween(0.7, k => pearl.scale.setScalar(s + (1 - s) * k), 'out')); ctx.sfx('pick'); quiet(pearl.from(b, b.position.clone().add(V(0.25, 0.1, 1.15)), { dur: 0.7, arc: 0.25, ease: 'out' })); await ctx.wait(0.5);
  quiet(ctx.tween(0.9, k => { c.position.y = -1.1 * k; c.blocks.forEach((q, j) => { q.gone = k; q.rotation.z = (j % 2 ? 0.16 : -0.12) * k * (j + 1) * 0.5; }); c.line.k(1 - k); }, 'in').then(() => { c.visible = false; })); await ctx.wait(0.35);
}
/** a payment goes into an open block by its top, to place i */
async function into(ctx, p, b, i) {
  const s = p.scale.x, small = (p.ours ? 0.15 : 0.105) * b.size / p.r, a = p.position.clone(), e = V(b.P[i].x, 0, b.P[i].z).multiplyScalar(b.body.scale.x).add(b.position); e.y += b.size * 0.5; await ctx.tween(0.5, (k, t) => { p.position.lerpVectors(a, e, k).y += Math.sin(t * Math.PI) * 0.5; p.scale.setScalar(s + (small - s) * k); }, 'io'); p.visible = false; ctx.sfx('drop'); if (p.ours) { b.show(b.pays, true); b.put(1, 0); } await ctx.tween(0.4, k => b.put(i, 0.12 + 0.88 * k), 'lin');
}
/** the lid closes, the clear glass takes the colour of the chain */
async function shut(ctx, b) { await ctx.tween(0.34, k => b.open(1 - k), 'in'); ctx.sfx('tick', { pitch: 5 }); await ctx.tween(0.5, k => { b.tint('sys', k); b.clear(1 - k); b.lit(0.3 * Math.sin(k * Math.PI)); }, 'io'); }

// ---------- 5. the cheater ----------
const FIVE = { size: 0.74, gap: 0.338, half: 0.43 };
/** one payment of our block is red: it leaves, and lies in another block, on another branch that starts before ours. Both stand on the balance */
function cheat(ctx, S, A, ours, W, n0) {
  const D = { W, shells: [] }, base = A.block(n0 + 3); D.story = (async () => {
    ctx.sfx('bad', { pitch: -4 }); await ctx.tween(0.6, k => { ours.foul(k); ours.lit(0.35 * Math.sin(k * Math.PI)); }, 'out'); await ctx.wait(0.45);
    const P = D.P = S.board({ at: [0, 4.1, 1.2], tall: 60, beside: true }); P.look({ dur: 1.5, pitch: 0.12 }); const root = P([50, 93]), T = D.T = S.chain({ at: base.position.toArray(), axis: 'y', first: n0 + 3, count: 0, size: FIVE.size, max: 9 }); for (const b of A.blocks.splice(0)) if (b === base) T._make(b); else if (b !== ours) { S.g.attach(b); b.visible = false; } A.line.k(0); A.wait(0); A.visible = false; T.settle(); T.line.k(0);
    W.goal = null; W.a = 0; W.v = 0; W.set(0); W.position.copy(root).y += 0.43; const F = D.F = fork(ctx, T, W, [FIVE, { ...FIVE, kind: 'bad', numbers: false }]), [L, R] = F.arms; L._make(ours); ours.free = true; const s = FIVE.half * 2 / BIG, a = ours.position.clone(); quiet(T.shiftTo(root, 1.2)); quiet(ctx.tween(1.2, k => { ours.position.lerpVectors(a, L.place(ours.i), k); for (const b of [ours, base]) b.scale.setScalar(1 + (s - 1) * k); T.line.k(clamp(k * 3 - 2)); }).then(() => { ours.free = false; })); quiet(ctx.wait(0.7).then(() => ctx.tween(0.6, k => { F.tie = k; }, 'out'))); await ctx.wait(1.0);
    const red = foul(S, 0.13), h = S.where(ours), g = R.place(R.first); red.position.copy(h); ctx.sfx('whoosh', { d: 0.6 }); await ctx.tween(0.75, (k, t) => { red.position.lerpVectors(h, g, k); red.position.y += Math.sin(Math.PI * t) * 1.3; red.position.z += Math.sin(Math.PI * t) * 0.6; }, 'io'); const r1 = R._make({ heavy: 1, pays: 3, seed: 23 }); r1.foul(1).fade(0.99); r1.gone = 0.99; red.visible = false; ctx.sfx('drop'); await ctx.tween(0.45, k => { r1.gone = 1 - k; }, 'out');
    quiet(ctx.tween(0.5, k => { F.tie = 1 - k; }, 'io')); quiet(drop(ctx, R, { heavy: 1, pays: 4, seed: 27 }, 1.4, true)); await W.grow(0.7, { pin: false }); lean(D); ctx.sfx('dock'); quiet(ctx.tween(0.9, k => ours.lit(0.5 * Math.sin(k * Math.PI * 3) ** 2 * (1 - k)), 'lin')); await ctx.wait(0.45);
  })(); return D;
}
/** the balance follows the number of blocks on each side */
function lean(D) { const d = D.F.arms[0].blocks.length - D.F.arms[1].blocks.length, y = 0.42 * (1 - Math.exp(-Math.abs(d) * 0.55)) * Math.sign(d); D.y = y; D.W.goal = -Math.asin(y / D.W.arm); }
/** four blocks fall on ours, one for each touch. They swing at the end of a chain: the straighter they land, the better it rings */
async function pile(ctx, S, D) {
  const { F, W } = D, [L, R] = F.arms, rope = S.add(new Links({ size: 0.62, cut: () => (now ? [now] : []) })), plate = V(0, 0, 0), under = S.add(new THREE.Object3D()), sway = ctx.app.reduced ? 0.16 : 0.40; let now = null, t0 = 0, y = 0; rope.k(0);
  ctx.on(() => { W.plate(1, plate); under.position.copy(plate).y -= 0.62; D.shells.forEach((s, i) => s.position.copy(R.place(R.next + i)).add(R.position)); }); S.label(under, 'l5', { side: 'b', r: 0.1 });
  const hang = () => { const q = S.block({ n: S.num(L.next), pays: 3 + L.next % 3, size: FIVE.size, heavy: 1, seed: L.next }); q.thread('y'); now = q; t0 = ctx.time; y = Math.min(7.25, L.place(L.next).y + 1.55); q.visible = false; };
  const swing = ctx.on(() => { if (!now) return; const t = ctx.time - t0, k = Math.min(1, t / 0.35), a = sway * Math.sin(t * 2.7 + 0.9) * k; now.visible = true; now.scale.setScalar(Math.max(0.01, 1 - (1 - k) ** 3)); now.position.set(-W.arm + a, y + 0.05 * (1 - Math.cos(a * 2)) + 0.5 * (1 - k), D.P([50, 50]).z); now.rotation.z = a * 0.10; rope.set([V(-W.arm + a * 0.35, y + 3.2, now.position.z), now.position.clone()]); rope.k(k); }); hang();
  await taps(ctx, S, () => now ? now.position.clone().add(V(0, 0, 0.4)) : L.place(L.next), { key: 'o4', times: 4, on: async j => {
    await ctx.until(() => now && ctx.time - t0 > 0.36); /* a touch that comes early waits for the block */ const b = now, dx = b.position.x + W.arm, h = b.position.y, r0 = b.rotation.z; now = null; quiet(ctx.tween(0.25, k => rope.k(1 - k), 'out')); L._make(b); b.free = true; ctx.sfx('tick', { pitch: 2 }); await ctx.tween(0.27, k => { const p = L.place(b.i); b.position.set(p.x + dx, h + (p.y - h) * k, p.z); b.rotation.z = r0 * (1 - k); }, 'in');
    const good = Math.abs(dx) < 0.13; W.v -= 0.62; ctx.sfx('drop'); ctx.sfx('ring', { pitch: [0, 4, 7, 12][j] }); if (good) ctx.sfx('good', { pitch: j * 2 }); ctx.cam.shake(0.10 + j * 0.03); lean(D); quiet(squash(ctx, L)); quiet(ctx.tween(0.32, (k, t) => { const p = L.place(b.i); b.position.set(p.x + dx * (1 - k), p.y, p.z); if (t >= 1) b.free = false; }, 'back')); quiet(run(ctx, [...L.blocks].reverse(), L.line));
    quiet(ctx.wait(0.16).then(() => { const s = S.add(new Shell(FIVE.half * 2)); D.shells.push(s); s.show(0); ctx.sfx('tick', { pitch: -4 }); return ctx.tween(0.35, k => { s.show(k); s.scale.setScalar(0.7 + 0.3 * k); }, 'back'); })); await ctx.wait(0.36); if (j < 3) hang(); else await ctx.wait(0.15); } }); swing(); rope.visible = false; D.L = L; D.R = R;
  D.chase = () => { ctx.sfx('charge', { d: 2.4 }); let w = 0; return ctx.on(dt => { w += dt / 9; D.shells.forEach((s, i) => s.fill(clamp(w - i))); W.goal = -Math.asin((D.y - 0.05 * Math.min(2, w)) / W.arm); }); };
}
/** the pile gives a little under the shock */
async function squash(ctx, c) { const L = [...c.blocks]; await ctx.tween(0.34, (k, t) => { const e = Math.sin(t * Math.PI * 2) * (1 - t) * 0.07; L.forEach(b => b.body.scale.y = b.body.scale.x * (1 - e)); }, 'lin'); L.forEach(b => { b.body.scale.y = b.body.scale.x; }); }

// ---------- 6. the model ----------
/** the stand comes back. The new blocks take their places in the blue row, the nodes theirs on the posts, then the four light up together */
async function home(ctx, S, M, D, nodes, seed, n0, chase) {
  const { core } = M.rows, L = D.L, base = D.T.blocks[0], n = n0 + 8, all = L.blocks.slice(); chase(); core.list.forEach(b => { b.number(S.num(n + 1 - b.at)); b.out = 0; if (b.at === 5) b.show(3, true).foul(0); }); core.onShift = b => { b.number(S.num(n + 1 + core.made - made)); M._ring(); }; const made = core.made; seed.visible = true; M.lay(); core.lay();
  M.watch.spots.forEach((o, i) => { o.position.y = i < 2 ? 1.30 : 4.12; }); /* in the gaps between the rows: from everywhere, the four are seen */ M.watch.place(); const posts = M.watch.spots.map(o => o.position.clone().add(V(0, 0.42 * 0.62, 0))); quiet(ctx.wait(0.3).then(() => M.rise(1.1))); D.F.on = false; D.L.line.k(0); quiet(D.W.melt(0.6)); quiet(ctx.tween(0.6, k => { D.R.position.y -= 0.05 * k; D.R.blocks.forEach(b => { b.gone = k; }); D.R.line.k(1 - k); D.shells.forEach(s => { s.show(1 - k); s.glass.visible = false; }); base.gone = k; D.T.line.k(1 - k); }, 'in').then(() => { D.T.visible = D.R.visible = false; }));
  all.forEach((b, j) => { b.free = true; S.g.attach(b); }); L.blocks.length = 0; const row = Promise.all(all.map((b, j) => { const at = n + 1 - (n0 + 4 + j), to = V(core.right - at * core.step, core.F.y, core.F.z), a = b.position.clone(), s = b.scale.x, e = b.size * 1.16, z = core.F.size / e, gone = clamp(at - core.n + 1.2); return ctx.wait(0.1 + (all.length - j) * 0.07).then(() => ctx.tween(1.15, (k, t) => { b.position.lerpVectors(a, to, k); b.position.z += Math.sin(k * Math.PI) * 1.1; b.scale.setScalar(s + (z - s) * k); b.fade(gone * k * 0.999); }, 'io')).then(() => { b.visible = false; }); }));
  await ctx.wait(0.55); await Promise.all(nodes.map(async (q, i) => { const b = posts[i], s = i % 2 ? 1 : -1, a = b.clone().add(V(s * 2.2, 1.6 + i * 0.3, 2.4)); await ctx.wait(i * 0.12); q.position.copy(a); q.visible = true; q.drop(1); q.light(1); await ctx.tween(1.0, (k, t) => { q.position.lerpVectors(a, b, k).y += Math.sin(Math.PI * k) * 0.35; q.scale.setScalar(0.62 * Math.min(1, 0.4 + t)); q.light(1 - 0.9 * clamp(t * 2.5 - 1.5)); }, 'io'); ctx.sfx('tick', { pitch: i * 2 }); })); await row;
  nodes.forEach(q => { q.visible = false; }); M.watch.visible = true; await M.learn('node');
}
/** what is still missing: a ring that tries to close round a block, and never does */
function lack(ctx, core) { const b = core.block(1), r = new Lock(core.F.size); b.add(r); r.fade(0.55); let t = 0, on = 1; const off = ctx.on(dt => { t += dt; on = Math.max(0, on); r.set(0.70 * Math.min(1, t * 1.1) + 0.17 * Math.sin(Math.max(0, t - 0.9) * 1.9) ** 2); r.fade(1 - 0.86 * Math.min(1, t * 1.4) * on); }); return () => { quiet(ctx.tween(0.4, k => { on = 1 - k; }).then(() => { off(); r.removeFromParent(); r.dispose(); })); }; }

// ---------- gestures ----------
/** the whole screen is the button, `times` times. at() = where the finger shows it ; on(j) answers each touch. A touch that comes too soon is not lost: it counts as soon as the scene is ready */
async function taps(ctx, S, at, { key, times = 1, on } = {}) {
  S.goal(key, 'tap'); const G = S.show('tap', [at], { delay: 1.4 }); let j = 0, busy = false, next = false;
  await ctx._p(done => { const touch = async () => { if (j >= times) return; if (busy) { next = true; return; } busy = true; G.rest(true); await on?.(j); busy = false; if (++j < times) { G.rest(false); if (next) { next = false; return touch(); } return; } off(); h.off(); G.off(); ctx.hint = null; ctx.objective(null); done(); }, h = S._wide({ at: at(), onDown: () => { touch().catch(() => {}); } }), off = ctx.on(() => h.pad.position.copy(at())); ctx.hint = () => busy ? { wait: true } : { tap: h, do: () => h.onDown(null) }; });
}

export const level = { id: 'fourches', steps: 4, cast: { orso: { fr: 'Orso, garde de la gorge', en: 'Orso, gorge ranger', color: '#2f7358' } }, where, text, landmark, play };
