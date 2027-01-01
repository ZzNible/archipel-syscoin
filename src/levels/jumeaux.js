// Chapter 4. Core pays with coins, NEVM carries accounts and contracts. Each blue block has one violet twin: the two halves always move together, and both are layer 1.
import { stage, Links, Lock } from '../core/stage.js';
import { THREE } from '../core/kit.js';
import { clamp } from '../core/noise.js';
import { drawing } from '../core/stage_base.js';
import { landmark, crew } from './set_jumeaux.js';
import { Coin, Account, Contract, Scope, Pairs, Layer, shackle, yard, rails } from './jumeaux_parts.js';
import { amount, Crowd } from './genesis_parts.js';
import { pour, hang, unhook } from './jumeaux_play.js';
import { welcome, pedestal } from './staging.js';
import { text, where } from './jumeaux_text.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z), quiet = p => p.catch(() => {});
/** the picture of every scene, and the number of the block that keeps our payment */
const TALL = { at: [0, 2.9, 1.2], beside: true }, OURS = 3005;

async function play(ctx) {
  const S = stage(ctx), port = ctx.portrait, towers = ctx.isle.landmark; S.steps = 5; S.calm(); ctx.turn(port ? 0.6 : 0.15);
  const { ida: Ida, noe: Noe } = crew(ctx, { ida: port ? [-6.2, 0, -0.9, 0.75] : [-5.05, 0, -1.5, 0.6], noe: port ? [-4.4, 0, -2.6, 0.6] : [-6.2, 0, -3.3, 0.7] }), corner = S.add(yard()); corner.position.set(port ? -5.1 : 4.3, 0.02, port ? -0.3 : -3.0); corner.rotation.y = port ? 0.3 : -0.5;
  if (port) { const near = corner.clone(); near.position.set(1.50, 0.02, 3.2); near.rotation.y = -0.35; near.scale.setScalar(0.78); S.add(near); } // on a phone, a little of the same yard holds the corner of every picture
  const A = { ctx, S, port, Ida, Noe, ida: k => ctx.say(k, { who: 'ida' }), noe: k => ctx.say(k, { who: 'noe' }), add: o => { S.add(o); ctx.offs.push(() => o.dispose?.()); return o; }, lamps: (a, b) => { towers.light?.(0, a); towers.light?.(1, b); } };
  A.M = S.model({ know: ['btc', 'core', 'sentry'], first: OURS - 1 - (port ? 4 : 6) });
  await arrive(A); await coins(A); await contract(A); await twins(A); await together(A); await whole(A);
  await ctx.quiz({ q: 'q', a: ['q1', 'q2', 'q3'], ok: 1, why: 'why' }); return {};
}

/** one more pair of blocks while nobody looks: Core and NEVM move in the same step */
const advance = M => { for (const r of [M.rows.core, M.rows.nevm]) { r.tick(1); r.shift(); r.tick(0); } };
/** the sheet of glass behind Core and NEVM, with their plates: two halves, one layer. `top` = where its name stands */
function layer(A) {
  const { core, nevm } = A.M.rows, x0 = core.place(core.n - 1).x - core.F.size / 2 - 0.06, x1 = A.M.R + 0.20, y0 = core.F.y - core.F.size / 2 - 0.50, y1 = nevm.F.y + nevm.F.size / 2 + 0.24, L = new Layer(x1 - x0, y1 - y0); L.position.set((x0 + x1) / 2, (y0 + y1) / 2, -0.93); L.top = new THREE.Object3D(); L.top.position.set(-L.position.x, (y1 - y0) / 2, 0); L.add(L.top); A.M.add(L); A.ctx.offs.push(() => L.dispose()); return L;
}
/** the thing leaves its place on the stand, or comes back to it */
const away = b => { b.out = 1; b.visible = false; }, back = b => { b.out = 0; b.visible = true; };
/** "that one": a row that is still in clear glass comes forward, a strong light runs along it (a weak one is not seen by day) and its plate hops twice */
const call = ({ ctx, M }, part) => { const r = M.rows[part], q = M.plates[part]; quiet(M.pull(part, 0.9)); return Promise.all([ctx.tween(1.5, k => { for (const b of r.list) if (b.at !== undefined) b.lit(2.2 * Math.exp(-Math.pow(((r.n - b.at) / r.n * 1.2 - k * 2.5 + 0.6) * 3.4, 2))); }, 'lin').then(() => r.list.forEach(b => b.lit(0))), ctx.wait(0.35).then(() => ctx.tween(0.9, (k, t) => q.scale.setScalar(1 + 0.32 * Math.abs(Math.sin(t * Math.PI * 2))), 'lin'))]); };

