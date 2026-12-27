// The two gestures that only the Twins have: coins poured into the basin, and pairs of twins dropped in time on the pile.
import { THREE } from '../core/kit.js';
import { clamp } from '../core/noise.js';
import { Pile, Place } from './jumeaux_parts.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z), calm = p => p.catch(() => {});

/** All the coins go into the basin, in any order. Keyboard: arrows choose a coin, Space or Enter lets it fall. */
export async function pour(S, coins, B, { key, wait }) {
  const c = S.ctx; S.goal(key, 'drag'); const left = [...coins], mouth = B.position.clone(), was = c.onKey; let now = left[0], sum = 0, melted = 0, idle = -1, G = null, all = false; const spot = S.add(new THREE.Object3D()); spot.position.copy(mouth).y += 0.1; const T = { obj: spot, radius: Math.max(80, B.r * S.px(mouth) * 1.05) };
  const guide = () => { G?.off(); G = left.length ? S.show('slide', [() => S.where(now), () => S.where(spot)], { delay: 1.2, trim: [now.r + 0.14, 0.12] }) : null; };
  await c._p(done => {
    const melt = async o => { // it falls in flat, rings, and becomes light
      const i = left.indexOf(o); if (i < 0) return; left.splice(i, 1); o.h.off(); G?.rest(true); idle = -1; const a = o.position.clone(); a.x = clamp(a.x, mouth.x - B.r * 0.4, mouth.x + B.r * 0.4); a.y = Math.max(a.y, mouth.y + 0.55); a.z = mouth.z; const s = o.position.clone(), end = V(a.x * 0.5 + mouth.x * 0.5, mouth.y - 0.10, mouth.z); if (left.length) { now = left[0]; guide(); }
      await c.tween(0.22, k => { o.position.lerpVectors(s, a, k); o.spin = 0; }, 'out'); c.sfx('ring', { pitch: o.value === 50 ? 1 : 3 }); await c.tween(0.30, k => { o.position.lerpVectors(a, end, k * k); o.rotation.x = -1.25 * k; }, 'lin'); B.drop(end, 1); c.sfx('drop');
      const from = sum; sum += o.value; let shown = -1; await c.tween(0.55, k => { o.scale.setScalar(Math.max(0.001, 1 - k)); o.position.y = end.y - 0.12 * k; B.glow(0.35 + 0.5 * Math.sin(k * Math.PI) + 0.05 * k); B.fill(0.86 + 0.13 * (from + o.value * k) / 90); const n = Math.round(from + o.value * k); if (n !== shown) { shown = n; if (n % 2 === 0 || k >= 1) B.num(String(n)); } }, 'out'); o.visible = false; if (++melted === coins.length) { off(); c.onKey = was; c.hint = null; G?.off(); done(); } else if (all) c.onKey(' '); else if (left.length) idle = 0;
    };
    const off = c.on(dt => { if (idle >= 0 && !left.some(o => o.h.dragging) && (idle += dt) > 3) { idle = -1; c.toast(wait); } });
    for (const o of left) o.h = c.drag(o, { targets: [T], tol: 60, lift: 0, onStart: () => { now = o; G?.rest(true); }, onDrop: t => { G?.rest(false); if (!t) return false; calm(melt(o)); return true; } });
    c.onKey = k => { if (c.ui.dlg || document.querySelector('#card') || !left.length) return false; if (/^Arrow(Left|Right)$/.test(k)) { now = left.reduce((a, b) => (k === 'ArrowLeft') === (b.position.x < a.position.x) ? b : a); guide(); c.sfx('tick', { pitch: 1 }); return true; } if (k === ' ' || k === 'Enter') { const o = now; if (!left.includes(o) || !o.h.enabled) return true; o.h.enabled = false; calm(c.move(o, mouth.clone().add(V(0, 0.75, 0)), 0.5).then(() => melt(o))); return true; } return false; };
    c.hint = () => ({ drag: now.h, to: T, do: () => { all = true; c.onKey?.(' '); } }); guide();
  }); c.objective(null); spot.removeFromParent();
}

