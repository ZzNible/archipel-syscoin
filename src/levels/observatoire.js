// The last chapter. When has a payment truly arrived? The machine built island after island is complete, and the real payment goes through it: signed at the top, mined in the row of Core, found again
// beside its twin. Then one waits, until the lock closes. The dome opens on the comet, and every part of the machine lights up once more when it is named.
import { stage, Lock } from '../core/stage.js';
import { THREE, glow } from '../core/kit.js';
import { landmark, crew } from './set_observatoire.js';
import { wave } from './phares_parts.js';
import { tools, stub, Slot, Bench, Post, Scope } from './observatoire_parts.js';
import { Trail, Lights, erased, refused, waking } from './observatoire_wait.js';
import { night, ember, finale } from './observatoire_night.js';
import { welcome } from './staging.js';
import { text, where } from './observatoire_text.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z), clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), seg = (t, a, b) => { const k = clamp((t - a) / (b - a)); return k * k * (3 - 2 * k); }, X = V(1, 0, 0), Z = V(0, 0, 1);
const go = p => { p?.catch?.(() => {}); }, /** the number of the block that carries our payment. The Sentries lock every fifth block, once five others have come after it: the lock will close on 4005 when 4010 has arrived */ OURS = 4004, /** the glass enlarges what it holds: a pearl of this radius, outside, looks the same as the one inside a block of 1 m */ SEEN = 0.150 * 1.12;

/** the small tower says where one is. On a phone it would lie over the plate of zkSYS while the eye is close to the machine, which can be read by itself */
const floor = (ctx, p) => { if (!ctx.portrait) ctx.floor(p); };

