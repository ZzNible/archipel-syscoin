// The machine of the plan: the model of the lessons (core/stage_model.js) with everything known, and what the plan adds to it: the computers of the nodes beside the Sentries,
// a lock that closes when it is told, a light on the part one looks at while the others step back, a place to touch for each part, and a picture for each of them.
//
//   const m = new Machine(S);                 on the stage of a lesson. m.M = the model
//   m.look('zk'); m.light('zk');              the camera goes to a part, which keeps its colours; the others grow pale
//   m.tell('zk', way => {});                  and the machine shows, in turn, what this part gets and what it gives (trade.js)
//   m.light('core', 'node');                  these two keep their colours
//   await m.mine();                           layer 1 adds a block: the blue one and its violet twin, in one go
//   await m.lock(b);                          the Sentries light up one after the other, and their lock closes on this block of Core
//   m.heal();                                 whatever a script has changed is put right, and the machine goes on
import { THREE, Builder, G, PAL, xf, pure } from '../core/kit.js';
import { patch } from '../core/env.js';
import { clamp, damp } from '../core/noise.js';
import { once, V } from '../core/stage_base.js';
import { Trade } from './trade.js';

/** the parts in the order of the visit: from the player down to layer 1, those who look after it, then the neighbor */
export const PARTS = ['you', 'zk', 'nevm', 'core', 'sentry', 'node', 'btc'];
const ROWS = ['btc', 'core', 'nevm', 'zk'], SIDE = ['sentry', 'node'], PALE = 0.34, ease = k => k * k * (3 - 2 * k), quiet = p => p?.catch?.(() => {});
/** what stands beside the rows, as in the drawing of the card (core/ui_plan.js): the Sentries above, the nodes below. Metres from the end of the rows, height of its foot, depth */
const BESIDE = { sentry: [0.46, 3.16, -0.10], node: [0.50, 1.90, 0.10] };
/** height of what can be touched for each part */
const TOUCH = { you: [5.74, 7.1], zk: [4.32, 5.74], nevm: [3.04, 4.32], core: [1.80, 3.04], btc: [-0.1, 1.80], sentry: [2.84, 4.32], node: [1.56, 2.84] };
/** the picture of each part, with those it is linked to: height of its middle, height of what it shows, then the angle, from the side and from above */
const VIEW = { you: [4.50, 5.8, -0.06, 0.05], zk: [4.30, 5.45, -0.17, 0.09], nevm: [3.35, 4.1, -0.13, 0.11], core: [2.42, 4.3, -0.13, 0.15], btc: [1.62, 3.5, -0.17, 0.20], sentry: [3.05, 3.1, 0.17, 0.09], node: [2.62, 3.3, 0.15, 0.15] };
/** the middle and the width of these pictures, on a phone held upright, then on a wide screen: the computers and the lanterns, at the right end, are in them as soon as something goes there */
const FLAT = { you: [1.1, 6.6], zk: [0.7, 6.6], nevm: [1.1, 6.6], core: [1.1, 6.6], btc: [0.7, 6.6], sentry: [2.1, 5.2], node: [2.1, 5.2] }, TALL = { you: [0.72, 4.3], zk: [0.02, 4.2], nevm: [0.52, 4.6], core: [0.72, 4.3], btc: [0.02, 4.2], sentry: [0.80, 4.1], node: [0.95, 3.8] };
/** how far the row one looks at comes out, like a drawer */
const DRAWER = { btc: 0.24, core: 0.5, nevm: 0.62, zk: 0.5 };

