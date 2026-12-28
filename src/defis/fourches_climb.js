// The race along the chain. One block with our pearl waits in the middle; the way comes down to it: pearls on both sides, then a fork whose branches are piles of blocks.
// Three kinds of things only: blocks (the weight you see is the work), pearls, and the ring of a lock. Forged chain holds them, and the gorge goes by behind.
import { THREE } from '../core/kit.js';
import { stage, Block, Lock } from '../core/stage.js';
import { lit, once } from '../core/stage_base.js';
import { Links } from '../core/stage_metal.js';
import { piece, tool, turn } from '../core/stage_craft.js';
import { Sparks } from './sparks.js';
import { Canyon } from './fourches_canyon.js';
import { clamp, damp, lerp } from '../core/noise.js';

const V = (x, y, z = 0) => new THREE.Vector3(x, y, z), ease = t => t * t * (3 - 2 * t);
/** size and density of a block for each weight: the light ones are nearly clear, the heavy ones deep and dark. between = the air two eyes and one link need */
export const SIZE = { 1: [0.627, -0.52], 2: [0.90, 0.25], 4: [1.16, 1.5] }, SKY = 0.46, OURS = 1.0, LINK = 1.0, SLIP = 0.22, LAND = 0.82; // a wrong branch lets go at SLIP, the right one is reached at LAND
const between = (a, b) => 0.085 + 0.066 * (a + b);
/** a hoop of brass that waits for a pearl: two lips, and blue enamel between them, turned to us */
const hoop = () => once('fk-hoop', () => { const g = turn([[0.378, -0.030], [0.378, 0.030], [0.368, 0.050], [0.396, 0.062], [0.424, 0.046], [0.436, 0.020], [0.436, -0.020], [0.424, -0.046], [0.396, -0.062], [0.368, -0.050]], { r: 0.007, n: 72, closed: true }); g.rotateX(Math.PI / 2); return piece(g, 'brass', { rub: (x, y) => Math.hypot(x, y) > 0.42 ? 0.9 : 0.35 }); });

export class Climb {
  /** o: { forks, pays, speed: () => m/s } ; on: { reveal, choose, right, wrong, pay, miss, lock } */
  constructor(g, o) {
    Object.assign(this, { g, o, forks: o.forks, pays: o.pays, on: {}, s: 6, v: 0, t: 0, fi: 0, pi: 0, bank: 0, go: false, tip: 0, slow: 1, slowTo: 1, held: 0 }); const S = this.S = stage(g), port = this.port = g.portrait, flat = !port && innerHeight < 480; S.floor = null; S.calm(0.1);
    // the picture: our block low in the middle, the branches above it
    const H = port ? 10.4 : flat ? 7.6 : 10, W = port ? 4.5 : 9; this.H = H; const c = V(0, 10, 1.2), y0 = c.y - H / 2; this.base = y0 + (port ? 2.8 : flat ? 0.9 : 2.35); this.z = c.z; this.top = c.y + H / 2; this.deep = flat ? 0.6 : 1.75; // on a phone held sideways there is no room for the block under ours
    S.area = () => port ? { x0: 0.03, x1: 0.97, y0: 0.105, y1: 0.955 } : flat ? { x0: 0.05, x1: 0.95, y0: 0.13, y1: 0.97 } : { x0: 0.05, x1: 0.95, y0: 0.12, y1: 0.96 }; S.frame([{ at: c.toArray(), w: W, h: H }], { big: 9, pitch: 0.06, dur: 1.4 });
    const b = this.b = S.add(new Block({ size: OURS, pays: 1, ours: true, seed: 5 })); b.thread('y'); b.position.set(0, this.base, this.z); this.home = S.add(new THREE.Object3D()); this.home.position.copy(b.position).y += 1.25; this.rock = new Canyon(S, { y: c.y, h: H, wide: !port }); this.sparks = new Sparks(S, { n: 34, hot: '#ffffff', cold: '#ffd9a0', size: 0.022, solid: 0.35 }); this.spare = []; this.line = this.links(() => [b, this.last()]); this.line.u.uTail.value = 0.2; this.up = this.links(() => [b]); this.up.u.uHead.value = 0.3;
    // where the pearls are caught: two thin rings, one on each side
    this.X = port ? 1.42 : 1.7; this.rings = [-1, 1].map(s => { const r = S.add(new THREE.Mesh(hoop(), tool())); r.position.set(s * this.X, this.base, this.z); r.castShadow = true; r.raycast = () => {}; const e = new THREE.Mesh(once('fk-enamel', () => new THREE.RingGeometry(0.383, 0.415, 72).translate(0, 0, 0.0635)), lit('#3f8cff', 0.75)); e.raycast = () => {}; r.add(e); r.mark = S.add(new THREE.Object3D()); r.mark.position.copy(r.position).y -= 0.8; return r; }); this.ringK = 1; this.fall = port ? 3.1 : 2.9;
    this.beads = Array.from({ length: 10 }, () => { const p = S.pearl({ ours: false, r: 0.26 }); p.visible = false; return p; }); this.pool = []; this.old = []; this.fly = []; g.on(dt => this.tick(dt));
  }

