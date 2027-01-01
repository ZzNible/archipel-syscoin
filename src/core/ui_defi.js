// The cards of a challenge: the rule before, the result after. Mixed into Interface.
import { HOME } from '../start/where.js';
import { icon } from './ui_art.js';
import { esc, rich, plain, fill, fold } from './ui_text.js';

/** the drawing of the gesture: given by the challenge, else read in its own sentence */
const gestureOf = d => { const s = fold(plain(d.how || '')).split(/\.\s/)[0]; return d.gesture || (/balaie|balaye|swipe/.test(s) ? 'swipe' : /gliss|slide|drag|tire|vise|aim|turn|tourne/.test(s) ? 'drag' : /maintien|garde.*appuy|hold/.test(s) ? 'hold' : 'tap'); };
/** one third of the ring, a little gap on each side */
const ARC = [0, 1, 2].map(i => { const p = a => { const r = (a - 90) * Math.PI / 180; return `${(24 + 20 * Math.cos(r)).toFixed(2)} ${(24 + 20 * Math.sin(r)).toFixed(2)}`; }; return `M${p(i * 120 + 13)}A20 20 0 0 1 ${p(i * 120 + 107)}`; });
/** short words of these cards */
const W = { fr: { goal: 'Bronze {a}, argent {b}, or {c}', best: 'Ton record\u00a0: {n}' }, en: { goal: 'Bronze {a}, silver {b}, gold {c}', best: 'Your best: {n}' } };

