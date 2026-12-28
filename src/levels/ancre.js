// Chapter 6. How Syscoin could look at Bitcoin: the miner names an orange block, each Sentry checks it with its own Bitcoin node, and when in doubt they keep the old landmark.
import { stage } from '../core/stage.js';
import { THREE } from '../core/kit.js';
import { drawing } from '../core/stage_base.js';
import { landmark, crew } from './set_ancre.js';
import { Anchor, Line, water, Clip, Gleam } from './ancre_parts.js';
import { welcome, ropes, crate } from './staging.js';
import { text, where } from './ancre_text.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z), go = p => { p.catch(() => {}); }, clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
/** the four drawings of the orange blocks, from the oldest to the newest: four different figures, seen at first sight */
const DRAW = [drawing(2, 2, 2), drawing(0, 0, 0), drawing(6, 2, 6), drawing(4, 4, 4)], OURS = 2;
/** the tile of a drawing, larger than the one of the kit: here people have to compare. k 0..1 */
const tile = (b, seed, k = 1, { w = 0.255, y = 0.14, z = 0.05 } = {}) => { b.card('btc', seed, k); b.u.uCard.value.set(0, y, z, w * k); };

async function play(ctx) {
  const S = stage(ctx), port = ctx.portrait, L = ctx.isle.landmark, say = (k, who = 'maren') => ctx.say(k, { who }); S.steps = 3; S.calm(); S.floor = 0.05; const { maren } = crew(ctx), corner = S.add(ropes(port ? -1 : 1)); corner.position.set(port ? -0.45 : 5.3, 0.02, port ? 4.6 : 4.4); const chest = port && S.add(crate()); if (chest) chest.visible = false; ctx.status('integration'); ctx.messages({ wide: 'low', flat: 'low', port: 'low' });
  const size = port ? 1 : 1.2, big = port ? 1.53 : 1.5, tall = port ? 0.92 : 0.96, front = 0.9;

  /* on a phone held sideways the words take the bottom of the screen: the picture is a little smaller and higher */ const lens = P => { if (!port && innerHeight < 480) { const B = P.box; B.w *= 1.1; B.h *= 1.1; B.at[1] -= 0.32; } return P; };
  // 1. our block carries the drawing of an orange block: the anchor goes to the block that has the same one
  let P = lens(S.board({ at: [port ? 0.7 : 0, port ? 2.97 : 2.25, 1], tall: 76, wide: 90 })); const late = welcome(ctx, S, maren, P);
  const T = S.chain({ kind: 'btc', size, gap: port ? 0.516 : 0.417, at: P([78, 83], [90.5, 74]), first: 1, count: 4, max: 4, pays: 4, numbers: false }), at = i => T.block(i).position, half = size / 2, own = T.blocks.slice();
  const sea = S.add(port ? water(0.74) : water(0.92, T.step * 3)); sea.position.copy(port ? at(1) : at(1).clone().lerp(at(4), 0.5)).setY(0.02); sea.visible = false;
  T.line.k(0); T.blocks.forEach(b => { b.free = true; b.visible = false; });
  const blue = S.block({ size: big, pays: 4, ours: true, seed: 4 }), seat = P([24, 30], [40, 27]); blue.visible = false;
  const comes = (async () => { await ctx.wait(Math.max(0.5, late)); go(S.enter(sea, { dur: 0.6 })); await ctx.wait(0.35); ctx.sfx('whoosh', { d: 1.2 });
  go(Promise.all(T.blocks.map((b, i) => { const p = T.place(b.i), deep = port ? 6.4 : 2.9; return ctx.wait(port ? 0 : i * 0.13).then(() => { b.visible = true; return ctx.tween(port ? 1.7 : 1.15, k => { b.position.copy(p).y -= deep * (1 - k); }, 'out'); }).then(() => { b.free = false; }); })).then(() => { ctx.sfx('ring', { pitch: 1 }); return ctx.tween(0.6, k => T.line.k(k)); }));
  go(ctx.wait(1.0).then(() => { blue.visible = true; ctx.sfx('drop'); return ctx.tween(0.8, k => { blue.position.copy(seat).y += 1.5 * (1 - k); blue.scale.setScalar(0.4 + 0.6 * k); blue.fade(1 - Math.min(1, k * 1.6)); }, 'out'); })); await ctx.wait(1.5); })(); go(comes); await ctx.wait(1.95); await say('a1'); await comes;

  // the hammer of the Forge engraves the drawing in our block, then the orange blocks show theirs
  const ham = S.hammer({ size: port ? 0.58 : 0.62 }), top = seat.clone().add(V(0, big / 2, 0)); ham.position.copy(top).y += 0.42; go(S.enter(ham)); ctx.sfx('whoosh', { d: 0.4 });
  const engraved = (async () => { await ctx.wait(0.75); await ham.strike(top, () => { ctx.sfx('hammer'); ctx.cam.shake(0.18); blue.lit(0.8); go(ctx.tween(0.7, k => { tile(blue, DRAW[OURS], Math.min(1, k * 1.5), { w: 0.215, y: 0.175 }); blue.lit(0.8 * (1 - k)); }, 'out')); }); go(S.leave(ham)); await ctx.wait(0.25); own.forEach((b, i) => go(ctx.wait((3 - i) * 0.11).then(() => { ctx.sfx('tick', { pitch: 5 - i }); return ctx.tween(0.4, k => tile(b, DRAW[i], k), 'back'); }))); })(); go(engraved); await say('a2'); await engraved;
  const A = S.add(new Anchor(tall)), home = P([24, 68], [40, 65], front), line = S.add(new Line(() => tail(), () => A.eye(), port ? 0.034 : 0.036)); let tail = () => blue.position.clone(), calm = 1; A.position.copy(home); ctx.on(dt => { A.tick(dt, calm); line.tick(); }); line.k(0);
  go(ctx.tween(0.55, k => { A.position.copy(home).y += 0.9 * (1 - k); A.scale.setScalar(Math.max(0.01, k)); line.k(k); }, 'out').then(() => A.swing(0.35))); ctx.sfx('pick'); await ctx.wait(0.35);
  const bite = b => port ? b.position.clone().add(V(-half - tall / 2 + 0.10, 0, 0)) : b.position.clone().add(V(0, half + tall / 2 - 0.09, 0)), quarter = port ? Math.PI / 2 : 0; // it holds the side of the block on a phone, the top of the block on a wide screen
  line.sag = 0.12; await moor(ctx, S, A, own); const mark = own[OURS], from = A.position.clone(), end = bite(mark), r0 = A.rotation.z; ctx.sfx('whoosh', { d: 0.3 });
  await ctx.tween(0.32, k => { A.position.lerpVectors(from, end, k); A.rotation.set(0, 0, r0 + (quarter - r0) * k); calm = 1 - k; }, 'in'); A.push = 0; ctx.sfx('dock'); ctx.cam.shake(0.22); L.swing(1); go(ctx.tween(0.5, k => mark.lit(0.8 * (1 - k)), 'out')); await ctx.tween(0.22, k => { line.sag = 0.12 * (1 - k); }, 'back');
  ctx.sfx('ring', { pitch: 4 }); go(ctx.tween(0.8, k => line.pulse(k)).then(() => { line.pulse(-1); mark.lit(0); return ctx.tween(0.5, k => mark.lit(0.5 * Math.sin(k * Math.PI)), 'lin'); })); own.forEach((b, i) => { if (b !== mark) go(ctx.wait(0.35 + i * 0.07).then(() => ctx.tween(0.5, k => tile(b, DRAW[i], 1 - k)))); }); await ctx.wait(0.75); await say('a3');

  // 2. one Sentry looks at the chain with its own node: the block is there, above the old landmark. Vote
  const X = T.place(4).x; if (chest) { chest.position.set(X + 1.42, 0.02, 4.7); chest.visible = true; } P = port ? S.board({ at: [X + 0.06 * 350 / 76, 2.97, 1], tall: 76 }) : lens(S.board({ at: [0, 2.25, 1], wide: 90 })); P.look({ dur: 1.4 }); const b0 = blue.position.clone(), leash = port ? V(-1.25, 0.12, 0) : V(-1.7, 0.75, 0); let loose = 0; tail = () => blue.position.clone().lerp(A.eye().add(leash), loose);
  go(ctx.tween(0.9, k => { blue.position.copy(b0).x -= 1.6 * k; blue.fade(k); loose = k; line.u.uTail.value = 0.95 * k; }, 'io').then(() => { blue.visible = false; })); if (!port) { go(S.leave(sea, { dur: 0.5 })); go(T.shiftTo(P([0, 0], [83, 39]), 1.2)); } let grip = () => bite(mark); ctx.on(() => { if (grip) A.position.copy(grip()); });
  const sentry = new Watch(ctx, S, port ? 1.12 : 1.0), clip = S.add(new Clip(size, port ? 0 : -1)); let held = own[1]; clip.visible = false; ctx.on(() => { if (held) clip.at.copy(held.position); clip.tick(); }); await ctx.wait(port ? 0.6 : 0.9);
  sentry.come(P([84, 35], [70, 88])); await ctx.wait(0.35); clip.open = 1.6; clip.visible = true; go(ctx.tween(0.5, k => { clip.open = 1.6 * (1 - k); clip.scale.setScalar(k); }, 'out').then(() => ctx.sfx('lock'))); await ctx.wait(0.3); sentry.look([mark]); await say(['a4', 'a5']);
  await vote(ctx, S, { key: 'o2', items: ['l1', 'l2'], ok: 0, no: async () => { ctx.toast('e2'); ctx.sfx('tick'); await ctx.tween(0.5, k => clip.glow(Math.sin(k * Math.PI)), 'lin'); } });
  sentry.agree(); await ctx.wait(0.3); const many = crowd(ctx, S, P, port); go(many.up()); await ctx.wait(0.65); sentry.look([]);
  held = null; await ctx.tween(0.22, k => { clip.open = k; }, 'out'); const c0 = clip.at.clone(); await ctx.tween(0.65, k => clip.at.lerpVectors(c0, mark.position, k), 'io'); held = mark; await ctx.tween(0.2, k => { clip.open = 1 - k; }, 'in'); ctx.sfx('great'); ctx.glee?.(0.4); go(ctx.tween(0.8, k => { clip.glow(1 - k); mark.lit(0.6 * (1 - k)); }, 'out')); T.line.pulse(0); go(ctx.tween(0.8, k => T.line.pulse(k)).then(() => T.line.pulse(-1))); await ctx.wait(0.5); await say('a6');

  // 3. Bitcoin splits in two above the landmark: nobody knows which side will last. Vote
  go(many.down()); go(S.leave(port ? sea : [], { dur: 0.5 })); const Q = lens(S.board({ at: [port ? X + 0.4 : 0, port ? 3.8 : 2.66, 1], tall: 68, wide: 76 })), lane = port ? V(-1.36, 0, 0) : V(0, 1.47, 0), s0 = T.step, wide = port ? 1.75 : 1.95; Q.look({ dur: 1.5 });
  T.blocks.pop(); T.next--; const J = T.branch(3, { lane: [0, 0, 0], pays: 4, numbers: false }); J._make(own[3]); J.line.k(0); T.want = port ? -2 : -3; const f0 = T.first; go(ctx.tween(1.2, k => { T.step = J.step = s0 + (wide - s0) * k; T.first = f0 + (3.6 - f0) * k; own[0].gone = own[1].gone = k; })); go(T.shiftTo(port ? Q([57, 70]).addScaledVector(T.dir, -wide) : Q([0, 0], [42, 60]), 1.3)); ctx.sfx('whoosh', { d: 0.6 }); sentry.rest(); go(sentry.to(Q([57, 34.5], [60.8, 60]), 1.3)); await ctx.wait(0.75);
  ctx.sfx('thunder'); go(ctx.tween(0.9, k => { J.lane.copy(lane).multiplyScalar(k); J.line.k(k); })); const K = T.branch(3, { lane: lane.clone().negate().toArray(), pays: 4, numbers: false }); K.step = T.step; J.max = K.max = 9; ctx.on(() => { J.step = K.step = T.step; const a = own[2].position, h = half * 0.98; for (const c of [J, K]) { const f = c.blocks[0]?.position; if (!f) continue; // each side leaves the landmark by its eyelet, parts, and enters its first block straight
    const q = (x, y) => port ? V(a.x + (f.x - a.x) * x, a.y + h + (f.y - a.y - 2 * h) * y, a.z) : V(a.x + h + (f.x - a.x - 2 * h) * y, a.y + (f.y - a.y) * x, a.z); c.line.set([a, q(0, 0), q(0.03, 0.14), q(0.24, 0.36), q(0.76, 0.64), q(0.97, 0.86), q(1, 1), c.blocks.filter(b => !b.free).at(-1)?.position || f]); } }); K.line.k(0);
  go(ctx.wait(0.3).then(() => { go(ctx.tween(0.6, k => K.line.k(k))); return K.push({ pays: 4 }, { from: lane.clone().multiplyScalar(-0.6).toArray(), sound: 'drop' }); })); await ctx.wait(0.35); const g0 = A.position.clone(), g = { k: 0 }; grip = () => g0.clone().lerp(bite(own[3]), g.k); grip.k = g; go(ctx.tween(0.9, k => { g.k = k; }).then(() => ctx.sfx('dock'))); await ctx.wait(0.55); go(J.push({ pays: 4 }, { from: port ? [0, 1.4, 0] : [1.4, 0, 0], sound: 'drop' })); await ctx.wait(0.22); go(K.push({ pays: 4 }, { from: port ? [0, 1.4, 0] : [1.4, 0, 0], sound: 'drop' })); await ctx.wait(0.7); sentry.doubt(J, K); await say('a7');
  await vote(ctx, S, { key: 'o3', items: ['l3', 'l4'], ok: 1, no: async () => { // too soon: that side is abandoned, the anchor falls. Then the picture goes back
    ctx.mistake('e3'); sentry.look(K.blocks); const p = A.position.clone(), r = A.rotation.z, turn = k => { grip = () => p.clone().add(V(-0.3 * k, -5.2 * k * k, 0.6 * k)); A.rotation.z = r + (port ? -1 : 1.2) * k; line.k(1 - k); }, grey = k => { J.blocks.forEach(b => b.tint('old', k * 0.999)); J.line.color(k > 0.5 ? '#aeb9c8' : '#ff9a3c'); }; await Promise.all([ctx.tween(0.9, turn, 'lin'), ctx.tween(0.8, grey)]); await ctx.wait(1.3); await Promise.all([ctx.tween(0.7, k => turn(1 - k), 'io'), ctx.tween(0.7, k => grey(1 - k))]); grip = () => bite(own[3]); sentry.doubt(J, K); } });
  sentry.agree(); go(ctx.tween(0.9, k => clip.glow(Math.sin(k * Math.PI)), 'lin')); go(ctx.tween(0.35, k => { clip.open = -0.10 * Math.sin(k * Math.PI); }, 'lin')); await ctx.wait(0.5); sentry.look([]); { const p = A.position.clone(); grip = null; go(ctx.tween(0.7, k => { A.position.copy(p).add(V(-1.2 * k, 0.9 * k, 0)); A.scale.setScalar(Math.max(0.01, 1 - k)); line.k(1 - k); }, 'in').then(() => { A.visible = false; })); }
  go(ctx.tween(0.9, k => { for (const c of [J, K]) { c.blocks.forEach(b => { b.gone = k; }); c.line.k(1 - k); } })); await ctx.wait(0.55);
  go(T.shiftTo(T.at.clone().add(V(0, port ? 0.95 : 0.85, 0)), 1.2)); go(sentry.to(sentry.at.clone().add(V(0, port ? 0.55 : 0.85, 0)), 1.2)); if (port) go(ctx.tween(0.6, k => T.line.k(1 - k)));
  const N = S.chain({ axis: 'x', size: port ? 0.95 : 1.05, gap: port ? 0.62 : 0.55, first: 3000, count: 3, pays: 4, at: [0, 0, 0] }), rest = Q([57, 94], [60.8, 84]); N.block(3001).show(4, true); rest.x += N.step; N.at.copy(rest); ctx.sfx('open'); N.line.k(0); go(ctx.tween(1.7, (k, t) => { N.at.copy(rest).x += (port ? 6 : 9) * (1 - k); N.blocks.forEach(b => { b.gone = 1 - clamp(t * 3); }); N.line.k(clamp(t * 2)); }, 'out').then(() => { N.line.pulse(0); return ctx.tween(0.9, k => N.line.pulse(k)); }).then(() => N.line.pulse(-1))); await ctx.wait(0.9); await say('a8'); ctx.status(null); ctx.status('integration'); await say('a9', 'nova');
  await ctx.quiz({ q: 'q', a: ['q1', 'q2', 'q3'], ok: 1, why: 'why' }); return {};
}

