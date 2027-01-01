// The network plan, seen at a glance: the machine drawn on a card from the player to Bitcoin, with the same colours and the same chains as the model. A touch on a part says what it does.
// Opened by the small tower of a lesson, by the pause, and by the plan in 3D (src/plan/), which uses the same words and the same sentences (content/plan.js). Mixed into Interface.
import { icon, medallion } from './ui_art.js';
import { esc, rich } from './ui_text.js';
import { state } from './ui_lesson.js';
import { PARTS, PLAN } from '../content/plan.js';

/** the picture is 360 x 350. For each row: top and height of what can be touched, colour of its plate, the layer written on it */
const W = 360, H = 350, ROWS = [['you', 0, 50, '#8a5a08', ''], ['zk', 56, 56, '#ad2b7e', 'L2'], ['nevm', 124, 68, '#5636b4', 'L1'], ['core', 196, 68, '#1546b8', 'L1'], ['btc', 280, 70, '#a9500c', '']], SIDE = [['sentry', 124, 68], ['node', 196, 68]], RIGHT = 296;
/** middle of each row of blocks, side of a block, where they are; the last one is still being filled */
const RUN = { zk: [84, 23, [122, 152, 182, 212, 242, 272, 302, 332]], nevm: [158, 36, [128, 175, 222, 269]], core: [230, 36, [128, 175, 222, 269]], btc: [315, 48, [134, 201, 268, 336]] }, GLASS = { zk: ['#f490cb', '#e2479f', '#a3186c'], nevm: ['#b9a2ff', '#7d55f0', '#4a24b4'], core: ['#7fbcff', '#1f7bf5', '#0a47b0'], btc: ['#ffc07a', '#f6861f', '#bd5806'] };

