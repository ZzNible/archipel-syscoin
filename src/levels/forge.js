// Chapter 1. How a payment gets into the chain: it is signed, put in a block, and a huge computation hooks the block on. The same computation can serve Bitcoin and Syscoin.
import { stage } from '../core/stage.js';
import { THREE } from '../core/kit.js';
import { landmark, crew } from './set_forge.js';
import { meet } from './meet.js';
import { text, where } from './forge_text.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z), X = V(1, 0, 0), Z = V(0, 0, 1);

async function play(ctx) {
  const S = stage(ctx), port = ctx.portrait, kiln = ctx.isle.landmark, say = (k, who = 'ferro') => ctx.say(k, { who }); S.steps = 4; S.calm(); ctx.messages({ port: 'low' }); const { ferro } = crew(ctx, { ferro: port ? [-6.4, 0, -1.6, 0.75] : [-5.95, 0, -1.7, 0.7] }); await meet(ctx, S, ferro);

  // 1. the key signs the pearl
  let P = S.board({ at: [0, 2.7, 2], tall: 155, wide: 220 }); const pearl = S.pearl({ r: 0.31 }), home = P([50, 27], [60, 50]), key = S.key({ size: port ? 0.84 : 0.66 }), q0 = new THREE.Quaternion().setFromAxisAngle(Z, port ? Math.PI / 2 : 0), q1 = new THREE.Quaternion(), turn = a => key.quaternion.copy(q0).multiply(q1.setFromAxisAngle(X, a));
  const at = P([50, 77], [38, 50]); key.visible = false; pearl.position.copy(home).add(V(3.4, 0.4, 2.2)); P.look({ dur: 1.7, pitch: port ? -0.035 : 0.06, yaw: port ? -0.05 : 0 }); await pearl.fly(home, { dur: 1.7, arc: 0.5, ease: 'out' });
  key.visible = true; ctx.tween(0.9, k => { key.position.copy(at).y -= 1.5 * (1 - k); turn((k - 1) * Math.PI * 0.5); }, 'out').catch(() => {}); await say('f1');
  await S.slide(key, pearl, { key: 'o1', miss: 'e1' }); turn(0); const touch = home.clone().addScaledVector(port ? V(0, -1, 0) : V(-1, 0, 0), 0.31 + (port ? 0.41 : 0.32)); await ctx.move(key, touch, 0.22, { ease: 'out' });
  await ctx.tween(0.34, k => turn(k * Math.PI / 2), 'io'); ctx.sfx('ring', { pitch: 5 }); await ctx.tween(1.15, k => { pearl.sign(k); pearl.halo.material.opacity = 0.28 + 0.4 * Math.sin(k * Math.PI); }, 'io');
  const away = touch.clone(); await ctx.tween(0.55, k => { key.position.copy(away).y -= 2.6 * k; turn(Math.PI / 2 * (1 - k)); }, 'in'); key.visible = false; await say('f2');

  // 2. the pearl goes into a block, with other payments
  P = S.board({ at: [0, 2.7, 1.2], tall: 104, wide: 124 }); P.look({ dur: 1.3, pitch: port ? 0.07 : 0.12, yaw: port ? -0.12 : 0 }); const b = S.block({ kind: 'clear', n: S.num(2998), pays: 0 }); b.position.copy(P([50, 40], [62, 56])); b.open(1); pearl.fly(P([50, 86], [40, 60]), { dur: 1.2, arc: 0 }).catch(() => {}); b.visible = false; await ctx.wait(0.35); await S.enter(b);
  b.pays = 4; for (const [j, i] of [0, 2, 3].entries()) ctx.wait(j * 0.13).then(() => ctx.tween(0.5, k => b.put(i, k), 'lin')).then(() => ctx.sfx('tick', { pitch: j })).catch(() => {}); await say('f3');
  await S.slide(pearl, b, { key: 'o2', miss: 'e2' }); await ctx.tween(0.42, k => b.open(1 - k), 'in'); ctx.sfx('tick', { pitch: 5 }); await ctx.tween(0.7, k => { b.tint('sys', k); b.clear(1 - k); b.lit(0.3 * Math.sin(k * Math.PI)); }, 'io'); await say('f4', 'nova');

  // 3. one strike hooks it on
  P = S.board({ at: [0, port ? 4.1 : 2.7, 0.6], tall: 72, wide: 92 }); const up = port ? V(0, 0.62, 0) : V(0.4, 0.5, 0), rest = P([50, 59], [75, 66]), A = S.chain({ at: [0, 0, 0], first: port ? 2997 : 2996, count: port ? 1 : 2 }), air = rest.clone().add(up); A.at.copy(rest).addScaledVector(A.dir, -A.step); A.settle(); A.show(1).catch(() => {});
  P.look({ dur: 1.4, pitch: port ? 0.09 : 0.12, yaw: port ? -0.14 : 0 }); await ctx.move(b, air, 1.1); await say(['f5']); const ham = S.hammer({ size: port ? 0.8 : 0.95 }); ham.position.copy(P([46, 12], [75, 14])); ctx.sfx('whoosh', { d: 0.4 }); S.enter(ham).catch(() => {}); await say('f6'); A.wait(1);
  await S.strike(b, { key: 'o3', miss: 'e3', r: 1.32, onMiss: () => ham.strike(b.position.clone().add(V(0, 0.75, 0)), null, { soft: true }).catch(() => {}) });
  await blow(ctx, kiln, ham, b, () => { S.undial().catch(() => {}); return A.hook(b, { slide: false }); }); S.leave(ham).catch(() => {}); await say('f7');

  // 4. Bitcoin computes too: the fingerprint of our next block goes into its block, and one strike serves both chains
  P = S.board({ at: [0, 3.1, 0.6], tall: 63, wide: 78 }); A.ahead(port ? 2 : 3); A.shiftTo(P([26, 68], [75, 75]), 1.2).catch(() => {}); P.look({ dur: 1.3, pitch: port ? 0.09 : 0.12, yaw: port ? -0.12 : 0 });
  const B = S.chain({ kind: 'btc', size: 1.86, gap: 0.4, at: [0, 0, 0], first: 1, count: port ? 1 : 2, numbers: false }); B.at.copy(P([74, 69], [75, 28])); if (!port) B.at.addScaledVector(B.dir, -B.step); B.settle(); await ctx.wait(0.4); await B.show(0.9); S.label(A.blocks.at(-1), 'l1', { side: 'b' }); S.label(B.blocks.at(-1), 'l2', { side: port ? 'b' : 't' }); await say('f8');
  const lift = V(0, 0.42, 0), next = S.block({ n: S.num(2999), pays: 5, seed: 7 }), theirs = S.block({ kind: 'btc', size: 1.86, pays: 5, seed: 3 }); next.position.copy(A.place(A.next)).add(lift); theirs.position.copy(B.place(B.next)).add(lift); S.enter([next, theirs], { gap: 0.14 }).catch(() => {}); A.wait(1); B.wait(1); await say('f9');
  const print = await S.peel(next, { seed: 7, size: port ? 1.16 : 1.2, to: P([26, 8], [92, 70], 0.4) }); await S.slide(print, theirs, { key: 'o4', no: [[next, 'e4'], [A.blocks.at(-1), 'e4']], miss: 'e4' });
  const from = print.position.clone(), s = print.scale.x; await ctx.tween(0.4, k => { print.position.lerpVectors(from, theirs.slot(), k); print.scale.setScalar(s * (1 - 0.55 * k)); theirs.card('sys', 7, Math.max(0, k * 2 - 1)); }, 'io'); print.visible = false; ctx.sfx('good');
  const high = S.hammer({ size: 0.9 }); high.rotation.y = Math.PI; high.position.copy(theirs.position).add(V(0.1, 4.6, 0)); await ctx.tween(0.5, k => high.position.copy(theirs.position).add(V(0.1, 4.6 - (port ? 2.5 : 2.3) * k, 0)), 'out'); await ctx.wait(0.25);
  await blow(ctx, kiln, high, theirs, () => Promise.all([A.hook(next, { slide: false }), B.hook(theirs, { slide: false, sound: 'ring' })])); S.leave(high).catch(() => {}); await say('f10'); S.unlabel();
  await ctx.quiz({ q: 'q', a: ['q1', 'q2', 'q3'], ok: 1, why: 'why' }); return {};
}

/** the hammer falls on a block: a flash in the glass, a short shake, the fire answers, then the block drops */
async function blow(ctx, kiln, ham, b, then) {
  let done; ham.rest = null; const top = b.position.clone().add(V(0, b.body.scale.x / 2, 0)); await ham.strike(top, () => { ctx.sfx('hammer'); ctx.cam.shake(0.3); b.lit(1); kiln.blow?.(1); ctx.glee?.(0.3); done = then(); }, { back: false }); await done;
}

export const level = { id: 'forge', steps: 4, cast: { ferro: { fr: 'Ferro, maître de forge', en: 'Ferro, forge master', color: '#b4552d' } }, where, text, landmark, play };
