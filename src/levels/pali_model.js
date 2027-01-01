// What happens on the model itself, in the garden: Pali on the top board is tied to three rows, three labels wait on a line, and each one is carried down to the row that suits it.
import { THREE } from '../core/kit.js';
import { clamp, damp } from '../core/noise.js';
import { Gate } from './pali_parts.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z), quiet = p => p.catch(() => {});
/** the three rows of Syscoin, from the top down */
export const ROWS = ['zk', 'nevm', 'core'];

/** the picture of the model between two heights, from the same side as M.frame() */
export function slice(S, M, y0, y1) {
  const H = y1 - y0, W = M.R * 2 + (M.port ? 1.0 : 1.4), P = S.board({ at: [M.position.x, (y0 + y1) / 2, M.position.z], tall: Math.min(480 / H, 350 / W), wide: 430 / H }), look = P.look; P.shot = { yaw: -0.12, pitch: 0.12, soft: 0.5, beside: true, area: () => S.free() }; P.look = (o = {}) => look({ dur: 1.4, ...P.shot, ...o }); if (!M.port) P.box.w = W; return P;
}

/** a row comes a little forward, its plate with it, like a drawer */
export function forward(M, p, v) { const r = M.rows[p], F = r.F; if (r.out === v) return; r.out = v; r.lay(); M.plates[p].position.z = F.z + F.size * 0.30 + 0.03 + v; }

/** Pali is tied to three rows: a line of light goes straight down to each of them, between two blocks and beside the plates, and the row comes forward and lights up. Resolves when the three are reached, with the way to let the lines go */
export async function ways(ctx, S, M, from) {
  const L = ROWS.map((p, i) => { const r = M.rows[p], edge = M.plates[p].position.x + 0.62 - M.position.x, mid = n => r.right - (n + 0.5) * r.step; let n = Math.round((r.right - from.x + M.position.x) / r.step - 0.5); while (n > 0 && mid(n) < edge) n--; const x = M.position.x + mid(n) + (i - 1) * 0.09, y = M.position.y + r.F.y, z = M.position.z + r.F.z + 0.34; return S.thread([from, V(from.x + (x - from.x) * 0.45, from.y - 0.10, from.z + 0.75), V(x, y + (from.y - y) * 0.45, 1.15), V(x, y + 0.02, z + 0.15)], { color: '#ffffff', width: 0.046, tail: 0.10 }).go(0); });
  for (const [i, p] of ROWS.entries()) { quiet(ctx.tween(0.40, k => L[i].go(k), 'io').then(() => { ctx.sfx('ring', { pitch: [7, 4, 0][i] }); quiet(M.glint(p, 0.9)); return ctx.tween(0.45, k => forward(M, p, 0.34 * k), 'back'); })); await ctx.wait(0.34); }
  await ctx.wait(0.5); return () => quiet(ctx.tween(0.7, k => L.forEach(t => t.from(k * 1.02)), 'io').then(() => L.forEach(t => t.k(0))));
}

/**
 * Each label goes down to the row that suits it, in any order. A row is taken anywhere along its length: the one under the finger lights up.
 * list: [{ o: the label, part: its row, land(): what happens there, the words included }] ; `no` = the soft answer of a row that would suit it less.
 * Keyboard: left and right choose a label, up and down a row, Space carries it there.
 */