// ---------- a node: a small computer on a shelf. Its screen shows the book, a yes or a no ----------
export const BOOK = 0, YES = 1, NO = 2;
const screen = () => { const W = 256, H = 176, c = document.createElement('canvas'); c.width = W * 3; c.height = H; const x = c.getContext('2d'), sheet = (i, bg, bar) => { x.fillStyle = bg; x.fillRect(i * W, 0, W, H); x.fillStyle = bar; x.fillRect(i * W, 0, W, 30); }, sign = (i, d, col) => { x.save(); x.translate(i * W + W / 2, 106); x.beginPath(); x.arc(0, 0, 58, 0, 7); x.fillStyle = col; x.fill(); x.strokeStyle = '#fff'; x.lineWidth = 17; x.lineCap = x.lineJoin = 'round'; x.stroke(new Path2D(d)); x.restore(); };
  sheet(0, '#e6efff', '#1f6bff'); [0.80, 0.56, 0.88, 0.40].forEach((w, i) => { x.fillStyle = i === 3 ? '#8fb4ff' : '#4d7fe0'; x.beginPath(); x.roundRect(20, 48 + i * 31, (W - 40) * w, 16, 8); x.fill(); });
  sheet(1, '#dcf7ec', '#0f9c76'); sign(1, 'M-26 2 L-8 20 L27 -18', '#0f9c76'); sheet(2, '#ffe6e8', '#d92b45'); sign(2, 'M-20 -20 L20 20 M20 -20 L-20 20', '#d92b45');
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.repeat.set(1 / 3, 1); return t; };
const screenMat = () => once('pl-screen', () => { const t = screen(); return patch(new THREE.MeshStandardMaterial({ map: t, emissive: '#ffffff', emissiveMap: t, emissiveIntensity: 0.6, roughness: 0.22, metalness: 0 }), { rim: 0.05 }); });
/** its case stands on a board of oak that a brass arm holds to the column behind. arm = how long the arm is */
export function computer(side, arm) {
  const b = new Builder(), grey = pure('#cfd5dd'), dark = pure('#28313f'); b.add(G.rbox(0.60, 0.46, 0.26, 0.055, 3), grey, xf(0, 0.40, 0), 'plain'); b.add(G.rbox(0.525, 0.365, 0.03, 0.03, 2), dark, xf(0, 0.415, 0.122), 'plain'); b.add(G.rbox(0.26, 0.12, 0.20, 0.03, 2), grey, xf(0, 0.125, 0), 'plain'); b.add(G.rbox(0.40, 0.035, 0.28, 0.015, 2), grey, xf(0, 0.075, 0.03), 'plain');
  b.add(G.rbox(0.74, 0.05, 0.46, 0.02, 2), PAL.wood, xf(0, 0.03, 0), 'wood'); b.add(G.cyl(0.026, 0.026, arm, 12).rotateX(Math.PI / 2), PAL.brass, xf(-0.17 * side, -0.02, -arm), 'brass'); const g = b.build(); g.traverse(o => { o.raycast = () => {}; });
  const s = new THREE.Mesh(once('pl-glass', () => new THREE.PlaneGeometry(0.47, 0.315)), screenMat()); s.position.set(0, 0.415, 0.140); s.raycast = () => {}; g.add(s); return g;
}

// ---------- the names beside the rows, in the enamel of the other plates ----------
/** enamel that can grow pale: a name steps back with its part */
const enamel = map => patch(new THREE.MeshStandardMaterial({ map, roughness: 0.24, metalness: 0, transparent: true }), { rim: 0.05 });
const signs = lang => once('pl-signs' + lang, () => { const W = 420, H = 124, L = [['Sentries', '#0a7d60'], [lang === 'fr' ? 'Nœuds' : 'Nodes', '#33507d']], c = document.createElement('canvas'); c.width = W; c.height = H * 2; const x = c.getContext('2d'); x.textBaseline = 'middle'; x.textAlign = 'center';
  L.forEach(([s, col], i) => { x.fillStyle = col; x.fillRect(0, i * H, W, H); x.strokeStyle = '#ffffff66'; x.lineWidth = 3; x.beginPath(); x.roundRect(10, i * H + 10, W - 20, H - 20, 13); x.stroke(); x.fillStyle = '#fff'; x.font = '660 74px "Google Sans Flex Rounded", sans-serif'; x.fillText(s, W / 2, i * H + H / 2 + 5); });
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; });
export function sign(lang, row, w = 0.94, h = 0.277) { const g = G.rbox(w, h, 0.045, 0.02, 2), p = g.attributes.position, uv = new Float32Array(p.count * 2); for (let i = 0; i < p.count; i++) { uv[i * 2] = clamp(p.getX(i) / w + 0.5, 0.004, 0.996); uv[i * 2 + 1] = 1 - (row + 1 - clamp(p.getY(i) / h + 0.5, 0.01, 0.99)) / 2; } g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.deleteAttribute('color'); const m = new THREE.Mesh(g, enamel(signs(lang))); m.castShadow = true; m.raycast = () => {}; return m; }

