import * as THREE from 'three';
import { UI } from '../content/ui.js';
import * as CX from '../content/codex.js';
const CODEX = CX.CODEX, SHARDS = CX['SHARDS'] || [];

const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
/** **bold** and [[codexId|text]] are the only markup allowed in texts */
export const rich = s => esc(s).replace(/ ([:;!?»])/g, '\u00a0$1').replace(/(\d) (?=\d{3}(?!\d)|(?:SYS|zkSYS|Mio|MiB|min|octets|bytes)\b)/g, '$1\u00a0').replace(/« /g, '«\u00a0').replace(/[\wÀ-ÿ]+(?:-t)?-(?:ils?|elles?|on|tu|je|la|les?|y|ci|là)(?![\wÀ-ÿ-])/g, '<nobr>$&</nobr>').replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/\[\[([\w-]+)\|(.+?)\]\]([,.;:)»]*)/g, (m, id, l, p) => { const b = `<button class="term" data-term="${id}">${l}</button>`; return p ? `<span class="nw">${b}${p}</span>` : b; });
const plain = s => s.replace(/\*\*/g, '').replace(/\[\[[\w-]+\|(.+?)\]\]/g, '$1');
const IC = {
  book: '<path d="M4 5.5A2.5 2.5 0 0 1 6.500 3H20v15H6.500A2.500 2.500 0 0 0 4 20.500zM4 20.500A2.500 2.500 0 0 1 6.500 18H20v3H6.500"/>', map: '<path d="M9 4 3 6.500v13.500l6-2.500 6 2.500 6-2.500V4l-6 2.500zM9 4v13.500M15 6.500V20"/>',
  snd: '<path d="M4 9.500v5h3.500L12 18.500v-13L7.500 9.500zM15.500 9a4 4 0 0 1 0 6M18 6.500a8 8 0 0 1 0 11"/>', mute: '<path d="M4 9.500v5h3.500L12 18.500v-13L7.500 9.500zM16 9.500l5 5M21 9.500l-5 5"/>', x: '<path d="M5 5l14 14M19 5 5 19"/>', globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3.200 3 14.800 0 18M12 3c-3 3.200-3 14.800 0 18"/>',
};
const svg = k => `<svg viewBox="0 0 24 24" aria-hidden="true">${IC[k]}</svg>`;
const LAMP = '<svg viewBox="0 0 42 52" aria-hidden="true"><path d="M15 9V6a6 6 0 0 1 12 0v3" fill="none" stroke="#1c1f52" stroke-width="3"/><rect x="8" y="9" width="26" height="5" rx="2" fill="#1c1f52"/><rect x="8" y="42" width="26" height="6" rx="2" fill="#1c1f52"/><rect class="g" x="10" y="15" width="22" height="26" rx="4" fill="#ffab3d"/><path class="g" d="M21 20c5 6 4 9 4 11a4 4 0 0 1-8 0c0-3 3-5 4-11z" fill="#fff3df"/><rect x="10" y="15" width="22" height="26" rx="4" fill="none" stroke="#1c1f52" stroke-width="3"/></svg>';
const CHECK = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="11" fill="#1f5eff"/><path d="M7 12.500l3.500 3.500L17 9" fill="none" stroke="#fff" stroke-width="2.600" stroke-linecap="round" stroke-linejoin="round"/></svg>';

