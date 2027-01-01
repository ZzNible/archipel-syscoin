// Chapter 1. The base of everything: a payment is signed, it goes into a block, a computation hooks the block to a chain that everybody keeps. This row is called Core, and the miners of Bitcoin can do its computation too.
import { stage } from '../core/stage.js';
import { THREE } from '../core/kit.js';
import { clamp } from '../core/noise.js';
import { drawing, rnd } from '../core/stage_base.js';
import { landmark, crew } from './set_forge.js';
import { text, where } from './forge_text.js';
import { again, anvil, Book, bump, Copies, Counter, drawer, io, learnt, Miner, music, out, Prize, seg, tale, Tie } from './forge_parts.js';
import { welcome } from './staging.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z), Z = V(0, 0, 1), ID = new THREE.Quaternion(), quiet = p => p.catch(() => {}), BLUE = new THREE.Color('#1c82fa'), RED = new THREE.Color('#ff2f45');

async function play(ctx) {
  const S = stage(ctx), port = ctx.portrait, flat = !port && innerHeight < 480, /* a phone held sideways */ front = P => { P.box.h += 0.95; P.box.at[1] -= 0.42; return P; }, /* the picture of the whole stand, with room for what stands in front of it */ kiln = ctx.isle.landmark, say = k => ctx.say(k, { who: 'ferro' }); S.steps = 5; S.calm(); ctx.turn(0.6); const { ferro } = crew(ctx, { ferro: port ? [-6.4, 0, -1.6, 0.75] : [-5.95, 0, -1.7, 0.7] }), corner = S.add(anvil(port)); corner.position.set(port ? 2.08 : -7.9, 0.02, port ? 3.35 : 0.2); corner.rotation.y = port ? -0.5 : 0.5;

  // 1. the whole machine, still in clear glass. One row slides forward: a book that computers all over the world copy
  const M = S.model({ know: [] }), { core, btc } = M.rows; const down = M.ties.find(l => l.part === 'btc'); down.on = 0; M.run(0.6); let P = M.frame(); welcome(ctx, S, ferro, P, P.shot); let stop = climb(ctx, M, () => S.label(M.key, 'l0', { side: 'l', r: 0.40 })); await say('m1'); stop(); S.unlabel();
  ctx.floor('core'); quiet(M.rest()); quiet(M.pull('core')); quiet(M.glint('core', 1.3)); if (!port) front(P); P.look({ dur: 1.4 }); const far = S.add(new Copies([0, 1, 2, 3].map(j => port ? [-1.05 + 0.88 * j, 0.02, 2.85] : [(j - 1.5) * 1.5, 0.02, 2.35]), { clear: 0.3 })) /* beside the plate of the base, never in front of it */, from = () => V(core.place(2).x, core.F.y, core.F.z + core.out), glow = k => core.list.forEach(b => { if (b.at) b.clear(1 - 0.5 * k).lit(0.25 * k); }); /* this row: it keeps a little of its blue while one reads */
  let T = tale(ctx, 3.0, t => { far.stand(seg(t, 0.2, 1.0)); for (let j = 0; j < 4; j++) { const k = seg(t, 0.95 + j * 0.24, 1.95 + j * 0.24); far.copy(j, k, from(), core.F.size); far.lamps.set(j, 'blue', seg(t, 1.88 + j * 0.24, 2.10 + j * 0.24)); } if (t > 1.3) glow(io(seg(t, 1.3, 2.1))); }, [0, 1, 2, 3].flatMap(j => [[0.95 + j * 0.24, () => ctx.sfx('whoosh', { d: 0.25 })], [1.9 + j * 0.24, () => ctx.sfx('ring', { pitch: j * 2 })]])); await say('m3'); await T.hurry();

  // 2. one payment comes down from the top board, then the key that signs it: its tip writes one white line on the pearl, under the finger
  const pearl = S.pearl({ r: 0.31 }), key = S.key({ size: 0.84 }), ball = pearl.ball, r = pearl.r; key.position.copy(S.where(M.key)); key.scale.setScalar(0.72); pearl.position.copy(S.where(M.pearl)); pearl.scale.setScalar(M.pearl.r / r); M.pearl.visible = M.key.visible = false;
  P = S.board({ at: port ? [0, 2.9, 1.14] : [-0.35, 2.7, 1.14], tall: port ? 170 : 126 /* Ferro stands whole in the picture */, beside: true }); const home = P([50, 38]), way = [...[[0.25, -0.28, -0.10], [0.25]], ...[0.33, 0.42, 0.5, 0.58, 0.67].map(g => [g]), ...[[0.75], [0.75, 0.24, 0.08]]].map(([g, x = 0, y = 0]) => stroke(g).multiplyScalar(1.05 * r).add(home).add(V(x, y, 0.02)));
  const lean = V(-0.38, 0.86, -0.34).normalize(), flat_ = Z.clone().addScaledVector(lean, -Z.dot(lean)).normalize(), pen = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(lean, flat_.clone().cross(lean), flat_)), grip = (p, up = 0) => p.clone().addScaledVector(lean, -0.502 * 0.84).add(V(0, up, 0)); // held like a pen: where the key is when its tip is on p
  P.look({ dur: 1.7, pitch: 0.06 }); quiet(ctx.wait(0.3).then(() => M.sink(0.95)).then(() => glow(0))); quiet(ctx.wait(0.1).then(() => ctx.tween(0.8, k => { far.position.y = -1.4 * k; }, 'in')).then(() => { far.visible = false; }));
  T = glide(ctx, pearl, [V(0.9, 5.6, 2.4), home], 1.5, 1); quiet(T.end.then(() => { ctx.sfx('star'); S.label(pearl, '', { text: '80 SYS', side: 't' }); })); await say('f1'); await T.hurry();
  T = glide(ctx, key, [V(-1.9, 4.3, 2.3), grip(way[0])], 1.4, 0.84, k => key.quaternion.slerpQuaternions(ID, pen, io(seg(k, 0.35, 1)))); ctx.sfx('whoosh', { d: 0.6 }); quiet(T.end.then(() => ctx.sfx('ring', { pitch: 9 }))); await say('f1b'); await T.hurry();
  let wrote = 0, held = true; ctx.on((dt, t) => { if (!held) return; ball.rotation.set(Math.PI, 0, 0); if (!wrote) key.position.copy(grip(way[0], 0.03 * Math.sin(t * 2.1))); });
  const ink = await S.trace(way, { key: 'o1', miss: 'e1', px: 5, color: '#fff3da', onTick(k, p) { const x = clamp(p.clone().sub(home).dot(stroke(0.75)) / r, -1, 1), g = 0.5 + Math.asin(x) / (2 * Math.PI); if (!wrote) ctx.sfx('ring', { pitch: 5 }); wrote = k; key.position.copy(grip(p)); if (x > -1) pearl.sign(Math.max(pearl.signed || 0, g)); pearl.halo.material.opacity = 0.28 + 0.34 * k; } });
  quiet(ctx.tween(0.7, k => ink.k(1 - k), 'in').then(() => { ink.removeFromParent(); ink.dispose(); })); { const g = pearl.signed || 0; await ctx.tween(0.45, k => { pearl.sign(g + (1 - g) * k); }, 'io'); } held = false; ctx.sfx('star'); ctx.glee?.(0.3);

  // the same four computers receive the payment: each of them checks the signature by itself
  const few = [0, 1, 2, 3].map(() => { const p = S.pearl({ r: 0.105 }); p.sign(1); p.visible = false; return p; }), from0 = key.position.clone(), spin = ball.rotation.y; far.lamps.spots.forEach((o, j) => { o.position.set(home.x + (j - 1.5) * 0.80, 0.02, 1.55); far.lamps.set(j, 'blue', 0); }); far.position.y = 0; far.visible = true; far.stand(0); P = S.board({ at: [home.x, flat ? 2.0 : 2.25, 1.14], tall: flat ? 92 : 104, beside: true }); P.look({ dur: 1.4 }); // their feet belong to the picture
  T = tale(ctx, 3.1, t => {
    const u = io(seg(t, 0, 1.0)); key.position.copy(from0).add(V(0.5 * u + 0.5 * bump(u), -0.35 * bump(seg(t, 0, 0.45)) + 5.0 * u * u, 1.0 * bump(u))); ball.rotation.y = spin + 2 * Math.PI * io(seg(t, 0.05, 1.5)); pearl.halo.material.opacity = 0.62 - 0.34 * seg(t, 0, 1.0) + 0.24 * bump(seg(t, 0.9, 2.4));
    few.forEach((p, j) => { const k = seg(t, 1.05 + j * 0.24, 1.80 + j * 0.24), e = io(k), l = seg(t, 1.76 + j * 0.24, 2.00 + j * 0.24); p.visible = k > 0 && k < 1; p.position.lerpVectors(home, far.lamps.at(j), e); p.position.y += 0.30 * bump(e); p.position.z += 0.55 * bump(e); p.scale.setScalar(1.6 - 0.9 * e); far.lamps.spots[j].position.y = 0.02 + 0.11 * bump(seg(t, 1.78 + j * 0.24, 2.15 + j * 0.24)); far.lamps.set(j, 'blue', l); }); far.stand(seg(t, 0.35, 1.15));
  }, [[0.1, () => ctx.sfx('whoosh', { d: 0.6 })], [0.4, () => ctx.sfx('dock')], ...[0, 1, 2, 3].flatMap(j => [[1.05 + j * 0.24, () => ctx.sfx('whoosh', { d: 0.25 })], [1.80 + j * 0.24, () => ctx.sfx('ring', { pitch: j * 2 })]])]); quiet(T.end.then(() => { key.visible = false; })); await say('f2'); await T.hurry(); S.unlabel(); quiet(ctx.tween(0.6, k => { far.position.y = -1.3 * k; }, 'in').then(() => { far.dispose(); few.forEach(p => { p.removeFromParent(); p.dispose(); }); }));

  // 3. payments are written by bundles: ours, with those of other people. The block that waits is the empty one of the row, seen from nearer
  P = S.board({ at: [0, 2.7, 1.14], tall: 104, beside: true }); const own = core.block(0), mid = P([50, 41]), low = P([50, flat ? 79 : 87], [50, flat ? 79 : 87], 1.05), others = [[0, -3.0, 0.9], [2, 3.0, 1.3], [3, -2.6, -0.6]].map(([i, x, y]) => { const p = S.pearl({ ours: false, r: own.R[i] * 1.5 }); p.visible = false; return { i, p, a: mid.clone().add(V(x, y, 1.7)) }; });
  S.add(own); own.size = 1.5; own.heavy(own.w); own.show(4, false); for (let i = 0; i < 4; i++) own.put(i, 0); own.open(1); own.visible = false; P.look({ dur: 1.5 }); ctx.sfx('whoosh', { d: 0.6 });
  T = tale(ctx, 2.9, t => {
    const e = io(seg(t, 0.05, 1.05)), u = io(seg(t, 0, 0.95)); own.visible = true; own.position.copy(mid).add(V(0, 5.4 * (1 - e), 0)); /* from above: the pearl goes down, and never passes through it */ own.scale.setScalar(0.57 + 0.43 * e); pearl.position.lerpVectors(home, low, u); pearl.position.z += 1.6 * bump(u);
    others.forEach(({ i, p, a }, j) => { const k = seg(t, 1.05 + j * 0.42, 1.95 + j * 0.42), g = io(seg(k, 0, 0.66)), b = own.P[i], top = V(mid.x + b.x * 1.5, mid.y + 0.93, mid.z + b.z * 1.5); p.visible = k > 0 && k < 0.66; p.position.lerpVectors(a, top, g); p.position.y += 0.75 * bump(g); if (k >= 0.66) own.put(i, 0.12 + 0.88 * seg(k, 0.66, 1)); });
  }, [0, 1, 2].map(j => [1.05 + j * 0.42 + 0.60, () => ctx.sfx('drop')])); await say('f3'); await T.hurry(); own.pays = 4;
  await S.slide(pearl, own, { key: 'o2', miss: 'e2', front: 1.05 }); ctx.sfx('good'); ctx.glee?.(0.3); await ctx.tween(0.42, k => own.open(1 - k), 'in'); ctx.sfx('close');

  // 4. the row again: each block has a print, and carries the one of the block before
  const R = new Book(ctx, S, M, !flat), B = R.B, told = [1, 2, 3, ...(R.wide ? [4] : [])], a0 = own.position.clone(), seat = V(1.52, core.F.y, 1.14); const line = S.board({ at: [-0.363, 2.52, 1.14], tall: 72, beside: true }), near = port ? line : S.board({ at: [-0.363, 2.55, 1.14], tall: 92, beside: true }); near.look({ dur: 1.5 }); ctx.sfx('whoosh', { d: 0.6 }); P = line;
  T = tale(ctx, 3.6, t => {
    const e = io(seg(t, 0, 1.1)); core.position.y = core.F.y - 5.6 * (1 - out(seg(t, 0.1, 1.1))); if (own.parent !== core) { own.position.lerpVectors(a0, seat, e); own.position.z += 0.5 * bump(e); own.size = 1.5 + (core.F.size - 1.5) * e; own.heavy(own.w); if (t >= 1.1) { core.add(own); own.position.set(core.right, 0, 0); } }
    B.forEach(b => { b.u.uNumK.value = 1 - seg(t, 0.9, 1.3); }); R.wait(seg(t, 1.15, 1.5)); for (const i of [3, 2, 1]) { const d = (3 - i); R.peel(i, seg(t, 1.10 + d * 0.24, 1.75 + d * 0.24)); R.give(i, seg(t, 2.05 + d * 0.32, 2.85 + d * 0.32)); } B[3].u.uCard.value.w = 0.27 * out(seg(t, 1.7, 2.1));
  }, [[1.1, () => ctx.sfx('lock')], ...[0, 1, 2].flatMap(d => [[1.15 + d * 0.24, () => ctx.sfx('ring', { pitch: d * 2 })], [2.65 + d * 0.32, () => ctx.sfx('drop')]])]);
  stop = again(ctx, 3.9, 3.2, t => { for (const i of [3, 2, 1]) R.match(i, bump(seg(t, (3 - i) * 1.05, (3 - i) * 1.05 + 1.0))); }, { delay: 3.8 }); await say('c1'); stop(); await T.hurry();
  let hit; for (;;) { hit = await S.pick([B[3], B[2], B[1], own], { key: 'o3', keep: true, tol: 100 }); if (hit < 3) break; ctx.mistake('e3'); S._redo = true; quiet(ctx.tween(0.36, (k, t) => { own.position.x = core.right + Math.sin(t * Math.PI * 5) * 0.09 * (1 - t); }, 'lin')); } ctx.objective(null); ctx.ui.unsay?.('bad');
  const bad = 3 - hit, pay = bad === 2 ? 2 : 0, tile = R.tiles[bad]; T = cheat(ctx, R, bad, pay); await ctx.wait(0.45); await say('c2'); await T.hurry();

  // the other copies have not moved: the right version comes back from them
  if (!port) line.look({ dur: 1.3 });
  const all = S.add(new Copies([14, 38, 62, 86].map(x => P([x, 97]).setY(0.02).setZ(2.5).toArray()), { clear: 0, size: 0.66, side: 0.25 })), idx = 3 - bad, right = [0, 1, 2, 3].flatMap(j => [0, 1].map(m => { const p = S.print({ kind: 'sys', seed: R.seed[bad], size: 0.50 }); p.visible = false; p.j = j; p.goes = m; return p; }));
  const spot = j => { const r = all.rows[j]; return r.list[idx].position.clone().multiply(r.scale).add(r.position).add(V(0, 0.42, 0.05)); }, goal = S.where(tile);
  T = tale(ctx, 4.0, t => {
    all.stand(seg(t, 0, 0.75)); for (let j = 0; j < 4; j++) { all.lamps.set(j, 'blue', seg(t, 0.45 + j * 0.08, 0.8 + j * 0.08)); all.rise(j, seg(t, 0.4 + j * 0.09, 1.05 + j * 0.09)); }
    for (const p of right) { const a = spot(p.j), k = seg(t, 1.0 + p.j * 0.10, 1.35 + p.j * 0.10), g = p.goes ? io(seg(t, 1.75 + p.j * 0.12, 2.55 + p.j * 0.12)) : 0; p.visible = k > 0.01 && (!p.goes || g > 0.001 && g < 0.999); p.position.lerpVectors(a, V(goal.x, goal.y, goal.z + 0.1), g); p.position.z += 0.5 * bump(g); p.scale.setScalar(Math.max(0.01, out(k) * (1 + 0.64 * g))); p.glow(p.goes ? 0.6 : 0.5 * bump(seg(t, 1.1, 1.8)) + 0.3 * bump(seg(t, 3.2, 4.0))); }
    const b = seg(t, 2.45, 2.8); tile.u.uInk.value.copy(RED).lerp(BLUE, b); if (t > 2.6) tile.u.uSeed.value = R.seed[bad]; tile.glow(0.9 * bump(seg(t, 2.4, 3.1))); tile.scale.setScalar(1 + 0.14 * bump(seg(t, 2.45, 2.95))); B[bad].foul(1 - seg(t, 2.6, 3.0), pay); const m = io(seg(t, 2.75, 3.2)); if (m > 0) R.mend(bad, m); if (t > 2.7) R.join(bad, bump(seg(t, 2.75, 3.6)));
    const l = seg(t, 3.2, 3.95); [3, 2, 1].forEach((i, n) => { B[i].lit(0.5 * bump(seg(l, n * 0.2, n * 0.2 + 0.5))); }); all.rows.forEach(r => r.list.forEach((q, n) => q.lit(0.5 * bump(seg(l, n * 0.2, n * 0.2 + 0.5)))));
  }, [[0.05, () => ctx.sfx('dock')], [1.05, () => ctx.sfx('page')], [1.8, () => ctx.sfx('whoosh', { d: 0.4 })], [2.6, () => ctx.sfx('good')], [3.2, () => { ctx.sfx('lock'); ctx.glee?.(0.4); }]]); await say('c3'); await T.hurry();

  // 5. who may add a block ? Machines try numbers, and the player has a hammer
  P = S.board(flat ? { at: [-0.25, 2.42, 1.14], tall: 98, beside: true } : { at: [port ? 1.14 : 0.48, 2.42, 1.14], tall: 110, beside: true }); P.look({ dur: 1.5 }); ctx.sfx('whoosh', { d: 0.6 }); const mine = R.count(0, '0000'), found = { 1: '4071', 2: '8826', 3: '1539', 4: '7402' }, C = { 0: mine }; for (const i of told) (C[i] = R.count(i, found[i])).drums.light(1); const rigs = [0, 1, 2].map(i => { const m = S.add(new Miner(0.94, i)); m.visible = false; m.position.set((port ? 0.88 : 1.0) + (i - 1) * 0.98, -1.3, -0.5); return m; }), grow = (c, k) => { c.visible = k > 0.002; c.scale.setScalar(Math.max(0.001, c.s * k)); }; ctx.on(dt => { for (const i in C) C[i].tick(dt); for (const m of rigs) if (m.visible) m.tick(dt); });
  const y0 = all.position.y; T = tale(ctx, 2.6, t => {
    R.clean(seg(t, 0, 0.45)); all.position.y = y0 - 1.7 * seg(t, 0, 0.5) ** 2; for (const p of right) { p.visible = p.visible && t < 0.4; p.scale.setScalar(Math.max(0.01, 1 - seg(t, 0, 0.35))); } all.visible = t < 0.55; R.drop[0] = -0.26 * io(seg(t, 0.5, 1.3)); for (const i of told) grow(C[i], (i > 3 ? 0.999 : 1) * out(seg(t, 0.5 + i * 0.12, 0.9 + i * 0.12))); grow(mine, out(seg(t, 1.0, 1.4)));
    rigs.forEach((m, i) => { const k = seg(t, 0.75 + i * 0.22, 1.45 + i * 0.22); m.visible = k > 0; m.position.y = 0.02 - 1.35 * (1 - out(k)); });
  }, [0, 1, 2].flatMap(i => [[0.75 + i * 0.22, () => ctx.sfx('dock')], [1.45 + i * 0.22, () => { rigs[i].run(1); ctx.sfx('tick', { pitch: i * 2 }); }]])); await say('f5'); await T.hurry(); all.dispose(); right.forEach(p => { p.removeFromParent(); p.dispose(); });
  const top = () => S.where(own).add(V(0, core.F.size / 2, 0)), ham = S.hammer({ size: 0.5 }), hang = P([50, flat ? 20 : 13]).setX(flat ? 1.28 : 1.52); ham.position.copy(hang).add(V(2.6, 1.6, 0.4)); mine.drums.spin(1); const prize = S.add(new Prize(0.24)), won = P([50, 21]).setX(0.36); prize.visible = false; ctx.on(dt => { if (prize.visible) prize.tick(dt); });
  T = tale(ctx, 2.6, t => { const e = 1 - (1 - seg(t, 1.6, 2.4)) ** 3, g = seg(t, 0.7, 1.2); prize.visible = g > 0; prize.position.copy(won); prize.scale.setScalar(Math.max(0.01, out(g) * (1 + 0.25 * bump(g)))); ham.position.lerpVectors(V(hang.x + 2.6, hang.y + 1.4, hang.z + 0.6), hang, e); }, [[0.7, () => ctx.sfx('count')], [1.6, () => ctx.sfx('whoosh', { d: 0.5 })]]); await say('f6'); await T.hurry(); ham.position.copy(hang);
  await S.strike(own, { key: 'o4', miss: 'e4', r: 0.86, onMiss: () => ham.strike(top(), null, { soft: true }).catch(() => {}) }); ham.rest = null; let hung; const me = eye(ctx), knot = R.ties[1] = new Tie(B[1], B[0], { size: core.F.size }); knot.k(0); core.add(knot);
  await ham.strike(top(), () => {
    ctx.sfx('hammer'); ctx.cam.shake(0.35); kiln.blow?.(1); ctx.glee?.(0.5); sparks(ctx, top()); S.undial().catch(() => {}); mine.drums.stop('6270'); for (const m of rigs) m.stop(m.drums.num); own.full = 0.001;
    hung = tale(ctx, 1.95, t => { own.lit(Math.max(0, 1 - t / 0.5) + 0.55 * bump(seg(t, 0.95, 1.5))); own.full = out(seg(t, 0.05, 0.6)); own.clear(1 - own.full); const d = seg(t, 0.62, 0.86); R.drop[0] = -0.26 * (1 - d * d); R.wait(1 - seg(t, 0.5, 0.8)); knot.k(seg(t, 0.84, 0.96)); knot.pulse(t > 0.9 && t < 1.6 ? seg(t, 0.9, 1.5) : -1); mine.drums.light(seg(t, 0.8, 1.0)); { const g = seg(t, 1.1, 1.85); prize.visible = g < 1; prize.position.copy(won).lerp(me, 0.34 * g * g); prize.position.y += 1.5 * g - 7.4 * g * g; prize.turn.rotation.x = 9 * g * g; } }, [[0.86, () => { ctx.sfx('lock'); ctx.cam.shake(0.12); }], [0.98, () => ctx.sfx('great')], [1.1, () => ctx.sfx('count')], [1.75, () => ctx.sfx('drop')]]);
  }, { back: false }); quiet(S.leave(ham)); await ctx.wait(0.3); await say('f7'); await hung.hurry();

  // the computation holds the chain: to change one block is to lose its number, and all the following ones
  S.board(port ? { at: [-0.31, 2.3, 1.14], tall: 73, beside: true } : { at: [-0.363, 2.0, 1.14], tall: 86, beside: true }).look({ dur: 1.4 }); ctx.sfx('whoosh', { d: 0.5 });
  if (port) { const x0 = rigs.map(m => m.position.x); quiet(ctx.tween(1.3, k => rigs.forEach((m, i) => { m.position.x = x0[i] + (-0.34 + (i - 1) * 1.12 - x0[i]) * k; }), 'io')); } // on a phone they come to the middle of the picture
  found[0] = '6270'; let was = {}; stop = again(ctx, 5.0, 4.3, (t, n) => {
    const i0 = [3, 2, 3, 1][n % 4]; B[i0].foul(seg(t, 0, 0.2) * (1 - seg(t, 3.0, 3.3)), 0); if (n !== was.n) { was = { n }; ctx.sfx('burst'); }
    for (let i = i0; i >= 0; i--) { const d = i0 - i, a = 0.35 + d * 0.36, z = 3.0 + d * 0.16, st = t > z ? 2 : t > a ? 1 : 0; B[i].clear(0.92 * io(seg(t, a, a + 0.3)) * (1 - io(seg(t, z + 0.6, z + 0.95)))); B[i].lit((i === i0 ? 0.5 * bump(seg(t, 0, 0.4)) : 0) + 0.5 * bump(seg(t, z + 0.6, z + 1.1))); if (was[i] === st) continue; was[i] = st; const c = C[i].drums; if (st === 1) { c.light(0); c.spin(1); ctx.sfx('drop'); if (d < 3) rigs[Math.min(2, d)].run(1); } if (st === 2) { c.stop(found[i]); ctx.wait(0.7).then(() => { c.light(1); }, () => {}); if (d === i0) rigs.forEach(m => m.stop(found[0])); } }
  }, { delay: 1.4 }); await say('f8'); stop();

  // 6. one row of a much larger machine: the stand comes up behind it, and its plate turns round
  ctx.sfx('dock'); P = M.frame(); if (flat) front(P); P.look({ dur: 1.9 }); const h0 = R.H.position.x, soft = core.list.map(b => [b, b.out ? 1 : b.u.uFade.value]); let back = false, added = false; M.visible = true; M.key.visible = true; M.key.scale.setScalar(0.001);
  T = tale(ctx, 4.3, t => {
    rigs.forEach(m => { m.position.y = 0.02 - 1.4 * seg(t, 0, 0.45) ** 2; m.visible = t < 0.45; }); if (!back) for (const i in C) grow(C[i], 1 - io(seg(t, 0.05, 0.45))); if (!back) R.H.position.x = h0 * (1 - io(seg(t, 0.1, 1.1))); M.position.y = -7.4 * (1 - out(seg(t, 0.05, 1.1)));
    if (t > 1.1 && !back) { back = true; R.home(); } if (back) { const k = io(seg(t, 1.1, 1.6)); drawer(M, 'core', 1 - io(seg(t, 2.5, 3.1))); learnt(M, 'core', seg(t, 1.15, 2.4), true); if (t > 3.2 && !added) core.tick(0.4 + 0.6 * seg(t, 3.2, 4.1)); for (const [b, f] of soft) if (k < 1 && b.at) b.fade(Math.max(f * (1 - k), b.u.uFade.value * k)); } M.key.scale.setScalar(0.72 * Math.max(0.001, out(seg(t, 1.2, 1.7))));
  }, [...music(ctx, 1.15, 1.25), [2.5, () => ctx.sfx('whoosh', { d: 0.4 })], [4.1, () => { added = true; ctx.sfx('lock'); core.shift(); core.tick(0); }]]); await say('m4'); await T.hurry();

  // below it, another chain and its miners, who do this computation already
  const base = [-0.5, 0.38, 1.26].map(x => port ? x : x * 1.22 + 0.72); rigs.forEach((m, i) => { m.scale.setScalar(0.55); m.position.set(base[i], -0.8, flat ? 2.5 : 2.75); m.stop('0000'); m.done = false; }); ctx.floor('btc'); if (!port) { P = flat ? front(M.frame()) : M.frame('btc'); if (!flat) { P.box.w = 7.2; P.box.at[0] -= 0.17; } P.look({ dur: 1.5 }); } const up = (t, a) => rigs.forEach((m, i) => { const k = seg(t, a + i * 0.16, a + 0.6 + i * 0.16); m.visible = k > 0; m.position.y = 0.02 - 0.85 * (1 - out(k)); });
  let found1 = false; T = tale(ctx, 4.6, t => { up(t, 0.3); drawer(M, 'btc', io(seg(t, 0, 0.8)) * (1 - io(seg(t, 2.6, 3.2)))); learnt(M, 'btc', seg(t, 0.95, 2.45)); if (t > 3.3 && !found1) btc.tick(seg(t, 3.3, 4.55)); }, [[0, () => ctx.sfx('whoosh', { d: 0.4 })], ...[0, 1, 2].map(i => [0.9 + i * 0.16, () => { rigs[i].run(1); ctx.sfx('dock'); }]), ...music(ctx, 0.95, 1.5), [2.6, () => ctx.sfx('whoosh', { d: 0.4 })], [3.2, () => { rigs[1].stop('5093', true); ctx.sfx('tick', { pitch: 4 }); }], [4.55, () => { found1 = true; ctx.sfx('lock'); btc.shift(); btc.tick(0); rigs[1].done = false; rigs[1].run(1); }]]); await say('m5'); await T.hurry();

  // the print of the next blue block goes into the orange block, and one computation serves twice
  if (flat) { P = M.frame('btc'); Object.assign(P.box, { w: 5.2, h: 4.9, at: [M.R - 2.2, 1.1, P.box.at[2]] }); P.look({ dur: 1.3 }); }
  const next = core.block(0), host = btc.block(0), mark = drawing(5, 1, 4), print = S.print({ kind: 'sys', seed: mark, size: 0.62 }), p0 = S.where(next), half = k => { next.full = 0.5 * k; host.full = 0.7 * k; core.lay(); btc.lay(); }; print.r = 0.30; print.visible = false; host.card('sys', mark, 0); host.u.uCard.value.set(0, 0.11, 0, 0);
  T = tale(ctx, 2.0, t => { half(io(seg(t, 0, 0.7))); next.lit(0.5 * bump(seg(t, 0.1, 0.9))); host.lit(0.5 * bump(seg(t, 0.5, 1.3))); const k = seg(t, 0.7, 1.5), e = out(k); print.visible = k > 0; print.position.set(p0.x, p0.y, p0.z + 0.40).lerp(eye(ctx), 0.045 * e); print.scale.setScalar(0.4 + 0.6 * e); print.ink(seg(k, 0, 0.4)).glow(0.9 * bump(k) + 0.25 * seg(t, 1.3, 2)); }, [[0.7, () => ctx.sfx('page')]]); await say('m6'); await T.hurry();
  await S.slide(print, host, { key: 'o5', no: [[core.block(1), 'e5']], miss: 'e5' }); { const a = print.position.clone(), b = S.where(host).add(V(0, 0.11 * host.size, 0.5 * host.size)); await ctx.tween(0.34, k => { print.position.lerpVectors(a, b, k); print.scale.setScalar(1 - 0.12 * k); }, 'io'); ctx.sfx('drop'); print.visible = false; quiet(ctx.tween(0.3, k => { host.u.uCard.value.w = 0.27 * (0.8 + 0.2 * k + 0.12 * bump(k)); host.lit(0.5 * bump(k)); }, 'lin')); ctx.sfx('good'); ctx.glee?.(0.3); }
  let moved = false; const num = '3318', got = [0, 1].map(() => { const c = S.add(new Counter(num, 0.70)); c.visible = false; c.drums.light(1); return c; }), won0 = S.where(rigs[2].drums), foot = () => S.where(host).add(V(0, -0.36, 0.62)), under = () => S.where(next).add(V(0, -0.63, 0.34)); ctx.on(dt => got.forEach(c => c.tick(dt))); T = tale(ctx, 4.6, t => {
    { const g = io(seg(t, 0.86, 1.32)), u = io(seg(t, 2.9, 3.5)), [c, d] = got, a = foot(); c.visible = t > 0.86; c.position.lerpVectors(won0, a, g); c.position.y += 0.35 * bump(g); c.position.z += 0.25 * bump(g); c.scale.setScalar(c.s * (0.66 + 0.34 * g + 0.15 * bump(g))); d.visible = u > 0; d.position.lerpVectors(a, under(), u); d.position.z += 0.35 * bump(u); d.scale.setScalar(d.s * (1 + 0.2 * bump(u))); rigs[2].scale.setScalar(0.55 * (1 + 0.07 * bump(seg(t, 0.72, 1.0)))); }
    const a = seg(t, 1.25, 1.75); host.full = 0.7 + 0.3 * io(a); host.lit(0.9 * bump(seg(t, 1.2, 1.85))); host.u.uCard.value.w = 0.27 * (1 + 0.12 * bump(seg(t, 1.2, 1.85))); if (!moved) for (const r of [btc, core]) { r.slide = io(seg(t, 1.85, 2.65)); r.lay(); } down.on = seg(t, 2.7, 2.9); down.pulse(t > 2.8 && t < 3.6 ? seg(t, 2.8, 3.5) : -1); const c = seg(t, 3.3, 3.8); next.full = 0.5 + 0.5 * io(c); next.lit(0.8 * bump(seg(t, 3.25, 4.0))); if (moved) core.lay();
  }, [[0.1, () => { rigs[2].stop('3318', true); ctx.sfx('tick', { pitch: 2 }); }], [0.86, () => ctx.sfx('whoosh', { d: 0.25 })], [1.28, () => { ctx.sfx('great'); kiln.blow?.(0.6); }], [1.85, () => ctx.sfx('whoosh', { d: 0.4 })], [2.67, () => { moved = true; for (const r of [btc, core]) r.shift(); ctx.sfx('lock'); }], [2.85, () => ctx.sfx('charge', { d: 0.5 })], [3.5, () => { ctx.sfx('ring', { pitch: 12 }); ctx.glee?.(0.5); }]]); await say('m7'); await T.hurry();

  // the base turns. What is still in clear glass belongs to the other islands
  ctx.floor(null); P = M.frame(); if (flat) front(P); P.look({ dur: 1.7 }); quiet(ctx.tween(0.6, k => { got.forEach(c => { c.visible = k < 1; c.scale.setScalar(Math.max(0.001, c.s * (1 - k))); }); rigs.forEach(m => { m.position.y = 0.02 - 0.85 * k; if (k >= 1) m.visible = false; }); }, 'in')); T = tale(ctx, 3.4, () => {}, [[0.5, () => { M.run(1); ctx.sfx('great'); ctx.glee?.(0.5); }], [1.5, () => { quiet(M.glint('nevm', 1.0)); ctx.sfx('ring', { pitch: 7 }); }], [2.3, () => { quiet(M.glint('zk', 1.0)); ctx.sfx('ring', { pitch: 12 }); }]]); await say('m8');
  await ctx.quiz({ q: 'q', a: ['q1', 'q2', 'q3'], ok: 1, why: 'why' }); return {};
}

