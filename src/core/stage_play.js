// The gestures of the lessons. One way to slide, to tap, to strike, to draw and to hold in the whole game: same sign, same answer, same help.
//
//   await S.slide(pearl, block, { key: 'o1' });                    a dotted way shows where, a finger shows how after a moment
//   await S.slide(tile, slot, { key: 'o2', no: [[other, 'e1']] });  other places answer no and say why
//   const i = await S.pick([a, b], { key: 'o3', ok: 1, no: 'e2' }); touch the right one
//   const q = await S.strike(block, { key: 'o4', miss: 'e4' });     touch while the needle is in the target of the dial: 0..1
//   const q = await S.beat(block, { key: 'o4' });                   touch when the closing ring meets the outline: 0..1
//   await S.trace(points, { key: 'o5' });                           follow a line with the finger
//   await S.press(thing, { key: 'o6', time: 1.6, onTick });         keep the finger down
//
// S.steps = how many gestures the island has: the little dashes under the instruction follow by themselves.
// Space or Enter always does the gesture for those who play with a keyboard. Every gesture sets ctx.hint.
import { THREE } from './kit.js';
import { clamp, damp } from './noise.js';
import { V, Thread } from './stage_base.js';
import { Aim, Dial, Finger } from './stage_pieces.js';

const pos = o => o.isVector3 || Array.isArray(o) ? V(o) : null;
export const PLAY = {
  /** the instruction of the moment, with its icon and the dashes */
  goal(key, icon, vars) { const c = this.ctx; if (!key) return c.ui.objective(null); this.step = (this.step || 0) + (this._redo ? 0 : 1); this._redo = false; c.ui.objective(c.t(key, vars), { icon, n: Math.min(this.step, this.steps || this.step), of: this.steps || 0 }); },
  /** where something is, on the stage, even if it belongs to a block or a chain */
  where(o, out = new THREE.Vector3()) { const p = pos(o); if (p) return out.copy(p); o.getWorldPosition(out); return this.ctx.stage.worldToLocal(out); },
  /** size of one metre on the screen at this point, in pixels */
  px(p) { const c = this.ctx.app.camera, w = this.ctx.stage.localToWorld(V(p)), d = w.sub(c.position).dot(c.getWorldDirection(new THREE.Vector3())); return innerHeight / (2 * Math.tan(c.fov * Math.PI / 360) * Math.max(d, 0.1)); },
  /**
   * The finger that shows the gesture. way: list of points (functions allowed, things may move) ; kind: slide | tap | hold | trace.
   * It waits, plays, and goes away as soon as the player starts. Returns { off(), rest() }.
   */
  show(kind, way, { delay = 1.6, every = 2.6, dots = true, trim = [0, 0] } = {}) {
    const c = this.ctx, F = this.add(new Finger(0.3)), P = way.map(w => typeof w === 'function' ? w : () => this.where(w)), slide = kind === 'slide', line = slide && dots ? this.add(new Thread([[0, 0, 0], [1, 0, 0], [2, 0, 0]], { color: '#2a78ff', width: 0.055, dots: 0.30, tail: 0.06, head: 0.06 })) : null; line && (line.renderOrder = 7, line.material.depthTest = false, line.k(0)); let t = -delay, off = false, busy = false, seen = 0; const q = new THREE.Vector3(), dur = kind === 'hold' ? 1.7 : kind === 'tap' ? 0.9 : kind === 'trace' ? 1.8 : 1.25;
    const run = c.on(dt => {
      const L = P.map(f => f()), a = L[0], b = L.at(-1), r = 29 / this.px(a); F.material.uniforms.uR.value = r * 2 * (c.app.touch ? 1.1 : 0.9);
      if (line) { const m = a.clone().lerp(b, 0.5); m.y += a.distanceTo(b) * 0.16; seen = damp(seen, off || busy ? 0 : 1, 6, dt); { const p = a.clone(), q_ = b.clone(); if (trim[0]) p.addScaledVector(m.clone().sub(a).normalize(), trim[0]); if (trim[1]) q_.addScaledVector(m.clone().sub(b).normalize(), trim[1]); line.set([p, m, q_]); } line.k(seen * 0.9); L.splice(1, 0, m); }
      if (off) { if (F.material.uniforms.uK.value <= 0.004 && seen < 0.02) { run(); F.removeFromParent(); F.dispose(); if (line) { line.removeFromParent(); line.dispose(); } } F.show(damp(F.material.uniforms.uK.value, 0, 14, dt)); return; }
      if (busy) { t = -2.4; F.show(damp(F.material.uniforms.uK.value, 0, 14, dt)); return; }
      t += dt; const T = dur + every, k = t < 0 ? -1 : (t % T) / dur; if (k < 0 || k > 1.25) { F.show(damp(F.material.uniforms.uK.value, 0, 10, dt)); return; }
      const down = clamp(k / 0.16) * clamp((1.12 - k) / 0.12), go = clamp((k - 0.16) / 0.78), e = go * go * (3 - 2 * go); if (kind === 'tap' || kind === 'hold') q.copy(a); else if (L.length === 3 && slide) { const u = 1 - e; q.set(0, 0, 0).addScaledVector(L[0], u * u).addScaledVector(L[1], 2 * u * e).addScaledVector(L[2], e * e); } else { const x = e * (L.length - 1), i = Math.min(L.length - 2, Math.floor(x)); q.lerpVectors(L[i], L[i + 1], x - i); }
      F.position.copy(q); F.press(kind === 'tap' ? Math.sin(clamp(k) * Math.PI) : down, kind === 'hold' ? go : 0); F.show(Math.min(1, F.material.uniforms.uK.value + dt * 7) * (k > 1.05 ? clamp((1.25 - k) / 0.2) : 1));
    });
    return { off() { off = true; }, rest(v = true) { busy = v; } };
  },
  /** the whole screen is the button (finger, mouse, Space, Enter) */
  _wide({ onDown, onMove, onUp, at }) { const c = this.ctx, pad = this.add(new THREE.Object3D()), old = c.onKey; if (at) pad.position.copy(this.where(at)); const h = c.item(pad, { tol: 1e5, cursor: 'pointer', onDown, onMove, onUp }); h.pad = pad; c.onKey = k => { if (k !== ' ' && k !== 'Enter' || c.ui.dlg || document.querySelector('#card')) return false; onDown?.(null); c.wait(h.long || 0.05).then(() => onUp?.(null), () => {}); return true; }; const off = h.off; h.off = () => { off(); c.onKey = old; pad.removeFromParent(); }; return h; },
  /** pulls something to a place. to: a block (goes in by the top), an object, a point or { obj, radius } ; no: [[place, 'text key'], ...] places that refuse ; miss: said when it is let go nowhere for the second time ; front: how far before the middle of a block it is drawn, so that it stays in front of the glass */
  async slide(o, to, { key, vars, icon = 'drag', no = [], miss, radius = 0, tol = 60, land = true, onOver, delay, keep = false, front = 0 } = {}) {
    const c = this.ctx, spot = t => { if (t.isBlock) { const a = new THREE.Object3D(); a.position.set(0, t.size * 0.1, front); t.add(a); a.home = t; a.temp = true; return a; } if (t.isObject3D) return t; const a = this.add(new THREE.Object3D()); a.position.copy(this.where(t)); a.temp = true; return a; }, goal = to.obj ? to : { obj: to }, T = [{ obj: spot(goal.obj), ok: true }, ...no.map(([p, w]) => ({ obj: spot(p), why: w }))]; if (key) this.goal(key, icon, vars);
    for (const t of T) t.radius = radius || goal.radius || Math.max(70, 0.9 * (t.obj.home?.size || 1.2) * this.px(this.where(t.obj)) * 0.75);
    const G = this.show('slide', [() => this.where(o), () => this.where(T[0].obj)], { delay, trim: [(o.r || (o.size || 0.6) / 2) + 0.12, goal.obj.isBlock ? goal.obj.size * 0.30 : (goal.obj.r || 0) + 0.10] }), was = c.onKey; let h, far = 0, told = false; const float = c.on((dt, t) => { if (h?.enabled && !h.dragging && o.ball) o.ball.position.y = Math.sin(t * 2.1) * 0.05; });
    await c._p(done => {
      let won = false; const win = () => { if (won) return; won = true; h.off(); c.onKey = was; c.hint = null; G.off(); float(); if (told) c.ui.unsay?.(); /* what was said of a wrong move goes away */ if (o.ball) o.ball.position.y = 0; T.forEach(t => t.obj.temp && t.obj.removeFromParent()); done(); };
      h = c.drag(o, { targets: T, tol, lift: 0, onStart: () => G.rest(true), onOver: (t, i) => { for (const q of T) q.obj.home?.lit(q === t ? 0.35 : 0); onOver?.(t, i); }, onDrop: t => { G.rest(false); for (const q of T) q.obj.home?.lit(0); if (!t) { if (miss && ++far % 2 === 0) { told = true; c.toast(miss); } return false; } if (!t.ok) { told = true; c.mistake(t.why); return false; } win(); return true; } });
      c.hint = { drag: h, to: T[0], do: () => c.onKey?.(' ') }; c.onKey = k => { if (k !== ' ' && k !== 'Enter' || c.ui.dlg || document.querySelector('#card') || !h.enabled || h.dragging) return false; h.enabled = false; const a = this.where(T[0].obj), p = o.parent.worldToLocal(c.stage.localToWorld(a)); c.move(o, p, 0.6, { ease: 'io' }).then(win, () => {}); return true; };
    });
    if (key && !keep) c.objective(null); if (land && o.into && goal.obj.isBlock) await o.into(goal.obj, { dur: 0.35 }); return this;
  },
  /** touch the right thing. Resolves with its index ; without `ok` every answer is good ; onNo(i): the scene answers a wrong one. Keyboard: arrows go from one to the next, Space or Enter takes it, and so do the keys 1, 2, 3... */
  async pick(list, { key, vars, icon = 'tap', ok = null, no, onNo, tol = 60, delay = 3.2, keep = false } = {}) {
    const c = this.ctx; if (key) this.goal(key, icon, vars); const good = ok ?? 0, G = this.show('tap', [() => this.where(list[good].hand || list[good]).add(new THREE.Vector3(0, 0, (list[good].size || 0) / 2))], { delay: ok == null ? 1.6 : delay }), H = [], was = c.onKey; let wrong = 0, at = -1; const go = i => { H[at]?.onHover?.(false); at = i; H[at].onHover?.(true); };
    c.onKey = k => { if (c.ui.dlg || document.querySelector('#card')) return false; const n = list.length, d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[k]; if (d) { go(at < 0 ? (d > 0 ? 0 : n - 1) : (at + d + n) % n); c.sfx('tick', { pitch: at }); return true; } const i = k === ' ' || k === 'Enter' ? at : +k >= 1 && +k <= n ? +k - 1 : null; if (i === null) return false; if (i < 0 && n > 1) { go(0); return true; } H[Math.max(i, 0)].onTap(); return true; };
    const r = await c._p(done => { list.forEach((o, i) => { const h = c.pick(o, () => { if (ok != null && i !== ok) { wrong++; c.mistake(Array.isArray(no) ? no[i] : no); onNo?.(i); const x = o.position.x; c.tween(0.36, (k, t) => { o.position.x = x + Math.sin(t * Math.PI * 5) * 0.09 * (1 - t); }, 'lin').catch(() => {}); return; } H.forEach(q => q.off()); c.onKey = was; c.hint = null; G.off(); if (ok != null) c.ui.unsay?.('bad'); done(i); }, { tol }); H.push(h); }); c.hint = { tap: H[good], do: () => H[good].onTap() }; }); void wrong; if (key && !keep) c.objective(null); return r;
  },
  /**
   * A strike: a ring closes on the thing, touch when it meets the outline. Too early or too late: it says so and starts again, a little slower and wider.
   * Resolves with the precision, 0 to 1. onHit(precision) and onMiss(early) let the scene answer.
   */
  async beat(o, { key, vars, icon = 'tap', time = 1.35, open = 0.2, r, miss, at, onMiss, reps = 1, onHit } = {}) {
    const c = this.ctx, R = r || (o.size || 1) * 0.86, A = this.add(new Aim(R)), slow = c.app.reduced ? 1.35 : 1; if (key) this.goal(key, icon, vars); let k = 1.15, past = 9, tries = 0, hits = 0, live = true, sum = 0, auto = false; A.show(0);
    // past = seconds since a ring went by untouched: a touch that comes just after it is late, not early
    const G = this.show('tap', [() => this.where(at || o).add(new THREE.Vector3(0, -R * 0.35, 0))], { delay: 5.5, every: 3 }); let seen = 0;
    return c._p(done => {
      const wide = () => Math.min(0.42, open + tries * 0.05), hit = () => { if (!live) return; if (Math.abs(k) <= wide()) { const p = clamp(1 - Math.max(0, Math.abs(k) - 0.06) / wide()); sum += p; hits++; c.sfx(p > 0.75 ? 'great' : 'good', { pitch: hits * 2 }); onHit?.(p, hits); if (hits >= reps) { live = false; h.off(); G.off(); c.hint = null; c.ui.unsay?.('bad'); const off = c.on(dt => { seen = damp(seen, 0, 12, dt); A.show(seen); if (seen < 0.01) { off(); A.removeFromParent(); A.dispose(); } }); if (key) c.objective(null); done(sum / reps); } else k = 1.15; } else { tries++; c.sfx('bad', { pitch: -2 }); c.mistakes += tries > 2 ? 0 : 0.5; const early = k > 0 && past > 0.4; onMiss?.(early); if (miss) c.toast(Array.isArray(miss) ? miss[early ? 0 : 1] : miss, { kind: 'bad' }); k = 1.15; past = 9; } };
      const h = this._wide({ onDown: hit, at: at || o }); c.on(dt => { if (!live) return; seen = damp(seen, 1, 6, dt); past += dt; k -= dt / (time * slow * (1 + Math.min(tries, 4) * 0.14)); if (k < -wide() - 0.1) { k = 1.15; past = 0; } if (auto && k < 0.03) { hit(); if (!live) return; } this.where(at || o, A.position); A.set(k, clamp(1 - (Math.abs(k) - wide() * 0.8) / 0.06)); A.show(seen); }); c.hint = () => !live ? { wait: true } : { ...(Math.abs(k) < wide() * 0.55 ? { hold: h, ms: 40 } : { wait: true, tap: h }), do: () => { auto = true; } };
    });
  },
  /**
   * A strike on a dial: a needle turns around the thing, touch while it is in the target. After each miss the target grows by half; after three, the needle lingers in it.
   * time = seconds for one turn, arc = part of the ring that is the target, target = where it is (turns, 0 = top). Resolves with the precision, 0 to 1. The dial stays in S.dial until S.undial().
   */
  async strike(o, { key, vars, icon = 'tap', time = 2.4, arc = 0.2, target = 0.62, r, at, miss, onMiss, delay = 6 } = {}) {
    const c = this.ctx, R = r || (o.size || 1) * 0.92, A = this.dial = this.add(new Dial(R)), slow = c.app.reduced ? 1.4 : 1; if (key) this.goal(key, icon, vars); let a = 0, w = arc / 2, tries = 0, live = true, seen = 0, draw = 0, auto = false; A.show(0).draw(0); const G = this.show('tap', [() => this.where(at || o).add(new THREE.Vector3(0, -R * 0.2, 0))], { delay, every: 3 }), off = () => Math.abs(((a - target) % 1 + 1.5) % 1 - 0.5);
    return c._p(done => {
      const hit = () => { if (!live || draw < 0.9) return; const d = off(); if (d <= w + 0.012) { live = false; h.off(); G.off(); c.hint = null; c.ui.unsay?.('bad'); const p = clamp(1 - Math.max(0, d - 0.02) / w); if (key) c.objective(null); done(p); } else { tries++; c.sfx('drop'); c.mistakes += tries > 2 ? 0 : 0.5; onMiss?.(tries); if (miss) c.toast(miss, { kind: 'bad' }); w = Math.min(0.26, w * 1.5); } };
      const h = this._wide({ onDown: hit, at: at || o }); c.on(dt => { if (!A.parent) return; seen = damp(seen, A.leave ? 0 : 1, 8, dt); draw = Math.min(1, draw + dt * 1.6); const d = off(), in_ = d <= w; if (live && draw >= 1) a = (a + dt / (time * slow) * (in_ && (tries > 2 || auto) ? 0.25 : 1)) % 1; if (auto && live && d < 0.02) { hit(); } this.where(at || o, A.position); A.draw(draw).set(a, target, w, in_ ? 1 : 0).show(seen); }); c.hint = () => !live ? { wait: true } : { ...(off() < w * 0.5 && draw >= 1 ? { hold: h, ms: 40 } : { wait: true, tap: h }), do: () => { auto = true; } };
    });
  },
  /** the dial opens and leaves */
  async undial(dur = 0.4) { const A = this.dial; if (!A) return; this.dial = null; await this.ctx.tween(dur, k => { A.hit(k); A.material.uniforms.uK.value = 1 - k; }, 'out'); A.removeFromParent(); A.dispose(); },
  /** draws a line with the finger, from the first point to the last. px = thickness of the ink on the screen ; deep: the dots to follow stay blue in the evening, for a light ground ; road: white dashes on a dark band instead, for a way that crosses sky and blocks ; miss: said when the finger leaves for the second time before the end, or on a road when two strokes led nowhere. Returns the line that was drawn */
  async trace(points, { key, vars, icon = 'swipe', px = 12, color = '#2f7dff', deep = false, road = false, tol = 54, onTick, delay = 1.1, miss } = {}) {
    const c = this.ctx, curve = new THREE.CatmullRomCurve3(points.map(V), false, 'centripetal'), N = 96, P = curve.getSpacedPoints(N), m = 1 / this.px(P[N >> 1]), band = road ? this.thread(points, { color: '#12307f', core: '#12307f', width: 17 * m, seg: 160 }) : null, bed = this.thread(points, road ? { color: '#ffffff', width: 5.6 * m, seg: 220, dots: 20 * m } : { color: '#1f6bff', width: 4.6 * m, seg: 220, dots: 17 * m }), ink = this.thread(points, { color, core: color, width: px * m / 2, seg: 260, pen: 1 }); const under = band ? [band, bed] : [bed]; for (const l of [...under, ink]) l.material.depthTest = false; if (deep) bed.u.uNight = { value: 0 }; if (band) { band.k(0); band.renderOrder = 4; } bed.renderOrder = 5; ink.renderOrder = 6; ink.go(0); if (key) this.goal(key, icon, vars); let k = 0, on = false, live = true, show = 0, was = null, k0 = 0, far = 0; const G = this.show('trace', P.filter((_, i) => i % 4 === 0), { delay }), w = new THREE.Vector3(); c.on(dt => { if (bed.parent) { show = damp(show, live ? 1 : 0, 6, dt); bed.k(show); band?.k(show * 0.62); if (!live && show < 0.01) for (const l of under) { l.removeFromParent(); l.dispose(); } } });
    const near = (i, x, y) => { c.stage.localToWorld(w.copy(P[i])).project(c.app.camera); return Math.hypot((w.x * 0.5 + 0.5) * innerWidth - x, (0.5 - w.y * 0.5) * innerHeight - y); };
    await c._p(done => {
      const step = () => { const x1 = c.pointer.x, y1 = c.pointer.y, [x0, y0] = was || [x1, y1], n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0) / 12)); was = [x1, y1]; for (let j = 1; j <= n && live; j++) /* a quick stroke is followed as well as a slow one */ { const i0 = Math.round(k * N); let go = i0, best = tol; for (let i = i0; i <= Math.min(N, i0 + 12); i++) { const d = near(i, x0 + (x1 - x0) * j / n, y0 + (y1 - y0) * j / n); if (d <= best) { best = d; go = i; } } if (go > i0) { k = go / N; ink.go(k + 0.004); bed.from(k); onTick?.(k, P[go]); if (Math.floor(go / 6) > Math.floor(i0 / 6)) c.sfx('tick', { pitch: Math.floor(go / 6) }); } if (k >= 0.965) end(); } };
      const end = () => { if (!live) return; live = false; h.off(); G.off(); c.hint = null; if (far > 1) c.ui.unsay?.(); ink.go(1.01); bed.from(2); ink.pulse(0); c.tween(0.5, q => ink.pulse(q), 'out').then(() => ink.pulse(-1), () => {}); if (key) c.objective(null); done(); };
      const h = this._wide({ at: P[0], onDown: e => { if (!e) { live && c.tween(0.9, q => { if (live) { k = Math.max(k, q); ink.go(k); bed.from(k); onTick?.(k, P[Math.round(k * N)]); } }, 'io').then(end, () => {}); return; } on = true; was = null; k0 = k; G.rest(true); step(); }, onMove: () => { if (on) step(); }, onUp: e => { on = false; if (!live || !e) return; if (k > 0.86) return end(); G.rest(false); if (miss && (!road || k === k0) && ++far % 2 === 0) c.toast(miss); } }); c.hint = { trace: P.filter((_, i) => i % 6 === 0).map(p => p.toArray()), tap: h, do: () => h.onDown(null) };
    }); return ink;
  },
  /** the way of a signature: three loops written by hand, then a stroke that ends at `to`. w, h = its size in metres, at = its left end */
  hand(at, to, { h = 0.8 } = {}) { const a = V(at), b = V(to), w = b.x - a.x, L = [], end = 5.45, z = u => a.z + (b.z - a.z) * u; for (let i = 0; i <= 36; i++) { const u = i / 36, t = u * Math.PI * end; L.push(new THREE.Vector3(a.x + w * (0.05 + 0.62 * u) - w * 0.078 * (1 - 0.35 * u) * Math.sin(t), a.y + h * (0.5 - 0.5 * Math.cos(t)) * (1 - 0.55 * u) + h * 0.08 * u, z(u * 0.7))); } const e = L.at(-1), low = a.y - h * 0.02; return [...L, new THREE.Vector3(e.x + w * 0.045, low + h * 0.05, z(0.76)), new THREE.Vector3(e.x + w * 0.12, low, z(0.84)), new THREE.Vector3(e.x + (b.x - e.x) * 0.72, low + (b.y - low) * 0.42, z(0.93)), b]; },
  /** keeps the finger down until it is full. onTick(0..1, dt) ; it goes back slowly when the finger leaves */
  async press(o, { key, vars, icon = 'hold', time = 1.6, onTick, back = 0.8, at, delay } = {}) {
    const c = this.ctx; if (key) this.goal(key, icon, vars); let k = 0, on = false, live = true; const G = this.show('hold', [() => this.where(at || o)], { delay });
    await c._p(done => { const h = this._wide({ at: at || o, onDown: () => { on = true; G.rest(true); c.sfx('charge', { d: 0.5 }); }, onUp: () => { on = false; if (live) G.rest(false); } }); h.long = time + 0.2; const off = c.on(dt => { const q = k; k = clamp(k + (on ? dt / time : -dt * back / time)); if (k !== q) onTick?.(k, dt); if (k >= 1 && live) { live = false; off(); h.off(); G.off(); c.hint = null; if (key) c.objective(null); done(); } }); c.hint = { hold: h, ms: time * 1000 + 250, do: () => c.onKey?.(' ') }; });
  },
};
