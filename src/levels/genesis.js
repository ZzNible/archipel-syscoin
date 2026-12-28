// Chapter 5. How one chain can serve thousands of applications: zkSYS computes next to the chain, by batches, publishes the data on Core, and a proof replaces the computation.
import { stage } from '../core/stage.js';
import { THREE } from '../core/kit.js';
import { clamp, damp } from '../core/noise.js';
import { landmark, crew } from './set_genesis.js';
import { text, where } from './genesis_text.js';
import { Batch, put, amount, Sheet, Curtain, lie, Lily } from './genesis_parts.js';
import { welcome, pedestal, pots, rack } from './staging.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z), quiet = p => p.catch(() => {});

async function play(ctx) {
  const S = stage(ctx), port = ctx.portrait, flat = !port && innerHeight < 480, say = (k, who = 'zelie') => ctx.say(k, { who }); S.steps = 4; S.calm(); const { zelie } = crew(ctx), corner = S.add(pots()); corner.position.set(port ? 1.52 : 5.5, 0.02, port ? 3.7 : 3.5);

  // 1. next to the chain, a batch waits for three payments
  let P = S.board({ at: [0, 2.9, 1.2], tall: 100, wide: 84 }); const lot = put(S, new Batch({ size: P.m(port ? 112 : 150) })).empty(0), top = P([50, 28], [68, 33]), small = port ? 0.62 : 0.72;
  const chain = S.chain({ at: P([17, 76], [57, 46]), first: 3000, count: 2, size: P.m(port ? 84 : 112), numbers: false }); lot.scale.setScalar(small); const beside = P([65, 50], [84, 46]); lot.position.copy(beside).add(V(2.6, 0.3, 0)); chain.line.u.uTail.value = 0.75; chain.blocks.forEach(b => { b.gone = 1; }); chain.line.k(0); let seen = false;
  const late = welcome(ctx, S, zelie, P), first = ctx.wait(late).then(() => { if (seen) return; seen = true; quiet(chain.show(1)); quiet(ctx.move(lot, beside, 1.5, { ease: 'out' })); }); quiet(first); await say('g1');
  if (seen) quiet(ctx.tween(0.7, k => { for (const b of chain.blocks) b.gone = Math.max(b.gone, k); chain.line.k(1 - k); }, 'io').then(() => S.g.remove(chain))); else { seen = true; S.g.remove(chain); } ctx.move(lot, top, 1.1, { scale: 1 });
  const pay = [['+50', 50, 20, 53], ['−80', -80, 50, 68], ['+30', 30, 80, 83]].map(([s, v, a, b]) => { const ours = v < 0, p = amount(S.pearl({ ours, r: P.m(port ? (ours ? 35 : 31) : (ours ? 46 : 41)) }), s); p.v = v; p.position.copy(P([a, 76], [b, 82])); return p; });
  pay.forEach((p, i) => { const h = p.position.clone(); p.visible = false; quiet(ctx.wait(0.55 + i * 0.12).then(() => { p.visible = true; ctx.sfx('tick', { pitch: i * 2 }); return ctx.tween(0.7, k => p.position.copy(h).y -= 1.1 * (1 - k), 'out'); })); }); await say('g2');
  await order(ctx, S, lot, pay); await ctx.wait(0.2); ctx.sfx('lock'); await ctx.tween(0.7, k => { lot.seal(k); lot.edge(0.9 * k); lot.lit(0.35 * Math.sin(k * Math.PI)); }, 'io'); await say('g3');

  // 2. its data goes into the basin of Core, where everybody can read it
  const deep = 0.30; P = S.board({ at: [0, 2.9, 1.0], tall: 100, wide: 84 }); const core = S.basin({ r: P.m(port ? 128 : flat ? 134 : 176) }), pool = P([50, 80], [68, flat ? 71 : 80]), wLot = port ? 0.74 : 0.60; core.add(pedestal(pool.y - core.h, core.r * 0.36).translateY(-core.h)); core.position.copy(pool).y -= 3; core.visible = false;
  P.look({ dur: 1.5, pitch: deep }); quiet(ctx.tween(1.2, k => lot.edge(0.9 * (1 - k)))); ctx.move(lot, P([50, 13], [68, 11]), 1.2, { scale: wLot }); const data = S.add(new Sheet(S, { w: P.m(port ? 168 : 190), h: P.m(port ? 80 : 90) })).open(0), hang = P([50, 44], [68, flat ? 41 : 43]);
  data.position.copy(hang); quiet(ctx.wait(0.9).then(() => { ctx.sfx('whoosh', { d: 0.5 }); return ctx.tween(0.9, k => data.open(k), 'out'); })); quiet(ctx.wait(1.2).then(() => { core.visible = true; ctx.sfx('dock'); return ctx.tween(1.1, k => core.position.copy(pool).y -= 3 * (1 - k), 'out'); })); await say('g4');
  data.r = P.m(30); const mouth = S.add(new THREE.Object3D()); mouth.position.copy(pool); mouth.r = P.m(port ? 6 : 10); await S.slide(data, { obj: mouth, radius: port ? 120 : 150 }, { key: 'o2', miss: 'e2' }); S.g.remove(mouth); await pour(ctx, core, data); await say('g5');

  // 3. a lie hides in sixteen steps: once the computation is stretched, it shows almost everywhere
  P = S.board({ at: [0, 2.9, 1.0], tall: 100, wide: 84 }); const web = S.add(new Curtain(S, { pitch: P.m(port ? 20.4 : 24) })), code = lie(), line = P([50, 13], [68, 7]); web.position.copy(line); web.caseK.value = 0;
  P.look({ dur: 1.5 }); const a0 = core.position.clone(), l0 = lot.position.clone(); quiet(ctx.tween(0.8, k => { core.position.copy(a0).y -= 3.4 * k; }, 'in').then(() => { core.visible = false; core.glow(0).lines(0); }));
  await ctx.tween(0.9, k => { lot.position.lerpVectors(l0, line, k); lot.scale.setScalar(wLot * (1 - 0.12 * k)); lot.fade(clamp(k * 1.7)); web.caseK.value = clamp(k * 2 - 1); web.shell.scale.x = 0.7 + 0.3 * k; }, 'io'); lot.visible = false;
  for (let i = 0; i < 16; i++) quiet(ctx.wait(i * 0.045).then(() => { ctx.sfx('tick', { pitch: i }); return ctx.tween(0.35, k => { web.seen[i] = k; web.draw(); }, 'back'); })); await say(['g6', 'g7']);
  await pull(ctx, S, web, code); await say('g8');

  // 4. machines make the proofs, each for its batch. Ours goes to Core, and the batch is settled
  P = S.board({ at: [0, 2.9, 1.0], tall: 100, wide: 84 }); P.look({ dur: 1.5, pitch: deep }); const W = port ? [112, 172, 112] : flat ? [140, 200, 140] : [150, 226, 150], yl = flat ? 25 : 28, where_ = [P([15, 25], [49, yl]), P([50, 26], [68, yl + 1]), P([85, 25], [87, yl])], lilies = W.map((w, i) => { const l = S.add(new Lily(S, { size: P.m(w) / 2.3, dish: true })); l.position.copy(where_[i]); l.visible = false; return l; });
  const iron = S.add(rack(lilies.map(l => l.position.clone().setY(l.position.y - 0.40 * l.size)), lilies.map(l => l.size * 0.27), { back: port ? 1.9 : 2.9, out: port ? 0.60 : 1.15 })); iron.position.y = -4.6; quiet(ctx.wait(0.15).then(() => ctx.tween(0.95, k => { iron.position.y = -4.6 * (1 - k); }, 'out')));
  await fold(ctx, S, web, lilies[1]);
  const pool2 = P([50, 81], [68, flat ? 72 : 84]); pool2.y = Math.max(pool2.y, pool.y); // it stands on the same foot as before
  core.visible = true; core.position.copy(pool2).y -= 3; quiet(ctx.wait(0.5).then(() => ctx.tween(1.1, k => core.position.copy(pool2).y -= 3 * (1 - k), 'out'))); quiet(S.enter([lilies[0], lilies[2]], { gap: 0.14 })); const night = ballet(ctx, lilies); await say('g9');
  await fetch_(ctx, S, lilies, core, night); const spark = lilies[1].proof; await sink(ctx, core, spark);
  lot.fade(0); lot.visible = true; lot.seal(1).edge(1, '#cdbcff'); const sLot = port ? 0.64 : 0.54, rise = P([50, 52], [68, flat ? 44 : 49]), from = core.position.clone(); ctx.sfx('dock'); core.drop(null, 1.2); lot.scale.setScalar(0.01);
  await ctx.tween(1.1, k => { lot.position.lerpVectors(from, rise, k); lot.scale.setScalar(sLot * (0.2 + 0.8 * Math.min(1, k * 1.4))); }, 'out'); ctx.sfx('lock'); await ctx.tween(0.6, k => { lot.u.uEdge.value.set('#cdbcff').lerp(BLUE, k); lot.edge(1 + 0.8 * k); lot.lit(0.3 * Math.sin(k * Math.PI)); }, 'io'); ctx.sfx('star'); night.close(); await say('g10'); await say('g11', 'nova');
  await ctx.quiz({ q: 'q', a: ['q1', 'q2', 'q3'], ok: 0, why: 'why' }); return {};
}
const BLUE = new THREE.Color('#3f97ff');

