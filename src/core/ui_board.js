// The cabinet of medals: the challenge of the day, eight islands, nine regattas and a code to type. It also knows what to offer next. Mixed into Interface.
import { icon, lantern, medal, medallion, slotOf, ISLE } from './ui_art.js';
import { esc, line, fill } from './ui_text.js';
import { dailyState, findCode, medalOf } from '../arcade.js';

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
  /** three hooks: the medals that are won, and the places of the others */
  hooks(id, cls = '') { const r = this.record(id); return `<span class="hk ${cls}" role="img" aria-label="${esc(this.L['rank' + r.rank])}">${[1, 2, 3].map(i => slotOf(i, r.rank >= i, r.next === i ? 'nxm' : '')).join('')}</span>`; },
  streakLine(n) { const L = this.L; return n > 1 ? fill(L.streakN, { n }) : n ? L.streak1 : L.streak0; },
  garland(n) { return `<span class="week" aria-hidden="true">${Array.from({ length: 7 }, (_, i) => lantern(i < n)).join('')}</span>`; },

  raceArt(k) { return k === 'tour' ? `<span class="md">${icon('flag', 'em')}</span>` : medallion(k); },

  // ---------- what to offer next ----------
  /** the most tempting thing to do now, after the challenge `from` or from the title: { go, kick, title, art } or null. `go` is understood by App.follow */
  tempt(from) {
    const A = this.app, L = this.L, O = A.order, st = A.progress.stars, D = O.filter(k => A.defis?.[k]), day = dailyState(A, O), all = O.every(k => st[k]), nx = O.find(k => !st[k]), V = A.progress.v2?.race || {}, isle = k => ({ go: 'isle:' + k, kick: L.tIsle, title: this.name(k), art: medallion(k) }), defi = (k, kick) => ({ go: 'defi:' + k, kick, title: this.defiText(k)._title, art: medallion(k) });
    if (from && !st[from]) return { go: 'isle:' + from, kick: L.tStory, title: this.name(from), art: medallion(from) };
    if (!all) return isle(nx); // the story first: the other challenges use words it has not taught yet
    if (day && !day.done && day.id !== from) return { go: 'daily', kick: L.dailyDefi, title: this.defiText(day.id)._title, art: medallion(day.id) };
    const near = D.filter(k => k !== from && this.record(k).plays && this.record(k).next).map(k => [k, this.record(k).left / this.record(k).medals[this.record(k).next - 1]]).sort((a, b) => a[1] - b[1]); if (near[0]?.[1] < 0.15) return defi(near[0][0], L.tClose);
    const fresh = D.filter(k => k !== from && st[k] && !this.record(k).plays); if (fresh.length) return defi(fresh[0], L.tFresh);
    const left = D.filter(k => k !== from && !this.record(k).plays); if (left.length) return defi(left[0], L.tFresh); if (near.length) return defi(near[0][0], fill(L.toMetal, { n: this.num(this.record(near[0][0]).left), m: L['metal' + this.record(near[0][0]).next] }));
    const race = (A.flight?.race?.ids || []).find(k => (V[k]?.m || 0) < 3); return race ? { go: 'race:' + race, kick: L.tRace, title: A.flight.race.name(race), art: this.raceArt(race) } : null;
  },
  /** the same thing as a ticket to click */
  ticket(T) { return T ? `<button class="tick" data-id="go:${T.go}">${T.art}<span><small>${esc(T.kick)}</small><b>${esc(T.title)}</b></span>${icon('next')}</button>` : ''; },

  // ---------- the board ----------
  /** app.modes: a list (or a table by id) of { id, name, text, icon, medal, best, start() }; words may be { fr, en }. Games that are not challenges of an island are listed after them */
  challenges(back) {
    const L = this.L, A = this.app, O = A.order.filter(k => A.defis?.[k]), M = this.tally(), day = dailyState(A, A.order), V = A.progress.v2 || {}, R = A.flight?.race, nx = A.order.find(k => !A.progress.stars[k]), met = !day || !!A.progress.stars[day.id], more = this.modes().filter(m => !m.defi && m.id !== 'regatta');
    const nic = (k, i) => { const T = this.defiText(k), r = this.record(k), S = ISLE[k]; return `<button class="nic ${r.rank === 3 ? 'full' : ''}" data-m="${k}" style="--i:${i};--mc:${S.c};--md:${S.d}"><span class="alc">${this.hooks(k)}</span>${medallion(k)}<strong>${esc(T._title)}</strong><span class="rl">${line(T._rule.length > 96 && T._rule.match(/^.{30,}?[.!](?= )/)?.[0] || T._rule)}</span><em>${r.plays ? `<b>${this.num(r.best)}</b>` : ''}<span>${this.nextGoal(k)}</span></em></button>`; };
    const today = day ? `<section class="day" style="--mc:${ISLE[day.id].c};--md:${ISLE[day.id].d}"><div class="dm">${medallion(day.id)}</div><div class="dt2"><p class="kick">${L.dailyDefi}</p><h3>${esc(this.defiText(day.id)._title)}</h3><p>${day.best ? `<b>${fill(L.dailyBest, { n: this.num(day.best) })}</b>` : met ? L.dailyNote : fill(L.firstIsle, { isle: esc(this.name(day.id)) })}</p></div><div class="wk">${this.garland(Math.min(7, day.streak))}<small>${this.streakLine(day.streak)}</small></div><button class="btn ${met ? '' : 'ghost'}" data-day data-snd="page">${day.done ? L.dailyAgain : L.playIt}${icon('next')}</button></section>` : '';
    const c = this.card(`<div class="bd"><aside class="bdr"><header class="bdh"><h2>${L.challenges}</h2><p>${L.boardIntro}</p><div class="tot"><b>${M.won}</b><span>/ ${M.of}<small>${L.medalWord}</small></span><u><s style="transform:scaleX(${M.of ? M.won / M.of : 0})"></s></u></div></header>${nx && !A.embed ? this.ticket({ go: 'isle:' + nx, kick: L.tIsle, title: this.name(nx), art: medallion(nx) }) : ''}${today}
      <form class="code" novalidate><label for="code-i">${icon('ticket')}<b>${L.haveCode}</b></label><div><input id="code-i" type="text" inputmode="text" autocomplete="off" autocapitalize="off" spellcheck="false" maxlength="400" placeholder="forge.123.4500" aria-describedby="code-e"><button class="btn" data-snd="page" aria-label="${L.codeGo}">${icon('next')}</button></div><p id="code-e" role="status">${L.codeHelp}</p></form></aside>
      <div class="shelf"><section class="cab" role="group" aria-label="${L.isleDefis}">${O.map(nic).join('')}${more.map((m, i) => { const w = v => v && typeof v === 'object' ? v[A.lang] ?? v.fr ?? '' : v ?? ''; return `<button class="nic" data-x="${esc(m.id)}" style="--i:${i + 8}"><span class="alc">${medal(+m.medal || 0)}</span><strong>${esc(w(m.name ?? m.title ?? m.label))}</strong><span class="rl">${esc(w(m.text ?? m.teach ?? m.desc))}</span></button>`; }).join('')}</section>
      ${R ? `<section class="rgs"><h3>${icon('flag')}${L.regattas}<em>${M.race} / ${M.raceOf}</em></h3><div>${R.ids.map(k => { const r = V.race?.[k]; return `<button data-r="${k}" class="${r ? 'ran' : ''}" title="${esc(R.name(k))}" aria-label="${esc(R.name(k))}, ${r ? `${this.time(r.t)} s, ${L['rank' + (r.m || 0)]}` : L.notRun}">${this.raceArt(k)}<i class="coin c${r?.m || 0}"></i><span>${esc(R.name(k))}</span><em>${r ? this.time(r.t) : icon('flag')}</em></button>`; }).join('')}</div></section>` : ''}</div></div>`, { wide: true, pause: true, back, cls: 'bdc' });
    const go = f => { this.closeCard(); f(); }; c.addEventListener('click', e => { const b = e.target.closest('[data-m],[data-day],[data-r],[data-x],[data-id]'); if (!b) return; const D = b.dataset; if (D.id) go(() => A.follow(D.id)); else if (D.m) go(() => A.startDefi(D.m)); else if (D.r) go(() => A.startMode('regatta', { id: D.r })); else if (D.x) { const m = more.find(x => String(x.id) === D.x); go(() => (m.start || m.play || m.on)?.call(m, A)); } else go(() => A.startDaily()); });
    const form = c.querySelector('.code'), inp = form.querySelector('input'), err = form.querySelector('#code-e'); form.onsubmit = e => { e.preventDefault(); const d = findCode(inp.value, A.defis); if (d) return go(() => A.startDefi(d.id, { seed: d.seed, rival: d.rival })); err.textContent = L.codeBad; form.classList.remove('no'); void form.offsetWidth; form.classList.add('no'); A.audio?.play('bad'); inp.focus(); }; inp.oninput = () => { if (form.classList.contains('no')) { form.classList.remove('no'); err.textContent = L.codeHelp; } };
    if (!A.touch) (c.querySelector('.tick') || c.querySelector('[data-day]') || c.querySelector('.nic'))?.focus({ preventScroll: true }); return c;
  },
};
