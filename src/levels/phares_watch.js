// The watch post: a brass lamp above the sea, twenty lanterns in four groups, four lighthouses, a block waiting for its seal.
// The story uses it on a calm evening, without a clock; the challenge "Tempête sur les feux" adds the storm.
import { THREE, PAL, G, Builder, block, textMesh, villager, matGlow } from '../core/kit.js';
import { clamp, damp } from '../core/noise.js';
import { release } from '../core/flow.js';
import { num } from './_props.js';
import { ship as makeShip, seal as makeSeal, SEA } from './phares_props.js';
import { Eye, FLEET, GOLD, RED, WARM, seaLight, beam, signs, buoys, cubes, waterAt, Hand, bolt, softer, tide, TIDE } from './phares_lens.js';
import { farLight, brassLamp, gallery, squall } from './phares_set.js';

const V3 = THREE.Vector3, UP = new V3(0, 1, 0), ease = k => k * k * (3 - 2 * k);
export const PER = 5, NEED = 3;
const ARC = 0.52; // size of the seal around the block: it closes inside the ring of the tide

/** one picture for each shape of screen. dwell: a small screen asks for a little more patience, since one beam covers more lanterns there; sky: the block (u, v, size in pixels); field: u0 u1 v0 v1 of the sea in play; grid: where the four groups gather */
const plan = () => {
  const W = innerWidth, H = innerHeight, a = W / H;
  if (a < 0.95) return { fov: 58, hz: 0.41, R: W * 0.142, dwell: 1, sky: [0.5, 0.315, W * 0.165], field: [0.12, 0.88, 0.5, 0.815], grid: [[0.28, 0.565], [0.72, 0.555], [0.29, 0.735], [0.72, 0.745]], sq: 0.86, lights: [0.1, 0.33, 0.73, 0.92], step: [1.1, 1.9], lamp: [0.5, 0.955, 8.4], vega: [0.85, 0.915, 10.4], tall: true };
  if (H < 520) return { fov: 46, hz: 0.45, R: H * 0.142, dwell: 1.2, sky: [0.72, 0.335, H * 0.158], field: [0.07, 0.93, 0.6, 0.87], grid: [[0.17, 0.72], [0.4, 0.75], [0.62, 0.72], [0.84, 0.74]], sq: 0.6, lights: [0.09, 0.27, 0.46, 0.94], step: [1.7, 1.0], lamp: [0.5, 1.0, 9], vega: [0.66, 0.95, 10.4], low: true };
  return { fov: 48, hz: 0.425, R: H * 0.094, dwell: 0.9, sky: [0.5, 0.355, H * 0.118], field: [0.07, 0.93, 0.545, 0.86], grid: [[0.17, 0.71], [0.39, 0.65], [0.61, 0.72], [0.83, 0.66]], sq: 0.8, lights: [0.12, 0.31, 0.69, 0.88], step: [1.7, 1.05], lamp: [0.5, 0.985, 9], vega: [0.66, 0.945, 10.4] };
};
/** five places of a group, in widths of the beam */
export const SHAPE = {
  ring: [0, 1, 2, 3, 4].map(i => [Math.sin(i * 1.2566) * 1.35, -Math.cos(i * 1.2566) * 1.35]), line: [-2.3, -1.15, 0, 1.15, 2.3].map((x, i) => [x, i % 2 ? 0.28 : -0.28]), vee: [[-1.9, -1], [-0.95, 0], [0, 0.95], [0.95, 0], [1.9, -1]],
  pairs: [[-1.6, -0.5], [-0.9, 0.2], [1.5, -0.7], [0.9, 0.1], [0.1, 1.3]], cross: [[0, 0], [1.4, 0.4], [-1.4, -0.4], [0.4, -1.35], [-0.4, 1.35]],
};

/**
 * Builds the set in ctx.root and plays it: S.round({...}) starts a block, S.live says whether the light counts.
 * on: { light(L), group(f, n), seal(all), early(n), late(), twin(at), squall(), snuff(L), ship() }: what the chapter or the challenge does with each event. dwell: seconds of light a lantern needs; clock: the ring of the tide around the block; S.pace: speed of the tide. S.leave() hides the post, S.arrive() opens it again
 * view(P): another picture, from the usual one; S.dwell and S.rest can change on the way; S.veil: the lanterns step back, 0 to 1
 */