/** One payment of block i is changed: its print becomes another one, the copy that the next block carries does not match any more, and the link lets go */
function cheat(ctx, R, i, j) {
  const b = R.B[i], p = R.tiles[i], n = R.B[i - 1]; let last = -1; return tale(ctx, 2.0, t => {
    b.foul(out(seg(t, 0, 0.22)), j); b.lit(0.6 * bump(seg(t, 0, 0.45))); const s = seg(t, 0.14, 0.78), q = Math.floor(s * 7); if (s > 0 && q !== last) { last = q; p.u.uSeed.value = q < 7 ? drawing(...[1, 2, 3].map(k => Math.floor(rnd(q * 3.7 + k + i) * 8))) : R.false[i]; if (q < 7) ctx.sfx('tick', { pitch: q }); }
    p.u.uInk.value.copy(BLUE).lerp(RED, seg(t, 0.14, 0.5)); p.glow(0.9 * bump(s) + 0.35 * seg(t, 0.8, 1.0)); p.scale.setScalar(1 + 0.14 * bump(s)); const m = bump(seg(t, 0.80, 1.35)); R.join(i, m, true); n.u.uCard.value.w = 0.27 * (1 + 0.22 * m); n.lit(0.3 * m); { const z = seg(t, 0.90, 1.32); n.position.x = R.x(i - 1) + 0.075 * Math.sin(z * Math.PI * 5) * (1 - z); } R.hurt(i, seg(t, 0.95, 1.2)); R.part(i, t < 1.2 ? 0 : out(seg(t, 1.2, 1.7)) * (1 + 0.35 * bump(seg(t, 1.3, 1.75))));
  }, [[0, () => ctx.sfx('burst')], [1.2, () => { ctx.sfx('bad'); ctx.cam.shake(0.2); }]]);
}