/** the sheet touches the water, and its lines spread over the whole surface */
async function pour(ctx, core, data) {
  const a = data.position.clone(), b = core.position.clone(); await ctx.tween(0.34, k => { data.position.lerpVectors(a, b, k); data.rotation.x = -k * Math.PI / 2; data.scale.setScalar(1 - 0.35 * k); }, 'in'); core.drop(null, 1.3); ctx.sfx('dock');
  quiet(ctx.tween(0.35, k => { data.mat.uniforms.uFade.value = k; data.scale.setScalar(0.65 + 0.5 * k); }, 'out').then(() => { data.visible = false; })); quiet(ctx.wait(0.7).then(() => ctx.sfx('good'))); quiet(ctx.tween(1.8, k => core.glow(0.75 * k), 'io')); await ctx.tween(1.5, k => core.lines(k), 'out');
}

/** the payments go into the batch in an order that never brings the account below zero */
async function order(ctx, S, lot, pay) {
  S.goal('o1', 'drag'); const left = [...pay], T = { obj: S.add(new THREE.Object3D()), radius: ctx.portrait ? 150 : 170 }, was = ctx.onKey; T.obj.position.copy(lot.position); let busy = 0, sel = null; const good = () => left.find(p => lot.sum + p.v >= 0), home = new Map(pay.map(p => [p, p.position.clone()]));
  const G = S.show('slide', [() => S.where(good() || pay[1]), () => lot.above(Math.min(2, lot.next), -0.1)], { trim: [pay[0].r + 0.12, lot.size * 0.25] }), chord = [0, 4, 7];
  await ctx._p(done => {
    const refuse = () => { ctx.mistake('e1'); const a = lot.position.x; quiet(ctx.tween(0.4, (k, t) => { lot.position.x = a + Math.sin(t * Math.PI * 5) * 0.05 * (1 - t); }, 'lin')); };
    const take = p => { left.splice(left.indexOf(p), 1); p.h.off(); const n = lot.next; busy++; quiet((async () => { await lot.take(p, S); ctx.sfx('ring', { pitch: chord[n] }); await lot.count(lot.sum + p.v, S); if (!--busy && !left.length) { ctx.onKey = was; ctx.hint = null; G.off(); T.obj.removeFromParent(); off(); ctx.objective(null); done(); } })()); if (!left.length) G.rest(true); };
    const may = p => lot.sum + p.v >= 0 && !busy;
    for (const p of pay) p.h = ctx.drag(p, { lift: 0, tol: 48, targets: [T], onStart: () => { sel = null; G.rest(true); }, onOver: t => lot.lit(t ? 0.14 : 0), onDrop: t => { G.rest(false); lot.lit(0); if (!t || busy) return false; if (!may(p)) { refuse(); return false; } take(p); return true; } });
    const go = async p => { if (busy || !p) return; for (const q of left) q.h.enabled = false; busy++; const a = home.get(p), ok = lot.sum + p.v >= 0; await ctx.move(p, lot.above(lot.next, 1.0), 0.5); busy--; for (const q of left) q.h.enabled = true; if (ok) take(p); else { refuse(); busy++; await ctx.move(p, a, 0.4, { ease: 'out' }); busy--; } sel = null; };
    const off = ctx.on(dt => { for (const p of left) if (!p.h.dragging && p.h.enabled) p.ball.scale.setScalar(damp(p.ball.scale.x, p.r * (p === sel ? 1.14 : 1), 10, dt)); });
    ctx.onKey = k => { if (ctx.ui.dlg || document.querySelector('#card')) return false; if (k === 'ArrowLeft' || k === 'ArrowRight') { if (busy || !left.length) return true; const i = left.indexOf(sel ?? good()); sel = left[(i + (sel ? (k === 'ArrowRight' ? 1 : left.length - 1) : 0)) % left.length]; ctx.sfx('tick'); return true; } if (k !== ' ' && k !== 'Enter') return false; quiet(go(sel || good())); return true; };
    ctx.hint = () => busy || !left.length ? { wait: true, do: () => {} } : { drag: good().h, to: T, do: () => quiet(go(good())) };
  });
}

