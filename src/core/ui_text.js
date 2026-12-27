// Text helpers shared by the interface modules.
export const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
/** **bold**, **blue:bold in that color** and [[codexId|text]] are the only markup allowed in texts */
export const rich = s => esc(s).replace(/ ([:;!?»])/g, '\u00a0$1').replace(/(\d) (?=\d{3}(?!\d)|(?:SYS|zkSYS|Mio|MiB|min|octets|bytes)\b)/g, '$1\u00a0').replace(/« /g, '«\u00a0').replace(/[\wÀ-ÿ]+(?:-t)?-(?:ils?|elles?|on|tu|je|la|les?|y|ci|là)(?![\wÀ-ÿ-])/g, '<nobr>$&</nobr>').replace(/\*\*(blue|orange|red):(.+?)\*\*/g, '<b class="c-$1">$2</b>').replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/\[\[([\w-]+)\|(.+?)\]\]([,.;:)»]*)/g, (m, id, l, p) => { const b = `<button class="term" data-term="${id}">${l}</button>`; return p ? `<span class="nw">${b}${p}</span>` : b; });
export const plain = s => String(s).replace(/\*\*((blue|orange|red):)?/g, '').replace(/\[\[[\w-]+\|(.+?)\]\]/g, '$1');
/** a sentence without links nor bold, for the inside of a button */
export const line = s => rich(plain(s));
/** 'text with {n}' filled from an object */
export const fill = (s, v) => String(s).replace(/\{(\w+)\}/g, (_, k) => v[k] ?? '');
/** lower case without accents, to compare words */
export const fold = s => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[’']/g, ' ').toLowerCase();
export const clock = s => { const t = Math.max(0, s), m = Math.floor(t / 60), r = t - m * 60; return `${m}:${r < 10 ? '0' : ''}${(Math.floor(r * 10) / 10).toFixed(1)}`; };
