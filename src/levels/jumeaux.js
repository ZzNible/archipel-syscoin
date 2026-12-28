// Chapter 4. Two halves, one chain: Core pays with coins, NEVM pays with a number, and each blue block goes with exactly one violet block.
import { stage } from '../core/stage.js';
import { THREE } from '../core/kit.js';
import { drawing } from '../core/stage_base.js';
import { landmark, crew } from './set_jumeaux.js';
import { Coin, Account, shackle } from './jumeaux_parts.js';
import { pour, pile } from './jumeaux_play.js';
import { meet } from './meet.js';
import { text, where } from './jumeaux_text.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z), calm = p => p.catch(() => {});

async function play(ctx) {
  const S = stage(ctx), port = ctx.portrait, towers = ctx.isle.landmark; S.steps = 4; S.calm(); const { ida: Ida, noe: Noe } = crew(ctx, { ida: [-5.75, 0, -1.0, 0.7], noe: [-4.05, 0, -3.2, 0.55] }); const add = o => { S.add(o); ctx.offs.push(() => o.dispose?.()); return o; };
  const ida = k => ctx.say(k, { who: 'ida' }), noe = k => ctx.say(k, { who: 'noe' });
  // the same camera for the first three pictures ; on a wide screen the lesson is to the right of the eye, so each thing turns a little towards it
  const shot = { dur: 1.4, pitch: 0.13 }, low1 = { dur: 1.4, pitch: port ? 0.045 : 0.13 }, view = () => S.board({ at: [0, 2.8, 1.3], tall: 100, wide: 112 }), face = (o, x = o.position.x) => { o.rotation.y = port ? 0 : -Math.atan(x / 12.2); return o; };

  await meet(ctx, S, Ida, { yaw: port ? 0.3 : 0.4 });
  // 1. on Core, money is made of coins: they are spent whole, new ones are made
  let P = view(); towers.light?.(0, 1); towers.light?.(1, 0.12); const pearl = S.pearl({ r: 0.31 }).sign(1), home = P([50, 34], [68, 32]);
  pearl.position.copy(home).add(V(-3.2, 1.4, 1.6)); S.board({ at: port ? [0, 3.35, 1.3] : [1.5, 3.3, 1.3], tall: 150, wide: 150 }).look({ dur: 1.7, pitch: port ? 0.02 : 0.08 }); await pearl.fly(home, { dur: 1.6, arc: 0.4, ease: 'out' }); await ida('j1');
  const coins = [['50', 0.48, [28, 17], [47, 30]], ['40', 0.42, [72, 17], [89, 30]]].map(([n, r, a, b]) => { const c = add(new Coin(n, r)); c.value = +n; c.home = P(a, b); c.visible = false; return c; }), sway = ctx.on((dt, t) => coins.forEach((c, i) => { c.disc.rotation.y = 0.16 * Math.sin(t * 1.1 + i * 2) + (c.spin || 0); c.disc.rotation.x = -0.08; }));
  const B = S.basin({ r: port ? 1.2 : 1.22, fill: 0.86, digits: 1.5 }), low = P([50, 74], [68, 76]); B.visible = false; B.glass.castShadow = false; face(B, low.x);
  P.look({ ...shot, dur: 1.3 }); const back = (async () => { // time goes backwards: the pearl opens into the two coins it was made of
    ctx.sfx('whoosh', { d: 0.5 }); await ctx.tween(0.42, k => { pearl.ball.scale.set(0.31 * (1 + 0.55 * k), 0.31 * (1 - 0.42 * k), 0.31); pearl.halo.material.opacity = 0.28 + 0.5 * k; }, 'io');
    await Promise.all(coins.map((c, i) => { c.visible = true; const m = home.clone().lerp(c.home, 0.5).add(V(0, 0.5, 0.2)), q = new THREE.QuadraticBezierCurve3(home, m, c.home); return ctx.tween(0.95, k => { q.getPoint(k, c.position); c.scale.setScalar(0.2 + 0.8 * Math.min(1, k * 1.3)); c.spin = (1 - k) * Math.PI * (i ? -2 : 2); }, 'out'); }).concat(ctx.tween(0.34, k => { pearl.scale.setScalar(Math.max(0.001, 1 - k)); }, 'in').then(() => { pearl.visible = false; }))); ctx.sfx('ring', { pitch: 2 });
    B.visible = true; ctx.sfx('open'); await ctx.tween(0.9, k => { B.position.copy(low).y -= 1.9 * (1 - k); B.glow(0.35 * k); }, 'out'); B.num('0'); })();
  await Promise.all([ida('j2'), back]);
  await pour(S, coins, B, { key: 'o1', wait: 'e1' }); sway();
  // the light turns, and our payment is born out of it, with the change and a crumb
  ctx.sfx('charge', { d: 0.9 }); await ctx.tween(0.75, k => { B.swirl(k); B.glow(0.45 + 0.55 * k); }, 'io'); const mouth = B.position.clone().add(V(0, 0.05, 0)), top = P([50, 27], [68, 26]); pearl.position.copy(mouth); pearl.ball.scale.setScalar(0.31); pearl.visible = true; B.num(''); B.drop(mouth, 1); ctx.sfx('star');
  calm(ctx.tween(0.5, k => pearl.scale.setScalar(Math.max(0.001, k)), 'back')); await ctx.tween(0.95, k => { pearl.position.lerpVectors(mouth, top, k); B.glow(1 - 0.5 * k); }, 'out'); calm(ctx.tween(1.4, k => B.swirl(1 - k), 'io'));
  const change = add(new Coin(ctx.lang === 'fr' ? '9,99' : '9.99', 0.34)), crumb = add(new Coin('', 0.115)), cAt = P([80, 34], [88, 34]), fAt = P([20, 34], [48, 34]); crumb.disc.scale.z = 0.17; crumb.visible = false; const out = async (o, to, dur, spin) => { o.position.copy(mouth); o.visible = true; B.drop(mouth, 0.6); const m = mouth.clone().lerp(to, 0.5).setY(Math.max(mouth.y, to.y) + 0.25), q = new THREE.QuadraticBezierCurve3(mouth, m, to); await ctx.tween(dur, (k, t) => { q.getPoint(k, o.position); o.scale.setScalar(Math.min(1, 0.15 + t * 2)); if (spin) o.disc.rotation.y = (1 - k) * Math.PI * 2; }, 'out'); };
  await out(change, cAt, 0.75, true); ctx.sfx('ring', { pitch: 4 }); S.label(change, 'l1', { side: 'b' }); const life = ctx.on((dt, t) => { change.disc.rotation.y = 0.16 * Math.sin(t * 1.1); crumb.disc.rotation.y = 0.5 * Math.sin(t * 1.6); });
  const told = ida('j3'); await out(crumb, fAt, 0.7); ctx.sfx('tick', { pitch: 6 }); S.label(crumb, 'l2', { side: 'b' }); await told; S.unlabel();

  // 2. on NEVM, money is a number in an account
  P = view(); towers.light?.(0, 0.12); towers.light?.(1, 1); const away = B.position.clone(); calm(ctx.tween(0.6, k => { B.position.copy(away).y -= 2.6 * k; B.glow(0.5 * (1 - k)); }, 'in').then(() => { B.visible = false; life(); })); S.leave([change, crumb]);
  await meet(ctx, S, Noe, { yaw: port ? 0.2 : 0.3, dur: 1.1, hold: 0.35 });
  const mine = add(new Account(S, 100)), hers = add(new Account(S, 0)); const big = port ? 1 : 1.24; mine.position.copy(P([25, 41], [55, 50])); hers.position.copy(P([75, 41], [87, 50])); for (const a of [mine, hers]) face(a).scale.setScalar(big); mine.visible = hers.visible = false; const rest = mine.spot(); P.look(low1); const wire = S.thread([[0, 0, 0], [1, 0, 0]], { color: '#9b80ff', width: 0.05 }), hang = () => { const y = mine.position.y + mine.dish.y * big, z = mine.position.z, w = mine.w * big * 0.5 - 0.02; wire.set([[mine.position.x + w, y, z], [hers.position.x - w, y, z]]); }; hang(); wire.k(0);
  const said = noe('j4'); await ctx.wait(0.3); const rise = o => { const y = o.position.y; o.visible = true; ctx.sfx('tick', { pitch: o === mine ? 2 : 4 }); return ctx.tween(0.7, k => { o.position.y = y - 1.1 * (1 - k); o.scale.setScalar(big * (0.7 + 0.3 * k)); o.lit(1 - k); }, 'out'); };
  pearl.halo.material.depthTest = false; const p1 = rise(mine); calm(pearl.fly(rest, { dur: 1.1, arc: 0.2 })); calm(ctx.tween(1.1, k => { pearl.ball.scale.setScalar(0.31 - (0.31 - 0.24 * big) * k); mine.gold(k * k); })); await ctx.wait(0.16); await Promise.all([p1, rise(hers)]); S.label(mine, 'l3', { side: 'b', r: mine.size * big / 2 }); S.label(hers, 'l4', { side: 'b', r: hers.size * big / 2 }); ctx.tween(0.6, k => { wire.k(1); wire.go(k); }, 'out').catch(() => {}); await said; await noe('j5');
  await S.pick([mine, hers], { key: 'o2', ok: 0, no: 'e2', delay: 1.6 });
  const y0 = mine.position.y, from = pearl.position.clone(), to = hers.spot(); await ctx.tween(0.2, (k, t) => { mine.position.y = y0 - 0.09 * Math.sin(t * Math.PI); mine.lit(Math.sin(t * Math.PI)); }, 'lin'); ctx.sfx('whoosh', { d: 0.8 }); let last = 0; wire.pulse(0);
  await ctx.tween(1.7, k => { const u = Math.min(1, k * 1.06); pearl.position.lerpVectors(from, to, u); pearl.position.z = from.z + 0.30 * Math.min(1, Math.sin(u * Math.PI) * 2.2); pearl.ball.rotation.z = -u * 5; const n = Math.floor(8 * k); mine.set(100 - 80 * k).gold(1 - u); hers.set(80 * k).gold(u); wire.pulse(u); if (n > last) { last = n; ctx.sfx('tick', { pitch: n }); } }, 'io');
  mine.set(20); hers.set(80); wire.pulse(-1); ctx.sfx('good'); await ctx.tween(0.5, k => hers.lit(Math.sin(k * Math.PI)), 'lin'); await noe('j6'); S.unlabel();

  // 3. each blue block carries the fingerprint of one violet block
  P = view(); towers.light?.(0, 1); const size = 1.3, small = port ? 0.72 : 0.8, code = drawing(0, 3, 6), fakes = [drawing(0, 3, 2), drawing(0, 7, 6)], stamp = (b, q, w = 0.23, y = 0.14) => { b.card('nevm', q); b.u.uCard.value.set(0, y, -0.10, w); b.print = q; b.tile = w; return b; };
  calm(ctx.tween(0.45, k => { for (const o of [mine, hers]) { o.scale.setScalar(big * (1 - 0.35 * k)); o.position.y = y0 - 1.6 * k; o.lit(0); } wire.k(1 - k); }, 'in').then(() => { mine.visible = hers.visible = false; })); const blue = S.block({ kind: 'sys', size, pays: 4, seed: 4 }), bAt = P([50, 23], [49, 46]); face(blue, bAt.x); stamp(blue, code); blue.u.uCard.value.w = 0; P.look(low1);
  blue.put(1, 0); blue.visible = false; const hold = bAt.clone().add(V(0, 1.45, 0.2)); calm(ctx.tween(0.9, k => pearl.ball.scale.setScalar(0.24 * big - (0.24 * big - 0.195) * k))); const jump = pearl.fly(hold, { dur: 1.0, arc: 0.2 }); await ctx.wait(0.35); blue.visible = true; await Promise.all([jump, ctx.tween(0.8, k => { blue.position.copy(bAt).y += 2.2 * (1 - k); blue.fade(1 - k); }, 'out')]);
  await pearl.into(blue, { dur: 0.3 }); blue.pays = 4; const talk = ida('j7'); await ctx.tween(0.45, k => { blue.u.uCard.value.w = blue.tile * k; blue.lit(0.4 * (1 - k)); }, 'back'); ctx.sfx('ring', { pitch: 3 });
  const order = [code, ...fakes].map(q => [Math.random(), q]).sort((a, b) => a[0] - b[0]).map(q => q[1]), three = order.map((q, i) => { const b = stamp(S.block({ kind: 'nevm', size, pays: 0 }), q, 0.39, 0); b.scale.setScalar(small); b.position.copy(P([[17, 50, 83][i], 77], [[66, 80, 94][i], 46])); face(b); b.home = b.position.clone(); b.r = size * small / 2; b.visible = false; return b; }), good = order.indexOf(code);
  await Promise.all(three.map(async (b, i) => { await ctx.wait(i * 0.12); b.visible = true; ctx.sfx('tick', { pitch: i + 1 }); await ctx.tween(0.55, k => { b.position.copy(b.home).y -= 1.2 * (1 - k); b.fade(1 - k); }, 'out'); })); await talk;
  await S.pick(three, { key: 'o3', ok: good, no: 'e3', onNo: i => { const b = three[i], ink = b.u.uCardC.value, v = ink.clone(), r = new THREE.Color('#e0283f'); calm(ctx.tween(1.1, (k, t) => ink.copy(v).lerp(r, Math.min(1, Math.sin(t * Math.PI) * 2.2)), 'lin')); } }); const twin = three[good];
  await twins(ctx, S, blue, twin, three.filter(b => b !== twin), P, port); await noe('j8');

  // 4. twins go up together, and step back together
  await pile(ctx, S, blue, twin, { say: ida, key: 'o4', miss: 'e4', last: () => noe('j10') });
  await ctx.quiz({ q: 'q', a: ['q1', 'q2', 'q3'], ok: 1, why: 'why' }); return {};
}

