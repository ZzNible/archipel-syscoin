// Third move, at the watch post: SLICE. Chains that have rewritten history leave the dark ship; blue blocks that keep ours go by. Then comes a heavier one, and the lock alone stops it.
import { THREE, G, Builder, xf, matGlow, glow as halo } from '../core/kit.js';
import { clamp, damp, lerp } from '../core/noise.js';
import { cubes, waterAt, GOLD } from '../levels/phares_lens.js';
import { V3, BLUE, rings } from './post.js';

const RED = '#ff4a3d', ASH = '#6b5a66', ease = k => k * k * (3 - 2 * k), SIZE = 5, HOLE = 2, rnd = (a, b) => a + Math.random() * (b - a);
/** roads of the chains through the part of the screen where fingers live: [0 = side of the ship .. 1 = other side, 0 = top .. 1 = bottom] */
const WAY = {
  over: [[0.05, 0.3], [0.28, 0.5], [0.55, 0.54], [0.82, 0.42], [1, 0.08]], under: [[0, 0.5], [0.17, 0.88], [0.46, 1], [0.76, 0.84], [0.97, 0.36]], back: [[0.3, 0], [0.68, 0.02], [0.98, 0.24], [0.9, 0.68], [0.6, 0.86], [0.3, 0.68], [0.12, 0.24]],
  long: [[0.26, 0.1], [0.62, 0.24], [0.98, 0.44], [1, 0.78], [0.62, 0.94], [0.2, 0.9], [0.02, 0.56], [0.1, 0.12]],
};

/** a cube without its payment: only the edges are left */
function frames(n) {
  const b = new Builder(), f = (g, m, k) => b.glow(g, '#ffffff', m, k); for (const y of [-1, 1]) for (const z of [-1, 1]) { const k = y > 0 ? 1.3 : 0.8; f(G.box(1, 0.1, 0.1), xf(0, y * 0.45, z * 0.45), k); f(G.box(0.1, 0.1, 1), xf(z * 0.45, y * 0.45, 0), k * 0.9); f(G.box(0.1, 1, 0.1), xf(y * 0.45, 0, z * 0.45), z > 0 ? 1.1 : 0.7); } for (const s of [-1, 1]) f(G.box(0.86, 0.09, 0.03), xf(0, 0, 0.46, 0, 0, s * Math.PI / 4), 1.05);
  const m = new THREE.InstancedMesh(b.build().userData.glow.geometry, matGlow(), n), C = new THREE.Color(); m.frustumCulled = false; m.count = 0; m.tint = (i, c, k = 1) => m.setColorAt(i, C.set(c).multiplyScalar(k)); for (let i = 0; i < n; i++) m.tint(i, '#ffffff'); return m;
}

/** the trace of the finger: a thin ribbon of light, drawn on the lens */
function blade(N = 40) {
  const P = new Float32Array(N * 6), K = new Float32Array(N * 4), I = []; for (let i = 0; i < N - 1; i++) I.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('aK', new THREE.BufferAttribute(K, 2)); g.setIndex(I); g.userData.own = true;
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, depthTest: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, vertexShader: 'attribute vec2 aK; varying vec2 vK; void main(){ vK=aK; gl_Position=vec4(position.xy,0.0,1.0); }', fragmentShader: 'varying vec2 vK; void main(){ float s=abs(vK.x), core=smoothstep(0.46,0.16,s), halo=pow(max(0.0,1.0-s),2.2); gl_FragColor=vec4((vec3(1.0,0.95,0.82)*core*1.7+vec3(1.0,0.58,0.16)*halo*0.8)*vK.y,1.0);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}' });
  const me = new THREE.Mesh(g, m); me.frustumCulled = false; me.renderOrder = 60; me.visible = false; me.userData.noPick = true;
  /** pts: [x, y, life 1..0], the oldest first, in pixels */
  me.draw = (pts, half, w, h, k = 1) => {
    const L = pts.length > N ? pts.slice(-N) : pts, n = L.length; me.visible = n > 1; if (n < 2) return; for (let i = 0; i < n; i++) { const a = L[Math.max(0, i - 1)], b = L[Math.min(n - 1, i + 1)], [x, y, l] = L[i]; let dx = b[0] - a[0], dy = b[1] - a[1]; const d = Math.hypot(dx, dy) || 1; dx /= d; dy /= d; const r = half * Math.pow(l, 0.8) * (i === n - 1 ? 0.35 : 1); P.set([(x - dy * r) / w * 2 - 1, 1 - (y + dx * r) / h * 2, 0, (x + dy * r) / w * 2 - 1, 1 - (y - dx * r) / h * 2, 0], i * 6); K.set([-1, l * k, 1, l * k], i * 4); }
    g.setDrawRange(0, (n - 1) * 6); g.attributes.position.needsUpdate = g.attributes.aK.needsUpdate = true;
  };
  return me;
}

