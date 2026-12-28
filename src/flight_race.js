// Regattas: races through rings around every island and one grand tour, with a countdown, medals and the ghost of your best run.
// They start from the logbook or from the map: between two races nothing of them is left on the sea.
import { THREE } from './core/kit.js';
import { ISLES, ORDER, heightAt } from './world.js';
import { patch } from './core/env.js';
import { hoopGeo } from './flight_things.js';
import { thingMat } from './flight_hull.js';
import { clamp, lerp } from './core/noise.js';
import { ghostSkiff } from './flight_skiff.js';
import { clock } from './flight_ui.js';

const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), RAD = Math.PI / 180, wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
export const RING = 6;
/** hand-drawn courses: [angle from the front of the island, distance in island radii, height above ground or water, 1 = height above the sea instead] */
const COURSES = {
  forge: [[8, 1.5, 9], [48, 1.36, 6], [88, 1.3, 10], [122, 1.12, 15], [152, 0.98, 34, 1], [180, 0.57, 50, 1], [214, 0.98, 32, 1], [246, 1.26, 13], [282, 1.42, 6], [318, 1.36, 5], [352, 1.2, 9], [28, 1.52, 13], [66, 1.6, 8], [104, 1.52, 4.5], [142, 1.56, 8], [182, 1.6, 14], [222, 1.54, 8], [262, 1.6, 5], [302, 1.52, 9], [340, 1.42, 11]],
  phares: [[4, 1.5, 7], [34, 1.18, 4.5], [64, 1.52, 5], [94, 1.18, 4.5], [124, 1.52, 5], [154, 1.2, 6], [184, 1.54, 9], [214, 1.2, 5], [244, 1.52, 4.5], [274, 1.18, 4.5], [304, 1.52, 5], [334, 1.22, 6], [6, 1.62, 14], [40, 1.8, 20], [78, 1.74, 14], [116, 1.6, 7], [154, 1.68, 5], [192, 1.7, 8], [232, 1.66, 12], [276, 1.6, 8], [322, 1.52, 7]],
  ancre: [[0, 1.6, 12], [40, 1.5, 18], [82, 1.42, 24], [124, 1.24, 30], [164, 0.98, 41, 1], [202, 1.1, 34, 1], [236, 1.5, 14], [268, 1.7, 4.5], [304, 1.66, 4.5], [342, 1.6, 9], [22, 1.76, 14], [62, 1.74, 9], [102, 1.7, 5], [142, 1.72, 9], [182, 1.68, 15], [222, 1.7, 20], [262, 1.64, 12], [302, 1.5, 6], [340, 1.36, 8]],
  fourches: [[0, 1.62, 10], [36, 1.42, 7], [74, 1.4, 11], [112, 1.36, 8], [150, 1.46, 5], [188, 1.5, 11], [226, 1.42, 7], [264, 1.36, 11], [300, 1.4, 6], [336, 1.52, 8], [14, 1.76, 13], [54, 1.7, 7], [96, 1.74, 4.5], [138, 1.7, 8], [180, 1.72, 17], [222, 1.7, 10], [264, 1.72, 4.5], [306, 1.64, 8], [344, 1.46, 10]],
  jumeaux: [[2, 1.56, 9], [42, 1.42, 13], [82, 1.32, 19], [120, 1.24, 25], [158, 1.18, 30], [198, 1.18, 30], [236, 1.24, 24], [274, 1.32, 17], [314, 1.42, 10], [354, 1.52, 5], [34, 1.66, 5], [74, 1.7, 9], [116, 1.7, 15], [158, 1.72, 9], [200, 1.72, 4.5], [242, 1.7, 7], [284, 1.66, 12], [326, 1.54, 8]],
  genesis: [[0, 1.52, 6], [38, 1.36, 9], [76, 1.24, 13], [112, 1.14, 17], [148, 1.1, 21], [186, 1.12, 25], [224, 1.18, 20], [260, 1.3, 14], [296, 1.42, 8], [332, 1.56, 4.5], [10, 1.72, 8], [50, 1.74, 14], [92, 1.7, 8], [134, 1.72, 4.5], [176, 1.74, 9], [218, 1.7, 15], [260, 1.72, 9], [302, 1.62, 5], [340, 1.44, 8]],
  pali: [[4, 1.6, 7], [40, 1.36, 8], [76, 1.24, 10], [112, 1.36, 6], [148, 1.62, 4.5], [186, 1.44, 9], [222, 1.24, 13], [258, 1.34, 8], [294, 1.6, 4.5], [330, 1.46, 8], [6, 1.72, 15], [46, 1.86, 19], [88, 1.84, 12], [130, 1.72, 6], [172, 1.76, 4.5], [214, 1.8, 9], [256, 1.76, 14], [298, 1.66, 9], [338, 1.52, 7]],
  observatoire: [[-50, 1.32, 9], [-18, 1.24, 8], [14, 1.18, 11], [46, 1.1, 14], [78, 1.04, 17], [112, 0.99, 21], [146, 0.94, 25], [180, 0.9, 28], [214, 0.87, 31], [248, 0.84, 34], [282, 0.82, 37], [316, 0.82, 41], [350, 0.84, 44], [24, 0.9, 42], [58, 1.02, 34], [90, 1.18, 24], [122, 1.3, 14], [154, 1.36, 6], [188, 1.34, 5], [222, 1.3, 9], [256, 1.26, 8]],
};
const TOUR = [[-40, 120, 14], [8, 118, 10], [30, 132, 12], [-4, 206, 9], [-30, 224, 5], [-56, 214, 8], [-78, 128, 13], [-108, 118, 8], [-130, 226, 13], [-158, 214, 6], [178, 226, 5], [156, 128, 12], [132, 120, 9], [112, 214, 9], [84, 224, 6], [58, 212, 10], [44, 140, 12], [24, 116, 20], [-10, 108, 26], [-50, 104, 18], [-90, 102, 9], [-130, 104, 6], [-170, 104, 10], [150, 106, 14], [112, 110, 9], [76, 122, 7]];

