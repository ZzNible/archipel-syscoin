// Chapter 5. How one chain can serve thousands of applications: one more floor. zkSYS, layer 2, computes by batches; its data and a proof go down to layer 1, which checks and keeps the record.
import { stage, Links, MINT } from '../core/stage.js';
import { THREE } from '../core/kit.js';
import { clamp, damp } from '../core/noise.js';
import { landmark, crew } from './set_genesis.js';
import { text, where } from './genesis_text.js';
import { Batch, put, amount, Sheet, Curtain, lie, Lily, Crowd, Hook, Ticket, Receipt, tick } from './genesis_parts.js';
import { welcome, pots, rack } from './staging.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z), quiet = p => p.catch(() => {});

async function play(ctx) {
  const S = stage(ctx), port = ctx.portrait, say = (k, who = 'zelie') => ctx.say(k, { who }); S.steps = 7; S.calm(); ctx.turn(0.3); const { zelie } = crew(ctx), corner = S.add(pots()); corner.position.set(port ? 2.7 : 6.2, 0.02, port ? 2.6 : 2.4);
  const post = zelie.position.clone(), aside = out => { if (!port) quiet(ctx.move(zelie, post.clone().add(V(out ? innerHeight < 480 ? -3.8 : -2.6 : 0, 0, 0)), 1.7)); }; // on a wide screen Zélie steps out of the close pictures, and comes back: never half of her at the edge

  // 1. where we are: four parts of the model are known, and the block of layer 1 is soon full
  const M = S.model({ know: ['btc', 'core', 'nevm', 'sentry'] }), { zk, nevm, core, btc } = M.rows, ties = M.ties.filter(l => l.part === 'zk'); for (const l of ties) l.on = 0; M.run(0.6); let P = M.frame(); welcome(ctx, S, zelie, P, P.shot); await say('m1');
  ctx.floor('l1'); quiet(M.glint('btc').then(() => Promise.all([M.glint('core'), M.glint('nevm')]))); await say('m2'); quiet(M.rest()); if (port) P = M.look({ on: 'nevm', dur: 1.6 }); quiet(redo(ctx, S, M)); await say('m3');
  await M.rest(); if (!port) near(S, M, {}, 1.25, 3.05); const full = nevm.block(0), crowd = S.add(new Crowd(S, full, { walls: [[-9, M.R, 3.10, 4.03, -0.73, 0.13], [-9, M.R, 1.90, 2.81, -0.09, 0.77], [-9, M.R, 0.25, 1.27, -0.17, 0.85], [-M.R - 0.6, M.R + 0.6, 0, 0.30, -1.6, 1.10]] })); await ctx.tween(0.4, k => full.open(k), 'out');
  const spot = S.add(new THREE.Object3D()), many = k => ctx.t('l1', { n: S.num(Math.round(k)) }); spot.position.copy(S.where(full)).y += 0.75; let line = null; await S.press(full, { key: 'o1', time: 2.6, back: 0, onTick(k) { const w = crowd.to(Math.ceil(k * crowd.n)); if (w > 0) { line ||= S.label(spot, 'l1', { text: many(0), side: 't', cls: 'num' }); line.set(many(3 + Math.pow((k - 0.16) / 0.84, 2.2) * 4180)); } } });
  ctx.sfx('dock'); ctx.cam.shake(0.12); await say('m4');

  // 2. one more floor
  S.unlabel(); P = M.look({ dur: 1.5 }); quiet(swell(ctx, full, [nevm, core], M.watch)); quiet(ctx.wait(2.2).then(() => M.glint('zk'))); await say('m5'); await S.pick([zk, nevm, core, btc], { key: 'o2', ok: 0, no: 'e1', tol: 44 }); quiet(M.pull('zk')); aside(true); quiet(ctx.wait(0.35).then(() => near(S, M, {}, undefined, port ? 3.82 : undefined))); /* a phone: the plate of Core stays above the bubble */ await M.learn('zk'); ctx.floor('zk'); ctx.glee?.(0.4); M.run(0.7); await say('m7'); await M.rest(); const pass = S.add(new Ticket(S, { w: 1.05 })), up = climb(ctx, S, M, pass); await say('m8'); await up;

  // 3. into one of its blocks: a batch waits for three payments
  const seed = zk.block(port ? 2 : 4), from = S.where(seed); P = S.board({ at: [0, 2.9, 1.2], beside: true }); const lot = put(S, new Batch({ size: P.m(112) })).empty(0), top = P([50, 28]); lot.position.copy(from); lot.scale.setScalar(zk.F.size / lot.size); seed.visible = false; seed.out = 1;
  P.look({ dur: 1.7 }); aside(false); quiet(ctx.move(lot, top, 1.4, { scale: 1 })); quiet(ctx.move(pass, P([50, 70]), 1.4, { scale: P.m(132) / pass.w, rot: 0 })); quiet(ctx.wait(0.25).then(() => { crowd.visible = false; return M.sink(0.95); }).then(() => { M.pearl.visible = true; })); await say('g1');
  const pay = [['+50', 50, 20], ['−80', -80, 50], ['+30', 30, 80]].map(([s, v, a]) => { const ours = v < 0, p = amount(S.pearl({ ours, r: P.m(ours ? 35 : 31) }), s); p.v = v; p.position.copy(P([a, 76])); return p; });
  quiet(ctx.move(pass, P([20, 76]), 0.5, { scale: 0.02 }).then(() => { pass.visible = false; })); // what the ticket is worth becomes the first payment
  const risen = Promise.all(pay.map((p, i) => { const h = p.position.clone(); p.visible = false; return ctx.wait((i ? 0.5 : 0.3) + i * 0.14).then(() => { p.visible = true; ctx.sfx('tick', { pitch: i * 2 }); return ctx.tween(0.7, k => p.position.copy(h).y -= 1.1 * (1 - k), 'out'); }); })); quiet(risen); await say('g2'); await risen; // each one is in its place before the gesture begins, even for somebody who reads very fast
  await order(ctx, S, lot, pay); await ctx.wait(0.2); ctx.sfx('lock'); await ctx.tween(0.7, k => { lot.seal(k); lot.edge(0.9 * k); lot.lit(0.35 * Math.sin(k * Math.PI)); }, 'io');
  const slip = S.add(new Receipt(S, { w: P.m(150), words: ['d1', 'd2', 'd3'].map(k => ctx.t(k)) })); slip.position.copy(top).add(V(0, 0, -P.m(50))); slip.scale.setScalar(0.5); quiet((async () => { ctx.sfx('whoosh', { d: 0.5 }); await ctx.tween(0.8, k => { slip.position.copy(top).add(V(0, -P.m(178) * k, P.m(-50 + 66 * k))); slip.scale.setScalar(0.5 + 0.5 * k); slip.rotation.z = -0.05 * k; }, 'io'); await slip.mark(0); })()); await say('g3');

  // 4. its data goes down into a block of Core, and the nodes take a copy
  P = S.board({ at: [0, 2.36, 1.0], beside: true }); const low = 3.6, A = S.chain({ at: P([82, 67]), axis: 'x', first: 3005, count: 3, size: P.m(90), gap: 0.40 }), tip = A.tip, nodes = [8, 29, 50, 71, 92], N = S.lanterns(nodes.map(x => P([x, 99]).setY(0.02).toArray()), { size: 0.60 }), wLot = 0.70;
  const stand = dy => { A.at.y = A.at0 + dy; N.position.y = dy; }; A.at0 = A.at.y; stand(-low); A.line.u.uTail.value = 0.2; quiet(ctx.wait(0.8).then(() => ctx.floor('core')));
  P.look({ dur: 1.5, pitch: 0.16 }); quiet(ctx.tween(1.2, k => lot.edge(0.9 * (1 - k)))); ctx.move(lot, P([50, 10]), 1.2, { scale: wLot }); quiet(ctx.move(slip, P([50, 52]), 1.2)); let alone = true, want = 0, out = 0; const dim = ctx.on(dt => { if (Math.abs(want - out) > 1e-3) lot.fade(out = damp(out, want, 3.4, dt)); });
  quiet(ctx.wait(1.2).then(() => { if (alone) { want = 0.94; ctx.sfx('whoosh', { d: 0.6 }); } })); await say('g4'); alone = false; want = 0; // zkSYS goes out: only a slip of paper is left
  quiet(ctx.move(slip, P([-30, 74]), 0.9, { scale: 0.5, ease: 'in' }).then(() => { slip.visible = false; })); quiet(ctx.tween(1.2, k => stand(-low * (1 - k)), 'out')); ctx.sfx('dock');
  const data = S.add(new Sheet(S, { w: P.m(168), h: P.m(80) })).open(0); data.position.copy(P([50, 37])); data.r = P.m(30); quiet(ctx.wait(0.7).then(() => { ctx.sfx('whoosh', { d: 0.5 }); return ctx.tween(0.9, k => data.open(k), 'out'); })); await say('g5');
  await S.slide(data, { obj: tip, radius: port ? 110 : 130 }, { key: 'o4', no: A.blocks.slice(0, -1).map(b => [b, 'e3']), miss: 'e3' }); await store(ctx, S, data, tip, N, P.m(46)); ctx.status('mainnet'); await say('g6'); ctx.status(null); dim(); lot.fade(0);

  // 5. a lie hides in sixteen steps: once the computation is stretched, it shows almost everywhere
  P = S.board({ at: [0, 2.9, 1.0], beside: true }); const web = S.add(new Curtain(S, { pitch: P.m(20.4) })), code = lie(), row = P([50, 13]); web.position.copy(row); web.caseK.value = 0;
  let read = false; P.look({ dur: 1.5 }); ctx.floor('zk'); quiet(ctx.tween(0.8, k => stand(-low * k), 'in').then(() => { A.visible = N.visible = false; })); quiet(ctx.move(lot, P([50, 30]), 1.2, { scale: 1 }).then(() => { if (read) return; ctx.sfx('tick'); S.label(lot, null, { text: `0 ${lot.sums.map(v => (v < 0 ? '− ' : '+ ') + Math.abs(v)).join(' ')} = 0 ?`.replace(/ /g, '\u00a0'), side: 'b', cls: 'num', r: lot.size * 0.5 }); })); await say('g7'); read = true; S.unlabel(); const l1 = lot.position.clone();
  await ctx.tween(0.9, k => { lot.position.lerpVectors(l1, row, k); lot.scale.setScalar(1 - 0.35 * k); lot.fade(clamp(k * 1.7)); web.caseK.value = clamp(k * 2 - 1); web.shell.scale.x = 0.7 + 0.3 * k; }, 'io'); lot.visible = false;
  for (let i = 0; i < 16; i++) quiet(ctx.wait(i * 0.045).then(() => { ctx.sfx('tick', { pitch: i }); return ctx.tween(0.35, k => { web.seen[i] = k; web.draw(); }, 'back'); })); await say('g9');
  await pull(ctx, S, web, code); await say(['g10', 'g11']);

  // 6. machines make the proofs, each for its batch. Ours goes to Core, NEVM writes the result, the Sentries lock
  P = S.board({ at: [0, 2.9, 1.0], beside: true }); P.look({ dur: 1.5, pitch: 0.26 }); const W = [112, 172, 112], where_ = [P([15, 25]), P([50, 26]), P([85, 25])], lilies = W.map((w, i) => { const l = S.add(new Lily(S, { size: P.m(w) / 2.3, dish: true })); l.position.copy(where_[i]); l.visible = false; return l; });
  const iron = S.add(rack(lilies.map(l => l.position.clone().setY(l.position.y - 0.40 * l.size)), lilies.map(l => l.size * 0.27), { back: 1.9, out: 0.60 })); iron.position.y = -4.6; quiet(ctx.wait(0.15).then(() => ctx.tween(0.95, k => { iron.position.y = -4.6 * (1 - k); }, 'out')));
  await fold(ctx, S, web, lilies[1]);
  A.visible = true; A.at.copy(P([72, 84])); A.at0 = A.at.y; stand(-low); quiet(ctx.wait(0.5).then(() => ctx.tween(1.1, k => stand(-low * (1 - k)), 'out'))); quiet(ctx.tween(0.5, k => { A.blocks[0].gone = k; })); quiet(S.enter([lilies[0], lilies[2]], { gap: 0.14 })); const night = ballet(ctx, lilies); await say('g12');
  S.label(lilies[1], 'l4', { side: 'b', r: lilies[1].size * 0.42 }); await fetch_(ctx, S, lilies, tip, night); S.unlabel(); ctx.floor('l1'); ctx.status('integration'); await sink(ctx, tip, lilies[1].proof); night.close();
  quiet(S.leave(lilies, { gap: 0.04 })); quiet(ctx.tween(0.8, k => { iron.position.y = -5.4 * k; }, 'in').then(() => { iron.visible = false; }));
  const b = tip.position, h = A.size, twin = S.block({ kind: 'nevm', size: h, pays: 4, seed: 6 }); twin.position.copy(b).add(V(0, h * 1.42, 0)); quiet(S.enter(twin)); const pin = S.add(new Links({ size: h * 0.62, cut: () => [] })).set([V(b.x, b.y + h / 2, b.z), V(b.x, b.y + h * 0.92, b.z)]);
  lot.fade(0); lot.visible = true; lot.seal(1).edge(1, '#ffc9ea'); lot.position.copy(b).add(V(-h * 0.55, h * 2.9, 0)); lot.scale.setScalar(0.64); quiet(S.enter(lot)); P = S.board({ at: [0, 2.6, 1.0], beside: true }); P.look({ dur: 1.4, pitch: 0.12 }); const rope = S.add(new Links({ size: h * 0.62, cut: () => [] })).set([V(b.x, b.y + h * 1.92, b.z), V(b.x, b.y + h * 2.62, b.z)]); rope.k(0);
  // Core checks, NEVM writes the result down, the Sentries lock: each answer is a box of the receipt
  const yes = S.add(tick()); yes.position.copy(b).add(V(-h * 0.16, -h * 0.10, h * 0.56)); slip.position.copy(P([22.5, 47.5])); slip.rotation.z = 0.04; slip.scale.setScalar(P.m(134) / slip.w); quiet(S.enter(slip));
  let done = false; quiet((async () => { await ctx.wait(0.7); if (!done) { yes.visible = true; ctx.sfx('good'); await ctx.tween(0.45, k => { if (!done) yes.scale.setScalar(Math.max(1e-3, h * 0.52 * k)); }, 'back'); await ctx.wait(0.6); } quiet(ctx.tween(0.7, k => pin.pulse(k), 'lin').then(() => pin.pulse(-1))); await ctx.wait(0.45); ctx.sfx('ring', { pitch: 7 }); quiet(ctx.tween(0.8, k => twin.lit(0.6 * Math.sin(k * Math.PI)), 'lin')); await ctx.tween(0.5, k => rope.k(k), 'out'); ctx.sfx('lock'); await slip.mark(1); })()); await say('g13'); done = true;
  quiet(slip.mark(1)); quiet(ctx.tween(0.3, k => yes.scale.setScalar(Math.max(1e-3, h * 0.52 * (1 - k))), 'in').then(() => { yes.visible = false; })); quiet(A.lock(tip).then(() => { ctx.sfx('star'); return slip.mark(2); })); await say('g13b'); ctx.status(null);

  // 7. back to the model: without its two chains, the new floor would hang in the air
  P = M.frame(); P.look({ dur: 1.7 }); ctx.floor('zk'); seed.out = 0; seed.visible = true; quiet(M.pull(null, 1, 0.1)); quiet(slip.mark(2, { quick: true })); quiet(S.leave(slip)); const l2 = lot.position.clone(), s2 = lot.scale.x; quiet(ctx.tween(0.8, k => { stand(-low * k); twin.position.y = b.y + h * 1.42; pin.position.y = rope.position.y = -low * k; }, 'in').then(() => { A.visible = N.visible = pin.visible = rope.visible = twin.visible = false; }));
  const home = S.where(seed).setY(zk.F.y); quiet(ctx.wait(0.35).then(() => M.rise(1.1))); await ctx.tween(1.35, k => { lot.position.lerpVectors(l2, home, k); lot.scale.setScalar(s2 + (zk.F.size / lot.size - s2) * k); }, 'io'); lot.visible = false; ctx.sfx('lock'); await say('g14'); aside(true); near(S, M, { dur: 1.3 });
  await tieUp(ctx, S, M, ties, [core.block(port ? 1 : 2), nevm.block(port ? 2 : 4)]); P.look({ dur: 1.6 }); aside(false); M.run(1); ctx.sfx('great'); ctx.glee?.(0.5); await say('g15'); S.unlabel(); quiet(ctx.tween(1.2, k => { for (const l of ties) l.real = 1 - k; }, 'io')); ctx.status('testnet'); quiet(beat(ctx, ties)); await say('g16', 'nova'); ctx.status(null);
  await ctx.quiz({ q: 'q', a: ['q1', 'q2', 'q3'], ok: 0, why: 'why' }); return {};
}

