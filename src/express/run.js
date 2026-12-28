// The two-minute version: one payment, followed in three moves. Tap to mine it, hold to lock it, slice to defend it.
// It borrows the islands of the forge and of the lighthouses, keeps a record of its own (progress.v2.express) and never touches the voyage.
import { THREE } from '../core/kit.js';
import { clamp, lerp } from '../core/noise.js';
import { heightAt } from '../world.js';
import { LEVELS } from '../levels/index.js';
import { text } from './text.js';
import { mine } from './mine.js';
import { guard } from './guard.js';
import { lock } from './lock.js';
import { defend } from './cut.js';
import { goHome, short } from '../start/where.js';

const V3 = THREE.Vector3, ease = k => k * k * (3 - 2 * k), wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), KEY = 'archipel-express', PLACE = [null, 'forge', 'phares', 'phares'];
/** where somebody was, for as long as the tab lives: a page reloaded by mistake goes on from the same move */
const kept = { get() { try { const k = JSON.parse(sessionStorage.getItem(KEY)); return k && PLACE[k.act] ? k : null; } catch { return null; } }, set(v) { try { if (v) sessionStorage.setItem(KEY, JSON.stringify(v)); else sessionStorage.removeItem(KEY); } catch { /* sandbox */ } } };

export class Express {
  constructor(app) { this.app = app; this.on = false; this.act = 1; this.time = 0; addEventListener('popstate', () => { if (!this.on && !app.embed) goHome(); }); /* a step back in the history may be a step back to this address */ }
  /** the move where this tab was left in the middle, 2 or 3, else 0 */
  get left() { return this.on ? 0 : kept.get()?.act > 1 ? kept.get().act : 0; }
  /** an island, with the words of the express */
  level(k) { const L = LEVELS[k]; return { ...L, steps: 3, text: Object.fromEntries(Object.entries(L.text).map(([l, t]) => [l, { ...t, ...text[l] }])) }; }
  /** from the title, from a link, or from the last card. act: 1 mine, 2 lock, 3 defend; without it, the move where the tab was left. read: how many sentences have been read on the first screen, see mine.js */
  start(act = 0, { read = 0 } = {}) {
    const a = this.app, K = act ? null : kept.get(); a.audio.start(); a.ui.hideTitle(); a.ui.closeCard(true); a.ui.hush(); a.stopMode(true); a.flight.panel.closeYard(); a.flight.cine.end(); if (a.mode === 'level') a.endLevel(false);
    if (!a.embed && !short()) try { history.replaceState(history.state, '', '#express'); } catch { /* sandbox */ } // a page that is reloaded comes back here
    Object.assign(this, { on: true, act: act || K?.act || 1, time: K?.time || 0, seen: (K?.act || act || 1) > 1, read, touched: 0, keys: false }); this.enter();
  }
  /** the glass shards and the ship of mist belong to the long voyage: nothing passes behind the lesson */
  alone(v) { const a = this.app; a.ambient.sg.visible = !v; if (a.world.ghost) a.world.ghost.visible = !v; }
  enter() { this.alone(true); this.app.startLevel(PLACE[this.act], { xp: this }); }
  /** the scene behind the first screen is set again, to go on after n sentences */
  from(n) { this.app.endLevel(false); this.read = n; this.enter(); }
  /** from here to the long voyage, at any moment: it starts, or goes on */
  full() { const a = this.app; a.ui.closeCard(true); if (a.mode === 'level') a.endLevel(false); a.ui.blink(); a.moor(); a.begin(); }
  /** the title, a new chapter, the open sea: the express is over, and this is no longer its address. keep: a move where this tab was left earlier can still be taken up again (a challenge, the title); the long voyage puts an end to it */
  off(keep) { if (!this.app.embed) goHome(); if (this.on || !keep) kept.set(null); if (!this.on) return; this.on = false; document.body.classList.remove('xp'); this.app.ui.xpSteps(0); this.shot = null; this.silence(false); this.bow(null); this.alone(false); }
  step(n) { this.act = n; kept.set({ act: n, time: Math.round(this.time) }); this.app.ui.xpSteps(n); }

