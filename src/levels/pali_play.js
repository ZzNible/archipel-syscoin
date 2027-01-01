// Two moments of the garden: the crystal that reads a padlock, and the two requests that are pushed against the gate.
import { THREE } from '../core/kit.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z), calm = p => p.catch(() => {});

/** the light of the crystal goes down a drawing. If it can be used (`gives`), the ghost of a key forms inside ; else the light goes out */
export async function read(ctx, gem, beam, lock, gives) {
  ctx.sfx('charge', { d: 1.2 }); await ctx.tween(0.3, k => { gem.light(k); beam.k(k); }, 'out');
  const seen = ctx.tween(1.15, k => lock.read(k, gives ? 1 : 0.7), 'lin'); if (gives) { await ctx.wait(0.75); ctx.sfx('ring', { pitch: 0 }); await ctx.tween(0.6, k => gem.dream(k), 'out'); await seen; await ctx.tween(0.35, k => { beam.k(1 - k); gem.light(1 - 0.2 * k); }, 'in'); return; }
  await seen; ctx.sfx('drop'); const x = gem.position.x; await ctx.tween(0.75, (k, t) => { beam.k(Math.max(0, 1 - t * 2.5)); gem.light(1 - k); lock.read(1, 0.7 * (1 - k)); gem.position.x = x + 0.09 * Math.sin(t * Math.PI * 4) * (1 - t); }, 'lin'); lock.read(0, 0);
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
