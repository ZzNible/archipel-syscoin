// Second move, at the watch post: HOLD. The light of the lamp passes over the lanterns; three groups that sign, and the block is locked.
import { V3 } from './post.js';

export async function lock(ctx, xp, W) {
  const { app, ui, env } = ctx; env.target = 0.86; ctx.status('mainnet'); await W.open();
  // the chain has moved on in the meantime: the lock comes five blocks later
  const five = ctx.tag(W.tipAt(3), ctx.t('five'), { cls: 'sys' }); five.show(false); for (let i = 0; i < 5; i++) { W.grow().catch(() => {}); if (i === 1) five.show(true); await ctx.wait(app.test ? 0.05 : 0.2); }
  ctx.on(() => { W.tipAt(3.2, five.pos).y -= W.size * 0.82; }); await ctx.wait(0.75); await ctx.say('v1', { who: 'vega' }); five.remove();

  let lit = 0, goal = null, idle = 0, still = 0, auto = false, sealed = false, all = false; const H = W.hand, hand = ui.ghost(); ctx.offs.push(() => hand.remove());
  Object.assign(W.on, {
    light(L, F) { idle = 0; ctx.sfx('ring', { pitch: Math.min(12, F.lit * 2 + lit * 3) }); xp.buzz(8); },
    group(f, n) { lit = n; idle = 0; ctx.sfx('good'); xp.buzz(16); W.vega.emote(n === 3 ? 'joy' : 'nod'); if (n < 3) xp.goal(ctx, 'o2', 2, 'drag', { n }); else if (n === 3) { xp.goal(ctx, 'o2b', 2, 'drag'); W.tell('here', W.overSky, null, 'btc'); } },
    seal(four) { sealed = true; all = four; },
  });
  W.live = true; xp.goal(ctx, 'o2', 2, 'drag', { n: 0 });

  /** the nearest lantern that still counts, the group already begun first; then the block */
  const aim = () => { let x = W.P.sky[0] * W.w, y = W.P.sky[1] * W.h; if (!W.ready) { if (!goal || goal.lit || W.groups[goal.f].done) { const far = L => Math.hypot(L.sx - W.ax, L.sy - W.ay) / W.R - W.groups[L.f].lit * 3; goal = W.L.filter(L => !L.lit && !W.groups[L.f].done).sort((a, b) => far(a) - far(b))[0]; } if (goal) [x, y] = W.aimAt(goal); } return [x, y]; };
  ctx.hint = () => { if (!W.live || sealed) return { wait: true }; const [x, y] = aim(); return { move: true, point: W.under(x, y), do: () => { H.x = x; H.y = y; } }; };
  // nobody gets stuck: the hand shows the move, then the light goes there by itself
  let px = app.input.ptr.x, py = app.input.ptr.y, g = null, gt = 0;
  ctx.on(dt => {
    if (!W.live || sealed) return hand.hide(); const p = app.input.ptr, moved = p.x !== px || p.y !== py || H.keys; px = p.x; py = p.y; idle += dt; still = moved ? 0 : still + dt; if (moved) auto = false; if (idle > 16 && still > 1.2) auto = true;
    if (auto) { const [x, y] = aim(), k = 1 - Math.exp(-2.6 * dt); H.x += (x - H.x) * k; H.y += (y - H.y) * k; return hand.hide(); }
    if (still < (lit || idle > 6 ? 2.4 : 1.6) && !(idle > 7 && !p.down)) { g = null; return hand.hide(); }
    if (!g || gt > 1.7) { const [x, y] = aim(); g = [W.ax, W.ay, x, y]; gt = 0; } gt += dt; const k = Math.min(1, Math.max(0, (gt - 0.25) / 0.95)), e = k * k * (3 - 2 * k), up = app.touch && H.off < 5 ? H.lift : H.off; hand.at(g[0] + (g[2] - g[0]) * e, g[1] + (g[3] - g[1]) * e + up, gt > 0.15 && gt < 1.4 ? 1 : 0);
  });
  await ctx.until(() => sealed); W.live = false; ctx.hint = null; hand.remove(); W.tell(null); xp.goal(ctx, null); ui.unsay(); ctx.status(null); xp.buzz([20, 40, 30]);
  W.close3(all); xp.pop(ctx, 'locked', 'perfect'); ctx.sfx('star'); await ctx.wait(1.5); await ctx.say('v2', { who: 'vega' });
}
export { V3 };
