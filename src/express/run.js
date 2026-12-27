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

const V3 = THREE.Vector3, ease = k => k * k * (3 - 2 * k), wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), KEY = 'archipel-express', PLACE = [null, 'forge', 'phares', 'phares'];
/** where somebody was, for as long as the tab lives: a page reloaded by mistake goes on from the same move */
const kept = { get() { try { const k = JSON.parse(sessionStorage.getItem(KEY)); return k && PLACE[k.act] ? k : null; } catch { return null; } }, set(v) { try { if (v) sessionStorage.setItem(KEY, JSON.stringify(v)); else sessionStorage.removeItem(KEY); } catch { /* sandbox */ } } };

export class Express {
  constructor(app) { this.app = app; this.on = false; this.act = 1; this.time = 0; }
  /** an island, with the words of the express */
  level(k) { const L = LEVELS[k]; return { ...L, steps: 3, text: Object.fromEntries(Object.entries(L.text).map(([l, t]) => [l, { ...t, ...text[l] }])) }; }
  /** from the title, from a link, or from the last card. act: 1 mine, 2 lock, 3 defend; without it, the move where the tab was left */
  start(act = 0) {
    const a = this.app, K = act ? null : kept.get(); a.audio.start(); a.ui.hideTitle(); a.ui.closeCard(true); a.ui.hush(); a.stopMode(true); a.flight.panel.closeYard(); a.flight.cine.end(); if (a.mode === 'level') a.endLevel(false);
    if (!a.embed && location.hash !== '#express') try { history.replaceState(history.state, '', '#express'); } catch { /* sandbox */ } // a page that is reloaded comes back here
    Object.assign(this, { on: true, act: act || K?.act || 1, time: K?.time || 0, seen: (K?.act || act || 1) > 1, touched: 0, keys: false }); this.enter();
  }
  /** the glass shards belong to the long story */
  enter() { this.app.ambient.sg.visible = false; this.app.startLevel(PLACE[this.act], { xp: this }); }
  /** the title, a new chapter, the open sea: the express is over */
  off() { if (!this.on) return; this.on = false; kept.set(null); document.body.classList.remove('xp'); this.app.ui.xpSteps(0); this.shot = null; this.silence(false); this.bow(null); this.app.ambient.sg.visible = true; }
  step(n) { this.act = n; kept.set({ act: n, time: Math.round(this.time) }); this.app.ui.xpSteps(n); }