// 1. where we are: Core works, and above it a row in clear glass has as many blocks
async function arrive(A) {
  const { ctx, S, M, Ida, ida } = A, { core, nevm } = M.rows, P = M.frame(); A.lamps(1, 0.12); ctx.floor('core'); const wait = welcome(ctx, S, Ida, P, P.shot, { yaw: A.port ? 0.35 : -0.42 }), told = ida('m1');
  // payments drop into the block that is being filled, it takes its colour, and the two rows move on in the same step
  A.ready = (async () => {
    const b = core.block(0), to = S.where(b), h = core.F.size; b.show(0, false); await ctx.wait(wait + 1.0); quiet(ctx.tween(0.35, k => b.open(k), 'out'));
    await Promise.all([0, 1, 2, 3].map(async i => { const p = S.pearl({ ours: false, r: 0.105 }); p.position.copy(to).add(V(1.7 + 0.3 * (i % 2), 0.5 + 0.35 * i, 1.5)); p.visible = false; await ctx.wait(i * 0.18); p.visible = true; await p.fly(to.clone().add(V(0, h * 0.72, 0)), { dur: 0.6, arc: 0.45 }); p.visible = false; ctx.sfx('tick', { pitch: i * 2 }); await ctx.tween(0.38, k => b.put(i, k), 'lin'); }));
    b.pays = 4; await ctx.tween(0.2, k => b.open(1 - k), 'in'); await ctx.tween(1.0, k => { core.tick(k); nevm.tick(k); }, 'lin'); core.shift(); nevm.shift(); ctx.sfx('lock');
  })(); quiet(A.ready); await told;
  // the row above comes forward like a drawer: that one. Then it goes back, and the lens goes down to Core
  let on = true; M.look({ on: 'nevm', dur: 1.5 }); quiet((async () => { await ctx.wait(0.35); if (!on) return; quiet(call(A, 'nevm')); await ctx.wait(2.3); if (!on) return; quiet(M.pull(null)); M.look({ on: 'core', dur: 1.5 }); await ctx.wait(0.7); await M.glint('core'); })()); await ida('m2'); on = false; if (nevm.out > 0) quiet(M.pull(null));
}

