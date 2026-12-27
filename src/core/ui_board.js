// The challenges: the one of the day, one for each island, the regattas and a code to type. It also knows what to offer next. Mixed into Interface.
import { icon } from './ui_art.js';
import { esc, fill } from './ui_text.js';
import { dailyState, findCode, medalOf } from '../arcade.js';

/** the words of the board that no longer speak of lanterns */
const W = { fr: { day0: 'Un point par jour joué de suite', next: 'Prochaine île' }, en: { day0: 'One dot for each day played in a row', next: 'Next island' } };

export const Board = {
  /** the words of a challenge in the language of the player */
  defiText(id) { const T = this.app.defis?.[id]?.text; return T ? T[this.app.lang] || T.fr : null; },
  /** what the player has done with a challenge: { best, plays, rank, next, left }. next: the medal to aim at, 0 when it is gold already */
  record(id) {
    const D = this.app.defis[id], S = this.app.progress.v2?.defis?.[id] || {}, best = S.best || 0, rank = Math.max(S.medal || 0, S.plays ? medalOf(D, best) : 0), next = rank < 3 ? rank + 1 : 0, m = D.medals || [1000, 2000, 3000]; return { best, plays: S.plays || 0, rank, next, left: next ? Math.max(10, m[next - 1] - best) : 0, medals: m };
  },
  /** all the medals: { won, of } for the challenges, { race, raceOf } for the regattas */
  tally() { const A = this.app, D = Object.keys(A.defis || {}), R = A.flight?.race?.ids || [], V = A.progress.v2?.race || {}; return { won: D.reduce((s, k) => s + this.record(k).rank, 0), of: D.length * 3, race: R.reduce((s, k) => s + (V[k]?.m || 0), 0), raceOf: R.length * 3 }; },
  /** one plain sentence: what separates the player from the next medal */
  nextGoal(id) { const L = this.L, r = this.record(id); return !r.next ? L.goldGot : !r.plays ? fill(L.firstMetal, { n: this.num(r.medals[0]) }) : fill(L.toMetal, { n: this.num(r.left), m: L['metal' + r.next] }); },
  streakLine(n) { const L = this.L; return n > 1 ? fill(L.streakN, { n }) : n ? L.streak1 : W[this.app.lang].day0; },
  /** the days in a row, one dot for each */
  garland(n) { return `<span class="week" aria-hidden="true">${Array.from({ length: 7 }, (_, i) => `<i class="${i < n ? 'on' : ''}"></i>`).join('')}</span>`; },

  // ---------- what to offer next ----------
  /** the most tempting thing to do now, after the challenge `from` or from the title: { go, kick, title, ic } or null. `go` is understood by App.follow */
  tempt(from) {
    const A = this.app, L = this.L, O = A.order, st = A.progress.stars, D = O.filter(k => A.defis?.[k]), day = dailyState(A, O), all = O.every(k => st[k]), nx = O.find(k => !st[k]), V = A.progress.v2?.race || {}, isle = k => ({ go: 'isle:' + k, kick: W[A.lang].next, title: this.name(k), ic: 'map' }), defi = (k, kick) => ({ go: 'defi:' + k, kick, title: this.defiText(k)._title, ic: 'medal' });
    if (from && !st[from]) return { go: 'isle:' + from, kick: L.tStory, title: this.name(from), ic: 'map' };
    if (!all) return isle(nx); // the story first: the other challenges use words it has not taught yet
    if (day && !day.done && day.id !== from) return { go: 'daily', kick: L.dailyDefi, title: this.defiText(day.id)._title, ic: 'bolt' };
    const near = D.filter(k => k !== from && this.record(k).plays && this.record(k).next).map(k => [k, this.record(k).left / this.record(k).medals[this.record(k).next - 1]]).sort((a, b) => a[1] - b[1]); if (near[0]?.[1] < 0.15) return defi(near[0][0], L.tClose);
    const fresh = D.filter(k => k !== from && st[k] && !this.record(k).plays); if (fresh.length) return defi(fresh[0], L.tFresh);
    const left = D.filter(k => k !== from && !this.record(k).plays); if (left.length) return defi(left[0], L.tFresh); if (near.length) return defi(near[0][0], fill(L.toMetal, { n: this.num(this.record(near[0][0]).left), m: L['metal' + this.record(near[0][0]).next] }));
    const race = (A.flight?.race?.ids || []).find(k => (V[k]?.m || 0) < 3); return race ? { go: 'race:' + race, kick: L.tRace, title: A.flight.race.name(race), ic: 'flag' } : null;
  },
  /** the same thing as a line to touch */
  ticket(T) { return T ? `<button class="ln" data-id="go:${T.go}">${icon(T.ic)}<span><b>${esc(T.title)}</b><small>${esc(T.kick)}</small></span>${icon('chev', 'to')}</button>` : ''; },

  // ---------- the board ----------
  /** app.modes: a list (or a table by id) of { id, name, text, icon, medal, best, start() }; words may be { fr, en }. Games that are not challenges of an island are listed after them */
  challenges(back) {
    const L = this.L, A = this.app, O = A.order.filter(k => A.defis?.[k]), M = this.tally(), day = dailyState(A, A.order), V = A.progress.v2 || {}, R = A.flight?.race, met = !day || !!A.progress.stars[day.id], more = this.modes().filter(m => !m.defi && m.id !== 'regatta'), w = v => v && typeof v === 'object' ? v[A.lang] ?? v.fr ?? '' : v ?? '';
    const tile = (at, id, name, sub, ring) => `<button class="tl" data-${at}="${esc(id)}">${ring}<b>${name}</b><small>${sub}</small></button>`;
    const c = this.card(`<h2>${L.challenges}</h2><div class="scr"><p class="sub">${L.boardIntro}</p>
      ${day ? `<section class="day"><div><p>${L.dailyDefi}</p><h3>${esc(this.defiText(day.id)._title)}</h3><small>${day.best ? fill(L.dailyBest, { n: this.num(day.best) }) : met ? L.dailyNote : fill(L.firstIsle, { isle: esc(this.name(day.id)) })}</small>${day.streak ? `<p class="wk">${this.garland(Math.min(7, day.streak))}<span>${this.streakLine(day.streak)}</span></p>` : ''}</div><button class="btn ${met ? '' : 'ghost'}" data-day data-snd="page">${day.done ? L.dailyAgain : L.playIt}${icon('next')}</button></section>` : ''}
      <h3>${L.isleDefis}<small>${M.won} / ${M.of}</small></h3><div class="tls">${O.map(k => { const r = this.record(k); return tile('m', k, esc(this.defiText(k)._title), r.plays ? this.num(r.best) : esc(this.name(k)), this.ringOf(r.best, r.medals, r.rank)); }).join('')}${more.map(m => tile('x', m.id, esc(w(m.name ?? m.title ?? m.label)), esc(w(m.text ?? m.teach ?? m.desc)), this.ring(+m.medal || 0))).join('')}</div>
      ${R ? `<h3>${L.regattas}<small>${M.race} / ${M.raceOf}</small></h3><div class="tls">${R.ids.map(k => { const r = V.race?.[k]; return tile('r', k, esc(R.name(k)), r ? this.time(r.t) : L.notRun, this.ring(r?.m || 0)); }).join('')}</div>` : ''}
      <form class="code" novalidate><label for="code-i">${L.haveCode}</label><div><input id="code-i" type="text" inputmode="text" autocomplete="off" autocapitalize="off" spellcheck="false" maxlength="400" placeholder="forge.123.4500" aria-describedby="code-e"><button class="btn" data-snd="page" aria-label="${L.codeGo}">${icon('next')}</button></div><p id="code-e" role="status">${L.codeHelp}</p></form></div>`, { wide: true, pause: true, back, cls: 'mn bdc' });
    const go = f => { this.closeCard(); f(); }; c.addEventListener('click', e => { const b = e.target.closest('[data-m],[data-day],[data-r],[data-x]'); if (!b) return; const D = b.dataset; if (D.m) go(() => A.startDefi(D.m)); else if (D.r) go(() => A.startMode('regatta', { id: D.r })); else if (D.x) { const m = more.find(x => String(x.id) === D.x); go(() => (m.start || m.play || m.on)?.call(m, A)); } else go(() => A.startDaily()); });
    const form = c.querySelector('.code'), inp = form.querySelector('input'), err = form.querySelector('#code-e'); form.onsubmit = e => { e.preventDefault(); const d = findCode(inp.value, A.defis); if (d) return go(() => A.startDefi(d.id, { seed: d.seed, rival: d.rival })); err.textContent = L.codeBad; form.classList.add('no'); A.audio?.play('bad'); inp.focus(); form.scrollIntoView({ block: 'nearest' }); }; inp.oninput = () => { if (form.classList.contains('no')) { form.classList.remove('no'); err.textContent = L.codeHelp; } };
    if (!A.touch) (c.querySelector('[data-day]') || c.querySelector('.tl'))?.focus({ preventScroll: true }); return c;
  },
};
