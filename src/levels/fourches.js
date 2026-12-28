// Chapter 2. Two versions of the chain: the fork itself is a balance, and the side that cost the most work wins, even when it is shorter.
import { stage } from '../core/stage.js';
import { THREE } from '../core/kit.js';
import { clamp } from '../core/noise.js';
import { landmark, crew } from './set_fourches.js';
import { Balance, Bowl, Shell } from './fourches_parts.js';
import { meet } from './meet.js';
import { text, where } from './fourches_text.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z), LIGHT = { size: 0.86, gap: 0.27, heavy: -0.17 }, HEAVY = { size: 0.95, gap: 0.47, heavy: 1 }, BIG = 1.1; // a light block, a heavy one, and the side of a heavy one

async function play(ctx) {
  const S = stage(ctx), port = ctx.portrait, flat = !port && innerHeight < 480, say = (k, who = 'orso') => ctx.say(k, { who }); S.steps = 4; S.calm(); await meet(ctx, S, crew(ctx).bear, { tall: 1.14 });

  // 1. two branches on a balance: four light blocks, three heavy ones
  let P = S.board({ at: [0, port ? 4.1 : 3.7, 1.2], tall: 70, wide: flat ? 55 : 72 }); P.look({ dur: 1.9, pitch: 0.08 });
  const root = P([50, 92], [64, flat ? 83 : 90]), T = S.chain({ at: root.toArray(), axis: 'y', first: 2997, count: 1, size: 0.9, max: 4 }), W = new Balance(ctx, { arm: port ? 1.6 : 2.3 }); W.position.copy(root).y += 0.45; S.add(W); T.settle(); T.show(0.7).catch(() => {});
  const low = W.position.y; W.visible = false; ctx.wait(0.45).then(() => { W.visible = true; return ctx.tween(0.55, (k, t) => { W.position.y = low + 1.3 * (1 - k); W.scale.setScalar(Math.max(0.01, Math.min(1, t * 1.6))); }, 'out'); }).then(() => ctx.sfx('drop')).catch(() => {});
  const side = (o, s) => { const c = T.branch(2997, { lane: [s * W.arm, 0, 0], ...o }); c.line.from(9); return c; }, L = side({ size: LIGHT.size, gap: LIGHT.gap }, -1), R = side({ size: HEAVY.size, gap: HEAVY.gap }, 1), arms = [L, R], half = [LIGHT.size * (1 + LIGHT.heavy * 0.16) / 2, BIG / 2], tmp = V(0, 0, 0); let glued = true;
  const stand = (c, p) => c.lane.copy(p).sub(T.at).addScaledVector(c.dir, -c.step); // the first block of a branch comes to a point
  ctx.on(() => { if (glued) arms.forEach((c, i) => { W.plate(i, tmp); const e = W.v * -0.045 * (i ? 1 : 1.25); c.rotation.z = e; c.position.set(tmp.x - tmp.x * Math.cos(e) + tmp.y * Math.sin(e), tmp.y - tmp.x * Math.sin(e) - tmp.y * Math.cos(e), 0); tmp.y += half[i]; stand(c, tmp); const b = c.blocks.filter(q => !q.free); c.line.from(b.length < 2 ? 9 : 1 - (b.at(-1).position.y - b[0].position.y) / Math.max(c.line.u.uLen.value, 1e-3)); }); });
  const drop = async (c, o, j, h, hard) => { await ctx.wait(j * (hard ? 0.24 : 0.09)); const b = c._make(o), y = V(0, h, 0); b.free = true; b.gone = 0.99; await ctx.tween(hard ? 0.34 : 0.3, (k, t) => { b.gone = 1 - Math.min(1, t * 2.4); b.position.copy(c.place(b.i)).addScaledVector(y, 1 - k); b.fade(b.gone); }, 'in'); b.free = false; b.gone = 0; ctx.sfx(hard ? 'drop' : 'tick', { pitch: hard ? 0 : j }); if (hard) { ctx.cam.shake(0.09); ctx.tween(0.3, k => b.lit(0.3 * (1 - k)), 'out').catch(() => {}); } };
  await ctx.wait(1.05); await Promise.all([0, 1, 2, 3].map(j => drop(L, { heavy: LIGHT.heavy, pays: 3 + j % 2, ours: !j, seed: 3 + j }, j, 0.8, false))); S.label(L.blocks.at(-1), 'l1', { side: port ? 't' : 'l', r: 0.5 });
  const landed = Promise.all([0, 1, 2].map(j => drop(R, { heavy: 1, pays: 5, seed: 11 + j }, j, 1.5, true))).then(() => S.label(R.blocks.at(-1), 'l2', { side: port ? 't' : 'r', r: port ? 0.55 : 0.72 })); landed.catch(() => {}); await say('r1'); await landed; await say('r2');
  await taps(ctx, S, () => S.where(W.pin), { key: 'o1' }); W.pop().catch(() => {}); ctx.sfx('burst'); await ctx.wait(0.12); W.goal = Math.asin(0.42 / W.arm); ctx.sfx('whoosh', { d: 0.6 }); await ctx.wait(0.48); ctx.sfx('dock'); ctx.cam.shake(0.2); R.blocks.forEach(b => ctx.tween(0.5, k => b.lit(0.4 * (1 - k)), 'out').catch(() => {})); await ctx.wait(0.75); await say('r3');

  // 2. your node, a small lantern, keeps one branch only
  S.unlabel(); glued = false; if (!port) S.board({ at: [0, flat ? 4 : 4.15, 1.2], tall: 70, wide: flat ? 50 : 64 }).look({ dur: 1.3, pitch: 0.08 }); /* the branches rise: so does the eye, or the instruction would hide the highest block */ const X = port ? 1.6 : 2.5, from = arms.map(c => c.lane.clone()), upto = arms.map((c, i) => V((i ? 1 : -1) * X, 1.75 + half[i], 0).sub(V(0, c.step, 0))); W.melt(0.7).catch(() => {});
  // both threads leave block 2997 by its eyelet, part, and enter each branch from below
  ctx.on(() => arms.forEach(c => { const f = c.blocks[0]?.position; if (glued || !f || !c.visible) return; const a = T.blocks[0].position, u = V(0, 0.45, 0), m = f.y - half[arms.indexOf(c)] - a.y - 0.45, q = (x, y) => V(a.x + (f.x - a.x) * x, a.y + 0.45 + m * y, a.z); c.line.set([a.clone().add(u), q(0.03, 0.14), q(0.24, 0.36), q(0.76, 0.64), q(0.97, 0.86), q(1, 1), c.blocks.at(-1).position]); }));
  ctx.tween(1.1, (k, t) => arms.forEach((c, i) => { c.lane.lerpVectors(from[i], upto[i], k); const u = c.line.u, own = (c.blocks.at(-1).position.y - c.blocks[0].position.y) / Math.max(u.uLen.value, 1e-3); c.line.from((1 - own) * (1 - clamp(t * 1.6 - 0.6)) - (t >= 1 ? 1 : 0)); }), 'io').catch(() => {});
  const tall = port ? 0.98 : 1.05, node = S.lanterns([[0, -0.42 * tall, 0]], { size: tall }), mid = P([50, 60], [64, flat ? 54 : 58]), light = { k: 0, bad: 0 }; ctx.on((dt, t) => { light.bad = Math.max(0, light.bad - dt); node.set(0, 'blue', light.k * (light.bad > 0 ? 0.35 + 0.35 * Math.sin(t * 38) * Math.sin(t * 13) : 1)); });
  node.visible = false; await ctx.wait(0.5); node.visible = true; await ctx.tween(0.9, k => { node.position.copy(mid).y += 2.6 * (1 - k); node.scale.setScalar(Math.min(1, 0.3 + k)); }, 'out'); ctx.sfx('lamp'); ctx.tween(0.5, k => { light.k = k; }, 'out').catch(() => {}); S.label(node, 'l3', { side: 't' }); await say(['r4', 'r5']);
  const rail = c => { const o = S.add(new THREE.Object3D()), f = () => { const y = c.blocks.map(b => b.position.y); o.position.set(c.blocks[0].position.x, clamp(node.position.y, y[0], y.at(-1)), 0).setZ(T.at.z); }; f(); o.off = ctx.on(f); return o; }, rails = arms.map(rail); let slips = ctx.mistakes; ctx.on(() => { if (ctx.mistakes !== slips) { slips = ctx.mistakes; light.bad = 0.9; } });
  await S.slide(node, { obj: rails[1], radius: port ? 92 : 110 }, { key: 'o2', no: [[rails[0], 'e1']], land: false, onOver: t => arms.forEach((c, i) => c.blocks.forEach(b => b.lit(t && t.obj === rails[i] ? 0.22 : 0))) }); rails.forEach(o => { o.off(); o.removeFromParent(); }); S.unlabel();
  const last = R.blocks.at(-1), top = last.position.clone().add(V(0, BIG / 2 + 0.42 * tall, 0)); await ctx.move(node, top, 0.45, { hop: 0.25 }); ctx.sfx('lock'); ctx.tween(0.9, k => R.line.pulse(1 - k), 'io').then(() => R.line.pulse(-1), () => {});
  await Promise.all([...R.blocks].reverse().concat(T.blocks).map((b, j) => ctx.wait(j * 0.13).then(() => ctx.tween(0.5, k => b.lit(0.5 * Math.sin(k * Math.PI)), 'lin'))));
  L.blocks.slice().reverse().forEach((b, j) => ctx.wait(j * 0.12).then(() => { ctx.sfx('tick', { pitch: 3 - j }); const d = b.u.uDense.value; return ctx.tween(0.5, k => { b.tint('old', k); b.u.uDense.value = d + (2.2 - d) * k; }, 'io'); }).catch(() => {})); L.line.color('#aeb9c8'); await ctx.wait(0.55);
  const first = L.blocks[0], pearl = S.pearl({ r: 0.36 }), pals = [-1, 1].map(() => S.pearl({ ours: false, r: 0.21 })); pals.forEach(p => { p.visible = false; });
  { const s0 = 0.15 * first.size / 0.36, out = first.position.clone().add(port ? V(0.25, 0.1, 1.15) : V(0.35, 0.1, 1.15)); ctx.tween(0.9, k => pearl.scale.setScalar(s0 + (1 - s0) * k), 'out').catch(() => {}); ctx.sfx('pick'); pearl.from(first, out, { dur: 0.9, arc: 0.25, ease: 'out' }).catch(() => {}); }
  await ctx.wait(0.7); const lane = L.lane.clone(); ctx.tween(1.1, k => { L.lane.copy(lane).y -= 0.7 * k; L.blocks.forEach(b => { b.gone = k; }); L.line.k(1 - k); }, 'in').then(() => { L.visible = false; }, () => {}); await say('r6', 'nova');

  // 3. the pearl waits, then goes into the next block
  S.leave(node).catch(() => {}); P = S.board({ at: [0, port ? 4.1 : 3.4, 1.2], tall: 74, wide: 88 }); const A = S.chain({ at: R.blocks[0].position.toArray(), axis: 'y', first: 2998, count: 0, ...HEAVY }); for (const b of R.blocks.splice(0)) A._make(b); A.settle(); R.visible = false; const span = (f, max) => { A.first = f; A.max = max; A.room = max - 1; A.want = A._goal(A.next); };
  T.blocks[0].eyes.visible = false; ctx.tween(0.6, k => { T.blocks[0].gone = k; T.line.k(1 - k); }, 'io').then(() => { T.visible = false; }, () => {}); const old = A.blocks[0]; ctx.tween(0.7, k => { old.gone = k; }, 'io').catch(() => {});
  // on a wide screen the chain lies down: it turns like the hand of a clock, its blocks stay upright
  const foot = P([72, 80], [60, 56]), lie = async () => { if (port) return; A.blocks.forEach(b => { b.eyes.visible = false; }); const s0 = A.step; await ctx.tween(1.3, k => { A.step = s0 + 0.34 * k; A.dir.set(Math.sin(k * Math.PI / 2), Math.cos(k * Math.PI / 2), 0); A.blocks.forEach(b => b.u.uAxis.value.copy(A.dir)); }, 'io'); A.axis = 'x'; A.blocks.forEach(b => b.thread('x')); };
  span(2999, 3); A.shift += -1; A.at.addScaledVector(A.dir, A.step); A.shiftTo(foot, 1.3).catch(() => {}); lie().catch(() => {}); P.look({ dur: 1.4, pitch: 0.12 });
  const bowl = S.add(new Bowl({ r: port ? 0.86 : 0.95 })), bed = P([22, 66], [36, 60]); bowl.position.copy(bed); const rest = bed.clone().add(V(0, 0.12, 0)), seats = [V(-0.42, -0.05, -0.12), V(0.40, -0.05, -0.16)]; bowl.visible = false;
  await ctx.wait(0.3); await S.enter(bowl); S.label(bowl, 'l4', { side: 'b', r: 0.5 }); await pearl.fly(rest, { dur: 0.8, arc: 0.7 }); ctx.sfx('drop'); pals.forEach((p, i) => { const e = bed.clone().add(seats[i]); p.position.copy(e).y += 1.5; p.visible = true; ctx.tween(0.45 + i * 0.1, k => { p.position.copy(e).y += 1.5 * (1 - k); p.scale.setScalar(Math.min(1, 0.2 + k)); }, 'in').then(() => ctx.sfx('tick', { pitch: i })).catch(() => {}); });
  const b = S.block({ clear: true, n: S.num(3001), pays: 0, size: HEAVY.size, heavy: 1 }), hang = c => c.place(c.next).add(V(0, port ? 0.30 : 0.42, 0)); b.open(1); b.visible = false; await ctx.wait(0.35); b.position.copy(hang(A)); A.wait(1); S.enter(b).catch(() => {}); await say('r7', 'nova');
  await S.slide(pearl, b, { key: 'o3', no: A.blocks.slice(-2).map(q => [q, 'e2']), land: false }); S.unlabel(); const into = async (p, i) => { const s = p.scale.x, small = (p.ours ? 0.15 : 0.105) * b.size / p.r, a = p.position.clone(), e = V(b.P[i].x, 0, b.P[i].z).multiplyScalar(b.body.scale.x).add(b.position); e.y += b.size * 0.5; await ctx.tween(0.5, (k, t) => { p.position.lerpVectors(a, e, k).y += Math.sin(t * Math.PI) * 0.5; p.scale.setScalar(s + (small - s) * k); }, 'io'); p.visible = false; ctx.sfx('drop'); if (p.ours) { b.show(b.pays, true); b.put(1, 0); } await ctx.tween(0.4, k => b.put(i, 0.12 + 0.88 * k), 'lin'); };
  await into(pearl, 1); S.leave(bowl).catch(() => {}); await Promise.all(pals.map((p, i) => ctx.wait(i * 0.14).then(() => into(p, i ? 2 : 0)))); b.pays = 3; await close(ctx, b); await A.hook(b, { slide: false }); await say('r8');

  // 4. every block above the pearl is one more that a cheater must make again
  P = S.board({ at: [0, port ? 5.2 : 3.6, 1.2], tall: 60, wide: 84 }); span(3001, 5); A.max = 6; const gone = A.blocks.filter(q => q.i < 3001); ctx.tween(0.8, k => gone.forEach(q => { q.gone = k; }), 'io').catch(() => {}); A.shiftTo(P([28, 92], [44, 76]), 1.3).catch(() => {}); const near = port ? S.board({ at: [0, 3.35, 1.2], tall: 84 }) : P; near.look({ dur: 1.5, pitch: 0.1 }); await ctx.wait(0.9);
  const lift = port ? [P.m(162), 0, 0] : [0, P.m(195), 0], C = A.branch(3000, { kind: 'bad', lane: lift, numbers: false }); C.line.k(0); ctx.on(() => { C.line.u.uTail.value = 0.05; }); const theirs = C._make({ heavy: 1, pays: 4, seed: 23 }); theirs.gone = 0.99;
  ctx.tween(0.9, k => { theirs.gone = 1 - k; C.line.k(k); }, 'out').catch(() => {}); ctx.sfx('drop'); const crown = S.add(new THREE.Object3D()), high = { v: 0 }; crown.size = BIG; ctx.on(() => { C.place(3001, crown.position); if (port) crown.position.y += high.v * C.step; }); C.place(3001, crown.position); S.label(crown, 'l5', { side: 't' }); await say('r9');
  const shells = [], ghost = () => { const q = S.block({ clear: true, pays: 4, size: HEAVY.size, heavy: 1, n: S.num(A.next), seed: A.next }); q.position.copy(hang(A)); S.enter(q, { dur: 0.35 }).catch(() => {}); return q; }; let now = ghost(), n = 0; A.wait(1); const beat = ctx.on((dt, t) => { if (now) now.lit(0.10 + 0.10 * Math.sin(t * 4)); });
  await taps(ctx, S, () => now ? now.position.clone().add(V(0, 0, 0.4)) : A.place(A.next), { key: 'o4', times: 4, on: async j => { if (port && j === 0) P.look({ dur: 1.2, pitch: 0.1 }); // four blocks more: the eye steps back
    const q = now; now = null; ctx.tween(0.24, k => { q.tint('sys', k); q.clear(1 - k); }, 'io').catch(() => {}); ctx.sfx('ring', { pitch: j }); const done = A.hook(q, { slide: false, dur: 0.24, sound: 'drop' }); ctx.wait(0.24).then(() => ctx.cam.shake(0.05 + j * 0.03)).catch(() => {});
    ctx.wait(0.15).then(() => { const s = S.add(new Shell(BIG)); s.position.copy(C.place(3002 + n)); shells.push(s); n++; const h0 = high.v, h1 = n; s.show(0); return ctx.tween(0.35, k => { s.show(k); high.v = Math.max(high.v, h0 + (h1 - h0) * k); }, 'out'); }).catch(() => {});
    await ctx.wait(0.42); if (j < 3) now = ghost(); else await done; } }); beat(); A.wait(0);
  A.line.pulse(0); ctx.tween(1.1, k => A.line.pulse(k), 'io').then(() => A.line.pulse(-1), () => {}); A.blocks.filter(q => q.i > 3000).forEach((q, j) => ctx.wait(j * 0.16).then(() => ctx.tween(0.5, k => q.lit(0.45 * Math.sin(k * Math.PI)), 'lin')).catch(() => {})); await ctx.wait(1);
  let work = 0; ctx.sfx('charge', { d: 2.4 }); ctx.on(dt => { work += dt / 16; shells.forEach((s, i) => s.fill(clamp(work - i))); }); await ctx.wait(0.6); await say('r10'); S.unlabel();
  await ctx.quiz({ q: 'q', a: ['q1', 'q2', 'q3'], ok: 1, why: 'why' }); return {};
}