// 2. on Core, money is made of coins: they are spent whole, new ones are made
async function coins(A) {
  const { ctx, S, M, ida, add } = A, { core } = M.rows, told = ida('j1'); await A.ready; const seed = core.block(0), P = S.board(TALL), size = P.m(92), top = P([50, 22.5]);
  const list = [['50', 0.48, 24, 3], ['40', 0.42, 76, 1]].map(([n, r, x, i]) => { const c = add(new Coin(n, r)); c.value = +n; c.from = core.block(i); c.home = P([x, 48]); c.visible = false; return c; }), sway = ctx.on((dt, t) => list.forEach((c, i) => { c.disc.rotation.y = 0.16 * Math.sin(t * 1.1 + i * 2) + (c.spin || 0); c.disc.rotation.x = -0.08; }));
  const B = S.basin({ r: 1.2, fill: 0.86, digits: 1.5 }), low = P([50, 76]), foot = S.add(pedestal(low.y - 0.504, 0.47)); B.visible = foot.visible = false; B.glass.castShadow = false; const raise = k => { B.position.copy(low).y -= 2.2 * (1 - k); foot.position.copy(B.position).y -= 0.50; };
  M.look({ on: 'core', dur: 1.2 }); const big = S.block({ kind: 'sys', size, n: S.num(OURS), pays: 3, clear: true, seed: 5 }); big.visible = false;
  // the two coins rest in older blocks, where they were received. They come out, and the block that is being filled comes with them
  await Promise.all(list.map(async (c, i) => { const a = S.where(c.from); await ctx.wait(0.25 + i * 0.3); c.visible = true; ctx.sfx('ring', { pitch: i * 4 }); quiet(ctx.tween(0.7, k => c.from.lit(0.7 * Math.sin(k * Math.PI)), 'lin')); await ctx.tween(0.55, k => { c.position.copy(a).add(V(0, 0, 0.1 + 0.75 * k)); c.scale.setScalar(0.12 + 0.34 * k); c.spin = (1 - k) * -Math.PI; }, 'out'); }));
  big.position.copy(S.where(seed)); big.scale.setScalar(core.F.size / size); big.visible = true; away(seed); P.look({ dur: 1.7 }); quiet(ctx.wait(0.25).then(() => M.sink(0.95))); quiet(ctx.wait(0.75).then(() => { B.visible = foot.visible = true; ctx.sfx('open'); return ctx.tween(0.95, k => { raise(k); B.glow(0.35 * k); }, 'out'); }).then(() => B.num('0')));
  await Promise.all([ctx.move(big, top, 1.4, { scale: 1 }).then(() => ctx.tween(0.35, k => big.open(k), 'out')), ...list.map((c, i) => { const a = c.position.clone(), m = a.clone().lerp(c.home, 0.5).add(V(0, 0.4, 0.5)), q = new THREE.QuadraticBezierCurve3(a, m, c.home); return ctx.tween(1.35, k => { q.getPoint(k, c.position); c.scale.setScalar(0.46 + 0.54 * k); c.spin = (i ? -1 : 1) * Math.PI * 2 * k; }, 'io').then(() => { c.spin = 0; }); })]); await told;
  await pour(S, list, B, { key: 'o1', wait: 'e1' }); sway();
  // the light turns, and our payment is born out of it, with the change and a crumb
  const pearl = amount(S.pearl({ r: 0.31 }), '80'), mouth = B.position.clone().add(V(0, 0.05, 0)), at = P([50, 47]); pearl.visible = false; ctx.sfx('charge', { d: 0.9 }); await ctx.tween(0.75, k => { B.swirl(k); B.glow(0.45 + 0.55 * k); }, 'io'); pearl.position.copy(mouth); pearl.visible = true; B.num(''); B.drop(mouth, 1); ctx.sfx('star');
  quiet(ctx.tween(0.5, k => pearl.scale.setScalar(Math.max(0.001, k)), 'back')); await ctx.tween(0.9, k => { pearl.position.lerpVectors(mouth, at, k); B.glow(1 - 0.5 * k); }, 'out'); quiet(ctx.tween(1.4, k => B.swirl(1 - k), 'io'));
  const change = add(new Coin(ctx.lang === 'fr' ? '9,99' : '9.99', 0.34)), crumb = add(new Coin('', 0.115)); crumb.disc.scale.z = 0.17; crumb.visible = false; const out = async (o, to, dur, spin) => { o.position.copy(mouth); o.visible = true; B.drop(mouth, 0.6); const m = mouth.clone().lerp(to, 0.5).setY(Math.max(mouth.y, to.y) + 0.25), q = new THREE.QuadraticBezierCurve3(mouth, m, to); await ctx.tween(dur, (k, t) => { q.getPoint(k, o.position); o.scale.setScalar(Math.min(1, 0.15 + t * 2)); if (spin) o.disc.rotation.y = (1 - k) * Math.PI * 2; }, 'out'); };
  const said = ida('j3'); await out(change, P([82, 50]), 0.7, true); ctx.sfx('ring', { pitch: 4 }); S.label(change, 'l1', { side: 'b' }); const life = ctx.on((dt, t) => { change.disc.rotation.y = 0.16 * Math.sin(t * 1.1); crumb.disc.rotation.y = 0.5 * Math.sin(t * 1.6); }); await out(crumb, P([18, 50]), 0.65); ctx.sfx('tick', { pitch: 6 }); S.label(crumb, 'l2', { side: 'b' }); await said;
  // the payment and its fee go into the block of Core, which closes
  S.unlabel(); quiet(pearl.into(big, { dur: 0.45 }).then(async () => { crumb.visible = false; await ctx.tween(0.25, k => big.open(1 - k), 'in'); ctx.sfx('lock'); await ctx.tween(0.4, k => { big.clear(1 - k); big.lit(0.5 * Math.sin(k * Math.PI)); }, 'io'); })); { const a = crumb.position.clone(), z = big.position.clone().add(V(0, size * 0.6, 0)); quiet(ctx.wait(0.15).then(() => ctx.tween(0.45, k => crumb.position.lerpVectors(a, z, k).add(V(0, 0.5 * Math.sin(k * Math.PI), 0.2)), 'io'))); }
  await ctx.wait(0.55); A.leave = () => { life(); quiet(S.leave([change])); quiet(ctx.tween(0.75, k => { raise(1 - 1.1 * k); B.glow(0.5 * (1 - k)); big.position.copy(top).y += 2.6 * k; }, 'in').then(() => { B.visible = foot.visible = big.visible = false; back(seed); seed.show(5, true); advance(M); })); };
}

