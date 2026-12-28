// Chapter 2. What makes a payment final: groups of 400 Sentries sign a block, three lighthouses out of four close a lock on it, and everything below is safe. Without them the chain goes on, without new locks.
import { stage, Links } from '../core/stage.js';
import { THREE, glow } from '../core/kit.js';
import { landmark, crew } from './set_phares.js';
import { Crowd, Ray, Eyelet, Rain, Seal, Lead, places, wave } from './phares_parts.js';
import { meet } from './meet.js';
import { text, where } from './phares_text.js';

/** a lock is seen from a little below, so that it always reads as a ring */
const TILT = 0.40;
const V = (x, y, z) => new THREE.Vector3(x, y, z), clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), NEED = 240, MINT = '#2fd9a8';

async function play(ctx) {
  const S = stage(ctx), port = ctx.portrait, flat = !port && innerHeight < 480, L = ctx.isle.landmark, T = L.towers, low = ctx.app.quality === 'low', say = (k, who = 'vega') => ctx.say(k, { who }), go = p => { p.catch(() => {}); }; S.steps = 5; S.calm(0.94, { r0: 72, r1: 110 }); // the far islands and their rocks melt into the morning mist: behind the lesson there is only the sea and the sky
 
  // where the four small lighthouses stand for the whole lesson, and their size. The first one is lit first
  const SIZE = port ? 0.36 : 0.43, SPOT = port ? [[-1.95, -1.6], [-4.05, -11.5], [4.05, -11.5], [1.95, -1.6]] : [[-8.7, -2], [-2.9, -2], [2.9, -2], [8.7, -2]], eye = i => T[i].eye.clone().multiplyScalar(SIZE).add(V(SPOT[i][0], 0, SPOT[i][1])), tall = i => (T[i].h + 2.45) * SIZE;
  L.take(); ctx.offs.push(() => L.reset()); const { vega } = crew(ctx, { vega: port ? [-5.3, 0, -1.2, 0.7] : [-12.0, 0, -0.9, 0.62], size: 1.05 }); await meet(ctx, S, vega);

  // 1. one lantern is a Sentry, 400 of them stand around a lighthouse, 240 light it
  const [tx, tz] = SPOT[0], foot = V(tx, 0, tz); let P = S.board({ at: port ? [tx, 1.95, tz] : [tx + 1.0, flat ? 1.35 : 1.95, tz], tall: 84, wide: flat ? 70 : 88 }); S.board({ at: port ? [tx + 0.1, 1.5, tz + 1] : [tx - 0.2, flat ? 1.1 : 1.5, tz], tall: 104, wide: flat ? 84 : 102 }).look({ dur: 1.7, pitch: port ? 0.2 : 0.16, fov: 34 });
  const list = places(port ? 0.80 : 1.0, port ? 2.14 : 2.75), h = port ? 0.185 : 0.215, crowd = new Crowd(list, { size: h, low }), seat = V(...list[0].slice(0, 3)).add(foot), one = S.lanterns([[0, 0, 0]]), near = port ? V(tx + 0.75, 0, tz + 2.6) : V(tx + 2.3, 0, tz + 1.5), big = port ? 1.05 : 1.15;
  crowd.position.copy(foot); crowd.up.fill(0); crowd.place().visible = false; ctx.add(crowd); ctx.offs.push(() => crowd.dispose()); one.position.copy(near); one.scale.setScalar(big); one.visible = false;
  await ctx.wait(0.8); L.put(0, tx, tz, SIZE); L.rise(0); await ctx.wait(0.55); go(S.enter(one)); await ctx.wait(0.35); ctx.sfx('lamp'); go(ctx.tween(0.5, k => one.set(0, 'mint', k))); await say('p1');
  P.look({ dur: 1.9, pitch: 0.36, fov: 34 }); crowd.visible = true; ctx.sfx('open'); go(ctx.tween(1.1, (k, t) => { one.position.lerpVectors(near, seat, k).y += Math.sin(Math.PI * t) * 0.5; one.scale.setScalar(big + (h - big) * k); }, 'io'));
  go(ctx.wait(0.3).then(() => ctx.tween(1.6, (_, t) => { list.forEach((p, i) => { const u = clamp((t * 1.6 - p[3] * 0.10 - p[4] * 0.08) / 0.5) - 1; crowd.up[i] = i ? 1 + 2.4 * u * u * u + 1.4 * u * u : 0; }); crowd.place(); }, 'lin'))); await say('p2');
  // the light grows from the centre, ring after ring
  const spot = new THREE.Object3D(); spot.position.set(tx + 1.17 * SIZE, eye(0).y, tz); ctx.add(spot); const count = S.label(spot, 'l1', { side: 'r', r: 0.16, vars: { n: 1 } }); let n = 1;
  await hold(S, V(tx, tall(0) * 0.42, tz + 0.5), { key: 'o1', miss: 'e1', time: 2.3, onTick(k) { const f = 1 + (NEED - 1) * (k * k * 0.35 + k * 0.65), m = Math.min(NEED, Math.floor(f)); for (let i = 1; i < Math.min(NEED, m + 14); i++) crowd.light(i, clamp((f - i) / 12)); if (m >> 3 !== n >> 3) ctx.sfx('tick', { pitch: Math.floor(m / 24) }); n = m; count.set(ctx.t('l1', { n })); } });
  for (let i = 1; i < NEED; i++) crowd.light(i, 1); count.set(ctx.t('l1', { n: NEED })); T[0].set(1); ctx.sfx('great'); ctx.glee?.(0.4); let turn = port ? 0.5 : 0.9; const sweep = ctx.on(dt => { turn += dt * 0.42; T[0].aim(V(Math.sin(turn), 0, Math.cos(turn)).multiplyScalar(6).add(eye(0)), 0.6); }); await ctx.wait(0.7); await say('p3');

  // 2. two more lighthouses: three rays, one lock, and everything below is safe
  S.unlabel(); sweep(); T[0].aim(null); go(ctx.tween(0.55, (_, t) => { list.forEach((p, i) => { crowd.up[i] = i ? 1 - clamp(t * 1.8 - (7 - p[3]) * 0.1) : 0; }); crowd.place(); one.scale.setScalar(Math.max(0.001, h * (1 - t))); }, 'lin').then(() => { crowd.visible = one.visible = false; }));
  P = S.board({ at: [0, port ? 5.25 : 5.26, 0], tall: 50, wide: 45 }); const shot = o => (flat ? S.board({ at: [0, 5.1, 0], wide: 40 }) : P).look({ dur: 1.7, pitch: port ? 0.17 : 0.12, fov: port ? 38 : 34, ...o }), A = S.chain({ at: port ? [0, 1.25, 0] : P([0, 0], [73.7, 17]), size: port ? 1.25 : 2, first: 3001, count: 5, max: 5 }), [b1, , , , b5] = A.blocks, more = S.add(new Links({ size: A.size, cut: () => A.blocks.slice(-1) })); more.u.uHead.value = 0.55; shot();
  b1.show(5, true); let on = 0, goal = 1; ctx.on(dt => { const e = A.blocks.at(-1); on += (goal - on) * Math.min(1, dt * 4); more.k(on * (1 - (e.gone || 0))); more.set([e.position, e.position.clone().addScaledVector(A.dir, A.step * 0.98)]); }); for (const b of A.blocks) b.gone = 1; A.settle(); A.line.k(0);
  await ctx.wait(0.7); go(ctx.tween(0.7, k => A.line.k(k))); A.blocks.forEach((b, i) => go(ctx.wait(i * 0.1).then(() => ctx.tween(0.5, k => { b.gone = 1 - k; }, 'out')))); await ctx.wait(0.55); for (const i of [1, 2, 3]) { L.put(i, ...SPOT[i], SIZE); L.rise(i); await ctx.wait(0.14); }
  const rays = [], shine = async i => { const r = new Ray(eye(i), b5.position.clone().add(port ? V(Math.sign(SPOT[i][0]) * A.size * 0.49, -A.size * 0.28, 0) : V((i - 2) * A.size * 0.2, -A.size * 0.48, 0)), { width: port ? 0.045 : 0.06 }); rays.push(r); S.add(r); ctx.offs.push(() => r.dispose()); r.k(1); await ctx.tween(0.42, k => r.go(k), 'io'); ctx.sfx('ring', { pitch: rays.length * 2 }); await ctx.tween(0.3, k => b5.lit(0.15 * rays.length + 0.5 * (1 - k)), 'out'); };
  await ctx.wait(0.75); go(shine(0)); const dark = [1, 2, 3], body = i => { const o = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.62, tall(i), 12), new THREE.MeshBasicMaterial({ visible: false })); o.position.set(SPOT[i][0], tall(i) / 2, SPOT[i][1]); return ctx.add(o); }, hit = dark.map(body);
  for (const j of [0, 1]) { const k = await touch(S, hit, { key: j ? null : 'o2', keep: true, look: (q, v) => T[dark[q]].now(v ? 0.22 : 0) }), i = dark[k]; hit.splice(k, 1); dark.splice(k, 1); if (j) ctx.objective(null); T[i].set(1); ctx.sfx('lamp', { pitch: j + 1 }); await shine(i); }
  await shut(S, A, b5, { rays }); S.label(b5, 'l2', { side: port ? 'r' : 't', r: port ? 1.1 : 1.05 }); await ctx.wait(0.35); go(ctx.tween(0.8, k => rays.forEach(r => r.k(1 - k)))); await run(S, A, b5); const gold = pearlLight(ctx, b1); await say('p4'); await say('p5', 'nova');

  // 3. the cheater comes back: a lock outranks work
  S.unlabel(); T.forEach((_, i) => L.rise(i, false)); go(A.shiftTo(port ? [-1.68, 1.5, 0] : P([0, 0], [77, flat ? 76 : 72]), 1.3)); await ctx.wait(0.75);
  const up = flat ? 2.75 : 3.2, R = S.chain({ kind: 'bad', axis: port ? 'y' : 'x', size: port ? 1.3 : 2, gap: 0.5, first: 0, count: 3, max: 4, numbers: false, at: port ? [2.0, 1.45, 0] : [2.3 + 6, up, 0] }), lead = new Lead(port ? [[0, 0, 0], [0.75, 0.05, 0], [1.85, 0.25, 0], [2.0, 1.45, 0]] : [[0, 0, 0], [0.1, up * 0.42, 0], [0.35, up * 0.91, 0], [2.3, up, 0]], port ? 0.18 : 0.24, { size: R.size, cut: () => [R.blocks[0]] }); R.add(lead); R.blocks.forEach(b => b.heavy(1)); R.r = 0.2;
  const tail = R.blocks[0], head = R.blocks[2]; ctx.on(() => { if (R.parent) { R.line.set([tail.position, head.position]); R.line.u.uTail.value = 0; } }); const rest = port ? V(-0.2, 0.95, 0) : P([0, 0], [24.5, flat ? 52 : 47]); R.position.copy(rest); R.blocks.forEach(b => { b.gone = 1; }); R.line.k(0); lead.k(0); R.settle();
  ctx.sfx('thunder'); go(ctx.tween(0.9, k => { R.position.copy(rest).y -= 1.4 * (1 - k); R.blocks.forEach(b => { b.gone = 1 - k; }); R.line.k(k); lead.k(k); }, 'out')); S.label(head, 'l3', { side: port ? 't' : 'r', r: port ? 0.8 : 1.15 }); await ctx.wait(0.6);
  const ring = S.add(new Eyelet(port ? 0.16 : 0.22)); ring.position.copy(b1.position).addScaledVector(A.dir, -A.size * 0.5 - (port ? 0.42 : 0.62)); let show = 0, want = 1; ctx.on((dt, t) => { show += (want - show) * Math.min(1, dt * 6); ring.scale.setScalar(Math.max(0.001, show)); ring.tick(t, show); ring.visible = show > 0.01; }); await say('p6');
  await S.slide(R, { obj: aim(ctx, R, ring), radius: 74 }, { key: 'o3', miss: 'e2' }); const p0 = R.position.clone(); await ctx.tween(0.14, k => R.position.lerpVectors(p0, ring.position, k), 'in'); S.unlabel();
  ctx.sfx('lock'); ctx.cam.shake(0.25); wave(ctx, S.g, ring.position, port ? 0.5 : 0.8, port ? 2.2 : 3.4); want = 0; for (const [j, b] of [...A.blocks].reverse().entries()) go(ctx.wait(j * 0.05).then(() => ctx.tween(0.7, k => b.lit(0.75 * (1 - k)), 'out')));
  const p1 = R.position.clone(), off = port ? V(1.5, 0.35, 0) : V(1.9, 1.5, 0); await ctx.tween(0.5, k => { R.position.copy(p1).addScaledVector(off, k); }, 'out'); const p2 = R.position.clone(); go(ctx.tween(1.0, (k, t) => { R.position.copy(p2).y -= 1.8 * t * t; lead.k(1 - k); }, 'lin')); go(R.abandon({ dur: 1.0 }).then(() => { R.visible = false; })); await ctx.wait(0.45); await say('p7');

  // 4. the storm: blocks without locks, then one lock for all of them
  const E = ctx.env, rain = S.add(new Rain()), two = port ? [1, 2] : [0, 3]; ctx.app.post.dry = true; ctx.offs.push(() => { E.stormTarget = 0; ctx.app.post.dry = false; rain.dispose(); }); gold(0.5); goal = 0; for (const i of two) { L.put(i, ...SPOT[i], SIZE); T[i].now(1); L.rise(i); }
  P = S.board({ at: [0, port ? 5.75 : 5.26, 0], tall: 44, wide: 45 }); port ? S.board({ at: [0, 4.0, 0], tall: 68 }).look({ dur: 1.5, pitch: 0.055, fov: 38 }) : shot({ dur: 1.5, pitch: 0.06 }); A.want = port ? -3005 : -3009; go(A.shiftTo(port ? [0, 1.25, 0] : P([0, 0], [73.7, flat ? 40 : 38]), 1.4)); E.stormTarget = 0.72; ctx.sfx('thunder'); const old = A.locks[0]; if (port) go(ctx.tween(1.4, k => { old.rotation.x = -TILT + (TILT + 0.22) * k; old.position.y = A.size * (0.13 + 0.06 * k); })); go(ctx.tween(1.6, k => rain.set(k))); await ctx.wait(1.0); for (const i of two) { T[i].set(0); ctx.sfx('close'); await ctx.wait(0.3); }
  const ham = S.hammer({ size: port ? 0.8 : 1.35 }), top = i => A.place(i).add(V(0, A.size / 2, 0)), above = i => top(i).add(V(0, port ? 0.62 : 0.85, 0)); let nx = 3006, ghost = null; const come = () => { ghost = S.block({ n: S.num(nx), size: A.size, pays: 5, seed: nx }); ghost.position.copy(A.place(nx)).add(V(0, port ? 0.3 : 0.4, 0)); ghost.fade(1); const g = ghost; go(ctx.tween(0.28, k => { if (!g.chain) g.fade(0.999 * (1 - k)); }, 'out')); };
  ham.position.copy(above(3006)); ctx.sfx('whoosh', { d: 0.4 }); go(S.enter(ham)); come(); A.wait(1); await say('p8'); if (port) shot({ dur: 1.6, pitch: 0.08 }); const N = 4, time = 3.2, work = [];
  await hold(S, above(3006), { key: 'o4', miss: 'e3', time, onTick(k) { while (work.length < N && k * time >= work.length * 0.8 + 0.04) { const i = 3006 + work.length, a = (ham.rest ||= ham.position.clone()); work.push(ham.strike(top(i), () => { ctx.sfx('hammer'); ctx.cam.shake(0.18); a.copy(above(Math.min(3009, i + 1))); nx = i + 1; const g = ghost; if (i < 3009) go(ctx.wait(0.4).then(come)); go(A.hook(g, { slide: false, dur: 0.14 })); if (i < 3009) A.wait(1); }, { back: i < 3009 })); } } });
  await work.at(-1); go(S.leave(ham)); await say('p9'); E.stormTarget = 0; ctx.sfx('open'); go(ctx.tween(1.4, k => rain.set(1 - k))); for (const i of two) T[i].set(1);
  go((async () => { await ctx.wait(0.25); go(ctx.tween(0.5, k => old.fade(k))); goal = 1; const b = await A.push({ seed: 3010 }, { from: port ? [0, 2.4, 0] : [2.4, 2.0, 0] }); await shut(S, A, b); await run(S, A, b, 5); })()); await ctx.wait(0.7); await say('p10');

  // 5. tomorrow: the same lock, made of fingerprints
  T.forEach((_, i) => L.rise(i, false)); goal = 0; go(ctx.tween(0.7, k => { for (const b of A.blocks) b.gone = k; A.line.k(1 - k); }).then(() => { A.visible = more.visible = false; }));
  P = S.board({ at: [0, 4.2, 0], tall: 62, wide: 62 }); P.look({ dur: 1.6, pitch: 0.10, fov: 32 }); const seal = S.add(new Seal(port ? 2.25 : 2.7)), mid = P([50, 40], [50, 46]); ctx.offs.push(() => seal.dispose()); seal.position.copy(mid); seal.rotation.x = 0.44; ctx.on((dt, t) => { seal.rotation.y = Math.sin(t * 0.5) * 0.24; seal.position.y = mid.y + Math.sin(t * 0.9) * 0.05; }); seal.visible = false; await ctx.wait(0.5); await S.enter(seal, { dur: 0.9 });
  const under = new THREE.Object3D(); under.position.copy(mid); ctx.add(under); S.label(under, 'l4', { side: 'b', r: port ? 1.72 : 2.05 }); await say('p11'); await touch(S, [seal], { key: 'o5', tol: 1e5 });
  let q = 0; await ctx.tween(1.6, k => { seal.wave(k); if (Math.floor(k * 14) !== q) { q = Math.floor(k * 14); ctx.sfx('tick', { pitch: q }); } }, 'sine'); await ctx.tween(0.55, k => seal.line(k), 'io'); await ctx.tween(0.4, k => seal.arc(0.9 + 0.1 * k), 'in'); ctx.sfx('lock'); wave(ctx, S.g, V(0, mid.y - (port ? 0.95 : 1.2), port ? 2.0 : 2.5), 0.3, 1.3); go(ctx.tween(0.7, k => { seal.flash(1 - k); seal.clasp.scale.setScalar(seal.r * (1 + 0.14 * Math.sin(k * Math.PI))); }, 'out')); await ctx.wait(0.4); await say('p12');
  S.unlabel(); await ctx.quiz({ q: 'q', a: ['q1', 'q2', 'q3'], ok: 0, why: 'why' }); return {};
}

