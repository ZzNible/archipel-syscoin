// A small script inside the plan: a payment that one follows (follow.js), an experiment (whatif.js). It has the time and the voice of the lesson, but it can be dropped at any moment, alone:
// what it has put on the stage goes, whoever waits is let go, and run.js puts the machine right.
import { THREE } from '../core/kit.js';
import { ABORT } from '../core/flow.js';
import { clamp } from '../core/noise.js';
import { V } from '../core/stage_base.js';

export class Job {
  constructor(tour, id) {
    const c = tour.c, S = tour.S, m = this.m = tour.m; this.tour = tour; this.id = id; this.M = m.M; this.port = m.port; this.things = []; this.touch = null; const own = value => ({ value, writable: true }), its = k => ({ get: () => c[k], set: v => { c[k] = v; } });
    const r = this.c = Object.create(c, { ups: own(new Set()), rej: own(new Set()), offs: own([]), dead: own(false), hint: its('hint'), onKey: its('onKey'), mistakes: its('mistakes') }); this.haste = 1; this._off = c.on((dt, t) => { for (const f of [...r.ups]) f(dt * this.haste, t); });
    const T = this.S = Object.create(S); T.ctx = r; T.tags = []; T.g = new THREE.Group(); S.g.add(T.g); m.c = m.M.ctx = r;
  }
  end() {
    const r = this.c, T = this.S; if (r.dead) return; r.dead = true; this.touch = null; this._off(); r.ups.clear(); for (const f of [...r.rej]) f(ABORT); T.unlabel(); for (const f of r.offs.splice(0)) f(); for (const o of [T.g, ...this.things]) { o.traverse(q => { if (q !== T.g) q.dispose?.(); }); o.removeFromParent(); } r.hush();
  }
  // ---------- what the scripts share ----------
  /** a bubble, and what it tells happens at the same time. Whoever has already gone on sees the end of it quickly */
  both(key, ...f) { return Promise.all([this.c.say(key).then(() => { this.haste = 2.6; }), ...f.map(g => g())]).then(() => { this.haste = 1; }); }
  /** one word beside the thing that carries the story, or none. dx: pixels to the right, when the name of the row stands there */
  tag(o, key, { dx = 0, ...k } = {}) { this.S.unlabel(); if (!o || !key) return null; const T = this.S.label(o, key, k); T.dx += dx; return T; }
  /** where all this stands today, beside the name at the top */
  status(s) { this.tour.named(this.id, s); }
  /** our payment leaves its cup on the top board: the same golden pearl, which can now travel */
  pay() { const { M } = this, p = this.S.pearl({ r: 0.21 }); p.position.copy(M.pearl.position).add(M.position); M.pearl.visible = false; p.halo.material.opacity = 0.44; this.things.push(p); return p; }
  /** the key comes to the payment and turns: a white line runs around it. It is signed */
  async sign(p, key = 's_sign') {
    const { c, M } = this, k = M.key, a = k.position.clone(), x = p.position.x - M.position.x - 0.60; await c.wait(0.25); c.sfx('pick'); await c.tween(0.5, q => { k.position.set(a.x + (x - a.x) * q, a.y + 0.05 * Math.sin(q * Math.PI), a.z); }); c.sfx('ring', { pitch: 7 });
    await c.tween(0.8, q => { k.rotation.x = q * Math.PI; p.sign(q); }); this.tag(p, key, { side: 't', cls: 'pay' }); c.sfx('good'); await c.tween(0.5, q => { k.position.set(x + (a.x - x) * q, a.y, a.z); }); k.rotation.x = 0;
  }
  /** something travels through these points of the stage, on a soft curve */
  async glide(o, pts, dur = 1.2, ease = 'io') { const w = new THREE.CatmullRomCurve3([o.position.clone(), ...pts.map(V)], false, 'centripetal'); await this.c.tween(dur, k => { w.getPointAt(clamp(k), o.position); }, ease); return o; }
  /** something small comes out of the light, or goes back to it */
  pop(o, s = 1, dur = 0.45) { return this.c.pop(o, s, dur); }
  /**
   * The player starts it with a touch. want(part, place) says true, or the key of the sentence that answers a wrong touch. hand: where the finger points, a function.
   * pads: the places that the arrows of a keyboard go through, from the first one (Enter or Space takes the one that is lit), see(place) lights one of them.
   */
  ask(key, { want, hand, pads = [null], first = pads[0], see }) {
    const { c, S } = this, keys = c.onKey, idle = c.hint, spot = S.add(new THREE.Object3D()), G = S.show('tap', [() => hand(at)], { delay: 1.1 }); let at = first; c.narrate(key); const move = c.on(() => spot.position.copy(hand(at)));
    return c._p(ok => {
      const done = i => { this.touch = null; c.hint = idle; c.onKey = keys; G.off(); move(); see?.(null); c.sfx('tap'); c.hush(); ok(i); }, take = () => done(at);
      this.touch = (p, i) => { const r = want(p, i); if (r === true) done(i); else c.mistake(r); }; c.hint = { tap: { obj: spot, enabled: true, onTap: take }, do: take };
      c.onKey = k => { if (k === 'Enter' || k === ' ') { take(); return true; } const d = { ArrowLeft: 1, ArrowUp: 1, ArrowRight: -1, ArrowDown: -1 }[k]; /* the oldest is at the left */ if (!d) return !!keys?.(k); /* 1, 2, 3: another way of the bar */ const n = pads.length; at = pads[(pads.indexOf(at) + d + n) % n]; see?.(at); c.sfx('tick'); return true; };
    });
  }
}