// 3. on NEVM, a program keeps the money of a purchase, and money is a number in an account
async function contract(A) {
  const { ctx, S, port, M, Noe, noe, add } = A, { nevm } = M.rows; let P = S.board(TALL); A.lamps(0.12, 1); A.leave?.(); const pair = { position: Noe.position.clone().lerp(A.Ida.position, 0.10), emote: e => Noe.emote?.(e) }, wait = 0.7 + welcome(ctx, S, port ? Noe : pair, P, { beside: true }, { yaw: port ? 0.2 : -0.45, go: 1.05, stay: 0.45 }); // on a wide screen Ida stands in the picture too: whole, next to him. His face stays out from under the words
  const scope = add(new Scope(1.4)), Q = add(new Contract(S, 320)), rest = P([50, 66]); scope.position.copy(P([50, 40])); scope.visible = false; Q.position.copy(rest); Q.scale.setScalar(1.25); Q.visible = false;
  // four friends have paid, one place is empty
  const said = noe('n1'), R = 0.163, friends = [0, 1, 2, 3].map(i => { const p = S.pearl({ ours: false, r: R * 1.25 }); p.visible = false; return p; }), gap = S.thread([...Array(25).keys()].map(i => { const a = i / 24 * Math.PI * 2; return Q.spot(4).add(V(Math.cos(a) * 0.2, Math.sin(a) * 0.2, 0.05)); }), { color: '#8b6ff0', width: 0.045, dots: 0.11, tail: 0, head: 0 }); gap.k(0);
  const come = (async () => {
    await ctx.wait(Math.max(0, wait - 0.1)); quiet(S.enter(scope, { dur: 0.7 })); ctx.sfx('open'); await ctx.wait(0.55); const tip = S.add(new THREE.Object3D()); tip.position.copy(P([68, 7])); tip.r = 0.1; S.label(tip, null, { text: '400 SYS', side: 'r', cls: 'num' });
    await Promise.all(friends.map(async (p, i) => { const to = Q.spot(i), s = i < 2 ? -1 : 1; await ctx.wait(0.5 + i * 0.2); p.visible = true; p.position.copy(to).add(V(s * 2.4, 0.5, 0.6)); await p.fly(to, { dur: 0.8, arc: 0.5, ease: 'out' }); ctx.sfx('tick', { pitch: i * 2 }); })); await ctx.tween(0.4, k => gap.k(k), 'out');
  })(); quiet(come); await said;
  // the contract comes up behind them and takes them in its dishes
  const told = noe('n2'); await come; S.unlabel(); Q.visible = true; Q.run(3.2); ctx.sfx('dock'); await ctx.tween(0.85, k => { Q.position.copy(rest).y -= 1.9 * (1 - k); Q.lit(0.5 * (1 - k)); }, 'out'); for (const p of friends) Q.attach(p); quiet(ctx.tween(0.4, k => gap.k(1 - k))); quiet(ctx.wait(1.2).then(() => Q.run(1))); await told;
  // it lives in the row above Core
  const tell = noe('n3'), i = port ? 1 : 2, host = nevm.block(i), from = Q.position.clone(); ctx.floor('nevm'); quiet(S.leave(scope)); quiet(M.rise(1.0)); M.look({ on: 'nevm', dur: 1.7 }); await ctx.wait(0.25); const dock = S.where(host).setY(nevm.F.y).add(V(0, 0, nevm.F.size / 2 + 0.10)); await ctx.tween(1.2, k => { Q.position.lerpVectors(from, dock, k); Q.scale.setScalar(1.25 - 0.89 * k); }, 'io'); ctx.sfx('lock'); quiet(M.glint('nevm', 1.2)); quiet(ctx.wait(0.2).then(() => { ctx.sfx('ring', { pitch: 4 }); return M.reveal('nevm'); })); await tell;

  // 4. the number of an account, a contract that has 320
  const mine = add(new Account(S, 100)), pay = S.pearl({ r: 0.206 }), seat = P([19.5, 64]), told2 = noe('j4'); P = S.board(TALL); mine.scale.setScalar(0.86); mine.visible = pay.visible = false; P.look({ dur: 1.6 }); quiet(ctx.wait(0.2).then(() => M.sink(0.9))); quiet(ctx.move(Q, P([68, 64]), 1.3, { scale: 0.88 })); scope.scale.setScalar(1.3 / 1.4); scope.position.copy(P([68, 42.5]));
  const set = (async () => { await ctx.wait(0.7); quiet(S.enter(scope, { dur: 0.6 })); mine.visible = pay.visible = true; ctx.sfx('tick', { pitch: 3 }); await ctx.tween(0.75, k => { mine.position.copy(seat).y -= 1.6 * (1 - k); mine.lit(0.6 * (1 - k)); mine.gold(k); pay.position.copy(mine.spot()); }, 'out'); S.label(mine, 'l3', { side: 'b', r: mine.size * 0.43 }); S.label(Q, 'l4', { side: 'b', r: Q.size * 0.46 }); })(); quiet(set); await told2; await set;
  await S.pick([mine, Q], { key: 'o2', ok: 0, no: 'e2', delay: 1.6 });
  const y0 = seat.y, a = pay.position.clone(), z = Q.spot(4), m = a.clone().lerp(z, 0.5).setY(a.y + 2.1).setZ(a.z + 0.5), way = new THREE.QuadraticBezierCurve3(a, m, z); ctx.sfx('whoosh', { d: 0.7 }); quiet(ctx.tween(0.3, (k, t) => { mine.position.y = y0 - 0.08 * Math.sin(t * Math.PI); }, 'lin'));
  let n = 0; const roll = (o, u, v, dur) => ctx.tween(dur, k => { o.set(u + (v - u) * k); const q = Math.floor(k * 6); if (q > n) { n = q; ctx.sfx('tick', { pitch: q }); } }, 'io'); quiet(roll(mine, 100, 20, 0.9)); await ctx.tween(1.05, k => { way.getPoint(k, pay.position); pay.scale.setScalar(1 - (1 - R * 0.92 / 0.206) * k); mine.gold(1 - k); Q.gold(k * k); }, 'io');
  Q.attach(pay); n = 0; ctx.sfx('dock'); await roll(Q, 320, 400, 0.55); Q.lit(0.7); quiet(ctx.tween(0.8, k => Q.lit(0.7 * (1 - k)), 'out')); ctx.sfx('great'); S.unlabel();
  // the rule plays by itself: all of it goes to the telescope, which becomes real from its foot to its glass
  const last = noe('j5'); Q.run(4.5); await ctx.wait(0.35); const foot = scope.position.clone(), H = 1.34 * 1.3; let done = 0;
  await Promise.all([...friends, pay].map(async (p, i) => { await ctx.wait(0.30 * i); S.g.attach(p); const g = p.ours ? 1 : 0, b = foot.clone().add(V(i % 2 ? 0.14 : -0.14, H * (0.1 + 0.18 * i), 0.55)); if (g) quiet(ctx.tween(0.4, k => Q.gold(1 - k))); await p.fly(b, { dur: 0.7, arc: 0.35 }); const s = p.scale.x; ctx.sfx('ring', { pitch: [0, 2, 4, 7, 12][i] }); quiet(ctx.tween(0.3, k => p.scale.setScalar(Math.max(0.001, s * (1 - k))), 'in').then(() => { p.visible = false; })); const u = i / 5; quiet(ctx.tween(0.45, k => { done = Math.max(done, u + k / 5); scope.real(done); Q.set(Math.round((400 - 400 * done) / 80 * 4) * 20); }, 'io')); }));
  await ctx.wait(0.45); Q.set(0); Q.run(0.6); ctx.sfx('star'); await last; A.Q = Q; A.leave = () => { S.unlabel(); quiet(S.leave([mine, Q], { gap: 0.05 })); const a = scope.position.clone(), s = scope.scale.x; ctx.sfx('whoosh', { d: 0.5 }); quiet(ctx.tween(0.8, k => { scope.position.copy(a).add(V(2.6 * k * k, 3.4 * k, -3 * k)); scope.scale.setScalar(Math.max(0.001, s * (1 - k * 0.8))); scope.rotation.z = -0.35 * k; }, 'in').then(() => { scope.visible = false; })); };
}