async function play(ctx) {
  const S = stage(ctx), port = ctx.portrait, dome = ctx.isle.landmark, say = (k, who = 'astra') => ctx.say(k, { who }); S.steps = 7; ctx.messages({ port: 'low', flat: 'words', wide: 'words' }); S.calm(1, { r0: 72, r1: 110 }); ctx.turn(0.3); dome.setLit?.(0); dome.reset(); ctx.offs.push(() => dome.reset());
  const sky = night(ctx); go(sky.to(0.4, 1.4)); const glim = ember(ctx, port ? V(-2.9, 2.6, 3.4) : V(-4.8, 3.0, 3.6), 17); go(glim.to(port ? 15 : 18, 2)); /* the lit windows, on the left: a warm edge on glass, wood and silver */
  const folk = crew(ctx, { astra: port ? [-4.25, 0, 0.7, 0.2] : [-4.85, 0, 1.5, 0.35], ...Object.fromEntries(['hana', 'ferro', 'ida', 'noe', 'vega', 'orso', 'zelie', 'maren'].map(n => [n, [0, 0, 6, 0]])) }); folk.all.forEach(v => { v.visible = v === folk.astra; });
  const scope = S.add(new Scope()); scope.position.set(...(port ? [-4.95, 0, 0.10] : [-5.75, 0, 0.75])); scope.rotation.y = 0.5; ctx.offs.push(() => scope.dispose());

  // 1. the whole machine, in colour. The next block of Core will be ours
  const M = S.model({ know: ['btc', 'core', 'nevm', 'sentry', 'zk', 'mark', 'you'], first: OURS - 2 - (port ? 4 : 6) }), { btc, core, nevm, zk } = M.rows, twins = M.ties.filter(l => l.part === 'nevm'), gear = engine(ctx, M, OURS); if (port) { const l = M.ties.filter(l => l.part === 'zk'); l[0].a = () => M.edge(zk, 4, -1); l[0].b = () => M.edge(core, 2, 1, 0.24); l[1].a = () => M.edge(zk, 5, -1); l[1].b = () => M.edge(nevm, 3, 1, 0); } /* on a phone the chains of zkSYS come down behind our place, not in front of it */ let P = M.frame(); welcome(ctx, S, folk.astra, P, P.shot, { yaw: 0.02 }); await say('m1');
  // the payment leaves the top board and comes down to the row of Core. It waits above the open block: nobody has signed it yet
  gear.hurry(); const r = 0.40, pearl = S.pearl({ r }), cup = S.where(M.pearl), b = () => core.block(0); pearl.position.copy(cup); pearl.scale.setScalar(0.21 / r); M.pearl.visible = false; floor(ctx, 'you'); P = bench_(S, M, port); P.look({ dur: 1.7 });
  const near = ([x, y], z) => { const e = ctx.cam.rig.framed.solve().pos, p = P([x, y]).sub(e); return p.multiplyScalar((z - e.z) / p.z).add(e); };
  const U = 0.62, T = tools(S, U), mix = () => Math.random() - 0.5; let row = Object.values(T).sort(mix); if (row[0] === T.key) row.push(row.shift()); row.forEach((t, j) => { t.position.copy(near([12.5 + j * 25, port ? 91 : 89], 3.8)); t.visible = false; });
  const bench = S.add(new Bench(row, row[0].position.y - 0.47 * U)); bench.position.set(0, -1.4, 3.8); row.forEach(t => { t.position.z = 3.8; });
  const x0 = core.right, home = V(x0, 3.50, 0.70);
  const down = (async () => { ctx.sfx('pick'); await ctx.tween(0.32, k => { pearl.position.y = cup.y + 0.30 * k; pearl.halo.material.opacity = 0.28 + 0.3 * k; }, 'out'); go(ctx.tween(0.7, k => { bench.position.y = -1.4 * (1 - k); }, 'out').then(() => S.enter(row, { gap: 0.09 }))); const w = new THREE.CatmullRomCurve3([pearl.position.clone(), V((cup.x + x0) / 2 + 0.35, 5.9, 1.3), V(x0 + 0.12, 4.6, 1.5), home]); go(ctx.wait(0.75).then(() => { floor(ctx, 'core'); go(M.glint('core')); return gear.here(); }).then(() => { const q = nevm.block(0); q.out = 1; q.visible = false; twins[0].on = 0; /* its violet twin waits on the bench */ return ctx.tween(0.4, k => b().open(k), 'out'); })); await ctx.tween(1.35, k => { w.getPoint(k, pearl.position); pearl.scale.setScalar(0.21 / r + (1 - 0.21 / r) * k); }, 'io'); ctx.sfx('ring', { pitch: 4 }); })();
  go(ctx.wait(2.6).then(() => dome.inside(0.22))); await say('m2'); await down;

  // the key signs it, and it drops into the block
  await take(S, row, [pearl], { key: 'o1', ok: T.key, why: { hammer: 'e1', twin: 'e2', lock: 'e3' } }); /* each tool keeps its place on the bench ; its rest stays empty */ const used = t => { row = row.filter(q => q !== t); };
  { const k = T.key, q = new THREE.Quaternion(), up = new THREE.Quaternion().setFromAxisAngle(Z, Math.PI / 2), a0 = k.spin.quaternion.clone(), p0 = k.position.clone(), p1 = home.clone().add(V(0, -r - 0.40 * U, 0.1)); await ctx.tween(0.34, e => { k.position.lerpVectors(p0, p1, e); k.spin.quaternion.slerpQuaternions(a0, up, e); }, 'io'); await ctx.tween(0.34, e => k.spin.quaternion.copy(up).multiply(q.setFromAxisAngle(X, e * Math.PI / 2)), 'io'); ctx.sfx('ring', { pitch: 5 }); used(k); go(ctx.wait(0.5).then(() => S.leave(k))); const signed = ctx.tween(1.1, e => { pearl.sign(e); pearl.halo.material.opacity = 0.28 + 0.4 * Math.sin(e * Math.PI); }, 'io'); await ctx.wait(0.35); S.label(pearl, null, { text: '80 SYS', side: 't', r: r + 0.12, cls: 'num' }); await say('v2', 'hana'); S.unlabel(); await signed; }
  const mine = b(); go(ctx.tween(0.45, k => pearl.scale.setScalar(1 + (SEEN * core.F.size / r - 1) * k), 'in')); await pearl.into(mine, { dur: 0.45 }); S.g.attach(pearl); go(ctx.tween(0.3, k => mine.open(1 - k), 'in').then(() => ctx.sfx('tick')));

  // 2. one strike, and the row of Core moves on by one block. The work comes from the row below
  await take(S, row, [mine], { key: 'o2', ok: T.hammer, why: { twin: 'e4', lock: 'e5' } }); used(T.hammer);
  let mined; const pull = M.ties.find(l => l.part === 'btc'), beam = async () => { ctx.sfx('charge', { d: 0.5, vol: 0.6 }); go(ctx.tween(0.7, k => btc.block(1).lit(0.7 * Math.sin(k * Math.PI)), 'lin')); await ctx.wait(0.22); await ctx.tween(0.6, k => pull.pulse(k), 'io'); pull.pulse(-1); await ctx.tween(0.7, k => mine.lit(0.65 * (1 - k)), 'out'); };
  { const h = T.hammer.it, w = V(0, 0, 0); S.g.attach(h); w.copy(h.position); const s0 = h.scale.x, a0 = h.rotation.z, y0 = h.rotation.y, top = S.where(mine).add(V(0, core.F.size / 2 + 0.01, 0.10)), up = top.clone().add(V(-0.04, 0.62, 0)), big = 0.62, turn = port ? -0.62 : 0.62 - Math.PI /* beside the words our block stands near the right edge: the handle goes the other way */; await ctx.tween(0.5, k => { h.position.lerpVectors(w, up, k); h.scale.setScalar(s0 + (big - s0) * k); h.rotation.z = a0 * (1 - k); h.rotation.y = y0 + (turn - y0) * k; stub(h, 0.36 + 0.24 * k); h.up = k; }, 'io'); h.rest = null;
    await h.strike(top, () => { ctx.sfx('hammer'); ctx.cam.shake(0.3); ctx.glee?.(0.3); mined = (async () => { await ctx.tween(0.45, k => { for (const q of [core, nevm]) q.tick(0.4 * k); mine.lit(1 - 0.6 * k); }, 'out'); ctx.sfx('whoosh', { d: 0.5, vol: 0.5 }); await ctx.tween(0.6, k => { for (const q of [core, nevm]) q.tick(0.4 + 0.6 * k); mine.lit(0.4 * (1 - k)); }, 'lin'); for (const q of [core, nevm]) { q.shift(); q.tick(0); } twins[0].on = 1; twins[1].on = 0; ctx.sfx('lock'); await beam(); })(); }, { back: false }); go(S.leave(h)); }
  await ctx.wait(0.3); await say('v3', 'ferro'); await mined;

  // 3. its violet twin, right above it
  const size = nevm.F.size, slot = S.add(new Slot(size)); slot.position.copy(nevm.place(1)).add(M.position).z += 0.03; go(ctx.tween(0.5, k => slot.k(k))); await take(S, row, [slot, mine], { key: 'o3', ok: T.twin, why: { lock: 'e6' } }); used(T.twin);
  { const t = T.twin, a0 = t.position.clone(), k1 = size / t.it.size, tw = nevm.block(1); tw.show(3); await ctx.tween(0.40, k => { t.position.lerpVectors(a0, slot.position, k); t.scale.setScalar(1 + (k1 - 1) * k); }, 'io'); slot.k(0); t.visible = false; tw.out = 0; nevm.lay(); tw.visible = true; ctx.sfx('drop'); for (const o of [mine, tw]) o.u.uCard.value.set(0.300, -0.030, -0.05, 0); /* the print stands under the number, beside the pearl, and stays there when the block is seen from the side */
    go(ctx.tween(0.6, k => { mine.card('nevm', 7, 0.53 * k); tw.card('nevm', 7, 0.53 * k); mine.lit(0.5 * Math.sin(k * Math.PI)); tw.lit(0.5 * Math.sin(k * Math.PI)); })); go(ctx.wait(0.2).then(async () => { ctx.sfx('ring', { pitch: 3 }); await ctx.tween(0.45, k => { twins[1].on = k; twins[1].pulse(k); }, 'out'); ctx.sfx('lock'); await ctx.tween(0.5, k => twins[1].pulse(1 - k), 'io'); twins[1].pulse(-1); })); await say('v4', 'noe'); }

  // the rest of the machine has other work: zkSYS, and the landmark in dots
  const mark = M.ties.filter(l => l.part === 'mark'); P = M.look({ dur: 1.5 }); M.pearl.visible = false; go(ctx.tween(0.7, k => { bench.position.y = -1.6 * k; T.lock.scale.setScalar(Math.max(0.001, 1 - k)); }, 'in').then(() => { bench.visible = false; }));
  go((async () => { await ctx.wait(0.7); ctx.sfx('ring', { pitch: 7 }); await M.glint('zk'); await ctx.wait(0.3); ctx.sfx('ring', { pitch: 0 }); for (let i = 0; i < 2; i++) { await ctx.tween(0.9, k => mark.forEach(l => { l.pulse(k); l.dots.pulse?.(k); }), 'io'); } mark.forEach(l => { l.pulse(-1); l.dots.pulse?.(-1); }); })()); await say('v5', 'nova');
  // 4. our block leaves its row and grows ; the stand goes into the ground. One block has come after it: open, or wait?
  P = S.board({ at: [0, 2.9, 1.0], beside: true }); const W = new Trail(S, { size: P.m(100) }), big = W.make(OURS, P([31, 47]), 1, { ours: true, pays: 3 }), old = W.make(OURS - 1, P([5, 47]), 0.24), ring = T.lock, full = W.size; waking(ring.it); W.list.reverse(); old.gone = 1; const plus = b => { S.unlabel(); S.label(b, null, { text: `+${b.i - OURS}`, side: 't', cls: 'num', r: b.size / 2 + 0.06 }); };
  { const a = S.where(mine), z = big.position.clone(); mine.out = 1; mine.visible = false; big.position.copy(a); big.scale.setScalar(core.F.size / full); P.look({ dur: 1.7 }); go(ctx.move(big, z, 1.3, { scale: 1 })); go(ctx.wait(0.25).then(() => M.sink(0.95))); go(sky.to(0.55, 3)); }
  const nook = P([85, 89]), kr = 1.35, post = S.add(new Post(U, nook.y / kr)); post.scale.setScalar(kr); post.position.set(nook.x, 0, nook.z); post.visible = ring.visible = false; ring.position.copy(nook); const hang = k => { post.scale.setScalar(Math.max(0.001, kr * k)); ring.scale.setScalar(Math.max(0.001, kr * k)); };
  const first = (async () => { await ctx.wait(0.95); go(ctx.tween(0.5, k => { old.gone = 1 - k; })); post.visible = ring.visible = true; go(ctx.tween(0.6, k => hang(k), 'out')); plus(await W.come(OURS + 1, P([74, 47]))); })(); floor(ctx, 'core'); await say('v6'); await first;
  await ask(S, 'o4', ['l1', 'l2'], async () => { S.unlabel(); await erased(S, P, W, { why: 'e7', aside: hang }); plus(W.at(OURS + 1)); });
  // six of them. Ours and the newest stay large, the others shrink on the chain: they can be counted at a glance
  const bead = j => [P([38 + 8 * j, 50]), 0.20]; go(sky.to(0.64, 4)); go(W.to({ [OURS - 1]: [P([2.5, 50]), 0.20], [OURS]: [P([20, 50]), 0.84], [OURS + 1]: [P([60, 50]), 0.84] }, { dur: 0.7 })); const grow = (async () => { await ctx.wait(0.35); for (let j = 2; j <= 6; j++) { const i = OURS + j, map = { [OURS - 1]: [P([2.5, 50]), 0.20], [OURS]: [P([20, 50]), 0.84] }; for (let q = 1; q < j; q++) map[OURS + q] = bead(q - 1); go(W.to(map, { dur: 0.6 })); S.unlabel(); plus(await W.come(i, P([87, 50]), { k: 0.84, pitch: (j - 1) * 2 })); await ctx.wait(j < 6 ? 0.22 : 0.1); } })(); await ctx.wait(1.9);

  // 5. six blocks after ours: and now?
  await say('v7'); await grow; await ask(S, 'o5', ['l3', 'l4'], async () => { S.unlabel(); await erased(S, P, W, { big: true, why: 'e8', aside: hang }); plus(W.at(OURS + 6)); });

  // 6. the lock. Three lighthouses out of four say yes, it closes on the first block after ours, and everything before it is held
  const L = new Lights(S), LOCK = OURS + 1, b5 = W.at(LOCK), y6 = 74, K = waking(new Lock(full)), low = K.position.y, up = 0.86 * full; S.unlabel(); go(sky.to(0.72, 3)); go(ctx.tween(0.6, k => { ring.it.awake = k; ring.scale.setScalar(kr * (1 + 0.25 * Math.sin(k * Math.PI))); })); ctx.sfx('lamp');
  const set6 = (async () => { await ctx.wait(0.9); const older = W.make(OURS - 2, P([-6, 50]), 0.2); W.list.sort((a, b) => a.i - b.i); older.gone = 1; const map = { [OURS - 2]: [P([3, y6]), 0.22], [OURS - 1]: [P([11.5, y6]), 0.22], [OURS]: [P([34, y6]), 0.88], [LOCK]: [P([66, y6]), 0.88] }; for (let j = 2; j <= 6; j++) map[OURS + j] = [P([88 + 8 * (j - 2), y6]), 0.22]; go(ctx.tween(0.4, k => post.scale.setScalar(Math.max(0.001, kr * (1 - k))), 'in').then(() => { post.visible = false; })); go(L.rise(1)); go(W.to(map, { dur: 1.2 }));
    b5.add(K); K.ring.rotation.y = Math.PI; K.position.y = up; K.set(0); K.visible = false; K.awake = 1; const a = ring.position.clone(), s = ring.scale.x, to = P([66, y6]).add(V(0, up * 0.88, 0)), k1 = full * 0.88 / (U / 1.80); await ctx.tween(1.2, (k, t) => { ring.position.lerpVectors(a, to, k).y += Math.sin(t * Math.PI) * 0.4; ring.scale.setScalar(s + (k1 - s) * k); ring.spin.rotation.x = 0.62 * (1 - k); ring.it.clip(1 - k); }, 'io'); ring.visible = false; K.visible = true; K.set(1); go(ctx.tween(0.4, k => K.set(1 - 0.16 * k))); })();
  await say('v8', 'nova'); await set6; await watch(S, P([50, 96]).add(V(0, 0, 0.6)), { key: 'o6', miss: 'e9', light: i => L.shine(i, b5), dark: () => go(L.dim(b5)) });
  await ctx.wait(0.2); await ctx.tween(0.35, k => { L.pulse(k); b5.lit(0.4 + 0.45 * k); }, 'in'); L.pulse(-1); await ctx.tween(0.5, k => { K.position.y = up + (low - up) * k; K.set(0.84 + 0.16 * k); b5.lit(0.85 * (1 - k)); }, 'io'); await ctx.tween(0.12, k => K.clip(1.5 - 0.5 * k), 'in'); ctx.sfx('lock'); ctx.sfx('great'); ctx.cam.shake(0.16); go(wave(ctx, K, V(0, 0, 0), K.R, K.R * 2.1, true)); go(ctx.wait(0.25).then(() => L.dim(null, 0.8, true))); go(W.seal(LOCK));
  const gold = glow('#ffc65a', full * 1.5, 0); big.add(gold); gold.position.set(big.P[1].x * full, -0.2 * full, full * 0.55); go(ctx.wait(0.35).then(() => ctx.tween(1.1, k => { gold.material.opacity = 0.20 * k + 0.45 * Math.sin(k * Math.PI); }))); ctx.offs.push(() => gold.material.dispose()); await say('v9', 'vega');
  // the heavier branch comes back, for the third time
  L.L.forEach(t => t.set(0)); go(L.rise(0, 0.06)); { const map = { [OURS - 1]: [P([12, 30]), 0.24], [OURS]: [P([36, 30]), 0.92], [LOCK]: [P([70, 30]), 0.92] }; for (let j = 2; j <= 6; j++) map[OURS + j] = [P([92 + 8 * (j - 2), 30]), 0.22]; go(W.to(map, { dur: 1.1 })); } await Promise.all([refused(S, P, W, P([12, 30]).add(V(0, -0.12 * full - 0.12, 0))), say('v10', 'orso')]);
  // 7. the pearl seals the door, and the dome opens under the finger
  go(sky.to(0.86, 2)); { const b0 = full * big.scale.x, s0 = SEEN * b0 / r, g0 = gold.material.opacity; const z0 = big.spot(pearl.position).z + b0 * (0.5 + SEEN); pearl.position.z = z0; /* just in front of the glass */ pearl.scale.setScalar(s0); pearl.visible = true; big.P[1].w = 0.002; go(ctx.tween(0.6, k => { big.u.uGold.value = 1 - k; gold.material.opacity = g0 * (1 - k); pearl.halo.material.opacity = 0.4 * k; })); /* the light it leaves in the glass goes out slowly */ go(ctx.tween(0.9, k => { K.scale.setScalar(Math.max(0.001, 1 - k)); }, 'in')); go(W.to({}, { dur: 0.75, also: k => { W.position.y = 0.9 * k * k; } })); go(ctx.tween(0.9, k => { pearl.position.z = z0 + 0.25 * k; pearl.scale.setScalar(s0 * (1 + 0.12 * k)); }, 'out')); } await ctx.wait(0.8); W.visible = false;
  straight(ctx, [pearl, folk.astra, scope, glim.l]); const show = await finale(S, { pearl, r, folk, sky, glim });

  // 8. the machine under the comet: every part lights up when it is named, and then all of it turns
  await under(S, M, { show, folk, sky, pearl, mine, gear, port });
  await ctx.quiz({ q: 'q', a: ['q1', 'q2', 'q3'], ok: 1, why: 'why' });
  return {};
}