  // ---------- the branches ----------
  links(cut) { const l = this.spare.pop() || this.S.add(new Links({ size: LINK })); l.cut = cut; l.pulse(-1).color('#4c97ff').k(1); return l; }
  /** the block that hangs right under ours, once a branch has become the chain */
  last() { const f = this.old[0], b = f?.lanes[f.win].blocks.at(-1)?.b; return b || { visible: false }; }
  take(w, bad) { let b = this.pool.pop(); const [size, h] = SIZE[w]; if (!b) { b = this.S.add(new Block({ size: 1, pays: 3 })); b.free = true; b.thread('y'); } b.scale.setScalar(1); b.size = size; b.heavy(h); b.tint(bad ? 'bad' : 'sys', 1); b.lit(0).mint(0).fade(0); b.rotation.set(0, 0, bad ? 0.24 : 0); b.w = w; b.down = false; b.side = b.body.scale.x; return b; }
  give(l) { for (const b of l.blocks) if (b.b) { if (b.b.lockRing) { b.b.lockRing.visible = false; } b.b.visible = false; this.pool.push(b.b); b.b = null; } if (l.line) { l.line.k(0); this.spare.push(l.line); l.line = null; } }
  /** builds the branches of a fork: they arrive block by block, the heavy ones land harder */
  build(f) {
    f.lanes.forEach((l, i) => { l.x = l.side * (f.lanes.length > 2 ? (this.port ? 1.52 : 2.3) : (this.port ? 1.28 : 2.1)); l.line = this.links(() => [this.b, ...l.blocks.map(b => b.b).filter(Boolean)]); l.k = 1; l.lit = 0; l.grey = 0; l.blocks.forEach((b, j) => this.put(l, b, 0.05 + i * 0.05 + j * 0.05)); }); f.dy = 0; this.lay(f);
  }
  put(l, b, wait = 0) { b.b = this.take(b.w, b.bad); b.t = -wait; b.b.visible = false; const n = l.blocks.indexOf(b); b.b.eyes.rotation.set(0, n % 2 ? 0 : Math.PI / 2, Math.PI / 2, 'YXZ'); if (b.lock) { const L = b.b.lockRing ||= b.b.add(new Lock(1)) && b.b.children.at(-1); L.visible = true; L.scale.setScalar(b.b.side); L.position.y = 0.13 * b.b.side; L.set(1).clip(1); } }
  /** heights of the blocks of each branch; tall piles are drawn a little smaller, all of them together */
  lay(f) { const gap = (l, j) => l.blocks[j + 1] ? between(l.blocks[j].b.side, l.blocks[j + 1].b.side) : 0, tall = Math.max(...f.lanes.map(l => l.blocks.reduce((s, b, j) => s + b.b.side + gap(l, j), 0.2))), room = this.top - this.base - 3.3; /* the way in, our block on top, and a little air */ f.z = Math.min(1, room / tall); for (const l of f.lanes) { let y = 0; l.blocks.forEach((b, j) => { const h = b.b.side * f.z; b.y = y + h / 2; l.h = y + h; y += h + gap(l, j) * f.z; }); } }

