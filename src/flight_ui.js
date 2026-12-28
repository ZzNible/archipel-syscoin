// What is on screen while flying: a menu button, the map, one line that says where to go, two buttons for the thumb.
// Everything else comes with the activity that needs it (a regatta, a parcel, a photograph) and leaves with it. Its style is in src/css/play.css.
import { icon } from './core/ui_art.js';
import { esc, rich } from './core/ui_text.js';
import { tr } from './flight_text.js';
import { UI } from './content/ui.js';

export const clock = s => { const m = Math.floor(s / 60 + 1e-6), r = Math.max(0, s - m * 60), t = m ? `${m}:${r.toFixed(1).padStart(4, '0')}` : r.toFixed(1); return document.documentElement.lang === 'fr' ? t.replace('.', ',') : t; };
/** short words of this screen */
const W = { fr: { menu: 'Menu', map: 'Carte', auto: 'Auto' }, en: { menu: 'Menu', map: 'Map', auto: 'Auto' } }, DEG = 180 / Math.PI;

export class Hud {
  constructor(app) {
    this.app = app; const e = this.el = document.createElement('div'); e.id = 'fl'; document.getElementById('ui').before(e); this.$ = s => e.querySelector(s);
    e.innerHTML = `<div class="fl-top" hidden><button class="ic" data-f="menu" type="button">${icon('menu')}</button><div class="fl-way" hidden><i aria-hidden="true">${icon('next')}</i><p><b></b><span></span></p><button data-f="auto" data-side="auto" type="button" aria-pressed="false"></button></div><button class="ic" data-f="map" type="button">${icon('map')}</button></div>
      <div class="fl-view" hidden><i></i><i></i><i></i><i></i><span></span></div><div class="fl-btns" hidden><button class="fl-trick" type="button">${icon('again')}<u></u></button><button class="fl-boost" type="button">${icon('wind')}<u></u></button></div>`;
    e.addEventListener('click', ev => { const b = ev.target.closest('[data-f]'), f = b?.dataset.f; if (!f) return; if (ev.detail) b.blur(); /* Space and the arrows go back to the boat */ if (f === 'auto') return this.auto(); app.audio.play('tap'); if (f === 'menu') this.ui.pause(); else this.ui.map(); });
    const I = app.input, b = this.$('.fl-boost'), k = this.$('.fl-trick'), on = v => ev => { ev.preventDefault(); I.boostBtn = v; b.classList.toggle('on', v); if (v) { I.used = 'touch'; app.audio.start(); try { b.setPointerCapture(ev.pointerId); } catch { /* synthetic */ } } }; b.addEventListener('pointerdown', on(true)); for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(n, on(false)); k.addEventListener('pointerdown', ev => { ev.preventDefault(); I.figure(); }); for (const q of [b, k]) q.addEventListener('contextmenu', ev => ev.preventDefault()); this.words();
  }
  get ui() { return this.app.ui; }
  t(k, v) { return tr(this.app.lang, k, v); }
  words() {
    const w = W[this.app.lang], say = (s, t) => { const b = this.$(s); b.setAttribute('aria-label', t); b.dataset.tip = t; }; say('[data-f=menu]', w.menu); say('[data-f=map]', w.map); this.$('.fl-way button').textContent = w.auto; this.$('.fl-boost u').textContent = this.t('boost'); this.$('.fl-trick u').textContent = this.t('trick'); this._w = this._g = null; this.ui.gauge?.('boost', null);
  }
  /** the instruments are only there while the player really steers. Before the first landing, the thumb buttons wait: the lesson is only about steering */
  show(v) {
    const F = this.app.flight, k = v ? F?.green ? 1 : 2 : 0; if (k === this._on) return; this._on = k; this.$('.fl-top').hidden = !k; this.$('.fl-btns').hidden = k < 2 || !this.app.touch; if (F?.combo) F.combo.said = true; /* figures are felt, not counted on screen: nothing to explain */
    if (!k) { this.app.input.boostBtn = false; this.$('.fl-boost').classList.remove('on'); this.ui.laps?.(null); this.frame(null); this.ui.gauge?.('boost', null); this._g = null; }
  }
  // ---------- where to go ----------
  /** what the guide asks for. The gates of a regatta are counted next to its clock; any other thing to do is a place, and the line below says it */
  quest(q) { this.ui.laps?.(q?.of && q.dist == null ? q.n || 0 : null, q?.of); }
  /** the line follows the boat at each image: the island of the autopilot, the mailbox that waits for the parcel, else the next island */
  way() {
    const A = this.app, F = A.flight, P = A.player, w = this.$('.fl-way'), box = P.auto?.key ? null : F.mail.target, on = !!this._on && !F.race.on && !!(P.auto?.key || box || !A.allDone()); w.nextElementSibling.hidden = !!F.race.on; /* no map in the middle of a race */ if (w.hidden === on) { w.hidden = !on; this._w = null; } if (!on) return;
    const k = P.auto?.key || F.mail.load?.to || A.nextKey(), p = box || A.world.isles[k].pos, x = p.x - P.pos.x, z = p.z - P.pos.z, d = Math.hypot(x, z), m = d < 1000 ? `${Math.round(d / 5) * 5}\u00a0m` : `${(d / 1000).toFixed(1)}\u00a0km`, turn = Math.round((Math.atan2(z, x) - Math.atan2(Math.cos(P.yaw), Math.sin(P.yaw))) * DEG - 90), S = this._w ||= {};
    if (S.k !== k) { S.k = k; const b = w.querySelector('b'), n = F.isle(k).replace(/^The /, ''); b.textContent = n; b.style.setProperty('--n', n.length); /* room for the longest name */ S.a = null; } if (S.m !== m) { S.m = m; w.querySelector('span').textContent = m; } if (S.turn !== turn) { S.turn = turn; w.firstChild.style.transform = `rotate(${turn}deg)`; }
    const a = !!P.auto; if (S.a !== a) { S.a = a; const b = w.lastChild; b.setAttribute('aria-pressed', a); b.setAttribute('aria-label', `${a ? this.ui.L.heading : this.ui.L.autopilot}${this.ui.colon}${this.ui.the(k)}`); }
  }
  /** the autopilot: the same button takes the helm and gives it back */
  auto() { const A = this.app, F = A.flight, P = A.player; if (P.auto) { A.audio.play('tap'); P.autopilot(null); A.unwish(); A.autoChip(); } else if (F.mail.load) { A.audio.play('tap'); F.goPoint({ at: F.mail.target, alt: 6.5, near: 6 }); } else A.goTo(A.nextKey()); }
  /** the arrow of the line says what the old compass said */
  compass() { /* see way() */ }
  // ---------- what comes with an activity ----------
  score() { /* the figures of the free flight fill the logbook, not the sky */ }
  purse() { /* the glimmers are counted at the boatyard */ }
  pop(text, o = {}) { if (/ ×\d/.test(text)) return; this.ui.pop(text, o); }
  timer(s, o = {}) { this.ui.timer(s, o); }
  countdown(n) { return this.ui.countdown(n); }
  medal(o) { return this.ui.medal(o); }
  /** what is left of the boost: around the button on a touch screen, else a small ring that is only there while it fills again */
  gauge(k, burn) {
    this.way(); if (Math.abs(k - (this._g ?? -1)) > 0.004) { this._g = k; this.$('.fl-boost').style.setProperty('--g', k.toFixed(3)); if (this._on > 1 && !this.app.touch) this.ui.gauge('boost', k, { label: this.t('boost') }); } if (this._b !== !!burn) this.$('.fl-boost').classList.toggle('burn', this._b = !!burn);
  }
  /** a card that never stops the flight: { title, text, st, img } */
  note(o) { this.el.querySelectorAll('.fl-note').forEach(n => n.remove()); const d = document.createElement('div'); d.className = 'fl-note' + (o.img ? ' pic' : ''); d.setAttribute('role', 'status'); d.innerHTML = `${o.img ? `<img alt="" src="${o.img}">` : ''}<h4>${rich(o.title)}</h4>${o.text ? `<p>${rich(o.text)}</p>` : ''}${o.st ? `<span class="st ${o.st}">${esc(UI[this.app.lang]['st_' + o.st])}</span>` : ''}`; const off = () => { d.classList.add('out'); setTimeout(() => d.remove(), 300); }; d.onclick = off; this.el.append(d); setTimeout(off, o.ms || 4200 + (o.text || '').length * 44); }
  get busy() { return !!this.el.querySelector('.fl-note:not(.pic):not(.out)'); }
  /** the frame of a photograph closes as k goes from 0 to 1 */
  frame(k, label) { const e = this.$('.fl-view'); e.hidden = k == null; if (k == null) return; e.style.setProperty('--k', k.toFixed(3)); if (e.lastChild.textContent !== label) e.lastChild.textContent = label; }
  flash() { if (this.app.reduced) return; const d = document.createElement('div'); d.className = 'fl-flash'; this.el.append(d); setTimeout(() => d.remove(), 520); }
  shed() { this.el.querySelectorAll('.fl-note').forEach(n => n.remove()); }
}
