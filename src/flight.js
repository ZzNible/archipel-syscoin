// The sky between the islands: everything that happens while the player flies. main.js only calls this file.
import { THREE, PAL } from './core/kit.js';
import { clamp, damp } from './core/noise.js';
import { LEVELS } from './levels/index.js';
import { Progress } from './flight_progress.js';
import { Hud } from './flight_ui.js';
import { Air } from './flight_air.js';
import { Regatta } from './flight_race.js';
import { Mail } from './flight_mail.js';
import { Photo } from './flight_photo.js';
import { Guide } from './flight_guide.js';
import { Panel } from './flight_panel.js';
import { Cine } from './flight_title.js';
import { Solids } from './flight_solid.js';
import { tr } from './flight_text.js';

/** tricks, rings, currents and close passes linked together: the longer, the more glimmers */
class Combo {
  constructor(F) { this.F = F; this.p = 0; this.m = 0; this.t = 0; this.max = 4.6; }
  add(k, pts, cont) { const F = this.F; if (F.green) return; if (!this.said && !F.prog.v.best && !F.race.on) { this.said = true; F.app.ui.toast(F.app.ui.L.scoreIs); } if (!cont || !this.p) this.m = Math.min(12, this.m + 1); this.p += pts * Math.max(1, this.m); this.t = this.max; this.last = k; F.hud.score(this.p, { combo: this.m, label: F.t('s_' + k) }); if (!cont && this.m > 1 && this.m % 4 === 0 && !F.race.on) { F.hud.pop(F.t(this.m >= 8 ? 'perfect' : 'great') + ' ×' + this.m, { kind: this.m >= 8 ? 'perfect' : 'great' }); F.sfx('ring', null, { pitch: this.m }); } }
  end() { const p = this.p, F = this.F; if (!p) return; this.p = this.m = 0; this.t = 0; F.hud.score(null); if (p >= 60) { const c = Math.min(45, Math.round(Math.sqrt(p) * 0.75)); F.prog.v.best = Math.max(F.prog.v.best, p); F.prog.gain({ xp: c * 0.8, coins: c }); } }
  update(dt) { if (!this.p) return; this.t -= dt; if (this.t <= 0) this.end(); }
}

