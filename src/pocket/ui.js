// What is written on the screen of a small game: a line, a large number, a few buttons, five beads. Two languages.
import { sound } from './sound.js';
const el = (t, c, p, h) => { const e = document.createElement(t); if (c) e.className = c; if (h != null) e.innerHTML = h; p?.append(e); return e; };
const get = k => { try { return localStorage.getItem(k); } catch { return null; } }, put = (k, v) => { try { localStorage.setItem(k, v); } catch { /* private window */ } };
/** the address without what somebody sent, once it has been used */
export const plain = () => { try { history.replaceState(null, '', location.pathname + location.search); } catch { /* inside a frame that forbids it */ } };
/** how many days in a row, today included */
export const streak = (key, day) => { const s = store.json(key, { d: 0, n: 0 }); if (s.d !== day) { s.n = s.d === day - 1 ? s.n + 1 : 1; s.d = day; store.save(key, s); } return s.n; };
export const store = { get, put, json: (k, d) => { try { return JSON.parse(get(k)) ?? d; } catch { return d; } }, save: (k, v) => put(k, JSON.stringify(v)) };
const ICON = { on: '<path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z"/><path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.6 7.6 0 0 1 0 11" fill="none" stroke-width="2" stroke-linecap="round"/>', off: '<path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z"/><path d="m16 9.5 5 5m0-5-5 5" fill="none" stroke-width="2" stroke-linecap="round"/>', help: '<path d="M9.2 9.3a2.9 2.9 0 1 1 4.3 2.6c-1 .6-1.5 1.1-1.5 2.2" fill="none" stroke-width="2" stroke-linecap="round"/><circle cx="12" cy="17.6" r="1.25" stroke="none"/>', x: '<path d="m6.5 6.5 11 11m0-11-11 11" fill="none" stroke-width="2" stroke-linecap="round"/>' };
/** what the page says about itself in its head */
export const meta = n => document.querySelector(`meta[name=${n}]`)?.content;
const svg = k => `<svg viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" stroke-width="0" aria-hidden="true">${ICON[k].replace(/fill="none" stroke-width/g, 'fill="none" style="stroke-width:2" stroke-width')}</svg>`;

