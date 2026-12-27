// What is seen in the challenge of the Anchor: one orange chain, sometimes a rival branch, the mint clip on the landmark, the white anchor in front of the block that is proposed. Nothing else.
// The challenge (ancre.js) decides what happens and when.
import { THREE } from '../core/kit.js';
import { clamp, damp } from '../core/noise.js';
import { stage, Thread } from '../core/stage.js';
import { Dial } from '../core/stage_pieces.js';
import { Anchor, Line, Clip } from '../levels/ancre_parts.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), go = p => { p?.catch?.(() => {}); };
/** how many places the row has: the landmark, the block to judge, the newest ones. What lies between is a dotted thread */
const ROOM = 7;
export const LIMIT = { lag: 36, age: 120, rival: 2 };

/**
 * What a careful signer decides. s = { ref, cand: { h, on: 'a' | 'b' | 'x' }, a: { tip }, b: { from, tip } | null, age: minutes }
 * a and b are two branches that part after the block b.from; the longer one is Bitcoin's active chain. 'x' = a hash that belongs to no chain.
 */
export function verdict(s) {
  const c = s.cand, b = s.b, lead = b && b.tip > s.a.tip ? 'b' : 'a', top = Math.max(s.a.tip, b ? b.tip : 0);
  if (c.on === 'x') return 'ghost'; if (b && c.h > b.from && c.on !== lead) return 'orphan';
  if (c.h < s.ref) return 'back'; if (top - c.h > LIMIT.lag) return 'far'; if (s.age > LIMIT.age) return 'old';
  if (b && Math.abs(s.a.tip - b.tip) <= LIMIT.rival) return 'rival'; return 'ok';
}

/** the heights that are drawn: those that matter always, the others as long as there is room, the newest first */
function heights(s) {
  const top = Math.max(s.a.tip, s.b ? s.b.tip : 0), H = new Set([s.ref, s.cand.h, s.a.tip, top]), low = Math.min(s.ref, s.cand.h); if (s.b) [s.b.from, s.b.from + 1, s.b.tip].forEach(h => H.add(h));
  for (let h = top; h > low && H.size < ROOM; h--) if (top - h < 6) H.add(h); return [...H].sort((a, b) => a - b);
}

