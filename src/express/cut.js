// Third move, same place: SLICE. The cheater's chains come down on both sides, the finger cuts them. The heaviest one comes last, nobody touches anything, and the lock is enough.
import { THREE, glow } from '../core/kit.js';
import { Links } from '../core/stage.js';
import { EYE } from '../core/stage_metal.js';
import { Finger } from '../core/stage_pieces.js';
import { clamp, damp, lerp } from '../core/noise.js';
import { Rain, wave } from '../levels/phares_parts.js';
import { ring } from './mine.js';
import { post } from './props.js';
import { shatter, spill, sparks, warm } from './shatter.js';
import { V, go } from './guard.js';

const ease = k => k * k * (3 - 2 * k), MINTS = ['#eafff7', '#8dffdc', '#2fd9a8'];
/** distance between the segments ab and cd */
const apart = (ax, ay, bx, by, cx, cy, dx, dy) => { const o = (px, py, qx, qy, rx, ry) => (qx - px) * (ry - py) - (qy - py) * (rx - px); if (o(ax, ay, bx, by, cx, cy) * o(ax, ay, bx, by, dx, dy) < 0 && o(cx, cy, dx, dy, ax, ay) * o(cx, cy, dx, dy, bx, by) < 0) return 0; const f = (px, py, qx, qy, rx, ry) => { const ux = rx - qx, uy = ry - qy, t = clamp(((px - qx) * ux + (py - qy) * uy) / (ux * ux + uy * uy || 1)); return Math.hypot(px - qx - ux * t, py - qy - uy * t); }; return Math.min(f(ax, ay, cx, cy, dx, dy), f(bx, by, cx, cy, dx, dy), f(cx, cy, ax, ay, bx, by), f(dx, dy, ax, ay, bx, by)); };

/** the trace of the finger: one fine white line, pointed at both ends, with a breath of shade so that it reads on a pale sky too. Drawn on the lens */
export class Trace extends THREE.Mesh {
  constructor(N = 48) {
    const g = new THREE.BufferGeometry(), I = []; for (let i = 0; i < N - 1; i++) I.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 6), 3)); g.setAttribute('aK', new THREE.BufferAttribute(new Float32Array(N * 6), 3)); g.setIndex(I);
    super(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, depthTest: false, toneMapped: false, side: THREE.DoubleSide, forceSinglePass: true, vertexShader: 'attribute vec3 aK; varying vec3 vK; void main(){ vK = aK; gl_Position = vec4(position.xy, 0.0, 1.0); }', fragmentShader: `varying vec3 vK; void main(){ float d = abs(vK.x)*vK.z, w = max(vK.y*3.2, 0.001), a = smoothstep(w + 0.9, w - 0.6, d)*min(1.0, vK.y*4.0), s = exp(-pow(d/(w + 5.0), 2.0)*1.6)*0.30*vK.y; float o = a + s*(1.0 - a); if (o < 0.004) discard; gl_FragColor = vec4(mix(vec3(0.05, 0.10, 0.24), vec3(2.6, 2.5, 2.35), a/max(o, 1e-3)), o); }` })); this.N = N; this.frustumCulled = false; this.renderOrder = 60; this.visible = false; this.raycast = () => {}; }
  /** pts: [x, y, time], the oldest first, in pixels */
  draw(pts, now, life) {
    while (pts.length && now - pts[0][2] > life) pts.shift(); const L = pts.slice(-this.N), n = L.length, w = innerWidth, h = innerHeight, P = this.geometry.attributes.position, K = this.geometry.attributes.aK, R = 13; this.visible = n > 1; if (n < 2) return;
    for (let i = 0; i < n; i++) { const a = L[Math.max(0, i - 1)], b = L[Math.min(n - 1, i + 1)], [x, y, t] = L[i], d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, dx = (b[0] - a[0]) / d, dy = (b[1] - a[1]) / d, k = clamp(1 - (now - t) / life) ** 0.8 * Math.min(1, (n - 1 - i) / 2 + 0.25); for (const s of [0, 1]) { const q = (s ? 1 : -1) * R; P.setXYZ(i * 2 + s, (x - dy * q) / w * 2 - 1, 1 - (y + dx * q) / h * 2, 0); K.setXYZ(i * 2 + s, s ? 1 : -1, k, R); } }
    this.geometry.setDrawRange(0, (n - 1) * 6); P.needsUpdate = K.needsUpdate = true;
  }
}

