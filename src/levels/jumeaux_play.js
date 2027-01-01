// The gestures that only the Twins have: coins poured into the basin, pairs of twins set down by a crane, and the last blue block that is pulled off its chain, with its twin behind it.
import { THREE } from '../core/kit.js';
import { clamp, damp } from '../core/noise.js';
import { Place, sling } from './jumeaux_parts.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z), calm = p => p.catch(() => {}), busy = c => c.ui.dlg || document.querySelector('#card');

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

/** The pairs of the list come one after the other, hanging from a crane, and swing over the place that waits for them: touch when they are in line. chain: Pairs ; make(i) = the next pair ; high = how far above its place it swings, reach = how far on each side */
export async function hang(ctx, S, chain, { key, miss, make, count = 2, high, reach }) {
  const { size, gap } = chain, slow = ctx.app.reduced ? 1.35 : 1, rope = S.add(sling(size)), ghost = S.add(new Place(size, gap)), top = chain.half(1) + size / 2; ghost.rotation.z = Math.PI / 2; rope.visible = false; let tol = size / 3, near = 0, bad = 0, far = reach, goal = reach; /* after three misses the swing calms down, until no touch can fail */ const tick = ctx.on(dt => { ghost.tick(dt, near); far += (goal - far) * (1 - Math.exp(-2.5 * dt)); }), spot = chain.place(chain.pairs.at(-1).i + 1); S.goal(key, 'tap'); let G = null;
  for (let n = 0; n < count; n++) {
    const p = make(n), at = chain.place(chain.pairs.at(-1).i + 1).setX(spot.x), T = (n ? 2.9 : 3.3) * slow; p.free = true; rope.visible = true; let t = -0.75, live = true, auto = false, x = -far, y = high, held = true; ghost.position.copy(at); ghost.want = 1; G ||= S.show('tap', [() => V(at.x, at.y, at.z + size * 0.6)], { delay: 5, every: 3.4 });
    const hold = () => { p.position.set(at.x + x, at.y + y, at.z); p.rotation.z = x / 9; if (!held) return; rope.position.copy(p.position).add(V(-Math.sin(p.rotation.z) * top, Math.cos(p.rotation.z) * top, 0)); rope.rotation.z = p.rotation.z; }; // the rope comes from far above: it leans as the pair swings
    await ctx._p(done => {
      const stop = ctx.on(dt => { if (!live) return; t += dt; const q = clamp((t + 0.75) / 0.6), e = (1 - q) * (1 - q); x = t < 0 ? -far : -far * Math.cos(t / T * Math.PI * 2); y = high + e * 1.5 + 0.03 * Math.sin(t * 2.3); hold(); chain.fade(p, 1 - q); near = t > 0 && Math.abs(x) < tol ? 1 : 0; if (auto && t > 0.3 && Math.abs(x) < 0.06) drop(); });
      const drop = async () => {
        if (!live || t < 0.1) return; live = false; const d = Math.abs(x), x0 = x, y0 = y; G.rest(true);
        if (d <= tol) { // the claws open, the pair falls into its place
          h.off(); near = 1; held = false; ctx.sfx('whoosh', { d: 0.25 }); const r0 = rope.position.clone(); calm(ctx.tween(0.6, k => { rope.position.copy(r0).y += 2.6 * k; }, 'in').then(() => { rope.visible = false; }));
          await ctx.tween(0.30, k => { y = y0 * (1 - k * k); x = x0 * (1 - Math.min(1, k * 1.15)) ** 2; hold(); p.rotation.z = x0 / 9 * (1 - k); }, 'lin'); x = y = 0; hold(); ghost.want = 0; ctx.sfx('dock'); calm(ctx.wait(0.07).then(() => ctx.sfx(d < tol * 0.35 ? 'perfect' : 'great', { pitch: n * 3 }))); ctx.cam.shake(0.12); chain.take(p); stop(); near = 0;
          await ctx.tween(0.36, (k, u) => { const s = 1 - 0.05 * Math.sin(u * Math.PI) * (1 - u); p.scale.set(2 - s, s, 1); p.a.lit(0.6 * (1 - k)); p.b.lit(0.6 * (1 - k)); }, 'out'); p.scale.setScalar(1); done(); return; }
        ctx.mistakes += 0.5; const y1 = size * 0.42; await ctx.tween(0.34, k => { y = y0 + (y1 - y0) * k; hold(); }, 'io'); ctx.sfx('drop'); ctx.toast(miss, { kind: 'bad' }); tol = Math.min(size * 0.62, tol * 1.2); if (++bad > 2) goal = Math.max(size * 0.55, goal * 0.74); await ctx.tween(0.5, k => { y = y1 + (y0 - y1) * k; hold(); }, 'io'); live = true; G.rest(false);
      };
      const h = S._wide({ onDown: () => calm(drop()), at }); ctx.hint = () => live ? { ...(Math.abs(x) < tol * 0.85 && t > 0.1 ? { hold: h, ms: 40 } : { wait: true, tap: h }), do: () => { auto = true; } } : { wait: true };
    }); ctx.hint = null; if (n < count - 1) { chain.goal = chain.pairs.at(-1).i; await ctx.wait(0.35); }
  }
  G.off(); ctx.objective(null); calm(ctx.wait(0.8).then(() => { tick(); S.g.remove(ghost, rope); ghost.dispose(); rope.traverse(o => o.geometry?.dispose()); }));
}

