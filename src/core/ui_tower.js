// Where one is in the whole: a small tower in the corner of a lesson, one bar for each floor of the model, the present one lit. It says its name when it changes, then folds. A touch opens the plan. Mixed into Interface.
import { esc } from './ui_text.js';

/** from the top down: the floors, and the island that gives each of them its colour */
export const TOWER = [['you', 'pali'], ['zk', 'genesis'], ['nevm', 'jumeaux'], ['core', 'forge'], ['btc', 'forge']];

/** what each island is about, in the words of the plan, and the floors that are lit */
const HERE = { forge: ['core', 'core'], fourches: ['node', 'core'], phares: ['sentry', 'nevm core'], jumeaux: ['nevm', 'nevm'], genesis: ['zk', 'zk'], ancre: ['mark', 'core btc'], pali: ['you', 'you'], observatoire: ['all', 'you zk nevm core btc'] };
/** the same small tower on the card of arrival: which part of the machine this island is about, said before anything else. L = the words of the interface, P = those of the plan */
export const landing = (id, L, P) => { const [k, on] = HERE[id] || []; if (!k) return ''; const [lay, name] = (L['fl_' + k] || `${P[k + '_l']}|${P[k + '_n']}`).split('|'); return `<p class="at"><i aria-hidden="true">${TOWER.map(([p]) => `<b class="${p}${on.split(' ').includes(p) ? ' on' : ''}"></b>`).join('')}</i><span><small>${esc(lay)}</small>${esc(name)}</span></p>`; };

export const Tower = {
  /** on: 'btc' | 'core' | 'nevm' | 'l1' (both halves of layer 1) | 'zk' | 'you' ; null = no tower */
  floor(on = null) {
    const e = this.$('#tower'), was = this._fl; if (on === was && e.hidden === !on) return; this._fl = on; clearTimeout(this._flt); e.hidden = !on; if (!on) return; const L = this.L, P = this.app.progress?.stars || {}, id = this.app.level?.id, [lay, name] = L['fl_' + on].split('|');
    e.innerHTML = `<i aria-hidden="true">${TOWER.map(([p, k]) => `<b class="${p}${p === on || on === 'l1' && (p === 'core' || p === 'nevm') ? ' on' : P[k] || k === id ? '' : ' no'}"></b>`).join('')}</i><span><small>${esc(lay)}</small>${esc(name)}</span>`;
    e.setAttribute('aria-label', `${L.flAsk} ${lay}, ${name}`); e.onclick = () => this.plan?.(on); e.classList.remove('fresh'); void e.offsetWidth; e.classList.add('fresh'); this._flt = setTimeout(() => e.classList.remove('fresh'), 4600);
  },
};
