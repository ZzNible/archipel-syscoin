// Always one clear thing to do: the first lesson (by doing), then the next island and what is worth a detour nearby.
import { rich } from './core/ui.js';
import { ORDER } from './world.js';
import { MAIL } from './flight_text.js';

export class Guide {
  constructor(app) { this.app = app; this.i = -1; this.a = 0; this.q = 0; this.side = null; this.sk = 0; this.C = ORDER.map(id => ({ id, x: 0, z: 0, name: '', lit: false, target: false })); this.C.push({ id: 'mail', x: 0, z: 0, name: '', lit: true, target: true }); this.me = { x: 0, z: 0, yaw: 0 }; }
  get F() { return this.app.flight; }
  dirty() { this.q = 0; this.sk = 0; }
  key(k) { const d = this.app.input.used; return this.F.t(`${k}_${d === 'pad' ? 'p' : d === 'keys' || (d === 'mouse' && !this.app.touch) ? 'k' : 't'}`); }
  help(html) { const h = this.app.ui.$('#flyhelp'); if (!h || this._h === html) return; this._h = html; h.hidden = !html; if (html) h.innerHTML = rich(html); }
  /** the boat is in the player's hands */
  begin() { this._h = undefined; this.a = 0; this.idle = 0; this.dirty(); const v = this.F.prog.v; this.hold = 0; this.i = v.tuto ? -1 : 0; if (v.tuto) { this.hold = 7; this.help(this.short()); } }
  replay() { this.F.prog.v.tuto = 0; this.i = 0; this.a = 0; }
  short() { const d = this.app.input.used; return this.F.t(d === 'pad' ? 'helpPad' : this.app.touch ? 'helpTouch' : 'helpKeys'); }
  words() { this._h = undefined; this.dirty(); }
  done(kind) { this.i++; this.a = 0; this.F.sfx('quest', 'good'); this.F.hud.pop(this.F.t(kind), { kind: kind === 'perfect' ? 'perfect' : 'good' }); if (this.i > 4) { this.i = -1; this.F.prog.v.tuto = 1; this.F.prog.gain({ xp: 10, coins: 10 }); } }
  lesson(dt, inp) {
    const app = this.app, P = app.player, F = this.F, land = app.landed && !F.prog.v.lands, nm = k => app.levels[k].text[app.lang]._name; if (P.auto || F.cine.run || F.race.on || F.hud.busy) { this.help(null); return; } if (land) { this.help(this.key('t_land').replace('{n}', nm(app.landed))); return; }
    if (this.i < 0) { if (this.hold > 0) { this.hold -= dt * (inp.x || inp.y ? 1.4 : 0.5); this.help(this.hold > 0 ? this.short() : null); } else this.help(null); return; }
    this.idle += dt; if (inp.x || inp.y || inp.boost) this.idle = 0; const extra = this.idle > 9 ? '<br>' + F.t('t_auto') : ''; // nobody is forced to steer
    switch (this.i) { case 0: this.help(this.key('t_turn') + extra); if (Math.abs(inp.x) > 0.3) this.a += dt; if (this.a > 0.8) this.done('nice'); break; case 1: this.help(this.key('t_up')); if (Math.abs(inp.y) > 0.3) this.a += dt; if (this.a > 0.8) this.done('nice'); break; case 2: this.help(this.key('t_boost')); if (P.was) this.a += dt; if (this.a > 0.7) this.done('great'); break; case 3: this.help(this.key('t_trick')); if (P.trick && !P.trick.free) this.a += dt; if (this.a > 0.25) this.done('perfect'); break; default: this.help(F.t('t_go', { n: nm(app.nextKey()) })); this.a += dt; if (this.a > 7) { this.done('t_done'); } }
  }
  /** what is worth a detour, near enough to be fun */
  nearby(p) {
    const F = this.F, v = F.prog.v, L = [], app = this.app, add = (k, name, d, w = 1) => { if (d < 175) L.push({ k, name, d, s: d * w }); }; for (const s of F.race.signs) { const m = v.race[s.id]?.m || 0; if (m < 3) add('race', F.t('n_race', { n: F.race.name(s.id) }), s.p.distanceTo(p), 1 + m * 0.6); } if (!F.mail.load) for (const k of ORDER) { const o = F.mail.offer(k); if (o) add('mail', F.t('n_mail', { n: F.isle(o.to) }), F.mail.at[k].distanceTo(p), v.mail[o.id] ? 2.4 : 1); } for (const S of app.ambient.shards) add('shard', F.t('n_shard'), S.g.position.distanceTo(p), 0.8); const w = F.photo.near(p); if (w) add('photo', F.t('n_photo'), w.d, 1.15); return L.sort((a, b) => a.s - b.s);
  }
  update(dt, inp) {
    const app = this.app, F = this.F, P = app.player; this.lesson(dt, inp); this.q -= dt; this.sk -= dt; const me = this.me; me.x = P.pos.x; me.z = P.pos.z; me.yaw = P.yaw;
    if (this.q <= 0) {
      this.q = 0.3; const all = app.allDone(), nx = app.nextKey(), L = F.mail.load, port = innerWidth < 720; if (this.sk <= 0) { this.sk = 5; this.side = this.nearby(P.pos).slice(0, 1); } const s = this.side?.[0]; let d = null; if (s) { const again = this.nearby(P.pos).find(q => q.k === s.k && q.name === s.name); d = again?.d; if (again == null) { this.side = null; } }
      const near = s && d != null ? F.t('q_near', { n: `**${s.name}**${port ? '' : `, ${Math.round(d / 5) * 5}\u00a0m`}` }) : null; ORDER.forEach((k, i) => { const c = this.C[i], q = app.world.isles[k].pos; c.x = q.x; c.z = q.z; c.name = F.isle(k); c.lit = !!app.progress.stars[k]; c.target = !L && k === nx && !all; }); const m = this.C[8], T = F.mail.target; if (T) { m.x = T.x; m.z = T.z; m.name = F.t('mail'); }
      this.list = T ? this.C : this.C.slice(0, 8);
      if (!F.race.on) { if (L) F.hud.quest({ title: F.t('q_mail', { n: F.isle(L.to) }), text: F.t('q_mailT'), dist: Math.hypot(T.x - P.pos.x, T.z - P.pos.z) }); else if (all) F.hud.quest({ title: F.t('q_done'), text: near || F.t('q_free') }); else { const q = app.world.isles[nx].pos; F.hud.quest({ title: F.t('q_main', { n: F.isle(nx) }), text: app.landed === nx ? F.t('q_land') : this.i >= 0 ? F.t('q_go') : near || F.t('q_go'), dist: Math.hypot(q.x - P.pos.x, q.z - P.pos.z), n: app.doneCount(), of: 8 }); } }
    }
    if (this.list) F.hud.compass(this.list, me);
  }
}
void MAIL;