const G3 = g => { if (!g) return null; const p = g.p || g.pos || g.position || g.at || (Array.isArray(g) ? g : null), x = p ? (p.x ?? p[0]) : g.x, y = p ? (p.y ?? p[1]) : g.y, z = p ? (p.z ?? p[2]) : g.z; if (![x, y, z].every(Number.isFinite)) return null; const v = V3(x, y, z); if (g.fixed) v.fixed = true; return v; };
/** gates of a course: the world's own list when there is one, else the drawn course, always lifted clear of the ground */
export function gatesOf(id, given) {
  const src = given && (given[id] || (id === 'tour' && (given.tour || given.grand || given.grandTour || given.all)) || (Array.isArray(given) && given.find?.(g => g?.id === id))), list = src && (Array.isArray(src) ? src : src.gates || src.points); let P = Array.isArray(list) ? list.map(G3).filter(Boolean) : [];
  if (P.length < 6) { if (id === 'tour') P = TOUR.map(([a, r, y]) => V3(Math.cos(a * RAD) * r, y, Math.sin(a * RAD) * r)); else { const I = ISLES[id]; P = (COURSES[id] || []).map(([a, k, y, abs]) => { const q = (I.face + a) * RAD, x = I.p[0] + Math.cos(q) * I.r * k, z = I.p[1] + Math.sin(q) * I.r * k; return V3(x, abs ? y : Math.max(0, heightAt(x, z)) + y, z); }); } }
  for (const p of P) { if (p.fixed) continue; let h = 0; for (let i = 0; i < 9; i++) { const a = i * 0.785, r = i ? 6 : 0; h = Math.max(h, heightAt(p.x + Math.cos(a) * r, p.z + Math.sin(a) * r)); } p.y = Math.max(p.y, h + (h > 0.2 ? RING + 1.6 : 4.2)); }
  // every ring looks along the course
  return P.map((p, i) => { const a = P[Math.max(0, i - 1)], b = P[Math.min(P.length - 1, i + 1)], d = b.clone().sub(a); if (i > 0 && i < P.length - 1) d.copy(p.clone().sub(a).normalize().add(b.clone().sub(p).normalize())); d.y *= 0.6; return { p, d: d.normalize() }; });
}
/** gold times of the drawn courses, measured with a pilot that flies well (about 1.25 times its best) */
const GOLD = { forge: 23.5, phares: 29, ancre: 21, fourches: 24, jumeaux: 22.5, genesis: 22.5, pali: 23.5, observatoire: 26, tour: 60 };
/** seconds for gold and silver, deduced from the length and the bends of the course */
export function parOf(gates, id) { let L = 0, turn = 0; for (let i = 1; i < gates.length; i++) { L += gates[i].p.distanceTo(gates[i - 1].p); turn += gates[i].d.angleTo(gates[i - 1].d); } const gold = GOLD[id] || Math.round((L / 40 + turn * 0.4) * 2) / 2; return { L, gold, silver: Math.round(gold * 1.3 * 2) / 2 }; }