/** the right violet block comes next to the blue one; its drawing covers the drawing of the blue one: they are the same */
async function twins(ctx, S, blue, twin, others, P, port) {
  calm(ctx.tween(0.5, k => others.forEach(b => b.fade(k)), 'io')); ctx.sfx('good'); const gap = 0.27, half = (blue.size + gap) / 2, mid = P([50, 44], [70, 48]), a0 = blue.position.clone(), b0 = twin.position.clone(), s0 = twin.scale.x, a1 = mid.clone().add(V(-half, 0, 0)), b1 = mid.clone().add(V(half, 0, 0)), way = new THREE.QuadraticBezierCurve3(b0, b1.clone().lerp(b0, 0.4).add(V(port ? 0.5 : 0, 0, 0.5)), b1), w0 = twin.tile, ry = [blue, twin].map(b => b.rotation.y), y1 = port ? 0 : -Math.atan(mid.x / 12.2);
  await ctx.tween(1.0, k => { blue.position.lerpVectors(a0, a1, k); way.getPoint(k, twin.position); twin.scale.setScalar(s0 + (1 - s0) * k); twin.lit(0.35 * Math.sin(k * Math.PI)); const c = twin.u.uCard.value; c.w = w0 + (blue.tile - w0) * k; c.y = 0.14 * k; [blue, twin].forEach((b, i) => { b.rotation.y = ry[i] + (y1 - ry[i]) * k; }); }, 'io');
  const eye = ctx.stage.worldToLocal(ctx.app.camera.position.clone()), before = b => { const p = V(0, 0.14 * b.size, 0.05 * b.size).applyAxisAngle(V(0, 1, 0), y1).add(b.position), k = 0.57 * b.size / p.distanceTo(eye); return [p.lerp(eye, k), k]; }, [pa] = before(twin), [pb, near] = before(blue), print = S.print({ kind: 'nevm', seed: twin.print, size: blue.size * blue.tile * 1.96 * (1 - near) }), // in front of a tile for the eye of the player: the two drawings fall exactly on each other
     m = pa.clone().lerp(pb, 0.5).add(V(0, 0.45, 0.3)), q = new THREE.QuadraticBezierCurve3(pa, m, pb); print.position.copy(pa); print.rotation.y = y1; ctx.sfx('pick');
  await ctx.tween(0.25, k => print.scale.setScalar(Math.max(0.01, k)), 'back'); await ctx.tween(0.65, k => q.getPoint(k, print.position), 'io'); ctx.sfx('perfect'); ctx.cam.shake(0.08); await ctx.tween(0.6, k => { print.glow(Math.sin(k * Math.PI)); const s = 1 + 0.10 * Math.sin(k * Math.PI); print.scale.setScalar(s); blue.lit(0.6 * (1 - k)); twin.lit(0.6 * (1 - k)); }, 'out');
  const link = S.link = S.add(shackle(blue, twin)); link.go(0); calm(ctx.tween(0.4, k => link.go(k), 'out')); await ctx.tween(0.3, k => print.scale.setScalar(Math.max(0.01, 1 - k)), 'in'); print.visible = false;
}

export const level = { id: 'jumeaux', steps: 4, cast: { ida: { fr: 'Ida, qui veille sur Core', en: 'Ida, keeper of Core', color: '#2a55c8' }, noe: { fr: 'Noé, qui veille sur NEVM', en: 'Noé, keeper of NEVM', color: '#7a49e0' } }, where, text, landmark, play };