/** the machine turns by itself until the block that waits for our payment is the next one. hurry(): the last blocks go by faster ; here(): it has come */
function engine(ctx, M, n) {
  const { core, nevm } = M.rows, go_ = { btc: 1, core: 1, nevm: 1, zk: 1 }; let fast = 1, done; const here = new Promise(ok => { done = ok; });
  ctx.on(dt => { for (const p in M.rows) { const r = M.rows[p]; if (!go_[p]) continue; r.c += dt * go_[p] * fast * 0.42 / r.F.every; if (r.c >= 1) { r.c %= 1; r.shift(); } const a = p === 'zk' ? 0 : 0.62; r.tick(clamp((r.c - a) / (1 - a))); } if (go_.core && M.num + core.made >= n) { for (const r of [core, nevm]) { go_[r.part] = 0; r.c = 0; r.tick(0); } fast = 1; go_.btc = 0; const r = M.rows.btc, k0 = r.k; r.c = 0; if (k0) go(ctx.tween(0.6, k => r.tick(k0 + (1 - k0) * k), 'out').then(() => { r.shift(); r.tick(0); })); done(); } });
  return { go: go_, hurry() { if (go_.core) fast = 3; }, here: () => here, /** everything turns again */ run() { n = Infinity; for (const p in go_) go_[p] = 1; } };
}

