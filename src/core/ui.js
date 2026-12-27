// The interface: dialogue, objective, messages, labels glued to the 3D scene and cards. Menus, map, codex and arcade parts live in ui_*.js.
import * as THREE from 'three';
import { UI } from '../content/ui.js';
import * as CX from '../content/codex.js';
import { installArt, icon, medallion, lantern, portrait, roleOf } from './ui_art.js';
import { esc, rich, plain, fill } from './ui_text.js';
import { Menus } from './ui_menu.js';
import { Book } from './ui_book.js';
import { Chart } from './ui_chart.js';
import { Play } from './ui_play.js';
import { Defi } from './ui_defi.js';
import { Board } from './ui_board.js';
import { Field } from './ui_field.js';
import { Voice } from './ui_voice.js';
import { WORDS } from './ui_words.js';
export { rich };
const CODEX = CX.CODEX;
/** how many objectives each chapter gives, to show the way already covered: `steps` of the level, else this table */
const STEPS = { forge: 8, phares: 9, ancre: 7, fourches: 8, jumeaux: 9, genesis: 12, pali: 12, observatoire: 8 };
const GESTURE = h => !h ? 'flag' : h.wait ? 'eye' : h.drag || h.move ? 'drag' : h.hold ? 'hold' : h.dom ? 'pick' : 'tap';
/** what the keyboard can reach in a card */
const REACH = 'button:not([disabled]),a[href],input,textarea';
const later = (f, ms) => setTimeout(f, ms), TEXT = Object.fromEntries(Object.keys(UI).map(l => [l, { ...WORDS[l], ...UI[l] }]));
/** names of keys, drawn as key caps in the flying lesson */
const KEYS = /ZQSD|WASD|Flèches|Arrow keys|Espace|Space|Maj|Shift|Entrée|Enter|[←→↑↓]/g, cap = (k, c = '') => `<kbd class="${c}">${k}</kbd>`;
const capOf = m => /ZQSD|WASD/.test(m) ? [...m].map(c => cap(c)).join('') : /^(Fl|Arr)/.test(m) ? [...'↑↓←→'].map(c => cap(c)).join('') : cap(m, m.length > 1 ? 'lg' : '');