/** the picture of the two upper floors, close: the new one, what is right below, and their names. x, y: another middle. */
function near(S, M, o, x = S.ctx.portrait ? -0.30 : innerHeight < 480 ? -1.0 : -0.65, y = 4.12) { const p = M.position, P = S.board({ at: [p.x + x, (M.ground ?? p.y) + y, p.z], tall: 100, beside: true }); P.look({ dur: 1.5, yaw: -0.12, pitch: 0.12, soft: 0.5, ...o }); return P; }

/** layer 1: the same payment goes to every node, and each of them computes it again */
async function redo(ctx, S, M) {
  const W = M.watch, a = S.where(M.rows.nevm.block(1)).add(V(0, 0, 0.5)), c = new THREE.Color(), m = new THREE.Color(MINT), v = new THREE.Color('#a48bff'); await ctx.wait(1.3);
  for (let r = 0; r < 2; r++) { await Promise.all(W.spots.map(async (_, i) => { await ctx.wait(i * 0.13); const p = S.pearl({ ours: false, r: 0.10 }); p.position.copy(a); await p.fly(W.at(i).add(M.position).add(V(0, 0, 0.2)), { dur: 0.85, arc: 0.25 }); S.g.remove(p); ctx.sfx('tick', { pitch: i * 3 }); await ctx.tween(0.8, (k, t) => { W.set(i, '#' + c.copy(v).lerp(m, t * t).getHexString()); W.halos[i].material.opacity = 0.34 + 0.6 * Math.sin(Math.min(1, t * 1.4) * Math.PI); }, 'lin'); W.set(i, 'mint'); })); await ctx.wait(0.5); }
}