// 5. each blue block carries the fingerprint of one violet block
async function twins(A) {
  const { ctx, S, M, ida, noe } = A, { core, nevm } = M.rows, told = ida('j7'); A.lamps(1, 1); A.leave?.(); if (core.block(1).n !== S.num(OURS)) { advance(M); } nevm.block(1).show(4, true); quiet(M.rise(1.0)); M.look({ on: 'nevm', dur: 1.5 });
  const ready = (async () => {
    // the pair on the stand: the tie between the two lights up
    await ctx.wait(0.95); const tie = M.ties.filter(l => l.part === 'nevm')[1], a = core.block(1), v = [1, 2, 3].map(i => nevm.block(i)); ctx.sfx('ring', { pitch: 5 }); await ctx.tween(0.65, k => { tie.pulse(k); a.lit(0.6 * Math.sin(k * Math.PI)); v[0].lit(0.6 * Math.sin(k * Math.PI)); }, 'lin'); tie.pulse(-1);
    // they come forward, and three violet ones are mixed
    const P = A.P = S.board(TALL), size = P.m(118), s = 92 / 118, code = drawing(0, 3, 6), draws = [code, drawing(0, 3, 2), drawing(0, 7, 6)], order = [[1, 0, 2], [2, 1, 0], [1, 2, 0]][Math.floor(Math.random() * 3)]; P.look({ dur: 1.6 }); quiet(ctx.wait(0.35).then(() => M.sink(0.9)));
    const blue = A.blue = S.block({ kind: 'sys', size, pays: 5, ours: true, seed: 5, n: S.num(OURS) }), three = [0, 1, 2].map(i => { const b = S.block({ kind: 'nevm', size, pays: 0, seed: 40 + i }); b.at_ = order[i]; stamp(b, draws[i], 0.39, 0); b.u.uCard.value.w = 0; b.r = size * s / 2; return b; }); stamp(blue, code); blue.u.uCard.value.w = 0; A.twin = three[0]; A.three = [0, 1, 2].map(p => three.find(b => b.at_ === p));
    const fly = (b, seed, to, scale, wait, dur) => { const p = S.where(seed), f = core.F.size / size, q = new THREE.QuadraticBezierCurve3(p, p.clone().lerp(to, 0.5).add(V(0, 0.2, 1.1)), to); b.position.copy(p); b.scale.setScalar(f); away(seed); return ctx.wait(wait).then(() => ctx.tween(dur, k => { q.getPoint(k, b.position); b.scale.setScalar(f + (scale - f) * k); }, 'io')); };
    await Promise.all([fly(blue, a, P([50, 76]), 1, 0, 1.15), ...three.map((b, i) => { b.clear(1); quiet(ctx.wait(0.1).then(() => ctx.tween(0.7, k => b.clear(1 - k), 'io'))); return fly(b, v[i], P([[15, 50, 85][b.at_], 29]), s, 0.05 + i * 0.08, 1.1).then(() => ctx.sfx('tick', { pitch: i * 2 })); })]);
    ctx.sfx('ring', { pitch: 3 }); quiet(ctx.tween(0.2, k => { blue.u.uNumK.value = 1 - k; }, 'lin')); await ctx.tween(0.4, k => { blue.u.uCard.value.w = blue.tile * k; for (const b of three) b.u.uCard.value.w = b.tile * k; }, 'back'); [a, ...v].forEach(back);
  })(); quiet(ready); await told; await ready;
  const { three, twin, blue } = A, good = three.indexOf(twin); await S.pick(three, { key: 'o3', ok: good, no: 'e3', onNo: i => { const b = three[i], ink = b.u.uCardC.value, v = ink.clone(), r = new THREE.Color('#e0283f'); quiet(ctx.tween(1.1, (k, t) => ink.copy(v).lerp(r, Math.min(1, Math.sin(t * Math.PI) * 2.2)), 'lin')); } });
  await match(A, three.filter(b => b !== twin));

  // one round of work and one lock for both: the block of Bitcoin under them is struck, its light runs up through the blue one into the violet one
  const P = A.P, said = noe('j8'), work = A.work = S.block({ kind: 'btc', size: P.m(80), pays: 4, seed: 9 }), root = A.root = S.add(new Links({ size: blue.size * 0.8, color: '#ffb066', cut: () => [work, blue] })), low = P([50, 91]), seat = k => { work.position.copy(low).y -= 0.9 * (1 - k); work.fade(1 - k); root.set([work.position, blue.position]); root.k(k); }; seat(0);
  A.seated = ctx.tween(0.55, seat, 'out'); quiet((async () => {
    await A.seated; ctx.sfx('charge', { d: 0.4 }); await ctx.tween(0.42, k => work.lit(0.45 * k), 'in'); ctx.sfx('hammer'); ctx.cam.shake(0.22); ctx.burst(work.position.clone().add(V(0, 0, work.size / 2)), '#ffb066', 26, { speed: 2.4, size: 0.2, life: 0.7, up: 1.2 }); quiet(ctx.tween(0.8, k => work.lit(1 - k), 'out')); await ctx.tween(0.32, k => root.pulse(k), 'lin'); root.pulse(-1); ctx.sfx('good');
    quiet(ctx.tween(0.7, k => blue.lit(1 - k), 'out')); await ctx.wait(0.08); quiet(ctx.tween(0.35, k => A.link.pulse(k), 'lin').then(() => A.link.pulse(-1))); await ctx.wait(0.24); await ctx.tween(0.8, k => twin.lit(1 - k), 'out');
    const L = blue.ring = new Lock(blue.size); blue.add(L); L.set(0); ctx.sfx('charge', { d: 0.5 }); await ctx.tween(0.7, k => L.set(k), 'io'); ctx.sfx('lock'); quiet(ctx.tween(0.35, k => L.clip(k), 'back')); await ctx.tween(0.45, k => blue.mint(k), 'io'); quiet(ctx.tween(0.4, k => A.link.pulse(k), 'lin').then(() => A.link.pulse(-1))); await ctx.tween(0.55, k => twin.mint(k), 'io');
  })()); await said;
}
/** a tile with a drawing stands in a block: w = its width, y = its height, in parts of the block */
const stamp = (b, q, w = 0.23, y = 0.14) => { b.card(b.kind, q); b.u.uCard.value.set(0, y, -0.10, w); b.u.uCardC.value.set('#6b46e5'); b.print = q; b.tile = w; return b; };
/** the right violet block comes above the blue one; its drawing covers the drawing of the blue one: they are the same */
async function match(A, others) {
  const { ctx, S, P, blue, twin } = A; quiet(ctx.tween(0.45, k => others.forEach(b => b.fade(k)), 'io')); ctx.sfx('good'); const a0 = blue.position.clone(), b0 = twin.position.clone(), s0 = twin.scale.x, a1 = P([50, 62]), b1 = P([50, 30.4]), w0 = twin.tile, way = new THREE.QuadraticBezierCurve3(b0, b1.clone().lerp(b0, 0.5).add(V(0, 0, 0.5)), b1);
  await ctx.tween(0.95, k => { blue.position.lerpVectors(a0, a1, k); way.getPoint(k, twin.position); twin.scale.setScalar(s0 + (1 - s0) * k); twin.lit(0.35 * Math.sin(k * Math.PI)); const c = twin.u.uCard.value; c.w = w0 + (blue.tile - w0) * k; c.y = 0.14 * k; }, 'io');
  const eye = ctx.stage.worldToLocal(ctx.app.camera.position.clone()), before = b => { const p = V(0, 0.14 * b.size, 0.05 * b.size).add(b.position), k = 0.57 * b.size / p.distanceTo(eye); return [p.lerp(eye, k), k]; }, [pa] = before(twin), [pb, near] = before(blue), print = S.print({ kind: 'nevm', seed: twin.print, size: blue.size * blue.tile * 1.96 * (1 - near) }), // in front of a tile for the eye of the player: the two drawings fall exactly on each other
    q = new THREE.QuadraticBezierCurve3(pa, pa.clone().lerp(pb, 0.5).add(V(0.35, 0, 0.35)), pb); print.position.copy(pa); ctx.sfx('pick');
  await ctx.tween(0.25, k => print.scale.setScalar(Math.max(0.01, k)), 'back'); await ctx.tween(0.7, k => q.getPoint(k, print.position), 'io'); ctx.sfx('perfect'); ctx.cam.shake(0.08); await ctx.tween(0.6, k => { print.glow(Math.sin(k * Math.PI)); const s = 1 + 0.10 * Math.sin(k * Math.PI); print.scale.setScalar(s); blue.lit(0.6 * (1 - k)); twin.lit(0.6 * (1 - k)); }, 'out');
  const link = A.link = S.add(shackle(blue, twin)); link.go(0); quiet(ctx.tween(0.4, k => link.go(k), 'out')); quiet(ctx.tween(0.35, k => { for (let i = 0; i < 4; i++) twin.put(i, clamp(k * 1.6 - i * 0.15)); }, 'lin')); await ctx.tween(0.3, k => print.scale.setScalar(Math.max(0.01, 1 - k)), 'in'); print.visible = false; twin.show(4, true); twin.lit(0); ctx.sfx('lock');
}