/** the anchor goes to one of the orange blocks: the finger only shows that they can be tried, never which one. Arrows choose a block, Space drops */
async function moor(ctx, S, A, blocks) {
  S.goal('o1', 'drag'); const spot = blocks.map(b => { const o = new THREE.Object3D(); o.position.z = A.position.z - b.position.z; b.add(o); return o; }), list = blocks.map((b, i) => ({ obj: spot[i], b, ok: i === OURS, radius: Math.max(58, S.px(b.position) * blocks[0].size * 0.72) })), lit = t => blocks.forEach(b => b.lit(t?.b === b ? 0.35 : 0)), was = ctx.onKey, slip = () => { ctx.mistake('e1'); A.swing(1); };
  const G = S.show('trace', [() => S.where(A), ...(ctx.portrait ? [...blocks].reverse() : blocks).map(b => () => S.where(b).add(V(0, 0, b.size / 2)))], { delay: 2.2, every: 4 }); let h, at = -1;
  await ctx._p(done => {
    const win = () => { h.off(); ctx.onKey = was; ctx.hint = null; G.off(); lit(); ctx.objective(null); spot.forEach(o => o.removeFromParent()); done(); };
    h = ctx.drag(A, { targets: list, tol: 60, lift: 0, onStart: () => { G.rest(true); at = -1; }, onOver: lit, onDrop: t => { G.rest(false); lit(); if (t?.ok) { win(); return true; } if (t) slip(); else A.swing(0.6); return false; } });
    const send = i => { h.enabled = false; const home = A.position.clone(), p = blocks[i].position.clone().setZ(home.z); ctx.move(A, p, 0.6).then(() => { if (list[i].ok) return win(); lit(); slip(); return ctx.move(A, home, 0.45, { ease: 'out' }).then(() => { h.enabled = true; }); }).catch(() => {}); };
    ctx.hint = { drag: h, to: list[OURS], do: () => { if (h.enabled) send(OURS); } };
    ctx.onKey = k => { if (ctx.ui.dlg || document.querySelector('#card') || !h.enabled || h.dragging) return false; const d = { ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1 }[k]; if (d) { at = at < 0 ? (d > 0 ? 0 : blocks.length - 1) : clamp(at + d, 0, blocks.length - 1); lit(list[at]); ctx.sfx('tick', { pitch: at }); return true; } if (k !== ' ' && k !== 'Enter') return false; send(at < 0 ? OURS : at); return true; };
  });
}