/** a giant block? It swells until everything around it shakes and the nodes give up one after the other, then goes back to its size */
async function swell(ctx, b, rows, W) {
  const y = b.position.y, out = k => { for (let i = 0; i < 3; i++) W.set(i, 'mint', 1 - clamp(k * 1.6 - i * 0.3)); }; ctx.sfx('charge', { d: 0.6 }); await ctx.tween(0.8, k => { b.scale.setScalar(1 + 0.42 * k); b.position.y = y + 0.21 * k * b.size; }, 'back'); ctx.cam.shake(0.10); quiet(ctx.tween(0.9, out, 'lin')); await ctx.tween(0.6, (k, t) => { for (const r of rows) r.position.x = Math.sin(t * 40) * 0.012 * (1 - t); }, 'lin');
  await ctx.wait(1.5); await ctx.tween(0.45, k => { b.scale.setScalar(1.42 - 0.42 * k); b.position.y = y + 0.21 * (1 - k) * b.size; out(1 - k); }, 'io'); ctx.sfx('dock');
}

/** the SYS of the player go down into a block of NEVM and stay there; a ticket for the same amount goes up to the new floor */
async function climb(ctx, S, M, t) {
  const { nevm, zk } = M.rows, port = ctx.portrait, a = nevm.block(port ? 1 : 3), b = zk.block(port ? 3 : 7), p = S.pearl({ r: 0.21 }), A = S.where(a), B = S.where(b); p.position.copy(S.where(M.pearl)); M.pearl.visible = false; t.visible = false; ctx.sfx('pick');
  await p.fly(A.clone().add(V(0, 0.75, 0.25)), { dur: 1.0, arc: 0.5 }); const c = p.position.clone(); await ctx.tween(0.25, k => { p.position.lerpVectors(c, A, k); p.scale.setScalar(1 - 0.4 * k); }, 'in'); p.visible = false; a.show(a.pays, true); ctx.sfx('drop'); quiet(ctx.tween(0.7, k => a.lit(0.5 * Math.sin(k * Math.PI)), 'lin'));
  const from = A.clone().add(V(0, 0.1, 0.8)), to = B.clone().add(V(0.1, 0.60, 0.35)); t.position.copy(from); t.scale.setScalar(0.01); t.visible = true; ctx.sfx('whoosh', { d: 0.4 }); await ctx.tween(1.1, (k, r) => { t.position.lerpVectors(from, to, k); t.scale.setScalar(Math.min(1, r * 2.4)); t.rotation.z = 0.10 * Math.sin(r * Math.PI * 2) * (1 - r); }, 'io'); ctx.sfx('ring', { pitch: 12 }); quiet(ctx.tween(0.7, k => b.lit(0.6 * Math.sin(k * Math.PI)), 'lin'));
}