/** Three pairs to lay on the pile, then the last one steps back and another one takes its place. */
export async function pile(ctx, S, blue, twin, { say, key, miss, last }) {
  const port = ctx.portrait, size = blue.size, gap = 0.27, P = S.board({ at: [port ? 1.3 : 0, port ? 4.75 : 4.5, 1], tall: 60, wide: 54 }), rows = i => P([50, i], [70, i]), turn = port ? 0 : -Math.atan(rows(50).x / 25), M = new Pile(S, { size, gap, rise: 0.22, at: rows(74), turn }); S.add(M);
  const first = M.pair(2998, {}, blue, twin), mid = blue.parent && S.link ? S.link.pts[0].clone().lerp(S.link.pts[1], 0.5) : M.at.clone(); S.link?.removeFromParent(); S.link?.dispose(); first.position.copy(mid); blue.number(S.num(2998)); const w0 = blue.tile; first.free = true; first.i = 0; const line = say('j9');
  P.look({ dur: 1.4, pitch: 0.1 }); await ctx.tween(1.2, k => { first.position.lerpVectors(mid, M.at, k); for (const b of [blue, twin]) b.u.uCard.value.w = w0 * Math.max(0, 1 - k * 2); blue.u.uNumK.value = clamp(k * 2 - 1); }, 'io'); first.free = false; M.take(first); twin.pays = 4; for (const i of [0, 1, 2, 3]) calm(ctx.tween(0.45, k => twin.put(i, k), 'lin'));
  await line; S.goal(key, 'tap'); const ghost = S.add(new Place(size, gap, turn)); const reach = P.m(port ? 78 : 150), high = rows(24).y, landing = M.floor(1).y; ghost.position.copy(M.at).setY(landing); let tol = size / 3, near = 0; ctx.on(dt => ghost.parent && ghost.tick(dt, near));
  const slow = ctx.app.reduced ? 1.35 : 1; let G = S.show('tap', [() => V(M.at.x, landing, M.at.z + size)], { delay: 5, every: 3.4 });
  for (let n = 1; n <= 3; n++) {
    const p = M.pair(2998 + n); let t = -0.8, live = true, auto = false, x = 0, vx = 0; ghost.want = 1; await ctx._p(done => {
      const swing = () => -reach * Math.cos(t / (3.2 * slow) * Math.PI * 2), stop = ctx.on(dt => { if (!live) return; t += dt; const q = clamp((t + 0.8) / 0.6), x1 = t < 0 ? -reach : swing(); vx = (x1 - x) / Math.max(dt, 1e-3); x = x1; p.position.set(M.at.x + x, high + (1 - q) * (1 - q) * 1.1 + 0.05 * Math.sin(t * 2.3), M.at.z); M.fade(p, 1 - q); p.rotation.z = p.rotation.z * 0.9 - 0.1 * clamp(vx * 0.02, -0.07, 0.07); near = t > 0 && Math.abs(x) < tol ? 1 : 0; if (auto && t > 0.3 && Math.abs(x) < 0.06) drop(); });
      const drop = async () => {
        if (!live || t < 0.1) return; live = false; const d = Math.abs(x), y0 = p.position.y, x0 = p.position.x, r0 = p.rotation.z; ctx.sfx('whoosh', { d: 0.25 });
        if (d <= tol) { h.off(); near = 1; await ctx.tween(0.27, k => { p.position.y = y0 + (landing - y0) * k * k; p.position.x = x0 + (M.at.x - x0) * Math.min(1, k * 1.15) ** 2; p.rotation.z = r0 * (1 - k); }, 'lin'); p.position.set(M.at.x, landing, M.at.z); ghost.want = 0; ctx.sfx('drop'); ctx.wait(0.07).then(() => ctx.sfx(d < tol * 0.35 ? 'perfect' : 'great', { pitch: n * 2 }), () => {}); ctx.cam.shake(0.12); M.take(p); stop(); near = 0;
          await ctx.tween(0.34, (k, u) => { const s = 1 - 0.05 * Math.sin(u * Math.PI) * (1 - u); p.scale.set(2 - s, s, 1); p.a.lit(0.6 * (1 - k)); p.b.lit(0.6 * (1 - k)); }, 'out'); done(); return; }
        ctx.mistakes += 0.5; await ctx.tween(0.32, k => { p.position.y = y0 + (landing + size * 0.55 - y0) * k; }, 'io'); ctx.sfx('drop'); ctx.toast(miss, { kind: 'bad' }); tol = Math.min(size * 0.62, tol * 1.2); await ctx.tween(0.5, k => { p.position.y = landing + size * 0.55 + (y0 - landing - size * 0.55) * k; }, 'io'); live = true;
      };
      const h = S._wide({ onDown: () => { G.rest(true); calm(drop()); }, at: V(M.at.x, landing, M.at.z) }); ctx.hint = () => live ? { ...(Math.abs(x) < tol * 0.85 && t > 0.1 ? { hold: h, ms: 40 } : { wait: true, tap: h }), do: () => { auto = true; } } : { wait: true };
    }); ctx.hint = null; if (n < 3) { M.goal = n; await ctx.wait(0.25); }
  }
  G.off(); ctx.objective(null); M.goal = 0.5; M.deep = 9;
  // the whole pile, with our pearl at its foot
  const up = M.at.y; const foot = rows(91).y; M.goal = 0; await ctx.tween(0.8, k => { M.at.y = up + (foot - up) * k; }, 'io'); for (const [i, p] of M.pairs.entries()) ctx.wait(i * 0.13).then(() => { ctx.sfx('tick', { pitch: i * 2 }); return ctx.tween(0.5, k => { p.a.lit(0.7 * Math.sin(k * Math.PI)); p.b.lit(0.7 * Math.sin(k * Math.PI)); }, 'lin'); }).catch(() => {}); await ctx.wait(0.75);
  // Core steps back, and so does NEVM, in the same breath
  const told = last(); await ctx.wait(0.9); const old = M.pairs.pop(), place = old.position.clone(); old.free = true; ctx.sfx('close'); await ctx.tween(0.45, k => { old.a.tint('old', k); old.b.tint('old', k); old.link.k(1 - k); }, 'io');
  await ctx.tween(1.0, (k, t) => { for (const [q, d] of [[old.a, 0], [old.b, 0.13]]) { const u = clamp((t - d) / 0.87), e = u * u * (3 - 2 * u); q.position.y = 1.55 * e; q.fade(clamp(u * 1.5 - 0.5)); } }, 'lin'); old.visible = false;
  const next = M.pair(3001, { seed: 88 }); next.free = true; ctx.sfx('whoosh', { d: 0.4 }); await ctx.tween(0.7, k => { next.position.copy(place).y += 1.5 * (1 - k); M.fade(next, 1 - k); }, 'out'); next.free = false; M.take(next); ctx.sfx('lock'); await ctx.tween(0.4, k => { next.a.lit(0.6 * (1 - k)); next.b.lit(0.6 * (1 - k)); }, 'out'); await told;
}