/** the first row is pulled down like a curtain; where the finger lets go, one dot is opened */
async function pull(ctx, S, web, code) {
  S.goal('o3', 'swipe'); const was = ctx.onKey, rowAt = r => web.position.clone().add(V(0, -r * web.pitch, 0)), hold = S.add(new THREE.Object3D()), end = S.add(new THREE.Object3D()); hold.position.copy(rowAt(0)); end.position.copy(rowAt(10.4)); let k0 = 0, y0 = 0, on = false, live = true, want = 0, cur = null, ring = null, keyed = false; const step = () => web.pitch * S.px(web.position);
  const G = S.show('slide', [() => rowAt(0), () => rowAt(11)], { delay: 1.2, trim: [web.pitch, 0] }), v = new THREE.Vector3(), scr = (row, i) => { web.at(row, i, v); web.localToWorld(v).project(ctx.app.camera); return [(v.x * 0.5 + 0.5) * innerWidth, (0.5 - v.y * 0.5) * innerHeight]; };
  /** the new dot that is closest to the finger */
  const under = () => { const [ax, ay] = scr(0, 0), [bx] = scr(0, 15), [, cy] = scr(15, 0), p = ctx.pointer; return Math.round(clamp((p.y - ay) / (cy - ay) * 15, 1, Math.max(1, Math.floor(web.k)))) * 16 + Math.round(clamp((p.x - ax) / (bx - ax) * 15, 0, 15)); };
  const off = ctx.on(dt => { if (!live) return; if (keyed && !on) { if (ctx.app.input.keys?.has('ArrowDown') && ring == null) want = Math.min(15, want + dt * 11); if (want >= 15 && ring == null) ring = 8 * 16 + 7; } const k = damp(web.k, want, 18, dt); if (Math.floor(k + 0.02) !== Math.floor(web.k + 0.02)) ctx.sfx('tick', { pitch: Math.floor(k) }); cur = on && web.k >= 1 ? under() : ring; for (let n = 16; n < 256; n++) { const w = n === cur ? 1.42 : 1; if (web.size[n] !== w) web.size[n] = Math.abs(web.size[n] - w) < 0.01 ? w : damp(web.size[n], w, 16, dt); } web.rows(k); });
  const n = await ctx._p(done => {
    const fin = n => { live = false; h.off(); G.off(); off(); ctx.onKey = was; ctx.hint = null; done(n); };
    const h = S._wide({ at: rowAt(0), onDown: e => { if (!e) return; on = true; keyed = false; ring = null; k0 = web.k; y0 = ctx.pointer.y; G.rest(true); ctx.sfx('pick'); }, onMove: () => { if (on) want = clamp(k0 + (ctx.pointer.y - y0) / step(), 0, 15); }, onUp: (e, cancel) => { if (!on) return; on = false; if (cancel || want < 4) { want = 0; G.rest(false); if (!cancel) ctx.toast('e3'); return; } fin(under()); } });
    h.obj = hold; ctx.onKey = k => { if (ctx.ui.dlg || document.querySelector('#card')) return false; const arrows = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -16, ArrowDown: 16 }[k], go = k === ' ' || k === 'Enter'; if (!arrows && !go) return false; keyed = true; G.rest(true); if (ring == null) { want = go ? 15 : k === 'ArrowDown' ? Math.min(15, want + 1) : want; return true; } if (go) { fin(ring); return true; } const q = ring + arrows; if (q >= 16 && q < 256 && (Math.abs(arrows) > 1 || q >> 4 === ring >> 4)) { ring = q; ctx.sfx('tick'); } return true; };
    ctx.hint = { drag: h, to: { obj: end }, do: () => { keyed = true; G.rest(true); want = 15; quiet(ctx.wait(1).then(() => { if (live) fin(9 * 16 + 9); })); } };
  });
  S.g.remove(hold, end); ctx.objective(null); web.size.fill(1); const row = n >> 4, col = n & 15, d = m => Math.hypot((m >> 4) - row, (m & 15) - col), near = [...Array(256).keys()].filter(m => m !== n && d(m) < 1.2);
  // the dot opens: red, with a cross. Then the red runs from it through everything that is false
  quiet(ctx.tween((15 - web.k) * 0.03 + 0.05, (q => k => web.rows(q + (15 - q) * k))(web.k), 'out')); ctx.sfx('bad'); ctx.cam.shake(0.15); await ctx.tween(0.45, k => { web.size[n] = 1.42 + 0.9 * k; for (const m of near) web.size[m] = 1 - 0.4 * k; web.tell(n, clamp(k * 1.6)); web.draw(); web.cross(0, n, clamp(k)); }, 'back');
  await ctx.wait(0.25); ctx.sfx('whoosh', { d: 0.7 }); await ctx.tween(1.0, (k, t) => { for (let m = 0; m < 256; m++) if (m !== n && code.bad[m]) { const q = clamp((t * 21 - d(m)) / 2.4); web.tell(m, q); if (!near.includes(m)) web.size[m] = 1 - 0.16 * q + 0.34 * Math.sin(q * Math.PI); } web.draw(); }, 'lin');
  // the step that lied, caught in the first row
  ctx.sfx('good'); web.liar = code.at; quiet(ctx.tween(0.4, k => { web.beat = k; }, 'io')); const beat = ctx.on((dt, t) => { if (web.liar == null) return beat(); const s = 1 + web.beat * (0.62 + 0.16 * Math.sin(t * 5.2)); web.size[web.liar] = s; web.draw(); web.cross(1, web.liar, web.beat); }); await ctx.wait(0.5);
}

