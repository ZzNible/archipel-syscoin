// Chapter 1. The base of everything: a payment is signed, it goes into a block, a computation hooks the block to a chain that everybody keeps. This row is called Core, and the miners of Bitcoin can do its computation too.
import { stage } from '../core/stage.js';
import { THREE } from '../core/kit.js';
import { clamp } from '../core/noise.js';
import { landmark, crew } from './set_forge.js';
import { text, where } from './forge_text.js';
import { again, anvil, bump, Copies, dye, io, out, seg, tale } from './forge_parts.js';
import { welcome } from './staging.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z), X = V(1, 0, 0), Z = V(0, 0, 1), quiet = p => p.catch(() => {});

async function play(ctx) {
  const S = stage(ctx), port = ctx.portrait, kiln = ctx.isle.landmark, say = k => ctx.say(k, { who: 'ferro' }); S.steps = 5; S.calm(); ctx.turn(0.6); const { ferro } = crew(ctx, { ferro: port ? [-6.4, 0, -1.6, 0.75] : [-5.95, 0, -1.7, 0.7] }), corner = S.add(anvil()); corner.position.set(port ? 2.9 : 6.2, 0.02, port ? 2.7 : 2.4); corner.rotation.y = -0.5;

  // 1. the whole machine, still in clear glass. One row slides forward: a book that computers all over the world copy
  const M = S.model({ know: [] }), { core, btc } = M.rows; for (const r of Object.values(M.rows)) r.list.forEach(dye); M.ties.find(l => l.part === 'btc').on = 0; M.run(0.6); let P = M.frame(); welcome(ctx, S, ferro, P, P.shot); let stop = climb(ctx, M); await say('m1'); stop();
  ctx.floor('core'); quiet(M.rest()); quiet(M.pull('core')); quiet(M.glint('core', 1.3)); P.look({ dur: 1.4 }); const w = port ? 1.02 : 1.5, far = S.add(new Copies([-1.5, -0.5, 0.5, 1.5].map(x => [x * w, 0.02, 2.35]), { clear: 1 })), from = () => V(core.place(2).x, core.F.y, core.F.z + core.out);
  let T = tale(ctx, 3.0, t => { far.stand(seg(t, 0.2, 1.0)); for (let j = 0; j < 4; j++) { const k = seg(t, 0.95 + j * 0.24, 1.95 + j * 0.24); far.copy(j, k, from(), core.F.size); far.lamps.set(j, 'blue', seg(t, 1.88 + j * 0.24, 2.10 + j * 0.24)); } }, [0, 1, 2, 3].flatMap(j => [[0.95 + j * 0.24, () => ctx.sfx('whoosh', { d: 0.25 })], [1.9 + j * 0.24, () => ctx.sfx('ring', { pitch: j * 2 })]])); await say('m3'); await T.hurry();

  // 2. one payment comes down from the top board, then the key that signs it
  const pearl = S.pearl({ r: 0.31 }), key = S.key({ size: 0.84 }), q0 = new THREE.Quaternion().setFromAxisAngle(Z, Math.PI / 2), q1 = new THREE.Quaternion(), turn = a => key.quaternion.copy(q0).multiply(q1.setFromAxisAngle(X, a)); key.position.copy(S.where(M.key)); key.scale.setScalar(0.72); pearl.position.copy(S.where(M.pearl)); pearl.scale.setScalar(M.pearl.r / pearl.r); M.pearl.visible = M.key.visible = false;
  P = S.board({ at: [0, 2.9, 1.14], tall: 155, beside: true }); const home = P([50, 27]), at = P([50, 77]); P.look({ dur: 1.7, pitch: 0.06 }); quiet(ctx.wait(0.3).then(() => M.sink(0.95))); quiet(ctx.wait(0.1).then(() => ctx.tween(0.8, k => { far.position.y = -1.4 * k; }, 'in')).then(() => { S.g.remove(far); far.lamps.dispose(); }));
  T = glide(ctx, pearl, [V(0.9, 5.6, 2.4), home], 1.5, 1); quiet(T.end.then(() => { ctx.sfx('star'); S.label(pearl, '', { text: '80 SYS', side: 'r' }); })); await say('f1'); await T.hurry();
  T = glide(ctx, key, [V(-1.9, 4.3, 2.3), at], 1.4, 0.84, k => key.quaternion.slerpQuaternions(ID, q0, io(seg(k, 0.35, 1)))); ctx.sfx('whoosh', { d: 0.6 }); quiet(T.end.then(() => ctx.sfx('ring', { pitch: 9 }))); await say('f1b'); await T.hurry(); turn(0);
  await S.slide(key, pearl, { key: 'o1', miss: 'e1' }); turn(0); const touch = home.clone().addScaledVector(V(0, -1, 0), 0.31 + 0.41); await ctx.move(key, touch, 0.22, { ease: 'out' });
  await ctx.tween(0.34, k => turn(k * Math.PI / 2), 'io'); ctx.sfx('ring', { pitch: 5 }); await ctx.tween(1.0, k => { pearl.sign(k); pearl.halo.material.opacity = 0.28 + 0.4 * bump(k); }, 'io'); ctx.sfx('star'); ctx.glee?.(0.3);
  T = tale(ctx, 1.5, t => { const u = io(seg(t, 0.1, 1.1)); key.position.copy(touch).add(V(-1.5 * bump(u) * 0.8, -0.5 * bump(seg(t, 0, 0.5)) + 5.0 * u * u, 1.0 * bump(u))); turn(Math.PI / 2 * (1 - seg(t, 0, 0.5))); pearl.ball.rotation.y += 0.09 * bump(seg(t, 0.1, 1.5)); pearl.halo.material.opacity = 0.28 + 0.22 * bump(seg(t, 0.2, 1.5)); }, [[0.1, () => ctx.sfx('whoosh', { d: 0.6 })]]); quiet(T.end.then(() => { key.visible = false; })); await say('f2'); await T.hurry(); S.unlabel();
  await ctx.quiz({ q: 'q', a: ['q1', 'q2', 'q3'], ok: 1, why: 'why' }); return {};
}