/** whoever opens the plan without touching anything: the light climbs, part after part, seconds after it has begun */
const CLIMB = [['btc', 0], ['core', 0.34], ['node', 0.5], ['nevm', 0.68], ['sentry', 0.84], ['zk', 1.02], ['you', 1.36]], _o = new THREE.Vector3(), _p = new THREE.Vector3();
const unseen = () => once('pl-unseen', () => new THREE.MeshBasicMaterial({ visible: false }));

export class Machine {
  /** room: the part of the screen that is free, in fractions (see Stage.free) */
  constructor(S, { room = () => S.free() } = {}) {
    const c = this.c = this.home = S.ctx, port = this.port = c.portrait, M = this.M = S.model({ know: ['btc', 'core', 'nevm', 'sentry', 'zk', 'you', 'mark'], first: port ? 3002 : 3000 }); this.S = S; this.room = room; this.R = M.R; this.now = {}; this.want = {}; for (const p of PARTS) this.now[p] = this.want[p] = 1; this.glow = {}; this.veil = {}; this.waves = []; this.awake = 1;
    // what is still being prepared is dotted: everything between zkSYS and layer 1, and the landmark
    for (const l of M.ties) { if (l.part === 'zk') l.real = 0; l.way = [l.a, l.b, l.real]; if (!l.real) { l.dots.u.uNight = { value: 0 }; l.dots.u.uW.value = port ? 0.088 : 0.078; } } /* real dots of blue, even at the end of the day */
    for (const b of M.rows.core.list) b.u.uCard.value.set(0.09, -0.02, -0.16, 0); // a print stands beside the number of the block, not on it
    this.names = {}; for (const p in M.plates) { const q = M.plates[p]; q.material = enamel(q.material.map); this.names[p] = q; } M.pearl.halo.material.opacity = 0.44;
    // the lock: one block out of `every`, the newest whose turn has come. hold = it stays where it is
    this.every = port ? 3 : 5; this.last = this.prev = this.no(1); this.hold = false; this.shut = 1; M._ring = () => this.ring(); this.ring();
    // rows that can grow pale
    for (const p of ROWS) { const r = M.rows[p], lay = r.lay; r.vivid = 1; r.lay = () => { lay.call(r); if (r.vivid < 0.999) for (const b of r.list) b.clear(1 - (1 - b.u.uClear.value) * (PALE + (1 - PALE) * r.vivid)); return r; }; }
    // the Sentries keep the lanterns above, the nodes take the places below
    const W = M.watch, side = port ? [1] : [-1, 1], x = p => M.R + BESIDE[p][0]; [0, 1].forEach(i => W.spots[i].scale.setScalar(0.0001)); [[2, -1], [3, 1]].forEach(([i, s]) => { const o = W.spots[i]; if (port && s < 0) return void o.scale.setScalar(0.0001); o.position.set(s * x('sentry'), BESIDE.sentry[1], BESIDE.sentry[2]); o.scale.setScalar(0.78); }); W.place(); this.lamps = port ? [3] : [2, 3];
    const arms = new Builder(); for (const s of side) arms.add(G.cyl(0.024, 0.024, BESIDE.sentry[2] + 1.05, 12).rotateX(Math.PI / 2), PAL.brass, xf(s * (x('sentry') - 0.14), BESIDE.sentry[1] - 0.03, -1.05), 'brass').add(G.cyl(0.17, 0.17, 0.028, 24), PAL.brass, xf(s * x('sentry'), BESIDE.sentry[1] - 0.03, BESIDE.sentry[2]), 'brass'); const A = arms.build(); A.traverse(o => { o.raycast = () => {}; }); M.add(A);
    this.pcs = side.map(s => { const g = computer(s, BESIDE.node[2] + 1.05); g.position.set(s * x('node'), BESIDE.node[1], BESIDE.node[2]); g.rotation.y = s * -0.10; M.add(g); return g; }); this.show(BOOK);
    SIDE.forEach((p, i) => { const q = sign(c.lang, i), F = M.rows[i ? 'core' : 'nevm'].F; q.position.set(M.R + 0.31, F.y - F.size / 2 - 0.05 - 0.145, F.z + F.size * 0.30 + 0.03); M.add(q); this.names[p] = q; }); c.offs.push(() => { for (const p in this.names) this.names[p].material.dispose(); });
    // the lamps of the room where it is shown: warm, from above and from the front, while the day ends behind it
    c.light('#ffd6a0', port ? 26 : 44, [-M.R - 1.4, 7.5, 4.7], 20); c.light('#ffe9cf', port ? 12 : 22, [M.R + 1.5, 4.2, 5.3], 18);
    this.flies = c.app.reduced ? [] : Array.from({ length: port ? 3 : 4 }, () => { const p = S.pearl({ ours: false, r: 0.075 }); p.visible = false; return p; }); this.turn = 0; this.beat = 0.6; this.trade = new Trade(this); this.calls = -1; c.on((dt, t) => this.update(dt, t)); this.idle();
  }