/** the exercise is over: its false dots drop away, and the sixteen honest steps of our batch go into our flower */
async function fold(ctx, S, web, lily) {
  const liar = web.liar, a = web.position.clone(); web.liar = null; web.cross(0, 16, 0); web.cross(1, 0, 0); ctx.sfx('whoosh', { d: 0.5 }); const s0 = [...web.size]; web.drop = new Float32Array(256); const c0 = web.caseK.value;
  await ctx.tween(0.75, (k, t) => { for (let m = 16; m < 256; m++) { const q = clamp(t * 1.8 - ((m * 37) % 16) / 20); web.drop[m] = q * q * 2.2; web.size[m] = s0[m] * (1 - q); } web.size[liar] = s0[liar] + (1 - s0[liar]) * k; web.tell(liar, 1 - k); web.draw(); }, 'lin');
  quiet(S.enter(lily, { dur: 0.6 })); const to = lily.position.clone().sub(a).setY(lily.position.y - a.y + lily.size * 0.5); for (let i = 0; i < 16; i++) quiet(ctx.wait(0.25 + Math.abs(i - 7.5) * 0.04).then(() => ctx.tween(0.55, k => { web.go[i] = [to, k]; web.seen[i] = 1 - 0.7 * k; if (k >= 1) web.seen[i] = 0; web.draw(); }, 'in').then(() => ctx.sfx('tick', { pitch: i })))); await ctx.tween(1.15, k => { web.caseK.value = c0 * clamp(1 - k * 2); }, 'lin'); web.visible = false; ctx.sfx('charge', { d: 0.4 });
}