export class Deck {
  constructor(g) {
    const S = this.S = stage(g), port = this.port = g.portrait, flat = this.flat = !port && innerHeight < 480; this.g = g; S.calm(); S.floor = 0.02;
    const P = this.P = S.board({ at: [0, port ? 3.9 : 2.7, 1], tall: 68, wide: flat ? 84 : 90 }); this.size = port ? 0.74 : 0.92; this.pitch = port ? 1.02 : 1.43; this.dir = port ? V(0, 1, 0) : V(1, 0, 0); this.foot = port ? P([40, 88], [0, 0]) : P([0, 0], [29, 42]); this.side = port ? V(1.6, 0, 0) : V(0, -1.43, 0); this.aim = V().copy(this.side).normalize(); // the rival branch runs on this side
    this.row = []; this.pool = []; this.solid = Array.from({ length: 13 }, () => this.wire()); this.dots = Array.from({ length: 5 }, () => this.wire(0.13)); this.fork = this.wire(0, 40); this.at = { ref: V(), cand: V(), tip: V(), rival: V() }; this.time = 0; this.dialK = 0; this.want = 0; this.age = 12;
    this.clip = S.add(new Clip(this.size, port ? 0 : -1)); this.clipAt = V(); this.anchor = S.add(new Anchor(port ? 0.84 : 0.88)); this.line = S.add(new Line(() => this.anchor.eye().add(this.tail), () => this.anchor.eye(), 0.03)); this.line.u.uTail.value = 0.95; this.tail = V(); this.dial = S.add(new Dial(this.size * (port ? 0.75 : 0.82))); this.dial.show(0); this.mode = 'wait'; this.lit = 0; this.ap = V(); this.near = 0;
    g.on(dt => this.tick(dt)); P.look({ dur: 1.5 });
  }
  wire(dots = 0, seg = 3) { return this.S.add(new Thread([[0, 0, 0], [1, 0, 0]], { color: '#ff9a3c', width: dots ? 0.026 : 0.034, dots, seg })).k(0); }
  place(i, lane = 0) { return this.foot.clone().addScaledVector(this.dir, i * this.pitch).addScaledVector(this.side, lane); }
  item(on, h) { return this.row.find(q => q.on === on && q.h === h && !q.out); }
  make(on, h, p) { const b = this.pool.pop() || this.S.block({ kind: 'btc', size: this.size, pays: 4 }); b.visible = true; b.tint('btc', 1).clear(on === 'x' ? 1 : 0); b.lit(0); b.position.copy(p).addScaledVector(this.dir, this.pitch * 0.8); b.fade(1); const q = { b, on, h, k: 0, to: p.clone(), out: false }; this.row.push(q); return q; }
  /** the state object is kept, and may be changed by grow(). swap: the rival has won, its branch becomes the chain */
  set(s, dur = 0.4, swap = false) {
    if (swap && this.s?.b) { const f = this.s.b.from; for (const q of this.row) if (q.on === 'a' && q.h > f) q.on = 'dead'; else if (q.on === 'b') q.on = 'a'; } this.s = s; for (const q of this.row) if (q.grey && !q.out && q.on !== 'dead') { q.grey = 0; q.b.tint('btc', 1); } /* only what leaves stays grey */ this.age = s.age; this.speed = 2.6 / dur; this.time = 0; this.mode = 'wait'; this.lay();
  }
  lay() {
    const s = this.s, H = this.H = heights(s), keep = new Set(), put = (on, h, lane) => { const p = this.place(H.indexOf(h), lane), q = this.item(on, h) || this.make(on, h, p); q.to.copy(p); keep.add(q); return q; };
    for (const h of H) { if (h <= s.a.tip) put('a', h, 0); if (s.b && h > s.b.from && h <= s.b.tip) put('b', h, 1); } if (s.cand.on === 'x') put('x', s.cand.h, 1);
    for (const q of this.row) if (!keep.has(q) && !q.out) { q.out = true; q.to.addScaledVector(this.dir, -this.pitch * 0.9); }
    this.cand = this.item(s.cand.on === 'b' && s.b ? 'b' : s.cand.on, s.cand.h) || this.item('a', s.cand.h); this.ref = this.item('a', s.ref);
  }
  /** one more block at the end of a branch, right now */
  grow(on, n = 1) { const s = this.s; (on === 'b' ? s.b : s.a).tip += n; if (on === 'a') s.age = 0; this.lay(); const q = this.item(on, on === 'b' ? s.b.tip : s.a.tip); if (q) q.flash = 1; }
  spot(role = 'cand') { const s = this.s, q = { cand: this.cand, ref: this.ref, tip: this.item('a', s.a.tip), rival: s.b && this.item('b', s.b.tip) }[role] || this.cand; return q.b.position.clone(); }
  /** which side the anchor comes from: the free side of the block */
  way(q = this.cand) { return this.aim.clone().multiplyScalar(q && (q.on === 'b' || q.on === 'x') ? 1 : -1); }
  /** the anchor holds the block */
  async advance() { this.mode = 'bite'; const q = this.cand; this.g.sfx('whoosh', { d: 0.2 }); await this.g.wait(0.13); q.flash = 1; this.g.isle.landmark.swing?.(0.5); }
  keep(why) { this.mode = 'away'; if (why === 'orphan' || why === 'ghost') this.cand.grey = 1; this.shine = 1; }
  /** the anchor took a block that does not hold: it turns grey, the anchor slips */
  async slip() { const q = this.cand, g = this.g; this.mode = 'bite'; await g.wait(0.16); q.grey = 1; await g.wait(0.22); this.mode = 'fall'; this.fall = 0; g.sfx('drop'); await g.wait(0.62); this.anchor.scale.setScalar(0.01); }
  tick(dt) {
    const g = this.g, s = this.s; if (!s) return; const v = Math.min(14, this.speed || 6); this.age += (s.age - this.age) * Math.min(1, dt * 6);
    this.row = this.row.filter(q => { const b = q.b; b.position.x = damp(b.position.x, q.to.x, v, dt); b.position.y = damp(b.position.y, q.to.y, v, dt); b.position.z = q.to.z; q.k = damp(q.k, q.out ? 0 : 1, q.out ? 9 : 8, dt); b.fade(1 - q.k); q.flash = Math.max(0, (q.flash || 0) - dt * 2.4); b.lit(q.flash * 0.7); if (q.grey > 0 && q.grey < 3) { q.grey = Math.min(3, q.grey + dt * 12); b.tint('old', Math.min(0.999, (q.grey - 1) / 2)); } if (q.out && q.k < 0.02) { b.visible = false; b.tint('btc', 1); this.pool.push(b); return false; } return true; });
    // the threads: whole between two neighbours, dotted where blocks are left out
    let i = 0, j = 0; const half = this.size * 0.5, join = (p, q) => { const far = q.h - p.h > 1, W = far ? this.dots[j++] : this.solid[i++]; if (!W) return; W.k(Math.min(p.b.visible ? p.k : 0, q.b.visible ? q.k : 0)); W.set([p.b.position.clone().addScaledVector(this.dir, half), q.b.position.clone().addScaledVector(this.dir, -half)]); }, A = this.row.filter(q => q.on === 'a' && !q.out).sort((a, b) => a.h - b.h), B = this.row.filter(q => q.on === 'b' && !q.out).sort((a, b) => a.h - b.h); for (let n = 1; n < A.length; n++) join(A[n - 1], A[n]); for (let n = 1; n < B.length; n++) join(B[n - 1], B[n]); while (i < this.solid.length) this.solid[i++].k(0); while (j < this.dots.length) this.dots[j++].k(0);
    const root = s.b && this.item('a', s.b.from), f = B[0]; if (root && f) { /* the rival leaves by the side of its last common block, turns once and enters its first block straight */ const a = root.b.position.clone().addScaledVector(this.aim, half), d = f.b.position.clone().addScaledVector(this.dir, -half).sub(a), l = d.dot(this.aim), v = d.dot(this.dir), r = Math.min(0.24, l * 0.4, Math.max(0.05, v * 0.6)), q = (x, y) => a.clone().addScaledVector(this.aim, x).addScaledVector(this.dir, y); this.fork.k(f.k).set([a, q((l - r) * 0.5, 0), q(l - r, 0), q(l - r * 0.29, r * 0.29), q(l, r), q(l, (r + v) / 2), q(l, v)]); } else this.fork.k(0);
    // the clip goes from one landmark to the next
    if (this.ref) { const p = this.ref.b.position, far = this.clipAt.distanceTo(p); if (!this.clipOn) { this.clipAt.copy(p); this.clipOn = true; } this.clipAt.x = damp(this.clipAt.x, p.x, 13, dt); this.clipAt.y = damp(this.clipAt.y, p.y, 13, dt); this.clipAt.z = p.z; this.clip.open = damp(this.clip.open, clamp(far * 1.6), 14, dt); this.clip.at.copy(this.clipAt); this.clip.tick(); this.shine = Math.max(0, (this.shine || 0) - dt * 2.2); this.clip.glow(this.shine); }
    // the anchor waits beside the block that is proposed, holds it, or lets go
    const c = this.cand; if (c) { const w = this.way(), t = this.size, stand = t * 0.5 + this.anchor.size * 0.5, off = this.mode === 'bite' ? stand - 0.07 : this.mode === 'away' ? stand + t * 1.1 : stand + t * (this.port ? 0.40 : 0.50) - 0.05 * Math.sin(g.time * 3), p = c.b.position.clone().addScaledVector(w, off).setZ(this.foot.z), A_ = this.anchor, turn = Math.atan2(-w.x, w.y);
      if (this.mode === 'fall') { this.fall += dt; A_.position.y -= dt * (2 + this.fall * 14); A_.rotation.z += dt * 2.6; A_.scale.setScalar(Math.max(0.01, 1 - this.fall * 1.7)); } else { if (this.last !== c) { this.last = c; if (A_.scale.x < 0.1) A_.position.copy(p).addScaledVector(w, 0.8); } const r = this.mode === 'bite' ? 34 : 12; A_.position.x = damp(A_.position.x, p.x, r, dt); A_.position.y = damp(A_.position.y, p.y, r, dt); A_.position.z = p.z; let d = turn - A_.rotation.z; d = Math.atan2(Math.sin(d), Math.cos(d)); A_.rotation.z += d * Math.min(1, dt * 14); A_.scale.setScalar(damp(A_.scale.x, this.mode === 'away' ? 0.6 : 1, 10, dt)); }
      const e = w.clone().multiplyScalar(this.port ? 1.1 : 0.9).add(V(this.port ? 0 : -0.5, 0, 0)); this.tail.lerp(e, Math.min(1, dt * 10)); A_.tick(dt, 0.25); this.line.k(this.mode === 'fall' ? 0 : 1).tick();
      this.dial.position.copy(c.b.position); this.dialK = damp(this.dialK, this.mode === 'wait' && this.want ? 1 : 0, 16, dt); this.dial.draw(this.time).set(this.time % 1, 0, 0, this.armed ? 1 : 0).show(this.dialK * c.k); }
  }
  /** the ring around the block draws itself: closed at k = 1 */
  clock(k, on = 1) { this.time = clamp(k, 0, 0.999); this.want = on; }
}