/** the sheet goes into the block, which keeps its fingerprint; a copy flies to every node */
async function store(ctx, S, data, b, N, w) {
  const a = data.position.clone(), to = b.position.clone(), s = data.scale.x; await ctx.tween(0.4, k => { data.position.lerpVectors(a, to, k); data.scale.setScalar(s * (1 - 0.55 * k)); }, 'in'); data.visible = false; ctx.sfx('dock'); quiet(ctx.tween(0.9, k => b.lit(0.6 * Math.sin(k * Math.PI)), 'lin')); await ctx.tween(0.45, k => { b.card('zk', 9, k); b.u.uNumK.value = clamp(1 - k * 1.6); }, 'back');
  await Promise.all(N.spots.map((_, i) => ctx.wait(i * 0.1).then(async () => { const c = S.add(new Sheet(S, { w, h: w * 0.48 })), p = b.position.clone().add(V(0, 0, b.size * 0.6)), q = N.at(i).add(N.position).add(V(0, 0.1, 0.3)), m = p.clone().lerp(q, 0.5).add(V(0, 0.35, 0.8)), C = new THREE.QuadraticBezierCurve3(p, m, q); ctx.sfx('tick', { pitch: i * 2 }); await ctx.tween(0.75, k => { C.getPoint(k, c.position); c.scale.setScalar(k < 0.75 ? 1 : 1 - (k - 0.75) * 3.4); }, 'io'); c.visible = false; N.set(i, 'blue'); })));
}