const steel = d => `<path class="s0" d="${d}"/><path class="s1" d="${d}"/>`, ring = (x, y, a, b) => `M${x - a} ${y}a${a} ${b} 0 1 0 ${2 * a} 0a${a} ${b} 0 1 0 ${-2 * a} 0`;
/** a chain between two points: links seen from the front and from the side, in turn */
const chain = (x0, y0, x1, y1) => { const L = Math.hypot(x1 - x0, y1 - y0), n = Math.max(1, Math.round(L / 6.6)) | 1, flat = Math.abs(x1 - x0) > Math.abs(y1 - y0), ux = (x1 - x0) / L, uy = (y1 - y0) / L; let d = ''; for (let i = 0; i < n; i++) { const k = (i + 0.5) / n, x = +(x0 + (x1 - x0) * k).toFixed(1), y = +(y0 + (y1 - y0) * k).toFixed(1); d += i % 2 ? ring(x, y, flat ? 4.6 : 2.8, flat ? 2.8 : 4.6) : `M${(x - ux * 3.6).toFixed(1)} ${(y - uy * 3.6).toFixed(1)}l${(ux * 7.2).toFixed(1)} ${(uy * 7.2).toFixed(1)}`; } return steel(d); };
const dots = d => `<path class="dt" d="${d}"/>`, block = (k, x, y, s) => `<use href="#pm-${k}" x="${x - s / 2}" y="${y - s / 2}" width="${s}" height="${s}"/>`;
/** a block of glass on a grid of 40: its colour, a bright edge, a light in the corner, three payments at the bottom */
const glass = (k, [a, b, c]) => `<linearGradient id="pm-g-${k}" x1=".1" y1="0" x2=".8" y2="1"><stop stop-color="${a}"/><stop offset=".5" stop-color="${b}"/><stop offset="1" stop-color="${c}"/></linearGradient><symbol id="pm-${k}" viewBox="0 0 40 40"><rect width="40" height="40" rx="8.5" fill="url(#pm-g-${k})"/><rect x="3" y="3" width="34" height="34" rx="6" fill="#fff" fill-opacity=".1" stroke="#fff" stroke-opacity=".6" stroke-width="1.3"/><path d="M7.5 14V11a3.5 3.5 0 0 1 3.5-3.5h11" fill="none" stroke="#fff" stroke-opacity=".9" stroke-width="2.3" stroke-linecap="round"/>${PEARLS}</symbol>`;
const PEARLS = [[12.2, 30], [20.6, 31], [28.6, 29.8]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="4.7" fill="url(#pm-p)"/>`).join('');
const DEFS = `<defs><radialGradient id="pm-p" cx=".36" cy=".3" r=".8"><stop stop-color="#fff"/><stop offset=".6" stop-color="#f1f4f9"/><stop offset="1" stop-color="#b9c4d8"/></radialGradient><radialGradient id="pm-y" cx=".36" cy=".3" r=".8"><stop stop-color="#ffecb8"/><stop offset=".6" stop-color="#ffb72e"/><stop offset="1" stop-color="#e58a0c"/></radialGradient>${Object.entries(GLASS).map(([k, c]) => glass(k, c)).join('')}<symbol id="pm-new" viewBox="0 0 40 40"><rect x="1" y="1" width="38" height="38" rx="8" style="fill:var(--nw);stroke:var(--nl)" stroke-width="1.7"/><path d="M7.5 14V11a3.5 3.5 0 0 1 3.5-3.5h11" fill="none" stroke="#fff" stroke-width="2.3" stroke-linecap="round"/></symbol></defs>`;
/** a lantern of glass, a computer, and the padlock that the Sentries close */
const LAMP = '<path class="s0" d="M320 137a8 8 0 0 1 16 0"/><rect x="315" y="138" width="26" height="4" rx="2" fill="#8d6b36"/><rect x="317" y="142" width="22" height="21" rx="4" fill="#bff5e3" stroke="#17b48a" stroke-width="2"/><path d="M328 146c3.6 4 4.6 6.2 4.6 8.4a4.6 4.6 0 0 1-9.2 0c0-2.2 1-4.4 4.6-8.4z" fill="#17b48a"/><rect x="315" y="163" width="26" height="4" rx="2" fill="#8d6b36"/>', PADLOCK = (x, y) => `<g transform="translate(${x} ${y})"><circle r="9.5" fill="#0c9c77"/><path d="M-3-1v-2.2a3 3 0 0 1 6 0V-1" fill="none" stroke="#fff" stroke-width="1.7"/><rect x="-4.6" y="-1.2" width="9.2" height="6.6" rx="1.7" fill="#fff"/></g>`;
const PC = '<rect x="311" y="209" width="34" height="23" rx="4" fill="#1546b8"/><rect x="314" y="212" width="28" height="17" rx="2" fill="#d9e8ff"/><path d="M318 217h9M318 221h16M318 225h12" stroke="#1f6bff" stroke-width="1.8" stroke-linecap="round"/><path d="M306 236h44" stroke="#66748d" stroke-width="3.4" stroke-linecap="round"/>';

/** the whole machine. Steel for what works today, dots for what is being prepared */
function picture() {
  const run = p => { const [y, s, X] = RUN[p]; return X.map((x, i) => `${i ? chain(X[i - 1] + s / 2 - 1.5, y, x - s / 2 + 1.5, y) : ''}`).join('') + X.map((x, i) => block(i === X.length - 1 ? 'new' : p, x, y, s)).join(''); }, N = RUN.nevm, C = RUN.core, B = RUN.btc, Z = RUN.zk;
  return `<svg viewBox="0 0 ${W} ${H}" aria-hidden="true">${DEFS}${dots(`M245.5 ${Z[0] + 14}V185L231 ${C[0] - 20}`)}${dots(`M181 ${Z[0] + 14}V${N[0] - 20}`)}${N[2].map(x => chain(x - 7, N[0] + 18, x - 7, C[0] - 18)).join('')}${chain(208, B[0] - 24, 214, C[0] + 18)}${dots(`M145 ${B[0] - 27}L166 ${C[0] + 24}`)}
    <g class="r-you"><path class="s0" d="${ring(119, 25, 8.5, 8.5)}M128 25h29M151 25v6.5M157 25v8"/><path class="s1 k1" d="${ring(119, 25, 8.5, 8.5)}M128 25h29M151 25v6.5M157 25v8"/><circle cx="192" cy="25" r="12" fill="url(#pm-y)"/><path d="M181 28q11 5 22 0" fill="none" stroke="#fff" stroke-opacity=".75" stroke-width="1.6" stroke-linecap="round"/></g>
    <g class="r-zk">${run('zk')}</g><g class="r-nevm">${run('nevm')}</g><g class="r-core">${run('core')}</g><g class="r-btc">${run('btc')}</g><g class="r-sentry"><rect class="lk" x="152.5" y="207.5" width="45" height="45" rx="12.5"/>${PADLOCK(197, 209)}${LAMP}${PADLOCK(340, 143)}</g><g class="r-node">${PC}</g></svg>`;
}

/** what is said about one part: where it stands today, what it does, gets and gives, and the way to its island. The card and the plan in 3D say it with the same words */
export const about = (ui, p, isle) => { const P = ui.P, L = ui.L, { isle: k, st } = PARTS[p]; return `<header><h3>${esc(P[p + '_n'])}</h3><small>${P[p + '_l']}</small>${state(st, L['s_' + st], 'button', `data-state="${st}" data-snd="page"`)}</header><p class="do">${rich(P[p + '_d'])}</p><dl><div data-w="g"><dt>${P.gets}</dt><dd>${rich(P[p + '_g'])}</dd></div><div data-w="v"><dt>${P.gives}</dt><dd>${rich(P[p + '_v'])}</dd></div></dl>${P[p + '_t'] ? `<p class="nt">${icon('info')}<span>${rich(P[p + '_t'])}</span></p>` : ''}${isle ? `<div class="lns"><button class="ln" data-go="${k}">${medallion(k)}<span><b>${esc(ui.name(k))}</b><small>${L.toIsle}</small></span>${icon('chev', 'to')}</button></div>` : ''}`; };
/** what a chain of steel and a line of dots mean */
export const legend = P => `<p class="pm-l"><span><svg viewBox="0 0 34 12" aria-hidden="true">${chain(1, 6, 33, 6)}</svg>${P.steel}</span><span><svg viewBox="0 0 34 12" aria-hidden="true">${dots('M4 6H32')}</svg>${P.dots}</span></p>`;

export const Plan = {
  /** the words of the plan, in the present language */
  get P() { return PLAN[this.app.lang]; },
  /** the plan, from a menu: in 3D when nothing is being played, on a card in the middle of a lesson, which waits behind */
  seePlan(back) { const A = this.app; if (A.tour && !A.embed && /^(title|fly)$/.test(A.mode)) { this.closeCard(true); A.tour.start(); } else this.plan(null, back); },
  /** on: the part to open, as for the tower ('l1' = both halves of layer 1). back: what the round arrow does, when another card has opened this one */
  plan(on = null, back = null) {
    const A = this.app, L = this.L, P = this.P, here = this._fl || null, lesson = A.mode === 'level' && !A.ctx?.tour, free = !lesson && !A.embed; let at = PARTS[on] ? on : here || 'core';
    const own = p => p === here || here === 'l1' && (p === 'nevm' || p === 'core'), lit = p => p === at || at === 'l1' && (p === 'nevm' || p === 'core'), pc = v => `${(v * 100).toFixed(2)}%`, name = p => P[p + '_n'], tag = `<em>${L.here}</em>`;
    const button = (p, y, h, x, w, inside, cls = '') => `<button class="pm-r ${cls}" data-r="${p}" aria-controls="pm-d" style="left:${pc(x / W)};width:${pc(w / W)};top:${pc(y / H)};height:${pc(h / H)}"${own(p) ? ' aria-current="true"' : ''}>${inside}</button>`;
    const rows = ROWS.map(([p, y, h, col, l]) => button(p, y, h, 0, p === 'nevm' || p === 'core' ? RIGHT - 4 : W, `<span class="pm-p" style="background:${col}">${l ? `<small>${l}</small>` : ''}${p === 'you' ? 'Pali' : name(p)}</span>${here === p || here === 'l1' && p === 'nevm' ? tag : ''}${p === 'you' ? `<u>${P.pay}</u>` : ''}`)).join('') + SIDE.map(([p, y, h]) => button(p, y, h, RIGHT, W - RIGHT, `<b>${esc(name(p).replace(/^(Les|The) /, '').replace(/^./, m => m.toUpperCase()))}</b>`, 'pm-s')).join('');
    const c = this.card(`<h2>${P.plan}</h2><div class="scr"><div class="pm"><div class="pm-m" role="group" aria-label="${esc(P.planD)}"><i class="pm-g" style="top:${pc(118 / H)};height:${pc(152 / H)}"></i>${rows}${picture()}</div><div class="pm-x"><div id="pm-d" class="pm-d" aria-live="polite"></div></div></div></div><div class="foot"><button class="btn" ${free && !A.ctx?.tour && A.tour ? 'data-3d' : 'data-close'}>${free && !A.ctx?.tour && A.tour ? `${P.in3d}${icon('next')}` : L.back}</button>${legend(P)}</div>`, { wide: true, pause: true, back, cls: 'mn planc' }), D = c.querySelector('#pm-d');
    const open = (p, by) => {
      at = p; for (const b of c.querySelectorAll('[data-r]')) b.setAttribute('aria-expanded', lit(b.dataset.r)); c.querySelector('.pm-m').dataset.on = p; D.innerHTML = about(this, p, free);
      if (by) { const s = c.querySelector('.scr'), box = s.getBoundingClientRect(), d = D.getBoundingClientRect(); if (d.top > box.bottom - 120) s.scrollBy({ top: Math.min(d.top - box.top - 12, d.bottom - box.bottom + 12), behavior: this.calm ? 'auto' : 'smooth' }); } this.fitCard();
    };
    open(at); if (!A.touch) c.querySelector(`[data-r="${at === 'l1' ? 'nevm' : at}"]`)?.focus({ preventScroll: true });
    c.addEventListener('click', e => { const r = e.target.closest('[data-r]'), s = e.target.closest('[data-state]'), g = e.target.closest('[data-go]'); if (s) { e.stopPropagation(); return this.scale(s.dataset.state, s); } if (r) open(r.dataset.r, true); if (g) { this.closeCard(); A.goTo(g.dataset.go); } if (e.target.closest('[data-3d]')) { this.closeCard(); A.tour.start(); } });
    c.relang = () => this.plan(at, back); return c;
  },
};
