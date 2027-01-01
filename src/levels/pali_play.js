// Three moments of the garden: the crystal that is moved under two padlocks like a torch, the same crystal in front of the door, and the two requests that are pushed against the gate.
import { THREE } from '../core/kit.js';
import { clamp, damp } from '../core/noise.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z), calm = p => p.catch(() => {});

/**
 * The crystal is a torch: its light shines as long as it is held, leans towards the padlock above it and goes down its drawing. Nothing has to be let go anywhere ; let go under a padlock, it ends its way by itself.
 * The one that never signed has nothing to show (`no`): a discovery, not a fault. Resolves when list[ok] has been read to the end: the crystal is under it, with the ghost of a key inside.
 * Keyboard: left and right bring it under one padlock or the other, Space under the right one.
 */
export async function sweep(ctx, S, gem, beam, list, { key, ok, no }) {
  const home = gem.position.clone(), F = list.map(q => S.where(q.mid)), B = list.map(q => { const o = S.add(new THREE.Object3D()); o.position.copy(q.position).add(V(0, -1.40, 0.30)); return o; }), T = B.map(obj => ({ obj, radius: Math.max(64, 0.75 * S.px(obj.position)) })), K = list.map(() => 0), heat = list.map(() => 0), half = Math.min(0.75, Math.abs(F[0].x - F[1].x) / 2 - 0.06), was = ctx.onKey;
  let lamp = 0, long = 1, lean = 0, fore = 0, auto = false, won = false, told = false, last = -1, end, h; S.goal(key, 'drag'); const G = S.show('slide', [() => S.where(gem), () => B[ok].position], { delay: 1.1, trim: [0.62, 0.30] });
  const over = () => F.findIndex(p => Math.abs(gem.position.x - p.x) < half && gem.position.y < p.y + 0.6 && gem.position.y > p.y - 2.6), back = () => { auto = false; h.enabled = false; ctx.move(gem, home, 0.5, { ease: 'io' }).then(() => { h.enabled = true; G.rest(false); }, () => {}); }, go = i => { auto = true; h.enabled = false; G.rest(true); return ctx.move(gem, B[i].position, 0.3 + 0.12 * gem.position.distanceTo(B[i].position), { ease: 'io' }); };
  const run = ctx.on(dt => {
    const on = won || auto || h.dragging, i = won ? ok : on ? over() : -1, x = i < 0 ? 0 : F[i].x - gem.position.x, y = i < 0 ? 0.92 : Math.max(0.3, F[i].y - 0.48 - gem.position.y); lamp = damp(lamp, !on ? 0 : i < 0 ? 0.45 : 1, 9, dt); gem.light(lamp); beam.k(lamp * (i < 0 ? 0.6 : 1)); long = damp(long, Math.hypot(x, y) / 0.92, 16, dt); lean = damp(lean, -Math.atan2(x, y), 16, dt); fore = damp(fore, on && !won ? 0.5 : 0, 10, dt); gem.arm.position.z = fore; beam.position.copy(gem.position).add(V(0, 0.52, 0.02)); if (i >= 0) beam.position.z = Math.max(beam.position.z, F[i].z + 0.06); /* the crystal and its light pass in front of a padlock */ beam.scale.y = long; beam.rotation.z = lean;
    if (i !== last) { last = i; if (i >= 0) ctx.sfx('charge', { d: 0.9 }); } list.forEach((q, j) => { const a = K[j]; heat[j] = damp(heat[j], i === j ? (j === ok ? 1 : 0.7) : 0, 10, dt); K[j] = won ? K[j] : clamp(a + (i === j ? dt / 1.1 : -dt * 1.5)); q.read(K[j], heat[j]); if (j === ok && a < 0.62 && K[j] >= 0.62) ctx.sfx('ring', { pitch: 0 }); }); gem.dream(clamp((K[ok] - 0.62) / 0.38));
    const bad = K.findIndex((k, j) => j !== ok && k >= 1); if (bad >= 0 && !told) { told = true; ctx.sfx('drop'); ctx.toast(no); if (auto) back(); } else if (told && K.every((k, j) => j === ok || k < 0.4)) told = false; if (!won && K[ok] >= 1) { won = true; end(); }
  });
  await ctx._p(done => {
    end = done; h = ctx.drag(gem, { targets: T, lift: ctx.app.touch ? 0.35 : 0, tol: 60, onStart: () => G.rest(true), onDrop: () => { const i = over(); if (i < 0) { G.rest(false); return false; } calm(go(i)); return true; } });
    ctx.hint = () => won || auto || !h.enabled ? { wait: true } : { drag: h, to: T[ok], do: () => calm(go(ok)) }; ctx.onKey = k => { if (ctx.ui.dlg || document.querySelector('#card')) return false; const i = k === 'ArrowLeft' ? (F[0].x < F[1].x ? 0 : 1) : k === 'ArrowRight' ? (F[0].x < F[1].x ? 1 : 0) : k === ' ' || k === 'Enter' ? ok : -1; if (i < 0) return false; if (h.enabled && !h.dragging && !auto) calm(go(i)); return true; };
  });
  h.dragging = false; h.off(); ctx.app.input.dom.style.cursor = ''; G.off(); ctx.hint = null; ctx.onKey = was; ctx.objective(null); ctx.ui.unsay?.();
  await ctx.move(gem, B[ok].position, 0.3, { ease: 'io' }); run(); for (const o of B) o.removeFromParent(); gem.dream(1); list[ok].read(1, 1); calm(ctx.tween(0.35, k => { beam.k(1 - k); gem.light(1 - 0.2 * k); gem.arm.position.z = fore * (1 - k); }, 'in').then(() => { beam.scale.y = 1; beam.rotation.z = 0; }));
}