/** what is still in preparation is made of dots: they swell three times, with a light that runs down */
async function beat(ctx, ties) { await ctx.wait(1.5); for (let r = 0; r < 3; r++) { ctx.sfx('tick', { pitch: r * 2 }); await ctx.tween(1.1, (k, t) => { for (const l of ties) { l.dots.u.uW.value = 0.062 * (1 + 0.95 * Math.sin(t * Math.PI)); l.dots.pulse(t < 1 ? t : -1); } }, 'lin'); await ctx.wait(0.35); } }

/** two chains hang from the new floor: each one is pulled down to the block that holds it */
async function tieUp(ctx, S, M, ties, to) {
  const off = M.position, R = ties.map((l, i) => { const h = S.add(new Hook(ctx.portrait ? 0.15 : 0.17)), end = l.b; h.position.copy(l.a()).add(off).add(V(0, -0.62, 0.05)); l.b = () => h.position.clone().sub(off); h.end = end; h.visible = false; return h; });
  await ctx.tween(0.6, k => { ties.forEach(l => { l.on = k; }); }, 'out'); R.forEach(h => { h.visible = true; }); ctx.sfx('ring', { pitch: 7 });
  for (const [i, h] of R.entries()) {
    const l = ties[i]; await S.slide(h, { obj: to[i], radius: ctx.portrait ? 62 : 80 }, { ...(i ? {} : { key: 'o7' }), miss: 'e7', keep: !i, tol: 56 }); const a = h.position.clone(), z = h.end().add(off); await ctx.tween(0.2, k => h.position.lerpVectors(a, z, k), 'in'); l.b = h.end; h.visible = false; ctx.sfx('lock'); quiet(ctx.tween(0.7, k => { l.pulse(k); to[i].lit(0.5 * Math.sin(k * Math.PI)); }, 'lin').then(() => l.pulse(-1)));
    const mid = S.add(new THREE.Object3D()); mid.position.copy(l.a()).add(off); mid.position.lerp(z, clamp((mid.position.y - off.y - 4.38) / (mid.position.y - z.y))); mid.r = 0.12; S.tags.push(ctx.tag(mid, ctx.t(i ? 'l3' : 'l2'), { dx: i ? -10 : 40, line: false })); // each word is tied to its own chain, in the space between the two floors: never on the second hook
  }
  ctx.objective(null); R.forEach(h => S.g.remove(h));
}