export class Flight {
  constructor(app, W = {}) {
    app.flight = this; this.app = app; const P = app.player; this.prog = new Progress(app); this.hud = new Hud(app); this.combo = new Combo(this); this.cine = new Cine(app); this.air = new Air(app); this.mail = new Mail(app); this.race = new Regatta(app, W?.COURSE_GATES); this.photo = new Photo(app, W?.WONDERS); this.guide = new Guide(app); this.panel = new Panel(app); this.kT = 0;
    P.sea = app.sea; P.solids = new Solids(app.world); P.air = (p, dt) => this.race.on ? null : this.air.at(p, dt); P.reduced = app.reduced; const land = { roll: 25, loop: 45 };
    P.on = {
      ring: () => { P.refill(0.22); this.combo.add('ring', 30); this.sfx('ring', null); this.prog.gain({ xp: 2, coins: 1, quiet: true }); }, trick: () => { app.audio.play('whoosh', { d: 0.4 }); P.g.pilot?.emote('joy', 0.8); }, landed: k => { this.combo.add(k, land[k] || 20); P.g.pilot?.emote('nod', 0.6); },
      boost: () => { this.sfx('boost', 'whoosh'); app.post.pulse?.(0.35); }, empty: () => { if (!this.told) { this.told = true; app.ui.toast(this.t('gaugeEmpty')); } }, splash: v => { app.audio.play('whoosh', { d: 0.5 }); this.combo.add('splash', 15); if (v > 16 && !app.reduced) P.shake = 0.18; }, bump: v => { app.audio.play('bad'); this.combo.end(); if (!app.reduced) P.shake = Math.min(0.35, v * 0.014); try { if (app.input.used === 'touch') navigator.vibrate?.(18); } catch { /* not allowed */ } },
    }; this.apply(); this.dress(); this.density();
  }
  t(k, v) { return tr(this.app.lang, k, v); }
  /** nobody has landed yet: the sky only shows the lesson, the next island and the autopilot. Everything else comes with the first take-off */
  get green() { return !this.prog.v.lands && !this.app.doneCount(); }
  /** the hands are busy: a race, a parcel on board, a picture being taken, or the end of the voyage */
  get busy() { return this.race.on || !!this.mail.load || this.photo.k > 0.12 || this.app.admire > 0; }
  isle(k) { return LEVELS[k]?.text[this.app.lang]._name || k; }
  /** plays a sound by its new name when it exists, else the older one */
  sfx(n, fallback, o) { const A = this.app.audio, K = this._k ||= {}; K[n] ??= A.has ? !!A.has(n) : new RegExp(`\\b${n}\\b`).test(String(A.play)); if (K[n]) A.play(n, o); else if (fallback) A.play(fallback, o); }
  dress() { this.app.player.dress(this.prog.looks); }
  density() { this.app.fx.density = { high: 1, medium: 0.7, low: 0.42 }[this.app.quality] || 1; }
  /** options of the player */
  apply() { const v = this.prog.v; if (this.app.settings) v.easy = this.app.settings.easy; this.app.player.easy = v.easy; this.app.input.invert = v.inv; }
  words() { this.hud.words(); this.guide.words(); this.race.placeSigns(); if (this.panel.yard) this.panel.drawYard(); }
  /** a new rank is told when nothing else covers the middle of the sky */
  promote(r) { const wait = this.up != null; this.up = r; if (!wait) setTimeout(() => this.rankCard(), 900); }
  rankCard() {
    const app = this.app, r = this.up, P = app.player; if (app.mode !== 'fly' || this.busy || this.cine.run || this.hud.busy || this.panel.yard || app.ui.$('#card,#timer,#score,#shard,#toast>div')) return void setTimeout(() => this.rankCard(), 400);
    this.up = null; this.hud.note({ title: this.t('rankUp', { n: this.t('ranks')[r] }), text: r < 6 ? this.t('yardIntro') : this.t('rankTop'), ms: 6500 }); this.sfx('medal', 'star'); app.fx.confetti(P.pos.clone().addScaledVector(P.fwd, 12), 80); P.g.pilot?.emote('joy', 2.6);
  }
  /** a shard of knowledge: read at once in a quiet sky, else kept until the hands are free */
  shard(S) { const app = this.app; (this.kept ||= []).push([S, app.progress.shards.length]); if (this.busy) this.hud.pop('+1 ' + this.t('shardGot'), { kind: 'great' }); else this.tellShard(); }
  tellShard() { const app = this.app, K = this.kept?.shift(); if (K) app.ui.shard(K[0], K[1], app.shardList.length); }
  /** the autopilot takes the boat to an activity */
  goPoint({ at, alt, near }) { const A = this.app, P = A.player; if (A.mode === 'level') { A.endLevel(false); A.fly(); } if (A.mode !== 'fly' || !at) return; A.landed = null; A.ui.actions(null); P.autopilot(at.clone(), () => { P.speed = Math.min(P.speed, 24); }, { near, alt, floor: 0 }); }
  /** entering free flight */
  begin() { this.hud.show(true); this.guide.begin(); this.app.post.look?.('sea'); }
  /** leaving it for an island, a panel or another game */
  leave() { this.combo.end(); this.hud.show(false); this.hud.timer(null); this.hud.shed(); this.guide.help(null); this.hud.quest(null); this.photo.k = 0; this.app.player.calm = false; this.app.post.speed?.(0); this.app.post.focus?.(null); this.app.player.g.pilot?.look(null); }
  /** a chapter has just been finished: { first, stars } */
  relit(first, stars) { this.prog.gain({ xp: first ? 60 + stars * 20 : 15, coins: first ? 40 + stars * 10 : 10 }); }
  /** one image of free flight */
  step(dt, t) {
    const app = this.app, P = app.player, R = this.race, cam = app.camera, port = innerHeight > innerWidth, inp = app.input.steer(dt), Y = this.panel.yard; if (Y) { P.hover(dt, t, null); this.panel.yardCam(dt, t); return; }
    const card = !!app.ui.$('#card'), act = inp.x || inp.y || inp.boost; app.admire = act ? 0 : Math.max(0, (app.admire || 0) - dt); let frozen = false; if (card && R.on && R.state === 'run') frozen = true; else if (this.cine.step(dt, t, inp)) { /* the boat follows its path */ } else if (R.holds) P.hover(dt, t, R.C?.g[0]?.p); else if (card || app.admire > 0) P.hover(dt, t, app.admire > 0 ? app.world.isles.observatoire.pos : null); else { R.assist(inp); P.update(dt, t, inp); }
    if (app.mode !== 'fly') return; /* the autopilot may just have landed */ if (!frozen) { if (R.on) R.update(dt, t); this.marksOfSkill(dt); this.combo.update(dt); P.camera(cam, dt, port); this.cine.mix(dt); }
    this.photo.update(dt); const end = app.admire > 0; if (end) this.guide.help(null); /* the last seconds of the voyage belong to the sky */ else if (!card) this.guide.update(dt, inp); this.hud.show((!card || R.on) && !end); if (this.kept?.length && !card && !this.busy && !app.ui.$('#shard')) this.tellShard(); this.hud.gauge(P.gauge, P.was); app.audio.wind(clamp(P.speed / 44 + P.boosting * 0.3, 0, 1.5)); app.post.speed?.(app.reduced ? 0 : clamp((P.speed - 34) / 26) * 0.7 + P.boosting * 0.3); app.post.focus?.(P.pos, { range: 60, blur: 0.25 });
  }
  /** skimming, diving and passing close are figures too */
  marksOfSkill(dt) { const P = this.app.player, K = this.ks ||= { skim: 0, dive: 0, near: 0, c: 0 }; if (P.auto || this.cine.run) return; K.c -= dt; if (P.skim > 0.5 && P.speed > 22) { K.skim += dt; if (K.skim > 1.2) { K.skim = 0.2; this.combo.add('skim', 14, this.combo.last === 'skim'); } } else K.skim = 0; if (P.pitch < -0.5 && P.speed > 46) { K.dive += dt; if (K.dive > 0.7 && K.dive < 9) { K.dive = 10; this.combo.add('dive', 25); } } else if (P.pitch > -0.2) K.dive = 0; if (P.speed > 30 && K.c <= 0 && P.solids?.cells?.size) { const x = Math.cos(P.yaw), z = -Math.sin(P.yaw), p = P.pos; for (const s of [-4.2, 4.2]) if (P.solids.has(p.x + x * s, p.y, p.z + z * s)) { K.c = 2.2; this.combo.add('near', 22); break; } } }
  /** in every mode: things that live in the world */
  update(dt, t) { const m = this.app.mode, on = m !== 'level' && m !== 'play'; this.app.player.g.lite?.(this.app.quality === 'low' && m === 'fly' && !this.panel.yard && !this.cine.blend && !this.cine.run); this.air.g.visible = on && m !== 'title' && !this.race.on && !this.panel.yard; if (on) this.air.update(dt); this.mail.update(dt, t); if (m === 'fly' && !this.race.on && !this.panel.yard && !this.green) this.race.idle(t); else if (!this.race.on) this.race.signs.forEach(s => { s.g.visible = false; }); }
}
export { THREE, PAL, damp };