/** two written answers of the same weight. The wrong one plays its small scene, then the player votes again. Keys 1 and 2, or the arrows */
async function vote(ctx, S, { key, items, ok, no }) {
  for (let again = false; ; again = true) {
    S._redo = again; S.goal(key, 'pick'); const was = ctx.onKey, btn = i => document.querySelector(`#acts [data-act="${i}"]`), H = ctx.hint = { dom: `[data-act="${ok}"]`, do: () => btn(ok)?.click() }, to = i => { btn(i)?.focus(); ctx.sfx('tick', { pitch: i }); }, turn = { ArrowLeft: 0, ArrowUp: 0, ArrowRight: 1, ArrowDown: 1 }, p = ctx.choose(items.map(k => ({ key: k, kind: 'ghost' })));
    items.forEach((_, i) => { const e = btn(i); if (!e) return; Object.assign(e.style, { minWidth: 'min(170px, 43vw)', minHeight: '56px', background: 'var(--paper)', boxShadow: 'var(--shadow)' }); e.addEventListener('keydown', q => { if (q.key in turn) { q.preventDefault(); to(turn[q.key]); } else if (q.key === '1' || q.key === '2') btn(+q.key - 1)?.click(); }); });
    ctx.onKey = k => { if (ctx.ui.dlg || document.querySelector('#card')) return false; if (k in turn) { to(turn[k]); return true; } if (k === '1' || k === '2') { btn(+k - 1)?.click(); return true; } if (k === ' ' || k === 'Enter') { to(0); return true; } return false; };
    const i = await p; ctx.onKey = was; if (ctx.hint === H) ctx.hint = null; ctx.objective(null); if (i === ok) return; await no(); /* held sideways there is no room for a message above the answers: they come back when it has been read */ if (!ctx.portrait && innerHeight < 480) for (let t = 0; t < 3 && document.querySelector('#toast>div:not(.out)'); t += 0.2) await ctx.wait(0.2);
  }
}

