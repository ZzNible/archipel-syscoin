// What is written around the machine: the title, the panel that speaks, the bar with the three ways to visit, and the way out. The words are in content/plan.js, the styles in css/plan.css, what a touch does in run.js.
import { icon } from '../core/ui_art.js';
import { esc, rich } from '../core/ui_text.js';
import { about, legend } from '../core/ui_plan.js';

/** the three ways, in the order of the bar: their icon, and what each list holds, with its colour */
const WAYS = [['part', 'tap'], ['pay', 'gem'], ['if', 'hint']];
export const LISTS = { pay: [['ra', 'core'], ['rb', 'nevm'], ['rc', 'zk']], if: [['xa', 'core'], ['xb', 'mint'], ['xc', 'bad'], ['xd', 'zk']] };

export class Panel {
  /** on(what, which): a button was pressed. key(name): a key was used while a button has the focus, true = it did something. out: is there a way out ? */
  constructor(app, on, { key, out = true } = {}) {
    this.app = app; this.ui = app.ui; const P = this.P, d = this.el = document.createElement('section'); d.id = 'tour'; d.setAttribute('aria-label', P.plan); this.el.dataset.at = 'all';
    d.innerHTML = `<div class="tt"><button class="tk" data-t="stop" aria-label="${esc(P.stop)}" hidden>${icon('back')}</button><h2></h2></div><div class="tp"><div class="td pm-d" aria-live="polite"></div><footer class="tf"><button class="mo"></button><button class="tn" data-t="prev" data-snd="" aria-label="${esc(P.prev)}">${icon('back')}</button><button class="go" data-t="next" data-snd="" aria-label="${esc(P.next)}">${icon('next')}</button></footer></div>
      <div class="tb" role="tablist" aria-label="${esc(P.bar)}">${WAYS.map(([w, i]) => `<button role="tab" data-t="${w}">${icon(i)}<span>${P['m_' + w]}</span></button>`).join('')}</div>${out ? `<button class="ic tq" data-t="quit" aria-label="${esc(P.leave)}" data-tip="${esc(P.leave)}">${icon('x')}</button>` : ''}`;
    d.addEventListener('click', e => { const b = e.target.closest('button'); if (!b || b.dataset.term) return; if (b.dataset.state) { e.stopPropagation(); return this.ui.scale(b.dataset.state, b); } if (b.dataset.go) on('go', b.dataset.go); else if (b.dataset.run) on('run', b.dataset.run); else if (b.dataset.t) on(b.dataset.t); });
    d.addEventListener('keydown', e => { if (e.ctrlKey || e.metaKey || e.altKey || !e.target.closest('button')) return; const k = e.key, s = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[k], tab = e.target.closest('[role=tab]'), L = tab ? /^Arrow[LR]/.test(k) && [...d.querySelectorAll('[role=tab]')] : s && [...d.querySelectorAll('[data-run]')], i = L ? L.indexOf(e.target.closest('button')) : -1; if (s && i >= 0) { const b = L[(i + s + L.length) % L.length]; b.focus({ preventScroll: true }); if (tab) b.click(); else app.audio?.play('hover'); } else if (!key?.(k)) return; e.preventDefault(); e.stopPropagation(); }); // the arrows go through a list, or through the three ways; elsewhere they turn the pages
    this.ui.$('#toast').before(d); this.eye = new ResizeObserver(() => { this.size(); app.rig.refit(); }); for (const s of ['.tb', '.tt']) this.eye.observe(this.$(s)); // larger text, or a window of another shape: the picture takes the place that is left
  }
  get P() { return this.ui.P; }
  $(s) { return this.el.querySelector(s); }
  /** the name at the top. back: a script is being played, an arrow goes back to the list. st: where all this stands today */
  title(t, { back = false, st = null } = {}) { this.$('.tk').hidden = !back; const h = this.$('.tt h2'); h.innerHTML = `<span>${esc(t)}</span>${st ? `<small class="st st-${st}">${this.ui.L['s_' + st]}</small>` : ''}`; this.size(); }
  bar(way) { for (const b of this.el.querySelectorAll('[role=tab]')) { b.setAttribute('aria-selected', b.dataset.t === way); } this.el.dataset.way = way; }
  /** what is said about a part, or about the whole machine */
  part(p) {
    const P = this.P, all = p === 'all'; Object.assign(this.el.dataset, { at: p, on: 'part' }); this.title(P.plan); this.bar('part'); this.$('.tf').hidden = false; this.$('[data-t=prev]').hidden = all; this.more(all ? 'share' : 'about', all ? 'share' : 'plus', all && (this.app.embed || !this.ui.address()));
    this.$('.td').innerHTML = all ? `<header><h3>${P.all_n}</h3></header><p class="do">${rich(P.all_d)}</p>${legend(P)}` : about(this.ui, p, !this.app.embed); if (!all) this.$('dl').insertAdjacentHTML('afterend', `<dl class="sh">${['g', 'v'].map(w => `<div data-w="${w}"><dt>${w === 'g' ? P.gets : P.gives}</dt><dd>${esc(P[`${p}_${w}s`])}</dd></div>`).join('')}</dl>`); this.turn();
  }
  /** the machine shows what this part gets (g) or gives (v): the line that says it lights up. null = none */
  lit(way) { for (const d of this.el.querySelectorAll('[data-w]')) d.classList.toggle('on', d.dataset.w === way); }
  /** the small link at the foot of the panel: everything about this part, or the address of the plan (when this page has one) */
  more(t, i, off) { const b = this.$('.mo'); b.dataset.t = t; b.dataset.snd = t === 'about' ? 'page' : ''; b.hidden = !!off; b.innerHTML = `${icon(i)}<span>${this.P[t]}</span>`; }
  /** the share sheet of a phone, or the clipboard: the link says that it has been copied */
  share() {
    const b = this.$('.mo'), w = b.querySelector('span'), ui = this.ui, txt = `${this.P.shareT}\n${ui.address()}#plan`; ui.send(txt, true, how => { this.app.audio?.play('good'); if (how !== 'copied') return; w.textContent = ui.L.copied; setTimeout(() => { if (w.isConnected) w.textContent = this.P.share; }, 1800); }, () => { ui.byHand(this.$('.tf'), txt); this.size(); });
  }
  /** the payments one can follow, or the experiments. seen: those that are done get a tick */
  list(way, seen) {
    const P = this.P, L = LISTS[way], done = L.every(([k]) => seen.has(k)); Object.assign(this.el.dataset, { at: 'list', on: way }); this.title(P.plan); this.bar(way); this.$('.tf').hidden = true;
    this.$('.td').innerHTML = `<header><h3>${P[way + '_n']}</h3></header>${done ? `<p class="do">${rich(P[way + '_z'])}</p>` : ''}<div class="lns">${L.map(([k, c]) => `<button class="ln" data-run="${k}"><i class="gl ${c}"></i><span><b>${esc(P[k + '_n'])}</b>${P[k + '_s'] ? `<small>${esc(P[k + '_s'])}</small>` : ''}</span>${seen.has(k) ? `<em class="ck" role="img" aria-label="${esc(P.seen)}">${icon('check')}</em>` : icon('chev', 'to')}</button>`).join('')}</div>`; this.turn();
  }
  /** a script is played: the bubble of the lessons speaks, and the panel leaves it its place */
  play(way) { Object.assign(this.el.dataset, { at: 'play', on: way }); this.bar(way); }
  /** new words come with the small movement of a page */
  turn() { const e = this.$('.td'); e.style.animation = 'none'; void e.offsetWidth; e.style.animation = ''; this.$('.tp').scrollTop = 0; this.size(); }
  size() { const b = this.$('.tb'), s = document.body.style, r = this.$('.tt').getBoundingClientRect(); s.setProperty('--tb', `${b.offsetHeight + 20}px`); s.setProperty('--tt', `${Math.max(60, r.bottom).toFixed(0)}px`); const t = this.$('.tp'); t.classList.toggle('rolls', t.scrollHeight > t.clientHeight + 3); this.ui.stale?.(); }
  /** words longer than their place: the arrows up and down move them first. false: nothing left to move that way */
  roll(d) { const t = this.$('.tp'), y = t.scrollTop; if (!t.classList.contains('rolls')) return false; t.scrollTop = y + d * 72; return Math.abs(t.scrollTop - y) > 1; }
  /** the part of the screen that belongs to the machine, in fractions. Beside the words on a wide screen; between the title and the words on a phone, always the same during a script so that the picture does not jump from one bubble to the next */
  room() {
    const h = innerHeight, D = document.documentElement; if (matchMedia('(min-width:561px) and (min-aspect-ratio:1/1)').matches) { const r = h < 481 ? { x0: 0.47, x1: 0.985, y0: 0.03, y1: 0.985 } : { x0: 0.375, x1: 0.965, y0: 0.05, y1: 0.95 }; return D.dataset.hand === 'left' ? { ...r, x0: 1 - r.x1, x1: 1 - r.x0 } : r; }
    const { at } = this.el.dataset, low = this.$('.tb').getBoundingClientRect().top, us = parseFloat(getComputedStyle(D).getPropertyValue('--us')) || 1, p = at === 'play' ? 0 : this.$('.tp').offsetHeight, tall = at === 'list' || at === 'all' ? p : Math.max(p, 176 * us); return { x0: 0.025, x1: 0.975, y0: Math.min(0.2, (this.$('.tt').getBoundingClientRect().bottom + 6) / h), y1: Math.max(0.42, (low - 10 - tall - 8) / h) };
  }
  focus(s) { if (!this.app.touch) this.$(s)?.focus({ preventScroll: true }); }
  off() { this.eye.disconnect(); this.el.remove(); for (const k of ['--tb', '--tt']) document.body.style.removeProperty(k); }
}
