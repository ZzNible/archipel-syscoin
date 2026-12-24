// "For real": the notebook of checks kept in the codex, the door to the other illustrated guide, what a finished chapter leads to, and the quay of a game opened inside another page. Mixed into Interface.
import { FIELD, JAG, checkOf, deeperOf } from '../content/field.js';
import { icon, lantern, medallion, ISLE } from './ui_art.js';
import { esc, rich, line, fill } from './ui_text.js';
const LV = ['', 'globe', 'term', 'node'], host = u => u.replace(/^https?:\/\//, '').replace(/[/?#].*/, '');

export const Field = {
  /** the other guide, about the same island: always presented as somebody else's work */
  jag(isle, note = true) { const L = this.L, l = this.app.lang, J = JAG[isle]; if (!J) return ''; return `<a class="jag" href="${esc(J[l] || J.fr)}" target="_blank" rel="noopener" title="${L.jagNote}"><i>${icon('out')}</i><span><b>${line(L.jagLine)}</b><em>${esc(J.t[l] || J.t.fr)}</em>${note ? `<small>${L.jagShort}</small>` : ''}</span></a>`; },
  /** the pages of the notebook, from the easiest to the most demanding */
  fieldList(cur) {
    const L = this.L, l = this.app.lang; return [1, 2, 3].map(v => `<li class="fh">${icon(LV[v])}${L['lvl' + v]}</li>` + FIELD.filter(f => f.lvl === v).map(f => `<li><button data-fd="${f.id}" class="fdl" ${f.id === cur ? 'aria-current="true"' : ''}>${medallion(f.isle)}<span>${esc(f[l].t)}</span><u class="st-${f.status}">${icon(f.status)}</u></button></li>`).join('')).join('') + `<li class="fh">${icon('out')}${L.jagLine.split(/\s*: /)[0]}</li><li><button data-fd="jag" class="fdl" ${cur === 'jag' ? 'aria-current="true"' : ''}><span class="md jm">${icon('book', 'em')}</span><span>${L.jagLine.split(/\s*: /)[1].replace(/^./, c => c.toUpperCase())}</span><u></u></button></li>`;
  },
  fieldPage(id) {
    const L = this.L, A = this.app, l = A.lang, back = `<button class="bl" data-list>${icon('back')}<span>${L.backList}</span></button>`;
    if (id === 'jag') return `${back}<div class="en fd"><div class="eh"><span class="fam f-field">${icon('out')}${L.fam_field}</span></div><h3>${line(L.jagLine)}</h3><p class="see"><span>${L.jagNote}</span></p><ul class="jl">${A.order.filter(k => JAG[k]).map(k => `<li><a href="${esc(JAG[k][l] || JAG[k].fr)}" target="_blank" rel="noopener">${medallion(k)}<span><small>${esc(this.name(k))}</small><b>${esc(JAG[k].t[l] || JAG[k].t.fr)}</b></span>${icon('out')}</a></li>`).join('')}</ul></div>`;
    const f = FIELD.find(x => x.id === id) || FIELD[0], T = f[l] || f.fr;
    return `${back}<div class="en fd"><div class="eh"><span class="fam f-field">${icon(LV[f.lvl])}${L['lvl' + f.lvl]}</span><button class="chipst st-${f.status}" data-scale="${f.status}">${icon(f.status)}<span>${L['st_' + f.status]}</span></button></div><h3>${esc(T.t)}</h3><p class="dt">${rich(T.d)}</p>
      ${f.cmd ? f.cmd.split('\n').map(x => `<div class="cmd ${x.length > 60 ? 'lg' : ''}"><code>${x.split(' ').map(t => `<s>${esc(t)}</s>`).join(' ')}</code><button data-copy="${esc(x)}">${icon('copy')}<span>${L.copyCmd}</span></button></div>`).join('') : ''}${f.url ? `<a class="btn ghost op" href="${esc(f.url)}" target="_blank" rel="noopener"><span>${fill(L.openAt, { s: esc(host(f.url)) })}</span>${icon('out')}</a>` : ''}${(f.more || []).map(m => `<a class="opm" href="${esc(m.url)}" target="_blank" rel="noopener">${icon('out')}<span>${esc(m[l] || m.fr)}</span></a>`).join('')}
      <p class="see"><b>${icon('eye')}${L.seeIt}</b><span>${rich(T.see)}</span></p><footer><button class="toi" data-isle="${f.isle}">${medallion(f.isle)}<span><small>${esc(this.name(f.isle))}</small><b>${L.toIsle}</b></span>${icon('chev')}</button>${this.jag(f.isle, false)}${this.source(f.src)}</footer></div>`;
  },
  /** under the recap of a chapter: the challenge of the island, the check to do for real, the same idea told by somebody else */
  further(id) {
    const L = this.L, A = this.app, T = this.defiText(id), f = checkOf(id), f2 = deeperOf(id); if (A.embed) return T ? `<section class="fur one">${this.dareTicket(id, T)}</section>` : '';
    return `<section class="fur">${T ? this.dareTicket(id, T) : ''}${f ? `<div class="cks"><button class="ck" data-field="${f.id}" data-snd="page"><i>${icon('lens')}</i><span><b>${L.fieldTitle}</b><em>${esc(f[A.lang].t)}</em><small>${id === 'ancre' ? line(L.fieldNo) : L['lvl' + f.lvl]}</small></span></button>${f2 ? `<button class="ck2" data-field="${f2.id}" data-snd="page"><span><b>${L.further}${this.colon}</b>${esc(f2[A.lang].t)}</span>${icon(LV[f2.lvl])}</button>` : ''}</div>` : ''}${this.jag(id)}</section>`;
  },
  dareTicket(id, T) { const L = this.L, S = ISLE[id]; return `<button class="dtk" data-id="defi" data-snd="page" style="--mc:${S.c};--md:${S.d}"><span class="alc">${this.hooks(id)}</span><span class="dk2"><small>${L.challenge}</small><b>${esc(T._title)}</b><em>${this.record(id).plays ? this.nextGoal(id) : L.sameMove}</em></span><span class="btn">${L.takeDefi}${icon('next')}</span></button>`; },
  // ---------- inside another page ----------
  /** the one way out of a game opened in a frame: the whole archipelago, in a new tab */
  fullLink(id, cls = '') { const L = this.L, at = this.address() || location.href.split('#')[0].replace(/([?&])embed(=[^&]*)?&?/, '$1').replace(/[?&]$/, ''); return `<a class="${cls}" href="${esc(at)}${id ? '#' + id : ''}" target="_blank" rel="noopener" aria-label="${L.fullGame}. ${L.fullGameD}">`; },
  /** between two games in a frame: play again, try the challenge, or open the whole game */
  harbor(id) {
    const L = this.L, A = this.app, T = A.levels[id].text[A.lang], D = this.defiText(id), n = A.progress.stars[id] || 0, S = ISLE[id];
    this.show('top', false); const c = this.card(`<div class="dfh">${medallion(id)}</div><p class="kick">${L.unofficial}</p><h2>${esc(T._name)}</h2><p class="rule">${esc(T._teach)}</p><div class="stars" role="img" aria-label="${n} ${L.of} 3 ${L.stars}">${[0, 1, 2].map(i => lantern(i < n)).join('')}</div><div class="foot"><button class="btn" data-e="isle">${n ? L.replayStory : L.playStory}${icon('next')}</button>${D ? `<button class="btn ghost" data-e="defi">${icon('medal')}<span>${line(D._title)}</span></button>` : ''}</div>${this.fullLink(id, 'fgo')}${icon('out')}<span><b>${L.fullGame}</b><small>${L.fullGameD}</small></span></a>`, { close: false, cls: 'mid hbr quiet' });
    c.style.setProperty('--mc', S.c); c.style.setProperty('--md', S.d); c.addEventListener('click', e => { const k = e.target.closest('[data-e]')?.dataset.e; if (!k) return; this.closeCard(); this.show('top', true); if (k === 'defi') A.startDefi(id); else A.startLevel(id); }); return c;
  },
};