  /** called once the island is ready */
  async play(c) {
    const a = this.app; this.step(this.act); const port = c.portrait; let turned = 0; c.on(dt => { if (!a.ui.dlg && !a.ui.$('#card')) this.time += dt; turned = c.portrait === port ? 0 : turned + dt;
      if (turned > 0.35 && turned < 9) { turned = 9; setTimeout(() => { if (this.on && a.ctx === c && a.mode === 'level') a.restartHint(); }); } }); // a phone that is turned gets the picture made for it: the move starts again
    this.bow(this.act === 2 && 1); if (this.act === 1) { await mine(c, this); this.step(2); return this.sail(); }
    const G = guard(c); if (this.act === 2) { await lock(c, this, G); this.step(3); } await defend(c, this, G); this.finish();
  }
  /** what the boat carries at its bow: false nothing, 1 our block, null what the voyage has put there. One golden pearl at a time */
  bow(n) { const P = this.app.player, p = P?.g?.pay; if (!p) return; p.visible = n !== false; if (n === null) P.setFlags(this.app.order.map(k => this.app.progress.stars[k]), true); else if (n) p.hold(n, true); }
  /** from the forge to the lighthouses. The picture melts into the bay in front of them, where there is nothing but the boat, the sea and the evening. The camera goes once round the boat, from the block at its bow to the lighthouses that come closer */
  async sail() {
    const a = this.app, F = a.flight.cine, P = a.player, I = a.world.isles.phares; a.endLevel(false); a.mode = 'cut'; document.body.dataset.mode = 'cut'; document.body.classList.add('xp'); a.gaze = 'phares'; a.audio.setMood(2); a.env.stormTarget = 0; a.env.target = 0.5; a.env.setShadowSpan(120); this.bow(1); P.g.pay.state.pop = 1; let ok = true;
    const pts = [[-74, 4.6, -66], [-64, 4.4, -88], [-44, 5.4, -114], [-18, 9.5, -140]].map(p => new V3(...p)), end = pts[3], yaw = Math.atan2(I.pos.x - end.x, I.pos.z - end.z);
    if (a.reduced || a.test) await F.dash(end, yaw);
    else {
      F.stop(); F.blend = null; const c = new THREE.CatmullRomCurve3(pts, false, 'centripetal'), d = c.getTangent(0.01), look = I.pos.clone().setY(I.pos.y + 5); P.place(pts[0], Math.atan2(d.x, d.z)); a.ui.blink(); a.audio.play('whoosh', { d: 1.2 });
      this.shot = { t: 0, dur: 7.2, yaw: P.yaw, to: look }; ok = await new Promise(done => { F.run = { k: 'dash', t: 0, dur: 7.2, c, yaw, done, L: c.getLength(), y0: P.yaw, look }; });
    }
    this.shot = null; if (ok && this.on && a.mode === 'cut') this.enter();
  }
  /** the camera of that sail, frame after frame. false: nothing to film here */
  view(dt) {
    const s = this.shot, a = this.app, c = a.camera, p = a.player.pos; if (!s || !this.on) return false; s.t = Math.min(1, s.t + dt / s.dur); const port = innerHeight > innerWidth, k = s.t, e = ease(clamp((k - 0.08) / 0.78)); s.yaw += wrap(a.player.yaw - s.yaw) * (1 - Math.exp(-2.4 * dt));
    const from = s.yaw - (port ? 0.95 : 1.12), an = from + wrap(Math.atan2(p.x - s.to.x, p.z - s.to.z) + (port ? 0.14 : 0.28) - from) * e /* it ends behind the boat, the lighthouses right ahead */, d = lerp(port ? 11 : 8.4, port ? 17 : 12.5, e), w = new V3(p.x + Math.sin(an) * d, p.y + lerp(1.5, 4.4, e), p.z + Math.cos(an) * d); w.y = Math.max(w.y, Math.max(0, heightAt(w.x, w.z)) + 1.6); c.fov = lerp(port ? 50 : 40, port ? 56 : 46, e); c.updateProjectionMatrix();
    // the eye may turn towards the lighthouses, but the boat always keeps its place in the picture: a third from the edge at most
    const vh = c.fov * Math.PI / 360, hh = Math.atan(Math.tan(vh) * innerWidth / innerHeight), ang = q => { q.sub(w); return [Math.atan2(q.x, q.z), Math.atan2(q.y, Math.hypot(q.x, q.z))]; }, bow = lerp(port ? 2.6 : 1.4, 0.4, e), [ab, eb] = ang(new V3(p.x + Math.sin(s.yaw) * bow, p.y + 1.6, p.z + Math.cos(s.yaw) * bow)), [al, el] = ang(s.to.clone()), u = ease(clamp((k - 0.32) / 0.5)), az = ab + clamp(wrap(al - ab) * u, -hh * 0.42, hh * 0.42), ev = eb + clamp((el - eb) * u, -vh * 0.2, vh * 0.5);
    c.position.copy(w); c.up.set(0, 1, 0); c.lookAt(w.x + Math.sin(az) * Math.cos(ev), w.y + Math.sin(ev), w.z + Math.cos(az) * Math.cos(ev)); return true;
  }
  finish() {
    const a = this.app, P = a.progress.v2 ||= {}, X = P.express || {}, t = Math.max(1, Math.round(this.time)), first = !X.n; P.express = { n: (X.n || 0) + 1, best: Math.min(t, X.best || t) }; a.save(); a.tell('express', { time: t });
    const still = !this.touched; a.endLevel(false); this.off(); a.ui.blink(); a.moor(); a.ui.show('top', false); a.ui.xpEnd({ time: t, best: P.express.best, first, still });
  }

  // ---------- what the three moves share ----------
  /** one word over the scene. at: a place of the stage, above what has just happened */
  pop(c, key, at) { const v = c.stage.localToWorld(at.clone()).project(this.app.camera); this.app.ui.pop(c.t(key), { kind: 'perfect', y: clamp((0.5 - v.y * 0.5) * innerHeight, innerHeight < 480 ? 92 : 128, innerHeight * 0.78) }); }
  /** nobody touches anything for a long while: the move is played, and the story goes on. Returns the way to stop waiting */
  helped(c, after = 16) { let t = 0; const zero = () => { t = 0; }, ev = ['pointerdown', 'keydown'], end = () => { off(); ev.forEach(e => removeEventListener(e, zero, true)); }, off = c.on(dt => { if (this.app.ui.dlg || this.app.ui.$('#card') || this.app.input.ptr?.down) { t = 0; return; } t += dt; if (t < after) return; const h = this.app.getHint(); if (h?.do) { end(); h.do(); } }); ev.forEach(e => addEventListener(e, zero, true)); c.offs.push(end); return end; }
  /** the music holds its breath */
  silence(v) { const a = this.app.audio, g = a?.duckG?.gain; if (!g || !!v === !!this.still) return; this.still = !!v; a._dk = null; g.setTargetAtTime(v ? 0 : 1, a.ctx.currentTime, v ? 0.14 : 0.5); }
  buzz(ms) { if (!this.app.reduced) try { navigator.vibrate?.(ms); } catch { /* not allowed here */ } }
}
