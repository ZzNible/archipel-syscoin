// The waiting of the last chapter: our block on a chain that grows, the heavier branch that leaves from the block before it, the four lighthouses and their lock.
import { THREE } from '../core/kit.js';
import { Links } from '../core/stage.js';
import { tower } from './set_phares.js';
import { Ray, Lead, wave } from './phares_parts.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z), clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), seg = (t, a, b) => { const k = clamp((t - a) / (b - a)); return k * k * (3 - 2 * k); }, go = p => { p?.catch?.(() => {}); }, RED = '#ff4a5e';

/** Blocks tied one to the next, the oldest first. Any of them may be large or small: the chain between two takes the size of the smaller one. root = the block of another chain from which this one leaves */
export class Trail extends THREE.Group {
  constructor(S, { size = 1, kind = 'sys', color, root = null } = {}) {
    super(); Object.assign(this, { S, size, kind, color, root, list: [] }); this.tail = root ? null : this._links(); if (this.tail) this.tail.u.uTail.value = 0.75; S.add(this); this.off = S.ctx.on(() => this.lay());
  }
  _links() { const l = new Links({ size: this.size, ...(this.color && { color: this.color }) }); this.add(l); return l; }
  at(i) { return this.list.find(b => b.i === i); }
  /** block number i at this place, k = its size, 1 = full */
  make(i, at, k = 1, o = {}) { const { S } = this, b = S.block({ kind: this.kind, n: i ? S.num(i) : '', size: this.size, pays: 3 + i % 3, seed: i % 89, ...o }); b.i = i; b.thread('x'); b.position.copy(at); b.scale.setScalar(k); if (k < 0.5) b.u.uNumK.value = 0; b.gone = 0; b.on = 1; b.tie = this._links(); this.add(b); this.list.push(b); return b; }
  /** the chain follows its blocks: straight between two neighbours, in a soft bend towards one that stands higher or lower */
  lay() {
    let a = this.root; for (const b of this.list) {
      b.fade(b.gone); if (a) { const l = b.tie, A = a.position, B = b.position, ra = a.body.scale.x * a.scale.x / 2, rb = b.body.scale.x * b.scale.x / 2, k = Math.min(a.size * a.scale.x, b.size * b.scale.x), e = clamp((B.x - A.x - ra - rb) * 0.42, 0.05, 0.5), p = a, q = b; l.size = this.size * Math.pow(k / this.size, 0.62); l.cut = () => [p, q]; l.set(Math.abs(B.y - A.y) < 0.03 ? [A, B] : [A, V(A.x + ra + e, A.y, A.z), V(B.x - rb - e, B.y, B.z), B]); l.k(b.on * (1 - Math.max(a.gone, b.gone))); } else b.tie.k(0);
      a = b;
    }
    const f = this.list[0]; if (this.tail && f) { this.tail.size = this.size * Math.pow(f.scale.x, 0.62); this.tail.cut = () => [f]; this.tail.set([f.position.clone().add(V(-1.6, 0, 0)), f.position]); this.tail.k(1 - f.gone); }
  }
  /** { number: [place, size] } ; whoever is not named melts where it stands */
  to(map, { dur = 1, ease = 'io', also } = {}) { const L = this.list.map(b => [b, b.position.clone(), b.scale.x, b.gone, map[b.i]]); return this.S.ctx.tween(dur, k => { for (const [b, p, s, g, t] of L) { if (t) { b.position.lerpVectors(p, t[0], k); b.scale.setScalar(s + ((t[1] ?? 1) - s) * k); b.u.uNumK.value = b.n ? seg(b.scale.x, 0.42, 0.72) : 0; } b.gone = g + ((t ? 0 : 1) - g) * k; } also?.(k); }, ease); }
  /** a new block swings in from the right and hooks on */
  async come(i, at, { dur = 0.6, k = 1, from = V(1.5, 0.75, 0.9), pitch = 0 } = {}) { const c = this.S.ctx, b = this.make(i, at, k); b.gone = 1; b.on = 0; b.position.add(from); await c.tween(dur, (_, t) => { b.position.copy(at).addScaledVector(from, (1 - t) ** 2.4); b.gone = 1 - Math.min(1, t * 2.2); b.on = seg(t, 0.6, 1); }, 'lin'); c.sfx('lock', { vol: 0.7 }); c.sfx('tick', { pitch }); b.tie.pulse(1); go(c.tween(0.45, q => { b.lit(0.55 * (1 - q)); b.tie.pulse(1 - q); }, 'out').then(() => b.tie.pulse(-1))); return b; }
  /** the mint of the lock runs back from block i to all those before it */
  seal(i) { const c = this.S.ctx, L = this.list.filter(b => b.i <= i).reverse(); return Promise.all(L.map((b, j) => c.wait(j * 0.16).then(() => c.tween(0.55, k => { b.mint(k); b.lit(0.5 * Math.sin(k * Math.PI)); }, 'lin')))); }
  free() { this.off(); this.removeFromParent(); this.list.forEach(b => { b.dispose(); b.tie.dispose(); }); this.tail?.dispose(); }
}

