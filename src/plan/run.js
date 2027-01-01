// The plan of the network in 3D: the whole machine on the plaza of an island, at the end of the day. Opened from the menus, by the address #plan, and at the end of the last island.
// Three ways to use it: touch a part, follow a payment (follow.js), or try what would happen if... (whatif.js). Nothing is won or lost here: one comes and goes as one likes.
import { ABORT } from '../core/flow.js';
import { stage } from '../core/stage.js';
import { LEVELS } from '../levels/index.js';
import { PLAN } from '../content/plan.js';
import { Machine, PARTS } from './machine.js';
import { Panel, LISTS } from './panel.js';
import { Job } from './job.js';
import { FOLLOW } from './follow.js';
import { WHATIF } from './whatif.js';

/** the island that lends its plaza, the hour (the sun is about to touch the sea), and how far the picture is turned on the island: on a phone the mountains stand behind the top of the machine, on a wide screen the sun goes down beside it */
export const PLACE = 'phares';
const HOUR = 0.53, TURN = { phone: 2.0, wide: 2.2 }, SCRIPTS = { ...FOLLOW, ...WHATIF };

export class Tour {
  constructor(app) { this.app = app; this.seen = new Set(); this.mem = null; this.job = null; }
  /** the island, with the words of the plan and nothing of its lesson */
  level(k) { const L = LEVELS[k]; return { ...L, hour: HOUR, steps: 0, hideSkiff: true, text: Object.fromEntries(Object.entries(L.text).map(([l, t]) => [l, { ...PLAN[l], _name: t._name, _title: PLAN[l].plan, _teach: PLAN[l].planD }])) }; }
  /** whoever comes by a link has not touched anything yet: the sound waits for the first touch, else the browser complains */
  sound() { if (navigator.userActivation?.hasBeenActive ?? true) this.app.audio.start(); }
  /** from a menu, from an address, or from the last card of the voyage */
  start() {
    const a = this.app, F = a.flight, P = a.player; this.sound(); this.from = a.mode === 'fly' && a.progress.seenIntro ? { p: P.pos.clone(), yaw: P.yaw } : null; a.ui.hideTitle(); a.ui.closeCard(true); a.ui.hush(); a.story.hush(); a.stopMode(true); F.panel.closeYard(); P.autopilot(null); F.cine.end(); if (a.mode === 'level') a.endLevel(false);
    this.mem = null; this.enter();
  }
  /** a page that is reloaded comes back here: the address says so for as long as the plan is open */
  enter() { if (!this.app.embed) try { history.replaceState(history.state, '', '#plan'); } catch { /* sandbox */ } this.app.startLevel(PLACE, { tour: this }); }
  /** the way out: back to the boat where it was, or to the title. After the last island, the end of the voyage is still to come */
  quit() { const a = this.app, f = this.from; this.from = this.mem = null; a.endLevel(false); a.ui.blink(); if (a.owed) return a.leave(a.world.isles.observatoire); if (!f) return a.home(); a.flight.cine.end(); a.player.place(f.p, f.yaw); a.fly(); a.player.first = true; }

  /** called once the island is ready */
  async play(c) {
    const a = this.app, S = this.S = stage(c), again = !!this.mem; this.c = c; c.turn(TURN[c.portrait ? 'phone' : 'wide']); this.clear(c); S.calm(0.3, { r0: 90, r1: 420, dur: 0 });
    const P = this.panel = new Panel(a, (w, x) => this.act(w, x), { key: k => this.key(k), out: !a.embed }), m = this.m = new Machine(S, { room: () => P.room() }); c.offs.push(() => { this.stop(true); P.off(); if (location.hash === '#plan') a.dropHash(); this.c = this.m = this.S = this.panel = null; });
    for (const [p, box] of m.zones) c.item(box, { onTap: inp => this.touch(p, box, inp), onHover: v => m.over(v ? p : null) }); a.onEmptyDown = () => { if (!this.job && this.mem?.mode === 'part' && this.mem.at !== 'all') this.go('part', 'all'); };
    this.keys = c.onKey = k => this.key(k); c.hint = () => this.next(); const port = c.portrait; let turned = 0; c.on(dt => { turned = c.portrait === port ? 0 : turned + dt; if (turned > 0.35 && turned < 9) { turned = 9; setTimeout(() => { if (a.ctx === c && a.mode === 'level') a.restartHint(); }); } }); // a phone that is turned gets the picture made for it
    const { mode, at } = this.mem || { mode: 'part', at: 'all' }; this.go(mode, at, { dur: 0 }); if (!again && !a.reduced && !a.test) this.arrive(); P.focus('[data-t=next]'); await c._p(() => {});
  }
  /** the first picture: the camera comes from the side, and a wave of light climbs from Bitcoin to the player */
  arrive() { const { c, m } = this, L = ['btc', 'core', 'nevm', 'zk', 'you']; m.look('all', { dur: 0, yaw: -0.62, pitch: 0.05 }); m.look('all', { dur: 3.2 }); L.forEach((q, i) => c.wait(0.7 + i * 0.36).then(() => { if (!this.job) { m.hail(q); c.sfx('ring', { pitch: i * 3 }); } }, () => {})); }
  /** what belongs to the voyage or to the lesson of this island does not stand in the picture: the boat, the shards, the four towers of the Sentries */
  clear(c) {
    const a = this.app, lm = c.isle.landmark, show = [a.world.ghost, a.ambient.sg].filter(o => o?.visible); for (const o of show) o.visible = false; lm.take(); lm.towers.forEach((_, i) => lm.put(i, 0, 0, 0.01)); c.offs.push(() => { for (const o of show) o.visible = true; lm.reset(); a.env.calm('isle', 0); });
  }

