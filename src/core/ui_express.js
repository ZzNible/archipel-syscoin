// What is written around the two-minute version: its title, the strip of the three moves, the hand that shows the move, the last card. Mixed into Interface.
import { words, text } from '../express/text.js';
import { icon } from './ui_art.js';
import { esc, rich, fill } from './ui_text.js';

/** the block of the payment, as a jewel: blue once mined, gold once locked */
const gem = (gold = true) => { const [a, b, c, d] = gold ? ['#fff0b8', '#ffc24a', '#e08a1c', '#6b3300'] : ['#a9c4ff', '#4b80ff', '#1b4ee6', '#ffffff']; return `<svg class="gem" viewBox="0 0 100 108" aria-hidden="true"><path d="M50 4 94 27 50 50 6 27z" fill="${a}"/><path d="M6 27 50 50v54L6 80z" fill="${b}"/><path d="M94 27 50 50v54l44-24z" fill="${c}"/><path d="M50 50v54M6 27l44 23 44-23" fill="none" stroke="#fff" stroke-opacity=".55" stroke-width="2"/><g transform="matrix(.88 .46 0 1 6 27)" fill="${d}" text-anchor="middle" font-family="'Google Sans Flex Rounded',sans-serif" font-weight="800"><text x="25" y="31" font-size="27">80</text><text x="25" y="45" font-size="13.500">SYS</text></g></svg>`; };
const MOVES = ['tap', 'drag', 'swipe'];

