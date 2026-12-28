// The storm: four small lighthouses on their reefs, five lanterns afloat around each of them, one block above, and one round light that follows the hand.
import { stage } from '../core/stage.js';
import { THREE, glow } from '../core/kit.js';
import { damp } from '../core/noise.js';
import { uniforms } from '../core/env.js';
import { Ray, Rain, wave } from '../levels/phares_parts.js';
import { tier } from '../core/stage_glass.js';
import { Shore } from './phares_sea.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z), clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), ease = k => k * k * (3 - 2 * k), TAU = Math.PI * 2, X = V(1, 0, 0);
export const PER = 5, NEED = 3, FULL = 2.75;
/** how five lanterns share the circle around their lighthouse: [turn, distance] */
export const FORM = { ring: [0, 1, 2, 3, 4].map(i => [i / 5, 1]), star: [0, 1, 2, 3, 4].map(i => [i / 5, i % 2 ? 0.80 : 1.16]), pair: [[0, 1], [0.13, 1], [0.44, 1.04], [0.57, 1.04], [0.78, 0.9]], arc: [[0, 1], [0.14, 1], [0.28, 1], [0.42, 1], [0.70, 1]] };

/** one picture for each shape of screen. w = metres across the screen at the foot of the towers, R = radius of the light, ring = how far the lanterns circle from their lighthouse, sky = the block and its size, spots = the four lighthouses, lamp = height of a lantern, wide = how far the sea of play goes, say = where the squall is announced, clear of the chain */
const picture = () => {
  const W = innerWidth, H = innerHeight;
  if (W / H < 0.95) return { fov: 40, pitch: 0.52, w: 12.4, look: [0, 4.4, 0], R: 2.1, ring: 2.4, dwell: 0.95, sky: [0, 8.3, -4.5], size: 2.4, max: 2, spots: [[-3.05, -4.6], [3.05, -4.6], [-3.05, 5], [3.05, 5]], lamp: 0.95, wide: 5.6, say: 0, gale: 1.9, twin: 1.5 };
  if (H < 520) return { fov: 34, pitch: 0.44, w: 26.5, look: [0, 3.0, 0], R: 1.75, ring: 1.95, dwell: 1.12, sky: [0, 4.7, -2], size: 1.9, max: 2, spots: [[-8.6, 0.7], [-3, -0.5], [3, -0.5], [8.6, 0.7]], lamp: 1.0, wide: 11, say: 7, gale: 2.0, twin: 1.6 };
  return { fov: 34, pitch: 0.42, w: 21.5, look: [0, 2.65, 0], R: 1.5, ring: 1.65, dwell: 0.85, sky: [0, 4.75, -2], size: 2.1, max: 3, spots: [[-7.5, 0.5], [-2.55, -0.5], [2.55, -0.5], [7.5, 0.5]], lamp: 0.78, wide: 9.8, say: 6.4, gale: 1.7, twin: 1.4 };
};

/** the light follows the finger (a little above it), the mouse or the arrows */
class Hand {
  constructor(app) { const p = app.input.ptr; Object.assign(this, { app, x: innerWidth / 2, y: innerHeight * 0.64, up: 0, vx: 0, vy: 0, lx: p.x, ly: p.y, lift: 74 }); }
  update(dt) {
    const I = this.app.input, p = I.ptr, K = I.keys, W = innerWidth, H = innerHeight, h = (...c) => c.some(q => K.has(q)), kx = (h('ArrowRight', 'KeyD') ? 1 : 0) - (h('ArrowLeft', 'KeyA', 'KeyQ') ? 1 : 0) + (I.pad?.x || 0), ky = (h('ArrowDown', 'KeyS') ? 1 : 0) - (h('ArrowUp', 'KeyW', 'KeyZ') ? 1 : 0) - (I.pad?.y || 0), v = Math.min(1100, 520 + W * 0.36), moved = p.x !== this.lx || p.y !== this.ly;
    if (kx || ky) this.keys = true; else if (moved) this.keys = false; this.vx = damp(this.vx, kx * v, 9, dt); this.vy = damp(this.vy, ky * v * 0.72, 9, dt);
    if (this.keys) { this.x += this.vx * dt; this.y += this.vy * dt; } else if (moved || p.down) { const touch = p.type !== 'mouse'; this.up = damp(this.up, touch ? this.lift : 0, 9, dt); if (!touch || p.down) { this.x = p.x; this.y = p.y - this.up; } }
    this.lx = p.x; this.ly = p.y; this.x = clamp(this.x, 0, W); this.y = clamp(this.y, 0, H); return this;
  }
}
const FLAT = 'varying vec2 vP; void main(){ vP = position.xy; gl_Position = projectionMatrix*modelViewMatrix*vec4(position, 1.0); }', END = '\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n';
const paint = (body, uni, o = {}) => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: uni, vertexShader: FLAT, fragmentShader: `varying vec2 vP; ${body}`, ...o });

