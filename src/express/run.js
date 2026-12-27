// The two-minute version: one payment, followed in three moves. Tap to mine it, hold the light to lock it, slice to defend it.
// It borrows the forge and the watch post, keeps a record of its own (progress.v2.express) and never touches the voyage.
import { THREE, rope, Builder } from '../core/kit.js';
import { LEVELS } from '../levels/index.js';
import { text } from './text.js';
import { parcel } from './parcel.js';
import { mine } from './mine.js';
import { post } from './post.js';
import { lock } from './lock.js';
import { defend } from './cut.js';

const V3 = THREE.Vector3, KEY = 'archipel-express', PLACE = [null, 'forge', 'phares', 'phares'];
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
  enter() { this.app.startLevel(PLACE[this.act], { xp: this }); }
  /** the title, a new chapter, the open sea: the express is over */
  off() { if (!this.on) return; this.on = false; kept.set(null); document.body.classList.remove('xp'); this.app.ui.xpSteps(0); }
  step(n) { this.act = n; kept.set({ act: n, time: Math.round(this.time) }); this.app.ui.xpSteps(n); }

  /** called once the island is ready */
  async play(c) {
    const a = this.app; this.step(this.act); c.on(dt => { if (!a.ui.dlg && !a.ui.$('#card')) this.time += dt; });
    if (this.act === 1) { await mine(c, this); this.step(2); return this.sail(); }
    const W = post(c, this); if (this.act === 2) { await lock(c, this, W); this.step(3); } await defend(c, this, W); this.finish();
  }
  /** from the forge to the lighthouses, the block under the keel. The camera never cuts: the boat ends its flight above the watch post */
  async sail() {
    const a = this.app, F = a.flight, I = a.world.isles.phares, B = this.load(); F.cine.from(1.5, true); a.endLevel(false); a.mode = 'cut'; document.body.dataset.mode = 'cut'; document.body.classList.add('xp'); a.gaze = 'phares'; a.audio.setMood(2); a.env.target = 0.8; a.env.setShadowSpan(120);
    I.stage.updateWorldMatrix(true, false); const ok = await F.cine.dash(I.stage.localToWorld(new V3(-6, 13.5, -54)), I.stage.rotation.y + Math.PI); if (ok && this.on && a.mode === 'cut') this.enter(); B.removeFromParent();
  }
  /** the block, hung under the boat by two ropes */
  load() { const g = new THREE.Group(), B = parcel(1.15), b = new Builder(); B.sign.visible = true; B.setGlow(0.9); B.position.y = -2.1; g.add(B); for (const s of [-1, 1]) rope(b, [0, -0.2, s * 1.1], [0, -1.5, s * 0.4], 0.02, 0.035); g.add(b.build({ receive: false })); this.app.player.g.add(g); return g; }
  finish() {
    const a = this.app, P = a.progress.v2 ||= {}, X = P.express || {}, t = Math.max(1, Math.round(this.time)), first = !X.n; P.express = { n: (X.n || 0) + 1, best: Math.min(t, X.best || t) }; a.save(); a.tell('express', { time: t });
    const still = !this.touched; a.endLevel(false); this.off(); a.ui.blink(); a.moor(); a.ui.show('top', false); a.ui.xpEnd({ time: t, best: P.express.best, first, still });
  }

  // ---------- what the three moves share ----------
  goal(c, key, n, icon, vars) { this.app.ui.objective(key ? c.t(key, vars) : null, { n, of: 3, icon }); }
  pop(c, key, kind) { const a = this.app; a.ui.pop(c.t(key), { kind, y: innerHeight * (innerHeight < 520 ? 0.3 : 0.4) }); }
  buzz(ms) { if (!this.app.reduced) try { navigator.vibrate?.(ms); } catch { /* not allowed here */ } }
}