export class Ui {
  constructor(text) {
    const saved = get('pocket.lang') || new URLSearchParams(location.search).get('lang'); this.text = text; this.lang = saved === 'fr' || saved === 'en' ? saved : /^fr/i.test(navigator.language || '') ? 'fr' : 'en'; document.documentElement.lang = this.lang;
    const r = this.root = el('div', 'p-ui', document.body), t = el('header', 'p-top', r); this.name = el('h1', '', t); this.beads = el('div', 'p-beads', t); this.beads.setAttribute('role', 'img');
    const b = el('div', 'p-low', r); this.num = el('div', 'p-num', b); this.num.setAttribute('aria-live', 'polite'); this.line = el('p', 'p-line', b); this.line.setAttribute('aria-live', 'polite'); this.more = el('p', 'p-more', b); this.acts = el('div', 'p-acts', b);
    const c = el('div', 'p-side', r); this.tongue = this.icon(c, '', () => this.speak(this.lang === 'fr' ? 'en' : 'fr')); this.tongue.classList.add('p-txt'); this.ear = this.icon(c, '', () => { sound.set(!sound.on); this.marks(); }); this.ask = this.icon(c, svg('help'), () => this.about()); this.marks();
  }
  t(k, o = {}) { const s = this.text[this.lang][k] ?? this.text.en[k] ?? k; return s.replace(/\{(\w+)\}/g, (m, n) => o[n] ?? m).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>'); }
  icon(p, h, f) { const b = el('button', 'p-ic', p, h); b.type = 'button'; b.onclick = e => { e.stopPropagation(); f(); }; return b; }
  marks() { this.ear.innerHTML = svg(sound.on ? 'on' : 'off'); this.ear.setAttribute('aria-label', this.t(sound.on ? 'mute' : 'unmute')); this.tongue.textContent = this.lang === 'fr' ? 'EN' : 'FR'; this.tongue.setAttribute('aria-label', this.lang === 'fr' ? 'Play in English' : 'Jouer en français'); this.ask.setAttribute('aria-label', this.t('about')); this.name.textContent = this.t('_title'); document.title = `${this.t('_title')} · ${this.t('_game')}`; }
  speak(l) { this.lang = l; put('pocket.lang', l); document.documentElement.lang = l; this.marks(); this._again?.(); if (this.card) { this.about(); this.about(); } }
  /** what is on screen now; said again when the language changes. o: { num, line, more, acts: [[key, function, main?]] } */
  show(o = {}) { this._o = { ...o }; const paint = () => { const o = this._o, s = v => typeof v === 'function' ? v() : v ? Array.isArray(v) ? this.t(...v) : this.t(v) : ''; this.line.innerHTML = s(o.line); this.more.innerHTML = s(o.more); if (o.num !== undefined) this.num.innerHTML = o.num === '' ? '' : o.num; this.acts.textContent = ''; for (const [k, f, main] of o.acts || []) { const b = el('button', 'p-b' + (main ? ' p-main' : ''), this.acts, this.t(k)); b.type = 'button'; b.onclick = () => { sound.wake(); f(b); }; } for (const e of [this.line, this.more, this.acts, this.num]) e.hidden = !e.innerHTML; }; this._again = paint; paint(); }
  number(h) { this.num.hidden = !h; this.num.innerHTML = h; if (this._o) this._o.num = h; }
  /** the row of beads. L: a list of { k: 'on' | 'off' | 'now', t: text } */
  row(L, said = '') { this.beads.innerHTML = L.map(b => `<i class="${b.k}">${b.t || ''}</i>`).join(''); this.beads.setAttribute('aria-label', said); }
  toast(k, o) { this._t?.remove(); const e = this._t = el('div', 'p-toast', this.root, this.t(k, o)); e.setAttribute('role', 'status'); setTimeout(() => e.remove(), 2600); }
  /** what stands behind a card cannot be reached, neither with the keys nor with a screen reader */
  behind() { this.root.inert = !!(this.card || this.shut); }
  /** a picture or a film in front of everything, a few words under it, and what one can do with it */
  show_(node, note, acts) { this.shut?.(); const c = el('div', 'p-card p-show', document.body); c.setAttribute('role', 'dialog'); c.setAttribute('aria-modal', 'true'); c.append(node); if (note) el('p', '', c, this.t(note)); const a = el('div', 'p-acts', c), shut = this.shut = () => { c.remove(); this.shut = null; this.behind(); removeEventListener('keydown', esc); }, esc = e => { if (e.key === 'Escape') acts.at(-1)[1](shut); /* the way back: its last button */ }; addEventListener('keydown', esc); for (const [k, f, main] of acts) { const b = el('button', 'p-b' + (main ? ' p-main' : ''), a, this.t(k)); b.type = 'button'; b.onclick = () => f(shut); } this.behind(); a.firstChild?.focus({ preventScroll: true }); }
  about() { if (this.card) { this.card.remove(); this.card = null; this.behind(); removeEventListener('keydown', this.esc); this.ask.focus({ preventScroll: true }); return; } const c = this.card = el('div', 'p-card', document.body), b = el('div', 'p-in', c); c.setAttribute('role', 'dialog'); c.setAttribute('aria-modal', 'true'); const x = this.icon(b, svg('x'), () => this.about()); x.classList.add('p-x'); x.setAttribute('aria-label', this.t('close')); el('div', 'p-tx', b, this.t('_about').split('|').map((s, i) => i ? `<p>${s}</p>` : `<h2>${s}</h2>`).join('')); const a = el('a', 'p-b p-main', b, this.t('door')); a.href = meta('door') || '../../'; if (this.other && !meta('preview')) { const o = el('a', 'p-other', b, this.t('next')); o.href = this.other; } c.onclick = e => { if (e.target === c) this.about(); }; addEventListener('keydown', this.esc = e => { if (e.key === 'Escape') this.about(); }); this.behind(); x.focus(); }
}
