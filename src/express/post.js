// The watch post of the lighthouses, for the second and the third move: our payment hangs in the sky, and the blocks that come after it land behind it.
import { THREE, G, Builder, matGlow } from '../core/kit.js';
import { damp } from '../core/noise.js';
import { watch, SHAPE } from '../levels/phares_watch.js';
import { cubes } from '../levels/phares_lens.js';
import { label } from './parcel.js';

export const V3 = THREE.Vector3, BLUE = '#5f8dff';
const UP = new V3(0, 1, 0), bez = (p, t) => { const u = 1 - t, a = u * u * u, b = 3 * u * u * t, c = 3 * u * t * t, d = t * t * t; return [a * p[0][0] + b * p[1][0] + c * p[2][0] + d * p[3][0], a * p[0][1] + b * p[1][1] + c * p[2][1] + d * p[3][1]]; };

/** small rings that hold two blocks together, one draw call for all */
export function rings(n, color) { const b = new Builder(); b.glow(G.tor(0.17, 0.05, 6, 12), color, null, 0.55); const m = new THREE.InstancedMesh(b.build().userData.glow.geometry, matGlow(), n); m.frustumCulled = false; m.count = 0; return m; }

export function post(ctx, xp) {
  const { app } = ctx, lm = ctx.isle.landmark, on = {}, each = []; lm.dark?.(); ctx.offs.push(() => lm.setLit?.(app.progress.stars.phares ? 1 : 0)); ctx.messages('low');
  // on a phone held upright, our block steps aside: there must be room for the blocks that follow it
  const W = watch(ctx, { dwell: 0.22, ship: true, on, view: P => P.tall ? { ...P, sky: [0.41, 0.335, innerWidth * 0.165] } : P }); W.on = on; W.vega.role = 'vega'; W.xp = xp;
  /** something to do at each frame, once the post has put everything in its place. Returns the way to stop it */
  W.each = f => { each.push(f); return () => { const i = each.indexOf(f); if (i >= 0) each.splice(i, 1); }; }; W.after = dt => { for (const f of [...each]) f(dt); };
  W.round({ height: 0, still: true, twin: null, face: label(), groups: ['cross', 'ring', 'ring', 'cross'].map((k, f) => ({ s: [2, 0, 3, 1][f], to: [2, 0, 3, 1][f], form: SHAPE[k], a: 0.5 * f, w: 0, amp: 0.24, ph: f * 1.3, k: 0.74 })) });

  // ---------- the chain goes on: small blue blocks, always further away ----------
  const A = W.ahead = [], mesh = cubes(16), links = rings(48, '#7fa4ff'), p = new V3(), q = new V3(), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), one = new V3(); W.root.add(mesh, links); let room = 5.4;
  const line = () => { const [u, v, s] = W.P.sky, a = s * 0.62 / W.w, b = W.P.tall ? [[u + a, v - 0.012], [0.68, 0.335], [0.9, 0.3], [0.915, 0.165]] : W.P.low ? [[u + a, v], [0.82, 0.36], [0.945, 0.36], [0.95, 0.17]] : [[u + a, v - 0.01], [0.635, 0.375], [0.74, 0.36], [0.765, 0.205]]; return b; };
  /** where the end of the chain is: j blocks after ours */
  W.tipAt = (j, o = new V3()) => { const [x, y] = bez(line(), Math.min(1, (j - 0.35) / room)); return W.eye.at(x, y, 97 + j * 1.5, o); };
  W.small = () => W.size * (W.P.low ? 0.42 : 0.46);
  /** one more block at the end of the chain, from a point of the stage or out of the sky */
  W.grow = (from = null, dur = 0.42) => { const o = { k: 0, from, r: Math.random() * 6 }; A.push(o); return ctx.tween(dur, k => { o.k = k; }, 'back').then(() => { o.k = 1; o.pop = 1; W.tipAt(A.length, p); ctx.sfx('drop', { pitch: 3 + A.length }); ctx.burst(p, ['#9cc0ff', '#ffffff'], 10, { speed: W.size * 1.2, size: W.size * 0.1, life: 0.5, grav: 0, up: 0 }); }); };
  W.each(dt => {
    const s0 = W.small(), t = ctx.time; room = damp(room, Math.max(5.4, A.length + 0.5), 3, dt); let n = 0, l = 0;
    A.forEach((o, i) => { o.pop = damp(o.pop || 0, 0, 5, dt); W.tipAt(i + 1, p); p.y += Math.sin(t * 0.8 + i * 0.9) * s0 * 0.05; if (o.k < 1 && !o.from) q.copy(p).addScaledVector(W.right, s0 * 1.6 * (1 - o.k)).setY(p.y + s0 * 3.4 * (1 - o.k)); else if (o.from) q.lerpVectors(o.from, p, Math.min(1, o.k)); else q.copy(p); mesh.setMatrixAt(n, M.compose(q, Q.setFromEuler(E.set(0, 0.25 + 0.12 * Math.sin(t * 0.7 + o.r), 0)), one.setScalar(s0 * Math.max(0.01, (o.from ? 1 : Math.min(1.15, o.k * 1.3)) * (1 + 0.3 * o.pop))))); mesh.tint(n++, BLUE, 1 + 1.6 * o.pop); });
    for (let j = 0; j < A.length; j++) { if (A[j].k < 1) break; for (let k = 0; k < 2; k++) { W.tipAt(j + 0.42 + k * 0.17 + (j ? 0 : 0.16), p); links.setMatrixAt(l++, M.compose(p, Q.setFromEuler(E.set(k ? Math.PI / 2 : 0, 0.4, 0)), one.setScalar(s0))); } }
    mesh.count = n; links.count = l; mesh.instanceMatrix.needsUpdate = mesh.instanceColor.needsUpdate = links.instanceMatrix.needsUpdate = true;
  });

  // ---------- the camera takes its place, the payment leaves the boat ----------
  /** from the boat, or from the square when the game starts here */
  W.open = async () => {
    const boat = ctx.stage.worldToLocal(app.player.g.getWorldPosition(new V3())), far = app.rig.pos.z > -18, end = W.sky.position.clone(), s1 = W.size; boat.y -= 1.9; if (far) boat.copy(end).y += W.size * 3; let hold = true; const off = W.each(() => { if (hold) W.sky.scale.setScalar(0.001); });
    if (far) { ctx.sfx('whoosh', { d: 1.2 }); await ctx.cam._go(new V3(-1, 15, -12), new V3(-6, 8, -50), 50, 0, 1.1, 'cine', null); } const seat = W.enter(far ? 1.2 : 1.5); await ctx.wait(far ? 0.7 : 0.45); hold = false; off(); ctx.sfx('whoosh', { d: 0.8 });
    const mid = boat.clone().lerp(end, 0.45).addScaledVector(UP, W.size * 1.2), s0 = far ? s1 : 1.15; await Promise.all([seat, ctx.tween(1.05, k => { const u = 1 - k; W.sky.position.set(0, 0, 0).addScaledVector(boat, u * u).addScaledVector(mid, 2 * u * k).addScaledVector(end, k * k); W.sky.scale.setScalar(s0 + (s1 - s0) * k); }, 'out')]); W.sky.position.copy(end); ctx.burst(end, ['#9cc0ff', '#ffffff'], 26, { speed: W.size * 2, size: W.size * 0.16, life: 0.7, grav: 0, up: 0 }); ctx.sfx('drop');
  };
  return W;
}