/** the payments go into the batch in an order that never brings the account below zero */
async function order(ctx, S, lot, pay) {
  S.goal('o3', 'drag'); lot.sums = []; const left = [...pay], T = { obj: S.add(new THREE.Object3D()), radius: ctx.portrait ? 150 : 170 }, was = ctx.onKey; T.obj.position.copy(lot.position); let busy = 0, sel = null; const good = () => left.find(p => lot.sum + p.v >= 0), home = new Map(pay.map(p => [p, p.position.clone()]));
  const G = S.show('slide', [() => S.where(good() || pay[1]), () => lot.above(Math.min(2, lot.next), -0.1)], { trim: [pay[0].r + 0.12, lot.size * 0.25] }), chord = [0, 4, 7];
  await ctx._p(done => {
    const refuse = () => { ctx.mistake('e2'); const a = lot.position.x; quiet(ctx.tween(0.4, (k, t) => { lot.position.x = a + Math.sin(t * Math.PI * 5) * 0.05 * (1 - t); }, 'lin')); };
    const take = p => { left.splice(left.indexOf(p), 1); p.h.off(); const n = lot.next; busy++; quiet((async () => { await lot.take(p, S); lot.sums.push(p.v); ctx.sfx('ring', { pitch: chord[n] }); await lot.count(lot.sum + p.v, S); if (!--busy && !left.length) { ctx.onKey = was; ctx.hint = null; G.off(); T.obj.removeFromParent(); off(); ctx.objective(null); done(); } })()); if (!left.length) G.rest(true); };
    const may = p => lot.sum + p.v >= 0 && !busy;
    for (const p of pay) p.h = ctx.drag(p, { lift: 0, tol: 48, targets: [T], onStart: () => { sel = null; G.rest(true); }, onOver: t => lot.lit(t ? 0.14 : 0), onDrop: t => { G.rest(false); lot.lit(0); if (!t || busy) return false; if (!may(p)) { refuse(); return false; } take(p); return true; } });
    const go = async p => { if (busy || !p) return; for (const q of left) q.h.enabled = false; busy++; const a = home.get(p), ok = lot.sum + p.v >= 0; await ctx.move(p, lot.above(lot.next, 1.0), 0.5); busy--; for (const q of left) q.h.enabled = true; if (ok) take(p); else { refuse(); busy++; await ctx.move(p, a, 0.4, { ease: 'out' }); busy--; } sel = null; };
    const off = ctx.on(dt => { for (const p of left) if (!p.h.dragging && p.h.enabled) p.ball.scale.setScalar(damp(p.ball.scale.x, p.r * (p === sel ? 1.14 : 1), 10, dt)); });
    ctx.onKey = k => { if (ctx.ui.dlg || document.querySelector('#card')) return false; if (k === 'ArrowLeft' || k === 'ArrowRight') { if (busy || !left.length) return true; const i = left.indexOf(sel ?? good()); sel = left[(i + (sel ? (k === 'ArrowRight' ? 1 : left.length - 1) : 0)) % left.length]; ctx.sfx('tick'); return true; } if (k !== ' ' && k !== 'Enter') return false; quiet(go(sel || good())); return true; };
    ctx.hint = () => busy || !left.length ? { wait: true, do: () => {} } : { drag: good().h, to: T, do: () => quiet(go(good())) };
  });
}

