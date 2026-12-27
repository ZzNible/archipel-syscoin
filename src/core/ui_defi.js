// The cards of a challenge: the rule before, the result after. Mixed into Interface.
import { icon, medal, medallion, slotOf, ISLE } from './ui_art.js';
import { esc, rich, plain, fill, fold } from './ui_text.js';

const PLACE = [0, 27, 60, 93]; // where the three medals hang along the rope, in percent
/** the drawing of the gesture: given by the challenge, else read in its own sentence */
const gestureOf = d => { const s = fold(plain(d.how || '')).split(/\.\s/)[0]; return d.gesture || (/balaie|balaye|swipe/.test(s) ? 'swipe' : /gliss|slide|drag|tire|vise|aim|turn|tourne/.test(s) ? 'drag' : /maintien|garde.*appuy|hold/.test(s) ? 'hold' : 'tap'); };

export const Defi = {
  num(n) { return Math.round(n).toLocaleString(this.app.lang === 'fr' ? 'fr-FR' : 'en-US'); },
  /** position of a score on the rope: the medals are evenly spread, whatever the gaps */
  along(v, m) { const M = [0, ...m]; for (let i = 1; i < 4; i++) if (v <= M[i]) return PLACE[i - 1] + (PLACE[i] - PLACE[i - 1]) * Math.max(0, v - M[i - 1]) / Math.max(1, M[i] - M[i - 1]); return Math.min(100, PLACE[3] + 7 * (1 - Math.exp(-(v - M[3]) / M[3] * 4))); },
  /** the rope with its three medals; score: how far it burns; rival: a flag to pass */
  rope(d, score, won) { const m = d.medals, L = this.L; return `<div class="trk" role="img" aria-label="${m.map((v, i) => `${L['rank' + (i + 1)]}${this.colon}${this.num(v)}`).join(', ')}"><i class="rail"><b style="width:${this.along(score, m).toFixed(1)}%"></b></i>${m.map((v, i) => `<span class="tm" style="left:${PLACE[i + 1]}%">${slotOf(i + 1, won > i)}<em>${this.num(v)}</em></span>`).join('')}${d.rival > 0 ? `<u class="rv" style="left:${this.along(d.rival, m).toFixed(1)}%">${icon('flag')}</u>` : ''}</div>`; },
  /** a press that was meant for the game must not close the card that has just opened */
  settle(c) { if (this.calm) return; const f = c.querySelector('.foot'), stop = e => { if (performance.now() - t0 < 520 && (e.type !== 'keydown' || e.key === ' ' || e.key === 'Enter')) { e.preventDefault(); e.stopImmediatePropagation(); } }, t0 = performance.now(); f.classList.add('soon'); for (const n of ['click', 'keydown', 'keyup']) c.addEventListener(n, stop, true); setTimeout(() => { f.classList.remove('soon'); for (const n of ['click', 'keydown', 'keyup']) c.removeEventListener(n, stop, true); }, 540); },

  /** the rule in two sentences, the medals to win, the score to beat. ok() starts the game, ok('leave') gives up */
  briefing(d, ok) {
    const L = this.L, S = ISLE[d.id] || ISLE.observatoire, day = d.daily, kick = day ? L.dailyDefi : d.rival > 0 ? fill(L.rivalSays, { n: this.num(d.rival) }) : L.challenge;
    const c = this.card(`<div class="dfh">${medallion(d.id)}</div><div class="dft"><p class="kick">${d.rival > 0 && !day ? icon('flag') : ''}${esc(kick)}</p>${d.seconds ? `<span>${icon('clock')}${fill(L.sec, { n: d.seconds })}</span>` : ''}${d.statuses.map(k => `<button class="chipst st-${k}" data-scale="${k}">${icon(k)}<span>${L['st_' + k]}</span></button>`).join('')}</div><h2>${rich(d.title)}</h2><p class="rule">${rich(d.rule)}</p><p class="how"><i class="gi ${gestureOf(d)}">${icon(gestureOf(d))}</i><span>${rich(d.how)}</span></p>${this.rope(d, d.best || 0, d.medal || 0)}${d.best ? `<p class="meta"><span class="yb">${L.yourBest}${this.colon}<b>${this.num(d.best)}</b></span></p>` : ''}${d.note ? `<p class="same">${rich(d.note)}</p>` : ''}${day || d.rival > 0 ? `<p class="same">${day ? L.dailyNote : L.sameDraw}</p>` : ''}<div class="foot"><button class="btn" data-snd="page" data-af>${L.ready}${icon('next')}</button><button class="btn line" data-later data-esc>${this.app.embed ? L.close : L.later}</button></div>`, { close: false, cls: 'mid dfb quiet' });
    c.style.setProperty('--mc', S.c); c.style.setProperty('--md', S.d); this.settle(c); c.querySelector('.foot .btn').onclick = () => { this.closeCard(); ok(); }; c.querySelector('[data-later]').onclick = () => { this.closeCard(); ok('leave'); }; c.querySelectorAll('[data-scale]').forEach(s => { s.onclick = e => { e.stopPropagation(); this.scale(s.dataset.scale, s); }; });
  },

  /** the score climbs along the rope, the medals light up on its way, then the best one falls. Resolves with 'again' | 'leave' | 'isle' | 'list' | 'go:...' */
  result(d) {
    const L = this.L, A = this.app, S = ISLE[d.id] || ISLE.observatoire, next = d.medals[d.rank], story = !A.progress.stars[d.id], T = d.rank && !A.embed ? this.tempt(d.id) : null, tags = [d.up > 0 ? L.gotMedal : '', d.record ? L.record : '', d.won ? L.rivalBeaten : ''].filter(Boolean).slice(0, 2), stat = (k, v) => `<div><dt>${k}</dt><dd>${v}</dd></div>`;
    const goal = d.rival > 0 && !d.won && !(next < d.rival) ? fill(L.rivalLost, { n: this.num(d.rival - d.points + 10) }) : next && d.rank && d.points < next * 0.55 ? fill(L.aimFor, { n: this.num(Math.ceil(d.best * 1.12 / 100) * 100) }) : next ? fill(L.toMetal, { n: this.num(next - d.points), m: L['metal' + (d.rank + 1)] }) : L.goldGot;
    const c = this.card(`${d.rank ? '<div class="rays"></div>' : ''}<div class="rsL"><div class="bigm"><span class="ph0">${d.rank ? slotOf(d.rank, false) : medal(0)}</span>${d.rank ? `<span class="fall">${medal(d.rank)}</span>` : ''}</div><p class="kick">${L['rank' + d.rank]}</p><h2>${rich(d.title)}</h2><p class="pts0"><b>0</b><small>${L.points}</small></p>${tags.length ? `<p class="tags">${tags.map(t => `<span class="rec">${t}</span>`).join('')}</p>` : ''}</div>
      <div class="rsR">${this.rope(d, 0, 0)}<p class="goal">${goal}</p><dl class="sc">${d.combo > 1 ? stat(L.streak, this.num(d.combo)) : ''}${d.perfects ? stat(L.perfects, this.num(d.perfects)) : ''}${stat(L.best, this.num(d.best))}</dl>${d.streak ? `<p class="wk">${this.garland(Math.min(7, d.streak))}<small>${this.streakLine(d.streak)}</small></p>` : ''}<div class="learnt">${icon('check')}<span><small>${L.ruleLearned}</small>${rich(d.learn)}${d.note ? ` <em>${rich(d.note)}</em>` : ''}</span></div>${d.wrong?.length ? `<div class="slips"><small>${L.lookAgain}</small>${d.wrong.map(w => `<span>${icon('fresh')}<span>${rich(w.t)}</span></span>`).join('')}</div>` : ''}
      <div class="foot"><button class="btn" data-id="again" data-af>${icon('again')}${L.again2}</button><button class="btn ghost" data-id="share">${icon('share')}<span>${L.dare}</span></button></div><p class="cod">${L.code}${this.colon}<b>${esc(d.code)}</b></p>${T ? `<div class="nxt"><h3>${L.whatNext}</h3>${this.ticket(T)}</div>` : ''}<div class="outs">${story && !(T?.go === 'isle:' + d.id) ? `<button class="btn line" data-id="isle">${L.learnIt}</button>` : ''}${A.embed ? '' : `<button class="btn line" data-id="list">${L.allBoard}</button>`}<button class="btn line" data-id="leave" data-esc>${A.embed ? L.close : L.toSea}</button></div></div>`, { close: false, pause: true, cls: `mid dfr med r${d.rank} quiet` });
    c.style.setProperty('--mc', S.c); c.style.setProperty('--md', S.d); this.settle(c); this.climb(c, d);
    return new Promise(res => { c.addEventListener('click', e => { const b = e.target.closest('[data-id]'), id = b?.dataset.id; if (!id) return; if (id === 'share') return this.dare(d, b); this.closeCard(); res(id); }); });
  },
  /** the phone was turned in the middle of a game: the clock waits. Resolves with 'go' or 'again' (same draw, laid out for this direction) */
  turned() { const L = this.L, c = this.card(`<h2>${L.turnedT}</h2><p class="rule">${L.turnedP}</p><div class="foot"><button class="btn" data-id="again" data-af>${icon('again')}${L.turnedAgain}</button><button class="btn line" data-id="go" data-esc>${L.turnedGo}</button></div>`, { close: false, pause: true, cls: 'mid quiet' }); return new Promise(res => c.querySelector('.foot').addEventListener('click', e => { const id = e.target.closest('[data-id]')?.dataset.id; if (!id) return; this.closeCard(); res(id); })); },
  climb(c, d) {
    const A = this.app, out = c.querySelector('.pts0 b'), bar = c.querySelector('.rail b'), M = [...c.querySelectorAll('.tm')], m = d.medals; let shown = 0, hit = 0, last = 0; const light = i => { M[i].querySelector('svg').outerHTML = medal(i + 1, 'won'); M[i].classList.add('on'); if (!this.calm) { this.sparkle(M[i], 6); A.audio?.play('ring', { pitch: i * 4 }); } };
    const put = v => { out.textContent = this.num(v); bar.style.width = this.along(v, m).toFixed(2) + '%'; while (hit < d.rank && v >= m[hit]) light(hit++); }, land = () => { put(d.points); c.classList.add('done'); this.fitCard(); if (this.calm) { if (!d.rank) return; A.audio?.play('medal', { rank: d.rank }); return; } A.audio?.play(d.rank ? 'medal' : 'page', { rank: d.rank }); if (d.rank) setTimeout(() => { const g = c.querySelector('.fall'); if (g?.isConnected) this.sparkle(g, 10 + d.rank * 5); }, 420); };
    if (this.calm || !d.points) return land(); const t0 = performance.now() + 380, dur = 700 + 260 * d.rank; const step = now => { if (!c.isConnected || c.classList.contains('bye')) return; const k = Math.max(0, Math.min(1, (now - t0) / dur)), v = d.points * (1 - Math.pow(1 - k, 2.4)); if (k > 0 && now - last > 62) { last = now; A.audio?.play('tick', { pitch: Math.round(k * 14) }); } if (v !== shown) put(shown = v); if (k < 1) requestAnimationFrame(step); else land(); }; requestAnimationFrame(step);
  },
  /** where the full game lives, or nothing when this page has no address of its own */
  address() { if (!/^https?:/.test(location.href) || /claudeusercontent|localhost|127\.0\.0\.1/.test(location.host)) return ''; const q = new URLSearchParams(location.search); for (const k of ['embed', 'test', 'nr', 'q']) q.delete(k); const s = String(q); return location.origin + location.pathname + (s ? '?' + s : ''); },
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