  /** called once the island is ready */
  async play(c) {
    const a = this.app; this.step(this.act); c.on(dt => { if (!a.ui.dlg && !a.ui.$('#card')) this.time += dt; });
    this.bow(this.act === 2 && 1); if (this.act === 1) { await mine(c, this); this.step(2); return this.sail(); }
    const G = guard(c); if (this.act === 2) { await lock(c, this, G); this.step(3); } await defend(c, this, G); this.finish();
  }
  /** what the boat carries at its bow: false nothing, 1 our block, null what the voyage has put there. One golden pearl at a time */
  bow(n) { const P = this.app.player, p = P?.g?.pay; if (!p) return; p.visible = n !== false; if (n === null) P.setFlags(this.app.order.map(k => this.app.progress.stars[k]), true); else if (n) p.hold(n, true); }
  /** from the forge to the lighthouses. The camera never cuts: it goes round the boat, from the block at its bow to the lighthouses that come closer */
  async sail() {
    const a = this.app, F = a.flight.cine, P = a.player, I = a.world.isles.phares; F.from(1.7, true); a.endLevel(false); a.mode = 'cut'; document.body.dataset.mode = 'cut'; document.body.classList.add('xp'); a.gaze = 'phares'; a.audio.setMood(2); a.env.stormTarget = 0; a.env.target = 0.5; a.env.setShadowSpan(120); this.bow(1); P.g.pay.state.pop = 1;
    I.stage.updateWorldMatrix(true, false); const at = (x, y, z) => I.stage.localToWorld(new V3(x, y, z)), end = at(0, 13, 64), yaw = I.stage.rotation.y + Math.PI; let ok = true;
    if (a.reduced || a.test) await F.dash(end, yaw);
    else {
      const A = P.pos.clone(), B = at(6, 9, 128), n = 24, pts = []; for (let i = 0; i <= n; i++) { const u = i / n, p = u < 0.72 ? A.clone().lerp(B, u / 0.72) : B.clone().lerp(end, (u - 0.72) / 0.28); p.y = lerp(u < 0.72 ? lerp(A.y + 3, 7.5, Math.min(1, u * 5)) : lerp(7.5, end.y, ease((u - 0.72) / 0.28)), A.y, i ? 0 : 1); let h = 0; for (const [x, z] of [[0, 0], [7, 0], [-7, 0], [0, 7], [0, -7]]) h = Math.max(h, heightAt(p.x + x, p.z + z)); p.y = Math.max(p.y, h + (i ? 6 : 0)); pts.push(p); }
      for (let k = 0; k < 4; k++) for (let i = 1; i < n; i++) pts[i].y = Math.max(pts[i].y, (pts[i - 1].y + pts[i + 1].y) / 2); const c = new THREE.CatmullRomCurve3(pts, false, 'centripetal'); c.arcLengthDivisions = 300; a.audio.play('whoosh', { d: 1.2 }); F.stop();
      this.shot = { t: 0, dur: 7.2, yaw: P.yaw, to: at(0, 5.5, 0) }; ok = await new Promise(done => { F.run = { k: 'dash', t: 0, dur: 7.2, c, yaw, done, L: c.getLength(), y0: P.yaw, look: at(0, 6, 0) }; });
    }
    this.shot = null; if (ok && this.on && a.mode === 'cut') this.enter();
  }
  /** the camera of that flight, frame after frame. false: nothing to film here */
  view(dt) {
    const s = this.shot, a = this.app, c = a.camera, p = a.player.pos; if (!s || !this.on) return false; s.t = Math.min(1, s.t + dt / s.dur); const port = innerHeight > innerWidth, k = s.t, e = ease(clamp((k - 0.10) / 0.72)), dir = s.dir ??= Math.sign(wrap(Math.atan2(c.position.x - p.x, c.position.z - p.z) - a.player.yaw)) || 1; s.yaw += wrap(a.player.yaw - s.yaw) * (1 - Math.exp(-2.4 * dt));
    const an = s.yaw + dir * lerp(0.62, port ? 3.02 : 2.86, e), d = lerp(6.4, port ? 13.5 : 12, e) * (port ? 1.12 : 1), w = new V3(p.x + Math.sin(an) * d, p.y + lerp(1.7, 4.2, e), p.z + Math.cos(an) * d); w.y = Math.max(w.y, Math.max(0, heightAt(w.x, w.z)) + 1.6); const fwd = lerp(1.5, 0, e), look = new V3(p.x + Math.sin(s.yaw) * fwd, p.y + lerp(1.0, 2.2, e), p.z + Math.cos(s.yaw) * fwd).lerp(s.to, 0.42 * ease(clamp((k - 0.45) / 0.55)));
    c.fov = lerp(port ? 52 : 40, port ? 58 : 46, e); c.updateProjectionMatrix();
    // the eye may turn towards the lighthouses, but the boat always keeps its place in the picture: a third from the edge at most
    const vh = c.fov * Math.PI / 360, hh = Math.atan(Math.tan(vh) * innerWidth / innerHeight), ang = q => { q.sub(w); return [Math.atan2(q.x, q.z), Math.atan2(q.y, Math.hypot(q.x, q.z))]; }, bow = lerp(1.6, 0.5, e), [ab, eb] = ang(new V3(p.x + Math.sin(s.yaw) * bow, p.y + 1, p.z + Math.cos(s.yaw) * bow)), [al, el] = ang(look), az = ab + clamp(wrap(al - ab), -hh * 0.36, hh * 0.36), ev = eb + clamp(el - eb, -vh * 0.2, vh * 0.44);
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
