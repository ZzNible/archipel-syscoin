// The feedback card: a few taps, the exact text to read, then the ways out, each behind a press. The game itself sends nothing and keeps nothing on the disk. Mixed into Interface.
import { icon } from './ui_art.js';
import { esc, rich, fill } from './ui_text.js';
import { VOICE } from '../content/voice.js';

const MOST = 500, LINK = 6000, up = s => s && s[0].toUpperCase() + s.slice(1);

/** where a new issue is written, for a page served as https://<owner>.github.io/<repo>/ and for no other */
export function issueAt(href) {
  let u; try { u = new URL(href); } catch { return ''; } const o = /^([a-z\d]+(?:-[a-z\d]+)*)\.github\.io$/.exec(u.hostname), r = /^\/([\w.-]+)\//.exec(u.pathname);
  return u.protocol === 'https:' && !u.port && o && r ? `https://github.com/${o[1]}/${r[1]}/issues/new` : '';
}
/** the same place, already filled in and short enough for every browser. text(word) writes the letter: only the words of the player are ever cut */
export function issueUrl(at, title, text, word) {
  const W = [...word], url = w => `${at}?title=${encodeURIComponent(title)}&body=${encodeURIComponent(text(w))}`; let u = url(word);
  for (let k = W.length; u.length >= LINK && k > 0;) u = url(W.slice(0, k = Math.max(0, k - 10)).join('') + '…'); return u;
}

