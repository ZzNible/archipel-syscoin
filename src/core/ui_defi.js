// The cards of a challenge: the rule before, the result after. Mixed into Interface.
import { icon, medal, medallion } from './ui_art.js';
import { esc, rich, fill } from './ui_text.js';

export const Defi = {
  num(n) { return Math.round(n).toLocaleString(this.app.lang === 'fr' ? 'fr-FR' : 'en-US'); },
  /** the rule in two sentences, the medals to win, the score to beat */
  briefing(d, ok) {
    const L = this.L, kick = d.daily ? L.dailyDefi : d.rival > 0 ? fill(L.rivalSays, { n: this.num(d.rival) }) : L.challenge;
    const c = this.card(`<div class="seal">${medallion(d.id)}</div><p class="kick">${esc(kick)}</p><h2>${rich(d.title)}</h2><p class="rule">${rich(d.rule)}</p><p class="how">${icon('tap')}<span>${rich(d.how)}</span></p><div class="aims">${d.medals.map((m, i) => `<span class="${d.medal > i ? 'got' : ''}">${medal(i + 1)}<b>${this.num(m)}</b></span>`).join('')}</div>${d.best ? `<p class="bst">${L.best}${this.colon}<b>${this.num(d.best)}</b></p>` : ''}<div class="foot"><button class="btn" data-snd="page">${L.ready}${icon('next')}</button></div>`, { close: false, cls: 'mid dfb quiet' });
    c.querySelector('.foot .btn').onclick = () => { this.closeCard(); ok(); };
  },
  /** resolves with 'again' | 'leave' | 'isle' | 'list' */
  result(d) {
    const L = this.L, next = d.medals[d.rank], story = !this.app.progress.stars[d.id], lines = [['', this.num(d.points)], ...(d.rival > 0 ? [[L.rival, `${this.num(d.rival)} ${d.won ? '· ' + L.rivalBeaten : ''}`]] : []), ...(next ? [[L['rank' + (d.rank + 1)], fill(L.toGo, { n: this.num(next - d.points) })]] : []), [L.streak, `×${d.combo}`], [L.perfects, String(d.perfects)]];
    return new Promise(res => {
      const p = this.medal({ rank: d.rank, title: d.title, lines, best: d.record ? null : this.num(d.best), record: d.record, actions: [{ id: 'again', label: L.again2 }, { id: 'share', label: L.dare, kind: 'ghost' }, ...(story ? [{ id: 'isle', label: L.learnIt, kind: 'line' }] : []), { id: 'leave', label: L.toSea, kind: 'line' }] });
      const c = this.$('#card'), dl = c.querySelector('dl'), q = document.createElement('p'); q.className = 'learnt'; q.innerHTML = `${icon('check')}<span>${rich(d.learn)}</span>`; dl.after(q); this.fitCard();
      const b = c.querySelector('[data-id=share]'); b.onclick = e => { e.stopPropagation(); this.dare(d, b); }; p.then(res);
    });
  },
  /** the address of this very game, or a code when the page cannot be linked to */
  dareText(d) { const L = this.L, here = /^https?:/.test(location.href) && !/claudeusercontent|localhost/.test(location.host) ? location.origin + location.pathname + location.search + '#defi=' + d.code : ''; return fill(L.dareText, { t: d.title, n: this.num(d.points) }) + '\n' + (here || fill(L.dareCode, { c: d.code })); },
  dare(d, b) {
    const L = this.L, txt = this.dareText(d), old = b.innerHTML, ok = () => { b.textContent = L.copied; this.app.audio?.play('good'); setTimeout(() => { if (b.isConnected) b.innerHTML = old; }, 1800); }, sel = () => { const t = document.createElement('textarea'); t.value = txt; t.style.cssText = 'position:fixed;opacity:0'; this.$('#card').append(t); t.select(); try { if (document.execCommand('copy')) ok(); } catch { /* nothing more can be done */ } t.remove(); };
    if (this.app.touch && navigator.share) { navigator.share({ text: txt }).then(ok, () => {}); return; } try { navigator.clipboard.writeText(txt).then(ok, sel); } catch { sel(); }
  },
};
