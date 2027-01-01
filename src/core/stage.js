// The lesson kit. Every chapter shows blocks, chains, locks and payments with the pieces of this file, so that one thing always has one look.
//
//   const S = stage(ctx);                                  one per chapter
//   const c = S.chain({ at: [0, 1.4, 0], axis: 'x' });     blocks on one forged chain: oldest left or below, newest right or above
//   const b = await c.push({ ours: true });                a new block arrives, hooks on, the older ones slide away and fade
//   const d = c.branch(1, { lane: [0, 2.3, 0] });          a second version of the story, on its own lane, that never crosses the first
//   await c.lock(b);                                       a mint ring closes around the block, the edges of everything below turn mint
//   const p = S.pearl(); await p.into(b);                  our payment, the only golden thing on screen, and it stays visible inside the glass
//   S.frame([c, d], { dur: 1.4 });                         the camera that shows exactly these things between the instruction and the caption, on any screen
//   S.label(b, 'key', { side: 'r' });                      two labels at most: the oldest one leaves by itself
//
// Rules: at most three kinds of things, five blocks per chain, nothing that overlaps. Kinds of glass: sys, nevm, zk, btc, bad, old, clear.
import { THREE, glow } from './kit.js';
import { patch } from './env.js';
import { clamp, damp } from './noise.js';
import { GLASS, MINT, GOLD, once, C, V, rnd, Thread } from './stage_base.js';
import { N, FLOOR, glassMat, brickGeo, Shade, pearlGeo, pearlMat } from './stage_glass.js';
import { Links, Lock, steel, silver, jade, eyesGeo } from './stage_metal.js';
import { Print, Lanterns, Key, Hammer } from './stage_pieces.js';
import { Basin } from './stage_basin.js';
import { PLAY } from './stage_play.js';
import { Model } from './stage_model.js';
export { GLASS, MINT, GOLD, Thread, Links, Lock, steel, silver, jade, brickGeo, Print, Lanterns, Key, Hammer, Basin };
const Y = new THREE.Vector3(0, 1, 0);
const TIERS = [[-0.25, 0.21], [0.03, 0.24], [0.28, 0.17], [-0.2, -0.07], [0.09, -0.05], [0.27, -0.10], [-0.25, -0.25], [0.02, -0.25], [0.21, -0.27], [-0.08, 0.07]]; // where payments rest on the floor of a block; the second place is ours

// ---------- blocks ----------
const boxGeo = () => once('st-box', () => brickGeo()), noNum = () => once('st-nonum', () => { const t = new THREE.DataTexture(new Uint8Array(4), 1, 1); t.needsUpdate = true; return t; });
/** the number of a block, engraved in a corner of its front and filled with white enamel */
function engrave(s) { const c = document.createElement('canvas'); c.width = 480; c.height = 160; const x = c.getContext('2d'), f = p => `620 ${p}px "Google Sans Flex Rounded", sans-serif`; x.font = f(134); x.fillStyle = '#fff'; x.textBaseline = 'middle'; const w = x.measureText(s).width; if (w > 464) x.font = f(134 * 464 / w); x.fillText(s, 6, 88); const t = new THREE.CanvasTexture(c); t.anisotropy = 8; return t; }

