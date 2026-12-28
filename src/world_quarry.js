// The reliefs come from other threads when the device has some: the page stays free while the islands take shape. A browser that refuses gets them made on the spot, in small pieces (see world.js).
import SOURCE from 'worker:relief_worker.js';
import { unpack } from './world_relief.js';

export class Quarry {
  /** lands: [name, step of the net] in the order in which they are wanted. level: see FINE in world_relief.js */
  constructor(level, lands) {
    this.all = new Map(lands.map(([k, step]) => { const o = { k, step }; o.grid = new Promise(ok => { o.known = ok; }); o.made = new Promise(ok => { o.done = ok; }); return [k, o]; })); this.team = []; this.beds = []; /** the noise of the materials (noise.js), or null: to be made here */ this.grain = new Promise(ok => { this.milled = ok; }); let url;
    try {
      url = URL.createObjectURL(new Blob([SOURCE], { type: 'text/javascript' })); const n = Math.min((navigator.hardwareConcurrency || 2) >= 4 ? 2 : 1, lands.length);
      for (let i = 0; i < n; i++) { const w = new Worker(url), mine = lands.filter((_, j) => j % n === i); w.mine = mine.map(l => l[0]); w.onerror = e => { e.preventDefault?.(); this.stop(e.message || 'refused'); }; w.onmessage = e => this.got(e.data, w); this.team.push(w);
        // the island one goes to comes complete, then the heights of the others, then their grounds
        const [[k, step], ...rest] = mine; w.postMessage({ level, jobs: [{ k }, ...(i < n - 1 ? [] : [{ grain: true }]), ...(i ? [] : [{ k, step }]), ...rest.map(l => ({ k: l[0] })), ...(i ? [{ k, step }] : []), ...rest.map(l => ({ k: l[0], step: l[1] }))] }); }
      this.watch = setTimeout(() => { if (this.team.some(w => !w.here)) this.stop('silent'); }, 4000); // a page whose rules forbid it does not always say so
    } catch (e) { this.stop(String(e)); }
    if (url) setTimeout(() => URL.revokeObjectURL(url), 9000);
  }
  got(m, w) {
    if (m.here) { w.here = true; return; } if (m.grain) return void this.milled(m.grain); if (m.bed) return void this.beds.shift()?.(m.bed); const o = this.all.get(m.k), one = this.team[0]; if (m.G) { unpack(m.G); if (w !== one) one?.postMessage({ G: m.G }); /* the first one draws the bed of the sea: it has to know every land */ o.known(true); return; }
    const G = unpack({ k: m.k }); G.bare ||= m.bare; o.done({ R: m.R, V: m.V }); o.over = true; if (w !== one && w.mine.every(k => this.all.get(k).over)) w.terminate();
  }
  /** no other thread here, or it has failed (why): whoever waits is told to do the work */
  stop(why = null) { this.why ??= why; if (why) console.warn('reliefs made here: ' + why); clearTimeout(this.watch); this.team.forEach(w => w.terminate()); this.team = []; for (const o of this.all.values()) { o.known(false); o.done(null); } this.beds.splice(0).forEach(ok => ok(null)); this.milled(null); }
  /** this land before the others */
  first(k) { for (const w of this.team) if (w.mine.includes(k)) w.postMessage({ first: k }); }
  /** { R, V }: the numbers of a ground and of the roof of its cave; null: to be made here */
  relief(k) { return this.all.get(k)?.made ?? null; }
  /** the bed of the sea with these rocks in it and without some islets, see world_bed.js. To be asked once heights() is kept; null: to be made here */
  bed(stacks, without) { return this.team.length ? new Promise(ok => { this.beds.push(ok); this.team[0].postMessage({ bed: stacks.map(s => ({ x: s.x, z: s.z, r: s.r, h: s.h, out: s.out })), without }); }) : null; }
  /** nothing more will be asked */
  close() { this.stop(); }
  /** true once the height of the ground is known everywhere, false when it has to be measured here */
  heights() { return Promise.all([...this.all.values()].map(o => o.grid)).then(L => L.every(Boolean)); }
}
