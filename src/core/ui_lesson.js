// What is on screen while learning, one thing at a time: the question on arrival, the caption, the instruction, the messages, the quiz and the answer at the end. Mixed into Interface.
import { icon, medallion, portrait, roleOf } from './ui_art.js';
import { esc, rich, plain, fill } from './ui_text.js';
import { landing } from './ui_tower.js';
import { PLAN } from '../content/plan.js';

/** how many gestures each island asks for, to show the way already covered: `steps` of the level, else this table */
/** how far the payment has gone once an island is over: signed, mined, locked, arrived. `path` of the level or of what play() returns wins over this table */
const PATH = { forge: 2, fourches: 2, phares: 3, jumeaux: 3, genesis: 3, ancre: 3, pali: 3, observatoire: 4 }, WAY = ['signed', 'mined', 'locked', 'arrived'];
/** the first verb of the instruction says the gesture too, as long as the scene has not given its own hint */
const VERBS = [['swipe', /\b(balaie|balaye|feuillette|swipe)/i], ['hold', /\b(maintiens|garde\b.{0,30}(appuy|doigt)|appuie longtemps|hold|press and hold|keep\b.{0,30}(press|finger))/i], ['pick', /\b(choisis|réponds|choose|pick|answer)/i],
  ['drag', /\b(glisse|fais glisser|pose|place|apporte|porte|accroche|déplace|pousse|tire|remets|range|monte|drag|drop|put|bring|carry|hook|move|push|pull|slide|raise)/i], ['tap', /\b(touche|tape|frappe|retourne|clique|tap|touch|press|strike|turn|click)/i]];
const verbOf = t => { let k = null, low = 1e9; for (const [g, r] of VERBS) { const n = t.search(r); if (n >= 0 && n < low) { low = n; k = g; } } return k; };
const GESTURE = (h, verb) => !h ? verb || 'flag' : h.wait ? 'eye' : h.drag || h.move ? 'drag' : h.hold ? 'hold' : h.dom ? 'pick' : 'tap', later = (f, ms) => setTimeout(f, ms);
/** a small piece of text whose entrance is played again */
const again = e => { if (!e) return; e.style.animation = 'none'; void e.offsetWidth; e.style.animation = ''; };
/** the chip that says where a mechanism stands today */
export const state = (s, t, tag = 'span', more = '') => `<${tag} class="st st-${s}" ${more}>${t}</${tag}>`;