export async function defend(ctx, xp, G) {
  const { app, ui, env, cam } = ctx, { S, A, T, port, flat, low, size } = G, calm = app.reduced, dom = app.input.dom;
  if (!A.blocks.length) { G.look(calm ? 0.8 : 1.6, true); await ctx.wait(0.5); for (let j = 0; j < 5; j++) { go(G.add(j, { dur: 0.45 })); await ctx.wait(0.1); } await ctx.wait(0.9); G.ready(); await ctx.wait(0.9); } // the game starts again here

  warm(ctx, ctx.stage);
  // the lighthouses go down, the sky darkens far away, and the view opens above the lock
  const lockAt = A.blocks.at(-1).position.clone(), P = S.board(port ? { at: [0, 6.5, 0], tall: 45 } : { at: [lockAt.x - 0.12 * 1180 / 40, lockAt.y + 0.28 * 430 / 40, 0], wide: 40 }), shot = (d, tale = true) => (low && tale ? S.board({ at: [0, 5.05, 0], tall: 44 }) : port && !low && !tale ? S.board({ at: [0, 7.35, 0], tall: 45 }) : P).look({ dur: d, pitch: port ? 0.13 : 0.10, fov: port ? 38 : 34 }), rain = S.add(new Rain({ w: 120, h: 40, at: [0, 14, -34] }));
  app.post.dry = true; ctx.offs.push(() => { env.stormTarget = 0; app.post.dry = false; rain.dispose(); }); env.target = 0.68; env.stormTarget = 0.55; ctx.audio.setMood(1); ctx.sfx('thunder'); go(G.raise(false)); if (flat) go(ctx.tween(0.6, k => G.vega.scale.setScalar(Math.max(1e-3, 1 - k))).then(() => { G.vega.visible = false; })); // sideways she would be cut by the edge
  go(ctx.tween(2, k => rain.set(k * 0.5))); go(shot(calm ? 0.8 : 1.9));
  // our node: one small lantern beside the block of our payment. It flares each time it refuses something
  const tall = port ? 1.5 : 2.2, node = S.lanterns([[0, -0.42 * tall, 0]], { size: tall }), seat = port ? V(-2.3, 0.42 * tall, 0) : P([8.5, 78]); let lamp = 0, flare = 0; node.visible = false; if (!port) { const h = +(seat.y - 0.42 * tall).toFixed(2), Q = S.add(post(h)); Q.position.set(seat.x, -h - 0.4, seat.z); go(ctx.tween(calm ? 0.5 : 1.3, k => { Q.position.y = (-h - 0.4) * (1 - k); }, 'out')); } // in the open air it stands on a post
  ctx.on(dt => { flare = damp(flare, 0, 2.6, dt); node.set(0, 'blue', lamp * Math.min(1, 0.62 + 0.5 * flare)); node.halos[0].material.opacity *= 1 + 1.4 * flare; });
  await ctx.wait(calm ? 0.4 : 0.9); node.visible = true; go(ctx.tween(0.7, k => { node.position.copy(seat).y += 1.6 * (1 - k); node.scale.setScalar(0.3 + 0.7 * k); }, 'out').then(() => { ctx.sfx('lamp'); return ctx.tween(0.5, k => { lamp = k; }, 'out'); })); S.label(node, 'node', { side: 't', r: tall * 0.5 });

  // ---------- the red chains ----------
  const body = port ? 1.46 : 2.45, step = body * 1.6, chains = [], q = V(), v = V(), e0 = V(), e1 = V(), pace = () => rate; let rate = 1, open = false, last = false, cuts = 0, soft = 1, lone = false, told = false, slow = 0, since = 0;
  /** the eye bolt of a block: end = 1 the one that leads, -1 the one its chain holds it by */
  const eye = (b, end, f, o) => o.set(port ? 0 : (f.side === 'l' ? 1 : -1) * end, port ? -end : 0, 0).multiplyScalar(body * (0.5 + EYE)).applyAxisAngle(Z, b.rotation.z).add(b.position);
  /** two ways down, one on each side of the lock: never over our chain */
  const WAY = { l: [[[-22, -10], [-6, 22]], [[7, 5], [24, 23]], [[20.5, 20], [43, 34]], [[29.5, 34], [54.2, 54]]], r: [[[122, -10], [114, 20]], [[93, 5], [96, 23]], [[79.5, 20], [80, 36]], [[70.5, 34], [69.8, 54]]] };
  const launch = (side, { n = 2, time = 5.4, rise = 0 } = {}) => { const c = new THREE.CatmullRomCurve3(WAY[side].map(([a, b], i) => P(a, b, 0.5).add(V(0, i === 3 ? 0 : rise - (flat ? 0.75 : 0), 0))), false, 'centripetal'), f = { side, c, len: c.getLength(), s: 0, t: 0, time: time * soft * (calm ? 1.35 : 1), n, at: [], B: [], L: [], jolt: 0 }; for (let i = 0; i < n; i++) { const b = S.block({ kind: 'bad', heavy: 1, size: body / 1.16, pays: 5, seed: 31 + chains.length * 7 + i * 3 + cuts }); b.thread(port ? 'y' : 'x'); b.fade(0.999); f.B.push(b); f.L.push(S.add(new Links({ size: body, color: '#ff4a5e' })).k(0)); } /* one length of chain behind each block: from eye to eye, and the last one goes back where it came from */ chains.push(f); ctx.sfx('open', { pitch: -4 }); return f; };
  const toScreen = p => { ctx.stage.localToWorld(v.copy(p)).project(app.camera); return [(v.x * 0.5 + 0.5) * innerWidth, (0.5 - v.y * 0.5) * innerHeight]; };
  /** the blocks of a chain break one after the other, away from `at`, and its links fall. way = how everything is thrown */
  const wreck = (f, at, way, k = 1) => { f.L.forEach(l => { if (l.visible) go(spill(ctx, l, { at, push: way.clone().multiplyScalar(0.45), rate: pace })); else { l.removeFromParent(); l.dispose(); } }); f.B.map((b, i) => [b, f.at[i] ? b.position.distanceTo(at) : 1e9]).sort((a, b) => a[1] - b[1]).forEach(([b, d], i) => { if (d > 1e8) { b.removeFromParent(); b.dispose(); return; } let t = i * 0.10; const off = ctx.on(dt => { t -= dt * rate; if (t > 0) return; off(); b.fade(0); if (i) ctx.sfx('tick', { pitch: 8 - i * 2 }); go(shatter(ctx, b, { push: way, from: at, k, rate: pace, floor: 0 }).then(() => { b.removeFromParent(); b.dispose(); })); }); }); };
  /** the chain f gives way between its blocks j and j + 1 */
  const slice = (f, j, dir = null) => {
    if (f.over) return; f.over = f.cut = true; chains.splice(chains.indexOf(f), 1); cuts++; const seen = f.B.filter((_, i) => f.at[i]); j = clamp(j, 0, Math.max(0, seen.length - 2)); const a = f.B[j].position, b = f.B[Math.min(j + 1, seen.length - 1)].position, u = a.clone().sub(b).setZ(0); if (u.lengthSq() < 1e-4) u.set(f.side === 'l' ? 1 : -1, -0.6, 0); u.normalize(); const mid = a.clone().lerp(b, 0.5).setZ(body * 0.5 + 0.9);
    const x = f.side === 'l' ? -1 : 1, w0 = (dir ? dir.clone() : V(-u.y, u.x, 0)).normalize(); wreck(f, mid.clone().setZ(body * 0.3), V(x * 1.7 + clamp(w0.x * 2.6, x < 0 ? -2.6 : -0.3, x < 0 ? 0.3 : 2.6), 0.9 + Math.max(0, w0.y) * 1.6, -2.2).multiplyScalar(port ? 1 : 1.5)); sparks(ctx, mid, body); // along the stroke, never towards our chain
    // the cut itself: one white stroke in the gap, across the thread
    const w = w0.multiplyScalar(body * 1.15), s = S.thread([mid.clone().sub(w), mid.clone().add(w)], { color: '#ffffff', width: body * 0.05, tail: 0.45, head: 0.45 }), g = glow('#fff3e4', body * 1.2, 0.8); s.material.depthTest = false; s.renderOrder = 9; g.position.copy(mid); S.add(g); ctx.tween(0.32, k => { s.k((1 - k) ** 1.5); g.material.opacity = 0.75 * (1 - k); }, 'lin').then(() => { s.removeFromParent(); s.dispose(); g.removeFromParent(); g.material.dispose(); }, () => {});
    flare = 1; if (!calm) { slow = 0.30; cam.shake(0.10); } const au = ctx.audio, t = au.ctx?.currentTime ?? 0; au.noise?.(t, 0.13, 6400, 1900, 0.22, 'highpass', 0.8); au.tone?.(t, 1180 + cuts * 90, 420, 0.12, 0.08, 'triangle'); ctx.sfx('great', { pitch: Math.min(11, cuts * 2) }); xp.buzz(14);
  };
  /** the lock answers: a mint light, and the chain that touched it breaks */
  const hold = f => { f.over = true; chains.splice(chains.indexOf(f), 1); const K = A.locks[0], x = f.side === 'l' ? -1 : 1; wave(ctx, K, V(), K.R, K.R * 2, true); go(ctx.tween(0.6, k => { K.m.emissiveIntensity = 0.42 + 1.0 * (1 - k); }, 'out')); flare = 1; ctx.sfx('lock'); if (!calm) cam.shake(0.2); const at = lockAt.clone().setX(lockAt.x + x * K.R); wreck(f, at, V(x * 2.4, 1.4, -2.6).multiplyScalar(port ? 1 : 1.5), 1.1); sparks(ctx, at.clone().setZ(size * 0.5), body, 16, MINTS); if (!lone) { lone = true; ui.unsay(); ctx.toast('alone', { kind: 'good' }); } };

  // ---------- the hand ----------
  const live = () => !ctx.dead && !ui.dlg && !ui.$('#card'), ready = () => open && live() && since > 0.4, trail = [], echo = [], trace = new Trace(), ghost = new Trace(), finger = new Finger(0.3), mark = (x, y) => trail.push([x, y, ctx.time]), hits = new Map(), mouse = { t: -1 }; ctx.add(trace); ctx.add(ghost); ctx.add(finger); ctx.offs.push(() => { finger.dispose(); });
  /** everything that the stroke from 0 to 1 meets */
  const cross = (x0, y0, x1, y1, more) => { for (const f of [...chains]) { let best = 1e9, j = -1; f.at.forEach((a, i) => { if (!a) return; const b = f.at[i + 1], d = apart(x0, y0, x1, y1, a[0], a[1], (b || a)[0], (b || a)[1]); if (d <= a[2] / 2 + more && d < best) { best = d; j = b ? i : i - 1; } }); if (best < 1e9 && f.at[0]) { const d = V(x1 - x0, y0 - y1, 0); slice(f, Math.max(0, j), d.lengthSq() > 9 ? d : null); } } };
  const near = (x, y) => { let hit = null, best = 1e9; for (const f of chains) f.at.forEach((a, i) => { const d = a ? Math.hypot(x - a[0], y - a[1]) : 1e9; if (a && d < best && d < a[2] * 1.05) { best = d; hit = [f, i]; } }); return hit; };
  /** a simple touch shakes the chain, a second one breaks it */
  const poke = (x, y) => { const h = near(x, y); if (!h) return; if (h[0].poked) return slice(h[0], h[1]); h[0].poked = true; h[0].jolt = 1; ctx.sfx('close'); };
  const calmly = () => { xp.touched++; ctx.sfx('tap'); if (!told) { told = true; ctx.toast('hands'); } };
  const on = (n, o, f) => { o.addEventListener(n, f); ctx.offs.push(() => o.removeEventListener(n, f)); };
  on('pointerdown', dom, e => { if (last && live()) return calmly(); if (!ready()) return; hits.set(e.pointerId, { x: e.clientX, y: e.clientY, run: 0, t: performance.now() }); trail.length = 0; mark(e.clientX, e.clientY); });
  on('pointermove', window, e => {
    const F = hits.get(e.pointerId), pen = e.pointerType !== 'mouse', now = performance.now(); if (!ready() || !F && pen) { mouse.t = -1; return; }
    if (F) { const all = e.getCoalescedEvents?.(); for (const c of all?.length ? all : [e]) { const d = Math.hypot(c.clientX - F.x, c.clientY - F.y); F.run += d; if (F.run > (pen ? 24 : 8)) cross(F.x, F.y, c.clientX, c.clientY, pen ? 14 : 8); mark(c.clientX, c.clientY); F.x = c.clientX; F.y = c.clientY; } mouse.t = -1; return; }
    // a quick mouse cuts without its button; after a silence (it left the window) the way it made does not count
    const dt = now - mouse.t, d = Math.hypot(e.clientX - mouse.x, e.clientY - mouse.y); if (mouse.t > 0 && dt < 120 && d / Math.max(4, dt) > 0.55) { cross(mouse.x, mouse.y, e.clientX, e.clientY, 8); mark(e.clientX, e.clientY); } Object.assign(mouse, { x: e.clientX, y: e.clientY, t: now });
  });
  const up = e => { const F = hits.get(e.pointerId); if (!F) return; hits.delete(e.pointerId); if (e.type === 'pointerup' && F.run < 14 && performance.now() - F.t < 450 && ready()) poke(e.clientX, e.clientY); }; on('pointerup', window, up); on('pointercancel', window, up);
  /** the red chain that is closest to our block, once its gap is well inside the screen, and where to cut it. Nothing to do within 28 pixels of the sides */
  const side = x => clamp(x, 28, innerWidth - 28);
  const target = () => { let f = null; for (const c of chains) if (c.at[0] && c.at[1] && Math.abs((c.at[0][0] + c.at[1][0]) / innerWidth - 1) < 1 - 48 / innerWidth && (!f || c.s / c.len > f.s / f.len)) f = c; return f; }, gapOf = f => { const [a, b] = f.at, x = (a[0] + b[0]) / 2, y = (a[1] + b[1]) / 2, d = Math.hypot(a[0] - b[0], a[1] - b[1]) || 1, r = a[2] * 1.15, ux = -(a[1] - b[1]) / d, uy = (a[0] - b[0]) / d, s = uy > 0 ? -1 : 1; return [side(x - ux * r * s), Math.max(48, y - uy * r * s), side(x + ux * r * s), y + uy * r * s]; };
  const strike = () => { const f = target(); if (!f) return false; const [x0, y0, x1, y1] = gapOf(f); trail.length = 0; for (let i = 0; i <= 10; i++) trail.push([lerp(x0, x1, i / 10), lerp(y0, y1, i / 10), ctx.time - 0.10 + i * 0.01]); slice(f, 0, V(x1 - x0, y0 - y1, 0)); return true; };
  ctx.onKey = k => { if (!/^( |Enter|Arrow\w+)$/.test(k) || ui.dlg?.done || ui.$('#card')) return false; if (last) calmly(); else if (ready()) strike(); return true; };
  const under = (x, y) => { const r = new THREE.Raycaster(); r.setFromCamera(new THREE.Vector2(x / innerWidth * 2 - 1, 1 - y / innerHeight * 2), app.camera); return ctx.stage.worldToLocal(r.ray.at(20, V())).toArray(); };
  ctx.hint = () => { const f = ready() && target(); if (!f) return { wait: true }; const [x0, y0, x1, y1] = gapOf(f); return { slice: true, point: under(x0, y0), to: under(x1, y1), do: strike }; };

  // ---------- every frame ----------
  ctx.on(dt => {
    since = ui.dlg || ui.$('#card') ? 0 : since + dt; rate = 1; if (slow > 0) { slow -= dt; rate = lerp(1, 0.22, clamp(slow / 0.18)); } const d = dt * rate;
    for (const f of [...chains]) {
      f.t += d; f.jolt = damp(f.jolt, 0, 7, dt); const v0 = f.len / f.time; if (f.stop) f.s += (f.stop - f.s) * (1 - Math.exp(-1.5 * d)) + (f.stop - f.s > 0.2 ? v0 * 0.25 * d : 0); else f.s += v0 * d; let shown = 0;
      f.B.forEach((b, i) => { const s = f.s - i * step; if (s <= 0) { f.at[i] = null; return; } const k = clamp(s / f.len); f.c.getPointAt(k, q); b.position.copy(q).add(V(0, Math.sin(f.t * 1.5 - i * 0.7) * body * 0.03 * (calm ? 0 : 1), 0)); if (f.jolt > 0.01) b.position.x += Math.sin(f.t * 34) * f.jolt * body * 0.09; { const t = f.c.getTangentAt(k, e0), a = port ? Math.atan2(t.x, -t.y) * 0.5 : Math.atan2(t.y * (t.x < 0 ? -1 : 1), Math.abs(t.x)) * 0.7; b.rotation.z = a + (f.side === 'l' ? -1 : 1) * 0.05 * Math.sin(f.t * 1.1 - i); } /* it hangs on its chain, and swings */ b.fade(0.999 * (1 - clamp(s / (step * 0.55)))); b.updateMatrix(); const p = toScreen(b.position); if (s > step * 0.3) f.at[i] = [p[0], p[1], body * S.px(b.position)]; shown = i; }); void shown;
      f.L.forEach((l, i) => { const b = f.B[i], n = f.B[i + 1]; if (!f.at[i]) return l.k(0); eye(b, -1, f, e0); if (n && f.at[i + 1]) eye(n, 1, f, e1); else { f.c.getPointAt(clamp((f.s - (i + 1.05) * step) / f.len), e1); if (f.s < (i + 1.05) * step) e1.addScaledVector(f.c.getTangentAt(0, q), f.s - (i + 1.05) * step); } l.set([e0, e1]); l.u.uHead.value = n && f.at[i + 1] ? 0 : 0.7; l.k(b.u.uFade.value > 0.5 ? 0 : 1); }); if (f.s >= f.len) hold(f);
    }
    trace.draw(trail, ctx.time, 0.17); ghost.draw(echo, ctx.time, 0.36);
  });

  // ---------- the lesson, then four waves ----------
  const over = f => ctx.until(() => f.over), after = async f => { await over(f); soft = f.cut ? Math.max(0.82, soft * 0.94) : 1.25; }, obj = k => ui.objective(k && ctx.t(k), { icon: 'swipe', n: 3, of: 3 }); const first = launch('l', { time: 5 }); first.stop = first.len * (port ? (low ? 0.97 : 0.82) : flat ? 0.5 : 0.66); await ctx.wait(0.9); await ctx.say('c1'); /* it waits up there while one reads who sends it */ obj('o3'); if (port) go(shot(0.9, false)); open = true; let tt = -0.2, still = 0;
  const show = ctx.on(dt => { // the hand shows the stroke every two seconds, until somebody does it
    if (first.over) { finger.show(damp(finger.material.uniforms.uK.value, 0, 14, dt)); if (!finger.visible) show(); return; } if (!target() || !ready()) return finger.show(0); still += dt; if (still > 15) { first.stop = 0; return finger.show(0); } if (hits.size) { if (still > 7) return slice(first, 0); tt = -1.2; return finger.show(0); }
    tt += dt; const k = (Math.max(0, tt) % 2) / 1.0, e = ease(clamp((k - 0.14) / 0.6)), [x0, y0, x1, y1] = gapOf(first), x = lerp(x0, x1, e), y = lerp(y0, y1, e); finger.position.fromArray(under(x, y)); finger.material.uniforms.uR.value = 58 / S.px(finger.position) * (app.touch ? 1.1 : 0.9); finger.press(clamp(k / 0.14) * clamp((0.92 - k) / 0.12)).show(tt < 0 ? 0 : clamp(k / 0.1) * clamp((1.1 - k) / 0.16)); if (k > 0.14 && k < 0.78) echo.push([x, y, ctx.time]);
  });
  await after(first); await ctx.wait(0.55); await after(launch('r', { n: 2 })); await ctx.wait(0.4);
  { const a = launch('l', { n: port ? 2 : 3 }); await Promise.race([ctx.wait(2.1), over(a).then(() => ctx.wait(0.35))]); const b = launch('r', { n: 2 }); await Promise.all([after(a), after(b)]); await ctx.wait(0.45); }
  { const a = launch('l', { time: 5.8 }), b = launch('r', { time: 6.3 }); await Promise.all([over(a), over(b)]); } open = false; obj(null); if (port) go(shot(1.2)); await ctx.wait(0.8);

  // ---------- the heaviest one: nobody touches anything ----------
  await finale(); ctx.hint = null; ctx.onKey = null;
  async function finale() {
    ui.unsay(); ui.xpQuiet?.(true); ctx.offs.push(() => ui.xpQuiet?.(false)); last = true; xp.touched = 0; ctx.narrate('c2'); ctx.sfx('thunder'); env.stormTarget = 1; const K = A.locks[0], b5 = A.blocks.at(-1);
    const big = port ? 3.7 : 5.3, gap = big * 1.3, end = lockAt.y + size * 0.5 + big * 0.5 + 0.05, x = lockAt.x, B = [0, 1].map(i => S.block({ kind: 'bad', heavy: 1, size: big / 1.16, pays: 5, seed: 61 + i * 5 })), line = S.add(new Links({ size: big, color: '#ff4a5e', cut: () => B })), z = -big * 0.32; let h = big * (port ? 1.7 : 1.75);
    const place = () => { B.forEach((b, i) => b.position.set(x, end + h + i * gap, z)); line.set([B[0].position, V(x, end + h + gap * 1.8, z)]); }; place(); B.forEach(b => b.thread('y')); await ctx.wait(1.2);
    const rumble = ctx.on(() => { if (!calm) app.rig.shakeK = Math.max(app.rig.shakeK, 0.012); }), h0 = h; let quiet = false; await ctx.tween(7.8, (_, t) => { h = h0 * (1 - (t * 0.86 + 0.14 * (1 - (1 - t) ** 3))); place(); if (t > 0.9 && !quiet) { quiet = true; ctx.hush(); xp.silence(true); } }, 'lin'); rumble();
    // it touches the lock. Silence
    ctx.sfx('tap'); if (!calm) cam.shake(0.10); go(ctx.tween(0.75, k => { K.m.emissiveIntensity = 0.42 + 0.9 * k; B[0].lit(0.10 * k); }, 'out')); await ctx.wait(0.35); flare = 1; await ctx.wait(0.5); /* the node has looked at the lock */ last = false;
    // our pearl answers: its light climbs from block to block, and opens in one golden wave
    G.gold(1.1); const bead = glow('#ffd27a', size * 2, 0); S.add(bead); ctx.sfx('great', { pitch: 0 }); await ctx.tween(0.62, (_, t) => { const u = t * 4, i = Math.min(3, Math.floor(u)); bead.position.lerpVectors(A.blocks[i].position, A.blocks[i + 1].position, u - i).z += size * 0.7; bead.material.opacity = 0.95 * Math.min(1, t * 6); A.blocks.forEach((b, j) => b.lit(0.8 * Math.max(0, 1 - Math.abs(u - j)))); }, 'lin'); bead.removeFromParent(); bead.material.dispose();
    const c = lockAt.clone().setZ(size * 0.9); ctx.sfx('lock'); ctx.sfx('star'); xp.silence(false); xp.buzz([24, 50, 40]); if (!calm) cam.shake(0.34); app.post.pulse?.(calm ? 0.15 : 0.45); go(ring(ctx, S.g, c, size * 0.9, port ? 7.5 : 15, 0, { color: '#ffc75e', core: 0.55, dur: 1.5, px: 1.3 })); go(ctx.tween(1.2, k => { K.m.emissiveIntensity = 0.42 + 1.6 * (1 - k); b5.lit(0.8 * (1 - k)); }, 'out'));
    env.stormTarget = 0; env.target = 0.40; ctx.audio.setMood(0); go(ctx.tween(1.6, k => rain.set(0.5 * (1 - k)))); // the great blocks break in the wave of light, and are thrown behind our chain: nothing passes in front of it
    const hit = V(x, end - size * 0.2, 0), back = k => V((port ? 0.5 : 0.9) * k, 1.8, port ? -8.5 : -11); go(ctx.wait(0.10).then(() => { sparks(ctx, hit.clone().setZ(size * 0.6), body * 1.3, 26); go(shatter(ctx, B[0], { push: back(-1), from: hit, k: 1.25, life: 2.4 })); go(spill(ctx, line, { at: B[0].position, push: back(0.4), k: 1.2, life: 1.9 })); ctx.sfx('drop', { pitch: -4 }); return ctx.wait(0.17); }).then(() => shatter(ctx, B[1], { push: back(1), from: B[1].position.clone().add(V(0, -big * 0.6, big * 0.3)), k: 1.1, life: 2.3 })));
    await ctx.wait(0.75); xp.pop(ctx, 'refused', P([50, 12], [62, 26])); ctx.act(null, 'joy'); go(G.raise(true, port ? 0 : -1)); /* on a phone our node stands where the first one stood */ if (flat) { G.vega.visible = true; go(ctx.tween(0.7, k => G.vega.scale.setScalar(Math.max(1e-3, k)), 'back')); } for (const i of port ? [1, 2, 3] : [0, 1, 3]) T[i].set(1); G.gold(0.26); await ctx.wait(1.3); ui.xpQuiet?.(false); G.look(2.2, true); await ctx.wait(0.5); await ctx.say('c3');
  }
}
const Z = V(0, 0, 1);