/** One block. size = its side in metres. It is an ordinary Group: position, rotation and scale are yours. */
export class Block extends THREE.Group {
  constructor({ kind = 'sys', n = '', pays = 5, ours = false, size = 1.5, clear = kind === 'clear', heavy = 0, seed = Math.random() * 99 } = {}) {
    super(); this.size = size; this.seed = seed; this.kind = kind; this.pays = pays; this.isBlock = true; const T = GLASS[kind].map(C), P = this.P = Array.from({ length: N }, (_, i) => new THREE.Vector4(TIERS[i][0] + (rnd(seed + i) - 0.5) * 0.05, -0.25, TIERS[i][1] + (rnd(seed + i + 40) - 0.5) * 0.05, 0)); P[1].z = Math.min(P[1].z, 0.243); /* the place of our payment, larger than the others: never through the front wall */ this.R = P.map((p, i) => 0.094 + rnd(seed + i + 70) * 0.022);
    const u = this.u = { uA: { value: T[0] }, uB: { value: T[1] }, uC: { value: T[2] }, uP: { value: P }, uGold: { value: 0 }, uFoul: { value: new THREE.Vector2(2, 0) }, uMint: { value: 0 }, uClear: { value: 0 }, uFade: { value: 0 }, uLit: { value: 0 }, uDense: { value: 1 }, uNum: { value: noNum() }, uNumK: { value: 0 }, uNumS: { value: 1 }, uDust: { value: kind === 'old' ? 1 : 0 }, uBub: { value: [0, 1, 2].map(i => new THREE.Vector4((rnd(seed + i + 9) - 0.5) * 0.8, i < 2 ? -0.40 - rnd(seed + i) * 0.05 : 0.42, 0.18 + rnd(seed + i + 3) * 0.2, 0.0075 + rnd(seed + i + 6) * 0.009)) }, uAxis: { value: new THREE.Vector3() }, uCard: { value: new THREE.Vector4(0, 0.06, -0.16, 0) }, uCardS: { value: 1 }, uCardC: { value: new THREE.Color() } };
    this.m = glassMat(u); this.body = new THREE.Mesh(boxGeo(), this.m);  this.body.scale.setScalar(size); this.add(this.body); this.glass = kind;
    this.heavy(heavy); this.clear(clear ? 1 : 0); this.number(n); this.show(pays, ours);
  }
  /** its number, or '' */
  number(s) { s = String(s ?? ''); this.n = s; if (this.u.uNum.value !== noNum()) this.u.uNum.value.dispose(); this.u.uNum.value = s ? engrave(s) : noNum(); this.u.uNumK.value = s ? 1 : 0; this.u.uNumS.value = 0.74; return this; }
  /** how many payments rest inside, at once; ours = the golden pearl is one of them */
  show(pays = this.pays, ours = this.ours) { this.pays = pays; this.ours = !!ours; this.u.uGold.value = ours ? 1 : 0; for (let i = 0; i < N; i++) this.put(i, i === 1 ? (ours ? 1 : pays > 1 ? 1 : 0) : i < pays ? 1 : 0); return this; }
  /** place i, 0 = not there, 1 = resting on the floor; in between it falls */
  put(i, k) { const p = this.P[i], r = i === 1 && this.ours ? 0.150 : this.R[i], y0 = +FLOOR + r; p.w = k <= 0 ? 0 : r * Math.min(1, k * 5); p.y = y0 + (k >= 1 || k <= 0 ? 0 : Math.abs(Math.cos(k * Math.PI * 1.5)) * (1 - k) * 0.66); }
  /** one payment inside turns red, the third one if nothing else is said: somebody has changed it, or it belongs to somebody who cheats */
  foul(k = 1, i = 2) { this.u.uFoul.value.set(i, k); return this; }
  /** a fingerprint stands inside: kind = whose block it is, seed = its drawing, k 0..1 = how much of it is there */
  card(kind, seed, k = 1) { const u = this.u; if (kind) { u.uCardC.value.set(GLASS[kind][0]); u.uCardS.value = seed; } u.uCard.value.w = 0.215 * k; return this; }
  /** where the tile stands, in the space of the parent of this block */
  slot(out = new THREE.Vector3()) { const c = this.u.uCard.value; return out.set(c.x, c.y, c.z).multiplyScalar(this.size).applyQuaternion(this.quaternion).multiply(this.scale).add(this.position); }
  /** where our payment rests, in the space of the parent of this block */
  spot(out = new THREE.Vector3()) { return out.set(this.P[1].x, +FLOOR + 0.15, this.P[1].z).multiplyScalar(this.size).applyQuaternion(this.quaternion).multiply(this.scale).add(this.position); }
  clear(k) { this.u.uClear.value = k; return this; } heavy(k) { this.w = k; this.u.uDense.value = 1 + k * 1.1; this.body.scale.setScalar(this.size * (1 + k * 0.16)); this.eyes?.scale.setScalar(this.body.scale.x); return this; }
  mint(k) { this.u.uMint.value = k; return this; } lit(k) { this.u.uLit.value = k; return this; }
  /** an open block: its lid waits above it, a little tilted. 1 = open, 0 = closed */
  open(k = 1) { if (!this.lid) { if (k <= 0) return this; const l = this.lid = new THREE.Mesh(once('st-lid', () => brickGeo(1, 0.10, 1, 0.026)), once('st-lidm', () => patch(new THREE.MeshLambertMaterial({ color: '#dcebff', transparent: true, depthWrite: false }), { rim: 0, local: true, key: 'lid', extraFrag: `{ // the same clear glass as the block, seen almost along its thickness
    float nv = clamp(abs(dot(sysN, sysV)), 0.0, 1.0), fz = 0.04 + 0.86*pow(1.0 - nv, 4.0), mx_ = max(abs(vON.x), max(abs(vON.y), abs(vON.z))), day = 1.0 - uNight; vec3 rf = reflect(sysV, sysN), sk = skyBase(normalize(vec3(rf.x, abs(rf.y) + 0.03, rf.z))); float e = smoothstep(0.955, 0.86, mx_), hr = smoothstep(0.985, 0.955, mx_)*(1.0 - e), side = smoothstep(0.7, 0.9, 1.0 - abs(vON.y)), dl = max(dot(sysN, uKeyDir), 0.0), hl = pow(max(dot(rf, uKeyDir), 0.0), 200.0);
    outgoingLight = mix(vec3(0.44, 0.60, 0.68)*mix(0.55, 1.0, day), sk, fz) + vec3(0.62, 0.74, 0.82)*(e*(0.16 + 0.75*dl) + hr*(0.30 + 0.9*dl))*mix(0.6, 1.0, day) + uKeyCol*hl*0.5; diffuseColor.a = clamp(0.20 + 0.62*fz + 0.42*side + 0.50*e + 0.55*hr + hl, 0.0, 0.96); }` }))); l.castShadow = false; l.renderOrder = 3; this.add(l); } const s = this.size, e = clamp(k); this.lid.visible = e > 0.004; this.lid.scale.setScalar(s * 1.002); this.lid.position.set(0.12 * s * e, s * (0.45 + 0.44 * e), -0.10 * s * e); this.lid.rotation.set(0.16 * e, 0, -0.16 * e); return this; }
  /** 0 = there, 1 = gone in the light */
  fade(k) { this.u.uFade.value = clamp(k); const on = k > 0.002; this.m.transparent = on; /* the same shader draws both: nothing to prepare again */ this.m.depthWrite = k < 0.6; /* almost gone: the lens softens again what stands behind, instead of leaving a sharp window in a soft picture */ this.visible = k < 0.995; if (this.eyes) this.eyes.visible = k < 0.4; return this; }
  /** colour between two kinds of glass */
  tint(kind, k = 1) { const from = (this.from ||= GLASS[this.glass].map(C)), to = GLASS[kind].map(C); ['uA', 'uB', 'uC'].forEach((q, i) => this.u[q].value.lerpColors(from[i], to[i], k)); const d0 = this.dusty ||= [this.u.uDust.value]; this.u.uDust.value = d0[0] + ((kind === 'old' ? 1 : 0) - d0[0]) * k; if (k >= 1) { this.glass = kind; this.from = this.dusty = null; } return this; }
  /** the chain hooks on here: an eye bolt on two opposite faces. axis 'x' or 'y' */
  thread(axis) { this.u.uAxis.value.copy(axis === 'y' ? Y : new THREE.Vector3(1, 0, 0)); this.eyes?.removeFromParent(); const e = this.eyes = new THREE.Mesh(eyesGeo(), steel({ color: '#b2b6ba' })); e.scale.setScalar(this.body.scale.x); if (axis === 'y') e.rotation.z = Math.PI / 2; e.castShadow = true; e.raycast = () => {}; this.add(e); return this; }
  dispose() { this.m.dispose(); if (this.u.uNum.value !== noNum()) this.u.uNum.value.dispose(); }
}

