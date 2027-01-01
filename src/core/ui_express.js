// What is written around the two-minute version: its name, the thread of the three moves, the hand that shows the move, the last card. Mixed into Interface.
import { words, text } from '../express/text.js';
import { icon } from './ui_art.js';
import { esc, rich, fill } from './ui_text.js';

export const Express = {
  get X() { return words[this.app.lang]; },
  /** 1 min 52 s: seconds alone under a minute */
  span(t) { const X = this.X, m = Math.floor(t / 60), s = String(t % 60); return m ? fill(X.min, { m, s: s.padStart(2, '0') }) : fill(X.sec, { s }); },

  /** its name in large letters, once, over the first picture */
  xpTitle() {
    this.$('#xt')?.remove(); const T = text[this.app.lang], d = document.createElement('div'); d.id = 'xt'; d.className = 'hero'; d.setAttribute('role', 'status');
    d.innerHTML = `<p class="hn" aria-label="${esc(T._name)}">${T._name.match(/[^,]+,?/g).map(w => `<span aria-hidden="true">${esc(w.trim())}</span>`).join(' ')}</p><p>${esc(T._teach)}</p>`; this.el.append(d); setTimeout(() => d.classList.add('out'), 1900); setTimeout(() => d.remove(), 2600);
  },
  /** the way of the payment at the top of the screen: three moves on one thread, the pearl on the one that is played now. 0 takes it away */
  xpSteps(n) {
    let e = this.$('#xs'); if (!n) { this.$('#xt')?.remove(); return e?.remove(); } const X = this.X, at = e?.querySelector('.on i')?.getBoundingClientRect().left; if (!e) { e = document.createElement('div'); e.id = 'xs'; this.el.append(e); } e.dataset.n = n;
    e.innerHTML = `<button class="ic" data-a="menu" aria-label="${this.L.pause}">${icon('menu')}</button><ol aria-label="${esc(X.steps.join(', '))}">${X.steps.map((s, i) => `<li class="${i + 1 < n ? 'ok' : i + 1 === n ? 'on' : ''}" ${i + 1 === n ? 'aria-current="step"' : ''}><i></i><span>${s}</span></li>`).join('')}</ol><button class="ic" data-a="sound" data-snd=""></button>${n === 1 && !this.app.embed ? `<button class="xg" data-a="full" data-snd="page">${X.go}${icon('next')}</button>` : ''}`; this.xpDress(); // somebody who came by this address may have wanted the long voyage: the first move offers it
    const p = e.querySelector('.on i'); if (at !== undefined && !this.calm) p.animate({ transform: [`translateX(${(at - p.getBoundingClientRect().left).toFixed(1)}px)`, 'none'] }, { duration: 1100, easing: 'cubic-bezier(.5,0,.2,1)' }); // the pearl travels from one move to the next
  },
  /** the sound can be cut without opening a card */
  xpDress() { const b = this.$('#xs [data-a=sound]'); if (!b) return; const on = !!this.app.audio?.on; b.innerHTML = icon(on ? 'snd' : 'mute'); b.setAttribute('aria-label', on ? this.L.sound : this.L.soundOff); b.setAttribute('aria-pressed', on); },

  /** the way of the payment steps aside, for the moment when nothing but the scene counts */
  xpQuiet(v) { this.$('#xs')?.classList.toggle('hush', !!v); },

  /** the last card: the answer, the way of the payment with the pearl at its end, one door to the whole story, and a quieter one to the plan of the network. R: { time, best, first, still, back: coming back to it from another card } */
  xpEnd(R) {
    const X = this.X, L = this.L, A = this.app, known = A.doneCount() > 0 || A.progress.seenIntro, quick = R.time < 180, go = `<span>${known && !A.embed ? L.resume : X.full}</span>${icon('next')}`;
    const act = (x, ic, t, more = '') => `<button class="btn line" data-x="${x}" ${more}>${ic ? icon(ic) : ''}<span>${t}</span></button>`, [ask, ...asks] = X.tease.match(/[^?]+\?/g).map(s => s.trim());
    const c = this.card(`<p class="over"><i class="pl"></i><span>${X.kick}</span>${quick ? `<span class="tm" aria-label="${esc(fill(X.time, { t: this.span(R.time) }))}">${icon('clock')}${this.span(R.time)}${!R.first && R.best < R.time ? `<span class="bt">${fill(X.best, { t: this.span(R.best) })}</span>` : ''}</span>` : ''}</p><h2>${X.end}</h2><p class="sub">${R.still ? `${X.why} <b>${X.zero}</b>` : X.why}</p>
      <ul class="facts">${X.pts.map(p => { const [, b, t] = p.match(/^\*\*(.+?)\*\*\s*(.*)$/); return `<li><i>${icon('check')}</i><span><b>${esc(b)}</b> <span>${rich(t)}</span></span></li>`; }).join('')}</ul><p class="cr">${X.note}</p>
      <div class="foot"><p class="then">${rich(ask)} <span>${asks.map(rich).join(' ')}</span></p>${A.embed ? `${this.fullLink('', 'btn full')}${go}</a>` : `<button class="btn full" data-x="full" data-snd="page" data-af>${go}</button>${A.tour ? `<button class="btn ghost full" data-x="plan" data-snd="page">${icon('plan')}<span>${this.P.plan}</span></button>` : ''}`}
      <div class="outs">${act('share', 'share', X.share)}${this.voice ? act('voice', 'say', X.voice, 'data-snd="page"') : ''}${act('again', 'again', X.again)}${A.embed ? '' : act('home', '', L.close, 'data-esc')}</div></div>`, { close: false, cls: 'recap low quiet xe' });
    this.settle(c); if (!R.back) A.audio?.play('medal', { rank: 3 });
    c.addEventListener('click', e => {
      const b = e.target.closest('[data-x]'), x = b?.dataset.x; if (!x) return; if (x === 'share') return this.xpShare(R, b); if (x === 'voice') return this.voice(() => this.xpEnd({ ...R, back: true }), 'express');
      this.closeCard(); if (x === 'again') return A.express.start(1); if (x === 'plan') return A.tour.start(); A.dropHash(); if (x === 'full') A.begin(); else A.home();
    }); return c;
  },
  /** in a frame, somebody who leaves in the middle finds the same door again */
  xpHarbor() {
    const X = this.X, L = this.L, T = text[this.app.lang]; this.show('top', false); const c = this.card(`<p class="kk">${L.unofficial}</p><h2>${esc(T._name)}</h2><p class="sub">${esc(T._teach)}</p><button class="btn full" data-x="again" data-af>${X.again}${icon('next')}</button><div class="lns">${this.fullLink('', 'ln')}${icon('map')}<span><b>${L.fullGame}</b><small>${L.fullGameD}</small></span>${icon('out', 'to')}</a></div>`, { close: false, cls: 'mn dock hbr quiet' });
    c.querySelector('[data-x]').onclick = () => { this.closeCard(); this.app.express.start(1); }; return c;
  },
  /** where this short version lives. The site has a page of its own for it, one step below the main one, so that its link shows the right picture */
  xpAddress() { const at = this.address(); if (!at) return ''; const m = document.querySelector('meta[name=express]')?.content; if (!m) return at + '#express'; const u = new URL(at), v = new URL(m, u.origin + u.pathname); v.search = u.search; return v.href; },
  xpShare(R, b) {
    const X = this.X, w = b.querySelector('span'), at = this.xpAddress() || this.L.title, all = `${X.shareText}${R.time < 180 ? fill(X.shareTime, { t: this.span(R.time) }) : ''}${X.turn} ${at}`;
    this.send(all, true, how => { this.app.audio?.play('good'); if (how !== 'copied') return; w.textContent = X.copied; setTimeout(() => { if (w.isConnected) w.textContent = X.share; }, 1800); }, () => this.byHand(b.closest('.foot,.outs'), all));
  },
};