/** the lesson turns back to the axis of the dome ; what stays in the picture keeps its place in the world */
function straight(ctx, list) { const a = ctx.stage.rotation.y, Y = V(0, 1, 0); ctx.turn(0); for (const o of list) { o.position.applyAxisAngle(Y, a); o.rotation.y += a; } }

/** the picture of the work: the right end of the rows, where the blocks are made, and the oak bench in front of them */
function bench_(S, M, port) {
  const flat = !port && innerHeight < 480, c = port ? 0.38 : flat ? 0.70 : 0.08, P = S.board({ at: [c, 1.62, 0.6], tall: port ? 90 : flat ? 84 : 80, beside: true }); /* beside the words, the rows are seen in their whole length */ P.look = (o = {}) => S.frame([P.box, V(c, 1.5, 4.2)], { big: 9, pitch: 0.24, beside: true, soft: 0.5, area: () => S.free(), ...o }); return P;
}

/** The player chooses a tool and carries it to one of the places. Only one does something ; the others touch it, find nothing to do and glide back. Arrows choose, Space or Enter carries */
async function take(S, list, to, { key, ok, why }) {
  const c = S.ctx, was = c.onKey, H = [], spots = to.map(o => ({ obj: o, radius: Math.max(80, (o.r || o.size / 2) * S.px(S.where(o)) * 1.5) })), mid = n => { const L = list.slice(-n); return L.reduce((a, t) => a.add(t.position), V(0, 0, 0)).divideScalar(L.length); }; let wrong = 0, idle = 0, at = -1, live = true; S.goal(key, 'drag'); list.forEach(t => { t.sel = 0; });
  // the finger shows the gesture without telling which tool ; after a while, or two mistakes, it does tell
  const G = S.show('slide', [() => list.length === 1 || wrong > 1 || idle > 11 ? S.where(ok) : mid(list.length > 2 ? 2 : 9), () => S.where(to[0])], { trim: [ok.r + 0.05, (to[0].r || to[0].size / 2) + 0.1] }), seen = c.on(dt => { idle += dt; list.forEach((o, i) => { const w = live && i === at ? 1 : 0; o.sel += (w - o.sel) * Math.min(1, dt * 12); o.spin.scale.setScalar(1 + 0.16 * o.sel); o.spin.position.y = 0.12 * o.sel; }); });
  await c._p(done => {
    const end = () => { live = false; H.forEach(h => h.off()); c.onKey = was; c.hint = null; G.off(); c.ui.unsay?.(); c.objective(null); go(c.wait(0.4).then(seen)); done(); }, no = t => { wrong++; idle = 0; c.mistake(why[t.name]); to[0].lit?.(0); };
    list.forEach(t => H.push(c.drag(t, { targets: spots, tol: 34, lift: 0, onStart: () => { G.rest(true); at = -1; idle = 0; }, onOver: q => { for (const o of to) o.lit?.(q ? 0.3 : 0); }, onDrop: q => { G.rest(false); for (const o of to) o.lit?.(0); if (!q) return false; if (t !== ok) { no(t); return false; } end(); return true; } })));
    const use = async i => { const t = list[i], h = H[i]; if (!h.enabled || !live) return; h.enabled = false; G.rest(true); const a = t.position.clone(), p = S.where(to[0]); if (to[0].r && !to[0].isBlock) p.y -= to[0].r * 0.6; await c.move(t, p, 0.55); if (t === ok) return end(); no(t); await c.move(t, a, 0.5, { ease: 'out' }); h.enabled = true; G.rest(false); };
    c.onKey = k => { if (c.ui.dlg || document.querySelector('#card')) return false; const d = { ArrowRight: 1, ArrowLeft: -1 }[k]; if (d) { at = at < 0 ? (d > 0 ? 0 : list.length - 1) : (at + d + list.length) % list.length; c.sfx('tick', { pitch: at }); return true; } if (k !== ' ' && k !== 'Enter') return false; if (at < 0 && list.length > 1) { at = 0; c.sfx('tick'); return true; } go(use(Math.max(0, at))); return true; };
    c.hint = { drag: H[list.indexOf(ok)], to: spots[0], do: () => go(use(list.indexOf(ok))) };
  });
}

