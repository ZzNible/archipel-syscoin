// Second move, among the lighthouses: HOLD. Three groups of Sentries agree one after the other, the ring closes, and the light runs down to our payment.
import { clamp } from '../core/noise.js';
import { hold } from '../levels/phares.js';
import { Shaft } from './props.js';
import { V, go } from './guard.js';

export async function lock(ctx, xp, G) {
  const { S, A, T, port, flat, low, size } = G, calm = ctx.app.reduced; G.look(calm ? 0.8 : 1.9, true);
  // our block leaves the boat and stands first. The others follow, and time goes by
  await ctx.wait(calm ? 0.3 : 0.7); xp.bow(false); go(G.add(0, { dur: 0.9, from: port ? [0.6, 2.4, 9] : [4, 3, 12] })); go(G.raise()); await ctx.wait(1.0);
  const say = ctx.tag(port ? V(0, low ? 8.92 : 9.15, 0) : V(0, flat ? 5.35 : 10.9, 0), ctx.t('five'), { cls: 'big', line: false }); for (let j = 1; j < 5; j++) { go(G.add(j)); await ctx.wait(0.3); } await ctx.wait(0.7); await ctx.say('b1', { who: 'vega' }); say.remove(); if (flat || port) G.look(0.9);

  // left, right, left: each light brings its ray to the last block
  const b = A.blocks.at(-1), order = port ? [0, 3, 1] : [2, 1, 3], rays = order.map(i => { const e = G.eye(i), r = new Shaft(e, b.position.clone().add(port ? V(Math.sign(e.x) * size * 0.80, size * 0.05, 0) : V(clamp(e.x * 0.06, -1, 1) * size * 0.5, -size * 0.50, 0)), port ? { r0: 0.05, r1: 0.13 } : { r0: 0.07, r1: 0.22 }); S.add(r); ctx.offs.push(() => r.dispose()); return r; }); let n = 0;
  const off = xp.helped(ctx); await hold(S, b, { key: 'o2', miss: 'more', time: 2.6, delay: 2.4, onTick(k) {
    const u = Math.min(2.9999, k * 3), i = Math.floor(u), f = u - i; for (let j = 0; j <= i; j++) { const q = j < i ? 1 : f; if (q > 0.02 && !rays[j].on) { rays[j].on = true; rays[j].k(1); T[order[j]].set(1); ctx.sfx('lamp', { pitch: j }); xp.buzz(8); } rays[j].go(Math.min(1, q * 1.15)); }
    const done = k >= 1 ? 3 : i; if (done > n) { n = done; ctx.sfx('ring', { pitch: n * 2 }); go(ctx.tween(0.35, q => b.lit(0.14 * n + 0.45 * (1 - q)), 'out')); }
  } }); off();
  xp.buzz([20, 40, 30]); await G.lock(rays); if (flat || port) G.look(1.0, true); await ctx.say('b2', { who: 'vega' });
}