/** the lantern of one Sentry, and the light it throws on the blocks it looks at */
class Watch {
  constructor(ctx, S, size) {
    this.ctx = ctx; this.S = S; this.size = size; const N = this.g = S.lanterns([[0, -0.42 * size, 0]], { size }); N.visible = false; this.fans = [0, 1].map(() => S.add(new Gleam())); this.seen = [[], []]; this.k = [0, 0]; this.on = [0, 0]; this.mint = 0; this.wake = 0; this.split = false; this.at = V(0, 0, 0);
    ctx.on((dt, t) => { N.position.copy(this.at).y += Math.sin(t * 1.3) * 0.03; if (this.split) { const w = Math.sin(t * 2.1), s = clamp(w * 2.2, -1, 1); this.on = [clamp(s), clamp(-s)]; } this.fans.forEach((f, i) => { this.k[i] += ((this.seen[i].length ? this.on[i] : 0) - this.k[i]) * Math.min(1, dt * 7); this.fan(f, this.seen[i], this.k[i]); f.k(this.k[i]); }); this.draw(t); });
  }
  draw(t) { const N = this.g, w = this.wake * (this.split ? 0.8 + 0.2 * Math.sin(t * 4.2) : 1); if (this.mint > 0) N.set(0, 'mint', this.mint); else N.set(0, '#ffd98a', w * 0.9); }
  /** the fan leaves the glass and just covers the side of the blocks that it lights */
  fan(f, L, k) { L.forEach(b => b.lit(k * 0.30)); if (!L.length) return; const lie = !this.ctx.portrait, m = L.reduce((a, b) => a.add(b.position), V(0, 0, 0)).divideScalar(L.length), c = this.at, h = L[0].size / 2, r = this.size * 0.2, p = c.clone(), q = c.clone(); if (lie) { const s = Math.sign(m.y - c.y); p.y += s * this.size * 0.44; q.set(m.x, m.y - s * h, c.z); } else { const s = Math.sign(m.x - c.x); p.x += s * r; q.set(m.x - s * h, m.y, c.z); } const span = Math.max(...L.map(b => (lie ? Math.abs(b.position.x - m.x) : Math.abs(b.position.y - m.y)))) + h * 0.92; f.aim(p, q, r * 0.7, span); }
  come(p) { const N = this.g; N.visible = true; this.at.copy(p); go(this.ctx.tween(0.8, k => { this.at.copy(p).add(this.ctx.portrait ? V(1.4 * (1 - k), 0, 0) : V(0, 1.1 * (1 - k), 0)); N.scale.setScalar(Math.min(1, 0.3 + k)); }, 'out')); this.ctx.sfx('lamp'); go(this.ctx.tween(0.7, k => { this.wake = k; })); }
  to(p, dur) { const a = this.at.clone(); return this.ctx.tween(dur, k => this.at.lerpVectors(a, p, k)); }
  look(L) { this.split = false; this.fans.forEach(f => f.color('#ffdf9e')); if (L.length) { this.seen[1].forEach(b => b.lit(0)); this.seen = [L, []]; this.on = [1, 0]; } else this.on = [0, 0]; }
  /** two sides, one after the other: it cannot decide */
  doubt(a, b) { this.seen = [a.blocks, b.blocks]; this.split = true; this.fans.forEach(f => f.color('#ffdf9e')); }
  agree() { const c = this.ctx; this.split = false; c.sfx('good'); go(c.tween(0.35, k => { this.mint = k; }, 'out')); }
  rest() { this.on = [0, 0]; go(this.ctx.tween(0.5, k => { this.mint = 1 - k; })); }
}