export async function sort(ctx, S, M, list, { key, no }) {
  const T = ROWS.map(part => ({ obj: S.add(new THREE.Object3D()), part, y: M.position.y + M.rows[part].F.y })), glow = { zk: 0, nevm: 0, core: 0 }, was = ctx.onKey, edge = M.R - 0.35; let busy = true, held = null, sel = null, row = -1, over = null, show = null; const left = () => list.filter(q => !q.done), first = () => left().find(q => q.part === 'core') || left()[0], goal = q => T.find(t => t.part === q.part);
  for (const q of list) { q.home = q.o.position.clone(); q.z = 0; q.k = q.o.scale.x; }
  const ask = again => { if (again) S._redo = true; S.goal(key, 'drag'); const q = first(); show?.off(); show = S.show('slide', [() => S.where(q.o).add(V(0, -0.2, 0.3)), () => S.where(goal(q).obj)], again ? { delay: 9, every: 6, dots: false } : { delay: 1.1, trim: [q.o.h * q.k * 0.62, 0.30] }); busy = false; ctx.hint = help; for (const w of left()) w.hand.enabled = true; };
  const tick = ctx.on(dt => {
    const f = held ? ctx.pointerOnPlane(M.rows.core.F.z + 0.8, [0, 0, 1]) : null, x = f ? f.x : (sel || first() || list[0]).o.position.x * 0.62, lit = over || (row >= 0 && !busy ? T[row] : null); for (const t of T) { const F = M.rows[t.part].F; t.obj.position.set(clamp(x, -edge, edge), t.y, F.z + M.rows[t.part].out + F.size / 2); t.radius = Math.max(40, 0.82 * S.px(t.obj.position)); const g = glow[t.part] = damp(glow[t.part], t === lit ? 0.36 : 0, 12, dt); if (g > 0.003 || glow['_' + t.part]) { for (const b of M.rows[t.part].list) b.lit(g); glow['_' + t.part] = g > 0.003; } }
    for (const [i, q] of list.entries()) { if (q.done) continue; const on = q === held || q === sel; ahead(q, damp(q.z, on ? 1 : 0, 10, dt)); if (q !== held) q.o.rotation.z = 0.030 * Math.sin(ctx.time * 1.25 + i * 1.7) * (1 - q.z); }
  });
  const help = () => { const q = first(); return busy || !q ? { wait: true, do: () => {} } : { drag: q.hand, to: goal(q), do: () => quiet(send(q, goal(q))) }; }; let send;
  const flyTo = async (q, p, dur) => { const a = q.o.position.clone(), m = a.clone().lerp(p, 0.5).add(V(0, 0, 0.5)), c = new THREE.QuadraticBezierCurve3(a, m, p); await ctx.tween(dur, k => c.getPoint(k, q.o.position), 'io'); };
  await ctx._p(done => {
    const end = () => { tick(); T.forEach(t => t.obj.removeFromParent()); ctx.onKey = was; ctx.hint = null; done(); };
    const refuse = () => { ctx.mistakes += 0.5; ctx.sfx('bad', { pitch: -2 }); ctx.toast(no); };
    const land = async (q, t) => { busy = true; q.done = true; held = sel = over = null; row = -1; q.hand.off(); show?.off(); ctx.hint = null; ctx.objective(null); for (const w of left()) w.hand.enabled = false; await q.land(q, t); if (left().length) ask(true); else end(); };
    const carry = async (q, t) => { if (busy || !q || q.done) return; busy = true; show?.rest(true); for (const w of left()) w.hand.enabled = false; await flyTo(q, t.obj.position.clone().add(V(0, 0.1, 0.1)), 0.6); if (t.part === q.part) return land(q, t); refuse(); await flyTo(q, q.home, 0.5); for (const w of left()) w.hand.enabled = true; busy = false; show?.rest(false); };
    send = carry; for (const q of list) q.hand = ctx.drag(q.o, { lift: 0, tol: 26, targets: [], onStart: h => { h.targets = T; held = q; sel = null; row = -1; show?.rest(true); }, onOver: t => { over = t; }, onDrop: (t, h) => { h.targets = []; held = over = null; if (!t) { show?.rest(false); return false; } if (t.part !== q.part) { refuse(); show?.rest(false); return false; } quiet(land(q, t)); return true; } });
    ctx.onKey = k => {
      if (ctx.ui.dlg || document.querySelector('#card')) return false; const go = k === ' ' || k === 'Enter', L = left(); if (!go && !/^Arrow/.test(k)) return false; if (busy || held) return true;
      if (k === 'ArrowLeft' || k === 'ArrowRight') { const i = L.indexOf(sel), d = k === 'ArrowRight' ? 1 : -1; sel = L[i < 0 ? (d > 0 ? 0 : L.length - 1) : (i + d + L.length) % L.length]; ctx.sfx('tick', { pitch: list.indexOf(sel) }); return true; }
      if (!go) { sel ||= L[0]; row = clamp(row < 0 ? (k === 'ArrowDown' ? 0 : 2) : row + (k === 'ArrowDown' ? 1 : -1), 0, 2); ctx.sfx('tick', { pitch: 4 - row * 2 }); return true; }
      if (!sel || row < 0) { sel ||= L[0]; row = Math.max(row, 0); ctx.sfx('tick'); return true; } quiet(carry(sel, T[row])); return true;
    };
    ask(false);
  });
}

