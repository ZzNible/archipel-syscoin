// What is seen in the challenge of the Anchor, from above, on the wet planks of the quay: one orange chain, sometimes a rival branch, the jade clip on the landmark, the iron anchor beside the block that is proposed. Nothing else.
// Everything lies in the bed: its x goes to the right of the screen, its y up the screen, its z out of the planks.
// The challenge (ancre.js) decides what happens and when.
import { THREE } from '../core/kit.js';
import { clamp, damp } from '../core/noise.js';
import { stage, Links, steel } from '../core/stage.js';
import { Dial } from '../core/stage_pieces.js';
import { Anchor, Clip } from '../levels/ancre_parts.js';
import { current } from '../core/quality.js';
import { unseen } from './unseen.js';
import { quay, sideEye, Many, washed } from './ancre_quay.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
/** how many places the row has: the landmark, the block to judge, the newest ones. What lies between is three small beads on the chain */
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
    const S = this.S = stage(g), port = this.port = g.portrait, flat = this.flat = !port && innerHeight < 480, TOP = 0.62; this.g = g; S.calm(); unseen(g, g.isle.landmark.group); S.floor = TOP + 0.012; { const c = g.cam.rig, v = c.sway; c.sway = 0.2; g.offs.push(() => { c.sway = v; }); } /* seen from above, the breath of the camera turns what one reads */
    const bed = this.bed = S.add(new THREE.Group()), cy = 2.7; bed.rotation.x = -Math.PI / 2; bed.position.set(0, TOP, cy); bed.updateMatrix(); this.quay = S.add(port ? quay({ y: TOP, back: -4.55, w: 11, d: 15.5, piles: [1.25], ropes: [[2.35, 5.9, 0.62, [[3.6, 0.05, 4.6], [3.0, 0.05, 4.9]]]] }) : quay({ y: TOP, back: flat ? -3.2 : -2.95, w: 24, d: 11, across: true, piles: [-5.6, 5.9], ropes: [[6.7, 3.5, 0.70, [[9.4, 0.05, 2.2], [8.2, 0.05, 2.3]]]] })); g.offs.push(() => this.quay.dispose());
    const P = this.P = S.board({ at: [0, cy, 0], tall: 68, wide: flat ? 84 : 90 }); this.size = port ? 0.74 : 0.92; this.pitch = port ? 1.02 : 1.43; this.dir = port ? V(0, 1, 0) : V(1, 0, 0); this.foot = (port ? P([40, 88], [0, 0]) : P([0, 0], [29, 42])).setZ(this.size * 0.5 + 0.02); this.side = port ? V(1.6, 0, 0) : V(0, -1.43, 0); this.aim = V().copy(this.side).normalize(); // the rival branch runs on this side
    this.row = []; this.pool = []; this.main = []; this.rival = []; const line = f => { const L = new Links({ size: this.size, color: '#ff9a3c', cut: f }); bed.add(L); L.k(0); L.castShadow = current().veg >= 1; /* the blocks shade it already */ return L; }; this.solid = line(() => this.main); this.fork = line(() => this.rival); this.many = new Many(6, port ? 0.070 : 0.100); this.hook = new THREE.Mesh(sideEye(), steel({ color: '#b2b6ba' })); this.hook.scale.setScalar(this.size); this.hook.rotation.z = port ? 0 : -Math.PI / 2; this.hook.castShadow = true; bed.add(this.many, this.hook); this.time = 0; this.dialK = 0; this.want = 0; this.age = 12;
    this.clip = new Clip(this.size, port ? 0 : -1); this.clipAt = V(); this.anchor = new Anchor(port ? 0.90 : 1.06); this.anchor.arm.children[0].geometry = washed(this.anchor.arm.children[0].geometry); this.line = new Links({ size: port ? 0.60 : 0.68 }); this.line.u.uFrom.value = -1; /** where the chain of the anchor is made fast, outside of the picture */ this.fast = port ? this.foot.clone().add(V(-3.1, 2.2, 0)) : P([0, 0], [64, -36]); this.fast.z = port ? 0.034 : 0.10; this.fast2 = port ? this.foot.clone().add(V(4.6, 3.0, 0)) : P([0, 0], [70, 150]); this.fast2.z = 0.034; this.over = 0; this.dial = new Dial(this.size * (port ? 0.77 : 0.82), port ? 3 : 2.4); this.dial.show(0); bed.add(this.clip, this.anchor, this.line, this.dial); this.mode = 'wait'; this.lit = 0;
    g.offs.push(() => { this.clip.dispose(); this.dial.dispose(); this.solid.dispose(); this.fork.dispose(); this.line.dispose(); this.many.dispose(); this.many.material.dispose(); for (const b of [...this.row.map(q => q.b), ...this.pool]) b.dispose(); }); g.on(dt => this.tick(dt));
    const w = (port ? 350 : 1180) / 2 / (port ? 68 : flat ? 84 : 90), h = (port ? 480 : 430) / 2 / (port ? 68 : flat ? 84 : 90); this.S.frame([[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([x, y]) => this.out(V(x * w, cy + y * h, 0.3))), { big: 9, pitch: port ? 1.40 : 1.24, dur: 1.5 });
  }
  /** from the bed to the stage: for words, sparks and rings */
  out(p) { return p.clone().applyMatrix4(this.bed.matrix); }
  /** a point of the picture, on the stage */
  spotAt(a, b) { return this.out(this.P(a, b, 0.4)); }
  place(i, lane = 0) { return this.foot.clone().addScaledVector(this.dir, i * this.pitch).addScaledVector(this.side, lane); }
  brick() { const b = this.S.block({ kind: 'btc', size: this.size, pays: 4 }); this.bed.add(b); return b.thread(this.port ? 'y' : 'x'); }
  item(on, h) { return this.row.find(q => q.on === on && q.h === h && !q.out); }
  make(on, h, p) { const b = this.pool.pop() || this.brick(); b.visible = true; b.tint('btc', 1).clear(on === 'x' ? 1 : 0); b.lit(0); b.position.copy(p).addScaledVector(this.dir, this.pitch * 0.8); b.fade(1); const q = { b, on, h, k: 0, to: p.clone(), out: false }; this.row.push(q); return q; }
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
  spot(role = 'cand') { const s = this.s, q = { cand: this.cand, ref: this.ref, tip: this.item('a', s.a.tip), rival: s.b && this.item('b', s.b.tip) }[role] || this.cand; return this.out(q.b.position); }
  /** which side the anchor comes from: the free side of the block */
  way(q = this.cand) { return this.aim.clone().multiplyScalar(q && (q.on === 'b' || q.on === 'x') ? 1 : -1); }
  /** the anchor holds the block */
  async advance() { this.mode = 'bite'; const q = this.cand; this.g.sfx('whoosh', { d: 0.2 }); await this.g.wait(0.13); q.flash = 1; this.g.isle.landmark.swing?.(0.5); }
  keep(why) { this.mode = 'away'; if (why === 'orphan' || why === 'ghost') this.cand.grey = 1; this.shine = 1; }
  /** the anchor took a block that does not hold: it turns grey, the anchor slips */
  async slip() { const q = this.cand, g = this.g; this.mode = 'bite'; await g.wait(0.16); q.grey = 1; await g.wait(0.22); this.mode = 'fall'; this.fall = 0; g.sfx('drop'); await g.wait(0.62); this.anchor.scale.setScalar(0.01); }
  tick(dt) {
    const g = this.g, s = this.s; if (!s) return; const v = Math.min(14, this.speed || 6); this.age += (s.age - this.age) * Math.min(1, dt * 6);
    this.row = this.row.filter(q => { const b = q.b; b.position.x = damp(b.position.x, q.to.x, v, dt); b.position.y = damp(b.position.y, q.to.y, v, dt); b.position.z = q.to.z; q.k = damp(q.k, q.out ? 0 : 1, q.out ? 9 : 8, dt); b.fade(1 - q.k); q.flash = Math.max(0, (q.flash || 0) - dt * 2.4); b.lit(q.flash * 0.7); if (q.on === 'x') b.eyes.visible = false; /* a made-up block hangs on nothing */ if (q.grey > 0 && q.grey < 3) { q.grey = Math.min(3, q.grey + dt * 12); b.tint('old', Math.min(0.999, (q.grey - 1) / 2)); } if (q.out && q.k < 0.02) { b.visible = false; b.tint('btc', 1); this.pool.push(b); return false; } return true; });
    // the chain of iron goes from eye to eye ; where blocks are left out, three beads of amber ride on it
    const by = on => this.row.filter(q => q.on === on && !q.out).sort((a, b) => a.h - b.h), A = by('a'), B = by('b'), half = this.size * 0.5, on = q => q.k > 0.3 && q.b.visible, far = L => { for (let n = 1; n < L.length; n++) if (L[n].h - L[n - 1].h > 1 && on(L[n]) && on(L[n - 1])) this.many.put(L[n - 1].b.position.clone().addScaledVector(this.dir, half + 0.015), L[n].b.position.clone().addScaledVector(this.dir, -half - 0.015), Math.min(L[n].k, L[n - 1].k)); }, way = (W, L) => { if (L.length > 1) W.k(1).set(L); else W.k(0); }; this.many.begin(); far(A); far(B); this.many.end();
    this.main = A.filter(on).map(q => q.b); way(this.solid, this.main.map(b => b.position)); const root = s.b && this.item('a', s.b.from), b1 = B.filter(on), f = b1[0], forked = root && f && on(root); this.hook.visible = !!forked;
    if (forked) { /* the rival leaves by an eye on the side of its last common block, turns once and enters its first block straight */ this.rival = [root.b, ...b1.map(q => q.b)]; this.hook.position.copy(root.b.position); const a = root.b.position, d = f.b.position.clone().sub(a), l = d.dot(this.aim), v = d.dot(this.dir), p = (x, y) => a.clone().addScaledVector(this.aim, x).addScaledVector(this.dir, y); way(this.fork, [a.clone(), p(l * 0.55, 0), p(l * 0.90, v * 0.16), p(l, v * 0.45), ...b1.map(q => q.b.position)]); } else { this.rival = b1.map(q => q.b); way(this.fork, this.rival.map(b => b.position)); }
    // the clip goes from one landmark to the next
    if (this.ref) { const p = this.ref.b.position, far = this.clipAt.distanceTo(p); if (!this.clipOn) { this.clipAt.copy(p); this.clipOn = true; } this.clipAt.x = damp(this.clipAt.x, p.x, 13, dt); this.clipAt.y = damp(this.clipAt.y, p.y, 13, dt); this.clipAt.z = p.z; this.clip.open = damp(this.clip.open, clamp(far * 1.6), 14, dt); this.clip.at.copy(this.clipAt); this.clip.tick(); this.shine = Math.max(0, (this.shine || 0) - dt * 2.2); this.clip.glow(this.shine); }
    // the anchor waits beside the block that is proposed, holds it, or lets go
    const c = this.cand; if (c) { const w = this.way(), t = this.size, stand = t * 0.5 + this.anchor.size * 0.5, off = this.mode === 'bite' ? stand - 0.07 : this.mode === 'away' ? stand + t * 1.1 : stand + t * (this.port ? 0.40 : 0.50) - 0.05 * Math.sin(g.time * 3), A_ = this.anchor, rest = 0.088 * A_.size, p = c.b.position.clone().addScaledVector(w, off).setZ(rest), turn = Math.atan2(-w.x, w.y);
      if (this.mode === 'fall') { /* it drags back over the planks and turns aside */ this.fall += dt; A_.position.addScaledVector(w, dt * (1.2 + this.fall * 7)); A_.rotation.z += dt * (1.4 + this.fall * 2.4); A_.scale.setScalar(Math.max(0.01, 1 - Math.max(0, this.fall - 0.30) * 3)); } else { if (this.last !== c) { this.last = c; if (A_.scale.x < 0.1) A_.position.copy(p).addScaledVector(w, 0.8); } const r = this.mode === 'bite' ? 34 : 12; A_.position.x = damp(A_.position.x, p.x, r, dt); A_.position.y = damp(A_.position.y, p.y, r, dt); /* carried from one block to the next, it leaves the planks a little */ A_.position.z = rest + Math.min(0.34, Math.max(0, Math.hypot(p.x - A_.position.x, p.y - A_.position.y) - 0.12) * 0.4); let d = turn - A_.rotation.z; d = Math.atan2(Math.sin(d), Math.cos(d)); A_.rotation.z += d * Math.min(1, dt * 14); A_.scale.setScalar(damp(A_.scale.x, this.mode === 'away' ? 0.6 : 1, 10, dt)); }
      A_.tick(dt, 0.12); /* its chain lies loose behind it */ const e = A_.eye().setZ(Math.max(0.05, A_.position.z)), F = this.fast.clone().lerp(this.fast2, this.over = damp(this.over, w.dot(this.aim) > 0 ? 1 : 0, 14, dt)), l = e.distanceTo(F), m = e.clone().lerp(F, 0.42), slack = Math.min(0.34, l * 0.10), n = e.clone().addScaledVector(A_.eye().sub(A_.position).setZ(0).normalize(), Math.min(0.5, l * 0.3)); m.x += (F.y - e.y) / l * slack; m.y -= (F.x - e.x) / l * slack; m.z = n.z = 0.034; this.line.k(A_.scale.x > 0.1 ? 1 : 0).set([e, n, m, F]);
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