  // ---------- numbers and places ----------
  /** the number of the block of Core at a place, 0 = the one being filled */
  no(at) { return this.M.num + this.M.rows.core.made - at; }
  /** the block of Core that carries a number, or null */
  core(n) { return this.M.rows.core.list.find(b => this.no(b.at) === n) || null; }
  /** where the middle of a place is, on the stage */
  at(row, i, dx = 0, dy = 0, dz = 0) { return this.M.rows[row].place(i).add(V([dx, dy, dz])).add(this.M.position); }
  /** in front of the screen of the computer on the right */
  desk(dz = 0.45, i = this.pcs.length - 1) { return this.pcs[i].position.clone().add(V([0, 0.42, dz])); }
  /** the flame of the lantern on the right */
  lamp(i = 3) { return this.M.watch.at(i); }

  // ---------- the lock ----------
  ring() {
    const core = this.M.rows.core, twin = this.M.rows.nevm, L = this.M.lock; if (this.bare) { L.visible = false; for (const r of [core, twin]) for (const q of r.list) q.mint(0); return; } if (!this.hold && !(this.trade?.p && this.trade.locks)) /* the page of a part shows it when its turn comes */ while (this.last + this.every <= this.no(1)) { this.prev = this.last; this.last += this.every; this.shut = 0; }
    const b = this.core(this.last); if (b && b.at > 0 && b.at <= core.n) { if (L.parent !== b) b.add(L); L.visible = true; L.set(ease(clamp(this.shut / 0.7))); L.clip(clamp((this.shut - 0.72) / 0.28)); } else L.visible = false;
    const k = clamp((this.shut - 0.7) / 0.3); for (const r of [core, twin]) for (const q of r.list) { const n = this.no(q.at); q.mint(q.at < 1 || n > this.last ? 0 : n > this.prev ? k : 1); }
  }
  /** the Sentries sign one after the other, then the lock closes on block b of Core, and everything before it turns mint, its twins too */
  async lock(b, dur = 1.5) {
    const c = this.c, n = this.no(b.at); this.hold = true; this.awake = 1; for (let i = 0; i < this.lamps.length; i++) { this.flare = 1; c.sfx('ring', { pitch: 4 + i * 5 }); await c.wait(0.34); } this.prev = this.last; this.last = n; this.shut = 0; let hit = false;
    await c.tween(dur, k => { this.shut = k; this.ring(); if (k > 0.72 && !hit) { hit = true; c.sfx('lock'); } }, 'lin'); c.sfx('good');
  }

  /** an experiment where the lock plays no part: it opens, and goes */
  async unlock(dur = 0.5) { await this.c.tween(dur, k => { this.prev = Math.min(this.prev, this.last - 99); this.shut = 1 - k; this.ring(); }, 'lin'); this.bare = true; this.ring(); }
  /** an experiment begins with the last lock at place i: blocks are added until it is there, or a newer lock closes. Returns the block that carries it */
  async held(i) { const at = () => this.core(this.last)?.at ?? 99; while (at() < i) await this.mine(0.5); if (at() > i) { this.prev = this.last; this.last = this.no(i); await this.c.tween(0.8, k => { this.shut = k; this.ring(); }, 'lin'); } return this.core(this.last); }

