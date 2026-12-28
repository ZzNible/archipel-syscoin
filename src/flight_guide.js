// The first lesson of flying, learnt by doing: one gesture at a time, then never again. Where to go is said by the ray of light and by the line on top of the screen (flight_ui.js).
import { rich } from './core/ui.js';

export class Guide {
  constructor(app) { this.app = app; this.i = -1; this.a = 0; }
  get F() { return this.app.flight; }
  /** the boatyard says so when it closes: nothing to write again */
  dirty() {}
  key(k) { const d = this.app.input.used; return this.F.t(`${k}_${d === 'pad' ? 'p' : d === 'keys' || (d === 'mouse' && !this.app.touch) ? 'k' : 't'}`); }
  /** the banner of the lesson. more: a second sentence, on its own line */
  help(text, more = '') { const h = this.app.ui.$('#flyhelp'), s = text && text + '|' + more; if (!h || this._h === s) return; this._h = s; h.hidden = !text; if (text) h.innerHTML = rich(text) + (more ? `<span class="more">${rich(more)}</span>` : ''); }
  /**
   * The boat is in the player's hands. v.tuto: 0 nothing learnt yet, 2 steering is known, 1 everything is. Before the first landing the lesson is only about steering;
   * the dash and the tricks come on the way to the second island. After that the keys are recalled on two flights, then never again
   */
  begin() {
    this._h = this.late = undefined; this.a = 0; this.idle = 0; this.hold = 0; const v = this.F.prog.v, end = this.app.admire > 0; this.i = v.tuto === 1 ? -1 : v.tuto === 2 ? (this.F.green ? 4 : 2) : 0;
    if (this.i < 0 && !end && (v.helped || 0) < 2) { v.helped = (v.helped || 0) + 1; this.F.prog.save(); this.hold = 7; this.help(this.short()); }
  }
  replay() { this.F.prog.v.tuto = 0; this.i = 0; this.a = 0; }
  short() { const d = this.app.input.used; return this.F.t(d === 'pad' ? 'helpPad' : this.app.touch ? 'helpTouch' : 'helpKeys'); }
  words() { this._h = undefined; }
  /** one more gesture is known */
  done(kind) {
    const F = this.F, v = F.prog.v; this.a = 0; this.idle = 0; this.i++; if (this.i === 2) { v.tuto ||= 2; if (F.green) this.i = 4; F.prog.save(); } else if (this.i === 4) { this.i = -1; v.tuto = 1; F.prog.gain({ xp: 10, coins: 10 }); kind = 't_done'; }
    F.sfx('quest', 'good'); F.hud.pop(F.t(kind), { kind: kind === 't_done' ? 'perfect' : 'good' });
  }
  lesson(dt, inp) {
    const app = this.app, P = app.player, F = this.F, land = app.landed && F.green, nm = k => app.ui.the(k), led = !!P.auto?.speed && (this.i === 0 || this.i === 1) && !app.ui.$('#sky'); /* the boat goes by itself: one line says how to take the helm, unless it is about to land and nobody could read it */ if (led && this.late === undefined) { const A = P.auto; this.late = !app.wish && Math.hypot(A.target.x - P.pos.x, A.target.z - P.pos.z) - (A.near || 15) < 3.2 * Math.max(P.speed, A.speed); } if (P.auto && (!led || this.late) || F.cine.run || F.busy || F.hud.busy) { this.help(null); return; } if (land) { this.help(this.key('t_land').replace('{n}', nm(app.landed))); return; }
    if (this.i < 0) { if (this.hold > 0) { this.hold -= dt * (inp.x || inp.y ? 1.4 : 0.5); this.help(this.hold > 0 ? this.short() : null); } else this.help(null); return; }
    this.idle += dt; if (inp.x || inp.y || inp.boost) this.idle = 0; const more = this.idle > 9 && !led ? F.t('t_auto') : ''; // nobody is forced to steer
    switch (this.i) { case 0: this.help(this.key('t_turn'), more); if (Math.abs(inp.x) > 0.3) this.a += dt; if (this.a > 0.8) this.done('nice'); break; case 1: this.help(this.key('t_up'), more); if (Math.abs(inp.y) > 0.3) this.a += dt; if (this.a > 0.8) this.done('nice'); break; case 2: this.help(this.key('t_boost'), more); if (P.was) this.a += dt; if (this.a > 0.7) this.done('great'); break; case 3: this.help(this.key('t_trick'), more); if (P.trick && !P.trick.free) this.a += dt; if (this.a > 0.25) this.done('perfect'); break; default: this.help(F.t('t_go', { n: nm(app.nextKey()) })); this.a += dt; if (this.a > 7) this.i = -1; }
  }
  update(dt, inp) { this.lesson(dt, inp); }
}