/** the heavier branch: dense red blocks in the lane under ours, tied to the block from which they leave */
function heavier(S, P, root, xs, y, w) { const R = new Trail(S, { size: P.m(w), kind: 'bad', color: RED, root }); xs.forEach((x, j) => { const b = R.make(0, P([x, y]), 1, { pays: 5, seed: 60 + j * 7 }); b.heavy(1); b.home = b.position.clone(); b.gone = 1; b.on = 0; }); return R; }

/** What would have happened: a heavier branch leaves from the block before ours, our blocks turn grey, the pearl goes out ; then the picture runs backwards. aside(k): what stands in its way, 1 = there */
export async function erased(S, P, W, { big = false, why, aside = () => {} }) {
  const c = S.ctx, L = W.list.slice(1), p0 = L.map(b => b.position.clone()), up = P([0, 24]).y - p0[0].y, R = heavier(S, P, W.list[0], big ? [23, 56, 89] : [27, 57, 87], 74, big ? 92 : 78), from = V(1.7, -0.45, 1.0), LAND = [0.36, 0.51, 0.66];
  const set = t => {
    const e = seg(t, 0, 0.22), g = seg(t, 0.72, 0.92); aside(1 - e); L.forEach((b, i) => { b.position.copy(p0[i]).y += up * e; b.tint('old', g * 0.999); b.u.uGold.value = b.ours ? 1 - g : 0; });
    R.list.forEach((b, j) => { const q = clamp((t - LAND[j] + 0.16) / 0.16); b.position.copy(b.home).addScaledVector(from, (1 - q) ** 2.2); b.gone = 1 - Math.min(1, q * 2); b.on = clamp(q * 2 - 1); b.lit(0.5 * clamp(1 - Math.abs(t - LAND[j] - 0.03) / 0.06)); });
  };
  let n = 0; go(c.wait(big ? 2.1 : 1.6).then(() => c.mistake(why))); await c.tween(big ? 3.6 : 2.8, (_, t) => { set(t); while (n < 3 && t >= LAND[n]) { n++; c.sfx('drop', { pitch: -5 - n }); c.cam.shake(big ? 0.22 : 0.14); } if (n === 3 && t > 0.76) { n = 4; c.sfx('close'); } }, 'lin'); await c.wait(1.7);
  c.sfx('whoosh', { d: 1.1 }); await c.tween(1.2, k => set(1 - k), 'io'); set(0); R.free(); c.ui.unsay?.();
}