/** the other Sentries, far behind: rows of small lanterns on the ground, never behind the things of the lesson */
function crowd(ctx, S, P, port) {
  const L = []; for (let j = 0; j < 5; j++) for (let i = -9; i <= 9; i++) { const z = -4.5 - j * 2.1, x = (i + (j % 2) * 0.5) * 1.55; if (Math.hypot(x, z) < 13.6) L.push([x, 0.03, z]); }
  const cam = ctx.app.camera, q = V(0, 0, 0), px = p => { ctx.stage.localToWorld(q.set(...p)).project(cam); return [(q.x * 0.5 + 0.5) * innerWidth, (0.5 - q.y * 0.5) * innerHeight]; }, box = port ? [[44, 92]] : [[70, 80]], maren = px([-6.9, 0, -1.2])[0], keep = L.filter(p => { const [x, y] = px(p); if (!ctx.isle.landmark.dry(ctx.stage.localToWorld(q.set(...p)))) return false; if (!port && Math.abs(x - maren) < innerWidth * 0.062) return false; if (x < 14 || x > innerWidth - 14 || y > innerHeight * (port ? 0.70 : 0.68)) return false; return box.every(([bx, w]) => { const c = px(port ? P([bx, 50]).toArray() : P([0, 0], [bx, 85]).toArray()); return Math.abs(x - c[0]) > w * 0.62; }); });
  const N = S.lanterns(keep, { size: port ? 0.62 : 0.55 }), one = N.spots[0].scale.x, d = keep.map(p => Math.hypot(p[0], p[2] + 3) * 0.075), run = (dur, f) => ctx.tween(dur, (k, t) => { N.spots.forEach((o, i) => f(o, i, t * dur)); N.place(); }, 'lin'); N.spots.forEach(o => o.scale.setScalar(0.001)); N.place();
  return { up: () => { ctx.sfx('charge', { d: 1.2 }); return run(1.9, (o, i, s) => { const e = clamp((s - d[i]) / 0.4), k = 1 - (1 - e) ** 3; o.scale.setScalar(Math.max(0.001, one * k)); N.set(i, 'mint', clamp((s - d[i] - 0.15) / 0.35)); }); }, down: () => run(0.6, (o, i, s) => o.scale.setScalar(Math.max(0.001, one * (1 - clamp(s / 0.6))))).then(() => { N.visible = false; }) };
}

export const level = { id: 'ancre', steps: 3, cast: { maren: { fr: 'Maren, garde de l’ancre', en: 'Maren, anchor keeper', color: '#20707c' } }, where, text, landmark, play };
