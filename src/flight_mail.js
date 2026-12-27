// Block mail: a parcel goes from one island to another, and tells a true thing about what travels there. The logbook asks for it: only then does its buoy
// come out of the water, and it goes back down when the parcel is on board. Never more than one mailbox on the sea.
import { THREE, G, Builder, xf, mesh } from './core/kit.js';
import { patch } from './core/env.js';
import { ISLES, ORDER, heightAt } from './world.js';
import { MAIL } from './flight_text.js';
import { damp } from './core/noise.js';

const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), RAD = Math.PI / 180;
/** the mail buoy of an island: on the water, near its landing side */
export function buoyAt(k) { const I = ISLES[k]; for (const da of [-38, 38, -52, 52, -24, 24, -70, 70]) for (const q of [1.12, 1.22, 1.34]) { const a = (I.face + da) * RAD, x = I.p[0] + Math.cos(a) * I.r * q, z = I.p[1] + Math.sin(a) * I.r * q; let h = -10; for (let i = 0; i < 8; i++) h = Math.max(h, heightAt(x + Math.cos(i * 0.785) * 5, z + Math.sin(i * 0.785) * 5)); if (h < -1.2) return V3(x, 0, z); } const a = I.face * RAD; return V3(I.p[0] + Math.cos(a) * I.r * 1.4, 0, I.p[1] + Math.sin(a) * I.r * 1.4); }

/** a floating mailbox, five metres high: a round porcelain float, a post of light oak, a white box with one blue line */
function buoy() {
  const b = new Builder(), P = [[0, -0.75], [1.1, -0.7], [1.72, -0.35], [1.9, 0.05], [1.74, 0.34], [1.2, 0.5], [0.5, 0.56], [0, 0.58]].map(q => new THREE.Vector2(...q)); b.add(new THREE.LatheGeometry(new THREE.SplineCurve(P).getPoints(26), 44), '#f8f3e9'); b.add(new THREE.TorusGeometry(1.86, 0.05, 10, 56).rotateX(Math.PI / 2), '#4a93ff', xf(0, 0.12, 0));
  b.add(new THREE.CylinderGeometry(0.075, 0.1, 2.5, 20), '#d9b98c', xf(0, 1.75, 0)); b.add(G.rbox(1.02, 0.86, 1.34, 0.2, 5), '#fdfaf3', xf(0, 3.3, 0)); b.add(G.rbox(0.6, 0.075, 0.05, 0.022, 3), '#4a93ff', xf(0, 3.42, 0.665)); return b.build().userData.lit.geometry;
}
/** a parcel: a small box of pale wood, one white band */
function parcel() { const b = new Builder(); b.add(G.rbox(1.05, 0.84, 1.05, 0.13, 5), '#e6cda3'); b.add(G.rbox(1.075, 0.865, 0.2, 0.09, 4), '#fdfaf3'); return b.build().userData.lit.geometry; }

