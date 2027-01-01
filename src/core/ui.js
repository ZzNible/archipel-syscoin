// The interface: its frame, the pointer and the keyboard, the cards, the words explained in place, the names in flight. What is said and asked lives in ui_lesson.js, the labels of the scene in ui_tags.js, menus, map, notebook and arcade parts in the other ui_*.js.
import * as THREE from 'three';
import { UI } from '../content/ui.js';
import * as CX from '../content/codex.js';
import { installArt, icon, medallion } from './ui_art.js';
import { esc, rich } from './ui_text.js';
import { uniforms } from './env.js';
import { Lesson, state } from './ui_lesson.js';
import { Tower } from './ui_tower.js';
import { Tags } from './ui_tags.js';
import { Menus } from './ui_menu.js';
import { Book } from './ui_book.js';
import { Chart } from './ui_chart.js';
import { Play } from './ui_play.js';
import { Defi } from './ui_defi.js';
import { Board } from './ui_board.js';
import { Field } from './ui_field.js';
import { Express } from './ui_express.js';
import { Voice } from './ui_voice.js';
import { Plan } from './ui_plan.js';
import { WORDS } from './ui_words.js';
import { fit } from '../start/words.js';
export { rich };
const CODEX = CX.CODEX;
/** what the keyboard can reach in a card */
const REACH = 'button:not([disabled]),a[href],input,textarea';
const later = (f, ms) => setTimeout(f, ms), TEXT = Object.fromEntries(Object.keys(UI).map(l => [l, { ...WORDS[l], ...UI[l] }]));
/** names of keys, drawn as key caps in the flying lesson */
const KEYS = /ZQSD|WASD|Flèches|Arrow keys|Espace|Space|Maj|Shift|Entrée|Enter|[←→↑↓]/g, cap = (k, c = '') => `<kbd class="${c}">${k}</kbd>`;
const capOf = m => /ZQSD|WASD/.test(m) ? [...m].map(c => cap(c)).join('') : /^(Fl|Arr)/.test(m) ? [...'↑↓←→'].map(c => cap(c)).join('') : cap(m, m.length > 1 ? 'word' : '');