/** distance between the segments ab and cd */
const apart = (ax, ay, bx, by, cx, cy, dx, dy) => { const o = (px, py, qx, qy, rx, ry) => (qx - px) * (ry - py) - (qy - py) * (rx - px); if (o(ax, ay, bx, by, cx, cy) * o(ax, ay, bx, by, dx, dy) < 0 && o(cx, cy, dx, dy, ax, ay) * o(cx, cy, dx, dy, bx, by) < 0) return 0; const f = (px, py, qx, qy, rx, ry) => { const ux = rx - qx, uy = ry - qy, t = clamp(((px - qx) * ux + (py - qy) * uy) / (ux * ux + uy * uy || 1)); return Math.hypot(px - qx - ux * t, py - qy - uy * t); }; return Math.min(f(ax, ay, cx, cy, dx, dy), f(bx, by, cx, cy, dx, dy), f(cx, cy, ax, ay, bx, by), f(dx, dy, ax, ay, bx, by)); };

export async function defend(ctx, xp, W) {
  const { app, ui, env, cam } = ctx, calm = app.reduced, stage = ctx.stage, ship = W.ship, fake = W.fake, A = new V3(), B = new V3(), C = new V3(), S1 = new V3(), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler();
  const red = cubes(64), empty = frames(10), ties = rings(150, '#ff7a63'), sword = blade(), ghost = blade(); W.root.add(red, empty, ties, sword, ghost);
  if (!W.sealed) { // the game starts again here: everything that the second move has built is in place
    await W.open(); for (let i = 0; i < 5; i++) W.ahead.push({ k: 1, from: null, r: i, pop: 0 }); W.groups.forEach((F, f) => { if (f > 2) return; F.lit = 3; F.done = true; }); W.L.forEach(L => { if (L.f < 3) L.lit = 1; }); W.arcs.arcs.forEach(a => { a.visible = true; a.k = 1; }); W.close3(false); await ctx.wait(1.1);
  }

  // ---------- the storm rises, the dark ship comes ----------
  /** the stage of the fight for this shape of screen, in parts of it; cube: its size in pixels */
  const field = () => W.P.tall ? { cube: W.w * 0.113, ship: [0.8, W.P.hz + 0.088], x: [0.9, 0.1], y: [0.485, 0.71], len: 0.44 * W.w } : W.P.low ? { cube: W.h * 0.1, ship: [0.185, W.P.hz + 0.085], x: [0.08, 0.92], y: [0.56, 0.86], len: 0.42 * W.h } : { cube: W.h * 0.078, ship: [0.8, W.P.hz + 0.09], x: [0.87, 0.13], y: [0.53, 0.8], len: 0.36 * W.h };
  let sail = 0, flee = 0; const horn = [0, 0], mist = halo(RED, 52, 0); ship.add(mist); // a red haze behind the masts, so that the dark hull stands out
  W.each(dt => {
    if (flee) flee += dt; ship.visible = sail > 0.01 && flee < 5; if (!ship.visible) return; const F = field(), side = F.ship[0] > 0.5 ? 1 : -1, t = ctx.time, q = W.eye.sea(F.ship[0] + side * (0.4 * (1 - ease(sail)) + flee * flee * 0.05), F.ship[1], A), len = F.len * W.eye.px(q.d) / 30;
    ship.position.set(q.x, waterAt(app, q.x, q.z) - 0.6 * len - flee * 0.3, q.z); ship.scale.setScalar(len); ship.rotation.set(Math.sin(t * 1.1) * 0.05, (side > 0) === !flee ? Math.PI : 0, Math.sin(t * 0.9) * 0.06); mist.position.set(0, 13, ship.rotation.y ? 6 : -6); mist.material.opacity = flee ? Math.max(0, 0.6 - flee * 0.5) : 0.6 * ease(sail) * (0.92 + 0.08 * Math.sin(t * 3)); fake.visible = !flee; fake.position.set(0.4, 14 + Math.sin(t * 2) * 0.4, 0); fake.scale.setScalar(7); fake.rotation.y = -ship.rotation.y; fake.setGlow(0.75 + 0.25 * Math.sin(t * 6)); ship.updateMatrixWorld(); stage.worldToLocal(fake.getWorldPosition(B)); [horn[0], horn[1]] = W.toScreen(B); horn[0] /= W.w; horn[1] /= W.h;
  });
  W.hand.update = () => W.hand; W.hand.x = W.w * 0.5; W.hand.y = W.h * 0.62; W.rest = 0.2; W.wind = null; app.post?.look?.('storm'); env.target = 1; env.stormTarget = 1; ctx.offs.push(() => { env.stormTarget = 0; }); ctx.audio.setMood(1); W.beam.u.uP.value.x = 1; W.rays.forEach(r => { r.u.uP.value.x = 0.5; }); W.vega.emote('surprise');
  const flash = () => { if (calm) return ctx.sfx('thunder'); const u = rnd(0.12, 0.88); W.bolt.strike(W.eye.at(u, -0.02, 420), W.eye.at(u + rnd(-0.04, 0.04), W.P.hz, 420), { w: 1.7, flash: 0.06 }); };
  ctx.tween(0.8, k => { W.veil = k; }).catch(() => {}); ctx.tween(2.4, k => { sail = k; }, 'out').catch(() => {}); await ctx.wait(0.5); flash(); await ctx.wait(calm ? 0.6 : 1.5); await ctx.say('n2');

  // ---------- what flies: chains, honest blocks, pieces ----------
  const things = [], bits = [], cube = () => field().cube, step = () => cube() * 1.27; let open = false, last = false, halt = 0, slow = 0, cuts = 0, soft = 1, shown = false, lone = false, kept = false, told = false, glow = 0, knock = 0, prev = -9;
  /** how far a point of the screen may be without going under the waves */
  const depth = v => v < W.P.hz + 0.02 ? 66 : Math.min(66, W.eye.sea(0.5, v, C).d * 0.78);
  const road = (way, dy = 0, honest = false) => {
    const F = field(), w = W.w, h = W.h, [bu, bv, bs] = W.P.sky, x = a => lerp(F.x[0], F.x[1], a) * w, y = b => lerp(F.y[0], F.y[1], b) * h; let P;
    if (honest) { const m = F.ship[0] > 0.5 ? 1 : -1, [tx, ty] = W.toScreen(W.tipAt(W.ahead.length + 1, C)); P = [[w * (m > 0 ? -0.1 : 1.1), y(0.75 + dy)], [x(0.8), y(0.42 + dy)], [x(0.5), y(0.3 + dy)], [w * lerp(0.5, tx / w, 0.62), h * lerp(F.y[0], ty / h, 0.35)], [tx, ty]]; }
    else { const Z = WAY[way], far = Z.at(-1)[0] > 0.5 ? 1 : 0, px = w * lerp(bu, F.x[far], 0.42), py = h * lerp(bv, F.y[0], 0.52), d = Math.hypot(px - bu * w, py - bv * h) || 1, r = bs * 0.86; P = [[horn[0] * w, horn[1] * h], ...Z.map(([a, b]) => [x(a), y(b) + dy * F.cube]), [px, py], [bu * w + (px - bu * w) / d * r, bv * h + (py - bv * h) / d * r]]; }
    const c = new THREE.CatmullRomCurve3(P.map(p => new V3(p[0], p[1], 0)), false, 'centripetal'); c.arcLengthDivisions = 160; return { c, L: c.getLength(), w, h };
  };
  /** time: seconds from the ship to the block */
  const launch = o => { const f = { n: SIZE, k: 1, s: 0, t: 0, at: [], broken: 0, hit: 0, red: true, ...o }; f.way = () => road(o.road, o.dy, !f.red); f.R = f.way(); things.push(f); if (f.red) ctx.sfx('open', { pitch: -4 }); return f; };
  const put = (m, i, x, y, d, px, rz, c, k, ry = 0.3) => { m.setMatrixAt(i, M.compose(W.eye.at(x / W.w, y / W.h, d, A), Q.setFromEuler(E.set(-0.1, ry, rz)), S1.setScalar(Math.max(0.001, px * W.eye.px(d))))); m.tint?.(i, c, k); };
  const splash = (x, y) => { W.eye.sea(x / W.w, y / W.h, C); const k = W.eye.px(C.d), at = ctx.world(C.clone()); ctx.fx.burst(at, '#dfe8ff', 7, { speed: 90 * k, size: 13 * k, life: 0.7, grav: -260 * k, up: 90 * k, add: 0, k: 0.9 }); if (app.quality !== 'low') ctx.fx.ring(at, '#cfe0ff', { size: 34 * k, dur: 0.7, width: 0.16 }); };
  const boom = (x, y, d, px, c = RED, n = 22, v = 1) => { const at = W.eye.at(x / W.w, y / W.h, d * 0.97, C).clone(), k = W.eye.px(d); ctx.burst(at, [c, '#ffd0b8', '#ffffff'], n, { speed: px * 5.4 * k * v, size: px * 0.34 * k, life: 0.75, grav: -px * 5 * k, up: px * 0.8 * k }); };

  /** the chain f gives way at its cube j */
  const slice = (f, j) => {
    const i = things.indexOf(f); if (i < 0 || f.over) return; things.splice(i, 1); f.over = f.cut = true; f.tag?.remove(); cuts++; const J = f.at[j] || f.at.find(q => q), now = ctx.time, twice = now - prev < 0.6; prev = now; if (!J) return; const g = f.at[Math.min(f.n - 1, j + 1)] || J, h = f.at[Math.max(0, j - 1)] || J, d = Math.hypot(h[0] - g[0], h[1] - g[1]) || 1, dx = (h[0] - g[0]) / d, dy = (h[1] - g[1]) / d;
    f.at.forEach((q, n) => { if (!q || n === j) return; const s = n < j ? 1 : -1; bits.push({ x: q[0], y: q[1], d: q[2], px: q[3], rz: q[4], vx: dx * s * 78 + rnd(-50, 50), vy: dy * s * 60 - rnd(90, 230), vr: s * rnd(1.6, 3.4), t: 0, end: q[1] + rnd(110, 210), hole: n === HOLE, ry: 0.3, vy2: rnd(-3, 3) }); }); boom(J[0], J[1], J[2], J[3], RED, app.quality === 'low' ? 12 : 22);
    if (!calm) { halt = 0.06; slow = 0.42; cam.shake(0.12); } const a = ctx.audio, t = a.ctx?.currentTime ?? 0; a.noise(t, 0.12, 5200, 1500, 0.2, 'highpass', 0.8); a.tone(t, 760, 190, 0.16, 0.12, 'triangle'); ctx.sfx('great', { pitch: Math.min(9, cuts * 2) }); xp.buzz(twice ? [12, 30, 18] : 12);
    ui.pop(ctx.t(twice ? 'cut2' : 'cut'), { kind: twice ? 'perfect' : 'great', x: J[0], y: J[1] - J[3] * 1.5 });
  };
  /** the blade slides off a block that keeps ours */
  const skid = f => { if (f.t - (f.skid ?? -9) < 0.5) return; f.skid = f.t; const q = f.at[0]; if (!q) return; ctx.sfx('tap'); const at = ctx.world(W.eye.at(q[0] / W.w, q[1] / W.h, q[2], C).clone()), k = W.eye.px(q[2]); ctx.fx.ring(at, '#ffffff', { size: q[3] * 1.3 * k, dur: 0.45, normal: [0, 0.2, 1], width: 0.14 }); if (!kept) { kept = true; ui.unsay(); ctx.toast('let_be'); } };

  // ---------- the hand ----------
  const live = f => f.red && !f.over && f.at.some(q => q), ready = () => open && !ctx.dead && !ui.dlg && !ui.$('#card'); let ox = 0, oy = 0; const trail = [], echo = [];
  const cross = (x0, y0, x1, y1, more) => { x0 -= ox; x1 -= ox; y0 -= oy; y1 -= oy; for (const f of [...things]) { let j = -1, best = 1e9; f.at.forEach((q, n) => { if (!q) return; const r = f.at[n + 1] || q, d = apart(x0, y0, x1, y1, q[0], q[1], r[0], r[1]); if (d <= q[3] / 2 + more && d < best) { best = d; j = r !== q && Math.hypot((x0 + x1) / 2 - r[0], (y0 + y1) / 2 - r[1]) < Math.hypot((x0 + x1) / 2 - q[0], (y0 + y1) / 2 - q[1]) ? n + 1 : n; } }); if (j < 0) continue; if (f.red) slice(f, j); else skid(f); } };
  const calmly = (x, y) => { xp.touched++; ctx.sfx('tap'); ctx.fx.ring(ctx.world(W.under(x, y)), GOLD, { size: 2.2, dur: 0.8, normal: [0, 0.2, 1], width: 0.08 }); if (!told) { told = true; ctx.toast('hands'); } };
  const poke = (x, y) => { let hit = null, best = cube() * 1.15; for (const f of things) f.at.forEach((q, n) => { const d = q ? Math.hypot(x - ox - q[0], y - oy - q[1]) : 1e9; if (d < best) { best = d; hit = [f, n]; } }); if (!hit) return; const [f, n] = hit; if (!f.red) return skid(f); if (f.poked) return slice(f, n); f.poked = true; f.jolt = 1; ctx.sfx('close'); }; // a tap shakes the chain, a second one breaks it
  const P = new Map(), mouse = { x: 0, y: 0, t: -1 }, on = (n, o, f) => { o.addEventListener(n, f); ctx.offs.push(() => o.removeEventListener(n, f)); }, mark = (x, y) => trail.push([x, y, ctx.time]);
  on('pointerdown', app.input.dom, e => { if (last && !ctx.dead && !ui.$('#card')) return calmly(e.clientX, e.clientY); if (!ready()) return; P.set(e.pointerId, { x: e.clientX, y: e.clientY, run: 0, t: performance.now() }); trail.length = 0; mark(e.clientX, e.clientY); });
  on('pointermove', window, e => {
    const F = P.get(e.pointerId), list = e.getCoalescedEvents?.(), all = list?.length ? list : [e], pen = e.pointerType !== 'mouse'; if (!ready() || !F && pen) { mouse.t = -1; return; } const o = F || mouse; if (!F && mouse.t < 0) { mouse.x = e.clientX; mouse.y = e.clientY; mouse.t = performance.now(); return; }
    for (const q of all) { const d = Math.hypot(q.clientX - o.x, q.clientY - o.y); if (F) { F.run += d; if (F.run > (pen ? 24 : 8)) { cross(o.x, o.y, q.clientX, q.clientY, pen ? 14 : 8); } mark(q.clientX, q.clientY); } o.x = q.clientX; o.y = q.clientY; }
    if (!F) { const now = performance.now(), k = Math.hypot(e.clientX - (mouse.px ?? e.clientX), e.clientY - (mouse.py ?? e.clientY)) / Math.max(4, now - mouse.t); if (k > 0.55) { cross(mouse.px, mouse.py, e.clientX, e.clientY, 8); mark(e.clientX, e.clientY); } mouse.px = e.clientX; mouse.py = e.clientY; mouse.t = now; } // a quick mouse cuts without its button
  });
  const up = e => { const F = P.get(e.pointerId); if (!F) return; P.delete(e.pointerId); if (e.type === 'pointerup' && F.run < 14 && performance.now() - F.t < 450 && ready()) poke(e.clientX, e.clientY); }; on('pointerup', window, up); on('pointercancel', window, up);
  /** the chain that is closest to our block, and the cube to strike */
  const target = () => { let f = null; for (const q of things) if (live(q) && !q.big && (!f || q.s / q.R.L > f.s / f.R.L)) f = q; if (!f) return null; const L = f.at.map((q, i) => q ? i : -1).filter(i => i >= 0), j = L[L.length >> 1]; return L.length > 1 && f.at[j][3] > cube() * 0.55 ? [f, j] : null; };
  const strike = () => { const T = target(); if (!T) return false; const q = T[0].at[T[1]]; trail.length = 0; for (let i = 0; i <= 8; i++) trail.push([q[0] + ox + 62 - 124 * i / 8, q[1] + oy - 78 + 156 * i / 8, ctx.time - 0.07 + i * 0.009]); slice(...T); return true; };
  ctx.onKey = key => { if (!/^( |Enter|Arrow\w+)$/.test(key)) return false; if (ui.dlg?.done || ui.$('#card')) return false; if (last) calmly(W.w / 2, W.h * 0.6); else if (ready()) { xp.keys = true; strike(); } return true; };
  ctx.hint = () => { const T = ready() && target(); if (!T) return { wait: true }; const [f, j] = T, q = f.at[j], x = q[0] + ox, y = q[1] + oy, r = q[3] * 1.5; return { slice: true, point: W.under(x + r * 0.3, y - r), to: W.under(x - r * 0.3, y + r), do: strike }; };

  // ---------- every frame ----------
  const ring = W.arcs.scale.x, T = new V3(), spot = (f, s, i, o) => {
    const { c, L } = f.R, u = clamp(s / L), k = f.red ? u < 0.2 ? lerp(0.34, 1, ease(u / 0.2)) : u > 0.76 ? lerp(1, 0.62, ease((u - 0.76) / 0.24)) : 1 : lerp(1, W.small() / W.eye.px(97) / cube(), ease(clamp((u - 0.45) / 0.55))); c.getPointAt(u, B); c.getTangentAt(u, T); const e = Math.sin(Math.PI * clamp(u * 1.08)), wob = calm ? 0 : Math.sin(f.t * 5.4 - i * 0.85) * cube() * 0.26 * e * (f.stay ? 0.5 : 1), v = B.y / W.h;
    o[0] = B.x - T.y * wob + (f.jolt ? Math.sin(f.t * 60) * f.jolt * 7 : 0); o[1] = B.y + T.x * wob; o[2] = lerp(lerp(u < 0.2 ? lerp(112, 66, ease(u / 0.2)) : 66, 92, ease(clamp((u - 0.7) / 0.3))), depth(v), v > W.P.hz + 0.02 ? 1 : 0); o[2] = Math.min(o[2], v > W.P.hz + 0.02 ? depth(v) : 112); o[3] = cube() * k * f.k; const sl = Math.atan(T.y / (Math.abs(T.x) < 0.02 ? 0.02 : T.x)); o[4] = -clamp(sl, -0.42, 0.42) + (f.stay ? Math.sin(f.t * 3) * 0.14 : 0); return o;
  };
  W.each(dt => {
    let rate = 1; if (halt > 0) { halt -= dt; rate = 0; } else if (slow > 0) { slow -= dt; rate = slow > 0.18 ? 0.25 : lerp(1, 0.25, Math.max(0, slow) / 0.18); } const q = dt * rate, w = W.w, h = W.h, s = W.toScreen(W.sky.position); ox = damp(ox, s[0] - W.P.sky[0] * w, 30, dt); oy = damp(oy, s[1] - W.P.sky[1] * h, 30, dt); let n = 0, m = 0, l = 0;
    for (const f of [...things]) {
      if (f.R.w !== w || f.R.h !== h) { const k = f.s / f.R.L; f.R = f.way(); f.s = k * f.R.L; f.stop = f.stop && f.rest?.(f.R); } f.t += q; f.jolt = damp(f.jolt || 0, 0, 9, dt); const L = f.R.L, gap = f.big ? step() * f.k * 0.93 : step(); f.v = L / f.time * (f.big && f.broken ? 1 + Math.min(2.2, f.broken * 0.14) : 1);
      if (f.stop && f.stay) { f.s += (f.stop - f.s) * (1 - Math.exp(-5 * q)); } else if (f.stop && f.s + f.v * q >= f.stop * 0.86) f.stay = true; else f.s += f.v * q * (f.stop ? 1.7 : 1);
      for (let i = 0; i < f.n; i++) {
        const at = f.s - i * gap; if (at <= 0) { f.at[i] = null; continue; } if (at >= L) { if (i >= f.broken) { f.broken = i + 1; land(f, i); } f.at[i] = null; continue; } const o = spot(f, at, i, f.at[i] || []); if (at < gap) o[3] *= ease(at / gap); f.at[i] = o; const hot = 1 + 0.12 * Math.sin(f.t * 7 - i * 0.8) + (f.jolt || 0) * 0.8;
        if (!f.red) { put(red, n++, o[0], o[1], o[2], o[3], o[4] * 0.6, BLUE, 1.15 * hot); continue; } if (i % 9 === HOLE) put(empty, m++, o[0], o[1], o[2], o[3], o[4], '#ff8a78', 1.25 * hot); else put(red, n++, o[0], o[1], o[2], o[3], o[4], RED, 1.12 * hot);
        const p = i && f.at[i - 1]; if (p) for (let k = 1; k < 3; k++) { const z = k / 3, d = Math.max(o[2], p[2]); put(ties, l++, lerp(o[0], p[0], z), lerp(o[1], p[1], z), d, Math.min(o[3], p[3]) * 0.95, o[4] + (k % 2 ? 0 : 1.2), RED, 1, 0.5); }
        if (dt && !calm && app.quality !== 'low' && i === f.n - 1 && Math.random() < dt * 30) ctx.fx.emit(ctx.world(W.eye.at(o[0] / w, o[1] / h, o[2], C).clone()), RED, { v: [0, 0.5, 0], life: 0.5, size: o[3] * 0.3 * W.eye.px(o[2]), k: 1.2 });
      }
      if (f.tag) { const o = f.at[f.red ? HOLE : 0]; f.tag.show(!!o && o[3] > cube() * 0.6 && (f.red || f.s < L * 0.6)); /* gone before it covers our block */ if (o) f.tag.pos.fromArray(W.under(o[0] + ox, o[1] + oy - o[3] * (f.red ? 1.15 : 1.05))); } if (!f.over && f.s - (f.n - 1) * gap >= L) { f.over = true; things.splice(things.indexOf(f), 1); f.tag?.remove(); }
    }
    for (let i = bits.length - 1; i >= 0; i--) { const b = bits[i]; b.t += q; if (!calm) { b.vy += 1400 * q * 0.62; b.x += b.vx * q; b.y += b.vy * q; b.rz += b.vr * q; b.ry += b.vy2 * q; } const gone = calm ? b.t > 0.5 : b.y > b.end; if (gone) { bits.splice(i, 1); if (!calm) splash(b.x, Math.min(b.y, h * 0.97)); continue; } const k = clamp(b.t / 0.5), px = b.px * (calm ? 1 - k : 1), c = K0.set(RED).lerp(K1.set(ASH), k); put(b.hole ? empty : red, b.hole ? m++ : n++, b.x, b.y, Math.min(b.d, depth(b.y / h)), px, b.rz, c, lerp(1.1, 0.8, k), b.ry); }
    for (const [mesh, c] of [[red, n], [empty, m], [ties, l]]) { mesh.count = c; mesh.instanceMatrix.needsUpdate = true; if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true; }
    for (const [L, mesh, life, half, k] of [[trail, sword, 0.14, app.touch ? 11 : 9, 1], [echo, ghost, 0.32, 15, 0.9]]) { while (L.length && ctx.time - L[0][2] > life) L.shift(); mesh.draw(L.map(p => [p[0], p[1], clamp(1 - (ctx.time - p[2]) / life)]), half, w, h, k); }
    knock = damp(knock, 0, 7, dt); W.arcs.scale.setScalar(ring * (1 + knock * 0.1)); { const H = W.arcs.halo.material; H.opacity = Math.max(0.08 + knock * 0.35, glow); } ui.xpAim(xp.keys && ready() ? target() : null, ox, oy);
  });
  const K0 = new THREE.Color(), K1 = new THREE.Color();
  /** a cube reaches our block: a honest one joins the chain, a red one breaks on the seal */
  function land(f, i) {
    if (!f.red) { W.ahead.push({ k: 1, from: null, r: Math.random() * 6, pop: 1 }); ctx.sfx('ring', { pitch: 5 + W.ahead.length }); return; }
    const p = f.R.c.getPoint(1, B), x = p.x, y = p.y; knock = Math.min(1, knock + (f.big ? 0.4 : 1)); boom(x, y, 90, cube() * 0.6, i % 2 ? GOLD : RED, f.big ? 7 : 14, 0.9); if (!f.big) { ctx.sfx(i ? 'tick' : 'lock', { pitch: i }); if (!i) { cam.shake(0.14); ctx.ring(W.sky.position.clone(), GOLD, { size: W.size * 2.3, dur: 0.9, normal: [0, 0.15, 1], width: 0.1 }); if (!lone) { lone = true; ui.unsay(); ctx.toast('alone', { kind: 'good' }); } } } else { if (i % 2 === 0) ctx.sfx(i ? 'tick' : 'lock', { pitch: Math.min(12, i >> 1) }); if (!i) cam.shake(0.3); glow = Math.min(0.72, glow + 0.028); }
  }

  // ---------- the lesson, then four waves ----------
  xp.goal(ctx, 'o3', 3, 'swipe'); ctx.status('mainnet'); open = true; const over = f => ctx.until(() => f.over), pace = k => k * soft * (calm ? 1.4 : 1), after = async f => { await over(f); soft = f.cut ? Math.max(1, soft * 0.88) : 1.28; };
  const first = launch({ road: 'over', time: 2.3 }); first.rest = R => { let b = 0, d = 1e9; for (let i = 15; i < 80; i++) { const p = R.c.getPointAt(i / 100, B), e = Math.abs(p.x - W.w * 0.5); if (e < d) { d = e; b = i / 100; } } return b * R.L + HOLE * step(); }; first.stop = first.rest(first.R); first.tag = ctx.tag(new V3(), ctx.t('without'), { cls: 'bad' }); first.tag.show(false);
  const hand = ui.ghost(); ctx.offs.push(() => hand.remove()); let tt = 0.9; const show = ctx.on(dt => {
    if (first.over) { hand.remove(); show(); return; } if (!first.stay || !ready()) return hand.hide(); tt += dt; const q = first.at[HOLE]; if (!q) return; if (first.t > 15) { first.stop = 0; first.stay = false; return hand.hide(); } if (P.size && first.t > 7) return slice(first, HOLE); const k = (tt % 1.9) / 1.9, e = ease(clamp((k - 0.18) / 0.3)), r = q[3] * 2.1, x = q[0] + ox + r * (0.42 - 0.66 * e), y = q[1] + oy + r * (1 - 1.38 * e); /* upwards, like a thumb: the label above the chain stays readable */ if (P.size) return hand.hide(); hand.at(x, y, k > 0.12 && k < 0.56 ? 1 : 0, k > 0.72 ? clamp((0.86 - k) / 0.14) : 1); if (k > 0.18 && k < 0.5) echo.push([x, y, ctx.time]);
  });
  await after(first); await ctx.wait(0.75); await after(launch({ road: 'under', time: pace(2.7) })); await ctx.wait(0.45);
  const good = launch({ red: false, n: 1, time: pace(3), road: 'honest' }); good.tag = ctx.tag(new V3(), ctx.t('keeps'), { cls: 'sys' }); await over(good); flash(); await ctx.wait(0.35);
  const third = launch({ road: 'back', time: pace(3.1) }); await ctx.wait(0.8); const other = launch({ red: false, n: 1, dy: -0.18, time: pace(2.8), road: 'honest' }); await after(third); await over(other); await ctx.wait(0.35);
  const low = launch({ road: 'over', dy: 1.05, time: pace(2.8) }); await ctx.wait(0.22); const high = launch({ road: 'over', dy: -0.85, time: pace(2.8) }); await Promise.all([over(low), over(high)]); open = false; hand.remove(); await ctx.wait(0.7);

  // ---------- the heaviest one: nobody touches anything ----------
  xp.goal(ctx, null); ctx.status(null); ui.unsay(); last = true; xp.touched = 0; ctx.narrate('last'); ctx.sfx('alarm'); W.vega.emote('worry'); await ctx.wait(calm ? 1.6 : 2.4); flash();
  const big = launch({ road: 'long', n: 26, k: 1.22, time: calm ? 3.2 : 2.3, big: true }); await over(big); await ctx.wait(0.55); last = false; ctx.hint = null; ctx.onKey = null;
  ctx.hush(); ui.unsay(); flee = 0.01; Object.assign(W.wave, { r: 1, k: 1.6 }); app.post?.pulse?.(calm ? 0.2 : 0.5, ctx.world(W.sky.position)); ctx.sfx('lock'); ctx.sfx('star'); xp.buzz([24, 50, 40]); xp.pop(ctx, 'refused', 'perfect'); W.vega.emote('joy'); ctx.act(null, 'joy'); app.post?.look?.('phares'); env.stormTarget = 0; env.target = 0.92; ctx.audio.setMood(0); W.beam.u.uP.value.x = 0.12; W.rays.forEach(r => { r.u.uP.value.x = 0; }); W.rest = 0.55; for (const c of W.chain) c.fresh = 1;
  ctx.tween(2.2, k => { W.veil = 1 - k; glow = 0.72 * (1 - k) + 0.1 * k; }).catch(() => {}); await ctx.wait(1.9); await ctx.say('n3');
}