// 6. the chain grows by pairs, and steps back by pairs
async function together(A) {
  const { ctx, S, ida, noe, blue, twin } = A, P = S.board(TALL), size = P.m(80), gap = P.m(22), at = P([16, 75.5]), chain = A.chain = S.add(new Pairs(S, { size, gap, step: P.m(117), at, left: 0 })), mid = blue.position.clone().lerp(twin.position, 0.5), grow = blue.size / size;
  const bench = S.add(rails({ x0: P([-3, 0]).x, x1: P([103, 0]).x, y: at.y + chain.half(0) - size / 2, z: at.z, w: size * 0.30 })); bench.position.y = -3; const told = ida('j9'); A.link.removeFromParent(); A.link.dispose(); const first = chain.pair(OURS, {}, blue, twin); first.free = true; blue.number(S.num(OURS)); blue.u.uNumK.value = 0; const w0 = [blue.u.uCard.value.w, twin.u.uCard.value.w];
  const set = (async () => { quiet(A.seated.then(() => ctx.tween(0.45, k => { A.root.k(1 - k); A.work.fade(k); A.work.position.y -= 0.03 * k; }, 'in')).then(() => { A.work.visible = false; })); quiet(ctx.tween(1.0, k => { bench.position.y = -3 * (1 - k); }, 'out')); await ctx.tween(1.15, k => { first.position.lerpVectors(mid, at, k); first.scale.setScalar(grow + (1 - grow) * k); [blue, twin].forEach((b, i) => { b.u.uCard.value.w = w0[i] * clamp(1 - k * 2); }); blue.u.uNumK.value = clamp(k * 2 - 1); }, 'io'); chain.take(first); ctx.sfx('dock'); })(); quiet(set); await told; await set;
  await hang(ctx, S, chain, { key: 'o4', miss: 'e4', make: i => chain.pair(OURS + 1 + i), high: P.m(203), reach: P.m(78) }); chain.goal = 0; chain.pairs.forEach((p, i) => quiet(ctx.wait(0.25 + i * 0.13).then(() => { ctx.sfx('tick', { pitch: i * 2 }); return ctx.tween(0.5, k => { p.a.lit(0.7 * Math.sin(k * Math.PI)); p.b.lit(0.7 * Math.sin(k * Math.PI)); }, 'lin'); })));
  await noe('j10'); const { gone } = await unhook(ctx, S, chain, { key: 'o5', no: 'e5' }); quiet(gone);
  await ctx.wait(0.5); const said = ida('j11'); await gone; await ctx.wait(0.35); const next = chain.pair(OURS + 2, { seed: 88 }), to = chain.place(2), a = to.clone().add(V(1.3, 0.25, 0.5)); next.free = true; ctx.sfx('whoosh', { d: 0.4 }); await ctx.tween(0.75, k => { next.position.lerpVectors(a, to, k); chain.fade(next, 1 - k); }, 'out'); chain.take(next); ctx.sfx('lock'); quiet(ctx.tween(0.45, k => { next.a.lit(0.6 * (1 - k)); next.b.lit(0.6 * (1 - k)); }, 'out')); quiet(ctx.tween(0.9, k => chain.lines.forEach(l => l.pulse(k)), 'lin').then(() => chain.lines.forEach(l => l.pulse(-1)))); await said; A.bench = bench;
}