// ---------- payments ----------
export class Pearl extends THREE.Group {
  constructor(S, { ours = true, r = ours ? 0.24 : 0.15 } = {}) { super(); this.S = S; this.ours = ours; this.r = r; this.ball = new THREE.Mesh(pearlGeo(), pearlMat(ours, ours)); this.ball.scale.setScalar(r); this.ball.castShadow = true; this.add(this.ball); this.isPearl = true; if (ours) { this.halo = glow('#a06a1c', r * 5.2, 0.28); this.add(this.halo); const u = this.ball.material.uniforms.uGlow; S.ctx.on(dt => { this.ball.rotation.y += dt * 0.35; u.value = 0.05 + Math.max(0, this.halo.material.opacity - 0.24) * 1.1; /* the light inside follows the light around */ }); } }
  dispose() { if (this.ours) { this.ball.material.dispose(); this.halo.material.dispose(); } }
  /** signed: a thin white line runs once around it, and stays. k 0..1 */
  sign(k = 1) { this.signed = k; this.ball.material.uniforms.uSign.value = k; return this; }
  /** flies along a soft arc */
  fly(to, { dur = 0.8, arc = 1.1, ease = 'io' } = {}) { const a = this.position.clone(), b = V(to), m = a.clone().lerp(b, 0.5); m.y = Math.max(a.y, b.y) + arc; const q = new THREE.QuadraticBezierCurve3(a, m, b); return this.S.ctx.tween(dur, k => { q.getPoint(clamp(k), this.position); }, ease); }
  /** goes into a block through its top, then rests inside: from now on the block shows it */
  async into(b, { dur = 0.85 } = {}) { const c = this.S.ctx, p = b.spot(), top = p.clone(); top.y = b.position.y + b.size * 0.62; const s = this.parent && this.parent !== b.parent ? b.parent : null; if (s) s.attach(this); await this.fly(top, { dur, arc: 0.7 }); c.sfx('drop'); b.show(b.pays, this.ours || b.ours); const i = this.ours ? 1 : 0; this.visible = false; await c.tween(0.42, k => { b.put(i, 0.12 + 0.88 * k); b.lit(0.35 * Math.sin(k * Math.PI)); }, 'lin'); b.put(i, 1); b.lit(0); return this; }
  /** comes out of a block */
  async from(b, to, o) { this.position.copy(b.spot()); this.visible = true; b.show(b.pays, false); b.put(1, 0); return this.fly(to, o); }
}

