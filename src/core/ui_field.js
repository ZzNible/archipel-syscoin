// "For real": the checks kept in the notebook, the door to the other illustrated guide, what a finished chapter leads to, and the quay of a game opened inside another page. Mixed into Interface.
import { FIELD, JAG, checkOf } from '../content/field.js';
import { icon } from './ui_art.js';
import { esc, rich, line, fill } from './ui_text.js';
const host = u => u.replace(/^https?:\/\//, '').replace(/[/?#].*/, '');

export const Field = {
  /** the other guide, about the same island: always presented as somebody else's work */
  jag(isle) { const L = this.L, l = this.app.lang, J = JAG[isle]; if (!J) return ''; return `<a class="ln" href="${esc(J[l] || J.fr)}" target="_blank" rel="noopener" title="${esc(L.jagNote)}">${icon('book')}<span><b>${esc(J.t[l] || J.t.fr)}</b><small>${line(L.jagLine)}</small></span>${icon('out', 'to')}</a>`; },
  /** the checks, from the easiest to the most demanding */
  fieldList(cur) {
    const L = this.L, l = this.app.lang, at = id => id === cur ? 'aria-current="true"' : ''; return [1, 2, 3].map(v => `<li class="fh">${L['lvl' + v]}</li>` + FIELD.filter(f => f.lvl === v).map(f => `<li><button data-fd="${f.id}" ${at(f.id)}><u class="${f.status}"></u><span>${esc(f[l].t)}</span><em class="sr">${L['st_' + f.status]}</em></button></li>`).join('')).join('') + `<li class="fh">${L.jagLine.split(/\s*: /)[0]}</li><li><button data-fd="jag" ${at('jag')}><u></u><span>${L.jagLine.split(/\s*: /)[1].replace(/^./, c => c.toUpperCase())}</span></button></li>`;
  },
  fieldPage(id) {
    const L = this.L, A = this.app, l = A.lang;
    if (id === 'jag') return `${this.toList()}<article class="en"><p class="kk"><span>${L.fam_field}</span></p><h3>${line(L.jagLine)}</h3><p class="dt">${L.jagNote}</p><div class="lns">${A.order.filter(k => JAG[k]).map(k => `<a class="ln" href="${esc(JAG[k][l] || JAG[k].fr)}" target="_blank" rel="noopener">${icon('book')}<span><b>${esc(JAG[k].t[l] || JAG[k].t.fr)}</b><small>${esc(this.name(k))}</small></span>${icon('out', 'to')}</a>`).join('')}</div></article>`;
    const f = FIELD.find(x => x.id === id) || FIELD[0], T = f[l] || f.fr;
    return `${this.toList()}<article class="en"><p class="kk"><span>${L['lvl' + f.lvl]}</span>${this.stat(f.status)}</p><h3>${esc(T.t)}</h3><p class="dt">${rich(T.d)}</p>
      ${f.cmd ? f.cmd.split('\n').map(x => `<div class="cmd"><code>${esc(x)}</code><button data-copy="${esc(x)}">${icon('copy')}<span>${L.copyCmd}</span></button></div>`).join('') : ''}${f.url ? `<a class="btn op" href="${esc(f.url)}" target="_blank" rel="noopener">${fill(L.openAt, { s: esc(host(f.url)) })}${icon('out')}</a>` : ''}${(f.more || []).map(m => `<a class="src" href="${esc(m.url)}" target="_blank" rel="noopener">${icon('out')}<span>${esc(m[l] || m.fr)}</span></a>`).join('')}
      <p class="exm"><b>${L.seeIt}</b>${rich(T.see)}</p><div class="lns">${this.line(f.isle, 'map', esc(this.name(f.isle)), L.toIsle, { at: 'isle' })}${this.jag(f.isle)}</div>${this.source(f.src)}</article>`;
  },
  /** under the last card of a chapter: the challenge of the island, the check to do for real, the same idea told by somebody else */
  further(id) {
    const L = this.L, A = this.app, T = this.defiText(id), f = !A.embed && checkOf(id); if (!T && !f) return '';
    return `<section class="fur lns">${T ? this.dareTicket(id, T) : ''}${f ? `<button class="ln" data-field="${f.id}" data-snd="page">${icon('lens')}<span><b>${L.fieldTitle}</b><small>${id === 'ancre' ? line(L.fieldNo) /* the link that this island teaches cannot be observed yet: said first */ : esc(f[A.lang].t)}</small></span>${icon('chev', 'to')}</button>${this.jag(id)}` : ''}</section>`;
  },
  dareTicket(id, T) { const L = this.L; return `<button class="ln" data-id="defi" data-snd="page">${icon('medal')}<span><b>${esc(T._title)}</b><small>${this.record(id).plays ? this.nextGoal(id) : L.sameMove}</small></span>${icon('chev', 'to')}</button>`; },
  // ---------- inside another page ----------
  /** the one way out of a game opened in a frame: the whole archipelago, in a new tab */
  fullLink(id, cls = '') { const L = this.L, at = this.address() || location.href.split('#')[0].replace(/([?&])embed(=[^&]*)?&?/, '$1').replace(/[?&]$/, ''); return `<a class="${cls}" href="${esc(at)}${id ? '#' + id : ''}" target="_blank" rel="noopener" aria-label="${L.fullGame}. ${L.fullGameD}">`; },
  /** between two games in a frame: play again, try the challenge, or open the whole game */
  harbor(id) {
    const L = this.L, A = this.app, T = A.levels[id].text[A.lang], D = this.defiText(id), n = A.progress.stars[id] || 0;
    this.show('top', false); const c = this.card(`<p class="kk">${L.unofficial}</p><h2>${esc(T._name)}</h2><p class="sub">${esc(T._teach)}</p><button class="btn full" data-e="isle" data-af>${n ? L.replayStory : L.playStory}${icon('next')}</button><div class="lns">${D ? this.line('defi', 'medal', line(D._title), this.M.defisD, { at: 'e' }) : ''}${this.fullLink(id, 'ln')}${icon('map')}<span><b>${L.fullGame}</b><small>${L.fullGameD}</small></span>${icon('out', 'to')}</a></div>`, { close: false, cls: 'mn dock hbr quiet' });
    c.addEventListener('click', e => { const k = e.target.closest('[data-e]')?.dataset.e; if (!k) return; this.closeCard(); this.show('top', true); if (k === 'defi') A.startDefi(id); else A.startLevel(id); }); return c;
  },
};