/** keeps the finger down until it is full. Letting go only stops the count, and says so once */
export async function hold(S, o, { miss, onTick, ...rest }) { const c = S.ctx; let k = 0, last = 0, told = true; const off = c.on(() => { if (!told && k < 0.97 && c.time - last > 0.35) { told = true; c.toast(miss); } }); await S.press(o, { ...rest, back: 0, onTick(q, dt) { k = q; last = c.time; if (q > 0.04) told = false; onTick(q, dt); } }); off(); c.ui.unsay?.(); }
/** touch one of several things, also with the arrows and the space bar. look(index, chosen) shows which one the arrows have reached */
async function touch(S, list, { look, ...o }) {
  const c = S.ctx, was = c.onKey; let at = -1; const see = i => { if (at >= 0) look?.(at, false); at = i; if (i >= 0) look?.(i, true); };
  c.onKey = k => { if (c.ui.dlg || document.querySelector('#card')) return false; const d = /^Arrow(Right|Down)$/.test(k) ? 1 : /^Arrow(Left|Up)$/.test(k) ? -1 : 0; if (d && list.length > 1) { see(at < 0 ? (d > 0 ? 0 : list.length - 1) : (at + d + list.length) % list.length); c.sfx('hover'); return true; } if (k !== ' ' && k !== 'Enter') return false; c.app.input.items.find(i => i.obj === list[Math.max(0, at)] && i.onTap)?.onTap(c.app.input); return true; };
  const go = S.pick(list, o); if (c.hint) c.hint.do = () => c.onKey?.(' '); const i = await go; c.onKey = was; see(-1); return i;
}
/** the picture of the game: the rays give all their light, the ring closes from behind, the clasp clicks */
export async function shut(S, A, b, { rays = [] } = {}) {
  const c = S.ctx, K = A.ring(b); K.ring.rotation.y = Math.PI; K.rotation.x = -TILT; if (rays.length) { c.sfx('charge', { d: 0.5 }); await c.tween(0.45, k => { rays.forEach(r => r.pulse(k)); b.lit(0.45 + 0.4 * k); }, 'in'); rays.forEach(r => r.pulse(-1)); }
  await c.tween(0.5, k => { K.set(k); b.lit(0.85 * (1 - k)); }, 'io'); await c.tween(0.12, k => K.clip(1.5 - 0.5 * k), 'in'); c.sfx('lock'); c.cam.shake(0.16); wave(c, K, V(0, 0, 0), K.R, K.R * 2.1, true); const f = glow('#c9ffec', b.size * 1.5, 0.9); f.position.set(0, 0, K.R + 0.1); K.add(f); c.tween(0.55, k => { f.material.opacity = 0.9 * (1 - k); f.scale.setScalar(b.size * (1.5 + k)); K.m.emissiveIntensity = 0.42 + 1.1 * (1 - k); }, 'out').then(() => { f.removeFromParent(); f.material.dispose(); }, () => {}); await c.wait(0.3);
}
/** the mint light runs down the chain like water, block after block, as far as `n` blocks */
export async function run(S, A, b, n = 5) {
  const c = S.ctx, L = []; for (let q = b; q && L.length < n; q = A.blocks.find(x => x.i === q.i - 1)) L.push(q); const bead = glow('#8dffd8', A.size * 1.3, 0); S.add(bead); const step = 0.17;
  const way = A.safe ||= S.thread([[0, 0, 0], [1, 0, 0]], { color: '#06bd87', core: '#8dffdc', width: A.size * 0.042, tail: 0.10 }); way.from(-1).go(0); way.top = b; if (!way.on) { way.on = true; way.renderOrder = 3; c.on(() => { const e = way.top.position, l = A.line.pts[0]; way.set([e, l]); way.k((A.visible ? 1 : 0) * A.line.u.uK.value); way.u.uTail.value = 0; way.u.uHead.value = 0.05; }); }
  L.forEach((q, j) => c.wait(j * step).then(() => { c.sfx('tick', { pitch: 7 - j }); const e = q.u.uC.value, e0 = e.clone(), e1 = new THREE.Color('#6dffd2'); return c.tween(0.5, k => { q.mint(k); e.lerpColors(e0, e1, k); q.lit(0.55 * Math.sin(k * Math.PI)); }, 'out'); }).catch(() => {}));
  await c.tween(step * (L.length - 1) + 0.12, (_, t) => { way.go(t * 1.02); const x = t * (L.length - 1), i = Math.min(L.length - 2, Math.floor(x)); bead.position.lerpVectors(L[i].position, L[i + 1].position, x - i); bead.position.z += A.size * 0.62; bead.material.opacity = 0.75 * Math.min(1, t * 6, (1 - t) * 6); }, 'lin'); bead.removeFromParent(); bead.material.dispose();
}
/** our pearl answers: a soft golden light in its block. Returns the way to dim it */
export function pearlLight(c, b) { const g = glow('#ffc65a', b.size * 1.5, 0), p = b.spot().sub(b.position); g.position.copy(p).setZ(b.size * 0.56); b.add(g); let k = 0, want = 0.62; c.offs.push(() => g.material.dispose()); c.on((dt, t) => { k += (want - k) * Math.min(1, dt * 3); g.material.opacity = k * (0.85 + 0.15 * Math.sin(t * 2.2)) * (1 - (b.gone || 0)); }); c.sfx('good'); c.glee?.(0.5); return v => { want = v; }; }
/** the branch is caught by any of its blocks: what counts is where its hook is, not where the finger is */
function aim(c, o, to) { const a = new THREE.Object3D(), u = V(0, 0, 0), v = V(0, 0, 0), cam = c.app.camera; c.add(a); c.on(() => { a.position.copy(to.position); if (!c.app.input.ptr.down) return; c.stage.localToWorld(u.copy(o.position)).project(cam); c.stage.localToWorld(v.copy(to.position)).project(cam); v.x += c.pointer.x / innerWidth * 2 - 1 - u.x; v.y += 1 - c.pointer.y / innerHeight * 2 - u.y; a.position.copy(c.stage.worldToLocal(v.unproject(cam))); }); return a; }

export const level = { id: 'phares', steps: 5, dock: [15, 1.5, 44], cast: { vega: { fr: 'Vega, gardienne des phares', en: 'Vega, keeper of the lights', color: '#e2a63a' } }, where, text, landmark, play };