/** when a word of the sentence is reached by somebody who reads it, in seconds */
const reach = (ctx, key, word) => { const s = ctx.t(key), i = s.search(word); return 0.25 + Math.max(0, i) / 19; };

/** The end of the journey. The camera goes up to the comet and comes down on the model, dark under the night. Each part takes its light when it is named, with its own small sound ; then the machine turns */
async function under(S, M, { show, folk, sky, pearl, mine, gear, port }) {
  const ctx = S.ctx, { btc, core, nevm, zk } = M.rows, flat = !port && innerHeight < 480, { comet, fire, hearth } = show, [e0, , f0] = show.eye, B = 0.30, up = port ? 0.47 : 0.36;
  // the comet glides to the place it will have over the model: its head on the left, its tail along the top
  show.drift(); { const c0 = [comet.az, comet.el, comet.ang, comet.s], c1 = port ? [-0.262, 0.352, 0.34, 0.46] : flat ? [-0.10, 0.245, 0.26, 0.60] : [-0.14, 0.236, 0.24, 0.62]; go(ctx.tween(3.6, k => { [comet.az, comet.el, comet.ang, comet.s] = c0.map((a, i) => a + (c1[i] - a) * k); }, 'io')); }
  go(ctx.cam._go(V(...e0), V(e0[0], e0[1] + Math.sin(up) * 18, e0[2] - Math.cos(up) * 18), f0, 0, 1.9, 'cine', null)); await ctx.wait(1.75);
  // out of the picture: the friends go home, the machine comes up. The lock has closed on the block after ours
  folk.all.forEach(v => { v.visible = false; }); show.lamps.visible = show.seal.visible = pearl.visible = false; const held = b => b.at < core.n ? b.at : -1; core.onShift = () => { core.list.sort((a, b) => held(b) - held(a)); M._ring(); }; /* it stays there as long as one sees that block */ for (const r of [core, nevm]) { r.tick(1); r.shift(); r.tick(0); } mine.out = 0; mine.visible = true; for (const b of core.list) b.number(''); for (const p in M.rows) M.rows[p].lay(); M.ties.forEach(l => { l.on = 1; }); M.pearl.visible = true; M.position.set(0, 0, 0); M.rotation.y = B;
  const Y = V(0, 1, 0), w = M.R + 0.62, Q = []; for (const x of [-w, w]) for (const y of [0.02, 6.92]) for (const z of [-1.0, 1.0]) Q.push(V(x, y, z).applyAxisAngle(Y, B)); const area = () => port ? { y0: 160 / 844 } : flat ? { x0: 0.47, x1: 0.985, y0: 0.15, y1: 0.985 } : { x0: 0.37, x1: 0.975, y0: 0.20, y1: 0.94 };
  // the light of the comet stays behind it ; a clear lamp in front shows the plates
  go(sky.behind(V(-0.2, 0.4, -1), 2, 0.22)); fire.set(0); hearth.set(0); fire.l.color.set('#fff0dc'); fire.l.position.copy(V(port ? 1.2 : 2.4, 4.4, port ? 5.4 : 6.0).applyAxisAngle(Y, B)); go(fire.to(port ? 16 : 32, 2.5));
  const halo = (c, y, sx, sy, z = -0.75) => { const g = glow(c, 1, 0); g.scale.set(sx, sy, 1); g.position.set(0, y, z); g.renderOrder = -1; M.add(g); ctx.offs.push(() => g.material.dispose()); return g; }, W = M.R * 3.3, H = { btc: halo('#c8641a', btc.F.y, W, 3.1), core: halo('#2a6cff', core.F.y, W, 2.7), nevm: halo('#7d55ff', nevm.F.y, W, 2.7), zk: halo('#ff5cb8', zk.F.y, W, 1.9), you: halo('#ffc65a', M.pearl.position.y, 3.1, 1.9, -0.4) }; H.you.position.x = (M.key.position.x + M.pearl.position.x) / 2;
  // it sleeps under the night: clear glass, no lamp, no lock. Each part takes its colour again when it is named, as it did island after island ; only our payment never lost its own
  const wake = (p, k) => { const r = M.rows[p]; r.known = k; r.lay(); if (p === 'btc') M.has.mark = k; }, watch = k => { M.has.sentry = k; M._ring(); M.watch.all('mint', k); }; for (const p in M.rows) wake(p, 0); watch(0);
  go(S.frame(Q, { dur: 2.3, yaw: B - 0.12, pitch: port ? 0.0 : 0.05, fov: port ? 50 : 40, big: 9, soft: 0.45, beside: true, area })); go(M.rise(1.7)); await ctx.wait(0.5);
  /** the row fills with its colour and with light from one end to the other, and keeps some of it */
  const row = (p, dur = 1.0) => { const L = M.rows[p].list, n = M.rows[p].n; go(ctx.tween(dur, (_, t) => { wake(p, t); for (const b of L) if (b.at) { const q = clamp(t * 1.8 - (n - b.at) / n * 0.8); b.lit(0.20 * seg(q, 0, 0.4) + 0.60 * Math.sin(q * Math.PI)); } H[p].material.opacity = 0.42 * seg(t, 0, 0.6) + 0.30 * Math.sin(t * Math.PI); }, 'lin')); }, tie = p => M.ties.filter(l => l.part === p && l.on).forEach((l, i) => go(ctx.wait(0.15 + i * 0.07).then(() => ctx.tween(0.7, k => l.pulse(k), 'io')).then(() => l.pulse(-1)))), ring = (...L) => L.forEach((pitch, i) => go(ctx.wait(i * 0.09).then(() => ctx.sfx('ring', { pitch }))));
  const light = {
    core() { ctx.sfx('drop'); ring(0); row('core'); go(ctx.wait(0.4).then(() => ctx.tween(0.9, k => mine.lit(0.20 + 0.7 * Math.sin(k * Math.PI)), 'lin'))); },
    btc() { ctx.sfx('hammer', { vol: 0.45 }); ring(4); row('btc'); tie('btc'); },
    sentry() { ctx.sfx('lock'); ring(7); go(ctx.tween(0.8, (_, t) => { watch(seg(t, 0, 0.35)); for (const h of M.watch.halos) h.material.opacity = 0.34 + 0.50 * Math.sin(t * Math.PI); M.lock.clip(1 + 0.6 * (1 - seg(t, 0, 0.3))); }, 'lin')); M.lock.age = 0; go(wave(ctx, M.lock, V(0, 0, 0), M.lock.R, M.lock.R * 2.6, true)); },
    nevm() { ring(9, 12); row('nevm'); tie('nevm'); },
    zk() { for (let i = 0; i < 7; i++) go(ctx.wait(i * 0.06).then(() => ctx.sfx('tick', { pitch: i * 2 }))); ring(14); row('zk', 0.7); tie('zk'); },
    you() { ctx.sfx('pick'); ring(16); go(ctx.tween(1.0, k => { M.pearl.sign(k); M.pearl.halo.material.opacity = 0.28 + 0.4 * Math.sin(k * Math.PI) + 0.2 * k; M.key.light('#3f8dff', 0.9 + 1.4 * k); H.you.material.opacity = 0.30 * k + 0.3 * Math.sin(k * Math.PI); }, 'io')); },
    all() { ctx.sfx('great'); ctx.glee?.(0.6); gear.run(); },
  };
  const name = async (key, list) => { let read = false; const t0 = ctx.time, said = ctx.say(key, { who: 'astra' }).then(() => { read = true; }); for (const [part, word] of list) { const t = reach(ctx, key, word); while (!read && ctx.time - t0 < t) await ctx.frame(); if (read) await ctx.wait(0.24); light[part](); if (part !== 'all') ctx.floor(part === 'sentry' ? 'core' : part); } await said; };
  await name('m3', [['core', /Core/], ['btc', /Bitcoin/], ['sentry', /Sentr/]]); await name('m4', [['nevm', /NEVM/], ['zk', /zkSYS/], ['you', /\btoi\b|you do/], ['all', /Tu sais|Now you/]]); await ctx.wait(2.2);
}