// ---------- chains ----------
/**
 * Blocks on one thread. axis 'x' (computers) or 'y' (phones); 'auto' picks for you. at = place of the newest block at the start.
 * count blocks are there at the beginning, never more than `max` are visible: the chain slides, the oldest melt.
 */
export class Chain extends THREE.Group {
  constructor(S, { at = [0, 1.5, 0], axis = 'auto', kind = 'sys', size = 1.5, gap = 0.55, first = 1000, count = 3, max = (axis === 'y' || axis === 'auto' && S.ctx.portrait) ? 4 : 5, pays = 5, base = null, lane = [0, 0, 0], numbers = true } = {}) {
    super(); this.S = S; this.kind = kind; this.numbers = numbers; this.size = size; this.axis = axis === 'auto' ? (S.ctx.portrait ? 'y' : 'x') : axis; this.dir = this.axis === 'y' ? new THREE.Vector3(0, 1, 0) : new THREE.Vector3(1, 0, 0); this.step = size * (1 + gap); this.max = max; this.room = this.axis === 'y' ? max - 1 : 0; this.pays = pays; this.base = base; this.lane = V(lane); this.off = 0; this.go = 0; this.blocks = []; this.locks = []; this.kids = [];
    this.at = V(at); this.first = base ? base.i + 1 : first; this.next = this.first; this.line = new Links({ size, color: { btc: '#ff9a3c', bad: '#ff4a5e', nevm: '#9b80ff', zk: '#ff8fd0' }[kind] || '#4c97ff', cut: () => this.base ? [this.base, ...this.blocks.filter(b => !b.free)] : this.blocks.filter(b => !b.free) }); this.add(this.line); this.shift = 0; this.want = 0;
    for (let i = 0; i < count; i++) this._make({}); if (!base) this.shift = this.want = this._goal(); this.settle(); S.ctx.on(dt => this.tick(dt));
  }
  _make(o) { const b = o.isBlock ? o : new Block({ kind: this.kind, size: this.size, pays: this.pays, n: this.numbers ? this.S.num(this.next) : '', ...o }); b.i = this.next++; b.chain = this; b.thread(this.axis); this.blocks.push(b); this.add(b); this.S.cast(b); return b; }
  /** a chain that lies on its side keeps its newest block at `at` ; a chain that stands grows from `at`, and slides down once it is as tall as allowed */
  _goal(i = this.blocks.at(-1)?.i ?? this.first) { return -i + Math.min(this.room, i - this.first); }
  /** place of number i along the thread */
  place(i, out = new THREE.Vector3()) { const root = this.root; return out.copy(root.at).addScaledVector(this.dir, (i + root.shift) * this.step).add(this.lane); }
  get root() { let c = this; while (c.base) c = c.base.chain; return c; }
  get tip() { return this.blocks.at(-1) || this.base; }
  block(i) { return this.blocks.find(b => b.i === i) || this.base?.chain.block(i); }
  tick(dt) { const r = this.root; if (r === this && Math.abs(this.want - this.shift) > 1e-4) this.shift = damp(this.shift, this.want, 5, dt); this.settle(); }
  /** puts everything in its place: positions, fading of the old end, thread */
  settle() {
    const r = this.root, last = r.lead ?? r.blocks.at(-1)?.i ?? 0, p = new THREE.Vector3(); for (const b of this.blocks) { if (!b.free) b.position.copy(this.place(b.i, p)); const age = r.room - (b.i + r.shift) - (this.max - 1), f = clamp(age) * 0.999; b.fade(Math.max(f, b.gone || 0)); } void last;
    const B = this.blocks.filter(b => !b.free), head = B.at(-1), end = head ? head.position : this.base?.position; if (!end) return; let pts; if (this.base) { const a = this.base.position, f = B[0]?.position || this.place(this.first, p).clone(), m = this.step * 0.5; pts = [a, a.clone().addScaledVector(this.dir, m * 0.55).addScaledVector(this.lane, 0.1), f.clone().addScaledVector(this.dir, -m * 0.75).addScaledVector(this.lane, -0.04), f]; if (head && head !== B[0]) pts.push(end.clone()); this.line.u.uTail.value = 0; } else { const a = this.place(Math.max(this.first - 1.4, r.room - r.shift - this.max + 0.2), p).clone(); if (this.axis === 'y') a.y = Math.max(a.y, (this.S.floor ?? -9) + 0.02); pts = [a, end.clone()]; this.line.u.uTail.value = 0.18; } this.line.set(pts);
    if (this.hope && head) { const h = this.hope; h.now = damp(h.now || 0, h.want || 0, 6, 0.016); h.k(h.now); if (h.now > 0.004) h.set([head.position.clone().addScaledVector(this.dir, this.size * 0.5), this.place(this.next, p).clone().addScaledVector(this.dir, -this.size * 0.5)]); }
  }
  /** a new block comes from `from` (default: from above) and hooks on */
  async push(o = {}, { from = [0, 2.6, 1.2], dur = 0.75, sound = 'lock', slide = true } = {}) { const c = this.S.ctx, b = this._make(o); b.free = true; const r = this.root; if (slide && !this.base) r.want = this._goal(b.i); const w0 = V(from); b.fade(0.99); await c.tween(dur, (k, t) => { const p = this.place(b.i); b.position.copy(p).addScaledVector(w0, Math.pow(1 - t, 2.4)); b.gone = 1 - Math.min(1, t * 2.2); b.fade(b.gone); }, 'lin'); b.free = false; b.gone = 0; c.sfx(sound); this.line.pulse(1); await c.tween(0.35, k => { b.lit(0.55 * (1 - k)); this.line.pulse(1 - k * 0.4); }, 'out'); this.line.pulse(-1); return b; }
  /** a block that is already on the stage drops into its place at the end of the chain */
  async hook(b, { dur = 0.26, sound = 'lock', slide = true } = {}) { const c = this.S.ctx, a = b.position.clone(), q = b.quaternion.clone(), one = new THREE.Quaternion(); this._make(b); b.free = true; const r = this.root; if (slide && !this.base) r.want = this._goal(b.i); await c.tween(dur, k => { b.position.lerpVectors(a, this.place(b.i), k); b.quaternion.slerpQuaternions(q, one, k); }, 'in'); b.free = false; this.wait(0); c.sfx(sound); this.line.pulse(1); await c.tween(0.35, k => { b.lit(0.55 * (1 - k)); this.line.pulse(1 - k * 0.4); }, 'out'); this.line.pulse(-1); return b; }
  /** makes room for the next block before it comes. max = how many blocks stay in view from now on */
  ahead(max = this.max) { this.max = max; if (this.axis === 'y') this.room = max - 1; this.want = this._goal(this.next); return this; }
  /** the whole chain comes out of the light */
  async show(dur = 0.8) { const c = this.S.ctx, L = [...this.blocks]; await c.tween(dur, k => { for (const b of L) b.gone = 1 - k; this.line.k(k); }, 'out'); return this; }
  /** the whole chain moves so that its reference place (see _goal) comes to a point */
  shiftTo(at, dur = 1.1) { const a = this.at.clone(), b = V(at); return this.S.ctx.tween(dur, k => { this.at.lerpVectors(a, b, k); }, 'io'); }
  /** the thread goes on, dotted, towards the place that waits for the next block. k 0..1 */
  wait(k = 1) { if (!this.hope) { if (k <= 0) return this; this.hope = new Thread([[0, 0, 0], [1, 0, 0]], { color: '#2a78ff', width: this.size * 0.026, dots: this.size * 0.15, tail: 0, head: 0.25 }); this.add(this.hope); } this.hope.want = k; return this; }
  /** removes the newest block: it lifts and melts */
  async pop({ dur = 0.5, to = [0, 1.6, 0.8] } = {}) { const c = this.S.ctx, b = this.blocks.at(-1); if (!b) return null; b.free = true; const p = b.position.clone(), w = V(to); await c.tween(dur, k => { b.position.copy(p).addScaledVector(w, k); b.gone = k; b.fade(k); }, 'in'); this.blocks.pop(); this.next--; this.remove(b); b.dispose(); return b; }
  /** another version of the story that starts from block number i. lane = how far aside it runs (never closer than 1.6 block sides) */
  branch(i, { lane = this.axis === 'y' ? [2.5 * this.size / 1.5, 0, 0] : [0, 2.4 * this.size / 1.5, 0], kind = this.kind, count = 0, ...o } = {}) { const b = this.block(i), c = new Chain(this.S, { base: b, lane: V(lane).add(this.lane), axis: this.axis, kind, size: this.size, gap: this.step / this.size - 1, max: this.max, count, ...o }); this.S.g.add(c); this.kids.push(c); return c; }
  /** the ring closes on block b; everything below turns mint. k drives the ring by hand if you want to share it between several signatures */
  async lock(b = this.tip, { dur = 0.9, quiet = false } = {}) { const c = this.S.ctx, L = this.ring(b); const k0 = L.u.value; await c.tween(dur * (1 - k0), k => L.set(k0 + (1 - k0) * k), 'io'); if (!quiet) c.sfx('lock'); c.tween(0.35, k => L.clip(k), 'back').catch(() => {}); await this.seal(b); return L; }
  /** the open ring around a block, to be filled with .set(0..1) */
  ring(b) { let L = this.locks.find(l => l.b === b); if (!L) { L = new Lock(b.body.scale.x); L.b = b; b.add(L); this.locks.push(L); } return L; }
  /** the mint runs down the chain from block b */
  async seal(b) { const c = this.S.ctx, L = []; for (let q = b; q; q = q.chain.block(q.i - 1)) { L.push(q); if (L.length > 12) break; } await Promise.all(L.map((q, j) => c.tween(0.35 + Math.min(j, 5) * 0.09, (k, t) => { const s = clamp(t * (0.35 + Math.min(j, 5) * 0.09) / 0.35 - Math.min(j, 5) * 0.257); q.mint(Math.max(q.u.uMint.value, s)); q.lit(0.4 * Math.sin(s * Math.PI)); }, 'lin'))); }
  /** nobody follows this version any more: it turns grey and leaves */
  async abandon({ keep = 0.0, dur = 0.9 } = {}) { const c = this.S.ctx; await c.tween(dur, k => { for (const b of this.blocks) { b.tint('old', k); b.gone = k * (1 - keep); } this.line.k(1 - k * (1 - keep * 0.6)); }, 'io'); }
  free() { this.removeFromParent(); this.blocks.forEach(b => b.dispose()); this.locks.forEach(l => l.dispose()); this.line.dispose(); this.hope?.dispose(); }
}