  // ---------- what the machine does ----------
  /** it goes on by itself, slowly */
  idle() { this.hold = false; this.M.run(0.5); return this; }
  /** what was moving comes to its place */
  async rest(dur = 0.4) { await this.M.rest(dur); }
  /** layer 1 adds a block: one mining, two twins. zkSYS makes several of its own meanwhile */
  async mine(dur = 1.15, rows = ['core', 'nevm']) { const L = rows.map(p => this.M.rows[p]); this.c.sfx('whoosh', { d: 0.4 }); await this.c.tween(dur, k => { for (const r of L) r.tick(k); }, 'lin'); for (const r of L) { r.shift(); r.tick(0); } this.c.sfx('lock'); }
  /** what the computers show: BOOK, YES or NO */
  show(i) { screenMat().map.offset.x = i / 3; return this; }

  /** while it works by itself, small payments go into the blocks that are being filled: from the nodes to layer 1, from the top board to zkSYS */
  flow(dt) {
    const M = this.M; if ((this.beat -= dt) < 0 && !this.hold && !this.trade.p && M.speed > 0) { this.beat = this.port ? 1.0 : 0.7; const part = ['zk', 'core', 'zk', 'nevm'][this.turn++ % 4], r = M.rows[part], p = this.flies.find(q => !q.visible); if (p && this.want[part] && (part === 'zk' || r.c < 0.30)) { const up = part === 'zk'; p.a = up ? new THREE.Vector3(M.R * 0.99, 6.30, -0.05) : this.desk(0.2); p.b = r.block(0); p.row = r; p.t = 0; p.m = up ? new THREE.Vector3(M.R * 0.99 + 0.10, 6.75, 0.45) : p.a.clone().add(V([-0.15, part === 'core' ? 0.95 : 1.95, 0.75])); p.visible = true; } }
    for (const p of this.flies) if (p.visible) { p.t += dt / 1.15; const k = Math.min(1, p.t), e = ease(k), u = 1 - e, b = p.b.position, y = p.row.position; p.position.set(p.a.x * u * u + p.m.x * 2 * u * e + (b.x + y.x) * e * e, p.a.y * u * u + p.m.y * 2 * u * e + (b.y + y.y) * e * e, p.a.z * u * u + p.m.z * 2 * u * e + (b.z + y.z) * e * e).add(M.position); p.scale.setScalar(Math.max(0.001, Math.min(1, k * 6, (1 - k) * 7))); if (k >= 1) p.visible = false; }
  }