/** open, or wait? The first answer is played for real, then undone, and the question comes back */
async function ask(S, key, items, then) {
  const c = S.ctx, was = c.onKey; for (;;) {
    S.goal(key, 'tap'); const B = () => [...document.querySelectorAll('#acts [data-act]')]; let at = -1; c.hint = { dom: '[data-act="1"]', do: () => B()[1]?.click() }; c.onKey = k => { if (c.ui.dlg || document.querySelector('#card')) return false; const L = B(); if (!L.length) return false; if (k === '1' || k === '2') { L[+k - 1].click(); return true; } if (/^Arrow/.test(k)) { at = at < 0 ? 0 : 1 - at; L[at].focus(); c.sfx('hover'); return true; } if ((k === ' ' || k === 'Enter')) { if (at < 0) { at = 0; L[0].focus(); } else L[at].click(); return true; } return false; };
    const i = await c.choose(items.map(k => ({ key: k, kind: 'ghost' }))); c.hint = null; c.onKey = was; c.objective(null); if (i === 1) return c.sfx('good'); S._redo = true; await then();
  }
}

/** keep the finger down: a lighthouse answers every 0.9 s ; let go when three have */
async function watch(S, at, { key, miss, light, dark }) {
  const c = S.ctx; S.goal(key, 'hold'); let n = 0, t = 0, on = false, live = true; const G = S.show('hold', [at], { delay: 1.2 }); await c._p(done => {
    const end = () => { live = false; off(); h.off(); G.off(); c.hint = null; c.ui.unsay?.(); c.objective(null); done(); }, down = () => { if (!live || on) return; on = true; t = 0.55; G.rest(true); c.sfx('charge', { d: 0.4 }); }, up = () => { if (!live || !on) return; on = false; if (n >= 3) return end(); G.rest(false); c.mistakes += 0.5; c.sfx('bad'); c.toast(miss); if (n) dark(); n = 0; };
    const off = c.on(dt => { if (!on) return; t += dt; if (n < 4 && t >= 0.9) { t = 0; light(n++); } else if (n === 4 && t > 0.8) end(); }), h = S._wide({ at, onDown: down, onUp: up }); c.onKey = k => { if (k !== ' ' && k !== 'Enter' || c.ui.dlg || document.querySelector('#card')) return false; if (!on) { down(); addEventListener('keyup', up, { once: true }); } return true; }; c.hint = { hold: h, ms: 2500, do: () => down() };
  });
}

export const level = { id: 'observatoire', steps: 7, dock: [15, 1.5, 44], cast: { astra: { fr: 'Astra, astronome', en: 'Astra, astronomer', color: '#5a3fc0' }, hana: { fr: 'Hana, jardinière de clés', en: 'Hana, gardener of keys', color: '#b03a70' }, ferro: { fr: 'Ferro, maître de forge', en: 'Ferro, forge master', color: '#b4552d' }, noe: { fr: 'Noé, qui veille sur NEVM', en: 'Noé, keeper of NEVM', color: '#7a49e0' }, vega: { fr: 'Vega, gardienne des phares', en: 'Vega, keeper of the lights', color: '#a8620f' }, orso: { fr: 'Orso, garde de la gorge', en: 'Orso, gorge ranger', color: '#2f7358' } }, where, text, landmark, play };