/** The player pulls the last blue block, or touches it: it comes off the chain, and its violet twin leaves with it, held by the shackle. The others hold, and say why. `gone` = when both have melted */
export async function unhook(ctx, S, chain, { key, no }) {
  S.goal(key, 'tap'); const L = [...chain.pairs], last = L.at(-1), n = L.length, was = ctx.onKey, H = [], reach = 0.62, a0 = last.a.position.clone(), b0 = last.b.position.clone(), pull = V(0, 0, 0), lag = V(0, 0, 0), want = V(0, 0, 0); let live = true, sel = -1, from = null;
  const G = S.show('tap', [() => S.where(last.a).add(V(0, 0, chain.size / 2))], { delay: 2.6 }), soft = v => v.multiplyScalar(0.55 / (0.55 + v.length()));
  const way = await ctx._p(done => {
    const off = ctx.on(dt => { // the block follows the finger, held back by its chain ; its twin follows it, held by the shackle
      for (let i = 0; i < n; i++) { const b = L[i].a, k = live && i === sel ? 1 : 0; b.u.uLit.value = damp(b.u.uLit.value, 0.42 * k, 10, dt); }
      pull.lerp(from ? soft(want.clone()) : V(0, 0, 0), 1 - Math.exp(-(from ? 22 : 9) * dt)); lag.lerp(pull, 1 - Math.exp(-7 * dt)); last.a.position.copy(a0).add(pull); last.b.position.copy(b0).addScaledVector(lag, 0.7); });
    const fin = d => { if (!live) return; live = false; H.forEach(h => h.off()); off(); G.off(); ctx.onKey = was; ctx.hint = null; ctx.objective(null); done(d); }, auto = () => fin(V(0, 0, 0));
    const refuse = (p, half) => { ctx.mistake(no); const q = half ? p.b : p.a, x = q.position.x; calm(ctx.tween(0.4, (k, t) => { q.position.x = x + Math.sin(t * Math.PI * 5) * 0.06 * (1 - t); }, 'lin')); };
    L.forEach((p, i) => {
      H.push(ctx.item(p.a, i < n - 1 ? { tol: 40, onTap: () => refuse(p, 0), onHover: v => { sel = v ? i : -1; } } : { tol: 62, cursor: 'grab', onHover: v => { sel = v ? i : -1; }, onDown: inp => { from = { x: inp.ptr.x, y: inp.ptr.y }; want.set(0, 0, 0); G.rest(true); ctx.sfx('pick'); }, onMove: inp => { if (!from) return; const m = 1 / S.px(S.where(p)); want.set((inp.ptr.x - from.x) * m, (from.y - inp.ptr.y) * m, 0); if (want.length() > reach) { from = null; fin(want.clone().normalize()); } }, onUp: (inp, cancel) => { if (!from) return; from = null; G.rest(false); if (!cancel) ctx.sfx('tick', { pitch: -2 }); }, onTap: auto }));
      H.push(ctx.item(p.b, { tol: 0, onTap: () => { if (i < n - 1) refuse(p, 1); else { ctx.sfx('tick', { pitch: 4 }); calm(ctx.tween(0.9, (k, t) => p.a.lit(0.7 * Math.sin(t * Math.PI)), 'lin')); } } }));
    });
    ctx.onKey = k => { if (busy(ctx)) return false; const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[k]; if (d) { sel = sel < 0 ? (d > 0 ? 0 : n - 1) : (sel + d + n) % n; ctx.sfx('tick', { pitch: sel }); return true; } const i = k === ' ' || k === 'Enter' ? sel : +k >= 1 && +k <= n ? +k - 1 : null; if (i === null) return false; if (i < 0) { sel = 0; return true; } if (i === n - 1) auto(); else refuse(L[i], 0); return true; };
    ctx.hint = { tap: H[(n - 1) * 2], do: auto };
  });
  // it comes off: a click, the chain springs back. The blue block slides forward and down, in front of the rails, and a moment later its shackle draws the violet one after it
  chain.pairs.pop(); last.free = true; const pa = last.a.position.clone(), pb = last.b.position.clone(), prev = chain.pairs.at(-1), to = V(way.x * 0.45 - 0.40, Math.min(0, way.y) * 0.25 - 0.36, 1.30), sm = u => u * u * (3 - 2 * u); ctx.sfx('lock', { pitch: -4 }); ctx.sfx('whoosh', { d: 0.8 }); ctx.cam.shake(0.10);
  const shy = (q, w) => calm(ctx.wait(w).then(() => ctx.tween(0.5, (k, t) => { q.position.x = -0.035 * Math.sin(t * Math.PI * 3) * (1 - t); }, 'lin'))); shy(prev.a, 0); shy(prev.b, 0.24); calm(ctx.wait(0.24).then(() => ctx.sfx('lock', { pitch: -1 })));
  const go = (q, p0, u) => { q.position.set(p0.x + to.x * sm(u), p0.y + 0.05 * Math.sin(Math.min(1, u * 2.4) * Math.PI) + to.y * sm(clamp(u * 1.35 - 0.35)), p0.z + to.z * sm(clamp(u * 1.5))); q.tint('old', clamp(u * 1.5)); q.fade(clamp(u * 2.6 - 1.6)); };
  return { gone: ctx.tween(1.9, (k, t) => { go(last.a, pa, clamp(t / 0.84)); go(last.b, pb, clamp((t - 0.16) / 0.84)); last.link.set([last.a.position, last.b.position]); last.link.k(1 - clamp(t * 2.6 - 1.55)); }, 'lin').then(() => { last.visible = false; }) };
}