  // ---------- the light: which part is meant ----------
  /** these parts keep their colours, the others step back. Nothing = all of them */
  light(...on) { this.trade.stop(); this.calls = -1; on = on.flat().filter(Boolean); for (const p of PARTS) this.want[p] = !on.length || on.includes(p) ? 1 : 0; this.drawer = null; return this; }
  /** the part one looks at: it keeps its colours, and its row comes out like a drawer. 'all' = everything in its place */
  open(p) { this.light(p === 'all' ? null : p); this.drawer = p; return this; }
  /** the page of a part: what it gets and what it gives, one thing after the other. way(w) says which line of the panel is meant */
  tell(p, way) { this.trade.start(p, way); return this; }
  /** the whole machine, and nobody has touched anything yet: now and then the light climbs again, from the neighbor up to the player, and runs along the names */
  call(after = 6) { this.calls = after; return this; }
  /** a wave of light runs along a part */
  hail(p) { this.waves = [...this.waves.filter(w => w.p !== p), { p, t: 0 }]; return this; }
  /** the row under the pointer answers */
  over(p) { this.hot = p; return this; }
  update(dt, t) {
    const M = this.M, wave = p => this.waves.find(w => w.p === p), swell = p => { const w = wave(p); return w ? Math.sin(clamp(w.t) * Math.PI) : 0; }; let L = false; for (const p of PARTS) { const v = this.now[p], w = this.want[p]; if (Math.abs(v - w) > 0.002) { this.now[p] = damp(v, w, 5, dt); L = true; } else this.now[p] = w; }
    for (const p in this.names) this.names[p].material.opacity = (0.44 + 0.56 * this.now[p]) * (this.veil[p] = damp(this.veil[p] ?? 1, this.now[p] < 0.6 && this.covered(this.names[p]) ? 0 : 1, 9, dt));
    for (const p of ROWS) { const r = M.rows[p], out = this.drawer === p ? DRAWER[p] : 0; if (Math.abs(r.out - out) > 0.0008) { const d = damp(r.out, out, 5.5, dt); if (p !== 'btc') this.names[p].position.z += d - r.out; r.out = d; L = true; } if (L) { r.vivid = this.now[p]; r.lay(); } const want = this.hot === p ? 0.22 : 0, g = this.glow[p] = damp(this.glow[p] || 0, want, 9, dt), run = wave(p); if (g > 0.004 || run || r.wet) { r.wet = g > 0.004 || !!run; for (const b of r.list) if (b.at) b.lit(g + (run ? 0.6 * Math.exp(-Math.pow(((r.n - b.at) / r.n * 1.2 - run.t * 1.5 + 0.2) * 4, 2)) : 0)); } }
    for (const w of this.waves) w.t += dt / 0.9; this.waves = this.waves.filter(w => w.t < 1.4);
    if (!this.hold && this.shut < 1) { this.shut = Math.min(1, this.shut + dt / 1.3); this.ring(); }
    for (const l of M.ties) { const n = this.now, k = l.part === 'nevm' ? Math.max(n.nevm, n.core) : l.part === 'zk' ? n.zk : l.part === 'btc' ? Math.max(n.btc, n.core) * 0.5 + n.btc * 0.5 : n.btc; l.on = (0.16 + 0.84 * k) * (l.off ? 0 : 1); }
    const f = this.flare = damp(this.flare || 0, 0, 3, dt), s = this.now.sentry, beat = this.want.sentry && !this.want.core || wave('sentry') ? 0.10 + 0.10 * Math.sin(t * 3.2) : 0, k = this.awake * ((0.30 + 0.70 * s) + beat + (this.hot === 'sentry' ? 0.25 : 0) + f * 0.5); if (Math.abs(k - (this._k ?? -1)) > 0.004) { this._k = k; for (const i of this.lamps) M.watch.set(i, 'mint', k); }
    screenMat().emissiveIntensity = 0.16 + 0.50 * this.now.node + (this.hot === 'node' ? 0.2 : 0) + 0.35 * swell('node'); M.key.light('#3f8dff', 0.45 + 0.5 * this.now.you + (this.hot === 'you' ? 0.5 : 0) + 0.8 * swell('you'));
    for (const p in this.names) this.names[p].scale.setScalar(1 + 0.09 * swell(p)); this.slide(dt); this.trade.update(dt); if (this.calls >= 0 && (this.calls -= dt) < 0) { this.calls = 8; if (!this.c.app.reduced) CLIMB.forEach(([p, at]) => quiet(this.home.wait(at).then(() => { if (this.calls > 0) this.hail(p); }))); }
    this.flow(dt); const hop = this.want.you && !this.want.core && M.pearl.visible ? 1 : 0; this.hop = damp(this.hop || 0, hop, 4, dt); M.pearl.position.y = 6.42 + this.hop * (0.07 + 0.05 * Math.sin(t * 2.2));
  }