/**
 * S.round({ height, T, groups: [{ form, a, w, amp, ph, k }], twin, wind, still }) starts a block. S.live says whether the light counts, S.pace is the speed of the tide.
 * on: { light(L, F), group(f, n), seal(all), late(), twin(at), squall(), snuff(L), ship() }: what the challenge does with each event
 */
export function plaza(g, { on = {}, dwell = 0.4 } = {}) {
  const { app, fx } = g, go = p => { p?.catch?.(() => {}); }, K = stage(g), cam = app.camera, lm = g.isle.landmark, towers = lm.towers, S = { K, n: 0, live: false, groups: [], G: [], L: [], t: 0, T: 1e9, sail: 1, sealK: 0, sealed: true, k: 0, twin: null, wind: null, pace: 1, sky: V(0, 0, 0), sx: 0, sy: 0 }; K.calm();
  lm.take(); g.offs.push(() => lm.reset()); let P = picture(), A = null, ring = null; S.P = P;
  const lamps = K.lanterns(Array.from({ length: 4 * PER }, () => [0, 0, 0]), { size: P.lamp }); lamps.raycast = () => {}; for (let i = 0; i < 4 * PER; i++) S.L.push({ i, f: Math.floor(i / PER), x: 0, z: 0, was: [0, 0], ch: 0, lit: 0, on: 0, pop: 0, sx: 0, sy: 0, p: lamps.spots[i].position });
  const sea = S.sea = new Shore(g, K, lamps);
  // the light on the water, as a lens throws it: rings of glass cut one inside the other, a crisp edge; and the same light in the air, near the block
  const uL = { uK: { value: 0 }, uTime: uniforms.uTime }, pool = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 2.6).rotateX(-Math.PI / 2), paint(`uniform float uK, uTime; void main(){ float r = length(vP), e = fwidth(r), in_ = smoothstep(1.0 + e, 1.0 - e, r), rim = smoothstep(0.026 + e, 0.026 - e, abs(r - 0.984)), out_ = exp(-max(r - 1.0, 0.0)*11.0)*step(1.0, r)*smoothstep(1.3, 1.08, r);
    float q = r*r*4.6, cut = abs(fract(q) - 0.5)*2.0, w = fwidth(q)*2.0, lens = smoothstep(0.80 - w, 1.0, cut)*smoothstep(0.30, 0.55, r)*in_, ca = sin(vP.x*13.0 + uTime*2.1 + sin(vP.y*9.0 - uTime*1.7)*1.6)*sin(vP.y*11.0 - uTime*1.6 + sin(vP.x*8.0 + uTime*1.3)*1.8), net = smoothstep(0.25, 0.0, abs(ca))*in_;
    vec3 c = mix(vec3(1.0, 0.955, 0.86), vec3(1.0, 0.985, 0.94), rim); c = mix(c, vec3(1.0, 0.90, 0.70), lens*0.6); float a = max(in_*(0.34 + 0.16*r*r + 0.16*lens + 0.11*net), rim*0.98) + out_*0.26*(1.0 - rim); gl_FragColor = vec4(c, a*uK);` + END + '}', uL, { vertexShader: FLAT.replace('position.xy;', 'position.xz;') })), air = glow('#fff6e2', 1, 0); pool.position.y = 0.05; pool.renderOrder = 2; K.add(pool, air); pool.raycast = air.raycast = () => {};
  // the time left before the tide: one thin ring of light around the block
  const uT = { uK: { value: 1 }, uO: { value: 0 }, uC: { value: new THREE.Color('#ffffff') } }, tide = new THREE.Mesh(new THREE.RingGeometry(1, 1.045, 128), paint('uniform float uK, uO; uniform vec3 uC; void main(){ float a = atan(-vP.x, vP.y)/6.28318; a = a < 0.0 ? a + 1.0 : a; float on = step(1.0 - uK, a); gl_FragColor = vec4(uC, uO*mix(0.16, 0.95, on));' + END + '}', uT)); tide.renderOrder = 4; tide.raycast = () => {}; K.add(tide);
  const paths = towers.map(() => { const m = new THREE.Mesh(new THREE.RingGeometry(0.988, 1.012, 96).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0, depthWrite: false })); m.raycast = () => {}; m.position.y = 0.04; K.add(m); return m; });
  let gale = null; const fine = tier() ? K.add(new Rain({ w: 34, h: 26, at: [0, 6, 3] })) : null; if (fine) { fine.rotation.set(-0.3, 0, -0.24); }
  g.offs.push(() => { fine?.dispose(); for (const m of [pool, tide, ...paths]) { m.geometry.dispose(); m.material.dispose(); } air.material.dispose(); gale?.dispose(); rays.forEach(r => r?.dispose()); });
  const rays = [null, null, null, null], eye = i => towers[i].eye.clone().multiplyScalar(towers[i].size).add(V(P.spots[i][0], 0, P.spots[i][1])), hand = new Hand(app), w3 = V(0, 0, 0), dir = V(0, 0, 0), hit = V(0, 0, 0);
  S.ax = innerWidth / 2; S.ay = innerHeight * 0.64; S.aim = V(0, 0, 0);
  const px = p => { g.stage.localToWorld(w3.copy(p)).project(cam); return [(w3.x * 0.5 + 0.5) * innerWidth, (0.5 - w3.y * 0.5) * innerHeight]; }; S.px = px;

  // ---------- the layout, again each time the screen turns ----------
  const lens = () => { const a = innerWidth / innerHeight, d = P.w / 2 / (Math.tan(P.fov * Math.PI / 360) * a), l = V(...P.look); return [l.clone().add(V(0, Math.sin(P.pitch) * d, Math.cos(P.pitch) * d)), l]; };
  S.lay = () => {
    P = S.P = picture(); S.w = innerWidth; S.h = innerHeight; S.unit = S.w / P.w; S.sq = Math.sin(P.pitch); S.sky.set(...P.sky); hand.lift = Math.min(84, P.R * S.unit * 1.25); if (A) { A.at.copy(S.sky); A.max = P.max; }
    towers.forEach((t, i) => { const up = t.want; lm.put(i, ...P.spots[i], FULL / (t.h + 2.45)); t.rotation.y = 0; if (up) { t.up = 0.999; lm.rise(i); } if (rays[i]) { rays[i].dispose(); rays[i].removeFromParent(); } const r = rays[i] = new Ray(eye(i), S.sky.clone().add(V(0, -P.size * 0.47, 0)), { width: P.size * 0.028 }); r.on = 0; K.add(r); });
    gale?.removeFromParent(); gale?.dispose(); gale = K.add(new Rain({ w: P.gale * 3.4, h: 17, at: [0, 7.6, P.spots[3][1] + P.R] })); gale.rotation.x = -P.pitch * 0.5; sea.lay(P.spots, P.ring * 0.50);
  };
  S.lay(); A = K.chain({ axis: 'x', at: P.sky, size: P.size, gap: 0.65, first: 1000, count: 0, max: P.max });
  S.enter = async (dur = 1.4) => { const [p, l] = lens(); go(g.cam._go(p, l, P.fov, 0, dur, 'cine', null)); await g.wait(dur * 0.5); for (let i = 0; i < 4; i++) { lm.rise(i); await g.wait(0.12); } await g.wait(dur * 0.5); S.home = true; app.rig.follow = (a, b) => { const [p2, l2] = lens(); a.copy(p2); b.copy(l2); app.rig.fov = P.fov; }; g.offs.push(() => { app.rig.follow = null; }); };

  // ---------- a new block to lock ----------
  S.round = spec => {
    Object.assign(S, { t: 0, T: spec.T, G: spec.groups, wind: spec.wind || null, sealK: 0, sealed: false, warn: 0, sail: spec.still ? 1 : 0 }); S.groups = towers.map(() => ({ lit: 0, done: false })); towers.forEach(t => t.set(0)); rays.forEach(r => { r.on = 0; });
    if (S.twin?.b) drop(S.twin); S.twin = spec.twin || null; if (S.twin) { const b = S.twin.b = K.block({ kind: 'bad', size: P.twin, pays: 3, n: K.num(spec.height), seed: spec.height }); b.fade(1); b.visible = false; } for (const L of S.L) { L.lit = 0; L.ch = 0; L.was = [L.x, L.z]; }
    ring = null; S.busy = true; const first = !A.blocks.length; go(A.push({ n: K.num(spec.height), seed: spec.height }, { from: [P.size * 1.4, 0, 0], dur: first ? 0.5 : 0.55, sound: 'drop' })); S.block = A.blocks.at(-1); ring = A.ring(S.block); ring.ring.rotation.y = Math.PI; ring.position.y = P.size * 0.04; ring.rotation.x = 0.06; go(g.wait(0.5).then(() => { S.busy = false; }));
    while (A.blocks.length > P.max + 2) { const b = A.blocks.shift(); A.locks = A.locks.filter(l => l.b !== b); b.removeFromParent(); b.dispose(); }
  };
  const drop = T => { const b = T.b; if (!b) return; T.b = null; const y = b.position.y, f0 = b.u.uFade.value; go(g.tween(0.35, k => { b.fade(Math.max(k, f0)); b.position.y = y - 0.8 * k; }).then(() => { b.removeFromParent(); b.dispose(); })); };
  /** the block takes its place in the chain, locked or not, and the next one comes */
  S.pass = next => { S.sealed = true; if (S.twin) drop(S.twin); const r = ring; if (r) go(g.wait(0.1).then(() => g.tween(0.3, k => r.fade(k)))); rays.forEach(q => { q.on = 0; }); next(); };
  /** the clasp clicks, and the mint runs down to every block that was waiting for a lock */
  S.lock = all => { S.sealed = true; const r = ring, b = S.block; go(g.tween(0.12, k => r.clip(1.5 - 0.5 * k), 'in')); g.sfx('lock'); g.cam.shake(0.25); go(wave(g, r, V(0, 0, 0), r.R, r.R * (all ? 2.6 : 2.0), true)); app.post?.pulse?.(app.reduced ? 0.2 : all ? 0.45 : 0.3, g.world(S.sky, V(0, 0, 0))); S.flare = 1;
    [...A.blocks].reverse().forEach((q, j) => { if (!q.safe) { q.safe = 1; go(g.wait(j * 0.1).then(() => g.tween(0.4, k => { q.mint(k); q.lit((q === b ? 0.9 : 0.6) * (1 - k)); }, 'out'))); } }); };

  // ---------- every frame ----------
  const place = L => { const q = S.G[L.f], [x, z] = P.spots[L.f], [u, d] = FORM[q.form][L.i % PER], a = u * TAU + q.a + q.w * S.t + q.amp * 0.55 * Math.sin(S.t * 0.62 + q.ph), r = P.ring * d * q.k * (1 + 0.10 * q.amp * Math.sin(S.t * 0.8 + q.ph)); L.tx = x + Math.sin(a) * r; L.tz = z + Math.cos(a) * r; };
  const light = L => {
    const F = S.groups[L.f]; L.lit = 1; L.pop = 1; F.lit++; on.light?.(L, F); { const a = L.p.clone().setY(P.lamp * 0.45), b = eye(L.f), v = V(0, 0, 0), o = V(0, 0, 0); go(g.tween(0.4, k => { v.lerpVectors(a, b, k).y += Math.sin(Math.PI * k) * 0.5; fx.emit(g.world(v, o), '#6dffd2', { size: P.lamp * 0.42, life: 0.26, k: 1.6 }); }, 'io')); } if (F.lit < NEED || F.done) return;
    F.done = true; const n = S.groups.filter(f => f.done).length, r = ring; g.sfx('lamp', { pitch: n }); towers[L.f].set(1); rays[L.f].on = 1; rays[L.f].at = 0; for (const o of S.L) if (o.f === L.f && !o.lit) { o.lit = 1; o.pop = 0.6; } if (n <= 3) go(g.wait(0.18).then(() => g.tween(0.35, k => { if (r === ring) r.set((n - 1 + k) / 3); }, 'io'))); on.group?.(L.f, n);
  };
  const steer = dt => {
    const H = hand.update(dt), f = 1 - Math.exp(-15 * dt); S.ax += (H.x - S.ax) * f; S.ay += (H.y - S.ay) * f; S.k = damp(S.k, S.live ? 1 : 0.55 * (S.home ? 1 : 0), 4, dt); cam.updateMatrixWorld(); const o = g.stage.worldToLocal(hit.copy(cam.position)); g.stage.worldToLocal(dir.set(S.ax / S.w * 2 - 1, 1 - S.ay / S.h * 2, 0.5).unproject(cam)).sub(o).normalize(); const back = P.spots[0][1] - P.R * 1.9, y0 = px(w3.set(0, 0, back))[1]; S.high = clamp((y0 - S.ay) / (P.R * S.unit * 0.5) + 0.5);
    const t = dir.y < -0.02 ? o.y / -dir.y : 1e3; S.aim.copy(o).addScaledVector(dir, Math.min(t, 200)); S.aim.z = Math.max(S.aim.z, back - 1); pool.position.set(S.aim.x, sea.y + 0.09, S.aim.z); pool.scale.setScalar(P.R); sea.lamp(S.aim.x, S.aim.z, P.R, S.k * (1 - S.high)); uL.uK.value = S.k * (1 - S.high) * (1 + 0.6 * (S.flare || 0)); pool.visible = uL.uK.value > 0.004;
    const s = (P.sky[2] + P.size * 0.7 - o.z) / dir.z; air.position.copy(o).addScaledVector(dir, s); air.scale.setScalar(P.size * 2.1); air.material.opacity = S.k * S.high * 0.55; air.visible = air.material.opacity > 0.004; S.flare = damp(S.flare || 0, 0, 3, dt);
  };
  /** foam torn off the crests runs along with the squall, low over the water */
  const spindrift = (d, x) => { if (app.reduced || Math.random() > 0.6) return; const z = P.spots[0][1] - 1 + Math.random() * (P.spots[3][1] - P.spots[0][1] + P.R * 3); fx.emit(g.world(V(x + (Math.random() - 0.5) * P.gale * 1.6, sea.y + 0.1 + Math.random() * 0.5, z)), Math.random() < 0.5 ? '#c4d2df' : '#8ea4b8', { v: [d * (2.6 + Math.random() * 2), 0.5 + Math.random(), 0.3], life: 0.7, size: 0.35 + Math.random() * 0.35, kind: 4, add: 0, k: 0.7, grow: 0.8, drag: 0.6 }); };
  const blow = (dt, play) => { // the squall crosses the plaza. Returns its place, in metres
    const w = S.wind; if (!w || S.sealed) { S.gust = damp(S.gust || 0, 0, 6, dt); gale.set(S.gust); sea.gale(gale.position.x, P.gale, S.gust); return 99; } if (play) { const b = w.t; w.t += dt; if (b < 0 && w.t >= 0) { on.squall?.(); g.sfx('wind'); } }
    const e = P.wide + P.gale * 2, x = w.dir * (-e + 2 * e * clamp(w.t / w.dur)); S.gust = clamp(w.t * 2) * clamp((w.dur - w.t) * 2); gale.position.x = x; gale.set(S.gust); sea.gale(x, P.gale, S.gust); if (play && S.gust > 0.3) spindrift(w.dir, x); S.wx = w.t > 0 && w.t < w.dur ? x : 99; return S.wx;
  };
  const swing = (dt, play, wx) => {
    S.sail = Math.min(1, S.sail + dt / 0.8); const se = ease(S.sail);
    for (const L of S.L) {
      place(L); const F = S.groups[L.f], o = lamps.spots[L.i]; L.x = L.was[0] + (L.tx - L.was[0]) * se; L.z = L.was[1] + (L.tz - L.was[1]) * se; L.pop = damp(L.pop, 0, 6, dt); o.position.set(L.x, 0, L.z); [L.sx, L.sy] = px(o.position); /* the hand aims at the plane of the stage; what is seen rides on the swell */ L.in = S.k > 0.7 && S.high < 0.5 && Math.hypot(L.x - S.aim.x, L.z - S.aim.z) < P.R;
      if (play && !F.done) { if (Math.abs(L.x - wx) < P.gale) { if (L.lit) { L.lit = 0; F.lit--; g.sfx('close'); if (!S.wind.hurt) { S.wind.hurt = 1; on.snuff?.(L); } } L.ch = Math.max(0, L.ch - dt * 3); } else if (!L.lit) { if (L.in) { L.ch += dt / (dwell * P.dwell); if (L.ch >= 1) { L.ch = 1; light(L); } } else L.ch = Math.max(0, L.ch - dt * 0.9); } }
      L.on = damp(L.on, L.lit ? 1 : L.ch * 0.55, 12, dt); const up = clamp(towers[L.f].up * 1.4 - 0.4 * (L.i % PER) / PER); o.scale.setScalar(Math.max(0.001, P.lamp * ease(up) * (1 + 0.22 * L.pop))); lamps.set(L.i, 'mint', L.on); sea.ride(L.i, o, P.lamp, L.on);
    } lamps.place(); paths.forEach((m, i) => { const [x, z] = P.spots[i], F = S.groups[i], q = S.G[i]; m.position.set(x, sea.y + 0.05, z); m.scale.setScalar(P.ring * (q?.k || 1)); m.k = damp(m.k || 0, F?.done ? 1 : 0, 6, dt); m.material.color.setRGB(1 - 0.85 * m.k, 1 - 0.15 * m.k, 1 - 0.4 * m.k); m.material.opacity = ease(towers[i].up) * (0.20 + 0.55 * m.k); });
  };
  const above = (dt, play) => {
    [S.sx, S.sy] = px(S.sky); const done = S.done = S.groups.filter(f => f.done).length, r = P.size * 0.5 * S.unit, near = Math.hypot(S.sx - S.ax, S.sy - S.ay) < r * 1.7, ready = S.ready = done >= 3 && !S.sealed && !S.busy, lit = ready && play && near; S.sealK = lit ? S.sealK + dt / 0.26 : Math.max(0, S.sealK - dt * 3);
    for (const [i, q] of rays.entries()) { q.at = Math.min(1, (q.at ?? 1) + dt / 0.35); q.now = damp(q.now || 0, q.on, q.on ? 12 : 8, dt); q.go(ease(q.at)).k(q.now); if (!q.on && towers[i].want && !S.sealed) q.now *= 0.9; }
    if (S.block && !S.sealed) { if (ready || S.sealK) S.block.lit((ready ? 0.20 + 0.12 * Math.sin(g.time * 8) : 0) + S.sealK * 0.6); if (lit) { ring.m.emissiveIntensity = 0.42 + S.sealK; } } if (lit && S.sealK >= 1) on.seal?.(done === 4);
    const left = clamp(1 - S.t / S.T), hot = left < 0.3 && !S.sealed; tide.position.copy(S.sky); tide.quaternion.setFromAxisAngle(X, -P.pitch); tide.scale.setScalar(P.size * (1.02 + (hot ? 0.012 * Math.sin(g.time * 11) : 0))); uT.uK.value = left; uT.uO.value = damp(uT.uO.value, S.sealed || S.busy ? 0 : 1, 9, dt); uT.uC.value.setRGB(1, 1 - 0.72 * clamp((0.38 - left) * 6), 1 - 0.70 * clamp((0.38 - left) * 6)); tide.visible = uT.uO.value > 0.01;
    if (hot && play) { const n = Math.ceil(left * 14); if (n !== S.warn) { S.warn = n; g.sfx(n === 5 ? 'alarm' : 'tick', { pitch: 7 - n }); } }
  };
  const prowl = (dt, play) => { // the other block, red, with the same number
    const T = S.twin; if (!T?.b) { if (T) T.sx = -999; return; } if (play) T.t += dt; const k = T.t / T.dur, b = T.b, e = P.wide + 2; T.sx = -999; b.visible = k > 0 && k < 1; if (!b.visible) return; if (!T.seen) { T.seen = 1; on.ship?.(); }
    const f = clamp(Math.min(k, 1 - k) * 9), z0 = P.spots[0][1] - P.R, z1 = P.spots[3][1] + P.R * 0.8; b.fade((1 - f) * 0.999); if (T.guard) b.position.set(Math.sin(T.t * 0.9) * P.size * 1.25 * T.dir, P.size * 0.5 + 1.6, P.spots[1][1] - 1.2); else b.position.set(T.dir * (-e + 2 * e * k), P.lamp + P.twin * 0.62 + 0.10 * Math.sin(g.time * 1.8), z0 + (z1 - z0) * T.v);
    [T.sx, T.sy] = px(b.position); T.r = P.twin * 0.62 * S.unit; T.cool -= dt; T.hot = play && T.cool <= 0 && Math.hypot(T.sx - S.ax, T.sy - S.ay) < T.r + P.R * S.unit * 0.22 ? T.hot + dt / 0.36 : Math.max(0, T.hot - dt * 2.5); b.lit(0.7 * T.hot); if (T.hot >= 1) { T.hot = 0; T.cool = 2; on.twin?.(b.position.toArray()); }
  };
  g.on(dt => { if (g.paused) dt = 0; if (S.w !== innerWidth || S.h !== innerHeight) S.lay(); const play = S.live && !g.paused && !S.sealed && !S.busy; steer(dt); if (!S.G.length) return; if (play) { S.t += dt * S.pace; if (S.t >= S.T) on.late?.(); } const p2 = play && !S.sealed; swing(dt, p2, blow(dt, p2)); above(dt, p2); prowl(dt, p2 && !S.sealed); sea.tide(S.sealed ? 0 : S.t / S.T); sea.update(dt, S.gust || 0); fine?.set(0.17 + 0.22 * (S.gust || 0)); S.after?.(dt); });

  // ---------- small helps ----------
  /** a point of the stage that is seen at (x, y) pixels right now */
  S.under = (x, y) => g.stage.worldToLocal(V(x / S.w * 2 - 1, 1 - y / S.h * 2, 0.5).unproject(cam).sub(cam.position).normalize().multiplyScalar(30).add(cam.position)).toArray();
  /** a label that follows something: tell(key, p => p.set(...)), tell(null) */
  S.tell = (key, at, vars, cls = '') => { S.tip?.remove(); S.tip = key ? g.tag(V(0, 0, 0), g.t(key, vars), { cls }) : null; if (S.tip) at(S.tip.pos), (S.tip.at = at); }; g.offs.push(g.on(() => S.tip?.at(S.tip.pos)));
  S.over = f => p => p.set(P.spots[f][0], FULL + 0.75, P.spots[f][1]); S.overSky = p => p.copy(S.sky).add(V(0, -P.size * 1.25, 0));
  /** the group that is still to be lit once three lighthouses shine */
  S.last = () => S.groups.findIndex(f => !f.done); S.far = (dx, dy) => Math.hypot(dx, dy / S.sq);
  /** a way around the red block, never across it */
  S.dodge = (x, y) => { const T = S.twin; if (!T || !(T.sx > -900)) return [x, y]; const R = T.r + P.R * S.unit * 0.3, dx = x - T.sx, dy = y - T.sy, d = Math.hypot(dx, dy) || 1, m = R * 1.2; if (d < m) { x = T.sx + dx / d * m; y = T.sy + dy / d * m; } const mx = S.ax - T.sx, my = S.ay - T.sy, dm = Math.hypot(mx, my) || 1; if (dm < R * 1.6 && mx * (x - S.ax) + my * (y - S.ay) < 0) { const s = Math.sign(mx * (y - S.ay) - my * (x - S.ax)) || 1; x = T.sx + (mx / dm * 0.8 - my / dm * s * 0.9) * R * 1.5; y = T.sy + (my / dm * 0.8 + mx / dm * s * 0.9) * R * 1.5; } return [x, y]; };
  /** where to aim at a lantern, taking its neighbour when both fit in the light */
  S.aimAt = o => { const n = S.L.filter(q => q !== o && !q.lit && !S.groups[q.f].done && Math.hypot(q.x - o.x, q.z - o.z) < P.R * 1.5).sort((a, b) => (a.f !== o.f) - (b.f !== o.f) || Math.hypot(a.x - o.x, a.z - o.z) - Math.hypot(b.x - o.x, b.z - o.z))[0]; return n ? [(o.sx + n.sx) / 2, (o.sy + n.sy) / 2] : [o.sx, o.sy]; };
  return S;
}