export const Defi = {
  num(n) { return Math.round(n).toLocaleString(this.app.lang === 'fr' ? 'fr-FR' : 'en-US'); },
  /** a medal is a fine ring in three parts: bronze, silver, gold; with the third one the ring has no gap left. part: how far the next one is, 0 to 1 */
  ring(rank, part = 0, cls = '') { return `<svg class="ring ${cls}" viewBox="0 0 48 48" role="img" aria-label="${esc(this.L['rank' + rank])}">${ARC.map((d, i) => { const k = i < rank ? 1 : i === rank ? part : 0; return `<path d="${d}"/><path class="on" d="${d}" pathLength="1" style="stroke-dashoffset:${(1 - k).toFixed(3)}"${k > 0.02 ? '' : ' visibility="hidden"'}/>`; }).join('')}${rank > 2 ? '<circle class="on" cx="24" cy="24" r="20"/>' : ''}</svg>`; },
  /** the ring of a challenge already played: a medal that was won stays won, even if its score has changed since */
  ringOf(best, medals, rank = 0) { const [n, k] = this.along(best, medals); return n < rank ? this.ring(rank) : this.ring(n, k); },
  /** where a score stands between two medals: [medals won, part of the next one] */
  along(v, m) { let i = 0; while (i < 3 && v >= m[i]) i++; const lo = i ? m[i - 1] : 0; return [i, i < 3 ? Math.max(0, v - lo) / Math.max(1, m[i] - lo) : 0]; },
  /** a press that was meant for the game must not close the card that has just opened */
  settle(c) { if (this.calm) return; const f = c.querySelector('.foot'), stop = e => { if (performance.now() - t0 < 520 && (e.type !== 'keydown' || e.key === ' ' || e.key === 'Enter')) { e.preventDefault(); e.stopImmediatePropagation(); } }, t0 = performance.now(); f.classList.add('soon'); for (const n of ['click', 'keydown', 'keyup']) c.addEventListener(n, stop, true); setTimeout(() => { f.classList.remove('soon'); for (const n of ['click', 'keydown', 'keyup']) c.removeEventListener(n, stop, true); }, 540); },

  /** three short lines: the rule, the gesture, what there is to win. ok() starts the game, ok('leave') gives up */
  briefing(d, ok) {
    const L = this.L, w = W[this.app.lang], day = d.daily, kick = day ? L.dailyDefi : d.rival > 0 ? fill(L.rivalSays, { n: this.num(d.rival) }) : L.challenge, [a, b, c0] = d.medals, li = (ic, t, sub) => `<li>${ic}<span>${t}${sub ? `<small>${sub}</small>` : ''}</span></li>`, extra = [day ? L.dailyNote : d.rival > 0 ? L.sameDraw : '', d.note ? rich(d.note) : ''].filter(Boolean).join(' ');
    const c = this.card(`<p class="kk"><span>${esc(kick)}${d.seconds ? ` · ${fill(L.sec, { n: d.seconds })}` : ''}</span></p><h2>${rich(d.title)}</h2><p class="stl">${d.statuses.map(k => this.stat(k)).join('')}</p><div class="scr"><ul class="three">${li(icon('flag'), rich(d.rule))}${li(icon(gestureOf(d)), rich(d.how))}${li(this.ringOf(d.best || 0, d.medals, d.medal), fill(w.goal, { a: this.num(a), b: this.num(b), c: this.num(c0) }), d.best ? fill(w.best, { n: this.num(d.best) }) : '')}</ul>${extra ? `<p class="same">${extra}</p>` : ''}</div><div class="foot"><button class="btn" data-snd="page" data-af>${L.ready}${icon('next')}</button><button class="btn line" data-later data-esc>${this.app.embed ? L.close : L.later}</button></div>`, { close: false, cls: 'mn dock dfb quiet' });
    this.settle(c); c.querySelector('.foot .btn').onclick = () => { this.closeCard(); ok(); }; c.querySelector('[data-later]').onclick = () => { this.closeCard(); ok('leave'); }; c.querySelectorAll('[data-scale]').forEach(s => { s.onclick = e => { e.stopPropagation(); this.scale(s.dataset.scale, s); }; });
  },

  /** the ring closes as the score climbs, then the card is still. Resolves with 'again' | 'leave' | 'isle' | 'list' | 'go:...' */
  result(d) {
    const L = this.L, A = this.app, next = d.medals[d.rank], story = !A.progress.stars[d.id], T = d.rank && !A.embed ? this.tempt(d.id) : null, tags = [d.up > 0 ? L.gotMedal : '', d.record ? L.record : '', d.won ? L.rivalBeaten : ''].filter(Boolean).slice(0, 2), stat = (k, v) => `<div><dt>${k}</dt><dd>${v}</dd></div>`;
    const goal = d.rival > 0 && !d.won && !(next < d.rival) ? fill(L.rivalLost, { n: this.num(d.rival - d.points + 10) }) : next && d.rank && d.points < next * 0.55 ? fill(L.aimFor, { n: this.num(Math.ceil(d.best * 1.12 / 100) * 100) }) : next ? fill(L.toMetal, { n: this.num(next - d.points), m: L['metal' + (d.rank + 1)] }) : L.goldGot;
    const c = this.card(`<p class="kk"><span>${rich(d.title)}</span></p><div class="scr"><div class="top3"><div class="big">${this.ring(0)}<p class="pts0" style="--n:${d.points > 9999 ? 8 : d.points > 999 ? 6.8 : 5}"><b>0</b><small>${L.points}</small></p></div><div><h2>${L['rank' + d.rank]}</h2><p class="goal">${goal}</p>${tags.length ? `<p class="tags">${tags.map(t => `<span class="st">${t}</span>`).join('')}</p>` : ''}</div></div><dl class="sc">${stat(L.best, this.num(d.best))}${d.combo > 1 ? stat(L.streak, this.num(d.combo)) : ''}${d.perfects ? stat(L.perfects, this.num(d.perfects)) : ''}</dl>
      <p class="learnt">${icon('check')}<span>${rich(d.learn)}${d.note ? ` ${rich(d.note)}` : ''}</span></p>${d.wrong?.length ? `<div class="slips"><b>${L.lookAgain}</b>${d.wrong.map(w => `<p>${rich(w.t)}</p>`).join('')}</div>` : ''}${d.streak ? `<p class="wk">${this.garland(Math.min(7, d.streak))}<span>${this.streakLine(d.streak)}</span></p>` : ''}</div>
      <div class="foot"><button class="btn" data-id="again" data-af>${icon('again')}${L.again2}</button><button class="btn ghost" data-id="share">${icon('share')}<span>${L.dare}</span></button></div>${T ? `<div class="lns">${this.ticket(T)}</div>` : ''}<div class="outs">${story && !(T?.go === 'isle:' + d.id) ? `<button class="btn line" data-id="isle">${L.learnIt}</button>` : ''}${A.embed ? '' : `<button class="btn line" data-id="list">${L.allBoard}</button>`}<button class="btn line" data-id="leave" data-esc>${A.embed ? L.close : L.toSea}</button></div><p class="cod">${L.code}${this.colon}<b>${esc(d.code)}</b></p>`, { close: false, pause: true, cls: `mn dock dfr r${d.rank} quiet` });
    this.settle(c); this.climb(c, d);
    return new Promise(res => { c.addEventListener('click', e => { const b = e.target.closest('[data-id]'), id = b?.dataset.id; if (!id) return; if (id === 'share') return this.dare(d, b); this.closeCard(); res(id); }); });
  },
  /** the phone was turned in the middle of a game: the clock waits. Resolves with 'go' or 'again' (same draw, laid out for this direction) */
  turned() { const L = this.L, c = this.card(`<h2>${L.turnedT}</h2><p class="sub">${L.turnedP}</p><div class="foot"><button class="btn" data-id="again" data-af>${icon('again')}${L.turnedAgain}</button><button class="btn line" data-id="go" data-esc>${L.turnedGo}</button></div>`, { close: false, pause: true, cls: 'mn dock quiet' }); return new Promise(res => c.querySelector('.foot').addEventListener('click', e => { const id = e.target.closest('[data-id]')?.dataset.id; if (!id) return; this.closeCard(); res(id); })); },
  climb(c, d) {
    const A = this.app, out = c.querySelector('.pts0 b'), g = c.querySelector('.big .ring'), on = [...g.querySelectorAll('path.on')]; let hit = 0, last = 0, shown = 0; g.setAttribute('aria-label', this.L['rank' + d.rank]);
    const put = v => { const [n, k] = this.along(v, d.medals); out.textContent = this.num(v); on.forEach((p, i) => { const q = i < n ? 1 : i === n ? k : 0; p.style.strokeDashoffset = (1 - q).toFixed(3); p.setAttribute('visibility', q > 0.02 ? 'visible' : 'hidden'); }); while (hit < Math.min(n, d.rank)) { if (!this.calm) A.audio?.play('ring', { pitch: hit * 4 }); hit++; } }, land = () => { put(d.points); if (d.rank > 2) g.insertAdjacentHTML('beforeend', '<circle class="on all" cx="24" cy="24" r="20"/>'); c.classList.add('done'); if (this.calm && !d.rank) return; A.audio?.play(d.rank ? 'medal' : 'page', { rank: d.rank }); };
    if (this.calm || !d.points) return land(); const t0 = performance.now() + 320, dur = 700 + 260 * d.rank, step = now => { if (!c.isConnected || c.classList.contains('bye')) return; const k = Math.max(0, Math.min(1, (now - t0) / dur)), v = d.points * (1 - Math.pow(1 - k, 2.4)); if (k > 0 && now - last > 62) { last = now; A.audio?.play('tick', { pitch: Math.round(k * 14) }); } if (v !== shown) put(shown = v); if (k < 1) requestAnimationFrame(step); else land(); }; requestAnimationFrame(step);
  },
  /** where the full game lives, or nothing when this page has no address of its own */
  address() { if (!/^https?:/.test(location.href) || /claudeusercontent|localhost|127\.0\.0\.1/.test(location.host)) return ''; const q = new URLSearchParams(location.search); for (const k of ['embed', 'test', 'nr', 'q']) q.delete(k); const s = String(q); return HOME + (s ? '?' + s : ''); },
  /** the address of this very game, or a code when the page cannot be linked to */
  dareText(d) { const L = this.L, at = this.address(); return fill(L.dareText, { t: d.title, n: this.num(d.points) }) + '\n' + (at ? `${at}#defi=${d.code}` : fill(L.dareCode, { c: d.code })); },
  /** the share sheet on a phone if it is wanted, else the clipboard, else hand(), which shows the text ready to be copied: a press always gives something. done('shared' | 'copied') */
  send(txt, sheet, done, hand) {
    const now = performance.now(), copy = () => this.copy(txt, () => done('copied'), hand); if (now - (this._sent ?? -1e4) < 700) return; /* the second half of a double tap */ this._sent = now; if (!sheet || !this.app.touch || !navigator.share) return copy();
    try { navigator.share({ text: txt }).then(() => done('shared'), e => { if (e?.name !== 'AbortError') copy(); }); } catch { copy(); }
  },
  dare(d, b) {
    const w = b.querySelector('span') || b, old = this.L.dare, txt = this.dareText(d);
    this.send(txt, true, how => { this.app.audio?.play('good'); if (how !== 'copied') return; w.textContent = this.L.copied; setTimeout(() => { if (w.isConnected) w.textContent = old; }, 1800); }, () => this.byHand(b.closest('.foot'), txt));
  },
  /** the page may not write to the clipboard: the text itself, already selected */
  byHand(after, txt) {
    let f = after.parentNode.querySelector('.hand'); if (!f) { f = document.createElement('label'); f.className = 'hand'; f.innerHTML = `<small>${this.L.byHand}</small><textarea readonly rows="3"></textarea>`; after.after(f); }
    const t = f.querySelector('textarea'); t.value = txt; t.style.height = 'auto'; t.style.height = t.scrollHeight + 4 + 'px'; this.fitCard(); t.focus({ preventScroll: true }); t.setSelectionRange(0, txt.length); f.scrollIntoView({ block: 'center' });
  },
  /** copies a text, even where the clipboard is refused to the page */
  copy(txt, done, fail) { const sel = () => { const t = document.createElement('textarea'), at = document.activeElement; t.value = txt; t.style.cssText = 'position:fixed;opacity:0'; (this.$('#card') || document.body).append(t); t.select(); let ok = false; try { ok = document.execCommand('copy'); } catch { /* nothing more can be done */ } t.remove(); at?.focus?.({ preventScroll: true }); (ok ? done : fail)?.(); }; try { navigator.clipboard.writeText(txt).then(() => done?.(), sel); } catch { sel(); } },
};