export const Express = {
  get X() { return words[this.app.lang]; },
  /** 1 min 52 s: seconds alone under a minute */
  span(t) { const X = this.X, m = Math.floor(t / 60), s = String(t % 60); return m ? fill(X.min, { m, s: s.padStart(2, '0') }) : fill(X.sec, { s }); },

  /** the title card, once, while the camera dives to the anvil */
  xpTitle() {
    this.$('#chap')?.remove(); const T = text[this.app.lang], d = document.createElement('div'); d.id = 'chap'; d.className = 'xc'; let i = 0;
    d.innerHTML = `<div class="ch-m">${gem()}</div><b aria-label="${esc(T._name)}">${T._name.split(' ').map(w => `<span class="cw" aria-hidden="true">${[...w].map(c => `<s style="--i:${i++}">${esc(c)}</s>`).join('')}</span>`).join(' ')}</b><span class="ln"></span><span class="tc">${esc(T._teach)}</span>`; d.setAttribute('role', 'status'); this.el.append(d); setTimeout(() => d.classList.add('out'), 1900); setTimeout(() => d.remove(), 2700);
  },
  /** the three moves at the top of the screen, the one that is played now lit; 0 takes the strip away */
  xpSteps(n) {
    let e = this.$('#xs'); if (!n) return e?.remove(); const X = this.X, up = e && +e.dataset.n < n; if (!e) { e = document.createElement('div'); e.id = 'xs'; this.el.append(e); } e.dataset.n = n;
    e.innerHTML = `<ol aria-label="${esc(X.steps.join(', '))}">${X.steps.map((s, i) => `<li class="${i + 1 < n ? 'ok' : i + 1 === n ? 'on' : ''}" ${i + 1 === n ? 'aria-current="step"' : ''}><i>${icon(i + 1 < n ? 'check' : MOVES[i])}</i><span>${s}</span></li>`).join('')}</ol><button class="ic" data-a="sound" data-snd=""></button>`; this.xpDress(); if (up) this.sparkle(e.querySelector('.ok:nth-of-type(' + (n - 1) + ') i'), 8);
  },
  /** the sound can be cut without opening a card */
  xpDress() { const b = this.$('#xs [data-a=sound]'); if (!b) return; const on = !!this.app.audio?.on; b.innerHTML = icon(on ? 'snd' : 'mute'); b.setAttribute('aria-label', on ? this.L.sound : this.L.soundOff); b.setAttribute('aria-pressed', on); },

  /** a hand that plays the expected move, above the scene, until somebody does it. at(): where the tip of its finger is, and whether it presses */
  ghost() {
    const e = document.createElement('div'); e.className = 'gh'; e.hidden = true; e.setAttribute('aria-hidden', 'true'); e.innerHTML = '<u></u><svg viewBox="0 0 24 24"><path d="M9 12.500V6.300a1.700 1.700 0 0 1 3.400 0v5l4.300.9c1.300.3 2 1.300 1.800 2.600l-.7 3.700c-.2 1.200-1.100 2-2.300 2h-3.900c-.8 0-1.500-.3-2-.9l-3.900-4.700c-.9-1.100.5-2.500 1.700-1.700z"/></svg>'; this.el.append(e); let was = null;
    return { at(x, y, press, a = 1) { if (e.hidden) e.hidden = false; e.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`; e.style.opacity = a; if (press !== was) { was = press; e.classList.toggle('on', !!press); } }, hide() { if (!e.hidden) e.hidden = true; }, remove() { e.remove(); } };
  },
  /** with the keyboard, the chain that will be struck wears a brass frame */
  xpAim(T, ox = 0, oy = 0) { let e = this.$('#xa'); if (!T) { if (e && !e.hidden) e.hidden = true; return; } if (!e) { e = document.createElement('div'); e.id = 'xa'; this.el.append(e); } const q = T[0].at[T[1]], s = q[3] * 1.7; e.hidden = false; e.style.cssText = `width:${s.toFixed(0)}px;height:${s.toFixed(0)}px;transform:translate(${(q[0] + ox - s / 2).toFixed(1)}px,${(q[1] + oy - s / 2).toFixed(1)}px)`; },

  /** the last card. R: { time, best, first, still, back: coming back to it from another card } */
  xpEnd(R) {
    const X = this.X, L = this.L, A = this.app, known = A.doneCount() > 0 || A.progress.seenIntro, quick = R.time < 180, main = A.embed ? `${this.fullLink('', 'btn main')}${icon('sail')}<span><b>${X.full}</b><small>${X.fullD}</small></span></a>` : `<button class="btn main" data-x="full" data-snd="page" data-af>${icon('sail')}<span><b>${known ? L.resume : X.full}</b><small>${known && !A.allDone() ? fill(L.resumeSub, { isle: this.name(A.nextKey()) }) : known ? L.endSub : X.fullD}</small></span></button>`;
    const c = this.card(`<div class="rays"></div><div class="xg">${gem()}</div><p class="kick">${X.kick}</p><h2>${X.end}</h2><p class="rule">${R.still ? `${X.why} <b>${X.zero}</b>` : X.why}</p>
      <div class="foot"><p class="nq">${X.tease.match(/[^?]+\?/g).map(s => `<span>${rich(s.trim())}</span>`).join(' ')}</p>${main}<button class="btn ghost" data-x="share">${icon('share')}<span>${X.share}</span></button>${this.voice ? `<button class="btn ghost" data-x="voice" data-snd="page">${icon('say')}<span>${X.voice}</span></button>` : ''}</div>
      ${quick ? `<p class="xt">${icon('clock')}<span>${fill(X.time, { t: `<b>${this.span(R.time)}</b>` })}${!R.first && R.best < R.time ? `, ${fill(X.best, { t: this.span(R.best) })}` : ''}</span></p>` : ''}<ul class="pts">${X.pts.map((p, i) => `<li style="--i:${i}"><i>${icon('check')}</i><span>${rich(p)}</span></li>`).join('')}</ul><p class="xn">${X.note}</p>
      <div class="outs"><button class="btn line" data-x="again">${X.again}</button>${A.embed ? '' : `<button class="btn line" data-x="home" data-esc>${L.close}</button>`}</div>`, { close: false, cls: 'mid xe quiet' });
    this.settle(c); if (!R.back) { A.audio?.play('medal', { rank: 3 }); setTimeout(() => { if (c.isConnected && !c.classList.contains('bye')) this.sparkle(c.querySelector('.xg'), 16); }, 380); }
    c.addEventListener('click', e => {
      const b = e.target.closest('[data-x]'), x = b?.dataset.x; if (!x) return; if (x === 'share') return this.xpShare(R, b); if (x === 'voice') return this.voice(() => this.xpEnd({ ...R, back: true }), 'express');
      this.closeCard(); if (x === 'again') return A.express.start(1); A.dropHash(); if (x === 'full') A.begin(); else A.home();
    }); return c;
  },
  /** in a frame, somebody who leaves in the middle finds the same door again */
  xpHarbor() {
    const X = this.X, L = this.L, T = text[this.app.lang]; this.show('top', false); const c = this.card(`<div class="xg">${gem()}</div><p class="kick">${L.unofficial}</p><h2>${esc(T._name)}</h2><p class="rule">${esc(T._teach)}</p><div class="foot"><button class="btn" data-x="again" data-af>${X.again}${icon('next')}</button></div>${this.fullLink('', 'fgo')}${icon('out')}<span><b>${L.fullGame}</b><small>${L.fullGameD}</small></span></a>`, { close: false, cls: 'mid hbr quiet' });
    c.querySelector('[data-x]').onclick = () => { this.closeCard(); this.app.express.start(1); }; return c;
  },
  /** where this short version lives. The site has a page of its own for it, so that its link shows the right picture */
  xpAddress() { const at = this.address(); if (!at) return ''; const m = document.querySelector('meta[name=express]')?.content; if (!m) return at + '#express'; const u = new URL(at), v = new URL(m, u.origin + u.pathname); v.search = u.search; return v.href; },
  xpShare(R, b) {
    const X = this.X, A = this.app, w = b.querySelector('span'), at = this.xpAddress() || this.L.title, txt = X.shareText + (R.time < 180 ? fill(X.shareTime, { t: this.span(R.time) }) : '') + X.turn, all = `${txt} ${at}`, done = () => { w.textContent = X.copied; A.audio?.play('good'); setTimeout(() => { if (w.isConnected) w.textContent = X.share; }, 1800); }, copy = () => this.copy(all, done, () => this.byHand(b.closest('.foot'), all));
    if (!A.touch || !navigator.share) return copy(); try { navigator.share({ text: all }).then(() => A.audio?.play('good'), e => { if (e?.name !== 'AbortError') copy(); }); } catch { copy(); }
  },
};