  // ---------- what the player does ----------
  /** -1 = left, 1 = right */
  press(dir) {
    const f = this.forks[this.fi], c = this.g; if (f && f.shown && !f.state) { this.choose(f, dir); return 'fork'; } if (this.held > 0) return 'no'; const p = this.near(dir), r = this.rings[dir < 0 ? 0 : 1]; if (!p) { this.held = 0.2; c.sfx('step'); return 'no'; }
    const d = Math.abs((p.s - this.s) / Math.max(4, this.v) - 0.1), q = d < 0.085 ? 'perfect' : d < 0.19 ? 'great' : 'good'; p.got = 1; this.bank++; r.pop = 1; this.catch(r, q); if (p.o) { this.fly.push({ o: p.o, a: p.o.position.clone(), t: 0, i: this.bank }); p.o = null; } this.on.pay?.(p, q); return 'pay';
  }
  /** a pearl is caught: a splash of nacre, and its light on the rock */
  catch(r, q) { const g = this.g, at = g.world(r.position), calm = g.app.reduced; this.rock.flash(r.position.x, r.position.y, q === 'perfect' ? 1.5 : 1, '#ffeedd'); if (!calm) this.sparks.throw(r.position, q === 'perfect' ? 0.8 : 0.4); g._spark?.(at, '#fff0d8', q === 'perfect' ? 2.4 : 1.7); if (!calm) g.fx.ring(at, '#fff1dd', { size: 0.72, dur: 0.36, width: 0.045, normal: this.front ||= new THREE.Vector3(0, 0, 1).transformDirection(g.stage.matrixWorld) }); }
  near(dir) { let b = null; for (let i = this.pi; i < this.pays.length; i++) { const p = this.pays[i], d = (p.s - this.s) / Math.max(4, this.v); if (d > 0.52) break; if (p.got || p.side !== dir || d < -0.12) continue; if (!b || Math.abs(d - 0.1) < b.d) b = { p, d: Math.abs(d - 0.1) }; } return b?.p; }
  choose(f, dir) { const i = f.lanes.length < 3 ? (dir < 0 ? 0 : 1) : clamp((f.lane ?? 1) + dir, 0, 2), same = i === f.lane; f.lane = i; f.touched = true; if (!same) { f.at = this.t; this.g.sfx('dock'); } this.on.choose?.(f, i, same); }

