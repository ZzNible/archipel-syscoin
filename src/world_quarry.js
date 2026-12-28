// The reliefs come from other threads when the device has some: the page stays free while the islands take shape. A browser that refuses gets them made on the spot, in small pieces (see world.js).
import SOURCE from 'worker:relief_worker.js';
import { unpack } from './world_relief.js';

export class Quarry {
  /** lands: [name, step of the net] in the order in which they are wanted. level: see FINE in world_relief.js */
  constructor(level, lands) {
    this.all = new Map(lands.map(([k, step]) => { const o = { k, step }; o.grid = new Promise(ok => { o.known = ok; }); o.made = new Promise(ok => { o.done = ok; }); return [k, o]; })); this.team = []; let url;
    try {
      url = URL.createObjectURL(new Blob([SOURCE], { type: 'text/javascript' })); const n = Math.min((navigator.hardwareConcurrency || 2) >= 4 ? 2 : 1, lands.length);
      for (let i = 0; i < n; i++) { const w = new Worker(url), mine = lands.filter((_, j) => j % n === i); w.mine = mine.map(l => l[0]); w.onerror = e => { e.preventDefault?.(); this.stop(); }; w.onmessage = e => this.got(e.data, w); this.team.push(w);
        // the island one goes to comes complete, then the heights of the others, then their grounds
        const [[k, step], ...rest] = mine; w.postMessage({ level, jobs: [{ k }, ...(i ? [] : [{ k, step }]), ...rest.map(l => ({ k: l[0] })), ...(i ? [{ k, step }] : []), ...rest.map(l => ({ k: l[0], step: l[1] }))] }); }
      this.watch = setTimeout(() => { if (this.team.some(w => !w.here)) this.stop(); }, 4000); // a page whose rules forbid it does not always say so
    } catch { this.stop(); }
    if (url) setTimeout(() => URL.revokeObjectURL(url), 9000);
  }
  got(m, w) { if (m.here) { w.here = true; return; } const o = this.all.get(m.k); if (m.G) { unpack(m.G); o.known(true); return; } const G = unpack({ k: m.k }); G.bare ||= m.bare; o.done({ R: m.R, V: m.V }); o.over = true; if (w.mine.every(k => this.all.get(k).over)) { w.terminate(); this.team = this.team.filter(q => q !== w); } }
  /** no other thread here, or it has failed: whoever waits is told to do the work */
  stop() { clearTimeout(this.watch); this.team.forEach(w => w.terminate()); this.team = []; for (const o of this.all.values()) { o.known(false); o.done(null); } }
  /** this land before the others */
  first(k) { for (const w of this.team) if (w.mine.includes(k)) w.postMessage({ first: k }); }
  /** { R, V }: the numbers of a ground and of the roof of its cave; null: to be made here */
  relief(k) { return this.all.get(k)?.made ?? null; }
  /** true once the height of the ground is known everywhere, false when it has to be measured here */
  heights() { return Promise.all([...this.all.values()].map(o => o.grid)).then(L => L.every(Boolean)); }
}