export class Mail {
  constructor(app) {
    this.app = app; this.g = new THREE.Group(); app.scene.add(this.g); this.hold = false; this.load = null; /** the island whose parcel was asked for */ this.wait = null; this.at = {}; for (const k of ORDER) this.at[k] = buoyAt(k); const M = this.M = patch(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.45 }), { rim: 0.12 }), box = parcel();
    // two mailboxes are enough: the one that gives, the one that receives
    const geo = buoy(); this.buoys = [0, 1].map(() => { const m = mesh(geo, M, {}); m.visible = false; m.userData.noPick = true; this.g.add(m); return { m, k: 0, on: null, key: null }; }); this.box = mesh(box, M, { receive: false }); this.box.visible = false; this.g.add(this.box);
    this.cargo = mesh(box, M, { receive: false }); this.cargo.scale.setScalar(0.5); this.cargo.position.y = 0.1; this.cargo.visible = false; app.player.g.cargo.add(this.cargo);
  }
  /** the mail starts once a first island is lit: nothing to deliver to a chain that sleeps, and one thing to learn at a time */
  get open() { const A = this.app; return Object.keys(A.progress.stars).length > 0 || Object.keys(A.flight.prog.v.mail).length > 0; }
  /** what waits at an island: first the stamps still missing */
  offer(k) { if (!this.open) return null; const L = MAIL.filter(q => q.from === k), v = this.app.flight.prog.v.mail; if (!L.length) return null; return L.find(q => !v[q.id]) || L[(this.n || 0) % L.length]; }
  /** the logbook sends the boat to a mailbox: it comes out of the water. Any other place it is sent to sends it back */
  call(p) { const k = ORDER.find(q => this.at[q] === p); this.wait = !this.load && k && this.offer(k) ? k : null; }
  get target() { return this.load && this.at[this.load.to]; }
  take(o) {
    const app = this.app, F = app.flight, d = this.at[o.from].distanceTo(this.at[o.to]); this.wait = null; this.load = o; this.dur = this.left = Math.round(18 + d / 12); this.warn = false; this.cargo.visible = true; app.fx.burst(this.box.position, '#ffffff', 22, { speed: 6, life: 0.9, size: 0.3 }); F.sfx('quest', 'pick'); app.player.g.pilot?.emote('joy', 1.4); const n = F.isle(o.to); F.hud.note({ title: F.t('mailGot', { n }), text: F.t('mailItem', { i: o[app.lang][0] }), ms: 6000 }); this.n = (this.n || 0) + 1; app.refreshMarks();
  }
  drop(silent) { this.load = null; this.cargo.visible = false; if (!silent) this.app.flight.hud.timer(null); this.app.refreshMarks(); }
  give() {
    const app = this.app, F = app.flight, o = this.load, late = this.left <= 0, v = F.prog.v.mail, first = !v[o.id], at = this.at[o.to].clone().setY(5); this.drop(); this.last = { key: o.to, t: 4 }; v[o.id] = Math.max(v[o.id] || 0, late ? 1 : 2); app.fx.burst(at, ['#ffffff', '#bfe0ff'], 46, { speed: 8, life: 1.4, grav: -3, size: 0.34, up: 1 }); F.sfx('quest', 'good'); app.audio.play('star'); app.player.g.pilot?.emote('wave', 2); F.prog.gain({ xp: first ? 40 : 14, coins: (first ? 30 : 12) + (late ? 0 : 10) }); F.combo.add('gate', 30); F.hud.note({ title: F.t(late ? 'mailLate' : 'mailDone') + app.ui.colon + o[app.lang][0], text: o[app.lang][1], st: o.st === 'integration' ? 'integration' : o.st });
  }
  update(dt, t) {
    const app = this.app, F = app.flight, P = app.player.pos, sea = app.sea, show = app.mode === 'fly' && !this.hold && !F.panel.yard; if (this.last && (this.last.t -= dt) < 0) this.last = null; if (app.mode === 'level' || this.hold) this.wait = null;
    // each mailbox rises, floats, and sinks back when it has nothing left to do
    const want = [this.wait, this.load?.to || this.last?.key]; this.buoys.forEach((b, i) => { const k = show ? want[i] || null : null; if (k && k !== b.key && b.k < 0.02) { b.key = k; b.m.rotation.y = Math.atan2(P.x - this.at[k].x, P.z - this.at[k].z); } b.k = damp(b.k, k && k === b.key ? 1 : 0, 3.2, dt); b.m.visible = b.k > 0.01; if (!b.m.visible) return; const A = this.at[b.key], e = b.k * b.k * (3 - 2 * b.k); b.m.position.set(A.x, (sea?.heightAt?.(A.x, A.z) || 0) - 5.4 * (1 - e), A.z); b.m.rotation.x = Math.sin(t * 0.8 + i) * 0.045; b.m.rotation.z = Math.cos(t * 0.7 + i) * 0.045; });
    const B = this.box, A = this.wait && this.at[this.wait]; B.visible = show && !!A; if (B.visible) { B.position.set(A.x, 6.1 + Math.sin(t * 1.2) * 0.3 - 6 * (1 - this.buoys[0].k), A.z); B.rotation.set(0, t * 0.5, 0); if (Math.hypot(A.x - P.x, A.z - P.z) < 8.5 && P.y < 15) this.take(this.offer(this.wait)); }
    const o = this.load; if (!o || !show) return; const T = this.at[o.to]; if (!F.cine.run) this.left -= dt; F.hud.timer(Math.max(0, this.left)); if (this.left < 14 && !this.warn) { this.warn = 1; F.hud.pop(F.t('mailDim'), { kind: 'miss' }); } if (this.left <= 0 && this.warn === 1) { this.warn = 2; app.ui.toast(F.t('mailOut')); F.hud.timer(null); }
    if (Math.hypot(T.x - P.x, T.z - P.z) < 10 && P.y < 15) this.give();
  }
}