/** the payment leaves its label, which goes to the left end of the row and leans there against the glass: one sees at a glance what each row is for */
export async function lean(ctx, S, M, q) {
  const { o, part } = q, r = M.rows[part], F = r.F, s = q.k * (M.port ? 0.80 : 0.68), z0 = q.z, a = o.position.clone(), b = V(-M.R + (M.port ? 0.10 : 0.30), F.y - F.size / 2 + o.h * s / 2 + 0.03, F.z + r.out + F.size / 2 + 0.15).add(M.position), c = new THREE.QuadraticBezierCurve3(a, a.clone().lerp(b, 0.5).add(V(0, 0.15, 0.35)), b), w = o.rotation.z; S.g.attach(q.pearl);
  await ctx.tween(0.55, k => { c.getPoint(k, o.position); ahead(q, z0 * (1 - k)); o.scale.setScalar(q.k + (s - q.k) * k); o.rotation.set(-0.12 * k, 0, w + (0.035 - w) * k); }, 'io'); ctx.sfx('drop', { pitch: -3 }); r.attach(o);
}
/** the paper comes forward inside its place, so that it passes in front of the rows */
const ahead = (q, z) => { q.z = z; for (const m of q.o.children) m.position.z = (m.z0 ??= m.position.z) + 0.95 * z / q.k; };

/** a payment falls into the block that is being filled. It waits there: nothing leaves yet */
async function fall(ctx, S, p, b, dur = 0.26) { const to = S.where(b), y = p.position.y, x = p.position.x, z = p.position.z, s = b.size * 0.15 / p.r; let shut = false; await ctx.tween(dur, k => { p.position.set(x + (to.x - x) * k, y + (to.y - y) * k, z + (to.z - z) * k); p.scale.setScalar(1 + (s - 1) * k); if (k > 0.7 && !shut) { shut = true; ctx.sfx('drop'); } }, 'in'); p.visible = false; b.show(b.pays, true); }
const wake = (ctx, r) => quiet(ctx.tween(1.1, (k, t) => { for (const b of r.list) b.lit(0.62 * Math.exp(-Math.pow((b.at / r.n * 1.15 - t * 1.4 + 0.1) * 3.6, 2))); }, 'lin').then(() => r.list.forEach(b => b.lit(0))));