/** the flowers open in turn, never two at the same time. Ours stays open longer */
function ballet(ctx, L) {
  let t = 3.0, live = true, held = null; const A = { hold(l) { held = l; }, close() { live = false; L.forEach(l => { l.held = false; if (l !== L[1]) l.proof.visible = l.proof.visible && l.k > 0.3; l.open(0); }); } };
  ctx.on(dt => { if (!live || held) return; t = (t + dt) % 8; L[0].open(t > 2.75 && t < 3.75 ? 1 : 0); L[1].open(t < 2.4 || t >= 4 && t < 6.4 ? 1 : 0); L[2].open(t > 6.75 && t < 7.75 ? 1 : 0); }); return A;
}

/** our proof goes to Core: it can be taken only while our flower is open */
async function fetch_(ctx, S, L, core, night) {
  S.goal('o4', 'drag'); const was = ctx.onKey, T = { obj: core, radius: ctx.portrait ? 120 : 150 }, ours = L[1]; let auto = false, live = true, busy = false; const ready = l => l.k > 0.6 && l.want === 1;
  const G = S.show('slide', [() => ours.heart(), () => S.where(core)], { delay: 1.2, trim: [ours.size * 0.45, 0.15] });
  await ctx._p(done => {
    const win = () => { live = false; for (const l of L) { l.h.off(); l.shut.off(); } off(); G.off(); ctx.onKey = was; ctx.hint = null; ctx.objective(null); done(); };
    for (const l of L) {
      l.h = ctx.drag(l.proof, { lift: 0, tol: l === ours ? 66 : 44, targets: [T], onStart: () => { l.held = true; night.hold(l); G.rest(true); }, onOver: t => core.glow(t ? 0.5 : 0), onDrop: t => { core.glow(0); if (t && l === ours) { win(); return true; } if (t) ctx.mistake('e5'); G.rest(false); quiet(ctx.wait(0.4).then(() => { if (live && !l.h.dragging) { l.held = false; night.hold(null); } })); return false; } }); l.h.enabled = false;
      l.shut = ctx.item(l.pad, { tol: l === ours ? 66 : 0, cursor: 'pointer', onDown: () => { if (l === ours && !busy) ctx.toast('e4'); } });
    }
    const carry = async () => { if (busy) return; busy = true; ours.held = true; night.hold(ours); G.rest(true); ours.h.enabled = false; ctx.sfx('pick'); await ctx.move(ours.proof, core.position.clone().add(V(0, 0.55, 0)), 0.8); win(); };
    const off = ctx.on(() => { if (!live) return; for (const l of L) { l.h.enabled = !busy && (l.h.dragging || ready(l)); l.shut.enabled = !l.h.enabled && !busy; } G.rest(!ready(ours) || busy || ours.h.dragging); if (auto && ready(ours)) quiet(carry()); });
    ctx.onKey = k => { if (ctx.ui.dlg || document.querySelector('#card') || k !== ' ' && k !== 'Enter') return false; if (busy) return true; if (ready(ours)) quiet(carry()); else ctx.toast('e4'); return true; };
    ctx.hint = () => ({ ...(ready(ours) && !busy ? { drag: ours.h, to: T } : { wait: true, tap: ours.shut }), do: () => { auto = true; } });
  });
}
/** the spark goes down into the water and lights it */
async function sink(ctx, core, p) { const a = p.position.clone(), b = core.position.clone(); await ctx.tween(0.4, k => { p.position.lerpVectors(a, b, k); p.scale.setScalar(1 - 0.5 * k); }, 'in'); p.visible = false; core.drop(null, 1.4); ctx.sfx('good'); await ctx.tween(0.5, k => core.glow(0.8 * k), 'out'); }

export const level = { id: 'genesis', steps: 4, cast: { zelie: { fr: 'Zélie, faiseuse de preuves', en: 'Zélie, maker of proofs', color: '#0a7f68' } }, where, text, landmark, play };