// 7. back to the model: the pairs come home, the row above takes its colour, and layer 1 is whole
async function whole(A) {
  const { ctx, S, port, M, ida, noe, chain, bench } = A, { core, nevm } = M.rows; advance(M); advance(M); const home = [3, 2, 1].map(i => [core.block(i), nevm.block(i)]); core.block(3).show(5, true); nevm.block(3).show(4, true); home.flat().forEach(away);
  const told = ida('m3'); ctx.floor('l1'); quiet(M.rise(1.1)); M.look({ on: 'nevm', dur: 1.6 }); quiet(ctx.tween(0.7, k => { bench.position.y = -3.4 * k; }, 'in').then(() => { bench.visible = false; })); quiet(ctx.tween(0.5, k => chain.lines.forEach(l => l.k(1 - k)), 'in'));
  const land = chain.pairs.slice(-3).map((p, i) => { p.free = true; S.g.attach(p.a); S.g.attach(p.b); p.link.visible = false; return Promise.all([p.a, p.b].map(async (b, j) => { const to = home[i][j], r = j ? nevm : core, a = b.position.clone(), s = b.scale.x, e = r.F.size / b.size; await ctx.wait(0.75 + i * 0.25); await ctx.tween(1.1, k => { const z = S.where(to); if (M.position.y < 0) z.y -= M.position.y; b.position.lerpVectors(a, z, k).add(V(0, 0, 0.6 * Math.sin(k * Math.PI))); b.scale.setScalar(s + (e - s) * k); }, 'io'); b.visible = false; back(to); r.lay(); if (!j) ctx.sfx('tick', { pitch: i * 2 }); })); });
  // the violet row takes its colour, and one sheet of glass opens behind the two rows: they are one layer
  await ctx.wait(1.35); const sheet = layer(A); await Promise.all([M.learn('nevm', 1.5), ctx.wait(0.35).then(() => ctx.tween(1.35, k => sheet.go(k), 'sine')), ctx.wait(1.15).then(() => S.label(sheet.top, 'l5', { side: 't', r: 0.01 })), ...land]); ctx.sfx('great'); ctx.glee?.(0.5); quiet(M.glint('core', 1.2)); quiet(M.glint('nevm', 1.2)); await told;
  // each lantern looks at it in turn: at once for a coin, slowly for a program
  const check = async gap => { for (const j of [0, 2, 3, 1]) { const m = M.watch.halos[j].material, o = 0.34; ctx.sfx('tick', { pitch: j * 2 }); quiet(ctx.tween(0.7, (k, t) => { m.opacity = o + 0.6 * Math.sin(t * Math.PI); }, 'lin')); await ctx.wait(gap); } };
  // two halves, two trades: coins below, programs above
  const coin = A.add(new Coin('50', 0.40)), Q = A.Q || A.add(new Contract(S, 0)), i = port ? 1 : 2, front = (r, y) => S.where(r.block(i)).add(V(0, y, r.F.size / 2 + 0.12)); coin.scale.setScalar(0.66); Q.scale.setScalar(0.36); coin.visible = Q.visible = false;
  const why = noe('m3b'), here = []; let open = true; quiet((async () => {
    await ctx.wait(0.9); if (!open) return; coin.position.copy(front(core, -0.14)); here.push(coin); quiet(S.enter(coin)); ctx.sfx('ring', { pitch: 2 }); await ctx.wait(0.35); quiet(M.glint('core')); await check(0.07);
    await ctx.wait(0.9); if (!open) return; Q.position.copy(front(nevm, -0.05)); Q.run(4); here.push(Q); quiet(S.enter(Q)); ctx.sfx('dock'); await ctx.wait(0.4); quiet(M.glint('nevm')); if (open) await check(0.38);
  })()); await why; open = false; S.unlabel(); quiet(S.leave(here)); quiet(ctx.tween(0.6, k => sheet.k(1 - k), 'io'));
  // and if everybody comes at the same time?
  const full = nevm.block(0), crowd = S.add(new Crowd(S, full, { walls: [[-9, M.R, 3.10, 4.03, -0.73, 0.13], [-9, M.R, 1.90, 2.81, -0.09, 0.77], [-9, M.R, 0.25, 1.27, -0.17, 0.85], [-M.R - 0.6, M.R + 0.6, 0, 0.30, -1.6, 1.10]] })), ask = noe('m4'); M.look({ dur: 1.7 }); quiet(ctx.tween(0.4, k => full.open(k), 'out').then(() => ctx.tween(4.5, k => crowd.to(Math.ceil(k * crowd.n)), 'lin')));
  quiet(ctx.wait(1.2).then(() => check(0.35)).then(() => ctx.wait(0.4)).then(() => call(A, 'zk'))); await ask; // the row above them comes forward: the answer is there
}

export const level = { id: 'jumeaux', steps: 5, cast: { ida: { fr: 'Ida, qui veille sur Core', en: 'Ida, keeper of Core', color: '#2a55c8' }, noe: { fr: 'Noé, qui veille sur NEVM', en: 'Noé, keeper of NEVM', color: '#7a49e0' } }, where, text, landmark, play };