export class Interface {
  constructor(app) {
    installArt(); this.app = app; this.el = document.getElementById('ui'); this.tagsEl = document.getElementById('tags'); this.tags = new Set(); this.marks = []; this.v = new THREE.Vector3(); this.dlg = null; this.lines = []; this.frame = 0;
    this.marksEl = document.createElement('div'); this.marksEl.id = 'marks'; this.el.before(this.marksEl);
    this.el.innerHTML = `<div class="bars t"></div><div class="bars b"></div><div id="veil"></div><div id="shade"></div>
      <div id="top" hidden><button class="lanterns" data-a="map"></button><div class="tools"><button class="ic" data-a="map"></button><button class="ic" data-a="codex"></button><button class="ic" data-a="menu"></button></div></div>
      <div id="goal"><div id="obj" role="status" hidden></div><div id="meters"></div></div><button id="stat" hidden></button><div id="side"></div><div id="arc"></div><div id="acts" class="acts"></div><div id="toast" role="status" aria-live="polite"></div><div id="flyhelp" hidden></div><div id="focus" hidden><i></i></div><div id="stick" hidden><b></b></div><div id="live" class="sr" aria-live="polite"></div>`;
    const $ = s => this.el.querySelector(s); this.$ = $; this.goal = $('#goal'); this.initSettings();
    this.el.addEventListener('click', e => this.click(e)); addEventListener('keydown', e => this.key(e), true);
    addEventListener('pointerdown', e => { if (this.popEl && !e.target.closest?.('#pop,[data-term],#stat')) this.popover(null); this.free = e.target.tagName === 'CANVAS' && !this.app.input?.active ? { x: e.clientX, y: e.clientY, t: performance.now() } : null; });
    addEventListener('click', e => { const f = this.free; this.free = null; if (f && e.target.tagName === 'CANVAS' && Math.hypot(e.clientX - f.x, e.clientY - f.y) < 12 && performance.now() - f.t < 600) this.advance(); });
    this.el.addEventListener('pointerover', e => { if (e.pointerType !== 'mouse') return; const b = e.target.closest?.('button:not([disabled]),a[href]'); if (b && b !== this._over) this.app.audio?.play('hover'); this._over = b; });
    // the pilot and the flight help are written as plain words by the game: icons and key caps are added here
    new MutationObserver(() => this.dressSide()).observe($('#side'), { childList: true, subtree: true, characterData: true }); new MutationObserver(() => this.dressHelp()).observe($('#flyhelp'), { childList: true, characterData: true, subtree: true });
    this.place(); document.fonts?.ready?.then?.(() => this.stale());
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
    if (a === 'map') this.map(); if (a === 'codex') this.codex(); if (a === 'menu') this.pause(); if (a === 'lang') this.swapLang(); if (a === 'sound') this.app.toggleSound(); if (a === 'log') this.log();
    if (this.popEl && !e.target.closest('#pop,#stat')) this.popover(null);
    if (e.detail && b && b === document.activeElement && b.closest('#top,#side,#acts,#goal,#stat,#arc')) b.blur(); // after a click, Space and the arrows go back to the boat
  }
  /** runs before the game reads the keyboard; what is used here goes no further */
  key(e) {
    if (e.ctrlKey || e.metaKey || e.altKey) return; const A = this.app, k = e.key, low = k.toLowerCase(), field = e.target.matches?.('input,textarea'), card = this.$('#card'), eat = () => { e.preventDefault(); e.stopImmediatePropagation(); };
    if (k === 'Escape') { eat(); if (e.repeat) return; if (this.popEl) this.popover(null); else if (card) { const x = card.querySelector('[data-close],[data-back],[data-esc]'); if (x) x.click(); } else if (A.flight?.panel?.yard) A.flight.panel.closeYard?.(); else if (['level', 'fly', 'cut', 'play'].includes(A.mode) && !this.el.classList.contains('cine')) this.pause(); return; }
    const scope = card || this.$('#title:not(.off)'); if (field && !(k === 'ArrowDown' && e.target.type === 'search')) return;
    if (scope && /^Arrow/.test(k) && this.steer(scope, k)) { eat(); return; }
    if (scope && (k === 'ArrowDown' || k === 'ArrowUp')) { const F = [...scope.querySelectorAll(REACH)].filter(x => x.offsetParent), i = F.indexOf(document.activeElement), n = i < 0 ? 0 : (i + (k === 'ArrowDown' ? 1 : -1) + F.length) % F.length; F[n]?.focus(); A.audio?.play('hover'); eat(); return; }
    if (card && /^[1-4]$/.test(k)) { const q = card.querySelector(`.quiz button:nth-child(${k}):not([disabled])`); if (q) { eat(); q.click(); return; } }
    if (e.repeat || card || A.flight?.panel?.yard || !['fly', 'level'].includes(A.mode)) return; if (low === 'm' && !A.embed) { eat(); this.map(); } else if (low === 'k' || low === 'c' && A.mode === 'level') { eat(); this.codex(); } else if (low === 'l' && A.mode === 'level') { eat(); this.log(); }
  }
  /** the arrows go to the nearest button on that side: the board of medals is walked through like a shelf */
  steer(scope, k) {
    const at = document.activeElement, F = [...scope.querySelectorAll(REACH)].filter(x => x.offsetParent && x !== at); if (!scope.contains(at) || at === scope) return false; const v = k === 'ArrowUp' || k === 'ArrowDown', s = k === 'ArrowDown' || k === 'ArrowRight' ? 1 : -1, a = at.getBoundingClientRect(); let best = null, low = 1e9;
    for (const x of F) { const b = x.getBoundingClientRect(), far = v ? (s > 0 ? b.top - a.bottom : a.top - b.bottom) : s > 0 ? b.left - a.right : a.left - b.right; if (far < -6) continue; const off = v ? Math.max(0, b.left - a.right, a.left - b.right) * 2 + Math.abs(b.left - a.left) * 0.2 : Math.max(0, b.top - a.bottom, a.top - b.bottom) * 4 + Math.abs(b.top + b.height / 2 - a.top - a.height / 2) * 0.3, d = Math.max(0, far) + off; if (d < low) { low = d; best = x; } }
    if (!best) return false; best.focus(); this.app.audio?.play('hover'); return true;
  }
  /** a tap on the empty scene also turns the page */
  advance() { const d = this.$('#dlg'); if (!d || !this.dlg || this.$('#card') || performance.now() - this.dlg.at < 260) return; if (this.dlg.typing()) this.dlg.all(); else if (this.dlg.done) d.click(); }
  // ---------- layout ----------
  /** on an upright phone, the status badge sits under the objective (also after a rotation) */
  place() { const s = this.$('#stat'), narrow = innerWidth <= 720 && innerHeight > 480; if (narrow !== (s.parentNode === this.goal)) { if (narrow) this.goal.append(s); else this.goal.after(s); } }
  measure() { this.place(); this.stale(); this.layMessages(); const m = this.$('#card'); if (m?.again && m.wide !== innerWidth > 760) m.again(); /* a map is drawn for one direction of the screen */ const ot = this.$('#obj .ot'); if (ot && this._iw !== innerWidth) { this._iw = innerWidth; this.hug(ot); } this.fitCard(); const d = this.$('#dlg'), h = d ? d.offsetHeight + 14 : 0; this.dh = h; this.el.style.setProperty('--dh', h + 'px'); this.$('#acts').classList.toggle('up', !!d); }
  /** share of the screen hidden by the bottom panel: the camera frames the scene above it */
  viewShift() { return Math.min(0.2, (this.dh || 0) / innerHeight * 0.46); }
  /** on a phone, the side chips move up to leave room for the action buttons */
  room() { const w = this.$('#acts'); this.el.style.setProperty('--ah', (w.children.length ? w.offsetHeight + 28 : 0) + 'px'); }
  /** another language restarts the island: ask first, in the language that was asked for */
  swapLang() { const A = this.app, l = A.lang === 'fr' ? 'en' : 'fr', now = performance.now(); if (A.mode === 'level' && (A.ctx?.live || A.ctx?.time > 15) && !(now - this._ask < 9000)) { this._ask = now; this.toast(UI[l].langSure); return false; } this._ask = undefined; A.setLang(l); return true; }
  /** drops the short-lived messages (the language has just changed); a card that knows how is written again */
  shed() { this.$('#toast').innerHTML = ''; this.$('#shard')?.remove(); this.$('#chap')?.remove(); this.popover(null); this.$('#card')?.relang?.(); }
  refresh() {
    const L = this.L, A = this.app, P = A.progress; for (const [a, k, i] of [['map', L.map, 'map'], ['codex', L.codex, 'book'], ['menu', L.pause, 'menu']]) { const b = this.$(`.tools [data-a=${a}]`); b.setAttribute('aria-label', k); b.dataset.tip = k; b.innerHTML = icon(i); }
    const lan = this.$('.lanterns'), n = A.order.filter(k => P.stars[k]).length, cur = A.level?.id; lan.innerHTML = `<svg class="rope" viewBox="0 0 200 20" preserveAspectRatio="none" aria-hidden="true"><path d="M0 2Q100 22 200 2" fill="none"/></svg>` + A.order.map((k, i) => `<i style="--i:${i}" class="${cur === k ? 'cur' : ''}">${lantern(!!P.stars[k])}</i>`).join('') + `<b class="nb">${cur ? medallion(cur) : icon('map')}<span>${cur ? `${A.order.indexOf(cur) + 1}/${A.order.length}` : `${n}/${A.order.length}`}</span></b>`; lan.setAttribute('aria-label', `${L.map}${this.colon}${fill(L.islesOf, { n, t: A.order.length })}`);
    document.body.style.setProperty('--isle', `var(--c-${cur || 'sea'},#4b80ff)`); if (A.embed) { this.$('.fg')?.remove(); this.$('.tools').insertAdjacentHTML('beforebegin', `${this.fullLink(cur, 'fg')}${L.fullGame}${icon('out')}</a>`); } this.keepSettings(); A.audio?.scene?.(cur || 'sea', A.env?.target ?? 0);
  }
  show(id, v) { this.$('#' + id).hidden = !v; }
  // ---------- dialogue ----------
  /** who: { name: 'Ferro, forge master', color }. Without `done` the bubble stays until the next one. */
  say(text, who, done) {
    this.el.querySelectorAll('.dlg.out').forEach(o => { o.remove(); this._quick = true; }); let d = this.$('#dlg'); const role = roleOf(who), [nm, job = ''] = String(who.name).split(/,\s*(.+)/);
    if (!d) { d = document.createElement('div'); d.id = 'dlg'; d.className = 'dlg' + (this._quick ? ' quick' : ''); d.setAttribute('role', 'group'); d.innerHTML = `<span class="pt"></span><span class="who"></span><button class="lg" data-a="log" data-snd="page">${icon('log')}</button><p></p><button class="go" data-snd=""></button>`; this.el.append(d); } this._quick = false;
    d.style.setProperty('--wc', who.color); d.classList.toggle('wait', !done); d.dataset.mood = /!/.test(text) ? 'joy' : /\?/.test(text) ? 'ask' : ''; const L = this.L, p = d.querySelector('p'), go = d.querySelector('.go');
    if (d.dataset.who !== who.name) { d.dataset.who = who.name; const P = d.querySelector('.pt'); P.innerHTML = portrait(role); P.style.animation = 'none'; void P.offsetWidth; P.style.animation = ''; d.querySelector('.who').innerHTML = `<b>${esc(nm)}</b>${job ? `<span>${esc(job)}</span>` : ''}`; d.setAttribute('aria-label', who.name); }
    d.querySelector('.lg').setAttribute('aria-label', L.log); go.innerHTML = `${L.next}${icon('next')}`; p.innerHTML = rich(text); this.$('#live').textContent = `${nm}. ${plain(text)}`; this.lines.push({ n: nm, role, c: who.color, t: text }); if (this.lines.length > 60) this.lines.shift();
    // reveal word by word, with a breath at each comma and full stop; the layout does not move
    const W = []; const walk = n => { for (const c of [...n.childNodes]) if (c.nodeType === 3) { const f = document.createDocumentFragment(); for (const w of c.textContent.split(/(?<=\s)/)) { const s = document.createElement('span'); s.className = 'w'; s.textContent = w; W.push(s); f.append(s); } c.replaceWith(f); } else walk(c); }; walk(p);
    const pause = s => 26 + s.trim().length * 13 + (/[.!?…]\S*\s*$/.test(s) ? 250 : /[,:;]\s*$/.test(s) ? 110 : 0), sum = W.reduce((a, s) => a + pause(s.textContent), 0), k = Math.min(1, 4300 / Math.max(1, sum)), A = this.app; let i = 0; clearTimeout(this.typer);
    const end = () => { d.classList.remove('talk'); d.classList.add('ready'); }, all = () => { clearTimeout(this.typer); W.forEach(s => s.classList.add('in')); i = W.length; end(); }, step = () => { const s = W[i++]; if (!s) return end(); s.classList.add('in'); A.audio?.voice?.(role, s.textContent); if (i >= W.length) return end(); this.typer = later(step, pause(s.textContent) * k); };
    d.classList.remove('ready'); if (this.calm) all(); else { d.classList.add('talk'); this.typer = later(step, 90); }
    this.dlg = { done, all, typing: () => i < W.length, len: plain(text).length, at: performance.now() }; A.audio?.duck?.(true);
    d.onclick = e => { if (e.target.closest('[data-term],[data-a]')) return; if (this.dlg?.typing()) return this.dlg.all(); const word = A.touch && !e.target.closest('.go') && this.wordAt(d, e.clientX, e.clientY); if (word) { e.stopPropagation(); return this.popover(word.dataset.term, word); } if (done && d.id) { const f = done; this.dlg = null; this.app.audio?.play('page'); this.hush(); f(); } };
    if (done && !A.touch && !this.$('#card')) go.focus({ preventScroll: true }); this.measure();
  }
  /** a finger that lands just beside a word of the glossary meant the word, not the next page */
  wordAt(d, x, y) { let best = null, low = 14; for (const t of d.querySelectorAll('.term')) for (const r of t.getClientRects()) { const s = Math.max(r.left - x, x - r.right, r.top - y, y - r.bottom); if (s < low) { low = s; best = t; } } return best; }
  hush() { clearTimeout(this.typer); const d = this.$('#dlg'); if (d) { d.id = ''; d.classList.add('out'); d.classList.remove('talk'); if (this.calm) d.remove(); else later(() => d.remove(), 190); this.app.audio?.duck?.(false); } this.dlg = null; this.measure(); }
  /** the last lines, to read again */
  log(back) { const L = this.L, c = this.card(`<header class="hdr">${icon('log', 'big')}<h2>${L.logTitle}</h2><p>${this.lines.length ? L.logIntro : L.logEmpty}</p></header><ol class="logs">${[...this.lines].reverse().slice(0, 40).map(l => `<li style="--wc:${l.c}"><span class="pt">${portrait(l.role)}</span><div><b>${esc(l.n)}</b><p>${rich(l.t)}</p></div></li>`).join('')}</ol>`, { pause: true, back, cls: 'logc' }); return c; }
  // ---------- objective, status, messages, gauges ----------
  /** what to do now. o: { icon, n, of } are found by themselves when left out */
  objective(t, o = {}) {
    const e = this.$('#obj'); clearTimeout(this._ot); if (!t) { this._og = null; if (e.hidden || e.classList.contains('ok')) { e.hidden = true; e.classList.remove('ok'); return; } if (this.calm || !this.app.ctx || this.app.ctx.dead) { e.hidden = true; return; } e.classList.add('ok'); e.querySelector('.gi').innerHTML = icon('check'); this._ot = later(() => { e.hidden = true; e.classList.remove('ok'); }, 620); return; }
    const id = this.app.level?.id, S = this._seen?.id === id && this._seen.ctx === this.app.ctx ? this._seen : this._seen = { id, ctx: this.app.ctx, set: new Set() }, sig = plain(t).replace(/[\d\s\u00a0]+/g, ''); S.set.add(sig); const of = o.of || this.app.level?.steps || (this.app.ctx?.defi ? 0 : STEPS[id]) || 0, n = o.n ?? Math.min(S.set.size, of);
    this._og = o.icon || null; this._ok = ''; e.hidden = false; e.classList.remove('ok'); e.innerHTML = `<span class="gi"></span><span class="ot">${rich(t)}</span>${of > 1 ? `<span class="pips" role="img" aria-label="${fill(this.L.step, { n, of })}">${Array.from({ length: of }, (_, i) => `<i class="${i < n - 1 ? 'on' : i === n - 1 ? 'cur' : ''}"></i>`).join('')}</span>` : ''}`; this.hug(e.querySelector('.ot')); this.gesture(true); e.style.animation = 'none'; void e.offsetWidth; e.style.animation = '';
  }
  /** the little hand in front of the objective shows the gesture expected right now. While a well-timed gesture is not due yet it stays, dimmed, with a clock: `then` of the hint ('tap', 'hold'...), or a gesture that keeps coming back */
  gesture(now) { const e = this.$('#obj'); if (e.hidden || e.classList.contains('ok')) return; let h = null; try { h = this.app.getHint?.(); } catch { /* the scene is changing */ } if (now) this._gb = null; let k = this._og || GESTURE(h), soon = false; const B = this._gb ||= { k: '', was: '', n: 0 }; if (k !== B.was) { if (B.was === 'eye' && k === B.k) B.n++; if (k !== 'eye') B.k = k; B.was = k; } if (k === 'eye' && !this._og && (h?.then || B.n)) { k = h?.then || B.k; soon = true; } const id = k + (soon ? '…' : ''); if (id === this._ok && !now) return; if (k === 'eye' && !now && this._ok !== 'eye' && (this._ew = (this._ew || 0) + 1) < 4) return; this._ew = 0; this._ok = id; const g = e.querySelector('.gi'); if (g) { g.className = `gi ${k}${soon ? ' soon' : ''}`; g.innerHTML = icon(k) + (soon ? `<u>${icon('clock')}</u>` : ''); g.title = soon ? this.L.soon : this.L['g_' + k] || ''; } }
  /** badge: is this mechanism live? A tap opens the whole scale. */
  status(s) { const b = this.$('#stat'); if (s === this._st && !b.hidden && s) return; this._st = s; b.hidden = !s; if (!s) { if (this.popEl?.classList.contains('scale')) this.popover(null); return; } b.className = `st-${s} fresh`; b.setAttribute('aria-label', this.L['st_' + s]); clearTimeout(this._stt); this._stt = setTimeout(() => b.classList.remove('fresh'), this.calm ? 0 : 4200); b.innerHTML = `${icon(s)}<span>${this.L['st_' + s]}</span>`; b.onclick = () => (this.popEl?.classList.contains('scale') ? this.popover(null) : this.scale(s, b)); }
  scale(s, at) { const L = this.L, R = ['research', 'integration', 'testnet', 'mainnet']; this.popover(null); const d = document.createElement('div'); d.id = 'pop'; d.className = 'scale'; d.setAttribute('role', 'dialog'); d.innerHTML = `<b>${L.statusAsk}</b>${s === 'timeless' ? '' : `<div class="road">${R.map((r, i) => `<i class="${r} ${i < R.indexOf(s) ? 'past' : r === s ? 'cur' : ''}">${icon(r)}</i>`).join('')}</div>`}<strong class="st-${s}">${icon(s)}${L['st_' + s]}</strong><p>${L[`st_${s}_d`]}</p>`; this.hang(d, at); }
  /** a frame that fits its text: balanced lines are narrower than the box the browser gives them */
  hug(s) { s.style.width = ''; const r = document.createRange(); r.selectNodeContents(s); const b = [...r.getClientRects()].filter(q => q.width); if (!b.length) return; const k = s.getBoundingClientRect().width / s.offsetWidth || 1, w = Math.ceil((Math.max(...b.map(q => q.right)) - Math.min(...b.map(q => q.left))) / k) + 2; if (w < s.offsetWidth - 3) s.style.width = w + 'px'; }
  /**
   * Where the messages unroll in this chapter or challenge (forgotten at the end of it): 'mid' (default), 'side' (narrow column under the round buttons; at the bottom on an upright phone),
   * 'low' (bottom centre, above the buttons and the bubble) or a number (percent of the height). One value, or { wide, flat, port }: wide screen, phone held sideways, upright phone.
   */
  messages(at = null) { this._msg = at; this.$('#toast').style.top = ''; this.layMessages(); }
  layMessages() { const w = this.$('#toast'), m = this._msg; if (m == null) { w.dataset.at = 'mid'; return; } const a = (typeof m === 'object' ? m[innerWidth < innerHeight * 0.95 ? 'port' : innerHeight < 480 ? 'flat' : 'wide'] : m) ?? 'mid', n = typeof a === 'number'; w.dataset.at = n ? 'mid' : a; w.style.top = n ? `calc(${a}% + var(--st))` : ''; }
  /** takes messages away: all of them, or one kind ('bad', 'good') */
  unsay(kind) { for (const o of [...this.$('#toast').children]) if (!kind || o.classList.contains(kind)) o.remove(); }
  /** in a challenge: one short message at a time */
  toast(t, kind = '') {
    const w = this.$('#toast'), quick = !!this.app.ctx?.live; for (const o of [...w.children]) if (o.dataset.t === t || (kind === 'good' && o.classList.contains('bad'))) o.remove(); const d = document.createElement('div'); d.className = kind; d.dataset.t = t; d.innerHTML = `<i>${icon(kind === 'good' ? 'check' : kind === 'bad' ? 'fresh' : 'hint')}</i><span>${rich(t)}</span>`; w.append(d); this.hug(d.lastChild); while (w.children.length > (quick ? 1 : 2)) w.firstChild.remove(); const ms = quick ? Math.min(2600, 1400 + plain(t).length * 16) : 2800 + plain(t).length * 40; later(() => d.classList.add('out'), ms); later(() => d.remove(), ms + 420);
  }
  meter({ label, max, value, color, mark, fmt, bar = true }) {
    const d = document.createElement('div'); d.className = bar ? 'meter' : 'meter nobar'; d.style.setProperty('--c', color); d.innerHTML = `<span><span>${rich(label)}</span><em></em></span><div><b></b>${mark != null ? `<u style="left:${mark / max * 100}%"></u>` : ''}</div>`; this.$('#meters').append(d); const b = d.querySelector('div b'), e = d.querySelector('em'); let last = null;
    const m = { set(v, txt) { const k = Math.max(0, Math.min(1, v / max)), s = txt ?? (fmt ? fmt(v) : Math.round(v)); b.style.transform = `scaleX(${k.toFixed(4)})`; d.classList.toggle('full', k >= 1); if (String(s) !== e.textContent) { e.textContent = s; if (last !== null && !bar) { e.style.animation = 'none'; void e.offsetWidth; e.style.animation = 'bump .3s'; } } last = v; }, color(c) { d.style.setProperty('--c', c); }, label(t) { d.querySelector('span > span').textContent = t; }, remove() { d.classList.add('out'); later(() => d.remove(), 200); } }; m.set(value); return m;
  }
  actions(list) { const w = this.$('#acts'); w.innerHTML = ''; if (!list) { this.room(); return null; } const R = list.map((b, i) => { const e = document.createElement('button'); e.className = 'btn ' + (b.kind || ''); e.style.setProperty('--i', i); e.dataset.act = b.id || i; e.innerHTML = rich(b.label); e.disabled = !!b.disabled; e.onclick = () => b.on(); w.append(e); return e; }); this.room(); return R; }
  side(list) { const w = this.$('#side'); w.innerHTML = ''; (list || []).forEach(b => { const e = document.createElement('button'); e.className = 'chip'; e.dataset.side = b.id; e.textContent = b.label; e.onclick = b.on; if (b.id === 'auto') e.dataset.snd = ''; w.append(e); }); }
  dressSide() { const h = this.$('[data-side=hint]'); if (h) h.classList.toggle('ask', h.textContent === this.L.hintDo); this.$('#side').querySelectorAll('.chip').forEach(b => { if (b.getAttribute('aria-label') !== b.textContent) b.setAttribute('aria-label', b.textContent); }); }
  /** "Space to speed up": the names of the keys become key caps, and a second sentence (.more) gets its own line */
  dressHelp() {
    const h = this.$('#flyhelp'), A = this.app, more = h.querySelector('.more'); if (h.querySelector('.fh') || !h.textContent) return; const add = more ? more.textContent : ''; more?.remove(); const t = h.textContent, used = A.input?.used, caps = s => used === 'pad' ? esc(s).replace(/\b[ABXY]\b/g, m => cap(m)) : A.touch && used !== 'keys' ? esc(s) : esc(s).replace(KEYS, capOf);
    h.innerHTML = `<span class="fh">${icon(A.touch && used !== 'keys' ? 'drag' : 'helm')}<span>${caps(t)}${add ? `<small>${caps(add)}</small>` : ''}</span></span>`;
  }
  focusAt(x, y) { const f = this.$('#focus'); if (x == null) { f.hidden = true; return; } f.hidden = false; f.style.transform = `translate(${x}px,${y}px)`; clearTimeout(this._ft); this._ft = later(() => { f.hidden = true; }, 5000); }
  clearLevel() { this.$('#count')?.remove(); this.messages(); this.hush(); this._seen = null; this.objective(null); this.$('#obj').hidden = true; this.status(null); this.$('#meters').innerHTML = ''; this.actions(null); this.side(null); this.closeCard(); this.focusAt(null); for (const t of [...this.tags]) t.remove(); this.cine(false); }
  cine(v) { this.el.classList.toggle('cine', v); }
  /** hides a jump of the camera: dark for an instant, then the picture comes back */
  blink() { const v = this.$('#veil'); if (v.classList.contains('on')) return; v.style.transition = 'none'; v.classList.add('on'); void v.offsetWidth; v.style.transition = ''; requestAnimationFrame(() => requestAnimationFrame(() => v.classList.remove('on'))); }
  veil(v) { this.$('#veil').classList.toggle('on', v); }
  /** title card shown while the camera glides in */
  chapter(n, T) { this.$('#chap')?.remove(); const L = this.L, A = this.app, id = A.level?.id || A.order[n - 1], d = document.createElement('div'); d.id = 'chap'; let i = 0; d.innerHTML = `<div class="ch-m">${medallion(id)}</div><small><i></i>${L.chapter} ${n} ${L.of} ${A.order.length}<i></i></small><b aria-label="${esc(T._name)}">${T._name.split(' ').map(w => `<span class="cw" aria-hidden="true">${[...w].map(c => `<s style="--i:${i++}">${esc(c)}</s>`).join('')}</span>`).join(' ')}</b><span class="ln"></span><span class="tc">${esc(T._teach)}</span>`; d.setAttribute('role', 'status'); this.el.append(d); later(() => d.classList.add('out'), 3600); later(() => d.remove(), 4500); A.audio?.scene?.(id, A.env?.target ?? 0); }
  /** a shard of knowledge was picked up while flying */
  shard(S, n, total) { this.$('#shard')?.remove(); const d = document.createElement('div'); d.id = 'shard'; d.setAttribute('role', 'status'); d.innerHTML = `<span class="gemx"><svg viewBox="0 0 48 64" aria-hidden="true"><path d="M24 2 44 26 24 62 4 26z" fill="#4b80ff"/><path d="M24 2 34 26H14z" fill="#dbe7ff"/><path d="M4 26h10l10 36z" fill="#8fb4ff"/><path d="M14 26h20L24 62z" fill="#6f9bff"/><path d="M24 2 44 26H34z" fill="#a9c4ff"/></svg></span><b>${this.L.shard}<em>${n} ${this.L.of} ${total}</em></b><p>${rich(S[this.app.lang] || S.fr)}</p><u><s style="transform:scaleX(${n / total})"></s></u>`; d.onclick = () => d.remove(); this.el.append(d); clearTimeout(this._st1); this._st1 = later(() => { d.classList.add('out'); later(() => d.remove(), 500); }, 5200 + (S[this.app.lang] || S.fr).length * 42); }
  // ---------- cards ----------
  /** opens a card. pause: the island waits while it is open. back: what the round arrow does. */
  /** a card taller than the screen keeps its buttons in view */
  fitCard() { const c = this.$('#card'), s = c?.firstChild; if (s) c.classList.toggle('long', s.scrollHeight > s.clientHeight + 3); }
  card(html, { wide = false, close = true, pause = false, cls = '', back = null } = {}) {
    this.app.ctx?.onCard?.();
    const at = document.activeElement, prev = this.$('#card'), keep = prev ? this._back : at?.matches?.(':focus-visible') && !at.closest('#card') ? at : null; this.closeCard(!!prev); this._back = keep; const c = document.createElement('div'); c.id = 'card'; c.className = `card ${prev ? 'swap' : ''} ${cls}`; if (pause) c.dataset.pause = 1;
    c.innerHTML = `<div class="sheet ${wide ? 'wide' : ''}" role="dialog" aria-modal="true">${close ? `<button class="x" data-close data-snd="close" aria-label="${this.L.close}">${icon('x')}</button>` : ''}${back ? `<button class="x bk" data-back data-snd="page" aria-label="${this.L.backTitle}">${icon('back')}</button>` : ''}${html}</div>`;
    if (close) c.addEventListener('click', e => { if (e.target === c || e.target.closest('[data-close]')) { e.stopPropagation(); if (e.target.closest('[data-close]')) this.app.audio?.play('close'); this.closeCard(); } }); if (back) c.querySelector('[data-back]').onclick = back; const h = c.querySelector('h2'); if (h) { h.id ||= 'card-h'; c.firstChild.setAttribute('aria-labelledby', h.id); }
    c.addEventListener('scroll', () => { if (this.popEl) this.popover(null); }, { passive: true, capture: true }); c.addEventListener('keydown', e => { if (e.target.matches('input,textarea')) e.stopPropagation(); /* the game does not read what is typed here */ if (e.key !== 'Tab') return; const F = [...c.querySelectorAll(REACH)].filter(x => x.offsetParent), i = F.indexOf(document.activeElement); if (!F.length) return; if (i < 0 || (e.shiftKey ? i === 0 : i === F.length - 1)) { e.preventDefault(); F[e.shiftKey ? F.length - 1 : 0].focus(); } });
    this.el.append(c); this.fitCard(); this.fade(c.querySelector('.fams')); if (!this.app.touch) (c.querySelector('[data-af],[autofocus],.nx') || c.querySelector('.foot .btn') || c.querySelector('button'))?.focus({ preventScroll: true }); if (!prev) this.app.audio?.play(cls.includes('quiet') ? '' : 'open'); return c;
  }
  closeCard(swap) { const c = this.$('#card'); if (!c) return; this.popover(null); if (swap || this.calm) c.remove(); else { c.id = ''; c.classList.add('bye'); c.inert = true; later(() => c.remove(), 200); } const b = this._back; this._back = null; if (b?.isConnected) b.focus({ preventScroll: true }); if (!swap && this.app.mode === 'level') this.app.hold?.(); }
  quiz({ q, a, ok, why }, done) {
    this.hush(); const L = this.L, ord = a.map((_, i) => i); for (let i = ord.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [ord[i], ord[j]] = [ord[j], ord[i]]; } a = ord.map(i => a[i]); ok = ord.indexOf(ok); this.quizOk = ok; // the right answer is never always in the same place
    const id = this.app.level?.id, c = this.card(`<div class="seal">${id ? medallion(id) : ''}</div><h3 class="kick">${L.quizTitle}</h3><h2 class="q">${rich(q)}</h2><div class="quiz">${a.map((t, i) => `<button data-i="${i}" data-snd="" style="--i:${i}"><i>${'ABCD'[i]}</i><span>${rich(t)}</span></button>`).join('')}</div><div class="end"></div>`, { close: false, cls: 'q' });
    const bs = [...c.querySelectorAll('.quiz button')]; c.querySelector('.quiz').onclick = e => { const b = e.target.closest('[data-i]'); if (!b || b.disabled) return; const right = +b.dataset.i === ok; bs.forEach((x, i) => { x.disabled = true; if (i === ok) { x.classList.add('ok'); x.firstChild.innerHTML = icon('check'); } }); if (!right) { b.classList.add('ko'); b.firstChild.innerHTML = icon('x'); } c.classList.add('done'); this.app.audio?.play(right ? 'good' : 'bad'); if (right) this.sparkle(b); c.querySelector('.end').innerHTML = `<div class="why ${right ? 'yes' : ''}"><b>${right ? L.right : L.wrong}.</b> ${rich(why)}</div><div class="foot"><button class="btn" data-snd="page">${L.cont}${icon('next')}</button></div>`; const n = c.querySelector('.end .btn'); n.onclick = () => { this.closeCard(); done(right); }; n.focus({ preventScroll: true }); this.fitCard(); const sh = c.querySelector('.sheet'); sh.scrollTo({ top: sh.scrollHeight, behavior: this.calm ? 'auto' : 'smooth' }); };
  }
  /**
   * End of a chapter: the lanterns light up one after the other, then what it leads to. done('defi'): the challenge of the island is wanted right away.
   * R: { title, keep (the one thing to remember), points, where, stars, next (the question that leads to the next island), short (the last island: nothing between the player and the sky) }
   */
  recap(R, done, again = false) {
    const { title, keep, points, where, stars, next, short } = R, L = this.L, id = this.app.level?.id, known = id && this.app.levels[id];
    const fold = where.map(([s, t]) => `<div class="fo"><button data-fo data-snd="page" aria-expanded="false"><i class="st-${s}">${icon(s)}</i><b>${L['st_' + s]}</b><span>${esc(plain(t))}</span>${icon('chev')}</button><p hidden>${rich(t)}</p></div>`).join('');
    const c = this.card(`<div class="rays"></div><div class="rk"><div class="seal xl">${id ? medallion(id) : ''}</div><p class="kick">${L.wellDone}</p></div><h2>${rich(title)}</h2>${keep ? `<p class="keep"><span>${rich(keep)}</span></p>` : ''}<div class="stars" role="img" aria-label="${stars} ${L.of} 3 ${L.stars}">${[1, 2, 3].map(() => lantern(false)).join('')}</div><div class="cols"><section><h3>${L.learned}</h3><ul class="pts">${points.slice(0, 3).map((p, i) => `<li style="--i:${i}"><i>${icon('check')}</i><span>${rich(p)}</span></li>`).join('')}</ul></section><section class="badges"><h3>${L.where}</h3>${fold}</section></div>${known && !short ? this.further(id) : ''}<div class="foot">${next ? `<p class="nq">${rich(next)}</p>` : ''}<button class="btn" data-snd="page">${L.cont}${icon('next')}</button>${this.defiText(id) && !short ? `<button class="btn ghost mini" data-id="defi" data-snd="page" hidden>${icon('medal')}${L.defiHere}</button>` : ''}</div>`, { close: false, wide: true, cls: `recap quiet ${again ? 'still' : ''} ${short ? 'last' : ''}` });
    const S = [...c.querySelectorAll('.stars svg')], light = i => { S[i].classList.add('on', 'pop'); if (!this.calm) { this.app.audio?.play('lamp', { pitch: i }); this.sparkle(S[i], 7); } }; if (again) S.forEach((x, i) => x.classList.toggle('on', i < stars)); else for (let i = 0; i < stars; i++) if (this.calm) light(i); else later(() => { if (c.isConnected) light(i); }, 620 + i * 430); c.querySelector('.foot .btn').onclick = () => { this.closeCard(); done(); };
    // the small button repeats the ticket of the challenge only while the ticket is out of sight
    const T = c.querySelector('.fur [data-id=defi]'), m = c.querySelector('.mini'); if (T && m) m.hidden = T.getBoundingClientRect().bottom < c.firstChild.getBoundingClientRect().bottom - c.querySelector('.foot').offsetHeight; /* right from the start: the main button must not move under a finger */ if (T && m && globalThis.IntersectionObserver) new IntersectionObserver(L => { m.hidden = L[L.length - 1].intersectionRatio > 0.8; }, { root: c.firstChild, rootMargin: `0px 0px -${c.querySelector('.foot').offsetHeight}px 0px`, threshold: [0, 0.4, 0.8, 1] }).observe(T);
    c.addEventListener('click', e => { const f = e.target.closest('[data-fo]'); if (f) { const on = f.getAttribute('aria-expanded') !== 'true'; f.setAttribute('aria-expanded', on); f.nextElementSibling.hidden = !on; return this.fitCard(); } const b = e.target.closest('[data-id=defi],[data-field]'); if (!b) return; if (b.dataset.field) return this.codex('field:' + b.dataset.field, () => this.recap(R, done, true), true); this.closeCard(); done('defi'); });
  }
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
    d.innerHTML = `<b>${esc(T.t)}</b><p>${rich(T.d).replace(/<button class="term"[^>]*>(.*?)<\/button>/g, '$1')}</p><footer><small class="st-${e.status}">${icon(e.status)}${this.L['st_' + e.status]}</small>${this.app.mode !== 'cut' ? `<button data-open>${icon('book')}${this.L.openBook}</button>` : ''}</footer>`; this.app.audio?.play('page'); const o = d.querySelector('[data-open]'); if (o) o.onclick = ev => { ev.stopPropagation(); this.popover(null); this.codex(id); }; this.hang(d, at);
  }
  hang(d, at) { this.el.append(d); const r = at.getBoundingClientRect(), w = d.offsetWidth, h = d.offsetHeight, x = Math.max(12, Math.min(innerWidth - w - 12, r.left + r.width / 2 - w / 2)), up = r.top - h - 14 > 8, y = Math.max(8, Math.min(innerHeight - h - 8, up ? r.top - h - 14 : r.bottom + 14)); d.style.left = x + 'px'; d.style.top = y + 'px'; d.style.setProperty('--ax', Math.max(22, Math.min(w - 22, r.left + r.width / 2 - x)) + 'px'); d.classList.toggle('below', !up); this.popEl = d; }
  // ---------- world-anchored labels ----------
  tag(obj, pos, space, text, cls, dx, dy) { const e = document.createElement('div'), side = dy > 0.2 ? ' dn' : dy < -0.2 ? ' up' : ''; e.className = `tag ${cls}${side}`; e.style.display = 'none'; e.innerHTML = rich(text); this.tagsEl.append(e); const T = { e, obj, pos, space, dx, dy, on: true, stale: true, was: false, set: t => { if (t === T.txt) return; T.txt = t; e.innerHTML = rich(t); T.stale = true; }, cls: c => { const n = `tag ${c}${side}`; if (e.className !== n) { e.className = n; T.stale = true; } }, show: v => { T.on = v; }, remove: () => { e.remove(); this.tags.delete(T); } }; this.tags.add(T); return T; }
  /** sizes of the labels are kept, and measured again only when something changed */
  stale() { for (const T of this.tags) T.stale = true; for (const m of this.marks) m.bw = 0; }
  setMarks(list) { this.marks.forEach(m => m.e.remove()); this.marks = list.sort((a, b) => (b.cls === 'next') - (a.cls === 'next')).map(m => { const e = document.createElement('button'); e.className = 'mark ' + m.cls; e.innerHTML = `<i>${medallion(m.key)}<u></u></i><span>${esc(m.name)}</span><em></em>`; e.onclick = m.on; e.style.display = 'none'; this.marksEl.append(e); return { ...m, e, em: e.querySelector('em') }; }); }
  /** the thumb stick, drawn under the finger that steers the boat */
  stick({ input: I, mode }) { const s = this.$('#stick'), on = mode === 'fly' && !!I?.joy && I.ptr.down && I.ptr.type !== 'mouse'; if (s.hidden === on) s.hidden = !on; if (!on) return; const dx = I.ptr.x - I.joy.x, dy = I.ptr.y - I.joy.y, r = Math.hypot(dx, dy), k = r > 46 ? 46 / r : 1; s.style.transform = `translate(${I.joy.x}px,${I.joy.y}px)`; s.firstChild.style.transform = `translate(${(dx * k).toFixed(1)}px,${(dy * k).toFixed(1)}px)`; s.classList.toggle('fast', r > 121); }
  update(cam) {
    this.frame++; if (this.frame % 90 === 0) this.app.audio?.scene?.(this.app.level?.id || 'sea', this.app.env?.t ?? 0); this.stick(this.app); this.tickPlay?.(); if (this.frame % 9 === 0 && this.app.mode === 'level') this.gesture();
    const w = innerWidth, h = innerHeight, v = this.v, placed = [];
    for (const T of this.tags) { if (T.obj) T.obj.getWorldPosition(v); else v.copy(T.pos).applyMatrix4(T.space.matrixWorld); v.y += T.dy; let vis = T.on; if (T.obj) for (let o = T.obj; o; o = o.parent) if (!o.visible) { vis = false; break; } v.project(cam); if (v.z > 1 || Math.abs(v.x) > 1.25 || Math.abs(v.y) > 1.25) vis = false; if (vis !== T.was) { T.was = vis; T.e.style.display = vis ? '' : 'none'; if (vis) T.stale = true; } if (vis) { if (T.stale) { T.stale = false; T.w = T.e.offsetWidth; T.h = T.e.offsetHeight; } const ew = T.w, eh = T.h; let x = (v.x * 0.5 + 0.5) * w + T.dx; x = Math.max(ew / 2 + 6, Math.min(w - ew / 2 - 6, x)); let y = (0.5 - v.y * 0.5) * h; if (y < h) y = Math.min(y, h - eh / 2 - 6); placed.push(T); T.x = x; T.y = y; } }
    // two labels piled up on each other: the upper one makes room, smoothly
    placed.sort((a, b) => b.y - a.y); placed.forEach((T, i) => { let up = 0; for (let k = 0; k < i; k++) { const B = placed[k], over = Math.min(T.x + T.w / 2, B.x + B.w / 2) - Math.max(T.x - T.w / 2, B.x - B.w / 2), gap = (T.h + B.h) / 2 + 2 - (B.y - B.up - (T.y - up)); if (over > Math.min(T.w, B.w) * 0.6 && gap > 0) up += gap; } T.up = T.up === undefined ? up : T.up + (up - T.up) * 0.2; if (T.up < 0.3 && !up) T.up = 0; const s = `translate(${T.x.toFixed(1)}px,${(T.y - T.up).toFixed(1)}px) translate(-50%,-50%)`; if (s !== T.s) T.e.style.transform = T.s = s; });
    const P = this.app.player.pos, put = []; if (this.app.mode !== 'fly') { for (const m of this.marks) if (!m.off) { m.off = true; m.e.style.display = 'none'; } return; }
    if (this.frame % 20 === 1 || this._hh !== h) { this._hh = h; this._qr = h < 480 || w > 720 ? ['#quest', '#flyhelp:not([hidden])'].map(s => this.$(s)?.getBoundingClientRect()).filter(Boolean) : []; } const Q = this._qr; // on a phone held sideways, no name slides under the quest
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
Object.assign(Interface.prototype, Menus, Book, Chart, Play, Defi, Board, Field, Voice);