// ---------- the stage of a chapter ----------
export class Stage {
  constructor(ctx) { this.ctx = ctx; this.g = new THREE.Group(); ctx.add(this.g); this.tags = []; this.safe = null; this.floor = 0; this.shades = new Set(); this.under = new THREE.Group(); ctx.app.scene.add(this.under); ctx.on(() => this._shade()); ctx.offs.push(() => { this.g.traverse(o => o !== this.g && o.dispose && (o.isBlock || o.isThread || o.isLock || o.isPrint || o.isLanterns || o.isKey || o.isPearl || o.isHammer || o.isBasin || o.isModel) ? o.dispose() : 0); for (const q of this.shades) q.material.dispose(); this.under.removeFromParent(); }); }
  /** the light that falls through a block on the ground (S.floor = its height on the stage, null = no ground) */
  cast(b) { for (const q of this.shades) if (q.b === b) return b; const q = new Shade(b); this.shades.add(q); this.under.add(q); return b; }
  _shade() { if (this.floor == null) { this.under.visible = false; return; } this.under.visible = true; const y = this.ctx.stage.localToWorld(new THREE.Vector3(0, this.floor, 0)).y; for (const q of this.shades) if (!q.tick(y)) { q.removeFromParent(); q.material.dispose(); this.shades.delete(q); } }
  /** numbers are written the way the player reads them */
  num(n) { return typeof n === 'number' ? n.toLocaleString(this.ctx.lang === 'fr' ? 'fr-FR' : 'en-US').replace(/\u202f/g, '\u2009') : n; }
  add(...o) { this.g.add(...o); return o[0]; }
  chain(o) { return this.add(new Chain(this, o)); }
  block(o) { return this.cast(this.add(new Block(o))); }
  pearl(o) { return this.add(new Pearl(this, o)); }
  thread(p, o) { return this.add(new Thread(p, o)); }
  /** the fingerprint of a block. Same seed, same drawing */
  print(o) { return this.add(new Print(o)); }
  lanterns(places, o) { return this.add(new Lanterns(places, o)); }
  key(o) { return this.add(new Key(o)); }
  /** the wide blue bowl of Core: see stage_basin.js */
  basin(o) { const b = this.add(new Basin(o)); this.ctx.on(dt => b.update(dt)); return b; }
  hammer(o) { return this.add(new Hammer(this, o)); }
  /** the whole of Syscoin on one stand: see stage_model.js */
  model(o) { return this.add(new Model(this, o)); }
  /** the fingerprint of a block comes off its front, ready to be carried. z = how far in front it stops */
  async peel(b, { seed = 1, size = 0.62, z = 0.5, to, dur = 0.7 } = {}) { const c = this.ctx, k = b.kind === 'clear' ? 'sys' : b.kind, p = this.print({ kind: k, seed, size: size * b.size / 1.5 }), a = b.position.clone().add(new THREE.Vector3(0, 0, b.size * 0.42)), e = to ? V(to) : a.clone().add(new THREE.Vector3(0, 0, z)); p.r = size * 0.5; p.position.copy(a); p.ink(0).glow(1); c.sfx('pick'); await c.tween(dur, (q, t) => { p.position.lerpVectors(a, e, q); p.scale.setScalar(0.35 + 0.65 * Math.min(1, t * 2)); p.ink(clamp(t * 2 - 0.4)); p.glow(1 - 0.8 * t); }, 'out'); return p; }
  /** two labels at most: the oldest leaves. side: r, l, t, b */
  label(obj, key, { side = 'r', vars, cls = '', r = (obj.size || obj.r * 2 || 1) / 2, text } = {}) { const T = this.ctx.tag(obj, text ?? this.ctx.t(key, vars), { cls, side: { r: 'right', l: 'left', t: 'up', b: 'down' }[side], r, line: false }); this.tags.push(T); while (this.tags.length > 2) this.tags.shift().remove(); return T; }
  unlabel() { this.tags.splice(0).forEach(t => t.remove()); }
  /** part of the screen left free by the instruction (top) and the caption (bottom), in fractions */
  area() { const w = innerWidth, h = innerHeight, p = w < h, flat = !p && h < 480; return { x0: Math.max(18, w * 0.05) / w, x1: 1 - Math.max(18, w * 0.05) / w, y0: (p ? 112 : flat ? 64 : Math.max(84, h * 0.12)) / h, y1: 1 - (p ? Math.min(250, Math.max(222, h * 0.30)) : flat ? 104 : Math.max(174, h * 0.27)) / h, ...this.safe }; }
  /** every corner of the things to show, in stage coordinates */
  corners(list, pad = 0) { const P = [], b = new THREE.Box3(), m = new THREE.Matrix4(), s = this.ctx.stage; s.updateWorldMatrix(true, false); m.copy(s.matrixWorld).invert(); for (const o of [].concat(list)) { if (o.isVector3 || Array.isArray(o)) { P.push(V(o)); continue; } if (o.at && o.w) { const [x, y, z] = o.at; for (const i of [-1, 1]) for (const j of [-1, 1]) P.push(new THREE.Vector3(x + i * o.w / 2, y + j * o.h / 2, z)); continue; } const list = o.blocks ? o.blocks.filter(q => (q.gone || 0) < 0.5 && q.visible) : [o]; for (const q of list) { q.updateWorldMatrix(true, true); if (q.isBlock) { const h = q.body.scale.x / 2 * q.scale.x, c = q.getWorldPosition(new THREE.Vector3()).applyMatrix4(m); for (const i of [-1, 1]) for (const j of [-1, 1]) for (const k of [-1, 1]) P.push(new THREE.Vector3(c.x + i * h, c.y + j * h, c.z + k * h)); } else { b.setFromObject(q); if (b.isEmpty()) continue; for (const i of [b.min.x, b.max.x]) for (const j of [b.min.y, b.max.y]) for (const k of [b.min.z, b.max.z]) P.push(new THREE.Vector3(i, j, k).applyMatrix4(m)); } } } if (pad) { const c = P.reduce((a, p) => a.add(p), new THREE.Vector3()).divideScalar(P.length); for (const p of P) p.add(p.clone().sub(c).setLength(pad)); } return P; }
  /**
   * The camera that shows all these things, and only them, inside the free area of the screen. The view does not move when a caption opens or closes.
   * fill = part of the free area that is used, yaw 0 = from the front, pitch in radians above the horizon.
   * soft = how much what is behind the lesson goes out of focus (0 = everything stays sharp).
   * area = the part of the screen for this picture, in fractions, or a function that gives it. beside: the caption and the instruction go to the left of a screen that is wider than high (the picture then has all the height).
   * big = how large a thing of 1.5 m may get, in parts of the smaller side of the screen: a lesson breathes. Give 0.6 for a close-up.
   */
  frame(what, { dur = 1.4, yaw = 0, pitch = 0.2, fov = 30, pad = 0, fill = 1, min = 0, big = this.ctx.portrait ? 0.36 : 0.23, area, beside = false, ease = 'cine', soft = 0.85 } = {}) {
    this.ctx.ui.beside?.(beside); const P = this.corners(what, pad), solve = () => {
      const a = { ...this.area(), ...(typeof area === 'function' ? area() : area) }, asp = this.ctx.app.camera.aspect, ty = Math.tan(fov * Math.PI / 360), tx = ty * asp, b = new THREE.Vector3(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch)), r = new THREE.Vector3(Math.cos(yaw), 0, -Math.sin(yaw)), u = new THREE.Vector3().crossVectors(b, r), mid = (p, q) => [(p + q) / 2 - (q - p) / 2 * fill, (p + q) / 2 + (q - p) / 2 * fill], [x0, x1] = mid(a.x0, a.x1), [y0, y1] = mid(a.y0, a.y1), X = [2 * x0 - 1, 2 * x1 - 1], U = [1 - 2 * y1, 1 - 2 * y0], Q = P.map(p => [p.dot(r), p.dot(u), p.dot(b)]);
      const room = (D, i, k, L) => { let lo = -1e9, hi = 1e9; for (const q of Q) { const d = D - q[2]; if (d < 0.5) return null; lo = Math.max(lo, q[i] - L[1] * k * d); hi = Math.min(hi, q[i] - L[0] * k * d); } return [lo, hi]; }; let lo = 0.5, hi = 400; for (let i = 0; i < 44; i++) { const D = (lo + hi) / 2, h = room(D, 0, tx, X), v = room(D, 1, ty, U); if (h && v && h[0] <= h[1] && v[0] <= v[1]) hi = D; else lo = D; } const D = Math.max(hi, min, Math.max(...Q.map(q => q[2])) + 1.5 / (2 * Math.min(tx, ty) * big)), h = room(D, 0, tx, X), v = room(D, 1, ty, U), cx = (h[0] + h[1]) / 2, cy = (v[0] + v[1]) / 2, zm = Q.reduce((s, q) => s + q[2], 0) / Q.length, eye = r.clone().multiplyScalar(cx).addScaledVector(u, cy).addScaledVector(b, D); return { pos: eye, look: eye.clone().addScaledVector(b, -(D - zm)), fov }; };
    const f = solve(), box = { solve, safe: true }; this.ctx.dir.rest = null; if (soft) { const m = P.reduce((a, p) => a.add(p), new THREE.Vector3()).divideScalar(P.length), r = Math.max(...P.map(p => Math.abs(p.z - m.z))); const at = this.ctx.stage.localToWorld(m), o = { range: 3.4 + r, blur: soft }; this.ctx.dir.rest = [at, o]; this.ctx.app.post?.focus?.(at, o, !dur); /* a picture that begins with a cut is sharp where it must be, at once */ } return this.ctx.cam._go(f.pos, f.look, f.fov, 0, dur, ease, box);
  }
  /**
   * A picture composed like on the storyboard: places in % of the free area of the screen (x to the right, y down), one pair for a phone held upright, one for a wide screen.
   *   const P = S.board({ at: [0, 2.8, 1], tall: 104, wide: 92 });    pixels for one metre: free area 350 x 480 on a phone, 1180 x 430 on a computer
   *   block.position.copy(P([50, 34], [50, 44])); P.look({ dur: 1.2 }); P.m(96) = the length of 96 px of this picture
   * With beside: true, one picture serves every screen, the one of the phone held upright (350 x 480): on a screen wider than high the words go to the left and the picture takes the whole height on their right.
   */
  board({ at = [0, 2.8, 0], tall = 100, wide = 84, beside = false } = {}) { const port = this.ctx.portrait || beside, px = port ? tall : wide, W = port ? 350 : 1180, H = port ? 480 : 430, c = V(at), f = (a, b = a, z = 0) => { const [x, y] = port ? a : b; return new THREE.Vector3(c.x + (x / 100 - 0.5) * W / px, c.y + (0.5 - y / 100) * H / px, c.z + z); }; f.m = n => n / px; f.box = { at: c.toArray(), w: W / px, h: H / px }; f.look = (o = {}) => this.frame([f.box], { big: 9, pitch: 0.12, ...(beside && { beside: true, area: () => this.free() }), ...o }); return f; }
  /** the part of the screen that belongs to the picture when the words stand beside it. A screen higher than wide keeps its words at the bottom */
  free() { return this.ctx.portrait ? {} : innerHeight < 480 ? { x0: 0.47, x1: 0.985, y0: 0.03, y1: 0.985 } : { x0: 0.37, x1: 0.975, y0: 0.055, y1: 0.925 }; }
  /** the scenery melts into the light around the lesson. k 0..1, r0 = metres that stay clear around the middle of the stage */
  calm(k = 0.1, { r0, r1, dur = 1.2 } = {}) { const E = this.ctx.env; E.calm?.({ k, ...(r0 != null && { r0 }), ...(r1 != null && { r1 }) }, dur); return this; }
  /** several things arrive one after the other */
  async enter(list, { gap = 0.09, dur = 0.5 } = {}) { const c = this.ctx; await Promise.all([].concat(list).map(async (o, i) => { const s = o.scale.x || 1; o.visible = false; await c.wait(i * gap); o.visible = true; await c.tween(dur, k => o.scale.setScalar(Math.max(0.001, s * k)), 'back'); })); }
  async leave(list, { gap = 0.05, dur = 0.35 } = {}) { const c = this.ctx; await Promise.all([].concat(list).map(async (o, i) => { const s = o.scale.x || 1; await c.wait(i * gap); await c.tween(dur, k => o.scale.setScalar(Math.max(0.001, s * (1 - k))), 'in'); o.visible = false; o.scale.setScalar(s); })); }
}
Object.defineProperties(Stage.prototype, Object.getOwnPropertyDescriptors(PLAY));
export const stage = ctx => ctx._stage ||= new Stage(ctx);
