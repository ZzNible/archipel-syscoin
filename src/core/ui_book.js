// The codex: a logbook with two pages. Mixed into Interface.
import * as CX from '../content/codex.js';
import { icon, medallion } from './ui_art.js';
import { esc, rich, plain, fold, fill } from './ui_text.js';
const CODEX = CX.CODEX, SHARDS = CX['SHARDS'] || [], FAM = ['base', 'bitcoin', 'sentries', 'core', 'zksys', 'pali'], ST = ['mainnet', 'testnet', 'integration', 'research', 'timeless'];
const linksOf = {}; for (const id in CODEX) linksOf[id] = [...CODEX[id].fr.d.matchAll(/\[\[([\w-]+)\|/g)].map(m => m[1]).filter(x => CODEX[x] && x !== id);
const near = id => [...new Set([...linksOf[id], ...Object.keys(CODEX).filter(k => linksOf[k].includes(id)), ...Object.keys(CODEX).filter(k => k !== id && CODEX[k].cat === CODEX[id].cat)])].slice(0, 6);

export const Book = {
  /** a word was opened somewhere: it leaves a light mark in the codex */
  read(id) { const v = this.app.progress.v2 ||= {}; v.read ||= []; if (CODEX[id] && !v.read.includes(id)) { v.read.push(id); this.app.save?.(); } },
  knows(id) { return !!this.app.progress.stars[CODEX[id]?.isle]; },
  source(u) { return u ? `<a class="src" href="${u}" target="_blank" rel="noopener">${icon('out')}<span>${this.L.source}${this.colon}${esc(u.replace(/^https?:\/\//, '').replace(/#.*/, '')).replace(/\//g, '/<wbr>')}</span></a>` : ''; },
  codex(id = null, back = null) {
    const L = this.L, B = this.bk ||= { fam: 'all', st: 'all', q: '', id: null }; if (id) { B.fam = 'all'; B.st = 'all'; B.q = ''; B.id = id; } B.trail = []; const have = ST.filter(s => Object.values(CODEX).some(e => e.status === s));
    const c = this.card(`<div class="book" data-v="${id ? 'entry' : 'list'}"><section class="pg pl"><header><h2>${L.codex}</h2><p class="cnt"></p></header><p class="ci">${L.codexIntro}</p><label class="srch">${icon('search')}<input type="search" placeholder="${L.search}" aria-label="${L.search}" autocomplete="off" spellcheck="false" value="${esc(B.q)}"></label><div class="fams" role="group" aria-label="${L.codex}">${['all', ...FAM, 'shards'].map(f => `<button data-f="${f}" class="f-${f}">${icon(f === 'shards' ? 'shard' : f)}<span>${L['fam_' + f]}</span></button>`).join('')}</div><div class="stf" role="group" aria-label="${L.filterBy}">${have.map(s => `<button data-s="${s}" class="st-${s}" aria-label="${L['st_' + s]}" data-tip="${L['st_' + s]}">${icon(s)}</button>`).join('')}</div><ul class="idx"></ul></section><i class="spine"></i><section class="pg pr" aria-live="polite"></section></div>`, { wide: true, pause: true, back, cls: 'bookc' });
    const bk = c.querySelector('.book'), idx = c.querySelector('.idx'), pr = c.querySelector('.pr'), q = c.querySelector('input'), all = Object.keys(CODEX), got = all.filter(k => this.knows(k)).length; c.querySelector('.cnt').textContent = fill(L.gotCount, { n: got, t: all.length });
    const list = () => {
      const w = fold(B.q).split(/\s+/).filter(Boolean), lang = this.app.lang; c.querySelectorAll('[data-f]').forEach(b => b.setAttribute('aria-pressed', b.dataset.f === B.fam)); c.querySelectorAll('[data-s]').forEach(b => b.setAttribute('aria-pressed', b.dataset.s === B.st));
      if (B.fam === 'shards') { const F = this.app.progress.shards; idx.innerHTML = SHARDS.map((s, i) => { const on = F.includes(s.id), t = plain(s[lang] || s.fr); return `<li><button data-sh="${i}" class="${on ? 'got' : 'no'}" ${on ? '' : 'disabled'}><i>${icon('shard')}</i><span>${on ? esc(t.slice(0, 74)) + '…' : L.shardMissing}</span></button></li>`; }).join(''); return; }
      const seen = this.app.progress.v2?.read || [], score = k => { const T = CODEX[k][lang] || CODEX[k].fr, a = fold(T.t), b = fold(plain(T.d)); return !w.length ? 1 : w.every(x => a.includes(x)) ? 3 : w.every(x => a.includes(x) || b.includes(x)) ? 1 : 0; };
      const R = all.filter(k => (B.fam === 'all' || w.length || CODEX[k].cat === B.fam) && (B.st === 'all' || CODEX[k].status === B.st)).map(k => [k, score(k)]).filter(x => x[1]).sort((a, b) => b[1] - a[1]); let last = '';
      idx.innerHTML = R.map(([k]) => { const e = CODEX[k], T = e[lang] || e.fr, h = !w.length && B.fam === 'all' && e.cat !== last ? `<li class="fh">${icon(e.cat)}${L['fam_' + e.cat]}</li>` : ''; last = e.cat; return `${h}<li><button data-e="${k}" class="${this.knows(k) ? 'got' : seen.includes(k) ? 'seen' : ''}" ${k === B.id ? 'aria-current="true"' : ''}><i>${icon('check')}</i><span>${esc(T.t)}</span><u class="st-${e.status}">${icon(e.status)}</u></button></li>`; }).join('') || `<li class="none">${L.noResult}</li>`;
    };
    const show = (k, from) => {
      if (from && B.id && B.id !== k) B.trail.push(B.id); B.id = k; const e = CODEX[k], T = e[this.app.lang] || e.fr, on = this.knows(k), isle = this.name(e.isle); this.read(k);
      pr.innerHTML = `<button class="bl" data-list>${icon('back')}<span>${L.backList}</span></button><div class="en" key="${k}"><div class="eh"><span class="fam f-${e.cat}">${icon(e.cat)}${L['fam_' + e.cat]}</span><button class="chipst st-${e.status}" data-scale="${e.status}">${icon(e.status)}<span>${L['st_' + e.status]}</span></button></div><h3>${esc(T.t)}</h3><p class="dt">${rich(T.d)}</p>${on ? `<span class="stamp">${icon('check')}${L.gotIt}</span>` : ''}<div class="al"><b>${L.seeAlso}</b><div>${near(k).map(x => `<button data-term="${x}">${esc((CODEX[x][this.app.lang] || CODEX[x].fr).t)}</button>`).join('')}</div></div><footer>${e.isle ? `<button class="toi" data-isle="${e.isle}">${medallion(e.isle)}<span><small>${fill(on ? L.gotOn : L.learnOn, { isle })}</small><b>${L.toIsle}</b></span>${icon('chev')}</button>` : ''}${this.source(e.src)}</footer></div>`; pr.scrollTop = 0; idx.querySelectorAll('[aria-current]').forEach(b => b.removeAttribute('aria-current')); const cur = idx.querySelector(`[data-e="${k}"]`); cur?.setAttribute('aria-current', 'true'); if (from !== 'pick') cur?.scrollIntoView({ block: 'nearest' });
    };
    const shard = i => { const s = SHARDS[i]; B.id = null; pr.innerHTML = `<button class="bl" data-list>${icon('back')}<span>${L.backList}</span></button><div class="en sh"><div class="eh"><span class="fam f-shards">${icon('shard')}${L.shard}</span></div><p class="dt">${rich(s[this.app.lang] || s.fr)}</p><footer>${this.source(s.src)}</footer></div>`; };
    list(); show(B.id || this.app.level && all.find(k => CODEX[k].isle === this.app.level.id) || 'syscoin'); if (!id) bk.dataset.v = 'list'; idx.querySelector('[aria-current]')?.scrollIntoView({ block: 'nearest' });
    q.oninput = () => { B.q = q.value; list(); }; if (!this.app.touch) q.focus({ preventScroll: true });
    c.addEventListener('click', e => {
      const t = e.target.closest('button,a'); if (!t || t.tagName === 'A') return; const D = t.dataset, snd = n => this.app.audio?.play(n);
      if (D.f) { B.fam = D.f; B.q = q.value = ''; list(); idx.scrollTop = 0; } else if (D.s) { B.st = B.st === D.s ? 'all' : D.s; if (B.fam === 'shards') B.fam = 'all'; list(); idx.scrollTop = 0; } else if (D.e) { show(D.e, 'pick'); bk.dataset.v = 'entry'; snd('page'); e.stopPropagation(); } else if (D.sh) { shard(+D.sh); bk.dataset.v = 'entry'; snd('page'); e.stopPropagation(); }
      else if (D.term) { e.stopPropagation(); show(D.term, 'link'); bk.dataset.v = 'entry'; snd('page'); } else if (D.list !== undefined) { if (B.trail.length) { show(B.trail.pop()); } else bk.dataset.v = 'list'; } else if (D.scale) { e.stopPropagation(); this.scale(D.scale, t); } else if (D.isle) { const k = D.isle; this.closeCard(); if (this.app.level?.id !== k) this.app.goTo(k); }
    });
  },
};