  /** does a word stand before this name? One that has stepped back then goes altogether: half a name says nothing */
  covered(q) {
    const { camera: cam, ui } = this.c.app, B = q.geometry.boundingBox || (q.geometry.computeBoundingBox(), q.geometry.boundingBox); q.getWorldPosition(_p); const k = cam.projectionMatrix.elements[5] * innerHeight / 2 / Math.max(0.1, -_o.copy(_p).applyMatrix4(cam.matrixWorldInverse).z), x = (_p.project(cam).x * 0.5 + 0.5) * innerWidth, y = (0.5 - _p.y * 0.5) * innerHeight;
    for (const T of ui.tags || []) if (T.lit && Math.abs(T.hx + T.ox - x) < T.w / 2 + B.max.x * k && Math.abs(T.hy + T.oy - y) < T.h / 2 + B.max.y * k) return true; return false;
  }
  /** a picture that shows only one end of the rows: the name of each row slides along its rail, so that it is always whole beside the words or at the edge of a phone */
  slide(dt) {
    const M = this.M, cam = this.c.app.camera, x0 = 2 * (this.left ?? 0.03) - 1, o = M.worldToLocal(_o.copy(cam.position)); for (const p in M.plates) { const q = M.plates[p], home = q.home ??= q.position.x; q.getWorldPosition(_p).project(cam); M.worldToLocal(_p.set(x0, clamp(_p.y, -1, 1), 0.5).unproject(cam)).sub(o); const x = o.x + _p.x * (q.position.z - o.z) / _p.z + 0.64; q.position.x = damp(q.position.x, clamp(x, home, this.R - 0.9), 9, dt); }
  }

  // ---------- the pictures ----------
  /** the camera shows a part, and what is next to it: 'all', a part, or a box { x, y, w, h } */
  look(p = 'all', { dur = 1.4, yaw = VIEW[p]?.[2] ?? -0.12, pitch = VIEW[p]?.[3] ?? 0.13, soft = p === 'all' ? 0.22 : 0.4, ...o } = {}) {
    const R = this.R, port = this.port, v = VIEW[p], [x, w] = (port ? TALL : FLAT)[p] || [], at = p?.w ? p : v ? { x, y: v[0], w, h: v[1] } : { x: 0, y: 3.42, w: R * 2 + (port ? 1.62 : 1.75), h: 7.05 }, P = this.M.position;
    this.left = (o.area || this.room)().x0; const go = this.S.frame([{ at: [P.x + at.x, P.y + at.y, P.z], w: at.w, h: at.h }], { dur, yaw, pitch, soft, big: 9, beside: true, area: this.room, ...o }); quiet(go); return go;
  }

  // ---------- the places to touch ----------
  /** one invisible box for each part, on both sides for what stands on both sides: [part, box] */
  get zones() {
    if (this._z) return this._z; const R = this.R, L = this._z = [], box = (p, x0, x1, z = 1.7) => { const [y0, y1] = TOUCH[p], m = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, y1 - y0, z), unseen()); m.position.set((x0 + x1) / 2, (y0 + y1) / 2, 0); this.M.add(m); L.push([p, m]); }, out = R + 0.86;
    for (const p of ['you', 'zk', 'btc']) box(p, -out, out); for (const p of ['nevm', 'core']) box(p, this.port ? -out : -R - 0.06, R + 0.04); for (const p of SIDE) { box(p, R + 0.05, out); if (!this.port) box(p, -out, -R - 0.07); } return L;
  }

  // ---------- after a script ----------
  /** everything goes back to its place, and the machine to its work */
  heal() {
    const M = this.M; this.c = M.ctx = this.home; this.awake = 1; this.bare = false; this.show(BOOK); this.light();
    for (const p of ROWS) { const r = M.rows[p]; r.c = 0; if (r.k > 0.4) { r.k = 0; r.shift(); } r.slide = 0; r.k = 0; r.known = 1; r.line.go(1).pulse(-1); r.line.k(1); for (const b of r.list) { b.full = b.at ? 1 : 0; b.out = false; b.visible = true; if (b.glass !== r.F.kind || b.from) b.tint(r.F.kind, 1); b.card(null, 0, 0).heavy(0).mint(0).lit(0); b.position.y = 0; b.rotation.set(0, 0, 0); b.scale.setScalar(1); if (b.ours) b.show(b.pays, false); } r.lay(); r.tick(0); }
    for (const l of M.ties) { [l.a, l.b, l.real] = l.way; l.off = false; l.pulse(-1); } M.pearl.visible = true; this.shut = 1; this.hold = false; this.ring(); return this.idle();
  }
}
export { quiet, ease };