/** The heavier branch comes back and tries to hook on before our pearl: the lock holds, the branch turns grey and falls. Nothing has moved. foot = where its hook bites: under the block before ours */
export async function refused(S, P, W, foot) {
  const c = S.ctx, R = heavier(S, P, null, [36, 62, 88], 76, 76), at = R.list[0].home.clone().sub(foot), x = at.x - R.size * 0.70, lead = new Lead([[0, 0, 0], [0.03, at.y * 0.40, 0], [x * 0.18, at.y * 0.86, 0], [x, at.y, 0]], 0.17), home = R.list.map(b => b.home.clone()), lay = R.lay.bind(R), d = V(0, 0, 0), low = V(0.30, -1.9, 0), near = V(0.06, -0.46, 0.1), off = V(0.45, -0.55, 0.3);
  R.lay = () => { lay(); R.tail.k(0); }; R.add(lead); const move = k => { R.list.forEach((b, j) => { b.position.copy(home[j]).add(d); b.gone = 1 - k; b.on = k; }); lead.position.copy(foot).add(d); lead.k(k); };
  d.copy(low); move(0); await c.wait(0.45); c.sfx('thunder', { vol: 0.6 }); await c.tween(1.0, k => { d.lerpVectors(low, near, k); move(Math.min(1, k * 1.5)); }, 'out'); await c.wait(0.4);
  await c.tween(0.5, k => { d.lerpVectors(near, off, 0).lerp(V(0, 0, 0), k); move(1); }, 'in'); c.sfx('lock'); c.cam.shake(0.25); go(wave(c, S.g, foot.clone().add(V(0, 0, 0.3)), 0.35, 2.6)); W.list.filter(b => b.gone < 0.5).forEach((b, j) => go(c.wait(j * 0.05).then(() => c.tween(0.8, k => b.lit(0.75 * (1 - k)), 'out'))));
  await c.tween(0.42, k => { d.copy(off).multiplyScalar(k); move(1); }, 'out'); const red = lead.m.color.clone(), grey = new THREE.Color('#9a98a4'); await c.tween(1.2, (_, t) => { const q = Math.min(1, t * 1.6); d.copy(off).y -= 2.2 * t * t; move(1 - seg(t, 0.35, 1)); lead.m.color.lerpColors(red, grey, q); lead.m.emissiveIntensity = 0.22 * (1 - q); R.list.forEach(b => b.tint('old', q * 0.999)); }, 'lin'); lead.dispose(); R.free();
}

/** an open lock that waits for its turn. l.awake 0..1: the light already runs inside its enamel */
export function waking(l) { const f = l.ring.onBeforeRender; l.awake = 0; l.ring.onBeforeRender = (...a) => { f(...a); if (!(l.shut > 0.5)) { l.flow.value.y = 1.2 * l.awake; l.flow.value.z = 0.10 + 0.70 * l.awake; } }; return l; }

/** the four lighthouses rise behind the chain, two near the edges and two farther away */
export class Lights {
  constructor(S) {
    this.S = S; this.rays = []; const c = S.ctx; this.size = 0.40; this.L = [[-1.80, -1.7, 7.4], [-0.55, -5.0, 9.2], [1.05, -8.0, 8.4], [1.78, -1.7, 7.0]].map(([x, z, h]) => { const t = tower(h); t.resize(this.size); t.position.set(x, 0, z); t.home = [x, z]; t.up = t.want = 0; t.visible = false; return c.add(t); });
    c.on(dt => { for (const t of this.L) { if (t.up !== t.want) t.up = t.want > t.up ? Math.min(1, t.up + dt / 0.95) : Math.max(0, t.up - dt / 0.8); const k = t.up * t.up * (3 - 2 * t.up); t.visible = k > 0.002; t.position.y = -(1 - k) * (t.h + 2.7) * this.size; if (t.visible) t.tick(dt); } });
  }
  async rise(v = 1, gap = 0.12) { for (const t of this.L) { t.want = v; await this.S.ctx.wait(gap); } }
  eye(i) { const t = this.L[i]; return t.eye.clone().multiplyScalar(this.size).add(V(t.home[0], 0, t.home[1])); }
  /** lighthouse i says yes: its light goes to the lock on this block */
  shine(i, b) { const c = this.S.ctx, y = new Ray(this.eye(i), b.position.clone().add(V(0, 0, 0)), { width: 0.045 }); this.rays.push(y); this.S.add(y); this.L[i].set(1); c.sfx('lamp', { pitch: i }); c.sfx('ring', { pitch: i * 2 }); y.k(1); go(c.tween(0.4, k => y.go(k), 'io')); go(c.tween(0.5, k => b.lit(0.12 * (i + 1) + 0.4 * (1 - k)), 'out')); }
  pulse(k) { this.rays.forEach(y => y.pulse(k)); }
  /** the rays melt ; the lamps too, unless they keep their light */
  dim(b, dur = 0.35, keep = false) { const R = this.rays; this.rays = []; if (!keep) this.L.forEach(t => t.set(0)); b?.lit(0); return this.S.ctx.tween(dur, k => R.forEach(y => y.k(1 - k))).then(() => R.forEach(y => { y.removeFromParent(); y.dispose(); })); }
}
