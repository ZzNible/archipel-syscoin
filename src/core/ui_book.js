// The notebook: every word of the game, one page each. A list and a page side by side on a computer, one after the other on a phone. Mixed into Interface.
import * as CX from '../content/codex.js';
import { icon } from './ui_art.js';
import { esc, rich, plain, fold, fill } from './ui_text.js';
import { FIELD, checkFor } from '../content/field.js';
const CODEX = CX.CODEX, SHARDS = CX['SHARDS'] || [], FAM = ['base', 'bitcoin', 'sentries', 'core', 'zksys', 'pali'], ST = ['mainnet', 'testnet', 'integration', 'design', 'timeless'];
const linksOf = {}; for (const id in CODEX) linksOf[id] = [...(CODEX[id].fr.d + (CODEX[id].fr.x || '')).matchAll(/\[\[([\w-]+)\|/g)].map(m => m[1]).filter(x => CODEX[x] && x !== id);
const near = id => [...new Set([...linksOf[id], ...Object.keys(CODEX).filter(k => linksOf[k].includes(id)), ...Object.keys(CODEX).filter(k => k !== id && CODEX[k].cat === CODEX[id].cat)])].slice(0, 6);

/** words of the notebook */
const W = { fr: { all: 'Tous les états', n: '{n}\u00a0fiches', n1: '1\u00a0fiche', toFind: 'Encore {n} à trouver en volant', got: 'acquise' }, en: { all: 'Every status', n: '{n}\u00a0entries', n1: '1\u00a0entry', toFind: '{n} more to find while flying', got: 'learned' } };

export const Book = {
  /** a word was opened somewhere: it leaves a light mark in the notebook */
  read(id) { const v = this.app.progress.v2 ||= {}; v.read ||= []; if (CODEX[id] && !v.read.includes(id)) { v.read.push(id); this.app.save?.(); } },
  /** learned on its island, or read here when no lesson uses the word */
  knows(id) { const e = CODEX[id], P = this.app.progress; return e?.isle ? !!P.stars[e.isle] : !!P.v2?.read?.includes(id); },
  source(u) { return u ? `<a class="src" href="${u}" target="_blank" rel="noopener">${icon('out')}<span>${this.L.source}${this.colon}${esc(u.replace(/^https?:\/\//, '').replace(/#.*/, '')).replace(/\//g, '/<wbr>')}</span></a>` : ''; },
  /** what is true today of this thing: one word, and the whole scale when it is touched */
  stat(s) { return `<button class="st ${s}" data-scale="${s}">${this.L['st_' + s]}</button>`; },
  /** the way back to the list, on a phone */
  toList() { return `<button class="bl" data-list>${icon('back')}<span>${this.L.backList}</span></button>`; },
  /** id: a word, 'field' for the checks to do for real, or 'field:<check>' for one of them. only: `back` is the one way out (the card underneath is waiting for an answer) */
  codex(id = null, back = null, only = false) {
    const L = this.L, lang = this.app.lang, w0 = W[lang], B = this.bk ||= { fam: 'all', st: 'all', q: '', id: null }, fd = /^field(?::(\w+))?$/.exec(id || ''); if (fd) { B.fam = 'field'; B.st = 'all'; B.q = ''; B.fd = fd[1] || B.fd || FIELD[0].id; id = fd[1] ? id : null; } else if (id) { B.fam = 'all'; B.st = 'all'; B.q = ''; B.id = id; } B.trail = []; const have = ST.filter(s => Object.values(CODEX).some(e => e.status === s));
    const c = this.card(`<div class="book" data-v="${id ? 'entry' : 'list'}"><header><h2>${this.M.book}</h2><label class="srch">${icon('search')}<input type="search" placeholder="${L.search}" aria-label="${L.search}" autocomplete="off" spellcheck="false" value="${esc(B.q)}"></label></header><div class="fams" role="group" aria-label="${this.M.book}">${['all', ...FAM, 'shards', 'field'].map(f => `<button data-f="${f}" aria-pressed="${f === B.fam}">${L['fam_' + f]}</button>`).join('')}</div><div class="two"><div class="col"><div class="bar"><span class="cnt" role="status"></span><label class="stf"><select aria-label="${L.filterBy}"><option value="all">${w0.all}</option>${have.map(s => `<option value="${s}">${L['st_' + s]}</option>`).join('')}</select>${icon('chev')}</label></div><ul class="idx"></ul></div><section class="pr" aria-live="polite"></section></div></div>`, { wide: true, pause: true, back, close: !only, cls: `mn bookc${only ? ' solo' : ''}` });
    const bk = c.querySelector('.book'), idx = c.querySelector('.idx'), pr = c.querySelector('.pr'), q = c.querySelector('input'), sel = c.querySelector('select'), all = Object.keys(CODEX), tr = k => CODEX[k][lang] || CODEX[k].fr;
    const list = () => {
      const w = fold(B.q).split(/\s+/).filter(Boolean), cnt = c.querySelector('.cnt'); c.querySelectorAll('[data-f]').forEach(b => b.setAttribute('aria-pressed', b.dataset.f === B.fam)); sel.value = B.st; sel.parentNode.hidden = !w.length && (B.fam === 'field' || B.fam === 'shards');
      if (B.fam === 'field' && !w.length) { idx.innerHTML = this.fieldList(B.fd); cnt.textContent = L.fieldIntro; return; }
      if (B.fam === 'shards' && !w.length) { const F = this.app.progress.shards, no = SHARDS.length - F.length; cnt.textContent = no ? fill(w0.toFind, { n: no }) : ''; idx.innerHTML = SHARDS.map((s, i) => F.includes(s.id) ? `<li><button data-sh="${i}"><span>${esc(plain(s[lang] || s.fr).slice(0, 74))}…</span></button></li>` : '').join(''); return; }
      const score = k => { const a = fold(tr(k).t), b = fold(plain(tr(k).d + ' ' + (tr(k).x || ''))); return !w.length ? 1 : w.every(x => a.includes(x)) ? 3 : w.every(x => a.includes(x) || b.includes(x)) ? 1 : 0; };
      const R = all.filter(k => (B.fam === 'all' || w.length || CODEX[k].cat === B.fam) && (B.st === 'all' || CODEX[k].status === B.st)).map(k => [k, score(k)]).filter(x => x[1]).sort((a, b) => b[1] - a[1] || (w.length ? 0 : FAM.indexOf(CODEX[a[0]].cat) - FAM.indexOf(CODEX[b[0]].cat))); let last = ''; cnt.textContent = R.length > 1 ? fill(w0.n, { n: R.length }) : R.length ? w0.n1 : '';
      idx.innerHTML = R.map(([k]) => { const e = CODEX[k], got = this.knows(k), h = !w.length && B.fam === 'all' && e.cat !== last ? `<li class="fh">${L['fam_' + e.cat]}</li>` : ''; last = e.cat; return `${h}<li><button data-e="${k}" ${k === B.id ? 'aria-current="true"' : ''}><u class="${e.status}"></u><span>${esc(tr(k).t)}</span>${got ? icon('check') : ''}<em class="sr">${L['st_' + e.status]}${got ? `, ${w0.got}` : ''}</em></button></li>`; }).join('') || `<li class="none">${L.noResult}</li>`;
    };
    const mark = s => { idx.querySelectorAll('[aria-current]').forEach(b => b.removeAttribute('aria-current')); const b = s && idx.querySelector(s); b?.setAttribute('aria-current', 'true'); return b; };
    const show = (k, from) => {
      if (from && B.id && B.id !== k) B.trail.push(B.id); B.id = k; const e = CODEX[k], T = tr(k), f = checkFor(k); this.read(k);
      pr.innerHTML = `${this.toList()}<article class="en"><p class="kk"><span>${L['fam_' + e.cat]}</span>${this.stat(e.status)}</p><h3>${esc(T.t)}</h3><p class="dt">${rich(T.d)}</p>${T.x ? `<p class="exm"><b>${L.inPractice}</b>${rich(T.x)}</p>` : ''}<div class="al"><b>${L.seeAlso}</b><div>${near(k).map(x => `<button data-term="${x}">${esc(tr(x).t)}</button>`).join('')}</div></div><div class="lns">${f ? this.line(f.id, 'lens', esc(f[lang].t), L.fieldTitle, { at: 'fd' }) : ''}${e.isle ? this.line(e.isle, 'map', esc(this.name(e.isle)), L.toIsle, { at: 'isle' }) : ''}</div>${this.source(e.src)}</article>`;
      pr.scrollTop = 0; const cur = mark(`[data-e="${k}"]`); if (from !== 'pick') cur?.scrollIntoView({ block: 'nearest' });
    };
    const shard = i => { const s = SHARDS[i]; B.id = null; pr.innerHTML = `${this.toList()}<article class="en"><p class="kk"><span>${L.shard}</span></p><p class="dt">${rich(s[lang] || s.fr)}</p>${this.source(s.src)}</article>`; pr.scrollTop = 0; mark(`[data-sh="${i}"]`); };
    const field = k => { B.fd = k; B.id = null; pr.innerHTML = this.fieldPage(k); pr.scrollTop = 0; mark(`[data-fd="${k}"]`); };
    list(); if (fd) field(B.fd); else show(B.id || this.app.level && all.find(k => CODEX[k].isle === this.app.level.id) || 'syscoin'); if (!id) bk.dataset.v = 'list'; idx.querySelector('[aria-current]')?.scrollIntoView({ block: 'nearest' });
    q.oninput = () => { B.q = q.value; list(); idx.scrollTop = 0; }; sel.onchange = () => { B.st = sel.value; list(); idx.scrollTop = 0; }; if (!this.app.touch && !id) q.focus({ preventScroll: true });
    c.addEventListener('click', e => {
      const t = e.target.closest('button,a'); if (!t || t.tagName === 'A') return; const D = t.dataset, snd = n => this.app.audio?.play(n), open = () => { bk.dataset.v = 'entry'; snd('page'); };
      if (D.copy) { e.stopPropagation(); const w = t.querySelector('span'); return this.copy(D.copy, () => { w.textContent = L.copied; t.classList.add('ok'); snd('good'); setTimeout(() => { if (w.isConnected) { w.textContent = L.copyCmd; t.classList.remove('ok'); } }, 1800); }, () => getSelection().selectAllChildren(t.previousElementSibling)); }
      if (D.fd) { e.stopPropagation(); if (B.fam !== 'field') { B.fam = 'field'; B.q = q.value = ''; list(); } field(D.fd); return open(); }
      if (D.f) { B.fam = D.f; B.q = q.value = ''; if (D.f === 'shards' || D.f === 'field') B.st = 'all'; list(); idx.scrollTop = 0; if (D.f === 'field' && innerWidth > 720) field(B.fd ||= FIELD[0].id); } else if (D.e) { show(D.e, 'pick'); open(); e.stopPropagation(); } else if (D.sh) { shard(+D.sh); open(); e.stopPropagation(); }
      else if (D.term) { e.stopPropagation(); show(D.term, 'link'); open(); } else if (D.list !== undefined) { if (B.trail.length) show(B.trail.pop()); else { bk.dataset.v = 'list'; idx.querySelector('[aria-current]')?.focus({ preventScroll: true }); } } else if (D.scale) { e.stopPropagation(); this.scale(D.scale, t); } else if (D.isle) { const k = D.isle; const A = this.app; this.closeCard(); if (A.level?.id !== k || A.express.on || A.ctx?.defi) A.goTo(k); /* a challenge or the short version only borrows the island */ }
    });
  },
};
