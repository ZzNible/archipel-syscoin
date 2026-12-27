// What is written around the two-minute version: its name, the thread of the three moves, the hand that shows the move, the last card. Mixed into Interface.
import { words, text } from '../express/text.js';
import { icon } from './ui_art.js';
import { esc, rich, fill } from './ui_text.js';

export const Express = {
  get X() { return words[this.app.lang]; },
  /** 1 min 52 s: seconds alone under a minute */
  span(t) { const X = this.X, m = Math.floor(t / 60), s = String(t % 60); return m ? fill(X.min, { m, s: s.padStart(2, '0') }) : fill(X.sec, { s }); },

  /** its name in large letters, once, while the camera dives to the anvil */
  xpTitle() {
    this.$('#xt')?.remove(); const T = text[this.app.lang], d = document.createElement('div'); d.id = 'xt'; d.className = 'hero'; d.setAttribute('role', 'status');
    d.innerHTML = `<p class="hn" aria-label="${esc(T._name)}">${T._name.match(/[^,]+,?/g).map(w => `<span aria-hidden="true">${esc(w.trim())}</span>`).join(' ')}</p><p>${esc(T._teach)}</p>`; this.el.append(d); setTimeout(() => d.classList.add('out'), 1900); setTimeout(() => d.remove(), 2600);
  },
  /** the way of the payment at the top of the screen: three moves on one thread, the pearl on the one that is played now. 0 takes it away */
  xpSteps(n) {
    let e = this.$('#xs'); if (!n) { this.$('#xt')?.remove(); return e?.remove(); } const X = this.X, at = e?.querySelector('.on i')?.getBoundingClientRect().left; if (!e) { e = document.createElement('div'); e.id = 'xs'; this.el.append(e); } e.dataset.n = n;
    e.innerHTML = `<button class="ic" data-a="menu" aria-label="${this.L.pause}">${icon('menu')}</button><ol aria-label="${esc(X.steps.join(', '))}">${X.steps.map((s, i) => `<li class="${i + 1 < n ? 'ok' : i + 1 === n ? 'on' : ''}" ${i + 1 === n ? 'aria-current="step"' : ''}><i></i><span>${s}</span></li>`).join('')}</ol><button class="ic" data-a="sound" data-snd=""></button>`; this.xpDress();
    const p = e.querySelector('.on i'); if (at !== undefined && !this.calm) p.animate({ transform: [`translateX(${(at - p.getBoundingClientRect().left).toFixed(1)}px)`, 'none'] }, { duration: 1100, easing: 'cubic-bezier(.5,0,.2,1)' }); // the pearl travels from one move to the next
  },
  /** the sound can be cut without opening a card */
  xpDress() { const b = this.$('#xs [data-a=sound]'); if (!b) return; const on = !!this.app.audio?.on; b.innerHTML = icon(on ? 'snd' : 'mute'); b.setAttribute('aria-label', on ? this.L.sound : this.L.soundOff); b.setAttribute('aria-pressed', on); },

  /** a hand that plays the expected move, above the scene, until somebody does it. at(): where the tip of its finger is, and whether it presses */
  ghost() {
    const e = document.createElement('div'); e.className = 'gh'; e.hidden = true; e.setAttribute('aria-hidden', 'true'); e.innerHTML = '<u></u><svg viewBox="0 0 24 24"><path d="M9 12.500V6.300a1.700 1.700 0 0 1 3.400 0v5l4.300.9c1.300.3 2 1.300 1.800 2.600l-.7 3.700c-.2 1.200-1.100 2-2.300 2h-3.900c-.8 0-1.500-.3-2-.9l-3.900-4.700c-.9-1.100.5-2.500 1.700-1.700z"/></svg>'; this.el.append(e); let was = null;
    return { at(x, y, press, a = 1) { if (e.hidden) e.hidden = false; e.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`; e.style.opacity = a; if (press !== was) { was = press; e.classList.toggle('on', !!press); } }, hide() { if (!e.hidden) e.hidden = true; }, remove() { e.remove(); } };
  },
  /** with the keyboard, a ring stands around the chain that will be struck */
  xpAim(T, ox = 0, oy = 0) { let e = this.$('#xa'); if (!T) { if (e && !e.hidden) e.hidden = true; return; } if (!e) { e = document.createElement('div'); e.id = 'xa'; this.el.append(e); } const q = T[0].at[T[1]], s = q[3] * 1.7; e.hidden = false; e.style.cssText = `width:${s.toFixed(0)}px;height:${s.toFixed(0)}px;transform:translate(${(q[0] + ox - s / 2).toFixed(1)}px,${(q[1] + oy - s / 2).toFixed(1)}px)`; },

  /** the last card: the answer, the way of the payment with the pearl at its end, one door to the whole story. R: { time, best, first, still, back: coming back to it from another card } */
  xpEnd(R) {
    const X = this.X, L = this.L, A = this.app, known = A.doneCount() > 0 || A.progress.seenIntro, quick = R.time < 180, sub = known ? A.allDone() ? '' : this.name(A.nextKey()) : X.fullD, go = `${known && !A.embed ? L.resume : X.full}${icon('next')}`;
    const act = (x, ic, t, more = '') => `<button class="btn line" data-x="${x}" ${more}>${ic ? icon(ic) : ''}<span>${t}</span></button>`;
    const c = this.card(`<p class="kk">${X.kick}${quick ? `<span class="tm" aria-label="${esc(fill(X.time, { t: this.span(R.time) }))}">${icon('clock')}${this.span(R.time)}${!R.first && R.best < R.time ? `, ${fill(X.best, { t: this.span(R.best) })}` : ''}</span>` : ''}</p><h2>${X.end}</h2>
      <div class="scr"><p class="sub">${R.still ? `${X.why} <b>${X.zero}</b>` : X.why}</p><ol class="xw">${X.pts.map(p => `<li><i></i><span>${rich(p)}</span></li>`).join('')}</ol><p class="cr">${X.note}</p></div>
      <div class="foot"><p class="nq">${X.tease.match(/[^?]+\?/g).map(s => `<span>${rich(s.trim())}</span>`).join(' ')}${sub ? `<small>${sub}</small>` : ''}</p>${A.embed ? `${this.fullLink('', 'btn full')}${go}</a>` : `<button class="btn full" data-x="full" data-snd="page" data-af>${go}</button>`}
      <div class="outs">${act('share', 'share', X.share)}${this.voice ? act('voice', 'say', X.voice, 'data-snd="page"') : ''}${act('again', 'again', X.again)}${A.embed ? '' : act('home', '', L.close, 'data-esc')}</div></div>`, { close: false, cls: 'mn dock xe quiet' });
    this.settle(c); if (!R.back) A.audio?.play('medal', { rank: 3 });
    c.addEventListener('click', e => {
      const b = e.target.closest('[data-x]'), x = b?.dataset.x; if (!x) return; if (x === 'share') return this.xpShare(R, b); if (x === 'voice') return this.voice(() => this.xpEnd({ ...R, back: true }), 'express');
      this.closeCard(); if (x === 'again') return A.express.start(1); A.dropHash(); if (x === 'full') A.begin(); else A.home();
    }); return c;
  },
  /** in a frame, somebody who leaves in the middle finds the same door again */
  xpHarbor() {
    const X = this.X, L = this.L, T = text[this.app.lang]; this.show('top', false); const c = this.card(`<p class="kk">${L.unofficial}</p><h2>${esc(T._name)}</h2><p class="sub">${esc(T._teach)}</p><button class="btn full" data-x="again" data-af>${X.again}${icon('next')}</button><div class="lns">${this.fullLink('', 'ln')}${icon('map')}<span><b>${L.fullGame}</b><small>${L.fullGameD}</small></span>${icon('out', 'to')}</a></div>`, { close: false, cls: 'mn dock hbr quiet' });
    c.querySelector('[data-x]').onclick = () => { this.closeCard(); this.app.express.start(1); }; return c;
  },
  /** where this short version lives. The site has a page of its own for it, so that its link shows the right picture */
  xpAddress() { const at = this.address(); if (!at) return ''; const m = document.querySelector('meta[name=express]')?.content; if (!m) return at + '#express'; const u = new URL(at), v = new URL(m, u.origin + u.pathname); v.search = u.search; return v.href; },
  xpShare(R, b) {
    const X = this.X, A = this.app, w = b.querySelector('span'), at = this.xpAddress() || this.L.title, txt = X.shareText + (R.time < 180 ? fill(X.shareTime, { t: this.span(R.time) }) : '') + X.turn, all = `${txt} ${at}`, done = () => { w.textContent = X.copied; A.audio?.play('good'); setTimeout(() => { if (w.isConnected) w.textContent = X.share; }, 1800); }, copy = () => this.copy(all, done, () => this.byHand(b.closest('.foot'), all));
    if (!A.touch || !navigator.share) return copy(); try { navigator.share({ text: all }).then(() => A.audio?.play('good'), e => { if (e?.name !== 'AbortError') copy(); }); } catch { copy(); }
  },
};