export function watch(g, { on = {}, dwell = 0.4, storm = false, clock = false, ship = storm, view = null } = {}) {
  const { app, fx } = g, root = new THREE.Group(), C = app.camera; g.root.add(root);
  const S = { root, n: 0, live: false, groups: [], L: [], G: [], sky: new THREE.Group(), tipSky: new V3(), t: 0, T: 1e9, sail: 1, high: 1005, sealK: 0, sealed: true, k: 0, chain: Array.from({ length: 7 }, (_, i) => ({ sealed: true, h: 1000 - i * 5 })), wave: { r: 0, k: 0 }, twin: null, wind: null, up: 0, home: false, storm, pace: 1, dwell, rest: 0.55, veil: 0 };
  // ---------- the set: whatever does not depend on the shape of the screen ----------
  S.sign = signs(20 + 4); S.hull = buoys(20); S.beam = beam(WARM, { rain: storm ? 1 : 0.12 }); S.rays = FLEET.map(f => beam(f.c, { order: 4, rain: storm ? 0.5 : 0, tail: 0.9 })); S.gale = squall(); root.add(S.sign, S.hull, S.beam, ...S.rays, S.gale);
  const flat = [S.beam, ...S.rays, S.gale];
  S.lights = FLEET.map((f, i) => { const o = farLight(i); root.add(o); o.on = 0; o.pop = 0; return o; }); S.lamp = brassLamp(); S.tower = gallery(); S.vega = villager('#e2a63a', { scale: 1.25 }); root.add(S.lamp, S.tower, S.vega); S.bolt = bolt(g, root);
  S.cur = block('sys', 1, { logo: false }); S.arcs = makeSeal(); S.sky.add(S.cur, S.arcs); root.add(S.sky); if (clock) S.sky.add(S.tide = tide()); S.arcs.plate.visible = false; S.arcs.studs(0.6); S.arcs.rotation.set(0.42, 0.3, 0.12); S.arcs.scale.setScalar(ARC); S.arcs.halo.material.opacity = 0; S.arcs.halo.scale.multiplyScalar(0.62);
  S.cubes = cubes(26); { const b = new Builder(); b.glow(G.tor(0.17, 0.05, 6, 12), '#ffb63e', null, 0.55); S.link = new THREE.InstancedMesh(b.build().userData.glow.geometry, matGlow(), 80); S.link.frustumCulled = false; } root.add(S.cubes, S.link);
  if (ship) { S.ship = makeShip(); S.ship.remove(S.ship.q); S.fake = block(RED, 1, { logo: false }); S.fake.setColor(PAL.bad); S.ship.add(S.fake); S.ship.visible = false; root.add(S.ship); }
  for (let i = 0; i < 20; i++) S.L.push({ i, f: Math.floor(i / PER), u: 0.5, v: 0.6, was: [0.5, 0.6], ch: 0, lit: 0, on: 0, p: new V3(), sx: 0, sy: 0, pop: 0, mute: false });
  S.hand = new Hand(app); S.ax = innerWidth / 2; S.ay = innerHeight * 0.66;
  // other boats stay in port: only our lanterns are on the water
  const lm = g.isle.landmark, offs = []; let soft = 0, traffic = [], gone = false;
  S.arrive = () => { if (S.here || gone) return; S.here = root.visible = true; lm.harbor?.(false); soft = app.post?.miniature; if (app.post) app.post.miniature = false; app.noMirror?.push(...flat); app.scene.traverse(o => { if (/^(boats|dolphins|balloons)$/.test(o.name)) traffic.push(o); }); traffic.forEach(o => o.layers.disableAll()); };
  S.leave = () => { if (!S.here) return; S.here = S.home = S.live = root.visible = false; lm.harbor?.(true); if (app.post) app.post.miniature = soft; for (const o of flat) { const i = app.noMirror?.indexOf(o) ?? -1; if (i >= 0) app.noMirror.splice(i, 1); } traffic.forEach(o => o.layers.set(0)); traffic = []; app.rig.follow = null; };
  S.close = () => { if (gone) return; S.leave(); gone = true; offs.forEach(f => f()); release(root); root.removeFromParent(); S.sea.geometry.dispose(); }; g.offs.push(() => S.close()); S.arrive();

  // ---------- the layout, again each time the screen turns ----------
  S.lay = () => {
    const P = S.P = view ? view(plan()) : plan(), pitch = Math.atan((0.5 - P.hz) * 2 * Math.tan(P.fov * Math.PI / 360)), E = S.eye = new Eye([-6, SEA + 14, -38], { pitch, fov: P.fov }); S.w = innerWidth; S.h = innerHeight; S.R = P.R;
    if (S.sea) { S.sea.removeFromParent(); S.sea.geometry.dispose(); S.sea.material.dispose(); } S.sea = seaLight(g, E, { low: P.tall ? 0.96 : 1.02 }); root.add(S.sea);
    P.lights.forEach((u, i) => { const o = S.lights[i], q = E.sea(u, P.hz + 0.066 + (i % 3 ? 0.012 : 0)), k = 0.13 * innerHeight * E.px(q.d) / 15 * (P.tall ? 0.74 : P.low ? 0.78 : 1) * [1, 1.14, 1.05, 0.95][i]; o.position.set(q.x, SEA, q.z); o.scale.setScalar(k); o.rotation.y = Math.atan2(E.p.x - q.x, E.p.z - q.z); o.top = new V3(q.x, SEA + 19.3 * k, q.z); o.sign = new V3(q.x, SEA + 27.5 * k, q.z); });
    S.sky.position.copy(E.at(P.sky[0], P.sky[1], 96)); S.size = P.sky[2] * E.px(96); S.sky.scale.setScalar(S.size); S.tipSky.copy(S.sky.position).y -= S.size * (clock ? 1.72 : 1.36); S.right = E.r.clone(); S.fwd = E.f.clone().setY(0).normalize();
    const l = E.at(...P.lamp), q = 0.6, v = E.at(...P.vega); S.lamp.scale.setScalar(q); S.lamp.position.set(l.x, l.y - 2 * q, l.z); S.tower.position.set(l.x, l.y - 2 * q, l.z + 1.4); S.vega.position.set(v.x, l.y - 2 * q, v.z); S.vega.rotation.y = Math.PI + 0.25; S.hand.lift = Math.min(84, P.R * 1.25);
  };
  S.lay();
  /** the camera takes its place above the lamp */
  const goal = () => S.eye.p.clone().addScaledVector(S.eye.f, 20);
  S.enter = async (dur = 1.5) => { await g.cam._go(S.eye.p.clone(), goal(), S.eye.fov, 0, dur, 'cine', null); S.home = true; let lx = 0, ly = 0; app.rig.follow = (p, l, dt) => { const k = app.reduced ? 0 : 1, t = g.time; p.copy(S.eye.p); l.copy(goal()); app.rig.fov = S.eye.fov; lx = damp(lx, S.ax / S.w - 0.5, 2.4, dt); ly = damp(ly, S.ay / S.h - 0.6, 2.4, dt); l.addScaledVector(S.eye.r, (lx * 0.7 + Math.sin(t * 0.53) * 0.05) * k); l.y += (-ly * 0.35 + Math.sin(t * 0.71) * 0.05) * k + S.up * 4; }; };

  // ---------- a new block to seal ----------
  /** spec: { height, T: seconds before the tide, groups: [{ s, to, form, a, w, amp, ph, k }], twin, wind, still, face: something else than its number written on the block } */
  S.round = spec => {
    Object.assign(S, { t: 0, T: spec.T ?? 1e9, high: spec.height, G: spec.groups, twin: spec.twin || null, wind: spec.wind || null, sealK: 0, sealed: false, warn: 0 }); S.groups = FLEET.map(() => ({ lit: 0, done: false, mute: false }));
    for (const L of S.L) { L.lit = 0; L.ch = 0; L.mute = false; L.was = [L.u, L.v]; } S.sail = spec.still ? 1 : 0;
    const label = (o, host, color) => { S[o]?.removeFromParent(); const m = S[o] = textMesh(num(S.high, g.lang), { size: 0.46, k: 1.5, weight: 800, color }); m.tint = c => m.material.color.set(c); m.position.z = 0.62; m.material.depthTest = false; m.renderOrder = 40; host.add(m); }; if (spec.face) S.sky.add(S.numT = spec.face); else { label('numT', S.sky, '#ffffff'); if (S.fake) label('fakeT', S.fake, '#ffd5cf'); }
    S.cur.setColor(PAL.sys); S.cur.setGlow(0.8); S.arcs.arcs.forEach(A => { A.visible = false; A.k = 0; }); S.arcs.clamp(0); S.arcs.scale.setScalar(ARC); S.arcs.halo.material.opacity = 0;
  };
  /** the block goes back into the chain, sealed or not, and the next one comes */
  S.pass = (sealed, next) => { S.sealed = true; S.chain.unshift({ sealed, h: S.high, fresh: sealed ? 1 : 0 }); S.pushing = true; g.tween(0.55, k => { S.shift = k; }).then(() => { S.shift = 0; S.pushing = false; next(); S.cur.scale.setScalar(0.01); g.pop(S.cur, 1, 0.5).catch(() => {}); }).catch(() => {}); };
  /** the seal closes: everything turns gold and a wave of light runs over the sea */
  S.close3 = all => {
    if (S.tide) { S.tide.u.uWon.value = 1; S.tide.u.uK.value = 1; g.tween(0.42, k => { S.tide.u.uO.value = (1 - k) * 1.2; }, 'lin').catch(() => {}); }
    S.sealed = true; S.numT.tint('#6b3300'); S.cur.setColor(GOLD); S.cur.setGlow(1); S.arcs.tint(GOLD, 0.6); S.arcs.halo.material.color.set('#ff8a1e'); S.arcs.halo.material.opacity = 0.36; g.sfx('lock'); g.cam.shake(0.35); const w = g.world(S.sky.position, new V3()); app.post?.pulse?.(app.reduced ? 0.25 : all ? 0.5 : 0.35, w); for (const c of S.chain) if (!c.sealed) { c.sealed = true; c.fresh = 1; }
    Object.assign(S.wave, { r: 1, k: all ? 1.5 : 1 }); fx.burst(w, [GOLD, '#fff4d0', WARM], 46, { speed: S.size * 2.4, size: S.size * 0.22, life: 1.2, grav: -S.size * 0.5, up: S.size * 0.4 }); S.vega.emote(all ? 'joy' : 'proud'); S.flare = 1; const hm = S.arcs.halo.material; g.tween(1.5, k => { if (S.sealed) hm.opacity = 0.36 - 0.3 * k; }, 'out').catch(() => {}); return g.tween(0.5, k => { S.arcs.clamp(k); S.arcs.scale.setScalar(ARC + 0.24 * (1 - k)); S.arcs.rotation.y = 0.3 + (1 - k) * 3; }, 'out').catch(() => {});
  };

  // ---------- every frame ----------
  const A = new V3(), B = new V3(), W1 = new V3(), ray = new V3(), sv = new V3(), one = new V3(1, 1, 1), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E3 = new THREE.Euler(), trail = [], world = (v, o) => g.stage.localToWorld(o.copy(v));
  const px = v => { sv.copy(v); g.stage.localToWorld(sv).project(C); return [(sv.x * 0.5 + 0.5) * S.w, (0.5 - sv.y * 0.5) * S.h]; }; S.toScreen = px;
  const place = L => { // where the lantern should be now, in parts of the screen
    const P = S.P, q = S.G[L.f], g0 = P.grid[q.s], g1 = P.grid[q.to], e = q.to === q.s ? 0 : ease(clamp((S.t - 1.5) / (S.T * 0.75))), [ox, oy] = q.form[L.i % PER], a = q.a + q.w * S.t, br = q.k * (1 + (q.amp ? 0.10 * Math.sin(S.t * 0.8 + q.ph) : 0)), c = Math.cos(a), s = Math.sin(a), x = (ox * c - oy * s) * br + Math.sin(S.t * 0.62 + q.ph) * q.amp, y = ((ox * s + oy * c) * br + Math.cos(S.t * 0.47 + q.ph * 1.7) * q.amp * 0.5) * P.sq;
    L.tu = clamp(g0[0] + (g1[0] - g0[0]) * e + x * P.R / S.w, P.field[0], P.field[1]); L.tv = clamp(g0[1] + (g1[1] - g0[1]) * e + Math.sin(Math.PI * e) * (L.f % 2 ? 0.09 : -0.07) * P.sq + y * P.R / S.h, P.field[2], P.field[3]);
  };
  const chainAt = (j, o) => { const [a, b] = S.P.step; return o.copy(S.sky.position).addScaledVector(S.right, -S.size * j * (a + 0.12)).addScaledVector(S.fwd, S.size * b * (j + 0.1 * j * j)).setY(S.sky.position.y + S.size * (0.34 * Math.sin(j * 0.9 + g.time * 0.5) * Math.min(1, j) + 0.1 * j)); };
  const spark = (from, to, color) => trail.push({ a: from.clone(), b: to.clone(), t: 0, c: color, h: from.distanceTo(to) * 0.07 });
  const light = L => {
    const F = S.groups[L.f]; L.lit = 1; L.pop = 1; F.lit++; on.light?.(L, F); spark(L.p, S.lights[L.f].sign, FLEET[L.f].c); if (F.lit < NEED || F.done) return;
    F.done = true; const n = S.groups.filter(f => f.done).length; g.sfx('lamp', { pitch: n }); S.lights[L.f].pop = 1; for (const o of S.L) if (o.f === L.f && !o.lit) { o.lit = 1; o.pop = 0.6; } const Ar = S.arcs.arcs[n - 1]; if (Ar) { Ar.visible = true; Ar.userData.m.emissive.set(FLEET[L.f].c); Ar.userData.m.emissiveIntensity = 0.5; g.tween(0.5, q => { Ar.k = q; }, 'out').catch(() => {}); } on.group?.(L.f, n);
  };

  const steer = dt => { // the light follows the hand, softly
    const H = S.hand.update(dt), f = 1 - Math.exp(-15 * dt), R = S.R; S.ax += (H.x - S.ax) * f; S.ay += (H.y - S.ay) * f; S.k = damp(S.k, S.live ? 1 : S.home ? S.rest : 0, 4, dt); C.updateMatrixWorld(); ray.set(S.ax / S.w * 2 - 1, 1 - S.ay / S.h * 2, 0.5).unproject(C).sub(C.position).normalize(); const far = Math.min(ray.y < -0.004 ? C.position.y / -ray.y : 1e9, 150); B.copy(C.position).addScaledVector(ray, far);
    S.lamp.gun.lookAt(B); S.lamp.gun.rotateY(Math.PI); S.lamp.gun.localToWorld(A.set(0, 0, -1)); S.beam.u.uK.value = S.k * (1 + 0.5 * (S.flare || 0)); S.beam.between(C, A, B, 0.55 / (A.distanceTo(C.position) * 2 * S.eye.T) * S.h, R); S.flare = damp(S.flare || 0, 0, 3, dt);
    const U = S.sea.u, w = S.wave; U.uAim.value.set(S.ax / S.w * 2 - 1, 1 - S.ay / S.h * 2, R * 2 / S.h, C.aspect); U.uK.value = S.k * 1.15; if (w.k > 0) { w.r += dt * (46 + w.r * 0.7); w.k = Math.max(0, w.k - dt * 0.62); } world(S.sky.position, W1); U.uW.value.set(W1.x, W1.z, w.r, w.k);
  };
  const blow = (dt, play) => { // the squall crosses the sea. Returns its place and its half width, in parts of the screen
    const w = S.wind; if (!w || S.sealed) { S.gale.visible = false; return [-9, 0]; } const P = S.P, ww = P.tall ? 0.16 : 0.09, b = w.t; if (play) { w.t += dt; if (b < 0 && w.t >= 0) { on.squall?.(); g.sfx('wind'); const u = w.dir > 0 ? 0.1 : 0.9; S.bolt.strike(S.eye.at(u, 0, 420), S.eye.at(u + 0.03, P.hz, 420), { w: 1.8 }); } }
    const x = w.dir > 0 ? -0.2 + 1.4 * w.t / w.dur : 1.2 - 1.4 * w.t / w.dur; S.gale.u.uX.value.set(x, ww, P.field[3] + 0.03, C.aspect); S.gale.u.uK.value = clamp(w.t * 2) * clamp((w.dur - w.t) * 2); S.gale.visible = w.t > 0 && w.t < w.dur; return S.gale.visible ? [x, ww] : [-9, 0];
  };
  const float = (dt, play, wx, ww) => {
    S.sail = Math.min(1, S.sail + dt / 0.9); const se = ease(S.sail), t = g.time, R = S.R;
    for (const L of S.L) {
      place(L); const F = S.groups[L.f]; L.u = L.was[0] + (L.tu - L.was[0]) * se; L.v = L.was[1] + (L.tv - L.was[1]) * se;
      const E = S.eye, q = E.sea(L.u, L.v, L.p), rs = R * 0.35 * Math.pow(clamp(40 / q.d, 0.2, 1.2), 0.18) * E.px(q.d), y = waterAt(app, q.x, q.z), kb = rs * 0.66, tx = Math.sin(t * 1.3 + L.i * 2) * 0.13, tz = Math.cos(t * 1.1 + L.i) * 0.13; L.pop = damp(L.pop, 0, 6, dt); S.hull.put(L.i, q.x, y - 0.1 * kb, q.z, kb, tx, tz, L.i); L.p.set(q.x - tz * rs * 1.6, y + kb * 2 + rs * 0.95, q.z); L.r = rs;
      [L.sx, L.sy] = px(L.p); L.in = S.k > 0.7 && Math.hypot(L.sx - S.ax, L.sy - S.ay) < R * 0.98;
      if (play && !F.done) { if (Math.abs(L.sx / S.w - wx) < ww) { if (L.lit) { L.lit = 0; F.lit--; g.sfx('close'); if (!S.wind.hurt) { S.wind.hurt = 1; on.snuff?.(L); } } L.ch = Math.max(0, L.ch - dt * 3); } else if (!L.lit) { if (L.in) { L.ch += dt / (S.dwell * S.P.dwell) * (L.mute ? 0.55 : 1); if (L.mute && L.ch > 0.45) { L.ch = 0.05; on.mute?.(L); } if (L.ch >= 1) { L.ch = 1; light(L); } } else L.ch = Math.max(0, L.ch - dt * 0.9); } }
      L.on = damp(L.on, L.lit ? 1 : 0, 9, dt); S.hull.shine(L.i, 1.6 + 5 * L.on + (L.in ? 6 : 0), L.on > 0.5 ? FLEET[L.f].c : WARM); S.sign.put(L.i, L.p, { size: rs * (1 - 0.4 * S.veil) * (1 + L.pop * 0.7 + (L.ch > 0 && L.ch < 1 ? 0.06 * Math.sin(t * 30) * L.ch : 0)), shape: FLEET[L.f].shape, color: L.mute ? '#7d7896' : FLEET[L.f].c, fill: Math.max(L.ch, L.on), on: L.on, dim: (L.mute ? 0.55 : L.lit || !F.done ? 1 : 0.6) * (1 - 0.88 * S.veil), streak: 0.8 });
    } S.hull.instanceMatrix.needsUpdate = S.hull.instanceColor.needsUpdate = true;
  };
  const shine = dt => { // the lighthouses and the rays they send to the block
    S.lights.forEach((o, i) => { const F = S.groups[i] || { lit: 0 }, s = S.R * (S.P.tall ? 0.30 : 0.33) * S.eye.px(o.position.distanceTo(S.eye.p)), r = S.rays[i]; o.on = damp(o.on, F.done ? 1 : 0, 6, dt); o.pop = damp(o.pop, 0, 5, dt); S.sign.put(20 + i, o.sign, { size: s * (1 - 0.4 * S.veil) * (1 + o.pop * 0.9), shape: FLEET[i].shape, color: F.mute ? '#7d7896' : FLEET[i].c, fill: Math.min(1, F.lit / NEED), on: o.on, dim: (F.mute ? 0.6 : 1) * (1 - 0.88 * S.veil) }); r.u.uK.value = o.on * (0.85 + 0.15 * Math.sin(g.time * 7 + i)) * 0.9 * (1 - 0.7 * S.veil); B.copy(o.top).sub(S.sky.position); B.addScaledVector(S.fwd, -B.dot(S.fwd)).normalize().multiplyScalar(S.size * (clock ? TIDE : 1.05)).add(S.sky.position); r.between(C, world(o.top, A), world(B, W1), 3, S.P.sky[2] * 0.2); }); // the ray stops at the ring: the number of the block stays readable
  };
  const above = (dt, play) => { // the block, its seal, and the five blocks to come
    const t = g.time, done = S.groups.filter(f => f.done).length, ready = S.ready = done >= 3 && !S.sealed, [bx, by] = px(S.sky.position), lit = ready && play && Math.hypot(bx - S.ax, by - S.ay) < S.R + S.P.sky[2] * 0.45, h = S.arcs.halo.material; S.done = done; S.sealK = lit ? S.sealK + dt / 0.26 : Math.max(0, S.sealK - dt * 3);
    if (!S.sealed) { S.sky.scale.setScalar(S.size * (1 + (ready ? 0.045 * Math.sin(t * 9) : 0) + S.sealK * 0.12)); S.cur.setGlow(0.7 + 0.3 * Math.min(1, done / 3)); if (ready) h.color.set('#ff8a1e'); h.opacity = damp(h.opacity, ready ? 0.26 + 0.1 * Math.sin(t * 9) : 0, 6, dt); S.arcs.rotation.y = t * 0.5; } if (lit && S.sealK >= 1) on.seal?.(done === 4);
    const soon = on.early && play && !ready && S.k > 0.7 && Math.hypot(bx - S.ax, by - S.ay) < S.P.sky[2] * 0.6; S.earlyK = soon ? (S.earlyK || 0) + dt : 0; if (S.earlyK > 0.5) { S.earlyK = -2.5; on.early(done); }
    S.arcs.arcs.forEach((Ar, k) => { if (!Ar.visible) return; const a = Math.PI / 2 + k * Math.PI * 2 / 3, d = (1 - Ar.k) * 5; Ar.position.set(Math.cos(a) * d, (1 - Ar.k) * 2, -Math.sin(a) * d); Ar.scale.setScalar(0.2 + 0.8 * Ar.k); }); S.cur.rotation.y = Math.sin(t * 0.6) * 0.16;
    if (!clock) return; const T = S.tide, left = clamp(1 - S.t / S.T), hot = left < 0.3 && !S.sealed; T.visible = !S.pushing; if (!S.sealed) { T.u.uK.value = left; T.u.uO.value = damp(T.u.uO.value, 1, 9, dt); T.u.uWon.value = 0; T.scale.setScalar(1 + (hot ? 0.03 * Math.sin(t * 11) : 0)); }
    if (hot && play) { const n = Math.ceil(left * 14); if (n !== S.warn) { S.warn = n; g.sfx(n === 5 ? 'alarm' : 'tick', { pitch: 7 - n }); } }
  };
  const past = dt => { // the sealed blocks, one behind the other
    let n = 0, l = 0; const t = g.time, s0 = S.size * 0.86, sh = S.pushing ? S.shift : 0; S.chain.length = Math.min(S.chain.length, 24);
    S.chain.forEach((c, i) => { c.fresh = damp(c.fresh || 0, 0, 2.5, dt); if (i === 0 && S.pushing) return; chainAt(i + (S.pushing ? sh : 1), A); Q.setFromAxisAngle(UP, 0.12 * Math.sin(t * 0.7 + i) + 0.25); S.cubes.setMatrixAt(n, M.compose(A, Q, one.setScalar(s0 * (1 + 0.25 * c.fresh)))); S.cubes.tint(n++, c.sealed ? '#ffbe45' : '#4f7dff', 1 + 2.2 * c.fresh); });
    one.setScalar(s0); for (let j = 0; j < S.chain.length; j++) for (let q = 0; q < 3; q++) { chainAt(j + sh + 0.38 + q * 0.12, A); S.link.setMatrixAt(l++, M.compose(A, Q.setFromEuler(E3.set(q % 2 ? Math.PI / 2 : 0, 0.4, 0)), one)); } S.cubes.count = n; S.link.count = l; S.cubes.instanceMatrix.needsUpdate = S.cubes.instanceColor.needsUpdate = S.link.instanceMatrix.needsUpdate = true;
    if (S.pushing) { chainAt(sh, A); S.cur.position.copy(A).sub(S.sky.position).divideScalar(S.sky.scale.x); } else S.cur.position.set(0, 0, 0); S.numT.visible = S.arcs.visible = !S.pushing;
  };
  const prowl = (dt, play) => { // the dark ship and its other block of the same height
    const T = S.twin, V = S.ship; if (!V) return; if (T && S.sealed && T.flee != null && V.visible) { T.flee += dt; T.sx = -999; S.fake.visible = false; const q = T.flee; V.position.x += dt * T.dir * 16; V.position.z -= dt * 22; V.position.y -= dt * q * 2.2; V.rotation.z = Math.sin(q * 3) * 0.1; V.rotation.x = -0.06 * q; return; }
    if (!T || S.sealed) { V.visible = false; if (T) T.sx = -999; return; } S.fake.visible = true; if (play) T.t += dt; const k = T.t / T.dur, P = S.P, F = P.field; V.visible = k > 0 && k < 1; T.sx = -999; if (!V.visible) return; if (!T.seen) { T.seen = 1; on.ship?.(); }
    let u, v; if (T.guard) { u = P.sky[0] + Math.sin(T.t * 0.9) * 0.16 * T.dir + (k < 0.15 ? (0.15 - k) * 5 * T.dir : k > 0.88 ? (k - 0.88) * 6 * T.dir : 0); v = F[2] - 0.012; } else { u = T.dir > 0 ? -0.15 + 1.3 * k : 1.15 - 1.3 * k; v = F[2] + (F[3] - F[2]) * (0.2 + 0.6 * T.v) + 0.03 * Math.sin(T.t); }
    const t = g.time, q = S.eye.sea(u, v, A), len = (P.tall ? 0.42 : 0.30 * S.h / S.w) * S.w * S.eye.px(q.d) / 30, way = T.guard ? Math.cos(T.t * 0.9) * T.dir : T.dir; V.position.set(q.x, waterAt(app, q.x, q.z) - 0.6 * len, q.z); V.scale.setScalar(len * 0.9); T.face = damp(T.face ?? way, way > 0 ? 1 : -1, 3, dt); V.rotation.set(Math.sin(t * 1.1) * 0.05, T.face > 0 ? 0 : Math.PI, Math.sin(t * 0.9) * 0.06); S.fake.position.set(0.4, 13 + Math.sin(t * 2) * 0.4, 0); S.fake.scale.setScalar(8.6 * (1 + 0.14 * T.hot)); S.fake.rotation.y = -V.rotation.y; V.updateMatrixWorld(); S.fake.getWorldPosition(W1); root.worldToLocal(A.copy(W1));
    [T.sx, T.sy] = px(A); T.cool -= dt; T.hot = play && T.cool <= 0 && Math.hypot(T.sx - S.ax, T.sy - S.ay) < S.R * 1.05 ? T.hot + dt / 0.36 : Math.max(0, T.hot - dt * 2.5); S.fake.setGlow(0.75 + 0.25 * Math.sin(t * 6)); if (T.hot >= 1) { T.hot = 0; T.cool = 2; on.twin?.(A.toArray()); fx.burst(W1, PAL.bad, 30, { speed: 9, size: 1.3, life: 0.9 }); }
  };
  offs.push(g.on(dt => {
    if (!S.here) return; softer(); if (g.paused) dt = 0; if (S.w !== innerWidth || S.h !== innerHeight) S.lay(); const play = S.live && !g.paused && !S.sealed; steer(dt); if (!S.G.length) return;
    if (play) { S.t += dt * S.pace; if (S.t >= S.T) on.late?.(); } const [wx, ww] = blow(dt, play); float(dt, play && !S.sealed, wx, ww); shine(dt); above(dt, play && !S.sealed); past(dt); prowl(dt, play && !S.sealed); S.sign.flush();
    for (let i = trail.length - 1; i >= 0; i--) { const s = trail[i], k = Math.min(1, s.t += dt / 0.5); A.lerpVectors(s.a, s.b, ease(k)); A.y += Math.sin(Math.PI * k) * s.h; world(A, W1); if (dt) fx.emit(W1, s.c, { size: S.eye.px(W1.distanceTo(C.position)) * 26, life: 0.34, k: 2.4 }); if (k >= 1) trail.splice(i, 1); }
    if (S.storm && !app.reduced && S.live && g.time > (S.nextBolt ?? 6)) { S.nextBolt = g.time + 7 + Math.random() * 8; const u = 0.08 + Math.random() * 0.84; S.bolt.strike(S.eye.at(u, -0.02, 420), S.eye.at(u + 0.04 - Math.random() * 0.08, S.P.hz, 420), { w: 1.3 + Math.random(), flash: 0.06 }); }
    S.after?.(dt);
  }));

  // ---------- small helps ----------
  /** a point of the stage that is seen at (x, y) pixels right now */
  S.under = (x, y) => { const v = new V3(x / S.w * 2 - 1, 1 - y / S.h * 2, 0.5).unproject(C).sub(C.position).normalize().multiplyScalar(40).add(C.position); return g.stage.worldToLocal(v).toArray(); };
  /** a label that follows something: tell(key, p => p.copy(...)), tell(null) */
  S.tell = (key, at, vars, cls = '') => { S.tip?.remove(); S.tip = key ? g.tag(new V3(), g.t(key, vars), { cls }) : null; if (S.tip) at(S.tip.pos), (S.tip.at = at); }; offs.push(() => S.tell(null), g.on(() => S.tip?.at(S.tip.pos)));
  /** above the group f */
  S.over = f => p => { const L = S.L.filter(o => o.f === f); S.eye.at(L.reduce((q, o) => q + o.sx, 0) / L.length / S.w, (Math.min(...L.map(o => o.sy)) - S.R * 1.15) / S.h, 60, p); };
  S.overSky = p => p.copy(S.tipSky);
  /** the group that is still to be lit once three lighthouses shine */
  S.last = () => S.groups.findIndex(f => !f.done);
  /** a way around the dark ship, never across it */
  S.dodge = (x, y) => {
    const T = S.twin; if (!T || !(T.sx > -900)) return [x, y]; const R = S.R, dx = x - T.sx, dy = y - T.sy, d = Math.hypot(dx, dy) || 1, m = R * 1.25; if (d < m) { x = T.sx + dx / d * m; y = T.sy + dy / d * m; }
    const mx = S.ax - T.sx, my = S.ay - T.sy, dm = Math.hypot(mx, my) || 1; if (dm < R * 1.7 && mx * (x - S.ax) + my * (y - S.ay) < 0) { const s = Math.sign(mx * (y - S.ay) - my * (x - S.ax)) || 1; x = T.sx + (mx / dm * 0.8 - my / dm * s * 0.9) * R * 1.6; y = T.sy + (my / dm * 0.8 + mx / dm * s * 0.9) * R * 1.6; } return [x, y];
  };
  /** where to aim at a lantern, taking its neighbors when they fit in the light */
  S.aimAt = G0 => { let x = G0.sx, y = G0.sy; const near = S.L.filter(o => o !== G0 && !o.lit && !o.mute && !S.groups[o.f].done && Math.hypot(o.sx - x, o.sy - y) < S.R * 1.5).sort((a, b) => Math.hypot(a.sx - x, a.sy - y) - Math.hypot(b.sx - x, b.sy - y))[0]; return near ? [(x + near.sx) / 2, (y + near.sy) / 2] : [x, y]; };
  return S;
}