export const Voice = {
  /** the answers live as long as the page, and are forgotten once they are sent */
  mine() { return this._mine ||= { mark: 0, got: '', stuck: [], word: '' }; },
  /** the text that leaves, the same everywhere. What it says of the game and of the screen could not point to anybody */
  letter(word = this.mine().word) {
    const A = this.app, T = VOICE[A.lang], V = this.mine(), [w, h] = this._win || [innerWidth, innerHeight], v = document.querySelector('meta[name=version]')?.content, x = A.progress.v2?.express, n = A.order.filter(k => A.progress.stars[k]).length, one = A.lang === 'fr' ? n < 2 : n === 1, said = (k, s) => s && `${T[k].replace(' ?', '\u00a0?')} ${s}`;
    const S = A.first, seen = performance.getEntriesByName?.('first-contentful-paint')[0]?.startTime, sec = ms => (Math.max(100, ms) / 1000).toLocaleString(A.lang, { minimumFractionDigits: 1, maximumFractionDigits: 1 }), start = S?.took > 0 && seen > 0 && fill(T.start, { a: sec(seen), b: sec(S.took) });
    const told = [said('mark', V.mark && `${up(T.marks[V.mark - 1])}, ${fill(T.rate, { n: V.mark })}`), said('got', V.got && up(T.gots[V.got])), said('stuck', up(Object.keys(T.stucks).filter(k => V.stuck.includes(k)).map(k => T.stucks[k]).join(', '))), said('word', word.trim().replace(/\s*\n\s*/g, '\n'))].filter(Boolean);
    return [T.head, ...told, '', v ? fill(T.version, { v }) : T.noVersion, fill(T.device, { d: A.touch ? Math.min(w, h) < 600 ? T.phone : T.tablet : T.computer, w, h, q: this.L['q_' + A.quality]?.toLowerCase() }), `${fill(one ? T.isle : T.isles, { n, t: A.order.length })}, ${x?.n > 0 || x?.best > 0 ? T.express : T.noExpress}`, ...(start ? [start] : [])].join('\n');
  },
  /** from: 'title', 'pause', 'card' or 'express', where the card underneath waits for an answer: the only way out is back to it */
  voice(back = null, from = 'title') {
    const A = this.app, T = VOICE[A.lang], V = this.mine(), sheet = A.touch && !!navigator.share, at = issueAt(location.href), size = () => { this._win = [innerWidth, innerHeight]; }, keep = this.$('#card.vox .scr')?.scrollTop; size();
    const ask = (id, note, body) => `<div class="vq" role="group" aria-labelledby="v-${id}"><h3 id="v-${id}">${rich(T[id])}</h3>${note ? `<small>${note}</small>` : ''}${body}</div>`, pick = (id, cls, list) => `<div class="${cls}" data-k="${id}">${Object.entries(list).map(([v, t]) => `<button data-v="${v}">${up(t)}</button>`).join('')}</div>`, act = (id, cls) => `<button class="btn ${cls}" data-out="${id}">${icon(id)}<span>${T[id]}</span></button>`;
    const c = this.card(`<h2>${T.title}</h2><div class="scr"><p class="sub">${T.intro}</p><div class="vc"><div class="vL">${ask('mark', '', `<div class="vl">${T.marks.map((t, i) => `<button data-mark="${i + 1}" data-snd="" aria-label="${fill(i ? T.lans : T.lan, { n: i + 1 })}${this.colon}${t}"><i></i></button>`).join('')}<p aria-hidden="true"></p></div>`)}${ask('got', '', pick('got', 'seg', T.gots))}${ask('stuck', T.several, pick('stuck', 'vk', T.stucks))}<div class="vq"><h3><label for="v-word">${rich(T.word)}</label></h3><small id="v-n"><span aria-hidden="true"></span><span class="sr">${T.most}</span></small><textarea id="v-word" rows="2" maxlength="${MOST}" aria-describedby="v-n" autocomplete="off">${esc(V.word)}</textarea></div></div>
      <div class="vR"><div class="vq"><h3 id="v-ltr">${T.letter}</h3><div class="ltr" role="group" aria-labelledby="v-ltr"><p></p></div></div><p class="vs">${rich(T.safe)}</p><div class="foot">${sheet ? act('share', '') : ''}${act('copy', sheet ? 'ghost' : '')}</div>${at ? `<div class="lns"><a class="ln fgo" role="link" target="_blank" rel="noopener">${icon('out')}<span><b>${T.git}</b><small>${T.gitNote}</small></span></a></div>` : ''}</div></div></div>`, { wide: true, close: from !== 'express' || !back, pause: true, back, cls: 'mn vox' });
    const $ = s => c.querySelector(s), lamps = [...c.querySelectorAll('[data-mark]')], t = $('textarea'), ltr = $('.ltr'), git = $('.fgo'); let last = null, when = 0;
    /** the pearls turn to gold one after the other, up to the chosen one */
    const shine = still => lamps.forEach((b, i) => { const set = () => b.classList.toggle('on', i < V.mark); b.setAttribute('aria-pressed', V.mark === i + 1); if (still || this.calm) set(); else setTimeout(set, i * 55); });
    const draw = still => {
      const any = !!(V.mark || V.got || V.stuck.length || V.word.trim()), txt = this.letter(), out = ltr.querySelector('p'), [head, facts] = txt.split('\n\n'); shine(still); $('.vl p').textContent = V.mark ? up(T.marks[V.mark - 1]) : T.hint; c.querySelectorAll('[data-k] button').forEach(b => { const k = b.parentNode.dataset.k; b.setAttribute('aria-pressed', [].concat(V[k]).includes(b.dataset.v)); });
      t.placeholder = V.stuck.some(k => k === 'bug' || k === 'move') ? T.where : T.optional; $('#v-n span').textContent = `${t.value.length} / ${MOST}`; t.style.height = 'auto'; t.style.height = t.scrollHeight + 3 + 'px'; $('.hand')?.remove(); ltr.hidden = false; if (any) out.textContent = txt; else out.innerHTML = `${esc(head)}\n<em>${T.wait}</em>\n\n${esc(facts)}`;
      c.querySelectorAll('[data-out]').forEach(b => { b.disabled = !any; }); if (git) { if (any) git.href = issueUrl(at, T.issue + (V.mark ? ` (${V.mark}/5)` : ''), w => this.letter(w), V.word); else git.removeAttribute('href'); git.setAttribute('aria-disabled', !any); } this.fitCard();
    };
    const sent = how => { A.audio?.play('good'); this.thanked(how, back, from); }, hand = () => { this.byHand(ltr, ltr.querySelector('p').textContent); ltr.hidden = true; const f = $('.hand textarea'); f.oncopy = () => { if (f.selectionEnd - f.selectionStart >= f.value.length) setTimeout(() => sent('copied')); }; };
    c.addEventListener('click', e => {
      const b = e.target.closest('.vc button,[data-out]'); if (!b || b === last && e.timeStamp - when < 350) return; /* a nervous second tap does not take the answer back */ last = b; when = e.timeStamp; const { mark, v, out } = b.dataset, k = b.parentNode.dataset.k; if (out) return this.send(ltr.querySelector('p').textContent, out === 'share', sent, hand);
      if (mark) { V.mark = V.mark === +mark ? 0 : +mark; if (V.mark) { A.audio?.play('lamp', { pitch: Math.min(3, V.mark - 1) }); this.sparkle(b, 7); } else A.audio?.play('tap'); } else if (k === 'got') V.got = V.got === v ? '' : v; else V.stuck = V.stuck.includes(v) ? V.stuck.filter(x => x !== v) : v === 'none' ? [v] : [...V.stuck.filter(x => x !== 'none'), v]; draw();
    });
    t.oninput = () => { V.word = t.value.slice(0, MOST).replace(/[\ud800-\udfff]/gu, ''); draw(true); }; const turn = () => { if (!c.isConnected) return removeEventListener('resize', turn); if (innerWidth !== this._win[0]) { size(); draw(true); } }; /* the height alone changes with the keyboard of a phone */ addEventListener('resize', turn);
    draw(true); if (keep) $('.scr').scrollTop = keep; c.relang = () => this.voice(back, from); if (!A.touch) lamps[Math.max(0, V.mark - 1)].focus({ preventScroll: true });
  },
  /** the text is on its way: the answers are forgotten, and the same card says thank you */
  thanked(how, back, from) {
    this._mine = null; if (!this.$('#card.vox')) return; const T = VOICE[this.app.lang], c = this.card(`<h2>${rich(T.thanks)}</h2><p class="sub" id="v-ty">${rich(T[how])}</p><div class="foot"><button class="btn full" data-snd="page" data-on>${this.L.cont}${icon('next')}</button></div>`, { close: from !== 'express' || !back, pause: true, back, cls: 'mn dock vox' }), b = c.querySelector('[data-on]');
    c.firstChild.setAttribute('aria-describedby', 'v-ty'); b.onclick = () => (back ? back() : this.closeCard()); b.focus({ preventScroll: true }); this.sparkle(b, 12); c.relang = () => this.thanked(how, back, from);
  },
};