/** the first row is pulled down like a curtain; where the finger lets go, one dot is opened */
async function pull(ctx, S, web, code) {
  S.goal('o5', 'swipe'); const was = ctx.onKey, rowAt = r => web.position.clone().add(V(0, -r * web.pitch, 0)), hold = S.add(new THREE.Object3D()), end = S.add(new THREE.Object3D()); hold.position.copy(rowAt(0)); end.position.copy(rowAt(10.4)); let k0 = 0, y0 = 0, on = false, live = true, want = 0, cur = null, ring = null, keyed = false; const step = () => web.pitch * S.px(web.position);
  const G = S.show('slide', [() => rowAt(0), () => rowAt(11)], { delay: 1.2, trim: [web.pitch, 0] }), v = new THREE.Vector3(), scr = (row, i) => { web.at(row, i, v); web.localToWorld(v).project(ctx.app.camera); return [(v.x * 0.5 + 0.5) * innerWidth, (0.5 - v.y * 0.5) * innerHeight]; };
  /** the new dot that is closest to the finger */
  const under = () => { const [ax, ay] = scr(0, 0), [bx] = scr(0, 15), [, cy] = scr(15, 0), p = ctx.pointer; return Math.round(clamp((p.y - ay) / (cy - ay) * 15, 1, Math.max(1, Math.floor(web.k)))) * 16 + Math.round(clamp((p.x - ax) / (bx - ax) * 15, 0, 15)); };
  const off = ctx.on(dt => { if (!live) return; if (keyed && !on) { if (ctx.app.input.keys?.has('ArrowDown') && ring == null) want = Math.min(15, want + dt * 11); if (want >= 15 && ring == null) ring = 8 * 16 + 7; } const k = damp(web.k, want, 18, dt); if (Math.floor(k + 0.02) !== Math.floor(web.k + 0.02)) ctx.sfx('tick', { pitch: Math.floor(k) }); cur = on && web.k >= 1 ? under() : ring; for (let n = 16; n < 256; n++) { const w = n === cur ? 1.42 : 1; if (web.size[n] !== w) web.size[n] = Math.abs(web.size[n] - w) < 0.01 ? w : damp(web.size[n], w, 16, dt); } web.rows(k); });
  const n = await ctx._p(done => {
    const fin = n => { live = false; h.off(); G.off(); off(); ctx.onKey = was; ctx.hint = null; done(n); };
    const h = S._wide({ at: rowAt(0), onDown: e => { if (!e) return; on = true; keyed = false; ring = null; k0 = web.k; y0 = ctx.pointer.y; G.rest(true); ctx.sfx('pick'); }, onMove: () => { if (on) want = clamp(k0 + (ctx.pointer.y - y0) / step(), 0, 15); }, onUp: (e, cancel) => { if (!on) return; on = false; if (cancel || want < 4) { want = 0; G.rest(false); if (!cancel) ctx.toast('e4'); return; } fin(under()); } });
    h.obj = hold; ctx.onKey = k => { if (ctx.ui.dlg || document.querySelector('#card')) return false; const arrows = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -16, ArrowDown: 16 }[k], go = k === ' ' || k === 'Enter'; if (!arrows && !go) return false; keyed = true; G.rest(true); if (ring == null) { want = go ? 15 : k === 'ArrowDown' ? Math.min(15, want + 1) : want; return true; } if (go) { fin(ring); return true; } const q = ring + arrows; if (q >= 16 && q < 256 && (Math.abs(arrows) > 1 || q >> 4 === ring >> 4)) { ring = q; ctx.sfx('tick'); } return true; };
    ctx.hint = { drag: h, to: { obj: end }, do: () => { keyed = true; G.rest(true); want = 15; quiet(ctx.wait(1).then(() => { if (live) fin(9 * 16 + 9); })); } };
  });
  S.g.remove(hold, end); ctx.objective(null); web.size.fill(1); const row = n >> 4, col = n & 15, d = m => Math.hypot((m >> 4) - row, (m & 15) - col), near = [...Array(256).keys()].filter(m => m !== n && d(m) < 1.2);
  // the dot opens: red, with a cross. Then the red runs from it through everything that is false
  quiet(ctx.tween((15 - web.k) * 0.03 + 0.05, (q => k => web.rows(q + (15 - q) * k))(web.k), 'out')); ctx.sfx('bad'); ctx.cam.shake(0.15); await ctx.tween(0.45, k => { web.size[n] = 1.42 + 0.9 * k; for (const m of near) web.size[m] = 1 - 0.4 * k; web.tell(n, clamp(k * 1.6)); web.draw(); web.cross(0, n, clamp(k)); }, 'back');
  await ctx.wait(0.25); ctx.sfx('whoosh', { d: 0.7 }); await ctx.tween(1.0, (k, t) => { for (let m = 0; m < 256; m++) if (m !== n && code.bad[m]) { const q = clamp((t * 21 - d(m)) / 2.4); web.tell(m, q); if (!near.includes(m)) web.size[m] = 1 - 0.16 * q + 0.34 * Math.sin(q * Math.PI); } web.draw(); }, 'lin');
  // the step that lied, caught in the first row
  ctx.sfx('good'); web.liar = code.at; quiet(ctx.tween(0.4, k => { web.beat = k; }, 'io')); const beat = ctx.on((dt, t) => { if (web.liar == null) return beat(); const s = 1 + web.beat * (0.62 + 0.16 * Math.sin(t * 5.2)); web.size[web.liar] = s; web.draw(); web.cross(1, web.liar, web.beat); }); await ctx.wait(0.5);
}

