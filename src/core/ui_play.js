// Pieces of play: destination, clock, score, countdown, words that rise, medal card, prompt, gauges. Called by the flight and the challenges. Mixed into Interface.
import { icon } from './ui_art.js';
import { esc, rich, plain, clock } from './ui_text.js';
const again = e => { e.style.animation = 'none'; void e.offsetWidth; e.style.animation = ''; };
/** the clock, the score and the gates passed share one pill at the top of the screen */
const SHARED = ['timer', 'score', 'laps'];

export const Play = {
  /** 0:34,6 in French, 0:34.6 in English */
  time(s) { const t = clock(s); return this.app.lang === 'fr' ? t.replace('.', ',') : t; },
  /** a piece of the play layer, created when it is first needed */
  part(id, html, tag = 'div') {
    let e = this.$('#' + id); if (e) return e; let host = this.$('#arc'); if (SHARED.includes(id)) { host = host.querySelector('.clk') || host.appendChild(Object.assign(document.createElement('div'), { className: 'clk' })); }
    e = document.createElement(tag); e.id = id; e.innerHTML = html; host.append(e); if (SHARED.includes(id)) host.append(...SHARED.map(k => host.querySelector('#' + k)).filter(Boolean)); return e;
  },
  gone(id) { const e = this.$('#' + id), host = e?.closest('.clk'); if (!e) return; e.id = ''; if (host) { e.remove(); if (!host.firstChild) host.remove(); return; } e.classList.add('gone', id); setTimeout(() => e.remove(), 260); },
  /** ui.quest({ title, dist, n, of } | null): the one thing the flight asks for now, on one line. n of `of`, without a distance: gates of a regatta, counted next to the clock */
  quest(q) {
    if (!q) { this._q = null; this.gone('laps'); return this.gone('quest'); } const laps = q.of > 1 && q.dist == null;
    if (laps) { this.gone('quest'); const e = this.part('laps', '<b></b>'), t = `${q.n || 0} / ${q.of}`, b = e.firstChild; if (b.textContent !== t) { if (q.n > (this._qn || 0) && !this.calm) this.app.audio?.play('quest'); this._qn = q.n || 0; b.textContent = t; } return; }
    this.gone('laps'); const e = this.part('quest', `<i>${icon('next')}</i><b></b><em></em>`), d = q.dist == null ? '' : q.dist >= 1000 ? `${(q.dist / 1000).toFixed(1)} km` : `${Math.round(q.dist / 5) * 5} m`, s = `${q.title}|${d.length}`, em = e.querySelector('em'); if (em.textContent !== d) em.textContent = d; em.hidden = !d;
    if (s !== this._q) { this._q = s; e.querySelector('b').innerHTML = rich(q.title || ''); this.el.style.setProperty('--qw', e.offsetWidth + 'px'); }
  },
  /** ui.compass(list, { x, z, yaw }): turns the small arrow of the destination line towards the target of the list; null hides the arrow */
  compass(list, pose) {
    const i = this.$('#quest > i'), T = pose && list?.find(o => o.target); if (!i) return; i.hidden = !T; if (!T) return;
    const a = Math.round((Math.atan2(T.z - pose.z, T.x - pose.x) - Math.atan2(Math.cos(pose.yaw), Math.sin(pose.yaw))) * 180 / Math.PI - 90); if (a !== this._way) { this._way = a; i.style.transform = `rotate(${a}deg)`; }
  },
  /** ui.score(value, { combo, label } | null): the figure rolls up to its value */
  score(v, o) {
    if (v == null) { this._sc = null; return this.gone('score'); } const { combo = 0, label = '' } = o || {}, e = this.part('score', '<b>0</b><em hidden></em><small hidden></small>'), S = this._sc ||= { to: v, at: v, combo: 0 }; S.to = v; if (this.calm) S.at = v; const s = e.querySelector('small'); if (s.textContent !== label) s.textContent = label; s.hidden = !label;
    if (combo !== S.combo) { const c = e.querySelector('em'); c.textContent = '×' + combo.toLocaleString(this.app.lang === 'fr' ? 'fr-FR' : 'en-US'); c.hidden = combo <= 1; S.combo = combo; } if (S.shown === undefined) this.roll();
  },
  roll() { const S = this._sc; if (!S) return; if (Math.abs(S.to - S.at) > 0.5) S.at += (S.to - S.at) * 0.18; else S.at = S.to; const t = this.num(S.at); if (t !== S.shown) { S.shown = t; const b = this.$('#score > b'); if (b) b.textContent = t; } },
  /** ui.pop('+50', { kind: 'good' | 'great' | 'perfect' | 'miss', x, y }): a word that rises from the action */
  pop(text, { kind = 'good', x = innerWidth / 2, y = innerHeight * 0.36 } = {}) { const old = this.el.querySelectorAll('.apop'); if (old.length > 3) old[0].remove(); const e = document.createElement('div'); e.className = `apop ${kind}`; e.innerHTML = `<b>${esc(text)}</b>`; e.style.top = Math.max(96, Math.min(innerHeight - 70, y)) + 'px'; this.$('#arc').append(e); const w = e.offsetWidth / 2 + 10; e.style.left = Math.max(w, Math.min(innerWidth - w, x)) + 'px'; setTimeout(() => e.remove(), 1100); },
  /** ui.timer(seconds | null, { best, limit }): the time so far (or what is left), against the best one */
  timer(s, { best, limit } = {}) { if (s == null) { this._tm = null; return this.gone('timer'); } const e = this.part('timer', '<b></b><small hidden></small>'), t = this.time(s); if (t !== this._tm) { this._tm = t; e.querySelector('b').textContent = t; } const m = e.querySelector('small'), b = best == null ? '' : `${this.L.best} ${this.time(best)}`; if (m.textContent !== b) m.textContent = b; m.hidden = !b; e.classList.toggle('late', best != null && s > best); e.classList.toggle('hurry', !!limit && s < Math.min(10, limit)); },
  /** ui.countdown(3): 3, 2, 1, then the start; the promise resolves on the start itself */
  countdown(n = 3, { go } = {}) {
    return new Promise(res => { const step = this.app.test ? 120 : 820, e = this.part('count', '<svg viewBox="0 0 120 120"><circle cx="60" cy="60" r="56"/><circle class="k" cx="60" cy="60" r="56" pathLength="1"/></svg><b></b>'), b = e.querySelector('b'); const tick = i => { if (!e.isConnected) return res(); if (this.$('#card') || this.app.lost) return void setTimeout(() => tick(i), 120); /* a card is open: the count waits */ if (i > 0) { b.textContent = i; again(b); again(e.querySelector('.k')); this.app.audio?.play('count', { pitch: n - i }); this.$('#live').textContent = String(i); setTimeout(() => tick(i - 1), step); } else { e.classList.add('go'); b.textContent = go || this.L.goNow; again(b); this.app.audio?.play('go'); res(); setTimeout(() => { e.id = ''; e.classList.add('gone', 'count'); setTimeout(() => e.remove(), 300); }, 700); } }; tick(n); });
  },
  /** ui.medal({ rank: 0..3, title, lines, best, actions: [{ id, label }] }) -> id of the button pressed. lines: 'text' | [label, value] | { label, value } */
  medal({ rank = 0, title = '', lines = [], best, record, actions } = {}) {
    const L = this.L, A = this.app, acts = actions?.length ? actions : [{ id: 'ok', label: L.cont }], row = l => typeof l === 'string' ? ['', l] : Array.isArray(l) ? l : [l.label ?? '', l.value ?? '']; if (typeof best === 'boolean') { record ??= best; best = null; }
    const name = L['rank' + rank], same = plain(title).trim().toLowerCase() === name.toLowerCase(), said = (record ? lines.filter(l => typeof l !== 'string' || !/^(new|nouveau) /i.test(plain(l).trim())) : lines).map(row), hero = said.findIndex(([a, b]) => !a && plain(b).trim().length <= 12), big = hero < 0 ? '' : said.splice(hero, 1)[0][1], heard = A.audio?.ctx?.currentTime - A.audio?.said?.medal0 < 2.5;
    return new Promise(res => { const c = this.card(`${same ? '' : `<p class="kk"><span>${rich(title)}</span></p>`}<div class="top3"><div class="big">${this.ring(rank)}<p class="pts0"><b>${rich(big || '')}</b></p></div><div><h2>${name}</h2>${said.filter(x => !x[0]).map(x => `<p class="goal">${rich(x[1])}</p>`).join('')}${record ? `<p class="tags"><span class="st">${L.record}</span></p>` : ''}</div></div><dl class="sc">${said.filter(x => x[0]).map(([a, b]) => `<div><dt>${rich(a)}</dt><dd>${rich(b)}</dd></div>`).join('')}${best != null && best !== '' ? `<div><dt>${L.best}</dt><dd>${esc(typeof best === 'number' ? this.time(best) : best)}</dd></div>` : ''}</dl><div class="foot">${acts.map((a, i) => `<button class="btn ${a.kind ?? (i ? i > 1 ? 'line' : 'ghost' : '')}" data-id="${esc(a.id)}">${rich(a.label)}</button>`).join('')}</div>`, { close: false, pause: true, cls: `mn low dfr r${rank} quiet` }); if (!heard) A.audio?.play(rank ? 'medal' : 'page', { rank }); c.querySelector('.foot').onclick = e => { const id = e.target.closest('[data-id]')?.dataset.id; if (id != null) { this.closeCard(); res(id); } }; });
  },
  /** ui.prompt('Land', 'Enter', action?): what a key does right now; null hides it */
  prompt(label, key, on) { if (!label) { this._pr = null; return this.gone('prompt'); } const s = label + '|' + key, e = this.part('prompt', '', 'button'); if (s !== this._pr) { this._pr = s; e.className = 'btn'; e.innerHTML = `<span>${rich(label)}</span>${key && !this.app.touch ? `<kbd>${esc({ Enter: this.L.key_enter, ' ': this.L.key_space, Space: this.L.key_space }[key] || key)}</kbd>` : ''}`; } e.onclick = () => { if (on) on(); else this.app.onKey?.(key === 'Space' ? ' ' : key, { target: document.body, preventDefault() {} }); }; return e; },
  /** ui.gauge('boost', 0..1, { label, icon }): a fine ring that empties and fills; null hides it */
  gauge(id, k, { label, icon: ic = 'wind' } = {}) {
    const G = this._ga ||= {}, dom = 'g-' + id; if (k == null) { delete G[id]; return this.gone(dom); } let g = G[id]; if (!g || !g.e.isConnected) { const e = this.part(dom, `<svg viewBox="0 0 64 64"><circle cx="32" cy="32" r="29"/><circle class="fl" cx="32" cy="32" r="29" pathLength="1"/></svg>${icon(ic)}`); e.classList.add('gauge'); e.setAttribute('role', 'meter'); e.setAttribute('aria-valuemin', 0); e.setAttribute('aria-valuemax', 100); e.setAttribute('aria-label', label ?? this.L.boost); g = G[id] = { e, f: e.querySelector('.fl'), k: -1 }; }
    k = Math.max(0, Math.min(1, k)); if (Math.abs(k - g.k) < 0.004) return; g.f.style.strokeDashoffset = (1 - k).toFixed(3); g.e.classList.toggle('low', k < 0.15); g.k = k; g.e.setAttribute('aria-valuenow', Math.round(k * 100));
  },
  /** hides or shows everything but the 3D scene (photo mode) */
  hud(v) { document.body.classList.toggle('nohud', !v); },
  /** every frame */
  tickPlay() { if (this._sc) this.roll(); },
};