export const LAND = {
  /** Core: it goes in, and that is all */
  async core(ctx, S, M, p) { const r = M.rows.core, b = r.block(0), top = S.where(b).add(V(0, r.F.size * 0.92, 0.1)); await p.fly(top, { dur: 0.45, arc: 0.15 }); await fall(ctx, S, p, b); wake(ctx, r); },
  /** NEVM: a rule stands in front of the block, the payment goes through it */
  async nevm(ctx, S, M, p) {
    const r = M.rows.nevm, b = r.block(0), s = r.F.size * 0.40, B = S.where(b), g = S.add(new Gate(S)); ctx.offs.push(() => g.dispose()); g.sill.visible = false; g.position.copy(B).add(V(-0.02, -r.F.size * 0.46, r.F.size * 0.5 + 0.40)); const mid = g.position.clone().add(V(0, 0.52 * s, 0.75));
    quiet(ctx.tween(0.35, k => g.scale.setScalar(Math.max(0.001, s * k)), 'back')); ctx.sfx('open'); await p.fly(mid, { dur: 0.5, arc: 0.1 }); const z = mid.z, k0 = Math.min(1, 0.40 * s / p.r); quiet(ctx.tween(0.5, k => g.ok(k), 'out')); await ctx.tween(0.55, k => { p.position.z = z + (B.z - z) * k; p.scale.setScalar(k0 + (1 - k0) * (1 - Math.min(1, k * 3))); }, 'io'); ctx.sfx('good'); p.visible = false; b.show(b.pays, true); wake(ctx, r); quiet(ctx.wait(1.4).then(() => ctx.tween(0.45, k => g.scale.setScalar(Math.max(0.001, s * (1 - k))), 'in')).then(() => { g.visible = false; }));
  },
  /** zkSYS: one payment becomes many small ones, and they all go into the same block */
  async zk(ctx, S, M, p) {
    const r = M.rows.zk, b = r.block(0), B = S.where(b), top = B.clone().add(V(0, 1.05, 0.25)), N = 26, geo = new THREE.SphereGeometry(0.048, 20, 14), beads = S.add(new THREE.InstancedMesh(geo, new THREE.MeshStandardMaterial({ color: '#ffb42a', roughness: 0.22, metalness: 0.1, emissive: '#7a3a00', emissiveIntensity: 0.55 }), N)); beads.frustumCulled = false; beads.castShadow = true; beads.raycast = () => {}; ctx.offs.push(() => { geo.dispose(); beads.material.dispose(); beads.dispose(); });
    await p.fly(top, { dur: 0.45, arc: 0.15 }); p.visible = false; ctx.sfx('ring', { pitch: 9 }); b.show(0, false); const m = new THREE.Matrix4(), v = V(0, 0, 0), A = Array.from({ length: N }, (_, i) => { const a = i * 2.39996, q = Math.sqrt((i + 0.5) / N) * 0.42; return V(Math.cos(a) * q, Math.sin(a) * q * 0.72, 0.10 * Math.sin(i * 1.7)); }); let got = 0;
    await ctx.tween(1.5, (k, t) => { let n = 0; for (let i = 0; i < N; i++) { const open = clamp(t / 0.22), d = clamp((t - 0.24 - i * 0.022) / 0.20), e = 1 - Math.pow(1 - open, 3); if (d >= 1) { n++; m.makeScale(0, 0, 0); } else { v.copy(A[i]).multiplyScalar(e); v.lerp(V((i % 5 - 2) * 0.035, -1.05, -0.25), d * d); v.y += 0.25 * Math.sin(d * Math.PI) * (1 - d); m.makeTranslation(top.x + v.x, top.y + v.y, top.z + v.z); } beads.setMatrixAt(i, m); } beads.instanceMatrix.needsUpdate = true; if (n > got) { got = n; if (n % 3 === 1) ctx.sfx('tick', { pitch: n / 2 }); b.show(Math.min(10, Math.ceil(n / N * 10)), n > 2); b.lit(0.22); } }, 'lin');
    beads.visible = false; b.show(10, true); ctx.sfx('lock'); wake(ctx, r);
  },
};

/** the contract that holds the limit takes its place on the row of NEVM, in front of the block that is being filled: every payment of this row goes through it */
export async function guard(ctx, S, M) {
  const r = M.rows.nevm, s = r.F.size * 0.40, g = new Gate(S); ctx.offs.push(() => g.dispose()); g.sill.visible = false; g.scale.setScalar(0.001); g.position.set(r.right - 0.02, -r.F.size * 0.46, r.F.size * 0.5 + 0.40); r.add(g); ctx.sfx('open');
  await ctx.tween(0.4, k => g.scale.setScalar(Math.max(0.001, s * k)), 'back'); ctx.sfx('good'); await ctx.tween(0.45, k => g.ok(k), 'out'); await ctx.tween(1.4, k => g.ok(1 - 0.7 * k), 'io');
}