/** the exercise is over: its false dots drop away, and the sixteen honest steps of our batch go into our flower */
async function fold(ctx, S, web, lily) {
  const liar = web.liar, a = web.position.clone(); web.liar = null; web.cross(0, 16, 0); web.cross(1, 0, 0); ctx.sfx('whoosh', { d: 0.5 }); const s0 = [...web.size]; web.drop = new Float32Array(256); const c0 = web.caseK.value;
  await ctx.tween(0.75, (k, t) => { for (let m = 16; m < 256; m++) { const q = clamp(t * 1.8 - ((m * 37) % 16) / 20); web.drop[m] = q * q * 2.2; web.size[m] = s0[m] * (1 - q); } web.size[liar] = s0[liar] + (1 - s0[liar]) * k; web.tell(liar, 1 - k); web.draw(); }, 'lin');
  quiet(S.enter(lily, { dur: 0.6 })); const to = lily.position.clone().sub(a).setY(lily.position.y - a.y + lily.size * 0.5); for (let i = 0; i < 16; i++) quiet(ctx.wait(0.25 + Math.abs(i - 7.5) * 0.04).then(() => ctx.tween(0.55, k => { web.go[i] = [to, k]; web.seen[i] = 1 - 0.7 * k; if (k >= 1) web.seen[i] = 0; web.draw(); }, 'in').then(() => ctx.sfx('tick', { pitch: i })))); await ctx.tween(1.15, k => { web.caseK.value = c0 * clamp(1 - k * 2); }, 'lin'); web.visible = false; ctx.sfx('charge', { d: 0.4 });
}

/** the flowers open in turn, never two at the same time. Ours stays open longer */
function ballet(ctx, L) {
  let t = 3.0, live = true, held = null; const A = { hold(l) { held = l; }, close() { live = false; L.forEach(l => { l.held = false; if (l !== L[1]) l.proof.visible = l.proof.visible && l.k > 0.3; l.open(0); }); } };
  ctx.on(dt => { if (!live || held) return; t = (t + dt) % 8; L[0].open(t > 2.75 && t < 3.75 ? 1 : 0); L[1].open(t < 2.4 || t >= 4 && t < 6.4 ? 1 : 0); L[2].open(t > 6.75 && t < 7.75 ? 1 : 0); }); return A;
}

/** our proof goes to Core: it can be taken only while our flower is open */
async function fetch_(ctx, S, L, core, night) {
  S.goal('o6', 'drag'); const was = ctx.onKey, T = { obj: core, radius: ctx.portrait ? 120 : 150 }, ours = L[1]; let auto = false, live = true, busy = false; const ready = l => l.k > 0.6 && l.want === 1;
  const G = S.show('slide', [() => ours.heart(), () => S.where(core)], { delay: 1.2, trim: [ours.size * 0.45, 0.15] });
  await ctx._p(done => {
    const win = () => { live = false; for (const l of L) { l.h.off(); l.shut.off(); } off(); G.off(); ctx.onKey = was; ctx.hint = null; ctx.objective(null); done(); };
    for (const l of L) {
      l.h = ctx.drag(l.proof, { lift: 0, tol: l === ours ? 66 : 44, targets: [T], onStart: () => { l.held = true; night.hold(l); G.rest(true); }, onOver: t => core.lit(t ? 0.4 : 0), onDrop: t => { core.lit(0); if (t && l === ours) { win(); return true; } if (t) ctx.mistake('e6'); G.rest(false); quiet(ctx.wait(0.4).then(() => { if (live && !l.h.dragging) { l.held = false; night.hold(null); } })); return false; } }); l.h.enabled = false;
      l.shut = ctx.item(l.pad, { tol: l === ours ? 66 : 0, cursor: 'pointer', onDown: () => { if (l === ours && !busy) ctx.toast('e5'); } });
    }
    const carry = async () => { if (busy) return; busy = true; ours.held = true; night.hold(ours); G.rest(true); ours.h.enabled = false; ctx.sfx('pick'); await ctx.move(ours.proof, core.position.clone().add(V(0, 0.55, 0)), 0.8); win(); };
    const off = ctx.on(() => { if (!live) return; for (const l of L) { l.h.enabled = !busy && (l.h.dragging || ready(l)); l.shut.enabled = !l.h.enabled && !busy; } G.rest(!ready(ours) || busy || ours.h.dragging); if (auto && ready(ours)) quiet(carry()); });
    ctx.onKey = k => { if (ctx.ui.dlg || document.querySelector('#card') || k !== ' ' && k !== 'Enter') return false; if (busy) return true; if (ready(ours)) quiet(carry()); else ctx.toast('e5'); return true; };
    ctx.hint = () => ({ ...(ready(ours) && !busy ? { drag: ours.h, to: T } : { wait: true, tap: ours.shut }), do: () => { auto = true; } });
  });
}
/** the spark goes into the block and lights it */
async function sink(ctx, b, p) { const a = p.position.clone(), z = b.position.clone(), s = p.scale.x; await ctx.tween(0.4, k => { p.position.lerpVectors(a, z, k); p.scale.setScalar(s * (1 - 0.5 * k)); }, 'in'); p.visible = false; ctx.sfx('good'); await ctx.tween(0.6, k => b.lit(0.8 * Math.sin(k * Math.PI)), 'lin'); }

export const level = { id: 'genesis', steps: 7, cast: { zelie: { fr: 'Zélie, faiseuse de preuves', en: 'Zélie, maker of proofs', color: '#0a7f68' } }, where, text, landmark, play };