  // ---------- the way ----------
  tick(dt) {
    const g = this.g; if (g.paused) return; this.t += dt; this.slow = damp(this.slow, this.slowTo, 7, dt); const want = this.go ? this.o.speed() : 0; this.v = damp(this.v, want, want > this.v ? 1.3 : 2.6, dt); if (this.go) this.s += this.v * this.slow * dt; this.held = Math.max(0, this.held - dt); const f = this.forks[this.fi], b = this.b;
    if (f) { const eta = (f.s - this.s) / Math.max(5, this.v); if (!f.shown && eta < f.read) { f.shown = true; f.t = 0; f.born = this.t; this.build(f); this.on.reveal?.(f); }
      if (f.shown) { f.t += dt; if (f.late && !f.late.done && eta < f.late.at) { f.late.done = true; f.win = f.late.win; const l = f.lanes[f.late.lane], n = { w: f.late.w, late: true }; l.blocks.push(n); this.put(l, n); this.lay(f); g.sfx('whoosh', { d: 0.3 }); }
        f.dy = 0.55 * clamp(eta / f.read); if (this.s >= f.s) { f.state = 1; f.took = f.lane ?? (f.lanes.length > 2 ? 1 : f.lanes.findIndex((l, i) => i !== f.win)); f.ok = f.took === f.win; this.cur = f; this.fi++; if (f.ok) { this.on.right?.(f); g.sfx('whoosh', { d: 0.4 }); } } } }
    // our block goes to the top of the branch, then the whole branch comes down under it: it has become the chain
    const cur = this.cur, my0 = this.cur?.my || 0; let bx = 0, by = this.base, bz = this.z, tilt = 0; if (cur) {
      const u = (this.s - cur.s) / cur.len, top = i => { const l = cur.lanes[i]; return [l.x, this.foot(cur, 0) + l.h + SKY + OURS / 2]; }, hop = (a, c, k, up) => { /* up first and then across, never through a pile; it passes a little in front */ k = clamp(k); const rise = c[1] > a[1], e = ease(rise ? clamp((k - 0.42) / 0.58) : clamp(k / 0.6)), h = ease(rise ? clamp(k / 0.62) : clamp((k - 0.42) / 0.58)); bx = lerp(a[0], c[0], e); by = lerp(a[1], c[1], h) + Math.sin(k * Math.PI) * up; bz += (cur.lanes.length > 2 ? 1.25 : 0.9) * Math.min(1, Math.sin(k * Math.PI) * 1.8); tilt = -Math.sin(e * Math.PI) * 0.10 * Math.sign(c[0] - a[0]); }, home = [0, this.base], w = top(cur.win), last = cur.ok ? 0 : LAND - 0.3;
      if (cur.ok) hop(home, w, u / 0.36, 0.1); else if (u < LAND - 0.3) hop(home, top(cur.took), u / SLIP, 0.1); else hop(top(cur.took), w, (u - last) / 0.26, 0.15);
      if (!cur.ok && !cur.broke && u > SLIP) { cur.broke = true; this.slowTo = 0.42; this.on.wrong?.(cur); } if (cur.broke && u > LAND) this.slowTo = 1; if (cur.broke && u > SLIP && u < LAND - 0.3) bx += Math.sin(this.t * 46) * 0.035;
      const from = cur.ok ? 0.38 : LAND, k = ease(clamp((u - from) / (1 - from))); cur.mx = -w[0] * k; cur.my = (this.base - w[1]) * k; if (u >= from) { bx = w[0] + cur.mx; by = w[1] + cur.my; if (!cur.landed) { cur.landed = true; g.sfx('drop'); b.lit(0.5); this.thud(w[0], w[1] - OURS / 2, cur); if (cur.lanes[cur.win].blocks.some(q => q.lock)) this.seal(); } }
      this.old.forEach(q => { q.mx = q.mx0 - w[0] * k; q.my = q.my0 + (this.base - w[1]) * k; }); if (u >= 1) { this.old.forEach(q => q.lanes.forEach(l => this.give(l))); this.old = [cur]; cur.mx0 = cur.mx; cur.my0 = cur.my; cur.lanes.forEach((l, i) => { if (i !== cur.win) this.give(l); }); this.cur = null; } }
    b.position.set(bx, by, bz); b.rotation.z = tilt; b.lit(damp(b.u.uLit.value, 0, 4, dt)); if (b.u.uMint.value > 0) b.mint(Math.max(0, b.u.uMint.value - dt * 0.7)); this.home.position.set(bx, by + 1.25, this.z);
    for (const q of [...this.old, cur, f?.shown ? f : null]) if (q) this.draw(q, dt, q === f);
    // the rock goes by at the pace of what hangs in front of it: the pearls when the way is free, the branch when it becomes the chain
    const free = !cur && !(f?.shown); this.run = damp(this.run || 0, this.go ? (free ? this.fall * this.slow * clamp(this.v / 9) : cur ? 0 : 0.6) : 0, free ? 3.5 : 7, dt); this.rock.move(this.run * dt + (cur ? my0 - (cur.my || 0) : 0)); this.rock.begin();
    const mx = cur?.mx || 0, my = cur?.my || 0, last = this.last(), foot = last.visible && last.position.y < this.base ? last.position.y : this.base - 3.4 + my; this.line.set([[mx, foot, this.z], [mx, this.base + OURS / 2 + my, this.z]]); this.upK = damp(this.upK ?? 1, free ? 1 : 0, 9, dt); this.up.set([[0, this.base, this.z], [0, this.top - 0.5, this.z]]).k(this.upK); this.line.u.uTail.value = last.visible ? 0 : 0.2; this.pearls(dt, free);
    this.rock.shade(bx, by, OURS / 2, 0.66); for (const q of [f?.shown ? f : null, cur, ...this.old]) q?.lanes.forEach(l => { for (const o of l.blocks) if (o.b?.visible) this.rock.shade(o.b.position.x, o.b.position.y, o.b.side * o.b.scale.x / 2, 0.70 * (1 - o.b.u.uFade.value)); }); this.rock.end(dt);
  }
  /** our block sits down on the branch: a little dust, and the chain takes the weight */
  thud(x, y, f) { const g = this.g; if (g.app.reduced) return; g.fx.burst(g.world(V(x, y, this.z)), ['#e9dcc6', '#cdbb9d'], 10, { speed: 1.7, size: 0.55, life: 0.6, grav: -0.6, up: 0.1, kind: 4, add: 0, k: 0.8 }); g.cam?.shake?.(0.05); f.nod = 1; }
  /** the foot of the branches, before the way moves */
  foot(f, x) { return this.base + OURS / 2 + 1.25 + (f.state ? 0 : f.dy) + x; }
  draw(f, dt, now) {
    const mx = f.mx || 0, my = f.my || 0, y0 = this.foot(f, 0) + my, three = f.lanes.length > 2; f.lanes.forEach((l, i) => {
      if (!l.line) return; const sel = f.lane === i, lost = f.state && i !== f.win && (f.ok || f.broke), tip = now && !f.state && this.tip && f.lane == null && (three ? i === f.win : (i ? 1 : -1) === this.tip); l.lit = damp(l.lit, now && !f.state ? (sel ? 0.34 : tip ? 0.18 + 0.12 * Math.sin(this.t * 9) : 0) : 0, 10, dt); l.dim = damp(l.dim || 0, now && !f.state && f.lane != null && !sel ? 0.55 : 0, 8, dt); l.grey = damp(l.grey, lost ? 1 : 0, 6, dt); const out = lost ? clamp(((this.s - f.s) / f.len - (f.ok ? 0.12 : LAND - 0.22)) * 3.2) : 0, x = l.x + mx, sink = -0.6 * out * out;
      let seen = 0, end = y0; l.blocks.forEach(b => { const o = b.b; if (!o) return; b.t += dt; const k = clamp(b.t / 0.26), fall = (1 - k * k) * (b.w > 2 || b.late ? 1.7 : 0.7); if (k >= 1 && !b.down) { b.down = true; if (b.w > 2) { this.g.sfx('drop'); this.dust(x, o.position.y - o.side * f.z / 2); if (b.late) this.g.cam.shake(0.14); } else this.g.sfx('tick', { pitch: b.w }); } o.scale.setScalar(f.z); o.position.set(x, y0 + b.y + fall + sink, this.z); const below = clamp((this.base - this.deep - o.position.y) / 0.5); o.fade(Math.max(1 - clamp(b.t / 0.12), out, below, l.dim * 0.45)); if (l.grey > 0.01) o.tint('old', l.grey); o.lit(l.lit); if (o.lockRing) o.lockRing.visible = !!b.lock && out < 0.4 && below < 0.4; if (k > 0) { seen++; end = o.position.y; } });
      // from our block to the foot of the branch, then along it
      const a = f.state ? this.base + my : this.base, X0 = mx, m = y0 - a - OURS / 2, q = (u, v) => V(X0 + (x - X0) * u, a + OURS / 2 + m * v, this.z); l.line.set([q(0, 0), q(0.03, 0.16), q(0.26, 0.38), q(0.74, 0.62), q(0.97, 0.84), q(1, 1), V(x, Math.max(end, y0 + 0.01) + sink, this.z)]); l.line.k(clamp(f.t * 4) * (1 - out) * (1 - l.dim * 0.6) * (seen ? 1 : 0)); l.line.color(l.grey > 0.5 ? '#aeb9c8' : '#4c97ff');
    }); }
  dust(x, y) { if (!this.g.app.reduced) this.g.fx.burst(this.g.world(V(x, y, this.z)), ['#e9dcc6', '#cdbb9d'], 7, { speed: 1.5, size: 0.48, life: 0.5, grav: -0.8, up: 0, kind: 4, add: 0, k: 0.8 }); }
  /** the pearls come down on both sides, straight into the rings */
  pearls(dt, free) {
    this.ringK = damp(this.ringK, free ? 1 : 0, 9, dt); let near = null; const fall = this.fall;
    for (; this.pi < this.pays.length && this.pays[this.pi].s < this.s - 6; this.pi++) { const p = this.pays[this.pi]; if (p.o) { p.o.visible = false; this.beads.push(p.o); p.o = null; } if (!p.got) this.on.miss?.(p); }
    for (let i = this.pi; i < this.pays.length; i++) { const p = this.pays[i], d = (p.s - this.s) / Math.max(5, this.v); if (d > 1.9) break; if (p.got) continue; if (!p.o) { if (!free || !this.beads.length) continue; p.o = this.beads.pop(); p.o.visible = true; } near ||= p; const y = this.base + (d - 0.1) * fall, k = clamp((1.9 - d) / 0.25) * clamp((d + 0.42) / 0.25); p.o.position.set(p.side * this.X, y, this.z); p.o.scale.setScalar(Math.max(0.001, k)); this.rock.shade(p.o.position.x, y, 0.24, 0.62 * k); }
    this.rings.forEach((r, i) => { r.pop = Math.max(0, (r.pop || 0) - dt * 3.5); const hint = near && this.tip && (near.side < 0 ? 0 : 1) === i ? 0.10 * Math.sin(this.t * 12) : 0; r.scale.setScalar(Math.max(0.001, this.ringK * (1 + 0.22 * r.pop + hint))); r.position.x = (i ? 1 : -1) * lerp(0.7, this.X, this.ringK); r.rotation.y = (i ? -1 : 1) * 0.16; r.visible = this.ringK > 0.02; });
    this.fly = this.fly.filter(e => { e.t = Math.min(1, e.t + dt * 4); const k = ease(e.t), to = this.b.position; e.o.position.set(lerp(e.a.x, to.x, k), lerp(e.a.y, to.y, k) + Math.sin(k * Math.PI) * 0.75, this.z + 0.1); e.o.scale.setScalar(1 - 0.5 * k); if (e.t < 1) return true; e.o.visible = false; this.beads.push(e.o); this.b.lit(0.25); this.fill(); return false; });
  }
  /** our block shows its payments: the golden pearl, and up to eight others */
  fill() { const n = Math.min(8, this.bank); this.b.pays = n + 2; for (let i = 0, j = 0; i < 10; i++) if (i !== 1) this.b.put(i, j++ < n ? 1 : 0); }
  /** a locked block is under us: everything we carry is safe with it */
  seal() { const n = this.bank; this.bank = 0; this.b.mint(1); this.old.concat(this.cur).forEach(f => f?.lanes[f.win].blocks.forEach(q => q.b?.mint(1))); this.g.sfx('lock'); this.on.lock?.(n); this.g.wait(0.5).then(() => this.fill(), () => {}); }
  /** the end: the fork in progress fades, our block stays */
  async rest() { const L = this.forks.filter(f => f.shown && !f.state); await this.g.tween(0.5, k => { for (const f of L) for (const l of f.lanes) { for (const b of l.blocks) b.b?.fade(k); l.line?.k(1 - k); } this.b.lit(0.4 * Math.sin(k * Math.PI)); }, 'io').catch(() => {}); }
}