export const Lesson = {
  // ---------- the caption ----------
  /** who: { name: 'Ferro, forge master', color }. Without `done` the caption stays until the next one. more: a longer explanation, for whoever asks for it */
  say(text, who, done, more) {
    clearTimeout(this._ht); this.el.querySelectorAll('.dlg.out').forEach(o => o.remove()); let d = this.$('#dlg'); const L = this.L, A = this.app, role = roleOf(who), [nm, job = ''] = String(who.name).split(/,\s*(.+)/), words = plain(text);
    if (!d) { d = document.createElement('div'); d.id = 'dlg'; d.className = 'dlg'; d.setAttribute('role', 'group'); d.innerHTML = `<div class="who"></div><button class="lg" data-a="log" data-snd="page">${icon('log')}</button><p></p><button class="go" data-snd="">${icon('next')}</button>`; this.el.append(d); }
    const p = d.querySelector('p'), go = d.querySelector('.go'), W = d.querySelector('.who'); d.classList.toggle('wait', !done); d.classList.toggle('long', words.length > 150); d.classList.toggle('huge', words.length > 230); d.dataset.mood = /!/.test(text) ? 'joy' : /\?/.test(text) ? 'ask' : '';
    if (d.dataset.who !== who.name) { d.dataset.who = who.name; W.innerHTML = `<span class="pt">${portrait(role)}</span><b>${esc(nm)}</b>${job ? `<span>${esc(job)}</span>` : ''}`; d.setAttribute('aria-label', who.name); again(W); }
    d.querySelector('.lg').setAttribute('aria-label', L.log); go.setAttribute('aria-label', L.next); p.innerHTML = rich(text); again(p); this.deeper(d, more, who); this.$('#live').textContent = `${nm}. ${words}`; this.lines.push({ n: nm, role, c: who.color, t: text }); if (this.lines.length > 60) this.lines.shift();
    // the text is there at once; the voice murmurs a few syllables of it, and the face moves as long as the voice does
    const S = words.split(/\s+/), k = Math.min(1, 2600 / Math.max(1, S.reduce((n, s) => n + 40 + s.length * 14, 0))); let i = 0, on = !this.calm; const end = () => { clearTimeout(this.typer); on = false; d.classList.remove('talk'); }, step = () => { const s = S[i++]; if (!s) return end(); A.audio?.voice?.(role, s); this.typer = later(step, (40 + s.length * 14 + (/[.!?…,:;]$/.test(s) ? 60 : 0)) * k); };
    clearTimeout(this.typer); d.classList.toggle('talk', on); if (on) this.typer = later(step, 120); this.dlg = { done, all: end, typing: () => on, len: words.length, at: performance.now() }; A.audio?.duck?.(true);
    // the whole panel is the button
    d.onclick = e => { if (e.target.closest('[data-term],[data-a]')) return; const word = A.touch && !e.target.closest('.go') && this.wordAt(d, e.clientX, e.clientY); if (word) { e.stopPropagation(); return this.popover(word.dataset.term, word); } if (!done || !d.id || !this.dlg || !this.calm && performance.now() - this.dlg.at < 240) return; const f = done; this.dlg = null; A.audio?.play('page'); this.hush(true); f(); };
    if (done && !A.touch && !this.$('#card')) go.focus({ preventScroll: true }); this.measure();
  },
  /** a small link under the caption opens the longer explanation, in the same panel */
  deeper(d, more, who) {
    d.querySelectorAll('.mo,.plus').forEach(e => e.remove()); d.classList.toggle('deep', !!more); d.classList.remove('open'); if (!more) return; const b = document.createElement('button'); b.className = 'mo'; b.dataset.a = 'more'; b.dataset.snd = 'page'; b.setAttribute('aria-expanded', 'false'); b.innerHTML = `${icon('plus')}<span>${this.L.more}</span>`; d.querySelector('p').after(b);
    b.onclick = e => { e.stopPropagation(); const q = document.createElement('div'); q.className = 'plus'; q.innerHTML = rich(more); b.replaceWith(q); d.classList.add('open'); this.lines.push({ n: String(who.name).split(',')[0], role: roleOf(who), c: who.color, t: more }); this.$('#live').textContent = plain(more); if (this.dlg) this.dlg.at = performance.now(); this.measure(); if (!this.app.touch) d.querySelector('.go').focus({ preventScroll: true }); };
  },
  /** on a screen that is wider than high, the words go to the left and leave the whole height to the picture */
  beside(v = false) { document.body.classList.toggle('beside', !!v); this.measure(); },
  /** a tap on the empty scene also turns the page */
  advance() { const d = this.$('#dlg'); if (d && this.dlg?.done && !this.$('#card') && performance.now() - this.dlg.at >= 260) d.click(); },
  /** a finger that lands just beside a word of the glossary meant the word, not the next page */
  wordAt(d, x, y) { let best = null, low = 14; for (const t of d.querySelectorAll('.term')) for (const r of t.getClientRects()) { const s = Math.max(r.left - x, x - r.right, r.top - y, y - r.bottom); if (s < low) { low = s; best = t; } } return best; },
  /** page: another caption may follow in the same breath, so the panel waits a moment before it goes, and only its text changes */
  hush(page) {
    clearTimeout(this.typer); clearTimeout(this._ht); const d = this.$('#dlg'), out = () => { if (d.id && this.dlg) return; d.id = ''; d.classList.add('out'); if (this.calm) d.remove(); else later(() => d.remove(), 220); this.measure(); };
    this.dlg = null; if (d) { d.classList.remove('talk'); this.app.audio?.duck?.(false); if (page && !this.calm) { d.classList.add('wait'); this._ht = later(out, 90); } else out(); } else this.measure();
  },
  /** the last lines, to read again */
  log(back) { const L = this.L, c = this.card(`<header class="hdr"><h2>${L.logTitle}</h2><p>${this.lines.length ? L.logIntro : L.logEmpty}</p></header><ol class="logs">${[...this.lines].reverse().slice(0, 40).map(l => `<li><span class="pt">${portrait(l.role)}</span><div><b>${esc(l.n)}</b><p>${rich(l.t)}</p></div></li>`).join('')}</ol>`, { pause: true, back, cls: 'logc' }); return c; },

  // ---------- the instruction ----------
  /** what to do now. o: { icon: tap, hold, drag, swipe, pick, eye, flag; n, of } are found by themselves when left out */
  objective(t, o = {}) {
    const e = this.$('#obj'); clearTimeout(this._ot); this._idle = performance.now();
    if (!t) { this._og = null; if (e.hidden || e.classList.contains('ok') || this.calm || !this.app.ctx || this.app.ctx.dead) { e.hidden = true; e.classList.remove('ok'); return; } e.classList.add('ok'); e.querySelector('.gi').innerHTML = icon('check'); this._ot = later(() => { e.hidden = true; e.classList.remove('ok'); }, 620); return; }
    const id = this.app.level?.id, S = this._seen?.id === id && this._seen.ctx === this.app.ctx ? this._seen : this._seen = { id, ctx: this.app.ctx, set: new Set() }, sig = plain(t).replace(/[\d\s\u00a0]+/g, ''); S.set.add(sig); const of = o.of || this.app.level?.steps || 0, n = o.n ?? Math.min(S.set.size, of);
    this._og = o.icon || null; this._ov = verbOf(plain(t)); this._ok = ''; e.hidden = false; e.classList.remove('ok'); e.innerHTML = `<div class="pill"><span class="gi"></span><span class="ot">${rich(t)}</span></div>${of > 1 ? `<div class="pips ${of > 8 ? 'many' : ''}" role="img" aria-label="${fill(this.L.step, { n, of })}">${Array.from({ length: of }, (_, i) => `<i class="${i < n - 1 ? 'on' : i === n - 1 ? 'cur' : ''}"></i>`).join('')}</div>` : ''}`; this.gesture(true); this.fitGoal();
  },
  /** the pill sits between the two round buttons. A sentence that needs more than two lines there is set a little tighter, and if that is not enough it goes under the buttons, on the whole width */
  fitGoal() {
    const s = this.$('#obj .ot'), g = this.goal, rows = () => Math.round(s.offsetHeight / (parseFloat(getComputedStyle(s).lineHeight) || 19)); if (!s) return; g.classList.remove('low', 'snug'); this.hug(s); if (rows() > 2) { g.classList.add('snug'); this.hug(s); if (rows() > 2) { g.classList.replace('snug', 'low'); this.hug(s); } } this.brim();
  },
  /** the little hand in front of the instruction shows the gesture expected right now. While a well-timed gesture is not due yet it stays, dimmed, with a clock: `then` of the hint ('tap', 'hold'...), or a gesture that keeps coming back */
  gesture(now) { const e = this.$('#obj'); if (e.hidden || e.classList.contains('ok')) return; let h = null; try { h = this.app.getHint?.(); } catch { /* the scene is changing */ } if (now) this._gb = null; let k = this._og || GESTURE(h, this._ov), soon = false; const B = this._gb ||= { k: '', was: '', n: 0 }; if (k !== B.was) { if (B.was === 'eye' && k === B.k) B.n++; if (k !== 'eye') B.k = k; B.was = k; } if (k === 'eye' && !this._og && (h?.then || B.n)) { k = h?.then || B.k; soon = true; } const id = k + (soon ? '…' : ''); if (id === this._ok && !now) return; if (k === 'eye' && !now && this._ok !== 'eye' && (this._ew = (this._ew || 0) + 1) < 4) return; this._ew = 0; this._ok = id; const g = e.querySelector('.gi'); if (g) { g.className = `gi ${k}${soon ? ' soon' : ''}`; g.innerHTML = icon(k) + (soon ? `<u>${icon('clock')}</u>` : ''); g.title = soon ? this.L.soon : this.L['g_' + k] || ''; } },
  /** when nothing has moved for a while, the round button of help unfolds its name, then folds again */
  offer(now) { const b = this.$('[data-side=hint]'); if (!b || this.$('#obj').hidden || this.dlg?.done || this.$('#card')) { if (b) b.classList.remove('nudge'); this._idle = now; return; } const t = (now - (this._idle || now)) / 1000; b.classList.toggle('nudge', t > 14 && (t - 14) % 24 < 6); },
  /** where this mechanism stands today: a small word under the menu. What already runs says it once and goes; what is not there yet stays (a small ring on a phone). A tap opens the whole scale. In the two-minute version the top belongs to the three steps, so it comes under the instruction */
  status(s) { const b = this.$('#stat'), g = this.goal, xp = !!this.app.ctx?.xp; if (s === this._st && !b.hidden && s) return; this._st = s; b.hidden = !s; if (xp !== (b.parentNode === g)) if (xp) g.append(b); else g.before(b); if (!s) { if (this.popEl?.classList.contains('scale')) this.popover(null); return; } b.className = `st st-${s} fresh`; b.setAttribute('aria-label', this.L['st_' + s]); clearTimeout(this._stt); this._stt = later(() => b.classList.remove('fresh'), 4600); b.innerHTML = `<span>${this.L['s_' + s]}</span>`; b.onclick = () => (this.popEl?.classList.contains('scale') ? this.popover(null) : this.scale(s, b)); },
  scale(s, at, more = '') { const L = this.L, R = ['design', 'integration', 'testnet', 'mainnet'], n = R.indexOf(s); this.popover(null); const d = document.createElement('div'); d.id = 'pop'; d.className = 'scale'; d.setAttribute('role', 'dialog'); d.setAttribute('aria-label', L.statusAsk); d.innerHTML = `<b>${L['st_' + s]}</b>${n < 0 ? '' : `<ol class="road" aria-hidden="true">${R.map((r, i) => `<li class="${i < n ? 'past' : i === n ? 'cur' : ''} st-${r}"><i></i>${L['s_' + r]}</li>`).join('')}</ol>`}${more || `<p>${L[`st_${s}_d`]}</p>`}`; this.hang(d, at); },
  /** a frame that fits its text: balanced lines are narrower than the box the browser gives them */
  hug(s) { s.style.width = ''; const r = document.createRange(); r.selectNodeContents(s); const b = [...r.getClientRects()].filter(q => q.width); if (!b.length) return; const k = s.getBoundingClientRect().width / s.offsetWidth || 1, w = Math.ceil((Math.max(...b.map(q => q.right)) - Math.min(...b.map(q => q.left))) / k) + 2; if (w < s.offsetWidth - 3) s.style.width = w + 'px'; },

  // ---------- messages, gauges, buttons ----------
  /**
   * Where the messages come in this chapter or challenge (forgotten at the end of it): 'mid' (default, right under the instruction), 'side' (narrow column on the side of the round buttons; at the bottom on an upright phone),
   * 'low' (bottom centre, above the buttons and the caption) or a number (percent of the height). One value, or { wide, flat, port }: wide screen, phone held sideways, upright phone.
   */
  messages(at = null) { this._msg = at; this.$('#toast').style.top = ''; this.layMessages(); },
  layMessages() { const w = this.$('#toast'), m = this._msg; if (m == null) { w.dataset.at = 'mid'; return; } const a = (typeof m === 'object' ? m[innerWidth < innerHeight * 0.95 ? 'port' : innerHeight < 480 ? 'flat' : 'wide'] : m) ?? 'mid', n = typeof a === 'number'; w.dataset.at = n ? 'mid' : a; w.style.top = n ? `calc(${a}% + var(--st))` : ''; },
  /** the lowest edge of what is written at the top: a message comes right under it, and follows it */
  brim() { let y = 60; for (const e of [this.goal, this.$('#stat'), this.$('#tower')]) { const r = e.getBoundingClientRect(); if (r.height && !e.hidden && (e === this.goal || innerWidth <= 720)) y = Math.max(y, r.bottom); } this.el.style.setProperty('--gh', y.toFixed(0) + 'px'); return y; },
  /** takes messages away: all of them, or one kind ('bad', 'good') */
  unsay(kind) { for (const o of [...this.$('#toast').children]) if (!kind || o.classList.contains(kind)) o.remove(); },
  /** one short message at a time. It stays long enough to be read, or for ms milliseconds; what comes back takes it away before */
  toast(t, kind = '', stay = 0) {
    const w = this.$('#toast'), quick = !!this.app.ctx?.live; for (const o of [...w.children]) if (o.dataset.t === t || (kind === 'good' && o.classList.contains('bad'))) o.remove();
    this.brim(); const d = document.createElement('div'); d.className = kind; d.dataset.t = t; d.innerHTML = `<i>${icon(kind === 'good' ? 'check' : kind === 'bad' ? 'fresh' : 'bulb')}</i><span>${rich(t)}</span>`; w.append(d); this.hug(d.lastChild); while (w.children.length > 1) w.firstChild.remove(); const ms = stay || (quick ? Math.min(2600, 1400 + plain(t).length * 16) : 2800 + plain(t).length * 40), off = () => { d.classList.add('out'); later(() => d.remove(), 320); }; later(off, ms); return off;
  },
  meter({ label, max, value, color, mark, fmt, bar = true }) {
    const d = document.createElement('div'); d.className = bar ? 'meter' : 'meter nobar'; d.style.setProperty('--c', color); d.innerHTML = `<span><span>${rich(label)}</span><em></em></span><div><b></b>${mark != null ? `<u style="left:${mark / max * 100}%"></u>` : ''}</div>`; this.$('#meters').append(d); const b = d.querySelector('div b'), e = d.querySelector('em'); let last = null;
    const m = { set(v, txt) { const k = Math.max(0, Math.min(1, v / max)), s = txt ?? (fmt ? fmt(v) : Math.round(v)); b.style.transform = `scaleX(${k.toFixed(4)})`; d.classList.toggle('full', k >= 1); if (String(s) !== e.textContent) { e.textContent = s; if (last !== null && !bar) again(e); } last = v; }, color(c) { d.style.setProperty('--c', c); }, label(t) { d.querySelector('span > span').textContent = t; }, remove() { d.classList.add('out'); later(() => d.remove(), 200); } }; m.set(value); return m;
  },
  actions(list) { const w = this.$('#acts'); w.innerHTML = ''; if (!list) { this.room(); return null; } const R = list.map((b, i) => { const e = document.createElement('button'); e.className = 'btn ' + (b.kind || ''); e.style.setProperty('--i', i); e.dataset.act = b.id || i; e.innerHTML = `<span>${rich(b.label)}</span>`; e.disabled = !!b.disabled; e.onclick = () => b.on(); w.append(e); return e; }); this.room(); return R; },
  /** the round button of help in a lesson (the way out of the island is on the pause card, which reads the name of its button here), the pilot and the logbook in flight */
  side(list) { const w = this.$('#side'); w.innerHTML = ''; (list || []).forEach(b => { const e = document.createElement('button'); e.className = 'chip'; e.dataset.side = b.id; e.textContent = b.label; e.onclick = b.on; if (b.id === 'quit') e.hidden = true; if (b.id === 'auto') e.dataset.snd = ''; w.append(e); }); this.dressSide(); },
  /** the game writes plain words in these buttons: the icon is put back in front of them */
  dressSide() { const D = { hint: 'hint', auto: 'helm', log: 'log' }; this.$('#side').querySelectorAll('.chip').forEach(b => { const t = b.textContent, k = D[b.dataset.side]; if (k && !b.querySelector('svg')) b.innerHTML = `${icon(k)}<span>${esc(t)}</span>`; if (b.dataset.side === 'hint') b.classList.toggle('ask', t === this.L.hintDo); if (b.getAttribute('aria-label') !== t) b.setAttribute('aria-label', t); }); },
  focusAt(x, y) { const f = this.$('#focus'); if (x == null) { f.hidden = true; return; } f.hidden = false; f.style.transform = `translate(${x}px,${y}px)`; clearTimeout(this._ft); this._ft = later(() => { f.hidden = true; }, 5000); },

  // ---------- arrival ----------
  /**
   * The question of the island in very large letters over the scene, one line under it, one button. Resolves when the player goes ashore (or by itself after a while, with wait: false).
   * T: the texts of the level. _question, _line and _status are optional: its name, the sentence of what it teaches and the state of its first mechanism take their place.
   */
  chapter(n, T, { wait = true } = {}) {
    this.$('#chap')?.remove(); const L = this.L, A = this.app, id = A.level?.id || A.order[n - 1], V = A.levels[id], s = T._status || V?.status || V?.where?.[0]?.[0], ask = T._question || T._name, line = T._line || T._teach, d = document.createElement('section');
    d.id = 'chap'; d.className = 'arr'; d.setAttribute('aria-labelledby', 'arr-h'); d.innerHTML = `<div class="ar"><p class="over">${medallion(id)}<span>${T._question ? `${n} · ${esc(T._name)}` : fill(L.isleOf, { n, t: A.order.length })}</span>${s ? state(s, L['s_' + s]) : ''}</p>${landing(id, L, PLAN[A.lang])}<h1 id="arr-h">${rich(ask)}</h1>${line ? `<p class="sub">${rich(line)}</p>` : ''}<button class="btn" data-snd="page">${L.ashore}${icon('next')}</button></div>`; this.el.append(d); this.$('#live').textContent = `${plain(ask)} ${plain(line || '')}`; A.audio?.scene?.(id, A.env?.target ?? 0);
    const b = d.querySelector('.btn'); if (!A.touch) b.focus({ preventScroll: true }); return new Promise(ok => { const go = () => { if (!d.id) return; d.id = ''; d.classList.add('out'); if (this.calm) d.remove(); else later(() => d.remove(), 420); ok(true); }; b.onclick = go; if (!wait) later(go, 3400); });
  },

  // ---------- quiz ----------
  /** one question, three wide answers. After the choice the other answers fold, and the explanation takes their place */
  quiz({ q, a, ok, why }, done) {
    this.hush(); const L = this.L, ord = a.map((_, i) => i); for (let i = ord.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [ord[i], ord[j]] = [ord[j], ord[i]]; } a = ord.map(i => a[i]); ok = ord.indexOf(ok); this.quizOk = ok; // the right answer is never always in the same place
    const c = this.card(`<p class="over">${L.quizTitle}</p><h2>${rich(q)}</h2><div class="quiz">${a.map((t, i) => `<button data-i="${i}" data-snd=""><i>${'ABCD'[i]}</i><span>${rich(t)}</span></button>`).join('')}</div><div class="end" aria-live="polite"></div>`, { close: false, cls: `q low ${plain(q).length > 84 ? 'many' : ''}` }), bs = [...c.querySelectorAll('.quiz button')];
    c.querySelector('.quiz').onclick = e => {
      const b = e.target.closest('[data-i]'); if (!b || b.disabled) return; const right = +b.dataset.i === ok; bs.forEach((x, i) => { x.disabled = true; if (i === ok) { x.classList.add('ok'); x.firstChild.innerHTML = icon('check'); } else if (x !== b) x.classList.add('gone'); }); if (!right) { b.classList.add('ko'); b.firstChild.innerHTML = icon('x'); } c.classList.add('done'); this.app.audio?.play(right ? 'good' : 'bad');
      c.querySelector('.end').innerHTML = `<p class="why ${right ? 'yes' : ''}"><b>${right ? L.right : L.wrong}.</b> ${rich(why)}</p><div class="foot"><button class="btn" data-snd="page">${L.cont}${icon('next')}</button></div>`; const n = c.querySelector('.end .btn'); n.onclick = () => { this.closeCard(); done(right); }; n.focus({ preventScroll: true }); this.fitCard(); const sh = c.firstChild; sh.scrollTo({ top: sh.scrollHeight, behavior: this.calm ? 'auto' : 'smooth' });
    };
  },

  // ---------- the end of an island ----------
  /**
   * The answer takes the place of the question asked on arrival. done('defi'): the challenge of the island is wanted right away.
   * R: { title: the answer, path: 0 to 4 (how far the payment has gone: signed, mined, locked, arrived), points: one to three, where: [[state, sentence]], next: the question that leads to the next island, short: the last island, nothing between the player and the sky }
   */
  recap(R, done, back = false) {
    const { title, points = [], where = [], next, short } = R, L = this.L, A = this.app, id = A.level?.id, V = id && A.levels[id], n = Math.max(0, Math.min(4, R.path ?? A.level?.path ?? PATH[id] ?? 0)), T = !short && this.defiText?.(id), S = [...new Set(where.map(w => w[0]))], ol = V ? `${A.order.indexOf(id) + 1} · ${esc(this.name(id))}` : L.wellDone;
    const way = n ? `<ol class="way" aria-label="${fill(L.wayIs, { s: L['w_' + WAY[n - 1]] })}">${WAY.map((w, i) => `<li class="${i < n - 1 ? 'on' : i === n - 1 ? 'on cur' : ''}"><i></i><span>${L['w_' + w]}</span></li>`).join('')}</ol>` : '';
    const c = this.card(`<p class="over">${id ? medallion(id) : ''}<span>${ol}</span></p><h2>${rich(title)}</h2>${way}<ul class="facts">${points.slice(0, 3).map(p => `<li><i>${icon('check')}</i><span>${rich(p)}</span></li>`).join('')}</ul>${S.length ? `<p class="runs"><span>${L.where}</span>${S.map(s => state(s, L['s_' + s], 'button', `data-state="${s}" data-snd="page"`)).join('')}</p>` : ''}${next ? `<p class="then">${rich(next)}</p>` : ''}<div class="foot"><button class="btn" data-snd="page">${L.cont}${icon('next')}</button>${T ? `<button class="btn ghost" data-id="defi" data-snd="page" aria-label="${esc(`${L.takeDefi}${this.colon}${plain(T._title)}`)}">${icon('medal')}<span>${L.challenge}</span></button>` : short && A.tour && !A.embed ? `<button class="btn ghost" data-id="plan" data-snd="page" aria-label="${esc(this.P.plan)}">${icon('plan')}<span>${L.seePlan}</span></button>` : ''}</div><span class="stars" hidden></span>`, { close: false, cls: `recap low quiet ${back ? 'still' : ''} ${short ? 'last' : ''}` });
    c.querySelector('.foot .btn').onclick = () => { this.closeCard(); done(); };
    c.addEventListener('click', e => { const b = e.target.closest('[data-state]'); if (b) { e.stopPropagation(); const s = b.dataset.state; return this.scale(s, b, where.filter(w => w[0] === s).map(w => `<p>${rich(w[1])}</p>`).join('')); } const w = e.target.closest('[data-id=defi],[data-id=plan]'); if (w) { this.closeCard(); done(w.dataset.id); } });
    if (!back && !this.calm) A.audio?.play('lamp', { pitch: 1 });
  },
  /** a shard of knowledge was picked up while flying */
  shard(S, n, total) { this.$('#shard')?.remove(); const l = S[this.app.lang] || S.fr, d = document.createElement('div'); d.id = 'shard'; d.setAttribute('role', 'status'); d.innerHTML = `<i>${icon('shard')}</i><b>${this.L.shard}<em>${n} ${this.L.of} ${total}</em></b><p>${rich(l)}</p><u><s style="transform:scaleX(${n / total})"></s></u>`; d.onclick = () => d.remove(); this.el.append(d); clearTimeout(this._st1); this._st1 = later(() => { d.classList.add('out'); later(() => d.remove(), 300); }, 5200 + l.length * 42); },
};