/** the ring to cross shines, the two behind it wait in the haze */
const LIGHT = [1, 0.42, 0.16], ICE = '#8ec5ff';
export class Regatta {
  constructor(app, given) {
    this.app = app; this.ids = [...ORDER, 'tour']; this.given = given; this.c = {}; this.g = new THREE.Group(); app.scene.add(this.g); this.on = false; const N = this.N = 30;
    // a gate: one hoop of ash wound with pale rope, small pennants on it, and inside it a hair of light. Two draw calls for the whole course
    this.hoop = new THREE.InstancedMesh(hoopGeo(RING), thingMat(), N); this.lamps = new THREE.InstancedMesh(new THREE.TorusGeometry(RING - 0.21, 0.045, 6, 96), patch(new THREE.MeshBasicMaterial({ color: '#ffffff' }), { rim: 0 }), N); for (const m of [this.hoop, this.lamps]) { m.frustumCulled = false; m.count = 0; m.userData.noPick = true; this.g.add(m); } this.lamps.setColorAt(0, new THREE.Color('#fff'));
    // the way from one ring to the next: small drops of light that run ahead, each with its tail
    this.M = 22; this.way = new THREE.InstancedMesh(new THREE.LatheGeometry([[0, -1.15], [0.012, -0.8], [0.030, -0.3], [0.050, 0.05], [0.058, 0.20], [0.046, 0.32], [0.022, 0.39], [0, 0.41]].map(p => new THREE.Vector2(...p)), 10).rotateX(Math.PI / 2), patch(new THREE.MeshBasicMaterial({ color: new THREE.Color('#e6f3ff').multiplyScalar(1.7) }), { rim: 0 }), this.M); this.way.frustumCulled = false; this.way.visible = false; this.g.add(this.way);
    this.ghost = ghostSkiff(); this.ghost.visible = false; this.g.add(this.ghost); this.m4 = new THREE.Matrix4(); this.q = new THREE.Quaternion(); this.col = new THREE.Color(); this.arrow = document.createElement('div'); this.arrow.style.cssText = 'position:absolute;left:0;top:0;width:34px;height:34px;margin:-17px;display:none;background:#fff;clip-path:polygon(50% 8%,94% 88%,50% 66%,6% 88%);filter:drop-shadow(0 2px 8px #0b2a5a66)'; app.flight.hud.el.append(this.arrow);
  }
  course(id) { return this.c[id] ||= (() => { const g = gatesOf(id, this.given), own = g.length === (id === 'tour' ? TOUR : COURSES[id] || []).length, par = parOf(g, own ? id : ''), curve = new THREE.CatmullRomCurve3(g.map(q => q.p)); curve.arcLengthDivisions = 400; return { id, g, ...par, curve, us: g.map((_, i) => i / (g.length - 1)) }; })(); }
  name(id) { return this.app.flight.t('r_' + id); }
  medalOf(id, t) { const C = this.course(id); return t <= C.gold ? 3 : t <= C.silver ? 2 : 1; }