export class Interface {
  constructor(app) {
    this.app = app; this.el = document.getElementById('ui'); this.tagsEl = document.getElementById('tags'); this.tags = new Set(); this.marks = []; this.v = new THREE.Vector3(); this.dlg = null; this.marksEl = document.createElement('div'); this.marksEl.id = 'marks'; this.el.before(this.marksEl);
    this.el.innerHTML = `<div class="bars t"></div><div class="bars b"></div><div id="veil"></div>
      <div id="top" hidden><div class="lanterns" role="img"></div><div class="tools"><button class="ic" data-a="map"></button><button class="ic" data-a="codex"></button><button class="ic" data-a="lang">${svg('globe')}</button><button class="ic" data-a="sound"></button></div></div>
      <div id="goal"><div id="obj" role="status" hidden></div><div id="meters"></div></div><button id="stat" hidden></button><div id="side"></div><div id="acts" class="acts"></div><div id="toast" role="status" aria-live="polite"></div><div id="flyhelp" hidden></div><div id="focus" hidden></div><div id="stick" hidden><b></b></div>`;
    const $ = s => this.el.querySelector(s); this.$ = $;
    this.el.addEventListener('click', e => { const t = e.target.closest('[data-term]'); if (t) { e.stopPropagation(); this.popover(t.dataset.term, t); return; } const a = e.target.closest('[data-a]')?.dataset.a; if (a === 'map') this.map(); if (a === 'codex') this.codex(); if (a === 'lang') this.swapLang(); if (a === 'sound') this.app.toggleSound(); if (this.pop && !e.target.closest('#pop')) this.popover(null);
      const b = e.target.closest('button'); if (e.detail && b && b === document.activeElement && b.closest('#top,#side,#acts,#goal,#stat')) b.blur(); /* after a click, Space and the arrows go back to the boat */ });
    addEventListener('pointerdown', e => { if (this.pop && !e.target.closest?.('#pop,[data-term]')) this.popover(null); });
    this.goal = $('#goal'); this.place();
  }
  /** where there is no room on its left, the status badge sits under the objective (also after a rotation) */
  place() { const s = this.$('#stat'), narrow = innerWidth <= 720 || (innerWidth < 1190 && innerHeight > 480); if (narrow !== (s.parentNode === this.goal)) { if (narrow) this.goal.append(s); else this.goal.after(s); } }
  /** another language restarts the island: ask first, in the language that was asked for */
  swapLang() { const A = this.app, l = A.lang === 'fr' ? 'en' : 'fr', now = performance.now(); if (A.mode === 'level' && A.ctx?.time > 15 && !(now - this._ask < 9000)) { this._ask = now; this.toast(UI[l].langSure); return; } this._ask = undefined; A.setLang(l); }
  /** drops the short-lived messages (the language has just changed) */
  shed() { this.$('#toast').innerHTML = ''; this.$('#shard')?.remove(); this.$('#chap')?.remove(); this.popover(null); }
  get L() { return UI[this.app.lang]; }
  refresh() {
    const L = this.L; for (const [a, k, i] of [['map', L.map, 'map'], ['codex', L.codex, 'book'], ['lang', L.langLabel, 'globe'], ['sound', this.app.audio.on ? L.sound : L.soundOff, this.app.audio.on ? 'snd' : 'mute']]) { const b = this.$(`[data-a=${a}]`); b.setAttribute('aria-label', k); b.title = k; b.innerHTML = svg(i); }
    const P = this.app.progress, lan = this.$('.lanterns'), n = this.app.order.filter(k => P.stars[k]).length; lan.innerHTML = this.app.order.map(k => `<i class="${P.stars[k] ? 'on' : ''} ${this.app.level?.id === k ? 'cur' : ''}"></i>`).join(''); lan.setAttribute('aria-label', `${n} / ${this.app.order.length}`);
  }
  show(id, v) { this.$('#' + id).hidden = !v; }
  // ---------- title ----------
  title() {
    this.$('#title')?.remove(); const L = this.L, d = document.createElement('div'), has = Object.keys(this.app.progress.stars).length > 0; d.id = 'title';
    d.innerHTML = `<button class="btn line lang" data-x="lang" lang="${this.app.lang === 'fr' ? 'en' : 'fr'}">${L.lang}</button><h1>${L.title}</h1><p>${L.tagline}</p><div class="row"><button class="btn main" data-x="go">${has ? L.resume : L.start}</button><button class="btn ghost" data-x="map">${L.pickIsle}</button></div><small>${L.duration} ${L.credits}</small>`;
    d.onclick = e => { const x = e.target.closest('[data-x]')?.dataset.x; if (x === 'go') this.app.begin(); if (x === 'lang') { this.app.setLang(this.app.lang === 'fr' ? 'en' : 'fr'); this.title(); } if (x === 'map') { this.app.audio.start(); this.map(); } };
    this.el.append(d);
  }
  hideTitle() { const t = this.$('#title'); if (t) { t.classList.add('off'); setTimeout(() => t.remove(), 750); } this.show('top', true); this.refresh(); }
  // ---------- dialogue ----------
  say(text, who, done) {
    let d = this.$('#dlg'); if (!d) { d = document.createElement('button'); d.id = 'dlg'; this.el.append(d); }
    d.style.setProperty('--wc', who.color); d.classList.toggle('wait', !done); d.disabled = false; const html = rich(text), len = plain(text).length;
    d.innerHTML = `<span class="who">${esc(who.name)}</span><p></p><span class="go">${this.L.next}</span>`; const p = d.querySelector('p'); p.innerHTML = html;
    // reveal word by word, the layout does not move
    const nodes = []; const walk = n => { for (const c of [...n.childNodes]) if (c.nodeType === 3) { const f = document.createDocumentFragment(); for (const w of c.textContent.split(/(?<=\s)/)) { const s = document.createElement('span'); s.textContent = w; s.style.opacity = 0; nodes.push(s); f.append(s); } c.replaceWith(f); } else walk(c); }; walk(p);
    let i = 0; clearInterval(this.typer); const all = () => { clearInterval(this.typer); nodes.forEach(s => { s.style.opacity = 1; }); i = nodes.length; }; if (this.app.reduced || this.app.test) all(); else this.typer = setInterval(() => { for (let q = 0; q < 1; q++) if (i < nodes.length) nodes[i++].style.opacity = 1; if (i >= nodes.length) clearInterval(this.typer); }, Math.min(48, 2300 / Math.max(1, nodes.length)));
    this.dlg = { done, all, typing: () => i < nodes.length, len };
    d.onclick = e => { if (e.target.closest('[data-term]')) return; if (this.dlg?.typing()) return this.dlg.all(); if (done) { const f = done; this.dlg = null; this.app.audio.play('page'); this.hush(); f(); } };
    if (done && !this.app.touch) d.focus({ preventScroll: true }); this.measure();
  }
  hush() { clearInterval(this.typer); this.$('#dlg')?.remove(); this.dlg = null; this.measure(); }
  measure() { this.place(); const d = this.$('#dlg'), h = d ? d.offsetHeight + 14 : 0; this.dh = h; this.el.style.setProperty('--dh', h + 'px'); this.$('#acts').classList.toggle('up', !!d); }
  /** share of the screen hidden by the bottom panel: the camera frames the scene above it */
  viewShift() { return Math.min(0.2, (this.dh || 0) / innerHeight * 0.46); }
  objective(t) { const o = this.$('#obj'); if (!t) { o.hidden = true; return; } o.hidden = false; o.innerHTML = rich(t); o.style.animation = 'none'; void o.offsetWidth; o.style.animation = ''; }
  status(s) { const b = this.$('#stat'); this._st = s; b.hidden = !s; if (s) { b.innerHTML = `<i class="dot ${s}"></i>${this.L['st_' + s]}`; b.onclick = () => this.toast(this.L[`st_${s}_d`]); } }
  toast(t, kind = '') { const w = this.$('#toast'); for (const o of [...w.children]) if (o.dataset.t === t || (kind === 'good' && o.classList.contains('bad'))) o.remove(); const d = document.createElement('div'); d.className = kind; d.dataset.t = t; d.innerHTML = rich(t); w.append(d); while (w.children.length > 2) w.firstChild.remove(); const ms = 2600 + plain(t).length * 38; setTimeout(() => d.classList.add('out'), ms); setTimeout(() => d.remove(), ms + 420); }
  meter({ label, max, value, color, mark, fmt, bar = true }) {
    const d = document.createElement('div'); d.className = bar ? 'meter' : 'meter nobar'; d.style.setProperty('--c', color); d.innerHTML = `<span>${rich(label)}<em></em></span><div><b></b>${mark != null ? `<u style="left:${mark / max * 100}%"></u>` : ''}</div>`; this.$('#meters').append(d); const b = d.querySelector('div b'), e = d.querySelector('em');
    const m = { set(v, txt) { b.style.width = Math.max(0, Math.min(100, v / max * 100)) + '%'; e.textContent = txt ?? (fmt ? fmt(v) : Math.round(v)); }, color(c) { d.style.setProperty('--c', c); }, label(t) { d.querySelector('span').firstChild.textContent = t; }, remove() { d.remove(); } }; m.set(value); return m;
  }
  actions(list) { const w = this.$('#acts'); w.innerHTML = ''; if (!list) { this.room(); return null; } const R = list.map((b, i) => { const e = document.createElement('button'); e.className = 'btn ' + (b.kind || ''); e.dataset.act = b.id || i; e.innerHTML = rich(b.label); e.disabled = !!b.disabled; e.onclick = () => { this.app.audio.play('tap'); b.on(); }; w.append(e); return e; }); this.room(); return R; }
  /** on a phone, the side chips move up to leave room for the action buttons */
  room() { const w = this.$('#acts'); this.el.style.setProperty('--ah', (w.children.length ? w.offsetHeight + 28 : 0) + 'px'); }
  side(list) { const w = this.$('#side'); w.innerHTML = ''; (list || []).forEach(b => { const e = document.createElement('button'); e.className = 'chip'; e.dataset.side = b.id; e.textContent = b.label; e.onclick = b.on; w.append(e); }); }
  focusAt(x, y) { const f = this.$('#focus'); if (x == null) { f.hidden = true; return; } f.hidden = false; f.style.transform = `translate(${x}px,${y}px)`; clearTimeout(this._ft); this._ft = setTimeout(() => { f.hidden = true; }, 5000); }
  clearLevel() { this.hush(); this.objective(null); this.status(null); this.$('#meters').innerHTML = ''; this.actions(null); this.side(null); this.closeCard(); this.focusAt(null); for (const t of [...this.tags]) t.remove(); this.cine(false); }
  cine(v) { this.el.classList.toggle('cine', v); }
  /** hides a jump of the camera: dark for an instant, then the picture comes back */
  blink() { const v = this.$('#veil'); if (v.classList.contains('on')) return; v.style.transition = 'none'; v.classList.add('on'); void v.offsetWidth; v.style.transition = ''; requestAnimationFrame(() => requestAnimationFrame(() => v.classList.remove('on'))); }
  veil(v) { this.$('#veil').classList.toggle('on', v); }
  /** chapter title, shown while the camera glides in */
  chapter(n, T) { this.$('#chap')?.remove(); const d = document.createElement('div'); d.id = 'chap'; d.innerHTML = `<b>${esc(T._name)}</b><span>${esc(T._teach)}</span>`; d.setAttribute('role', 'status'); this.el.append(d); setTimeout(() => d.classList.add('out'), 3400); setTimeout(() => d.remove(), 4300); }
  /** a shard of knowledge was picked up while flying */
  shard(S, n, total) { this.$('#shard')?.remove(); const d = document.createElement('div'); d.id = 'shard'; d.setAttribute('role', 'status'); d.innerHTML = `<b>${this.L.shard} ${n} ${this.L.of} ${total}</b><p>${rich(S[this.app.lang] || S.fr)}</p>`; d.onclick = () => d.remove(); this.el.append(d); clearTimeout(this._st1); this._st1 = setTimeout(() => { d.classList.add('out'); setTimeout(() => d.remove(), 500); }, 5200 + (S[this.app.lang] || S.fr).length * 42); }
  // ---------- cards ----------
  card(html, { wide = false, close = true, pause = false } = {}) { const at = document.activeElement, back = this.$('#card') ? this._back : at?.matches?.(':focus-visible') ? at : null; this.closeCard(); this._back = back; const c = document.createElement('div'); c.id = 'card'; if (pause) c.dataset.pause = 1; c.innerHTML = `<div class="sheet ${wide ? 'wide' : ''}" role="dialog" aria-modal="true">${close ? `<button class="x" data-close aria-label="${this.L.close}">${svg('x')}</button>` : ''}${html}</div>`; if (close) c.addEventListener('click', e => { if (e.target === c || e.target.closest('[data-close]')) this.closeCard(); });
    c.addEventListener('scroll', () => { if (this.pop) this.popover(null); }, { passive: true }); c.addEventListener('keydown', e => { if (e.key !== 'Tab') return; const F = [...c.querySelectorAll('button:not([disabled]),a[href]')], i = F.indexOf(document.activeElement); if (!F.length) return; if (i < 0 || (e.shiftKey ? i === 0 : i === F.length - 1)) { e.preventDefault(); F[e.shiftKey ? F.length - 1 : 0].focus(); } }); this.el.append(c); if (!this.app.touch) (c.querySelector('.isles .nx') || c.querySelector('.foot:not(.map) .btn') || c.querySelector('button'))?.focus({ preventScroll: true }); return c; }
  closeCard() { const c = this.$('#card'); if (!c) return; c.remove(); const b = this._back; this._back = null; if (b?.isConnected) b.focus({ preventScroll: true }); }
  quiz({ q, a, ok, why }, done) {
    this.hush(); const L = this.L, ord = a.map((_, i) => i); for (let i = ord.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [ord[i], ord[j]] = [ord[j], ord[i]]; } a = ord.map(i => a[i]); ok = ord.indexOf(ok); this.quizOk = ok; // the right answer is never always in the same place
    const c = this.card(`<h3 style="color:#1748d6">${L.quizTitle}</h3><h2 class="q">${rich(q)}</h2><div class="quiz">${a.map((t, i) => `<button data-i="${i}">${rich(t)}</button>`).join('')}</div><div class="end"></div>`, { close: false });
    const bs = [...c.querySelectorAll('.quiz button')]; c.querySelector('.quiz').onclick = e => { const b = e.target.closest('[data-i]'); if (!b) return; const right = +b.dataset.i === ok; bs.forEach((x, i) => { x.disabled = true; if (i === ok) x.classList.add('ok'); }); if (!right) b.classList.add('ko'); this.app.audio.play(right ? 'good' : 'bad'); c.querySelector('.end').innerHTML = `<div class="why"><b>${right ? L.right : L.wrong}.</b> ${rich(why)}</div><div class="foot"><button class="btn">${L.cont}</button></div>`; const n = c.querySelector('.end .btn'); n.onclick = () => { this.closeCard(); done(right); }; n.focus({ preventScroll: true }); n.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); };
  }
  recap({ title, points, where, stars }, done) { const L = this.L, c = this.card(`<div class="stars">${[1, 2, 3].map(i => LAMP.replace('<svg', `<svg class="${i <= stars ? 'on' : ''}"`)).join('')}</div><h2>${rich(title)}</h2><ul class="pts">${points.map(p => `<li>${CHECK}<span>${rich(p)}</span></li>`).join('')}</ul><div class="badges">${where.map(([s, t]) => `<div><i class="dot ${s}"></i><span><b>${L['st_' + s]}.</b> ${rich(t)}</span></div>`).join('')}</div><div class="foot"><button class="btn">${L.cont}</button></div>`, { close: false }); c.querySelector('.foot .btn').onclick = () => { this.closeCard(); done(); }; }
  /** end of the adventure: a result to be proud of, ready to paste anywhere */
  share() {
    const L = this.L, A = this.app, st = A.progress.stars, n = Object.values(st).reduce((a, b) => a + b, 0), fr = A.lang === 'fr', url = /^https?:/.test(location.href) && !/claudeusercontent|localhost/.test(location.host) ? '\n' + location.origin + location.pathname : '';
    const txt = (fr ? `J’ai rallumé l’Archipel Syscoin : ${n} lanternes sur 24.\n` : `I relit the Syscoin Archipelago: ${n} lanterns out of 24.\n`) + A.order.map(k => `${A.levels[k].text[A.lang]._name} ${'★'.repeat(st[k] || 0)}${'☆'.repeat(3 - (st[k] || 0))}`).join('\n') + url;
    const c = this.card(`<div class="stars">${[1, 2, 3].map(() => LAMP.replace('<svg', '<svg class="on"')).join('')}</div><h2>${A.order.every(k => st[k]) ? L.shareTitle : L.shareSome}</h2><pre class="result">${esc(txt)}</pre><div class="foot"><button class="btn" data-copy>${L.copy}</button><button class="btn line" data-close>${L.replay}</button></div>`); const b = c.querySelector('[data-copy]');
    b.onclick = () => { const ok = () => { b.textContent = L.copied; A.audio.play('good'); }, sel = () => { const r = document.createRange(); r.selectNodeContents(c.querySelector('.result')); const s = getSelection(); s.removeAllRanges(); s.addRange(r); try { if (document.execCommand('copy')) { ok(); s.removeAllRanges(); } } catch { /* the text stays selected */ } }; try { navigator.clipboard.writeText(txt).then(ok, sel); } catch { sel(); } };
  }
  map() {
    const L = this.L, A = this.app, nx = A.allDone() ? null : A.nextKey(), c = this.card(`<h2>${L.pickIsle}</h2><p>${L.mapIntro}</p><div class="isles">${A.order.map((k, i) => { const v = A.levels[k], t = v.text[A.lang], s = A.progress.stars[k]; return `<button data-k="${k}" class="${k === nx ? 'nx' : ''}"><em>${s ? '★'.repeat(s) + '☆'.repeat(3 - s) : k === nx ? L.recommended : `${L.chapter} ${i + 1}`}</em><strong>${esc(t._name)}</strong><span>${esc(t._teach)}</span></button>`; }).join('')}</div><div class="foot map"><div class="seg" role="group" aria-label="${L.quality}"><span>${L.quality}</span>${['high', 'medium', 'low'].map(q => `<button data-q="${q}" class="${q === A.quality ? 'on' : ''}">${L['q_' + q]}</button>`).join('')}</div>${A.progress.stars.observatoire ? `<button class="btn" data-result>${L.result}</button>` : ''}<button class="btn line" data-reset>${L.restart}</button></div>`, { wide: true, pause: true }); const R = c.querySelector('[data-result]'); if (R) R.onclick = () => this.share();
    c.querySelector('.seg').onclick = e => { const q = e.target.closest('[data-q]')?.dataset.q; if (q) { A.setQuality(q, true); c.querySelectorAll('[data-q]').forEach(b => b.classList.toggle('on', b.dataset.q === q)); } };
    c.querySelector('.isles').onclick = e => { const k = e.target.closest('[data-k]')?.dataset.k; if (k) { this.closeCard(); A.goTo(k); } }; const r = c.querySelector('[data-reset]'); r.onclick = () => { if (r.dataset.sure) { this.closeCard(); A.resetProgress(); } else { r.dataset.sure = 1; r.textContent = L.resetSure + (A.lang === 'fr' ? '\u00a0?' : '?'); } };
  }
  codex() {
    const L = this.L, S = ['all', ...['mainnet', 'testnet', 'integration', 'research', 'timeless'].filter(s => Object.values(CODEX).some(e => e.status === s))];
    const c = this.card(`<h2>${L.codex}</h2><p>${L.codexIntro}</p><div class="filters" role="group">${S.map(s => `<button data-f="${s}">${s === 'all' ? L.all : `<i class="dot ${s}"></i>${L['st_' + s]}`}</button>`).join('')}</div><div class="list"></div>`, { wide: true, pause: true }), list = c.querySelector('.list');
    const pick = f => { c.querySelectorAll('[data-f]').forEach(b => { const on = b.dataset.f === f; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); }); list.innerHTML = this.entries(f); };
    c.querySelector('.filters').onclick = e => { const f = e.target.closest('[data-f]')?.dataset.f; if (f) { this.app.audio.play('tap'); pick(f); } }; pick('all');
  }
  /** the cards of the codex for one status, the shards found in flight first */
  entries(filter) {
    const L = this.L, A = this.app; const E = Object.entries(CODEX).filter(([, e]) => filter === 'all' || e.status === filter);
    const link = u => u ? `<a href="${u}" target="_blank" rel="noopener">${L.source}${this.colon}${esc(u.replace(/^https?:\/\//, '').replace(/#.*/, '')).replace(/\//g, '/<wbr>')}</a>` : '';
    const sh = filter === 'all' && SHARDS.length ? `<h3 class="sec">${A.progress.shards.length} ${L.of} ${SHARDS.length} ${L.shardsFound}</h3><div class="cx">${SHARDS.filter(x => A.progress.shards.includes(x.id)).map(x => `<article class="sh"><p>${rich(x[A.lang] || x.fr)}</p>${link(x.src)}</article>`).join('')}</div>` : '';
    return `${sh}<div class="cx">${E.map(([id, e]) => { const T = e[A.lang] || e.fr; return `<article id="cx-${id}"><div class="st"><i class="dot ${e.status}"></i>${L['st_' + e.status]}</div><h3>${esc(T.t)}</h3><p>${rich(T.d)}</p>${link(e.src)}</article>`; }).join('')}</div>`;
  }
  /** French puts a space before the colon, English does not */
  get colon() { return this.app.lang === 'fr' ? '\u00a0: ' : ': '; }
  popover(id, at) { this.pop?.remove(); this.pop = null; if (!id) return; const e = CODEX[id]; if (!e) return; const T = e[this.app.lang] || e.fr, d = document.createElement('div'); d.id = 'pop'; d.innerHTML = `<b>${esc(T.t)}</b>${rich(T.d).replace(/<button class="term"[^>]*>(.*?)<\/button>/g, '$1')}<small><i class="dot ${e.status}"></i>${this.L['st_' + e.status]}</small>`; this.el.append(d); const r = at.getBoundingClientRect(), w = d.offsetWidth, h = d.offsetHeight; d.style.left = Math.max(12, Math.min(innerWidth - w - 12, r.left + r.width / 2 - w / 2)) + 'px'; d.style.top = Math.max(8, Math.min(innerHeight - h - 8, r.top - h - 12 > 8 ? r.top - h - 12 : r.bottom + 12)) + 'px'; this.pop = d; }
  // ---------- world-anchored labels ----------
  tag(obj, pos, space, text, cls, dx, dy) { const e = document.createElement('div'); e.className = 'tag ' + cls; e.style.display = 'none'; e.innerHTML = rich(text); this.tagsEl.append(e); const T = { e, obj, pos, space, dx, dy, on: true, set: t => { e.innerHTML = rich(t); }, cls: c => { e.className = 'tag ' + c; }, show: v => { T.on = v; }, remove: () => { e.remove(); this.tags.delete(T); } }; this.tags.add(T); return T; }
  setMarks(list) { this.marks.forEach(m => m.e.remove()); this.marks = list.sort((a, b) => (b.cls === 'next') - (a.cls === 'next')).map(m => { const e = document.createElement('button'); e.className = 'mark ' + m.cls; e.innerHTML = `<i></i><span>${esc(m.name)}</span><em></em>`; e.onclick = m.on; e.style.pointerEvents = 'auto'; this.marksEl.append(e); return { ...m, e, em: e.querySelector('em') }; }); }
  /** the thumb stick, drawn under the finger that steers the boat */
  stick({ input: I, mode }) { const s = this.$('#stick'), on = mode === 'fly' && !!I.joy && I.ptr.down && I.ptr.type !== 'mouse'; if (s.hidden === on) s.hidden = !on; if (!on) return; const dx = I.ptr.x - I.joy.x, dy = I.ptr.y - I.joy.y, r = Math.hypot(dx, dy), k = r > 46 ? 46 / r : 1; s.style.transform = `translate(${I.joy.x}px,${I.joy.y}px)`; s.firstChild.style.transform = `translate(${(dx * k).toFixed(1)}px,${(dy * k).toFixed(1)}px)`; s.classList.toggle('fast', r > 121); }
  update(cam) {
    this.stick(this.app);
    const w = innerWidth, h = innerHeight, v = this.v, placed = [];
    for (const T of this.tags) { if (T.obj) { T.obj.getWorldPosition(v); } else v.copy(T.pos).applyMatrix4(T.space.matrixWorld); v.y += T.dy; let vis = T.on; if (T.obj) for (let o = T.obj; o; o = o.parent) if (!o.visible) { vis = false; break; } v.project(cam); if (v.z > 1 || Math.abs(v.x) > 1.25 || Math.abs(v.y) > 1.25) vis = false; T.e.style.display = vis ? '' : 'none'; if (vis) { const ew = T.e.offsetWidth; let x = (v.x * 0.5 + 0.5) * w + T.dx; x = Math.max(ew / 2 + 6, Math.min(w - ew / 2 - 6, x)); let y = (0.5 - v.y * 0.5) * h; const eh = T.e.offsetHeight; if (y < h) y = Math.min(y, h - eh / 2 - 6); placed.push(T); T.x = x; T.y = y; T.w = ew; T.h = eh; } }
    // two labels piled up on each other: the upper one makes room, smoothly
    placed.sort((a, b) => b.y - a.y); placed.forEach((T, i) => { let up = 0; for (let k = 0; k < i; k++) { const B = placed[k], over = Math.min(T.x + T.w / 2, B.x + B.w / 2) - Math.max(T.x - T.w / 2, B.x - B.w / 2), gap = (T.h + B.h) / 2 + 2 - (B.y - B.up - (T.y - up)); if (over > Math.min(T.w, B.w) * 0.6 && gap > 0) up += gap; } T.up = T.up === undefined ? up : T.up + (up - T.up) * 0.2; if (T.up < 0.3 && !up) T.up = 0; T.e.style.transform = `translate(${T.x.toFixed(1)}px,${(T.y - T.up).toFixed(1)}px) translate(-50%,-50%)`; });
    const P = this.app.player.pos, put = []; if (this.app.mode !== 'fly') { for (const m of this.marks) m.e.style.display = 'none'; return; }
    for (const m of this.marks) { // the next island comes first in the list: the other names give way to it
      const nx = m.cls === 'next', d = v.copy(m.pos).distanceTo(P); v.applyMatrix4(cam.matrixWorldInverse); const back = v.z > -0.1, right = v.x > 0; v.applyMatrix4(cam.projectionMatrix);
      let x = (v.x * 0.5 + 0.5) * w, y = (0.5 - v.y * 0.5) * h; const seen = !back && x > 10 && x < w - 10; if (d <= 30 || (!nx && (!seen || d > 300))) { m.e.style.display = 'none'; continue; }
      if (!seen) { x = right ? w : 0; y = h * 0.5; } m.e.style.display = ''; const o = seen ? 0 : right ? 1 : -1; if (o !== m.o) { m.o = o; m.e.classList.toggle('off', !!o); m.e.classList.toggle('left', o < 0); m.bw = 0; } m.bw ||= m.e.offsetWidth;
      const hw = Math.max(46, m.bw / 2 + 8); x = Math.max(hw, Math.min(w - hw, x)); y = Math.max(130, Math.min(h - 150, y)); if (put.some(b => Math.abs(b.x - x) < b.hw + hw - 10 && Math.abs(b.y - y) < 62)) { m.e.style.display = 'none'; continue; } put.push({ x, y, hw });
      m.em.textContent = Math.round(d) + ' m'; m.e.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,-100%)`; m.e.style.opacity = nx ? 1 : Math.max(0.62, 1.1 - d / 420);
    }
  }
}