/** the whole screen is the button, `times` times. at() = where the finger shows it ; on(j) answers each touch, and the next one waits for it */
async function taps(ctx, S, at, { key, times = 1, on } = {}) {
  S.goal(key, 'tap'); const G = S.show('tap', [at], { delay: 1.4 }); let j = 0, busy = false;
  await ctx._p(done => { const touch = async () => { if (busy || j >= times) return; busy = true; G.rest(true); await on?.(j); busy = false; if (++j < times) return G.rest(false); off(); h.off(); G.off(); ctx.hint = null; ctx.objective(null); done(); }, h = S._wide({ at: at(), onDown: () => { touch().catch(() => {}); } }), off = ctx.on(() => h.pad.position.copy(at())); ctx.hint = () => busy ? { wait: true } : { tap: h, do: () => h.onDown(null) }; });
}
/** the lid closes, the clear glass takes the colour of the chain */
async function close(ctx, b) { await ctx.tween(0.34, k => b.open(1 - k), 'in'); ctx.sfx('tick', { pitch: 5 }); await ctx.tween(0.5, k => { b.tint('sys', k); b.clear(1 - k); b.lit(0.3 * Math.sin(k * Math.PI)); }, 'io'); }

export const level = { id: 'fourches', steps: 4, cast: { orso: { fr: 'Orso, garde de la gorge', en: 'Orso, gorge ranger', color: '#2f7358' } }, where, text, landmark, play };