/** the two answers, in the same places and with the same look as in the lesson. They only show: the gesture is taken anywhere on that side of the screen */
export function pads(g) {
  const box = document.createElement('div'), P = {}; box.style.cssText = 'position:absolute;left:12px;right:12px;bottom:calc(20px + var(--sb));display:flex;justify-content:center;gap:10px;pointer-events:none'; if (!g.portrait && innerHeight < 480) box.style.justifyContent = 'space-between'; /* held sideways: one under each thumb, the words stand between them */ for (const [id, key] of [['left', 'b_adv'], ['right', 'b_keep']]) { const e = document.createElement('div'); e.className = 'btn ghost'; e.dataset.pad = id; e.style.cssText = 'min-width:min(190px,44vw);min-height:58px;background:var(--paper);box-shadow:var(--shadow);transition:opacity .2s'; e.textContent = g.t(key); box.append(e); P[id] = { e, k: 1, v: 0, want: 1 }; } g.ui.el.append(box);
  const E = g.ui.el.style, foot = box.style.justifyContent === 'center' ? '78px' : '0px'; /* a message stands above the two answers */ const off = g.on(dt => { if (E.getPropertyValue('--ah') !== foot) E.setProperty('--ah', foot); const q = Math.min(dt, 0.033); for (const p of Object.values(P)) { p.v += (p.want - p.k) * 520 * q - p.v * 22 * q; p.k += p.v * q; p.e.style.transform = `scale(${p.k.toFixed(3)})`; } }), remove = () => { off(); box.remove(); E.setProperty('--ah', '0px'); }; g.offs.push(remove);
  return { press(id) { P[id].v = -4; }, want(l, r) { P.left.want = l; P.right.want = r; }, dim(l, r) { P.left.e.style.opacity = l; P.right.e.style.opacity = r; }, remove };
}