export class Interface {
  constructor(app) {
    installArt(); this.app = app; this.el = document.getElementById('ui'); this.tagsEl = document.getElementById('tags'); this.tags = new Set(); this.marks = []; this.v = new THREE.Vector3(); this.dlg = null; this.lines = []; this.frame = 0;
    this.marksEl = document.createElement('div'); this.marksEl.id = 'marks'; this.el.before(this.marksEl);
    this.el.innerHTML = `<div class="bars t"></div><div class="bars b"></div><div id="veil"></div><div id="shade"></div>
      <div id="top" hidden><button class="ic" data-a="menu"></button><button class="ic" data-a="map"></button></div>
      <button id="tower" class="tw" hidden></button><button id="stat" hidden></button><div id="goal"><div id="obj" role="status" hidden></div><div id="meters"></div></div><div id="side"></div><div id="arc"></div><div id="acts" class="acts"></div><div id="toast" role="status" aria-live="polite"></div><div id="flyhelp" hidden></div><div id="focus" hidden><i></i>${icon('tap')}</div><div id="stick" hidden><b></b></div><div id="live" class="sr" aria-live="polite"></div>`;
    const $ = s => this.el.querySelector(s); this.$ = $; this.goal = $('#goal'); this.initSettings();
    this.el.addEventListener('click', e => this.click(e)); addEventListener('keydown', e => this.key(e), true);
    addEventListener('pointerdown', e => { if (this.popEl && !e.target.closest?.('#pop,[data-term],[data-state],#stat')) this.popover(null); this.free = e.target.tagName === 'CANVAS' && !this.app.input?.active ? { x: e.clientX, y: e.clientY, t: performance.now() } : null; });
    addEventListener('click', e => { const f = this.free; this.free = null; if (f && e.target.tagName === 'CANVAS' && Math.hypot(e.clientX - f.x, e.clientY - f.y) < 12 && performance.now() - f.t < 600) this.advance(); });
    this.el.addEventListener('pointerover', e => { if (e.pointerType !== 'mouse') return; const b = e.target.closest?.('button:not([disabled]),a[href]'); if (b && b !== this._over) this.app.audio?.play('hover'); this._over = b; });
    // the pilot and the flight help are written as plain words by the game: icons and key caps are added here
    new MutationObserver(() => this.dressSide()).observe($('#side'), { childList: true, subtree: true, characterData: true }); new MutationObserver(() => this.dressHelp()).observe($('#flyhelp'), { childList: true, characterData: true, subtree: true });
    document.fonts?.ready?.then?.(() => this.stale());
  }
  get L() { return TEXT[this.app.lang]; }
  /** French puts a space before the colon, English does not */
  get colon() { return this.app.lang === 'fr' ? '\u00a0: ' : ': '; }
  get calm() { return !!(this.app.reduced || this.app.test); }
  name(k) { return this.app.levels[k]?.text[this.app.lang]._name || k; }
  /** the same name inside a sentence: "Rallume la Forge", "Relight the Forge" */
  the(k) { return this.name(k).replace(/^(?:La |Le |Les |L’|The )/, m => m.toLowerCase()); }
  // ---------- pointer and keyboard ----------
  click(e) {
    const t = e.target.closest('[data-term]'); if (t) { e.stopPropagation(); this.popover(t.dataset.term, t); return; }
    const b = e.target.closest('button'), a = e.target.closest('[data-a]')?.dataset.a; if (b && b.dataset.snd !== '') this.app.audio?.play(b.dataset.snd || 'tap');
    if (a === 'map') this.map(); if (a === 'codex') this.codex(); if (a === 'menu') this.pause(); if (a === 'lang') this.swapLang(); if (a === 'sound') this.app.toggleSound(); if (a === 'log') this.log(); if (a === 'full') this.app.express.full();
    if (this.popEl && !e.target.closest('#pop,#stat,[data-state]')) this.popover(null);
    if (e.detail && b && b === document.activeElement && b.closest('#top,#side,#acts,#goal,#stat,#tower,#arc,#xs')) b.blur(); // after a click, Space and the arrows go back to the boat
  }
  /** runs before the game reads the keyboard; what is used here goes no further */
  key(e) {
    if (e.ctrlKey || e.metaKey || e.altKey) return; const A = this.app, k = e.key, low = k.toLowerCase(), field = e.target.matches?.('input,textarea'), card = this.$('#card'), eat = () => { e.preventDefault(); e.stopImmediatePropagation(); };
    if (k === 'Escape') { eat(); if (e.repeat) return; if (this.popEl) this.popover(null); else if (card) { const x = card.querySelector('[data-close],[data-back],[data-esc]'); if (x) x.click(); } else if (A.flight?.panel?.yard) A.flight.panel.closeYard?.(); else if (['level', 'fly', 'cut', 'play'].includes(A.mode) && !this.el.classList.contains('cine')) this.pause(); return; }
    const scope = card || this.$('#title:not(.off)'); if (field && !(k === 'ArrowDown' && e.target.type === 'search')) return;
    if (scope && /^Arrow/.test(k) && this.steer(scope, k)) { eat(); return; }
    if (scope && (k === 'ArrowDown' || k === 'ArrowUp')) { const F = [...scope.querySelectorAll(REACH)].filter(x => x.offsetParent), i = F.indexOf(document.activeElement), n = i < 0 ? 0 : (i + (k === 'ArrowDown' ? 1 : -1) + F.length) % F.length; F[n]?.focus(); A.audio?.play('hover'); eat(); return; }
    if (card && /^[1-4]$/.test(k)) { const q = card.querySelector(`.quiz button:nth-child(${k}):not([disabled])`); if (q) { eat(); q.click(); return; } }
    if (e.repeat || card || A.flight?.panel?.yard || !['fly', 'level'].includes(A.mode)) return; if (low === 'm' && !A.embed && !A.express.on) { eat(); this.map(); } else if (low === 'k' || low === 'c' && A.mode === 'level') { eat(); this.codex(); } else if (low === 'l' && A.mode === 'level') { eat(); this.log(); }
  }
  /** the arrows go to the nearest button on that side: the board of medals is walked through like a shelf */
  steer(scope, k) {
    const at = document.activeElement, F = [...scope.querySelectorAll(REACH)].filter(x => x.offsetParent && x !== at); if (!scope.contains(at) || at === scope) return false; const v = k === 'ArrowUp' || k === 'ArrowDown', s = k === 'ArrowDown' || k === 'ArrowRight' ? 1 : -1, a = at.getBoundingClientRect(); let best = null, low = 1e9;
    for (const x of F) { const b = x.getBoundingClientRect(), far = v ? (s > 0 ? b.top - a.bottom : a.top - b.bottom) : s > 0 ? b.left - a.right : a.left - b.right; if (far < -6) continue; const off = v ? Math.max(0, b.left - a.right, a.left - b.right) * 2 + Math.abs(b.left - a.left) * 0.2 : Math.max(0, b.top - a.bottom, a.top - b.bottom) * 4 + Math.abs(b.top + b.height / 2 - a.top - a.height / 2) * 0.3, d = Math.max(0, far) + off; if (d < low) { low = d; best = x; } }
    if (!best) return false; best.focus(); this.app.audio?.play('hover'); return true;
  }
  // ---------- layout ----------
  /** sizes that the style sheet needs are measured again: after a line of dialogue, a rotation, another size of text */
  measure() { this.stale(); this._walls = null; fit(this.$('#title .hn')); this.layMessages(); const m = this.$('#card'); if (m?.again && m.wide !== innerWidth > 760) m.again(); /* a map is drawn for one direction of the screen */ if (this._iw !== innerWidth && !this.$('#obj').hidden) this.fitGoal(); this._iw = innerWidth; this.fitCard(); const d = this.$('#dlg'), q = d?.querySelector('p'), h = d ? d.offsetHeight + 14 : 0; if (d) d.classList.toggle('one', q.offsetHeight < 1.9 * parseFloat(getComputedStyle(q).lineHeight)); /* a single line: the two round buttons stand side by side */ this.dh = h; this.el.style.setProperty('--dh', h + 'px'); this.$('#acts').classList.toggle('up', !!d); }
  /** share of the screen hidden by the caption: the camera frames the scene above it */
  viewShift() { return Math.min(0.2, (this.dh || 0) / innerHeight * 0.46); }
  /** what the interface leaves free for the lesson, in pixels: under the instruction and its gauges, above the caption or the buttons */
  area() { const g = this.goal.getBoundingClientRect(), h = innerHeight, top = e => e ? e.getBoundingClientRect().top - 10 : h, a = this.$('#acts'); return { left: 0, right: innerWidth, top: Math.max(66, g.bottom + 10), bottom: Math.min(top(this.$('#dlg')), top(a.children.length ? a : null)) }; }
  /** white by day, deep blue by night, like the light of the world. Two thresholds, so that it never hesitates at dusk. On a slow device the glass is not frosted (data-q) */
  dusk() { const H = document.documentElement, q = this.app.quality; if (q && q !== H.dataset.q) H.dataset.q = q; const n = uniforms.uNight.value, on = this.dark ? n > 0.36 : n > 0.5; if (on === this.dark || this.app.first?.leaving === false) return; /* the first screen keeps the colours of its picture */ this.dark = on; H.classList.toggle('night', on); document.querySelector('meta[name=theme-color]')?.setAttribute('content', on ? '#0b1a38' : '#bcd8f2'); }
  /** on a phone, the side chips move up to leave room for the action buttons */
  room() { const w = this.$('#acts'); this.el.style.setProperty('--ah', (w.children.length ? w.offsetHeight + 28 : 0) + 'px'); }
  /** another language restarts the island: ask first, in the language that was asked for */
  swapLang() { const A = this.app, l = A.lang === 'fr' ? 'en' : 'fr', now = performance.now(); if (A.mode === 'level' && (A.ctx?.live || A.ctx?.time > 15) && !(now - this._ask < 9000)) { this._ask = now; this.toast(UI[l].langSure); return false; } this._ask = undefined; A.setLang(l); return true; }
  /** drops the short-lived messages (the language has just changed); a card that knows how is written again */
  shed() { this.sky(null); this.$('#toast').innerHTML = ''; this.$('#shard')?.remove(); this.$('#chap')?.remove(); this.popover(null); this.$('#card')?.relang?.(); }
  /** the round buttons: the menu, and the map in flight. Inside another page, the way out to the whole game sits beside them */
  refresh() {
    const L = this.L, A = this.app, cur = A.level?.id; for (const [a, t] of [['menu', L.menu], ['map', L.map]]) { const b = this.$(`#top [data-a=${a}]`); b.setAttribute('aria-label', t); b.dataset.tip = t; b.innerHTML = icon(a); }
    document.body.style.setProperty('--isle', `var(--c-${cur || 'sea'},#1f6bff)`); if (A.embed) { this.$('#top .fg')?.remove(); this.$('#top [data-a=menu]').insertAdjacentHTML('afterend', `${this.fullLink(cur, 'fg')}<span>${L.fullGame}</span>${icon('out')}</a>`); } this.keepSettings(); this.xpDress(); A.audio?.scene?.(cur || 'sea', A.env?.target ?? 0);
  }
  show(id, v) { this.$('#' + id).hidden = !v; }
  /** "Space to speed up": the names of the keys become key caps, and a second sentence (.more) gets its own line */
  dressHelp() {
    const h = this.$('#flyhelp'), A = this.app, more = h.querySelector('.more'); if (h.querySelector('.fh') || !h.textContent) return; const add = more ? more.textContent : ''; more?.remove(); const t = h.textContent, used = A.input?.used, caps = s => used === 'pad' ? esc(s).replace(/\b[ABXY]\b/g, m => cap(m)) : A.touch && used !== 'keys' ? esc(s) : esc(s).replace(KEYS, capOf);
    h.innerHTML = `<span class="fh">${icon(A.touch && used !== 'keys' ? 'drag' : 'helm')}<span>${caps(t)}${add ? `<small>${caps(add)}</small>` : ''}</span></span>`;
  }
  clearLevel() { this.most = 0; this.$('#count')?.remove(); this.messages(); this.hush(); this._seen = null; this.objective(null); this.$('#obj').hidden = true; this.status(null); this.floor(null); this.beside(false); this.$('#meters').innerHTML = ''; this.actions(null); this.side(null); this.closeCard(); this.focusAt(null); for (const t of [...this.tags]) t.remove(); this.cine(false); }
  cine(v) { this.el.classList.toggle('cine', v); }
  /** hides a jump of the camera: dark for an instant, then the picture comes back */
  blink() { const v = this.$('#veil'); if (v.classList.contains('on')) return; v.style.transition = 'none'; v.classList.add('on'); void v.offsetWidth; v.style.transition = ''; requestAnimationFrame(() => requestAnimationFrame(() => v.classList.remove('on'))); }
  veil(v) { this.$('#veil').classList.toggle('on', v); }
  /** a page of the book is turned: mist comes, run() changes the picture behind it, the mist goes. Resolves as soon as the new picture is there */
  mist(run) { const v = this.$('#veil'); if (this.app.test) { run(); return Promise.resolve(); } v.classList.add('on'); return new Promise(ok => setTimeout(() => { run(); ok(); requestAnimationFrame(() => requestAnimationFrame(() => v.classList.remove('on'))); }, 520)); }
  // ---------- cards ----------
  /** a card taller than the screen keeps its buttons in view */
  fitCard() {
    const c = this.$('#card'), s = c?.firstChild, r = c?.querySelector('.scr'); if (s) c.classList.toggle('long', s.scrollHeight > s.clientHeight + 3);
    if (r) (r.onscroll = () => r.classList.toggle('more', r.scrollTop + r.clientHeight < r.scrollHeight - 14))(); // something waits under the fold: a small arrow says so
  }
  /** the part of the screen that the question of an island, or the card that ends it, leaves to the scene: left, right, top, bottom (0 to 1), and the size of the scene there. The camera moves the picture into it */
  get clearing() {
    const e = this.$('#card.low,#chap'), w = innerWidth, h = innerHeight, k = w * 1e4 + h; if (!e) return null; if (this._ce === e && this._ck === k) return this._cr; this._ce = e; this._ck = k; this._cr = null;
    const s = e.firstElementChild, l = s.offsetLeft / w, r = l + s.offsetWidth / w, t = s.offsetTop / h; if (e.id === 'chap') return this._cr = w > h ? [0.55, 0.98, 0, 1, 1] : [0, 1, 0.07, Math.max(t, 0.42), 1];
    const box = r < 0.62 ? [r, 1, 0.1, 0.96] : l > 0.38 ? [0, l, 0.1, 0.96] : t > 0.2 ? [0, 1, 0.075, t] : null; if (box) box.push(Math.max(0.4, Math.min(1, (box[1] - box[0]) / 0.92, (box[3] - box[2]) / 0.6))); return this._cr = box;
  }
  /** opens a card. pause: the island waits while it is open. back: what the round arrow does. cls 'low': at the bottom of the screen, where the question of the island was asked, instead of the middle */
  card(html, { wide = false, close = true, pause = false, cls = '', back = null } = {}) {
    this.app.ctx?.onCard?.();
    const at = document.activeElement, prev = this.$('#card'), keep = prev ? this._back : at?.matches?.(':focus-visible') && !at.closest('#card') ? at : null; this.closeCard(!!prev); this._back = keep; const c = document.createElement('div'); c.id = 'card'; c.className = `card ${prev ? 'swap' : ''} ${cls}`; if (pause) c.dataset.pause = 1;
    c.innerHTML = `<div class="sheet ${wide ? 'wide' : ''}" role="dialog" aria-modal="true">${close ? `<button class="x" data-close data-snd="close" aria-label="${this.L.close}">${icon('x')}</button>` : ''}${back ? `<button class="x bk" data-back data-snd="page" aria-label="${this.L.backTitle}">${icon('back')}</button>` : ''}${html}</div>`;
    if (close) c.addEventListener('click', e => { if (e.target === c || e.target.closest('[data-close]')) { e.stopPropagation(); if (e.target.closest('[data-close]')) this.app.audio?.play('close'); this.closeCard(); } }); if (back) c.querySelector('[data-back]').onclick = back; const h = c.querySelector('h2'); if (h) { h.id ||= 'card-h'; c.firstChild.setAttribute('aria-labelledby', h.id); }
    c.addEventListener('scroll', () => { if (this.popEl) this.popover(null); }, { passive: true, capture: true }); c.addEventListener('keydown', e => { if (e.target.matches('input,textarea')) e.stopPropagation(); /* the game does not read what is typed here */ if (e.key !== 'Tab') return; const F = [...c.querySelectorAll(REACH)].filter(x => x.offsetParent), i = F.indexOf(document.activeElement); if (!F.length) return; if (i < 0 || (e.shiftKey ? i === 0 : i === F.length - 1)) { e.preventDefault(); F[e.shiftKey ? F.length - 1 : 0].focus(); } });
    this.el.append(c); this.fitCard(); this.fade(c.querySelector('.fams')); if (!this.app.touch) (c.querySelector('[data-af],[autofocus],.nx') || c.querySelector('.foot .btn') || c.querySelector('button'))?.focus({ preventScroll: true }); if (!prev) this.app.audio?.play(cls.includes('quiet') ? '' : 'open'); return c;
  }
  closeCard(swap) { const c = this.$('#card'); if (!c) return; this.popover(null); if (swap || this.calm) c.remove(); else { c.id = ''; c.classList.add('bye'); c.inert = true; later(() => c.remove(), 200); } const b = this._back; this._back = null; if (b?.isConnected) b.focus({ preventScroll: true }); if (this.app.mode === 'level') this.app.hold?.(); /* also when another card takes its place: the next step back then comes back here */ }
  /** a row of tabs wider than the screen fades out on the side where more is waiting, and brings the chosen tab to its middle */
  fade(row) {
    if (!row) return; const edge = () => { row.classList.toggle('mL', row.scrollLeft > 4); row.classList.toggle('mR', row.scrollLeft < row.scrollWidth - row.clientWidth - 4); }, to = (b, soft) => { if (b) row.scrollTo({ left: b.offsetLeft - row.offsetLeft - (row.clientWidth - b.offsetWidth) / 2, behavior: soft && !this.calm ? 'smooth' : 'auto' }); };
    row.addEventListener('scroll', edge, { passive: true }); row.addEventListener('click', e => to(e.target.closest('button'), true)); to(row.querySelector('.on,[aria-pressed=true]')); edge();
  }
  /** a few sparks around an element of the interface */
  sparkle(el, n = 14) { if (this.calm) return; const r = el.getBoundingClientRect(), w = document.createElement('div'); w.className = 'sparks'; w.style.left = r.left + r.width / 2 + 'px'; w.style.top = r.top + r.height / 2 + 'px'; for (let i = 0; i < n; i++) { const a = i / n * 6.283 + Math.random() * 0.5, d = 0.6 + Math.random() * 0.7; w.innerHTML += `<i style="--x:${(Math.cos(a) * (r.width * 0.5 + 34) * d).toFixed(0)}px;--y:${(Math.sin(a) * (r.height * 0.5 + 40) * d).toFixed(0)}px;--d:${(Math.random() * 90).toFixed(0)}ms"></i>`; } this.el.append(w); later(() => w.remove(), 900); }
  /** a word of the glossary, explained next to it */
  popover(id, at) {
    this.popEl?.remove(); this.popEl = null; if (!id) return; const e = CODEX[id]; if (!e) return; const T = e[this.app.lang] || e.fr, d = document.createElement('div'); d.id = 'pop'; d.setAttribute('role', 'dialog'); this.read(id);
    d.innerHTML = `<b>${esc(T.t)}</b><p>${rich(T.d).replace(/<button class="term"[^>]*>(.*?)<\/button>/g, '$1')}</p><footer>${state(e.status, this.L['s_' + e.status])}${this.app.mode !== 'cut' ? `<button data-open>${this.L.openBook}${icon('chev')}</button>` : ''}</footer>`; this.app.audio?.play('page'); const o = d.querySelector('[data-open]'); if (o) o.onclick = ev => { ev.stopPropagation(); this.popover(null); this.codex(id); }; this.hang(d, at);
  }
  /** a small panel beside what it explains; for a word of the caption, above the whole caption, so that the sentence stays readable */
  hang(d, at) { this.el.append(d); const r = at.getBoundingClientRect(), q = at.closest('#dlg')?.getBoundingClientRect() || r, w = d.offsetWidth, h = d.offsetHeight, x = Math.max(12, Math.min(innerWidth - w - 12, r.left + r.width / 2 - w / 2)), up = q.top - h - 10 > 8; d.style.left = x + 'px'; d.style.top = Math.max(8, Math.min(innerHeight - h - 8, up ? q.top - h - 10 : r.bottom + 10)) + 'px'; d.classList.toggle('below', !up); this.popEl = d; }
  // ---------- world-anchored labels ----------
  /** sizes of the labels are kept, and measured again only when something changed */
  stale() { for (const T of this.tags) T.stale = true; for (const m of this.marks) m.bw = 0; }
  setMarks(list) { this.marks.forEach(m => m.e.remove()); this.marks = list.sort((a, b) => (b.cls === 'next') - (a.cls === 'next')).map(m => { const e = document.createElement('button'); e.className = 'mark ' + m.cls; e.innerHTML = `<i>${medallion(m.key)}<u></u></i><span>${esc(m.name)}</span><em></em>`; e.onclick = m.on; e.style.display = 'none'; this.marksEl.append(e); return { ...m, e, em: e.querySelector('em') }; }); }
  /** the thumb stick, drawn under the finger that steers the boat */
  stick({ input: I, mode }) { const s = this.$('#stick'), on = mode === 'fly' && !!I?.joy && I.ptr.down && I.ptr.type !== 'mouse'; if (s.hidden === on) s.hidden = !on; if (!on) return; const dx = I.ptr.x - I.joy.x, dy = I.ptr.y - I.joy.y, r = Math.hypot(dx, dy), k = r > 46 ? 46 / r : 1; s.style.transform = `translate(${I.joy.x}px,${I.joy.y}px)`; s.firstChild.style.transform = `translate(${(dx * k).toFixed(1)}px,${(dy * k).toFixed(1)}px)`; s.classList.toggle('fast', r > 121); }
  update(cam) {
    const F = ++this.frame, level = this.app.mode === 'level', w = innerWidth, h = innerHeight, v = this.v; if (F % 90 === 0) this.app.audio?.scene?.(this.app.level?.id || 'sea', this.app.env?.t ?? 0); if (F % 12 === 1) this.dusk(); this.stick(this.app); this.tickPlay?.(); if (level && F % 9 === 0) this.gesture(); if (level && F % 30 === 0) this.offer(performance.now());
    this.layTags(cam);
    const P = this.app.player.pos, put = []; if (this.app.mode !== 'fly') { for (const m of this.marks) if (!m.off) { m.off = true; m.e.style.display = 'none'; } return; }
    if (this.frame % 20 === 1 || this._hh !== h) { this._hh = h; const q = this.$('#quest')?.getBoundingClientRect(); this._qr = q && (h < 480 || w > 720) ? [q] : []; this.el.style.setProperty('--qb', (q && q.top < h / 2 ? q.bottom.toFixed(0) : 68) + 'px'); } const Q = this._qr; // on a phone held sideways, no name slides under the quest
    const hide = m => { if (!m.off) { m.off = true; m.e.style.display = 'none'; } };
    for (const m of this.marks) { // the next island comes first in the list: the other names give way to it
      const nx = m.cls === 'next', d = v.copy(m.pos).distanceTo(P); v.applyMatrix4(cam.matrixWorldInverse); const back = v.z > -0.1, right = v.x > 0; v.applyMatrix4(cam.projectionMatrix);
      let x = (v.x * 0.5 + 0.5) * w, y = (0.5 - v.y * 0.5) * h; const seen = !back && x > 10 && x < w - 10; if (d <= 30 || (!nx && (!seen || d > 300))) { hide(m); continue; }
      if (!seen) { x = right ? w : 0; y = h * 0.5; } if (m.off !== false) { m.off = false; m.e.style.display = ''; } const o = seen ? 0 : right ? 1 : -1; if (o !== m.o) { m.o = o; m.e.classList.toggle('off', !!o); m.e.classList.toggle('left', o < 0); m.bw = 0; } if (!m.bw) { m.bw = m.e.offsetWidth; m.bh = m.e.offsetHeight; }
      const hw = Math.max(46, m.bw / 2 + 8); x = Math.max(hw, Math.min(w - hw, x)); y = Math.max(150, Math.min(h - 150, y)); for (const q of Q) if (x - hw < q.right && x + hw > q.left) y = Math.max(y, q.bottom + m.bh + 4); if (put.some(b => Math.abs(b.x - x) < b.hw + hw - 10 && Math.abs(b.y - y) < 74)) { hide(m); continue; } put.push({ x, y, hw });
      const t = Math.round(d) + ' m'; if (t !== m.t) m.em.textContent = m.t = t; m.e.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,-100%)`; m.e.style.opacity = nx ? 1 : Math.max(0.66, 1.1 - d / 420).toFixed(2);
    }
  }
}
for (const part of [Lesson, Tower, Tags, Menus, Book, Chart, Play, Defi, Board, Field, Express, Voice, Plan]) Object.defineProperties(Interface.prototype, Object.getOwnPropertyDescriptors(part));