  // ---------- the three ways ----------
  /** mode: 'part' (at = a part, or 'all'), 'pay' or 'if' (the list of the scripts) */
  go(mode, at = null, { dur = 1.4 } = {}) {
    this.stop(); const { panel: P, m, c } = this; this.mem = { mode, at }; if (mode === 'part') { at = this.mem.at ||= 'all'; P.part(at); m.light(at === 'all' ? [] : at); if (at !== 'all') { this.seen.add(at); m.hail(at); if (dur) c.sfx('ring', { pitch: 2 * (6 - PARTS.indexOf(at)) }); } m.look(at, { dur }); if (at === 'all') m.call(dur ? 6 : 9); else m.tell(at, w => P.lit(w)); }
    else { P.list(mode, this.seen); m.light(); m.look('all', { dur }); }
  }
  /** previous and next part, round the whole machine */
  step(d) { const at = this.mem.at, i = PARTS.indexOf(at); this.go('part', at === 'all' ? PARTS[d > 0 ? 0 : PARTS.length - 1] : PARTS[i + d] || 'all'); }
  /** a button of the panel or of the bar */
  act(w, x) {
    const a = this.app; this.sound(); if (w === 'quit') this.quit(); else if (w === 'next') this.step(1); else if (w === 'prev') this.step(-1); else if (w === 'about') a.ui.plan(this.mem.at); else if (w === 'share') this.panel.share(); else if (w === 'stop') this.go(this.mem.mode); else if (w === 'go') a.goTo(x);
    else if (w === 'run') this.run(x); else if (w === 'part' && !this.job && this.mem.mode === 'part') { if (this.mem.at !== 'all') this.go('part', 'all'); } else this.go(w);
  }
  /** a part of the machine was touched, at a point of its box */
  touch(p, box, inp) {
    if (this.app.ui.$('#card')) return; const r = this.m.M.rows[p], h = r && inp?.setRay().intersectObject(box)[0]?.point, i = h ? Math.round((r.right - this.c.stage.worldToLocal(h).x) / r.step) : 0;
    if (this.job) return void this.job.touch?.(p, i); this.go('part', p);
  }
  key(k) {
    if (this.app.ui.$('#card')) return false; this.sound(); if (/^[123]$/.test(k)) { this.act(['part', 'pay', 'if'][k - 1]); return true; } if (this.job || this.mem.mode !== 'part') return false; if (k === 'ArrowDown' && this.panel.roll(1) || k === 'ArrowUp' && this.panel.roll(-1)) return true;
    const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[k]; if (d) this.step(d); return !!d;
  }

  // ---------- a payment, an experiment ----------
  async run(id) {
    this.stop(); const { c, m, panel: P } = this, mode = this.mem.mode; m.light(); const j = this.job = new Job(this, id); P.play(mode); this.named(id, SCRIPTS[id].st);
    try { await m.rest(); m.hold = true; m.shut = 1; m.ring(); await SCRIPTS[id](j); this.seen.add(id); } catch (e) { if (e === ABORT) return; console.error(e); window.__lastError = String(e?.stack || e); }
    if (this.job === j && this.c === c) { this.go(mode); P.focus(`[data-run=${id}]`); }
  }
  /** the name of what is being played, at the top, and where it stands today */
  named(id, st) { const T = this.app.ui.P; this.panel.title(id[0] === 'x' ? `${T.if_n.replace('…', '')} ${T[id + '_n']}` : T[id + '_n'], { back: true, st }); }
  /** what is being played is dropped, and the machine put right. bye: the plan is closed, nothing has to be put right */
  stop(bye) { const j = this.job; if (!j) return; this.job = null; j.end(); if (bye) return; this.m.heal(); this.c.onKey = this.keys; this.c.hint = () => this.next(); }
  /** for whoever does not know what to do next, and for the tests: what has not been seen yet, in the order of the bar */
  next() {
    const s = this.seen, q = x => ({ dom: `#tour ${x}` }), { mode } = this.mem || {}; if (this.job || !mode) return { wait: true }; if (PARTS.some(p => !s.has(p))) return q(mode === 'part' ? '[data-t=next]' : '[data-t=part]');
    for (const w of ['pay', 'if']) { const k = LISTS[w].find(([k]) => !s.has(k)); if (k) return q(mode === w ? `[data-run=${k[0]}]` : `[data-t=${w}]`); } return q('[data-t=quit]');
  }
}