  // ---------- the mode itself ----------
  start(app, { id }) {
    const F = app.flight, C = this.C = this.course(id), P = app.player; this.id = id; this.on = true; this.i = 0; this.t = 0; this.pen = 0; this.state = 'align'; this.rec = []; this.lastAt = 0; this.prev = P.pos.clone(); this.lost = false; app.ui.actions(null); F.mail.hold = true;
    const g0 = C.g[0], from = g0.p.clone().addScaledVector(g0.d, -34); from.y = Math.max(g0.p.y - g0.d.y * 20, heightAt(from.x, from.z) + 6, 4); const yaw = Math.atan2(g0.d.x, g0.d.z); this.draw(0); F.hud.quest({ title: F.t('q_race', { n: this.name(id) }), text: F.t('timeOf', { a: clock(C.gold), b: clock(C.silver) }), n: 0, of: C.g.length }); app.ui.side([{ id: 'quit', label: F.t('quitRace'), on: () => app.stopMode() }]);
    this.gh = F.prog.v.ghost ? F.prog.ghost(id) : null; if (this.gh) F.hud.note({ title: F.t('ghost'), ms: 3200 }); P.gauge = 1;
    F.cine.dash(from, yaw, { look: g0.p }).then(ok => { if (!ok || !this.on || this.id !== id) return; this.state = 'count'; P.home = null; F.hud.countdown(3).then(() => { if (!this.on || this.state !== 'count') return; this.state = 'run'; P.home = null; P.speed = 22; this.go = 0; app.audio.start?.(); }); });
  }
  stop() { const app = this.app, F = app.flight; this.on = false; this.state = null; this.hoop.count = this.lamps.count = 0; this.way.visible = false; this.ghost.visible = false; this.arrow.style.display = 'none'; F.hud.timer(null); F.hud.quest(null); F.mail.hold = false; app.ui.actions(null); }
  /** true while the boat must wait (start line, result card) */
  get holds() { return this.on && this.state !== 'run'; }
  /** help for the helm: a light pull towards the next ring */
  assist(inp) {
    if (!this.on || this.state !== 'run' || !this.app.player.easy) return; const P = this.app.player, g = this.C.g[this.i]; if (!g) return; const dx = g.p.x - P.pos.x, dz = g.p.z - P.pos.z, d = Math.hypot(dx, dz), e = wrap(Math.atan2(dx, dz) - P.yaw), R = P.speed / 1.05; if (d < 70 && d > 5 && Math.abs(e) < 1.1) { const k = 0.6 * clamp((74 - d) / 40); inp.guide = clamp(-e * 2.6, -0.7, 0.7) * k; inp.lift = clamp(Math.atan2(g.p.y - P.pos.y, d) - P.pitch, -0.5, 0.5) * k; }
    if (d < R * 2 * Math.abs(Math.sin(e)) || Math.abs(e) > 1.5 && d < 60) { inp.boost = false; inp.brake = true; } // too close to turn that sharply: the boat slows down instead of circling
  }
  /** a pilot that follows the rings (demonstration and tests) */
  robot(gain = 2.4) { const P = this.app.player, g = this.C?.g, a = g?.[this.i], b = g?.[this.i + 1]; if (!a) return { x: 0, y: 0 }; const p = this._rb ||= V3(), d0 = Math.hypot(a.p.x - P.pos.x, a.p.z - P.pos.z); p.copy(a.p).addScaledVector(a.d, -Math.min(14, d0 * 0.3)); if (d0 < 16) p.copy(a.p).addScaledVector(a.d, 6); const d = Math.hypot(p.x - P.pos.x, p.z - P.pos.z), e = wrap(Math.atan2(p.x - P.pos.x, p.z - P.pos.z) - P.yaw), bend = b ? Math.abs(wrap(Math.atan2(b.p.x - a.p.x, b.p.z - a.p.z) - Math.atan2(a.p.x - P.pos.x, a.p.z - P.pos.z))) : 0; return { x: clamp(-e * gain, -1, 1), y: clamp((Math.atan2(p.y - P.pos.y, Math.max(d, 6)) - P.pitch * 0.4) * 2.2, -1, 1), boost: Math.abs(e) < 0.3 && bend < 0.75 && P.gauge > 0.08, brake: Math.abs(e) > 0.9 && d0 < 45 }; }
  update(dt, t) {
    const app = this.app, F = app.flight, P = app.player, C = this.C; if (!this.on) return; this.draw(t); const g0 = C.g[this.i]; P.g.pilot?.look(g0?.p || null); if (this.state !== 'run') return;
    this.t += dt; this.go += dt; if (this.go < 0.35 && P.was && !this.rocket) { this.rocket = true; P.speed = 46; F.hud.pop(F.t('rocket'), { kind: 'perfect' }); app.audio.play('star'); } if (this.go > 1) this.rocket = false;
    F.hud.timer(this.t + this.pen, { best: F.prog.v.race[this.id]?.t }); if (this.rec.length < 2600 && this.t >= this.rec.length / 5 / 8) { const p = P.pos; this.rec.push(Math.round(p.x * 10), Math.round(p.y * 10), Math.round(p.z * 10), Math.round(wrap(P.yaw) * 100), Math.round((P.roll + (P.F.spin || 0)) * 50)); }
    this.shade(this.t);
    const a = this._a ||= V3(), g = g0; a.subVectors(P.pos, g.p); const d1 = a.dot(g.d), r = Math.sqrt(Math.max(0, a.lengthSq() - d1 * d1)), d0 = this._b ? this._b : -1; this._b = d1; const since = this.t - this.lastAt; if ((d0 < 0 && d1 >= 0 && r < RING * 2.5 && Math.abs(d1) < 9) || a.length() < RING * 0.7) this.pass(g, r); else if (!this.lost && since > 7 && a.length() > 45 && (d1 > 14 || since > 12)) { this.lost = true; app.ui.actions([{ label: F.t('lost'), id: 'lost', on: () => this.back() }]); }
  }
  pass(g, r) {
    const app = this.app, F = app.flight, P = app.player, ok = r < RING + 0.9; this.i++; this.lastAt = this.t; this._b = null; if (this.lost) { this.lost = false; app.ui.actions(null); } app.fx.ring(g.p, ok ? '#d8ecff' : '#ff9d97', { size: 8.4, normal: g.d.toArray(), dur: 0.5, width: 0.022 }); if (ok) app.fx.burst(g.p, ['#ffffff', ICE], 16, { speed: 9, life: 0.7, grav: -1, size: 0.34 });
    if (ok) { F.sfx('ring', null, { pitch: this.i }); app.audio.note?.(this.i % 7); P.refill(0.17); P.speed = Math.min(60, P.speed + 3.5); if (r < 1.9) F.hud.pop(F.t('perfect'), { kind: 'perfect' }); F.combo.add('gate', 25); } else { this.pen += 2; app.audio.play('bad'); F.hud.pop(F.t('miss'), { kind: 'miss' }); }
    F.hud.quest({ title: F.t('q_race', { n: this.name(this.id) }), text: F.t('q_race_t'), n: this.i, of: this.C.g.length }); if (this.i >= this.C.g.length) this.finish();
  }
  /** back to the last ring that was crossed: never a dead end */
  back() { const g = this.C.g[Math.max(0, this.i - 1)], n = this.C.g[this.i], P = this.app.player; this.app.ui.blink?.(); const p = g.p.clone(); P.place(p, Math.atan2(n.p.x - p.x, n.p.z - p.z)); P.speed = 22; this.lost = false; this.lastAt = this.t; this._b = null; this.app.ui.actions(null); }
  /** the ghost follows the recording of the best run */
  shade(t) { const R = this.gh, g = this.ghost; if (!R || this.reduced) { g.visible = false; return; } const k = t * 8, i = Math.floor(k), f = k - i, a = i * 5, b = a + 5; if (b + 4 >= R.length) { g.visible = false; return; } g.visible = true; const L = q => lerp(R[a + q], R[b + q], f); g.position.set(L(0) / 10, L(1) / 10, L(2) / 10); g.rotation.set(0, R[a + 3] / 100 + wrap((R[b + 3] - R[a + 3]) / 100) * f, L(4) / 50); const d = g.position.distanceTo(this.app.player.pos); g.userData.mat.uniforms.k.value = clamp((d - 3) / 9) * 0.95; }
  async finish() {
    const app = this.app, F = app.flight, P = app.player, id = this.id, T = Math.round((this.t + this.pen) * 10) / 10, C = this.C, R = this.medalOf(id, T), old = F.prog.v.race[id], best = !old || T < old.t; this.state = 'end'; this.arrow.style.display = 'none'; this.ghost.visible = false; F.hud.timer(null); F.combo.end(); P.g.pilot?.emote('joy', 3.5); F.sfx('medal', 'star'); app.post.pulse?.(1); const at = P.pos.clone().addScaledVector(P.fwd, 14); app.fx.confetti(at, 90); setTimeout(() => app.fx.confetti(at.clone().add(V3(0, 4, 0)), 70), 350); this.hoop.count = this.lamps.count = 0; this.way.visible = false;
    if (best) { F.prog.v.race[id] = { t: T, m: Math.max(R, old?.m || 0) }; if (this.rec.length) F.prog.ghost(id, this.rec); } const up = R - (old?.m || 0); F.prog.gain({ xp: up > 0 ? 25 * up + 15 : 8, coins: up > 0 ? 25 * up : 8 }); await new Promise(r => setTimeout(r, app.test ? 30 : 900)); if (!this.on || this.id !== id) return;
    const lines = [clock(T) + ' s', old ? best ? F.t('newBest') : `${F.t('bestTime')}${app.ui.colon}${clock(old.t)} s` : F.t('timeOf', { a: clock(C.gold), b: clock(C.silver) }), R < 3 ? F.t('toMedal', { s: clock(Math.max(0.1, T - (R === 1 ? C.silver : C.gold))) }) : F.t('allGold')], order = this.ids, nx = order[(order.indexOf(id) + 1) % order.length];
    const a = await F.hud.medal({ rank: R, title: F.t('medal' + R), lines, best, actions: [{ id: 'again', label: F.t('again') }, { id: 'next', label: F.t('nextRace') }, { id: 'fly', label: F.t('freeFly'), kind: 'line' }] }); if (!this.on || this.id !== id) return; app.stopMode(); if (a === 'again') app.startMode('regatta', { id }); else if (a === 'next') app.startMode('regatta', { id: nx });
  }
  draw(t) {
    const C = this.C, n = C.g.length, m = this.m4, q = this.q, s = this._s ||= V3(), P = this.app.player.pos; this.hoop.count = this.lamps.count = Math.min(this.N, n);
    for (let i = 0; i < n && i < this.N; i++) { const g = C.g[i], k = i - this.i, v = k < 0 || k > 2 ? 0.0001 : 1; m.lookAt(s.copy(g.p).add(g.d), g.p, THREE.Object3D.DEFAULT_UP); q.setFromRotationMatrix(m); m.compose(g.p, q, s.setScalar(v)); this.hoop.setMatrixAt(i, m); this.lamps.setMatrixAt(i, m); this.lamps.setColorAt(i, this.col.set(k === 0 ? '#ffffff' : ICE).multiplyScalar(0.55 + 1.5 * (LIGHT[Math.max(0, k)] || 0) * (k === 0 ? 0.9 + 0.1 * Math.sin(t * 4) : 1))); } this.hoop.instanceMatrix.needsUpdate = this.lamps.instanceMatrix.needsUpdate = true; if (this.lamps.instanceColor) this.lamps.instanceColor.needsUpdate = true;
    // the way to the next ring, never in the face of the pilot
    const u0 = clamp((this.i - 0.75) / (n - 1)), u1 = clamp((this.i + 0.04) / (n - 1)); this.way.visible = u1 > u0; const p = this._p ||= V3(), d = this._d ||= V3(), z = this._z ||= V3(0, 0, 1); for (let i = 0; i < this.M; i++) { const e = ((i + t * 1.7) % this.M) / this.M, u = u0 + (u1 - u0) * e; C.curve.getPoint(u, p); q.setFromUnitVectors(z, C.curve.getTangent(u, d)); p.y -= 1.4; m.compose(p, q, s.setScalar(Math.max(0.0001, clamp((p.distanceTo(P) - 6) / 9) * Math.sin(Math.PI * Math.min(1, e * 1.06)) * (0.6 + 0.4 * e)))); this.way.setMatrixAt(i, m); } this.way.instanceMatrix.needsUpdate = true;
    // an arrow at the edge of the screen when the next ring is out of view
    const g = C.g[this.i], ar = this.arrow; if (!g || this.state !== 'run') { ar.style.display = 'none'; return; } p.copy(g.p).applyMatrix4(this.app.camera.matrixWorldInverse); const back = p.z > 0; p.applyMatrix4(this.app.camera.projectionMatrix); if (!back && Math.abs(p.x) < 0.92 && Math.abs(p.y) < 0.92) { ar.style.display = 'none'; return; } let x = back ? -p.x : p.x, y = back ? -p.y : p.y; const L = Math.max(Math.abs(x), Math.abs(y), 1e-3); x /= L; y /= L; ar.style.display = ''; ar.style.transform = `translate(${((x * 0.8 + 1) / 2 * innerWidth).toFixed(0)}px,${((1 - y * 0.66) / 2 * innerHeight).toFixed(0)}px) rotate(${Math.atan2(x * innerWidth, y * innerHeight).toFixed(2)}rad)`;
  }
}