const ID = new THREE.Quaternion();
/** a thing leaves its place and comes along a soft curve. way: the bend, then the end ; size: its scale when it is there */
function glide(ctx, o, [mid, end], dur, size, more) { const a = o.position.clone(), s = o.scale.x, C = new THREE.QuadraticBezierCurve3(a, mid, end); return tale(ctx, dur, t => { const k = t / dur, e = io(k); C.getPoint(e, o.position); o.scale.setScalar(s + (size - s) * e); more?.(k); }); }

/** the light goes up the model, from the base to the key and the payment on the top board: that is you */
function climb(ctx, M) {
  const L = Object.values(M.rows), H = M.pearl.halo.material, h = H.opacity; let said = -1; return again(ctx, 6.4, 3.4, (t, n) => { L.forEach((r, i) => { const u = t - i * 0.42; for (const b of r.list) if (b.at) b.lit(0.62 * Math.exp(-Math.pow(((r.n - b.at) / r.n * 1.2 - u * 1.5 + 0.2) * 3.4, 2))); if (u > 0.05 && n * 5 + i > said) { said = n * 5 + i; ctx.sfx('ring', { pitch: [0, 4, 7, 12][i] }); } });
    const k = bump(seg(t, 1.9, 3.4)); H.opacity = h + 0.55 * k; M.key.m.emissiveIntensity = 0.9 + 1.6 * k; if (t > 1.95 && n * 5 + 4 > said) { said = n * 5 + 4; ctx.sfx('star'); } }, { delay: 2.7 });
}

export const level = { id: 'forge', steps: 5, cast: { ferro: { fr: 'Ferro, maître de forge', en: 'Ferro, forge master', color: '#b4552d' } }, where, text, landmark, play };
