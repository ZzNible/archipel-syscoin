// The map: eight islands along one thread, in three acts, then the observatory. One touch and the boat leaves. Mixed into Interface.
import { icon } from './ui_art.js';
import { esc, fill } from './ui_text.js';
import { ACTS } from '../content/voyage.js';

/** the act of each island. The order inside an act, and the numbers, are those of the voyage (app.order) */
const ACT = Object.fromEntries(ACTS.flatMap((a, i) => a.isles.map(k => [k, i])));
/** what is true today of what each act shows */
const W = {
  fr: { acts: ['En service', 'En service et en test', 'En intégration', ''], next: 'Prochaine étape', done: 'Terminée', todo: 'À faire', sure: 'Partir d’ici\u00a0? Ce chapitre recommencera du début.' },
  en: { acts: ['Live', 'Live and in test', 'In integration', ''], next: 'Next stop', done: 'Done', todo: 'To do', sure: 'Leave from here? This chapter will start again from the beginning.' },
};

export const Chart = {
  /** plural or not: French says "0 île", English "0 islands" */
  many(n) { return this.app.lang === 'fr' ? n > 1 : n !== 1; },
  /** the voyage in one line: a dot for each island, and the golden payment on the next one */
  thread() {
    const A = this.app, M = this.M, O = A.order, st = A.progress.stars, n = A.doneCount(), at = A.allDone() ? O.length - 1 : O.indexOf(A.nextKey());
    return `<div class="thr" role="img" aria-label="${fill(this.many(n) ? M.isles : M.isle1, { n, t: O.length })}">${O.map((k, i) => `${i ? `<i class="${st[O[i - 1]] && (i === at || st[k]) ? 'd' : ''}"></i>` : ''}<b class="${i === at ? 'p' : st[k] ? 'd' : ''}"></b>`).join('')}</div>`;
  },
  map(back) {
    const A = this.app, L = this.L, w = W[A.lang], O = A.order, st = A.progress.stars, nx = A.allDone() ? '' : A.nextKey(), here = A.mode === 'level' ? A.level?.id : '', n = A.doneCount(), acts = [[], [], [], []]; for (const k of O) acts[ACT[k] ?? 3].push(k); let ask = '';
    const tile = k => { const T = A.levels[k].text[A.lang], ok = !!st[k], c = k === nx ? 'next' : ok ? 'ok' : ''; return `<li class="${c}"><i aria-hidden="true">${ok ? icon('check') : O.indexOf(k) + 1}</i><button data-k="${k}" ${k === (nx || O[0]) ? 'data-af' : ''} ${k === here ? 'aria-current="true"' : ''}><span><b>${esc(T._name)}</b><small>${k === here ? L.here : esc(T._teach)}</small></span><em class="sr">${ok ? w.done : k === nx ? w.next : w.todo}</em>${k === nx ? icon('next') : ''}</button></li>`; };
    const c = this.card(`<h2>${L.mapTitle}</h2><div class="scr"><div class="tale">${acts.map((l, i) => l.length ? `<section><h3>${ACTS[i][A.lang].name}${w.acts[i] ? `<small>${w.acts[i]}</small>` : ''}</h3><ol>${l.map(tile).join('')}</ol></section>` : '').join('')}</div></div>`, { wide: true, pause: true, back, cls: `mn mapc${n ? '' : ' first'}` });
    const box = c.querySelector('.scr'), next = c.querySelector('.tale .next'); if (next) box.scrollTop += Math.max(0, next.getBoundingClientRect().bottom - box.getBoundingClientRect().bottom + 30); // the next island is in sight, however small the screen
    c.querySelector('.tale').onclick = e => {
      const b = e.target.closest('[data-k]'), k = b?.dataset.k; if (!k) return; if (k === here && !A.ctx?.defi && !A.ctx?.xp) return this.closeCard();
      if (here && A.ctx?.time > 15 && ask !== k) { ask = k; const s = b.querySelector('small'); s.textContent = w.sure; s.className = 'ask'; return; } // a chapter is being played: ask first
      this.closeCard(); A.goTo(k);
    };
    return c;
  },
};