/** the light of the crystal goes down a padlock made of fingerprints: nothing forms inside, and the light goes out */
export async function read(ctx, gem, beam, lock) {
  ctx.sfx('charge', { d: 1.2 }); await ctx.tween(0.3, k => { gem.light(k); beam.k(k); }, 'out'); await ctx.tween(1.15, k => lock.read(k, 0.7), 'lin');
  ctx.sfx('drop'); const x = gem.position.x; await ctx.tween(0.75, (k, t) => { beam.k(Math.max(0, 1 - t * 2.5)); gem.light(1 - k); lock.read(1, 0.7 * (1 - k)); gem.position.x = x + 0.09 * Math.sin(t * Math.PI * 4) * (1 - t); }, 'lin'); lock.read(0, 0);
}

/**
 * Both requests are pushed towards the gate, in any order. One is let go near the gate: it stands on the step, then goes forward.
 * Too tall, it knocks against the glass and comes back grey (onNo) ; low enough, it goes through and the gate turns mint.
 */
export async function push(ctx, S, gate, list, { key, onNo }) {
  S.goal(key, 'drag'); const step = gate.position.clone().add(V(0, 0, 1.0)), spot = S.add(new THREE.Object3D()); spot.position.copy(step).y += 0.45; spot.r = 0.4; const was = ctx.onKey, H = []; let left = 2, won = 0, busy = false, at = -1, show = null, end;
  const help = () => { show?.off(); const s = list.find(q => !q.done); if (!s) return; show = S.show('slide', [() => S.where(s).add(V(0, s.size / 2, 0.45)), () => spot.position.clone().add(V(0, 0, 0.45))], { delay: 1.4, trim: [s.size / 2 + 0.12, 0.55] }); };
  const next = () => { const i = list.findIndex(q => !q.done), h = H[i]; ctx.hint = i < 0 ? null : { drag: h, to: h.targets[0], do: () => auto(i) }; };
  const lift = ctx.on(dt => list.forEach((s, i) => { const on = H[i]?.dragging ? 1 : 0; s.high = (s.high || 0) + (on - (s.high || 0)) * Math.min(1, dt * 10); s.body.position.z = 0.55 * s.high; const w = at === i && !s.done ? 0.05 * Math.sin(ctx.time * 5) + 0.05 : 0; s.body.scale.setScalar(1 + w * 0.6); }));
  const auto = i => { const s = list[i]; if (!s || s.done || busy) return; busy = true; const a = s.position.clone(), m = a.clone().lerp(step, 0.5).add(V(0, 0.2, 0.6)), c = new THREE.QuadraticBezierCurve3(a, m, step); H[i].enabled = false; show?.rest(true); ctx.tween(0.7, k => c.getPoint(k, s.position), 'io').then(() => attempt(i), () => {}); };
  const attempt = async i => {
    const s = list[i], h = H[i], front = gate.position.z + gate.d / 2 + s.r; busy = true; s.done = true; h.enabled = false; h.off(); show?.off(); ctx.hint = null; at = -1; const a = s.position.clone(); await ctx.tween(0.2, k => s.position.lerpVectors(a, step, k), 'out'); await ctx.wait(0.08);
    const z = step.z; if (s.sum > 100) {
      await ctx.tween(0.24, k => { s.position.z = z + (front + 0.02 - z) * k; gate.ok(won * (1 - k)); }, 'in'); ctx.sfx('hammer'); ctx.cam.shake(0.22); onNo?.(); const y = gate.position.y;
      await ctx.tween(0.55, (k, t) => { gate.no(1 - t * 0.35); s.rotation.x = 0.16 * Math.sin(t * Math.PI) * (1 - t * 0.4); s.position.z = front + 0.02 + 0.30 * k; gate.rotation.x = -0.02 * Math.sin(t * Math.PI * 4) * (1 - t); s.rotation.z = 0.05 * Math.sin(t * Math.PI * 6) * (1 - t); }, 'lin'); gate.rotation.x = 0; gate.position.y = y; s.rotation.set(0, 0, 0);
      const p = s.position.clone(), m = p.clone().lerp(s.home, 0.5).add(V(0, 0, 0.5)), c = new THREE.QuadraticBezierCurve3(p, m, s.home); await ctx.tween(0.75, k => { c.getPoint(k, s.position); s.grey(k); gate.no(0.65 * (1 - k)); gate.ok(won * k); }, 'io'); ctx.sfx('drop');
    } else { const far = gate.position.z - 0.55; for (const m of [s.discs, s.band]) m.receiveShadow = false; /* a gate of glass lets the light through: what has passed stays bright */ ctx.sfx('whoosh', { d: 0.6 }); let lit = false; await ctx.tween(1.0, k => { s.position.z = z + (far - z) * k; if (k > 0.55 && !lit) { lit = true; won = 1; ctx.sfx('good'); calm(ctx.tween(0.5, q => gate.ok(q), 'out')); } }, 'io'); }
    busy = false; if (--left) { help(); next(); } else end();
  };
  await ctx._p(done => {
    end = done; list.forEach((s, i) => { s.home = s.position.clone(); const T = [{ obj: spot, radius: 1.18 * S.px(step) }], h = ctx.drag(s, { targets: T, lift: 0, tol: 60, onStart: () => { at = -1; show?.rest(true); }, onDrop: t => { show?.rest(false); if (!t || busy) return false; attempt(i); return true; } }); H.push(h); });
    ctx.onKey = k => { if (ctx.ui.dlg || document.querySelector('#card')) return false; const free = [0, 1].filter(i => !list[i].done); if (k === 'ArrowLeft' || k === 'ArrowRight') { if (busy || !free.length) return true; at = free.length > 1 ? (at < 0 ? (k === 'ArrowLeft' ? 0 : 1) : 1 - at) : free[0]; ctx.sfx('tick', { pitch: at }); return true; } if (k !== ' ' && k !== 'Enter' && k !== 'ArrowUp') return false; auto(at >= 0 && !list[at].done ? at : free[0]); return true; };
    help(); next();
  });
  ctx.onKey = was; ctx.hint = null; show?.off(); lift(); list.forEach(s => { s.body.position.z = 0; s.body.scale.setScalar(1); }); spot.removeFromParent(); ctx.objective(null);
}