/** a thing leaves its place and comes along a soft curve. way: the bend, then the end ; size: its scale when it is there */
function glide(ctx, o, [mid, end], dur, size, more) { const a = o.position.clone(), s = o.scale.x, C = new THREE.QuadraticBezierCurve3(a, mid, end); return tale(ctx, dur, t => { const k = t / dur, e = io(k); C.getPoint(e, o.position); o.scale.setScalar(s + (size - s) * e); more?.(k); }); }

/** The white line of a signed payment, as the glass of the kit draws it (signOf), on a ball of radius 1 that lies on its back: g = 0.25 at its left edge, 0.5 in front, 0.75 at its right edge. It climbs from left to right, like a hand that signs */
const stroke = g => { const a = (g - 0.5) * 2 * Math.PI; return V(0.9468, 0.3219, 0).multiplyScalar(Math.sin(a)).addScaledVector(V(0.0599, -0.1761, 0.9824), Math.cos(a)); };

/** where one looks from, on the stage */
const eye = ctx => ctx.stage.worldToLocal(ctx.app.camera.position.clone());
/** what a blow throws out of the iron */
function sparks(ctx, p) { ctx.fx?.burst?.(ctx.stage.localToWorld(p.clone()), ['#ffd9a8', '#ff9a4a', '#ffffff'], 34, { speed: 5.2, size: 0.20, life: 0.75, grav: -9, up: 1.6, k: 2.2 }); }

/** the light goes up the model, from the base to the key and the payment on the top board: that is you, and a name says it (here) */
function climb(ctx, M, here) {
  const L = Object.values(M.rows), H = M.pearl.halo.material, h = H.opacity; let said = -1; return again(ctx, 6.4, 3.4, (t, n) => { L.forEach((r, i) => { const u = t - i * 0.42; for (const b of r.list) if (b.at) b.lit(0.62 * Math.exp(-Math.pow(((r.n - b.at) / r.n * 1.2 - u * 1.5 + 0.2) * 3.4, 2))); if (u > 0.05 && n * 5 + i > said) { said = n * 5 + i; ctx.sfx('ring', { pitch: [0, 4, 7, 12][i] }); } });
    const k = bump(seg(t, 1.9, 3.4)); H.opacity = h + 0.55 * k; M.key.m.emissiveIntensity = 0.9 + 1.6 * k; if (t > 1.6 && n * 5 + 4 > said) { said = n * 5 + 4; ctx.sfx('star'); if (!n) here(); } }, { delay: 2.7 });
}

export const level = { id: 'forge', steps: 5, cast: { ferro: { fr: 'Ferro, maître de forge', en: 'Ferro, forge master', color: '#b4552d' } }, where, text, landmark, play };
