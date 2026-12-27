// First move, at the forge: TAP. The needle swings over the dial of the steam hammer, and one good blow mines the block that carries the payment.
import { PAL, block } from '../core/kit.js';
import { damp } from '../core/noise.js';
import { crew } from '../levels/forge_set.js';
import { emitter } from '../levels/_props.js';
import { AN, V3, Hammer, hiss } from '../levels/forge_strike.js';
import { coin } from '../levels/phares.js';
import { parcel } from './parcel.js';

const PI = Math.PI, SWING = 1.2, D2R = PI / 180, SIZE = 1.36, HEART = 0.3, DIM = '#7f8cd2';
/** seconds for one swing and half width of the blue, after each miss. From the third one on, the needle waits under the hammer */
const EASIER = [[2, 26], [2.6, 32], [3.2, 38], [3.2, 40]];

export async function mine(ctx, xp) {
  const { app, cam, ui } = ctx, lm = ctx.isle.landmark, D = lm.dial, port = ctx.portrait; lm.reset(); ctx.offs.push(() => lm.reset()); ctx.messages('low');
  if (port) { lm.gates([-3.5, 0, -3.4, 0.35], [3.5, 0, -3.4, -0.35], 0.72); lm.route([[-3.35, 8.3, 0.6], [-3.5, 9.9, -0.6], [-3.3, 12.5, -3], [-3.6, 17, -7], [-5, 22, -12]], [[3.35, 8.3, 0.6], [3.5, 9.9, -0.6], [3.3, 12.5, -3], [3.6, 17, -7], [5, 22, -12]]); } else lm.route([[-7.1, 6.9, 1.2], [-8.6, 7.7, 0.6], [-11.4, 10, -2], [-14.4, 15, -7], [-13, 21, -13]], [[7.1, 6.9, 1.2], [8.6, 7.7, 0.6], [11.4, 10, -2], [14.4, 15, -7], [13, 21, -13]]);
  lm.cS.fill(5, 0.5); lm.cB.fill(5, 0.5); lm.gS.setOpen(0.3); lm.gB.setOpen(0.3); const H = new Hammer(ctx, lm), C = crew(ctx, { ferro: port ? [-3.05, 0, 3.3, 0.6] : [-5, 0, 3.4, 0.7], mate: null }); H.smith(C.ferro, true); H.heat = 0.2;
  if (app.quality !== 'low') { emitter(ctx, V3(0, 1.6, -8.6), '#ffb14a', { rate: 9, spread: 3.2, v: [0, 2, 0.8], life: 2.2, size: 0.15 }); for (const s of [-1, 1]) emitter(ctx, V3(s * 9.1, 20.4, -11.2), '#ff9a4a', { rate: 5, spread: 0.6, v: [0.5, 2.6, 0], life: 2.4, size: 0.26 }); }
  const B = parcel(SIZE), on = V3(AN.x, AN.top + SIZE / 2, AN.z); B.position.copy(on); B.setColor(DIM); B.setGlow(0.15); ctx.add(B); H.lay(B, SIZE);

  // the needle swings from the first image on, so that everybody understands what it is waiting for
  let ph = -PI / 2, P = EASIER[0][0], misses = 0, busy = true, side = -1, idle = 0, over = false; D.c = D.e = D.help = 0; D.s = EASIER[0][1] * D2R; D.b = D.s * HEART; D.n = -SWING; D.light(1);
  const ang = p => Math.sin(p) * SWING, rest = () => misses > 2 && Math.abs(D.n) < D.b * 0.7;
  ctx.on(dt => { const [p, w] = EASIER[Math.min(3, misses)]; P = damp(P, p, 4, dt); D.s = damp(D.s, w * D2R, 5, dt); D.b = D.s * HEART; if (H.st === 'fall' || H.st === 'hold' || over || (rest() && !busy)) { D.v = 0; return; } ph += PI / P * dt; if (ph > PI * 4) ph -= PI * 2; const o = D.n; D.n = ang(ph); D.v = (D.n - o) / Math.max(dt, 1e-3); if (Math.sign(D.v) !== side) { side = Math.sign(D.v); if (!busy) ctx.sfx('tick', { pitch: side > 0 ? 0 : 2 }); } });
  /** what was under the needle when the finger came down: 2 the heart, 1 the blue, 0 nothing. Screens and fingers are late by a few hundredths of a second */
  const read = () => { let q = 0, a = D.n, best = 9; for (let i = 0; i <= 11; i++) { const x = D.v ? ang(ph - PI / P * 0.005 * i) : D.n, h = Math.abs(x), z = h <= D.b ? 2 : h <= D.s ? 1 : 0; if (z > q || z === q && h < best) { q = z; best = h; a = x; } } return [q, a]; };

  // the dive to the anvil, then the coin falls into the block
  const shot = port ? { at: [0, 5.15, 0], w: 8.5, h: 13.4, yaw: 0, pitch: 0.05 } : { at: [0, 4.75, 0], w: 16, h: 8.6, yaw: 0, pitch: 0.05, fov: 42 }; cam.frame(shot, app.reduced ? 0.8 : 2.6).catch(() => {}); if (!xp.seen) ui.xpTitle(); xp.seen = true; await ctx.wait(app.reduced ? 0.6 : 1.5);
  const c = coin(); c.position.set(port ? 1.5 : 3, 7.2, 4.4); c.scale.setScalar(0.01); ctx.add(c); ctx.sfx('open'); ctx.on(dt => { c.rotation.y += dt * 5; }); await ctx.pop(c, 0.9, 0.35); await ctx.move(c, [AN.x, on.y + 0.1, AN.z + 0.5], 0.62, { hop: 1.3, scale: 0.55 }); c.visible = false; B.sign.visible = true; B.setGlow(0.42); H.qv = -5; ctx.sfx('drop'); ctx.burst(B, PAL.sysLight, 30, { speed: 3.4 }); ctx.pop(B.sign, 1, 0.4).catch(() => {});
  await ctx.wait(0.25); await ctx.say('n1'); xp.goal(ctx, app.touch ? 'o1_touch' : 'o1', 1, 'tap'); ctx.status('mainnet'); D.help = 1; await ctx.wait(0.4); busy = false;

  const hand = ui.ghost('tap'); ctx.offs.push(() => hand.remove()); const spot = () => [innerWidth * (port ? 0.72 : 0.6), innerHeight * (port ? 0.72 : 0.76)];
  ctx.on(dt => { idle += dt; const wait = misses ? 5 : 2.6; if (busy || over || idle < wait) return hand.hide(); const [x, y] = spot(); hand.at(x, y, Math.abs(D.n) < D.s * 0.62 ? 1 : 0); }); // the hand presses at the right moment, again and again
  const q = await ctx._p(done => {
    const strike = () => {
      if (busy || over || ui.dlg || ui.$('#card')) return false; busy = true; idle = 0; D.help = 0; hand.hide(); const [k, a] = read(); D.n = a; D.v = 0; D.mark(a, k); over = k > 0; if (over) xp.goal(ctx, null);
      H.strike({ power: k ? 1.2 + k * 0.7 : 0.6, wind: k ? 0.1 : 0.05, fall: 0.07, hold: 0.07, rise: k ? 0.7 : 0.32, color: k === 2 ? '#ffe9b8' : k ? '#a9c4ff' : '#b8b0c8' }).then(async () => {
        if (k) return done(k); misses++; hiss(ctx, 0.45, 0.06); D.wave('#ff5a4a', 0.25); xp.buzz(8); ctx.act('ferro', 'nod'); ui.unsay(); ctx.toast(misses === 1 ? 'miss' : 'soon'); await ctx.wait(0.3); busy = false;
      }).catch(() => {}); return true;
    };
    app.onEmptyDown = strike; ctx.onKey = key => (key === ' ' || key === 'Enter' || key === 'ArrowDown') && strike();
    ctx.hint = () => busy || over ? { wait: true, then: 'tap' } : Math.abs(D.n) < D.s * 0.8 ? { point: [AN.x, AN.top + 1, AN.z + 1], do: strike, id: 'strike' } : { wait: true, then: 'tap' };
  });
  // mined: the block lights up, and its light runs to one chain, or to both
  ctx.hint = null; app.onEmptyDown = null; ctx.onKey = null; ctx.status(null); ui.unsay(); xp.buzz(q === 2 ? [18, 40, 26] : 18); H.lay(B, SIZE); B.setColor(PAL.sys); B.setGlow(1.25); D.wave(q === 2 ? PAL.btcLight : PAL.sys, 1.3); xp.pop(ctx, q === 2 ? 'twice' : 'mined', 'perfect'); ctx.burst(B, [PAL.sysLight, '#ffffff'], 60, { speed: 6 }); ctx.sfx('star'); ctx.act('ferro', 'joy'); D.light(0.4);
  const at = net => { const s = net === 'sys' ? -1 : 1, p = (net === 'sys' ? lm.cS : lm.cB).dock(); return V3(port ? s * 2.55 : s * 7, port ? 7.05 : p.y - 0.95, p.z + 0.4); }, told = (net, key, cls) => ctx.tag(at(net), ctx.t(key), { cls });
  const send = (net, wait) => ctx.wait(wait).then(() => {
    const s = net === 'sys' ? -1 : 1, ch = net === 'sys' ? lm.cS : lm.cB, col = net === 'sys' ? PAL.sysLight : PAL.btcLight, T = block(net, 1, { logo: false }), a = on.clone(), z = ch.dock(), m = V3((a.x + z.x) / 2 + s * 0.8, Math.max(a.y, z.y) + (port ? 0.6 : 1.4), 2.2), v = V3(0, 0, 0); T.setGlow(1.25); ctx.add(T); ctx.sfx('whoosh', { d: 0.5 }); (net === 'sys' ? lm.gS : lm.gB).setOpen(1.3);
    return ctx.tween(0.62, k => { const u = 1 - k; v.set(u * u * a.x + 2 * u * k * m.x + k * k * z.x, u * u * a.y + 2 * u * k * m.y + k * k * z.y, u * u * a.z + 2 * u * k * m.z + k * k * z.z); T.position.copy(v); T.rotation.z = -s * k * 4; T.scale.setScalar(0.9 - 0.1 * k); ctx.fx.emit(ctx.world(v), col, { v: [0, 0.4, 0], life: 0.5, size: 0.32, k: 1.6 }); }, 'io').then(() => { T.visible = false; ch.push(1); ctx.burst(z, col, 34, { speed: 4 }); ctx.sfx('ring', { pitch: net === 'sys' ? 4 : 7 }); told(net, net === 'sys' ? 'g_sys' : 'g_btc', net); });
  });
  await ctx.wait(0.35); await Promise.all([send('sys', 0), q === 2 ? send('btc', 0.18) : ctx.wait(0.9).then(() => { told('btc', 'g_no', ''); })]); await ctx.wait(0.7);
  await ctx.say('f1', { who: 'ferro' });
  // the block leaves with the boat
  H.on = null; ctx.sfx('whoosh', { d: 0.7 }); ctx.tween(0.7, k => { B.rotation.y = k * 3; }, 'in').catch(() => {}); await ctx.move(B, [port ? 2.6 : 7, port ? 9.6 : 8.6, 7.5], 0.62, { hop: 0.6, ease: 'in', scale: SIZE * 0.8 }); xp.blow = q;
}
